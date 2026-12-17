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
    BATCH_WAIT_FIRST_ID,
    BATCH_WAIT_FIRST_ARRIVAL_MS,
    BATCH_WAIT_LATE_ID,
    BATCH_WAIT_LATE_MS,
    BATCH_WAIT_DEFAULT_MS,
    BATCH_WAIT_ACTIVE_MS,
    BATCH_WAIT_WHEN_IDLE,
    BATCH_WAIT_DEADLINE_MS,
    BATCH_WAIT_ADDED_MS,
    BATCH_WAIT_EMPTY_SLOTS,
    AR_TEACHING_MAX_RUNNING,
    AR_ROUND_ONE_RUNNING_IDS,
    AR_ROUND_ONE_WAITING_IDS,
    AR_ROUND_TWO_RUNNING_IDS,
    AR_ROUND_ONE_WAITING_COUNT,
    AR_TOKEN_EXAMPLE,
    AR_START_EXISTING_TOKENS,
    AR_START_WITH_C_TOKENS,
    AR_AFTER_A_WITH_C_TOKENS,
    AR_AFTER_PREFILL_TOTAL_TOKENS,
    AR_SECOND_DECODE_TOTAL_TOKENS,
    REFERENCE_ENCODER_DEFAULT_MAX_BATCH,
    REFERENCE_ENCODER_DEFAULT_WAIT_MS,
    REFERENCE_ENCODER_TEACHING_MAX_BATCH,
    REFERENCE_ENCODER_READY_IDS,
    REFERENCE_ENCODER_LATE_ID,
    REFERENCE_ENCODER_RESULT_COUNT,
    REFERENCE_ENCODER_DEFAULT_CALL_COUNT,
    REFERENCE_ENCODER_TEACHING_CALL_COUNT,
    REFERENCE_ENCODER_EMPTY_SLOTS,
    AUDIO_BATCH_MAX_SIZE,
    AUDIO_BATCH_WAIT_MS,
    AUDIO_MAX_MEL_FRAMES,
    AUDIO_FULL_CHUNK_SECONDS,
    AUDIO_MEL_FRAME_MS,
    AUDIO_MEL_FRAMES_PER_SECOND,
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
    H200_FIFO_REFERENCE_VOICE_COUNT,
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
    ADMISSION_LATE_ID,
    ADMISSION_ACTIVE_COUNT,
    ADMISSION_NEW_COUNT,
    ADMISSION_FREE_PERMITS,
    ADMISSION_PENDING_INITIAL,
    ADMISSION_PENDING_AFTER_C,
    ADMISSION_PENDING_AFTER_D,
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
    caption: "Chapter 5 Step 7's retained transfer is not ready work. A separate ready Llama example lets A and B share one 16 GB weight read.",
    captionZh: '第 5 章第 7 步留下的传输不是就绪工作。另起就绪的 Llama 例子，A、B 共用一次 16 GB 权重读取。',
  }, {
    caption: 'The shipped zero-wait path starts A and B now. The five-ms comparison starts them five ms later; C misses both.',
    captionZh: '出厂的零等待路径立即收集 A、B。教学对照等到 5 ms，C 在 6 ms 才到，仍没赶上。',
  }, {
    caption: 'A and B each add one token; A finishes. C passes both budget checks, then B and C add one token.',
    captionZh: 'A、B 各加一个 token，A 结束。C 通过两项检查，随后 B、C 各加一个 token。',
  }, {
    caption: `Shipped cap ${REFERENCE_ENCODER_DEFAULT_MAX_BATCH} makes ${REFERENCE_ENCODER_DEFAULT_CALL_COUNT} calls; teaching cap ${REFERENCE_ENCODER_TEACHING_MAX_BATCH} makes one. Both return three results, and D arrives too late for either path.`,
    captionZh: `出厂上限 ${REFERENCE_ENCODER_DEFAULT_MAX_BATCH} 调 ${REFERENCE_ENCODER_DEFAULT_CALL_COUNT} 次，教学上限 ${REFERENCE_ENCODER_TEACHING_MAX_BATCH} 调一次。三条结果都返回；D 两条路都没赶上。`,
  }, {
    caption: 'A and B use 21,000 frames. C crosses the 24,000-frame budget, so it waits despite free slots.',
    captionZh: 'A、B 已占 21000 帧，C 会超过 24000 帧预算。条数没满，C 也等下一批。',
  }, {
    caption: 'Each round stores chunks before selection. Neither runs, then both share one step, then A runs alone.',
    captionZh: '每轮先把 chunk 存进各自状态。第一轮不运行，第二轮共享一次计算，第三轮单跑 A。',
  }, {
    caption: 'B8 throughput is 38% higher in this H200 test, not everywhere.',
    captionZh: '这组 H200 实验里，B8 吞吐高约 38%。它只说明当时条件，不保证别处更快。',
  }, {
    caption: 'C and D get errors instead of waiting. Router returns 429; the coordinator returns 503.',
    captionZh: 'C、D 收到错误，不排队。Router 返回 429；coordinator 返回 503。',
  }, {
    caption: 'When this client pauses, direct polling stops and the adapter queue stays empty. A hypothetical pump keeps reading, so its queue grows.',
    captionZh: '客户端不取，直接 poll 就停，adapter 队列仍空。假设的 body pump 继续取，队列会增长。',
  }, {
    caption: 'Sharing cuts repeated work; empty slots, budgets and slow readers still wait. How much memory do admitted requests need?',
    captionZh: '共享减少重复工作；空位、预算和慢读者仍会带来等待。已准入请求需要多少显存？',
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  const scene = $derived(step === 0 ? -1 : step === steps.length - 1 ? 8 : step - 1);
  const PHASE_COUNTS = [11, 5, 4, 14, 3, 11, 4, 16, RELAY_BACKPRESSURE_PHASES.length, 9];
  const NO_LOOP_BADGE_STEPS = new Set([7, 10]);
  let phase = $state(0);
  let reducedMotion = $state(false);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    phase = 0;
    const count = PHASE_COUNTS[s];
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
  let phone = $state(false), viewportWidth = $state(1440);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => { phone = query.matches; viewportWidth = window.innerWidth; };
    update();
    query.addEventListener('change', update);
    window.addEventListener('resize', update);
    return () => { query.removeEventListener('change', update); window.removeEventListener('resize', update); };
  });
  const W = $derived(phone ? 300 : 720), H = $derived(phone ? (scene === -1 ? 364 : scene === 8 ? 360 : scene === 3 ? 308 : scene === 4 ? 320 : scene === 1 ? 304 : scene === 2 ? 250 : scene === 6 ? 250 : scene === 7 ? 260 : scene === 5 ? ($lang === 'zh' ? (viewportWidth >= 430 ? 325 : 350) : (viewportWidth <= 360 ? 310 : 325)) : scene === 0 ? 310 : 680) : scene === -1 ? 480 : scene === 8 ? 420 : scene === 7 ? 400 : scene === 2 ? 460 : scene >= 3 ? 500 : scene > 0 ? 450 : 410);
  const panels = $derived([
    { x: phone ? 15 : 20, y: phone ? 82 : 86, wait: BATCH_WAIT_DEFAULT_MS },
    { x: phone ? 15 : 375, y: phone ? 82 : 86, wait: BATCH_WAIT_ACTIVE_MS },
  ]);
  const arPanels = $derived([
    { x: phone ? 15 : 20, y: phone ? 76 : 86, title: t('ROUND 1 DECODE · A and B unfinished', '第 1 轮 decode · A、B 未完成'), running: AR_ROUND_ONE_RUNNING_IDS, waiting: AR_ROUND_ONE_WAITING_IDS },
    { x: phone ? 15 : 375, y: phone ? 76 : 86, title: t('ROUND 2 DECODE · B and C advance', '第 2 轮 decode · B、C 前进'), running: AR_ROUND_TWO_RUNNING_IDS, waiting: [] },
  ]);
  const arTokenText = (id: string, round: number) => {
    const value = AR_TOKEN_EXAMPLE;
    if (round === 0 && id === 'A') return phase >= 1 ? `${value.start.A} → ${value.roundOne.A} tokens` : `${value.start.A} tokens`;
    if (round === 0) return phase >= 1 ? `${value.start.B} → ${value.roundOne.B} tokens` : `${value.start.B} tokens`;
    if (id === 'C') return phase >= 3 ? `${value.prefill.C} → ${value.roundTwo.C} tokens` : `${value.start.C} → ${value.prefill.C} tokens`;
    return phase >= 3 ? `${value.roundOne.B} → ${value.roundTwo.B} tokens` : `${value.roundOne.B} tokens`;
  };
  const arAdmissionLine = $derived(phase === 0
    ? (phone ? t(`0 rows · ${AR_START_EXISTING_TOKENS} + ${AR_TOKEN_EXAMPLE.start.C} = ${AR_START_WITH_C_TOKENS} > ${AR_TOKEN_EXAMPLE.budget} tokens`, `0 空行 · ${AR_START_EXISTING_TOKENS} + ${AR_TOKEN_EXAMPLE.start.C} = ${AR_START_WITH_C_TOKENS} > ${AR_TOKEN_EXAMPLE.budget} token`) : t(`C waits: 0 free rows; ${AR_START_EXISTING_TOKENS} existing + ${AR_TOKEN_EXAMPLE.start.C} incoming = ${AR_START_WITH_C_TOKENS} > ${AR_TOKEN_EXAMPLE.budget} token budget`, `C 等待：0 空行；已有 ${AR_START_EXISTING_TOKENS} + 新来 ${AR_TOKEN_EXAMPLE.start.C} = ${AR_START_WITH_C_TOKENS} > ${AR_TOKEN_EXAMPLE.budget} token 预算`))
    : phase === 1
      ? (phone ? t(`1 row free · ${AR_TOKEN_EXAMPLE.roundOne.B} + ${AR_TOKEN_EXAMPLE.start.C} = ${AR_AFTER_A_WITH_C_TOKENS} ≤ ${AR_TOKEN_EXAMPLE.budget}`, `1 空行 · ${AR_TOKEN_EXAMPLE.roundOne.B} + ${AR_TOKEN_EXAMPLE.start.C} = ${AR_AFTER_A_WITH_C_TOKENS} ≤ ${AR_TOKEN_EXAMPLE.budget}`) : t(`C can start: 1 free row; ${AR_TOKEN_EXAMPLE.roundOne.B} existing + ${AR_TOKEN_EXAMPLE.start.C} incoming = ${AR_AFTER_A_WITH_C_TOKENS} ≤ ${AR_TOKEN_EXAMPLE.budget} token budget`, `C 可开始：1 空行；已有 ${AR_TOKEN_EXAMPLE.roundOne.B} + 新来 ${AR_TOKEN_EXAMPLE.start.C} = ${AR_AFTER_A_WITH_C_TOKENS} ≤ ${AR_TOKEN_EXAMPLE.budget} token 预算`))
      : phase === 2
        ? (phone ? t(`first pass · ${AR_TOKEN_EXAMPLE.prefill.B} + ${AR_TOKEN_EXAMPLE.prefill.C} = ${AR_AFTER_PREFILL_TOTAL_TOKENS} ≤ ${AR_TOKEN_EXAMPLE.budget}`, `首次计算 · ${AR_TOKEN_EXAMPLE.prefill.B} + ${AR_TOKEN_EXAMPLE.prefill.C} = ${AR_AFTER_PREFILL_TOTAL_TOKENS} ≤ ${AR_TOKEN_EXAMPLE.budget}`) : t(`C's first pass: B ${AR_TOKEN_EXAMPLE.prefill.B} + C ${AR_TOKEN_EXAMPLE.prefill.C} = ${AR_AFTER_PREFILL_TOTAL_TOKENS} ≤ ${AR_TOKEN_EXAMPLE.budget} token budget`, `C 首次计算：B ${AR_TOKEN_EXAMPLE.prefill.B} + C ${AR_TOKEN_EXAMPLE.prefill.C} = ${AR_AFTER_PREFILL_TOTAL_TOKENS} ≤ ${AR_TOKEN_EXAMPLE.budget} token 预算`))
        : (phone ? t('Teaching ≤ · real admission < · KV/future/overhead', '教学 ≤ · 实际准入 < · KV／未来／开销') : t(`${AR_START_EXISTING_TOKENS} + ${AR_TOKEN_EXAMPLE.start.C} = ${AR_START_WITH_C_TOKENS} > ${AR_TOKEN_EXAMPLE.budget} → ${AR_TOKEN_EXAMPLE.roundOne.B} + ${AR_TOKEN_EXAMPLE.start.C} = ${AR_AFTER_A_WITH_C_TOKENS} ≤ ${AR_TOKEN_EXAMPLE.budget} → ${AR_TOKEN_EXAMPLE.roundTwo.B} + ${AR_TOKEN_EXAMPLE.roundTwo.C} = ${AR_SECOND_DECODE_TOTAL_TOKENS} ≤ ${AR_TOKEN_EXAMPLE.budget} token budget`, `${AR_START_EXISTING_TOKENS} + ${AR_TOKEN_EXAMPLE.start.C} = ${AR_START_WITH_C_TOKENS} > ${AR_TOKEN_EXAMPLE.budget} → ${AR_TOKEN_EXAMPLE.roundOne.B} + ${AR_TOKEN_EXAMPLE.start.C} = ${AR_AFTER_A_WITH_C_TOKENS} ≤ ${AR_TOKEN_EXAMPLE.budget} → ${AR_TOKEN_EXAMPLE.roundTwo.B} + ${AR_TOKEN_EXAMPLE.roundTwo.C} = ${AR_SECOND_DECODE_TOTAL_TOKENS} ≤ ${AR_TOKEN_EXAMPLE.budget} token 预算`)));
  const arRowLine = $derived(phase === 0
    ? t('A row 0 · B row 1 · C waits', 'A 在 row 0 · B 在 row 1 · C 等待')
    : phase === 1
      ? t('A finishes → row 0 frees · B keeps row 1', 'A 结束 → row 0 空出 · B 留在 row 1')
      : t('C takes row 0 · B keeps row 1', 'C 补进 row 0 · B 留在 row 1'));
  const encoderPanels = $derived([
    { x: phone ? 15 : 20, y: 92, kind: 'default', title: t(`SHIPPED · cap ${REFERENCE_ENCODER_DEFAULT_MAX_BATCH} · encode_one`, `出厂 · 上限 ${REFERENCE_ENCODER_DEFAULT_MAX_BATCH} · encode_one`) },
    { x: phone ? 15 : 375, y: 92, kind: 'teaching', title: t(`TEACHING · cap ${REFERENCE_ENCODER_TEACHING_MAX_BATCH} + hook`, `教学 · 上限 ${REFERENCE_ENCODER_TEACHING_MAX_BATCH} + hook`) },
  ]);
  const encoderCallLabel = (kind: string, id: string, index: number) => kind === 'default'
    ? `${index + 1} · encode_one(${id})`
    : index === 0 ? `1 · encode_batch([${REFERENCE_ENCODER_READY_IDS.join(', ')}])` : t('↳ same call', '↳ 同一次调用');
  const costPanels = $derived([
    { x: phone ? 15 : 20, y: phone ? 112 : 154, accepted: true, title: t('THIS BATCH · A + B fit', '这一批 · A + B 装得下') },
    { x: phone ? 15 : 375, y: phone ? 112 : 154, accepted: false, title: t('TRY ADDING C · over budget', '试着加入 C · 超出预算') },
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
    { x: phone ? 15 : 20, y: phone ? 72 : 92, kind: 'router', title: t('ROUTER · GLOBAL + SERVICE PERMITS', 'ROUTER · 全局 + 服务类别许可') },
    { x: phone ? 15 : 375, y: phone ? 72 : 92, kind: 'coordinator', title: t('COORDINATOR · PIPELINE SLOTS', 'COORDINATOR · PIPELINE 槽位') },
  ]);
  const admissionChain = (kind: string, panelX: number) => {
    const parts = kind === 'router'
      ? [{ label: t('client', '客户端'), width: 48 }, { label: 'Router', width: 56 }, { label: 'worker', width: 64 }]
      : [{ label: t('client', '客户端'), width: 40 }, { label: 'Router', width: 46 }, { label: 'coordinator', width: 70 }, { label: 'pipeline', width: 52 }];
    const gap = ((phone ? 238 : 293) - parts.reduce((sum, part) => sum + part.width, 0)) / (parts.length - 1);
    let x = panelX + 16;
    const nodes = parts.map((part) => {
      const node = { ...part, x };
      x += part.width + gap;
      return node;
    });
    const boundary = nodes[kind === 'router' ? 1 : 2];
    return { nodes, clientX: nodes[0].x + nodes[0].width / 2, boundaryX: boundary.x + boundary.width + gap / 2 };
  };
  type RelayState = (typeof RELAY_BACKPRESSURE_PHASES)[number]['direct' | 'pump'];
  const relayStatus = (kind: 'direct' | 'pump', state: RelayState): string => {
    switch (state.action) {
      case 'pause': return kind === 'direct' ? t('CLIENT PAUSED · no poll', '客户端暂停 · 不 poll') : t('CLIENT PAUSED · no pump poll yet', '客户端暂停 · body pump 尚未 poll');
      case 'pending': return kind === 'direct' ? t(`RESUME · poll ${state.polls} → not ready yet`, `恢复 · 第 ${state.polls} 次 poll → 还没数据`) : t(`pump poll ${state.polls} → not ready yet`, `body pump 第 ${state.polls} 次 poll → 还没数据`);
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
      case 'pending': return t('not ready', '还没数据');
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
  const recapCards = $derived([
    { title: t('SHARE READY WORK', '共享现成工作'), step: 'Steps 4 + 6' },
    { title: t('EMPTY SLOTS CAN STILL WAIT', '有空位也可能等待'), step: 'Step 2' },
    { title: t('EVERY LIMIT CAN DEFER', '每种上限都能暂缓'), step: 'Steps 5 + 8' },
    { title: t('SLOW READERS STOP DIRECT POLLS', '慢读者让直接 poll 停止'), step: 'Step 9' },
  ]);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 221 : 640} y={phone ? (scene === 8 || scene === 5 ? 8 : scene === 2 || scene === 3 || scene === 4 || scene === 6 ? 20 : 76) : (scene === 4 ? 50 : 20)} />
      <defs>
        <marker id="batch-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L8,4 L0,8 Z" fill="var(--accent)" />
        </marker>
        <marker id="batch-arrow-gen" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L8,4 L0,8 Z" fill="var(--gen)" />
        </marker>
      </defs>
      {#if scene === -1}
      <text x={phone ? 15 : 20} y="20" class="tag strong">{phone ? t('Learning SGLang Ch. 5 Step 2 · ready A + B share weights', 'Learning SGLang 第 5 章第 2 步 · 就绪 A+B 共用权重读取') : t('Learning SGLang Ch. 5 Step 2 · two ready requests share one weight read', 'Learning SGLang 第 5 章第 2 步 · 两条就绪请求共用一次权重读取')}</text>
      <text x={phone ? 15 : 20} y="42" class="tag">{phone ? t('Omni Ch. 5 Step 7 · retained transfer ≠ ready', 'Omni 第 5 章第 7 步 · 留下的传输 ≠ 就绪') : t('Omni Ch. 5 Step 7 · retained transfer = KV wait, not ready work · below = separate Llama example', 'Omni 第 5 章第 7 步 · 留下的传输在等 KV，不是就绪工作 · 下图另起 Llama 例子')}</text>
      {#if phone}
        <rect x="15" y="56" width="130" height="104" rx="9" fill="var(--bg)" stroke="var(--line)" />
        <rect x="155" y="56" width="130" height="104" rx="9" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 2 ? 2 : 1} />
        <text x="23" y="73" class="tag strong">{t('SEPARATE', '分开读')}</text>
        <text x="163" y="73" class="tag strong">{t('SHARED', '共用')}</text>
        <rect x="25" y="84" width="90" height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="30" y="97" class="tag">A · 16 GB</text>
        {#if phase >= 1}
          <rect x="25" y="112" width="90" height="18" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="30" y="125" class="tag">B · 16 GB</text>
        {/if}
        <rect x="165" y="96" width="90" height="22" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width={phase >= 2 ? 2 : 1} />
        <text x="170" y="111" class="tag">{phase >= 1 ? 'A + B' : 'A'} · 16 GB</text>
        <text x="23" y="148" class="mono strong">2 × 16 = 32 GB</text>
        <text x="163" y="148" class="mono strong">1 × 16 = 16 GB</text>
        <text x="150" y="178" text-anchor="middle" class="mono strong">{phase >= 2 ? t('same 4.8 ms step', '每步仍是 4.8 ms') : t('B has not arrived', 'B 尚未到达')}</text>
        <text x="15" y="190" class="tag strong">{t('ONE SPEECH REQUEST · IMPLEMENTATION MAP', '一条语音请求 · 实现地图')}</text>
        {#if phase >= 3}
          <text x="15" y="206" class="tag">Step 8 · Router/coordinator · {t('teaching cap 2', '教学上限 2')}</text>
          <text x="15" y="218" class="tag">↳ no-fail-fast = {t('made-up queue', '假想的队列')}</text>
        {/if}
        {#if phase >= 4}
          <text x="15" y="230" class="tag">Step 5 · audio_encoder · SimpleScheduler {t('collects', '收集')}</text>
        {/if}
        {#if phase >= 5}
          <text x="15" y="242" class="tag">Step 3 · thinker + talker_ar · OmniScheduler {t('keeps rows', '保留行')}</text>
        {/if}
        {#if phase >= 6}
          <text x="15" y="254" class="tag">Step 4 · {t('optional ReferenceEncodeService', '可选 ReferenceEncodeService')} · {t('teaching cap 4', '教学上限 4')}</text>
          <text x="15" y="266" class="tag">↳ {t('reference voice → talker', '参考声音 → talker')}</text>
        {/if}
        {#if phase >= 7}
          <text x="15" y="278" class="tag">Step 6 · Code2Wav: whole / stream · {t('constructed rule', '构造规则')}</text>
        {/if}
        {#if phase >= 8}
          <text x="15" y="290" class="tag">Step 7 · FIFO = first in, first out</text>
          <text x="15" y="302" class="tag">↳ B1 = 1/call · B8 ≤ 8/call · B = batch cap, not request B</text>
        {/if}
        {#if phase >= 9}
          <text x="15" y="314" class="tag">Step 9 · DirectResponseBody {t('forwards polls', '转发 poll')} · pump = {t('made-up', '假想')}</text>
        {/if}
        {#if phase >= 10}
          <text x="15" y="326" class="tag">Step 2 · SimpleScheduler {t('collects work', '收集工作')} · 5 ms = {t('teaching', '教学')}</text>
        {/if}
      {:else}
        <rect x="20" y="62" width="325" height="128" rx="11" fill="var(--bg)" stroke="var(--line)" />
        <rect x="375" y="62" width="325" height="128" rx="11" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 2 ? 2 : 1} />
        <text x="34" y="84" class="rowlabel">{t('SEPARATE · TWO READS', '分开 · 两次读取')}</text>
        <text x="389" y="84" class="rowlabel">{t('SHARED · ONE READ', '共用 · 一次读取')}</text>
        <rect x="36" y="96" width="180" height="24" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="46" y="113" class="tag">A · 16 GB</text>
        {#if phase >= 1}
          <rect x="36" y="130" width="180" height="24" rx="5" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="46" y="147" class="tag">B · 16 GB</text>
        {/if}
        <text x="330" y="176" text-anchor="end" class="mono strong">2 × 16 = 32 GB</text>
        <rect x="391" y="108" width="180" height="30" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width={phase >= 2 ? 2 : 1} />
        <text x="401" y="128" class="tag">{phase >= 1 ? 'A + B' : 'A'} · 16 GB</text>
        <text x="685" y="176" text-anchor="end" class="mono strong">1 × 16 = 16 GB</text>
        <text x={W / 2} y="208" text-anchor="middle" class="mono strong">{phase >= 2 ? t('two tokens share one 4.8 ms step', '两个 token 共享一个 4.8 ms 的步') : t('B has not arrived yet', 'B 尚未到达')}</text>
        <text x="20" y="232" class="tag strong">{t('ONE SPEECH REQUEST · REAL IMPLEMENTATION NAMES', '一条语音请求 · 真实实现名称')}</text>
        {#if phase >= 3}
          <text x="20" y="252" class="tag">Step 8 · {t('client → Router + coordinator admission → pipeline', '客户端 → Router + coordinator 准入 → pipeline')}</text>
          <text x="375" y="428" class="tag">Step 8 · cap 2 = {t('teaching', '教学')} · no-fail-fast = {t('made-up queue', '假想队列')}</text>
        {/if}
        {#each [
          { x: 20, w: 108, name: 'preprocessing', step: t('input', '输入'), at: 3 },
          { x: 148, w: 120, name: 'audio_encoder', step: 'Step 5 · SimpleScheduler', at: 4 },
          { x: 288, w: 140, name: 'thinker + talker_ar', step: 'Step 3 · OmniScheduler', at: 5 },
          { x: 448, w: 110, name: 'code2wav', step: 'Step 6 · whole / stream', at: 7 },
          { x: 578, w: 122, name: 'DirectResponseBody', step: 'Step 9', at: 9 },
        ] as node, i}
          {#if phase >= node.at}
            {#if i > 0}<path d="M{node.x - 20} 281 H{node.x - 4}" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#batch-arrow)" />{/if}
            <rect x={node.x} y="264" width={node.w} height="36" rx="6" fill="var(--bg)" stroke="var(--accent)" />
            <text x={node.x + node.w / 2} y="286" text-anchor="middle" class="tag strong">{node.name}</text>
            <text x={node.x + node.w / 2} y="316" text-anchor="middle" class="tag">{node.step}</text>
          {/if}
        {/each}
        {#if phase >= 4}
          <text x="20" y="408" class="tag">SimpleScheduler = {t('collects ready work', '收集现成工作')}</text>
        {/if}
        {#if phase >= 5}
          <text x="20" y="448" class="tag">OmniScheduler = {t('keeps running + waiting rows', '保留 running + waiting 行')}</text>
        {/if}
        {#if phase >= 6}
          <rect x="20" y="334" width="325" height="54" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="32" y="354" class="tag strong">Step 4 · {t('optional ReferenceEncodeService', '可选 ReferenceEncodeService')}</text>
          <text x="32" y="375" class="tag">{t('reference voice → talker · teaching cap 4', '参考声音 → talker · 教学上限 4')}</text>
        {/if}
        {#if phase >= 7}
          <text x="20" y="428" class="tag">Step 6 · {t('constructed selector', '构造选择器')}</text>
        {/if}
        {#if phase >= 8}
          <rect x="375" y="334" width="325" height="54" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="387" y="354" class="tag strong">Step 7 · H200 · FIFO = first in, first out</text>
          <text x="387" y="375" class="tag">B1 = 1 request/call · B8 ≤ 8/call · B = cap, not request B</text>
        {/if}
        {#if phase >= 9}
          <text x="375" y="448" class="tag">DirectResponseBody = {t('forwards client polls', '转发客户端 poll')} · pump = {t('hypothetical', '假设')}</text>
        {/if}
        {#if phase >= 10}
          <text x="375" y="408" class="tag strong">Step 2 · 5 ms = {t('teaching counterfactual', '教学反事实')}</text>
        {/if}
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('KV leases excluded · borrowed example · no Omni timing', 'KV 租约不计入 · 借用例子 · 非 Omni 实测') : t('KV leases are excluded; 16 GB and 4.8 ms come from Learning SGLang Ch. 5 Step 2, not an Omni measurement.', 'KV 租约不计入；16 GB 和 4.8 ms 来自 Learning SGLang 第 5 章第 2 步，不是 Omni 实测。')}</text>
      {:else if scene === 0}
      <text x={phone ? 15 : 20} y="20" class="tag strong">SimpleScheduler.collect_batch · {t('shipped path plays first', '先演出厂路径')}</text>
      <text x={phone ? 15 : 20} y="44" class="tag">{phone ? t(`${BATCH_WAIT_FIRST_ID} first @ ${BATCH_WAIT_FIRST_ARRIVAL_MS} ms · B ready · ${BATCH_WAIT_LATE_ID} @ ${BATCH_WAIT_LATE_MS} ms · cap ${BATCH_WAIT_MAX_SIZE}`, `${BATCH_WAIT_FIRST_ID} ${BATCH_WAIT_FIRST_ARRIVAL_MS} ms 首到 · B 就绪 · ${BATCH_WAIT_LATE_ID} ${BATCH_WAIT_LATE_MS} ms 到 · 上限 ${BATCH_WAIT_MAX_SIZE}`) : t(`max_batch_size = ${BATCH_WAIT_MAX_SIZE} · ${BATCH_WAIT_FIRST_ID} arrives first at ${BATCH_WAIT_FIRST_ARRIVAL_MS} ms · B also ready · ${BATCH_WAIT_LATE_ID} @ ${BATCH_WAIT_LATE_MS} ms`, `max_batch_size = ${BATCH_WAIT_MAX_SIZE} · ${BATCH_WAIT_FIRST_ID} 在 ${BATCH_WAIT_FIRST_ARRIVAL_MS} ms 首到 · B 也已就绪 · ${BATCH_WAIT_LATE_ID} 在 ${BATCH_WAIT_LATE_MS} ms 到`)}</text>
      <text x={phone ? 15 : 20} y="66" class="tag">{t('Blue: queued work · orange: extra collection wait', '蓝色：已排队的工作 · 橙色：额外的凑批等待')}</text>

      {#each panels as panel}
        {@const delayed = panel.wait > 0}
        {@const started = delayed ? phase >= 3 : phase >= 1}
        {@const cursorMs = delayed && phase >= 2 ? BATCH_WAIT_ACTIVE_MS : 0}
        {#if phone && phase === 4}
          {@const compactY = delayed ? 186 : 82}
          <g data-batch-panel={delayed ? 'teaching' : 'shipped'}>
            <rect x="15" y={compactY} width="270" height="78" rx="12" fill="var(--bg)" stroke={delayed ? 'var(--gen)' : 'var(--accent)'} stroke-width={delayed ? 1 : 2} />
            <text x="29" y={compactY + 15} class="rowlabel">{delayed ? t('TEACHING', '教学对照') : t('SHIPPED', '出厂')} · max_batch_wait_ms = {panel.wait}</text>
            <text x="29" y={compactY + 32} class="tag">{delayed ? `batch_wait_when_idle = ${BATCH_WAIT_WHEN_IDLE}` : `${BATCH_WAIT_READY_IDS.length} ${t('ready', '份现成工作')} + ${BATCH_WAIT_EMPTY_SLOTS} ${t('empty slots', '个空位')}`}</text>
            <text data-batch-result x="29" y={compactY + 49} class="tag strong">{delayed ? `${BATCH_WAIT_FIRST_ARRIVAL_MS} + ${BATCH_WAIT_ACTIVE_MS} = ${BATCH_WAIT_DEADLINE_MS} ms · ${t('compute starts', '开始计算')}` : `A + B · ${t('compute starts at', '开始计算')} ${panel.wait} ms`}</text>
            <text x="29" y={compactY + 66} class="tag strong">{BATCH_WAIT_LATE_ID}</text>
            <text x="47" y={compactY + 66} class="tag">@ {BATCH_WAIT_LATE_MS} ms · {t('misses this collection', '错过这次收集')}</text>
          </g>
        {:else if !phone || (delayed ? phase >= 2 : phase < 2)}
        <g data-batch-panel={delayed ? 'teaching' : 'shipped'}>
        <rect x={panel.x} y={panel.y} width={phone ? 270 : 325} height={phone ? 182 : 222} rx="12" fill="var(--bg)" stroke={delayed ? 'var(--gen)' : 'var(--accent)'} stroke-width={delayed ? 1 : 2} />
        <text x={panel.x + 14} y={panel.y + 25} class="rowlabel">{delayed ? t('TEACHING', '教学对照') : t('SHIPPED', '出厂')} · max_batch_wait_ms = {panel.wait}</text>
        <text x={panel.x + 14} y={panel.y + 48} class="tag">{delayed ? `batch_wait_when_idle = ${BATCH_WAIT_WHEN_IDLE}` : t('ready work → collect immediately', '现成工作 → 立即收集')}</text>
        {#each Array(BATCH_WAIT_MAX_SIZE) as _, i}
          <rect x={panel.x + 16 + i * (phone ? 58 : 68)} y={panel.y + (phone ? 57 : 61)} width={phone ? 48 : 56} height={phone ? 32 : 36} rx="6" fill={i < BATCH_WAIT_READY_IDS.length ? 'var(--accent-soft)' : 'white'} stroke={i < BATCH_WAIT_READY_IDS.length ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={i < BATCH_WAIT_READY_IDS.length ? '0' : '4 3'} opacity={started || delayed ? 1 : 0.55} />
          <text x={panel.x + (phone ? 40 : 44) + i * (phone ? 58 : 68)} y={panel.y + (phone ? 79 : 84)} text-anchor="middle" class="mono strong" opacity={started || delayed ? 1 : 0.55}>{BATCH_WAIT_READY_IDS[i] ?? '·'}</text>
        {/each}
        <text x={panel.x + 14} y={panel.y + (phone ? 102 : 120)} class="tag">{BATCH_WAIT_READY_IDS.length} {t('ready', '份现成工作')} + {BATCH_WAIT_EMPTY_SLOTS} {t('empty slots', '个空位')}</text>
        <rect x={panel.x + 16} y={panel.y + (phone ? 112 : 133)} width={phone ? 238 : 293} height={phone ? 28 : 32} rx="6" fill={started || delayed ? (delayed && !started ? 'var(--gen-soft)' : 'var(--accent-soft)') : 'white'} stroke={started || !delayed ? 'var(--accent)' : 'var(--gen)'} stroke-dasharray={started || delayed ? '0' : '4 3'} />
        <text x={panel.x + (phone ? 135 : 162)} y={panel.y + (phone ? 133 : 154)} text-anchor="middle" class="tag strong">{started ? (delayed ? t('deadline: take A + B at 5 ms', '到 5 ms：拿走 A + B') : t('take A + B now · no empty-slot wait', '现在拿走 A + B · 不为空位等待')) : (delayed ? t(`waiting for more work: ${cursorMs} / 5 ms`, `继续等更多工作：${cursorMs} / 5 ms`) : t('A + B ready · collection not run', 'A + B 已就绪 · 尚未收集'))}</text>
        <path d="M{panel.x + 18} {panel.y + (phone ? 150 : 187)} H{panel.x + (phone ? 250 : 305)}" stroke="var(--line)" stroke-width="2" />
        {#if phase >= 4}
          <path d="M{panel.x + 18 + (BATCH_WAIT_LATE_MS / 10) * (phone ? 232 : 287)} {panel.y + (phone ? 139 : 176)} V{panel.y + (phone ? 160 : 197)}" stroke="var(--gen)" stroke-width="2" />
          <text x={panel.x + 18 + (BATCH_WAIT_LATE_MS / 10) * (phone ? 232 : 287)} y={panel.y + (phone ? 139 : 176)} text-anchor="middle" class="tag">{BATCH_WAIT_LATE_ID}</text>
        {/if}
        <text x={panel.x + 18} y={panel.y + (phone ? 170 : 207)} class="tag">0 ms</text>
        <text x={panel.x + (phone ? 250 : 305)} y={panel.y + (phone ? 170 : 207)} text-anchor="end" class="tag">10 ms</text>
        <circle data-batch-cursor cx={panel.x + 18 + (cursorMs / 10) * (phone ? 232 : 287)} cy={panel.y + (phone ? 150 : 187)} r="6" fill={started ? 'var(--accent)' : delayed ? 'var(--gen)' : 'var(--faint)'} />
        <text data-batch-result x={panel.x + (phone ? 135 : 162)} y={panel.y + (phone ? 174 : 219)} text-anchor="middle" class="tag strong">{started ? (delayed ? `${BATCH_WAIT_FIRST_ARRIVAL_MS} + ${BATCH_WAIT_ACTIVE_MS} = ${BATCH_WAIT_DEADLINE_MS} ms · ${t('compute starts', '开始计算')}` : `${t('compute starts at', '开始计算')} ${panel.wait} ms`) : t('compute not started', '尚未开始计算')}</text>
        </g>
        {/if}
      {/each}

      {#if !phone || phase === 4}
        <text x={W / 2} y={phone ? 174 : 340} text-anchor="middle" class="mono strong">{BATCH_WAIT_ACTIVE_MS} ms − 0 ms = {BATCH_WAIT_ADDED_MS} ms {t('later for A and B', 'A、B 更晚开始')}</text>
      {/if}
      {#if !phone}
        <text x={W / 2} y="362" text-anchor="middle" class="tag">{phase >= 4 ? t('C arrives at 6 ms, so it misses both collections; compute time is omitted.', 'C 在 6 ms 才到，两次收集都没赶上；图中不画计算耗时。') : t('C has not arrived yet', 'C 尚未到达')}</text>
      {/if}
      {#if phone}
        <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{t('Next: AR = autoregressive · each round gives', '下一步：AR = 自回归 · 每轮给')}</text>
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('+1 token to every unfinished request.', '每个未完成请求各生成 1 个 token。')}</text>
      {:else}
        <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{t('The five-ms budget is a teaching counterfactual, not a recommended setting.', '5 ms 只是教学对照，不是推荐配置。')}</text>
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Next: AR (autoregressive) gives each unfinished request its next token, round by round.', '下一步：AR（自回归）每轮给每个未完成请求生成下一个 token。')}</text>
      {/if}
      {:else if scene === 1}
      <text x={phone ? 15 : 20} y="20" class="tag strong">{phone ? t('1 running row = 1 unfinished request’s place', '1 个 running row = 1 个未完成请求的位置') : t('one running row = one unfinished request’s place across rounds', '一个 running row = 一个未完成请求跨轮保留的位置')}</text>
      <text x={phone ? 15 : 20} y="44" class="tag">{phone ? t(`teaching: decode +1/row · ${AR_TEACHING_MAX_RUNNING} rows · ${AR_TOKEN_EXAMPLE.budget} tokens`, `教学：decode 每行 +1 · ${AR_TEACHING_MAX_RUNNING} 行 · ${AR_TOKEN_EXAMPLE.budget} token`) : t(`decode round = +1 token per row · max_running_requests = ${AR_TEACHING_MAX_RUNNING} · token budget = ${AR_TOKEN_EXAMPLE.budget}`, `一轮 decode = 每行 +1 token · max_running_requests = ${AR_TEACHING_MAX_RUNNING} · token 预算 = ${AR_TOKEN_EXAMPLE.budget}`)}</text>
      <g data-legend="running">
        <rect x={phone ? 15 : 20} y="58" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 31 : 36} y="67" class="tag">{t(phone ? 'running' : 'running row', '运行')}</text>
      </g>
      {#if phase < 2}
        <g data-legend="waiting">
          <rect x={phone ? 105 : 140} y="58" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={phone ? 121 : 156} y="67" class="tag">{t(phone ? 'waiting' : 'waiting request', '等待')}</text>
        </g>
      {/if}
      {#if phase >= 1 && (!phone || phase === 1)}
        <g data-legend="finished">
          <rect x={phone ? 195 : 260} y="58" width="10" height="10" rx="2" fill="var(--line)" stroke="var(--faint)" />
          <text x={phone ? 211 : 276} y="67" class="tag">{t('finished', '结束')}</text>
        </g>
      {/if}
      {#each arPanels as panel, round}
        {@const later = round === 1}
        {@const joined = later && phase >= 2}
        {@const finished = !later && phase >= 1}
        {#if !phone || (later ? phase >= 2 : phase < 2)}
        <g data-ar-panel={round}>
        <rect x={panel.x} y={panel.y} width={phone ? 270 : 325} height={phone ? 206 : 230} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={panel.x + 14} y={panel.y + 25} class="rowlabel">{later ? (joined ? (phase >= 3 ? panel.title : t("C'S FIRST PASS · B waits", 'C 首次计算 · B 等待')) : t('NEXT DECODE · not started', '下一轮 decode · 尚未开始')) : (finished ? t('ROUND 1 DECODE · A finished', '第 1 轮 decode · A 已结束') : panel.title)}</text>
        <text x={panel.x + 14} y={panel.y + 52} class="tag strong">running_batch</text>
        {#if !later || joined}
          {#each panel.running as id, i}
            {@const isFinishedA = finished && id === 'A'}
            <rect x={panel.x + 16 + i * (phone ? 119 : 143)} y={panel.y + 65} width={phone ? 107 : 128} height="48" rx="7" fill={isFinishedA ? 'var(--line)' : 'var(--accent-soft)'} stroke={isFinishedA ? 'var(--faint)' : 'var(--accent)'} />
            <text x={panel.x + (phone ? 69 : 80) + i * (phone ? 119 : 143)} y={panel.y + 86} text-anchor="middle" class="mono strong">{id} · row {i}</text>
            <text x={panel.x + (phone ? 69 : 80) + i * (phone ? 119 : 143)} y={panel.y + 105} text-anchor="middle" class="tag">{arTokenText(id, round)}</text>
          {/each}
        {:else}
          {#each Array(AR_TEACHING_MAX_RUNNING) as _, i}
            <rect x={panel.x + 16 + i * (phone ? 119 : 143)} y={panel.y + 65} width={phone ? 107 : 128} height="48" rx="7" fill="white" stroke="var(--faint)" stroke-dasharray="4 3" />
            <text x={panel.x + (phone ? 69 : 80) + i * (phone ? 119 : 143)} y={panel.y + 95} text-anchor="middle" class="tag">·</text>
          {/each}
        {/if}
        {#if phone && later && phase >= 3}
          <text x={panel.x + 14} y={panel.y + 130} class="tag strong">{t('ADMISSION · TEACHING', '准入 · 教学')}</text>
          <text x={panel.x + (phone ? 135 : 162)} y={panel.y + 146} text-anchor="middle" class="mono strong">{AR_START_EXISTING_TOKENS}+{AR_TOKEN_EXAMPLE.start.C} = {AR_START_WITH_C_TOKENS} > {AR_TOKEN_EXAMPLE.budget} → {AR_TOKEN_EXAMPLE.roundOne.B}+{AR_TOKEN_EXAMPLE.start.C} = {AR_AFTER_A_WITH_C_TOKENS} ≤ {AR_TOKEN_EXAMPLE.budget}</text>
          <text x={panel.x + (phone ? 135 : 162)} y={panel.y + 162} text-anchor="middle" class="mono strong">→ {AR_TOKEN_EXAMPLE.roundTwo.B} + {AR_TOKEN_EXAMPLE.roundTwo.C} = {AR_SECOND_DECODE_TOTAL_TOKENS} ≤ {AR_TOKEN_EXAMPLE.budget}</text>
        {:else}
        <text x={panel.x + 14} y={panel.y + (phone ? 128 : 140)} class="tag strong">waiting_queue</text>
        {#if !later && phase < 2}
          <rect x={panel.x + 16} y={panel.y + (phone ? 140 : 152)} width={phone ? 107 : 128} height="42" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={panel.x + (phone ? 69 : 80)} y={panel.y + (phone ? 158 : 170)} text-anchor="middle" class="mono strong">C · {t('waits', '等待')}</text>
          <text x={panel.x + (phone ? 69 : 80)} y={panel.y + (phone ? 177 : 189)} text-anchor="middle" class="tag">3 {t('prompt tokens', '个 prompt token')}</text>
          <text x={panel.x + (phone ? 139 : 163)} y={panel.y + (phone ? 167 : 179)} class="tag">{AR_ROUND_ONE_WAITING_COUNT} {finished ? t('request · free row ready', '条请求 · 已有空行') : t('request · no free row', '条请求 · 没有空行')}</text>
        {:else}
          <rect x={panel.x + 16} y={panel.y + (phone ? 140 : 152)} width={phone ? 238 : 293} height="42" rx="7" fill="white" stroke="var(--faint)" stroke-dasharray="4 3" />
          <text x={panel.x + (phone ? 135 : 162)} y={panel.y + (phone ? 167 : 179)} text-anchor="middle" class="tag">{later && !joined ? (phase >= 1 ? t('C ready to refill', 'C 等待补位') : t('waiting for round 1', '等待第 1 轮结束')) : later ? (phone && phase >= 3 ? t("empty · C took A's row 0", '空了 · C 补进 A 的 row 0') : t('empty · C has joined the running batch', '空了 · C 已补进 running batch')) : t('empty · C left for its first pass', '空了 · C 已开始首次计算')}</text>
        {/if}
        {/if}
        {#if phone && later && phase >= 3}
          <text data-ar-summary="round-1" x={panel.x + 135} y={panel.y + 180} text-anchor="middle" class="tag strong">{t(`R1 decode: A ${AR_TOKEN_EXAMPLE.start.A} → ${AR_TOKEN_EXAMPLE.roundOne.A} done · B ${AR_TOKEN_EXAMPLE.start.B} → ${AR_TOKEN_EXAMPLE.roundOne.B}`, `第 1 轮 decode：A ${AR_TOKEN_EXAMPLE.start.A} → ${AR_TOKEN_EXAMPLE.roundOne.A} 结束 · B ${AR_TOKEN_EXAMPLE.start.B} → ${AR_TOKEN_EXAMPLE.roundOne.B}`)}</text>
          <text data-ar-summary="next" x={panel.x + 135} y={panel.y + 196} text-anchor="middle" class="tag strong">{t(`then C's first pass ${AR_TOKEN_EXAMPLE.start.C} → ${AR_TOKEN_EXAMPLE.prefill.C} · R2 decode: B ${AR_TOKEN_EXAMPLE.roundOne.B} → ${AR_TOKEN_EXAMPLE.roundTwo.B} · C ${AR_TOKEN_EXAMPLE.prefill.C} → ${AR_TOKEN_EXAMPLE.roundTwo.C}`, `随后 C 首次 ${AR_TOKEN_EXAMPLE.start.C} → ${AR_TOKEN_EXAMPLE.prefill.C} · 第 2 轮 decode：B ${AR_TOKEN_EXAMPLE.roundOne.B} → ${AR_TOKEN_EXAMPLE.roundTwo.B} · C ${AR_TOKEN_EXAMPLE.prefill.C} → ${AR_TOKEN_EXAMPLE.roundTwo.C}`)}</text>
        {:else}
        <text x={panel.x + (phone ? 135 : 162)} y={panel.y + (phone ? 196 : 216)} text-anchor="middle" class="tag strong">{later ? (phase >= 3 ? t(`first pass ${AR_TOKEN_EXAMPLE.start.C} → ${AR_TOKEN_EXAMPLE.prefill.C} · then B and C +1`, `首次 ${AR_TOKEN_EXAMPLE.start.C} → ${AR_TOKEN_EXAMPLE.prefill.C} · 随后 B、C 各 +1`) : joined ? t('C adds one token · B waits', 'C 加一个 token · B 等待') : phase >= 1 ? t('both checks pass · first pass next', '两项检查通过 · 下一步首次计算') : t('no free row yet', '还没有空行')) : (phone ? t(`start: 0 rows · ${AR_START_WITH_C_TOKENS} > ${AR_TOKEN_EXAMPLE.budget} tokens`, `开场：0 空行 · ${AR_START_WITH_C_TOKENS} > ${AR_TOKEN_EXAMPLE.budget} token`) : t(`start: 0 free rows · ${AR_START_WITH_C_TOKENS} > ${AR_TOKEN_EXAMPLE.budget} tokens`, `开场：0 空行 · ${AR_START_WITH_C_TOKENS} > ${AR_TOKEN_EXAMPLE.budget} token`))}</text>
        {/if}
        </g>
        {/if}
      {/each}
      {#if !phone}
        <path d="M348 200 H371" stroke="var(--accent)" stroke-width="2" marker-end="url(#batch-arrow)" opacity={phase >= 2 ? 1 : 0.15} />
      {/if}
      <text x={W / 2} y={phone ? 298 : 350} text-anchor="middle" class="mono strong">{arAdmissionLine}</text>
      {#if !phone}
        <text x={W / 2} y="372" text-anchor="middle" class="tag">{arRowLine}</text>
        <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{t('Teaching ≤; real paged admission uses < and accounts for allocated KV, future output and overhead.', '教学用 ≤；实际分页准入用 <，并核算已分配 KV、未来输出和其他开销。')}</text>
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Next: a one-shot encoder drains ready work without keeping a running batch.', '下一步：一次性 encoder 怎样收集现成工作，而不保留 running batch。')}</text>
      {/if}
      {:else if scene === 2}
      <text x={phone ? 15 : 20} y="20" class="tag strong">ReferenceEncodeService · {phone ? 'A/B/C' : t('same A/B/C on both paths', '两条路使用相同的 A/B/C')}</text>
      <text x={phone ? 15 : 20} y="44" class="tag">{phone ? t(`ready A/B/C · D late · wait ${REFERENCE_ENCODER_DEFAULT_WAIT_MS} ms`, `A/B/C 已就绪 · D 晚到 · 等待 ${REFERENCE_ENCODER_DEFAULT_WAIT_MS} ms`) : t(`same ready A/B/C · D arrives late · wait ${REFERENCE_ENCODER_DEFAULT_WAIT_MS} ms · shipped path first`, `A/B/C 已就绪 · D 晚到 · 等待 ${REFERENCE_ENCODER_DEFAULT_WAIT_MS} ms · 先看出厂路径`)}</text>
      {#if !phone}
      <rect x="20" y="58" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x="36" y="67" class="tag">{t('encode work', '编码工作')}</text>
      <rect x="140" y="58" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x="156" y="67" class="tag">{t('late D', '晚到的 D')}</text>
      {/if}
      <text x={phone ? 15 : 20} y={phone ? 64 : 84} class="tag">{t('hook = model encoder implementation · true = accepts a list', 'hook = 模型的编码实现 · true = 能收一组请求')}</text>
      {#each encoderPanels as panel}
        {@const base = panel.kind === 'default' ? 0 : 8}
        {@const local = phase - base}
        {@const collectedCount = panel.kind === 'default' ? Math.min(REFERENCE_ENCODER_RESULT_COUNT, Math.max(0, Math.floor((local + 1) / 2))) : local >= 1 ? REFERENCE_ENCODER_RESULT_COUNT : 0}
        {@const resultCount = panel.kind === 'default' ? Math.min(REFERENCE_ENCODER_RESULT_COUNT, Math.max(0, Math.floor(local / 2))) : local >= 3 ? REFERENCE_ENCODER_RESULT_COUNT : 0}
        {@const emptySlots = REFERENCE_ENCODER_TEACHING_MAX_BATCH - collectedCount}
        {@const dArrived = panel.kind === 'default' ? local >= 7 : local >= 4}
        {@const finalPhone = phone && phase === 13}
        {@const activePhone = panel.kind === 'default' ? phase < 8 : phase >= 8}
        {#if !phone || (!finalPhone && activePhone)}
        {#if phone}
        <g data-encoder-panel={panel.kind} data-encoder-local={local} data-collected-count={collectedCount} data-result-count={resultCount} data-empty-slots={emptySlots} data-d-arrived={dArrived}>
          <rect x="15" y="72" width="270" height="125" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="87" class="tag strong">{panel.kind === 'default' ? t(`SHIPPED · CAP ${REFERENCE_ENCODER_DEFAULT_MAX_BATCH} · encode_one`, `出厂 · 上限 ${REFERENCE_ENCODER_DEFAULT_MAX_BATCH} · encode_one`) : t(`TEACHING · CAP ${REFERENCE_ENCODER_TEACHING_MAX_BATCH} + hook.can_encode_batch()=true`, `教学 · 上限 ${REFERENCE_ENCODER_TEACHING_MAX_BATCH} + hook.can_encode_batch()=true`)}</text>
          <text x="28" y="104" class="tag">{panel.kind === 'default' ? `batch_queue = None · ${collectedCount}/${REFERENCE_ENCODER_RESULT_COUNT}` : `batch_queue.get_nowait() · ${collectedCount}/${REFERENCE_ENCODER_RESULT_COUNT}`}</text>
          {#each REFERENCE_ENCODER_READY_IDS as id, i}
            {@const result = i < resultCount}
            <text x="28" y={121 + i * 17} class="tag strong" opacity={result || (panel.kind === 'default' ? local === 2 * i + 1 : local === 2) ? 1 : 0.45}>{encoderCallLabel(panel.kind, id, i)}{result ? ` → ${id}.result` : ''}</text>
          {/each}
          <text x="28" y="172" class="tag strong">{resultCount}/{REFERENCE_ENCODER_RESULT_COUNT} {t('results', '份结果')}{panel.kind === 'teaching' ? ` · ${emptySlots} ${t('empty', '格空')}` : ''} · {dArrived ? `${REFERENCE_ENCODER_LATE_ID} → ${panel.kind === 'default' ? t('next encode_one', '下一次 encode_one') : t('next collection', '下一次收集')}` : t('D not here', 'D 未到')}</text>
        </g>
        {:else}
        <g data-encoder-panel={panel.kind} data-encoder-local={local} data-collected-count={collectedCount} data-result-count={resultCount} data-empty-slots={emptySlots} data-d-arrived={dArrived}>
          <rect x={panel.x} y={panel.y} width="325" height="280" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x={panel.x + 14} y={panel.y + 20} class="rowlabel">{panel.title}</text>
          <text x={panel.x + 14} y={panel.y + 40} class="tag">{panel.kind === 'default' ? 'batch_queue = None' : 'hook.can_encode_batch() = true'}</text>
          <text x={panel.x + 16} y={panel.y + 60} class="tag">{panel.kind === 'default' ? t('ready input · direct calls', '就绪输入 · 直接逐条调用') : t('batch_queue · get_nowait()', 'batch_queue · 非阻塞收集')}</text>
          {#each REFERENCE_ENCODER_READY_IDS as id, i}
            {@const taken = i < collectedCount}
            <rect x={panel.x + 16 + i * 70} y={panel.y + 68} width="60" height="28" rx="5" fill={taken ? 'white' : 'var(--accent-soft)'} stroke={taken ? 'var(--faint)' : 'var(--accent)'} stroke-dasharray={taken ? '4 3' : '0'} opacity={taken ? 0.45 : 1} />
            <text x={panel.x + 46 + i * 70} y={panel.y + 87} text-anchor="middle" class="mono strong" opacity={taken ? 0.45 : 1}>{id}</text>
          {/each}
          {#each REFERENCE_ENCODER_READY_IDS as id, i}
            {@const active = panel.kind === 'default' ? local === 2 * i + 1 : local === 2}
            {@const result = i < resultCount}
            <rect x={panel.x + 16} y={panel.y + 106 + i * 38} width="293" height="34" rx="6" fill={active || result ? 'var(--accent-soft)' : 'white'} stroke={active || result ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={result || active ? '0' : '4 3'} opacity={result || active ? 1 : 0.5} />
            <text x={panel.x + 24} y={panel.y + 128 + i * 38} class="tag strong">{encoderCallLabel(panel.kind, id, i)}</text>
            <text x={panel.x + 300} y={panel.y + 128 + i * 38} text-anchor="end" class="tag strong">{result ? `${id}.result` : '·'}</text>
          {/each}
          <text x={panel.x + 16} y={panel.y + 234} class="tag strong">{resultCount}/{REFERENCE_ENCODER_RESULT_COUNT} {t('results returned', '份结果已返回')}{panel.kind === 'teaching' ? ` · ${emptySlots} ${t('slot empty', '格留空')}` : ''}</text>
          <rect x={panel.x + 16} y={panel.y + 246} width="293" height="26" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" stroke-dasharray={dArrived ? '0' : '4 3'} opacity={dArrived ? 1 : 0.45} />
          <text x={panel.x + 162.5} y={panel.y + 264} text-anchor="middle" class="tag">{dArrived ? `${REFERENCE_ENCODER_LATE_ID} ${t('arrives late', '晚到')} · ${panel.kind === 'default' ? t('next encode_one', '下一次 encode_one') : t('next collection', '下一次收集')}` : t('D has not arrived', 'D 尚未到达')}</text>
        </g>
        {/if}
        {:else if finalPhone}
        {@const compactY = panel.kind === 'default' ? 72 : 145}
        <g data-encoder-compact={panel.kind}>
          <rect x="15" y={compactY} width="270" height="65" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y={compactY + 14} class="tag strong">{panel.kind === 'default' ? t(`SHIPPED · CAP ${REFERENCE_ENCODER_DEFAULT_MAX_BATCH}`, `出厂 · 上限 ${REFERENCE_ENCODER_DEFAULT_MAX_BATCH}`) : t(`TEACHING · CAP ${REFERENCE_ENCODER_TEACHING_MAX_BATCH} + HOOK`, `教学 · 上限 ${REFERENCE_ENCODER_TEACHING_MAX_BATCH} + HOOK`)}</text>
          <text x="28" y={compactY + 29} class="tag">{panel.kind === 'default' ? t(`${REFERENCE_ENCODER_DEFAULT_CALL_COUNT} calls · encode_one`, `${REFERENCE_ENCODER_DEFAULT_CALL_COUNT} 次调用 · encode_one`) : t(`${REFERENCE_ENCODER_TEACHING_CALL_COUNT} call · encode_batch`, `${REFERENCE_ENCODER_TEACHING_CALL_COUNT} 次调用 · encode_batch`)}</text>
          <text x="28" y={compactY + 44} class="tag strong">{resultCount}/{REFERENCE_ENCODER_RESULT_COUNT} · A.result · B.result · C.result{panel.kind === 'teaching' ? ` · ${REFERENCE_ENCODER_EMPTY_SLOTS} ${t('empty', '格空')}` : ''}</text>
          <text x="28" y={compactY + 59} class="tag">{REFERENCE_ENCODER_LATE_ID} {t('arrives late', '晚到')} · {panel.kind === 'default' ? t('next encode_one', '下一次 encode_one') : t('next collection', '下一次收集')}</text>
        </g>
        {/if}
      {/each}
      {#if !phone}
        <text x={W / 2} y="404" text-anchor="middle" class="tag strong">{REFERENCE_ENCODER_DEFAULT_CALL_COUNT} {t('direct calls', '次直接调用')} vs {REFERENCE_ENCODER_TEACHING_CALL_COUNT} {t('batch call', '次批量调用')} · {REFERENCE_ENCODER_RESULT_COUNT}/{REFERENCE_ENCODER_RESULT_COUNT} {t('results on both paths', '两条路都返回全部结果')}</text>
      {/if}
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('Constructed A→B→C order · direct calls may overlap', 'A→B→C 是构造播放顺序 · 直接调用可并行') : t(`A→B→C is constructed play order, not a service serialization guarantee; cap ${REFERENCE_ENCODER_TEACHING_MAX_BATCH} is teaching.`, `A→B→C 是构造播放顺序，不是服务的串行保证；上限 ${REFERENCE_ENCODER_TEACHING_MAX_BATCH} 是教学值。`)}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Next: cost budgets can defer large requests.', '下一步：成本预算怎样把大请求留给下一批。') : t('Next: a cost budget can leave a large request for the next batch.', '下一步：成本预算怎样把大请求留给下一批。')}</text>
      {:else if scene === 3}
      <text x={phone ? 15 : 20} y={phone ? 16 : 20} class="tag strong">{phone ? `SimpleScheduler · cap ${AUDIO_BATCH_MAX_SIZE} · wait ${AUDIO_BATCH_WAIT_MS} ms` : `SimpleScheduler · max_batch_cost = ${t('a second limit beside request count', '条数之外的第二个上限')}`}</text>
      <text x={phone ? 15 : 20} y={phone ? 36 : 44} class="tag">{phone ? t(`1 mel frame = 1 column · max ${AUDIO_MAX_MEL_FRAMES}`, `1 mel 帧 = 1 列 · 上限 ${AUDIO_MAX_MEL_FRAMES}`) : `MiniCPM-o audio_encoder · max_batch_size = ${AUDIO_BATCH_MAX_SIZE} · max_batch_wait_ms = ${AUDIO_BATCH_WAIT_MS}`}</text>
      {#if !phone}<text x="20" y="66" class="tag">max_batch_mel_frames = {AUDIO_MAX_MEL_FRAMES} · {t('mel frame = one small sound column', 'mel 帧 = 一小格声音特征')}</text>{/if}
      <g data-mel-conversion>
        {#if phone}
        <rect x="15" y="48" width="270" height="54" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <rect x="24" y="57" width="50" height="34" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="49" y="77" text-anchor="middle" class="tag strong">{AUDIO_FULL_CHUNK_SECONDS} s</text>
        <path d="M78 74 H88" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#batch-arrow)" />
        {#each [0, 1, 2, 3] as i}<path d="M{96 + i * 6} 62 V80" stroke="var(--accent)" stroke-width="2" />{/each}
        <text x="124" y="68" class="tag">…</text>
        <rect x="140" y="61" width="10" height="22" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
        <text x="160" y="70" class="tag strong">{AUDIO_FULL_CHUNK_MEL_FRAMES} {t('columns', '列')}</text>
        <text x="96" y="85" class="tag">{AUDIO_FULL_CHUNK_SECONDS} s × {AUDIO_MEL_FRAMES_PER_SECOND} columns/s = {AUDIO_FULL_CHUNK_MEL_FRAMES}</text>
        <text x="96" y="98" class="tag">1 {t('column', '列')} = {AUDIO_MEL_FRAME_MS} ms</text>
        {:else}
        <rect x="20" y="80" width="680" height="58" rx="9" fill="var(--bg)" stroke="var(--line)" />
        <rect x="34" y="90" width="86" height="36" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="77" y="113" text-anchor="middle" class="tag strong">{AUDIO_FULL_CHUNK_SECONDS} s {t('audio', '音频')}</text>
        <path d="M124 108 H150" stroke="var(--accent)" stroke-width="2" marker-end="url(#batch-arrow)" />
        {#each [0, 1, 2, 3] as i}<path d="M{164 + i * 10} 96 V120" stroke="var(--accent)" stroke-width="3" />{/each}
        <text x="210" y="113" class="tag">…</text>
        <rect x="230" y="94" width="14" height="28" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
        <text x="258" y="104" class="tag strong">{AUDIO_FULL_CHUNK_SECONDS} s × {AUDIO_MEL_FRAMES_PER_SECOND} columns/s = {AUDIO_FULL_CHUNK_MEL_FRAMES} {t('columns', '列')}</text>
        <text x="258" y="126" class="tag">1 {t('column', '列')} = {AUDIO_MEL_FRAME_MS} ms {t('of mel features', '的 mel 特征')} · 1 s = {AUDIO_MEL_FRAMES_PER_SECOND} {t('columns', '列')}</text>
        {/if}
      </g>
      {#each costPanels as panel}
        {@const barW = phone ? 238 : 280}
        {@const scale = AUDIO_ABC_MEL_FRAMES}
        {@const tried = !panel.accepted && phase >= 1}
        {@const returned = !panel.accepted && phase >= 2}
        {@const finalPhone = phone && phase === 2}
        {@const visible = !phone || finalPhone || (phase === 0 ? panel.accepted : !panel.accepted)}
        {@const panelY = finalPhone && !panel.accepted ? 172 : panel.y}
        {#if visible}
        <g data-cost-panel={panel.accepted ? 'fit' : 'defer'} data-cost-action={returned ? 'deferred' : tried ? 'trial' : 'waiting'}>
        {#if phone}
          <rect x="15" y={panelY} width="270" height={finalPhone ? 54 : 88} rx="9" fill="var(--bg)" stroke={panel.accepted ? 'var(--accent)' : 'var(--gen)'} stroke-width={panel.accepted ? 2 : 1} />
          <text x="28" y={panelY + 14} class="tag strong">{panel.accepted ? panel.title : returned ? t('C DEFERRED · back to pending', 'C 留到下一批 · 放回 pending') : tried ? panel.title : t('C WAITS · pending_messages', 'C 等待 · pending_messages')}</text>
          {#if finalPhone}
            <text x="28" y={panelY + 29} class="mono strong">{panel.accepted ? `2/8 slots · ${AUDIO_A_MEL_FRAMES} + ${AUDIO_B_MEL_FRAMES} = ${AUDIO_AB_MEL_FRAMES}` : `3 ≤ 8 · ${AUDIO_AB_MEL_FRAMES} + ${AUDIO_C_MEL_FRAMES} = ${AUDIO_ABC_MEL_FRAMES}`}</text>
            <text x="28" y={panelY + 44} class="tag strong">{panel.accepted ? t(`collect A + B · ${AUDIO_REMAINING_MEL_FRAMES} left`, `收集 A + B · 剩 ${AUDIO_REMAINING_MEL_FRAMES}`) : t('no client error · collection stops', '不给客户端报错 · 停止收集')}</text>
          {:else}
            <text x="28" y={panelY + 29} class="tag">{panel.accepted ? t('2 / 8 request slots used', '用了 2 / 8 个请求位置') : tried ? t('3 ≤ 8 · request count still fits', '3 ≤ 8 · 条数仍然装得下') : t('2 / 8 used · C not added', '用了 2 / 8 · 尚未加入 C')}</text>
            <rect x={panel.x + 16} y={panelY + 37} width={barW * AUDIO_A_MEL_FRAMES / scale} height="16" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
            <rect x={panel.x + 16 + barW * AUDIO_A_MEL_FRAMES / scale} y={panelY + 37} width={barW * AUDIO_B_MEL_FRAMES / scale} height="16" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
            {#if tried}<rect x={panel.x + 16 + barW * AUDIO_AB_MEL_FRAMES / scale} y={panelY + 37} width={barW * AUDIO_C_MEL_FRAMES / scale} height="16" rx="3" fill="var(--gen-soft)" stroke="var(--gen)" />{/if}
            <path d="M{panel.x + 16 + barW * AUDIO_MAX_MEL_FRAMES / scale} {panelY + 33} V{panelY + 58}" stroke="var(--gen)" stroke-width="1.5" stroke-dasharray="3 3" />
            <text x={panel.x + 16 + barW * AUDIO_A_MEL_FRAMES / scale / 2} y={panelY + 49} text-anchor="middle" class="tag">A</text>
            <text x={panel.x + 16 + barW * (AUDIO_A_MEL_FRAMES + AUDIO_B_MEL_FRAMES / 2) / scale} y={panelY + 49} text-anchor="middle" class="tag">B</text>
            {#if tried}<text x={panel.x + 16 + barW * (AUDIO_AB_MEL_FRAMES + AUDIO_C_MEL_FRAMES / 2) / scale} y={panelY + 49} text-anchor="middle" class="tag">C</text>{/if}
            <text x="28" y={panelY + 67} class="mono strong">{panel.accepted || !tried ? `${AUDIO_A_MEL_FRAMES} + ${AUDIO_B_MEL_FRAMES} = ${AUDIO_AB_MEL_FRAMES}` : `${AUDIO_AB_MEL_FRAMES} + ${AUDIO_C_MEL_FRAMES} = ${AUDIO_ABC_MEL_FRAMES} > ${AUDIO_MAX_MEL_FRAMES}`}</text>
            <text x="28" y={panelY + 82} class="tag strong">{panel.accepted ? t(`collect A + B · ${AUDIO_REMAINING_MEL_FRAMES} left`, `收集 A + B · 剩 ${AUDIO_REMAINING_MEL_FRAMES}`) : returned ? t('no client error · collection stops', '不给客户端报错 · 停止收集') : tried ? t('over budget · defer C', '超出预算 · C 留到下一批') : t('C waits in pending_messages', 'C 在 pending_messages 等待')}</text>
          {/if}
        {:else}
          <rect x={panel.x} y={panel.y} width="325" height="222" rx="12" fill="var(--bg)" stroke={panel.accepted ? 'var(--accent)' : 'var(--gen)'} stroke-width={panel.accepted ? 2 : 1} />
          <text x={panel.x + 14} y={panel.y + 25} class="rowlabel">{panel.accepted ? panel.title : returned ? t('C DEFERRED · back to pending', 'C 留到下一批 · 放回 pending') : tried ? panel.title : t('C WAITS · pending_messages', 'C 等待 · pending_messages')}</text>
          <text x={panel.x + 14} y={panel.y + 49} class="tag">{panel.accepted ? t('2 / 8 request slots used', '用了 2 / 8 个请求位置') : tried ? t('3 ≤ 8 · request count still fits', '3 ≤ 8 · 条数仍然装得下') : t('2 / 8 used · C not added', '用了 2 / 8 · 尚未加入 C')}</text>
          <rect x={panel.x + 16} y={panel.y + 65} width={barW * AUDIO_A_MEL_FRAMES / scale} height="46" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
          <rect x={panel.x + 16 + barW * AUDIO_A_MEL_FRAMES / scale} y={panel.y + 65} width={barW * AUDIO_B_MEL_FRAMES / scale} height="46" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
          {#if tried}
            <rect x={panel.x + 16 + barW * AUDIO_AB_MEL_FRAMES / scale} y={panel.y + 65} width={barW * AUDIO_C_MEL_FRAMES / scale} height="46" rx="5" fill={returned ? 'white' : 'var(--gen-soft)'} stroke="var(--gen)" stroke-dasharray={returned ? '4 3' : '0'} />
          {:else}
            <rect x={panel.x + 16 + barW * AUDIO_AB_MEL_FRAMES / scale} y={panel.y + 65} width={barW * AUDIO_REMAINING_MEL_FRAMES / scale} height="46" rx="3" fill="white" stroke="var(--faint)" stroke-dasharray="3 3" />
          {/if}
          {#if !tried}<text x={panel.x + 16} y={panel.y + 137} class="tag">{AUDIO_REMAINING_MEL_FRAMES} {t('frames left', '帧剩余')}</text>{/if}
          <path d="M{panel.x + 16 + barW * AUDIO_MAX_MEL_FRAMES / scale} {panel.y + 58} V{panel.y + 120}" stroke="var(--gen)" stroke-width="2" stroke-dasharray="4 3" />
          <text x={panel.x + 16 + barW * AUDIO_MAX_MEL_FRAMES / scale} y={panel.y + 137} text-anchor="middle" class="tag strong">{AUDIO_MAX_MEL_FRAMES} {t('limit', '上限')}</text>
          <text x={panel.x + 16 + barW * AUDIO_A_MEL_FRAMES / scale / 2} y={panel.y + 94} text-anchor="middle" class="mono strong">A · {AUDIO_A_MEL_FRAMES}</text>
          <text x={panel.x + 16 + barW * (AUDIO_A_MEL_FRAMES + AUDIO_B_MEL_FRAMES / 2) / scale} y={panel.y + 94} text-anchor="middle" class="mono strong">B · {AUDIO_B_MEL_FRAMES}</text>
          {#if tried}<text x={panel.x + 16 + barW * (AUDIO_AB_MEL_FRAMES + AUDIO_C_MEL_FRAMES / 2) / scale} y={panel.y + 94} text-anchor="middle" class="mono strong">C · {AUDIO_C_MEL_FRAMES}</text>{/if}
          <text x={panel.x + 162} y={panel.y + 169} text-anchor="middle" class="mono strong">{panel.accepted || !tried ? `${AUDIO_A_MEL_FRAMES} + ${AUDIO_B_MEL_FRAMES} = ${AUDIO_AB_MEL_FRAMES}` : `${AUDIO_AB_MEL_FRAMES} + ${AUDIO_C_MEL_FRAMES} = ${AUDIO_ABC_MEL_FRAMES}`}</text>
          <text x={panel.x + 162} y={panel.y + 198} text-anchor="middle" class="tag strong">{panel.accepted ? t(`collect A + B · ${AUDIO_REMAINING_MEL_FRAMES} frames left`, `收集 A + B · 还剩 ${AUDIO_REMAINING_MEL_FRAMES} 帧`) : returned ? t('keep C in pending_messages · stop · no client error', 'C 留回 pending_messages · 停止收集 · 不给客户端报错') : tried ? t(`${AUDIO_ABC_MEL_FRAMES} > ${AUDIO_MAX_MEL_FRAMES} · defer C`, `${AUDIO_ABC_MEL_FRAMES} > ${AUDIO_MAX_MEL_FRAMES} · C 留到下一批`) : t('C waits in pending_messages', 'C 在 pending_messages 等待')}</text>
        {/if}
        </g>
        {/if}
      {/each}
      <text x={W / 2} y={phone ? 248 : 410} text-anchor="middle" class="mono strong">{phase >= 1 ? `${AUDIO_ABC_MEL_FRAMES} − ${AUDIO_MAX_MEL_FRAMES} = ${AUDIO_OVERFLOW_MEL_FRAMES} ${t('frames too many', '帧超出')}` : t('C is still pending · no overflow yet', 'C 仍在等待 · 尚未超出')}</text>
      <text x={W / 2} y={phone ? 264 : 436} text-anchor="middle" class="tag">{AUDIO_FULL_CHUNK_COUNT} × {AUDIO_FULL_CHUNK_MEL_FRAMES} = {AUDIO_MAX_MEL_FRAMES} · {phone ? t('eight full 30-s chunks fit', '真实预算可容纳八段完整的 30 秒音频') : t('the real budget admits eight full 30-second chunks', '真实预算可容纳八段完整的 30 秒音频')}</text>
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('Teaching costs, not a benchmark: 15000 + 6000 + 6000', 'A、B、C 是教学成本；15000 + 6000 + 6000 不是实测数据。') : t('A, B and C use teaching costs; 15,000 + 6,000 + 6,000 is not a benchmark.', 'A、B、C 是教学成本；15000 + 6000 + 6000 不是实测数据。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Next: streaming chunks use a different batch path.', '下一步：流式 chunk 需要不同于一次性请求的成批路径。') : t('Next: streaming chunks need a different batch path from one-shot requests.', '下一步：流式 chunk 需要不同于一次性请求的成批路径。')}</text>
      {:else if scene === 4}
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
      {:else if scene === 5}
      {#if phone}
      <text x="15" y="16" class="tag strong">{t('H200 · FIFO = first in, first out', 'H200 · FIFO = 先到先处理')}</text>
      <text x="15" y="30" class="tag">{H200_FIFO_REQUEST_COUNT} {t('req', '条')} · {H200_FIFO_REFERENCE_VOICE_COUNT} {t('voice samples', '种声音样本')} · {t('clients', '客户端')} {H200_FIFO_CLIENT_CONCURRENCY} · {t('wait', '等待')} {H200_FIFO_WAIT_MS}</text>
      <text x="15" y="46" class="tag">{t('reference voice = a sample that sets the output voice', '参考声音 = 用来定输出音色的声音样本')}</text>
      <text x="15" y="62" class="tag">{t(`mixed-reference: same setup ×${H200_FIFO_REPEATS} = run-to-run variance`, `混合参考音频：同一组跑 ${H200_FIFO_REPEATS} 次，看逐次差异`)}</text>
      <text x="15" y="78" class="tag">{t(`${H200_FIFO_WARMUP_REQUESTS} warmups before timing, not counted · req/s`, `${H200_FIFO_WARMUP_REQUESTS} 条预热先运行，不计入计时 · 请求数/秒`)}</text>
      <g data-batch-mechanism="true">
        <text x="15" y="94" class="tag">{t('B1=1 request/call · B8≤8 requests/call', 'B1=1 条/次 · B8≤8 条/次')}</text>
        <text x="15" y="110" class="tag">{t('call/setup work can be shared', '可分摊调用启动成本')}</text>
        <text x="15" y="126" class="tag">{t('GPU kernel = one GPU job', 'GPU kernel = 一次 GPU 任务')}</text>
      </g>
      <path d="M35 134 V178 H275" fill="none" stroke="var(--line)" stroke-width="1.5" />
      <path d="M35 134 H275" fill="none" stroke="var(--faint)" stroke-width="1" stroke-dasharray="4 4" />
      <text x="31" y="138" text-anchor="end" class="tag">{H200_FIFO_BAR_MAX}</text>
      <text x="31" y="182" text-anchor="end" class="tag">0</text>
      {#each h200Bars as bar}
        {@const compactHeight = 44 * bar.value / H200_FIFO_BAR_MAX}
        {@const shown = bar.batch === H200_FIFO_BATCH_SMALL ? phase >= 1 : phase >= 2}
        <rect data-h200-bar={`B${bar.batch}`} x={bar.x} y={shown ? 178 - compactHeight : 178} width="80" height={shown ? compactHeight : 0} rx="7" fill={bar.batch === H200_FIFO_BATCH_LARGE ? 'var(--accent)' : 'var(--accent-soft)'} stroke="var(--accent)" stroke-width="2" />
        {#if shown}<text x={bar.x + 40} y={178 - compactHeight - 8} text-anchor="middle" class="mono strong">{bar.value.toFixed(3)}</text>{/if}
        <text x={bar.x + 40} y="198" text-anchor="middle" class="rowlabel">B{bar.batch} · {t('cap', '上限')} {bar.batch}</text>
      {/each}
      <rect x="20" y="214" width="260" height="52" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x="32" y="234" class="tag strong">batch.md / PR #2271 · {t('cap 8 ≠ 1 GPU kernel', '上限 8 ≠ 1 kernel')}</text>
      <text x="32" y="254" class="tag">{t('current cap 16 · new code · not universal', '当前上限 16 · 实现已变 · 不普遍')}</text>
      <text x={W / 2} y={$lang === 'en' || viewportWidth >= 430 ? 280 : 286} text-anchor="middle" class="mono strong">{phase >= 3 ? `(${H200_FIFO_LARGE_REQUESTS_PER_S} − ${H200_FIFO_SMALL_REQUESTS_PER_S}) ÷ ${H200_FIFO_SMALL_REQUESTS_PER_S} = ${H200_FIFO_SPEEDUP_PERCENT}%` : t('quoted averages · no new request trace', '历史平均值 · 不是新请求轨迹')}</text>
      <text x={W / 2} y={$lang === 'en' || viewportWidth >= 430 ? 300 : 306} text-anchor="middle" class="tag">{phase >= 3 ? ($lang === 'zh' ? `每秒多完成约 ${H200_FIFO_EXTRA_REQUESTS_PER_S.toFixed(2)} 条请求` : `About ${H200_FIFO_EXTRA_REQUESTS_PER_S.toFixed(2)} more completed requests each second`) : t('B1, then B8, on one 0–6 axis', '同一根 0–6 轴：先 B1，再 B8')}</text>
      {:else}
      <text x="20" y="20" class="tag strong">{t('HISTORICAL H200 · FIFO = first in, first out', '历史 H200 实验 · FIFO = 先到先处理')}</text>
      <text x="20" y="44" class="tag">{t('reference voice = a sample that sets how the output voice sounds', '参考声音 = 用来定输出音色的声音样本')} · {H200_FIFO_REFERENCE_VOICE_COUNT} {t('in 200 requests', '种，共 200 条请求')}</text>
      <text x="20" y="62" class="tag">{t(`clients ${H200_FIFO_CLIENT_CONCURRENCY} · wait ${H200_FIFO_WAIT_MS} ms · same mixed-reference setup ×${H200_FIFO_REPEATS} = run-to-run variance`, `客户端并发 ${H200_FIFO_CLIENT_CONCURRENCY} · 主动等待 ${H200_FIFO_WAIT_MS} ms · 同一组混合参考音频跑 ${H200_FIFO_REPEATS} 次，看逐次差异`)}</text>
      <text x="20" y="80" class="tag">{t(`${H200_FIFO_WARMUP_REQUESTS} warmups run before timing, not counted · throughput = requests/s`, `${H200_FIFO_WARMUP_REQUESTS} 条预热先运行，不计入计时 · throughput = 每秒完成请求数`)}</text>
      <g data-batch-mechanism="true">
        <text x="20" y="96" class="tag">{t('B1 = 1 request/call · B8 = up to 8/call', 'B1 = 1 条/次 · B8 = 最多 8 条/次')}</text>
        <text x="20" y="112" class="tag">{t('can share call/setup work; cap 8 ≠ one 8-request GPU kernel', '可分摊调用和启动成本；上限 8 ≠ 一个 8 请求 GPU kernel')}</text>
      </g>
      <path d="M60 128 V330 H450" fill="none" stroke="var(--line)" stroke-width="1.5" />
      <path d="M{phone ? 35 : 60} {phone ? 140 : 140} H{phone ? 275 : 450}" fill="none" stroke="var(--faint)" stroke-width="1" stroke-dasharray="4 4" />
      <text x={phone ? 31 : 56} y={phone ? 144 : 144} text-anchor="end" class="tag">{H200_FIFO_BAR_MAX}</text>
      <text x={phone ? 31 : 56} y={phone ? 324 : 334} text-anchor="end" class="tag">0</text>
      {#each h200Bars as bar}
        {@const shown = bar.batch === H200_FIFO_BATCH_SMALL ? phase >= 1 : phase >= 2}
        <rect data-h200-bar={`B${bar.batch}`} x={bar.x} y={shown ? bar.y : phone ? 320 : 330} width={phone ? 80 : 110} height={shown ? bar.height : 0} rx="7" fill={bar.batch === H200_FIFO_BATCH_LARGE ? 'var(--accent)' : 'var(--accent-soft)'} stroke="var(--accent)" stroke-width="2" />
        {#if shown}<text x={bar.x + (phone ? 40 : 55)} y={bar.y - 13} text-anchor="middle" class="mono strong">{bar.value.toFixed(3)}</text>{/if}
        <text x={bar.x + (phone ? 40 : 55)} y={(phone ? 320 : 330) + 30} text-anchor="middle" class="rowlabel">B{bar.batch} · {t('cap', '上限')} {bar.batch}</text>
      {/each}
      <rect x="500" y="128" width="180" height="225" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x="514" y="155" class="rowlabel">{t('GPU KERNEL = ONE GPU JOB', 'GPU kernel = 一次 GPU 任务')}</text>
      <text x="514" y="186" class="tag">✓ {t('B8 won on this workload', 'B8 在这份负载上更快')}</text>
      <text x="514" y="216" class="tag">✓ {t('same controlled comparison', '同一组受控对照')}</text>
      <text x="514" y="256" class="tag">× {t('not every GPU or workload', '不是所有 GPU 和负载')}</text>
      <text x="514" y="286" class="tag">× {t('not the current cap of 16', '不是当前主线的上限 16')}</text>
      {#if !phone}
        <text x="514" y="326" class="tag">× {t('not a universal optimum', '不是普遍最优配置')}</text>
      {/if}
      <text x={W / 2} y={phone ? 552 : 382} text-anchor="middle" class="mono strong">{phase >= 3 ? `(${H200_FIFO_LARGE_REQUESTS_PER_S} − ${H200_FIFO_SMALL_REQUESTS_PER_S}) ÷ ${H200_FIFO_SMALL_REQUESTS_PER_S} = ${H200_FIFO_SPEEDUP_PERCENT}%` : t(phone ? 'quoted averages replayed' : 'the two quoted averages are replayed', '依次重现两个历史平均值')}</text>
      <text x={W / 2} y={phone ? 578 : 408} text-anchor="middle" class="tag">{phase >= 3 ? ($lang === 'zh' ? `每秒多完成约 ${H200_FIFO_EXTRA_REQUESTS_PER_S.toFixed(2)} 条请求` : `About ${H200_FIFO_EXTRA_REQUESTS_PER_S.toFixed(2)} more completed requests each second`) : t('not a new request trace', '不是新的请求轨迹')}</text>
      <text x={W / 2} y={phone ? 604 : 434} text-anchor="middle" class="tag strong">{phone ? t('Old cap 8 · current cap 16 · implementation changed', '历史代码：上限 8 · 当前主线：上限 16，实现也已变化') : t('Historical code: cap 8 · current main: cap 16 and changed implementation', '历史代码：上限 8 · 当前主线：上限 16，实现也已变化')}</text>
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('Source: batch.md / PR #2271 · old code 89e60d0', '出处：batch.md / PR #2271 · 旧版 89e60d0') : t('Historical reference: batch.md and PR #2271; old code 89e60d0, not current main.', '历史出处：batch.md 与 PR #2271；旧代码 89e60d0，不是当前主线。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Next: full capacity triggers backpressure.', '下一步：容量满时，背压拒绝新工作，而不是藏起无限队列。') : t('Next: when capacity is full, backpressure rejects work instead of hiding an unbounded queue.', '下一步：容量满时，背压拒绝新工作，而不是藏起无限队列。')}</text>
      {/if}
      {:else if scene === 6}
      <text x={phone ? 15 : 20} y="20" class="tag strong">fail-fast = {t('reject now, do not queue', '立即拒绝，不排队')}</text>
      <text x={phone ? 15 : 20} y="44" class="tag">{phone ? t(`teaching, not defaults · ${ADMISSION_ACTIVE_IDS.join(' + ')} active · ${ADMISSION_NEW_ID} then ${ADMISSION_LATE_ID}`, `教学，非默认值 · ${ADMISSION_ACTIVE_IDS.join(' + ')} 处理中 · 先 ${ADMISSION_NEW_ID} 后 ${ADMISSION_LATE_ID}`) : t(`Two independent teaching examples, not defaults · cap ${ADMISSION_TEACHING_LIMIT} · ${ADMISSION_ACTIVE_IDS.join(' + ')} active · arrivals ${ADMISSION_NEW_ID} then ${ADMISSION_LATE_ID}`, `两个独立教学例子，非部署默认值 · 上限 ${ADMISSION_TEACHING_LIMIT} · ${ADMISSION_ACTIVE_IDS.join(' + ')} 处理中 · ${ADMISSION_NEW_ID}、${ADMISSION_LATE_ID} 先后到达`)}</text>
      {#if !phone}
      <rect x="20" y="58" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x="36" y="67" class="tag">{t('active A/B', '处理中 A/B')}</text>
      <rect x="130" y="58" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x="146" y="67" class="tag">{t('new C/D', '新到 C/D')}</text>
      <path d="M230 63 H250" stroke="var(--faint)" stroke-width="2" stroke-dasharray="4 3" />
      <text x="256" y="67" class="tag">{t('hypothetical', '假设队列')}</text>
      {/if}
      {#each admissionPanels as panel}
        {@const base = panel.kind === 'router' ? 0 : 8}
        {@const local = phase - base}
        {@const attempted = local >= 1}
        {@const responded = local >= 2}
        {@const arrivedD = local >= 4}
        {@const respondedD = local >= 7}
        {@const chain = admissionChain(panel.kind, panel.x)}
        {@const status = panel.kind === 'router' ? ADMISSION_ROUTER_STATUS : ADMISSION_COORDINATOR_STATUS}
        {@const routeCall = panel.kind === 'router' ? 'try_acquire_owned()' : 'submit_request()'}
        {@const pendingTrail = local >= 5 ? `${ADMISSION_PENDING_INITIAL} → ${ADMISSION_PENDING_AFTER_C} → ${ADMISSION_PENDING_AFTER_D}` : local >= 3 ? `${ADMISSION_PENDING_INITIAL} → ${ADMISSION_PENDING_AFTER_C}` : `${ADMISSION_PENDING_INITIAL}`}
        {@const finalPhone = phone && phase === 15}
        {@const activePhone = panel.kind === 'router' ? phase < 8 : phase >= 8}
        {#if !phone || (!finalPhone && activePhone)}
        {#if phone}
        <g data-admission-panel={panel.kind} data-admission-local={local}>
          <rect x="15" y="72" width="270" height="125" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="87" class="tag strong">{panel.kind === 'router' ? t('ROUTER · GLOBAL+SERVICE=2 · BEFORE WORKER', 'ROUTER · 全局+服务=2 · 发往 worker 前') : t('COORDINATOR · max_in_flight=2 · BEFORE PIPELINE', 'COORDINATOR · max_in_flight=2 · 交给 pipeline 前')}</text>
          <text x="28" y="104" class="tag">{panel.kind === 'router' ? `${t('client', '客户端')} → Router → worker` : `${t('client', '客户端')} → Router → coordinator → pipeline`}</text>
          <text x="28" y="121" class="mono strong">{local < 0 ? `${ADMISSION_NEW_ID} · ${t('waiting', '等待中')}` : local === 0 ? `${ADMISSION_NEW_ID} · ${t('at client', '在客户端')}` : local === 1 ? `${ADMISSION_NEW_ID} → ${routeCall}` : local < 4 ? `${ADMISSION_NEW_ID} ← HTTP ${status}` : local < 6 ? `${ADMISSION_LATE_ID} · ${t('at client', '在客户端')}` : local === 6 ? `${ADMISSION_LATE_ID} → ${routeCall}` : `${ADMISSION_LATE_ID} ← HTTP ${status}`}</text>
          <text x="28" y="138" class="tag strong">{responded ? `${respondedD ? `${ADMISSION_NEW_ID} + ${ADMISSION_LATE_ID}` : ADMISSION_NEW_ID} ← HTTP ${status} · ${panel.kind === 'router' ? t('no worker', '不发 worker') : t('no pipeline', '不交 pipeline')}` : t('no error yet', '尚未返回错误')}</text>
          <text x="28" y="155" class="tag">{t('PENDING = ACCEPTED + UNFINISHED', 'PENDING = 已接受但未完成')}</text>
          <text x="28" y="172" class="tag strong">NO FAIL-FAST · pending {pendingTrail}</text>
          <text x="28" y="189" class="tag strong">SHIPPED · FAIL-FAST · pending {ADMISSION_PENDING_INITIAL}</text>
        </g>
        {:else}
        <g data-admission-panel={panel.kind} data-admission-local={local}>
          <rect x={panel.x} y={panel.y} width="325" height="290" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x={panel.x + 14} y={panel.y + 20} class="rowlabel">{panel.title}</text>
          <text x={panel.x + 14} y={panel.y + 40} class="tag">{panel.kind === 'router' ? t('global + service permits = 2 each', '全局 + 服务类别许可各 = 2') : t('max_in_flight = 2 pipeline slots', 'max_in_flight = 2 个 pipeline 槽位')}</text>
          {#each ADMISSION_ACTIVE_IDS as id, i}
            <rect x={panel.x + 16 + i * 148} y={panel.y + 50} width="134" height="28" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={panel.x + 83 + i * 148} y={panel.y + 69} text-anchor="middle" class="mono strong">{id} · {t('active', '处理中')}</text>
          {/each}
          {#each chain.nodes as node, i}
            {#if i > 0}
              {@const previous = chain.nodes[i - 1]}
              <path d="M{previous.x + previous.width} {panel.y + 109} H{node.x}" stroke="var(--gen)" stroke-width="1.5" marker-end="url(#batch-arrow-gen)" opacity={attempted ? 0.75 : 0.25} />
            {/if}
            <rect x={node.x} y={panel.y + 96} width={node.width} height="26" rx="5" fill="var(--bg)" stroke="var(--line)" />
            <text x={node.x + node.width / 2} y={panel.y + 113} text-anchor="middle" class="tag">{node.label}</text>
          {/each}
          <path d="M{chain.boundaryX} {panel.y + 94} V{panel.y + 124}" stroke="var(--gen)" stroke-width="2" stroke-dasharray="3 3" opacity={attempted ? 1 : 0.35} />
          <circle cx={local === 1 || local === 6 ? chain.boundaryX : chain.clientX} cy={panel.y + 86} r="7" fill="var(--gen-soft)" stroke="var(--gen)" opacity={attempted ? 1 : 0.45} />
          <text x={local === 1 || local === 6 ? chain.boundaryX : chain.clientX} y={panel.y + 89} text-anchor="middle" class="mono strong" opacity={attempted ? 1 : 0.45}>{arrivedD ? ADMISSION_LATE_ID : ADMISSION_NEW_ID}</text>
          <text x={panel.x + 162.5} y={panel.y + 137} text-anchor="middle" class="tag">{panel.kind === 'router' ? t('full · before worker dispatch', '满了 · 发往 worker 之前') : t('full · before pipeline submit', '满了 · 交给 pipeline 之前')}</text>
          <text x={panel.x + 16} y={panel.y + 154} class="mono strong">{local < 0 ? `${ADMISSION_NEW_ID} · ${t('waiting', '等待中')}` : local === 0 ? `${ADMISSION_NEW_ID} · ${t('at client', '在客户端')}` : local === 1 ? `${ADMISSION_NEW_ID} → ${routeCall}` : local < 4 ? `${ADMISSION_NEW_ID} ← HTTP ${status}` : local < 6 ? `${ADMISSION_LATE_ID} · ${t('at client', '在客户端')}` : local === 6 ? `${ADMISSION_LATE_ID} → ${routeCall}` : `${ADMISSION_LATE_ID} ← HTTP ${status}`}</text>
          <rect x={panel.x + 16} y={panel.y + 163} width="293" height="34" rx="7" fill={responded ? 'var(--gen-soft)' : 'white'} stroke={responded ? 'var(--gen)' : 'var(--faint)'} stroke-width={responded ? 2 : 1} stroke-dasharray={responded ? '0' : '4 3'} />
          <text x={panel.x + 162.5} y={panel.y + 178} text-anchor="middle" class="mono strong">{responded ? `${respondedD ? `${ADMISSION_NEW_ID} + ${ADMISSION_LATE_ID}` : ADMISSION_NEW_ID} ← HTTP ${status}` : t('no error yet', '尚未返回错误')}</text>
          <text x={panel.x + 162.5} y={panel.y + 191} text-anchor="middle" class="tag">{responded ? (panel.kind === 'router' ? t('not sent to worker', '不发给 worker') : t('no pipeline submit', '不交给 pipeline')) : t('C has not crossed the boundary', 'C 尚未越过边界')}</text>
          <text x={panel.x + 162.5} y={panel.y + 214} text-anchor="middle" class="tag strong">{t('PENDING = ACCEPTED + UNFINISHED', 'PENDING = 已接受但未完成')}</text>
          <rect x={panel.x + 16} y={panel.y + 221} width="140" height="45" rx="6" fill="white" stroke="var(--faint)" stroke-dasharray="4 3" />
          <text x={panel.x + 86} y={panel.y + 236} text-anchor="middle" class="tag">NO FAIL-FAST</text>
          <text x={panel.x + 86} y={panel.y + 256} text-anchor="middle" class="tag strong">pending {pendingTrail}</text>
          <rect x={panel.x + 164} y={panel.y + 221} width="145" height="45" rx="6" fill={responded ? 'var(--gen-soft)' : 'white'} stroke={responded ? 'var(--gen)' : 'var(--faint)'} />
          <text x={panel.x + 236.5} y={panel.y + 236} text-anchor="middle" class="tag">SHIPPED · FAIL-FAST</text>
          <text x={panel.x + 236.5} y={panel.y + 256} text-anchor="middle" class="tag strong">pending {ADMISSION_PENDING_INITIAL}</text>
          <text x={panel.x + 162.5} y={panel.y + 282} text-anchor="middle" class="tag">{panel.kind === 'router' ? t('released on response end (EOF) / error / cancel', '响应结束（EOF）/ 错误 / 取消才还许可') : t('counts only admission-counting requests', '只数计入准入的请求')}</text>
        </g>
        {/if}
        {:else if finalPhone}
        {@const compactY = panel.kind === 'router' ? 72 : 145}
        <g data-admission-compact={panel.kind}>
          <rect x="15" y={compactY} width="270" height="65" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y={compactY + 14} class="tag strong">{panel.kind === 'router' ? t('ROUTER · GLOBAL+SERVICE=2 · BEFORE WORKER', 'ROUTER · 全局+服务=2 · 发往 worker 前') : t('COORDINATOR · max_in_flight=2 · BEFORE PIPELINE', 'COORDINATOR · max_in_flight=2 · 交给 pipeline 前')}</text>
          <text x="28" y={compactY + 29} class="tag">{panel.kind === 'router' ? `${t('client', '客户端')} → Router → worker` : `${t('client', '客户端')} → Router → coordinator → pipeline`}</text>
          <text x="28" y={compactY + 44} class="mono strong">{ADMISSION_NEW_ID} + {ADMISSION_LATE_ID} ← HTTP {status}</text>
          <text x="28" y={compactY + 59} class="tag">{t(`pending: hypothetical ${pendingTrail} · shipped ${ADMISSION_PENDING_INITIAL}`, `pending：假设 ${pendingTrail} · 实际 ${ADMISSION_PENDING_INITIAL}`)}</text>
        </g>
        {/if}
      {/each}
      {#if !phone}
        <text x={W / 2} y="420" text-anchor="middle" class="mono strong">{t(`${ADMISSION_NEW_ID}, then ${ADMISSION_LATE_ID}: ${ADMISSION_ACTIVE_COUNT} active + ${ADMISSION_NEW_COUNT} arrival > ${ADMISSION_TEACHING_LIMIT} cap → ${ADMISSION_FREE_PERMITS} free`, `先到 ${ADMISSION_NEW_ID} 再到 ${ADMISSION_LATE_ID}：${ADMISSION_ACTIVE_COUNT} 条处理中 + ${ADMISSION_NEW_COUNT} 条新到 > 上限 ${ADMISSION_TEACHING_LIMIT} → 空位 ${ADMISSION_FREE_PERMITS}`)}</text>
        <text x={W / 2} y="446" text-anchor="middle" class="tag strong">{t('429 and 503 come from different boundaries; do not interchange them.', '429 与 503 来自不同边界，不能互换。')}</text>
      {/if}
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{t('Next: poll = ask for the next frame · Q = adapter queue', '下一步：poll = 来取下一帧 · Q = adapter 队列')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('HTTP body frame = data chunk · EOF = response end', 'HTTP body frame = 响应数据 · EOF = 响应结束') : t('HTTP body frame = one response data chunk · EOF = response end', 'HTTP body frame = 一段响应数据 · EOF = 响应结束')}</text>
      {:else if scene === 7}
      <text x={phone ? 15 : 20} y={phone ? 16 : 20} class="tag strong">{t('poll = ask for the next frame · Q = adapter queue', 'poll = 来取下一帧 · Q = adapter 队列')}</text>
      <text x={phone ? 15 : 20} y={phone ? 36 : 44} class="tag">{t('start: 1 delivered + 2 upstream', '起点：交付 1 帧，上游还有 2 帧')}</text>
      {#if !phone}<text x="20" y="66" class="tag">{t('thick border = changing panel', '粗边框 = 正在变化的面板')}</text>{/if}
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
          <rect x={panel.x} y={panelY} width={phone ? 270 : 325} height={phone ? (finalPhone ? 60 : 100) : 190} rx="11" fill={panel.kind === 'direct' ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={!phone && !panel.active ? 'var(--line)' : panel.kind === 'direct' ? 'var(--accent)' : 'var(--gen)'} stroke-width={!phone ? (panel.active ? 3 : 1) : 2} />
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
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('The pump is hypothetical; the shipped body adds no queue.', 'body pump 是假设；实际 direct body 不加队列。') : t('The pump is hypothetical; the shipped direct body adds no application queue.', 'body pump 是假设；实际 direct body 不加应用队列。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Next: four judgments before the memory budget.', '下一步：进入显存预算前的四条判断。')}</text>
      {:else if scene === 8}
      <text x={phone ? 15 : 20} y="20" class="tag strong">{t('WHAT THIS CHAPTER LETS YOU JUDGE', '读完本章，你能判断什么')}</text>
      <text x={phone ? 15 : 20} y="42" class="tag">{t('same records from Steps 2–9 · one rule per card', '第 2–9 步的同一份记录 · 每张卡一条判断')}</text>
      {#each recapCards as card, i}
        {@const x = phone ? 15 : i % 2 === 0 ? 20 : 375}
        {@const y = phone ? 56 + i * 59 : i < 2 ? 62 : 184}
        {@const current = phase === i * 2 || phase === i * 2 + 1}
        {@const transformed = phase >= i * 2 + 1}
        {@const line1 = i === 0 ? (transformed ? '3 encode_one → 1 encode_batch' : '3 encode_one calls') : i === 1 ? (transformed ? '2 ready + 2 empty · 0 → 5 ms' : '2 ready + 2 empty · 0 ms') : i === 2 ? '27,000 > 24,000' : transformed ? 'direct 0 polls / Q0' : t('client paused', '客户端暂停')}
        {@const line2 = i === 0 ? (transformed ? 'run_step([A, B])' : 'run_step([A]) + run_step([B])') : i === 1 ? (transformed ? t('still 2 requests', '仍是 2 条请求') : t('collection starts now', '现在收集')) : i === 2 ? (transformed ? 'C deferred · HTTP 429 / 503' : 'C pending') : transformed ? 'hypothetical pump Q2' : t('reading stops', '停止读取')}
        {#if phase >= i * 2}
        <g data-recap-card={i}>
          <rect x={x} y={y} width={phone ? 270 : 325} height={phone ? 51 : 104} rx="10" fill={current ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={current ? 'var(--gen)' : 'var(--accent)'} stroke-width={current ? 2 : 1} />
          <text x={x + 12} y={y + (phone ? 15 : 23)} class="tag strong">{card.title} · {card.step}</text>
          <text x={x + 12} y={y + (phone ? 32 : 53)} class="mono strong">{line1}</text>
          <text x={x + 12} y={y + (phone ? 46 : 79)} class="tag">{line2}</text>
          {#if !phone}<text x={x + 12} y={y + 95} class="tag">{i === 0 ? (transformed ? t('one call serves both', '一次调用服务两条') : t('separate calls', '分开调用')) : i === 1 ? (transformed ? t('teaching wait adds 5 ms', '教学等待增加 5 ms') : t('zero wait starts now', '零等待立即开始')) : i === 2 ? t('count, cost and admission', '条数、成本和准入') : t('no application queue', '不加应用队列')}</text>{/if}
        </g>
        {/if}
      {/each}
      {#if phase >= 8}
        <rect x={phone ? 15 : 20} y={phone ? 296 : 316} width={phone ? 270 : 680} height={phone ? 40 : 62} rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
        <text x={W / 2} y={phone ? 320 : 352} text-anchor="middle" class="mono strong">{t('fresh constructed', '新构造')} A + B · {t('admitted', '已准入')} → weights + KV = ? GB</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Next: weights + KV for admitted requests', '下一章：已准入请求的权重 + KV') : t('Next chapter: fit the admitted requests and loaded weights into one GPU budget.', '下一章：把已准入请求和已加载权重组进一份 GPU 预算。')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  @media (max-width: 900px) {
    .viz :global(.controls .chapter) { box-sizing: border-box; max-width: 110px; padding: 0 0.6rem; }
  }
</style>
