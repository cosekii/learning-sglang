<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    MRT3_SAMPLES_PER_CHANNEL, MRT3_FRAME_BYTES,
    MRT3_STEP_ROWS, MRT3_ONE_STREAM_LIVE, MRT3_ONE_STREAM_PADDING,
    MRT3_FOUR_STREAMS_LIVE, MRT3_FOUR_STREAMS_PADDING,
    MRT3_FRAME_MS, MRT3_ENCODER_LAG_FRAMES, MRT3_ENCODER_LAG_MS,
    MRT3_FIRST_ANSWER_SEQ, MRT3_FIRST_ANSWER_INPUT,
    MRT3_CONTINUATION_CALLS, MRT3_CONTINUATION_INPUT_COUNT,
    MRT3_END_SEQ, MRT3_FINAL_ANSWER_INPUT, MRT3_FINAL_ANSWER_START_MS, MRT3_FINAL_ANSWER_END_MS,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Every encode call runs four input rows. Frame 0 encodes too, so why does no accompaniment come out?',
    captionZh: '每次 encode 都跑 4 个输入行。帧 0 也 encode 了，为什么没有伴奏出来？',
  }, {
    caption: 'Call seq=0 only gets the encoder ready. Call seq=1 answers A0 with one silent frame.',
    captionZh: 'seq=0 只让 encoder 做准备。seq=1 回答 A0，发一帧静音。',
  }, {
    caption: 'Call seq=2 answers A1. An empty end unit adds silence and releases A4.',
    captionZh: 'seq=2 回答 A1。空的结束单元补一帧静音，让 A4 回答出来。',
  }];
  const leftRows = ['A', 'pad', 'pad', 'pad'];
  const rightRows = ['A', 'B', 'C', 'D'];
  const fmt = (n: number) => n.toLocaleString('en-US');

  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  let phone = $state(false);
  let reducedMotion = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });
  onMount(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => (reducedMotion = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });

  const PHASE_COUNTS = [4, 4, 5], PHASE_MS = 1600, REST_MS = 2400;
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
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = count * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const W = $derived(phone ? 320 : 720);
  const H = $derived(phone ? 330 : 480);
  const revealed = (seq: number) => seq <= MRT3_FIRST_ANSWER_SEQ || phase >= seq - MRT3_ENCODER_LAG_FRAMES;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}
      data-frame-samples={MRT3_SAMPLES_PER_CHANNEL} data-frame-bytes={MRT3_FRAME_BYTES} data-step-rows={MRT3_STEP_ROWS} data-encoder-lag-ms={step > 0 ? MRT3_ENCODER_LAG_MS : undefined}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 238 : 640} y={phone ? 14 : 16} label={t('loops', '循环')} />{/if}
      {#if step === 0}
      <text x={phone ? 14 : 30} y={phone ? 18 : 28} class="title">{phone ? t('4 ROWS PER ENCODE', '每次 encode 4 行') : t('4 INPUT ROWS EVERY ENCODE', '每次 encode 都跑 4 行')}</text>

      {#if !phone}
        <rect x="30" y="42" width="10" height="10" rx="2" fill="var(--accent)" />
        <text x="48" y="52" class="small">{t('live = input music · row = its slot', 'live = 输入音乐 · row = 它的位置')}</text>
        <rect x="330" y="42" width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="2 2" />
        <text x="348" y="52" class="small">{t('pad = empty row · no stream attached', 'pad = 空行补位 · 没有接流')}</text>
        <text x="30" y="76" class="pt">·</text>
        <text x="42" y="76" class="small">{t('A0 = stream A’s first frame · count from 0', 'A0 = 流 A 的第一帧 · 从 0 开始数')}</text>
        <text x="420" y="76" class="tag">{t('sample = sound value · B = bytes of data', 'sample = 声音数值 · B = 数据字节')}</text>

        <rect x="30" y="92" width="660" height="56" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="42" y="112" class="pt">·</text>
        <text x="54" y="112" class="code">48,000 samples/s × 0.040 s = {fmt(MRT3_SAMPLES_PER_CHANNEL)} samples/channel</text>
        <text x="42" y="134" class="pt">·</text>
        <text x="54" y="134" class="code">{fmt(MRT3_SAMPLES_PER_CHANNEL)} × 2 channels × 2 B = {fmt(MRT3_FRAME_BYTES)} B</text>
        <text x="420" y="134" class="tag">{t('stereo = left + right · PCM16 = 2 B/sample', '立体声 = 左右声道 · PCM16 = 每样本 2 B')}</text>

        {#each [{ x: 30, name: 'ONE LIVE STREAM', nameZh: '1 条实时流', input: 'INPUT · A0', rows: leftRows, live: MRT3_ONE_STREAM_LIVE, pad: MRT3_ONE_STREAM_PADDING, show: phase >= 1 }, { x: 370, name: 'FOUR LIVE STREAMS', nameZh: '4 条实时流', input: 'INPUT · A0 B0 C0 D0', rows: rightRows, live: MRT3_FOUR_STREAMS_LIVE, pad: MRT3_FOUR_STREAMS_PADDING, show: phase >= 2 }] as panel}
          <rect x={panel.x} y="160" width="320" height="180" rx="10" fill="var(--bg)" stroke={panel.show ? 'var(--accent)' : 'var(--line)'} stroke-width={panel.show ? 2 : 1} />
          <text x={panel.x + 16} y="182" class="small strong">{t(panel.name, panel.nameZh)}</text>
          <text x={panel.x + 16} y="202" class="tag">{panel.input}</text>
          {#if panel.show}
            {#each panel.rows as row, i}
              <rect data-row={row} x={panel.x + 16 + i * 74} y="216" width="66" height="42" rx="6" fill={row === 'pad' ? 'var(--bg)' : 'var(--accent-soft)'} stroke={row === 'pad' ? 'var(--line)' : 'var(--accent)'} stroke-dasharray={row === 'pad' ? '4 3' : 'none'} />
              <text x={panel.x + 49 + i * 74} y="235" text-anchor="middle" class="code">{row}</text>
              <text x={panel.x + 49 + i * 74} y="251" text-anchor="middle" class="tag">{row === 'pad' ? t('padding', '填充') : t('live', '实时')}</text>
            {/each}
            <text x={panel.x + 16} y="282" class="code">{panel.live} live + {panel.pad} padding = {MRT3_STEP_ROWS}</text>
          {:else}
            <text x={panel.x + 16} y="240" class="tag">{t('rows: waiting for this step', '行：等待本步')}</text>
          {/if}
          {#if phase >= 3}
            <text x={panel.x + 16} y="306" class="tag">{t('encode done · generation skipped', 'encode 完成 · 未进行生成')}</text>
            <text data-first-output="empty" x={panel.x + 16} y="326" class="small strong">{t('engine: zero waveform · client audio: empty', 'engine：全零波形 · 客户端无音频')}</text>
          {/if}
        {/each}

        {#if phase >= 3}
          <text x="360" y="374" text-anchor="middle" class="small strong">{t('accompaniment = the model’s added music: ?', '伴奏 = 模型加入的音乐：？')}</text>
          <text x="360" y="400" text-anchor="middle" class="small strong">{t('Encode ran. Why was generation skipped?', 'encode 已运行，为什么没有生成伴奏？')}</text>
        {/if}
        <text x="360" y="454" text-anchor="middle" class="footnote">{t(`STEP_ROWS = MAX_STREAMS = ${MRT3_STEP_ROWS} · row count, not a measured 4× cost`, `STEP_ROWS = MAX_STREAMS = ${MRT3_STEP_ROWS} · 行数，不是实测 4 倍成本`)}</text>
        <text x="360" y="470" text-anchor="middle" class="footnote">{t('Source-derived comparison · no model run', '按源码构造对照 · 未运行模型')}</text>
      {:else}
        <rect x="14" y="30" width="9" height="9" rx="2" fill="var(--accent)" />
        <text x="29" y="39" class="small">{t('live = input music · row = slot', 'live = 输入音乐 · row = 位置')}</text>
        <rect x="204" y="30" width="9" height="9" rx="2" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="2 2" />
        <text x="219" y="39" class="small">{t('pad = empty row', 'pad = 空行')}</text>
        <text x="14" y="57" class="pt">·</text>
        <text x="26" y="57" class="small">{t('sample = sound value · A0 = first frame (0-based)', 'sample = 声音数值 · A0 = 第一帧（从 0 数）')}</text>

        <rect x="8" y="66" width="304" height="56" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="16" y="82" class="pt">·</text>
        <text x="27" y="82" class="code">48,000 × 0.040 = {fmt(MRT3_SAMPLES_PER_CHANNEL)} samples/ch</text>
        <text x="16" y="99" class="pt">·</text>
        <text x="27" y="99" class="code">{fmt(MRT3_SAMPLES_PER_CHANNEL)} × 2 ch × 2 B = {fmt(MRT3_FRAME_BYTES)} B</text>
        <text x="27" y="116" class="tag">{t('2 channels (L+R) · PCM16 = 2 B/sample · B = bytes', '左右 2 声道 · PCM16 = 每样本 2 B · B = 字节')}</text>

        {#each [{ x: 8, name: '1 LIVE', nameZh: '1 条流', input: 'INPUT · A0', rows: leftRows, live: MRT3_ONE_STREAM_LIVE, pad: MRT3_ONE_STREAM_PADDING, show: phase >= 1 }, { x: 164, name: '4 LIVE', nameZh: '4 条流', input: 'INPUT · A0–D0', rows: rightRows, live: MRT3_FOUR_STREAMS_LIVE, pad: MRT3_FOUR_STREAMS_PADDING, show: phase >= 2 }] as panel}
          <rect x={panel.x} y="132" width="148" height="140" rx="8" fill="var(--bg)" stroke={panel.show ? 'var(--accent)' : 'var(--line)'} stroke-width={panel.show ? 2 : 1} />
          <text x={panel.x + 8} y="148" class="small strong">{t(panel.name, panel.nameZh)}</text>
          <text x={panel.x + 8} y="163" class="tag">{panel.input}</text>
          {#if panel.show}
            {#each panel.rows as row, i}
              <rect data-row={row} x={panel.x + 6 + (i % 2) * 68} y={171 + Math.floor(i / 2) * 21} width="62" height="17" rx="4" fill={row === 'pad' ? 'var(--bg)' : 'var(--accent-soft)'} stroke={row === 'pad' ? 'var(--line)' : 'var(--accent)'} stroke-dasharray={row === 'pad' ? '4 3' : 'none'} />
              <text x={panel.x + 37 + (i % 2) * 68} y={184 + Math.floor(i / 2) * 21} text-anchor="middle" class="code">{row}</text>
            {/each}
            <text x={panel.x + 8} y="222" class="code">{panel.live} live + {panel.pad} pad = {MRT3_STEP_ROWS}</text>
          {:else}
            <text x={panel.x + 8} y="194" class="tag">{t('rows: waiting', '行：等待')}</text>
          {/if}
          {#if phase >= 3}
            <text data-first-output="empty" x={panel.x + 8} y="242" class="tag strong">{t('engine: zero waveform', 'engine：全零波形')}</text>
            <text x={panel.x + 8} y="258" class="tag strong">{t('client audio: empty', '客户端无音频')}</text>
          {/if}
        {/each}

        {#if phase >= 3}
          <text x="160" y="285" text-anchor="middle" class="small strong">{t('accompaniment = added music: ?', '伴奏 = 加入的音乐：？')}</text>
          <text x="160" y="305" text-anchor="middle" class="small strong">{t('Encode ran · generation skipped · why?', 'encode 已运行 · 未生成 · 为什么？')}</text>
        {/if}
        <text x="160" y="323" text-anchor="middle" class="footnote">{t(`STEP_ROWS = MAX_STREAMS = ${MRT3_STEP_ROWS} · no 4× time claim`, `STEP_ROWS = MAX_STREAMS = ${MRT3_STEP_ROWS} · 不是 4 倍耗时`)}</text>
      {/if}
      {:else if step === 1}
      <text x={phone ? 14 : 30} y={phone ? 18 : 28} class="title">{t(phone ? '1-FRAME LAG' : 'THE ENCODER ADDS ONE FRAME OF LAG', phone ? '回答晚一帧' : 'encoder 让回答晚一帧')}</text>
      <text x={phone ? 14 : 30} y={phone ? 42 : 58} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 42 : 58} class="small">{t(phone ? 'seq = call # · encoder = sound → model data' : 'seq = call number, starting at 0 · encoder = turns sound into model data', phone ? 'seq = 调用编号 · encoder = 声音 → 模型数据' : 'seq = 调用编号，从 0 数 · encoder = 把声音变成模型数据')}</text>
      <text x={phone ? 14 : 30} y={phone ? 62 : 80} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 62 : 80} class="small">{t(phone ? 'first output: no data · first answer: zero sound' : 'first encoder output: no audio data yet · first answer: zero sound', phone ? '首次输出无数据 · 首次回答零声音' : '第一次 encoder 输出没有声音数据 · 第一次回答是零声音')}</text>

      {#if !phone}
        <g data-call="0" data-encoder={phase >= 1 ? 'primed' : 'waiting'} data-generation={phase >= 1 ? 'skipped' : 'waiting'} data-output-path={phase >= 1 ? 'drop-empty' : 'waiting'} data-client={phase >= 1 ? 'empty' : 'waiting'} data-received={phase >= 1 ? '1' : '0'} data-answer-input="none">
          <rect x="30" y="96" width="660" height="118" rx="10" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2 : 1} stroke-dasharray={phase >= 1 ? 'none' : '5 4'} />
          <text x="48" y="118" class="small strong">CALL seq=0 · INPUT A0</text>
          <text x="672" y="118" text-anchor="end" class="code">{t(`frames_received${phase >= 1 ? ': before 0 → after 1' : ' before = 0'}`, `frames_received${phase >= 1 ? '：调用前 0 → 调用后 1' : '：调用前 = 0'}`)}</text>
          <text x="48" y="144" class="small">{phase >= 1 ? t('encoder: first setup · A0 data is not ready yet', 'encoder：首次准备 · A0 数据还没好') : t('encoder: waiting', 'encoder：等待')}</text>
          <text x="48" y="170" class="small">{phase >= 1 ? t('model: skipped · no earlier input frame', 'model：跳过 · 此前没有输入帧') : t('model: waiting', 'model：等待')}</text>
          <text x="48" y="196" class="small strong">{phase >= 1 ? t('server: zero sound dropped → empty note inside → your app gets no audio', '服务器：丢掉零声音 → 内部空消息 → 你的 app 没有音频') : t('server and output: waiting', '服务器和输出：等待')}</text>
        </g>
        <g data-call="1" data-encoder={phase >= 2 ? 'a0' : 'waiting'} data-generation={phase >= 2 ? 'generated' : 'waiting'} data-output-path={phase >= 2 ? 'emit' : 'waiting'} data-client={phase >= 2 ? 'silence' : 'waiting'} data-received={phase >= 2 ? '1' : 'pending'} data-answer-input={phase >= 2 ? MRT3_FIRST_ANSWER_INPUT : 'pending'}>
          <rect x="30" y="228" width="660" height="118" rx="10" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 2 : 1} stroke-dasharray={phase >= 2 ? 'none' : '5 4'} />
          <text x="48" y="250" class="small strong">CALL seq={MRT3_FIRST_ANSWER_SEQ} · INPUT A1</text>
          <text x="672" y="250" text-anchor="end" class="code">{t(`frames_received before = ${phase >= 2 ? '1' : '?'}`, `frames_received 调用前 = ${phase >= 2 ? '1' : '?'}`)}</text>
          <text x="48" y="276" class="small">{phase >= 2 ? t('encoder: A0 data is ready now', 'encoder：A0 数据现在准备好了') : t('encoder: waiting', 'encoder：等待')}</text>
          <text x="48" y="302" class="small">{phase >= 2 ? t(`model: makes A0's sound answer · ${MRT3_FRAME_MS} ms of zero sound`, `model：做出 A0 的声音回答 · ${MRT3_FRAME_MS} ms 零声音`) : t('model: waiting', 'model：等待')}</text>
          <text x="48" y="328" class="small strong">{phase >= 2 ? t(`server: keeps A0 answer → your app: PCM16 · ${fmt(MRT3_FRAME_BYTES)} B · starts at stream 0 ms`, `服务器：保留 A0 回答 → 你的 app：PCM16 · ${fmt(MRT3_FRAME_BYTES)} B · 在流时间 0 ms 开始`) : t('server and output: waiting', '服务器和输出：等待')}</text>
        </g>
        {#if phase >= 3}
          <g data-lag={MRT3_ENCODER_LAG_MS}>
            <text x="360" y="382" text-anchor="middle" class="small strong">{t(`seq=${MRT3_FIRST_ANSWER_SEQ} answers A${MRT3_FIRST_ANSWER_INPUT} · ${MRT3_ENCODER_LAG_FRAMES} frame × ${MRT3_FRAME_MS} ms = ${MRT3_ENCODER_LAG_MS} ms lag`, `seq=${MRT3_FIRST_ANSWER_SEQ} 回答 A${MRT3_FIRST_ANSWER_INPUT} · ${MRT3_ENCODER_LAG_FRAMES} 帧 × ${MRT3_FRAME_MS} ms = ${MRT3_ENCODER_LAG_MS} ms 延迟`)}</text>
            <text x="360" y="412" text-anchor="middle" class="small strong">{t('A1 is still waiting. Which call answers it?', 'A1 还在等。哪次调用回答它？')}</text>
          </g>
        {/if}
        <text x="360" y="454" text-anchor="middle" class="footnote">{t('Public stereo test values · session renamed A · Python test not run', '公开立体声测试值 · session 改称 A · 未运行 Python 测试')}</text>
        <text x="360" y="470" text-anchor="middle" class="footnote">{t('Source-derived animation · the first emitted frame is silent', '按源码推演动画 · 第一份发出的帧是静音')}</text>
      {:else}
        <g data-call="0" data-encoder={phase >= 1 ? 'primed' : 'waiting'} data-generation={phase >= 1 ? 'skipped' : 'waiting'} data-output-path={phase >= 1 ? 'drop-empty' : 'waiting'} data-client={phase >= 1 ? 'empty' : 'waiting'} data-received={phase >= 1 ? '1' : '0'} data-answer-input="none">
          <rect x="8" y="74" width="304" height="84" rx="8" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2 : 1} stroke-dasharray={phase >= 1 ? 'none' : '5 4'} />
          <text x="16" y="91" class="small strong">seq=0 · input A0</text>
          <text x="304" y="91" text-anchor="end" class="tag">{t(`received${phase >= 1 ? ': before 0 → after 1' : ' before = 0'}`, `received${phase >= 1 ? '：调用前 0 → 调用后 1' : '：调用前 = 0'}`)}</text>
          <text x="16" y="110" class="tag">{phase >= 1 ? t('encoder: first setup · A0 data not ready', 'encoder：首次准备 · A0 数据没好') : t('encoder: waiting', 'encoder：等待')}</text>
          <text x="16" y="129" class="tag">{phase >= 1 ? t('model: skipped · no earlier input', 'model：跳过 · 此前没有输入') : t('model: waiting', 'model：等待')}</text>
          <text x="16" y="148" class="tag strong">{phase >= 1 ? t('server: drop zeros → empty inside → app: no audio', '服务器：丢弃零声音 → 内部空 → app 无音频') : t('server and output: waiting', '服务器和输出：等待')}</text>
        </g>
        <g data-call="1" data-encoder={phase >= 2 ? 'a0' : 'waiting'} data-generation={phase >= 2 ? 'generated' : 'waiting'} data-output-path={phase >= 2 ? 'emit' : 'waiting'} data-client={phase >= 2 ? 'silence' : 'waiting'} data-received={phase >= 2 ? '1' : 'pending'} data-answer-input={phase >= 2 ? MRT3_FIRST_ANSWER_INPUT : 'pending'}>
          <rect x="8" y="166" width="304" height="84" rx="8" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 2 : 1} stroke-dasharray={phase >= 2 ? 'none' : '5 4'} />
          <text x="16" y="183" class="small strong">seq={MRT3_FIRST_ANSWER_SEQ} · input A1</text>
          <text x="304" y="183" text-anchor="end" class="tag">{phase >= 2 ? `start 0 ms · ${MRT3_FRAME_MS} ms long` : 'received = ?'}</text>
          <text x="16" y="202" class="tag">{phase >= 2 ? t('received before = 1 · A0 data ready', '调用前已收 1 帧 · A0 数据好了') : t('encoder: waiting', 'encoder：等待')}</text>
          <text x="16" y="221" class="tag">{phase >= 2 ? t(`model: makes A0's silent answer`, `model：做出 A0 的零声音回答`) : t('model: waiting', 'model：等待')}</text>
          <text x="16" y="240" class="tag strong">{phase >= 2 ? t(`server: keep + send → app: PCM16 · ${fmt(MRT3_FRAME_BYTES)} B`, `服务器：保留并发给 app：PCM16 · ${fmt(MRT3_FRAME_BYTES)} B`) : t('server and output: waiting', '服务器和输出：等待')}</text>
        </g>
        {#if phase >= 3}
          <g data-lag={MRT3_ENCODER_LAG_MS}>
            <text x="160" y="270" text-anchor="middle" class="small strong">seq={MRT3_FIRST_ANSWER_SEQ} → A{MRT3_FIRST_ANSWER_INPUT} · {MRT3_ENCODER_LAG_FRAMES} × {MRT3_FRAME_MS} ms = {MRT3_ENCODER_LAG_MS} ms</text>
            <text x="160" y="292" text-anchor="middle" class="small strong">{t('Which call answers A1?', '哪次调用回答 A1？')}</text>
          </g>
        {/if}
        <text x="160" y="323" text-anchor="middle" class="footnote">{t('public stereo test · renamed A · not run', '公开立体声测试 · 改称 A · 未运行')}</text>
      {/if}
      {:else}
      <text x={phone ? 14 : 30} y={phone ? 18 : 28} class="title">{t(phone ? 'EMPTY END → A4' : 'AN EMPTY END RELEASES THE LAST ANSWER', phone ? '空输入结束 → 最后回答' : '空输入结束，放出最后回答')}</text>
      <text x={phone ? 14 : 30} y={phone ? 42 : 58} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 42 : 58} class="small">{t(phone ? 'end: 0 B from you · other empty input fails' : 'end of input: 0 B from you · otherwise empty input is rejected', phone ? '结束：你发 0 B · 其他空输入会被拒绝' : '输入结束：你发 0 B · 其他时候的空输入会被拒绝')}</text>
      <text x={phone ? 14 : 30} y={phone ? 62 : 80} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 62 : 80} class="small">{t(phone ? 'server adds silence · flush releases the last answer' : 'server adds 1 silent frame · flush = lets the waiting last answer out', phone ? '服务器补静音 · flush = 放出最后回答' : '服务器补 1 帧静音 · flush = 让仍在等待的最后回答出来')}</text>
      <text x={phone ? 14 : 30} y={phone ? 76 : 102} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 76 : 102} class="small">{t(phone ? 'stream start = answer-audio position · not call time' : 'stream start = position in the answer audio · not the call’s arrival time', phone ? '流开始 = 回答音频的位置 · 不是调用时间' : '流开始时间 = 回答音频里的位置 · 不是调用到达的时间')}</text>

      {#if !phone}
        <rect x="30" y="116" width="660" height="202" rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x="48" y="137" class="tag strong">call</text>
        <text x="150" y="137" class="tag strong">input</text>
        <text x="350" y="137" class="tag strong">answer</text>
        <text x="672" y="137" text-anchor="end" class="tag strong">app audio · stream start</text>
        {#each MRT3_CONTINUATION_CALLS as call}
          {@const show = revealed(call.seq)}
          <g data-call={call.seq} data-encoder={call.seq === 0 ? 'primed' : show ? `a${call.answerInput}` : 'waiting'} data-generation={call.seq === 0 ? 'skipped' : show ? 'generated' : 'waiting'} data-output-path={call.seq === 0 ? 'drop-empty' : show ? 'emit' : 'waiting'} data-client={call.seq === 0 ? 'empty' : !show ? 'waiting' : call.seq === 1 ? 'silence' : call.end ? 'audio-eos' : 'audio'} data-received={call.seq <= 1 ? '1' : show ? `${call.seq}` : 'pending'} data-answer-input={call.seq === 0 ? 'none' : show ? call.answerInput : 'pending'}>
            <rect x="38" y={146 + call.seq * 28} width="644" height="26" rx="5" fill={call.seq > 1 && phase === call.seq - 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={call.seq > 1 && phase === call.seq - 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={call.seq > 1 && phase === call.seq - 1 ? 2 : 1} />
            <text x="48" y={165 + call.seq * 28} class="small strong">seq={call.seq}{call.end ? ' · END' : ''}</text>
            <text x="150" y={165 + call.seq * 28} class="code">{call.end ? '0 B → +1 silent frame' : `A${call.seq}`}</text>
            <text x="350" y={165 + call.seq * 28} class="small">{!show ? 'waiting' : call.seq === 0 ? 'no audio' : `A${call.answerInput}${call.seq === 1 ? ' · silent' : ''}`}</text>
            <text x="672" y={165 + call.seq * 28} text-anchor="end" class="code">{call.seq === 0 ? '—' : !show ? '?' : `${call.startMs} ms`}</text>
          </g>
        {/each}
        {#if phase >= MRT3_END_SEQ - 1}
          <g data-lag={MRT3_ENCODER_LAG_MS}>
            <text x="360" y="346" text-anchor="middle" class="small strong">{t(`${MRT3_CONTINUATION_INPUT_COUNT} inputs A0–A${MRT3_FINAL_ANSWER_INPUT} → ${MRT3_CONTINUATION_INPUT_COUNT} answers A0–A${MRT3_FINAL_ANSWER_INPUT} · each ${fmt(MRT3_FRAME_BYTES)} B / ${MRT3_FRAME_MS} ms`, `${MRT3_CONTINUATION_INPUT_COUNT} 个输入 A0–A${MRT3_FINAL_ANSWER_INPUT} → ${MRT3_CONTINUATION_INPUT_COUNT} 个回答 A0–A${MRT3_FINAL_ANSWER_INPUT} · 每个 ${fmt(MRT3_FRAME_BYTES)} B / ${MRT3_FRAME_MS} ms`)}</text>
            <text x="360" y="372" text-anchor="middle" class="small strong">{t(`A${MRT3_FINAL_ANSWER_INPUT} plays ${MRT3_FINAL_ANSWER_START_MS}–${MRT3_FINAL_ANSWER_END_MS} ms in the answer audio · end comes after it`, `A${MRT3_FINAL_ANSWER_INPUT} 在回答音频的 ${MRT3_FINAL_ANSWER_START_MS}–${MRT3_FINAL_ANSWER_END_MS} ms 播放 · 结束在它之后`)}</text>
            <text x="360" y="402" text-anchor="middle" class="small strong">{t('drums = text setting the accompaniment role or style to drums · not audio', 'drums = 把伴奏设为鼓声的 role 或 style 文字 · 不是音频帧')}</text>
            <text x="360" y="426" text-anchor="middle" class="small strong">{t(`It arrives before seq=${MRT3_END_SEQ - 1}. Should it change A${MRT3_FINAL_ANSWER_INPUT - 1}, A${MRT3_FINAL_ANSWER_INPUT}, or both?`, `它在 seq=${MRT3_END_SEQ - 1} 前到达。该改 A${MRT3_FINAL_ANSWER_INPUT - 1}、A${MRT3_FINAL_ANSWER_INPUT}，还是两个都改？`)}</text>
          </g>
        {/if}
        <text x="360" y="454" text-anchor="middle" class="footnote">{t('Public four-frame test + constructed A4 continuation · Python test not run', '公开四帧测试 + 构造的 A4 续例 · 未运行 Python 测试')}</text>
        <text x="360" y="470" text-anchor="middle" class="footnote">{t('Source-derived animation · no model run · no playback deadline claimed', '按源码推演动画 · 未运行模型 · 不声称播放 deadline')}</text>
      {:else}
        <rect x="8" y="86" width="304" height="160" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="16" y="103" class="tag strong">seq</text>
        <text x="62" y="103" class="tag strong">input</text>
        <text x="158" y="103" class="tag strong">answer</text>
        <text x="304" y="103" text-anchor="end" class="tag strong">start</text>
        {#each MRT3_CONTINUATION_CALLS as call}
          {@const show = revealed(call.seq)}
          <g data-call={call.seq} data-encoder={call.seq === 0 ? 'primed' : show ? `a${call.answerInput}` : 'waiting'} data-generation={call.seq === 0 ? 'skipped' : show ? 'generated' : 'waiting'} data-output-path={call.seq === 0 ? 'drop-empty' : show ? 'emit' : 'waiting'} data-client={call.seq === 0 ? 'empty' : !show ? 'waiting' : call.seq === 1 ? 'silence' : call.end ? 'audio-eos' : 'audio'} data-received={call.seq <= 1 ? '1' : show ? `${call.seq}` : 'pending'} data-answer-input={call.seq === 0 ? 'none' : show ? call.answerInput : 'pending'}>
            <rect x="12" y={110 + call.seq * 22} width="296" height="20" rx="4" fill={call.seq > 1 && phase === call.seq - 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={call.seq > 1 && phase === call.seq - 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={call.seq > 1 && phase === call.seq - 1 ? 2 : 1} />
            <text x="16" y={125 + call.seq * 22} class="tag strong">{call.end ? `s${call.seq} · end` : `s${call.seq}`}</text>
            <text x="62" y={125 + call.seq * 22} class="tag">{call.end ? '0 B → +1 silent' : `A${call.seq}`}</text>
            <text x="158" y={125 + call.seq * 22} class="tag">{!show ? 'waiting' : call.seq === 0 ? 'none' : `A${call.answerInput}${call.seq === 1 ? ' · silent' : ''}`}</text>
            <text x="304" y={125 + call.seq * 22} text-anchor="end" class="tag">{call.seq === 0 ? '—' : !show ? '?' : `${call.startMs} ms`}</text>
          </g>
        {/each}
        {#if phase >= MRT3_END_SEQ - 1}
          <g data-lag={MRT3_ENCODER_LAG_MS}>
            <text x="160" y="258" text-anchor="middle" class="small strong">{t(`${MRT3_CONTINUATION_INPUT_COUNT} inputs → ${MRT3_CONTINUATION_INPUT_COUNT} answers · ${fmt(MRT3_FRAME_BYTES)} B each`, `${MRT3_CONTINUATION_INPUT_COUNT} 个输入 → ${MRT3_CONTINUATION_INPUT_COUNT} 个回答 · 每个 ${fmt(MRT3_FRAME_BYTES)} B`)}</text>
            <text x="160" y="275" text-anchor="middle" class="small strong">{t(`A${MRT3_FINAL_ANSWER_INPUT} · ${MRT3_FINAL_ANSWER_START_MS}–${MRT3_FINAL_ANSWER_END_MS} ms in answer audio · then end`, `A${MRT3_FINAL_ANSWER_INPUT} · 回答音频 ${MRT3_FINAL_ANSWER_START_MS}–${MRT3_FINAL_ANSWER_END_MS} ms · 随后结束`)}</text>
            <text x="160" y="292" text-anchor="middle" class="small strong">{t('drums = text asking for drum accompaniment · not audio', 'drums = 要鼓声伴奏的文字 · 不是音频')}</text>
            <text x="160" y="308" text-anchor="middle" class="small strong">{t(`before seq=${MRT3_END_SEQ - 1}: change A${MRT3_FINAL_ANSWER_INPUT - 1}, A${MRT3_FINAL_ANSWER_INPUT}, or both?`, `seq=${MRT3_END_SEQ - 1} 前到达：改 A${MRT3_FINAL_ANSWER_INPUT - 1}、A${MRT3_FINAL_ANSWER_INPUT}，还是都改？`)}</text>
          </g>
        {/if}
        <text x="160" y="326" text-anchor="middle" class="footnote">{t('public pattern + constructed A4 · not run', '公开模式 + 构造 A4 · 未运行')}</text>
      {/if}
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .tag { font-size: 12px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .footnote { font-size: 12px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .code { font-size: 10.5px; }
    .tag { font-size: 10.5px; }
    .footnote { font-size: 10.5px; }
    :global(.controls .buttons .chapter) { max-width: 50%; }
  }
</style>
