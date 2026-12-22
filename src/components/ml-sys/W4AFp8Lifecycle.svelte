<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { fade } from 'svelte/transition';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    W4AFP8_E, W4AFP8_H, W4AFP8_I, W4AFP8_TP, W4AFP8_EP,
    W4AFP8_TENSORS, W4AFP8_TOTAL, W4AFP8_CODES_PER_BYTE,
  } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const comma = (value: number) => value.toLocaleString('en-US');
  const shape = (value: readonly number[]) => `[${value.join(',')}]`;

  type Action = { en: string; zh: string; phoneEn: string; phoneZh: string };
  type Scene = {
    caption: string; captionZh: string; title: string; titleZh: string;
    phoneTitle: string; phoneTitleZh: string; actions: Action[]; desktopH: number; phoneH: number;
  };
  type RoadmapEntry = {
    id: string; en: string; zh: string; phoneEn: string; phoneZh: string; scene?: Scene;
  };

  const payloadScene: Scene = {
    caption: 'Direct W4 allocation uses 96 KiB, 75% below BF16.',
    captionZh: '直接分配 W4 槽，96 KiB 比 BF16 参照少 75%。',
    title: 'W4 STORAGE · DIRECT ALLOCATION, NOT A BF16 CONVERSION',
    titleZh: 'W4 存储 · 直接分配，不做 BF16 转换',
    phoneTitle: 'W4 SLOTS · NO BF16 CONVERSION',
    phoneTitleZh: 'W4 槽 · 不做 BF16 转换',
    desktopH: 520,
    phoneH: 310,
    actions: [
      {
        en: 'Reference only: the two unquantized BF16 tensors total 384 KiB.',
        zh: '只看参照：两个未量化 BF16 张量合计 384 KiB。',
        phoneEn: 'BF16 reference: 384 KiB',
        phoneZh: 'BF16 参照：384 KiB',
      },
      {
        en: 'Allocate w13 packed, directly. Its packed payload is 65,536 bytes.',
        zh: '直接分配打包后的 w13，负载为 65,536 字节。',
        phoneEn: 'allocate w13 directly → 65,536 B',
        phoneZh: '直接分配 w13 → 65,536 B',
      },
      {
        en: 'Allocate w2 packed, directly. The packed total is 96 KiB.',
        zh: '直接分配打包后的 w2。打包合计是 96 KiB。',
        phoneEn: 'allocate w2 → packed account 96 KiB',
        phoneZh: '分配 w2 → 打包合计 96 KiB',
      },
      {
        en: 'The 288 KiB saving is 75%. Ch. 10 Steps 1 and 6 gave the ratio and packing rule.',
        zh: '少 288 KiB，就是 75%。Ch. 10 Steps 1、6 已给比例和打包规则。',
        phoneEn: 'saved 288 KiB = 75% · Ch. 10 Steps 1 and 6',
        phoneZh: '少 288 KiB = 75% · Ch. 10 Steps 1、6',
      },
      {
        en: 'Next: config chooses the method for each layer.',
        zh: '下一步：config 为每层选择方法。',
        phoneEn: 'Next: config routing',
        phoneZh: '下一步：config 选方法',
      },
    ],
  };
  const ROADMAP: RoadmapEntry[] = [
    { id: 'payload', en: '1 PAYLOAD + MAP', zh: '1 成本 + 地图', phoneEn: '1 COST', phoneZh: '1 成本', scene: payloadScene },
    { id: 'config', en: '2 CONFIG · choose method', zh: '2 CONFIG · 选方法', phoneEn: '2 CONFIG', phoneZh: '2 选方法' },
    { id: 'create', en: '3 create_weights · allocate slots', zh: '3 create_weights · 分配槽', phoneEn: '3 CREATE', phoneZh: '3 分配' },
    { id: 'process', en: '4 load + process · prepare scales', zh: '4 装入 + 处理 · 准备 scale', phoneEn: '4 LOAD+', phoneZh: '4 准备' },
    { id: 'apply', en: '5 apply · compute', zh: '5 apply · 计算', phoneEn: '5 APPLY', phoneZh: '5 计算' },
    { id: 'recap', en: '6 RECAP · same layer', zh: '6 回顾 · 同一层', phoneEn: '6 RECAP', phoneZh: '6 回顾' },
  ];
  const steps = ROADMAP.flatMap((entry) => entry.scene ? [entry.scene] : []);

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

  const PHASE_MS = 1600, REST_MS = 5000;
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
  const packAt = (id: 'w13' | 'w2') => id === 'w13' ? 1 : 2;
  const packedState = (id: 'w13' | 'w2') => phase < packAt(id) ? 'waiting' : phase === packAt(id) ? 'current' : 'complete';
  const packedValues = (tensor: typeof W4AFP8_TENSORS[number]) => phase < packAt(tensor.id)
    ? 'packedShape=pending;packedBytes=pending;directAllocation=true'
    : `packedShape=${shape(tensor.packedShape)};packedBytes=${tensor.packedBytes};directAllocation=true`;
  const totalValues = $derived([
    `bf16Bytes=${W4AFP8_TOTAL.bf16Bytes}`,
    `packedBytes=${phase >= 2 ? W4AFP8_TOTAL.packedBytes : 'pending'}`,
    `savedBytes=${phase >= 3 ? W4AFP8_TOTAL.savedBytes : 'pending'}`,
    `savedShare=${phase >= 3 ? W4AFP8_TOTAL.savedShare : 'pending'}`,
  ].join(';'));
  const panelTop = $derived(phone ? 96 : 126);
  const panelHeight = $derived(phone ? 144 : 214);
  const panelWidth = $derived(phone ? 138 : 330);
  const panelXs = $derived(phone ? [8, 154] : [20, 370]);
  const chainStart = $derived(phone ? 254 : 350);
  const mapStart = $derived(phone ? 270 : 414);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={FINAL_PHASE}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? captionZh : caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 35 : 650} y={12} />{/if}
      <text x={phone ? 190 : W / 2} y={phone ? 20 : 28} text-anchor="middle" class="boxtitle">{phone ? t(cur.phoneTitle, cur.phoneTitleZh) : t(cur.title, cur.titleZh)}</text>

      {#if !phone}
        <text x="360" y="50" text-anchor="middle" class="tag">{t(`constructed E=${W4AFP8_E} experts · H=${W4AFP8_H} hidden · I=${W4AFP8_I} intermediate · TP=${W4AFP8_TP}, EP=${W4AFP8_EP}`, `构造 E=${W4AFP8_E} 个 expert · H=${W4AFP8_H} hidden · I=${W4AFP8_I} intermediate · TP=${W4AFP8_TP}、EP=${W4AFP8_EP}`)}</text>
        <text x="360" y="70" text-anchor="middle" class="tag">{t('w13 = fused gate/up · w2 = down · W4 = 4 bits per weight · payload = weight bytes', 'w13 = 合并 gate/up · w2 = down · W4 = 每权重 4 位 · 负载 = 权重字节')}</text>
        <text x="360" y="90" text-anchor="middle" class="tag">{t('BF16 = 2 B per value · torch.int8 = one byte holding two INT4 codes', 'BF16 = 每值 2 B · torch.int8 = 每字节装两个 INT4 编码')}</text>
        <text x="360" y="112" text-anchor="middle" class="legend">{#if phase === 1 || phase === 2}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>
      {:else}
        <text x="150" y="38" text-anchor="middle" class="tag">{t(`E=${W4AFP8_E} H=${W4AFP8_H} I=${W4AFP8_I} · w13 gate+up · w2 down`, `E=${W4AFP8_E} H=${W4AFP8_H} I=${W4AFP8_I} · w13 gate+up · w2 down`)}</text>
        <text x="150" y="58" text-anchor="middle" class="tag">{t(`TP${W4AFP8_TP} EP${W4AFP8_EP} · W4 4 bits/weight · BF16 2 B/value`, `TP${W4AFP8_TP} EP${W4AFP8_EP} · W4 每权重 4 位 · BF16 每值 2 B`)}</text>
        <text x="150" y="74" text-anchor="middle" class="tag">{t('int8 = 1 B for 2 INT4 codes · payload = weight bytes', 'int8 = 每字节装两个 INT4 编码 · 负载 = 权重字节')}</text>
        <text x="150" y="88" text-anchor="middle" class="legend">{#if phase === 1 || phase === 2}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>
      {/if}

      {#each [0, 1] as side}
        <rect x={panelXs[side]} y={panelTop} width={panelWidth} height={panelHeight} rx="12" fill={side === 0 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={side === 0 ? 'var(--gen)' : 'var(--line)'} />
        <text x={panelXs[side] + panelWidth / 2} y={panelTop + 12} text-anchor="middle" class="slab strong small">
          {side === 0 ? (phone ? 'BF16 · 384 KiB' : t('BF16 REFERENCE', 'BF16 参照')) : (phone && phase >= 2 ? t('direct allocation · 96 KiB', '直接分配 · 96 KiB') : t('direct allocation · W4', '直接分配 · W4'))}
        </text>
        {#if phone && side === 0}
          <text x={panelXs[side] + 10} y={panelTop + 26} class="mono">262,144+131,072</text>
          <text x={panelXs[side] + 10} y={panelTop + 40} class="mono">=393,216 B</text>
        {:else if phone}
          {#if phase >= 2}
            <text x={panelXs[side] + 10} y={panelTop + 26} class="mono">65,536+32,768</text>
            <text x={panelXs[side] + 10} y={panelTop + 40} class="mono">=98,304 B</text>
          {:else}
            <text x={panelXs[side] + 10} y={panelTop + 26} class="mono">{t('packed total: pending', '打包合计：等待')}</text>
          {/if}
        {/if}
        {#each W4AFP8_TENSORS as tensor, i}
          {@const rowY = panelTop + (phone ? 56 : 38) + i * (phone ? 52 : 86)}
          {#if side === 0}
            <g data-record={`${tensor.id}-reference`} data-mech="reference-account" data-state="complete" data-values={`logicalShape=${shape(tensor.logicalShape)};bf16Bytes=${tensor.bf16Bytes};referenceOnly=true`}>
              <text x={panelXs[side] + 10} y={rowY} class="mono strong">{tensor.id} · {phone ? shape(tensor.logicalShape) : (tensor.id === 'w13' ? '[E,2I,H]' : '[E,H,I]')}</text>
              {#if !phone}<text x={panelXs[side] + 10} y={rowY + 15} class="mono">{shape(tensor.logicalShape)}</text>{/if}
              <text x={panelXs[side] + 10} y={rowY + (phone ? 13 : 30)} class="mono">{comma(tensor.logicalValues)} {t('values', '个值')}</text>
              <text x={panelXs[side] + 10} y={rowY + (phone ? 26 : 45)} class="mono">× 2 B = {comma(tensor.bf16Bytes)} B</text>
            </g>
          {:else}
            <g data-record={tensor.id} data-mech="packed-allocation" data-state={packedState(tensor.id)} data-values={packedValues(tensor)}
              data-packed-shape={phase >= packAt(tensor.id) ? shape(tensor.packedShape) : 'pending'}
              data-packed-bytes={phase >= packAt(tensor.id) ? tensor.packedBytes : 'pending'}
              class:current-field={phase === packAt(tensor.id)}>
              <text x={panelXs[side] + 10} y={rowY} class="mono strong">{tensor.id} · {phone && phase >= packAt(tensor.id) ? shape(tensor.packedShape) : t('direct slot', '直接分配槽')}</text>
              {#if phase >= packAt(tensor.id)}
                <g transition:fade>
                  {#if !phone}<text x={panelXs[side] + 10} y={rowY + 15} class="mono">{shape(tensor.packedShape)}</text>{/if}
                  <text x={panelXs[side] + 10} y={rowY + (phone ? 13 : 30)} class="mono">{comma(tensor.logicalValues)} {t('codes', '编码')} ÷ {W4AFP8_CODES_PER_BYTE}</text>
                  <text x={panelXs[side] + 10} y={rowY + (phone ? 26 : 45)} class="mono">= {comma(tensor.packedBytes)} B</text>
                </g>
              {:else}
                <text x={panelXs[side] + 10} y={rowY + (phone ? 13 : 15)} class="mono">{t('shape: ?', '形状：?')}</text>
                <text x={panelXs[side] + 10} y={rowY + (phone ? 26 : 45)} class="mono">{phone ? t('waiting for W4 slot', '等待分配 W4 槽') : t('waiting for direct allocation', '等待直接分配')}</text>
              {/if}
            </g>
          {/if}
        {/each}
      {/each}

      <g data-record="payload-total" data-mech="payload-total" data-state={phase === 0 ? 'waiting' : phase === FINAL_PHASE ? 'complete' : 'current'} data-values={totalValues}>
        {#if !phone}
          <text x="18" y={chainStart} class="pt">·</text>
          <text x="28" y={chainStart} class="tag">{t('BF16 reference: 262,144 + 131,072 = 393,216 B = 384 KiB', 'BF16 参照：262,144 + 131,072 = 393,216 B = 384 KiB')}</text>
          <text x="18" y={chainStart + 16} class="pt">·</text>
          <text x="28" y={chainStart + 16} class="tag">{phase >= 2
            ? t('direct packed total: 65,536 + 32,768 = 98,304 B = 96 KiB', '直接打包合计：65,536 + 32,768 = 98,304 B = 96 KiB')
            : t('direct packed total: pending', '直接打包合计：等待')}</text>
        {/if}
        {#if !phone}<text x="18" y={chainStart + 32} class="pt">·</text>{/if}
        <text x={phone ? 18 : 28} y={phone ? chainStart : chainStart + 32} class="tag">{phase >= 3
          ? t('saved: 393,216 − 98,304 = 294,912 B = 288 KiB = 75%', '少用：393,216 − 98,304 = 294,912 B = 288 KiB = 75%')
          : t('saved bytes and share: pending', '少用字节和比例：等待')}</text>
        {#if !phone}
          <text x="18" y={chainStart + 48} class="pt">·</text>
          <text x="28" y={chainStart + 48} class="tag">{t('direct allocation, not a runtime conversion · Ch. 10 Steps 1 and 6', '直接分配，不是运行时转换 · Ch. 10 Steps 1、6')}</text>
        {/if}
      </g>

      {#if !phone}<text x={W / 2} y={mapStart} text-anchor="middle" class="boxtitle">{t('SIX-STEP MAP', '六步地图')}</text>{/if}
      {#each ROADMAP as entry, i}
        {@const column = phone ? i : i % 2}
        {@const row = phone ? 0 : Math.floor(i / 2)}
        <g data-record={`roadmap-${entry.id}`} data-state={i === 0 ? 'implemented' : 'planned'} data-values={`step=${i + 1};status=${i === 0 ? 'implemented' : 'planned'}`}>
          <text x={phone ? 2 + column * 48 : 45 + column * 350} y={mapStart + (phone ? 0 : 14 + row * 22)} class="tag">{phone ? t(entry.phoneEn, entry.phoneZh) : t(entry.en, entry.zh)}</text>
        </g>
      {/each}
      <g data-record="allocation-final" data-mech="final-account" data-state={phase === FINAL_PHASE ? 'complete' : 'waiting'} data-values={`savedBytes=${W4AFP8_TOTAL.savedBytes};savedShare=${W4AFP8_TOTAL.savedShare};ratioSource=Ch10.1,6;next=config-routing`}></g>

      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone
        ? t('E2 H256 I128 TP1 EP1 · constructed payload · no GPU ran', '构造 E2 H256 I128 · TP1 EP1 · 只算负载 · 未运行 GPU')
        : t('constructed E=2, H=256, I=128, TP=1, EP=1 · weight payload only · no model or GPU ran', '构造 E=2、H=256、I=128、TP=1、EP=1 · 只算权重负载 · 未运行模型或 GPU')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone
        ? t('Ch. 10 Steps 1 and 6 · SGLang 09cd930', 'Ch. 10 Steps 1、6 · SGLang 09cd930')
        : t('SGLang 09cd930 · scales, metadata, latency, VRAM and accuracy outside this step', 'SGLang 09cd930 · scale、元数据、延迟、显存和精度不在本步')}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} {caption} {captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .current-field > rect, .current-field text { stroke: var(--accent); fill: var(--accent); }
  @media (max-width: 600px) {
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
