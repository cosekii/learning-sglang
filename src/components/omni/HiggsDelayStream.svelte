<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { HIGGS_SAMPLE_RATE, HIGGS_FRAME_RATE, HIGGS_REAL_CODEBOOKS, HIGGS_FRAME_MS, HIGGS_SAMPLES_PER_FRAME, HIGGS_CODES_PER_SECOND, HIGGS_MINI_CODEBOOKS, HIGGS_MINI_FRAMES, HIGGS_RAW_CODES, HIGGS_BOC, HIGGS_EOC, HIGGS_DELAYED_ROWS, HIGGS_DELAYED_CODES, HIGGS_DELAYED_REAL_CELLS, HIGGS_DELAYED_BOC_CELLS, HIGGS_DELAYED_EOC_CELLS, HIGGS_CODEBOOK_VOCAB, HIGGS_FUSED_OFFSETS, HIGGS_FIRST_FUSED_IDS, HIGGS_TEACHING_VECTORS, HIGGS_TEACHING_EMBEDDING, HIGGS_HEAD_SCORE_SHAPE, HIGGS_GREEDY_TEMPERATURE, HIGGS_UNSHOWN_CANDIDATES, HIGGS_GREEDY_SCORE_ROWS, HIGGS_GREEDY_RAW_ROW, HIGGS_GREEDY_SCAN_BESTS, HIGGS_NEXT_DELAY_COUNT, HIGGS_GREEDY_DELAYED_ROW, HIGGS_FINAL_DELAY_COUNT, HIGGS_WINDDOWN_ROW_COUNT, HIGGS_EOC_ROW_INDEX, HIGGS_WINDDOWN_ROW_INDEX, HIGGS_EOC_TRACE, HIGGS_REVERSED_ROWS, HIGGS_REVERSE_SLICES, HIGGS_REVERSED_CODES, HIGGS_STREAM_TEACHING_INITIAL_FRAMES, HIGGS_STREAM_FIRST_DECODE_ROWS, HIGGS_STREAM_FIRST_TIME_ROW, HIGGS_STREAM_FIRST_SAMPLES, HIGGS_STREAM_ROWS_REMAINING, HIGGS_TRIM_EVENTS, HIGGS_TRIM_FRAME_SAMPLES, HIGGS_TRIM_TAIL_SAMPLES, HIGGS_TRIM_FULL_SAMPLES, HIGGS_TRIM_SAMPLES_PER_FRAME, HIGGS_DEFAULT_EVENTS, HIGGS_DEFAULT_STREAM_ROWS, HIGGS_DEFAULT_HOLDBACK_FRAMES } from '../../omni/numbers';

  type Scene = 'media' | 'delay' | 'embedding' | 'sampling' | 'winddown' | 'reverse' | 'stream' | 'trim';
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
  }, {
    scene: 'delay',
    caption: 'Delay starts codebook 1 one row late and codebook 2 two rows late. Six frames become eight rows.',
    captionZh: 'delay 让码本 1 晚一行、码本 2 晚两行。六帧因此变成八行。',
    title: 'DELAY · SIX FRAMES BECOME EIGHT ROWS',
    titleZh: 'DELAY · 六帧变成八行',
    phoneTitle: '6 → 8 ROWS',
    phoneTitleZh: '6 帧 → 8 行',
    phases: ['rule', 'r1', 'r2', 'r3', 'r4', 'r5', 'r6', 'r7', 'r8', 'recap'],
  }, {
    scene: 'embedding',
    caption: 'One shared code table turns three codes into one input. It also supplies scores for the next row.',
    captionZh: '把三个码查出的向量相加，得到一条输入。head 给下一行的候选码打分。',
    title: 'THREE CODES → ONE INPUT · ONE SHARED TABLE',
    titleZh: '三个码的向量相加 · 一张共享码表',
    phoneTitle: '3 CODES → 1 INPUT',
    phoneTitleZh: '3 个码 → 1 条输入',
    phases: ['row', 'cb0', 'cb1', 'cb2', 'sum', 'head', 'recap'],
  }, {
    scene: 'sampling',
    caption: 'Greedy means picking each codebook’s highest score. Delay replaces cb2 with B, giving [4,2,B].',
    captionZh: 'greedy 选每个码本的最高分。delay 把 cb2 换成 B，得到 [4,2,B]。',
    title: 'SCORES → THE NEXT DELAYED ROW',
    titleZh: '分数 → 下一个延迟行',
    phoneTitle: 'SCORES → [4,2,B]',
    phoneTitleZh: '分数 → [4,2,B]',
    phases: ['scores', 'cb0-1', 'cb0-e', 'cb0-4', 'cb1-5', 'cb1-b', 'cb1-2', 'cb2-6', 'cb2-b', 'cb2-3', 'raw', 'mask', 'row', 'question'],
  }, {
    scene: 'winddown',
    caption: 'Cb0’s E leaves one wind-down row. [E,E,18] joins the output before the EOC report.',
    captionZh: 'cb0 的 E 之后还要再写一行。[E,E,18] 先进入输出，再报告 EOC。',
    title: 'CB0 ENDS FIRST · ONE WIND-DOWN ROW',
    titleZh: 'CB0 先结束 · 再写一行收尾',
    phoneTitle: 'CB0 E → +1 ROW',
    phoneTitleZh: 'cb0 结束 → 再写一行',
    phases: ['before', 'eoc', 'winddown', 'append', 'finish'],
  }, {
    scene: 'reverse',
    caption: 'Reverse-delay reads six codes per codebook. Their positions restore the original six time rows.',
    captionZh: 'reverse-delay 从每个码本各读六个码。按错开的位置拼回六个时间行。',
    title: 'REVERSE-DELAY · COLUMNS BECOME TIME ROWS',
    titleZh: 'REVERSE-DELAY · 竖列还原成时间行',
    phoneTitle: '8 → 6 ROWS',
    phoneTitleZh: '8 行 → 6 行',
    phases: ['rule', 'cb0', 'cb1', 'cb2', 't0', 't1', 't2', 't3', 't4', 't5', 'recap'],
  }, {
    scene: 'stream',
    caption: 'Three delayed rows complete one time row. Its sound streams before the other five rows exist.',
    captionZh: '三个延迟行凑齐一个时间行。声音先发出，其余五行还没生成。',
    title: '3 DELAYED ROWS → FIRST STREAM CHUNK',
    titleZh: '3 个延迟行 → 第一段流式声音',
    phoneTitle: '3 ROWS → SOUND',
    phoneTitleZh: '3 行 → 第一段声音',
    phases: ['rule', 'r0', 'r1', 'r2', 'restore', 'emit'],
  }, {
    scene: 'trim',
    caption: 'Rereading old frames must not replay their samples. Non-final defaults emit 20, 71 and 75 new frames.',
    captionZh: '重读旧帧不能重播旧采样。默认非最终块发 20、71、75 个新帧。',
    title: 'REREAD FOR CONTEXT · EMIT ONLY NEW SAMPLES',
    titleZh: '重读旧帧作上下文 · 只发新采样',
    phoneTitle: 'TRIM OLD SAMPLES',
    phoneTitleZh: '裁掉旧采样',
    phases: ['rule', 'r3', 'r5', 'r7', 'final', 'default', 'recap'],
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
  const H = $derived(phone ? (cur.scene === 'sampling' || cur.scene === 'winddown' || cur.scene === 'reverse' || cur.scene === 'stream' || cur.scene === 'trim' ? 328 : cur.scene === 'embedding' ? 300 : 320) : 500);
  const fmt = (n: number) => n.toLocaleString('en-US');
  const visibleFrameCount = $derived(Math.min(phase, HIGGS_MINI_FRAMES));
  const visibleCodeCount = $derived(visibleFrameCount * HIGGS_MINI_CODEBOOKS);
  const delayedRowCount = $derived(cur.scene === 'delay' ? Math.min(phase, HIGGS_DELAYED_ROWS) : 0);
  const delayedRealCount = $derived(HIGGS_DELAYED_CODES.slice(0, delayedRowCount).flat().filter((code) => code !== HIGGS_BOC && code !== HIGGS_EOC).length);
  const codeText = (code: number) => code === HIGGS_BOC ? 'B' : code === HIGGS_EOC ? 'E' : String(code);
  const fusedLookupCount = $derived(cur.scene === 'embedding' ? Math.min(phase, HIGGS_MINI_CODEBOOKS) : 0);
  const fusedInputReady = $derived(cur.scene === 'embedding' && phase >= 4);
  const headReady = $derived(cur.scene === 'embedding' && phase >= 5);
  const greedyPickCount = $derived(cur.scene === 'sampling' ? Math.min(Math.floor(phase / 3), HIGGS_MINI_CODEBOOKS) : 0);
  const greedyScanCodebook = $derived(cur.scene === 'sampling' && phase >= 1 && phase <= 9 ? Math.floor((phase - 1) / 3) : -1);
  const greedyScanIndex = $derived(greedyScanCodebook >= 0 ? (phase - 1) % 3 : -1);
  const greedyRawReady = $derived(cur.scene === 'sampling' && phase >= 10);
  const greedyMaskReady = $derived(cur.scene === 'sampling' && phase >= 11);
  const greedyRowReady = $derived(cur.scene === 'sampling' && phase >= 12);
  const eocState = $derived(HIGGS_EOC_TRACE[Math.min(phase, HIGGS_EOC_TRACE.length - 1)]);
  const winddownDelayedRowCount = $derived(cur.scene === 'winddown' ? eocState.delayedRows : 0);
  const reverseSliceCount = $derived(cur.scene === 'reverse' ? Math.min(phase, HIGGS_MINI_CODEBOOKS) : 0);
  const reverseActiveCodebook = $derived(cur.scene === 'reverse' && phase >= 1 && phase <= HIGGS_MINI_CODEBOOKS ? phase - 1 : -1);
  const reverseActiveTimeRow = $derived(cur.scene === 'reverse' && phase >= 4 && phase < 4 + HIGGS_REVERSED_ROWS ? phase - 4 : -1);
  const reverseMatchedRowCount = $derived(cur.scene === 'reverse' ? Math.min(Math.max(phase - 3, 0), HIGGS_REVERSED_ROWS) : 0);
  const reverseRestoredCellCount = $derived(reverseSliceCount * HIGGS_REVERSED_ROWS);
  const reverseComplete = $derived(cur.scene === 'reverse' && phase === finalPhase);
  const streamArrivedRows = $derived(cur.scene === 'stream' ? Math.min(phase, HIGGS_STREAM_FIRST_DECODE_ROWS) : 0);
  const streamRawFrames = $derived(Math.max(0, streamArrivedRows - HIGGS_MINI_CODEBOOKS + 1));
  const streamRestoreReady = $derived(cur.scene === 'stream' && phase >= 4);
  const streamEmitReady = $derived(cur.scene === 'stream' && phase >= 5);
  const streamSampleCount = $derived(streamEmitReady ? HIGGS_STREAM_FIRST_SAMPLES.length : 0);
  const trimEventIndex = $derived(cur.scene === 'trim' ? Math.min(Math.max(phase - 1, 0), HIGGS_TRIM_EVENTS.length - 1) : 0);
  const trimVisibleEvents = $derived(cur.scene === 'trim' ? Math.min(Math.max(phase, 0), HIGGS_TRIM_EVENTS.length) : 0);
  const trimActive = $derived(cur.scene === 'trim' && phase >= 1 && phase <= HIGGS_TRIM_EVENTS.length);
  const trimCurrentEvent = $derived(HIGGS_TRIM_EVENTS[trimEventIndex]);
  const trimTotalSamples = $derived(cur.scene === 'trim' && phase > 0 ? trimCurrentEvent.totalSamples : 0);
  const trimDefaultReady = $derived(cur.scene === 'trim' && phase >= 5);
  const trimFullMatch = $derived(cur.scene === 'trim' && phase >= 6);
  const trimDefaultFrames = $derived(trimDefaultReady ? HIGGS_DEFAULT_EVENTS.reduce((sum, event) => sum + event.newFrames, 0) : 0);
  const trimWindowText = (event: (typeof HIGGS_TRIM_EVENTS)[number]) => event.windowEnd - event.windowStart === 1 ? `t${event.windowStart}` : `t${event.windowStart}…t${event.windowEnd - 1}`;
  const trimSampleGroup = (time: number) => `[${HIGGS_TRIM_FRAME_SAMPLES[time][0].toFixed(0)}…${HIGGS_TRIM_FRAME_SAMPLES[time][HIGGS_TRIM_FRAME_SAMPLES[time].length - 1].toFixed(1)}]`;
  const trimEmittedGroups = (event: (typeof HIGGS_TRIM_EVENTS)[number]) => Array.from({ length: event.newFrames }, (_, index) => trimSampleGroup(event.windowStart + event.trimFrames + index)).join('+');
  const reverseSourceRefs = (time: number) => `[${Array.from({ length: HIGGS_MINI_CODEBOOKS }, (_, codebook) => `r${time + codebook}c${codebook}`).join(',')}]`;
  const greedyBest = (codebook: number) => {
    if (codebook < greedyPickCount) return codeText(HIGGS_GREEDY_RAW_ROW[codebook]);
    if (codebook === greedyScanCodebook) return codeText(HIGGS_GREEDY_SCAN_BESTS[codebook][greedyScanIndex]);
    return '—';
  };
  const formatRow = (row: readonly number[]) => `[${row.map(codeText).join(',')}]`;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} data-visible-frame-count={visibleFrameCount} data-visible-code-count={visibleCodeCount} data-delayed-row-count={delayedRowCount} data-delayed-real-count={delayedRealCount} data-fused-lookup-count={fusedLookupCount} data-fused-input-ready={fusedInputReady} data-head-ready={headReady} data-hidden-vector={headReady ? '7,8' : 'waiting'} data-greedy-pick-count={greedyPickCount} data-greedy-scan-codebook={greedyScanCodebook} data-greedy-scan-index={greedyScanIndex} data-greedy-raw-ready={greedyRawReady} data-greedy-mask-ready={greedyMaskReady} data-greedy-next-row={greedyRowReady ? formatRow(HIGGS_GREEDY_DELAYED_ROW) : 'waiting'} data-eoc-delayed-rows={winddownDelayedRowCount} data-eoc-output-rows={cur.scene === 'winddown' ? eocState.outputRows : 0} data-eoc-countdown={cur.scene === 'winddown' ? (eocState.countdown ?? 'none') : 'not-applicable'} data-generation-done={cur.scene === 'winddown' ? eocState.done : false} data-eoc-last-codes={cur.scene === 'winddown' ? formatRow(eocState.lastCodes) : 'not-applicable'} data-eoc-finish={cur.scene === 'winddown' ? (eocState.finish ?? 'pending') : 'not-applicable'} data-reverse-slice-count={reverseSliceCount} data-reverse-restored-cells={reverseRestoredCellCount} data-reverse-matched-rows={reverseMatchedRowCount} data-reverse-active-codebook={reverseActiveCodebook} data-reverse-active-time-row={reverseActiveTimeRow} data-reverse-complete={reverseComplete} data-stream-arrived-rows={streamArrivedRows} data-stream-raw-frames={streamRawFrames} data-stream-restore-ready={streamRestoreReady} data-stream-emitted-samples={streamSampleCount} data-stream-generation-done="false" data-trim-visible-events={trimVisibleEvents} data-trim-active={trimActive} data-trim-delayed-rows={trimActive ? trimCurrentEvent.delayedRows : 0} data-trim-window-start={trimActive ? trimCurrentEvent.windowStart : -1} data-trim-window-end={trimActive ? trimCurrentEvent.windowEnd : -1} data-trim-frames={trimActive ? trimCurrentEvent.trimFrames : 0} data-trim-new-samples={trimActive ? trimCurrentEvent.newSamples : 0} data-trim-total-samples={trimTotalSamples} data-trim-default-ready={trimDefaultReady} data-trim-default-frames={trimDefaultFrames} data-trim-full-match={trimFullMatch}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      {#if cur.scene === 'media'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">{t(phone ? 'codebook = choice table · code = row number' : 'codebook = a table of sound choices · a code = the chosen row number', phone ? '码本 = 声音选项表 · 声音码 = 行号' : '码本是一张声音选项表，声音码是所选那一行的编号')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 77} class="small">frame = {t('one time row across the codebooks', '同一时刻在所有码本里各占一行')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 95} class="small">{t(phone ? 'Real: 8 codebooks · 25 frames/s' : 'The real model has 8 codebooks and 25 frames each second.', phone ? '真实：8 个码本 · 25 帧/秒' : '真实模型有 8 个码本，每秒 25 帧。')}</text>

      <g data-media-unit>
        <rect x={phone ? 18 : 30} y={phone ? 82 : 116} width={phone ? 264 : 660} height={phone ? 54 : 74} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 28 : 48} y={phone ? 104 : 144} class="code strong">{HIGGS_REAL_CODEBOOKS} × {HIGGS_FRAME_RATE} = {HIGGS_CODES_PER_SECOND} codes / second</text>
        <text x={phone ? 28 : 48} y={phone ? 130 : 170} class="code">{phone ? `${fmt(HIGGS_SAMPLE_RATE)} samples/s ÷${HIGGS_FRAME_RATE}/s =${fmt(HIGGS_SAMPLES_PER_FRAME)} samples/frame` : `${fmt(HIGGS_SAMPLE_RATE)} samples/s ÷ ${HIGGS_FRAME_RATE} frames/s = ${fmt(HIGGS_SAMPLES_PER_FRAME)} samples/frame`}</text>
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
      <text data-next-question="delay" x={W / 2} y={phone ? 292 : 470} text-anchor="middle" class="result" opacity={phase >= 7 ? 1 : 0}>{t(phone ? 'Which codebook writes first?' : 'All three codebooks share each time row. Which writes first?', phone ? '哪个码本先写？' : '三个码本共享每个时间行。哪个先写？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? '40 ms per frame · no latency measured' : `${HIGGS_FRAME_MS} ms per frame · no latency or audio quality measured`, phone ? '每帧 40 ms · 未测延迟' : `每帧 ${HIGGS_FRAME_MS} ms · 未测延迟或音质`)}</text>
      {:else if cur.scene === 'delay'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">delay = {t(phone ? 'cb1 waits 1 row · cb2 waits 2' : 'codebook 1 starts one row late; codebook 2 starts two rows late', phone ? '码本 1 晚 1 行 · 码本 2 晚 2 行' : '码本 1 晚一行开始，码本 2 晚两行开始')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 77} class="small">B = BOC {t('start marker', '开始标记')} · E = EOC {t('end marker', '结束标记')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 95} class="small">{HIGGS_MINI_FRAMES} + {HIGGS_MINI_CODEBOOKS} − 1 = {HIGGS_DELAYED_ROWS} rows · {HIGGS_DELAYED_REAL_CELLS} real + {HIGGS_DELAYED_BOC_CELLS} B + {HIGGS_DELAYED_EOC_CELLS} E = 24</text>
      <text x={phone ? 18 : 40} y={phone ? 94 : 118} class="small strong">RAW · 6 × 3</text>
      <text x={phone ? 156 : 400} y={phone ? 94 : 118} class="small strong">DELAYED · {delayedRowCount} / {HIGGS_DELAYED_ROWS} ROWS</text>
      {#each Array(HIGGS_MINI_CODEBOOKS) as _, c}
        <text x={phone ? 33 + c * 34 : 76 + c * 82} y={phone ? 108 : 140} text-anchor="middle" class="tag">cb{c}</text>
        <text x={phone ? 174 + c * 40 : 436 + c * 82} y={phone ? 108 : 140} text-anchor="middle" class="tag">cb{c}</text>
      {/each}
      {#each HIGGS_RAW_CODES as row, r}
        {#each row as code, c}
          <rect x={phone ? 18 + c * 34 : 40 + c * 82} y={phone ? 118 + r * 18 : 150 + r * 28} width={phone ? 30 : 72} height={phone ? 16 : 24} rx="4" fill="var(--accent-soft)" stroke="var(--line)" />
          <text x={phone ? 33 + c * 34 : 76 + c * 82} y={phone ? 130 + r * 18 : 168 + r * 28} text-anchor="middle" class="code">{code}</text>
        {/each}
      {/each}
      <path d={phone ? 'M 126 190 H 144' : 'M 300 250 H 370'} stroke="var(--fg)" stroke-width="2" />
      <path d={phone ? 'M 138 184 L 146 190 L 138 196' : 'M 360 242 L 372 250 L 360 258'} stroke="var(--fg)" stroke-width="2" fill="none" />
      {#each HIGGS_DELAYED_CODES as row, r}
        {@const shown = r < delayedRowCount}
        {#each row as code, c}
          {@const special = code === HIGGS_BOC || code === HIGGS_EOC}
          <g data-delay-cell={`${r}-${c}`} opacity={shown ? 1 : 0.12}>
            <rect x={phone ? 156 + c * 40 : 400 + c * 82} y={phone ? 118 + r * 18 : 150 + r * 28} width={phone ? 36 : 72} height={phone ? 16 : 24} rx="4" fill={special ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={r === delayedRowCount - 1 ? 'var(--fg)' : 'var(--line)'} stroke-width={r === delayedRowCount - 1 ? 2 : 1} />
            <text x={phone ? 174 + c * 40 : 436 + c * 82} y={phone ? 130 + r * 18 : 168 + r * 28} text-anchor="middle" class="code">{codeText(code)}</text>
          </g>
        {/each}
      {/each}
      <rect x={phone ? 18 : 40} y={phone ? 274 : 410} width={phone ? 9 : 10} height={phone ? 9 : 10} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 33 : 58} y={phone ? 282 : 420} class="tag">{t('blue = real codes', '蓝 = 真实码')}</text>
      <rect x={phone ? 156 : 330} y={phone ? 274 : 410} width={phone ? 9 : 10} height={phone ? 9 : 10} rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 171 : 348} y={phone ? 282 : 420} class="tag">{t('orange = B / E markers', '橙 = B / E 标记')}</text>
      <text data-next-question="embedding" x={W / 2} y={phone ? 296 : 462} text-anchor="middle" class="result" opacity={phase >= 9 ? 1 : 0}>{t(phone ? '3 codes → 1 input: how?' : 'One delayed row holds three codes. How do they become one input?', phone ? '3 个码的向量：怎样相加？' : '一个延迟行有三个码，查出的向量怎样相加？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'delay changes position, not values' : 'apply_delay_pattern shifts each codebook by its index', phone ? 'delay 只改位置，不改数值' : 'apply_delay_pattern 按码本序号移动每一列')}</text>
      {:else if cur.scene === 'embedding'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">code table = {t('stored vectors for every codebook entry', '为每个码本条目保存的向量')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 77} class="small">fused input = {t('add the three looked-up vectors', '把查到的三个向量相加')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 95} class="small">head = {t('last scoring layer · L = 1 row', '最后的打分层 · L = 1 行')}</text>
      <g data-delayed-input-row>
        <rect x={phone ? 18 : 30} y={phone ? 78 : 116} width={phone ? 264 : 660} height={phone ? 36 : 50} rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 28 : 48} y={phone ? 92 : 138} class="code">[1,B,B] = [1,{HIGGS_BOC},{HIGGS_BOC}] · D=2</text>
        <text x={phone ? 28 : 48} y={phone ? 108 : 160} class="code">offsets = {t('table starts', '表内起始行')} · [{HIGGS_FUSED_OFFSETS.join(', ')}]</text>
      </g>
      {#each HIGGS_FIRST_FUSED_IDS as id, c}
        {@const shown = c < fusedLookupCount}
        <g data-fused-lookup={c} opacity={shown ? 1 : 0.15}>
          <rect x={phone ? 18 + c * 90 : 30 + c * 230} y={phone ? 120 : 182} width={phone ? 84 : 200} height={phone ? 62 : 118} rx="7" fill="var(--bg)" stroke={c === fusedLookupCount - 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={c === fusedLookupCount - 1 ? 2 : 1} />
          <text x={phone ? 24 + c * 90 : 48 + c * 230} y={phone ? 134 : 206} class="small strong">{phone ? `cb${c}` : `cb${c} · ${c === 0 ? 1 : HIGGS_BOC} + ${HIGGS_FUSED_OFFSETS[c]}`}</text>
          {#if phone}
            <text x={24 + c * 90} y="148" class="code">{c === 0 ? 1 : HIGGS_BOC}+{HIGGS_FUSED_OFFSETS[c]}</text>
            <text x={24 + c * 90} y="162" class="code">= {id}</text>
            <text x={24 + c * 90} y="176" class="code orange">[{HIGGS_TEACHING_VECTORS[c].join(',')}]</text>
          {:else}
            <text x={48 + c * 230} y="236" class="code">id = {id}</text>
            <text x={48 + c * 230} y="268" class="code orange">E[{id}] = [{HIGGS_TEACHING_VECTORS[c].join(',')}]</text>
            <text x={48 + c * 230} y="290" class="tag">{t('constructed vector', '构造向量')}</text>
          {/if}
        </g>
      {/each}
      <g data-fused-sum opacity={fusedInputReady ? 1 : 0.15}>
        <rect x={phone ? 18 : 30} y={phone ? 188 : 320} width={phone ? 264 : 660} height={phone ? 38 : 64} rx="8" fill="var(--gen-soft)" stroke={fusedInputReady ? 'var(--gen)' : 'var(--line)'} />
        <text x={phone ? 28 : 48} y={phone ? 202 : 344} class="small strong">{t('SUM · one backbone input', '相加 · 一条 backbone 输入')}</text>
        <text x={phone ? 28 : 48} y={phone ? 220 : 370} class="code">[1,2]+[10,20]+[100,200] = [{HIGGS_TEACHING_EMBEDDING.join(',')}]</text>
      </g>
      <g data-fused-head opacity={headReady ? 1 : 0.15}>
        <rect x={phone ? 18 : 30} y={phone ? 232 : 400} width={phone ? 264 : 660} height={phone ? 46 : 56} rx="8" fill="var(--bg)" stroke={headReady ? 'var(--gen)' : 'var(--line)'} />
        {#if phone}
          <text x="28" y="244" class="small strong">backbone = {t('main model', '主模型')}</text>
          <text x="28" y="260" class="code">[111,222] → hidden [7,8]</text>
          <text x="28" y="276" class="code">head: hidden → scores [1,3,1026]</text>
        {:else}
          <text x="48" y="422" class="code">backbone = {t('main model', '主模型')} · [111,222] → hidden [7,8] ({t('constructed', '构造')})</text>
          <text x="48" y="444" class="code">head = {t('last scoring layer', '最后的打分层')} · hidden → scores [L,N,V]=[1,3,1026]</text>
        {/if}
      </g>
      {#if !phone}<text x="360" y="474" text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('lookups → [111,222] → backbone → hidden [7,8] → head', '查表 → [111,222] → backbone → hidden [7,8] → head')}</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed vectors · shared input and head' : 'Constructed vectors · the modality embedding and head share this table', phone ? '构造向量 · 输入和 head 共享此表' : '构造向量 · modality embedding 和 head 共享这张表')}</text>
      {:else if cur.scene === 'winddown'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">wind-down = {t('rows still needed after cb0’s E', 'cb0 写 E 后仍需补完的行')}</text>
      {#if phone}
        <text x="18" y="54" class="small">N=3 · N−2={HIGGS_WINDDOWN_ROW_COUNT} {t('row · done=true stops sampling', '行 · done=true 停止采样')}</text>
      {:else}
        <text x="30" y="77" class="small">N=3 · N−2={HIGGS_WINDDOWN_ROW_COUNT} {t('row', '行')} · delay_count={HIGGS_FINAL_DELAY_COUNT}</text>
        <text x="30" y="95" class="small">done=true → {t('no more sampling', '停止采样')}</text>
      {/if}
      {#each Array(HIGGS_MINI_CODEBOOKS) as _, c}
        <text x={phone ? 69 + c * 66 : 82 + c * 88} y={phone ? 68 : 130} text-anchor="middle" class="tag">cb{c}</text>
      {/each}
      {#each HIGGS_DELAYED_CODES as row, r}
        {@const shown = r < eocState.delayedRows}
        <text x={phone ? 18 : 30} y={phone ? 88 + r * 14 : 168 + r * 32} class="tag">r{r}</text>
        {#each row as code, c}
          {@const special = code === HIGGS_BOC || code === HIGGS_EOC}
          <g data-eoc-cell={`${r}-${c}`} opacity={shown ? 1 : 0.12}>
            <rect x={phone ? 40 + c * 66 : 44 + c * 88} y={phone ? 76 + r * 14 : 150 + r * 32} width={phone ? 58 : 76} height={phone ? 12 : 26} rx="4" fill={special ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={r === eocState.delayedRows - 1 ? 'var(--fg)' : 'var(--line)'} stroke-width={r === eocState.delayedRows - 1 ? 2 : 1} />
            <text x={phone ? 69 + c * 66 : 82 + c * 88} y={phone ? 88 + r * 14 : 168 + r * 32} text-anchor="middle" class="code">{codeText(code)}</text>
          </g>
        {/each}
      {/each}
      {#if !phone}
        <text x="400" y="132" class="small strong">{t('RETURNED ROWS AND STATE', '返回的行与状态')}</text>
        <text x="400" y="154" class="code">{t('before r6 · 6 rows · last input=r5', 'r6 前 · 6 行 · 最后输入=r5')}</text>
        <g data-eoc-detection opacity={phase >= 1 ? 1 : 0}>
          <rect x="390" y="166" width="300" height="100" rx="8" fill="var(--bg)" stroke={phase === 1 ? 'var(--fg)' : 'var(--line)'} />
          <text x="408" y="190" class="code strong">r6 · {t('returned', '返回')} {formatRow(HIGGS_DELAYED_CODES[HIGGS_EOC_ROW_INDEX])}</text>
          <text x="408" y="214" class="code">{t('rows left=1 · done=false', '剩余行=1 · done=false')}</text>
          <text x="408" y="238" class="code">{t('output=7 rows · last input=r6', '输出=7 行 · 最后输入=r6')}</text>
          <text x="408" y="256" class="tag">{t('cb1 finishes 17 · cb2 writes 15', 'cb1 写完 17 · cb2 写入 15')}</text>
        </g>
        <g data-eoc-winddown opacity={phase >= 2 ? 1 : 0}>
          <rect x="390" y="280" width="300" height="126" rx="8" fill="var(--bg)" stroke={phase >= 2 ? 'var(--fg)' : 'var(--line)'} />
          <text x="408" y="304" class="code strong">r7 · {t('returned', '返回')} {formatRow(HIGGS_DELAYED_CODES[HIGGS_WINDDOWN_ROW_INDEX])}</text>
          <text x="408" y="328" class="code">{t('rows left=0 · done=true', '剩余行=0 · done=true')}</text>
          <text x="408" y="352" class="code">{t(`output=${eocState.outputRows} rows`, `输出=${eocState.outputRows} 行`)} · {phase >= 3 ? t('r7 appended', 'r7 已追加') : t('not appended yet', '尚未追加')}</text>
          <text x="408" y="376" class="code">{t('last input', '最后输入')}={formatRow(eocState.lastCodes)}</text>
          <text x="408" y="396" class="tag">{t('cb1 writes E · cb2 finishes 18', 'cb1 写入 E · cb2 写完 18')}</text>
        </g>
        <text x="400" y="430" class="code" opacity={phase >= 3 ? 1 : 0}>{phase >= 4 ? t('finish reason=EOC · no next input', '结束原因=EOC · 没有下一次输入') : t('r7 appended · no next input', 'r7 已追加 · 没有下一次输入')}</text>
        <rect x="30" y="424" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="48" y="433" class="tag">{t('blue = real codes', '蓝 = 真实码')}</text>
        <rect x="180" y="424" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="198" y="433" class="tag">{t('orange = B / E markers', '橙 = B / E 标记')}</text>
        <text data-next-question="reverse-delay" x="360" y="468" text-anchor="middle" class="result" opacity={phase === finalPhase ? 1 : 0}>{t('Eight delayed rows must become six time rows. How?', '八个延迟行怎样还原成六个时间行？')}</text>
        <text x="360" y="490" text-anchor="middle" class="footnote">{t('Constructed tail rows · the sampler does not force 17, 15 or 18', '构造收尾行 · 采样器不强制 17、15 或 18')}</text>
      {:else}
        <g data-eoc-detection opacity={phase >= 1 ? 1 : 0}>
          <text x="26" y="202" class="code">r6 {formatRow(HIGGS_DELAYED_CODES[HIGGS_EOC_ROW_INDEX])} · {t('left=1', '剩余=1')} · done=false</text>
        </g>
        <g data-eoc-winddown opacity={phase >= 2 ? 1 : 0}>
          <text x="26" y="218" class="code">r7 {formatRow(HIGGS_DELAYED_CODES[HIGGS_WINDDOWN_ROW_INDEX])} · {t('left=0', '剩余=0')} · done=true</text>
          <text x="26" y="234" class="code">{t(`output=${eocState.outputRows} rows`, `输出=${eocState.outputRows} 行`)} · {phase >= 3 ? t('appended', '已追加') : t('pending', '待追加')}</text>
        </g>
        <text x="26" y="250" class="code">{t('last input', '最后输入')}={formatRow(eocState.lastCodes)}{phase >= 3 ? t(' · no next input', ' · 没有下一次输入') : ''}</text>
        <text x="26" y="266" class="code" opacity={phase >= 4 ? 1 : 0}>{t('finish reason=EOC', '结束原因=EOC')}</text>
        <rect x="18" y="276" width="8" height="8" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="32" y="284" class="tag">{t('real', '真实码')}</text>
        <rect x="104" y="276" width="8" height="8" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="118" y="284" class="tag">B / E</text>
        <text data-next-question="reverse-delay" x="150" y="300" text-anchor="middle" class="result" opacity={phase === finalPhase ? 1 : 0}>{t('8 rows → 6 time rows: how?', '8 行 → 6 个时间行：怎么还原？')}</text>
        <text x="150" y="318" text-anchor="middle" class="footnote">{t('constructed tail · codes are sampled, not forced', '构造收尾 · 这些码来自采样，不是强制填入')}</text>
      {/if}
      {:else if cur.scene === 'reverse'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">reverse-delay = {t('read each codebook’s column', '读每个码本的一竖列')}</text>
      {#if phone}
        <text x="18" y="54" class="small">{t('sound decoder = codes → sound', '声音解码器 = 声音码 → 声音')}</text>
        <text x="18" y="70" class="small">rows=8−(3−1)=6 · restored[t,c]=delayed[t+c,c]</text>
      {:else}
        <text x="30" y="77" class="small">rows = L−(N−1) = 8−(3−1) = {HIGGS_REVERSED_ROWS}</text>
        <text x="30" y="95" class="small">{t('sound decoder = codes → sound', '声音解码器 = 声音码 → 声音')} · restored[t,c] = delayed[t+c,c]</text>
      {/if}
      <text x={phone ? 18 : 30} y={phone ? 88 : 118} class="small strong">DELAYED · 8 ROWS</text>
      <text x={phone ? 174 : 440} y={phone ? 88 : 118} class="small strong">{#if phone}{t(`RESTORED ${reverseRestoredCellCount}/18`, `已还原 · ${reverseRestoredCellCount}/18 格`)}{:else}{t('RESTORED', '已还原')} · {reverseRestoredCellCount}/18 {t('CELLS', '格')}{/if}</text>
      {#each Array(HIGGS_MINI_CODEBOOKS) as _, c}
        <text x={phone ? 49 + c * 34 : 82 + c * 88} y={phone ? 104 : 140} text-anchor="middle" class="tag">cb{c}</text>
        <text x={phone ? 203 + c * 30 : 476 + c * 82} y={phone ? 104 : 140} text-anchor="middle" class="tag">cb{c}</text>
      {/each}
      {#each HIGGS_DELAYED_CODES as row, r}
        <text x={phone ? 28 : 36} y={phone ? 122 + r * 15 : 168 + r * 28} text-anchor="end" class="tag">r{r}</text>
        {#each row as code, c}
          {@const special = code === HIGGS_BOC || code === HIGGS_EOC}
          {@const selected = (reverseActiveCodebook === c && r >= c && r < c + HIGGS_REVERSED_ROWS) || (reverseActiveTimeRow >= 0 && r === reverseActiveTimeRow + c)}
          <g data-reverse-cell={`${r}-${c}`} data-reverse-selected={selected}>
            <rect x={phone ? 34 + c * 34 : 44 + c * 88} y={phone ? 112 + r * 15 : 150 + r * 28} width={phone ? 30 : 76} height={phone ? 12 : 26} rx="4" fill={special ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={selected ? 'var(--fg)' : 'var(--line)'} stroke-width={selected ? 2 : 1} />
            <text x={phone ? 49 + c * 34 : 82 + c * 88} y={phone ? 122 + r * 15 : 168 + r * 28} text-anchor="middle" class="code">{codeText(code)}</text>
          </g>
        {/each}
      {/each}
      <path d={phone ? 'M 140 170 H 164' : 'M 330 250 H 400'} stroke="var(--fg)" stroke-width="2" />
      <path d={phone ? 'M 158 164 L 166 170 L 158 176' : 'M 390 242 L 402 250 L 390 258'} stroke="var(--fg)" stroke-width="2" fill="none" />
      {#each HIGGS_REVERSED_CODES as row, time}
        <text x={phone ? 184 : 432} y={phone ? 122 + time * 15 : 168 + time * 32} text-anchor="end" class="tag">t{time}</text>
        {#each row as code, c}
          {@const shown = c < reverseSliceCount}
          {@const current = reverseActiveCodebook === c || reverseActiveTimeRow === time}
          <g data-restored-cell={`${time}-${c}`} opacity={shown ? 1 : 0.12}>
            <rect x={phone ? 190 + c * 30 : 440 + c * 82} y={phone ? 112 + time * 15 : 150 + time * 32} width={phone ? 26 : 72} height={phone ? 12 : 26} rx="4" fill="var(--accent-soft)" stroke={current && shown ? 'var(--fg)' : 'var(--line)'} stroke-width={current && shown ? 2 : 1} />
            <text x={phone ? 203 + c * 30 : 476 + c * 82} y={phone ? 122 + time * 15 : 168 + time * 32} text-anchor="middle" class="code">{code}</text>
          </g>
        {/each}
      {/each}
      <text data-reverse-formula x={phone ? 18 : 30} y={phone ? 244 : 400} class="code strong">
        {#if phase === 0}{t('Start with cb0: read delayed r0…r5', '先读 cb0：取延迟行 r0…r5')}
        {:else if reverseActiveCodebook >= 0}cb{reverseActiveCodebook} ← r{reverseActiveCodebook}…r{reverseActiveCodebook + HIGGS_REVERSED_ROWS - 1} = {formatRow(HIGGS_REVERSE_SLICES[reverseActiveCodebook])}
        {:else if reverseActiveTimeRow >= 0}t{reverseActiveTimeRow} = {reverseSourceRefs(reverseActiveTimeRow)} = {formatRow(HIGGS_REVERSED_CODES[reverseActiveTimeRow])}
        {:else}{t('restored = Step 1’s original time grid', '还原结果 = 第 1 步原来的时间网格')}{/if}
      </text>
      <text data-reverse-status x={phone ? 18 : 30} y={phone ? 260 : 422} class="code">
        {#if phase === 0}{t('0/18 cells restored · 0/6 rows checked', '已还原 0/18 格 · 已核对 0/6 行')}
        {:else if reverseActiveCodebook >= 0}{t(`${reverseRestoredCellCount}/18 cells restored · real codes only`, `已还原 ${reverseRestoredCellCount}/18 格 · 全是真实码`)}
        {:else if reverseActiveTimeRow >= 0}{t(`matches Step 1 · ${reverseMatchedRowCount}/6 rows checked`, `与第 1 步相同 · 已核对 ${reverseMatchedRowCount}/6 行`)}
        {:else}{t('6/6 rows match · 18 codes → sound decoder', '6/6 行相同 · 18 个真实码 → 声音解码器')}{/if}
      </text>
      <rect x={phone ? 18 : 30} y={phone ? 270 : 436} width={phone ? 8 : 10} height={phone ? 8 : 10} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 32 : 48} y={phone ? 278 : 446} class="tag">{t('real codes', '真实码')}</text>
      <rect x={phone ? 104 : 170} y={phone ? 270 : 436} width={phone ? 8 : 10} height={phone ? 8 : 10} rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 118 : 188} y={phone ? 278 : 446} class="tag">B / E</text>
      <text data-next-question="streaming" x={W / 2} y={phone ? 300 : 470} text-anchor="middle" class="result" opacity={reverseComplete ? 1 : 0}>{t(phone ? 'Sound decoder: wait for all 8 rows?' : 'Must the sound decoder wait for all eight delayed rows?', phone ? '声音解码器要等齐八行吗？' : '声音解码器必须等齐八个延迟行吗？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'reverse_delay_pattern · no audio decoded' : 'reverse_delay_pattern · B and E stay outside the three slices', phone ? 'reverse_delay_pattern · 这里还不解码' : 'reverse_delay_pattern · B 和 E 不在这三段切片里')}</text>
      {:else if cur.scene === 'stream'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      {#if phone}
        <text x="18" y="38" class="small">streaming = {t('send sound before generation ends', '生成结束前先发声音')}</text>
        <text x="18" y="54" class="small">initial_codec_chunk_frames={HIGGS_STREAM_TEACHING_INITIAL_FRAMES}</text>
        <text x="18" y="70" class="small">{t('teaching setting · first decode after 1 frame', '教学设置 · 还原 1 帧就首次解码')}</text>
        <text x="18" y="86" class="small">N=3 · {t('first decode rows', '首次解码行数')}</text>
        <text x="18" y="102" class="code">max(N, 1+N−1) = {HIGGS_STREAM_FIRST_DECODE_ROWS}</text>
      {:else}
        <text x="30" y="55" class="small">streaming = {t('send each finished sound chunk before generation ends', '生成结束前，先发出每段已经完成的声音')}</text>
        <text x="30" y="77" class="small">initial_codec_chunk_frames={HIGGS_STREAM_TEACHING_INITIAL_FRAMES} · {t('teaching setting: first decode after one restored frame', '教学设置：还原一帧就首次解码')}</text>
        <text x="30" y="95" class="small">first decode rows = max(N, 1+N−1) = max(3,3) = {HIGGS_STREAM_FIRST_DECODE_ROWS}</text>
      {/if}
      <text x={phone ? 18 : 30} y={phone ? 122 : 122} class="small strong">{t('DELAYED ROWS ARRIVING', '延迟行陆续到达')} · {streamArrivedRows}/8</text>
      {#each Array(HIGGS_MINI_CODEBOOKS) as _, c}
        <text x={phone ? 49 + c * 42 : 82 + c * 88} y={phone ? 136 : 140} text-anchor="middle" class="tag">cb{c}</text>
      {/each}
      {#each HIGGS_DELAYED_CODES.slice(0, HIGGS_STREAM_FIRST_DECODE_ROWS) as row, r}
        {@const arrived = r < streamArrivedRows}
        <g data-stream-row={r} data-stream-arrived={arrived} opacity={arrived ? 1 : 0.16}>
          <text x={phone ? 28 : 36} y={phone ? 150 + r * 18 : 164 + r * 25} text-anchor="end" class="tag">r{r}</text>
          {#each row as code, c}
            {@const special = arrived && (code === HIGGS_BOC || code === HIGGS_EOC)}
            <rect x={phone ? 34 + c * 42 : 44 + c * 88} y={phone ? 140 + r * 18 : 146 + r * 25} width={phone ? 36 : 76} height={phone ? 13 : 22} rx="4" fill={special ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={r === streamArrivedRows - 1 ? 'var(--fg)' : 'var(--line)'} stroke-width={r === streamArrivedRows - 1 ? 2 : 1} />
            <text x={phone ? 49 + c * 42 : 82 + c * 88} y={phone ? 150 + r * 18 : 164 + r * 25} text-anchor="middle" class="code">{arrived ? codeText(code) : '·'}</text>
          {/each}
        </g>
      {/each}
      <g data-stream-pending opacity="0.65">
        <rect x={phone ? 34 : 44} y={phone ? 194 : 221} width={phone ? 120 : 252} height="42" rx="4" fill="none" stroke="var(--line)" stroke-dasharray="4 3" />
        <text x={phone ? 94 : 170} y={phone ? 208 : 235} text-anchor="middle" class="tag">r3…r7</text>
        <text x={phone ? 94 : 170} y={phone ? 226 : 253} text-anchor="middle" class="tag">{t(`${HIGGS_STREAM_ROWS_REMAINING} rows not generated`, `${HIGGS_STREAM_ROWS_REMAINING} 行尚未生成`)}</text>
      </g>
      <path d={phone ? 'M 158 166 H 166' : 'M 306 190 H 330'} stroke="var(--fg)" stroke-width="2" />
      <path d={phone ? 'M 162 162 L 168 166 L 162 170' : 'M 322 184 L 332 190 L 322 196'} stroke="var(--fg)" stroke-width="2" fill="none" />
      <g data-stream-restored opacity={streamRestoreReady ? 1 : 0.16}>
        <rect x={phone ? 170 : 340} y={phone ? 140 : 146} width={phone ? 112 : 350} height={phone ? 48 : 76} rx="7" fill="var(--accent-soft)" stroke={streamRestoreReady ? 'var(--fg)' : 'var(--line)'} />
        {#if phone}
          <text x="180" y="155" class="small strong">{streamRestoreReady ? 't0' : t('waiting for r2', '等待 r2')}</text>
          <text x="180" y="174" class="code">{streamRestoreReady ? formatRow(HIGGS_STREAM_FIRST_TIME_ROW) : '—'}</text>
        {:else}
          <text x="358" y="168" class="small strong">{streamRestoreReady ? t('FIRST COMPLETE TIME ROW', '第一个完整时间行') : t('TIME ROW · waiting for r2', '时间行 · 等待 r2')}</text>
          <text x="358" y="192" class="code">{streamRestoreReady ? `t0 = ${reverseSourceRefs(0)} = ${formatRow(HIGGS_STREAM_FIRST_TIME_ROW)}` : 't0 = —'}</text>
          <text x="358" y="214" class="tag">{t('reverse-delay → sound decoder', 'reverse-delay → 声音解码器')}</text>
        {/if}
      </g>
      <g data-stream-audio opacity={streamEmitReady ? 1 : 0.16}>
        <rect x={phone ? 170 : 340} y={phone ? 196 : 244} width={phone ? 112 : 350} height={phone ? 46 : 92} rx="7" fill="var(--bg)" stroke={streamEmitReady ? 'var(--fg)' : 'var(--line)'} stroke-width={streamEmitReady ? 2 : 1} />
        {#if phone}
          <text x="180" y="211" class="small strong">{streamEmitReady ? t('STREAM · 4 samples', '流式 · 4 个采样') : t('STREAM · waiting', '流式 · 等待')}</text>
          <text x="180" y="229" class="code">{streamEmitReady ? '[0,1,2,3]' : '—'}</text>
        {:else}
          <text x="358" y="268" class="small strong">{streamEmitReady ? t('FIRST STREAM CHUNK → PLAYER', '第一段流式声音 → 播放器') : t('STREAM CHUNK · waiting', '流式声音 · 等待')}</text>
          <text x="358" y="292" class="code">{streamEmitReady ? t('1 frame · 4 constructed samples · [0,1,2,3]', '1 帧 · 4 个构造采样 · [0,1,2,3]') : t('0 samples emitted', '已发 0 个采样')}</text>
          <text x="358" y="320" class="code">generation_done=false</text>
        {/if}
      </g>
      <text data-stream-formula x={phone ? 18 : 30} y={phone ? 256 : 374} class="code">{phone ? `t0 = ${reverseSourceRefs(0)}` : `raw_total = max(0, ${streamArrivedRows}−3+1) = ${streamRawFrames}`}</text>
      <text data-stream-status x={phone ? 18 : 30} y={phone ? 272 : 398} class="code">{phone ? t(`raw=${streamRawFrames} · emitted=${streamSampleCount} · done=false`, `raw=${streamRawFrames} · 已发采样=${streamSampleCount} · done=false`) : t(`emitted raw frames=${streamRawFrames > 0 && streamEmitReady ? 1 : 0} · audio samples=${streamSampleCount}`, `已发声音帧=${streamRawFrames > 0 && streamEmitReady ? 1 : 0} · 已发采样=${streamSampleCount}`)}</text>
      <rect x={phone ? 18 : 30} y={phone ? 280 : 420} width={phone ? 8 : 10} height={phone ? 8 : 10} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 32 : 48} y={phone ? 288 : 430} class="tag">{t('real codes', '真实码')}</text>
      <rect x={phone ? 104 : 170} y={phone ? 280 : 420} width={phone ? 8 : 10} height={phone ? 8 : 10} rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 118 : 188} y={phone ? 288 : 430} class="tag">B / E</text>
      <text data-next-question="stream-overlap" x={W / 2} y={phone ? 304 : 468} text-anchor="middle" class="result" opacity={streamEmitReady ? 1 : 0}>{t(phone ? 'Reread t0: play it twice?' : 'A later decode rereads t0. How does the player avoid hearing it twice?', phone ? '重读 t0：会播两次吗？' : '后面的解码重读 t0，播放器怎样避免播两次？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed 4 samples · no audio run' : 'Teaching initial chunk = 1 frame · constructed four-sample decoder · no audio run', phone ? '构造 4 个采样 · 未运行声音解码' : '教学首块 = 1 帧 · 构造四采样解码器 · 未运行声音解码')}</text>
      {:else if cur.scene === 'trim'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">trim = {t('cut samples already sent to the player', '裁掉已发给播放器的采样')}</text>
      <text x={phone ? 18 : 30} y={phone ? 54 : 77} class="small">{t(phone ? 'new fake = sum + {0,.1,.2,.3,.4} · tail at done' : 'new public fake = code sum + {0,.1,.2,.3,.4} · tail waits for done', phone ? '新构造 = 码值和 + {0,.1,.2,.3,.4} · 尾部等结束' : '新的公开构造解码器 = 码值和 + {0,.1,.2,.3,.4} · 尾部等结束')}</text>
      <text x={phone ? 18 : 30} y={phone ? 70 : 95} class="small">{t(phone ? 'same codes' : 'same 18 codes', '同样的 18 个码')} · tail = [{HIGGS_TRIM_TAIL_SAMPLES.join(',')}]</text>
      {#if !phone}
      <text x="30" y="119" class="small strong">{t('TEACHING STREAM · delayed rows 3, 5, 7, then done at 8', '教学流 · 延迟行 3、5、7，最后在第 8 行结束')}</text>
      {#each HIGGS_TRIM_EVENTS as event, index}
        {@const seen = index < trimVisibleEvents}
        {@const active = trimActive && index === trimEventIndex}
        <g data-trim-event={index} data-trim-event-seen={seen} data-trim-event-new-samples={seen ? event.newSamples : 0} opacity={seen || index === 0 ? 1 : 0}>
          <rect x="30" y={132 + index * 64} width="390" height="60" rx="7" fill="var(--bg)" stroke={active ? 'var(--fg)' : 'var(--line)'} stroke-width={active ? 2 : 1} />
          {#if seen}
            <text x="48" y={150 + index * 64} class="code strong">r{event.delayedRows}{event.final ? ' done' : ''} · {trimWindowText(event)}{event.final ? ' + tail' : ''}</text>
            <text x="48" y={169 + index * 64} class="code">{event.trimFrames === 0 ? t('trim 0 old samples', '裁掉 0 个旧采样') : t(`trim t${event.windowStart} = ${event.trimFrames * HIGGS_TRIM_SAMPLES_PER_FRAME} old samples`, `裁掉 t${event.windowStart} 的 ${event.trimFrames * HIGGS_TRIM_SAMPLES_PER_FRAME} 个旧采样`)}</text>
            <text x="48" y={187 + index * 64} class="code">emit {trimEmittedGroups(event)}{event.final ? '+tail' : ''} = {event.newSamples} · {t(`total ${event.totalSamples}`, `共 ${event.totalSamples}`)}</text>
          {:else}
            <text x="48" y="169" class="code">{t('waiting for the first decode · 0 samples emitted', '等待第一次解码 · 已发 0 个采样')}</text>
          {/if}
        </g>
      {/each}
      <g data-trim-default opacity={trimDefaultReady ? 1 : 0}>
        <rect x="440" y="132" width="250" height="256" rx="8" fill="var(--bg)" stroke={phase === 5 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 5 ? 2 : 1} />
        <text x="458" y="152" class="small strong">{t('NON-FINAL DEFAULT', '真实默认 · 非最终')}</text>
        <text x="458" y="170" class="small">8 cb · first 20 · +{HIGGS_DEFAULT_STREAM_ROWS} rows</text>
        <text x="458" y="188" class="small">{t(`hold back ${HIGGS_DEFAULT_HOLDBACK_FRAMES} = leave 4 for later`, `留 ${HIGGS_DEFAULT_HOLDBACK_FRAMES} 帧以后发`)}</text>
        {#each HIGGS_DEFAULT_EVENTS as event, index}
          {@const previousFrames = index === 0 ? 0 : HIGGS_DEFAULT_EVENTS[index - 1].emitUntil}
          <text x="458" y={216 + index * 54} class="code strong">{index === 0 ? `row ${event.delayedRows}` : `${HIGGS_DEFAULT_EVENTS[index - 1].delayedRows}+${HIGGS_DEFAULT_STREAM_ROWS}=${event.delayedRows}`} → {event.newFrames} new</text>
          <text x="458" y={234 + index * 54} class="code">raw={event.delayedRows}−8+1={event.rawTotal}</text>
          <text x="458" y={252 + index * 54} class="code">{index === 0 ? `new=${event.emitUntil}−0=${event.newFrames}` : `${event.rawTotal}−${HIGGS_DEFAULT_HOLDBACK_FRAMES}=${event.emitUntil} · ${event.emitUntil}−${previousFrames}=${event.newFrames}`}</text>
        {/each}
        <text x="458" y="380" class="code">{HIGGS_DEFAULT_EVENTS.map((event) => event.newFrames).join('+')}={trimDefaultFrames} frames</text>
      </g>
      <g data-trim-equality opacity={trimFullMatch ? 1 : 0}>
        <text x="30" y="408" class="code strong">5 + 10 + 10 + 8 = {HIGGS_TRIM_FULL_SAMPLES.length} = full decode (6×5 + 3)</text>
        <text x="30" y="432" class="code">[t0] + [t1,t2] + [t3,t4] + [t5,tail] → player</text>
        <text x="30" y="460" class="result">{t('33/33 samples reach the player; each frame plays once.', '33/33 个采样交给播放器，每帧只播一次。')}</text>
      </g>
      <text x="360" y="490" text-anchor="middle" class="footnote">{t('Constructed samples · default schedule from the public test · no audio run', '构造采样 · 默认日程来自公开测试 · 未运行声音解码')}</text>
      {:else}
      <text x="18" y="88" class="small strong">{t('TEACHING · rows 3, 5, 7, done at 8', '教学流 · 第 3、5、7 行，第 8 行结束')}</text>
      {#each HIGGS_TRIM_EVENTS as event, index}
        {@const seen = index < trimVisibleEvents}
        {@const active = trimActive && index === trimEventIndex}
        <g data-trim-event={index} data-trim-event-seen={seen} data-trim-event-new-samples={seen ? event.newSamples : 0} opacity={seen || index === 0 ? 1 : 0}>
          <rect x="18" y={96 + index * 32} width="264" height="30" rx="5" fill="var(--bg)" stroke={active ? 'var(--fg)' : 'var(--line)'} stroke-width={active ? 2 : 1} />
          {#if seen}
            <text x="26" y={107 + index * 32} class="code">r{event.delayedRows}{event.final ? '✓' : ''} · {trimWindowText(event)}{event.final ? '+tail' : ''} · trim {event.trimFrames === 0 ? '0' : `t${event.windowStart}=5`}</text>
            <text x="26" y={122 + index * 32} class="code">{trimEmittedGroups(event)}{event.final ? '+tail' : ''}={event.newSamples} · {t(`Σ${event.totalSamples}`, `共${event.totalSamples}`)}</text>
          {:else}
            <text x="26" y="114" class="code">{t('waiting for r3 · emitted=0', '等待 r3 · 已发=0')}</text>
          {/if}
        </g>
      {/each}
      <text data-trim-equality x="18" y="238" class="code strong" opacity={trimFullMatch ? 1 : 0}>{t('33/33 → player · 5+10+10+8=6×5+3', '33/33 → 播放器 · 5+10+10+8=6×5+3')}</text>
      <g data-trim-default opacity={trimDefaultReady ? 1 : 0}>
        <text x="18" y="254" class="small strong">{t('NON-FINAL · 8 cb · +75 rows · keep 4 for later', '非最终默认 · 8 码本 · +75 行 · 留 4 帧以后发')}</text>
        {#each HIGGS_DEFAULT_EVENTS as event, index}
          {@const previousFrames = index === 0 ? 0 : HIGGS_DEFAULT_EVENTS[index - 1].emitUntil}
          <text x="18" y={270 + index * 16} class="code">{event.delayedRows}:{event.delayedRows}−8+1={event.rawTotal}{index === 0 ? `→+${event.newFrames}` : `·${event.rawTotal}−${HIGGS_DEFAULT_HOLDBACK_FRAMES}=${event.emitUntil}·${event.emitUntil}−${previousFrames}=${event.newFrames}`}</text>
        {/each}
      </g>
      <text x="150" y="318" text-anchor="middle" class="footnote">{t('constructed samples · no audio run', '构造采样 · 未运行声音解码')}</text>
      {/if}
      {:else}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">greedy = {t('pick the highest score in each codebook', '每个码本都选最高分')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 77} class="small">{phone ? 'temp' : 'temperature'}={HIGGS_GREEDY_TEMPERATURE} → greedy · {t(`3 shown · other ${fmt(HIGGS_UNSHOWN_CANDIDATES)} lower`, `展示 3 个 · 其余 ${fmt(HIGGS_UNSHOWN_CANDIDATES)} 个更低`)}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 95} class="small">Step 3 head → 3 × {fmt(HIGGS_CODEBOOK_VOCAB)} scores</text>
      {#if !phone}
        <text x="48" y="132" class="small strong">{t('codebook', '码本')}</text>
        <text x="150" y="132" class="small strong">{t('candidate code · score · same bar scale', '候选码 · 分数 · 同一柱长比例')}</text>
        {#each HIGGS_GREEDY_SCORE_ROWS as row, c}
          <rect x="30" y={142 + c * 60} width="660" height="52" rx="7" fill={c < greedyPickCount ? 'var(--accent-soft)' : 'var(--bg)'} stroke={c < greedyPickCount ? 'var(--accent)' : 'var(--line)'} />
          <text x="48" y={174 + c * 60} class="small strong">cb{c}</text>
          {#each row as candidate, j}
            {@const picked = candidate.code === HIGGS_GREEDY_RAW_ROW[c]}
            <g data-greedy-candidate={`${c}-${j}`} opacity={c < greedyPickCount && !picked ? 0.35 : 1}>
              <rect data-greedy-scan-outline={c === greedyScanCodebook && j === greedyScanIndex} x={142 + j * 165} y={148 + c * 60} width="148" height="41" rx="4" fill="none" stroke={c === greedyScanCodebook && j === greedyScanIndex ? 'var(--fg)' : 'none'} />
              <text x={150 + j * 165} y={164 + c * 60} class="code">{codeText(candidate.code)} · {candidate.score.toFixed(1)}</text>
              <rect x={150 + j * 165} y={174 + c * 60} width={candidate.score * 42} height="9" rx="3" fill={c < greedyPickCount && picked ? 'var(--accent)' : 'var(--line)'} />
            </g>
          {/each}
          <text data-greedy-best={c} x="640" y={174 + c * 60} text-anchor="middle" class="code strong">best {greedyBest(c)}</text>
        {/each}
        <rect x="30" y="326" width="10" height="10" rx="2" fill="var(--accent)" />
        <text x="48" y="335" class="tag">{t('blue = greedy pick', '蓝 = greedy 选中的码')}</text>
        <rect x="330" y="326" width="10" height="10" rx="2" fill="var(--gen)" />
        <text x="348" y="335" class="tag">{t('orange = delay replacement', '橙 = delay 替换')}</text>
        <g data-greedy-raw opacity={greedyRawReady ? 1 : 0}>
          <rect x="30" y="350" width="300" height="52" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="48" y="380" class="code">greedy → {formatRow(HIGGS_GREEDY_RAW_ROW)}</text>
        </g>
        <g data-greedy-mask opacity={greedyMaskReady ? 1 : 0}>
          <rect x="350" y="350" width="340" height="52" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="368" y="370" class="code">delay_count={HIGGS_NEXT_DELAY_COUNT} · cb2 still waits</text>
          <text x="368" y="390" class="code">cb2: 3 → B</text>
        </g>
        <g data-greedy-next-row opacity={greedyRowReady ? 1 : 0}>
          <rect x="30" y="410" width="660" height="42" rx="7" fill="var(--bg)" stroke="var(--fg)" />
          <text x="48" y="436" class="code strong">NEXT ROW · {formatRow(HIGGS_GREEDY_DELAYED_ROW)} → next fused input</text>
        </g>
        <text data-next-question="eoc-winddown" x="360" y="468" text-anchor="middle" class="result" opacity={phase === finalPhase ? 1 : 0}>{t('After delay, if cb0 picks E, why do cb1 and cb2 get one more row?', 'delay 结束后，cb0 选 E，为什么 cb1 和 cb2 还写一行？')}</text>
        <text x="360" y="490" text-anchor="middle" class="footnote">{t('Constructed scores · greedy example · no model run', '构造分数 · greedy 示例 · 未运行模型')}</text>
      {:else}
        {#each HIGGS_GREEDY_SCORE_ROWS as row, c}
          <rect x="18" y={84 + c * 42} width="264" height="36" rx="6" fill={c < greedyPickCount ? 'var(--accent-soft)' : 'var(--bg)'} stroke={c < greedyPickCount ? 'var(--accent)' : 'var(--line)'} />
          <text x="26" y={99 + c * 42} class="code strong">cb{c}</text>
          {#each row as candidate, j}
            <rect data-greedy-scan-outline={c === greedyScanCodebook && j === greedyScanIndex} x={58 + j * 68} y={88 + c * 42} width="60" height="16" rx="3" fill="none" stroke={c === greedyScanCodebook && j === greedyScanIndex ? 'var(--fg)' : 'none'} />
            <text data-greedy-candidate={`${c}-${j}`} x={62 + j * 68} y={99 + c * 42} class="code">{codeText(candidate.code)}:{candidate.score.toFixed(1)}</text>
          {/each}
          <text data-greedy-best={c} x="26" y={114 + c * 42} class="code">{c < greedyPickCount ? `pick → ${codeText(HIGGS_GREEDY_RAW_ROW[c])} · ` : ''}best {greedyBest(c)}</text>
        {/each}
        <g data-greedy-raw opacity={greedyRawReady ? 1 : 0}>
          <rect x="18" y="214" width="9" height="9" rx="2" fill="var(--accent)" />
          <text x="33" y="222" class="code">greedy → {formatRow(HIGGS_GREEDY_RAW_ROW)}</text>
        </g>
        <g data-greedy-mask opacity={greedyMaskReady ? 1 : 0}>
          <rect x="18" y="232" width="9" height="9" rx="2" fill="var(--gen)" />
          <text x="33" y="240" class="code">delay_count={HIGGS_NEXT_DELAY_COUNT} · cb2 waits</text>
          <text x="33" y="257" class="code">cb2: 3 → B</text>
        </g>
        <g data-greedy-next-row opacity={greedyRowReady ? 1 : 0}>
          <rect x="18" y="264" width="264" height="26" rx="6" fill="var(--bg)" stroke="var(--fg)" />
          <text x="28" y="282" class="code strong">{formatRow(HIGGS_GREEDY_DELAYED_ROW)} → next input</text>
        </g>
        <text data-next-question="eoc-winddown" x="150" y="302" text-anchor="middle" class="result" opacity={phase === finalPhase ? 1 : 0}>{t('After delay · cb0 = E: one more row?', 'delay 后 · cb0 选 E：为何再写一行？')}</text>
        <text x="150" y="318" text-anchor="middle" class="footnote">{t('constructed scores · no model run', '构造分数 · 未运行模型')}</text>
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
    :global(.viz > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 4); }
  }
</style>
