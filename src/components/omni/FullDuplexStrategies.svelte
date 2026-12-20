<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    DUPLEX_GENERATED_MS,
    DUPLEX_DELIVERED_MS,
    DUPLEX_HEARD_MS,
    DUPLEX_SERVER_QUEUED_MS,
    DUPLEX_DELIVERED_UNPLAYED_MS,
    DUPLEX_DEFAULT_MAX_OUTPUT_LEAD_MS,
    DUPLEX_NATIVE_UNIT_MS,
    DUPLEX_QWEN_CODEC_FRAME_MS,
    DUPLEX_QWEN_PREFILL_TEXT_ROWS,
    DUPLEX_QWEN_GENERATED_ROWS,
    DUPLEX_QWEN_DELIVERED_ROWS,
    DUPLEX_QWEN_HEARD_ROWS,
    DUPLEX_QWEN_GENERATED_SOUND_ROWS,
    DUPLEX_QWEN_COMPLETE_SOUND_MS,
    DUPLEX_QWEN_REMAINDER_MS,
    DUPLEX_CASCADE_SENTENCE_ENDS_MS,
    DUPLEX_CASCADE_DELIVERED_SENTENCES,
    DUPLEX_CASCADE_HEARD_SENTENCES,
    DUPLEX_NATIVE_DELIVERED_UNIT_COUNT,
    DUPLEX_NATIVE_HEARD_UNIT_COUNT,
    DUPLEX_NATIVE_LAST_DELIVERED_UNIT,
    DUPLEX_NATIVE_LAST_HEARD_UNIT,
    DUPLEX_NATIVE_PARTIAL_HEARD_MS,
    DUPLEX_PROFILER_READY_TO_ADMITTED_MS,
    DUPLEX_PROFILER_ADMITTED_TO_OUTPUT_MS,
    DUPLEX_PROFILER_READY_TO_OUTPUT_MS,
    DUPLEX_INTERRUPTION_START_MS,
    DUPLEX_INTERRUPTION_END_MS,
    DUPLEX_OLD_REPLY_STOP_MS,
    DUPLEX_NEW_REPLY_WORD_MS,
    DUPLEX_STOP_WAIT_MS,
    DUPLEX_RESPONSE_WAIT_MS,
    DUPLEX_FDB_SPEAKING_STOP_MS,
    REALTIME_DEFAULT_MAX_CONNECTIONS,
    REALTIME_CAPACITY_EXHAUSTED_STATUS,
    REALTIME_SESSION_COUNT_BEFORE_OPEN,
    REALTIME_SESSION_COUNT_AFTER_OPEN,
    REALTIME_SESSION_COUNT_AFTER_CLOSE,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'G, D and H are 2.5, 2.0 and 1.2 seconds. The server queue holds 500 ms, and the client has 800 ms unplayed.',
    captionZh: 'G、D、H 分别是 2.5、2.0、1.2 秒。服务器队列留着 500 ms，客户端有 800 ms 未播放。',
  }, {
    caption: 'Three designs share one interruption. A streaming cascade links recognition, language and speech.',
    captionZh: '三种设计处理同一次打断。streaming cascade 让识别、语言模型和语音生成接力。',
  }, {
    caption: "The old chunk's position decides DROP, ABORT, or FENCE. Delivered audio cannot be recalled.",
    captionZh: '旧 chunk 的位置决定删除、中止或拦截。已交付声音收不回。',
  }, {
    caption: 'Qwen keeps the smaller of delivered and played positions. Those 18 rows and the London correction feed the next answer.',
    captionZh: 'Qwen 取交付和播放位置的较小者。18 行旧回答和「伦敦」纠正一起生成下次回答。',
  }, {
    caption: 'Sentence alignment keeps every sentence whose audio ended by the cut. Sentence 1 and the London correction feed the next answer.',
    captionZh: '句子对齐保留声音结束不晚于切点的所有句子。第 1 句和「伦敦」纠正一起生成下次回答。',
  }, {
    caption: 'MiniCPM-o truncates at complete one-second units. Unit 0 and the London correction feed the next answer.',
    captionZh: 'MiniCPM-o 只按完整的一秒单元裁切。unit 0 和「伦敦」纠正一起生成下次回答。',
  }, {
    caption: 'The server timer adds 150 ms admission and 50 ms to first output. That 200 ms does not measure playback or interruption stop.',
    captionZh: '服务器计时把 150 ms 接纳等待与 50 ms 首输出等待相加。这 200 ms 不测量播放或停答。',
  }, {
    caption: 'FDB turns recordings into stop and response counts. One unexercised sample is excluded; two missing replies stay infinite.',
    captionZh: 'FDB 把录音变成停答和回应的延迟计数。未触发样本不计入，两个无回应记为无穷大。',
  }, {
    caption: 'Three strategies repair history at the same heard position. Deployment comparisons keep server and listener clocks separate.',
    captionZh: '三种策略都在同一播放位置修复记录。部署比较要分开服务器和听者两类时钟。',
  }, {
    caption: 'Open adds one session; close removes it. Shared cap: 128.',
    captionZh: 'open 保存一个 session，close 删除它。共享 deployment 默认最多接纳 128 条连接。',
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  const PHASE_COUNTS = [7, 8, 7, 6, 7, 7, 7, 8, 7, 7];
  const NO_LOOP_BADGE_STEPS = new Set([1, 9]);
  let phase = $state(0);
  let reducedMotion = $state(false);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
    phase = 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reducedMotion = reduce;
    if (reduce) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * 1400));
      const ms = count * 1400 + (step === 7 ? 6800 : 1800);
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const show = (at: number) => (phase >= at ? 1 : 0);
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? [300, 279, 329, 330, 330, 330, 760, 1170, 314, 282][step] : [540, 590, 688, 610, 640, 640, 590, 720, 600, 600][step]);
  const sessionRoute = [
    { key: 'input', en: ['client', 'input'], zh: ['客户端', '输入'] },
    { key: 'inbox', en: ['target', 'inbox'], zh: ['目标', 'inbox'] },
    { key: 'append', en: ['append'], zh: ['append'] },
    { key: 'owners', en: ['owners'], zh: ['owners'] },
    { key: 'pacer', en: ['pacer'], zh: ['pacer'] },
    { key: 'unread', en: ['unread', 'output'], zh: ['未读', '输出'] },
    { key: 'connection', en: ['connection'], zh: ['连接'] },
    { key: 'player', en: ['player'], zh: ['播放器'] },
  ];
  const sessionNodeActive = (key: string) =>
    (phase >= 1 && ['inbox', 'append', 'pacer', 'unread'].includes(key)) ||
    (phase >= 3 && key === 'owners') ||
    (phase >= 6 && ['connection', 'player'].includes(key));
  const seconds = (ms: number) => (ms / 1000).toFixed(1);
  const fdbSamples = [
    { id: 'A', outcome: 'response', stopMs: DUPLEX_STOP_WAIT_MS, responseMs: DUPLEX_RESPONSE_WAIT_MS, gloss: 'finite stop and reply', glossZh: '停答和回应都有限' },
    { id: 'B', outcome: 'speaking_at_end', stopMs: DUPLEX_FDB_SPEAKING_STOP_MS, responseMs: null, gloss: 'R + 0.3 s', glossZh: 'R 后再持续 0.3 秒' },
    { id: 'C', outcome: 'no_response', stopMs: null, responseMs: null, gloss: 'R_C = W · speech to W', glossZh: 'R_C = W · 语音到 W' },
    { id: 'D', outcome: 'not_exercised', stopMs: null, responseMs: null, gloss: 'no speech at S', glossZh: 'S 时没有模型语音' },
  ];
  const fdbScored = fdbSamples.filter((sample) => sample.outcome !== 'not_exercised');
  const fdbResponseCount = fdbScored.filter((sample) => sample.responseMs !== null).length;
  const fdbStoppedCount = fdbScored.filter((sample) => sample.stopMs !== null).length;
  const fdbTime = (ms: number | null) => ms === null ? '∞' : `${seconds(ms)} s`;
  const replyBarWidth = (ms: number, at: number, full: number) => phase >= at ? (ms / DUPLEX_GENERATED_MS) * full : 0;
  const profilerClockX = $derived(phase >= 3 ? 570 : phase >= 2 ? 450 : 90);
  const profilerPhoneClockY = $derived(phase >= 3 ? 325 : phase >= 2 ? 229 : 133);
  const profilerPhoneMsScale = 264 / DUPLEX_PROFILER_READY_TO_OUTPUT_MS;
  const listenerClockX = $derived(phase >= 4 ? 600 : phase >= 3 ? 380 : phase >= 2 ? 340 : 80);
  const listenerX = (ms: number) => 80 + (ms - DUPLEX_INTERRUPTION_START_MS) * 0.2;
  const listenerPhoneScale = 228 / (DUPLEX_NEW_REPLY_WORD_MS - DUPLEX_INTERRUPTION_START_MS);
  const listenerPhoneX = (ms: number) => 36 + (ms - DUPLEX_INTERRUPTION_START_MS) * listenerPhoneScale;
  const listenerPhoneClockX = $derived(listenerPhoneX(phase >= 4 ? DUPLEX_NEW_REPLY_WORD_MS : phase >= 3 ? DUPLEX_INTERRUPTION_END_MS : phase >= 2 ? DUPLEX_OLD_REPLY_STOP_MS : DUPLEX_INTERRUPTION_START_MS));
  const listenerPhoneClockY = $derived(phase >= 3 ? 325 : phase >= 2 ? 233 : 141);
  // Step 4: the row cut happens at phase 4; before it, every generated row is still present.
  const qwenKept = $derived(phase >= 4 ? DUPLEX_QWEN_HEARD_ROWS : DUPLEX_QWEN_GENERATED_ROWS);
  // Steps 5–6: each panel's cards appear whole, then the cut greys what the position drops.
  const cascadeLeftKept = $derived(phase >= 2 ? DUPLEX_CASCADE_DELIVERED_SENTENCES : DUPLEX_CASCADE_SENTENCE_ENDS_MS.length);
  const cascadeRightKept = $derived(phase >= 4 ? DUPLEX_CASCADE_HEARD_SENTENCES : DUPLEX_CASCADE_SENTENCE_ENDS_MS.length);
  const nativeLeftKept = $derived(phase >= 2 ? DUPLEX_NATIVE_DELIVERED_UNIT_COUNT : 3);
  const nativeRightKept = $derived(phase >= 4 ? DUPLEX_NATIVE_HEARD_UNIT_COUNT : 3);
  const recapStrategies = [
    { key: 'qwen', at: 1, title: 'QWEN3-OMNI', titleZh: 'QWEN3-OMNI', result: `${DUPLEX_QWEN_HEARD_ROWS} rows`, resultZh: `${DUPLEX_QWEN_HEARD_ROWS} 行`, detail: `${DUPLEX_QWEN_PREFILL_TEXT_ROWS} text + ${DUPLEX_QWEN_HEARD_ROWS - DUPLEX_QWEN_PREFILL_TEXT_ROWS} sound rows`, detailZh: `${DUPLEX_QWEN_PREFILL_TEXT_ROWS} 行文字 + ${DUPLEX_QWEN_HEARD_ROWS - DUPLEX_QWEN_PREFILL_TEXT_ROWS} 行声音` },
    { key: 'cascade', at: 2, title: 'STREAMING CASCADE', titleZh: 'STREAMING CASCADE', result: 'sentence 1', resultZh: '第 1 句', detail: '“Paris is cold.”', detailZh: '「Paris is cold.」' },
    { key: 'minicpm', at: 3, title: 'MINICPM-O 4.5', titleZh: 'MINICPM-O 4.5', result: `unit ${DUPLEX_NATIVE_LAST_HEARD_UNIT}`, resultZh: `unit ${DUPLEX_NATIVE_LAST_HEARD_UNIT}`, detail: '0–1.0 s · complete unit', detailZh: '0–1.0 秒 · 完整单元' },
  ];
  const realtimeStored = $derived(phase >= 3 && phase < 6);
  const realtimeCount = $derived(phase >= 6 ? REALTIME_SESSION_COUNT_AFTER_CLOSE : phase >= 3 ? REALTIME_SESSION_COUNT_AFTER_OPEN : REALTIME_SESSION_COUNT_BEFORE_OPEN);
  const realtimeNow = $derived([
    t('a client asks for a realtime conversation', '客户端请求一次 realtime 对话'),
    t('the endpoint reads the requested intent', 'endpoint 读取请求要做的任务'),
    t('open constructs one session', 'open 创建一个 session'),
    t('the manager stores it under its session id', 'manager 按 session id 保存它'),
    t('the socket is accepted and the session runs', '连接被接受，session 开始运行'),
    t('finally closes and tears down the session', 'finally 关闭并清理 session'),
    t('the manager deletes the registry entry', 'manager 删除注册表中的这一项'),
  ][phase]);
  const realtimeOperation = $derived([
    `${REALTIME_SESSION_COUNT_BEFORE_OPEN} < ${REALTIME_DEFAULT_MAX_CONNECTIONS} → ${t('capacity check passes', '容量检查通过')}`,
    phone ? 'intent = conversation · default' : `intent = "conversation" · ${t('default when omitted', '缺省时的值')}`,
    phone ? 'new SharedRealtimeSession' : 'session = SharedRealtimeSession(websocket, runtime)',
    'sessions["sess_A"] = session',
    'accept → session.run()',
    `finally → teardown() · ${t('still stored', '仍在注册表')}`,
    'delete sessions["sess_A"] → []',
  ][phase]);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} class:small-text-13={[1, 2, 3, 4, 5, 6, 7, 8, 9].includes(step)} class:compact-history={phone && [0, 2, 3, 4, 5].includes(step)} class:compact-axis={phone && step === 0}>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
      {#if step === 0}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'Delivered is not heard' : 'Old reply: delivered is not heard', '旧回答：交付不等于听过')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'new reply ≠ R · model → connection → player' : 'New constructed old reply · model → server connection → player · one time scale', phone ? '独立新回答 ≠ R · model → connection → player' : '新构造旧回答 · model → server connection → player · 同一把时间尺')}</text>
        <text x={phone ? 18 : 30} y="73" class="label">{t('orange = server queue · red = client unplayed', '橙 = 服务器队列（pacer） · 红 = 客户端未播放')}</text>
        {#if !phone}
          {#each [
            { y: 120, ms: DUPLEX_GENERATED_MS, name: 'MODEL · G', sub: 'generated = 2.5 s', nameZh: 'MODEL · G', subZh: '已生成 = 2.5 秒', at: 1 },
            { y: 205, ms: DUPLEX_DELIVERED_MS, name: 'SERVER CONNECTION · D', sub: 'delivered = 2.0 s', nameZh: 'SERVER CONNECTION · D', subZh: '已交付 = 2.0 秒', at: 2 },
            { y: 290, ms: DUPLEX_HEARD_MS, name: 'PLAYER · H', sub: 'heard = 1.2 s', nameZh: 'PLAYER · H', subZh: '已播放 = 1.2 秒', at: 3 },
          ] as row}
            <g opacity={show(row.at)} style="transition: opacity 300ms">
              <text x="30" y={row.y + 20} class="small strong">{t(row.name, row.nameZh)}</text>
              <text x="30" y={row.y + 42} class="small">{t(row.sub, row.subZh)}</text>
              <rect x="240" y={row.y} width={replyBarWidth(row.ms, row.at, 410)} height="50" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" style="transition: width 900ms" />
              <text x="655" y={row.y + 31} text-anchor="end" class="result">{seconds(row.ms)} s</text>
            </g>
          {/each}
          <g opacity={show(4)} style="transition: opacity 300ms">
            <rect x={240 + (DUPLEX_DELIVERED_MS / DUPLEX_GENERATED_MS) * 410} y="120" width={replyBarWidth(DUPLEX_SERVER_QUEUED_MS, 4, 410)} height="50" rx="7" fill="none" stroke="var(--gen)" stroke-width="3" style="transition: width 900ms" />
            <text x="360" y="393" text-anchor="middle" class="result">G − D = {seconds(DUPLEX_GENERATED_MS)} − {seconds(DUPLEX_DELIVERED_MS)} = {seconds(DUPLEX_SERVER_QUEUED_MS)} s = {DUPLEX_SERVER_QUEUED_MS} ms · {t('server queue', '服务器队列')}</text>
          </g>
          <g opacity={show(5)} style="transition: opacity 300ms">
            <rect x={240 + (DUPLEX_HEARD_MS / DUPLEX_GENERATED_MS) * 410} y="205" width={replyBarWidth(DUPLEX_DELIVERED_UNPLAYED_MS, 5, 410)} height="50" rx="7" fill="none" stroke="var(--eos)" stroke-width="3" style="transition: width 900ms" />
            <text x="360" y="425" text-anchor="middle" class="result">D − H = {seconds(DUPLEX_DELIVERED_MS)} − {seconds(DUPLEX_HEARD_MS)} = {seconds(DUPLEX_DELIVERED_UNPLAYED_MS)} s = {DUPLEX_DELIVERED_UNPLAYED_MS} ms · {t('client unplayed', '客户端未播放')}</text>
          </g>
          <g opacity={show(6)} style="transition: opacity 300ms">
            <text x="360" y="442" text-anchor="middle" class="small strong">max_output_lead_ms = {DUPLEX_DEFAULT_MAX_OUTPUT_LEAD_MS} ms</text>
            <text x="360" y="466" text-anchor="middle" class="small">{t('pacer lead after the first sound leaves · not D − H', 'pacer 在首个声音离开后允许的交付提前量 · 不是 D − H')}</text>
            <text x="360" y="490" text-anchor="middle" class="result">{t('The server can drop 500 ms, not recall 800 ms.', '服务器可删 500 ms，收不回 800 ms。')}</text>
            <text x="360" y="514" text-anchor="middle" class="result">{t('Which three designs repair history next?', '接下来哪三种设计修复记录？')}</text>
          </g>
        {:else}
          {#each [
            { y: 98, ms: DUPLEX_GENERATED_MS, name: 'MODEL · generated = G', nameZh: 'MODEL · 已生成 = G', at: 1 },
            { y: 133, ms: DUPLEX_DELIVERED_MS, name: 'SERVER CONNECTION · delivered = D', nameZh: 'SERVER CONNECTION · 已交付 = D', at: 2 },
            { y: 168, ms: DUPLEX_HEARD_MS, name: 'PLAYER · heard = H', nameZh: 'PLAYER · 已播放 = H', at: 3 },
          ] as row}
            <g opacity={show(row.at)} style="transition: opacity 300ms">
              <text x="18" y={row.y - 8} class="small strong">{t(row.name, row.nameZh)}</text>
              <rect x="18" y={row.y} width={replyBarWidth(row.ms, row.at, 230)} height="20" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" style="transition: width 900ms" />
              <text x="278" y={row.y + 17} text-anchor="end" class="result">{seconds(row.ms)} s</text>
            </g>
          {/each}
          <g opacity={show(4)} style="transition: opacity 300ms">
            <rect x={18 + (DUPLEX_DELIVERED_MS / DUPLEX_GENERATED_MS) * 230} y="98" width={replyBarWidth(DUPLEX_SERVER_QUEUED_MS, 4, 230)} height="20" rx="6" fill="none" stroke="var(--gen)" stroke-width="3" style="transition: width 900ms" />
            <text x="150" y="201" text-anchor="middle" class="result">G − D = {DUPLEX_SERVER_QUEUED_MS} ms · {t('server queue', '服务器队列')}</text>
          </g>
          <g opacity={show(5)} style="transition: opacity 300ms">
            <rect x={18 + (DUPLEX_HEARD_MS / DUPLEX_GENERATED_MS) * 230} y="133" width={replyBarWidth(DUPLEX_DELIVERED_UNPLAYED_MS, 5, 230)} height="20" rx="6" fill="none" stroke="var(--eos)" stroke-width="3" style="transition: width 900ms" />
            <text x="150" y="221" text-anchor="middle" class="result">D − H = {DUPLEX_DELIVERED_UNPLAYED_MS} ms · {t('client unplayed', '客户端未播放')}</text>
          </g>
          <g opacity={show(6)} style="transition: opacity 300ms">
            <text x="150" y="238" text-anchor="middle" class="small strong">max_output_lead_ms = {DUPLEX_DEFAULT_MAX_OUTPUT_LEAD_MS} ms</text>
            <text x="150" y="257" text-anchor="middle" class="small">{t('pacer lead after first sound leaves · not D − H', 'pacer 在首个声音离开后的交付提前量 · 不是 D − H')}</text>
            <text x="150" y="276" text-anchor="middle" class="small strong">{t('500 ms can drop · 800 ms cannot be recalled', '500 ms 可删 · 800 ms 收不回')}</text>
            <text x="150" y="294" text-anchor="middle" class="small">{t('Which 3 designs repair history next?', '哪三种设计接着修复记录？')}</text>
          </g>
        {/if}
        {#if !phone}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed times · delivery is not playback', '构造时刻 · 交付记录不是播放证明')}</text>
        {/if}
      {:else if step === 1}
        <text x={phone ? 18 : 30} y={phone ? 24 : 30} class="title">{t(phone ? '3 designs' : 'Three strategies, one interruption', phone ? '三种策略' : '三种策略，同一次打断')}</text>
        {#if phone}
          <text x="110" y="24" class="label">{t('blue=designs', '蓝=策略')}</text>
        {:else}
          <text x="30" y="55" class="label">{t('alternatives, not three stages in one pipeline', '三种替代方案，不是一条流水线里的三段')}</text>
          <text x="30" y="79" class="label">{t('blue = strategy map · orange = shared interruption', '蓝 = 策略地图 · 橙 = 共用的打断')}</text>
        {/if}
        {#if !phone}
          {#each [
            { x: 30, n: '1 of 3', name: 'turn-based', model: 'Qwen3-Omni', lines: ['VAD detects speech', '800 ms silence ends a turn', 'new speech stops a reply'], linesZh: ['VAD 检测语音', '800 ms 静音结束一轮', '回答时新语音触发打断'], ref: 'Ch. 21 Step 1', refZh: '第 21 章第 1 步', at: 1 },
            { x: 265, n: '2 of 3', name: 'streaming cascade', model: 'ASR → LLM → TTS', lines: ['ASR: sound → text', 'LLM: text → reply', 'TTS: reply → sound'], linesZh: ['ASR：声音 → 文字', 'LLM：文字 → 回答', 'TTS：回答 → 声音'], ref: 'separate services', refZh: '不同服务接力', at: 2 },
            { x: 500, n: '3 of 3', name: 'native full-duplex', model: 'MiniCPM-o 4.5', lines: [`${DUPLEX_NATIVE_UNIT_MS / 1000} s units arrive in replies`, 'model picks listen/speak', 'each second'], linesZh: [`回答时也接收 ${DUPLEX_NATIVE_UNIT_MS / 1000} 秒声音单元`, '模型选择听或说', '每秒决定一次'], ref: 'Ch. 21 Steps 1–2', refZh: '第 21 章第 1–2 步', at: 3 },
          ] as card}
            {@const received = phase >= card.at + 3}
            <g opacity={show(card.at)} style="transition: opacity 300ms">
              <rect x={card.x} y="112" width="190" height="294" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
              <rect x={card.x + 98} y="124" width="76" height="24" rx="6" fill={received ? 'var(--gen-soft)' : 'var(--bg)'} stroke={received ? 'var(--gen)' : 'var(--faint)'} style="transition: fill 300ms, stroke 300ms" />
              <text x={card.x + 136} y="141" text-anchor="middle" class="code">{received ? t('“London”', '「伦敦」') : t('input: —', '输入：—')}</text>
              <text x={card.x + 16} y="140" class="small strong">{card.n}</text>
              <text x={card.x + 16} y="174" class="small strong">{card.name}</text>
              <text x={card.x + 16} y="204" class="code">{card.model}</text>
              {#each card.lines as line, i}
                <text x={card.x + 16} y={249 + i * 34} class="small">{t(line, card.linesZh[i])}</text>
              {/each}
              <text x={card.x + 16} y="378" class="small">{t(card.ref, card.refZh)}</text>
            </g>
          {/each}
          <g opacity={show(4)} style="transition: opacity 300ms">
            <rect x="120" y="438" width="480" height="56" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="360" y="472" text-anchor="middle" class="small strong">{t('same interruption: “No, I meant London.”', '同一次打断：「不对，我说的是伦敦。」')}</text>
          </g>
          <g opacity={show(7)} style="transition: opacity 300ms">
            <text x="360" y="538" text-anchor="middle" class="result">{t('Which old outputs can the graph delete first?', '修改对话记录前，图能先删掉哪些旧输出？')}</text>
          </g>
        {:else}
          {#each [
            { y: 34, title: '1 of 3 · Qwen3-Omni', lines: ['turn-based · VAD detects speech', '800 ms quiet ends turn', 'new speech stops a reply'], linesZh: ['轮替 · VAD 检测语音', '800 ms 静音结束一轮', '回答时新语音触发打断'], at: 1 },
            { y: 101, title: '2 of 3 · streaming cascade', lines: ['ASR: sound → text', 'LLM: text → reply', 'TTS: reply → sound'], linesZh: ['ASR：声音 → 文字', 'LLM：文字 → 回答', 'TTS：回答 → 声音'], at: 2 },
            { y: 168, title: '3 of 3 · MiniCPM-o 4.5', lines: [`full duplex · ${DUPLEX_NATIVE_UNIT_MS / 1000} s units arrive in replies`, 'model picks listen/speak each second', 'Ch. 21 Steps 1–2'], linesZh: [`full duplex · 回答时也接收 ${DUPLEX_NATIVE_UNIT_MS / 1000} 秒声音单元`, '模型每秒选择听或说', '第 21 章第 1–2 步'], at: 3 },
          ] as card}
            {@const received = phase >= card.at + 3}
            <g opacity={show(card.at)} style="transition: opacity 300ms">
              <rect x="18" y={card.y} width="264" height="65" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
              <rect x="202" y={card.y + 2} width="66" height="18" rx="5" fill={received ? 'var(--gen-soft)' : 'var(--bg)'} stroke={received ? 'var(--gen)' : 'var(--faint)'} style="transition: fill 300ms, stroke 300ms" />
              <text x="235" y={card.y + 15} text-anchor="middle" class="code">{received ? t('“London”', '「伦敦」') : t('input: —', '输入：—')}</text>
              <text x="32" y={card.y + 16} class="small strong">{card.title}</text>
              {#each card.lines as line, i}
                <text x="32" y={card.y + 31 + i * 15} class="small">{t(line, card.linesZh[i])}</text>
              {/each}
            </g>
          {/each}
          <g opacity={show(4)} style="transition: opacity 300ms">
            <rect x="18" y="237" width="264" height="36" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="251" text-anchor="middle" class="small strong">{t('orange=input: “No, I meant London.”', '橙色=输入：“No, I meant London.”')}</text>
            <text x="150" y="267" text-anchor="middle" class="case-detail" opacity={show(7)} style="transition: opacity 300ms">{t('Which old outputs can be deleted? · no speed test', '哪些旧输出能先删掉？· 不比较速度')}</text>
          </g>
        {/if}
        {#if !phone}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Different models and services; this map does not compare their speed.', '不同模型和服务；这张地图不比较速度。')}</text>
        {/if}
      {:else if step === 2}
        <text x={phone ? 18 : 30} y={phone ? 22 : 30} class="title">{t(phone ? 'Position → action' : 'Old reply: position decides the action', phone ? '位置决定怎么处理' : '旧回答：位置决定怎么处理')}</text>
        {#if !phone}
          <text x="30" y="55" class="label">{t('Session graph = the route between client input, stage owners and player', 'Session graph = 连接客户端输入、stage owner 和播放器的路线')}</text>
          <text x="30" y="79" class="label">{t('blue = old reply · orange = client input · red = interrupt action or fence', '蓝 = 旧回答 · 橙 = 客户端输入 · 红 = 打断处理或边界')}</text>
        {/if}
        {#if !phone}
          <text data-control-edge x="30" y="105" class="small strong">{t('dialog ─INTERRUPT→ control hook → LLM + TTS', 'dialog ─INTERRUPT→ control hook → LLM + TTS')}</text>
          <text x="390" y="105" class="small">{t('control hook = stage control input', 'control hook = stage 的控制入口')}</text>
          <g transform="translate(0 28)">
          {#each sessionRoute as node, i}
            {@const active = sessionNodeActive(node.key)}
            <rect x={23 + i * 86} y="105" width="72" height="64" rx="8" fill={node.key === 'input' ? 'var(--gen-soft)' : active ? 'var(--accent-soft)' : 'var(--bg)'} stroke={node.key === 'input' ? 'var(--gen)' : active ? 'var(--accent)' : 'var(--line)'} style="transition: fill 300ms, stroke 300ms" />
            <text x={59 + i * 86} y={node.en.length > 1 ? 132 : 143} text-anchor="middle" class="route">{t(node.en[0], node.zh[0])}</text>
            {#if node.en.length > 1}
              <text x={59 + i * 86} y="153" text-anchor="middle" class="route">{t(node.en[1], node.zh[1])}</text>
            {/if}
            {#if i < sessionRoute.length - 1}
              <text x={102 + i * 86} y="143" text-anchor="middle" class="route">→</text>
            {/if}
          {/each}
          <text x="360" y="192" text-anchor="middle" class="small">{t('append = work request · owners = stage copies · pacer = send timer', 'append = 工作请求 · owners = stage 副本 · pacer = 发送计时器')}</text>
          <text x="360" y="212" text-anchor="middle" class="small">{t('unread output = not taken by the connection', 'unread output = 连接还没有取走的输出')}</text>

          <rect x="30" y="238" width="210" height="212" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="135" y="265" text-anchor="middle" class="small strong">{t('A · STILL QUEUED', 'A · 仍在队列')}</text>
          <text x="135" y="287" text-anchor="middle" class="case-detail">{t('at the interrupt', '打断到来时')}</text>
          <g opacity={show(1)} style="transition: opacity 300ms">
            <rect x="50" y="306" width="170" height="42" rx="7" fill={phase >= 2 ? 'var(--bg)' : 'var(--accent-soft)'} stroke={phase >= 2 ? 'var(--eos)' : 'var(--accent)'} stroke-dasharray={phase >= 2 ? '5 3' : 'none'} style="transition: fill 300ms, stroke 300ms" />
            <text x="135" y="332" text-anchor="middle" class="small">{t('old chunk · case A', '旧 chunk · 情况 A')}</text>
            <text x="135" y="378" text-anchor="middle" class="result" fill={phase >= 2 ? 'var(--eos)' : 'var(--fg)'}>{phase >= 2 ? t('DROP', '删除') : t('QUEUED', '排队')}</text>
            <text x="135" y="406" text-anchor="middle" class="case-detail">{t('target inbox · unsent append', '目标 inbox · 未送出 append')}</text>
            <text x="135" y="426" text-anchor="middle" class="case-detail">{t('pacer · unread output', 'pacer · 未读输出')}</text>
          </g>

          <rect x="255" y="238" width="210" height="212" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="360" y="265" text-anchor="middle" class="small strong">{t('B · SUBMITTED TO OWNERS', 'B · 已提交给 owners')}</text>
          <text x="360" y="287" text-anchor="middle" class="case-detail">{t('already running', '已经在运行')}</text>
          <g opacity={show(3)} style="transition: opacity 300ms">
            <rect x="275" y="306" width="170" height="42" rx="7" fill={phase >= 4 ? 'var(--bg)' : 'var(--accent-soft)'} stroke={phase >= 4 ? 'var(--eos)' : 'var(--accent)'} stroke-dasharray={phase >= 4 ? '5 3' : 'none'} style="transition: fill 300ms, stroke 300ms" />
            <text x="360" y="332" text-anchor="middle" class="small">{t('old chunk · case B', '旧 chunk · 情况 B')}</text>
            <text x="360" y="378" text-anchor="middle" class="result" fill={phase >= 4 ? 'var(--eos)' : 'var(--fg)'}>{phase >= 4 ? t('ABORT', '中止') : t('RUNNING', '运行中')}</text>
            <text x="360" y="406" text-anchor="middle" class="case-detail">PREEMPTING → ABORT</text>
            <text x="360" y="426" text-anchor="middle" class="case-detail">{t('only PREEMPTING asks for abort', '只有 PREEMPTING 才请求中止')}</text>
          </g>

          <rect x="480" y="238" width="210" height="212" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="585" y="265" text-anchor="middle" class="small strong">{t('C · LATE OLD OUTPUT', 'C · 迟到的旧输出')}</text>
          <text x="585" y="287" text-anchor="middle" class="case-detail">{t('after the interrupt', '打断之后')}</text>
          <g opacity={show(5)} style="transition: opacity 300ms">
            <line x1="650" y1="304" x2="650" y2="354" stroke="var(--eos)" stroke-width="3" stroke-dasharray="6 4" />
            <g transform={`translate(${phase >= 6 ? 25 : 0} 0)`} style="transition: transform 600ms">
              <rect x="500" y="306" width="125" height="42" rx="7" fill="var(--accent-soft)" stroke={phase >= 6 ? 'var(--eos)' : 'var(--accent)'} style="transition: stroke 300ms" />
              <text x="562" y="332" text-anchor="middle" class="small">{t('old chunk · C', '旧 chunk · C')}</text>
            </g>
            <text x="585" y="378" text-anchor="middle" class="result" fill={phase >= 6 ? 'var(--eos)' : 'var(--fg)'}>{phase >= 6 ? t('FENCE · BLOCK', '边界 · 挡住') : t('APPROACHING', '正在靠近')}</text>
            <text x="585" y="406" text-anchor="middle" class="case-detail">{t('before unread output', '进入未读输出前')}</text>
            <text x="585" y="426" text-anchor="middle" class="case-detail">{t('and the player', '和播放器')}</text>
          </g>

          <g opacity={show(6)} style="transition: opacity 300ms">
            <rect x="30" y="474" width="330" height="66" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="195" y="500" text-anchor="middle" class="small strong">{t('client input · KEEP', '客户端输入 · 保留')}</text>
            <text x="195" y="526" text-anchor="middle" class="small">“No, I meant London.”</text>
            <rect x="380" y="474" width="310" height="66" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="535" y="500" text-anchor="middle" class="small strong">connection D = {seconds(DUPLEX_DELIVERED_MS)} s · {t('CANNOT RECALL', '收不回来')}</text>
            <text x="535" y="526" text-anchor="middle" class="case-detail">player H = {seconds(DUPLEX_HEARD_MS)} s · {DUPLEX_DELIVERED_UNPLAYED_MS} ms {t('outside queues', '在队列之外')}</text>
            <text x="360" y="570" text-anchor="middle" class="result">D − H = {DUPLEX_DELIVERED_UNPLAYED_MS} ms {t('outside the graph queues', '已在图的队列之外')}</text>
            <text x="360" y="604" text-anchor="middle" class="small strong">{t('How many reply rows does Qwen keep?', 'Qwen 会保留旧回答的多少行？')}</text>
          </g>
          </g>
        {:else}
          <text data-control-edge x="18" y="42" class="case-detail">{t('dialog ─INTERRUPT→ control hook → LLM + TTS', 'dialog ─INTERRUPT→ control hook → LLM + TTS')}</text>
          <text x="18" y="60" class="case-detail">{t('hook = stage control input · separate A/B/C', 'hook = stage 控制入口 · 独立 A/B/C')}</text>
          <text x="18" y="77" class="case-detail">{t('blue = old · orange = input · red = interrupt', '蓝 = 旧回答 · 橙 = 输入 · 红 = 打断')}</text>
          <g transform="translate(0 6)">
          <text x="18" y="85" class="route" fill="var(--gen)">{t('client input', '客户端输入')}</text>
          <text x="82" y="85" class="route">→</text>
          <text x="94" y="85" class="route" fill={sessionNodeActive('inbox') ? 'var(--accent)' : 'var(--fg)'}>{t('target inbox', '目标 inbox')}</text>
          <text x="166" y="85" class="route">→</text>
          <text x="180" y="85" class="route" fill={sessionNodeActive('append') ? 'var(--accent)' : 'var(--fg)'}>append</text>
          <text x="220" y="85" class="route">→</text>
          <text x="240" y="85" class="route" fill={sessionNodeActive('owners') ? 'var(--accent)' : 'var(--fg)'}>owners</text>
          <text x="18" y="109" class="route">↳</text>
          <text x="34" y="109" class="route" fill={sessionNodeActive('pacer') ? 'var(--accent)' : 'var(--fg)'}>pacer</text>
          <text x="66" y="109" class="route">→</text>
          <text x="83" y="109" class="route" fill={sessionNodeActive('unread') ? 'var(--accent)' : 'var(--fg)'}>{t('unread output', '未读输出')}</text>
          <text x="160" y="109" class="route">→</text>
          <text x="175" y="109" class="route" fill={sessionNodeActive('connection') ? 'var(--accent)' : 'var(--fg)'}>{t('connection', '连接')}</text>
          <text x="235" y="109" class="route">→</text>
          <text x="255" y="109" class="route" fill={sessionNodeActive('player') ? 'var(--accent)' : 'var(--fg)'}>{t('player', '播放器')}</text>
          <text x="150" y="128" text-anchor="middle" class="case-detail">{t('append = work request · owners = stage copies', 'append = 工作请求 · owners = stage 副本')}</text>
          <text x="150" y="143" text-anchor="middle" class="case-detail">{t('pacer = send timer · unread output = not taken', 'pacer = 发送计时器 · 未读输出 = 还没取走')}</text>
          </g>
          <g transform="translate(0 14)">
          <g opacity={show(1)} style="transition: opacity 300ms">
            <rect x="18" y="149" width="264" height="34" rx="6" fill={phase >= 2 ? 'var(--bg)' : 'var(--accent-soft)'} stroke={phase >= 2 ? 'var(--eos)' : 'var(--accent)'} stroke-dasharray={phase >= 2 ? '5 3' : 'none'} />
            <text x="26" y="163" class="case-detail" fill={phase >= 2 ? 'var(--eos)' : 'var(--fg)'}>{phase >= 2 ? t('old A · QUEUED → DROP', '旧 A · 排队 → 删除') : t('old A · QUEUED', '旧 A · 排队')}</text>
            <text x="26" y="177" class="case-detail">{t('inbox · append · pacer · unread', 'inbox · append · pacer · 未读')}</text>
          </g>
          <g opacity={show(3)} style="transition: opacity 300ms">
            <rect x="18" y="185" width="264" height="34" rx="6" fill={phase >= 4 ? 'var(--bg)' : 'var(--accent-soft)'} stroke={phase >= 4 ? 'var(--eos)' : 'var(--accent)'} stroke-dasharray={phase >= 4 ? '5 3' : 'none'} />
            <text x="26" y="199" class="case-detail" fill={phase >= 4 ? 'var(--eos)' : 'var(--fg)'}>{phase >= 4 ? t('old B · RUNNING → ABORT', '旧 B · 运行 → 中止') : t('old B · RUNNING', '旧 B · 运行')}</text>
            <text x="26" y="213" class="case-detail">{t('owners · PREEMPTING only', 'owners · 仅 PREEMPTING')}</text>
          </g>
          <g opacity={show(5)} style="transition: opacity 300ms">
            <rect x="18" y="221" width="264" height="34" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <line x1="165" y1="225" x2="165" y2="246" stroke="var(--eos)" stroke-width="2" stroke-dasharray="4 3" />
            <g transform={`translate(${phase >= 6 ? 65 : 0} 0)`} style="transition: transform 600ms">
              <rect x="24" y="225" width="68" height="18" rx="5" fill="var(--accent-soft)" stroke={phase >= 6 ? 'var(--eos)' : 'var(--accent)'} />
              <text x="58" y="238" text-anchor="middle" class="case-detail">{t('old C', '旧 C')}</text>
            </g>
            <text x="178" y="238" class="case-detail" fill={phase >= 6 ? 'var(--eos)' : 'var(--fg)'}>{phase >= 6 ? t('LATE → FENCE BLOCK', '迟到 → 边界挡住') : t('LATE', '迟到')}</text>
            <text x="150" y="250" text-anchor="middle" class="case-detail">{t('before unread output + player', '进入未读输出和播放器前')}</text>
          </g>

          <g opacity={show(6)} style="transition: opacity 300ms">
            <rect x="18" y="257" width="264" height="20" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="272" text-anchor="middle" class="case-detail">{t('client input · KEEP', '客户端输入 · 保留')} · “No, I meant London.”</text>
            <text x="150" y="293" text-anchor="middle" class="case-detail">D {seconds(DUPLEX_DELIVERED_MS)} s: {t('no recall', '收不回')} · H {seconds(DUPLEX_HEARD_MS)} s · D−H {DUPLEX_DELIVERED_UNPLAYED_MS} ms {t('outside', '在队列外')}</text>
            <text x="150" y="307" text-anchor="middle" class="case-detail">{t('How many reply rows does Qwen keep?', 'Qwen 会保留旧回答的多少行？')}</text>
          </g>
          </g>
        {/if}
        {#if !phone}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed alternatives A/B/C · D and H reuse Step 1 · playback is not undone.', '构造的独立情况 A/B/C · D、H 沿用第 1 步 · 不撤销已播放声音。')}</text>
        {/if}
      {:else if step === 3}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? '1 of 3 · Qwen3-Omni' : 'History repair · 1 of 3 · Qwen3-Omni', phone ? '1/3 · Qwen3-Omni' : '对话记录修复 · 1/3 · Qwen3-Omni')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'row = one saved token position' : 'row = one token position saved in thinker history', phone ? 'row = 记录里的一个 token 位置' : 'row = thinker 记录里保存的一个 token 位置')}</text>
        <text x={phone ? 18 : 30} y="79" class="label">{t(phone ? '80 ms = 1 sound row · first 3 = text' : 'one 80 ms codec frame adds one reply-sound row; three text rows come first', phone ? '80 ms = 一行声音 · 前 3 行是文字' : '每个 80 ms codec 帧增加一行回答声音，前面先有三行文字')}</text>
        {#if !phone}
          <rect x="170" y="105" width="380" height="61" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y="132" text-anchor="middle" class="small strong">min(D, H) = min({seconds(DUPLEX_DELIVERED_MS)}, {seconds(DUPLEX_HEARD_MS)}) = {seconds(Math.min(DUPLEX_DELIVERED_MS, DUPLEX_HEARD_MS))} s</text>
          <text x={W / 2} y="155" text-anchor="middle" class="small">{t('a later client report can only move the cut back', '客户端后来的报告只能把切点往前挪')}</text>
        {/if}
        {#if !phone}
          <g opacity={show(1)} style="transition: opacity 300ms">
            <text x="30" y="202" class="small strong">{t(`GENERATED REPLY · ${DUPLEX_QWEN_GENERATED_ROWS} ROWS`, `生成的回答 · ${DUPLEX_QWEN_GENERATED_ROWS} 行`)}</text>
            <text x="690" y="202" text-anchor="end" class="small">{t('blue = kept · grey = removed', '蓝 = 保留 · 灰 = 删除')}</text>
            {#each Array(DUPLEX_QWEN_GENERATED_ROWS) as _, i}
              <rect x={30 + i * 19} y="224" width="16" height="45" rx="3" fill={i < qwenKept ? 'var(--accent-soft)' : 'var(--bg)'} stroke={i < qwenKept ? 'var(--accent)' : 'var(--faint)'} style="transition: fill 300ms, stroke 300ms" />
            {/each}
            <text x="30" y="337" class="small">{DUPLEX_QWEN_PREFILL_TEXT_ROWS} + floor({DUPLEX_GENERATED_MS} ÷ {DUPLEX_QWEN_CODEC_FRAME_MS}) = {DUPLEX_QWEN_GENERATED_ROWS} {t('rows', '行')}</text>
          </g>
          <g opacity={show(2)} style="transition: opacity 300ms">
            <line x1={30 + DUPLEX_QWEN_DELIVERED_ROWS * 19 - 3} y1="211" x2={30 + DUPLEX_QWEN_DELIVERED_ROWS * 19 - 3} y2="283" stroke="var(--muted)" stroke-width="2" stroke-dasharray="4 3" />
            <text x={30 + DUPLEX_QWEN_DELIVERED_ROWS * 19 - 3} y="303" text-anchor="middle" class="small">D · {DUPLEX_QWEN_DELIVERED_ROWS}</text>
            <text x="30" y="361" class="small">{DUPLEX_QWEN_GENERATED_SOUND_ROWS} × {DUPLEX_QWEN_CODEC_FRAME_MS} = {DUPLEX_QWEN_COMPLETE_SOUND_MS} ms · {DUPLEX_QWEN_REMAINDER_MS} ms {t('tail is not a full row', '尾巴不足一行')}</text>
            <text x="360" y="386" text-anchor="middle" class="result">D: {DUPLEX_QWEN_PREFILL_TEXT_ROWS} + floor({DUPLEX_DELIVERED_MS} ÷ {DUPLEX_QWEN_CODEC_FRAME_MS}) = {DUPLEX_QWEN_DELIVERED_ROWS}</text>
          </g>
          <g opacity={show(3)} style="transition: opacity 300ms">
            <line x1={30 + DUPLEX_QWEN_HEARD_ROWS * 19 - 3} y1="211" x2={30 + DUPLEX_QWEN_HEARD_ROWS * 19 - 3} y2="283" stroke="var(--eos)" stroke-width="3" />
            <text x={30 + DUPLEX_QWEN_HEARD_ROWS * 19 - 3} y="303" text-anchor="middle" class="small strong">H cut · {DUPLEX_QWEN_HEARD_ROWS}</text>
            <text x="360" y="429" text-anchor="middle" class="result">H: {DUPLEX_QWEN_PREFILL_TEXT_ROWS} + floor({DUPLEX_HEARD_MS} ÷ {DUPLEX_QWEN_CODEC_FRAME_MS}) = {DUPLEX_QWEN_HEARD_ROWS}</text>
          </g>
          <g opacity={show(4)} style="transition: opacity 300ms">
            <rect x="170" y="457" width="380" height="52" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="360" y="489" text-anchor="middle" class="result">{t(`KEEP ${DUPLEX_QWEN_HEARD_ROWS} ROWS · NOT ${DUPLEX_QWEN_HEARD_ROWS} WORDS`, `保留 ${DUPLEX_QWEN_HEARD_ROWS} 行 · 不是 ${DUPLEX_QWEN_HEARD_ROWS} 个词`)}</text>
          </g>
          <g opacity={show(5)} style="transition: opacity 300ms">
            <rect x="30" y="516" width="660" height="70" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="360" y="537" text-anchor="middle" class="small strong">{t('NEXT MODEL INPUT · 3 prefill rows + 15 sound rows = 18', '下一次模型输入 · 3 行 prefill + 15 行声音 = 18 行')}</text>
            <text x="360" y="560" text-anchor="middle" class="small">{t('+ user: “No, I meant London.” → thinker → next answer', '+ user：「不对，我说的是伦敦。」→ thinker → 下次回答')}</text>
            <text x="360" y="582" text-anchor="middle" class="small">{t('800 ms delivered but unheard · not in this input', '800 ms 已交付但未播放 · 不进入这次输入')}</text>
          </g>
        {:else}
          <rect x="18" y="82" width="264" height="43" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="100" text-anchor="middle" class="small">min(D, H) = min(2.0, 1.2) = 1.2 s</text>
          <text x="18" y="119" class="small">{t('later cut: back only', '切点只能往前挪')}</text>
          <text x="282" y="119" text-anchor="end" class="small">{t('blue keep · grey drop', '蓝留 · 灰删')}</text>
          <g opacity={show(1)} style="transition: opacity 300ms">
            <text x="18" y="136" class="small strong">{t(`ROWS · 3 + floor(2500 ÷ 80) = ${DUPLEX_QWEN_GENERATED_ROWS}`, `行数 · 3 + floor(2500 ÷ 80) = ${DUPLEX_QWEN_GENERATED_ROWS}`)}</text>
            {#each Array(DUPLEX_QWEN_GENERATED_ROWS) as _, i}
              <rect x={18 + (i % 17) * 15} y={145 + Math.floor(i / 17) * 24} width="12" height="18" rx="3" fill={i < qwenKept ? 'var(--accent-soft)' : 'var(--bg)'} stroke={i < qwenKept ? 'var(--accent)' : 'var(--faint)'} style="transition: fill 300ms, stroke 300ms" />
            {/each}
          </g>
          <g opacity={show(2)} style="transition: opacity 300ms">
            <line x1={18 + (DUPLEX_QWEN_DELIVERED_ROWS - 17) * 15 - 3} y1="142" x2={18 + (DUPLEX_QWEN_DELIVERED_ROWS - 17) * 15 - 3} y2="190" stroke="var(--muted)" stroke-width="2" stroke-dasharray="3 2" />
            <text x="150" y="205" text-anchor="middle" class="result">D: 3 + floor(2000 ÷ 80) = {DUPLEX_QWEN_DELIVERED_ROWS}</text>
          </g>
          <g opacity={show(3)} style="transition: opacity 300ms">
            <line x1={18 + (DUPLEX_QWEN_HEARD_ROWS - 17) * 15 - 3} y1="142" x2={18 + (DUPLEX_QWEN_HEARD_ROWS - 17) * 15 - 3} y2="190" stroke="var(--eos)" stroke-width="2" />
            <text x="150" y="225" text-anchor="middle" class="result">H: 3 + floor(1200 ÷ 80) = {DUPLEX_QWEN_HEARD_ROWS}</text>
          </g>
          <g opacity={show(4)} style="transition: opacity 300ms">
            <text x="150" y="244" text-anchor="middle" class="small strong">{phase >= 5 ? t('NEXT · 3 prefill + 15 sound = 18 rows', '下次 · 3 行 prefill + 15 行声音 = 18 行') : t(`KEEP ${DUPLEX_QWEN_HEARD_ROWS} ROWS`, `保留 ${DUPLEX_QWEN_HEARD_ROWS} 行`)}</text>
          </g>
          <g opacity={show(5)} style="transition: opacity 300ms">
            <rect x="18" y="252" width="264" height="54" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="269" text-anchor="middle" class="small">{t('+ user: “No, I meant London.”', '+ user：「不对，我说的是伦敦。」')}</text>
            <text x="150" y="287" text-anchor="middle" class="small">{t('→ thinker → next answer', '→ thinker → 下次回答')}</text>
            <text x="150" y="303" text-anchor="middle" class="small">{t('800 ms delivered, unheard · dropped', '800 ms 已交付未播放 · 删除')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? '31 × 80 = 2480 ms · 20 ms tail · full rows only' : 'Only complete 80 ms codec rows count; this is a token-history cut, not word alignment.', phone ? '31 × 80 = 2480 ms · 尾巴 20 ms · 只数完整行' : '只数完整的 80 ms codec 行；这是 token 记录切点，不是逐词对齐。')}</text>
      {:else if step === 4}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? '2/3 · cascade' : 'History repair · 2 of 3 · streaming cascade', phone ? '2/3 · cascade' : '对话记录修复 · 2/3 · streaming cascade')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'alignment = text matched to audio times' : 'alignment = matching reply text to audio end times', phone ? '对齐 = 文字对应声音结束时刻' : '对齐 = 把回答文字对应到声音结束时刻')}</text>
        <text x={phone ? 18 : 30} y="79" class="label">{t(phone ? 'blue = kept · grey = removed' : 'blue = sentences kept · grey = sentences removed', phone ? '蓝 = 保留 · 灰 = 删除' : '蓝 = 保留的句子 · 灰 = 删除的句子')}</text>
        {#if !phone}
          <g opacity={show(1)} style="transition: opacity 300ms">
            <rect x="30" y="112" width="320" height="329" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="46" y="141" class="small strong">{t('BEFORE CLIENT H · D = 2.0 s', '客户端 H 之前 · D = 2.0 秒')}</text>
            {#each ['Paris is cold.', 'Bring a coat.', 'See you there.'] as sentence, i}
              <rect x="46" y={169 + i * 71} width="288" height="54" rx="8" fill={i < cascadeLeftKept ? 'var(--accent-soft)' : 'var(--bg)'} stroke={i < cascadeLeftKept ? 'var(--accent)' : 'var(--faint)'} style="transition: fill 300ms, stroke 300ms" />
              <text x="60" y={191 + i * 71} class="small strong">{i + 1} · {sentence}</text>
              <text x="60" y={213 + i * 71} class="small">{t('audio ends', '声音结束')} · {seconds(DUPLEX_CASCADE_SENTENCE_ENDS_MS[i])} s · {i < cascadeLeftKept ? t('KEEP', '保留') : t('DROP', '删除')}</text>
            {/each}
          </g>
          <g opacity={show(2)} style="transition: opacity 300ms">
            <text x="190" y="420" text-anchor="middle" class="result">{t(`KEEP ${DUPLEX_CASCADE_DELIVERED_SENTENCES} SENTENCES`, `保留 ${DUPLEX_CASCADE_DELIVERED_SENTENCES} 句`)}</text>
          </g>
          <g opacity={show(3)} style="transition: opacity 300ms">
            <rect x="370" y="112" width="320" height="329" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="386" y="141" class="small strong">{t('AFTER CLIENT H · min = 1.2 s', '客户端 H 之后 · 较小值 = 1.2 秒')}</text>
            {#each ['Paris is cold.', 'Bring a coat.', 'See you there.'] as sentence, i}
              <rect x="386" y={169 + i * 71} width="288" height="54" rx="8" fill={i < cascadeRightKept ? 'var(--accent-soft)' : 'var(--bg)'} stroke={i < cascadeRightKept ? 'var(--accent)' : 'var(--faint)'} style="transition: fill 300ms, stroke 300ms" />
              <text x="400" y={191 + i * 71} class="small strong">{i + 1} · {sentence}</text>
              <text x="400" y={213 + i * 71} class="small">{t('audio ends', '声音结束')} · {seconds(DUPLEX_CASCADE_SENTENCE_ENDS_MS[i])} s · {i < cascadeRightKept ? t('KEEP', '保留') : t('DROP', '删除')}</text>
            {/each}
          </g>
          <g opacity={show(4)} style="transition: opacity 300ms">
            <text x="530" y="420" text-anchor="middle" class="result">{t(`KEEP ${DUPLEX_CASCADE_HEARD_SENTENCES} SENTENCE`, `保留 ${DUPLEX_CASCADE_HEARD_SENTENCES} 句`)}</text>
          </g>
          <g opacity={show(5)} style="transition: opacity 300ms">
            <text x="360" y="486" text-anchor="middle" class="result">{t('last sentence end ≤ min(D, H) = 1,200 ms', '最后保留句的结束时刻 ≤ min(D, H) = 1,200 ms')}</text>
            <text x="360" y="510" text-anchor="middle" class="small">{t('No gaps · sentence 2 = 1.0–2.0 s', '句间无空档 · 第 2 句 = 1.0–2.0 秒')}</text>
            <text x="360" y="534" text-anchor="middle" class="small strong">{t('1,200 − 1,000 = 200 ms heard + 800 ms delivered but unheard · both drop sentence 2', '1,200 − 1,000 = 200 ms 已听 + 800 ms 已交付未播放 · 第 2 句都删除')}</text>
          </g>
          <g opacity={show(6)} style="transition: opacity 300ms">
            <rect x="30" y="550" width="660" height="62" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="360" y="575" text-anchor="middle" class="small strong">{t('NEXT MODEL INPUT · assistant: “Paris is cold.”', '下一次模型输入 · assistant：「Paris is cold.」')}</text>
            <text x="360" y="599" text-anchor="middle" class="small">{t('+ user: “No, I meant London.” → LLM → next answer', '+ user：「不对，我说的是伦敦。」→ LLM → 下次回答')}</text>
          </g>
        {:else}
          <text x="18" y="96" class="small strong">{t('sentence · audio end', '句子 · 声音结束')}</text>
          <text x="206" y="96" text-anchor="middle" class="small strong">D = 2.0 s</text>
          <text x="264" y="96" text-anchor="middle" class="small strong" opacity={show(3)}>H = 1.2 s</text>
          {#each ['Paris is cold.', 'Bring a coat.', 'See you there.'] as sentence, i}
            <g opacity={show(1)} style="transition: opacity 300ms">
              <rect x="18" y={102 + i * 32} width="264" height="27" rx="6" fill="var(--bg)" stroke="var(--line)" />
              <text x="26" y={121 + i * 32} class="small">{i + 1} · {sentence} · {seconds(DUPLEX_CASCADE_SENTENCE_ENDS_MS[i])} s</text>
              <text x="206" y={121 + i * 32} text-anchor="middle" class="small" fill={i < cascadeLeftKept ? 'var(--accent)' : 'var(--muted)'}>{i < cascadeLeftKept ? t('KEEP', '留') : t('DROP', '删')}</text>
              <text x="264" y={121 + i * 32} text-anchor="middle" class="small" fill={i < cascadeRightKept ? 'var(--accent)' : 'var(--muted)'} opacity={show(3)}>{i < cascadeRightKept ? t('KEEP', '留') : t('DROP', '删')}</text>
            </g>
          {/each}
          <g opacity={show(5)} style="transition: opacity 300ms">
            <text x="150" y="201" text-anchor="middle" class="small">{t('min = 1,200 ms · sentence 2 = 1.0–2.0 s', '较小值 = 1,200 ms · 第 2 句 = 1.0–2.0 秒')}</text>
            <text x="150" y="221" text-anchor="middle" class="result">1,200 − 1,000 = 200 ms {t('heard · DROP', '已听 · 删除')}</text>
            <text x="150" y="241" text-anchor="middle" class="small">{t('800 ms delivered, unheard · DROP', '800 ms 已交付未播放 · 删除')}</text>
          </g>
          <g opacity={show(6)} style="transition: opacity 300ms">
            <rect x="18" y="249" width="264" height="55" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="267" text-anchor="middle" class="small strong">{t('NEXT · assistant: “Paris is cold.”', '下次 · assistant：「Paris is cold.」')}</text>
            <text x="150" y="285" text-anchor="middle" class="small">{t('+ user: “No, I meant London.”', '+ user：「不对，我说的是伦敦。」')}</text>
            <text x="150" y="301" text-anchor="middle" class="small">{t('→ LLM → next answer', '→ LLM → 下次回答')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Default: sentence alignment' : 'Default method: sentence. Forced or ASR alignment can retain finer prefixes; not drawn here.', phone ? '默认使用句子对齐' : '默认 method: sentence。forced 或 ASR 对齐能保留更细前缀，本图不展开。')}</text>
      {:else if step === 5}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? '3 of 3 · MiniCPM-o 4.5' : 'History repair · 3 of 3 · MiniCPM-o 4.5', phone ? '3/3 · MiniCPM-o 4.5' : '对话记录修复 · 3/3 · MiniCPM-o 4.5')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'cancel D → truncate H · whole units only' : 'client truncate = keep only complete one-second units', phone ? 'cancel D → truncate H · 只留完整单元' : '客户端 truncate = 只保留完整的一秒单元')}</text>
        <text x={phone ? 18 : 30} y="79" class="label">{t(phone ? 'blue = kept · grey = dropped' : 'blue = units kept · grey = units dropped', phone ? '蓝 = 保留 · 灰 = 删除' : '蓝 = 保留的单元 · 灰 = 删除的单元')}</text>
        {#if !phone}
          <g opacity={show(1)} style="transition: opacity 300ms">
            <rect x="30" y="112" width="320" height="329" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="46" y="141" class="small strong">{t('response.cancel · D = 2.0 s', 'response.cancel · D = 2.0 秒')}</text>
            {#each [0, 1, 2] as unit}
              <rect x="46" y={169 + unit * 71} width="288" height="54" rx="8" fill={unit < nativeLeftKept ? 'var(--accent-soft)' : 'var(--bg)'} stroke={unit < nativeLeftKept ? 'var(--accent)' : 'var(--faint)'} style="transition: fill 300ms, stroke 300ms" />
              <text x="60" y={191 + unit * 71} class="small strong">unit {unit} · {unit < 2 ? t(`audio ends ${unit + 1}.0 s`, `声音在 ${unit + 1}.0 秒结束`) : t('not delivered', '尚未交付')}</text>
              <text x="60" y={213 + unit * 71} class="small">{unit < nativeLeftKept ? t('KEEP IN HISTORY', '留在记录里') : t('DROP', '删除')}</text>
            {/each}
          </g>
          <g opacity={show(2)} style="transition: opacity 300ms">
            <text x="190" y="420" text-anchor="middle" class="result">{t(`KEEP THROUGH UNIT ${DUPLEX_NATIVE_LAST_DELIVERED_UNIT}`, `保留到 unit ${DUPLEX_NATIVE_LAST_DELIVERED_UNIT}`)}</text>
          </g>
          <g opacity={show(3)} style="transition: opacity 300ms">
            <rect x="370" y="112" width="320" height="329" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="386" y="141" class="small strong">{t('client truncate · H = 1.2 s', '客户端 truncate · H = 1.2 秒')}</text>
            {#each [0, 1, 2] as unit}
              <rect x="386" y={169 + unit * 71} width="288" height="54" rx="8" fill={unit < nativeRightKept ? 'var(--accent-soft)' : 'var(--bg)'} stroke={unit < nativeRightKept ? 'var(--accent)' : 'var(--faint)'} style="transition: fill 300ms, stroke 300ms" />
              <text x="400" y={191 + unit * 71} class="small strong">unit {unit} · {unit < 2 ? t(`audio ends ${unit + 1}.0 s`, `声音在 ${unit + 1}.0 秒结束`) : t('not delivered', '尚未交付')}</text>
              <text x="400" y={213 + unit * 71} class="small">{unit < nativeRightKept ? t('KEEP IN HISTORY', '留在记录里') : t('DROP', '删除')}</text>
            {/each}
          </g>
          <g opacity={show(4)} style="transition: opacity 300ms">
            <text x="530" y="420" text-anchor="middle" class="result">{t(`KEEP THROUGH UNIT ${DUPLEX_NATIVE_LAST_HEARD_UNIT}`, `保留到 unit ${DUPLEX_NATIVE_LAST_HEARD_UNIT}`)}</text>
          </g>
          <g opacity={show(5)} style="transition: opacity 300ms">
            <text x="360" y="486" text-anchor="middle" class="result">floor(min(D, H) ÷ {DUPLEX_NATIVE_UNIT_MS}) = {DUPLEX_NATIVE_HEARD_UNIT_COUNT} {t('complete unit', '个完整单元')}</text>
            <rect x="80" y="510" width="560" height="52" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="360" y="542" text-anchor="middle" class="small strong">{t('1,200 − 1,000 = 200 ms heard + 800 ms delivered but unheard · both drop unit 1', '1,200 − 1,000 = 200 ms 已听 + 800 ms 已交付未播放 · unit 1 都删除')}</text>
          </g>
          <g opacity={show(6)} style="transition: opacity 300ms">
            <rect x="30" y="572" width="660" height="44" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="360" y="590" text-anchor="middle" class="small strong">{t('NEXT MODEL INPUT · unit 0 (0–1.0 s)', '下一次模型输入 · unit 0（0–1.0 秒）')}</text>
            <text x="360" y="610" text-anchor="middle" class="small">{t('+ user: “No, I meant London.” → thinker → next answer', '+ user：「不对，我说的是伦敦。」→ thinker → 下次回答')}</text>
          </g>
        {:else}
          <text x="18" y="96" class="small strong">{t('unit · audio end', '单元 · 声音结束')}</text>
          <text x="206" y="96" text-anchor="middle" class="small strong">D = 2.0 s</text>
          <text x="264" y="96" text-anchor="middle" class="small strong" opacity={show(3)}>H = 1.2 s</text>
          {#each [0, 1, 2] as unit}
            <g opacity={show(1)} style="transition: opacity 300ms">
              <rect x="18" y={102 + unit * 32} width="264" height="27" rx="6" fill="var(--bg)" stroke="var(--line)" />
              <text x="26" y={121 + unit * 32} class="small">unit {unit} · {unit < 2 ? t(`ends ${unit + 1}.0 s`, `${unit + 1}.0 秒结束`) : t('not delivered', '尚未交付')}</text>
              <text x="206" y={121 + unit * 32} text-anchor="middle" class="small" fill={unit < nativeLeftKept ? 'var(--accent)' : 'var(--muted)'}>{unit < nativeLeftKept ? t('KEEP', '留') : t('DROP', '删')}</text>
              <text x="264" y={121 + unit * 32} text-anchor="middle" class="small" fill={unit < nativeRightKept ? 'var(--accent)' : 'var(--muted)'} opacity={show(3)}>{unit < nativeRightKept ? t('KEEP', '留') : t('DROP', '删')}</text>
            </g>
          {/each}
          <g opacity={show(5)} style="transition: opacity 300ms">
            <text x="150" y="201" text-anchor="middle" class="result">floor(min(D, H) ÷ 1000) = {DUPLEX_NATIVE_HEARD_UNIT_COUNT} {t('unit', '个单元')}</text>
            <text x="150" y="221" text-anchor="middle" class="result">1,200 − 1,000 = 200 ms {t('heard · DROP', '已听 · 删除')}</text>
            <text x="150" y="241" text-anchor="middle" class="small">{t('800 ms delivered, unheard · DROP', '800 ms 已交付未播放 · 删除')}</text>
          </g>
          <g opacity={show(6)} style="transition: opacity 300ms">
            <rect x="18" y="249" width="264" height="55" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="267" text-anchor="middle" class="small strong">{t('NEXT · unit 0 (0–1.0 s)', '下次 · unit 0（0–1.0 秒）')}</text>
            <text x="150" y="285" text-anchor="middle" class="small">{t('+ user: “No, I meant London.”', '+ user：「不对，我说的是伦敦。」')}</text>
            <text x="150" y="301" text-anchor="middle" class="small">{t('→ thinker → next answer', '→ thinker → 下次回答')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Unit indices start at 0' : 'Unit indices start at 0. Later user audio returns as forced-listen units; not drawn here.', phone ? 'unit 编号从 0 开始' : 'unit 编号从 0 开始。后续用户声音会作为强制 listening 单元补回，本图不展开。')}</text>
      {:else if step === 6}
        <text x={phone ? 18 : 30} y="30" class="title">{t('Server timing', '服务器计时')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'Unit = work for one append' : 'Unit = the work done for one append through the Session stages', phone ? 'Unit = 一个 append 完成的工作' : 'Unit = 一个 append 经过各个 Session stage 时完成的工作')}</text>
        <text x={phone ? 18 : 30} y="79" class="label">{t(phone ? 'blue = admission · orange = to output' : 'blue = ready to admitted · orange = admitted to first output', phone ? '蓝 = 接纳 · 橙 = 到首输出' : '蓝 = 就绪到接纳 · 橙 = 接纳到首个输出')}</text>
        {#if !phone}
          <g opacity={show(1)} style="transition: opacity 300ms">
            <text x="90" y="126" class="small strong">ready</text>
            <text x="90" y="150" class="small">{t('all required input present', '需要的输入都到齐')}</text>
          </g>
          <g opacity={show(2)} style="transition: opacity 300ms">
            <rect x="90" y="184" width={phase >= 2 ? DUPLEX_PROFILER_READY_TO_ADMITTED_MS * 2.4 : 0} height="58" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" style="transition: width 900ms" />
            <text x={90 + DUPLEX_PROFILER_READY_TO_ADMITTED_MS * 1.2} y="219" text-anchor="middle" class="result">{DUPLEX_PROFILER_READY_TO_ADMITTED_MS} ms</text>
            <text x="450" y="126" text-anchor="middle" class="small strong">admitted</text>
            <text x="450" y="150" text-anchor="middle" class="small">{t('coordinator accepts', 'coordinator 接纳')}</text>
          </g>
          <g opacity={show(3)} style="transition: opacity 300ms">
            <rect x={90 + DUPLEX_PROFILER_READY_TO_ADMITTED_MS * 2.4} y="184" width={phase >= 3 ? DUPLEX_PROFILER_ADMITTED_TO_OUTPUT_MS * 2.4 : 0} height="58" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" style="transition: width 900ms" />
            <text x={90 + DUPLEX_PROFILER_READY_TO_ADMITTED_MS * 2.4 + DUPLEX_PROFILER_ADMITTED_TO_OUTPUT_MS * 1.2} y="219" text-anchor="middle" class="result">{DUPLEX_PROFILER_ADMITTED_TO_OUTPUT_MS} ms</text>
            <text x="570" y="126" text-anchor="middle" class="small strong">first output</text>
            <text x="570" y="150" text-anchor="middle" class="small">{t('output buffer', '输出缓冲')}</text>
          </g>
          <g opacity={show(1)} style="transition: opacity 300ms">
            <line x1="90" y1="174" x2="90" y2="252" stroke="var(--fg)" stroke-width="2" transform={`translate(${profilerClockX - 90} 0)`} style="transition: transform 900ms" />
            <text x={profilerClockX} y="270" text-anchor="middle" class="small">{t('Unit clock', 'Unit 时钟')}</text>
          </g>
          <g opacity={show(4)} style="transition: opacity 300ms">
            <text x="360" y="298" text-anchor="middle" class="result">ready_to_first_output = {DUPLEX_PROFILER_READY_TO_ADMITTED_MS} + {DUPLEX_PROFILER_ADMITTED_TO_OUTPUT_MS} = {DUPLEX_PROFILER_READY_TO_OUTPUT_MS} ms</text>
          </g>
          <g opacity={show(5)} style="transition: opacity 300ms">
            <rect x="60" y="338" width="285" height="83" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text x="202" y="371" text-anchor="middle" class="small strong">{t('NOT client first audio', '不等于客户端首音')}</text>
            <text x="202" y="399" text-anchor="middle" class="small">{t('the first output may be text', '首个输出可能是文字')}</text>
          </g>
          <g opacity={show(6)} style="transition: opacity 300ms">
            <rect x="375" y="338" width="285" height="83" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text x="517" y="371" text-anchor="middle" class="small strong">{t('NOT old-audio stop', '不等于旧声音停止')}</text>
            <text x="517" y="399" text-anchor="middle" class="small">{t('no playback endpoint here', '这里没有播放端点')}</text>
            <text x="360" y="489" text-anchor="middle" class="small strong">{t('This clock explains server queueing and work, not what the listener heard.', '这个时钟解释服务器排队和工作，不说明听者听到了什么。')}</text>
            <text x="360" y="544" text-anchor="middle" class="result">{t('Which two waits can the listener measure?', '听者能测量哪两段等待？')}</text>
          </g>
        {:else}
          <g opacity={show(1)} style="transition: opacity 300ms">
            <circle cx="38" cy="133" r="7" fill="var(--accent)" />
            <text x="58" y="129" class="small strong">{t('ready', '就绪')}</text>
            <text x="58" y="153" class="small">{t('required input present', '需要的输入到齐')}</text>
          </g>
          <g opacity={show(2)} style="transition: opacity 300ms">
            <circle cx="38" cy="229" r="7" fill="var(--gen)" />
            <text x="58" y="225" class="small strong">{t('admitted', '接纳')}</text>
            <text x="58" y="249" class="small">{t('coordinator accepts', 'coordinator 接纳')}</text>
            <rect x="18" y="386" width={phase >= 2 ? DUPLEX_PROFILER_READY_TO_ADMITTED_MS * profilerPhoneMsScale : 0} height="55" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" style="transition: width 900ms" />
            <text x={18 + DUPLEX_PROFILER_READY_TO_ADMITTED_MS * profilerPhoneMsScale / 2} y="420" text-anchor="middle" class="result">{DUPLEX_PROFILER_READY_TO_ADMITTED_MS} ms</text>
          </g>
          <g opacity={show(3)} style="transition: opacity 300ms">
            <circle cx="38" cy="325" r="7" fill="var(--fg)" />
            <text x="58" y="321" class="small strong">{t('first output', '首个输出')}</text>
            <text x="58" y="345" class="small">{t('content enters output buffer', '内容进入输出缓冲')}</text>
            <rect x="18" y="453" width={phase >= 3 ? DUPLEX_PROFILER_ADMITTED_TO_OUTPUT_MS * profilerPhoneMsScale : 0} height="55" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" style="transition: width 900ms" />
            <text x={18 + DUPLEX_PROFILER_ADMITTED_TO_OUTPUT_MS * profilerPhoneMsScale / 2} y="487" text-anchor="middle" class="result">{DUPLEX_PROFILER_ADMITTED_TO_OUTPUT_MS} ms</text>
          </g>
          <g opacity={show(1)} style="transition: opacity 300ms">
            <circle cx="38" cy={profilerPhoneClockY} r="11" fill="var(--bg)" stroke="var(--fg)" stroke-width="2" style="transition: cy 900ms" />
            <text x="150" y="724" text-anchor="middle" class="small">{t('ring = Unit clock', '圆环 = Unit 时钟')}</text>
          </g>
          <g opacity={show(4)} style="transition: opacity 300ms">
            <text x="150" y="550" text-anchor="middle" class="result">total = {DUPLEX_PROFILER_READY_TO_ADMITTED_MS} + {DUPLEX_PROFILER_ADMITTED_TO_OUTPUT_MS} = {DUPLEX_PROFILER_READY_TO_OUTPUT_MS} ms</text>
          </g>
          <g opacity={show(5)} style="transition: opacity 300ms">
            <text x="150" y="598" text-anchor="middle" class="small strong">{t('NOT first audio · NOT audio stop', '不等于首音 · 不等于停答')}</text>
            <text x="150" y="626" text-anchor="middle" class="small">{t('First output may be text.', '首个输出可能是文字。')}</text>
          </g>
          <g opacity={show(6)} style="transition: opacity 300ms">
            <text x="150" y="690" text-anchor="middle" class="small strong">{t('Next: listener-side waits', '下一步：听者测量的等待')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'profiler = server timer · fixed test values' : 'The profiler records server timing. Fixed test values; each Unit is timed before results are combined.', phone ? 'profiler = 服务器计时工具 · 固定测试值' : 'profiler 记录服务器耗时。这里使用固定测试值；先计算每个 Unit，再汇总。')}</text>
      {:else if step === 7}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'FDB · recordings to counts' : 'FDB · FROM RECORDINGS TO LATENCY COUNTS', phone ? 'FDB · 从录音到计数' : 'FDB · 从录音到延迟计数')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{phone ? t('S = start · R = end · W = recording end', 'S = 开始 · R = 结束 · W = 录音末尾') : t('S = interruption starts · R = interruption ends · W = recording end', 'S = 开始打断 · R = 打断结束 · W = 录音末尾')}</text>
        <text x={phone ? 18 : 30} y="76" class="label">{t(phone ? 'orange = user · red = old · blue = new' : 'orange = user correction · red = old reply · blue = new reply · grey dashes = waiting', phone ? '橙 = 用户 · 红 = 旧 · 蓝 = 新 · 灰虚线 = 等待' : '橙 = 用户纠正 · 红 = 旧回答 · 蓝 = 新回答 · 灰虚线 = 等待')}</text>
        {#if !phone}
          <g opacity={show(1)} style="transition: opacity 300ms">
            <text x="30" y="122" class="small strong">{t('SAMPLE A · USER', '样本 A · 用户')}</text>
            <rect x={listenerX(DUPLEX_INTERRUPTION_START_MS)} y="112" width={(DUPLEX_INTERRUPTION_END_MS - DUPLEX_INTERRUPTION_START_MS) * 0.2} height="45" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="80" y="97" text-anchor="middle" class="result">S · {seconds(DUPLEX_INTERRUPTION_START_MS)}</text>
            <text x="380" y="97" text-anchor="middle" class="result">R · {seconds(DUPLEX_INTERRUPTION_END_MS)}</text>
            <text x="230" y="141" text-anchor="middle" class="small strong">“No, I meant London.”</text>
          </g>
          <g opacity={show(2)} style="transition: opacity 300ms">
            <text x="30" y="190" class="small strong">{t('SAMPLE A · OLD REPLY', '样本 A · 旧回答')}</text>
            <rect x="80" y="203" width={phase >= 2 ? (DUPLEX_OLD_REPLY_STOP_MS - DUPLEX_INTERRUPTION_START_MS) * 0.2 : 0} height="45" rx="7" fill="var(--eos-soft)" stroke="var(--eos)" style="transition: width 900ms" />
            <text x="340" y="190" text-anchor="middle" class="result">L · {seconds(DUPLEX_OLD_REPLY_STOP_MS)}</text>
            <text x="340" y="232" text-anchor="middle" class="small strong">{t('old speech segment ends', '旧语音段结束')}</text>
          </g>
          <g opacity={show(3)} style="transition: opacity 300ms">
            <text x="30" y="322" class="small strong">{t('SAMPLE A · NEW REPLY', '样本 A · 新回答')}</text>
            <rect x="380" y="303" width={phase >= 4 ? (DUPLEX_NEW_REPLY_WORD_MS - DUPLEX_INTERRUPTION_END_MS) * 0.2 : 0} height="45" rx="7" fill="var(--bg)" stroke="var(--faint)" stroke-dasharray="5 3" style="transition: width 900ms" />
            <text x={phase >= 4 ? 490 : 380} y="331" text-anchor={phase >= 4 ? 'middle' : 'start'} class="small">{t('no new ASR word yet', '还没有新 ASR 词')}</text>
          </g>
          <g opacity={show(4)} style="transition: opacity 300ms">
            <rect x="600" y="303" width="90" height="45" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="600" y="290" text-anchor="middle" class="result">N · {seconds(DUPLEX_NEW_REPLY_WORD_MS)}</text>
            <text x="645" y="332" text-anchor="middle" class="small strong">{t('first ASR word', '首个 ASR 词')}</text>
          </g>
          <g opacity={show(1)} style="transition: opacity 300ms">
            <line x1="80" y1="92" x2="80" y2="358" stroke="var(--fg)" stroke-width="2" transform={`translate(${listenerClockX - 80} 0)`} style="transition: transform 900ms" />
            <text x={listenerClockX} y="371" text-anchor="middle" class="small">{t('recorded clock', '录音时钟')}</text>
          </g>
          <g opacity={show(5)} style="transition: opacity 300ms">
            <rect x="50" y="384" width="295" height="70" rx="10" fill="var(--eos-soft)" stroke="var(--eos)" />
            <text x="197" y="413" text-anchor="middle" class="small strong">{t('A · stop wait', 'A · 停答等待')}</text>
            <text x="197" y="440" text-anchor="middle" class="result">L − S = {seconds(DUPLEX_OLD_REPLY_STOP_MS)} − {seconds(DUPLEX_INTERRUPTION_START_MS)} = {seconds(DUPLEX_STOP_WAIT_MS)} s</text>
          </g>
          <g opacity={show(6)} style="transition: opacity 300ms">
            <rect x="375" y="384" width="295" height="70" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="522" y="413" text-anchor="middle" class="small strong">{t('A · response wait', 'A · 回应等待')}</text>
            <text x="522" y="440" text-anchor="middle" class="result">N − R = {seconds(DUPLEX_NEW_REPLY_WORD_MS)} − {seconds(DUPLEX_INTERRUPTION_END_MS)} = {seconds(DUPLEX_RESPONSE_WAIT_MS)} s</text>
          </g>
          <g opacity={show(7)} style="transition: opacity 300ms">
            <text x="360" y="474" text-anchor="middle" class="small">{t('∞ = NO OBSERVED ENDPOINT · NOT ZERO · COUNTS IN n', '∞ = 没观察到端点 · 不是零 · 仍计入 n')}</text>
            <text x="360" y="500" text-anchor="middle" class="small strong">{t(`MEASUREMENT BOUNDARY · A–D USE ONE RULE · selected ${fdbSamples.length} → scored ${fdbScored.length}`, `测量边界 · A–D 同规则 · 入选 ${fdbSamples.length} → 计分 ${fdbScored.length}`)}</text>
            <text x="360" y="524" text-anchor="middle" class="small">{t('n = all scored · responses/stopped = finite · cells = stop / reply', 'n = 全部计分样本 · responses/stopped = 有限值 · 格内 = 停答 / 回应')}</text>
            {#each fdbSamples as sample, i}
              <rect x={30 + i * 175} y="538" width="140" height="68" rx="9" fill="var(--bg)" stroke={sample.outcome === 'not_exercised' ? 'var(--faint)' : 'var(--line)'} />
              <text x={30 + i * 175 + 70} y="558" text-anchor="middle" class="small strong">{sample.id} · {sample.outcome}</text>
              <text x={30 + i * 175 + 70} y="578" text-anchor="middle" class="result">{sample.outcome === 'not_exercised' ? t('EXCLUDED', '排除') : `${fdbTime(sample.stopMs)} · ${fdbTime(sample.responseMs)}`}</text>
              <text x={30 + i * 175 + 70} y="598" text-anchor="middle" class="small">{t(sample.gloss, sample.glossZh)}</text>
            {/each}
            <text x="360" y="620" text-anchor="middle" class="result">response_latency_s: n={fdbScored.length} · responses={fdbResponseCount} · ∞={fdbScored.length - fdbResponseCount}</text>
            <text x="360" y="644" text-anchor="middle" class="result">stop_latency_s: n={fdbScored.length} · stopped={fdbStoppedCount} · ∞={fdbScored.length - fdbStoppedCount}</text>
            <text x="360" y="674" text-anchor="middle" class="small strong">{t('Next: three repairs and two clocks', '下一步：三种修复与两类时钟')}</text>
          </g>
        {:else}
          <g opacity={show(1)} style="transition: opacity 300ms">
            <text x="150" y="112" text-anchor="middle" class="small strong">{t(`A · USER · S = ${seconds(DUPLEX_INTERRUPTION_START_MS)} · R = ${seconds(DUPLEX_INTERRUPTION_END_MS)}`, `A · 用户 · S = ${seconds(DUPLEX_INTERRUPTION_START_MS)} · R = ${seconds(DUPLEX_INTERRUPTION_END_MS)}`)}</text>
            <rect x={listenerPhoneX(DUPLEX_INTERRUPTION_START_MS)} y="124" width={(DUPLEX_INTERRUPTION_END_MS - DUPLEX_INTERRUPTION_START_MS) * listenerPhoneScale} height="34" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
          </g>
          <g opacity={show(2)} style="transition: opacity 300ms">
            <text x="150" y="204" text-anchor="middle" class="small strong">{t(`A · OLD REPLY · L = ${seconds(DUPLEX_OLD_REPLY_STOP_MS)}`, `A · 旧回答 · L = ${seconds(DUPLEX_OLD_REPLY_STOP_MS)}`)}</text>
            <rect x={listenerPhoneX(DUPLEX_INTERRUPTION_START_MS)} y="216" width={phase >= 2 ? (DUPLEX_OLD_REPLY_STOP_MS - DUPLEX_INTERRUPTION_START_MS) * listenerPhoneScale : 0} height="34" rx="7" fill="var(--eos-soft)" stroke="var(--eos)" style="transition: width 900ms" />
          </g>
          <g opacity={show(3)} style="transition: opacity 300ms">
            <text x="150" y="296" text-anchor="middle" class="small strong">{phase >= 4 ? t(`A · NEW REPLY · N = ${seconds(DUPLEX_NEW_REPLY_WORD_MS)}`, `A · 新回答 · N = ${seconds(DUPLEX_NEW_REPLY_WORD_MS)}`) : t('A · NEW REPLY · no new ASR word yet', 'A · 新回答 · 还没有新 ASR 词')}</text>
            <rect x={listenerPhoneX(DUPLEX_INTERRUPTION_END_MS)} y="308" width={phase >= 4 ? (DUPLEX_NEW_REPLY_WORD_MS - DUPLEX_INTERRUPTION_END_MS) * listenerPhoneScale : 0} height="34" rx="7" fill="var(--bg)" stroke="var(--faint)" stroke-dasharray="5 3" style="transition: width 900ms" />
            {#if phase >= 4}
              <rect x={listenerPhoneX(DUPLEX_NEW_REPLY_WORD_MS) - 8} y="308" width="8" height="34" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
            {/if}
          </g>
          <g opacity={show(1)} style="transition: opacity 300ms">
            <circle cx={listenerPhoneClockX} cy={listenerPhoneClockY} r="7" fill="var(--bg)" stroke="var(--fg)" stroke-width="2" style="transition: cx 900ms, cy 900ms" />
            <text x="150" y="380" text-anchor="middle" class="small">{t('ring = recorded clock', '圆环 = 录音时钟')}</text>
          </g>
          <g opacity={show(4)} style="transition: opacity 300ms">
            <rect x="18" y="397" width="264" height="119" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="150" y="428" text-anchor="middle" class="small strong">{t('SAME HISTORY CUT AS STEPS 4–6', '与第 4–6 步相同的历史切点')}</text>
            <text x="150" y="460" text-anchor="middle" class="result">Qwen {DUPLEX_QWEN_HEARD_ROWS} · cascade {DUPLEX_CASCADE_HEARD_SENTENCES}</text>
            <text x="150" y="491" text-anchor="middle" class="result">MiniCPM-o unit {DUPLEX_NATIVE_LAST_HEARD_UNIT}</text>
          </g>
          <g opacity={show(5)} style="transition: opacity 300ms">
            <rect x="18" y="533" width="264" height="62" rx="9" fill="var(--eos-soft)" stroke="var(--eos)" />
            <text x="150" y="559" text-anchor="middle" class="small strong">{t('A · stop wait', 'A · 停答等待')}</text>
            <text x="150" y="585" text-anchor="middle" class="result">L − S = {seconds(DUPLEX_OLD_REPLY_STOP_MS)} − {seconds(DUPLEX_INTERRUPTION_START_MS)} = {seconds(DUPLEX_STOP_WAIT_MS)} s</text>
          </g>
          <g opacity={show(6)} style="transition: opacity 300ms">
            <rect x="18" y="611" width="264" height="62" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="637" text-anchor="middle" class="small strong">{t('A · response wait', 'A · 回应等待')}</text>
            <text x="150" y="663" text-anchor="middle" class="result">N − R = {seconds(DUPLEX_NEW_REPLY_WORD_MS)} − {seconds(DUPLEX_INTERRUPTION_END_MS)} = {seconds(DUPLEX_RESPONSE_WAIT_MS)} s</text>
            <text x="150" y="711" text-anchor="middle" class="small">{t('recorded speech · not the server clock', '录下的语音 · 不是服务器时钟')}</text>
          </g>
          <g opacity={show(7)} style="transition: opacity 300ms">
            <rect x="18" y="730" width="264" height="350" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="150" y="754" text-anchor="middle" class="small strong">{t(`MEASUREMENT BOUNDARY · selected ${fdbSamples.length} → scored ${fdbScored.length}`, `测量边界 · 入选 ${fdbSamples.length} → 计分 ${fdbScored.length}`)}</text>
            <text x="150" y="778" text-anchor="middle" class="small">{t('∞ = no observed end · not zero · counts in n', '∞ = 没观察到端点 · 不是零 · 计入 n')}</text>
            <text x="150" y="802" text-anchor="middle" class="small">{t('n = all scored · finite = responses/stopped', 'n = 全部计分样本 · 有限 = responses/stopped')}</text>
            {#each fdbSamples as sample, i}
              <text x="30" y={832 + i * 48} class="small strong">{sample.id} · {sample.outcome}</text>
              <text x="30" y={854 + i * 48} class="small">{sample.outcome === 'not_exercised' ? t('EXCLUDED', '排除') : `${fdbTime(sample.stopMs)} · ${fdbTime(sample.responseMs)}`} · {t(sample.gloss, sample.glossZh)}</text>
            {/each}
            <text x="150" y="1032" text-anchor="middle" class="result">response: n={fdbScored.length} · responses={fdbResponseCount} · ∞={fdbScored.length - fdbResponseCount}</text>
            <text x="150" y="1056" text-anchor="middle" class="result">stop: n={fdbScored.length} · stopped={fdbStoppedCount} · ∞={fdbScored.length - fdbStoppedCount}</text>
            <text x="150" y="1100" text-anchor="middle" class="small strong">{t('Next: three repairs and two clocks', '下一步：三种修复与两类时钟')}</text>
            <text x="150" y="1124" text-anchor="middle" class="small">{t('Which Qwen profile carries both?', '哪种 Qwen 配置同时带上它们？')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Full-Duplex Bench (FDB) v1.0 scores recorded speech.', 'Full-Duplex Bench (FDB) v1.0 给录下的语音评分。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Constructed · N = first ASR word at/after R' : 'Constructed example. N is the first ASR word at or after R, not necessarily first audio.', phone ? '构造算例 · N = 不早于 R 的首个 ASR 词' : '构造算例。N 是不早于 R 的首个 ASR 词，不一定是首个声音。')}</text>
      {:else if step === 8}
        <text x={phone ? 16 : 30} y={phone ? 20 : 30} class="title">{t('Three repairs, two clocks', '三种修复，两类时钟')}</text>
        <text x={phone ? 16 : 30} y={phone ? 39 : 55} class="label">“No, I meant London.” · H = {seconds(DUPLEX_HEARD_MS)} s</text>
        <text x={phone ? 16 : 30} y={phone ? 56 : 79} class="label">{t('kept history + correction → next answer', '保留记录 + 纠正 → 下次回答')}</text>
        {#each recapStrategies as item, i}
          {@const x = phone ? 16 + i * 91 : 30 + i * 225}
          {@const y = phone ? 68 : 130}
          <g data-recap={item.key} opacity={show(item.at)} style="transition: opacity 350ms">
            <rect {x} {y} width={phone ? 86 : 210} height={phone ? 82 : 180} rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <rect x={x + (phone ? 6 : 14)} y={y + (phone ? 7 : 15)} width={phone ? 6 : 10} height={phone ? 6 : 10} rx="2" fill="var(--accent)" />
            {#if phone}
              <text x={x + 16} y={y + 15} class="route strong">{item.key === 'qwen' ? 'QWEN' : item.key === 'cascade' ? 'CASCADE' : 'MINICPM'}</text>
              <text x={x + 43} y={y + 35} text-anchor="middle" class="route strong">{t(item.result, item.resultZh)}</text>
              <text x={x + 43} y={y + 53} text-anchor="middle" class="route">{item.key === 'qwen' ? t(`${DUPLEX_QWEN_PREFILL_TEXT_ROWS} text rows`, `${DUPLEX_QWEN_PREFILL_TEXT_ROWS} 行文字`) : item.key === 'cascade' ? '“Paris is cold.”' : '0–1.0 s'}</text>
              {#if item.key !== 'cascade'}
                <text x={x + 43} y={y + 68} text-anchor="middle" class="route">{item.key === 'qwen' ? t(`+${DUPLEX_QWEN_HEARD_ROWS - DUPLEX_QWEN_PREFILL_TEXT_ROWS} sound rows`, `+${DUPLEX_QWEN_HEARD_ROWS - DUPLEX_QWEN_PREFILL_TEXT_ROWS} 行声音`) : t('complete unit', '完整单元')}</text>
              {/if}
            {:else}
              <text x={x + 30} y={y + 25} class="small strong">{t(item.title, item.titleZh)}</text>
              <text x={x + 105} y={y + 65} text-anchor="middle" class="result">{t(item.result, item.resultZh)}</text>
              <text x={x + 105} y={y + 94} text-anchor="middle" class="small">{t(item.detail, item.detailZh)}</text>
              <text x={x + 105} y={y + 124} text-anchor="middle" class="small">H = {seconds(DUPLEX_HEARD_MS)} s</text>
              <text x={x + 105} y={y + 151} text-anchor="middle" class="small">+ London → {t('next answer', '下次回答')}</text>
            {/if}
          </g>
        {/each}
        {#if !phone}
          <g data-recap="server-clock" opacity={show(4)} style="transition: opacity 350ms">
            <rect x="30" y="340" width="315" height="150" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <rect x="44" y="355" width="10" height="10" rx="2" fill="var(--gen)" />
            <text x="60" y="365" class="small strong">{t('SERVER CLOCK · Step 7', '服务器时钟 · 第 7 步')}</text>
            <text x="187" y="400" text-anchor="middle" class="small">ready → admitted → first output</text>
            <text x="187" y="431" text-anchor="middle" class="result">{DUPLEX_PROFILER_READY_TO_ADMITTED_MS} + {DUPLEX_PROFILER_ADMITTED_TO_OUTPUT_MS} = {DUPLEX_PROFILER_READY_TO_OUTPUT_MS} ms</text>
            <text x="187" y="461" text-anchor="middle" class="small">{t('first output may be text · not playback', '首个输出可能是文字 · 不是播放')}</text>
          </g>
          <g data-recap="listener-clock" opacity={show(5)} style="transition: opacity 350ms">
            <rect x="375" y="340" width="315" height="150" rx="10" fill="var(--eos-soft)" stroke="var(--eos)" />
            <rect x="389" y="355" width="10" height="10" rx="2" fill="var(--eos)" />
            <text x="405" y="365" class="small strong">{t('LISTENER CLOCK · Step 8', '听者时钟 · 第 8 步')}</text>
            <text x="532" y="400" text-anchor="middle" class="result">stop = L − S = {seconds(DUPLEX_STOP_WAIT_MS)} s</text>
            <text x="532" y="431" text-anchor="middle" class="result">response = N − R = {seconds(DUPLEX_RESPONSE_WAIT_MS)} s</text>
            <text x="532" y="461" text-anchor="middle" class="small">{t(`recorded speech · each n = ${fdbScored.length}`, `录下的语音 · 各自 n = ${fdbScored.length}`)}</text>
          </g>
          <g opacity={show(6)} style="transition: opacity 350ms">
            <text x="360" y="530" text-anchor="middle" class="small strong">{t('Next: one realtime connection', '下一步：一条 realtime 连接')}</text>
            <text x="360" y="555" text-anchor="middle" class="small">{t('How does open become a session?', 'open 怎样变成 session？')}</text>
          </g>
        {:else}
          <g data-recap="server-clock" opacity={show(4)} style="transition: opacity 350ms">
            <rect x="16" y="160" width="132" height="86" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="24" y="174" class="route strong">{t('SERVER · Step 7', '服务器 · 第 7 步')}</text>
            <text x="24" y="189" class="route tight">ready→admitted→output</text>
            <text x="24" y="204" class="route strong">{DUPLEX_PROFILER_READY_TO_ADMITTED_MS}+{DUPLEX_PROFILER_ADMITTED_TO_OUTPUT_MS}={DUPLEX_PROFILER_READY_TO_OUTPUT_MS} ms</text>
            <text x="24" y="219" class="route">{t('may be text', '可能是文字')}</text>
            <text x="24" y="234" class="route">{t('not playback', '不是播放')}</text>
          </g>
          <g data-recap="listener-clock" opacity={show(5)} style="transition: opacity 350ms">
            <rect x="152" y="160" width="132" height="86" rx="10" fill="var(--eos-soft)" stroke="var(--eos)" />
            <text x="160" y="174" class="route strong">{t('LISTENER · Step 8', '听者 · 第 8 步')}</text>
            <text x="160" y="189" class="route">stop=L−S={seconds(DUPLEX_STOP_WAIT_MS)} s</text>
            <text x="160" y="204" class="route">response=N−R={seconds(DUPLEX_RESPONSE_WAIT_MS)} s</text>
            <text x="160" y="219" class="route">{t(`each n = ${fdbScored.length}`, `各自 n = ${fdbScored.length}`)}</text>
            <text x="160" y="234" class="route">{t('includes ∞', '包括 ∞')}</text>
          </g>
          <g opacity={show(6)} style="transition: opacity 350ms">
            <text x="150" y="262" text-anchor="middle" class="small strong">{t('Next: one realtime connection', '下一步：一条 realtime 连接')}</text>
            <text x="150" y="281" text-anchor="middle" class="small">{t('How does open become a session?', 'open 怎样变成 session？')}</text>
          </g>
        {/if}
        {#if !phone}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Values repeat Steps 4–8; no cross-model speed comparison.', '数值回指第 4–8 步；不比较不同模型的速度。')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Server first output is not listener first audio.', '服务器首个输出不等于听者首个声音。')}</text>
        {/if}
      {:else if step === 9}
        <text x={phone ? 16 : 30} y={phone ? 18 : 30} class="title">{t(phone ? 'Socket → session' : 'One socket, one session', phone ? '连接 → session' : '一条连接，一个 session')}</text>
        <text x={phone ? 16 : 30} y={phone ? 35 : 55} class="label">{t(phone ? 'WebSocket = an open connection for events' : 'WebSocket = a connection that stays open for events', 'WebSocket = 保持打开、传递事件的连接')}</text>
        <text x={phone ? 16 : 30} y={phone ? 51 : 79} class="label">{t('session = the server state for that connection', 'session = 服务器为这条连接保存的状态')}</text>
        <rect x={phone ? 16 : 30} y={phone ? 60 : 94} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 32 : 46} y={phone ? 69 : 103} class="small">{t('active socket or stored session', '活跃连接或已存 session')}</text>
        <rect x={phone ? 205 : 330} y={phone ? 60 : 94} width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--faint)" stroke-dasharray="2 2" />
        <text x={phone ? 221 : 346} y={phone ? 69 : 103} class="small">{t('empty', '空缺')}</text>
        {#if !phone}
          <rect data-realtime="socket" x="30" y="130" width="175" height="130" rx="10" fill={phase < 5 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase < 5 ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={phase < 5 ? 'none' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
          <text x="44" y="156" class="small strong">{t('CLIENT · WebSocket', '客户端 · WebSocket')}</text>
          <text x="44" y="181" class="code">/v1/realtime</text>
          <text data-realtime="intent" x="44" y="206" class="code">{phase >= 1 ? 'intent=conversation' : 'intent = …'}</text>
          <text data-realtime="socket-state" x="44" y="232" class="small">{phase >= 5 ? t('run() returned', 'run() 已返回') : phase >= 4 ? t('accepted · running', '已接受 · 运行中') : t('intent = requested job', 'intent = 请求的任务')}</text>
          <path data-realtime="open-arrow" d="M205 195 H265" stroke="var(--accent)" stroke-width="3" opacity={show(2)} style="transition: opacity 300ms" />
          <text x="235" y="183" text-anchor="middle" class="small" opacity={show(2)}>open →</text>
          <rect data-realtime="manager" x="272" y="130" width="190" height="130" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="286" y="156" class="small strong">RealtimeSessionManager</text>
          <text x="286" y="181" class="code">{phase >= 2 ? 'open(websocket,' : t('waiting for open', '等待 open')}</text>
          {#if phase >= 2}
            <text x="286" y="201" class="code">intent)</text>
          {/if}
          <text data-realtime="built" x="286" y="226" class="small">{phase >= 3 ? 'sess_A' : phase >= 2 ? t('inside open · before store', 'open 内 · 存入前') : t('no session yet', '还没有 session')}</text>
          <text data-realtime="close" x="286" y="249" class="small">{phase >= 6 ? t('teardown done', '清理完成') : phase >= 5 ? 'finally: close(sess_A)' : t('shared deployment', '共享 deployment')}</text>
          <path data-realtime="store-arrow" d="M462 195 H522" stroke="var(--accent)" stroke-width="3" opacity={show(3)} style="transition: opacity 300ms" />
          <text x="492" y="183" text-anchor="middle" class="small" opacity={show(3)}>store →</text>
          <rect data-realtime="registry" x="530" y="130" width="160" height="130" rx="10" fill={realtimeStored ? 'var(--accent-soft)' : 'var(--bg)'} stroke={realtimeStored ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={realtimeStored ? 'none' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
          <text x="544" y="156" class="small strong">manager.sessions</text>
          {#if realtimeStored}
            <text data-realtime="stored" x="544" y="184" class="code">sess_A</text>
            <text x="544" y="207" class="code">SharedRealtimeSession</text>
            <text x="544" y="232" class="small">{t('stored · count = 1', '已保存 · 数量 = 1')}</text>
          {:else}
            <text data-realtime="empty" x="544" y="195" class="small">{phase >= 6 ? t('deleted', '已删除') : t('empty', '空')}</text>
            <text x="544" y="222" class="code">active_sessions()=[]</text>
          {/if}
          <text data-realtime="now" x="360" y="294" text-anchor="middle" class="small strong">now: {realtimeNow}</text>
          <text data-realtime="operation" x="360" y="324" text-anchor="middle" class="result">{realtimeOperation}</text>
          <rect x="30" y="350" width="300" height="120" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="46" y="377" class="small strong">{t('SESSION REGISTRY', 'SESSION 注册表')}</text>
          <text data-realtime="registry-list" x="46" y="413" class="result">active_sessions() = {realtimeStored ? '[sess_A]' : '[]'}</text>
          <text data-realtime="count" x="46" y="442" class="code">count = {realtimeCount}</text>
          <rect x="360" y="350" width="330" height="120" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text data-realtime="deployment-gloss" x="376" y="377" class="small strong">{t('deployment = stages + cards started', 'deployment = 本服务器启动的 stages 和卡')}</text>
          <text x="376" y="403" class="small">{t('shared · full case · not sess_A', '共享 · 满员算例 · 不是 sess_A')}</text>
          <text x="376" y="429" class="code">default max_connections = {REALTIME_DEFAULT_MAX_CONNECTIONS}</text>
          <text data-realtime="capacity" x="376" y="455" class="small">{REALTIME_DEFAULT_MAX_CONNECTIONS} ≥ {REALTIME_DEFAULT_MAX_CONNECTIONS} → {REALTIME_CAPACITY_EXHAUSTED_STATUS} {t('refused before open', '在 open 前拒绝')}</text>
          <g opacity={show(6)} style="transition: opacity 300ms">
            <text x="360" y="500" text-anchor="middle" class="small strong">open → store → accept/run → teardown → delete · count 0 → 1 → 0</text>
            <text x="360" y="528" text-anchor="middle" class="small strong">{t("Next: Qwen's shared realtime profile", '下一步：Qwen 的共享 realtime 配置')}</text>
            <text x="360" y="550" text-anchor="middle" class="small">{t('Which stages and cards carry both clocks?', '哪些 stage 和卡同时带上两类时钟？')}</text>
          </g>
        {:else}
          {#each [
            { key: 'socket', x: 16, title: 'CLIENT' },
            { key: 'manager', x: 107, title: 'MANAGER' },
            { key: 'registry', x: 198, title: 'SESSIONS' },
          ] as card, i}
            <rect data-realtime={card.key} x={card.x} y="76" width="86" height="92" rx="8" fill={card.key === 'registry' ? realtimeStored ? 'var(--accent-soft)' : 'var(--bg)' : card.key === 'socket' && phase < 5 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={card.key === 'registry' ? realtimeStored ? 'var(--accent)' : 'var(--faint)' : card.key === 'socket' && phase < 5 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={card.key === 'registry' && !realtimeStored ? '4 3' : 'none'} style="transition: fill 300ms, stroke 300ms" />
            <text x={card.x + 5} y="90" class="route strong">{card.title}</text>
            {#if i < 2}
              <text data-realtime={i === 0 ? 'open-arrow' : 'store-arrow'} x={card.x + 90} y="130" text-anchor="middle" class="result" opacity={show(i + 2)}>→</text>
            {/if}
          {/each}
          <text x="21" y="103" class="route">WebSocket</text>
          <text x="21" y="116" class="route">/v1/realtime</text>
          <text data-realtime="intent" x="21" y="129" class="route">{phase >= 1 ? 'intent=' : 'intent = …'}</text>
          <text x="21" y="142" class="route">{phase >= 1 ? 'conversation' : t('requested job', '请求的任务')}</text>
          <text data-realtime="socket-state" x="21" y="155" class="route">{phase >= 5 ? t('run returned', '已返回') : phase >= 4 ? t('accepted', '已接受') : t('not accepted', '尚未接受')}</text>

          <text x="112" y="103" class="route">{phase >= 2 ? 'open(...)' : t('waiting', '等待')}</text>
          {#if phase >= 2}
            <text x="112" y="116" class="route">ws, intent)</text>
          {/if}
          <text data-realtime="built" x="112" y="129" class="route">{phase >= 3 ? 'sess_A' : phase >= 2 ? t('before store', '存入前') : t('no session', '没有 session')}</text>
          <text x="112" y="142" class="route">{phase === 2 ? t('inside open', 'open 内') : ''}</text>
          <text data-realtime="close" x="112" y="155" class="route">{phase >= 6 ? t('teardown done', '清理完成') : phase >= 5 ? 'close(sess_A)' : ''}</text>

          <text data-realtime="stored" x="203" y="103" class="route">{realtimeStored ? 'sess_A' : phase >= 6 ? t('deleted', '已删除') : t('empty', '空')}</text>
          <text x="203" y="116" class="route">{realtimeStored ? t('shared session', '共享 session') : ''}</text>
          <g data-realtime="registry-list">
            <text x="203" y="129" class="route tight">active={realtimeStored ? '[sess_A]' : '[]'}</text>
          </g>
          <text data-realtime="count" x="203" y="142" class="route">count = {realtimeCount}</text>
          <text x="203" y="155" class="route">{realtimeStored ? t('stored', '已保存') : phase >= 6 ? t('deleted', '已删除') : ''}</text>

          <text data-realtime="operation" x="150" y="182" text-anchor="middle" class="result">{realtimeOperation}</text>
          <text x="150" y="198" text-anchor="middle" class="route" opacity={show(6)}>open → store → run → teardown → delete · 0→1→0</text>
          <rect x="16" y="206" width="268" height="44" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text data-realtime="deployment-gloss" x="24" y="219" class="route strong">{t('shared deployment = stages + cards', '共享 deployment = 启动的 stages 和卡')}</text>
          <text x="24" y="232" class="route tight">full case · default max_connections = {REALTIME_DEFAULT_MAX_CONNECTIONS}</text>
          <text data-realtime="capacity" x="24" y="245" class="route tight">{REALTIME_DEFAULT_MAX_CONNECTIONS} ≥ {REALTIME_DEFAULT_MAX_CONNECTIONS} → {REALTIME_CAPACITY_EXHAUSTED_STATUS} {t('before open', '在 open 前拒绝')} · {t('not sess_A', '不是 sess_A')}</text>
          <text x="150" y="267" text-anchor="middle" class="small strong" opacity={show(6)}>{t("Next: Qwen profile · which stages and cards?", '下一步：Qwen 配置 · 哪些 stage 和卡？')}</text>
        {/if}
        {#if !phone}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Only a shared deployment uses this default cap; model configs can override it.', '只有共享 deployment 使用这个默认上限；模型配置可以覆盖。')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Pinned order: open → accept → run → finally close. sess_A is a teaching id.', '固定源码顺序：open → accept → run → finally close。sess_A 是教学 id。')}</text>
        {/if}
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label { font-size: 13px; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .route { font-size: 13px; fill: var(--fg); }
  .case-detail { font-size: 13px; fill: var(--fg); }
  .strong { font-weight: 650; }
  @media (min-width: 901px) {
    .small-text-13 :global(.tag), .small-text-13 :global(.footnote) { font-size: 13px; }
  }
  @media (max-width: 900px) {
    .compact-history { display: block; max-width: 300px; margin-inline: auto; }
    .compact-axis { max-width: 286px; }
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .result { font-size: 12px; }
    .code { font-size: 12px; }
    .route, .case-detail { font-size: 11px; }
    .route.tight { font-size: 10px; }
  }
</style>
