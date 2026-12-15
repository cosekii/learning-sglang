<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { BW } from '../../numbers';
  import * as N from '../../ml-sys/numbers';

  type Tone = 'plain' | 'blue' | 'orange';
  type Node = {
    title: string; titleZh: string; result: string; resultZh: string; body: string; bodyZh: string;
    tone: Tone; bar?: number; compact?: boolean;
  };
  type MobileText = {
    title: string; titleZh: string; subtitle: string; subtitleZh: string;
    foot: string; footZh: string; legend: string; legendZh: string;
    map?: { en: string; zh: string }; formulas?: { en: string; zh: string }[];
  };
  type Step = {
    caption: string; captionZh: string; title: string; titleZh: string; subtitle: string; subtitleZh: string;
    foot: string; footZh: string; legend: string; legendZh: string; map?: { en: string; zh: string };
    nodes: Node[]; formulas: { en: string; zh: string }[]; flow?: boolean; measure?: boolean; costs?: boolean; desktopH?: number;
    mobile?: MobileText;
  };

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const fill = (tone: Tone) => tone === 'blue' ? 'var(--accent-soft)' : tone === 'orange' ? 'var(--gen-soft)' : 'var(--bg)';
  const stroke = (tone: Tone) => tone === 'blue' ? 'var(--accent)' : tone === 'orange' ? 'var(--gen)' : 'var(--line)';
  const pct = (value: number) => `${(value * 100).toFixed(1)}%`;
  const R = N.FP8_EXAMPLE_RECORD;
  const original = R.original.toFixed(1);
  const restored = R.restored.toFixed(6);
  const weightFields: { label: string; labelZh: string; value: string; detail: string; detailZh: string; tone: Tone }[] = [
    { label: 'ORIGINAL', labelZh: '原值', value: original, detail: 'from group W', detailZh: '来自这一组 W', tone: 'orange' },
    { label: 'SCALED', labelZh: '缩放值', value: R.scaled.toFixed(1), detail: '3.2 ÷ (1/56)', detailZh: '3.2 ÷ (1/56)', tone: 'orange' },
    { label: 'FP8 CODE', labelZh: 'FP8 码', value: `${R.code}`, detail: 'nearest to 179.2', detailZh: '最接近 179.2', tone: 'blue' },
    { label: 'RESTORED', labelZh: '还原值', value: restored, detail: '176 × (1/56)', detailZh: '176 × (1/56)', tone: 'orange' },
    { label: 'ABSOLUTE ERROR', labelZh: '绝对误差', value: R.error.toFixed(6), detail: '|3.2 − 3.142857|', detailZh: '|3.2 − 3.142857|', tone: 'plain' },
  ];
  const steps: Step[] = [{
    caption: `FP8 stores each weight in 8 bits, half of BF16. Supported weights drop from ${N.FP8_BF16_WEIGHT_GB} GB to ${N.FP8_WEIGHT_GB} GB.`,
    captionZh: `FP8 每个数占 8 位，只有 BF16 的一半。本例权重从 ${N.FP8_BF16_WEIGHT_GB} GB 降到 ${N.FP8_WEIGHT_GB} GB。`,
    title: 'FP8 halves supported weight bytes', titleZh: 'FP8 让支持的权重的字节数减半',
    subtitle: 'FP8 = 8 bits per value · BF16 = 16 bits', subtitleZh: 'FP8 = 每个数 8 位 · BF16 = 每个数 16 位',
    map: { en: 'CHAPTER MAP · rollout → training → export → compare', zh: '本章路线 · rollout → 训练 → 导出 → 对照' },
    foot: 'Constructed example; supported means this FP8 path handles these weights.',
    footZh: '构造算例；“支持”指这条 FP8 路径能处理这些权重。',
    legend: 'Orange = BF16 · blue = FP8 · bars use one scale', legendZh: '橙 = BF16 · 蓝 = FP8 · 柱使用同一比例',
    flow: true,
    nodes: [
      { title: 'BF16 WEIGHTS', titleZh: 'BF16 权重', result: `${N.FP8_BF16_WEIGHT_GB} GB`, resultZh: `${N.FP8_BF16_WEIGHT_GB} GB`, body: `${N.FP8_PARAMS_B}B values × 2 bytes`, bodyZh: `${N.FP8_PARAMS_B}B 个数 × 2 字节`, tone: 'orange', bar: 1 },
      { title: 'FP8 WEIGHTS', titleZh: 'FP8 权重', result: `${N.FP8_WEIGHT_GB} GB`, resultZh: `${N.FP8_WEIGHT_GB} GB`, body: `${N.FP8_PARAMS_B}B values × 1 byte`, bodyZh: `${N.FP8_PARAMS_B}B 个数 × 1 字节`, tone: 'blue', bar: N.FP8_WEIGHT_GB / N.FP8_BF16_WEIGHT_GB },
    ],
    formulas: [
      { en: `${N.FP8_PARAMS_B}B × 2 B = ${N.FP8_BF16_WEIGHT_GB} GB · ${N.FP8_PARAMS_B}B × 1 B = ${N.FP8_WEIGHT_GB} GB`, zh: `${N.FP8_PARAMS_B}B × 2 字节 = ${N.FP8_BF16_WEIGHT_GB} GB · ${N.FP8_PARAMS_B}B × 1 字节 = ${N.FP8_WEIGHT_GB} GB` },
      { en: `${N.FP8_BF16_WEIGHT_GB} − ${N.FP8_WEIGHT_GB} = ${N.FP8_WEIGHT_SAVED_GB} GB saved`, zh: `${N.FP8_BF16_WEIGHT_GB} − ${N.FP8_WEIGHT_GB} = 省下 ${N.FP8_WEIGHT_SAVED_GB} GB` },
      { en: `Ideal BF16 read: ${N.FP8_BF16_WEIGHT_GB} ÷ ${BW} = ${N.FP8_BF16_IDEAL_READ_MS.toFixed(2)} ms`, zh: `BF16 理想读取：${N.FP8_BF16_WEIGHT_GB} ÷ ${BW} = ${N.FP8_BF16_IDEAL_READ_MS.toFixed(2)} ms` },
      { en: `Ideal FP8 read: ${N.FP8_WEIGHT_GB} ÷ ${BW} = ${N.FP8_IDEAL_READ_MS.toFixed(2)} ms`, zh: `FP8 理想读取：${N.FP8_WEIGHT_GB} ÷ ${BW} = ${N.FP8_IDEAL_READ_MS.toFixed(2)} ms` },
    ],
    mobile: {
      title: 'FP8 halves supported weight bytes', titleZh: 'FP8 让支持的权重的字节数减半',
      subtitle: 'FP8 = 8 bits · BF16 = 16 bits', subtitleZh: 'FP8 = 8 位 · BF16 = 16 位',
      foot: 'Constructed supported-weight example.', footZh: '构造的支持的权重算例。',
      legend: 'Orange = BF16 · blue = FP8 · shared scale', legendZh: '橙 = BF16 · 蓝 = FP8 · 同一比例',
      map: { en: 'MAP · rollout → train → export → compare', zh: '路线 · rollout → 训练 → 导出 → 对照' },
    },
  }, {
    caption: `W[1] records ${original} → ${R.scaled.toFixed(1)} → FP8 ${R.code} → ${restored}. Error: ${R.error.toFixed(6)}.`,
    captionZh: `W[1] 原位记录 ${original} 的量化与还原。误差是 ${R.error.toFixed(6)}。`,
    title: 'One record fits W[1] into FP8', titleZh: '同一个 W[1] 记录装进 FP8',
    subtitle: 'scale = one shared divisor for a group of values', subtitleZh: 'scale = 一组数共用的除数',
    foot: 'Constructed W[1] example; 176 is the nearest FP8 value to 179.2.',
    footZh: '构造的 W[1] 算例；176 是最接近 179.2 的 FP8 值。',
    legend: 'Orange = high-precision values · blue = FP8 code · dashed = scale', legendZh: '橙 = 高精度数值 · 蓝 = FP8 码 · 虚线 = scale',
    desktopH: 540,
    nodes: [],
    formulas: [],
    mobile: {
      title: 'One record fits W[1] into FP8', titleZh: '同一个 W[1] 记录装进 FP8',
      subtitle: 'scale = shared divisor', subtitleZh: 'scale = 共用的除数',
      foot: '176 is the nearest FP8 value to 179.2.', footZh: '176 是最接近 179.2 的 FP8 值。',
      legend: 'orange = precise · blue = FP8 · dashed = scale', legendZh: '橙 = 高精度 · 蓝 = FP8 · 虚线 = scale',
    },
  }, {
    caption: `Rollout reads ${R.id} as FP8 and quantizes new activations. Some layers keep BF16.`,
    captionZh: `Rollout 读取 FP8 的 ${R.id}，激活值现算现转。有些层仍用 BF16。`,
    title: 'Rollout · 1 of 4: two inputs become FP8', titleZh: 'Rollout · 1/4：两类输入变成 FP8',
    subtitle: 'matrix multiply = multiply two tables of numbers',
    subtitleZh: '矩阵乘法 = 两表数相乘',
    foot: 'Implementation path, not a rollout latency measurement.', footZh: '实现路径，不是 rollout 延迟实测。',
    legend: 'Orange = BF16 sources · blue = FP8 matrix multiplication', legendZh: '橙 = BF16 输入来源 · 蓝 = FP8 矩阵乘法',
    nodes: [
      { title: 'ACTIVATIONS', titleZh: '激活值', result: 'BF16 → FP8 + scale', resultZh: 'BF16 → FP8 + scale', body: 'converted when created', bodyZh: '计算产生时再转换', tone: 'orange', compact: true },
      { title: 'MATRIX MULTIPLY', titleZh: '矩阵乘法', result: 'FP8 inputs + scales', resultZh: 'FP8 输入 + scale', body: 'lookup + final-score stay BF16', bodyZh: '查表层和最终打分层仍用 BF16', tone: 'blue', compact: true },
    ],
    formulas: [
      { en: 'initial checkpoint: convert before rollout + scales · updates in Step 5', zh: '初始 checkpoint：rollout 前转换并保存 scale · 更新见第 5 步' },
      { en: 'activations = values made during compute · convert with scales', zh: '激活值 = 计算产生的值 · 转换时也带 scale' },
      { en: 'token-ID lookup + final-score layers stay BF16', zh: 'token ID 查表层和最终打分层仍用 BF16' },
    ],
    mobile: {
      title: 'Rollout · 1/4: two FP8 inputs', titleZh: 'Rollout · 1/4：两类 FP8 输入',
      subtitle: 'matrix multiply = multiply two number tables', subtitleZh: '矩阵乘法 = 两表数相乘',
      foot: 'Implementation path, not a latency measurement.', footZh: '实现路径，不是延迟实测。',
      legend: 'Orange = BF16 sources · blue = FP8 compute', legendZh: '橙 = BF16 来源 · 蓝 = FP8 计算',
      formulas: [
        { en: 'initial weights: convert before rollout + scales', zh: '初始权重：rollout 前转换并保存 scale' },
        { en: 'activations: convert with scales when created', zh: '激活值：产生时转换并带 scale' },
        { en: 'lookup + final-score layers stay BF16', zh: '查表层和最终打分层仍用 BF16' },
      ],
    },
  }, {
    caption: `${R.id} stays BF16 in training storage and becomes FP8 for multiplication. Optimizer tables keep higher precision.`,
    captionZh: `${R.id} 训练时存 BF16，乘法前转成 FP8。优化器表仍用高精度。`,
    title: 'Training · 2 of 4: FP8 multiplies, precise state', titleZh: '训练 · 2/4：FP8 乘法与高精度状态',
    subtitle: 'FP8 multiply inputs are quantized when needed',
    subtitleZh: 'FP8 乘法输入在需要时才量化',
    foot: 'This example stores BF16. With --fp8-param-gather, training can store FP8 instead.',
    footZh: '本例存 BF16；开启 --fp8-param-gather 可改存 FP8。',
    legend: 'Orange = higher-precision state · blue = FP8 matrix multiplication', legendZh: '橙 = 高精度状态 · 蓝 = FP8 矩阵乘法',
    nodes: [
      { title: 'OPTIMIZER STATE', titleZh: '优化器状态', result: 'higher precision', resultZh: '保持高精度', body: '48 GB, not 24 GB', bodyZh: '48 GB，不是 24 GB', tone: 'orange', compact: true },
    ],
    formulas: [
      { en: `${R.id}: BF16 ${original} → FP8 ${R.code} · scale = 1/56`, zh: `${R.id}：BF16 ${original} → FP8 ${R.code} · scale = 1/56` },
      { en: 'FP32 = 32-bit floating point · FP8 inputs may be temporary', zh: 'FP32 = 32 位浮点数 · FP8 输入可以是临时的' },
      { en: 'forward computes outputs · backward computes gradients', zh: '前向算输出 · 反向算梯度' },
      { en: 'Chapter 8 example: optimizer tables stay 48 GB, not 24 GB', zh: '第 8 章算例：优化器表仍是 48 GB，不是 24 GB' },
    ],
    mobile: {
      title: 'Training · 2/4: FP8 in a mixed model', titleZh: '训练 · 2/4：混合模型里的 FP8',
      subtitle: 'FP8 inputs are quantized when needed', subtitleZh: 'FP8 输入在需要时才量化',
      foot: '--fp8-param-gather: FP8 store instead', footZh: '--fp8-param-gather：改存 FP8',
      legend: 'Orange = precise state · blue = FP8 compute', legendZh: '橙 = 高精度状态 · 蓝 = FP8 计算',
      formulas: [
        { en: `${R.id}: BF16 ${original} → FP8 ${R.code} · scale = 1/56`, zh: `${R.id}：BF16 ${original} → FP8 ${R.code} · scale = 1/56` },
        { en: 'FP32 = 32-bit floating point', zh: 'FP32 = 32 位浮点数' },
        { en: 'forward: outputs · backward: gradients', zh: '前向算输出 · 反向算梯度' },
        { en: 'optimizer tables: 48 GB, not 24 GB', zh: '优化器表：48 GB，不是 24 GB' },
      ],
    },
  }, {
    caption: `The same ${R.id} crosses the BF16 handoff, then becomes FP8 for the next rollout. FP8-stored weights expand first.`,
    captionZh: `同一个 ${R.id} 经 BF16 交接，再转成下次 rollout 的 FP8。若训练端存 FP8，先还原。`,
    title: 'Export · 3 of 4: quantize for rollout', titleZh: '导出 · 3/4：为 rollout 量化',
    subtitle: 'dequantize = expand stored FP8 weights to BF16 when needed',
    subtitleZh: '反量化 = 需要时把保存的 FP8 权重还原成 BF16',
    foot: 'This example starts at BF16. FP8-stored training weights first expand to BF16.',
    footZh: '本例从 BF16 开始；训练端若存 FP8，先还原 BF16。',
    legend: 'Orange = BF16 · blue = FP8', legendZh: '橙 = BF16 · 蓝 = FP8',
    nodes: [],
    formulas: [
      { en: `${R.id}: BF16 ${original} → FP8 ${R.code} · scale = 1/56`, zh: `${R.id}：BF16 ${original} → FP8 ${R.code} · scale = 1/56` },
      { en: 'P = count of supported weight values · raw payload excludes scales', zh: 'P = 支持的权重的数值个数 · 原始负载不含 scale' },
      { en: 'FP8 raw payload = P bytes · BF16 raw payload = 2P bytes', zh: 'FP8 原始负载 = P 字节 · BF16 原始负载 = 2P 字节' },
      { en: 'excluded tensors are extra · transfer time unknown', zh: '未转换张量另算 · 传输时间未知' },
    ],
    mobile: {
      title: 'Export · 3/4: quantize for rollout', titleZh: '导出 · 3/4：为 rollout 量化',
      subtitle: 'dequantize = expand FP8 back to BF16', subtitleZh: '反量化 = 把 FP8 还原成 BF16',
      foot: 'FP8-stored weights expand first.', footZh: '训练端若存 FP8，先还原。',
      legend: 'Orange = BF16 · blue = FP8', legendZh: '橙 = BF16 · 蓝 = FP8',
      formulas: [
        { en: `${R.id}: BF16 ${original} → FP8 ${R.code} · scale = 1/56`, zh: `${R.id}：BF16 ${original} → FP8 ${R.code} · scale = 1/56` },
        { en: 'P = number of supported weight values', zh: 'P = 支持的权重的数值个数' },
        { en: 'FP8 = P B · BF16 = 2P B · scales extra', zh: 'FP8 = P 字节 · BF16 = 2P 字节 · scale 另算' },
        { en: 'transfer time unknown', zh: '传输时间未知' },
      ],
    },
  }, {
    caption: `One public non-RL forward-plus-backward pass saved ${N.FP8_PUBLIC_TIME_SAVED_MS} ms. Peak memory fell ${N.FP8_PUBLIC_MEMORY_SAVED_GB.toFixed(1)} GB, gains of ${pct(N.FP8_PUBLIC_TIME_SAVED_SHARE)} and ${pct(N.FP8_PUBLIC_MEMORY_SAVED_SHARE)}.`,
    captionZh: `公开非 RL 的一趟前向加反向省下 ${N.FP8_PUBLIC_TIME_SAVED_MS} ms。峰值显存少 ${N.FP8_PUBLIC_MEMORY_SAVED_GB.toFixed(1)} GB，收益是 ${pct(N.FP8_PUBLIC_TIME_SAVED_SHARE)} 和 ${pct(N.FP8_PUBLIC_MEMORY_SAVED_SHARE)}。`,
    title: 'Compare · 4 of 4: measured gains are uneven', titleZh: '对照 · 4/4：实测收益并不一致',
    subtitle: 'non-RL = not a reinforcement-learning run · same model and settings',
    subtitleZh: '非 RL = 不是强化学习训练 · 两边使用同一模型和设置',
    foot: 'micro-batch 2 · UE8M0 scales · efficiency-test GPU unspecified.',
    footZh: 'micro-batch 2 · UE8M0 scale · 效率测试 GPU 未注明。',
    legend: 'Orange = BF16 · blue = FP8 · time and memory each use one shared scale', legendZh: '橙 = BF16 · 蓝 = FP8 · 时间和显存各自使用同一比例',
    measure: true, costs: true, desktopH: 540,
    nodes: [
      { title: 'TIME · BF16', titleZh: '时间 · BF16', result: `${N.FP8_PUBLIC_TOTAL_BF16_MS.toLocaleString('en-US')} ms`, resultZh: `${N.FP8_PUBLIC_TOTAL_BF16_MS.toLocaleString('en-US')} ms`, body: `${N.FP8_PUBLIC_FORWARD_BF16_MS} + ${N.FP8_PUBLIC_BACKWARD_BF16_MS.toLocaleString('en-US')} ms`, bodyZh: `${N.FP8_PUBLIC_FORWARD_BF16_MS} + ${N.FP8_PUBLIC_BACKWARD_BF16_MS.toLocaleString('en-US')} ms`, tone: 'orange', bar: 1 },
      { title: 'TIME · FP8', titleZh: '时间 · FP8', result: `${N.FP8_PUBLIC_TOTAL_FP8_MS.toLocaleString('en-US')} ms`, resultZh: `${N.FP8_PUBLIC_TOTAL_FP8_MS.toLocaleString('en-US')} ms`, body: `${N.FP8_PUBLIC_FORWARD_FP8_MS} + ${N.FP8_PUBLIC_BACKWARD_FP8_MS.toLocaleString('en-US')} ms`, bodyZh: `${N.FP8_PUBLIC_FORWARD_FP8_MS} + ${N.FP8_PUBLIC_BACKWARD_FP8_MS.toLocaleString('en-US')} ms`, tone: 'blue', bar: N.FP8_PUBLIC_TOTAL_FP8_MS / N.FP8_PUBLIC_TOTAL_BF16_MS },
      { title: 'MEMORY · BF16', titleZh: '显存 · BF16', result: `${N.FP8_PUBLIC_MEMORY_BF16_GB} GB`, resultZh: `${N.FP8_PUBLIC_MEMORY_BF16_GB} GB`, body: 'peak', bodyZh: '峰值', tone: 'orange', bar: 1 },
      { title: 'MEMORY · FP8', titleZh: '显存 · FP8', result: `${N.FP8_PUBLIC_MEMORY_FP8_GB} GB`, resultZh: `${N.FP8_PUBLIC_MEMORY_FP8_GB} GB`, body: 'peak', bodyZh: '峰值', tone: 'blue', bar: N.FP8_PUBLIC_MEMORY_FP8_GB / N.FP8_PUBLIC_MEMORY_BF16_GB },
    ],
    formulas: [
      { en: `${N.FP8_PUBLIC_TOTAL_BF16_MS.toLocaleString('en-US')} − ${N.FP8_PUBLIC_TOTAL_FP8_MS.toLocaleString('en-US')} = ${N.FP8_PUBLIC_TIME_SAVED_MS} ms`, zh: `${N.FP8_PUBLIC_TOTAL_BF16_MS.toLocaleString('en-US')} − ${N.FP8_PUBLIC_TOTAL_FP8_MS.toLocaleString('en-US')} = ${N.FP8_PUBLIC_TIME_SAVED_MS} ms` },
      { en: `${N.FP8_PUBLIC_TIME_SAVED_MS} ÷ ${N.FP8_PUBLIC_TOTAL_BF16_MS.toLocaleString('en-US')} = ${pct(N.FP8_PUBLIC_TIME_SAVED_SHARE)}`, zh: `${N.FP8_PUBLIC_TIME_SAVED_MS} ÷ ${N.FP8_PUBLIC_TOTAL_BF16_MS.toLocaleString('en-US')} = ${pct(N.FP8_PUBLIC_TIME_SAVED_SHARE)}` },
      { en: `${N.FP8_PUBLIC_MEMORY_BF16_GB} − ${N.FP8_PUBLIC_MEMORY_FP8_GB} = ${N.FP8_PUBLIC_MEMORY_SAVED_GB.toFixed(1)} GB`, zh: `${N.FP8_PUBLIC_MEMORY_BF16_GB} − ${N.FP8_PUBLIC_MEMORY_FP8_GB} = ${N.FP8_PUBLIC_MEMORY_SAVED_GB.toFixed(1)} GB` },
      { en: `${N.FP8_PUBLIC_MEMORY_SAVED_GB.toFixed(1)} ÷ ${N.FP8_PUBLIC_MEMORY_BF16_GB} = ${pct(N.FP8_PUBLIC_MEMORY_SAVED_SHARE)}`, zh: `${N.FP8_PUBLIC_MEMORY_SAVED_GB.toFixed(1)} ÷ ${N.FP8_PUBLIC_MEMORY_BF16_GB} = ${pct(N.FP8_PUBLIC_MEMORY_SAVED_SHARE)}` },
      { en: `forward: ${N.FP8_PUBLIC_FORWARD_BF16_MS} → ${N.FP8_PUBLIC_FORWARD_FP8_MS} ms · extra conversion work`, zh: `前向：${N.FP8_PUBLIC_FORWARD_BF16_MS} → ${N.FP8_PUBLIC_FORWARD_FP8_MS} ms · 转换工作增加` },
      { en: `backward: ${N.FP8_PUBLIC_BACKWARD_BF16_MS.toLocaleString('en-US')} → ${N.FP8_PUBLIC_BACKWARD_FP8_MS.toLocaleString('en-US')} ms`, zh: `反向：${N.FP8_PUBLIC_BACKWARD_BF16_MS.toLocaleString('en-US')} → ${N.FP8_PUBLIC_BACKWARD_FP8_MS.toLocaleString('en-US')} ms` },
    ],
    mobile: {
      title: 'Compare · 4/4: uneven gains', titleZh: '对照 · 4/4：实测收益不一致',
      subtitle: 'non-RL = not reinforcement learning', subtitleZh: '非 RL = 不是强化学习',
      foot: 'micro-batch 2 · UE8M0 · GPU unspecified.', footZh: 'micro-batch 2 · UE8M0 · GPU 未注明。',
      legend: 'Orange = BF16 · blue = FP8 · shared scales', legendZh: '橙 = BF16 · 蓝 = FP8 · 各自同一比例',
      formulas: [
        { en: `${N.FP8_PUBLIC_TOTAL_BF16_MS.toLocaleString('en-US')} − ${N.FP8_PUBLIC_TOTAL_FP8_MS.toLocaleString('en-US')} = ${N.FP8_PUBLIC_TIME_SAVED_MS} ms`, zh: `${N.FP8_PUBLIC_TOTAL_BF16_MS.toLocaleString('en-US')} − ${N.FP8_PUBLIC_TOTAL_FP8_MS.toLocaleString('en-US')} = ${N.FP8_PUBLIC_TIME_SAVED_MS} ms` },
        { en: `${N.FP8_PUBLIC_TIME_SAVED_MS} ÷ ${N.FP8_PUBLIC_TOTAL_BF16_MS.toLocaleString('en-US')} = ${pct(N.FP8_PUBLIC_TIME_SAVED_SHARE)}`, zh: `${N.FP8_PUBLIC_TIME_SAVED_MS} ÷ ${N.FP8_PUBLIC_TOTAL_BF16_MS.toLocaleString('en-US')} = ${pct(N.FP8_PUBLIC_TIME_SAVED_SHARE)}` },
        { en: `${N.FP8_PUBLIC_MEMORY_BF16_GB} − ${N.FP8_PUBLIC_MEMORY_FP8_GB} = ${N.FP8_PUBLIC_MEMORY_SAVED_GB.toFixed(1)} GB`, zh: `${N.FP8_PUBLIC_MEMORY_BF16_GB} − ${N.FP8_PUBLIC_MEMORY_FP8_GB} = ${N.FP8_PUBLIC_MEMORY_SAVED_GB.toFixed(1)} GB` },
        { en: `${N.FP8_PUBLIC_MEMORY_SAVED_GB.toFixed(1)} ÷ ${N.FP8_PUBLIC_MEMORY_BF16_GB} = ${pct(N.FP8_PUBLIC_MEMORY_SAVED_SHARE)}`, zh: `${N.FP8_PUBLIC_MEMORY_SAVED_GB.toFixed(1)} ÷ ${N.FP8_PUBLIC_MEMORY_BF16_GB} = ${pct(N.FP8_PUBLIC_MEMORY_SAVED_SHARE)}` },
        { en: `forward: ${N.FP8_PUBLIC_FORWARD_BF16_MS} → ${N.FP8_PUBLIC_FORWARD_FP8_MS} ms · conversions`, zh: `前向：${N.FP8_PUBLIC_FORWARD_BF16_MS} → ${N.FP8_PUBLIC_FORWARD_FP8_MS} ms · 转换增加` },
        { en: `backward: ${N.FP8_PUBLIC_BACKWARD_BF16_MS.toLocaleString('en-US')} → ${N.FP8_PUBLIC_BACKWARD_FP8_MS.toLocaleString('en-US')} ms`, zh: `反向：${N.FP8_PUBLIC_BACKWARD_BF16_MS.toLocaleString('en-US')} → ${N.FP8_PUBLIC_BACKWARD_FP8_MS.toLocaleString('en-US')} ms` },
      ],
    },
  }, {
    caption: 'Real and fake FP8 separate the compute path from rounding loss. The source attributes most error to rounding.',
    captionZh: '真实与模拟 FP8 分开看计算路径和舍入误差。误差主要来自舍入。',
    title: 'Compare: compute path versus rounding loss', titleZh: '对照：计算路径与舍入损失',
    subtitle: 'fake quantization = BF16 → FP8 → BF16', subtitleZh: '模拟量化 = BF16 → FP8 → BF16',
    foot: 'Qwen3-4B, one H800, RL Steps 0 and 1; comparison claims follow the article.',
    footZh: 'Qwen3-4B，一张 H800，RL 第 0、1 步；对照结论来自文章。',
    legend: 'Orange = BF16 compute · blue = FP8 compute · dashed = round-trip', legendZh: '橙 = BF16 计算 · 蓝 = FP8 计算 · 虚线 = 往返转换',
    desktopH: 540,
    nodes: [
      { title: 'BF16 BASELINE', titleZh: 'BF16 基准', result: 'BF16 inputs', resultZh: 'BF16 输入', body: 'BF16 matrix multiply', bodyZh: 'BF16 矩阵乘法', tone: 'orange', compact: true },
      { title: 'REAL FP8', titleZh: '真实 FP8', result: 'FP8 inputs', resultZh: 'FP8 输入', body: 'FP8 matrix multiply', bodyZh: 'FP8 矩阵乘法', tone: 'blue', compact: true },
      { title: 'FAKE FP8', titleZh: '模拟 FP8', result: 'BF16 → FP8 → BF16', resultZh: 'BF16 → FP8 → BF16', body: 'then BF16 multiply', bodyZh: '再做 BF16 矩阵乘法', tone: 'plain', compact: true },
    ],
    formulas: [
      { en: 'both paths round first · REAL ↔ FAKE = different multiplication paths', zh: '两条路都先舍入 · 真实 ↔ 模拟 = 矩阵乘法路径不同' },
      { en: 'BASELINE ↔ FAKE → quantization round-trip loss', zh: '基准 ↔ 模拟 → 量化往返的舍入损失' },
      { en: 'Diff = matrix-output difference · unit not specified', zh: 'Diff = 矩阵输出差异 · 单位未说明' },
      { en: 'reported Diff · BASELINE ↔ FAKE: high Diff series', zh: '文章 Diff · BASELINE ↔ FAKE：高 Diff 系列' },
      { en: 'REAL ↔ FAKE: low Diff series · high ≈ 100× low', zh: 'REAL ↔ FAKE：低 Diff 系列 · 高 ≈ 100× 低' },
    ],
    mobile: {
      title: 'Compare: path versus rounding', titleZh: '对照：计算路径与舍入',
      subtitle: 'fake quantization = BF16 → FP8 → BF16', subtitleZh: '模拟量化 = BF16 → FP8 → BF16',
      foot: 'Qwen3-4B, one H800, RL Steps 0 and 1.', footZh: 'Qwen3-4B，一张 H800，RL 第 0、1 步。',
      legend: 'Orange = BF16 · blue = FP8 · dashed = round-trip', legendZh: '橙 = BF16 · 蓝 = FP8 · 虚线 = 往返',
      formulas: [
        { en: 'REAL ↔ FAKE: different paths', zh: '两条路都舍入 · 真实 ↔ 模拟：乘法路径不同' },
        { en: 'BASELINE ↔ FAKE → round-trip loss', zh: '基准 ↔ 模拟 → 往返舍入损失' },
        { en: 'Diff = output difference · unit unspecified', zh: 'Diff = 输出差异 · 单位未说明' },
        { en: 'reported · BASELINE ↔ FAKE: high Diff', zh: '文章 · BASELINE ↔ FAKE：高 Diff' },
        { en: 'REAL ↔ FAKE: low Diff · high ≈ 100× low', zh: 'REAL ↔ FAKE：低 Diff · 高 ≈ 100× 低' },
      ],
    },
  }, {
    caption: 'Matching FP8 schemes narrows the log-probability gap in published RL curves. The gap is not proven zero.',
    captionZh: '统一 FP8 后，公开 RL 曲线的 log probability 差距缩小。曲线不能证明差距为零。',
    title: 'Unified FP8 narrows the gap', titleZh: '统一 FP8 缩小差距',
    subtitle: 'unified FP8 = same format, scale type, and grouping on both sides',
    subtitleZh: '统一 FP8 = 两边使用相同格式、scale 类型和分组',
    foot: 'Published Qwen3 RL curves show narrower ranges, not exact reductions.',
    footZh: '公开 Qwen3 RL 曲线显示范围收窄，没有给出精确减少量。',
    legend: 'Orange = mixed schemes · blue = unified FP8 · bars show a constructed gap', legendZh: '橙 = 混合方案 · 蓝 = 统一 FP8 · 柱显示构造差距',
    desktopH: 540,
    nodes: [
      { title: 'MIXED SCHEMES', titleZh: '混合方案', result: 'BF16 train → FP8 rollout', resultZh: 'BF16 训练 → FP8 rollout', body: 'constructed gap = 0.08', bodyZh: '构造差距 = 0.08', tone: 'orange', compact: true, bar: 1 },
      { title: 'UNIFIED FP8', titleZh: '统一 FP8', result: 'FP8 train → FP8 rollout', resultZh: 'FP8 训练 → FP8 rollout', body: 'constructed gap = 0.04', bodyZh: '构造差距 = 0.04', tone: 'blue', compact: true, bar: 0.5 },
    ],
    formulas: [
      { en: 'log p = token likelihood score · gap = |train − rollout| for the same token', zh: 'log p = token 的可能性分数 · 差距 = 同一 token 的 |训练 − rollout|' },
      { en: 'constructed example: 0.08 → 0.04 · public direction: narrower', zh: '构造示例：0.08 → 0.04 · 公开曲线方向：收窄' },
      { en: 'the curves do not prove zero difference', zh: '曲线不能证明差距为零' },
      { en: `Next · INT4 = 4 bits · 2 B → ${N.INT4_WEIGHT_BYTES} B · save ${(N.INT4_PAYLOAD_SAVING_SHARE * 100).toFixed(0)}%`, zh: `下一章 · INT4 = 4 位 · 2 字节 → ${N.INT4_WEIGHT_BYTES} 字节 · 省 ${(N.INT4_PAYLOAD_SAVING_SHARE * 100).toFixed(0)}%` },
      { en: 'How does training learn around INT4 rounding?', zh: '训练怎样适应 INT4 舍入？' },
    ],
    mobile: {
      title: 'Unified FP8 narrows the gap', titleZh: '统一 FP8 缩小差距',
      subtitle: 'unified = same format, scale type, grouping', subtitleZh: '统一 = 相同格式、scale 类型和分组',
      foot: 'Published curves give direction, not exact reductions.', footZh: '公开曲线给出方向，没有精确减少量。',
      legend: 'Orange = mixed · blue = unified', legendZh: '橙 = 混合 · 蓝 = 统一 · 构造差距柱',
      formulas: [
        { en: 'log p = token likelihood score', zh: 'log p = token 的可能性分数' },
        { en: 'gap = |train − rollout| · same token', zh: '差距 = |训练 − rollout| · 同一 token' },
        { en: 'constructed: 0.08 → 0.04 · public: narrower', zh: '构造：0.08 → 0.04 · 公开：收窄' },
        { en: 'curves do not prove zero difference', zh: '曲线不能证明差距为零' },
        { en: `Next · INT4: 2 B → ${N.INT4_WEIGHT_BYTES} B · save ${(N.INT4_PAYLOAD_SAVING_SHARE * 100).toFixed(0)}%`, zh: `下一章 · INT4：2 字节 → ${N.INT4_WEIGHT_BYTES} 字节 · 省 ${(N.INT4_PAYLOAD_SAVING_SHARE * 100).toFixed(0)}%` },
        { en: 'How does training learn around INT4 rounding?', zh: '训练怎样适应 INT4 舍入？' },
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
  const PHASE_COUNTS = [3, 5, 4, 4, 4, 5, 4, 3];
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
  const start = $derived(cur.map ? 100 : 80);
  const formulas = $derived(phone && cur.mobile?.formulas ? cur.mobile.formulas : cur.formulas);
  const compactFormulas = $derived(step === 3
    ? [{ en: 'FP32 = 32-bit float · FP8 input can be temporary', zh: 'FP32 = 32 位浮点数 · FP8 输入可以是临时的' }]
    : step === 4
      ? [{ en: 'FP8 = P B · BF16 = 2P B · scales extra', zh: 'FP8 = P 字节 · BF16 = 2P 字节 · scale 另算' }, { en: 'P = supported values · transfer time unknown', zh: 'P = 支持的权重数 · 传输时间未知' }]
      : []);
   const costY = $derived(start + cur.nodes.length * 96 + 5);
  const costH = $derived(cur.costs ? 120 : 0);
  const legendY = $derived(start + cur.nodes.length * 96 + 15 + costH + formulas.length * 27);
  const H = $derived(step === 1 ? (phone ? 305 : 540) : phone && step === 2 ? 300 : phone && step === 3 ? 300 : phone && step === 4 ? 308 : phone ? legendY + 55 : (cur.desktopH ?? 500));
  const nodeW = (count: number) => count === 2 ? 260 : count === 3 ? 200 : 155;
  const nodeX = (i: number, count: number) => count === 2 ? 65 + i * 330 : count === 3 ? 35 + i * 225 : 25 + i * 175;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <defs>
        <marker id="fp8-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--line)" />
        </marker>
      </defs>
      <text x={phone ? 18 : 36} y="30" class="title">{phone ? t(cur.mobile?.title ?? cur.title, cur.mobile?.titleZh ?? cur.titleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 18 : 36} y="55" class="label">{phone ? t(cur.mobile?.subtitle ?? cur.subtitle, cur.mobile?.subtitleZh ?? cur.subtitleZh) : t(cur.subtitle, cur.subtitleZh)}</text>
      {#if cur.map}<text x={W / 2} y="80" text-anchor="middle" class="small">{phone ? t(cur.mobile?.map?.en ?? cur.map.en, cur.mobile?.map?.zh ?? cur.map.zh) : t(cur.map.en, cur.map.zh)}</text>{/if}
      {#if step === 1}
        {#if phone}
          <text x="150" y="70" text-anchor="middle" class="small">{t('W = [1, 3.2, 8] · W[1] = middle = 3.2', 'W = [1, 3.2, 8] · W[1] = 中间值 = 3.2')}</text>
          <text x="150" y="90" text-anchor="middle" class="small">{t('max |W| = 8 · scale = 8 ÷ 448 = 1/56', '最大绝对值 = 8 · scale = 8 ÷ 448 = 1/56')}</text>
          <rect x="15" y="100" width="270" height="140" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="116" text-anchor="middle" class="cost strong">{t('SAME RECORD · W[1]', '同一条记录 · W[1]')}</text>
          {#each weightFields as field, i}
            <g data-weight-record={R.id} data-weight-field={field.label} data-weight-value={phase >= i ? field.value : 'pending'}>
              <text x="28" y={138 + i * 22} class="cost strong">{field.label === 'ABSOLUTE ERROR' ? t('ABS ERROR', field.labelZh) : t(field.label, field.labelZh)}</text>
              <text x="160" y={138 + i * 22} text-anchor="middle" class="cost" opacity={phase >= i ? 1 : 0}>{t(field.detail, field.detailZh)}</text>
              <text x="272" y={138 + i * 22} text-anchor="end" class="result" fill={field.tone === 'plain' ? 'var(--fg)' : stroke(field.tone)}>{phase >= i ? field.value : '?'}</text>
            </g>
          {/each}
          <text x="150" y="258" text-anchor="middle" class="cost">{t('FP8 max = 448 · |x| = distance from zero', 'FP8 最大值 = 448 · |x| = 到零的距离')}</text>
          <text x="150" y="278" text-anchor="middle" class="cost">{t('orange = precise · blue = FP8', '橙 = 高精度 · 蓝 = FP8')}</text>
        {:else}
          <rect x="36" y="90" width="315" height="96" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="198" y="116" text-anchor="middle" class="small strong">{t('GROUP W', '这一组 W')}</text>
          <text x="198" y="145" text-anchor="middle" class="result">[1, 3.2, 8]</text>
          <text x="198" y="171" text-anchor="middle" class="small">{t('W[1] = the middle value = 3.2', 'W[1] = 中间那个数 = 3.2')}</text>
          <rect x="369" y="90" width="315" height="96" rx="11" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 4" />
          <text x="531" y="116" text-anchor="middle" class="small strong">SCALE</text>
          <text x="531" y="145" text-anchor="middle" class="small">{t('largest magnitude: max |W| = 8', '最大绝对值：max |W| = 8')}</text>
          <text x="531" y="171" text-anchor="middle" class="result">8 ÷ 448 = 1/56</text>
          <rect x="36" y="205" width="648" height="170" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="360" y="230" text-anchor="middle" class="small strong">{t('ONE WEIGHT RECORD · W[1]', '同一条权重记录 · W[1]')}</text>
          {#each weightFields as field, i}
            {@const x = 108 + i * 126}
            <g data-weight-record={R.id} data-weight-field={field.label} data-weight-value={phase >= i ? field.value : 'pending'}>
              <text x={x} y="263" text-anchor="middle" class="cost strong">{t(field.label, field.labelZh)}</text>
              <text x={x} y="303" text-anchor="middle" class="result" fill={field.tone === 'plain' ? 'var(--fg)' : stroke(field.tone)}>{phase >= i ? field.value : '?'}</text>
              <text x={x} y="340" text-anchor="middle" class="cost" opacity={phase >= i ? 1 : 0}>{t(field.detail, field.detailZh)}</text>
            </g>
          {/each}
          <text x="360" y="410" text-anchor="middle" class="result">{t('scale = max(|1|, |3.2|, |8|) ÷ 448 = 1/56', 'scale = max(|1|, |3.2|, |8|) ÷ 448 = 1/56')}</text>
          <text x="360" y="439" text-anchor="middle" class="small">{t('E4M3 = this FP8 format · max = 448 · 179.2 → 176', 'E4M3 = 本例 FP8 格式 · 最大值 448 · 179.2 → 176')}</text>
          <text x="360" y="468" text-anchor="middle" class="small">{t('|x| = distance from zero · error = |original − restored|', '|x| = 到零的距离 · 误差 = |原值 − 还原值|')}</text>
          <text x="360" y={H - 55} text-anchor="middle" class="small">{t(cur.legend, cur.legendZh)}</text>
        {/if}
      {:else if step === 2}
        {#if phone}
          <g data-tensor={R.id} data-tensor-state={phase === 0 ? `BF16 ${original} · stored` : `FP8 ${R.code} · rollout`} data-tensor-history={phase === 0 ? `BF16 ${original}` : `BF16 ${original} → FP8 ${R.code}`}>
            <rect x="15" y="65" width="130" height="100" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="80" y="82" text-anchor="middle" class="cost strong">{t('W[1] RECORD', 'W[1] 记录')}</text>
            <text x="80" y="105" text-anchor="middle" class="result" fill="var(--gen)">BF16 {original}</text>
            <text x="80" y="127" text-anchor="middle" class="result" fill="var(--accent)">{phase >= 1 ? `FP8 ${R.code}` : '?'}</text>
            <text x="80" y="145" text-anchor="middle" class="cost" opacity={phase >= 1 ? 1 : 0}>scale = 1/56</text>
            <text x="80" y="160" text-anchor="middle" class="cost" opacity={phase >= 1 ? 1 : 0}>{t('before rollout', 'rollout 前')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0}>
            <rect x="155" y="65" width="130" height="100" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="220" y="85" text-anchor="middle" class="cost strong">{t('ACTIVATIONS', '激活值')}</text>
            <text x="220" y="112" text-anchor="middle" class="small">BF16 → FP8</text>
            <text x="220" y="137" text-anchor="middle" class="cost">{t('made in compute', '计算时产生')}</text>
            <text x="220" y="157" text-anchor="middle" class="cost">+ scale</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0}>
            <line data-converging-link x1="80" y1="165" x2="120" y2="190" stroke="var(--line)" stroke-width="2" marker-end="url(#fp8-arrow)" />
            <line data-converging-link x1="220" y1="165" x2="180" y2="190" stroke="var(--line)" stroke-width="2" marker-end="url(#fp8-arrow)" />
            <rect x="55" y="190" width="190" height="62" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="207" text-anchor="middle" class="cost strong">{t('MATRIX MULTIPLY', '矩阵乘法')}</text>
            <text x="150" y="227" text-anchor="middle" class="small">{t('FP8 inputs + scales', 'FP8 输入 + scale')}</text>
            <text x="150" y="245" text-anchor="middle" class="cost">{t('lookup + final-score BF16', '查表层和最终打分层 BF16')}</text>
            <text x="150" y="270" text-anchor="middle" class="cost">{t(cur.mobile?.legend ?? cur.legend, cur.mobile?.legendZh ?? cur.legendZh)}</text>
          </g>
        {:else}
          <g data-tensor={R.id} data-tensor-state={phase === 0 ? `BF16 ${original} · stored` : `FP8 ${R.code} · rollout`} data-tensor-history={phase === 0 ? `BF16 ${original}` : `BF16 ${original} → FP8 ${R.code}`}>
            <rect x="35" y="100" width="270" height="130" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="170" y="125" text-anchor="middle" class="small strong">{t('ONE WEIGHT RECORD · W[1]', '同一条权重记录 · W[1]')}</text>
            <text x="60" y="160" class="result" fill="var(--gen)">{t(`stored = BF16 ${original}`, `存储 = BF16 ${original}`)}</text>
            <text x="60" y="192" class="result" fill="var(--accent)">{phase >= 1 ? t(`rollout = FP8 ${R.code}`, `rollout = FP8 ${R.code}`) : 'rollout = ?'}</text>
            <text x="60" y="216" class="small" opacity={phase >= 1 ? 1 : 0}>{t('scale = 1/56 · before rollout', 'scale = 1/56 · rollout 前转换')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0}>
            <rect x="35" y="250" width="270" height="110" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="170" y="278" text-anchor="middle" class="small strong">{t('ACTIVATIONS', '激活值')}</text>
            <text x="170" y="313" text-anchor="middle" class="result">BF16 → FP8 + scale</text>
            <text x="170" y="342" text-anchor="middle" class="small">{t('made during compute · convert here', '计算时产生 · 在这里转换')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0}>
            <line data-converging-link x1="305" y1="165" x2="415" y2="210" stroke="var(--line)" stroke-width="2.5" marker-end="url(#fp8-arrow)" />
            <line data-converging-link x1="305" y1="305" x2="415" y2="250" stroke="var(--line)" stroke-width="2.5" marker-end="url(#fp8-arrow)" />
            <rect x="415" y="160" width="270" height="130" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="550" y="190" text-anchor="middle" class="small strong">{t('MATRIX MULTIPLY', '矩阵乘法')}</text>
            <text x="550" y="226" text-anchor="middle" class="result">{t('FP8 inputs + scales', 'FP8 输入 + scale')}</text>
            <text x="550" y="258" text-anchor="middle" class="small">{t('lookup + final-score stay BF16', '查表层和最终打分层仍用 BF16')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0}>
            {#each cur.formulas.slice(0, 2) as line, i}
              <text x="360" y={390 + i * 29} text-anchor="middle" class={i === 0 ? 'result' : 'small'}>{t(line.en, line.zh)}</text>
            {/each}
            <text x="360" y={H - 55} text-anchor="middle" class="small">{t(cur.legend, cur.legendZh)}</text>
          </g>
        {/if}
      {:else if step === 3}
        {#if phone}
          <g data-tensor={R.id} data-tensor-state={phase === 0 ? `BF16 ${original} · training store` : `FP8 ${R.code} · multiply`} data-tensor-history={phase === 0 ? `BF16 ${original}` : `BF16 ${original} → FP8 ${R.code}`}>
            <rect x="15" y="65" width="270" height="115" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="150" y="82" text-anchor="middle" class="cost strong">{t('ONE RECORD · W[1]', '同一条记录 · W[1]')}</text>
            <text x="30" y="108" class="result" fill="var(--gen)">{t(`training store = BF16 ${original}`, `训练存储 = BF16 ${original}`)}</text>
            <text x="30" y="135" class="result" fill="var(--accent)">{phase >= 1 ? t(`multiply = FP8 ${R.code}`, `乘法 = FP8 ${R.code}`) : t('multiply = ?', '乘法 = ?')}</text>
            <text x="30" y="160" class="cost" opacity={phase >= 1 ? 1 : 0}>{t('scale = 1/56 · forward + backward', 'scale = 1/56 · 前向 + 反向')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0}>
            <rect x="15" y="195" width="270" height="42" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="25" y="211" class="cost strong">{t('OPTIMIZER STATE', '优化器状态')}</text>
            <text x="275" y="211" text-anchor="end" class="cost">{t('higher precision', '保持高精度')}</text>
            <text x="25" y="228" class="cost">{t('48 GB, not 24 GB', '48 GB，不是 24 GB')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0}>
            <text x="150" y="250" text-anchor="middle" class="cost">{t(compactFormulas[0].en, compactFormulas[0].zh)}</text>
            <text x="150" y="272" text-anchor="middle" class="cost">{t(cur.mobile?.legend ?? cur.legend, cur.mobile?.legendZh ?? cur.legendZh)}</text>
          </g>
        {:else}
          <g data-tensor={R.id} data-tensor-state={phase === 0 ? `BF16 ${original} · training store` : `FP8 ${R.code} · multiply`} data-tensor-history={phase === 0 ? `BF16 ${original}` : `BF16 ${original} → FP8 ${R.code}`}>
            <rect x="35" y="105" width="400" height="160" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="235" y="132" text-anchor="middle" class="small strong">{t('ONE WEIGHT RECORD · W[1]', '同一条权重记录 · W[1]')}</text>
            <text x="60" y="168" class="result" fill="var(--gen)">{t(`training store = BF16 ${original}`, `训练存储 = BF16 ${original}`)}</text>
            <text x="60" y="207" class="result" fill="var(--accent)">{phase >= 1 ? t(`multiply input = FP8 ${R.code}`, `乘法输入 = FP8 ${R.code}`) : t('multiply input = ?', '乘法输入 = ?')}</text>
            <text x="60" y="239" class="small" opacity={phase >= 1 ? 1 : 0}>{t('scale = 1/56 · forward + backward', 'scale = 1/56 · 前向 + 反向')}</text>
          </g>
          {#each cur.nodes as node}
            <g opacity={phase >= 2 ? 1 : 0}>
              <rect x="465" y="105" width="220" height="160" rx="12" fill={fill(node.tone)} stroke={stroke(node.tone)} />
              <text x="575" y="137" text-anchor="middle" class="small strong">{t(node.title, node.titleZh)}</text>
              <text x="575" y="180" text-anchor="middle" class="small">{t(node.result, node.resultZh)}</text>
              <text x="575" y="222" text-anchor="middle" class="small">{t(node.body, node.bodyZh)}</text>
            </g>
          {/each}
          <g opacity={phase >= 3 ? 1 : 0}>
            {#each cur.formulas as line, i}
              <text x="360" y={320 + i * 29} text-anchor="middle" class={i === 0 ? 'result' : 'small'}>{t(line.en, line.zh)}</text>
            {/each}
            <text x="360" y={H - 55} text-anchor="middle" class="small">{t(cur.legend, cur.legendZh)}</text>
          </g>
        {/if}
      {:else if step === 4}
        {#if phone}
          <g data-tensor={R.id} data-tensor-state={phase === 0 ? `BF16 ${original} · training store` : phase === 1 ? `BF16 ${original} · handoff` : `FP8 ${R.code} · next rollout`} data-tensor-history={phase === 0 ? `BF16 ${original}` : phase === 1 ? `BF16 ${original} → BF16 handoff ${original}` : `BF16 ${original} → BF16 handoff ${original} → FP8 ${R.code}`}>
            <rect x="15" y="65" width="270" height="150" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="150" y="82" text-anchor="middle" class="cost strong">{t('ONE RECORD · W[1]', '同一条记录 · W[1]')}</text>
            <text x="30" y="108" class="result" fill="var(--gen)">{t(`training store · BF16 ${original}`, `训练存储 · BF16 ${original}`)}</text>
            <text x="30" y="143" class="result" fill="var(--gen)">{phase >= 1 ? t(`BF16 handoff · ${original}`, `BF16 交接 · ${original}`) : t('BF16 handoff · ?', 'BF16 交接 · ?')}</text>
            <text x="30" y="178" class="result" fill="var(--accent)">{phase >= 2 ? t(`next rollout · FP8 ${R.code}`, `下次 rollout · FP8 ${R.code}`) : t('next rollout · ?', '下次 rollout · ?')}</text>
            <text x="30" y="201" class="cost" opacity={phase >= 2 ? 1 : 0}>scale = 1/56</text>
            <line x1="245" y1="116" x2="245" y2="132" stroke="var(--line)" stroke-width="2" marker-end="url(#fp8-arrow)" opacity={phase >= 1 ? 1 : 0} />
            <line x1="245" y1="151" x2="245" y2="167" stroke="var(--line)" stroke-width="2" marker-end="url(#fp8-arrow)" opacity={phase >= 2 ? 1 : 0} />
          </g>
          <g opacity={phase >= 3 ? 1 : 0}>
            {#each compactFormulas as line, i}
              <text x="150" y={235 + i * 22} text-anchor="middle" class="cost">{t(line.en, line.zh)}</text>
            {/each}
            <text x="150" y="284" text-anchor="middle" class="cost">{t(cur.mobile?.legend ?? cur.legend, cur.mobile?.legendZh ?? cur.legendZh)}</text>
          </g>
        {:else}
          <g data-tensor={R.id} data-tensor-state={phase === 0 ? `BF16 ${original} · training store` : phase === 1 ? `BF16 ${original} · handoff` : `FP8 ${R.code} · next rollout`} data-tensor-history={phase === 0 ? `BF16 ${original}` : phase === 1 ? `BF16 ${original} → BF16 handoff ${original}` : `BF16 ${original} → BF16 handoff ${original} → FP8 ${R.code}`}>
            <rect x="110" y="80" width="500" height="215" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="360" y="105" text-anchor="middle" class="small strong">{t('ONE WEIGHT RECORD · W[1]', '同一条权重记录 · W[1]')}</text>
            <text x="140" y="145" class="result" fill="var(--gen)">{t('training store', '训练存储')}</text>
            <text x="580" y="145" text-anchor="end" class="result" fill="var(--gen)">BF16 {original}</text>
            <text x="140" y="190" class="result" fill="var(--gen)">{t('BF16 handoff', 'BF16 交接')}</text>
            <text x="580" y="190" text-anchor="end" class="result" fill="var(--gen)">{phase >= 1 ? original : '?'}</text>
            <text x="140" y="235" class="result" fill="var(--accent)">{t('next rollout', '下次 rollout')}</text>
            <text x="580" y="235" text-anchor="end" class="result" fill="var(--accent)">{phase >= 2 ? `FP8 ${R.code}` : '?'}</text>
            <text x="360" y="270" text-anchor="middle" class="small" opacity={phase >= 2 ? 1 : 0}>{t('scale = 1/56 · quantized for rollout', 'scale = 1/56 · 为 rollout 量化')}</text>
            <line x1="360" y1="153" x2="360" y2="174" stroke="var(--line)" stroke-width="2" marker-end="url(#fp8-arrow)" opacity={phase >= 1 ? 1 : 0} />
            <line x1="360" y1="198" x2="360" y2="219" stroke="var(--line)" stroke-width="2" marker-end="url(#fp8-arrow)" opacity={phase >= 2 ? 1 : 0} />
          </g>
          <g opacity={phase >= 3 ? 1 : 0}>
            {#each cur.formulas as line, i}
              <text x="360" y={320 + i * 29} text-anchor="middle" class={i === 0 ? 'result' : 'small'}>{t(line.en, line.zh)}</text>
            {/each}
            <text x="360" y={H - 55} text-anchor="middle" class="small">{t(cur.legend, cur.legendZh)}</text>
          </g>
        {/if}
      {:else if phone}
        {#each cur.nodes as node, i}
          {@const y = start + i * 96}
          <g opacity={phase >= i ? 1 : 0}>
            <rect x="25" y={y} width="250" height="80" rx="11" fill={fill(node.tone)} stroke={stroke(node.tone)} />
            <text x="150" y={y + 20} text-anchor="middle" class="small strong">{t(node.title, node.titleZh)}</text>
            <text x="150" y={y + 43} text-anchor="middle" class={node.compact ? 'small' : 'result'}>{t(node.result, node.resultZh)}</text>
            <text x="150" y={y + 64} text-anchor="middle" class="small">{t(node.body, node.bodyZh)}</text>
            {#if node.bar !== undefined}
              <rect x="35" y={y + 72} width="230" height="5" rx="2" fill="var(--bg)" />
              <rect x="35" y={y + 72} width={230 * node.bar} height="5" rx="2" fill={stroke(node.tone)} />
            {/if}
            {#if cur.flow && i < cur.nodes.length - 1}
              <line x1="150" y1={y + 80} x2="150" y2={y + 92} stroke="var(--line)" stroke-width="2.5" marker-end="url(#fp8-arrow)" opacity={phase > i ? 1 : 0} />
            {/if}
          </g>
        {/each}
        <g opacity={phase >= PHASE_COUNTS[step] - 1 ? 1 : 0}>
          {#if cur.costs}
            <rect x="25" y={costY} width="250" height="102" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="150" y={costY + 17} text-anchor="middle" class="small strong">{t('CONVERSION COSTS', '转换成本')}</text>
            <text x="150" y={costY + 35} text-anchor="middle" class="small">{t('quantize BF16 inputs → FP8', 'BF16 输入还要量化成 FP8')}</text>
            <text x="150" y={costY + 53} text-anchor="middle" class="small">{t('extra transposed FP8 output', '额外的转置 FP8 输出')}</text>
            <text x="150" y={costY + 71} text-anchor="middle" class="small">{t('rows become columns', '行变成列')}</text>
            <text x="150" y={costY + 89} text-anchor="middle" class="small">{t('precise activation copies · for backward', '高精度激活副本 · 反向时还要用')}</text>
          {/if}
          {#each formulas as line, i}
            <text x="150" y={start + cur.nodes.length * 96 + 15 + costH + i * 27} text-anchor="middle" class={i === 0 ? 'result' : 'small'}>{t(line.en, line.zh)}</text>
          {/each}
          <text x="150" y={legendY} text-anchor="middle" class={step === 1 && $lang === 'en' ? 'small tight-legend' : 'small'}>{t(cur.mobile?.legend ?? cur.legend, cur.mobile?.legendZh ?? cur.legendZh)}</text>
        </g>
      {:else if cur.measure}
        {#each [0, 2] as group}
          {@const x = group === 0 ? 35 : 375}
          <g opacity={phase >= group ? 1 : 0}>
            <rect x={x} y="90" width="310" height="240" rx="13" fill="var(--bg)" stroke="var(--line)" />
            <text x={x + 155} y="122" text-anchor="middle" class="section">{group === 0 ? t('TOTAL TIME', '总时间') : t('PEAK MEMORY', '峰值显存')}</text>
            {#each [0, 1] as offset}
              {@const node = cur.nodes[group + offset]}
              {@const y = 151 + offset * 82}
              <g opacity={phase >= group + offset ? 1 : 0}>
                <text x={x + 20} y={y} class="small strong">{t(node.title, node.titleZh)}</text>
                <rect x={x + 20} y={y + 12} width="270" height="27" rx="5" fill="var(--bg)" stroke="var(--line)" />
                <rect x={x + 20} y={y + 12} width={270 * (node.bar ?? 1)} height="27" rx="5" fill={fill(node.tone)} stroke={stroke(node.tone)} />
                <text x={x + 155} y={y + 32} text-anchor="middle" class="result">{t(node.result, node.resultZh)}</text>
              </g>
            {/each}
            {#if cur.costs}
              <g opacity={phase >= PHASE_COUNTS[step] - 1 ? 1 : 0}>
                {#if group === 0}
                  <rect x={x + 20} y="285" width="270" height="36" rx="7" fill="var(--bg)" stroke="var(--line)" />
                  <text x={x + 155} y="301" text-anchor="middle" class="cost strong">{t('QUANTIZE INPUTS', '量化输入')}</text>
                  <text x={x + 155} y="317" text-anchor="middle" class="cost">{t('BF16 → FP8 · extra forward work', 'BF16 → FP8 · 前向增加转换工作')}</text>
                {:else}
                  <rect x={x + 20} y="285" width="130" height="36" rx="7" fill="var(--bg)" stroke="var(--line)" />
                  <text x={x + 85} y="301" text-anchor="middle" class="cost strong">{t('TRANSPOSED FP8', '转置 FP8')}</text>
                  <text x={x + 85} y="317" text-anchor="middle" class="cost">{t('extra output · rows → columns', '额外输出 · 行变成列')}</text>
                  <rect x={x + 160} y="285" width="130" height="36" rx="7" fill="var(--bg)" stroke="var(--line)" />
                  <text x={x + 225} y="301" text-anchor="middle" class="cost strong">{t('PRECISE ACTIVATIONS', '高精度激活值')}</text>
                  <text x={x + 225} y="317" text-anchor="middle" class="cost">{t('copies for backward', '反向时还保留副本')}</text>
                {/if}
              </g>
            {/if}
          </g>
        {/each}
        <g opacity={phase >= PHASE_COUNTS[step] - 1 ? 1 : 0}>
          {#each cur.formulas as line, i}
            <text x="360" y={(cur.costs ? 350 : 320) + i * (cur.costs ? 23 : 29)} text-anchor="middle" class={i === 0 ? 'result' : 'small'}>{t(line.en, line.zh)}</text>
          {/each}
          <text x="360" y={H - 55} text-anchor="middle" class="small">{t(cur.legend, cur.legendZh)}</text>
        </g>
      {:else}
        {#each cur.nodes as node, i}
          {@const w = nodeW(cur.nodes.length)}
          {@const x = nodeX(i, cur.nodes.length)}
          <g opacity={phase >= i ? 1 : 0}>
            <rect x={x} y="105" width={w} height="160" rx="12" fill={fill(node.tone)} stroke={stroke(node.tone)} stroke-dasharray={node.tone === 'plain' ? '5 4' : '0'} />
            <text x={x + w / 2} y="137" text-anchor="middle" class="small strong">{t(node.title, node.titleZh)}</text>
            <text x={x + w / 2} y="180" text-anchor="middle" class={node.compact ? 'small' : 'result'}>{t(node.result, node.resultZh)}</text>
            <text x={x + w / 2} y={node.bar === undefined ? 222 : 211} text-anchor="middle" class="small">{t(node.body, node.bodyZh)}</text>
            {#if node.bar !== undefined}
              <rect x={x + 10} y="237" width={w - 20} height="10" rx="3" fill="var(--bg)" />
              <rect x={x + 10} y="237" width={(w - 20) * node.bar} height="10" rx="3" fill={stroke(node.tone)} />
            {/if}
            {#if cur.flow && i < cur.nodes.length - 1}
              <line x1={x + w} y1="185" x2={nodeX(i + 1, cur.nodes.length)} y2="185" stroke="var(--line)" stroke-width="2.5" marker-end="url(#fp8-arrow)" opacity={phase > i ? 1 : 0} />
            {/if}
          </g>
        {/each}
        <g opacity={phase >= PHASE_COUNTS[step] - 1 ? 1 : 0}>
          {#each cur.formulas as line, i}
            <text x="360" y={320 + i * 29} text-anchor="middle" class={i === 0 ? 'result' : 'small'}>{t(line.en, line.zh)}</text>
          {/each}
          <text x="360" y={H - 55} text-anchor="middle" class="small">{t(cur.legend, cur.legendZh)}</text>
        </g>
      {/if}
      {#if step === 5}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t('Qwen2.5-1.5B · 8k · TP 1 · CP 1 · non-RL', 'Qwen2.5-1.5B · 8k · TP 1 · CP 1 · 非 RL') : t('InfiR2 Qwen2.5-1.5B non-RL · 8k context · TP 1 · CP 1', 'InfiR2 Qwen2.5-1.5B 非 RL · 8k 上下文 · TP 1 · CP 1')}</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(cur.mobile?.foot ?? cur.foot, cur.mobile?.footZh ?? cur.footZh) : t(cur.foot, cur.footZh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label { font-size: 13px; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .section { font-family: var(--mono); font-size: 15px; font-weight: 700; fill: var(--fg); }
  .cost { font-size: 11px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  .tight-legend { letter-spacing: -0.2px; }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .section { font-size: 13px; }
    .result { font-size: 12px; }
  }
</style>
