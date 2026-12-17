<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { BENCH_SGLANG_COMMIT, BENCH_Y_INPUT_TOTAL, BENCH_REPORTED_OUTPUT_TOTAL, BENCH_RETURNED_TOKEN_TOTAL, BENCH_WARMUP_OUTPUT_CAP, BENCH_WARMUP_OUTPUT_LEN, BENCH_WARMUP_INPUT_LEN, BENCH_WARMUP_TOTAL_TOKENS, BENCH_WARMUP_INCLUDED_REQUESTS, BENCH_WARMUP_INCLUDED_INPUT, BENCH_WARMUP_INCLUDED_OUTPUT, BENCH_WARMUP_INCLUDED_TOTAL, BENCH_GATHER_MS, BENCH_PROGRESS_CLOSE_MS, BENCH_SERVER_INFO_MS, BENCH_REPORT_DURATION_MS, BENCH_REPORT_DURATION_S, BENCH_POST_GATHER_MS, BENCH_RESPONSE_RECORDS, BENCH_ITL_SAMPLES, BENCH_ITL_TOTAL_MS, BENCH_MEAN_ITL_MS, BENCH_MEAN_TPOT_MS, BENCH_POST_FIRST_MS, BENCH_POST_FIRST_TOTAL_MS, BENCH_LAST_TEXT_POST_FIRST_MS, BENCH_MEAN_NO_DONE_TPOT_MS, BENCH_POOLED_GAP_TPOT_MS, BENCH_REQUEST_THROUGHPUT, BENCH_INPUT_THROUGHPUT, BENCH_OUTPUT_THROUGHPUT, BENCH_TOTAL_THROUGHPUT, BENCH_GATHER_ONLY_DURATION_S, BENCH_GATHER_ONLY_REQUEST_THROUGHPUT, BENCH_GATHER_ONLY_INPUT_THROUGHPUT, BENCH_GATHER_ONLY_OUTPUT_THROUGHPUT, BENCH_GATHER_ONLY_TOTAL_THROUGHPUT } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  type Localized = { en: string; zh: string };
  const L = (en: string, zh: string): Localized => ({ en, zh });
  const ms = (value: number) => value.toLocaleString('en-US');
  type StepSpec = {
    caption: string; captionZh: string; title: string; titleZh: string; mobileTitle: string; mobileTitleZh: string;
    subtitle: Localized; footnote: Localized; note: Localized; actions: readonly Localized[]; desktopH: number; phoneH: number;
  };
  const nativeA = BENCH_RESPONSE_RECORDS[0];
  const nativeB = BENCH_RESPONSE_RECORDS[1];
  const nativeC = BENCH_RESPONSE_RECORDS[2];
  const nativeD = BENCH_RESPONSE_RECORDS[3];
  const nativeTotals = BENCH_RESPONSE_RECORDS.map((record) => ({
    id: record.id,
    count: record.itlMs.length,
    sum: record.itlMs.reduce((total, value) => total + value, 0),
  }));
  const decimal = (value: number) => Number.isInteger(value) ? ms(value) : value.toFixed(2);
  const sampleList = (samples: readonly number[]) => samples.map(decimal).join(', ');
  const tpotText = (record: (typeof BENCH_RESPONSE_RECORDS)[number]) => record.tpotMs === null ? '—' : decimal(record.tpotMs);
  const meanTpotTerms = BENCH_RESPONSE_RECORDS.map(tpotText).join(' + ');
  const noDoneExactTerms = BENCH_RESPONSE_RECORDS.map((record, i) => `${BENCH_LAST_TEXT_POST_FIRST_MS[i]}/${record.outputLen - 1}`).join(' + ');
  const withDoneExactTerms = BENCH_RESPONSE_RECORDS.map((record, i) => `${BENCH_POST_FIRST_MS[i]}/${record.outputLen - 1}`).join(' + ');
  const comparisonScaleMs = Math.ceil(Math.max(BENCH_MEAN_ITL_MS, BENCH_POOLED_GAP_TPOT_MS, BENCH_MEAN_NO_DONE_TPOT_MS, BENCH_MEAN_TPOT_MS) / 10) * 10;
  const comparisonRows = [{
    key: 'pooled', label: L('ALL 20', '20 段合并'),
    cells: [
      { key: 'pooled-open', value: BENCH_MEAN_ITL_MS, shipped: true, formula: `${BENCH_ITL_TOTAL_MS}÷${BENCH_ITL_SAMPLES.length}` },
      { key: 'pooled-done', value: BENCH_POOLED_GAP_TPOT_MS, shipped: false, formula: `${ms(BENCH_POST_FIRST_TOTAL_MS)}÷${BENCH_ITL_SAMPLES.length}` },
    ],
  }, {
    key: 'response', label: L('RESPONSE', '按响应'),
    cells: [
      { key: 'response-open', value: BENCH_MEAN_NO_DONE_TPOT_MS, shipped: false, formula: '' },
      { key: 'response-done', value: BENCH_MEAN_TPOT_MS, shipped: true, formula: '' },
    ],
  }];
  const throughputRows = [
    { key: 'request', label: L('REQUESTS', '请求数'), numerator: BENCH_RESPONSE_RECORDS.length, unit: 'requests/s', phoneUnit: 'req/s' },
    { key: 'input', label: L('INPUT TOKENS', '输入 token'), numerator: BENCH_Y_INPUT_TOTAL, unit: 'tokens/s', phoneUnit: 'tok/s' },
    { key: 'output', label: L('OUTPUT TOKENS', '输出 token'), numerator: BENCH_REPORTED_OUTPUT_TOTAL, unit: 'tokens/s', phoneUnit: 'tok/s' },
    { key: 'total', label: L('TOTAL TOKENS', '总 token'), numerator: BENCH_RETURNED_TOKEN_TOTAL, unit: 'tokens/s', phoneUnit: 'tok/s' },
  ];
  const steps: StepSpec[] = [{
    caption: 'The same A–D responses can produce different reports. Warmup, the clock and averaging rules choose the numbers.',
    captionZh: '同一批 A–D 响应能算出不同报告。warmup、计时和平均方式改变报告数字。',
    title: 'Same responses, different reports', titleZh: '同一批响应，不同的报告',
    mobileTitle: 'Same responses, 3 choices', mobileTitleZh: '同一批响应，3 个口径选择',
    subtitle: L('warmup · clock · averaging', 'warmup · 计时 · 平均'),
    footnote: L('constructed responses only', '仅使用构造响应'),
    note: L(`W's ${BENCH_WARMUP_TOTAL_TOKENS} = input + output; A–D are measured separately.`, `W 的 ${BENCH_WARMUP_TOTAL_TOKENS} = 输入＋输出；A–D 单独计量。`),
    desktopH: 600, phoneH: 310,
    actions: [
      L('warmup = one practice request before measurement', 'warmup = 正式测量前的 1 个练习请求'),
      L(`W returns ${BENCH_WARMUP_TOTAL_TOKENS} tokens; it is excluded.`, `W 返回 ${BENCH_WARMUP_TOTAL_TOKENS} 个 token，被排除。`),
      L(`A–D have ${BENCH_REPORTED_OUTPUT_TOTAL} output tokens and ${BENCH_RETURNED_TOKEN_TOTAL} returned tokens.`, `A–D 有 ${BENCH_REPORTED_OUTPUT_TOTAL} 个输出 token、${BENCH_RETURNED_TOKEN_TOTAL} 个返回 token。`),
      L(`Including W wrongly gives ${BENCH_WARMUP_INCLUDED_REQUESTS} requests and ${BENCH_WARMUP_INCLUDED_TOTAL} tokens.`, `错误计入 W 会得到 ${BENCH_WARMUP_INCLUDED_REQUESTS} 个请求和 ${BENCH_WARMUP_INCLUDED_TOTAL} 个 token。`),
    ],
  }, {
    caption: `Gather ends at ${ms(BENCH_GATHER_MS)} ms. Client cleanup adds ${BENCH_POST_GATHER_MS} ms, so the report duration is ${ms(BENCH_REPORT_DURATION_MS)} ms.`,
    captionZh: `gather 在 ${ms(BENCH_GATHER_MS)} ms 收齐。客户端再花 ${BENCH_POST_GATHER_MS} ms 收尾，报告时长是 ${ms(BENCH_REPORT_DURATION_MS)} ms。`,
    title: 'The clock includes client cleanup', titleZh: '报告时钟包含客户端收尾',
    mobileTitle: 'Cleanup stays on the clock', mobileTitleZh: '收尾也计入时长',
    subtitle: L('client benchmark wall clock · not server-only generation time', '客户端 benchmark 墙钟时间 · 不是纯服务器生成时间'),
    footnote: L('constructed times · no server run', '构造的客户端时刻 · 未运行服务器'),
    note: L('', ''),
    desktopH: 600, phoneH: 310,
    actions: [
      L('The measured clock starts after warmup.', 'warmup 后，正式计时时钟开始。'),
      L(`Gather returns when D finishes at ${ms(BENCH_GATHER_MS)} ms.`, `D 在 ${ms(BENCH_GATHER_MS)} ms 完成，gather 收齐。`),
      L('The client closes progress and asks for server information.', '客户端关闭进度条，再询问服务器信息。'),
      L(`The clock stops at ${ms(BENCH_REPORT_DURATION_MS)} ms; calculation starts afterward.`, `时钟停在 ${ms(BENCH_REPORT_DURATION_MS)} ms，随后才计算报告。`),
      L(`A wrong ${BENCH_GATHER_ONLY_DURATION_S.toFixed(3)} s stop inflates all four rates.`, `错误地用 ${BENCH_GATHER_ONLY_DURATION_S.toFixed(3)} s 停表，四种速率都会变大。`),
    ],
  }, {
    caption: 'Native SGLang assigns each later event gap to its new tokens. Follow A, then B, C and D.',
    captionZh: '原生 SGLang 把后续事件间隔分给新增 token。依次看 A、B、C、D。',
    title: 'Assign gaps that add tokens', titleZh: '给新增 token 分配事件间隔',
    mobileTitle: 'ASSIGNED ITL SAMPLES', mobileTitleZh: '分配出的 ITL 样本',
    subtitle: L('stream: true · cumulative completion_tokens · no per-token arrival times', 'stream: true · completion_tokens = 已累计输出 · 看不到各 token 的到达时刻'),
    footnote: L('constructed native events · no server run', '构造的原生事件 · 未运行服务器'),
    note: L('', ''),
    desktopH: 600, phoneH: 310,
    actions: [
      L('Empty text is skipped; a1 ends the TTFT wait.', '空文本跳过；a1 结束 TTFT 等待。'),
      L(`${nativeA.itlGroups[0].atMs} ms: one event, 3 tokens · ${decimal(nativeA.itlGroups[0].samples[0])} ms assigned each.`, `${nativeA.itlGroups[0].atMs} ms：同一事件带来 3 个 token，各分得 ${decimal(nativeA.itlGroups[0].samples[0])} ms。`),
      L(`${nativeA.itlGroups[1].atMs} ms: one event, 2 tokens · ${decimal(nativeA.itlGroups[1].samples[0])} ms assigned each.`, `${nativeA.itlGroups[1].atMs} ms：同一事件带来 2 个 token，各分得 ${decimal(nativeA.itlGroups[1].samples[0])} ms。`),
      L(`${nativeA.itlGroups[2].atMs} ms: one event, 2 tokens · ${decimal(nativeA.itlGroups[2].samples[0])} ms assigned each.`, `${nativeA.itlGroups[2].atMs} ms：同一事件带来 2 个 token，各分得 ${decimal(nativeA.itlGroups[2].samples[0])} ms。`),
      L(`[DONE] adds no ITL; A's E2E is ${nativeA.latencyMs} ms.`, `[DONE] 不新增 ITL；A 的 E2E 是 ${nativeA.latencyMs} ms。`),
      L(`B assigns two ${decimal(nativeB.itlGroups[0].samples[0])} ms samples from one event.`, `B 从同一事件分得 2 段 ${decimal(nativeB.itlGroups[0].samples[0])} ms。`),
      L(`C assigns two ${decimal(nativeC.itlGroups[0].samples[0])} ms and five ${decimal(nativeC.itlGroups[1].samples[0])} ms samples from two events.`, `C 从两个事件得到 2 个 ${decimal(nativeC.itlGroups[0].samples[0])} ms 和 5 个 ${decimal(nativeC.itlGroups[1].samples[0])} ms 样本。`),
      L(`D assigns one ${decimal(nativeD.itlGroups[0].samples[0])} ms and three ${decimal(nativeD.itlGroups[1].samples[0])} ms samples from two events.`, `D 从两个事件得到 1 个 ${decimal(nativeD.itlGroups[0].samples[0])} ms 和 3 个 ${decimal(nativeD.itlGroups[1].samples[0])} ms 样本。`),
      L(`SHIPPED · all ${BENCH_ITL_SAMPLES.length} together, no [DONE]: ${BENCH_ITL_TOTAL_MS} ÷ ${BENCH_ITL_SAMPLES.length} = ${BENCH_MEAN_ITL_MS} ms.`, `正式 · ${BENCH_ITL_SAMPLES.length} 段合并，不含 [DONE]：${BENCH_ITL_TOTAL_MS}÷${BENCH_ITL_SAMPLES.length}=${BENCH_MEAN_ITL_MS} ms。`),
    ],
  }, {
    caption: `Averaging and the [DONE] tail are separate choices. SGLang reports ${BENCH_MEAN_ITL_MS} ms and ${BENCH_MEAN_TPOT_MS.toFixed(2)} ms.`,
    captionZh: `平均方式和 [DONE] 尾段是两种选择。SGLang 正式报告 ${BENCH_MEAN_ITL_MS} ms 和 ${BENCH_MEAN_TPOT_MS.toFixed(2)} ms。`,
    title: 'Two choices, four averages', titleZh: '两种选择，四个平均值',
    mobileTitle: 'Two choices, four averages', mobileTitleZh: '两种选择，四个平均值',
    subtitle: L('rows = how to average · columns = [DONE] tail', '行 = 平均方式 · 列 = 是否含 [DONE] 尾段'),
    footnote: L('constructed responses · no server run', '构造响应 · 未运行服务器'),
    note: L('Solid blue = SGLang metric · dashed orange = counterfactual arithmetic.', '蓝色实线 = SGLang 指标 · 橙色虚线 = 反事实演算。'),
    desktopH: 600, phoneH: 310,
    actions: [
      L('Done stays; E2E and TTFT join A–D.', '保留 done，补上 E2E 和 TTFT。'),
      L(`A: ${BENCH_POST_FIRST_MS[0]} ÷ 7 = ${tpotText(BENCH_RESPONSE_RECORDS[0])} ms.`, `A：${BENCH_POST_FIRST_MS[0]} ÷ 7 = ${tpotText(BENCH_RESPONSE_RECORDS[0])} ms。`),
      L(`B: ${BENCH_POST_FIRST_MS[1]} ÷ 2 = ${tpotText(BENCH_RESPONSE_RECORDS[1])} ms.`, `B：${BENCH_POST_FIRST_MS[1]} ÷ 2 = ${tpotText(BENCH_RESPONSE_RECORDS[1])} ms。`),
      L(`C: ${BENCH_POST_FIRST_MS[2]} ÷ 7 = ${tpotText(BENCH_RESPONSE_RECORDS[2])} ms.`, `C：${BENCH_POST_FIRST_MS[2]} ÷ 7 = ${tpotText(BENCH_RESPONSE_RECORDS[2])} ms。`),
      L(`D: ${BENCH_POST_FIRST_MS[3]} ÷ 4 = ${tpotText(BENCH_RESPONSE_RECORDS[3])} ms.`, `D：${BENCH_POST_FIRST_MS[3]} ÷ 4 = ${tpotText(BENCH_RESPONSE_RECORDS[3])} ms。`),
      L(`Mean the four response values: ${BENCH_MEAN_TPOT_MS.toFixed(2)} ms.`, `四个响应值取平均：${BENCH_MEAN_TPOT_MS.toFixed(2)} ms。`),
      L(`One scale: ${BENCH_MEAN_ITL_MS} / ${BENCH_POOLED_GAP_TPOT_MS} / ${BENCH_MEAN_NO_DONE_TPOT_MS.toFixed(2)} / ${BENCH_MEAN_TPOT_MS.toFixed(2)} ms.`, `同一尺：${BENCH_MEAN_ITL_MS}／${BENCH_POOLED_GAP_TPOT_MS}／${BENCH_MEAN_NO_DONE_TPOT_MS.toFixed(2)}／${BENCH_MEAN_TPOT_MS.toFixed(2)} ms。`),
    ],
  }, {
    caption: `Report shows ${BENCH_REPORT_DURATION_S.toFixed(3)} s, ${BENCH_MEAN_ITL_MS} ms ITL, ${BENCH_MEAN_TPOT_MS.toFixed(2)} ms TPOT and four rates. Constructed values describe this fixture, not model performance.`,
    captionZh: `报告保留 ${BENCH_REPORT_DURATION_S.toFixed(3)} s、${BENCH_MEAN_ITL_MS} ms ITL、${BENCH_MEAN_TPOT_MS.toFixed(2)} ms TPOT 和四种速率。构造值只描述本例，不代表模型性能。`,
    title: 'One standalone benchmark report', titleZh: '一份可独立阅读的 benchmark 报告',
    mobileTitle: 'One constructed report', mobileTitleZh: '一份构造报告',
    subtitle: L('one window · two latency means · four rates', '同一窗口 · 两种延迟均值 · 四种速率'),
    footnote: L('constructed counts · no real run', '构造计数 · 未实际运行'),
    note: L('', ''),
    desktopH: 600, phoneH: 340,
    actions: [
      L(`4 requests · ${BENCH_Y_INPUT_TOTAL} input + ${BENCH_REPORTED_OUTPUT_TOTAL} output tokens`, `4 个请求 · ${BENCH_Y_INPUT_TOTAL} 输入 + ${BENCH_REPORTED_OUTPUT_TOTAL} 输出 token`),
      L(`Requests: ${BENCH_RESPONSE_RECORDS.length} ÷ ${BENCH_REPORT_DURATION_S.toFixed(3)} = ${BENCH_REQUEST_THROUGHPUT} requests/s.`, `请求：${BENCH_RESPONSE_RECORDS.length} ÷ ${BENCH_REPORT_DURATION_S.toFixed(3)} = ${BENCH_REQUEST_THROUGHPUT} requests/s。`),
      L(`Input: ${BENCH_Y_INPUT_TOTAL} ÷ ${BENCH_REPORT_DURATION_S.toFixed(3)} = ${BENCH_INPUT_THROUGHPUT} tokens/s.`, `输入：${BENCH_Y_INPUT_TOTAL} ÷ ${BENCH_REPORT_DURATION_S.toFixed(3)} = ${BENCH_INPUT_THROUGHPUT} token/s。`),
      L(`Output: ${BENCH_REPORTED_OUTPUT_TOTAL} ÷ ${BENCH_REPORT_DURATION_S.toFixed(3)} = ${BENCH_OUTPUT_THROUGHPUT} tokens/s.`, `输出：${BENCH_REPORTED_OUTPUT_TOTAL} ÷ ${BENCH_REPORT_DURATION_S.toFixed(3)} = ${BENCH_OUTPUT_THROUGHPUT} token/s。`),
      L(`Total: ${BENCH_Y_INPUT_TOTAL} + ${BENCH_REPORTED_OUTPUT_TOTAL} = ${BENCH_RETURNED_TOKEN_TOTAL}; ÷ ${BENCH_REPORT_DURATION_S.toFixed(3)} = ${BENCH_TOTAL_THROUGHPUT} tokens/s.`, `总数：${BENCH_Y_INPUT_TOTAL} + ${BENCH_REPORTED_OUTPUT_TOTAL} = ${BENCH_RETURNED_TOKEN_TOTAL}；÷ ${BENCH_REPORT_DURATION_S.toFixed(3)} = ${BENCH_TOTAL_THROUGHPUT} token/s。`),
      L(`Summary: ${BENCH_MEAN_ITL_MS} ms ITL · ${BENCH_MEAN_TPOT_MS.toFixed(2)} ms TPOT · four rates`, `汇总：${BENCH_MEAN_ITL_MS} ms ITL · ${BENCH_MEAN_TPOT_MS.toFixed(2)} ms TPOT · 四种速率`),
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
  const warmupBox = $derived(phone ? { x: 12, y: 100, w: 276, h: 220 } : { x: 20, y: 100, w: 330, h: 290 });
  const reportBox = $derived(phone ? { x: 12, y: 340, w: 276, h: 180 } : { x: 370, y: 100, w: 330, h: 290 });
  const clockTrack = { x: 50, y: 180, w: 620, h: 30 };
  const gatherEndX = clockTrack.x + clockTrack.w * BENCH_GATHER_MS / BENCH_REPORT_DURATION_MS;
  const progressCloseX = clockTrack.x + clockTrack.w * BENCH_PROGRESS_CLOSE_MS / BENCH_REPORT_DURATION_MS;
  const clockEndX = clockTrack.x + clockTrack.w;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.actions.length - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 230 : 640} y={10} />{/if}
      <text x={phone ? 14 : 20} y="32" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 2 && phone}
        <text x="14" y="48" class="label">{t('stream: true · cumulative completion_tokens', 'stream: true · completion_tokens = 已累计输出')}</text>
        <text x="14" y="66" class="label">{t('one event timestamp · no per-token arrival times', '同一事件 1 个时刻 · 各 token 到达时刻未知')}</text>
      {:else}
        <text x={phone ? 14 : 20} y="56" class="label">{step === 1 && phone ? t('client wall clock · not server-only generation', cur.subtitle.zh) : t(cur.subtitle.en, cur.subtitle.zh)}</text>
      {/if}
      <text x={phone ? 14 : 20} y="82" class="action">{t(current.en, current.zh)}</text>
      {#if step === 0}
        {#if phone}
          <rect x="12" y="88" width="276" height="50" rx="10" fill="var(--panel)" stroke="var(--gen)" />
          <text x="26" y="103" class="boxtitle">W = {t('1 PRACTICE REQUEST · THEN MEASURE', '正式测量前的 1 个练习请求')}</text>
          <text x="26" y="119" class="mono">A: 16 in · min(8, {BENCH_WARMUP_OUTPUT_CAP}) = {BENCH_WARMUP_OUTPUT_LEN}</text>
          <g data-warmup="W" data-state={phase >= 1 ? 'excluded' : 'waiting'}>
            {#if phase >= 1}
              <text x="26" y="136" class="total">W returned = 16 + 8 = 24 · {t('EXCLUDED', '排除')}</text>
            {:else}
              <text x="26" y="136" class="mono">W · {t('waiting', '等待')}</text>
            {/if}
          </g>
          <rect x="12" y="144" width="276" height="102" rx="10" fill="var(--panel)" stroke="var(--accent)" />
          <text x="26" y="159" class="boxtitle">{t('A–D · in/out · start→first→done', 'A–D · 输入/输出 · 开始→首段→完成')}</text>
          {#each BENCH_RESPONSE_RECORDS as record, i}
            <text x="26" y={176 + i * 16} class="mono" data-fixture-row={record.id} data-state="given">{record.id} {record.inputLen}/{record.outputLen} · {record.startMs}→{record.firstTextMs}→{record.doneMs}</text>
          {/each}
          <g data-report-account data-populated={phase >= 2}>
            {#if phase >= 2}
              <text x="26" y="241" class="total">4/4 success · 64 in + 24 out = 88 returned</text>
            {:else}
              <text x="26" y="241" class="mono">{t('totals pending', '等待合计')}</text>
            {/if}
          </g>
          {#if phase >= 3}
            <rect x="12" y="252" width="276" height="32" rx="8" fill="var(--eos-soft)" stroke="var(--eos)" stroke-dasharray="4 3" data-counterfactual="warmup-included" />
            <text x="26" y="265" class="boxtitle">{t('WRONG · W INCLUDED', '错误 · 计入 W')}</text>
            <text x="26" y="279" class="mono">{BENCH_WARMUP_INCLUDED_REQUESTS} req · {BENCH_WARMUP_INCLUDED_INPUT} in + {BENCH_WARMUP_INCLUDED_OUTPUT} out = {BENCH_WARMUP_INCLUDED_TOTAL}</text>
          {/if}
        {:else}
        <rect x={warmupBox.x} y={warmupBox.y} width={warmupBox.w} height={warmupBox.h} rx="12" fill="var(--panel)" stroke="var(--gen)" />
        <rect x={warmupBox.x + 14} y={warmupBox.y + 14} width="12" height="12" rx="2" fill="var(--gen)" />
        <text x={warmupBox.x + 34} y={warmupBox.y + 25} class="boxtitle">{t('FIRST ROW A → WARMUP W', '第一条数据行 A → warmup W')}</text>
        <text x={warmupBox.x + 16} y={warmupBox.y + 61} class="mono">A · input {BENCH_WARMUP_INPUT_LEN} · requested {BENCH_WARMUP_OUTPUT_LEN}</text>
        <text x={warmupBox.x + 16} y={warmupBox.y + 90} class="mono">min({BENCH_WARMUP_OUTPUT_LEN}, {BENCH_WARMUP_OUTPUT_CAP}) = {BENCH_WARMUP_OUTPUT_LEN}</text>
        <g data-warmup="W" data-state={phase >= 1 ? 'excluded' : 'waiting'}>
          <rect x={warmupBox.x + 14} y={warmupBox.y + 112} width={warmupBox.w - 28} height={phone ? 88 : 104} rx="9" fill={phase >= 1 ? 'var(--gen-soft)' : 'var(--bg)'} stroke="var(--gen)" stroke-dasharray={phase >= 1 ? undefined : '4 3'} />
          <text x={warmupBox.x + 28} y={warmupBox.y + 140} class="boxtitle">W · default warmup = 1</text>
          {#if phase >= 1}
            <text x={warmupBox.x + 28} y={warmupBox.y + 168} class="mono">{BENCH_WARMUP_INPUT_LEN} input + {BENCH_WARMUP_OUTPUT_LEN} output = {BENCH_WARMUP_TOTAL_TOKENS}</text>
            <text x={warmupBox.x + 28} y={warmupBox.y + 196} class="total" data-warmup-excluded="true">{t('EXCLUDED FROM MEASURED OUTPUTS', '不进入正式输出集合')}</text>
          {:else}
            <text x={warmupBox.x + 28} y={warmupBox.y + 174} class="mono">{t('waiting for its response', '等待 warmup 响应')}</text>
          {/if}
        </g>
        {#if !phone}
          <text x={warmupBox.x + 16} y={warmupBox.y + 254} class="small">{t('Warmup finishes before the measured clock starts.', 'warmup 结束后，正式计时时钟才开始。')}</text>
        {/if}

        <rect x={reportBox.x} y={reportBox.y} width={reportBox.w} height={reportBox.h} rx="12" fill="var(--panel)" stroke="var(--accent)" />
        <rect x={reportBox.x + 14} y={reportBox.y + 14} width="12" height="12" rx="2" fill="var(--accent)" />
        <text x={reportBox.x + 34} y={reportBox.y + 25} class="boxtitle">{t('MEASURED FIXTURE A–D', '正式记录 A–D')}</text>
        <text x={reportBox.x + 16} y={reportBox.y + 50} class="small">{t('in/out · start→first→done (ms)', '输入/输出 · 开始→首段→完成 (ms)')}</text>
        {#each BENCH_RESPONSE_RECORDS as record, i}
          <text x={reportBox.x + 16} y={reportBox.y + 76 + i * 22} class="mono" data-fixture-row={record.id} data-state="given">{record.id} {record.inputLen}/{record.outputLen} · {record.startMs}→{record.firstTextMs}→{record.doneMs}</text>
        {/each}
        <g data-report-account data-populated={phase >= 2}>
          {#if phase >= 2}
            <text x={reportBox.x + 16} y={reportBox.y + 168} class="total">4 / 4 {t('successful', '成功')}</text>
            <text x={reportBox.x + 16} y={reportBox.y + 192} class="mono">Σ input = {BENCH_Y_INPUT_TOTAL}</text>
            <text x={reportBox.x + 16} y={reportBox.y + 216} class="mono">Σ output (A–D) = {BENCH_REPORTED_OUTPUT_TOTAL}</text>
            <text x={reportBox.x + 16} y={reportBox.y + 240} class="total" data-returned-total={BENCH_RETURNED_TOKEN_TOTAL}>Σ returned = {BENCH_RETURNED_TOKEN_TOTAL}</text>
          {:else}
            <text x={reportBox.x + 16} y={reportBox.y + 196} class="mono">{t('totals pending', '等待合计')}</text>
          {/if}
        </g>
        {#if !phone && phase >= 2}
          <text x={reportBox.x + 16} y={reportBox.y + 270} class="small">{t(`Same ${BENCH_WARMUP_TOTAL_TOKENS} · W returned vs A–D output`, `同是 ${BENCH_WARMUP_TOTAL_TOKENS}：W 计返回，A–D 计输出`)}</text>
        {/if}

        {#if phase >= 3}
          <rect x="20" y={phone ? 540 : 430} width={W - 40} height={phone ? 100 : 108} rx="12" fill="var(--eos-soft)" stroke="var(--eos)" stroke-dasharray="5 3" data-counterfactual="warmup-included" />
          <text x="34" y={phone ? 566 : 456} class="boxtitle">{t('COUNTERFACTUAL · W WRONGLY INCLUDED', '反事实 · 错误地把 W 计入')}</text>
          <text x="34" y={phone ? 592 : 484} class="mono">{BENCH_WARMUP_INCLUDED_REQUESTS} requests · {BENCH_WARMUP_INCLUDED_INPUT} input + {BENCH_WARMUP_INCLUDED_OUTPUT} output</text>
          <text x="34" y={phone ? 618 : 512} class="total">= {BENCH_WARMUP_INCLUDED_TOTAL} tokens · {t(`not the ${BENCH_RETURNED_TOKEN_TOTAL}-token report`, `不是 ${BENCH_RETURNED_TOKEN_TOTAL} token 的报告`)}</text>
        {/if}
        {/if}
      {:else if step === 1}
        {#if phone}
          <g data-clock data-state={phase === 0 ? 'running' : phase === 1 ? 'gathered' : phase === 2 ? 'cleanup' : 'stopped'}>
            <text x="24" y="98" class="small">0 ms · {t('after warmup', 'warmup 后')}</text>
          </g>
          <g data-response-record="gather" data-state={phase >= 1 ? 'complete' : 'waiting'}>
            <rect x="12" y="104" width="276" height="26" rx="7" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke="var(--accent)" stroke-dasharray={phase >= 1 ? undefined : '4 3'} />
            <text x="24" y="121" class="mono">{phase >= 1 ? `${ms(BENCH_GATHER_MS)} ms · gather · ${t('all 4 returned', '四个响应全部回来')}` : `gather · ${t('waiting for A–D', '等待 A–D')}`}</text>
          </g>
          <g data-event-row="client-cleanup" data-state={phase >= 3 ? 'complete' : phase >= 2 ? 'working' : 'waiting'}>
            <rect x="12" y="134" width="276" height="42" rx="7" fill={phase >= 2 ? 'var(--gen-soft)' : 'var(--panel)'} stroke="var(--gen)" stroke-dasharray={phase >= 2 ? undefined : '4 3'} />
            <text x="24" y="150" class="mono">{phase >= 2 ? `${ms(BENCH_PROGRESS_CLOSE_MS)} ms · ${t('progress closed', '进度条关闭')} · +${BENCH_PROGRESS_CLOSE_MS - BENCH_GATHER_MS}` : t('progress · waiting', '进度条 · 等待')}</text>
            <g data-event-row="server-info" data-state={phase >= 3 ? 'complete' : 'waiting'}>
              <text x="24" y="169" class="mono">{phase >= 3 ? `${ms(BENCH_SERVER_INFO_MS)} ms · ${t('server info answered', '服务器信息返回')} · +${BENCH_SERVER_INFO_MS - BENCH_PROGRESS_CLOSE_MS}` : t('server info · waiting', '服务器信息 · 等待')}</text>
            </g>
          </g>
          <g data-report-duration data-state={phase >= 3 ? 'stopped' : 'running'}>
            <rect x="12" y="180" width="276" height="40" rx="7" fill="var(--panel)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
            <text x="24" y="196" class="boxtitle">{phase >= 3 ? `${BENCH_REPORT_DURATION_S.toFixed(3)} s · ${ms(BENCH_GATHER_MS)}+${BENCH_PROGRESS_CLOSE_MS - BENCH_GATHER_MS}+${BENCH_SERVER_INFO_MS - BENCH_PROGRESS_CLOSE_MS}=${ms(BENCH_REPORT_DURATION_MS)} ms` : t('REPORT DURATION · RUNNING', '报告时长 · 计时中')}</text>
            <text x="24" y="215" class="small" data-calculation="after-clock" data-state={phase >= 3 ? 'after-clock' : 'waiting'}>{phase >= 3 ? `+${BENCH_POST_GATHER_MS} ms · calculate_metrics · ${t('outside', '不计入')}` : 'gather + cleanup = ?'}</text>
          </g>
          {#if phase >= 4}
            <g data-counterfactual="gather-stop" data-state="comparison">
              <rect x="12" y="224" width="276" height="66" rx="7" fill="var(--eos-soft)" stroke="var(--eos)" stroke-dasharray="4 3" />
              <text x="24" y="239" class="boxtitle">{t('WRONG STOP AT GATHER · not another report', '错误地在 gather 停表 · 不是另一份报告')}</text>
              <text x="24" y="253" class="small">{t('same 4/64/24/88 · req/in/out/total per s', '同一组 4/64/24/88 · 请求/输入/输出/总 token 每秒')}</text>
              <text x="24" y="271" class="mono">{t('official', '正式')} {BENCH_REPORT_DURATION_S.toFixed(3)} s → {decimal(BENCH_REQUEST_THROUGHPUT)}/{decimal(BENCH_INPUT_THROUGHPUT)}/{decimal(BENCH_OUTPUT_THROUGHPUT)}/{decimal(BENCH_TOTAL_THROUGHPUT)}</text>
              <text x="24" y="286" class="mono">{BENCH_GATHER_ONLY_DURATION_S.toFixed(3)} s → {decimal(BENCH_GATHER_ONLY_REQUEST_THROUGHPUT)}/{decimal(BENCH_GATHER_ONLY_INPUT_THROUGHPUT)}/{decimal(BENCH_GATHER_ONLY_OUTPUT_THROUGHPUT)}/{decimal(BENCH_GATHER_ONLY_TOTAL_THROUGHPUT)}</text>
            </g>
          {/if}
        {:else}
          <rect x="20" y="105" width="680" height="290" rx="12" fill="var(--panel)" stroke="var(--line)" />
          <text x="40" y="132" class="boxtitle">{t('ONE MEASURED CLOCK', '同一个正式计时时钟')}</text>
          <g data-clock data-state={phase === 0 ? 'running' : phase === 1 ? 'gathered' : phase === 2 ? 'cleanup' : 'stopped'}>
            <rect x={clockTrack.x} y={clockTrack.y} width={clockTrack.w} height={clockTrack.h} rx="6" fill="var(--bg)" stroke="var(--line)" />
            {#if phase >= 1}<rect x={clockTrack.x} y={clockTrack.y} width={gatherEndX - clockTrack.x} height={clockTrack.h} rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />{/if}
            {#if phase >= 2}<rect x={gatherEndX} y={clockTrack.y} width={clockEndX - gatherEndX} height={clockTrack.h} rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />{/if}
            {#if phase === 0}<text x={clockTrack.x + 12} y="201" class="small">{t('waiting for A–D', '等待 A–D')}</text>{/if}
            {#if phase === 1}<text x={clockTrack.x + 12} y="201" class="small">{t('all four responses returned', '四个响应全部回来')}</text>{/if}
            <line x1={gatherEndX} y1="170" x2={gatherEndX} y2="218" stroke="var(--accent)" />
            <line x1={progressCloseX} y1="174" x2={progressCloseX} y2="218" stroke="var(--gen)" />
            <line x1={clockEndX} y1="170" x2={clockEndX} y2="218" stroke="var(--gen)" />
            <text x={clockTrack.x} y="160" class="mono">0 ms · {t('start', '开始')}</text>
            <text x={gatherEndX - 8} y="160" text-anchor="end" class="mono">{ms(BENCH_GATHER_MS)} · gather</text>
            <text x={progressCloseX} y="240" text-anchor="middle" class="mono">{ms(BENCH_PROGRESS_CLOSE_MS)}</text>
            <text x={clockEndX} y="264" text-anchor="end" class="mono">{ms(BENCH_REPORT_DURATION_MS)} ms</text>
          </g>
          <g data-response-record="gather" data-state={phase >= 1 ? 'complete' : 'waiting'}>
            <rect x="40" y="290" width="200" height="72" rx="9" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke="var(--accent)" stroke-dasharray={phase >= 1 ? undefined : '4 3'} />
            <text x="54" y="314" class="boxtitle">{t('GATHER', 'GATHER 收齐')}</text>
            <text x="54" y="340" class="mono">{phase >= 1 ? `${ms(BENCH_GATHER_MS)} ms · ${t('all 4 returned', '四个响应回来')}` : t('waiting for A–D', '等待 A–D')}</text>
          </g>
          <g data-event-row="progress-close" data-state={phase >= 2 ? 'complete' : 'waiting'}>
            <rect x="260" y="290" width="200" height="72" rx="9" fill={phase >= 2 ? 'var(--gen-soft)' : 'var(--bg)'} stroke="var(--gen)" stroke-dasharray={phase >= 2 ? undefined : '4 3'} />
            <text x="274" y="314" class="boxtitle">{t('PROGRESS BAR', '进度条')}</text>
            <text x="274" y="340" class="mono">{phase >= 2 ? `${ms(BENCH_PROGRESS_CLOSE_MS)} ms · ${t('closed', '关闭')}` : t('waiting', '等待')}</text>
          </g>
          <g data-event-row="server-info" data-state={phase >= 3 ? 'complete' : 'waiting'}>
            <rect x="480" y="290" width="200" height="72" rx="9" fill={phase >= 3 ? 'var(--gen-soft)' : 'var(--bg)'} stroke="var(--gen)" stroke-dasharray={phase >= 3 ? undefined : '4 3'} />
            <text x="494" y="314" class="boxtitle">{t('SERVER INFO', '服务器信息')}</text>
            <text x="494" y="340" class="mono">{phase >= 3 ? `${ms(BENCH_SERVER_INFO_MS)} ms · ${t('answered', '返回')}` : t('waiting', '等待')}</text>
          </g>
          <rect x="20" y="410" width="680" height="64" rx="12" fill="var(--panel)" stroke="var(--line)" />
          <g data-report-duration data-state={phase >= 3 ? 'stopped' : 'running'}>
            <text x="40" y="433" class="boxtitle">{t(`OFFICIAL REPORT · +${BENCH_POST_GATHER_MS} ms CLEANUP`, `正式报告 · 收尾 +${BENCH_POST_GATHER_MS} ms`)}</text>
            <text x="40" y="459" class="total">{phase >= 3 ? `${ms(BENCH_GATHER_MS)} + ${BENCH_PROGRESS_CLOSE_MS - BENCH_GATHER_MS} + ${BENCH_SERVER_INFO_MS - BENCH_PROGRESS_CLOSE_MS} = ${ms(BENCH_REPORT_DURATION_MS)} ms = ${BENCH_REPORT_DURATION_S.toFixed(3)} s` : 'gather + cleanup = ?'}</text>
          </g>
          <g data-calculation="report-calculator" data-state={phase >= 3 ? 'after-clock' : 'waiting'}>
            <text x="480" y="433" class="boxtitle">calculate_metrics</text>
            <text x="480" y="459" class="small">{phase >= 3 ? t(`outside ${BENCH_REPORT_DURATION_S.toFixed(3)} s`, `不进入 ${BENCH_REPORT_DURATION_S.toFixed(3)} s`) : t('waits for the clock', '等待时钟停止')}</text>
          </g>
          {#if phase >= 4}
            <g data-counterfactual="gather-stop" data-state="comparison">
              <rect x="20" y="486" width="680" height="82" rx="12" fill="var(--eos-soft)" stroke="var(--eos)" stroke-dasharray="5 3" />
              <text x="40" y="508" class="boxtitle">{t('WRONG STOP AT GATHER · comparison, not another report', '错误地在 gather 停表 · 只是对照，不是另一份报告')}</text>
              <text x="40" y="530" class="small">{t('same totals · 4 / 64 / 24 / 88 (=64+24) · req/input/output/total per s', '同一组合计 · 4 / 64 / 24 / 88（=64+24）· 请求/输入/输出/总 token 每秒')}</text>
              <text x="40" y="554" class="mono">{t('official', '正式')} {BENCH_REPORT_DURATION_S.toFixed(3)} s → {decimal(BENCH_REQUEST_THROUGHPUT)} / {decimal(BENCH_INPUT_THROUGHPUT)} / {decimal(BENCH_OUTPUT_THROUGHPUT)} / {decimal(BENCH_TOTAL_THROUGHPUT)}</text>
              <text x="360" y="554" class="mono">{BENCH_GATHER_ONLY_DURATION_S.toFixed(3)} s → {decimal(BENCH_GATHER_ONLY_REQUEST_THROUGHPUT)} / {decimal(BENCH_GATHER_ONLY_INPUT_THROUGHPUT)} / {decimal(BENCH_GATHER_ONLY_OUTPUT_THROUGHPUT)} / {decimal(BENCH_GATHER_ONLY_TOTAL_THROUGHPUT)}</text>
            </g>
          {/if}
        {/if}
      {:else if step === 2}
        {#if phone}
          <text x="24" y="106" class="small">A /generate · {nativeA.startMs}→{nativeA.events[0].atMs}:"" {t('skip', '跳过')}→{nativeA.firstTextMs}:{nativeA.events[1].text}(1) · TTFT {nativeA.ttftMs}</text>
          {#each nativeA.itlGroups as group, i}
            <g data-itl-sample={i} data-state={phase >= i + 1 ? 'visible' : 'waiting'}>
              <text x="24" y={122 + i * 16} class={phase >= i + 1 ? 'total' : 'small'}>{group.atMs}:{group.text}({group.completionTokens}) · {t('one event', '同一事件')}{#if phase >= i + 1} · {group.gapMs}÷{group.newTokens}={decimal(group.samples[0])}×{group.newTokens}{/if}</text>
            </g>
          {/each}
          <g data-response-record="native-done" data-state={phase >= 4 ? 'complete' : 'waiting'}>
            <text x="24" y="170" class={phase >= 4 ? 'total' : 'small'}>{nativeA.doneMs}[DONE]={t('end', '结束')} · {phase >= 4 ? `E2E=${nativeA.doneMs}−${nativeA.startMs}=${nativeA.latencyMs} ms` : t('E2E waiting', '等待 E2E')}</text>
          </g>
          <g data-event-row="raw-B" data-state={phase >= 5 ? 'complete' : 'waiting'}>
            <text x="24" y="186" class="small">B {nativeB.events[0].atMs}(1)→{nativeB.events[1].atMs}(3)→{nativeB.events[2].atMs}[DONE]</text>
            <text x="24" y="202" class={phase >= 5 ? 'total' : 'small'}>{phase >= 5 ? `${nativeB.itlGroups[0].gapMs}÷${nativeB.itlGroups[0].newTokens}=${decimal(nativeB.itlGroups[0].samples[0])}×${nativeB.itlGroups[0].newTokens}` : t('ITL waiting', '等待 ITL')}</text>
          </g>
          <g data-event-row="raw-C" data-state={phase >= 6 ? 'complete' : 'waiting'}>
            <text x="24" y="218" class="small">C {nativeC.events[0].atMs}(1)→{nativeC.events[1].atMs}(3)→{nativeC.events[2].atMs}(8)→{nativeC.events[3].atMs}[DONE]</text>
            <text x="24" y="234" class={phase >= 6 ? 'total' : 'small'}>{phase >= 6 ? `${nativeC.itlGroups[0].gapMs}÷${nativeC.itlGroups[0].newTokens}=${decimal(nativeC.itlGroups[0].samples[0])}×${nativeC.itlGroups[0].newTokens} · ${nativeC.itlGroups[1].gapMs}÷${nativeC.itlGroups[1].newTokens}=${decimal(nativeC.itlGroups[1].samples[0])}×${nativeC.itlGroups[1].newTokens}` : t('ITL waiting', '等待 ITL')}</text>
          </g>
          <g data-event-row="raw-D" data-state={phase >= 7 ? 'complete' : 'waiting'}>
            <text x="24" y="250" class="small">D {nativeD.events[0].atMs}(1)→{nativeD.events[1].atMs}(2)→{nativeD.events[2].atMs}(5)→{nativeD.events[3].atMs}[DONE]</text>
            <text x="24" y="266" class={phase >= 7 ? 'total' : 'small'}>{phase >= 7 ? `${nativeD.itlGroups[0].gapMs}÷${nativeD.itlGroups[0].newTokens}=${decimal(nativeD.itlGroups[0].samples[0])} · ${nativeD.itlGroups[1].gapMs}÷${nativeD.itlGroups[1].newTokens}=${decimal(nativeD.itlGroups[1].samples[0])}×${nativeD.itlGroups[1].newTokens}` : t('ITL waiting', '等待 ITL')}</text>
          </g>
          <g data-rate="mean-itl" data-state={phase >= 8 ? 'after-clock' : 'waiting'}>
            <text x="24" y="284" class={phase >= 8 ? 'total' : 'small'}>{phase >= 8 ? `${ms(BENCH_REPORT_DURATION_MS)} ms → ${BENCH_ITL_SAMPLES.length} gaps · no DONE · ${BENCH_ITL_TOTAL_MS}/${BENCH_ITL_SAMPLES.length}=${BENCH_MEAN_ITL_MS} ms` : t('report waiting', '等待报告')}</text>
          </g>
        {:else}
          <rect x="20" y="105" width="430" height="365" rx="12" fill="var(--panel)" stroke="var(--line)" />
          <text x="40" y="132" class="boxtitle">A · SGLANG /generate · stream: true · start {nativeA.startMs} ms</text>
          <text x="40" y="154" class="small">ITL = neighboring-token gap · Ch. 1 Step 2</text>
          <rect x="40" y="166" width="390" height="66" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="52" y="185" class="mono">{nativeA.events[0].atMs} ms · text="" → {t('skip', '跳过')}</text>
          <text x="52" y="204" class="mono">{nativeA.firstTextMs} ms · {nativeA.events[1].text} · completion_tokens = {nativeA.events[1].completionTokens}</text>
          <text x="52" y="224" class="small">{t('first text', '首段文本')} · TTFT = {nativeA.firstTextMs} − {nativeA.startMs} = {nativeA.ttftMs} ms · {t('not ITL', '不算 ITL')}</text>
          {#each nativeA.itlGroups as group, i}
            <g data-event-row={`itl-${i}`} data-state={phase >= i + 1 ? 'complete' : 'waiting'}>
              <rect x="40" y={242 + i * 62} width="390" height="54" rx="8" fill={phase >= i + 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke="var(--accent)" stroke-dasharray={phase >= i + 1 ? undefined : '4 3'} />
              {#if phase >= i + 1}
                <text x="52" y={262 + i * 62} class="mono">{group.atMs} ms · {group.text} · {group.completionTokens - group.newTokens} → {group.completionTokens} tokens</text>
                <text x="52" y={284 + i * 62} class="mono">{t(`1 event · ${group.newTokens} new · ${group.atMs}−${group.previousTextMs}=${group.gapMs} · ÷${group.newTokens}=${decimal(group.samples[0])} assigned`, `同一事件 · 新增 ${group.newTokens} · ${group.atMs}−${group.previousTextMs}=${group.gapMs} · ÷${group.newTokens}=${decimal(group.samples[0])}`)}</text>
              {:else}
                <text x="52" y={274 + i * 62} class="small">{t('waiting for the next text event', '等待下一段文本事件')}</text>
              {/if}
            </g>
          {/each}
          <g data-response-record="native-done" data-state={phase >= 4 ? 'complete' : 'waiting'}>
            <rect x="40" y="426" width="390" height="36" rx="7" fill="var(--bg)" stroke="var(--line)" />
            <text x="52" y="440" class="mono">{phase >= 4 ? `${nativeA.doneMs} ms · [DONE] = ${t('stream finished', '流结束')} · ${t('no ITL', '无 ITL')}` : t('[DONE] · waiting', '[DONE] · 等待')}</text>
            {#if phase >= 4}<text x="52" y="456" class="small">E2E = {nativeA.doneMs}−{nativeA.startMs} = {nativeA.latencyMs} ms</text>{/if}
          </g>

          <rect x="470" y="105" width="230" height="365" rx="12" fill="var(--panel)" stroke="var(--accent)" />
          <text x="490" y="132" class="boxtitle">A · ASSIGNED ITL SAMPLES</text>
          <text x="490" y="154" class="small">{t('one event, several samples', '一个事件可带来多段样本')}</text>
          {#each nativeA.itlGroups as group, i}
            <g data-itl-sample={i} data-state={phase >= i + 1 ? 'visible' : 'waiting'}>
              {#if phase >= i + 1}
                <text x="490" y={190 + i * 70} class="mono">{group.atMs} ms · {t(`1 event · ${group.newTokens} new`, `同一事件 · 新增 ${group.newTokens}`)}</text>
                <text x="490" y={216 + i * 70} class="total">[{sampleList(group.samples)}] ms</text>
              {/if}
            </g>
          {/each}
          {#if phase >= 3}
            <text x="490" y="414" class="boxtitle">A · {nativeA.itlMs.length} samples</text>
            <text x="490" y="440" class="total">Σ ITL = {nativeTotals[0].sum} ms</text>
          {/if}

          <g data-rate="mean-itl" data-state={phase >= 8 ? 'after-clock' : 'waiting'}>
            <text x="40" y="490" class={phase >= 8 ? 'total' : 'small'}>{phase >= 8 ? `calculate_metrics after ${ms(BENCH_REPORT_DURATION_MS)} ms · ALL ${nativeTotals.map((row) => row.count).join('+')}=${BENCH_ITL_SAMPLES.length} TOGETHER · no [DONE] tail · ${BENCH_ITL_TOTAL_MS}÷${BENCH_ITL_SAMPLES.length}=${BENCH_MEAN_ITL_MS} ms` : `calculate_metrics after ${ms(BENCH_REPORT_DURATION_MS)} ms · ${t('waiting for all four ITL lists', '等待四个 ITL 列表')}`}</text>
          </g>
          <g data-event-row="raw-B" data-state={phase >= 5 ? 'complete' : 'waiting'}>
            <text x="40" y="515" class="small">B {nativeB.events[0].atMs}(1)→{nativeB.events[1].atMs}(3)</text>
            <text x="40" y="535" class="small">{nativeB.events[2].atMs}[DONE]</text>
            <text x="40" y="555" class={phase >= 5 ? 'total' : 'small'}>{phase >= 5 ? `${nativeB.itlGroups[0].gapMs}÷${nativeB.itlGroups[0].newTokens}=${decimal(nativeB.itlGroups[0].samples[0])}×${nativeB.itlGroups[0].newTokens}` : t('ITL waiting', '等待 ITL')}</text>
          </g>
          <g data-event-row="raw-C" data-state={phase >= 6 ? 'complete' : 'waiting'}>
            <text x="270" y="515" class="small">C {nativeC.events[0].atMs}(1)→{nativeC.events[1].atMs}(3)</text>
            <text x="270" y="535" class="small">{nativeC.events[2].atMs}(8)→{nativeC.events[3].atMs}[DONE]</text>
            <text x="270" y="555" class={phase >= 6 ? 'total' : 'small'}>{phase >= 6 ? `${nativeC.itlGroups[0].gapMs}÷${nativeC.itlGroups[0].newTokens}=${decimal(nativeC.itlGroups[0].samples[0])}×${nativeC.itlGroups[0].newTokens} · ${nativeC.itlGroups[1].gapMs}÷${nativeC.itlGroups[1].newTokens}=${decimal(nativeC.itlGroups[1].samples[0])}×${nativeC.itlGroups[1].newTokens}` : t('ITL waiting', '等待 ITL')}</text>
          </g>
          <g data-event-row="raw-D" data-state={phase >= 7 ? 'complete' : 'waiting'}>
            <text x="500" y="515" class="small">D {nativeD.events[0].atMs}(1)→{nativeD.events[1].atMs}(2)</text>
            <text x="500" y="535" class="small">{nativeD.events[2].atMs}(5)→{nativeD.events[3].atMs}[DONE]</text>
            <text x="500" y="555" class={phase >= 7 ? 'total' : 'small'}>{phase >= 7 ? `${nativeD.itlGroups[0].gapMs}÷${nativeD.itlGroups[0].newTokens}=${decimal(nativeD.itlGroups[0].samples[0])} · ${nativeD.itlGroups[1].gapMs}÷${nativeD.itlGroups[1].newTokens}=${decimal(nativeD.itlGroups[1].samples[0])}×${nativeD.itlGroups[1].newTokens}` : t('ITL waiting', '等待 ITL')}</text>
          </g>
        {/if}
      {:else if step === 3}
        {#if phase < 6}
        {#if phone}
          <text x="24" y="96" class="small">TPOT = (E2E − TTFT) ÷ (output tokens − 1)</text>
          <text x="24" y="112" class="small">{t('[DONE] tail included', '含 [DONE] 尾段')} · 4 / 4 {t('successful', '成功')}</text>
          {#each BENCH_RESPONSE_RECORDS as record, i}
            <g data-tpot-sample={record.id} data-state={phase > i ? 'complete' : 'waiting'} data-value={tpotText(record)}>
              <rect x="4" y={118 + i * 30} width="292" height="30" rx="6" fill={phase > i ? 'var(--accent-soft)' : 'var(--panel)'} stroke="var(--accent)" stroke-dasharray={phase > i ? undefined : '4 3'} />
              <text x="14" y={128 + i * 30} class="mono">{record.id} · done {record.doneMs} · E2E {record.latencyMs} · TTFT {record.ttftMs} · output {record.outputLen}</text>
              {#if phase > i}
                <text x="14" y={143 + i * 30} class="mono">TPOT {BENCH_POST_FIRST_MS[i]} ÷ {record.outputLen - 1} = {tpotText(record)} ms</text>
              {:else}
                <text x="14" y={143 + i * 30} class="small">TPOT · {t('waiting', '等待')}</text>
              {/if}
            </g>
          {/each}
          <g data-rate="mean-tpot" data-state={phase >= 5 ? 'after-clock' : 'waiting'}>
            <rect x="12" y="244" width="276" height="44" rx="7" fill="var(--panel)" stroke={phase >= 5 ? 'var(--accent)' : 'var(--line)'} />
            <text x="24" y="255" class="small">{t(`REPORT · after ${ms(BENCH_REPORT_DURATION_MS)} ms · not ITL ${BENCH_MEAN_ITL_MS} ms`, `报告 · ${ms(BENCH_REPORT_DURATION_MS)} ms 后 · 不是 ITL ${BENCH_MEAN_ITL_MS} ms`)}</text>
            {#if phase >= 5}
              <text x="24" y="270" class="mono">({meanTpotTerms}) ÷ 4</text>
              <text x="24" y="285" class="total">= {BENCH_MEAN_TPOT_MS.toFixed(2)} ms · 4 {t('responses', '个响应')}</text>
            {:else}
              <text x="24" y="278" class="small">{t('waiting for four TPOT values', '等待四个 TPOT 值')}</text>
            {/if}
          </g>
        {:else}
          <rect x="20" y="96" width="680" height="54" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="40" y="119" class="boxtitle">TPOT = (E2E − TTFT) ÷ (output tokens − 1)</text>
          <text x="40" y="140" class="small">{t('[DONE] tail included', '含 [DONE] 尾段')} · 4 / 4 {t('successful', '成功')} · {t('one TPOT per response', '每个响应一个 TPOT')}</text>
          {#each BENCH_RESPONSE_RECORDS as record, i}
            <g data-tpot-sample={record.id} data-state={phase > i ? 'complete' : 'waiting'} data-value={tpotText(record)}>
              <rect x={20 + (i % 2) * 350} y={170 + Math.floor(i / 2) * 122} width="330" height="104" rx="10" fill={phase > i ? 'var(--accent-soft)' : 'var(--panel)'} stroke="var(--accent)" stroke-dasharray={phase > i ? undefined : '4 3'} />
              <text x={36 + (i % 2) * 350} y={192 + Math.floor(i / 2) * 122} class="boxtitle">{record.id} · done {record.doneMs} ms · output {record.outputLen}</text>
              <text x={36 + (i % 2) * 350} y={217 + Math.floor(i / 2) * 122} class="mono">E2E {record.latencyMs} − TTFT {record.ttftMs} = {BENCH_POST_FIRST_MS[i]} ms</text>
              {#if phase > i}
                <text x={36 + (i % 2) * 350} y={246 + Math.floor(i / 2) * 122} class="total">TPOT = {BENCH_POST_FIRST_MS[i]} ÷ {record.outputLen - 1} = {tpotText(record)} ms</text>
              {:else}
                <text x={36 + (i % 2) * 350} y={244 + Math.floor(i / 2) * 122} class="small">TPOT · {t('waiting', '等待')}</text>
              {/if}
            </g>
          {/each}
          <g data-rate="mean-tpot" data-state={phase >= 5 ? 'after-clock' : 'waiting'}>
            <rect x="20" y="430" width="680" height="100" rx="10" fill="var(--panel)" stroke={phase >= 5 ? 'var(--accent)' : 'var(--line)'} />
            <text x="40" y="453" class="small">{t(`REPORT · calculate_metrics after ${ms(BENCH_REPORT_DURATION_MS)} ms`, `报告 · ${ms(BENCH_REPORT_DURATION_MS)} ms 后运行 calculate_metrics`)}</text>
            {#if phase >= 5}
              <text x="40" y="482" class="total">({meanTpotTerms}) ÷ 4 = {BENCH_MEAN_TPOT_MS.toFixed(2)} ms</text>
              <text x="40" y="510" class="small">{t(`Mean of four response values · not the ${BENCH_MEAN_ITL_MS} ms mean ITL`, `四个响应值的平均 · 不是 ${BENCH_MEAN_ITL_MS} ms 的平均 ITL`)}</text>
            {:else}
              <text x="40" y="488" class="small">{t('waiting for four TPOT values', '等待四个 TPOT 值')}</text>
            {/if}
          </g>
        {/if}
        {:else}
          <g data-rate="mean-tpot" data-state="after-clock">
            <rect x={phone ? 12 : 20} y="96" width={phone ? 276 : 680} height={phone ? 198 : 444} rx="10" fill="var(--panel)" stroke="var(--line)" />
            <text x={phone ? 24 : 40} y={phone ? 106 : 120} class="boxtitle">{phone ? `calculate_metrics ${t('after', '之后')} ${ms(BENCH_REPORT_DURATION_MS)} ms` : `calculate_metrics ${t('after', '之后')} ${ms(BENCH_REPORT_DURATION_MS)} ms · 0–${comparisonScaleMs} ms ${t('shared scale', '共用尺')}`}</text>
            <text x={phone ? 24 : 40} y={phone ? 122 : 144} class="small">{phone ? `0–${comparisonScaleMs} ms · ${t('solid=SGLang · dashed=counterfactual', '实线=SGLang · 虚线=反事实')}` : t('solid = SGLang · dashed = counterfactual', '实线 = SGLang · 虚线 = 反事实')}</text>
            <text x={phone ? 86 : 176} y={phone ? 138 : 180} class="boxtitle">{t('NO [DONE]', '不含 [DONE]')}</text>
            <text x={phone ? 190 : 440} y={phone ? 138 : 180} class="boxtitle">{t('WITH [DONE]', '含 [DONE]')}</text>
            {#each comparisonRows as row, rowIndex}
              <text x={phone ? 24 : 36} y={phone ? 153 + rowIndex * 37 : 216 + rowIndex * 76} class="small">{t(row.label.en, row.label.zh)}</text>
              {#each row.cells as cell, cellIndex}
                <g data-mean-comparison={cell.key} data-state={cell.shipped ? 'shipped' : 'counterfactual'} data-value={cell.value} data-scale={comparisonScaleMs} data-track-width={phone ? 90 : 240} data-bar-width={(phone ? 90 : 240) * cell.value / comparisonScaleMs}>
                  <text x={phone ? 86 + cellIndex * 104 : 176 + cellIndex * 264} y={phone ? 153 + rowIndex * 37 : 216 + rowIndex * 76} class="total">{decimal(cell.value)} ms</text>
                  <rect x={phone ? 86 + cellIndex * 104 : 176 + cellIndex * 264} y={phone ? 161 + rowIndex * 37 : 226 + rowIndex * 76} width={phone ? 90 : 240} height={phone ? 6 : 10} rx="3" fill="var(--bg)" stroke="var(--line)" />
                  <rect x={phone ? 86 + cellIndex * 104 : 176 + cellIndex * 264} y={phone ? 161 + rowIndex * 37 : 226 + rowIndex * 76} width={(phone ? 90 : 240) * cell.value / comparisonScaleMs} height={phone ? 6 : 10} rx="3" fill={cell.shipped ? 'var(--accent-soft)' : 'var(--eos-soft)'} stroke={cell.shipped ? 'var(--accent)' : 'var(--eos)'} stroke-dasharray={cell.shipped ? undefined : '4 3'} />
                  <text x={phone ? 86 + cellIndex * 104 : 176 + cellIndex * 264} y={phone ? 174 + rowIndex * 37 : 248 + rowIndex * 76} class="small">{cell.formula || t('4 values', '4 个值')}{cell.key === 'pooled-done' || cell.key === 'response-open' ? t('·what-if', '·反事实') : ''}</text>
                </g>
              {/each}
            {/each}
            <text x={phone ? 24 : 40} y={phone ? 225 : 360} class="small">({noDoneExactTerms}) ÷ 4</text>
            <text x={phone ? 24 : 40} y={phone ? 238 : 384} class="total">{t('no [DONE]', '不含 [DONE]')} = {BENCH_MEAN_NO_DONE_TPOT_MS.toFixed(2)} ms · {t('counterfactual', '反事实')}</text>
            <text x={phone ? 24 : 40} y={phone ? 251 : 412} class="small">({withDoneExactTerms}) ÷ 4</text>
            <text x={phone ? 24 : 40} y={phone ? 264 : 436} class="total">{t('with [DONE]', '含 [DONE]')} = {BENCH_MEAN_TPOT_MS.toFixed(2)} ms · SGLang mean TPOT</text>
            <text x={phone ? 24 : 40} y={phone ? 277 : 474} class="mono">A {tpotText(nativeA)} · B {tpotText(nativeB)} · C {tpotText(nativeC)} · D {tpotText(nativeD)} ms</text>
            {#if !phone}
              <text x="40" y="504" class="small">{t('57, 64.29 = counterfactual · not SGLang metrics', '57、64.29 = 反事实，不是 SGLang 指标')}</text>
              <text x="40" y="526" class="small">{t(`Every bar track spans 0–${comparisonScaleMs} ms; lengths use value ÷ ${comparisonScaleMs}.`, `每条轨道都是 0–${comparisonScaleMs} ms；长度 = 数值 ÷ ${comparisonScaleMs}。`)}</text>
            {/if}
          </g>
        {/if}
      {:else if step === 4}
        {#if phone}
          {#if phase < 5}
            <rect x="12" y="90" width="276" height="44" rx="7" fill="var(--panel)" stroke="var(--line)" />
            <text x="24" y="105" class="boxtitle">{BENCH_REPORT_DURATION_S.toFixed(3)} s · {t('divide by this window', '同除以这段窗口')}</text>
            <text x="24" y="125" class="small">4 / 4 {t('successful', '成功')} · W {t('excluded', '排除')}</text>
            <g data-throughput-account data-state="ready">
              <rect x="12" y="140" width="276" height="44" rx="7" fill="var(--panel)" stroke="var(--line)" />
              <text x="24" y="154" class="mono">{BENCH_Y_INPUT_TOTAL} input + {BENCH_REPORTED_OUTPUT_TOTAL} output = {BENCH_RETURNED_TOKEN_TOTAL} returned</text>
              <text x="24" y="174" class="small">A–D · Ch. 39 Step 5</text>
            </g>
            {#each throughputRows as row, i}
              <g data-throughput-rate={row.key} data-state={phase > i ? 'complete' : 'waiting'} data-numerator={row.numerator} data-value={phase > i ? row.numerator / BENCH_REPORT_DURATION_S : undefined}>
                <rect x={4 + (i % 2) * 150} y={192 + Math.floor(i / 2) * 40} width="142" height="34" rx="6" fill={phase > i ? 'var(--accent-soft)' : 'var(--panel)'} stroke="var(--accent)" stroke-dasharray={phase > i ? undefined : '4 3'} />
                <text x={14 + (i % 2) * 150} y={204 + Math.floor(i / 2) * 40} class="small">{t(row.label.en, row.label.zh)}</text>
                <text x={14 + (i % 2) * 150} y={220 + Math.floor(i / 2) * 40} class="mono">{phase > i ? `${row.numerator}÷${BENCH_REPORT_DURATION_S}=${row.numerator / BENCH_REPORT_DURATION_S} ${row.phoneUnit}` : t('waiting', '等待')}</text>
              </g>
            {/each}
            <g data-report-handoff data-state="waiting">
              <rect x="12" y="274" width="276" height="38" rx="7" fill="var(--panel)" stroke="var(--line)" />
              <text x="24" y="288" class="small">{t('REPORT · waiting for four rates', '报告 · 等待四种速率')}</text>
              <text x="24" y="305" class="mono">calculate_metrics</text>
            </g>
          {:else}
            <g data-report-handoff data-state="ready">
              <rect x="12" y="90" width="276" height="226" rx="7" fill="var(--panel)" stroke="var(--accent)" />
              <text x="24" y="106" class="boxtitle">{t('REPORT · constructed values', '报告 · 构造值')}</text>
              <text x="24" y="124" class="small">{BENCH_REPORT_DURATION_S.toFixed(3)} s · 4 / 4 {t('success', '成功')} · W {t('excluded', '排除')}</text>
              <text x="24" y="142" class="small">mean ITL {BENCH_MEAN_ITL_MS} ms · mean TPOT {BENCH_MEAN_TPOT_MS.toFixed(2)} ms</text>
              <text x="24" y="160" class="mono">4 req · {BENCH_Y_INPUT_TOTAL} in + {BENCH_REPORTED_OUTPUT_TOTAL} out = {BENCH_RETURNED_TOKEN_TOTAL} returned</text>
              {#each throughputRows as row, i}
                <g data-throughput-rate={row.key} data-state="complete" data-numerator={row.numerator} data-value={row.numerator / BENCH_REPORT_DURATION_S}>
                  <text x="24" y={180 + i * 20} class="mono">{t(row.label.en, row.label.zh)} {row.numerator}÷{BENCH_REPORT_DURATION_S}={row.numerator / BENCH_REPORT_DURATION_S} {row.phoneUnit}</text>
                </g>
              {/each}
              <text x="24" y="260" class="small">{t('output throughput = generation speed', '输出吞吐 = 生成速度')}</text>
              <text x="24" y="276" class="small">{t('total throughput = input + output tokens', '总吞吐 = 输入 + 输出 token')}</text>
              <text x="24" y="292" class="small">calculate_metrics → Ch. 14 Step 7 {t('record schema', '记录格式')}</text>
              <text x="24" y="308" class="small">{t('constructed values · not model performance', '构造值 · 不代表模型性能')}</text>
            </g>
          {/if}
        {:else}
          <rect x="20" y="96" width="680" height="68" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="40" y="120" class="boxtitle">{t('ONE MEASURED WINDOW', '同一个测量窗口')} · 0 → {ms(BENCH_REPORT_DURATION_MS)} ms</text>
          <text x="40" y="145" class="mono">4 / 4 {t('successful', '成功')} · {t('no failed rows', '没有失败行')} · warmup W {t('excluded', '排除')}</text>
          <g data-throughput-account data-state="ready">
            <rect x="20" y="184" width="200" height="230" rx="10" fill="var(--panel)" stroke="var(--line)" />
            <text x="36" y="209" class="boxtitle">{t('TOTALS TO DIVIDE', '要除的合计')}</text>
            <text x="36" y="238" class="mono">A · B · C · D</text>
            <text x="36" y="268" class="total">4 {t('requests', '个请求')}</text>
            <text x="36" y="296" class="mono">{BENCH_Y_INPUT_TOTAL} {t('input tokens', '输入 token')}</text>
            <text x="36" y="322" class="mono">{BENCH_REPORTED_OUTPUT_TOTAL} {t('output tokens', '输出 token')}</text>
            <text x="36" y="354" class="total">{BENCH_Y_INPUT_TOTAL} + {BENCH_REPORTED_OUTPUT_TOTAL} = {BENCH_RETURNED_TOKEN_TOTAL}</text>
            <text x="36" y="378" class="small">{t('returned tokens', '返回 token')}</text>
            <text x="36" y="401" class="small">Ch. 39 Step 5</text>
          </g>
          {#each throughputRows as row, i}
            <g data-throughput-rate={row.key} data-state={phase > i ? 'complete' : 'waiting'} data-numerator={row.numerator} data-value={phase > i ? row.numerator / BENCH_REPORT_DURATION_S : undefined}>
              <rect x={240 + (i % 2) * 240} y={184 + Math.floor(i / 2) * 122} width="220" height="108" rx="10" fill={phase > i ? 'var(--accent-soft)' : 'var(--panel)'} stroke="var(--accent)" stroke-dasharray={phase > i ? undefined : '4 3'} />
              <text x={256 + (i % 2) * 240} y={208 + Math.floor(i / 2) * 122} class="boxtitle">{t(row.label.en, row.label.zh)}</text>
              {#if phase > i}
                <text x={256 + (i % 2) * 240} y={238 + Math.floor(i / 2) * 122} class="mono">{row.numerator} ÷ {BENCH_REPORT_DURATION_S.toFixed(3)} s</text>
                <text x={256 + (i % 2) * 240} y={268 + Math.floor(i / 2) * 122} class="total">= {row.numerator / BENCH_REPORT_DURATION_S} {row.unit}</text>
              {:else}
                <text x={256 + (i % 2) * 240} y={248 + Math.floor(i / 2) * 122} class="small">{t('waiting for this rate', '等待这个速率')}</text>
              {/if}
            </g>
          {/each}
          <g data-report-handoff data-state={phase >= 5 ? 'ready' : 'waiting'}>
            <rect x="20" y={phase >= 5 ? 424 : 440} width="680" height={phase >= 5 ? 140 : 90} rx="10" fill="var(--panel)" stroke={phase >= 5 ? 'var(--accent)' : 'var(--line)'} />
            {#if phase >= 5}
              <text x="40" y="448" class="boxtitle">REPORT · calculate_metrics · {t('constructed values, not model performance', '构造值，不代表模型性能')}</text>
              <text x="40" y="474" class="small">{BENCH_REPORT_DURATION_S.toFixed(3)} s · 4 / 4 {t('successful', '成功')} · W {t('excluded', '排除')} · mean ITL {BENCH_MEAN_ITL_MS} ms · mean TPOT {BENCH_MEAN_TPOT_MS.toFixed(2)} ms</text>
              <text x="40" y="500" class="mono">{t('Four totals', '四个合计')} · 4 {t('requests', '个请求')} · {BENCH_Y_INPUT_TOTAL} {t('input', '输入')} + {BENCH_REPORTED_OUTPUT_TOTAL} {t('output', '输出')} = {BENCH_RETURNED_TOKEN_TOTAL} {t('returned', '返回')}</text>
              <text x="40" y="526" class="mono">{BENCH_REQUEST_THROUGHPUT} req/s · {BENCH_INPUT_THROUGHPUT} input tok/s · {BENCH_OUTPUT_THROUGHPUT} output tok/s · {BENCH_TOTAL_THROUGHPUT} total tok/s</text>
              <text x="40" y="552" class="small">{t('output = generation speed · total = input + output', '输出 = 生成速度 · 总数 = 输入 + 输出')} · Ch. 14 Step 7 {t('record schema', '记录格式')}</text>
            {:else}
              <text x="40" y="464" class="boxtitle">{t('REPORT · waiting for four rates', '报告 · 等待四种速率')}</text>
              <text x="40" y="497" class="small">calculate_metrics · {t(`after ${ms(BENCH_REPORT_DURATION_MS)} ms`, `${ms(BENCH_REPORT_DURATION_MS)} ms 后`)}</text>
            {/if}
          </g>
        {/if}
      {/if}
      {#if !phone && cur.note.en}<text x={W / 2} y={H - 34} text-anchor="middle" class="note">{t(cur.note.en, cur.note.zh)}</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">SGLang {BENCH_SGLANG_COMMIT.slice(0, 7)} · {t(cur.footnote.en, cur.footnote.zh)}</text>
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
  @media (min-width: 601px) { .footnote { font-size: 12px; } figure.viz[data-animation-step='4'] .mono, figure.viz[data-animation-step='4'] .boxtitle, figure.viz[data-animation-step='4'] .footnote { font-size: 13px; } }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small, .note { font-size: 11px; }
    .action, .boxtitle, .total { font-size: 11px; }
    .mono { font-size: 10px; }
    figure.viz[data-animation-step='4'] .canvas { max-width: 350px; margin-inline: auto; }
  }
</style>
