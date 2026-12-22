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
    W4AFP8_TENSORS, W4AFP8_TOTAL, W4AFP8_CODES_PER_BYTE, W4AFP8_CONFIG,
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
  const configScene: Scene = {
    caption: 'Config picks FP8 for linear and W4AFp8 for MoE.',
    captionZh: 'config 给 linear 选 FP8，给 MoE 选 W4AFp8。',
    title: 'CONFIG ROUTING · TWO LAYER TYPES, TWO METHODS',
    titleZh: 'CONFIG 路由 · 两类层，两种方法',
    phoneTitle: 'CONFIG · LINEAR ≠ MOE',
    phoneTitleZh: 'CONFIG · 两类层选不同方法',
    desktopH: 520,
    phoneH: 310,
    actions: [
      {
        en: 'The input names w4afp8; no layer has a method yet.',
        zh: '输入写着 w4afp8；两层还没有方法。',
        phoneEn: 'input: w4afp8 · methods pending',
        phoneZh: '输入 w4afp8 · 等待选方法',
      },
      {
        en: 'from_config sets both checkpoint flags and the two activation schemes.',
        zh: 'from_config 设置两个 checkpoint 标记和两套 activation 规则。',
        phoneEn: 'from_config → flags + activation schemes',
        phoneZh: 'from_config → 标记 + activation 规则',
      },
      {
        en: 'LinearBase receives Fp8LinearMethod with dynamic activation scales.',
        zh: 'LinearBase 得到 Fp8LinearMethod，activation scale 在运行时算。',
        phoneEn: 'LinearBase → Fp8LinearMethod · dynamic',
        phoneZh: 'LinearBase → Fp8LinearMethod · 运行时算 scale',
      },
      {
        en: 'The standard MoE path receives W4AFp8MoEMethod with static checkpoint scales.',
        zh: '标准 MoE 路径得到 W4AFp8MoEMethod，使用 checkpoint 的静态 scale。',
        phoneEn: 'standard MoE → W4AFp8MoEMethod · static',
        phoneZh: '标准 MoE → W4AFp8MoEMethod · 静态 scale',
      },
      {
        en: "Next: the MoE method's create_weights allocates Step 1's slots.",
        zh: '下一步：MoE 方法的 create_weights 分配第 1 步的槽。',
        phoneEn: 'Next: MoE create_weights → Step 1 slots',
        phoneZh: '下一步：MoE create_weights 分配槽',
      },
    ],
  };
  const ROADMAP: RoadmapEntry[] = [
    { id: 'payload', en: '1 PAYLOAD + MAP', zh: '1 成本 + 地图', phoneEn: '1 COST', phoneZh: '1 成本', scene: payloadScene },
    { id: 'config', en: '2 CONFIG · choose method', zh: '2 CONFIG · 选方法', phoneEn: '2 CONFIG', phoneZh: '2 选方法', scene: configScene },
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
  const CONFIG_ROUTES = [
    { id: 'linear', layer: 'LinearBase', prefix: 'mlp.q_proj', method: 'Fp8LinearMethod', at: 2,
      scheme: W4AFP8_CONFIG.linearActivationScheme,
      schemeEn: 'dynamic: compute each activation scale at runtime',
      schemeZh: 'dynamic：activation scale 在运行时计算',
      phoneSchemeEn: 'dynamic: scale at runtime', phoneSchemeZh: 'dynamic：运行时算 scale' },
    { id: 'moe', layer: 'FusedMoE', prefix: 'mlp.experts', method: 'W4AFp8MoEMethod', at: 3,
      scheme: W4AFP8_CONFIG.moeActivationScheme,
      schemeEn: 'standard MoE path: read static checkpoint activation scales',
      schemeZh: '标准 MoE 路径：读取 checkpoint 的静态 activation scale',
      phoneSchemeEn: 'standard · static', phoneSchemeZh: '标准路径 · 静态' },
  ];
  const configState = $derived(phase < 1 ? 'waiting' : phase === 1 ? 'current' : 'complete');
  const configValues = $derived(phase < 1
    ? `quantMethod=${W4AFP8_CONFIG.quantMethod};config=pending`
    : [`quantMethod=${W4AFP8_CONFIG.quantMethod}`, `checkpointFp8Serialized=${W4AFP8_CONFIG.checkpointFp8Serialized}`,
      `checkpointW4afp8Serialized=${W4AFP8_CONFIG.checkpointW4afp8Serialized}`,
      `linearActivationScheme=${W4AFP8_CONFIG.linearActivationScheme}`, `moeActivationScheme=${W4AFP8_CONFIG.moeActivationScheme}`].join(';'));
  const routeState = (at: number) => phase < at ? 'waiting' : phase === at ? 'current' : 'complete';
  const routeValues = (route: typeof CONFIG_ROUTES[number]) => phase < route.at
    ? `layer=${route.layer};prefix=${route.prefix};method=pending`
    : `layer=${route.layer};prefix=${route.prefix};method=${route.method};activationScheme=${route.scheme}`;
  const panelTop = $derived(phone ? 96 : 126);
  const panelHeight = $derived(phone ? 144 : 214);
  const panelWidth = $derived(phone ? 138 : 330);
  const panelXs = $derived(phone ? [8, 154] : [20, 370]);
  const chainStart = $derived(phone ? 254 : 350);
  const mapStart = $derived(phone ? 270 : 414);
  const configPanelTop = $derived(phone ? 90 : 112);
  const configPanelHeight = $derived(phone ? 62 : 110);
  const routePanelTop = $derived(phone ? 174 : 238);
  const routePanelHeight = $derived(phone ? 82 : 154);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={FINAL_PHASE}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? captionZh : caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 35 : 650} y={12} />{/if}
      <text x={phone ? 190 : W / 2} y={phone ? 20 : 28} text-anchor="middle" class="boxtitle">{phone ? t(cur.phoneTitle, cur.phoneTitleZh) : t(cur.title, cur.titleZh)}</text>

      {#if step === 0}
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
      {:else}
        {#if !phone}
          <text x="360" y="52" text-anchor="middle" class="tag">{t('config = saved quantization choices · method = the implementation one layer uses', 'config = 保存的量化选择 · method = 某一层使用的实现')}</text>
          <text x="360" y="72" text-anchor="middle" class="tag">{t('dynamic = compute an activation scale at runtime · static = read it from the checkpoint', 'dynamic = 运行时计算 activation scale · static = 从 checkpoint 读取')}</text>
          <text x="360" y="94" text-anchor="middle" class="legend">{#if phase >= 1 && phase <= 3}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>
        {:else}
          <text x="150" y="40" text-anchor="middle" class="tag">{t('config = choices · method = one layer’s implementation', 'config = 选择 · method = 一层的实现')}</text>
          <text x="150" y="58" text-anchor="middle" class="tag">{t('dynamic: scale at runtime · static: checkpoint scale', 'dynamic：运行时算 scale · static：读 checkpoint')}</text>
          <text x="150" y="76" text-anchor="middle" class="legend">{#if phase >= 1 && phase <= 3}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>
        {/if}

        <rect x={phone ? 8 : 20} y={configPanelTop} width={phone ? 284 : 680} height={configPanelHeight} rx="12"
          fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
        <g data-record="w4afp8-config" data-mech="from-config" data-state={configState} data-values={configValues}
          class:current-field={phase === 1}>
          <text x={(phone ? 8 : 20) + 10} y={configPanelTop + 14} class="slab strong small">{phone && phase >= 1 ? 'from_config → W4AFp8Config' : t('from_config INPUT', 'from_config 输入')}</text>
          <text x={(phone ? 8 : 20) + 10} y={configPanelTop + (phone ? 28 : 32)} class="mono">quant_method = "{W4AFP8_CONFIG.quantMethod}"</text>
          {#if phase >= 1}
            <g transition:fade>
              {#if phone}
                <text x="18" y={configPanelTop + 42} class="mono">{t('both in name → FP8=true · W4AFp8=true', '名字含两者 → FP8=true · W4AFp8=true')}</text>
                <text x="18" y={configPanelTop + 55} class="tag">linear=dynamic · moe=static</text>
              {:else}
                <text x="390" y={configPanelTop + 14} class="slab strong small">W4AFp8Config</text>
                <text x="390" y={configPanelTop + 32} class="mono">checkpoint FP8=true · W4AFp8=true</text>
                <text x="390" y={configPanelTop + 50} class="tag">linear=dynamic · moe=static</text>
                <text x="30" y={configPanelTop + 90} class="tag">{t('"w4afp8" contains both "fp8" and "w4afp8" → both flags are true', '名字同时含有 "fp8" 和 "w4afp8"，所以两个标记都为 true')}</text>
              {/if}
            </g>
          {:else}
            <text x={phone ? 18 : 390} y={configPanelTop + (phone ? 42 : 32)} class="tag">{t('config fields: pending', 'config 字段：等待')}</text>
          {/if}
        </g>

        {#each CONFIG_ROUTES as route, i}
          <rect x={panelXs[i]} y={routePanelTop} width={panelWidth} height={routePanelHeight} rx="12"
            fill="var(--bg)" stroke={phase === route.at ? 'var(--accent)' : 'var(--line)'} />
          <g data-record={`route-${route.id}`} data-mech="get-quant-method" data-state={routeState(route.at)}
            data-values={routeValues(route)} data-method={phase >= route.at ? route.method : 'pending'}
            class:current-field={phase === route.at}>
            <text x={panelXs[i] + 10} y={routePanelTop + 16} class="slab strong small">{route.layer}</text>
            <text x={panelXs[i] + 10} y={routePanelTop + 32} class="mono">{phone ? route.prefix : `prefix="${route.prefix}"`}</text>
            <text x={panelXs[i] + 10} y={routePanelTop + (phone ? 47 : 54)} class="mono">{phone ? 'get_quant_method' : 'get_quant_method(layer, prefix)'}</text>
            {#if phase >= route.at}
              <g transition:fade>
                <text x={panelXs[i] + 10} y={routePanelTop + (phone ? 63 : 82)} class="mono strong">→ {route.method}</text>
                <text x={panelXs[i] + 10} y={routePanelTop + (phone ? 77 : 106)} class="tag">{phone ? t(route.phoneSchemeEn, route.phoneSchemeZh) : t(route.schemeEn, route.schemeZh)}</text>
                {#if !phone && route.id === 'moe'}
                  <text x={panelXs[i] + 10} y={routePanelTop + 132} class="tag">{t('this method owns the next create_weights call', '下一步由这个方法调用 create_weights')}</text>
                {/if}
              </g>
            {:else}
              <text x={panelXs[i] + 10} y={routePanelTop + (phone ? 63 : 82)} class="tag">{t('method: pending', '方法：等待')}</text>
            {/if}
          </g>
        {/each}
        <g data-record="routing-final" data-mech="routing-handoff" data-state={phase === FINAL_PHASE ? 'complete' : 'waiting'}
          data-values={`linearMethod=${phase >= 2 ? 'Fp8LinearMethod' : 'pending'};moeMethod=${phase >= 3 ? 'W4AFp8MoEMethod' : 'pending'};next=create_weights`}></g>
      {/if}

      {#if !phone}<text x={W / 2} y={mapStart} text-anchor="middle" class="boxtitle">{t('SIX-STEP MAP', '六步地图')}</text>{/if}

      {#each ROADMAP as entry, i}
        {@const column = phone ? i : i % 2}
        {@const row = phone ? 0 : Math.floor(i / 2)}
        <g data-record={`roadmap-${entry.id}`} data-state={i <= step ? 'implemented' : 'planned'} data-values={`step=${i + 1};status=${i <= step ? 'implemented' : 'planned'}`}>
          <text x={phone ? 2 + column * 48 : 45 + column * 350} y={mapStart + (phone ? 0 : 14 + row * 22)} class="tag">{phone ? t(entry.phoneEn, entry.phoneZh) : t(entry.en, entry.zh)}</text>
        </g>
      {/each}
      {#if step === 0}<g data-record="allocation-final" data-mech="final-account" data-state={phase === FINAL_PHASE ? 'complete' : 'waiting'} data-values={`savedBytes=${W4AFP8_TOTAL.savedBytes};savedShare=${W4AFP8_TOTAL.savedShare};ratioSource=Ch10.1,6;next=config-routing`}></g>{/if}

      {#if step === 0}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone
          ? t('E2 H256 I128 TP1 EP1 · constructed payload · no GPU ran', '构造 E2 H256 I128 · TP1 EP1 · 只算负载 · 未运行 GPU')
          : t('constructed E=2, H=256, I=128, TP=1, EP=1 · weight payload only · no model or GPU ran', '构造 E=2、H=256、I=128、TP=1、EP=1 · 只算权重负载 · 未运行模型或 GPU')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone
          ? t('Ch. 10 Steps 1 and 6 · SGLang 09cd930', 'Ch. 10 Steps 1、6 · SGLang 09cd930')
          : t('SGLang 09cd930 · scales, metadata, latency, VRAM and accuracy outside this step', 'SGLang 09cd930 · scale、元数据、延迟、显存和精度不在本步')}</text>
      {:else}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone
          ? t('two layer types only · no allocation ran', '只演两类层 · 未分配权重')
          : t('LinearBase + FusedMoE only · other routing branches not drawn', '只演 LinearBase + FusedMoE · 其他路由分支未画')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone
          ? t('SGLang 09cd930 · no model or GPU ran', 'SGLang 09cd930 · 未运行模型或 GPU')
          : t('SGLang 09cd930 · constructed prefixes · no model, weights or GPU ran', 'SGLang 09cd930 · 构造 prefix · 未运行模型、权重或 GPU')}</text>
      {/if}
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
