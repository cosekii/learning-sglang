<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import * as N from '../../ml-sys/numbers';

  type Tone = 'plain' | 'blue' | 'orange';
  type Node = { title: string; titleZh: string; result: string; resultZh: string; body: string; bodyZh: string; tone: Tone; bar?: number; compact?: boolean; dashed?: boolean };
  type Line = { en: string; zh: string };
  type MobileText = { title: string; titleZh: string; subtitle: string; subtitleZh: string; foot: string; footZh: string; legend: string; legendZh: string; formulas?: Line[] };
  type Step = { caption: string; captionZh: string; title: string; titleZh: string; subtitle: string; subtitleZh: string; foot: string; footZh: string; legend: string; legendZh: string; nodes: Node[]; formulas: Line[]; flow?: boolean; mobile?: MobileText };

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const fill = (tone: Tone) => tone === 'blue' ? 'var(--accent-soft)' : tone === 'orange' ? 'var(--gen-soft)' : 'var(--bg)';
  const stroke = (tone: Tone) => tone === 'blue' ? 'var(--accent)' : tone === 'orange' ? 'var(--gen)' : 'var(--line)';
  const steps: Step[] = [{
    caption: `Same weights and the same token still get two scores: ${N.TIM_ROLLOUT_LOGPROB} from rollout, ${N.TIM_TRAINING_LOGPROB} from training.`,
    captionZh: `同一权重、同一个 token，两边给出两个分数：rollout ${N.TIM_ROLLOUT_LOGPROB}，训练 ${N.TIM_TRAINING_LOGPROB}。`,
    title: 'One token, two scores', titleZh: '同一个 token，两个分数',
    subtitle: 'log prob = the score a model gives one chosen token · closer to 0 = more likely', subtitleZh: 'log prob = 模型给一个被选 token 的分数 · 越接近 0 越可能',
    foot: 'Constructed values; Step 3 shows how a real run measures the gap.', footZh: '数值为构造例；真实运行的测量见第 3 步。',
    legend: 'Blue = rollout engine · orange = training engine', legendZh: '蓝 = rollout 引擎 · 橙 = 训练引擎',
    flow: true,
    nodes: [
      { title: 'SAMPLED TOKEN', titleZh: '采样出的 TOKEN', result: '“ York”', resultZh: '“ York”', body: 'one token chosen by rollout', bodyZh: 'rollout 选出的一个 token', tone: 'plain' },
      { title: 'ROLLOUT ENGINE', titleZh: 'ROLLOUT 引擎', result: `${N.TIM_ROLLOUT_LOGPROB}`, resultZh: `${N.TIM_ROLLOUT_LOGPROB}`, body: 'decode: one token at a time', bodyZh: 'decode：一次算一个 token', tone: 'blue' },
      { title: 'TRAINING ENGINE', titleZh: '训练引擎', result: `${N.TIM_TRAINING_LOGPROB}`, resultZh: `${N.TIM_TRAINING_LOGPROB}`, body: 'prefill: the whole batch at once', bodyZh: 'prefill：整批一起算', tone: 'orange' },
    ],
    formulas: [
      { en: 'both engines hold the same weights (Ch. 7)', zh: '两条引擎装的是同一版权重（第 7 章）' },
      { en: `gap = |${N.TIM_ROLLOUT_LOGPROB} − (${N.TIM_TRAINING_LOGPROB})| = ${N.TIM_LOGPROB_DIFF}`, zh: `差距 = |${N.TIM_ROLLOUT_LOGPROB} − (${N.TIM_TRAINING_LOGPROB})| = ${N.TIM_LOGPROB_DIFF}` },
      { en: 'the update divides by the sampler’s score (Ch. 8 Step 4’s ratio)', zh: '更新要除以采样时的分数（第 8 章第 4 步的 ratio）' },
      { en: 'with two different scores, that ratio is not 1 before any learning', zh: '两个分数不同，还没学习 ratio 就不是 1' },
      { en: 'Next: where does the gap come from?', zh: '下一步：差距从哪里来？' },
    ],
    mobile: {
      title: 'One token, two scores', titleZh: '一个 token，两个分数',
      subtitle: 'log prob = score for one token', subtitleZh: 'log prob = 一个 token 的分数',
      foot: 'Constructed values; Step 3 measures a real run.', footZh: '构造数值；第 3 步测量真实运行。',
      legend: 'Blue = rollout · orange = training', legendZh: '蓝 = rollout · 橙 = 训练',
      formulas: [
        { en: 'Both engines hold the same weights (Ch. 7)', zh: '两边是同一版权重（第 7 章）' },
        { en: `gap = ${N.TIM_LOGPROB_DIFF}`, zh: `差距 = ${N.TIM_LOGPROB_DIFF}` },
        { en: 'Updates divide by the sampler’s score', zh: '更新要除以采样时的分数' },
        { en: 'Two scores: the ratio is not 1', zh: '两个分数：ratio 不再是 1' },
        { en: 'Next: where is the gap from?', zh: '下一步：差距从哪里来？' },
      ],
    },
  }, {
    caption: 'Computers round every addition. Adding 0.1, 0.2 and 0.3 in two orders gives two answers.',
    captionZh: '计算机每次加法都要舍入。0.1、0.2、0.3 换两种顺序相加，会得到两个结果。',
    title: 'The same sum in two orders', titleZh: '同一批数，两种相加顺序',
    subtitle: 'float = the computer’s rounded decimal · it keeps about 16 digits', subtitleZh: 'float = 计算机舍入过的小数 · 只保留约 16 位',
    foot: 'A real rounding example; any programming console reproduces it.', footZh: '真实的舍入例子，任何编程控制台都能复现。',
    legend: 'Blue = left pair first · orange = right pair first', legendZh: '蓝 = 先加左边两个 · 橙 = 先加右边两个',
    nodes: [
      { title: 'SAME NUMBERS', titleZh: '同一批数', result: '0.1 · 0.2 · 0.3', resultZh: '0.1 · 0.2 · 0.3', body: 'three rounded decimals', bodyZh: '三个舍入过的小数', tone: 'plain' },
      { title: 'ORDER A', titleZh: '顺序 A', result: '(0.1 + 0.2) + 0.3 = 0.6000000000000001', resultZh: '(0.1 + 0.2) + 0.3 = 0.6000000000000001', body: 'one extra digit at the end', bodyZh: '末尾多出来一位', tone: 'blue', compact: true },
      { title: 'ORDER B', titleZh: '顺序 B', result: '0.1 + (0.2 + 0.3) = 0.6', resultZh: '0.1 + (0.2 + 0.3) = 0.6', body: 'exactly 0.6', bodyZh: '正好是 0.6', tone: 'orange', compact: true },
    ],
    formulas: [
      { en: 'every addition keeps about 16 digits and rounds the rest', zh: '每次加法只保留约 16 位，其余舍掉' },
      { en: 'a kernel is the GPU routine doing the sum; it picks the order by shape', zh: 'kernel 是做加法的 GPU 例程；它按形状选顺序' },
      { en: 'rollout decodes one token: tiny matrices · training prefills a batch: big ones', zh: 'rollout 一次一个 token：矩阵小 · 训练整批 prefill：矩阵大' },
      { en: 'different shapes → different splits → different order → a slightly different score', zh: '形状不同 → 拆分不同 → 顺序不同 → 分数差一点' },
      { en: 'Next: how big is the gap in a real run?', zh: '下一步：真实运行里差距有多大？' },
    ],
    mobile: {
      title: 'Two orders, two answers', titleZh: '两种顺序，两个结果',
      subtitle: 'float = rounded decimal, ≈16 digits', subtitleZh: 'float = 舍入小数，约 16 位',
      foot: 'A real example; any console reproduces it.', footZh: '真实例子，控制台可复现。',
      legend: 'Blue = left first · orange = right first', legendZh: '蓝 = 先左 · 橙 = 先右',
      formulas: [
        { en: 'Every addition rounds past ≈16 digits', zh: '每次加法约 16 位后舍入' },
        { en: 'kernel = the GPU routine; shape picks order', zh: 'kernel = GPU 例程；形状定顺序' },
        { en: 'Rollout: tiny matrices · training: big ones', zh: 'rollout 矩阵小 · 训练矩阵大' },
        { en: 'Different order → a slightly different score', zh: '顺序不同 → 分数差一点' },
        { en: 'Next: how big is a real gap?', zh: '下一步：真实差距多大？' },
      ],
    },
  }, {
    caption: 'A real run saves the rollout score with each sample, and training recomputes its own. slime reports the gap as metrics.',
    captionZh: '真实运行把 rollout 分数随样本保存，训练端再算自己的分数。slime 把差距报成指标。',
    title: 'Measure the gap first', titleZh: '先量出差距',
    subtitle: 'metric = a number the run reports about itself', subtitleZh: '指标 = 运行时报出来的数',
    foot: 'Switch and metric names come from slime’s mismatch helper; values depend on the run.', footZh: '开关与指标名来自 slime 的 mismatch helper；数值随运行而定。',
    legend: 'Blue = rollout side · orange = training side · plain = reported metrics', legendZh: '蓝 = rollout 侧 · 橙 = 训练侧 · 灰 = 报出的指标',
    flow: true,
    nodes: [
      { title: 'ROLLOUT SCORES', titleZh: 'ROLLOUT 分数', result: '--use-rollout-logprobs', resultZh: '--use-rollout-logprobs', body: 'saved with every sample', bodyZh: '随每个样本保存', tone: 'blue', compact: true },
      { title: 'TRAINING SCORES', titleZh: '训练分数', result: 'recomputed', resultZh: '重新计算', body: 'one forward over the batch', bodyZh: '对整批做一次前向', tone: 'orange' },
      { title: 'GAP METRICS', titleZh: '差距指标', result: 'abs diff · KL', resultZh: 'abs diff · KL', body: 'train_rollout_logprob_abs_diff and more', bodyZh: 'train_rollout_logprob_abs_diff 等', tone: 'plain', compact: true },
    ],
    formulas: [
      { en: '--get-mismatch-metrics: measure only; the loss does not change', zh: '--get-mismatch-metrics：只测量，不改变 loss' },
      { en: 'KL = one score for the distance between two probability lists; 0 = identical', zh: 'KL = 衡量两个概率列表距离的分数；0 = 完全一致' },
      { en: `slime’s GLM-5 alignment check passes below abs diff ${N.SLIME_LOGPROB_GATE}`, zh: `slime 的 GLM-5 对齐检查：abs diff 小于 ${N.SLIME_LOGPROB_GATE} 才通过` },
      { en: 'Next: two ways to close the gap', zh: '下一步：两种弥合差距的办法' },
    ],
    mobile: {
      title: 'Measure the gap', titleZh: '量出差距',
      subtitle: 'metric = a number the run reports', subtitleZh: '指标 = 运行报出的数',
      foot: 'Names from slime’s helper; values vary.', footZh: '名称来自 slime helper；数值不定。',
      legend: 'Blue = rollout · orange = training', legendZh: '蓝 = rollout · 橙 = 训练',
      formulas: [
        { en: '--get-mismatch-metrics: measure only', zh: '--get-mismatch-metrics：只测量' },
        { en: 'KL: distance of two probability lists; 0 = same', zh: 'KL：两个概率列表的距离；0 = 一致' },
        { en: `GLM-5 check: abs diff < ${N.SLIME_LOGPROB_GATE}`, zh: `GLM-5 检查：abs diff < ${N.SLIME_LOGPROB_GATE}` },
        { en: 'Next: two ways to close it', zh: '下一步：两种弥合办法' },
      ],
    },
  }, {
    caption: `Fix one: make both sides add in the same order. ${N.TML_COMPLETIONS.toLocaleString('en-US')} identical requests then give 1 answer instead of ${N.TML_UNIQUE_DEFAULT} — at a speed cost.`,
    captionZh: `办法一：让两边用同样的顺序相加。${N.TML_COMPLETIONS.toLocaleString('en-US')} 个相同请求的答案从 ${N.TML_UNIQUE_DEFAULT} 种变回 1 种，代价是速度。`,
    title: 'Align the kernels', titleZh: '对齐 kernel',
    subtitle: 'batch-invariant kernel = the same addition order for every batch size', subtitleZh: 'batch-invariant kernel = 任何 batch 大小都用同一相加顺序',
    foot: 'Reported by Thinking Machines and SGLang on their Qwen3 setups; not a local measurement.', footZh: 'Thinking Machines 与 SGLang 在各自 Qwen3 设置上报告；非本机实测。',
    legend: 'Blue = default kernels · orange = batch-invariant kernels', legendZh: '蓝 = 默认 kernel · 橙 = batch-invariant kernel',
    nodes: [
      { title: 'DEFAULT KERNELS', titleZh: '默认 KERNEL', result: `${N.TML_UNIQUE_DEFAULT} of ${N.TML_COMPLETIONS.toLocaleString('en-US')}`, resultZh: `${N.TML_COMPLETIONS.toLocaleString('en-US')} 个里 ${N.TML_UNIQUE_DEFAULT} 种`, body: `distinct answers · ${N.TML_BATCH_DEFAULT_S} s per batch`, bodyZh: `不同的答案 · 每批 ${N.TML_BATCH_DEFAULT_S} 秒`, tone: 'blue', bar: N.TML_BATCH_DEFAULT_S / N.TML_BATCH_ALIGNED_SLOW_S },
      { title: 'BATCH-INVARIANT', titleZh: 'BATCH-INVARIANT', result: `${N.TML_UNIQUE_ALIGNED} of ${N.TML_COMPLETIONS.toLocaleString('en-US')}`, resultZh: `${N.TML_COMPLETIONS.toLocaleString('en-US')} 个里 ${N.TML_UNIQUE_ALIGNED} 种`, body: `distinct answers · ${N.TML_BATCH_ALIGNED_FAST_S}–${N.TML_BATCH_ALIGNED_SLOW_S} s per batch`, bodyZh: `不同的答案 · 每批 ${N.TML_BATCH_ALIGNED_FAST_S}–${N.TML_BATCH_ALIGNED_SLOW_S} 秒`, tone: 'orange', bar: 1 },
      { title: 'RL WITH ALIGNMENT', titleZh: '对齐后的 RL', result: `KL = ${N.TML_KL_ALIGNED}`, resultZh: `KL = ${N.TML_KL_ALIGNED}`, body: `was ≈ ${N.TML_KL_REWEIGHTED} with reweighting`, bodyZh: `用修正权重时约为 ${N.TML_KL_REWEIGHTED}`, tone: 'plain' },
    ],
    formulas: [
      { en: `default: identical for ${N.TML_SHARED_TOKENS} tokens, splitting at token ${N.TML_DIVERGE_TOKEN}`, zh: `默认：前 ${N.TML_SHARED_TOKENS} 个 token 一致，第 ${N.TML_DIVERGE_TOKEN} 个分叉` },
      { en: 'batch-invariant: RMSNorm, matmul and attention keep one order', zh: 'batch-invariant：RMSNorm、matmul、attention 只用一种顺序' },
      { en: 'SGLang switch: --enable-deterministic-inference', zh: 'SGLang 开关：--enable-deterministic-inference' },
      { en: `cost on their setup: ${N.TML_BATCH_DEFAULT_S} s → ${N.TML_BATCH_ALIGNED_FAST_S}–${N.TML_BATCH_ALIGNED_SLOW_S} s per batch`, zh: `他们设置上的代价：每批 ${N.TML_BATCH_DEFAULT_S} 秒 → ${N.TML_BATCH_ALIGNED_FAST_S}–${N.TML_BATCH_ALIGNED_SLOW_S} 秒` },
      { en: 'Next: a fix that keeps the fast kernels', zh: '下一步：保留快速 kernel 的办法' },
    ],
    mobile: {
      title: 'Align the kernels', titleZh: '对齐 kernel',
      subtitle: 'batch-invariant = one order for any batch', subtitleZh: 'batch-invariant = 任意 batch 同一顺序',
      foot: 'Reported by Thinking Machines; not local.', footZh: 'Thinking Machines 报告；非本机实测。',
      legend: 'Blue = default · orange = batch-invariant', legendZh: '蓝 = 默认 · 橙 = batch-invariant',
      formulas: [
        { en: `Default: split at token ${N.TML_DIVERGE_TOKEN}`, zh: `默认：第 ${N.TML_DIVERGE_TOKEN} 个 token 分叉` },
        { en: 'One order: RMSNorm, matmul, attention', zh: '同一顺序：RMSNorm、matmul、attention' },
        { en: 'Switch: --enable-deterministic-inference', zh: '开关：--enable-deterministic-inference' },
        { en: `Cost: ${N.TML_BATCH_DEFAULT_S} s → ${N.TML_BATCH_ALIGNED_FAST_S}–${N.TML_BATCH_ALIGNED_SLOW_S} s a batch`, zh: `代价：每批 ${N.TML_BATCH_DEFAULT_S} → ${N.TML_BATCH_ALIGNED_FAST_S}–${N.TML_BATCH_ALIGNED_SLOW_S} 秒` },
        { en: 'Next: keep the fast kernels', zh: '下一步：保留快速 kernel' },
      ],
    },
  }, {
    caption: 'Fix two: keep the fast kernels and weight each token by trainer ÷ rollout. Out-of-range weights get truncated or masked.',
    captionZh: '办法二：保留快速 kernel，给每个 token 乘上「训练 ÷ rollout」的权重。超出范围的权重被截断或屏蔽。',
    title: 'Correct the update instead', titleZh: '改在更新里修正',
    subtitle: 'weight w = training score ÷ rollout score · w = 1 means the two agree', subtitleZh: '权重 w = 训练分数 ÷ rollout 分数 · w = 1 表示两边一致',
    foot: 'Bounds and switches come from slime’s mis.yaml example; the right bounds are tunable.', footZh: '区间与开关来自 slime 的 mis.yaml 示例；合适区间可调。',
    legend: 'Blue = computed per token · orange = a correction rule', legendZh: '蓝 = 逐 token 计算 · 橙 = 一条修正规则',
    flow: true,
    nodes: [
      { title: 'TOKEN WEIGHT', titleZh: 'TOKEN 权重', result: 'w = train ÷ rollout', resultZh: 'w = 训练 ÷ rollout', body: 'computed for every token', bodyZh: '每个 token 算一个', tone: 'blue', compact: true },
      { title: 'TIS · TRUNCATE', titleZh: 'TIS · 截断', result: `[${N.MIS_TIS_LOWER}, ${N.MIS_TIS_UPPER}]`, resultZh: `[${N.MIS_TIS_LOWER}, ${N.MIS_TIS_UPPER}]`, body: 'out-of-range w pulled to the edge', bodyZh: '超界的 w 拉回边界', tone: 'orange' },
      { title: 'MIS · MASK', titleZh: 'MIS · 屏蔽', result: 'w = 0', resultZh: 'w = 0', body: 'an out-of-range token teaches nothing', bodyZh: '超界的 token 不参与学习', tone: 'orange' },
      { title: 'VETO', titleZh: 'VETO', result: `< ${N.MIS_VETO}`, resultZh: `< ${N.MIS_VETO}`, body: 'one tiny w drops the whole sequence', bodyZh: '一个过小 w 弃掉整条序列', tone: 'orange', compact: true },
    ],
    formulas: [
      { en: 'switch: --use-tis with mis.yaml · levels: token, sequence, geometric', zh: '开关：--use-tis 加 mis.yaml · 层级：token、sequence、geometric' },
      { en: 'batch normalize: the weights average to 1 across the batch', zh: 'batch normalize：权重在整个 batch 上平均为 1' },
      { en: 'bypass: reuse rollout scores as the old policy, skipping one re-forward', zh: 'bypass：直接复用 rollout 分数当旧策略，省一次重算' },
      { en: `Thinking Machines: reweighting held RL’s KL at ≈ ${N.TML_KL_REWEIGHTED}`, zh: `Thinking Machines：修正权重把 RL 的 KL 保持在 ≈ ${N.TML_KL_REWEIGHTED}` },
      { en: 'Next: which fix should a run pick?', zh: '下一步：一次运行该选哪种？' },
    ],
    mobile: {
      title: 'Correct the update', titleZh: '在更新里修正',
      subtitle: 'w = train ÷ rollout · w = 1 means agree', subtitleZh: 'w = 训练 ÷ rollout · 1 表示一致',
      foot: 'Bounds from slime’s mis.yaml; tunable.', footZh: '区间来自 mis.yaml；可调。',
      legend: 'Blue = per token · orange = a rule', legendZh: '蓝 = 逐 token · 橙 = 规则',
      formulas: [
        { en: 'Switch: --use-tis + mis.yaml', zh: '开关：--use-tis + mis.yaml' },
        { en: 'Levels: token, sequence, geometric', zh: '层级：token、sequence、geometric' },
        { en: 'batch normalize: weights average to 1', zh: 'batch normalize：权重平均为 1' },
        { en: 'bypass: reuse rollout scores, skip re-forward', zh: 'bypass：复用 rollout 分数省重算' },
        { en: 'Next: which fix to pick?', zh: '下一步：选哪种？' },
      ],
    },
  }, {
    caption: 'Aligning is exact but slower; correcting keeps the speed but stays approximate. slime’s guide matches the fix to the goal.',
    captionZh: '对齐精确但更慢；修正保住速度但是近似。slime 的指南按目标选办法。',
    title: 'Pick by goal', titleZh: '按目标选办法',
    subtitle: 'exactness and speed trade off · both fixes need the rollout score saved', subtitleZh: '精确与速度互相取舍 · 两种办法都要保存 rollout 分数',
    foot: 'The matching advice is slime’s usage guide; no local benchmark.', footZh: '选择建议来自 slime 使用指南；非本机实测。',
    legend: 'Blue = align kernels · orange = correct the update', legendZh: '蓝 = 对齐 kernel · 橙 = 修正更新',
    nodes: [
      { title: 'ALIGN KERNELS', titleZh: '对齐 KERNEL', result: `exact · KL = ${N.TML_KL_ALIGNED}`, resultZh: `精确 · KL = ${N.TML_KL_ALIGNED}`, body: 'slower kernels, backend limits', bodyZh: 'kernel 更慢，后端受限', tone: 'blue' },
      { title: 'CORRECT THE UPDATE', titleZh: '修正更新', result: `approximate · KL ≈ ${N.TML_KL_REWEIGHTED}`, resultZh: `近似 · KL ≈ ${N.TML_KL_REWEIGHTED}`, body: 'fast kernels stay, bounds to tune', bodyZh: '保住快速 kernel，区间要调', tone: 'orange' },
    ],
    formulas: [
      { en: 'slime’s guide: to eliminate the gap → align · to keep throughput → correct', zh: 'slime 指南：要消除差距 → 对齐 · 要保住吞吐 → 修正' },
      { en: 'both need unprocessed rollout scores; trimming a response breaks the match', zh: '两者都要未加工的 rollout 分数；裁剪响应会破坏对应' },
      { en: 'Next: the numbers check out — can rollout itself generate less?', zh: '下一章：数值对上了，rollout 本身还能少生成些什么？' },
    ],
    mobile: {
      title: 'Pick by goal', titleZh: '按目标选',
      subtitle: 'exact vs fast · both need rollout scores', subtitleZh: '精确与速度取舍 · 都要 rollout 分数',
      foot: 'Advice from slime’s guide; not local.', footZh: '建议来自 slime 指南；非实测。',
      legend: 'Blue = align · orange = correct', legendZh: '蓝 = 对齐 · 橙 = 修正',
      formulas: [
        { en: 'Eliminate the gap → align', zh: '消除差距 → 对齐' },
        { en: 'Keep throughput → correct', zh: '保住吞吐 → 修正' },
        { en: 'Trimming responses breaks the match', zh: '裁剪响应会破坏对应' },
        { en: 'Next: can rollout generate less?', zh: '下一章：rollout 能少生成吗？' },
      ],
    },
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
    update();
    updateMotion();
    query.addEventListener('change', update);
    motion.addEventListener('change', updateMotion);
    return () => {
      query.removeEventListener('change', update);
      motion.removeEventListener('change', updateMotion);
    };
  });
  const PHASE_COUNTS = [4, 4, 4, 4, 5, 3];
  const PHASE_MS = 1000, REST_MS = 2800;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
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
  const W = $derived(phone ? 300 : 720);
  const start = 80;
  const formulas = $derived(phone && cur.mobile?.formulas ? cur.mobile.formulas : cur.formulas);
  const formulaStart = 290;
  const legendY = $derived(phone ? start + cur.nodes.length * 96 + 15 + formulas.length * 27 : formulaStart + (cur.formulas.length - 1) * 18 + 32);
  const H = $derived(phone ? legendY + 55 : Math.max(500, legendY + 24));
  const nodeW = (count: number) => count === 2 ? 260 : count === 3 ? 200 : 155;
  const nodeX = (i: number, count: number) => count === 2 ? 65 + i * 330 : count === 3 ? 35 + i * 225 : 25 + i * 175;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <defs><marker id="tim-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--line)" /></marker></defs>
      <text x={phone ? 18 : 36} y="30" class="title">{phone ? t(cur.mobile?.title ?? cur.title, cur.mobile?.titleZh ?? cur.titleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 18 : 36} y="55" class="label">{phone ? t(cur.mobile?.subtitle ?? cur.subtitle, cur.mobile?.subtitleZh ?? cur.subtitleZh) : t(cur.subtitle, cur.subtitleZh)}</text>
      {#if phone}
        {#each cur.nodes as node, i}
          {@const y = start + i * 96}
          <g opacity={phase >= i ? 1 : 0}>
            <rect x="25" y={y} width="250" height="80" rx="11" fill={fill(node.tone)} stroke={stroke(node.tone)} stroke-dasharray={node.dashed ? '5 4' : '0'} />
            <text x="150" y={y + 20} text-anchor="middle" class="small strong">{t(node.title, node.titleZh)}</text>
            <text x="150" y={y + 43} text-anchor="middle" class={node.compact ? 'small' : 'result'}>{t(node.result, node.resultZh)}</text>
            <text x="150" y={y + 64} text-anchor="middle" class="small">{t(node.body, node.bodyZh)}</text>
            {#if node.bar !== undefined}<rect x="35" y={y + 72} width="230" height="5" rx="2" fill="var(--bg)" /><rect x="35" y={y + 72} width={230 * node.bar} height="5" rx="2" fill={stroke(node.tone)} />{/if}
            {#if cur.flow && i < cur.nodes.length - 1}<line x1="150" y1={y + 80} x2="150" y2={y + 92} stroke="var(--line)" stroke-width="2.5" marker-end="url(#tim-arrow)" opacity={phase > i ? 1 : 0} />{/if}
          </g>
        {/each}
        <g opacity={phase >= PHASE_COUNTS[step] - 1 ? 1 : 0}>
          {#each formulas as line, i}<text x="150" y={start + cur.nodes.length * 96 + 15 + i * 27} text-anchor="middle" class={i === 0 ? 'result' : 'small'}>{t(line.en, line.zh)}</text>{/each}
          <text x="150" y={legendY} text-anchor="middle" class="small">{t(cur.mobile?.legend ?? cur.legend, cur.mobile?.legendZh ?? cur.legendZh)}</text>
        </g>
      {:else}
        {#each cur.nodes as node, i}
          {@const w = nodeW(cur.nodes.length)}
          {@const x = nodeX(i, cur.nodes.length)}
          <g opacity={phase >= i ? 1 : 0}>
            <rect x={x} y="105" width={w} height="160" rx="12" fill={fill(node.tone)} stroke={stroke(node.tone)} stroke-dasharray={node.dashed ? '5 4' : '0'} />
            <text x={x + w / 2} y="137" text-anchor="middle" class="small strong">{t(node.title, node.titleZh)}</text>
            <text x={x + w / 2} y="180" text-anchor="middle" class={node.compact ? 'small' : 'result'}>{t(node.result, node.resultZh)}</text>
            <text x={x + w / 2} y={node.bar === undefined ? 222 : 211} text-anchor="middle" class="small">{t(node.body, node.bodyZh)}</text>
            {#if node.bar !== undefined}<rect x={x + 10} y="237" width={w - 20} height="10" rx="3" fill="var(--bg)" /><rect x={x + 10} y="237" width={(w - 20) * node.bar} height="10" rx="3" fill={stroke(node.tone)} />{/if}
            {#if cur.flow && i < cur.nodes.length - 1}<line x1={x + w} y1="185" x2={nodeX(i + 1, cur.nodes.length)} y2="185" stroke="var(--line)" stroke-width="2.5" marker-end="url(#tim-arrow)" opacity={phase > i ? 1 : 0} />{/if}
          </g>
        {/each}
        <g opacity={phase >= PHASE_COUNTS[step] - 1 ? 1 : 0}>
          {#each cur.formulas as line, i}<text x="360" y={formulaStart + i * 18} text-anchor="middle" class={i === 0 ? 'result' : 'small'}>{t(line.en, line.zh)}</text>{/each}
          <text x="360" y={legendY} text-anchor="middle" class="small">{t(cur.legend, cur.legendZh)}</text>
        </g>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(cur.mobile?.foot ?? cur.foot, cur.mobile?.footZh ?? cur.footZh) : t(cur.foot, cur.footZh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  .viz :global(.tag) { font-size: 11px; }
  @media (max-width: 600px) { .title { font-size: 16px; } .label, .small { font-size: 12px; } .result { font-size: 12px; } }
</style>
