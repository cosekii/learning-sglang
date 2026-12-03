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
    caption: `Two constructed calls take ${N.PARALLEL_TOOLS.aMs} ms and ${N.PARALLEL_TOOLS.bMs} ms. Serial waits ${N.PARALLEL_TOOLS.serialMs} ms; ideal overlap waits ${N.PARALLEL_TOOLS.overlappedMs} ms.`,
    captionZh: `两个构造调用分别耗时 ${N.PARALLEL_TOOLS.aMs} 和 ${N.PARALLEL_TOOLS.bMs} ms。串行等待 ${N.PARALLEL_TOOLS.serialMs} ms，理想并行等待 ${N.PARALLEL_TOOLS.overlappedMs} ms。`,
    title: 'Two independent calls can share the wait', titleZh: '两个独立调用可以共享等待',
    mobileTitle: '200 ms serial · 120 ms overlapped', mobileTitleZh: '串行 200 ms · 并行 120 ms',
    foot: 'Constructed times · zero scheduling overhead · not a benchmark.', footZh: '构造时长 · 调度开销为 0 · 不是实测。',
    mobileFoot: 'Constructed · zero overhead · not measured.', mobileFootZh: '构造例 · 开销为 0 · 未实测。',
    phaseCount: 4, desktopH: 500, phoneH: 640,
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
  const PHASE_MS = 1100, REST_MS = 2800;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = steps[step].phaseCount;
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
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  const barX = $derived(phone ? 66 : 154);
  const timeScale = $derived(phone ? 0.9 : 2.2);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <defs>
        <marker id="parallel-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" /></marker>
      </defs>
      <text x={phone ? 18 : 36} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
        <text x={phone ? 18 : 36} y="58" class="label">{t('Both panels use the same time scale.', '两个面板使用相同的时间刻度。')}</text>
        <text x={phone ? 18 : 36} y={phone ? 100 : 92} class="small strong">SERIAL · {t('constructed comparison', '构造对照')}</text>
        <text x={phone ? 18 : 36} y={phone ? 130 : 122} class="tiny">A · 120 ms</text>
        <rect data-serial-a x={barX} y={phone ? 110 : 104} width={N.PARALLEL_TOOLS.aMs * timeScale} height="26" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          <text x={phone ? 18 : 36} y={phone ? 180 : 172} class="tiny">B · 80 ms</text>
          <rect data-serial-b x={barX + N.PARALLEL_TOOLS.aMs * timeScale} y={phone ? 160 : 154} width={N.PARALLEL_TOOLS.bMs * timeScale} height="26" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={W / 2} y={phone ? 220 : 214} text-anchor="middle" class="result">120 + 80 = {N.PARALLEL_TOOLS.serialMs} ms</text>
        </g>
        <line x1={barX} y1={phone ? 196 : 188} x2={barX + N.PARALLEL_TOOLS.serialMs * timeScale} y2={phone ? 196 : 188} stroke="var(--line)" />
        <text x={barX} y={phone ? 244 : 238} class="tiny">0</text>
        <text x={barX + N.PARALLEL_TOOLS.serialMs * timeScale} y={phone ? 244 : 238} text-anchor="end" class="tiny">200 ms</text>

        <text x={phone ? 18 : 36} y={phone ? 292 : 282} class="small strong">IDEAL OVERLAP · {t('constructed comparison', '构造对照')}</text>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text x={phone ? 18 : 36} y={phone ? 322 : 312} class="tiny">A · 120 ms</text>
          <rect data-overlap-a x={barX} y={phone ? 302 : 294} width={N.PARALLEL_TOOLS.aMs * timeScale} height="26" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text x={phone ? 18 : 36} y={phone ? 372 : 362} class="tiny">B · 80 ms</text>
          <rect data-overlap-b x={barX} y={phone ? 352 : 344} width={N.PARALLEL_TOOLS.bMs * timeScale} height="26" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={W / 2} y={phone ? 414 : 406} text-anchor="middle" class="result">max(120, 80) = {N.PARALLEL_TOOLS.overlappedMs} ms</text>
          <text x={W / 2} y={phone ? 452 : 444} text-anchor="middle" class="small strong">200 − 120 = {N.PARALLEL_TOOLS.savedMs} ms {t('between finishes', '完成时刻之差')}</text>
        </g>
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small">{t('Next: which line starts both calls?', '下一步：哪一行代码让两个调用一起开始？')}</text>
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
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  .reveal { transition: opacity 400ms; }
  @media (min-width: 601px) { .footnote { font-size: 14px; } }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .result { font-size: 13px; }
  }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
