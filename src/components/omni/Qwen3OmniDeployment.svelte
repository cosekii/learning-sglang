<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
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
    STREAM_P90_SOONER_PERCENT,
    QWEN_PLACEMENT_CONCURRENCY,
    QWEN_SINGLE_STREAM_ISOLATION_E2E_INCREASE_PERCENT,
    COLOCATED_STAGE_SHARES,
    COLOCATED_USED_PERCENT,
    COLOCATED_FREE_PERCENT,
    QWEN_THINKER_ENCODER_RESERVE_PERCENT,
    QWEN_THINKER_EFFECTIVE_AR_PERCENT,
    QWEN_BF16_BITS_PER_WEIGHT,
    QWEN_FP8_BITS_PER_WEIGHT,
    QWEN_INT4_BITS_PER_WEIGHT,
    QWEN_BF16_ESTIMATED_MEMORY_GB,
    QWEN_FP8_ESTIMATED_MEMORY_GB,
    QWEN_INT4_ESTIMATED_MEMORY_GB,
    QWEN_FP8_MEMORY_OF_BF16_PERCENT,
    QWEN_INT4_MEMORY_OF_BF16_PERCENT,
    QWEN_SPEECH_REPLICA2_COUNT,
    QWEN_TALKER_MAX_RUNNING_REQUESTS,
    QWEN_REPLICA2_CODEC_STATE_SLOTS,
    QWEN_WARMUP_AUDIO_SECONDS,
    QWEN_WARMUP_MAX_NEW_TOKENS,
    QWEN_EXAMPLE_UNALLOCATED_TALKER_SLOTS,
    QWEN_VIDEO_TEST_CARD_GB,
    QWEN_VIDEO_TEST_THINKER_PARAMS_B,
    QWEN_VIDEO_TEST_THINKER_WEIGHT_GB,
    QWEN_VIDEO_TEST_MAX_TOKENS,
    QWEN_VIDEO_TEST_CURRENT_MAX_TOKENS,
    QWEN_VIDEO_TEST_KV_KB_PER_TOKEN,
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
  const steps = [{
    caption: "Qwen's shared realtime session uses seven stages on one GPU. Text-only and default speech are different profiles.",
    captionZh: 'Qwen 的共享 realtime session 用一卡跑 7 个 stage。纯文字和默认语音是另外两种配置。',
  }, {
    caption: 'A speech server skips the talker for text-only requests. Adding audio to output modalities sends the request through talker and code2wav.',
    captionZh: '语音服务器处理纯文字请求时，会跳过 talker。要声音才继续走 talker 和 code2wav。',
  }, {
    caption: 'Eight concurrent requests: mean p90 first audio fell from 2.68 to 1.44 seconds. Single-stream total time rose 14–17% instead.',
    captionZh: '8 路并发时，p90 首音几乎减半。单请求总耗时却增加 14–17%。',
  }, {
    caption: 'This config has no explicit AR fraction. Its thinker declares 78%, subtracts 5 percentage points, and keeps 73% for AR.',
    captionZh: '这份配置没有显式 AR 比例。78% 减 5 个百分点，AR 得 73%。',
  }, {
    caption: `The default exceeds the ${QWEN_VIDEO_TEST_CARD_GB} GB card by ${(QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB - QWEN_VIDEO_TEST_CARD_GB).toFixed(1)} GB after the talker moves. Capping context at ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} leaves ${QWEN_VIDEO_TEST_WITHOUT_TALKER_GB.toFixed(6)} GB and ${QWEN_VIDEO_TEST_FIXED_FREE_GB.toFixed(6)} GB free.`,
    captionZh: `默认移走 talker 后仍超 ${(QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB - QWEN_VIDEO_TEST_CARD_GB).toFixed(1)} GB。context 降到 ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} 后剩 ${QWEN_VIDEO_TEST_FIXED_FREE_GB.toFixed(6)} GB 空余。`,
  }, {
    caption: "Precision is the bits used to store each weight. INT4's estimate is half BF16's: 30 versus 60 GB.",
    captionZh: '精度是保存每个权重所用的 bit 数。INT4 的估计是 30 GB，约为 BF16 60 GB 的一半。',
  }, {
    caption: 'Replica2 adds a second talker and code2wav pair. Each talker keeps its 32-request running cap.',
    captionZh: 'replica2 增加第二对 talker 和 code2wav。每个 talker 仍最多同时处理 32 个请求。',
  }, {
    caption: 'Two talkers make each code2wav process reserve 64 slots. Each process owns a separate pool, not double throughput.',
    captionZh: '两个 talker 让每个 code2wav 进程预留 64 个状态位。两个进程各有独立状态池，不代表吞吐翻倍。',
  }, {
    caption: 'For replica2, readiness finishes two small requests in order. A/B then changes one choice and records client time and listener stalls separately.',
    captionZh: 'replica2 要依次跑完两个小请求，才算就绪。A/B 只改一个选择，分别记录客户端耗时和听者卡顿。',
  }, {
    caption: `Cap context at ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')}, then require BF16/FP8 memory checks and readiness. Compare precision at c=8 only after both pass.`,
    captionZh: `先把 context 降到 ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')}，BF16 和 FP8 分别查显存和 readiness。都通过后，再只比 c=8 的精度。`,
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
  const H = $derived(phone ? [326, 820, 900, 560, 930, 850, 850, 980, 1050, 980][step] : [520, 600, 650, 480, 560, 600, 580, 650, 650, 680][step]);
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
  const budgetX = (index: number, width: number, segments = budgetSegments) => segments.slice(0, index).reduce((sum, segment) => sum + segment.percent, 0) * width / 100;
  const precisionOptions = [
    { name: 'BF16', bits: QWEN_BF16_BITS_PER_WEIGHT, memory: QWEN_BF16_ESTIMATED_MEMORY_GB, ratio: 100 },
    { name: 'FP8', bits: QWEN_FP8_BITS_PER_WEIGHT, memory: QWEN_FP8_ESTIMATED_MEMORY_GB, ratio: QWEN_FP8_MEMORY_OF_BF16_PERCENT },
    { name: 'INT4', bits: QWEN_INT4_BITS_PER_WEIGHT, memory: QWEN_INT4_ESTIMATED_MEMORY_GB, ratio: QWEN_INT4_MEMORY_OF_BF16_PERCENT },
  ];
  const isCpuStage = (name: string) => name === 'preprocessing' || name === 'decode';
  const speechGpu0 = QWEN_SPEECH_DEFAULT_STAGE_PROCESSES.filter((stage) => stage.gpu === 0);
  const speechGpu1 = QWEN_SPEECH_DEFAULT_STAGE_PROCESSES.filter((stage) => stage.gpu === 1);
  const sessionGpuStageCount = QWEN_SESSION_STAGE_PROCESSES.filter(({ gpu }) => gpu !== null).length;
  const sessionCpuStageCount = QWEN_SESSION_STAGE_COUNT - sessionGpuStageCount;
  const textGpuStageCount = QWEN_TEXT_STAGES.filter((stage) => !isCpuStage(stage)).length;
  const textCpuStageCount = QWEN_TEXT_STAGE_COUNT - textGpuStageCount;
  const speechCpuStageCount = QWEN_SPEECH_DEFAULT_STAGE_PROCESSES.filter(({ gpu }) => gpu === null).length;
  const startupProfiles = [
    {
      id: 'realtime', at: 0,
      title: 'SHARED REALTIME SESSION', titleZh: '共享 REALTIME SESSION',
      summary: `${QWEN_SESSION_GPU_COUNT} GPU · ${QWEN_SESSION_PROCESS_COUNT} processes`, summaryZh: `${QWEN_SESSION_GPU_COUNT} 张卡 · ${QWEN_SESSION_PROCESS_COUNT} 个进程`,
      rows: [
        { en: `GPU 0 · ${sessionGpuStageCount} stages`, zh: `GPU 0 · ${sessionGpuStageCount} 个 stage`, strong: true },
        { en: 'image_encoder · audio_encoder', zh: 'image_encoder · audio_encoder' },
        { en: 'thinker · talker_ar · code2wav', zh: 'thinker · talker_ar · code2wav' },
        { en: `CPU · ${sessionCpuStageCount} stages`, zh: `CPU · ${sessionCpuStageCount} 个 stage`, strong: true },
        { en: 'dialog · preprocessing', zh: 'dialog · preprocessing' },
        { en: `${sessionGpuStageCount}+${sessionCpuStageCount}=${QWEN_SESSION_STAGE_COUNT} stages · ${QWEN_SESSION_PROCESS_COUNT} processes`, zh: `${sessionGpuStageCount}+${sessionCpuStageCount}=${QWEN_SESSION_STAGE_COUNT} 个 stage · ${QWEN_SESSION_PROCESS_COUNT} 个进程`, strong: true },
        { en: 'max_sessions = required', zh: 'max_sessions = 必填' },
        { en: 'cap on open sessions', zh: '已打开 session 的上限' },
      ],
    },
    {
      id: 'text', at: 1,
      title: 'TEXT-ONLY HTTP SERVER', titleZh: '纯文字 HTTP 服务器',
      summary: `${QWEN_TEXT_GPU_COUNT} GPU · ${QWEN_TEXT_PROCESS_COUNT} process`, summaryZh: `${QWEN_TEXT_GPU_COUNT} 张卡 · ${QWEN_TEXT_PROCESS_COUNT} 个进程`,
      rows: [
        { en: `GPU 0 · ${textGpuStageCount} stages`, zh: `GPU 0 · ${textGpuStageCount} 个 stage`, strong: true },
        { en: 'image_encoder · audio_encoder', zh: 'image_encoder · audio_encoder' },
        { en: 'mm_aggregate · thinker', zh: 'mm_aggregate · thinker' },
        { en: `CPU · ${textCpuStageCount} stages`, zh: `CPU · ${textCpuStageCount} 个 stage`, strong: true },
        { en: 'preprocessing · decode', zh: 'preprocessing · decode' },
        { en: `${textGpuStageCount}+${textCpuStageCount}=${QWEN_TEXT_STAGE_COUNT} stages · ${QWEN_TEXT_PROCESS_COUNT} process`, zh: `${textGpuStageCount}+${textCpuStageCount}=${QWEN_TEXT_STAGE_COUNT} 个 stage · ${QWEN_TEXT_PROCESS_COUNT} 个进程`, strong: true },
        { en: `all ${QWEN_TEXT_STAGE_COUNT} share process: pipeline`, zh: `${QWEN_TEXT_STAGE_COUNT} 个 stage 共用 process: pipeline` },
      ],
    },
    {
      id: 'speech', at: 2,
      title: 'DEFAULT SPEECH HTTP SERVER', titleZh: '默认语音 HTTP 服务器',
      summary: `${QWEN_SPEECH_DEFAULT_GPU_COUNT} GPUs · ${QWEN_SPEECH_DEFAULT_COPY_COUNT} processes`, summaryZh: `${QWEN_SPEECH_DEFAULT_GPU_COUNT} 张卡 · ${QWEN_SPEECH_DEFAULT_COPY_COUNT} 个进程`,
      rows: [
        { en: `GPU 0 · ${speechGpu0.length} stages`, zh: `GPU 0 · ${speechGpu0.length} 个 stage`, strong: true },
        { en: 'image_encoder · audio_encoder', zh: 'image_encoder · audio_encoder' },
        { en: 'thinker · code2wav', zh: 'thinker · code2wav' },
        { en: `GPU 1 · ${speechGpu1[0].stage}`, zh: `GPU 1 · ${speechGpu1[0].stage}`, strong: true },
        { en: `CPU · ${speechCpuStageCount} stages`, zh: `CPU · ${speechCpuStageCount} 个 stage`, strong: true },
        { en: 'preprocessing · decode', zh: 'preprocessing · decode' },
        { en: `${speechGpu0.length}+${speechGpu1.length}+${speechCpuStageCount}=${QWEN_SPEECH_DEFAULT_COPY_COUNT} stages · ${QWEN_SPEECH_DEFAULT_COPY_COUNT} processes`, zh: `${speechGpu0.length}+${speechGpu1.length}+${speechCpuStageCount}=${QWEN_SPEECH_DEFAULT_COPY_COUNT} 个 stage · ${QWEN_SPEECH_DEFAULT_COPY_COUNT} 个进程`, strong: true },
        { en: 'each stage has its own process', zh: '每个 stage 各用一个进程' },
      ],
    },
  ];
  const phoneProfileRows = {
    realtime: [
      { en: 'GPU 0', zh: 'GPU 0', strong: true },
      { en: 'image_encoder', zh: 'image_encoder' },
      { en: 'audio_encoder', zh: 'audio_encoder' },
      { en: 'thinker', zh: 'thinker' },
      { en: 'talker_ar', zh: 'talker_ar' },
      { en: 'code2wav', zh: 'code2wav' },
      { en: 'CPU', zh: 'CPU', strong: true },
      { en: 'dialog', zh: 'dialog' },
      { en: 'preprocessing', zh: 'preprocessing' },
      { en: `${sessionGpuStageCount}+${sessionCpuStageCount}=${QWEN_SESSION_STAGE_COUNT} stages`, zh: `${sessionGpuStageCount}+${sessionCpuStageCount}=${QWEN_SESSION_STAGE_COUNT} stage`, strong: true },
      { en: 'max_sessions', zh: 'max_sessions' },
      { en: 'required cap', zh: '必填上限' },
      { en: 'open sessions', zh: '打开的 session' },
    ],
    text: [
      { en: 'GPU 0', zh: 'GPU 0', strong: true },
      { en: 'image_encoder', zh: 'image_encoder' },
      { en: 'audio_encoder', zh: 'audio_encoder' },
      { en: 'mm_aggregate', zh: 'mm_aggregate' },
      { en: 'thinker', zh: 'thinker' },
      { en: 'CPU', zh: 'CPU', strong: true },
      { en: 'preprocessing', zh: 'preprocessing' },
      { en: 'decode', zh: 'decode' },
      { en: `${textGpuStageCount}+${textCpuStageCount}=${QWEN_TEXT_STAGE_COUNT} stages`, zh: `${textGpuStageCount}+${textCpuStageCount}=${QWEN_TEXT_STAGE_COUNT} stage`, strong: true },
      { en: '1 process', zh: '1 个进程' },
      { en: 'pipeline', zh: 'pipeline' },
    ],
    speech: [
      { en: 'GPU 0', zh: 'GPU 0', strong: true },
      { en: 'image_encoder', zh: 'image_encoder' },
      { en: 'audio_encoder', zh: 'audio_encoder' },
      { en: 'thinker', zh: 'thinker' },
      { en: 'code2wav', zh: 'code2wav' },
      { en: 'GPU 1', zh: 'GPU 1', strong: true },
      { en: 'talker_ar', zh: 'talker_ar' },
      { en: 'CPU', zh: 'CPU', strong: true },
      { en: 'preprocessing', zh: 'preprocessing' },
      { en: 'decode', zh: 'decode' },
      { en: `${speechGpu0.length}+${speechGpu1.length}+${speechCpuStageCount}=${QWEN_SPEECH_DEFAULT_COPY_COUNT} stages`, zh: `${speechGpu0.length}+${speechGpu1.length}+${speechCpuStageCount}=${QWEN_SPEECH_DEFAULT_COPY_COUNT} stage`, strong: true },
      { en: `${QWEN_SPEECH_DEFAULT_COPY_COUNT} processes`, zh: `${QWEN_SPEECH_DEFAULT_COPY_COUNT} 个进程` },
    ],
  };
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

  const axes = [
    { label: '1 of 5 · route', labelZh: '1/5 · 输出路线', steps: 'Step 2', stepsZh: '第 2 步', detail: 'text or text + sound', detailZh: '文字，或文字 + 声音' },
    { label: '2 of 5 · placement', labelZh: '2/5 · 摆卡', steps: 'Steps 3–5', stepsZh: '第 3–5 步', detail: 'talker GPU · one-card shares', detailZh: 'talker 摆卡 · 单卡份额' },
    { label: '3 of 5 · precision', labelZh: '3/5 · 精度', steps: 'Step 6', stepsZh: '第 6 步', detail: 'BF16 · FP8 · INT4', detailZh: 'BF16 · FP8 · INT4' },
    { label: '4 of 5 · capacity', labelZh: '4/5 · 容量', steps: 'Steps 7–8', stepsZh: '第 7–8 步', detail: 'running caps · codec slots', detailZh: '运行上限 · codec 状态位' },
    { label: '5 of 5 · evidence', labelZh: '5/5 · 证据', steps: 'Steps 9–10', stepsZh: '第 9–10 步', detail: 'readiness · A/B records', detailZh: 'readiness · A/B 记录' },
  ];

  // Each scene builds its own objects and numbers, then holds the finished state.
  const PHASE_COUNTS = [3, 5, 6, 3, 5, 3, 3, 4, 8, 7];
  const PHASE_MS = 1100, REST_MS = 2500;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { phase = count - 1; return; }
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
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} style:--small-desktop={H > 600 ? '13px' : '12px'}>
      {#if step === 0}
        <text x={phone ? 16 : 20} y={phone ? 20 : 24} class="rowlabel">{t(phone ? 'QWEN PROFILES' : 'QWEN PROFILES · START WITH SHARED REALTIME', phone ? 'QWEN 配置' : 'QWEN 配置 · 先看共享 REALTIME')}</text>
        <text x={phone ? 16 : 20} y={phone ? 39 : 49} class="tag">{t(phone ? 'profile = stages + processes + cards' : 'profile = the stages, processes and cards you start', 'profile = 你启动的 stage、进程和卡')}</text>
        <rect x={phone ? 16 : 20} y={phone ? 49 : 62} width={phone ? 8 : 10} height={phone ? 8 : 10} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 29 : 36} y={phone ? 57 : 72} class="tag">{t(phone ? 'blue = Ch. 12 session' : "blue = Ch. 12's shared session handoff", phone ? '蓝 = 第 12 章 session' : '蓝 = 第 12 章交来的共享 session')}</text>
        {#each startupProfiles as profile, i}
          {@const x = phone ? 16 + i * 91 : 20 + i * 232}
          {@const y = phone ? 64 : 110}
          <g data-profile={profile.id} opacity={phase >= profile.at ? 1 : 0} style="transition: opacity 450ms">
            <rect {x} {y} width={phone ? 86 : 216} height={phone ? 224 : 280} rx="12" fill={profile.id === 'realtime' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={profile.id === 'realtime' ? 'var(--accent)' : 'var(--line)'} />
            {#if phone}
              <text x={x + 6} y={y + 15} class="profile-title">{profile.id === 'realtime' ? 'REALTIME' : profile.id === 'text' ? t('TEXT-ONLY HTTP', '纯文字 HTTP') : t('DEFAULT SPEECH', '默认语音')}</text>
              <text x={x + 6} y={y + 29} class="route">{profile.id === 'realtime' ? `${QWEN_SESSION_GPU_COUNT} GPU · ${QWEN_SESSION_PROCESS_COUNT} proc.` : profile.id === 'text' ? `${QWEN_TEXT_GPU_COUNT} GPU · ${QWEN_TEXT_PROCESS_COUNT} proc.` : t(`HTTP · ${QWEN_SPEECH_DEFAULT_GPU_COUNT} GPUs`, `HTTP · ${QWEN_SPEECH_DEFAULT_GPU_COUNT} 张卡`)}</text>
            {:else}
              <text x={x + 12} y={y + 25} class="rowlabel">{t(profile.title, profile.titleZh)}</text>
              <text x={x + 12} y={y + 49} class="tag strong">{t(profile.summary, profile.summaryZh)}</text>
            {/if}
            {#each (phone ? phoneProfileRows[profile.id] : profile.rows) as row, j}
              <text data-profile-row={j} x={x + (phone ? 6 : 12)} y={y + (phone ? 43 : 78) + j * (phone ? 14 : 24)} class={row.strong ? (phone ? 'route strong' : 'tag strong') : (phone ? 'route' : 'tag')}>{t(row.en, row.zh)}</text>
            {/each}
          </g>
        {/each}
        <g opacity={phase >= 2 ? 1 : 0} style="transition: opacity 450ms">
          {#if phone}
            <text x="150" y="304" text-anchor="middle" class="tag strong">{t('Next: HTTP request routes;', '下一步看 HTTP 请求路线；')}</text>
            <text x="150" y="322" text-anchor="middle" class="tag strong">{t('Ch. 12 clocks stay with shared realtime.', '两类时钟仍属于共享 realtime。')}</text>
          {:else}
            <text x="360" y="425" text-anchor="middle" class="tag strong">{t('Next: HTTP request routes; Ch. 12 clocks stay with shared realtime.', '下一步看 HTTP 请求路线；两类时钟仍属于共享 realtime。')}</text>
          {/if}
        </g>
        {#if !phone}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('The shared session has dialog and no decode; default speech has decode and no dialog.', '共享 session 有 dialog、没有 decode；默认语音有 decode、没有 dialog。')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Stage processes only; the HTTP server and coordinator are not counted.', '只数 stage 进程，不数 HTTP server 和 coordinator。')}</text>
        {/if}
      {:else if step === 1}
        <text x={phone ? 15 : 20} y="24" class="rowlabel">{t(phase < 2 ? '1 of 5 · MAP THE FIVE DEPLOYMENT CHOICES' : phone ? '1/5 · ROUTE · REQUEST OUTPUT' : '1 of 5 · ROUTE · THE REQUEST CHOOSES ITS OUTPUT ROUTE', phase < 2 ? '1/5 · 五个部署选择' : phone ? '1/5 · 输出路线 · 请求的输出' : '1/5 · 输出路线 · 请求选择自己的输出路线')}</text>
        <text x={phone ? 15 : 20} y="49" class="tag">modalities = {t('the output kinds you ask for', '你要求的输出种类')}</text>
        <text x={phone ? 15 : 20} y="72" class="tag">{phone ? t('blue = route · grey = not loaded or skipped', '蓝 = 路线 · 灰字 = 未加载或跳过') : t('blue = active route · grey text = speech stages not loaded or skipped', '蓝 = 实际路线 · 灰字 = 未加载或跳过的语音 stage')}</text>
        {#if phase < 2}
          <text x={phone ? 15 : 20} y="95" class="tag strong">{phone ? t('Five choices; the next steps follow in order.', '先看五个选择，后面按顺序逐项选择。') : t('The map names five choices; the next steps take them in order.', '先看五个选择的地图，后面按顺序逐项选择。')}</text>
          {#each axes as axis, i}
            {@const x = phone ? 15 : 20}
            {@const y = (phone ? 120 : 120) + i * (phone ? 105 : 75)}
            {@const w = phone ? 270 : 680}
            <rect {x} {y} width={w} height={phone ? 90 : 62} rx="9" fill={i === 0 && phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={i === 0 && phase >= 1 ? 'var(--accent)' : 'var(--line)'} opacity={phase === 0 || i === 0 ? 1 : 0.25} style="transition: opacity 350ms, fill 350ms" />
            <text x={x + 14} y={y + 26} class="tag strong" opacity={phase === 0 || i === 0 ? 1 : 0.25}>{t(axis.label, axis.labelZh)}</text>
            <text x={x + w - 14} y={y + 26} text-anchor="end" class="tag" opacity={phase === 0 || i === 0 ? 1 : 0.25}>{t(axis.steps, axis.stepsZh)}</text>
            <text x={x + 14} y={y + (phone ? 61 : 49)} class="tag" opacity={phase === 0 || i === 0 ? 1 : 0.25}>{t(axis.detail, axis.detailZh)}</text>
          {/each}
        {:else}
          <text x={phone ? 15 : 20} y="95" class="tag">{phone ? t('text-only: mm_aggregate joins · speech: thinker joins', '纯文字由 mm_aggregate 汇合 · 语音由 thinker 汇合') : t('text-only: mm_aggregate joins inputs · speech: the thinker joins them', '纯文字由 mm_aggregate 汇合输入 · 语音由 thinker 汇合输入')}</text>
        {/if}
        {#if phase >= 2}
        {#each phone ? [
          { y: 120, h: 190, title: 'TEXT-ONLY SERVER · ["text"]', titleZh: '纯文字服务器 · ["text"]', lines: ['preprocessing + active encoders', '→ mm_aggregate → thinker → decode → text', 'talker_ar and code2wav are not loaded'], linesZh: ['preprocessing + 实际用到的 encoders', '→ mm_aggregate → thinker → decode → 文字', '不加载 talker_ar 和 code2wav'], speech: false },
          { y: 325, h: 190, title: 'SPEECH SERVER · ["text"]', titleZh: '语音服务器 · ["text"]', lines: ['preprocessing + active encoders', '→ thinker → decode → text', 'SKIP talker_ar and code2wav'], linesZh: ['preprocessing + 实际用到的 encoders', '→ thinker → decode → 文字', '跳过 talker_ar 和 code2wav'], speech: false },
          { y: 530, h: 220, title: 'SPEECH SERVER · ["text", "audio"]', titleZh: '语音服务器 · ["text", "audio"]', lines: ['preprocessing + active encoders → thinker', 'thinker → decode → text', 'thinker → talker_ar → code2wav → sound'], linesZh: ['preprocessing + 实际用到的 encoders → thinker', 'thinker → decode → 文字', 'thinker → talker_ar → code2wav → 声音'], speech: true },
        ] : [
          { y: 122, h: 125, title: 'TEXT-ONLY SERVER · modalities=["text"]', titleZh: '纯文字服务器 · modalities=["text"]', lines: ['preprocessing + active encoders → mm_aggregate → thinker → decode → text', 'talker_ar and code2wav are not loaded'], linesZh: ['preprocessing + 实际用到的 encoders → mm_aggregate → thinker → decode → 文字', '不加载 talker_ar 和 code2wav'], speech: false },
          { y: 262, h: 125, title: 'SPEECH SERVER · modalities=["text"]', titleZh: '语音服务器 · modalities=["text"]', lines: ['preprocessing + active encoders → thinker → decode → text', 'SKIP talker_ar and code2wav'], linesZh: ['preprocessing + 实际用到的 encoders → thinker → decode → 文字', '跳过 talker_ar 和 code2wav'], speech: false },
          { y: 402, h: 145, title: 'SPEECH SERVER · modalities=["text", "audio"]', titleZh: '语音服务器 · modalities=["text", "audio"]', lines: ['preprocessing + active encoders → thinker', 'thinker → decode → text  ·  thinker → talker_ar → code2wav → sound'], linesZh: ['preprocessing + 实际用到的 encoders → thinker', 'thinker → decode → 文字 · thinker → talker_ar → code2wav → 声音'], speech: true },
        ] as panel, panelIndex}
          <g opacity={phase >= panelIndex + 2 ? 1 : 0} style="transition: opacity 450ms">
            <rect x={phone ? 15 : 20} y={panel.y} width={phone ? 270 : 680} height={panel.h} rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={phone ? 28 : 34} y={panel.y + 27} class="tag strong">{t(panel.title, panel.titleZh)}</text>
            {#each panel.lines as line, i}
              <text x={phone ? 28 : 34} y={panel.y + 62 + i * (phone ? 36 : 34)} class={i === panel.lines.length - 1 && !panel.speech ? 'tag' : 'mono'} fill={i === panel.lines.length - 1 && !panel.speech ? 'var(--muted)' : 'var(--text)'}>{t(line, panel.linesZh[i])}</text>
            {/each}
          </g>
        {/each}
        {/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t('Default: ["text"] · text-only audio request: no audio', '默认 ["text"] · 纯文字服务器不返回声音') : t('The public request default is ["text"]. A text-only server returns no audio for an audio request.', '公开请求默认 ["text"]；向纯文字服务器请求声音，也不会返回声音。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Both accept text, image, audio and video input.', '两种服务器都能输入文字、图像、声音和视频。') : t('Both server modes accept text, image, audio and video input.', '两种服务器都能输入文字、图像、声音和视频。')}</text>
      {:else if step === 2}
        <text x={phone ? 15 : 20} y="24" class="rowlabel">{t(phone ? '2/5 · PLACEMENT · ONE MOVE, TWO RESULTS' : '2 of 5 · PLACEMENT · ONE MOVE, TWO DIFFERENT RESULTS', phone ? '2/5 · 摆卡 · 同一次移卡，两种结果' : '2/5 · 摆卡 · 同一次移卡，两种不同结果')}</text>
        <text x={phone ? 15 : 20} y="49" class="tag">{phone ? t('talker isolation = talker uses its own GPU', 'talker 独占 = talker 自己用一张 GPU') : t('talker isolation = move talker off the thinker GPU it shares', 'talker 独占 = 把 talker 移出它共用的 thinker GPU')}</text>
        <text x={phone ? 15 : 20} y="72" class="tag">{phone ? t('blue=talker · amber=thinker turn · red=wait', '蓝=talker · 橙=thinker 轮次 · 红=等待') : t('blue = talker · amber = thinker turn · red dashes = ready talker waiting', '蓝 = talker · 橙 = thinker 轮次 · 红虚线 = talker 就绪后在等')}</text>
        {#each phone ? [
          { x: 15, y: 102, w: 270, isolated: false },
          { x: 15, y: 287, w: 270, isolated: true },
        ] : [
          { x: 20, y: 105, w: 320, isolated: false },
          { x: 380, y: 105, w: 320, isolated: true },
        ] as panel}
          <rect x={panel.x} y={panel.y} width={panel.w} height={phone ? 175 : 165} rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x={panel.x + 14} y={panel.y + 25} class="tag strong">{panel.isolated ? t(phase >= 3 ? 'TALKER ALONE' : 'COMPARE: START SHARED', phase >= 3 ? 'TALKER 独占' : '对照：先从共用开始') : t('TALKER SHARES GPU 4', 'TALKER 共用 GPU 4')}</text>
          <rect x={panel.x + 14} y={panel.y + 42} width={panel.w - 28} height="32" rx="6" fill={!panel.isolated && phase === 1 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={!panel.isolated && phase === 1 ? 'var(--gen)' : 'var(--faint)'} style="transition: fill 350ms, stroke 350ms" />
          <text x={panel.x + 24} y={panel.y + 63} class="tag">{!panel.isolated && phase === 1 ? t("GPU 4 · thinker's turn", 'GPU 4 · thinker 的轮次') : 'GPU 4 · thinker TP process'}</text>
          <rect x={panel.x + 14} y={panel.y + 81} width={panel.w - 28} height="32" rx="6" fill="var(--bg)" stroke="var(--faint)" />
          <text x={panel.x + 24} y={panel.y + 102} class="tag">GPU 5 · thinker TP process + code2wav</text>
          <rect x={panel.x + 14} y={panel.y + 120} width={panel.w - 28} height="32" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={panel.x + 24} y={panel.y + 141} class="tag strong">{panel.isolated && phase >= 3 ? 'GPU 2 · talker_ar' : 'GPU 4 · talker_ar'}</text>
          {#if !panel.isolated && phase < 3}
            <text x={panel.x + panel.w - 24} y={panel.y + 141} text-anchor="end" class="tag strong" fill={phase === 1 ? 'var(--eos)' : 'var(--accent)'}>{t(phase === 0 ? 'ready' : phase === 1 ? 'waits' : 'turn', phase === 0 ? '就绪' : phase === 1 ? '等待' : '轮次')}</text>
            {#if phase === 1}
              <line x1={panel.x + panel.w - 35} y1={panel.y + 119} x2={panel.x + panel.w - 35} y2={panel.y + 75} stroke="var(--eos)" stroke-width="1.5" stroke-dasharray="4 3" />
            {/if}
          {/if}
        {/each}
        <text x={phone ? 15 : 20} y={phone ? 493 : 285} class="rowlabel">{QWEN_PLACEMENT_CONCURRENCY} {t('CONCURRENT REQUESTS · P90 FIRST AUDIO', '路并发 · P90 首音')}</text>
        <text x={phone ? 15 : 20} y={phone ? 517 : 309} class="tag">{phone ? t('p90 = 90% at/below · mean of two', 'p90 = 90% 请求不超过 · 两次均值') : t('same scale · p90 = 90% at or below · mean of two measured values', '同一比例 · p90 = 90% 请求不超过 · 两次实测均值')}</text>
        {#each [
          { name: 'shared', nameZh: '共用', value: STREAM_P90_SHARED_S, runs: STREAM_P90_SHARED_RUNS_S },
          { name: 'alone', nameZh: '独占', value: STREAM_P90_ALONE_S, runs: STREAM_P90_ALONE_RUNS_S },
        ] as bar, i}
          {@const y = (phone ? 545 : 340) + i * (phone ? 65 : 55)}
          <g opacity={phase >= 4 ? 1 : 0} style="transition: opacity 450ms">
            <text x={phone ? 15 : 20} y={y + 22} class="tag strong">{t(bar.name, bar.nameZh)}</text>
            <rect x={phone ? 70 : 100} y={y} width={bar.value / 3 * (phone ? 165 : 430)} height="34" rx="5" fill="var(--muted)" style="transition: width 700ms" />
            <text x={phone ? 282 : 690} y={y + 23} text-anchor="end" class="formula">{bar.value.toFixed(2)} s</text>
            <text x={phone ? 70 : 100} y={y + 49} class="tag">({bar.runs[0].toFixed(3)} + {bar.runs[1].toFixed(3)}) ÷ 2 = {bar.value.toFixed(3)} s</text>
          </g>
        {/each}
        <text x={W / 2} y={phone ? 690 : 463} text-anchor="middle" class="formula" opacity={phase >= 5 ? 1 : 0.12} style="transition: opacity 350ms">{STREAM_P90_SHARED_S.toFixed(2)} → {STREAM_P90_ALONE_S.toFixed(2)} s · {phone ? t(`${STREAM_P90_SOONER_PERCENT.toFixed(0)}% less wait`, `首音等待减少 ${STREAM_P90_SOONER_PERCENT.toFixed(0)}%`) : t(`${STREAM_P90_SOONER_PERCENT.toFixed(0)}% less first-audio wait`, `首音等待减少 ${STREAM_P90_SOONER_PERCENT.toFixed(0)}%`)}</text>
        <g opacity={phase >= 5 ? 1 : 0.12} style="transition: opacity 350ms">
          <rect x={phone ? 15 : 20} y={phone ? 725 : 495} width={phone ? 270 : 680} height={phone ? 125 : 90} rx="10" fill="var(--bg)" stroke="var(--gen)" />
          <text x={W / 2} y={phone ? 757 : 524} text-anchor="middle" class="tag strong" fill="var(--gen)">{t('ONE REQUEST AT A TIME · TOTAL TIME', '每次一个请求 · 总耗时')}</text>
          <text x={W / 2} y={phone ? 791 : 552} text-anchor="middle" class="formula" fill="var(--gen)">+{QWEN_SINGLE_STREAM_ISOLATION_E2E_INCREASE_PERCENT[0]}–{QWEN_SINGLE_STREAM_ISOLATION_E2E_INCREASE_PERCENT[1]}% {t('with talker isolation', 'talker 独占后增加')}</text>
          <text x={W / 2} y={phone ? 821 : 578} text-anchor="middle" class="tag">{t('relative change only · no absolute total-time pair published', '只有相对增幅 · 来源未给两个绝对总耗时')}</text>
        </g>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t('PR #1235 · H200 · thinker TP2 · code2wav fixed', 'PR #1235 · H200 · thinker TP2 · code2wav 位置不变') : t('PR #1235 · H200 · thinker TP2 · code2wav stayed on the same thinker GPU.', 'PR #1235 · H200 · thinker TP2 · code2wav 留在同一个 thinker GPU 上。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Public TP2 evidence · final TP1 plan needs A/B', '公开 TP2 证据 · 最终 TP1 方案仍需 A/B') : t('Public TP2 evidence; the final TP1 starting plan needs its own A/B comparison.', '公开 TP2 证据；最后的 TP1 起步方案仍需自己的 A/B 比较。')}</text>
      {:else if step === 3}
        <text x={phone ? 15 : 20} y="24" class="rowlabel">{t(phone ? '2/5 · PLACEMENT · SPLIT THE THINKER SHARE' : '2 of 5 · PLACEMENT · ONE H100 SPLITS THE THINKER SHARE', phone ? '2/5 · 摆卡 · 拆分 THINKER 份额' : '2/5 · 摆卡 · 一张 H100 拆分 THINKER 份额')}</text>
        <text x={phone ? 15 : 20} y="49" class="tag">encoder reserve = {phone ? t('encoder headroom outside thinker AR', 'thinker AR 之外的 encoder 余量') : t('headroom for encoder work outside thinker AR', 'thinker AR 之外的 encoder 工作余量')}</text>
        <text x={phone ? 15 : 20} y="72" class="tag">{phone ? t('explicit AR fraction = direct share · unset', '显式 AR 比例 = 直接份额 · 未指定') : t('explicit AR fraction = direct AR card share · unset in this config', '显式 AR 比例 = 直接指定 AR 整卡份额 · 这份配置未指定')}</text>
        <text x={phone ? 15 : 20} y="95" class="tag">{t('5 percentage points = 5 whole-card points, not 5% of 78%', '5 个百分点 = 整卡 100 份中的 5 份，不是 78% 的 5%')}</text>
        <text x={W / 2} y="126" text-anchor="middle" class="formula">{phase === 0 ? `2 + 2 + 78 + 10 + 2 = ${COLOCATED_USED_PERCENT}%` : phone ? `78%−5 points=${QWEN_THINKER_EFFECTIVE_AR_PERCENT}% AR · total=${COLOCATED_USED_PERCENT}%` : `78% − 5 percentage points = ${QWEN_THINKER_EFFECTIVE_AR_PERCENT}% AR · 2 + 2 + 78 + 10 + 2 = ${COLOCATED_USED_PERCENT}%`}</text>
        <rect x={phone ? 15 : 20} y="148" width={phone ? 270 : 680} height="65" rx="8" fill="var(--bg)" stroke="var(--line)" />
        {#each (phase === 0 ? declaredBudgetSegments : budgetSegments) as segment, i (segment.name)}
          <rect x={(phone ? 15 : 20) + budgetX(i, phone ? 270 : 680, phase === 0 ? declaredBudgetSegments : budgetSegments)} y="148" width={segment.percent * (phone ? 270 : 680) / 100} height="65" fill={segment.kind === 'reserve' ? 'var(--gen)' : segment.kind === 'outside' ? 'var(--bg)' : 'var(--accent)'} stroke={segment.kind === 'outside' ? 'var(--faint)' : 'none'} stroke-dasharray={segment.kind === 'outside' ? '4 3' : 'none'} style="transition: x 700ms, width 700ms, fill 350ms" />
        {/each}
        <g opacity={phase >= 2 ? 1 : 0} style="transition: opacity 450ms">
          <text x={phone ? 15 : 20} y="245" class="tag strong">{t('SEGMENT', '分段')}</text>
          <text x={phone ? 282 : 700} y="245" text-anchor="end" class="tag strong">{t('CARD SHARE', '整卡比例')}</text>
          {#each budgetSegments as segment, i}
            {@const y = 275 + i * (phone ? 42 : 28)}
            <rect x={phone ? 15 : 20} y={y - 12} width="12" height="12" rx="2" fill={segment.kind === 'reserve' ? 'var(--gen)' : segment.kind === 'outside' ? 'var(--bg)' : 'var(--accent)'} stroke={segment.kind === 'outside' ? 'var(--faint)' : 'none'} />
            <text x={phone ? 36 : 41} y={y} class={segment.name.includes('thinker') || segment.name.includes('encoder') ? 'mono strong' : 'mono'}>{segment.name}</text>
            <text x={phone ? 282 : 700} y={y} text-anchor="end" class="formula">{segment.percent}%</text>
          {/each}
        </g>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('6% is undeclared, not measured free memory.', '6% 在申报比例之外，不是实测空闲显存。') : t('The 6% grey segment is outside declarations, not measured free memory.', '灰色 6% 在申报比例之外，不是实测空闲显存。')}</text>
      {:else if step === 4}
        <text x={phone ? 15 : 20} y="24" class="rowlabel">{t(phone ? '2/5 · PLACEMENT · FIX THE OVERFLOW' : '2 of 5 · PLACEMENT · FIX THE OVERFLOW', phone ? '2/5 · 摆卡 · 修复超出' : '2/5 · 摆卡 · 修复显存超出')}</text>
        <text x={phone ? 15 : 20} y="49" class="tag">{t('context cap = the token limit used to size this KV example', 'context 上限 = 这份 KV 算例使用的 token 上限')}</text>
        <text x={phone ? 15 : 20} y="72" class="tag">{t('blue = stays on GPU 0 · orange = talker · red = overflow', '蓝 = 留在 GPU 0 · 橙 = talker · 红 = 超出显卡')}</text>
        <text x={phone ? 15 : 20} y="95" class="tag">{t('all four bars: 0–90 GB · dashed line = 80 GB card', '四根柱共用 0–90 GB · 虚线 = 80 GB 显卡')}</text>
        <text x={phone ? 15 : 20} y="126" class="tag">{t('thinker weights', 'thinker 权重')} = {QWEN_VIDEO_TEST_THINKER_PARAMS_B}B × 2 B = {QWEN_VIDEO_TEST_THINKER_WEIGHT_GB.toFixed(1)} GB</text>
        {#if phone}
          <text x="15" y="151" class="tag">{t('video reserve', '视频预留')} {QWEN_VIDEO_TEST_ENCODER_RESERVE_GB.toFixed(1)} + {t('other stages', '其他 stages')} {QWEN_VIDEO_TEST_OTHER_STAGES_GB.toFixed(1)} = {(QWEN_VIDEO_TEST_ENCODER_RESERVE_GB + QWEN_VIDEO_TEST_OTHER_STAGES_GB).toFixed(1)} GB</text>
          <text x="15" y="176" class="tag">{t('held back', '比例外预留')} {QWEN_VIDEO_TEST_HELD_BACK_GB.toFixed(1)} + talker {QWEN_VIDEO_TEST_TALKER_GB.toFixed(1)} = {(QWEN_VIDEO_TEST_HELD_BACK_GB + QWEN_VIDEO_TEST_TALKER_GB).toFixed(1)} GB</text>
          <text x="15" y="201" class="tag">{t('before KV', 'KV 前合计')} = {QWEN_VIDEO_TEST_THINKER_WEIGHT_GB.toFixed(1)} + {(QWEN_VIDEO_TEST_ENCODER_RESERVE_GB + QWEN_VIDEO_TEST_OTHER_STAGES_GB).toFixed(1)} + {(QWEN_VIDEO_TEST_HELD_BACK_GB + QWEN_VIDEO_TEST_TALKER_GB).toFixed(1)} = {QWEN_VIDEO_TEST_BEFORE_KV_GB.toFixed(1)} GB</text>
          <text x="15" y="226" class="tag">{t(`each before total = ${QWEN_VIDEO_TEST_BEFORE_KV_GB.toFixed(1)} + panel KV`, `每个移卡前合计 = ${QWEN_VIDEO_TEST_BEFORE_KV_GB.toFixed(1)} + 本栏 KV`)}</text>
        {:else}
          <text x="20" y="151" class="tag">{t('video reserve', '视频预留')} {QWEN_VIDEO_TEST_ENCODER_RESERVE_GB.toFixed(1)} + {t('other stages', '其他 stages')} {QWEN_VIDEO_TEST_OTHER_STAGES_GB.toFixed(1)} + {t('held back', '比例外预留')} {QWEN_VIDEO_TEST_HELD_BACK_GB.toFixed(1)} + talker {QWEN_VIDEO_TEST_TALKER_GB.toFixed(1)} = {(QWEN_VIDEO_TEST_BEFORE_KV_GB - QWEN_VIDEO_TEST_THINKER_WEIGHT_GB).toFixed(1)} GB</text>
          <text x="20" y="176" class="formula">{t('before KV', 'KV 前合计')} = {QWEN_VIDEO_TEST_THINKER_WEIGHT_GB.toFixed(1)} + {(QWEN_VIDEO_TEST_BEFORE_KV_GB - QWEN_VIDEO_TEST_THINKER_WEIGHT_GB).toFixed(1)} = {QWEN_VIDEO_TEST_BEFORE_KV_GB.toFixed(1)} GB</text>
          <text x="690" y="176" text-anchor="end" class="tag">{t(`each before total = ${QWEN_VIDEO_TEST_BEFORE_KV_GB.toFixed(1)} + panel KV`, `每个移卡前合计 = ${QWEN_VIDEO_TEST_BEFORE_KV_GB.toFixed(1)} + 本栏 KV`)}</text>
        {/if}
        {#each videoMemoryExamples as example, i}
          {@const panelX = phone ? 15 : 20 + i * 360}
          {@const panelY = phone ? 255 + i * 305 : 200}
          {@const barWidth = phone ? 240 : 290}
          {@const beforePhase = i === 0 ? 1 : 3}
          {@const afterPhase = i === 0 ? 2 : 4}
          <rect x={panelX} y={panelY} width={phone ? 270 : 320} height="280" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x={panelX + 15} y={panelY + 28} class="tag strong">{t(`${example.label} · ${example.tokens.toLocaleString('en-US')} tokens`, `${example.labelZh} · ${example.tokens.toLocaleString('en-US')} tokens`)}</text>
          <text x={panelX + 15} y={panelY + 54} class="tag">KV = {example.tokens.toLocaleString('en-US')} × {QWEN_VIDEO_TEST_KV_KB_PER_TOKEN} KB = {example.kv.toFixed(6)} GB</text>
          <g opacity={phase >= beforePhase ? 1 : 0.08} style="transition: opacity 450ms">
            <text x={panelX + 15} y={panelY + 84} class="tag strong">{t('BEFORE · ALL ON GPU 0', '移卡前 · 全部在 GPU 0')}</text>
            <rect x={panelX + 15} y={panelY + 96} width={example.remaining / 90 * barWidth} height="24" rx="5" fill="var(--accent)" />
            <rect x={panelX + 15 + example.remaining / 90 * barWidth} y={panelY + 96} width={QWEN_VIDEO_TEST_TALKER_GB / 90 * barWidth} height="24" rx="5" fill="var(--gen)" />
            <rect x={panelX + 15 + QWEN_VIDEO_TEST_CARD_GB / 90 * barWidth} y={panelY + 96} width={example.overflow / 90 * barWidth} height="24" fill="var(--eos)" fill-opacity="0.65" />
            <line x1={panelX + 15 + QWEN_VIDEO_TEST_CARD_GB / 90 * barWidth} y1={panelY + 90} x2={panelX + 15 + QWEN_VIDEO_TEST_CARD_GB / 90 * barWidth} y2={panelY + 126} stroke="var(--text)" stroke-dasharray="4 3" />
            <text x={panelX + 15} y={panelY + 143} class={phone ? 'tag' : 'formula'}>{example.total.toFixed(6)} − {QWEN_VIDEO_TEST_CARD_GB} = {example.overflow.toFixed(6)} GB {t('over', '超出')}</text>
          </g>
          <g opacity={phase >= afterPhase ? 1 : 0.08} style="transition: opacity 450ms">
            <text x={panelX + 15} y={panelY + 175} class="tag strong">{t('AFTER · TALKER → GPU 1', '移卡后 · TALKER → GPU 1')}</text>
            <rect x={panelX + 15} y={panelY + 187} width={example.remaining / 90 * barWidth} height="24" rx="5" fill="var(--accent)" />
            {#if example.remaining > QWEN_VIDEO_TEST_CARD_GB}
              <rect x={panelX + 15 + QWEN_VIDEO_TEST_CARD_GB / 90 * barWidth} y={panelY + 187} width={(example.remaining - QWEN_VIDEO_TEST_CARD_GB) / 90 * barWidth} height="24" fill="var(--eos)" fill-opacity="0.65" />
            {/if}
            <line x1={panelX + 15 + QWEN_VIDEO_TEST_CARD_GB / 90 * barWidth} y1={panelY + 181} x2={panelX + 15 + QWEN_VIDEO_TEST_CARD_GB / 90 * barWidth} y2={panelY + 217} stroke="var(--text)" stroke-dasharray="4 3" />
            <text x={panelX + 15} y={panelY + 234} class={phone ? 'tag' : 'formula'}>{example.kind === 'fix' ? `${QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB.toFixed(6)} − ${QWEN_VIDEO_TEST_KV_REDUCTION_GB.toFixed(6)} = ${example.remaining.toFixed(6)} GB` : `${example.total.toFixed(6)} − ${QWEN_VIDEO_TEST_TALKER_GB.toFixed(1)} = ${example.remaining.toFixed(6)} GB`}</text>
            <text x={panelX + 15} y={panelY + 257} class={phone ? 'tag' : 'formula'}>{example.remaining <= QWEN_VIDEO_TEST_CARD_GB ? `${QWEN_VIDEO_TEST_CARD_GB} − ${example.remaining.toFixed(6)} = ${(QWEN_VIDEO_TEST_CARD_GB - example.remaining).toFixed(6)} GB ${t('free', '空余')}` : `${example.remaining.toFixed(6)} − ${QWEN_VIDEO_TEST_CARD_GB} = ${(example.remaining - QWEN_VIDEO_TEST_CARD_GB).toFixed(6)} GB ${t('over', '超出')}`}</text>
          </g>
        {/each}
        {#if phone}
          <text x={W / 2} y={H - 70} text-anchor="middle" class="tag strong" opacity={phase >= 4 ? 1 : 0.12} style="transition: opacity 350ms">{t(`Step 10: context cap = ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')}`, `第 10 步：context 上限 = ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')}`)}</text>
          <text x={W / 2} y={H - 48} text-anchor="middle" class="tag strong" opacity={phase >= 4 ? 1 : 0.12} style="transition: opacity 350ms">{t('each checkpoint: readiness required', '每种 checkpoint 仍须通过 readiness')}</text>
        {:else}
          <text x={W / 2} y={H - 50} text-anchor="middle" class="tag strong" opacity={phase >= 4 ? 1 : 0.12} style="transition: opacity 350ms">{t(`Step 10 uses the ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')}-token cap; each checkpoint must still pass readiness.`, `第 10 步沿用 ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} token 上限；每种 checkpoint 仍须通过 readiness。`)}</text>
        {/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t('Constructed bounds · not measured memory', '构造下限 · 不是实测显存') : t('Constructed lower bounds, not measured memory occupancy.', '构造下限，不是实测显存占用。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(`PR #2735 · current default = ${QWEN_VIDEO_TEST_CURRENT_MAX_TOKENS.toLocaleString('en-US')} tokens`, `PR #2735 · 当前默认 = ${QWEN_VIDEO_TEST_CURRENT_MAX_TOKENS.toLocaleString('en-US')} token`) : t(`Ch. 19 Step 4: previous ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} · PR #2735: current default ${QWEN_VIDEO_TEST_CURRENT_MAX_TOKENS.toLocaleString('en-US')}`, `第 19 章第 4 步：旧例 ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} · PR #2735：当前默认 ${QWEN_VIDEO_TEST_CURRENT_MAX_TOKENS.toLocaleString('en-US')}`)}</text>
      {:else if step === 5}
        <text x={phone ? 15 : 20} y="24" class="rowlabel">{t(phone ? '3/5 · PRECISION AND MEMORY' : '3 of 5 · PRECISION AND MEMORY', '3/5 · 精度与显存估计')}</text>
        <text x={phone ? 15 : 20} y="49" class="tag">precision = {t('bits used to store each weight', '保存每个权重所用的 bit 数')}</text>
        <text x={phone ? 15 : 20} y="72" class="tag">{phone ? t('weight = saved model number · bit = 0 or 1', '权重 = 模型保存的数 · bit = 0 或 1') : t('weight = one saved model number · bit = one 0-or-1 digit', '权重 = 模型保存的一个数 · bit = 一个 0 或 1')}</text>
        <text x={phone ? 15 : 20} y="95" class="tag">{phone ? t('blue = single-GPU-section estimate · quantity unstated', '蓝柱 = 单卡章节估计 · 数量范围未说明') : t('blue bars = estimates in a single-GPU H100/H20 section · exact quantity unstated · same scale', '蓝柱 = 单卡 H100/H20 章节估计 · 具体数量范围未说明 · 同一比例')}</text>
        {#each precisionOptions as option, i}
          {@const x = phone ? 15 : 20 + i * 235}
          {@const y = phone ? 120 + i * 205 : 130}
          {@const w = phone ? 270 : 210}
          <g opacity={phase >= i ? 1 : 0.12} style="transition: opacity 450ms">
            <rect {x} {y} width={w} height={phone ? 165 : 240} rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x={x + 15} y={y + 30} class="rowlabel">{option.name}</text>
            <text x={x + 15} y={y + (phone ? 51 : 58)} class="tag">{option.bits} bits / weight</text>
            <rect x={x + 15} y={y + (phone ? 67 : 85)} width={phase >= i ? option.memory / QWEN_BF16_ESTIMATED_MEMORY_GB * (w - 30) : 0} height={phone ? 32 : 42} rx="5" fill="var(--accent)" style="transition: width 700ms" />
            <text x={x + 15} y={y + (phone ? 123 : 157)} class="formula">≈ {option.memory} GB</text>
            <text x={x + 15} y={y + (phone ? 148 : 207)} class="formula">{option.ratio.toFixed(0)}% {t('of BF16', 'BF16 的比例')}</text>
          </g>
        {/each}
        <g opacity={phase >= 2 ? 1 : 0.12} style="transition: opacity 350ms">
          <text x={W / 2} y={phone ? 735 : 480} text-anchor="middle" class="formula">40 ÷ 60 ≈ 67% · 30 ÷ 60 = 50%</text>
          <text x={W / 2} y={phone ? 760 : 505} text-anchor="middle" class="tag">{phone ? t('bits ≠ GB: other data also uses memory', 'bit 数不等于 GB：其他数据也占显存') : t('bits do not make GB: other data and unquantized parts also use memory', 'bit 数不能直接算出 GB：其他数据和未量化部分也占显存')}</text>
          <text x={W / 2} y={phone ? 790 : 535} text-anchor="middle" class="formula">{phone ? t('60→40→30 GB · estimates', '60→40→30 GB · 仅估计') : t('60 → 40 → 30 GB · documentation estimates only', '60 → 40 → 30 GB · 仅为文档估计')}</text>
        </g>

        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Not a per-card budget or quality measurement', '不是单卡预算或质量实测') : t('The source does not make these values a per-card budget; no local quality measurement.', '来源没有把这些数值定义为单卡预算；本地也没有质量实测。')}</text>
      {:else if step === 6}
        <text x={phone ? 15 : 20} y="24" class="rowlabel">{t(phone ? '4/5 · CAPACITY · ADD ONE SPEECH PAIR' : '4 of 5 · CAPACITY · ADD ONE TALKER + CODE2WAV PAIR', phone ? '4/5 · 容量 · 增加一对语音副本' : '4/5 · 容量 · 增加一对 TALKER + CODE2WAV')}</text>
        <text x={phone ? 15 : 20} y="49" class="tag">running cap = {t('most requests one stage works on at once', '一个 stage 同时最多处理的请求数')}</text>
        <text x={phone ? 15 : 20} y="72" class="tag">replica = {t('another talker + code2wav pair', '另一对 talker + code2wav')}</text>
        <text x={phone ? 15 : 20} y="95" class="tag">{t('blue = talker or speech pair · white box = GPU 0 stages', '蓝 = talker 或语音副本对 · 白框 = GPU 0 stages')}</text>
        {#each phone ? [
          { x: 15, y: 125, w: 270, h: 270, replica2: false },
          { x: 15, y: 415, w: 270, h: 360, replica2: true },
        ] : [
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
          <text x={panel.x + 25} y={panel.y + (phone ? (panel.replica2 ? 320 : 250) : 315)} class="tag strong" opacity={!panel.replica2 || phase >= 2 ? 1 : 0} style="transition: opacity 350ms">{panel.replica2 ? t('two pairs · same cap per talker', '两对副本 · 每个 talker 上限相同') : t('one talker · codec stays on GPU 0', '一个 talker · codec 留在 GPU 0')}</text>
        {/each}
        <text x={W / 2} y={phone ? 790 : 520} text-anchor="middle" class="tag strong" opacity={phase >= 2 ? 1 : 0.12} style="transition: opacity 350ms">{phone ? t('caps = room, not requests / second', '上限 = 容量，不是每秒请求数') : t('Caps configure room; they do not measure completed requests per second.', '上限配置容量，不测量每秒完成多少请求。')}</text>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t('unchanged: preprocessing · 2 encoders · thinker · decode', '不变：preprocessing · 2 encoders · thinker · decode') : t('Unchanged: preprocessing · image_encoder · audio_encoder · thinker · decode', '不变：preprocessing · image_encoder · audio_encoder · thinker · decode')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Pairing keeps codec on one GPU; custom policies differ', '配对让 codec 留在一卡；自定义策略可能不同') : t('Default pairing keeps each codec stream on one GPU; a custom policy need not preserve it.', '默认配对让每路 codec 留在一卡；自定义策略不保证这种配对。')}</text>
      {:else if step === 7}
        <text x={phone ? 15 : 20} y="24" class="rowlabel">{t(phone ? '4/5 · CAPACITY · TWO CODEC POOLS' : '4 of 5 · CAPACITY · EACH CODE2WAV PROCESS OWNS A POOL', phone ? '4/5 · 容量 · 两个 CODEC 状态池' : '4/5 · 容量 · 每个 CODE2WAV 进程各有状态池')}</text>
        <text x={phone ? 15 : 20} y="49" class="tag">codec state slot = {t('saved decoder state for one stream', '一路声音保存的 decoder 状态')}</text>
        <text x={phone ? 15 : 20} y="72" class="tag">{t('Step 7: each talker can run at most 32 requests', '第 7 步：每个 talker 最多同时处理 32 个请求')}</text>
        <text x={phone ? 15 : 20} y="95" class="tag">{t('blue = capacity inputs · orange = codec state slots', '蓝 = 容量计算输入 · 橙 = codec 状态位')}</text>
        {#each phone ? [
          { x: 15, y: 125, w: 270, h: 295, replica2: false },
          { x: 15, y: 445, w: 270, h: 475, replica2: true },
        ] : [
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
        <text x={W / 2} y={phone ? 900 : 580} text-anchor="middle" class="tag strong" opacity={phase >= 3 ? 1 : 0.12} style="transition: opacity 350ms">{phone ? t('slots = room, not throughput', '状态位 = 容量，不是吞吐') : t('Slots configure room; they do not double throughput.', '状态位配置容量，不代表吞吐翻倍。')}</text>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t('Full pool: stateless left-context fallback', '状态池满：退回左侧上下文的无状态解码') : t('A full pool falls back to stateless left-context decoding; it does not reject the stream.', '状态池满时退回看左侧上下文的无状态解码，不会拒绝这路流。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Capacity covers both; pairing routes to one', '容量覆盖两个 talker；配对只选一路') : t('Capacity covers both talkers; default pairing routes each stream to one codec.', '容量按两个 talker 计算；默认配对把每路流交给一个 codec。')}</text>
      {:else if step === 8}
        <text x={phone ? 15 : 20} y="24" class="rowlabel">{t(phone ? '5/5 · EVIDENCE · HEALTH BEFORE SPEED' : '5 of 5 · EVIDENCE · HEALTH BEFORE SPEED', phone ? '5/5 · 证据 · 先能跑，再测速' : '5/5 · 证据 · 先确认能跑，再测快慢')}</text>
        <text x={phone ? 15 : 20} y="49" class="tag">readiness = {t('a startup health check, not a speed result', '启动健康检查，不是速度结果')}</text>
        <text x={phone ? 15 : 20} y="72" class="tag">{t('blue = startup request · orange = measurement plan', '蓝 = 启动请求 · 橙 = 测量计划')}</text>
        <text x={phone ? 15 : 20} y="95" class="tag strong">{phone ? t('Replica2: warmup 1 → warmup 2 → A/B', 'replica2：预热 1 → 预热 2 → A/B') : t('Replica2: finish two warmups in order; then compare one choice.', 'replica2：依次跑完两个预热请求，再比较一个选择。')}</text>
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
            <text x={panel.x + 27} y={panel.y + 98} class="tag">{t('small image', '一张小图')}</text>
            <text x={panel.x + 27} y={panel.y + 123} class="tag">{QWEN_WARMUP_AUDIO_SECONDS} {t('second of audio + short instruction', '秒声音 + 一条短指令')}</text>
            <text x={panel.x + 27} y={panel.y + 148} class="tag">≤ {QWEN_WARMUP_MAX_NEW_TOKENS} tokens / {t('generating stage', '生成 stage')}</text>
            <text x={panel.x + 27} y={panel.y + 173} class="tag">{t('HTTP 200 = request finished', 'HTTP 200 = 请求跑完')}</text>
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
      {:else if step === 9}
        <text x={phone ? 15 : 20} y="24" class="rowlabel">{t(phone ? '5/5 · EVIDENCE · PRECISION A/B' : '5 of 5 · EVIDENCE · FIRST A/B CHANGES PRECISION ONLY', phone ? '5/5 · 证据 · 只比精度' : '5/5 · 证据 · 首轮 A/B 只改精度')}</text>
        <text x={phone ? 15 : 20} y="49" class="tag">{t('blue = fixed for this A/B · orange = evidence to collect', '蓝 = 本次 A/B 固定 · 橙 = 要收集的证据')}</text>
        <text x={phone ? 15 : 20} y="72" class="tag strong">{phone ? t(`c=8 · context cap=${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} · earlier first audio`, `c=8 · context 上限=${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} · 首音更早`) : t(`EXAMPLE: c = 8 spoken requests · context cap = ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} · earlier first audio`, `算例：c = 8 路语音请求 · context 上限 = ${QWEN_VIDEO_TEST_MAX_TOKENS.toLocaleString('en-US')} · 首音更早`)}</text>
        {#each [
          { label: 'FIXED ROUTE', labelZh: '固定路线', a: 'modalities=["text", "audio"]', aZh: 'modalities=["text", "audio"]', b: 'default speech graph · text + sound', bZh: '默认语音图 · 文字 + 声音', evidence: false },
          { label: 'FIXED PLACEMENT', labelZh: '固定摆卡', a: 'GPU 0: encoders + thinker + code2wav', aZh: 'GPU 0：encoders + thinker + code2wav', b: 'GPU 1: talker · TP1 = one thinker process', bZh: 'GPU 1：talker · TP1 = 一个 thinker 进程', evidence: false },
          { label: 'BF16 FIT + LIMITS', labelZh: 'BF16 账目 + 上限', a: `${QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB.toFixed(6)}−${QWEN_VIDEO_TEST_KV_REDUCTION_GB.toFixed(6)}=${QWEN_VIDEO_TEST_WITHOUT_TALKER_GB.toFixed(6)} GB`, aZh: `${QWEN_VIDEO_TEST_CURRENT_WITHOUT_TALKER_GB.toFixed(6)}−${QWEN_VIDEO_TEST_KV_REDUCTION_GB.toFixed(6)}=${QWEN_VIDEO_TEST_WITHOUT_TALKER_GB.toFixed(6)} GB`, b: phone ? `${QWEN_VIDEO_TEST_FIXED_FREE_GB.toFixed(6)} GB free · 32−8=${QWEN_EXAMPLE_UNALLOCATED_TALKER_SLOTS} · both: fit+HTTP 200` : `${QWEN_VIDEO_TEST_FIXED_FREE_GB.toFixed(6)} GB free · 32 − 8 = ${QWEN_EXAMPLE_UNALLOCATED_TALKER_SLOTS} headroom · both: fit + HTTP 200 first`, bZh: phone ? `空余 ${QWEN_VIDEO_TEST_FIXED_FREE_GB.toFixed(6)} GB · 32−8=${QWEN_EXAMPLE_UNALLOCATED_TALKER_SLOTS} · 两者先查显存+HTTP 200` : `空余 ${QWEN_VIDEO_TEST_FIXED_FREE_GB.toFixed(6)} GB · 32 − 8 = ${QWEN_EXAMPLE_UNALLOCATED_TALKER_SLOTS} 个请求余量 · 两者先查显存 + HTTP 200`, evidence: false },
          { label: 'A/B · PRECISION', labelZh: 'A/B · 精度', a: 'A BF16 ↔ B FP8 weights · same 8 requests', aZh: 'A：BF16 ↔ B：FP8 权重 · 同样 8 路请求', b: 'same cards · 5 repeats = 5 runs / choice', bZh: '同样摆卡 · 重复 5 次 = 每种选择 5 次', evidence: true },
          { label: 'FIRST AUDIO', labelZh: '首音记录', a: 'median = middle wait · p90 from Step 3', aZh: '中位数 = 正中间的等待 · p90 见第 3 步', b: 'two summaries of the same first-audio waits', bZh: '两个数总结同一批首音等待', evidence: true },
          { label: 'OTHER RECORDS', labelZh: '其他记录', a: 'total time · stalls · failures · memory · raw results', aZh: '总耗时 · 卡顿 · 失败 · 显存 · 原始结果', b: 'quality checks run separately · Ch. 8 Step 8', bZh: '质量检查另做 · 第 8 章第 8 步', evidence: true },
        ] as row, i}
          {@const y = phone ? 105 + i * 100 : 105 + i * 62}
          <g opacity={phase >= i ? 1 : 0.12} style="transition: opacity 450ms">
            <rect x={phone ? 15 : 20} {y} width={phone ? 270 : 680} height={phone ? 88 : 52} rx="8" fill={row.evidence ? 'var(--gen-soft)' : 'var(--accent-soft)'} fill-opacity="0.25" stroke={row.evidence ? 'var(--gen)' : 'var(--accent)'} />
            <text x={phone ? 29 : 34} y={y + (phone ? 24 : 22)} class="tag strong" fill={row.evidence ? 'var(--gen)' : 'var(--accent)'}>{t(row.label, row.labelZh)}</text>
            <text x={phone ? 29 : 170} y={y + (phone ? 49 : 22)} class="tag strong">{t(row.a, row.aZh)}</text>
            <text x={phone ? 29 : 170} y={y + (phone ? 73 : 42)} class="tag">{t(row.b, row.bZh)}</text>
          </g>
        {/each}
        <g opacity={phase >= 6 ? 1 : 0.12} style="transition: opacity 450ms">
          <text x={W / 2} y={phone ? 725 : 498} text-anchor="middle" class="rowlabel">{t('DECISION RULE', '决策规则')}</text>
          <text x={W / 2} y={phone ? 749 : 522} text-anchor="middle" class="tag">{t('compare records → keep BF16 or switch to FP8', '比较所有记录 → 保留 BF16 或改用 FP8')}</text>
          <text x={W / 2} y={phone ? 773 : 546} text-anchor="middle" class="tag">{t('no measured winner yet · retest after any other change', '还没有实测优胜者 · 其他改动要另测')}</text>
          {#if phone}
            <text x={W / 2} y="820" text-anchor="middle" class="tag">{t('queued audio = unread sound in the API process', 'queued audio = API 进程里等客户端读取的声音')}</text>
            <text x={W / 2} y="845" text-anchor="middle" class="tag strong">client ← queued audio (API process)</text>
            <text x={W / 2} y="870" text-anchor="middle" class="tag strong">{t('What if the client reads too slowly?', '客户端读得太慢会怎样？')}</text>
          {:else}
            <text x={W / 2} y="590" text-anchor="middle" class="tag">{t('queued audio = sound waiting in the API process for the client to read', 'queued audio = API 进程里等客户端读取的声音')}</text>
            <text x={W / 2} y="615" text-anchor="middle" class="tag strong">{t('client ← queued audio (API process) · What happens when the client reads too slowly?', 'client ← queued audio (API process) · 客户端读得太慢会怎样？')}</text>
          {/if}
        </g>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t('BF16 starts · INT4 needs separate evidence', '先比 BF16/FP8 · INT4 另需证据') : t('BF16 is the default start; INT4 needs separate memory and quality evidence.', '先用默认 BF16；INT4 另需显存和质量证据。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Steps 3 + 5 · local fit, readiness and A/B required', '第 3、5 步 · 仍需本地显存、readiness 和 A/B') : t('Constructed plan from Steps 3 and 5; local fit, readiness and A/B required.', '由第 3、5 步构造的方案，仍需本地显存检查、readiness 和 A/B。')}</text>
      {/if}
      {#if PHASE_COUNTS[step] > 0}
        <LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={step === 0 ? 6 : 4} label="loops" />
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
    .canvas :global(.tag), .canvas :global(.mono), .canvas :global(.rowlabel), .canvas :global(.footnote) { font-size: var(--small-desktop); }
  }
</style>
