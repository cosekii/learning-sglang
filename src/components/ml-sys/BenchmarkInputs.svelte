<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { fly } from 'svelte/transition';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { BENCH_SHAREGPT_RAW, BENCH_SHAREGPT_RAW_EXCHANGES, BENCH_SHAREGPT_DROPPED_ENTRIES, BENCH_INPUT_PLAN_MS, BENCH_REQUEST_IDS, BENCH_SGLANG_COMMIT, BENCH_X_INPUT_LENS, BENCH_X_INPUT_TOTAL, BENCH_X_OUTPUT_LENS, BENCH_X_OUTPUT_TOTAL, BENCH_X_PRE_SEND_TOTAL, BENCH_Y_INPUT_LENS, BENCH_Y_INPUT_TOTAL, BENCH_Y_OUTPUT_LENS, BENCH_Y_OUTPUT_TOTAL, BENCH_Y_PRE_SEND_TOTAL, BENCH_RANDOM_INPUT_LEN, BENCH_RANDOM_OUTPUT_LEN, BENCH_RANDOM_RANGE_RATIO, BENCH_RANDOM_INPUT_LOW, BENCH_RANDOM_OUTPUT_LOW, BENCH_USER_TOKEN_IDS, BENCH_PROMPT_TARGET_LEN, BENCH_PROMPT_REPEAT_COUNT, BENCH_REPEATED_TOKEN_IDS, BENCH_ORIGINAL_ASSISTANT_LEN, BENCH_CONTEXT_LEN, BENCH_NUM_PROMPTS, BENCH_OVERRIDE_OUTPUT_LEN, BENCH_SAMPLE_CANDIDATES, BENCH_NATURAL_SAMPLES, BENCH_OVERRIDE_SAMPLES, BENCH_NATURAL_TOKEN_TOTALS, BENCH_OVERRIDE_TOKEN_TOTALS, BENCH_REPORTED_OUTPUT_LENS, BENCH_REPORTED_OUTPUT_TOTAL, BENCH_RETURNED_TOKEN_TOTAL, BENCH_RESPONSE_RECORDS, BENCH_E2E_LATENCIES_MS, BENCH_E2E_TOTAL_MS, BENCH_MEAN_E2E_MS, BENCH_GATHER_MS, BENCH_POST_GATHER_MS, BENCH_REPORT_DURATION_MS, BENCH_REPORT_DURATION_S, BENCH_TOTAL_THROUGHPUT, BENCH_GSP_NUM_GROUPS, BENCH_GSP_PROMPTS_PER_GROUP, BENCH_GSP_OUTPUT_LEN, BENCH_GSP_CHANGED_OUTPUT_LEN, BENCH_GSP_MODEL_ID, BENCH_GSP_OTHER_MODEL_ID, BENCH_GSP_RANGE_RATIO, BENCH_GSP_BYPASS_RANGE_RATIO, BENCH_GSP_NUM_TURNS, BENCH_GSP_ROW_COUNT, BENCH_GSP_VOCABULARY } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  type Localized = { en: string; zh: string };
  const L = (en: string, zh: string): Localized => ({ en, zh });
  type StepSpec = {
    caption: string; captionZh: string; title: string; titleZh: string; mobileTitle: string; mobileTitleZh: string;
    subtitle: Localized; footnote: Localized; note: Localized; actions: readonly Localized[]; desktopH: number; phoneH: number;
  };
  const steps: StepSpec[] = [{
    caption: `The same trace sends four requests. X carries ${BENCH_X_PRE_SEND_TOTAL} pre-send tokens; Y carries ${BENCH_Y_PRE_SEND_TOTAL}.`,
    captionZh: `同一 trace 发送四个请求。X 的发送前 token 账是 ${BENCH_X_PRE_SEND_TOTAL}，Y 是 ${BENCH_Y_PRE_SEND_TOTAL}。`,
    title: 'One arrival plan, two token bills', titleZh: '同一到达计划，两本 token 账',
    mobileTitle: 'Same trace, 74 or 96 tokens', mobileTitleZh: '同一 trace，74 或 96 个 token',
    subtitle: L('ShareGPT first pair → prompt + two lengths', 'ShareGPT 首轮 → prompt + 两个长度'),
    footnote: L('public raw row + constructed X/Y · no tokenizer or server run', '公开原始行 + 构造 X/Y · 未运行 tokenizer 或服务器'),
    note: L('Pre-send = input + requested output, not time or memory.', '发送前 token = 输入 + 申请输出，不是时间或显存。'),
    desktopH: 640, phoneH: 340,
    actions: [
      L('Ch.38 fixes when the four requests start.', '第 38 章已经固定四个请求何时发送。'),
      L(`Row ${BENCH_SHAREGPT_RAW.id}: keep messages 0,1 of ${BENCH_SHAREGPT_RAW.entryCount}.`, `记录 ${BENCH_SHAREGPT_RAW.id}：${BENCH_SHAREGPT_RAW.entryCount} 条中只留第 0、1 条。`),
      L('Keep prompt + two lengths; drop answer text.', '保存 prompt 和两个长度，不存原文。'),
      L('X uses four constructed length pairs.', 'X 给每个构造请求一组不同长度。'),
      L('Y fixes every constructed pair to 16 + 8.', 'Y 把每组构造长度固定为 16 + 8。'),
      L(`Pre-send = input + requested: X = ${BENCH_X_PRE_SEND_TOTAL}, Y = ${BENCH_Y_PRE_SEND_TOTAL}.`, `发送前 = 输入 + 申请：X 为 ${BENCH_X_PRE_SEND_TOTAL}，Y 为 ${BENCH_Y_PRE_SEND_TOTAL}。`),
    ],
  }, {
    caption: `Range ratio ${BENCH_RANDOM_RANGE_RATIO} samples lengths ${BENCH_RANDOM_INPUT_LOW}–${BENCH_RANDOM_INPUT_LEN} and ${BENCH_RANDOM_OUTPUT_LOW}–${BENCH_RANDOM_OUTPUT_LEN}. Ratio 1 fixes ${BENCH_RANDOM_INPUT_LEN} and ${BENCH_RANDOM_OUTPUT_LEN}.`,
    captionZh: `ratio ${BENCH_RANDOM_RANGE_RATIO} 的输入范围是 ${BENCH_RANDOM_INPUT_LOW}–${BENCH_RANDOM_INPUT_LEN}，输出范围是 ${BENCH_RANDOM_OUTPUT_LOW}–${BENCH_RANDOM_OUTPUT_LEN}。ratio 1 则固定为 ${BENCH_RANDOM_INPUT_LEN} 和 ${BENCH_RANDOM_OUTPUT_LEN}。`,
    title: 'A ratio sets the sampling range', titleZh: 'ratio 决定长度抽样范围',
    mobileTitle: 'Ratio 0.5 gives ranges', mobileTitleZh: 'ratio 0.5 给出范围',
    subtitle: L('lengths · 1 of 4 in the dataset map', '长度 · 数据地图的第 1 项'),
    footnote: L('constructed draws · default range_ratio = 0.0', '构造抽取 · 默认 range_ratio = 0.0'),
    note: L('randint includes low and excludes high.', 'randint 包含下界，不包含 high。'),
    desktopH: 600, phoneH: 346,
    actions: [
      L('Start with full input 16, full output 8 and ratio 0.5.', '先看输入上限 16、输出上限 8 和 ratio 0.5。'),
      L(`The sampled ranges are ${BENCH_RANDOM_INPUT_LOW}–${BENCH_RANDOM_INPUT_LEN} and ${BENCH_RANDOM_OUTPUT_LOW}–${BENCH_RANDOM_OUTPUT_LEN}.`, `抽样范围分别是 ${BENCH_RANDOM_INPUT_LOW}–${BENCH_RANDOM_INPUT_LEN} 和 ${BENCH_RANDOM_OUTPUT_LOW}–${BENCH_RANDOM_OUTPUT_LEN}。`),
      L(`X draws four pairs from those ranges: ${BENCH_X_PRE_SEND_TOTAL} tokens.`, `X 从这些范围抽出四组长度：共 ${BENCH_X_PRE_SEND_TOTAL} 个 token。`),
      L(`Ratio 1 leaves only 16 and 8: Y has ${BENCH_Y_PRE_SEND_TOTAL} tokens.`, `ratio 1 只留下 16 和 8：Y 共 ${BENCH_Y_PRE_SEND_TOTAL} 个 token。`),
    ],
  }, {
    caption: `Random repeats [${BENCH_USER_TOKEN_IDS.join(',')}], then keeps ${BENCH_PROMPT_TARGET_LEN} prompt IDs. Output length still comes from Step 2.`,
    captionZh: `random 重复 [${BENCH_USER_TOKEN_IDS.join(',')}]，再保留 ${BENCH_PROMPT_TARGET_LEN} 个 prompt ID。输出长度仍由第 2 步独立抽取。`,
    title: 'Repeat, then truncate the prompt', titleZh: '先重复，再截断 prompt',
    mobileTitle: 'Three IDs become eight', mobileTitleZh: '3 个 ID 变成 8 个',
    subtitle: L('tokenizer + prompt text · 2 of 4 in the dataset map', 'tokenizer + prompt 文本 · 数据地图的第 2 项'),
    footnote: L('constructed IDs · --tokenize-prompt keeps IDs; default decodes text', '构造 ID · --tokenize-prompt 保留 ID；默认解码为文本'),
    note: L('--tokenize-prompt selects input_ids or text; tokenizer loading happens either way.', '--tokenize-prompt 选择 input_ids 或文本；两种情况都会加载 tokenizer。'),
    desktopH: 550, phoneH: 300,
    actions: [
      L('Setup: AutoTokenizer, with trust=True built in.', '准备：AutoTokenizer 内置 trust=True。'),
      L('Real random encodes; these IDs are constructed.', '真实 random 会分词；这里的 ID 是构造的。'),
      L(`Repeat ⌈${BENCH_PROMPT_TARGET_LEN} ÷ ${BENCH_USER_TOKEN_IDS.length}⌉ = ${BENCH_PROMPT_REPEAT_COUNT} times to reach nine IDs.`, `重复 ⌈${BENCH_PROMPT_TARGET_LEN} ÷ ${BENCH_USER_TOKEN_IDS.length}⌉ = ${BENCH_PROMPT_REPEAT_COUNT} 次，得到 9 个 ID。`),
      L(`Keep only the first ${BENCH_PROMPT_TARGET_LEN}; the ninth ID is removed.`, `只保留前 ${BENCH_PROMPT_TARGET_LEN} 个，第 9 个 ID 被截掉。`),
      L('X/A = 8 + 4; Step 5 Y = 16 + 8; tokenizer loads in both modes.', 'X/A = 8 + 4；第 5 步 Y = 16 + 8；两种请求模式都加载 tokenizer。'),
    ],
  }, {
    caption: 'Overriding output length selects B,D instead of B,E. Their pre-send totals are 18 and 15.',
    captionZh: '统一输出长度后，入选样本从 B、E 变成 B、D。发送前 token 账从 15 变成 18。',
    title: 'One override changes the sample', titleZh: '一个覆盖值改变入选样本',
    mobileTitle: 'B,E becomes B,D', mobileTitleZh: 'B、E 变成 B、D',
    subtitle: L('selected rows · 3 of 4 in the dataset map', '入选数据行 · 数据地图的第 3 项'),
    footnote: L('constructed shuffle · no chat template or prompt suffix', '构造洗牌顺序 · 不用 chat template 或 prompt suffix'),
    note: L('Unchecked rows create no DatasetRow or replay.', '未检查行不生成请求，也没有 replay。'),
    desktopH: 590, phoneH: 300,
    actions: [
      L('Same raw rows; only output_len changes.', '同一原始行，只改 output_len。'),
      L('Natural A: prompt 1 is too short.', '原输出 A：prompt 1 太短。'),
      L('Natural B: 6 + 4 ≤ 10, so keep it.', '原输出 B：6 + 4 ≤ 10，保留。'),
      L('Natural C: 7 + 4 > 10.', '原输出 C：7 + 4 > 10。'),
      L('Natural D: original output 1 is too short.', '原输出 D：output 1 太短。'),
      L('Natural E is the second kept row; F waits.', '原输出 E 是第二行，F 还未检查。'),
      L('Two rows are kept, so F is not checked.', '已保留两行，F 不再检查。'),
      L('Override A: prompt 1 is still too short.', '覆盖 A：prompt 1 仍太短。'),
      L('Override B stays the first kept row.', '覆盖 B 仍是第一行。'),
      L('Override C: 7 + 4 > 10.', '覆盖 C：7 + 4 > 10。'),
      L('Override D: 4 + 4 ≤ 10, the second row.', '覆盖 D：4 + 4 ≤ 10，成为第二行。'),
      L('Two rows are kept, so E is not checked.', '已保留两行，E 不再检查。'),
      L('F is not checked either.', 'F 也不再检查。'),
      L('Compare B,E = 15 with B,D = 18.', '对照 B、E = 15 和 B、D = 18。'),
    ],
  }, {
    caption: `${BENCH_Y_INPUT_TOTAL} input + ${BENCH_REPORTED_OUTPUT_TOTAL} reported = ${BENCH_RETURNED_TOKEN_TOTAL}; ${BENCH_RETURNED_TOKEN_TOTAL} ÷ ${BENCH_REPORT_DURATION_S.toFixed(3)} = ${BENCH_TOTAL_THROUGHPUT} tokens/s. Mean E2E is ${BENCH_MEAN_E2E_MS} ms, not that window.`,
    captionZh: `实际输出合计 ${BENCH_REPORTED_OUTPUT_TOTAL}，总吞吐是 ${BENCH_RETURNED_TOKEN_TOTAL} ÷ ${BENCH_REPORT_DURATION_S.toFixed(3)} = ${BENCH_TOTAL_THROUGHPUT} token/s。平均 E2E 是 ${BENCH_MEAN_E2E_MS} ms，不是报告窗口。`,
    title: 'One response set, two metric accounts', titleZh: '同一组响应，两本指标账',
    mobileTitle: '88 tokens · 410 ms mean E2E', mobileTitleZh: '88 token · 平均 E2E 410 ms',
    subtitle: L('reported output · 4 of 4 in the dataset map', '返回输出 · 数据地图的第 4 项'),
    footnote: L('constructed native sglang responses · --disable-ignore-eos', '构造原生 sglang 响应 · --disable-ignore-eos'),
    note: L('Mean E2E uses L; throughput uses D, the full report window.', '平均 E2E 用 L；吞吐用完整报告窗口 D。'),
    desktopH: 500, phoneH: 310,
    actions: [
      L(`Y fixes prompt 16 and requested output ${BENCH_RANDOM_OUTPUT_LEN} for A–D.`, `Y 把 A–D 的 prompt 固定为 16，申请输出固定为 ${BENCH_RANDOM_OUTPUT_LEN}。`),
      L(`Each response fills reported c and L = done − start.`, `每个响应填入实际 c 和 L = done − start。`),
      L(`Reported output is ${BENCH_REPORTED_OUTPUT_TOTAL}, so the returned total is ${BENCH_RETURNED_TOKEN_TOTAL}.`, `实际输出合计 ${BENCH_REPORTED_OUTPUT_TOTAL}，返回 token 合计 ${BENCH_RETURNED_TOKEN_TOTAL}。`),
      L(`Mean L is ${BENCH_MEAN_E2E_MS} ms; D is ${BENCH_GATHER_MS + BENCH_POST_GATHER_MS} ms, a different quantity.`, `平均 L 是 ${BENCH_MEAN_E2E_MS} ms；D 是 ${BENCH_GATHER_MS + BENCH_POST_GATHER_MS} ms，两者不同。`),
      L(`Total throughput = ${BENCH_RETURNED_TOKEN_TOTAL} ÷ ${BENCH_REPORT_DURATION_S.toFixed(3)} s = ${BENCH_TOTAL_THROUGHPUT} tokens/s.`, `总吞吐 = ${BENCH_RETURNED_TOKEN_TOTAL} ÷ ${BENCH_REPORT_DURATION_S.toFixed(3)} s = ${BENCH_TOTAL_THROUGHPUT} token/s。`),
    ],
  }, {
    caption: 'One key reuses old rows; memory keeps one sorted ID list. Neither checks freshness.',
    captionZh: '同一个 key 会读旧行，内存只留一份有序 ID 列表。两者都不查是否过期。',
    title: 'When can old rows be used again?', titleZh: '什么时候能复用旧数据行？',
    mobileTitle: 'Reuse or rebuild?', mobileTitleZh: '复用还是重建？',
    subtitle: L('GSP: prompts share a beginning', 'GSP：多条 prompt 共用开头'),
    footnote: L('constructed cache states · no real cache run', '构造缓存状态 · 未实际运行缓存'),
    note: L('File names come from settings, not row contents.', '文件名来自设置，不来自数据行的内容。'),
    desktopH: 600, phoneH: 310,
    actions: [
      L('Memory will hold ID choices; disk will hold four rows.', '内存将保存可选 ID，磁盘将保存四行。'),
      L(`Memory misses, then stores [${BENCH_GSP_VOCABULARY.join(',')}].`, `内存未命中后存入 [${BENCH_GSP_VOCABULARY.join(',')}]。`),
      L(`Disk misses too, so ${BENCH_GSP_ROW_COUNT} rows are written under K5.`, `磁盘也没找到，于是把 ${BENCH_GSP_ROW_COUNT} 行写入 K5。`),
      L('Same K5: reuse rows; skip memory.', '同一个 K5：读旧行，跳过内存。'),
      L(`Output ${BENCH_GSP_CHANGED_OUTPUT_LEN} chooses K6; memory reuses its sorted list.`, `输出改为 ${BENCH_GSP_CHANGED_OUTPUT_LEN} 后改用 K6，内存继续用有序列表。`),
      L(`Ratio ${BENCH_GSP_BYPASS_RANGE_RATIO} changes lengths, not key → bypass.`, `GSP ratio ${BENCH_GSP_BYPASS_RANGE_RATIO} 改变长度，不改 key → 绕过。`),
      L(`${BENCH_GSP_OTHER_MODEL_ID} has different IDs but the same key.`, `${BENCH_GSP_OTHER_MODEL_ID} 的 ID 不同，key 却相同。`),
      L('A damaged row file fails to open; no new file is made.', '数据行文件损坏后读取失败，不会自动新建。'),
      L('Next: A–D · does warmup W join the 88 tokens?', '下一步：warmup W 加入那 88 个 token 吗？'),
    ],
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
    update(); updateMotion();
    query.addEventListener('change', update);
    motion.addEventListener('change', updateMotion);
    return () => { query.removeEventListener('change', update); motion.removeEventListener('change', updateMotion); };
  });
  const PHASE_MS = 1400, REST_MS = 3000;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = steps[step].actions.length;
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
  const current = $derived(cur.actions[Math.min(phase, cur.actions.length - 1)]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  const datasets = $derived([
    { id: 'X', inputs: BENCH_X_INPUT_LENS, outputs: BENCH_X_OUTPUT_LENS, inputTotal: BENCH_X_INPUT_TOTAL, outputTotal: BENCH_X_OUTPUT_TOTAL, total: BENCH_X_PRE_SEND_TOTAL, ratio: '0.5', color: 'var(--accent)' },
    { id: 'Y', inputs: BENCH_Y_INPUT_LENS, outputs: BENCH_Y_OUTPUT_LENS, inputTotal: BENCH_Y_INPUT_TOTAL, outputTotal: BENCH_Y_OUTPUT_TOTAL, total: BENCH_Y_PRE_SEND_TOTAL, ratio: '1', color: 'var(--gen)' },
  ]);
  const panel = (index: number) => phone
    ? { x: 12 + index * 144, y: 212, w: 132, h: 88 }
    : { x: 20 + index * 350, y: 334, w: 330, h: 190 };
  const sampleBranches = $derived([
    { id: 'natural', name: t('NATURAL OUTPUT LENGTHS', '保留原输出长度'), selection: BENCH_NATURAL_SAMPLES, totals: BENCH_NATURAL_TOKEN_TOTALS, color: 'var(--accent)' },
    { id: 'override', name: t(`OVERRIDE OUTPUT = ${BENCH_OVERRIDE_OUTPUT_LEN}`, `输出统一覆盖为 ${BENCH_OVERRIDE_OUTPUT_LEN}`), selection: BENCH_OVERRIDE_SAMPLES, totals: BENCH_OVERRIDE_TOKEN_TOTALS, color: 'var(--gen)' },
  ]);
  const responseRows = BENCH_REQUEST_IDS.map((id, i) => ({
    id,
    requested: BENCH_Y_OUTPUT_LENS[i],
    completion: BENCH_RESPONSE_RECORDS[i].outputLen,
    latency: BENCH_E2E_LATENCIES_MS[i],
  }));
  const reportWindowMs = BENCH_REPORT_DURATION_MS.toLocaleString('en-US');
  const metricCards = $derived([
    { phase: 2, id: 'tokens', color: 'var(--accent)', text: t(phone ? `${BENCH_Y_PRE_SEND_TOTAL} requested → ${BENCH_Y_INPUT_TOTAL} + ${BENCH_REPORTED_OUTPUT_TOTAL} reported = ${BENCH_RETURNED_TOKEN_TOTAL}` : `${BENCH_Y_INPUT_TOTAL} input + ${BENCH_Y_OUTPUT_TOTAL} requested = ${BENCH_Y_PRE_SEND_TOTAL} → ${BENCH_Y_INPUT_TOTAL} + ${BENCH_REPORTED_OUTPUT_TOTAL} reported = ${BENCH_RETURNED_TOKEN_TOTAL}`, phone ? `申请 ${BENCH_Y_PRE_SEND_TOTAL} → ${BENCH_Y_INPUT_TOTAL} + ${BENCH_REPORTED_OUTPUT_TOTAL} 实际 = ${BENCH_RETURNED_TOKEN_TOTAL}` : `${BENCH_Y_INPUT_TOTAL} 输入 + ${BENCH_Y_OUTPUT_TOTAL} 申请 = ${BENCH_Y_PRE_SEND_TOTAL} → ${BENCH_Y_INPUT_TOTAL} 输入 + ${BENCH_REPORTED_OUTPUT_TOTAL} 实际 = ${BENCH_RETURNED_TOKEN_TOTAL}`) },
    { phase: 3, id: 'mean', color: 'var(--line)', text: t(phone ? `ΣL = ${BENCH_E2E_TOTAL_MS.toLocaleString('en-US')} ÷ 4 = ${BENCH_MEAN_E2E_MS} ms` : `mean E2E = (${BENCH_E2E_LATENCIES_MS.join(' + ')}) ÷ 4 = ${BENCH_E2E_TOTAL_MS.toLocaleString('en-US')} ÷ 4 = ${BENCH_MEAN_E2E_MS} ms`, `平均 L = ${BENCH_E2E_TOTAL_MS.toLocaleString('en-US')} ÷ 4 = ${BENCH_MEAN_E2E_MS} ms`) },
    { phase: 3, id: 'window', color: 'var(--line)', text: t(phone ? `D = ${BENCH_GATHER_MS.toLocaleString('en-US')} + ${BENCH_POST_GATHER_MS} = ${reportWindowMs} ms ≠ ${BENCH_MEAN_E2E_MS} ms` : `D = ${BENCH_GATHER_MS.toLocaleString('en-US')} gather + ${BENCH_POST_GATHER_MS} client cleanup = ${reportWindowMs} ms ≠ mean E2E ${BENCH_MEAN_E2E_MS} ms`, phone ? `D = ${BENCH_GATHER_MS.toLocaleString('en-US')} + ${BENCH_POST_GATHER_MS} = ${reportWindowMs} ms ≠ ${BENCH_MEAN_E2E_MS} ms` : `D = ${BENCH_GATHER_MS.toLocaleString('en-US')} 收齐 + ${BENCH_POST_GATHER_MS} 客户端收尾 = ${reportWindowMs} ms ≠ 平均 E2E ${BENCH_MEAN_E2E_MS} ms`) },
    { phase: 4, id: 'throughput', color: 'var(--gen)', text: t(`total throughput = ${BENCH_RETURNED_TOKEN_TOTAL} ÷ ${BENCH_REPORT_DURATION_S.toFixed(3)} s = ${BENCH_TOTAL_THROUGHPUT} tokens/s`, `总吞吐 = ${BENCH_RETURNED_TOKEN_TOTAL} ÷ ${BENCH_REPORT_DURATION_S.toFixed(3)} s = ${BENCH_TOTAL_THROUGHPUT} token/s`) },
  ]);
  const cacheOutputLen = $derived(phase === 4 ? BENCH_GSP_CHANGED_OUTPUT_LEN : BENCH_GSP_OUTPUT_LEN);
  const cacheRatio = $derived(phase === 5 ? BENCH_GSP_BYPASS_RANGE_RATIO : BENCH_GSP_RANGE_RATIO);
  const cacheModel = $derived(phase === 6 ? BENCH_GSP_OTHER_MODEL_ID : BENCH_GSP_MODEL_ID);
  const cacheKeyName = $derived(phase === 4 ? 'K6' : 'K5');
  const cacheModelType = $derived(phase === 6 ? t(phone ? 'same type, new IDs' : 'same tokenizer type · different IDs', phone ? '类型相同，ID 不同' : 'tokenizer 类型相同 · ID 不同') : t(phone ? 'type A' : 'tokenizer type A', 'tokenizer 类型 A'));
  const cacheKeyNote = $derived(phase === 8 ? t('ratio + turns outside key', 'ratio 和轮数不进 key') : t(phone ? 'model not in key · not from contents' : 'name from settings, not row contents', phone ? '模型名不进 key · 不来自内容' : '文件名来自设置，不来自数据行内容'));
  const memoryState = $derived([
    { status: t('EMPTY', '空'), detail: t('no vocabulary list', '没有词表列表') },
    { status: t('MISS → STORE', '未命中 → 存入'), detail: `tokenizer → [${BENCH_GSP_VOCABULARY.join(',')}]` },
    { status: t('STORED', '已存'), detail: `tokenizer → [${BENCH_GSP_VOCABULARY.join(',')}]` },
    { status: t('NOT CALLED', '未调用'), detail: t(phone ? 'disk hit: skip' : 'disk hit skips generation', phone ? '磁盘命中：跳过' : '磁盘命中，跳过生成') },
    { status: t('HIT', '命中'), detail: t(phone ? 'same tokenizer' : 'same tokenizer; no re-sort', phone ? '同一 tokenizer' : '同一 tokenizer，不再排序') },
    { status: t('HIT', '命中'), detail: t(phone ? 'reuse sorted list' : 'regeneration uses the list', phone ? '复用有序列表' : '重新生成仍用这份列表') },
    { status: t('NOT CALLED', '未调用'), detail: t(phone ? 'disk hit: skip' : 'disk hit skips generation', phone ? '磁盘命中：跳过' : '磁盘命中，跳过生成') },
    { status: t('NOT CALLED', '未调用'), detail: t(phone ? 'load error: stop' : 'load fails before generation', phone ? '读取失败：停止' : '读取失败，未进入生成') },
    { status: t('K6: HIT', 'K6：命中'), detail: t(phone ? 'while rebuilding' : 'only while regenerating', '只在重建时') },
  ][phase]);
  const diskState = $derived([
    { status: t('K5 MISSING', 'K5 不存在'), detail: t('no row file yet', '还没有数据行文件') },
    { status: t('K5 MISSING', 'K5 不存在'), detail: t('rows are being built', '正在生成数据行') },
    { status: t('K5 ← 4 ROWS', 'K5 ← 4 行'), detail: t('MISS → WRITE', '未命中 → 写入') },
    { status: t('K5 → OLD ROWS', 'K5 → 旧数据行'), detail: t('HIT · no generation', '命中 · 不再生成') },
    { status: t('K6 ← 4 ROWS', 'K6 ← 4 行'), detail: t('MISS → WRITE', '未命中 → 写入') },
    { status: t('BYPASS', '绕过'), detail: t('no disk read or write', '不读盘，也不写盘') },
    { status: t('K5 OLD ROWS', 'K5 旧数据行'), detail: t('wrong IDs possible', 'ID 可能不匹配') },
    { status: t('DAMAGED → ERROR', '损坏 → 报错'), detail: t('no new file', '不会新建文件') },
    { status: t('K5 → OLD ROWS', 'K5 → 旧数据行'), detail: t('HIT · no generation', '命中 · 不再生成') },
  ][phase]);
  const cacheReviewLines = $derived([
    t('COLD: memory MISS + disk WRITE → K5 HIT', '首次：内存未命中 + 磁盘写入 → K5 命中'),
    t(`output ${BENCH_GSP_CHANGED_OUTPUT_LEN} → K6 MISS + MEMORY HIT`, `输出 ${BENCH_GSP_CHANGED_OUTPUT_LEN} → K6 未命中 + 内存命中`),
    t(`GSP ratio ${BENCH_GSP_BYPASS_RANGE_RATIO} → BYPASS`, `GSP ratio ${BENCH_GSP_BYPASS_RANGE_RATIO} → 绕过`),
    t(`${BENCH_GSP_OTHER_MODEL_ID} same key → OLD ROWS`, `${BENCH_GSP_OTHER_MODEL_ID} 同一个 key → 旧数据行`),
    t('damaged row file → ERROR, no rebuild', '数据行文件损坏 → 报错，不重建'),
  ]);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.actions.length - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 230 : 640} y={10} />{/if}
      <text x={phone ? 14 : 20} y="32" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 14 : 20} y="56" class="label">{t(cur.subtitle.en, cur.subtitle.zh)}</text>
      <text x={phone ? 14 : 20} y="82" class="action">{step === 2 && phase === 4 && phone ? t('default: text · --tokenize-prompt: input_ids', '默认：text · --tokenize-prompt：input_ids') : t(current.en, current.zh)}</text>
      {#if step === 0}
        <rect x="20" y={phone ? 94 : 98} width={W - 40} height={phone ? 26 : 44} rx="12" fill="var(--panel)" stroke="var(--line)" data-trace-card />
        {#if phone}
          <text x="34" y="112" class="tag">{t(`Ch.38 · 4 success · [${BENCH_INPUT_PLAN_MS.join(',')}] ms`, `第38章 · 4 个成功 · [${BENCH_INPUT_PLAN_MS.join(',')}] ms`)}</text>
        {:else}
          <text x="34" y="120" class="small">Ch.38 Step 3 · {t('same four successful requests', '同样四个成功请求')}</text>
          <text x="34" y="138" class="mono">trace = [{BENCH_INPUT_PLAN_MS.join(', ')}] ms</text>
        {/if}
        <g data-raw-record={BENCH_SHAREGPT_RAW.id} data-raw-stage={Math.min(phase, 2)}>
          <rect x="20" y={phone ? 126 : 154} width={W - 40} height={phone ? 80 : 172} rx="12" fill="var(--panel)" stroke="var(--line)" />
          <text x="34" y={phone ? 140 : 176} class="boxtitle">{t(phone ? `PUBLIC ROW · ${BENCH_SHAREGPT_RAW.id}` : `PUBLIC SHAREGPT ROW · ${BENCH_SHAREGPT_RAW.id} · NOT X/Y`, phone ? `公开原始行 · ${BENCH_SHAREGPT_RAW.id}` : `公开 SHAREGPT 原始行 · ${BENCH_SHAREGPT_RAW.id} · 不属于 X/Y`)}</text>
          {#if phase >= 1}
            <text x="34" y={phone ? 152 : 202} class={phone ? 'tag' : 'mono'} data-raw-pair>{t(phone ? `${BENCH_SHAREGPT_RAW.entryCount} entries = ${BENCH_SHAREGPT_RAW_EXCHANGES} exchanges → keep 0,1` : `${BENCH_SHAREGPT_RAW.entryCount} entries = ${BENCH_SHAREGPT_RAW_EXCHANGES} human/GPT exchanges → keep entries 0,1`, `${BENCH_SHAREGPT_RAW.entryCount} 条消息 = ${BENCH_SHAREGPT_RAW_EXCHANGES} 轮 → 只留第 0、1 条`)}</text>
            <text x="34" y={phone ? 164 : 226} class={phone ? 'tag' : 'mono'} data-raw-prompt>{t(phone ? `human “${BENCH_SHAREGPT_RAW.promptExcerpt}” → prompt` : `human “${BENCH_SHAREGPT_RAW.promptExcerpt}” → prompt = conversations[0].value`, `human「${BENCH_SHAREGPT_RAW.promptExcerpt}」→ prompt`)}</text>
            <text x="34" y={phone ? 176 : 250} class={phone ? 'tag' : 'mono'} data-raw-output>{t(phone ? `gpt “${BENCH_SHAREGPT_RAW.outputExcerpt}” → output_len (text out)` : `gpt “${BENCH_SHAREGPT_RAW.outputExcerpt}” → reference = conversations[1].value`, `gpt「${BENCH_SHAREGPT_RAW.outputExcerpt}」→ output_len（不存原文）`)}</text>
          {/if}
          {#if phase >= 2}
            <text x="34" y={phone ? 188 : 276} class={phone ? 'tag' : 'small'} data-canonical-fields>{t(phone ? `keep prompt + 2 lengths · ${BENCH_SHAREGPT_DROPPED_ENTRIES} entries + id out` : `DatasetRow = prompt + prompt_len + output_len · reference answer → length only`, `保存 prompt + 两个长度 · ${BENCH_SHAREGPT_DROPPED_ENTRIES} 条和 id 不带出`)}</text>
            <text x="34" y={phone ? 200 : 302} class={phone ? 'tag' : 'small'} data-raw-metadata>{t(phone ? `tools: no key · language: dataset ${BENCH_SHAREGPT_RAW.datasetLanguage}` : `${BENCH_SHAREGPT_DROPPED_ENTRIES} entries + id dropped · tools: no key · language: dataset ${BENCH_SHAREGPT_RAW.datasetLanguage}`, `tools：无字段 · language：数据集标 ${BENCH_SHAREGPT_RAW.datasetLanguage}`)}</text>
          {/if}
        </g>
        {#each datasets as dataset, i}
          {@const box = panel(i)}
          {@const populated = phase >= i + 3}
          <g data-dataset={dataset.id} data-populated={populated}>
            <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="12" fill="var(--panel)" stroke={populated ? dataset.color : 'var(--line)'} />
            <rect x={box.x + 14} y={box.y + 14} width="12" height="12" rx="2" fill={dataset.color} />
            <text x={box.x + 34} y={box.y + (phone ? 12 : 25)} class="boxtitle">{phone ? dataset.id : `DATASET ${dataset.id} · CONSTRUCTED`}</text>
            {#if populated}
              {#each BENCH_REQUEST_IDS as id, j}
                <text x={box.x + (phone ? 10 : 16)} y={box.y + (phone ? 26 : 42) + j * (phone ? 14 : 26)} class="mono" data-length-row={id} in:fly={{ y: 6, duration: 300 }}>
                  {phone ? `${id} · ${dataset.inputs[j]} + ${dataset.outputs[j]}` : `${id} · ${t('input', '输入')} ${dataset.inputs[j]} + ${t('requested', '申请')} ${dataset.outputs[j]}`}
                </text>
              {/each}
              {#if phone}
                <text x={box.x + 10} y={box.y + 82} class="mono" data-pre-send-total={phase >= 5 ? dataset.total : undefined}>Σ = {dataset.inputTotal} + {dataset.outputTotal}{phase >= 5 ? ` = ${dataset.total}` : ''}</text>
              {:else}
                <text x={box.x + 16} y={box.y + 148} class="small">Σ input = {dataset.inputTotal} · Σ requested = {dataset.outputTotal}</text>
                {#if phase >= 5}<text x={box.x + 16} y={box.y + 174} class="total" data-pre-send-total={dataset.total}>Σ pre-send = {dataset.total} tokens</text>{/if}
              {/if}
            {/if}
          </g>
        {/each}
        {#if phase >= 5}
          {#if !phone}
            <rect x="20" y="536" width={W - 40} height="50" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x={W / 2} y="558" text-anchor="middle" class="total">{t('MAP · 1 lengths → 2 prompt text', '地图 · 1 长度 → 2 prompt 文本')}</text>
            <text x={W / 2} y="582" text-anchor="middle" class="small">{t('3 selected rows → 4 reported output tokens', '3 入选数据行 → 4 返回的输出 token')}</text>
          {:else}
            <text x={W / 2} y="312" text-anchor="middle" class="small">{t('1 lengths → 2 prompt → 3 rows → 4 output', '1 长度 → 2 prompt → 3 数据行 → 4 输出')}</text>
          {/if}
        {/if}
      {:else if step === 1}
        <rect x="20" y="98" width={W - 40} height={phone ? 60 : 94} rx="12" fill="var(--panel)" stroke="var(--line)" />
        <text x="34" y={phone ? 114 : 124} class="boxtitle">RANDOM · {t('constructed token-ID draws', '构造 token ID 抽取')}</text>
        <text x="34" y={phone ? 132 : 151} class="mono">input_full = {BENCH_RANDOM_INPUT_LEN} · output_full = {BENCH_RANDOM_OUTPUT_LEN}</text>
        <text x="34" y={phone ? 148 : 176} class="mono">random_range_ratio = {BENCH_RANDOM_RANGE_RATIO}</text>
        {#if phase >= 1}
          {#each [
            { name: t('INPUT LENGTH', '输入长度'), full: BENCH_RANDOM_INPUT_LEN, low: BENCH_RANDOM_INPUT_LOW, color: 'var(--accent)' },
            { name: t('OUTPUT LENGTH', '输出长度'), full: BENCH_RANDOM_OUTPUT_LEN, low: BENCH_RANDOM_OUTPUT_LOW, color: 'var(--gen)' },
          ] as range, i}
            {@const box = phone ? { x: 12 + i * 144, y: 166, w: 132, h: 74 } : { x: 20 + i * 350, y: 214, w: 330, h: 132 }}
            <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="12" fill="var(--bg)" stroke={range.color} />
            <text x={box.x + (phone ? 10 : 14)} y={box.y + (phone ? 14 : 27)} class="boxtitle">{range.name}</text>
            <text x={box.x + (phone ? 10 : 14)} y={box.y + (phone ? 30 : 57)} class="mono">{phone ? `low = ${range.full}×${BENCH_RANDOM_RANGE_RATIO} = ${range.low}` : `low = max(int(${range.full} × ${BENCH_RANDOM_RANGE_RATIO}), 1) = ${range.low}`}</text>
            <text x={box.x + (phone ? 10 : 14)} y={box.y + (phone ? 46 : 84)} class="mono">randint({range.low}, {range.full + 1})</text>
            <text x={box.x + (phone ? 10 : 14)} y={box.y + (phone ? 62 : 110)} class="total">{t('possible', '可抽')} = {range.low}…{range.full}</text>
          {/each}
        {/if}
        {#if phase >= 2}
          <rect x={phone ? 12 : 20} y={phone ? 248 : 374} width={phone ? 132 : W - 40} height={phone ? 50 : 78} rx="12" fill="var(--panel)" stroke="var(--line)" data-drawn-lengths="X" />
          {#if phone}
            <text x="22" y="260" class="mono">A({BENCH_X_INPUT_LENS[0]},{BENCH_X_OUTPUT_LENS[0]}) · B({BENCH_X_INPUT_LENS[1]},{BENCH_X_OUTPUT_LENS[1]})</text>
            <text x="22" y="274" class="mono">C({BENCH_X_INPUT_LENS[2]},{BENCH_X_OUTPUT_LENS[2]}) · D({BENCH_X_INPUT_LENS[3]},{BENCH_X_OUTPUT_LENS[3]})</text>
            <text x="22" y="288" class="mono">X = {BENCH_X_INPUT_TOTAL} + {BENCH_X_OUTPUT_TOTAL} = {BENCH_X_PRE_SEND_TOTAL}</text>
          {:else}
            <text x="34" y="400" class="mono">A({BENCH_X_INPUT_LENS[0]},{BENCH_X_OUTPUT_LENS[0]}) · B({BENCH_X_INPUT_LENS[1]},{BENCH_X_OUTPUT_LENS[1]}) · C({BENCH_X_INPUT_LENS[2]},{BENCH_X_OUTPUT_LENS[2]}) · D({BENCH_X_INPUT_LENS[3]},{BENCH_X_OUTPUT_LENS[3]})</text>
            <text x="34" y="426" class="mono">X = {BENCH_X_INPUT_TOTAL} input + {BENCH_X_OUTPUT_TOTAL} requested = {BENCH_X_PRE_SEND_TOTAL}</text>
          {/if}
        {/if}
        {#if phase >= 3}
          <rect x={phone ? 156 : 20} y={phone ? 248 : 474} width={phone ? 132 : W - 40} height={phone ? 50 : 78} rx="12" fill="var(--panel)" stroke="var(--line)" data-drawn-lengths="Y" />
          {#if phone}
            <text x="166" y="260" class="mono">ratio = 1</text>
            <text x="166" y="274" class="mono">in {'{16}'} · out {'{8}'}</text>
            <text x="166" y="288" class="total">Y = {BENCH_Y_INPUT_TOTAL} + {BENCH_Y_OUTPUT_TOTAL} = {BENCH_Y_PRE_SEND_TOTAL}</text>
          {:else}
            <text x="34" y="500" class="mono">ratio = 1 → input {'{16}'} · output {'{8}'}</text>
            <text x="34" y="526" class="total">Y = {BENCH_Y_INPUT_TOTAL} + {BENCH_Y_OUTPUT_TOTAL} = {BENCH_Y_PRE_SEND_TOTAL} tokens</text>
          {/if}
        {/if}
      {:else if step === 2}
        {#if !phone || phase < 4}<g data-tokenizer-card data-tokenizer-stage={phase === 0 ? 'setup' : 'record'}>
          <rect x="20" y="98" width={W - 40} height={phone ? 96 : 136} rx="12" fill="var(--panel)" stroke="var(--line)" />
          {#if phase === 0}
            <text x="34" y={phone ? 110 : 124} class="boxtitle">{t(phone ? 'SETUP · run_benchmark' : 'SETUP · run_benchmark → get_tokenizer', phone ? '准备 · run_benchmark' : '准备 · run_benchmark → get_tokenizer')}</text>
            <text x="34" y={phone ? 124 : 148} class={phone ? 'tag' : 'mono'} data-tokenizer-path>{t(phone ? '→ get_tokenizer → AutoTokenizer.from_pretrained' : 'AutoTokenizer.from_pretrained → tokenizer', phone ? '→ get_tokenizer → AutoTokenizer.from_pretrained' : 'AutoTokenizer.from_pretrained → tokenizer 对象')}</text>
            <text x="34" y={phone ? 138 : 172} class={phone ? 'tag' : 'small'} data-trust-boundary>{t(phone ? 'trust_remote_code=True · HF default False' : 'trust_remote_code=True · Transformers default False · no extra CLI flag', phone ? 'trust_remote_code=True · HF 默认 False' : 'trust_remote_code=True · Transformers 默认 False · 无需额外 CLI flag')}</text>
            <text x="34" y={phone ? 152 : 196} class={phone ? 'tag' : 'small'}>{t(phone ? 'no CLI flag · custom code in client' : 'custom tokenizer/config code may execute in the benchmark client, not model weights', phone ? '无需 CLI flag · 自定义代码在客户端执行' : '自定义 tokenizer/config 代码可能在 benchmark 客户端执行；这里不加载模型权重')}</text>
            {#if phone}
              <text x="34" y="166" class="tag">{t('uncaught load error', '未捕获的加载错误')}</text>
              <text x="34" y="180" class="tag" data-load-failure>{t('→ no dataset or generation requests', '→ 不构造数据集，也不发生成请求')}</text>
            {:else}
              <text x="34" y="220" class="small" data-load-failure>{t('uncaught load error → no dataset construction or generation requests', '未捕获的加载错误 → 不构造数据集，也不发生成请求')}</text>
            {/if}
          {:else if phone}
            <text x="34" y="110" class="boxtitle" data-real-encode>X/A · tokenizer.encode(prompt)</text>
            <text x="34" y="124" class="tag" data-tokenizer-path>{t('get_tokenizer → AutoTokenizer · trust=True', 'get_tokenizer → AutoTokenizer · trust=True')}</text>
            <text x="34" y="136" class="tag">{t('HF default False · uncaught load error', 'HF 默认 False · 未捕获的加载错误')}</text>
            <text x="34" y="148" class="tag" data-load-failure>{t('→ no dataset or generation requests', '→ 不构造数据集，也不发生成请求')}</text>
            <text x="34" y="160" class="tag">user: "add 2 and 3" → constructed [{BENCH_USER_TOKEN_IDS.join(',')}]</text>
            <text x="34" y="172" class="tag">{t(`constructed IDs · original assistant = ${BENCH_ORIGINAL_ASSISTANT_LEN}`, `构造 ID · 原 assistant = ${BENCH_ORIGINAL_ASSISTANT_LEN} token`)}</text>
          {:else}
            <text x="34" y="118" class="boxtitle" data-real-encode>{t('X/A · tokenizer.encode(prompt), not model weights', 'X/A · tokenizer.encode(prompt)，不是模型权重')}</text>
            <text x="34" y="136" class="mono" data-tokenizer-path>{t('run_benchmark → get_tokenizer → AutoTokenizer.from_pretrained → tokenizer', 'run_benchmark → get_tokenizer → AutoTokenizer.from_pretrained → tokenizer 对象')}</text>
            <text x="34" y="154" class="small" data-trust-boundary>{t('trust_remote_code=True · Transformers default False · no extra CLI flag', 'trust_remote_code=True · Transformers 默认 False · 无需额外 CLI flag')}</text>
            <text x="34" y="172" class="small">{t('custom tokenizer/config code may execute in the benchmark client', '自定义 tokenizer/config 代码可能在 benchmark 客户端执行')}</text>
            <text x="34" y="190" class="small" data-load-failure>{t('uncaught load error → no dataset construction or generation requests', '未捕获的加载错误 → 不构造数据集，也不发生成请求')}</text>
            <text x="34" y="208" class="mono">user: "add 2 and 3" → [{BENCH_USER_TOKEN_IDS.join(',')}]</text>
            <text x="34" y="226" class="small">{t(`constructed IDs · original assistant = ${BENCH_ORIGINAL_ASSISTANT_LEN}`, `构造 ID · 原 assistant = ${BENCH_ORIGINAL_ASSISTANT_LEN} token`)}</text>
          {/if}
        </g>{/if}
        {#if phase >= 2 && (!phone || phase < 4)}
          <rect x="20" y={phone ? 196 : 246} width={W - 40} height={phone ? 70 : 142} rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="34" y={phone ? 208 : 273} class="boxtitle">{phase >= 3 ? t(`KEEP FIRST ${BENCH_PROMPT_TARGET_LEN}`, `保留前 ${BENCH_PROMPT_TARGET_LEN} 个`) : t(`REPEAT ${BENCH_PROMPT_REPEAT_COUNT}×`, `重复 ${BENCH_PROMPT_REPEAT_COUNT} 次`)}</text>
          <text x="34" y={phone ? 222 : 299} class="mono">⌈{BENCH_PROMPT_TARGET_LEN} ÷ {BENCH_USER_TOKEN_IDS.length}⌉ = {BENCH_PROMPT_REPEAT_COUNT} → {BENCH_REPEATED_TOKEN_IDS.length} IDs</text>
          {#each BENCH_REPEATED_TOKEN_IDS as id, i}
            {@const kept = i < BENCH_PROMPT_TARGET_LEN}
            {@const x = (phone ? 27 : 96) + i * (phone ? 27 : 52)}
            <g data-repeat-index={i} data-kept={phase >= 3 ? kept : true}>
              <rect x={x} y={phone ? 232 : 320} width={phone ? 24 : 44} height={phone ? 20 : 32} rx="4" fill={phase >= 3 && !kept ? 'var(--bg)' : 'var(--accent)'} stroke={phase >= 3 && !kept ? 'var(--muted)' : 'var(--accent)'} stroke-dasharray={phase >= 3 && !kept ? '3 2' : undefined} />
              <text x={x + (phone ? 12 : 22)} y={phone ? 247 : 341} text-anchor="middle" class={phase >= 3 && !kept ? 'removed-id' : 'token-id'}>{id}</text>
            </g>
          {/each}
          {#if phase >= 3}<text x={W / 2} y={phone ? 262 : 375} text-anchor="middle" class="small" data-truncated-length={BENCH_PROMPT_TARGET_LEN}>{BENCH_PROMPT_TARGET_LEN} kept · 1 removed</text>{/if}
        {/if}
        {#if phase >= 4}
          {#if phone}
            <g data-output-card data-final-summary>
              <rect x="20" y="98" width={W - 40} height="178" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x="34" y="110" class="boxtitle">X/A · tokenizer.encode(prompt)</text>
              <text x="34" y="124" class="tag" data-tokenizer-path>run_benchmark → get_tokenizer</text>
              <text x="34" y="138" class="tag">→ AutoTokenizer.from_pretrained → tokenizer</text>
              <text x="34" y="152" class="tag" data-trust-boundary>{t('trust_remote_code=True · HF default False', 'trust_remote_code=True · HF 默认 False')}</text>
              <text x="34" y="166" class="tag">{t('no CLI flag · custom code in client', '无需 CLI flag · 自定义代码在客户端执行')}</text>
              <text x="34" y="180" class="tag">{t('uncaught load error', '未捕获的加载错误')}</text>
              <text x="34" y="194" class="tag" data-load-failure>{t('→ no dataset or generation requests', '→ 不构造数据集，也不发生成请求')}</text>
              <text x="34" y="208" class="tag">user: "add 2 and 3" → constructed [{BENCH_USER_TOKEN_IDS.join(',')}]</text>
              <text x="34" y="222" class="tag">3 IDs → repeat {BENCH_PROMPT_REPEAT_COUNT}× = {BENCH_REPEATED_TOKEN_IDS.length} IDs → {BENCH_PROMPT_TARGET_LEN} kept · 1 removed</text>
              <text x="34" y="236" class="tag">output_len = {BENCH_X_OUTPUT_LENS[0]} · original assistant {BENCH_ORIGINAL_ASSISTANT_LEN} ≠ {BENCH_X_OUTPUT_LENS[0]}</text>
              <text x="34" y="250" class="tag">Step 5 Y = 16 + 8 · X/A = 8 + 4</text>
              <text x="34" y="264" class="tag">{t('tokenizer, not weights · loads in both modes', 'tokenizer 不是权重 · 两种请求模式都加载')}</text>
            </g>
          {:else}
            <g data-output-card>
              <rect x="20" y="410" width={W - 40} height="94" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x="34" y="437" class="boxtitle">{t('THE OTHER LENGTH STAYS INDEPENDENT', '另一个长度仍独立抽取')}</text>
              <text x="34" y="464" class="mono">output_len = {BENCH_X_OUTPUT_LENS[0]} · prompt_len = {BENCH_PROMPT_TARGET_LEN}</text>
              <text x="34" y="489" class="small">{t(`original assistant ${BENCH_ORIGINAL_ASSISTANT_LEN} ≠ requested ${BENCH_X_OUTPUT_LENS[0]}`, `原 assistant ${BENCH_ORIGINAL_ASSISTANT_LEN} ≠ 申请 ${BENCH_X_OUTPUT_LENS[0]}`)}</text>
            </g>
          {/if}
        {/if}
      {:else if step === 3}
        <g data-filter-card>
          <rect x="20" y="98" width={W - 40} height={phone ? 62 : 136} rx="12" fill="var(--panel)" stroke="var(--line)" />
          <text x="34" y={phone ? 110 : 124} class="boxtitle">{t(phone ? 'CONSTRUCTED RAW ROWS · A–F' : 'CONSTRUCTED SHAREGPT SET · raw IDs stay attached', phone ? '构造原始行 · A–F' : '构造 SHAREGPT 记录集 · 保留原始行 ID')}</text>
          {#if phone}
            <text x="34" y="126" class="small">{t('raw-A→A · N = natural · O4 = output 4', 'raw-A→A · N = 原输出 · O4 = 输出 4')}</text>
          {:else}
            <text x="34" y="151" class="mono">A(1,5) · B(6,4) · C(7,4)</text>
            <text x="34" y="176" class="mono">D(4,1) · E(3,2) · F(8,2)</text>
          {/if}
          <text x="34" y={phone ? 141 : 198} class="small">{t('keep: prompt ≥ 2 · examined output ≥ 2', '保留：prompt ≥ 2 · 检查到的 output ≥ 2')}</text>
          <text x="34" y={phone ? 155 : 222} class="small">{t('prompt + examined output ≤ 10 · stop at 2', '合计 ≤ 10 · 保留两行即停')}</text>
        </g>
        {#if !phone}
          {#each sampleBranches as branch, i}
            {@const box = { x: 20 + i * 350, y: 244, w: 330, h: 284 }}
            {@const start = i === 0 ? 1 : 7}
            {#if phase >= start}
              <g data-sample-branch={branch.id}>
                <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="12" fill="var(--panel)" stroke={branch.color} />
                <text x={box.x + 14} y={box.y + 26} class="boxtitle">{branch.name}</text>
                {#each BENCH_SAMPLE_CANDIDATES as candidate, j}
                  {@const examined = branch.selection.examined.find((row) => row.id === candidate.id)}
                  {@const result = examined?.result ?? 'unchecked'}
                  {@const y = box.y + 40 + j * 27}
                  {#if phase >= start + j}
                    <rect x={box.x + 12} y={y} width={box.w - 24} height="25" rx="4" fill={result === 'keep' ? (branch.id === 'natural' ? 'var(--accent-soft)' : 'var(--gen-soft)') : result === 'unchecked' ? 'var(--bg)' : 'var(--eos-soft)'} stroke={result === 'keep' ? branch.color : result === 'unchecked' ? 'var(--line)' : 'var(--eos)'} stroke-dasharray={result === 'unchecked' ? '3 2' : undefined} />
                    <text x={box.x + 20} y={y + 17} class="mono" data-branch={branch.id} data-sample-id={candidate.id} data-raw-id={candidate.rawId} data-result={result}>
                      {candidate.rawId} → {candidate.id}({candidate.promptLen},{examined?.outputLen ?? candidate.outputLen}) · {result === 'keep' ? t('KEEP', '保留') : result === 'short' ? t('short', '太短') : result === 'over' ? t('over', '超限') : t('unchecked', '未检查')}
                    </text>
                  {/if}
                {/each}
                {#if phase >= 13}
                  <text x={box.x + 14} y={box.y + 218} class="total" data-selected={branch.selection.selected.map((row) => row.id).join(',')}>selected = {branch.selection.selected.map((row) => row.id).join(',')}</text>
                  <text x={box.x + 14} y={box.y + 242} class="mono">Σ input = {branch.totals.input} · Σ output = {branch.totals.output}</text>
                  <text x={box.x + 14} y={box.y + 266} class="total">Σ pre-send = {branch.totals.input + branch.totals.output}</text>
                {/if}
              </g>
            {/if}
          {/each}
        {:else}
          {#each BENCH_SAMPLE_CANDIDATES as candidate, j}
            {@const y = 166 + j * 14}
            <g data-result-row={candidate.id}>
              <rect x="20" y={y} width="260" height="14" rx="3" fill="var(--bg)" stroke="var(--line)" />
              <text x="26" y={y + 11} class="tag" data-mobile-raw-id={candidate.rawId}>{candidate.rawId}→{candidate.id}({candidate.promptLen},{candidate.outputLen})</text>
              {#each sampleBranches as branch, i}
                {@const examined = branch.selection.examined.find((row) => row.id === candidate.id)}
                {@const result = examined?.result ?? 'unchecked'}
                {#if phase >= (i === 0 ? 1 : 7) + j}
                  <text x={i === 0 ? 118 : 200} y={y + 11} class="mono" data-branch={branch.id} data-sample-id={candidate.id} data-raw-id={candidate.rawId} data-result={result}>
                    {i === 0 ? 'N' : 'O4'}: {result === 'keep' ? t('KEEP', '保留') : result === 'short' ? t('short', '太短') : result === 'over' ? t('over', '超限') : t('unchecked', '未检查')}
                  </text>
                {/if}
              {/each}
            </g>
          {/each}
          {#if phase >= 13}
            {#each sampleBranches as branch, i}
              <text x={26 + i * 140} y="262" class="mono" data-branch={branch.id} data-selected={branch.selection.selected.map((row) => row.id).join(',')}>{i === 0 ? 'N' : 'O4'}: {branch.selection.selected.map((row) => row.id).join(',')} = {branch.totals.input + branch.totals.output}</text>
            {/each}
            <text x="26" y="276" class="small">{t('unchecked → no DatasetRow or replay', '未检查 → 不生成 DatasetRow 或 replay')}</text>
          {/if}
        {/if}
      {:else if step === 4}
        <g data-response-config>
          <rect x="20" y="94" width={W - 40} height={phone ? 44 : 72} rx="12" fill="var(--panel)" stroke="var(--line)" />
          <text x="34" y={phone ? 106 : 112} class="boxtitle">{t(phone ? 'ratio 1 · 4/4 pass · warmup W out' : 'Y · ratio 1 · 4 / 4 success · warmup W excluded', phone ? 'ratio 1 · 4/4 成功 · 预热 W 不计入' : 'Y · ratio 1 · 4 / 4 成功 · warmup W 不计入')}</text>
          <text x="34" y={phone ? 120 : 134} class="mono">{phone ? 'Y: ' : ''}p = 16 · o = {phone ? '' : 'max_new_tokens = '}{BENCH_RANDOM_OUTPUT_LEN} · ignore_eos = false</text>
          <text x="34" y={phone ? 134 : 156} class="small">c = completion_tokens · L = E2E = done − start</text>
        </g>
        <g data-response-table>
          <rect x="20" y={phone ? 140 : 176} width={W - 40} height={phone ? 84 : 144} rx="12" fill="var(--panel)" stroke="var(--line)" />
          <text x="42" y={phone ? 156 : 196} class="boxtitle">{t('REQUEST', '请求')}</text>
          <text x={phone ? 125 : 280} y={phone ? 156 : 196} text-anchor="middle" class="boxtitle">max_new</text>
          <text x={phone ? 185 : 460} y={phone ? 156 : 196} text-anchor="middle" class="boxtitle">c</text>
          <text x={phone ? 250 : 620} y={phone ? 156 : 196} text-anchor="middle" class="boxtitle">{phone ? 'L (ms)' : 'L = E2E (ms)'}</text>
          {#each responseRows as row, i}
            <g data-response-row={row.id}>
              <rect x="30" y={phone ? 160 + i * 16 : 208 + i * 28} width={W - 60} height={phone ? 16 : 24} rx="4" fill="var(--bg)" stroke="var(--line)" />
              <text x="42" y={phone ? 172 + i * 16 : 222 + i * 28} class="mono">{row.id}</text>
              <text x={phone ? 125 : 280} y={phone ? 172 + i * 16 : 222 + i * 28} text-anchor="middle" class="mono">{row.requested}</text>
              {#if phase >= 1}
                <text x={phone ? 185 : 460} y={phone ? 172 + i * 16 : 222 + i * 28} text-anchor="middle" class="total" data-completion={row.completion} in:fly={{ y: 4, duration: 300 }}>{row.completion}</text>
                <text x={phone ? 250 : 620} y={phone ? 172 + i * 16 : 222 + i * 28} text-anchor="middle" class="total" data-latency={row.latency} in:fly={{ y: 4, duration: 300 }}>{row.latency}</text>
              {:else}
                <text x={phone ? 185 : 460} y={phone ? 172 + i * 16 : 222 + i * 28} text-anchor="middle" class="mono">?</text>
                <text x={phone ? 250 : 620} y={phone ? 172 + i * 16 : 222 + i * 28} text-anchor="middle" class="mono">?</text>
              {/if}
            </g>
          {/each}
        </g>
        {#each metricCards as card, i}
          {#if phase >= card.phase}
            <g data-metric-account={card.id} data-returned-total={card.id === 'tokens' ? BENCH_RETURNED_TOKEN_TOTAL : undefined}>
              <rect x="20" y={phone ? 226 + i * 16 : 334 + i * 28} width={W - 40} height={phone ? 14 : 24} rx="4" fill={card.id === 'tokens' ? 'var(--accent-soft)' : card.id === 'throughput' ? 'var(--gen-soft)' : 'var(--panel)'} stroke={card.color} />
              <text x={phone ? 26 : 34} y={phone ? 237 + i * 16 : 351 + i * 28} class={phone ? 'small' : 'mono'}>{card.text}</text>
            </g>
          {/if}
        {/each}
      {:else if step === 5}
        {#if !phone}<g data-cache-config>
          <rect x="20" y="96" width={W - 40} height="78" rx="12" fill="var(--panel)" stroke="var(--line)" />
          <text x="34" y="116" class="boxtitle">{t('NEW EXAMPLE', '新的构造例')} · {BENCH_GSP_NUM_GROUPS} {t('groups', '组')} × {BENCH_GSP_PROMPTS_PER_GROUP} {t('prompts each', '条 prompt')} = {BENCH_GSP_ROW_COUNT} {t('rows', '行')}</text>
          <text x="34" y="140" class="mono">output {cacheOutputLen} · GSP ratio {cacheRatio} · {t(`one conversation turn`, `一轮对话`)}</text>
          <text x="34" y="162" class="small">{cacheModel} · {cacheModelType}</text>
        </g>{/if}
        <g data-cache-key={cacheKeyName}>
          <rect x="20" y={phone ? 96 : 186} width={W - 40} height={phone ? 70 : 72} rx="12" fill="var(--panel)" stroke="var(--gen)" />
          {#if phone}
            <text x="28" y="110" class="small">{BENCH_GSP_NUM_GROUPS} × {BENCH_GSP_PROMPTS_PER_GROUP} = {BENCH_GSP_ROW_COUNT} {t('rows', '行')} · GSP ratio {cacheRatio} · {t('one turn', '一轮')}</text>
            <text x="28" y="126" class="small">{cacheModel} · {cacheModelType} · output {cacheOutputLen}</text>
            <text x="28" y="142" class="boxtitle">{cacheKeyName} · {t('SETTINGS + TOKENIZER', '设置 + TOKENIZER')}</text>
            <text x="28" y="158" class="small">{cacheKeyNote}</text>
          {:else}
            <text x="34" y="206" class="boxtitle">{cacheKeyName} · {t('SETTINGS + TOKENIZER TYPE', '设置 + TOKENIZER 类型')}</text>
            <text x="34" y="233" class="small">{phase === 8 ? t('K5 HIT · no generation', 'K5 命中 · 不再生成') : t('output in key · model name outside', '输出长度进入 key · 模型名不进入')}</text>
            <text x="34" y="251" class="small">{cacheKeyNote}</text>
          {/if}
        </g>
        <g data-memory-cache>
          <rect x={phone ? 12 : 20} y={phone ? 174 : 270} width={phone ? 132 : 330} height={phone ? 60 : 150} rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 18 : 36} y={phone ? 187 : 294} class="boxtitle">{t('MEMORY · ONE LIST', '内存 · 一份列表')}</text>
          <text x={phone ? 18 : 36} y={phone ? 201 : 318} class={phone ? 'mono' : 'small'}>{t('prompt ID choices', 'prompt 可选 ID')}</text>
          <text x={phone ? 18 : 36} y={phone ? 215 : 352} class="total" data-memory-status>{memoryState.status}</text>
          <text x={phone ? 18 : 36} y={phone ? 229 : 380} class={phone ? 'mono' : 'small'} data-memory-detail>{memoryState.detail}</text>
          {#if !phone}<text x="36" y="405" class="small">{t('a different tokenizer replaces the list', '换一个 tokenizer 就替换这份列表')}</text>{/if}
        </g>
        <g data-disk-cache>
          <rect x={phone ? 156 : 370} y={phone ? 174 : 270} width={phone ? 132 : 330} height={phone ? 60 : 150} rx="12" fill="var(--gen-soft)" stroke={phase >= 6 && phase <= 7 ? 'var(--eos)' : 'var(--gen)'} />
          <text x={phone ? 162 : 386} y={phone ? 187 : 294} class="boxtitle">{t('DISK · ROW FILE', '磁盘 · 数据行文件')}</text>
          <text x={phone ? 162 : 386} y={phone ? 201 : 318} class={phone ? 'mono' : 'small'}>{t('saved rows', '保存的数据行')}</text>
          <text x={phone ? 162 : 386} y={phone ? 215 : 352} class="total" data-disk-status>{diskState.status}</text>
          <text x={phone ? 162 : 386} y={phone ? 229 : 380} class={phone ? 'mono' : 'small'} data-disk-detail>{diskState.detail}</text>
          {#if !phone}<text x="386" y="405" class="small">~/.cache/sglang/benchmark</text>{/if}
        </g>
        <g data-cache-rules>
          <rect x="20" y={phone ? 238 : 432} width={W - 40} height={phone ? 72 : 120} rx="12" fill="var(--panel)" stroke="var(--line)" />
          {#if phase === 8}
            {#each cacheReviewLines as line, i}
              <text x={phone ? 28 : 34} y={(phone ? 249 : 450) + i * (phone ? 14 : 22)} class="mono" data-cache-review={i}>{line}</text>
            {/each}
          {:else}
            <text x={phone ? 28 : 34} y={phone ? 250 : 452} class="boxtitle">{t('RULES', '规则')}</text>
            <text x={phone ? 28 : 34} y={phone ? 264 : 476} class={phone ? 'mono' : 'small'}>{t('KEY · settings + tokenizer type', 'key · 设置 + tokenizer 类型')}</text>
            <text x={phone ? 28 : 34} y={phone ? 278 : 500} class={phone ? 'mono' : 'small'}>{t('MEMORY · new tokenizer = new list', '内存 · 新 tokenizer = 新列表')}</text>
            <text x={phone ? 28 : 34} y={phone ? 292 : 524} class={phone ? 'mono' : 'small'}>{t('ratio + turns outside key → bypass', 'ratio 和轮数不进 key → 绕过')}</text>
            <text x={phone ? 28 : 34} y={phone ? 306 : 548} class={phone ? 'mono' : 'small'}>{t('NO CHECK · model or IDs can change', '不检查 · 模型或 ID 可能已变化')}</text>
          {/if}
        </g>
      {/if}
      {#if !phone || (step !== 0 && step !== 2 && step !== 3 && step !== 4 && step !== 5)}<text x={W / 2} y={H - 34} text-anchor="middle" class="note">{t(cur.note.en, cur.note.zh)}</text>{/if}
      {#if !phone || step !== 5}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">SGLang {BENCH_SGLANG_COMMIT.slice(0, 7)} · {phone ? (step === 0 ? t('public row + constructed X/Y', '公开行 + 构造 X/Y') : t('constructed · no server run', '构造例 · 未运行服务器')) : t(cur.footnote.en, cur.footnote.zh)}</text>{/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 19px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .action { font-size: 14px; font-weight: 650; fill: var(--fg); }
  .boxtitle { font-size: 12px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .total { font-size: 13px; font-weight: 700; fill: var(--fg); }
  .note { font-size: 13px; fill: var(--fg); }
  .token-id { font-family: var(--mono); font-size: 12px; font-weight: 700; fill: var(--bg); }
  .removed-id { font-family: var(--mono); font-size: 12px; fill: var(--muted); }
  @media (min-width: 601px) { .footnote { font-size: 12px; } }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small, .note { font-size: 11px; }
    .action, .boxtitle, .total { font-size: 11px; }
    .mono { font-size: 10px; }
  }
</style>
