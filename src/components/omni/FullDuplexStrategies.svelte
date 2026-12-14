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
    caption: 'An old reply has D = 2.0 seconds delivered and H = 1.2 seconds heard. The remaining 800 ms is beyond the server queues.',
    captionZh: '旧回答已交付 D = 2.0 秒，已播放 H = 1.2 秒。其余 800 ms 已不在服务器队列里。',
  }, {
    caption: 'Three designs handle the same interruption. A streaming cascade separates recognition, language and speech services.',
    captionZh: '三种设计处理同一次打断。streaming cascade 让识别、语言模型和语音生成接力。',
  }, {
    caption: 'The fence drops queued old work and blocks late chunks. Delivered audio stays outside its reach.',
    captionZh: '删除边界清掉排队的旧工作，并挡住迟到 chunks。已交付声音不在这条边界内。',
  }, {
    caption: 'Qwen keeps the smaller of delivered and played positions. Those 18 rows and the London correction feed the next answer.',
    captionZh: 'Qwen 取交付和播放位置的较小者。18 行旧回答和「伦敦」纠正一起生成下次回答。',
  }, {
    caption: 'Sentence alignment keeps every sentence whose audio ended by the cut. At 1.2 seconds, only sentence 1 remains.',
    captionZh: '句子对齐保留声音结束不晚于切点的所有句子。1.2 秒时只剩第 1 句。',
  }, {
    caption: 'MiniCPM-o truncates at complete one-second units. At 1.2 seconds, only unit 0 enters repaired history.',
    captionZh: 'MiniCPM-o 只按完整的一秒单元裁切。1.2 秒时只保留 unit 0。',
  }, {
    caption: 'The server timer adds 150 ms admission and 50 ms to first output. That 200 ms does not measure playback or interruption stop.',
    captionZh: '服务器计时把 150 ms 接纳等待与 50 ms 首输出等待相加。这 200 ms 不测量播放或停答。',
  }, {
    caption: 'FDB turns recordings into stop and response counts. One unexercised sample is excluded; two missing replies stay infinite.',
    captionZh: 'FDB 把录音变成停答和回应的延迟计数。未触发样本不计入，两个无回应记为无穷大。',
  }, {
    caption: 'One realtime socket becomes one session, then close removes it. A shared deployment admits 128 connections by default.',
    captionZh: '一条 realtime 连接变成一个 session，close 后删除。共享 deployment 默认最多接纳 128 条连接。',
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  const PHASE_COUNTS = [6, 8, 7, 6, 7, 7, 7, 8, 7];
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
    phase = 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { phase = count - 1; return; }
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
  const H = $derived(phone ? [650, 790, 885, 360, 830, 830, 760, 1170, 850][step] : [540, 590, 570, 610, 640, 640, 590, 700, 600][step]);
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
    `intent = "conversation" · ${t('default when omitted', '缺省时的值')}`,
    phone ? 'SharedRealtimeSession(websocket, runtime)' : 'session = SharedRealtimeSession(websocket, runtime)',
    'sessions["sess_A"] = session',
    'accept → session.run()',
    `finally → teardown() · ${t('still stored', '仍在注册表')}`,
    'delete sessions["sess_A"] → []',
  ][phase]);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} class:small-text-13={[1, 2, 3, 4, 5, 6, 7, 8].includes(step)}>
      <LoopProgress ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
      {#if step === 0}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'Delivered is not heard' : 'Old reply: delivered is not heard', '旧回答：交付不等于听过')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'old work queued · blue = reply audio' : 'Ch. 11’s old reply · queued old work can be dropped · blue = reply audio', phone ? '旧工作可删 · 蓝 = 回答声音' : '第 11 章的旧回答 · 排队旧工作可删除 · 蓝 = 回答声音')}</text>
        <text x={phone ? 18 : 30} y="79" class="label">{t('red outline = delivered but not played', '红框 = 已交付但还没播放')}</text>
        {#if !phone}
          {#each [
            { y: 120, ms: DUPLEX_GENERATED_MS, name: 'generated', sub: 'the model produced it', nameZh: '已生成', subZh: '模型已经算出', at: 1 },
            { y: 205, ms: DUPLEX_DELIVERED_MS, name: 'delivered = D', sub: 'the server connection took it', nameZh: '已交付 = D', subZh: '服务器连接已经取走', at: 2 },
            { y: 290, ms: DUPLEX_HEARD_MS, name: 'heard = H', sub: 'the client says it played', nameZh: '已播放 = H', subZh: '客户端报告已经播放', at: 3 },
          ] as row}
            <g opacity={show(row.at)} style="transition: opacity 300ms">
              <text x="30" y={row.y + 20} class="small strong">{t(row.name, row.nameZh)}</text>
              <text x="30" y={row.y + 42} class="small">{t(row.sub, row.subZh)}</text>
              <rect x="240" y={row.y} width={replyBarWidth(row.ms, row.at, 410)} height="50" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" style="transition: width 900ms" />
              <text x="655" y={row.y + 31} text-anchor="end" class="result">{seconds(row.ms)} s</text>
            </g>
          {/each}
          <g opacity={show(4)} style="transition: opacity 300ms">
            <rect x={240 + (DUPLEX_HEARD_MS / DUPLEX_GENERATED_MS) * 410} y="205" width={replyBarWidth(DUPLEX_DELIVERED_UNPLAYED_MS, 4, 410)} height="50" rx="7" fill="none" stroke="var(--eos)" stroke-width="3" style="transition: width 900ms" />
            <text x="360" y="393" text-anchor="middle" class="result">D − H = {seconds(DUPLEX_DELIVERED_MS)} − {seconds(DUPLEX_HEARD_MS)} = {seconds(DUPLEX_DELIVERED_UNPLAYED_MS)} s = {DUPLEX_DELIVERED_UNPLAYED_MS} ms</text>
          </g>
          <g opacity={show(5)} style="transition: opacity 300ms">
            <text x="360" y="433" text-anchor="middle" class="small strong">{t('The server can drop queued old reply work, not this delivered interval.', '服务器能删除排队的旧回答工作，删不掉这段已交付声音。')}</text>
            <text x="360" y="477" text-anchor="middle" class="result">{t('What does each design keep in the next answer?', '三种设计会把多少旧回答留进下一次回答？')}</text>
          </g>
        {:else}
          {#each [
            { y: 125, ms: DUPLEX_GENERATED_MS, name: 'generated · model output', nameZh: '已生成 · 模型输出', at: 1 },
            { y: 250, ms: DUPLEX_DELIVERED_MS, name: 'delivered = D · connection took it', nameZh: '已交付 = D · 连接取走', at: 2 },
            { y: 375, ms: DUPLEX_HEARD_MS, name: 'heard = H · client played it', nameZh: '已播放 = H · 客户端播过', at: 3 },
          ] as row}
            <g opacity={show(row.at)} style="transition: opacity 300ms">
              <text x="18" y={row.y - 14} class="small strong">{t(row.name, row.nameZh)}</text>
              <rect x="18" y={row.y} width={replyBarWidth(row.ms, row.at, 230)} height="48" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" style="transition: width 900ms" />
              <text x="278" y={row.y + 30} text-anchor="end" class="result">{seconds(row.ms)} s</text>
            </g>
          {/each}
          <g opacity={show(4)} style="transition: opacity 300ms">
            <rect x={18 + (DUPLEX_HEARD_MS / DUPLEX_GENERATED_MS) * 230} y="250" width={replyBarWidth(DUPLEX_DELIVERED_UNPLAYED_MS, 4, 230)} height="48" rx="7" fill="none" stroke="var(--eos)" stroke-width="3" style="transition: width 900ms" />
            <text x="150" y="477" text-anchor="middle" class="result">D − H = {seconds(DUPLEX_DELIVERED_MS)} − {seconds(DUPLEX_HEARD_MS)}</text>
            <text x="150" y="507" text-anchor="middle" class="result">= {DUPLEX_DELIVERED_UNPLAYED_MS} ms {t('not played', '还没播放')}</text>
          </g>
          <g opacity={show(5)} style="transition: opacity 300ms">
            <text x="150" y="551" text-anchor="middle" class="small">{t('Queued old reply work can be dropped.', '队列中的旧回答工作可删除。')}</text>
            <text x="150" y="577" text-anchor="middle" class="small">{t('This delivered interval cannot.', '删不掉这段已交付声音。')}</text>
            <text x="150" y="617" text-anchor="middle" class="small strong">{t('What enters the next answer?', '多少旧回答进入下次回答？')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? `Constructed times · default lead ≤ ${DUPLEX_DEFAULT_MAX_OUTPUT_LEAD_MS} ms` : `Constructed times. The default output lead is ${DUPLEX_DEFAULT_MAX_OUTPUT_LEAD_MS} ms; delivery is a server ledger, not acoustic proof.`, phone ? `构造时刻 · 默认提前交付 ≤ ${DUPLEX_DEFAULT_MAX_OUTPUT_LEAD_MS} ms` : `构造时刻。默认最多提前交付 ${DUPLEX_DEFAULT_MAX_OUTPUT_LEAD_MS} ms；交付记录不是播放证明。`)}</text>
      {:else if step === 1}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? '3 designs, one interruption' : 'Three strategies, one interruption', '三种策略，同一次打断')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t('alternatives, not three stages in one pipeline', '三种替代方案，不是一条流水线里的三段')}</text>
        <text x={phone ? 18 : 30} y="79" class="label">{t(phone ? 'blue = strategies · orange = interrupt' : 'blue = strategy map · orange = shared interruption', phone ? '蓝 = 策略 · 橙 = 打断' : '蓝 = 策略地图 · 橙 = 共用的打断')}</text>
        {#if !phone}
          {#each [
            { x: 30, n: '1 of 3', name: 'turn-based', model: 'Qwen3-Omni', lines: ['VAD finds the turn end', 'speech onset stops a reply'], linesZh: ['VAD 找到说话结束', '回答时一开口就打断'], ref: 'Ch. 21 Step 1', refZh: '第 21 章第 1 步', at: 1 },
            { x: 265, n: '2 of 3', name: 'streaming cascade', model: 'ASR → LLM → TTS', lines: ['ASR: sound → text', 'LLM: text → reply', 'TTS: reply → sound'], linesZh: ['ASR：声音 → 文字', 'LLM：文字 → 回答', 'TTS：回答 → 声音'], ref: 'separate services', refZh: '不同服务接力', at: 2 },
            { x: 500, n: '3 of 3', name: 'native full-duplex', model: 'MiniCPM-o 4.5', lines: [`${DUPLEX_NATIVE_UNIT_MS / 1000} s audio units`, 'one model listens or speaks'], linesZh: [`每份声音 ${DUPLEX_NATIVE_UNIT_MS / 1000} 秒`, '同一模型选择听或说'], ref: 'Ch. 21 Steps 1–2', refZh: '第 21 章第 1–2 步', at: 3 },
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
            { y: 108, n: '1 of 3', name: 'turn-based · Qwen3-Omni', lines: ['VAD finds turn end', 'speech onset stops a reply'], linesZh: ['VAD 找到说话结束', '回答时一开口就打断'], at: 1 },
            { y: 282, n: '2 of 3', name: 'streaming cascade', lines: ['ASR: sound → text', 'LLM: text → reply', 'TTS: reply → sound'], linesZh: ['ASR：声音 → 文字', 'LLM：文字 → 回答', 'TTS：回答 → 声音'], at: 2 },
            { y: 456, n: '3 of 3', name: 'native full-duplex · MiniCPM-o', lines: [`${DUPLEX_NATIVE_UNIT_MS / 1000} s units · listen or speak`, 'Ch. 21 Steps 1–2'], linesZh: [`每份 ${DUPLEX_NATIVE_UNIT_MS / 1000} 秒 · 选择听或说`, '第 21 章第 1–2 步'], at: 3 },
          ] as card}
            {@const received = phase >= card.at + 3}
            <g opacity={show(card.at)} style="transition: opacity 300ms">
              <rect x="18" y={card.y} width="264" height="150" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
              <rect x="190" y={card.y + 12} width="78" height="24" rx="6" fill={received ? 'var(--gen-soft)' : 'var(--bg)'} stroke={received ? 'var(--gen)' : 'var(--faint)'} style="transition: fill 300ms, stroke 300ms" />
              <text x="229" y={card.y + 29} text-anchor="middle" class="code">{received ? t('“London”', '「伦敦」') : t('input: —', '输入：—')}</text>
              <text x="32" y={card.y + 27} class="small strong">{card.n}</text>
              <text x="32" y={card.y + 55} class="small strong">{card.name}</text>
              {#each card.lines as line, i}
                <text x="32" y={card.y + 88 + i * 27} class="small">{t(line, card.linesZh[i])}</text>
              {/each}
            </g>
          {/each}
          <g opacity={show(4)} style="transition: opacity 300ms">
            <rect x="18" y="630" width="264" height="62" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="656" text-anchor="middle" class="small strong">{t('same interruption', '同一次打断')}</text>
            <text x="150" y="680" text-anchor="middle" class="small">“No, I meant London.”</text>
          </g>
          <g opacity={show(7)} style="transition: opacity 300ms">
            <text x="150" y="733" text-anchor="middle" class="small strong">{t('Which old outputs can be deleted?', '哪些旧输出能先删掉？')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Different systems · not a benchmark' : 'Different models and services; this map does not compare their speed.', phone ? '不同系统 · 不比较速度' : '不同模型和服务；这张地图不比较速度。')}</text>
      {:else if step === 2}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'Fencing the old reply' : 'The graph fences the old reply', phone ? '图设一道删除边界' : '图给旧回答设一道删除边界')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'fence = old work cannot pass' : 'interruption fence = a turn marker that old work cannot pass', phone ? '边界 = 旧工作不能越过' : '删除边界 = 标出旧回答，不让它的工作越过')}</text>
        <text x={phone ? 18 : 30} y="79" class="label">{t(phone ? 'blue = old · orange = input · red = fence' : 'blue = old reply · orange = client input · red = fence', phone ? '蓝 = 旧回答 · 橙 = 输入 · 红 = 边界' : '蓝 = 旧回答 · 橙 = 客户端输入 · 红 = 删除边界')}</text>
        {#if !phone}
          {#each [
            { x: 30, w: 105, name: 'target inbox', name2: '', sub: 'waiting input', action: 'DROP', action2: '', pending: 'QUEUED', nameZh: '目标 inbox', name2Zh: '', subZh: '等待的输入', actionZh: '删除', action2Zh: '', pendingZh: '排队', at: 1 },
            { x: 145, w: 105, name: 'unsent append', name2: '', sub: 'not submitted', action: 'DROP', action2: '', pending: 'QUEUED', nameZh: '未送出 append', name2Zh: '', subZh: '还没提交', actionZh: '删除', action2Zh: '', pendingZh: '排队', at: 2 },
            { x: 260, w: 110, name: 'pacer', name2: 'unread queue', sub: 'output not sent', action: 'DROP', action2: '', pending: 'QUEUED', nameZh: 'pacer', name2Zh: '未读队列', subZh: '没送出的输出', actionZh: '删除', action2Zh: '', pendingZh: '排队', at: 3 },
            { x: 380, w: 100, name: 'submitted', name2: '', sub: 'owners running', action: 'ABORT', action2: 'IF PREEMPTING', pending: 'RUNNING', nameZh: '已提交', name2Zh: '', subZh: 'owner 仍在运行', actionZh: '带 PREEMPT', action2Zh: '才中止', pendingZh: '运行中', at: 4 },
          ] as box}
            <g opacity={show(0)} style="transition: opacity 300ms">
              <rect x={box.x} y="125" width={box.w} height="86" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={box.x + box.w / 2} y={box.name2 ? 148 : 156} text-anchor="middle" class="small strong">{t(box.name, box.nameZh)}</text>
              {#if box.name2}
                <text x={box.x + box.w / 2} y="170" text-anchor="middle" class="small strong">{t(box.name2, box.name2Zh)}</text>
              {/if}
              <text x={box.x + box.w / 2} y="196" text-anchor="middle" class="small">{t(box.sub, box.subZh)}</text>
              {#if box.action2 && phase >= box.at}
                <text x={box.x + box.w / 2} y="230" text-anchor="middle" class="result">{t(box.action, box.actionZh)}</text>
                <text x={box.x + box.w / 2} y="250" text-anchor="middle" class="result">{t(box.action2, box.action2Zh)}</text>
              {:else}
                <text x={box.x + box.w / 2} y="239" text-anchor="middle" class="result">{phase >= box.at ? t(box.action, box.actionZh) : t(box.pending, box.pendingZh)}</text>
              {/if}
            </g>
          {/each}
          <g opacity={show(5)} style="transition: opacity 300ms">
            <line x1="500" y1="105" x2="500" y2="370" stroke="var(--eos)" stroke-width="3" stroke-dasharray="7 5" />
            <text x="500" y="101" text-anchor="middle" class="small strong">{t('FENCE', '边界')}</text>
            <rect x="530" y="125" width="160" height="86" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="610" y="154" text-anchor="middle" class="small strong">{t('delivered = D', '已交付 = D')}</text>
            <text x="610" y="181" text-anchor="middle" class="small">{t('connection took it', '连接已经取走')}</text>
            <text x="610" y="239" text-anchor="middle" class="result">{t('CANNOT RECALL', '收不回来')}</text>
            <rect x="530" y="292" width="160" height="65" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text x="610" y="319" text-anchor="middle" class="small strong">reply.delivered</text>
            <text x="610" y="343" text-anchor="middle" class="result">D = {seconds(DUPLEX_DELIVERED_MS)} s</text>
            <text x="360" y="415" text-anchor="middle" class="result">D − H = {DUPLEX_DELIVERED_UNPLAYED_MS} ms {t('outside the graph queues', '已在图的队列之外')}</text>
          </g>
          <g opacity={show(5)} style="transition: opacity 300ms">
            <g transform={`translate(${phase >= 6 ? 60 : 0} 0)`} style="transition: transform 600ms">
              <rect x="270" y="292" width="160" height="65" rx="10" fill="var(--accent-soft)" stroke={phase >= 6 ? 'var(--eos)' : 'var(--accent)'} style="transition: stroke 300ms" />
              <text x="350" y="319" text-anchor="middle" class="small strong">{t('late old chunk', '迟到的旧 chunk')}</text>
              <text x="350" y="343" text-anchor="middle" class="result">{phase >= 6 ? t('BLOCK', '挡住') : t('APPROACHING', '正在靠近')}</text>
            </g>
          </g>
          <g opacity={show(6)} style="transition: opacity 300ms">
            <rect x="30" y="292" width="205" height="65" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="132" y="319" text-anchor="middle" class="small strong">{t('client input · KEEP', '客户端输入 · 保留')}</text>
            <text x="132" y="343" text-anchor="middle" class="small">“No, I meant London.”</text>
            <text x="360" y="475" text-anchor="middle" class="small strong">{t('The graph also reports D so history can use the same cut.', '图还报告 D，让对话记录使用同一个切点。')}</text>
            <text x="360" y="522" text-anchor="middle" class="result">{t('How many reply rows does Qwen keep?', 'Qwen 会保留旧回答的多少行？')}</text>
          </g>
        {:else}
          {#each [
            { y: 112, name: 'target inbox', sub: 'waiting old input', drop: true, nameZh: '目标 inbox', subZh: '等待的旧输入', at: 1 },
            { y: 207, name: 'unsent append', sub: 'not submitted', drop: true, nameZh: '未送出 append', subZh: '还没提交', at: 2 },
            { y: 302, name: 'pacer · unread queue', sub: 'output not sent', drop: true, nameZh: 'pacer · 未读队列', subZh: '没送出的输出', at: 3 },
            { y: 397, name: 'submitted', sub: 'abort if preempting', drop: false, nameZh: '已提交', subZh: '带 preempt 才中止', at: 4 },
          ] as box}
            <g opacity={show(0)} style="transition: opacity 300ms">
              <rect x="18" y={box.y} width="264" height="75" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="150" y={box.y + 30} text-anchor="middle" class="small strong">{t(box.name, box.nameZh)}{box.drop ? (phase >= box.at ? t(' · DROP', ' · 删除') : t(' · QUEUED', ' · 排队')) : ''}</text>
              <text x="150" y={box.y + 56} text-anchor="middle" class="small">{!box.drop && phase < box.at ? t('running', '运行中') : t(box.sub, box.subZh)}</text>
            </g>
          {/each}
          <g opacity={show(5)} style="transition: opacity 300ms">
            <line x1="18" y1="520" x2="282" y2="520" stroke="var(--eos)" stroke-width="3" stroke-dasharray="7 5" />
            <text x="150" y="544" text-anchor="middle" class="small strong">{phase >= 6 ? t('FENCE · late old chunks BLOCK', '边界 · 迟到旧 chunks 挡住') : t('FENCE · late old chunk APPROACHING', '边界 · 迟到旧 chunk 正在靠近')}</text>
            <g transform={`translate(0 ${phase >= 6 ? 19 : 0})`} style="transition: transform 600ms">
              <rect x="18" y="477" width="190" height="24" rx="6" fill="var(--accent-soft)" stroke={phase >= 6 ? 'var(--eos)' : 'var(--accent)'} style="transition: stroke 300ms" />
              <text x="103" y="494" text-anchor="middle" class="small">{t('late old chunk', '迟到的旧 chunk')}</text>
            </g>
            <rect x="18" y="557" width="264" height="70" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="585" text-anchor="middle" class="small strong">{t('delivered = D · CANNOT RECALL', '已交付 = D · 收不回来')}</text>
            <text x="150" y="611" text-anchor="middle" class="result">reply.delivered = {seconds(DUPLEX_DELIVERED_MS)} s</text>
          </g>
          <g opacity={show(6)} style="transition: opacity 300ms">
            <rect x="18" y="647" width="264" height="62" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="673" text-anchor="middle" class="small strong">{t('client input · KEEP', '客户端输入 · 保留')}</text>
            <text x="150" y="696" text-anchor="middle" class="small">“No, I meant London.”</text>
            <text x="150" y="751" text-anchor="middle" class="result">D − H = {DUPLEX_DELIVERED_UNPLAYED_MS} ms</text>
            <text x="150" y="781" text-anchor="middle" class="small">{t('outside the graph queues', '已在图的队列之外')}</text>
            <text x="150" y="833" text-anchor="middle" class="small strong">{t('Next: Qwen history rows', '下一步：Qwen 保留多少行？')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'D uses Step 1 · no global undo' : 'D reuses Step 1. The graph fences old work; it does not undo client playback.', phone ? 'D 来自第 1 步 · 不是全局撤销' : 'D 沿用第 1 步。图隔离旧工作，不会撤销客户端已经播放的声音。')}</text>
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
            <text x="18" y="143" class="small strong">{t(`ROWS · 3 + floor(2500 ÷ 80) = ${DUPLEX_QWEN_GENERATED_ROWS}`, `行数 · 3 + floor(2500 ÷ 80) = ${DUPLEX_QWEN_GENERATED_ROWS}`)}</text>
            {#each Array(DUPLEX_QWEN_GENERATED_ROWS) as _, i}
              <rect x={18 + (i % 17) * 15} y={152 + Math.floor(i / 17) * 27} width="12" height="20" rx="3" fill={i < qwenKept ? 'var(--accent-soft)' : 'var(--bg)'} stroke={i < qwenKept ? 'var(--accent)' : 'var(--faint)'} style="transition: fill 300ms, stroke 300ms" />
            {/each}
          </g>
          <g opacity={show(2)} style="transition: opacity 300ms">
            <line x1={18 + (DUPLEX_QWEN_DELIVERED_ROWS - 17) * 15 - 3} y1="176" x2={18 + (DUPLEX_QWEN_DELIVERED_ROWS - 17) * 15 - 3} y2="202" stroke="var(--muted)" stroke-width="2" stroke-dasharray="3 2" />
            <text x="150" y="220" text-anchor="middle" class="result">D: 3 + floor(2000 ÷ 80) = {DUPLEX_QWEN_DELIVERED_ROWS}</text>
          </g>
          <g opacity={show(3)} style="transition: opacity 300ms">
            <line x1={18 + (DUPLEX_QWEN_HEARD_ROWS - 17) * 15 - 3} y1="176" x2={18 + (DUPLEX_QWEN_HEARD_ROWS - 17) * 15 - 3} y2="202" stroke="var(--eos)" stroke-width="2" />
            <text x="150" y="241" text-anchor="middle" class="result">H: 3 + floor(1200 ÷ 80) = {DUPLEX_QWEN_HEARD_ROWS}</text>
          </g>
          <g opacity={show(4)} style="transition: opacity 300ms">
            <text x="150" y="262" text-anchor="middle" class="small strong">{phase >= 5 ? t('NEXT · 3 prefill + 15 sound = 18 rows', '下次 · 3 行 prefill + 15 行声音 = 18 行') : t(`KEEP ${DUPLEX_QWEN_HEARD_ROWS} ROWS`, `保留 ${DUPLEX_QWEN_HEARD_ROWS} 行`)}</text>
          </g>
          <g opacity={show(5)} style="transition: opacity 300ms">
            <rect x="18" y="272" width="264" height="66" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="291" text-anchor="middle" class="small">{t('+ user: “No, I meant London.”', '+ user：「不对，我说的是伦敦。」')}</text>
            <text x="150" y="312" text-anchor="middle" class="small">{t('→ thinker → next answer', '→ thinker → 下次回答')}</text>
            <text x="150" y="332" text-anchor="middle" class="small">{t('800 ms delivered, unheard · dropped', '800 ms 已交付未播放 · 删除')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? '31 × 80 = 2480 ms · 20 ms tail · full rows only' : 'Only complete 80 ms codec rows count; this is a token-history cut, not word alignment.', phone ? '31 × 80 = 2480 ms · 尾巴 20 ms · 只数完整行' : '只数完整的 80 ms codec 行；这是 token 记录切点，不是逐词对齐。')}</text>
      {:else if step === 4}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? '2 of 3 · streaming cascade' : 'History repair · 2 of 3 · streaming cascade', phone ? '2/3 · streaming cascade' : '对话记录修复 · 2/3 · streaming cascade')}</text>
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
            <text x="360" y="526" text-anchor="middle" class="small strong">{t('No gaps · sentence 2 = 1.0–2.0 s · 1,200 − 1,000 = 200 ms heard · DROP sentence 2', '句间无空档 · 第 2 句 = 1.0–2.0 秒 · 1,200 − 1,000 = 200 ms 已听 · 删除第 2 句')}</text>
          </g>
          <g opacity={show(6)} style="transition: opacity 300ms">
            <text x="360" y="586" text-anchor="middle" class="result">{t('How does native MiniCPM-o cut one-second units?', 'native MiniCPM-o 怎样裁切一秒单元？')}</text>
          </g>
        {:else}
          <g opacity={show(1)} style="transition: opacity 300ms">
            <rect x="18" y="108" width="264" height="217" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="32" y="136" class="small strong">{t('BEFORE H · D = 2.0 s', 'H 之前 · D = 2.0 秒')}</text>
            {#each DUPLEX_CASCADE_SENTENCE_ENDS_MS as end, i}
              <rect x="32" y={154 + i * 43} width="236" height="35" rx="6" fill={i < cascadeLeftKept ? 'var(--accent-soft)' : 'var(--bg)'} stroke={i < cascadeLeftKept ? 'var(--accent)' : 'var(--faint)'} style="transition: fill 300ms, stroke 300ms" />
              <text x="42" y={177 + i * 43} class="small">{i + 1} · {seconds(end)} s · {i < cascadeLeftKept ? t('KEEP', '保留') : t('DROP', '删除')}</text>
            {/each}
          </g>
          <g opacity={show(2)} style="transition: opacity 300ms">
            <text x="150" y="307" text-anchor="middle" class="result">{t(`KEEP ${DUPLEX_CASCADE_DELIVERED_SENTENCES}`, `保留 ${DUPLEX_CASCADE_DELIVERED_SENTENCES} 句`)}</text>
          </g>
          <g opacity={show(3)} style="transition: opacity 300ms">
            <rect x="18" y="347" width="264" height="217" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="32" y="375" class="small strong">{t('AFTER H · min = 1.2 s', 'H 之后 · 较小值 = 1.2 秒')}</text>
            {#each DUPLEX_CASCADE_SENTENCE_ENDS_MS as end, i}
              <rect x="32" y={393 + i * 43} width="236" height="35" rx="6" fill={i < cascadeRightKept ? 'var(--accent-soft)' : 'var(--bg)'} stroke={i < cascadeRightKept ? 'var(--accent)' : 'var(--faint)'} style="transition: fill 300ms, stroke 300ms" />
              <text x="42" y={416 + i * 43} class="small">{i + 1} · {seconds(end)} s · {i < cascadeRightKept ? t('KEEP', '保留') : t('DROP', '删除')}</text>
            {/each}
          </g>
          <g opacity={show(4)} style="transition: opacity 300ms">
            <text x="150" y="546" text-anchor="middle" class="result">{t(`KEEP ${DUPLEX_CASCADE_HEARD_SENTENCES}`, `保留 ${DUPLEX_CASCADE_HEARD_SENTENCES} 句`)}</text>
          </g>
          <g opacity={show(5)} style="transition: opacity 300ms">
            <text x="150" y="607" text-anchor="middle" class="result">min(D, H) = 1,200 ms</text>
            <text x="150" y="638" text-anchor="middle" class="small">{t('No gaps · sentence 2 = 1.0–2.0 s', '句间无空档 · 第 2 句 = 1.0–2.0 秒')}</text>
          </g>
          <g opacity={show(6)} style="transition: opacity 300ms">
            <text x="150" y="663" text-anchor="middle" class="small">{t('1,200 − 1,000 = 200 ms heard · DROP', '1,200 − 1,000 = 200 ms 已听 · 删除')}</text>
            <text x="150" y="723" text-anchor="middle" class="small strong">{t('Next: native one-second units', '下一步：native 的一秒单元')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Default: sentence alignment' : 'Default method: sentence. Forced or ASR alignment can retain finer prefixes; not drawn here.', phone ? '默认使用句子对齐' : '默认 method: sentence。forced 或 ASR 对齐能保留更细前缀，本图不展开。')}</text>
      {:else if step === 5}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? '3 of 3 · MiniCPM-o 4.5' : 'History repair · 3 of 3 · MiniCPM-o 4.5', phone ? '3/3 · MiniCPM-o 4.5' : '对话记录修复 · 3/3 · MiniCPM-o 4.5')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'client cut = complete units only' : 'client truncate = keep only complete one-second units', phone ? '客户端切点 = 只留完整单元' : '客户端 truncate = 只保留完整的一秒单元')}</text>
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
            <text x="360" y="542" text-anchor="middle" class="small strong">{DUPLEX_HEARD_MS} − {DUPLEX_NATIVE_UNIT_MS} = {DUPLEX_NATIVE_PARTIAL_HEARD_MS} ms {t('heard inside unit 1 · whole-unit cut drops it', '在 unit 1 里被听过 · 整单元裁切删掉它')}</text>
          </g>
          <g opacity={show(6)} style="transition: opacity 300ms">
            <text x="360" y="606" text-anchor="middle" class="result">{t('Which server timer still says nothing about playback?', '哪种服务器计时仍不能说明播放情况？')}</text>
          </g>
        {:else}
          <g opacity={show(1)} style="transition: opacity 300ms">
            <rect x="18" y="108" width="264" height="217" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="32" y="136" class="small strong">{t('cancel · D = 2.0 s', '取消 · D = 2.0 秒')}</text>
            {#each [0, 1, 2] as unit}
              <rect x="32" y={154 + unit * 43} width="236" height="35" rx="6" fill={unit < nativeLeftKept ? 'var(--accent-soft)' : 'var(--bg)'} stroke={unit < nativeLeftKept ? 'var(--accent)' : 'var(--faint)'} style="transition: fill 300ms, stroke 300ms" />
              <text x="42" y={177 + unit * 43} class="small">unit {unit} · {unit < nativeLeftKept ? t('KEEP', '保留') : t('DROP', '删除')}</text>
            {/each}
          </g>
          <g opacity={show(2)} style="transition: opacity 300ms">
            <text x="150" y="307" text-anchor="middle" class="result">{t(`THROUGH UNIT ${DUPLEX_NATIVE_LAST_DELIVERED_UNIT}`, `到 unit ${DUPLEX_NATIVE_LAST_DELIVERED_UNIT}`)}</text>
          </g>
          <g opacity={show(3)} style="transition: opacity 300ms">
            <rect x="18" y="347" width="264" height="217" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="32" y="375" class="small strong">{t('truncate · H = 1.2 s', '截断 · H = 1.2 秒')}</text>
            {#each [0, 1, 2] as unit}
              <rect x="32" y={393 + unit * 43} width="236" height="35" rx="6" fill={unit < nativeRightKept ? 'var(--accent-soft)' : 'var(--bg)'} stroke={unit < nativeRightKept ? 'var(--accent)' : 'var(--faint)'} style="transition: fill 300ms, stroke 300ms" />
              <text x="42" y={416 + unit * 43} class="small">unit {unit} · {unit < nativeRightKept ? t('KEEP', '保留') : t('DROP', '删除')}</text>
            {/each}
          </g>
          <g opacity={show(4)} style="transition: opacity 300ms">
            <text x="150" y="546" text-anchor="middle" class="result">{t(`THROUGH UNIT ${DUPLEX_NATIVE_LAST_HEARD_UNIT}`, `到 unit ${DUPLEX_NATIVE_LAST_HEARD_UNIT}`)}</text>
          </g>
          <g opacity={show(5)} style="transition: opacity 300ms">
            <text x="150" y="607" text-anchor="middle" class="result">floor(1,200 ÷ {DUPLEX_NATIVE_UNIT_MS}) = {DUPLEX_NATIVE_HEARD_UNIT_COUNT}</text>
            <text x="150" y="638" text-anchor="middle" class="small">{DUPLEX_HEARD_MS} − {DUPLEX_NATIVE_UNIT_MS} = {DUPLEX_NATIVE_PARTIAL_HEARD_MS} ms</text>
          </g>
          <g opacity={show(6)} style="transition: opacity 300ms">
            <text x="150" y="663" text-anchor="middle" class="small">{t('heard in unit 1 · whole-unit cut drops it', '在 unit 1 里被听过 · 整单元裁切删掉')}</text>
            <text x="150" y="723" text-anchor="middle" class="small strong">{t('Next: server timing boundaries', '下一步：服务器计时边界')}</text>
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
            <text x="150" y="1100" text-anchor="middle" class="small strong">{t('Next: one realtime connection', '下一步：一条 realtime 连接')}</text>
            <text x="150" y="1124" text-anchor="middle" class="small">{t('How does it become a session?', '它怎样变成 session？')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Full-Duplex Bench (FDB) v1.0 scores recorded speech.', 'Full-Duplex Bench (FDB) v1.0 给录下的语音评分。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Constructed · N = first ASR word at/after R' : 'Constructed example. N is the first ASR word at or after R, not necessarily first audio.', phone ? '构造算例 · N = 不早于 R 的首个 ASR 词' : '构造算例。N 是不早于 R 的首个 ASR 词，不一定是首个声音。')}</text>
      {:else if step === 8}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'One socket, one session' : 'One socket, one session. Close removes the session.', '一条连接，一个 session')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'WebSocket = an open connection for events' : 'WebSocket = a connection that stays open for events', 'WebSocket = 保持打开、传递事件的连接')}</text>
        <text x={phone ? 18 : 30} y="79" class="label">{t('session = the server state for that connection', 'session = 服务器为这条连接保存的状态')}</text>
        <rect x={phone ? 18 : 30} y="94" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 34 : 46} y="103" class="small">{t('active socket or stored session', '活跃连接或已存 session')}</text>
        <rect x={phone ? 210 : 330} y="94" width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--faint)" stroke-dasharray="2 2" />
        <text x={phone ? 226 : 346} y="103" class="small">{t('empty', '空缺')}</text>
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
            <text x="360" y="515" text-anchor="middle" class="small strong">{t('Next: which Qwen3-Omni deployment belongs on these clocks?', '下一步：哪种 Qwen3-Omni 部署该放上这些时钟？')}</text>
          </g>
        {:else}
          <rect data-realtime="socket" x="18" y="116" width="264" height="112" rx="10" fill={phase < 5 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase < 5 ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={phase < 5 ? 'none' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
          <text x="32" y="142" class="small strong">{t('CLIENT · WebSocket', '客户端 · WebSocket')}</text>
          <text x="32" y="166" class="code">/v1/realtime</text>
          <text data-realtime="intent" x="32" y="190" class="code">{phase >= 1 ? 'intent=conversation' : 'intent = …'}</text>
          <text data-realtime="socket-state" x="32" y="214" class="small">{phase >= 5 ? t('run() returned', 'run() 已返回') : phase >= 4 ? t('accepted · running', '已接受 · 运行中') : t('intent = requested job', 'intent = 请求的任务')}</text>
          <path data-realtime="open-arrow" d="M150 228 V250" stroke="var(--accent)" stroke-width="3" opacity={show(2)} style="transition: opacity 300ms" />
          <text x="162" y="244" class="small" opacity={show(2)}>↓ open</text>
          <rect data-realtime="manager" x="18" y="254" width="264" height="104" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="32" y="280" class="small strong">RealtimeSessionManager</text>
          <text x="32" y="306" class="code">{phase >= 2 ? 'open(websocket, intent)' : t('waiting for open', '等待 open')}</text>
          <text data-realtime="built" x="32" y="332" class="small">{phase >= 6 ? t('teardown done', '清理完成') : phase >= 5 ? 'finally: close(sess_A)' : phase >= 3 ? 'sess_A' : phase >= 2 ? t('inside open · before store', 'open 内 · 存入前') : t('no session yet', '还没有 session')}</text>
          <path data-realtime="store-arrow" d="M150 358 V380" stroke="var(--accent)" stroke-width="3" opacity={show(3)} style="transition: opacity 300ms" />
          <text x="162" y="374" class="small" opacity={show(3)}>↓ store</text>
          <rect data-realtime="registry" x="18" y="386" width="264" height="104" rx="10" fill={realtimeStored ? 'var(--accent-soft)' : 'var(--bg)'} stroke={realtimeStored ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={realtimeStored ? 'none' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
          <text x="32" y="412" class="small strong">manager.sessions</text>
          {#if realtimeStored}
            <text data-realtime="stored" x="32" y="440" class="code">sess_A · SharedRealtimeSession</text>
            <text x="32" y="466" class="small">{t('stored · count = 1', '已保存 · 数量 = 1')}</text>
          {:else}
            <text data-realtime="empty" x="32" y="440" class="small">{phase >= 6 ? t('deleted', '已删除') : t('empty', '空')}</text>
            <text x="32" y="466" class="code">active_sessions()=[]</text>
          {/if}
          <text data-realtime="now" x="150" y="522" text-anchor="middle" class="small strong">now: {realtimeNow}</text>
          <text data-realtime="operation" x="150" y="548" text-anchor="middle" class="result">{realtimeOperation}</text>
          <rect x="18" y="570" width="264" height="156" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text data-realtime="registry-list" x="32" y="594" class="code">active_sessions() = {realtimeStored ? '[sess_A]' : '[]'}</text>
          <text data-realtime="count" x="32" y="618" class="code">count = {realtimeCount}</text>
          <text data-realtime="deployment-gloss" x="32" y="644" class="small strong">{t('deployment = stages + cards', 'deployment = 启动的 stages 和卡')}</text>
          <text x="32" y="668" class="small">{t('shared · full case · not sess_A', '共享 · 满员算例 · 不是 sess_A')}</text>
          <text x="32" y="692" class="code">default max_connections = {REALTIME_DEFAULT_MAX_CONNECTIONS}</text>
          <text data-realtime="capacity" x="32" y="714" class="small">{REALTIME_DEFAULT_MAX_CONNECTIONS} ≥ {REALTIME_DEFAULT_MAX_CONNECTIONS} → {REALTIME_CAPACITY_EXHAUSTED_STATUS} {t('refused before open', '在 open 前拒绝')}</text>
          <g opacity={show(6)} style="transition: opacity 300ms">
            <text x="150" y="750" text-anchor="middle" class="small strong">{t('Next: Qwen3-Omni deployment', '下一步：Qwen3-Omni 部署调优')}</text>
            <text x="150" y="776" text-anchor="middle" class="small">{t('Which deployment belongs on these clocks?', '哪种部署该放上这些时钟？')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{t(phone ? 'Shared = deployment present · models can override 128' : 'Only a shared deployment uses this default cap; model configs can override it.', phone ? '共享 = deployment 存在 · 模型配置可覆盖 128' : '只有共享 deployment 使用这个默认上限；模型配置可以覆盖。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed sess_A · open → accept → run → close' : 'Pinned order: open → accept → run → finally close. sess_A is a teaching id.', phone ? '构造 sess_A · open → accept → run → close' : '固定源码顺序：open → accept → run → finally close。sess_A 是教学 id。')}</text>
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
  .strong { font-weight: 650; }
  @media (min-width: 901px) {
    .small-text-13 :global(.tag), .small-text-13 :global(.footnote) { font-size: 13px; }
  }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .result { font-size: 12px; }
    .code { font-size: 12px; }
  }
</style>
