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
    caption: `Prefix maximum groups requests that share a beginning. Here it leaves one worker with ${N.ROUTE_PREFIX_MAX_DECODE[0]} decode units and the other with ${N.ROUTE_PREFIX_MAX_DECODE[1]}.`,
    captionZh: `prefix maximum 把相同开头分给同一 worker。两边 decode 量是 ${N.ROUTE_PREFIX_MAX_DECODE[0]} 和 ${N.ROUTE_PREFIX_MAX_DECODE[1]}。`,
    title: 'The same beginning can cluster long answers',
    titleZh: '相同开头可能把长回答聚到一起',
    mobileTitle: 'prefix maximum: long decodes',
    mobileTitleZh: '相同开头可能聚起长回答',
    subtitle: 'prefix maximum = requests with the same beginning go to one worker',
    subtitleZh: 'prefix maximum = 开头相同的请求去同一个 worker',
    mobileSubtitle: 'same beginning → same worker',
    mobileSubtitleZh: '相同开头 → 同一 worker',
    foot: 'Constructed request lengths and token counts, not hardware timings.',
    footZh: '请求长度和 token 数都是构造值，不是硬件耗时。',
    mobileFoot: 'Constructed values, not hardware timings.',
    mobileFootZh: '构造数值，不是硬件耗时。',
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
  const PHASE_COUNTS = [5];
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
  const H = $derived(phone ? [790][step] : [560][step]);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 36} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 18 : 36} y="55" class="label">{phone ? t(cur.mobileSubtitle, cur.mobileSubtitleZh) : t(cur.subtitle, cur.subtitleZh)}</text>
      {#if step === 0 && !phone}
        <g opacity={phase === 0 ? 1 : 0} class="reveal">
          <text x="40" y="80" class="small strong">A1–A4 · {t('same 6-token beginning', '开头同为 6 个 token')}</text>
          <text x="380" y="80" class="small strong">B1–B4 · {t('same 6-token beginning', '开头同为 6 个 token')}</text>
          {#each Array.from({ length: N.ROUTE_REQUESTS_PER_GROUP }, (_, i) => i) as i}
            <rect x={40 + i * 80} y="94" width="70" height="52" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x={75 + i * 80} y="115" text-anchor="middle" class="small strong">A{i + 1}</text>
            <text x={75 + i * 80} y="136" text-anchor="middle" class="tiny">{N.ROUTE_LONG_DECODE} decode</text>
            <rect x={380 + i * 80} y="94" width="70" height="52" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x={415 + i * 80} y="115" text-anchor="middle" class="small strong">B{i + 1}</text>
            <text x={415 + i * 80} y="136" text-anchor="middle" class="tiny">{N.ROUTE_SHORT_DECODE} decode</text>
          {/each}
        </g>
        {#each [
          { x: 40, worker: 'worker 0', names: 'A1 · A2 · A3 · A4', each: N.ROUTE_LONG_DECODE, total: N.ROUTE_PREFIX_MAX_DECODE[0], show: 1 },
          { x: 380, worker: 'worker 1', names: 'B1 · B2 · B3 · B4', each: N.ROUTE_SHORT_DECODE, total: N.ROUTE_PREFIX_MAX_DECODE[1], show: 2 },
        ] as row}
          <g opacity={phase >= row.show ? 1 : 0} class="reveal" data-worker={row.worker}>
            <rect x={row.x} y="180" width="300" height="190" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x={row.x + 20} y="207" class="small strong">{row.worker}</text>
            <text x={row.x + 20} y="234" class="tiny">{row.names}</text>
            <text x={row.x + 20} y="263" class="result">{N.ROUTE_REQUESTS_PER_GROUP} × {row.each} = {row.total} decode</text>
            <rect x={row.x + 20} y="278" width={row.total * 7} height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            {#if phase >= 3}
              <text x={row.x + 20} y="323" class="result">prefill = {N.ROUTE_SHARED_PREFIX_TOKENS} + {N.ROUTE_REQUESTS_PER_GROUP}×{N.ROUTE_UNIQUE_PROMPT_TOKENS} = {N.ROUTE_PREFIX_MAX_PREFILL_PER_WORKER}</text>
              <rect x={row.x + 20} y="338" width={N.ROUTE_PREFIX_MAX_PREFILL_PER_WORKER * 7} height="18" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
            {/if}
          </g>
        {/each}
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <rect x="40" y="398" width="640" height="82" rx="12" fill="var(--panel)" stroke="var(--line)" />
          <text x="360" y="428" text-anchor="middle" class="result">finish = max({N.ROUTE_PREFIX_MAX_DECODE[0]}, {N.ROUTE_PREFIX_MAX_DECODE[1]}) = {N.ROUTE_PREFIX_MAX_MAKESPAN}</text>
          <text x="360" y="458" text-anchor="middle" class="result">worker 1 idle = {N.ROUTE_PREFIX_MAX_MAKESPAN} − {N.ROUTE_PREFIX_MAX_DECODE[1]} = {N.ROUTE_PREFIX_MAX_IDLE}</text>
        </g>
        <rect x="130" y="505" width="12" height="12" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="150" y="516" class="tiny">decode</text>
        <rect x="260" y="505" width="12" height="12" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="280" y="516" class="tiny">prefill</text>
        <line x1="405" y1="511" x2="430" y2="511" stroke="var(--line)" stroke-dasharray="4 3" />
        <text x="440" y="516" class="tiny">idle</text>
      {:else if step === 0}
        <g opacity={phase === 0 ? 1 : 0} class="reveal">
          <text x="25" y="78" class="tiny strong">A1–A4 · {t('same beginning', '相同开头')}</text>
          <text x="25" y="158" class="tiny strong">B1–B4 · {t('same beginning', '相同开头')}</text>
          {#each Array.from({ length: N.ROUTE_REQUESTS_PER_GROUP }, (_, i) => i) as i}
            <rect x={25 + i * 65} y="90" width="58" height="48" rx="7" fill="var(--bg)" stroke="var(--line)" />
            <text x={54 + i * 65} y="109" text-anchor="middle" class="tiny strong">A{i + 1}</text>
            <text x={54 + i * 65} y="128" text-anchor="middle" class="tiny">{N.ROUTE_LONG_DECODE} decode</text>
            <rect x={25 + i * 65} y="170" width="58" height="48" rx="7" fill="var(--bg)" stroke="var(--line)" />
            <text x={54 + i * 65} y="189" text-anchor="middle" class="tiny strong">B{i + 1}</text>
            <text x={54 + i * 65} y="208" text-anchor="middle" class="tiny">{N.ROUTE_SHORT_DECODE} decode</text>
          {/each}
        </g>
        {#each [
          { y: 240, worker: 'worker 0', names: 'A1 · A2 · A3 · A4', each: N.ROUTE_LONG_DECODE, total: N.ROUTE_PREFIX_MAX_DECODE[0], show: 1 },
          { y: 415, worker: 'worker 1', names: 'B1 · B2 · B3 · B4', each: N.ROUTE_SHORT_DECODE, total: N.ROUTE_PREFIX_MAX_DECODE[1], show: 2 },
        ] as row}
          <g opacity={phase >= row.show ? 1 : 0} class="reveal" data-worker={row.worker}>
            <rect x="20" y={row.y} width="260" height="155" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="35" y={row.y + 25} class="small strong">{row.worker}</text>
            <text x="35" y={row.y + 49} class="tiny">{row.names}</text>
            <text x="35" y={row.y + 75} class="result">{N.ROUTE_REQUESTS_PER_GROUP} × {row.each} = {row.total} decode</text>
            <rect x="35" y={row.y + 86} width={row.total * 7} height="15" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            {#if phase >= 3}
              <text x="35" y={row.y + 125} class="result">prefill = {N.ROUTE_SHARED_PREFIX_TOKENS} + {N.ROUTE_REQUESTS_PER_GROUP}×{N.ROUTE_UNIQUE_PROMPT_TOKENS} = {N.ROUTE_PREFIX_MAX_PREFILL_PER_WORKER}</text>
              <rect x="35" y={row.y + 134} width={N.ROUTE_PREFIX_MAX_PREFILL_PER_WORKER * 7} height="14" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
            {/if}
          </g>
        {/each}
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <rect x="20" y="600" width="260" height="80" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x="150" y="630" text-anchor="middle" class="result">finish = max({N.ROUTE_PREFIX_MAX_DECODE[0]}, {N.ROUTE_PREFIX_MAX_DECODE[1]}) = {N.ROUTE_PREFIX_MAX_MAKESPAN}</text>
          <text x="150" y="658" text-anchor="middle" class="result">idle = {N.ROUTE_PREFIX_MAX_MAKESPAN} − {N.ROUTE_PREFIX_MAX_DECODE[1]} = {N.ROUTE_PREFIX_MAX_IDLE}</text>
        </g>
        <rect x="38" y="710" width="12" height="12" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="56" y="721" class="tiny">decode</text>
        <rect x="128" y="710" width="12" height="12" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="146" y="721" class="tiny">prefill</text>
        <line x1="220" y1="716" x2="240" y2="716" stroke="var(--line)" stroke-dasharray="4 3" />
        <text x="247" y="721" class="tiny">idle</text>
      {/if}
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
  .result { font-family: var(--mono); font-size: 14px; font-weight: 650; fill: var(--fg); }
  .reveal { transition: opacity 400ms; }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .tiny { font-size: 11px; }
    .result { font-size: 12px; }
  }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
