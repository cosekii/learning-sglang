<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    BUDGET_CARD_GIB, BUDGET_WEIGHT_GIB, BUDGET_KV_GIB,
    BUDGET_WEIGHT_PERCENT, BUDGET_KV_PERCENT,
    BUDGET_KV_SAVED_TOKEN_COUNT, BUDGET_KV_NEXT_TOKEN_NUMBER,
    BUDGET_KV_OTHER_CONTEXT_TOKEN_COUNT, BUDGET_KV_LIVE_TOKEN_COUNT,
    CAPACITY_CARD_GIB, CAPACITY_RESERVE_GIB, CAPACITY_KV_GIB,
    CAPACITY_PASS_FRACTION, CAPACITY_FAIL_FRACTION,
    CAPACITY_PASS_FRACTION_GIB, CAPACITY_FAIL_FRACTION_GIB,
    CAPACITY_PASS_DECLARED_GIB, CAPACITY_FAIL_DECLARED_GIB,
    CAPACITY_PASS_HEADROOM_GIB, CAPACITY_FAIL_OVERFLOW_GIB,
    CAPACITY_NON_KV_RESERVE_GIB, CAPACITY_CONSTRUCTED_TOTAL_FRACTION,
    CAPACITY_CONSTRUCTED_RESERVE_GIB, CAPACITY_CONSTRUCTED_DECLARED_GIB,
    CAPACITY_CONSTRUCTED_OVERFLOW_GIB,
    KV_SCOPE_TEACHING_GIB, KV_SCOPE_REQUIRED_ENGINE_COUNT,
    KV_SCOPE_EXCESS_ENGINE_COUNT,
    WEIGHT_SHARE_REPLICA_COUNT,
    WEIGHT_SHARE_CHECKPOINT_COPY_COUNT, WEIGHT_SHARE_INDEPENDENT_CHECKPOINT_COPY_COUNT,
    WEIGHT_SHARE_SAVED_CHECKPOINT_COPY_COUNT, WEIGHT_SHARE_PRIVATE_KV_POOL_COUNT,
    WEIGHT_SHARE_TOKEN_CAP_PER_REPLICA, WEIGHT_SHARE_COMBINED_TOKEN_CAP,
    MOSS_BACKBONE_LAYER_COUNT, MOSS_BACKBONE_KV_HEAD_COUNT, MOSS_BACKBONE_HEAD_DIM,
    MOSS_KV_KEY_VALUE_COUNT, MOSS_KV_BYTES_PER_ELEMENT, MOSS_KV_KIB_PER_TOKEN,
    WEIGHT_SHARE_LOGICAL_KV_GIB_PER_POOL, WEIGHT_SHARE_LOGICAL_KV_GIB_COMBINED,
    MPS_TEACHING_CLIENT_COUNT, MPS_AUTO_MIN_CLIENT_COUNT,
    MPS_LEASE_COUNT_PER_GPU,
    MPS_TEACHING_KERNEL_COUNT_PER_PROCESS,
    MPS_TEACHING_ORDINARY_SLOTS, MPS_TEACHING_OVERLAP_SLOTS,
    AUK_OFFLOAD_COMPONENTS, AUK_OFFLOAD_COMPONENT_COUNT,
    AUK_OFFLOAD_RESIDENT_COUNT,
    AUK_OFFLOAD_MAX_BATCH_SIZE,
    AUK_OFFLOAD_PROCESS_REPLICA_COUNT,
    AUK_OFFLOAD_COMPONENT_GIB, AUK_OFFLOAD_PARALLEL_COMPONENT_GIB,
    AUK_OFFLOAD_SERIAL_COMPONENT_GIB,
    QWEN_MEASURED_THINKER_GPU_IDS, QWEN_MEASURED_THINKER_TP_SIZE,
    QWEN_MEASURED_CODE2WAV_GPU_ID, QWEN_MEASURED_SHARED_TALKER_GPU_ID,
    QWEN_MEASURED_ISOLATED_TALKER_GPU_ID,
    STREAM_P90_SHARED_RUNS_S, STREAM_P90_ALONE_RUNS_S,
    STREAM_P90_SHARED_S, STREAM_P90_ALONE_S, STREAM_P90_EXTRA_S, STREAM_P90_RULER_S,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Placement rejects the 92-GiB declaration before spawn. KV reuses old keys and values, grows with every token, and sums live contexts.',
    captionZh: '92 GiB 申报在启动前被拒。KV 复用旧 k、v，随 token 增长，再汇总所有未结束请求。',
  }, {
    caption: 'Placement sums stage fractions and reserves before checking the card. KV bytes get a separate sum and capacity check.',
    captionZh: '先汇总各 stage 的比例和 reserve，再检查整卡。KV 字节另求和、另检查。',
  }, {
    caption: 'A factory-built stage gives one SGLang engine its KV pool. Zero consumers fail at scope exit; a second consume call fails immediately.',
    captionZh: 'stage 工厂构建一个 SGLang engine，运行模型并分配 KV 池。零领取在退出时报错，第二次领取也报错。',
  }, {
    caption: 'Two replicas need their own requests and KV pools, but not two checkpoints. How can they use the same weights?',
    captionZh: '两个副本各自接请求、各留 KV 池，但不需要两份 checkpoint。它们怎样共用权重？',
  }, {
    caption: 'Without MPS, processes take turns; MPS lets kernels overlap. Two eligible processes trigger auto and one pipeline lease.',
    captionZh: '没有 MPS，进程轮流；有 MPS，kernel 可以重叠。两个合格进程触发 auto 和一份 pipeline 租约。',
  }, {
    caption: 'Two runs release A before B enters: delivery and no-compute cancellation. Computing cancellation waits for device synchronization.',
    captionZh: '两个 RUN 都先释放 A，再让 B 进入：交付与空闲取消。计算中取消先等设备同步。',
  }, {
    caption: `Memory fits each stage. Thinker TP2 spans GPUs ${QWEN_MEASURED_THINKER_GPU_IDS.join(' and ')}; where should the talker run?`,
    captionZh: `显存已装下各组件。thinker TP2 跨 GPU ${QWEN_MEASURED_THINKER_GPU_IDS.join('、')}，talker 该放哪张卡？`,
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  const PHASE_COUNTS = [9, 5, 5, 6, 8, 14, 5];
  const NO_LOOP_BADGE_STEPS = new Set([2, 3, 7]);
  let phase = $state(0);
  let reducedMotion = $state(false);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
    phase = 0;
    if (count === 1) return;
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
  const H = $derived(phone ? [550, 396, 396, 360, 710, 820, 300][step] : [620, 560, 540, 540, 480, 540, 540][step]);
  const fractionPct = (value: number) => (value * 100).toFixed(2);
  const budgetX = $derived(phone ? 20 : 60);
  const budgetWidth = $derived(phone ? 260 : 600);
  const budgetWeightWidth = $derived(budgetWidth * BUDGET_WEIGHT_GIB / BUDGET_CARD_GIB);
  const budgetKvWidth = $derived(budgetWidth - budgetWeightWidth);
  const introBarX = $derived(phone ? 35 : 400);
  const introBarWidth = $derived(phone ? 230 : 260);
  const introLimitX = $derived(introBarX + introBarWidth * CAPACITY_CARD_GIB / CAPACITY_FAIL_DECLARED_GIB);
  const introEndX = $derived(introBarX + introBarWidth);
  const budgetY = $derived(phone ? 386 : 440);
  const budgetBarHeight = $derived(phone ? 40 : 44);
  const introNow = $derived([
    phone ? t('add before spawn', '先相加，再启动') : t('add the declarations before any worker starts', '先把申报相加；此时还没有启动 worker'),
    phone ? `${CAPACITY_FAIL_DECLARED_GIB} > ${CAPACITY_CARD_GIB} → ${t('reject', '拒绝')}` : t(`${CAPACITY_FAIL_DECLARED_GIB} > ${CAPACITY_CARD_GIB}, so placement rejects before spawn`, `${CAPACITY_FAIL_DECLARED_GIB} > ${CAPACITY_CARD_GIB}，placement 在启动前拒绝`),
  ][Math.min(phase, 1)]);
  const budgetNow = $derived([
    '', '', '', '', '',
    t(`return to one whole card: ${BUDGET_CARD_GIB} GiB`, `再看一张完整的卡：${BUDGET_CARD_GIB} GiB`),
    t(`weights take ${BUDGET_WEIGHT_GIB} GiB`, `权重占去 ${BUDGET_WEIGHT_GIB} GiB`),
    `${BUDGET_CARD_GIB} − ${BUDGET_WEIGHT_GIB} = ${BUDGET_KV_GIB} GiB ${t('KV budget', 'KV 预算')}`,
    t('divide each part by the whole card', '分别除以整卡，得到比例'),
  ][phase]);
  const capacityPanels = $derived([
    { x: phone ? 15 : 20, y: phone ? 172 : 254, reveal: 2, fraction: CAPACITY_PASS_FRACTION, fractionGib: CAPACITY_PASS_FRACTION_GIB, declared: CAPACITY_PASS_DECLARED_GIB, pass: true },
    { x: phone ? 15 : 375, y: phone ? 228 : 254, reveal: 3, fraction: CAPACITY_FAIL_FRACTION, fractionGib: CAPACITY_FAIL_FRACTION_GIB, declared: CAPACITY_FAIL_DECLARED_GIB, pass: false },
  ]);
  const capacityScale = $derived((phone ? 238 : 293) / CAPACITY_FAIL_DECLARED_GIB);
  const kvLifecycle = $derived([
    { title: t('read declaration', '读取申报'), details: [`${KV_SCOPE_TEACHING_GIB} GiB`], reveal: 0 },
    { title: t('factory builds engine', '工厂构建 engine'), details: ['SGLang'], reveal: 1 },
    { title: t('consume once', '领取一次'), details: ['consumed=true', `KV ${KV_SCOPE_TEACHING_GIB} GiB`], reveal: 2 },
    { title: t('scope exit verifies', '退出作用域时检查'), details: ['consumed=true'], reveal: 3 },
    { title: t('start', '启动'), details: ['✓'], reveal: 4 },
  ]);
  const kvNow = $derived([
    phone ? t('three scopes · same 2 GiB', '三个作用域 · 同为 2 GiB') : t('three independent scopes read the same declaration', '三个独立作用域读取同一份申报'),
    phone ? t('build an engine, or build none', '构建 engine，或没有 engine') : t('the factory builds an engine, or returns without one', '工厂构建 engine，或者没有构建 engine'),
    phone ? t('first consume · consumed=true', '首次领取 · consumed=true') : t('engine construction consumes the declaration once', 'engine 构造时领取一次申报'),
    phone ? t('verify at scope exit · second call', '退出时检查 · 第二次调用') : t('scope exit verifies the flag; a second engine calls consume', '退出作用域时检查标记；第二个 engine 调用 consume'),
    phone ? t('one starts · zero or two fail', '一个启动 · 零个或两个失败') : t('one engine starts; zero or two consumers fail', '一个 engine 启动；零个或两个领取者失败'),
  ][phase]);
  const weightPanels = $derived([
    { x: phone ? 15 : 20, y: phone ? 82 : 96, shared: false },
    { x: phone ? 15 : 375, y: phone ? 144 : 96, shared: true },
  ]);
  const weightTensors = ['P0', 'P1', 'B0'];
  const weightNow = $derived([
    t('requests A and B enter separate replicas; the caps are for scale only', '请求 A、B 进入不同副本；token 上限只作大小比较'),
    t('the leader keeps P0, P1 and B0 in GPU storage', 'leader 把 P0、P1、B0 留在 GPU 存储里'),
    t('one CUDA IPC handle per tensor opens that storage', '每个 tensor 各用一个 CUDA IPC handle 打开这份存储'),
    t('the follower aliases the same three tensors; no second W', 'follower 指向同样三个 tensor，没有第二份 W'),
    t('each replica builds its own KV pool', '两个副本各自建立一个 KV 池'),
    t('convert each private pool cap to logical K/V bytes, then add both', '把每个私有池的 token 上限换成逻辑 K/V 字节，再相加'),
  ][phase]);
  const mpsNow = $derived([
    phone ? t('ordinary: take turns', '普通：轮流') : t('ordinary time slicing runs one kernel at a time', '普通时间片一次运行一个 kernel'),
    phone ? t('MPS: kernels may overlap', 'MPS：kernel 可重叠') : t('MPS lets the same two processes overlap kernels; this is not a speed measurement', 'MPS 让同一对进程的 kernel 可以重叠；这不是速度测量'),
    phone ? t('auto: one eligible → off', 'auto：一个合格 → 不启用') : t('auto alternative: one eligible process runs without MPS', 'auto 的另一种情况：一个合格进程不启用 MPS'),
    phone ? t('exclude TP and multi-GPU', '排除 TP 和跨卡进程') : t('exclude TP candidates and reject a multi-GPU process', '排除 TP 候选并拒绝跨卡进程'),
    phone ? t('resolve physical GPU-A', '解析物理 GPU-A') : t('resolve both eligible processes to physical GPU-A', '把两个合格进程解析到物理 GPU-A'),
    phone ? t('2 ≥ 2 → one lease', '2 ≥ 2 → 一份租约') : t('two processes on GPU-A meet auto’s minimum; acquire one pipeline lease', 'GPU-A 上两个进程达到 auto 下限；取得一份 pipeline 租约'),
    phone ? t('join t0 and t1', '加入 t0／t1') : t('join with name tag t0 or t1; each tag is unique', '带着名牌 t0 或 t1 加入；每个名牌都唯一'),
    phone ? t('match tags · KV unchanged', '核对名牌 · KV 不变') : t('match name tags, then keep every identity and KV declaration unchanged', '核对名牌；所有身份和 KV 申报保持不变'),
  ][phase]);
  const mpsProcessIndices = Array.from({ length: MPS_TEACHING_CLIENT_COUNT }, (_, i) => i);
  const mpsKernelIndices = Array.from({ length: MPS_TEACHING_KERNEL_COUNT_PER_PROCESS }, (_, i) => i);
  const mpsKernelWidth = $derived(phone ? 42 : 52);
  const mpsKernelX = (slot: number) => (phone ? 65 : 68) + slot * (phone ? 46 : 56);
  const mpsTimelinePanels = $derived([
    {
      id: 'ordinary', x: phone ? 25 : 30, y: phone ? 110 : 116,
      width: phone ? 250 : 310, height: phone ? 72 : 102,
      title: t('ORDINARY TIME SLICING', '普通时间片'),
      subtitle: t('one kernel at a time', '一次一个 kernel'),
      rows: phone ? [150, 166] : [160, 186], blockHeight: phone ? 14 : 20,
      slots: MPS_TEACHING_ORDINARY_SLOTS,
    },
    {
      id: 'mps', x: phone ? 25 : 30, y: phone ? 190 : 228,
      width: phone ? 250 : 310, height: phone ? 72 : 116,
      title: t('MPS OVERLAP', 'MPS 重叠'),
      subtitle: t('the same kernels may run together', '相同 kernel 可以同时跑'),
      rows: phone ? [230, 246] : [272, 298], blockHeight: phone ? 14 : 20,
      slots: MPS_TEACHING_OVERLAP_SLOTS,
    },
  ]);
  const mpsIdentityRows = $derived([
    { label: t('process', '进程'), values: ['proc0', 'proc1'], reveal: 0 },
    { label: 'CUDA ID', values: ['cuda:0', 'cuda:0'], reveal: 0 },
    { label: t('physical GPU', '物理 GPU'), values: ['GPU-A', 'GPU-A'], reveal: 4 },
    { label: t('pipeline lease', 'pipeline 租约'), values: [t('L-A · one for this pipeline', 'L-A · 此 pipeline 一份')], reveal: 5 },
  ]);
  const aukOwner = $derived(['none', 'A', 'A', 'A', 'A', 'A', 'A', 'none', 'B', 'B', 'B', 'A', 'none', 'B'][phase]);
  const aukAState = $derived(phase === 0 ? t('asks', '请求开始')
    : phase < 7 ? t('running', '运行中')
    : phase < 11 ? t('done', '完成')
    : phase === 11 ? t('not delivered', '未交付') : t('cancelled', '已取消'));
  const aukBRunning = $derived((phase >= 8 && phase <= 10) || phase >= 13);
  const aukBState = $derived(aukBRunning ? t('running', '运行中') : t('waiting', '等待'));
  const aukRole = (component: string) => component === 'conditioning'
    ? t('prepares the request', '准备请求')
    : component === 'DiT' ? t('generates sound data', '生成声音数据') : t('turns it into audio', '变成音频');
  const aukResident = $derived(['DiT', null, 'conditioning', null, 'DiT', null, 'VAE', 'VAE', 'VAE', 'VAE', 'VAE', 'VAE', 'VAE', 'VAE'][phase]);
  const aukResidentCount = $derived(aukResident ? AUK_OFFLOAD_RESIDENT_COUNT : 0);
  const aukSleepingCount = $derived(AUK_OFFLOAD_COMPONENT_COUNT - aukResidentCount);
  const aukExecution = $derived([
    t('idle', '空闲'),
    t('admit A to conditioning', '允许 A 进入 conditioning'),
    'conditioning',
    t('conditioning done', 'conditioning 完成'),
    'DiT',
    t('DiT done', 'DiT 完成'),
    'VAE · decode',
    t('result delivered', '结果已交付'),
    t('admit B to conditioning', '允许 B 进入 conditioning'),
    t('switch for B', '为 B 切换组件'),
    t('conditioning for B', 'B 的 conditioning'),
    phone ? t('alternative · result not delivered', '另一种情况 · 结果未交付') : t('alternative · result ready, not delivered', '另一种情况 · 结果已生成，未交付'),
    t('no compute running · A cancelled', '没有计算在跑 · A 已取消'),
    phone ? t('admit B after release', 'A 释放后允许 B 进入') : t('admit B after A releases the path', 'A 释放路线后允许 B 进入'),
  ][phase]);
  const aukNow = $derived([
    t('setup loads DiT last; A asks to begin', '启动时最后装入 DiT；A 请求开始'),
    t('the coordinator assigns this path to A and sleeps DiT', 'coordinator 把路线交给 A，并让 DiT 休眠'),
    t('wake conditioning for A', '为 A 唤醒 conditioning'),
    t('sleep conditioning before DiT wakes', '先让 conditioning 休眠，再唤醒 DiT'),
    t('wake DiT for A', '为 A 唤醒 DiT'),
    t('sleep DiT before VAE wakes', '先让 DiT 休眠，再唤醒 VAE'),
    t('wake VAE for A', '为 A 唤醒 VAE'),
    t('deliver A’s terminal result, then release the path', '交付 A 的终态结果，再释放路线'),
    t('B acquires this AuK path; VAE stays resident', 'B 取得这条 AuK 路线；VAE 仍常驻'),
    t('sleep VAE before conditioning wakes for B', '先让 VAE 休眠，再为 B 唤醒 conditioning'),
    t('wake conditioning for B', '为 B 唤醒 conditioning'),
    t('alternative: A’s result is ready but not delivered', '另一种情况：A 的结果已生成，但未交付'),
    t('cancel A; with no compute running, release the path now', '取消 A；没有计算在跑，立即释放路线'),
    t('B can enter only after A releases the path', 'A 释放路线后，B 才能进入'),
  ][phase]);
  const aukOperation = $derived([
    t('owner = none · DiT loaded last is resident', 'owner = 无 · 最后装入的 DiT 常驻'),
    phone ? 'owner = A · DiT.sleep()' : 'owner = A · DiT.sleep() · next: conditioning.wake()',
    'conditioning.wake()',
    t('conditioning.sleep() · next: DiT.wake()', 'conditioning.sleep() · 下一步：DiT.wake()'),
    'DiT.wake()',
    t('DiT.sleep() · next: VAE.wake()', 'DiT.sleep() · 下一步：VAE.wake()'),
    'VAE.wake()',
    'release_result(terminal=true, delivered=true)',
    t('owner = B · scope = this AuK offload path', 'owner = B · 范围 = 这条 AuK offload 路线'),
    t('VAE.sleep() · next: conditioning.wake()', 'VAE.sleep() · 下一步：conditioning.wake()'),
    t('conditioning.wake() · B begins', 'conditioning.wake() · B 开始'),
    'release_result(terminal=true, delivered=false)',
    t(phone ? 'cancel(A) · not computing → owner = none' : 'cancel(A) · no compute running → owner = none', phone ? 'cancel(A) · 没有计算 → owner = none' : 'cancel(A) · 没有计算在跑 → owner = none'),
    t('owner = B · scope = this AuK offload path', 'owner = B · 范围 = 这条 AuK offload 路线'),
  ][phase]);
  const aukMemoryX = $derived(phone ? 41 : 48);
  const aukMemoryWidth = $derived(phone ? 218 : 600);
  const aukMemoryWidthFor = (gib: number) => aukMemoryWidth * gib / AUK_OFFLOAD_PARALLEL_COMPONENT_GIB;
  const aukParallelSegments = $derived(AUK_OFFLOAD_COMPONENTS.map((component, index) => ({
    component,
    gib: AUK_OFFLOAD_COMPONENT_GIB[component],
    offset: AUK_OFFLOAD_COMPONENTS.slice(0, index).reduce((sum, earlier) => sum + AUK_OFFLOAD_COMPONENT_GIB[earlier], 0),
  })));
  const aukRuns = $derived([
    {
      id: 'delivery',
      x: phone ? 15 : 20, y: 84, width: phone ? 270 : 330, height: phone ? 150 : 288,
      title: t('RUN 1 · DELIVERY', 'RUN 1 · 交付'),
      events: [
        { reveal: 8, text: 'release_result(delivered=true)', mono: true },
        { reveal: 8, text: t('owner: A → none · release', 'owner：A → 无 · 释放') },
        { reveal: 9, text: t('B enters · owner = B', 'B 进入 · owner = B') },
        { reveal: 9, text: t('A · delivered · B running', 'A · 已交付 · B 运行中') },
      ],
    },
    {
      id: 'alternative',
      x: phone ? 15 : 370, y: phone ? 244 : 84, width: phone ? 270 : 330, height: phone ? 226 : 288,
      title: phone ? t('RUN 2 · ALTERNATIVE · NOT DELIVERED', 'RUN 2 · 另一种情况 · 未交付') : t('RUN 2 · ALTERNATIVE · RESULT NOT DELIVERED', 'RUN 2 · 另一种情况 · 结果未交付'),
      events: [
        { reveal: 10, text: 'release_result(delivered=false)', mono: true },
        { reveal: 11, text: t('no compute running · cancel(A) → release now', '没有计算在跑 · cancel(A) → 立即释放') },
        { reveal: 12, text: t('owner: A → none → B · B enters', 'owner：A → 无 → B · B 进入') },
        { reveal: 12, text: t('A · cancelled · B running', 'A · 已取消 · B 运行中') },
        { reveal: 13, text: t('during compute: cancel(A)', '计算中：cancel(A)') },
        { reveal: 13, text: t('finish + device synchronization → release', 'finish + 设备同步 → 释放'), mono: true },
      ],
    },
  ]);
  const mapLayers = $derived([
    {
      name: 'declare',
      gloss: t('declare · startup needs', 'declare · 启动前申报'),
      phoneGloss: t('declare · needs', 'declare · 申报'),
      refs: ['75% + 25%', t('60 / 92 GiB · 2 GiB KV', '60／92 GiB · 2 GiB KV')],
      refsPhone: ['75% + 25%', t('60/92 GiB · 2 GiB KV', '60／92 GiB · 2 GiB KV')],
    },
    {
      name: 'ownership',
      gloss: t('ownership · who holds', 'ownership · 谁持有'),
      phoneGloss: t('ownership · holds', 'ownership · 持有'),
      refs: [t('one engine · pipeline lease', '一个 engine · pipeline 租约'), 'A → B'],
      refsPhone: [t('one engine · lease', '一个 engine · 租约'), 'A → B'],
    },
    {
      name: 'execution',
      gloss: t('execution · what runs', 'execution · 谁在跑'),
      phoneGloss: t('execution · runs', 'execution · 执行'),
      refs: [t('two MPS processes', '两个 MPS 进程'), t('one component at a time', '一次一件组件')],
      refsPhone: [t('two MPS processes', '两个 MPS 进程'), t('one at a time', '一次一件')],
    },
    {
      name: 'residency',
      gloss: t('residency · where bytes live', 'residency · 字节在哪'),
      phoneGloss: t('residency · bytes', 'residency · 字节'),
      refs: [t('one W + two KV pools', '一份 W + 两个 KV 池'), t('resident vs sleeping', '常驻／休眠')],
      refsPhone: [t('one W + two KV', '一份 W + 两个 KV'), t('resident / sleeping', '常驻／休眠')],
    },
  ]);
  const topologyPanels = $derived([
    {
      id: 'shared',
      title: t(`SHARED · TALKER ON GPU ${QWEN_MEASURED_SHARED_TALKER_GPU_ID}`, `共用 · TALKER 在 GPU ${QWEN_MEASURED_SHARED_TALKER_GPU_ID}`),
      rows: [
        `GPU ${QWEN_MEASURED_THINKER_GPU_IDS[0]} · thinker half 0 + talker`,
        `GPU ${QWEN_MEASURED_THINKER_GPU_IDS[1]} · thinker half 1 + code2wav`,
        t('talker joins only half 0', 'talker 只与 half 0 同卡'),
      ],
    },
    {
      id: 'isolated',
      title: t(`ISOLATED · TALKER ON GPU ${QWEN_MEASURED_ISOLATED_TALKER_GPU_ID}`, `独占 · TALKER 在 GPU ${QWEN_MEASURED_ISOLATED_TALKER_GPU_ID}`),
      rows: [
        `GPU ${QWEN_MEASURED_THINKER_GPU_IDS.join(' + GPU ')} · thinker TP${QWEN_MEASURED_THINKER_TP_SIZE}`,
        `GPU ${QWEN_MEASURED_CODE2WAV_GPU_ID} · code2wav · ${t('unchanged', '不变')}`,
        `GPU ${QWEN_MEASURED_ISOLATED_TALKER_GPU_ID} · talker`,
      ],
    },
  ]);
  const mapNow = $derived([
    phone ? t('recap · compare two placements', '回顾 · 比较两种摆卡') : t('keep the four-layer recap; now compare two measured placements', '先看四层回顾，再比较两种实测摆卡'),
    phone ? t('memory fits · compare placements', '显存装下 · 比较摆卡') : t('memory fits; compare the two measured placements', '显存装下后，比较两种实测摆卡'),
    phone ? t(`shared · mean p90 = ${STREAM_P90_SHARED_S.toFixed(3)} s`, `共用 · 平均 p90 = ${STREAM_P90_SHARED_S.toFixed(3)} 秒`) : t(`shared: two run-level p90 values form a ${STREAM_P90_SHARED_S.toFixed(3)} s mean`, `共用：两次 p90 汇总形成 ${STREAM_P90_SHARED_S.toFixed(3)} 秒均值`),
    phone ? t(`isolated · mean p90 = ${STREAM_P90_ALONE_S.toFixed(3)} s`, `独占 · 平均 p90 = ${STREAM_P90_ALONE_S.toFixed(3)} 秒`) : t(`isolated: two run-level p90 values form a ${STREAM_P90_ALONE_S.toFixed(3)} s mean`, `独占：两次 p90 汇总形成 ${STREAM_P90_ALONE_S.toFixed(3)} 秒均值`),
    phone ? t('mean p90 values differ · internal wait not located', '平均 p90 不同 · 不能定位内部等待') : t('the mean p90 values differ; they do not locate an internal wait', '两个平均 p90 不同，但不能指出内部哪段等待变了'),
  ][phase]);
  const verifyY = $derived(phone ? 424 : 280);
  const p90Start = $derived(phone ? 32 : 60);
  const p90Width = $derived(phone ? 236 : 600);
  const p90BarWidth = (seconds: number) => seconds / STREAM_P90_RULER_S * p90Width;
  const p90MeanFormula = (runs: readonly number[], value: number) => `(${runs.map((run) => run.toFixed(3)).join(' + ')}) ÷ 2 = ${value.toFixed(3)} s`;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg class:budget-step={step === 0} class:capacity-step={step === 1} viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(`Shared GPU budgets, Step ${step + 1}. ${cur.caption}`, `同卡显存预算，第 ${step + 1} 步。${cur.captionZh}`)}>
      <defs>
        <marker id="budget-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L8,4 L0,8 Z" fill="var(--accent)" />
        </marker>
        <marker id="budget-arrow-gen" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L8,4 L0,8 Z" fill="var(--gen)" />
        </marker>
        <marker id="budget-arrow-neutral" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L8,4 L0,8 Z" fill="var(--fg)" />
        </marker>
      </defs>
      {#if step === 0}
        <text x="20" y="22" class="tag strong">{phone ? t('placement · check before spawn', 'placement · 启动前检查') : t('placement · reject oversized declarations before spawn', 'placement · 启动前拒绝超额申报')}</text>
        <text x="20" y="46" class="tag">{phone ? t('spawn = start workers · reserve = set-aside bytes', 'spawn = 启动 worker · reserve = 预留字节') : t('spawn = start worker processes · reserve = stage bytes set aside', 'spawn = 启动 worker 进程 · reserve = 为 stage 预留的字节')}</text>
        <text x="20" y="68" class="tag">gpu_memory_fraction = {phone ? t('purpose bytes ÷ card bytes', '一种用途字节 ÷ 整卡字节') : t('bytes for one purpose ÷ total card bytes', '一种用途的字节 ÷ 整卡字节')}</text>
        <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />

        {#if !phone || phase < 2}
        <rect data-intro="panel" x={phone ? 15 : 20} y={phone ? 80 : 90} width={phone ? 270 : 680} height={phone ? 144 : 140} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 29 : 34} y={phone ? 98 : 114} class="rowlabel">{phone ? t('PRE-AGGREGATED UNIT FIXTURE · 2 stages', '预汇总单元 fixture · 两个 stage') : t('PRE-AGGREGATED UNIT FIXTURE · validate_gpu_capacity', '预汇总单元 fixture · validate_gpu_capacity')}</text>
        <text x={phone ? 29 : 34} y={phone ? 120 : 140} class="tag">{CAPACITY_CARD_GIB}-GiB card · {fractionPct(CAPACITY_FAIL_FRACTION)}% + {CAPACITY_RESERVE_GIB} GiB {t('reserve', '预留')}</text>
        <text data-intro="declaration" x={phone ? 29 : 34} y={phone ? 142 : 166} class="mono strong">{phase >= 1 ? `${CAPACITY_FAIL_FRACTION.toFixed(2)} × ${CAPACITY_CARD_GIB} + ${CAPACITY_RESERVE_GIB} = ${CAPACITY_FAIL_DECLARED_GIB} GiB` : t('declared = fraction × card + reserve', '申报 = 比例 × 整卡 + 预留')}</text>
        <line data-intro="track" x1={introBarX} y1={phone ? 164 : 134} x2={introEndX} y2={phone ? 164 : 134} stroke="var(--faint)" stroke-width="3" />
        <line data-intro="limit" x1={introLimitX} y1={phone ? 150 : 116} x2={introLimitX} y2={phone ? 184 : 154} stroke="var(--fg)" stroke-width="2" stroke-dasharray="4 3" />
        <text x={introLimitX} y={phone ? 200 : 174} text-anchor="middle" class="tag">{CAPACITY_CARD_GIB} GiB</text>
        <text x={introBarX} y={phone ? 200 : 174} text-anchor="middle" class="tag">0</text>
        <g opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
          <line data-intro="total" x1={introBarX} y1={phone ? 164 : 134} x2={introEndX} y2={phone ? 164 : 134} stroke="var(--fg)" stroke-width="3" />
          <circle data-intro="endpoint" cx={introEndX} cy={phone ? 164 : 134} r="5" fill="var(--fg)" />
          <text x={introEndX} y={phone ? 152 : 120} text-anchor="end" class="mono strong">{CAPACITY_FAIL_DECLARED_GIB} GiB</text>
          <text x={introEndX} y={phone ? 184 : 194} text-anchor="end" class="tag strong">{CAPACITY_FAIL_OVERFLOW_GIB} GiB {t('over', '超出')}</text>
        </g>
        <text data-intro="verdict" x={phone ? 29 : 34} y={phone ? 216 : 210} class="tag strong">{phase >= 1 ? t(phone ? 'REJECT BEFORE SPAWN' : 'REJECT BEFORE SPAWN · no worker starts', '启动前拒绝') : t('CHECK BEFORE SPAWN', '启动前检查')}</text>
        <text data-intro="now" x={phone ? 285 : 686} y={phone ? 216 : 210} text-anchor="end" class="tag">now: {introNow}</text>
        {:else}
        <rect data-intro="panel" x="15" y="80" width="270" height="74" rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x="29" y="98" class="tag strong">{t('PRE-AGGREGATED UNIT FIXTURE · 2-stage totals', '预汇总单元 fixture · 两个 stage 合计')}</text>
        <text data-intro="declaration" x="29" y="120" class="mono strong">{CAPACITY_FAIL_FRACTION.toFixed(2)} × {CAPACITY_CARD_GIB} + {CAPACITY_RESERVE_GIB} = {CAPACITY_FAIL_DECLARED_GIB} GiB</text>
        <text data-intro="verdict" x="29" y="142" class="tag strong">{CAPACITY_FAIL_DECLARED_GIB} &gt; {CAPACITY_CARD_GIB} · {CAPACITY_FAIL_OVERFLOW_GIB} GiB {t('over', '超出')} · {t('REJECT BEFORE SPAWN', '启动前拒绝')}</text>
        {/if}

        <g data-budget="kv-mechanism" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">
          {#if phone}
            <rect x="15" y="166" width="270" height="180" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="28" y="182" class="rowlabel">{t('ONE K/V COLUMN GROUP · REUSE OLD K/V', '一组 k、v 列 · 复用旧 k、v')}</text>
            <rect data-budget-kv="token" x="28" y="196" width="70" height="26" rx="5" fill="var(--bg)" stroke="var(--fg)" />
            <text x="63" y="214" text-anchor="middle" class="tag strong">TOKEN {BUDGET_KV_NEXT_TOKEN_NUMBER}</text>
            <line data-budget-kv="arrow" x1="102" y1="209" x2="116" y2="209" stroke="var(--fg)" stroke-width="2" marker-end="url(#budget-arrow-neutral)" />
            <rect data-budget-kv="old-pairs" x="122" y="196" width="147" height="26" rx="5" fill="var(--gen)" />
            <text x="195" y="214" text-anchor="middle" class="tag strong" fill="white">1–{BUDGET_KV_SAVED_TOKEN_COUNT} · k,v</text>
            <text data-budget-kv="read" x="28" y="240" class="tag strong">{phase === 2 ? t(`read ${BUDGET_KV_SAVED_TOKEN_COUNT} · no old recompute`, `读 ${BUDGET_KV_SAVED_TOKEN_COUNT} 份 · 旧 k、v 不重算`) : t(`old ${BUDGET_KV_SAVED_TOKEN_COUNT} stay · add one pair`, `保留旧 ${BUDGET_KV_SAVED_TOKEN_COUNT} 份 · 新增一份`)}</text>
            <g opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">
              <rect data-budget-kv="new-pair" x="178" y="250" width="91" height="24" rx="5" fill="var(--gen)" />
              <text x="223" y="267" text-anchor="middle" class="tag strong" fill="white">+ k{BUDGET_KV_NEXT_TOKEN_NUMBER},v{BUDGET_KV_NEXT_TOKEN_NUMBER}</text>
              <text data-budget-kv="count" x="28" y="269" class="mono strong">{BUDGET_KV_SAVED_TOKEN_COUNT}+1={BUDGET_KV_NEXT_TOKEN_NUMBER} {t('pairs', '份')}</text>
            </g>
            <g opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">
              <text data-budget-kv="live-definition" x="28" y="292" class="tag">{t('live context = request still generating', 'live context = 仍在生成的请求')}</text>
              <text data-budget-kv="live-sum" x="28" y="312" class="mono strong">K=Σn×b · A{BUDGET_KV_NEXT_TOKEN_NUMBER}+B{BUDGET_KV_OTHER_CONTEXT_TOKEN_COUNT}={BUDGET_KV_LIVE_TOKEN_COUNT}b</text>
              <text data-budget-kv="byte-definition" x="28" y="332" class="tag">b={t('model bytes/token · not fixed 96 KB', '模型每 token 字节 · 不是固定 96 KB')}</text>
            </g>
          {:else}
            <rect x="20" y="246" width="680" height="140" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="34" y="264" class="rowlabel">{t('WHY KV · ONE K/V COLUMN GROUP · ATTENTION REUSES OLD K/V', '为什么要有 KV · 一组 k、v 列 · attention 复用旧 k、v')}</text>
            <rect data-budget-kv="token" x="34" y="280" width="136" height="30" rx="5" fill="var(--bg)" stroke="var(--fg)" />
            <text x="102" y="300" text-anchor="middle" class="tag strong">TOKEN {BUDGET_KV_NEXT_TOKEN_NUMBER}</text>
            <line data-budget-kv="arrow" x1="178" y1="295" x2="220" y2="295" stroke="var(--fg)" stroke-width="2" marker-end="url(#budget-arrow-neutral)" />
            <rect data-budget-kv="old-pairs" x="230" y="280" width="210" height="30" rx="5" fill="var(--gen)" />
            <text x="335" y="300" text-anchor="middle" class="tag strong" fill="white">tokens 1–{BUDGET_KV_SAVED_TOKEN_COUNT} · k,v</text>
            <g opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">
              <rect data-budget-kv="new-pair" x="470" y="280" width="100" height="30" rx="5" fill="var(--gen)" />
              <text x="520" y="300" text-anchor="middle" class="tag strong" fill="white">+ k{BUDGET_KV_NEXT_TOKEN_NUMBER},v{BUDGET_KV_NEXT_TOKEN_NUMBER}</text>
              <text data-budget-kv="count" x="470" y="330" class="mono strong">{BUDGET_KV_SAVED_TOKEN_COUNT} + 1 = {BUDGET_KV_NEXT_TOKEN_NUMBER} {t('pairs', '份')}</text>
            </g>
            <text data-budget-kv="read" x="34" y="330" class="tag strong">{phase === 2 ? t(`read ${BUDGET_KV_SAVED_TOKEN_COUNT} saved pairs · old k,v are not recomputed`, `读取 ${BUDGET_KV_SAVED_TOKEN_COUNT} 份旧 k、v · 不重算`) : t(`old ${BUDGET_KV_SAVED_TOKEN_COUNT} pairs stay · token ${BUDGET_KV_NEXT_TOKEN_NUMBER} adds one`, `保留旧 ${BUDGET_KV_SAVED_TOKEN_COUNT} 份 · 第 ${BUDGET_KV_NEXT_TOKEN_NUMBER} 个 token 加一份`)}</text>
            <g opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">
              <text data-budget-kv="live-definition" x="34" y="352" class="tag">{t('live context = request still generating', 'live context = 仍在生成的请求')}</text>
              <text data-budget-kv="byte-definition" x="34" y="374" class="tag">b = {t('model bytes/token · not fixed 96 KB', '模型每 token 字节 · 不是固定 96 KB')}</text>
              <text data-budget-kv="live-formula" x="370" y="352" class="mono strong">K = Σ n × b</text>
              <text data-budget-kv="live-sum" x="370" y="374" class="mono strong">A {BUDGET_KV_NEXT_TOKEN_NUMBER}×b + B {BUDGET_KV_OTHER_CONTEXT_TOKEN_COUNT}×b = {BUDGET_KV_LIVE_TOKEN_COUNT}b</text>
            </g>
          {/if}
        </g>

        <g data-budget="split" opacity={phase >= 5 ? 1 : 0} style="transition: opacity 300ms">
          <text x="20" y={budgetY - (phone ? 26 : 34)} class="tag strong">{phone ? t('SEPARATE CARD · 60 GiB weights + 20 KV', '另一个构造卡 · 60 GiB 权重 + 20 GiB KV') : t('SEPARATE CONSTRUCTED CARD · 60 GiB weights + 20 GiB KV', '另一个构造卡 · 60 GiB 权重 + 20 GiB KV')}</text>
          <text x={budgetX} y={budgetY - (phone ? 6 : 8)} class="rowlabel">{phone ? t('TOTAL', '总显存') : t('TOTAL MEMORY', '总显存')} · {BUDGET_CARD_GIB} GiB</text>
          <rect data-budget="card" x={budgetX} y={budgetY} width={budgetWidth} height={budgetBarHeight} rx="8" fill="var(--bg)" />
          <rect data-budget="weights" x={budgetX} y={budgetY} width={phase >= 6 ? budgetWeightWidth : 0} height={budgetBarHeight} fill="var(--accent)" style="transition: width 450ms" />
          <rect data-budget="kv" x={budgetX + budgetWeightWidth} y={budgetY} width={phase >= 7 ? budgetKvWidth : 0} height={budgetBarHeight} fill="var(--gen)" style="transition: width 450ms" />
          <rect data-budget="frame" x={budgetX} y={budgetY} width={budgetWidth} height={budgetBarHeight} rx="8" fill="none" stroke={phase === 5 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 5 ? 2 : 1} style="transition: stroke 250ms" />
          <g opacity={phase >= 6 ? 1 : 0} style="transition: opacity 300ms">
            <text x={budgetX + budgetWeightWidth / 2} y={budgetY + (phone ? 15 : 16)} text-anchor="middle" class="tag strong" fill="white">{t('WEIGHTS', '权重')}</text>
            <text x={budgetX + budgetWeightWidth / 2} y={budgetY + (phone ? 31 : 34)} text-anchor="middle" class="mono strong" fill="white">{BUDGET_WEIGHT_GIB} GiB</text>
          </g>
          <g opacity={phase >= 7 ? 1 : 0} style="transition: opacity 300ms">
            <text x={budgetX + budgetWeightWidth + budgetKvWidth / 2} y={budgetY + (phone ? 15 : 16)} text-anchor="middle" class="tag strong" fill="white">{t('KV BUDGET', 'KV 预算')}</text>
            <text x={budgetX + budgetWeightWidth + budgetKvWidth / 2} y={budgetY + (phone ? 31 : 34)} text-anchor="middle" class="mono strong" fill="white">{BUDGET_KV_GIB} GiB</text>
          </g>
          {#if phase < 8}
            <text data-budget="now" x={W / 2} y={budgetY + (phone ? 54 : 60)} text-anchor="middle" class="tag strong">now: {budgetNow}</text>
          {:else if phone}
            <text x={W / 2} y={budgetY + 54} text-anchor="middle" class="mono strong">{BUDGET_WEIGHT_GIB} ÷ {BUDGET_CARD_GIB} = {BUDGET_WEIGHT_PERCENT}% · {BUDGET_KV_GIB} ÷ {BUDGET_CARD_GIB} = {BUDGET_KV_PERCENT}%</text>
            <text x={W / 2} y={budgetY + 76} text-anchor="middle" class="mono strong">{t('weights', '权重')} + KV = 100% {t('of the card', '整卡')}</text>
            <text x={W / 2} y={budgetY + 98} text-anchor="middle" class="mono strong">{BUDGET_WEIGHT_PERCENT}% + {BUDGET_KV_PERCENT}% = 100%</text>
          {:else}
            <text x={W / 2} y={budgetY + 70} text-anchor="middle" class="mono strong">{t('weights', '权重')}: {BUDGET_WEIGHT_GIB} ÷ {BUDGET_CARD_GIB} = {BUDGET_WEIGHT_PERCENT}%</text>
            <text x={W / 2} y={budgetY + 94} text-anchor="middle" class="mono strong">KV: {BUDGET_KV_GIB} ÷ {BUDGET_CARD_GIB} = {BUDGET_KV_PERCENT}%</text>
            <text x={W / 2} y={budgetY + 118} text-anchor="middle" class="mono strong">{BUDGET_WEIGHT_PERCENT}% + {BUDGET_KV_PERCENT}% = 100% {t('of the card', '整卡')}</text>
          {/if}
        </g>
        {#if !phone}<text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Unit-test rejection above; separate constructed split below · no runtime allocation measured', '上方是单元测试拒绝，下方是另一个构造例 · 未测运行时分配')}</text>{/if}
      {:else if step === 1}
        <text x="20" y={phone ? 16 : 22} class="tag strong">{phone ? t('validate capacity · sum first', '容量校验 · 先汇总') : `validate_gpu_capacity · ${t('sum stage declarations before checking the card', '先汇总 stage 申报，再检查整卡')}`}</text>
        <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
        <text x="20" y={phone ? 36 : 46} class="tag">{phone ? t('f: stage → F: total · C: card bytes', 'f：stage 比例 → F：总比例 · C：卡字节') : t('f = one stage’s purpose fraction · F = same-GPU fraction total · C = card bytes', 'f = 一个 stage 的用途比例 · F = 同卡比例总和 · C = 整卡字节')}</text>
        <text x="20" y={phone ? 56 : 68} class="tag">{phone ? t('R: reserve · K: KV · D: declaration · blue fC · orange R', 'R：reserve · K：KV · D：合并申报 · 蓝 fC · 橙 R') : t('R = reserve total · K = KV total · D = combined declaration · blue = fC · orange = R · dashed = card limit', 'R = reserve 总和 · K = KV 总和 · D = 合并申报量 · 蓝 = fC · 橙 = R · 虚线 = 卡上限')}</text>

        {#if phone}
          <rect data-capacity="sources" x="15" y="66" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text data-capacity="sources-title" x="29" y="82" class="rowlabel">{t('2 UNIT TESTS · same two stages', '两个单元测试 · 同样两个 stage')}</text>
          <text data-capacity="preprocess" x="29" y="98" class="tag">preprocess · f={CAPACITY_PASS_FRACTION.toFixed(2)} {t('or', '或')} {CAPACITY_FAIL_FRACTION.toFixed(2)} · R=0 · K=0</text>
          <text data-capacity="thinker" x="29" y="114" class="tag">thinker · {t('f: none', 'f：无')} · R=20 · K=2 GiB</text>
          <g data-capacity="sums" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
            <text data-capacity="sum" x="29" y="130" class="mono strong">Σ · F=f+0 · R={CAPACITY_RESERVE_GIB} · K={CAPACITY_KV_GIB} GiB</text>
            <text data-capacity="reserve-note" x="29" y="146" class="tag">{t('constructed · K inside this R · non-KV=other bytes', '构造 · 此 R 含 K · 非 KV=其他占用')}</text>
            <text data-capacity="reserve-split" x="29" y="162" class="mono strong">R={CAPACITY_NON_KV_RESERVE_GIB} GiB non-KV+{CAPACITY_KV_GIB} GiB KV={CAPACITY_RESERVE_GIB} GiB</text>
          </g>
          {#each capacityPanels as panel}
            <g data-capacity="case" data-panel={panel.pass ? 'pass' : 'fail'} opacity={phase >= panel.reveal ? 1 : 0} style="transition: opacity 300ms">
              <rect data-capacity="panel" data-panel={panel.pass ? 'pass' : 'fail'} x="15" y={panel.y} width="270" height="50" rx="9" fill="var(--bg)" stroke="var(--line)" />
              <text data-capacity="declared" data-panel={panel.pass ? 'pass' : 'fail'} x="29" y={panel.y + 18} class="mono strong">{fractionPct(panel.fraction)}% · D={panel.fraction.toFixed(2)}×{CAPACITY_CARD_GIB}+{CAPACITY_RESERVE_GIB}={panel.declared} GiB{panel.pass ? '≤' : '>'}{CAPACITY_CARD_GIB} {panel.pass ? '✓' : '×'}</text>
              <rect data-capacity="track" data-panel={panel.pass ? 'pass' : 'fail'} x="31" y={panel.y + 26} width={CAPACITY_FAIL_DECLARED_GIB * capacityScale} height="8" fill="var(--bg)" stroke="var(--faint)" />
              <rect data-capacity="fraction" data-panel={panel.pass ? 'pass' : 'fail'} x="31" y={panel.y + 26} width={phase >= panel.reveal ? panel.fractionGib * capacityScale : 0} height="8" fill="var(--accent)" style="transition: width 450ms" />
              <rect data-capacity="reserve" data-panel={panel.pass ? 'pass' : 'fail'} x={31 + panel.fractionGib * capacityScale} y={panel.y + 26} width={phase >= panel.reveal ? CAPACITY_RESERVE_GIB * capacityScale : 0} height="8" fill="var(--gen)" style="transition: width 450ms" />
              <path data-capacity="limit" data-panel={panel.pass ? 'pass' : 'fail'} d="M{31 + CAPACITY_CARD_GIB * capacityScale} {panel.y + 22} V{panel.y + 38}" stroke="var(--text)" stroke-width="2" stroke-dasharray="4 3" />
              <text data-capacity="verdict" data-panel={panel.pass ? 'pass' : 'fail'} x="29" y={panel.y + 44} class="tag">{panel.fractionGib}+{CAPACITY_RESERVE_GIB}={panel.declared} · {panel.pass ? `${CAPACITY_PASS_HEADROOM_GIB} GiB ${t('headroom', '余量')}` : `${CAPACITY_FAIL_OVERFLOW_GIB} GiB ${t('over', '超出')}`} · K={CAPACITY_KV_GIB}≤{CAPACITY_CARD_GIB} ✓</text>
            </g>
          {/each}
          <g data-capacity="constructed" opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">
            <rect x="15" y="284" width="270" height="88" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="29" y="300" class="rowlabel">{t('FORMULA · not sequential admissions', '公式构造 · 非先后 admission')}</text>
            <text data-capacity="constructed-inputs" x="29" y="316" class="tag">A:50%+20 GiB + B:50%+20 GiB</text>
            <text data-capacity="constructed-sums" x="29" y="332" class="tag strong">F=.5+.5=1(100%) · R=20+20={CAPACITY_CONSTRUCTED_RESERVE_GIB}</text>
            <text data-capacity="constructed-declared" x="29" y="348" class="mono strong">D={CAPACITY_CONSTRUCTED_TOTAL_FRACTION.toFixed(2)}×{CAPACITY_CARD_GIB}+{CAPACITY_CONSTRUCTED_RESERVE_GIB}={CAPACITY_CONSTRUCTED_DECLARED_GIB} GiB</text>
            <text data-capacity="constructed-verdict" x="29" y="364" class="tag strong">{CAPACITY_CONSTRUCTED_DECLARED_GIB} &gt; {CAPACITY_CARD_GIB} → {t('REJECT', '拒绝')} · {CAPACITY_CONSTRUCTED_OVERFLOW_GIB} GiB {t('over', '超出')}</text>
          </g>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Unit tests + constructed arithmetic · no memory measured', '单元测试 + 构造算式 · 未测显存')}</text>
        {:else}
        <rect data-capacity="sources" x={phone ? 15 : 20} y="90" width={phone ? 270 : 680} height={phone ? 176 : 146} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text data-capacity="sources-title" x={phone ? 29 : 34} y="112" class="rowlabel">{phone ? t('2 UNIT TESTS · same two stages', '两个单元测试 · 同样两个 stage') : t('UNIT-TEST DECLARATIONS · two stages on one 80-GiB card', '单元测试申报 · 两个 stage 在同一张 80 GiB 卡上')}</text>
        <text data-capacity="preprocess" x={phone ? 29 : 34} y="138" class="tag">{phone ? `preprocess · f=${CAPACITY_PASS_FRACTION.toFixed(2)} ${t('or', '或')} ${CAPACITY_FAIL_FRACTION.toFixed(2)} · R=0 · K=0` : `preprocess · f = ${CAPACITY_PASS_FRACTION.toFixed(2)} ${t('or', '或')} ${CAPACITY_FAIL_FRACTION.toFixed(2)} · R = 0 GiB · K = 0 GiB`}</text>
        <text data-capacity="thinker" x={phone ? 29 : 34} y="162" class="tag">{phone ? `thinker · ${t('f: none', 'f：无')} · R=20 · K=2 GiB` : `thinker · ${t('no fraction', '无比例')} · R = 20 GiB · K = 2 GiB`}</text>
        <g data-capacity="sums" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
          <text data-capacity="sum" x={phone ? 29 : 34} y="188" class="mono strong">{phone ? `Σ · F=f+0 · R=${CAPACITY_RESERVE_GIB} · K=${CAPACITY_KV_GIB} GiB` : `Σ stage declarations · F = f + 0 · R = 0 + ${CAPACITY_RESERVE_GIB} = ${CAPACITY_RESERVE_GIB} GiB · K = 0 + ${CAPACITY_KV_GIB} = ${CAPACITY_KV_GIB} GiB`}</text>
          {#if phone}
            <text data-capacity="reserve-note" x="29" y="214" class="tag">{t('constructed split · non-KV = other stage bytes', '构造拆分 · 非 KV = 其他 stage 占用')}</text>
            <text data-capacity="reserve-split" x="29" y="238" class="mono strong">R = {CAPACITY_NON_KV_RESERVE_GIB} GiB non-KV + {CAPACITY_KV_GIB} GiB KV = {CAPACITY_RESERVE_GIB} GiB</text>
          {:else}
            <text data-capacity="reserve-split" x="34" y="214" class="mono strong">{t('constructed split · K is inside this R', '构造拆分 · 此 R 含 K')} · R = {CAPACITY_NON_KV_RESERVE_GIB} GiB non-KV + {CAPACITY_KV_GIB} GiB KV = {CAPACITY_RESERVE_GIB} GiB</text>
          {/if}
        </g>

        {#each capacityPanels as panel}
          <g data-capacity="case" data-panel={panel.pass ? 'pass' : 'fail'} opacity={phase >= panel.reveal ? 1 : 0} style="transition: opacity 300ms">
            <rect data-capacity="panel" data-panel={panel.pass ? 'pass' : 'fail'} x={panel.x} y={panel.y} width={phone ? 270 : 325} height="116" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x={panel.x + 14} y={panel.y + 22} class="rowlabel">{fractionPct(panel.fraction)}% + {CAPACITY_RESERVE_GIB} GiB · {panel.pass ? t('PASS', '通过') : t('REJECT', '拒绝')}</text>
            <text data-capacity="declared" data-panel={panel.pass ? 'pass' : 'fail'} x={panel.x + 14} y={panel.y + 44} class="mono strong">D = {panel.fraction.toFixed(2)} × {CAPACITY_CARD_GIB} + {CAPACITY_RESERVE_GIB} = {panel.declared} GiB</text>
            <rect data-capacity="track" data-panel={panel.pass ? 'pass' : 'fail'} x={panel.x + 16} y={panel.y + 56} width={CAPACITY_FAIL_DECLARED_GIB * capacityScale} height="20" fill="var(--bg)" stroke="var(--faint)" />
            <rect data-capacity="fraction" data-panel={panel.pass ? 'pass' : 'fail'} x={panel.x + 16} y={panel.y + 56} width={phase >= panel.reveal ? panel.fractionGib * capacityScale : 0} height="20" fill="var(--accent)" style="transition: width 450ms" />
            <rect data-capacity="reserve" data-panel={panel.pass ? 'pass' : 'fail'} x={panel.x + 16 + panel.fractionGib * capacityScale} y={panel.y + 56} width={phase >= panel.reveal ? CAPACITY_RESERVE_GIB * capacityScale : 0} height="20" fill="var(--gen)" style="transition: width 450ms" />
            <path data-capacity="limit" data-panel={panel.pass ? 'pass' : 'fail'} d="M{panel.x + 16 + CAPACITY_CARD_GIB * capacityScale} {panel.y + 50} V{panel.y + 82}" stroke="var(--text)" stroke-width="2" stroke-dasharray="4 3" />
            <text x={panel.x + 16 + panel.fractionGib * capacityScale / 2} y={panel.y + 71} text-anchor="middle" class="tag strong" fill="white">{panel.fractionGib}</text>
            <text x={panel.x + 16 + (panel.fractionGib + CAPACITY_RESERVE_GIB / 2) * capacityScale} y={panel.y + 71} text-anchor="middle" class="tag strong" fill="white">{CAPACITY_RESERVE_GIB}</text>
            <text data-capacity="verdict" data-panel={panel.pass ? 'pass' : 'fail'} x={panel.x + 14} y={panel.y + 102} class="tag strong">{panel.pass ? (phone ? `${CAPACITY_PASS_HEADROOM_GIB} GiB ${t('headroom', '余量')} · K=${CAPACITY_KV_GIB}≤${CAPACITY_CARD_GIB} ✓` : `${CAPACITY_CARD_GIB} − ${panel.declared} = ${CAPACITY_PASS_HEADROOM_GIB} GiB ${t('headroom', '余量')} · K = ${CAPACITY_KV_GIB} ≤ ${CAPACITY_CARD_GIB} ✓`) : (phone ? `${CAPACITY_FAIL_OVERFLOW_GIB} GiB ${t('over', '超出')} · K=${CAPACITY_KV_GIB}≤${CAPACITY_CARD_GIB} ✓` : `${panel.declared} − ${CAPACITY_CARD_GIB} = ${CAPACITY_FAIL_OVERFLOW_GIB} GiB ${t('over', '超出')} · K = ${CAPACITY_KV_GIB} ≤ ${CAPACITY_CARD_GIB} ✓`)}</text>
          </g>
        {/each}

        <g data-capacity="constructed" opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">
          <rect x={phone ? 15 : 20} y={phone ? 542 : 388} width={phone ? 270 : 680} height={phone ? 126 : 140} rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 29 : 34} y={phone ? 562 : 410} class="rowlabel">{phone ? t('FORMULA CONSTRUCTION · not sequential admissions', '公式构造 · 不是两次先后 admission') : t('FORMULA CONSTRUCTION · two declarations, one combined check', '公式构造 · 两份申报合并成一次检查')}</text>
          <text data-capacity="constructed-inputs" x={phone ? 29 : 34} y={phone ? 584 : 436} class="tag">A: 50% + 20 GiB &nbsp;+&nbsp; B: 50% + 20 GiB</text>
          <text data-capacity="constructed-sums" x={phone ? 29 : 34} y={phone ? 606 : 462} class={phone ? 'tag strong' : 'mono strong'}>{phone ? `F=.5+.5=1(100%) · R=20+20=${CAPACITY_CONSTRUCTED_RESERVE_GIB}` : `F = 0.50 + 0.50 = ${CAPACITY_CONSTRUCTED_TOTAL_FRACTION.toFixed(2)} (100%) · R = 20 + 20 = ${CAPACITY_CONSTRUCTED_RESERVE_GIB} GiB`}</text>
          <text data-capacity="constructed-declared" x={phone ? 29 : 34} y={phone ? 628 : 488} class="mono strong">D = {CAPACITY_CONSTRUCTED_TOTAL_FRACTION.toFixed(2)} × {CAPACITY_CARD_GIB} + {CAPACITY_CONSTRUCTED_RESERVE_GIB} = {CAPACITY_CONSTRUCTED_DECLARED_GIB} GiB</text>
          <text data-capacity="constructed-verdict" x={phone ? 29 : 34} y={phone ? 650 : 514} class="tag strong">{CAPACITY_CONSTRUCTED_DECLARED_GIB} &gt; {CAPACITY_CARD_GIB} → {t('REJECT', '拒绝')} · {CAPACITY_CONSTRUCTED_OVERFLOW_GIB} GiB {t('over', '超出')}</text>
        </g>
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Unit tests + constructed arithmetic · no memory measured', '单元测试 + 构造算式 · 未测显存') : t('Unit-test declarations and bars; reserve decomposition and the 120-GiB case are constructed', '申报和对照条来自单元测试；reserve 拆分与 120 GiB 例子是构造算式')}</text>
        {/if}
      {:else if step === 2}
        <text x="20" y={phone ? 16 : 22} class="tag strong">{phone ? t('one stage · one KV consumer', '一个 stage · 一个 KV 领取者') : `stage_kv_cache_budget · ${t('one factory scope, one consumer', '一次工厂作用域，一个领取者')}`}</text>
        <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
        <text x="20" y={phone ? 34 : 46} class="tag">{t('stage = runtime unit · factory = code that builds it', 'stage = 运行单元 · factory = 构建它的代码')}</text>
        <text x="20" y={phone ? 52 : 68} class="tag">{t('SGLang engine = runs the model and allocates one KV pool', 'SGLang engine = 运行模型并分配一个 KV 池')}</text>
        <text x="20" y={phone ? 70 : 90} class="tag">{phone ? t('2 GiB · KV = saved token keys + values', '2 GiB · KV = 已算 token 的 key + value') : t(`engine.kv_cache_bytes = ${KV_SCOPE_TEACHING_GIB} GiB · KV = saved token keys and values`, `engine.kv_cache_bytes = ${KV_SCOPE_TEACHING_GIB} GiB · KV = 已算 token 的 key 和 value`)}</text>

        <rect data-kv="success-panel" x={phone ? 15 : 20} y={phone ? 80 : 104} width={phone ? 270 : 680} height={phone ? 126 : 134} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 29 : 34} y={phone ? 100 : 126} class="rowlabel">{t('VALID STARTUP · ONE ENGINE', '有效启动 · 一个 ENGINE')}</text>
        {#each kvLifecycle as event, i}
          {@const eventX = phone ? 29 : 34 + i * 131}
          {@const eventY = phone ? 114 + i * 18 : 140}
          <g data-kv="lifecycle" data-event={i} opacity={phase >= event.reveal ? 1 : 0} style="transition: opacity 300ms">
            <rect x={eventX} y={eventY} width={phone ? 242 : 116} height={phone ? 16 : 78} rx="6" fill={i === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={i === 2 ? 'var(--accent)' : 'var(--line)'} />
            {#if phone}
              <text x={eventX + 8} y={eventY + 12} class="tag strong">{event.title} · {event.details.join(' · ')}</text>
            {:else}
              <text x={eventX + 58} y={eventY + 22} text-anchor="middle" class="tag strong">{event.title}</text>
              {#each event.details as detail, j}
                <text x={eventX + 58} y={eventY + 46 + j * 20} text-anchor="middle" class={j === 0 ? 'mono strong' : 'tag strong'}>{detail}</text>
              {/each}
            {/if}
          </g>
          {#if !phone && i > 0}
            <path data-kv="lifecycle-arrow" d="M{eventX - 13} {eventY + 39} H{eventX - 4}" stroke="var(--accent)" stroke-width="2" marker-end="url(#budget-arrow)" opacity={phase >= event.reveal ? 1 : 0} style="transition: opacity 300ms" />
          {/if}
        {/each}

        <g data-kv="zero-case">
          <rect x={phone ? 15 : 20} y={phone ? 216 : 258} width={phone ? 130 : 325} height={phone ? 126 : 168} rx="10" fill="var(--bg)" stroke={phase >= 4 ? 'var(--gen)' : 'var(--line)'} style="transition: stroke 300ms" />
          {#if phone}
            <text x="25" y="234" class="rowlabel">{t('NO ENGINE', '没有 ENGINE')}</text>
            <text data-kv="zero-declaration" x="25" y="254" class="tag">2 GiB · false</text>
            <text data-kv="zero-build" x="25" y="272" class="tag" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">{t('no engine built', '没有构建 engine')}</text>
            <text data-kv="zero-exit" x="25" y="290" class="tag strong" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">{t('exit reads false', '退出读到 false')}</text>
            <text data-kv="zero-error" x="25" y="308" class="tag strong" fill="var(--gen)" opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">{t('× error · no start', '× 报错 · 不启动')}</text>
          {:else}
            <text x="34" y="282" class="rowlabel">{t('ALTERNATIVE · NO ENGINE', '另一种情况 · 没有 ENGINE')}</text>
            <text data-kv="zero-declaration" x="34" y="310" class="tag">{t('read declaration', '读取申报')} · {KV_SCOPE_TEACHING_GIB} GiB · consumed=false</text>
            <text data-kv="zero-build" x="34" y="338" class="tag" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">{t('factory returns without an engine', '工厂结束，没有构建 engine')}</text>
            <text data-kv="zero-exit" x="34" y="366" class="mono strong" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">{t('scope exit reads', '退出作用域时读到')} consumed=false</text>
            <text data-kv="zero-error" x="34" y="402" class="tag strong" fill="var(--gen)" opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">{t('× unconsumed → startup error', '× 没有领取 → 启动报错')}</text>
          {/if}
        </g>

        <g data-kv="second-case">
          <rect x={phone ? 155 : 375} y={phone ? 216 : 258} width={phone ? 130 : 325} height={phone ? 126 : 168} rx="10" fill="var(--bg)" stroke={phase >= 4 ? 'var(--gen)' : 'var(--line)'} style="transition: stroke 300ms" />
          {#if phone}
            <text x="165" y="234" class="rowlabel">{t('SECOND ENGINE', '第二个 ENGINE')}</text>
            <text data-kv="second-declaration" x="165" y="254" class="tag">2 GiB</text>
            <text data-kv="second-first" x="165" y="272" class="tag strong" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">{t('engine 1 · consume ✓', 'engine 1 · 领取 ✓')}</text>
            <text data-kv="second-build" x="165" y="290" class="tag" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">{t('engine 2 built', '构建 engine 2')}</text>
            <text data-kv="second-error" x="165" y="308" class="tag strong" fill="var(--gen)" opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">{t('engine 2 · consume ×', 'engine 2 · 领取 ×')}</text>
            <text data-kv="second-no-pool" x="165" y="326" class="tag strong" opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">{t('no pool · no start', '没有池 · 不启动')}</text>
          {:else}
            <text x="389" y="282" class="rowlabel">{t('ALTERNATIVE · SECOND ENGINE', '另一种情况 · 第二个 ENGINE')}</text>
            <text data-kv="second-declaration" x="389" y="310" class="tag">{t('read declaration', '读取申报')} · {KV_SCOPE_TEACHING_GIB} GiB</text>
            <text data-kv="second-first" x="389" y="338" class="mono strong" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">engine 1 · consume() · consumed=true</text>
            <text data-kv="second-build" x="389" y="366" class="tag" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">{t('factory constructs engine 2', '工厂构建第二个 engine')}</text>
            <text data-kv="second-error" x="389" y="394" class="tag strong" fill="var(--gen)" opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">{t('engine 2 · consume() again → error now', '第二个 engine · 再调 consume() → 立即报错')}</text>
            <text data-kv="second-no-pool" x="389" y="416" class="tag strong" opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">{t('no second KV pool · no start', '没有第二个 KV 池 · 不启动')}</text>
          {/if}
        </g>

        {#if !phone}<text data-kv="now" x={W / 2} y="456" text-anchor="middle" class="tag strong">now: {kvNow}</text>{/if}
        <text data-kv="total" x={W / 2} y={phone ? 366 : 486} text-anchor="middle" class="mono strong" opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">{KV_SCOPE_TEACHING_GIB} GiB × {KV_SCOPE_REQUIRED_ENGINE_COUNT} = {KV_SCOPE_TEACHING_GIB} GiB · {t('not', '不是')} {KV_SCOPE_TEACHING_GIB} × {KV_SCOPE_EXCESS_ENGINE_COUNT}</text>
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Teaching declaration · next: share weights, not KV', '教学申报 · 下一步：共享权重，不共享 KV') : t('Two GiB is a teaching declaration · next: replicas share weights, not this KV pool', '2 GiB 是教学申报 · 下一步：副本共享权重，但不共享这个 KV 池')}</text>
      {:else if step === 3}
        <text x="20" y="22" class="tag strong">{phone ? `MOSS TTS · GPU 0 · ${WEIGHT_SHARE_REPLICA_COUNT} ${t('replicas', '个副本')}` : `MOSS TTS · GPU 0 · replica 0 = ${t('leader', 'leader')} · replica 1 = ${t('follower', 'follower')}`}</text>
        <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
        <text x="20" y="46" class="tag">{t('W = shared saved weights · P = parameter · B = buffer', 'W = 共享的已存权重 · P = 参数 · B = 缓冲区')}</text>
        <g opacity={phase >= (phone ? 1 : 0) ? 1 : 0} style="transition: opacity 300ms">
          <rect x="20" y="58" width="10" height="10" rx="2" fill="var(--accent)" />
          <text data-weight="weight-legend" x="36" y="68" class="tag">{phase >= 2 ? (phone ? t('W + per-tensor CUDA IPC', 'W + 逐 tensor CUDA IPC') : t('weights + per-tensor CUDA IPC handles', '权重 + 逐 tensor CUDA IPC handle')) : t('weights', '权重')}</text>
        </g>
        <g opacity={phase >= (phone ? 4 : 0) ? 1 : 0} style="transition: opacity 300ms">
          <rect x={phone ? 190 : 290} y="58" width="10" height="10" rx="2" fill="var(--gen)" />
          <text data-weight="kv-legend" x={phone ? 206 : 306} y="68" class="tag">{t('private KV', '私有 KV')}</text>
        </g>
        {#if !phone && phase < 3}
          <rect x="405" y="58" width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--faint)" stroke-dasharray="2 2" />
          <text x="421" y="68" class="tag">{t('dashed: no shared W yet', '虚线：还没有共享 W')}</text>
        {/if}
        {#each weightPanels as panel}
          <rect data-weight="panel" data-mode={panel.shared ? 'on' : 'off'} x={panel.x} y={panel.y} width={phone ? 270 : 325} height={phone ? (panel.shared ? 156 : 54) : 292} rx="12" fill="var(--bg)" stroke={panel.shared ? 'var(--accent)' : 'var(--line)'} stroke-width={panel.shared ? 2 : 1} />
          <text x={panel.x + 14} y={panel.y + (phone ? (panel.shared ? 18 : 16) : 26)} class={panel.shared && phone && phase >= 5 ? 'tag strong' : 'rowlabel'}>{#if panel.shared && phone && phase >= 5}weight_share=on · {WEIGHT_SHARE_INDEPENDENT_CHECKPOINT_COPY_COUNT}→{WEIGHT_SHARE_CHECKPOINT_COPY_COUNT} W · {WEIGHT_SHARE_REPLICA_COUNT}×{WEIGHT_SHARE_TOKEN_CAP_PER_REPLICA}={WEIGHT_SHARE_COMBINED_TOKEN_CAP} token{:else}weight_share = {panel.shared ? 'on' : 'off'}{panel.shared && phone ? ` · ${t('leader → follower', 'leader → follower')}` : ''}{/if}</text>
          <text data-weight="requests" data-mode={panel.shared ? 'on' : 'off'} x={panel.x + 14} y={panel.y + (phone ? (panel.shared ? 34 : 30) : 50)} class="tag">{phone ? t('req A → r0 · req B → r1', '请求 A → r0 · 请求 B → r1') : t('request A → replica 0 · request B → replica 1', '请求 A → replica 0 · 请求 B → replica 1')}</text>
          {#if phone && !panel.shared}
            <text data-weight="off-total" x={panel.x + 135} y={panel.y + 48} text-anchor="middle" class="mono strong">{WEIGHT_SHARE_INDEPENDENT_CHECKPOINT_COPY_COUNT} W + {WEIGHT_SHARE_PRIVATE_KV_POOL_COUNT} KV</text>
          {:else}
            {#each weightTensors as name, i}
              {@const rowY = panel.y + (phone ? 46 : 66) + i * (phone ? 18 : 34)}
              {@const leaderX = panel.x + (phone ? 14 : 16)}
              {@const followerX = panel.x + (phone ? 156 : 173)}
              {#if panel.shared}
                <g data-weight="leader-tensor" data-index={i}>
                  <rect x={leaderX} y={rowY} width={phone ? 100 : 135} height={phone ? 14 : 26} rx="5" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={phase >= 1 ? 'none' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
                  <text x={leaderX + (phone ? 50 : 67.5)} y={rowY + (phone ? 11 : 18)} text-anchor="middle" class="tag strong">{name} · {phase >= 1 ? t('leader GPU', 'leader GPU') : 'leader'}</text>
                </g>
                <path data-weight="handle" data-index={i} d="M{leaderX + (phone ? 103 : 138)} {rowY + (phone ? 7 : 13)} H{followerX - 4}" stroke="var(--accent)" stroke-width="2" marker-end="url(#budget-arrow)" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms" />
                <g data-weight="follower-tensor" data-index={i}>
                  <rect x={followerX} y={rowY} width={phone ? 100 : 135} height={phone ? 14 : 26} rx="5" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={phase >= 3 ? 'none' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
                  <text x={followerX + (phone ? 50 : 67.5)} y={rowY + (phone ? 11 : 18)} text-anchor="middle" class="tag strong">{name} · {phase >= 3 ? 'alias' : 'follower'}</text>
                </g>
              {:else}
                <rect x={leaderX} y={rowY} width="135" height="26" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
                <rect x={followerX} y={rowY} width="135" height="26" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
                <text x={leaderX + 67.5} y={rowY + 18} text-anchor="middle" class="tag strong">{name} · r0</text>
                <text x={followerX + 67.5} y={rowY + 18} text-anchor="middle" class="tag strong">{name} · r1</text>
              {/if}
            {/each}
            {#if panel.shared}
              <text data-weight="handle-note" x={panel.x + (phone ? 135 : 162)} y={panel.y + (phone ? 110 : 184)} text-anchor="middle" class="tag strong" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">{phone && phase >= 5 ? t('logical main-model K/V · page + local KV excluded', '仅主模型逻辑 K/V · 不含分页和局部 KV') : phase >= 3 ? t('alias = same W · arrows = handle symbols', 'alias = 同一个 W · 箭头是 handle 符号') : t('3 arrows = per-tensor CUDA IPC handles', '3 个箭头 = 逐 tensor CUDA IPC handle')}</text>
            {/if}
            {#each [0, 1] as replica}
              {@const kvX = panel.x + (replica === 0 ? (phone ? 14 : 16) : (phone ? 156 : 173))}
              <g data-weight="kv" data-replica={replica} opacity={panel.shared ? (phase >= 4 ? 1 : 0) : 1} style="transition: opacity 300ms">
                <rect x={kvX} y={panel.y + (phone ? 120 : 200)} width={phone ? 100 : 135} height={phone ? 22 : 42} rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
                <text x={kvX + (phone ? 50 : 67.5)} y={panel.y + (phone ? 137 : 227)} text-anchor="middle" class="tag strong">KV {replica} · {WEIGHT_SHARE_TOKEN_CAP_PER_REPLICA}</text>
              </g>
            {/each}
            <text data-weight={panel.shared ? 'shared-total' : 'off-total'} x={panel.x + (phone ? 135 : 162)} y={panel.y + (phone ? 150 : 270)} text-anchor="middle" class={phone ? 'tag strong' : 'mono strong'} opacity={panel.shared ? (phase >= 5 ? 1 : 0) : 1} style="transition: opacity 300ms">{#if panel.shared && phone}<tspan data-weight="kv-layout-start">{t('main model', '主模型')}: {MOSS_BACKBONE_LAYER_COUNT} {t('layers', '层')} × {MOSS_BACKBONE_KV_HEAD_COUNT} KV heads × {MOSS_BACKBONE_HEAD_DIM} {t('values/head', '个值/head')}</tspan>{:else}{panel.shared ? WEIGHT_SHARE_CHECKPOINT_COPY_COUNT : WEIGHT_SHARE_INDEPENDENT_CHECKPOINT_COPY_COUNT} W + {WEIGHT_SHARE_PRIVATE_KV_POOL_COUNT} KV{/if}</text>
          {/if}
        {/each}
        {#if phone}
          <g data-weight="equations" opacity={phase >= 5 ? 1 : 0} style="transition: opacity 300ms">
            <text data-weight="kv-layout" x={W / 2} y="316" text-anchor="middle" class="tag strong">× {MOSS_KV_KEY_VALUE_COUNT} (K,V) × {MOSS_KV_BYTES_PER_ELEMENT} B/{t('value', '个值')} (BF16) = {MOSS_KV_KIB_PER_TOKEN} KiB/token</text>
            <text x={W / 2} y="336" text-anchor="middle" class="tag strong"><tspan data-weight="kv-pool-bytes">{WEIGHT_SHARE_TOKEN_CAP_PER_REPLICA}×{MOSS_KV_KIB_PER_TOKEN} KiB={WEIGHT_SHARE_LOGICAL_KV_GIB_PER_POOL.toFixed(2)} GiB/{t('pool', '池')}</tspan><tspan data-weight="kv-combined-bytes"> · {WEIGHT_SHARE_REPLICA_COUNT} {t('pools', '池')}={WEIGHT_SHARE_LOGICAL_KV_GIB_COMBINED.toFixed(2)} GiB</tspan></text>
          </g>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('cannot combine', '不能同时设置')} max_total_tokens + kv_cache_bytes</text>
        {:else}
          {#if phase < 5}
            <text data-weight="now" x={W / 2} y="406" text-anchor="middle" class="tag strong">now: {weightNow}</text>
          {/if}
          <g data-weight="equations" opacity={phase >= 5 ? 1 : 0} style="transition: opacity 300ms">
            <text data-weight="kv-layout" x={W / 2} y="406" text-anchor="middle" class="tag strong">{t('main model', '主模型')}: {MOSS_BACKBONE_LAYER_COUNT} {t('layers', '层')} × {MOSS_BACKBONE_KV_HEAD_COUNT} KV heads × {MOSS_BACKBONE_HEAD_DIM} {t('values/head', '个值/head')} × {MOSS_KV_KEY_VALUE_COUNT} (K,V) × {MOSS_KV_BYTES_PER_ELEMENT} B/{t('value', '个值')} (BF16) = {MOSS_KV_KIB_PER_TOKEN} KiB/token</text>
            <text x={W / 2} y="434" text-anchor="middle" class="mono strong">{WEIGHT_SHARE_INDEPENDENT_CHECKPOINT_COPY_COUNT} W → {WEIGHT_SHARE_CHECKPOINT_COPY_COUNT} W · {t('one fewer copy', '少一份权重')} = {WEIGHT_SHARE_SAVED_CHECKPOINT_COPY_COUNT}</text>
            <text x={W / 2} y="462" text-anchor="middle" class="mono strong">{WEIGHT_SHARE_REPLICA_COUNT} × {WEIGHT_SHARE_TOKEN_CAP_PER_REPLICA} = {WEIGHT_SHARE_COMBINED_TOKEN_CAP} {t('token capacity across two private pools', '两个私有池的合计上限')}</text>
            <text data-weight="kv-pool-bytes" x={W / 2} y="486" text-anchor="middle" class="mono strong">{WEIGHT_SHARE_TOKEN_CAP_PER_REPLICA} × {MOSS_KV_KIB_PER_TOKEN} KiB = {WEIGHT_SHARE_LOGICAL_KV_GIB_PER_POOL.toFixed(2)} GiB {t('logical main-model K/V per pool', '每池主模型逻辑 K/V')}</text>
            <text data-weight="kv-combined-bytes" x={W / 2} y="510" text-anchor="middle" class="mono strong">{WEIGHT_SHARE_REPLICA_COUNT} {t('pools', '池')} × {WEIGHT_SHARE_TOKEN_CAP_PER_REPLICA} × {MOSS_KV_KIB_PER_TOKEN} KiB = {WEIGHT_SHARE_LOGICAL_KV_GIB_COMBINED.toFixed(2)} GiB</text>
          </g>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Logical main-model K/V only; page + local KV excluded · W symbolic · cannot combine max_total_tokens + kv_cache_bytes', '仅主模型逻辑 K/V，不含分页与局部 KV · W 是符号 · max_total_tokens 与 kv_cache_bytes 不能同时设置')}</text>
        {/if}
      {:else if step === 4}
        <text x="20" y="22" class="tag strong">MPS · {phone ? t('one mechanism', '一个机制') : t('ONE MECHANISM · WHO RUNS TOGETHER', '一个机制 · 谁能同时运行')}</text>
        <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
        <text x="20" y="46" class="tag">MPS = {phone ? t('shared GPU execution', '多进程共享 GPU 执行') : t('a service that lets processes’ GPU kernels overlap', '让不同进程的 GPU kernel 可以重叠的服务')}</text>
        <rect x="20" y="58" width="10" height="10" rx="2" fill="var(--accent)" />
        <text x="36" y="68" class="tag">MPS</text>
        <rect x={phone ? 80 : 100} y="58" width="10" height="10" rx="2" fill="var(--gen)" />
        <text x={phone ? 96 : 116} y="68" class="tag">{t('excluded', '被排除')}</text>
        <rect x={phone ? 180 : 205} y="58" width="10" height="10" rx="2" fill="var(--panel)" stroke="var(--faint)" />
        <text x={phone ? 196 : 221} y="68" class="tag">{t('ordinary', '普通执行')}</text>

        <rect data-mps="timeline" x={phone ? 15 : 20} y="86" width={phone ? 270 : 330} height={phone ? 194 : 272} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 25 : 32} y={phone ? 100 : 104} class="rowlabel">{t('SAME TWO PROCESSES', '同一对进程')} · kernel = {t('one GPU job', '一次 GPU 工作')}</text>
        {#each mpsTimelinePanels as panel}
          <rect data-mps-panel={panel.id} x={panel.x} y={panel.y} width={panel.width} height={panel.height} rx="8" fill={panel.id === 'mps' && phase >= 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={panel.id === 'mps' && phase >= 1 ? 'var(--accent)' : 'var(--faint)'} style="transition: fill 300ms, stroke 300ms" />
          <text x={panel.x + 10} y={panel.y + 16} class="tag strong">{panel.title}</text>
          <text x={panel.x + 10} y={panel.y + 33} class="tag">{panel.subtitle}</text>
          {#each mpsProcessIndices as p}
            <text x={phone ? 33 : 40} y={panel.rows[p] + panel.blockHeight - 3} class="tag strong">proc{p}</text>
            {#each mpsKernelIndices as k}
              {@const slot = panel.slots[p][k]}
              <rect data-mps-kernel={panel.id} data-process={p} data-kernel={k} x={mpsKernelX(slot)} y={panel.rows[p]} width={mpsKernelWidth} height={panel.blockHeight} rx="3" fill="var(--bg)" stroke={panel.id === 'mps' ? 'var(--accent)' : 'var(--faint)'} opacity={panel.id === 'mps' && phase < 1 ? 0 : 1} style="transition: opacity 300ms" />
              <text x={mpsKernelX(slot) + mpsKernelWidth / 2} y={panel.rows[p] + panel.blockHeight - 3} text-anchor="middle" class="tag" opacity={panel.id === 'mps' && phase < 1 ? 0 : 1} style="transition: opacity 300ms">k{k}</text>
            {/each}
          {/each}
        {/each}
        <text data-mps="timeline-boundary" x={phone ? 150 : 185} y={phone ? 274 : 350} text-anchor="middle" class="tag">{t('order only · no speed test', '只示顺序 · 不测速度')}</text>

        <g data-mps="setup" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">
        <rect data-mps="candidates" x={phone ? 15 : 365} y={phone ? 288 : 86} width={phone ? 270 : 335} height="100" rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 25 : 377} y={phone ? 304 : 104} class="rowlabel">mps=auto · {t('candidate rules', '候选规则')}</text>
        <text x={phone ? 25 : 377} y={phone ? 323 : 123} class="tag">proc0 + proc1 · {t('worker-local', 'worker 本地')} cuda:0 · non-TP</text>
        <text data-mps="single" x={phone ? 25 : 377} y={phone ? 342 : 142} class="tag" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">{MPS_AUTO_MIN_CLIENT_COUNT - 1} {t('eligible process → no MPS', '个合格进程 → 不启用 MPS')}</text>
        <text data-mps="tp-excluded" x={phone ? 25 : 377} y={phone ? 361 : 161} class="tag" style="fill:var(--gen);transition:opacity 300ms" opacity={phase >= 3 ? 1 : 0}>TP = {t('tensor parallel', '张量并行')} · {t('candidate excluded', '候选排除')}</text>
        <text data-mps="excluded" x={phone ? 25 : 377} y={phone ? 380 : 180} class="tag" style="fill:var(--gen);transition:opacity 300ms" opacity={phase >= 3 ? 1 : 0}>{t('multi-GPU → reject before lease', '跨多卡 → 租约前拒绝')}</text>

        <rect data-mps="lease-panel" x={phone ? 15 : 365} y={phone ? 398 : 196} width={phone ? 270 : 335} height={phone ? 60 : 70} rx="10" fill={phase >= 5 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 5 ? 'var(--accent)' : 'var(--line)'} style="transition: fill 300ms, stroke 300ms" />
        <text data-mps="uuid" x={phone ? 25 : 377} y={phone ? 414 : 214} class="tag strong">{phase >= 4 ? `GPU-A · ${t('same physical GPU', '同一物理 GPU')}` : t('physical GPU ?', '物理 GPU？')}</text>
        <text data-mps="auto-rule" x={phone ? 25 : 377} y={phone ? 435 : 236} class="mono strong" opacity={phase >= 5 ? 1 : 0} style="transition: opacity 300ms">{MPS_TEACHING_CLIENT_COUNT} ≥ {MPS_AUTO_MIN_CLIENT_COUNT} → {MPS_LEASE_COUNT_PER_GPU} {t('pipeline lease', '份 pipeline 租约')}</text>
        <text data-mps="verified" x={phone ? 25 : 377} y={phone ? 456 : 258} class="tag strong" opacity={phase >= 6 ? 1 : 0} style="transition: opacity 300ms">{phase >= 7 ? 't0→proc0 ✓ · t1→proc1 ✓' : `t0 + t1 · ${t('joined', '已加入')}`}</text>

        <rect data-mps="identity-table" x={phone ? 15 : 365} y={phone ? 466 : 276} width={phone ? 270 : 335} height={phone ? 88 : 92} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <path d="M{phone ? 110 : 480} {phone ? 466 : 276} V{phone ? 540 : 352} M{phone ? 200 : 590} {phone ? 466 : 276} V{phone ? 540 : 352} M{phone ? 15 : 365} {phone ? 490 : 302} H{phone ? 285 : 700} M{phone ? 110 : 480} {phone ? 540 : 352} H{phone ? 285 : 700}" stroke="var(--line)" />
        <text x={phone ? 25 : 377} y={phone ? 482 : 294} class="tag strong">{t('FIXED TABLE', '固定表')}</text>
        <text x={phone ? 120 : 492} y={phone ? 482 : 294} class="tag strong">process 0</text>
        <text x={phone ? 210 : 602} y={phone ? 482 : 294} class="tag strong">process 1</text>
        {#each mpsIdentityRows as row, i}
          <text x={phone ? 25 : 377} y={(phone ? 500 : 312) + i * 17} class="tag">{row.label}</text>
          {#if i === 3}
            <text data-mps-identity={i} data-process="shared" x={phone ? 198 : 590} y={(phone ? 500 : 312) + i * 17} text-anchor="middle" class="tag" opacity={phase >= row.reveal ? 1 : 0} style="transition: opacity 300ms">{row.values[0]}</text>
          {:else}
            {#each row.values as value, p}
              <text data-mps-identity={i} data-process={p} x={p === 0 ? (phone ? 120 : 492) : (phone ? 210 : 602)} y={(phone ? 500 : 312) + i * 17} class="tag" opacity={phase >= row.reveal ? 1 : 0} style="transition: opacity 300ms">{value}</text>
            {/each}
          {/if}
        {/each}
        </g>

        <text data-mps="now" x={W / 2} y={phone ? 580 : 390} text-anchor="middle" class="tag strong">now: {mpsNow}</text>
        {#if phone}
          <text x={W / 2} y="600" text-anchor="middle" class="tag strong">pipeline = {t('this process group', '这组进程')}</text>
          <text x={W / 2} y="625" text-anchor="middle" class="tag strong">{t('lease = its MPS key · not GPU ownership', '租约 = 它的 MPS 钥匙 · 不是整卡所有权')}</text>
        {:else}
          <text x={W / 2} y="420" text-anchor="middle" class="tag strong">{t('pipeline = this process group · lease = its MPS key, not GPU-wide ownership or extra memory.', 'pipeline = 这组进程 · 租约 = 它的 MPS 钥匙，不表示独占 GPU，也不是额外显存。')}</text>
        {/if}
        <g data-mps="memory">
          {#if phone}
            <text x={W / 2} y="650" text-anchor="middle" class="tag">proc0 KV · {t('before lease', '租约前')}: {KV_SCOPE_TEACHING_GIB} GiB</text>
            <text x={W / 2} y="675" text-anchor="middle" class="tag">{t('after verification', '验证后')}: {KV_SCOPE_TEACHING_GIB} GiB · {t('unchanged', '不变')}</text>
          {:else}
            <text x={W / 2} y="448" text-anchor="middle" class="tag">proc0 KV: {KV_SCOPE_TEACHING_GIB} GiB {t('before lease →', '租约前 →')} {KV_SCOPE_TEACHING_GIB} GiB {t('after verification', '验证后')}</text>
          {/if}
        </g>
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Next: keep one AuK component resident', '下一步：只让一件 AuK 组件常驻') : t('Next: instead of more replicas, keep only one AuK component resident', '下一步：不增加副本，改为只让一件 AuK 组件常驻')}</text>
      {:else if step === 5}
        <text x="20" y="22" class="tag strong">AuK serial offload · {phone ? t('weights out, then back', '权重移出再恢复') : t('weights leave GPU, then return', '权重移出 GPU，之后再恢复')}</text>
        <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
        <text x="20" y="46" class="tag">text → conditioning → DiT → VAE → audio</text>
        <rect x="20" y="58" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="36" y="68" class="tag">{t(phone ? 'resident' : 'resident on GPU', '常驻')}</text>
        <rect x={phone ? 100 : 160} y="58" width="10" height="10" rx="2" fill="var(--panel)" stroke="var(--faint)" />
        <text x={phone ? 116 : 176} y="68" class="tag">{t(phone ? 'sleeping' : 'sleeping · copy outside GPU', '休眠')}</text>
        {#if phase < 7}
          <rect x={phone ? 194 : 340} y="58" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={phone ? 210 : 356} y="68" class="tag">{t(phone ? 'waiting' : 'waiting request', '等待')}</text>
        {/if}
        {#if phase < 7}
        <rect x={phone ? 15 : 20} y="84" width={phone ? 270 : 680} height={phone ? 120 : 74} rx="10" fill="var(--bg)" stroke="var(--line)" />
        <rect data-auk="request-a" x={phone ? 29 : 34} y={phone ? 96 : 98} width={phone ? 110 : 100} height={phone ? 40 : 44} rx="7" fill="var(--bg)" stroke={aukOwner === 'A' ? 'var(--text)' : 'var(--faint)'} stroke-width={aukOwner === 'A' ? 2 : 1} />
        <text x="84" y={phone ? 121 : 126} text-anchor="middle" class="tag strong">A · {aukAState}</text>
        <rect data-auk="request-b" x={phone ? 161 : 146} y={phone ? 96 : 98} width={phone ? 110 : 100} height={phone ? 40 : 44} rx="7" fill={aukBRunning ? 'var(--bg)' : 'var(--gen-soft)'} stroke={aukBRunning ? 'var(--text)' : 'var(--gen)'} />
        <text x={phone ? 216 : 196} y={phone ? 121 : 126} text-anchor="middle" class="tag strong">B · {aukBState}</text>
        <rect data-auk="coordinator" x={phone ? 29 : 280} y={phone ? 146 : 96} width={phone ? 242 : 406} height={phone ? 46 : 50} rx="7" fill="var(--bg)" stroke="var(--faint)" stroke-dasharray={aukOwner === 'none' ? '4 3' : 'none'} />
        <text data-auk="owner" x={phone ? 150 : 483} y={phone ? 164 : 116} text-anchor="middle" class="tag strong">{t('ownership · coordinator', '所有权 · coordinator')} · owner = {aukOwner}</text>
        <text x={phone ? 150 : 483} y={phone ? 183 : 136} text-anchor="middle" class="tag">{phone ? t('path only, not GPU · B waits for A’s slot', '只管路线，不管整卡 · B 等 A 的常驻槽') : t('scope = this AuK path, not the GPU · B waits for A’s resident slot', '范围 = 这条 AuK 路线，不是整卡 · B 等 A 的常驻槽')}</text>
        <rect x={phone ? 15 : 20} y={phone ? 218 : 174} width={phone ? 270 : 680} height={phone ? 252 : 198} rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text data-auk="execution" x={phone ? 29 : 34} y={phone ? 242 : 198} class="rowlabel">GPU execution · {aukExecution}</text>
        {#each AUK_OFFLOAD_COMPONENTS as component, i}
          <rect data-auk="component" data-component={component} x={phone ? 29 : 34} y={phone ? 254 + i * 61 : 210 + i * 50} width={phone ? 242 : 652} height={phone ? 50 : 38} rx="6" fill={component === aukResident ? 'var(--accent-soft)' : 'var(--panel)'} stroke={component === aukResident ? 'var(--accent)' : 'var(--faint)'} style="transition: fill 300ms, stroke 300ms" />
          <text x={phone ? 41 : 48} y={phone ? 275 + i * 61 : 234 + i * 50} class="tag strong">{component} · {aukRole(component)} · C={AUK_OFFLOAD_COMPONENT_GIB[component]} GiB</text>
          <text data-auk="residency" data-component={component} x={phone ? 41 : 672} y={phone ? 295 + i * 61 : 234 + i * 50} text-anchor={phone ? 'start' : 'end'} class="tag">{component === aukResident ? t('resident on GPU', '常驻 GPU') : t('sleeping · copy outside GPU', '休眠 · 副本在 GPU 外')}</text>
        {/each}
        {#if phone}<text data-auk="now" x={W / 2} y="500" text-anchor="middle" class="tag strong">now: {aukNow}</text>{/if}
        <text data-auk="operation" x={W / 2} y={phone ? 530 : 366} text-anchor="middle" class="mono strong">{aukOperation}</text>
        {:else}
        {#each aukRuns as run}
          <g data-auk-run={run.id}>
            <rect x={run.x} y={run.y} width={run.width} height={run.height} rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x={run.x + 14} y={run.y + 24} class="rowlabel">{run.title}</text>
            <rect x={run.x + 12} y={run.y + 38} width={run.width - 24} height="28" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text data-auk-run-start={run.id} x={run.x + 20} y={run.y + 57} class="tag strong">{t('same start: VAE resident · result ready', '同一初态：VAE 常驻 · 结果已生成')}</text>
            {#each run.events as event, i}
              <text data-auk-run-event={i} data-run={run.id} x={run.x + 14} y={run.y + (phone ? 72 : 86) + i * (phone ? 22 : 32)} class={event.mono ? 'mono strong' : 'tag strong'} opacity={phase >= event.reveal ? 1 : 0} style="transition: opacity 300ms">{event.text}</text>
            {/each}
          </g>
        {/each}
        {/if}
        <text data-auk="counts" x={W / 2} y={phone ? 560 : 382} text-anchor="middle" class="mono strong">{phone ? `${AUK_OFFLOAD_COMPONENT_COUNT} components · ${aukResidentCount} resident · ${aukSleepingCount} sleeping` : t(`${AUK_OFFLOAD_RESIDENT_COUNT} resident slot = GPU room for ${AUK_OFFLOAD_RESIDENT_COUNT} component · ${AUK_OFFLOAD_COMPONENT_COUNT} components · ${aukResidentCount} resident · ${aukSleepingCount} sleeping`, `${AUK_OFFLOAD_RESIDENT_COUNT} 个常驻槽 = GPU 上放 ${AUK_OFFLOAD_RESIDENT_COUNT} 件组件的空间 · ${AUK_OFFLOAD_COMPONENT_COUNT} 件组件 · ${aukResidentCount} 件常驻 · ${aukSleepingCount} 件休眠`)}</text>
        <text x={W / 2} y={phone ? 590 : 400} text-anchor="middle" class="tag">declare: max_batch_size = {AUK_OFFLOAD_MAX_BATCH_SIZE} · process_replicas = {AUK_OFFLOAD_PROCESS_REPLICA_COUNT} · tp_size = 1</text>
        <rect data-auk="memory-panel" x={phone ? 15 : 20} y={phone ? 604 : 408} width={phone ? 270 : 680} height={phone ? 170 : 88} rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text data-auk="memory-title" x={phone ? 29 : 34} y={phone ? 624 : 422} class="rowlabel">{phone ? t(`CONSTRUCTED · GiB · one 0–${AUK_OFFLOAD_PARALLEL_COMPONENT_GIB} scale`, `构造显存例 · 组件 GiB 共用 0–${AUK_OFFLOAD_PARALLEL_COMPONENT_GIB} 刻度`) : t(`CONSTRUCTED MEMORY EXAMPLE · component GiB on one 0–${AUK_OFFLOAD_PARALLEL_COMPONENT_GIB} scale`, `构造显存例 · 组件 GiB 共用 0–${AUK_OFFLOAD_PARALLEL_COMPONENT_GIB} 刻度`)}</text>
        <text data-auk="parallel-formula" x={W / 2} y={phone ? 648 : 442} text-anchor="middle" class="mono strong">{phone ? `parallel = ${AUK_OFFLOAD_COMPONENT_GIB.conditioning}+${AUK_OFFLOAD_COMPONENT_GIB.DiT}+${AUK_OFFLOAD_COMPONENT_GIB.VAE}+fixed = ${AUK_OFFLOAD_PARALLEL_COMPONENT_GIB}+fixed GiB` : `parallel peak = ΣC + fixed = ${AUK_OFFLOAD_COMPONENT_GIB.conditioning}+${AUK_OFFLOAD_COMPONENT_GIB.DiT}+${AUK_OFFLOAD_COMPONENT_GIB.VAE}+fixed = ${AUK_OFFLOAD_PARALLEL_COMPONENT_GIB}+fixed GiB`}</text>
        <rect data-auk="parallel-track" x={aukMemoryX} y={phone ? 656 : 448} width={aukMemoryWidth} height="14" rx="3" fill="var(--bg)" stroke="var(--faint)" />
        {#each aukParallelSegments as segment}
          <rect data-auk="parallel-component" data-component={segment.component} x={aukMemoryX + aukMemoryWidthFor(segment.offset)} y={phone ? 656 : 448} width={aukMemoryWidthFor(segment.gib)} height="14" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={aukMemoryX + aukMemoryWidthFor(segment.offset) + aukMemoryWidthFor(segment.gib) / 2} y={phone ? 667 : 459} text-anchor="middle" class="tag strong">{segment.gib}</text>
        {/each}
        <text data-auk="serial-formula" x={W / 2} y={phone ? 692 : 472} text-anchor="middle" class="mono strong">{phone ? `serial = max(C)+fixed = ${AUK_OFFLOAD_SERIAL_COMPONENT_GIB}+fixed GiB` : `serial peak = max(C) + fixed = max(${AUK_OFFLOAD_COMPONENT_GIB.conditioning},${AUK_OFFLOAD_COMPONENT_GIB.DiT},${AUK_OFFLOAD_COMPONENT_GIB.VAE}) + fixed = ${AUK_OFFLOAD_SERIAL_COMPONENT_GIB}+fixed GiB`}</text>
        <rect data-auk="serial-track" x={aukMemoryX} y={phone ? 700 : 478} width={aukMemoryWidth} height="14" rx="3" fill="var(--bg)" stroke="var(--faint)" />
        <rect data-auk="serial-resident" x={aukMemoryX} y={phone ? 700 : 478} width={aukMemoryWidthFor(AUK_OFFLOAD_SERIAL_COMPONENT_GIB)} height="14" fill="var(--accent-soft)" stroke="var(--accent)" />
        <rect data-auk="serial-sleeping" x={aukMemoryX + aukMemoryWidthFor(AUK_OFFLOAD_SERIAL_COMPONENT_GIB)} y={phone ? 700 : 478} width={aukMemoryWidth - aukMemoryWidthFor(AUK_OFFLOAD_SERIAL_COMPONENT_GIB)} height="14" fill="var(--panel)" stroke="var(--faint)" />
        <text x={aukMemoryX + aukMemoryWidthFor(AUK_OFFLOAD_SERIAL_COMPONENT_GIB) / 2} y={phone ? 711 : 489} text-anchor="middle" class="tag strong">{AUK_OFFLOAD_SERIAL_COMPONENT_GIB}</text>
        <text x={aukMemoryX + aukMemoryWidthFor(AUK_OFFLOAD_SERIAL_COMPONENT_GIB) + (aukMemoryWidth - aukMemoryWidthFor(AUK_OFFLOAD_SERIAL_COMPONENT_GIB)) / 2} y={phone ? 711 : 489} text-anchor="middle" class="tag">{AUK_OFFLOAD_COMPONENT_GIB.conditioning} + {AUK_OFFLOAD_COMPONENT_GIB.VAE} {t('sleeping', '休眠')}</text>
        <text data-auk="fixed-note" x={phone ? W / 2 : 686} y={phone ? 738 : 422} text-anchor={phone ? 'middle' : 'end'} class="tag">{t('fixed = unchanged other GPU bytes in both cases', 'fixed = 两种情况都不变的其他 GPU 字节')}</text>
        {#if phone}<text data-auk="slot-note" x={W / 2} y="758" text-anchor="middle" class="tag">{t(`${AUK_OFFLOAD_RESIDENT_COUNT} resident slot = GPU room for ${AUK_OFFLOAD_RESIDENT_COUNT} component`, `${AUK_OFFLOAD_RESIDENT_COUNT} 个常驻槽 = GPU 上放 ${AUK_OFFLOAD_RESIDENT_COUNT} 件组件的空间`)}</text>{/if}
        <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('Constructed values · no AuK memory or timing test', `${AUK_OFFLOAD_COMPONENT_GIB.conditioning}／${AUK_OFFLOAD_COMPONENT_GIB.DiT}／${AUK_OFFLOAD_COMPONENT_GIB.VAE} GiB 是构造值 · 未测 AuK 显存或切换耗时`) : t(`Constructed ${AUK_OFFLOAD_COMPONENT_GIB.conditioning}/${AUK_OFFLOAD_COMPONENT_GIB.DiT}/${AUK_OFFLOAD_COMPONENT_GIB.VAE} GiB values · no AuK memory or timing measurement`, `${AUK_OFFLOAD_COMPONENT_GIB.conditioning}／${AUK_OFFLOAD_COMPONENT_GIB.DiT}／${AUK_OFFLOAD_COMPONENT_GIB.VAE} GiB 是构造值 · 未测 AuK 显存或切换耗时`)}</text>
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Next: the map of these four layers', '下一步：这四层的地图') : t('Next: one map of the four layers these steps used', '下一步：把这几步用到的四层画成一张地图')}</text>
      {:else if step === 6}
        {#if phone}
          <text data-map="recap" x="12" y="14" class="tag strong">declare · ownership · execution · residency</text>
          <text data-topology="role" x="12" y="30" class="tag">{t('thinker tokens · talker codes · code2wav audio', 'thinker token · talker 声音码 · code2wav 音频')}</text>
          <g data-topology="measured" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
            <rect data-topology="panel" data-panel="shared" x="12" y="42" width="276" height="34" rx="7" fill="var(--bg)" stroke="var(--line)" />
            <text x="20" y="56" class="tag strong">{t(`SHARED · GPU ${QWEN_MEASURED_SHARED_TALKER_GPU_ID}: thinker half 0 + talker`, `共用 · GPU ${QWEN_MEASURED_SHARED_TALKER_GPU_ID}：thinker half 0 + talker`)}</text>
            <text data-topology="row" data-panel="shared" x="20" y="70" class="tag">GPU {QWEN_MEASURED_THINKER_GPU_IDS[1]} · thinker half 1 + code2wav</text>
            <rect data-topology="panel" data-panel="isolated" x="12" y="82" width="276" height="34" rx="7" fill="var(--bg)" stroke="var(--line)" />
            <text x="20" y="96" class="tag strong">{t(`ISOLATED · GPU ${QWEN_MEASURED_ISOLATED_TALKER_GPU_ID}: talker · others fixed`, `独占 · GPU ${QWEN_MEASURED_ISOLATED_TALKER_GPU_ID}：talker · 其他不动`)}</text>
            <text data-topology="row" data-panel="isolated" x="20" y="110" class="tag">GPU {QWEN_MEASURED_THINKER_GPU_IDS.join(' + GPU ')} · thinker TP{QWEN_MEASURED_THINKER_TP_SIZE} · GPU {QWEN_MEASURED_CODE2WAV_GPU_ID} · code2wav</text>
          </g>
          <g data-timing="comparison" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">
            <text x="12" y="134" class="rowlabel">{t('EACH RUN → ONE p90 · TWO VALUES → ONE MEAN', '每次运行一个 p90 · 两个值求均值')}</text>
            <text x="12" y="150" class="tag">{t('first sound = first audio · p90 = 9 in 10 within · one per run', '首音 = 第一段音频 · p90 = 十个里九个 · 每次一个')}</text>
            <text x="20" y="168" class="tag strong">{t(`SHARED · GPU ${QWEN_MEASURED_SHARED_TALKER_GPU_ID} + THINKER HALF 0`, `共用 · GPU ${QWEN_MEASURED_SHARED_TALKER_GPU_ID} + THINKER HALF 0`)}</text>
            <rect x="20" y="176" width="260" height="16" rx="4" fill="var(--bg)" stroke="var(--faint)" />
            <rect data-p90="shared" x="20" y="176" width={phase >= 2 ? 260 * STREAM_P90_SHARED_S / STREAM_P90_RULER_S : 0} height="16" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" style="transition: width 800ms" />
            {#if phase >= 2}<text data-p90-value="shared" x="150" y="189" text-anchor="middle" class="mono strong">{p90MeanFormula(STREAM_P90_SHARED_RUNS_S, STREAM_P90_SHARED_S)}</text>{/if}
            <text x="20" y="204" class="tag strong">{t(`ISOLATED · GPU ${QWEN_MEASURED_ISOLATED_TALKER_GPU_ID}`, `独占 · GPU ${QWEN_MEASURED_ISOLATED_TALKER_GPU_ID}`)}</text>
            <rect x="20" y="212" width="260" height="16" rx="4" fill="var(--bg)" stroke="var(--faint)" />
            <rect data-p90="alone" x="20" y="212" width={phase >= 3 ? 260 * STREAM_P90_ALONE_S / STREAM_P90_RULER_S : 0} height="16" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" style="transition: width 800ms" />
            {#if phase >= 3}<text data-p90-value="alone" x="150" y="225" text-anchor="middle" class="mono strong">{p90MeanFormula(STREAM_P90_ALONE_RUNS_S, STREAM_P90_ALONE_S)}</text>{/if}
            {#if phase >= 4}<text data-p90="difference" x="150" y="240" text-anchor="middle" class="mono strong">{`${STREAM_P90_SHARED_S.toFixed(3)}−${STREAM_P90_ALONE_S.toFixed(3)}=${STREAM_P90_EXTRA_S.toFixed(3)} s ≈${STREAM_P90_EXTRA_S.toFixed(1)} s · ${t('mean gap', '均值差')}`}</text>{/if}
          </g>
          <text data-map="now" x="150" y={H - 44} text-anchor="middle" class="tag strong">now: {mapNow}</text>
          <text x="150" y={H - 28} text-anchor="middle" class="footnote">{t('PR #1235 · H200 · 8 concurrent · two runs each', 'PR #1235 · H200 · 同时 8 个请求 · 每种放置各两次')}</text>
          <text x="150" y={H - 12} text-anchor="middle" class="footnote">{t('Next: Ch. 8 Steps 1, 8 · results, then limits', '下一章第 1、8 步：先看结果，再看归因边界')}</text>
        {:else}
        <text x="20" y="22" class="tag strong">{phone ? t('four layers · recap + timing', '四层 · 回顾 + 计时') : t('four layers · recap, then verify a GPU move', '四层 · 先回顾，再检查一次换卡')}</text>
        <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
        <text x="20" y="46" class="tag">{phone ? t('recap above · timing below', '上面回顾 · 下面计时') : t('not four alternatives: every object answers all four questions', '不是四选一：每个对象四个问题都要答')}</text>
        {#each mapLayers as layer, i}
          {@const cellX = phone ? 15 + (i % 2) * 140 : 20 + i * 170}
          {@const rowY = phone ? 68 + Math.floor(i / 2) * 72 : 70}
          <rect data-map="row" data-layer={layer.name} x={cellX} y={rowY} width={phone ? 130 : 160} height={phone ? 64 : 76} rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text data-map="gloss" data-layer={layer.name} x={cellX + (phone ? 8 : 10)} y={rowY + 16} class="tag strong">{phone ? layer.phoneGloss : layer.gloss}</text>
          {#each (phone ? layer.refsPhone : layer.refs) as line, j}
            <text data-map="refs" data-layer={layer.name} x={cellX + (phone ? 8 : 10)} y={rowY + (phone ? 34 : 36) + j * (phone ? 18 : 20)} class="tag">{line}</text>
          {/each}
        {/each}
        <g data-topology="measured" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
          {#if phone}
            <text data-topology="role" x="20" y="216" class="tag strong">{t('thinker = answer tokens · talker = sound codes', 'thinker = 写回答 token · talker = 生成声音编码')}</text>
            <text data-topology="role" x="20" y="232" class="tag strong">code2wav = {t(`makes audio · TP2 = thinker split in ${QWEN_MEASURED_THINKER_TP_SIZE}`, `生成音频 · TP2 = thinker 拆成 ${QWEN_MEASURED_THINKER_TP_SIZE} 半`)}</text>
          {:else}
            <text data-topology="role" x="20" y="160" class="tag strong">{t(`thinker = writes answer tokens · talker = makes sound codes · code2wav = makes audio · TP2 = thinker split in ${QWEN_MEASURED_THINKER_TP_SIZE}`, `thinker = 写回答 token · talker = 生成声音编码 · code2wav = 生成音频 · TP2 = thinker 拆成 ${QWEN_MEASURED_THINKER_TP_SIZE} 半`)}</text>
          {/if}
          {#each topologyPanels as panel, i}
            {@const panelX = phone ? 15 : 20 + i * 350}
            {@const panelY = phone ? 238 + i * 92 : 174}
            <rect data-topology="panel" data-panel={panel.id} x={panelX} y={panelY} width={phone ? 270 : 330} height={phone ? 82 : 94} rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x={panelX + 14} y={panelY + (phone ? 18 : 20)} class="rowlabel">{panel.title}</text>
            {#each panel.rows as row, j}
              <text data-topology="row" data-panel={panel.id} x={panelX + 14} y={panelY + (phone ? 38 : 42) + j * (phone ? 18 : 20)} class="tag">{row}</text>
            {/each}
          {/each}
        </g>
        <g data-timing="comparison" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">
        <text x="20" y={verifyY} class="rowlabel">{t(phone ? `EACH RUN → ONE p90 · TWO VALUES → ONE MEAN` : `MEASURED FIRST SOUND · EACH RUN GIVES ONE p90 · TWO p90 VALUES FORM ONE MEAN`, phone ? `每次运行一个 p90 · 两个值求均值` : `实测首音 · 每次运行得到一个 p90 · 两个 p90 求均值`)}</text>
        {#if phone}
          <text x="20" y={verifyY + 20} class="tag">first sound = {t('first returned audio', '返回的第一段声音')}</text>
          <text x="20" y={verifyY + 39} class="tag">p90 = {t('9 in 10 within this time · one value per run', '十个里九个在此时间内 · 每次运行一个值')}</text>
        {:else}
          <text x="20" y={verifyY + 24} class="tag">first sound = {t('first returned audio', '返回的第一段声音')} · p90 = {t('9 in 10 within this time · one value per run', '十个里九个在此时间内 · 每次运行一个值')} · 0–{STREAM_P90_RULER_S} s</text>
        {/if}
        <text x={p90Start} y={verifyY + (phone ? 68 : 60)} class="tag strong">{phone ? t(`SHARED · GPU ${QWEN_MEASURED_SHARED_TALKER_GPU_ID} + THINKER HALF 0`, `共用 · GPU ${QWEN_MEASURED_SHARED_TALKER_GPU_ID} + THINKER HALF 0`) : t(`SHARED TALKER · GPU ${QWEN_MEASURED_SHARED_TALKER_GPU_ID} + THINKER HALF 0`, `共用 TALKER · GPU ${QWEN_MEASURED_SHARED_TALKER_GPU_ID} + THINKER HALF 0`)}</text>
        <rect x={p90Start} y={verifyY + (phone ? 80 : 72)} width={p90Width} height="30" rx="6" fill="var(--bg)" stroke="var(--faint)" />
        <rect data-p90="shared" x={p90Start} y={verifyY + (phone ? 80 : 72)} width={phase >= 2 ? p90BarWidth(STREAM_P90_SHARED_S) : 0} height="30" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" style="transition: width 800ms" />
        {#if phase >= 2}
          <text data-p90-value="shared" x={p90Start + p90Width / 2} y={verifyY + (phone ? 101 : 93)} text-anchor="middle" class="mono strong">{p90MeanFormula(STREAM_P90_SHARED_RUNS_S, STREAM_P90_SHARED_S)}</text>
        {/if}
        <text x={p90Start} y={verifyY + (phone ? 142 : 134)} class="tag strong">{t(`ISOLATED TALKER · GPU ${QWEN_MEASURED_ISOLATED_TALKER_GPU_ID}`, `独占 TALKER · GPU ${QWEN_MEASURED_ISOLATED_TALKER_GPU_ID}`)}</text>
        <rect x={p90Start} y={verifyY + (phone ? 154 : 146)} width={p90Width} height="30" rx="6" fill="var(--bg)" stroke="var(--faint)" />
        <rect data-p90="alone" x={p90Start} y={verifyY + (phone ? 154 : 146)} width={phase >= 3 ? p90BarWidth(STREAM_P90_ALONE_S) : 0} height="30" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" style="transition: width 800ms" />
        {#if phase >= 3}
          <text data-p90-value="alone" x={p90Start + p90Width / 2} y={verifyY + (phone ? 175 : 167)} text-anchor="middle" class="mono strong">{p90MeanFormula(STREAM_P90_ALONE_RUNS_S, STREAM_P90_ALONE_S)}</text>
        {/if}
        {#if phase >= 4}
          <text data-p90="difference" x={W / 2} y={verifyY + (phone ? 206 : 196)} text-anchor="middle" class="mono strong">{phone ? `${STREAM_P90_SHARED_S.toFixed(3)}−${STREAM_P90_ALONE_S.toFixed(3)}=${STREAM_P90_EXTRA_S.toFixed(3)} s ≈${STREAM_P90_EXTRA_S.toFixed(1)} s · ${t('mean gap', '均值差')}` : `${STREAM_P90_SHARED_S.toFixed(3)} − ${STREAM_P90_ALONE_S.toFixed(3)} = ${STREAM_P90_EXTRA_S.toFixed(3)} s ≈ ${STREAM_P90_EXTRA_S.toFixed(1)} s · ${t('difference in mean p90', '平均 p90 差值')}`}</text>
        {/if}
        </g>
        <text data-map="now" x={W / 2} y={H - 44} text-anchor="middle" class="tag strong">now: {mapNow}</text>
        <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{t(phone ? 'PR #1235 · H200 · 8 concurrent · two runs each' : 'PR #1235 · H200 · 8 concurrent requests · two runs per placement', 'PR #1235 · H200 · 同时 8 个请求 · 每种放置各两次')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Next: Ch. 8 Steps 1, 8 · results, then limits' : 'Next: Ch. 8 Step 1 compares the summaries; Step 8 explains their attribution limit.', phone ? '下一章第 1、8 步：先看结果，再看归因边界' : '下一章第 1 步比较汇总结果，第 8 步说明归因边界。')}</text>
        {/if}
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  @media (min-width: 901px) {
    :global(.budget-step text) { font-size: 12px; }
    :global(.capacity-step text) { font-size: 11px; }
  }
</style>
