<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    MRT3_SAMPLES_PER_CHANNEL, MRT3_FRAME_BYTES,
    MRT3_STEP_ROWS, MRT3_ONE_STREAM_LIVE, MRT3_ONE_STREAM_PADDING,
    MRT3_FOUR_STREAMS_LIVE, MRT3_FOUR_STREAMS_PADDING,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Every encode call runs four input rows. Frame 0 encodes too, so why does no accompaniment come out?',
    captionZh: '每次 encode 都跑 4 个输入行。帧 0 也 encode 了，为什么没有伴奏出来？',
  }];
  const leftRows = ['A', 'pad', 'pad', 'pad'];
  const rightRows = ['A', 'B', 'C', 'D'];
  const fmt = (n: number) => n.toLocaleString('en-US');

  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q === 1) step = 0;
  });
  let phone = $state(false);
  let reducedMotion = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });
  onMount(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => (reducedMotion = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });

  const PHASE_COUNT = 4, PHASE_MS = 1600, REST_MS = 2400;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    phase = 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { phase = PHASE_COUNT - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      phase = 0;
      for (let i = 1; i < PHASE_COUNT; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = PHASE_COUNT * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const W = $derived(phone ? 320 : 720);
  const H = $derived(phone ? 330 : 480);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNT - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? steps[0].captionZh : steps[0].caption}
      data-frame-samples={MRT3_SAMPLES_PER_CHANNEL} data-frame-bytes={MRT3_FRAME_BYTES} data-step-rows={MRT3_STEP_ROWS}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 238 : 640} y={phone ? 14 : 16} label={t('loops', '循环')} />{/if}
      <text x={phone ? 14 : 30} y={phone ? 18 : 28} class="title">{phone ? t('4 ROWS PER ENCODE', '每次 encode 4 行') : t('4 INPUT ROWS EVERY ENCODE', '每次 encode 都跑 4 行')}</text>

      {#if !phone}
        <rect x="30" y="42" width="10" height="10" rx="2" fill="var(--accent)" />
        <text x="48" y="52" class="small">{t('live = input music · row = its slot', 'live = 输入音乐 · row = 它的位置')}</text>
        <rect x="330" y="42" width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="2 2" />
        <text x="348" y="52" class="small">{t('pad = empty row · no stream attached', 'pad = 空行补位 · 没有接流')}</text>
        <text x="30" y="76" class="pt">·</text>
        <text x="42" y="76" class="small">{t('A0 = stream A’s first frame · count from 0', 'A0 = 流 A 的第一帧 · 从 0 开始数')}</text>
        <text x="420" y="76" class="tag">{t('sample = sound value · B = bytes of data', 'sample = 声音数值 · B = 数据字节')}</text>

        <rect x="30" y="92" width="660" height="56" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="42" y="112" class="pt">·</text>
        <text x="54" y="112" class="code">48,000 samples/s × 0.040 s = {fmt(MRT3_SAMPLES_PER_CHANNEL)} samples/channel</text>
        <text x="42" y="134" class="pt">·</text>
        <text x="54" y="134" class="code">{fmt(MRT3_SAMPLES_PER_CHANNEL)} × 2 channels × 2 B = {fmt(MRT3_FRAME_BYTES)} B</text>
        <text x="420" y="134" class="tag">{t('stereo = left + right · PCM16 = 2 B/sample', '立体声 = 左右声道 · PCM16 = 每样本 2 B')}</text>

        {#each [{ x: 30, name: 'ONE LIVE STREAM', nameZh: '1 条实时流', input: 'INPUT · A0', rows: leftRows, live: MRT3_ONE_STREAM_LIVE, pad: MRT3_ONE_STREAM_PADDING, show: phase >= 1 }, { x: 370, name: 'FOUR LIVE STREAMS', nameZh: '4 条实时流', input: 'INPUT · A0 B0 C0 D0', rows: rightRows, live: MRT3_FOUR_STREAMS_LIVE, pad: MRT3_FOUR_STREAMS_PADDING, show: phase >= 2 }] as panel}
          <rect x={panel.x} y="160" width="320" height="180" rx="10" fill="var(--bg)" stroke={panel.show ? 'var(--accent)' : 'var(--line)'} stroke-width={panel.show ? 2 : 1} />
          <text x={panel.x + 16} y="182" class="small strong">{t(panel.name, panel.nameZh)}</text>
          <text x={panel.x + 16} y="202" class="tag">{panel.input}</text>
          {#if panel.show}
            {#each panel.rows as row, i}
              <rect data-row={row} x={panel.x + 16 + i * 74} y="216" width="66" height="42" rx="6" fill={row === 'pad' ? 'var(--bg)' : 'var(--accent-soft)'} stroke={row === 'pad' ? 'var(--line)' : 'var(--accent)'} stroke-dasharray={row === 'pad' ? '4 3' : 'none'} />
              <text x={panel.x + 49 + i * 74} y="235" text-anchor="middle" class="code">{row}</text>
              <text x={panel.x + 49 + i * 74} y="251" text-anchor="middle" class="tag">{row === 'pad' ? t('padding', '填充') : t('live', '实时')}</text>
            {/each}
            <text x={panel.x + 16} y="282" class="code">{panel.live} live + {panel.pad} padding = {MRT3_STEP_ROWS}</text>
          {:else}
            <text x={panel.x + 16} y="240" class="tag">{t('rows: waiting for this step', '行：等待本步')}</text>
          {/if}
          {#if phase >= 3}
            <text x={panel.x + 16} y="306" class="tag">{t('encode done · generation skipped', 'encode 完成 · 未进行生成')}</text>
            <text data-first-output="empty" x={panel.x + 16} y="326" class="small strong">{t('engine: zero waveform · client audio: empty', 'engine：全零波形 · 客户端无音频')}</text>
          {/if}
        {/each}

        {#if phase >= 3}
          <text x="360" y="374" text-anchor="middle" class="small strong">{t('accompaniment = the model’s added music: ?', '伴奏 = 模型加入的音乐：？')}</text>
          <text x="360" y="400" text-anchor="middle" class="small strong">{t('Encode ran. Why was generation skipped?', 'encode 已运行，为什么没有生成伴奏？')}</text>
        {/if}
        <text x="360" y="454" text-anchor="middle" class="footnote">{t(`STEP_ROWS = MAX_STREAMS = ${MRT3_STEP_ROWS} · row count, not a measured 4× cost`, `STEP_ROWS = MAX_STREAMS = ${MRT3_STEP_ROWS} · 行数，不是实测 4 倍成本`)}</text>
        <text x="360" y="470" text-anchor="middle" class="footnote">{t('Source-derived comparison · no model run', '按源码构造对照 · 未运行模型')}</text>
      {:else}
        <rect x="14" y="30" width="9" height="9" rx="2" fill="var(--accent)" />
        <text x="29" y="39" class="small">{t('live = input music · row = slot', 'live = 输入音乐 · row = 位置')}</text>
        <rect x="204" y="30" width="9" height="9" rx="2" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="2 2" />
        <text x="219" y="39" class="small">{t('pad = empty row', 'pad = 空行')}</text>
        <text x="14" y="57" class="pt">·</text>
        <text x="26" y="57" class="small">{t('sample = sound value · A0 = first frame (0-based)', 'sample = 声音数值 · A0 = 第一帧（从 0 数）')}</text>

        <rect x="8" y="66" width="304" height="56" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="16" y="82" class="pt">·</text>
        <text x="27" y="82" class="code">48,000 × 0.040 = {fmt(MRT3_SAMPLES_PER_CHANNEL)} samples/ch</text>
        <text x="16" y="99" class="pt">·</text>
        <text x="27" y="99" class="code">{fmt(MRT3_SAMPLES_PER_CHANNEL)} × 2 ch × 2 B = {fmt(MRT3_FRAME_BYTES)} B</text>
        <text x="27" y="116" class="tag">{t('2 channels (L+R) · PCM16 = 2 B/sample · B = bytes', '左右 2 声道 · PCM16 = 每样本 2 B · B = 字节')}</text>

        {#each [{ x: 8, name: '1 LIVE', nameZh: '1 条流', input: 'INPUT · A0', rows: leftRows, live: MRT3_ONE_STREAM_LIVE, pad: MRT3_ONE_STREAM_PADDING, show: phase >= 1 }, { x: 164, name: '4 LIVE', nameZh: '4 条流', input: 'INPUT · A0–D0', rows: rightRows, live: MRT3_FOUR_STREAMS_LIVE, pad: MRT3_FOUR_STREAMS_PADDING, show: phase >= 2 }] as panel}
          <rect x={panel.x} y="132" width="148" height="140" rx="8" fill="var(--bg)" stroke={panel.show ? 'var(--accent)' : 'var(--line)'} stroke-width={panel.show ? 2 : 1} />
          <text x={panel.x + 8} y="148" class="small strong">{t(panel.name, panel.nameZh)}</text>
          <text x={panel.x + 8} y="163" class="tag">{panel.input}</text>
          {#if panel.show}
            {#each panel.rows as row, i}
              <rect data-row={row} x={panel.x + 6 + (i % 2) * 68} y={171 + Math.floor(i / 2) * 21} width="62" height="17" rx="4" fill={row === 'pad' ? 'var(--bg)' : 'var(--accent-soft)'} stroke={row === 'pad' ? 'var(--line)' : 'var(--accent)'} stroke-dasharray={row === 'pad' ? '4 3' : 'none'} />
              <text x={panel.x + 37 + (i % 2) * 68} y={184 + Math.floor(i / 2) * 21} text-anchor="middle" class="code">{row}</text>
            {/each}
            <text x={panel.x + 8} y="222" class="code">{panel.live} live + {panel.pad} pad = {MRT3_STEP_ROWS}</text>
          {:else}
            <text x={panel.x + 8} y="194" class="tag">{t('rows: waiting', '行：等待')}</text>
          {/if}
          {#if phase >= 3}
            <text data-first-output="empty" x={panel.x + 8} y="242" class="tag strong">{t('engine: zero waveform', 'engine：全零波形')}</text>
            <text x={panel.x + 8} y="258" class="tag strong">{t('client audio: empty', '客户端无音频')}</text>
          {/if}
        {/each}

        {#if phase >= 3}
          <text x="160" y="285" text-anchor="middle" class="small strong">{t('accompaniment = added music: ?', '伴奏 = 加入的音乐：？')}</text>
          <text x="160" y="305" text-anchor="middle" class="small strong">{t('Encode ran · generation skipped · why?', 'encode 已运行 · 未生成 · 为什么？')}</text>
        {/if}
        <text x="160" y="323" text-anchor="middle" class="footnote">{t(`STEP_ROWS = MAX_STREAMS = ${MRT3_STEP_ROWS} · no 4× time claim`, `STEP_ROWS = MAX_STREAMS = ${MRT3_STEP_ROWS} · 不是 4 倍耗时`)}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={steps[0].caption} captionZh={steps[0].captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .tag { font-size: 12px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .footnote { font-size: 12px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .code { font-size: 10.5px; }
    .tag { font-size: 10.5px; }
    .footnote { font-size: 10.5px; }
    :global(.controls .buttons .chapter) { max-width: 50%; }
  }
</style>
