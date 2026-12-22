<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { BENCH_BASE_SERVICE_MS, BENCH_CLOSED_CAP, BENCH_CLOSED_DURATION_MS, BENCH_CLOSED_END_MS, BENCH_CLOSED_START_MS, BENCH_REQUEST_IDS, BENCH_SERVICE_MS, BENCH_SHARED_TIME_AXIS_MS, BENCH_SGLANG_COMMIT, BENCH_TRACE_ACTUAL_MS, BENCH_DISPATCH_LATENESS_MS, BENCH_TRACE_DURATION_MS, BENCH_TRACE_E2E_MS, BENCH_TRACE_END_MS, BENCH_TRACE_FAILURE_COUNT, BENCH_TRACE_LATENCY_SAMPLES, BENCH_TRACE_MEDIAN_MS, BENCH_TRACE_ON_TIME_END_MS, BENCH_TRACE_PLANNED_MS, BENCH_TRACE_RATE, BENCH_TRACE_SUCCESS, BENCH_TRACE_SUCCESS_COUNT, BENCH_TRACE_THROUGHPUT, BENCH_TRACE_TOTAL_COUNT } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const ms = (value: number) => value.toLocaleString('en-US');
  type Localized = { en: string; zh: string };
  const L = (en: string, zh: string): Localized => ({ en, zh });
  type StepSpec = {
    caption: string; captionZh: string; title: string; titleZh: string; mobileTitle: string; mobileTitleZh: string;
    subtitle: Localized; footnote: Localized; note: Localized; actions: readonly Localized[]; desktopH: number; phoneH: number;
  };
  const TRACE_TOTAL_MS = BENCH_TRACE_ON_TIME_END_MS[BENCH_TRACE_ON_TIME_END_MS.length - 1];
  const steps: StepSpec[] = [{
    caption: `The same requests take ${BENCH_CLOSED_DURATION_MS} or ${TRACE_TOTAL_MS} ms when the client changes arrivals.`,
    captionZh: `同一批请求分别用 ${BENCH_CLOSED_DURATION_MS} 和 ${TRACE_TOTAL_MS} ms 完成。客户端改变了到达时刻。`,
    title: 'Same server, two client rules', titleZh: '同一服务器，两种客户端规则',
    mobileTitle: 'Same 300 ms, two totals', mobileTitleZh: '同样 300 ms，两种总时长',
    subtitle: L(`A, C, D = ${BENCH_BASE_SERVICE_MS} ms · B = ${BENCH_SERVICE_MS[1]} ms · shared scale`, `A、C、D = ${BENCH_BASE_SERVICE_MS} ms · B = ${BENCH_SERVICE_MS[1]} ms · 共用刻度`),
    footnote: L('constructed clients · no server run', '构造客户端 · 没有运行服务器'),
    note: L('Same requests; only arrival times change.', '请求相同，只有到达时刻改变。'),
    desktopH: 570, phoneH: 700,
    actions: [
      L('Closed-loop starts A and B in its two slots.', 'closed-loop 的两个名额先启动 A、B。'),
      L(`Completions release slots for C and D: done at ${BENCH_CLOSED_DURATION_MS} ms.`, `A、B 完成后释放名额给 C、D：${BENCH_CLOSED_DURATION_MS} ms 完成。`),
      L('Trace mode starts A at its planned time.', 'trace 模式按计划时刻启动 A。'),
      L(`The clock starts B at ${BENCH_TRACE_PLANNED_MS[1]} ms, not after A finishes.`, `时钟在 ${BENCH_TRACE_PLANNED_MS[1]} ms 启动 B，不等 A 完成。`),
      L(`C joins at ${BENCH_TRACE_PLANNED_MS[2]} ms while earlier requests finish.`, `C 在 ${BENCH_TRACE_PLANNED_MS[2]} ms 加入，前面的请求陆续完成。`),
      L(`D joins at ${BENCH_TRACE_PLANNED_MS[3]} ms: the trace ends at ${TRACE_TOTAL_MS} ms.`, `D 在 ${BENCH_TRACE_PLANNED_MS[3]} ms 加入：trace 在 ${TRACE_TOTAL_MS} ms 完成。`),
    ],
  }, {
    caption: `${BENCH_CLOSED_CAP} slots finish four requests in ${BENCH_CLOSED_DURATION_MS} ms because each completion admits one waiting request.`,
    captionZh: `${BENCH_CLOSED_CAP} 个名额让四个请求在 ${BENCH_CLOSED_DURATION_MS} ms 完成。每次完成都让一个等待请求入场。`,
    title: 'A completion opens a slot', titleZh: '完成后，空出一个名额',
    mobileTitle: 'Two slots, four requests', mobileTitleZh: '两个名额，四个请求',
    subtitle: L(`max_concurrency = ${BENCH_CLOSED_CAP} · same requests as Step 1`, `max_concurrency = ${BENCH_CLOSED_CAP} · 与第 1 步相同的请求`),
    footnote: L('task semaphore · constructed', '任务内 semaphore · 构造调度'),
    note: L('One completion admits one waiting request.', '一次完成接纳一个等待请求。'),
    desktopH: 570, phoneH: 630,
    actions: [
      L('A and B occupy both slots; C and D wait.', 'A、B 占住两个名额；C、D 等待。'),
      L(`A finishes at ${BENCH_CLOSED_END_MS[0]} ms; C takes its slot.`, `A 在 ${BENCH_CLOSED_END_MS[0]} ms 完成；C 接过它的名额。`),
      L(`B and C finish at ${BENCH_CLOSED_END_MS[1]} ms; D starts.`, `B、C 在 ${BENCH_CLOSED_END_MS[1]} ms 完成；D 启动。`),
      L(`D finishes at ${BENCH_CLOSED_END_MS[3]} ms; no request is left.`, `D 在 ${BENCH_CLOSED_END_MS[3]} ms 完成；没有请求剩余。`),
    ],
  }, {
    caption: `Trace mode sends at ${BENCH_TRACE_PLANNED_MS.join(', ')} ms, regardless of completions.`,
    captionZh: `trace 在 ${BENCH_TRACE_PLANNED_MS.join('、')} ms 发送，不看请求是否完成。`,
    title: 'The clock sends the next request', titleZh: '时钟决定下一个请求何时发送',
    mobileTitle: 'Four clock-driven starts', mobileTitleZh: '四次由时钟驱动的发送',
    subtitle: L('slowdown = 1 · original speed · trace gaps unchanged', 'slowdown = 1 · 原速播放 · trace 间隔不变'),
    footnote: L('absolute trace · not request-rate', '绝对 trace · 不是 request-rate'),
    note: L('2 = double the wait between requests', '2 = 请求之间的等待时间翻倍'),
    desktopH: 600, phoneH: 680,
    actions: [
      L('The trace fixes all four targets before the run.', '运行前，trace 已写好四个目标时刻。'),
      L('At 0 ms, A starts without waiting for a completion.', '0 ms 时 A 启动，不需要等待完成事件。'),
      L(`At ${BENCH_TRACE_PLANNED_MS[1]} ms, B starts after A finished at ${BENCH_TRACE_ON_TIME_END_MS[0]}.`, `${BENCH_TRACE_PLANNED_MS[1]} ms 时 B 启动，A 已在 ${BENCH_TRACE_ON_TIME_END_MS[0]} ms 完成。`),
      L(`At ${BENCH_TRACE_PLANNED_MS[2]} ms, C starts while B is still running.`, `${BENCH_TRACE_PLANNED_MS[2]} ms 时 C 启动，B 仍在运行。`),
      L(`D starts at ${BENCH_TRACE_PLANNED_MS[3]} ms; the trace ends at ${TRACE_TOTAL_MS} ms.`, `D 在 ${BENCH_TRACE_PLANNED_MS[3]} ms 启动；trace 在 ${TRACE_TOTAL_MS} ms 完成。`),
    ],
  }, {
    caption: `C starts ${BENCH_DISPATCH_LATENESS_MS[2]} ms late; D still starts on time.`,
    captionZh: `C 晚 ${BENCH_DISPATCH_LATENESS_MS[2]} ms 启动，D 仍按计划启动。`,
    title: 'Dispatch lateness = actual − planned', titleZh: '发送延迟 = 实际启动 − 计划启动',
    mobileTitle: 'C +60 ms · D +0 ms', mobileTitleZh: 'C 晚 60 ms · D 准时',
    subtitle: L('open-loop trace · same targets as Step 3', 'open-loop trace · 与第 3 步相同的目标'),
    footnote: L('constructed times · no lateness export', '构造时刻 · 不导出延迟字段'),
    note: L('C’s late start does not move D’s absolute target.', 'C 延迟启动，不会改变 D 的绝对目标时刻。'),
    desktopH: 600, phoneH: 640,
    actions: [
      L('First keep the four planned targets on the table.', '先在表中保留四个计划目标。'),
      L(`A actually starts at ${BENCH_TRACE_ACTUAL_MS[0]} ms: ${BENCH_DISPATCH_LATENESS_MS[0]} ms late.`, `A 实际在 ${BENCH_TRACE_ACTUAL_MS[0]} ms 启动：晚 ${BENCH_DISPATCH_LATENESS_MS[0]} ms。`),
      L(`B starts at ${BENCH_TRACE_ACTUAL_MS[1]} ms, exactly on time.`, `B 在 ${BENCH_TRACE_ACTUAL_MS[1]} ms 启动，恰好准时。`),
      L(`C starts at ${BENCH_TRACE_ACTUAL_MS[2]} ms: ${BENCH_DISPATCH_LATENESS_MS[2]} ms late.`, `C 实际在 ${BENCH_TRACE_ACTUAL_MS[2]} ms 启动：晚 ${BENCH_DISPATCH_LATENESS_MS[2]} ms。`),
      L(`D still starts at ${BENCH_TRACE_ACTUAL_MS[3]} ms: no accumulated delay.`, `D 仍在 ${BENCH_TRACE_ACTUAL_MS[3]} ms 启动：没有累计延迟。`),
    ],
  }, {
    caption: 'Three successes enter latency stats; B’s failure still leaves the clock running.',
    captionZh: '三个成功请求进入延迟统计。B 失败后，计时仍继续。',
    title: 'Failures leave the latency list, not the clock', titleZh: '失败不进入延迟列表，但仍占墙钟时间',
    mobileTitle: 'Outcomes in time order', mobileTitleZh: '按时间顺序得出结果',
    subtitle: L('same trace as Step 4 · outcomes in time order', '与第 4 步相同的 trace · 按时间顺序得出结果'),
    footnote: L('failure ≠ 0, null or ∞ latency', '失败 ≠ 0、null 或 ∞ 延迟'),
    note: L('Throughput divides successful work by the full wall time.', '吞吐量用成功完成量除以整段墙钟时间。'),
    desktopH: 600, phoneH: 640,
    actions: [
      L('At 500 ms, A succeeded; B is waiting.', '500 ms 时 A 已成功；B 仍在等待。'),
      L(`C starts at ${ms(BENCH_TRACE_ACTUAL_MS[2])} ms; B still waits.`, `C 在 ${ms(BENCH_TRACE_ACTUAL_MS[2])} ms 启动；B 仍在等待。`),
      L(`${BENCH_TRACE_E2E_MS[1]} ms elapsed · B fails at ${ms(BENCH_TRACE_END_MS[1])} ms · no more events`, `B 在 ${ms(BENCH_TRACE_END_MS[1])} ms 失败，历时 ${BENCH_TRACE_E2E_MS[1]} ms；终结后不再有事件。`),
      L(`C ends at ${ms(BENCH_TRACE_END_MS[2])} ms · two 300 ms samples`, `C 在 ${ms(BENCH_TRACE_END_MS[2])} ms 完成；A、C 各给一个 300 ms 样本。`),
      L(`D starts at ${ms(BENCH_TRACE_ACTUAL_MS[3])} ms; other outcomes stay.`, `D 在 ${ms(BENCH_TRACE_ACTUAL_MS[3])} ms 启动；其他结果不变。`),
      L(`D ends at ${ms(BENCH_TRACE_END_MS[3])} ms · three 300 ms samples`, `D 在 ${ms(BENCH_TRACE_END_MS[3])} ms 完成；三个成功请求形成 E2E 列表。`),
      L(`Median = middle value · [300, 300, 300] → ${BENCH_TRACE_MEDIAN_MS} ms`, `中位数 = 中间值 · [300, 300, 300] → ${BENCH_TRACE_MEDIAN_MS} ms`),
      L(`Wall time is ${ms(BENCH_TRACE_DURATION_MS)} ms; B did not stop the clock.`, `整段墙钟是 ${ms(BENCH_TRACE_DURATION_MS)} ms；B 没有让计时停止。`),
      L(`Throughput is ${BENCH_TRACE_SUCCESS_COUNT} ÷ 1.8 s = ${BENCH_TRACE_THROUGHPUT.toFixed(2)} requests/s.`, `吞吐量是 ${BENCH_TRACE_SUCCESS_COUNT} ÷ 1.8 s = ${BENCH_TRACE_THROUGHPUT.toFixed(2)} requests/s。`),
    ],
  }, {
    caption: 'Use a concurrency cap to limit active requests; add trace timestamps to replay planned arrivals.',
    captionZh: '限制在途请求数时，设置并发上限。重放到达时刻时，加上 trace 时间戳。',
    title: 'Set the client controls from the question', titleZh: '按测量问题设置客户端',
    mobileTitle: 'Two controls, one client', mobileTitleZh: '两个控制，同一客户端',
    subtitle: L('who should send the next request?', '下一个请求该由谁发出？'),
    footnote: L('constructed recap · course §4.2, §5.1', '构造回顾 · 课程 §4.2、§5.1'),
    note: L('Cap and trace can combine; server speed unmeasured.', '并发上限可与 trace 同用；服务器速度未测。'),
    desktopH: 630, phoneH: 318,
    actions: [
      L('Start with the question each client run must answer.', '先写下每次客户端运行要回答的问题。'),
      L('For a concurrency limit, completions release the next slot.', '限制并发时，完成事件释放下一个名额。'),
      L('For planned arrivals, the clock releases the next request.', '按计划到达时，时钟触发下一个请求。'),
      L('Review rules, records, success/total and wall time.', '评审看规则、记录、成功数/总数和墙钟。'),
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
  const animationStep = $derived(`${step}`);
  const animationPhase = $derived(`${phase}`);
  const animationFinalPhase = $derived(`${cur.actions.length - 1}`);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone && step === 4 ? 306 : phone ? cur.phoneH : cur.desktopH);
  const panel = (index: number) => phone
    ? { x: 12, y: 104 + index * 286, w: 276, h: 264 }
    : { x: 20 + index * 350, y: 112, w: 330, h: 360 };
  const kinds = ['closed', 'trace'] as const;
  const starts = (kind: 'closed' | 'trace') => kind === 'closed' ? BENCH_CLOSED_START_MS : BENCH_TRACE_PLANNED_MS;
  const closedVisible = $derived(BENCH_REQUEST_IDS.map((_, i) => phase >= 1 || i < 2));
  const traceVisible = $derived(BENCH_REQUEST_IDS.map((_, i) => phase >= 2 && i <= phase - 2));
  const CLOSED_AXIS_MS = 1000;
  const closedX0 = $derived(phone ? 52 : 80);
  const closedTimelineW = $derived(W - closedX0 - 30);
  const closedPositions = $derived(BENCH_REQUEST_IDS.map((_, i) => {
    const admitted = i < 2 || (i === 2 ? phase >= 1 : phase >= 2);
    return {
      admitted,
      x: closedX0 + BENCH_CLOSED_START_MS[i] / CLOSED_AXIS_MS * closedTimelineW,
      y: admitted ? 165 + (i % 2) * 130 : 442,
      w: BENCH_SERVICE_MS[i] / CLOSED_AXIS_MS * closedTimelineW,
    };
  }));
  const completedCounts = [0, 1, 3, 4];
  const inFlightCounts = [2, 2, 1, 0];
  const openVisible = $derived(BENCH_REQUEST_IDS.map((_, i) => phase >= i + 1));
  const openActiveCounts = [0, 1, 1, 2, 1];
  const TRACE_START_PHASE = [0, 0, 1, 4];
  const TRACE_END_PHASE = [0, 2, 3, 5];
  const traceRow = (i: number, p: number) => ({
    started: p >= TRACE_START_PHASE[i],
    ended: p >= TRACE_END_PHASE[i],
    success: BENCH_TRACE_SUCCESS[i],
  });
  const traceSamples = $derived(BENCH_TRACE_E2E_MS.filter((_, i) => BENCH_TRACE_SUCCESS[i] && phase >= TRACE_END_PHASE[i]));
  const traceSuccessCount = $derived(BENCH_TRACE_SUCCESS.filter((success, i) => success && phase >= TRACE_END_PHASE[i]).length);
  const traceFailureCount = $derived(BENCH_TRACE_SUCCESS.filter((success, i) => !success && phase >= TRACE_END_PHASE[i]).length);
</script>

<figure class="viz" data-animation-step={animationStep} data-animation-phase={animationPhase} data-animation-final-phase={animationFinalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 230 : 640} y={10} />{/if}
      <text x={phone ? 14 : 20} y="32" class="title">{step === 4 && phone ? t(`${traceSuccessCount} / ${BENCH_TRACE_TOTAL_COUNT} succeeded`, `${BENCH_TRACE_TOTAL_COUNT} 个请求，${traceSuccessCount} 个成功`) : phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 14 : 20} y="56" class="label">{step === 4 ? (phone ? t('E2E = END − START · in time order', 'E2E = 完成 − 启动 · 按时间顺序') : t('E2E = END − START · same trace as Step 4 · in time order', 'E2E = 完成 − 启动 · 与第 4 步相同 · 按时间顺序')) : t(cur.subtitle.en, cur.subtitle.zh)}</text>
      <text x={phone ? 14 : 20} y="82" class="action">{t(current.en, current.zh)}</text>
      {#if step === 0}
      {#each kinds as kind, panelIndex}
        {@const box = panel(panelIndex)}
        {@const timelineX = box.x + 44}
        {@const timelineW = box.w - 62}
        {@const color = kind === 'closed' ? 'var(--accent)' : 'var(--gen)'}
        <g data-panel={kind}>
          <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="12" fill="var(--panel)" stroke="var(--line)" />
          <rect x={box.x + 14} y={box.y + 18} width="12" height="12" rx="2" fill={color} />
          <text x={box.x + 34} y={box.y + 29} class="boxtitle">{kind === 'closed' ? t(`CLOSED-LOOP · cap ${BENCH_CLOSED_CAP}`, `CLOSED-LOOP · ${BENCH_CLOSED_CAP} 个名额`) : t(`TRACE · ${BENCH_TRACE_RATE} requests/s`, `TRACE · 每秒 ${BENCH_TRACE_RATE} 个请求`)}</text>
          <text x={box.x + 14} y={box.y + 51} class="small">{kind === 'closed' ? t('completion picks the next start', '完成事件决定下次启动') : t('the clock picks each start', '时钟决定每次启动')}</text>
          {#each BENCH_REQUEST_IDS as id, i}
            {@const y = box.y + 80 + i * 34}
            {@const startX = timelineX + starts(kind)[i] / BENCH_SHARED_TIME_AXIS_MS * timelineW}
            {@const width = BENCH_SERVICE_MS[i] / BENCH_SHARED_TIME_AXIS_MS * timelineW}
            <text x={box.x + 14} y={y + 15} class="mono">{id}</text>
            <rect x={timelineX} y={y} width={timelineW} height="18" rx="4" fill="var(--bg)" stroke="var(--line)" />
            {#if kind === 'closed' ? closedVisible[i] : traceVisible[i]}
              <rect data-request={`${kind}-${id}`} x={startX} y={y} width={width} height="18" rx="4" fill={color} in:fly={{ y: 8, duration: 350 }} />
            {/if}
          {/each}
          <line x1={timelineX} y1={box.y + 238} x2={timelineX + timelineW} y2={box.y + 238} stroke="var(--line)" />
          {#each [0, 1000, 2000] as tick}
            <text x={timelineX + tick / BENCH_SHARED_TIME_AXIS_MS * timelineW} y={box.y + 256} text-anchor="middle" class="tag">{tick.toLocaleString()} ms</text>
          {/each}
          <text x={box.x + 14} y={box.y + 219} class="mono">{t('starts', '启动')} = {starts(kind).join(', ')}</text>
          {#if (kind === 'closed' && phase >= 1) || (kind === 'trace' && phase >= 5)}
            <text x={box.x + box.w - 14} y={box.y + 51} text-anchor="end" class="total">{kind === 'closed' ? `${BENCH_CLOSED_DURATION_MS} ms` : `${BENCH_TRACE_ON_TIME_END_MS[BENCH_TRACE_ON_TIME_END_MS.length - 1]} ms · 2×`}</text>
          {/if}
        </g>
      {/each}
      {:else if step === 1}
        <text x={W - 24} y="104" text-anchor="end" class="mono">{t(`done ${completedCounts[phase]} · active ${inFlightCounts[phase]}`, `完成 ${completedCounts[phase]} · 在途 ${inFlightCounts[phase]}`)}</text>
        {#each [0, 1] as lane}
          {@const laneY = 120 + lane * 130}
          <rect x="20" y={laneY} width={W - 40} height="105" rx="12" fill="var(--panel)" stroke="var(--line)" />
          <text x="34" y={laneY + 24} class="boxtitle">{t(`SLOT ${lane + 1}`, `名额 ${lane + 1}`)}</text>
          <text x={W - 34} y={laneY + 24} text-anchor="end" class="small">{lane === 0 ? t('A, then C', '先 A，后 C') : t('B, then D', '先 B，后 D')}</text>
        {/each}
        <line x1={closedX0} y1="375" x2={closedX0 + closedTimelineW} y2="375" stroke="var(--line)" />
        {#each [0, 300, 600, 900] as tick}
          <text x={closedX0 + tick / CLOSED_AXIS_MS * closedTimelineW} y="393" text-anchor="middle" class="tag">{tick} ms</text>
        {/each}
        <rect x="20" y="405" width={W - 40} height="80" rx="12" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 3" />
        <text x="34" y="429" class="small">{phase === 0 ? t('WAITING · both slots are busy', '等待中 · 两个名额都被占用') : phase === 1 ? t('WAITING · D still has no slot', '等待中 · D 仍没有名额') : t('QUEUE EMPTY', '等待队列为空')}</text>
        {#each BENCH_REQUEST_IDS as id, i}
          {@const pos = closedPositions[i]}
          <g data-closed-request={id} data-admitted={pos.admitted} style:transform={`translate(${pos.x}px, ${pos.y}px)`} style:transition="transform 500ms">
            <rect width={pos.w} height="24" rx="5" fill="var(--accent)" stroke="var(--accent)" stroke-dasharray={pos.admitted ? undefined : '5 3'} opacity={pos.admitted ? 1 : 0.55} />
            <text x={pos.w / 2} y="17" text-anchor="middle" class="barlabel">{id}</text>
          </g>
        {/each}
        {#if phase >= 2}<text x={W / 2} y="515" text-anchor="middle" class="total">{t(`D starts at ${BENCH_CLOSED_START_MS[3]} ms · all done at ${BENCH_CLOSED_DURATION_MS} ms`, `D 在 ${BENCH_CLOSED_START_MS[3]} ms 启动 · 全部在 ${BENCH_CLOSED_DURATION_MS} ms 完成`)}</text>{/if}
      {:else if step === 2}
        <text x={W - 24} y="104" text-anchor="end" class="mono">{t(`active ${openActiveCounts[phase]}`, `在途 ${openActiveCounts[phase]}`)}</text>
        <rect x="20" y="112" width={W - 40} height="100" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="34" y="137" class="boxtitle">{t('PLANNED ARRIVALS', '计划到达时刻')}</text>
        <text x="34" y="163" class="mono">trace = [{BENCH_TRACE_PLANNED_MS.join(', ')}] ms</text>
        <text x="34" y="190" class="small">{t('target = replay start + trace time × 1', '目标时刻 = 回放起点 + trace 时刻 × 1')}</text>
        <rect x="20" y="230" width={W - 40} height="300" rx="12" fill="var(--panel)" stroke="var(--line)" />
        <text x="34" y="255" class="boxtitle">{t('ACTUAL STARTS ON THE TRACE', '按 trace 实际启动')}</text>
        {#if phase >= 4}<text x={W - 34} y="255" text-anchor="end" class="total">{TRACE_TOTAL_MS} ms</text>{/if}
        {#each BENCH_REQUEST_IDS as id, i}
          {@const y = 280 + i * 48}
          {@const startX = closedX0 + BENCH_TRACE_PLANNED_MS[i] / BENCH_SHARED_TIME_AXIS_MS * closedTimelineW}
          {@const width = BENCH_SERVICE_MS[i] / BENCH_SHARED_TIME_AXIS_MS * closedTimelineW}
          <text x="28" y={y + 17} class="mono">{id}</text>
          <rect x={closedX0} y={y} width={closedTimelineW} height="24" rx="5" fill="var(--bg)" stroke="var(--line)" />
          <line x1={startX} y1={y - 5} x2={startX} y2={y + 29} stroke="var(--gen)" stroke-dasharray="3 3" />
          {#if openVisible[i]}
            <rect data-trace-request={id} x={startX} y={y} width={width} height="24" rx="5" fill="var(--gen)" in:fly={{ y: 8, duration: 350 }} />
            <text x={startX + width / 2} y={y + 17} text-anchor="middle" class="barlabel">{id}</text>
          {/if}
        {/each}
        <line x1={closedX0} y1="480" x2={closedX0 + closedTimelineW} y2="480" stroke="var(--line)" />
        {#each [0, 500, 1000, 1500, 2000] as tick}
          <text x={closedX0 + tick / BENCH_SHARED_TIME_AXIS_MS * closedTimelineW} y="500" text-anchor="middle" class="tag">{tick.toLocaleString()}</text>
        {/each}
        {#if phase >= 4}<text x={W / 2} y="525" text-anchor="middle" class="total">{t(`done = ${BENCH_TRACE_ON_TIME_END_MS.join(', ')} ms`, `完成 = ${BENCH_TRACE_ON_TIME_END_MS.join('、')} ms`)}</text>{/if}
      {:else if step === 3}
        {@const plannedX = phone ? 105 : W * 0.40}
        {@const actualX = phone ? 185 : W * 0.63}
        {@const lateX = phone ? 260 : W * 0.85}
        <rect x="20" y="112" width={W - 40} height="330" rx="12" fill="var(--panel)" stroke="var(--line)" />
        <text x="34" y="141" class="boxtitle">{t('REQUEST', '请求')}</text>
        <text x={plannedX} y="141" text-anchor="middle" class="boxtitle">{t('PLANNED', '计划启动')}</text>
        <text x={actualX} y="141" text-anchor="middle" class="boxtitle">{t('ACTUAL', '实际启动')}</text>
        <text x={lateX} y="141" text-anchor="middle" class="boxtitle">{t('LATENESS', '延迟')}</text>
        {#each BENCH_REQUEST_IDS as id, i}
          {@const y = 160 + i * 60}
          <g data-lateness-row={id}>
            <rect x="30" y={y} width={W - 60} height="52" rx="7" fill={phase === i + 1 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase === i + 1 ? 'var(--gen)' : 'var(--line)'} />
            <text x="42" y={y + 33} class="mono">{id}</text>
            <text x={plannedX} y={y + 33} text-anchor="middle" class="mono" data-planned={BENCH_TRACE_PLANNED_MS[i]}>{BENCH_TRACE_PLANNED_MS[i]}</text>
            {#if phase >= i + 1}
              <text x={actualX} y={y + 33} text-anchor="middle" class="mono" data-actual={BENCH_TRACE_ACTUAL_MS[i]}>{BENCH_TRACE_ACTUAL_MS[i]}</text>
              <text x={lateX} y={y + 33} text-anchor="middle" class={BENCH_DISPATCH_LATENESS_MS[i] > 0 ? 'late' : 'ontime'} data-late={BENCH_DISPATCH_LATENESS_MS[i]}>{BENCH_DISPATCH_LATENESS_MS[i] > 0 ? `+${BENCH_DISPATCH_LATENESS_MS[i]} ms` : `0 · ${t('on time', '准时')}`}</text>
            {/if}
          </g>
        {/each}
        <text x={W / 2} y="485" text-anchor="middle" class="formula">{t('lateness = actual start − planned start', '发送延迟 = 实际启动 − 计划启动')}</text>
        {#if phase >= 4}<text x={W / 2} y="525" text-anchor="middle" class="total">{phone ? t(`C +${BENCH_DISPATCH_LATENESS_MS[2]} ms · D target ${BENCH_TRACE_PLANNED_MS[3]}`, `C 晚 ${BENCH_DISPATCH_LATENESS_MS[2]} ms · D 目标 ${BENCH_TRACE_PLANNED_MS[3]}`) : t(`C: ${BENCH_TRACE_ACTUAL_MS[2]} − ${BENCH_TRACE_PLANNED_MS[2]} = +${BENCH_DISPATCH_LATENESS_MS[2]} ms · D target: ${BENCH_TRACE_PLANNED_MS[3]} ms`, `C：${BENCH_TRACE_ACTUAL_MS[2]} − ${BENCH_TRACE_PLANNED_MS[2]} = +${BENCH_DISPATCH_LATENESS_MS[2]} ms · D 目标：${BENCH_TRACE_PLANNED_MS[3]} ms`)}</text>{/if}
      {:else if step === 4}
        {#if phone}
          <text x="34" y="98" class="boxtitle">REQ</text>
          <text x="78" y="98" text-anchor="middle" class="boxtitle">{t('START', '启动')}</text>
          <text x="132" y="98" text-anchor="middle" class="boxtitle">END</text>
          <text x="186" y="98" text-anchor="middle" class="boxtitle">{t('OUTCOME', '结果')}</text>
          <text x="260" y="98" text-anchor="middle" class="boxtitle">E2E</text>
          {#each BENCH_REQUEST_IDS as id, i}
            {@const y = 108 + i * 17}
            {@const row = traceRow(i, phase)}
            <g data-request-row={id} data-started={row.started} data-terminal={row.ended}>
              <rect x="25" y={y} width="250" height="17" rx="4"
                fill={row.ended ? (row.success ? 'var(--accent-soft)' : 'var(--eos-soft)') : row.started ? 'var(--gen-soft)' : 'var(--bg)'}
                stroke={row.ended ? (row.success ? 'var(--accent)' : 'var(--eos)') : row.started ? 'var(--gen)' : 'var(--line)'}
                stroke-dasharray={row.started ? undefined : '4 3'} />
              <text x="34" y={y + 12} class="mono">{id}</text>
              <text data-start={id} x="78" y={y + 12} text-anchor="middle" class="mono">{row.started ? BENCH_TRACE_ACTUAL_MS[i] : '—'}</text>
              <text data-end={id} x="132" y={y + 12} text-anchor="middle" class="mono">{row.ended ? BENCH_TRACE_END_MS[i] : '—'}</text>
              <text data-outcome={id} x="186" y={y + 12} text-anchor="middle" class={row.ended ? (row.success ? 'ontime' : 'failure') : row.started ? 'late' : 'small'}>{!row.started ? t('not sent', '未启动') : !row.ended ? t('waiting', '等待') : row.success ? t('success', '成功') : t('failed · terminal', '失败 · 终结')}</text>
              <text data-e2e={id} x="260" y={y + 12} text-anchor="middle" class="mono">{row.ended ? (row.success ? BENCH_TRACE_E2E_MS[i] : t('no sample', '无样本')) : '—'}</text>
            </g>
          {/each}
          <text x="150" y="190" text-anchor="middle" class="total" data-metric="outcomes">{phase < 5 ? t('so far · ', '目前 · ') : ''}{traceSuccessCount} / {BENCH_TRACE_TOTAL_COUNT} {t('succeeded', '成功')} · {traceFailureCount} {t('failed', '失败')}{phase >= 7 ? t(` · wall = ${ms(BENCH_TRACE_DURATION_MS)} ms`, ` · 墙钟 = ${ms(BENCH_TRACE_DURATION_MS)} ms`) : ''}</text>
          <text x="150" y="213" text-anchor="middle" class="formula" data-metric="samples">E2E [{traceSamples.join(',')}] ms</text>
          <text x="150" y="232" text-anchor="middle" class="small">{phase >= 2 ? t('B is excluded, not counted as 0, null or ∞.', 'B 被排除，不记成 0、null 或 ∞。') : t('Only completed successes enter the E2E list.', '只有成功完成的请求进入 E2E 列表。')}</text>
          {#if phase >= 6}
            <text x="150" y="254" text-anchor="middle" class="formula" data-metric="median">{t(`median (middle value) = ${BENCH_TRACE_MEDIAN_MS} ms`, `median（中间值）= ${BENCH_TRACE_MEDIAN_MS} ms`)}</text>
          {/if}
        {:else}
        {@const actualX = W * 0.23}
        {@const endX = W * 0.40}
        {@const outcomeX = W * 0.58}
        {@const sampleX = W * 0.85}
        <rect x="20" y="112" width={W - 40} height="225" rx="12" fill="var(--panel)" stroke="var(--line)" />
        <text x="34" y="139" class="boxtitle">{t('REQUEST', '请求')}</text>
        <text x={actualX} y="139" text-anchor="middle" class="boxtitle">{t('START', '启动')}</text>
        <text x={endX} y="139" text-anchor="middle" class="boxtitle">END</text>
        <text x={outcomeX} y="139" text-anchor="middle" class="boxtitle">{t('OUTCOME', '结果')}</text>
        <text x={sampleX} y="139" text-anchor="middle" class="boxtitle">E2E</text>
        {#each BENCH_REQUEST_IDS as id, i}
          {@const y = 150 + i * 43}
          {@const row = traceRow(i, phase)}
          <g data-request-row={id} data-started={row.started} data-terminal={row.ended}>
            <rect x="30" y={y} width={W - 60} height="37" rx="6"
              fill={row.ended ? (row.success ? 'var(--accent-soft)' : 'var(--eos-soft)') : row.started ? 'var(--gen-soft)' : 'var(--bg)'}
              stroke={row.ended ? (row.success ? 'var(--accent)' : 'var(--eos)') : row.started ? 'var(--gen)' : 'var(--line)'}
              stroke-dasharray={row.started ? undefined : '4 3'} />
            <text x="42" y={y + 25} class="mono">{id}</text>
            <text data-start={id} x={actualX} y={y + 25} text-anchor="middle" class="mono">{row.started ? BENCH_TRACE_ACTUAL_MS[i] : '—'}</text>
            <text data-end={id} x={endX} y={y + 25} text-anchor="middle" class="mono">{row.ended ? BENCH_TRACE_END_MS[i] : '—'}</text>
            <text data-outcome={id} x={outcomeX} y={y + 25} text-anchor="middle" class={row.ended ? (row.success ? 'ontime' : 'failure') : row.started ? 'late' : 'small'}>{!row.started ? t('not sent', '未启动') : !row.ended ? t('waiting', '等待') : row.success ? t('success', '成功') : t('failed · terminal', '失败 · 终结')}</text>
            <text data-e2e={id} x={sampleX} y={y + 25} text-anchor="middle" class="mono">{row.ended ? (row.success ? BENCH_TRACE_E2E_MS[i] : t('no sample', '无样本')) : '—'}</text>
          </g>
        {/each}
        <text x={W / 2} y="365" text-anchor="middle" class="total" data-metric="outcomes">{phase < 5 ? t('so far · ', '目前 · ') : ''}{traceSuccessCount} / {BENCH_TRACE_TOTAL_COUNT} {t('succeeded', '成功')} · {traceFailureCount} {t('failed', '失败')}</text>
        <text x={W / 2} y="397" text-anchor="middle" class="formula" data-metric="samples">E2E = [{traceSamples.join(', ')}] ms</text>
        <text x={W / 2} y="425" text-anchor="middle" class="small">{phase >= 2 ? t('B is excluded, not counted as 0, null or ∞.', 'B 被排除，不记成 0、null 或 ∞。') : t('Only completed successes enter the E2E list.', '只有成功完成的请求进入 E2E 列表。')}</text>
        {#if phase >= 6}
          <text x={W / 2} y="460" text-anchor="middle" class="formula" data-metric={phase >= 7 ? 'wall' : 'median'}>{phase >= 7 ? t(`median (middle value) = ${BENCH_TRACE_MEDIAN_MS} ms · wall = ${ms(BENCH_TRACE_DURATION_MS)} ms`, `median（中间值）= ${BENCH_TRACE_MEDIAN_MS} ms · 墙钟 = ${ms(BENCH_TRACE_DURATION_MS)} ms`) : t(`median (middle value) = ${BENCH_TRACE_MEDIAN_MS} ms`, `median（中间值）= ${BENCH_TRACE_MEDIAN_MS} ms`)}</text>
        {/if}
        {#if phase >= 8}
          <rect x="20" y="482" width={W - 40} height="62" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={W / 2} y="508" text-anchor="middle" class="formula" data-metric="throughput">{BENCH_TRACE_SUCCESS_COUNT} ÷ ({BENCH_TRACE_DURATION_MS} ms ÷ 1000) = {BENCH_TRACE_THROUGHPUT.toFixed(2)} requests/s</text>
          <text x={W / 2} y="532" text-anchor="middle" class="small">{t('the full 1,800 ms stays in the denominator', '分母保留完整的 1,800 ms')}</text>
        {/if}
        {/if}
      {:else if step === 5}
        {@const reviewPanels = [{
          kind: 'closed',
          name: t(`CLOSED-LOOP · cap ${BENCH_CLOSED_CAP}`, `CLOSED-LOOP · ${BENCH_CLOSED_CAP} 个名额`),
          question: t('Allow at most two active requests', '最多允许两个请求在途'),
          rule: [t('a completion frees a slot', '完成事件释放一个名额'), t('a waiting request takes it', '等待请求接过名额')],
          phoneRule: t('At most 2 active · completion releases', '最多两个在途 · 完成放行'),
          records: [
            `starts = ${BENCH_CLOSED_START_MS.join(', ')} ms`,
            `${BENCH_REQUEST_IDS.length} / ${BENCH_REQUEST_IDS.length} ${t('succeeded', '成功')}`,
            `wall = ${BENCH_CLOSED_DURATION_MS} ms`,
          ],
          phoneRecords: [
            `starts = ${BENCH_CLOSED_START_MS.join(', ')} ms`,
            `${BENCH_REQUEST_IDS.length}/${BENCH_REQUEST_IDS.length} ${t('succeeded', '成功')} · wall = ${BENCH_CLOSED_DURATION_MS} ms`,
          ],
          color: 'var(--accent)',
        }, {
          kind: 'trace',
          name: t('TRACE · planned arrivals', 'TRACE · 计划到达'),
          question: t('Replay four exact arrival times', '重放四个预定到达时刻'),
          rule: [t('the clock releases at its target', '时钟在目标时刻放行'), t('the actual start may be later', '实际启动可以更晚')],
          phoneRule: t('Replay times · clock releases · actual later', '重放时刻 · 时钟放行 · 实际可晚'),
          records: [
            `planned = ${BENCH_TRACE_PLANNED_MS.join(', ')} ms`,
            `actual = ${BENCH_TRACE_ACTUAL_MS.join(', ')} ms`,
            `lateness = ${BENCH_DISPATCH_LATENESS_MS.map((n) => n > 0 ? `+${n}` : n).join(', ')} ms`,
            `${BENCH_TRACE_SUCCESS_COUNT} / ${BENCH_TRACE_TOTAL_COUNT} ${t('succeeded', '成功')}`,
            `wall = ${BENCH_TRACE_DURATION_MS} ms`,
          ],
          phoneRecords: [
            `planned = ${BENCH_TRACE_PLANNED_MS.join(', ')} ms`,
            `actual = ${BENCH_TRACE_ACTUAL_MS.join(', ')} ms`,
            `lateness = ${BENCH_DISPATCH_LATENESS_MS.map((n) => n > 0 ? `+${n}` : n).join(', ')} ms`,
            `${BENCH_TRACE_SUCCESS_COUNT}/${BENCH_TRACE_TOTAL_COUNT} ${t('succeeded', '成功')} · wall = ${BENCH_TRACE_DURATION_MS} ms`,
          ],
          color: 'var(--gen)',
        }]}
        {#each reviewPanels as review, i}
          {@const box = phone ? { x: 12, y: 94 + i * 78, w: 276, h: i === 0 ? 72 : 100 } : panel(i)}
          {@const populated = phase >= i + 1}
          <g data-review-panel={review.kind} data-populated={populated}>
            <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="12" fill="var(--panel)" stroke={populated ? review.color : 'var(--line)'} />
            <rect x={box.x + 14} y={box.y + (phone ? 10 : 16)} width="12" height="12" rx="2" fill={review.color} />
            <text x={box.x + 34} y={box.y + (phone ? 21 : 27)} class="boxtitle">{review.name}</text>
            {#if phone}
              {#if populated}
                <text x={box.x + 14} y={box.y + 35} class="small">{review.phoneRule}</text>
                {#each review.phoneRecords as record, j}
                  <text x={box.x + 14} y={box.y + 49 + j * 16} class="mono">{record}</text>
                {/each}
              {/if}
            {:else}
              <text x={box.x + 14} y={box.y + 55} class="small">{t('IF YOU ASK', '如果要问')}</text>
              <text x={box.x + 14} y={box.y + 78} class="total">{review.question}</text>
              {#if populated}
                <text x={box.x + 14} y={box.y + 111} class="small">{t('WHO SENDS THE NEXT REQUEST', '谁发出下一个请求')}</text>
                <text x={box.x + 14} y={box.y + 135} class="small">{review.rule[0]}</text>
                <text x={box.x + 14} y={box.y + 157} class="small">{review.rule[1]}</text>
                <text x={box.x + 14} y={box.y + 190} class="small">{t('RECORDS BESIDE THE RESULT', '结果旁要保留的记录')}</text>
                {#each review.records as record, j}
                  <text x={box.x + 14} y={box.y + 214 + j * 24} class="mono">{record}</text>
                {/each}
              {/if}
            {/if}
          </g>
        {/each}
        {#if phase >= 3 && !phone}
          <g data-review-check data-visible="true">
            <rect x="20" y="490" width={W - 40} height="72" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x={W / 2} y="517" text-anchor="middle" class="total">{t('REVIEW · client rule → request records', '评审 · 客户端规则 → 请求记录')}</text>
            <text x={W / 2} y="542" text-anchor="middle" class="small">{t('→ successful / total + wall time', '→ 成功数 / 总数 + 墙钟时间')}</text>
          </g>
        {/if}
      {/if}
      <text x={W / 2} y={H - 34} text-anchor="middle" class="note"
        data-metric={step === 4 && phone && phase >= 8 ? 'throughput' : undefined}
        data-review-check={step === 5 && phone && phase >= 3 ? 'true' : undefined}
        data-visible={step === 5 && phone && phase >= 3 ? 'true' : undefined}>
        {step === 4 && phone && phase >= 8 ? `${BENCH_TRACE_SUCCESS_COUNT} ÷ (${BENCH_TRACE_DURATION_MS} ms ÷ 1000) = ${BENCH_TRACE_THROUGHPUT.toFixed(2)} requests/s` : step === 4 && phone && phase >= 7 ? t('the full 1,800 ms stays in the denominator', '分母保留完整的 1,800 ms') : step === 5 && phone && phase >= 3 ? t('Cap + trace can combine · no server-speed test', 'cap 可与 trace 同用；未测服务器。') : t(cur.note.en, cur.note.zh)}
      </text>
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
  .tag { font-size: 12px; }
  .total { font-size: 13px; font-weight: 700; fill: var(--fg); }
  .barlabel { font-size: 13px; font-weight: 700; fill: var(--bg); }
  .late, .ontime { font-size: 12px; font-weight: 700; }
  .late { fill: var(--gen); }
  .ontime { fill: var(--accent); }
  .failure { font-size: 12px; font-weight: 700; fill: var(--eos); }
  .note { font-size: 13px; fill: var(--fg); }
  @media (min-width: 601px) {
    .footnote { font-size: 12px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small, .note { font-size: 11px; }
    .action { font-size: 11px; }
    .boxtitle, .total { font-size: 11px; }
    .mono, .failure { font-size: 10px; }
  }
</style>
