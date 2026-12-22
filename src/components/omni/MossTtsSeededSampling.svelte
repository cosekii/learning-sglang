<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    MOSS_DELAY_AUDIO_CODEBOOKS,
    MOSS_DELAY_CHANNELS,
    MOSS_DELAY_GENERATION_STEP,
    MOSS_DELAY_TEXT_POSITION,
    MOSS_DELAY_FIRST_AUDIO_POSITION,
    MOSS_DELAY_LAST_AUDIO_POSITION,
    MOSS_DELAY_ALONE_POSITION_COUNT,
    MOSS_DELAY_BATCH_POSITION_COUNT,
  } from '../../omni/numbers';

  type Scene = 'positions';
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
    scene: 'positions',
    caption: 'Two requests have 66 sampling positions at g=5. A owns positions 165–197 in both runs.',
    captionZh: 'g=5 时，两个请求共有 66 个采样位置。两次运行中，A 都使用位置 165–197。',
    title: '2 REQUESTS × 33 POSITIONS = 66',
    titleZh: '2 个请求 × 33 个位置 = 66',
    phoneTitle: '2 × 33 = 66 POSITIONS',
    phoneTitleZh: '2 × 33 = 66 个位置',
    phases: ['definitions', 'alone', 'neighbor', 'beside', 'compare', 'question'],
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

  const PHASE_MS = 1400, REST_MS = 2400;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = cur.phases.length;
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
  const show = (at: number) => (phase >= at ? 1 : 0);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? 420 : 500);
  const alonePositions = $derived(phase >= 1 ? MOSS_DELAY_ALONE_POSITION_COUNT : 0);
  const neighborPositions = $derived(phase >= 2 ? MOSS_DELAY_CHANNELS : 0);
  const besidePositions = $derived(phase >= 3 ? MOSS_DELAY_BATCH_POSITION_COUNT : neighborPositions);
  const compareReady = $derived(phase >= 4);
  const questionReady = $derived(phase >= 5);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}
      data-alone-positions={alonePositions} data-neighbor-positions={neighborPositions} data-beside-positions={besidePositions}
      data-a-text-position={compareReady ? MOSS_DELAY_TEXT_POSITION : 'pending'} data-audio-position-start={compareReady ? MOSS_DELAY_FIRST_AUDIO_POSITION : 'pending'} data-audio-position-end={compareReady ? MOSS_DELAY_LAST_AUDIO_POSITION : 'pending'}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      <text x={phone ? 18 : 30} y={phone ? 18 : 32} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>

      {#if cur.scene === 'positions'}
        {#if phone}
          <text x="18" y="36" class="small">{t('codebook = one audio-choice table', 'codebook = 一张声音选择表')}</text>
          <text x="18" y="52" class="small">{t('channel = text or one audio choice', 'channel = 文本或一路声音选择')}</text>
          <text x="18" y="68" class="small">{t('position = key coordinate for one draw', 'position = 一次抽取的键坐标')}</text>
        {:else}
          <text x="30" y="56" class="small">{t('codebook = one audio-choice table · channel = text or one audio choice', 'codebook = 一张声音选择表 · channel = 文本或一路声音选择')}</text>
          <text x="30" y="78" class="small">{t('position = the integer key coordinate for one channel’s draw at generation step g', 'position = 生成步骤 g 中，一路 channel 抽取时使用的整数键坐标')}</text>
        {/if}

        {#each [0, 1] as run}
          {@const x = phone ? 18 : run === 0 ? 30 : 375}
          {@const y = phone ? run === 0 ? 86 : 186 : 110}
          {@const w = phone ? 264 : 315}
          {@const h = phone ? 92 : 190}
          <g data-run={run === 0 ? 'alone' : 'beside'}>
            <rect {x} {y} width={w} height={h} rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x={x + 14} y={y + (phone ? 17 : 25)} class="small strong">{run === 0 ? t('RUN 1 · A ALONE', '运行 1 · 只有 A') : t('RUN 2 · B + A', '运行 2 · B 和 A')}</text>
            {#if run === 0}
              <g opacity={show(1)} style="transition: opacity 300ms">
                <rect x={x + 14} y={y + (phone ? 27 : 43)} width={w - 28} height={phone ? 23 : 42} rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
                <text x={x + 24} y={y + (phone ? 43 : 69)} class="code">row 0 · A · 1 + {MOSS_DELAY_AUDIO_CODEBOOKS} = {MOSS_DELAY_CHANNELS}</text>
                <text x={x + 24} y={y + (phone ? 70 : 101)} class="code">A: {MOSS_DELAY_TEXT_POSITION}…{MOSS_DELAY_LAST_AUDIO_POSITION}</text>
                <text x={x + 24} y={y + (phone ? 86 : 137)} class="small">1 × {MOSS_DELAY_CHANNELS} = {MOSS_DELAY_ALONE_POSITION_COUNT}</text>
                <rect x={x + 14} y={phone ? y + 52 : y + 112} width={w - 28} height={phone ? 0 : 42} rx="6" fill="none" stroke="var(--faint)" stroke-dasharray="5 3" />
                {#if !phone}<text x={x + 24} y={y + 164} class="tag">row 1 · empty</text>{/if}
              </g>
            {:else}
              <g opacity={show(2)} style="transition: opacity 300ms">
                <rect x={x + 14} y={y + (phone ? 27 : 43)} width={w - 28} height={phone ? 23 : 42} rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
                <text x={x + 24} y={y + (phone ? 43 : 69)} class="code">row 0 · B · {MOSS_DELAY_CHANNELS} positions</text>
              </g>
              <g opacity={show(3)} style="transition: opacity 300ms">
                <rect x={x + 14} y={phone ? y + 52 : y + 96} width={w - 28} height={phone ? 23 : 42} rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
                <text x={x + 24} y={y + (phone ? 68 : 122)} class="code">row 1 · A · {MOSS_DELAY_CHANNELS} positions</text>
                <text x={x + 24} y={y + (phone ? 86 : 158)} class="code">A: {MOSS_DELAY_TEXT_POSITION}…{MOSS_DELAY_LAST_AUDIO_POSITION}</text>
                {#if !phone}<text x={x + 24} y={y + 180} class="small">2 × {MOSS_DELAY_CHANNELS} = {MOSS_DELAY_BATCH_POSITION_COUNT}</text>{/if}
              </g>
            {/if}
          </g>
        {/each}

        <g data-position-comparison opacity={compareReady ? 1 : 0} style="transition: opacity 300ms">
          <text x={W / 2} y={phone ? 302 : 342} text-anchor="middle" class="result">{t(`A keeps ${MOSS_DELAY_CHANNELS} positions in both runs · B adds ${MOSS_DELAY_CHANNELS} more`, `两次运行中 A 都有 ${MOSS_DELAY_CHANNELS} 个位置 · B 再增加 ${MOSS_DELAY_CHANNELS} 个`)}</text>
          <text x={W / 2} y={phone ? 324 : 370} text-anchor="middle" class="code">2 × {MOSS_DELAY_CHANNELS} = {MOSS_DELAY_BATCH_POSITION_COUNT} · A: 1 + {MOSS_DELAY_AUDIO_CODEBOOKS} = {MOSS_DELAY_CHANNELS}</text>
          <text x={W / 2} y={phone ? 346 : 396} text-anchor="middle" class="code">text: g × {MOSS_DELAY_CHANNELS} = {MOSS_DELAY_GENERATION_STEP} × {MOSS_DELAY_CHANNELS} = {MOSS_DELAY_TEXT_POSITION}</text>
          <text x={W / 2} y={phone ? 368 : 422} text-anchor="middle" class="code">audio: {MOSS_DELAY_TEXT_POSITION} + (0 + 1) … {MOSS_DELAY_TEXT_POSITION} + (31 + 1) = {MOSS_DELAY_FIRST_AUDIO_POSITION}…{MOSS_DELAY_LAST_AUDIO_POSITION}</text>
        </g>
        <text x={W / 2} y={phone ? 390 : 452} text-anchor="middle" class="result" opacity={questionReady ? 1 : 0}>{t('Which request owns each draw?', '每次抽取属于哪个请求？')}</text>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'MOSS-TTS 32+1=33 · Local Ch. 29 Step 1: 12+1=13' : 'MOSS-TTS: 32 audio + text = 33 · Ch. 29 Step 1, Local: 12 + text = 13', phone ? 'MOSS-TTS 32+1=33 · Local 12+1=13（第29章第1步）' : 'MOSS-TTS：32 声音 + 文本 = 33 · 第 29 章第 1 步 Local：12 + 文本 = 13')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Constructed all-active · B’s key comes next' : 'Constructed all-active state · B has its own key, introduced next', phone ? '构造全活跃状态 · 下一步介绍 B 的键' : '构造的全活跃状态 · B 使用自己的键，下一步介绍')}</text>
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
  .code { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .tag { font-size: 11px; fill: var(--fg); }
  .footnote { font-size: 12px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .result { font-size: 11px; }
    .code { font-size: 10px; }
    .tag { font-size: 10px; }
    .footnote { font-size: 11px; }
    :global(.controls .buttons .chapter) { max-width: 50%; }
    :global(.viz > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 4); }
  }
</style>
