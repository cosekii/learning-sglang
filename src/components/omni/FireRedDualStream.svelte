<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { FR_SAMPLE_RATE, FR_LATENT_FRAMES_PER_SECOND, FR_LATENT_FRAME_MS, FR_PATCH_FRAMES, FR_PATCH_MS, FR_PATCH_SAMPLES, FR_EXAMPLE_PATCHES, FR_EXAMPLE_MS, FR_EXAMPLE_SAMPLES, FR_EULER_STEPS } from '../../omni/numbers';

  type Scene = 'patch';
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
    scene: 'patch',
    caption: 'One patch holds 160 ms and needs ten Euler updates. Replaying it repeats that work and duplicates its audio.',
    captionZh: '一个 patch 有 160 ms，要做 10 次 Euler 更新。重放会重复计算，还会多发声音。',
    title: 'ONE PATCH · 160 ms · 10 UPDATES',
    titleZh: '一个 patch · 160 ms · 10 次更新',
    phoneTitle: '160 ms · 10 UPDATES',
    phoneTitleZh: '160 ms · 10 次更新',
    phases: ['frames', 'noise', 'u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8', 'u9', 'u10', 'audio', 'question'],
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
  const updateCount = $derived(phase >= 12 ? FR_EULER_STEPS : Math.max(0, phase - 1));
  const activeUpdate = $derived(updateCount);
  const patchCount = $derived(phase >= 12 ? FR_EXAMPLE_PATCHES : 0);
  const sampleCount = $derived(patchCount * FR_PATCH_SAMPLES);
  const updates = Array.from({ length: FR_EULER_STEPS }, (_, i) => i + 1);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} data-update-count={updateCount} data-patch-count={patchCount} data-sample-count={sampleCount}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">{t(phone ? 'NEW · text → Speaker → patches → sound' : 'NEW CONSTRUCTED · text → Speaker → patches → sound', '新构造例 · 文本 → Speaker → patch → 声音')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 77} class="small">{t(phone ? 'latent frame = 40 ms of sound features' : 'latent frame = 40 ms of sound features · 4 frames = 1 patch', phone ? 'latent 帧 = 40 ms 声音特征' : 'latent 帧 = 40 ms 声音特征 · 4 帧 = 1 个 patch')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 97} class="small">{t(phone ? 'Euler update = one small change' : 'Euler update = one small change from noise toward a patch', phone ? 'Euler 更新 = 向 patch 改一小步' : 'Euler 更新 = 从噪声向 patch 改一小步')}</text>

      <rect x={phone ? 18 : 30} y={phone ? 80 : 116} width={phone ? 264 : 660} height={phone ? 46 : 72} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 28 : 48} y={phone ? 98 : 142} class="code">1 ÷ {FR_LATENT_FRAMES_PER_SECOND} s = {FR_LATENT_FRAME_MS} ms · {FR_PATCH_FRAMES} × {FR_LATENT_FRAME_MS} = {FR_PATCH_MS} ms</text>
      <text x={phone ? 28 : 48} y={phone ? 116 : 168} class="code">{phone ? `${FR_PATCH_MS / 1000} × ${fmt(FR_SAMPLE_RATE)} = ${fmt(FR_PATCH_SAMPLES)} samples` : `${FR_PATCH_MS / 1000} s × ${fmt(FR_SAMPLE_RATE)} samples/s = ${fmt(FR_PATCH_SAMPLES)} samples`}</text>

      <g data-noise-patch>
        <rect x={phone ? 18 : 30} y={phone ? 136 : 210} width={phone ? 80 : 180} height={phone ? 66 : 94} rx="8" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 3 : 1} />
        <text x={phone ? 58 : 120} y={phone ? 152 : 232} text-anchor="middle" class="small strong">{t(phone ? 'NOISE' : 'NOISE + HISTORY', phone ? '噪声' : '噪声 + 历史')}</text>
        {#each Array(FR_PATCH_FRAMES) as _, i}
          <rect x={phone ? 25 + i * 17 : 48 + i * 38} y={phone ? 160 : 246} width={phone ? 13 : 30} height={phone ? 22 : 34} rx="3" fill="var(--accent-soft)" stroke="var(--accent)" opacity={phase >= 1 ? 1 : 0.45} />
        {/each}
        <text x={phone ? 58 : 120} y={phone ? 195 : 294} text-anchor="middle" class="tag">4 × 64{phone ? '' : ` · ${t('last 4 frames change', '只改最后 4 帧')}`}</text>
      </g>
      <path d={phone ? 'M 100 169 H 105' : 'M 214 257 H 236'} stroke="var(--line)" stroke-width="2" />

      <g data-euler-updates>
        <rect x={phone ? 108 : 240} y={phone ? 136 : 210} width={phone ? 88 : 240} height={phone ? 66 : 94} rx="8" fill="var(--bg)" stroke={phase >= 2 && phase <= 11 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 2 && phase <= 11 ? 3 : 1} />
        <text x={phone ? 152 : 360} y={phone ? 152 : 232} text-anchor="middle" class="small strong">{updateCount} / {FR_EULER_STEPS} {t('UPDATES', '次更新')}</text>
        {#each updates as update}
          <rect data-update={update} x={phone ? 114 + ((update - 1) % 5) * 15 : 258 + ((update - 1) % 5) * 42} y={phone ? 160 + Math.floor((update - 1) / 5) * 17 : 246 + Math.floor((update - 1) / 5) * 25} width={phone ? 12 : 34} height={phone ? 13 : 20} rx="3" fill={update <= updateCount ? 'var(--accent-soft)' : 'var(--bg)'} stroke={update === activeUpdate && updateCount > 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={update === activeUpdate && updateCount > 0 ? 2 : 1} />
          <text x={phone ? 120 + ((update - 1) % 5) * 15 : 275 + ((update - 1) % 5) * 42} y={phone ? 170 + Math.floor((update - 1) / 5) * 17 : 261 + Math.floor((update - 1) / 5) * 25} text-anchor="middle" class="tick">{update}</text>
        {/each}
      </g>
      <path d={phone ? 'M 198 169 H 201' : 'M 484 257 H 506'} stroke="var(--line)" stroke-width="2" />

      <g data-generated-patch opacity={phase >= 12 ? 1 : 0.25}>
        <rect x={phone ? 204 : 510} y={phone ? 136 : 210} width={phone ? 78 : 180} height={phone ? 66 : 94} rx="8" fill="var(--accent-soft)" stroke={phase >= 12 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 12 ? 3 : 1} />
        <text x={phone ? 243 : 600} y={phone ? 152 : 232} text-anchor="middle" class="small strong">{t('NEW PATCH', '新 PATCH')}</text>
        {#each Array(FR_PATCH_FRAMES) as _, i}
          <rect x={phone ? 211 + i * 16 : 528 + i * 38} y={phone ? 160 : 246} width={phone ? 12 : 30} height={phone ? 22 : 34} rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
        {/each}
        <text x={phone ? 243 : 600} y={phone ? 195 : 294} text-anchor="middle" class="tag">{FR_PATCH_MS} ms{phone ? '' : ` · ${t('one patch', '一个 patch')}`}</text>
      </g>

      <g data-example-total opacity={phase >= 12 ? 1 : 0.2}>
        <rect x={phone ? 18 : 30} y={phone ? 212 : 330} width={phone ? 264 : 660} height={phone ? 46 : 68} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 48} y={phone ? 230 : 356} class="code">{t('chapter example', '本章算例')} · {FR_EXAMPLE_PATCHES} × {FR_PATCH_MS} ms = {FR_EXAMPLE_MS} ms</text>
        <text x={phone ? 28 : 48} y={phone ? 248 : 382} class="code">{FR_EXAMPLE_PATCHES} × {fmt(FR_PATCH_SAMPLES)} = {fmt(FR_EXAMPLE_SAMPLES)} samples · {t('no duplicate', '不重复')}</text>
      </g>
      <rect x={phone ? 18 : 30} y={phone ? 264 : 416} width={phone ? 9 : 10} height={phone ? 9 : 10} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 33 : 48} y={phone ? 272 : 426} class="tag">{t('blue = sound features and patches', '蓝 = 声音特征和 patch')}</text>
      <text data-next-question="schedule" x={W / 2} y={phone ? 290 : 458} text-anchor="middle" class="result" opacity={phase >= 13 ? 1 : 0}>{t(phone ? '2 text + 1 patch: what order?' : 'Two text feeds, one patch feed: what order?', phone ? '文本 + patch：顺序是什么？' : '两次文本 feed、一次 patch feed：顺序是什么？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'shape + updates · no timing or quality' : 'Shape and update count only · no latency or audio quality measured', phone ? '形状和更新 · 未测时间或音质' : '只画形状和更新次数 · 未测延迟或音质')}</text>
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
  .tick { font-family: var(--mono); font-size: 10px; fill: var(--fg); pointer-events: none; }
  .footnote { font-size: 13px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .result { font-size: 11px; }
    .code { font-size: 11px; }
    .tag { font-size: 11px; }
    .tick { font-size: 10px; }
    .footnote { font-size: 11px; }
    :global(.controls .buttons .chapter) { max-width: 50%; }
    :global(.viz > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 4); }
  }
</style>
