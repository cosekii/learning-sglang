<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    BATCH_WAIT_MAX_SIZE,
    BATCH_WAIT_READY_IDS,
    BATCH_WAIT_LATE_ID,
    BATCH_WAIT_LATE_MS,
    BATCH_WAIT_ACTIVE_MS,
    BATCH_WAIT_ADDED_MS,
    BATCH_WAIT_EMPTY_SLOTS,
    AR_TEACHING_MAX_RUNNING,
    AR_ROUND_ONE_RUNNING_IDS,
    AR_ROUND_ONE_WAITING_IDS,
    AR_ROUND_TWO_RUNNING_IDS,
    AR_ROUND_ONE_WAITING_COUNT,
    REFERENCE_ENCODER_DEFAULT_MAX_BATCH,
    REFERENCE_ENCODER_DEFAULT_WAIT_MS,
    REFERENCE_ENCODER_TEACHING_MAX_BATCH,
    REFERENCE_ENCODER_READY_IDS,
    REFERENCE_ENCODER_LATE_ID,
    REFERENCE_ENCODER_FIRST_BATCH_COUNT,
    REFERENCE_ENCODER_EMPTY_SLOTS,
    AUDIO_BATCH_MAX_SIZE,
    AUDIO_BATCH_WAIT_MS,
    AUDIO_MAX_MEL_FRAMES,
    AUDIO_FULL_CHUNK_MEL_FRAMES,
    AUDIO_FULL_CHUNK_COUNT,
    AUDIO_A_MEL_FRAMES,
    AUDIO_B_MEL_FRAMES,
    AUDIO_C_MEL_FRAMES,
    AUDIO_AB_MEL_FRAMES,
    AUDIO_ABC_MEL_FRAMES,
    AUDIO_REMAINING_MEL_FRAMES,
    AUDIO_OVERFLOW_MEL_FRAMES,
    CODE2WAV_MAX_BATCH_SIZE,
    CODE2WAV_BATCH_WAIT_MS,
    CODE2WAV_BATCH_WAIT_WHEN_IDLE,
    STREAM_TEACHING_READY_CHUNKS,
    STREAM_TEACHING_ROUNDS,
    STREAM_TEACHING_SHARED_STEPS,
    STREAM_TEACHING_OUTPUT_COUNT,
    H200_FIFO_BATCH_SMALL,
    H200_FIFO_BATCH_LARGE,
    H200_FIFO_SMALL_REQUESTS_PER_S,
    H200_FIFO_LARGE_REQUESTS_PER_S,
    H200_FIFO_REQUEST_COUNT,
    H200_FIFO_CLIENT_CONCURRENCY,
    H200_FIFO_WAIT_MS,
    H200_FIFO_WARMUP_REQUESTS,
    H200_FIFO_REPEATS,
    H200_FIFO_EXTRA_REQUESTS_PER_S,
    H200_FIFO_SPEEDUP_PERCENT,
    H200_FIFO_BAR_MAX,
    ADMISSION_TEACHING_LIMIT,
    ADMISSION_ACTIVE_IDS,
    ADMISSION_NEW_ID,
    ADMISSION_ACTIVE_COUNT,
    ADMISSION_NEW_COUNT,
    ADMISSION_FREE_PERMITS,
    ADMISSION_ROUTER_STATUS,
    ADMISSION_COORDINATOR_STATUS,
    RELAY_TEACHING_FRAME_COUNT,
    RELAY_BACKPRESSURE_PHASES,
    RELAY_PUMP_PAUSE_POLLS,
    RELAY_PUMP_PEAK_QUEUE,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'A and B are already queued, but C arrives later. A five-ms collection budget delays A and B by five ms.',
    captionZh: 'A、B 已在队列，C 还没到。若为凑批等 5 ms，A、B 就晚 5 ms 开始计算。',
  }, {
    caption: 'A stays in the running batch until it finishes. C takes that row only after A finishes.',
    captionZh: 'A 没结束，下一轮仍留在 running batch。A 结束后，C 才补进空出的这一行。',
  }, {
    caption: 'A, B and C are already queued, so one encoder call takes all three. D arrives too late for this call.',
    captionZh: 'A、B、C 都已在队列，一次 encoder 调用就带走三条。D 到得晚，只能等下一次。',
  }, {
    caption: 'A and B use 21,000 frames. C crosses the 24,000-frame budget, so it waits despite free slots.',
    captionZh: 'A、B 已占 21000 帧，C 会超过 24000 帧预算。条数没满，C 也等下一批。',
  }, {
    caption: 'Each round stores chunks before selection. Neither runs, then both share one step, then A runs alone.',
    captionZh: '每轮先把 chunk 存进各自状态。第一轮不运行，第二轮共享一次计算，第三轮单跑 A。',
  }, {
    caption: 'In this H200 test, B8 throughput is 38% higher. That result does not promise a win elsewhere.',
    captionZh: '这组 H200 实验里，B8 吞吐高约 38%。它只说明当时条件，不保证别处更快。',
  }, {
    caption: 'Both limits are full, so C gets an immediate error. Router admission returns 429; a full coordinator returns 503.',
    captionZh: '两处容量都满，C 会立刻收到错误。Router 拒绝是 429；coordinator 满了是 503。',
  }, {
    caption: 'When this client pauses, direct polling stops and the adapter queue stays empty. A hypothetical pump keeps reading, so its queue grows.',
    captionZh: '客户端不取，直接 poll 就停，adapter 队列仍空。假设的 body pump 继续取，队列会增长。',
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  const PHASE_COUNTS = [5, 4, 5, 3, 11, 4, 5, RELAY_BACKPRESSURE_PHASES.length];
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    phase = 0;
    const count = PHASE_COUNTS[s];
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { phase = count - 1; return; }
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
  const W = $derived(phone ? 300 : 720), H = $derived(phone ? (step === 4 ? 320 : step === 2 ? 610 : step === 6 ? 820 : step === 7 ? 260 : step === 5 ? 700 : 680) : step === 7 ? 400 : step === 2 ? 460 : step >= 4 ? 500 : step > 0 ? 450 : 410);
  const panels = $derived([
    { x: phone ? 15 : 20, y: phone ? 82 : 86, wait: 0 },
    { x: phone ? 15 : 375, y: phone ? 330 : 86, wait: BATCH_WAIT_ACTIVE_MS },
  ]);
  const arPanels = $derived([
    { x: phone ? 15 : 20, y: phone ? 82 : 86, title: t('ROUND 1 · A and B unfinished', '第 1 轮 · A、B 未完成'), running: AR_ROUND_ONE_RUNNING_IDS, waiting: AR_ROUND_ONE_WAITING_IDS },
    { x: phone ? 15 : 375, y: phone ? 340 : 86, title: t('ROUND 2 · A finished', '第 2 轮 · A 已结束'), running: AR_ROUND_TWO_RUNNING_IDS, waiting: [] },
  ]);
  const costPanels = $derived([
    { x: phone ? 15 : 20, y: phone ? 82 : 86, accepted: true, title: t('THIS BATCH · A + B fit', '这一批 · A + B 装得下') },
    { x: phone ? 15 : 375, y: phone ? 330 : 86, accepted: false, title: t('TRY ADDING C · over budget', '试着加入 C · 超出预算') },
  ]);
  const STREAM_INGEST_PHASES = [3, 5, 8];
  const STREAM_SELECT_PHASES = [4, 6, 9];
  const STREAM_RUN_PHASES = [4, 7, 10];
  const chunks = (values: readonly number[]) => `[${values.join(', ')}]`;
  const participants = (ids: readonly string[]) => `[${ids.join(', ')}]`;
  const h200Bars = $derived([
    { batch: H200_FIFO_BATCH_SMALL, value: H200_FIFO_SMALL_REQUESTS_PER_S, x: phone ? 55 : 100 },
    { batch: H200_FIFO_BATCH_LARGE, value: H200_FIFO_LARGE_REQUESTS_PER_S, x: phone ? 185 : 290 },
  ].map((bar) => {
    const height = (phone ? 180 : 190) * bar.value / H200_FIFO_BAR_MAX;
    return { ...bar, height, y: (phone ? 320 : 330) - height };
  }));
  const admissionPanels = $derived([
    { x: phone ? 15 : 20, y: phone ? 82 : 92, kind: 'router', title: t('ROUTER · before worker dispatch', 'ROUTER · 发往 worker 之前') },
    { x: phone ? 15 : 375, y: phone ? 400 : 92, kind: 'coordinator', title: t('COORDINATOR · before pipeline submit', 'COORDINATOR · 交给 pipeline 之前') },
  ]);
  type RelayState = (typeof RELAY_BACKPRESSURE_PHASES)[number]['direct' | 'pump'];
  const relayStatus = (kind: 'direct' | 'pump', state: RelayState): string => {
    switch (state.action) {
      case 'pause': return kind === 'direct' ? t('CLIENT PAUSED · no poll', '客户端暂停 · 不 poll') : t('CLIENT PAUSED · no pump poll yet', '客户端暂停 · body pump 尚未 poll');
      case 'pending': return kind === 'direct' ? t(`RESUME · poll ${state.polls} → Pending`, `恢复 · 第 ${state.polls} 次 poll → Pending`) : t(`pump poll ${state.polls} → Pending`, `body pump 第 ${state.polls} 次 poll → Pending`);
      case 'frame2':
      case 'frame3': {
        const frame = state.action === 'frame2' ? 2 : 3;
        return kind === 'direct' ? t(`poll ${state.polls} → frame ${frame}`, `第 ${state.polls} 次 poll → 第 ${frame} 帧`) : t(`pump poll ${state.polls} → frame ${frame} queued`, `body pump 第 ${state.polls} 次 poll → 第 ${frame} 帧入队`);
      }
      case 'drain2': return t('RESUME · client takes frame 2', '恢复 · 客户端取走第 2 帧');
      case 'drain3': return t('client takes frame 3', '客户端取走第 3 帧');
      case 'eof': return kind === 'direct' ? t(`poll ${state.polls} → EOF · lease released`, `第 ${state.polls} 次 poll → EOF · 租约释放`) : t(`pump poll ${state.polls} → EOF · hypothetical complete`, `body pump 第 ${state.polls} 次 poll → EOF · 假设例完成`);
      default: { const exhaustive: never = state.action; return exhaustive; }
    }
  };
  const relayHistory = (kind: 'direct' | 'pump', state: RelayState) => state.history.filter((event) => event !== 'drain3').map((event) => {
    switch (event) {
      case 'pause': return t('pause', '暂停');
      case 'pending': return 'Pending';
      case 'frame2': return kind === 'direct' ? t('frame 2', '第 2 帧') : 'Q[2]';
      case 'frame3': return kind === 'direct' ? t('frame 3', '第 3 帧') : 'Q[2, 3]';
      case 'drain2': return t('drain', '取走');
      case 'drain3': return '';
      case 'eof': return 'EOF';
      default: { const exhaustive: never = event; return exhaustive; }
    }
  }).join(' → ');
  const relayPhase = $derived(RELAY_BACKPRESSURE_PHASES[Math.min(phase, RELAY_BACKPRESSURE_PHASES.length - 1)]);
  const relayPreviousPhase = $derived(phase > 0 ? RELAY_BACKPRESSURE_PHASES[Math.min(phase - 1, RELAY_BACKPRESSURE_PHASES.length - 1)] : null);
  const relayPanels = $derived([
    { kind: 'direct', title: t('SHIPPED · DIRECT BODY', '实际代码 · DIRECT BODY'), subtitle: t('adapter forwards client polls to worker', 'adapter 把客户端 poll 转给 worker'), state: relayPhase.direct },
    { kind: 'pump', title: t('HYPOTHETICAL · BODY PUMP', '假设 · BODY PUMP'), subtitle: t('made-up reader that polls without the client', '假想的读取任务，不等客户端也能 poll'), state: relayPhase.pump },
  ].map((panel, index) => ({
    ...panel,
    x: phone ? 15 : 20 + index * 355,
    active: panel.kind === 'direct' ? phase === 0 || panel.state.action !== relayPreviousPhase?.direct.action : phase > 0 && panel.state.action !== relayPreviousPhase?.pump.action,
  })));
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      <LoopProgress ms={lapMs} {lap} x={phone ? 221 : 640} y={phone ? (step === 4 ? 20 : 76) : (step === 4 ? 50 : 20)} />
      <defs>
        <marker id="batch-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L8,4 L0,8 Z" fill="var(--accent)" />
        </marker>
        <marker id="batch-arrow-gen" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L8,4 L0,8 Z" fill="var(--gen)" />
        </marker>
      </defs>
      {#if step === 0}
      <text x={phone ? 15 : 20} y="20" class="tag strong">SimpleScheduler.collect_batch · {phone ? t('same arrivals', '两幅图使用相同到达顺序') : t('same arrivals in both panels', '两幅图使用相同到达顺序')}</text>
      <text x={phone ? 15 : 20} y="44" class="tag">max_batch_size = {BATCH_WAIT_MAX_SIZE} · {BATCH_WAIT_READY_IDS.join('、')} @ 0 ms · {BATCH_WAIT_LATE_ID} @ {BATCH_WAIT_LATE_MS} ms</text>
      <text x={phone ? 15 : 20} y="66" class="tag">{t('Blue: queued work · orange: extra collection wait', '蓝色：已排队的工作 · 橙色：额外的凑批等待')}</text>

      {#each panels as panel}
        {@const delayed = panel.wait > 0}
        {@const started = delayed ? phase >= 3 : phase >= 1}
        {@const cursorMs = delayed && phase >= 2 ? BATCH_WAIT_ACTIVE_MS : 0}
        <rect x={panel.x} y={panel.y} width={phone ? 270 : 325} height="222" rx="12" fill="var(--bg)" stroke={delayed ? 'var(--gen)' : 'var(--accent)'} stroke-width={delayed ? 1 : 2} />
        <text x={panel.x + 14} y={panel.y + 25} class="rowlabel">max_batch_wait_ms = {panel.wait}</text>
        <text x={panel.x + 14} y={panel.y + 48} class="tag">{started ? t('collected batch slots', '已经收集的 batch 位置') : t('batch slots when collection starts', '开始收集时的 batch 空位')}</text>
        {#each Array(BATCH_WAIT_MAX_SIZE) as _, i}
          <rect x={panel.x + 16 + i * (phone ? 58 : 68)} y={panel.y + 61} width={phone ? 48 : 56} height="36" rx="6" fill={i < BATCH_WAIT_READY_IDS.length ? 'var(--accent-soft)' : 'white'} stroke={i < BATCH_WAIT_READY_IDS.length ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={i < BATCH_WAIT_READY_IDS.length ? '0' : '4 3'} opacity={started || delayed ? 1 : 0.55} />
          <text x={panel.x + (phone ? 40 : 44) + i * (phone ? 58 : 68)} y={panel.y + 84} text-anchor="middle" class="mono strong" opacity={started || delayed ? 1 : 0.55}>{BATCH_WAIT_READY_IDS[i] ?? '·'}</text>
        {/each}
        <text x={panel.x + 14} y={panel.y + 120} class="tag">{BATCH_WAIT_READY_IDS.length} {t('ready', '份现成工作')} + {BATCH_WAIT_EMPTY_SLOTS} {t('empty slots', '个空位')}</text>
        <rect x={panel.x + 16} y={panel.y + 133} width={phone ? 238 : 293} height="32" rx="6" fill={started || delayed ? (delayed && !started ? 'var(--gen-soft)' : 'var(--accent-soft)') : 'white'} stroke={started || !delayed ? 'var(--accent)' : 'var(--gen)'} stroke-dasharray={started || delayed ? '0' : '4 3'} />
        <text x={panel.x + (phone ? 135 : 162)} y={panel.y + 154} text-anchor="middle" class="tag strong">{started ? (delayed ? t('deadline: take A + B at 5 ms', '到 5 ms：拿走 A + B') : t('take A + B now · no empty-slot wait', '现在拿走 A + B · 不为空位等待')) : (delayed ? t(`waiting for more work: ${cursorMs} / 5 ms`, `继续等更多工作：${cursorMs} / 5 ms`) : t('A + B ready · collection not run', 'A + B 已就绪 · 尚未收集'))}</text>
        <path d="M{panel.x + 18} {panel.y + 187} H{panel.x + (phone ? 250 : 305)}" stroke="var(--line)" stroke-width="2" />
        {#if phase >= 4}
          <path d="M{panel.x + 18 + (BATCH_WAIT_LATE_MS / 10) * (phone ? 232 : 287)} {panel.y + 176} V{panel.y + 197}" stroke="var(--gen)" stroke-width="2" />
          <text x={panel.x + 18 + (BATCH_WAIT_LATE_MS / 10) * (phone ? 232 : 287)} y={panel.y + 176} text-anchor="middle" class="tag">{BATCH_WAIT_LATE_ID}</text>
        {/if}
        <text x={panel.x + 18} y={panel.y + 207} class="tag">0 ms</text>
        <text x={panel.x + (phone ? 250 : 305)} y={panel.y + 207} text-anchor="end" class="tag">10 ms</text>
        <circle cx={panel.x + 18 + (cursorMs / 10) * (phone ? 232 : 287)} cy={panel.y + 187} r="6" fill={started ? 'var(--accent)' : delayed ? 'var(--gen)' : 'var(--faint)'} />
        <text x={panel.x + (phone ? 135 : 162)} y={panel.y + 219} text-anchor="middle" class="tag strong">{started ? `${t('compute starts at', '开始计算')} ${panel.wait} ms` : t('compute not started', '尚未开始计算')}</text>
      {/each}

      <text x={W / 2} y={phone ? 586 : 340} text-anchor="middle" class="mono strong">{BATCH_WAIT_ACTIVE_MS} ms − 0 ms = {BATCH_WAIT_ADDED_MS} ms {t('later for A and B', 'A、B 更晚开始')}</text>
      <text x={W / 2} y={phone ? 612 : 362} text-anchor="middle" class="tag">{phase >= 4 ? (phone ? t('C arrives at 6 ms and misses both; compute time omitted.', 'C 在 6 ms 才到，两次收集都没赶上；图中不画计算耗时。') : t('C arrives at 6 ms, so it misses both collections; compute time is omitted.', 'C 在 6 ms 才到，两次收集都没赶上；图中不画计算耗时。')) : t('C has not arrived yet', 'C 尚未到达')}</text>
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('5 ms is a teaching comparison, not a recommendation.', '5 ms 只是教学对照，不是推荐配置。') : t('The five-ms budget is a teaching counterfactual, not a recommended setting.', '5 ms 只是教学对照，不是推荐配置。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Next: AR batches keep running as requests join and leave.', '下一步：AR batch 怎样在请求加入和退出时继续运行。') : t('Next: an AR batch can keep running while requests join and leave.', '下一步：AR batch 怎样在请求加入和退出时继续运行。')}</text>
      {:else if step === 1}
      <text x={phone ? 15 : 20} y="20" class="tag strong">running batch = {t('unfinished requests advancing together', '未完成请求一起逐步前进')}</text>
      <text x={phone ? 15 : 20} y="44" class="tag">{phone ? t(`max_running_requests = ${AR_TEACHING_MAX_RUNNING} · memory must fit`, `教学上限 · max_running_requests = ${AR_TEACHING_MAX_RUNNING} · 显存也必须放得下`) : t(`Teaching cap · max_running_requests = ${AR_TEACHING_MAX_RUNNING} · memory must also fit`, `教学上限 · max_running_requests = ${AR_TEACHING_MAX_RUNNING} · 显存也必须放得下`)}</text>
      <text x={phone ? 15 : 20} y="66" class="tag">{t('Blue: running row · orange: waiting request · grey: finished', '蓝色：运行中的行 · 橙色：等待请求 · 灰色：已结束')}</text>
      {#each arPanels as panel, round}
        {@const later = round === 1}
        {@const joined = later && phase >= 2}
        {@const finished = !later && phase >= 1}
        <rect x={panel.x} y={panel.y} width={phone ? 270 : 325} height="230" rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={panel.x + 14} y={panel.y + 25} class="rowlabel">{later ? (joined ? panel.title : t('ROUND 2 · not started', '第 2 轮 · 尚未开始')) : (finished ? t('ROUND 1 · A finished', '第 1 轮 · A 已结束') : panel.title)}</text>
        <text x={panel.x + 14} y={panel.y + 52} class="tag strong">running_batch</text>
        {#if !later || joined}
          {#each panel.running as id, i}
            {@const isFinishedA = finished && id === 'A'}
            <rect x={panel.x + 16 + i * (phone ? 119 : 143)} y={panel.y + 65} width={phone ? 107 : 128} height="48" rx="7" fill={isFinishedA ? 'var(--line)' : 'var(--accent-soft)'} stroke={isFinishedA ? 'var(--faint)' : 'var(--accent)'} />
            <text x={panel.x + (phone ? 69 : 80) + i * (phone ? 119 : 143)} y={panel.y + 95} text-anchor="middle" class="mono strong">{id} · {isFinishedA ? t('finished', '已结束') : t('next token', '下一 token')}</text>
          {/each}
        {:else}
          {#each Array(AR_TEACHING_MAX_RUNNING) as _, i}
            <rect x={panel.x + 16 + i * (phone ? 119 : 143)} y={panel.y + 65} width={phone ? 107 : 128} height="48" rx="7" fill="white" stroke="var(--faint)" stroke-dasharray="4 3" />
            <text x={panel.x + (phone ? 69 : 80) + i * (phone ? 119 : 143)} y={panel.y + 95} text-anchor="middle" class="tag">·</text>
          {/each}
        {/if}
        <text x={panel.x + 14} y={panel.y + 140} class="tag strong">waiting_queue</text>
        {#if !later && phase < 2}
          <rect x={panel.x + 16} y={panel.y + 152} width={phone ? 107 : 128} height="42" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={panel.x + (phone ? 69 : 80)} y={panel.y + 179} text-anchor="middle" class="mono strong">C · {t('waits', '等待')}</text>
          <text x={panel.x + (phone ? 139 : 163)} y={panel.y + 179} class="tag">{AR_ROUND_ONE_WAITING_COUNT} {finished ? t('request · free row ready', '条请求 · 已有空行') : t('request · no free row', '条请求 · 没有空行')}</text>
        {:else}
          <rect x={panel.x + 16} y={panel.y + 152} width={phone ? 238 : 293} height="42" rx="7" fill="white" stroke="var(--faint)" stroke-dasharray="4 3" />
          <text x={panel.x + (phone ? 135 : 162)} y={panel.y + 179} text-anchor="middle" class="tag">{later && !joined ? (phase >= 1 ? t('C ready to refill', 'C 等待补位') : t('waiting for round 1', '等待第 1 轮结束')) : t('empty · C has joined the running batch', '空了 · C 已补进 running batch')}</text>
        {/if}
        <text x={panel.x + (phone ? 135 : 162)} y={panel.y + 216} text-anchor="middle" class="tag strong">{later ? (phase >= 3 ? t('B and C each advance one token', 'B、C 各自前进一个 token') : joined ? t("C takes A's old row", 'C 补进 A 空出的行') : phase >= 1 ? t('row free · refill next', '已有空行 · 等待补位') : t('no free row yet', '还没有空行')) : (finished ? t('A finished · one row free', 'A 结束 · 空出一行') : t('A and B each advance one token', 'A、B 各自前进一个 token'))}</text>
      {/each}
      {#if !phone}
        <path d="M348 200 H371" stroke="var(--accent)" stroke-width="2" marker-end="url(#batch-arrow)" opacity={phase >= 2 ? 1 : 0.15} />
      {/if}
      <text x={W / 2} y={phone ? 600 : 350} text-anchor="middle" class="mono strong">A {t('finished', '结束')} → 1 {t('free row', '空行')} → C {t('joins if memory allows', '在显存允许时补入')}</text>
      <text x={W / 2} y={phone ? 626 : 372} text-anchor="middle" class="tag">{phone ? t('policy builds limits · OmniScheduler schedules', 'policy 构造并校验上限 · OmniScheduler 调度') : t('generation_batch_policy.py builds and validates limits; OmniScheduler schedules', 'generation_batch_policy.py 构造并校验上限；OmniScheduler 执行调度')}</text>
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('Two rows are illustrative; request/token budgets apply.', '两行只是教学视角；请求行数和 token 预算都能阻止补入。') : t('Two rows are a teaching view; request and token budgets can both block admission.', '两行只是教学视角；请求行数和 token 预算都能阻止补入。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Next: an encoder collects only ready work.', '下一步：encoder 只收现成的编码请求。') : t('Next: a one-shot encoder drains ready work without keeping a running batch.', '下一步：一次性 encoder 怎样收集现成工作，而不保留 running batch。')}</text>
      {:else if step === 2}
      <text x={phone ? 15 : 20} y="20" class="tag strong">ReferenceEncodeService · {phone ? t('collect ready work', '从就绪队列做一次收集') : t('one collection from the ready queue', '从就绪队列做一次收集')}</text>
      <text x={phone ? 15 : 20} y="44" class="tag">{phone ? t('defaults: cap 1 · wait 0 ms', '默认值：上限 1 · 等待 0 ms') : `max_batch_size = ${REFERENCE_ENCODER_DEFAULT_MAX_BATCH} · max_batch_wait_ms = ${REFERENCE_ENCODER_DEFAULT_WAIT_MS}`}</text>
      <text x={phone ? 15 : 20} y="66" class="tag">{t('Teaching view: cap 4 + batch-capable hook + wait 0 ms', '教学视角：上限 4 + 支持批处理的 hook + 等待 0 ms')}</text>

      <rect x={phone ? 15 : 20} y={phone ? 88 : 94} width={phone ? 270 : 680} height="76" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 29 : 34} y={phone ? 112 : 118} class="rowlabel">batch_queue · {phase >= 1 ? t('after collection', '收集后') : t('before collection', '收集前')}</text>
      {#if phase < 1}
        {#each REFERENCE_ENCODER_READY_IDS as id, i}
          <rect x={(phone ? 29 : 260) + i * 58} y={phone ? 124 : 108} width="46" height="32" rx="5" fill="white" stroke="var(--accent)" />
          <text x={(phone ? 52 : 283) + i * 58} y={phone ? 145 : 129} text-anchor="middle" class="mono strong">{id}</text>
        {/each}
        <text x={phone ? 222 : 480} y={phone ? 145 : 129} class="tag">{t('3 ready now', '现有 3 条')}</text>
      {:else}
        <text x={phone ? 150 : 360} y={phone ? 145 : 139} text-anchor="middle" class="tag strong">{t('empty · A, B and C taken', '空了 · A、B、C 已取走')}</text>
      {/if}
      <text x={phone ? 29 : 590} y={phone ? 145 : 129} class="tag">{phone || phase >= 4 ? '' : t('D is not here yet', 'D 尚未到达')}</text>

      <path d={phone ? 'M150 172 V196' : 'M360 178 V204'} stroke="var(--accent)" stroke-width="2" marker-end="url(#batch-arrow)" opacity={phase >= 1 ? 1 : 0.15} />
      <text x={phone ? 162 : 374} y={phone ? 188 : 196} class="tag strong">get_nowait() · {phone ? t('no slot wait', '不为空位等待') : t('no empty-slot wait', '不为空位等待')}</text>

      <rect x={phone ? 15 : 20} y={phone ? 204 : 214} width={phone ? 270 : 680} height="90" rx="10" fill={phase >= 1 ? 'var(--accent-soft)' : 'white'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--faint)'} stroke-width={phase >= 2 ? 2 : 1} stroke-dasharray={phase >= 1 ? '0' : '4 3'} />
      <text x={phone ? 29 : 34} y={phone ? 228 : 238} class="rowlabel">{phase >= 2 ? `encode_batch([A, B, C]) · ${t('one call', '一次调用')}` : phase >= 1 ? t('collected [A, B, C] · call not run', '已收集 [A、B、C] · 尚未调用') : t('encode_batch · waiting for collection', 'encode_batch · 等待收集')}</text>
      {#each Array(REFERENCE_ENCODER_TEACHING_MAX_BATCH) as _, i}
        {@const filled = phase >= 1 && i < REFERENCE_ENCODER_FIRST_BATCH_COUNT}
        <rect x={(phone ? 29 : 300) + i * (phone ? 58 : 68)} y={phone ? 241 : 231} width={phone ? 46 : 56} height="38" rx="6" fill={filled ? 'white' : 'var(--bg)'} stroke={filled ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={filled ? '0' : '4 3'} />
        <text x={(phone ? 52 : 328) + i * (phone ? 58 : 68)} y={phone ? 265 : 255} text-anchor="middle" class="mono strong">{filled ? REFERENCE_ENCODER_READY_IDS[i] : '·'}</text>
      {/each}
      <text x={phone ? 150 : 510} y={phone ? 288 : 278} text-anchor="middle" class="tag">{phase >= 1 ? `${REFERENCE_ENCODER_FIRST_BATCH_COUNT} ${t('taken', '条入批')} · ${REFERENCE_ENCODER_EMPTY_SLOTS} ${t('left empty', '格留空')}` : `0 ${t('taken', '条入批')} · ${REFERENCE_ENCODER_TEACHING_MAX_BATCH} ${t('left empty', '格留空')}`}</text>

      <rect x={phone ? 15 : 20} y={phone ? 316 : 326} width={phone ? 270 : 325} height={phone ? 90 : 52} rx="8" fill={phase >= 3 ? 'var(--bg)' : 'white'} stroke={phase >= 3 ? 'var(--line)' : 'var(--faint)'} stroke-dasharray={phase >= 3 ? '0' : '4 3'} />
      <text x={phone ? 29 : 34} y={phone ? 340 : 347} class="tag strong">{phase >= 3 ? t('same three results return', '同三条结果逐项返回') : t('results not returned', '结果尚未返回')}</text>
      <text x={phone ? 29 : 34} y={phone ? 364 : 368} class="tag">{phase >= 3 ? 'A.result · B.result · C.result' : t('waiting for the encode call', '等待 encode 调用')}</text>
      <text x={phone ? 29 : 34} y={phone ? 390 : 368} class="tag">{phone ? t('cap > 1 alone is not enough', '只调大上限还不够') : ''}</text>

      <rect x={phone ? 15 : 375} y={phone ? 424 : 326} width={phone ? 270 : 325} height={phone ? 90 : 52} rx="8" fill={phase >= 4 ? 'var(--gen-soft)' : 'white'} stroke={phase >= 4 ? 'var(--gen)' : 'var(--faint)'} stroke-dasharray={phase >= 4 ? '0' : '4 3'} />
      <text x={phone ? 29 : 389} y={phone ? 448 : 347} class="tag strong">{phase >= 4 ? t('D arrives after collection', 'D 在收集结束后才到') : t('D has not arrived', 'D 尚未到达')}</text>
      <text x={phone ? 29 : 389} y={phone ? 472 : 368} class="tag">{phase >= 4 ? `${REFERENCE_ENCODER_LATE_ID} → ${t('next collection, not this batch', '下一次收集，不进这一批')}` : t('not in this collection', '不在本次收集里')}</text>
      <text x={phone ? 29 : 389} y={phone ? 498 : 368} class="tag">{phone ? t('hook.can_encode_batch() must also pass', 'hook.can_encode_batch() 也必须通过') : ''}</text>

      <text x={W / 2} y={phone ? 544 : 404} text-anchor="middle" class="tag strong">{phone ? t('Default: one per call · batching needs hook support', '默认一次一条；batch 还需要 hook 支持') : t('Three results need three encode calls with the shipped cap of one; batching also requires hook support.', '出厂上限为 1 时，三条结果要三次 encode；启用 batch 还需要 hook 支持。')}</text>
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('Ready work only · no retained AR running batch', '这个服务只取现成请求，不保留 AR 的 running batch。') : t('This service drains ready requests; it does not retain an AR running batch.', '这个服务只取现成请求，不保留 AR 的 running batch。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Next: cost budgets can defer large requests.', '下一步：成本预算怎样把大请求留给下一批。') : t('Next: a cost budget can leave a large request for the next batch.', '下一步：成本预算怎样把大请求留给下一批。')}</text>
      {:else if step === 3}
      <text x={phone ? 15 : 20} y="20" class="tag strong">SimpleScheduler · max_batch_cost = {phone ? t('second limit', '条数之外的第二个上限') : t('a second limit beside request count', '条数之外的第二个上限')}</text>
      <text x={phone ? 15 : 20} y="44" class="tag">{phone ? t('MiniCPM-o audio: cap 8 · wait 0 ms', 'MiniCPM-o 音频：上限 8 条 · 等待 0 ms') : `MiniCPM-o audio_encoder · max_batch_size = ${AUDIO_BATCH_MAX_SIZE} · max_batch_wait_ms = ${AUDIO_BATCH_WAIT_MS}`}</text>
      <text x={phone ? 15 : 20} y="66" class="tag">max_batch_mel_frames = {AUDIO_MAX_MEL_FRAMES} · {phone ? t('mel = sound column', 'mel 帧 = 一小格声音特征') : t('mel frame = one small sound column', 'mel 帧 = 一小格声音特征')}</text>
      {#each costPanels as panel}
        {@const barW = phone ? 238 : 280}
        {@const scale = AUDIO_ABC_MEL_FRAMES}
        <rect x={panel.x} y={panel.y} width={phone ? 270 : 325} height="222" rx="12" fill="var(--bg)" stroke={panel.accepted ? 'var(--accent)' : 'var(--gen)'} stroke-width={panel.accepted ? 2 : 1} />
        {@const tried = !panel.accepted && phase >= 1}
        {@const returned = !panel.accepted && phase >= 2}
        <text x={panel.x + 14} y={panel.y + 25} class="rowlabel">{panel.accepted ? panel.title : returned ? t('C REJECTED · back to pending', 'C 被拒绝 · 放回 pending') : tried ? panel.title : t('C WAITS · pending_messages', 'C 等待 · pending_messages')}</text>
        <text x={panel.x + 14} y={panel.y + 49} class="tag">{panel.accepted ? t('2 / 8 request slots used', '用了 2 / 8 个请求位置') : tried ? t('3 ≤ 8 · request count still fits', '3 ≤ 8 · 条数仍然装得下') : t('2 / 8 used · C not added', '用了 2 / 8 · 尚未加入 C')}</text>
        <rect x={panel.x + 16} y={panel.y + 65} width={barW * AUDIO_A_MEL_FRAMES / scale} height="46" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
        <rect x={panel.x + 16 + barW * AUDIO_A_MEL_FRAMES / scale} y={panel.y + 65} width={barW * AUDIO_B_MEL_FRAMES / scale} height="46" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
        {#if tried}
          <rect x={panel.x + 16 + barW * AUDIO_AB_MEL_FRAMES / scale} y={panel.y + 65} width={barW * AUDIO_C_MEL_FRAMES / scale} height="46" rx="5" fill={returned ? 'white' : 'var(--gen-soft)'} stroke="var(--gen)" stroke-dasharray={returned ? '4 3' : '0'} />
        {:else}
          <rect x={panel.x + 16 + barW * AUDIO_AB_MEL_FRAMES / scale} y={panel.y + 65} width={barW * AUDIO_REMAINING_MEL_FRAMES / scale} height="46" rx="3" fill="white" stroke="var(--faint)" stroke-dasharray="3 3" />
        {/if}
        {#if !tried}
          <text x={panel.x + 16} y={panel.y + 137} class="tag">{AUDIO_REMAINING_MEL_FRAMES} {t('frames left', '帧剩余')}</text>
        {/if}
        <path d="M{panel.x + 16 + barW * AUDIO_MAX_MEL_FRAMES / scale} {panel.y + 58} V{panel.y + 120}" stroke="var(--gen)" stroke-width="2" stroke-dasharray="4 3" />
        <text x={panel.x + 16 + barW * AUDIO_MAX_MEL_FRAMES / scale} y={panel.y + 137} text-anchor="middle" class="tag strong">{AUDIO_MAX_MEL_FRAMES} {t('limit', '上限')}</text>
        <text x={panel.x + 16 + barW * AUDIO_A_MEL_FRAMES / scale / 2} y={panel.y + 94} text-anchor="middle" class="mono strong">A · {AUDIO_A_MEL_FRAMES}</text>
        <text x={panel.x + 16 + barW * (AUDIO_A_MEL_FRAMES + AUDIO_B_MEL_FRAMES / 2) / scale} y={panel.y + 94} text-anchor="middle" class="mono strong">B · {AUDIO_B_MEL_FRAMES}</text>
        {#if tried}
          <text x={panel.x + 16 + barW * (AUDIO_AB_MEL_FRAMES + AUDIO_C_MEL_FRAMES / 2) / scale} y={panel.y + 94} text-anchor="middle" class="mono strong">C · {AUDIO_C_MEL_FRAMES}</text>
        {/if}
        <text x={panel.x + (phone ? 135 : 162)} y={panel.y + 169} text-anchor="middle" class="mono strong">{panel.accepted || !tried ? `${AUDIO_A_MEL_FRAMES} + ${AUDIO_B_MEL_FRAMES} = ${AUDIO_AB_MEL_FRAMES}` : `${AUDIO_AB_MEL_FRAMES} + ${AUDIO_C_MEL_FRAMES} = ${AUDIO_ABC_MEL_FRAMES}`}</text>
        <text x={panel.x + (phone ? 135 : 162)} y={panel.y + 198} text-anchor="middle" class="tag strong">{panel.accepted ? t(`collect A + B · ${AUDIO_REMAINING_MEL_FRAMES} frames left`, `收集 A + B · 还剩 ${AUDIO_REMAINING_MEL_FRAMES} 帧`) : returned ? t('keep C in pending_messages · stop', 'C 留回 pending_messages · 停止收集') : tried ? t(`${AUDIO_ABC_MEL_FRAMES} > ${AUDIO_MAX_MEL_FRAMES} · reject C`, `${AUDIO_ABC_MEL_FRAMES} > ${AUDIO_MAX_MEL_FRAMES} · 拒绝 C`) : t('C waits in pending_messages', 'C 在 pending_messages 等待')}</text>
      {/each}
      <text x={W / 2} y={phone ? 586 : 340} text-anchor="middle" class="mono strong">{phase >= 1 ? `${AUDIO_ABC_MEL_FRAMES} − ${AUDIO_MAX_MEL_FRAMES} = ${AUDIO_OVERFLOW_MEL_FRAMES} ${t('frames too many', '帧超出')}` : t('C is still pending · no overflow yet', 'C 仍在等待 · 尚未超出')}</text>
      <text x={W / 2} y={phone ? 612 : 366} text-anchor="middle" class="tag">{AUDIO_FULL_CHUNK_COUNT} × {AUDIO_FULL_CHUNK_MEL_FRAMES} = {AUDIO_MAX_MEL_FRAMES} · {phone ? t('eight full 30-s chunks fit', '真实预算可容纳八段完整的 30 秒音频') : t('the real budget admits eight full 30-second chunks', '真实预算可容纳八段完整的 30 秒音频')}</text>
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('Teaching costs, not a benchmark: 15000 + 6000 + 6000', 'A、B、C 是教学成本；15000 + 6000 + 6000 不是实测数据。') : t('A, B and C use teaching costs; 15,000 + 6,000 + 6,000 is not a benchmark.', 'A、B、C 是教学成本；15000 + 6000 + 6000 不是实测数据。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Next: streaming chunks use a different batch path.', '下一步：流式 chunk 需要不同于一次性请求的成批路径。') : t('Next: streaming chunks need a different batch path from one-shot requests.', '下一步：流式 chunk 需要不同于一次性请求的成批路径。')}</text>
      {:else if step === 4}
      <text x={phone ? 15 : 20} y="20" class="tag strong">{phone ? 'StreamingVocoderBase · A + B' : t('Two batch paths · the right adds a readiness rule', '两条 batch 路径 · 右边新增就绪规则')}</text>
      <text x={phone ? 15 : 20} y="44" class="tag">{t(`Teaching selector: ${STREAM_TEACHING_READY_CHUNKS} fresh chunks = ready`, `教学选择器：${STREAM_TEACHING_READY_CHUNKS} 个 fresh chunk 就绪`)}</text>
      <text x={phone ? 15 : 20} y="66" class="tag">{t('fresh = stored, not decoded · ingest before selection', 'fresh = 已存未解码 · 先 ingest，再选择')}</text>
      {#if phone}
        <text x="15" y="80" class="tag">{phase >= 2 ? t('MiniCPM-o: 2 whole requests → 1 batch call', 'MiniCPM-o：2 条完整请求 → 1 次批量调用') : phase >= 1 ? t('MiniCPM-o: collect A + B', 'MiniCPM-o：收集 A + B') : t('MiniCPM-o: whole requests · collect first', 'MiniCPM-o：完整请求 · 先收集')}</text>
      {:else}
        <rect x="20" y="100" width="210" height="312" rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x="34" y="126" class="rowlabel">MiniCPM-o Code2Wav</text>
        <text x="34" y="150" class="tag">{t('whole requests', '完整请求')}</text>
        <text x="34" y="174" class="tag">cap {CODE2WAV_MAX_BATCH_SIZE} · wait {CODE2WAV_BATCH_WAIT_MS} ms · idle {CODE2WAV_BATCH_WAIT_WHEN_IDLE}</text>
        <text x="34" y="204" class="mono strong">new_request: A + B</text>
        <rect x="34" y="218" width="182" height="42" rx="6" fill={phase >= 1 ? 'var(--accent-soft)' : 'white'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--faint)'} />
        <text x="125" y="244" text-anchor="middle" class="tag strong">{phase >= 1 ? 'collect_batch([A, B])' : t('collect_batch · waiting', 'collect_batch · 等待')}</text>
        <rect x="34" y="276" width="182" height="58" rx="7" fill={phase >= 2 ? 'var(--gen-soft)' : 'white'} stroke={phase >= 2 ? 'var(--gen)' : 'var(--faint)'} />
        <text x="125" y="300" text-anchor="middle" class="mono strong">vocode_and_release</text>
        <text x="125" y="322" text-anchor="middle" class="mono strong">([A, B]){phase >= 2 ? '' : t(' · waiting', ' · 等待')}</text>
        <text x="125" y="362" text-anchor="middle" class="tag strong">{phase >= 2 ? t('one call → A.result + B.result', '一次调用 → A.result + B.result') : t('outputs not returned', '输出尚未返回')}</text>
        <text x="125" y="390" text-anchor="middle" class="tag">{t('separate path from stream states', '与流状态分开的另一条路径')}</text>
        <text x="250" y="86" class="rowlabel">{t('StreamingVocoderBase · same A + B states', 'StreamingVocoderBase · 同一组 A、B 状态')}</text>
      {/if}
      {#each STREAM_TEACHING_ROUNDS as round, i}
        {@const x = phone ? 15 : 250}
        {@const y = phone ? 90 + i * 62 : 100 + i * 110}
        {@const w = phone ? 270 : 450}
        {@const h = phone ? 48 : 90}
        {@const ingested = phase >= STREAM_INGEST_PHASES[i]}
        {@const selected = phase >= STREAM_SELECT_PHASES[i]}
        {@const completed = phase >= STREAM_RUN_PHASES[i]}
        {@const running = round.runCount > 0 && phase === STREAM_RUN_PHASES[i]}
        <g data-stream-round={round.round}>
          <rect x={x} y={y} width={w} height={h} rx="8" fill={running ? 'var(--gen-soft)' : 'var(--bg)'} stroke={running ? 'var(--gen)' : ingested && !completed ? 'var(--accent)' : 'var(--line)'} stroke-width={running || (ingested && !completed) ? 2 : 1} />
          <text x={x + 10} y={y + (phone ? 15 : 22)} class="tag strong">R{round.round} · {ingested ? `+A${chunks(round.incoming.A)} +B${chunks(round.incoming.B)}` : t('waiting for new chunks', '等待新 chunk')}</text>
          <text x={x + 10} y={y + (phone ? 30 : 48)} class="tag">{ingested ? `fresh A ${round.fresh.A}/${STREAM_TEACHING_READY_CHUNKS} · B ${round.fresh.B}/${STREAM_TEACHING_READY_CHUNKS}${selected ? ` → select ${participants(round.participants)}` : ''}` : t('state not read yet', '尚未读取状态')}</text>
          <text x={x + 10} y={y + (phone ? 45 : 74)} class={running ? 'mono strong' : 'tag strong'}>{round.runCount === 0 ? (selected ? t('no run_step · no output', '不运行 run_step · 无输出') : t('ingest, then select', '先 ingest，再选择')) : !selected ? t('ingest, then select', '先 ingest，再选择') : !completed ? `run_step(${participants(round.participants)}) · ${t('next', '待执行')}` : round.round === 2 ? `run_step([A, B]) → A${chunks(round.outputs.A)} · B${chunks(round.outputs.B)}` : `run_step([A]) → A${chunks(round.outputs.A)} · ${t(`B keeps ${round.remaining.B}/${STREAM_TEACHING_READY_CHUNKS}`, `B 留 ${round.remaining.B}/${STREAM_TEACHING_READY_CHUNKS}`)}`}</text>
        </g>
      {/each}
      {#if !phone}
        <rect x="500" y="12" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="516" y="21" class="tag">{t('state / select', '状态 / 选择')}</text>
        <rect x="606" y="12" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="622" y="21" class="tag">run_step</text>
        <text x={W / 2} y="440" text-anchor="middle" class="mono strong">{t(`0 + 1 + 1 = ${STREAM_TEACHING_SHARED_STEPS} run_step calls · ${STREAM_TEACHING_OUTPUT_COUNT} chunks decoded`, `0 + 1 + 1 = ${STREAM_TEACHING_SHARED_STEPS} 次 run_step · 解码 ${STREAM_TEACHING_OUTPUT_COUNT} 个 chunk`)}</text>
      {:else}
        <rect x="15" y="266" width="8" height="8" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="28" y="274" class="tag">{t('state / select', '状态 / 选择')}</text>
        <rect x="112" y="266" width="8" height="8" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="125" y="274" class="tag">run_step</text>
      {/if}
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('Constructed rule · 1 run_step ≠ 1 GPU kernel', '教学构造 · 1 次 run_step ≠ 1 个 GPU kernel') : t('Constructed subclass rule; one run_step is not one GPU kernel.', '子类规则是教学构造；一次 run_step 不等于一个 GPU kernel。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Next: historical H200 results do not generalize.', '下一步：历史 H200 结果不能随意外推。') : t('Next: historical measurements show why a bigger batch is not a universal promise.', '下一步：历史实验说明，更大 batch 不是普遍保证。')}</text>
      {:else if step === 5}
      <text x={phone ? 15 : 20} y="20" class="tag strong">{t('HISTORICAL H200 EXPERIMENT · quoted, not rerun here', '历史 H200 实验 · 引用记录，本章没有重跑')}</text>
      <text x={phone ? 15 : 20} y="44" class="tag">FIFO · {H200_FIFO_REQUEST_COUNT} {t('requests', '条请求')} · {t('concurrency', '客户端并发')} {H200_FIFO_CLIENT_CONCURRENCY} · {t('wait', '主动等待')} {H200_FIFO_WAIT_MS} ms</text>
      <text x={phone ? 15 : 20} y="66" class="tag">{phone ? t(`warmup ${H200_FIFO_WARMUP_REQUESTS} · repeats ${H200_FIFO_REPEATS} · throughput = requests/s`, `预热 ${H200_FIFO_WARMUP_REQUESTS} · 重复 ${H200_FIFO_REPEATS} · 吞吐 = 请求数/秒`) : t(`${H200_FIFO_WARMUP_REQUESTS} warmup requests excluded · ${H200_FIFO_REPEATS} mixed-reference repeats · throughput = completed requests / second`, `${H200_FIFO_WARMUP_REQUESTS} 条预热剔除 · ${H200_FIFO_REPEATS} 次混合参考音频重复 · throughput = 每秒完成请求数`)}</text>
      <path d="M{phone ? 35 : 60} {phone ? 100 : 100} V{phone ? 320 : 330} H{phone ? 275 : 450}" fill="none" stroke="var(--line)" stroke-width="1.5" />
      <path d="M{phone ? 35 : 60} {phone ? 140 : 140} H{phone ? 275 : 450}" fill="none" stroke="var(--faint)" stroke-width="1" stroke-dasharray="4 4" />
      <text x={phone ? 31 : 56} y={phone ? 144 : 144} text-anchor="end" class="tag">{H200_FIFO_BAR_MAX}</text>
      <text x={phone ? 31 : 56} y={phone ? 324 : 334} text-anchor="end" class="tag">0</text>
      {#each h200Bars as bar}
        {@const shown = bar.batch === H200_FIFO_BATCH_SMALL ? phase >= 1 : phase >= 2}
        <rect x={bar.x} y={shown ? bar.y : phone ? 320 : 330} width={phone ? 80 : 110} height={shown ? bar.height : 0} rx="7" fill={bar.batch === H200_FIFO_BATCH_LARGE ? 'var(--accent)' : 'var(--accent-soft)'} stroke="var(--accent)" stroke-width="2" />
        {#if shown}<text x={bar.x + (phone ? 40 : 55)} y={bar.y - 13} text-anchor="middle" class="mono strong">{bar.value.toFixed(3)}</text>{/if}
        <text x={bar.x + (phone ? 40 : 55)} y={(phone ? 320 : 330) + 30} text-anchor="middle" class="rowlabel">B{bar.batch} · {t('cap', '上限')} {bar.batch}</text>
      {/each}
      <rect x={phone ? 20 : 500} y={phone ? 392 : 105} width={phone ? 260 : 180} height={phone ? 128 : 225} rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 34 : 514} y={phone ? 417 : 132} class="rowlabel">{t('WHAT THIS PROVES', '这组数字能证明什么')}</text>
      <text x={phone ? 34 : 514} y={phone ? 443 : 163} class="tag">✓ {t('B8 won on this workload', 'B8 在这份负载上更快')}</text>
      <text x={phone ? 34 : 514} y={phone ? 467 : 193} class="tag">✓ {t('same controlled comparison', '同一组受控对照')}</text>
      <text x={phone ? 34 : 514} y={phone ? 491 : 233} class="tag">× {t('not every GPU or workload', '不是所有 GPU 和负载')}</text>
      <text x={phone ? 34 : 514} y={phone ? 515 : 263} class="tag">× {t('not the current cap of 16', '不是当前主线的上限 16')}</text>
      {#if !phone}
        <text x="514" y="303" class="tag">× {t('not a universal optimum', '不是普遍最优配置')}</text>
      {/if}
      <text x={W / 2} y={phone ? 552 : 382} text-anchor="middle" class="mono strong">{phase >= 3 ? `(${H200_FIFO_LARGE_REQUESTS_PER_S} − ${H200_FIFO_SMALL_REQUESTS_PER_S}) ÷ ${H200_FIFO_SMALL_REQUESTS_PER_S} = ${H200_FIFO_SPEEDUP_PERCENT}%` : t(phone ? 'quoted averages replayed' : 'the two quoted averages are replayed', '依次重现两个历史平均值')}</text>
      <text x={W / 2} y={phone ? 578 : 408} text-anchor="middle" class="tag">{phase >= 3 ? `${t('About', '约')} ${H200_FIFO_EXTRA_REQUESTS_PER_S.toFixed(2)} ${t('more completed requests each second', '条请求每秒多完成')}` : t('not a new request trace', '不是新的请求轨迹')}</text>
      <text x={W / 2} y={phone ? 604 : 434} text-anchor="middle" class="tag strong">{phone ? t('Old cap 8 · current cap 16 · implementation changed', '历史代码：上限 8 · 当前主线：上限 16，实现也已变化') : t('Historical code: cap 8 · current main: cap 16 and changed implementation', '历史代码：上限 8 · 当前主线：上限 16，实现也已变化')}</text>
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('Source: batch.md / PR #2271 · old code 89e60d0', '出处：batch.md / PR #2271 · 旧版 89e60d0') : t('Historical reference: batch.md and PR #2271; old code 89e60d0, not current main.', '历史出处：batch.md 与 PR #2271；旧代码 89e60d0，不是当前主线。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Next: full capacity triggers backpressure.', '下一步：容量满时，背压拒绝新工作，而不是藏起无限队列。') : t('Next: when capacity is full, backpressure rejects work instead of hiding an unbounded queue.', '下一步：容量满时，背压拒绝新工作，而不是藏起无限队列。')}</text>
      {:else if step === 6}
      <text x={phone ? 15 : 20} y="20" class="tag strong">backpressure = {t('a full boundary tells its caller', '容量满时，把压力明确传回调用方')}</text>
      <text x={phone ? 15 : 20} y="44" class="tag">{phone ? t(`Two examples · cap ${ADMISSION_TEACHING_LIMIT} · ${ADMISSION_ACTIVE_IDS.join(' + ')} active`, `两个独立例子 · 教学上限 = ${ADMISSION_TEACHING_LIMIT} · ${ADMISSION_ACTIVE_IDS.join(' + ')} 仍在处理`) : t(`Two independent examples · teaching cap = ${ADMISSION_TEACHING_LIMIT} · ${ADMISSION_ACTIVE_IDS.join(' + ')} still active`, `两个独立例子 · 教学上限 = ${ADMISSION_TEACHING_LIMIT} · ${ADMISSION_ACTIVE_IDS.join(' + ')} 仍在处理`)}</text>
      <text x={phone ? 15 : 20} y="66" class="tag">{t('Blue: active request · orange: rejected request C', '蓝色：处理中的请求 · 橙色：被拒绝的 C')}</text>
      {#each admissionPanels as panel}
        {@const attempted = panel.kind === 'router' ? phase >= 1 : phase >= 3}
        {@const responded = panel.kind === 'router' ? phase >= 2 : phase >= 4}
        <rect x={panel.x} y={panel.y} width={phone ? 270 : 325} height="290" rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={panel.x + 14} y={panel.y + 25} class="rowlabel">{panel.title}</text>
        <text x={panel.x + 14} y={panel.y + 49} class="tag">{panel.kind === 'router' ? 'global + per-service permits' : 'max_in_flight'} = {ADMISSION_TEACHING_LIMIT}</text>
        {#each ADMISSION_ACTIVE_IDS as id, i}
          <rect x={panel.x + 16 + i * (phone ? 121 : 148)} y={panel.y + 64} width={phone ? 110 : 134} height="40" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={panel.x + (phone ? 71 : 83) + i * (phone ? 121 : 148)} y={panel.y + 90} text-anchor="middle" class="mono strong">{id} · {t('active', '处理中')}</text>
        {/each}
        <text x={panel.x + 16} y={panel.y + 128} class="mono strong">{attempted ? `${ADMISSION_NEW_ID} → ${panel.kind === 'router' ? 'try_acquire_owned()' : 'submit_request()'}` : t('C · not submitted', 'C · 尚未提交')}</text>
        <path d="M{panel.x + 20} {panel.y + 142} H{panel.x + (phone ? 248 : 303)}" stroke="var(--gen)" stroke-width="2" marker-end="url(#batch-arrow-gen)" opacity={attempted ? 1 : 0.15} />
        <text x={panel.x + 16} y={panel.y + 166} class="tag">{attempted ? (panel.kind === 'router' ? t(`${ADMISSION_FREE_PERMITS} permits → AdmissionError::Overloaded`, `${ADMISSION_FREE_PERMITS} 个许可 → AdmissionError::Overloaded`) : `${ADMISSION_ACTIVE_COUNT} >= ${ADMISSION_TEACHING_LIMIT} → QueueFullError`) : t('waiting for C', '等待 C')}</text>
        <rect x={panel.x + 16} y={panel.y + 184} width={phone ? 238 : 293} height="50" rx="7" fill={responded ? 'var(--gen-soft)' : 'white'} stroke={responded ? 'var(--gen)' : 'var(--faint)'} stroke-width={responded ? 2 : 1} stroke-dasharray={responded ? '0' : '4 3'} />
        <text x={panel.x + (phone ? 135 : 162)} y={panel.y + 215} text-anchor="middle" class="mono strong">{responded ? `HTTP ${panel.kind === 'router' ? ADMISSION_ROUTER_STATUS : ADMISSION_COORDINATOR_STATUS} · ${panel.kind === 'router' ? t('not sent upstream', '不发给 worker') : t('no pipeline submit', '不交给 pipeline')}` : t('no error response yet', '尚未返回错误')}</text>
        <text x={panel.x + (phone ? 135 : 162)} y={panel.y + 264} text-anchor="middle" class="tag">{panel.kind === 'router' ? t('released on response end / error / cancel', '响应结束 / 错误 / 取消才还许可') : t('counts only admission-counting requests', '只数计入准入的请求')}</text>
      {/each}
      <text x={W / 2} y={phone ? 724 : 420} text-anchor="middle" class="mono strong">{ADMISSION_ACTIVE_COUNT} {t('active', '条处理中')} + {ADMISSION_NEW_COUNT} {t('new', '条新到')} &gt; {ADMISSION_TEACHING_LIMIT} {t('cap', '条上限')} → {ADMISSION_FREE_PERMITS} {t('free', '个空位')}</text>
      <text x={W / 2} y={phone ? 750 : 446} text-anchor="middle" class="tag strong">{phone ? t('Different boundaries: router 429 · coordinator 503', '429 与 503 来自不同边界，不能互换。') : t('429 and 503 come from different boundaries; do not interchange them.', '429 与 503 来自不同边界，不能互换。')}</text>
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('Cap 2 and A/B/C are teaching values, not defaults.', '上限 2 和 A、B、C 都是教学值，不是部署默认值。') : t('Caps two and requests A, B, C are teaching values, not deployment defaults.', '上限 2 和 A、B、C 都是教学值，不是部署默认值。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Next: responses apply backpressure frame by frame.', '下一步：已接收的响应怎样逐帧施加背压。') : t('Next: an accepted response applies backpressure one frame at a time.', '下一步：已接收的响应怎样逐帧施加背压。')}</text>
      {:else if step === 7}
      <text x={phone ? 15 : 20} y={phone ? 16 : 20} class="tag strong">{phone ? t('poll = ask for next frame · frame = response data', 'poll = 来取下一帧 · frame = 一段响应数据') : t('poll = ask for the next frame · HTTP body frame = one data chunk in a response', 'poll = 来取下一帧 · HTTP body frame = 响应里的一段数据')}</text>
      <text x={phone ? 15 : 20} y={phone ? 36 : 44} class="tag">Pending = {t(phone ? 'no data' : 'no frame ready yet', '还没数据')} · EOF = {t(phone ? 'end' : 'end of response', '响应结束')} · Q = {t('adapter queue', 'adapter 队列')}</text>
      {#if !phone}<text x="20" y="66" class="tag">{t('start: 1 delivered + 2 upstream', '起点：交付 1 帧，上游还有 2 帧')}</text>{/if}
      <rect x={phone ? 15 : 20} y={phone ? 53 : 76} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 31 : 36} y={phone ? 62 : 85} class="tag">{t('shipped', '实际代码')}</text>
      <rect x={phone ? 100 : 110} y={phone ? 53 : 76} width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 116 : 126} y={phone ? 62 : 85} class="tag">{t(phone ? 'hypothetical' : 'hypothetical comparison', '假设对照')}</text>
      {#each relayPanels as panel}
        {@const status = relayStatus(panel.kind, panel.state)}
        {@const history = relayHistory(panel.kind, panel.state)}
        {@const finalPhone = phone && phase === 10}
        {@const visible = !phone || finalPhone || (phase === 0 ? panel.kind === 'direct' : panel.active)}
        {@const panelY = phone ? (finalPhone ? 68 + (panel.kind === 'direct' ? 0 : 70) : 72) : 100}
        {#if visible}
        <g data-relay-panel={panel.kind} data-relay-active={panel.active} data-relay-action={panel.state.action}>
          <rect x={panel.x} y={panelY} width={phone ? 270 : 325} height={phone ? (finalPhone ? 60 : 100) : 190} rx="11" fill={panel.kind === 'direct' ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={panel.kind === 'direct' ? 'var(--accent)' : 'var(--gen)'} stroke-width="2" />
          <text x={panel.x + 13} y={panelY + (phone ? 16 : 24)} class="rowlabel">{finalPhone && panel.kind === 'direct' ? t('ADAPTER · forwards polls', 'ADAPTER · 转发 poll') : panel.title}</text>
          {#if finalPhone}
            <text x={panel.x + 13} y={panelY + 34} class="tag">polls = {panel.state.polls} · delivered = {panel.state.delivered} / {RELAY_TEACHING_FRAME_COUNT} · Q = {chunks(panel.state.queueFrames)}</text>
            <text x={panel.x + 13} y={panelY + 52} class="tag">{history}</text>
          {:else}
            <text x={panel.x + 13} y={panelY + (phone ? 31 : 47)} class="tag">{panel.subtitle}</text>
            <text x={panel.x + 13} y={panelY + (phone ? 47 : 79)} class="tag strong">{status}</text>
            <text x={panel.x + 13} y={panelY + (phone ? 62 : 108)} class="tag">{panel.kind === 'direct' ? t(`client polls = ${panel.state.polls} · upstream polls = ${panel.state.polls}`, `客户端 poll = ${panel.state.polls} · 上游 poll = ${panel.state.polls}`) : t(`background polls = ${panel.state.polls}`, `后台 poll = ${panel.state.polls}`)}</text>
            <text x={panel.x + 13} y={panelY + (phone ? 77 : 134)} class="tag">delivered = {panel.state.delivered} / {RELAY_TEACHING_FRAME_COUNT} · upstream = {RELAY_TEACHING_FRAME_COUNT - panel.state.delivered - panel.state.queueFrames.length} · Q = {chunks(panel.state.queueFrames)}</text>
            <text x={panel.x + 13} y={panelY + (phone ? 92 : 164)} class="tag">{history}</text>
          {/if}
        </g>
        {/if}
      {/each}
      {#if phase === 10}<text x={W / 2} y={phone ? 212 : 320} text-anchor="middle" class="mono strong">PAUSE · direct {RELAY_BACKPRESSURE_PHASES[0].direct.polls} polls / Q{RELAY_BACKPRESSURE_PHASES[0].direct.peakQueue} · pump {RELAY_PUMP_PAUSE_POLLS} polls / Q{RELAY_PUMP_PEAK_QUEUE}</text>{/if}
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('The pump is hypothetical; the shipped body adds no queue.', 'body pump 是假设；实际 DirectResponseBody 不加队列。') : t('The pump is hypothetical; shipped DirectResponseBody adds no application queue.', 'body pump 是假设；实际 DirectResponseBody 不加应用队列。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Next: how much of one card do weights and KV take?', '下一章：权重和 KV 各占一张卡的多少？') : t('Next chapter: how much of one card do weights and KV take?', '下一章：权重和 KV 各占一张卡的多少？')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>
