<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import * as N from '../../ml-sys/numbers';

  type Tone = 'plain' | 'blue' | 'orange';
  type Line = { en: string; zh: string };
  type Node = { title: string; titleZh: string; result: string; resultZh: string; body: string; bodyZh: string; tone: Tone };
  type MobileText = { title: string; titleZh: string; subtitle: string; subtitleZh: string; foot: string; footZh: string; legend: string; legendZh: string; formulas?: Line[] };
  type Step = { caption: string; captionZh: string; title: string; titleZh: string; subtitle: string; subtitleZh: string; foot: string; footZh: string; legend: string; legendZh: string; nodes: Node[]; formulas: Line[]; flow?: boolean; compare?: boolean; phases?: number; mobile?: MobileText };

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const fill = (tone: Tone) => tone === 'blue' ? 'var(--accent-soft)' : tone === 'orange' ? 'var(--gen-soft)' : 'var(--bg)';
  const stroke = (tone: Tone) => tone === 'blue' ? 'var(--accent)' : tone === 'orange' ? 'var(--gen)' : 'var(--line)';
  const signed = (value: number) => `${value >= 0 ? '+' : ''}${value.toFixed(2)}%`;
  const steps: Step[] = [{
    caption: 'One rollout step ends when its slowest request ends. 80% of requests finish in the first 40% of the time.',
    captionZh: '一步 rollout 等到最慢的请求才结束。80% 的请求在前 40% 的时间里就完成了。',
    title: 'Open one step on the dashboard', titleZh: '打开训练面板上的一步',
    subtitle: 'the dashboard records one time per training step', subtitleZh: '训练面板只给每一步训练记一个时间',
    foot: 'Reported on a GSM8K multi-turn run; bar lengths are illustrative.', footZh: '来自 GSM8K 多轮训练的报告；条形长度是示意。',
    legend: 'Blue = early requests · orange = the tail · red = current', legendZh: '蓝 = 早结束的请求 · 橙 = 长尾 · 红 = 当前',
    nodes: [
      { title: 'DASHBOARD', titleZh: '训练面板', result: 'one time per step', resultZh: '每步一个时间', body: 'no detail inside the step', bodyZh: '看不到这一步里面', tone: 'plain' },
      { title: 'INSIDE ONE STEP', titleZh: '展开一步', result: '80% done by 40%', resultZh: '80% 在前 40% 完成', body: 'most requests end early', bodyZh: '大多数请求早结束', tone: 'blue' },
      { title: 'THE TAIL', titleZh: '长尾', result: 'last 20% stretch it', resultZh: '最后 20% 拉长时间', body: 'the step waits for them', bodyZh: '这一步在等它们', tone: 'orange' },
    ],
    formulas: [
      { en: '80% of requests finish in the first 40% of the time', zh: '80% 的请求在前 40% 的时间里完成' },
      { en: 'the step ends when its slowest request ends', zh: '这一步等到最慢的请求才结束' },
      { en: 'one number per step cannot say which part is slow', zh: '每步一个数字，说不出慢在哪一段' },
      { en: 'Next: time every event inside the step', zh: '下一步：给这一步里的每个事件计时' },
    ],
    mobile: {
      title: 'Open one training step', titleZh: '打开一步训练',
      subtitle: 'the dashboard keeps one time per step', subtitleZh: '面板每步只记一个时间',
      foot: 'Reported values; bars are illustrative.', footZh: '报告数值；条形是示意。',
      legend: 'Blue = early · orange = tail · red = current', legendZh: '蓝 = 早结束 · 橙 = 长尾 · 红 = 当前',
      formulas: [
        { en: '80% finish in the first 40% of time', zh: '80% 在前 40% 的时间里完成' },
        { en: 'the step ends with its slowest request', zh: '这一步等到最慢的请求才结束' },
        { en: 'one number cannot say which part is slow', zh: '一个数字说不出慢在哪一段' },
        { en: 'Next: time every event', zh: '下一步：给每个事件计时' },
      ],
    },
  }, {
    caption: 'Time each event between two GPU-synchronized clocks. Each worker writes one JSON line per event per step.',
    captionZh: '在两次 GPU 同步之间给每个事件计时。每个 worker 每步给每个事件写一行 JSON。',
    title: 'Time every event as it happens', titleZh: '给每个事件当场计时',
    subtitle: `about ${N.PROFILE_LOGGER_MAX_LINES} added lines · one JSON line per event`, subtitleZh: `约 ${N.PROFILE_LOGGER_MAX_LINES} 行新代码 · 每个事件一行 JSON`,
    foot: 'Read time.time() only after torch.cuda.synchronize(), or the GPU is still running.', footZh: '先调 torch.cuda.synchronize() 再读 time.time()，否则 GPU 还没算完。',
    legend: 'Orange = clock handling · blue = event and record · red = current', legendZh: '橙 = 时钟处理 · 蓝 = 事件与记录 · 红 = 当前',
    flow: true,
    nodes: [
      { title: 'SYNC THE CLOCK', titleZh: '同步时钟', result: 'synchronize → start', resultZh: '先同步 → 记起点', body: 'wait for the GPU first', bodyZh: '先等 GPU 算完', tone: 'orange' },
      { title: 'RUN THE EVENT', titleZh: '运行事件', result: 'end − start = duration', resultZh: '终点 − 起点 = 时长', body: 'sync again, read the end', bodyZh: '再同步，读终点', tone: 'blue' },
      { title: 'WRITE ONE LINE', titleZh: '写一行记录', result: 'step_N/worker_M.jsonl', resultZh: 'step_N/worker_M.jsonl', body: 'one file per worker per step', bodyZh: '每个 worker 每步一个文件', tone: 'blue' },
    ],
    formulas: [
      { en: 'duration = end − start; both clocks follow a GPU sync', zh: '时长 = 终点 − 起点；两个时钟都先同步 GPU' },
      { en: `the example logs ${N.PROFILE_LOGGER_CALLS} events along the rollout path`, zh: `示例在 rollout 路径上记了 ${N.PROFILE_LOGGER_CALLS} 处事件` },
      { en: 'every line: timestamp, event, duration_sec, workid, step', zh: '每行含 timestamp、event、duration_sec、workid、step' },
      { en: 'Next: add up one step — which events cost the most?', zh: '下一步：把一步加起来，哪些事件最花时间？' },
    ],
    mobile: {
      title: 'Time every event', titleZh: '给每个事件计时',
      subtitle: 'one JSON line per event', subtitleZh: '每个事件一行 JSON',
      foot: 'Sync the GPU before reading the clock.', footZh: '读时钟前先同步 GPU。',
      legend: 'Orange = clock · blue = event · red = current', legendZh: '橙 = 时钟 · 蓝 = 事件 · 红 = 当前',
      formulas: [
        { en: 'duration = end − start, both after a sync', zh: '时长 = 终点 − 起点，都先同步' },
        { en: `the example logs ${N.PROFILE_LOGGER_CALLS} events`, zh: `示例记了 ${N.PROFILE_LOGGER_CALLS} 处事件` },
        { en: 'one file per worker per step', zh: '每个 worker 每步一个文件' },
        { en: 'Next: which events cost the most?', zh: '下一步：哪些事件最花时间？' },
      ],
    },
  }, {
    caption: 'Generation takes 74% of the time. Preprocessing takes 19%, and it barely changes with response length.',
    captionZh: '生成占 74% 的时间。预处理占 19%，而且几乎不随响应长度变化。',
    title: 'Three events hold 99% of the time', titleZh: '三个事件占了 99% 的时间',
    subtitle: 'average share of the run’s total time, per event', subtitleZh: '各事件占这次运行总时间的平均比例',
    foot: `The other eight events together hold about ${N.PROFILE_EVENT_OTHERS_SHARE}%.`, footZh: `其余八个事件合计约 ${N.PROFILE_EVENT_OTHERS_SHARE}%。`,
    legend: 'Blue = per-event share · orange = the wait · red = current', legendZh: '蓝 = 各事件占比 · 橙 = 等待 · 红 = 当前',
    nodes: [
      { title: 'ASYNC GENERATE', titleZh: '异步生成', result: `${N.PROFILE_EVENT_GENERATE_SHARE}%`, resultZh: `${N.PROFILE_EVENT_GENERATE_SHARE}%`, body: 'the model writing tokens', bodyZh: '模型在写 token', tone: 'blue' },
      { title: 'PREPROCESSING', titleZh: '预处理', result: `${N.PROFILE_EVENT_PREPROCESS_SHARE}%`, resultZh: `${N.PROFILE_EVENT_PREPROCESS_SHARE}%`, body: 'readying requests; near-constant', bodyZh: '生成前准备请求；接近常数', tone: 'blue' },
      { title: 'BARRIER WAIT', titleZh: 'BARRIER 等待', result: `${N.PROFILE_EVENT_BARRIER_SHARE}%`, resultZh: `${N.PROFILE_EVENT_BARRIER_SHARE}%`, body: 'waiting for the slowest worker', bodyZh: '等最慢的 worker', tone: 'orange' },
    ],
    formulas: [
      { en: `${N.PROFILE_EVENT_GENERATE_SHARE} + ${N.PROFILE_EVENT_PREPROCESS_SHARE} + ${N.PROFILE_EVENT_BARRIER_SHARE} ≈ 99% of total time`, zh: `${N.PROFILE_EVENT_GENERATE_SHARE} + ${N.PROFILE_EVENT_PREPROCESS_SHARE} + ${N.PROFILE_EVENT_BARRIER_SHARE} ≈ 总时间的 99%` },
      { en: 'preprocessing is near-constant per step, whatever the response length', zh: '预处理每步接近常数，与响应长度关系不大' },
      { en: 'it can be computed when the dataset is built', zh: '它可以在构造数据集时就先算好' },
      { en: 'Next: averages hide a single slow step — open one', zh: '下一步：平均数会盖住单个慢 step，打开一个看看' },
    ],
    mobile: {
      title: 'Three events hold 99%', titleZh: '三个事件占 99%',
      subtitle: 'share of total time, per event', subtitleZh: '各事件占总时间的比例',
      foot: 'Eight other events share about 1%.', footZh: '其余八个事件合计约 1%。',
      legend: 'Blue = share · orange = wait · red = current', legendZh: '蓝 = 占比 · 橙 = 等待 · 红 = 当前',
      formulas: [
        { en: '74.05 + 18.57 + 6.39 ≈ 99% of total time', zh: '74.05 + 18.57 + 6.39 ≈ 总时间的 99%' },
        { en: 'preprocessing is near-constant per step', zh: '预处理每步接近常数' },
        { en: 'it can be precomputed with the dataset', zh: '它可以在构造数据集时算好' },
        { en: 'Next: open one slow step', zh: '下一步：打开一个慢 step' },
      ],
    },
  }, {
    caption: 'Worker 0 finishes 400 requests, then goes silent for 150 seconds. Seven workers wait at the barrier.',
    captionZh: '0 号 worker 先完成约 400 条请求，然后 150 秒没有动静。其余 7 个 worker 在 barrier 等它。',
    title: 'One slow step holds seven workers waiting', titleZh: '一个慢 step 让七个 worker 空等',
    subtitle: `step ${N.PROFILE_PEAK_STEP} · ${N.PROFILE_PEAK_TRAIN_BATCH} × ${N.PROFILE_PEAK_SAMPLES_PER_PROMPT} ÷ ${N.PROFILE_PEAK_WORKERS} = ${N.PROFILE_PEAK_REQS_PER_WORKER} requests per worker`, subtitleZh: `第 ${N.PROFILE_PEAK_STEP} 步 · ${N.PROFILE_PEAK_TRAIN_BATCH} × ${N.PROFILE_PEAK_SAMPLES_PER_PROMPT} ÷ ${N.PROFILE_PEAK_WORKERS} = 每个 worker ${N.PROFILE_PEAK_REQS_PER_WORKER} 条`,
    foot: `Approximate counts from the article; the peak did not return in ${N.PROFILE_PEAK_REPEATS} repeats.`, footZh: `数量是原文约数；之后 ${N.PROFILE_PEAK_REPEATS} 次重复实验没再出现。`,
    legend: 'Blue = finished work · orange = silence or waiting · red = current', legendZh: '蓝 = 已完成 · 橙 = 静默或等待 · 红 = 当前',
    nodes: [
      { title: 'WORKER 0', titleZh: '0 号 worker', result: `~${N.PROFILE_PEAK_EARLY_REQS_APPROX} in ${N.PROFILE_PEAK_EARLY_S} s → silent`, resultZh: `${N.PROFILE_PEAK_EARLY_S} 秒约 ${N.PROFILE_PEAK_EARLY_REQS_APPROX} 条 → 静默`, body: `a ${N.PROFILE_PEAK_GAP_S} s gap with no completions`, bodyZh: `${N.PROFILE_PEAK_GAP_S} 秒没有一条完成`, tone: 'orange' },
      { title: '7 OTHER WORKERS', titleZh: '其余 7 个 worker', result: 'done, then waiting', resultZh: '做完了，只能等', body: 'the barrier holds them all', bodyZh: 'barrier 拦住所有人', tone: 'plain' },
      { title: 'TWO OUTLIER REQS', titleZh: '两条异常请求', result: `${N.PROFILE_PEAK_TURN_TWO_S} s vs ${N.PROFILE_PEAK_TURN_ONE_S} s`, resultZh: `${N.PROFILE_PEAK_TURN_TWO_S} 秒 vs ${N.PROFILE_PEAK_TURN_ONE_S} 秒`, body: 'one slow turn 2 · one slow reward', bodyZh: '一条第 2 轮慢 · 一条 reward 慢', tone: 'orange' },
    ],
    formulas: [
      { en: `${N.PROFILE_PEAK_TRAIN_BATCH} prompts × ${N.PROFILE_PEAK_SAMPLES_PER_PROMPT} samples ÷ ${N.PROFILE_PEAK_WORKERS} workers = ${N.PROFILE_PEAK_REQS_PER_WORKER} requests each`, zh: `${N.PROFILE_PEAK_TRAIN_BATCH} × ${N.PROFILE_PEAK_SAMPLES_PER_PROMPT} ÷ ${N.PROFILE_PEAK_WORKERS} = 每个 worker ${N.PROFILE_PEAK_REQS_PER_WORKER} 条` },
      { en: `one request: turn 1 generates ${N.PROFILE_PEAK_TURN_ONE_S} s, turn 2 generates ${N.PROFILE_PEAK_TURN_TWO_S} s`, zh: `一条请求：第 1 轮生成 ${N.PROFILE_PEAK_TURN_ONE_S} 秒，第 2 轮 ${N.PROFILE_PEAK_TURN_TWO_S} 秒` },
      { en: 'the reward check is a CPU string compare, yet one call was slow', zh: 'reward 只是 CPU 字符串比较，却有一次很慢' },
      { en: `step ${N.PROFILE_PEAK_STEP} used cap ${N.PROFILE_CAP_TUNED}; the source does not report turn 2's response length`, zh: `第 ${N.PROFILE_PEAK_STEP} 步使用上限 ${N.PROFILE_CAP_TUNED}；原文未报告第 2 轮的响应长度` },
      { en: 'Next: a separate cap experiment; it does not prove the slow CPU reward was fixed', zh: '下一步：独立上限实验；它不能证明慢 CPU reward 已修好' },
    ],
    mobile: {
      title: 'One slow step, seven waiting', titleZh: '一个慢 step，七个空等',
      subtitle: `step ${N.PROFILE_PEAK_STEP} · ${N.PROFILE_PEAK_REQS_PER_WORKER} requests per worker`, subtitleZh: `第 ${N.PROFILE_PEAK_STEP} 步 · 每个 worker ${N.PROFILE_PEAK_REQS_PER_WORKER} 条`,
      foot: `Approximate counts; absent in ${N.PROFILE_PEAK_REPEATS} repeats.`, footZh: `约数；${N.PROFILE_PEAK_REPEATS} 次重复没再出现。`,
      legend: 'Blue = done · orange = waiting · red = current', legendZh: '蓝 = 已完成 · 橙 = 等待 · 红 = 当前',
      formulas: [
        { en: `${N.PROFILE_PEAK_TRAIN_BATCH} × ${N.PROFILE_PEAK_SAMPLES_PER_PROMPT} ÷ ${N.PROFILE_PEAK_WORKERS} = ${N.PROFILE_PEAK_REQS_PER_WORKER} each`, zh: `${N.PROFILE_PEAK_TRAIN_BATCH} × ${N.PROFILE_PEAK_SAMPLES_PER_PROMPT} ÷ ${N.PROFILE_PEAK_WORKERS} = 每个 worker ${N.PROFILE_PEAK_REQS_PER_WORKER} 条` },
        { en: `turn 1 = ${N.PROFILE_PEAK_TURN_ONE_S} s · turn 2 = ${N.PROFILE_PEAK_TURN_TWO_S} s`, zh: `第 1 轮 ${N.PROFILE_PEAK_TURN_ONE_S} 秒 · 第 2 轮 ${N.PROFILE_PEAK_TURN_TWO_S} 秒` },
        { en: 'one reward call was slow on CPU', zh: '一次 reward 计算在 CPU 上很慢' },
        { en: `cap ${N.PROFILE_CAP_TUNED} here · turn-2 length unreported`, zh: `第 ${N.PROFILE_PEAK_STEP} 步上限 ${N.PROFILE_CAP_TUNED}；第 2 轮长度未报告` },
        { en: 'Next: separate cap test · no CPU-reward fix shown', zh: '下一步：独立上限实验；没说 CPU reward 修好' },
      ],
    },
  }, {
    caption: 'A separate experiment drops the response cap from 1,000 to 600. Final reward stays just as good, and steps stay faster.',
    captionZh: '另一个实验把长度上限从 1,000 降到 600。最终 reward 一样好，每步也更短。',
    title: 'Cut the cap, keep the reward', titleZh: '砍长度上限，保住 reward',
    subtitle: 'separate from step 67 · one variable changes: the max response length', subtitleZh: '独立于第 67 步 · 只改一个变量：响应长度上限',
    foot: 'Separate cap experiment; curves are summarized, time labels have no scale.', footZh: '独立上限实验；曲线是概括，时间标签不表示比例。',
    legend: 'Blue = reward · orange = time per step', legendZh: '蓝 = reward · 橙 = 每步时间',
    compare: true,
    nodes: [
      { title: `CAP ${N.PROFILE_CAP_ORIGINAL}`, titleZh: `上限 ${N.PROFILE_CAP_ORIGINAL}`, result: `mean ≈ ${N.PROFILE_MEAN_RESPONSE_TOKENS} while reward rises`, resultZh: `reward 上升期平均约 ${N.PROFILE_MEAN_RESPONSE_TOKENS}`, body: 'max hits 1,000 · slower steps', bodyZh: '最大顶到 1,000 · 每步更慢', tone: 'plain' },
      { title: `CAP ${N.PROFILE_CAP_TUNED}`, titleZh: `上限 ${N.PROFILE_CAP_TUNED}`, result: 'similar final reward', resultZh: '最终 reward 相近', body: 'max hits 600 · faster steps', bodyZh: '最大顶到 600 · 每步更短', tone: 'blue' },
    ],
    formulas: [
      { en: `cap ${N.PROFILE_CAP_ORIGINAL}: mean ≈ ${N.PROFILE_MEAN_RESPONSE_TOKENS} while reward rises; each run's max hits its cap`, zh: `上限 ${N.PROFILE_CAP_ORIGINAL}：reward 上升期平均约 ${N.PROFILE_MEAN_RESPONSE_TOKENS}；两次运行的最大值都顶到各自上限` },
      { en: `cap ${N.PROFILE_CAP_ORIGINAL} → ${N.PROFILE_CAP_TUNED}: similar final reward, faster steps in this separate experiment`, zh: `上限 ${N.PROFILE_CAP_ORIGINAL} → ${N.PROFILE_CAP_TUNED}：独立实验中最终 reward 相近，每步更快` },
      { en: 'this cap result does not show a step-67 cap hit or a CPU-reward fix', zh: '这组结果没证明第 67 步顶到上限，也没证明 CPU reward 修好' },
      { en: 'Next: the timeline names the slow event; kernel proof needs a trace', zh: '下一步：时间线指出慢的事件；要看 kernel 得抓 trace' },
    ],
    mobile: {
      title: 'Cut the cap, keep the reward', titleZh: '砍上限，保住 reward',
      subtitle: 'separate from step 67 · one variable: length cap', subtitleZh: '独立于第 67 步 · 只改长度上限',
      foot: 'Reported curves; time labels have no scale.', footZh: '报告曲线概括；时间标签不表示比例。',
      legend: 'Blue = reward · orange = step time', legendZh: '蓝 = reward · 橙 = 每步时间',
      formulas: [
        { en: `cap ${N.PROFILE_CAP_ORIGINAL}: mean ≈ ${N.PROFILE_MEAN_RESPONSE_TOKENS}; both max at cap`, zh: `上限 ${N.PROFILE_CAP_ORIGINAL}：平均约 ${N.PROFILE_MEAN_RESPONSE_TOKENS}；最大值都顶到上限` },
        { en: `cap ${N.PROFILE_CAP_ORIGINAL} → ${N.PROFILE_CAP_TUNED}: similar reward, faster`, zh: `上限 ${N.PROFILE_CAP_ORIGINAL} → ${N.PROFILE_CAP_TUNED}：reward 相近，更快` },
        { en: 'not shown: step-67 cap hit or CPU-reward fix', zh: '没证明第 67 步顶到上限或 CPU reward 修好' },
        { en: 'Next: kernel proof needs a trace', zh: '下一步：看 kernel 要抓 trace' },
      ],
    },
  }, {
    caption: 'Two HTTP calls capture a trace while the server keeps running. What would another person need to rerun it?',
    captionZh: '服务不重启，两次 HTTP 调用就抓到一段 trace。别人要重跑，需要哪些证据？',
    title: 'Capture a trace without a restart', titleZh: '不重启服务抓一段 trace',
    subtitle: 'torch profiler over HTTP · nsys start/stop works alike', subtitleZh: 'HTTP 控制 torch profiler · nsys start/stop 同理',
    foot: 'Trace files get large; capture only the window you need.', footZh: 'trace 文件很大，只抓需要的那一段。',
    legend: 'Orange = your two calls · blue = the server · red = current', legendZh: '橙 = 你的两次调用 · 蓝 = 服务 · 红 = 当前',
    flow: true,
    nodes: [
      { title: 'START', titleZh: '开始', result: 'POST /start_profile', resultZh: 'POST /start_profile', body: 'pick CPU, GPU, MEM', bodyZh: '可选 CPU、GPU、MEM', tone: 'orange' },
      { title: 'SERVER KEEPS SERVING', titleZh: '服务继续跑', result: 'N steps or until stopped', resultZh: '抓 N 步或手动停', body: 'num_steps stops by itself', bodyZh: '设了 num_steps 会自动停', tone: 'blue' },
      { title: 'STOP → TRACE FILE', titleZh: '停止得 trace', result: 'POST /end_profile', resultZh: 'POST /end_profile', body: 'one file per rank, mergeable', bodyZh: '每个 rank 一个文件，可合并', tone: 'blue' },
    ],
    formulas: [
      { en: 'no restart, no preset window: start and stop when you choose', zh: '不用重启、不用预设窗口：想抓就抓，想停就停' },
      { en: 'nsys: launch with --start-later, then nsys start / nsys stop', zh: 'nsys：启动加 --start-later，再 nsys start / nsys stop' },
      { en: 'pin a row in the viewer to compare ranks side by side', zh: '在查看器里 pin 住一行，方便对照各个 rank' },
      { en: 'the timeline shows where the wait is — not which memory never freed', zh: '时间线指出等待在哪，但看不出哪块显存没释放' },
      { en: 'Next: what does an exact rerun need?', zh: '下一步：精确重跑需要哪些证据？' },
    ],
    mobile: {
      title: 'Trace without a restart', titleZh: '不重启抓 trace',
      subtitle: 'HTTP start/stop the profiler', subtitleZh: 'HTTP 启停 profiler',
      foot: 'Capture only the window you need.', footZh: '只抓需要的那一段。',
      legend: 'Orange = your calls · blue = server · red = current', legendZh: '橙 = 调用 · 蓝 = 服务 · 红 = 当前',
      formulas: [
        { en: 'start and stop when you choose', zh: '想抓就抓，想停就停' },
        { en: 'nsys: --start-later, then start / stop', zh: 'nsys：--start-later，再 start / stop' },
        { en: 'pin a row to compare ranks', zh: 'pin 住一行对照各 rank' },
        { en: 'no timeline shows unfreed memory', zh: '时间线看不出没释放的显存' },
        { en: 'Next: what does an exact rerun need?', zh: '下一步：精确重跑需要什么？' },
      ],
    },
  }, {
    caption: 'Keep the setup, workload and every run in one record. This chapter leaves the command and times for each run blank.',
    captionZh: '把配置、负载和每次结果记在一起。本章没记完整命令和逐次时间。',
    title: 'Write down what a rerun needs', titleZh: '记下重跑需要的信息',
    subtitle: 'a benchmark record = the evidence needed to repeat one comparison', subtitleZh: 'benchmark 记录 = 重跑同一次对照需要的证据',
    foot: 'Blank = not recorded in this chapter, not zero.', footZh: '空白 = 本章没记录，不是 0。',
    legend: 'Blue = reported facts · orange = missing evidence · red = current', legendZh: '蓝 = 已报告的事实 · 橙 = 还缺的证据 · 红 = 当前',
    flow: true,
    phases: 4,
    nodes: [
      { title: 'QUESTION', titleZh: '要回答什么', result: 'training ≠ serving', resultZh: '训练 ≠ 服务', body: 'reward + step time here', bodyZh: '这里看 reward 和每步时间', tone: 'blue' },
      { title: 'EVIDENCE RECORD', titleZh: '证据记录', result: 'facts in, gaps blank', resultZh: '事实填入，空缺留白', body: 'blank = not recorded', bodyZh: '空白 = 没记录', tone: 'plain' },
      { title: 'EXACT RERUN?', titleZh: '能精确重跑吗', result: 'not yet', resultZh: '还不能', body: 'fill the blanks first', bodyZh: '先补齐空白', tone: 'orange' },
    ],
    formulas: [
      { en: `reported: GSM8K · ${N.PROFILE_PEAK_TRAIN_BATCH} prompts × ${N.PROFILE_PEAK_SAMPLES_PER_PROMPT} samples · ${N.PROFILE_PEAK_WORKERS} workers`, zh: `已报告：GSM8K · ${N.PROFILE_PEAK_TRAIN_BATCH} 个 prompt × ${N.PROFILE_PEAK_SAMPLES_PER_PROMPT} 份采样 · ${N.PROFILE_PEAK_WORKERS} 个 worker` },
      { en: `reported: cap ${N.PROFILE_CAP_ORIGINAL} → ${N.PROFILE_CAP_TUNED} · same reward · faster steps`, zh: `已报告：上限 ${N.PROFILE_CAP_ORIGINAL} → ${N.PROFILE_CAP_TUNED} · reward 相同 · 每步更快` },
      { en: 'missing: run commit (exact code version) · full command · seed (fixed random choices) · time per run', zh: '没记：run commit（代码版本）· 完整命令 · seed（固定随机选择）· 逐次时间' },
      { en: 'serving runs also record TTFT / TPOT / ITL / E2E and Throughput / Goodput', zh: '服务运行还要记 TTFT / TPOT / ITL / E2E 和 Throughput / Goodput' },
      { en: 'Next: how can two traces form a fair comparison?', zh: '下一步：两段 trace 怎样做公平对照？' },
    ],
    mobile: {
      title: 'Record what a rerun needs', titleZh: '记下重跑需要的信息',
      subtitle: 'evidence for the same comparison', subtitleZh: '重跑同一对照需要的证据',
      foot: 'Blank = not recorded, not zero.', footZh: '空白 = 没记录，不是 0。',
      legend: 'Blue = reported · orange = missing · red = current', legendZh: '蓝 = 已报告 · 橙 = 还缺 · 红 = 当前',
      formulas: [
        { en: `${N.PROFILE_PEAK_WORKERS} workers · ${N.PROFILE_PEAK_TRAIN_BATCH} × ${N.PROFILE_PEAK_SAMPLES_PER_PROMPT} · cap ${N.PROFILE_CAP_ORIGINAL}→${N.PROFILE_CAP_TUNED}`, zh: `${N.PROFILE_PEAK_WORKERS} 个 worker · ${N.PROFILE_PEAK_TRAIN_BATCH} × ${N.PROFILE_PEAK_SAMPLES_PER_PROMPT} · 上限 ${N.PROFILE_CAP_ORIGINAL}→${N.PROFILE_CAP_TUNED}` },
        { en: 'same reward · faster steps', zh: 'reward 相同 · 每步更快' },
        { en: 'missing: commit · command · seed · each run', zh: '没记：commit · 命令 · seed · 逐次结果' },
        { en: 'commit = code version · seed = fixed choices', zh: 'commit = 代码版本 · seed = 固定随机选择' },
        { en: 'serving: TTFT / TPOT / ITL / E2E', zh: '服务：TTFT / TPOT / ITL / E2E' },
        { en: '+ Throughput / Goodput', zh: '+ Throughput / Goodput' },
        { en: 'Next: what makes two traces comparable?', zh: '下一步：两段 trace 怎样比较？' },
      ],
    },
  }, {
    caption: 'Match the request, worker, step and turn before comparing traces. Recheck speed with profiling off.',
    captionZh: '对齐请求、worker、step 和 turn，再比 trace。关闭 profiler 再测速度。',
    title: 'Compare the same trace window', titleZh: '比较同一段 trace 窗口',
    subtitle: "window = one request's selected event on one worker, in one step and turn", subtitleZh: '窗口 = 一个请求在一个 worker、一个 step、一个 turn 里选的事件',
    foot: 'Constructed comparison plan; the report supplies no before/after trace files.', footZh: '这是构造的对照计划；原文没有提供前后 trace 文件。',
    legend: 'Blue = matching window fields · orange = final checks · red = current', legendZh: '蓝 = 相同的窗口字段 · 橙 = 最后检查 · 红 = 当前',
    flow: true,
    phases: 5,
    nodes: [
      { title: 'RUN 1 · WINDOW', titleZh: '第 1 次运行 · 窗口', result: 'request A · worker 0', resultZh: '请求 A · worker 0', body: `step ${N.PROFILE_PEAK_STEP} · turn 2`, bodyZh: `第 ${N.PROFILE_PEAK_STEP} 步 · 第 2 轮`, tone: 'blue' },
      { title: 'RUN 2 · WINDOW', titleZh: '第 2 次运行 · 窗口', result: 'request A · worker 0', resultZh: '请求 A · worker 0', body: `step ${N.PROFILE_PEAK_STEP} · turn 2`, bodyZh: `第 ${N.PROFILE_PEAK_STEP} 步 · 第 2 轮`, tone: 'blue' },
      { title: 'COMPARE', titleZh: '对照', result: `config: cap ${N.PROFILE_CAP_ORIGINAL} → ${N.PROFILE_CAP_TUNED}`, resultZh: `config: cap ${N.PROFILE_CAP_ORIGINAL} → ${N.PROFILE_CAP_TUNED}`, body: 'the only planned change', bodyZh: '唯一计划改动', tone: 'plain' },
    ],
    formulas: [
      { en: `same request A · worker 0 · step ${N.PROFILE_PEAK_STEP} · turn 2 · async_generate`, zh: `同一请求 A · worker 0 · 第 ${N.PROFILE_PEAK_STEP} 步 · 第 2 轮 · async_generate` },
      { en: 'code location: sglang_rollout.py (the event logger from Step 2)', zh: '代码位置：sglang_rollout.py（第 2 步的事件计时器）' },
      { en: 'inside trace ≠ whole run: profiler OFF, then compare reward + time for each run', zh: 'trace 内部 ≠ 整次运行：关闭 profiler，再比较 reward 和逐次时间' },
      { en: 'missing: actual trace files and per-run results — no speed claim', zh: '没有真实 trace 文件和逐次结果，就不能声称提速' },
      { en: 'Next: a real PR compares a local segment with the whole service', zh: '下一步：看一个真实 PR 怎样对照局部和整个服务' },
    ],
    mobile: {
      title: 'Compare the same window', titleZh: '比较同一窗口',
      subtitle: 'window = one event on one worker, step and turn', subtitleZh: '窗口 = 一个 worker、step、turn 里的事件',
      foot: 'Constructed plan; no trace files supplied.', footZh: '构造计划；没有提供 trace 文件。',
      legend: 'Blue = same · orange = checks · red = current', legendZh: '蓝 = 相同 · 橙 = 最后检查 · 红 = 当前',
      formulas: [
        { en: `request A · worker 0 · step ${N.PROFILE_PEAK_STEP} · turn 2`, zh: `请求 A · worker 0 · 第 ${N.PROFILE_PEAK_STEP} 步 · 第 2 轮` },
        { en: 'event: async_generate', zh: '事件：async_generate' },
        { en: 'code: sglang_rollout.py', zh: '代码：sglang_rollout.py' },
        { en: 'profiler OFF → reward + time per run', zh: '关闭 profiler → reward + 逐次时间' },
        { en: 'no trace files or run results = no speed claim', zh: '没有文件和逐次结果，不能声称提速' },
        { en: 'Next: one PR, local and whole-service results', zh: '下一步：一个 PR 的局部与整体结果' },
      ],
    },
  }, {
    caption: "In the author's selected trace, one removed fill cuts 16.7%. At concurrency 16 and 32, throughput gains stay near 1%.",
    captionZh: '这段 trace 少一个 fill，局部降 16.7%。并发 16 和 32 吞吐增约 1%。',
    title: 'Measure one segment and the whole service', titleZh: '局部与整个服务',
    subtitle: "real PR #13587 · new experiment ≠ Step 8's request-A plan · schematic cards · shared μs scale", subtitleZh: '真实 PR #13587 · 新实验 ≠ 第 8 步请求 A 构造计划 · 操作卡示意 · 时长条共用一把 μs 尺',
    foot: 'Successful/total and null/∞ handling not reported; no local rerun.', footZh: '成功数／总数和 null／∞ 处理未报告；本章未重跑。',
    legend: 'Orange = separate fill call · blue = alignment fills the extra slot · red = current', legendZh: '橙 = 独立 fill 调用 · 蓝 = alignment 仍填额外位置 · 红 = 当前',
    phases: 5,
    nodes: [
      { title: 'ONE GPU SEGMENT', titleZh: '一小段 GPU 工作', result: `${N.PROFILE_PR_BEFORE_US.toFixed(3)} → ${N.PROFILE_PR_AFTER_US.toFixed(3)} μs`, resultZh: `${N.PROFILE_PR_BEFORE_US.toFixed(3)} → ${N.PROFILE_PR_AFTER_US.toFixed(3)} μs`, body: 'one less fill call · padding still happens', bodyZh: '少一次独立 fill · padding 仍会做', tone: 'plain' },
      { title: 'WHOLE SERVICE', titleZh: '整个服务', result: 'output throughput', resultZh: '输出吞吐', body: 'c = requests served together', bodyZh: 'c = 同时服务的请求数', tone: 'plain' },
    ],
    formulas: [
      { en: `${N.PROFILE_PR_BEFORE_US.toFixed(3)} − ${N.PROFILE_PR_AFTER_US.toFixed(3)} = ${N.PROFILE_PR_SAVED_US.toFixed(3)} μs; ${N.PROFILE_PR_SAVED_US.toFixed(3)} ÷ ${N.PROFILE_PR_BEFORE_US.toFixed(3)} = ${N.PROFILE_PR_LOCAL_PERCENT.toFixed(1)}%`, zh: `${N.PROFILE_PR_BEFORE_US.toFixed(3)} − ${N.PROFILE_PR_AFTER_US.toFixed(3)} = ${N.PROFILE_PR_SAVED_US.toFixed(3)} μs；${N.PROFILE_PR_SAVED_US.toFixed(3)} ÷ ${N.PROFILE_PR_BEFORE_US.toFixed(3)} = ${N.PROFILE_PR_LOCAL_PERCENT.toFixed(1)}%` },
      { en: 'selected path: buffer >4,096 elements; smaller buffers already padded inside alignment', zh: '本例路径：元素数 >4,096；更小的 buffer 早已在 alignment 内补格' },
      { en: 'fill_ = separate GPU call · alignment = arrange slots and write the invalid ID', zh: 'fill_ = 独立 GPU 调用 · alignment = 排列位置并写入无效 ID' },
      { en: 'reported setup: DeepSeek-R1 · TP8 · random in/out 1,000 · 5 warm-up', zh: '报告配置：DeepSeek-R1 · TP8 · 随机输入／输出 1,000 · 5 次 warm-up' },
      { en: `c16: ${N.PROFILE_PR_BENCHMARK[2].pr.toFixed(3)} ÷ ${N.PROFILE_PR_BENCHMARK[2].main.toFixed(3)} − 1 = ${signed(N.PROFILE_PR_BENCHMARK[2].changePercent)}`, zh: `c16：${N.PROFILE_PR_BENCHMARK[2].pr.toFixed(3)} ÷ ${N.PROFILE_PR_BENCHMARK[2].main.toFixed(3)} − 1 = ${signed(N.PROFILE_PR_BENCHMARK[2].changePercent)}` },
      { en: `c32: ${N.PROFILE_PR_BENCHMARK[3].pr.toFixed(3)} ÷ ${N.PROFILE_PR_BENCHMARK[3].main.toFixed(3)} − 1 = ${signed(N.PROFILE_PR_BENCHMARK[3].changePercent)}`, zh: `c32：${N.PROFILE_PR_BENCHMARK[3].pr.toFixed(3)} ÷ ${N.PROFILE_PR_BENCHMARK[3].main.toFixed(3)} − 1 = ${signed(N.PROFILE_PR_BENCHMARK[3].changePercent)}` },
      { en: `prompts 5/20/80/160 · c1: ${signed(N.PROFILE_PR_BENCHMARK[0].changePercent)} · c4: ${signed(N.PROFILE_PR_BENCHMARK[1].changePercent)} · no repeated-run spread`, zh: `prompt 5/20/80/160 · c1：${signed(N.PROFILE_PR_BENCHMARK[0].changePercent)} · c4：${signed(N.PROFILE_PR_BENCHMARK[1].changePercent)} · 没有逐次波动` },
      { en: 'Recap: find the slow tail, match the window, check required work, then compare local and end-to-end', zh: '回顾：找长尾，对齐窗口，确认必要工作仍做，再比较局部与端到端' },
      { en: 'Next chapter: requests finish, so why does reserved memory keep growing?', zh: '下一章：请求都结束了，reserved 为什么还一直涨？' },
    ],
    mobile: {
      title: 'PR #13587 ≠ Step 8 plan · local→whole', titleZh: '真实 PR #13587 ≠ 第 8 步计划 · 局部→整体',
      subtitle: 'TP8 · in/out 1,000 · 5 warm-up · schematic', subtitleZh: 'TP8 · 输入／输出 1,000 · 5 次 warm-up · 示意',
      foot: 'prompts 5/20/80/160 · success/null + spread unreported', footZh: 'prompt 5/20/80/160 · 成功数、null 与波动未报告',
      legend: 'Orange = fill_ · blue = alignment', legendZh: '橙 = fill_ · 蓝 = alignment',
      formulas: [
        { en: `${N.PROFILE_PR_BEFORE_US.toFixed(3)}→${N.PROFILE_PR_AFTER_US.toFixed(3)} μs · ${N.PROFILE_PR_SAVED_US.toFixed(3)}÷${N.PROFILE_PR_BEFORE_US.toFixed(3)}=${N.PROFILE_PR_LOCAL_PERCENT.toFixed(1)}%`, zh: `${N.PROFILE_PR_BEFORE_US.toFixed(3)}→${N.PROFILE_PR_AFTER_US.toFixed(3)} μs · ${N.PROFILE_PR_SAVED_US.toFixed(3)}÷${N.PROFILE_PR_BEFORE_US.toFixed(3)}=${N.PROFILE_PR_LOCAL_PERCENT.toFixed(1)}%` },
        { en: `c16: ${signed(N.PROFILE_PR_BENCHMARK[2].changePercent)} · c32: ${signed(N.PROFILE_PR_BENCHMARK[3].changePercent)}`, zh: `c16：${signed(N.PROFILE_PR_BENCHMARK[2].changePercent)} · c32：${signed(N.PROFILE_PR_BENCHMARK[3].changePercent)}` },
        { en: `c1: ${signed(N.PROFILE_PR_BENCHMARK[0].changePercent)} · c4: ${signed(N.PROFILE_PR_BENCHMARK[1].changePercent)} · spread unreported`, zh: `c1：${signed(N.PROFILE_PR_BENCHMARK[0].changePercent)} · c4：${signed(N.PROFILE_PR_BENCHMARK[1].changePercent)} · 波动未报告` },
        { en: 'Next: why does reserved memory grow?', zh: '下一章：reserved 为什么还涨？' },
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
    const count = (steps[s].phases ?? steps[s].nodes.length) + 1;
    if (reduceMotion) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      timers.length = 0;
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * 1400));
      const ms = count * 1400 + 4500;
      if (s < 6 || s === 8) {
        timers.push(setTimeout(run, ms));
        nextLap(ms);
      }
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const cur = $derived(steps[step]);
  const W = $derived(phone ? 300 : 720);
  const start = 80;
  const phoneStride = $derived(step === 8 ? 150 : step >= 6 ? 166 : step === 4 ? 156 : 136);
  const phoneCardH = $derived(step === 8 ? 140 : step >= 6 ? 150 : step === 4 ? 140 : 120);
  const formulas = $derived(phone && cur.mobile?.formulas ? cur.mobile.formulas : cur.formulas);
  const formulaStart = $derived(step === 8 ? 364 : 315);
  const formulaGap = $derived(step === 8 ? 25 : 29);
  const phoneFormulaStart = $derived(start + cur.nodes.length * phoneStride + 10);
  const legendY = $derived(phone ? phoneFormulaStart + (formulas.length - 1) * 27 + 30 : formulaStart + (cur.formulas.length - 1) * formulaGap + 45);
  const H = $derived(phone && (step === 3 || step === 4) ? 300 : phone && step === 8 ? 358 : phone ? legendY + 55 : Math.max(500, legendY + 55));
  const nodeW = (count: number) => count === 2 ? 260 : 200;
  const nodeX = (i: number, count: number) => count === 2 ? 65 + i * 330 : 35 + i * 225;
  const finalPhase = $derived(cur.phases ?? cur.nodes.length);
  const shown = (i: number) => step === 4 ? i === 0 || phase >= 1 : step === 8 ? i === 0 || (i === 1 && phase >= 2) : cur.compare || (step === 6 ? i === 0 || (i === 1 && phase >= 1) || (i === 2 && phase >= 4) : step === 7 ? i <= Math.min(phase, 2) : i <= phase);
  const currentNode = (i: number) => step === 4 ? (phase === 0 ? i === 0 : i === 1) : step === 8 ? i === (phase < 2 ? 0 : 1) : step === 6 ? (phase === 0 ? i === 0 : phase < 4 ? i === 1 : i === 2) : step === 7 ? i === Math.min(phase, 2) : phase === i;
  const resultFor = (node: Node, i: number) => {
    if (step === 4 && i === 1) {
      if (phase === 0) return t('not run yet', '还没运行');
      if (phase === 1) return t('one change: length cap', '只改长度上限');
    }
    if (step === 8 && i === 0 && phase === 0) return t(`before: ${N.PROFILE_PR_BEFORE_US.toFixed(3)} μs`, `修改前：${N.PROFILE_PR_BEFORE_US.toFixed(3)} μs`);
    if (step === 8 && i === 1) {
      if (phase < 2) return t('not compared yet', '还没对照');
      return t(`c16 ${signed(N.PROFILE_PR_BENCHMARK[2].changePercent)} · c32 ${signed(N.PROFILE_PR_BENCHMARK[3].changePercent)}`, `c16 ${signed(N.PROFILE_PR_BENCHMARK[2].changePercent)} · c32 ${signed(N.PROFILE_PR_BENCHMARK[3].changePercent)}`);
    }
    return t(node.result, node.resultZh);
  };
  const bodyFor = (node: Node, i: number) => {
    if (step === 4 && i === 1) {
      if (phase === 0) return t('the cap change comes next', '下一步才改上限');
      if (phase === 1) return t('then compare reward and step time', '再看 reward 和每步时间');
    }
    if (step === 8 && i === 1 && phase < 2) return t('benchmark rows come next', '接下来才看 benchmark 行');
    if (step === 8) {
      if (i === 0 && !phone) return t('example: [0,1,2] + invalid 3 → [0,1,2,3]', '例子：[0,1,2] + 无效 3 → [0,1,2,3]');
      return '';
    }
    return t(node.body, node.bodyZh);
  };
  const aria = $derived([
    $lang === 'zh' ? cur.captionZh : cur.caption,
    phone ? t(cur.mobile?.subtitle ?? cur.subtitle, cur.mobile?.subtitleZh ?? cur.subtitleZh) : t(cur.subtitle, cur.subtitleZh),
    ...cur.nodes.map((node) => `${t(node.title, node.titleZh)}: ${t(node.result, node.resultZh)}. ${t(node.body, node.bodyZh)}`),
    ...formulas.map((line) => t(line.en, line.zh)),
    phone ? t(cur.mobile?.foot ?? cur.foot, cur.mobile?.footZh ?? cur.footZh) : t(cur.foot, cur.footZh),
  ].join(' '));
</script>

{#snippet hbar(x: number, y: number, w: number, frac: number, tone: Tone, dashed = false)}
  <rect {x} {y} width={Math.max(3, w * frac)} height="10" rx="3" fill={fill(tone)} stroke={stroke(tone)} stroke-dasharray={dashed ? '4 3' : '0'} />
{/snippet}

{#snippet track(x: number, y: number, w: number)}
  <rect {x} {y} width={w} height="10" rx="3" fill="none" stroke="var(--line)" stroke-dasharray="2 3" />
{/snippet}

{#snippet remainingWork(x: number, y: number, w: number)}
  {@const tall = w > 300}
  <g data-remaining-work>
    <rect {x} {y} width="16" height={tall ? 34 : 24} rx="3" fill={fill('orange')} stroke={stroke('orange')} />
    <rect x={x + 16} {y} width={w - 16} height={tall ? 34 : 24} rx="3" fill={fill('plain')} stroke={stroke('plain')} />
    <text x={x + 16 + (w - 16) / 2} y={y + (tall ? 14 : 11)} text-anchor="middle" class="barlabel">{t('attention · expert computation', 'attention · 专家计算')}</text>
    <text x={x + 16 + (w - 16) / 2} y={y + (tall ? 30 : 22)} text-anchor="middle" class="barlabel">{t('communication', '通信')}</text>
  </g>
{/snippet}

{#snippet pill(x: number, y: number, w: number, label: string, tone: Tone)}
  <g in:fly={{ y: -6, duration: 350 }} out:fade={{ duration: 120 }}>
    <rect {x} {y} width={w} height="24" rx="7" fill={fill(tone)} stroke={stroke(tone)} stroke-width="2" />
    <text x={x + w / 2} y={y + 16} text-anchor="middle" class="tiny strong">{label}</text>
  </g>
{/snippet}

{#snippet mechanism(i: number, x: number, y: number, w: number)}
  <g data-mechanism={step + 1} data-node={i}>
  {#if step === 0}
    {#if i === 0}
      {@render hbar(x + 20, y + 72, w - 40, 1, 'plain')}
      <text x={x + w / 2} y={y + 98} text-anchor="middle" class="tiny">{t('one step = one number', '一步 = 一个数字')}</text>
    {:else if i === 1}
      {@const fracs = [0.32, 0.38, 0.25, 0.4, 0.3, 0.36, 0.22, 0.34]}
      {@const dashedX = x + 14 + (w - 28) * 0.4}
      {#each fracs as frac, j}
        <rect x={x + 14} y={y + 56 + j * 6} width={(w - 28) * frac} height="5" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="0.75" />
      {/each}
      <line x1={dashedX} y1={y + 54} x2={dashedX} y2={y + 108} stroke="var(--fg)" stroke-width="1" stroke-dasharray="3 3" />
      <text x={dashedX + 6} y={y + 84} class="tiny">40%</text>
    {:else}
      {@render hbar(x + 14, y + 64, w - 28, 1, 'orange')}
      {@render hbar(x + 14, y + 84, w - 28, 0.94, 'orange')}
    {/if}
  {:else if step === 1}
    {#if i === 0}
      {@render pill(x + 14, y + 64, (w - 36) / 2, t('sync GPU', '同步 GPU'), 'orange')}
      {@render pill(x + 22 + (w - 36) / 2, y + 64, (w - 36) / 2, t('start', '起点'), 'orange')}
    {:else if i === 1}
      <line x1={x + 20} y1={y + 60} x2={x + 20} y2={y + 88} stroke="var(--fg)" stroke-width="1.5" />
      <line x1={x + w - 24} y1={y + 60} x2={x + w - 24} y2={y + 88} stroke="var(--fg)" stroke-width="1.5" />
      {@render hbar(x + 22, y + 68, w - 48, 1, 'blue')}
      <text x={x + w / 2} y={y + 98} text-anchor="middle" class="tiny">{t('duration', '时长')}</text>
    {:else}
      <text x={x + 12} y={y + 64} class="celltext">{'{"event":"async_generate",'}</text>
      <text x={x + 12} y={y + 80} class="celltext">{'"duration_sec":d,"step":N}'}</text>
      <text x={x + 12} y={y + 96} class="celltext">→ step_N/worker_M.jsonl</text>
    {/if}
  {:else if step === 2}
    {@const share = i === 0 ? N.PROFILE_EVENT_GENERATE_SHARE : i === 1 ? N.PROFILE_EVENT_PREPROCESS_SHARE : N.PROFILE_EVENT_BARRIER_SHARE}
    {@render track(x + 14, y + 70, w - 28)}
    {@render hbar(x + 14, y + 70, w - 28, share / 100, i === 2 ? 'orange' : 'blue')}
    <text x={x + w / 2} y={y + 100} text-anchor="middle" class="tiny">{t('track = 100% of total time', '轨道 = 总时间的 100%')}</text>
  {:else if step === 3}
    {#if i === 0}
      {@const left = x + 14}
      {@const span = w - 28}
      {@const earlyEnd = N.PROFILE_PEAK_EARLY_S / (N.PROFILE_PEAK_EARLY_S + N.PROFILE_PEAK_GAP_S + 25)}
      {@const gapEnd = (N.PROFILE_PEAK_EARLY_S + N.PROFILE_PEAK_GAP_S) / (N.PROFILE_PEAK_EARLY_S + N.PROFILE_PEAK_GAP_S + 25)}
      <rect x={left + span * earlyEnd} y={y + 52} width={span * (gapEnd - earlyEnd)} height="34" rx="3" fill="var(--gen-soft)" stroke="var(--gen)" stroke-dasharray="4 3" />
      {#each Array(5) as _, j}
        <rect x={left + 2 + j * (span * earlyEnd - 8) / 4} y={y + 56} width="3" height="26" rx="1.5" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="0.75" />
      {/each}
      <rect x={left + span * 0.93} y={y + 56} width="5" height="26" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="0.75" />
      <rect x={left + span * 0.97} y={y + 56} width="5" height="26" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="0.75" />
      <text x={left + span * earlyEnd / 2} y={y + 100} text-anchor="middle" class="tiny">{N.PROFILE_PEAK_EARLY_S} s</text>
      <text x={left + span * (earlyEnd + gapEnd) / 2} y={y + 100} text-anchor="middle" class="tiny">{N.PROFILE_PEAK_GAP_S} s</text>
    {:else if i === 1}
      {#each Array(7) as _, j}
        <rect x={x + 14} y={y + 54 + j * 8} width={(w - 28) * 0.45} height="5" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="0.75" />
        <line x1={x + 14 + (w - 28) * 0.45} y1={y + 56.5 + j * 8} x2={x + w - 14} y2={y + 56.5 + j * 8} stroke="var(--gen)" stroke-width="1.5" stroke-dasharray="3 3" />
      {/each}
    {:else}
      {@render track(x + 14, y + 60, w - 28)}
      {@render hbar(x + 14, y + 60, w - 28, N.PROFILE_PEAK_TURN_ONE_S / N.PROFILE_PEAK_TURN_TWO_S, 'blue')}
      {@render hbar(x + 14, y + 86, w - 28, 1, 'orange')}
      <text x={x + 20 + (w - 28) * N.PROFILE_PEAK_TURN_ONE_S / N.PROFILE_PEAK_TURN_TWO_S} y={y + 69} class="tiny">{t(`turn 1 · ${N.PROFILE_PEAK_TURN_ONE_S} s`, `第 1 轮 · ${N.PROFILE_PEAK_TURN_ONE_S} 秒`)}</text>
      <text x={x + w - 16} y={y + 84} text-anchor="end" class="tiny">{t(`turn 2 · ${N.PROFILE_PEAK_TURN_TWO_S} s`, `第 2 轮 · ${N.PROFILE_PEAK_TURN_TWO_S} 秒`)}</text>
    {/if}
  {:else if step === 4}
    {#if i === 0 || phase >= 2}
      <path d={i === 0 ? `M${x + 18} ${y + 82} C${x + w * 0.45} ${y + 64} ${x + w * 0.6} ${y + 60} ${x + w - 18} ${y + 58}` : `M${x + 18} ${y + 82} C${x + w * 0.45} ${y + 70} ${x + w * 0.6} ${y + 56} ${x + w - 18} ${y + 56}`} fill="none" stroke="var(--accent)" stroke-width="2" />
      <text x={x + w - 18} y={y + 78} text-anchor="end" class="small">{t('reward ↑', 'reward ↑')}</text>
      <text x={x + w * 0.42} y={y + 90} text-anchor="middle" class="small">{t('training steps →', '训练步 →')}</text>
      <rect x={x + 18} y={y + 96} width={w - 36} height="24" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={x + w / 2} y={y + 112} text-anchor="middle" class="small strong">{t(i === 0 ? 'time per step · reported slower' : 'time per step · reported faster', i === 0 ? '每步时间 · 报告较慢' : '每步时间 · 报告更快')}</text>
    {/if}
  {:else if step === 5}
    {#if i === 0}
      {@render pill(x + 10, y + 68, w - 20, 'POST /start_profile', 'orange')}
    {:else if i === 1}
      <rect x={x + 20} y={y + 58} width={w - 40} height="30" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
      {#each Array(3) as _, j}
        <circle cx={x + w / 2 - 14 + j * 14} cy={y + 73} r="3.5" fill="var(--accent)" />
      {/each}
      <text x={x + w / 2} y={y + 100} text-anchor="middle" class="tiny">{t('serving + recording', '服务中 + 记录中')}</text>
    {:else}
      {@render pill(x + 10, y + 54, w - 20, 'POST /end_profile', 'orange')}
      <text x={x + w / 2} y={y + 96} text-anchor="middle" class="celltext">merged-N.trace.json.gz</text>
    {/if}
  {:else if step === 6}
    {#if i === 0}
      {@render pill(x + 12, y + 52, w - 24, `cap ${N.PROFILE_CAP_ORIGINAL} → ${N.PROFILE_CAP_TUNED}`, 'blue')}
      <text x={x + w / 2} y={y + 98} text-anchor="middle" class="tiny">GSM8K · reward + step time</text>
    {:else if i === 1}
      {#if phase >= 1}
        <rect x={x + 12} y={y + 62} width={w - 24} height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text data-record="load" x={x + w / 2} y={y + 75} text-anchor="middle" class="recordtext">{N.PROFILE_PEAK_TRAIN_BATCH} × {N.PROFILE_PEAK_SAMPLES_PER_PROMPT} · {N.PROFILE_PEAK_WORKERS} workers</text>
      {/if}
      {#if phase >= 2}
        <rect x={x + 12} y={y + 86} width={w - 24} height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text data-record="result" x={x + w / 2} y={y + 99} text-anchor="middle" class="recordtext">{t('same reward · faster steps', 'reward 相同 · 每步更快')}</text>
      {/if}
      {#if phase >= 3}
        <rect x={x + 12} y={y + 110} width={w - 24} height="18" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text data-record="missing" x={x + w / 2} y={y + 123} text-anchor="middle" class="recordtext">{t('command / each run: ____', '命令 / 逐次：____')}</text>
      {/if}
    {:else}
      <text x={x + 24} y={y + 72} class="tiny">{t('same setup ?', '配置相同？')}</text>
      <text x={x + 24} y={y + 92} class="tiny">{t('same inputs ?', '输入相同？')}</text>
      <text x={x + 24} y={y + 112} class="tiny">{t('every run ?', '每次结果？')}</text>
    {/if}
  {:else if step === 7 && i === 2}
    {#if phase >= 3}
      <rect x={x + 12} y={y + 62} width={w - 24} height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text data-trace="match" x={x + w / 2} y={y + 75} text-anchor="middle" class="recordtext">{t('request, worker, step, turn ✓', '请求、worker、step、turn ✓')}</text>
    {/if}
    {#if phase >= 4}
      <rect x={x + 12} y={y + 86} width={w - 24} height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text data-trace="event" x={x + w / 2} y={y + 99} text-anchor="middle" class="recordtext">{t('event + code ✓', '事件 + 代码 ✓')}</text>
    {/if}
    {#if phase >= 5}
      <rect x={x + 12} y={y + 110} width={w - 24} height="18" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text data-trace="final" x={x + w / 2} y={y + 123} text-anchor="middle" class="recordtext">{t('profiler OFF + reward', '关闭 profiler + reward')}</text>
    {/if}
  {:else if step === 8}
    {#if i === 0}
      <text x={x + 12} y={y + 68} class="tiny strong">{t('BEFORE', '修改前')}</text>
      <rect x={x + 65} y={y + 56} width="48" height="18" rx="4" fill={fill('orange')} stroke={stroke('orange')} />
      <text x={x + 89} y={y + 69} text-anchor="middle" class="celltext">fill_</text>
      <rect x={x + 118} y={y + 56} width="92" height="18" rx="4" fill={fill('blue')} stroke={stroke('blue')} />
      <text x={x + 164} y={y + 69} text-anchor="middle" class="celltext">alignment</text>
      <rect data-before-duration-bar x={x + 12} y={y + 80} width={w - 24} height="10" rx="3" fill={fill('plain')} stroke={stroke('plain')} />
      <text x={x + w - 16} y={y + 88} text-anchor="end" class="tiny">{N.PROFILE_PR_BEFORE_US.toFixed(3)} μs</text>
      <text x={x + 12} y={y + 108} class="tiny strong">{t('AFTER', '修改后')}</text>
      {#if phase >= 1}
        <g data-trace-after>
          <rect x={x + 65} y={y + 96} width="48" height="18" rx="4" fill="none" stroke={stroke('orange')} stroke-dasharray="3 3" />
          <text x={x + 89} y={y + 109} text-anchor="middle" class="celltext">{t('gone', '消失')}</text>
          <rect x={x + 118} y={y + 96} width="108" height="18" rx="4" fill={fill('blue')} stroke={stroke('blue')} />
          <text x={x + 172} y={y + 109} text-anchor="middle" class="celltext">align+pad</text>
          <rect data-after-duration-bar x={x + 12} y={y + (phone ? 116 : 120)} width={(w - 24) * N.PROFILE_PR_AFTER_BAR_FRACTION} height="10" rx="3" fill={fill('plain')} stroke={stroke('plain')} />
          <text data-after-duration x={x + w - 16} y={y + (phone ? 124 : 128)} text-anchor="end" class="tiny">{N.PROFILE_PR_AFTER_US.toFixed(3)} μs</text>
        </g>
      {/if}
    {:else if phase < 2}
      <text x={x + w / 2} y={y + 78} text-anchor="middle" class="tiny">{t('benchmark rows come after the local comparison', '局部对照后，再看 benchmark 行')}</text>
    {:else}
      <text x={x + 12} y={y + 72} class="tiny strong">{t('c = requests together', 'c = 同时服务的请求数')}</text>
      <text x={x + 12} y={y + 92} class="tiny">{t('before→after token/s · change', '修改前→后 token/s · 变化')}</text>
      {#each N.PROFILE_PR_BENCHMARK as row, j}
        {#if phase >= j + 2}
          <g data-benchmark-row={row.concurrency} in:fly={{ y: -4, duration: 250 }}>
            <text x={x + 12} y={y + 114 + j * 20} class="celltext">c{row.concurrency}</text>
            <text x={x + 52} y={y + 114 + j * 20} class="celltext">{row.main.toFixed(3)}→{row.pr.toFixed(3)}</text>
            <text x={x + w - 12} y={y + 114 + j * 20} text-anchor="end" class="celltext">{signed(row.changePercent)}</text>
          </g>
        {/if}
      {/each}
    {/if}
  {/if}
  </g>
{/snippet}

<figure class="viz" class:profile-font-floor={step === 4 || step === 5} class:profile-pr-font={step === 8} data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={aria}>
      <defs><marker id="profile-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--line)" /></marker></defs>
      {#if !reduceMotion && (step < 6 || step === 8)}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} label={step === 8 && phone ? t('loops', '循环') : t('loops · red = current', '循环 · 红 = 当前')} />{/if}
      <text x={phone ? 18 : 36} y="30" class="title">{phone ? t(cur.mobile?.title ?? cur.title, cur.mobile?.titleZh ?? cur.titleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 18 : 36} y="55" class="label">{phone ? t(cur.mobile?.subtitle ?? cur.subtitle, cur.mobile?.subtitleZh ?? cur.subtitleZh) : t(cur.subtitle, cur.subtitleZh)}</text>
      {#if phone && step === 8}
        <text x="18" y="75" class="tiny strong">{t('BEFORE · >4,096', '修改前 · >4,096')}</text>
        <rect x="125" y="63" width="42" height="18" rx="4" fill={fill('orange')} stroke={stroke('orange')} />
        <text x="146" y="76" text-anchor="middle" class="celltext">fill_</text>
        <rect x="175" y="63" width="82" height="18" rx="4" fill={fill('blue')} stroke={stroke('blue')} />
        <text x="216" y="76" text-anchor="middle" class="celltext">alignment</text>
        <rect data-before-duration-bar x="18" y="83" width="264" height="4" rx="2" fill={fill('plain')} stroke={stroke('plain')} />
        <text x="18" y="101" class="tiny strong">{t('AFTER', '修改后')}</text>
        {#if phase >= 1}
          <g data-trace-after>
            <rect x="125" y="89" width="42" height="18" rx="4" fill="none" stroke={stroke('orange')} stroke-dasharray="3 3" />
            <text x="146" y="102" text-anchor="middle" class="celltext">{t('gone', '消失')}</text>
            <rect x="175" y="89" width="92" height="18" rx="4" fill={fill('blue')} stroke={stroke('blue')} />
            <text x="221" y="102" text-anchor="middle" class="celltext">align+pad</text>
            <rect data-after-duration-bar x="18" y="109" width={264 * N.PROFILE_PR_AFTER_BAR_FRACTION} height="4" rx="2" fill={fill('plain')} stroke={stroke('plain')} />
          </g>
        {/if}
        <text x="150" y="125" text-anchor="middle" class="result">{phase === 0 ? t(`before: ${N.PROFILE_PR_BEFORE_US.toFixed(3)} μs`, `修改前：${N.PROFILE_PR_BEFORE_US.toFixed(3)} μs`) : t(`${N.PROFILE_PR_BEFORE_US.toFixed(3)}−${N.PROFILE_PR_AFTER_US.toFixed(3)}=${N.PROFILE_PR_SAVED_US.toFixed(3)} μs; ${N.PROFILE_PR_SAVED_US.toFixed(3)}÷${N.PROFILE_PR_BEFORE_US.toFixed(3)}=${N.PROFILE_PR_LOCAL_PERCENT.toFixed(1)}%`, `${N.PROFILE_PR_BEFORE_US.toFixed(3)}−${N.PROFILE_PR_AFTER_US.toFixed(3)}=${N.PROFILE_PR_SAVED_US.toFixed(3)} μs；${N.PROFILE_PR_SAVED_US.toFixed(3)}÷${N.PROFILE_PR_BEFORE_US.toFixed(3)}=${N.PROFILE_PR_LOCAL_PERCENT.toFixed(1)}%`)}</text>
        <text x="150" y="138" text-anchor="middle" class="tiny">{t('example: 0,1,2 + invalid 3 → [0,1,2,3]', '例子：0、1、2 + 无效 3 → [0,1,2,3]')}</text>
        <text x="150" y="151" text-anchor="middle" class="tiny">{t('>4,096 buffer elements · smaller: alignment pads inside', '元素数 >4,096 · 更小 buffer：alignment 内部补格')}</text>
        <text x="150" y="164" text-anchor="middle" class="tiny">{t('fill_ = GPU call · alignment = arrange slots + invalid ID', 'fill_ = GPU 调用 · alignment = 排列位置 + 无效 ID')}</text>
        {#if phase < 2}
          <text x="150" y="178" text-anchor="middle" class="tiny">{t('benchmark rows come next', '接下来才看 benchmark 行')}</text>
        {:else}
          <text x="18" y="178" class="tiny strong">{t('c = requests together · before→after token/s', 'c = 同时服务请求数 · 修改前→后 token/s')}</text>
          {#each N.PROFILE_PR_BENCHMARK as row, j}
            {#if phase >= j + 2}
              <g data-benchmark-row={row.concurrency} in:fly={{ y: -4, duration: 250 }}>
                <text x="18" y={196 + j * 16} class="celltext">c{row.concurrency}</text>
                <text x="64" y={196 + j * 16} class="celltext">{row.main.toFixed(3)}→{row.pr.toFixed(3)}</text>
                <text x="282" y={196 + j * 16} text-anchor="end" class="celltext">{signed(row.changePercent)}</text>
              </g>
            {/if}
          {/each}
        {/if}
        {#if phase >= 4}
          <text x="150" y="260" text-anchor="middle" class="tiny">c16: {N.PROFILE_PR_BENCHMARK[2].pr.toFixed(3)}÷{N.PROFILE_PR_BENCHMARK[2].main.toFixed(3)}−1={signed(N.PROFILE_PR_BENCHMARK[2].changePercent)}</text>
        {/if}
        {#if phase >= 5}
          <text x="150" y="276" text-anchor="middle" class="tiny">c32: {N.PROFILE_PR_BENCHMARK[3].pr.toFixed(3)}÷{N.PROFILE_PR_BENCHMARK[3].main.toFixed(3)}−1={signed(N.PROFILE_PR_BENCHMARK[3].changePercent)}</text>
          <text x="150" y="290" text-anchor="middle" class="barlabel">{t('fill is small; other work still runs · schematic bar', 'fill 只是一小段，其他工作仍在 · 条长示意')}</text>
          {@render remainingWork(18, 298, 264)}
        {/if}
        <text x="150" y="335" text-anchor="middle" class="small">{t('Next: why does reserved memory grow?', '下一章：reserved 为什么还涨？')}</text>
      {:else if phone && (step === 3 || step === 4)}
        {#if step === 3}
          <g data-card="0" data-ml175-mechanism="worker-zero">
            <rect x="18" y="68" width="264" height="52" rx="8" fill="var(--bg)" stroke={currentNode(0) ? 'var(--eos)' : 'var(--line)'} stroke-width={currentNode(0) ? 2 : 1} />
            <text x="26" y="82" class="tiny strong">{t(`WORKER 0 · ~${N.PROFILE_PEAK_EARLY_REQS_APPROX} requests`, `0 号 worker · 约 ${N.PROFILE_PEAK_EARLY_REQS_APPROX} 条`)}</text>
            <rect x="26" y="92" width="31" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <rect x="57" y="92" width="186" height="10" fill="var(--gen-soft)" stroke="var(--gen)" stroke-dasharray="4 3" />
            <rect x="243" y="92" width="31" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="26" y="114" class="tiny">{t(`blue: ${N.PROFILE_PEAK_EARLY_S} s done`, `蓝：${N.PROFILE_PEAK_EARLY_S} 秒完成`)}</text>
            <text x="274" y="114" text-anchor="end" class="tiny">{t(`orange: ${N.PROFILE_PEAK_GAP_S} s silence`, `橙：静默 ${N.PROFILE_PEAK_GAP_S} 秒`)}</text>
          </g>
          {#if shown(1)}
            <g data-card="1" data-ml175-mechanism="waiting-workers" in:fly={{ y: -4, duration: 250 }}>
              <rect x="18" y="126" width="264" height="36" rx="8" fill="var(--bg)" stroke={currentNode(1) ? 'var(--eos)' : 'var(--line)'} stroke-width={currentNode(1) ? 2 : 1} />
              <text x="26" y="140" class="tiny strong">{t('7 WORKERS · done → barrier wait', '7 个 worker · 完成 → barrier 等待')}</text>
              {#each Array(7) as _, j}
                <rect x={26 + j * 36} y="150" width="14" height="6" rx="1" fill="var(--accent-soft)" stroke="var(--accent)" />
                <line x1={40 + j * 36} y1="153" x2={58 + j * 36} y2="153" stroke="var(--gen)" stroke-width="2" stroke-dasharray="3 2" />
              {/each}
            </g>
          {/if}
          {#if shown(2)}
            <g data-card="2" data-ml175-mechanism="outliers" in:fly={{ y: -4, duration: 250 }}>
              <rect x="18" y="168" width="264" height="48" rx="8" fill="var(--bg)" stroke={currentNode(2) ? 'var(--eos)' : 'var(--line)'} stroke-width={currentNode(2) ? 2 : 1} />
              <text x="26" y="182" class="tiny strong">{t('TWO OUTLIERS · slow turn 2 + slow CPU reward', '两条异常：第 2 轮慢 + CPU reward 慢')}</text>
              <text x="26" y="197" class="tiny">{t(`turn 1 · ${N.PROFILE_PEAK_TURN_ONE_S} s`, `第 1 轮 · ${N.PROFILE_PEAK_TURN_ONE_S} 秒`)}</text>
              <rect x="105" y="189" width="24" height="7" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="26" y="211" class="tiny">{t(`turn 2 · ${N.PROFILE_PEAK_TURN_TWO_S} s`, `第 2 轮 · ${N.PROFILE_PEAK_TURN_TWO_S} 秒`)}</text>
              <rect x="105" y="203" width="169" height="7" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
            </g>
          {/if}
          <text x="150" y="232" text-anchor="middle" class="result">{t(formulas[0].en, formulas[0].zh)}</text>
          <text x="150" y="253" text-anchor="middle" class="small">{t(formulas[3].en, formulas[3].zh)}</text>
          <text x="150" y="274" text-anchor="middle" class="small">{t(formulas[4].en, formulas[4].zh)}</text>
        {:else}
          <g data-card="0" data-ml175-mechanism="cap-original">
            <rect x="18" y="68" width="264" height="70" rx="8" fill="var(--bg)" stroke={currentNode(0) ? 'var(--eos)' : 'var(--line)'} stroke-width={currentNode(0) ? 2 : 1} />
            <text x="150" y="84" text-anchor="middle" class="tiny strong">{t(`CAP ${N.PROFILE_CAP_ORIGINAL} · mean ≈ ${N.PROFILE_MEAN_RESPONSE_TOKENS} while reward rises`, `上限 ${N.PROFILE_CAP_ORIGINAL} · 平均约 ${N.PROFILE_MEAN_RESPONSE_TOKENS}（reward 上升期）`)}</text>
            <path d="M34 104 C90 100 154 94 266 92" fill="none" stroke="var(--accent)" stroke-width="2" />
            <text x="26" y="116" class="tiny">{t('blue: reward ↑ · training steps →', '蓝：reward ↑ · 训练步 →')}</text>
            <rect x="26" y="122" width="248" height="12" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="131" text-anchor="middle" class="tiny">{t('orange: reported slower · max hits 1,000', '橙：报告较慢 · 最大顶到 1,000')}</text>
          </g>
          {#if shown(1)}
            <g data-card="1" data-ml175-mechanism="cap-tuned" in:fly={{ y: -4, duration: 250 }}>
              <rect x="18" y="144" width="264" height="70" rx="8" fill="var(--bg)" stroke={currentNode(1) ? 'var(--eos)' : 'var(--line)'} stroke-width={currentNode(1) ? 2 : 1} />
              <text x="150" y="160" text-anchor="middle" class="tiny strong">{t(`CAP ${N.PROFILE_CAP_TUNED} · the only changed setting`, `上限 ${N.PROFILE_CAP_TUNED} · 唯一改动的设置`)}</text>
              {#if phase >= 2}
                <path d="M34 180 C90 176 154 170 266 168" fill="none" stroke="var(--accent)" stroke-width="2" />
                <text x="26" y="194" class="tiny">{t('blue: similar final reward', '蓝：最终 reward 相近')}</text>
                <rect x="26" y="200" width="248" height="12" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
                <text x="150" y="209" text-anchor="middle" class="tiny">{t('orange: reported faster · max hits 600', '橙：报告更快 · 最大顶到 600')}</text>
              {:else}
                <text x="150" y="184" text-anchor="middle" class="small">{resultFor(cur.nodes[1], 1)}</text>
                <text x="150" y="206" text-anchor="middle" class="tiny">{bodyFor(cur.nodes[1], 1)}</text>
              {/if}
            </g>
          {/if}
          <text x="150" y="232" text-anchor="middle" class="result">{t(formulas[1].en, formulas[1].zh)}</text>
          <text x="150" y="254" text-anchor="middle" class="small">{t(formulas[2].en, formulas[2].zh)}</text>
          <text x="150" y="276" text-anchor="middle" class="small">{t(formulas[3].en, formulas[3].zh)}</text>
        {/if}
      {:else if phone}
        {#each cur.nodes as node, i}
          {@const y = start + i * phoneStride}
          <g data-card={i} opacity={shown(i) ? 1 : 0.3} class="reveal">
            <rect x="25" y={y} width="250" height={phoneCardH} rx="11" fill={fill(node.tone)} stroke={currentNode(i) ? 'var(--eos)' : stroke(node.tone)} stroke-width={currentNode(i) ? 3 : 1} />
            <text x="150" y={y + 20} text-anchor="middle" class="small strong">{t(node.title, node.titleZh)}</text>
            <text x="150" y={y + 43} text-anchor="middle" class="result">{resultFor(node, i)}</text>
            {#if shown(i)}{@render mechanism(i, 25, y, 250)}{/if}
            <text x="150" y={y + phoneCardH - 6} text-anchor="middle" class="small">{bodyFor(node, i)}</text>
            {#if cur.flow && i < cur.nodes.length - 1}<line x1="150" y1={y + phoneCardH} x2="150" y2={y + phoneStride - 4} stroke="var(--line)" stroke-width="2.5" marker-end="url(#profile-arrow)" />{/if}
          </g>
        {/each}
        {#each formulas as line, i}<text x="150" y={phoneFormulaStart + i * 27} text-anchor="middle" class={i === 0 ? 'result' : 'small'}>{t(line.en, line.zh)}</text>{/each}
        <text x="150" y={legendY} text-anchor="middle" class="small">{t(cur.mobile?.legend ?? cur.legend, cur.mobile?.legendZh ?? cur.legendZh)}</text>
      {:else}
        {#each cur.nodes as node, i}
          {@const w = nodeW(cur.nodes.length)}
          {@const x = nodeX(i, cur.nodes.length)}
          <g data-card={i} opacity={shown(i) ? 1 : 0.3} class="reveal">
            <rect {x} y="105" width={w} height={step === 8 ? 180 : 160} rx="12" fill={fill(node.tone)} stroke={currentNode(i) ? 'var(--eos)' : stroke(node.tone)} stroke-width={currentNode(i) ? 3 : 1} />
            <text x={x + w / 2} y="129" text-anchor="middle" class="small strong">{t(node.title, node.titleZh)}</text>
            <text x={x + w / 2} y="155" text-anchor="middle" class="result">{resultFor(node, i)}</text>
            {#if shown(i)}{@render mechanism(i, x, 105, w)}{/if}
            <text x={x + w / 2} y={step === 8 ? 270 : 250} text-anchor="middle" class="small">{bodyFor(node, i)}</text>
            {#if cur.flow && i < cur.nodes.length - 1}<line x1={x + w} y1="185" x2={nodeX(i + 1, cur.nodes.length)} y2="185" stroke="var(--line)" stroke-width="2.5" marker-end="url(#profile-arrow)" />{/if}
          </g>
        {/each}
        {#if step === 8 && phase >= 5}
          <text x="360" y="305" text-anchor="middle" class="barlabel">{t('fill is small; other work still runs · schematic bar', 'fill 只是一小段，其他工作仍在 · 条长示意')}</text>
          {@render remainingWork(120, 312, 480)}
        {/if}
        {#each cur.formulas as line, i}<text x="360" y={formulaStart + i * formulaGap} text-anchor="middle" class={i === 0 ? 'result' : 'small'}>{t(line.en, line.zh)}</text>{/each}
        <text x="360" y={H - 55} text-anchor="middle" class="small">{t(cur.legend, cur.legendZh)}</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(cur.mobile?.foot ?? cur.foot, cur.mobile?.footZh ?? cur.footZh) : t(cur.foot, cur.footZh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh} deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .tiny { font-size: 11px; fill: var(--fg); }
  .celltext { font-family: var(--mono); font-size: 10px; fill: var(--fg); }
  .barlabel { font-size: 10px; fill: var(--fg); }
  .recordtext { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .result { font-family: var(--mono); font-size: 14px; font-weight: 650; fill: var(--fg); }
  .reveal { transition: opacity 450ms; }
  @media (min-width: 601px) { .profile-font-floor :global(.tag), .profile-font-floor .celltext { font-size: 11px; } }
  @media (min-width: 601px) { .profile-pr-font .tiny, .profile-pr-font .celltext, .profile-pr-font .barlabel, .profile-pr-font :global(.footnote) { font-size: 13px; } }
  @media (max-width: 600px) { .title { font-size: 16px; } .label, .small { font-size: 12px; } .tiny { font-size: 10px; } .result { font-size: 12px; } .profile-pr-font .title { font-size: 14px; } .profile-pr-font .celltext { font-size: 12px; } .profile-pr-font .canvas { max-width: 360px; margin-inline: auto; } }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
