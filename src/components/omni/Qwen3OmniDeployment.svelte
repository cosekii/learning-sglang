<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { OMNI_PARAMS_B } from '../../numbers';
  import {
    QWEN_SESSION_STAGE_PROCESSES,
    QWEN_SESSION_STAGE_COUNT,
    QWEN_SESSION_PROCESS_COUNT,
    QWEN_SESSION_GPU_COUNT,
    QWEN_TEXT_STAGES,
    QWEN_TEXT_STAGE_COUNT,
    QWEN_TEXT_PROCESS_COUNT,
    QWEN_TEXT_GPU_COUNT,
    QWEN_SPEECH_DEFAULT_STAGE_PROCESSES,
    QWEN_SPEECH_DEFAULT_COPY_COUNT,
    QWEN_SPEECH_DEFAULT_GPU_COUNT,
    STREAM_P90_SHARED_S,
    STREAM_P90_ALONE_S,
    STREAM_P90_SHARED_RUNS_S,
    STREAM_P90_ALONE_RUNS_S,
    STREAM_E2E_P50_SHARED_S,
    STREAM_E2E_P50_ALONE_S,
    STREAM_E2E_P50_SHARED_RUNS_S,
    STREAM_E2E_P50_ALONE_RUNS_S,
    STREAM_E2E_RULER_S,
    QWEN_PLACEMENT_CONCURRENCY,
    QWEN_MEASURED_THINKER_GPU_IDS,
    QWEN_MEASURED_THINKER_TP_SIZE,
    QWEN_MEASURED_CODE2WAV_GPU_ID,
    QWEN_MEASURED_SHARED_TALKER_GPU_ID,
    QWEN_MEASURED_ISOLATED_TALKER_GPU_ID,
    QWEN_SINGLE_STREAM_TTFA_SHARED_RUNS_S,
    QWEN_SINGLE_STREAM_TTFA_ALONE_RUNS_S,
    QWEN_SINGLE_STREAM_TTFA_SHARED_S,
    QWEN_SINGLE_STREAM_TTFA_ALONE_S,
    QWEN_SINGLE_STREAM_TTFA_ALONE_INDEX,
    QWEN_SINGLE_STREAM_E2E_SHARED_INDEX,
    QWEN_SINGLE_STREAM_E2E_ALONE_INDEX_RANGE,
    QWEN_SINGLE_STREAM_INDEX_RULER,
    COLOCATED_STAGE_SHARES,
    COLOCATED_USED_PERCENT,
    COLOCATED_FREE_PERCENT,
    QWEN_THINKER_ENCODER_RESERVE_PERCENT,
    QWEN_THINKER_EFFECTIVE_AR_PERCENT,
    QWEN_BF16_BITS_PER_WEIGHT,
    QWEN_FP8_BITS_PER_WEIGHT,
    QWEN_INT4_BITS_PER_WEIGHT,
    QWEN_INT4_GROUP_SIZE,
    QWEN_SPEECH_REPLICA2_COUNT,
    QWEN_TALKER_MAX_RUNNING_REQUESTS,
    QWEN_REPLICA2_CODEC_STATE_SLOTS,
    QWEN_STREAM_LEFT_CONTEXT_FRAMES,
    QWEN_POOL_FULL_EXAMPLE_EMITTED_FRAMES,
    QWEN_POOL_FULL_EXAMPLE_CONTEXT_FRAMES,
    QWEN_POOL_FULL_EXAMPLE_INPUT_FRAMES,
    QWEN_WARMUP_AUDIO_SECONDS,
    QWEN_WARMUP_MAX_NEW_TOKENS,
    QWEN_BENCH_REPEATS,
    QWEN_EXAMPLE_UNALLOCATED_TALKER_SLOTS,
    QWEN_VIDEO_TEST_CARD_GB,
    QWEN_VIDEO_TEST_THINKER_PARAMS_B,
    QWEN_VIDEO_TEST_WEIGHT_BYTES,
    QWEN_VIDEO_TEST_THINKER_WEIGHT_GB,
    QWEN_VIDEO_TEST_MAX_TOKENS,
    QWEN_VIDEO_TEST_CURRENT_MAX_TOKENS,
    QWEN_VIDEO_TEST_KV_LAYERS,
    QWEN_VIDEO_TEST_KV_HEADS,
    QWEN_VIDEO_TEST_KV_HEAD_DIM,
    QWEN_VIDEO_TEST_KV_LAYOUT_BYTES_PER_TOKEN,
    QWEN_VIDEO_TEST_KV_KB_PER_TOKEN,
    QWEN_VIDEO_TEST_KB_PER_GB,
    QWEN_VIDEO_TEST_KV_GB,
    QWEN_VIDEO_TEST_CURRENT_KV_GB,
    QWEN_VIDEO_TEST_ENCODER_RESERVE_GB,
    QWEN_VIDEO_TEST_OTHER_STAGES_GB,
    QWEN_VIDEO_TEST_HELD_BACK_GB,
    QWEN_VIDEO_TEST_TALKER_GB,
    QWEN_VIDEO_TEST_BEFORE_KV_GB,
    QWEN_VIDEO_TEST_TOTAL_GB,
    QWEN_VIDEO_TEST_OVERFLOW_GB,
    QWEN_VIDEO_TEST_WITHOUT_TALKER_GB,
    QWEN_VIDEO_TEST_CURRENT_TOTAL_GB,
    QWEN_VIDEO_TEST_CURRENT_OVERFLOW_GB,
    QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB,
    QWEN_VIDEO_TEST_KV_REDUCTION_GB,
    QWEN_VIDEO_TEST_FIXED_FREE_GB,
    QWEN_STREAM_CHUNK_FRAMES,
    QWEN_STREAM_FRAME_MS,
    QWEN_STREAM_CHUNK_MS,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const [thinkerRank0Gpu, thinkerRank1Gpu] = QWEN_MEASURED_THINKER_GPU_IDS;
  const measuredTp = `TP${QWEN_MEASURED_THINKER_TP_SIZE}`;
  const steps = [{
    caption: 'One image-and-audio request produces text through six stages in one process. Text-only limits output, not input.',
    captionZh: '同一条图像＋声音请求经过 6 个 stage，在同一进程输出文字。text-only 只限定输出，不限定输入。',
  }, {
    caption: 'One request joins inputs at mm_aggregate or inside thinker. Audio output adds talker and code2wav.',
    captionZh: '同一条请求在 mm_aggregate 或 thinker 内汇合输入。要声音才新增 talker 和 code2wav。',
  }, {
    caption: `${measuredTp}: two processes, one thinker on GPUs ${thinkerRank0Gpu} and ${thinkerRank1Gpu}; talker moves to GPU ${QWEN_MEASURED_ISOLATED_TALKER_GPU_ID}. Each workload uses one labelled ruler; Step 10's TP1 start needs new measurements.`,
    captionZh: `${measuredTp}：两个进程在 GPU ${thinkerRank0Gpu}、${thinkerRank1Gpu} 跑一个 thinker；talker 移到 GPU ${QWEN_MEASURED_ISOLATED_TALKER_GPU_ID}。两种负载各用一把尺；第 10 步 TP1 必须重测。`,
  }, {
    caption: 'AR means auto-regressive: each new token or code uses earlier ones. Every share uses the whole H100; thinker 78% minus 5 points leaves 73% for AR.',
    captionZh: 'AR 是 auto-regressive：新 token 或 code 都读前面的，份额都按整张 H100 算。78% 减 5 个百分点，AR 得 73%。',
  }, {
    caption: `Constructed lower bound: ${QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB.toFixed(1)} − ${QWEN_VIDEO_TEST_CARD_GB} = ${(QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB - QWEN_VIDEO_TEST_CARD_GB).toFixed(1)} GB over; two-GPU default does not fit. Capping context at ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} leaves ${QWEN_VIDEO_TEST_WITHOUT_TALKER_GB.toFixed(6)} GB and ${QWEN_VIDEO_TEST_FIXED_FREE_GB.toFixed(6)} GB free.`,
    captionZh: `构造下限：${QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB.toFixed(1)} − ${QWEN_VIDEO_TEST_CARD_GB} = ${(QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB - QWEN_VIDEO_TEST_CARD_GB).toFixed(1)} GB，默认两卡仍超出。context 降到 ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} 后得到 ${QWEN_VIDEO_TEST_WITHOUT_TALKER_GB.toFixed(6)} GB，空余 ${QWEN_VIDEO_TEST_FIXED_FREE_GB.toFixed(6)} GB。`,
  }, {
    caption: 'BF16 uses 16 bits. INT4 quantizes only thinker layers; talker and code2wav stay BF16.',
    captionZh: 'BF16 用 16 bit。INT4 只量化 thinker 层；talker 和 code2wav 仍用 BF16。',
  }, {
    caption: 'Replica2 adds a second talker and code2wav pair. Each talker keeps its 32-request running cap.',
    captionZh: 'replica2 增加第二对 talker 和 code2wav。每个 talker 仍最多同时处理 32 个请求。',
  }, {
    caption: 'Two talkers make each code2wav process reserve 64 slots. A full pool keeps the stream, rereads 25+10 frames, and emits only 10.',
    captionZh: '每个 code2wav 按两个 talker 预留 64 位。池满不拒请求：旧 25＋新 10 帧入，只发新 10 帧。',
  }, {
    caption: 'Launch the replica2 config, then finish two warmups in order. A/B starts after readiness and records client time and listener stalls.',
    captionZh: '先启动 replica2 配置，再依次跑完两个预热请求。readiness 通过后，A/B 分别记录客户端耗时和听者卡顿。',
  }, {
    caption: `Plan both checkpoints' checks, then fill ${QWEN_BENCH_REPEATS} NOT-RUN templates per arm. Empty real records cannot choose a winner.`,
    captionZh: `先列两种 checkpoint 的检查，再各填 ${QWEN_BENCH_REPEATS} 份未运行记录模板。真实记录为空，不能选赢家。`,
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? [256, 288, 325, 290, 290, 290, 290, 290, 290, 254][step] : [560, 600, 700, 480, 560, 600, 580, 650, 650, 680][step]);
  const budgetSegments = [
    ...COLOCATED_STAGE_SHARES.flatMap((stage) => stage.name === 'thinker' ? [
      { name: 'thinker AR', percent: QWEN_THINKER_EFFECTIVE_AR_PERCENT, kind: 'stage' },
      { name: 'encoder reserve', percent: QWEN_THINKER_ENCODER_RESERVE_PERCENT, kind: 'reserve' },
    ] : [{ name: stage.name, percent: stage.percent, kind: 'stage' }]),
    { name: 'outside fractions', percent: COLOCATED_FREE_PERCENT, kind: 'outside' },
  ];
  const declaredBudgetSegments = [
    ...COLOCATED_STAGE_SHARES.map((stage) => ({ name: stage.name, percent: stage.percent, kind: 'stage' })),
    { name: 'outside fractions', percent: COLOCATED_FREE_PERCENT, kind: 'outside' },
  ];
  const budgetDetails: Record<string, { en: string; zh: string; phoneName: string; phoneEn: string; phoneZh: string }> = {
    image_encoder: { en: 'image weights + working memory', zh: '图像 encoder 权重 + 工作显存', phoneName: 'image', phoneEn: 'weights + work', phoneZh: '权重 + 工作显存' },
    audio_encoder: { en: 'audio weights + working memory', zh: '声音 encoder 权重 + 工作显存', phoneName: 'audio', phoneEn: 'weights + work', phoneZh: '权重 + 工作显存' },
    'thinker AR': { en: 'weights + working memory + KV · no measured split', zh: '权重 + 工作显存 + KV · 未实测拆分', phoneName: 'AR-stage', phoneEn: 'weights+work+KV · no GB split', phoneZh: '权重+工作显存+KV · 无 GB 拆分' },
    'encoder reserve': { en: 'encoder work outside AR · separate from both 2% stages', zh: 'AR 之外的 encoder 工作 · 不同于两个 2% stage', phoneName: 'reserve', phoneEn: 'outside AR · not the 2% stages', phoneZh: 'AR 外工作 · 不同于两个 2%' },
    talker_ar: { en: 'speech-code weights + working memory + KV', zh: '声音 code 权重 + 工作显存 + KV', phoneName: 'talker', phoneEn: 'code weights+work+KV', phoneZh: 'code 权重+工作显存+KV' },
    code2wav: { en: 'codec weights + working memory', zh: 'codec 权重 + 工作显存', phoneName: 'codec', phoneEn: 'weights + work', phoneZh: '权重 + 工作显存' },
    'outside fractions': { en: 'no declared stage content · not measured free memory', zh: '没有 stage 申报内容 · 不是实测空闲显存', phoneName: 'outside', phoneEn: 'undeclared · not measured free', phoneZh: '未申报 · 不是实测空闲' },
  };
  const budgetX = (index: number, width: number, segments = budgetSegments) => segments.slice(0, index).reduce((sum, segment) => sum + segment.percent, 0) * width / 100;
  const precisionComponents = [
    { name: 'thinker + output layer', nameZh: 'thinker＋输出层', phoneName: 'thinker + output', phoneNameZh: 'thinker＋输出', params: OMNI_PARAMS_B.thinker, fp8: 'selected', fp8Zh: '选定权重', int4: 'thinker layers*', int4Zh: 'thinker 层*' },
    { name: 'talker + code predictor', nameZh: 'talker＋code predictor', phoneName: 'talker + predictor', phoneNameZh: 'talker＋predictor', params: OMNI_PARAMS_B.talker, fp8: 'selected', fp8Zh: '选定权重', int4: 'BF16', int4Zh: 'BF16' },
    { name: 'output + per-token number lists + number rescaling + gate', nameZh: '输出＋每个 token 的数列＋数值缩放＋gate', phoneName: 'output + per-token number lists + number rescaling + gate', phoneNameZh: '输出＋每个 token 的数列＋数值缩放＋gate', params: null, fp8: 'excluded', fp8Zh: '未量化', int4: 'mixed', int4Zh: '混合格式' },
    { name: 'audio encoder', nameZh: '声音 encoder', phoneName: 'audio encoder', phoneNameZh: '声音 encoder', params: OMNI_PARAMS_B.audio, fp8: 'excluded', fp8Zh: '未量化', int4: 'BF16', int4Zh: 'BF16' },
    { name: 'image encoder', nameZh: '图像 encoder', phoneName: 'image encoder', phoneNameZh: '图像 encoder', params: OMNI_PARAMS_B.vision, fp8: 'excluded', fp8Zh: '未量化', int4: 'BF16', int4Zh: 'BF16' },
    { name: 'code2wav', nameZh: 'code2wav', phoneName: 'code2wav', phoneNameZh: 'code2wav', params: OMNI_PARAMS_B.code2wav, fp8: 'excluded', fp8Zh: '未量化', int4: 'BF16', int4Zh: 'BF16' },
  ];
  const isCpuStage = (name: string) => name === 'preprocessing' || name === 'decode';
  const speechGpu0 = QWEN_SPEECH_DEFAULT_STAGE_PROCESSES.filter((stage) => stage.gpu === 0);
  const speechGpu1 = QWEN_SPEECH_DEFAULT_STAGE_PROCESSES.filter((stage) => stage.gpu === 1);
  const speechThinkerGpu = QWEN_SPEECH_DEFAULT_STAGE_PROCESSES.find(({ stage }) => stage === 'thinker')!.gpu;
  const speechTalkerGpu = QWEN_SPEECH_DEFAULT_STAGE_PROCESSES.find(({ stage }) => stage === 'talker_ar')!.gpu;
  const sessionGpuStageCount = QWEN_SESSION_STAGE_PROCESSES.filter(({ gpu }) => gpu !== null).length;
  const sessionCpuStageCount = QWEN_SESSION_STAGE_COUNT - sessionGpuStageCount;
  const textGpuStageCount = QWEN_TEXT_STAGES.filter((stage) => !isCpuStage(stage)).length;
  const textCpuStageCount = QWEN_TEXT_STAGE_COUNT - textGpuStageCount;
  const speechCpuStageCount = QWEN_SPEECH_DEFAULT_STAGE_PROCESSES.filter(({ gpu }) => gpu === null).length;
  const textRequestStages = [
    { name: 'preprocessing', duty: 'prepare the request', dutyZh: '准备请求', phoneDuty: 'prepare', phoneDutyZh: '准备', at: 1 },
    { name: 'image_encoder', duty: 'image → features', dutyZh: '图像 → 特征', phoneDuty: 'features', phoneDutyZh: '特征', at: 1 },
    { name: 'audio_encoder', duty: 'sound → features', dutyZh: '声音 → 特征', phoneDuty: 'features', phoneDutyZh: '特征', at: 1 },
    { name: 'mm_aggregate', duty: 'join the features', dutyZh: '汇合特征', phoneDuty: 'join', phoneDutyZh: '汇合', at: 2 },
    { name: 'thinker', duty: 'write answer tokens', dutyZh: '写出回答 token', phoneDuty: 'answer', phoneDutyZh: '回答', at: 3 },
    { name: 'decode', duty: 'tokens → text', dutyZh: 'token → 文字', phoneDuty: 'text', phoneDutyZh: '文字', at: 3 },
  ];
  const profileComparisons = [
    {
      id: 'speech', at: 5,
      title: 'DEFAULT SPEECH HTTP', titleZh: '默认语音 HTTP',
      summary: 'text + sound output', summaryZh: '输出文字 + 声音',
      rows: [
        { en: 'preprocessing · prepare the request', zh: 'preprocessing · 准备请求' },
        { en: '2 encoders · image/sound → features', zh: '2 个 encoders · 图像/声音 → 特征' },
        { en: 'thinker · joins input + writes tokens', zh: 'thinker · 汇合输入并写 token' },
        { en: 'decode · tokens → text', zh: 'decode · token → 文字' },
        { en: 'talker_ar · write sound codes', zh: 'talker_ar · 写声音 codes' },
        { en: 'code2wav · codes → sound', zh: 'code2wav · codes → 声音' },
        { en: `${speechGpu0.length}+${speechGpu1.length}+${speechCpuStageCount}=${QWEN_SPEECH_DEFAULT_COPY_COUNT} stages · ${QWEN_SPEECH_DEFAULT_COPY_COUNT} processes`, zh: `${speechGpu0.length}+${speechGpu1.length}+${speechCpuStageCount}=${QWEN_SPEECH_DEFAULT_COPY_COUNT} 个 stage · ${QWEN_SPEECH_DEFAULT_COPY_COUNT} 个进程`, strong: true },
        { en: `${QWEN_SPEECH_DEFAULT_GPU_COUNT} GPUs · one process per stage`, zh: `${QWEN_SPEECH_DEFAULT_GPU_COUNT} 张卡 · 每个 stage 一个进程`, strong: true },
      ],
      phoneRows: [
        { en: `${QWEN_SPEECH_DEFAULT_COPY_COUNT} stages · ${QWEN_SPEECH_DEFAULT_COPY_COUNT} proc. · ${QWEN_SPEECH_DEFAULT_GPU_COUNT} GPUs`, zh: `${QWEN_SPEECH_DEFAULT_COPY_COUNT} stage · ${QWEN_SPEECH_DEFAULT_COPY_COUNT} 进程 · ${QWEN_SPEECH_DEFAULT_GPU_COUNT} 卡` },
        { en: 'prep + encode → features', zh: '准备 + 编码 → 特征' },
        { en: 'thinker joins + tokens', zh: 'thinker 汇合 + 回答 token' },
        { en: 'decode text · talker codes', zh: 'decode 文字 · talker codes' },
        { en: 'code2wav → sound', zh: 'code2wav → 声音' },
      ],
    },
    {
      id: 'realtime', at: 6,
      title: 'SHARED REALTIME · Ch. 12', titleZh: '共享 REALTIME · 第 12 章',
      summary: 'session clocks stay here', summaryZh: '两类 session 时钟留在这里',
      rows: [
        { en: 'dialog · session control', zh: 'dialog · 控制 session' },
        { en: 'preprocessing · prepare the request', zh: 'preprocessing · 准备请求' },
        { en: '2 encoders · image/sound → features', zh: '2 个 encoders · 图像/声音 → 特征' },
        { en: 'thinker · write answer tokens', zh: 'thinker · 写回答 token' },
        { en: 'talker_ar · write sound codes', zh: 'talker_ar · 写声音 codes' },
        { en: 'code2wav · codes → sound', zh: 'code2wav · codes → 声音' },
        { en: `${sessionGpuStageCount}+${sessionCpuStageCount}=${QWEN_SESSION_STAGE_COUNT} stages · ${QWEN_SESSION_PROCESS_COUNT} processes · ${QWEN_SESSION_GPU_COUNT} GPU`, zh: `${sessionGpuStageCount}+${sessionCpuStageCount}=${QWEN_SESSION_STAGE_COUNT} 个 stage · ${QWEN_SESSION_PROCESS_COUNT} 个进程 · ${QWEN_SESSION_GPU_COUNT} 张卡`, strong: true },
        { en: 'max_sessions = required session cap', zh: 'max_sessions = 必填 session 上限' },
        { en: 'no decode · Ch. 12 clocks', zh: '没有 decode · 第 12 章两类时钟', strong: true },
      ],
      phoneRows: [
        { en: `${QWEN_SESSION_STAGE_COUNT} stages · ${QWEN_SESSION_PROCESS_COUNT} proc. · ${QWEN_SESSION_GPU_COUNT} GPU`, zh: `${QWEN_SESSION_STAGE_COUNT} stage · ${QWEN_SESSION_PROCESS_COUNT} 进程 · ${QWEN_SESSION_GPU_COUNT} 卡` },
        { en: 'dialog · session control', zh: 'dialog · 控制 session' },
        { en: 'prep + encode → features', zh: '准备 + 编码 → 特征' },
        { en: 'thinker tokens · talker codes', zh: 'thinker token · talker codes' },
        { en: 'code2wav sound · Ch. 12', zh: 'code2wav 声音 · 第 12 章' },
      ],
    },
  ];
  const videoMemoryExamples = [
    {
      kind: 'default',
      label: 'CURRENT DEFAULT', labelZh: '当前默认',
      tokens: QWEN_VIDEO_TEST_CURRENT_MAX_TOKENS,
      kv: QWEN_VIDEO_TEST_CURRENT_KV_GB,
      total: QWEN_VIDEO_TEST_CURRENT_TOTAL_GB,
      overflow: QWEN_VIDEO_TEST_CURRENT_OVERFLOW_GB,
      remaining: QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB,
    },
    {
      kind: 'fix',
      label: 'CHOSEN FIX', labelZh: '选择的修复',
      tokens: QWEN_VIDEO_TEST_MAX_TOKENS,
      kv: QWEN_VIDEO_TEST_KV_GB,
      total: QWEN_VIDEO_TEST_TOTAL_GB,
      overflow: QWEN_VIDEO_TEST_OVERFLOW_GB,
      remaining: QWEN_VIDEO_TEST_WITHOUT_TALKER_GB,
    },
  ];

  const placementTimelines = [
    {
      id: 'shared', name: 'shared', nameZh: '共用',
      firstRuns: STREAM_P90_SHARED_RUNS_S, endRuns: STREAM_E2E_P50_SHARED_RUNS_S,
      first: STREAM_P90_SHARED_S, end: STREAM_E2E_P50_SHARED_S,
    },
    {
      id: 'alone', name: 'isolated', nameZh: '独占',
      firstRuns: STREAM_P90_ALONE_RUNS_S, endRuns: STREAM_E2E_P50_ALONE_RUNS_S,
      first: STREAM_P90_ALONE_S, end: STREAM_E2E_P50_ALONE_S,
    },
  ];
  const singleStreamComparisons = [
    {
      id: 'first', label: 'first audio', labelZh: '首音',
      aloneMin: QWEN_SINGLE_STREAM_TTFA_ALONE_INDEX, aloneMax: QWEN_SINGLE_STREAM_TTFA_ALONE_INDEX,
    },
    {
      id: 'end', label: 'request end', labelZh: '请求结束',
      aloneMin: QWEN_SINGLE_STREAM_E2E_ALONE_INDEX_RANGE[0], aloneMax: QWEN_SINGLE_STREAM_E2E_ALONE_INDEX_RANGE[1],
    },
  ];
  const timelineX = (seconds: number, width: number) => seconds / STREAM_E2E_RULER_S * width;
  const singleStreamIndexX = (index: number, width: number) => index / QWEN_SINGLE_STREAM_INDEX_RULER * width;

  const axes = [
    { label: '1 of 5 · route', labelZh: '1/5 · 输出路线', steps: 'Step 2', stepsZh: '第 2 步', detail: 'text or text + sound', detailZh: '文字，或文字 + 声音' },
    { label: '2 of 5 · placement', labelZh: '2/5 · 摆卡', steps: 'Steps 3–5', stepsZh: '第 3–5 步', detail: 'talker GPU · one-card shares', detailZh: 'talker 摆卡 · 单卡份额' },
    { label: '3 of 5 · precision', labelZh: '3/5 · 精度', steps: 'Step 6', stepsZh: '第 6 步', detail: 'BF16 · FP8 · INT4', detailZh: 'BF16 · FP8 · INT4' },
    { label: '4 of 5 · capacity', labelZh: '4/5 · 容量', steps: 'Steps 7–8', stepsZh: '第 7–8 步', detail: 'running caps · codec slots', detailZh: '运行上限 · codec 状态位' },
    { label: '5 of 5 · evidence', labelZh: '5/5 · 证据', steps: 'Steps 9–10', stepsZh: '第 9–10 步', detail: 'readiness · A/B records', detailZh: 'readiness · A/B 记录' },
  ];

  const precisionRequestIds = Array.from({ length: QWEN_PLACEMENT_CONCURRENCY }, (_, index) => `R${index}`);
  const precisionRequestRange = `${precisionRequestIds[0]}…${precisionRequestIds[precisionRequestIds.length - 1]}`;

  // Each scene builds its own objects and numbers, then holds the finished state.
  const PHASE_COUNTS = [7, 5, 6, 3, 5, 4, 3, 8, 8, 8];
  const NO_LOOP_BADGE_STEPS = new Set([1, 6, 7, 8]);
  const PHASE_MS = 1100, REST_MS = 2500;
  let phase = $state(0);
  let reducedMotion = $state(false);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reducedMotion = reduce;
    if (reduce) { phase = count - 1; return; }
    const ms = count * PHASE_MS + REST_MS;
    let raf = 0, t0 = 0;
    const tick = (now: number) => {
      if (!t0 || now - t0 >= ms) { t0 = now; nextLap(ms); }
      phase = Math.min(count - 1, Math.floor((now - t0) / PHASE_MS));
      raf = requestAnimationFrame(tick);
    };
    phase = 0;
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} style:--small-desktop={step === 9 || step === 2 ? '14px' : H > 600 ? '13px' : '12px'} style:--small-desktop-footnote={step === 9 ? '13.2px' : step === 2 ? '14px' : H > 600 ? '13px' : '12px'}>
      {#if step === 0}
        <text x={phone ? 15 : 20} y={phone ? 16 : 24} class="rowlabel">{t(phone ? 'ONE REQUEST · STAGES' : 'ONE REQUEST · STAGES BEFORE PROCESS COUNTS', phone ? '一条请求 · 先看 STAGE' : '一条请求 · 先看 STAGE，再数进程')}</text>
        <text x={phone ? 15 : 20} y={phone ? 32 : 49} class="tag">{phone ? t('stage = one job · process = program running stages', 'stage = 一件工作 · process = 运行 stage 的程序') : t('stage = one request job · process = the program that runs stages', 'stage = 请求中的一件工作 · process = 运行这些工作的程序')}</text>
        <text x={phone ? 15 : 20} y={phone ? 48 : 72} class="tag strong">{t('constructed R: image + audio + question → text only', '构造请求 R：图像＋声音＋问题 → 只输出文字')}</text>
        {#if !phone}
          <rect x="20" y="85" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="36" y="95" class="tag">{t("blue = Ch. 12's shared realtime handoff · shown last", '蓝 = 第 12 章交来的共享 realtime · 最后出现')}</text>
        {/if}
        {@const textY = phone ? 52 : 120}
        <g data-profile="text">
          <rect x={phone ? 15 : 20} y={textY} width={phone ? 270 : 216} height={phone ? 108 : 370} rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 25 : 32} y={textY + (phone ? 13 : 25)} class={phone ? 'profile-title' : 'rowlabel'}>{t('TEXT-ONLY HTTP · REQUEST R', '纯文字 HTTP · 请求 R')}</text>
          <text x={phone ? 25 : 32} y={textY + (phone ? 26 : 48)} class={phone ? 'route strong' : 'tag strong'}>{t('image + audio + question → text', '图像＋声音＋问题 → 文字')}</text>
          {#each textRequestStages as stage, j}
            <g data-request-stage={stage.name} opacity={phase >= stage.at ? 1 : 0.08} style="transition: opacity 450ms">
              {#if phone}
                <text x={25 + (j % 2) * 130} y={textY + 42 + Math.floor(j / 2) * 16} class="route">{stage.name} · {t(stage.phoneDuty, stage.phoneDutyZh)}</text>
              {:else}
                <text x="32" y={textY + 75 + j * 38} class="mono strong">{stage.name}</text>
                <text x="32" y={textY + 92 + j * 38} class="tag">{t(stage.duty, stage.dutyZh)}</text>
              {/if}
            </g>
          {/each}
          <g opacity={phase >= 4 ? 1 : 0.08} style="transition: opacity 450ms">
            <text x={phone ? 25 : 32} y={textY + (phone ? 91 : 326)} class={phone ? 'route strong' : 'tag strong'}>{phone ? t(`${QWEN_TEXT_STAGE_COUNT} stages · ${QWEN_TEXT_PROCESS_COUNT} process: pipeline`, `${QWEN_TEXT_STAGE_COUNT} stage · ${QWEN_TEXT_PROCESS_COUNT} 进程: pipeline`) : t(`${textGpuStageCount}+${textCpuStageCount}=${QWEN_TEXT_STAGE_COUNT} stages · ${QWEN_TEXT_PROCESS_COUNT} process: pipeline`, `${textGpuStageCount}+${textCpuStageCount}=${QWEN_TEXT_STAGE_COUNT} 个 stage · ${QWEN_TEXT_PROCESS_COUNT} 个进程: pipeline`)}</text>
            <text x={phone ? 25 : 32} y={textY + (phone ? 105 : 349)} class={phone ? 'route' : 'tag'}>{t(phone ? 'text-only output · image+audio+text in' : `${QWEN_TEXT_GPU_COUNT} GPU · text-only output · any input modality`, phone ? '只输出文字 · 可输入图像+声音+文字' : `${QWEN_TEXT_GPU_COUNT} 张卡 · 只限定输出 · 输入可为多模态`)}</text>
          </g>
        </g>
        {#each profileComparisons as profile, i}
          {@const x = phone ? 15 + i * 140 : 252 + i * 232}
          {@const y = phone ? 164 : 120}
          <g data-profile={profile.id} opacity={phase >= profile.at ? 1 : 0.08} style="transition: opacity 450ms">
            <rect {x} {y} width={phone ? 130 : 216} height={phone ? 88 : 370} rx="12" fill={profile.id === 'realtime' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={profile.id === 'realtime' ? 'var(--accent)' : 'var(--line)'} />
            <text x={x + (phone ? 7 : 12)} y={y + (phone ? 12 : 25)} class={phone ? 'profile-title' : 'rowlabel'}>{phone ? t(profile.id === 'speech' ? 'SPEECH HTTP' : 'REALTIME · no decode', profile.id === 'speech' ? '语音 HTTP' : 'REALTIME · 无 decode') : t(profile.title, profile.titleZh)}</text>
            {#if !phone}
              <text x={x + 12} y={y + 48} class="tag strong">{t(profile.summary, profile.summaryZh)}</text>
            {/if}
            {#each (phone ? profile.phoneRows : profile.rows) as row, j}
              <text data-profile-row={j} x={x + (phone ? 7 : 12)} y={y + (phone ? 24 : 72) + j * (phone ? 15 : 31)} class={row.strong ? (phone ? 'profile-title strong' : 'tag strong') : (phone ? 'profile-title' : 'tag')}>{t(row.en, row.zh)}</text>
            {/each}
          </g>
        {/each}
        {#if !phone}
          <text x={W / 2} y={H - 50} text-anchor="middle" class="tag strong" opacity={phase >= 6 ? 1 : 0.08} style="transition: opacity 350ms">{t('Next: HTTP request routes; Ch. 12 clocks stay with shared realtime.', '下一步看 HTTP 请求路线；两类时钟仍属于共享 realtime。')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('The shared session has dialog and no decode; default speech has decode and no dialog.', '共享 session 有 dialog、没有 decode；默认语音有 decode、没有 dialog。')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Stage processes only; the HTTP server and coordinator are not counted.', '只数 stage 进程，不数 HTTP server 和 coordinator。')}</text>
        {/if}
      {:else if step === 1}
        <defs>
          <marker id="qwen-input-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 z" fill="var(--accent)" /></marker>
          <marker id="qwen-audio-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto"><path d="M0,0 L7,3.5 L0,7 z" fill="var(--gen)" /></marker>
        </defs>
        <text x={phone ? 15 : 20} y="24" class="rowlabel">{t(phase < 2 ? phone ? '1/5 · FIVE CHOICES' : '1 of 5 · MAP THE FIVE DEPLOYMENT CHOICES' : phone ? '1/5 · INPUTS → OUTPUTS' : '1 of 5 · ROUTE · JOIN INPUTS, THEN CHOOSE OUTPUTS', phase < 2 ? '1/5 · 五个部署选择' : '1/5 · 输出路线 · 输入 → 输出')}</text>
        <text x={phone ? 15 : 20} y="49" class="tag">modalities = {t('the output kinds you ask for', '你要求的输出种类')}</text>
        <line x1={phone ? 15 : 20} y1="68" x2={phone ? 27 : 32} y2="68" stroke="var(--accent)" stroke-width="2" />
        <text x={phone ? 32 : 38} y="72" class="tag">{t('active', '活跃')}</text>
        <line x1={phone ? 82 : 100} y1="68" x2={phone ? 94 : 112} y2="68" stroke="var(--gen)" stroke-width="2" />
        <text x={phone ? 99 : 118} y="72" class="tag">{t('new with audio', '要声音才新增')}</text>
        {#if phase < 2}
          {#each axes as axis, i}
            {@const x = phone ? 15 : 20}
            {@const y = (phone ? 86 : 120) + i * (phone ? 38 : 75)}
            {@const w = phone ? 270 : 680}
            <rect {x} {y} width={w} height={phone ? 34 : 62} rx="9" fill={i === 0 && phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={i === 0 && phase >= 1 ? 'var(--accent)' : 'var(--line)'} opacity={phase === 0 || i === 0 ? 1 : 0.25} style="transition: opacity 350ms, fill 350ms" />
            <text x={x + 14} y={y + (phone ? 13 : 26)} class="tag strong" opacity={phase === 0 || i === 0 ? 1 : 0.25}>{t(axis.label, axis.labelZh)}</text>
            {#if !phone}<text x={x + w - 14} y={y + 26} text-anchor="end" class="tag" opacity={phase === 0 || i === 0 ? 1 : 0.25}>{t(axis.steps, axis.stepsZh)}</text>{/if}
            <text x={x + 14} y={y + (phone ? 27 : 49)} class="tag" opacity={phase === 0 || i === 0 ? 1 : 0.25}>{t(axis.detail, axis.detailZh)}</text>
          {/each}
        {:else}
          <text x={phone ? 15 : 20} y="86" class="tag strong">{t('same constructed R · text + image + audio input', '同一条构造请求 R · 输入文字＋图像＋声音')}</text>
          {#if !phone}
            <text x="20" y="112" class="tag">{t('text-only: mm_aggregate waits + merges · speech: thinker owns the same merge', '纯文字：mm_aggregate 等待并汇合 · 语音：thinker 负责同一个汇合')}</text>
            <g data-route-panel="text" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 450ms">
              <rect x="20" y="122" width="680" height="205" rx="11" fill="var(--bg)" stroke="var(--line)" />
              <text x="34" y="144" class="tag strong">{t('TEXT-ONLY SERVER · alternative A', '纯文字服务器 · 部署 A')}</text>
              <text x="34" y="166" class="tag">same R · modalities=["text"]</text>
              {#each ['preprocessing', 'image_encoder', 'audio_encoder'] as name, i}
                <text x="34" y={198 + i * 26} class="mono">{name}</text>
                <path data-input-edge={name} data-target="mm_aggregate" d={`M 165 ${194 + i * 26} L 290 ${207 + i * 8}`} stroke="var(--accent)" stroke-width="1.5" marker-end="url(#qwen-input-arrow)" />
              {/each}
              <rect data-join-owner="mm_aggregate" x="290" y="190" width="160" height="52" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="370" y="211" text-anchor="middle" class="mono strong">mm_aggregate</text>
              <text x="370" y="228" text-anchor="middle" class="tag">{t('wait + merge', '等待 + 汇合')}</text>
              <path data-join-to-thinker d="M 370 242 L 370 260" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#qwen-input-arrow)" />
              <rect x="290" y="260" width="160" height="40" rx="8" fill="var(--bg)" stroke="var(--accent)" />
              <text x="370" y="285" text-anchor="middle" class="mono strong">thinker</text>
              <path data-output-edge="decode" d="M 450 280 L 500 280" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#qwen-input-arrow)" />
              <rect x="500" y="260" width="160" height="40" rx="8" fill="var(--bg)" stroke="var(--accent)" />
              <text x="580" y="285" text-anchor="middle" class="mono strong">decode → {t('text', '文字')}</text>
              <text x="34" y="316" class="tag">{t('talker_ar + code2wav: not loaded', '不加载 talker_ar + code2wav')}</text>
            </g>
            <g data-route-panel="speech" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 450ms">
              <rect x="20" y="337" width="680" height="215" rx="11" fill="var(--bg)" stroke="var(--line)" />
              <text x="34" y="359" class="tag strong">{t('SPEECH SERVER · alternative B · same R', '语音服务器 · 部署 B · 同一条 R')}</text>
              <text x="34" y="381" class="tag">modalities={phase >= 4 ? '["text","audio"]' : '["text"]'}</text>
              {#each ['preprocessing', 'image_encoder', 'audio_encoder'] as name, i}
                <text x="34" y={415 + i * 26} class="mono">{name}</text>
                <path data-input-edge={name} data-target="thinker" d={`M 165 ${411 + i * 26} L 290 ${424 + i * 9}`} stroke="var(--accent)" stroke-width="1.5" marker-end="url(#qwen-input-arrow)" />
              {/each}
              <rect data-join-owner="thinker" x="290" y="407" width="160" height="52" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="370" y="432" text-anchor="middle" class="mono strong">thinker</text>
              <text x="370" y="449" text-anchor="middle" class="tag">{t('wait + merge', '等待 + 汇合')}</text>
              <path data-output-edge="decode" d="M 450 420 L 500 402" stroke="var(--accent)" stroke-width="1.5" marker-end="url(#qwen-input-arrow)" />
              <rect x="500" y="382" width="160" height="40" rx="8" fill="var(--bg)" stroke="var(--accent)" />
              <text x="580" y="407" text-anchor="middle" class="mono strong">decode → {t('text', '文字')}</text>
              {#if phase < 4}
                <text x="500" y="465" class="tag">{t('audio off · talker_ar + code2wav skipped', '不要声音 · 跳过 talker_ar + code2wav')}</text>
              {/if}
              <g data-audio-branch opacity={phase >= 4 ? 1 : 0} style="transition: opacity 450ms">
                <path data-output-edge="talker_ar" d="M 450 446 L 500 460" stroke="var(--gen)" stroke-width="1.8" marker-end="url(#qwen-audio-arrow)" />
                <rect x="500" y="440" width="160" height="40" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
                <text x="580" y="465" text-anchor="middle" class="mono strong">talker_ar</text>
                <path data-output-edge="code2wav" d="M 580 480 L 580 493" stroke="var(--gen)" stroke-width="1.8" marker-end="url(#qwen-audio-arrow)" />
                <rect x="500" y="493" width="160" height="40" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
                <text x="580" y="518" text-anchor="middle" class="mono strong">code2wav → {t('sound', '声音')}</text>
              </g>
            </g>
          {:else}
            <g data-route-panel={phase === 2 ? 'text' : 'speech'}>
              <rect x="15" y="96" width="270" height="172" rx="11" fill="var(--bg)" stroke="var(--line)" />
              <text x="28" y="114" class="tag strong">{phase === 2 ? t('TEXT-ONLY · ["text"]', '纯文字 · ["text"]') : t(`SPEECH · ${phase >= 4 ? '["text","audio"]' : '["text"]'}`, `语音 · ${phase >= 4 ? '["text","audio"]' : '["text"]'}`)}</text>
              {#each ['preprocessing', 'image_encoder', 'audio_encoder'] as name, i}
                <text x="28" y={140 + i * 20} class="mono">{name}</text>
                <path data-input-edge={name} data-target={phase === 2 ? 'mm_aggregate' : 'thinker'} d={phase === 2 ? `M 120 ${136 + i * 20} L 165 ${134 + i * 10}` : `M 120 ${136 + i * 20} L 165 ${150 + i * 10}`} stroke="var(--accent)" stroke-width="1.4" marker-end="url(#qwen-input-arrow)" />
              {/each}
              {#if phase === 2}
                <text data-join-owner="mm_aggregate" x="176" y="142" class="mono strong">mm_aggregate</text>
                <text x="176" y="158" class="tag">{t('wait + merge', '等待 + 汇合')}</text>
                <path data-join-to-thinker d="M 260 164 L 260 174" stroke="var(--accent)" stroke-width="1.4" marker-end="url(#qwen-input-arrow)" />
                <text x="176" y="184" class="mono strong">thinker</text>
              {:else}
                <text data-join-owner="thinker" x="176" y="158" class="mono strong">thinker</text>
                <text x="176" y="174" class="tag">{t('wait + merge', '等待 + 汇合')}</text>
              {/if}
              <path data-output-edge="decode" d={phase === 2 ? 'M 245 190 L 245 198' : 'M 245 180 L 245 198'} stroke="var(--accent)" stroke-width="1.4" marker-end="url(#qwen-input-arrow)" />
              <text x="176" y="208" class="mono strong">decode → {t('text', '文字')}</text>
              {#if phase === 3}<text x="176" y="232" class="tag">{t('audio off · skip talker', '不要声音 · 跳过 talker')}</text>{/if}
              <g data-audio-branch opacity={phase >= 4 ? 1 : 0} style="transition: opacity 450ms">
                <path data-output-edge="talker_ar" d="M 270 180 L 270 222" stroke="var(--gen)" stroke-width="1.6" marker-end="url(#qwen-audio-arrow)" />
                <text x="176" y="232" class="mono strong">talker_ar</text>
                <path data-output-edge="code2wav" d="M 270 238 L 270 246" stroke="var(--gen)" stroke-width="1.6" marker-end="url(#qwen-audio-arrow)" />
                <text x="176" y="256" class="mono strong">code2wav → {t('sound', '声音')}</text>
              </g>
            </g>
            <text x={W / 2} y="278" text-anchor="middle" class="tag strong">{t('text-only: mm_aggregate · speech: thinker = input join', '纯文字：mm_aggregate 汇合 · 语音：thinker 汇合')}</text>
          {/if}
        {/if}
        {#if !phone && phase >= 2}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t("Scope: thinker's input join and output route; talker's separate early-input projections are not drawn.", '范围：thinker 的输入汇合与输出路线；talker 自己的早到输入投影没有画出。')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Public default = ["text"]; both modes accept multimodal input; text-only returns no audio.', '公开默认 ["text"]；两种模式都接受多模态输入；纯文字不返回声音。')}</text>
        {/if}
      {:else if step === 2}
        <text x={phone ? 15 : 20} y={phone ? 24 : 24} class="rowlabel">{t(phone ? 'H200 · TP2 + RULERS' : '2 of 5 · PLACEMENT · START → FIRST AUDIO → REQUEST END', phone ? 'H200 · TP2 + 两把尺' : '2/5 · 摆卡 · 开始 → 首音 → 请求结束')}</text>
        <text x={phone ? 15 : 20} y={phone ? 40 : 49} class="tag">p90 = 90% {t('at/below', '不超过')} · p50 = 50% {t('at/below', '不超过')}</text>
        {#if phone}
          <text x="15" y="56" class="tag">{t(`${measuredTp} = rank 0 leader + rank 1 follower, one thinker`, `${measuredTp} = rank 0 leader 与 rank 1 follower 共同运行一个 thinker`)}</text>
        {:else}
          <text x="20" y="72" class="tag">{t(`H200 · ${measuredTp}: leader + follower = one thinker · leader: external I/O · follower: work queue`, `H200 · ${measuredTp}：leader + follower = 一个 thinker · leader 对外 · follower 工作队列`)}</text>
        {/if}
        <line x1={phone ? 15 : 20} y1={phone ? 73 : 87} x2={phone ? 27 : 32} y2={phone ? 73 : 87} stroke="var(--accent)" stroke-width="3" />
        <text x={phone ? 32 : 38} y={phone ? 76 : 90} class="tag">{t('first audio', '首音')}</text>
        <line x1={phone ? 103 : 114} y1={phone ? 73 : 87} x2={phone ? 115 : 126} y2={phone ? 73 : 87} stroke="var(--gen)" stroke-width="3" />
        <text x={phone ? 120 : 132} y={phone ? 76 : 90} class="tag">{t('total-time increase', '总耗时增加')}</text>
        {#if phone}
          <text x="15" y="90" class="tag">{phase < 3 ? t(`GPU ${thinkerRank0Gpu} leader: external in/out · GPU ${thinkerRank1Gpu} follower: work queue`, `GPU ${thinkerRank0Gpu} leader：对外收发 · GPU ${thinkerRank1Gpu} follower：内部工作队列`) : t(`before: GPU ${thinkerRank0Gpu} leader in/out · GPU ${thinkerRank1Gpu} follower queue`, `之前：GPU ${thinkerRank0Gpu} leader 对外 · GPU ${thinkerRank1Gpu} follower 队列`)}</text>
          <text x="15" y="105" class="tag strong" fill={phase === 1 ? 'var(--eos)' : 'var(--fg)'}>{phase < 3 ? t(`next: talker GPU${QWEN_MEASURED_SHARED_TALKER_GPU_ID}→GPU${QWEN_MEASURED_ISOLATED_TALKER_GPU_ID} · code2wav GPU${QWEN_MEASURED_CODE2WAV_GPU_ID} stays · ${phase === 0 ? 'ready' : phase === 1 ? 'waits' : 'runs'}`, `随后：talker GPU${QWEN_MEASURED_SHARED_TALKER_GPU_ID}→GPU${QWEN_MEASURED_ISOLATED_TALKER_GPU_ID} · code2wav 留在 GPU${QWEN_MEASURED_CODE2WAV_GPU_ID} · ${phase === 0 ? '就绪' : phase === 1 ? '等待' : '运行'}`) : t(`now: GPU${QWEN_MEASURED_ISOLATED_TALKER_GPU_ID} isolated · code2wav GPU${QWEN_MEASURED_CODE2WAV_GPU_ID} + ${measuredTp} stay`, `现在：GPU${QWEN_MEASURED_ISOLATED_TALKER_GPU_ID} 独占 · code2wav GPU${QWEN_MEASURED_CODE2WAV_GPU_ID} + ${measuredTp} 不动`)}</text>
        {:else}
          {#each [
            { x: 20, isolated: false },
            { x: 380, isolated: true },
          ] as panel}
            <rect x={panel.x} y="104" width="320" height="142" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x={panel.x + 14} y="128" class="tag strong">{panel.isolated ? t(phase >= 3 ? 'TALKER ISOLATED' : 'COMPARE: START SHARED', phase >= 3 ? 'TALKER 独占' : '对照：先共用') : t(`TALKER SHARES GPU ${QWEN_MEASURED_SHARED_TALKER_GPU_ID}`, `TALKER 共用 GPU ${QWEN_MEASURED_SHARED_TALKER_GPU_ID}`)}</text>
            <text x={panel.x + 14} y="153" class="tag">GPU {thinkerRank0Gpu} · TP rank 0 leader · external in/out</text>
            <text x={panel.x + 14} y="177" class="tag">GPU {thinkerRank1Gpu} · rank 1 follower · queue + code2wav</text>
            <text x={panel.x + 14} y="201" class="tag strong">{panel.isolated && phase >= 3 ? `GPU ${QWEN_MEASURED_ISOLATED_TALKER_GPU_ID} · talker_ar` : `GPU ${QWEN_MEASURED_SHARED_TALKER_GPU_ID} · talker_ar`}</text>
            <text x={panel.x + 14} y="226" class="tag" fill={!panel.isolated && phase === 1 ? 'var(--eos)' : 'var(--muted)'}>{panel.isolated ? t(`code2wav stays on GPU ${QWEN_MEASURED_CODE2WAV_GPU_ID}`, `code2wav 留在 GPU ${QWEN_MEASURED_CODE2WAV_GPU_ID}`) : t(`talker: ${phase === 0 ? 'ready' : phase === 1 ? 'waits for thinker turn' : phase === 2 ? 'runs after thinker' : `moves to GPU ${QWEN_MEASURED_ISOLATED_TALKER_GPU_ID}`}`, `talker：${phase === 0 ? '就绪' : phase === 1 ? '等 thinker 轮次' : phase === 2 ? 'thinker 后运行' : '移到 GPU 2'}`)}</text>
          {/each}
        {/if}

        <g opacity={phase >= 4 ? 1 : 0} style="transition: opacity 450ms">
          <text x={phone ? 15 : 20} y={phone ? 120 : 274} class="rowlabel">{phone ? t(`c=${QWEN_PLACEMENT_CONCURRENCY} · 0–${STREAM_E2E_RULER_S} s · mean of 2 · not one trace`, `c=${QWEN_PLACEMENT_CONCURRENCY} · 同一 0–${STREAM_E2E_RULER_S} 秒尺 · 两次均值 · 非同一轨迹`) : t(`c=${QWEN_PLACEMENT_CONCURRENCY} · SAME 0–${STREAM_E2E_RULER_S} s RULER · REQUEST START = 0`, `c=${QWEN_PLACEMENT_CONCURRENCY} · 同一把 0–${STREAM_E2E_RULER_S} 秒尺 · 请求开始 = 0`)}</text>
          {#if !phone}<text x="20" y="294" class="tag">{t('mean of 2 runs · summary markers, not one request trace', '两次测量的均值 · 汇总标记，不是同一条请求轨迹')}</text>{/if}
          {#each placementTimelines as row, i}
            {@const base = phone ? 150 : 318 + i * 88}
            {@const x0 = phone ? 15 + i * 140 : 130}
            {@const width = phone ? 125 : 540}
            <text x={phone ? x0 : 20} y={base - (phone ? 14 : 5)} class="tag strong">{t(row.name, row.nameZh)}</text>
            <line data-c8-track={row.id} x1={x0} y1={base + 5} x2={x0 + width} y2={base + 5} stroke="var(--faint)" stroke-width="4" />
            <line data-c8-first={row.id} x1={x0} y1={base + 5} x2={x0 + timelineX(row.first, width)} y2={base + 5} stroke="var(--accent)" stroke-width="5" />
            <circle cx={x0} cy={base + 5} r="4" fill="var(--fg)" />
            <circle cx={x0 + timelineX(row.first, width)} cy={base + 5} r="5" fill="var(--accent)" />
            <circle data-c8-end={row.id} cx={x0 + timelineX(row.end, width)} cy={base + 5} r="5" fill="var(--fg)" />
            <text x={x0} y={base + 23} text-anchor="middle" class="tag">0</text>
            <text x={x0 + timelineX(row.first, width)} y={base - 2} text-anchor="start" class="tag strong">{row.first.toFixed(3)} s</text>
            <text x={x0 + timelineX(row.end, width)} y={base - 2} text-anchor="end" class="tag strong">{row.end.toFixed(4)} s</text>
            <text x={x0} y={base + 41} class="tag">p90: {row.firstRuns[0].toFixed(3)}, {row.firstRuns[1].toFixed(3)}</text>
            <text x={phone ? x0 : 420} y={base + (phone ? 56 : 38)} class="tag">p50: {row.endRuns[0].toFixed(3)}, {row.endRuns[1].toFixed(3)}</text>
          {/each}
        </g>

        <g opacity={phase >= 5 ? 1 : 0} style="transition: opacity 450ms">
          <text x={phone ? 15 : 20} y={phone ? 221 : 510} class="rowlabel">c=1 · {t(`SAME 0–${QWEN_SINGLE_STREAM_INDEX_RULER} INDEX RULER · SHARED = 100`, `同一把 0–${QWEN_SINGLE_STREAM_INDEX_RULER} 指数尺 · 共用 = 100`)}</text>
          {#each singleStreamComparisons as row, i}
            {@const base = phone ? 241 : 548 + i * 62}
            {@const x0 = phone ? 15 + i * 140 : 130}
            {@const width = phone ? 125 : 540}
            <text x={x0} y={base + 8} class="tag strong">{t(row.label, row.labelZh)}</text>
            <line data-c1-track={row.id} x1={x0} y1={base + 5} x2={x0 + width} y2={base + 5} stroke="var(--faint)" stroke-width="4" />
            <line data-c1-shared={row.id} x1={x0 + singleStreamIndexX(QWEN_SINGLE_STREAM_E2E_SHARED_INDEX, width)} y1={base - 2} x2={x0 + singleStreamIndexX(QWEN_SINGLE_STREAM_E2E_SHARED_INDEX, width)} y2={base + 12} stroke="var(--fg)" stroke-width="2" />
            {#if row.id === 'first'}
              <line data-c1-alone={row.id} x1={x0} y1={base + 5} x2={x0 + singleStreamIndexX(row.aloneMin, width)} y2={base + 5} stroke="var(--accent)" stroke-width="5" />
            {:else}
              <line data-c1-alone={row.id} x1={x0 + singleStreamIndexX(row.aloneMin, width)} y1={base + 5} x2={x0 + singleStreamIndexX(row.aloneMax, width)} y2={base + 5} stroke="var(--gen)" stroke-width="7" />
            {/if}
            <text x={x0 + singleStreamIndexX(QWEN_SINGLE_STREAM_E2E_SHARED_INDEX, width) - (row.id === 'end' ? 12 : 0)} y={base - 6} text-anchor={row.id === 'end' ? 'end' : 'middle'} class="tag">100</text>
            <text x={x0 + singleStreamIndexX((row.aloneMin + row.aloneMax) / 2, width)} y={base - 6} text-anchor="middle" class="tag strong" fill={row.id === 'end' ? 'var(--gen)' : 'var(--accent)'}>{row.aloneMin === row.aloneMax ? row.aloneMin.toFixed(1) : `${row.aloneMin}–${row.aloneMax}`}</text>
            {#if row.id === 'first'}
              {#if phone}
                <text x={x0} y={base + 26} class="tag">{QWEN_SINGLE_STREAM_TTFA_SHARED_RUNS_S[0].toFixed(3)}, {QWEN_SINGLE_STREAM_TTFA_SHARED_RUNS_S[1].toFixed(3)} → {QWEN_SINGLE_STREAM_TTFA_SHARED_S.toFixed(4)}</text>
                <text x={x0} y={base + 40} class="tag">{QWEN_SINGLE_STREAM_TTFA_ALONE_RUNS_S[0].toFixed(3)}, {QWEN_SINGLE_STREAM_TTFA_ALONE_RUNS_S[1].toFixed(3)} → {QWEN_SINGLE_STREAM_TTFA_ALONE_S.toFixed(4)} s</text>
              {:else}
                <text x={x0} y={base + 26} class="tag">{QWEN_SINGLE_STREAM_TTFA_SHARED_RUNS_S[0].toFixed(3)}, {QWEN_SINGLE_STREAM_TTFA_SHARED_RUNS_S[1].toFixed(3)} → {QWEN_SINGLE_STREAM_TTFA_SHARED_S.toFixed(4)} s</text>
                <text x="410" y={base + 26} class="tag">{QWEN_SINGLE_STREAM_TTFA_ALONE_RUNS_S[0].toFixed(3)}, {QWEN_SINGLE_STREAM_TTFA_ALONE_RUNS_S[1].toFixed(3)} → {QWEN_SINGLE_STREAM_TTFA_ALONE_S.toFixed(4)} s</text>
              {/if}
            {:else}
              {#if phone}
                <text x={x0} y={base + 26} class="tag">{t('total s unknown', '总秒数未知')}</text>
                <text x={x0} y={base + 40} class="tag">{t('GPU handoff: part of +14–17%', '跨 GPU 交接是部分原因')}</text>
              {:else}
                <text x={x0} y={base + 26} class="tag">{t('absolute total seconds not published', '来源未给绝对总耗时秒数')}</text>
              {/if}
            {/if}
          {/each}
          {#if !phone}<text x={W / 2} y="652" text-anchor="middle" class="tag strong" fill="var(--gen)">{t('thinker→talker crosses GPUs; this contributes to +14–17%', 'thinker→talker 跨 GPU 交接是 +14–17% 的部分原因')}</text>{/if}
        </g>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t('c=8:16/arm · c=1:count? · success/null/∞: unreported', 'c=8：16/组 · c=1：数量未知 · 成功/null/∞ 处理未报') : t('c=8: 16 requests/arm · c=1: sample count not reported · success and null/∞ handling not reported', 'c=8：每组 16 请求 · c=1：样本数未报 · 成功与 null/∞ 处理未报')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('p50: 10–30% noise · no finer split · Step 10 TP1: re-measure', 'p50：10–30% 噪声 · 无更细分解 · 第 10 步 TP1 重测') : t('PR #1235: p50 end deltas lie inside the 10–30% noise band · no finer split · Step 10 TP1 needs a new A/B', 'PR #1235：p50 结束差值在 10–30% 噪声带内 · 无更细分解 · 第 10 步 TP1 需重新 A/B')}</text>
      {:else if step === 3}
        <text x={phone ? 15 : 20} y={phone ? 16 : 24} class="rowlabel">{t(phone ? 'NEW H100 TP1 · 100%' : '2 of 5 · PLACEMENT · NEW EXAMPLE · H100 TP1 · WHOLE CARD = 100%', phone ? '新例 · H100 TP1 · 100%' : '2/5 · 摆卡 · 新例 · H100 TP1 同卡 · 整卡 = 100%')}</text>
        <text x={phone ? 15 : 20} y={phone ? 32 : 49} class="tag">{t(phone ? 'whole card = 100% · AR = auto-regressive · earlier → next' : 'AR = auto-regressive · each new token/code uses earlier ones', phone ? '整卡 = 100% · AR = auto-regressive · 读前面的' : 'AR = auto-regressive · 每个新 token/code 都读前面的')}</text>
        <text x={phone ? 15 : 20} y={phone ? 48 : 72} class="tag">{t(`thinker 78% = AR-stage ${QWEN_THINKER_EFFECTIVE_AR_PERCENT}% + encoder reserve 5 points`, `thinker 78% = AR-stage ${QWEN_THINKER_EFFECTIVE_AR_PERCENT}% + encoder 预留 5 个百分点`)}</text>
        <text x={phone ? 15 : 20} y={phone ? 64 : 95} class="tag">{t(phone ? 'THIS CONFIG · mem_fraction_static unset → AR 73%' : 'THIS CONFIG · thinker.engine.mem_fraction_static = unset → factory derives AR 73%', phone ? '本例 · mem_fraction_static 未设置 → AR 73%' : '本例配置 · thinker.engine.mem_fraction_static 未设置 → 工厂推导 AR 73%')}</text>
        <text x={phone ? 15 : 20} y={phone ? 80 : 118} class="tag">{t(phone ? 'SET 0.78→78%, skip reserve · 0.73→rejected' : 'EXPLICIT ALTERNATIVES · 0.78 → 78%, skip reserve · 0.73 → rejected', phone ? '显式 0.78→78%，跳过预留 · 0.73→被拒绝' : '显式设置（非本例） · 0.78 → 78%，跳过预留 · 0.73 → 被拒绝')}</text>
        <text x={W / 2} y={phone ? 102 : 141} text-anchor="middle" class="formula">{phase === 0 ? `2 + 2 + 78 + 10 + 2 = ${COLOCATED_USED_PERCENT}%` : phone ? `78%−5 points=${QWEN_THINKER_EFFECTIVE_AR_PERCENT}% AR · total=${COLOCATED_USED_PERCENT}%` : `78% − 5 percentage points = ${QWEN_THINKER_EFFECTIVE_AR_PERCENT}% AR · 2 + 2 + 78 + 10 + 2 = ${COLOCATED_USED_PERCENT}%`}</text>
        <rect x={phone ? 15 : 20} y={phone ? 114 : 158} width={phone ? 270 : 680} height={phone ? 20 : 65} rx="8" fill="var(--bg)" stroke="var(--line)" />
        {#each (phase === 0 ? declaredBudgetSegments : budgetSegments) as segment, i (segment.name)}
          <rect data-budget-segment={segment.name} data-budget-kind={segment.kind} x={(phone ? 15 : 20) + budgetX(i, phone ? 270 : 680, phase === 0 ? declaredBudgetSegments : budgetSegments)} y={phone ? 114 : 158} width={segment.percent * (phone ? 270 : 680) / 100} height={phone ? 20 : 65} fill={segment.kind === 'reserve' ? 'var(--gen)' : segment.kind === 'outside' ? 'var(--bg)' : 'var(--accent)'} stroke={segment.kind === 'outside' ? 'var(--faint)' : 'none'} stroke-dasharray={segment.kind === 'outside' ? '4 3' : 'none'} style="transition: x 700ms, width 700ms, fill 350ms" />
        {/each}
        <g opacity={phase >= 2 ? 1 : 0} style="transition: opacity 450ms">
          <text x={phone ? 15 : 20} y={phone ? 146 : 245} class="tag strong">{t('SEGMENT', '分段')}</text>
          <text x={phone ? 82 : 250} y={phone ? 146 : 245} class="tag strong">{t(phone ? 'CONTENTS · NOT MEASURED USAGE' : 'BUDGET CONTENTS · NOT MEASURED USAGE', phone ? '预算内容 · 非实测占用' : '预算内容 · 不是实测占用')}</text>
          {#if !phone}<text x="700" y="245" text-anchor="end" class="tag strong">{t('CARD SHARE', '整卡比例')}</text>{/if}
          {#each budgetSegments as segment, i}
            {@const y = (phone ? 166 : 275) + i * (phone ? 18 : 28)}
            <rect x={phone ? 15 : 20} y={y - (phone ? 9 : 12)} width={phone ? 9 : 12} height={phone ? 9 : 12} rx="2" fill={segment.kind === 'reserve' ? 'var(--gen)' : segment.kind === 'outside' ? 'var(--bg)' : 'var(--accent)'} stroke={segment.kind === 'outside' ? 'var(--faint)' : 'none'} />
            {#if phone}
              <text x="31" y={y} class="tag">{budgetDetails[segment.name].phoneName} {segment.percent}% · {t(budgetDetails[segment.name].phoneEn, budgetDetails[segment.name].phoneZh)}</text>
            {:else}
              <text x="41" y={y} class={segment.name.includes('thinker') || segment.name.includes('encoder') ? 'mono strong' : 'mono'}>{segment.name}</text>
              <text x="250" y={y} class="tag">{t(budgetDetails[segment.name].en, budgetDetails[segment.name].zh)}</text>
              <text x="700" y={y} text-anchor="end" class="formula">{segment.percent}%</text>
            {/if}
          {/each}
        </g>
        {#if !phone}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('The 6% grey segment is outside declarations, not measured free memory.', '灰色 6% 在申报比例之外，不是实测空闲显存。')}</text>{/if}
      {:else if step === 4}
        <text x={phone ? 15 : 20} y={phone ? 16 : 24} class="rowlabel">{t(phone ? '2/5 · FIX THE OVERFLOW' : '2 of 5 · PLACEMENT · FIX THE OVERFLOW', phone ? '2/5 · 修复显存超出' : '2/5 · 摆卡 · 修复显存超出')}</text>
        {#if phone}
          <text data-memory-opening x="15" y="32" class="tag strong">{t(`${QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB.toFixed(1)} − ${QWEN_VIDEO_TEST_CARD_GB} = ${(QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB - QWEN_VIDEO_TEST_CARD_GB).toFixed(1)} GB over · default 2 GPUs: no fit`, `${QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB.toFixed(1)} − ${QWEN_VIDEO_TEST_CARD_GB} = ${(QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB - QWEN_VIDEO_TEST_CARD_GB).toFixed(1)} GB，默认两卡仍超出`)}</text>
          <text data-memory-backreference x="15" y="48" class="tag">Learning SGLang {t('Ch. 19 Step 4', '第 19 章第 4 步')}</text>
          <text data-memory-backreference-mechanism x="15" y="64" class="tag">{t(`previous ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} video min: ${QWEN_VIDEO_TEST_TOTAL_GB.toFixed(1)}>${QWEN_VIDEO_TEST_CARD_GB} → talker GPU 1`, `旧例 ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} 视频最低：${QWEN_VIDEO_TEST_TOTAL_GB.toFixed(1)}>${QWEN_VIDEO_TEST_CARD_GB}→talker 到 GPU 1`)}</text>
          <text data-memory-constants x="15" y="80" class="tag">{t(`constructed ${QWEN_VIDEO_TEST_CARD_GB} GB · cap ${QWEN_VIDEO_TEST_CURRENT_MAX_TOKENS.toLocaleString('en-US')} = checkpoint context`, `构造 ${QWEN_VIDEO_TEST_CARD_GB} GB · 上限 ${QWEN_VIDEO_TEST_CURRENT_MAX_TOKENS.toLocaleString('en-US')} = checkpoint context`)}</text>
          <text x="15" y="96" class="tag">{t(`Ch. 19 Step 1: ${QWEN_VIDEO_TEST_THINKER_PARAMS_B}B weights · ${QWEN_VIDEO_TEST_WEIGHT_BYTES} B each → ${QWEN_VIDEO_TEST_THINKER_WEIGHT_GB.toFixed(1)} GB`, `第 19 章第 1 步：${QWEN_VIDEO_TEST_THINKER_PARAMS_B}B 权重 · 每个 ${QWEN_VIDEO_TEST_WEIGHT_BYTES} B→${QWEN_VIDEO_TEST_THINKER_WEIGHT_GB.toFixed(1)} GB`)}</text>
          <text x="15" y="112" class="tag">{t(`Step 4: video 5%→${QWEN_VIDEO_TEST_ENCODER_RESERVE_GB.toFixed(1)} · other (2+2+2)%→${QWEN_VIDEO_TEST_OTHER_STAGES_GB.toFixed(1)}`, `第 4 步：视频 5%→${QWEN_VIDEO_TEST_ENCODER_RESERVE_GB.toFixed(1)} · 其他 (2+2+2)%→${QWEN_VIDEO_TEST_OTHER_STAGES_GB.toFixed(1)}`)}</text>
          <text x="15" y="128" class="tag">{t(`held ${COLOCATED_FREE_PERCENT}%→${QWEN_VIDEO_TEST_HELD_BACK_GB.toFixed(1)} once · talker 10%→${QWEN_VIDEO_TEST_TALKER_GB.toFixed(1)} · ${QWEN_VIDEO_TEST_BEFORE_KV_GB.toFixed(1)} pre-KV`, `比例外 ${COLOCATED_FREE_PERCENT}%→${QWEN_VIDEO_TEST_HELD_BACK_GB.toFixed(1)} 只算一次 · talker 10%→${QWEN_VIDEO_TEST_TALKER_GB.toFixed(1)} · KV 前 ${QWEN_VIDEO_TEST_BEFORE_KV_GB.toFixed(1)}`)}</text>
          <text data-memory-kv-layout x="15" y="144" class="tag">{t(`KV/token: ${QWEN_VIDEO_TEST_KV_LAYERS} layers · ${QWEN_VIDEO_TEST_KV_HEADS} groups · ${QWEN_VIDEO_TEST_KV_HEAD_DIM} values × 2(K,V) × ${QWEN_VIDEO_TEST_WEIGHT_BYTES}B`, `每 token KV：${QWEN_VIDEO_TEST_KV_LAYERS} 层 · ${QWEN_VIDEO_TEST_KV_HEADS} 组 · ${QWEN_VIDEO_TEST_KV_HEAD_DIM} 个数 × 2(K,V) × ${QWEN_VIDEO_TEST_WEIGHT_BYTES}B`)}</text>
          <text x="15" y="160" class="tag">= {QWEN_VIDEO_TEST_KV_LAYOUT_BYTES_PER_TOKEN.toLocaleString('en-US')}B → 96,000B = {QWEN_VIDEO_TEST_KV_KB_PER_TOKEN}KB · 1GB = {QWEN_VIDEO_TEST_KB_PER_GB.toLocaleString('en-US')}KB</text>
          <text x="15" y="176" class="tag">{t('0–90 GB · dash=80 · blue=stay · orange=talker · red=over', '0–90 GB · 虚线=80 · 蓝=留下 · 橙=talker · 红=超出')}</text>
          {@const example = videoMemoryExamples[phase >= 3 ? 1 : 0]}
          {@const after = phase >= (phase >= 3 ? 4 : 2)}
          <g opacity={phase >= 1 ? 1 : 0.12} style="transition: opacity 450ms">
            <text data-memory-panel-heading x="15" y="192" class="tag strong">{example.kind === 'fix' ? t(`CHOSEN FIX · ${example.tokens.toLocaleString('en-US')} tokens`, `选择的修复 · ${example.tokens.toLocaleString('en-US')} tokens`) : t(`${example.label} · ${example.tokens.toLocaleString('en-US')} tokens`, `${example.labelZh} · ${example.tokens.toLocaleString('en-US')} tokens`)} · KV {example.kv.toFixed(6)} GB</text>
            <rect data-memory-example={example.kind} data-memory-state={after ? 'after' : 'before'} data-memory-part="stay" x="15" y="204" width={example.remaining / 90 * 240} height="18" rx="5" fill="var(--accent)" style="transition: width 700ms" />
            {#if !after}<rect data-memory-example={example.kind} data-memory-state="before" data-memory-part="talker" x={15 + example.remaining / 90 * 240} y="204" width={QWEN_VIDEO_TEST_TALKER_GB / 90 * 240} height="18" rx="5" fill="var(--gen)" />{/if}
            {#if (after ? example.remaining : example.total) > QWEN_VIDEO_TEST_CARD_GB}
              <rect data-memory-example={example.kind} data-memory-state={after ? 'after' : 'before'} data-memory-part="overflow" x={15 + QWEN_VIDEO_TEST_CARD_GB / 90 * 240} y="204" width={(after ? example.remaining - QWEN_VIDEO_TEST_CARD_GB : example.overflow) / 90 * 240} height="18" fill="var(--eos)" fill-opacity="0.65" />
            {/if}
            <line data-phone-card-limit x1={15 + QWEN_VIDEO_TEST_CARD_GB / 90 * 240} y1="198" x2={15 + QWEN_VIDEO_TEST_CARD_GB / 90 * 240} y2="226" stroke="var(--fg)" stroke-dasharray="4 3" />
            <text x="15" y="230" class="tag strong">{after ? t('AFTER · TALKER → GPU 1', '移卡后 · TALKER → GPU 1') : t('BEFORE · ALL ON GPU 0', '移卡前 · 全部在 GPU 0')}{example.kind === 'fix' && after ? t(' · default over = 0.891456 GB', ' · 默认超出 0.891456 GB') : ''}</text>
            <text x="15" y="242" class="tag">{after ? example.kind === 'fix' ? `${QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB.toFixed(6)}−${QWEN_VIDEO_TEST_KV_REDUCTION_GB.toFixed(6)}=${example.remaining.toFixed(6)} GB` : `${example.total.toFixed(6)}−${QWEN_VIDEO_TEST_TALKER_GB.toFixed(1)}=${example.remaining.toFixed(6)} GB` : `${example.total.toFixed(6)}−${QWEN_VIDEO_TEST_CARD_GB}=${example.overflow.toFixed(6)} GB ${t('over', '超出')}`}</text>
            {#if after}<text x="15" y="260" class="tag">{example.remaining <= QWEN_VIDEO_TEST_CARD_GB ? `${QWEN_VIDEO_TEST_CARD_GB}−${example.remaining.toFixed(6)}=${(QWEN_VIDEO_TEST_CARD_GB - example.remaining).toFixed(6)} GB ${t('free', '空余')}` : `${example.remaining.toFixed(6)}−${QWEN_VIDEO_TEST_CARD_GB}=${(example.remaining - QWEN_VIDEO_TEST_CARD_GB).toFixed(6)} GB ${t('over', '超出')}`}</text>{/if}
          </g>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed bounds · not measured memory', '构造下限 · 不是实测显存')}</text>
        {:else}
          <text data-memory-opening x="20" y="49" class="tag strong">{t(`${QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB.toFixed(1)} − ${QWEN_VIDEO_TEST_CARD_GB} = ${(QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB - QWEN_VIDEO_TEST_CARD_GB).toFixed(1)} GB over · default two-GPU layout still does not fit`, `${QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB.toFixed(1)} − ${QWEN_VIDEO_TEST_CARD_GB} = ${(QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB - QWEN_VIDEO_TEST_CARD_GB).toFixed(1)} GB，默认两卡布局仍超出`)}</text>
          <text data-memory-backreference data-memory-backreference-mechanism x="20" y="72" class="tag">{t(`Learning SGLang Ch. 19 Step 4: previous ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} video-test minimum ${QWEN_VIDEO_TEST_TOTAL_GB.toFixed(1)} > ${QWEN_VIDEO_TEST_CARD_GB} → talker moves to GPU 1`, `Learning SGLang 第 19 章第 4 步：旧例 ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} 视频测试最低 ${QWEN_VIDEO_TEST_TOTAL_GB.toFixed(1)} > ${QWEN_VIDEO_TEST_CARD_GB}，所以 talker 移到 GPU 1`)}</text>
          <text data-memory-constants x="20" y="95" class="tag">{t(`constructed ${QWEN_VIDEO_TEST_CARD_GB} GB H100 · cap ${QWEN_VIDEO_TEST_CURRENT_MAX_TOKENS.toLocaleString('en-US')} = checkpoint context · Ch. 19 Step 1: ${QWEN_VIDEO_TEST_THINKER_PARAMS_B}B saved weights · ${QWEN_VIDEO_TEST_WEIGHT_BYTES} B each → ${QWEN_VIDEO_TEST_THINKER_WEIGHT_GB.toFixed(1)} GB`, `构造 ${QWEN_VIDEO_TEST_CARD_GB} GB H100 · 上限 ${QWEN_VIDEO_TEST_CURRENT_MAX_TOKENS.toLocaleString('en-US')} = checkpoint context · 第 19 章第 1 步：${QWEN_VIDEO_TEST_THINKER_PARAMS_B}B 个权重 · 每个 ${QWEN_VIDEO_TEST_WEIGHT_BYTES} B → ${QWEN_VIDEO_TEST_THINKER_WEIGHT_GB.toFixed(1)} GB`)}</text>
          <text data-memory-kv-layout x="20" y="118" class="tag">{t(`KV/token: ${QWEN_VIDEO_TEST_KV_LAYERS} layers · ${QWEN_VIDEO_TEST_KV_HEADS} head groups · ${QWEN_VIDEO_TEST_KV_HEAD_DIM} values × 2 (K, V) × ${QWEN_VIDEO_TEST_WEIGHT_BYTES} B`, `每 token KV：${QWEN_VIDEO_TEST_KV_LAYERS} 层 · ${QWEN_VIDEO_TEST_KV_HEADS} 组 · 每组 ${QWEN_VIDEO_TEST_KV_HEAD_DIM} 个数 × 2 (K, V) × ${QWEN_VIDEO_TEST_WEIGHT_BYTES} B`)}</text>
          <text x="20" y="140" class="tag">= {QWEN_VIDEO_TEST_KV_LAYOUT_BYTES_PER_TOKEN.toLocaleString('en-US')} B → 96,000 B = {QWEN_VIDEO_TEST_KV_KB_PER_TOKEN} KB/token · 1 GB = {QWEN_VIDEO_TEST_KB_PER_GB.toLocaleString('en-US')} KB · {t('rounded down', '向下取小')}</text>
          <text x="20" y="162" class="tag">{t(`Step 4 shares: video 5%→${QWEN_VIDEO_TEST_ENCODER_RESERVE_GB.toFixed(1)} · other (2+2+2)%→${QWEN_VIDEO_TEST_OTHER_STAGES_GB.toFixed(1)} · held ${COLOCATED_FREE_PERCENT}%→${QWEN_VIDEO_TEST_HELD_BACK_GB.toFixed(1)} once · talker 10%→${QWEN_VIDEO_TEST_TALKER_GB.toFixed(1)} · ${QWEN_VIDEO_TEST_BEFORE_KV_GB.toFixed(1)} pre-KV`, `第 4 步：视频 5%→${QWEN_VIDEO_TEST_ENCODER_RESERVE_GB.toFixed(1)} · 其他 (2+2+2)%→${QWEN_VIDEO_TEST_OTHER_STAGES_GB.toFixed(1)} · 比例外 ${COLOCATED_FREE_PERCENT}%→${QWEN_VIDEO_TEST_HELD_BACK_GB.toFixed(1)} 只算一次 · talker 10%→${QWEN_VIDEO_TEST_TALKER_GB.toFixed(1)} · KV 前 ${QWEN_VIDEO_TEST_BEFORE_KV_GB.toFixed(1)}`)}</text>
          <text x="20" y="184" class="tag">{t('all four bars: 0–90 GB · dashed = 80 GB · blue = stays on GPU 0 · orange = talker · red = overflow', '四根柱共用 0–90 GB · 虚线 = 80 GB · 蓝 = 留在 GPU 0 · 橙 = talker · 红 = 超出')}</text>
          {#each videoMemoryExamples as example, i}
            {@const panelX = 20 + i * 360}
            <rect data-memory-panel-heading x={panelX} y="200" width="320" height="280" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x={panelX + 15} y="228" class="tag strong">{t(`${example.label} · ${example.tokens.toLocaleString('en-US')} tokens`, `${example.labelZh} · ${example.tokens.toLocaleString('en-US')} tokens`)}</text>
            <text data-memory-panel-kv x={panelX + 15} y="254" class="tag">KV = {example.kv.toFixed(6)} GB · {t('full product in deep', '完整乘法见深入讲解')}</text>
            <g opacity={phase >= (i === 0 ? 1 : 3) ? 1 : 0.08} style="transition: opacity 450ms">
              <text x={panelX + 15} y="284" class="tag strong">{t('BEFORE · ALL ON GPU 0', '移卡前 · 全部在 GPU 0')}</text>
              <rect data-memory-example={example.kind} data-memory-state="before" data-memory-part="stay" x={panelX + 15} y="296" width={example.remaining / 90 * 290} height="24" rx="5" fill="var(--accent)" />
              <rect data-memory-example={example.kind} data-memory-state="before" data-memory-part="talker" x={panelX + 15 + example.remaining / 90 * 290} y="296" width={QWEN_VIDEO_TEST_TALKER_GB / 90 * 290} height="24" rx="5" fill="var(--gen)" />
              <rect data-memory-example={example.kind} data-memory-state="before" data-memory-part="overflow" x={panelX + 15 + QWEN_VIDEO_TEST_CARD_GB / 90 * 290} y="296" width={example.overflow / 90 * 290} height="24" fill="var(--eos)" fill-opacity="0.65" />
              <line x1={panelX + 15 + QWEN_VIDEO_TEST_CARD_GB / 90 * 290} y1="290" x2={panelX + 15 + QWEN_VIDEO_TEST_CARD_GB / 90 * 290} y2="326" stroke="var(--fg)" stroke-dasharray="4 3" />
              <text x={panelX + 15} y="343" class="formula">{example.total.toFixed(6)} − {QWEN_VIDEO_TEST_CARD_GB} = {example.overflow.toFixed(6)} GB {t('over', '超出')}</text>
            </g>
            <g opacity={phase >= (i === 0 ? 2 : 4) ? 1 : 0.08} style="transition: opacity 450ms">
              <text x={panelX + 15} y="375" class="tag strong">{t('AFTER · TALKER → GPU 1', '移卡后 · TALKER → GPU 1')}</text>
              <rect data-memory-example={example.kind} data-memory-state="after" data-memory-part="stay" x={panelX + 15} y="387" width={example.remaining / 90 * 290} height="24" rx="5" fill="var(--accent)" />
              {#if example.remaining > QWEN_VIDEO_TEST_CARD_GB}<rect data-memory-example={example.kind} data-memory-state="after" data-memory-part="overflow" x={panelX + 15 + QWEN_VIDEO_TEST_CARD_GB / 90 * 290} y="387" width={(example.remaining - QWEN_VIDEO_TEST_CARD_GB) / 90 * 290} height="24" fill="var(--eos)" fill-opacity="0.65" />{/if}
              <line x1={panelX + 15 + QWEN_VIDEO_TEST_CARD_GB / 90 * 290} y1="381" x2={panelX + 15 + QWEN_VIDEO_TEST_CARD_GB / 90 * 290} y2="417" stroke="var(--fg)" stroke-dasharray="4 3" />
              <text x={panelX + 15} y="434" class="formula">{example.kind === 'fix' ? `${QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB.toFixed(6)} − ${QWEN_VIDEO_TEST_KV_REDUCTION_GB.toFixed(6)} = ${example.remaining.toFixed(6)} GB` : `${example.total.toFixed(6)} − ${QWEN_VIDEO_TEST_TALKER_GB.toFixed(1)} = ${example.remaining.toFixed(6)} GB`}</text>
              <text x={panelX + 15} y="457" class="formula">{example.remaining <= QWEN_VIDEO_TEST_CARD_GB ? `${QWEN_VIDEO_TEST_CARD_GB} − ${example.remaining.toFixed(6)} = ${(QWEN_VIDEO_TEST_CARD_GB - example.remaining).toFixed(6)} GB ${t('free', '空余')}` : `${example.remaining.toFixed(6)} − ${QWEN_VIDEO_TEST_CARD_GB} = ${(example.remaining - QWEN_VIDEO_TEST_CARD_GB).toFixed(6)} GB ${t('over', '超出')}`}</text>
            </g>
          {/each}
          <text x={W / 2} y={H - 50} text-anchor="middle" class="tag strong" opacity={phase >= 4 ? 1 : 0.12} style="transition: opacity 350ms">{t(`Step 10 uses the ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')}-token cap; each checkpoint must still pass readiness.`, `第 10 步沿用 ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} token 上限；每种 checkpoint 仍须通过 readiness。`)}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Constructed lower bounds, not measured memory occupancy.', '构造下限，不是实测显存占用。')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`Learning SGLang Ch. 19 Step 4: previous ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} · PR #2735: current default ${QWEN_VIDEO_TEST_CURRENT_MAX_TOKENS.toLocaleString('en-US')}`, `Learning SGLang 第 19 章第 4 步：旧例 ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} · PR #2735：当前默认 ${QWEN_VIDEO_TEST_CURRENT_MAX_TOKENS.toLocaleString('en-US')}`)}</text>
        {/if}
      {:else if step === 5}
        <text x={phone ? 15 : 20} y="24" class="rowlabel">{t(phone ? 'NO GB TOTAL · NO WINNER' : '3 of 5 · PRECISION SCOPE, NOT A MEMORY TOTAL', phone ? '无 GB 总账或赢家' : '3/5 · 量化范围 · 无总账或赢家')}</text>
        <text x={phone ? 15 : 20} y="49" class="tag">{t('weight = saved model number · bit = one 0 or 1', '权重 = 模型保存的数 · bit = 一个 0 或 1')}</text>
        <text x={phone ? 15 : 20} y="72" class="tag">{t('P = rounded weight count · Learning SGLang Ch. 19 Step 1', 'P = 权重个数（四舍五入） · Learning SGLang 第 19 章第 1 步')}</text>
        {#if !phone}<text x="20" y="95" class="tag">{t('quantization scope = which weights use fewer bits · rows are not memory totals', '量化范围 = 哪些权重使用更少 bit · 各行不是显存总账')}</text>{/if}
        <text x={phone ? 15 : 20} y={phone ? 85 : 120} class="tag strong">{t('component', '组件')}</text>
        <text x={phone ? 110 : 270} y={phone ? 85 : 120} class="tag strong">P</text>
        <text x={phone ? 145 : 360} y={phone ? 85 : 120} class="tag strong">FP8</text>
        <text x={phone ? 215 : 535} y={phone ? 85 : 120} class="tag strong">INT4</text>
        {#each precisionComponents as component, i}
          {@const y = phone ? 93 + i * 18 + (i > 2 ? 27 : 0) : 140 + i * 48}
          {@const scopeRow = component.params === null}
          <rect x={phone ? 15 : 20} {y} width={phone ? 270 : 680} height={phone ? (scopeRow ? 44 : 18) : 40} rx="5" fill="var(--bg)" stroke="var(--line)" />
          {#if phone && scopeRow}
            <text data-precision-component={component.name} x="15" y={y + 10} class="tag strong">{t(component.phoneName, component.phoneNameZh)}</text>
            <text x="15" y={y + 22} class="tag">{t('gate picks a model piece · float; others: BF16', 'gate 选择小型子网络并为 float；其余为 BF16')}</text>
          {:else}
            <text data-precision-component={component.name} x={phone ? 15 : 20} y={y + (phone ? 14 : 26)} class="tag strong">{t(phone ? component.phoneName : component.name, phone ? component.phoneNameZh : component.nameZh)}</text>
          {/if}
          <text x={phone ? 110 : (scopeRow ? 370 : 270)} y={y + (phone ? (scopeRow ? 35 : 14) : 26)} class="tag">{scopeRow ? t(phone ? 'above' : 'in rows 1–2', phone ? '上两行' : '在第 1–2 行') : `${component.params.toFixed(component.params < 1 ? 2 : 1)}B`}</text>
          <g opacity={phase >= 1 ? 1 : 0.12} style="transition: opacity 450ms">
            <text data-precision-fp8={component.name} x={phone ? (scopeRow ? 150 : 145) : (scopeRow ? 470 : 360)} y={y + (phone ? (scopeRow ? 35 : 14) : 26)} class="tag">{component.fp8 === 'selected' ? QWEN_FP8_BITS_PER_WEIGHT : QWEN_BF16_BITS_PER_WEIGHT} {t(component.fp8, component.fp8Zh)}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0.12} style="transition: opacity 450ms">
            <text data-precision-int4={component.name} x={phone ? 215 : (scopeRow ? 550 : 535)} y={y + (phone ? (scopeRow ? 35 : 14) : 26)} class="tag">{scopeRow ? t(phone ? '16' : '16 · gate: float; others: BF16', phone ? '16' : '16 · gate：float；其余：BF16') : `${component.int4 === 'BF16' ? QWEN_BF16_BITS_PER_WEIGHT : QWEN_INT4_BITS_PER_WEIGHT} ${t(phone ? (component.int4 === 'BF16' ? 'BF16' : 'layers*') : component.int4, phone ? (component.int4 === 'BF16' ? 'BF16' : '层*') : component.int4Zh)}`}</text>
          </g>
        {/each}
        <g opacity={phase >= 2 ? 1 : 0.12} style="transition: opacity 350ms">
          <text data-int4-scope x={phone ? 15 : 20} y={phone ? 244 : 440} class="tag">{phone ? t(`* thinker.model.layers · ${QWEN_INT4_GROUP_SIZE} weights/group`, `* thinker.model.layers · 每组 ${QWEN_INT4_GROUP_SIZE} 个权重`) : t(`* thinker.model.layers only · ${QWEN_INT4_GROUP_SIZE} weights/group · mlp.gate picks a model piece · 16-bit float`, `* 仅 thinker.model.layers · 每组 ${QWEN_INT4_GROUP_SIZE} 个权重 · mlp.gate 选择小型子网络 · 16-bit float`)}</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0.12} style="transition: opacity 350ms">
          {#if phone}
            <text data-kv-boundary x="15" y="264" class="tag">{t('KV + working memory = separate runtime budgets', 'KV 和工作显存 = 分开的运行预算')}</text>
          {:else}
            <text data-kv-boundary x="20" y="470" class="tag">{t(`BF16 thinker KV (Step 5): ${QWEN_VIDEO_TEST_KV_LAYERS} × ${QWEN_VIDEO_TEST_KV_HEADS} × ${QWEN_VIDEO_TEST_KV_HEAD_DIM} × 2 × ${QWEN_VIDEO_TEST_WEIGHT_BYTES} B = ${QWEN_VIDEO_TEST_KV_LAYOUT_BYTES_PER_TOKEN.toLocaleString('en-US')} B/token`, `第 5 步 BF16 thinker KV：${QWEN_VIDEO_TEST_KV_LAYERS} × ${QWEN_VIDEO_TEST_KV_HEADS} × ${QWEN_VIDEO_TEST_KV_HEAD_DIM} × 2 × ${QWEN_VIDEO_TEST_WEIGHT_BYTES} B = 每 token ${QWEN_VIDEO_TEST_KV_LAYOUT_BYTES_PER_TOKEN.toLocaleString('en-US')} B`)}</text>
          {/if}
          <text data-size-comparison={phone ? true : undefined} x={phone ? 15 : 20} y={phone ? 284 : 500} class="tag">{phone ? t('30.5B ≈ 9 × 3.3B', '30.5B 约为 3.3B 的 9 倍') : t('working memory = temporary space while the model runs', '工作显存 = 模型运行时使用的临时空间')}</text>
          {#if !phone}
            <text x="20" y="530" class="tag strong">{t('KV + working memory: separate budgets · no GB total', 'KV 和工作显存另算 · 本表没有 GB 总账')}</text>
            <text data-size-comparison x="20" y="560" class="tag">{t('30.5B ≈ 9 × 3.3B', '30.5B 约为 3.3B 的 9 倍')}</text>
          {/if}
        </g>
        {#if !phone}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote" opacity={phase >= 3 ? 1 : 0.12} style="transition: opacity 350ms">{t('No measured winner · Step 10 keeps independent fit, readiness, quality and local A/B checks', '没有实测赢家 · 第 10 步分别检查显存、readiness、质量并做本地 A/B')}</text>{/if}
      {:else if step === 6}
        <text x={phone ? 15 : 20} y="24" class="rowlabel">{t(phone ? '4/5 · ADD A SPEECH PAIR' : '4 of 5 · CAPACITY · ADD ONE TALKER + CODE2WAV PAIR', phone ? '4/5 · 增加一对语音副本' : '4/5 · 容量 · 增加一对 TALKER + CODE2WAV')}</text>
        <text x={phone ? 15 : 20} y="49" class="tag">running cap = {t('most requests one stage works on at once', '一个 stage 同时最多处理的请求数')}</text>
        <text x={phone ? 15 : 20} y="72" class="tag">{t(phone ? 'r0=1st ·r1=2nd ·replica pair=talker_ar+code2wav' : 'r0 = first · r1 = second · replica pair = talker_ar + code2wav', 'r0=第一组 ·r1=第二组 ·replica pair=talker_ar+code2wav')}</text>
        <text x={phone ? 15 : 20} y="95" class="tag">{t(phone ? 'blue = talker or speech pair' : 'blue = talker or speech pair · white box = GPU 0 stages', phone ? '蓝 = talker 或语音副本对' : '蓝 = talker 或语音副本对 · 白框 = GPU 0 stages')}</text>
        {#if phone}
          <rect x="15" y="105" width="270" height="54" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="25" y="121" class="rowlabel">DEFAULT SPEECH</text>
          <text x="25" y="138" class="tag">GPU 0 · 2 encoders + thinker + code2wav</text>
          <text x="25" y="154" class="tag strong" style="fill: var(--accent)">GPU 1 · talker_ar · cap = {QWEN_TALKER_MAX_RUNNING_REQUESTS}</text>
          <rect x="15" y="165" width="270" height="85" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="25" y="178" class="rowlabel">REPLICA2</text>
          <text x="25" y="195" class="tag">GPU 0 · 2 encoders + thinker</text>
          <g opacity={phase >= 1 ? 1 : 0} style="transition: opacity 450ms">
            <text x="25" y="212" class="tag" style="fill: var(--accent)">GPU 1 · talker_ar@r0 + code2wav@r0</text>
            <text x="25" y="229" class="tag" style="fill: var(--accent)">GPU 2 · talker_ar@r1 + code2wav@r1</text>
          </g>
          <text data-cap-summary x="25" y="246" class="tag strong" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 350ms">{t(`2 pairs · cap = ${QWEN_TALKER_MAX_RUNNING_REQUESTS} per talker · room ≠ requests/s`, `两对 · 每个 talker 上限 ${QWEN_TALKER_MAX_RUNNING_REQUESTS} · 容量 ≠ 每秒请求数`)}</text>
        {:else}
        {#each [
          { x: 20, y: 125, w: 320, h: 340, replica2: false },
          { x: 380, y: 125, w: 320, h: 340, replica2: true },
        ] as panel}
          <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x={panel.x + 14} y={panel.y + 27} class="rowlabel">{panel.replica2 ? 'REPLICA2' : 'DEFAULT SPEECH'}</text>
          <rect x={panel.x + 14} y={panel.y + 72} width={panel.w - 28} height="65" rx="7" fill="var(--bg)" stroke="var(--faint)" />
          <text x={panel.x + 25} y={panel.y + 98} class="tag strong">{panel.replica2 ? 'GPU 0 · 2 encoders + thinker' : 'GPU 0 · 2 encoders + thinker + code2wav'}</text>
          <text x={panel.x + 25} y={panel.y + 123} class="tag">{panel.replica2 ? t('code2wav moves to r0 + r1', 'code2wav 移到 r0 + r1') : t('code2wav stays here', 'code2wav 留在这里')}</text>
          {#if !panel.replica2}
            <rect x={panel.x + 14} y={panel.y + 155} width={panel.w - 28} height="70" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={panel.x + 25} y={panel.y + 181} class="tag strong">GPU 1 · talker_ar</text>
            <text x={panel.x + 25} y={panel.y + 207} class="formula">talker cap = {QWEN_TALKER_MAX_RUNNING_REQUESTS}</text>
          {:else}
            {#each [0, 1] as replica}
              <g opacity={phase >= 1 ? 1 : 0} style="transition: opacity 450ms">
                <rect x={panel.x + 14} y={panel.y + 150 + replica * 68} width={panel.w - 28} height="58" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
                <text x={panel.x + 25} y={panel.y + 175 + replica * 68} class="tag strong">GPU {replica + 1} · talker_ar@r{replica} + code2wav@r{replica}</text>
                <text x={panel.x + 25} y={panel.y + 198 + replica * 68} class="formula">talker cap = {QWEN_TALKER_MAX_RUNNING_REQUESTS}</text>
              </g>
            {/each}
          {/if}
          <text x={panel.x + 25} y={panel.y + (phone ? (panel.replica2 ? 320 : 250) : 315)} class="tag strong" opacity={!panel.replica2 || phase >= 2 ? 1 : 0} style="transition: opacity 350ms">{panel.replica2 ? t('two pairs · same cap per talker', '两对副本 · 每个 talker 上限相同') : t('one talker · code2wav stays on GPU 0', '一个 talker · code2wav 留在 GPU 0')}</text>
        {/each}
        {/if}
        {#if !phone}<text data-cap-summary x={W / 2} y="520" text-anchor="middle" class="tag strong" opacity={phase >= 2 ? 1 : 0.12} style="transition: opacity 350ms">{t('Caps configure room; they do not measure completed requests per second.', '上限配置容量，不测量每秒完成多少请求。')}</text>{/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t('unchanged: preprocessing · 2 encoders · thinker · decode', '不变：preprocessing · 2 encoders · thinker · decode') : t('Unchanged: preprocessing · image_encoder · audio_encoder · thinker · decode', '不变：preprocessing · image_encoder · audio_encoder · thinker · decode')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Pairing keeps code2wav on one GPU; custom policies differ', '配对让 code2wav 留在一卡；自定义策略可能不同') : t('Default pairing keeps each code2wav stream on one GPU; a custom policy need not preserve it.', '默认配对让每路 code2wav 流留在一卡；自定义策略不保证这种配对。')}</text>
      {:else if step === 7}
        <text x={phone ? 15 : 20} y="24" class="rowlabel">{t(phase < 4 ? phone ? '4/5 · TWO CODEC POOLS' : '4 of 5 · CAPACITY · EACH CODE2WAV PROCESS OWNS A POOL' : phone ? '4/5 · POOL FULL' : '4 of 5 · CAPACITY · WHAT HAPPENS WHEN A POOL IS FULL?', phase < 4 ? phone ? '4/5 · 两个 CODEC 状态池' : '4/5 · 容量 · 每个 CODE2WAV 进程各有状态池' : '4/5 · 状态池满了')}</text>
        <text x={phone ? 15 : 20} y="49" class="tag">{phase < 4 ? t('codec state slot = saved decoder state for one stream', 'codec 状态位 = 一路声音保存的 decoder 状态') : t(phone ? 'slot = saved state · stateless = none between windows' : 'codec slot = saved state · stateless = no saved state between windows', '状态位 = 保存状态 · 无状态 = 窗口间不保存')}</text>
        <text x={phone ? 15 : 20} y="72" class="tag">{phase < 4 ? t('Step 7: each talker can run at most 32 requests', '第 7 步：每个 talker 最多同时处理 32 个请求') : t(phone ? `each: 2×32=${QWEN_REPLICA2_CODEC_STATE_SLOTS} slots · r0 pool ≠ r1 pool` : `each code2wav: 2 talkers × 32 = ${QWEN_REPLICA2_CODEC_STATE_SLOTS} slots · two separate pools`, `每个：2×32=${QWEN_REPLICA2_CODEC_STATE_SLOTS} 位 · r0 池 ≠ r1 池`)}</text>
        <text x={phone ? 15 : 20} y="95" class="tag">{phase < 4 ? t(phone && phase === 0 ? 'blue = capacity inputs' : 'blue = capacity inputs · orange = codec state slots', phone && phase === 0 ? '蓝 = 容量计算输入' : '蓝 = 容量计算输入 · 橙 = codec 状态位') : t(phone ? 'orange=full pool · blue=new · grey=old/discarded' : 'orange = full pool · blue = new frames/sound · grey = old frames/discarded sound', '橙 = 满池 · 蓝 = 新帧/新声音 · 灰 = 旧帧/丢弃声音')}</text>
        {#if phase < 4}
        {#if phone}
          <rect x="15" y="105" width="270" height="54" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="25" y="121" class="rowlabel">DEFAULT SPEECH</text>
          <text x="25" y="138" class="tag" style="fill: var(--accent)">talker_ar × 1 · running cap = {QWEN_TALKER_MAX_RUNNING_REQUESTS}</text>
          <g opacity={phase >= 1 ? 1 : 0} style="transition: opacity 450ms">
            <rect data-pool-swatch="default" x="25" y="146" width="8" height="8" rx="2" fill="var(--gen)" />
            <text x="39" y="154" class="tag" style="fill: var(--fg)">{t(`code2wav: 32 × 1 = ${QWEN_TALKER_MAX_RUNNING_REQUESTS} slots · one pool`, `code2wav：32 × 1 = ${QWEN_TALKER_MAX_RUNNING_REQUESTS} 位 · 独立池`)}</text>
          </g>
          <rect x="15" y="165" width="270" height="85" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="25" y="178" class="rowlabel">REPLICA2</text>
          <text x="25" y="195" class="tag" style="fill: var(--accent)">{t(`each code2wav: 2 talkers × 32 = ${QWEN_REPLICA2_CODEC_STATE_SLOTS}`, `每个 code2wav：2 个 talker × 32 = ${QWEN_REPLICA2_CODEC_STATE_SLOTS}`)}</text>
          <g opacity={phase >= 2 ? 1 : 0} style="transition: opacity 450ms">
            <rect data-pool-swatch="r0" x="25" y="204" width="8" height="8" rx="2" fill="var(--gen)" />
            <text x="39" y="212" class="tag" style="fill: var(--fg)">code2wav@r0 · {t(`own pool · ${QWEN_REPLICA2_CODEC_STATE_SLOTS} slots`, `独立池 · ${QWEN_REPLICA2_CODEC_STATE_SLOTS} 位`)}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} style="transition: opacity 450ms">
            <rect data-pool-swatch="r1" x="25" y="221" width="8" height="8" rx="2" fill="var(--gen)" />
            <text x="39" y="229" class="tag" style="fill: var(--fg)">code2wav@r1 · {t(`own pool · ${QWEN_REPLICA2_CODEC_STATE_SLOTS} slots`, `独立池 · ${QWEN_REPLICA2_CODEC_STATE_SLOTS} 位`)}</text>
          </g>
          <text data-pool-summary x="25" y="246" class="tag strong" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 350ms">{t('two processes · two pools · slots ≠ throughput', '两个进程 · 两个独立池 · 状态位 ≠ 吞吐')}</text>
        {:else}
        {#each [
          { x: 20, y: 125, w: 320, h: 420, replica2: false },
          { x: 380, y: 125, w: 320, h: 420, replica2: true },
        ] as panel}
          <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x={panel.x + 14} y={panel.y + 27} class="rowlabel">{panel.replica2 ? 'REPLICA2' : 'DEFAULT SPEECH'}</text>
          {#if !panel.replica2}
            <rect x={panel.x + 14} y={panel.y + 55} width={panel.w - 28} height="58" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={panel.x + 25} y={panel.y + 80} class="tag strong">talker_ar × 1</text>
            <text x={panel.x + 25} y={panel.y + 103} class="formula">running cap = {QWEN_TALKER_MAX_RUNNING_REQUESTS}</text>
            <text x={panel.x + panel.w / 2} y={panel.y + 133} text-anchor="middle" class="tag">↓ {t('reserve for every talker', '为所有 talker 预留')}</text>
            <g opacity={phase >= 1 ? 1 : 0} style="transition: opacity 450ms">
              <rect x={panel.x + 14} y={panel.y + 150} width={panel.w - 28} height="62" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x={panel.x + 25} y={panel.y + 174} class="tag strong">code2wav · {t('own pool', '独立状态池')}</text>
              <text x={panel.x + 25} y={panel.y + 200} class="formula">codec_state_slots = 32 × 1 = {QWEN_TALKER_MAX_RUNNING_REQUESTS}</text>
            </g>
            <text x={panel.x + 25} y={panel.y + 255} class="tag">{t('one process · one pool', '一个进程 · 一个状态池')}</text>
          {:else}
            {#each [0, 1] as replica}
              <rect x={panel.x + 14} y={panel.y + 55 + replica * 170} width={panel.w - 28} height="58" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={panel.x + 25} y={panel.y + 80 + replica * 170} class="tag strong">talker_ar@r0 + talker_ar@r1</text>
              <text x={panel.x + 25} y={panel.y + 103 + replica * 170} class="formula">{QWEN_SPEECH_REPLICA2_COUNT} {t('talkers', '个 talker')} × {QWEN_TALKER_MAX_RUNNING_REQUESTS} {t('cap', '上限')} = {QWEN_REPLICA2_CODEC_STATE_SLOTS}</text>
              <text x={panel.x + panel.w / 2} y={panel.y + 133 + replica * 170} text-anchor="middle" class="tag">↓ {t('pool sized for both talkers', '状态池按两个 talker 预留')}</text>
              <g opacity={phase >= 2 + replica ? 1 : 0} style="transition: opacity 450ms">
                <rect x={panel.x + 14} y={panel.y + 150 + replica * 170} width={panel.w - 28} height="62" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
                <text x={panel.x + 25} y={panel.y + 174 + replica * 170} class="tag strong">code2wav@r{replica} · {t('own pool', '独立状态池')}</text>
                <text x={panel.x + 25} y={panel.y + 200 + replica * 170} class="formula">32 × {QWEN_SPEECH_REPLICA2_COUNT} talkers = {QWEN_REPLICA2_CODEC_STATE_SLOTS} slots</text>
              </g>
            {/each}
            <text x={panel.x + 25} y={panel.y + (phone ? 420 : 410)} class="tag strong" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 350ms">{t('two processes · two separate 64-slot pools', '两个进程 · 两个独立的 64 位状态池')}</text>
          {/if}
        {/each}
        {/if}
        {:else}
          {@const fx = phone ? 15 : 20}
          {@const fy = phone ? 105 : 125}
          {@const fw = phone ? 270 : 680}
          {@const pad = phone ? 10 : 20}
          {@const gap = phone ? 10 : 20}
          {@const innerW = fw - 2 * pad}
          {@const topW = (innerW - gap) / 2}
          {@const oldW = innerW * QWEN_POOL_FULL_EXAMPLE_CONTEXT_FRAMES / QWEN_POOL_FULL_EXAMPLE_INPUT_FRAMES}
          {@const newW = innerW * QWEN_STREAM_CHUNK_FRAMES / QWEN_POOL_FULL_EXAMPLE_INPUT_FRAMES}
          <rect x={fx} y={fy} width={fw} height={phone ? 145 : 420} rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x={fx + pad} y={fy + (phone ? 15 : 24)} class="rowlabel">{t(phone ? 'CONSTRUCTED S · FULL POOL ON FIRST CODES' : 'CONSTRUCTED STREAM S · ITS FIRST CODES FIND A FULL POOL', '构造流 S · 首个 codes 到时状态池已满')}</text>
          <rect data-full-pool x={fx + pad} y={fy + (phone ? 21 : 36)} width={topW} height={phone ? 22 : 58} rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={fx + pad + topW / 2} y={fy + (phone ? 36 : 60)} text-anchor="middle" class="tag strong">{QWEN_REPLICA2_CODEC_STATE_SLOTS} / {QWEN_REPLICA2_CODEC_STATE_SLOTS} · {t('FULL', '已满')}</text>
          {#if !phone}<text x={fx + pad + topW / 2} y={fy + 82} text-anchor="middle" class="tag">{t('no free codec-state slot', '没有空闲 codec 状态位')}</text>{/if}
          <g data-stream-s opacity={phase >= 4 ? 1 : 0} style="transition: opacity 450ms">
            <rect x={fx + pad + topW + gap} y={fy + (phone ? 21 : 36)} width={topW} height={phone ? 22 : 58} rx="7" fill="var(--bg)" stroke="var(--line)" />
            <text x={fx + pad + topW + gap + topW / 2} y={fy + (phone ? 36 : 60)} text-anchor="middle" class="tag strong">S · {t('ACCEPTED', '已接收')}</text>
            {#if !phone}<text x={fx + pad + topW + gap + topW / 2} y={fy + 82} text-anchor="middle" class="tag">{t('not rejected', '没有拒绝请求')}</text>{/if}
          </g>
          <text data-stream-state x={fx + pad} y={fy + (phone ? 55 : 112)} class="tag strong" opacity={phase >= 4 ? 1 : 0}>{t(phone ? 'S: stateless for life · no saved decoder state' : 'S becomes stateless for life: no decoder state is saved between windows', 'S：始终无状态 · 窗口间不保存 decoder 状态')}</text>
          <g opacity={phase >= 5 ? 1 : 0} style="transition: opacity 450ms">
            <text x={fx + pad} y={fy + (phone ? 69 : 145)} class="tag">{t(phone ? `after ${QWEN_POOL_FULL_EXAMPLE_EMITTED_FRAMES} · min(${QWEN_STREAM_LEFT_CONTEXT_FRAMES},${QWEN_POOL_FULL_EXAMPLE_EMITTED_FRAMES})+${QWEN_STREAM_CHUNK_FRAMES}=${QWEN_POOL_FULL_EXAMPLE_INPUT_FRAMES} in` : `later window · ${QWEN_POOL_FULL_EXAMPLE_EMITTED_FRAMES} frames already emitted · min(${QWEN_STREAM_LEFT_CONTEXT_FRAMES}, ${QWEN_POOL_FULL_EXAMPLE_EMITTED_FRAMES}) + ${QWEN_STREAM_CHUNK_FRAMES} = ${QWEN_POOL_FULL_EXAMPLE_INPUT_FRAMES} frames enter code2wav`, `已发 ${QWEN_POOL_FULL_EXAMPLE_EMITTED_FRAMES} 帧 · min(${QWEN_STREAM_LEFT_CONTEXT_FRAMES},${QWEN_POOL_FULL_EXAMPLE_EMITTED_FRAMES})+${QWEN_STREAM_CHUNK_FRAMES}=${QWEN_POOL_FULL_EXAMPLE_INPUT_FRAMES} 帧输入`)}</text>
            <rect data-old-input x={fx + pad} y={fy + (phone ? 75 : 160)} width={oldW} height={phone ? 16 : 42} rx="5" fill="var(--faint)" />
            <rect data-new-input x={fx + pad + oldW} y={fy + (phone ? 75 : 160)} width={newW} height={phone ? 16 : 42} rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={fx + pad + oldW / 2} y={fy + (phone ? 87 : 186)} text-anchor="middle" class="tag">{QWEN_POOL_FULL_EXAMPLE_CONTEXT_FRAMES} {t('old', '旧帧')}</text>
            <text x={fx + pad + oldW + newW / 2} y={fy + (phone ? 87 : 186)} text-anchor="middle" class="tag strong">{QWEN_STREAM_CHUNK_FRAMES} {t('new', '新帧')}</text>
          </g>
          {#if !phone}<text x={W / 2} y={fy + 230} text-anchor="middle" class="formula" opacity={phase >= 6 ? 1 : 0}>code2wav · {QWEN_POOL_FULL_EXAMPLE_INPUT_FRAMES} {t('frames decoded', '帧输入解码')}</text>{/if}
          <g opacity={phase >= 6 ? 1 : 0} style="transition: opacity 450ms">
            <rect data-old-output x={fx + pad} y={fy + (phone ? 97 : 250)} width={topW} height={phone ? 32 : 78} rx="7" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="4 3" />
            <text x={fx + pad + topW / 2} y={fy + (phone ? 110 : 277)} text-anchor="middle" class="tag">{QWEN_POOL_FULL_EXAMPLE_CONTEXT_FRAMES} {t('old-frame sounds', '帧旧声音')}</text>
            <text x={fx + pad + topW / 2} y={fy + (phone ? 124 : 305)} text-anchor="middle" class="tag strong">{t('DISCARD', '丢弃')}</text>
          </g>
          <g opacity={phase >= 7 ? 1 : 0} style="transition: opacity 450ms">
            <rect data-new-output x={fx + pad + topW + gap} y={fy + (phone ? 97 : 250)} width={topW} height={phone ? 32 : 78} rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={fx + pad + topW + gap + topW / 2} y={fy + (phone ? 110 : 277)} text-anchor="middle" class="tag strong">{QWEN_STREAM_CHUNK_FRAMES} {t('new-frame sounds', '帧新声音')}</text>
            <text x={fx + pad + topW + gap + topW / 2} y={fy + (phone ? 124 : 305)} text-anchor="middle" class="tag strong">{t('SEND', '发出')}</text>
          </g>
          <text data-fallback-work x={fx + pad} y={fy + (phone ? 141 : 390)} class="tag strong" opacity={phase >= 7 ? 1 : 0}>{t(phone ? `${QWEN_POOL_FULL_EXAMPLE_INPUT_FRAMES} decoded → ${QWEN_STREAM_CHUNK_FRAMES} sent · reread = extra work` : `${QWEN_POOL_FULL_EXAMPLE_INPUT_FRAMES} frames decoded → ${QWEN_POOL_FULL_EXAMPLE_CONTEXT_FRAMES} old sounds discarded + ${QWEN_STREAM_CHUNK_FRAMES} new sounds sent · rereading adds work`, `${QWEN_POOL_FULL_EXAMPLE_INPUT_FRAMES} 帧解码 → 只发 ${QWEN_STREAM_CHUNK_FRAMES} 帧 · 重读增加工作`)}</text>
        {/if}
        {#if !phone}<text data-pool-summary x={W / 2} y="580" text-anchor="middle" class="tag strong" opacity={phase >= 3 ? 1 : 0.12} style="transition: opacity 350ms">{phase < 4 ? t('Slots configure room; they do not double throughput.', '状态位配置容量，不代表吞吐翻倍。') : t('The request continues without saved state; capacity does not double throughput.', '请求不保存状态也能继续；状态位容量不代表吞吐翻倍。')}</text>{/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phase < 4 ? phone ? t('Full pool: stateless left-context fallback', '状态池满：退回左侧上下文的无状态解码') : t('A full pool falls back to stateless left-context decoding; it does not reject the stream.', '状态池满时退回看左侧上下文的无状态解码，不会拒绝这路流。') : phone ? t('Rereading adds work · latency not measured', '重读增加工作 · 本章未实测延迟') : t('Rereading old frames can add work; this chapter reports no measured latency cost or benefit.', '重读旧帧可能增加工作；本章没有实测延迟成本或收益。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Capacity covers both; pairing routes to one', '容量覆盖两个 talker；配对只选一路') : t('Capacity covers both talkers; default pairing routes each stream to one code2wav process.', '容量按两个 talker 计算；默认配对把每路流交给一个 code2wav 进程。')}</text>
      {:else if step === 8}
        <text x={phone ? 15 : 20} y="24" class="rowlabel">{t(phone ? '5/5 · HEALTH BEFORE SPEED' : '5 of 5 · EVIDENCE · HEALTH BEFORE SPEED', phone ? '5/5 · 先能跑，再测速' : '5/5 · 证据 · 先确认能跑，再测快慢')}</text>
        <text x={phone ? 15 : 20} y="49" class="tag">readiness = {t('a startup health check, not a speed result', '启动健康检查，不是速度结果')}</text>
        <text x={phone ? 15 : 20} y="72" class="tag">{phone ? t('sgl-omni serve · replica2.yaml · port 8091', 'sgl-omni serve · replica2.yaml · 端口 8091') : t('LAUNCH · sgl-omni serve --config examples/configs/qwen3_omni_speech_replica2.yaml --port 8091', '启动 · sgl-omni serve --config examples/configs/qwen3_omni_speech_replica2.yaml --port 8091')}</text>
        <text x={phone ? 15 : 20} y="95" class="tag strong">{phone ? t('POST /v1/chat/completions×2→HTTP 200×2→UP→A/B', 'POST /v1/chat/completions×2→HTTP 200×2→UP→A/B') : t('POST /v1/chat/completions ×2 → HTTP 200 ×2 → UP → A/B', 'POST /v1/chat/completions ×2 → HTTP 200 ×2 → UP → A/B')}</text>
        {#if phone}
          {#if phase <= 3}
            <g data-phone-readiness>
              <rect x="15" y="105" width="270" height="135" rx="11" fill="var(--accent-soft)" fill-opacity="0.25" stroke="var(--accent)" />
              <text x="27" y="120" class="rowlabel">{t('STARTUP READINESS · two in order', '启动就绪检查 · 依次两个')}</text>
              <text x="27" y="135" class="tag">{t(`["text","audio"] · small image · ${QWEN_WARMUP_AUDIO_SECONDS} s audio`, `["text","audio"] · 小图 · ${QWEN_WARMUP_AUDIO_SECONDS} 秒声音`)}</text>
              <text x="27" y="150" class="tag">{t(`short instruction · ≤ ${QWEN_WARMUP_MAX_NEW_TOKENS} tokens / stage`, `短指令 · 每生成 stage ≤ ${QWEN_WARMUP_MAX_NEW_TOKENS} tokens`)}</text>
              <text x="27" y="165" class="tag">{t('POST /v1/chat/completions → HTTP 200', 'POST /v1/chat/completions → HTTP 200')}</text>
              <text x="27" y="180" class="tag strong">max(process.num_replicas) = {QWEN_SPEECH_REPLICA2_COUNT} {t('warmups', '个预热请求')}</text>
              {#each [0, 1] as replica}
                {@const done = phase >= (replica === 0 ? 1 : 3)}
                {@const sending = replica === 0 ? phase === 0 : phase === 2}
                <rect data-phone-warmup={replica} x="27" y={184 + replica * 21} width="246" height="18" rx="6" fill={done ? 'var(--accent-soft)' : 'var(--bg)'} stroke="var(--accent)" />
                <text x="150" y={198 + replica * 21} text-anchor="middle" class="tag strong">warmup {replica + 1} · {done ? 'HTTP 200 ✓' : sending ? t('sending…', '发送中…') : t('waiting', '等待')}</text>
              {/each}
              <text data-phone-server-status x="150" y="235" text-anchor="middle" class="tag strong">{phase >= 3 ? t(`UP · ${QWEN_SPEECH_REPLICA2_COUNT} / ${QWEN_SPEECH_REPLICA2_COUNT} HTTP 200`, `就绪 · ${QWEN_SPEECH_REPLICA2_COUNT} / ${QWEN_SPEECH_REPLICA2_COUNT} 个 HTTP 200`) : t(`STARTING · ${phase >= 1 ? 1 : 0} / ${QWEN_SPEECH_REPLICA2_COUNT} HTTP 200`, `启动中 · ${phase >= 1 ? 1 : 0} / ${QWEN_SPEECH_REPLICA2_COUNT} 个 HTTP 200`)}</text>
            </g>
          {:else if phase <= 5}
            <g data-phone-ab>
              <rect x="15" y="105" width="270" height="130" rx="11" fill="var(--gen-soft)" fill-opacity="0.25" stroke="var(--gen)" />
              <text x="27" y="120" class="rowlabel">{t('A/B MEASUREMENT', 'A/B 测量')}</text>
              <text x="27" y="136" class="tag strong">{t('same requests · one deployment choice changes', '同样请求 · 只改一个部署选择')}</text>
              <text x="27" y="152" class="tag">{t('fixed: inputs · sampling · hardware · warmup', '固定：输入 · 采样 · 硬件 · 预热')}</text>
              <text data-phone-ab-choice x="27" y="170" class="tag strong">{t('A first choice ↔ B one change', 'A 第一个选择 ↔ B 只改一项')}</text>
              <g opacity={phase >= 5 ? 1 : 0} style="transition: opacity 450ms">
                <text data-phone-client-record x="27" y="194" class="tag strong">{t('client: first audio · total request time', '客户端：首音 · 整个请求耗时')}</text>
                <text data-phone-listener-record x="27" y="214" class="tag strong">{t('listener: playback stalls', '听者：播放卡顿')}</text>
              </g>
            </g>
          {:else}
            <g data-phone-listener-clock>
              <rect x="15" y="105" width="270" height="130" rx="11" fill="var(--gen-soft)" fill-opacity="0.25" stroke="var(--gen)" />
              <text x="27" y="120" class="rowlabel">{t(`LISTENER CLOCK · ${QWEN_STREAM_CHUNK_FRAMES} × ${QWEN_STREAM_FRAME_MS} ms = ${QWEN_STREAM_CHUNK_MS} ms`, `听者时钟 · ${QWEN_STREAM_CHUNK_FRAMES} × ${QWEN_STREAM_FRAME_MS} ms = ${QWEN_STREAM_CHUNK_MS} ms`)}</text>
              <rect x="27" y="132" width="116" height="40" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x="85" y="150" text-anchor="middle" class="tag strong">chunk 1</text>
              <text x="85" y="166" text-anchor="middle" class="tag">{QWEN_STREAM_CHUNK_MS} ms {t('playing', '播放')}</text>
              <rect data-phone-chunk2 x="157" y="132" width="116" height="40" rx="6" fill={phase >= 7 ? 'var(--gen-soft)' : 'var(--bg)'} stroke="var(--gen)" stroke-dasharray={phase >= 7 ? 'none' : '4 3'} />
              <text x="215" y="150" text-anchor="middle" class="tag strong">chunk 2</text>
              <text x="215" y="166" text-anchor="middle" class="tag">{t(phase >= 7 ? 'ready' : 'pending', phase >= 7 ? '就绪' : '未就绪')}</text>
              <text x="150" y="196" text-anchor="middle" class="tag strong" fill="var(--eos)">{t('chunk 1 ends · late chunk 2 = stall', 'chunk 1 结束 · chunk 2 迟到就卡顿')}</text>
            </g>
          {/if}
          <text data-phone-evidence-chain x="150" y="252" text-anchor="middle" class="tag strong">{phase < 3 ? t('warmup 1 → warmup 2 → then A/B', '预热 1 → 预热 2 → 再 A/B') : phase === 3 ? t('readiness UP 2/2 → next: A/B', '就绪 2/2 → 下一步 A/B') : t('readiness UP 2/2 → A/B one choice', '就绪 2/2 → A/B 只改一项')}</text>
          <text data-phone-evidence-records x="150" y="266" text-anchor="middle" class="tag">{phase < 4 ? t('HTTP 200 = health, not speed', 'HTTP 200 = 健康，不是速度') : phase === 4 ? t('same requests · one choice', '同样请求 · 只改一项') : t('client: first audio + total · listener: stalls', '客户端：首音＋总耗时 · 听者：卡顿')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Readiness skips larger inputs and batches.', 'readiness 可能没有预热更大的输入和 batch。')}</text>
        {:else}
        {#each phone ? [
          { x: 15, y: 105, w: 270, h: 340, measure: false },
          { x: 15, y: 465, w: 270, h: 400, measure: true },
        ] : [
          { x: 20, y: 105, w: 320, h: 400, measure: false },
          { x: 380, y: 105, w: 320, h: 400, measure: true },
        ] as panel}
          <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="11" fill={panel.measure ? 'var(--gen-soft)' : 'var(--accent-soft)'} fill-opacity="0.25" stroke={panel.measure ? 'var(--gen)' : 'var(--accent)'} />
          <text x={panel.x + 15} y={panel.y + 29} class="rowlabel">{panel.measure ? t('A/B MEASUREMENT', 'A/B 测量') : t('STARTUP READINESS', '启动就绪检查')}</text>
          <text x={panel.x + 15} y={panel.y + 53} class="tag strong">{panel.measure ? t('A/B = same traffic, one choice different', 'A/B = 同样流量，只改一个选择') : t('Can two small requests finish in order?', '两个小请求能依次跑完吗？')}</text>
          {#if !panel.measure}
            <rect x={panel.x + 15} y={panel.y + 75} width={panel.w - 30} height="112" rx="8" fill="var(--bg)" stroke="var(--accent)" />
            <text x={panel.x + 27} y={panel.y + 98} class="tag">{t('small image · modalities=["text","audio"]', '小图 · modalities=["text","audio"]')}</text>
            <text x={panel.x + 27} y={panel.y + 123} class="tag">{QWEN_WARMUP_AUDIO_SECONDS} {t('second of audio + short instruction', '秒声音 + 一条短指令')}</text>
            <text x={panel.x + 27} y={panel.y + 148} class="tag">≤ {QWEN_WARMUP_MAX_NEW_TOKENS} tokens / {t('generating stage', '生成 stage')}</text>
            <text x={panel.x + 27} y={panel.y + 173} class="tag">{t('POST /v1/chat/completions → HTTP 200', 'POST /v1/chat/completions → HTTP 200')}</text>
            <text x={panel.x + panel.w / 2} y={panel.y + 209} text-anchor="middle" class="tag strong">max(process.num_replicas) = {QWEN_SPEECH_REPLICA2_COUNT} {t('warmups', '个预热请求')}</text>
            {#each [0, 1] as replica}
              {@const done = phase >= (replica === 0 ? 1 : 3)}
              {@const sending = replica === 0 ? phase === 0 : phase === 2}
              <rect x={panel.x + 15} y={panel.y + 225 + replica * 42} width={panel.w - 30} height="34" rx="7" fill={done ? 'var(--accent-soft)' : 'var(--bg)'} stroke="var(--accent)" />
              <text x={panel.x + panel.w / 2} y={panel.y + 247 + replica * 42} text-anchor="middle" class="tag strong">warmup {replica + 1} · {done ? 'HTTP 200 ✓' : sending ? t('sending…', '发送中…') : t('waiting', '等待')}</text>
            {/each}
            <text x={panel.x + panel.w / 2} y={panel.y + 326} text-anchor="middle" class="tag strong">{phase >= 3 ? t(`UP · ${QWEN_SPEECH_REPLICA2_COUNT} / ${QWEN_SPEECH_REPLICA2_COUNT} HTTP 200`, `就绪 · ${QWEN_SPEECH_REPLICA2_COUNT} / ${QWEN_SPEECH_REPLICA2_COUNT} 个 HTTP 200`) : t(`STARTING · ${phase >= 1 ? 1 : 0} / ${QWEN_SPEECH_REPLICA2_COUNT} HTTP 200`, `启动中 · ${phase >= 1 ? 1 : 0} / ${QWEN_SPEECH_REPLICA2_COUNT} 个 HTTP 200`)}</text>
          {:else}
            <g opacity={phase >= 4 ? 1 : 0} style="transition: opacity 450ms">
              <text x={panel.x + 15} y={panel.y + 84} class="tag strong">{t('KEEP FIXED', '保持不变')}</text>
              <text x={panel.x + 15} y={panel.y + 109} class="tag">{t('inputs · sampling · hardware · warmup', '输入 · 采样 · 硬件 · 预热')}</text>
              <text x={panel.x + 15} y={panel.y + 134} class="tag">{t('change one deployment choice', '只改一个部署选择')}</text>
              <text x={panel.x + panel.w / 2} y={panel.y + 178} text-anchor="middle" class="tag strong">{t('same requests for A and B', 'A 和 B 收到同样的请求')}</text>
              <rect x={panel.x + 15} y={panel.y + 193} width={(panel.w - 60) / 2} height="48" rx="8" fill="var(--bg)" stroke="var(--gen)" />
              <rect x={panel.x + 45 + (panel.w - 60) / 2} y={panel.y + 193} width={(panel.w - 60) / 2} height="48" rx="8" fill="var(--bg)" stroke="var(--gen)" />
              <text x={panel.x + 15 + (panel.w - 60) / 4} y={panel.y + 224} text-anchor="middle" class="tag strong">{t('A · first choice', 'A · 第一个选择')}</text>
              <text x={panel.x + 45 + (panel.w - 60) * 3 / 4} y={panel.y + 224} text-anchor="middle" class="tag strong">{t('B · one change', 'B · 只改一项')}</text>
            </g>
            <g opacity={phase >= 5 ? 1 : 0} style="transition: opacity 450ms">
              <rect x={panel.x + 15} y={panel.y + 254} width={panel.w - 30} height="60" rx="8" fill="var(--bg)" stroke="var(--line)" />
              <text x={panel.x + 26} y={panel.y + 279} class="tag strong">{t('BENCHMARK CLIENT RECORD', '基准客户端记录')}</text>
              <text x={panel.x + 26} y={panel.y + 302} class="tag">{t('first audio · total request time', '首音 · 整个请求的耗时')}</text>
              <rect x={panel.x + 15} y={panel.y + 326} width={panel.w - 30} height="60" rx="8" fill="var(--bg)" stroke="var(--line)" />
              <text x={panel.x + 26} y={panel.y + 351} class="tag strong">{t('LISTENER RECORD', '听者记录')}</text>
              <text x={panel.x + 26} y={panel.y + 374} class="tag">{t('playback stalls', '播放卡顿')}</text>
            </g>
          {/if}
        {/each}
        <g opacity={phase >= 6 ? 1 : 0} style="transition: opacity 450ms">
          <text x={phone ? 15 : 20} y={phone ? 890 : 535} class="rowlabel">{phone ? t(`${QWEN_STREAM_CHUNK_FRAMES} × ${QWEN_STREAM_FRAME_MS} ms = ${QWEN_STREAM_CHUNK_MS} ms · late chunk = stall`, `${QWEN_STREAM_CHUNK_FRAMES} × ${QWEN_STREAM_FRAME_MS} ms = ${QWEN_STREAM_CHUNK_MS} ms · 迟到就卡顿`) : t(`LISTENER CLOCK · ${QWEN_STREAM_CHUNK_FRAMES} frames × ${QWEN_STREAM_FRAME_MS} ms = ${QWEN_STREAM_CHUNK_MS} ms`, `听者时钟 · ${QWEN_STREAM_CHUNK_FRAMES} 帧 × ${QWEN_STREAM_FRAME_MS} ms = ${QWEN_STREAM_CHUNK_MS} ms`)}</text>
          {#if phone}
            <rect x="15" y="915" width="125" height="45" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="77" y="935" text-anchor="middle" class="tag strong">chunk 1</text>
            <text x="77" y="954" text-anchor="middle" class="tag">{QWEN_STREAM_CHUNK_MS} ms {t('playing', '播放')}</text>
            <rect x="160" y="915" width="125" height="45" rx="6" fill={phase >= 7 ? 'var(--gen-soft)' : 'var(--bg)'} stroke="var(--gen)" stroke-dasharray={phase >= 7 ? 'none' : '4 3'} />
            <text x="222" y="935" text-anchor="middle" class="tag strong">chunk 2</text>
            <text x="222" y="954" text-anchor="middle" class="tag">{t(phase >= 7 ? 'ready' : 'pending', phase >= 7 ? '就绪' : '未就绪')}</text>
            <line x1="150" y1="905" x2="150" y2="970" stroke="var(--eos)" stroke-width="1.5" stroke-dasharray="4 3" />
            <text x="150" y="990" text-anchor="middle" class="tag strong" fill="var(--eos)">{t('chunk 1 ends · late chunk 2 = stall', 'chunk 1 结束 · chunk 2 迟到就卡顿')}</text>
          {:else}
            <rect x="20" y="550" width="250" height="34" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="145" y="572" text-anchor="middle" class="tag strong">chunk 1 · {QWEN_STREAM_CHUNK_MS} ms {t('playing', '播放')}</text>
            <rect x="290" y="550" width="190" height="34" rx="6" fill={phase >= 7 ? 'var(--gen-soft)' : 'var(--bg)'} stroke="var(--gen)" stroke-dasharray={phase >= 7 ? 'none' : '4 3'} />
            <text x="385" y="572" text-anchor="middle" class="tag strong">chunk 2 · {t(phase >= 7 ? 'ready' : 'pending', phase >= 7 ? '就绪' : '未就绪')}</text>
            <line x1="510" y1="540" x2="510" y2="594" stroke="var(--eos)" stroke-width="1.5" stroke-dasharray="4 3" />
            <text x="525" y="562" class="tag strong" fill="var(--eos)">{t('chunk 1 ends', 'chunk 1 结束')}</text>
            <text x="525" y="585" class="tag">{t('late chunk 2 = stall', 'chunk 2 迟到就卡顿')}</text>
          {/if}
        </g>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Readiness skips larger inputs and batches.', 'readiness 可能没有预热更大的输入和 batch。') : t('Readiness can leave video, large batches and other input sizes unwarmed.', 'readiness 可能没有预热视频、大 batch 和其他输入大小。')}</text>
        {/if}
      {:else if step === 9}
        <text x={phone ? 15 : 20} y="24" class="rowlabel">{t(phone ? '5/5 · NOT-RUN RECORDS' : '5 of 5 · EVIDENCE · CHECKS AND NOT-RUN RECORDS', phone ? '5/5 · 未运行记录' : '5/5 · 证据 · 检查与未运行记录')}</text>
        <text x={phone ? 15 : 20} y={phone ? 44 : 49} class="tag strong">{phone ? t('RECORD TEMPLATES · real runs = 0', '记录模板 · 实际运行 = 0') : t('RECORD TEMPLATES · no real server or benchmark · real runs = 0', '记录模板 · 没有真跑服务器或 benchmark · 实际运行 = 0')}</text>
        {#if phase >= 1 && phase <= 6}
          <text x={phone ? 15 : 20} y={phone ? 62 : 72} class="tag">{t('blue outline = record changing now', '蓝框 = 现在正在变化的记录')}</text>
        {/if}
        <text x={phone ? 15 : 20} y={phone ? 74 : 92} class="tag strong">{phone ? t(`NEW EXAMPLE · ${precisionRequestRange} · cap=${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} · c=${QWEN_PLACEMENT_CONCURRENCY}`, `新算例 · ${precisionRequestRange} · 上限=${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} · c=${QWEN_PLACEMENT_CONCURRENCY}`) : t(`NEW EXAMPLE · same ${precisionRequestRange} · context cap = ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} · c = ${QWEN_PLACEMENT_CONCURRENCY}`, `新算例 · 同样 ${precisionRequestRange} · context 上限 = ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} · c = ${QWEN_PLACEMENT_CONCURRENCY}`)}</text>
        {#if phone && phase < 7}
          {@const card = [
            { title: 'SHARED CONFIG', titleZh: '同一配置', lines: [
              ['A BF16 ↔ B native FP8', 'A BF16 ↔ B native FP8'],
              [`same ${precisionRequestRange} · context cap = ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')}`, `同样 ${precisionRequestRange} · context 上限 = ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')}`],
              [`2 GPUs · GPU ${speechThinkerGpu} thinker TP1 = one process`, `两张 GPU · GPU ${speechThinkerGpu} thinker TP1 = 一个进程`],
              [`GPU ${speechTalkerGpu} talker · default speech · text + audio`, `GPU ${speechTalkerGpu} talker · 默认语音 · 文字 + 声音`],
              ['only the checkpoint changes', '只有 checkpoint 不同'],
            ] },
            { title: '1 · A FIT STATE', titleZh: '1 · A 显存状态', lines: [
              ['A BF16', 'A BF16'],
              [`${QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB.toFixed(6)} − ${QWEN_VIDEO_TEST_KV_REDUCTION_GB.toFixed(6)}`, `${QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB.toFixed(6)} − ${QWEN_VIDEO_TEST_KV_REDUCTION_GB.toFixed(6)}`],
              [`= ${QWEN_VIDEO_TEST_WITHOUT_TALKER_GB.toFixed(6)} ≤ ${QWEN_VIDEO_TEST_CARD_GB} GB · paper`, `= ${QWEN_VIDEO_TEST_WITHOUT_TALKER_GB.toFixed(6)} ≤ ${QWEN_VIDEO_TEST_CARD_GB} GB · 纸面`],
              [`free: ${QWEN_VIDEO_TEST_CARD_GB} − ${QWEN_VIDEO_TEST_WITHOUT_TALKER_GB.toFixed(6)} = ${QWEN_VIDEO_TEST_FIXED_FREE_GB.toFixed(6)} GB`, `空余：${QWEN_VIDEO_TEST_CARD_GB} − ${QWEN_VIDEO_TEST_WITHOUT_TALKER_GB.toFixed(6)} = ${QWEN_VIDEO_TEST_FIXED_FREE_GB.toFixed(6)} GB`],
              ['runtime fit: NOT RUN', '实际显存检查：NOT RUN'],
            ] },
            { title: '2 · B FIT STATE', titleZh: '2 · B 显存状态', lines: [
              ['B native FP8', 'B native FP8'],
              ["resolve this checkpoint's own total", '解析这个 checkpoint 自己的总账'],
              ['total: UNKNOWN · do not copy A', '总账：UNKNOWN · 不能照抄 A'],
              ['runtime fit: NOT RUN', '实际显存检查：NOT RUN'],
              ['A cannot prove B fits', 'A 不能证明 B 装得下'],
            ] },
            { title: '3 · A READINESS STATE', titleZh: '3 · A 就绪状态', lines: [
              ['A BF16', 'A BF16'],
              ['same small request as Step 9', '用第 9 步的同一个小请求'],
              ['readiness: NOT RUN', 'readiness：NOT RUN'],
              ['HTTP response: —', 'HTTP 响应：—'],
              ['need a real HTTP 200 before timing', '计时前需要真实 HTTP 200'],
            ] },
            { title: '4 · B READINESS STATE', titleZh: '4 · B 就绪状态', lines: [
              ['B native FP8', 'B native FP8'],
              ['same small request as Step 9', '用第 9 步的同一个小请求'],
              ['readiness: NOT RUN', 'readiness：NOT RUN'],
              ['HTTP response: —', 'HTTP 响应：—'],
              ['real A/B stays blocked', '真实 A/B 仍不能开始'],
            ] },
            { title: '5 · A RECORD TEMPLATE', titleZh: '5 · A 记录模板', lines: [
              ['A BF16 · run 1 of 5 · NOT RUN', 'A BF16 · 第 1/5 次 · NOT RUN'],
              [`input: ${precisionRequestRange} · 5 = Step 9 repeats`, `输入：${precisionRequestRange} · 5 = 第 9 步重复数`],
              ['audio_ttfp_s=[] · successful/total=—', 'audio_ttfp_s=[] · 成功数/总数=—'],
              ['valid = success + not null/∞ · failed=∞', '有效 = 成功 + 非 null/∞ · 失败=∞'],
              ['skip not_exercised · median/p90=EMPTY', '排除 not_exercised · 中位数/p90=EMPTY'],
            ] },
            { title: '6 · B RECORD TEMPLATE', titleZh: '6 · B 记录模板', lines: [
              ['B native FP8 · run 1 of 5 · NOT RUN', 'B native FP8 · 第 1/5 次 · NOT RUN'],
              [`input: ${precisionRequestRange} · 5 = Step 9 repeats`, `输入：${precisionRequestRange} · 5 = 第 9 步重复数`],
              ['audio_ttfp_s=[] · successful/total=—', 'audio_ttfp_s=[] · 成功数/总数=—'],
              ['valid = success + not null/∞ · failed=∞', '有效 = 成功 + 非 null/∞ · 失败=∞'],
              ['skip not_exercised · median/p90=EMPTY', '排除 not_exercised · 中位数/p90=EMPTY'],
            ] },
          ][phase]}
          <g data-phone-practice-card={phase} data-fit-check={phase === 1 ? 'A' : phase === 2 ? 'B' : null} data-readiness-check={phase === 3 ? 'A' : phase === 4 ? 'B' : null} data-run-record={phase === 5 ? 'A' : phase === 6 ? 'B' : null} data-state={phase === 0 ? 'config' : phase <= 2 ? 'not-run-fit' : phase <= 4 ? 'not-run-readiness' : 'not-run-record'}>
            <rect x="10" y="92" width="280" height="122" rx="10" fill="var(--accent-soft)" fill-opacity="0.25" stroke="var(--accent)" />
            <text x="24" y="110" class="rowlabel">{t(card.title, card.titleZh)}</text>
            {#each card.lines as line, i}
              <text x="24" y={130 + i * 17} class={i === 0 || i === 2 ? 'tag strong' : 'tag'}>{t(line[0], line[1])}</text>
            {/each}
          </g>
        {:else if phone}
          <g data-phone-final-map>
            <rect x="8" y="82" width="284" height="158" rx="9" fill="var(--accent-soft)" fill-opacity="0.25" stroke="var(--accent)" />
            <text x="15" y="88" class="tag strong">{t(`default speech · GPU ${speechThinkerGpu} thinker TP1 · GPU ${speechTalkerGpu} talker`, `默认语音 · GPU ${speechThinkerGpu} thinker TP1 · GPU ${speechTalkerGpu} talker`)}</text>
            <text data-fit-check="A" data-state="not-run" x="15" y="100" class="tag">{t(`A BF16 · paper ${QWEN_VIDEO_TEST_WITHOUT_TALKER_GB.toFixed(6)} · fit NOT RUN`, `A BF16 · 纸面 ${QWEN_VIDEO_TEST_WITHOUT_TALKER_GB.toFixed(6)} · 显存 NOT RUN`)}</text>
            <text data-fit-check="B" data-state="not-run" x="15" y="112" class="tag">{t('B native FP8 · total UNKNOWN · fit NOT RUN', 'B native FP8 · 总账 UNKNOWN · 显存 NOT RUN')}</text>
            <text x="15" y="124" class="tag">{t('A/B readiness: NOT RUN · HTTP result: —', 'A/B readiness：NOT RUN · HTTP 结果：—')}</text>
            <text data-run-record="A" data-state="not-run" x="15" y="136" class="tag">{t(`A: ${QWEN_BENCH_REPEATS} templates · NOT RUN`, `A：${QWEN_BENCH_REPEATS} 份模板 · NOT RUN`)}</text>
            <text data-run-record="B" data-state="not-run" x="15" y="148" class="tag">{t(`B: ${QWEN_BENCH_REPEATS} templates · 32−8=${QWEN_EXAMPLE_UNALLOCATED_TALKER_SLOTS} · NOT RUN`, `B：${QWEN_BENCH_REPEATS} 份模板 · 32−8=${QWEN_EXAMPLE_UNALLOCATED_TALKER_SLOTS} · NOT RUN`)}</text>
            <text x="15" y="160" class="tag strong">{t(`same ${precisionRequestRange} · cap=${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} · only precision changes`, `同样 ${precisionRequestRange} · 上限=${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} · 只有精度不同`)}</text>
            <text x="15" y="172" class="tag">{t('skip not_exercised · successful/total=—', '排除 not_exercised · 成功数/总数=—')}</text>
            <text x="15" y="184" class="tag">{t('valid samples=0 · failed=∞ · p90=EMPTY', '有效样本=0 · 失败=∞ · p90=EMPTY')}</text>
            <text x="15" y="196" class="tag">{t('total/stalls/memory/raw=— · quality separate', '总耗时/卡顿/显存/原始结果=— · 质量另测')}</text>
            <text x="15" y="208" class="tag strong">{t('no real records → no measured winner', '没有真实记录 → 没有实测赢家')}</text>
            <text x="15" y="220" class="tag">{t('queued audio = unread sound in the API process', 'queued audio = API 进程里等客户端读取的声音')}</text>
            <text x="15" y="232" class="tag strong">{t('client ← queued audio · reader too slow?', 'client ← queued audio · 客户端读得太慢会怎样？')}</text>
          </g>
        {:else}
          {#each [
            { name: 'A', checkpoint: 'BF16', fitPhase: 1, readyPhase: 3, recordPhase: 5, fitNote: `${QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB.toFixed(6)} − ${QWEN_VIDEO_TEST_KV_REDUCTION_GB.toFixed(6)} = ${QWEN_VIDEO_TEST_WITHOUT_TALKER_GB.toFixed(6)}`, fitNoteZh: `${QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB.toFixed(6)} − ${QWEN_VIDEO_TEST_KV_REDUCTION_GB.toFixed(6)} = ${QWEN_VIDEO_TEST_WITHOUT_TALKER_GB.toFixed(6)}`, fitDetail: `${QWEN_VIDEO_TEST_CARD_GB} − ${QWEN_VIDEO_TEST_WITHOUT_TALKER_GB.toFixed(6)} = ${QWEN_VIDEO_TEST_FIXED_FREE_GB.toFixed(6)} GB · paper only`, fitDetailZh: `${QWEN_VIDEO_TEST_CARD_GB} − ${QWEN_VIDEO_TEST_WITHOUT_TALKER_GB.toFixed(6)} = ${QWEN_VIDEO_TEST_FIXED_FREE_GB.toFixed(6)} GB · 仅纸面` },
            { name: 'B', checkpoint: 'native FP8', fitPhase: 2, readyPhase: 4, recordPhase: 6, fitNote: "total: UNKNOWN · resolve B's own total", fitNoteZh: '总账：UNKNOWN · 解析 B 自己的总账', fitDetail: 'do not infer it from A', fitDetailZh: '不能由 A 推出' },
          ] as arm, i}
            {@const fitDone = phase >= arm.fitPhase}
            {@const readyDone = phase >= arm.readyPhase}
            {@const recordOpened = phase >= arm.recordPhase}
            <g data-practice-arm={arm.name}>
              <rect x={20 + i * 360} y="112" width="320" height="396" rx="11" fill="var(--bg)" stroke="var(--line)" />
              <text x={36 + i * 360} y="138" class="tag strong">{arm.name} · {arm.checkpoint} · {t('default speech · text+audio', '默认语音 · 文字+声音')}</text>
              <text x={36 + i * 360} y="160" class="tag">{t(`GPU ${speechThinkerGpu} thinker TP1 = one process · GPU ${speechTalkerGpu} talker`, `GPU ${speechThinkerGpu} thinker TP1 = 一个进程 · GPU ${speechTalkerGpu} talker`)}</text>
              <g data-fit-check={arm.name} data-state={fitDone ? 'not-run' : 'waiting'}>
                <rect x={32 + i * 360} y="176" width="296" height="76" rx="8" fill={phase === arm.fitPhase ? 'var(--accent-soft)' : 'var(--bg)'} fill-opacity={phase === arm.fitPhase ? '0.25' : '1'} stroke={phase === arm.fitPhase ? 'var(--accent)' : 'var(--line)'} />
                <text x={46 + i * 360} y="199" class="tag strong">{fitDone ? t('runtime fit: NOT RUN', '实际显存检查：NOT RUN') : t('fit state: waiting', '显存状态：等待')}</text>
                <text x={46 + i * 360} y="220" class="tag">{t(arm.fitNote, arm.fitNoteZh)}</text>
                <text x={46 + i * 360} y="240" class="tag">{t(arm.fitDetail, arm.fitDetailZh)}</text>
              </g>
              <g data-readiness-check={arm.name} data-state={readyDone ? 'not-run' : 'waiting'}>
                <rect x={32 + i * 360} y="264" width="296" height="66" rx="8" fill={phase === arm.readyPhase ? 'var(--accent-soft)' : 'var(--bg)'} fill-opacity={phase === arm.readyPhase ? '0.25' : '1'} stroke={phase === arm.readyPhase ? 'var(--accent)' : 'var(--line)'} />
                <text x={46 + i * 360} y="288" class="tag strong">{readyDone ? t('readiness: NOT RUN · HTTP response: —', 'readiness：NOT RUN · HTTP 响应：—') : t('readiness: waiting', 'readiness：等待')}</text>
                <text x={46 + i * 360} y="314" class="tag">{t('real HTTP 200 required · Step 9 request', '需要真实 HTTP 200 · 第 9 步请求')}</text>
              </g>
              <g data-run-record={arm.name} data-state={recordOpened ? 'not-run' : 'waiting'}>
                <rect x={32 + i * 360} y="342" width="296" height="150" rx="8" fill={phase === arm.recordPhase ? 'var(--accent-soft)' : 'var(--bg)'} fill-opacity={phase === arm.recordPhase ? '0.25' : '1'} stroke={phase === arm.recordPhase ? 'var(--accent)' : 'var(--line)'} />
                <text x={46 + i * 360} y="360" class="tag strong">{recordOpened ? t(`run 1/${QWEN_BENCH_REPEATS} · Step 9 repeats · NOT RUN`, `第 1/${QWEN_BENCH_REPEATS} 次 · 第 9 步重复数 · NOT RUN`) : t('run records: waiting', '运行记录：等待')}</text>
                {#if recordOpened}
                  <text x={46 + i * 360} y="380" class="tag">{t(`input: ${precisionRequestRange} · 32−8=${QWEN_EXAMPLE_UNALLOCATED_TALKER_SLOTS} headroom`, `输入：${precisionRequestRange} · 32−8=${QWEN_EXAMPLE_UNALLOCATED_TALKER_SLOTS} 余量`)}</text>
                  <text x={46 + i * 360} y="400" class="tag">audio_ttfp_s=[] · total_s/stalls=—</text>
                  <text x={46 + i * 360} y="420" class="tag">{t('memory/raw=— · successful/total=—', '显存/原始结果=— · 成功数/总数=—')}</text>
                  <text x={46 + i * 360} y="440" class="tag">{t('valid = success + not null/∞ · samples=0', '有效 = 成功 + 非 null/∞ · 样本=0')}</text>
                  <text x={46 + i * 360} y="460" class="tag">{t('skip not_exercised · failed=∞', '排除 not_exercised · 失败=∞')}</text>
                  <text x={46 + i * 360} y="480" class="tag">{t('empty valid set → median/p90=EMPTY', '有效集合为空 → 中位数/p90=EMPTY')}</text>
                {/if}
              </g>
            </g>
          {/each}
          <text data-practice-gate x={W / 2} y="535" text-anchor="middle" class="tag strong">{phase === 0 ? t('start: same config, both checks waiting', '开始：同一配置，两边都等检查') : phase === 1 ? t('A paper arithmetic saved · runtime fit NOT RUN', '记下 A 纸面算式 · 实际显存 NOT RUN') : phase === 2 ? t('B total UNKNOWN · both runtime fit NOT RUN', 'B 总账 UNKNOWN · 两边实际显存都 NOT RUN') : phase === 3 ? t('A readiness NOT RUN · B waiting', 'A readiness NOT RUN · B 等待') : phase === 4 ? t('both readiness NOT RUN · real A/B blocked', '两边 readiness NOT RUN · 真实 A/B 不能开始') : phase === 5 ? t('A record template created · B waiting', 'A 记录模板已建立 · B 等待') : phase === 6 ? t('both record templates created · real runs = 0', '两边记录模板已建立 · 实际运行 = 0') : t('empty real records → no measured winner', '真实记录为空 → 没有实测赢家')}</text>
          {#if phase >= 7}
            <g data-phone-decision>
              <rect x="100" y="546" width="520" height="52" rx="8" fill="var(--accent-soft)" fill-opacity="0.25" stroke="var(--accent)" />
              <text x={W / 2} y="566" text-anchor="middle" class="tag">{t('real A/B: BLOCKED until fit + HTTP 200 on both arms', '真实 A/B：两边显存和 HTTP 200 都通过前不能开始')}</text>
              <text x={W / 2} y="588" text-anchor="middle" class="tag strong">{t('empty real records → no winner · quality checks run separately', '真实记录为空 → 没有赢家 · 质量检查另做')}</text>
            </g>
          {/if}
          <text x={W / 2} y="615" text-anchor="middle" class="tag">{t('queued audio = sound waiting in the API process for the client to read', 'queued audio = API 进程里等客户端读取的声音')}</text>
          <text x={W / 2} y="638" text-anchor="middle" class="tag strong">{t('client ← queued audio (API process) · What happens when the client reads too slowly?', 'client ← queued audio (API process) · 客户端读得太慢会怎样？')}</text>
        {/if}
        {#if !phone}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('BF16 is the default start; INT4 needs separate memory and quality evidence.', '先用默认 BF16；INT4 另需显存和质量证据。')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Templates document required evidence; no fit check, HTTP request or benchmark ran.', '模板只列出要收集的证据；显存检查、HTTP 请求和 benchmark 都没运行。')}</text>
        {/if}
      {/if}
      {#if PHASE_COUNTS[step] > 0}
        <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 6 : 20} label="loops" />
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh} deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .route { font-size: 11px; fill: var(--fg); }
  .route.strong, .profile-title { font-weight: 650; }
  .profile-title { font-size: 10px; fill: var(--fg); }
  @media (min-width: 901px) {
    .canvas :global(.tag), .canvas :global(.mono), .canvas :global(.rowlabel) { font-size: var(--small-desktop); }
    .canvas :global(.footnote) { font-size: var(--small-desktop-footnote); }
  }
</style>
