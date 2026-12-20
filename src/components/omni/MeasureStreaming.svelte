<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    STREAM_P90_SHARED_S, STREAM_P90_ALONE_S, STREAM_P90_EXTRA_S,
    STREAM_P90_SOONER_PERCENT, STREAM_P90_RULER_S,
    STREAM_TEACHING_SUBMIT_S, STREAM_TEACHING_TEXT_DELTA_S,
    STREAM_TEACHING_FIRST_AUDIO_S, STREAM_TEACHING_DONE_S,
    STREAM_TEACHING_TTFT_S, STREAM_TEACHING_TOTAL_S,
    STREAM_CHUNK_DURATION_S, STREAM_CHUNK1_ARRIVAL_S, STREAM_CHUNK1_END_S,
    STREAM_CHUNK2_ARRIVAL_S, STREAM_STALL_S, STREAM_STALL_CHUNK_PERCENT,
    STREAM_CLOCK_END_S, STREAM_TRACE_READ_FINISH_S,
    STREAM_CONTINUITY_THRESHOLDS_MS,
    STREAM_TRACE_OBJECT_ID,
    STREAM_TRACE_HOST_WAIT_MS, STREAM_TRACE_GPU_EVENT_MS, STREAM_TRACE_HOST_GPU_DIFF_MS,
    STREAM_BENCH_PROMPT_COUNT, STREAM_BENCH_WARMUP_PER_PROMPT, STREAM_BENCH_REPEATS_PER_PROMPT,
    STREAM_PARTIAL_START_MIN_CHUNKS,
    STREAM_SHORT_WORDS, STREAM_MEDIUM_WORDS,
    STREAM_BENCH_WARMUP_PER_LABEL, STREAM_BENCH_KEPT_PER_LABEL,
    STREAM_EXAMPLE_RUNS_S, STREAM_EXAMPLE_RUN_SUM_S, STREAM_EXAMPLE_MEAN_S,
    STREAM_EXAMPLE_MIN_S, STREAM_EXAMPLE_MAX_S, STREAM_EXAMPLE_STDEV_S, STREAM_EXAMPLE_MAX_OVER_MIN,
    STREAM_EXAMPLE_SQUARED_DEVIATION_SUM,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: `The talker's own GPU gave p90 first sound in ${STREAM_P90_ALONE_S.toFixed(1)} seconds. Sharing the thinker's GPU took ${STREAM_P90_SHARED_S.toFixed(1)} seconds.`,
    captionZh: `talker 独占 GPU 时，首音 p90 是 ${STREAM_P90_ALONE_S.toFixed(1)} 秒。与 thinker 同卡时是 ${STREAM_P90_SHARED_S.toFixed(1)} 秒。`,
  }, {
    caption: 'Request R runs on one clock: TTFT stops at the first audio delta. The total timer runs to [DONE].',
    captionZh: '请求 R 用同一只钟：TTFT 在首个 audio delta 停表。总计时继续到 [DONE]。',
  }, {
    caption: `Same constructed clock: the client receives chunk 2 ${STREAM_STALL_S.toFixed(1)} seconds after chunk 1 ends. The player is silent for those ${STREAM_STALL_S.toFixed(1)} seconds.`,
    captionZh: `同一只构造钟上，客户端晚 ${STREAM_STALL_S.toFixed(1)} 秒收到 chunk 2。播放器因此静音 ${STREAM_STALL_S.toFixed(1)} 秒。`,
  }, {
    caption: `Request R's constructed clock marks a server read finishing at ${STREAM_TRACE_READ_FINISH_S.toFixed(1)} seconds. Its trace records that event and the read's own duration.`,
    captionZh: `请求 R 的构造钟上，server read 在 ${STREAM_TRACE_READ_FINISH_S.toFixed(1)} 秒结束。trace 记下这一刻和本次读取耗时。`,
  }, {
    caption: `Inside that server read, a separate CUDA IPC wait has its own ${STREAM_TRACE_HOST_WAIT_MS} ms record. The GPU-event interval is ${STREAM_TRACE_GPU_EVENT_MS} ms; their scalar difference is ${STREAM_TRACE_HOST_GPU_DIFF_MS} ms.`,
    captionZh: `这次读取里，CUDA IPC wait 另记 ${STREAM_TRACE_HOST_WAIT_MS} ms。GPU event 是 ${STREAM_TRACE_GPU_EVENT_MS} ms，两数相差 ${STREAM_TRACE_HOST_GPU_DIFF_MS} ms。`,
  }, {
    caption: 'A fair A/B changes one switch only. The server restarts with the new flags; everything else stays.',
    captionZh: '公平 A/B 只改一个开关。服务器换 flag 重启，其余不变。',
  }, {
    caption: `One ${STREAM_EXAMPLE_MAX_S.toFixed(1)}-second run makes the mean ${STREAM_EXAMPLE_MEAN_S.toFixed(2)}. Report min, max and stdev beside it.`,
    captionZh: `一次 ${STREAM_EXAMPLE_MAX_S.toFixed(1)} 秒使均值为 ${STREAM_EXAMPLE_MEAN_S.toFixed(2)}。还要报告 min、max 和 stdev。`,
  }, {
    caption: 'The public p90 means cannot locate the wait that changed. A new A/B with per-run waits could.',
    captionZh: '公开平均 p90 不能指出哪段等待变了。重测两种放置并逐次记录，才能定位。',
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  const PHASE_COUNTS = [3, 4, 4, 4, 4, 4, 4, 3];
  const NO_LOOP_BADGE_STEPS = new Set([1, 6, 7, 8]);
  let phase = $state(0);
  let reducedMotion = $state(false);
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
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * 1400));
      const ms = count * 1400 + 1800;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? [590, 660, 750, 600, 640, 700, 700, 750][step] : [450, 460, 560, 570, 470, 530, 540, 550][step]);
  const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
  // Step 1: one seconds ruler for both p90 bars; the clock cursor sweeps it.
  const p90X = (s: number) => (phone ? 32 : 60) + (s / STREAM_P90_RULER_S) * (phone ? 236 : 600);
  const p90Cursor = $derived([0, STREAM_P90_ALONE_S, STREAM_P90_SHARED_S][phase]);
  // Steps 2-5: request R's one clock, 0 to 3.3 s.
  const clockX = (s: number) => 60 + (s / STREAM_CLOCK_END_S) * 600;
  const clockY = (s: number) => 100 + (s / STREAM_CLOCK_END_S) * 330;
  const rCursor = $derived([STREAM_TEACHING_SUBMIT_S, STREAM_TEACHING_TEXT_DELTA_S, STREAM_TEACHING_FIRST_AUDIO_S, STREAM_TEACHING_DONE_S][phase]);
  // Step 3 zooms request R's clock to 1.0-3.3 s.
  const playX = (s: number) => (phone ? 20 : 40) + (s - 1) * (phone ? 100 : 240);
  const playCursor = $derived([STREAM_CHUNK1_ARRIVAL_S, STREAM_CHUNK1_END_S, STREAM_CHUNK2_ARRIVAL_S, STREAM_CLOCK_END_S][phase]);
  // Step 4: the cursor rides R's clock to chunk 2's read.
  const traceCursor = $derived(phase === 0 ? STREAM_TEACHING_SUBMIT_S : STREAM_TRACE_READ_FINISH_S);
  // Step 5 zooms that read into a 0-12 ms ruler.
  const msX = (ms: number) => (phone ? 34 : 75) + (ms / STREAM_TRACE_HOST_WAIT_MS) * (phone ? 232 : 600);
  const msCursor = $derived([0, STREAM_TRACE_GPU_EVENT_MS, STREAM_TRACE_HOST_WAIT_MS, STREAM_TRACE_HOST_WAIT_MS][phase]);
  // Step 7: one clock sweeps up the shared seconds scale; each bar stops at its run.
  const FAST_MAX_S = Math.max(...STREAM_EXAMPLE_RUNS_S.slice(0, 4));
  const sweepY = (s: number) => 245 - s * (phone ? 50 : 60);
  const runCursor = $derived([0, FAST_MAX_S, STREAM_EXAMPLE_MAX_S, STREAM_EXAMPLE_MAX_S][phase]);
  const grow = 'transition: width 800ms linear, x 800ms linear, y 800ms linear, height 800ms linear, opacity 300ms';
  const fade = 'transition: opacity 300ms';
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      <defs>
        <marker id="measure-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" />
        </marker>
        <marker id="measure-arrow-gen" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--gen)" />
        </marker>
        <marker id="measure-arrow-fg" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--fg)" />
        </marker>
      </defs>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
      {#if step === 0}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? 'Measure the first-sound wait' : 'Two placements have different mean p90 waits', phone ? '测量首音等待' : '两种摆卡的平均 p90 首音不同')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'first sound = first returned audio' : 'first sound = the first audio returned to the client', phone ? '首音 = 返回的第一段声音' : '首音 = 返回给客户端的第一段声音')}</text>
        <text x={phone ? 18 : 36} y="79" class="label">{t('p90 = 9 in 10 first sounds arrived within this time', 'p90 = 十个首音里九个在此时间内到达')}</text>
        <text x={phone ? 32 : 60} y="112" class="small strong">{t(phone ? 'MEAN p90 · 8 REQUESTS' : 'MEAN OF TWO P90 RUNS · SAME 8-REQUEST LOAD', phone ? '平均 p90 · 8 个请求' : '两次 p90 的均值 · 同样同时 8 个请求')}</text>
        <line x1={phone ? 32 : 60} y1="140" x2={phone ? 268 : 660} y2="140" stroke="var(--line)" stroke-width="3" />
        {#each [0, 1, 2, 3] as tick}
          <line x1={p90X(tick)} y1="134" x2={p90X(tick)} y2="146" stroke="var(--line)" stroke-width="2" />
        {/each}
        <text x={phone ? 32 : 60} y="164" class="small">0 s</text>
        <text x={phone ? 268 : 660} y="164" text-anchor="end" class="small">{STREAM_P90_RULER_S} s</text>
        <rect x={p90X(p90Cursor) - 1} y="150" width="2" height={phone ? 195 : 170} fill="var(--fg)" style={grow} />
        <text x={phone ? 32 : 60} y="196" class="small">{t(phone ? 'BESIDE THINKER' : 'TALKER BESIDE THINKER', 'talker 与 thinker 同卡')}</text>
        <rect x={phone ? 32 : 60} y="206" width={(clamp(p90Cursor, 0, STREAM_P90_SHARED_S) / STREAM_P90_RULER_S) * (phone ? 236 : 600)} height={phone ? 28 : 30} rx="6" fill="var(--accent-soft)" stroke="var(--accent)" style={grow} />
        {#if phase >= 2}
          <text x={p90X(STREAM_P90_SHARED_S) + 8} y={phone ? 226 : 227} class="result" style={fade}>{STREAM_P90_SHARED_S.toFixed(1)} s</text>
        {/if}
        <text x={phone ? 32 : 60} y={phone ? 291 : 263} class="small">{t(phone ? 'OWN GPU' : 'TALKER ON ITS OWN GPU', 'talker 独占一张 GPU')}</text>
        <rect x={phone ? 32 : 60} y={phone ? 301 : 273} width={(clamp(p90Cursor, 0, STREAM_P90_ALONE_S) / STREAM_P90_RULER_S) * (phone ? 236 : 600)} height={phone ? 28 : 30} rx="6" fill="var(--accent-soft)" stroke="var(--accent)" style={grow} />
        {#if phase >= 1}
          <text x={p90X(STREAM_P90_ALONE_S) + 8} y={phone ? 321 : 294} class="result" style={fade}>{STREAM_P90_ALONE_S.toFixed(1)} s</text>
        {/if}
        {#if phase >= 2}
          <g style={fade}>
            <text x={phone ? 32 : 60} y={phone ? 400 : 345} class="small">{t(phone ? 'blue = mean p90 · one scale' : 'blue = mean p90 wait, one scale', '蓝 = 平均 p90 等待，同一比例')}</text>
            <text x={phone ? 150 : 660} y={phone ? 435 : 345} text-anchor={phone ? 'middle' : 'end'} class="result">{STREAM_P90_SHARED_S.toFixed(2)} − {STREAM_P90_ALONE_S.toFixed(2)} ≈ {STREAM_P90_EXTRA_S.toFixed(1)} s</text>
            <text x={W / 2} y={phone ? 470 : 385} text-anchor="middle" class="result">1 − {STREAM_P90_ALONE_S.toFixed(2)} ÷ {STREAM_P90_SHARED_S.toFixed(2)} ≈ {STREAM_P90_SOONER_PERCENT.toFixed(0)}% {t('sooner', '更早')}</text>
            <text x={W / 2} y={phone ? 545 : 420} text-anchor="middle" class="small strong">{t(phone ? 'Which wait needs a new A/B?' : 'Which internal wait needs a new A/B?', phone ? '哪段等待要重新 A/B？' : '哪段内部等待需要重新 A/B？')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'PR #1235 · H200 · two runs each' : 'PR #1235 · H200 · 8 requests at once · two runs each', phone ? 'PR #1235 · H200 · 各跑两次' : 'PR #1235 · H200 · 同时 8 个请求 · 各跑两次')}</text>
      {:else if step === 1}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? 'Stop at the first audio' : 'Two timers stop at different events', phone ? '到首个声音就停表' : '两个计时器在不同事件停止')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t('TTFT = time to the first audio chunk', 'TTFT = 到第一段声音的时间')}</text>
        <text x={phone ? 18 : 36} y="79" class="label">{t(phone ? 'request R · orange = TTFT · blue = whole' : 'request R · one clock · orange = TTFT · blue = whole request', phone ? '请求 R · 橙 = TTFT · 蓝 = 整个请求' : '请求 R · 同一只钟 · 橙 = TTFT · 蓝 = 整个请求')}</text>
        {#if !phone}
          <line x1="60" y1="150" x2="660" y2="150" stroke="var(--line)" stroke-width="3" />
          {#each [
            { at: STREAM_TEACHING_SUBMIT_S, show: 0, title: 'POST', sub: 'request submitted', titleZh: '提交请求', subZh: '计时开始' },
            { at: STREAM_TEACHING_TEXT_DELTA_S, show: 1, title: 'text delta', sub: 'no audio yet', titleZh: '文字 delta', subZh: '还没有声音' },
            { at: STREAM_TEACHING_FIRST_AUDIO_S, show: 2, title: 'first audio delta', sub: 'stop TTFT', titleZh: '首个 audio delta', subZh: 'TTFT 停表' },
            { at: STREAM_TEACHING_DONE_S, show: 3, title: '[DONE]', sub: 'stop total', titleZh: '[DONE]', subZh: '总计时停表' },
          ] as event}
            <g opacity={phase >= event.show ? 1 : 0} style={fade}>
              <circle cx={clockX(event.at)} cy="150" r="8" fill={event.at === STREAM_TEACHING_FIRST_AUDIO_S ? 'var(--gen)' : 'var(--accent)'} />
              <text x={clockX(event.at)} y="116" text-anchor="middle" class="small strong">{t(event.title, event.titleZh)}</text>
              <text x={clockX(event.at)} y="184" text-anchor="middle" class="small">{t(event.sub, event.subZh)}</text>
              <text x={clockX(event.at)} y="208" text-anchor="middle" class="result">{event.at.toFixed(1)} s</text>
            </g>
          {/each}
          <rect x={clockX(rCursor) - 1} y="100" width="2" height="250" fill="var(--fg)" style={grow} />
          <text x={clamp(clockX(rCursor), 92, 628)} y="368" text-anchor="middle" class="result" style={grow}>t = {rCursor.toFixed(1)} s</text>
          <rect data-timer="ttft" x="60" y="224" width={(clamp(rCursor, 0, STREAM_TEACHING_FIRST_AUDIO_S) / STREAM_CLOCK_END_S) * 600} height="14" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" style={grow} />
          {#if phase >= 2}
            <text x="360" y="262" text-anchor="middle" class="result" style={fade}>TTFT = {STREAM_TEACHING_FIRST_AUDIO_S.toFixed(1)} − {STREAM_TEACHING_SUBMIT_S.toFixed(1)} = {STREAM_TEACHING_TTFT_S.toFixed(1)} s</text>
          {/if}
          <rect data-timer="total" x="60" y="292" width={(clamp(rCursor, 0, STREAM_TEACHING_DONE_S) / STREAM_CLOCK_END_S) * 600} height="14" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" style={grow} />
          {#if phase >= 3}
            <g style={fade}>
              <text x="360" y="326" text-anchor="middle" class="result">total = {STREAM_TEACHING_DONE_S.toFixed(1)} − {STREAM_TEACHING_SUBMIT_S.toFixed(1)} = {STREAM_TEACHING_TOTAL_S.toFixed(1)} s</text>
              <text x="360" y="400" text-anchor="middle" class="small strong">{t('Text deltas and [DONE] do not change the TTFT boundary.', '文字 delta 和 [DONE] 都不改变 TTFT 的停表点。')}</text>
            </g>
          {/if}
        {:else}
          <rect x="18" y="100" width="8" height={STREAM_TEACHING_DONE_S * 100} rx="3" fill="var(--bg)" stroke="var(--line)" />
          <rect x="30" y="100" width="8" height={STREAM_TEACHING_DONE_S * 100} rx="3" fill="var(--bg)" stroke="var(--line)" />
          <rect data-timer="ttft" x="18" y="100" width="8" height={clamp(rCursor, 0, STREAM_TEACHING_FIRST_AUDIO_S) * 100} rx="3" fill="var(--gen-soft)" stroke="var(--gen)" style={grow} />
          <rect data-timer="total" x="30" y="100" width="8" height={clamp(rCursor, 0, STREAM_TEACHING_DONE_S) * 100} rx="3" fill="var(--accent-soft)" stroke="var(--accent)" style={grow} />
          <line x1="52" y1="100" x2="52" y2="430" stroke="var(--line)" stroke-width="3" />
          <text x="280" y="104" text-anchor="end" class="result">t = {rCursor.toFixed(1)} s</text>
          {#each [
            { at: STREAM_TEACHING_SUBMIT_S, show: 0, title: 'POST', sub: 'start', titleZh: '提交', subZh: '开始' },
            { at: STREAM_TEACHING_TEXT_DELTA_S, show: 1, title: 'text delta', sub: 'no audio', titleZh: '文字 delta', subZh: '无声音' },
            { at: STREAM_TEACHING_FIRST_AUDIO_S, show: 2, title: 'FIRST AUDIO', sub: 'stop TTFT', titleZh: '首个声音', subZh: 'TTFT 停表' },
            { at: STREAM_TEACHING_DONE_S, show: 3, title: '[DONE]', sub: 'stop total', titleZh: '[DONE]', subZh: '总计时停表' },
          ] as event}
            <g opacity={phase >= event.show ? 1 : 0} style={fade}>
              <circle cx="52" cy={clockY(event.at)} r="8" fill={event.at === STREAM_TEACHING_FIRST_AUDIO_S ? 'var(--gen)' : 'var(--accent)'} />
              <text x="74" y={clockY(event.at) - 3} class="small strong">{t(event.title, event.titleZh)} · {event.at.toFixed(1)} s</text>
              <text x="74" y={clockY(event.at) + 19} class="small">{t(event.sub, event.subZh)}</text>
            </g>
          {/each}
          <rect x="40" y={clockY(rCursor) - 1} width="24" height="2" fill="var(--fg)" style={grow} />
          {#if phase >= 2}
            <g style={fade}>
              <rect x="20" y="455" width="260" height="70" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x="150" y="481" text-anchor="middle" class="result">TTFT = {STREAM_TEACHING_FIRST_AUDIO_S.toFixed(1)} − {STREAM_TEACHING_SUBMIT_S.toFixed(1)} = {STREAM_TEACHING_TTFT_S.toFixed(1)} s</text>
              <text x="150" y="507" text-anchor="middle" class="small">{t('stop at first audio', '到首个声音停止')}</text>
            </g>
          {/if}
          {#if phase >= 3}
            <g style={fade}>
              <rect x="20" y="545" width="260" height="70" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="150" y="571" text-anchor="middle" class="result">total = {STREAM_TEACHING_DONE_S.toFixed(1)} − {STREAM_TEACHING_SUBMIT_S.toFixed(1)} = {STREAM_TEACHING_TOTAL_S.toFixed(1)} s</text>
              <text x="150" y="597" text-anchor="middle" class="small">{t('continue to [DONE]', '继续到 [DONE]')}</text>
              <text x="150" y="632" text-anchor="middle" class="small strong">{t('Text and [DONE] never stop TTFT.', '文字和 [DONE] 不会让 TTFT 停表。')}</text>
            </g>
          {/if}
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Constructed request R · time.perf_counter()' : 'Constructed request R; the code uses time.perf_counter().', '构造的请求 R · time.perf_counter()')}</text>
      {:else if step === 2}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? 'A late chunk leaves silence' : 'A late chunk opens a silent gap', phone ? 'chunk 来晚就会静音' : '下一个 chunk 来晚，播放器就静音')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t('stall = playback waits for a missing chunk', '卡顿 = 播放器等还没到的 chunk')}</text>
        <text x={phone ? 18 : 36} y="79" class="label">{t(phone ? 'request R · blue = playing · orange = silence' : "request R's clock from 1.0 s · blue = playing · orange = silence", phone ? '请求 R · 蓝 = 播放 · 橙 = 静音' : '请求 R 的钟，从 1.0 秒起 · 蓝 = 播放 · 橙 = 静音')}</text>
        <text x={phone ? 20 : 40} y="104" class="small strong">{t('CLIENT CHUNK ARRIVALS', '客户端收到 CHUNK')}</text>
        <g style={fade}>
          <circle cx={playX(STREAM_CHUNK1_ARRIVAL_S)} cy="145" r="8" fill="var(--accent)" />
          <text x={playX(STREAM_CHUNK1_ARRIVAL_S)} y="128" text-anchor="middle" class="result">{STREAM_CHUNK1_ARRIVAL_S.toFixed(1)} s</text>
          <text x={playX(STREAM_CHUNK1_ARRIVAL_S)} y="190" text-anchor="middle" class="small">chunk 1</text>
          <line x1={playX(STREAM_CHUNK1_ARRIVAL_S)} y1="204" x2={playX(STREAM_CHUNK1_ARRIVAL_S)} y2="210" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3" />
          <line x1={playX(STREAM_CHUNK1_ARRIVAL_S)} y1="239" x2={playX(STREAM_CHUNK1_ARRIVAL_S)} y2="244" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3" />
        </g>
        <g opacity={phase >= 2 ? 1 : 0} style={fade}>
          <circle cx={playX(STREAM_CHUNK2_ARRIVAL_S)} cy="145" r="8" fill="var(--accent)" />
          <text x={playX(STREAM_CHUNK2_ARRIVAL_S)} y="128" text-anchor="middle" class="result">{STREAM_CHUNK2_ARRIVAL_S.toFixed(1)} s</text>
          <text x={playX(STREAM_CHUNK2_ARRIVAL_S)} y="190" text-anchor="middle" class="small">chunk 2</text>
          <line x1={playX(STREAM_CHUNK2_ARRIVAL_S)} y1="204" x2={playX(STREAM_CHUNK2_ARRIVAL_S)} y2="210" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3" />
          <line x1={playX(STREAM_CHUNK2_ARRIVAL_S)} y1="239" x2={playX(STREAM_CHUNK2_ARRIVAL_S)} y2="244" stroke="var(--accent)" stroke-width="2" stroke-dasharray="4 3" />
        </g>
        <text x={phone ? 280 : 40} y="226" text-anchor={phone ? 'end' : 'start'} class="small strong">{t('PLAYER', '播放器')}</text>
        <rect x={playX(STREAM_CHUNK1_ARRIVAL_S)} y="244" width={clamp(playCursor - STREAM_CHUNK1_ARRIVAL_S, 0, STREAM_CHUNK_DURATION_S) * (phone ? 100 : 240)} height="60" fill="var(--accent-soft)" stroke="var(--accent)" style={grow} />
        <rect x={playX(STREAM_CHUNK1_END_S)} y="244" width={clamp(playCursor - STREAM_CHUNK1_END_S, 0, STREAM_STALL_S) * (phone ? 100 : 240)} height="60" fill="var(--gen-soft)" stroke="var(--gen)" style={grow} />
        <rect x={playX(STREAM_CHUNK2_ARRIVAL_S)} y="244" width={clamp(playCursor - STREAM_CHUNK2_ARRIVAL_S, 0, STREAM_CHUNK_DURATION_S) * (phone ? 100 : 240)} height="60" fill="var(--accent-soft)" stroke="var(--accent)" style={grow} />
        <rect x={playX(playCursor) - 1} y="110" width="2" height="96" fill="var(--fg)" style={grow} />
        <rect x={playX(playCursor) - 1} y="239" width="2" height="76" fill="var(--fg)" style={grow} />
        {#if phase >= 1}
          <text x={(playX(STREAM_CHUNK1_ARRIVAL_S) + playX(STREAM_CHUNK1_END_S)) / 2} y="280" text-anchor="middle" class="small strong" style={fade}>chunk 1</text>
        {/if}
        {#if phase >= 3}
          <g style={fade}>
            <text x={(playX(STREAM_CHUNK2_ARRIVAL_S) + playX(STREAM_CLOCK_END_S)) / 2} y="280" text-anchor="middle" class="small strong">chunk 2</text>
            <text x={(playX(STREAM_CHUNK1_END_S) + playX(STREAM_CHUNK2_ARRIVAL_S)) / 2} y="331" text-anchor="middle" class="result">{STREAM_STALL_S.toFixed(1)} s {t('silent', '静音')}</text>
            <text x={W / 2} y={phone ? 370 : 360} text-anchor="middle" class="result">chunk 1 {t('ends', '结束')} = {STREAM_CHUNK1_ARRIVAL_S.toFixed(1)} + {STREAM_CHUNK_DURATION_S.toFixed(1)} = {STREAM_CHUNK1_END_S.toFixed(1)} s</text>
            <text x={W / 2} y={phone ? 407 : 390} text-anchor="middle" class="result">stall = max(0, {STREAM_CHUNK2_ARRIVAL_S.toFixed(1)} − {STREAM_CHUNK1_END_S.toFixed(1)}) = {STREAM_STALL_S.toFixed(1)} s</text>
            <text x={W / 2} y={phone ? 449 : 420} text-anchor="middle" class="small strong">{STREAM_STALL_S.toFixed(1)} ÷ {STREAM_CHUNK_DURATION_S.toFixed(1)} = {STREAM_STALL_CHUNK_PERCENT.toFixed(1)}% {t('of one chunk', '一个 chunk')}</text>
          </g>
        {/if}
        {#if phase >= 3 && !phone}
          <g style={fade}>
            <rect x="36" y="430" width="648" height="100" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="56" y="447" class="small strong">REAL BENCHMARK · playback_continuity.py</text>
            <text x="56" y="466" class="small">{t('one request → longest underrun = its longest silent gap', '一个请求 → 最长 underrun = 它最长的静音空档')}</text>
            <text x="56" y="485" class="small">{t('all requests → max underrun = the worst of those values', '全部请求 → max underrun = 这些值里最大的一个')}</text>
            <text x="56" y="504" class="small">c{STREAM_CONTINUITY_THRESHOLDS_MS.join(' / c')} = % {t('with longest gap ≤', '最长空档 ≤')} {STREAM_CONTINUITY_THRESHOLDS_MS.join(' / ')} ms</text>
            <text x="56" y="523" class="small">{t('multi-chunk requests only · one chunk = N/A', '只统计多 chunk 请求 · 单 chunk = N/A')}</text>
          </g>
        {:else if phase >= 3 && phone}
          <g style={fade}>
            <rect x="20" y="485" width="260" height="200" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="34" y="512" class="small strong">REAL BENCHMARK</text>
            <text x="34" y="542" class="small">{t('one request → longest gap', '一个请求 → 最长空档')}</text>
            <text x="34" y="572" text-anchor="start" class="small">{t('all → worst of those gaps', '全部 → 这些空档的最大值')}</text>
            <text x="34" y="602" class="small">c{STREAM_CONTINUITY_THRESHOLDS_MS.join(' / c')}</text>
            <text x="34" y="632" class="small">% {t('with gap ≤', '最长空档 ≤')} {STREAM_CONTINUITY_THRESHOLDS_MS.join(' / ')} ms</text>
            <text x="34" y="662" class="small">{t('multi-chunk only · 1 chunk = N/A', '只算多 chunk · 单 chunk = N/A')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Constructed example above · real chunk durations vary' : 'Constructed example above; the real benchmark uses each chunk’s measured duration.', phone ? '上方是构造例 · 实测每块时长可不同' : '上方是构造例；真实 benchmark 使用每个 chunk 的实测时长。')}</text>
      {:else if step === 3}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? 'A server read trace' : 'A server read writes its own trace', phone ? 'server read 的 trace' : 'server 的一次读取写下自己的 trace')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t('trace = timestamped event records', 'trace = 带时间戳的事件记录')}</text>
        <text x={phone ? 20 : 60} y="79" class="small strong">{t(phone ? 'R · server read = a stage reads a chunk' : 'request R · server read = one stage reads a chunk', phone ? 'R · server read = stage 读取 chunk' : '请求 R · server read = 一个 stage 读取一个 chunk')}</text>
        <line x1={phone ? 20 : 60} y1={phone ? 110 : 115} x2={phone ? 280 : 660} y2={phone ? 110 : 115} stroke="var(--line)" stroke-width="3" />
        {#each (phone ? [STREAM_TEACHING_SUBMIT_S, STREAM_TEACHING_FIRST_AUDIO_S, STREAM_TRACE_READ_FINISH_S, STREAM_TEACHING_DONE_S] : [STREAM_TEACHING_SUBMIT_S, STREAM_TEACHING_TEXT_DELTA_S, STREAM_TEACHING_FIRST_AUDIO_S, STREAM_TRACE_READ_FINISH_S, STREAM_TEACHING_DONE_S]) as tick}
          {@const tx = phone ? 20 + (tick / STREAM_CLOCK_END_S) * 260 : clockX(tick)}
          <circle cx={tx} cy={phone ? 110 : 115} r="4" fill={tick === STREAM_TRACE_READ_FINISH_S && phase >= 1 ? 'var(--gen)' : 'var(--muted)'} style={fade} />
          <text x={tx} y={phone ? 130 : 135} text-anchor="middle" class="small">{tick.toFixed(1)}</text>
        {/each}
        <rect x={(phone ? 20 + (traceCursor / STREAM_CLOCK_END_S) * 260 : clockX(traceCursor)) - 1} y={phone ? 100 : 105} width="2" height="20" fill="var(--fg)" style={grow} />
        {#if phase >= 1}
          <g style={fade}>
            <circle cx={phone ? 20 + (STREAM_TRACE_READ_FINISH_S / STREAM_CLOCK_END_S) * 260 : clockX(STREAM_TRACE_READ_FINISH_S)} cy={phone ? 110 : 115} r="8" fill="none" stroke="var(--gen)" stroke-width="2" />
            <text x={phone ? 20 + (STREAM_TRACE_READ_FINISH_S / STREAM_CLOCK_END_S) * 260 : clockX(STREAM_TRACE_READ_FINISH_S)} y={phone ? 95 : 100} text-anchor="middle" class="small strong">{t('server read done', 'server read 结束')}</text>
            <line x1={phone ? 20 + (STREAM_TRACE_READ_FINISH_S / STREAM_CLOCK_END_S) * 260 : clockX(STREAM_TRACE_READ_FINISH_S)} y1={phone ? 138 : 143} x2={phone ? 20 + (STREAM_TRACE_READ_FINISH_S / STREAM_CLOCK_END_S) * 260 : clockX(STREAM_TRACE_READ_FINISH_S)} y2={phone ? 148 : 190} stroke="var(--gen)" stroke-width="2" marker-end="url(#measure-arrow-gen)" />
          </g>
        {/if}
        {#if !phone}
          <rect x="205" y="195" width="310" height="185" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <g opacity={phase >= 1 ? 1 : 0} style={fade}>
            <text x="225" y="226" class="code strong">comm_stream_read</text>
            <text x="225" y="257" class="small">object_id: {STREAM_TRACE_OBJECT_ID}</text>
            <text x="225" y="285" class="small">transport: cuda_ipc</text>
            <text x="225" y="369" class="small">{t('read one chunk', '读取一个 chunk')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} style={fade}>
            <text x="225" y="313" class="code">ts_ns: {'<event time>'}</text>
            <text x="225" y="341" class="code">elapsed_ms: {'<read>'}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} style={fade}>
            <rect x="25" y="405" width="670" height="80" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="45" y="432" class="code">ts_ns = time.time_ns() · {t('wall-clock emission time', '写日志时的日历时间戳')}</text>
            <text x="45" y="462" class="code">comm_stream_read.elapsed_ms = (end_ns − start_ns) ÷ 1,000,000</text>
          </g>
          {#if phase >= 3}
            <text x="360" y="520" text-anchor="middle" class="small strong" style={fade}>elapsed_ms {t('covers this read only, not the whole request.', '只覆盖这次读取，不是整个请求。')}</text>
          {/if}
        {:else}
          <rect x="20" y="150" width="260" height="175" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
          <g opacity={phase >= 1 ? 1 : 0} style={fade}>
            <text x="34" y="178" class="code strong">comm_stream_read</text>
            <text x="34" y="206" class="small">object_id: {STREAM_TRACE_OBJECT_ID}</text>
            <text x="34" y="234" class="small">transport: cuda_ipc</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} style={fade}>
            <text x="34" y="262" class="code">ts_ns: {'<event>'}</text>
            <text x="34" y="290" class="code">elapsed_ms: {'<read>'}</text>
            <text x="34" y="315" class="small">{t('read one chunk', '读取一个 chunk')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} style={fade}>
            <rect x="20" y="345" width="260" height="160" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="34" y="372" class="code">ts_ns = time.time_ns()</text>
            <text x="34" y="398" class="small">{t('log-emission timestamp', '写日志时的时间戳')}</text>
            <text x="34" y="424" class="code">comm_stream_read.elapsed_ms =</text>
            <text x="34" y="450" class="code">(end_ns − start_ns) ÷ 1,000,000</text>
            <text x="34" y="476" class="small">start_ns = read start · end_ns = read end</text>
          </g>
          {#if phase >= 3}
            <text x="150" y="535" text-anchor="middle" class="small strong" style={fade}>{t('this read only · not the whole request', '只计这次读取，不是整个请求')}</text>
          {/if}
        {/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">SGLANG_OMNI_COMM_TRACE=1 · {t('off by default', '默认关闭')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'client ≠ server · constructed · no logs joined' : 'Client arrival and server read are separate constructed events; no logs are joined across processes.', phone ? '客户端 ≠ server · 构造事件 · 不拼接日志' : '客户端到达与 server 读取是两个构造事件，不拼接跨进程日志。')}</text>
      {:else if step === 4}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? 'Two independent measurements' : 'One inner wait holds two independent measurements', phone ? '两个独立测量值' : '一段内部等待包含两个独立测量值')}</text>
        <text x={phone ? 18 : 36} y="55" class="code">cuda_ipc_get_wait_copy.elapsed_ms</text>
        <text x={phone ? 18 : 36} y="80" class="label">{t(phone ? 'host = CPU side · event = GPU marks' : 'host = CPU-side wait · GPU event = start and done marks on the GPU', phone ? 'host = CPU 侧 · event = GPU 标记' : 'host = CPU 侧等待 · GPU event = GPU 上的起止标记')}</text>
        <text x={phone ? 18 : 36} y="104" class="label">{t(phone ? 'independent rows · blue = host · orange = GPU' : 'independent measurements · blue = host wait · orange = GPU event', phone ? '独立两行 · 蓝 = host · 橙 = GPU' : '两个独立测量 · 蓝 = host 等待 · 橙 = GPU event')}</text>
        <text x={phone ? 34 : 75} y="135" class="small strong">{t(phone ? "inside Step 4's server read · one inner wait" : "inside Step 4's server read · one inner CUDA IPC wait", phone ? '第 4 步 server read 内的一段等待' : '第 4 步 server read 内的一段 CUDA IPC wait')}</text>
        <line x1={phone ? 34 : 75} y1="160" x2={phone ? 266 : 675} y2="160" stroke="var(--line)" stroke-width="3" />
        <text x={phone ? 34 : 75} y="182" class="small">0 ms</text>
        <text x={phone ? 266 : 675} y="182" text-anchor="end" class="small">{STREAM_TRACE_HOST_WAIT_MS} ms</text>
        <rect x={msX(msCursor) - 1} y="145" width="2" height="205" fill="var(--fg)" style={grow} />
        <rect x={phone ? 34 : 75} y="220" width={clamp(msCursor, 0, STREAM_TRACE_HOST_WAIT_MS) * ((phone ? 232 : 600) / STREAM_TRACE_HOST_WAIT_MS)} height={phone ? 38 : 40} fill="var(--accent-soft)" stroke="var(--accent)" style={grow} />
        <rect x={phone ? 34 : 75} y="303" width={clamp(msCursor, 0, STREAM_TRACE_GPU_EVENT_MS) * ((phone ? 232 : 600) / STREAM_TRACE_HOST_WAIT_MS)} height={phone ? 38 : 40} fill="var(--gen-soft)" stroke="var(--gen)" style={grow} />
        {#if phase >= 1}
          {#if phone}
            <text x="34" y="270" class="small strong" style={fade}>GPU event = {STREAM_TRACE_GPU_EVENT_MS} ms</text>
            <text x="34" y="294" class="code" style={fade}>receiver_gpu_wait_copy_ms</text>
          {:else}
            <text x="75" y="294" class="small strong" style={fade}>GPU event · receiver_gpu_wait_copy_ms = {STREAM_TRACE_GPU_EVENT_MS} ms</text>
          {/if}
        {/if}
        {#if phase >= 2}
          <text x={phone ? 34 : 75} y="211" class="small strong" style={fade}>host wait · elapsed_ms = {STREAM_TRACE_HOST_WAIT_MS} ms</text>
        {/if}
        {#if phase >= 3}
          <g style={fade}>
            {#if phone}
              <text x="150" y="390" text-anchor="middle" class="code">host_minus_receiver_gpu_ms</text>
              <text x="150" y="425" text-anchor="middle" class="result">{STREAM_TRACE_HOST_WAIT_MS} − {STREAM_TRACE_GPU_EVENT_MS} = {STREAM_TRACE_HOST_GPU_DIFF_MS} ms</text>
            {:else}
              <text x="360" y="390" text-anchor="middle" class="result">host_minus_receiver_gpu_ms = {STREAM_TRACE_HOST_WAIT_MS} − {STREAM_TRACE_GPU_EVENT_MS} = {STREAM_TRACE_HOST_GPU_DIFF_MS} ms</text>
            {/if}
            <text x={W / 2} y={phone ? 465 : 430} text-anchor="middle" class="small strong">{t(phone ? 'not a time segment · not CPU compute' : 'arithmetic difference only · not a sequential remainder or CPU compute time', phone ? '只是两数之差 · 不是时段或 CPU 计算' : '只是两数之差，不是先后两段时间，也不证明 CPU 计算时间。')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed inner-wait record, not captured output.', '构造的内部等待记录，不是抓取的日志。')}</text>
      {:else if step === 5}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? 'Change one switch only' : 'A fair A/B changes one switch only', phone ? '只改一个开关' : '公平 A/B 只改一个开关')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? `partial-start = talker starts after ${STREAM_PARTIAL_START_MIN_CHUNKS} chunks` : `partial-start = start the talker after ${STREAM_PARTIAL_START_MIN_CHUNKS} thinker chunks, not the whole input`, `partial-start = ${STREAM_PARTIAL_START_MIN_CHUNKS} 个 thinker chunk 后就启动 talker`)}</text>
        <text x={phone ? 18 : 36} y="79" class="label">{t(phone ? 'orange = the one changed setting' : 'orange = the one changed setting · practice runs are not counted', phone ? '橙 = 唯一改动的设置' : '橙 = 唯一改动的设置 · 练习运行不计入结果')}</text>
        {#if !phone}
          <rect x="25" y="105" width="300" height="175" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="45" y="136" class="small strong">A · BASELINE</text>
          <text x="45" y="162" class="code">{t('launch 1', '第 1 次启动')}</text>
          <text x="45" y="190" class="code">--no-enable-partial-start</text>
          <rect x="45" y="210" width="120" height="44" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="105" y="238" text-anchor="middle" class="small">{t('whole input', '完整输入')}</text>
          <line x1="170" y1="232" x2="218" y2="232" stroke="var(--accent)" stroke-width="3" marker-end="url(#measure-arrow)" />
          <text x="228" y="238" class="small">talker</text>
          <g opacity={phase >= 1 ? 1 : 0} style={fade}>
            <line x1="330" y1="192" x2="390" y2="192" stroke="var(--fg)" stroke-width="2.5" marker-end="url(#measure-arrow-fg)" />
            <text x="360" y="170" text-anchor="middle" class="small strong">{t('restart', '重启服务器')}</text>
            {#if $lang !== 'zh'}
              <text x="360" y="222" text-anchor="middle" class="small strong">server</text>
            {/if}
            <rect x="395" y="105" width="300" height="175" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="415" y="136" class="small strong">B · PARTIAL5</text>
            <text x="415" y="162" class="code">{t('launch 2', '第 2 次启动')}</text>
            <text x="415" y="190" class="code chg">--enable-partial-start</text>
            <text x="415" y="212" class="code chg">--partial-start-min-chunks {STREAM_PARTIAL_START_MIN_CHUNKS}</text>
            <rect x="415" y="225" width="120" height="40" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="475" y="250" text-anchor="middle" class="small">{STREAM_PARTIAL_START_MIN_CHUNKS} {t('chunks', '个 chunk')}</text>
            <line x1="540" y1="245" x2="588" y2="245" stroke="var(--gen)" stroke-width="3" marker-end="url(#measure-arrow-gen)" />
            <text x="598" y="251" class="small">talker</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} style={fade}>
            <rect x="25" y="305" width="670" height="120" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="45" y="332" class="small strong">{t('SAME HOST + MODEL · SAME WORK · ONE FLAG CHANGED', '同一主机与模型 · 同样工作 · 只改一个 flag')}</text>
            <text x="45" y="359" class="small">short = {STREAM_SHORT_WORDS} {t('words', '词')} · medium = {STREAM_MEDIUM_WORDS} {t('words', '词')}</text>
            <text x="45" y="386" class="small">{t('same sampling · seed 1000 · max_tokens 256', '相同采样 · seed 1000 · max_tokens 256')}</text>
            <text x="45" y="413" class="small">{t('the flag never flips inside a running server', 'flag 不会在运行中的服务器里切换')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} style={fade}>
            <text x="45" y="460" class="result">{STREAM_BENCH_PROMPT_COUNT} × {STREAM_BENCH_WARMUP_PER_PROMPT} = {STREAM_BENCH_WARMUP_PER_LABEL} {t('practice runs excluded', '次练习剔除')}</text>
            <text x="45" y="490" class="result">{STREAM_BENCH_PROMPT_COUNT} × {STREAM_BENCH_REPEATS_PER_PROMPT} = {STREAM_BENCH_KEPT_PER_LABEL} {t('runs kept per label', '次结果保留 / 标签')}</text>
          </g>
        {:else}
          <rect x="20" y="100" width="260" height="125" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="128" class="small strong">A · BASELINE</text>
          <text x="34" y="152" class="code">{t('launch 1', '第 1 次启动')}</text>
          <text x="34" y="176" class="code">--no-enable-partial-start</text>
          <text x="34" y="205" class="small">{t('whole input', '完整输入')} → talker</text>
          <g opacity={phase >= 1 ? 1 : 0} style={fade}>
            <line x1="150" y1="232" x2="150" y2="258" stroke="var(--fg)" stroke-width="2.5" marker-end="url(#measure-arrow-fg)" />
            <text x="162" y="250" class="small strong">{t('restart server', '重启服务器')}</text>
            <rect x="20" y="265" width="260" height="150" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="34" y="293" class="small strong">B · PARTIAL5</text>
            <text x="34" y="317" class="code">{t('launch 2', '第 2 次启动')}</text>
            <text x="34" y="341" class="code chg">--enable-partial-start</text>
            <text x="34" y="365" class="code chg">--partial-start-min-chunks {STREAM_PARTIAL_START_MIN_CHUNKS}</text>
            <text x="34" y="395" class="small">{STREAM_PARTIAL_START_MIN_CHUNKS} {t('chunks', '个 chunk')} → talker</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} style={fade}>
            <rect x="20" y="435" width="260" height="135" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="34" y="462" class="small strong">{t('SAME HOST + MODEL · SAME WORK', '同一主机与模型 · 同样工作')}</text>
            <text x="34" y="484" class="small strong">{t('ONE FLAG CHANGED', '只改一个 flag')}</text>
            <text x="34" y="510" class="small">short {STREAM_SHORT_WORDS} · medium {STREAM_MEDIUM_WORDS} {t('words', '词')}</text>
            <text x="34" y="536" class="small">seed 1000 · max_tokens 256</text>
            <text x="34" y="560" class="small">{t('flag never flips live', 'flag 不在运行中切换')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} style={fade}>
            <text x="34" y="610" class="result">{STREAM_BENCH_PROMPT_COUNT}×{STREAM_BENCH_WARMUP_PER_PROMPT}={STREAM_BENCH_WARMUP_PER_LABEL} {t('practice excluded', '次练习剔除')}</text>
            <text x="34" y="640" class="result">{STREAM_BENCH_PROMPT_COUNT}×{STREAM_BENCH_REPEATS_PER_PROMPT}={STREAM_BENCH_KEPT_PER_LABEL} {t('kept / label', '次保留 / 标签')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Two launches · one flag · no result claimed' : 'Two server launches, one flag changed; no result claimed here.', phone ? '两次启动 · 一个 flag · 不声称结果' : '服务器启动两次，只改一个 flag；本步不声称性能结果。')}</text>
      {:else if step === 6}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? 'The mean hides one slow run' : 'One slow run can hide inside the mean', phone ? '平均数藏起一次慢运行' : '一次慢运行可能被平均数藏起来')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'stdev (σ) = spread of all 5 runs' : 'stdev (σ) = spread using all five runs', phone ? 'stdev（σ）= 五次结果的离散程度' : 'stdev（σ）= 使用全部五次结果计算离散程度')}</text>
        <text x={phone ? 18 : 36} y="79" class="label">{t(phone ? 'blue = faster runs · orange = slow run' : 'blue = four faster runs · orange = one slow run · dark line = the clock', phone ? '蓝 = 较快运行 · 橙 = 慢运行' : '蓝 = 四次较快运行 · 橙 = 一次慢运行 · 黑线 = 时钟')}</text>
        <line x1={phone ? 20 : 50} y1="245" x2={phone ? 280 : 670} y2="245" stroke="var(--line)" stroke-width="2" />
        {#each STREAM_EXAMPLE_RUNS_S as value, i}
          {@const x = phone ? 25 + i * 51 : 65 + i * 122}
          <rect x={x} y={sweepY(clamp(runCursor, 0, value))} width={phone ? 40 : 86} height={clamp(runCursor, 0, value) * (phone ? 50 : 60)} rx="5" fill={value === STREAM_EXAMPLE_MAX_S ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={value === STREAM_EXAMPLE_MAX_S ? 'var(--gen)' : 'var(--accent)'} style={grow} />
          {#if runCursor >= value}
            <text x={x + (phone ? 20 : 43)} y={sweepY(value) - 8} text-anchor="middle" class="result" style={fade}>{value.toFixed(1)}</text>
          {/if}
          <text x={x + (phone ? 20 : 43)} y="269" text-anchor="middle" class="small">run {i + 1}</text>
        {/each}
        <rect x={phone ? 20 : 50} y={sweepY(runCursor) - 1} width={phone ? 260 : 620} height="2" fill="var(--fg)" style={grow} />
        {#if phase >= 3}
          <g style={fade}>
            <line x1={phone ? 20 : 50} y1={sweepY(STREAM_EXAMPLE_MEAN_S)} x2={phone ? 280 : 670} y2={sweepY(STREAM_EXAMPLE_MEAN_S)} stroke="var(--muted)" stroke-width="2" stroke-dasharray="5 4" />
            <text x={phone ? 280 : 670} y={sweepY(STREAM_EXAMPLE_MEAN_S) - 6} text-anchor="end" class="small">mean {STREAM_EXAMPLE_MEAN_S.toFixed(2)}</text>
            {#if !phone}
              <text x="360" y="315" text-anchor="middle" class="result">mean = ({STREAM_EXAMPLE_RUNS_S.map((v) => v.toFixed(1)).join(' + ')}) ÷ {STREAM_EXAMPLE_RUNS_S.length} = {STREAM_EXAMPLE_MEAN_S.toFixed(2)} s</text>
            {:else}
              <text x="150" y="303" text-anchor="middle" class="result">{STREAM_EXAMPLE_RUNS_S.map((v) => v.toFixed(1)).join(' + ')} = {STREAM_EXAMPLE_RUN_SUM_S.toFixed(1)} s</text>
              <text x="150" y="332" text-anchor="middle" class="result">mean = {STREAM_EXAMPLE_RUN_SUM_S.toFixed(1)} ÷ {STREAM_EXAMPLE_RUNS_S.length} = {STREAM_EXAMPLE_MEAN_S.toFixed(2)} s</text>
            {/if}
          </g>
        {/if}
        {#if phase >= 3 && !phone}
          <g style={fade}>
            {#each [
              { x: 50, name: 'MIN', value: `${STREAM_EXAMPLE_MIN_S.toFixed(2)} s` },
              { x: 280, name: 'MAX', value: `${STREAM_EXAMPLE_MAX_S.toFixed(2)} s` },
              { x: 510, name: 'STDEV · ALL 5 RUNS', value: `${STREAM_EXAMPLE_STDEV_S.toFixed(2)} s` },
            ] as item}
              <rect x={item.x} y="343" width="160" height="65" rx="9" fill="var(--bg)" stroke="var(--line)" />
              <text x={item.x + 80} y="366" text-anchor="middle" class="small strong">{item.name}</text>
              <text x={item.x + 80} y="394" text-anchor="middle" class="result">{item.value}</text>
            {/each}
            <text x="360" y="432" text-anchor="middle" class="small">{t('distances from mean 1.60: 0.3, 0.2, 0.3, 0.2, 1.0 s', '与均值 1.60 的距离：0.3、0.2、0.3、0.2、1.0 秒')}</text>
            <text x="360" y="470" text-anchor="middle" class="result">σ = √[(0.3² + 0.2² + 0.3² + 0.2² + 1.0²) ÷ 5] = {STREAM_EXAMPLE_STDEV_S.toFixed(3)} s</text>
            <text x="360" y="510" text-anchor="middle" class="result">max ÷ min = {STREAM_EXAMPLE_MAX_S.toFixed(1)} ÷ {STREAM_EXAMPLE_MIN_S.toFixed(1)} = {STREAM_EXAMPLE_MAX_OVER_MIN.toFixed(0)}×</text>
          </g>
        {:else if phase >= 3 && phone}
          <g style={fade}>
            <rect x="20" y="352" width="260" height="171" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="40" y="382" class="small strong">MIN = {STREAM_EXAMPLE_MIN_S.toFixed(2)} s</text>
            <text x="40" y="416" class="small strong">MAX = {STREAM_EXAMPLE_MAX_S.toFixed(2)} s</text>
            <text x="40" y="450" class="small strong">STDEV = {STREAM_EXAMPLE_STDEV_S.toFixed(2)} s · ALL 5</text>
            <text x="40" y="484" class="small">0.3²+0.2²+0.3²+0.2²+1.0² = {STREAM_EXAMPLE_SQUARED_DEVIATION_SUM.toFixed(2)}</text>
            <text x="150" y="548" text-anchor="middle" class="small">{t('distance from 1.60: 0.3, 0.2, 0.3, 0.2, 1.0 s', '距离：0.3、0.2、0.3、0.2、1.0 秒')}</text>
            <text x="150" y="580" text-anchor="middle" class="result">σ = √({STREAM_EXAMPLE_SQUARED_DEVIATION_SUM.toFixed(2)} ÷ 5) = {STREAM_EXAMPLE_STDEV_S.toFixed(3)} s</text>
            <text x="150" y="620" text-anchor="middle" class="result">max ÷ min = {STREAM_EXAMPLE_MAX_S.toFixed(1)} ÷ {STREAM_EXAMPLE_MIN_S.toFixed(1)} = {STREAM_EXAMPLE_MAX_OVER_MIN.toFixed(0)}×</text>
            <text x="150" y="665" text-anchor="middle" class="small strong">{t('Keep every run; read the spread too.', '保留每次结果，也读离散程度。')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed five runs, not benchmark output.', '构造的五次运行，不是 benchmark 输出。')}</text>
      {:else}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? 'Keep the comparison honest' : 'Compare the same wait, then locate it', phone ? '把比较条件对齐' : '比较同一段等待，再定位它')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'blue = keep fixed · orange = add records' : 'blue = conditions to keep · orange = per-run records to add', phone ? '蓝 = 固定条件 · 橙 = 补逐次记录' : '蓝 = 要固定的条件 · 橙 = 要补的逐次记录')}</text>
        <g style={fade}>
          <text x={phone ? 10 : 18} y={phone ? 96 : 100} class="pt">·</text>
          <text x={phone ? 20 : 28} y={phone ? 96 : 100} class="small">{t(phone ? 'Step 1 asked which wait needs an A/B.' : 'Step 1 asked which internal wait needs a new A/B.', '第 1 步问：哪段内部等待要重新 A/B？')}</text>
          <text x={phone ? 10 : 18} y={phone ? 126 : 135} class="pt">·</text>
          <text x={phone ? 20 : 28} y={phone ? 126 : 135} class="small">{t('Public p90 means cannot locate it.', '公开平均 p90 无法定位。')}</text>
          <text x={phone ? 10 : 18} y={phone ? 156 : 170} class="pt">·</text>
          <text x={phone ? 20 : 28} y={phone ? 156 : 170} class="small strong">{t('A new placement A/B with per-run waits could.', '重测两种放置并逐次记录，才能定位。')}</text>
        </g>
        {#each [
          { title: 'SAME INPUT', body: 'sampling · in + out', foot: 'lengths', titleZh: '相同输入', bodyZh: '采样 · 输入 + 输出', footZh: '长度' },
          { title: 'SAME CONDITIONS', body: 'hardware · config', foot: 'practice runs', titleZh: '相同条件', bodyZh: '硬件 · 配置', footZh: '练习运行' },
          { title: 'RECORD EACH RUN', body: 'TTFT · stalls · lengths', foot: 'host / GPU fields', titleZh: '逐次记录', bodyZh: '首音 · 空档 · 长度', footZh: 'host / GPU 字段' },
          { title: 'VALID RESULTS', body: 'complete · audio → text', foot: 'word errors + spread', titleZh: '有效结果', bodyZh: '完成 · 声音转文字', footZh: '错词数 + 离散程度' },
        ] as card, i}
          {@const x = phone ? 20 + (i % 2) * 135 : 20 + i * 170}
          {@const y = phone ? 220 + Math.floor(i / 2) * 115 : 215}
          <g opacity={phase >= 1 ? 1 : 0} style={fade}>
            <rect x={x} y={y} width={phone ? 125 : 150} height={phone ? 105 : 115} rx="10" fill={i === 2 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={i === 2 ? 'var(--gen)' : 'var(--accent)'} />
            <text x={x + (phone ? 62.5 : 75)} y={y + 28} text-anchor="middle" class="small strong">{t(card.title, card.titleZh)}</text>
            <text x={x + (phone ? 62.5 : 75)} y={y + (phone ? 52 : 57)} text-anchor="middle" class="small">{phone && i === 0 ? t('sampling · in + out', '采样 · 输入输出') : phone && i === 2 ? t('TTFT · gaps', '首音 · 空档') : phone && i === 3 ? t('done · audio → text', '完成 · 声音转文字') : t(card.body, card.bodyZh)}</text>
            <text x={x + (phone ? 62.5 : 75)} y={y + (phone ? 76 : 81)} text-anchor="middle" class="small">{phone && i === 2 ? t('lengths · host / GPU', '长度 · host / GPU') : phone && i === 3 ? t('word errors', '错词数') : t(card.foot, card.footZh)}</text>
            {#if i === 3}
              <text x={x + (phone ? 62.5 : 75)} y={y + (phone ? 96 : 103)} text-anchor="middle" class="small">{t(phone ? 'voice = input ref' : 'voice matches input', '音色对照输入')}</text>
            {/if}
          </g>
        {/each}
        {#if phase >= 1}
          <text x={W / 2} y={phone ? 470 : 368} text-anchor="middle" class="result" style={fade}>{t(phone ? 'same wait · same setup · quality' : 'same wait · same conditions · valid output', '同段等待 · 相同条件 · 输出有效')}</text>
        {/if}
        {#if phase >= 2}
          <g style={fade}>
            {#if !phone}
              <rect x="40" y="405" width="290" height="100" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x="185" y="439" text-anchor="middle" class="small strong">AR</text>
              <text x="185" y="467" text-anchor="middle" class="small">{t('writes tokens one by one', '逐个写 token')}</text>
              <text x="185" y="491" text-anchor="middle" class="small">{t('which work can it skip?', '能省掉哪些工作？')}</text>
              <rect x="390" y="405" width="290" height="100" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x="535" y="439" text-anchor="middle" class="small strong">ENCODER</text>
              <text x="535" y="467" text-anchor="middle" class="small">{t('reference audio → model-ready numbers', '参考音频 → 模型可用的数字')}</text>
              <text x="535" y="491" text-anchor="middle" class="small">{t('which work can it skip?', '能省掉哪些工作？')}</text>
              <text x="360" y="518" text-anchor="middle" class="small strong">{t('Next chapter: remove work only after the trace locates it.', '下一章：先用 trace 定位，再减少工作。')}</text>
            {:else}
              <rect x="20" y="495" width="260" height="95" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x="150" y="526" text-anchor="middle" class="small strong">AR</text>
              <text x="150" y="552" text-anchor="middle" class="small">{t('writes tokens one by one', '逐个写 token')}</text>
              <text x="150" y="576" text-anchor="middle" class="small">{t('what can it skip?', '能省掉什么？')}</text>
              <rect x="20" y="600" width="260" height="95" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x="150" y="631" text-anchor="middle" class="small strong">ENCODER</text>
              <text x="150" y="657" text-anchor="middle" class="small">{t('reference audio → model numbers', '参考音频 → 模型数字')}</text>
              <text x="150" y="681" text-anchor="middle" class="small">{t('what can it skip?', '能省掉什么？')}</text>
              <text x="150" y="720" text-anchor="middle" class="small strong">{t('Next: locate the wait, then remove work.', '下一步：先定位，再减少工作。')}</text>
            {/if}
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Steps 6–7: protocol only · not PR #1235 attribution' : 'Steps 6–7 demonstrate protocol with partial-start; they do not explain PR #1235.', phone ? '第 6–7 步只教协议 · 不能归因 PR #1235' : '第 6–7 步用 partial-start 演示协议，不能解释 PR #1235。')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label { font-size: 13px; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .chg { fill: var(--gen); }
  .strong { font-weight: 650; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .result { font-size: 12px; }
    .code { font-size: 12px; }
  }
</style>
