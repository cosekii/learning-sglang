<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { LOAD_MODEL_SGLANG_COMMIT, LOAD_MODEL_INPUT_SIZE, LOAD_MODEL_SHARDS, LOAD_MODEL_QKV_OUTPUT_SIZE, LOAD_MODEL_QKV_ELEMENTS, LOAD_MODEL_TOTAL_ELEMENTS, LOAD_MODEL_TOTAL_BYTES, LOAD_MODEL_TOTAL_MIB, LOAD_MODEL_BYTES_PER_MIB, LOAD_MODEL_NAME_PREFIX, LOAD_MODEL_QKV_NAME, LOAD_MODEL_QKV_MAPPING, LOAD_MODEL_COPY_SAMPLES, LOAD_MODEL_BAD_K_ROWS, LOAD_MODEL_KV_OUTPUT_SIZE } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  type Localized = { en: string; zh: string };
  const L = (en: string, zh: string): Localized => ({ en, zh });
  const fmt = (value: number) => value.toLocaleString('en-US');
  const shardColors: Record<string, Localized> = { q: L('blue', '蓝色'), k: L('orange', '橙色'), v: L('red', '红色') };
  const scenes = [
    {
      caption: "This layer's Q, K and V use 12 MiB in bf16. SGLang needs one fused QKV slot with room for the same values.",
      captionZh: '这一层的 Q、K、V 在 bf16 下共占 12 MiB。SGLang 要为它们留出 fused QKV 参数槽。',
      title: 'Three stored tensors, one QKV slot', titleZh: '三个 checkpoint 张量，一个 QKV 参数',
      mobileTitle: 'Q/K/V → QKV', mobileTitleZh: 'Q/K/V → QKV 槽',
      subtitle: L('fused QKV = one parameter holding Q, K and V together', 'fused QKV = 把 Q、K、V 合放在同一个参数里'),
      footnote: L('no model run', '未运行模型'),
      sourceNote: L('constructed bf16 tensor accounts', '构造的 bf16 张量账'),
      actions: [
        L('Q starts as its own checkpoint tensor.', 'Q 先单独存在 checkpoint 中。'),
        L('K has its own tensor and byte count.', 'K 也有自己的张量和字节账。'),
        L('V completes the three stored tensors.', 'V 补齐第三个 checkpoint 张量。'),
        L('The model builds one fused qkv_proj slot.', '模型准备一个 fused qkv_proj 参数。'),
        L('Both sides need 12 MiB. Where do Q, K and V go?', '两边共占 12 MiB。它们该放哪几行？'),
      ],
    },
    {
      caption: 'Each checkpoint name gets a qkv_proj destination and a shard ID. The ID chooses rows that sit next to one another.',
      captionZh: '每个 checkpoint 名称都指向 qkv_proj，并附上 shard ID。ID 选择一段连续的行。',
      title: 'Three names, three shard IDs, one destination', titleZh: '三个名字、三个 shard ID、同一个目标参数',
      mobileTitle: 'names + shard IDs', mobileTitleZh: '名称 + shard ID',
      subtitle: L('shard ID = Q, K or V · chooses rows next to each other', 'shard ID = Q、K、V 标签 · 选择一段连续的行'),
      footnote: L('no model run · each real match writes its tensor immediately', '未运行模型 · 真实加载中，每次匹配会立即写入对应张量'),
      sourceNote: L('two loading paths use the same Q/K/V rules', '两条加载路径使用相同的 Q/K/V 规则'),
      actions: [
        L('Q now points to qkv_proj, with shard ID q.', 'Q 现在指向 qkv_proj，并附上 shard ID q。'),
        L('K points to the same parameter, with shard ID k.', 'K 也指向同一个参数，并附上 shard ID k。'),
        L('V points there too, with shard ID v.', 'V 也指向那里，并附上 shard ID v。'),
        L('The IDs choose adjacent rows: Q, then K, then V.', 'ID 依次选择相邻的 Q、K、V 行。'),
        L('No values copied here. How are values written?', '本页尚未复制数值。数值怎样写入？'),
      ],
    },
    {
      caption: "The loader checks each tensor's shape, then copies it into its own rows. A mismatch raises an error before copy_.",
      captionZh: '加载器先核对形状，再把张量写入自己的行段。形状不符会在 copy_ 前报错。',
      title: 'Three copies fill one fused parameter', titleZh: '三次写入填满一个 fused 参数',
      mobileTitle: 'check → copy', mobileTitleZh: '核对 → 写入',
      subtitle: L('narrow = selects existing rows · copy_ = writes values there', 'narrow = 选中已有行段 · copy_ = 把数值写进去'),
      footnote: L('constructed markers · assertions enabled · no model run', '构造标记值 · 启用断言 · 未运行模型'),
      sourceNote: L('unquantized weight_loader · TP1', '未量化 weight_loader · TP1'),
      actions: [
        L("Q enters weight_loader with shard ID q.", 'Q 带着 shard ID q 进入 weight_loader。'),
        L('narrow selects Q rows. The two shapes match.', 'narrow 选中 Q 行段，两边形状一致。'),
        L('copy_ writes Q values into those same rows.', 'copy_ 把 Q 数值写入同一段行。'),
        L('K gets its own row view and shape check.', 'K 选中自己的行段，并核对形状。'),
        L('copy_ writes K without changing Q.', 'copy_ 写入 K，不改变 Q。'),
        L('V gets the last row view and shape check.', 'V 选中最后一段行，并核对形状。'),
        L(`copy_ writes V. All ${LOAD_MODEL_TOTAL_MIB} MiB are now in place.`, `copy_ 写入 V，${LOAD_MODEL_TOTAL_MIB} MiB 全部就位。`),
        L(`${LOAD_MODEL_TOTAL_MIB} MiB copied. How does attention split QKV?`, `${LOAD_MODEL_TOTAL_MIB} MiB 已写入。attention 怎样拆开 QKV？`),
      ],
    },
  ];

  let step = $state(0);
  const cur = $derived(scenes[step]);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= scenes.length) step = q - 1;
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
  const PHASE_MS = 1400, REST_MS = 3000;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    phase = 0;
    if (reduceMotion) { phase = cur.actions.length - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      timers.length = 0;
      phase = 0;
      for (let i = 1; i < cur.actions.length; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = cur.actions.length * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const current = $derived(cur.actions[Math.min(phase, cur.actions.length - 1)]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? 360 : 560);
  const selectionPhase = (index: number) => index * 2 + 1;
  const copiedPhase = (index: number) => index * 2 + 2;
  const valueList = (values: number[]) => `[${values.join(', ')}]`;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.actions.length - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 230 : 640} y={10} />{/if}
      <text x={phone ? 14 : 20} y="32" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 14 : 20} y="56" class="label">{t(cur.subtitle.en, cur.subtitle.zh)}</text>
      <text x={phone ? 14 : 20} y="82" class="action">{t(current.en, current.zh)}</text>
      {#if step === 0}
      {#if !phone}
        <rect x="20" y="100" width="330" height="320" rx="12" fill="var(--panel)" stroke="var(--line)" />
        <text x="38" y="126" class="boxtitle">{t('CHECKPOINT · ONE LLAMA ATTENTION LAYER', 'CHECKPOINT · 一个 LLAMA ATTENTION 层')}</text>
        <text x="38" y="148" class="small">{t('TP1 = no GPU split · bf16 · output × input', 'TP1 = 不拆到多张 GPU · bf16 · 输出 × 输入')}</text>
        {#each LOAD_MODEL_SHARDS as shard}
          {@const y = 162 + shard.index * 82}
          <g data-checkpoint-tensor={shard.id} data-state={phase >= shard.index ? 'visible' : 'waiting'}>
            <rect x="36" y={y} width="298" height="70" rx="9" fill={phase >= shard.index ? shard.soft : 'var(--bg)'} stroke={phase >= shard.index ? shard.color : 'var(--line)'} stroke-dasharray={phase >= shard.index ? undefined : '4 3'} />
            <rect x="48" y={y + 12} width="11" height="11" rx="2" fill={shard.color} />
            <text x="68" y={y + 22} class="boxtitle">{shard.id.toUpperCase()} = {t(shardColors[shard.id].en, shardColors[shard.id].zh)} · {shard.name}</text>
            {#if phase >= shard.index}
              <text x="50" y={y + 43} class="mono">[{fmt(shard.outputSize)} × {fmt(LOAD_MODEL_INPUT_SIZE)}] = {fmt(shard.elements)} values</text>
              <text x="50" y={y + 62} class="mono">{fmt(shard.elements)} × 2 B = {shard.mib} MiB</text>
            {:else}
              <text x="50" y={y + 50} class="small">{t('waiting for this tensor', '等待这个张量')}</text>
            {/if}
          </g>
        {/each}

        <rect x="370" y="100" width="330" height="320" rx="12" fill="var(--panel)" stroke={phase >= 3 ? 'var(--fg)' : 'var(--line)'} stroke-dasharray={phase >= 3 ? undefined : '4 3'} />
        <text x="388" y="126" class="boxtitle">{t('MODEL · ONE PARAMETER SLOT', '模型 · 一个参数槽')}</text>
        <text x="388" y="148" class="small">{t('the parameter is built before values arrive', '参数槽先建立，数值随后才到来')}</text>
        <g data-qkv-slot data-state={phase >= 3 ? 'capacity-known' : 'waiting'}>
          {#if phase >= 3}
            <rect x="388" y="164" width="294" height="142" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="406" y="192" class="boxtitle">qkv_proj.weight · FUSED QKV</text>
            <text x="406" y="220" class="total">[{fmt(LOAD_MODEL_QKV_OUTPUT_SIZE)} × {fmt(LOAD_MODEL_INPUT_SIZE)}]</text>
            <text x="406" y="246" class="mono">{fmt(LOAD_MODEL_QKV_OUTPUT_SIZE)} = 2,048 + 512 + 512</text>
            <text x="406" y="273" class="mono">{fmt(LOAD_MODEL_QKV_ELEMENTS)} values · capacity {LOAD_MODEL_TOTAL_MIB} MiB</text>
            <text x="406" y="294" class="small">{t('row assignment still unknown', '行分配仍未确定')}</text>
          {:else}
            <text x="388" y="196" class="total">qkv_proj = ?</text>
            <text x="388" y="224" class="small">{t('one slot must hold all three tensors', '一个参数槽要装下三个张量')}</text>
          {/if}
        </g>
        <text x="388" y="338" class="small">{t('Required output rows:', '所需输出行数：')}</text>
        <text x="388" y="364" class="mono">Q + K + V = 2,048 + 512 + 512</text>
        <text x="388" y="390" class="total">= {fmt(LOAD_MODEL_QKV_OUTPUT_SIZE)} rows</text>

        <g data-weight-total data-state={phase >= 4 ? 'matched' : 'waiting'}>
          <rect x="20" y="428" width="680" height="96" rx="11" fill="var(--panel)" stroke={phase >= 4 ? 'var(--fg)' : 'var(--line)'} />
          {#if phase >= 4}
            <text x="38" y="450" class="total">{fmt(LOAD_MODEL_TOTAL_ELEMENTS)} values × 2 B = {fmt(LOAD_MODEL_TOTAL_BYTES)} B = {LOAD_MODEL_TOTAL_MIB} MiB</text>
            <text x="38" y="474" class="mono">{t('Q = 4 × K = 4 × V in values and bytes', 'Q = 4 × K = 4 × V（值数和字节数）')} · 1 MiB = {fmt(LOAD_MODEL_BYTES_PER_MIB)} B</text>
            <text x="38" y="496" class="small">{t('stored Q + K + V = fused-slot capacity · no values moved', '存储的 Q + K + V = fused 参数槽容量 · 尚未移动数值')}</text>
            <text x="38" y="518" class="small">{t('Which rows receive Q, K and V?', 'Q、K、V 分别进入哪些行？')}</text>
          {:else}
            <text x="38" y="466" class="total">{t('stored bytes = required slot bytes = ?', '存储字节数 = 参数槽所需字节数 = ?')}</text>
            <text x="38" y="490" class="small">{t('The three tensors and one slot must match.', '三个张量与一个参数槽必须一致。')}</text>
          {/if}
        </g>
      {:else}
        <rect x="12" y="92" width="276" height="136" rx="10" fill="var(--panel)" stroke="var(--line)" />
        <text x="24" y="108" class="boxtitle">{t('ONE LLAMA ATTENTION LAYER', '一个 LLAMA ATTENTION 层')}</text>
        <text x="24" y="121" class="small">{t('TP1 = no GPU split · bf16 · output × input', 'TP1 = 不拆到多张 GPU · bf16 · 输出 × 输入')}</text>
        {#each LOAD_MODEL_SHARDS as shard}
          {@const y = 128 + shard.index * 34}
          <g data-checkpoint-tensor={shard.id} data-state={phase >= shard.index ? 'visible' : 'waiting'}>
            <rect x="20" y={y} width="260" height="30" rx="6" fill={phase >= shard.index ? shard.soft : 'var(--bg)'} stroke={phase >= shard.index ? shard.color : 'var(--line)'} stroke-dasharray={phase >= shard.index ? undefined : '4 3'} />
            <rect x="26" y={y + 4} width="8" height="8" rx="2" fill={shard.color} />
            <text x="40" y={y + 11} class="boxtitle">{shard.id.toUpperCase()}={t(shardColors[shard.id].en, shardColors[shard.id].zh)} · {shard.name} · [{fmt(shard.outputSize)}×{fmt(LOAD_MODEL_INPUT_SIZE)}]</text>
            {#if phase >= shard.index}
              <text x="28" y={y + 25} class="mono">{fmt(shard.elements)} × 2 B = {shard.mib} MiB</text>
            {:else}
              <text x="28" y={y + 25} class="small">{t('waiting', '等待')}</text>
            {/if}
          </g>
        {/each}

        <rect x="12" y="236" width="276" height="46" rx="9" fill="var(--panel)" stroke={phase >= 3 ? 'var(--fg)' : 'var(--line)'} stroke-dasharray={phase >= 3 ? undefined : '4 3'} />
        <g data-qkv-slot data-state={phase >= 3 ? 'capacity-known' : 'waiting'}>
          {#if phase >= 3}
            <text x="24" y="248" class="boxtitle">{t('MODEL', '模型')} · qkv_proj.weight</text>
            <text x="24" y="262" class="mono">[{fmt(LOAD_MODEL_QKV_OUTPUT_SIZE)} × {fmt(LOAD_MODEL_INPUT_SIZE)}] = {fmt(LOAD_MODEL_QKV_ELEMENTS)} values</text>
            <text x="24" y="276" class="mono">2,048 + 512 + 512 = {fmt(LOAD_MODEL_QKV_OUTPUT_SIZE)} rows · {LOAD_MODEL_TOTAL_MIB} MiB</text>
          {:else}
            <text x="24" y="252" class="total">qkv_proj = ?</text>
            <text x="24" y="269" class="small">{t('one slot must hold all three tensors', '一个参数槽要装下三个张量')}</text>
          {/if}
        </g>

        <g data-weight-total data-state={phase >= 4 ? 'matched' : 'waiting'}>
          {#if phase >= 4}
            <text x="20" y="290" class="total">{fmt(LOAD_MODEL_TOTAL_ELEMENTS)} × 2 B = {fmt(LOAD_MODEL_TOTAL_BYTES)} B = {LOAD_MODEL_TOTAL_MIB} MiB</text>
            <text x="20" y="304" class="mono">{t('Q = 4 × K = 4 × V in values and bytes', 'Q = 4 × K = 4 × V（值数和字节数）')}</text>
            <text x="20" y="318" class="small">{t('stored = fused-slot capacity · no values moved', '存储量 = fused 参数槽容量 · 尚未移动数值')}</text>
            <text x="20" y="332" class="small">{t('Which rows receive Q, K and V?', 'Q、K、V 分别进入哪些行？')}</text>
          {:else}
            <text x="20" y="300" class="total">{t('stored bytes = slot bytes = ?', '存储字节数 = 参数槽字节数 = ?')}</text>
            <text x="20" y="324" class="small">{t('The three tensors and one slot must match.', '三个张量与一个参数槽必须一致。')}</text>
          {/if}
        </g>
      {/if}
      {:else if step === 1}
      {#if !phone}
        <rect x="20" y="100" width="330" height="340" rx="12" fill="var(--panel)" stroke="var(--line)" />
        <text x="38" y="126" class="boxtitle">{t('CHECKPOINT NAMES · FILES UNCHANGED', 'CHECKPOINT 名称 · 文件不变')}</text>
        <text x="38" y="150" class="mono">{LOAD_MODEL_NAME_PREFIX}.</text>
        {#each LOAD_MODEL_QKV_MAPPING as mapping}
          {@const y = 164 + mapping.index * 82}
          {@const mapped = phase >= mapping.index}
          <g data-name-map={mapping.id} data-source-name={mapping.sourceName} data-state={mapped ? 'routed' : 'waiting'}>
            <rect x="36" y={y} width="298" height="70" rx="9" fill={mapped ? mapping.soft : 'var(--bg)'} stroke={mapped ? mapping.color : 'var(--line)'} stroke-dasharray={mapped ? undefined : '4 3'} />
            <rect x="48" y={y + 11} width="11" height="11" rx="2" fill={mapping.color} />
            <text x="68" y={y + 21} class="boxtitle">{mapping.name} · {fmt(mapping.outputSize)} rows</text>
            {#if mapped}
              <text x="50" y={y + 43} class="mono">.{mapping.id}_proj → .qkv_proj · shard {mapping.shardId}</text>
              <text x="50" y={y + 62} class="small">{t('same fused parameter name', '同一个 fused 参数名')}</text>
            {:else}
              <text x="50" y={y + 50} class="small">{t('waiting for its name mapping', '等待名称映射')}</text>
            {/if}
          </g>
        {/each}

        <rect x="370" y="100" width="330" height="340" rx="12" fill="var(--panel)" stroke="var(--line)" data-destination-name={LOAD_MODEL_QKV_NAME} />
        <text x="388" y="126" class="boxtitle">{t('MODEL PARAMETER · TP1 · ROWS FROM 0', '模型参数 · TP1 · 行号从 0 开始')}</text>
        <text x="388" y="148" class="mono">{LOAD_MODEL_NAME_PREFIX}.</text>
        <text x="388" y="170" class="boxtitle">qkv_proj.weight</text>
        {#each LOAD_MODEL_QKV_MAPPING as mapping}
          {@const y = 184 + (mapping.startRow / LOAD_MODEL_QKV_OUTPUT_SIZE) * 216}
          {@const h = (mapping.outputSize / LOAD_MODEL_QKV_OUTPUT_SIZE) * 216}
          {@const mapped = phase >= mapping.index}
          {@const sourceY = 164 + mapping.index * 82 + 35}
          {#if mapped}
            <path d="M334 {sourceY} C354 {sourceY}, 368 {y + h / 2}, 388 {y + h / 2}" fill="none" stroke={mapping.color} stroke-width="2" />
          {/if}
          <g data-destination-band={mapping.id} data-state={mapped ? 'selected' : 'waiting'}>
            <rect x="388" y={y} width="294" height={h} fill={mapped ? mapping.soft : 'var(--bg)'} stroke={mapped ? mapping.color : 'var(--line)'} stroke-dasharray={mapped ? undefined : '4 3'} />
            {#if mapped}
              {#if mapping.id === 'q'}
                <text x="402" y={y + 28} class="boxtitle">Q · shard q</text>
                <text x="402" y={y + 52} class="mono">rows {fmt(mapping.startRow)}–{fmt(mapping.endRow - 1)}</text>
                <text x="402" y={y + 76} class="mono">{fmt(mapping.outputSize)} rows</text>
              {:else}
                <text x="402" y={y + 13} class="boxtitle">{mapping.id.toUpperCase()} · shard {mapping.shardId} · {fmt(mapping.outputSize)} rows</text>
                <text x="402" y={y + 31} class="mono">rows {fmt(mapping.startRow)}–{fmt(mapping.endRow - 1)}</text>
              {/if}
            {:else}
              <text x="402" y={y + Math.min(24, h / 2 + 4)} class="small">{mapping.id.toUpperCase()} · {t('waiting', '等待')}</text>
            {/if}
          </g>
        {/each}
        <text x="388" y="422" class="small">{t('4 : 1 : 1 heights · ranges include both ends', '高度比 4 : 1 : 1 · 范围包含首尾两行')}</text>

        <g data-routing-summary data-state={phase >= 4 ? 'routing-complete' : phase >= 3 ? 'bands-closed' : 'waiting'}>
          <rect x="20" y="448" width="680" height="76" rx="11" fill="var(--panel)" stroke={phase >= 3 ? 'var(--fg)' : 'var(--line)'} />
          {#if phase >= 3}
            <text x="38" y="470" class="mono">Q 0–2,047 · K 2,048–2,559 · V 2,560–3,071</text>
            <text x="38" y="492" class="mono">0 + 2,048 = 2,048 · 2,048 + 512 = 2,560 · 2,560 + 512 = 3,072 rows</text>
            <text x="38" y="514" class="small">{phase >= 4 ? t('Names and IDs only · no values copied on this slide', '本页只讲名称和 ID · 尚未复制数值') : t('Three separate groups of rows, one parameter. No values copied on this slide.', '三段独立的连续行，一个参数。本页尚未复制数值。')}</text>
          {:else}
            <text x="38" y="482" class="total">{t('Each shard ID selects its own group of rows.', '每个 shard ID 选择自己的行段。')}</text>
            <text x="38" y="506" class="small">{t('Their row order is Q, then K, then V.', '三者的排列顺序是 Q、K、V。')}</text>
          {/if}
        </g>
      {:else}
        <text x="14" y="100" class="mono">{LOAD_MODEL_NAME_PREFIX}.</text>
        {#each LOAD_MODEL_QKV_MAPPING as mapping}
          {@const y = 108 + mapping.index * 37}
          {@const mapped = phase >= mapping.index}
          <g data-name-map={mapping.id} data-source-name={mapping.sourceName} data-state={mapped ? 'routed' : 'waiting'}>
            <rect x="12" y={y} width="276" height="32" rx="6" fill={mapped ? mapping.soft : 'var(--bg)'} stroke={mapped ? mapping.color : 'var(--line)'} stroke-dasharray={mapped ? undefined : '4 3'} />
            <text x="22" y={y + 13} class="boxtitle">{mapping.name} · {fmt(mapping.outputSize)} rows</text>
            {#if mapped}
              <text x="22" y={y + 26} class="mono">→ qkv_proj · shard {mapping.shardId}</text>
            {:else}
              <text x="22" y={y + 26} class="small">{t('waiting for its mapping', '等待名称映射')}</text>
            {/if}
          </g>
        {/each}
        <text x="14" y="232" class="boxtitle">→ qkv_proj.weight · {t('rows from 0', '行号从 0 开始')}</text>
        {#each LOAD_MODEL_QKV_MAPPING as mapping}
          {@const x = 20 + (mapping.startRow / LOAD_MODEL_QKV_OUTPUT_SIZE) * 260}
          {@const w = (mapping.outputSize / LOAD_MODEL_QKV_OUTPUT_SIZE) * 260}
          {@const mapped = phase >= mapping.index}
          <g data-destination-band={mapping.id} data-state={mapped ? 'selected' : 'waiting'}>
            <rect x={x} y="242" width={w} height="26" fill={mapped ? mapping.soft : 'var(--bg)'} stroke={mapped ? mapping.color : 'var(--line)'} stroke-dasharray={mapped ? undefined : '4 3'} />
            <text x={x + w / 2} y="260" text-anchor="middle" class="boxtitle">{mapping.id.toUpperCase()}</text>
          </g>
        {/each}
        <g data-routing-summary data-state={phase >= 4 ? 'routing-complete' : phase >= 3 ? 'bands-closed' : 'waiting'}>
          {#if phase >= 3}
            <text x="14" y="284" class="mono">Q 0–2,047 · K 2,048–2,559</text>
            <text x="14" y="300" class="mono">V 2,560–3,071 · total 3,072 rows</text>
            <text x="14" y="316" class="mono">next rows: 2,048 | 2,560 | 3,072</text>
            <text x="14" y="332" class="small">{t('3 tensors → 1 parameter · both ends included', '3 个张量 → 1 个参数 · 范围包含首尾两行')}</text>
          {:else}
            <text x="14" y="292" class="small">{t('Each shard ID selects a separate group of rows.', '每个 shard ID 选择一段独立的行。')}</text>
            <text x="14" y="316" class="small">{t('The fused bands use one 4 : 1 : 1 scale.', 'fused 行段使用同一把 4 : 1 : 1 的尺。')}</text>
          {/if}
        </g>
      {/if}
      {:else}
      {#if !phone}
        <rect x="20" y="100" width="330" height="340" rx="12" fill="var(--panel)" stroke="var(--line)" />
        <text x="38" y="126" class="boxtitle">{t('CHECKPOINT · CONSTRUCTED VALUE MARKERS', 'CHECKPOINT · 构造的数值标记')}</text>
        <text x="38" y="148" class="small">{t('row 0, columns 0–2 shown · copy_ writes whole tensors', '只展示第 0 行、第 0–2 列 · copy_ 写入整个张量')}</text>
        {#each LOAD_MODEL_COPY_SAMPLES as sample}
          {@const y = 164 + sample.index * 82}
          {@const selected = phase >= selectionPhase(sample.index)}
          {@const copied = phase >= copiedPhase(sample.index)}
          <g data-copy-source={sample.id} data-state={copied ? 'copied' : selected ? 'checking' : 'waiting'}>
            <rect x="36" y={y} width="298" height="70" rx="9" fill={selected ? sample.soft : 'var(--bg)'} stroke={selected ? sample.color : 'var(--line)'} stroke-dasharray={selected ? undefined : '4 3'} />
            <rect x="48" y={y + 11} width="11" height="11" rx="2" fill={sample.color} />
            <text x="68" y={y + 21} class="boxtitle">{sample.id.toUpperCase()} · [{fmt(sample.outputSize)} × {fmt(LOAD_MODEL_INPUT_SIZE)}] · shard {sample.shardId}</text>
            <text x="50" y={y + 43} class="mono">[0, 0:{sample.values.length}] = {valueList(sample.values)}</text>
            <text x="50" y={y + 62} class="small">{copied ? t('copied by copy_', '已由 copy_ 写入') : selected ? t('shape matches · ready to copy', '形状一致 · 等待写入') : t('waiting for its loader call', '等待本次加载调用')}</text>
          </g>
        {/each}

        <rect x="370" y="100" width="330" height="340" rx="12" fill="var(--panel)" stroke="var(--line)" />
        <text x="388" y="126" class="boxtitle">{t('qkv_proj.weight · EXISTING STORAGE', 'qkv_proj.weight · 已有存储空间')}</text>
        <text x="388" y="148" class="small">{t('output_dim = 0 = rows · narrow makes a view', 'output_dim = 0 = 行 · narrow 产生一个视图')}</text>
        <text x="388" y="170" class="mono">param.data · [{fmt(LOAD_MODEL_QKV_OUTPUT_SIZE)} × {fmt(LOAD_MODEL_INPUT_SIZE)}]</text>
        {#each LOAD_MODEL_QKV_MAPPING as mapping}
          {@const y = 184 + (mapping.startRow / LOAD_MODEL_QKV_OUTPUT_SIZE) * 216}
          {@const h = (mapping.outputSize / LOAD_MODEL_QKV_OUTPUT_SIZE) * 216}
          {@const selected = phase >= selectionPhase(mapping.index)}
          {@const copied = phase >= copiedPhase(mapping.index)}
          <g data-copy-band={mapping.id} data-state={copied ? 'copied' : selected ? 'narrowed' : 'waiting'}>
            <rect x="388" y={y} width="294" height={h} fill={selected ? mapping.soft : 'var(--bg)'} stroke={selected ? mapping.color : 'var(--line)'} stroke-dasharray={selected ? undefined : '4 3'} />
            {#if mapping.id === 'q'}
              <text x="402" y={y + 26} class="boxtitle">Q · rows {fmt(mapping.startRow)}–{fmt(mapping.endRow - 1)}</text>
              <text x="402" y={y + 50} class="mono">narrow(0, {fmt(mapping.startRow)}, {fmt(mapping.outputSize)})</text>
              <text x="402" y={y + 74} class="small">{copied ? t('values written in place', '数值已原地写入') : selected ? t('view selected · shape checked', '视图已选中 · 形状已核对') : t('not selected or written', '尚未选中或写入')}</text>
            {:else}
              <text x="402" y={y + 13} class="boxtitle">{mapping.id.toUpperCase()} · rows {fmt(mapping.startRow)}–{fmt(mapping.endRow - 1)}</text>
              <text x="402" y={y + 31} class="small">{copied ? t('written', '已写入') : selected ? t('view + shape ✓', '视图 + 形状 ✓') : t('waiting', '等待')}</text>
            {/if}
          </g>
        {/each}

        <g data-shape-check data-state={phase === 7 ? 'mismatch' : phase === 0 ? 'idle' : phase % 2 === 1 ? 'checking' : 'copying'}>
          {#if phase === 0}
            <text x="38" y="422" class="mono">weight_loader(param, loaded_weight, shard_id)</text>
          {:else if phase === 7}
            <text x="38" y="422" class="mono">SEPARATE K_bad [{fmt(LOAD_MODEL_BAD_K_ROWS)}×{fmt(LOAD_MODEL_INPUT_SIZE)}] ≠ [{fmt(LOAD_MODEL_KV_OUTPUT_SIZE)}×{fmt(LOAD_MODEL_INPUT_SIZE)}] → AssertionError · no copy_</text>
          {:else}
            {#each LOAD_MODEL_QKV_MAPPING as mapping}
              {#if phase === selectionPhase(mapping.index)}
                <text x="38" y="422" class="mono">{mapping.id.toUpperCase()} narrow(0, {fmt(mapping.startRow)}, {fmt(mapping.outputSize)}) · shapes [{fmt(mapping.outputSize)}×{fmt(LOAD_MODEL_INPUT_SIZE)}] = [{fmt(mapping.outputSize)}×{fmt(LOAD_MODEL_INPUT_SIZE)}] ✓</text>
              {:else if phase === copiedPhase(mapping.index)}
                <text x="38" y="422" class="mono">{mapping.id.toUpperCase()} param_data = selected {mapping.id.toUpperCase()} rows · param_data.copy_(loaded_weight = {mapping.id.toUpperCase()})</text>
              {/if}
            {/each}
          {/if}
        </g>

        <g data-copy-summary data-state={phase >= 6 ? 'all-copied' : 'copying'}>
          <rect x="20" y="448" width="680" height="76" rx="11" fill="var(--panel)" stroke={phase >= 6 ? 'var(--fg)' : 'var(--line)'} />
          {#each LOAD_MODEL_COPY_SAMPLES as sample}
            {@const copied = phase >= copiedPhase(sample.index)}
            <text x="38" y={470 + sample.index * 22} class="mono" data-copy-ledger={sample.id} data-state={copied ? 'copied' : 'waiting'}>{copied ? `${sample.id.toUpperCase()} [0,0:${sample.values.length}] → qkv[${fmt(sample.startRow)},0:${sample.values.length}] = ${valueList(sample.values)}` : `${sample.id.toUpperCase()} → rows ${fmt(sample.startRow)}–${fmt(sample.endRow - 1)} · ${t('waiting', '等待')}`}</text>
          {/each}
        </g>
      {:else}
        <text x="14" y="100" class="small">{t('constructed markers · row 0, columns 0–2', '构造标记 · 第 0 行、第 0–2 列')}</text>
        {#each LOAD_MODEL_COPY_SAMPLES as sample}
          {@const y = 108 + sample.index * 33}
          {@const selected = phase >= selectionPhase(sample.index)}
          {@const copied = phase >= copiedPhase(sample.index)}
          <g data-copy-source={sample.id} data-state={copied ? 'copied' : selected ? 'checking' : 'waiting'}>
            <rect x="12" y={y} width="276" height="31" rx="6" fill={selected ? sample.soft : 'var(--bg)'} stroke={selected ? sample.color : 'var(--line)'} stroke-dasharray={selected ? undefined : '4 3'} />
            <text x="22" y={y + 13} class="boxtitle">{sample.id.toUpperCase()} [{fmt(sample.outputSize)}×{fmt(LOAD_MODEL_INPUT_SIZE)}] · shard {sample.shardId}</text>
            <text x="22" y={y + 27} class="mono">{valueList(sample.values)} · {copied ? t('copied', '已写入') : selected ? t('shape ✓', '形状 ✓') : t('waiting', '等待')}</text>
          </g>
        {/each}
        <text x="14" y="216" class="boxtitle">qkv_proj.weight · {t('existing rows', '已有行段')}</text>
        {#each LOAD_MODEL_QKV_MAPPING as mapping}
          {@const x = 20 + (mapping.startRow / LOAD_MODEL_QKV_OUTPUT_SIZE) * 260}
          {@const w = (mapping.outputSize / LOAD_MODEL_QKV_OUTPUT_SIZE) * 260}
          {@const selected = phase >= selectionPhase(mapping.index)}
          {@const copied = phase >= copiedPhase(mapping.index)}
          <g data-copy-band={mapping.id} data-state={copied ? 'copied' : selected ? 'narrowed' : 'waiting'}>
            <rect x={x} y="224" width={w} height="24" fill={selected ? mapping.soft : 'var(--bg)'} stroke={selected ? mapping.color : 'var(--line)'} stroke-dasharray={selected ? undefined : '4 3'} />
            <text x={x + w / 2} y="241" text-anchor="middle" class="boxtitle">{mapping.id.toUpperCase()}</text>
          </g>
        {/each}
        <g data-shape-check data-state={phase === 7 ? 'mismatch' : phase === 0 ? 'idle' : phase % 2 === 1 ? 'checking' : 'copying'}>
          {#if phase === 0}
            <text x="14" y="266" class="mono">weight_loader(param, tensor, shard_id)</text>
          {:else if phase === 7}
            <text x="14" y="264" class="mono">K_bad [{fmt(LOAD_MODEL_BAD_K_ROWS)}×{fmt(LOAD_MODEL_INPUT_SIZE)}] ≠ [{fmt(LOAD_MODEL_KV_OUTPUT_SIZE)}×{fmt(LOAD_MODEL_INPUT_SIZE)}]</text>
            <text x="14" y="280" class="small">{t('separate bad input · AssertionError · no copy_', '独立错误输入 · AssertionError · 不调用 copy_')}</text>
          {:else}
            {#each LOAD_MODEL_QKV_MAPPING as mapping}
              {#if phase === selectionPhase(mapping.index)}
                <text x="14" y="266" class="mono">{mapping.id.toUpperCase()} narrow(0, {fmt(mapping.startRow)}, {fmt(mapping.outputSize)}) · shapes ✓</text>
              {:else if phase === copiedPhase(mapping.index)}
                <text x="14" y="266" class="mono">{mapping.id.toUpperCase()} copy_ → rows {fmt(mapping.startRow)}–{fmt(mapping.endRow - 1)}</text>
              {/if}
            {/each}
          {/if}
        </g>
        <g data-copy-summary data-state={phase >= 6 ? 'all-copied' : 'copying'}>
          {#each LOAD_MODEL_COPY_SAMPLES as sample}
            {@const copied = phase >= copiedPhase(sample.index)}
            <text x="14" y={298 + sample.index * 16} class="mono" data-copy-ledger={sample.id} data-state={copied ? 'copied' : 'waiting'}>{copied ? `${sample.id.toUpperCase()} → qkv[${fmt(sample.startRow)},0:${sample.values.length}] = ${valueList(sample.values)}` : `${sample.id.toUpperCase()} → rows ${fmt(sample.startRow)}–${fmt(sample.endRow - 1)} · ${t('waiting', '等待')}`}</text>
          {/each}
        </g>
      {/if}
      {/if}
      {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">SGLang {LOAD_MODEL_SGLANG_COMMIT.slice(0, 7)} · {t(cur.sourceNote.en, cur.sourceNote.zh)}</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? (step === 0 ? t(`SGLang ${LOAD_MODEL_SGLANG_COMMIT.slice(0, 7)} · constructed accounts · no model run`, `SGLang ${LOAD_MODEL_SGLANG_COMMIT.slice(0, 7)} · 构造账 · 未运行模型`) : step === 1 ? t('each real match writes immediately · no model run', '每次匹配立即写入 · 未运行模型') : t('constructed markers · no model run', '构造标记值 · 未运行模型')) : t(cur.footnote.en, cur.footnote.zh)}</text>
    </svg>
  </div>
  <StepControls {step} total={scenes.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 19px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .action { font-size: 14px; font-weight: 650; fill: var(--fg); }
  .boxtitle { font-size: 12px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .total { font-size: 13px; font-weight: 700; fill: var(--fg); }
  .note { font-size: 13px; fill: var(--fg); }
  @media (max-width: 600px) {
    .canvas > svg { max-height: 350px; }
    .title { font-size: 17px; }
    .label { font-size: 10.5px; }
    .action { font-size: 11px; }
    .boxtitle { font-size: 10.5px; }
    .mono { font-size: 10.5px; }
    .small { font-size: 10.5px; }
    .total { font-size: 11.5px; }
  }
  @media (max-width: 600px) {
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
