<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { HIGGS_SAMPLE_RATE, HIGGS_FRAME_RATE, HIGGS_REAL_CODEBOOKS, HIGGS_FRAME_MS, HIGGS_SAMPLES_PER_FRAME, HIGGS_CODES_PER_SECOND, HIGGS_MINI_CODEBOOKS, HIGGS_MINI_FRAMES, HIGGS_RAW_CODES } from '../../omni/numbers';

  type Scene = 'media';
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
    scene: 'media',
    caption: 'Higgs writes 200 codes every second. Streaming must preserve each code’s time and codebook.',
    captionZh: 'Higgs 每秒写 200 个声音码。流式播放不能弄乱每个码的时间和所属码本。',
    title: '200 CODES EACH SECOND, IN EIGHT TABLES',
    titleZh: '每秒 200 个声音码，分在八张表',
    phoneTitle: '8 TABLES · 25 Hz',
    phoneTitleZh: '8 张表 · 25 Hz',
    phases: ['unit', 't0', 't1', 't2', 't3', 't4', 't5', 'question'],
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

  const PHASE_MS = 1200, REST_MS = 2400;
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
  const H = $derived(phone ? 320 : 500);
  const fmt = (n: number) => n.toLocaleString('en-US');
  const visibleFrameCount = $derived(Math.min(phase, HIGGS_MINI_FRAMES));
  const visibleCodeCount = $derived(visibleFrameCount * HIGGS_MINI_CODEBOOKS);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} data-visible-frame-count={visibleFrameCount} data-visible-code-count={visibleCodeCount}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      {#if cur.scene === 'media'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">{t(phone ? 'codebook = choice table · code = row number' : 'codebook = a table of sound choices · a code = the chosen row number', phone ? '码本 = 声音选项表 · 声音码 = 行号' : '码本是一张声音选项表，声音码是所选那一行的编号')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 77} class="small">frame = {t('one time row across the codebooks', '同一时刻在所有码本里各占一行')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 95} class="small">{t(phone ? 'Real: 8 codebooks · 25 frames/s' : 'The real model has 8 codebooks and 25 frames each second.', phone ? '真实：8 个码本 · 25 帧/秒' : '真实模型有 8 个码本，每秒 25 帧。')}</text>

      <g data-media-unit>
        <rect x={phone ? 18 : 30} y={phone ? 82 : 116} width={phone ? 264 : 660} height={phone ? 54 : 74} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 28 : 48} y={phone ? 104 : 144} class="code strong">{HIGGS_REAL_CODEBOOKS} × {HIGGS_FRAME_RATE} = {HIGGS_CODES_PER_SECOND} codes / second</text>
        <text x={phone ? 28 : 48} y={phone ? 130 : 170} class="code">{fmt(HIGGS_SAMPLE_RATE)} ÷ {HIGGS_FRAME_RATE} = {fmt(HIGGS_SAMPLES_PER_FRAME)} samples / frame</text>
      </g>

      <text x={phone ? 18 : 30} y={phone ? 150 : 216} class="small strong">{t(phone ? 'TEACHING GRID · 3, not real 8' : 'TEACHING GRID · 3 codebooks, not the real model’s 8', phone ? '教学网格 · 3 个码本，不是真实的 8 个' : '教学网格 · 3 个码本，不是真实模型的 8 个')}</text>
      <text x={phone ? 18 : 30} y={phone ? 166 : 238} class="small">N={HIGGS_MINI_CODEBOOKS}, T={HIGGS_MINI_FRAMES} · {phone ? t(`${visibleCodeCount} / 18 codes`, `${visibleCodeCount} / 18 个码`) : t('18 codes in six time rows', '六个时间行，共 18 个码')}</text>
      {#each Array(HIGGS_MINI_CODEBOOKS) as _, c}
        <text x={phone ? 93 + c * 62 : 265 + c * 130} y={phone ? 179 : 264} text-anchor="middle" class="tag">cb{c}</text>
      {/each}
      {#each HIGGS_RAW_CODES as row, r}
        <text x={phone ? 48 : 190} y={phone ? 196 + r * 14 : 290 + r * 27} text-anchor="end" class="tag">t{r}</text>
        {#each row as code, c}
          {@const shown = r < visibleFrameCount}
          <g data-raw-cell={`${r}-${c}`} opacity={shown ? 1 : 0.15}>
            <rect x={phone ? 66 + c * 62 : 210 + c * 130} y={phone ? 185 + r * 14 : 270 + r * 27} width={phone ? 54 : 110} height={phone ? 12 : 24} rx="4" fill="var(--accent-soft)" stroke={r === visibleFrameCount - 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={r === visibleFrameCount - 1 ? 2 : 1} />
            <text x={phone ? 93 + c * 62 : 265 + c * 130} y={phone ? 196 + r * 14 : 287 + r * 27} text-anchor="middle" class="code">{code}</text>
          </g>
        {/each}
      {/each}
      {#if !phone}<text x="30" y="444" class="code">visible: {visibleFrameCount} / {HIGGS_MINI_FRAMES} frames · {visibleCodeCount} / 18 codes</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? '40 ms per frame · no latency measured' : `${HIGGS_FRAME_MS} ms per frame · no latency or audio quality measured`, phone ? '每帧 40 ms · 未测延迟' : `每帧 ${HIGGS_FRAME_MS} ms · 未测延迟或音质`)}</text>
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
    :global(.viz > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 4); }
  }
</style>
