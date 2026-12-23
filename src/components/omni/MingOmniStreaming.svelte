<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    MING_C1_STREAM_FIRST_S,
    MING_C1_NONSTREAM_FULL_S,
    MING_C1_STREAM_QPS,
    MING_C1_NONSTREAM_QPS,
    MING_C1_FIRST_DELTA_S,
    MING_C1_FIRST_RATIO,
    MING_C1_THROUGHPUT_COST_PERCENT,
    MING_BENCHMARK_TIME_SCALE_S,
    MING_BENCHMARK_QPS_SCALE,
    MING_DEFAULT_STAGE_COUNT,
    MING_STREAMING_STAGE_COUNT,
    MING_DEFAULT_AGGREGATE_WAV_COUNT,
    MING_TOKEN_IDS,
    MING_TOKEN_DELTAS,
    MING_TOKEN_UTF8_BYTES,
    MING_TOKEN_FULL_TEXT,
    MING_SEGMENT_FIXTURE,
    MING_SEGMENT_PRODUCTION,
    MING_SEGMENT_FIRST_TEXT,
    MING_SEGMENT_TAIL_TEXT,
    MING_SEGMENT_FIRST_WORDS,
    MING_SEGMENT_TAIL_WORDS,
    MING_SEGMENT_COUNT,
    MING_FAKE_CHUNKS_PER_SEGMENT,
    MING_FAKE_SAMPLES_PER_CHUNK,
    MING_FAKE_BYTES_PER_SAMPLE,
    MING_FAKE_BYTES_PER_CHUNK,
    MING_FAKE_AUDIO_CHUNK_COUNT,
    MING_FAKE_SEGMENT_IDS,
    MING_SAMPLE_RATE,
    MING_PCM_BYTES_PER_SAMPLE,
    MING_WAV_HEADER_BYTES,
    MING_FAKE_PCM_BYTES_PER_CHUNK,
    MING_FAKE_WAV_BYTES_PER_CHUNK,
    MING_C4_STREAM_FIRST_S,
    MING_C4_NONSTREAM_FULL_S,
    MING_C4_STREAM_QPS,
    MING_C4_NONSTREAM_QPS,
    MING_C4_FIRST_DELAY_S,
    MING_C4_THROUGHPUT_COST_PERCENT,
    MING_C4_BENCHMARK_TIME_SCALE_S,
    MING_C4_BENCHMARK_QPS_SCALE,
  } from '../../omni/numbers';

  type Scene = 'opening' | 'controls' | 'tokens' | 'segments' | 'talker' | 'response' | 'closing';
  type Step = {
    scene: Scene;
    caption: string;
    captionZh: string;
    title: string;
    titleZh: string;
    phoneTitle: string;
    phoneTitleZh: string;
    phases: readonly string[];
  };

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps: Step[] = [{
    scene: 'opening',
    caption: `At c=1, streaming's first chunk arrived ${MING_C1_FIRST_DELTA_S.toFixed(3)} s earlier. Throughput fell ${MING_C1_THROUGHPUT_COST_PERCENT.toFixed(2)}%.`,
    captionZh: `c=1 时，流式首块早到 ${MING_C1_FIRST_DELTA_S.toFixed(3)} 秒。吞吐量下降 ${MING_C1_THROUGHPUT_COST_PERCENT.toFixed(2)}%。`,
    title: 'FIRST AUDIO EARLIER · THROUGHPUT LOWER',
    titleZh: '首块更早 · 吞吐更低',
    phoneTitle: `c=1 · −${MING_C1_THROUGHPUT_COST_PERCENT.toFixed(2)}%`,
    phoneTitleZh: `c=1 · −${MING_C1_THROUGHPUT_COST_PERCENT.toFixed(2)}%`,
    phases: ['routes', 'stream', 'nonstream', 'throughput', 'question'],
  }, {
    scene: 'controls',
    caption: `Launch chooses ${MING_DEFAULT_STAGE_COUNT} or ${MING_STREAMING_STAGE_COUNT} stages. Request fields choose outputs and delivery.`,
    captionZh: `启动配置选择 ${MING_DEFAULT_STAGE_COUNT} 或 ${MING_STREAMING_STAGE_COUNT} 个 stage。请求字段选择输出和传递方式。`,
    title: 'LAUNCH PICKS THE GRAPH · REQUEST PICKS DELIVERY',
    titleZh: '启动选图 · 请求选输出和传递',
    phoneTitle: 'GRAPH ≠ OUTPUT ≠ WIRE',
    phoneTitleZh: '图 ≠ 输出 ≠ 传递',
    phases: ['request', 'graphs', 'sse', 'outcomes', 'question'],
  }, {
    scene: 'tokens',
    caption: 'Each token forks into a raw ID and new text. Decode gets the ID; segmenter gets the text.',
    captionZh: '每个 token 分成原始 ID 和新文本。decode 接收 ID，segmenter 接收文本。',
    title: 'ONE THINKER TOKEN · TWO PAYLOADS',
    titleZh: '一个 thinker token · 两份数据',
    phoneTitle: 'ID → DECODE · TEXT → SEGMENTER',
    phoneTitleZh: 'ID 给 decode · 文本给 segmenter',
    phases: ['input', 'hello', 'world', 'punctuation', 'tail', 'question'],
  }, {
    scene: 'segments',
    caption: 'The tail waits through stream_done without payload. The payload releases segment 1; count becomes 2.',
    captionZh: '只有 stream_done、没有 payload 时，尾部仍等待。payload 到达后放出分段 1，总数变成 2。',
    title: 'TEXT DONE IS NOT FINALIZATION',
    titleZh: '文本结束不等于可以收尾',
    phoneTitle: 'DONE + PAYLOAD → FLUSH',
    phoneTitleZh: 'DONE＋PAYLOAD → 放出尾部',
    phases: ['config', 'first', 'tail', 'done-only', 'payload', 'question'],
  }, {
    scene: 'talker',
    caption: `Each segment makes two fake ${MING_FAKE_SAMPLES_PER_CHUNK}-sample chunks. Four chunks precede the final counts.`,
    captionZh: `每段产生两个 ${MING_FAKE_SAMPLES_PER_CHUNK} 采样的 fake chunk。四个 chunk 之后才有最终计数。`,
    title: 'TWO SEGMENTS → FOUR AUDIO CHUNKS',
    titleZh: '两个分段 → 四个音频 chunk',
    phoneTitle: '2 SEGMENTS → 4 CHUNKS',
    phoneTitleZh: '2 段 → 4 个 chunk',
    phases: ['fixture', 'segment0a', 'segment0b', 'segment1a', 'segment1b', 'result', 'question'],
  }, {
    scene: 'response',
    caption: `Each delta carries an independent ${MING_SAMPLE_RATE.toLocaleString('en-US')} Hz WAV. Decode each one, then concatenate PCM.`,
    captionZh: `每个 delta 携带独立的 ${MING_SAMPLE_RATE.toLocaleString('en-US')} Hz WAV。逐块解码，再拼接 PCM。`,
    title: 'EACH AUDIO DELTA IS A COMPLETE WAV',
    titleZh: '每个音频 delta 都是完整 WAV',
    phoneTitle: '4 DELTAS → 4 WAVS → PCM',
    phoneTitleZh: '4 个 delta → 4 个 WAV → PCM',
    phases: ['internal', 'first-wav', 'remaining-wavs', 'metadata', 'decode', 'join', 'question'],
  }, {
    scene: 'closing',
    caption: `At c=4, streaming's first chunk arrived ${MING_C4_FIRST_DELAY_S.toFixed(3)} s later. Throughput fell ${MING_C4_THROUGHPUT_COST_PERCENT.toFixed(2)}%.`,
    captionZh: `c=4 时，流式首块晚到 ${MING_C4_FIRST_DELAY_S.toFixed(3)} 秒。吞吐量下降 ${MING_C4_THROUGHPUT_COST_PERCENT.toFixed(2)}%。`,
    title: 'C=4 · FIRST AUDIO LATER · THROUGHPUT LOWER',
    titleZh: 'c=4 · 首块更晚 · 吞吐更低',
    phoneTitle: `c=4 · −${MING_C4_THROUGHPUT_COST_PERCENT.toFixed(2)}%`,
    phoneTitleZh: `c=4 更晚 · −${MING_C4_THROUGHPUT_COST_PERCENT.toFixed(2)}%`,
    phases: ['setup', 'stream', 'nonstream', 'throughput', 'close'],
  }];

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
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => (phone = query.matches);
    const updateMotion = () => (reducedMotion = motionQuery.matches);
    update();
    updateMotion();
    query.addEventListener('change', update);
    motionQuery.addEventListener('change', updateMotion);
    return () => {
      query.removeEventListener('change', update);
      motionQuery.removeEventListener('change', updateMotion);
    };
  });

  const PHASE_MS = 1500, REST_MS = 2400;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = cur.phases.length;
    phase = 0;
    if (reducedMotion) { phase = count - 1; return; }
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

  const finalPhase = $derived(cur.phases.length - 1);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? (cur.scene === 'closing' ? 320 : cur.scene === 'talker' ? 510 : cur.scene === 'controls' ? 500 : 490) : 500);
  const timeWidth = (seconds: number) => (phone ? 196 : 470) * seconds / MING_BENCHMARK_TIME_SCALE_S;
  const qpsWidth = (qps: number) => (phone ? 140 : 400) * qps / MING_BENCHMARK_QPS_SCALE;
  const streamTimeWidth = $derived(cur.scene === 'opening' && phase >= 1 ? timeWidth(MING_C1_STREAM_FIRST_S) : 0);
  const nonstreamTimeWidth = $derived(cur.scene === 'opening' && phase >= 2 ? timeWidth(MING_C1_NONSTREAM_FULL_S) : 0);
  const streamQpsWidth = $derived(cur.scene === 'opening' && phase >= 3 ? qpsWidth(MING_C1_STREAM_QPS) : 0);
  const nonstreamQpsWidth = $derived(cur.scene === 'opening' && phase >= 3 ? qpsWidth(MING_C1_NONSTREAM_QPS) : 0);
  const openingDeltaVisible = $derived(cur.scene === 'opening' && phase >= 2);
  const openingThroughputVisible = $derived(cur.scene === 'opening' && phase >= 3);
  const openingQuestionVisible = $derived(cur.scene === 'opening' && phase >= 4);
  const controlSse = $derived(cur.scene === 'controls' && phase >= 2);
  const controlOutcomes = $derived(cur.scene === 'controls' && phase >= 3);
  const controlQuestion = $derived(cur.scene === 'controls' && phase >= 4);
  const tokenForkCount = $derived(cur.scene === 'tokens' ? Math.min(phase, MING_TOKEN_IDS.length) : 0);
  const tokenDecodeIds = $derived(MING_TOKEN_IDS.slice(0, tokenForkCount).join(','));
  const tokenFullText = $derived(MING_TOKEN_DELTAS.slice(0, tokenForkCount).join(''));
  const tokenQuestion = $derived(cur.scene === 'tokens' && phase >= 5);
  const segmentCount = $derived(cur.scene !== 'segments' ? 0 : phase >= 4 ? MING_SEGMENT_COUNT : phase >= 1 ? 1 : 0);
  const segmentBuffer = $derived(cur.scene !== 'segments' ? '' : phase === 0 ? '(waiting for text)' : phase === 1 ? '(empty after segment 0)' : phase <= 3 ? MING_SEGMENT_TAIL_TEXT : '(empty after segment 1)');
  const segmentStreamDone = $derived(cur.scene === 'segments' && phase >= 3);
  const segmentPayload = $derived(cur.scene === 'segments' && phase >= 4);
  const segmentQuestion = $derived(cur.scene === 'segments' && phase >= 5);
  const talkerChunkCount = $derived(cur.scene === 'talker' ? Math.min(phase, MING_FAKE_AUDIO_CHUNK_COUNT) : 0);
  const talkerChunkIds = $derived(MING_FAKE_SEGMENT_IDS.slice(0, talkerChunkCount).join(','));
  const talkerResult = $derived(cur.scene === 'talker' && phase >= 5);
  const talkerQuestion = $derived(cur.scene === 'talker' && phase >= 6);
  const responseWavCount = $derived(cur.scene !== 'response' ? 0 : phase === 0 ? 0 : phase === 1 ? 1 : MING_FAKE_AUDIO_CHUNK_COUNT);
  const responseMetadataRemoved = $derived(cur.scene === 'response' && phase >= 3);
  const responseDecoded = $derived(cur.scene === 'response' && phase >= 4);
  const responsePcmJoined = $derived(cur.scene === 'response' && phase >= 5);
  const responseQuestion = $derived(cur.scene === 'response' && phase >= 6);
  const closingTimeWidth = (seconds: number) => (phone ? 196 : 430) * seconds / MING_C4_BENCHMARK_TIME_SCALE_S;
  const closingQpsWidth = (qps: number) => (phone ? 196 : 430) * qps / MING_C4_BENCHMARK_QPS_SCALE;
  const closingStreamTimeWidth = $derived(cur.scene === 'closing' && phase >= 1 ? closingTimeWidth(MING_C4_STREAM_FIRST_S) : 0);
  const closingNonstreamTimeWidth = $derived(cur.scene === 'closing' && phase >= 2 ? closingTimeWidth(MING_C4_NONSTREAM_FULL_S) : 0);
  const closingStreamQpsWidth = $derived(cur.scene === 'closing' && phase >= 3 ? closingQpsWidth(MING_C4_STREAM_QPS) : 0);
  const closingNonstreamQpsWidth = $derived(cur.scene === 'closing' && phase >= 3 ? closingQpsWidth(MING_C4_NONSTREAM_QPS) : 0);
  const closingDeltaVisible = $derived(cur.scene === 'closing' && phase >= 2);
  const closingThroughputVisible = $derived(cur.scene === 'closing' && phase >= 3);
  const closingSummaryVisible = $derived(cur.scene === 'closing' && phase >= 4);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}
      data-scene={cur.scene} data-stream-time-width={streamTimeWidth} data-nonstream-time-width={nonstreamTimeWidth}
      data-stream-qps-width={streamQpsWidth} data-nonstream-qps-width={nonstreamQpsWidth}
      data-opening-delta={openingDeltaVisible} data-opening-throughput={openingThroughputVisible}
      data-control-sse={controlSse} data-control-outcomes={controlOutcomes}
      data-token-fork-count={tokenForkCount} data-token-decode-ids={tokenDecodeIds} data-token-full-text={tokenFullText}
      data-segment-count={segmentCount} data-segment-buffer={segmentBuffer} data-segment-stream-done={segmentStreamDone} data-segment-payload={segmentPayload}
      data-talker-chunk-count={talkerChunkCount} data-talker-chunk-ids={talkerChunkIds} data-talker-result={talkerResult}
      data-response-wav-count={responseWavCount} data-response-metadata-removed={responseMetadataRemoved} data-response-pcm-joined={responsePcmJoined}
      data-closing-stream-time-width={closingStreamTimeWidth} data-closing-nonstream-time-width={closingNonstreamTimeWidth}
      data-closing-stream-qps-width={closingStreamQpsWidth} data-closing-nonstream-qps-width={closingNonstreamQpsWidth}
      data-closing-delta={closingDeltaVisible} data-closing-throughput={closingThroughputVisible} data-closing-summary={closingSummaryVisible}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      <text x={phone ? 18 : 30} y={phone ? 18 : 32} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>

      {#if cur.scene === 'opening'}
      <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small strong">{t(phone ? 'HISTORICAL PAIR · c=1 = one at a time' : 'HISTORICAL PAIRED MEASUREMENT · c=1 = one request at a time', phone ? '历史配对 · c=1 = 一次一个请求' : '历史配对测量 · c=1 = 一次一个请求')}</text>
      <g data-opening-routes>
        <rect x={phone ? 18 : 30} y={phone ? 54 : 80} width={phone ? 264 : 320} height={phone ? 46 : 62} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 28 : 42} y={phone ? 73 : 102} class="small strong">{t('STREAMING · chunks as generated', '流式 · 边生成边发 chunk')}</text>
        <text x={phone ? 28 : 42} y={phone ? 91 : 125} class="code">{t('first SSE audio chunk ≠ speaker onset', '首个 SSE 音频 chunk ≠ 扬声器开播')}</text>
        <rect x={phone ? 18 : 370} y={phone ? 108 : 80} width={phone ? 264 : 320} height={phone ? 46 : 62} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 382} y={phone ? 127 : 102} class="small strong">{t('NON-STREAMING · one full response', '非流式 · 一个完整响应')}</text>
        <text x={phone ? 28 : 382} y={phone ? 145 : 125} class="code">{t('audio waits for the complete result', '音频等待完整结果')}</text>
      </g>
      <text x={phone ? 18 : 30} y={phone ? 174 : 160} class="code">{t(phone ? 'H100 · thinker 4 GPUs + talker 1 GPU' : 'H100-class · TP4 = thinker on 4 GPUs + talker on another', phone ? 'H100 级 · thinker 4 卡 + talker 1 卡' : 'H100 级 · TP4 = thinker 用 4 卡，talker 另用 1 卡')}</text>
      <text x={phone ? 18 : 30} y={phone ? 190 : 177} class="code">{t(phone ? 'DB30 · same prompt + settings' : 'DB30 voice · same prompt and settings · matched pair', phone ? 'DB30 · 相同 prompt 和设置' : 'DB30 voice · 相同 prompt 和设置 · 配对比较')}</text>

      <text x={phone ? 18 : 30} y={phone ? 214 : 196} class="small strong">{t(`TIME · same 0–${MING_BENCHMARK_TIME_SCALE_S} s scale`, `时间 · 同一 0–${MING_BENCHMARK_TIME_SCALE_S} 秒刻度`)}</text>
      <text x={phone ? 18 : 30} y={phone ? 232 : 212} class="code">{t('streaming first chunk', '流式首块')}</text>
      <rect data-stream-time-track x={phone ? 18 : 150} y={phone ? 240 : 215} width={phone ? 196 : 470} height="18" rx="4" fill="var(--bg)" stroke="var(--line)" />
      <rect data-stream-time-bar x={phone ? 18 : 150} y={phone ? 240 : 215} width={streamTimeWidth} height="18" rx="4" fill="var(--accent)" style="transition: width 700ms" />
      <text x={phone ? 282 : 690} y={phone ? 254 : 229} text-anchor="end" class="result">{phase >= 1 ? `${MING_C1_STREAM_FIRST_S} s` : '…'}</text>
      <text x={phone ? 18 : 30} y={phone ? 278 : 249} class="code">{t('non-streaming full response', '非流式完整响应')}</text>
      <rect data-nonstream-time-track x={phone ? 18 : 150} y={phone ? 286 : 255} width={phone ? 196 : 470} height="18" rx="4" fill="var(--bg)" stroke="var(--line)" />
      <rect data-nonstream-time-bar x={phone ? 18 : 150} y={phone ? 286 : 255} width={nonstreamTimeWidth} height="18" rx="4" fill="var(--gen)" style="transition: width 700ms" />
      <text x={phone ? 282 : 690} y={phone ? 300 : 269} text-anchor="end" class="result">{phase >= 2 ? `${MING_C1_NONSTREAM_FULL_S} s` : '…'}</text>

      <g data-opening-delta opacity={openingDeltaVisible ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 18 : 150} y={phone ? 316 : 292} width={phone ? 264 : 500} height="38" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={W / 2 + (phone ? 0 : 60)} y={phone ? 340 : 317} text-anchor="middle" class="result">{MING_C1_NONSTREAM_FULL_S} − {MING_C1_STREAM_FIRST_S} = {MING_C1_FIRST_DELTA_S.toFixed(3)} s {t('earlier', '更早')}</text>
      </g>

      <text x={phone ? 18 : 30} y={phone ? 374 : 354} class="small strong">{t(phone ? `THROUGHPUT · req/s · 0–${MING_BENCHMARK_QPS_SCALE} scale` : `THROUGHPUT · completed requests/s · same 0–${MING_BENCHMARK_QPS_SCALE} scale`, phone ? `吞吐 · 请求/秒 · 0–${MING_BENCHMARK_QPS_SCALE} 刻度` : `吞吐 · 每秒完成请求 · 同一 0–${MING_BENCHMARK_QPS_SCALE} 刻度`)}</text>
      <text x={phone ? 18 : 30} y={phone ? 394 : 382} class="code">streaming</text>
      <rect data-stream-qps-track x={phone ? 104 : 160} y={phone ? 382 : 367} width={phone ? 140 : 400} height="15" rx="4" fill="var(--bg)" stroke="var(--line)" />
      <rect data-stream-qps-bar x={phone ? 104 : 160} y={phone ? 382 : 367} width={streamQpsWidth} height="15" rx="4" fill="var(--accent)" style="transition: width 700ms" />
      <text x={phone ? 282 : 690} y={phone ? 394 : 380} text-anchor="end" class="result">{phase >= 3 ? MING_C1_STREAM_QPS : '…'}</text>
      <text x={phone ? 18 : 30} y={phone ? 420 : 414} class="code">non-streaming</text>
      <rect data-nonstream-qps-track x={phone ? 104 : 160} y={phone ? 408 : 399} width={phone ? 140 : 400} height="15" rx="4" fill="var(--bg)" stroke="var(--line)" />
      <rect data-nonstream-qps-bar x={phone ? 104 : 160} y={phone ? 408 : 399} width={nonstreamQpsWidth} height="15" rx="4" fill="var(--gen)" style="transition: width 700ms" />
      <text x={phone ? 282 : 690} y={phone ? 420 : 412} text-anchor="end" class="result">{phase >= 3 ? MING_C1_NONSTREAM_QPS : '…'}</text>
      <text x={phone ? 18 : 690} y={phone ? 440 : 439} text-anchor={phone ? 'start' : 'end'} class="result" opacity={openingThroughputVisible ? 1 : 0}>{phone ? `−${MING_C1_THROUGHPUT_COST_PERCENT.toFixed(2)}% · ${MING_C1_FIRST_RATIO.toFixed(2)}×` : `(${MING_C1_NONSTREAM_QPS} − ${MING_C1_STREAM_QPS}) ÷ ${MING_C1_NONSTREAM_QPS} = ${MING_C1_THROUGHPUT_COST_PERCENT.toFixed(2)}% ${t('lower', '更低')} · ${MING_C1_FIRST_RATIO.toFixed(2)}× ${t('time ratio', '时间比')}`}</text>
      <text x={W / 2} y={phone ? 464 : 458} text-anchor="middle" class="result" opacity={openingQuestionVisible ? 1 : 0}>{t(phone ? 'Where can audio start early?' : 'Where can streaming release audio before the reply ends?', phone ? '音频能从哪里提前发出？' : '流式路径能在回答结束前，从哪里提前发出音频？')}</text>
      {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('historical PR/local-patch evidence · not a current-production guarantee', '历史 PR/local-patch 证据 · 不保证当前生产表现')}</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'PR/local patch · count/spread unreported · not rerun' : 'run count and spread: not reported · measurements were not rerun', phone ? '历史数据 · 次数／离散未报 · 未重跑' : '未报告次数和离散程度 · 本章没有重跑测量')}</text>
      {/if}

      {#if cur.scene === 'controls'}
      <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t('A stage is one named worker in the request route.', 'stage 是请求路线里的一个命名工作者。')}</text>
      <g data-control-request>
        <rect x={phone ? 18 : 30} y={phone ? 54 : 76} width={phone ? 264 : 660} height={phone ? 56 : 58} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 42} y={phone ? 76 : 100} class="small strong">REQUEST R · modalities=["text","audio"]</text>
        <text x={phone ? 28 : 42} y={phone ? 96 : 121} class="code">{t(phone ? 'launch picks the graph before R' : 'launch chooses the deployed graph before R arrives', phone ? '启动先于 R 选图' : '启动配置先在 R 到达前决定部署图')}</text>
      </g>
      <g data-control-wire>
        <rect x={phone ? 18 : 30} y={phone ? 118 : 148} width={phone ? 264 : 660} height={phone ? 44 : 52} rx="8" fill={controlSse ? 'var(--accent-soft)' : 'var(--bg)'} stroke={controlSse ? 'var(--accent)' : 'var(--line)'} />
        <text x={W / 2} y={phone ? 137 : 171} text-anchor="middle" class="result">{controlSse ? 'stream=true → SSE · same launched graph' : 'stream=false → JSON'}</text>
        <text x={W / 2} y={phone ? 155 : 190} text-anchor="middle" class="code">{t('request output remains text + audio', '请求输出仍是 text + audio')}</text>
      </g>

      <g data-control-default-graph opacity={phase >= 1 ? 1 : 0.2} style="transition: opacity 300ms">
        <rect x={phone ? 18 : 30} y={phone ? 178 : 220} width={phone ? 264 : 320} height={phone ? 110 : 160} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 42} y={phone ? 198 : 246} class="small strong">A · DEFAULT SPEECH · {MING_DEFAULT_STAGE_COUNT} stages</text>
        <text x={phone ? 28 : 42} y={phone ? 218 : 278} class="code">preprocessing → encoders</text>
        <text x={phone ? 28 : 42} y={phone ? 233 : 298} class="code">audio_encoder + image_encoder</text>
        <text x={phone ? 28 : 42} y={phone ? 248 : 318} class="code">→ mm_aggregate → thinker → decode</text>
        <text x={phone ? 28 : 42} y={phone ? 263 : 338} class="code">talker = terminal audio stage</text>
        <text x={phone ? 28 : 42} y={phone ? 282 : 364} class="result" opacity={controlOutcomes ? 1 : 0.25}>{controlOutcomes ? `${MING_DEFAULT_AGGREGATE_WAV_COUNT} aggregate WAV over SSE` : t('audio outcome: waiting', '音频结果：等待')}</text>
      </g>
      <g data-control-streaming-graph opacity={phase >= 1 ? 1 : 0.2} style="transition: opacity 300ms">
        <rect x={phone ? 18 : 370} y={phone ? 298 : 220} width={phone ? 264 : 320} height={phone ? 110 : 160} rx="8" fill={controlOutcomes ? 'var(--accent-soft)' : 'var(--bg)'} stroke={controlOutcomes ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 28 : 382} y={phone ? 318 : 246} class="small strong">B · STREAMING_SPEECH · {MING_STREAMING_STAGE_COUNT} stages</text>
        <text x={phone ? 28 : 382} y={phone ? 338 : 278} class="code">preprocessing → encoders</text>
        <text x={phone ? 28 : 382} y={phone ? 353 : 298} class="code">audio_encoder + image_encoder</text>
        <text x={phone ? 28 : 382} y={phone ? 368 : 318} class="code">→ mm_aggregate → thinker → decode</text>
        <text x={phone ? 28 : 382} y={phone ? 383 : 338} class="code">segmenter → talker_stream</text>
        <text x={phone ? 28 : 382} y={phone ? 402 : 364} class="result" opacity={controlOutcomes ? 1 : 0.25}>{controlOutcomes ? t('incremental audio chunks over SSE', 'SSE 增量音频 chunk') : t('audio outcome: waiting', '音频结果：等待')}</text>
      </g>
      <text x={W / 2} y={phone ? 438 : 424} text-anchor="middle" class="result" opacity={controlOutcomes ? 1 : 0}>{t('SSE does not turn graph A into graph B.', 'SSE 不会把图 A 变成图 B。')}</text>
      <text x={W / 2} y={phone ? 452 : 458} text-anchor="middle" class="result" opacity={controlQuestion ? 1 : 0}>{t('How does one thinker token reach decode and segmenter?', '一个 thinker token 怎样同时到达 decode 和 segmenter？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'modalities = outputs · stream = JSON/SSE' : 'modalities chooses outputs · stream chooses JSON or SSE · launch chooses topology', phone ? 'modalities = 输出 · stream = JSON/SSE' : 'modalities 选输出 · stream 选 JSON 或 SSE · 启动配置选拓扑')}</text>
      {/if}

      {#if cur.scene === 'tokens'}
      <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t(phone ? 'PUBLIC TOKENIZER · token ID = thinker integer' : 'PUBLIC FAKE TOKENIZER · a token ID is the integer produced by thinker', phone ? '公开 tokenizer · token ID = thinker 整数' : '公开 fake tokenizer · token ID 是 thinker 产生的整数')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 86} class="small strong">{t('ONE REQUEST R · each row arrives in order', '同一请求 R · 每行按序到达')}</text>
      <g data-token-table>
        <text x={phone ? 30 : 50} y={phone ? 76 : 110} class="code strong">ID</text>
        <text x={phone ? 65 : 170} y={phone ? 76 : 110} class="code strong">decode: raw ID</text>
        <text x={phone ? 145 : 400} y={phone ? 76 : 110} class="code strong">segmenter: UTF-8 delta</text>
        {#each MING_TOKEN_IDS as id, i}
          <g data-token-row={i} opacity={tokenForkCount > i ? 1 : 0.16} style="transition: opacity 300ms">
            <rect x={phone ? 18 : 30} y={phone ? 88 + i * 54 : 124 + i * 60} width={phone ? 264 : 660} height={phone ? 46 : 48} rx="7" fill={tokenForkCount > i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={tokenForkCount > i ? 'var(--accent)' : 'var(--line)'} />
            <text x={phone ? 30 : 50} y={phone ? 117 + i * 54 : 154 + i * 60} class="result">{id}</text>
            <text x={phone ? 65 : 170} y={phone ? 117 + i * 54 : 154 + i * 60} class="code">tensor([{id}])</text>
            <text x={phone ? 145 : 400} y={phone ? 117 + i * 54 : 154 + i * 60} class="code">'{MING_TOKEN_DELTAS[i]}'</text>
            <text x={phone ? 270 : 668} y={phone ? 117 + i * 54 : 154 + i * 60} text-anchor="end" class="code">{MING_TOKEN_UTF8_BYTES[i]} B</text>
          </g>
        {/each}
      </g>
      <text x={phone ? 18 : 30} y={phone ? 374 : 390} class="result">decode IDs: [{tokenDecodeIds}]</text>
      <text x={phone ? 18 : 30} y={phone ? 406 : 424} class="result">segmenter emitted_text: "{tokenFullText}"</text>
      <text x={W / 2} y={phone ? 450 : 458} text-anchor="middle" class="result" opacity={tokenQuestion ? 1 : 0}>{t('When will segmenter release this text for speech?', 'segmenter 什么时候会把这些文本交给语音生成？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'UTF-8 delta = newly decoded text only' : 'public FakeTokenizer fixture · a UTF-8 delta contains only newly decoded text', phone ? 'UTF-8 增量 = 只含新解码文本' : '公开 FakeTokenizer fixture · UTF-8 增量只含新解码文本')}</text>
      {/if}

      {#if cur.scene === 'segments'}
      <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t(phone ? 'PUBLIC FIXTURE · buffer = un-emitted text' : 'NEW PUBLIC SEGMENTER FIXTURE · buffer = un-emitted text', phone ? '公开 fixture · buffer = 未发文本' : '新公开 segmenter fixture · buffer = 尚未发出的文本')}</text>
      <g data-segment-config>
        <rect x={phone ? 18 : 30} y={phone ? 54 : 76} width={phone ? 264 : 660} height="58" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 42} y={phone ? 77 : 99} class="code">PUBLIC FIXTURE · min={MING_SEGMENT_FIXTURE.min} · max={MING_SEGMENT_FIXTURE.max}</text>
        <text x={phone ? 28 : 42} y={phone ? 98 : 121} class="code">first_min={MING_SEGMENT_FIXTURE.firstMin} · first_wait={MING_SEGMENT_FIXTURE.firstWaitMs} ms</text>
      </g>
      <g data-segment-buffer-card>
        <rect x={phone ? 18 : 30} y={phone ? 126 : 150} width={phone ? 264 : 320} height={phone ? 112 : 200} rx="8" fill={segmentPayload ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={segmentPayload ? 'var(--gen)' : 'var(--accent)'} />
        <text x={phone ? 28 : 42} y={phone ? 147 : 176} class="small strong">BUFFER · {t('un-emitted text', '未发文本')}</text>
        <text x={phone ? 28 : 42} y={phone ? 174 : 216} class="result">'{segmentBuffer}'</text>
        <text x={phone ? 28 : 42} y={phone ? 194 : 246} class="code">{phase <= 1 ? `${MING_SEGMENT_FIRST_WORDS} words + final . → segment 0` : phase <= 3 ? `${MING_SEGMENT_TAIL_WORDS} words, no ending punctuation → wait` : t('both conditions true → final flush', '两个条件同时成立 → 最终放出')}</text>
        <text x={phone ? 28 : 42} y={phone ? 213 : 292} class="code">stream_done ({t('no more text', '文本已完')}) = {segmentStreamDone}</text>
        <text x={phone ? 28 : 42} y={phone ? 229 : 317} class="code">payload_arrived ({t('final record', '最终记录')}) = {segmentPayload}</text>
      </g>
      <g data-segment-emitted-card>
        <rect x={phone ? 18 : 370} y={phone ? 250 : 150} width={phone ? 264 : 320} height={phone ? 170 : 200} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 382} y={phone ? 271 : 176} class="small strong">{t('EMITTED SEGMENTS · numbered text packages', '已发分段 · 编号文本包')}</text>
        <g data-segment-zero opacity={phase >= 1 ? 1 : 0.16}>
          <rect x={phone ? 28 : 382} y={phone ? 284 : 194} width={phone ? 244 : 296} height="42" rx="6" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? 36 : 390} y={phone ? 302 : 214} class="code">id=0 · '{MING_SEGMENT_FIRST_TEXT}'</text>
          <text x={phone ? 36 : 390} y={phone ? 318 : 230} class="code">is_final_segment=false</text>
        </g>
        <g data-segment-one opacity={phase >= 4 ? 1 : 0.16}>
          <rect x={phone ? 28 : 382} y={phone ? 334 : 246} width={phone ? 244 : 296} height="42" rx="6" fill={phase >= 4 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--gen)' : 'var(--line)'} />
          <text x={phone ? 36 : 390} y={phone ? 352 : 266} class="code">id=1 · '{MING_SEGMENT_TAIL_TEXT}'</text>
          <text x={phone ? 36 : 390} y={phone ? 368 : 282} class="code">is_final_segment=true</text>
        </g>
        <text x={phone ? 28 : 382} y={phone ? 400 : 326} class="result">segment_count = {segmentCount}</text>
      </g>
      <text x={W / 2} y={phone ? 444 : 458} text-anchor="middle" class="result" opacity={segmentQuestion ? 1 : 0}>{t('What does talker_stream emit for each segment?', 'talker_stream 会为每个分段发出什么？')}</text>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? `production: ${MING_SEGMENT_PRODUCTION.min}/${MING_SEGMENT_PRODUCTION.max}/${MING_SEGMENT_PRODUCTION.firstMin}/${MING_SEGMENT_PRODUCTION.firstWaitMs} ms · not fixture` : `production defaults: ${MING_SEGMENT_PRODUCTION.min} / ${MING_SEGMENT_PRODUCTION.max} / ${MING_SEGMENT_PRODUCTION.firstMin} / ${MING_SEGMENT_PRODUCTION.firstWaitMs} ms · not this fixture`, phone ? `生产：${MING_SEGMENT_PRODUCTION.min}/${MING_SEGMENT_PRODUCTION.max}/${MING_SEGMENT_PRODUCTION.firstMin}/${MING_SEGMENT_PRODUCTION.firstWaitMs} ms · 非 fixture` : `生产默认值：${MING_SEGMENT_PRODUCTION.min} / ${MING_SEGMENT_PRODUCTION.max} / ${MING_SEGMENT_PRODUCTION.firstMin} / ${MING_SEGMENT_PRODUCTION.firstWaitMs} ms · 不是本 fixture`)}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'whitespace words · timeout: first segment only' : 'fixture tokens = whitespace-delimited words · first timeout does not apply to the tail', phone ? '空白分词 · 超时只用于首段' : 'fixture token = 空白分隔单词 · 首段超时不再作用于尾部')}</text>
      {/if}

      {#if cur.scene === 'talker'}
      <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t(phone ? 'PUBLIC FAKE TALKER · IDs 0,1' : 'NEW PUBLIC FAKE TALKER · same segment IDs 0 and 1', phone ? '公开 FakeTalker · ID 0、1' : '新公开 FakeTalker · 沿用分段 ID 0 和 1')}</text>
      <g data-talker-fixture>
        <rect x={phone ? 18 : 30} y={phone ? 54 : 76} width={phone ? 264 : 660} height="58" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 42} y={phone ? 77 : 99} class="code">{phone ? `${MING_FAKE_CHUNKS_PER_SEGMENT}/segment · ${MING_FAKE_SAMPLES_PER_CHUNK} samples · ${MING_SAMPLE_RATE.toLocaleString('en-US')} Hz` : `${MING_FAKE_CHUNKS_PER_SEGMENT} chunks/segment · ${MING_FAKE_SAMPLES_PER_CHUNK} samples/chunk · ${MING_SAMPLE_RATE.toLocaleString('en-US')} Hz`}</text>
        <text x={phone ? 28 : 42} y={phone ? 98 : 121} class="code">float32 = {MING_FAKE_BYTES_PER_SAMPLE} B/sample · raw {MING_FAKE_SAMPLES_PER_CHUNK}×{MING_FAKE_BYTES_PER_SAMPLE}={MING_FAKE_BYTES_PER_CHUNK.toLocaleString('en-US')} B</text>
      </g>
      {#each MING_FAKE_SEGMENT_IDS as segmentId, i}
        <text x={phone ? 18 : 30} y={phone ? 136 + Math.floor(i / 2) * 140 : 146 + Math.floor(i / 2) * 120} class="small strong" opacity={i % 2 === 0 ? 1 : 0}>{t(`SEGMENT ${Math.floor(i / 2)}`, `分段 ${Math.floor(i / 2)}`)}</text>
        <g data-talker-chunk={i} opacity={talkerChunkCount > i ? 1 : 0.14} style="transition: opacity 300ms">
          <rect x={phone ? 18 + (i % 2) * 136 : 150 + (i % 2) * 270} y={phone ? 150 + Math.floor(i / 2) * 140 : 160 + Math.floor(i / 2) * 120} width={phone ? 128 : 240} height={phone ? 112 : 90} rx="8" fill={talkerChunkCount > i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={talkerChunkCount > i ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? 26 + (i % 2) * 136 : 162 + (i % 2) * 270} y={phone ? 173 + Math.floor(i / 2) * 140 : 185 + Math.floor(i / 2) * 120} class="code">chunk {i} · segment_id={segmentId}</text>
          <text x={phone ? 26 + (i % 2) * 136 : 162 + (i % 2) * 270} y={phone ? 198 + Math.floor(i / 2) * 140 : 210 + Math.floor(i / 2) * 120} class="code">{MING_FAKE_SAMPLES_PER_CHUNK} float32 samples</text>
          <text x={phone ? 26 + (i % 2) * 136 : 162 + (i % 2) * 270} y={phone ? 220 + Math.floor(i / 2) * 140 : 232 + Math.floor(i / 2) * 120} class="result">{MING_FAKE_BYTES_PER_CHUNK.toLocaleString('en-US')} B</text>
          <text x={phone ? 26 + (i % 2) * 136 : 162 + (i % 2) * 270} y={phone ? 244 + Math.floor(i / 2) * 140 : 160 + Math.floor(i / 2) * 120} class="code" opacity={phone ? 1 : 0}>{t('non-empty waveform', '非空波形')}</text>
        </g>
      {/each}
      <g data-talker-result opacity={talkerResult ? 1 : 0.12} style="transition: opacity 300ms">
        <rect x={phone ? 18 : 150} y={phone ? 414 : 392} width={phone ? 264 : 540} height="38" rx="7" fill={talkerResult ? 'var(--gen-soft)' : 'var(--bg)'} stroke={talkerResult ? 'var(--gen)' : 'var(--line)'} />
        <text x={W / 2 + (phone ? 0 : 120)} y={phone ? 438 : 417} text-anchor="middle" class="result">audio_chunk_count={talkerChunkCount} · segment_count={MING_SEGMENT_COUNT}{phone ? '' : ` · ${t('counts only', '只有计数')}`}</text>
      </g>
      <text x={W / 2} y={phone ? 474 : 458} text-anchor="middle" class="result" opacity={talkerQuestion ? 1 : 0}>{t('Which internal fields survive into public SSE?', '哪些内部字段会进入公开 SSE 事件？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'fake 512 samples ≠ production chunk size' : 'FakeTalker: 512 samples are test data, not a production chunk size or cadence', phone ? 'fake 512 采样 ≠ 生产 chunk 大小' : 'FakeTalker：512 采样是测试数据，不是生产 chunk 大小或节奏')}</text>
      {/if}

      {#if cur.scene === 'response'}
      <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t(phone ? 'CHAT SSE · WAV = header + PCM16' : 'PUBLIC CHAT SSE · WAV = 44-byte header + PCM16 samples', phone ? 'chat SSE · WAV = 头 + PCM16' : '公开 chat SSE · WAV = 44 字节头 + PCM16 采样')}</text>
      <g data-response-internal>
        <rect x={phone ? 18 : 30} y={phone ? 54 : 76} width={phone ? 264 : 660} height="58" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 42} y={phone ? 77 : 99} class="code">{phone ? '4 chunks · segment_id + talker_first_audio_ms' : '4 internal chunks · segment_id + talker_first_audio_ms'}</text>
        <text x={phone ? 28 : 42} y={phone ? 98 : 121} class="code">{phone ? `${MING_SAMPLE_RATE.toLocaleString('en-US')} Hz · float32` : `sample_rate=${MING_SAMPLE_RATE.toLocaleString('en-US')} · waveform=float32`}</text>
      </g>
      {#each MING_FAKE_SEGMENT_IDS as segmentId, i}
        <g data-response-wav={i} opacity={responseWavCount > i ? 1 : 0.13} style="transition: opacity 300ms">
          <rect x={phone ? 18 + (i % 2) * 136 : 30 + i * 170} y={phone ? 126 + Math.floor(i / 2) * 82 : 160} width={phone ? 128 : 150} height={phone ? 70 : 116} rx="8" fill={responseWavCount > i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={responseWavCount > i ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? 26 + (i % 2) * 136 : 40 + i * 170} y={phone ? 145 + Math.floor(i / 2) * 82 : 181} class="code">delta.audio.data</text>
          <text x={phone ? 26 + (i % 2) * 136 : 40 + i * 170} y={phone ? 164 + Math.floor(i / 2) * 82 : 202} class="code">base64(WAV {i})</text>
          <text x={phone ? 26 + (i % 2) * 136 : 40 + i * 170} y={phone ? 182 + Math.floor(i / 2) * 82 : 223} class="code">{MING_SAMPLE_RATE.toLocaleString('en-US')} Hz · id {segmentId}</text>
          <text x={phone ? 26 + (i % 2) * 136 : 40 + i * 170} y={phone ? 126 + Math.floor(i / 2) * 82 : 244} class="code" opacity={phone ? 0 : 1}>{MING_WAV_HEADER_BYTES}-byte header + PCM16</text>
          <text x={phone ? 26 + (i % 2) * 136 : 40 + i * 170} y={phone ? 126 + Math.floor(i / 2) * 82 : 265} class="result" opacity={phone ? 0 : 1}>{MING_FAKE_SAMPLES_PER_CHUNK}×{MING_PCM_BYTES_PER_SAMPLE}+{MING_WAV_HEADER_BYTES}={MING_FAKE_WAV_BYTES_PER_CHUNK.toLocaleString('en-US')} B</text>
          <text x={phone ? 26 + (i % 2) * 136 : 40 + i * 170} y={phone ? 190 + Math.floor(i / 2) * 82 : 160} class="code" opacity={phone ? 1 : 0}>{MING_FAKE_SAMPLES_PER_CHUNK}×{MING_PCM_BYTES_PER_SAMPLE}+{MING_WAV_HEADER_BYTES}={MING_FAKE_WAV_BYTES_PER_CHUNK.toLocaleString('en-US')} B</text>
        </g>
      {/each}
      <g data-response-public-fields opacity={responseMetadataRemoved ? 1 : 0.15}>
        <text x={phone ? 18 : 30} y={phone ? 303 : 302} class="result">audio.id="audio-R" + audio.data</text>
        <text x={phone ? 18 : 30} y={phone ? 321 : 322} class="code">{t(phone ? 'segment_id + timing: omitted' : 'segment_id and timing: omitted at the SSE boundary', phone ? 'segment_id＋计时：省略' : 'segment_id 和计时信息：在 SSE 边界省略')}</text>
      </g>
      <g data-response-caller>
        <rect x={phone ? 18 : 30} y={phone ? 336 : 344} width={phone ? 264 : 660} height={phone ? 82 : 76} rx="8" fill={responsePcmJoined ? 'var(--gen-soft)' : 'var(--bg)'} stroke={responsePcmJoined ? 'var(--gen)' : 'var(--line)'} />
        <text x={W / 2} y={phone ? 358 : 369} text-anchor="middle" class="code" opacity={responseDecoded ? 1 : 0.18}>{t(phone ? 'decode base64 → WAV → PCM16 samples' : 'decode base64 → read each WAV → take its PCM16 samples', phone ? '解码 base64 → WAV → PCM16 采样' : '解码 base64 → 读取每个 WAV → 取出 PCM16 采样')}</text>
        <text x={W / 2} y={phone ? 383 : 395} text-anchor="middle" class="result" opacity={responsePcmJoined ? 1 : 0.18}>PCM0 + PCM1 + PCM2 + PCM3</text>
        <text x={W / 2} y={phone ? 405 : 414} text-anchor="middle" class="code" opacity={responsePcmJoined ? 1 : 0.18}>{t(phone ? 'not whole-WAV concat · headers interrupt' : 'not whole-WAV concatenation · extra headers would interrupt sound', phone ? '不是整段 WAV 拼接 · 头部会打断声音' : '不是整段 WAV 拼接 · 额外的头会打断声音')}</text>
      </g>
      <text x={W / 2} y={phone ? 452 : 458} text-anchor="middle" class="result" opacity={responseQuestion ? 1 : 0}>{t('When does streaming lose its first-audio advantage?', '流式什么时候会失去首音优势？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'current source: 44,100 Hz · old 24 kHz note stale' : 'current source writes 44,100 Hz · the cookbook 24 kHz-header warning is stale at this pin', phone ? '当前源码：44,100 Hz · 旧 24 kHz 说明已过时' : '当前源码写入 44,100 Hz · cookbook 的 24 kHz 头警告在此版本已过时')}</text>
      {/if}

      {#if cur.scene === 'closing'}
      <text x={phone ? 18 : 30} y={phone ? 36 : 58} class="small strong">{t(phone ? 'HISTORICAL PAIR · c=4 = four at a time' : 'HISTORICAL PAIRED MEASUREMENT · c=4 = four requests at a time', phone ? '历史配对 · c=4 = 一次四个请求' : '历史配对测量 · c=4 = 同时处理四个请求')}</text>
      <text x={phone ? 18 : 30} y={phone ? 52 : 80} class="result">{t(phone ? 'c=1 RECALL · 0.273 s earlier' : 'STEP 1 RECALL · c=1: first chunk 0.273 s earlier', phone ? 'c=1 回顾 · 首块早 0.273 秒' : '第 1 步回顾 · c=1 首块早 0.273 秒')}</text>
      <text x={phone ? 18 : 30} y={phone ? 66 : 99} class="code">{t(phone ? 'H100 · DB30 · PR/local patch · not R' : 'same DB30 / H100-class PR/local-patch setup · not fixture R', phone ? 'H100 · DB30 · 历史数据 · 不是 R' : '相同 DB30／H100 级 PR/local-patch 设置 · 不是 fixture R')}</text>

      <text x={phone ? 18 : 30} y={phone ? 82 : 124} class="small strong">{t(phone ? `TIME · first chunk / full · 0–${MING_C4_BENCHMARK_TIME_SCALE_S} s` : `TIME · first SSE chunk vs complete response · same 0–${MING_C4_BENCHMARK_TIME_SCALE_S} s scale`, phone ? `时间 · 首块／完整响应 · 0–${MING_C4_BENCHMARK_TIME_SCALE_S} 秒` : `时间 · 首个 SSE chunk 对比完整响应 · 同一 0–${MING_C4_BENCHMARK_TIME_SCALE_S} 秒刻度`)}</text>
      <text x={phone ? 18 : 30} y={phone ? 96 : 146} class="code">{t('streaming first chunk', '流式首块')}</text>
      <rect data-closing-stream-time-track x={phone ? 18 : 150} y={phone ? 101 : 153} width={phone ? 196 : 430} height={phone ? 10 : 18} rx="4" fill="var(--bg)" stroke="var(--line)" />
      <rect data-closing-stream-time-bar x={phone ? 18 : 150} y={phone ? 101 : 153} width={closingStreamTimeWidth} height={phone ? 10 : 18} rx="4" fill="var(--accent)" style="transition: width 700ms" />
      <text x={phone ? 282 : 666} y={phone ? 110 : 167} text-anchor="end" class="result">{phase >= 1 ? `${MING_C4_STREAM_FIRST_S.toFixed(3)} s` : '…'}</text>
      <text x={phone ? 18 : 30} y={phone ? 124 : 194} class="code">{t('non-streaming full response', '非流式完整响应')}</text>
      <rect data-closing-nonstream-time-track x={phone ? 18 : 150} y={phone ? 129 : 201} width={phone ? 196 : 430} height={phone ? 10 : 18} rx="4" fill="var(--bg)" stroke="var(--line)" />
      <rect data-closing-nonstream-time-bar x={phone ? 18 : 150} y={phone ? 129 : 201} width={closingNonstreamTimeWidth} height={phone ? 10 : 18} rx="4" fill="var(--gen)" style="transition: width 700ms" />
      <text x={phone ? 282 : 666} y={phone ? 138 : 215} text-anchor="end" class="result">{phase >= 2 ? `${MING_C4_NONSTREAM_FULL_S.toFixed(3)} s` : '…'}</text>
      <g data-closing-delta opacity={closingDeltaVisible ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 18 : 150} y={phone ? 146 : 228} width={phone ? 264 : 500} height={phone ? 22 : 38} rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={W / 2 + (phone ? 0 : 60)} y={phone ? 161 : 253} text-anchor="middle" class="result">{MING_C4_STREAM_FIRST_S.toFixed(3)} − {MING_C4_NONSTREAM_FULL_S.toFixed(3)} = {MING_C4_FIRST_DELAY_S.toFixed(3)} s {t('later', '更晚')}</text>
      </g>

      <text x={phone ? 18 : 30} y={phone ? 184 : 282} class="small strong">{t(phone ? `THROUGHPUT · req/s · 0–${MING_C4_BENCHMARK_QPS_SCALE} scale` : `THROUGHPUT · completed requests/s · same 0–${MING_C4_BENCHMARK_QPS_SCALE} scale`, phone ? `吞吐 · 请求/秒 · 0–${MING_C4_BENCHMARK_QPS_SCALE} 刻度` : `吞吐 · 每秒完成请求 · 同一 0–${MING_C4_BENCHMARK_QPS_SCALE} 刻度`)}</text>
      <text x={phone ? 18 : 30} y={phone ? 198 : 306} class="code">streaming</text>
      <rect data-closing-stream-qps-track x={phone ? 18 : 150} y={phone ? 203 : 313} width={phone ? 196 : 430} height={phone ? 10 : 15} rx="4" fill="var(--bg)" stroke="var(--line)" />
      <rect data-closing-stream-qps-bar x={phone ? 18 : 150} y={phone ? 203 : 313} width={closingStreamQpsWidth} height={phone ? 10 : 15} rx="4" fill="var(--accent)" style="transition: width 700ms" />
      <text x={phone ? 282 : 666} y={phone ? 212 : 326} text-anchor="end" class="result">{phase >= 3 ? MING_C4_STREAM_QPS.toFixed(3) : '…'}</text>
      <text x={phone ? 18 : 30} y={phone ? 226 : 347} class="code">non-streaming</text>
      <rect data-closing-nonstream-qps-track x={phone ? 18 : 150} y={phone ? 231 : 354} width={phone ? 196 : 430} height={phone ? 10 : 15} rx="4" fill="var(--bg)" stroke="var(--line)" />
      <rect data-closing-nonstream-qps-bar x={phone ? 18 : 150} y={phone ? 231 : 354} width={closingNonstreamQpsWidth} height={phone ? 10 : 15} rx="4" fill="var(--gen)" style="transition: width 700ms" />
      <text x={phone ? 282 : 666} y={phone ? 240 : 367} text-anchor="end" class="result">{phase >= 3 ? MING_C4_NONSTREAM_QPS.toFixed(3) : '…'}</text>
      <text x={W / 2} y={phone ? 252 : 394} text-anchor="middle" class="result" opacity={closingThroughputVisible ? 1 : 0}>{phone ? `1−${MING_C4_STREAM_QPS.toFixed(3)}÷${MING_C4_NONSTREAM_QPS.toFixed(3)} = ${MING_C4_THROUGHPUT_COST_PERCENT.toFixed(2)}% ${t('lower', '更低')}` : `(${MING_C4_NONSTREAM_QPS.toFixed(3)} − ${MING_C4_STREAM_QPS.toFixed(3)}) ÷ ${MING_C4_NONSTREAM_QPS.toFixed(3)} = ${MING_C4_THROUGHPUT_COST_PERCENT.toFixed(2)}% ${t('lower', '更低')}`}</text>
      <text x={W / 2} y={phone ? 270 : 438} text-anchor="middle" class="result" opacity={closingSummaryVisible ? 1 : 0}>{t(phone ? 'LOW CONCURRENCY · caller joins PCM' : 'LOW-CONCURRENCY FIRST-AUDIO PATH · caller joins decoded PCM', phone ? '低并发首音路径 · 调用方拼接 PCM' : '低并发首音路径 · 调用方拼接解码后的 PCM')}</text>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'different endpoints · neither = speaker onset' : 'first chunk and full response are different milestones · neither is speaker onset', phone ? '终点不同 · 都不是扬声器开播' : '首块与完整响应是不同终点 · 都不是扬声器开播时间')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'PR/local patch · count/spread unreported · not rerun' : 'historical PR/local-patch row · run count and spread not reported · not rerun', phone ? '历史数据 · 次数／离散未报 · 未重跑' : '历史 PR/local-patch 数据 · 未报告次数和离散程度 · 本章未重跑')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 13px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .footnote { font-size: 12px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .result { font-size: 11px; }
    .code { font-size: 10px; }
    .footnote { font-size: 11px; }
    :global(.viz > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 3); }
  }
</style>
