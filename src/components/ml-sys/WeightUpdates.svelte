<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { UPDATE_DEBUG_BF16_BYTES, UPDATE_DEBUG_WEIGHT_GB, UPDATE_DEBUG_INITIAL_S, UPDATE_DEBUG_INNER_S, UPDATE_DEBUG_OUTER_S, UPDATE_GROUP_SIZE_TP_ONE, UPDATE_GROUP_SIZE_TP_TWO, UPDATE_BROADCAST_TENSOR, UPDATE_BROADCAST_SHARDS, UPDATE_BROADCAST_TEXT, UPDATE_EXAMPLE_FULL_ROWS, UPDATE_EXAMPLE_FULL_COLS, UPDATE_EXAMPLE_FSDP_TP, UPDATE_EXAMPLE_FSDP_ROWS, UPDATE_EXAMPLE_FULL_ELEMENTS, UPDATE_DEBUG_SLEEP_COUNT, UPDATE_DEBUG_SLEEP_MS, UPDATE_DEBUG_SLEEP_TOTAL_MS, UPDATE_DEBUG_OUTER_MS, UPDATE_DEBUG_INNER_MS, UPDATE_DEBUG_OTHER_MS, UPDATE_DEBUG_NO_SLEEP_S, UPDATE_DEBUG_WARMUP_1B_S, UPDATE_DEBUG_WARMUP_8B_S, UPDATE_DEBUG_SAVED_S, UPDATE_DEBUG_SPEEDUP, UPDATE_DEBUG_YARDSTICK_MS, UPDATE_DEBUG_FULL_YARDSTICK_RATIO, UPDATE_DEBUG_SLEEP_CALLS } from '../../ml-sys/numbers';

  type Tone = 'plain' | 'blue' | 'orange';
  type MobileItem = { title: string; titleZh: string; body: string; bodyZh: string; body2?: string; body2Zh?: string; tone: Tone };
  type Step = {
    caption: string; captionZh: string; title: string; titleZh: string; subtitle: string; subtitleZh: string;
    foot: string; footZh: string; foot2?: string; foot2Zh?: string;
    mobileTitle?: string; mobileTitleZh?: string; mobileSubtitle?: string; mobileSubtitleZh?: string; mobileFoot?: string; mobileFootZh?: string;
    mobileArrows?: boolean;
    mobile: MobileItem[]; formulas: { en: string; zh: string }[];
  };

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const fill = (tone: Tone) => tone === 'blue' ? 'var(--accent-soft)' : tone === 'orange' ? 'var(--gen-soft)' : 'var(--bg)';
  const stroke = (tone: Tone) => tone === 'blue' ? 'var(--accent)' : tone === 'orange' ? 'var(--gen)' : 'var(--line)';
  const steps: Step[] = [{
    caption: `A 1B bf16 model has about ${UPDATE_DEBUG_WEIGHT_GB} GB of weights. One debug run took ${UPDATE_DEBUG_INITIAL_S} seconds to update them.`,
    captionZh: `1B bf16 模型约有 ${UPDATE_DEBUG_WEIGHT_GB} GB 权重。一次调试中，完整更新花了 ${UPDATE_DEBUG_INITIAL_S} 秒。`,
    title: 'One q_proj tensor: model code vs whole call', titleZh: '一个 q_proj 张量：模型代码与整个调用',
    subtitle: 'weight update = replace the rollout model\'s old number tables after training', subtitleZh: '权重更新 = 训练后换掉 rollout 模型里的旧数字表',
    foot: 'One author\'s distributed-update debug log; not a disk-versus-direct benchmark.', footZh: '一位作者的 distributed 更新调试记录，不是磁盘与直传的对比实验。',
    mobileTitle: 'q_proj: model code vs whole call', mobileTitleZh: 'q_proj：模型代码与整个调用',
    mobileSubtitle: 'weight update = replace old weights', mobileSubtitleZh: '权重更新 = 换掉旧数字表',
    mobileFoot: 'Debug log; not a transport comparison.', mobileFootZh: '调试记录，不是传输对照实验。',
    mobile: [
      { title: 'TRAINING · WEIGHTS v1', titleZh: '训练端 · 权重 v1', body: 'new number tables', bodyZh: '新的数字表', tone: 'orange' },
      { title: 'WHOLE CALL · UPDATE WEIGHTS', titleZh: '整个调用 · 更新权重', body: 'model code = the inner part', bodyZh: '模型代码本身 = 内部部分', tone: 'orange' },
      { title: 'ROLLOUT WAITS', titleZh: 'ROLLOUT 等待', body: 'use v1 only after the update', bodyZh: '更新完成后才用 v1', tone: 'blue' },
    ],
    formulas: [
      { en: `1 billion values × ${UPDATE_DEBUG_BF16_BYTES} bytes = ${UPDATE_DEBUG_WEIGHT_GB} GB`, zh: `10 亿个数 × 每个 ${UPDATE_DEBUG_BF16_BYTES} 字节 = ${UPDATE_DEBUG_WEIGHT_GB} GB` },
      { en: `2 GB ÷ 3.35 TB/s ≈ ${UPDATE_DEBUG_YARDSTICK_MS.toFixed(1)} ms (HBM)`, zh: `2 GB ÷ 3.35 TB/s ≈ ${UPDATE_DEBUG_YARDSTICK_MS.toFixed(1)} ms（HBM 对照）` },
      { en: `full 1B: ${UPDATE_DEBUG_INITIAL_S} s ≈ ${UPDATE_DEBUG_FULL_YARDSTICK_RATIO.toLocaleString('en-US')} × ${UPDATE_DEBUG_YARDSTICK_MS.toFixed(1)} ms`, zh: `完整 1B：${UPDATE_DEBUG_INITIAL_S} 秒 ≈ ${UPDATE_DEBUG_FULL_YARDSTICK_RATIO.toLocaleString('en-US')} × ${UPDATE_DEBUG_YARDSTICK_MS.toFixed(1)} ms` },
      { en: `q_proj: model code ${UPDATE_DEBUG_INNER_S} s`, zh: `q_proj：模型代码本身 ${UPDATE_DEBUG_INNER_S} 秒` },
      { en: `whole call ${UPDATE_DEBUG_OUTER_S} s`, zh: `整个调用 ${UPDATE_DEBUG_OUTER_S} 秒` },
      { en: '0.033 ÷ 0.001 ≈ 33×, rounded', zh: '0.033 ÷ 0.001 ≈ 33 倍，均为舍入值' },
    ],
  }, {
    caption: "Three routes carry v1 into rollout. The disk route saves and reads a checkpoint, then loads each worker's own part.",
    captionZh: '三条路线把 v1 送进 rollout。磁盘路线存取 checkpoint，再装入各自部分。',
    title: 'Three routes · 1 of 3: save, read, load', titleZh: '三条路线 · 第 1 条：保存、读取、装入',
    subtitle: 'checkpoint = saved weights · each worker loads its own part', subtitleZh: 'checkpoint = 存好的权重 · 每个 worker 装入自己那份',
    foot: 'The three routes are alternatives; disk timing is not supplied.', footZh: '三条路线是三选一；来源没有给出磁盘计时。',
    mobileTitle: '1 of 3 · save, read, load', mobileTitleZh: '第 1 条 · 保存、读取、装入',
    mobileArrows: false,
    mobileSubtitle: 'checkpoint = saved weights', mobileSubtitleZh: 'checkpoint = 存好的权重',
    mobileFoot: 'Choose one route; no disk time is claimed.', mobileFootZh: '三条选一条；不虚构磁盘时间。',
    mobile: [
      { title: 'DISK · CHECKPOINT', titleZh: '磁盘 · CHECKPOINT', body: 'save → read → load own part', bodyZh: '保存 → 读取 → 装入自己那份', body2: 'deployment: co-locate + disaggregated', body2Zh: '部署：co-locate 或 disaggregated', tone: 'blue' },
      { title: '2 · SEND VALUES', titleZh: '2 · 传权重数值', body: 'weight values · Step 3 explains', bodyZh: '权重数值 · 第 3 步展开', body2: 'deployment: disaggregated only', body2Zh: '部署：仅限 disaggregated', tone: 'blue' },
      { title: '3 · SEND LOCATIONS', titleZh: '3 · 传权重位置', body: 'weight locations · Step 4 explains', bodyZh: '权重位置 · 第 4 步展开', body2: 'co-locate: SPMD may intrude', body2Zh: 'co-locate：SPMD 可能要改 rollout', tone: 'blue' },
    ],
    formulas: [
      { en: 'checkpoint = saved weights', zh: 'checkpoint = 存好的权重' },
      { en: 'save → read → load own part', zh: '保存 → 读取 → 装入自己那份' },
      { en: 'co-locate = same resource group', zh: 'co-locate = 同一资源组' },
      { en: 'disaggregated = separate resource groups', zh: 'disaggregated = 不同资源组' },
      { en: 'SPMD = same program on every rank', zh: 'SPMD = 每个 rank 都运行同一程序' },
    ],
  }, {
    caption: 'Training rank 0 broadcasts each full weight tensor. Each inference rank keeps and loads its part.',
    captionZh: '训练 rank 0 广播每个完整张量。推理 rank 留下并装入各自部分。',
    title: 'Three routes · 2 of 3: broadcast values', titleZh: '三条路线 · 第 2 条：广播数值',
    subtitle: 'rank = member number · broadcast = send identical values to every member', subtitleZh: 'rank = 成员编号 · broadcast = 把相同数值发给每个成员',
    foot: `Constructed X = ${UPDATE_BROADCAST_TEXT(UPDATE_BROADCAST_TENSOR)}; the group has 1 training rank plus inference TP ranks.`, footZh: `X = ${UPDATE_BROADCAST_TEXT(UPDATE_BROADCAST_TENSOR)} 是构造值；通信组有 1 个训练 rank 和推理 TP rank。`,
    mobileTitle: '2 of 3 · broadcast', mobileTitleZh: '第 2 条 · 广播数值',
    mobileSubtitle: 'rank = member · broadcast = send to all', mobileSubtitleZh: 'rank = 编号 · broadcast = 全员发送',
    mobileFoot: 'Constructed X · disaggregated only', mobileFootZh: 'X 是构造值 · 仅限 disaggregated',
    mobile: [
      { title: 'TRAINING RANK 0', titleZh: '训练端 RANK 0', body: `X = ${UPDATE_BROADCAST_TEXT(UPDATE_BROADCAST_TENSOR)}`, bodyZh: `X = ${UPDATE_BROADCAST_TEXT(UPDATE_BROADCAST_TENSOR)}`, tone: 'orange' },
      { title: 'INFERENCE RANK 1', titleZh: '推理端 RANK 1', body: 'empty → full X → [1,2]', bodyZh: '空 → 完整 X → [1,2]', tone: 'blue' },
      { title: 'INFERENCE RANK 2', titleZh: '推理端 RANK 2', body: 'empty → full X → [3,4]', bodyZh: '空 → 完整 X → [3,4]', tone: 'blue' },
    ],
    formulas: [
      { en: `X = ${UPDATE_BROADCAST_TEXT(UPDATE_BROADCAST_TENSOR)}`, zh: `X = ${UPDATE_BROADCAST_TEXT(UPDATE_BROADCAST_TENSOR)}` },
      { en: 'rank 1: [1,2] · rank 2: [3,4]', zh: 'rank 1：[1,2] · rank 2：[3,4]' },
      { en: 'empty → full X → own shard → loaded', zh: '空 → 完整 X → 自己的分片 → 已装入' },
      { en: `TP 1 → ${UPDATE_GROUP_SIZE_TP_ONE} ranks · TP 2 → ${UPDATE_GROUP_SIZE_TP_TWO} ranks`, zh: `TP 1 → ${UPDATE_GROUP_SIZE_TP_ONE} 个 rank · TP 2 → ${UPDATE_GROUP_SIZE_TP_TWO} 个 rank` },
    ],
  }, {
    caption: 'The tensor route assembles one full parameter. It sends handles that locate GPU memory, not the parameter\'s bytes.',
    captionZh: 'Tensor 路线先拼出一个完整参数。它发送的是 GPU 内存定位句柄，不是参数字节。',
    title: 'Three routes · 3 of 3: send GPU handles', titleZh: '三条路线 · 第 3 条：发送 GPU 句柄',
    subtitle: 'parameter = one weight table · handle = its GPU location note', subtitleZh: 'parameter = 一张权重表 · handle = 它在 GPU 上的位置便签',
    foot: 'Handles carry no weight bytes; memory-access details are outside this step.', footZh: '句柄不含权重字节；接收方怎样访问那块 GPU 内存，本步不展开。',
    mobileTitle: '3 of 3 · GPU handles', mobileTitleZh: '第 3 条 · GPU 句柄',
    mobileSubtitle: 'handle = tensor location information', mobileSubtitleZh: 'handle = 张量的位置信息',
    mobileFoot: 'Handles have no weight bytes; access details are omitted.', mobileFootZh: '句柄不含权重字节；访问细节本步不展开。',
    mobile: [
      { title: '4 TRAINING PIECES', titleZh: '4 块训练分片', body: '[256, 1024] each', bodyZh: '每块 [256, 1024]', tone: 'orange' },
      { title: 'FULL_TENSOR()', titleZh: 'FULL_TENSOR()', body: 'assemble [1024, 1024]', bodyZh: '拼成 [1024, 1024]', tone: 'orange' },
      { title: 'LOCATION NOTE (HANDLE)', titleZh: '位置便签（HANDLE）', body: 'shape + storage location', bodyZh: '形状 + 存储位置', tone: 'orange' },
      { title: 'SGLANG REBUILDS + LOADS', titleZh: 'SGLANG 重建并装入', body: 'full tensor → keep own part', bodyZh: '完整张量 → 留下自己部分', tone: 'blue' },
    ],
    formulas: [
      { en: `4 × 256 × 1024 = ${UPDATE_EXAMPLE_FULL_ELEMENTS.toLocaleString('en-US')}`, zh: `4 × 256 × 1024 = ${UPDATE_EXAMPLE_FULL_ELEMENTS.toLocaleString('en-US')} 个数` },
      { en: '= the pixels in a 1024×1024 photo', zh: '= 一张 1024×1024 照片的像素数' },
      { en: 'inference TP rank 0 collects notes', zh: '推理 TP rank 0 收拢位置便签' },
    ],
  }, {
    caption: 'Training weights moved off the GPU after training. Slime brings back one bucket, then clears it before the next.',
    captionZh: '训练后，训练权重先移出 GPU。slime 每次拿回一桶，清空后再拿下一桶。',
    title: 'Slime restores one bucket at a time', titleZh: 'slime 每次只恢复一桶权重',
    subtitle: 'bucket = a small group of parameters brought back to the GPU together', subtitleZh: 'bucket = 一起拿回 GPU 处理的一小组参数',
    foot: 'Schematic only: one bucket has fewer parameters; no byte ratio is claimed.', footZh: '示意图只表示一桶参数更少，不按字节比例绘制。',
    mobileTitle: 'One bucket at a time', mobileTitleZh: '每次只处理一桶',
    mobileSubtitle: 'bucket = a small parameter group', mobileSubtitleZh: 'bucket = 一小组参数',
    mobileFoot: 'No bucket size is claimed.', mobileFootZh: '不虚构每桶大小。',
    mobile: [
      { title: 'TRAINING WEIGHTS WAIT', titleZh: '训练权重先等待', body: 'moved off the GPU after training', bodyZh: '训练后已移出 GPU', tone: 'plain' },
      { title: 'UPLOAD BUCKET 1', titleZh: '拿回第 1 桶', body: 'only this small group', bodyZh: '只拿这一小组', tone: 'orange' },
      { title: 'CONVERT BUCKET 1 IN ORDER', titleZh: '按顺序转换第 1 桶', body: 'PP/EP broadcast → TP gather → unpad → HF layout', bodyZh: 'PP/EP broadcast → TP gather → unpad → HF layout', tone: 'orange' },
      { title: 'HANDLES → ray.get → CLEAR', titleZh: 'HANDLES → ray.get → CLEAR', body: 'wait for SGLang before clearing', bodyZh: '等 SGLang 装入后才清空', tone: 'blue' },
    ],
    formulas: [
      { en: 'GPU holds SGLang + one bucket', zh: 'GPU 上是 SGLang + 一桶' },
      { en: 'not SGLang + the whole training model', zh: '不是 SGLang + 整套训练模型' },
      { en: 'PP/EP broadcast → TP gather → unpad → HF layout → handles → ray.get → clear', zh: 'PP/EP broadcast → TP gather → unpad → HF layout → handles → ray.get → clear' },
    ],
  }, {
    caption: 'Generation must not read a half-updated model. The next rollout waits for every parameter and cannot reuse old KV.',
    captionZh: '生成不能读到只更新一半的模型。下一轮要等参数全部更新，也不能复用旧 KV。',
    title: 'Replace one whole version, never a mixture', titleZh: '换成完整的新版本，不能新旧混用',
    subtitle: 'version boundary = generation pauses while any parameter is changing', subtitleZh: '版本边界 = 只要还有参数在变化，生成就暂停',
    foot: 'Slime clears old KV before buckets; verl, another RL framework, flushes on the last parameter.', footZh: 'slime 在分桶前清旧 KV；另一个 RL 框架 verl 在最后参数时清理。',
    mobileTitle: 'No old-and-new mixture', mobileTitleZh: '不能新旧混用',
    mobileSubtitle: 'generation pauses during replacement', mobileSubtitleZh: '替换期间暂停生成',
    mobileFoot: 'Old KV cannot be reused.', mobileFootZh: '旧 KV 也不能复用。',
    mobile: [
      { title: 'ROLLOUT 0 STOPS', titleZh: '第 0 轮停止', body: 'no new generation', bodyZh: '不再生成', tone: 'blue' },
      { title: 'DRAIN ACTIVE REQUESTS', titleZh: '等当前请求结束', body: 'no reader inside the update', bodyZh: '更新时没有读者', tone: 'orange' },
      { title: 'UPDATE EVERY PARAMETER', titleZh: '更新每个参数', body: 'do not reuse KV from v0', bodyZh: '不复用 v0 留下的 KV', tone: 'orange' },
      { title: 'AWAIT COMPLETION', titleZh: '等待全部完成', body: 'on failure, discard the', bodyZh: '失败时，弃用', body2: 'partially updated model', body2Zh: '部分更新的模型', tone: 'orange' },
      { title: 'ROLLOUT 1 USES v1', titleZh: '第 1 轮使用 v1', body: 'one complete version', bodyZh: '完整的同一版本', tone: 'blue' },
    ],
    formulas: [
      { en: 'start after every parameter updates', zh: '每个参数都更新完，才开始' },
      { en: 'never generate with v0 + v1 mixed', zh: '绝不能新旧权重混着生成' },
      { en: 'automatic rollback is not shown', zh: '图中没有自动回滚或崩溃安全保证' },
    ],
  }, {
    caption: 'Removing sleeps leaves a slow first communication. A warm‑up runs it before the measured updates.',
    captionZh: '去掉 sleep 后，首次通信仍然很慢。warm‑up 先做一次通信，再计时更新。',
    title: 'Sleeps, then the first communication', titleZh: '重复 sleep 之后，还有首次通信',
    subtitle: 'warm-up = one small communication right after the group starts', subtitleZh: 'warm-up = 建组后先做一次小通信',
    foot: 'Successive debug-note results; not a universal speedup.', footZh: '同一调试记录的连续结果，不是普遍加速结论。',
    foot2: 'CI = automated tests · barrier needs device_ids=[0]', foot2Zh: 'CI = 自动测试 · barrier 要传 device_ids=[0]',
    mobileTitle: 'Sleep, then warm up', mobileTitleZh: 'sleep 后，先 warm-up',
    mobileSubtitle: 'warm-up = a small first communication', mobileSubtitleZh: 'warm-up = 先做一次小通信',
    mobileFoot: 'Debug results; not a general speedup.', mobileFootZh: '调试结果，不是普遍加速结论。',
    mobile: [
      { title: 'REPEATED SLEEPS', titleZh: '重复的 SLEEP', body: `${UPDATE_DEBUG_INITIAL_S} s → ${UPDATE_DEBUG_NO_SLEEP_S} s`, bodyZh: `${UPDATE_DEBUG_INITIAL_S} 秒 → ${UPDATE_DEBUG_NO_SLEEP_S} 秒`, tone: 'orange' },
      { title: '33 ms PER TENSOR', titleZh: '每个张量 33 ms', body: `${UPDATE_DEBUG_INNER_MS} + ${UPDATE_DEBUG_SLEEP_TOTAL_MS} + ${UPDATE_DEBUG_OTHER_MS} ms`, bodyZh: `${UPDATE_DEBUG_INNER_MS} + ${UPDATE_DEBUG_SLEEP_TOTAL_MS} + ${UPDATE_DEBUG_OTHER_MS} ms`, tone: 'orange' },
      { title: 'FIRST COMMUNICATION', titleZh: '首次通信', body: 'a separate one-time cost', bodyZh: '另一笔一次性的成本', tone: 'orange' },
      { title: 'WARM UP AFTER GROUP SETUP', titleZh: '建组后先 WARM UP', body: 'small communication before timing', bodyZh: '计时前先做小通信', tone: 'orange' },
      { title: 'LATER FULL UPDATES', titleZh: '之后的完整更新', body: `1B ≈ ${UPDATE_DEBUG_WARMUP_1B_S} s · 8B ≈ ${UPDATE_DEBUG_WARMUP_8B_S} s`, bodyZh: `1B ≈ ${UPDATE_DEBUG_WARMUP_1B_S} 秒 · 8B ≈ ${UPDATE_DEBUG_WARMUP_8B_S} 秒`, tone: 'blue' },
    ],
    formulas: [
      { en: `${UPDATE_DEBUG_INNER_MS} + ${UPDATE_DEBUG_SLEEP_TOTAL_MS} + ${UPDATE_DEBUG_OTHER_MS} = ${UPDATE_DEBUG_OUTER_MS} ms, rounded`, zh: `${UPDATE_DEBUG_INNER_MS} + ${UPDATE_DEBUG_SLEEP_TOTAL_MS} + ${UPDATE_DEBUG_OTHER_MS} = ${UPDATE_DEBUG_OUTER_MS} ms，均为舍入值` },
      { en: `${UPDATE_DEBUG_INITIAL_S} − ${UPDATE_DEBUG_NO_SLEEP_S} = ${UPDATE_DEBUG_SAVED_S} s saved`, zh: `${UPDATE_DEBUG_INITIAL_S} − ${UPDATE_DEBUG_NO_SLEEP_S} = 少等 ${UPDATE_DEBUG_SAVED_S} 秒` },
      { en: `${UPDATE_DEBUG_SAVED_S} s ÷ 0.030 s ≈ ${UPDATE_DEBUG_SLEEP_CALLS.toFixed(1)} calls`, zh: `${UPDATE_DEBUG_SAVED_S} 秒 ÷ 0.030 秒 ≈ ${UPDATE_DEBUG_SLEEP_CALLS.toFixed(1)} 次调用` },
      { en: `after warm-up: 1B ≈ ${UPDATE_DEBUG_WARMUP_1B_S} s · 8B ≈ ${UPDATE_DEBUG_WARMUP_8B_S} s`, zh: `warm-up 后：1B ≈ ${UPDATE_DEBUG_WARMUP_1B_S} 秒 · 8B ≈ ${UPDATE_DEBUG_WARMUP_8B_S} 秒` },
    ],
  }, {
    caption: 'Training also keeps gradients and optimizer records. If these tables do not fit, what should each GPU keep?',
    captionZh: '训练还要保存梯度和优化器记录。这些表装不下时，每张 GPU 该留哪一片？',
    title: 'The next limit is training\'s saved tables', titleZh: '下一个限制是训练长期保存的表',
    subtitle: 'saved tables = weights, gradients and optimizer state; activations are outside this step', subtitleZh: '长期保存的表 = 权重、梯度和优化器状态；本步不展开激活',
    foot: 'Example only: three GPUs; no sourced count. Next: FSDP2 divides these tables.', footZh: '三张 GPU 只是示例，来源未指定数量。下一章：FSDP2 分这些表。',
    mobileTitle: 'Training\'s saved tables', mobileTitleZh: '训练长期保存的表',
    mobileArrows: false,
    mobileSubtitle: 'weights + gradients + optimizer state', mobileSubtitleZh: '权重 + 梯度 + 优化器状态',
    mobileFoot: 'Three GPUs are an example; FSDP2 is next.', mobileFootZh: '三张 GPU 只是示例；下一章讲 FSDP2。',
    mobile: [
      { title: 'WEIGHTS v1', titleZh: '权重 v1', body: 'the model numbers', bodyZh: '模型的数字', tone: 'orange' },
      { title: 'GRADIENTS', titleZh: '梯度', body: 'directions for changing weights', bodyZh: '修改权重的方向', tone: 'orange' },
      { title: 'OPTIMIZER STATE', titleZh: '优化器状态', body: 'the weight updater\'s saved tables', bodyZh: '权重更新器保存的表', tone: 'orange' },
      { title: 'THESE TABLES MAY NOT FIT', titleZh: '这些表可能装不下', body: 'activations are outside this step', bodyZh: '本步不展开激活', tone: 'plain' },
      { title: 'EACH GPU KEEPS ?', titleZh: '每张 GPU 留下 ?', body: 'which slice of each table?', bodyZh: '每张表各留哪一片？', tone: 'blue' },
    ],
    formulas: [
      { en: 'weights + gradients + optimizer', zh: '训练状态 = 权重 + 梯度 + 优化器状态' },
      { en: 'next: which slice per GPU?', zh: '下一章：每张 GPU 各留哪一片？' },
    ],
  }];
  const BUCKET_STAGES = [
    { op: 'PP/EP broadcast', result: "empty copies → each rank's TP piece", resultZh: '空副本 → 每个 rank 的 TP 分片' },
    { op: 'TP gather', result: 'TP pieces → full tensor', resultZh: 'TP 分片 → 完整张量' },
    { op: 'unpad', result: 'full tensor → any padding removed', resultZh: '完整张量 → 去掉可能的 padding' },
    { op: 'HF layout', result: 'Hugging Face names + weight-table layout', resultZh: 'Hugging Face 名称和权重表布局' },
    { op: 'handles', result: 'converted tensors stay + GPU notes', resultZh: '张量仍保留 + GPU 位置便签' },
    { op: 'ray.get', result: 'wait until SGLang finishes loading', resultZh: '等 SGLang 装入完成' },
    { op: 'clear', result: 'converted copy → cleared', resultZh: '转换后的副本 → 清空' },
  ];
  const BUCKET_STATES = [
    { id: 'restored', title: 'BUCKET 1 · ON GPU', titleZh: '第 1 桶 · 在 GPU 上', detail: 'source values + empty receivers', detailZh: '源数值 + 空接收副本' },
    { id: 'pp-ep', title: 'BUCKET 1 · TP PIECES', titleZh: '第 1 桶 · TP 分片', detail: 'every rank has its piece', detailZh: '每个 rank 都有 TP 分片' },
    { id: 'tp', title: 'BUCKET 1 · FULL TENSOR', titleZh: '第 1 桶 · 完整张量', detail: 'padding if present', detailZh: '可能有 padding' },
    { id: 'unpad', title: 'BUCKET 1 · UNPADDED', titleZh: '第 1 桶 · 已去 PADDING', detail: 'any padding removed', detailZh: '可能的 padding 已去掉' },
    { id: 'hf', title: 'BUCKET 1 · HF TENSORS', titleZh: '第 1 桶 · HF 张量', detail: 'Hugging Face names + layout', detailZh: 'Hugging Face 名称 + 布局' },
    { id: 'handles', title: 'BUCKET 1 · HANDLES', titleZh: '第 1 桶 · 句柄', detail: 'GPU notes · converted tensors stay', detailZh: 'GPU 位置便签 · 张量仍保留' },
    { id: 'loaded', title: 'SGLANG · LOADED', titleZh: 'SGLANG · 已装入', detail: 'ray.get returned · copy still alive', detailZh: 'ray.get 已返回 · 副本仍保留' },
    { id: 'cleared', title: 'BUCKET 1 · CLEARED', titleZh: 'BUCKET 1 · 已清空', detail: 'converted copy released', detailZh: '转换后的副本已释放' },
  ];
  let step = $state(0);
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
    update();
    updateMotion();
    query.addEventListener('change', update);
    motion.addEventListener('change', updateMotion);
    return () => {
      query.removeEventListener('change', update);
      motion.removeEventListener('change', updateMotion);
    };
  });
  const PHASE_COUNTS = [4, 6, 4, 5, 10, 5, 6, 5];
  const PHASE_MS = 1000, REST_MS = 2800;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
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
  const cur = $derived(steps[step]);
  const bucketState = $derived(BUCKET_STATES[Math.min(Math.max(phase - 1, 0), BUCKET_STATES.length - 1)]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? [560, 500, 306, 620, 330, 640, 720, 640][step] : [440, 470, 460, 500, 660, 490, 650, 500][step]);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone && step === 2 ? 8 : 4} />{/if}
      <defs>
        <marker id="update-arrow-blue" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" />
        </marker>
        <marker id="update-arrow-orange" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--gen)" />
        </marker>
        <marker id="update-arrow-grey" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
      </defs>
      <text x={phone ? 18 : 36} y={phone && step === 2 ? 22 : 30} class="title">{phone ? t(cur.mobileTitle ?? cur.title, cur.mobileTitleZh ?? cur.titleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 18 : 36} y={phone && step === 2 ? 42 : 55} class="label">{phone ? t(cur.mobileSubtitle ?? cur.subtitle, cur.mobileSubtitleZh ?? cur.subtitleZh) : t(cur.subtitle, cur.subtitleZh)}</text>
      {#if phone && step === 4}
        <rect x="20" y="60" width="260" height="44" rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x="150" y="75" text-anchor="middle" class="tiny strong">{t('WITHOUT · full model + SGLANG + KV', '不分桶 · 整套权重 + SGLANG + KV')}</text>
        <text x="150" y="99" text-anchor="middle" class="tiny strong">{t('may not fit', '可能超出显卡容量')}</text>
        <g opacity={phase >= 1 ? 1 : 0}>
          <rect x="20" y="104" width="260" height="100" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="120" text-anchor="middle" class="tiny strong">{t('WITH BUCKETS · SGLANG + KV', '分桶 · SGLANG + KV')}</text>
          <rect data-bucket-state={bucketState.id} x="28" y="132" width="244" height="42" rx="7" fill={phase >= 8 ? 'var(--bg)' : 'var(--gen-soft)'} stroke={phase >= 8 ? 'var(--line)' : 'var(--gen)'} stroke-dasharray={phase >= 8 ? '5 4' : '0'} />
          <text x="150" y="146" text-anchor="middle" class="tiny strong">{t(bucketState.title, bucketState.titleZh)}</text>
          <text x="150" y="170" text-anchor="middle" class="tiny">{t(bucketState.detail, bucketState.detailZh)}</text>
          <text x="150" y="196" text-anchor="middle" class="tiny">{phase >= 9 ? `BUCKET 2 · ${t('ON GPU', '在 GPU 上')}` : t('LATER BUCKETS · WAIT OFF GPU', '后面的桶 · 在 GPU 外等待')}</text>
        </g>
        <text x="150" y="220" text-anchor="middle" class="tiny" opacity={phase >= 1 && phase < 9 ? 1 : 0}>{t('PP/EP = layer or expert GPU groups', '顺序 · PP/EP = 按层或专家分组的 GPU')}</text>
        {#each BUCKET_STAGES as row, i}
          {@const x = 10 + (i % 4) * 72}
          {@const y = i < 4 ? 230 : 256}
          <g opacity={phase >= i + 2 && phase < 9 ? 1 : 0}>
            <rect {x} {y} width="66" height="22" rx="5" fill="var(--bg)" stroke="var(--line)" />
            <text x={x + 30} y={y + 15} text-anchor="middle" class="tiny">{i + 1} {row.op === 'PP/EP broadcast' ? 'PP/EP' : row.op === 'TP gather' ? 'TP' : row.op === 'HF layout' ? 'HF' : row.op}</text>
          </g>
        {/each}
        {#if phase >= 9}
          <text x="150" y="230" text-anchor="middle" class="tiny">{t('PP/EP broadcast → TP gather', 'PP/EP 广播 → TP 聚成完整张量')}</text>
          <text x="150" y="252" text-anchor="middle" class="tiny">{t('full tensor → unpad → Hugging Face', '去 padding → Hugging Face 名称和布局')}</text>
          <text x="150" y="274" text-anchor="middle" class="tiny">{t('names + layout + GPU notes → ray.get', 'GPU 便签 → ray.get')}</text>
          <text data-load-boundary x="150" y="296" text-anchor="middle" class="tiny strong">{t('loaded ≠ service ready → clear', '本桶装好 ≠ 服务就绪 → 清空')}</text>
        {:else if phase >= 7}
          <text data-load-boundary x="150" y="298" text-anchor="middle" class="tiny strong">{t('ray.get = loaded ≠ service ready', 'ray.get = 本桶已装入 · 不是服务就绪')}</text>
        {:else if phase >= 1}
          <text x="150" y="298" text-anchor="middle" class="tiny">{t('Orange = training weights', '橙 = 训练权重')}</text>
        {/if}
      {:else if phone && step === 2}
        <g data-mech="broadcast-source" data-id="rank-0" data-state="full" data-values={UPDATE_BROADCAST_TEXT(UPDATE_BROADCAST_TENSOR)}>
          <rect x="25" y="50" width="250" height="54" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="150" y="60" text-anchor="middle" class="small strong">{t('TRAINING RANK 0', '训练端 RANK 0')}</text>
          <text x="150" y="76" text-anchor="middle" class="result">X = {UPDATE_BROADCAST_TEXT(UPDATE_BROADCAST_TENSOR)}</text>
          <text x="150" y="94" text-anchor="middle" class="small">{phase === 0 ? t('full tensor ready', '完整张量已准备好') : phase === 1 ? t('broadcasting to both ranks', '正在广播给两个 rank') : t('full tensor sent', '完整张量已发出')}</text>
        </g>
        <g opacity={phase >= 1 ? 1 : 0}>
          <path d="M25 77 H15 V136 H21" fill="none" stroke="var(--gen)" stroke-width="2" marker-end="url(#update-arrow-orange)" />
          <path d="M25 77 H15 V192 H21" fill="none" stroke="var(--gen)" stroke-width="2" marker-end="url(#update-arrow-orange)" />
        </g>
        {#each UPDATE_BROADCAST_SHARDS as shard, i}
          {@const rank = i + 1}
          {@const y = 110 + i * 56}
          <g data-mech="broadcast-receiver" data-id={`rank-${rank}`} data-rank={rank} data-state={phase === 0 ? 'empty' : phase === 1 ? 'full' : 'loaded'} data-values={phase === 0 ? 'empty' : phase === 1 ? UPDATE_BROADCAST_TEXT(UPDATE_BROADCAST_TENSOR) : UPDATE_BROADCAST_TEXT(shard)}>
            <rect x="25" {y} width="250" height="52" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y={y + 11} text-anchor="middle" class="small strong">{t(`INFERENCE RANK ${rank}`, `推理端 RANK ${rank}`)}</text>
            <text x="150" y={y + 29} text-anchor="middle" class="small">{phase === 0 ? t('destination: empty', '接收区：空') : phase === 1 ? `destination: X = ${UPDATE_BROADCAST_TEXT(UPDATE_BROADCAST_TENSOR)}` : `loaded shard: ${UPDATE_BROADCAST_TEXT(shard)}`}</text>
            <text x="150" y={y + 47} text-anchor="middle" class="small">{phase === 0 ? t('waiting for broadcast', '等待广播') : phase === 1 ? t('full tensor received', '已收到完整张量') : t('full X received · own shard loaded', '已收完整 X · 已装入自己的分片')}</text>
          </g>
        {/each}
        <g opacity={phase >= PHASE_COUNTS[step] - 1 ? 1 : 0}>
          <text x="150" y="236" text-anchor="middle" class="small">TP 1 → {UPDATE_GROUP_SIZE_TP_ONE} ranks · TP 2 → {UPDATE_GROUP_SIZE_TP_TWO} ranks</text>
          <text x="150" y="256" text-anchor="middle" class="small strong">{t('empty → full X → own shard → loaded', '空 → 完整 X → 自己的分片 → 已装入')}</text>
          <text x="150" y="276" text-anchor="middle" class="small"><tspan fill="var(--gen)">■</tspan> {t('sender', '发送方')}   <tspan fill="var(--accent)">■</tspan> {t('receive/load', '接收／装入')}</text>
        </g>
      {:else if phone}
        {#each cur.mobile as item, i}
          {@const y = 80 + i * 91}
          <g opacity={phase >= (step === 1 ? [0, 3, 4][i] : Math.min(i, PHASE_COUNTS[step] - 2)) ? 1 : 0}>
            <rect x="25" y={y} width="250" height="70" rx="11" fill={fill(item.tone)} stroke={stroke(item.tone)} />
            <text x="150" y={y + 25} text-anchor="middle" class="small strong">{t(item.title, item.titleZh)}</text>
            <text x="150" y={y + (item.body2 ? 42 : 50)} text-anchor="middle" class="small">{step === 1 && i === 0 && phase === 0 ? t('save v1 checkpoint', '保存 v1 checkpoint') : step === 1 && i === 0 && phase === 1 ? t('save → read checkpoint', '保存 → 读取 checkpoint') : step === 4 && i === 1 && phase >= 4 ? t('bucket 1 cleared', '第 1 桶已清空') : step === 4 && i === 3 && phase >= 5 ? t('bucket 2 is on the GPU', '第 2 桶在 GPU 上') : t(item.body, item.bodyZh)}</text>
            {#if item.body2}<text x="150" y={y + 61} text-anchor="middle" class="small">{t(item.body2, item.body2Zh ?? item.body2)}</text>{/if}
            {#if cur.mobileArrows !== false && i < cur.mobile.length - 1}
              <line x1="150" y1={y + 70} x2="150" y2={y + 86} stroke={item.tone === 'plain' ? 'var(--accent)' : stroke(item.tone)} stroke-width="2.5" marker-end={item.tone === 'orange' ? 'url(#update-arrow-orange)' : 'url(#update-arrow-blue)'} />
            {/if}
          </g>
        {/each}
        <g opacity={phase >= PHASE_COUNTS[step] - 1 ? 1 : 0}>
          {#each cur.formulas as line, i}
            <text x="150" y={80 + cur.mobile.length * 91 + 12 + i * 27} text-anchor="middle" class={i === 0 ? 'result' : 'small'}>{t(line.en, line.zh)}</text>
          {/each}
        </g>
      {:else if step === 0}
        <rect x="35" y="92" width="170" height="112" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="120" y="126" text-anchor="middle" class="section">TRAINING</text>
        <text x="120" y="163" text-anchor="middle" class="result">weights v1</text>
        <text x="120" y="188" text-anchor="middle" class="small">{t('new number tables', '新的数字表')}</text>
        <g opacity={phase >= 1 ? 1 : 0}>
          <line x1="205" y1="148" x2="260" y2="148" stroke="var(--gen)" stroke-width="3" marker-end="url(#update-arrow-orange)" />
          <rect x="255" y="70" width="210" height="150" rx="14" fill="none" stroke="var(--muted)" stroke-dasharray="5 4" />
          <text x="360" y="85" text-anchor="middle" class="small strong">{t('WHOLE CALL', '整个调用')}</text>
          <rect x="270" y="92" width="180" height="112" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="360" y="126" text-anchor="middle" class="section">UPDATE WEIGHTS</text>
          <text x="360" y="163" text-anchor="middle" class="result">{phase >= 3 ? `${UPDATE_DEBUG_OUTER_S} s` : '?'}</text>
          <text x="360" y="188" text-anchor="middle" class="small">{t('model code · copy v1', '模型代码本身负责装入 v1')}</text>
        </g>
        <g opacity={phase >= 2 ? 1 : 0}>
          <line x1="450" y1="148" x2="505" y2="148" stroke="var(--accent)" stroke-width="3" marker-end="url(#update-arrow-blue)" />
          <rect x="515" y="92" width="170" height="112" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="600" y="126" text-anchor="middle" class="section">ROLLOUT</text>
          <text x="600" y="163" text-anchor="middle" class="result">{t('waits', '等待')}</text>
          <text x="600" y="188" text-anchor="middle" class="small">{t('then uses v1', '完成后才用 v1')}</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0}>
          <rect x="35" y="235" width="310" height="150" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="190" y="263" text-anchor="middle" class="small strong">{t('WEIGHT SIZE · FULL 1B', '权重规模 · 完整 1B')}</text>
          <text x="190" y="295" text-anchor="middle" class="result">{t(`1B values × ${UPDATE_DEBUG_BF16_BYTES} bytes = ${UPDATE_DEBUG_WEIGHT_GB} GB`, `10 亿个数 × 每个 ${UPDATE_DEBUG_BF16_BYTES} 字节 = ${UPDATE_DEBUG_WEIGHT_GB} GB`)}</text>
          <text x="190" y="322" text-anchor="middle" class="small">{t('1B = 1 billion values · bf16 = 2 bytes each', '1B = 10 亿个数 · bf16 = 每个数 2 字节')}</text>
          <text x="190" y="350" text-anchor="middle" class="result">2 GB ÷ 3.35 TB/s ≈ {UPDATE_DEBUG_YARDSTICK_MS.toFixed(1)} ms</text>
          <text x="190" y="375" text-anchor="middle" class="small">{t('HBM yardstick, not an update prediction', 'HBM 带宽对照，不是更新耗时预测')}</text>
          <rect x="375" y="235" width="310" height="150" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="530" y="263" text-anchor="middle" class="small strong">{t('FULL 1B UPDATE', '完整 1B 更新')}</text>
          <text x="530" y="298" text-anchor="middle" class="result">{UPDATE_DEBUG_INITIAL_S} s ≈ {UPDATE_DEBUG_FULL_YARDSTICK_RATIO.toLocaleString('en-US')} × {UPDATE_DEBUG_YARDSTICK_MS.toFixed(1)} ms</text>
          <text x="530" y="326" text-anchor="middle" class="small strong">{t('ONE q_proj TENSOR EXAMPLE', '一个 q_proj 张量示例')}</text>
          <text x="530" y="350" text-anchor="middle" class="small">{t(`model code ${UPDATE_DEBUG_INNER_S} s · whole call ${UPDATE_DEBUG_OUTER_S} s`, `模型代码本身 ${UPDATE_DEBUG_INNER_S} 秒 · 整个调用 ${UPDATE_DEBUG_OUTER_S} 秒`)}</text>
          <text x="530" y="374" text-anchor="middle" class="small">{t('0.033 ÷ 0.001 ≈ 33×, rounded', '0.033 ÷ 0.001 ≈ 33 倍，均为舍入值')}</text>
        </g>
      {:else if step === 1}
        {#each [
          { x: 30, at: 0, title: '1 · DISK', titleZh: '1 · 磁盘', name: 'checkpoint', detail: 'saved weights', detailZh: '存好的整套权重', flow: 'save v1 checkpoint', flowZh: '保存 v1 checkpoint', end: 'read checkpoint', endZh: '读取 checkpoint', end2: 'load own part', end2Zh: '装入自己那份', deployment: 'co-locate + disaggregated', deploymentZh: 'co-locate 或 disaggregated' },
          { x: 265, at: 3, title: '2 · SEND VALUES', titleZh: '2 · 传权重数值', name: 'weight values', detail: 'Step 3 explains this route', detailZh: '第 3 步命名并展开', flow: '', flowZh: '', end: '', endZh: '', end2: '', end2Zh: '', deployment: 'disaggregated only', deploymentZh: '仅限 disaggregated' },
          { x: 500, at: 4, title: '3 · SEND LOCATIONS', titleZh: '3 · 传权重位置', name: 'weight locations', detail: 'Step 4 explains this route', detailZh: '第 4 步命名并展开', flow: '', flowZh: '', end: '', endZh: '', end2: '', end2Zh: '', deployment: 'co-locate: SPMD may intrude', deploymentZh: 'co-locate：SPMD 可能要改 rollout' },
        ] as route, i}
          <g opacity={phase >= route.at ? 1 : 0}>
            <rect x={route.x} y="88" width="190" height="282" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={route.x + 95} y="124" text-anchor="middle" class="small strong">{t(route.title, route.titleZh)}</text>
            <text x={route.x + 95} y="166" text-anchor="middle" class="code">{route.name}</text>
            <text x={route.x + 95} y="195" text-anchor="middle" class="small">{t(route.detail, route.detailZh)}</text>
            <text x={route.x + 95} y={i === 0 ? 225 : 250} text-anchor="middle" class="small">{t(route.flow, route.flowZh)}</text>
            {#if route.end}
              <g opacity={i !== 0 || phase >= 1 ? 1 : 0}>
                <text x={route.x + 95} y={i === 0 ? 249 : 280} text-anchor="middle" class="small">↓</text>
                <text x={route.x + 95} y={i === 0 ? 273 : 310} text-anchor="middle" class="small">{t(route.end, route.endZh)}</text>
              </g>
            {/if}
            {#if route.end2}
              <g opacity={phase >= 2 ? 1 : 0}>
                <text x={route.x + 95} y="297" text-anchor="middle" class="small">↓</text>
                <text x={route.x + 95} y="321" text-anchor="middle" class="small">{t(route.end2, route.end2Zh)}</text>
              </g>
            {/if}
            <text x={route.x + 95} y="341" text-anchor="middle" class="small strong">deployment:</text>
            <text x={route.x + 95} y="363" text-anchor="middle" class="small">{t(route.deployment, route.deploymentZh)}</text>
          </g>
        {/each}
        <g opacity={phase >= 5 ? 1 : 0}>
          <text x="360" y="395" text-anchor="middle" class="small strong">{t("Disk: save checkpoint → read it → load each worker's own part", '磁盘：保存 checkpoint → 读取 → 各 worker 装入自己那份')}</text>
          <text x="360" y="420" text-anchor="middle" class="small">{t('Blue = handoffs · co-locate = same group · disaggregated = separate groups', '蓝 = 权重交接 · co-locate = 同组 · disaggregated = 不同组')}</text>
          <text x="360" y="444" text-anchor="middle" class="small">{t('SPMD = every rank runs the same program', 'SPMD = 每个 rank 都运行同一程序')}</text>
        </g>
      {:else if step === 2}
        <g data-mech="broadcast-source" data-id="rank-0" data-state="full" data-values={UPDATE_BROADCAST_TEXT(UPDATE_BROADCAST_TENSOR)}>
          <rect x="35" y="150" width="230" height="110" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="150" y="179" text-anchor="middle" class="small strong">{t('TRAINING RANK 0', '训练端 RANK 0')}</text>
          <text x="150" y="214" text-anchor="middle" class="result">X = {UPDATE_BROADCAST_TEXT(UPDATE_BROADCAST_TENSOR)}</text>
          <text x="150" y="242" text-anchor="middle" class="small">{phase === 0 ? t('full tensor ready', '完整张量已准备好') : phase === 1 ? t('broadcasting', '正在广播') : t('full tensor sent', '完整张量已发出')}</text>
        </g>
        <g opacity={phase >= 1 ? 1 : 0}>
          <line x1="265" y1="185" x2="342" y2="142" stroke="var(--gen)" stroke-width="2.5" marker-end="url(#update-arrow-orange)" />
          <line x1="265" y1="225" x2="342" y2="267" stroke="var(--gen)" stroke-width="2.5" marker-end="url(#update-arrow-orange)" />
        </g>
        {#each UPDATE_BROADCAST_SHARDS as shard, i}
          {@const rank = i + 1}
          {@const y = 86 + i * 125}
          <g data-mech="broadcast-receiver" data-id={`rank-${rank}`} data-rank={rank} data-state={phase === 0 ? 'empty' : phase === 1 ? 'full' : 'loaded'} data-values={phase === 0 ? 'empty' : phase === 1 ? UPDATE_BROADCAST_TEXT(UPDATE_BROADCAST_TENSOR) : UPDATE_BROADCAST_TEXT(shard)}>
            <rect x="350" {y} width="335" height="112" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="370" y={y + 27} class="small strong">{t(`INFERENCE RANK ${rank}`, `推理端 RANK ${rank}`)}</text>
            <text x="370" y={y + 60} class="result">{phase === 0 ? t('destination: empty', '接收区：空') : phase === 1 ? `destination: X = ${UPDATE_BROADCAST_TEXT(UPDATE_BROADCAST_TENSOR)}` : `loaded shard: ${UPDATE_BROADCAST_TEXT(shard)}`}</text>
            <text x="370" y={y + 89} class="small">{phase === 0 ? t('waiting for broadcast', '等待广播') : phase === 1 ? t('full tensor received', '已收到完整张量') : t('full X received · own shard loaded', '已收完整 X · 已装入自己的分片')}</text>
          </g>
        {/each}
        <text x="360" y="350" text-anchor="middle" class="code" opacity={phase >= 2 ? 1 : 0}>{t('empty → full X → own shard → loaded', '空 → 完整 X → 自己的分片 → 已装入')}</text>
        <g opacity={phase >= 3 ? 1 : 0}>
          <text x="360" y="378" text-anchor="middle" class="small strong">rank 1: {UPDATE_BROADCAST_TEXT(UPDATE_BROADCAST_SHARDS[0])} · rank 2: {UPDATE_BROADCAST_TEXT(UPDATE_BROADCAST_SHARDS[1])}</text>
          <text x="360" y="405" text-anchor="middle" class="small">world size = 1 + inference TP: TP 1 → {UPDATE_GROUP_SIZE_TP_ONE} · TP 2 → {UPDATE_GROUP_SIZE_TP_TWO}</text>
          <text x="360" y="429" text-anchor="middle" class="small"><tspan fill="var(--gen)">■</tspan> {t('training source', '训练发送方')}   <tspan fill="var(--accent)">■</tspan> {t('inference receive/load · disaggregated only', '推理接收／装入 · 仅限 disaggregated')}</text>
        </g>
      {:else if step === 3}
        <text x="360" y="88" text-anchor="middle" class="small strong">{t('ONE PARAMETER · FOUR TRAINING PIECES', '一个参数 · 训练端的四块分片')}</text>
        {#each [0, 1, 2, 3] as i}
          <rect x={30 + i * 76} y="108" width="66" height="59" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={63 + i * 76} y="134" text-anchor="middle" class="small">[{UPDATE_EXAMPLE_FSDP_ROWS},</text>
          <text x={63 + i * 76} y="153" text-anchor="middle" class="small">{UPDATE_EXAMPLE_FULL_COLS}]</text>
        {/each}
        <g opacity={phase >= 1 ? 1 : 0}>
          <line x1="337" y1="138" x2="380" y2="138" stroke="var(--gen)" stroke-width="2.5" marker-end="url(#update-arrow-orange)" />
          <rect x="390" y="99" width="290" height="79" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="535" y="130" text-anchor="middle" class="section">FULL_TENSOR()</text>
          <text x="535" y="158" text-anchor="middle" class="result">[{UPDATE_EXAMPLE_FULL_ROWS}, {UPDATE_EXAMPLE_FULL_COLS}]</text>
          <text x="360" y="193" text-anchor="middle" class="small">{t('Each training piece has 256 rows and 1024 columns.', '每块训练分片有 256 行、1024 列。')}</text>
          <text x="360" y="220" text-anchor="middle" class="result">{UPDATE_EXAMPLE_FSDP_TP} × {UPDATE_EXAMPLE_FSDP_ROWS} × {UPDATE_EXAMPLE_FULL_COLS} = {UPDATE_EXAMPLE_FULL_ELEMENTS.toLocaleString('en-US')} {t('= the pixels in a 1024×1024 photo', '= 一张 1024×1024 照片的像素数')}</text>
        </g>
        <g opacity={phase >= 2 ? 1 : 0}>
          <text x="360" y="251" text-anchor="middle" class="code">{t('serialize = bundle the location notes', 'serialize = 打包位置便签')}</text>
          <rect x="40" y="274" width="270" height="116" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="175" y="307" text-anchor="middle" class="section">{t('LOCATION NOTE', '位置便签')}</text>
          <text x="175" y="340" text-anchor="middle" class="small">{t('shape · size', '形状 · 大小')}</text>
          <text x="175" y="366" text-anchor="middle" class="small">{t('storage location', '存储位置')}</text>
          <line x1="310" y1="332" x2="405" y2="332" stroke="var(--muted)" stroke-width="3" marker-end="url(#update-arrow-grey)" />
        </g>
        <g opacity={phase >= 3 ? 1 : 0}>
          <rect x="415" y="274" width="265" height="116" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="547" y="307" text-anchor="middle" class="section">SGLANG</text>
          <text x="547" y="340" text-anchor="middle" class="small">{t('rebuild full tensor', '重建完整张量')}</text>
          <text x="547" y="368" text-anchor="middle" class="small">load_weights: {t('keep own part', '留下自己部分')}</text>
        </g>
        <g opacity={phase >= 4 ? 1 : 0}>
          <text x="360" y="427" text-anchor="middle" class="small strong">{t('Only the handle crosses this arrow; the weight bytes do not.', '箭头只传句柄，不传权重字节。')}</text>
          <text x="360" y="458" text-anchor="middle" class="small">{t('Orange = training work · grey arrow = note handoff · blue = inference work', '橙 = 训练工作 · 灰箭头 = 便签交接 · 蓝 = 推理工作')}</text>
        </g>
      {:else if step === 4}
        <rect x="30" y="82" width="315" height="190" rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x="187" y="110" text-anchor="middle" class="section">{t('WITHOUT BUCKETS', '不分桶')}</text>
        <rect x="50" y="126" width="275" height="42" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="187" y="153" text-anchor="middle" class="small strong">SGLANG + KV</text>
        <rect x="50" y="180" width="275" height="78" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="187" y="207" text-anchor="middle" class="small strong">{t('ALL TRAINING WEIGHTS', '整套训练权重')}</text>
        <text x="187" y="232" text-anchor="middle" class="small">{t('restored beside SGLang', '全部恢复到 SGLang 旁边')}</text>
        <text x="187" y="251" text-anchor="middle" class="small">{t('can exceed the card', '可能超出显卡容量')}</text>
        <g opacity={phase >= 1 ? 1 : 0}>
          <rect x="375" y="82" width="315" height="190" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="532" y="110" text-anchor="middle" class="section">{t('WITH BUCKETS', '分桶')}</text>
          <rect x="395" y="126" width="275" height="42" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="532" y="153" text-anchor="middle" class="small strong">SGLANG + KV</text>
          <rect data-bucket-state={bucketState.id} x="395" y="180" width="275" height="56" rx="9" fill={phase >= 8 ? 'var(--bg)' : 'var(--gen-soft)'} stroke={phase >= 8 ? 'var(--line)' : 'var(--gen)'} stroke-dasharray={phase >= 8 ? '5 4' : '0'} />
          <text x="532" y="202" text-anchor="middle" class="small strong">{t(bucketState.title, bucketState.titleZh)}</text>
          <text x="532" y="225" text-anchor="middle" class="small">{t(bucketState.detail, bucketState.detailZh)}</text>
          <rect x="395" y="242" width="275" height="22" rx="7" fill={phase >= 9 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 9 ? 'var(--gen)' : 'var(--line)'} stroke-dasharray={phase >= 9 ? '0' : '5 4'} />
          <text x="532" y="259" text-anchor="middle" class="small">{phase >= 9 ? `BUCKET 2 · ${t('ON GPU', '在 GPU 上')}` : t('LATER BUCKETS · WAIT OFF GPU', '后面的桶 · 在 GPU 外等待')}</text>
        </g>
        <text x="360" y="302" text-anchor="middle" class="small strong" opacity={phase >= 1 ? 1 : 0}>{t('BUCKET 1 · CONVERSION ORDER', '第 1 桶 · 按顺序转换')}</text>
        <text x="360" y="321" text-anchor="middle" class="small" opacity={phase >= 1 ? 1 : 0}>{t('PP/EP = GPU groups for layers or expert submodels', 'PP/EP = 按层或专家子模型分组的 GPU')}</text>
        {#each BUCKET_STAGES as row, i}
          <g opacity={phase >= i + 2 ? 1 : 0}>
            <rect x="30" y={335 + i * 40} width="660" height="32" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="50" y={356 + i * 40} class="small strong">{row.op}</text>
            <text x="235" y={356 + i * 40} class="small">{t(row.result, row.resultZh)}</text>
          </g>
        {/each}
        {#if phase >= 7}
          <text data-load-boundary x="360" y="632" text-anchor="middle" class="small">{t('ray.get = bucket loaded · not service ready · blue = rollout · orange = training', 'ray.get = 本桶已装入 · 不是服务就绪 · 蓝 = rollout · 橙 = 训练权重')}</text>
        {:else}
          <text x="360" y="632" text-anchor="middle" class="small">{t('Blue = rollout state · orange = training weights being updated', '蓝 = rollout 状态 · 橙 = 正在更新的训练权重')}</text>
        {/if}
      {:else if step === 5}
        <rect x="35" y="90" width="190" height="121" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="130" y="124" text-anchor="middle" class="section">{t('BEFORE', '更新前')}</text>
        <text x="130" y="165" text-anchor="middle" class="big">v0</text>
        <text x="130" y="191" text-anchor="middle" class="small">{t('one complete version', '完整的一套旧权重')}</text>
        <g opacity={phase >= 1 ? 1 : 0}>
          <line x1="225" y1="150" x2="255" y2="150" stroke="var(--gen)" stroke-width="2.5" marker-end="url(#update-arrow-orange)" />
          <rect x="265" y="90" width="190" height="121" rx="12" fill="var(--bg)" stroke="var(--eos)" stroke-dasharray="6 4" />
          <text x="360" y="124" text-anchor="middle" class="section">{t('UPDATING', '更新中')}</text>
          <text x="360" y="160" text-anchor="middle" class="result">v0 + v1</text>
          <text x="360" y="191" text-anchor="middle" class="small strong">{t('GENERATION PAUSED', '生成暂停')}</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0}>
          <line x1="455" y1="150" x2="485" y2="150" stroke="var(--gen)" stroke-width="2.5" marker-end="url(#update-arrow-orange)" />
          <rect x="495" y="90" width="190" height="121" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="590" y="124" text-anchor="middle" class="section">{t('AFTER', '更新后')}</text>
          <text x="590" y="165" text-anchor="middle" class="big">v1</text>
          <text x="590" y="191" text-anchor="middle" class="small">{t('one complete version', '完整的一套新权重')}</text>
        </g>
        <text x="360" y="244" text-anchor="middle" class="small strong" opacity={phase >= 4 ? 1 : 0}>{t('KV saved under v0 cannot be reused with v1.', 'v0 留下的 KV 不能给 v1 继续用。')}</text>
        {#each [
          { x: 45, title: 'WAIT', titleZh: '等待', body: 'requests finish', bodyZh: '当前请求结束' },
          { x: 215, title: 'UPDATE ALL', titleZh: '全部更新', body: 'every parameter', bodyZh: '每个参数' },
          { x: 385, title: 'AWAIT', titleZh: '等待完成', body: 'the whole update', bodyZh: '整个更新' },
          { x: 555, title: 'ROLLOUT 1', titleZh: '第 1 轮', body: 'use v1', bodyZh: '使用 v1' },
        ] as node, i}
          <g opacity={phase >= i ? 1 : 0}>
            <rect x={node.x} y="280" width="125" height="90" rx="10" fill={i === 3 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={i === 3 ? 'var(--accent)' : 'var(--gen)'} />
            <text x={node.x + 62.5} y="311" text-anchor="middle" class="small strong">{t(node.title, node.titleZh)}</text>
            <text x={node.x + 62.5} y="342" text-anchor="middle" class="small">{t(node.body, node.bodyZh)}</text>
            {#if i < 3}<line x1={node.x + 125} y1="325" x2={node.x + 158} y2="325" stroke="var(--gen)" stroke-width="2.5" marker-end="url(#update-arrow-orange)" />{/if}
          </g>
        {/each}
        <g opacity={phase >= 4 ? 1 : 0}>
          <text x="360" y="411" text-anchor="middle" class="small strong">{t('On failure, discard the partially updated model; automatic rollback is not shown.', '失败时，弃用部分更新的模型；图中没有自动回滚。')}</text>
          <text x="360" y="447" text-anchor="middle" class="small">{t('Blue = complete versions · orange = update work · red outline = unsafe mixture', '蓝 = 完整版本 · 橙 = 更新工作 · 红框 = 危险的新旧混合')}</text>
        </g>
      {:else if step === 6}
        <text x="35" y="105" class="small strong">{t('WITH SLEEPS · 1B', '保留 SLEEP · 1B')}</text>
        <rect x="180" y="82" width="480" height="32" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="645" y="105" text-anchor="end" class="result">{UPDATE_DEBUG_INITIAL_S} s</text>
        <g opacity={phase >= 1 ? 1 : 0}>
          <text x="35" y="153" class="small strong">{t('NO SLEEPS · 1B', '去掉 SLEEP · 1B')}</text>
          <rect x="180" y="130" width={480 * UPDATE_DEBUG_NO_SLEEP_S / UPDATE_DEBUG_INITIAL_S} height="32" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={195 + 480 * UPDATE_DEBUG_NO_SLEEP_S / UPDATE_DEBUG_INITIAL_S} y="153" class="result">{UPDATE_DEBUG_NO_SLEEP_S} s</text>
          <text x="360" y="278" text-anchor="middle" class="result">{UPDATE_DEBUG_INITIAL_S} − {UPDATE_DEBUG_NO_SLEEP_S} = {UPDATE_DEBUG_SAVED_S} s {t('saved', '少等')} · ≈ {UPDATE_DEBUG_SPEEDUP.toFixed(2)}×</text>
          <text x="360" y="302" text-anchor="middle" class="result">{UPDATE_DEBUG_SAVED_S} s ÷ 0.030 s ≈ {UPDATE_DEBUG_SLEEP_CALLS.toFixed(1)} {t('calls · about 160', '次调用 · 约 160 次')}</text>
        </g>
        <g opacity={phase >= 2 ? 1 : 0}>
          <text x="360" y="330" text-anchor="middle" class="small strong">{t('ONE PARAMETER · OUTER CALL = 33 ms, ROUNDED', '一个参数 · 外部调用 = 33 ms，均为舍入值')}</text>
          <rect x="200" y="346" width="10" height="38" fill="var(--accent-soft)" stroke="var(--accent)" />
          {#each [0, 1, 2] as i}
            <rect x={210 + i * 100} y="346" width="100" height="38" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x={260 + i * 100} y="371" text-anchor="middle" class="small">{UPDATE_DEBUG_SLEEP_MS} ms</text>
          {/each}
          <rect x="510" y="346" width="20" height="38" fill="var(--bg)" stroke="var(--line)" />
          <text x="205" y="408" text-anchor="middle" class="small">{UPDATE_DEBUG_INNER_MS} ms · {t('inside', '内部')}</text>
          <text x="360" y="408" text-anchor="middle" class="small">3 × {UPDATE_DEBUG_SLEEP_MS} ms · {t('sleeps', '暂停')}</text>
          <text x="520" y="408" text-anchor="middle" class="small">{UPDATE_DEBUG_OTHER_MS} ms · {t('other', '其他')}</text>
          <text x="360" y="438" text-anchor="middle" class="result">{UPDATE_DEBUG_INNER_MS} + {UPDATE_DEBUG_SLEEP_TOTAL_MS} + {UPDATE_DEBUG_OTHER_MS} = {UPDATE_DEBUG_OUTER_MS} ms</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0}>
          <rect x="35" y="460" width="315" height="140" rx="12" fill="var(--bg)" stroke="var(--gen)" />
          <text x="192" y="484" text-anchor="middle" class="small strong">{t('WITHOUT WARM-UP', '不做 WARM-UP')}</text>
          <text x="192" y="512" text-anchor="middle" class="small">{t('process group ready', '通信组已建好')}</text>
          <line x1="192" y1="521" x2="192" y2="532" stroke="var(--gen)" stroke-width="2" marker-end="url(#update-arrow-orange)" />
          <text x="192" y="550" text-anchor="middle" class="small strong">{t('first update pays first communication', '第一次更新支付首次通信成本')}</text>
          <line x1="192" y1="559" x2="192" y2="570" stroke="var(--gen)" stroke-width="2" marker-end="url(#update-arrow-orange)" />
          <text x="192" y="588" text-anchor="middle" class="small">{t('later updates', '之后的更新')}</text>
        </g>
        <g opacity={phase >= 4 ? 1 : 0}>
          <rect x="375" y="460" width="315" height="140" rx="12" fill="var(--bg)" stroke="var(--accent)" />
          <text x="532" y="484" text-anchor="middle" class="small strong">{t('WITH WARM-UP', '先做 WARM-UP')}</text>
          <text x="532" y="512" text-anchor="middle" class="small">{t('process group ready', '通信组已建好')}</text>
          <line x1="532" y1="521" x2="532" y2="532" stroke="var(--gen)" stroke-width="2" marker-end="url(#update-arrow-orange)" />
          <text x="532" y="550" text-anchor="middle" class="small strong">{t('warm-up pays that cost first', 'warm-up 先付这笔成本')}</text>
          <line x1="532" y1="559" x2="532" y2="570" stroke="var(--accent)" stroke-width="2" marker-end="url(#update-arrow-blue)" />
          <text x="532" y="588" text-anchor="middle" class="small">{t('timed updates come after', '之后才开始计时更新')}</text>
        </g>
        <g opacity={phase >= 5 ? 1 : 0}>
          <text x="35" y="201" class="small strong">{t('1B · AFTER WARM-UP', '1B · WARM-UP 后')}</text>
          <rect x="180" y="178" width={480 * UPDATE_DEBUG_WARMUP_1B_S / UPDATE_DEBUG_INITIAL_S} height="32" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={195 + 480 * UPDATE_DEBUG_WARMUP_1B_S / UPDATE_DEBUG_INITIAL_S} y="201" class="result">≈ {UPDATE_DEBUG_WARMUP_1B_S} s</text>
          <text x="35" y="249" class="small strong">{t('8B · AFTER WARM-UP', '8B · WARM-UP 后')}</text>
          <rect x="180" y="226" width={480 * UPDATE_DEBUG_WARMUP_8B_S / UPDATE_DEBUG_INITIAL_S} height="32" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={195 + 480 * UPDATE_DEBUG_WARMUP_8B_S / UPDATE_DEBUG_INITIAL_S} y="249" class="result">≈ {UPDATE_DEBUG_WARMUP_8B_S} s</text>
        </g>
      {:else if step === 7}
        <rect x="25" y="82" width="670" height="195" rx="13" fill="var(--bg)" stroke="var(--gen)" />
        <text x="360" y="112" text-anchor="middle" class="section">{t('SAVED TRAINING TABLES', '训练长期保存的表')}</text>
        {#each [
          { x: 45, title: 'WEIGHTS v1', titleZh: '权重 v1', body: 'model numbers', bodyZh: '模型的数字', body2: 'current tables', body2Zh: '当前的表' },
          { x: 260, title: 'GRADIENTS', titleZh: '梯度', body: 'directions to change them', bodyZh: '修改权重的方向', body2: 'computed in training', body2Zh: '训练时算出' },
          { x: 475, title: 'OPTIMIZER STATE', titleZh: '优化器状态', body: 'optimizer = weight updater', bodyZh: '优化器 = 权重更新器', body2: 'state = its saved tables', body2Zh: '状态 = 它保存的表' },
        ] as node, i}
          <g opacity={phase >= i ? 1 : 0}>
            <rect x={node.x} y="134" width="200" height="112" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x={node.x + 100} y="169" text-anchor="middle" class="small strong">{t(node.title, node.titleZh)}</text>
            <text x={node.x + 100} y="205" text-anchor="middle" class="small">{t(node.body, node.bodyZh)}</text>
            <text x={node.x + 100} y="229" text-anchor="middle" class="small">{t(node.body2, node.body2Zh)}</text>
          </g>
        {/each}
        <g opacity={phase >= 3 ? 1 : 0}>
          <text x="360" y="309" text-anchor="middle" class="small">{t('Step 4 transferred the weight tensor. Activations are outside this step.', '第 4 步传的是权重张量；本步不展开激活。')}</text>
          <text x="360" y="345" text-anchor="middle" class="result">{t('If these tables do not fit, which slice should each GPU keep?', '如果这些表装不下，每张 GPU 该留下哪一片？')}</text>
          {#each [0, 1, 2] as i}
            <rect x={45 + i * 215} y="375" width="200" height="66" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-dasharray="5 4" />
            <text x={145 + i * 215} y="415" text-anchor="middle" class="result">GPU {i} · ?</text>
          {/each}
        </g>
        <text x="360" y="470" text-anchor="middle" class="small" opacity={phase >= 4 ? 1 : 0}>{t('Orange = saved training tables · blue outline = unanswered per-GPU shares', '橙 = 训练保存的表 · 蓝框 = 尚未回答的每张 GPU 份额')}</text>
      {/if}
      {#if cur.foot2}
        <text x={W / 2} y={H - 26} text-anchor="middle" class={step === 6 ? 'footnote step7-footnote' : 'footnote'}>{t(cur.foot2, cur.foot2Zh ?? cur.foot2)}</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class={step === 6 ? 'footnote step7-footnote' : step === 4 ? 'footnote step5-footnote' : 'footnote'}>{phone ? t(cur.mobileFoot ?? cur.foot, cur.mobileFootZh ?? cur.footZh) : t(cur.foot, cur.footZh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label { font-size: 13px; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .section { font-family: var(--mono); font-size: 15px; font-weight: 700; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  .big { font-family: var(--mono); font-size: 26px; font-weight: 700; fill: var(--fg); }
  @media (min-width: 601px) {
    .step5-footnote { font-size: 12.5px; }
    .step7-footnote { font-size: 12.2px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .section { font-size: 13px; }
    .code { font-size: 12px; }
    .result { font-size: 12px; }
  }
</style>
