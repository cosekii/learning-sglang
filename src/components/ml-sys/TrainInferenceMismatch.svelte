<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import * as N from '../../ml-sys/numbers';

  type Tone = 'plain' | 'blue' | 'orange';
  type Node = { title: string; titleZh: string; result: string; resultZh: string; body: string; bodyZh: string; tone: Tone; compact?: boolean };
  type Line = { en: string; zh: string };
  type LegendItem = { tone: Tone; en: string; zh: string };
  type MobileText = { title: string; titleZh: string; subtitle: string; subtitleZh: string; foot: string; footZh: string; legend: LegendItem[]; formulas?: Line[] };
  type Step = { caption: string; captionZh: string; title: string; titleZh: string; subtitle: string; subtitleZh: string; foot: string; footZh: string; legend: LegendItem[]; nodes: Node[]; formulas: Line[]; flow?: boolean; mobile?: MobileText };

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const fill = (tone: Tone) => tone === 'blue' ? 'var(--accent-soft)' : tone === 'orange' ? 'var(--gen-soft)' : 'var(--bg)';
  const stroke = (tone: Tone) => tone === 'blue' ? 'var(--accent)' : tone === 'orange' ? 'var(--gen)' : 'var(--line)';
  const list = (values: number[]) => `[${values.join(', ')}]`;
  const steps: Step[] = [{
    caption: `Same context and weights still give two log probs. The ratio starts at ${N.TIM_PROB_RATIO_TEXT}, not 1.`,
    captionZh: `相同上下文和权重仍有两个 log prob。ratio 从 ${N.TIM_PROB_RATIO_TEXT} 开始，不是 1。`,
    title: 'One token, two scores', titleZh: '同一个 token，两个分数',
    subtitle: 'log prob = log of the chosen token’s probability · at most 0', subtitleZh: 'log prob = 被选 token 概率的对数 · 最大为 0',
    foot: 'Constructed scores; the context and chosen token are identical.', footZh: '分数为构造例；上下文和所选 token 完全相同。',
    legend: [{ tone: 'blue', en: 'rollout', zh: 'rollout' }, { tone: 'orange', en: 'training', zh: '训练' }],
    flow: true,
    nodes: [
      { title: 'SAME INPUT', titleZh: '相同输入', result: '“New” → “ York”', resultZh: '“New” → “ York”', body: 'context → chosen token', bodyZh: '上下文 → 所选 token', tone: 'plain', compact: true },
      { title: 'ROLLOUT LOG PROB', titleZh: 'ROLLOUT LOG PROB', result: `${N.TIM_ROLLOUT_LOGPROB}`, resultZh: `${N.TIM_ROLLOUT_LOGPROB}`, body: 'decode · same weights', bodyZh: 'decode · 同一权重', tone: 'blue', compact: true },
      { title: 'TRAINING LOG PROB', titleZh: '训练 LOG PROB', result: `${N.TIM_TRAINING_LOGPROB}`, resultZh: `${N.TIM_TRAINING_LOGPROB}`, body: 'prefill · same weights', bodyZh: 'prefill · 同一权重', tone: 'orange', compact: true },
      { title: 'PPO RATIO', titleZh: 'PPO RATIO', result: `w = ${N.TIM_PROB_RATIO_TEXT}`, resultZh: `w = ${N.TIM_PROB_RATIO_TEXT}`, body: 'Ch. 8 Step 4', bodyZh: '第 8 章第 4 步', tone: 'plain', compact: true },
    ],
    formulas: [
      { en: 'same weights after Ch. 7 Step 6’s complete update', zh: '第 7 章第 6 步完整更新后，两边权重相同' },
      { en: `gap = |${N.TIM_ROLLOUT_LOGPROB} − (${N.TIM_TRAINING_LOGPROB})| = ${N.TIM_LOGPROB_DIFF}`, zh: `差距 = |${N.TIM_ROLLOUT_LOGPROB} − (${N.TIM_TRAINING_LOGPROB})| = ${N.TIM_LOGPROB_DIFF}` },
      { en: 'e ≈ 2.71828, a fixed number', zh: 'e ≈ 2.71828，一个固定数值' },
      { en: 'exp(x) = e^x · turns a log value back into a probability', zh: 'exp(x) = e^x · 把对数还原成概率' },
      { en: 'same scores → w = 1 · here training gives a slightly smaller probability', zh: '同分 → w = 1 · 这里训练端给的概率略小' },
      { en: `w = exp(${N.TIM_TRAINING_LOGPROB} − (${N.TIM_ROLLOUT_LOGPROB})) = ${N.TIM_PROB_RATIO_TEXT}`, zh: `w = exp(${N.TIM_TRAINING_LOGPROB} − (${N.TIM_ROLLOUT_LOGPROB})) = ${N.TIM_PROB_RATIO_TEXT}` },
      { en: 'Next: why can the two log probs differ?', zh: '下一步：两个 log prob 为什么不同？' },
    ],
    mobile: {
      title: 'One token, two scores', titleZh: '一个 token，两个分数',
      subtitle: 'log prob = log(probability) · at most 0', subtitleZh: 'log prob = 概率的对数 · 最大为 0',
      foot: 'Constructed scores; input is identical.', footZh: '构造分数；输入相同。',
      legend: [{ tone: 'blue', en: 'rollout', zh: 'rollout' }, { tone: 'orange', en: 'training', zh: '训练' }],
      formulas: [
        { en: `Ch. 7 Step 6 · gap = ${N.TIM_LOGPROB_DIFF}`, zh: `第 7 章第 6 步 · 差距 = ${N.TIM_LOGPROB_DIFF}` },
        { en: 'exp(x) = e^x · e ≈ 2.71828 · log → probability', zh: 'exp(x) = e^x · e ≈ 2.71828 · 对数 → 概率' },
        { en: 'same scores → 1 · training is slightly lower', zh: '同分 → 1 · 训练概率略低' },
        { en: `w = exp(logpₜ − logpᵣ) = ${N.TIM_PROB_RATIO_TEXT}`, zh: `w = exp(logpₜ − logpᵣ) = ${N.TIM_PROB_RATIO_TEXT}` },
        { en: 'Next: why are they different?', zh: '下一步：为什么不同？' },
      ],
    },
  }, {
    caption: 'Binary64 rounds sums it cannot represent. Two addition orders print different results.',
    captionZh: 'binary64 会舍入无法表示的和。两种相加顺序打印出不同结果。',
    title: 'The same sum in two orders', titleZh: '同一批数，两种相加顺序',
    subtitle: 'binary64 = JavaScript and Python floats · about 15–17 digits', subtitleZh: 'binary64 = JavaScript 和 Python 的 float · 约 15–17 位',
    foot: 'Python and JavaScript binary64 reproduce these printed values.', footZh: 'Python 和 JavaScript 的 binary64 会打印出这些值。',
    legend: [{ tone: 'blue', en: 'order A', zh: '顺序 A' }, { tone: 'orange', en: 'order B', zh: '顺序 B' }],
    nodes: [
      { title: 'SAME NUMBERS', titleZh: '同一批数', result: '0.1 · 0.2 · 0.3', resultZh: '0.1 · 0.2 · 0.3', body: 'three binary64 literals', bodyZh: '三个 binary64 字面量', tone: 'plain', compact: true },
      { title: 'ORDER A', titleZh: '顺序 A', result: '(0.1 + 0.2) + 0.3', resultZh: '(0.1 + 0.2) + 0.3', body: 'left pair first', bodyZh: '先加左边两个', tone: 'blue', compact: true },
      { title: 'ORDER B', titleZh: '顺序 B', result: '0.1 + (0.2 + 0.3)', resultZh: '0.1 + (0.2 + 0.3)', body: 'right pair first', bodyZh: '先加右边两个', tone: 'orange', compact: true },
    ],
    formulas: [
      { en: 'round only when the exact sum is not representable', zh: '只有精确和无法表示时才需要舍入' },
      { en: 'kernel = GPU routine combining many numbers · shape can change addition order', zh: 'kernel = 把许多数算成一个结果的 GPU 例程 · 形状可改变相加顺序' },
      { en: 'rollout decode uses small matrices · training prefill uses large ones', zh: 'rollout decode 矩阵小 · 训练 prefill 矩阵大' },
      { en: 'different addition orders can produce different log probs', zh: '相加顺序不同，log prob 可能不同' },
      { en: 'Next: measure a real run’s gap', zh: '下一步：测量真实运行的差距' },
    ],
    mobile: {
      title: 'Two orders, two answers', titleZh: '两种顺序，两个结果',
      subtitle: 'binary64 floats keep ≈15–17 digits', subtitleZh: 'binary64 约保留 15–17 位',
      foot: 'Python and JavaScript reproduce this.', footZh: 'Python 和 JavaScript 可复现。',
      legend: [{ tone: 'blue', en: 'order A', zh: '顺序 A' }, { tone: 'orange', en: 'order B', zh: '顺序 B' }],
      formulas: [
        { en: 'Round unrepresentable sums', zh: '无法表示的和会舍入' },
        { en: 'kernel = GPU routine combining numbers', zh: 'kernel = GPU 求和例程' },
        { en: 'Shape can change addition order', zh: '形状可改变相加顺序' },
        { en: 'Order can change the log prob', zh: '顺序可改变 log prob' },
        { en: 'Next: measure a real gap', zh: '下一步：测量真实差距' },
      ],
    },
  }, {
    caption: 'Rollout saves its log probs. Training recomputes them, and slime calculates the gap.',
    captionZh: 'rollout 保存自己的 log prob。训练端重算，slime 再算差距。',
    title: 'Measure the gap first', titleZh: '先量出差距',
    subtitle: 'metric = a number the run reports about itself', subtitleZh: 'metric = 运行时报出来的数',
    foot: 'Step 1’s constructed scores feed these constructed metric values.', footZh: '这里用第 1 步的构造分数计算指标。',
    legend: [{ tone: 'blue', en: 'rollout', zh: 'rollout' }, { tone: 'orange', en: 'training', zh: '训练' }, { tone: 'plain', en: 'metrics', zh: '指标' }],
    flow: true,
    nodes: [
      { title: 'ROLLOUT LOG PROB', titleZh: 'ROLLOUT LOG PROB', result: `${N.TIM_ROLLOUT_LOGPROB}`, resultZh: `${N.TIM_ROLLOUT_LOGPROB}`, body: 'saved with the sample', bodyZh: '随样本保存', tone: 'blue', compact: true },
      { title: 'TRAINING LOG PROB', titleZh: '训练 LOG PROB', result: `${N.TIM_TRAINING_LOGPROB}`, resultZh: `${N.TIM_TRAINING_LOGPROB}`, body: 'recomputed by training', bodyZh: '训练端重新计算', tone: 'orange', compact: true },
      { title: 'GAP METRICS', titleZh: '差距指标', result: `abs diff = ${N.TIM_LOGPROB_DIFF}`, resultZh: `abs diff = ${N.TIM_LOGPROB_DIFF}`, body: 'train_rollout_logprob_abs_diff', bodyZh: 'train_rollout_logprob_abs_diff', tone: 'plain', compact: true },
    ],
    formulas: [
      { en: '--get-mismatch-metrics: reports metrics without changing the loss', zh: '--get-mismatch-metrics：只报指标，不改变 loss' },
      { en: `constructed 0.000025 = 25 × slime’s GLM-5.2 EP8 regression limit ${N.SLIME_LOGPROB_GATE}`, zh: `构造差距 0.000025 = slime 的 GLM-5.2 EP8 回归上限 ${N.SLIME_LOGPROB_GATE} 的 25 倍` },
      { en: 'Next: two ways to handle the gap', zh: '下一步：两种处理差距的办法' },
    ],
    mobile: {
      title: 'Measure the gap', titleZh: '量出差距',
      subtitle: 'metric = a reported number', subtitleZh: 'metric = 报出的数',
      foot: 'Constructed scores from Step 1.', footZh: '使用第 1 步的构造分数。',
      legend: [{ tone: 'blue', en: 'rollout', zh: 'rollout' }, { tone: 'orange', en: 'training', zh: '训练' }, { tone: 'plain', en: 'metrics', zh: '指标' }],
      formulas: [
        { en: '--get-mismatch-metrics: measure only', zh: '--get-mismatch-metrics：只测量' },
        { en: `GLM-5.2 EP8 regression limit: ${N.SLIME_LOGPROB_GATE}`, zh: `GLM-5.2 EP8 回归上限：${N.SLIME_LOGPROB_GATE}` },
        { en: 'constructed gap 0.000025 = 25 × limit', zh: '构造差距 0.000025 = 上限的 25 倍' },
        { en: 'Next: two ways to handle it', zh: '下一步：两种处理办法' },
      ],
    },
  }, {
    caption: 'Default kernels can change addition order as the batch grows. Batch-invariant kernels keep one order.',
    captionZh: 'batch 变大时，默认 kernel 可改变相加顺序。batch-invariant kernel 保持一种顺序。',
    title: 'Keep one addition order as batch changes', titleZh: 'batch 改变时保持一种相加顺序',
    subtitle: 'split = partial sums joined later · batch-invariant keeps that grouping fixed', subtitleZh: 'split = 之后再合并的部分和 · batch-invariant 固定这种分组',
    foot: 'Splits are constructed; completion results are reported.', footZh: 'split 数为构造例；completion 结果来自实测。',
    legend: [{ tone: 'blue', en: 'default', zh: '默认' }, { tone: 'orange', en: 'invariant', zh: '不变' }],
    nodes: [
      { title: 'DEFAULT KERNEL', titleZh: '默认 KERNEL', result: 'batch 1: split 4', resultZh: 'batch 1：split 4', body: 'Qwen3-235B · temperature 0', bodyZh: 'Qwen3-235B · temperature 0', tone: 'blue', compact: true },
      { title: 'BATCH-INVARIANT', titleZh: 'BATCH-INVARIANT', result: 'every batch: split 4', resultZh: '每种 batch：split 4', body: 'same 1,000 completions', bodyZh: '同样的 1,000 条 completion', tone: 'orange', compact: true },
    ],
    formulas: [
      { en: `1,000 requests · temperature 0 · ${N.TML_UNIQUE_DEFAULT} distinct answers → ${N.TML_UNIQUE_ALIGNED}`, zh: `1,000 条请求 · temperature 0 · ${N.TML_UNIQUE_DEFAULT} 种答案 → ${N.TML_UNIQUE_ALIGNED} 种` },
      { en: `default answers diverge at token ${N.TML_DIVERGE_TOKEN} after ${N.TML_SHARED_TOKENS} shared tokens`, zh: `默认答案前 ${N.TML_SHARED_TOKENS} 个 token 相同，第 ${N.TML_DIVERGE_TOKEN} 个分叉` },
      { en: 'fixed split 4 is one invariant example, not the only choice', zh: '固定 split 4 只是一种 invariant 实现，不是唯一选择' },
      { en: 'Next: keep fast kernels and correct the update', zh: '下一步：保留快速 kernel，修正更新' },
    ],
    mobile: {
      title: 'One addition order for any batch', titleZh: '任意 batch 同一种相加顺序',
      subtitle: 'split = partial sums joined later', subtitleZh: 'split = 之后再合并的部分和',
      foot: 'Constructed splits; reported completions.', footZh: '构造 split；实测 completion。',
      legend: [{ tone: 'blue', en: 'default', zh: '默认' }, { tone: 'orange', en: 'invariant', zh: '不变' }],
      formulas: [
        { en: `Temperature 0 · answers ${N.TML_UNIQUE_DEFAULT} → ${N.TML_UNIQUE_ALIGNED}`, zh: `Temperature 0 · 答案 ${N.TML_UNIQUE_DEFAULT} → ${N.TML_UNIQUE_ALIGNED} 种` },
        { en: `Answers diverge at token ${N.TML_DIVERGE_TOKEN}`, zh: `默认在第 ${N.TML_DIVERGE_TOKEN} 个 token 分叉` },
        { en: 'Split 4 is one invariant example', zh: 'split 4 是一种 invariant 例子' },
        { en: 'Next: correct the update', zh: '下一步：修正更新' },
      ],
    },
  }, {
    caption: `TIS caps weights above ${N.MIS_TIS_UPPER}. Truncate mode leaves the lower bound unused.`,
    captionZh: `TIS 把大于 ${N.MIS_TIS_UPPER} 的权重截到 ${N.MIS_TIS_UPPER}。truncate 模式不使用下限。`,
    title: 'Correct the update instead', titleZh: '改在更新里修正',
    subtitle: 'w = p_train ÷ p_rollout = exp(logp_train − logp_rollout)', subtitleZh: 'w = p_train ÷ p_rollout = exp(logp_train − logp_rollout)',
    foot: 'Additional correction rules are covered in the deep dive.', footZh: '其他修正规则放在深入讲解。',
    legend: [{ tone: 'blue', en: 'raw ratio', zh: '原始 ratio' }, { tone: 'orange', en: 'corrected', zh: '修正结果' }],
    nodes: [
      { title: 'RAW RATIOS', titleZh: '原始 RATIO', result: list(N.MIS_EXAMPLE_WEIGHTS), resultZh: list(N.MIS_EXAMPLE_WEIGHTS), body: 'three token weights w', bodyZh: '三个 token 权重 w', tone: 'blue', compact: true },
      { title: 'TIS · TRUNCATE', titleZh: 'TIS · 截断', result: list(N.MIS_EXAMPLE_TIS), resultZh: list(N.MIS_EXAMPLE_TIS), body: 'cap only above 2', bodyZh: '只把大于 2 的截到 2', tone: 'orange', compact: true },
    ],
    formulas: [
      { en: 'TIS: 2.7 → 2.0 · 0.4 and 1.2 stay unchanged', zh: 'TIS：2.7 → 2.0 · 0.4 和 1.2 不变' },
      { en: 'these are TIS outputs, before later correction rules', zh: '这些只是 TIS 输出，后续规则还没执行' },
      { en: 'Next: mask rejected tokens with RS', zh: '下一步：用 RS 移出被拒 token' },
    ],
    mobile: {
      title: 'Correct the update', titleZh: '在更新里修正',
      subtitle: 'w = exp(logp_train − logp_rollout)', subtitleZh: 'w = exp(logp_train − logp_rollout)',
      foot: 'More rules are in the deep dive.', footZh: '其他规则见深入讲解。',
      legend: [{ tone: 'blue', en: 'raw ratio', zh: '原始 ratio' }, { tone: 'orange', en: 'corrected', zh: '修正结果' }],
      formulas: [
        { en: 'TIS: 2.7 → 2.0', zh: 'TIS：2.7 → 2.0' },
        { en: 'Before later correction rules', zh: '后续规则还没执行' },
        { en: 'Next: reject tokens with RS', zh: '下一步：用 RS 移出被拒 token' },
      ],
    },
  }, {
    caption: `RS rejects ratios outside [${N.MIS_RS_LOWER}, ${N.MIS_RS_UPPER}]. It removes their gradients instead of capping weights.`,
    captionZh: 'RS 把超出范围的 ratio 移出 loss。它不改写原始权重。',
    title: 'Mask a token out of the loss', titleZh: '把 token 移出 loss',
    subtitle: `RS = rejection sampling · keep ${N.MIS_RS_LOWER} ≤ w ≤ ${N.MIS_RS_UPPER}, reject the rest`,
    subtitleZh: `RS = rejection sampling · 保留 ${N.MIS_RS_LOWER} ≤ w ≤ ${N.MIS_RS_UPPER}，其余移出 loss`,
    foot: 'Same constructed ratios as Step 5; endpoints are inclusive.', footZh: '沿用第 5 步的构造 ratio；边界值保留。',
    legend: [{ tone: 'blue', en: 'raw input', zh: '原始输入' }, { tone: 'orange', en: 'corrected update', zh: '修正后的更新' }],
    nodes: [
      { title: 'RAW RATIOS', titleZh: '原始 RATIO', result: list(N.MIS_EXAMPLE_WEIGHTS), resultZh: list(N.MIS_EXAMPLE_WEIGHTS), body: 'same three tokens', bodyZh: '同样三个 token', tone: 'blue', compact: true },
      { title: 'TIS · TRUNCATE', titleZh: 'TIS · 截断', result: list(N.MIS_EXAMPLE_TIS), resultZh: list(N.MIS_EXAMPLE_TIS), body: 'caps 2.7’s weight', bodyZh: '截小 2.7 的权重', tone: 'orange', compact: true },
      { title: 'RS · LOSS MASK', titleZh: 'RS · LOSS MASK', result: list(N.MIS_EXAMPLE_RS_MASK), resultZh: list(N.MIS_EXAMPLE_RS_MASK), body: 'only middle token trains', bodyZh: '只有中间 token 训练', tone: 'orange', compact: true },
    ],
    formulas: [
      { en: `RS reads raw w, not TIS output · range ${N.MIS_RS_LOWER} ≤ w ≤ ${N.MIS_RS_UPPER}`, zh: `RS 读原始 w，不读 TIS 输出 · 范围 ${N.MIS_RS_LOWER} ≤ w ≤ ${N.MIS_RS_UPPER}` },
      { en: '0.4 and 2.7 fall outside → mask 0 · 1.2 stays → mask 1', zh: '0.4 和 2.7 超出范围 → mask 0 · 1.2 在范围内 → mask 1' },
      { en: `this config: TIS weights + RS mask · loss denominator ${N.MIS_EXAMPLE_WEIGHTS.length} → ${N.MIS_RS_LOSS_DENOM}`, zh: `这个配置：TIS 权重 + RS mask · loss 平均分母 ${N.MIS_EXAMPLE_WEIGHTS.length} → ${N.MIS_RS_LOSS_DENOM}` },
      { en: 'raw ratios stay unchanged · rejected gradients = 0', zh: '原始 ratio 不变 · 被拒 token 梯度 = 0' },
      { en: 'Next: choose alignment or correction by goal', zh: '下一步：按目标选对齐或修正' },
    ],
    mobile: {
      title: 'Mask a token out of loss', titleZh: '把 token 移出 loss',
      subtitle: `RS keeps ${N.MIS_RS_LOWER} ≤ w ≤ ${N.MIS_RS_UPPER}`, subtitleZh: `RS 保留 ${N.MIS_RS_LOWER} ≤ w ≤ ${N.MIS_RS_UPPER}`,
      foot: 'Step 5 ratios; endpoints stay.', footZh: '第 5 步 ratio；边界值保留。',
      legend: [{ tone: 'blue', en: 'raw input', zh: '原始输入' }, { tone: 'orange', en: 'corrected update', zh: '修正后的更新' }],
      formulas: [
        { en: '0.4, 2.7 outside → mask 0', zh: '0.4、2.7 超出范围 → mask 0' },
        { en: '1.2 inside → mask 1', zh: '1.2 在范围内 → mask 1' },
        { en: `loss denominator ${N.MIS_EXAMPLE_WEIGHTS.length} → ${N.MIS_RS_LOSS_DENOM}`, zh: `loss 平均分母 ${N.MIS_EXAMPLE_WEIGHTS.length} → ${N.MIS_RS_LOSS_DENOM}` },
        { en: 'RS reads raw w, not TIS output', zh: 'RS 读原始 w，不读 TIS 输出' },
        { en: 'TIS weights + RS mask · raw w unchanged', zh: 'TIS 权重 + RS mask · 原始 w 不变' },
        { en: 'Next: pick by goal', zh: '下一步：按目标选择' },
      ],
    },
  }, {
    caption: 'Choose alignment for exact scores. Choose correction to keep fast kernels; the score gap remains.',
    captionZh: '要分数一致就选对齐。要保留快速 kernel 就选修正，但分数差仍在。',
    title: 'Pick by goal', titleZh: '按目标选办法',
    subtitle: 'correction changes the update, not the engines’ arithmetic', subtitleZh: '修正改变更新，不改变两条引擎的运算',
    foot: 'Choice guide from slime; no local benchmark.', footZh: '选择建议来自 slime；非本机实测。',
    legend: [{ tone: 'blue', en: 'align', zh: '对齐' }, { tone: 'orange', en: 'correct', zh: '修正' }],
    nodes: [
      { title: 'GOAL', titleZh: '目标', result: 'exact scores', resultZh: '分数一致', body: 'exact → align · fast → correct', bodyZh: '一致 → 对齐 · 快速 → 修正', tone: 'plain', compact: true },
      { title: 'ALIGN ENGINES', titleZh: '对齐引擎', result: 'selected', resultZh: '选中', body: 'exact · slower kernels', bodyZh: '精确 · kernel 更慢', tone: 'blue', compact: true },
      { title: 'CORRECT UPDATE', titleZh: '修正更新', result: 'score gap remains', resultZh: '分数差仍在', body: 'fast kernels stay', bodyZh: '保留快速 kernel', tone: 'orange', compact: true },
      { title: 'NEXT · ROLLOUT', titleZh: '下一章 · ROLLOUT', result: '1 rollout pass / token', resultZh: '每 token 1 次 rollout 前向', body: 'Can a helper guess several?', bodyZh: 'helper 能一次猜几个吗？', tone: 'plain', compact: true },
    ],
    formulas: [
      { en: 'alignment: deterministic rollout + deterministic trainer', zh: '对齐：deterministic rollout + deterministic trainer' },
      { en: 'correction needs matching, unprocessed rollout log probs', zh: '修正需要逐 token 对应、未经裁剪的 rollout log prob' },
      { en: 'Step 5 deep · bypass: old policy = saved rollout log probs', zh: '第 5 步 deep · bypass：old policy = 保存的 rollout log prob' },
      { en: '--use-rollout-logprobs selects it · skips training re-forward', zh: '--use-rollout-logprobs 选择这条路 · 省去训练端重算前向' },
      { en: 'Next: helper guesses → rollout model verifies together', zh: '下一章：helper 猜多个 token → rollout 模型一起验证' },
    ],
    mobile: {
      title: 'Pick by goal', titleZh: '按目标选',
      subtitle: 'Correction leaves the score gap unchanged', subtitleZh: '修正不会改变分数差',
      foot: 'Choice guide from slime; not local.', footZh: '建议来自 slime；非实测。',
      legend: [{ tone: 'blue', en: 'align', zh: '对齐' }, { tone: 'orange', en: 'correct', zh: '修正' }],
      formulas: [
        { en: 'Align rollout and trainer', zh: '对齐 rollout 和 trainer' },
        { en: 'Correction needs rollout log probs', zh: '修正需要 rollout log prob' },
        { en: 'Step 5 deep · old policy = rollout logp', zh: '第 5 步 deep · old policy = rollout logp' },
        { en: '--use-rollout-logprobs', zh: '--use-rollout-logprobs' },
        { en: 'skips training re-forward', zh: '省去训练端重算前向' },
        { en: 'Next: helper guesses, rollout verifies', zh: '下一章：helper 猜，rollout 验证' },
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
  const PHASE_COUNTS = [4, 5, 3, 3, 2, 4, 3];
  const PHASE_MS = 1100, REST_MS = 2800;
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
  const activeLegend = $derived(phone ? cur.mobile?.legend ?? cur.legend : cur.legend);
  const formulaStart = 290;
  const legendY = $derived(phone ? start + cur.nodes.length * 96 + 15 + formulas.length * 27 : formulaStart + (cur.formulas.length - 1) * 18 + 32);
  const H = $derived(phone ? (step === 0 ? 276 : legendY + 55) : Math.max(500, legendY + 24));
  const nodeW = (count: number) => count === 2 ? 260 : count === 3 ? 200 : 155;
  const nodeX = (i: number, count: number) => count === 2 ? 65 + i * 330 : count === 3 ? 35 + i * 225 : 25 + i * 175;
  const resultFor = (i: number) => {
    const node = cur.nodes[i];
    if (step === 0) {
      if (i === 1 && phase < 1) return 'log prob = ?';
      if (i === 2 && phase < 2) return 'log prob = ?';
      if (i === 3) return phase >= 3 ? `w = ${N.TIM_PROB_RATIO_TEXT}` : 'w = ?';
    }
    if (step === 2 && i === 1 && phase < 1) return 'log prob = ?';
    if (step === 2 && i === 2) return phase < 2 ? 'abs diff = ?' : `abs diff = ${N.TIM_LOGPROB_DIFF}`;
    if (step === 3 && i === 0) return phase >= 1 ? 'batch 32: split 1' : 'batch 1: split 4';
    if (step === 4 && i === 1 && phase < 1) return 'capped w = ?';
    if (step === 5) {
      if (i === 1 && phase < 1) return 'capped w = ?';
      if (i === 2 && phase < 2) return 'mask = ?';
    }
    if (step === 6) {
      if (i === 0) return phase === 0 ? t('exact scores', '分数一致') : t('fast kernels', '快速 kernel');
      if (i === 1) return phase === 0 ? t('selected', '选中') : t('exact scores', '分数一致');
      if (i === 2) return phase === 0 ? t('score gap remains', '分数差仍在') : t('selected', '选中');
      if (i === 3 && phase < 2) return t('rollout pass = ?', 'rollout 前向 = ?');
    }
    return t(node.result, node.resultZh);
  };
  const bodyFor = (i: number) => {
    const node = cur.nodes[i];
    if (step === 1 && i === 1 && phase === 1) return t('left pair = 0.30000000000000004', '左边两个 = 0.30000000000000004');
    if (step === 1 && i === 1 && phase >= 2) return t('prints 0.6000000000000001', '打印 0.6000000000000001');
    if (step === 1 && i === 2 && phase === 3) return t('right pair = 0.5', '右边两个 = 0.5');
    if (step === 1 && i === 2 && phase >= 4) return t('prints 0.6', '打印 0.6');
    if (step === 2 && i === 2) {
      if (phase < 2) return t('waiting for two scores', '等待两个分数');
      return 'train_rollout_logprob_abs_diff';
    }
    if (step === 3 && i === 0 && phase >= 1) return t(`reported: ${N.TML_UNIQUE_DEFAULT} / ${N.TML_COMPLETIONS.toLocaleString('en-US')} answers`, `实测：${N.TML_COMPLETIONS.toLocaleString('en-US')} 条里 ${N.TML_UNIQUE_DEFAULT} 种`);
    if (step === 3 && i === 1 && phase >= 2) return t(`reported: ${N.TML_UNIQUE_ALIGNED} / ${N.TML_COMPLETIONS.toLocaleString('en-US')} answers`, `实测：${N.TML_COMPLETIONS.toLocaleString('en-US')} 条里 ${N.TML_UNIQUE_ALIGNED} 种`);
    if (step === 6 && i === 2 && phase === 0) return t('fast kernels stay', '保留快速 kernel');
    return t(node.body, node.bodyZh);
  };
  const bodyLinesFor = (i: number) => {
    if (step === 1 && i === 1 && phase === 1) return [t('left pair =', '左边两个 ='), '0.30000000000000004'];
    if (step === 6 && i === 0) return [t('exact → align', '一致 → 对齐'), t('fast → correct', '快速 → 修正')];
    if (step === 6 && i === 3) return [t('Can a helper', 'helper 能一次'), t('guess several?', '猜几个吗？')];
    return [bodyFor(i)];
  };
  const opacityFor = (i: number) => {
    if (step !== 6) return 1;
    if (i === 1) return phase === 0 ? 1 : 0.45;
    if (i === 2) return phase === 0 ? 0.45 : 1;
    if (i === 3) return phase >= 2 ? 1 : 0.45;
    return 1;
  };

</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <defs><marker id="tim-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--line)" /></marker></defs>
      <text x={phone ? 18 : 36} y="30" class="title">{phone ? t(cur.mobile?.title ?? cur.title, cur.mobile?.titleZh ?? cur.titleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 18 : 36} y="55" class="label">{phone ? t(cur.mobile?.subtitle ?? cur.subtitle, cur.mobile?.subtitleZh ?? cur.subtitleZh) : t(cur.subtitle, cur.subtitleZh)}</text>
      {#if phone && step === 0}
        {#each cur.nodes as node, i}
          {@const x = i % 2 === 0 ? 18 : 156}
          {@const y = i < 2 ? 64 : 112}
          <g>
            <rect {x} {y} width="126" height="44" rx="8" fill={fill(node.tone)} stroke={stroke(node.tone)} />
            <text x={x + 63} y={y + 14} text-anchor="middle" class="small">{i === 3 ? `PPO · ${resultFor(i)}` : resultFor(i)}</text>
            <text x={x + 63} y={y + 33} text-anchor="middle" class="small">{bodyFor(i)}</text>
          </g>
        {/each}
        <g opacity={phase >= PHASE_COUNTS[step] - 1 ? 1 : 0}>
          {#each formulas as line, i}
            {@const y = 170 + i * 16}
            <text x="18" {y} class="pt">·</text><text x="28" {y} class="small">{t(line.en, line.zh)}</text>
          {/each}
          {#each activeLegend as item, i}
            {@const x = i * 150}
            <rect x={x + 12} y="239" width="12" height="12" rx="2" fill={fill(item.tone)} stroke={stroke(item.tone)} />
            <text x={x + 30} y="250" class="small">{t(item.en, item.zh)}</text>
          {/each}
        </g>
      {:else if phone}
        {#each cur.nodes as node, i}
          {@const y = start + i * 96}
          <g opacity={opacityFor(i)}>
            <rect x="25" y={y} width="250" height="80" rx="11" fill={fill(node.tone)} stroke={stroke(node.tone)} />
            <text x="150" y={y + 20} text-anchor="middle" class="small strong">{t(node.title, node.titleZh)}</text>
            <text x="150" y={y + 43} text-anchor="middle" class={node.compact ? 'small' : 'result'}>{resultFor(i)}</text>
            <text x="150" y={y + 64} text-anchor="middle" class="small">{bodyFor(i)}</text>
            {#if cur.flow && i < cur.nodes.length - 1}<line x1="150" y1={y + 80} x2="150" y2={y + 92} stroke="var(--line)" stroke-width="2.5" marker-end="url(#tim-arrow)" opacity={phase > i ? 1 : 0} />{/if}
          </g>
        {/each}
        <g opacity={phase >= PHASE_COUNTS[step] - 1 ? 1 : 0}>
          {#each formulas as line, i}
            {@const y = start + cur.nodes.length * 96 + 15 + i * 27}
            <text x="18" {y} class="pt">·</text><text x="28" {y} class="small">{t(line.en, line.zh)}</text>
          {/each}
          {#each activeLegend as item, i}
            {@const x = i * 300 / activeLegend.length}
            <rect x={x + 12} y={legendY - 11} width="12" height="12" rx="2" fill={fill(item.tone)} stroke={stroke(item.tone)} />
            <text x={x + 30} y={legendY} class="small">{t(item.en, item.zh)}</text>
          {/each}
        </g>
      {:else}
        {#each cur.nodes as node, i}
          {@const w = nodeW(cur.nodes.length)}
          {@const x = nodeX(i, cur.nodes.length)}
          {@const bodyLines = bodyLinesFor(i)}
          <g opacity={opacityFor(i)}>
            <rect x={x} y="105" width={w} height="160" rx="12" fill={fill(node.tone)} stroke={stroke(node.tone)} />
            <text x={x + w / 2} y="137" text-anchor="middle" class="small strong">{t(node.title, node.titleZh)}</text>
            <text x={x + w / 2} y="180" text-anchor="middle" class={node.compact ? 'small' : 'result'}>{resultFor(i)}</text>
            {#each bodyLines as line, j}
              <text x={x + w / 2} y={bodyLines.length === 1 ? 222 : 211 + j * 22} text-anchor="middle" class="small">{line}</text>
            {/each}
            {#if cur.flow && i < cur.nodes.length - 1}<line x1={x + w} y1="185" x2={nodeX(i + 1, cur.nodes.length)} y2="185" stroke="var(--line)" stroke-width="2.5" marker-end="url(#tim-arrow)" opacity={phase > i ? 1 : 0} />{/if}
          </g>
        {/each}
        <g opacity={phase >= PHASE_COUNTS[step] - 1 ? 1 : 0}>
          {#each cur.formulas as line, i}
            {@const y = formulaStart + i * 18}
            <text x="42" {y} class="pt">·</text><text x="52" {y} class="small">{t(line.en, line.zh)}</text>
          {/each}
          {#each activeLegend as item, i}
            {@const x = i * 720 / activeLegend.length}
            <rect x={x + 18} y={legendY - 11} width="12" height="12" rx="2" fill={fill(item.tone)} stroke={stroke(item.tone)} />
            <text x={x + 36} y={legendY} class="small">{t(item.en, item.zh)}</text>
          {/each}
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
