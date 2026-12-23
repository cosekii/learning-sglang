<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXCPM_CAP_FIXTURES, VOXCPM_CONFIG_COUNT, VOXCPM_CONTINUE_TOKEN_ID, VOXCPM_DEFAULT_MAX_NEW_TOKENS,
    VOXCPM_DECODE_DEFAULT_PATCH_COUNT, VOXCPM_DECODE_TEST_OVERRIDE_PATCH_COUNT,
    VOXCPM_FEEDBACK_EXAMPLE, VOXCPM_FEEDBACK_V2_TEST_RESIDUAL, VOXCPM_HISTORY_ROWS, VOXCPM_HISTORY_TOY,
    VOXCPM_MODEL_VERSIONS, VOXCPM_MOTIVATION_EXTRA_PATCHES, VOXCPM_REFERENCE_BRANCH_COUNT,
    VOXCPM_REFERENCE_DISPLAY_COMBINED, VOXCPM_REFERENCE_DISPLAY_TEXT, VOXCPM_REFERENCE_EXAMPLE,
    VOXCPM_ROUTE_EXAMPLE, VOXCPM_SCHEDULE_ROWS, VOXCPM_SHARED_STAGES, VOXCPM_STOP_ROWS, VOXCPM_STOP_TOKEN_ID,
    VOXCPM_STREAM_WHOLE_EXAMPLE, VOXCPM_V1_DEFAULT_RETAINED_PATCHES,
    VOXCPM_DELIVERY_CHUNKS, VOXCPM_DELIVERY_FINISH_REASON, VOXCPM_DELIVERY_RAW_BYTES, VOXCPM_DELIVERY_RAW_HEX,
    VOXCPM_PCM16_SAMPLE_BYTES, VOXCPM_WAV_HEADER_BYTES, VOXCPM_WAV_TOTAL_BYTES,
  } from '../../omni/numbers';

  type Scene = 'budget' | 'route' | 'reference' | 'feedback' | 'stopping' | 'history' | 'schedule' | 'delivery' | 'cleanup';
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
    scene: 'budget',
    caption: 'Two limits cap the patches. The smaller one wins.',
    captionZh: '生成数量有两个上限。较小的那个生效。',
    title: 'THE SMALLER PATCH LIMIT WINS',
    titleZh: '较小的 patch 上限生效',
    phoneTitle: 'MIN WINS',
    phoneTitleZh: '较小上限',
    phases: ['rule', '681-input', '681-bound', '681-cap', '682-input', '682-bound', '682-cap', 'large-input', 'large-bound', 'large-cap', 'small-input', 'small-bound', 'small-cap', 'question'],
  }, {
    scene: 'route',
    caption: 'Three model versions use the same two-stage layout. Each engine makes patches, then decodes them.',
    captionZh: '三个模型版本用相同的两阶段布局。各自引擎生成 patch，再解码成声音。',
    title: 'THREE VERSIONS · SAME STAGE LAYOUT',
    titleZh: '三个版本 · 相同的两阶段布局',
    phoneTitle: 'SHARED LAYOUT',
    phoneTitleZh: '相同布局',
    phases: ['models', 'configs', 'stages', 'state', 'patches', 'sound', 'question'],
  }, {
    scene: 'reference',
    caption: 'For VoxCPM2, ref_text chooses the mode. None keeps the reference separate; any string continues it.',
    captionZh: 'VoxCPM2 用 ref_text 选模式。None 是独立参考，字符串表示续写。',
    title: 'VOXCPM2 · REF_TEXT CHOOSES THE MODE',
    titleZh: 'VoxCPM2 · ref_text 选择模式',
    phoneTitle: 'REF_TEXT MODE',
    phoneTitleZh: 'ref_text 模式',
    phases: ['requests', 'modes', 'audio', 'prompts', 'generated', 'question'],
  }, {
    scene: 'feedback',
    caption: 'The next pass reuses one saved patch in two forms. The saved patch is not encoded again.',
    captionZh: '下一次计算以两种形式复用同一个 patch。保存的 patch 不会再编码。',
    title: 'ONE PATCH · TWO REUSES',
    titleZh: '同一个 patch · 两种复用',
    phoneTitle: 'TWO REUSES',
    phoneTitleZh: '一个 patch · 两种用法',
    phases: ['latent', 'feedback', 'saved', 'base', 'residual', 'condition', 'question'],
  }, {
    scene: 'stopping',
    caption: 'Two rules can stop generation. Each one is checked separately.',
    captionZh: '两条规则都能停止生成。它们分别判断。',
    title: 'TWO WAYS TO STOP GENERATION',
    titleZh: '停止生成的两条规则',
    phoneTitle: 'STOP RULES',
    phoneTitleZh: '停止规则',
    phases: ['rules', 'gate-stop', 'wait', 'equal', 'gate-later', 'limit', 'both'],
  }, {
    scene: 'history',
    caption: 'V1 keeps a bounded window. V2 starts decoder history at zero, then saves generated history.',
    captionZh: 'V1 保留有界窗口。V2 的解码历史从零开始，随后保存生成历史。',
    title: 'TWO DECODER HISTORIES',
    titleZh: '两种解码器历史',
    phoneTitle: 'DECODER HISTORY',
    phoneTitleZh: '解码器历史',
    phases: ['setup', 'v1-g1', 'v2-g1', 'v1-g2', 'v2-g2', 'v1-g3', 'v2-g3', 'question'],
  }, {
    scene: 'schedule',
    caption: 'The default decodes each patch, while a test override waits for three. This test\'s streamed chunks match whole decoding.',
    captionZh: '默认逐 patch 解码，测试 override 三个一批。本例流式拼接与整段相同。',
    title: 'WHEN THE DECODER RUNS',
    titleZh: '解码器何时运行',
    phoneTitle: 'DECODE SCHEDULE',
    phoneTitleZh: '解码日程',
    phases: ['rules', 'default-g1', 'override-g1', 'default-g2', 'override-g2', 'default-g3', 'override-g3', 'default-g4', 'override-g4', 'whole-input', 'whole-output'],
  }, {
    scene: 'delivery',
    caption: 'R joins raw PCM chunks without a header. W wraps the same samples into a WAV file.',
    captionZh: 'R 拼接不带文件头的 raw PCM 块。W 把相同采样装进 WAV 文件。',
    title: 'RAW PCM OR A WAV FILE',
    titleZh: 'raw PCM 或 WAV 文件',
    phoneTitle: 'RAW PCM OR WAV',
    phoneTitleZh: 'raw PCM 或 WAV',
    phases: ['requests', 'chunk-1', 'chunk-2', 'adapter', 'wav'],
  }, {
    scene: 'cleanup',
    caption: 'The terminal adapter records the finish reason, then clears state in finally. W\'s WAV wrap follows that cleanup.',
    captionZh: '终端适配记录结束原因，再在 finally 中清除状态。W 的 WAV 封装随后进行。',
    title: 'FINALLY: CLEAR REQUEST STATE',
    titleZh: 'finally：清除请求状态',
    phoneTitle: 'FINALLY: CLEAR STATE',
    phoneTitleZh: 'finally：清除状态',
    phases: ['terminal', 'finish', 'reset', 'runner-release', 'vae-release', 'model-release'],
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
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => (phone = query.matches);
    const updateMotion = () => (reducedMotion = motionQuery.matches);
    update();
    updateMotion();
    query.addEventListener('change', update);
    motionQuery.addEventListener('change', updateMotion);
    return () => {
      query.removeEventListener('change', update);
      motionQuery.removeEventListener('change', updateMotion);
    };
  });

  const PHASE_MS = 1500, REST_MS = 2400;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = cur.phases.length;
    phase = 0;
    if (reducedMotion) { phase = count - 1; return; }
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
  const H = $derived(phone ? 344 : 500);
  const budgetRowStates = $derived(VOXCPM_CAP_FIXTURES.map((_, i) => cur.scene !== 'budget' ? 0 : phase >= 3 + i * 3 ? 3 : phase >= 2 + i * 3 ? 2 : phase >= 1 + i * 3 ? 1 : 0));
  const activeBudgetRow = $derived(cur.scene === 'budget' && phase >= 1 && phase <= 12 ? Math.floor((phase - 1) / 3) : -1);
  const capReveal = $derived(budgetRowStates.filter((state) => state === 3).length);
  const visibleCaps = $derived(VOXCPM_CAP_FIXTURES.filter((_, i) => budgetRowStates[i] === 3).map((fixture) => fixture.cap));
  const lastCap = $derived(capReveal ? VOXCPM_CAP_FIXTURES[capReveal - 1].cap : 0);
  const budgetQuestion = $derived(cur.scene === 'budget' && phase >= 13);
  const routeConfigs = $derived(cur.scene === 'route' && phase >= 1 ? VOXCPM_CONFIG_COUNT : 0);
  const routeStages = $derived(cur.scene === 'route' && phase >= 2 ? VOXCPM_SHARED_STAGES.length : 0);
  const routeState = $derived(cur.scene === 'route' && phase >= 3 ? 1 : 0);
  const routePatches = $derived(cur.scene === 'route' && phase >= 4 ? 2 : 0);
  const routeSound = $derived(cur.scene === 'route' && phase >= 5 ? 2 : 0);
  const routeQuestion = $derived(cur.scene === 'route' && phase >= 6);
  const referenceModes = $derived(cur.scene === 'reference' && phase >= 1 ? VOXCPM_REFERENCE_BRANCH_COUNT : 0);
  const referenceAudio = $derived(cur.scene === 'reference' && phase >= 2 ? VOXCPM_REFERENCE_BRANCH_COUNT : 0);
  const referencePrompts = $derived(cur.scene === 'reference' && phase >= 3 ? VOXCPM_REFERENCE_BRANCH_COUNT : 0);
  const referenceGenerated = $derived(cur.scene === 'reference' && phase >= 4 ? VOXCPM_REFERENCE_BRANCH_COUNT : 0);
  const referenceQuestion = $derived(cur.scene === 'reference' && phase >= 5);
  const feedbackEncoded = $derived(cur.scene === 'feedback' && phase >= 1 ? 1 : 0);
  const feedbackSaved = $derived(cur.scene === 'feedback' && phase >= 2 ? 1 : 0);
  const feedbackBase = $derived(cur.scene === 'feedback' && phase >= 3 ? 1 : 0);
  const feedbackResidual = $derived(cur.scene === 'feedback' && phase >= 4 ? 1 : 0);
  const feedbackCondition = $derived(cur.scene === 'feedback' && phase >= 5 ? 1 : 0);
  const feedbackQuestion = $derived(cur.scene === 'feedback' && phase >= 6);
  const stopVisibleRows = $derived(cur.scene === 'stopping' ? Math.min(phase, VOXCPM_STOP_ROWS.length) : 0);
  const stopQuestion = $derived(cur.scene === 'stopping' && phase >= 6);
  const historyV1Rows = $derived(cur.scene === 'history' ? phase >= 5 ? 3 : phase >= 3 ? 2 : phase >= 1 ? 1 : 0 : 0);
  const historyV2Rows = $derived(cur.scene === 'history' ? phase >= 6 ? 3 : phase >= 4 ? 2 : phase >= 2 ? 1 : 0 : 0);
  const historyV1Active = $derived(cur.scene === 'history' && [1, 3, 5].includes(phase) ? (phase - 1) / 2 : -1);
  const historyV2Active = $derived(cur.scene === 'history' && [2, 4, 6].includes(phase) ? phase / 2 - 1 : -1);
  const historyQuestion = $derived(cur.scene === 'history' && phase >= 7);
  const scheduleDefaultRows = $derived(cur.scene === 'schedule' ? phase >= 7 ? 4 : phase >= 5 ? 3 : phase >= 3 ? 2 : phase >= 1 ? 1 : 0 : 0);
  const scheduleOverrideRows = $derived(cur.scene === 'schedule' ? phase >= 8 ? 4 : phase >= 6 ? 3 : phase >= 4 ? 2 : phase >= 2 ? 1 : 0 : 0);
  const scheduleDefaultActive = $derived(cur.scene === 'schedule' && [1, 3, 5, 7].includes(phase) ? (phase - 1) / 2 : -1);
  const scheduleOverrideActive = $derived(cur.scene === 'schedule' && [2, 4, 6, 8].includes(phase) ? phase / 2 - 1 : -1);
  const scheduleWholeInput = $derived(cur.scene === 'schedule' && phase >= 9);
  const scheduleWholeOutput = $derived(cur.scene === 'schedule' && phase >= 10);
  const scheduleQuestion = $derived(cur.scene === 'schedule' && phase >= 10);
  const deliveryRawChunks = $derived(cur.scene === 'delivery' ? phase >= 2 ? 2 : phase >= 1 ? 1 : 0 : 0);
  const deliveryRawComplete = $derived(cur.scene === 'delivery' && phase >= 2);
  const deliveryAdapter = $derived(cur.scene === 'delivery' && phase >= 3);
  const deliveryWav = $derived(cur.scene === 'delivery' && phase >= 4);
  const deliveryQuestion = $derived(cur.scene === 'delivery' && phase >= 3);
  const cleanupFinish = $derived(cur.scene === 'cleanup' && phase >= 1);
  const cleanupReset = $derived(cur.scene === 'cleanup' && phase >= 2);
  const cleanupRunnerReleased = $derived(cur.scene === 'cleanup' && phase >= 3);
  const cleanupVaeReleased = $derived(cur.scene === 'cleanup' && phase >= 4);
  const cleanupModelReleased = $derived(cur.scene === 'cleanup' && phase >= 5);
  type StopRow = (typeof VOXCPM_STOP_ROWS)[number];
  const stopGateLabel = (row: StopRow) => row.stopFlag === 0 ? 'flag=0 ✗' : `${row.i}>${row.minLen} ${row.modelStop ? '✓' : '✗'}`;
  const stopLimitLabel = (row: StopRow) => `${row.stepCount}≥${row.maxNewTokens} ${row.reachedLimit ? '✓' : '✗'}`;
  const stopResultLabel = (row: StopRow, compact = false) => row.nextTokenId === VOXCPM_CONTINUE_TOKEN_ID
    ? compact ? `${VOXCPM_CONTINUE_TOKEN_ID}` : `CONTINUE · id ${VOXCPM_CONTINUE_TOKEN_ID}`
    : row.modelStop && row.reachedLimit
      ? compact ? `one ${VOXCPM_STOP_TOKEN_ID}` : `ONE STOP · id ${VOXCPM_STOP_TOKEN_ID}`
      : compact ? `${VOXCPM_STOP_TOKEN_ID}` : `STOP · id ${VOXCPM_STOP_TOKEN_ID}`;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}
      data-scene={cur.scene} data-cap-reveal={capReveal} data-visible-caps={visibleCaps.join(',')} data-last-cap={lastCap}
      data-budget-states={budgetRowStates.join(',')} data-active-budget-row={activeBudgetRow}
      data-route-configs={routeConfigs} data-route-stages={routeStages} data-route-state={routeState}
      data-route-patches={routePatches} data-route-sound={routeSound} data-route-question={routeQuestion ? 1 : 0}
      data-reference-modes={referenceModes} data-reference-audio={referenceAudio} data-reference-prompts={referencePrompts}
      data-reference-generated={referenceGenerated} data-reference-question={referenceQuestion ? 1 : 0}
      data-feedback-encoded={feedbackEncoded} data-feedback-saved={feedbackSaved} data-feedback-base={feedbackBase}
      data-feedback-residual={feedbackResidual} data-feedback-condition={feedbackCondition} data-feedback-question={feedbackQuestion ? 1 : 0}
      data-stop-visible-rows={stopVisibleRows} data-stop-question={stopQuestion ? 1 : 0}
      data-history-v1-rows={historyV1Rows} data-history-v2-rows={historyV2Rows}
      data-history-v1-active={historyV1Active} data-history-v2-active={historyV2Active}
      data-history-question={historyQuestion ? 1 : 0}
      data-schedule-default-rows={scheduleDefaultRows} data-schedule-override-rows={scheduleOverrideRows}
      data-schedule-default-active={scheduleDefaultActive} data-schedule-override-active={scheduleOverrideActive}
      data-schedule-whole-input={scheduleWholeInput ? 1 : 0} data-schedule-whole-output={scheduleWholeOutput ? 1 : 0}
      data-schedule-question={scheduleQuestion ? 1 : 0}
      data-delivery-raw-chunks={deliveryRawChunks} data-delivery-raw-complete={deliveryRawComplete ? 1 : 0}
      data-delivery-adapter={deliveryAdapter ? 1 : 0} data-delivery-wav={deliveryWav ? 1 : 0} data-delivery-question={deliveryQuestion ? 1 : 0}
      data-cleanup-finish={cleanupFinish ? 1 : 0} data-cleanup-reset={cleanupReset ? 1 : 0}
      data-cleanup-runner-released={cleanupRunnerReleased ? 1 : 0} data-cleanup-vae-released={cleanupVaeReleased ? 1 : 0}
      data-cleanup-model-released={cleanupModelReleased ? 1 : 0}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      <text x={phone ? 18 : 30} y={phone ? 18 : 32} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>

      {#if cur.scene === 'budget'}
      <rect data-budget-swatch x={phone ? 18 : 30} y={phone ? 30 : 46} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" opacity={activeBudgetRow >= 0 ? 1 : 0} />
      <text data-budget-legend-label x={phone ? 34 : 46} y={phone ? 40 : 58} class="small strong">{activeBudgetRow >= 0 ? t('BLUE = evaluating this row', '蓝框 = 正在计算这一行') : t(phone ? 'PUBLIC EXAMPLE · direct inputs' : 'PUBLIC EXAMPLE · direct target-token inputs', phone ? '公开例子 · 直接输入' : '公开例子 · 直接输入目标 token 数')}</text>
      <g data-budget-rule>
        <rect x={phone ? 18 : 30} y={phone ? 50 : 76} width={phone ? 264 : 660} height={phone ? 78 : 118} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 42} y={phone ? 65 : 98} class="result">cap = min(request, 6T + 10)</text>
        <text x={phone ? 28 : 42} y={phone ? 79 : 116} class="code">T = {t('target text tokens', '目标文本 token 数')}</text>
        <text x={phone ? 28 : 42} y={phone ? 93 : 134} class="code">request default = {VOXCPM_DEFAULT_MAX_NEW_TOKENS.toLocaleString('en-US')} patches</text>
        <text x={phone ? 28 : 42} y={phone ? 107 : 152} class="code">T=682 · 5,000→4,102 · {VOXCPM_MOTIVATION_EXTRA_PATCHES} {t('not generated', '个不生成')}</text>
        <text x={phone ? 28 : 42} y={phone ? 121 : 170} class="small">{t('1 step → patch numbers → decoder → sound', '一步模型 → patch 数字 → 声音解码器 → 声音')}</text>
      </g>

      {#each VOXCPM_CAP_FIXTURES as fixture, i}
        <g data-cap-row={i} opacity={budgetRowStates[i] > 0 ? 1 : 0} style="transition: opacity 350ms">
          <rect x={phone ? 18 : 30} y={phone ? 136 + i * 34 : 202 + i * 56} width={phone ? 264 : 660} height={phone ? 28 : 48} rx="7" fill={activeBudgetRow === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={activeBudgetRow === i ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? 28 : 42} y={phone ? 147 + i * 34 : 222 + i * 56} class="code">T={fixture.targetTokens} · request={fixture.requestLabel}</text>
          <text x={phone ? 28 : 42} y={phone ? 160 + i * 34 : 241 + i * 56} class="code" opacity={budgetRowStates[i] >= 2 ? 1 : 0}>6T+10={fixture.relativeBound.toLocaleString('en-US')}</text>
          <text x={phone ? 272 : 678} y={phone ? 160 + i * 34 : 241 + i * 56} text-anchor="end" class="result" opacity={budgetRowStates[i] >= 3 ? 1 : 0}>cap={fixture.cap.toLocaleString('en-US')}</text>
        </g>
      {/each}

      <text x={W / 2} y={phone ? 288 : 444} text-anchor="middle" class="result" opacity={budgetQuestion ? 1 : 0}>{t(phone ? 'Which model versions decode' : 'Which model versions decode these patches into sound?', phone ? '哪些模型版本把这些' : '哪些模型版本把这些 patch 解码成声音？')}</text>
      {#if phone}<text x={W / 2} y="303" text-anchor="middle" class="result" opacity={budgetQuestion ? 1 : 0}>{t('these patches into sound?', 'patch 解码成声音？')}</text>{/if}
      <text x={W / 2} y={phone ? 319 : H - 26} text-anchor="middle" class="footnote">{t(phone ? 'patch ≠ text token · patch ≠ one PCM sample' : 'one acoustic patch is not a text token or one PCM sample', phone ? 'patch ≠ 文本 token · patch ≠ 单个 PCM 采样' : '一个 acoustic patch 不是文本 token 或单个 PCM 采样')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('patch duration is not fixed', 'patch 的时长不固定')}</text>
      {/if}

      {#if cur.scene === 'route'}
      <defs>
        <marker id="voxcpm-route-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto">
          <path d="M0 0 L8 4 L0 8 Z" fill="var(--line)" />
        </marker>
      </defs>
      <text x={phone ? 18 : 30} y={phone ? 34 : 54} class="small">{t(phone ? 'model path=saved files · config=stage choices' : 'model path = saved model files · config = stage choices', phone ? 'model path=模型文件 · config=阶段选择' : 'model path = 保存的模型文件 · config = 阶段选择')}</text>

      {#each VOXCPM_MODEL_VERSIONS as model, i}
        <g data-model-card={i}>
          <rect x={phone ? 18 : 30 + i * 225} y={phone ? 40 + i * 38 : 64} width={phone ? 264 : 210} height={phone ? 36 : 88} rx="7" fill="var(--bg)" stroke="var(--line)" />
          {#if phone}
            <text x="26" y={53 + i * 38} class="code">VoxCPM {model.version} · {model.checkpoint}</text>
          {:else}
            <text x={42 + i * 225} y="86" class="result">VoxCPM {model.version}</text>
            <text x={42 + i * 225} y="110" class="code">{model.checkpoint}</text>
          {/if}
          <g data-model-config={i} opacity={routeConfigs > 0 ? 1 : 0} style="transition: opacity 350ms">
            <text x={phone ? 26 : 42 + i * 225} y={phone ? 69 + i * 38 : 136} class="code">{model.config}</text>
          </g>
        </g>
      {/each}

      <g data-route-links opacity={routeStages > 0 ? 1 : 0} style="transition: opacity 350ms">
        {#if !phone}
          {#each VOXCPM_MODEL_VERSIONS as _, i}
            <path d={`M${135 + i * 225} 152 V182 H145`} fill="none" stroke="var(--line)" />
          {/each}
          <path d="M145 182 V192" fill="none" stroke="var(--line)" marker-end="url(#voxcpm-route-arrow)" />
        {:else}
          <text x={W / 2} y="170" text-anchor="middle" class="small strong">{t('all three configs → same stage layout', '三个 config 都用相同的阶段布局')}</text>
        {/if}
      </g>

      <g data-preprocessing opacity={routeStages > 0 ? 1 : 0} style="transition: opacity 350ms">
        <rect x={phone ? 18 : 40} y={phone ? 178 : 196} width={phone ? 108 : 210} height={phone ? 116 : 210} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 72 : 145} y={phone ? 190 : 220} text-anchor="middle" class="result">preprocessing</text>
        <text x={phone ? 72 : 145} y={phone ? 206 : 240} text-anchor="middle" class="small">{t(phone ? 'prepare state' : 'prepare request state', phone ? '准备请求状态' : '准备请求状态')}</text>
        <g data-route-state-details opacity={routeState ? 1 : 0} style="transition: opacity 350ms">
          <text x={phone ? 26 : 52} y={phone ? 226 : 272} class="code">{t('request state', '请求状态')}</text>
          <text x={phone ? 26 : 52} y={phone ? 242 : 296} class="code">{t('target text', '目标文本')}</text>
          <text x={phone ? 26 : 52} y={phone ? 258 : 320} class="code">request = {VOXCPM_ROUTE_EXAMPLE.requested.toLocaleString('en-US')}</text>
          <text x={phone ? 26 : 52} y={phone ? 274 : 344} class="code engine-detail">{t('voice recording?', '示例录音？')}</text>
        </g>
      </g>

      <text data-stage-arrow x={phone ? 135 : 305} y={phone ? 238 : 290} text-anchor="middle" class="result" opacity={routeStages > 0 ? 1 : 0}>→</text>

      <g data-engine opacity={routeStages > 0 ? 1 : 0} style="transition: opacity 350ms">
        <rect x={phone ? 144 : 360} y={phone ? 178 : 196} width={phone ? 138 : 330} height={phone ? 116 : 210} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 213 : 525} y={phone ? 190 : 220} text-anchor="middle" class="result">tts_engine{routeSound > 0 ? ` → ${t('sound', '声音')}` : ''}</text>
        <text x={phone ? 213 : 525} y={phone ? 206 : 240} text-anchor="middle" class="small">{t('generate + decode', '生成 + 解码')}</text>
        <g data-route-patch-details opacity={routePatches > 0 ? 1 : 0} style="transition: opacity 350ms">
          <text x={phone ? 152 : 372} y={phone ? 224 : 266} class="code">T={VOXCPM_ROUTE_EXAMPLE.targetTokens} ({t('direct', '直接输入')})</text>
          <text x={phone ? 152 : 372} y={phone ? 240 : 288} class="code engine-detail">{t('Step 1 cap', '第 1 步上限')} = {VOXCPM_ROUTE_EXAMPLE.cap.toLocaleString('en-US')}</text>
          {#if phone}
            <text x="152" y="256" class="code engine-detail">{t('steps → p1 · p2 · …', '模型步 → p1 · p2 · …')}</text>
          {:else}
            <text x="372" y="314" class="code engine-detail">{t('model steps → patches', '模型步 → patch')}</text>
            <rect x="372" y="326" width="38" height="20" rx="3" fill="var(--bg)" stroke="var(--line)" />
            <rect x="418" y="326" width="38" height="20" rx="3" fill="var(--bg)" stroke="var(--line)" />
            <text x="391" y="340" text-anchor="middle" class="code">p1</text>
            <text x="437" y="340" text-anchor="middle" class="code">p2</text>
            <text x="468" y="340" class="code">…</text>
          {/if}
        </g>
        <g data-route-decoders opacity={routeSound > 0 ? 1 : 0} style="transition: opacity 350ms">
          <text x={phone ? 152 : 372} y={phone ? 272 : 364} class="code engine-detail">1.0, 1.5: AudioVAE</text>
          <text x={phone ? 152 : 372} y={phone ? 288 : 388} class="code engine-detail">2.0: AudioVAEV2</text>
        </g>
      </g>

      <g data-route-question-label opacity={routeQuestion ? 1 : 0} style="transition: opacity 350ms">
        {#if phone}
          <text x={W / 2} y="304" text-anchor="middle" class="result">{t('How does a voice recording', '示例录音会怎样改变')}</text>
          <text x={W / 2} y="320" text-anchor="middle" class="result">{t('change this layout?', '这种布局？')}</text>
        {:else}
          <text x={W / 2} y="442" text-anchor="middle" class="result">{t('How does a voice recording change this layout?', '示例录音会怎样改变这种布局？')}</text>
        {/if}
      </g>
      {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('route shape · each model builds its own stage list', '路线形状 · 每个模型各自生成阶段列表')}</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'public route · no model run' : 'public model names + implementation route · no model execution', phone ? '公开路线 · 未运行模型' : '公开模型名与实现路线 · 未运行模型')}</text>
      {/if}

      {#if cur.scene === 'reference'}
      <text x={phone ? 18 : 30} y={phone ? 36 : 50} class="small strong">{t(phone ? 'constructed · no model run' : 'CONSTRUCTED EXAMPLE · requests A and B share R and target', phone ? '构造例 · 未运行模型' : '构造例 · 请求 A 和 B 使用同一录音和目标')}</text>
      {#if !phone}<rect x="30" y="62" width="660" height="48" rx="8" fill="var(--bg)" stroke="var(--line)" />{/if}
      <text x={phone ? 18 : W / 2} y={phone ? 52 : 91} text-anchor={phone ? 'start' : 'middle'} class="code">R {t('says', '说')} “{VOXCPM_REFERENCE_EXAMPLE.recordingText}” · {t('target', '目标')}: “{VOXCPM_REFERENCE_EXAMPLE.targetText}”</text>

      {#each [
        { id: 'A', ref: 'None', mode: 'reference-only (isolated)', modeZh: '独立参考（isolated）', audio: 'separate patches', audioZh: '独立 patch', prompt: '[separate patches] + target text', promptZh: '[独立 patch] + 目标文本', text: VOXCPM_REFERENCE_EXAMPLE.targetText, generated: 'g1_A' },
        { id: 'B', ref: `"${VOXCPM_REFERENCE_DISPLAY_TEXT}"`, mode: 'continuation', modeZh: 'continuation', audio: 'context patches', audioZh: '上下文 patch', prompt: '[ref_text + target] + [context patches]', promptZh: '[ref_text + 目标] + [上下文 patch]', text: VOXCPM_REFERENCE_DISPLAY_COMBINED, generated: 'g1_B' },
      ] as branch, i}
        <g data-reference-card={branch.id}>
          <rect x={phone ? 18 : 30 + i * 345} y={phone ? 64 + i * 100 : 122} width={phone ? 264 : 315} height={phone ? 100 : 236} rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 30 : 42 + i * 345} y={phone ? 78 + i * 100 : 146} class="result">{branch.id} · ref_text={branch.ref}</text>
          <g opacity={referenceModes > 0 ? 1 : 0} style="transition: opacity 350ms">
            <text x={phone ? 30 : 42 + i * 345} y={phone ? 94 + i * 100 : 174} class="code engine-detail">preprocessing: {t(branch.mode, branch.modeZh)}</text>
          </g>
          <g opacity={referenceAudio > 0 ? 1 : 0} style="transition: opacity 350ms">
            <text x={phone ? 30 : 42 + i * 345} y={phone ? 112 + i * 100 : 212} class="code engine-detail">tts_engine: VAE encode → {t(branch.audio, branch.audioZh)}</text>
          </g>
          <g opacity={referencePrompts > 0 ? 1 : 0} style="transition: opacity 350ms">
            <text x={phone ? 30 : 42 + i * 345} y={phone ? 130 + i * 100 : 250} class="code engine-detail prompt-long">{phone ? '' : 'prompt: '}{t(branch.prompt, branch.promptZh)}</text>
            <text x={phone ? 30 : 42 + i * 345} y={phone ? 144 + i * 100 : 274} class="code">“{branch.text}”</text>
          </g>
          <g opacity={referenceGenerated > 0 ? 1 : 0} style="transition: opacity 350ms">
            <text x={phone ? 30 : 42 + i * 345} y={phone ? 158 + i * 100 : 332} class="result">generated = [{branch.generated}]</text>
          </g>
        </g>
      {/each}

      <g data-reference-rule opacity={referenceModes > 0 ? 1 : 0} style="transition: opacity 350ms">
        <text x={W / 2} y={phone ? 278 : 394} text-anchor="middle" class="small strong">{t(phone ? 'None → isolated · any string → continuation' : 'None → isolated · any string, even "" or spaces → continuation', phone ? 'None → isolated · 任何字符串 → continuation' : 'None → isolated · 任何字符串（包括 "" 或空格）→ continuation')}</text>
        {#if phone}<text x={W / 2} y="292" text-anchor="middle" class="small strong">{t('"" or spaces also continuation', '"" 或空格也算 continuation')}</text>{/if}
      </g>
      <g data-reference-question-label opacity={referenceQuestion ? 1 : 0} style="transition: opacity 350ms">
        {#if phone}
          <text x={W / 2} y="306" text-anchor="middle" class="result">{t('How does g1 feed', 'g1 怎样进入')}</text>
          <text x={W / 2} y="320" text-anchor="middle" class="result">{t('the next model pass?', '下一次模型计算？')}</text>
        {:else}
          <text x={W / 2} y="442" text-anchor="middle" class="result">{t('How does g1 feed the next model pass?', 'g1 怎样进入下一次模型计算？')}</text>
        {/if}
      </g>
      {#if !phone}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('constructed example · no model run · dual mode and decoder history not drawn', '构造例 · 未运行模型 · 双参考模式和解码历史未展开')}</text>
      {:else}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('dual mode + decoder history not drawn', '双参考模式与解码历史未展开')}</text>
      {/if}
      {/if}

      {#if cur.scene === 'feedback'}
      <text x={phone ? 18 : 30} y={phone ? 36 : 50} class="small strong">{t(phone ? 'constructed C · public test values · no model run' : 'NEW CONSTRUCTED EXAMPLE C · PUBLIC TEST VALUES · NO MODEL RUN', phone ? '新构造例 C · 公开测试数值 · 未运行模型' : '新构造例 C · 公开测试数值 · 未运行模型')}</text>
      {#if phone}
        <rect x="18" y="46" width="264" height="74" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="28" y="62" class="small strong">{t('pass 1 · one patch', '第 1 次计算 · 一个 patch')}</text>
        <text x="28" y="82" class="code">g1 = {VOXCPM_FEEDBACK_EXAMPLE.latentRows} × {VOXCPM_FEEDBACK_EXAMPLE.latentColumns} {t('numbers · all', '个数 · 全为')} {VOXCPM_FEEDBACK_EXAMPLE.latentValue}</text>
        <g data-feedback-encoding opacity={feedbackEncoded ? 1 : 0} style="transition: opacity 350ms">
          <text x="28" y="98" class="code">{t('F = encode(g) · feedback = saved numbers', 'F = encode(g) · feedback = 保存的数字行')}</text>
          <text x="28" y="113" class="result">{t('independent test F', '独立指定的测试 F')} = [{VOXCPM_FEEDBACK_EXAMPLE.feedback.join(', ')}]</text>
        </g>

        <rect x="18" y="128" width="264" height="58" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="28" y="144" class="small strong">{t('request C · saved row', '请求 C · 保存行')}</text>
        <g data-feedback-row opacity={feedbackSaved ? 1 : 0} style="transition: opacity 350ms">
          <text x="28" y="160" class="code">patch = g1</text>
          <text x="28" y="176" class="code">feedback F = [{VOXCPM_FEEDBACK_EXAMPLE.feedback.join(', ')}]</text>
        </g>

        <rect x="18" y="194" width="264" height="88" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="28" y="210" class="small strong">{t('pass 2 · two model parts', '第 2 次计算 · 两个模型部分')}</text>
        <g data-feedback-base-input opacity={feedbackBase ? 1 : 0} style="transition: opacity 350ms">
          <text x="28" y="226" class="code">model part 1 input = [{VOXCPM_FEEDBACK_EXAMPLE.feedback.join(', ')}]</text>
          <text x="28" y="240" class="code">{t('test part 1 returns it · no re-encode', '测试部分 1 原样返回 · 不重编码')}</text>
        </g>
        <g data-feedback-residual-input opacity={feedbackResidual ? 1 : 0} style="transition: opacity 350ms">
          <text x="28" y="256" class="code">VoxCPM2 TEST: F + 3 × F</text>
          <text x="28" y="272" class="result">part 2 input = [{VOXCPM_FEEDBACK_V2_TEST_RESIDUAL.join(', ')}]</text>
        </g>
        <text data-feedback-condition-path x={W / 2} y="296" text-anchor="middle" class="code" opacity={feedbackCondition ? 1 : 0}>g1 → {t('next-patch input', '下一个 patch 的输入')} → g2</text>
        <text data-feedback-question-label x={W / 2} y="316" text-anchor="middle" class="result" opacity={feedbackQuestion ? 1 : 0}>{t('When may this loop stop?', '这个循环何时可以停止？')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('production fusion learned · V1 + stopping not drawn', '生产融合由学习得到 · V1 与停止规则未展开')}</text>
      {:else}
        <rect x="30" y="64" width="660" height="90" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="42" y="86" class="small strong">{t('pass 1 · generate one patch', '第 1 次计算 · 生成一个 patch')}</text>
        <text x="42" y="116" class="code">g1 = {VOXCPM_FEEDBACK_EXAMPLE.latentRows} × {VOXCPM_FEEDBACK_EXAMPLE.latentColumns} {t('numbers · every value', '个数 · 每个值都是')} {VOXCPM_FEEDBACK_EXAMPLE.latentValue}</text>
        <g data-feedback-encoding opacity={feedbackEncoded ? 1 : 0} style="transition: opacity 350ms">
          <text x="360" y="104" class="code">{t('F = encode(g) · feedback = saved numbers', 'F = encode(g) · feedback = 保存的数字行')}</text>
          <text x="360" y="132" class="result">{t('independent test F', '独立指定的测试 F')} = [{VOXCPM_FEEDBACK_EXAMPLE.feedback.join(', ')}]</text>
        </g>

        <rect x="30" y="170" width="660" height="64" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="42" y="192" class="small strong">{t('request C · saved row', '请求 C · 保存行')}</text>
        <g data-feedback-row opacity={feedbackSaved ? 1 : 0} style="transition: opacity 350ms">
          <text x="42" y="216" class="code">patch = g1</text>
          <text x="300" y="216" class="code">feedback F = [{VOXCPM_FEEDBACK_EXAMPLE.feedback.join(', ')}]</text>
        </g>

        <rect x="30" y="250" width="660" height="128" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="42" y="272" class="small strong">{t('pass 2 · two model parts read the saved row', '第 2 次计算 · 两个模型部分读取保存行')}</text>
        <g data-feedback-base-input opacity={feedbackBase ? 1 : 0} style="transition: opacity 350ms">
          <text x="42" y="304" class="code">model part 1 input</text>
          <text x="42" y="330" class="result">[{VOXCPM_FEEDBACK_EXAMPLE.feedback.join(', ')}]</text>
          <text x="42" y="354" class="code">{t('test part 1 returns it · no re-encode', '测试部分 1 原样返回 · 不重编码')}</text>
        </g>
        <g data-feedback-residual-input opacity={feedbackResidual ? 1 : 0} style="transition: opacity 350ms">
          <text x="380" y="304" class="code">VoxCPM2 TEST · part 2 input</text>
          <text x="380" y="330" class="code">F + 3 × F</text>
          <text x="380" y="354" class="result">= [{VOXCPM_FEEDBACK_V2_TEST_RESIDUAL.join(', ')}]</text>
        </g>
        <text data-feedback-condition-path x={W / 2} y="410" text-anchor="middle" class="code" opacity={feedbackCondition ? 1 : 0}>{t('saved patch g1 → next-patch input → g2', '保存的 patch g1 → 下一个 patch 的输入 → g2')}</text>
        <text data-feedback-question-label x={W / 2} y="448" text-anchor="middle" class="result" opacity={feedbackQuestion ? 1 : 0}>{t('When may this loop stop?', '这个循环何时可以停止？')}</text>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('production V2 fusion is learned, not fixed ×4 · V1 and stopping not drawn', '生产 V2 融合由学习得到，不是固定 4 倍 · V1 与停止规则未展开')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('constructed C · public test values · no model run', '构造例 C · 公开测试数值 · 未运行模型')}</text>
      {/if}
      {/if}

      {#if cur.scene === 'stopping'}
      <text x={phone ? 18 : 30} y={phone ? 34 : 50} class="small strong">{t(phone ? 'D,E0,F public · E2,E3 constructed' : 'PUBLIC D,E0,F · CONSTRUCTED E2,E3 · COUNTERFACTUAL D′ · NO MODEL RUN', phone ? 'D,E0,F 公开 · E2,E3 构造' : 'D、E0、F 来自公开测试 · E2、E3 为构造续例 · D′ 为反事实 · 未运行模型')}</text>
      {#if phone}<text x="18" y="48" class="small strong">{t('D′ counterfactual · no model run', 'D′ 反事实 · 未运行模型')}</text>{/if}
      <text x={phone ? 18 : 30} y={phone ? 64 : 68} class="code">{t('i = new patch index · step_count = i + 1', 'i = 新 patch 的编号 · step_count = i + 1')}</text>
      {#if phone}
        <text x="18" y="80" class="code">GATE: stop_flag=1 and i &gt; min_len</text>
        <text x="18" y="96" class="code">LIMIT: step_count ≥ max_new_tokens</text>
        <text x="18" y="112" class="code">D: flag=1 min=0 max=10</text>
        <text x="18" y="126" class="code">E: flag=1 min=2 max=10 · F: flag=0 min=0 max=1</text>
        <text x="18" y="142" class="code">runner → output_ids · 101 = continue · 2 = stop</text>
        <rect x="18" y="150" width="264" height="156" rx="7" fill="var(--bg)" stroke="var(--line)" />
        <text x="26" y="162" class="small strong">{t('row · gate · limit → next token', '行 · 模型门 · 硬上限 → 下一 token')}</text>
        {#each VOXCPM_STOP_ROWS as row, i}
          <line x1="18" x2="282" y1={168 + i * 24} y2={168 + i * 24} stroke="var(--line)" />
          <g data-stop-row={row.id} opacity={stopVisibleRows > i ? 1 : 0} style="transition: opacity 350ms">
            <text x="26" y={180 + i * 24} class="code">{row.id} i{row.i} · {stopGateLabel(row)} · {stopLimitLabel(row)} → {stopResultLabel(row, true)}</text>
          </g>
        {/each}
        <text data-stop-question-label x={W / 2} y="318" text-anchor="middle" class="result" opacity={stopQuestion ? 1 : 0}>{t('What does the decoder keep?', '解码器在 patch 之间记住什么？')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('padding-row branch not drawn', 'padding-row 分支未展开')}</text>
      {:else}
        <rect x="30" y="78" width="320" height="58" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="42" y="100" class="code">MODEL GATE: stop_flag=1 and i &gt; min_len</text>
        <text x="42" y="122" class="small">{t('the model asks to finish', '模型请求结束')}</text>
        <rect x="370" y="78" width="320" height="58" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="382" y="100" class="code">HARD LIMIT: step_count ≥ max_new_tokens</text>
        <text x="382" y="122" class="small">{t('no more patches past this count', '达到这个数量就停止')}</text>
        <text x="30" y="152" class="code">D: stop_flag=1 min_len=0 max=10 · E: stop_flag=1 min_len=2 max=10</text>
        <text x="30" y="170" class="code">F: stop_flag=0 min_len=0 max=1 · D′: counterfactual max=2</text>
        <text x="30" y="188" class="code">runner → schedule_batch.output_ids · 101 = continue · 2 = configured stop and finish</text>
        <rect x="30" y="198" width="660" height="246" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="42" y="214" class="small strong">ROW</text>
        <text x="100" y="214" class="small strong">i</text>
        <text x="165" y="214" class="small strong">MODEL GATE</text>
        <text x="390" y="214" class="small strong">HARD LIMIT</text>
        <text x="555" y="214" class="small strong">NEXT TOKEN</text>
        {#each VOXCPM_STOP_ROWS as row, i}
          <line x1="30" x2="690" y1={220 + i * 36} y2={220 + i * 36} stroke="var(--line)" />
          <g data-stop-row={row.id} opacity={stopVisibleRows > i ? 1 : 0} style="transition: opacity 350ms">
            <text x="42" y={242 + i * 36} class="code">{row.id}</text>
            <text x="100" y={242 + i * 36} class="code">{row.i}</text>
            <text x="165" y={242 + i * 36} class="code">{stopGateLabel(row)}</text>
            <text x="390" y={242 + i * 36} class="code">{stopLimitLabel(row)}</text>
            <text x="555" y={242 + i * 36} class="result">{stopResultLabel(row)}</text>
          </g>
        {/each}
        <text data-stop-question-label x={W / 2} y="462" text-anchor="middle" class="result" opacity={stopQuestion ? 1 : 0}>{t('What does the decoder remember between patches?', '解码器在 patch 之间记住什么？')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('padding-row branch not drawn · public test read, not run', 'padding-row 分支未展开 · 公开测试只读未跑')}</text>
      {/if}
      {/if}

      {#if cur.scene === 'history'}
      <text x={phone ? 18 : 30} y={phone ? 34 : 50} class="small strong">{t(phone ? 'CONSTRUCTED TOY · no model run' : 'CONSTRUCTED TOY DECODER · NO MODEL RUN', phone ? '构造玩具解码器 · 未运行模型' : '构造玩具解码器 · 未运行模型')}</text>
      {#if phone}<text x="18" y="48" class="small strong">{t('one number per patch', '每个 patch 一个数')}</text>{/if}
      <rect x={phone ? 18 : 30} y={phone ? 56 : 62} width={phone ? 264 : 660} height={phone ? 36 : 52} rx="8" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 28 : 42} y={phone ? 71 : 82} class="code">R=[{VOXCPM_HISTORY_TOY.reference.join(',')}] · g=[{VOXCPM_HISTORY_TOY.generated.join(',')}]</text>
      <text x={phone ? 28 : 42} y={phone ? 85 : 102} class="code">{t(phone ? `TOY RULE · result = sum of ${VOXCPM_HISTORY_TOY.cells + 1} cells` : `TOY RULE · newest result = sum of ${VOXCPM_HISTORY_TOY.cells + 1} input cells`, `玩具规则 · 最新结果 = ${VOXCPM_HISTORY_TOY.cells + 1} 个输入格之和`)}</text>

      {#if phone}
        <rect x="18" y="98" width="264" height="92" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="28" y="110" class="result">V1 · {t('bounded window', '有界窗口')}</text>
        <text x="28" y="126" class="code">{VOXCPM_V1_DEFAULT_RETAINED_PATCHES} {t('old patches + new', '个旧 patch + 新 patch')}</text>
        {#each VOXCPM_HISTORY_ROWS as row, i}
          <g data-history-v1-row={i} data-input={row.v1.input.join(',')} data-result={row.v1.result} data-saved={row.v1.saved.join(',')} opacity={historyV1Rows > i ? 1 : 0} style="transition: opacity 350ms">
            <rect x="22" y={130 + i * 17} width="256" height="17" rx="3" fill={historyV1Active === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={historyV1Active === i ? 'var(--accent)' : 'none'} />
            <text x="28" y={142 + i * 17} class="code">{row.id} [{row.v1.input.join(',')}]→{row.v1.result} · {t('save', '存')}[{row.v1.saved.join(',')}]</text>
            {#if historyV1Active === i}<text x="266" y={142 + i * 17} text-anchor="end" class="small strong">{t('new', '新')}</text><rect x="271" y={135 + i * 17} width="6" height="6" fill="var(--accent)" />{/if}
          </g>
        {/each}

        <rect x="18" y="196" width="264" height="92" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="28" y="208" class="result">V2 · {t('decoder start = zero', '解码历史从零开始')}</text>
        <text x="28" y="224" class="code">{t(`toy layer · ${VOXCPM_HISTORY_TOY.cells} history cells`, `玩具层 · ${VOXCPM_HISTORY_TOY.cells} 个历史格`)}</text>
        {#each VOXCPM_HISTORY_ROWS as row, i}
          <g data-history-v2-row={i} data-input={row.v2.input.join(',')} data-result={row.v2.result} data-saved={row.v2.saved.join(',')} opacity={historyV2Rows > i ? 1 : 0} style="transition: opacity 350ms">
            <rect x="22" y={226 + i * 17} width="256" height="17" rx="3" fill={historyV2Active === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={historyV2Active === i ? 'var(--accent)' : 'none'} />
            <text x="28" y={238 + i * 17} class="code">{row.id} [{row.v2.input.join(',')}]→{row.v2.result} · {t('save', '存')}[{row.v2.saved.join(',')}]</text>
            {#if historyV2Active === i}<text x="266" y={238 + i * 17} text-anchor="end" class="small strong">{t('new', '新')}</text><rect x="271" y={231 + i * 17} width="6" height="6" fill="var(--accent)" />{/if}
          </g>
        {/each}
        <text data-history-question-label x={W / 2} y="302" text-anchor="middle" class="result" opacity={historyQuestion ? 1 : 0}>{t('One patch at a time, or groups?', 'patch 是逐个解码，还是分组解码？')}</text>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('V2 start=zero · prompt reference stays · states per layer', 'V2 从零开始 · prompt 参考仍在 · 状态按层保存')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('toy sum only · real outputs not compared', '仅玩具求和 · 不比较真实输出')}</text>
      {:else}
        <rect x="30" y="126" width="320" height="292" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="50" y="150" class="result">V1 · {t('bounded window', '有界窗口')}</text>
        <text x="50" y="170" class="code">{t(`default: ${VOXCPM_V1_DEFAULT_RETAINED_PATCHES} old patches + new patch`, `默认：${VOXCPM_V1_DEFAULT_RETAINED_PATCHES} 个旧 patch + 新 patch`)}</text>
        {#each VOXCPM_HISTORY_ROWS as row, i}
          <g data-history-v1-row={i} data-input={row.v1.input.join(',')} data-result={row.v1.result} data-saved={row.v1.saved.join(',')} opacity={historyV1Rows > i ? 1 : 0} style="transition: opacity 350ms">
            <rect x="42" y={182 + i * 66} width="296" height="56" rx="6" fill={historyV1Active === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={historyV1Active === i ? 'var(--accent)' : 'var(--line)'} />
            <text x="50" y={202 + i * 66} class="code">{row.id} · in [{row.v1.input.join(',')}] → {row.v1.result}</text>
            <text x="50" y={222 + i * 66} class="code">{t('save', '保存')} [{row.v1.saved.join(',')}]</text>
            {#if historyV1Active === i}<text x="320" y={202 + i * 66} text-anchor="end" class="small strong">{t('NEW', '新')}</text><rect x="328" y={193 + i * 66} width="7" height="7" fill="var(--accent)" />{/if}
          </g>
        {/each}
        <text x="50" y="392" class="small strong">{t('by g3: only generated patches in the window', '到 g3：窗口里只剩生成的 patch')}</text>

        <rect x="370" y="126" width="320" height="292" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="390" y="150" class="result">V2 · {t('decoder start = zero', '解码历史从零开始')}</text>
        <text x="390" y="170" class="code">{t(`toy layer · ${VOXCPM_HISTORY_TOY.cells} history cells`, `玩具层 · ${VOXCPM_HISTORY_TOY.cells} 个历史格`)}</text>
        {#each VOXCPM_HISTORY_ROWS as row, i}
          <g data-history-v2-row={i} data-input={row.v2.input.join(',')} data-result={row.v2.result} data-saved={row.v2.saved.join(',')} opacity={historyV2Rows > i ? 1 : 0} style="transition: opacity 350ms">
            <rect x="382" y={182 + i * 66} width="296" height="56" rx="6" fill={historyV2Active === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={historyV2Active === i ? 'var(--accent)' : 'var(--line)'} />
            <text x="390" y={202 + i * 66} class="code">{row.id} · in [{row.v2.input.join(',')}] → {row.v2.result}</text>
            <text x="390" y={222 + i * 66} class="code">{t('save', '保存')} [{row.v2.saved.join(',')}]</text>
            {#if historyV2Active === i}<text x="660" y={202 + i * 66} text-anchor="end" class="small strong">{t('NEW', '新')}</text><rect x="668" y={193 + i * 66} width="7" height="7" fill="var(--accent)" />{/if}
          </g>
        {/each}
        <text x="390" y="382" class="small strong">{t('zero only at the start', '只有开头是零')}</text>
        <text x="390" y="400" class="small strong">{t('generated layer history is saved', '生成的层历史会保存下来')}</text>

        <text data-history-question-label x={W / 2} y="444" text-anchor="middle" class="result" opacity={historyQuestion ? 1 : 0}>{t('Do patches decode one by one, or in groups?', 'patch 是逐个解码，还是分组解码？')}</text>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('V2 skips reference patches only at VAE start · prompt reference stays · real V2 keeps per-layer states', 'V2 只在 VAE 开头跳过参考 patch · prompt 参考仍在 · 真实 V2 按层保存状态')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('toy sum only · equal final 6s do not compare real V1 and V2 outputs', '仅玩具求和 · 最后都为 6 不代表真实 V1 与 V2 输出相同')}</text>
      {/if}
      {/if}

      {#if cur.scene === 'schedule'}
      <text x={phone ? 18 : 30} y={phone ? 34 : 50} class="small strong">{t(phone ? 'PUBLIC TESTS · float32 = decimals · no model run' : 'PUBLIC TESTS · float32 = decimal test values · no model run', phone ? '公开测试 · float32 = 小数 · 未运行模型' : '公开测试 · float32 = 小数测试值 · 未运行模型')}</text>
      <text x={phone ? 18 : 30} y={phone ? 48 : 68} class="code">{t(phone ? '1 patch per step · 2 public tests' : 'producer: one patch per model step · two tests composed side by side', phone ? '每步 1 个 patch · 2 个公开测试' : '生产者：每步模型生成一个 patch · 两个公开测试并排对照')}</text>

      {#if phone}
        <rect x="18" y="52" width="264" height="80" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="28" y="66" class="result">DEFAULT · every={VOXCPM_DECODE_DEFAULT_PATCH_COUNT} · {t('emit', '发出')}</text>
        {#each VOXCPM_SCHEDULE_ROWS as row, i}
          <g data-schedule-default-row={i} data-emit={row.defaultEmit.join(',')} opacity={scheduleDefaultRows > i ? 1 : 0} style="transition: opacity 350ms">
            <rect x="22" y={70 + i * 15} width="256" height="15" rx="3" fill={scheduleDefaultActive === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={scheduleDefaultActive === i ? 'var(--accent)' : 'none'} />
            <text x="28" y={81 + i * 15} class="code">{row.id} → [{row.defaultEmit.join(',')}]</text>
            {#if scheduleDefaultActive === i}<text x="270" y={81 + i * 15} text-anchor="end" class="small strong">{t('new', '新')}</text>{/if}
          </g>
        {/each}

        <rect x="18" y="136" width="264" height="88" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="28" y="150" class="result">TEST OVERRIDE · every={VOXCPM_DECODE_TEST_OVERRIDE_PATCH_COUNT}</text>
        {#each VOXCPM_SCHEDULE_ROWS as row, i}
          <g data-schedule-override-row={i} data-hold={row.overrideHold.join(',')} data-emit={row.overrideEmit?.join(',') ?? 'none'} data-stop={row.overrideStop ? 1 : 0} opacity={scheduleOverrideRows > i ? 1 : 0} style="transition: opacity 350ms">
            <rect x="22" y={154 + i * 15} width="256" height="15" rx="3" fill={scheduleOverrideActive === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={scheduleOverrideActive === i ? 'var(--accent)' : 'none'} />
            <text x="28" y={165 + i * 15} class="code">{row.id}{row.overrideStop ? ' + stop' : ''}: {row.overrideEmit ? `${row.overrideStop ? 'flush' : 'emit'} [${row.overrideEmit.join(',')}]` : `hold [${row.overrideHold.join(',')}] · no emit`}</text>
            {#if scheduleOverrideActive === i}<text x="270" y={165 + i * 15} text-anchor="end" class="small strong">{t('new', '新')}</text>{/if}
          </g>
        {/each}

        <rect x="18" y="230" width="264" height="58" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <g data-schedule-whole-inputs opacity={scheduleWholeInput ? 1 : 0} style="transition: opacity 350ms">
          <text x="28" y="242" class="code">whole [{VOXCPM_STREAM_WHOLE_EXAMPLE.input.join(',')}]</text>
          <text x="28" y="255" class="code">chunks [{VOXCPM_STREAM_WHOLE_EXAMPLE.chunks[0].join(',')}] + [{VOXCPM_STREAM_WHOLE_EXAMPLE.chunks[1].join(',')}]</text>
        </g>
        <g data-schedule-whole-result opacity={scheduleWholeOutput ? 1 : 0} style="transition: opacity 350ms">
          <text x="28" y="269" class="result">both → [{VOXCPM_STREAM_WHOLE_EXAMPLE.output.join(',')}]</text>
          <text x="28" y="283" class="code">assert_close = {t('numbers close', '数值接近')} · {t('fixture only', '仅限本例')}</text>
        </g>
        <text data-schedule-question-label x={W / 2} y="298" text-anchor="middle" class="result" opacity={scheduleQuestion ? 1 : 0}>{t('PCM16 = 16-bit samples · WAV = audio file', 'PCM16 = 16 位音频采样 · WAV = 音频文件')}</text>
        <text x={W / 2} y="312" text-anchor="middle" class="result" opacity={scheduleQuestion ? 1 : 0}>{t('How do chunks become either?', '这些块怎样变成其中一种？')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('V1 walks patches · float32 ≠ PCM16 · waveform can differ', 'V1 逐 patch 解码 · float32 ≠ PCM16 · 波形可能不同')}</text>
      {:else}
        <rect x="30" y="82" width="320" height="190" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="50" y="104" class="result">DEFAULT · decode every={VOXCPM_DECODE_DEFAULT_PATCH_COUNT}</text>
        <text x="50" y="122" class="code">{t('one stream message per patch', '每个 patch 发一条流式消息')}</text>
        {#each VOXCPM_SCHEDULE_ROWS as row, i}
          <g data-schedule-default-row={i} data-emit={row.defaultEmit.join(',')} opacity={scheduleDefaultRows > i ? 1 : 0} style="transition: opacity 350ms">
            <rect x="42" y={132 + i * 32} width="296" height="28" rx="5" fill={scheduleDefaultActive === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={scheduleDefaultActive === i ? 'var(--accent)' : 'var(--line)'} />
            <text x="50" y={151 + i * 32} class="code">{row.id} → {t('emit', '发出')} [{row.defaultEmit.join(',')}]</text>
            {#if scheduleDefaultActive === i}<text x="320" y={151 + i * 32} text-anchor="end" class="small strong">{t('NEW', '新')}</text>{/if}
          </g>
        {/each}

        <rect x="370" y="82" width="320" height="190" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="390" y="104" class="result">TEST OVERRIDE · every={VOXCPM_DECODE_TEST_OVERRIDE_PATCH_COUNT}</text>
        <text x="390" y="122" class="code">{t('buffer until 3, or flush at stop', '攒到 3 个，或停止时排空')}</text>
        {#each VOXCPM_SCHEDULE_ROWS as row, i}
          <g data-schedule-override-row={i} data-hold={row.overrideHold.join(',')} data-emit={row.overrideEmit?.join(',') ?? 'none'} data-stop={row.overrideStop ? 1 : 0} opacity={scheduleOverrideRows > i ? 1 : 0} style="transition: opacity 350ms">
            <rect x="382" y={132 + i * 32} width="296" height="28" rx="5" fill={scheduleOverrideActive === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={scheduleOverrideActive === i ? 'var(--accent)' : 'var(--line)'} />
            <text x="390" y={151 + i * 32} class="code">{row.id}{row.overrideStop ? ' + stop' : ''} → {row.overrideEmit ? `${row.overrideStop ? 'flush' : 'emit'} [${row.overrideEmit.join(',')}]` : `hold [${row.overrideHold.join(',')}] · no emit`}</text>
            {#if scheduleOverrideActive === i}<text x="660" y={151 + i * 32} text-anchor="end" class="small strong">{t('NEW', '新')}</text>{/if}
          </g>
        {/each}

        <rect x="30" y="288" width="660" height="126" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="42" y="310" class="small strong">{t('SEPARATE PUBLIC TEST · streamed chunks vs whole decoding', '另一个公开测试 · 流式分块与整段解码')}</text>
        <g data-schedule-whole-inputs opacity={scheduleWholeInput ? 1 : 0} style="transition: opacity 350ms">
          <text x="42" y="336" class="code">whole input [{VOXCPM_STREAM_WHOLE_EXAMPLE.input.join(',')}]</text>
          <text x="380" y="336" class="code">stream [{VOXCPM_STREAM_WHOLE_EXAMPLE.chunks[0].join(',')}] + [{VOXCPM_STREAM_WHOLE_EXAMPLE.chunks[1].join(',')}]</text>
        </g>
        <g data-schedule-whole-result opacity={scheduleWholeOutput ? 1 : 0} style="transition: opacity 350ms">
          <text x="42" y="366" class="result">whole → [{VOXCPM_STREAM_WHOLE_EXAMPLE.output.join(',')}]</text>
          <text x="380" y="366" class="result">joined → [{VOXCPM_STREAM_WHOLE_EXAMPLE.output.join(',')}]</text>
          <text x={W / 2} y="394" text-anchor="middle" class="code">torch.testing.assert_close = {t('numeric closeness check', '数值接近检查')} · {t('this fixture only', '仅限本测试例')}</text>
        </g>
        <text data-schedule-question-label x={W / 2} y="440" text-anchor="middle" class="result" opacity={scheduleQuestion ? 1 : 0}>{t('How do chunks become PCM16 (16-bit samples) or a WAV audio file?', '这些块怎样变成 PCM16（16 位音频采样）或 WAV 音频文件？')}</text>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('V1 grouped calls still walk patch by patch · test override ≠ production default', 'V1 分组调用仍逐 patch 解码 · 测试 override ≠ 生产默认')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('float32 test values, not PCM16 · incremental decoding can change real waveforms', 'float32 测试值，不是 PCM16 · 增量解码可能改变真实波形')}</text>
      {/if}
      {/if}

      {#if cur.scene === 'delivery'}
      <rect x={phone ? 18 : 30} y={phone ? 27 : 42} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 34 : 46} y={phone ? 38 : 54} class="small strong">{t(phone ? 'BLUE = new · constructed R,W · stop' : 'BLUE = new record · constructed R,W · stop · no model run', phone ? '蓝框 = 新记录 · 构造 R、W · stop' : '蓝色 = 本相新记录 · 构造 R、W · 模型停止 · 未运行模型')}</text>
      <text x={phone ? 18 : 30} y={phone ? 52 : 72} class="code" style={phase === 0 ? 'fill: var(--accent)' : ''}>PCM16 [0,1,-1] {phone ? `×${VOXCPM_PCM16_SAMPLE_BYTES}B=${VOXCPM_DELIVERY_RAW_BYTES.length}B` : `× ${VOXCPM_PCM16_SAMPLE_BYTES} B = ${VOXCPM_DELIVERY_RAW_BYTES.length} B`} · {t('low byte first', '低字节在前')}</text>
      {#if !phone}<text x="30" y="90" class="code">R: stream=true + pcm · W: stream=false + wav · {t('same three samples', '相同三个采样')}</text>{/if}

      {#if phone}
        <rect x="18" y="60" width="264" height="84" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="28" y="74" class="result">R · stream=true · pcm</text>
        <text x="28" y="88" class="small">{t('raw body · no WAV header', 'raw 数据体 · 没有 WAV 头')}</text>
        {#each VOXCPM_DELIVERY_CHUNKS as chunk, i}
          <g data-delivery-chunk={chunk.id} data-hex={chunk.hex} data-byte-count={chunk.bytes.length} opacity={deliveryRawChunks > i ? 1 : 0} style="transition: opacity 350ms">
            <rect x="22" y={92 + i * 16} width="256" height="16" rx="3" fill={phase === i + 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === i + 1 ? 'var(--accent)' : 'none'} />
            <text x="28" y={104 + i * 16} class="code">{chunk.id}: {chunk.hex} = {chunk.bytes.length} B</text>
          </g>
        {/each}
        <text data-delivery-raw-summary x="28" y="137" class="result" opacity={deliveryRawComplete ? 1 : 0}>join: {VOXCPM_DELIVERY_RAW_HEX} = {VOXCPM_DELIVERY_RAW_BYTES.length} B</text>

        <rect x="18" y="150" width="264" height="70" rx="8" fill="var(--bg)" stroke={phase === 3 || phase === 4 ? 'var(--accent)' : 'var(--line)'} />
        <text x="28" y="164" class="result">W · stream=false · wav</text>
        <text data-delivery-adapter x="28" y="182" class="code" opacity={deliveryAdapter ? 1 : 0} style={phase === 3 ? 'fill: var(--accent); transition: opacity 350ms' : 'transition: opacity 350ms'}>adapter → finally: ? → Client.speech</text>
        <g data-delivery-wav-summary opacity={deliveryWav ? 1 : 0} style="transition: opacity 350ms">
          <text x="28" y="205" class="result">{VOXCPM_WAV_HEADER_BYTES} B + {VOXCPM_DELIVERY_RAW_BYTES.length} B = {VOXCPM_WAV_TOTAL_BYTES} B · RIFF…WAVE</text>
        </g>

        <rect x="18" y="226" width="264" height="58" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="28" y="240" class="small strong">result_adapter = {t('final reply', '最终回复')}</text>
        <g data-delivery-question opacity={deliveryQuestion ? 1 : 0} style="transition: opacity 350ms">
          <text x="28" y="258" class="result">{t('finally: what clears', 'finally 清除什么')}</text>
          <text x="28" y="274" class="result">{t('before W\'s WAV wrap?', '在 W 的 WAV 封装前？')}</text>
        </g>
        <text x={W / 2} y="306" text-anchor="middle" class="result" opacity={deliveryWav ? 1 : 0}>raw {VOXCPM_DELIVERY_RAW_BYTES.length} B · WAV {VOXCPM_WAV_TOTAL_BYTES} B</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('no model run · SSE/resample/abort omitted', '未运行模型 · SSE／重采样／中止未展开')}</text>
      {:else}
        <rect x="30" y="96" width="320" height="164" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="42" y="118" class="result">R · stream=true · response_format=pcm</text>
        <text x="42" y="138" class="small">{t('raw body · no WAV header', 'raw 数据体 · 没有 WAV 头')}</text>
        {#each VOXCPM_DELIVERY_CHUNKS as chunk, i}
          <g data-delivery-chunk={chunk.id} data-hex={chunk.hex} data-byte-count={chunk.bytes.length} opacity={deliveryRawChunks > i ? 1 : 0} style="transition: opacity 350ms">
            <rect x="42" y={146 + i * 36} width="296" height="28" rx="5" fill={phase === i + 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === i + 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="50" y={165 + i * 36} class="code">{chunk.id} [{chunk.samples.join(',')}] → {chunk.hex} = {chunk.bytes.length} B</text>
          </g>
        {/each}
        <text data-delivery-raw-summary x="42" y="238" class="result" opacity={deliveryRawComplete ? 1 : 0}>join → {VOXCPM_DELIVERY_RAW_HEX} = {VOXCPM_DELIVERY_RAW_BYTES.length} B</text>

        <rect x="370" y="96" width="320" height="164" rx="8" fill="var(--bg)" stroke={phase === 3 || phase === 4 ? 'var(--accent)' : 'var(--line)'} />
        <text x="382" y="118" class="result">W · stream=false · response_format=wav</text>
        <text x="382" y="138" class="small">{t('offline file = header + same PCM', '离线文件 = 文件头 + 相同 PCM')}</text>
        <text data-delivery-adapter x="382" y="166" class="code" opacity={deliveryAdapter ? 1 : 0} style={phase === 3 ? 'fill: var(--accent); transition: opacity 350ms' : 'transition: opacity 350ms'}>result_adapter → finally: ? → Client.speech</text>
        <g data-delivery-wav-summary opacity={deliveryWav ? 1 : 0} style="transition: opacity 350ms">
          <text x="382" y="196" class="result">{VOXCPM_WAV_HEADER_BYTES} B header + {VOXCPM_DELIVERY_RAW_BYTES.length} B PCM = {VOXCPM_WAV_TOTAL_BYTES} B</text>
          <text x="382" y="220" class="code">{t('same six sample bytes', '相同六个采样字节')}</text>
          <text x="382" y="242" class="code">{t('file labels: RIFF … WAVE', '文件标记：RIFF … WAVE')}</text>
        </g>

        <rect x="30" y="286" width="660" height="96" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="42" y="308" class="small strong">result_adapter = {t('packs the final reply', '打包最终回复')}</text>
        <text data-delivery-question x={W / 2} y="342" text-anchor="middle" class="result" opacity={deliveryQuestion ? 1 : 0}>{t('What does its finally clear before W\'s WAV wrap?', '它的 finally 在 W 的 WAV 封装前清除什么？')}</text>
        <text x={W / 2} y="366" text-anchor="middle" class="code" opacity={deliveryWav ? 1 : 0}>R raw {VOXCPM_DELIVERY_RAW_BYTES.length} B · W WAV {VOXCPM_WAV_TOTAL_BYTES} B</text>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('raw stream: cookbook · WAV: non-streaming Client.speech', 'raw 流：cookbook · WAV：非流式 Client.speech')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('constructed bytes · no model run · SSE, resampling and aborts not drawn', '构造字节 · 未运行模型 · SSE、重采样和中止未展开')}</text>
      {/if}
      {/if}

      {#if cur.scene === 'cleanup'}
      <rect x={phone ? 18 : 30} y={phone ? 27 : 42} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 34 : 46} y={phone ? 38 : 54} class="small strong">{t(phone ? 'BLUE = new · constructed R,W · stop' : 'BLUE = new record · constructed R,W · stop · no model run', phone ? '蓝框 = 新记录 · 构造 R、W · stop' : '蓝色 = 本相新记录 · 构造 R、W · 模型停止 · 未运行模型')}</text>
      <text x={phone ? 18 : 30} y={phone ? 52 : 72} class="code" style={phase === 0 ? 'fill: var(--accent)' : ''}>finish_kind="{VOXCPM_DELIVERY_FINISH_REASON}"{phone ? '' : ` · R raw ${VOXCPM_DELIVERY_RAW_BYTES.length} B ${t('delivered', '已交付')} · W PCM16 ${VOXCPM_DELIVERY_RAW_BYTES.length} B ${t('waiting', '待返回')}`}</text>
      {#if !phone}
        <rect x="30" y="96" width="320" height="66" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="42" y="118" class="result">R · {t('raw body already with caller', 'raw 数据体已在调用方')}</text>
        <text x="42" y="142" class="code">C1 + C2 = {VOXCPM_DELIVERY_RAW_BYTES.length} B</text>
        <rect x="370" y="96" width="320" height="66" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="382" y="118" class="result">W · {t('PCM16 ready for terminal', 'PCM16 等待终端返回')}</text>
        <text x="382" y="142" class="code">{t('same', '相同')} {VOXCPM_DELIVERY_RAW_BYTES.length} B</text>
      {:else}
        <text x="18" y="70" class="code">R: raw {VOXCPM_DELIVERY_RAW_BYTES.length} B {t('with caller', '已在调用方')} · W: PCM {VOXCPM_DELIVERY_RAW_BYTES.length} B {t('waiting', '待返回')}</text>
      {/if}

      <rect x={phone ? 18 : 30} y={phone ? 88 : 178} width={phone ? 264 : 660} height={phone ? 134 : 160} rx="8" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 28 : 42} y={phone ? 102 : 200} class="small strong">result_adapter = {t('packs the final reply', '打包最终回复')}</text>
      <text data-cleanup-finish x={phone ? 28 : 42} y={phone ? 120 : 228} class="result" opacity={cleanupFinish ? 1 : 0} style={phase === 1 ? 'fill: var(--accent); transition: opacity 350ms' : 'transition: opacity 350ms'}>finish_reason = "{VOXCPM_DELIVERY_FINISH_REASON}" · R,W</text>
      <text data-cleanup-reset x={phone ? 28 : 42} y={phone ? 138 : 256} class="code" opacity={cleanupReset ? 1 : 0} style={phase === 2 ? 'fill: var(--accent); transition: opacity 350ms' : 'transition: opacity 350ms'}>finally: reset_request(R) · reset_request(W)</text>
      <text data-cleanup-runner-released x={phone ? 28 : 42} y={phone ? 156 : 284} class="code" opacity={cleanupRunnerReleased ? 1 : 0} style={phase === 3 ? 'fill: var(--accent); transition: opacity 350ms' : 'transition: opacity 350ms'}>request_states: {'{R,W}'} → {'{}'}</text>
      <text data-cleanup-vae-released x={phone ? 28 : 42} y={phone ? 174 : 306} class="code" opacity={cleanupVaeReleased ? 1 : 0} style={phase === 4 ? 'fill: var(--accent); transition: opacity 350ms' : 'transition: opacity 350ms'}>{t(phone ? 'VAE initialized IDs: R,W removed' : 'VAE initialized + window + layer history: R,W removed', phone ? 'VAE 初始化 ID：删除 R、W' : 'VAE 初始化记录 + 窗口 + 层历史：删除 R、W')}</text>
      {#if phone}<text data-cleanup-vae-history x="28" y="190" class="code" opacity={cleanupVaeReleased ? 1 : 0} style={phase === 4 ? 'fill: var(--accent); transition: opacity 350ms' : 'transition: opacity 350ms'}>{t('window + layer history: R,W removed', '窗口 + 层历史：删除 R、W')}</text>{/if}
      <text data-cleanup-model-released x={phone ? 28 : 42} y={phone ? 212 : 328} class="code" opacity={cleanupModelReleased ? 1 : 0} style={phase === 5 ? 'fill: var(--accent); transition: opacity 350ms' : 'transition: opacity 350ms'}>{t('model row state: R,W reset', '模型行状态：重置 R、W')}</text>

      <rect x={phone ? 18 : 30} y={phone ? 228 : 354} width={phone ? 264 : 660} height={phone ? 66 : 80} rx="8" fill="var(--bg)" stroke="var(--line)" />
      <text data-cleanup-r-outcome x={phone ? 28 : 42} y={phone ? 246 : 380} class="code" opacity={cleanupModelReleased ? 1 : 0}>{phone ? `R: reset → finish_reason="${VOXCPM_DELIVERY_FINISH_REASON}" ${t('sent', '已交付')}` : `R: reset done → finish_reason="${VOXCPM_DELIVERY_FINISH_REASON}" ${t('delivered', '已交付')}`}</text>
      <text data-cleanup-w-outcome x={phone ? 28 : 42} y={phone ? 264 : 404} class="code" opacity={cleanupModelReleased ? 1 : 0}>W: reset done → Client.speech{phone ? '' : ` → ${VOXCPM_WAV_HEADER_BYTES}+${VOXCPM_DELIVERY_RAW_BYTES.length}=${VOXCPM_WAV_TOTAL_BYTES} B WAV`}</text>
      {#if phone}<text data-cleanup-w-bytes x="28" y="282" class="code" opacity={cleanupModelReleased ? 1 : 0}>{VOXCPM_WAV_HEADER_BYTES}+{VOXCPM_DELIVERY_RAW_BYTES.length}={VOXCPM_WAV_TOTAL_BYTES} B WAV</text>{/if}
      <text x={W / 2} y={phone ? 306 : 458} text-anchor="middle" class="result" opacity={cleanupModelReleased ? 1 : 0}>{t(phone ? 'R raw chunks arrived before cleanup' : 'R: raw chunks → cleanup → finish metadata · W: cleanup → WAV', phone ? 'R 的 raw 块在清理前到达' : 'R：raw 块 → 清理 → 结束信息 · W：清理 → WAV')}</text>
      {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('finally finishes before the adapter return reaches the caller', 'finally 在适配返回值到达调用方之前完成')}</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed · errors/aborts omitted' : 'constructed · public tests read not run · errors and aborts not drawn', phone ? '构造例 · 错误／中止未展开' : '构造例 · 公开测试只读未跑 · 错误和中止未展开')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => { phase = 0; step = s; }} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 13px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .prompt-long { font-size: 10px; }
  .footnote { font-size: 12px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .result { font-size: 11px; }
    .code { font-size: 10px; }
    .engine-detail { font-size: 9.5px; }
    .footnote { font-size: 11px; }
    :global(.viz > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 3); }
    :global(.viz > .controls .buttons) { max-width: calc(100% - 1px); }
  }
</style>
