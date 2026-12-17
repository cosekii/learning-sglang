<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { OFF_POLICY_ADVANTAGES, OFF_POLICY_BEHAVIOR_CAP, OFF_POLICY_CAPPED_MEAN, OFF_POLICY_COMBINED_RATIO, OFF_POLICY_CURRENT_VERSION, OFF_POLICY_DEFAULT_MEAN, OFF_POLICY_EPS_CLIP, OFF_POLICY_FIRST, OFF_POLICY_FIRST_WEIGHTED_LOSS, OFF_POLICY_LOG_ALPHA, OFF_POLICY_LOG_APPROX, OFF_POLICY_LOG_APPROX_BEHAVIOR_WEIGHT, OFF_POLICY_LOG_APPROX_POLICY_LOSS, OFF_POLICY_LOG_APPROX_PROB, OFF_POLICY_LOG_APPROX_RATIO, OFF_POLICY_LOG_APPROX_WEIGHTED_LOSS, OFF_POLICY_LOG_BEHAVIOR, OFF_POLICY_LOG_GROUND_TRUTH, OFF_POLICY_LOG_LOSS_ERROR, OFF_POLICY_NEGATIVE, OFF_POLICY_RENORMALIZED_CAP_MEAN, OFF_POLICY_REWARD_EXPECTATION, OFF_POLICY_REWARDS, OFF_POLICY_SECOND, OFF_POLICY_SEQUENCE_ADVANTAGE, OFF_POLICY_SEQUENCE_CLIPPED_RATIO, OFF_POLICY_SEQUENCE_MEAN, OFF_POLICY_SEQUENCE_RATIO, OFF_POLICY_SEQUENCE_RATIOS, OFF_POLICY_SEQUENCE_TOKEN_LOSS, OFF_POLICY_TOKEN_LOSSES, OFF_POLICY_TOKEN_MEAN, STALENESS_AREAL_COMMIT } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  type Localized = { en: string; zh: string };
  type Tone = 'blue' | 'orange' | 'red' | 'grey';
  type Card = { id: string; title: Localized; lines: readonly Localized[]; chips?: readonly string[]; tone: Tone };
  type Frame = { action: Localized; cards: readonly Card[]; note?: Localized };
  type StepSpec = {
    caption: string; captionZh: string; title: string; titleZh: string; mobileTitle: string; mobileTitleZh: string;
    subtitle: Localized; footnote: Localized; kind: 'flow' | 'compare' | 'clip' | 'timeline';
    desktopH: number; phoneH: number; cardH: number; phoneCardH: number; frames: readonly [Frame, ...Frame[]];
  };
  const L = (en: string, zh: string): Localized => ({ en, zh });
  const card = (id: string, title: Localized, tone: Tone, lines: readonly Localized[], chips: readonly string[] = []): Card => ({ id, title, tone, lines, chips });
  const first = OFF_POLICY_FIRST;
  const signed = (value: number) => value < 0 ? `−${Math.abs(value).toFixed(2)}` : `+${value.toFixed(2)}`;
  const signed4 = (value: number) => value < 0 ? `−${Math.abs(value).toFixed(4)}` : `+${value.toFixed(4)}`;
  const nextVersion = OFF_POLICY_CURRENT_VERSION + 1;
  const timeline = [
    { id: 'generate', title: L('1 · v0 GENERATE', '1 · v0 生成'), lines: [
      L('record x + logp', '记录 x + logp'),
      L(`p_behave = ${first.behaviorProb.toFixed(2)}`, `p_behave = ${first.behaviorProb.toFixed(2)}`),
      L('old result written', '写入旧结果'),
    ] },
    { id: 'reuse', title: L('2 · OLD RESULT', '2 · 旧结果'), lines: [
      L('wait → reuse', '等待 → 复用'),
      L('same x', '同一个 x'),
      L('not regenerated', '不重新生成'),
    ] },
    { id: 'reference', title: L('3 · v1 REFERENCE', '3 · v1 参照'), lines: [
      L('recompute', '重算分数'),
      L(`p_prox = ${first.proximalProb.toFixed(2)}`, `p_prox = ${first.proximalProb.toFixed(2)}`),
      L('previous trainer', '上一版训练权重'),
    ] },
    { id: 'current', title: L('4 · v2 FORWARD', '4 · v2 前向'), lines: [
      L('current trainer', '当前训练权重'),
      L(`p_theta = ${first.currentProb.toFixed(2)}`, `p_theta = ${first.currentProb.toFixed(2)}`),
      L('loss comes next', '下一步算 loss'),
    ] },
  ];
  const phoneTimeline = [
    L(`1 v0 generate+record x · p_behave=${first.behaviorProb.toFixed(2)}`, `1 v0 生成+记录 x · p_behave=${first.behaviorProb.toFixed(2)}`),
    L('2 · old x: wait → reuse · no regeneration', '2 · 旧 x：等待 → 复用 · 不重新生成'),
    L(`3 · v1 previous trainer · p_prox=${first.proximalProb.toFixed(2)}`, `3 · v1 上版训练 · p_prox=${first.proximalProb.toFixed(2)}`),
    L(`4 · v2 current · p_theta=${first.currentProb.toFixed(2)} → loss`, `4 · v2 当前训练 · p_theta=${first.currentProb.toFixed(2)} → loss`),
  ];

  const behaviorRatio = card('behavior-ratio', L('behavior correction · v1 ÷ v0', 'behavior 修正 · v1 ÷ v0'), 'orange', [
    L('where did this sample come from?', '样本来自哪版权重？'),
    L('w = p_prox(x) ÷ p_behave(x)', 'w = p_prox(x) ÷ p_behave(x)'),
    L(`w = ${first.proximalProb.toFixed(2)} ÷ ${first.behaviorProb.toFixed(2)} = ${first.behaviorWeight.toFixed(2)}`, `w = ${first.proximalProb.toFixed(2)} ÷ ${first.behaviorProb.toFixed(2)} = ${first.behaviorWeight.toFixed(2)}`),
    L('larger w gives this token more weight', 'w 越大，这个 token 的权重越大'),
  ], ['x']);
  const policyRatio = card('policy-ratio', L('current-policy ratio · v2 ÷ v1', 'current-policy 比率 · v2 ÷ v1'), 'blue', [
    L('how much did the score change?', '分数相对参照变了多少？'),
    L('r = p_theta(x) ÷ p_prox(x)', 'r = p_theta(x) ÷ p_prox(x)'),
    L(`r = ${first.currentProb.toFixed(2)} ÷ ${first.proximalProb.toFixed(2)} = ${first.ratio.toFixed(2)}`, `r = ${first.currentProb.toFixed(2)} ÷ ${first.proximalProb.toFixed(2)} = ${first.ratio.toFixed(2)}`),
    L('r = 1 would mean no change', 'r = 1 表示分数没有变化'),
  ], ['x']);
  const behaviorRatioDone = { ...behaviorRatio, chips: [`w = ${first.behaviorWeight.toFixed(2)}`, 'x'] };
  const policyRatioDone = { ...policyRatio, chips: [`r = ${first.ratio.toFixed(2)}`, 'x'] };

  const positiveLoss = card('positive-loss', L('HAND EXAMPLE · a = +2', '手算例 · a = +2'), 'blue', [
    L('raw: −a × r = −2 × 1.50 = −3.00', '原始：−a × r = −2 × 1.50 = −3.00'),
    L('clipped: −a × 1.20 = −2.40', '裁剪：−a × 1.20 = −2.40'),
    L('max(−3.00, −2.40) = −2.40', 'max(−3.00, −2.40) = −2.40'),
    L('the clipped candidate wins', '选择裁剪后的候选值'),
    L('selected clipped branch → no further p_theta push', '选中裁剪支路 → 不再推高 p_theta'),
  ]);
  const negativeLoss = card('negative-loss', L('HAND EXAMPLE · a = −2', '手算例 · a = −2'), 'orange', [
    L(`raw: −a × r = +2 × 1.50 = +${OFF_POLICY_NEGATIVE.unclippedLoss.toFixed(2)}`, `原始：−a × r = +2 × 1.50 = +${OFF_POLICY_NEGATIVE.unclippedLoss.toFixed(2)}`),
    L(`clipped: −a × 1.20 = +${Math.abs(OFF_POLICY_NEGATIVE.clippedLoss).toFixed(2)}`, `裁剪：−a × 1.20 = +${Math.abs(OFF_POLICY_NEGATIVE.clippedLoss).toFixed(2)}`),
    L('max(+3.00, +2.40) = +3.00', 'max(+3.00, +2.40) = +3.00'),
    L('the raw candidate wins', '选择未裁剪的候选值'),
    L('minimize loss → lower p_theta', '最小化 loss → 降低 p_theta'),
  ]);

  const defaultCap = card('default-cap', L('DEFAULT · cap = None', '默认 · cap = None'), 'blue', [
    L(`t1: w1 = ${first.behaviorWeight.toFixed(2)} · ℓ1 = max(${signed(first.unclippedLoss)}, ${signed(first.clippedLoss)}) = ${signed(first.policyLoss)}`, `t1: w1 = ${first.behaviorWeight.toFixed(2)} · ℓ1 = max(${signed(first.unclippedLoss)}, ${signed(first.clippedLoss)}) = ${signed(first.policyLoss)}`),
    L(`t1 contribution = ${first.behaviorWeight.toFixed(2)} × ${signed(first.policyLoss)} = ${signed(OFF_POLICY_FIRST_WEIGHTED_LOSS)}`, `t1 贡献 = ${first.behaviorWeight.toFixed(2)} × ${signed(first.policyLoss)} = ${signed(OFF_POLICY_FIRST_WEIGHTED_LOSS)}`),
    L(`t2: p_prox = p_behave = ${OFF_POLICY_SECOND.proximalProb.toFixed(2)} → w2 = ${OFF_POLICY_SECOND.behaviorWeight.toFixed(2)}`, `t2: p_prox = p_behave = ${OFF_POLICY_SECOND.proximalProb.toFixed(2)} → w2 = ${OFF_POLICY_SECOND.behaviorWeight.toFixed(2)}`),
    L(`t2: r2 = ${OFF_POLICY_SECOND.ratio.toFixed(2)}, a2 = +${OFF_POLICY_SECOND.advantage.toFixed(0)} → ℓ2 = ${signed(OFF_POLICY_SECOND.policyLoss)}`, `t2:r2 = ${OFF_POLICY_SECOND.ratio.toFixed(2)}, a2 = +${OFF_POLICY_SECOND.advantage.toFixed(0)} → ℓ2 = ${signed(OFF_POLICY_SECOND.policyLoss)}`),
    L(`t2 contribution = ${OFF_POLICY_SECOND.behaviorWeight.toFixed(2)} × ${signed(OFF_POLICY_SECOND.policyLoss)} = ${signed(OFF_POLICY_SECOND.policyLoss)}`, `t2 贡献 = ${OFF_POLICY_SECOND.behaviorWeight.toFixed(2)} × ${signed(OFF_POLICY_SECOND.policyLoss)} = ${signed(OFF_POLICY_SECOND.policyLoss)}`),
    L(`mean = (−4.80 − 1.00) ÷ 2 = ${signed(OFF_POLICY_DEFAULT_MEAN)}`, `mean = (−4.80 − 1.00) ÷ 2 = ${signed(OFF_POLICY_DEFAULT_MEAN)}`),
  ]);
  const optionalCap = card('optional-cap', L(`OPTIONAL · cap = ${OFF_POLICY_BEHAVIOR_CAP.toFixed(2)}`, `可选 · cap = ${OFF_POLICY_BEHAVIOR_CAP.toFixed(2)}`), 'red', [
    L(`t1: w1=${first.behaviorWeight.toFixed(2)} > ${OFF_POLICY_BEHAVIOR_CAP.toFixed(2)} → k1=0 · hard filter`, `t1：w1=${first.behaviorWeight.toFixed(2)} > ${OFF_POLICY_BEHAVIOR_CAP.toFixed(2)} → k1=0 · 硬筛选`),
    L('not w1=1.50 · contribution = 0.00', '不把 w1 改成 1.50 · 贡献 = 0.00'),
    L('t2: w2=1.00 ≤ 1.50 → k2=1', 't2：w2=1.00 ≤ 1.50 → k2=1'),
    L(`t2 contribution = ${signed(OFF_POLICY_SECOND.policyLoss)} · no renormalization`, `t2 贡献仍为 ${signed(OFF_POLICY_SECOND.policyLoss)} · 不重新归一化`),
    L(`original valid = 2: (0−1)÷2 = ${signed(OFF_POLICY_CAPPED_MEAN)}`, `原 valid = 2：(0−1)÷2 = ${signed(OFF_POLICY_CAPPED_MEAN)}`),
    L(`counterfactual ÷1 = ${signed(OFF_POLICY_RENORMALIZED_CAP_MEAN)} · not used`, `反事实 ÷1 = ${signed(OFF_POLICY_RENORMALIZED_CAP_MEAN)} · 不采用`),
  ]);
  const defaultCapDone = { ...defaultCap, chips: ['valid = 2'] };
  const optionalCapDone = { ...optionalCap, chips: ['valid = 2'] };

  const tokenLevel = card('token-level', L('DEFAULT · one ratio per token', '默认 · 每个 token 一个比率'), 'blue', [
    L(`C: r=${OFF_POLICY_SEQUENCE_RATIOS[0].toFixed(2)} → 1.20 · a=+2`, `C：r=${OFF_POLICY_SEQUENCE_RATIOS[0].toFixed(2)} → 1.20 · a=+2`),
    L(`loss C = −2 × 1.20 = ${signed(OFF_POLICY_TOKEN_LOSSES[0])}`, `loss C = −2 × 1.20 = ${signed(OFF_POLICY_TOKEN_LOSSES[0])}`),
    L(`D: r=${OFF_POLICY_SEQUENCE_RATIOS[1].toFixed(2)} → 1.00 · a=+1`, `D：r=${OFF_POLICY_SEQUENCE_RATIOS[1].toFixed(2)} → 1.00 · a=+1`),
    L(`loss D = −1 × 1.00 = ${signed(OFF_POLICY_TOKEN_LOSSES[1])}`, `loss D = −1 × 1.00 = ${signed(OFF_POLICY_TOKEN_LOSSES[1])}`),
    L('ratios and advantages stay separate', '比率与 advantage 各自保留'),
    L(`mean = (${signed(OFF_POLICY_TOKEN_LOSSES[0])} − ${Math.abs(OFF_POLICY_TOKEN_LOSSES[1]).toFixed(2)}) ÷ 2 = ${signed(OFF_POLICY_TOKEN_MEAN)}`, `平均 = (${signed(OFF_POLICY_TOKEN_LOSSES[0])} − ${Math.abs(OFF_POLICY_TOKEN_LOSSES[1]).toFixed(2)}) ÷ 2 = ${signed(OFF_POLICY_TOKEN_MEAN)}`),
  ]);
  const sequenceLevel = card('sequence-level', L('OPTIONAL · one ratio per sequence', '可选 · 每个 sequence 一个比率'), 'orange', [
    L('r_seq = exp[(log 1.50 + log 1.00) ÷ 2]', 'r_seq = exp[(log 1.50 + log 1.00) ÷ 2]'),
    L(`= ${OFF_POLICY_SEQUENCE_RATIO.toFixed(4)} · geometric mean`, `= ${OFF_POLICY_SEQUENCE_RATIO.toFixed(4)} · 几何平均`),
    L(`a_seq = (2 + 1) ÷ 2 = ${OFF_POLICY_SEQUENCE_ADVANTAGE.toFixed(2)} · mean advantage`, `a_seq = (2 + 1) ÷ 2 = ${OFF_POLICY_SEQUENCE_ADVANTAGE.toFixed(2)} · 平均 advantage`),
    L(`clip(r_seq) = ${OFF_POLICY_SEQUENCE_CLIPPED_RATIO.toFixed(2)}`, `clip(r_seq) = ${OFF_POLICY_SEQUENCE_CLIPPED_RATIO.toFixed(2)}`),
    L(`C and D: −1.50 × 1.20 = ${signed(OFF_POLICY_SEQUENCE_TOKEN_LOSS)}`, `C 和 D：−1.50 × 1.20 = ${signed(OFF_POLICY_SEQUENCE_TOKEN_LOSS)}`),
    L('both tokens share ratio and advantage', '两个 token 共用比率与 advantage'),
    L(`mean = (${signed(OFF_POLICY_SEQUENCE_TOKEN_LOSS)} − ${Math.abs(OFF_POLICY_SEQUENCE_TOKEN_LOSS).toFixed(2)}) ÷ 2 = ${signed(OFF_POLICY_SEQUENCE_MEAN)}`, `平均 = (${signed(OFF_POLICY_SEQUENCE_TOKEN_LOSS)} − ${Math.abs(OFF_POLICY_SEQUENCE_TOKEN_LOSS).toFixed(2)}) ÷ 2 = ${signed(OFF_POLICY_SEQUENCE_MEAN)}`),
  ]);
  const tokenLevelDone = { ...tokenLevel, chips: ['rC = 1.20', 'rD = 1.00'] };
  const sequenceLevelDone = { ...sequenceLevel, chips: ['rC = rD = 1.20'] };

  const recomputeProx = card('recompute-prox', L('DEFAULT · recompute v1', '默认 · 重算 v1'), 'blue', [
    L(`v1 forward = 1 · exact prox_logp`, `v1 forward = 1 · 精确 prox_logp`),
    L(`ln 0.50 = ${signed4(OFF_POLICY_LOG_GROUND_TRUTH)}`, `ln 0.50 = ${signed4(OFF_POLICY_LOG_GROUND_TRUTH)}`),
    L(`w = 0.50 ÷ 0.25 = ${first.behaviorWeight.toFixed(4)}`, `w = 0.50 ÷ 0.25 = ${first.behaviorWeight.toFixed(4)}`),
    L(`r = 0.75 ÷ 0.50 = ${first.ratio.toFixed(4)} → clip(r) = 1.20`, `r = 0.75 ÷ 0.50 = ${first.ratio.toFixed(4)} → clip(r) = 1.20`),
    L('a = +2 · max(−3.00, −2.40) = −2.40', 'a = +2 · max(−3.00, −2.40) = −2.40'),
    L(`weighted loss = 2.0000 × −2.40 = ${signed(OFF_POLICY_FIRST_WEIGHTED_LOSS)}`, `加权 loss = 2.0000 × −2.40 = ${signed(OFF_POLICY_FIRST_WEIGHTED_LOSS)}`),
  ]);
  const logLinearProx = card('loglinear-prox', L('OPTIONAL · log-linear approximation', '可选 · log-linear 近似'), 'orange', [
    L('v1 forward = 0 · estimated prox_logp', 'v1 forward = 0 · 估计 prox_logp'),
    L(`α = clamp((1−0)/(2−0),0,1) = ${OFF_POLICY_LOG_ALPHA.toFixed(2)}`, `α = clamp((1−0)/(2−0),0,1) = ${OFF_POLICY_LOG_ALPHA.toFixed(2)}`),
    L(`prox̂ = ${signed4(OFF_POLICY_LOG_BEHAVIOR)} + 0.50 × 1.0986 = ${signed4(OFF_POLICY_LOG_APPROX)}`, `prox̂ = ${signed4(OFF_POLICY_LOG_BEHAVIOR)} + 0.50 × 1.0986 = ${signed4(OFF_POLICY_LOG_APPROX)}`),
    L(`p̂_prox = exp(${signed4(OFF_POLICY_LOG_APPROX)}) = ${OFF_POLICY_LOG_APPROX_PROB.toFixed(4)}`, `p̂_prox = exp(${signed4(OFF_POLICY_LOG_APPROX)}) = ${OFF_POLICY_LOG_APPROX_PROB.toFixed(4)}`),
    L(`ŵ = r̂ = ${OFF_POLICY_LOG_APPROX_RATIO.toFixed(4)} → clip(r̂) = 1.20`, `ŵ = r̂ = ${OFF_POLICY_LOG_APPROX_RATIO.toFixed(4)} → clip(r̂) = 1.20`),
    L(`a = +2 · max(${signed4(-OFF_POLICY_FIRST.advantage * OFF_POLICY_LOG_APPROX_RATIO)}, −2.40) = ${signed(OFF_POLICY_LOG_APPROX_POLICY_LOSS)}`, `a = +2 · max(${signed4(-OFF_POLICY_FIRST.advantage * OFF_POLICY_LOG_APPROX_RATIO)}, −2.40) = ${signed(OFF_POLICY_LOG_APPROX_POLICY_LOSS)}`),
    L(`weighted loss = ${OFF_POLICY_LOG_APPROX_BEHAVIOR_WEIGHT.toFixed(4)} × −2.40 = ${signed4(OFF_POLICY_LOG_APPROX_WEIGHTED_LOSS)}`, `加权 loss = ${OFF_POLICY_LOG_APPROX_BEHAVIOR_WEIGHT.toFixed(4)} × −2.40 = ${signed4(OFF_POLICY_LOG_APPROX_WEIGHTED_LOSS)}`),
    L(`Δ = ${signed4(OFF_POLICY_LOG_APPROX_WEIGHTED_LOSS)} − (−4.80) = ${signed4(OFF_POLICY_LOG_LOSS_ERROR)}`, `Δ = ${signed4(OFF_POLICY_LOG_APPROX_WEIGHTED_LOSS)} − (−4.80) = ${signed4(OFF_POLICY_LOG_LOSS_ERROR)}`),
  ]);
  const recomputeProxDone = { ...recomputeProx, chips: [`loss = ${signed(OFF_POLICY_FIRST_WEIGHTED_LOSS)}`] };
  const logLinearProxDone = { ...logLinearProx, chips: [`loss = ${signed4(OFF_POLICY_LOG_APPROX_WEIGHTED_LOSS)}`] };

  const steps: StepSpec[] = [{
    caption: 'v0 writes token x. Old x waits for v1 and v2 scores, then training broadcasts v3.',
    captionZh: 'v0 写下 token x。旧 x 等 v1、v2 打分，训练再广播 v3 并设置版本时钟。',
    title: 'One old token, three weight versions', titleZh: '一个旧 token，三版权重',
    mobileTitle: 'Old x → v3', mobileTitleZh: '旧 x → v3',
    subtitle: L('policy = the weights that assign a token’s probability', 'policy = 给 token 概率的那版权重'),
    footnote: L('constructed decoupled-PPO token · same input x throughout', '构造的 decoupled-PPO token · 全程使用同一个输入 x'),
    kind: 'timeline', desktopH: 520, phoneH: 250, cardH: 0, phoneCardH: 0,
    frames: [
      { action: L(`v0 writes x and p = ${first.behaviorProb.toFixed(2)}.`, `v0 写下 x 和概率 ${first.behaviorProb.toFixed(2)}。`), cards: [] },
      { action: L('Old x waits; training reuses it.', '旧 x 先等待，训练再复用它。'), cards: [] },
      { action: L(`v1 recomputes x: p = ${first.proximalProb.toFixed(2)}.`, `v1 重算 x：概率 ${first.proximalProb.toFixed(2)}。`), cards: [] },
      { action: L(`v2 scores x: p = ${first.currentProb.toFixed(2)} → loss.`, `v2 给 x 打分：${first.currentProb.toFixed(2)} → loss。`), cards: [] },
      { action: L(`Broadcast v${nextVersion}; set actor and rollout clocks.`, `广播 v${nextVersion}，再设置 actor 和 rollout 时钟。`), cards: [], note: L(`v${nextVersion} starts the next cycle; it does not score x.`, `v${nextVersion} 不给 x 打分，它进入下一轮。`) },
    ],
  }, {
    caption: 'Two ratios compare the same token. Their product is 3.00, but only r is clipped.',
    captionZh: '两组比率比较同一 token。乘积是 3.00，但实现只裁剪 r。',
    title: 'Two ratios answer two questions', titleZh: '两组比率回答两个问题',
    mobileTitle: 'w = 2.00 · r = 1.50', mobileTitleZh: 'w = 2.00 · r = 1.50',
    subtitle: L('importance ratio = one policy’s probability ÷ another’s', 'importance ratio = 一版权重的概率 ÷ 另一版的概率'),
    footnote: L('default token mode · both probabilities come from Step 1', '默认 token 模式 · 两个概率都来自第 1 步'),
    kind: 'compare', desktopH: 500, phoneH: 224, cardH: 290, phoneCardH: 200,
    frames: [
      { action: L('First compare v1 with the v0 weights that produced x.', '先把 v1 与生成 x 的 v0 权重相比。'), cards: [behaviorRatio] },
      { action: L('Then compare v2 with the v1 reference.', '再把 v2 与 v1 参照权重相比。'), cards: [behaviorRatio, policyRatio] },
      { action: L('Name the outputs w and r; keep them separate.', '把两个结果记为 w 和 r，不要混用。'), cards: [behaviorRatioDone, policyRatioDone] },
    ],
  }, {
    caption: 'Rewards become advantages. Only clip(r) is bounded; the advantage sign picks the larger loss.',
    captionZh: '奖励先变成优势分。只有 clip(r) 受限，优势分的正负决定取哪个 loss。',
    title: 'From rewards to a clipped loss', titleZh: '从奖励到裁剪后的 loss',
    mobileTitle: 'rewards → loss', mobileTitleZh: '奖励 → loss',
    subtitle: L('advantage = result − expectation · Ch. 19 Step 1', 'advantage = 实际结果 − 模型预期 · 第 19 章第 1 步'),
    footnote: L(`constructed rewards; ±2 is only for hand arithmetic · eps_clip=${OFF_POLICY_EPS_CLIP.toFixed(2)}`, `构造奖励；±2 只供手算 · eps_clip=${OFF_POLICY_EPS_CLIP.toFixed(2)}`),
    kind: 'clip', desktopH: 650, phoneH: 246, cardH: 280, phoneCardH: 190,
    frames: [
      { action: L('One prompt has responses with rewards 1 and 0.', '同一个 prompt 的两个回答，reward 分别是 1 和 0。'), cards: [] },
      { action: L('Mean 0.50 → advantages +0.50 and −0.50.', '平均 reward 0.50 → 优势分 +0.50 和 −0.50。'), cards: [] },
      { action: L('Tokens inherit advantages; cards use ±2 by hand.', 'token 继承回答的优势分；卡片用 ±2 手算。'), cards: [] },
      { action: L('Only clip(r) must enter [0.80,1.20]; raw r stays 1.50.', '只有 clip(r) 必须落进 [0.80,1.20]，raw r 保持 1.50。'), cards: [] },
      { action: L('Clip that copy to 1.20; leave raw r at 1.50.', '把裁剪副本压到 1.20，raw r 仍为 1.50。'), cards: [] },
      { action: L('a = +2 selects clipped: max(loss) = −min(a r, a clip(r)).', 'a = +2 选裁剪值：max(loss) = −min(a r, a clip(r))。'), cards: [positiveLoss] },
      { action: L('a = −2 selects raw: the raw r was never clipped.', 'a = −2 选原始值：raw r 没有被裁剪。'), cards: [positiveLoss, negativeLoss], note: L('At r = 1, both candidates are equal and clipping changes nothing.', 'r = 1 时两个候选值相等，裁剪不改变结果。') },
    ],
  }, {
    caption: 'The cap removes t1 from the numerator. The original valid mask keeps the denominator at two.',
    captionZh: '上限把 t1 从分子筛掉。原 valid mask 让分母仍为 2。',
    title: 'A cap filters loss, not valid count', titleZh: '上限过滤 loss，不改 valid 数',
    mobileTitle: 'cap k1=0 · valid = 2', mobileTitleZh: 'cap k1=0 · valid = 2',
    subtitle: L('m: real response token = 1 · padding = 0 · [1, 1]', 'm：真实回答 token = 1 · padding = 0 · [1, 1]'),
    footnote: L('default cap=None against optional cap=1.50 · constructed; stability not measured', '默认 cap=None 对照可选 cap=1.50 · 构造例，未测训练稳定性'),
    kind: 'compare', desktopH: 500, phoneH: 252, cardH: 310, phoneCardH: 250,
    frames: [
      { action: L('Default cap=None applies both behavior weights.', '默认 cap=None，两份 behavior weight 都生效。'), cards: [defaultCap] },
      { action: L('Cap 1.5 sets k1=0; it does not set w1=1.50.', '上限 1.5 令 k1=0，不把 w1 改成 1.50。'), cards: [defaultCap, optionalCap] },
      { action: L('The original loss_mask still counts two real response tokens.', '原 loss_mask 仍计入两个真实回答 token。'), cards: [defaultCapDone, optionalCapDone], note: L('This cap is optional; the shipped default leaves it unset.', '这个上限是可选项；出厂默认不设置。') },
    ],
  }, {
    caption: 'Token mean: −1.70. Sequence shares r,a: −1.80.',
    captionZh: 'token 模式分开算，平均 loss 是 −1.70。sequence 模式共用比率和 advantage，平均 loss 是 −1.80。',
    title: 'Per-token or per-sequence ratios', titleZh: '逐 token 或逐 sequence 的比率',
    mobileTitle: 'token vs sequence', mobileTitleZh: 'token 或 sequence',
    subtitle: L('new response: C,D · generated tokens, not prompt', '新回答：C、D · 生成 token，不含 prompt'),
    footnote: L('new constructed response · behavior weights = 1 · default token against optional sequence', '新构造的回答 · behavior weight = 1 · 默认 token 对照可选 sequence'),
    kind: 'compare', desktopH: 500, phoneH: 252, cardH: 310, phoneCardH: 0,
    frames: [
      { action: L('Default token mode keeps C and D different.', '默认 token 模式保留 C、D 各自的结果。'), cards: [tokenLevel] },
      { action: L('Sequence mode computes one shared geometric mean.', 'sequence 模式计算一个共享几何平均。'), cards: [tokenLevel, sequenceLevel] },
      { action: L('Both tokens inherit the sequence ratio and advantage.', '两个 token 都使用 sequence 比率与 advantage。'), cards: [tokenLevelDone, sequenceLevelDone], note: L('Geometric mean for two ratios: multiply them, then take the square root.', '两个比率的几何平均：先相乘，再开平方。') },
    ],
  }, {
    caption: 'Log-linear skips the v1 forward. Its estimate changes x’s loss from −4.80 to −4.1569.',
    captionZh: 'log-linear 跳过 v1 前向。x 的 loss 从 −4.80 变成 −4.1569。',
    title: 'Exact v1 or a log-linear estimate', titleZh: '重算 v1，或估计它的 log 分数',
    mobileTitle: 'same x · Steps 1–4', mobileTitleZh: '同一个 x（第 1–4 步）',
    subtitle: L('v0 p=0.25, v1 p=0.50, v2 p=0.75 · a=+2', 'v0 p=0.25, v1 p=0.50, v2 p=0.75 · a=+2'),
    footnote: L('same x from Steps 1–4 · default recompute against optional log-linear · no timing measured', '同一个 x（第 1–4 步） · 默认 recompute 对照可选 log-linear · 未测耗时'),
    kind: 'compare', desktopH: 520, phoneH: 252, cardH: 340, phoneCardH: 0,
    frames: [
      { action: L('Return to the same x and recompute its exact v1 score.', '回到同一个 x，重算它的精确 v1 分数。'), cards: [recomputeProx] },
      { action: L('Estimate that score between v0 and v2 instead.', '改为在 v0 与 v2 之间估计这个分数。'), cards: [recomputeProx, logLinearProx] },
      { action: L('Compare the two complete weighted losses.', '比较两条路径的完整加权 loss。'), cards: [recomputeProxDone, logLinearProxDone], note: L('No timing measured · v1 forward count: 1 → 0', '未测耗时 · v1 前向次数：1 → 0') },
    ],
  }];

  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  let phone = $state(false);
  let reduceMotion = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 600px)');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => (phone = query.matches);
    const updateMotion = () => (reduceMotion = motion.matches);
    update(); updateMotion();
    query.addEventListener('change', update);
    motion.addEventListener('change', updateMotion);
    return () => { query.removeEventListener('change', update); motion.removeEventListener('change', updateMotion); };
  });
  const PHASE_MS = 1500, REST_MS = 2800;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = steps[step].frames.length;
    phase = 0;
    if (reduceMotion) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      timers.length = 0;
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = count * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const cur = $derived(steps[step]);
  const current = $derived(cur.frames[Math.min(phase, cur.frames.length - 1)]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  const top = $derived(cur.kind === 'clip' ? (phone ? 310 : 300) : 100);
  const toneFill = (tone: Tone) => tone === 'blue' ? 'var(--accent-soft)' : tone === 'orange' ? 'var(--gen-soft)' : tone === 'red' ? 'var(--eos-soft)' : 'var(--panel)';
  const toneStroke = (tone: Tone) => tone === 'blue' ? 'var(--accent)' : tone === 'orange' ? 'var(--gen)' : tone === 'red' ? 'var(--eos)' : 'var(--line)';
  const cardBox = (index: number, count: number) => {
    if (phone) return { x: 15, y: top + index * (cur.phoneCardH + 18), w: 270, h: cur.phoneCardH };
    const w = (680 - (count - 1) * 20) / count;
    return { x: 20 + index * (w + 20), y: top, w, h: cur.cardH };
  };
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.frames.length - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion && cur.frames.length > 1}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={12} />{/if}
      <text x={phone ? 15 : 20} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 15 : 20} y="54" class="label">{t(cur.subtitle.en, cur.subtitle.zh)}</text>
      {#key phase}{#if !phone || (cur.kind !== 'timeline' && cur.kind !== 'clip' && step !== 1 && step !== 3 && step !== 4 && step !== 5)}<text x={phone ? 15 : 20} y="80" class="action" transition:fade={{ duration: 250 }}>{t(current.action.en, current.action.zh)}</text>{/if}{/key}
      {#if cur.kind === 'timeline'}
        <text x={phone ? 15 : 20} y={phone ? 72 : 100} class="tiny"><tspan data-legend-state="current" fill="var(--accent)">■</tspan> {t('current', '当前')}{#if phase > 0}<tspan data-legend-state="done" fill="var(--gen)"> ■</tspan> {t('done', '已完成')}{/if}{#if phase < 4}<tspan data-legend-state="waiting" fill="var(--muted)"> ■</tspan> {t('waiting', '等待')}{/if}</text>
        {#each timeline as item, i}
          {@const state = phase > i ? 'done' : phase === i ? 'current' : 'waiting'}
          {@const x = phone ? 15 : 20 + i * 174}
          {@const y = phone ? 82 + i * 16 : 116}
          {@const w = phone ? 270 : 158}
          {@const h = phone ? 14 : 164}
          <g data-timeline-event={item.id} data-timeline-state={state} opacity={state === 'waiting' ? 0.42 : 1}>
            <rect {x} {y} width={w} height={h} rx={phone ? 4 : 11} fill={state === 'current' ? 'var(--accent-soft)' : state === 'done' ? 'var(--gen-soft)' : 'var(--panel)'} stroke={state === 'current' ? 'var(--accent)' : state === 'done' ? 'var(--gen)' : 'var(--line)'} stroke-width="2" />
            {#if phone}
              <text x={x + 8} y={y + 10} class="mono">{t(phoneTimeline[i].en, phoneTimeline[i].zh)}</text>
            {:else}
              <text x={x + 12} y={y + 26} class="boxtitle">{t(item.title.en, item.title.zh)}</text>
              {#each item.lines as line, j}
                <text x={x + 12} y={y + 56 + j * 31} class={j === 1 ? 'mono' : 'small'}>{t(line.en, line.zh)}</text>
              {/each}
            {/if}
          </g>
          {#if !phone && i < timeline.length - 1}
            <text data-timeline-arrow={i} x={x + w + 8} y={y + 88} text-anchor="middle" class="arrow" opacity={phase > i ? 1 : 0.25}>→</text>
          {/if}
        {/each}
        {@const publishState = phase === 4 ? 'current' : 'waiting'}
        <g data-timeline-event="publish" data-timeline-state={publishState} opacity={publishState === 'waiting' ? 0.42 : 1}>
          <rect x={phone ? 15 : 20} y={phone ? 150 : 316} width={phone ? 270 : 680} height={phone ? 80 : 128} rx={phone ? 4 : 11} fill={publishState === 'current' ? 'var(--accent-soft)' : 'var(--panel)'} stroke={publishState === 'current' ? 'var(--accent)' : 'var(--line)'} stroke-width="2" />
          <text x={phone ? 23 : 36} y={phone ? 160 : 342} class="boxtitle">{phone ? t('5 · UPDATE + PUBLISH · separate calls', '5 · 更新 + 发布 · 不同调用') : t('5 · UPDATE + PUBLISH', '5 · 更新 + 发布')}</text>
          {#if phone}
            <text x="23" y="174" class="mono">update_weights → broadcast v{nextVersion}</text>
            <text x="23" y="188" class="mono">actor.set_version({nextVersion}) · {t('trainer clock', '训练端时钟')}</text>
            <text x="23" y="202" class="mono">rollout.set_version({nextVersion}) + {t('allowance', '额度')}</text>
            <text data-v3-next x="23" y="216" class="mono">v{nextVersion} {t('next · no score for x', '下轮 · 不给 x 打分')}</text>
          {:else}
            <text x="36" y="374" class="small">update_weights → broadcast v{nextVersion}</text>
            <text x="268" y="374" class="mono">actor.set_version({nextVersion})</text>
            <text x="500" y="374" class="mono">rollout.set_version({nextVersion})</text>
            <text x="36" y="400" class="tiny">{t('new weights', '新权重')}</text>
            <text x="268" y="400" class="tiny">{t('trainer clock', '训练端版本时钟')}</text>
            <text x="500" y="400" class="tiny">{t('rollout clock + allowance', 'rollout 时钟 + 额度')}</text>
            <text x="360" y="426" text-anchor="middle" class="tiny">{t('weight broadcast and version clocks are separate calls', '广播权重和设置版本时钟是不同的调用')}</text>
          {/if}
        </g>
      {/if}
      {#if cur.kind === 'clip'}
        <g data-advantage-chain>
          <rect x={phone ? 15 : 20} y={phone ? 64 : 96} width={phone ? 270 : 680} height={phone ? 84 : 112} rx="10" fill="var(--panel)" stroke="var(--line)" />
          {#if phone}
            <g data-advantage-part="rewards" data-state="shown">
              <text x="23" y="78" class="mono">{t('same prompt as x', '与 x 同 prompt')} · rewards = [{OFF_POLICY_REWARDS.join(', ')}]</text>
            </g>
            <g data-advantage-part="expectation" data-state={phase >= 1 ? 'shown' : 'waiting'} opacity={phase >= 1 ? 1 : 0.25}>
              <text x="23" y="92" class="mono">expectation = (1+0)÷2 = {OFF_POLICY_REWARD_EXPECTATION.toFixed(2)}</text>
              <text x="23" y="106" class="mono">a = reward − {OFF_POLICY_REWARD_EXPECTATION.toFixed(2)} = [{signed(OFF_POLICY_ADVANTAGES[0])}, {signed(OFF_POLICY_ADVANTAGES[1])}]</text>
            </g>
            <g data-advantage-part="inheritance" data-state={phase >= 2 ? 'shown' : 'waiting'} opacity={phase >= 2 ? 1 : 0.25}>
              <text x="23" y="120" class="small">{t('response tokens inherit a', '回答中的 token 继承 a')} · Ch. 6 Step 5</text>
              <text x="23" y="134" class="small">Ch. 19 Step 1 · {t('cards: a = ±2 by hand', '卡片：a = ±2 手算')}</text>
            </g>
          {:else}
            <g data-advantage-part="rewards" data-state="shown">
              <text x="32" y="118" class="small">{t('same prompt as x · response rewards', '与 x 同 prompt · 回答奖励')} = [{OFF_POLICY_REWARDS.join(', ')}]</text>
            </g>
            <g data-advantage-part="expectation" data-state={phase >= 1 ? 'shown' : 'waiting'} opacity={phase >= 1 ? 1 : 0.25}>
              <text x="32" y="142" class="mono">expectation = (1 + 0) ÷ 2 = {OFF_POLICY_REWARD_EXPECTATION.toFixed(2)} · a = reward − expectation = [{signed(OFF_POLICY_ADVANTAGES[0])}, {signed(OFF_POLICY_ADVANTAGES[1])}]</text>
            </g>
            <g data-advantage-part="inheritance" data-state={phase >= 2 ? 'shown' : 'waiting'} opacity={phase >= 2 ? 1 : 0.25}>
              <text x="32" y="166" class="small">{t('each response token inherits its response advantage', '每个 token 继承所在回答的 advantage')} · Ch. 6 Step 5 · Ch. 19 Step 1</text>
              <text x="32" y="190" class="small">{t('cards below use a = ±2 for hand arithmetic, not the derived ±0.50', '下方卡片用 a = ±2 手算，不用上面算出的 ±0.50')}</text>
            </g>
          {/if}
        </g>
        {#if phase >= 3}
          {@const markerRatio = phase === 3 ? first.ratio : first.clippedRatio}
          {#if phone}
            <text data-ratio-marker={markerRatio} x="15" y="158" class="small">{phase === 3 ? t('raw r = 1.50 · only clip(r) → [0.80,1.20]', 'raw r = 1.50 · 只有 clip(r) → [0.80,1.20]') : phase === 4 ? t('raw r = 1.50 · only clip(r) = 1.20', 'raw r = 1.50 · 只有 clip(r) = 1.20') : 'raw r = 1.50 · max(loss) = −min(a r, a clip(r))'}</text>
          {:else}
            {@const railX = 80}
            {@const railW = W - 2 * railX}
            <text x="20" y="232" class="small">{t('only clip(r) is bounded · [0.80,1.20]', '只有 clip(r) 受限 · [0.80,1.20]')}</text>
            <text x={W - 20} y="232" text-anchor="end" class="mono">{phase === 3 ? 'raw r = 1.50' : phase === 4 ? 'raw r = 1.50 · clip(r) = 1.20' : 'raw r = 1.50 · max(loss) = −min(a r, a clip(r))'}</text>
            <rect x={railX} y="250" width={railW} height="8" rx="4" fill="var(--panel)" stroke="var(--line)" />
            <rect x={railX + railW * 0.4} y="250" width={railW * 0.2} height="8" fill="var(--accent-soft)" />
            {#each [0, 0.8, 1.2, 2] as tick}
              <line x1={railX + railW * tick / 2} x2={railX + railW * tick / 2} y1="258" y2="264" stroke="var(--muted)" />
              <text x={railX + railW * tick / 2} y="277" text-anchor="middle" class="mono">{tick.toFixed(1)}</text>
            {/each}
            <circle data-ratio-marker={markerRatio} cx={railX + railW * markerRatio / 2} cy="254" r="7" fill="var(--eos)" />
          {/if}
        {/if}
      {/if}
      {#if !phone && step === 1 && phase >= 2}
        <g data-wr-identity data-state="shown">
          <rect x="20" y="402" width="680" height="68" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="32" y="420" class="mono">w × r = (0.50 ÷ 0.25) × (0.75 ÷ 0.50) = {OFF_POLICY_COMBINED_RATIO.toFixed(2)}</text>
          <text x="32" y="438" class="small">{t('w corrects the v0 sample onto the v1 reference · r measures v2’s move from v1', 'w 把 v0 样本校正到 v1 参照 · r 衡量 v2 相对 v1 的变化')}</text>
          <text x="32" y="456" class="small">{t('clip only r · cap w separately · clipping w × r would be another algorithm', '实现只裁 r，w 由独立 cap 处理 · 直接裁 w × r 是另一种算法')}</text>
        </g>
      {/if}
      {#if phone && cur.kind === 'clip'}
        {#if phase >= 5}
          <g data-card="positive-loss">
            <rect x="15" y="166" width="270" height={phase >= 6 ? 60 : 32} rx="8" fill="var(--panel)" stroke="var(--line)" />
            <text x="23" y="180" class="small">a=+2: max({signed(first.unclippedLoss)}, {signed(first.clippedLoss)}) = {signed(first.policyLoss)} · {t('clipped', '裁剪值')}</text>
            <text x="23" y="194" class="small">{t('selected clipped: no further p_theta push', '选中裁剪支路：不再推高 p_theta')}</text>
          </g>
        {/if}
        {#if phase >= 6}
          <g data-card="negative-loss">
            <text x="23" y="208" class="small">a=−2: max({signed(OFF_POLICY_NEGATIVE.unclippedLoss)}, {signed(OFF_POLICY_NEGATIVE.clippedLoss)}) = {signed(OFF_POLICY_NEGATIVE.policyLoss)} · {t('raw', '原始值')}</text>
            <text x="23" y="222" class="small">{t('minimize loss → lower p_theta', '最小化 loss → 降低 p_theta')}</text>
          </g>
        {/if}
      {:else if phone && step === 1}
        <g data-card="behavior-ratio" data-state="shown">
          <rect x="15" y="64" width="270" height="68" rx="8" fill="var(--panel)" stroke="var(--line)" />
          <text x="23" y="78" class="mono">w = 0.50 ÷ 0.25 = 2.00 · v1 ÷ v0</text>
          <text x="23" y="92" class="small">{t('w corrects the v0 sample to v1', 'w 把 v0 样本校正到 v1')}</text>
        </g>
        {#if phase >= 1}
          <g data-card="policy-ratio" data-state="shown">
            <text x="23" y="106" class="mono">r = 0.75 ÷ 0.50 = 1.50 · v2 ÷ v1</text>
            <text x="23" y="120" class="small">{t('r measures v2’s move from v1', 'r 衡量 v2 相对 v1 的变化')}</text>
          </g>
        {/if}
        {#if phase >= 2}
          <g data-wr-identity data-state="shown">
            <rect x="15" y="138" width="270" height="60" rx="8" fill="var(--panel)" stroke="var(--line)" />
            <text x="23" y="152" class="mono">w×r=(0.50/0.25)×(0.75/0.50)={OFF_POLICY_COMBINED_RATIO.toFixed(2)}</text>
            <text x="23" y="166" class="small">{t('w: v0→v1 correction · r: v2 change vs v1', 'w：v0→v1 校正 · r：v2 相对 v1 变化')}</text>
            <text x="23" y="180" class="small">{t('clip only r · cap w separately', '只裁 r · w 由独立 cap 处理')}</text>
            <text x="23" y="194" class="small">{t('clipping w×r = another algorithm', '直接裁 w×r = 另一种算法')}</text>
          </g>
        {/if}
      {:else if phone && step === 3}
        <g data-card="default-cap" data-state="shown">
          <rect x="15" y="64" width="270" height="78" rx="8" fill="var(--panel)" stroke="var(--line)" />
          <text x="23" y="74" class="small">DEFAULT · cap = None</text>
          <text x="23" y="89" class="mono">t1: w1ℓ1={first.behaviorWeight.toFixed(2)}×max({signed(first.unclippedLoss)},{signed(first.clippedLoss)})={signed(OFF_POLICY_FIRST_WEIGHTED_LOSS)}</text>
          <text x="23" y="104" class="small">t2: p_prox=p_behave={OFF_POLICY_SECOND.proximalProb.toFixed(2)} → w2={OFF_POLICY_SECOND.behaviorWeight.toFixed(2)}</text>
          <text x="23" y="119" class="small">t2: r2 = {OFF_POLICY_SECOND.ratio.toFixed(2)}, a2 = +{OFF_POLICY_SECOND.advantage.toFixed(0)} → ℓ2 = {signed(OFF_POLICY_SECOND.policyLoss)}</text>
          <text x="23" y="134" class="small">mean = (−4.80−1.00)÷2 = −2.90 · valid = 2</text>
        </g>
        {#if phase >= 1}
          <g data-card="optional-cap" data-state={phase >= 2 ? 'done' : 'shown'}>
            <rect x="15" y="148" width="270" height="80" rx="8" fill="var(--panel)" stroke="var(--line)" />
            <text x="23" y="158" class="small">OPTIONAL · cap = 1.50 · {t('hard filter', '硬筛选')}</text>
            <text x="23" y="173" class="small">t1: w1&gt;1.50→k1=0 ({t('not w1=1.50', '不把 w1 改成 1.50')})→0.00</text>
            <text x="23" y="188" class="small">t2: k2=1→{signed(OFF_POLICY_SECOND.policyLoss)} · {t('no renormalization', '不重新归一化')}</text>
            <text x="23" y="203" class="small">{t(`original valid = 2: (0−1)÷2 = ${signed(OFF_POLICY_CAPPED_MEAN)}`, `原 valid = 2：(0−1)÷2 = ${signed(OFF_POLICY_CAPPED_MEAN)}`)}</text>
            <text x="23" y="218" class="small">{t(`counterfactual ÷1 = ${signed(OFF_POLICY_RENORMALIZED_CAP_MEAN)} · not used`, `反事实 ÷1 = ${signed(OFF_POLICY_RENORMALIZED_CAP_MEAN)} · 不采用`)}</text>
          </g>
        {/if}
      {:else if phone && step === 4}
        <g data-card="token-level">
          <rect x="15" y="64" width="270" height="74" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="23" y="76" class="small">DEFAULT · token</text>
          <text x="23" y="90" class="small">C,D: behavior weights = 1</text>
          <text x="23" y="104" class="mono">C: r1.50→1.20 · a+2 → {signed(OFF_POLICY_TOKEN_LOSSES[0])}</text>
          <text x="23" y="118" class="mono">D: r1.00→1.00 · a+1 → {signed(OFF_POLICY_TOKEN_LOSSES[1])}</text>
          <text x="23" y="132" class="mono">mean=({signed(OFF_POLICY_TOKEN_LOSSES[0])}−{Math.abs(OFF_POLICY_TOKEN_LOSSES[1]).toFixed(2)})÷2={signed(OFF_POLICY_TOKEN_MEAN)}</text>
        </g>
        {#if phase >= 1}
          <g data-card="sequence-level" data-state={phase >= 2 ? 'done' : 'shown'}>
            <rect x="15" y="144" width="270" height="88" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="23" y="156" class="small">OPTIONAL · sequence</text>
            <text x="23" y="170" class="mono">r_seq = exp[(log 1.50 + log 1.00)÷2]</text>
            <text x="23" y="184" class="mono">= {OFF_POLICY_SEQUENCE_RATIO.toFixed(4)} · {t('geometric mean: multiply, then √', '几何平均：先相乘，再开根号')}</text>
            <text x="23" y="198" class="mono">a_seq = (2+1)÷2 = {OFF_POLICY_SEQUENCE_ADVANTAGE.toFixed(2)}</text>
            <text x="178" y="198" class="small">{t('mean advantage', '平均 advantage')}</text>
            {#if phase >= 2}
              <text x="23" y="212" class="mono">C,D share r,a: −1.50×clip {OFF_POLICY_SEQUENCE_CLIPPED_RATIO.toFixed(2)}={signed(OFF_POLICY_SEQUENCE_TOKEN_LOSS)}</text>
              <text x="23" y="226" class="mono">mean=({signed(OFF_POLICY_SEQUENCE_TOKEN_LOSS)}−{Math.abs(OFF_POLICY_SEQUENCE_TOKEN_LOSS).toFixed(2)})÷2={signed(OFF_POLICY_SEQUENCE_MEAN)}</text>
            {/if}
          </g>
        {/if}
      {:else if phone && step === 5}
        <g data-card="recompute-prox">
          <rect x="15" y="64" width="270" height="64" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="23" y="76" class="small">DEFAULT · recompute · v1 forward = 1</text>
          <text x="23" y="90" class="mono">prox_logp = ln 0.50 = {signed4(OFF_POLICY_LOG_GROUND_TRUTH)}</text>
          <text x="23" y="104" class="mono">w = {first.behaviorWeight.toFixed(4)} · r = {first.ratio.toFixed(4)} → clip = 1.20</text>
          <text x="23" y="118" class="mono">2.0000×max(−3.00,−2.40) = {signed(OFF_POLICY_FIRST_WEIGHTED_LOSS)}</text>
        </g>
        {#if phase >= 1}
          <g data-card="loglinear-prox" data-state={phase >= 2 ? 'done' : 'shown'}>
            <rect x="15" y="132" width="270" height="100" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="23" y="144" class="small">OPTIONAL · log-linear · v1 forward = 0</text>
            <text x="23" y="158" class="mono">α = clamp((1−0)/(2−0),0,1) = {OFF_POLICY_LOG_ALPHA.toFixed(2)}</text>
            <text x="23" y="172" class="mono">prox̂ = {signed4(OFF_POLICY_LOG_BEHAVIOR)} + 0.50×1.0986 = {signed4(OFF_POLICY_LOG_APPROX)}</text>
            <text x="23" y="186" class="mono">p̂_prox = {OFF_POLICY_LOG_APPROX_PROB.toFixed(4)} · ŵ = r̂ = {OFF_POLICY_LOG_APPROX_RATIO.toFixed(4)} → clip = 1.20</text>
            {#if phase >= 2}
              <text x="23" y="200" class="mono">{OFF_POLICY_LOG_APPROX_BEHAVIOR_WEIGHT.toFixed(4)}×max({signed4(-OFF_POLICY_FIRST.advantage * OFF_POLICY_LOG_APPROX_RATIO)},−2.40) = {signed4(OFF_POLICY_LOG_APPROX_WEIGHTED_LOSS)}</text>
              <text x="23" y="214" class="mono">Δ = {signed4(OFF_POLICY_LOG_APPROX_WEIGHTED_LOSS)}−(−4.80) = {signed4(OFF_POLICY_LOG_LOSS_ERROR)}</text>
            {/if}
          </g>
        {/if}
      {:else}
      {#each current.cards as item, i (item.id)}
        {@const box = cardBox(i, cur.frames[cur.frames.length - 1].cards.length)}
        <g data-card={item.id} in:fly={{ y: 12, duration: 350 }}>
          <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="12" fill={toneFill(item.tone)} stroke={toneStroke(item.tone)} stroke-width="2" />
          <text x={box.x + 14} y={box.y + 28} class="boxtitle">{t(item.title.en, item.title.zh)}</text>
          {#each item.lines as line, j}
            <text x={box.x + 14} y={box.y + 58 + j * 25} class={j === 1 ? 'mono' : 'small'}>{t(line.en, line.zh)}</text>
          {/each}
          {#each item.chips ?? [] as chip, j}
            {@const chipW = Math.max(38, chip.length * (phone ? 6 : 7) + 12)}
            {@const chipX = box.x + 14 + (item.chips ?? []).slice(0, j).reduce((x, previous) => x + Math.max(38, previous.length * (phone ? 6 : 7) + 12) + 8, 0)}
            <rect x={chipX} y={box.y + box.h - 43} width={chipW} height="27" rx="5" fill="var(--bg)" stroke={toneStroke(item.tone)} />
            <text x={chipX + chipW / 2} y={box.y + box.h - 24} text-anchor="middle" class="mono">{chip}</text>
          {/each}
        </g>
        {#if cur.kind === 'flow' && i < current.cards.length - 1}
          {#if phone}
            <text x="150" y={box.y + box.h + 14} text-anchor="middle" class="arrow">↓</text>
          {:else}
            {@const nextBox = cardBox(i + 1, cur.frames[cur.frames.length - 1].cards.length)}
            <text x={(box.x + box.w + nextBox.x) / 2} y={box.y + box.h / 2} text-anchor="middle" class="arrow">→</text>
          {/if}
        {/if}
      {/each}
      {/if}
      {#if current.note && !phone}<text x={W / 2} y={H - 38} text-anchor="middle" class="small">{t(current.note.en, current.note.zh)}</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">AReaL {STALENESS_AREAL_COMMIT.slice(0, 7)} · {phone ? (step === 5 ? t('constructed · no timing measured', '构造例 · 未测耗时') : t('constructed · no training run', '构造例 · 未运行训练')) : t(cur.footnote.en, cur.footnote.zh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 19px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .action { font-size: 14px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .arrow { font-size: 20px; fill: var(--muted); }
  @media (min-width: 601px) {
    .mono, .footnote, .boxtitle { font-size: 13px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 11px; }
    .action { font-size: 11px; }
    .mono { font-size: 10px; }
  }
</style>
