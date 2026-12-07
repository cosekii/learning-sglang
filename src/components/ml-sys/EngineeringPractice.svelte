<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { UPDATE_DEBUG_INITIAL_S, UPDATE_DEBUG_NO_SLEEP_S, UPDATE_DEBUG_WARMUP_1B_S, UPDATE_DEBUG_WARMUP_8B_S, UPDATE_DEBUG_INNER_S, UPDATE_DEBUG_OUTER_S, UPDATE_DEBUG_SLEEP_COUNT, UPDATE_DEBUG_SLEEP_MS, UPDATE_DEBUG_SLEEP_TOTAL_MS, UPDATE_DEBUG_OUTER_MS, ENG_PRACTICE_SAMPLES, ENG_SOURCE_FILES, ENG_FIRST_BROADCAST_MIN_S, ENG_FIRST_BROADCAST_MAX_S, ENG_PR_NUMBER, ENG_PR_HEAD_SHORT, ENG_PR_CHANGED_FILES, ENG_PR_ADDITIONS, ENG_PR_DELETIONS, ENG_PR_CHANGES_REQUESTED, ENG_PR_RETAINED_CHECK_RUNS, ENG_PR_MERGE_DAY } from '../../ml-sys/numbers';

  type Tone = 'plain' | 'blue' | 'orange';
  type Node = { title: string; titleZh: string; result: string; resultZh: string; body: string; bodyZh: string; body2?: string; body2Zh?: string; tone: Tone };
  type Step = {
    caption: string; captionZh: string; title: string; titleZh: string; subtitle: string; subtitleZh: string;
    foot: string; footZh: string; legend: string; legendZh: string;
    nodes: Node[]; formulas: { en: string; zh: string }[]; flowStart?: number;
    mobile?: { title: string; titleZh: string; subtitle: string; subtitleZh: string; foot: string; footZh: string; legend: string; legendZh: string; formulas: { en: string; zh: string }[] };
  };

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const fill = (tone: Tone) => tone === 'blue' ? 'var(--accent-soft)' : tone === 'orange' ? 'var(--gen-soft)' : 'var(--bg)';
  const stroke = (tone: Tone) => tone === 'blue' ? 'var(--accent)' : tone === 'orange' ? 'var(--gen)' : 'var(--line)';
  const steps: Step[] = [{
    caption: `One public debug log starts with a ${UPDATE_DEBUG_INITIAL_S} s weight update. Six moves turn it into a change others can check.`,
    captionZh: `一份公开调试记录从 ${UPDATE_DEBUG_INITIAL_S} 秒的权重更新开始。六步把它变成别人能复查的修改。`,
    title: 'Six moves make a change checkable', titleZh: '六步让修改可以被复查',
    subtitle: 'checkable = anyone can rerun the test and inspect the evidence', subtitleZh: '可复查 = 任何人都能重跑测试、检查证据',
    foot: 'Mechanism details live in Ch. 7 Steps 1, 5 and 7; this chapter follows the method.', footZh: '机制细节见第 7 章第 1、5、7 步；本章跟着方法走。',
    legend: 'Blue = the six moves · steps 2–6 walk through them', legendZh: '蓝 = 六步做法 · 第 2–6 步逐个走一遍',
    nodes: [
      { title: 'REPRODUCE · STEP 2', titleZh: '复现 · 第 2 步', result: `${UPDATE_DEBUG_INITIAL_S} s`, resultZh: `${UPDATE_DEBUG_INITIAL_S} 秒`, body: 'one public test', bodyZh: '一个公开测试', tone: 'blue' },
      { title: 'MAP + MEASURE · 3–4', titleZh: '画图测量 · 第 3–4 步', result: '5 suspects', resultZh: '5 个嫌疑', body: 'time each layer', bodyZh: '给每层计时', tone: 'blue' },
      { title: 'VERIFY · STEP 5', titleZh: '验证 · 第 5 步', result: 'one variable', resultZh: '一个变量', body: 'one thing differs', bodyZh: '只变一件事', tone: 'blue' },
      { title: 'HAND OFF · STEP 6', titleZh: '交付 · 第 6 步', result: `≈${UPDATE_DEBUG_WARMUP_1B_S} s`, resultZh: `约 ${UPDATE_DEBUG_WARMUP_1B_S} 秒`, body: 'test + numbers + diff', bodyZh: '测试+数字+改动', tone: 'blue' },
    ],
    formulas: [
      { en: 'six moves: reproduce → map → suspect → measure → change → hand off', zh: '六步：复现 → 画图 → 猜想 → 测量 → 修改 → 交付' },
      { en: `the case: full 1B update ${UPDATE_DEBUG_INITIAL_S} s (Ch. 7 Step 1)`, zh: `案例：完整 1B 更新 ${UPDATE_DEBUG_INITIAL_S} 秒（第 7 章第 1 步）` },
      { en: `the result: ≈${UPDATE_DEBUG_WARMUP_1B_S} s for 1B, ≈${UPDATE_DEBUG_WARMUP_8B_S} s for 8B (Ch. 7 Step 7)`, zh: `结果：1B 约 ${UPDATE_DEBUG_WARMUP_1B_S} 秒、8B 约 ${UPDATE_DEBUG_WARMUP_8B_S} 秒（第 7 章第 7 步）` },
    ],
    mobile: {
      title: 'Six checkable moves', titleZh: '六步可复查做法',
      subtitle: 'checkable = rerun, inspect evidence', subtitleZh: '可复查 = 重跑测试、检查证据',
      foot: 'Mechanism: Ch. 7 Steps 1, 5, 7.', footZh: '机制见第 7 章第 1、5、7 步。',
      legend: 'Blue = one move', legendZh: '蓝 = 一步做法',
      formulas: [
        { en: 'reproduce → measure → hand off', zh: '复现 → 测量 → 交付' },
        { en: `${UPDATE_DEBUG_INITIAL_S} s → ≈${UPDATE_DEBUG_WARMUP_1B_S} s for 1B`, zh: `1B 从 ${UPDATE_DEBUG_INITIAL_S} 秒到约 ${UPDATE_DEBUG_WARMUP_1B_S} 秒` },
      ],
    },
  }, {
    caption: `The log ships one public unit test. Two processes on two GPUs replay the update measured at ${UPDATE_DEBUG_INITIAL_S} s.`,
    captionZh: `这份记录附带一个公开单元测试。两个进程在两卡上重演记录里耗时 ${UPDATE_DEBUG_INITIAL_S} 秒的更新。`,
    title: 'Move 1 of 6 · reproduce with a public test', titleZh: '第 1 步做法 · 用公开测试复现',
    subtitle: 'unit test = a small program that checks one behavior', subtitleZh: '单元测试 = 检查一个行为的小程序',
    foot: 'The test asserts at least two GPUs; parameter names come from the model state dict.', footZh: '该测试要求至少两张 GPU；参数名来自模型的 state dict。',
    legend: 'Orange = the two test processes · blue = the measured result', legendZh: '橙 = 两个测试进程 · 蓝 = 测出的结果',
    nodes: [
      { title: 'RANK 0 · SENDER', titleZh: 'RANK 0 · 发送方', result: 'broadcast', resultZh: 'broadcast', body: 'sends named tensors', bodyZh: '广播具名张量', tone: 'orange' },
      { title: 'RANK 1 · ENGINE', titleZh: 'RANK 1 · 引擎', result: 'update weights', resultZh: '更新权重', body: 'applies each update', bodyZh: '逐个应用更新', tone: 'orange' },
      { title: 'MEASURED', titleZh: '测得', result: `${UPDATE_DEBUG_INITIAL_S} s`, resultZh: `${UPDATE_DEBUG_INITIAL_S} 秒`, body: 'anyone reruns this', bodyZh: '任何人都能重跑', tone: 'blue' },
    ],
    formulas: [
      { en: 'mp.spawn starts 2 processes: rank 0 and rank 1', zh: 'mp.spawn 起 2 个进程：rank 0 与 rank 1' },
      { en: 'rank 0 broadcasts every named tensor to the group', zh: 'rank 0 把每个具名张量广播到组里' },
      { en: 'rank 1 calls update_parameter_from_distributed per tensor', zh: 'rank 1 对每个张量调用 update_parameter_from_distributed' },
      { en: `rank 1 applies each update; the full 1B run took ${UPDATE_DEBUG_INITIAL_S} s`, zh: `rank 1 逐个应用更新；完整 1B 花了 ${UPDATE_DEBUG_INITIAL_S} 秒` },
    ],
    mobile: {
      title: '1 of 6 · reproduce', titleZh: '第 1 步 · 复现',
      subtitle: 'unit test = one small check', subtitleZh: '单元测试 = 一个小检查',
      foot: 'The test needs at least two GPUs.', footZh: '该测试至少需要两张 GPU。',
      legend: 'Orange = test processes · blue = result', legendZh: '橙 = 测试进程 · 蓝 = 结果',
      formulas: [
        { en: 'rank 0 broadcasts; rank 1 updates', zh: 'rank 0 广播；rank 1 更新' },
        { en: `full 1B update: ${UPDATE_DEBUG_INITIAL_S} s`, zh: `完整 1B 更新：${UPDATE_DEBUG_INITIAL_S} 秒` },
      ],
    },
  }, {
    caption: 'The author maps batch generation and PPO rollout separately. Five files do not form one request path.',
    captionZh: '作者分别画批量生成和 PPO rollout 两张地图。五个文件不是同一条请求路径。',
    title: 'Move 2 of 6 · map two separate paths', titleZh: '第 2 步做法 · 分别画两张源码地图',
    subtitle: 'batch generation = a standalone tool · PPO rollout = sampling for training', subtitleZh: '批量生成 = 独立工具 · PPO rollout = 为训练采样',
    foot: 'File names and their roles follow the public OpenRLHF development log.', footZh: '文件名和各自作用来自公开的 OpenRLHF 开发记录。',
    legend: 'Orange = standalone batch tool · blue = PPO rollout', legendZh: '橙 = 独立批量工具 · 蓝 = PPO rollout',
    flowStart: 1,
    nodes: [
      { title: 'BATCH TOOL · SEPARATE', titleZh: '批量工具 · 独立', result: 'batch_inference.py', resultZh: 'batch_inference.py', body: 'generation + reward', bodyZh: '生成 + reward', body2: 'not the PPO entry', body2Zh: '不是 PPO 入口', tone: 'orange' },
      { title: 'PPO ENTRY + GLUE', titleZh: 'PPO 入口 + 粘合层', result: 'train_ppo_ray.py', resultZh: 'train_ppo_ray.py', body: 'experience_maker.py', bodyZh: 'experience_maker.py', body2: 'ppo_actor.py', body2Zh: 'ppo_actor.py', tone: 'blue' },
      { title: 'PPO ENGINE WRAPPER', titleZh: 'PPO 引擎包装', result: 'vllm_engine.py', resultZh: 'vllm_engine.py', body: 'wraps the rollout engine', bodyZh: '包装 rollout 引擎', body2: 'holds the backend branch', body2Zh: '按后端分支', tone: 'blue' },
    ],
    formulas: [
      { en: `${ENG_SOURCE_FILES} files = 1 standalone batch tool + 4 PPO rollout files`, zh: `${ENG_SOURCE_FILES} 个文件 = 1 个独立批量工具 + 4 个 PPO rollout 文件` },
      { en: 'batch tool: cli/batch_inference.py → generation or reward', zh: '批量工具：cli/batch_inference.py → 生成或 reward' },
      { en: 'PPO: train_ppo_ray.py → experience_maker.py + ppo_actor.py → vllm_engine.py', zh: 'PPO：train_ppo_ray.py → experience_maker.py + ppo_actor.py → vllm_engine.py' },
      { en: 'PPO = the RL training recipe this run follows', zh: 'PPO = 这次运行所用的 RL 训练配方' },
      { en: 'Next: a separate weight-update log times one q_proj tensor', zh: '下一步：另一份权重更新记录给一个 q_proj 张量计时' },
    ],
    mobile: {
      title: '2 of 6 · two source maps', titleZh: '第 2 步 · 两张源码地图',
      subtitle: 'batch tool ≠ PPO rollout', subtitleZh: '批量工具 ≠ PPO rollout',
      foot: 'Roles follow the public development log.', footZh: '各自作用来自公开开发记录。',
      legend: 'Orange = batch tool · blue = PPO', legendZh: '橙 = 批量工具 · 蓝 = PPO',
      formulas: [
        { en: `${ENG_SOURCE_FILES} files, two maps · not one request path`, zh: `${ENG_SOURCE_FILES} 个文件，两张地图，不是一条请求路径` },
        { en: 'batch: batch_inference.py → generate/reward', zh: '批量：batch_inference.py → 生成/reward' },
        { en: 'PPO: train_ppo_ray.py → experience_maker.py', zh: 'PPO：train_ppo_ray.py → experience_maker.py' },
        { en: '+ ppo_actor.py → vllm_engine.py', zh: '+ ppo_actor.py → vllm_engine.py' },
      ],
    },
  }, {
    caption: `A separate weight-update log times one q_proj tensor. Model code: ${UPDATE_DEBUG_INNER_S} s; whole call: ${UPDATE_DEBUG_OUTER_S} s.`,
    captionZh: `另一份权重更新记录给同一个 q_proj 张量计时。模型计算 ${UPDATE_DEBUG_INNER_S} 秒，整个调用 ${UPDATE_DEBUG_OUTER_S} 秒。`,
    title: 'Moves 3–4 of 6 · suspect, then measure q_proj', titleZh: '第 3–4 步做法 · 猜想，再测量 q_proj',
    subtitle: 'one tensor stays identical through every timer', subtitleZh: '同一个张量穿过每一个计时点',
    foot: 'Tensor: model.layers.0.self_attn.q_proj.weight · timings: Ch. 7 Step 5.', footZh: '张量：model.layers.0.self_attn.q_proj.weight · 计时见第 7 章第 5 步。',
    legend: 'Orange = suspects and waits · blue = q_proj measurements', legendZh: '橙 = 嫌疑与等待 · 蓝 = q_proj 测量结果',
    nodes: [
      { title: '1 · SUSPECT', titleZh: '1 · 猜想', result: '5 hypotheses', resultZh: '5 个嫌疑', body: 'https · call cost · no async', bodyZh: 'https 分层 · 调用开销', body2: 'blocking · NCCL', body2Zh: '没异步 · 阻塞 · NCCL', tone: 'orange' },
      { title: '2 · TIME q_proj', titleZh: '2 · 测量 q_proj', result: `${UPDATE_DEBUG_OUTER_S} s interface`, resultZh: `接口 ${UPDATE_DEBUG_OUTER_S} 秒`, body: `${UPDATE_DEBUG_INNER_S} s model runner`, bodyZh: `model runner ${UPDATE_DEBUG_INNER_S} 秒`, body2: 'same tensor, same call', body2Zh: '同一 tensor，同一次调用', tone: 'blue' },
      { title: '3 · LOCATE q_proj', titleZh: '3 · 定位 q_proj', result: `${UPDATE_DEBUG_SLEEP_COUNT} × sleep(${UPDATE_DEBUG_SLEEP_MS} ms)`, resultZh: `${UPDATE_DEBUG_SLEEP_COUNT} × sleep(${UPDATE_DEBUG_SLEEP_MS} ms)`, body: `${UPDATE_DEBUG_SLEEP_TOTAL_MS} ms of this ${UPDATE_DEBUG_OUTER_MS} ms call`, bodyZh: `这次 ${UPDATE_DEBUG_OUTER_MS} ms 里占 ${UPDATE_DEBUG_SLEEP_TOTAL_MS} ms`, body2: 'in tokenizer manager', body2Zh: '在 tokenizer manager', tone: 'blue' },
    ],
    formulas: [
      { en: 'same q_proj: Runtime → tokenizer manager → scheduler → tp worker → model runner', zh: '同一 q_proj：Runtime → tokenizer manager → scheduler → tp worker → model runner' },
      { en: `${UPDATE_DEBUG_SLEEP_COUNT} × ${UPDATE_DEBUG_SLEEP_MS} ms = ${UPDATE_DEBUG_SLEEP_TOTAL_MS} ms of this ${UPDATE_DEBUG_OUTER_MS} ms call`, zh: `${UPDATE_DEBUG_SLEEP_COUNT} × ${UPDATE_DEBUG_SLEEP_MS} ms = 这次 ${UPDATE_DEBUG_OUTER_MS} ms 调用里的 ${UPDATE_DEBUG_SLEEP_TOTAL_MS} ms` },
      { en: `${UPDATE_DEBUG_OUTER_S} ÷ ${UPDATE_DEBUG_INNER_S} ≈ 33×, rounded`, zh: `${UPDATE_DEBUG_OUTER_S} ÷ ${UPDATE_DEBUG_INNER_S} ≈ 33 倍，均为舍入值` },
      { en: `separate finding: first broadcast ${ENG_FIRST_BROADCAST_MIN_S}–${ENG_FIRST_BROADCAST_MAX_S} s → warm-up (Ch. 7 Step 7)`, zh: `另一项发现：首次广播 ${ENG_FIRST_BROADCAST_MIN_S}–${ENG_FIRST_BROADCAST_MAX_S} 秒 → warm-up（第 7 章第 7 步）` },
    ],
    mobile: {
      title: '3–4 of 6 · measure q_proj', titleZh: '第 3–4 步 · 测量 q_proj',
      subtitle: 'one tensor through every timer', subtitleZh: '同一 tensor 穿过每个计时点',
      foot: 'Timings: Ch. 7 Step 5.', footZh: '计时见第 7 章第 5 步。',
      legend: 'Orange = suspects · blue = q_proj timings', legendZh: '橙 = 嫌疑 · 蓝 = q_proj 计时',
      formulas: [
        { en: 'model.layers.0.self_attn.q_proj.weight', zh: 'model.layers.0.self_attn.q_proj.weight' },
        { en: `q_proj: ${UPDATE_DEBUG_OUTER_S} s call · ${UPDATE_DEBUG_INNER_S} s model`, zh: `q_proj：调用 ${UPDATE_DEBUG_OUTER_S} 秒 · 模型 ${UPDATE_DEBUG_INNER_S} 秒` },
        { en: `${UPDATE_DEBUG_SLEEP_COUNT} × ${UPDATE_DEBUG_SLEEP_MS} ms = ${UPDATE_DEBUG_SLEEP_TOTAL_MS} ms in that call`, zh: `这次调用：${UPDATE_DEBUG_SLEEP_COUNT} × ${UPDATE_DEBUG_SLEEP_MS} ms = ${UPDATE_DEBUG_SLEEP_TOTAL_MS} ms` },
      ],
    },
  }, {
    caption: 'On Hyperbolic, only the backend selection changes among the training inputs. The log keeps commands, not reward curves.',
    captionZh: 'Hyperbolic 上只有后端选择不同，其他训练输入相同。记录只有命令，没有 reward 曲线。',
    title: 'Move 5 of 6 · set up a one-variable check', titleZh: '第 5 步做法 · 设置单变量对拍',
    subtitle: 'backend = the engine that generates tokens · one training input differs', subtitleZh: 'backend = 生成 token 的引擎 · 对拍只改一个训练输入',
    foot: "Hyperbolic 100K = this public experiment group's name · commands retained; reward curves not retained.", footZh: 'Hyperbolic 100K = 这组公开实验的名字 · 保留了命令，没有保留 reward 曲线。',
    legend: 'Blue = unchanged recipe · orange = backend flag · red = current card', legendZh: '蓝 = 配方不变 · 橙 = 后端开关 · 红 = 当前卡',
    nodes: [
      { title: 'SAME RECIPE', titleZh: '同一配方', result: `${ENG_PRACTICE_SAMPLES.toLocaleString('en-US')} prompts`, resultZh: `${ENG_PRACTICE_SAMPLES.toLocaleString('en-US')} 条 prompt`, body: 'Hyperbolic · 32 per batch', bodyZh: 'Hyperbolic · 每批 32 条', body2: 'same software: rlhf-sglang', body2Zh: '同一软件环境：rlhf-sglang', tone: 'blue' },
      { title: 'RUN A', titleZh: '运行 A', result: '--backend sglang', resultZh: '--backend sglang', body: 'the new token engine', bodyZh: '新接入的引擎', tone: 'orange' },
      { title: 'RUN B', titleZh: '运行 B', result: '--backend vllm', resultZh: '--backend vllm', body: 'the existing token engine', bodyZh: '原有引擎', tone: 'orange' },
    ],
    formulas: [
      { en: 'train_batch_size 32 = 32 prompts per training batch', zh: 'train_batch_size 32 = 每个训练 batch 32 条 prompt' },
      { en: `${ENG_PRACTICE_SAMPLES.toLocaleString('en-US')} = 3,125 × 32 prompts · scale only`, zh: `${ENG_PRACTICE_SAMPLES.toLocaleString('en-US')} = 3,125 × 32 条 prompt · 只作数量对照` },
      { en: 'same software; only the backend training input differs', zh: '同一软件环境；只有后端这个训练输入不同' },
      { en: 'reward curves: not retained in the public log', zh: '公开记录没有保留 reward 曲线' },
    ],
    mobile: {
      title: '5 of 6 · one variable', titleZh: '第 5 步 · 一个变量',
      subtitle: 'two runs, one difference', subtitleZh: '两次运行一处不同',
      foot: 'Hyperbolic 100K = experiment name · no curves retained.', footZh: 'Hyperbolic 100K = 实验组名字 · 没有保留曲线。',
      legend: 'Blue = fixed · orange = backend · red = current', legendZh: '蓝 = 不变 · 橙 = 后端 · 红 = 当前卡',
      formulas: [
        { en: 'train_batch_size 32 = 32 / batch', zh: 'train_batch_size 32 = 每批 32 条' },
        { en: `${ENG_PRACTICE_SAMPLES.toLocaleString('en-US')} = 3,125 × 32 prompts`, zh: `${ENG_PRACTICE_SAMPLES.toLocaleString('en-US')} = 3,125 × 32 条 prompt` },
        { en: 'reward curves: not retained', zh: '没有保留 reward 曲线' },
      ],
    },
  }, {
    caption: 'The handoff ships the test, numbers and smallest change. What evidence does a merged PR leave behind?',
    captionZh: '交付物里有测试、数字和最小改动。一个合并的 PR 留下哪些证据？',
    title: 'Move 6 of 6 · hand off something checkable', titleZh: '第 6 步做法 · 交付可复查的东西',
    subtitle: 'review = a stranger reruns your evidence', subtitleZh: '评审 = 陌生人重跑你的证据',
    foot: 'The CI lesson comes from the same log: local success is not the whole check.', footZh: 'CI 的教训来自同一份记录：本机通过不算验完。',
    legend: 'Blue = evidence and answers · orange = one boundary', legendZh: '蓝 = 证据与答案 · 橙 = 一条边界',
    nodes: [
      { title: 'THE TEST', titleZh: '测试', result: 'rerunnable', resultZh: '可重跑', body: 'unit test ships too', bodyZh: '单测随改动交付', tone: 'blue' },
      { title: 'BEFORE / AFTER', titleZh: '前后数字', result: `${UPDATE_DEBUG_INITIAL_S} → ≈${UPDATE_DEBUG_WARMUP_1B_S} s`, resultZh: `${UPDATE_DEBUG_INITIAL_S} → 约 ${UPDATE_DEBUG_WARMUP_1B_S} 秒`, body: `1B · 8B ≈ ${UPDATE_DEBUG_WARMUP_8B_S} s`, bodyZh: `1B；8B 约 ${UPDATE_DEBUG_WARMUP_8B_S} 秒`, tone: 'blue' },
      { title: 'BOUNDARY', titleZh: '边界', result: 'local ≠ retest', resultZh: '本机 ≠ 项目复测', body: 'project tests after submit', bodyZh: '提交后由项目复测', body2: 'choose GPU explicitly', body2Zh: '明确选择 GPU', tone: 'orange' },
      { title: 'NEXT · PR EVIDENCE', titleZh: '下一步 · PR 证据', result: 'CI + review', resultZh: 'CI + review', body: 'what actually ran?', bodyZh: '到底跑过什么？', tone: 'blue' },
    ],
    formulas: [
      { en: 'changed code lines = only what the fix needs', zh: '改动的代码行 = 只留这次修复需要的' },
      { en: 'project tests run after submit; local success is not enough', zh: '项目在提交后复测；本机通过还不够' },
      { en: 'next: inspect PR evidence before trusting the outcome', zh: '下一步：先核对 PR 证据，再相信结果' },
    ],
    mobile: {
      title: '6 of 6 · hand off', titleZh: '第 6 步 · 交付',
      subtitle: 'review = rerun the evidence', subtitleZh: '评审 = 重跑证据',
      foot: 'Local success is not the whole check.', footZh: '本机通过不算验完。',
      legend: 'Blue = evidence · orange = boundary', legendZh: '蓝 = 证据 · 橙 = 边界',
      formulas: [
        { en: 'changed lines = only what the fix needs', zh: '改动行 = 只留本次修复需要的' },
        { en: 'next: PR evidence before outcome', zh: '下一步：先看 PR 证据再看结果' },
      ],
    },
  }, {
    caption: `PR #${ENG_PR_NUMBER} has no retained CI checks. Joining main cannot prove which tests ran.`,
    captionZh: `PR #${ENG_PR_NUMBER} 没有保留 CI 检查记录。加入主线不能证明跑过哪些测试。`,
    title: `PR #${ENG_PR_NUMBER} · evidence before outcome`, titleZh: `PR #${ENG_PR_NUMBER} · 先看证据，再看结果`,
    subtitle: 'PR = proposed change to shared code · CI = automatic project checks', subtitleZh: 'PR = 提议修改共享代码 · CI = 项目自动检查',
    foot: `PR version ${ENG_PR_HEAD_SHORT}; CI records checked 2026-11-30.`, footZh: `PR 版本 ${ENG_PR_HEAD_SHORT}；CI 记录查于 2026-11-30。`,
    legend: 'Blue = retained public evidence · orange = missing evidence or coverage', legendZh: '蓝 = 保留的公开证据 · 橙 = 缺失证据或覆盖范围',
    nodes: [
      { title: 'CODE · RETAINED', titleZh: '代码 · 已留存', result: ENG_PR_HEAD_SHORT, resultZh: ENG_PR_HEAD_SHORT, body: `code + tests · ${ENG_PR_CHANGED_FILES} files`, bodyZh: `代码 + 测试 · ${ENG_PR_CHANGED_FILES} 个文件`, body2: `+${ENG_PR_ADDITIONS} −${ENG_PR_DELETIONS} · not tiny`, body2Zh: `+${ENG_PR_ADDITIONS} −${ENG_PR_DELETIONS} · 不是小 diff`, tone: 'blue' },
      { title: 'LOCAL TESTS', titleZh: '本地测试', result: `${UPDATE_DEBUG_INITIAL_S} → ≈${UPDATE_DEBUG_WARMUP_1B_S} s`, resultZh: `${UPDATE_DEBUG_INITIAL_S} → 约 ${UPDATE_DEBUG_WARMUP_1B_S} 秒`, body: 'public log, not CI', bodyZh: '公开本地日志，不是 CI', body2: 'CI selects small model', body2Zh: 'CI 只选小模型', tone: 'blue' },
      { title: 'CI · EVIDENCE GAP', titleZh: 'CI · 证据缺口', result: `${ENG_PR_RETAINED_CHECK_RUNS} checks retained`, resultZh: `保留 ${ENG_PR_RETAINED_CHECK_RUNS} 条检查`, body: 'main ≠ CI passed', bodyZh: '加入主线 ≠ CI 通过', body2: 'raw logs unavailable', body2Zh: '没有原始日志', tone: 'orange' },
      { title: 'REVIEW → MAIN', titleZh: '评审 → 主线', result: `${ENG_PR_CHANGES_REQUESTED}× requests`, resultZh: `${ENG_PR_CHANGES_REQUESTED} 次修改要求`, body: 'approved → main', bodyZh: '批准 → 主线', body2: `${ENG_PR_HEAD_SHORT} · ${ENG_PR_MERGE_DAY}`, body2Zh: `${ENG_PR_HEAD_SHORT} · ${ENG_PR_MERGE_DAY}`, tone: 'blue' },
    ],
    formulas: [
      { en: `scope: weight-update code + tests · ${ENG_PR_CHANGED_FILES} files · +${ENG_PR_ADDITIONS} −${ENG_PR_DELETIONS} (not tiny)`, zh: `范围：权重代码 + 测试 · ${ENG_PR_CHANGED_FILES} 个文件 · +${ENG_PR_ADDITIONS} −${ENG_PR_DELETIONS}（不是小 diff）` },
      { en: 'root cause: 3 sleeps + missing warm-up · public local log', zh: '根因：3 个 sleep + 首次通信未预热 · 公开本地日志' },
      { en: 'next: how CI starts on one commit', zh: '下一步：CI 怎样检查一个提交' },
    ],
    mobile: {
      title: `PR #${ENG_PR_NUMBER} · evidence first`, titleZh: `PR #${ENG_PR_NUMBER} · 先看证据`,
      subtitle: 'PR = proposed change · CI = project checks', subtitleZh: 'PR = 提议修改 · CI = 项目检查',
      foot: `PR version ${ENG_PR_HEAD_SHORT}; CI checked 2026-11-30.`, footZh: `PR 版本 ${ENG_PR_HEAD_SHORT}；CI 查于 2026-11-30。`,
      legend: 'Blue = evidence · orange = gaps', legendZh: '蓝 = 证据 · 橙 = 缺口',
      formulas: [
        { en: `${ENG_PR_CHANGED_FILES} files · +${ENG_PR_ADDITIONS} −${ENG_PR_DELETIONS} · not tiny`, zh: `${ENG_PR_CHANGED_FILES} 个文件 · +${ENG_PR_ADDITIONS} −${ENG_PR_DELETIONS} · 不是小 diff` },
        { en: `local: ${UPDATE_DEBUG_INITIAL_S} → ≈${UPDATE_DEBUG_WARMUP_1B_S} s`, zh: `本地：${UPDATE_DEBUG_INITIAL_S} → 约 ${UPDATE_DEBUG_WARMUP_1B_S} 秒` },
        { en: 'CI selects one small model · 0 checks retained', zh: 'CI 选一个小模型 · 保留 0 条检查' },
        { en: 'next: how CI starts on one commit', zh: '下一步：CI 怎样检查一个提交' },
      ],
    },
  }, {
    caption: '/tag-and-rerun-ci starts CI on the current commit. A new push needs fresh checks.',
    captionZh: '/tag-and-rerun-ci 让 CI 检查当前提交。新 push 要在新的提交上重查。',
    title: 'Start CI on the current commit', titleZh: '让 CI 检查当前提交',
    subtitle: 'run-ci = the label CI needs · head = the PR commit visible now', subtitleZh: 'run-ci = CI 需要的标签 · head = 现在看到的 PR 提交',
    foot: 'Guide pinned at 50ed4c; starting CI does not prove it passed.', footZh: '指南固定在 50ed4c；启动 CI 不等于 CI 通过。',
    legend: 'Orange = trigger state or action · blue = commit evidence · red = current', legendZh: '橙 = 触发状态或操作 · 蓝 = 提交证据 · 红 = 当前',
    nodes: [
      { title: 'NO LABEL', titleZh: '没有标签', result: 'CI waits', resultZh: 'CI 等待', body: 'run-ci required', bodyZh: '需要 run-ci', body2: 'no checks started yet', body2Zh: '还没有启动检查', tone: 'orange' },
      { title: 'COMMENT', titleZh: '评论', result: '/tag-and-rerun-ci', resultZh: '/tag-and-rerun-ci', body: 'trusted person', bodyZh: '指南信任的人', body2: 'label + run this head', body2Zh: '加标签并检查这个 head', tone: 'orange' },
      { title: 'PUSH A → B', titleZh: '从 A 推到 B', result: 'new checks', resultZh: '重新检查', body: 'A passed ≠ B passed', bodyZh: 'A 通过不等于 B 通过', body2: 'rerun on B', body2Zh: '在 B 上重跑', tone: 'blue' },
    ],
    formulas: [
      { en: 'label = a named PR switch · authorized user = someone the guide lets start CI', zh: 'label = PR 上的命名开关 · 有权限的人 = 指南允许启动 CI 的人' },
      { en: '/tag-run-ci-label = label only; only future commits trigger CI', zh: '/tag-run-ci-label = 只加标签；只有未来提交会触发 CI' },
      { en: '/tag-and-rerun-ci = add run-ci + run CI on the commit visible now', zh: '/tag-and-rerun-ci = 加 run-ci，并检查现在看到的提交' },
      { en: 'CI machines are limited, so only trusted contributors start them · checks on A ≠ checks on B', zh: 'CI 机器有限，只有受信任的贡献者能启动 · A 的检查 ≠ B 的检查' },
      { en: 'next: six answers for your own PR', zh: '下一步：答清自己 PR 的六个问题' },
    ],
    mobile: {
      title: 'Start CI on this commit', titleZh: '检查当前提交',
      subtitle: 'run-ci = label · head = current commit', subtitleZh: 'run-ci = 必需标签 · head = 当前 PR 提交',
      foot: 'Pinned guide; started ≠ passed.', footZh: '固定指南；启动 ≠ 通过。',
      legend: 'Orange = state/action · blue = evidence', legendZh: '橙 = 状态或操作 · 蓝 = 证据',
      formulas: [
        { en: 'no run-ci → CI waits', zh: '没有 run-ci → CI 等待' },
        { en: 'label = PR switch · authorized = trusted person', zh: 'label = PR 开关 · 有权限 = 指南信任的人' },
        { en: '/tag-run-ci-label = future only · /tag-and-rerun-ci = this head', zh: '/tag-run-ci-label = 未来提交 · /tag-and-rerun-ci = 当前提交' },
        { en: 'limited CI machines · push B → rerun B · next: six answers', zh: 'CI 机器有限 · 推到 B → 在 B 上重跑 · 下一步：六问' },
      ],
    },
  }, {
    caption: 'Before you submit, answer six questions about your change. What else counts as a contribution?',
    captionZh: '提交前，先答清关于这次修改的六个问题。除了代码，什么也算贡献？',
    title: 'Before review · six author answers', titleZh: '评审前 · 作者答清六件事',
    subtitle: 'author check = explain your change before asking for review', subtitleZh: '作者自查 = 请人评审前，先讲清自己的修改',
    foot: 'Adapted from zero-to-sglang Part 0.1; project rules still apply.', footZh: '改自 zero-to-sglang 第 0.1 章；项目自己的规则仍然有效。',
    legend: "Blue = this case's evidence · orange = your pre-submit answers", legendZh: '蓝 = 本例已有证据 · 橙 = 你提交前要给的答案',
    nodes: [
      { title: '1 · MOTIVATION', titleZh: '1 · 为什么改', result: `${UPDATE_DEBUG_INITIAL_S} s update`, resultZh: `${UPDATE_DEBUG_INITIAL_S} 秒更新`, body: 'name the problem', bodyZh: '说清要解决的问题', tone: 'blue' },
      { title: '2 · REPRODUCE', titleZh: '2 · 怎样复现', result: 'public 2-GPU test', resultZh: '公开双卡测试', body: `${UPDATE_DEBUG_INITIAL_S} → ≈${UPDATE_DEBUG_WARMUP_1B_S} s`, bodyZh: `${UPDATE_DEBUG_INITIAL_S} → 约 ${UPDATE_DEBUG_WARMUP_1B_S} 秒`, body2: 'profile = time spent', body2Zh: 'profile = 时间花在哪', tone: 'blue' },
      { title: '3 MAP · 4 EXPLAIN', titleZh: '3 画路径 · 4 讲改动', result: 'your files + edits', resultZh: '你的文件和改动', body: 'calls + other effects', bodyZh: '调用 + 影响什么', body2: 'delete function: breaks?', body2Zh: '删掉一个函数会怎样？', tone: 'orange' },
      { title: '5 TEST · 6 DISCUSS', titleZh: '5 测试 · 6 先讨论', result: 'small + tested', resultZh: '小而有测试的改动', body: 'new dependency?', bodyZh: '新依赖？', body2: 'abstraction or default?', body2Zh: '新抽象或默认值？', tone: 'orange' },
    ],
    formulas: [
      { en: 'six answers: why · reproduce · map+explain · small+test · discuss', zh: '六个答案：为什么 · 复现 · 路径+讲解 · 小改动+测试 · 讨论' },
      { en: "dependency = another project's code · abstraction = a shared helper · default = starting value → discuss first", zh: '依赖 = 其他项目的代码 · 抽象 = 多处共用的代码 · 默认值 = 起始值 → 先讨论' },
      { en: 'next: what can you contribute besides code?', zh: '下一步：除了代码，你还能贡献什么？' },
    ],
    mobile: {
      title: 'Before review · 6 answers', titleZh: '评审前 · 答清 6 件事',
      subtitle: 'explain your change first', subtitleZh: '先讲清自己的修改',
      foot: 'Course guidance; project rules still apply.', footZh: '这是课程建议；项目规则仍然有效。',
      legend: 'Blue = case evidence · orange = your answers', legendZh: '蓝 = 本例证据 · 橙 = 你的答案',
      formulas: [
        { en: 'why → reproduce → map + explain', zh: '为什么 → 复现 → 路径 + 讲解' },
        { en: 'small + tested · discuss before coding', zh: '小改动 + 测试 · 动手前先讨论' },
        { en: "dependency = another project's code", zh: '依赖 = 其他项目的代码' },
        { en: 'abstraction = shared helper · default = start value', zh: '抽象 = 多处共用的代码 · 默认值 = 起始值' },
        { en: 'next: contributions besides code?', zh: '下一步：代码以外的贡献？' },
      ],
    },
  }, {
    caption: "Code is one contribution. Docs, translation, reproduction and finding a bug's cause count too.",
    captionZh: '代码只是一种贡献。文档、翻译、复现和找出 bug 原因也算。',
    title: 'More than code · useful things to leave', titleZh: '代码以外 · 留下有用的东西',
    subtitle: 'contribution = something useful you leave for the next person', subtitleZh: '贡献 = 留给下一个人有用的东西',
    foot: 'Adapted from zero-to-sglang Part 0.1; project rules still apply.', footZh: '改自 zero-to-sglang 第 0.1 章；项目自己的规则仍然有效。',
    legend: 'Blue = useful things left for the next person', legendZh: '蓝 = 留给下一个人的有用东西',
    nodes: [
      { title: 'DOCUMENT', titleZh: '写文档', result: 'setup notes', resultZh: '安装笔记', body: 'start faster', bodyZh: '下一个人更快开始', tone: 'blue' },
      { title: 'TRANSLATE', titleZh: '做翻译', result: 'update weights', resultZh: 'update weights', body: '→ 更新权重', bodyZh: '→ 更新权重', tone: 'blue' },
      { title: 'REPRODUCE', titleZh: '做复现', result: 'command + numbers', resultZh: '命令 + 数字', body: 'check it again', bodyZh: '下一个人可以核对', tone: 'blue' },
      { title: 'FIND THE CAUSE', titleZh: '找出原因', result: 'small failing case', resultZh: '小型失败案例', body: 'fix the right thing', bodyZh: '修真正出问题的地方', tone: 'blue' },
    ],
    formulas: [
      { en: 'code is one way; useful records help the next person too', zh: '代码是一种方式；有用的记录也能帮助下一个人' },
      { en: 'book map: data (Ch. 1, 13) · weights (Ch. 6–8)', zh: '全书地图：数据（第 1、13 章）· 权重（第 6–8 章）' },
      { en: 'waits (Ch. 1, 14) · memory (Ch. 2, 15)', zh: '等待（第 1、14 章）· 显存（第 2、15 章）' },
      { en: 'one system, four ways to look at it', zh: '同一个系统，四种看法' },
      { en: 'next · Ch. 17 Step 1: DP worker = a generator with its own fixed request list', zh: '下一步 · 第 17 章第 1 步：DP worker = 持有固定请求列表的生成器' },
      { en: '512 ÷ 4 = 128 requests per worker · A done at 2, D at 10 → 8-slot wait', zh: '512 ÷ 4 = 每个 worker 128 个请求 · A 第 2 格完成，D 第 10 格 → 等 8 格' },
    ],
    mobile: {
      title: 'More than code', titleZh: '代码以外的贡献',
      subtitle: 'leave something useful behind', subtitleZh: '留下有用的东西',
      foot: 'Course guidance; project rules still apply.', footZh: '这是课程建议；项目规则仍然有效。',
      legend: 'Blue = useful things to leave', legendZh: '蓝 = 留下的有用东西',
      formulas: [
        { en: 'docs · translation · reproduction', zh: '文档 · 翻译 · 复现' },
        { en: "find the bug's cause", zh: '找出 bug 的原因' },
        { en: 'Ch. 1,13 data · Ch. 6–8 weights', zh: '数据：第 1、13 章 · 权重：第 6–8 章' },
        { en: 'Ch. 1,14 waits · Ch. 2,15 memory', zh: '等待：第 1、14 章 · 显存：第 2、15 章' },
        { en: 'one system, four views', zh: '同一系统，四种看法' },
        { en: 'next · Ch. 17: DP worker = fixed-list generator', zh: '下一步 · 第 17 章：DP worker = 固定列表生成器' },
        { en: '512 ÷ 4 = 128 each · A 2, D 10 → wait 8', zh: '512 ÷ 4 = 每个 128 · A 第 2 格，D 第 10 格 → 等 8 格' },
      ],
    },
  }];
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
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    phase = 0;
    const count = steps[s].nodes.length + 1;
    if (reduceMotion) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      timers.length = 0;
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * 1400));
      const ms = count * 1400 + 4500;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const cur = $derived(steps[step]);
  const W = $derived(phone ? 300 : 720);
  const start = 80;
  const phoneStride = 136;
  const formulas = $derived(phone && cur.mobile?.formulas ? cur.mobile.formulas : cur.formulas);
  const formulaStart = 315;
  const phoneFormulaStart = $derived(start + cur.nodes.length * phoneStride + 10);
  const legendY = $derived(phone ? phoneFormulaStart + (formulas.length - 1) * 27 + 30 : formulaStart + (cur.formulas.length - 1) * 29 + 45);
  const H = $derived(phone && step === 7 ? 327 : phone ? legendY + 55 : Math.max(500, legendY + 55));
  const nodeW = (count: number) => count === 2 ? 260 : count === 3 ? 200 : 155;
  const nodeX = (i: number, count: number) => count === 2 ? 65 + i * 330 : count === 3 ? 35 + i * 225 : 25 + i * 175;
  const aria = $derived([
    $lang === 'zh' ? cur.captionZh : cur.caption,
    phone ? t(cur.mobile?.subtitle ?? cur.subtitle, cur.mobile?.subtitleZh ?? cur.subtitleZh) : t(cur.subtitle, cur.subtitleZh),
    ...cur.nodes.map((node) => `${t(node.title, node.titleZh)}: ${t(node.result, node.resultZh)}. ${t(node.body, node.bodyZh)}${node.body2 ? ` ${t(node.body2, node.body2Zh ?? node.body2)}` : ''}`),
    ...formulas.map((line) => t(line.en, line.zh)),
    phone ? t(cur.mobile?.foot ?? cur.foot, cur.mobile?.footZh ?? cur.footZh) : t(cur.foot, cur.footZh),
  ].join(' '));
</script>

<figure class="viz" class:step9-font-floor={step === 7 || step === 9} data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.nodes.length}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={aria}>
      <defs><marker id="eng-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--line)" /></marker></defs>
      {#if !reduceMotion && step !== 4}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} label={t('loops · red = current', '循环 · 红 = 当前')} />{/if}
      <text x={phone ? 18 : 36} y="30" class="title">{phone ? t(cur.mobile?.title ?? cur.title, cur.mobile?.titleZh ?? cur.titleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 18 : 36} y="55" class="label">{phone ? t(cur.mobile?.subtitle ?? cur.subtitle, cur.mobile?.subtitleZh ?? cur.subtitleZh) : t(cur.subtitle, cur.subtitleZh)}</text>
      {#if phone && step === 7}
        {#each cur.nodes as node, i}
          {@const y = 80 + i * 55}
          <g data-card={i} opacity={i <= phase ? 1 : 0.3} class="reveal">
            <rect x="18" y={y - 22} width="264" height="44" rx="8" fill={fill(node.tone)} stroke={phase === i || (phase === cur.nodes.length && i === cur.nodes.length - 1) ? 'var(--eos)' : stroke(node.tone)} stroke-width={phase === i || (phase === cur.nodes.length && i === cur.nodes.length - 1) ? 3 : 1} />
            <text x="28" {y} class="small strong">{i <= phase ? `${t(node.title, node.titleZh)} · ${t(node.result, node.resultZh)}` : t('PENDING', '待展开')}</text>
            <text x="28" y={y + 18} class="small">{i <= phase ? `${t(node.body, node.bodyZh)} · ${t(node.body2 ?? '', node.body2Zh ?? '')}` : t('not revealed', '还没展开')}</text>
          </g>
        {/each}
        <text x="150" y="228" text-anchor="middle" class="small">{t('/tag-run-ci-label = label only', '/tag-run-ci-label = 只加标签')}</text>
        <text x="150" y="246" text-anchor="middle" class="small">{t('label = PR switch · label-only → future', 'label = PR 开关 · 只加标签只影响未来')}</text>
        <text x="150" y="264" text-anchor="middle" class="small">{t('limited CI machines · push B → rerun B', 'CI 机器有限 · 推到 B → 在 B 上重跑')}</text>
        <text x="150" y="282" text-anchor="middle" class="small">{t('Next: six answers for your own PR', '下一步：答清自己 PR 的六个问题')}</text>
        <text data-legend="ci" x="150" y="300" text-anchor="middle" class="small">{t(cur.mobile?.legend ?? cur.legend, cur.mobile?.legendZh ?? cur.legendZh)}</text>
      {:else if phone}
        {#each cur.nodes as node, i}
          {@const y = start + i * phoneStride}
          <g data-card={i} opacity={i <= phase ? 1 : 0.3} class="reveal">
            <rect x="25" {y} width="250" height="120" rx="11" fill={fill(node.tone)} stroke={phase === i || (phase === cur.nodes.length && i === cur.nodes.length - 1) ? 'var(--eos)' : stroke(node.tone)} stroke-width={phase === i || (phase === cur.nodes.length && i === cur.nodes.length - 1) ? 3 : 1} />
            <text x="150" y={y + 24} text-anchor="middle" class="small strong">{i <= phase ? t(node.title, node.titleZh) : t('PENDING', '待展开')}</text>
            <text x="150" y={y + 51} text-anchor="middle" class="result">{i <= phase ? t(node.result, node.resultZh) : '?'}</text>
            <text x="150" y={y + (node.body2 ? 76 : 84)} text-anchor="middle" class="small">{i <= phase ? t(node.body, node.bodyZh) : t('not revealed', '还没展开')}</text>
            {#if node.body2}<text x="150" y={y + 100} text-anchor="middle" class="small">{i <= phase ? t(node.body2, node.body2Zh ?? node.body2) : '?'}</text>{/if}
            {#if i < cur.nodes.length - 1 && i >= (cur.flowStart ?? 0)}<line x1="150" y1={y + 120} x2="150" y2={y + 132} stroke="var(--line)" stroke-width="2.5" marker-end="url(#eng-arrow)" />{/if}
          </g>
        {/each}
        {#each formulas as line, i}<text x="150" y={phoneFormulaStart + i * 27} text-anchor="middle" class={i === 0 ? 'result' : 'small'}>{t(line.en, line.zh)}</text>{/each}
        <text x="150" y={legendY} text-anchor="middle" class="small">{t(cur.mobile?.legend ?? cur.legend, cur.mobile?.legendZh ?? cur.legendZh)}</text>
      {:else}
        {#each cur.nodes as node, i}
          {@const w = nodeW(cur.nodes.length)}
          {@const x = nodeX(i, cur.nodes.length)}
          <g data-card={i} opacity={i <= phase ? 1 : 0.3} class="reveal">
            <rect {x} y="105" width={w} height="160" rx="12" fill={fill(node.tone)} stroke={phase === i || (phase === cur.nodes.length && i === cur.nodes.length - 1) ? 'var(--eos)' : stroke(node.tone)} stroke-width={phase === i || (phase === cur.nodes.length && i === cur.nodes.length - 1) ? 3 : 1} />
            <text x={x + w / 2} y="131" text-anchor="middle" class="small strong">{i <= phase ? t(node.title, node.titleZh) : t('PENDING', '待展开')}</text>
            <text x={x + w / 2} y="163" text-anchor="middle" class="result">{i <= phase ? t(node.result, node.resultZh) : '?'}</text>
            <text x={x + w / 2} y={node.body2 ? 196 : 205} text-anchor="middle" class="small">{i <= phase ? t(node.body, node.bodyZh) : t('not revealed', '还没展开')}</text>
            {#if node.body2}<text x={x + w / 2} y="222" text-anchor="middle" class="small">{i <= phase ? t(node.body2, node.body2Zh ?? node.body2) : '?'}</text>{/if}
            {#if i < cur.nodes.length - 1 && i >= (cur.flowStart ?? 0)}<line x1={x + w} y1="185" x2={nodeX(i + 1, cur.nodes.length)} y2="185" stroke="var(--line)" stroke-width="2.5" marker-end="url(#eng-arrow)" />{/if}
          </g>
        {/each}
        {#each cur.formulas as line, i}<text x="360" y={formulaStart + i * 29} text-anchor="middle" class={i === 0 ? 'result' : 'small'}>{t(line.en, line.zh)}</text>{/each}
        <text data-legend={step === 7 ? 'ci' : undefined} x="360" y={H - 55} text-anchor="middle" class="small">{t(cur.legend, cur.legendZh)}</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(cur.mobile?.foot ?? cur.foot, cur.mobile?.footZh ?? cur.footZh) : t(cur.foot, cur.footZh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh} deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .result { font-family: var(--mono); font-size: 14px; font-weight: 650; fill: var(--fg); }
  .reveal { transition: opacity 450ms; }
  @media (min-width: 601px) { .step9-font-floor :global(.tag), .step9-font-floor .footnote { font-size: 12px; } }
  @media (max-width: 600px) { .title { font-size: 16px; } .label, .small { font-size: 12px; } .result { font-size: 12px; } }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
