<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { PP_SAMPLE_RATE, PP_FRAME_S, PP_FRAME_MS, PP_SAMPLES_PER_FRAME } from '../../omni/numbers';

  type Scene = 'route';
  type Step = { scene: Scene; caption: string; captionZh: string; title: string; titleZh: string; phoneTitle: string; phoneTitleZh: string };

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps: Step[] = [{
    scene: 'route',
    caption: 'A new caller frame arrives every 80 ms, so the reply must keep pace. Preprocessing, Mimi encode, LM, and code2wav form the live route.',
    captionZh: '每 80 毫秒到一帧，回答必须跟上。实时路线是预处理、Mimi 编码、LM、code2wav。',
    title: 'ONE CALLER FRAME EVERY 80 ms',
    titleZh: '每 80 ms 来一个声音帧',
    phoneTitle: 'ONE FRAME · 80 ms',
    phoneTitleZh: '一帧 · 80 ms',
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

  const PHASE_COUNTS = [7], PHASE_MS = 1500, REST_MS = 2400;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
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

  const finalPhase = $derived(PHASE_COUNTS[step] - 1);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? 400 : 500);
  const fmt = (n: number) => n.toLocaleString('en-US');
  const route = [
    { name: 'preprocessing', nameZh: '预处理', detail: 'C0 sound in', detailZh: '输入 C0 声音' },
    { name: 'Mimi encode', nameZh: 'Mimi 编码', detail: 'C0 → 8 codes', detailZh: 'C0 → 8 个码' },
    { name: 'LM', nameZh: 'LM', detail: 'text + reply codes', detailZh: '文字 + 回答码' },
    { name: 'code2wav', nameZh: 'code2wav', detail: 'text + sound out', detailZh: '文字 + 声音输出' },
  ];
  const activeStage = $derived(phase === 0 ? -1 : travellerStage);
  const travellerStage = $derived(Math.min(Math.max(phase - 1, 0), 3));
  const desktopPoint = $derived(phase === 0 ? { x: 30, y: 190 } : { x: 105 + travellerStage * 170, y: 190 });
  const phonePoint = $derived(phase === 0 ? { x: 20, y: 158 } : { x: 85 + (travellerStage % 2) * 150, y: 158 + Math.floor(travellerStage / 2) * 62 });
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} data-frame-ms={PP_FRAME_MS} data-frame-samples={PP_SAMPLES_PER_FRAME}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 42 : 55} class="small">{t('C0 = caller frame 0 · 12.5 frames = 1 second', 'C0 = 听者第 0 帧 · 12.5 帧 = 1 秒')}</text>
      <text x={phone ? 18 : 30} y={phone ? 60 : 77} class="small">{t('Mimi codes = numbers describing sound', 'Mimi 码 = 描述声音的数字')}</text>

      <rect x={phone ? 18 : 30} y={phone ? 72 : 94} width={phone ? 264 : 660} height={phone ? 66 : 68} rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 30 : 48} y={phone ? 94 : 119} class="code">{fmt(PP_SAMPLE_RATE)} samples/s ÷ 12.5 = {fmt(PP_SAMPLES_PER_FRAME)} samples</text>
      <text x={phone ? 30 : 48} y={phone ? 120 : 145} class="code">1 frame = {PP_FRAME_S} s = {PP_FRAME_MS} ms</text>

      {#if !phone}
        <text x="30" y="184" class="tag">{t('unit 0 = the work started by C0', '单元 0 = 由 C0 启动的工作')}</text>
        {#each route as stage, i}
          {@const x = 30 + i * 170}
          {#if i > 0}<path d={`M ${x - 18} 240 H ${x - 4}`} stroke="var(--line)" stroke-width="2" />{/if}
          <rect data-route-stage={stage.name} data-active={activeStage === i} x={x} y="204" width="150" height="76" rx="9" fill={activeStage === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={activeStage === i ? 'var(--accent)' : 'var(--line)'} stroke-width={activeStage === i ? 3 : 1} />
          <text x={x + 75} y="230" text-anchor="middle" class="small strong">{t(stage.name, stage.nameZh)}</text>
          <text x={x + 75} y="255" text-anchor="middle" class="tag">{t(stage.detail, stage.detailZh)}</text>
        {/each}
        <circle data-traveller="unit-0" cx={desktopPoint.x} cy={desktopPoint.y} r="7" fill="var(--accent)" style="transition: cx 700ms, cy 700ms" />
        <rect x="30" y="296" width="10" height="10" rx="2" fill="var(--accent)" />
        <text x="48" y="306" class="tag">{t('blue = current work', '蓝 = 当前工作')}</text>
        <rect x="320" y="296" width="10" height="10" rx="2" fill="var(--gen)" />
        <text x="338" y="306" class="tag">{t('green = reply playback window', '绿 = 回答播放窗')}</text>
        <text x="30" y="330" class="tag">{t('caller input: C0 at 0 ms · next frame at 80 ms', '听者输入：C0 在 0 ms · 下一帧在 80 ms')}</text>
        <rect x="30" y="344" width="300" height="42" rx="7" fill="var(--bg)" stroke="var(--line)" />
        <text x="180" y="370" text-anchor="middle" class="small">0–80 ms · {t('reply already playing', '回答已在播放')}</text>
        <rect x="350" y="344" width="300" height="42" rx="7" fill={phase >= 5 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 5 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 5 ? 3 : 1} />
        <text x="500" y="370" text-anchor="middle" class="small">80–160 ms · {t(phase >= 5 ? 'next reply needed' : 'next window', phase >= 5 ? '需要下一段回答' : '下一个播放窗')}</text>
        <text data-next-question="first-unit-forwards" x="360" y="420" text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('First unit: one caller frame → how many LM forwards?', '首个单元：一个声音帧 → 几次 LM 前向？')}</text>
        <text x="360" y="456" text-anchor="middle" class="small strong" opacity={phase >= 6 ? 1 : 0}>{t('Next: count the first and later units.', '下一步：数首个和后续单元。')}</text>
        <text x="360" y="490" text-anchor="middle" class="footnote">{t('Constructed player requirement · no measured latency', '构造的播放要求 · 未测延迟')}</text>
      {:else}
        <text x="18" y="154" class="tag">{t('unit 0 = work started by C0', '单元 0 = C0 启动的工作')}</text>
        {#each route as stage, i}
          {@const x = 18 + (i % 2) * 150}
          {@const y = 168 + Math.floor(i / 2) * 62}
          <rect data-route-stage={stage.name} data-active={activeStage === i} x={x} y={y} width="114" height="48" rx="7" fill={activeStage === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={activeStage === i ? 'var(--accent)' : 'var(--line)'} stroke-width={activeStage === i ? 2 : 1} />
          <text x={x + 57} y={y + 19} text-anchor="middle" class="small strong">{t(stage.name, stage.nameZh)}</text>
          <text x={x + 57} y={y + 37} text-anchor="middle" class="tag">{t(stage.detail, stage.detailZh)}</text>
        {/each}
        <circle data-traveller="unit-0" cx={phonePoint.x} cy={phonePoint.y} r="6" fill="var(--accent)" style="transition: cx 700ms, cy 700ms" />
        <rect x="18" y="288" width="9" height="9" rx="2" fill="var(--accent)" />
        <text x="33" y="297" class="tag">{t('blue = work', '蓝 = 工作')}</text>
        <rect x="100" y="288" width="9" height="9" rx="2" fill="var(--gen)" />
        <text x="115" y="297" class="tag">{t('green = reply window', '绿 = 回答播放窗')}</text>
        <rect x="18" y="306" width="126" height="30" rx="6" fill="var(--bg)" stroke="var(--line)" />
        <text x="81" y="326" text-anchor="middle" class="small">0–80 · {t('playing', '播放中')}</text>
        <rect x="156" y="306" width="126" height="30" rx="6" fill={phase >= 5 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 5 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 5 ? 2 : 1} />
        <text x="219" y="326" text-anchor="middle" class="small">80–160 · {t(phase >= 5 ? 'reply needed' : 'next', phase >= 5 ? '须就绪' : '下一窗')}</text>
        <text data-next-question="first-unit-forwards" x="150" y="356" text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('1 caller frame → how many forwards?', '1 个声音帧 → 几次前向？')}</text>
        <text x="150" y="390" text-anchor="middle" class="footnote">{t('constructed player · no latency measured', '构造播放要求 · 未测延迟')}</text>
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
