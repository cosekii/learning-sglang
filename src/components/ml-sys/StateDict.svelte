<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { LOAD_MODEL_BF16_BYTES, LOAD_MODEL_BYTES_PER_MIB, LOAD_MODEL_TOTAL_MIB, STATE_DICT_ENTRIES, STATE_DICT_ENTRY_COUNT, STATE_DICT_LAYER, STATE_DICT_TOTAL_VALUES, STATE_DICT_TOTAL_BYTES, STATE_DICT_TOTAL_MIB, STATE_DICT_QKV_RATIO } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const fmt = (value: number) => value.toLocaleString('en-US');
  const mib = (value: number) => {
    const [whole, fraction] = String(value).split('.');
    return `${fmt(Number(whole))}${fraction ? `.${fraction}` : ''}`;
  };
  const caption = `The 147-name sum is ${mib(STATE_DICT_TOTAL_MIB)} MiB. It is about ${STATE_DICT_QKV_RATIO.toFixed(0)} times one layer's QKV tensors.`;
  const captionZh = `state_dict 的 147 项合计 ${mib(STATE_DICT_TOTAL_MIB)} MiB，约是一层 QKV 的 ${STATE_DICT_QKV_RATIO.toFixed(0)} 倍。`;
  const actions = [
    { en: 'The first entry maps token IDs to vectors.', zh: '第一项把 token ID 映射成向量。' },
    { en: `Sixteen layers contribute ${STATE_DICT_LAYER.count * STATE_DICT_LAYER.entriesPerLayer} names and most values.`, zh: `16 层贡献 ${STATE_DICT_LAYER.count * STATE_DICT_LAYER.entriesPerLayer} 个名字和大部分值。` },
    { en: 'The final norm adds 2,048 scale values.', zh: '最后的 norm 增加 2,048 个缩放值。' },
    { en: 'lm_head adds another vocabulary-shaped name.', zh: 'lm_head 又加入一个词表形状的名字。' },
    { en: `The ${STATE_DICT_ENTRY_COUNT}-name sum is ${mib(STATE_DICT_TOTAL_MIB)} MiB.`, zh: `${STATE_DICT_ENTRY_COUNT} 个名字的总和是 ${mib(STATE_DICT_TOTAL_MIB)} MiB。` },
    { en: 'Do all 147 names own separate storage?', zh: '147 个名字都有独立存储吗？' },
  ];
  const noteLines = [
    { en: 'state_dict = named number tables · recall: norm = scale vector', zh: 'state_dict = 有名字的数字表 · 回顾：norm = 缩放向量' },
    { en: 'recall: MLP = token-vector math · middle width 8,192', zh: '回顾：MLP = token 向量计算 · 中间宽度 8,192' },
  ];
  const role = (id: string) => id === 'embedding' ? t('token ID → vector', 'token ID → 向量')
    : id === 'layers' ? t('repeated model blocks', '重复的模型块')
    : id === 'norm' ? t('final scale values', '最后的缩放值')
    : t('recall: vector → vocabulary scores', '回顾：向量 → 词表分数');

  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q === 1) step = 0;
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
    if (reduceMotion) { phase = actions.length - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      timers.length = 0;
      phase = 0;
      for (let i = 1; i < actions.length; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = actions.length * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const current = $derived(actions[Math.min(phase, actions.length - 1)]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? 368 : 560);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={actions.length - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? captionZh : caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 230 : 640} y={10} />{/if}
      <text x={phone ? 14 : 20} y="32" class="title">{phone ? t('Whole state_dict', '整个 state_dict') : t('The whole state_dict, name by name', '整个 state_dict，按名字逐项求和')}</text>
      <text x={phone ? 14 : 20} y={phone ? 48 : 52} class="label">{phone ? t('state_dict = named tables · recall: norm = scale vector', 'state_dict = 数字表 · 回顾：norm = 缩放向量') : t(noteLines[0].en, noteLines[0].zh)}</text>
      <text x={phone ? 14 : 20} y={phone ? 64 : 68} class="label">{t(noteLines[1].en, noteLines[1].zh)}</text>
      {#if phone && phase >= 5}
        <g data-storage-question data-state="open"><text x="14" y={phone ? 82 : 86} class="action">{t(current.en, current.zh)}</text></g>
      {:else}
        <text x={phone ? 14 : 20} y={phone ? 82 : 86} class="action">{t(current.en, current.zh)}</text>
      {/if}

      {#if !phone}
        <rect x="20" y="96" width="680" height="180" rx="12" fill="var(--panel)" stroke="var(--line)" />
        <rect x="30" y="108" width="10" height="10" rx="2" fill="var(--accent)" />
        <text x="46" y="116" class="boxtitle">STATE_DICT · BLUE = COUNTED</text>
        <text x="684" y="116" text-anchor="end" class="small">Ch. 41 Step 1 · QKV = {LOAD_MODEL_TOTAL_MIB} MiB</text>
        {#each STATE_DICT_ENTRIES as entry}
          {@const y = 126 + entry.index * 36}
          {@const counted = phase >= entry.index}
          <g data-state-entry={entry.id} data-state={counted ? 'counted' : 'waiting'}>
            <rect x="30" {y} width="660" height="34" rx="7" fill="var(--bg)" stroke={counted ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === entry.index ? 2 : 1} stroke-dasharray={counted ? undefined : '4 3'} />
            {#if counted}
              <text x="40" y={y + 11} class="boxtitle">{entry.name}</text>
              <text x="40" y={y + 29} class="small">{role(entry.id)} · {entry.entries} {entry.entries === 1 ? t('entry', '项') : t('entries', '项')}</text>
              <text x="680" y={y + 11} text-anchor="end" class="mono">{entry.shape}</text>
              <text x="680" y={y + 29} text-anchor="end" class="mono">{fmt(entry.values)} values · {fmt(entry.bytes)} B = {mib(entry.mib)} MiB</text>
            {:else}
              <text x="40" y={y + 22} class="small">{t('waiting for the next entry', '等待下一项')}</text>
            {/if}
          </g>
        {/each}

        <rect x="20" y="288" width="410" height="146" rx="11" fill="var(--panel)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase >= 1 ? undefined : '4 3'} />
        <g data-layer-breakdown data-state={phase >= 1 ? 'derived' : 'waiting'}>
          <text x="36" y="306" class="boxtitle">{t('ONE MODEL BLOCK → 16', '一个模型块 → 16 层')}</text>
          {#if phase >= 1}
            <text x="36" y="326" class="mono">QKV = (2,048+512+512) × 2,048 = {fmt(STATE_DICT_LAYER.qkvValues)}</text>
            <text x="36" y="346" class="mono">O (attention output) = 2,048 × 2,048 = {fmt(STATE_DICT_LAYER.oValues)}</text>
            <text x="36" y="366" class="mono">MLP = 3 × 2,048 × 8,192 = {fmt(STATE_DICT_LAYER.mlpValues)}</text>
            <text x="36" y="386" class="mono">2 norms (scales) = 2 × 2,048 = {fmt(STATE_DICT_LAYER.normValues)}</text>
            <text x="36" y="406" class="total">sum = {fmt(STATE_DICT_LAYER.values)} values / layer</text>
            <text x="36" y="426" class="mono">16 × {fmt(STATE_DICT_LAYER.values)} = {fmt(STATE_DICT_LAYER.totalValues)} values</text>
          {:else}
            <text x="36" y="350" class="total">one layer = ?</text>
            <text x="36" y="376" class="small">{t('QKV is already known from Ch. 41.', 'QKV 已在第 41 章算出。')}</text>
          {/if}
        </g>

        <rect x="444" y="288" width="256" height="146" rx="11" fill="var(--panel)" stroke={phase >= 4 ? 'var(--fg)' : 'var(--line)'} stroke-dasharray={phase >= 4 ? undefined : '4 3'} />
        <g data-entry-total data-state={phase >= 4 ? 'summed' : 'waiting'}>
          <text x="460" y="306" class="boxtitle">{t('ENTRY SUM', '逐项总和')}</text>
          {#if phase >= 4}
            <text x="460" y="326" class="total">{STATE_DICT_ENTRY_COUNT} entries</text>
            <text x="460" y="346" class="mono">1 + (16 × 9) + 1 + 1</text>
            <text x="460" y="366" class="mono">{fmt(STATE_DICT_TOTAL_VALUES)} values</text>
            <text x="460" y="386" class="mono">× {LOAD_MODEL_BF16_BYTES} B = {fmt(STATE_DICT_TOTAL_BYTES)} B</text>
            <text x="460" y="406" class="mono">÷ {fmt(LOAD_MODEL_BYTES_PER_MIB)} B / MiB</text>
            <text x="460" y="426" class="total">= {mib(STATE_DICT_TOTAL_MIB)} MiB</text>
          {:else}
            <text x="460" y="350" class="total">entry sum = ?</text>
            <text x="460" y="376" class="small">{t('Count every name first.', '先数完每个名字。')}</text>
          {/if}
        </g>

        {#if phase >= 5}
          <g data-storage-question data-state="open">
            <rect x="20" y="440" width="680" height="72" rx="10" fill="var(--panel)" stroke="var(--fg)" stroke-dasharray="5 3" />
            <text x="38" y="460" class="mono">entry sum = 262,668,288 + 973,144,064 + 2,048 + 262,668,288</text>
            <text x="38" y="482" class="total">{mib(STATE_DICT_TOTAL_MIB)} ÷ {LOAD_MODEL_TOTAL_MIB} ≈ {STATE_DICT_QKV_RATIO.toFixed(2)}× one layer's QKV</text>
            <text x="38" y="504" class="small">{t(`${STATE_DICT_ENTRY_COUNT} names counted. Do they all own separate storage?`, `已计入 ${STATE_DICT_ENTRY_COUNT} 个名字。它们各自拥有独立存储吗？`)}</text>
          </g>
        {/if}
      {:else}
        <rect x="12" y="92" width="276" height="136" rx="10" fill="var(--panel)" stroke="var(--line)" />
        <rect x="20" y="97" width="8" height="8" rx="2" fill="var(--accent)" />
        <text x="34" y="104" class="boxtitle">{phase >= 5 ? `${mib(STATE_DICT_TOTAL_MIB)} ÷ ${LOAD_MODEL_TOTAL_MIB} ≈ ${STATE_DICT_QKV_RATIO.toFixed(2)}×` : 'STATE_DICT · BLUE = COUNTED'}</text>
        {#each STATE_DICT_ENTRIES as entry}
          {@const y = 110 + entry.index * 28}
          {@const counted = phase >= entry.index}
          <g data-state-entry={entry.id} data-state={counted ? 'counted' : 'waiting'}>
            <rect x="16" {y} width="268" height="28" rx="5" fill="var(--bg)" stroke={counted ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === entry.index ? 2 : 1} stroke-dasharray={counted ? undefined : '4 3'} />
            {#if counted}
              <text x="22" y={y + 10} class="boxtitle">{entry.phoneName}</text>
              {#if entry.id === 'layers'}
                <text x="22" y={y + 24} class="mono">{fmt(entry.values)} values · {mib(entry.mib)} MiB</text>
              {:else}
                <text x="22" y={y + 24} class="mono">{fmt(entry.values)}={entry.shape.replaceAll(' ', '')}·{mib(entry.mib)} MiB</text>
              {/if}
            {:else}
              <text x="22" y={y + 18} class="small">{t('waiting', '等待')}</text>
            {/if}
          </g>
        {/each}

        <rect x="12" y="232" width="276" height="72" rx="8" fill="var(--panel)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase >= 1 ? undefined : '4 3'} />
        <g data-layer-breakdown data-state={phase >= 1 ? 'derived' : 'waiting'}>
          {#if phase >= 1}
            <text x="20" y="242" class="mono">QKV=(2,048+512+512)×2,048={fmt(STATE_DICT_LAYER.qkvValues)}</text>
            <text x="20" y="256" class="mono">O(attention output)=2,048×2,048={fmt(STATE_DICT_LAYER.oValues)}</text>
            <text x="20" y="270" class="mono">MLP=3×2,048×8,192={fmt(STATE_DICT_LAYER.mlpValues)}</text>
            <text x="20" y="284" class="mono">norms(scales)=2×2,048={fmt(STATE_DICT_LAYER.normValues)}</text>
            <text x="20" y="298" class="mono">sum={fmt(STATE_DICT_LAYER.values)}×16={fmt(STATE_DICT_LAYER.totalValues)}</text>
          {:else}
            <text x="20" y="270" class="total">one layer = ?</text>
          {/if}
        </g>

        <rect x="12" y="308" width="276" height="40" rx="8" fill="var(--panel)" stroke={phase >= 4 ? 'var(--fg)' : 'var(--line)'} stroke-dasharray={phase >= 4 ? undefined : '4 3'} />
        <g data-entry-total data-state={phase >= 4 ? 'summed' : 'waiting'}>
          {#if phase >= 4}
            <text x="20" y="316" class="mono">1+(16×9)+1+1={STATE_DICT_ENTRY_COUNT}</text>
            <text x="168" y="316" class="mono">{fmt(STATE_DICT_TOTAL_VALUES)} values</text>
            <text x="20" y="330" class="mono">×{LOAD_MODEL_BF16_BYTES} B={fmt(STATE_DICT_TOTAL_BYTES)} B</text>
            <text x="20" y="344" class="mono">÷{fmt(LOAD_MODEL_BYTES_PER_MIB)}={mib(STATE_DICT_TOTAL_MIB)} MiB</text>
          {:else}
            <text x="20" y="332" class="total">entry sum = ?</text>
          {/if}
        </g>
      {/if}

      {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">Awesome d1f309 · {t('name-by-name state_dict account', 'state_dict 按名字逐项求和')}</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('name sum · distinct storage unknown · VRAM unmeasured', '名字总和 · 独立存储未定 · VRAM 未测') : t('name sum · distinct storage and measured VRAM not established', '名字总和 · 未确定独立存储或实测 VRAM')}</text>
    </svg>
  </div>
  <StepControls {step} total={1} {caption} {captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 19px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .action { font-size: 14px; font-weight: 650; fill: var(--fg); }
  .boxtitle { font-size: 12px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .total { font-size: 13px; font-weight: 700; fill: var(--fg); }
  @media (max-width: 600px) {
    .canvas > svg { max-height: 358px; }
    .title { font-size: 17px; }
    .label { font-size: 10.5px; }
    .action { font-size: 11px; }
    .boxtitle { font-size: 10.5px; }
    .mono { font-size: 10.5px; }
    .small { font-size: 10.5px; }
    .total { font-size: 11px; }
  }
  @media (max-width: 600px) {
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
