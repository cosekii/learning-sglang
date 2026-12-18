<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { HY_SAMPLE_RATE, HY_TURN_SAMPLES, HY_SEGMENT_SAMPLES, HY_DECODE_INTERVAL_MS } from '../../omni/numbers';

  type Scene = 'timeline';
  type Step = {
    scene: Scene;
    caption: string;
    captionZh: string;
    title: string;
    titleZh: string;
    phoneTitle: string;
    phoneTitleZh: string;
    phases: readonly string[];
  };

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps: Step[] = [{
    scene: 'timeline',
    caption: 'A final-only request waits for all 51,200 samples. Hy-SimulMT can try after 25,600, then again at 51,200.',
    captionZh: '只等最终结果，要收满 51,200 个采样。收到 25,600 个可先试译，收满后再试。',
    title: 'TRY BEFORE THE SEGMENT CLOSES',
    titleZh: '在输入结束前先试译',
    phoneTitle: 'TRY BEFORE THE END',
    phoneTitleZh: '结束前先试译',
    phases: ['empty', 'final-only', 'first-partial', 'second-partial', 'question'],
  }];

  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  let phone = $state(false);
  let reducedMotion = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });

  const PHASE_MS = 1500, REST_MS = 2400;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = steps[step].phases.length;
    phase = 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reducedMotion = reduce;
    if (reduce) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = count * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });

  const finalPhase = $derived(cur.phases.length - 1);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? 400 : 460);
  const fmt = (n: number) => n.toLocaleString('en-US');
  const finalSamples = $derived(phase >= 1 ? HY_SEGMENT_SAMPLES : 0);
  const partialSamples = $derived(phase >= 3 ? HY_SEGMENT_SAMPLES : phase >= 2 ? HY_TURN_SAMPLES : 0);
  const partialRequestCount = $derived(phase >= 3 ? 2 : phase >= 2 ? 1 : 0);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} data-final-samples={finalSamples} data-partial-samples={partialSamples} data-partial-request-count={partialRequestCount}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      {#if cur.scene === 'timeline'}
        <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
        <text x={phone ? 18 : 30} y={phone ? 42 : 55} class="small">{t('partial = an attempt before input closes', 'partial = 输入结束前的一次尝试')}</text>
        <rect x={phone ? 18 : 30} y={phone ? 58 : 74} width={phone ? 264 : 660} height={phone ? 68 : 60} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 30 : 48} y={phone ? 82 : 99} class="code">{fmt(HY_SAMPLE_RATE)} samples/s × {HY_DECODE_INTERVAL_MS / 1000} s = {fmt(HY_TURN_SAMPLES)} samples</text>
        <text x={phone ? 30 : 48} y={phone ? 108 : 125} class="code">{fmt(HY_TURN_SAMPLES)} × 2 = {fmt(HY_SEGMENT_SAMPLES)} samples = 3.2 s</text>

        {#if !phone}
          <g data-panel="final-only">
            <rect x="30" y="150" width="660" height="108" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="48" y="174" class="small strong">{t('WITHOUT PARTIALS · teaching comparison', '不做 PARTIAL · 教学对照')}</text>
            <rect x="48" y="190" width="600" height="22" rx="5" fill="var(--bg)" stroke="var(--line)" />
            <rect data-final-audio x="48" y="190" width={600 * finalSamples / HY_SEGMENT_SAMPLES} height="22" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="48" y="230" class="tag">0</text>
            <text x="348" y="230" text-anchor="middle" class="tag">1.6 s</text>
            <text x="648" y="230" text-anchor="end" class="tag">3.2 s</text>
            <text x="48" y="250" class="code" opacity={phase >= 1 ? 1 : 0.2}>{phase >= 1 ? `request eligible · ${fmt(HY_SEGMENT_SAMPLES)} samples` : 'request: waiting'}</text>
          </g>
          <g data-panel="partials">
            <rect x="30" y="274" width="660" height="108" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="48" y="298" class="small strong">{t('WITH PARTIALS · same audio-time scale', '使用 PARTIAL · 同一把声音时间尺')}</text>
            <rect x="48" y="314" width="600" height="22" rx="5" fill="var(--bg)" stroke="var(--line)" />
            <rect data-partial-audio x="48" y="314" width={600 * partialSamples / HY_SEGMENT_SAMPLES} height="22" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="48" y="354" class="tag">0</text>
            <text x="348" y="354" text-anchor="middle" class="tag">1.6 s</text>
            <text x="648" y="354" text-anchor="end" class="tag">3.2 s</text>
            <text x="48" y="374" class="code" opacity={phase >= 2 ? 1 : 0.2}>{phase >= 3 ? `partial 1 at ${fmt(HY_TURN_SAMPLES)} · partial 2 at ${fmt(HY_SEGMENT_SAMPLES)}` : phase >= 2 ? `partial 1 eligible · ${fmt(HY_TURN_SAMPLES)} samples` : 'partials: waiting'}</text>
          </g>
          <rect x="30" y="392" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="48" y="402" class="tag">{t('blue = received audio', '蓝 = 已收到的声音')}</text>
          <text data-next-question="audio-positions" x="360" y="420" text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>{t('What fills one early request?', '一次提前请求装有什么？')}</text>
          <text x="360" y="450" text-anchor="middle" class="footnote">{t('Audio arrival only · decode time not measured', '只画声音到达 · 未测 decode 时间')}</text>
        {:else}
          <g data-panel="final-only">
            <rect x="18" y="140" width="264" height="94" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="28" y="160" class="small strong">{t('WITHOUT PARTIALS', '不做 PARTIAL')}</text>
            <rect x="28" y="174" width="244" height="18" rx="4" fill="var(--bg)" stroke="var(--line)" />
            <rect data-final-audio x="28" y="174" width={244 * finalSamples / HY_SEGMENT_SAMPLES} height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="28" y="207" class="tag">0</text>
            <text x="150" y="207" text-anchor="middle" class="tag">1.6 s</text>
            <text x="272" y="207" text-anchor="end" class="tag">3.2 s</text>
            <text x="28" y="226" class="code" opacity={phase >= 1 ? 1 : 0.2}>{phase >= 1 ? `request · ${fmt(HY_SEGMENT_SAMPLES)}` : 'request: waiting'}</text>
          </g>
          <g data-panel="partials">
            <rect x="18" y="244" width="264" height="94" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="28" y="264" class="small strong">{t('WITH PARTIALS · same scale', '使用 PARTIAL · 同一尺')}</text>
            <rect x="28" y="278" width="244" height="18" rx="4" fill="var(--bg)" stroke="var(--line)" />
            <rect data-partial-audio x="28" y="278" width={244 * partialSamples / HY_SEGMENT_SAMPLES} height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="28" y="311" class="tag">0</text>
            <text x="150" y="311" text-anchor="middle" class="tag">1.6 s</text>
            <text x="272" y="311" text-anchor="end" class="tag">3.2 s</text>
            <text x="28" y="330" class="code" opacity={phase >= 2 ? 1 : 0.2}>{phase >= 3 ? `partial 1: ${fmt(HY_TURN_SAMPLES)} · 2: ${fmt(HY_SEGMENT_SAMPLES)}` : phase >= 2 ? `partial 1 · ${fmt(HY_TURN_SAMPLES)}` : 'partials: waiting'}</text>
          </g>
          <rect x="18" y="348" width="9" height="9" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="33" y="357" class="tag">{t('blue = received audio', '蓝 = 已收到声音')}</text>
          <text data-next-question="audio-positions" x="150" y="370" text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>{t('What fills an early request?', '提前请求装什么？')}</text>
          <text x="150" y="394" text-anchor="middle" class="footnote">{t('audio arrival · no decode timing', '声音到达 · 未测 decode')}</text>
        {/if}
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 13px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .tag { font-size: 13px; fill: var(--fg); }
  .footnote { font-size: 13px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .result { font-size: 11px; }
    .code { font-size: 11px; }
    .tag { font-size: 11px; }
    .footnote { font-size: 11px; }
    :global(.controls .buttons .chapter) { max-width: 50%; }
  }
</style>
