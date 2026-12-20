<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    CROSS_SOURCE_TOKENS, CROSS_DECODER_PREFIX, CROSS_QUERY, CROSS_KEYS, CROSS_VALUES,
    CROSS_DK, CROSS_SCORES, CROSS_SOFTMAX, CROSS_CONTRIBUTIONS, CROSS_OUTPUT, CROSS_FORMAT,
  } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  type Action = { en: string; zh: string; phoneEn: string; phoneZh: string };
  const gapActions: Action[] = [
    {
      en: 'The encoder produced three states: I, like and cats.',
      zh: 'encoder 算出了 3 个状态：I、like、cats。',
      phoneEn: 'encoder: 3 states · I / like / cats',
      phoneZh: 'encoder：3 格 · I / like / cats',
    },
    {
      en: 'Decoder self-attention has K/V for <start> and 我 only. Shared source positions = 0.',
      zh: 'decoder 的 self-attention 只有 <start>、我 的 K/V，共有 source 位置为 0。',
      phoneEn: 'self K/V: <start>, 我 · shared encoder positions = 0',
      phoneZh: 'self K/V：<start>、我 · 共有 encoder 位置 = 0',
    },
    {
      en: 'A second attention reader reads all three encoder states.',
      zh: '另一个 attention 读取器读取全部 3 个 encoder 状态。',
      phoneEn: 'second reader: reads all 3 encoder states',
      phoneZh: '第二个读取器：读取全部 3 个 encoder 状态',
    },
    {
      en: 'Next: which side supplies the query, and which side supplies the keys and values?',
      zh: '下一步：query 由哪一边提供，key、value 又由哪一边提供？',
      phoneEn: 'Next: who supplies query, keys and values?',
      phoneZh: '下一步：query、key、value 各从哪里来？',
    },
  ];
  const originActions: Action[] = [
    {
      en: 'The current decoder state produces one query: Q = [√2, 0].',
      zh: '当前 decoder 状态产生一个 query：Q = [√2, 0]。',
      phoneEn: 'decoder state → Q [√2, 0]',
      phoneZh: 'decoder 状态 → Q [√2, 0]',
    },
    {
      en: 'Encoder state E0 supplies K0 = [-1, 0] and V0 = [0, 2].',
      zh: 'encoder 状态 E0 提供 K0 = [-1, 0] 和 V0 = [0, 2]。',
      phoneEn: 'E0 → K0 [-1, 0], V0 [0, 2]',
      phoneZh: 'E0 → K0 [-1, 0]，V0 [0, 2]',
    },
    {
      en: 'Encoder state E1 supplies K1 = [1, 0] and V1 = [2, 0].',
      zh: 'encoder 状态 E1 提供 K1 = [1, 0] 和 V1 = [2, 0]。',
      phoneEn: 'E1 → K1 [1, 0], V1 [2, 0]',
      phoneZh: 'E1 → K1 [1, 0]，V1 [2, 0]',
    },
    {
      en: 'Encoder state E2 supplies K2 = [0, 1] and V2 = [-2, 0].',
      zh: 'encoder 状态 E2 提供 K2 = [0, 1] 和 V2 = [-2, 0]。',
      phoneEn: 'E2 → K2 [0, 1], V2 [-2, 0]',
      phoneZh: 'E2 → K2 [0, 1]，V2 [-2, 0]',
    },
    {
      en: 'Next: how do one query and three keys become three weights?',
      zh: '下一步：一个 query 和三个 key 怎样变成三个权重？',
      phoneEn: 'Next: one Q + three K → three weights?',
      phoneZh: '下一步：一个 Q、三个 K 怎样得到三个权重？',
    },
  ];
  const scoreActions: Action[] = [
    {
      en: 'Each key has two numbers, so d_k = 2 and the divisor is √2.',
      zh: '每个 key 有 2 个数，所以 d_k = 2，除数是 √2。',
      phoneEn: 'key length d_k = 2 · divisor √2',
      phoneZh: 'key 长度 d_k = 2 · 除数 √2',
    },
    {
      en: 'Q · K0 = -√2. Divide by √2 to get score0 = -1.',
      zh: 'Q·K0 = -√2，再除以 √2，得到 score0 = -1。',
      phoneEn: 'Q·K0 = -√2 · score0 = -1',
      phoneZh: 'Q·K0 = -√2 · score0 = -1',
    },
    {
      en: 'Q · K1 = √2. Divide by √2 to get score1 = 1.',
      zh: 'Q·K1 = √2，再除以 √2，得到 score1 = 1。',
      phoneEn: 'Q·K1 = √2 · score1 = 1',
      phoneZh: 'Q·K1 = √2 · score1 = 1',
    },
    {
      en: 'Q · K2 = 0. Divide by √2 to get score2 = 0.',
      zh: 'Q·K2 = 0，再除以 √2，得到 score2 = 0。',
      phoneEn: 'Q·K2 = 0 · score2 = 0',
      phoneZh: 'Q·K2 = 0 · score2 = 0',
    },
    {
      en: 'Softmax turns each score s into e^s, adds them, then divides by the total.',
      zh: 'softmax 把每个分数 s 变成 e^s，相加后各自除以总和。',
      phoneEn: 'softmax: s → e^s · add · divide by total',
      phoneZh: 'softmax：s → e^s · 相加 · 除以总和',
    },
    {
      en: 'The first weight is 0.3679 ÷ 4.0862 = 0.0900.',
      zh: '第一个权重是 0.3679 ÷ 4.0862 = 0.0900。',
      phoneEn: 'w0 = 0.3679 ÷ 4.0862 = 0.0900',
      phoneZh: 'w0 = 0.3679 ÷ 4.0862 = 0.0900',
    },
    {
      en: 'The second weight is 2.7183 ÷ 4.0862 = 0.6652.',
      zh: '第二个权重是 2.7183 ÷ 4.0862 = 0.6652。',
      phoneEn: 'w1 = 2.7183 ÷ 4.0862 = 0.6652',
      phoneZh: 'w1 = 2.7183 ÷ 4.0862 = 0.6652',
    },
    {
      en: 'The third weight is 1.0000 ÷ 4.0862 = 0.2447.',
      zh: '第三个权重是 1.0000 ÷ 4.0862 = 0.2447。',
      phoneEn: 'w2 = 1.0000 ÷ 4.0862 = 0.2447',
      phoneZh: 'w2 = 1.0000 ÷ 4.0862 = 0.2447',
    },
    {
      en: 'Next: how do these three weights mix V0, V1 and V2?',
      zh: '下一步：这三个权重怎样混合 V0、V1、V2？',
      phoneEn: 'Next: three weights × three values?',
      phoneZh: '下一步：三个权重怎样混合三份 value？',
    },
  ];
  const valueActions: Action[] = [
    {
      en: 'Each source keeps its softmax weight from Step 3 and its V from Step 2.',
      zh: '每个 source 保留第 3 步的 softmax 权重和第 2 步的 V。',
      phoneEn: 'source j: weight wj + value Vj',
      phoneZh: 'source j：权重 wj + value Vj',
    },
    {
      en: 'I contributes 0.09003057 × [0, 2] ≈ [0, 0.1801].',
      zh: 'I 的贡献是 0.09003057 × [0, 2] ≈ [0, 0.1801]。',
      phoneEn: 'C0 ≈ [0, 0.1801]',
      phoneZh: 'C0 ≈ [0, 0.1801]',
    },
    {
      en: 'like contributes 0.66524096 × [2, 0] ≈ [1.3305, 0].',
      zh: 'like 的贡献是 0.66524096 × [2, 0] ≈ [1.3305, 0]。',
      phoneEn: 'C1 ≈ [1.3305, 0]',
      phoneZh: 'C1 ≈ [1.3305, 0]',
    },
    {
      en: 'cats contributes 0.24472847 × [-2, 0] ≈ [-0.4895, 0].',
      zh: 'cats 的贡献是 0.24472847 × [-2, 0] ≈ [-0.4895, 0]。',
      phoneEn: 'C2 ≈ [-0.4895, 0]',
      phoneZh: 'C2 ≈ [-0.4895, 0]',
    },
    {
      en: 'Add matching entries. The result is one output vector for the decoder.',
      zh: '相同位置的数相加，得到交给 decoder 的一个输出向量。',
      phoneEn: 'add entries → one decoder output',
      phoneZh: '逐项相加 → 一个 decoder 输出',
    },
    {
      en: 'Next: a new query arrives. Must the encoder produce K and V again?',
      zh: '下一步：新的 query 到来，encoder 要重新产生 K、V 吗？',
      phoneEn: 'Next: new Q → compute encoder K/V again?',
      phoneZh: '下一步：新 Q 要重算 encoder K/V 吗？',
    },
  ];
  const steps = [
    {
      caption: 'Self-attention reads two decoder positions. A second attention reader must read three encoder states.',
      captionZh: 'self-attention 读取 decoder 的 2 格。另一个 attention 读取器要读 encoder 的 3 格。',
      title: 'CONSTRUCTED TRANSLATION · POSITION LABELS, NOT MODEL OUTPUT',
      titleZh: '构造翻译例 · 词语只作位置标签，不是模型输出',
      phoneTitle: 'CONSTRUCTED · NOT MODEL OUTPUT', phoneTitleZh: '构造例 · 非模型输出',
      actions: gapActions, desktopH: 560, phoneH: 280,
    },
    {
      caption: 'Cross-attention takes Q from the decoder. It takes K and V from the encoder.',
      captionZh: 'cross-attention 的 Q 来自 decoder。K、V 来自 encoder。',
      title: 'CROSS-ATTENTION · THE READER FOR ANOTHER SEQUENCE',
      titleZh: 'CROSS-ATTENTION · 读取另一条序列的 attention',
      phoneTitle: 'CONSTRUCTED · 1 HEAD', phoneTitleZh: '构造单头例',
      actions: originActions, desktopH: 560, phoneH: 270,
    },
    {
      caption: 'Dot each key with Q, then divide by √2. Softmax turns the three scores into weights that sum to 1.',
      captionZh: '每个 key 与 Q 做点积，再除以 √2。softmax 把 3 个分数变成总和为 1 的权重。',
      title: 'SCALED SCORES → SOFTMAX WEIGHTS · ONE QUERY, THREE KEYS',
      titleZh: '缩放分数 → SOFTMAX 权重 · 一个 Q、三个 K',
      phoneTitle: 'CONSTRUCTED · 1 HEAD', phoneTitleZh: '构造单头例',
      actions: scoreActions, desktopH: 560, phoneH: 282,
    },
    {
      caption: 'Multiply each V by its softmax weight. Add the three results to give the decoder one output vector.',
      captionZh: '每份 V 乘自己的 softmax 权重。三份结果相加，得到 decoder 的一个输出向量。',
      title: 'WEIGHTS × VALUES → ONE DECODER OUTPUT · CONSTRUCTED, ONE HEAD',
      titleZh: '权重 × VALUE → 一个 DECODER 输出 · 构造单头例',
      phoneTitle: 'CONSTRUCTED · 1 HEAD', phoneTitleZh: '构造单头例',
      actions: valueActions, desktopH: 560, phoneH: 282,
    },
  ];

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

  const PHASE_MS = 1500, REST_MS = 6000;
  const cur = $derived(steps[step]);
  const FINAL_PHASE = $derived(cur.actions.length - 1);
  const caption = $derived(cur.caption);
  const captionZh = $derived(cur.captionZh);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = cur.actions.length;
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

  const current = $derived(cur.actions[Math.min(phase, FINAL_PHASE)]);
  const actionText = $derived(phone ? t(current.phoneEn, current.phoneZh) : t(current.en, current.zh));
  const crossState = $derived(phase < 2 ? 'waiting' : phase === 2 ? 'current' : 'complete');
  const fmt = (value: number) => value === Math.SQRT2 ? '√2' : Number.isInteger(value) ? String(value) : CROSS_FORMAT(value);
  const vec = (values: number[]) => `[${values.map(fmt).join(', ')}]`;
  const term = (a: number, b: number) => `${fmt(a)}×${b < 0 ? `(${fmt(b)})` : fmt(b)}`;
  const scoreFormula = (i: number) => `score${i}=(${term(CROSS_QUERY[0], CROSS_KEYS[i][0])}+${term(CROSS_QUERY[1], CROSS_KEYS[i][1])})÷√${CROSS_DK}=${fmt(CROSS_SCORES[i])}`;
  const weightFormula = (i: number) => `w${i}=${CROSS_FORMAT(CROSS_SOFTMAX.numerator[i])}÷${CROSS_FORMAT(CROSS_SOFTMAX.denominator)}=${CROSS_FORMAT(CROSS_SOFTMAX.weights[i])}`;
  const expFormula = (i: number) => `e^${fmt(CROSS_SCORES[i])}=${CROSS_FORMAT(CROSS_SOFTMAX.numerator[i])}`;
  const scoreCurrent = (i: number) => phase === i + 1 || phase === i + 5;
  const scoreState = (i: number) => scoreCurrent(i) ? 'current' : phase < i + 1 ? 'waiting' : 'complete';
  const roundedWeightSum = CROSS_FORMAT(CROSS_SOFTMAX.weights.reduce((sum, weight) => sum + Number(CROSS_FORMAT(weight)), 0));
  const weight8 = (i: number) => CROSS_SOFTMAX.weights[i].toFixed(8);
  const contributionFormula = (i: number) => `C${i}=${weight8(i)}×${vec(CROSS_VALUES[i]).replace(', ', ',')}≈${vec(CROSS_CONTRIBUTIONS[i]).replace(', ', ',')}`;
  const valueCurrent = (i: number) => (phase === 0 && i === 0) || phase === i + 1;
  const valueState = (i: number) => valueCurrent(i) ? 'current' : phase < i + 1 ? 'waiting' : 'complete';
  const outputFormula = (column: number) => `out[${column}]=${CROSS_CONTRIBUTIONS.map((value) => value[column] === 0 ? '0' : value[column] < 0 ? `(${fmt(value[column])})` : fmt(value[column])).join('+')}=${CROSS_FORMAT(CROSS_OUTPUT[column])}`;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={FINAL_PHASE}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? captionZh : caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 35 : 650} y={12} />{/if}
      <text x={phone ? 190 : W / 2} y={phone ? 20 : 30} text-anchor="middle" class="boxtitle">{phone ? t(cur.phoneTitle, cur.phoneTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if phone && step === 1}<text x="190" y="36" text-anchor="middle" class="boxtitle">CROSS-ATTENTION</text>{/if}
      {#if phone && step === 2}<text x="190" y="36" text-anchor="middle" class="boxtitle">SCORES → WEIGHTS</text>{/if}
      {#if phone && step === 3}<text x="190" y="36" text-anchor="middle" class="boxtitle">{t('MULTIPLY, THEN ADD', '先乘权重，再相加')}</text>{/if}
      <defs><marker id="arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 Z" fill="var(--line)" /></marker></defs>

      {#if step === 0}
      {#if !phone}
        <g data-record="encoder-summary" data-mech="encoder-summary" data-state={phase === 0 ? 'current' : 'complete'} data-values="encoderStates=3;tokens=I,like,cats" class:current-field={phase === 0}>
          <rect x="25" y="55" width="220" height="34" rx="8" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="135" y="77" text-anchor="middle" class="slab strong small">{t('ENCODER · reads source · 3 states', 'ENCODER · 读取 source · 3 格')}</text>
        </g>
        <rect x="25" y="100" width="220" height="270" rx="12" fill="none" stroke="var(--line)" />
        {#each CROSS_SOURCE_TOKENS as token, i}
          <g data-record={`encoder-${token}`} data-mech="encoder-token" data-state="complete" data-values={`sourceIndex=${i};token=${token};presentInDecoderSelfKV=false`}>
            <rect x="45" y={120 + i * 78} width="180" height="58" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="60" y={145 + i * 78} class="slab strong small">{token}</text>
            <text x="60" y={164 + i * 78} class="mono muted">E{i} · {t('encoder output', 'encoder 输出')}</text>
          </g>
        {/each}

        <g data-record="decoder-self-summary" data-mech="decoder-self-summary" data-state={phase === 1 ? 'current' : 'complete'} data-values="decoderSelfKV=2;encoderPositionsShared=0" class:current-field={phase === 1}>
          <rect x="475" y="55" width="220" height="34" rx="8" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="585" y="77" text-anchor="middle" class="slab strong small">{t('DECODER · writes target · SELF K/V', 'DECODER · 写出目标 · SELF K/V')}</text>
        </g>
        <rect x="475" y="100" width="220" height="270" rx="12" fill="none" stroke="var(--line)" />
        {#each CROSS_DECODER_PREFIX as token, i}
          <g data-record={`decoder-self-${i}`} data-mech="decoder-self-kv" data-state="complete" data-values={`decoderIndex=${i};token=${token};selfKV=true;encoderKV=false`}>
            <rect x="495" y={145 + i * 100} width="180" height="70" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="510" y={174 + i * 100} class="slab strong small">{token}</text>
            <text x="510" y={195 + i * 100} class="mono muted">K{i}, V{i} · {t('decoder only', '只来自 decoder')}</text>
          </g>
        {/each}

        <g data-record="self-encoder-overlap" data-mech="overlap" data-state="complete" data-values="sharedEncoderPositions=0;decoderSelfKV=2;encoderStates=3">
          <text x="360" y="130" text-anchor="middle" class="slab strong small">0</text>
          <text x="360" y="149" text-anchor="middle" class="tag">{t('shared positions', '共有位置')}</text>
          <path d="M 250 165 L 470 165" stroke="var(--line)" stroke-dasharray="5 4" />
        </g>
        <g data-record="cross-read-path" data-mech="cross-read-path" data-state={crossState} data-values={`secondReader=true;encoderStatesRead=${phase >= 2 ? 3 : 0}`} class:current-field={phase === 2}>
          {#if phase >= 2}
            <rect x="275" y="205" width="170" height="86" rx="10" fill="var(--bg)" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
            <text x="360" y="230" text-anchor="middle" class="slab strong small">{t('second attention reader', '第二个 attention 读取器')}</text>
            <text x="360" y="251" text-anchor="middle" class="tag">{t('second attention reader', '第二个 attention 读取器')}</text>
            <text x="360" y="273" text-anchor="middle" class="mono">{t('reads 3 / 3 encoder states', '读取 3 / 3 个 encoder 状态')}</text>
            <path d="M 245 250 L 270 250 M 450 250 L 475 250" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} marker-end="url(#arrow)" />
          {:else}
            <text x="360" y="235" text-anchor="middle" class="tag">{t('no encoder read yet', '还没有读取 encoder')}</text>
          {/if}
        </g>

        <g data-record="gap-final-map" data-mech="final-map" data-state={phase === FINAL_PHASE ? 'complete' : 'waiting'} data-values="encoderStates=3;decoderSelfKV=2;crossReads=3;next=decoder-query">
          {#if phase === FINAL_PHASE}
            <text x="360" y="335" text-anchor="middle" class="legend">{t('self reads: decoder 2 · second reader: encoder 3 states', 'self 读取：decoder 2 格 · 第二个读取器：encoder 3 格')}</text>
            <text x="360" y="360" text-anchor="middle" class="slab strong small">{t('Next: who supplies query, keys and values?', '下一步：query、key、value 各从哪里来？')}</text>
          {/if}
        </g>
        <text x="360" y="505" text-anchor="middle" class="legend">{actionText}</text>
        <text x="360" y="540" text-anchor="middle" class="footnote">{t('Ch. 2 defined Q, K and V. This example uses one head and no real tokenizer.', '第 1 本 Ch. 2 已定义 Q、K、V。本例只用单头，没有运行真实 tokenizer。')}</text>
      {:else}
        <g data-record="encoder-summary" data-mech="encoder-summary" data-state={phase === 0 ? 'current' : 'complete'} data-values="encoderStates=3;tokens=I,like,cats" class:current-field={phase === 0}>
          <rect x="15" y="32" width="270" height="26" rx="7" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="150" y="50" text-anchor="middle" class="slab strong small">{t('ENCODER · reads source · 3', 'ENCODER · 读 source · 3 格')}</text>
        </g>
        {#each CROSS_SOURCE_TOKENS as token, i}
          <g data-record={`encoder-${token}`} data-mech="encoder-token" data-state="complete" data-values={`sourceIndex=${i};token=${token};presentInDecoderSelfKV=false`}>
            <rect x={22 + i * 88} y="67" width="80" height="39" rx="7" fill="var(--bg)" stroke="var(--line)" />
            <text x={62 + i * 88} y="85" text-anchor="middle" class="slab strong small">{token}</text>
            <text x={62 + i * 88} y="100" text-anchor="middle" class="mono muted">E{i}</text>
          </g>
        {/each}
        <g data-record="decoder-self-summary" data-mech="decoder-self-summary" data-state={phase === 1 ? 'current' : 'complete'} data-values="decoderSelfKV=2;encoderPositionsShared=0" class:current-field={phase === 1}>
          <rect x="15" y="116" width="270" height="25" rx="7" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="150" y="134" text-anchor="middle" class="slab strong small">{t('DECODER · writes target · 2 K/V', 'DECODER · 写目标 · 2 对 K/V')}</text>
        </g>
        {#each CROSS_DECODER_PREFIX as token, i}
          <g data-record={`decoder-self-${i}`} data-mech="decoder-self-kv" data-state="complete" data-values={`decoderIndex=${i};token=${token};selfKV=true;encoderKV=false`}>
            <rect x={35 + i * 120} y="150" width="110" height="38" rx="7" fill="var(--bg)" stroke="var(--line)" />
            <text x={90 + i * 120} y="167" text-anchor="middle" class="slab strong small">{token}</text>
            <text x={90 + i * 120} y="182" text-anchor="middle" class="mono muted">{t('K,V = key + value', 'K,V = key + value')}</text>
          </g>
        {/each}
        <g data-record="self-encoder-overlap" data-mech="overlap" data-state="complete" data-values="sharedEncoderPositions=0;decoderSelfKV=2;encoderStates=3">
          <text x="150" y="204" text-anchor="middle" class="tag">{t('shared encoder positions = 0', '共有 encoder 位置 = 0')}</text>
        </g>
        <g data-record="cross-read-path" data-mech="cross-read-path" data-state={crossState} data-values={`secondReader=true;encoderStatesRead=${phase >= 2 ? 3 : 0}`} class:current-field={phase === 2}>
          {#if phase >= 2}
            <rect x="35" y="214" width="230" height="40" rx="8" fill="var(--bg)" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
            <text x="150" y="231" text-anchor="middle" class="slab strong small">{t('second reader · 3 / 3', '第二个读取器 · 3 / 3')}</text>
            <text x="150" y="247" text-anchor="middle" class="tag">{t('second reader · encoder states', '第二个读取器 · encoder 状态')}</text>
          {:else}
            <text x="150" y="237" text-anchor="middle" class="tag">{t('no encoder read yet', '还没有读取 encoder')}</text>
          {/if}
        </g>
        <g data-record="gap-final-map" data-mech="final-map" data-state={phase === FINAL_PHASE ? 'complete' : 'waiting'} data-values="encoderStates=3;decoderSelfKV=2;crossReads=3;next=decoder-query">
          {#if phase === FINAL_PHASE}
            <text x="150" y="272" text-anchor="middle" class="slab strong small">{t('Next: query, keys and values — from where?', '下一步：query、key、value 从哪里来？')}</text>
          {:else}
            <text x="150" y="272" text-anchor="middle" class="tag">{actionText}</text>
          {/if}
        </g>
      {/if}
      {:else if step === 1}
        {#if !phone}
          <rect x="280" y="45" width="10" height="10" fill="var(--accent)" />
          <text x="298" y="55" class="tag">{t('blue = current source', '蓝色 = 当前来源')}</text>
          <text x="140" y="72" text-anchor="middle" class="slab strong small">{t('DECODER · current target state', 'DECODER · 当前目标状态')}</text>
          <text x="500" y="72" text-anchor="middle" class="slab strong small">{t('ENCODER · three source states', 'ENCODER · 三个 source 状态')}</text>
          <rect x="40" y="100" width="200" height="330" rx="12" fill="none" stroke="var(--line)" />
          <g data-record="origin-query" data-mech="origin-query" data-state={phase === 0 ? 'current' : 'complete'} data-values={`source=decoder;q=${vec(CROSS_QUERY)}`} class:current-field={phase === 0}>
            <text x="140" y="135" text-anchor="middle" class="tag">{t('current decoder state', '当前 decoder 状态')}</text>
            <path d="M 140 155 L 140 205" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} marker-end="url(#arrow)" />
            <rect x="60" y="215" width="160" height="90" rx="10" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
            <text x="140" y="250" text-anchor="middle" class="slab strong small">Q · {t('query', 'query')}</text>
            <text x="140" y="280" text-anchor="middle" class="mono">{vec(CROSS_QUERY)}</text>
            <text x="140" y="345" text-anchor="middle" class="tag">{t('one query', '一个 query')}</text>
          </g>
          {#each CROSS_SOURCE_TOKENS as token, i}
            <g data-record={`encoder-kv-${i}`} data-mech="encoder-kv" data-state={phase < i + 1 ? 'waiting' : phase === i + 1 ? 'current' : 'complete'} data-values={`source=E${i};k=${phase >= i + 1 ? vec(CROSS_KEYS[i]) : 'pending'};v=${phase >= i + 1 ? vec(CROSS_VALUES[i]) : 'pending'}`} class:current-field={phase === i + 1}>
              <rect x="300" y={100 + i * 120} width="400" height="90" rx="10" fill="var(--bg)" stroke={phase === i + 1 ? 'var(--accent)' : 'var(--line)'} />
              <text x="325" y={133 + i * 120} class="slab strong small">E{i} · {token}</text>
              <text x="325" y={163 + i * 120} class="tag">{t('encoder state supplies', 'encoder 状态提供')}</text>
              {#if phase >= i + 1}
                <text x="500" y={140 + i * 120} class="mono">K{i} {vec(CROSS_KEYS[i])}</text>
                <text x="500" y={169 + i * 120} class="mono">V{i} {vec(CROSS_VALUES[i])}</text>
              {:else}
                <text x="500" y={154 + i * 120} class="tag">K{i}, V{i} · {t('waiting', '等待')}</text>
              {/if}
            </g>
          {/each}
          <text x="360" y="475" text-anchor="middle" class="legend">{actionText}</text>
          <g data-record="origin-final" data-mech="origin-final" data-state={phase === FINAL_PHASE ? 'complete' : 'waiting'} data-values="q=decoder;kv=encoder;next=score-weights">
            {#if phase === FINAL_PHASE}
              <text x="360" y="510" text-anchor="middle" class="slab strong small">{t('Q: decoder · K and V: encoder', 'Q：decoder · K、V：encoder')}</text>
            {/if}
          </g>
          <text x="360" y="550" text-anchor="middle" class="footnote">{t('Constructed one-head vectors. Projection training and multiple heads are not covered.', '构造的单头向量。不展开投影训练和多头。')}</text>
        {:else}
          <g data-record="origin-query" data-mech="origin-query" data-state={phase === 0 ? 'current' : 'complete'} data-values={`source=decoder;q=${vec(CROSS_QUERY)}`} class:current-field={phase === 0}>
            <rect x="15" y="40" width="270" height="36" rx="8" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
            <text x="150" y="53" text-anchor="middle" class="tag">{t('decoder state → one query', 'decoder 状态 → 一个 query')}</text>
            <text x="150" y="69" text-anchor="middle" class="mono">Q {vec(CROSS_QUERY)}</text>
          </g>
          <text x="15" y="88" class="tag"><tspan fill="var(--accent)">■</tspan> {t('blue = current source', '蓝色 = 当前来源')}</text>
          {#each CROSS_SOURCE_TOKENS as token, i}
            <g data-record={`encoder-kv-${i}`} data-mech="encoder-kv" data-state={phase < i + 1 ? 'waiting' : phase === i + 1 ? 'current' : 'complete'} data-values={`source=E${i};k=${phase >= i + 1 ? vec(CROSS_KEYS[i]) : 'pending'};v=${phase >= i + 1 ? vec(CROSS_VALUES[i]) : 'pending'}`} class:current-field={phase === i + 1}>
              <rect x="15" y={94 + i * 47} width="270" height="36" rx="8" fill="var(--bg)" stroke={phase === i + 1 ? 'var(--accent)' : 'var(--line)'} />
              <text x="28" y={110 + i * 47} class="slab strong small">E{i} · {token}</text>
              {#if phase >= i + 1}
                <text x="150" y={125 + i * 47} text-anchor="middle" class="mono">K{i} {vec(CROSS_KEYS[i])} · V{i} {vec(CROSS_VALUES[i])}</text>
              {:else}
                <text x="150" y={125 + i * 47} text-anchor="middle" class="tag">K{i}, V{i} · {t('waiting', '等待')}</text>
              {/if}
            </g>
          {/each}
          <g data-record="origin-final" data-mech="origin-final" data-state={phase === FINAL_PHASE ? 'complete' : 'waiting'} data-values="q=decoder;kv=encoder;next=score-weights">
            {#if phase === FINAL_PHASE}
              <text x="150" y="237" text-anchor="middle" class="slab strong small">{t('Q: decoder · K,V: encoder', 'Q：decoder · K、V：encoder')}</text>
            {/if}
          </g>
          <text x="150" y="260" text-anchor="middle" class="tag">{actionText}</text>
        {/if}
      {:else if step === 2}
        {#if !phone}
          {#if phase < FINAL_PHASE}
            <rect x="255" y="45" width="10" height="10" fill="var(--accent)" />
            <text x="273" y="55" class="tag">{t('blue = current calculation', '蓝色 = 当前计算')}</text>
          {/if}
          <g data-record="score-scale" data-mech="score-scale" data-state={phase === 0 ? 'current' : 'complete'} data-values={`q=${vec(CROSS_QUERY)};keyLength=${CROSS_DK};divisor=√${CROSS_DK}`} class:current-field={phase === 0}>
            <rect x="90" y="68" width="540" height="32" rx="8" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
            <text x="360" y="89" text-anchor="middle" class="mono">Q={vec(CROSS_QUERY)} · key length d_k={CROSS_DK} · score = (Q · K) ÷ √{CROSS_DK}</text>
          </g>
          {#each CROSS_SOURCE_TOKENS as token, i}
            <g data-record={`score-weight-${i}`} data-mech="score-weight" data-state={scoreState(i)} data-values={`source=K${i};score=${phase >= i + 1 ? fmt(CROSS_SCORES[i]) : 'pending'};exp=${phase >= 4 ? CROSS_FORMAT(CROSS_SOFTMAX.numerator[i]) : 'pending'};weight=${phase >= i + 5 ? CROSS_FORMAT(CROSS_SOFTMAX.weights[i]) : 'pending'}`} class:current-field={scoreCurrent(i)}>
              <rect x="25" y={100 + i * 100} width="670" height="86" rx="10" fill="var(--bg)" stroke={scoreCurrent(i) ? 'var(--accent)' : 'var(--line)'} />
              <text x="45" y={125 + i * 100} class="slab strong small">E{i} · {token} · K{i} {vec(CROSS_KEYS[i])}{phase >= 4 ? ` · ${expFormula(i)}` : ''}</text>
              <text x="45" y={153 + i * 100} class="mono">{phase >= i + 1 ? scoreFormula(i) : `score${i}: ${t('waiting', '等待')}`}</text>
              <text x="45" y={176 + i * 100} class="mono">{phase >= i + 5 ? weightFormula(i) : `w${i}: ${t('waiting', '等待')}`}</text>
            </g>
          {/each}
          <g data-record="softmax-denominator" data-mech="softmax-denominator" data-state={phase < 4 ? 'waiting' : phase === 4 ? 'current' : 'complete'} data-values={`z=${phase >= 4 ? CROSS_FORMAT(CROSS_SOFTMAX.denominator) : 'pending'};scores=-1,1,0`} class:current-field={phase === 4}>
            <rect x="80" y="400" width="560" height="52" rx="9" fill="var(--bg)" stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
            <text x="360" y="421" text-anchor="middle" class="tag">{t('softmax denominator Z', 'softmax 分母 Z')}</text>
            <text x="360" y="442" text-anchor="middle" class="mono">{phase >= 4 ? `${CROSS_FORMAT(CROSS_SOFTMAX.numerator[0])}+${CROSS_FORMAT(CROSS_SOFTMAX.numerator[1])}+${CROSS_FORMAT(CROSS_SOFTMAX.numerator[2])}=${CROSS_FORMAT(CROSS_SOFTMAX.denominator)}` : t('waiting for all three scores', '等待全部 3 个分数')}</text>
          </g>
          <g data-record="score-final" data-mech="score-final" data-state={phase === FINAL_PHASE ? 'complete' : 'waiting'} data-values={`largest=K1;weight=${CROSS_FORMAT(CROSS_SOFTMAX.weights[1])};unroundedSum=1;roundedSum=${roundedWeightSum};next=weighted-values`}>
            {#if phase === FINAL_PHASE}
              <text x="360" y="476" text-anchor="middle" class="slab strong small">{t(`like: largest score 1 → w1=${CROSS_FORMAT(CROSS_SOFTMAX.weights[1])} ≈ 2/3`, `like：最高分 1 → w1=${CROSS_FORMAT(CROSS_SOFTMAX.weights[1])} ≈ 2/3`)}</text>
              <text x="360" y="500" text-anchor="middle" class="legend">{t(`unrounded weight sum = 1 · displayed sum = ${roundedWeightSum}`, `未取整权重总和 = 1 · 图上取整后总和 = ${roundedWeightSum}`)}</text>
            {/if}
          </g>
          <text x="360" y="526" text-anchor="middle" class="legend">{actionText}</text>
          <text x="360" y="552" text-anchor="middle" class="footnote">{t('Constructed one-head example · exact scores, weights rounded to 4 decimals', '构造单头例 · 分数精确，权重保留 4 位小数')}</text>
        {:else}
          {#if phase < FINAL_PHASE}<text x="15" y="34" class="tag"><tspan fill="var(--accent)">■</tspan> {t('current', '当前')}</text>{/if}
          <g data-record="score-scale" data-mech="score-scale" data-state={phase === 0 ? 'current' : 'complete'} data-values={`q=${vec(CROSS_QUERY)};keyLength=${CROSS_DK};divisor=√${CROSS_DK}`} class:current-field={phase === 0}>
            <rect x="15" y="40" width="270" height="24" rx="7" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
            <text x="150" y="56" text-anchor="middle" class="mono">Q={vec(CROSS_QUERY)} · d_k={CROSS_DK} · ÷√{CROSS_DK}</text>
          </g>
          {#each CROSS_SOURCE_TOKENS as token, i}
            <g data-record={`score-weight-${i}`} data-mech="score-weight" data-state={scoreState(i)} data-values={`source=K${i};score=${phase >= i + 1 ? fmt(CROSS_SCORES[i]) : 'pending'};exp=${phase >= 4 ? CROSS_FORMAT(CROSS_SOFTMAX.numerator[i]) : 'pending'};weight=${phase >= i + 5 ? CROSS_FORMAT(CROSS_SOFTMAX.weights[i]) : 'pending'}`} class:current-field={scoreCurrent(i)}>
              <rect x="15" y={66 + i * 46} width="270" height="44" rx="8" fill="var(--bg)" stroke={scoreCurrent(i) ? 'var(--accent)' : 'var(--line)'} />
              <text x="27" y={78 + i * 46} class="slab strong small">E{i} · {token} · K{i} {vec(CROSS_KEYS[i]).replace(', ', ',')}{phase >= 4 ? ` · ${expFormula(i)}` : ''}</text>
              <text x="27" y={93 + i * 46} class="mono">{phase >= i + 1 ? scoreFormula(i) : `score${i}: ${t('waiting', '等待')}`}</text>
              <text x="27" y={108 + i * 46} class="mono">{phase >= i + 5 ? weightFormula(i) : `w${i}: ${t('waiting', '等待')}`}</text>
            </g>
          {/each}
          <g data-record="softmax-denominator" data-mech="softmax-denominator" data-state={phase < 4 ? 'waiting' : phase === 4 ? 'current' : 'complete'} data-values={`z=${phase >= 4 ? CROSS_FORMAT(CROSS_SOFTMAX.denominator) : 'pending'};scores=-1,1,0`} class:current-field={phase === 4}>
            <rect x="15" y="204" width="270" height="40" rx="8" fill="var(--bg)" stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
            {#if phase < FINAL_PHASE}<text x="150" y="216" text-anchor="middle" class="tag">{phase >= 4 ? 'softmax Z' : t('softmax Z · waiting', 'softmax Z · 等待')}</text>{/if}
            <text x="150" y="232" text-anchor="middle" class="mono">{phase >= 4 ? `${CROSS_FORMAT(CROSS_SOFTMAX.numerator[0])}+${CROSS_FORMAT(CROSS_SOFTMAX.numerator[1])}+${CROSS_FORMAT(CROSS_SOFTMAX.numerator[2])}=${CROSS_FORMAT(CROSS_SOFTMAX.denominator)}` : t('3 scores required', '需要 3 个分数')}</text>
          </g>
          <g data-record="score-final" data-mech="score-final" data-state={phase === FINAL_PHASE ? 'complete' : 'waiting'} data-values={`largest=K1;weight=${CROSS_FORMAT(CROSS_SOFTMAX.weights[1])};unroundedSum=1;roundedSum=${roundedWeightSum};next=weighted-values`}>
            {#if phase === FINAL_PHASE}
              <text x="25" y="256" class="tag">{t('like: w1≈2/3', 'like：w1≈2/3')}</text>
              <text x="275" y="256" text-anchor="end" class="tag">{t(`Σ=1 · shown=${roundedWeightSum}`, `总和=1 · 图上=${roundedWeightSum}`)}</text>
            {/if}
          </g>
          <text x="150" y="274" text-anchor="middle" class="tag">{actionText}</text>
        {/if}
      {:else if step === 3}
        {#if !phone}
          {#if phase < FINAL_PHASE}
            <rect x="255" y="45" width="10" height="10" fill="var(--accent)" />
            <text x="273" y="55" class="tag">{t('blue = current input or calculation', '蓝色 = 当前输入或计算')}</text>
          {/if}
          {#each CROSS_SOURCE_TOKENS as token, i}
            <g data-record={`value-contribution-${i}`} data-mech="value-contribution" data-state={valueState(i)} data-values={`source=E${i};weight=${weight8(i)};v=${vec(CROSS_VALUES[i])};contribution=${phase >= i + 1 ? vec(CROSS_CONTRIBUTIONS[i]) : 'pending'}`} class:current-field={valueCurrent(i)}>
              <rect x="25" y={70 + i * 100} width="670" height="84" rx="10" fill="var(--bg)" stroke={valueCurrent(i) ? 'var(--accent)' : 'var(--line)'} />
              <text x="45" y={96 + i * 100} class="slab strong small">E{i} · {token} · V{i} {vec(CROSS_VALUES[i])}</text>
              <text x="45" y={130 + i * 100} class="mono">{phase >= i + 1 ? contributionFormula(i) : `C${i}: ${t('waiting', '等待')}`}</text>
            </g>
          {/each}
          <g data-record="value-output" data-mech="value-output" data-state={phase < 4 ? 'waiting' : phase === 4 ? 'current' : 'complete'} data-values={`output=${phase >= 4 ? vec(CROSS_OUTPUT) : 'pending'};consumer=decoder`} class:current-field={phase === 4}>
            <rect x="40" y="378" width="640" height="100" rx="10" fill="var(--bg)" stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
            <text x="360" y="401" text-anchor="middle" class="slab strong small">{t('ADD MATCHING ENTRIES · cross-attention output', '相同位置相加 · cross-attention 输出')}</text>
            {#if phase >= 4}
              <text x="65" y="426" class="mono">{outputFormula(0)}</text>
              <text x="65" y="449" class="mono">{outputFormula(1)}</text>
              <text x="360" y="470" text-anchor="middle" class="tag">out={vec(CROSS_OUTPUT)} → {t('decoder later computation', 'decoder 后续计算')}</text>
            {:else}
              <text x="360" y="446" text-anchor="middle" class="tag">{t('waiting for all three contributions', '等待全部 3 份贡献')}</text>
            {/if}
          </g>
          <g data-record="value-final" data-mech="value-final" data-state={phase === FINAL_PHASE ? 'complete' : 'waiting'} data-values="outputTo=decoder;next=encoder-kv-cache">
            {#if phase === FINAL_PHASE}
              <text x="360" y="501" text-anchor="middle" class="slab strong small">{t('Next: new Q. Compute encoder K/V again?', '下一步：新的 Q 要重算 encoder K/V 吗？')}</text>
            {/if}
          </g>
          <text x="360" y="527" text-anchor="middle" class="legend">{actionText}</text>
          <text x="360" y="552" text-anchor="middle" class="footnote">{t('Weights shown with 8 decimals · calculations use unrounded values', '权重显示 8 位小数 · 组件用未取整的值计算')}</text>
        {:else}
          {#if phase < FINAL_PHASE}<text x="15" y="48" class="tag"><tspan fill="var(--accent)">■</tspan> {t('current', '当前')}</text>{/if}
          {#each CROSS_SOURCE_TOKENS as token, i}
            <g data-record={`value-contribution-${i}`} data-mech="value-contribution" data-state={valueState(i)} data-values={`source=E${i};weight=${weight8(i)};v=${vec(CROSS_VALUES[i])};contribution=${phase >= i + 1 ? vec(CROSS_CONTRIBUTIONS[i]) : 'pending'}`} class:current-field={valueCurrent(i)}>
              <rect x="15" y={58 + i * 42} width="270" height="38" rx="8" fill="var(--bg)" stroke={valueCurrent(i) ? 'var(--accent)' : 'var(--line)'} />
              <text x="27" y={71 + i * 42} class="slab strong small">E{i} · {token} · V{i} {vec(CROSS_VALUES[i]).replace(', ', ',')}</text>
              <text x="27" y={87 + i * 42} class="mono">{phase >= i + 1 ? contributionFormula(i) : `C${i}: ${t('waiting', '等待')}`}</text>
            </g>
          {/each}
          <g data-record="value-output" data-mech="value-output" data-state={phase < 4 ? 'waiting' : phase === 4 ? 'current' : 'complete'} data-values={`output=${phase >= 4 ? vec(CROSS_OUTPUT) : 'pending'};consumer=decoder`} class:current-field={phase === 4}>
            <rect x="15" y="186" width="270" height="52" rx="8" fill="var(--bg)" stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
            {#if phase >= 4}
              <text x="27" y="199" class="mono">{outputFormula(0)}</text>
              <text x="27" y="216" class="mono">{outputFormula(1)}</text>
              <text x="150" y="232" text-anchor="middle" class="tag">out={vec(CROSS_OUTPUT).replace(', ', ',')} → {t('decoder', 'decoder')}</text>
            {:else}
              <text x="150" y="207" text-anchor="middle" class="tag">{t('output: waiting for 3 contributions', '输出：等待 3 份贡献')}</text>
              <text x="150" y="229" text-anchor="middle" class="tag">out → {t('decoder later computation', 'decoder 后续计算')}</text>
            {/if}
          </g>
          <g data-record="value-final" data-mech="value-final" data-state={phase === FINAL_PHASE ? 'complete' : 'waiting'} data-values="outputTo=decoder;next=encoder-kv-cache">
            {#if phase === FINAL_PHASE}
              <text x="150" y="252" text-anchor="middle" class="slab strong small">{t('Next: new Q → encoder K/V again?', '下一步：新 Q 要重算 encoder K/V 吗？')}</text>
            {/if}
          </g>
          <text x="150" y="272" text-anchor="middle" class="tag">{actionText}</text>
        {/if}
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} {caption} {captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .current-field > rect { stroke: var(--accent); stroke-width: 2; }
  .current-field > text { fill: var(--accent); }
  .tag, .mono { font-size: 11px; }
  @media (max-width: 600px) {
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
