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
    VOXTRAL_FADE_IN_MS,
    VOXTRAL_FADE_SAMPLES,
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
    title: 'FIVE FRAMES CARRY 185 CODES',
    titleZh: '五帧携带 185 个码',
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
    title: 'ONE HIDDEN STATE BECOMES 37 CODES',
    titleZh: '一个隐藏状态变成 37 个码',
    phoneTitle: `1 + ${VOXTRAL_ACOUSTIC_CODEBOOKS} = ${VOXTRAL_CODEBOOKS} CODES`,
    phoneTitleZh: `1 + ${VOXTRAL_ACOUSTIC_CODEBOOKS} = ${VOXTRAL_CODEBOOKS} 码`,
    phases: ['hidden', 'semantic', 'noise', 'flow', 'quantize', 'frame', 'question'],
  }, {
    scene: 'feedback',
    caption: 'Active rows combine 37 code embeddings for the next step. A semantic EOS removes the row.',
    captionZh: '活跃行合并 37 个码向量，交给下一步。semantic EOS 让该行退出。',
    title: 'ACTIVE ROWS FEED FORWARD · EOS ROWS DROP OUT',
    titleZh: '活跃行继续前进 · EOS 行退出',
    phoneTitle: '37 FEED · EOS OUT',
    phoneTitleZh: '37 码前进 · EOS 退出',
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
    phoneTitle: '48,000 B · +44 B',
    phoneTitleZh: '48,000 B · WAV +44 B',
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
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });

  const PHASE_MS = 1500, REST_MS = 2400;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = cur.phases.length;
    phase = 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reducedMotion = reduce;
    if (reduce) { phase = count - 1; return; }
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
  const H = $derived(phone ? (cur.scene === 'windows' ? 310 : 300) : 500);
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
      lead: i === 0 ? 'warmup w0,w1' : `old f${start - 2},f${start - 1}`,
      fresh: `new f${start}…f${start + count - 1}`,
    };
  });
  const backlogNewTotal = VOXTRAL_BACKLOG_NEW_FRAMES.reduce((sum, n) => sum + n, 0);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}
      data-scene={cur.scene} data-transport-frames={frameCount} data-transport-codes={codeCount}
      data-voice-rows={voiceRowCount} data-voice-cache-different={voiceCacheDifferent}
      data-semantic-code={semanticCode} data-euler-updates={eulerCount} data-generated-codes={generatedFrameCount}
      data-active-codes={activeCodeCount} data-skipped-requests={skippedRequestCount} data-feedback-visible={feedbackVisible}
      data-transport-pending={transportPending} data-transport-messages={transportMessages}
      data-backlog-windows={backlogWindowCount} data-fake-chunks={fakeChunkCount} data-fake-emitted-samples={fakeEmittedSamples}
      data-pcm-bytes={pcmBytesVisible ? VOXTRAL_BYTE_EXAMPLE_PCM_BYTES : 0} data-wav-bytes={wavBytesVisible ? VOXTRAL_BYTE_EXAMPLE_WAV_BYTES : 0} data-response-headers={responseHeadersVisible}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      <text x={phone ? 18 : 30} y={phone ? 18 : 32} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>

      {#if cur.scene === 'opening' && phone}
      <text x="18" y="40" class="small">{t('REQUEST R · stream chunks · raw PCM bytes', '请求 R · 流式 chunk · raw PCM 字节')}</text>
      <text x="18" y="60" class="small">{t('37 codes/frame · vocoder = sound · PCM16 = 16 bit', '帧 = 37 码 · vocoder 发声 · PCM16 = 16 位采样')}</text>
      <g data-opening-route>
        {#each ['text', '37 codes', '5 frames', 'vocoder', 'PCM16'] as name, i}
          <rect x={18 + i * 54} y="72" width="48" height="34" rx="7" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x={42 + i * 54} y="94" text-anchor="middle" class="code">{name}</text>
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
        <text x="150" y="201" text-anchor="middle" class="result">{phase === 0 ? t('transport: waiting for frames', '传输：等待帧') : phase === 1 ? `4 × 37 = 148 ${t('codes · waiting', '码 · 等待')}` : '5 × 37 = 185 codes → vocoder'}</text>
        {#if phase >= 2}<text x="150" y="221" text-anchor="middle" class="code">{t('earlier: 4 × 37 = 148 · below 5, so it waited', '此前 4 × 37 = 148 · 不足 5，所以等待')}</text>{/if}
      </g>
      <g data-opening-time opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">
        <rect x="18" y="238" width="264" height="44" rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x="150" y="256" text-anchor="middle" class="result">5 × 80 ms = 400 ms {t('of sound · not latency', '声音 · 不是延迟')}</text>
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

      {#if cur.scene === 'codes'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t(phone ? 'semantic = stop · acoustic = sound detail' : 'semantic code = the code that can stop generation · acoustic codes = 36 values carrying sound detail', phone ? 'semantic = 停止码 · acoustic = 声音细节码' : 'semantic code = 可以停止生成的码 · acoustic code = 携带声音细节的 36 个码')}</text>
        <g data-hidden-state>
          <rect x={phone ? 18 : 30} y={phone ? 56 : 82} width={phone ? 264 : 660} height={phone ? 52 : 56} rx="8" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x={W / 2} y={phone ? 79 : 107} text-anchor="middle" class="result">backbone → hidden state h</text>
          <text x={W / 2} y={phone ? 97 : 128} text-anchor="middle" class="code">{t('one vector feeds both branches below', '同一个向量交给下面两条分支')}</text>
        </g>
        <g data-semantic-branch>
          <rect x={phone ? 18 : 30} y={phone ? 120 : 152} width={phone ? 264 : 320} height={phone ? 100 : 150} rx="8" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? 30 : 50} y={phone ? 142 : 176} class="small strong">1 SEMANTIC · argmax = largest score</text>
          <text x={phone ? 30 : 50} y={phone ? 166 : 208} class="code">{VOXTRAL_SEMANTIC_SCORE_IDS.map((id, i) => `${id}:${VOXTRAL_SEMANTIC_SCORES[i]}`).join(' · ')}</text>
          <text x={phone ? 30 : 50} y={phone ? 188 : 240} class="result">{phase >= 1 ? `argmax → semantic code ${VOXTRAL_SEMANTIC_EXAMPLE_CODE}` : t('semantic code: waiting', 'semantic code：等待')}</text>
          <text x={phone ? 30 : 50} y={phone ? 208 : 278} class="code">constructed scores · 1 of 1 shown</text>
        </g>
        <g data-acoustic-branch>
          <rect x={phone ? 18 : 370} y={phone ? 232 : 152} width={phone ? 264 : 320} height={phone ? 130 : 150} rx="8" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? 30 : 390} y={phone ? 254 : 176} class="small strong">36 ACOUSTIC · 8 timesteps − 1 = 7 updates</text>
          <text x={phone ? 30 : 390} y={phone ? 278 : 208} class="code">{phase === 2 ? `x₀ = ${VOXTRAL_SAMPLED_EXAMPLE[1]} · noise` : phase >= 3 ? `x₀ = ${VOXTRAL_SAMPLED_EXAMPLE[1]} → ${eulerCount} updates → x₇ = ${VOXTRAL_SAMPLED_EXAMPLE[0]}` : t('noise: waiting', '噪声：等待')}</text>
          <text x={phone ? 30 : 390} y={phone ? 302 : 238} class="code">{acousticExampleVisible ? `round((0.35 + 1) ÷ 2 × ${VOXTRAL_ACOUSTIC_LEVELS - 1}) = 14` : t('quantization: waiting', '量化：等待')}</text>
          <text x={phone ? 30 : 390} y={phone ? 326 : 268} class="result">{acousticExampleVisible ? `14 + ${VOXTRAL_SPECIAL_TOKEN_OFFSET} = ${VOXTRAL_ACOUSTIC_EXAMPLE_CODES[0]} · IDs 0,1 reserved` : ''}</text>
          <text x={phone ? 30 : 390} y={phone ? 350 : 290} class="code">constructed value · 1 of 36 shown</text>
        </g>
        <g data-generated-frame opacity={phase >= 5 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x={phone ? 18 : 30} y={phone ? 374 : 322} width={phone ? 264 : 660} height={phone ? 44 : 94} rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={W / 2} y={phone ? 401 : 360} text-anchor="middle" class="result">{VOXTRAL_SEMANTIC_CODEBOOKS} semantic + {VOXTRAL_ACOUSTIC_CODEBOOKS} acoustic = {generatedFrameCount || '…'} codes</text>
          {#if !phone}<text x={W / 2} y="390" text-anchor="middle" class="code">one frame → next-step feedback and the vocoder</text>{/if}
        </g>
        <text x={W / 2} y={phone ? 442 : 458} text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('Which code stops a row in a new async fixture?', '新的 async fixture 中，哪个码停止一行？')}</text>
      {/if}

      {#if cur.scene === 'feedback'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t(phone ? 'NEW ASYNC FIXTURE · codes 11,22,33' : 'NEW ASYNC FIXTURE · semantic codes 11,22,33 shown; every real row has 37 codes', phone ? '新 async fixture · 码 11、22、33' : '新的 async fixture · 展示 semantic code 11、22、33；真实每行有 37 码')}</text>
        <g data-active-request>
          <rect x={phone ? 18 : 30} y={phone ? 64 : 88} width={phone ? 264 : 400} height={phone ? 170 : 250} rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={phone ? 30 : 50} y={phone ? 88 : 116} class="small strong">A · ACTIVE · output + stream + feedback</text>
          <text x={phone ? 30 : 50} y={phone ? 116 : 150} class="result">semantic codes = [{activeCodes.join(',')}]</text>
          <text x={phone ? 30 : 50} y={phone ? 142 : 182} class="code">next_token_ids = {activeCodes[activeCodes.length - 1]}</text>
          <text x={phone ? 30 : 50} y={phone ? 166 : 214} class="code">{activeCodeCount} output row(s) · {activeCodeCount} stream row(s)</text>
          <text x={phone ? 30 : 50} y={phone ? 190 : 246} class="code">feedback = combined embeddings → next input</text>
          {#if !phone}<text x="50" y="292" class="result">{activeCodeCount} / 3 steps collected</text>{/if}
        </g>
        <g data-skipped-requests>
          <rect x={phone ? 18 : 450} y={phone ? 246 : 88} width={phone ? 264 : 240} height={phone ? 90 : 250} rx="8" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--gen)'} style="transition: fill 300ms, stroke 300ms" />
          <text x={phone ? 30 : 470} y={phone ? 268 : 116} class="small strong">{phase >= 3 ? 'SKIPPED · B + C' : 'B · WAITING FOR FIRST CODE'}</text>
          <text x={phone ? 30 : 470} y={phone ? 290 : 150} class="code">{phase >= 3 ? 'B: EOS first · C: finished/retracted' : 'B · no accepted code yet'}</text>
          <text x={phone ? 30 : 470} y={phone ? 314 : 184} class="code">{phase >= 3 ? '0 output · 0 stream · 0 feedback' : 'retracted = removed from active batch'}</text>
          {#if !phone}<text x="470" y="226" class="result">{phase >= 3 ? `${skippedRequestCount} dropped` : 'B can stop on EOS'}</text>{/if}
        </g>
        <g data-feedback-sum opacity={feedbackVisible ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x={phone ? 18 : 30} y={phone ? 348 : 364} width={phone ? 264 : 660} height={phone ? 54 : 70} rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y={phone ? 377 : 400} text-anchor="middle" class="result">toy: e(11)=[1,2] + e(12)=[3,4] → [{VOXTRAL_FEEDBACK_SUM.join(',')}]</text>
          <text x={W / 2} y={phone ? 398 : 424} text-anchor="middle" class="code">2 of 37 shown · toy sum → next input</text>
        </g>
        <text x={W / 2} y={phone ? 426 : 466} text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>{t('When do rows 0–6 cross in a new transport fixture?', '新的传输 fixture 中，0–6 行何时发出？')}</text>
      {/if}

      {#if cur.scene === 'transport'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t(phone ? 'NEW TRANSPORT FIXTURE · rows 0–6' : 'NEW TRANSPORT FIXTURE · rows 0–6 · flush = send every waiting row to the vocoder', phone ? '新传输 fixture · 0–6 行' : '新的传输 fixture · 0–6 行 · flush = 把所有等待行发给 vocoder')}</text>
        <g data-transport-pending-card>
          <rect x={phone ? 18 : 30} y={phone ? 64 : 90} width={phone ? 264 : 300} height={phone ? 112 : 230} rx="8" fill={phase === 0 || phase === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 0 || phase === 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? 30 : 50} y={phone ? 88 : 118} class="small strong">PENDING · generation outbox</text>
          <text x={phone ? 30 : 50} y={phone ? 116 : 152} class="result">{phase === 0 ? 'rows [0,1,2,3]' : phase === 2 ? 'rows [5,6]' : 'rows []'}</text>
          <text x={phone ? 30 : 50} y={phone ? 142 : 184} class="code">{phase === 0 ? '4 < 5 → no message' : phase === 1 ? 'main sent · pending cleared' : phase === 2 ? '2 < 5 → waiting for finish' : '4 rows and [5,6] waited here earlier'}</text>
          {#if !phone}<text x="50" y="232" class="result">{transportPending} waiting</text>{/if}
          {#if !phone}<text x="50" y="272" class="code">second empty flush sends nothing</text>{/if}
        </g>
        <g data-transport-message-log>
          <rect x={phone ? 18 : 370} y={phone ? 188 : 90} width={phone ? 264 : 320} height={phone ? 142 : 230} rx="8" fill={phase >= 1 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--gen)' : 'var(--line)'} />
          <text x={phone ? 30 : 390} y={phone ? 212 : 118} class="small strong">MESSAGES → vocoder</text>
          <text x={phone ? 30 : 390} y={phone ? 238 : 152} class="code">{phase >= 1 ? `1 · [${VOXTRAL_TRANSPORT_MAIN_VALUES.join(',')}]` : 'no message yet'}</text>
          <text x={phone ? 30 : 390} y={phone ? 264 : 184} class="code">{phase >= 3 ? `2 · finish flush [${VOXTRAL_TRANSPORT_TAIL_VALUES.join(',')}]` : phase === 2 ? 'tail [5,6]: waiting for finish' : 'tail: waiting'}</text>
          <text x={phone ? 30 : 390} y={phone ? 290 : 216} class="code">{phase >= 4 ? 'flush again → no new message' : ''}</text>
          {#if !phone}<text x="390" y="272" class="result">{transportMessages} messages</text>{/if}
        </g>
        <g data-transport-counts opacity={phase >= 1 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x={phone ? 18 : 30} y={phone ? 342 : 356} width={phone ? 264 : 660} height={phone ? 54 : 76} rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y={phone ? 364 : 384} text-anchor="middle" class="result">main 5 × 37 = {VOXTRAL_TRANSPORT_CODES} codes · tail 2 × 37 = {VOXTRAL_TRANSPORT_TAIL_CODES}</text>
          <text x={W / 2} y={phone ? 387 : 414} text-anchor="middle" class="code">4 &lt; 5 waited · transport 5 ≠ vocoder decode 5 / 25</text>
        </g>
        <text x={W / 2} y={phone ? 424 : 466} text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>{t('Which windows decode a new 20-frame backlog?', '新的 20 帧 backlog 由哪些窗口解码？')}</text>
      {/if}

      {#if cur.scene === 'windows'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t(phone ? 'ready = enough new frames · lead-in = warmup or old' : 'ready = enough new frames to decode · lead-in = warmup or old frames read again for context', phone ? '就绪 = 新帧足够 · 前导 = 热身或旧帧' : '就绪 = 有足够新帧可以解码 · 前导 = 为重读上下文而带入的热身或旧帧')}</text>
        <g data-vocoder-rules>
          {#each [
            { name: 'FIRST', nameZh: '首次', value: VOXTRAL_INITIAL_CHUNK_FRAMES, note: 'ready', noteZh: '就绪' },
            { name: 'LATER', nameZh: '后续', value: VOXTRAL_CHUNK_FRAMES, note: 'ready', noteZh: '就绪' },
            { name: 'OLD', nameZh: '旧帧', value: VOXTRAL_LEFT_CONTEXT_FRAMES, note: 'reread', noteZh: '重读' },
          ] as rule, i}
            <rect x={phone ? 18 + i * 90 : 30 + i * 225} y={phone ? 64 : 88} width={phone ? 84 : 210} height={phone ? 92 : 118} rx="8" fill={phase >= i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= i ? 'var(--accent)' : 'var(--line)'} />
            <text x={phone ? 28 + i * 90 : 48 + i * 225} y={phone ? 86 : 114} class="small strong">{t(rule.name, rule.nameZh)} {rule.value}</text>
            <text x={phone ? 28 + i * 90 : 48 + i * 225} y={phone ? 112 : 146} class="code">{rule.value} frames · {rule.value * VOXTRAL_FRAME_MS / 1000} s</text>
            <text x={phone ? 28 + i * 90 : 48 + i * 225} y={phone ? 138 : 176} class="code">{t(rule.note, rule.noteZh)}</text>
          {/each}
        </g>
        <g data-max-window opacity={phase >= 2 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x={phone ? 18 : 30} y={phone ? 172 : 232} width={phone ? 264 : 660} height={phone ? 54 : 64} rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y={phone ? 205 : 271} text-anchor="middle" class="result">{t(phone ? 'max' : 'production max window', phone ? '生产最大窗口' : '生产最大窗口')} = {VOXTRAL_LEFT_CONTEXT_FRAMES} old + {VOXTRAL_MAX_NEW_FRAMES} new = {VOXTRAL_MAX_WINDOW_FRAMES} frames</text>
        </g>
        <text x={phone ? 18 : 30} y={phone ? 250 : 326} class="small strong">{phase >= 3 ? t(phone ? `NEW BACKLOG · f0…f${VOXTRAL_BACKLOG_FRAMES - 1} · test 2/3/2` : `NEW BACKLOG FIXTURE · f0…f${VOXTRAL_BACKLOG_FRAMES - 1} · initial=${VOXTRAL_TEST_INITIAL_FRAMES}, chunk=${VOXTRAL_TEST_CHUNK_FRAMES}, context=${VOXTRAL_TEST_CONTEXT_FRAMES}`, phone ? `新 backlog · f0…f${VOXTRAL_BACKLOG_FRAMES - 1} · 测试 2/3/2` : `新的 backlog fixture · f0…f${VOXTRAL_BACKLOG_FRAMES - 1} · initial=${VOXTRAL_TEST_INITIAL_FRAMES}, chunk=${VOXTRAL_TEST_CHUNK_FRAMES}, context=${VOXTRAL_TEST_CONTEXT_FRAMES}`) : t('backlog: waiting', 'backlog：等待')}</text>
        <g data-backlog-windows>
          {#each backlogWindowRecords as record, i}
            <g data-backlog-window={i} opacity={backlogWindowCount > i ? 1 : 0.12} style="transition: opacity 300ms">
              <rect x={phone ? 18 + (i % 2) * 138 : 30 + i * 165} y={phone ? 266 + Math.floor(i / 2) * 66 : 344} width={phone ? 126 : 150} height={phone ? 56 : 74} rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x={phone ? 28 + (i % 2) * 138 : 48 + i * 165} y={phone ? 281 + Math.floor(i / 2) * 66 : 362} class="result">{record.size} = {VOXTRAL_TEST_CONTEXT_FRAMES} + {record.count}</text>
              <text x={phone ? 28 + (i % 2) * 138 : 48 + i * 165} y={phone ? 299 + Math.floor(i / 2) * 66 : 384} class="code">{record.lead}</text>
              <text x={phone ? 28 + (i % 2) * 138 : 48 + i * 165} y={phone ? 317 + Math.floor(i / 2) * 66 : 406} class="code">{record.fresh}</text>
            </g>
          {/each}
        </g>
        <text x={W / 2} y={phone ? 400 : 442} text-anchor="middle" class="code" opacity={phase >= 5 ? 1 : 0}>{VOXTRAL_BACKLOG_NEW_FRAMES.join(' + ')} = {backlogNewTotal} · backlog drained</text>
        <text x={W / 2} y={phone ? 424 : 466} text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('How does a new fake codec reread without duplicates?', '新的 fake codec 怎样重读而不重复输出？')}</text>
      {/if}

      {#if cur.scene === 'equality'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t(phone ? 'NEW FAKE CODEC · 10 frames × 2 codebooks' : 'NEW FAKE-CODEC FIXTURE · 10 frames × 2 codebooks · 3 samples per frame', phone ? '新 fake codec · 10 帧 × 2 码本' : '新的 fake-codec fixture · 10 帧 × 2 码本 · 每帧 3 个采样')}</text>
        <g data-fake-input>
          <rect x={phone ? 18 : 30} y={phone ? 58 : 88} width={phone ? 264 : 300} height={phone ? 142 : 250} rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 30 : 50} y={phone ? 78 : 116} class="small strong">causal = current + previous · first 10×3+3={VOXTRAL_FAKE_FIRST_SAMPLE}</text>
          <text x={phone ? 30 : 50} y={phone ? 100 : 148} class="code">v = [{VOXTRAL_FAKE_FRAME_VALUES.join(',')}]</text>
          <text x={phone ? 30 : 50} y={phone ? 122 : 180} class="code">full y = [{fakeDecodedValues.slice(0, 5).join(',')}]</text>
          <text x={phone ? 30 : 50} y={phone ? 144 : 204} class="code">[{fakeDecodedValues.slice(5).join(',')}] · each ×3 samples</text>
          <text x={phone ? 30 : 50} y={phone ? 166 : 236} class="code">arrivals {VOXTRAL_FAKE_ARRIVALS.join(' + ')} → EOS · test 2/3/2</text>
          <text x={phone ? 30 : 50} y={phone ? 188 : 278} class="result">old {VOXTRAL_FAKE_FRAME_VALUES[fakeBoundary - 2]},{VOXTRAL_FAKE_FRAME_VALUES[fakeBoundary - 1]} → new {VOXTRAL_FAKE_FRAME_VALUES[fakeBoundary]}: 10×{VOXTRAL_FAKE_FRAME_VALUES[fakeBoundary]}+{VOXTRAL_FAKE_FRAME_VALUES[fakeBoundary - 1]}={fakeDecodedValues[fakeBoundary]}</text>
        </g>
        <g data-fake-output>
          <rect x={phone ? 18 : 370} y={phone ? 212 : 88} width={phone ? 264 : 320} height={phone ? 142 : 250} rx="8" fill={fakeChunkCount === 3 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={fakeChunkCount === 3 ? 'var(--gen)' : 'var(--accent)'} />
          <text x={phone ? 30 : 390} y={phone ? 232 : 116} class="small strong">STREAM · slice old samples</text>
          <text x={phone ? 30 : 390} y={phone ? 254 : 150} class="code">{fakeChunkCount >= 1 ? `1 · [${fakeChunkValues[0].join(',')}] ×3 = ${VOXTRAL_FAKE_CHUNK_SAMPLES[0]}` : 'chunks: waiting'}</text>
          <text x={phone ? 30 : 390} y={phone ? 276 : 184} class="code">{fakeChunkCount >= 2 ? `2 · [${fakeChunkValues[1].join(',')}] ×3 = ${VOXTRAL_FAKE_CHUNK_SAMPLES[1]}` : 'next chunk: waiting'}</text>
          <text x={phone ? 30 : 390} y={phone ? 298 : 218} class="code">{fakeChunkCount >= 3 ? `final · [${fakeChunkValues[2].join(',')}] ×3 = ${VOXTRAL_FAKE_CHUNK_SAMPLES[2]}` : phase >= 4 ? 'EOS → no frame · final flush waits' : ''}</text>
          <text x={phone ? 30 : 390} y={phone ? 320 : 252} class="code">{phase >= 4 ? 'initial 1<2 waited · EOS added 0 frames' : phase >= 1 ? 'initial 1<2 waited' : ''}</text>
          <text x={phone ? 30 : 390} y={phone ? 342 : 292} class="result">{fakeEmittedSamples} / {VOXTRAL_FAKE_TOTAL_SAMPLES} samples emitted</text>
        </g>
        <g data-fake-equality opacity={fakeChunkCount === 3 ? 1 : 0} style="transition: opacity 300ms">
          <rect x={phone ? 18 : 30} y={phone ? 366 : 364} width={phone ? 264 : 660} height={phone ? 54 : 70} rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={W / 2} y={phone ? 389 : 392} text-anchor="middle" class="result">{t('stream y chunks = full y sequence · each ×3', '流式 y chunk = 整段 y 序列 · 每个值 ×3')}</text>
          <text x={W / 2} y={phone ? 410 : 418} text-anchor="middle" class="code">12 + 15 + 3 = {VOXTRAL_FAKE_TOTAL_SAMPLES} = 10 × 3 · concat = full ✓</text>
        </g>
        <text x={W / 2} y={phone ? 450 : 466} text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('What bytes does the caller receive?', '调用方收到哪些字节？')}</text>
      {/if}

      {#if cur.scene === 'response'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t(phone ? 'NEW 1 s BYTE EXAMPLE · two alternative responses' : 'NEW 1-SECOND CONSTRUCTED BYTE EXAMPLE · two alternative responses, not two sequential outputs', phone ? '新 1 秒字节例 · 两种可选响应' : '新的 1 秒构造字节例 · 两种可选响应，不是先后两份输出')}</text>
        <g data-pcm-response>
          <rect x={phone ? 18 : 30} y={phone ? 64 : 90} width={phone ? 264 : 320} height={phone ? 140 : 238} rx="8" fill={pcmBytesVisible ? 'var(--gen-soft)' : 'var(--bg)'} stroke={pcmBytesVisible ? 'var(--gen)' : 'var(--line)'} />
          <text x={phone ? 30 : 50} y={phone ? 88 : 118} class="small strong">A · STREAM raw PCM16</text>
          <text x={phone ? 30 : 50} y={phone ? 116 : 154} class="result">24,000 samples × 2 B = {pcmBytesVisible ? '48,000 B' : '…'}</text>
          <text x={phone ? 30 : 50} y={phone ? 142 : 188} class="code">audio/pcm · chunks total 48,000 B</text>
          <text x={phone ? 30 : 50} y={phone ? 166 : 218} class="code">{responseHeadersVisible ? 'X-Sample-Rate: 24000' : 'stream headers: waiting'}</text>
          <text x={phone ? 30 : 50} y={phone ? 190 : 248} class="code">{responseHeadersVisible ? 'X-Channels: 1 · X-Bit-Depth: 16' : ''}</text>
        </g>
        <g data-wav-response>
          <rect x={phone ? 18 : 370} y={phone ? 216 : 90} width={phone ? 264 : 320} height={phone ? 140 : 238} rx="8" fill={wavBytesVisible ? 'var(--gen-soft)' : 'var(--bg)'} stroke={wavBytesVisible ? 'var(--gen)' : 'var(--line)'} />
          <text x={phone ? 30 : 390} y={phone ? 240 : 118} class="small strong">B · THIS WAV WRITER · NON-STREAM</text>
          <text x={phone ? 30 : 390} y={phone ? 268 : 154} class="result">48,000 B + 44 B = {wavBytesVisible ? '48,044 B' : '…'}</text>
          <text x={phone ? 30 : 390} y={phone ? 294 : 188} class="code">header = file details before PCM16 samples</text>
          <text x={phone ? 30 : 390} y={phone ? 318 : 222} class="code">RIFF 12 + fmt 24 + data 8 = 44 B</text>
          <text x={phone ? 30 : 390} y={phone ? 342 : 248} class="code">one complete file · audio/wav</text>
        </g>
        <g data-response-recap opacity={phase >= 4 ? 1 : 0.12} style="transition: opacity 300ms">
          <rect x={phone ? 18 : 30} y={phone ? 360 : 364} width={phone ? 264 : 660} height="70" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y={phone ? 381 : 384} text-anchor="middle" class="result">voice → 5 × 37 = 185 codes · 400 ms</text>
          <text x={W / 2} y={phone ? 401 : 406} text-anchor="middle" class="code">{t(phone ? 'transport 5 ≠ decode 5/25 · reread → new once' : 'transport 5 ≠ decode 5 / 25 · reread context, emit each new sample once', phone ? '传输 5 ≠ decode 5/25 · 重读旧帧，新采样一次' : '传输 5 ≠ decode 5/25 · 重读上下文，每个新采样一次')}</text>
          <text x={W / 2} y={phone ? 421 : 428} text-anchor="middle" class="code">{t(phone ? 'time ≠ latency · PCM bytes / this WAV +44 B' : 'represented time ≠ latency · caller checks PCM bytes or this WAV +44 B', phone ? '时长≠延迟 · PCM / 这个 WAV +44 B' : '代表时长≠延迟 · 调用方核对 PCM 或这个 WAV +44 B')}</text>
        </g>
        <text x={W / 2} y={phone ? 446 : 466} text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>{t('CHAPTER CLOSES', '本章收尾')}</text>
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
