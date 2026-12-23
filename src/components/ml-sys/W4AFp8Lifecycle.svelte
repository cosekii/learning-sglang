<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { fade } from 'svelte/transition';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    W4AFP8_E, W4AFP8_H, W4AFP8_I, W4AFP8_TP, W4AFP8_EP,
    W4AFP8_TENSORS, W4AFP8_TOTAL, W4AFP8_CODES_PER_BYTE, W4AFP8_CONFIG,
    W4AFP8_GROUP_SIZE, W4AFP8_CREATE_SHAPES, W4AFP8_PROCESS_SHAPES,
    W4AFP8_INTERLEAVE_BEFORE, W4AFP8_INTERLEAVE_AFTER, W4AFP8_INPUT_SCALE_EXAMPLES,
    W4AFP8_APPLY_EXAMPLE,
  } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const comma = (value: number) => value.toLocaleString('en-US');
  const shape = (value: readonly number[]) => `[${value.join(',')}]`;

  type Action = { en: string; zh: string; phoneEn: string; phoneZh: string };
  type Scene = {
    caption: string; captionZh: string; title: string; titleZh: string;
    phoneTitle: string; phoneTitleZh: string; actions: Action[]; desktopH: number; phoneH: number;
  };
  type RoadmapEntry = {
    id: string; en: string; zh: string; phoneEn: string; phoneZh: string; scene?: Scene;
  };

  const payloadScene: Scene = {
    caption: 'Direct W4 allocation uses 96 KiB, 75% below BF16.',
    captionZh: '直接分配 W4 槽，96 KiB 比 BF16 参照少 75%。',
    title: 'W4 STORAGE · DIRECT ALLOCATION, NOT A BF16 CONVERSION',
    titleZh: 'W4 存储 · 直接分配，不做 BF16 转换',
    phoneTitle: 'W4 SLOTS · NO BF16 CONVERSION',
    phoneTitleZh: 'W4 槽 · 不做 BF16 转换',
    desktopH: 520,
    phoneH: 310,
    actions: [
      {
        en: 'Reference only: the two unquantized BF16 tensors total 384 KiB.',
        zh: '只看参照：两个未量化 BF16 张量合计 384 KiB。',
        phoneEn: 'BF16 reference: 384 KiB',
        phoneZh: 'BF16 参照：384 KiB',
      },
      {
        en: 'Allocate w13 packed, directly. Its packed payload is 65,536 bytes.',
        zh: '直接分配打包后的 w13，负载为 65,536 字节。',
        phoneEn: 'allocate w13 directly → 65,536 B',
        phoneZh: '直接分配 w13 → 65,536 B',
      },
      {
        en: 'Allocate w2 packed, directly. The packed total is 96 KiB.',
        zh: '直接分配打包后的 w2。打包合计是 96 KiB。',
        phoneEn: 'allocate w2 → packed account 96 KiB',
        phoneZh: '分配 w2 → 打包合计 96 KiB',
      },
      {
        en: 'The 288 KiB saving is 75%. Ch. 10 Steps 1 and 6 gave the ratio and packing rule.',
        zh: '少 288 KiB，就是 75%。Ch. 10 Steps 1、6 已给比例和打包规则。',
        phoneEn: 'saved 288 KiB = 75% · Ch. 10 Steps 1 and 6',
        phoneZh: '少 288 KiB = 75% · Ch. 10 Steps 1、6',
      },
      {
        en: 'Next: config chooses the method for each layer.',
        zh: '下一步：config 为每层选择方法。',
        phoneEn: 'Next: config routing',
        phoneZh: '下一步：config 选方法',
      },
    ],
  };
  const configScene: Scene = {
    caption: 'Config picks FP8 for linear and W4AFp8 for MoE.',
    captionZh: 'config 给 linear 选 FP8，给 MoE 选 W4AFp8。',
    title: 'CONFIG ROUTING · TWO LAYER TYPES, TWO METHODS',
    titleZh: 'CONFIG 路由 · 两类层，两种方法',
    phoneTitle: 'CONFIG · LINEAR ≠ MOE',
    phoneTitleZh: 'CONFIG · 两类层选不同方法',
    desktopH: 520,
    phoneH: 310,
    actions: [
      {
        en: 'The input names w4afp8; no layer has a method yet.',
        zh: '输入写着 w4afp8；两层还没有方法。',
        phoneEn: 'input: w4afp8 · methods pending',
        phoneZh: '输入 w4afp8 · 等待选方法',
      },
      {
        en: 'from_config sets both checkpoint flags and the two activation schemes.',
        zh: 'from_config 设置两个 checkpoint 标记和两套 activation 规则。',
        phoneEn: 'from_config → flags + activation schemes',
        phoneZh: 'from_config → 标记 + activation 规则',
      },
      {
        en: 'LinearBase receives Fp8LinearMethod with dynamic activation scales.',
        zh: 'LinearBase 得到 Fp8LinearMethod，activation scale 在运行时算。',
        phoneEn: 'LinearBase → Fp8LinearMethod · dynamic',
        phoneZh: 'LinearBase → Fp8LinearMethod · 运行时算 scale',
      },
      {
        en: 'The standard MoE path receives W4AFp8MoEMethod with static checkpoint scales.',
        zh: '标准 MoE 路径得到 W4AFp8MoEMethod，使用 checkpoint 的静态 scale。',
        phoneEn: 'standard MoE → W4AFp8MoEMethod · static',
        phoneZh: '标准 MoE → W4AFp8MoEMethod · 静态 scale',
      },
      {
        en: "Next: the MoE method's create_weights allocates Step 1's slots.",
        zh: '下一步：MoE 方法的 create_weights 分配第 1 步的槽。',
        phoneEn: 'Next: MoE create_weights → Step 1 slots',
        phoneZh: '下一步：MoE create_weights 分配槽',
      },
    ],
  };
  const createScene: Scene = {
    caption: 'create_weights registers empty weights and initializes scales.',
    captionZh: 'create_weights 注册空权重，并初始化 scale。',
    title: 'CREATE_WEIGHTS · REGISTER SLOTS BEFORE LOADING',
    titleZh: 'CREATE_WEIGHTS · 加载前注册槽位',
    phoneTitle: 'EMPTY SLOTS · BEFORE LOADING',
    phoneTitleZh: '空槽 · 加载前',
    desktopH: 520,
    phoneH: 310,
    actions: [
      {
        en: 'The selected MoE method receives two experts and 128-value scale groups.',
        zh: '选中的 MoE 方法收到两个 expert，每组 128 个权重共享 scale。',
        phoneEn: 'MoE create_weights · E=2 · group=128',
        phoneZh: 'MoE create_weights · E=2 · 组=128',
      },
      {
        en: 'w13_weight becomes an empty int8 slot; no checkpoint values have arrived.',
        zh: 'w13_weight 变成空的 int8 槽；checkpoint 值还没到来。',
        phoneEn: 'w13_weight → empty int8 slot',
        phoneZh: 'w13_weight → 空 int8 槽',
      },
      {
        en: "w2_weight becomes an empty int8 slot with Step 1's shape.",
        zh: 'w2_weight 也变成空的 int8 槽，形状同第 1 步。',
        phoneEn: 'w2_weight → empty int8 slot · Step 1 shape',
        phoneZh: 'w2_weight → 空 int8 槽 · 第 1 步形状',
      },
      {
        en: 'w13_weight_scale_inv starts as float32 zeros: 256 ÷ 128 = 2 groups.',
        zh: 'w13_weight_scale_inv 初始为 float32 零：256÷128=2 组。',
        phoneEn: 'w13 scale: zeros float32 · 2 groups',
        phoneZh: 'w13 scale：zeros float32 · 2 组',
      },
      {
        en: 'w2_weight_scale_inv starts as float32 zeros: 128 ÷ 128 = 1 group.',
        zh: 'w2_weight_scale_inv 初始为 float32 零：128÷128=1 组。',
        phoneEn: 'w2 scale: zeros float32 · 1 group',
        phoneZh: 'w2 scale：zeros float32 · 1 组',
      },
      {
        en: 'w13_input_scale starts as BF16 ones, with gate and up values per expert.',
        zh: 'w13_input_scale 初始为 BF16 一，每个 expert 有 gate、up 两个值。',
        phoneEn: 'w13 input: ones bf16 · gate + up',
        phoneZh: 'w13 input：ones bf16 · gate + up',
      },
      {
        en: 'w2_input_scale starts as one BF16 value per expert.',
        zh: 'w2_input_scale 初始为 BF16 一，每个 expert 一个值。',
        phoneEn: 'w2 input: ones bf16 · one per expert',
        phoneZh: 'w2 input：ones bf16 · 每个 expert 一个',
      },
      {
        en: 'Next: loading fills the parameters, then post-processing prepares their scales.',
        zh: '下一步：加载器填入参数，再由后处理准备 scale。',
        phoneEn: 'Next: load values → prepare scales',
        phoneZh: '下一步：填入参数 → 准备 scale',
      },
    ],
  };
  const weightProcessScene: Scene = {
    caption: 'Loading fills six slots; post-processing prepares two weight-scale tensors.',
    captionZh: '加载填满六槽，再备好两个权重 scale 张量。',
    title: 'LOAD + PROCESS · PREPARE WEIGHT SCALES, NOT THE WEIGHTS',
    titleZh: '加载 + 后处理 · 准备权重 scale，不动权重',
    phoneTitle: 'LOAD → WEIGHT SCALES',
    phoneTitleZh: '加载 → 权重 scale',
    desktopH: 520,
    phoneH: 310,
    actions: [
      {
        en: "Step 3's six parameters wait for the constructed checkpoint values.",
        zh: '第 3 步的六个参数等待构造的 checkpoint 值。',
        phoneEn: 'six parameters · waiting for checkpoint values',
        phoneZh: '六个参数 · 等待 checkpoint 值',
      },
      {
        en: 'model.load_weights fills all six; the packed weight shapes stay unchanged.',
        zh: 'model.load_weights 填满六个；打包权重形状不变。',
        phoneEn: 'load six parameters · packed shapes unchanged',
        phoneZh: '装入六个参数 · 打包形状不变',
      },
      {
        en: 'w13 weight scales become BF16, with group columns before rows.',
        zh: 'w13 权重 scale 变成 BF16，group 列排到 row 前。',
        phoneEn: 'w13 weight scales → BF16 · groups before rows',
        phoneZh: 'w13 权重 scale → BF16 · group 在前',
      },
      {
        en: 'w2 weight scales become BF16; one group preserves row order.',
        zh: 'w2 权重 scale 变成 BF16；单 group 保持行序。',
        phoneEn: 'w2 weight scales → BF16 · same row order',
        phoneZh: 'w2 权重 scale → BF16 · 行序不变',
      },
      {
        en: 'Next: reduce each input-scale tensor to its largest value.',
        zh: '下一步：每个输入 scale 张量只留最大值。',
        phoneEn: 'Next: input-scale maxima',
        phoneZh: '下一步：输入 scale → 全张量最大值',
      },
    ],
  };
  const inputProcessScene: Scene = {
    caption: 'Each input-scale tensor becomes one FP32 maximum.',
    captionZh: '每个输入 scale 张量只留下一个 FP32 最大值。',
    title: 'INPUT SCALES · ONE MAXIMUM PER TENSOR',
    titleZh: '输入 scale · 每个张量一个最大值',
    phoneTitle: 'INPUT SCALES → ONE MAX EACH',
    phoneTitleZh: '输入 scale → 各留最大值',
    desktopH: 520,
    phoneH: 310,
    actions: [
      {
        en: "Step 4 loaded both input-scale tensors; their maxima are still pending.",
        zh: '第 4 步已装入两个输入 scale 张量，最大值还没算。',
        phoneEn: 'two loaded tensors · maxima pending',
        phoneZh: '两个已装入张量 · 等待最大值',
      },
      {
        en: 'The largest w13 input scale, 0.75, becomes one FP32 value.',
        zh: 'w13 输入 scale 的最大值 0.75 变成一个 FP32 值。',
        phoneEn: 'w13 input max 0.75 → FP32 [0.75]',
        phoneZh: 'w13 输入最大值 0.75 → FP32 [0.75]',
      },
      {
        en: 'The largest w2 input scale, 0.5, becomes one FP32 value.',
        zh: 'w2 输入 scale 的最大值 0.5 变成一个 FP32 值。',
        phoneEn: 'w2 input max 0.5 → FP32 [0.5]',
        phoneZh: 'w2 输入最大值 0.5 → FP32 [0.5]',
      },
      {
        en: 'Next: apply consumes packed weights and four prepared scale tensors.',
        zh: '下一步：apply 使用打包权重和四个备好的 scale 张量。',
        phoneEn: 'Next: apply → packed weights + four scale tensors',
        phoneZh: '下一步：apply → 打包权重 + 四个 scale 张量',
      },
    ],
  };
  const applyScene: Scene = {
    caption: 'apply turns one token and six prepared tensors into hidden states.',
    captionZh: 'apply 用六份备好的张量，把一个 token 算成 hidden states。',
    title: 'APPLY · ONE TOKEN THROUGH THE STANDARD MOE PATH',
    titleZh: 'APPLY · 一个 token 走过标准 MoE 路径',
    phoneTitle: 'APPLY → CUTLASS → OUTPUT',
    phoneTitleZh: 'APPLY → CUTLASS → 输出',
    desktopH: 520,
    phoneH: 310,
    actions: [
      {
        en: 'Step 5 leaves two packed weights and four prepared scales.',
        zh: '第 5 步留下两个打包权重和四个备好的 scale。',
        phoneEn: 'six tensors ready',
        phoneZh: '六份张量已备好',
      },
      {
        en: 'StandardDispatchOutput supplies one BF16 token and its top-2 routing.',
        zh: 'StandardDispatchOutput 提供一个 BF16 token 和它的 top-2 路由。',
        phoneEn: 'StandardDispatchOutput · x + top-2',
        phoneZh: 'StandardDispatchOutput · x + 两个 expert',
      },
      {
        en: 'apply sends the token, routing and six prepared tensors to CUTLASS.',
        zh: 'apply 把 token、路由和六份备好的张量交给 CUTLASS。',
        phoneEn: 'apply → CUTLASS',
        phoneZh: 'apply → CUTLASS',
      },
      {
        en: 'Top-2 expansion and the 0.75 input scale produce two FP8 rows.',
        zh: 'top-2 展开和 0.75 输入 scale 产生两行 FP8。',
        phoneEn: 'x2 + [.75] → FP8 [2,256]',
        phoneZh: 'x2 + [.75] → FP8 [2,256]',
      },
      {
        en: 'The gate/up GEMM writes two BF16 rows, one per chosen expert.',
        zh: 'gate/up GEMM 写出两行 BF16，每个选中的 expert 一行。',
        phoneEn: 'gate/up → c1 [2,256]',
        phoneZh: 'gate/up → c1 [2,256]',
      },
      {
        en: 'SiLU(gate) × up and the 0.5 input scale produce two FP8 intermediate rows.',
        zh: 'SiLU(gate) × up 和 0.5 输入 scale 产生两行 FP8 中间值。',
        phoneEn: 'SiLU(gate)×up + [.5] → q [2,128]',
        phoneZh: 'SiLU(gate)×up + [.5] → q [2,128]',
      },
      {
        en: 'The down GEMM writes two BF16 rows, one per chosen expert.',
        zh: 'down GEMM 写出两行 BF16，每个选中的 expert 一行。',
        phoneEn: 'down → c2 [2,256]',
        phoneZh: 'down → c2 [2,256]',
      },
      {
        en: 'Combine: 1 × (0.25 × expert-0 row + 0.75 × expert-1 row) → [1,256].',
        zh: '合成：1 ×（0.25 × expert-0 行 + 0.75 × expert-1 行）→ [1,256]。',
        phoneEn: '1×(.25E0+.75E1) → [1,256]',
        phoneZh: '1×(.25E0+.75E1) → [1,256]',
      },
      {
        en: 'StandardDispatcher.combine unwraps [1,256] hidden states for the rest of the model.',
        zh: 'StandardDispatcher.combine 取出 [1,256] hidden states，交给模型后续部分。',
        phoneEn: 'StandardDispatcher.combine → hidden states → model',
        phoneZh: 'StandardDispatcher.combine → hidden states → 模型',
      },
    ],
  };
  const recapScene: Scene = {
    caption: 'One layer goes from packed storage to one hidden-state row.',
    captionZh: '同一层从打包存储走到一行 hidden states。',
    title: 'ONE LAYER · PACKED STORAGE → HIDDEN STATES',
    titleZh: '同一层 · 打包存储 → HIDDEN STATES',
    phoneTitle: 'ONE LAYER · SIX RESULTS',
    phoneTitleZh: '同一层 · 六步结果',
    desktopH: 520,
    phoneH: 310,
    actions: [
      {
        en: 'Step 1 sets the direct W4 target: 96 KiB, 75% below BF16.',
        zh: '第 1 步定下直接 W4 目标：96 KiB，比 BF16 少 75%。',
        phoneEn: '1 W4 target · 96 KiB · 75% less',
        phoneZh: '1 W4 目标 · 96 KiB · 少 75%',
      },
      {
        en: 'Step 2 routes mlp.experts to W4AFp8MoEMethod with static scales.',
        zh: '第 2 步让 mlp.experts 使用 W4AFp8MoEMethod 和静态 scale。',
        phoneEn: '2 config → W4AFp8MoEMethod',
        phoneZh: '2 config → W4AFp8MoEMethod',
      },
      {
        en: 'Step 3 registers two packed weights and four scale slots.',
        zh: '第 3 步注册两个打包权重和四个 scale 槽。',
        phoneEn: '3 create → 2 weights + 4 scales',
        phoneZh: '3 注册 → 两个权重 + 四个 scale',
      },
      {
        en: 'Step 4 loads the weights and prepares two BF16 weight-scale tensors.',
        zh: '第 4 步装入权重，备好两个 BF16 权重 scale 张量。',
        phoneEn: '4 load → int8 weights + BF16 scales',
        phoneZh: '4 装入 → int8 权重 + BF16 scale',
      },
      {
        en: 'Step 5 keeps FP32 maxima 0.75 and 0.5; six tensors are ready.',
        zh: '第 5 步留下 FP32 最大值 0.75、0.5，六份张量备好。',
        phoneEn: '5 max [.75],[.5] → 6 tensors ready',
        phoneZh: '5 最大值 [.75]、[.5] → 六份备好',
      },
      {
        en: 'Step 6 combines two expert rows into BF16 output [1,256].',
        zh: '第 6 步把两个 expert 行合成 BF16 输出 [1,256]。',
        phoneEn: '6 apply → BF16 output [1,256]',
        phoneZh: '6 apply → BF16 输出 [1,256]',
      },
      {
        en: 'The same layer returns hidden states through StandardDispatcher.combine.',
        zh: '同一层通过 StandardDispatcher.combine 返回 hidden states。',
        phoneEn: 'StandardDispatcher.combine → hidden states',
        phoneZh: 'StandardDispatcher.combine → hidden states',
      },
    ],
  };
  const ROADMAP: RoadmapEntry[] = [
    { id: 'payload', en: '1 PAYLOAD + MAP', zh: '1 成本 + 地图', phoneEn: '1 COST', phoneZh: '1 成本', scene: payloadScene },
    { id: 'config', en: '2 CONFIG · choose method', zh: '2 CONFIG · 选方法', phoneEn: '2 CONF', phoneZh: '2 选方法', scene: configScene },
    { id: 'create', en: '3 create_weights · allocate slots', zh: '3 create_weights · 分配槽', phoneEn: '3 MAKE', phoneZh: '3 分配', scene: createScene },
    { id: 'weight-scales', en: '4 load + process · weight scales', zh: '4 装入 + 处理 · 权重 scale', phoneEn: '4 LOAD', phoneZh: '4 权重', scene: weightProcessScene },
    { id: 'input-scales', en: '5 input scales · whole-tensor max', zh: '5 输入 scale · 全张量最大值', phoneEn: '5 MAX', phoneZh: '5 最大', scene: inputProcessScene },
    { id: 'apply', en: '6 apply · compute', zh: '6 apply · 计算', phoneEn: '6 APPLY', phoneZh: '6 计算', scene: applyScene },
    { id: 'recap', en: '7 RECAP · same layer', zh: '7 回顾 · 同一层', phoneEn: '7 END', phoneZh: '7 回顾', scene: recapScene },
  ];
  const steps = ROADMAP.flatMap((entry) => entry.scene ? [entry.scene] : []);

  let step = $state(0);
  const roadmapText = (entry: RoadmapEntry) => t(entry.en, entry.zh);
  const roadmapPhoneText = (entry: RoadmapEntry) => t(entry.phoneEn, entry.phoneZh);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  let phone = $state(false);
  let reduceMotion = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 600px)');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => (phone = query.matches);
    const updateMotion = () => (reduceMotion = motion.matches);
    update(); updateMotion();
    query.addEventListener('change', update);
    motion.addEventListener('change', updateMotion);
    return () => { query.removeEventListener('change', update); motion.removeEventListener('change', updateMotion); };
  });

  const PHASE_MS = 1600, REST_MS = 5000;
  const cur = $derived(steps[step]);
  const FINAL_PHASE = $derived(cur.actions.length - 1);
  const caption = $derived(cur.caption);
  const captionZh = $derived(cur.captionZh);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = cur.actions.length;
    phase = 0;
    if (reduceMotion) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      timers.length = 0;
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = count * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });

  const current = $derived(cur.actions[Math.min(phase, FINAL_PHASE)]);
  const actionText = $derived(phone ? t(current.phoneEn, current.phoneZh) : t(current.en, current.zh));
  const packAt = (id: 'w13' | 'w2') => id === 'w13' ? 1 : 2;
  const packedState = (id: 'w13' | 'w2') => phase < packAt(id) ? 'waiting' : phase === packAt(id) ? 'current' : 'complete';
  const packedValues = (tensor: typeof W4AFP8_TENSORS[number]) => phase < packAt(tensor.id)
    ? 'packedShape=pending;packedBytes=pending;directAllocation=true'
    : `packedShape=${shape(tensor.packedShape)};packedBytes=${tensor.packedBytes};directAllocation=true`;
  const totalValues = $derived([
    `bf16Bytes=${W4AFP8_TOTAL.bf16Bytes}`,
    `packedBytes=${phase >= 2 ? W4AFP8_TOTAL.packedBytes : 'pending'}`,
    `savedBytes=${phase >= 3 ? W4AFP8_TOTAL.savedBytes : 'pending'}`,
    `savedShare=${phase >= 3 ? W4AFP8_TOTAL.savedShare : 'pending'}`,
  ].join(';'));
  const CONFIG_ROUTES = [
    { id: 'linear', layer: 'LinearBase', prefix: 'mlp.q_proj', method: 'Fp8LinearMethod', at: 2,
      scheme: W4AFP8_CONFIG.linearActivationScheme,
      schemeEn: 'dynamic: compute each activation scale at runtime',
      schemeZh: 'dynamic：activation scale 在运行时计算',
      phoneSchemeEn: 'dynamic: scale at runtime', phoneSchemeZh: 'dynamic：运行时算 scale' },
    { id: 'moe', layer: 'FusedMoE', prefix: 'mlp.experts', method: 'W4AFp8MoEMethod', at: 3,
      scheme: W4AFP8_CONFIG.moeActivationScheme,
      schemeEn: 'standard MoE path: read static checkpoint activation scales',
      schemeZh: '标准 MoE 路径：读取 checkpoint 的静态 activation scale',
      phoneSchemeEn: 'standard · static', phoneSchemeZh: '标准路径 · 静态' },
  ];
  const configState = $derived(phase < 1 ? 'waiting' : phase === 1 ? 'current' : 'complete');
  const configValues = $derived(phase < 1
    ? `quantMethod=${W4AFP8_CONFIG.quantMethod};config=pending`
    : [`quantMethod=${W4AFP8_CONFIG.quantMethod}`, `checkpointFp8Serialized=${W4AFP8_CONFIG.checkpointFp8Serialized}`,
      `checkpointW4afp8Serialized=${W4AFP8_CONFIG.checkpointW4afp8Serialized}`,
      `linearActivationScheme=${W4AFP8_CONFIG.linearActivationScheme}`, `moeActivationScheme=${W4AFP8_CONFIG.moeActivationScheme}`].join(';'));
  const routeState = (at: number) => phase < at ? 'waiting' : phase === at ? 'current' : 'complete';
  const routeValues = (route: typeof CONFIG_ROUTES[number]) => phase < route.at
    ? `layer=${route.layer};prefix=${route.prefix};method=pending`
    : `layer=${route.layer};prefix=${route.prefix};method=${route.method};activationScheme=${route.scheme}`;
  const CREATE_GROUPS = [
    { id: 'w13', records: [
      { suffix: 'weight', at: 1, shape: shape(W4AFP8_TENSORS[0].packedShape), dtype: 'int8', initializer: 'torch.empty',
        derivationEn: 'packed shape from Step 1', derivationZh: '第 1 步的打包形状', phoneDetailEn: '', phoneDetailZh: '' },
      { suffix: 'weight_scale_inv', at: 3, shape: shape(W4AFP8_CREATE_SHAPES.w13WeightScale), dtype: 'float32', initializer: 'torch.zeros',
        derivationEn: 'H/group = 256 ÷ 128 = 2', derivationZh: 'H/组 = 256 ÷ 128 = 2', phoneDetailEn: '256÷128=2', phoneDetailZh: '256÷128=2' },
      { suffix: 'input_scale', at: 5, shape: shape(W4AFP8_CREATE_SHAPES.w13InputScale), dtype: 'bfloat16', initializer: 'torch.ones',
        derivationEn: 'E=2 × gate/up → [2,2]', derivationZh: 'E=2 × gate/up → [2,2]', phoneDetailEn: 'gate+up', phoneDetailZh: 'gate+up' },
    ] },
    { id: 'w2', records: [
      { suffix: 'weight', at: 2, shape: shape(W4AFP8_TENSORS[1].packedShape), dtype: 'int8', initializer: 'torch.empty',
        derivationEn: 'packed shape from Step 1', derivationZh: '第 1 步的打包形状', phoneDetailEn: '', phoneDetailZh: '' },
      { suffix: 'weight_scale_inv', at: 4, shape: shape(W4AFP8_CREATE_SHAPES.w2WeightScale), dtype: 'float32', initializer: 'torch.zeros',
        derivationEn: 'I/group = 128 ÷ 128 = 1', derivationZh: 'I/组 = 128 ÷ 128 = 1', phoneDetailEn: '128÷128=1', phoneDetailZh: '128÷128=1' },
      { suffix: 'input_scale', at: 6, shape: shape(W4AFP8_CREATE_SHAPES.w2InputScale), dtype: 'bfloat16', initializer: 'torch.ones',
        derivationEn: 'E=2 × down → [2]', derivationZh: 'E=2 × down → [2]', phoneDetailEn: 'down', phoneDetailZh: 'down' },
    ] },
  ];
  const createValues = (record: typeof CREATE_GROUPS[number]['records'][number]) => phase < record.at
    ? 'registered=pending'
    : `registered=true;shape=${record.shape};dtype=${record.dtype};initializer=${record.initializer};checkpointLoaded=false`;
  const createMethodTop = $derived(phone ? 88 : 108);
  const createPanelTop = $derived(phone ? 124 : 172);
  const createPanelHeight = $derived(phone ? 132 : 222);
  const createRowGap = $derived(phone ? 42 : 70);
  const processRow1 = $derived(createPanelTop + (phone ? 28 : 44));
  const processRow2 = $derived(createPanelTop + (phone ? 86 : 126));
  const inputRow = $derived(createPanelTop + (phone ? 32 : 60));
  const panelTop = $derived(phone ? 96 : 126);
  const panelHeight = $derived(phone ? 144 : 214);
  const panelWidth = $derived(phone ? 138 : 330);
  const panelXs = $derived(phone ? [8, 154] : [20, 370]);
  const chainStart = $derived(phone ? 254 : 350);
  const mapStart = $derived(phone ? 270 : cur.desktopH - 106);
  const mapGap = 16;
  const configPanelTop = $derived(phone ? 90 : 112);
  const configPanelHeight = $derived(phone ? 62 : 110);
  const routePanelTop = $derived(phone ? 174 : 238);
  const routePanelHeight = $derived(phone ? 82 : 154);
  const processShapes = {
    w13Before: shape(W4AFP8_CREATE_SHAPES.w13WeightScale),
    w13After: shape(W4AFP8_PROCESS_SHAPES.w13WeightScale),
    w2Before: shape(W4AFP8_CREATE_SHAPES.w2WeightScale),
    w2After: shape(W4AFP8_PROCESS_SHAPES.w2WeightScale),
  };
  const matrixText = (rows: readonly (readonly number[])[]) => `[${rows.map((row) => `[${row.join(',')}]`).join(',')}]`;
  const shortMatrixText = (rows: readonly (readonly number[])[]) => matrixText(rows).replaceAll('0.', '.');
  const interleaveBeforeText = matrixText(W4AFP8_INTERLEAVE_BEFORE);
  const interleaveAfterText = matrixText(W4AFP8_INTERLEAVE_AFTER);
  const w13InputText = matrixText(W4AFP8_INPUT_SCALE_EXAMPLES.w13.values);
  const w2InputText = `[${W4AFP8_INPUT_SCALE_EXAMPLES.w2.values.join(',')}]`;
  const processWeightValues = (id: 'w13' | 'w2') => {
    const at = id === 'w13' ? 2 : 3;
    const beforeShape = id === 'w13' ? processShapes.w13Before : processShapes.w2Before;
    const afterShape = id === 'w13' ? processShapes.w13After : processShapes.w2After;
    if (phase < 1) return 'checkpointLoaded=false;processed=false';
    if (phase < at) return `checkpointLoaded=true;processed=false;dtype=float32;shape=${beforeShape}`;
    return `checkpointLoaded=true;processed=true;dtype=bfloat16;beforeShape=${beforeShape};afterShape=${afterShape};layout=${id === 'w13' ? 'interleaved' : 'single-group'}`;
  };
  const processInputValues = (id: 'w13' | 'w2') => {
    const at = id === 'w13' ? 1 : 2;
    if (phase < at) return `checkpointLoaded=true;processed=false;values=${id === 'w13' ? '0.25,0.5|0.75,0.125' : '0.5,0.25'}`;
    return `checkpointLoaded=true;processed=true;max=${W4AFP8_INPUT_SCALE_EXAMPLES[id].max};dtype=float32;shape=[1]`;
  };
  const INPUT_PROCESS_RECORDS = [
    { id: 'w13', at: 1, beforeShape: shape(W4AFP8_CREATE_SHAPES.w13InputScale), example: W4AFP8_INPUT_SCALE_EXAMPLES.w13 },
    { id: 'w2', at: 2, beforeShape: shape(W4AFP8_CREATE_SHAPES.w2InputScale), example: W4AFP8_INPUT_SCALE_EXAMPLES.w2 },
  ] as const;
  const applyInputValues = $derived(phase < 1
    ? 'input=pending'
    : `xShape=${shape(W4AFP8_APPLY_EXAMPLE.inputShape)};topkIds=${W4AFP8_APPLY_EXAMPLE.topkIds.join(',')};topkWeights=${W4AFP8_APPLY_EXAMPLE.topkWeights.join(',')}`);
  const APPLY_OPERATIONS = [
    { id: 'apply-call', at: 2,
      titleEn: 'apply → cutlass_w4a8_moe · token + routing + six tensors', titleZh: 'apply → cutlass_w4a8_moe · token + 路由 + 六份张量',
      detailEn: '', detailZh: '',
      phoneEn: 'apply → CUTLASS', phoneZh: 'apply → CUTLASS', extraEn: '', extraZh: '', phoneExtraEn: '', phoneExtraZh: '',
      values: 'kernel=cutlass_w4a8_moe;tokens=1;packedWeights=2;preparedScales=4' },
    { id: 'apply-quantize', at: 3,
      titleEn: '1 expand: BF16 x [1,256] + [0.75] → FP8 [2,256]', titleZh: '1 展开：BF16 x [1,256] + [0.75] → FP8 [2,256]',
      detailEn: '', detailZh: '',
      phoneEn: '1 x2 + [.75] → FP8 [2,256]', phoneZh: '1 x2 + [.75] → FP8 [2,256]', extraEn: '', extraZh: '', phoneExtraEn: '', phoneExtraZh: '',
      values: 'input=x[1,256]bf16;inputScale=0.75;output=gateupInput[2,256]fp8;producer=pre_reorder' },
    { id: 'apply-gate-up', at: 4,
      titleEn: '2 gate/up GEMM: FP8 [2,256] → BF16 c1 [2,256]', titleZh: '2 gate/up GEMM：FP8 [2,256] → BF16 c1 [2,256]',
      detailEn: '', detailZh: '',
      phoneEn: '2 gate/up · c1 BF16 [2,256]', phoneZh: '2 gate/up · c1 BF16 [2,256]', extraEn: '', extraZh: '', phoneExtraEn: '', phoneExtraZh: '',
      values: 'input=gateupInput[2,256]fp8;output=c1[2,256]bf16;producer=w13' },
    { id: 'apply-activate', at: 5,
      titleEn: '3 SiLU(gate) × up + [0.5]: c1 [2,256] → FP8 q [2,128]', titleZh: '3 SiLU(gate) × up + [0.5]：c1 [2,256] → FP8 q [2,128]',
      detailEn: '', detailZh: '',
      phoneEn: '3 SiLU(gate)×up + [.5]', phoneZh: '3 SiLU(gate)×up + [.5]', extraEn: '', extraZh: '', phoneExtraEn: 'c1 → q FP8 [2,128]', phoneExtraZh: 'c1 → q FP8 [2,128]',
      values: 'input=c1[2,256]bf16;inputScale=0.5;output=intermediateQ[2,128]fp8' },
    { id: 'apply-down', at: 6,
      titleEn: '4 down GEMM: FP8 q [2,128] → BF16 c2 [2,256]', titleZh: '4 down GEMM：FP8 q [2,128] → BF16 c2 [2,256]',
      detailEn: '', detailZh: '',
      phoneEn: '4 down · c2 BF16 [2,256]', phoneZh: '4 down · c2 BF16 [2,256]', extraEn: '', extraZh: '', phoneExtraEn: '', phoneExtraZh: '',
      values: 'input=intermediateQ[2,128]fp8;output=c2[2,256]bf16;producer=w2' },
    { id: 'apply-output', at: 7,
      titleEn: '5 combine: 1 × (0.25 × E0 + 0.75 × E1)', titleZh: '5 合成：1 ×（0.25 × E0 + 0.75 × E1）',
      detailEn: 'moe_runner_config.routed_scaling_factor=1', detailZh: 'moe_runner_config.routed_scaling_factor=1',
      phoneEn: '5 combine · moe_runner_config', phoneZh: '5 合成 · moe_runner_config',
      extraEn: 'BF16 c2 [2,256] → output BF16 [1,256]', extraZh: 'BF16 c2 [2,256] → 输出 BF16 [1,256]',
      phoneExtraEn: '1×(.25E0+.75E1)', phoneExtraZh: '1×(.25E0+.75E1)',
      values: 'input=c2[2,256]bf16;topkWeights=0.25,0.75;routedScalingFactor=1;routedScalingFactorSource=moe_runner_config;output=[1,256]bf16;consumer=StandardCombineInput' },
  ];
  const applyOperationValues = (operation: typeof APPLY_OPERATIONS[number]) => phase < operation.at ? 'completed=false' : `completed=true;${operation.values}`;
  const applyXs = $derived(phone ? [8, 124] : [20, 370]);
  const applyWidths = $derived(phone ? [108, 168] : [330, 330]);
  const applyPanelHeight = $derived(phone ? 164 : 222);
  const applyOperationYs = $derived(phone ? [156, 172, 188, 204, 228, 244] : [210, 234, 258, 282, 306, 330]);
  const RECAP_CARDS = [
    { id: 'recap-payload', at: 0, titleEn: 'DIRECT W4 ACCOUNT', titleZh: '直接 W4 账', phoneTitle: '1 DIRECT W4 · 96 KiB',
      lines: [
        ['w13 + w2 = 65,536 + 32,768 B', 'w13 + w2 = 65,536 + 32,768 B'],
        ['= 98,304 B = 96 KiB', '= 98,304 B = 96 KiB'],
        ['75% below the BF16 reference', '比 BF16 参照少 75%'],
      ], phoneLines: [['75% < BF16 reference', '比 BF16 参照少 75%']],
      values: 'packedTargetKiB=96;savedShare=0.75;runtimeConversion=false' },
    { id: 'recap-config', at: 1, titleEn: 'CONFIG', titleZh: 'CONFIG', phoneTitle: '2 CONFIG',
      lines: [
        ['mlp.experts', 'mlp.experts'],
        ['→ W4AFp8MoEMethod', '→ W4AFp8MoEMethod'],
        ['standard MoE · static scales', '标准 MoE · 静态 scale'],
      ], phoneLines: [['W4AFp8MoEMethod', 'W4AFp8MoEMethod'], ['standard · static', '标准 · 静态']],
      values: 'method=W4AFp8MoEMethod;activationScheme=static;path=standardMoE' },
    { id: 'recap-create', at: 2, titleEn: 'CREATE_WEIGHTS', titleZh: 'CREATE_WEIGHTS', phoneTitle: '3 CREATE',
      lines: [
        ['2 packed weights + 4 scale slots', '2 个打包权重 + 4 个 scale 槽'],
        ['empty weights · zero weight scales', '空权重 · 权重 scale 为零'],
        ['one input scales', '输入 scale 为一'],
      ], phoneLines: [['2 weights + 4 scales', '两个权重 + 四个 scale'], ['empty · zeros · ones', 'empty · zeros · ones']],
      values: 'packedWeights=2;scaleSlots=4;checkpointLoaded=false' },
    { id: 'recap-process', at: 3, titleEn: 'LOAD + PROCESS', titleZh: '加载 + 后处理', phoneTitle: '4 LOAD',
      lines: [
        ['weights: int8 · no repacking', '权重：int8 · 不重新打包'],
        ['weight scales: BF16', '权重 scale：BF16'],
        ['w13 [2,2,256] · w2 [2,1,256]', 'w13 [2,2,256] · w2 [2,1,256]'],
      ], phoneLines: [['int8 · no repack', 'int8 · 不重打包'], ['BF16 · w13[2,2,256]', 'BF16 · w13[2,2,256]'], ['w2[2,1,256]', 'w2[2,1,256]']],
      values: 'checkpointLoaded=true;packedWeights=int8;repacked=false;weightScales=2;weightScaleDtype=bfloat16' },
    { id: 'recap-input', at: 4, titleEn: 'INPUT-SCALE MAXIMA', titleZh: '输入 scale 最大值', phoneTitle: '5 INPUT MAX',
      lines: [
        ['w13 input: FP32 [0.75]', 'w13 输入：FP32 [0.75]'],
        ['w2 input: FP32 [0.5]', 'w2 输入：FP32 [0.5]'],
        ['2 + 2 + 2 = 6 tensors ready', '2 + 2 + 2 = 六份张量备好'],
      ], phoneLines: [['FP32 [.75] + [.5]', 'FP32 [.75] + [.5]'], ['6 tensors ready', '六份张量备好']],
      values: 'inputScaleMax=0.75,0.5;inputScaleDtype=float32;preparedTensors=6' },
    { id: 'recap-apply', at: 5, titleEn: 'APPLY + COMBINE', titleZh: 'APPLY + 合成', phoneTitle: '6 APPLY',
      lines: [
        ['topk_ids=[0,1]', 'topk_ids=[0,1]'],
        ['1 × (0.25 × E0 + 0.75 × E1)', '1 ×（0.25 × E0 + 0.75 × E1）'],
        ['output: BF16 [1,256]', '输出：BF16 [1,256]'],
      ], phoneLines: [['topk_ids=[0,1]', 'topk_ids=[0,1]'], ['1×(.25E0+.75E1)', '1×(.25E0+.75E1)'], ['BF16 [1,256]', 'BF16 [1,256]']],
      values: 'topkIds=0,1;topkWeights=0.25,0.75;routedScalingFactor=1;outputShape=[1,256];outputDtype=bfloat16' },
  ] as const;
  const recapCardState = (at: number) => phase < at ? 'waiting' : phase === at && phase < FINAL_PHASE ? 'current' : 'complete';
  const recapCardValues = (card: typeof RECAP_CARDS[number]) => phase < card.at
    ? 'layer=mlp.experts;result=pending' : `layer=mlp.experts;${card.values}`;
  const recapLayerValues = $derived([
    'layer=mlp.experts', `completedCards=${Math.min(phase, 6)}`,
    `preparedTensors=${phase >= 4 ? 6 : 'pending'}`,
    `outputShape=${phase >= 5 ? shape(W4AFP8_APPLY_EXAMPLE.outputShape) : 'pending'}`,
    `consumer=${phase >= 6 ? 'modelForward' : 'pending'}`,
  ].join(';'));
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={FINAL_PHASE}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? captionZh : caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 35 : 650} y={12} />{/if}
      <text x={phone ? 190 : W / 2} y={phone ? 20 : 28} text-anchor="middle" class="boxtitle">{phone ? t(cur.phoneTitle, cur.phoneTitleZh) : t(cur.title, cur.titleZh)}</text>

      {#if step === 0}
      {#if !phone}
        <text x="360" y="50" text-anchor="middle" class="tag">{t(`constructed E=${W4AFP8_E} experts · H=${W4AFP8_H} hidden · I=${W4AFP8_I} intermediate · TP=${W4AFP8_TP}, EP=${W4AFP8_EP}`, `构造 E=${W4AFP8_E} 个 expert · H=${W4AFP8_H} hidden · I=${W4AFP8_I} intermediate · TP=${W4AFP8_TP}、EP=${W4AFP8_EP}`)}</text>
        <text x="360" y="70" text-anchor="middle" class="tag">{t('w13 = fused gate/up · w2 = down · W4 = 4 bits per weight · payload = weight bytes', 'w13 = 合并 gate/up · w2 = down · W4 = 每权重 4 位 · 负载 = 权重字节')}</text>
        <text x="360" y="90" text-anchor="middle" class="tag">{t('BF16 = 2 B per value · torch.int8 = one byte holding two INT4 codes', 'BF16 = 每值 2 B · torch.int8 = 每字节装两个 INT4 编码')}</text>
        <text x="360" y="112" text-anchor="middle" class="legend">{#if phase === 1 || phase === 2}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>
      {:else}
        <text x="150" y="38" text-anchor="middle" class="tag">{t(`E=${W4AFP8_E} H=${W4AFP8_H} I=${W4AFP8_I} · w13 gate+up · w2 down`, `E=${W4AFP8_E} H=${W4AFP8_H} I=${W4AFP8_I} · w13 gate+up · w2 down`)}</text>
        <text x="150" y="58" text-anchor="middle" class="tag">{t(`TP${W4AFP8_TP} EP${W4AFP8_EP} · W4 4 bits/weight · BF16 2 B/value`, `TP${W4AFP8_TP} EP${W4AFP8_EP} · W4 每权重 4 位 · BF16 每值 2 B`)}</text>
        <text x="150" y="74" text-anchor="middle" class="tag">{t('int8 = 1 B for 2 INT4 codes · payload = weight bytes', 'int8 = 每字节装两个 INT4 编码 · 负载 = 权重字节')}</text>
        <text x="150" y="88" text-anchor="middle" class="legend">{#if phase === 1 || phase === 2}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>
      {/if}

      {#each [0, 1] as side}
        <rect x={panelXs[side]} y={panelTop} width={panelWidth} height={panelHeight} rx="12" fill={side === 0 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={side === 0 ? 'var(--gen)' : 'var(--line)'} />
        <text x={panelXs[side] + panelWidth / 2} y={panelTop + 12} text-anchor="middle" class="slab strong small">
          {side === 0 ? (phone ? 'BF16 · 384 KiB' : t('BF16 REFERENCE', 'BF16 参照')) : (phone && phase >= 2 ? t('direct allocation · 96 KiB', '直接分配 · 96 KiB') : t('direct allocation · W4', '直接分配 · W4'))}
        </text>
        {#if phone && side === 0}
          <text x={panelXs[side] + 10} y={panelTop + 26} class="mono">262,144+131,072</text>
          <text x={panelXs[side] + 10} y={panelTop + 40} class="mono">=393,216 B</text>
        {:else if phone}
          {#if phase >= 2}
            <text x={panelXs[side] + 10} y={panelTop + 26} class="mono">65,536+32,768</text>
            <text x={panelXs[side] + 10} y={panelTop + 40} class="mono">=98,304 B</text>
          {:else}
            <text x={panelXs[side] + 10} y={panelTop + 26} class="mono">{t('packed total: pending', '打包合计：等待')}</text>
          {/if}
        {/if}
        {#each W4AFP8_TENSORS as tensor, i}
          {@const rowY = panelTop + (phone ? 56 : 38) + i * (phone ? 52 : 86)}
          {#if side === 0}
            <g data-record={`${tensor.id}-reference`} data-mech="reference-account" data-state="complete" data-values={`logicalShape=${shape(tensor.logicalShape)};bf16Bytes=${tensor.bf16Bytes};referenceOnly=true`}>
              <text x={panelXs[side] + 10} y={rowY} class="mono strong">{tensor.id} · {phone ? shape(tensor.logicalShape) : (tensor.id === 'w13' ? '[E,2I,H]' : '[E,H,I]')}</text>
              {#if !phone}<text x={panelXs[side] + 10} y={rowY + 15} class="mono">{shape(tensor.logicalShape)}</text>{/if}
              <text x={panelXs[side] + 10} y={rowY + (phone ? 13 : 30)} class="mono">{comma(tensor.logicalValues)} {t('values', '个值')}</text>
              <text x={panelXs[side] + 10} y={rowY + (phone ? 26 : 45)} class="mono">× 2 B = {comma(tensor.bf16Bytes)} B</text>
            </g>
          {:else}
            <g data-record={tensor.id} data-mech="packed-allocation" data-state={packedState(tensor.id)} data-values={packedValues(tensor)}
              data-packed-shape={phase >= packAt(tensor.id) ? shape(tensor.packedShape) : 'pending'}
              data-packed-bytes={phase >= packAt(tensor.id) ? tensor.packedBytes : 'pending'}
              class:current-field={phase === packAt(tensor.id)}>
              <text x={panelXs[side] + 10} y={rowY} class="mono strong">{tensor.id} · {phone && phase >= packAt(tensor.id) ? shape(tensor.packedShape) : t('direct slot', '直接分配槽')}</text>
              {#if phase >= packAt(tensor.id)}
                <g transition:fade>
                  {#if !phone}<text x={panelXs[side] + 10} y={rowY + 15} class="mono">{shape(tensor.packedShape)}</text>{/if}
                  <text x={panelXs[side] + 10} y={rowY + (phone ? 13 : 30)} class="mono">{comma(tensor.logicalValues)} {t('codes', '编码')} ÷ {W4AFP8_CODES_PER_BYTE}</text>
                  <text x={panelXs[side] + 10} y={rowY + (phone ? 26 : 45)} class="mono">= {comma(tensor.packedBytes)} B</text>
                </g>
              {:else}
                <text x={panelXs[side] + 10} y={rowY + (phone ? 13 : 15)} class="mono">{t('shape: ?', '形状：?')}</text>
                <text x={panelXs[side] + 10} y={rowY + (phone ? 26 : 45)} class="mono">{phone ? t('waiting for W4 slot', '等待分配 W4 槽') : t('waiting for direct allocation', '等待直接分配')}</text>
              {/if}
            </g>
          {/if}
        {/each}
      {/each}

      <g data-record="payload-total" data-mech="payload-total" data-state={phase === 0 ? 'waiting' : phase === FINAL_PHASE ? 'complete' : 'current'} data-values={totalValues}>
        {#if !phone}
          <text x="18" y={chainStart} class="pt">·</text>
          <text x="28" y={chainStart} class="tag">{t('BF16 reference: 262,144 + 131,072 = 393,216 B = 384 KiB', 'BF16 参照：262,144 + 131,072 = 393,216 B = 384 KiB')}</text>
          <text x="18" y={chainStart + 16} class="pt">·</text>
          <text x="28" y={chainStart + 16} class="tag">{phase >= 2
            ? t('direct packed total: 65,536 + 32,768 = 98,304 B = 96 KiB', '直接打包合计：65,536 + 32,768 = 98,304 B = 96 KiB')
            : t('direct packed total: pending', '直接打包合计：等待')}</text>
        {/if}
        {#if !phone}<text x="18" y={chainStart + 32} class="pt">·</text>{/if}
        <text x={phone ? 18 : 28} y={phone ? chainStart : chainStart + 32} class="tag">{phase >= 3
          ? t('saved: 393,216 − 98,304 = 294,912 B = 288 KiB = 75%', '少用：393,216 − 98,304 = 294,912 B = 288 KiB = 75%')
          : t('saved bytes and share: pending', '少用字节和比例：等待')}</text>
        {#if !phone}
          <text x="18" y={chainStart + 48} class="pt">·</text>
          <text x="28" y={chainStart + 48} class="tag">{t('direct allocation, not a runtime conversion · Ch. 10 Steps 1 and 6', '直接分配，不是运行时转换 · Ch. 10 Steps 1、6')}</text>
        {/if}
      </g>
      {:else if step === 1}
        {#if !phone}
          <text x="360" y="52" text-anchor="middle" class="tag">{t('config = saved quantization choices · method = the implementation one layer uses', 'config = 保存的量化选择 · method = 某一层使用的实现')}</text>
          <text x="360" y="72" text-anchor="middle" class="tag">{t('dynamic = compute an activation scale at runtime · static = read it from the checkpoint', 'dynamic = 运行时计算 activation scale · static = 从 checkpoint 读取')}</text>
          <text x="360" y="94" text-anchor="middle" class="legend">{#if phase >= 1 && phase <= 3}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>
        {:else}
          <text x="150" y="40" text-anchor="middle" class="tag">{t('config = choices · method = one layer’s implementation', 'config = 选择 · method = 一层的实现')}</text>
          <text x="150" y="58" text-anchor="middle" class="tag">{t('dynamic: scale at runtime · static: checkpoint scale', 'dynamic：运行时算 scale · static：读 checkpoint')}</text>
          <text x="150" y="76" text-anchor="middle" class="legend">{#if phase >= 1 && phase <= 3}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>
        {/if}

        <rect x={phone ? 8 : 20} y={configPanelTop} width={phone ? 284 : 680} height={configPanelHeight} rx="12"
          fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
        <g data-record="w4afp8-config" data-mech="from-config" data-state={configState} data-values={configValues}
          class:current-field={phase === 1}>
          <text x={(phone ? 8 : 20) + 10} y={configPanelTop + 14} class="slab strong small">{phone && phase >= 1 ? 'from_config → W4AFp8Config' : t('from_config INPUT', 'from_config 输入')}</text>
          <text x={(phone ? 8 : 20) + 10} y={configPanelTop + (phone ? 28 : 32)} class="mono">quant_method = "{W4AFP8_CONFIG.quantMethod}"</text>
          {#if phase >= 1}
            <g transition:fade>
              {#if phone}
                <text x="18" y={configPanelTop + 42} class="mono">{t('both in name → FP8=true · W4AFp8=true', '名字含两者 → FP8=true · W4AFp8=true')}</text>
                <text x="18" y={configPanelTop + 55} class="tag">linear=dynamic · moe=static</text>
              {:else}
                <text x="390" y={configPanelTop + 14} class="slab strong small">W4AFp8Config</text>
                <text x="390" y={configPanelTop + 32} class="mono">checkpoint FP8=true · W4AFp8=true</text>
                <text x="390" y={configPanelTop + 50} class="tag">linear=dynamic · moe=static</text>
                <text x="30" y={configPanelTop + 90} class="tag">{t('"w4afp8" contains both "fp8" and "w4afp8" → both flags are true', '名字同时含有 "fp8" 和 "w4afp8"，所以两个标记都为 true')}</text>
              {/if}
            </g>
          {:else}
            <text x={phone ? 18 : 390} y={configPanelTop + (phone ? 42 : 32)} class="tag">{t('config fields: pending', 'config 字段：等待')}</text>
          {/if}
        </g>

        {#each CONFIG_ROUTES as route, i}
          <rect x={panelXs[i]} y={routePanelTop} width={panelWidth} height={routePanelHeight} rx="12"
            fill="var(--bg)" stroke={phase === route.at ? 'var(--accent)' : 'var(--line)'} />
          <g data-record={`route-${route.id}`} data-mech="get-quant-method" data-state={routeState(route.at)}
            data-values={routeValues(route)} data-method={phase >= route.at ? route.method : 'pending'}
            class:current-field={phase === route.at}>
            <text x={panelXs[i] + 10} y={routePanelTop + 16} class="slab strong small">{route.layer}</text>
            <text x={panelXs[i] + 10} y={routePanelTop + 32} class="mono">{phone ? route.prefix : `prefix="${route.prefix}"`}</text>
            <text x={panelXs[i] + 10} y={routePanelTop + (phone ? 47 : 54)} class="mono">{phone ? 'get_quant_method' : 'get_quant_method(layer, prefix)'}</text>
            {#if phase >= route.at}
              <g transition:fade>
                <text x={panelXs[i] + 10} y={routePanelTop + (phone ? 63 : 82)} class="mono strong">→ {route.method}</text>
                <text x={panelXs[i] + 10} y={routePanelTop + (phone ? 77 : 106)} class="tag">{phone ? t(route.phoneSchemeEn, route.phoneSchemeZh) : t(route.schemeEn, route.schemeZh)}</text>
                {#if !phone && route.id === 'moe'}
                  <text x={panelXs[i] + 10} y={routePanelTop + 132} class="tag">{t('this method owns the next create_weights call', '下一步由这个方法调用 create_weights')}</text>
                {/if}
              </g>
            {:else}
              <text x={panelXs[i] + 10} y={routePanelTop + (phone ? 63 : 82)} class="tag">{t('method: pending', '方法：等待')}</text>
            {/if}
          </g>
        {/each}
        <g data-record="routing-final" data-mech="routing-handoff" data-state={phase === FINAL_PHASE ? 'complete' : 'waiting'}
          data-values={`linearMethod=${phase >= 2 ? 'Fp8LinearMethod' : 'pending'};moeMethod=${phase >= 3 ? 'W4AFp8MoEMethod' : 'pending'};next=create_weights`}></g>
      {:else if step === 2}
        {#if !phone}
          <text x="360" y="52" text-anchor="middle" class="tag">{t('scale = multiplier for quantized values · group = 128 weights sharing one scale', 'scale = 还原量化值的乘数 · 每组 128 个权重共享一个 scale')}</text>
          <text x="360" y="72" text-anchor="middle" class="tag">{t('torch.empty = storage without loaded values · zeros/ones = initial placeholder values · float32 = 32 bits per scale', 'torch.empty = 只有存储、没有加载值 · zeros/ones = 初始占位值 · float32 = 每 scale 32 位')}</text>
          <text x="360" y="94" text-anchor="middle" class="legend">{#if phase >= 1 && phase <= 6}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>
        {:else}
          <text x="150" y="40" text-anchor="middle" class="tag">{t('scale = restore multiplier · group = 128 weights', 'scale = 还原乘数 · 组 = 128 个权重')}</text>
          <text x="150" y="58" text-anchor="middle" class="tag">{t('empty = slot only · float32 = 32-bit scales', 'empty = 只有槽 · float32 = 每 scale 32 位')}</text>
          <text x="150" y="76" text-anchor="middle" class="legend">{#if phase >= 1 && phase <= 6}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>
        {/if}

        <rect x={phone ? 8 : 20} y={createMethodTop} width={phone ? 284 : 680} height={phone ? 28 : 48} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <g data-record="create-method" data-mech="selected-create-method" data-state="complete"
          data-values={`method=W4AFp8MoEMethod.create_weights;E=${W4AFP8_E};H=${W4AFP8_H};I=${W4AFP8_I};group=${W4AFP8_GROUP_SIZE}`}>
          <text x={phone ? 18 : 30} y={createMethodTop + (phone ? 10 : 18)} class="slab strong small">W4AFp8MoEMethod.create_weights</text>
          <text x={phone ? 18 : 30} y={createMethodTop + (phone ? 25 : 36)} class="tag">{phone
            ? t(`Step 2 method · E=2 H=256 I=128 group=${W4AFP8_GROUP_SIZE}`, `第 2 步方法 · E=2 H=256 I=128 组=${W4AFP8_GROUP_SIZE}`)
            : t(`selected in Step 2 · E=${W4AFP8_E}, H=${W4AFP8_H}, I=${W4AFP8_I}, group=${W4AFP8_GROUP_SIZE} · before model.load_weights`, `第 2 步选中 · E=${W4AFP8_E}、H=${W4AFP8_H}、I=${W4AFP8_I}、组=${W4AFP8_GROUP_SIZE} · 在 model.load_weights 之前`)}</text>
        </g>

        {#each CREATE_GROUPS as group, i}
          <rect x={panelXs[i]} y={createPanelTop} width={panelWidth} height={createPanelHeight} rx="12" fill="var(--bg)"
            stroke={group.records.some((record) => record.at === phase) ? 'var(--accent)' : 'var(--line)'} />
          {#each group.records as record, j}
            {@const name = `${group.id}_${record.suffix}`}
            {@const rowY = createPanelTop + (phone ? 12 : 16) + j * createRowGap}
            <g data-record={name} data-mech="create-weight-parameter" data-state={routeState(record.at)} data-values={createValues(record)}
              class:current-field={phase === record.at}>
              <text x={panelXs[i] + 10} y={rowY} class={phone && record.suffix !== 'weight' ? 'tag strong' : 'mono strong'}>{name}</text>
              {#if phase >= record.at}
                <g transition:fade>
                  <text x={panelXs[i] + 10} y={rowY + (phone ? 13 : 16)} class="mono">{record.initializer} · {record.dtype}</text>
                  <text x={panelXs[i] + 10} y={rowY + (phone ? 26 : 32)} class={phone ? 'tag' : 'mono'}>{record.shape}{phone && t(record.phoneDetailEn, record.phoneDetailZh) ? ` · ${t(record.phoneDetailEn, record.phoneDetailZh)}` : ''}</text>
                  {#if !phone}<text x={panelXs[i] + 10} y={rowY + 48} class="tag">{t(record.derivationEn, record.derivationZh)}</text>{/if}
                </g>
              {:else}
                <text x={panelXs[i] + 10} y={rowY + (phone ? 13 : 16)} class="tag">{t('registered: pending', '注册：等待')}</text>
              {/if}
            </g>
          {/each}
        {/each}
        <g data-record="create-final" data-mech="create-handoff" data-state={phase === FINAL_PHASE ? 'complete' : 'waiting'}
          data-values={`registered=6;checkpointLoaded=false;next=model.load_weights`}></g>
      {:else if step === 3}
        {#if !phone}
          <text x="360" y="52" text-anchor="middle" class="tag">{t('interleave = reorder the same scale values · group = weights sharing one scale', 'interleave = 重排同一批 scale · group = 共享一个 scale 的权重')}</text>
          <text x="360" y="72" text-anchor="middle" class="tag">{t('BF16 = 16 bits per scale · loading fills values; it does not pack weights again', 'BF16 = 每 scale 16 位 · 加载只填值，不重新打包权重')}</text>
          <text x="360" y="94" text-anchor="middle" class="legend">{#if phase >= 1 && phase <= 3}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>
        {:else}
          <text x="150" y="40" text-anchor="middle" class="tag">{t('interleave: rows → groups · same values', 'interleave：行 → 组 · 数值不变')}</text>
          <text x="150" y="58" text-anchor="middle" class="tag">{t('BF16 16 bits · no weight repacking', 'BF16 16 位 · 权重不重新打包')}</text>
          <text x="150" y="76" text-anchor="middle" class="legend">{#if phase >= 1 && phase <= 3}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>
        {/if}

        <rect x={phone ? 8 : 20} y={createMethodTop} width={phone ? 284 : 680} height={phone ? 28 : 48} rx="12" fill="var(--bg)"
          stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
        <g data-record="load-weights" data-mech="model-load-weights" data-state={routeState(1)}
          data-values={phase < 1 ? 'checkpointLoaded=false;parameters=6;packedWeightShapes=unchanged' : 'checkpointLoaded=true;parameters=6;packedWeightShapes=unchanged'}
          class:current-field={phase === 1}>
          <text x={phone ? 18 : 30} y={createMethodTop + (phone ? 10 : 18)} class="slab strong small">model.load_weights</text>
          {#if phase >= 1}
            <text x={phone ? 18 : 30} y={createMethodTop + (phone ? 25 : 36)} class="tag">{phone
              ? t('6 parameters loaded · weights stay int8', '6 个参数已装入 · 权重仍为 int8')
              : t('6 parameters loaded · w13_weight and w2_weight stay int8 with Step 1 shapes', '6 个参数已装入 · w13_weight、w2_weight 仍为第 1 步形状的 int8')}</text>
          {:else}
            <text x={phone ? 18 : 30} y={createMethodTop + (phone ? 25 : 36)} class="tag">{t('Step 3 slots · checkpoint values pending', '第 3 步的槽 · 等待 checkpoint 值')}</text>
          {/if}
        </g>

        <rect x={panelXs[0]} y={createPanelTop} width={panelWidth} height={createPanelHeight} rx="12" fill="var(--bg)"
          stroke={phase === 2 || phase === 3 ? 'var(--accent)' : 'var(--line)'} />
        <text x={panelXs[0] + 10} y={createPanelTop + (phone ? 12 : 16)} class="slab strong small">{phone ? t('WEIGHT SCALES', '权重 scale') : t('WEIGHT SCALES · rows → groups', '权重 SCALE · 行 → 组')}</text>
        <g data-record="process-w13-weight-scale" data-mech="interleave-weight-scale" data-state={routeState(2)} data-values={processWeightValues('w13')}
          class:current-field={phase === 2}>
          <text x={panelXs[0] + 10} y={processRow1} class={phone ? 'tag strong' : 'mono strong'}>w13_weight_scale_inv</text>
          <text x={panelXs[0] + 10} y={processRow1 + (phone ? 13 : 16)} class={phone ? 'tag' : 'mono'}>float32 {processShapes.w13Before}</text>
          {#if phase >= 2}
            <text x={panelXs[0] + 10} y={processRow1 + (phone ? 26 : 32)} class={phone ? 'tag' : 'mono'} transition:fade>→ BF16 {processShapes.w13After}</text>
          {:else}
            <text x={panelXs[0] + 10} y={processRow1 + (phone ? 26 : 32)} class="tag">{t('process: pending', '等待处理')}</text>
          {/if}
          {#if phase >= 1}
            <text x={panelXs[0] + 10} y={processRow1 + (phone ? 39 : 48)} class="tag">{phase >= 2
              ? (phone ? `1,2|3,4 → 1,3|2,4` : `rows ${interleaveBeforeText} → groups ${interleaveAfterText}`)
              : (phone ? `rows 1,2|3,4` : `rows ${interleaveBeforeText} · before interleave`)}</text>
          {/if}
        </g>
        <g data-record="process-w2-weight-scale" data-mech="interleave-weight-scale" data-state={routeState(3)} data-values={processWeightValues('w2')}
          class:current-field={phase === 3}>
          <text x={panelXs[0] + 10} y={processRow2} class={phone ? 'tag strong' : 'mono strong'}>w2_weight_scale_inv</text>
          <text x={panelXs[0] + 10} y={processRow2 + (phone ? 13 : 16)} class={phone ? 'tag' : 'mono'}>float32 {processShapes.w2Before}</text>
          {#if phase >= 3}
            <g transition:fade>
              <text x={panelXs[0] + 10} y={processRow2 + (phone ? 26 : 32)} class={phone ? 'tag' : 'mono'}>→ BF16 {processShapes.w2After}</text>
              <text x={panelXs[0] + 10} y={processRow2 + (phone ? 39 : 48)} class="tag">{t('one group → same row order', '一个 group → 行序不变')}</text>
            </g>
          {:else}
            <text x={panelXs[0] + 10} y={processRow2 + (phone ? 26 : 32)} class="tag">{t('process: pending', '等待处理')}</text>
          {/if}
        </g>

        <rect x={panelXs[1]} y={createPanelTop} width={panelWidth} height={createPanelHeight} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={panelXs[1] + 10} y={createPanelTop + (phone ? 12 : 16)} class="slab strong small">{phone ? t('PACKED WEIGHTS', '打包权重') : t('PACKED WEIGHTS · loaded once, never repacked here', '打包权重 · 只装入，不在此重新打包')}</text>
        {#each W4AFP8_TENSORS as tensor, i}
          {@const rowY = i === 0 ? processRow1 : processRow2}
          <g data-record={`loaded-${tensor.id}-weight`} data-mech="packed-weight-loading" data-state={phase < 1 ? 'waiting' : 'complete'}
            data-values={`checkpointLoaded=${phase >= 1};dtype=int8;shape=${shape(tensor.packedShape)};repacked=false`}>
            <text x={panelXs[1] + 10} y={rowY} class="mono strong">{tensor.id}_weight</text>
            <text x={panelXs[1] + 10} y={rowY + (phone ? 13 : 16)} class={phone ? 'tag' : 'mono'}>int8 {shape(tensor.packedShape)}</text>
            <text x={panelXs[1] + 10} y={rowY + (phone ? 26 : 32)} class="tag">{phase >= 1
              ? (phone ? t('loaded · no repack', '已装入 · 不重打包') : t('values loaded · no post-load repacking', '值已装入 · 后处理不重新打包'))
              : t('values: pending', '等待加载')}</text>
          </g>
        {/each}
        <g data-record="process-final" data-mech="process-handoff" data-state={phase === FINAL_PHASE ? 'complete' : 'waiting'}
          data-values={`checkpointLoaded=${phase >= 1};packedWeights=int8;preparedScales=${phase === FINAL_PHASE ? 2 : 'pending'};next=input-scales`}></g>
      {:else if step === 4}
        {#if !phone}
          <text x="360" y="52" text-anchor="middle" class="tag">{t('max = largest value across the whole input-scale tensor', 'max = 整个输入 scale 张量里的最大值')}</text>
          <text x="360" y="72" text-anchor="middle" class="tag">{t('FP32 = 32 bits per scale · output shape [1] = one value per input tensor', 'FP32 = 每 scale 32 位 · 输出形状 [1] = 每个输入张量一个值')}</text>
          <text x="360" y="94" text-anchor="middle" class="legend">{#if phase >= 1 && phase <= 2}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>
        {:else}
          <text x="150" y="40" text-anchor="middle" class="tag">{t('max = largest of all scales', 'max = 全张量最大值')}</text>
          <text x="150" y="58" text-anchor="middle" class="tag">{t('FP32 32 bits · [1] = one value', 'FP32 32 位 · [1] = 一个值')}</text>
          <text x="150" y="76" text-anchor="middle" class="legend">{#if phase >= 1 && phase <= 2}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>
        {/if}
        <rect x={phone ? 8 : 20} y={createMethodTop} width={phone ? 284 : 680} height={phone ? 28 : 48} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <g data-record="input-step-context" data-state="complete" data-values="checkpointLoaded=true;weightScalesPrepared=2;next=input-scale-max">
          <text x={phone ? 18 : 30} y={createMethodTop + (phone ? 10 : 18)} class="slab strong small">{t('STEP 4 · LOAD + WEIGHT SCALES COMPLETE', '第 4 步 · 加载和权重 scale 已完成')}</text>
          <text x={phone ? 18 : 30} y={createMethodTop + (phone ? 25 : 36)} class="tag">{phone
            ? t('2 inputs loaded · weights unchanged', '两个输入已装入 · 权重不变')
            : t('two loaded input-scale tensors · packed weights unchanged', '两个输入 scale 张量已装入 · 打包权重不变')}</text>
        </g>
        {#each INPUT_PROCESS_RECORDS as record, i}
          <rect x={panelXs[i]} y={createPanelTop} width={panelWidth} height={createPanelHeight} rx="12" fill="var(--bg)"
            stroke={phase === record.at ? 'var(--accent)' : 'var(--line)'} />
          <text x={panelXs[i] + 10} y={createPanelTop + (phone ? 12 : 16)} class="slab strong small">{phone ? t('INPUT · max', '输入 · 最大值') : t('LOADED INPUT · whole-tensor max', '已装入输入 · 全张量最大值')}</text>
          <g data-record={`process-${record.id}-input-scale`} data-mech="max-input-scale" data-state={routeState(record.at)} data-values={processInputValues(record.id)}
            class:current-field={phase === record.at}>
            <text x={panelXs[i] + 10} y={inputRow} class={phone ? 'tag strong' : 'mono strong'}>{record.id}_input_scale</text>
            <text x={panelXs[i] + 10} y={inputRow + (phone ? 13 : 16)} class={phone ? 'tag' : 'mono'}>loaded {record.beforeShape}</text>
            <text x={panelXs[i] + 10} y={inputRow + (phone ? 26 : 32)} class={phone ? 'tag' : 'mono'}>{phone
              ? (record.id === 'w13' ? shortMatrixText(record.example.values) : w2InputText.replaceAll('0.', '.'))
              : (record.id === 'w13' ? w13InputText : w2InputText)}</text>
            {#if phase >= record.at}
              <g transition:fade>
                <text x={panelXs[i] + 10} y={inputRow + (phone ? 39 : 48)} class="mono">max = {record.example.max}</text>
                <text x={panelXs[i] + 10} y={inputRow + (phone ? 52 : 64)} class="mono">→ FP32 [{record.example.max}]</text>
              </g>
            {:else}
              <text x={panelXs[i] + 10} y={inputRow + (phone ? 39 : 48)} class="tag">{t('max: pending', '等待最大值')}</text>
            {/if}
          </g>
        {/each}
        <g data-record="input-process-final" data-mech="input-process-handoff" data-state={phase === FINAL_PHASE ? 'complete' : 'waiting'}
          data-values={`checkpointLoaded=true;packedWeights=int8;preparedScales=${phase === FINAL_PHASE ? 4 : 'pending'};next=apply`}></g>
      {:else if step === 5}
        {#if !phone}
          <text x="360" y="52" text-anchor="middle" class="tag">{t('GEMM = matrix multiplication · CUTLASS = the GPU library called here', 'GEMM = 矩阵乘法 · CUTLASS = 这里调用的 GPU 库')}</text>
          <text x="360" y="72" text-anchor="middle" class="tag">{t('topk_ids chooses experts · topk_weights combines rows · SiLU(gate) × up joins the projections', 'topk_ids 选 expert · topk_weights 合成行 · SiLU(gate) × up 连接两个投影')}</text>
          <text x="360" y="94" text-anchor="middle" class="legend">{#if phase >= 1 && phase < FINAL_PHASE}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>
        {:else}
          <text x="150" y="40" text-anchor="middle" class="tag">{t('GEMM = matrix multiply · CUTLASS = GPU library', 'GEMM = 矩阵乘法 · CUTLASS = GPU 库')}</text>
          <text x="150" y="58" text-anchor="middle" class="tag">{t('SiLU(gate)×up · ids pick · weights combine', 'SiLU(gate)×up · 编号选 expert · 权重合成')}</text>
          <text x="150" y="76" text-anchor="middle" class="legend">{#if phase >= 1 && phase < FINAL_PHASE}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>
        {/if}

        <rect x={phone ? 8 : 20} y={createMethodTop} width={phone ? 284 : 680} height={phone ? 28 : 48} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <g data-record="apply-context" data-state="complete" data-values="previousStep=5;preparedTensors=6">
          <text x={phone ? 18 : 30} y={createMethodTop + (phone ? 10 : 18)} class="slab strong small">{t('STEP 5 · SIX PREPARED TENSORS', '第 5 步 · 六份备好的张量')}</text>
          <text x={phone ? 18 : 30} y={createMethodTop + (phone ? 25 : 36)} class="tag">{phone
            ? t('2 weights + 2 BF16 scales + FP32 .75,.5', '两个权重 + 两个 BF16 scale + FP32 .75,.5')
            : t('two packed weights + two BF16 weight scales + FP32 input scales [0.75], [0.5]', '两个打包权重 + 两个 BF16 权重 scale + FP32 输入 scale [0.75]、[0.5]')}</text>
        </g>

        <rect x={applyXs[0]} y={createPanelTop} width={applyWidths[0]} height={applyPanelHeight} rx="12" fill="var(--bg)"
          stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
        <g data-record="apply-input" data-mech="standard-dispatch-input" data-state={routeState(1)} data-values={applyInputValues}
          class:current-field={phase === 1}>
          {#if phone}
            <text x={applyXs[0] + 10} y="136" class="tag strong">Standard</text>
            <text x={applyXs[0] + 10} y="150" class="tag strong">DispatchOutput</text>
          {:else}
            <text x={applyXs[0] + 10} y={createPanelTop + 16} class="slab strong small">StandardDispatchOutput</text>
          {/if}
          {#if phase >= 1}
            <g transition:fade>
              {#if phone}
                <text x={applyXs[0] + 10} y="166" class="tag">x BF16 {shape(W4AFP8_APPLY_EXAMPLE.inputShape)}</text>
                <text x={applyXs[0] + 10} y="178" class="tag">x0..2=[1,0,-1]</text>
                <text x={applyXs[0] + 10} y="190" class="tag">topk_ids=[0,1]</text>
                <text x={applyXs[0] + 10} y="202" class="tag">weights=[.25,.75]</text>
              {:else}
                <text x={applyXs[0] + 10} y="210" class="mono">x: BF16 {shape(W4AFP8_APPLY_EXAMPLE.inputShape)}</text>
                <text x={applyXs[0] + 10} y="226" class="tag">x[0..2]=[1,0,-1] · all other values 0</text>
                <text x={applyXs[0] + 10} y="244" class="mono">topk_ids=[0,1]</text>
                <text x={applyXs[0] + 10} y="260" class="mono">topk_weights=[0.25,0.75]</text>
              {/if}
            </g>
          {:else}
            <text x={applyXs[0] + 10} y={createPanelTop + 42} class="tag">{t('input: pending', '输入：等待')}</text>
          {/if}
        </g>
        <g data-record="apply-prepared" data-state="complete" data-values="packedWeights=2;weightScales=2;inputScaleMax=0.75,0.5">
          <text x={applyXs[0] + 10} y={phone ? 232 : 282} class="slab strong small">{phone ? t('6 TENSORS', '六份张量') : t('6 PREPARED TENSORS', '六份备好的张量')}</text>
          {#if phone}
            <text x={applyXs[0] + 10} y="250" class="tag">w13,w2: int8</text>
            <text x={applyXs[0] + 10} y="264" class="tag">w scales: BF16</text>
            <text x={applyXs[0] + 10} y="278" class="tag">in: FP32 .75,.5</text>
          {:else}
            <text x={applyXs[0] + 10} y="300" class="mono">w13_weight int8 [2,256,128]</text>
            <text x={applyXs[0] + 10} y="316" class="mono">w2_weight int8 [2,256,64]</text>
            <text x={applyXs[0] + 10} y="334" class="tag">w13/w2 weight scales: BF16, prepared</text>
            <text x={applyXs[0] + 10} y="350" class="tag">w13/w2 input scales: FP32 [0.75], [0.5]</text>
          {/if}
        </g>

        <rect x={applyXs[1]} y={createPanelTop} width={applyWidths[1]} height={applyPanelHeight} rx="12" fill="var(--bg)"
          stroke={APPLY_OPERATIONS.some((operation) => operation.at === phase) ? 'var(--accent)' : 'var(--line)'} />
        <text x={applyXs[1] + 10} y={createPanelTop + (phone ? 12 : 16)} class="slab strong small">{t('CUTLASS PIPELINE', 'CUTLASS 计算流程')}</text>
        {#each APPLY_OPERATIONS as operation, i}
          <g data-record={operation.id} data-mech="cutlass-apply-operation" data-state={routeState(operation.at)}
            data-values={applyOperationValues(operation)} class:current-field={phase === operation.at}>
            {#if phase >= operation.at}
              <g transition:fade>
                <text x={applyXs[1] + 10} y={applyOperationYs[i]} class={phone ? 'tag' : 'mono strong'}>{phone ? t(operation.phoneEn, operation.phoneZh) : t(operation.titleEn, operation.titleZh)}</text>
                {#if !phone}
                  {#if operation.detailEn}<text x={applyXs[1] + 10} y={applyOperationYs[i] + 14} class="tag">{t(operation.detailEn, operation.detailZh)}</text>{/if}
                  {#if operation.extraEn}<text x={applyXs[1] + 10} y={applyOperationYs[i] + (operation.detailEn ? 30 : 16)} class="tag">{t(operation.extraEn, operation.extraZh)}</text>{/if}
                {:else if operation.phoneExtraEn}
                  <text x={applyXs[1] + 10} y={applyOperationYs[i] + 12} class="tag">{t(operation.phoneExtraEn, operation.phoneExtraZh)}</text>
                {/if}
              </g>
            {/if}
          </g>
        {/each}
        {#if phase >= 7}
          <text x={applyXs[1] + 10} y={phone ? 268 : 374} class={phone ? 'tag' : 'mono'} transition:fade>StandardCombineInput</text>
        {/if}
        {#if phase === FINAL_PHASE}
          <g data-record="apply-consumer" data-mech="standard-dispatcher-combine" data-state="complete"
            data-values="input=StandardCombineInput;consumer=StandardDispatcher.combine;result=hiddenStates" transition:fade>
            <text x={applyXs[1] + 10} y={phone ? 280 : 390} class={phone ? 'tag' : 'mono'}>{phone ? '→ StandardDispatcher.combine' : '→ StandardDispatcher.combine → hidden states'}</text>
          </g>
        {/if}
        <g data-record="apply-final" data-mech="apply-handoff" data-state={phase === FINAL_PHASE ? 'complete' : 'waiting'}
          data-values={`outputShape=${shape(W4AFP8_APPLY_EXAMPLE.outputShape)};consumer=StandardDispatcher.combine;result=hiddenStates`}></g>
      {:else}
        <g data-record="recap-layer" data-mech="same-layer-progress" data-state={phase === FINAL_PHASE ? 'complete' : 'current'} data-values={recapLayerValues}>
          <text x="150" y="42" text-anchor="middle" class="tag">{phone
            ? t(`mlp.experts · same layer · ${Math.min(phase + 1, 6)}/6${phase === FINAL_PHASE ? ' · done' : ''}`, `mlp.experts · 同一层 · ${Math.min(phase + 1, 6)}/6${phase === FINAL_PHASE ? ' · 完成' : ''}`)
            : ''}</text>
          {#if !phone}
            <text x="360" y="52" text-anchor="middle" class="tag">{t(`mlp.experts · the same constructed layer · ${Math.min(phase + 1, 6)} of 6 results${phase === FINAL_PHASE ? ' · complete' : ''}`, `mlp.experts · 同一个构造层 · ${Math.min(phase + 1, 6)}/6 个结果${phase === FINAL_PHASE ? ' · 完成' : ''}`)}</text>
            <text x="360" y="72" text-anchor="middle" class="tag">{t('Each numbered card keeps its output for the next card.', '每张编号卡把自己的结果留给下一张。')}</text>
          {/if}
        </g>
        <text x={phone ? 150 : 360} y={phone ? 64 : 94} text-anchor="middle" class="legend">{#if phase < FINAL_PHASE}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>

        {#each RECAP_CARDS as card, i}
          {@const x = phone ? 8 + (i % 2) * 146 : 20 + (i % 3) * 235}
          {@const y = phone ? 88 + Math.floor(i / 2) * 58 : 116 + Math.floor(i / 3) * 108}
          {@const width = phone ? 138 : 210}
          {@const height = phone ? 52 : 92}
          <rect x={x} y={y} width={width} height={height} rx="10" fill="var(--bg)" stroke={phase === card.at && phase < FINAL_PHASE ? 'var(--accent)' : 'var(--line)'} />
          <g data-record={card.id} data-mech="same-layer-result" data-state={recapCardState(card.at)} data-values={recapCardValues(card)}
            class:current-field={phase === card.at && phase < FINAL_PHASE}>
            <text x={x + 10} y={y + (phone ? 11 : 16)} class={phone ? 'tag strong' : 'slab strong small'}>{phone ? card.phoneTitle : `${i + 1} · ${t(card.titleEn, card.titleZh)}`}</text>
            {#if phase >= card.at}
              <g transition:fade>
                {#if phone}
                  {#each card.phoneLines as line, j}
                    <text x={x + 10} y={y + 23 + j * 12} class="tag">{t(line[0], line[1])}</text>
                  {/each}
                {:else}
                  {#each card.lines as line, j}
                    <text x={x + 10} y={y + 36 + j * 18} class="tag">{t(line[0], line[1])}</text>
                  {/each}
                {/if}
              </g>
            {:else}
              <text x={x + 10} y={y + (phone ? 25 : 36)} class="tag">{t(`Step ${i + 1} result: pending`, `第 ${i + 1} 步结果：等待`)}</text>
            {/if}
          </g>
        {/each}
        {#if phase === FINAL_PHASE}
          <g data-record="recap-final" data-mech="same-layer-consumer" data-state="complete"
            data-values="packedKiB=96;preparedTensors=6;outputShape=[1,256];input=StandardCombineInput;consumer=StandardDispatcher.combine;result=modelForward" transition:fade>
            {#if phone}
              <text x="150" y="272" text-anchor="middle" class="tag">StandardCombineInput → StandardDispatcher.combine</text>
              <text x="150" y="286" text-anchor="middle" class="tag">→ BF16 [1,256] hidden states → {t('model', '模型')}</text>
            {:else}
              <text x="360" y="350" text-anchor="middle" class="mono">{t('six tensors: 96 KiB packed weights + four scales → apply', '六份张量：96 KiB 打包权重 + 四个 scale → apply')}</text>
              <text x="360" y="370" text-anchor="middle" class="tag">{t('StandardCombineInput → StandardDispatcher.combine → BF16 [1,256] hidden states → model forward', 'StandardCombineInput → StandardDispatcher.combine → BF16 [1,256] hidden states → 模型前向路径')}</text>
            {/if}
          </g>
        {:else}
          <g data-record="recap-final" data-mech="same-layer-consumer" data-state="waiting" data-values="consumer=pending"></g>
        {/if}
      {/if}

      {#if !phone}<text x={W / 2} y={mapStart} text-anchor="middle" class="boxtitle">{t('SEVEN-STEP MAP', '七步地图')}</text>{/if}

      {#if !phone || (step !== 5 && step !== 6)}
        {#each ROADMAP as entry, i}
          {@const column = phone ? i : i % 2}
          {@const row = phone ? 0 : Math.floor(i / 2)}
          <g data-record={`roadmap-${entry.id}`} data-state={i <= step ? 'implemented' : 'planned'} data-values={`step=${i + 1};status=${i <= step ? 'implemented' : 'planned'}`}>
            <text x={phone ? 2 + column * 43 : 45 + column * 350} y={mapStart + (phone ? 0 : 14 + row * mapGap)} class="tag">{phone ? roadmapPhoneText(entry) : roadmapText(entry)}</text>
          </g>
        {/each}
      {/if}
      {#if step === 0}<g data-record="allocation-final" data-mech="final-account" data-state={phase === FINAL_PHASE ? 'complete' : 'waiting'} data-values={`savedBytes=${W4AFP8_TOTAL.savedBytes};savedShare=${W4AFP8_TOTAL.savedShare};ratioSource=Ch10.1,6;next=config-routing`}></g>{/if}

      {#if step === 0}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone
          ? t('E2 H256 I128 TP1 EP1 · constructed payload · no GPU ran', '构造 E2 H256 I128 · TP1 EP1 · 只算负载 · 未运行 GPU')
          : t('constructed E=2, H=256, I=128, TP=1, EP=1 · weight payload only · no model or GPU ran', '构造 E=2、H=256、I=128、TP=1、EP=1 · 只算权重负载 · 未运行模型或 GPU')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone
          ? t('Ch. 10 Steps 1 and 6 · SGLang 09cd930', 'Ch. 10 Steps 1、6 · SGLang 09cd930')
          : t('SGLang 09cd930 · scales, metadata, latency, VRAM and accuracy outside this step', 'SGLang 09cd930 · scale、元数据、延迟、显存和精度不在本步')}</text>
      {:else if step === 1}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone
          ? t('two layer types only · no allocation ran', '只演两类层 · 未分配权重')
          : t('LinearBase + FusedMoE only · other routing branches not drawn', '只演 LinearBase + FusedMoE · 其他路由分支未画')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone
          ? t('SGLang 09cd930 · no model or GPU ran', 'SGLang 09cd930 · 未运行模型或 GPU')
          : t('SGLang 09cd930 · constructed prefixes · no model, weights or GPU ran', 'SGLang 09cd930 · 构造 prefix · 未运行模型、权重或 GPU')}</text>
      {:else if step === 2}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone
          ? t('E2 H256 I128 group128 · no checkpoint loaded', 'E2 H256 I128 组128 · 未加载 checkpoint')
          : t('E=2, H=256, I=128, group=128 · strides, offsets and problem sizes not drawn', 'E=2、H=256、I=128、组=128 · 未画 stride、offset 和 problem size')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone
          ? t('SGLang 09cd930 · no checkpoint or GPU ran', 'SGLang 09cd930 · 未加载 checkpoint 或运行 GPU')
          : t('SGLang 09cd930 · no checkpoint, model or GPU ran', 'SGLang 09cd930 · 未运行 checkpoint、模型或 GPU')}</text>
      {:else if step === 5 || step === 6}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone
          ? t('constructed · SGLang 09cd930 · no GPU ran', '构造值 · SGLang 09cd930 · 未运行 GPU')
          : t('constructed checkpoint values · standard MoE only · no checkpoint, model, kernel or GPU ran', '构造 checkpoint 值 · 只讲标准 MoE · 未读取 checkpoint、运行模型、kernel 或 GPU')}</text>
        {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('dispatcher setup not drawn · no numeric hidden-state result', '未画 dispatcher 设置 · 没有 hidden states 数值结果')}</text>{/if}
      {:else}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone
          ? t('constructed values · no real checkpoint ran', '构造值 · 未读取真实 checkpoint')
          : t('constructed checkpoint values · standard MoE only · dispatcher setup not drawn', '构造 checkpoint 值 · 只讲标准 MoE · 未画 dispatcher 设置')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone
          ? t('SGLang 09cd930 · no model or GPU ran', 'SGLang 09cd930 · 未运行模型或 GPU')
          : t('SGLang 09cd930 · no checkpoint, model, kernel or GPU ran', 'SGLang 09cd930 · 未读取 checkpoint、运行模型、kernel 或 GPU')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} {caption} {captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .current-field > rect, .current-field text { stroke: var(--accent); fill: var(--accent); }
  @media (max-width: 600px) {
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
