<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import * as N from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: `Three answers contain ${N.GAE_BATCH.realCells} real tokens. A ${N.GAE_BATCH.B} × ${N.GAE_BATCH.T} batch reserves ${N.GAE_BATCH.batchCells} cells.`,
    captionZh: `三条回答有 ${N.GAE_BATCH.realCells} 个真实 token。${N.GAE_BATCH.B} × ${N.GAE_BATCH.T} 批次有 ${N.GAE_BATCH.batchCells} 格，多出 ${N.GAE_BATCH.responsePads} 格。`,
    title: 'Uneven answers add three padding cells', titleZh: '不等长回答多出 3 个填充格',
    mobileTitle: '9 real + 3 pad = 12 cells', mobileTitleZh: '9 真实 + 3 填充 = 12 格',
    foot: 'Constructed example; cell counts are per input tensor.', footZh: '构造例；格子数按单个输入 tensor 计算。',
    mobileFoot: 'Constructed; counts per input tensor.', mobileFootZh: '构造例；按单个输入 tensor 计数。',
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
  const PHASE_COUNTS = [4];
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
  const H = $derived(phone ? 650 : 500);
  const gridX = $derived(phone ? 42 : 62);
  const gridY = $derived(phone ? 150 : 130);
  const cellW = $derived(phone ? 52 : 96);
  const rowH = $derived(phone ? 68 : 76);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 36} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 18 : 36} y="57" class="label">{t('Each blue cell is one real response token.', '每个蓝格是一个真实回答 token。')}</text>
      <rect x={phone ? 18 : 36} y="76" width="14" height="14" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 40 : 58} y="87" class="tiny">{t('blue = real token', '蓝 = 真实 token')}</text>
      {#if phase >= 2}
        <rect x={phone ? 156 : 210} y="76" width="14" height="14" rx="3" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="3 2" />
        <text x={phone ? 178 : 232} y="87" class="tiny">{t('grey = added padding', '灰 = 后补的填充格')}</text>
      {/if}

      <text x={gridX} y={gridY - (phone ? 30 : 18)} class="tiny">{t('token position →', 'token 位置 →')}</text>
      {#each N.GAE_BATCH.rows as row, r}
        {@const offset = phase >= 1 ? 0 : r * 18}
        <g style={`transform: translateX(${offset}px)`} class="align-row">
          <text x={phone ? gridX : gridX - 12} y={phone ? gridY + r * rowH - 8 : gridY + r * rowH + 31} text-anchor={phone ? 'start' : 'end'} class="small strong">{row.id} · L={row.length}</text>
          {#each row.rewards as _, c}
            <rect data-real-cell={`${row.id}-${c}`} x={gridX + c * cellW} y={gridY + r * rowH} width={cellW - 8} height="48" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={gridX + c * cellW + (cellW - 8) / 2} y={gridY + r * rowH + 30} text-anchor="middle" class="small strong">{row.id}{c}</text>
          {/each}
          {#if phase >= 2}
            {#each Array(N.GAE_BATCH.T - row.length) as _, p}
              <rect data-pad-cell={`${row.id}-${row.length + p}`} x={gridX + (row.length + p) * cellW} y={gridY + r * rowH} width={cellW - 8} height="48" rx="7" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="4 3" class="reveal" />
            {/each}
          {/if}
        </g>
      {/each}
      {#if phase >= 1}
        <line x1={gridX} y1={gridY + 3 * rowH + 7} x2={gridX + 4 * cellW - 8} y2={gridY + 3 * rowH + 7} stroke="var(--fg)" />
        <text x={gridX + 2 * cellW - 4} y={gridY + 3 * rowH + 28} text-anchor="middle" class="tiny">T = max(2, 3, 4) = {N.GAE_BATCH.T}</text>
      {/if}

      {#if phase >= 3}
        <g class="reveal" data-cell-counts="9+3=12">
          {#if !phone}
            <text x="510" y="140" class="small strong">{t('one input tensor', '单个输入 tensor')}</text>
            <text x="510" y="178" class="mono">B × T = 3 × 4 = {N.GAE_BATCH.batchCells}</text>
            <text x="510" y="216" class="mono">real = 2 + 3 + 4 = {N.GAE_BATCH.realCells}</text>
            <text x="510" y="254" class="mono">pad = 12 − 9 = {N.GAE_BATCH.responsePads}</text>
            <rect x="495" y="286" width="190" height="70" rx="11" fill="var(--panel)" stroke="var(--line)" />
            <text x="590" y="316" text-anchor="middle" class="result">9 + 3 = 12</text>
            <text x="590" y="340" text-anchor="middle" class="tiny">{t('real + padding', '真实 + 填充')}</text>
          {:else}
            <text x="150" y="405" text-anchor="middle" class="small strong">{t('one input tensor', '单个输入 tensor')}</text>
            <text x="150" y="440" text-anchor="middle" class="mono">B × T = 3 × 4 = {N.GAE_BATCH.batchCells}</text>
            <text x="150" y="475" text-anchor="middle" class="mono">real = 2 + 3 + 4 = {N.GAE_BATCH.realCells}</text>
            <text x="150" y="510" text-anchor="middle" class="mono">pad = 12 − 9 = {N.GAE_BATCH.responsePads}</text>
            <rect x="45" y="540" width="210" height="58" rx="11" fill="var(--panel)" stroke="var(--line)" />
            <text x="150" y="576" text-anchor="middle" class="result">9 {t('real', '真实')} + 3 {t('pad', '填充')} = 12</text>
          {/if}
        </g>
      {/if}
      <text x={W / 2} y={H - 40} text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>{t('Next: what fills the empty cells?', '下一步：空格里填什么？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(cur.mobileFoot, cur.mobileFootZh) : t(cur.foot, cur.footZh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .tiny { font-size: 11px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .mono, .result { font-family: var(--mono); font-size: 13px; font-weight: 650; fill: var(--fg); }
  .result { font-size: 15px; }
  .align-row { transition: transform 700ms; }
  .reveal { transition: opacity 400ms; }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .tiny { font-size: 11px; }
    .mono, .result { font-size: 12px; }
  }
  @media (prefers-reduced-motion: reduce) { .align-row, .reveal { transition: none; } }
</style>
