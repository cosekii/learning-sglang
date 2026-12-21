<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import * as N from '../../ml-sys/numbers';

  type Tone = 'plain' | 'blue' | 'orange';
  type NodeFrame = { at: number; result?: string; resultZh?: string; body?: string; bodyZh?: string };
  type Node = { title: string; titleZh: string; result: string; resultZh: string; body: string; bodyZh: string; tone: Tone; bar?: number; compact?: boolean; dashed?: boolean; showAt?: number; record?: string; frames?: NodeFrame[] };
  type Line = { en: string; zh: string };
  type MobileText = { title: string; titleZh: string; subtitle: string; subtitleZh: string; foot: string; footZh: string; legend: string; legendZh: string; formulas?: Line[] };
  type Step = { caption: string; captionZh: string; title: string; titleZh: string; subtitle: string; subtitleZh: string; foot: string; footZh: string; legend: string; legendZh: string; nodes: Node[]; formulas: Line[]; flow?: boolean; carry?: Line; phoneGrid?: boolean; desktopH?: number; mobile?: MobileText };

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const fill = (tone: Tone) => tone === 'blue' ? 'var(--accent-soft)' : tone === 'orange' ? 'var(--gen-soft)' : 'var(--bg)';
  const stroke = (tone: Tone) => tone === 'blue' ? 'var(--accent)' : tone === 'orange' ? 'var(--gen)' : 'var(--line)';
  const steps: Step[] = [{
    caption: 'The target changes during RL. Online draft training reaches 1,667 tokens/s versus 1,464 frozen.',
    captionZh: 'RL 会更新 target，draft 也跟着学。在线版 1667 token/s，冻结版 1464。',
    title: 'Train the draft as the target changes', titleZh: 'target 改变时，draft 也学习',
    subtitle: 'online draft training = the draft learns from each RL batch', subtitleZh: '在线训练 = draft 也从每批 RL 数据学习',
    foot: 'Reported MiMo-7B-RL on an H200 cluster; not a local benchmark or whole-round speedup.',
    footZh: '文章报告的 MiMo-7B-RL H200 集群实验；不是本地实测或整轮加速。',
    legend: 'Orange = frozen draft · blue = online draft · bars share one scale', legendZh: '橙 = 冻结 draft · 蓝 = 在线 draft · 柱使用同一比例',
    nodes: [
      { title: 'FROZEN DRAFT', titleZh: '冻结 DRAFT', result: `${N.SPEC_FROZEN_ROLLOUT_TOKENS_S} tokens/s`, resultZh: `${N.SPEC_FROZEN_ROLLOUT_TOKENS_S} token/s`, body: 'MTP layer stays frozen', bodyZh: 'MTP 层保持冻结', tone: 'orange', bar: N.SPEC_FROZEN_ROLLOUT_TOKENS_S / N.SPEC_ONLINE_ROLLOUT_TOKENS_S },
      { title: 'ONLINE DRAFT', titleZh: '在线 DRAFT', result: `${N.SPEC_ONLINE_ROLLOUT_TOKENS_S} tokens/s`, resultZh: `${N.SPEC_ONLINE_ROLLOUT_TOKENS_S} token/s`, body: 'MTP layer updates too', bodyZh: 'MTP 层也更新', tone: 'blue', bar: 1 },
    ],
    formulas: [
      { en: 'RL round 1 → round 2: target weights change', zh: 'RL 第 1 轮 → 第 2 轮：target 权重改变' },
      { en: 'both: main RL updates target + shared tables', zh: '两种配置：主 RL 都更新 target 和共享表' },
      { en: 'Learning SGLang Ch. 15 Step 3: draft guesses; target verifies', zh: '第 1 本第 15 章第 3 步：draft 猜，target 验证' },
      { en: `${N.SPEC_ONLINE_ROLLOUT_TOKENS_S} − ${N.SPEC_FROZEN_ROLLOUT_TOKENS_S} = ${N.SPEC_ONLINE_ROLLOUT_TOKENS_S - N.SPEC_FROZEN_ROLLOUT_TOKENS_S} more tokens/s`, zh: `${N.SPEC_ONLINE_ROLLOUT_TOKENS_S} − ${N.SPEC_FROZEN_ROLLOUT_TOKENS_S} = 每秒多 ${N.SPEC_ONLINE_ROLLOUT_TOKENS_S - N.SPEC_FROZEN_ROLLOUT_TOKENS_S} token` },
      { en: `gain = ${N.SPEC_ONLINE_ROLLOUT_TOKENS_S} ÷ ${N.SPEC_FROZEN_ROLLOUT_TOKENS_S} − 1 = ${(N.SPEC_ONLINE_OVER_FROZEN * 100).toFixed(1)}%`, zh: `提升 = ${N.SPEC_ONLINE_ROLLOUT_TOKENS_S} ÷ ${N.SPEC_FROZEN_ROLLOUT_TOKENS_S} − 1 = ${(N.SPEC_ONLINE_OVER_FROZEN * 100).toFixed(1)}%` },
      { en: 'How can the draft learn the target’s next tokens?', zh: 'draft 怎样学习 target 的后续 token？' },
    ],
    mobile: {
      title: 'Train the draft too', titleZh: 'draft 也学习',
      subtitle: 'online training = draft learns during RL', subtitleZh: '在线训练 = draft 在 RL 中学习',
      foot: 'Reported H200 result; not a whole-round speedup.', footZh: '文章报告的 H200 结果；不是整轮加速。',
      legend: 'Orange = frozen · blue = online · one scale', legendZh: '橙 = 冻结 · 蓝 = 在线 · 同一比例',
      formulas: [
        { en: 'RL changes target weights', zh: 'RL 会改变 target 权重' },
        { en: 'Both: main RL updates shared target tables', zh: '两种配置：主 RL 都更新 target 共享表' },
        { en: 'Learning SGLang Ch. 15 Step 3', zh: '第 1 本第 15 章第 3 步' },
        { en: '1667 − 1464 = 203 more tokens/s', zh: '1667 − 1464 = 每秒多 203 token' },
        { en: '1667 ÷ 1464 − 1 = 13.9%', zh: '1667 ÷ 1464 − 1 = 13.9%' },
        { en: 'How does the draft learn?', zh: 'draft 怎样学习？' },
      ],
    },
  }, {
    caption: 'Each position has one hidden state. It holds the target’s internal notes at that position.',
    captionZh: '每个位置都有一个 hidden state。它是 target 的内部笔记。',
    title: 'The target leaves notes at every token', titleZh: 'target 在每个 token 位置留下笔记',
    subtitle: 'hidden state = computed notes at one token position', subtitleZh: 'hidden state = 一个 token 位置算出的内部笔记',
    foot: 'The five letters are example tokens; h(a) is computed notes, not another token.',
    footZh: '五个字母是示例 token；h(a) 是算出的笔记，不是新 token。',
    legend: 'Orange = target tokens and compute · blue = hidden states', legendZh: '橙 = target 的 token 和计算 · 蓝 = hidden state',
    flow: true,
    nodes: [
      { title: 'TARGET TOKENS', titleZh: 'TARGET 的 TOKEN', result: '[a, b, c, d, e]', resultZh: '[a, b, c, d, e]', body: 'source · unchanged', bodyZh: '原始序列不变', tone: 'orange', compact: true, showAt: 0, record: 'target-tokens' },
      { title: 'TARGET FORWARD', titleZh: 'TARGET 前向', result: 'waiting for token a', resultZh: '等待 token a', body: 'no output yet', bodyZh: '还没有输出', tone: 'orange', compact: true, showAt: 0, record: 'target-forward', frames: [
        { at: 1, result: 'token a → h(a)', resultZh: 'token a → h(a)', body: 'reads position a', bodyZh: '读取位置 a' },
      ] },
      { title: 'HIDDEN STATES', titleZh: 'HIDDEN STATE', result: 'hidden state pending', resultZh: '等待 hidden state', body: 'token a · no note yet', bodyZh: 'token a · 还没有笔记', tone: 'blue', compact: true, showAt: 0, record: 'position-a-hidden', frames: [
        { at: 2, result: '[h(a), h(b), …]', resultZh: '[h(a), h(b), …]', body: 'token a + note h(a)', bodyZh: 'token a + 笔记 h(a)' },
      ] },
    ],
    formulas: [
      { en: 'h(a) = target notes after processing position a', zh: 'h(a) = target 处理位置 a 后留下的笔记' },
      { en: 'each h contains numbers computed by the target', zh: '每个 h 都装着 target 算出的数' },
      { en: 'Learning SGLang Ch. 15 Step 5: hidden states feed a drafter', zh: '第 1 本第 15 章第 5 步：hidden state 可交给 draft' },
      { en: 'Next: which token clue joins h(a)?', zh: '下一步：哪个 token 线索与 h(a) 合并？' },
    ],
    mobile: {
      title: 'Target notes at each token', titleZh: '每个 token 位置的笔记',
      subtitle: 'hidden state = notes at one position', subtitleZh: 'hidden state = 一个位置的内部笔记',
      foot: 'Letters are tokens; h(a) is computed notes.', footZh: '字母是 token；h(a) 是算出的笔记。',
      legend: 'Orange = target · blue = hidden states', legendZh: '橙 = target · 蓝 = hidden state',
      formulas: [
        { en: 'h(a) = notes for position a', zh: 'h(a) = 位置 a 的笔记' },
        { en: 'Each h holds computed numbers', zh: '每个 h 都装着算出的数' },
        { en: 'Learning SGLang Ch. 15 Step 5 uses them', zh: '第 1 本第 15 章第 5 步用过它们' },
        { en: 'Next: add a token clue', zh: '下一步：加入 token 线索' },
      ],
    },
  }, {
    caption: 'Shift left once. Join h(a) with e(b) to predict c.',
    captionZh: 'token 序列先左移一格。h(a) 与 e(b) 合并后预测 c。',
    title: 'Pair target notes with the next token', titleZh: '把 target 笔记与下一个 token 配对',
    subtitle: 'embedding = the model’s number list for a token', subtitleZh: 'embedding = 模型给一个 token 的数列',
    foot: 'join puts two number lists side by side · — means no token.',
    footZh: 'join 把两组数并排摆放 · — 表示没有 token。',
    legend: 'Orange = token lists · blue = embeddings and MTP layer', legendZh: '橙 = token 序列 · 蓝 = embedding 与 MTP 层',
    flow: true,
    carry: { en: 'from Step 2: h(a)', zh: '第 2 步的 h(a)' },
    phoneGrid: true,
    nodes: [
      { title: 'TOKENS', titleZh: 'TOKEN 序列', result: '[a, b, c, d, e]', resultZh: '[a, b, c, d, e]', body: 'source: a → b → c', bodyZh: '原始：a → b → c', tone: 'orange', compact: true, showAt: 0, record: 'source-tokens' },
      { title: 'SHIFT LEFT ONCE', titleZh: '左移一格', result: '[a, b, c, d, e]', resultZh: '[a, b, c, d, e]', body: 'working copy', bodyZh: '工作序列', tone: 'orange', compact: true, showAt: 0, record: 'working-tokens', frames: [
        { at: 1, result: '[b, c, d, e, —]', resultZh: '[b, c, d, e, —]', body: 'shifted working copy', bodyZh: '工作序列已左移' },
      ] },
      { title: 'EMBEDDING', titleZh: 'EMBEDDING', result: 'embedding pending', resultZh: '等待 embedding', body: 'waits for token b', bodyZh: '等待 token b', tone: 'blue', compact: true, showAt: 0, record: 'next-token-embedding', frames: [
        { at: 2, result: '[e(b), e(c), …]', resultZh: '[e(b), e(c), …]', body: 'token b → e(b)', bodyZh: 'token b → e(b)' },
      ] },
      { title: 'MTP LAYER', titleZh: 'MTP 层', result: 'draft state pending', resultZh: '等待 draft state', body: 'needs h(a) + e(b)', bodyZh: '需要 h(a) + e(b)', tone: 'blue', compact: true, showAt: 0, record: 'mtp-draft-state', frames: [
        { at: 3, result: 'draft_hidden_state', resultZh: 'draft_hidden_state', body: 'join(h(a), e(b))', bodyZh: 'join(h(a), e(b))' },
      ] },
    ],
    formulas: [
      { en: 'at position a: the next token is b', zh: '在位置 a：下一个 token 是 b' },
      { en: 'e(b) = embedding of token b', zh: 'e(b) = token b 的 embedding' },
      { en: 'join(h(a), e(b)) → MTP layer → draft_hidden_state', zh: 'join(h(a), e(b)) → MTP 层 → draft_hidden_state' },
      { en: 'draft_hidden_state = draft notes for predicting c', zh: 'draft_hidden_state = 用来预测 c 的 draft 笔记' },
      { en: 'c is two positions after a', zh: 'c 在 a 后面第二个位置' },
    ],
    mobile: {
      title: 'Pair notes with the next token', titleZh: '笔记与下一个 token 配对',
      subtitle: 'embedding = a token’s model number list', subtitleZh: 'embedding = 模型给一个 token 的数列',
      foot: 'join puts two number lists together · — = no token.', footZh: 'join 把两组数并排摆放 · — 表示没有 token。',
      legend: 'Orange = tokens · blue = embeddings + MTP', legendZh: '橙 = token · 蓝 = embedding 与 MTP 层',
      formulas: [
        { en: 'join(h(a), e(b)) → MTP → draft_hidden_state', zh: 'join(h(a), e(b)) → MTP → draft_hidden_state' },
      ],
    },
  }, {
    caption: 'Shift left again to make labels. CE compares them with draft scores.',
    captionZh: '再左移一次就得到训练标签。CE 惩罚正确 token 得分太低。',
    title: 'The second shift makes training labels', titleZh: '第二次左移生成训练标签',
    subtitle: 'cross entropy (CE) = a penalty for scoring the right token too low', subtitleZh: 'cross entropy（CE）= 正确 token 得分太低就扣分',
    foot: 'Dashes have no label to score; lower CE means a better match to the labels.',
    footZh: '横线位置没有标签可评分；CE 越低，预测越符合标签。',
    legend: 'Orange = shifted tokens and labels · blue = draft forward and CE', legendZh: '橙 = 移位 token 与标签 · 蓝 = draft 前向与 CE',
    carry: { en: 'same draft_hidden_state · unchanged', zh: '同一个 draft_hidden_state · 不变' },
    phoneGrid: true,
    nodes: [
      { title: 'SHIFT ONCE', titleZh: '左移一次', result: '[b, c, d, e, —]', resultZh: '[b, c, d, e, —]', body: 'Step 3 · unchanged', bodyZh: '第 3 步序列不变', tone: 'orange', compact: true, showAt: 0, record: 'shift-once-input' },
      { title: 'SHIFT TWICE', titleZh: '左移两次', result: '[b, c, d, e, —]', resultZh: '[b, c, d, e, —]', body: 'working labels', bodyZh: '工作标签', tone: 'orange', compact: true, showAt: 0, record: 'working-labels', frames: [
        { at: 1, result: '[c, d, e, —, —]', resultZh: '[c, d, e, —, —]', body: 'position a → label c', bodyZh: '位置 a → 标签 c' },
      ] },
      { title: 'SHARED LM HEAD', titleZh: '共享 LM HEAD', result: 'scores pending', resultZh: '等待分数', body: 'reads carried state', bodyZh: '读取传来的状态', tone: 'blue', compact: true, showAt: 0, record: 'draft-scores', frames: [
        { at: 2, result: 'draft scores', resultZh: 'draft 分数', body: 'same state → scores', bodyZh: '同一状态 → 分数' },
      ] },
      { title: 'CE LOSS', titleZh: 'CE 损失', result: 'CE pending', resultZh: '等待 CE', body: 'needs scores + c', bodyZh: '需要分数 + c', tone: 'blue', compact: true, showAt: 0, record: 'draft-ce', frames: [
        { at: 3, result: 'CE computed', resultZh: 'CE 已计算', body: 'scores + label c → CE', bodyZh: '分数 + 标签 c → CE' },
      ] },
    ],
    formulas: [
      { en: 'position a: label c · two positions ahead', zh: '位置 a：标签是后面第二个位置的 c' },
      { en: 'draft_hidden_state → shared LM head → draft scores', zh: 'draft_hidden_state → 共享 LM head → draft 分数' },
      { en: 'LM head = token scorer shared by target and draft', zh: 'LM head = target 和 draft 共用的 token 打分器' },
      { en: 'labels + draft scores → CE loss', zh: '标签 + draft 分数 → CE 损失' },
      { en: 'higher scores for correct tokens make CE smaller', zh: '正确 token 得分越高，CE 越小' },
      { en: 'Next: how can CE teach only the draft?', zh: '下一步：CE 怎样只训练 draft？' },
    ],
    mobile: {
      title: 'The second shift makes labels', titleZh: '第二次左移生成标签',
      subtitle: 'CE = penalty for a low correct-token score', subtitleZh: 'CE = 正确 token 得分低就扣分',
      foot: 'Dashes have no labels; lower CE is better.', footZh: '横线没有标签；CE 越小越好。',
      legend: 'Orange = labels · blue = draft forward and CE', legendZh: '橙 = 标签 · 蓝 = draft 前向与 CE',
      formulas: [
        { en: 'labels + draft scores → CE', zh: '标签 + draft 分数 → CE' },
      ],
    },
  }, {
    caption: 'Detach stops auxiliary CE at target and shared tables. Main RL still updates them.',
    captionZh: 'detach 保留前向数值，挡住辅助 CE 更新 target 和共享表。主 RL 仍更新它们。',
    title: 'Detach keeps the draft lesson on the draft', titleZh: 'detach 把 draft 的课程留在 draft',
    subtitle: 'gradient = weight-change instructions · detach stops them on this branch', subtitleZh: 'gradient = 调整权重的信号 · detach 在这条分支挡住它们',
    foot: 'Only auxiliary CE is blocked; these weights are not frozen.',
    footZh: '这里只挡辅助 CE，不是永久冻结这些权重。',
    legend: 'Blue = trainable draft · orange dashed = detached target + shared tables', legendZh: '蓝 = 可训练的 draft · 橙色虚线 = detach 的 target 和共享表',
    carry: { en: 'one CE gradient · three branches', zh: '同一份 CE 梯度 · 三条分支' },
    phoneGrid: true,
    nodes: [
      { title: 'DRAFT CE', titleZh: 'DRAFT 的 CE', result: 'CE gradient ready', resultZh: 'CE 梯度已就绪', body: 'from Step 4', bodyZh: '来自第 4 步', tone: 'blue', compact: true, showAt: 0, record: 'auxiliary-ce' },
      { title: 'MTP LAYER', titleZh: 'MTP 层', result: 'waiting', resultZh: '等待', body: 'MTP branch', bodyZh: 'MTP 分支', tone: 'blue', compact: true, showAt: 0, record: 'mtp-gradient', frames: [
        { at: 1, result: 'gradient passes', resultZh: '梯度通过', body: 'MTP can learn', bodyZh: 'MTP 可以学习' },
      ] },
      { title: 'SHARED TABLES', titleZh: '共享表', result: 'waiting', resultZh: '等待', body: 'forward values kept', bodyZh: '前向数值不变', tone: 'orange', compact: true, dashed: true, showAt: 0, record: 'shared-gradient', frames: [
        { at: 2, result: 'gradient stopped', resultZh: '梯度停止', body: 'forward values kept', bodyZh: '前向数值不变' },
      ] },
      { title: 'TARGET TRUNK', titleZh: 'TARGET 主干', result: 'waiting', resultZh: '等待', body: 'forward h(a) kept', bodyZh: '前向 h(a) 不变', tone: 'orange', compact: true, dashed: true, showAt: 0, record: 'target-gradient', frames: [
        { at: 3, result: 'gradient stopped', resultZh: '梯度停止', body: 'forward h(a) kept', bodyZh: '前向 h(a) 不变' },
      ] },
    ],
    formulas: [
      { en: 'forward: token IDs → embedding → model numbers', zh: '前向：token ID → embedding → 模型数列' },
      { en: 'forward: draft_hidden_state → shared LM head → draft scores', zh: '前向：draft_hidden_state → 共享 LM head → draft 分数' },
      { en: 'CE → MTP layer: weight-change instructions pass', zh: 'CE → MTP 层：调整权重的信号通过' },
      { en: 'CE ✕→ target trunk', zh: 'CE ✕→ target 主干' },
      { en: 'CE ✕→ shared embedding + LM head', zh: 'CE ✕→ 共享 embedding 和 LM head' },
      { en: 'main RL updates target + shared tables', zh: '主 RL 仍更新 target 和共享表' },
    ],
    mobile: {
      title: 'Keep the lesson on the draft', titleZh: '把课程留在 draft',
      subtitle: 'gradient = weight-change instructions', subtitleZh: 'gradient = 调整权重的信号',
      foot: 'Auxiliary CE stops; the weights are not frozen.', footZh: '只挡辅助 CE，不是永久冻结权重。',
      legend: 'Blue = draft · orange dashed = detached', legendZh: '蓝 = draft · 橙色虚线 = detach',
      formulas: [
        { en: 'Main RL updates target + shared tables', zh: '主 RL 更新 target 和共享表' },
      ],
    },
  }, {
    caption: 'Shift and multiply two working masks. Keep positions with two valid future tokens.',
    captionZh: 'loss mask 左移两次后相乘。两个后续 token 都有效才计分。',
    title: 'Count only positions with two valid future tokens', titleZh: '只有两个后续 token 都有效才计分',
    subtitle: 'main-loss mask: 1 marks a valid token; 0 skips that token', subtitleZh: '主损失 mask：1 表示 token 有效，0 跳过该 token',
    foot: 'Constructed CP1, unpacked · position selection only; CE averaging is not shown.',
    footZh: '构造 CP1、未打包例 · 只选择位置，不展示 CE 求平均。',
    legend: 'Orange = original and shifted masks · blue = kept for draft CE', legendZh: '橙 = 原始与移位 mask · 蓝 = 保留给 draft CE',
    phoneGrid: true,
    nodes: [
      { title: 'ORIGINAL MASK', titleZh: '原始 MASK', result: `[${N.SPEC_EXAMPLE_MASK.join(', ')}]`, resultZh: `[${N.SPEC_EXAMPLE_MASK.join(', ')}]`, body: 'source · unchanged', bodyZh: '原始 mask 不变', tone: 'orange', compact: true, showAt: 0, record: 'original-mask' },
      { title: 'SHIFT ONCE', titleZh: '左移一次', result: `[${N.SPEC_EXAMPLE_MASK.join(', ')}]`, resultZh: `[${N.SPEC_EXAMPLE_MASK.join(', ')}]`, body: 'working mask 1', bodyZh: '工作 mask 1', tone: 'orange', compact: true, showAt: 0, record: 'working-mask-1', frames: [
        { at: 1, result: `[${N.SPEC_MASK_SHIFT_ONCE.join(', ')}]`, resultZh: `[${N.SPEC_MASK_SHIFT_ONCE.join(', ')}]`, body: 't+1 · shifted once', bodyZh: 't+1 · 左移一次' },
      ] },
      { title: 'SHIFT TWICE', titleZh: '左移两次', result: 'not created', resultZh: '尚未创建', body: 'needs mask 1', bodyZh: '需要 mask 1', tone: 'orange', compact: true, showAt: 0, record: 'working-mask-2', frames: [
        { at: 2, result: `[${N.SPEC_MASK_SHIFT_TWICE.join(', ')}]`, resultZh: `[${N.SPEC_MASK_SHIFT_TWICE.join(', ')}]`, body: 'mask 1 shifted again', bodyZh: 'mask 1 再左移' },
      ] },
      { title: 'KEEP FOR CE', titleZh: '保留计分', result: 'not computed', resultZh: '尚未计算', body: 'needs mask 1 + 2', bodyZh: '需要 mask 1 + 2', tone: 'blue', compact: true, showAt: 0, record: 'keep-mask', frames: [
        { at: 3, result: `[${N.SPEC_MTP_MASK.join(', ')}]`, resultZh: `[${N.SPEC_MTP_MASK.join(', ')}]`, body: 'mask 1 × mask 2', bodyZh: 'mask 1 × mask 2' },
      ] },
    ],
    formulas: [
      { en: 'keep = shift once × shift twice', zh: '保留 = 左移一次 × 左移两次' },
      { en: 'second position: 1 × 1 = 1 · original mask is 0', zh: '第二个位置：1 × 1 = 1 · 原始 mask 是 0' },
      { en: 't+1 supplies the input token; t+2 supplies the label', zh: 't+1 提供输入 token；t+2 提供标签' },
      { en: '1 counts for draft CE · 0 leaves it out', zh: '1 计入 draft CE · 0 跳过' },
      { en: 'Next: how is the selected CE weighted?', zh: '下一步：选出的 CE 怎样加权？' },
    ],
    mobile: {
      title: 'Keep two valid future tokens', titleZh: '两个后续 token 都有效才计分',
      subtitle: 'main-loss mask: 1 valid; 0 skips that token', subtitleZh: '主损失 mask：1 有效，0 跳过该 token',
      foot: 'Constructed CP1, unpacked · CE averaging not shown.', footZh: '构造 CP1、未打包例 · 只选位置，不展示 CE 求平均。',
      legend: 'Orange = original and shifted masks · blue = kept', legendZh: '橙 = 原始与移位 mask · 蓝 = 保留计分',
      formulas: [
        { en: 'Second position: 1 × 1 = 1 · original mask is 0', zh: '第二个位置：1 × 1 = 1 · 原始 mask 是 0' },
      ],
    },
  }, {
    caption: 'The twice-shifted mask sums to 2; only one position remains. Weighting changes CE 5 to 0.5.',
    captionZh: '左移两次的 mask 求和为 2，保留位置只有 1 个。CE 5 经加权变成 0.5。',
    title: 'Keep one position, still divide by 2', titleZh: '只留一个位置，仍除以 2',
    subtitle: 'weighted CE list = apply the mask, ×0.2, then ÷2',
    subtitleZh: '加权后的 CE 数列 = 先乘 mask 和 0.2，再除以 2',
    foot: 'Constructed CP1, unpacked example; CE values are teaching inputs.',
    footZh: 'CP1、未打包的构造示例；CE 数值是教学输入。',
    legend: 'Orange = inputs · grey = recipe · blue = weighted CE', legendZh: '橙 = 输入 · 灰 = 配置 · 蓝 = 加权后的 CE',
    nodes: [
      { title: 'TWICE-SHIFTED MASK', titleZh: '左移两次的 MASK', result: `[${N.SPEC_MASK_SHIFT_TWICE.join(', ')}]`, resultZh: `[${N.SPEC_MASK_SHIFT_TWICE.join(', ')}]`, body: `sum = ${N.SPEC_MTP_DENOMINATOR}`, bodyZh: `求和 = ${N.SPEC_MTP_DENOMINATOR}`, tone: 'orange', compact: true },
      { title: 'KEEP MASK · STEP 6', titleZh: '保留 MASK · 第 6 步', result: `[${N.SPEC_MTP_MASK.join(', ')}]`, resultZh: `[${N.SPEC_MTP_MASK.join(', ')}]`, body: `one position stays`, bodyZh: `只留一个位置`, tone: 'orange', compact: true },
      { title: 'ONE-LAYER RECIPE', titleZh: '一层 MTP 的配置', result: `scale = ${N.SPEC_MTP_LAYER_SCALE}`, resultZh: `系数 = ${N.SPEC_MTP_LAYER_SCALE}`, body: `${N.SPEC_MTP_LOSS_SCALING_FACTOR} ÷ ${N.SPEC_MTP_LAYER_COUNT}`, bodyZh: `${N.SPEC_MTP_LOSS_SCALING_FACTOR} ÷ ${N.SPEC_MTP_LAYER_COUNT}`, tone: 'plain', compact: true },
    ],
    formulas: [
      { en: `CE [${N.SPEC_MTP_CE_VALUES.join(', ')}] × keep [${N.SPEC_MTP_MASK.join(', ')}]`, zh: `CE [${N.SPEC_MTP_CE_VALUES.join(', ')}] × 保留 [${N.SPEC_MTP_MASK.join(', ')}]` },
      { en: `second position: ${N.SPEC_MTP_LAYER_SCALE} × ${N.SPEC_MTP_MASKED_CE[1]} ÷ ${N.SPEC_MTP_DENOMINATOR} = ${N.SPEC_MTP_AUXILIARY[1]}`, zh: `第二个位置：${N.SPEC_MTP_LAYER_SCALE} × ${N.SPEC_MTP_MASKED_CE[1]} ÷ ${N.SPEC_MTP_DENOMINATOR} = ${N.SPEC_MTP_AUXILIARY[1]}` },
      { en: `Here, ÷ kept count ${N.SPEC_MTP_KEPT_COUNT} gives the wrong ${(N.SPEC_MTP_LAYER_SCALE * N.SPEC_MTP_MASKED_CE[1] / N.SPEC_MTP_KEPT_COUNT).toFixed(1)}`, zh: `本例若除以保留位置数 ${N.SPEC_MTP_KEPT_COUNT}，会错算成 ${(N.SPEC_MTP_LAYER_SCALE * N.SPEC_MTP_MASKED_CE[1] / N.SPEC_MTP_KEPT_COUNT).toFixed(1)}` },
      { en: 'Next: compare reported rollout throughput', zh: '下一步：比较公开实验的 rollout 吞吐' },
    ],
    mobile: {
      title: 'Keep one, still divide by 2', titleZh: '只留一个，仍除以 2',
      subtitle: 'mask, ×0.2, then ÷2', subtitleZh: '先乘 mask 和 0.2，再除以 2',
      foot: 'Constructed CP1, unpacked example.', footZh: 'CP1、未打包的构造示例。',
      legend: 'Orange = inputs · grey = recipe · blue = weighted CE', legendZh: '橙 = 输入 · 灰 = 配置 · 蓝 = 加权后的 CE',
      formulas: [
        { en: `CE [${N.SPEC_MTP_CE_VALUES.join(', ')}] × keep [${N.SPEC_MTP_MASK.join(', ')}]`, zh: `CE [${N.SPEC_MTP_CE_VALUES.join(', ')}] × 保留 [${N.SPEC_MTP_MASK.join(', ')}]` },
        { en: `second position: ${N.SPEC_MTP_LAYER_SCALE} × ${N.SPEC_MTP_MASKED_CE[1]} ÷ ${N.SPEC_MTP_DENOMINATOR} = ${N.SPEC_MTP_AUXILIARY[1]}`, zh: `第二个位置：${N.SPEC_MTP_LAYER_SCALE} × ${N.SPEC_MTP_MASKED_CE[1]} ÷ ${N.SPEC_MTP_DENOMINATOR} = ${N.SPEC_MTP_AUXILIARY[1]}` },
        { en: `Here, ÷ kept count ${N.SPEC_MTP_KEPT_COUNT} gives the wrong ${(N.SPEC_MTP_LAYER_SCALE * N.SPEC_MTP_MASKED_CE[1] / N.SPEC_MTP_KEPT_COUNT).toFixed(1)}`, zh: `本例若除以保留位置数 ${N.SPEC_MTP_KEPT_COUNT}，会错算成 ${(N.SPEC_MTP_LAYER_SCALE * N.SPEC_MTP_MASKED_CE[1] / N.SPEC_MTP_KEPT_COUNT).toFixed(1)}` },
        { en: 'Next: reported rollout throughput', zh: '下一步：公开实验的 rollout 吞吐' },
      ],
    },
  }, {
    caption: 'Online training gives the highest reported rollout throughput. It is 36.8% above no speculation.',
    captionZh: '在线训练的 rollout 吞吐最高。比不用投机高 36.8%。',
    title: 'Compare rollout throughput on one scale', titleZh: '用同一比例比较 rollout 吞吐',
    subtitle: 'same MiMo-7B-RL H200 experiment · tokens generated per second', subtitleZh: '同一 MiMo-7B-RL H200 实验 · 每秒生成 token 数',
    foot: 'Reported table; no whole-round time or exact tokens-per-target-pass values.',
    footZh: '文章汇总表；没有整轮时间或每次 target 计算接收的精确 token 数。',
    legend: 'Grey = no spec · orange = frozen · blue = online · one scale', legendZh: '灰 = 不用投机 · 橙 = 冻结 · 蓝 = 在线 · 同一比例',
    nodes: [
      { title: 'NO SPEC', titleZh: '不用投机', result: `${N.SPEC_NO_SPEC_ROLLOUT_TOKENS_S} tokens/s`, resultZh: `${N.SPEC_NO_SPEC_ROLLOUT_TOKENS_S} token/s`, body: 'target decodes normally', bodyZh: 'target 平常 decode', tone: 'plain', bar: N.SPEC_NO_SPEC_ROLLOUT_TOKENS_S / N.SPEC_ONLINE_ROLLOUT_TOKENS_S, compact: true },
      { title: 'FROZEN SPEC', titleZh: '冻结投机', result: `${N.SPEC_FROZEN_ROLLOUT_TOKENS_S} tokens/s`, resultZh: `${N.SPEC_FROZEN_ROLLOUT_TOKENS_S} token/s`, body: 'no auxiliary CE on MTP', bodyZh: 'MTP 层不受辅助 CE 训练', tone: 'orange', bar: N.SPEC_FROZEN_ROLLOUT_TOKENS_S / N.SPEC_ONLINE_ROLLOUT_TOKENS_S, compact: true },
      { title: 'ONLINE SPEC', titleZh: '在线投机', result: `${N.SPEC_ONLINE_ROLLOUT_TOKENS_S} tokens/s`, resultZh: `${N.SPEC_ONLINE_ROLLOUT_TOKENS_S} token/s`, body: 'auxiliary CE trains MTP', bodyZh: '辅助 CE 训练 MTP 层', tone: 'blue', bar: 1, compact: true },
    ],
    formulas: [
      { en: `frozen vs no: ${N.SPEC_FROZEN_ROLLOUT_TOKENS_S} ÷ ${N.SPEC_NO_SPEC_ROLLOUT_TOKENS_S} − 1 = ${(N.SPEC_FROZEN_OVER_NO_SPEC * 100).toFixed(1)}%`, zh: `冻结对不用：${N.SPEC_FROZEN_ROLLOUT_TOKENS_S} ÷ ${N.SPEC_NO_SPEC_ROLLOUT_TOKENS_S} − 1 = ${(N.SPEC_FROZEN_OVER_NO_SPEC * 100).toFixed(1)}%` },
      { en: `online vs frozen: ${N.SPEC_ONLINE_ROLLOUT_TOKENS_S} ÷ ${N.SPEC_FROZEN_ROLLOUT_TOKENS_S} − 1 = ${(N.SPEC_ONLINE_OVER_FROZEN * 100).toFixed(1)}%`, zh: `在线对冻结：${N.SPEC_ONLINE_ROLLOUT_TOKENS_S} ÷ ${N.SPEC_FROZEN_ROLLOUT_TOKENS_S} − 1 = ${(N.SPEC_ONLINE_OVER_FROZEN * 100).toFixed(1)}%` },
      { en: `online vs no: ${N.SPEC_ONLINE_ROLLOUT_TOKENS_S} ÷ ${N.SPEC_NO_SPEC_ROLLOUT_TOKENS_S} − 1 = ${(N.SPEC_ONLINE_OVER_NO_SPEC * 100).toFixed(1)}%`, zh: `在线对不用：${N.SPEC_ONLINE_ROLLOUT_TOKENS_S} ÷ ${N.SPEC_NO_SPEC_ROLLOUT_TOKENS_S} − 1 = ${(N.SPEC_ONLINE_OVER_NO_SPEC * 100).toFixed(1)}%` },
      { en: 'target drift can widen the draft–target probability gap', zh: 'target 漂移可能扩大 draft 与 target 的概率差距' },
      { en: 'accepts can fall · online MTP training follows the target', zh: '接受数可能下降 · 在线 MTP 训练跟随 target' },
      { en: 'reported online: accept length ↑ and MTP loss ↓', zh: '在线实验报告：accept length ↑、MTP loss ↓' },
      { en: 'Learning SGLang Ch. 15 Step 8: more accepted tokens per target pass can raise throughput', zh: '第 1 本第 15 章第 8 步：每次 target 计算接受更多 token 可提高吞吐' },
      { en: 'Next: what training time does online learning add?', zh: '下一步：在线学习增加多少训练时间？' },
    ],
    mobile: {
      title: 'Rollout throughput, one scale', titleZh: '同一比例比较 rollout 吞吐',
      subtitle: 'Same H200 test · generated tokens/s', subtitleZh: '同一 H200 实验 · 每秒生成 token',
      foot: 'Reported table; no whole-round or exact per-pass counts.', footZh: '文章汇总表；没有整轮或每次计算的精确接收数。',
      legend: 'Grey = none · orange = frozen · blue = online', legendZh: '灰 = 不用 · 橙 = 冻结 · 蓝 = 在线',
      formulas: [
        { en: 'Frozen vs no: 20.1%', zh: '冻结对不用：20.1%' },
        { en: 'Online vs frozen: 13.9%', zh: '在线对冻结：13.9%' },
        { en: 'Online vs no: 36.8%', zh: '在线对不用：36.8%' },
        { en: 'target drift can widen the probability gap', zh: 'target 漂移可能扩大概率差距' },
        { en: 'accepts can fall · online MTP follows target', zh: '接受数可能下降 · 在线 MTP 跟随 target' },
        { en: 'reported online: accept length ↑, MTP loss ↓', zh: '在线实验：accept length ↑、MTP loss ↓' },
        { en: 'Ch. 15 Step 8: accepts share target-pass cost', zh: '第 15 章第 8 步：接受 token 分摊 target 计算成本' },
        { en: 'Next: the training-time cost', zh: '下一步：训练时间成本' },
      ],
    },
  }, {
    caption: 'The reported training metric is 7 seconds higher online. Which training steps it covers is unspecified.',
    captionZh: '报告的训练指标在线版高 7 秒。原文没说这些秒数覆盖哪些训练步。',
    title: 'The online draft’s reported metric is 7 seconds higher', titleZh: '在线 draft 的报告指标高 7 秒',
    subtitle: 'reported training seconds · which training steps they cover is not reported', subtitleZh: '报告的训练秒数 · 覆盖哪些训练步未说明',
    foot: 'This is not a full RL-round timeline.',
    footZh: '这不是完整 RL 轮次时间线。',
    legend: 'Grey = no spec · orange = frozen · blue = online · one scale', legendZh: '灰 = 不用投机 · 橙 = 冻结 · 蓝 = 在线 · 同一比例',
    nodes: [
      { title: 'NO SPEC', titleZh: '不用投机', result: `${N.SPEC_NO_SPEC_TRAIN_S} s`, resultZh: `${N.SPEC_NO_SPEC_TRAIN_S} 秒`, body: 'no draft training', bodyZh: '不训练 draft', tone: 'plain', bar: N.SPEC_NO_SPEC_TRAIN_S / N.SPEC_ONLINE_TRAIN_S, compact: true },
      { title: 'FROZEN SPEC', titleZh: '冻结投机', result: `${N.SPEC_FROZEN_TRAIN_S} s`, resultZh: `${N.SPEC_FROZEN_TRAIN_S} 秒`, body: 'no auxiliary CE on MTP', bodyZh: 'MTP 层不受辅助 CE 训练', tone: 'orange', bar: N.SPEC_FROZEN_TRAIN_S / N.SPEC_ONLINE_TRAIN_S, compact: true },
      { title: 'ONLINE SPEC', titleZh: '在线投机', result: `${N.SPEC_ONLINE_TRAIN_S} s`, resultZh: `${N.SPEC_ONLINE_TRAIN_S} 秒`, body: 'draft learns too', bodyZh: 'draft 也学习', tone: 'blue', bar: 1, compact: true },
    ],
    formulas: [
      { en: `online − no: ${N.SPEC_ONLINE_TRAIN_S} − ${N.SPEC_NO_SPEC_TRAIN_S} = ${N.SPEC_ONLINE_EXTRA_TRAIN_S} s`, zh: `在线 − 不用：${N.SPEC_ONLINE_TRAIN_S} − ${N.SPEC_NO_SPEC_TRAIN_S} = ${N.SPEC_ONLINE_EXTRA_TRAIN_S} 秒` },
      { en: `online − frozen: ${N.SPEC_ONLINE_TRAIN_S} − ${N.SPEC_FROZEN_TRAIN_S} = ${N.SPEC_ONLINE_EXTRA_FROZEN_TRAIN_S} s`, zh: `在线 − 冻结：${N.SPEC_ONLINE_TRAIN_S} − ${N.SPEC_FROZEN_TRAIN_S} = ${N.SPEC_ONLINE_EXTRA_FROZEN_TRAIN_S} 秒` },
      { en: `training increase: ${N.SPEC_ONLINE_TRAIN_S} ÷ ${N.SPEC_NO_SPEC_TRAIN_S} − 1 = ${(N.SPEC_ONLINE_TRAIN_OVER_NO_SPEC * 100).toFixed(1)}%`, zh: `训练增加：${N.SPEC_ONLINE_TRAIN_S} ÷ ${N.SPEC_NO_SPEC_TRAIN_S} − 1 = ${(N.SPEC_ONLINE_TRAIN_OVER_NO_SPEC * 100).toFixed(1)}%` },
      { en: 'tokens/s and training seconds measure different parts', zh: 'token/s 与训练秒数衡量不同部分' },
      { en: 'Next: model answer → program reply → model answer', zh: '下一章：模型回答 → 程序回复 → 模型回答' },
      { en: 'Which tokens does the second model call need?', zh: '第二次模型调用需要哪些 token？' },
    ],
    mobile: {
      title: 'Reported metric is 7 seconds higher', titleZh: '报告指标高 7 秒',
      subtitle: 'Training seconds · steps covered not reported', subtitleZh: '训练秒数 · 覆盖哪些训练步未说明',
      foot: 'Not a full RL-round timeline.', footZh: '这不是整轮时间线。',
      legend: 'Grey = none · orange = frozen · blue = online', legendZh: '灰 = 不用 · 橙 = 冻结 · 蓝 = 在线',
      formulas: [
        { en: 'Online − no: 148 − 141 = 7 s', zh: '在线 − 不用：148 − 141 = 7 秒' },
        { en: 'Online − frozen: 148 − 143 = 5 s', zh: '在线 − 冻结：148 − 143 = 5 秒' },
        { en: 'Training increase: 5.0%', zh: '训练增加：5.0%' },
        { en: 'Throughput is not whole-round speed', zh: '吞吐不等于整轮速度' },
        { en: 'Next: answer → program reply → answer', zh: '下一章：回答 → 程序回复 → 回答' },
        { en: 'Which tokens does the second call need?', zh: '第二次调用需要哪些 token？' },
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
  const PHASE_COUNTS = [3, 4, 5, 5, 5, 5, 5, 4, 4];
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
  const ceOperations = [
    { en: 'START · CE FROM STEP 4', zh: '开始 · 第 4 步的 CE' },
    { en: '× KEEP MASK', zh: '× 保留 MASK' },
    { en: `× ${N.SPEC_MTP_LAYER_SCALE}`, zh: `× ${N.SPEC_MTP_LAYER_SCALE}` },
    { en: `÷ ${N.SPEC_MTP_DENOMINATOR} · MASK SUM`, zh: `÷ ${N.SPEC_MTP_DENOMINATOR} · mask 求和` },
    { en: 'WEIGHTED CE LIST', zh: '加权后的 CE 数列' },
  ];
  const ceRecord = $derived(phase === 0 ? N.SPEC_MTP_CE_VALUES : phase === 1 ? N.SPEC_MTP_MASKED_CE : phase === 2 ? N.SPEC_MTP_SCALED_CE : N.SPEC_MTP_AUXILIARY);
  const ceOperation = $derived(ceOperations[Math.min(phase, ceOperations.length - 1)]);
  const currentFrame = (node: Node) => node.frames?.filter((frame) => frame.at <= phase).at(-1);
  const nodeView = (node: Node) => ({ ...node, ...currentFrame(node) });
  const nodeChanged = (node: Node) => currentFrame(node)?.at === phase && phase > 0;
  const start = 80;
  const formulas = $derived(phone && cur.mobile?.formulas ? cur.mobile.formulas : cur.formulas);
  const formulaStart = 290;
  const phoneFormulaStart = $derived(cur.phoneGrid ? start + Math.ceil(cur.nodes.length / 2) * 78 + 12 : start + cur.nodes.length * 96 + 15);
  const phoneFormulaGap = $derived(cur.phoneGrid ? 20 : 27);
  const legendY = $derived(phone ? phoneFormulaStart + formulas.length * phoneFormulaGap + (cur.phoneGrid ? 10 : 0) : formulaStart + (cur.formulas.length - 1) * 18 + 32);
  const H = $derived(step === 6 ? (phone ? 630 : 530) : phone ? legendY + (cur.phoneGrid ? 29 : 55) : Math.max(500, legendY + 24));
  const nodeW = (count: number) => count === 2 ? 260 : count === 3 ? 200 : 155;
  const nodeX = (i: number, count: number) => count === 2 ? 65 + i * 330 : count === 3 ? 35 + i * 225 : 25 + i * 175;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <defs><marker id="rl-spec-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--line)" /></marker></defs>
      <text x={phone ? 18 : 36} y="30" class="title">{phone ? t(cur.mobile?.title ?? cur.title, cur.mobile?.titleZh ?? cur.titleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 18 : 36} y="55" class="label">{phone ? t(cur.mobile?.subtitle ?? cur.subtitle, cur.mobile?.subtitleZh ?? cur.subtitleZh) : t(cur.subtitle, cur.subtitleZh)}</text>
      {#if cur.carry}<text x={W / 2} y={phone ? 70 : 85} text-anchor="middle" class="small strong" data-carried-record>{t(cur.carry.en, cur.carry.zh)}</text>{/if}
      {#if step === 6}
        {#if phone}
          {#each cur.nodes as node, i}
            {@const y = 80 + i * 86}
            <rect x="25" y={y} width="250" height="70" rx="11" fill={fill(node.tone)} stroke={stroke(node.tone)} />
            <text x="150" y={y + 20} text-anchor="middle" class="small strong">{t(node.title, node.titleZh)}</text>
            <text x="150" y={y + 43} text-anchor="middle" class="small">{t(node.result, node.resultZh)}</text>
            <text x="150" y={y + 61} text-anchor="middle" class="small">{t(node.body, node.bodyZh)}</text>
          {/each}
          <text x="150" y="350" text-anchor="middle" class="small strong" data-ce-operation>{t(ceOperation.en, ceOperation.zh)}</text>
          <rect x="25" y="370" width="250" height="75" rx="12" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--gen)'} />
          <text x="150" y="415" text-anchor="middle" class="result" data-ce-record>[{ceRecord.join(', ')}]</text>
          <g opacity={phase >= 4 ? 1 : 0}>
            {#each formulas as line, i}<text x="150" y={480 + i * 24} text-anchor="middle" class={i === 1 ? 'result' : 'small'}>{t(line.en, line.zh)}</text>{/each}
            <rect x="20" y="566" width="10" height="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="36" y="575" class="small">{t('Orange = inputs', '橙 = 输入')}</text>
            <rect x="155" y="566" width="10" height="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="171" y="575" class="small">{t('grey = recipe', '灰 = 配置')}</text>
            <rect x="65" y="586" width="10" height="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="81" y="595" class="small">{t('blue = weighted CE', '蓝 = 加权后的 CE')}</text>
          </g>
        {:else}
          {#each cur.nodes as node, i}
            {@const x = 30 + i * 230}
            <rect x={x} y="85" width="200" height="95" rx="11" fill={fill(node.tone)} stroke={stroke(node.tone)} />
            <text x={x + 100} y="110" text-anchor="middle" class="small strong">{t(node.title, node.titleZh)}</text>
            <text x={x + 100} y="140" text-anchor="middle" class="small">{t(node.result, node.resultZh)}</text>
            <text x={x + 100} y="165" text-anchor="middle" class="small">{t(node.body, node.bodyZh)}</text>
          {/each}
          <text x="360" y="220" text-anchor="middle" class="small strong" data-ce-operation>{t(ceOperation.en, ceOperation.zh)}</text>
          <rect x="80" y="240" width="560" height="90" rx="12" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--gen)'} />
          <text x="360" y="295" text-anchor="middle" class="result" data-ce-record>[{ceRecord.join(', ')}]</text>
          <g opacity={phase >= 4 ? 1 : 0}>
            {#each cur.formulas as line, i}<text x="360" y={370 + i * 24} text-anchor="middle" class={i === 1 ? 'result' : 'small'}>{t(line.en, line.zh)}</text>{/each}
            <rect x="150" y="466" width="10" height="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="166" y="475" class="small">{t('Orange = inputs', '橙 = 输入')}</text>
            <rect x="300" y="466" width="10" height="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="316" y="475" class="small">{t('grey = recipe', '灰 = 配置')}</text>
            <rect x="435" y="466" width="10" height="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="451" y="475" class="small">{t('blue = weighted CE', '蓝 = 加权后的 CE')}</text>
          </g>
        {/if}
      {:else if phone}
        {#each cur.nodes as node, i}
          {@const row = cur.phoneGrid ? Math.floor(i / 2) : i}
          {@const y = start + row * (cur.phoneGrid ? 78 : 96)}
          {@const x = cur.phoneGrid ? 10 + (i % 2) * 145 : 25}
          {@const w = cur.phoneGrid ? 135 : 250}
          {@const h = cur.phoneGrid ? 70 : 80}
          {@const view = nodeView(node)}
          <g opacity={phase >= (node.showAt ?? i) ? 1 : 0} data-record={node.record} data-record-active={nodeChanged(node) ? 'true' : undefined}>
            <rect x={x} y={y} width={w} height={h} rx="11" fill={fill(node.tone)} stroke={stroke(node.tone)} stroke-width={nodeChanged(node) ? 3 : 1.25} stroke-dasharray={node.dashed ? '5 4' : '0'} />
            <text x={x + w / 2} y={y + (cur.phoneGrid ? 17 : 20)} text-anchor="middle" class="small strong">{t(node.title, node.titleZh)}</text>
            <text x={x + w / 2} y={y + (cur.phoneGrid ? 39 : 43)} text-anchor="middle" class={node.compact ? 'small' : 'result'}>{t(view.result, view.resultZh)}</text>
            <text x={x + w / 2} y={y + (cur.phoneGrid ? 59 : 64)} text-anchor="middle" class="small">{t(view.body, view.bodyZh)}</text>
            {#if node.bar !== undefined}<rect x={x + 10} y={y + h - 8} width={w - 20} height="5" rx="2" fill="var(--bg)" /><rect x={x + 10} y={y + h - 8} width={(w - 20) * node.bar} height="5" rx="2" fill={stroke(node.tone)} />{/if}
            {#if cur.flow && !cur.phoneGrid && i < cur.nodes.length - 1}<line x1="150" y1={y + 80} x2="150" y2={y + 92} stroke="var(--line)" stroke-width="2.5" marker-end="url(#rl-spec-arrow)" opacity={phase > i ? 1 : 0} />{/if}
          </g>
        {/each}
        <g opacity={phase >= PHASE_COUNTS[step] - 1 ? 1 : 0}>
          {#each formulas as line, i}<text x="150" y={phoneFormulaStart + i * phoneFormulaGap} text-anchor="middle" class={cur.phoneGrid ? 'small' : i === 0 ? 'result' : 'small'}>{t(line.en, line.zh)}</text>{/each}
          {#if step === 5}
            <rect x="22" y={legendY - 9} width="10" height="10" fill="var(--gen-soft)" stroke="var(--gen)" data-swatch="orange" />
            <text x="38" y={legendY} class="small">{t('original + shifts', '原始 + 移位')}</text>
            <rect x="165" y={legendY - 9} width="10" height="10" fill="var(--accent-soft)" stroke="var(--accent)" data-swatch="blue" />
            <text x="181" y={legendY} class="small">{t('keep', '保留')}</text>
          {:else}
            <text x="150" y={legendY} text-anchor="middle" class="small">{t(cur.mobile?.legend ?? cur.legend, cur.mobile?.legendZh ?? cur.legendZh)}</text>
          {/if}
        </g>
      {:else}
        {#each cur.nodes as node, i}
          {@const w = nodeW(cur.nodes.length)}
          {@const x = nodeX(i, cur.nodes.length)}
          {@const view = nodeView(node)}
          <g opacity={phase >= (node.showAt ?? i) ? 1 : 0} data-record={node.record} data-record-active={nodeChanged(node) ? 'true' : undefined}>
            <rect x={x} y="105" width={w} height="160" rx="12" fill={fill(node.tone)} stroke={stroke(node.tone)} stroke-width={nodeChanged(node) ? 3 : 1.25} stroke-dasharray={node.dashed ? '5 4' : '0'} />
            <text x={x + w / 2} y="137" text-anchor="middle" class="small strong">{t(node.title, node.titleZh)}</text>
            <text x={x + w / 2} y="180" text-anchor="middle" class={node.compact ? 'small' : 'result'}>{t(view.result, view.resultZh)}</text>
            <text x={x + w / 2} y={node.bar === undefined ? 222 : 211} text-anchor="middle" class="small">{t(view.body, view.bodyZh)}</text>
            {#if node.bar !== undefined}<rect x={x + 10} y="237" width={w - 20} height="10" rx="3" fill="var(--bg)" /><rect x={x + 10} y="237" width={(w - 20) * node.bar} height="10" rx="3" fill={stroke(node.tone)} />{/if}
            {#if cur.flow && i < cur.nodes.length - 1}<line x1={x + w} y1="185" x2={nodeX(i + 1, cur.nodes.length)} y2="185" stroke="var(--line)" stroke-width="2.5" marker-end="url(#rl-spec-arrow)" opacity={phase > i ? 1 : 0} />{/if}
          </g>
        {/each}
        <g opacity={phase >= PHASE_COUNTS[step] - 1 ? 1 : 0}>
          {#each cur.formulas as line, i}<text x="360" y={formulaStart + i * 18} text-anchor="middle" class={i === 0 ? 'result' : 'small'}>{t(line.en, line.zh)}</text>{/each}
          {#if step === 5}
            <rect x="130" y={legendY - 9} width="10" height="10" fill="var(--gen-soft)" stroke="var(--gen)" data-swatch="orange" />
            <text x="146" y={legendY} class="small">{t('original + shifted masks', '原始 + 移位 mask')}</text>
            <rect x="430" y={legendY - 9} width="10" height="10" fill="var(--accent-soft)" stroke="var(--accent)" data-swatch="blue" />
            <text x="446" y={legendY} class="small">{t('kept for draft CE', '保留给 draft CE')}</text>
          {:else}
            <text x="360" y={legendY} text-anchor="middle" class="small">{t(cur.legend, cur.legendZh)}</text>
          {/if}
        </g>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(cur.mobile?.foot ?? cur.foot, cur.mobile?.footZh ?? cur.footZh) : t(cur.foot, cur.footZh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh} deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  .viz :global(.tag) { font-size: 11px; }
  @media (max-width: 600px) { .title { font-size: 16px; } .label, .small { font-size: 12px; } .result { font-size: 12px; } }
</style>
