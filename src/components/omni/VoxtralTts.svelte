<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXTRAL_CODEBOOKS,
    VOXTRAL_TRANSPORT_FRAMES,
    VOXTRAL_PENDING_TRANSPORT_FRAMES,
    VOXTRAL_PENDING_TRANSPORT_CODES,
    VOXTRAL_TRANSPORT_CODES,
    VOXTRAL_FRAME_MS,
    VOXTRAL_TRANSPORT_AUDIO_MS,
    VOXTRAL_VOICE_IDS,
    VOXTRAL_AUDIO_TOKEN_ID,
    VOXTRAL_VOICE_PLACEHOLDERS,
    VOXTRAL_DEFAULT_VOICE,
    VOXTRAL_OTHER_VOICE,
    VOXTRAL_VOICE_CACHE_PREFIX,
    VOXTRAL_SEMANTIC_CODEBOOKS,
    VOXTRAL_ACOUSTIC_CODEBOOKS,
    VOXTRAL_FLOW_TIMESTEPS,
    VOXTRAL_EULER_UPDATES,
    VOXTRAL_ACOUSTIC_LEVELS,
    VOXTRAL_SPECIAL_TOKEN_OFFSET,
    VOXTRAL_SEMANTIC_SCORE_IDS,
    VOXTRAL_SEMANTIC_SCORES,
    VOXTRAL_SEMANTIC_EXAMPLE_CODE,
    VOXTRAL_SAMPLED_EXAMPLE,
    VOXTRAL_ACOUSTIC_EXAMPLE_CODES,
    VOXTRAL_ACTIVE_SEMANTIC_CODES,
    VOXTRAL_SKIPPED_REQUESTS,
    VOXTRAL_FEEDBACK_EMBEDDINGS,
    VOXTRAL_FEEDBACK_SUM,
    VOXTRAL_TRANSPORT_MAIN_VALUES,
    VOXTRAL_TRANSPORT_TAIL_VALUES,
    VOXTRAL_TRANSPORT_TAIL_CODES,
    VOXTRAL_INITIAL_CHUNK_FRAMES,
    VOXTRAL_CHUNK_FRAMES,
    VOXTRAL_LEFT_CONTEXT_FRAMES,
    VOXTRAL_MAX_NEW_FRAMES,
    VOXTRAL_MAX_WINDOW_FRAMES,
    VOXTRAL_BACKLOG_FRAMES,
    VOXTRAL_TEST_INITIAL_FRAMES,
    VOXTRAL_TEST_CHUNK_FRAMES,
    VOXTRAL_TEST_CONTEXT_FRAMES,
    VOXTRAL_BACKLOG_WINDOWS,
    VOXTRAL_BACKLOG_NEW_FRAMES,
    VOXTRAL_FAKE_FRAME_VALUES,
    VOXTRAL_FAKE_CODEBOOKS,
    VOXTRAL_FAKE_SAMPLES_PER_FRAME,
    VOXTRAL_FAKE_ARRIVALS,
    VOXTRAL_FAKE_CHUNK_FRAMES,
    VOXTRAL_FAKE_CHUNK_SAMPLES,
    VOXTRAL_FAKE_TOTAL_SAMPLES,
    VOXTRAL_FAKE_FIRST_SAMPLE,
    VOXTRAL_FAKE_FADE_SAMPLES,
    VOXTRAL_PCM_BYTES_PER_SAMPLE,
    VOXTRAL_CHANNELS,
    VOXTRAL_BIT_DEPTH,
    VOXTRAL_WAV_HEADER_BYTES,
    VOXTRAL_BYTE_EXAMPLE_SAMPLES,
    VOXTRAL_BYTE_EXAMPLE_PCM_BYTES,
    VOXTRAL_BYTE_EXAMPLE_WAV_BYTES,
  } from '../../omni/numbers';

  type Scene = 'opening' | 'voice' | 'codes' | 'feedback' | 'transport' | 'windows' | 'equality' | 'response';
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
    caption: `The vocoder need not wait for every frame. Five frames carry ${VOXTRAL_TRANSPORT_CODES} codes and represent ${VOXTRAL_TRANSPORT_AUDIO_MS} ms.`,
    captionZh: `vocoder 不用等完全部帧。五帧携带 ${VOXTRAL_TRANSPORT_CODES} 码，代表 ${VOXTRAL_TRANSPORT_AUDIO_MS} ms 声音。`,
    title: `FIVE FRAMES CARRY ${VOXTRAL_TRANSPORT_CODES} CODES`,
    titleZh: `五帧携带 ${VOXTRAL_TRANSPORT_CODES} 个码`,
    phoneTitle: `5 × ${VOXTRAL_CODEBOOKS} = ${VOXTRAL_TRANSPORT_CODES} CODES`,
    phoneTitleZh: `5 × ${VOXTRAL_CODEBOOKS} = ${VOXTRAL_TRANSPORT_CODES} 码`,
    phases: ['route', 'pending', 'transport', 'time', 'question'],
  }, {
    scene: 'voice',
    caption: 'Three placeholders receive voice rows. The voice also changes the cache key.',
    captionZh: '三个占位符接收 voice 向量。voice 也改变缓存键。',
    title: 'THE VOICE CHANGES VECTORS AND THE CACHE KEY',
    titleZh: 'voice 改变向量和缓存键',
    phoneTitle: 'VOICE + CACHE',
    phoneTitleZh: 'voice＋缓存键',
    phases: ['ids', 'voice-rows', 'cache', 'question'],
  }, {
    scene: 'codes',
    caption: `One step writes ${VOXTRAL_CODEBOOKS} codes. Seven updates shape ${VOXTRAL_ACOUSTIC_CODEBOOKS} of them.`,
    captionZh: `一步写出 ${VOXTRAL_CODEBOOKS} 个码。七次更新塑造其中 ${VOXTRAL_ACOUSTIC_CODEBOOKS} 个。`,
    title: `ONE HIDDEN STATE BECOMES ${VOXTRAL_CODEBOOKS} CODES`,
    titleZh: `一个隐藏状态变成 ${VOXTRAL_CODEBOOKS} 个码`,
    phoneTitle: `1 + ${VOXTRAL_ACOUSTIC_CODEBOOKS} = ${VOXTRAL_CODEBOOKS} CODES`,
    phoneTitleZh: `1 + ${VOXTRAL_ACOUSTIC_CODEBOOKS} = ${VOXTRAL_CODEBOOKS} 码`,
    phases: ['hidden', 'semantic', 'noise', 'flow', 'quantize', 'frame', 'question'],
  }, {
    scene: 'feedback',
    caption: `Active rows combine ${VOXTRAL_CODEBOOKS} code embeddings for the next step. A semantic EOS removes the row.`,
    captionZh: `活跃行合并 ${VOXTRAL_CODEBOOKS} 个码向量，交给下一步。semantic EOS 让该行退出。`,
    title: 'ACTIVE ROWS FEED FORWARD · EOS ROWS DROP OUT',
    titleZh: '活跃行继续前进 · EOS 行退出',
    phoneTitle: `${VOXTRAL_CODEBOOKS} FEED · EOS OUT`,
    phoneTitleZh: `${VOXTRAL_CODEBOOKS} 码前进 · EOS 退出`,
    phases: ['first', 'feedback', 'second', 'skip', 'third', 'question'],
  }, {
    scene: 'transport',
    caption: 'Four frames wait. The fifth sends five, and finish sends two.',
    captionZh: '四帧等待。第五帧凑五帧发出，结束时再发两帧。',
    title: 'FIVE FRAMES SEND · FINISH SENDS THE TAIL',
    titleZh: '五帧发出 · 结束时发尾部',
    phoneTitle: '5 SEND · 2 TAIL',
    phoneTitleZh: '5 帧发出 · 2 帧尾部',
    phases: ['four', 'five', 'tail-pending', 'tail', 'empty', 'question'],
  }, {
    scene: 'windows',
    caption: 'The vocoder decodes bounded windows. It waits for new frames and rereads old context.',
    captionZh: 'vocoder 按有界窗口解码。它等待新帧，并重读旧上下文。',
    title: 'VOCODER READINESS AND BOUNDED WINDOWS',
    titleZh: 'vocoder 就绪规则与有界窗口',
    phoneTitle: '5 / 25 / 25 FRAMES',
    phoneTitleZh: '5 / 25 / 25 帧',
    phases: ['rules', 'initial', 'steady', 'backlog', 'first-windows', 'last-windows', 'question'],
  }, {
    scene: 'equality',
    caption: `Streamed chunks contain the same samples as full decode: ${VOXTRAL_FAKE_CHUNK_SAMPLES.join(', ')}.`,
    captionZh: `流式 chunk 与整段 decode 含相同采样，分别是 ${VOXTRAL_FAKE_CHUNK_SAMPLES.join('、')} 个。`,
    title: 'REREAD CONTEXT · EMIT EACH SAMPLE ONCE',
    titleZh: '重读上下文 · 每个采样只发一次',
    phoneTitle: '12 + 15 + 3 = FULL',
    phoneTitleZh: '12 + 15 + 3 = 整段',
    phases: ['fixture', 'hold', 'first', 'second', 'eos', 'final', 'question'],
  }, {
    scene: 'response',
    caption: `One second is ${VOXTRAL_BYTE_EXAMPLE_PCM_BYTES.toLocaleString('en-US')} PCM bytes. This WAV writer adds a ${VOXTRAL_WAV_HEADER_BYTES}-byte header.`,
    captionZh: `一秒有 ${VOXTRAL_BYTE_EXAMPLE_PCM_BYTES.toLocaleString('en-US')} 字节 PCM。这个实现的 WAV 再加 ${VOXTRAL_WAV_HEADER_BYTES} 字节头。`,
    title: 'PCM16 BYTES OR A WAV CONTAINER',
    titleZh: 'PCM16 字节或 WAV 容器',
    phoneTitle: `${VOXTRAL_BYTE_EXAMPLE_PCM_BYTES.toLocaleString('en-US')} B · +${VOXTRAL_WAV_HEADER_BYTES} B`,
    phoneTitleZh: `${VOXTRAL_BYTE_EXAMPLE_PCM_BYTES.toLocaleString('en-US')} B · +${VOXTRAL_WAV_HEADER_BYTES} B`,
    phases: ['samples', 'pcm', 'wav', 'headers', 'recap'],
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
  const H = $derived(phone ? (cur.scene === 'opening' ? 310 : cur.scene === 'voice' ? 300 : 330) : 500);
  const frameCount = $derived(phase === 0 ? 0 : phase === 1 ? VOXTRAL_PENDING_TRANSPORT_FRAMES : VOXTRAL_TRANSPORT_FRAMES);
  const codeCount = $derived(frameCount * VOXTRAL_CODEBOOKS);
  const voiceRowCount = $derived(cur.scene === 'voice' && phase >= 1 ? VOXTRAL_VOICE_PLACEHOLDERS : 0);
  const voiceCacheDifferent = $derived(cur.scene === 'voice' && phase >= 2);
  const semanticCode = $derived(cur.scene === 'codes' && phase >= 1 ? VOXTRAL_SEMANTIC_EXAMPLE_CODE : 'pending');
  const eulerCount = $derived(cur.scene === 'codes' && phase >= 3 ? VOXTRAL_EULER_UPDATES : 0);
  const acousticExampleVisible = $derived(cur.scene === 'codes' && phase >= 4);
  const generatedFrameCount = $derived(cur.scene === 'codes' && phase >= 5 ? VOXTRAL_CODEBOOKS : 0);
  const activeCodeCount = $derived(cur.scene !== 'feedback' ? 0 : phase >= 4 ? 3 : phase >= 2 ? 2 : 1);
  const skippedRequestCount = $derived(cur.scene === 'feedback' && phase >= 3 ? VOXTRAL_SKIPPED_REQUESTS : 0);
  const feedbackVisible = $derived(cur.scene === 'feedback' && phase >= 1);
  const activeCodes = $derived(VOXTRAL_ACTIVE_SEMANTIC_CODES.slice(0, activeCodeCount));
  const transportPending = $derived(cur.scene !== 'transport' ? 0 : phase === 0 ? 4 : phase === 2 ? 2 : 0);
  const transportMessages = $derived(cur.scene !== 'transport' ? 0 : phase === 0 ? 0 : phase <= 2 ? 1 : 2);
  const backlogWindowCount = $derived(cur.scene !== 'windows' ? 0 : phase >= 5 ? 4 : phase >= 4 ? 2 : 0);
  const fakeChunkCount = $derived(cur.scene !== 'equality' ? 0 : phase >= 5 ? 3 : phase >= 3 ? 2 : phase >= 2 ? 1 : 0);
  const fakeEmittedSamples = $derived(VOXTRAL_FAKE_CHUNK_SAMPLES.slice(0, fakeChunkCount).reduce((sum, count) => sum + count, 0));
  const pcmBytesVisible = $derived(cur.scene === 'response' && phase >= 1);
  const wavBytesVisible = $derived(cur.scene === 'response' && phase >= 2);
  const responseHeadersVisible = $derived(cur.scene === 'response' && phase >= 3);
  const route = ['text + voice', '37-code frames', '5-frame batch', 'vocoder', 'PCM16'];
  const fakeDecodedValues = VOXTRAL_FAKE_FRAME_VALUES.map((value, i) => 10 * value + (i === 0 ? value : VOXTRAL_FAKE_FRAME_VALUES[i - 1]));
  const fakeChunkValues = VOXTRAL_FAKE_CHUNK_FRAMES.map((count, i) => {
    const start = VOXTRAL_FAKE_CHUNK_FRAMES.slice(0, i).reduce((sum, n) => sum + n, 0);
    return fakeDecodedValues.slice(start, start + count);
  });
  const fakeBoundary = VOXTRAL_FAKE_CHUNK_FRAMES[0];
  const backlogWindowRecords = VOXTRAL_BACKLOG_NEW_FRAMES.map((count, i) => {
    const start = VOXTRAL_BACKLOG_NEW_FRAMES.slice(0, i).reduce((sum, n) => sum + n, 0);
    return {
      size: VOXTRAL_BACKLOG_WINDOWS[i], count,
      lead: i === 0 ? 'warmup f0,f0' : `old f${start - 2},f${start - 1}`,
      fresh: `new f${start}…f${start + count - 1}`,
    };
  });
  const backlogNewTotal = VOXTRAL_BACKLOG_NEW_FRAMES.reduce((sum, n) => sum + n, 0);
  const backlogEmitted = $derived(VOXTRAL_BACKLOG_NEW_FRAMES.slice(0, backlogWindowCount).reduce((sum, n) => sum + n, 0));
  const quantizedAcoustic = VOXTRAL_ACOUSTIC_EXAMPLE_CODES[0] - VOXTRAL_SPECIAL_TOKEN_OFFSET;
  const normalizedAcoustic = (VOXTRAL_SAMPLED_EXAMPLE[0] + 1) / 2;
  const feedbackToy = VOXTRAL_FEEDBACK_EMBEDDINGS.map(({ code, values }) => `e(${code})=[${values.join(',')}]`).join(' + ');
  const fakeChunkFormula = VOXTRAL_FAKE_CHUNK_SAMPLES.join(' + ');
  const sampleCount = VOXTRAL_BYTE_EXAMPLE_SAMPLES.toLocaleString('en-US');
  const pcmByteCount = VOXTRAL_BYTE_EXAMPLE_PCM_BYTES.toLocaleString('en-US');
  const wavByteCount = VOXTRAL_BYTE_EXAMPLE_WAV_BYTES.toLocaleString('en-US');
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}
      data-scene={cur.scene} data-transport-frames={frameCount} data-transport-codes={codeCount}
      data-voice-rows={voiceRowCount} data-voice-cache-different={voiceCacheDifferent}
      data-semantic-code={semanticCode} data-euler-updates={eulerCount} data-generated-codes={generatedFrameCount}
      data-active-codes={activeCodeCount} data-skipped-requests={skippedRequestCount} data-feedback-visible={feedbackVisible}
      data-transport-pending={transportPending} data-transport-messages={transportMessages}
      data-backlog-windows={backlogWindowCount} data-backlog-emitted={backlogEmitted} data-fake-chunks={fakeChunkCount} data-fake-emitted-samples={fakeEmittedSamples}
      data-pcm-bytes={pcmBytesVisible ? VOXTRAL_BYTE_EXAMPLE_PCM_BYTES : 0} data-wav-bytes={wavBytesVisible ? VOXTRAL_BYTE_EXAMPLE_WAV_BYTES : 0} data-response-headers={responseHeadersVisible}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      <text x={phone ? 18 : 30} y={phone ? 18 : 32} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>

      {#if cur.scene === 'opening' && phone}
      <text x="18" y="40" class="small">{t('REQUEST R · stream chunks · raw PCM bytes', '请求 R · 流式 chunk · raw PCM 字节')}</text>
      <text x="18" y="60" class="small">{t('37 codes/frame · vocoder = sound · PCM16 = 16 bit', '帧 = 37 码 · vocoder 发声 · PCM16 = 16 位采样')}</text>
      <g data-opening-route>
        {#each ['text', '37 codes', '5 frames', 'vocoder', 'PCM16'] as name, i}
          <rect x={18 + i * 54} y="72" width="48" height="34" rx="7" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          {#if i === 0}
            <text x="42" y="86" text-anchor="middle" class="code">text</text>
            <text x="42" y="100" text-anchor="middle" class="code">+ voice</text>
          {:else}
            <text x={42 + i * 54} y="94" text-anchor="middle" class="code">{name}</text>
          {/if}
        {/each}
      </g>
      <text x="18" y="124" class="small strong">{t('TRANSPORT · generation → vocoder', '传输 · generation → vocoder')}</text>
      <g data-opening-frames>
        {#each Array.from({ length: VOXTRAL_TRANSPORT_FRAMES }, (_, i) => i) as i}
          <g data-frame={i} opacity={frameCount > i ? 1 : 0.16} style="transition: opacity 300ms">
            <rect x={18 + i * 54} y="132" width="48" height="40" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={42 + i * 54} y="151" text-anchor="middle" class="result">{VOXTRAL_CODEBOOKS}</text>
            <text x={42 + i * 54} y="168" text-anchor="middle" class="code">frame {i}</text>
          </g>
        {/each}
      </g>
      <g data-opening-code-count opacity={phase >= 1 ? 1 : 0.18} style="transition: opacity 300ms">
        <rect x="18" y="182" width="264" height="48" rx="8" fill={frameCount === 5 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={frameCount === 5 ? 'var(--gen)' : 'var(--accent)'} />
        <text x="150" y="201" text-anchor="middle" class="result">{phase === 0 ? t('transport: waiting for frames', '传输：等待帧') : phase === 1 ? `${VOXTRAL_PENDING_TRANSPORT_FRAMES} × ${VOXTRAL_CODEBOOKS} = ${VOXTRAL_PENDING_TRANSPORT_CODES} ${t('codes · waiting', '码 · 等待')}` : `${VOXTRAL_TRANSPORT_FRAMES} × ${VOXTRAL_CODEBOOKS} = ${VOXTRAL_TRANSPORT_CODES} codes → vocoder`}</text>
        {#if phase >= 2}<text x="150" y="221" text-anchor="middle" class="code">{t(`${VOXTRAL_PENDING_TRANSPORT_FRAMES}×${VOXTRAL_CODEBOOKS}=${VOXTRAL_PENDING_TRANSPORT_CODES} codes · ${VOXTRAL_PENDING_TRANSPORT_FRAMES} frames < ${VOXTRAL_TRANSPORT_FRAMES} · waited`, `${VOXTRAL_PENDING_TRANSPORT_FRAMES}×${VOXTRAL_CODEBOOKS}=${VOXTRAL_PENDING_TRANSPORT_CODES} 码 · ${VOXTRAL_PENDING_TRANSPORT_FRAMES} 帧 < ${VOXTRAL_TRANSPORT_FRAMES} · 此前等待`)}</text>{/if}
      </g>
      <g data-opening-time opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">
        <rect x="18" y="238" width="264" height="44" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="150" y="256" text-anchor="middle" class="result">{VOXTRAL_TRANSPORT_FRAMES} × {VOXTRAL_FRAME_MS} ms = {VOXTRAL_TRANSPORT_AUDIO_MS} ms · {t('not latency', '不是延迟')}</text>
        <text x="150" y="275" text-anchor="middle" class="code" opacity={phase >= 4 ? 1 : 0}>{t('Next: how does voice change the input?', '下一问：voice 怎样改变输入？')}</text>
      </g>
      {/if}

      {#if cur.scene === 'opening' && !phone}
      <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t(phone ? 'REQUEST R · stream chunks · raw PCM bytes' : 'NEW REQUEST R · stream=true = chunks arrive as made · response_format=pcm = raw sound bytes', phone ? '请求 R · 流式 chunk · raw PCM 字节' : '新构造请求 R · stream=true = 边生成边发 chunk · response_format=pcm = raw 声音字节')}</text>
      <text x={phone ? 18 : 30} y={phone ? 60 : 80} class="small">{t(phone ? '37 codes/frame · PCM16 = 16-bit samples' : 'frame = one row of 37 codes · vocoder turns codes into sound · PCM16 = signed 16-bit samples', phone ? '帧 = 一行 37 个码 · PCM16 = 16 位采样' : '帧 = 一行 37 个码 · vocoder 把码变成声音 · PCM16 = 有符号 16 位采样')}</text>

      <g data-opening-route>
        {#each route as name, i}
          <rect x={phone ? 18 + i * 54 : 30 + i * 132} y={phone ? 76 : 100} width={phone ? 48 : 116} height={phone ? 42 : 58} rx="7"
            fill={phase >= Math.min(i + 1, 1) ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= Math.min(i + 1, 1) ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? 42 + i * 54 : 88 + i * 132} y={phone ? 101 : 135} text-anchor="middle" class="code">{name}</text>
        {/each}
      </g>

      <text x={phone ? 18 : 30} y={phone ? 138 : 184} class="small strong">{t('TRANSPORT BATCH · generation → vocoder', '传输批 · generation → vocoder')}</text>
      <g data-opening-frames>
        {#each Array.from({ length: VOXTRAL_TRANSPORT_FRAMES }, (_, i) => i) as i}
          <g data-frame={i} opacity={frameCount > i ? 1 : 0.16} style="transition: opacity 300ms">
            <rect x={phone ? 18 + i * 54 : 30 + i * 132} y={phone ? 154 : 210} width={phone ? 48 : 116} height={phone ? 54 : 70} rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={phone ? 42 + i * 54 : 88 + i * 132} y={phone ? 180 : 240} text-anchor="middle" class="result">{VOXTRAL_CODEBOOKS}</text>
            <text x={phone ? 42 + i * 54 : 88 + i * 132} y={phone ? 198 : 264} text-anchor="middle" class="code">frame {i}</text>
          </g>
        {/each}
      </g>

      <g data-opening-code-count opacity={phase >= 1 ? 1 : 0.18} style="transition: opacity 300ms">
        <rect x={phone ? 18 : 30} y={phone ? 224 : 304} width={phone ? 264 : 660} height={phone ? 56 : 66} rx="8" fill={frameCount === VOXTRAL_TRANSPORT_FRAMES ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={frameCount === VOXTRAL_TRANSPORT_FRAMES ? 'var(--gen)' : 'var(--accent)'} />
        <text x={W / 2} y={phone ? 247 : 331} text-anchor="middle" class="result">{phase === 0 ? t('transport: waiting for frames', '传输：等待帧') : phase === 1 ? `${VOXTRAL_PENDING_TRANSPORT_FRAMES} × ${VOXTRAL_CODEBOOKS} = ${VOXTRAL_PENDING_TRANSPORT_CODES} ${t('codes · waiting', '码 · 等待')}` : `${VOXTRAL_TRANSPORT_FRAMES} × ${VOXTRAL_CODEBOOKS} = ${VOXTRAL_TRANSPORT_CODES} codes → vocoder`}</text>
        {#if phase >= 2}<text x={W / 2} y={phone ? 269 : 357} text-anchor="middle" class="code">{t(`earlier: ${VOXTRAL_PENDING_TRANSPORT_FRAMES} × ${VOXTRAL_CODEBOOKS} = ${VOXTRAL_PENDING_TRANSPORT_CODES} · below 5, so it waited`, `此前 ${VOXTRAL_PENDING_TRANSPORT_FRAMES} × ${VOXTRAL_CODEBOOKS} = ${VOXTRAL_PENDING_TRANSPORT_CODES} · 不足 5，所以等待`)}</text>{/if}
      </g>

      <g data-opening-time opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 18 : 30} y={phone ? 288 : 386} width={phone ? 264 : 660} height={phone ? 44 : 56} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={W / 2} y={phone ? 316 : 421} text-anchor="middle" class="result">{VOXTRAL_TRANSPORT_FRAMES} × {VOXTRAL_FRAME_MS} ms = {VOXTRAL_TRANSPORT_AUDIO_MS} ms {t('of sound · not first-audio latency', '声音 · 不是首音延迟')}</text>
      </g>
      <text x={W / 2} y={phone ? 354 : 466} text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>{t('How does the request choose its voice before making these codes?', '请求生成这些码之前，怎样选择 voice？')}</text>
      {/if}

      {#if cur.scene === 'voice' && phone}
        <text x="18" y="40" class="small">{t('voice = named style · cache = saved prefill work', 'voice = 指定声音 · cache = 已存 prefill 工作')}</text>
        <g data-voice-ids>
          <rect x="18" y="54" width="264" height="58" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="28" y="72" class="small strong">{t('NEW VOICE FIXTURE · 2 requests, same IDs', '新 voice fixture · 两请求同 ID')}</text>
          <text x="28" y="91" class="code">[{VOXTRAL_VOICE_IDS.join(',')}]</text>
          <text x="28" y="108" class="code">3 positions = ID {VOXTRAL_AUDIO_TOKEN_ID}</text>
        </g>
        <g data-voice-comparison>
          {#each [VOXTRAL_DEFAULT_VOICE, VOXTRAL_OTHER_VOICE] as voice, i}
            <rect x={18 + i * 136} y="124" width="128" height="100" rx="8" fill={voiceCacheDifferent ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={voiceCacheDifferent ? 'var(--gen)' : 'var(--accent)'} />
            <text x={26 + i * 136} y="142" class="small strong">{voice}</text>
            <text x={26 + i * 136} y="162" class="code">{phase >= 1 ? `${i === 0 ? 'C' : 'N'}0 · ${i === 0 ? 'C' : 'N'}1 · ${i === 0 ? 'C' : 'N'}2` : 'rows: waiting'}</text>
            <text x={26 + i * 136} y="184" class="code">{phase >= 2 ? `same IDs + ${i === 0 ? 'C' : 'N'}` : 'cache: waiting'}</text>
            <text x={26 + i * 136} y="204" class="code">{phase >= 2 ? `${VOXTRAL_VOICE_CACHE_PREFIX}${i === 0 ? 'A' : 'B'}` : ''}</text>
          {/each}
        </g>
        <text x="150" y="242" text-anchor="middle" class="result" opacity={phase >= 2 ? 1 : 0}>{t('same IDs ≠ same input · different extra_key', '相同 ID 不等于相同输入 · extra_key 不同')}</text>
        <text x="150" y="270" text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0}>{t('Next: how does one vector make 37 codes?', '下一问：一个向量怎样变成 37 码？')}</text>
      {/if}

      {#if cur.scene === 'voice' && !phone}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t(phone ? 'voice = named style · cache = saved prefill' : 'voice = a named speaker style · cache key = the name used to find saved prefill work', phone ? 'voice = 指定声音风格 · cache 找到已存 prefill' : 'voice = 指定的声音风格 · 缓存键 = 用来找到已保存 prefill 工作的名字')}</text>
        <g data-voice-ids>
          <rect x={phone ? 18 : 30} y={phone ? 62 : 84} width={phone ? 264 : 660} height={phone ? 62 : 72} rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 30 : 50} y={phone ? 84 : 108} class="small strong">{t(phone ? 'NEW VOICE FIXTURE · 2 requests' : 'NEW VOICE FIXTURE · two requests share these public IDs', phone ? '新 voice fixture · 两请求同 ID' : '新的 voice fixture · 两个请求共用这些公开 ID')}</text>
          <text x={phone ? 30 : 50} y={phone ? 108 : 136} class="code">[{VOXTRAL_VOICE_IDS.join(',')}]</text>
          <text x={phone ? 30 : 50} y={phone ? 120 : 150} class="code">{VOXTRAL_VOICE_PLACEHOLDERS} positions have ID {VOXTRAL_AUDIO_TOKEN_ID}</text>
        </g>
        <g data-voice-comparison>
          {#each [VOXTRAL_DEFAULT_VOICE, VOXTRAL_OTHER_VOICE] as voice, i}
            <rect x={phone ? 18 : 30 + i * 340} y={phone ? 142 + i * 104 : 182} width={phone ? 264 : 320} height={phone ? 92 : 174} rx="8" fill={voiceCacheDifferent ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={voiceCacheDifferent ? 'var(--gen)' : 'var(--accent)'} />
            <text x={phone ? 30 : 48 + i * 340} y={phone ? 162 + i * 104 : 206} class="small strong">{voice}</text>
            <text x={phone ? 30 : 48 + i * 340} y={phone ? 184 + i * 104 : 232} class="code">{phase >= 1 ? `24 → ${i === 0 ? 'C0' : 'N0'} · 24 → ${i === 0 ? 'C1' : 'N1'} · 24 → ${i === 0 ? 'C2' : 'N2'}` : t('voice rows: waiting', 'voice 向量：等待')}</text>
            {#if !phone}<text x={48 + i * 340} y="258" class="code">{phase >= 1 ? `${VOXTRAL_VOICE_PLACEHOLDERS} voice rows replace 3 placeholders` : '0 voice rows'}</text>{/if}
            <text x={phone ? 30 : 48 + i * 340} y={phone ? 210 + i * 104 : 292} class="code">{phase >= 2 ? `same IDs + ${i === 0 ? 'C' : 'N'} → ${VOXTRAL_VOICE_CACHE_PREFIX}${i === 0 ? 'A' : 'B'}` : 'cache key: waiting'}</text>
            {#if !phone}<text x={48 + i * 340} y="326" class="result">{phase >= 2 ? 'different extra_key' : ''}</text>{/if}
          {/each}
        </g>
        <text x={W / 2} y={phone ? 372 : 410} text-anchor="middle" class="result" opacity={phase >= 2 ? 1 : 0}>{t('same IDs ≠ same input when the voice changes', 'voice 改变时，相同 ID 不等于相同输入')}</text>
        <text x={W / 2} y={phone ? 396 : 466} text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0}>{t('How does one hidden state become 37 codes?', '一个隐藏状态怎样变成 37 个码？')}</text>
      {/if}

      {#if cur.scene === 'codes' && phone}
        <text x="18" y="40" class="small">{t('semantic = stop · acoustic = sound detail', 'semantic = 停止码 · acoustic = 声音细节码')}</text>
        <g data-hidden-state>
          <rect x="18" y="50" width="264" height="36" rx="8" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x="28" y="66" class="result">backbone → hidden state h</text>
          <text x="28" y="81" class="code">{t('one vector → both branches', '同一向量 → 两条分支')}</text>
        </g>
        <g data-semantic-branch>
          <rect x="18" y="94" width="128" height="148" rx="8" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="26" y="112" class="small strong">1 SEMANTIC</text>
          <text x="26" y="130" class="code">argmax = max score</text>
          <text x="26" y="148" class="code">2:0.1 · 3:0.9</text>
          <text x="26" y="166" class="code">4:0.2</text>
          <text x="26" y="184" class="result">{phase >= 1 ? `→ code ${VOXTRAL_SEMANTIC_EXAMPLE_CODE}` : t('code: waiting', '码：等待')}</text>
          <text x="26" y="202" class="code">constructed scores</text>
          <text x="26" y="220" class="code">1 of 1 shown</text>
        </g>
        <g data-acoustic-branch>
          <rect x="154" y="94" width="128" height="148" rx="8" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="162" y="112" class="small strong">36 ACOUSTIC</text>
          <text x="162" y="130" class="code">{VOXTRAL_FLOW_TIMESTEPS} {t('points', '时间点')} − 1</text>
          <text x="162" y="148" class="code">= {VOXTRAL_EULER_UPDATES} {t('updates', '次更新')}</text>
          <text x="162" y="166" class="code">{phase === 2 ? `x₀=${VOXTRAL_SAMPLED_EXAMPLE[1]} · noise` : phase >= 3 ? `x₀=${VOXTRAL_SAMPLED_EXAMPLE[1]} → x₇=${VOXTRAL_SAMPLED_EXAMPLE[0]}` : t('noise: waiting', '噪声：等待')}</text>
          <text x="162" y="184" class="code">{acousticExampleVisible ? `round(${normalizedAcoustic}×${VOXTRAL_ACOUSTIC_LEVELS - 1})=${quantizedAcoustic}` : t('quantize: waiting', '量化：等待')}</text>
          <text x="162" y="202" class="result">{acousticExampleVisible ? `${quantizedAcoustic} + ${VOXTRAL_SPECIAL_TOKEN_OFFSET} = ${VOXTRAL_ACOUSTIC_EXAMPLE_CODES[0]}` : ''}</text>
          <text x="162" y="220" class="code">IDs 0,1 reserved</text>
          <text x="162" y="238" class="code">constructed · 1/36</text>
        </g>
        <g data-generated-frame opacity={phase >= 5 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x="18" y="250" width="264" height="30" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="150" y="271" text-anchor="middle" class="result">{VOXTRAL_SEMANTIC_CODEBOOKS} + {VOXTRAL_ACOUSTIC_CODEBOOKS} = {generatedFrameCount || '…'} codes</text>
        </g>
        <text x="150" y="300" text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('Next: which code stops a row?', '下一问：哪个码停止一行？')}</text>
      {/if}

      {#if cur.scene === 'codes' && !phone}
        <text x="30" y="58" class="small">{t('semantic code = the code that can stop generation · acoustic codes = 36 values carrying sound detail', 'semantic code = 可以停止生成的码 · acoustic code = 携带声音细节的 36 个码')}</text>
        <g data-hidden-state>
          <rect x="30" y="82" width="660" height="56" rx="8" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x={W / 2} y="107" text-anchor="middle" class="result">backbone → hidden state h</text>
          <text x={W / 2} y="128" text-anchor="middle" class="code">{t('one vector feeds both branches below', '同一个向量交给下面两条分支')}</text>
        </g>
        <g data-semantic-branch>
          <rect x="30" y="152" width="320" height="150" rx="8" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="50" y="176" class="small strong">1 SEMANTIC · argmax = largest score</text>
          <text x="50" y="208" class="code">{VOXTRAL_SEMANTIC_SCORE_IDS.map((id, i) => `${id}:${VOXTRAL_SEMANTIC_SCORES[i]}`).join(' · ')}</text>
          <text x="50" y="240" class="result">{phase >= 1 ? `argmax → semantic code ${VOXTRAL_SEMANTIC_EXAMPLE_CODE}` : t('semantic code: waiting', 'semantic code：等待')}</text>
          <text x="50" y="278" class="code">constructed scores · 1 of 1 shown</text>
        </g>
        <g data-acoustic-branch>
          <rect x="370" y="152" width="320" height="150" rx="8" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="390" y="176" class="small strong">36 ACOUSTIC · {VOXTRAL_FLOW_TIMESTEPS} {t('time points', '时间点')} − 1 = {VOXTRAL_EULER_UPDATES} {t('updates', '次更新')}</text>
          <text x="390" y="208" class="code">{phase === 2 ? `x₀ = ${VOXTRAL_SAMPLED_EXAMPLE[1]} · noise` : phase >= 3 ? `x₀ = ${VOXTRAL_SAMPLED_EXAMPLE[1]} → ${eulerCount} updates → x₇ = ${VOXTRAL_SAMPLED_EXAMPLE[0]}` : t('noise: waiting', '噪声：等待')}</text>
          <text x="390" y="238" class="code">{acousticExampleVisible ? `round((${VOXTRAL_SAMPLED_EXAMPLE[0]} + 1) ÷ 2 × ${VOXTRAL_ACOUSTIC_LEVELS - 1}) = ${quantizedAcoustic}` : t('quantization: waiting', '量化：等待')}</text>
          <text x="390" y="268" class="result">{acousticExampleVisible ? `${quantizedAcoustic} + ${VOXTRAL_SPECIAL_TOKEN_OFFSET} = ${VOXTRAL_ACOUSTIC_EXAMPLE_CODES[0]} · IDs 0,1 reserved` : ''}</text>
          <text x="390" y="290" class="code">constructed value · 1 of 36 shown</text>
        </g>
        <g data-generated-frame opacity={phase >= 5 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x="30" y="322" width="660" height="94" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={W / 2} y="360" text-anchor="middle" class="result">{VOXTRAL_SEMANTIC_CODEBOOKS} semantic + {VOXTRAL_ACOUSTIC_CODEBOOKS} acoustic = {generatedFrameCount || '…'} codes</text>
          <text x={W / 2} y="390" text-anchor="middle" class="code">one frame → next-step feedback and the vocoder</text>
        </g>
        <text x={W / 2} y="458" text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('Which code stops a row in a new async fixture?', '新的 async fixture 中，哪个码停止一行？')}</text>
      {/if}

      {#if cur.scene === 'feedback' && phone}
        <text x="18" y="40" class="small">{t(`NEW ASYNC · A,B,C · ${VOXTRAL_CODEBOOKS} codes/row`, `新 async · A、B、C · 每行 ${VOXTRAL_CODEBOOKS} 码`)}</text>
        <g data-active-request>
          <rect x="18" y="52" width="264" height="104" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="30" y="72" class="small strong">A · ACTIVE · output + stream + feedback</text>
          <text x="30" y="92" class="result">semantic codes = [{activeCodes.join(',')}]</text>
          <text x="30" y="112" class="code">next_token_ids = {activeCodes[activeCodes.length - 1]}</text>
          <text x="30" y="132" class="code">{activeCodeCount} output rows · {activeCodeCount} stream rows</text>
          <text x="30" y="150" class="code">feedback = sum(embeddings) → next input</text>
        </g>
        <g data-skipped-requests>
          <rect x="18" y="164" width="264" height="74" rx="8" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--gen)'} style="transition: fill 300ms, stroke 300ms" />
          <text x="30" y="184" class="small strong">{phase >= 3 ? 'SKIPPED · B EOS/finished · C retracted' : 'B: first code pending · C: retracted'}</text>
          <text x="30" y="204" class="code">{phase >= 3 ? `${skippedRequestCount} dropped · 0 out · 0 stream · 0 feedback` : 'B: no accepted code yet'}</text>
          <text x="30" y="224" class="code">retracted = removed from active batch</text>
        </g>
        <g data-feedback-sum opacity={feedbackVisible ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x="18" y="246" width="264" height="44" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="264" text-anchor="middle" class="result">{feedbackToy} → [{VOXTRAL_FEEDBACK_SUM.join(',')}]</text>
          <text x="150" y="282" text-anchor="middle" class="code">2/{VOXTRAL_CODEBOOKS} embeddings → next input</text>
        </g>
        <text x="150" y="300" text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>{t('Next: when do rows 0–6 send?', '下一问：0–6 行何时发出？')}</text>
      {/if}

      {#if cur.scene === 'feedback' && !phone}
        <text x="30" y="58" class="small">{t(`NEW ASYNC FIXTURE · semantic codes 11,22,33 shown; every real row has ${VOXTRAL_CODEBOOKS} codes`, `新的 async fixture · 展示 semantic code 11、22、33；真实每行有 ${VOXTRAL_CODEBOOKS} 码`)}</text>
        <g data-active-request>
          <rect x="30" y="88" width="400" height="250" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="50" y="116" class="small strong">A · ACTIVE · output + stream + feedback</text>
          <text x="50" y="150" class="result">semantic codes = [{activeCodes.join(',')}]</text>
          <text x="50" y="182" class="code">next_token_ids = {activeCodes[activeCodes.length - 1]}</text>
          <text x="50" y="214" class="code">{activeCodeCount} output row(s) · {activeCodeCount} stream row(s)</text>
          <text x="50" y="246" class="code">feedback = combined embeddings → next input</text>
          <text x="50" y="292" class="result">{activeCodeCount} / 3 steps collected</text>
        </g>
        <g data-skipped-requests>
          <rect x="450" y="88" width="240" height="250" rx="8" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--gen)'} style="transition: fill 300ms, stroke 300ms" />
          <text x="470" y="116" class="small strong">{phase >= 3 ? 'SKIPPED · B + C' : 'B · WAITING FOR FIRST CODE'}</text>
          <text x="470" y="150" class="code">{phase >= 3 ? 'B: EOS/finished · C: retracted' : 'B pending · C retracted'}</text>
          <text x="470" y="184" class="code">{phase >= 3 ? '0 output · 0 stream · 0 feedback' : 'retracted = out of active batch'}</text>
          <text x="470" y="206" class="code">{phase >= 3 ? 'retracted = out of active batch' : ''}</text>
          <text x="470" y="226" class="result">{phase >= 3 ? `${skippedRequestCount} dropped` : 'B can stop on EOS'}</text>
        </g>
        <g data-feedback-sum opacity={feedbackVisible ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x="30" y="364" width="660" height="70" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y="400" text-anchor="middle" class="result">toy: {feedbackToy} → [{VOXTRAL_FEEDBACK_SUM.join(',')}]</text>
          <text x={W / 2} y="424" text-anchor="middle" class="code">2 of {VOXTRAL_CODEBOOKS} shown · toy sum → next input</text>
        </g>
        <text x={W / 2} y="466" text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>{t('When do rows 0–6 cross in a new transport fixture?', '新的传输 fixture 中，0–6 行何时发出？')}</text>
      {/if}

      {#if cur.scene === 'transport' && phone}
        <text x="18" y="40" class="small">{t('NEW TRANSPORT · rows 0–6 · flush = send waiting', '新传输 · 0–6 行 · flush = 发出等待行')}</text>
        <g data-transport-pending-card>
          <rect x="18" y="52" width="264" height="66" rx="8" fill={phase === 0 || phase === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 0 || phase === 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="30" y="72" class="small strong">PENDING · generation outbox</text>
          <text x="30" y="92" class="result">{phase === 0 ? 'rows [0,1,2,3]' : phase === 2 ? 'rows [5,6]' : 'rows []'}</text>
          <text x="30" y="112" class="code">{phase === 0 ? '4 waiting · 4<5 → no message' : phase === 1 ? '0 waiting · main sent' : phase === 2 ? '2 waiting · 2<5 → finish needed' : '0 waiting · both groups waited earlier'}</text>
        </g>
        <g data-transport-message-log>
          <rect x="18" y="126" width="264" height="102" rx="8" fill={phase >= 1 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--gen)' : 'var(--line)'} />
          <text x="30" y="146" class="small strong">MESSAGES → vocoder</text>
          <text x="30" y="166" class="code">{phase >= 1 ? `1 · [${VOXTRAL_TRANSPORT_MAIN_VALUES.join(',')}]` : 'no message yet'}</text>
          <text x="30" y="186" class="code">{phase >= 3 ? `2 · finish flush [${VOXTRAL_TRANSPORT_TAIL_VALUES.join(',')}]` : phase === 2 ? 'tail [5,6]: waiting for finish' : 'tail: waiting'}</text>
          <text x="30" y="206" class="code">{phase >= 4 ? 'flush again → no new message' : ''}</text>
          <text x="30" y="224" class="result">{transportMessages} messages</text>
        </g>
        <g data-transport-counts opacity={phase >= 1 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x="18" y="236" width="264" height="44" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="254" text-anchor="middle" class="result">main 5×37={VOXTRAL_TRANSPORT_CODES} · tail 2×37={VOXTRAL_TRANSPORT_TAIL_CODES} codes</text>
          <text x="150" y="274" text-anchor="middle" class="code">4&lt;5 waited · transport 5 ≠ decode 5/25</text>
        </g>
        <text x="150" y="300" text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>{t('Next: which windows decode 20 frames?', '下一问：哪些窗口解码 20 帧？')}</text>
      {/if}

      {#if cur.scene === 'transport' && !phone}
        <text x="30" y="58" class="small">{t('NEW TRANSPORT FIXTURE · rows 0–6 · flush = send every waiting row to the vocoder', '新的传输 fixture · 0–6 行 · flush = 把所有等待行发给 vocoder')}</text>
        <g data-transport-pending-card>
          <rect x="30" y="90" width="300" height="230" rx="8" fill={phase === 0 || phase === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 0 || phase === 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="50" y="118" class="small strong">PENDING · generation outbox</text>
          <text x="50" y="152" class="result">{phase === 0 ? 'rows [0,1,2,3]' : phase === 2 ? 'rows [5,6]' : 'rows []'}</text>
          <text x="50" y="184" class="code">{phase === 0 ? '4 < 5 → no message' : phase === 1 ? 'main sent · pending cleared' : phase === 2 ? '2 < 5 → waiting for finish' : '4 rows and [5,6] waited here earlier'}</text>
          <text x="50" y="232" class="result">{transportPending} waiting</text>
          <text x="50" y="272" class="code">second empty flush sends nothing</text>
        </g>
        <g data-transport-message-log>
          <rect x="370" y="90" width="320" height="230" rx="8" fill={phase >= 1 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--gen)' : 'var(--line)'} />
          <text x="390" y="118" class="small strong">MESSAGES → vocoder</text>
          <text x="390" y="152" class="code">{phase >= 1 ? `1 · [${VOXTRAL_TRANSPORT_MAIN_VALUES.join(',')}]` : 'no message yet'}</text>
          <text x="390" y="184" class="code">{phase >= 3 ? `2 · finish flush [${VOXTRAL_TRANSPORT_TAIL_VALUES.join(',')}]` : phase === 2 ? 'tail [5,6]: waiting for finish' : 'tail: waiting'}</text>
          <text x="390" y="216" class="code">{phase >= 4 ? 'flush again → no new message' : ''}</text>
          <text x="390" y="272" class="result">{transportMessages} messages</text>
        </g>
        <g data-transport-counts opacity={phase >= 1 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x="30" y="356" width="660" height="76" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y="384" text-anchor="middle" class="result">main {VOXTRAL_TRANSPORT_FRAMES} × {VOXTRAL_CODEBOOKS} = {VOXTRAL_TRANSPORT_CODES} codes · tail {VOXTRAL_TRANSPORT_TAIL_VALUES.length} × {VOXTRAL_CODEBOOKS} = {VOXTRAL_TRANSPORT_TAIL_CODES}</text>
          <text x={W / 2} y="414" text-anchor="middle" class="code">4 &lt; 5 waited · transport 5 ≠ vocoder decode 5 / 25</text>
        </g>
        <text x={W / 2} y="466" text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>{t('Which windows decode a new 20-frame backlog?', '新的 20 帧 backlog 由哪些窗口解码？')}</text>
      {/if}

      {#if cur.scene === 'windows' && phone}
        <text x="18" y="40" class="small">{t('ready = enough new frames · lead-in = warmup or old', '就绪 = 新帧足够 · 前导 = 热身或旧帧')}</text>
        <g data-vocoder-rules>
          {#each [
            { name: 'FIRST', nameZh: '首次', value: VOXTRAL_INITIAL_CHUNK_FRAMES, note: 'ready', noteZh: '就绪' },
            { name: 'LATER', nameZh: '后续', value: VOXTRAL_CHUNK_FRAMES, note: 'ready', noteZh: '就绪' },
            { name: 'OLD', nameZh: '旧帧', value: VOXTRAL_LEFT_CONTEXT_FRAMES, note: 'reread', noteZh: '重读' },
          ] as rule, i}
            <rect x={18 + i * 90} y="50" width="84" height="66" rx="8" fill={phase >= i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= i ? 'var(--accent)' : 'var(--line)'} />
            <text x={28 + i * 90} y="68" class="small strong">{t(rule.name, rule.nameZh)} {rule.value}</text>
            <text x={28 + i * 90} y="86" class="code">{rule.value} frames</text>
            <text x={28 + i * 90} y="104" class="code">{rule.value * VOXTRAL_FRAME_MS / 1000}s · {t(rule.note, rule.noteZh)}</text>
          {/each}
        </g>
        <text x="150" y="136" text-anchor="middle" class="result" opacity={phase >= 2 ? 1 : 0.12}>max = {VOXTRAL_LEFT_CONTEXT_FRAMES} old + {VOXTRAL_MAX_NEW_FRAMES} new = {VOXTRAL_MAX_WINDOW_FRAMES} frames</text>
        <text x="18" y="156" class="small strong">{phase >= 3 ? t(`NEW BACKLOG · f0…f${VOXTRAL_BACKLOG_FRAMES - 1} · test 2/3/2`, `新 backlog · f0…f${VOXTRAL_BACKLOG_FRAMES - 1} · 测试 2/3/2`) : t('backlog: waiting', 'backlog：等待')}</text>
        <g data-backlog-windows>
          {#each backlogWindowRecords as record, i}
            <g data-backlog-window={i}>
              <rect x={18 + (i % 2) * 138} y={160 + Math.floor(i / 2) * 54} width="126" height="50" rx="7" fill={backlogWindowCount > i ? 'var(--gen-soft)' : 'var(--bg)'} stroke={backlogWindowCount > i ? 'var(--gen)' : 'var(--line)'} />
              {#if backlogWindowCount > i}
                <text x={28 + (i % 2) * 138} y={174 + Math.floor(i / 2) * 54} class="result">{record.size} = {VOXTRAL_TEST_CONTEXT_FRAMES} + {record.count}</text>
                <text x={28 + (i % 2) * 138} y={190 + Math.floor(i / 2) * 54} class="code">{record.lead}</text>
                <text x={28 + (i % 2) * 138} y={206 + Math.floor(i / 2) * 54} class="code">{record.fresh}</text>
              {:else}
                <text x={28 + (i % 2) * 138} y={188 + Math.floor(i / 2) * 54} class="code">window {i} · waiting</text>
              {/if}
            </g>
          {/each}
        </g>
        <text x="150" y="282" text-anchor="middle" class="code" opacity={phase >= 3 ? 1 : 0}>{phase >= 5 ? `${VOXTRAL_BACKLOG_NEW_FRAMES.join(' + ')} = ${backlogNewTotal} · backlog drained` : `emitted = ${backlogEmitted} / ${VOXTRAL_BACKLOG_FRAMES}`}</text>
        <text x="150" y="302" text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('Next: reread without duplicate samples?', '下一问：重读怎样不重复采样？')}</text>
      {/if}

      {#if cur.scene === 'windows' && !phone}
        <text x="30" y="58" class="small">{t('ready = enough new frames to decode · lead-in = warmup or old frames read again for context', '就绪 = 有足够新帧可以解码 · 前导 = 为重读上下文而带入的热身或旧帧')}</text>
        <g data-vocoder-rules>
          {#each [
            { name: 'FIRST', nameZh: '首次', value: VOXTRAL_INITIAL_CHUNK_FRAMES, note: 'ready', noteZh: '就绪' },
            { name: 'LATER', nameZh: '后续', value: VOXTRAL_CHUNK_FRAMES, note: 'ready', noteZh: '就绪' },
            { name: 'OLD', nameZh: '旧帧', value: VOXTRAL_LEFT_CONTEXT_FRAMES, note: 'reread', noteZh: '重读' },
          ] as rule, i}
            <rect x={30 + i * 225} y="88" width="210" height="118" rx="8" fill={phase >= i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= i ? 'var(--accent)' : 'var(--line)'} />
            <text x={48 + i * 225} y="114" class="small strong">{t(rule.name, rule.nameZh)} {rule.value}</text>
            <text x={48 + i * 225} y="146" class="code">{rule.value} frames · {rule.value * VOXTRAL_FRAME_MS / 1000} s</text>
            <text x={48 + i * 225} y="176" class="code">{t(rule.note, rule.noteZh)}</text>
          {/each}
        </g>
        <g data-max-window opacity={phase >= 2 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x="30" y="232" width="660" height="64" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y="271" text-anchor="middle" class="result">production max window = {VOXTRAL_LEFT_CONTEXT_FRAMES} old + {VOXTRAL_MAX_NEW_FRAMES} new = {VOXTRAL_MAX_WINDOW_FRAMES} frames</text>
        </g>
        <text x="30" y="326" class="small strong">{phase >= 3 ? t(`NEW BACKLOG FIXTURE · f0…f${VOXTRAL_BACKLOG_FRAMES - 1} · initial=${VOXTRAL_TEST_INITIAL_FRAMES}, chunk=${VOXTRAL_TEST_CHUNK_FRAMES}, context=${VOXTRAL_TEST_CONTEXT_FRAMES}`, `新的 backlog fixture · f0…f${VOXTRAL_BACKLOG_FRAMES - 1} · initial=${VOXTRAL_TEST_INITIAL_FRAMES}, chunk=${VOXTRAL_TEST_CHUNK_FRAMES}, context=${VOXTRAL_TEST_CONTEXT_FRAMES}`) : t('backlog: waiting', 'backlog：等待')}</text>
        <g data-backlog-windows>
          {#each backlogWindowRecords as record, i}
            <g data-backlog-window={i}>
              <rect x={30 + i * 165} y="344" width="150" height="74" rx="7" fill={backlogWindowCount > i ? 'var(--gen-soft)' : 'var(--bg)'} stroke={backlogWindowCount > i ? 'var(--gen)' : 'var(--line)'} />
              {#if backlogWindowCount > i}
                <text x={48 + i * 165} y="362" class="result">{record.size} = {VOXTRAL_TEST_CONTEXT_FRAMES} + {record.count}</text>
                <text x={48 + i * 165} y="384" class="code">{record.lead}</text>
                <text x={48 + i * 165} y="406" class="code">{record.fresh}</text>
              {:else}
                <text x={48 + i * 165} y="384" class="code">window {i} · waiting</text>
              {/if}
            </g>
          {/each}
        </g>
        <text x={W / 2} y="442" text-anchor="middle" class="code" opacity={phase >= 3 ? 1 : 0}>{phase >= 5 ? `${VOXTRAL_BACKLOG_NEW_FRAMES.join(' + ')} = ${backlogNewTotal} · backlog drained` : `emitted = ${backlogEmitted} / ${VOXTRAL_BACKLOG_FRAMES}`}</text>
        <text x={W / 2} y="466" text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('How does a new fake codec reread without duplicates?', '新的 fake codec 怎样重读而不重复输出？')}</text>
      {/if}

      {#if cur.scene === 'equality' && phone}
        <text x="18" y="40" class="small">{t(`NEW FAKE · pre-fade = before ${VOXTRAL_FAKE_FADE_SAMPLES}-sample ramp`, `新 fake · pre-fade = 前 ${VOXTRAL_FAKE_FADE_SAMPLES} 个采样音量渐变之前`)}</text>
        <g data-fake-input>
          <rect x="18" y="50" width="264" height="106" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="66" class="code">v=[{VOXTRAL_FAKE_FRAME_VALUES.join(',')}]·{VOXTRAL_FAKE_CODEBOOKS} codebooks</text>
          <text x="30" y="82" class="small strong">causal = current + previous · 10×3+3={VOXTRAL_FAKE_FIRST_SAMPLE}</text>
          <text x="30" y="98" class="code">pre-fade full y = [{fakeDecodedValues.slice(0, 5).join(',')}]</text>
          <text x="30" y="114" class="code">[{fakeDecodedValues.slice(5).join(',')}] · each ×{VOXTRAL_FAKE_SAMPLES_PER_FRAME}</text>
          <text x="30" y="130" class="code">arrivals {VOXTRAL_FAKE_ARRIVALS.join('+')} → EOS · test 2/3/2</text>
          <text x="30" y="146" class="result">old {VOXTRAL_FAKE_FRAME_VALUES[fakeBoundary - 2]},{VOXTRAL_FAKE_FRAME_VALUES[fakeBoundary - 1]} → new {VOXTRAL_FAKE_FRAME_VALUES[fakeBoundary]}: 10×{VOXTRAL_FAKE_FRAME_VALUES[fakeBoundary]}+{VOXTRAL_FAKE_FRAME_VALUES[fakeBoundary - 1]}={fakeDecodedValues[fakeBoundary]}</text>
        </g>
        <g data-fake-output>
          <rect x="18" y="164" width="264" height="86" rx="8" fill={fakeChunkCount === 3 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={fakeChunkCount === 3 ? 'var(--gen)' : 'var(--accent)'} />
          <text x="30" y="180" class="small strong">STREAM · pre-fade y · slice lead-in</text>
          <text x="30" y="196" class="code">{fakeChunkCount >= 1 ? `1 · [${fakeChunkValues[0].join(',')}] ×${VOXTRAL_FAKE_SAMPLES_PER_FRAME} = ${VOXTRAL_FAKE_CHUNK_SAMPLES[0]}` : 'chunks: waiting'}</text>
          <text x="30" y="212" class="code">{fakeChunkCount >= 2 ? `2 · [${fakeChunkValues[1].join(',')}] ×${VOXTRAL_FAKE_SAMPLES_PER_FRAME} = ${VOXTRAL_FAKE_CHUNK_SAMPLES[1]}` : 'next chunk: waiting'}</text>
          <text x="30" y="228" class="code">{fakeChunkCount >= 3 ? `final · [${fakeChunkValues[2].join(',')}] ×${VOXTRAL_FAKE_SAMPLES_PER_FRAME} = ${VOXTRAL_FAKE_CHUNK_SAMPLES[2]} · EOS +0 frames` : phase >= 4 ? 'EOS → no frame · final flush waits' : ''}</text>
          <text x="30" y="246" class="result">initial 1&lt;2 waited · {fakeEmittedSamples}/{VOXTRAL_FAKE_TOTAL_SAMPLES} emitted</text>
        </g>
        <g data-fake-equality opacity={fakeChunkCount === 3 ? 1 : 0} style="transition: opacity 300ms">
          <rect x="18" y="258" width="264" height="42" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="150" y="276" text-anchor="middle" class="result">{fakeChunkFormula} = {VOXTRAL_FAKE_TOTAL_SAMPLES} = full ✓ · pre-fade y</text>
          <text x="150" y="294" text-anchor="middle" class="code" opacity={phase >= 6 ? 1 : 0}>{t('Next: what bytes does the caller receive?', '下一问：调用方收到哪些字节？')}</text>
        </g>
      {/if}

      {#if cur.scene === 'equality' && !phone}
        <text x="30" y="58" class="small">{t(`NEW FAKE-CODEC FIXTURE · ${VOXTRAL_FAKE_FRAME_VALUES.length} frames × ${VOXTRAL_FAKE_CODEBOOKS} codebooks · ${VOXTRAL_FAKE_SAMPLES_PER_FRAME} samples per frame`, `新的 fake-codec fixture · ${VOXTRAL_FAKE_FRAME_VALUES.length} 帧 × ${VOXTRAL_FAKE_CODEBOOKS} 码本 · 每帧 ${VOXTRAL_FAKE_SAMPLES_PER_FRAME} 个采样`)}</text>
        <g data-fake-input>
          <rect x="30" y="88" width="300" height="250" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="50" y="116" class="small strong">causal = current + previous · 10×3+3={VOXTRAL_FAKE_FIRST_SAMPLE}</text>
          <text x="50" y="148" class="code">v = [{VOXTRAL_FAKE_FRAME_VALUES.join(',')}]</text>
          <text x="50" y="180" class="code">pre-fade full y = [{fakeDecodedValues.slice(0, 5).join(',')}]</text>
          <text x="50" y="204" class="code">[{fakeDecodedValues.slice(5).join(',')}] · each ×{VOXTRAL_FAKE_SAMPLES_PER_FRAME} samples</text>
          <text x="50" y="236" class="code">arrivals {VOXTRAL_FAKE_ARRIVALS.join(' + ')} → EOS · test 2/3/2</text>
          <text x="50" y="278" class="result">old {VOXTRAL_FAKE_FRAME_VALUES[fakeBoundary - 2]},{VOXTRAL_FAKE_FRAME_VALUES[fakeBoundary - 1]} → new {VOXTRAL_FAKE_FRAME_VALUES[fakeBoundary]}: 10×{VOXTRAL_FAKE_FRAME_VALUES[fakeBoundary]}+{VOXTRAL_FAKE_FRAME_VALUES[fakeBoundary - 1]}={fakeDecodedValues[fakeBoundary]}</text>
          <text x="50" y="310" class="code">{t(`pre-fade = before ${VOXTRAL_FAKE_FADE_SAMPLES}-sample volume ramp`, `pre-fade = 前 ${VOXTRAL_FAKE_FADE_SAMPLES} 个采样音量渐变之前`)}</text>
        </g>
        <g data-fake-output>
          <rect x="370" y="88" width="320" height="250" rx="8" fill={fakeChunkCount === 3 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={fakeChunkCount === 3 ? 'var(--gen)' : 'var(--accent)'} />
          <text x="390" y="116" class="small strong">STREAM · pre-fade y · slice old samples</text>
          <text x="390" y="150" class="code">{fakeChunkCount >= 1 ? `1 · [${fakeChunkValues[0].join(',')}] ×${VOXTRAL_FAKE_SAMPLES_PER_FRAME} = ${VOXTRAL_FAKE_CHUNK_SAMPLES[0]}` : 'chunks: waiting'}</text>
          <text x="390" y="184" class="code">{fakeChunkCount >= 2 ? `2 · [${fakeChunkValues[1].join(',')}] ×${VOXTRAL_FAKE_SAMPLES_PER_FRAME} = ${VOXTRAL_FAKE_CHUNK_SAMPLES[1]}` : 'next chunk: waiting'}</text>
          <text x="390" y="218" class="code">{fakeChunkCount >= 3 ? `final · [${fakeChunkValues[2].join(',')}] ×${VOXTRAL_FAKE_SAMPLES_PER_FRAME} = ${VOXTRAL_FAKE_CHUNK_SAMPLES[2]}` : phase >= 4 ? 'EOS → no frame · final flush waits' : ''}</text>
          <text x="390" y="252" class="code">{phase >= 4 ? 'initial 1<2 waited · EOS added 0 frames' : phase >= 1 ? 'initial 1<2 waited' : ''}</text>
          <text x="390" y="292" class="result">{fakeEmittedSamples} / {VOXTRAL_FAKE_TOTAL_SAMPLES} samples emitted</text>
        </g>
        <g data-fake-equality opacity={fakeChunkCount === 3 ? 1 : 0} style="transition: opacity 300ms">
          <rect x="30" y="364" width="660" height="70" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={W / 2} y="392" text-anchor="middle" class="result">{t(`pre-fade stream y chunks = full y sequence · each ×${VOXTRAL_FAKE_SAMPLES_PER_FRAME}`, `流式 pre-fade y chunk = 整段 y 序列 · 每个值 ×${VOXTRAL_FAKE_SAMPLES_PER_FRAME}`)}</text>
          <text x={W / 2} y="418" text-anchor="middle" class="code">{fakeChunkFormula} = {VOXTRAL_FAKE_TOTAL_SAMPLES} = {VOXTRAL_FAKE_FRAME_VALUES.length} × {VOXTRAL_FAKE_SAMPLES_PER_FRAME} · concat = full ✓</text>
        </g>
        <text x={W / 2} y="466" text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('What bytes does the caller receive?', '调用方收到哪些字节？')}</text>
      {/if}

      {#if cur.scene === 'response' && phone}
        <text x="18" y="40" class="small">{t('NEW 1 s BYTE EXAMPLE · two alternative responses', '新 1 秒字节例 · 两种可选响应')}</text>
        <g data-pcm-response>
          <rect x="18" y="50" width="264" height="90" rx="8" fill={pcmBytesVisible ? 'var(--gen-soft)' : 'var(--bg)'} stroke={pcmBytesVisible ? 'var(--gen)' : 'var(--line)'} />
          <text x="30" y="66" class="small strong">A · STREAM raw PCM16</text>
          <text x="30" y="83" class="result">{sampleCount} samples × {VOXTRAL_PCM_BYTES_PER_SAMPLE} B = {pcmBytesVisible ? `${pcmByteCount} B` : '…'}</text>
          <text x="30" y="100" class="code">audio/pcm · chunks total {pcmBytesVisible ? pcmByteCount : '…'} B</text>
          <text x="30" y="117" class="code">{responseHeadersVisible ? `X-Sample-Rate: ${VOXTRAL_BYTE_EXAMPLE_SAMPLES}` : 'stream headers: waiting'}</text>
          <text x="30" y="134" class="code">{responseHeadersVisible ? `X-Channels: ${VOXTRAL_CHANNELS} · X-Bit-Depth: ${VOXTRAL_BIT_DEPTH}` : ''}</text>
        </g>
        <g data-wav-response>
          <rect x="18" y="146" width="264" height="90" rx="8" fill={wavBytesVisible ? 'var(--gen-soft)' : 'var(--bg)'} stroke={wavBytesVisible ? 'var(--gen)' : 'var(--line)'} />
          <text x="30" y="162" class="small strong">B · THIS WAV WRITER · NON-STREAM</text>
          <text x="30" y="179" class="result">{pcmByteCount} B + {VOXTRAL_WAV_HEADER_BYTES} B = {wavBytesVisible ? `${wavByteCount} B` : '…'}</text>
          <text x="30" y="196" class="code">header = file details before PCM16 samples</text>
          <text x="30" y="213" class="code">RIFF 12 + fmt 24 + data 8 = {VOXTRAL_WAV_HEADER_BYTES} B</text>
          <text x="30" y="230" class="code">one complete file · audio/wav</text>
        </g>
        <g data-response-recap opacity={phase >= 4 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x="18" y="242" width="264" height="60" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="258" text-anchor="middle" class="result">5×37={VOXTRAL_TRANSPORT_CODES} codes · {VOXTRAL_TRANSPORT_AUDIO_MS} ms ≠ latency</text>
          <text x="150" y="276" text-anchor="middle" class="code">transport 5≠decode 5/25 · new samples once</text>
          <text x="150" y="294" text-anchor="middle" class="code">PCM / WAV+{VOXTRAL_WAV_HEADER_BYTES} B · {t('CHAPTER CLOSES', '本章收尾')}</text>
        </g>
      {/if}

      {#if cur.scene === 'response' && !phone}
        <text x="30" y="58" class="small">{t('NEW 1-SECOND CONSTRUCTED BYTE EXAMPLE · two alternative responses, not two sequential outputs', '新的 1 秒构造字节例 · 两种可选响应，不是先后两份输出')}</text>
        <g data-pcm-response>
          <rect x="30" y="90" width="320" height="238" rx="8" fill={pcmBytesVisible ? 'var(--gen-soft)' : 'var(--bg)'} stroke={pcmBytesVisible ? 'var(--gen)' : 'var(--line)'} />
          <text x="50" y="118" class="small strong">A · STREAM raw PCM16</text>
          <text x="50" y="154" class="result">{sampleCount} samples × {VOXTRAL_PCM_BYTES_PER_SAMPLE} B = {pcmBytesVisible ? `${pcmByteCount} B` : '…'}</text>
          <text x="50" y="188" class="code">audio/pcm · chunks total {pcmBytesVisible ? pcmByteCount : '…'} B</text>
          <text x="50" y="218" class="code">{responseHeadersVisible ? `X-Sample-Rate: ${VOXTRAL_BYTE_EXAMPLE_SAMPLES}` : 'stream headers: waiting'}</text>
          <text x="50" y="248" class="code">{responseHeadersVisible ? `X-Channels: ${VOXTRAL_CHANNELS} · X-Bit-Depth: ${VOXTRAL_BIT_DEPTH}` : ''}</text>
        </g>
        <g data-wav-response>
          <rect x="370" y="90" width="320" height="238" rx="8" fill={wavBytesVisible ? 'var(--gen-soft)' : 'var(--bg)'} stroke={wavBytesVisible ? 'var(--gen)' : 'var(--line)'} />
          <text x="390" y="118" class="small strong">B · THIS WAV WRITER · NON-STREAM</text>
          <text x="390" y="154" class="result">{pcmByteCount} B + {VOXTRAL_WAV_HEADER_BYTES} B = {wavBytesVisible ? `${wavByteCount} B` : '…'}</text>
          <text x="390" y="188" class="code">header = file details before PCM16 samples</text>
          <text x="390" y="222" class="code">RIFF 12 + fmt 24 + data 8 = {VOXTRAL_WAV_HEADER_BYTES} B</text>
          <text x="390" y="248" class="code">one complete file · audio/wav</text>
        </g>
        <g data-response-recap opacity={phase >= 4 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x="30" y="364" width="660" height="70" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y="384" text-anchor="middle" class="result">voice → {VOXTRAL_TRANSPORT_FRAMES} × {VOXTRAL_CODEBOOKS} = {VOXTRAL_TRANSPORT_CODES} codes · {VOXTRAL_TRANSPORT_AUDIO_MS} ms</text>
          <text x={W / 2} y="406" text-anchor="middle" class="code">{t('transport 5 ≠ decode 5 / 25 · reread context, emit each new sample once', '传输 5 ≠ decode 5/25 · 重读上下文，每个新采样一次')}</text>
          <text x={W / 2} y="428" text-anchor="middle" class="code">{t(`represented time ≠ latency · caller checks PCM bytes or this WAV +${VOXTRAL_WAV_HEADER_BYTES} B`, `代表时长≠延迟 · 调用方核对 PCM 或这个 WAV +${VOXTRAL_WAV_HEADER_BYTES} B`)}</text>
        </g>
        <text x={W / 2} y="466" text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>{t('CHAPTER CLOSES', '本章收尾')}</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed example · tests read, not run' : 'Constructed example · public implementation and tests read, not run', phone ? '构造例 · 测试只读未跑' : '构造例 · 公开实现和测试只读未跑')}</text>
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
