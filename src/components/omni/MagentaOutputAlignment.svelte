<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    MRT3_FRAME_MS, MRT3_OFFLINE_INPUT_FRAMES, MRT3_CONTENT_LEAD_FRAMES,
    MRT3_OFFLINE_DURATION_MS, MRT3_CONTENT_SILENCE_MS, MRT3_CONTENT_SHIFT_MS,
    MRT3_CONTENT_KEPT_ANSWERS, MRT3_OFFLINE_ENGINE_FRAMES, MRT3_OFFLINE_TRIMMED_FRAMES,
    MRT3_OFFLINE_FLUSH_FRAMES, MRT3_OFFLINE_PRIMING_FRAMES,
    MRT3_BATCH_LONG_FRAMES, MRT3_BATCH_SHORT_FRAMES, MRT3_BATCH_LONG_CALLS, MRT3_BATCH_SHORT_CALLS,
    MRT3_BATCH_SHARED_CALLS, MRT3_BATCH_ENGINE_CALLS, MRT3_BATCH_SEPARATE_CALLS, MRT3_BATCH_SAVED_CALLS,
    MRT3_BATCH_LONG_OUTPUT_FRAMES, MRT3_BATCH_SHORT_OUTPUT_FRAMES,
    MRT3_SAMPLE_RATE, MRT3_SAMPLES_PER_CHANNEL, MRT3_STEREO_CHANNELS, MRT3_WAV_HEADER_BYTES,
    MRT3_OFFLINE_SAMPLES_PER_CHANNEL, MRT3_OFFLINE_PCM_VALUES, MRT3_OFFLINE_PCM_DATA_BYTES,
    MRT3_OFFLINE_WAV_BYTES, MRT3_OFFLINE_BASE64_CHARS,
    MRT3_BASE64_FULL_GROUPS, MRT3_BASE64_REMAINDER, MRT3_BASE64_GROUPS,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: `Both outputs last ${MRT3_OFFLINE_DURATION_MS} ms. Content alignment starts with ${MRT3_CONTENT_SILENCE_MS} ms of silence and keeps only A0–A2.`,
    captionZh: `两个输出都是 ${MRT3_OFFLINE_DURATION_MS} ms。content 对齐先静音 ${MRT3_CONTENT_SILENCE_MS} ms，只保留 A0–A2。`,
  }, {
    caption: '`output[1:]` drops the silent primer. Content copies only A0–A2 into the same nine slots.',
    captionZh: '`output[1:]` 丢掉静音 primer。content 只把 A0–A2 复制进同样的九格。',
  }, {
    caption: `A three-frame request joins calls 0–${MRT3_BATCH_SHARED_CALLS - 1}, then leaves. The nine-frame request finishes alone.`,
    captionZh: `三帧请求加入第 0–${MRT3_BATCH_SHARED_CALLS - 1} 次调用，随后离开。九帧请求再独自完成。`,
  }, {
    caption: "The server's internal Client packs nine frames into WAV. The external cookbook caller decodes the response.",
    captionZh: '服务器内部的 Client 把九帧装进 WAV。cookbook 调用方解码响应。',
  }];
  const frames = Array.from({ length: MRT3_OFFLINE_INPUT_FRAMES }, (_, i) => i);
  const rawFrames = Array.from({ length: MRT3_OFFLINE_ENGINE_FRAMES }, (_, i) => i);
  const batchCalls = Array.from({ length: MRT3_BATCH_ENGINE_CALLS }, (_, i) => i);
  const separateCalls = Array.from({ length: MRT3_BATCH_SEPARATE_CALLS }, (_, i) => i);
  const batchShortOutputPhase = MRT3_BATCH_ENGINE_CALLS + 1;
  const batchLongOutputPhase = MRT3_BATCH_ENGINE_CALLS + 2;
  const batchSummaryPhase = MRT3_BATCH_ENGINE_CALLS + 3;
  const batchFinalPhase = MRT3_BATCH_ENGINE_CALLS + 4;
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

  const PHASE_COUNTS = [27, 37, batchFinalPhase + 1, 8], PHASE_MS = 900, REST_MS = 2400;
  const NO_LOOP_BADGE_STEPS = new Set([4]);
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
  const H = $derived(phone ? (step === 3 ? 324 : 322) : (step === 3 ? 524 : 500));
  const slotX = (i: number) => (phone ? 8 + i * 34 : 30 + i * 74);
  const slotW = $derived(phone ? 31 : 68);
  const streamValue = (i: number, p: number) => p >= i + 1 ? `A${i}` : '·';
  const streamState = (i: number, p: number) => p < i + 1 ? 'waiting' : i >= MRT3_CONTENT_KEPT_ANSWERS && p >= i + 16 ? 'omitted' : 'answer';
  const contentValue = (i: number, p: number) => {
    if (i < MRT3_CONTENT_LEAD_FRAMES) return p >= 10 + i ? '0' : '·';
    const answer = i - MRT3_CONTENT_LEAD_FRAMES;
    return p >= 16 + answer ? `A${answer}` : '·';
  };
  const contentState = (i: number, p: number) => {
    if (i < MRT3_CONTENT_LEAD_FRAMES) return p >= 10 + i ? 'zero' : 'waiting';
    const answer = i - MRT3_CONTENT_LEAD_FRAMES;
    return p >= 16 + answer ? 'answer' : 'empty';
  };
  const contentChanged = (i: number, p: number) =>
    (i < MRT3_CONTENT_LEAD_FRAMES && p === 10 + i) ||
    (i >= MRT3_CONTENT_LEAD_FRAMES && p === 16 + i - MRT3_CONTENT_LEAD_FRAMES);
  const rawSlotX = (i: number) => (phone ? 8 + i * 30.4 : 30 + i * 66);
  const rawSlotW = $derived(phone ? 28 : 60);
  const rawValue = (i: number, p: number) => p >= i + 1 ? (i === 0 ? 'P' : `A${i - 1}`) : '·';
  const rawState = (i: number, p: number) => {
    if (p < i + 1) return 'waiting';
    if (i === 0) return p >= 11 ? 'dropped' : 'zero';
    return 'answer';
  };
  const sliceValue = (i: number, p: number) => p >= 12 + i ? `A${i}` : '·';
  const sliceState = (i: number, p: number) => {
    if (p < 12 + i) return 'waiting';
    return i >= MRT3_CONTENT_KEPT_ANSWERS && p >= 27 + i ? 'omitted' : 'answer';
  };
  const copyValue = (i: number, p: number) => {
    if (i < MRT3_CONTENT_LEAD_FRAMES) return p >= 21 + i ? '0' : '·';
    const answer = i - MRT3_CONTENT_LEAD_FRAMES;
    return p >= 27 + answer ? `A${answer}` : '·';
  };
  const copyState = (i: number, p: number) => {
    if (i < MRT3_CONTENT_LEAD_FRAMES) return p >= 21 + i ? 'zero' : 'waiting';
    const answer = i - MRT3_CONTENT_LEAD_FRAMES;
    return p >= 27 + answer ? 'answer' : 'empty';
  };
  const batchX = (i: number) => (phone ? 48 + i * 26 : 110 + i * 58);
  const batchW = $derived(phone ? 23 : 52);
  const comparisonX = $derived(phone ? 72 : 170);
  const comparisonW = $derived(phone ? 10 : 16);
  const comparisonStep = $derived(phone ? 12 : 19);
  const batchLongState = (i: number, p: number) => p < i + 1 ? 'waiting' : i < MRT3_BATCH_SHARED_CALLS ? 'shared' : 'long-only';
  const batchShortState = (i: number, p: number) => p < i + 1 ? 'waiting' : i < MRT3_BATCH_SHARED_CALLS ? 'shared' : 'ended';
  const outputRows = [
    { key: 'aligned', file: () => t(phone ? 'sound measurement · 2 sound tracks' : 'offline.py:217 · sound measurement · 2 sound tracks', phone ? '一次声音测量 · 2 条音轨' : 'offline.py:217 · 一次声音测量 · 2 条音轨'), detail: () => t(phone ? `L: ${MRT3_OFFLINE_INPUT_FRAMES} × ${MRT3_SAMPLES_PER_CHANNEL.toLocaleString('en-US')} = ${MRT3_OFFLINE_SAMPLES_PER_CHANNEL.toLocaleString('en-US')} / track` : `L: ${MRT3_SAMPLE_RATE.toLocaleString('en-US')} measurements/s × 0.040 s = ${MRT3_SAMPLES_PER_CHANNEL.toLocaleString('en-US')} · ${MRT3_OFFLINE_INPUT_FRAMES} × ${MRT3_SAMPLES_PER_CHANNEL.toLocaleString('en-US')} = ${MRT3_OFFLINE_SAMPLES_PER_CHANNEL.toLocaleString('en-US')} / track`, `L：${MRT3_OFFLINE_INPUT_FRAMES} × ${MRT3_SAMPLES_PER_CHANNEL.toLocaleString('en-US')} = ${MRT3_OFFLINE_SAMPLES_PER_CHANNEL.toLocaleString('en-US')} / 音轨`) },
    { key: 'pcm', file: () => t('bit = one 0 or 1 · 8 bits = 1 B (byte)', 'bit = 一个 0 或 1 · 8 bits = 1 B（字节）'), detail: () => t(`${MRT3_OFFLINE_SAMPLES_PER_CHANNEL.toLocaleString('en-US')} × ${MRT3_STEREO_CHANNELS} = ${MRT3_OFFLINE_PCM_VALUES.toLocaleString('en-US')} values × 2 B = ${MRT3_OFFLINE_PCM_DATA_BYTES.toLocaleString('en-US')} B`, `${MRT3_OFFLINE_SAMPLES_PER_CHANNEL.toLocaleString('en-US')} × ${MRT3_STEREO_CHANNELS} = ${MRT3_OFFLINE_PCM_VALUES.toLocaleString('en-US')} 个值 × 2 B = ${MRT3_OFFLINE_PCM_DATA_BYTES.toLocaleString('en-US')} B`) },
    { key: 'payload', file: () => t('server Client · set_audio_data · internal', '服务器内部 Client · set_audio_data'), detail: () => t(`decimal sound values · [2, ${MRT3_OFFLINE_SAMPLES_PER_CHANNEL.toLocaleString('en-US')}] · not the music file`, `小数声音值 · [2, ${MRT3_OFFLINE_SAMPLES_PER_CHANNEL.toLocaleString('en-US')}] · 不是音乐文件`) },
    { key: 'wav', file: () => t('server Client · completion → encode_wav', '服务器 Client · completion → encode_wav'), detail: () => t(`${MRT3_WAV_HEADER_BYTES} B format header + ${MRT3_OFFLINE_PCM_DATA_BYTES.toLocaleString('en-US')} B = ${MRT3_OFFLINE_WAV_BYTES.toLocaleString('en-US')} B`, `${MRT3_WAV_HEADER_BYTES} B 格式头 + ${MRT3_OFFLINE_PCM_DATA_BYTES.toLocaleString('en-US')} B = ${MRT3_OFFLINE_WAV_BYTES.toLocaleString('en-US')} B`) },
    { key: 'base64', file: () => t(`3 B → 4 characters · ${MRT3_OFFLINE_WAV_BYTES.toLocaleString('en-US')} = 3 × ${MRT3_BASE64_FULL_GROUPS.toLocaleString('en-US')} + ${MRT3_BASE64_REMAINDER}`, `3 B → 4 个字符 · ${MRT3_OFFLINE_WAV_BYTES.toLocaleString('en-US')} = 3 × ${MRT3_BASE64_FULL_GROUPS.toLocaleString('en-US')} + ${MRT3_BASE64_REMAINDER}`), detail: () => t(phone ? `${MRT3_BASE64_GROUPS.toLocaleString('en-US')}×4=${MRT3_OFFLINE_BASE64_CHARS.toLocaleString('en-US')} · one '=' completes group · ≈4/3 size` : `${MRT3_BASE64_GROUPS.toLocaleString('en-US')} × 4 = ${MRT3_OFFLINE_BASE64_CHARS.toLocaleString('en-US')} · one '=' completes the last group · ≈ 4/3 size`, `${MRT3_BASE64_GROUPS.toLocaleString('en-US')} × 4 = ${MRT3_OFFLINE_BASE64_CHARS.toLocaleString('en-US')} · 一个 = 补满末组 · 约 4/3 长度`) },
    { key: 'http', file: () => t('server openai_api.py · HTTP response = text', '服务器 openai_api.py · HTTP 响应 = 文本'), detail: () => t('choices[0].message.audio.data', 'choices[0].message.audio.data') },
    { key: 'client', file: () => t('external cookbook caller · outside server', '外部 cookbook 调用方 · 服务器外'), detail: () => t('decode base64 → accompaniment.wav', '解码 base64 → accompaniment.wav') },
  ];
  const outputY = (i: number) => (phone ? 58 + i * 28 : 82 + i * 56);
  const outputHandoffPhase = outputRows.length;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}
      data-offline-frames={MRT3_OFFLINE_INPUT_FRAMES} data-content-lead={MRT3_CONTENT_LEAD_FRAMES}
      data-engine-frames={step === 1 ? MRT3_OFFLINE_ENGINE_FRAMES : undefined} data-trimmed-frames={step === 1 ? MRT3_OFFLINE_TRIMMED_FRAMES : undefined}
      data-offline-result={phase === PHASE_COUNTS[step] - 1 ? 'ready' : 'waiting'}
      data-omission-note={step < 2 ? (phase >= (step === 0 ? 25 : 36) ? 'shown' : 'waiting') : undefined}
      data-batch-engine-calls={step === 2 ? MRT3_BATCH_ENGINE_CALLS : undefined} data-batch-saved-calls={step === 2 ? MRT3_BATCH_SAVED_CALLS : undefined}
      data-batch-short-output={step === 2 ? (phase >= batchShortOutputPhase ? 'shown' : 'waiting') : undefined}
      data-batch-long-output={step === 2 ? (phase >= batchLongOutputPhase ? 'shown' : 'waiting') : undefined}
      data-batch-summary={step === 2 ? (phase >= batchSummaryPhase ? 'shown' : 'waiting') : undefined}
      data-wav-bytes={step === 3 ? MRT3_OFFLINE_WAV_BYTES : undefined} data-base64-chars={step === 3 ? MRT3_OFFLINE_BASE64_CHARS : undefined}
      data-output-response={step === 3 ? (phase >= outputRows.length - 1 ? 'client-file' : 'pending') : undefined}
      data-row-reuse-handoff={step === 3 ? (phase >= outputHandoffPhase ? 'shown' : 'waiting') : undefined}>
      {#if !reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1)}<LoopProgress ms={lapMs} {lap} x={phone ? 238 : 640} y={phone ? 14 : 16} label={t('loops', '循环')} />{/if}
      {#if step === 0}
      <text x={phone ? 14 : 30} y={phone ? 16 : 28} class="title">{t(phone ? 'MUSIC → BACKING' : 'MUSIC IN, ACCOMPANIMENT OUT', phone ? '音乐 → 伴奏' : '输入音乐，输出伴奏')}</text>
      <text x={phone ? 14 : 30} y={phone ? 34 : 56} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 34 : 56} class="small">{t(phone ? 'output_alignment: STREAM or CONTENT = 40 ms slots' : 'output_alignment = each answer\'s 40 ms slot · STREAM and CONTENT are the two settings', 'output_alignment = 40 ms 格 · STREAM 或 CONTENT')}</text>
      <text x={phone ? 14 : 30} y={phone ? 52 : 78} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 52 : 78} class="small">{t(phone ? 'frame = 40 ms sound · At = accompaniment from input t' : 'frame = 40 ms of sound · At = accompaniment computed from input frame t', '1 帧 = 40 ms 声音 · At = 由输入帧 t 算出的伴奏')}</text>
      <text x={phone ? 14 : 30} y={phone ? 66 : 96} class="tag">{t(phone ? 'Magenta RT3 · /v1/chat/completions = music to server' : 'Magenta RT3 · POST /v1/chat/completions = send one whole music recording', phone ? 'Magenta RT3 · /v1/chat/completions = 送音乐到服务器' : 'Magenta RT3 · POST /v1/chat/completions = 送一整段音乐到服务器')}</text>
      <text x={phone ? 14 : 30} y={phone ? 82 : 112} class="tag">{t(phone ? '1 STREAM file · 2 CONTENT file · same music + other settings' : 'request 1 = STREAM file · request 2 = CONTENT file · same music + other settings', phone ? '1 个 STREAM 文件 · 2 个 CONTENT 文件 · 音乐和其他设置相同' : '请求 1 = STREAM 文件 · 请求 2 = CONTENT 文件 · 音乐和其他设置相同')}</text>

      <text x={phone ? 8 : 30} y={phone ? 98 : 130} class="small strong">{t(`INPUT · 9 frames × ${MRT3_FRAME_MS} ms = ${MRT3_OFFLINE_DURATION_MS} ms`, `输入 · 9 帧 × ${MRT3_FRAME_MS} ms = ${MRT3_OFFLINE_DURATION_MS} ms`)}</text>
      {#each frames as i (i)}
        <g data-input-slot={i}>
          <rect x={slotX(i)} y={phone ? 104 : 138} width={slotW} height={phone ? 26 : 42} rx="5" fill="var(--bg)" stroke="var(--line)" />
          <text x={slotX(i) + slotW / 2} y={phone ? 122 : 165} text-anchor="middle" class="tag">{i}</text>
        </g>
      {/each}

      <rect x={phone ? 8 : 30} y={phone ? 136 : 200} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 24 : 46} y={phone ? 144 : 210} class="small strong">{t(phone ? 'STREAM · own slots · A0 = first real answer' : 'STREAM · answers keep their own slots · A0 is the first real answer', phone ? 'STREAM · 原位回答 · A0 是首份真实回答' : 'STREAM · 回答留在自己的格子里 · A0 是首份真实回答')}</text>
      {#each frames as i (i)}
        <g data-stream-slot={i} data-value={streamValue(i, phase)} data-state={streamState(i, phase)}>
          <rect x={slotX(i)} y={phone ? 150 : 218} width={slotW} height={phone ? 26 : 44} rx="5"
            fill={streamState(i, phase) === 'answer' ? 'var(--accent-soft)' : 'var(--bg)'}
            stroke={streamState(i, phase) === 'omitted' ? 'var(--gen)' : streamState(i, phase) === 'answer' ? 'var(--accent)' : 'var(--line)'}
            stroke-width={phase === i + 1 || phase === i + 16 ? 2 : 1} stroke-dasharray={streamState(i, phase) === 'omitted' ? '4 3' : undefined} />
          <text x={slotX(i) + slotW / 2} y={phone ? 168 : 246} text-anchor="middle" class="tag strong"
            fill={streamState(i, phase) === 'omitted' ? 'var(--gen)' : undefined}>{streamValue(i, phase)}</text>
        </g>
      {/each}
      {#if phase >= 25}
        <rect x={phone ? 8 : 30} y={phone ? 180 : 274} width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--gen)" stroke-dasharray="3 2" />
        <text x={phone ? 24 : 46} y={phone ? 188 : 282} class="tag strong" fill="var(--gen)">{t('CONTENT has no slot for A3–A8', 'CONTENT 没有 A3–A8 的位置')}</text>
      {/if}

      <rect x={phone ? 8 : 30} y={phone ? 196 : 296} width="10" height="10" rx="2" fill="var(--line)" stroke="var(--line)" />
      <text x={phone ? 24 : 46} y={phone ? 204 : 306} class="small strong">{t(phone ? 'CONTENT (no choice) · 6 zeros = silence, delay music' : 'CONTENT (used when not chosen) · 6 zero frames delay accompaniment with the input · 0 = silence', phone ? 'CONTENT（未选择时）· 6 零帧延后伴奏 · 0=静音' : 'CONTENT（未选择时使用）· 6 零帧延后伴奏 · 0 = 静音')}</text>
      {#each frames as i (i)}
        <g data-content-slot={i} data-value={contentValue(i, phase)} data-state={contentState(i, phase)}>
          <rect x={slotX(i)} y={phone ? 210 : 314} width={slotW} height={phone ? 26 : 44} rx="5"
            fill={contentState(i, phase) === 'answer' ? 'var(--accent-soft)' : contentState(i, phase) === 'zero' ? 'var(--line)' : 'var(--bg)'}
            stroke={contentChanged(i, phase) || contentState(i, phase) === 'answer' ? 'var(--accent)' : 'var(--line)'}
            stroke-width={contentChanged(i, phase) ? 2 : 1} />
          <text x={slotX(i) + slotW / 2} y={phone ? 228 : 342} text-anchor="middle" class="tag strong">{contentValue(i, phase)}</text>
        </g>
      {/each}

      {#if phase >= 26}
        <g data-offline-summary>
          {#if !phone}
            <text x="360" y="388" text-anchor="middle" class="small strong">{t(`both outputs: 9 × ${MRT3_FRAME_MS} ms = ${MRT3_OFFLINE_DURATION_MS} ms`, `两个输出：9 × ${MRT3_FRAME_MS} ms = ${MRT3_OFFLINE_DURATION_MS} ms`)}</text>
            <text x="360" y="412" text-anchor="middle" class="small strong">{t(`initial silence: 6 zero frames × ${MRT3_FRAME_MS} ms = ${MRT3_CONTENT_SILENCE_MS} ms`, `开头静音：6 个零帧 × ${MRT3_FRAME_MS} ms = ${MRT3_CONTENT_SILENCE_MS} ms`)}</text>
            <text x="360" y="436" text-anchor="middle" class="small strong">{t(`both start at 0 ms · CONTENT music at 6 × ${MRT3_FRAME_MS} = ${MRT3_CONTENT_SHIFT_MS} ms · answers 9 − 6 = ${MRT3_CONTENT_KEPT_ANSWERS}`, `同时从 0 ms 播放 · CONTENT 伴奏 6 × ${MRT3_FRAME_MS} = ${MRT3_CONTENT_SHIFT_MS} ms · 回答 9 − 6 = ${MRT3_CONTENT_KEPT_ANSWERS}`)}</text>
            <text x="360" y="464" text-anchor="middle" class="small strong">{t('Why does CONTENT have no slot for A3–A8 instead of making the file longer?', '为什么 CONTENT 没有 A3–A8 的位置，而不是把文件变长？')}</text>
          {:else}
            <text x="160" y="250" text-anchor="middle" class="small strong">{t(`9 × ${MRT3_FRAME_MS} = ${MRT3_OFFLINE_DURATION_MS} ms · silence = 6 × ${MRT3_FRAME_MS} = ${MRT3_CONTENT_SILENCE_MS} ms`, `9 × ${MRT3_FRAME_MS} = ${MRT3_OFFLINE_DURATION_MS} ms · 静音 = 6 × ${MRT3_FRAME_MS} = ${MRT3_CONTENT_SILENCE_MS} ms`)}</text>
            <text x="160" y="270" text-anchor="middle" class="small strong">{t(`both start 0 ms · CONTENT at 6 × ${MRT3_FRAME_MS} = ${MRT3_CONTENT_SHIFT_MS} ms · answers ${MRT3_CONTENT_KEPT_ANSWERS}`, `同时从 0 ms 播放 · CONTENT 伴奏 6 × ${MRT3_FRAME_MS} = ${MRT3_CONTENT_SHIFT_MS} ms · 回答 ${MRT3_CONTENT_KEPT_ANSWERS}`)}</text>
            <text x="160" y="294" text-anchor="middle" class="small strong">{t('Why does CONTENT have no slot for A3–A8?', '为什么 CONTENT 没有 A3–A8 的位置？')}</text>
          {/if}
        </g>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'public: 9 × 40 ms · 6 = default, not derived · not run' : 'Public test: 9 frames × 40 ms · 6 is the default, not derived · no server, model or GPU run', phone ? '公开设置：9 × 40 ms · 6 是默认值，非推导 · 未运行' : '公开测试：9 帧 × 40 ms · 6 是默认值，不由 9 推导 · 未运行服务器、模型或 GPU')}</text>
      {:else if step === 1}
      <text x={phone ? 14 : 30} y={phone ? 16 : 28} class="title">{t(phone ? 'DROP P · COPY 3' : 'DROP THE PRIMER, THEN COPY WHAT FITS', phone ? '丢 P · 复制 3 个' : '先丢掉静音 primer，再复制放得下的回答')}</text>
      <text x={phone ? 14 : 30} y={phone ? 34 : 56} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 34 : 56} class="small">{t(phone ? 'primer = first silent engine output · P marks it' : 'primer = the engine\'s first silent output · P marks that card', 'primer = engine 的第一份静音输出 · P 是这张卡')}</text>
      <text x={phone ? 14 : 30} y={phone ? 52 : 78} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 52 : 78} class="small">{t(phone ? 'answers lag 1 call · empty input gets A8' : 'engine answers each input one call later · empty input gets A8', phone ? '回答晚一次调用 · 空输入取回 A8' : 'engine 晚一次调用回答每个输入 · 空输入取回 A8')}</text>
      <text x={phone ? 14 : 30} y={phone ? 76 : 106} class="tag">{t(`9 music frames + 1 empty input = ${MRT3_OFFLINE_ENGINE_FRAMES} engine calls`, `9 帧音乐 + 1 个空输入 = ${MRT3_OFFLINE_ENGINE_FRAMES} 次 engine 调用`)}</text>

      <rect x={phone ? 8 : 30} y={phone ? 88 : 120} width="10" height="10" rx="2" fill="var(--line)" stroke="var(--line)" />
      <text x={phone ? 24 : 46} y={phone ? 98 : 130} class="small strong">{t(phone ? 'ENGINE OUTPUT · P = silent primer · A = real answer' : 'ENGINE OUTPUT · P = silent primer · blue A0–A8 = real answers', phone ? 'ENGINE 输出 · P=静音 primer · A=真实回答' : 'ENGINE 输出 · P = 静音 primer · 蓝色 A0–A8 = 真实回答')}</text>
      {#each rawFrames as i (i)}
        <g data-raw-slot={i} data-value={rawValue(i, phase)} data-state={rawState(i, phase)}>
          <rect x={rawSlotX(i)} y={phone ? 104 : 138} width={rawSlotW} height={phone ? 26 : 42} rx="5"
            fill={rawState(i, phase) === 'answer' ? 'var(--accent-soft)' : rawState(i, phase) === 'zero' ? 'var(--line)' : 'var(--bg)'}
            stroke={rawState(i, phase) === 'answer' ? 'var(--accent)' : 'var(--line)'}
            stroke-width={phase === i + 1 || (i === 0 && phase === 11) ? 2 : 1} stroke-dasharray={rawState(i, phase) === 'dropped' ? '2 2' : undefined} />
          <text x={rawSlotX(i) + rawSlotW / 2} y={phone ? 122 : 165} text-anchor="middle" class="tag strong"
            fill={rawState(i, phase) === 'dropped' ? 'var(--muted)' : undefined} text-decoration={rawState(i, phase) === 'dropped' ? 'line-through' : undefined}>{rawValue(i, phase)}</text>
        </g>
      {/each}

      <rect x={phone ? 8 : 30} y={phone ? 136 : 200} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 24 : 46} y={phone ? 144 : 210} class="small strong">{t(`output[1:] = every card after P · ${MRT3_OFFLINE_ENGINE_FRAMES} − 1 = ${MRT3_OFFLINE_TRIMMED_FRAMES}`, `output[1:] = P 之后的每张卡 · ${MRT3_OFFLINE_ENGINE_FRAMES} − 1 = ${MRT3_OFFLINE_TRIMMED_FRAMES}`)}</text>
      {#each frames as i (i)}
        <g data-slice-slot={i} data-value={sliceValue(i, phase)} data-state={sliceState(i, phase)}>
          <rect x={slotX(i)} y={phone ? 150 : 218} width={slotW} height={phone ? 26 : 44} rx="5"
            fill={sliceState(i, phase) === 'answer' ? 'var(--accent-soft)' : 'var(--bg)'}
            stroke={sliceState(i, phase) === 'omitted' ? 'var(--gen)' : sliceState(i, phase) === 'answer' ? 'var(--accent)' : 'var(--line)'}
            stroke-width={phase === 12 + i || (i >= MRT3_CONTENT_KEPT_ANSWERS && phase === 27 + i) ? 2 : 1} stroke-dasharray={sliceState(i, phase) === 'omitted' ? '4 3' : undefined} />
          <text x={slotX(i) + slotW / 2} y={phone ? 168 : 246} text-anchor="middle" class="tag strong"
            fill={sliceState(i, phase) === 'omitted' ? 'var(--gen)' : undefined}>{sliceValue(i, phase)}</text>
        </g>
      {/each}
      {#if phase >= 36}
        <rect x={phone ? 8 : 30} y={phone ? 180 : 274} width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--gen)" stroke-dasharray="3 2" />
        <text x={phone ? 24 : 46} y={phone ? 188 : 282} class="tag strong" fill="var(--gen)">{t('A3–A8 have no CONTENT destination', 'A3–A8 没有 CONTENT 目标格')}</text>
      {/if}

      <rect x={phone ? 8 : 30} y={phone ? 196 : 296} width="10" height="10" rx="2" fill="var(--line)" stroke="var(--line)" />
      <text x={phone ? 24 : 46} y={phone ? 204 : 306} class="small strong">{t(phone ? 'CONTENT · 6 silent + 3 answers = 9' : 'CONTENT · 6 silent slots leave 3 for answers · 6 + 3 = 9', phone ? 'CONTENT · 6 静音 + 3 回答 = 9' : 'CONTENT · 六格静音后还能放三份回答 · 6 + 3 = 9')}</text>
      {#each frames as i (i)}
        <g data-copy-slot={i} data-value={copyValue(i, phase)} data-state={copyState(i, phase)}>
          <rect x={slotX(i)} y={phone ? 210 : 314} width={slotW} height={phone ? 26 : 44} rx="5"
            fill={copyState(i, phase) === 'answer' ? 'var(--accent-soft)' : copyState(i, phase) === 'zero' ? 'var(--line)' : 'var(--bg)'}
            stroke={copyState(i, phase) === 'answer' ? 'var(--accent)' : 'var(--line)'}
            stroke-width={(i < MRT3_CONTENT_LEAD_FRAMES && phase === 21 + i) || (i >= MRT3_CONTENT_LEAD_FRAMES && phase === 21 + i) ? 2 : 1} />
          <text x={slotX(i) + slotW / 2} y={phone ? 228 : 342} text-anchor="middle" class="tag strong">{copyValue(i, phase)}</text>
        </g>
      {/each}

      {#if phase >= 36}
        <g data-offline-summary>
          {#if !phone}
            <text x="360" y="388" text-anchor="middle" class="small strong">{t(`raw outputs: 9 music + 1 empty = ${MRT3_OFFLINE_ENGINE_FRAMES} · output[1:] drops P → ${MRT3_OFFLINE_TRIMMED_FRAMES}`, `原始输出：9 帧音乐 + 1 个空输入 = ${MRT3_OFFLINE_ENGINE_FRAMES} · output[1:] 丢 P → ${MRT3_OFFLINE_TRIMMED_FRAMES}`)}</text>
            <text x="360" y="412" text-anchor="middle" class="small strong">{t(`6 silent + 3 answers = 9 · A0, A1, A2 → slots 6, 7, 8`, `6 静音 + 3 回答 = 9 · A0、A1、A2 → 第 6、7、8 格`)}</text>
            <text x="360" y="436" text-anchor="middle" class="small strong">{t('9 slots stay fixed · A3–A8 have no destination', '九格保持不变 · A3–A8 没有目标格')}</text>
            <text x="360" y="464" text-anchor="middle" class="small strong">{t('A shorter request joins which engine calls?', '更短的请求会加入哪些 engine 调用？')}</text>
          {:else}
            <text x="160" y="250" text-anchor="middle" class="small strong">{t(`9 + 1 = ${MRT3_OFFLINE_ENGINE_FRAMES} → output[1:] = ${MRT3_OFFLINE_TRIMMED_FRAMES} · copy ${MRT3_CONTENT_KEPT_ANSWERS} → slots 6–8`, `9 + 1 = ${MRT3_OFFLINE_ENGINE_FRAMES} → output[1:] = ${MRT3_OFFLINE_TRIMMED_FRAMES} · 复制 ${MRT3_CONTENT_KEPT_ANSWERS} 个 → 第 6–8 格`)}</text>
            <text x="160" y="270" text-anchor="middle" class="small strong">{t('A3–A8: no slot · no tenth slot is added', 'A3–A8 没格子 · 不加第十格')}</text>
            <text x="160" y="294" text-anchor="middle" class="small strong">{t('shorter request: which engine calls?', '更短请求加入哪些 engine 调用？')}</text>
          {/if}
        </g>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'public: output[1:] · zeros_like · bounded copy · not run' : 'Public code: output[1:] · zeros_like · bounded copy · no server, model or GPU run', phone ? '公开代码：切片、同形零张量、限长复制 · 未运行' : '公开代码：output[1:] · zeros_like · 限长复制 · 未运行服务器、模型或 GPU')}</text>
      {:else if step === 2}
      <text x={phone ? 14 : 30} y={phone ? 16 : 28} class="title">{t(phone ? 'SHARED CALLS' : 'SHARE CALLS, KEEP SEPARATE OUTPUTS', phone ? '共享调用，分开输出' : '共享 engine 调用，保留各自输出')}</text>
      <text x={phone ? 14 : 30} y={phone ? 34 : 56} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 34 : 56} class="small">{t(phone ? 'batch = one engine call for all unfinished requests' : 'batch = one engine call for every request that still has this frame', phone ? 'batch = 未完成请求共享一次 engine 调用' : 'batch = 仍有这一帧的请求共享一次 engine 调用')}</text>
      <text x={phone ? 14 : 30} y={phone ? 52 : 78} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 52 : 78} class="small">{t(phone ? `L = ${MRT3_BATCH_LONG_FRAMES} music · S = ${MRT3_BATCH_SHORT_FRAMES} music · +${MRT3_OFFLINE_FLUSH_FRAMES} flush each` : `L = ${MRT3_BATCH_LONG_FRAMES} music frames · S = ${MRT3_BATCH_SHORT_FRAMES} music frames · +${MRT3_OFFLINE_FLUSH_FRAMES} empty flush each`, `L = ${MRT3_BATCH_LONG_FRAMES} 帧音乐 · S = ${MRT3_BATCH_SHORT_FRAMES} 帧音乐 · 各加 ${MRT3_OFFLINE_FLUSH_FRAMES} 个空 flush 帧`)}</text>
      <text x={phone ? 8 : 30} y={phone ? 72 : 102} class="tag strong">{t(`L: ${MRT3_BATCH_LONG_FRAMES} + ${MRT3_OFFLINE_FLUSH_FRAMES} = ${MRT3_BATCH_LONG_CALLS} calls · S: ${MRT3_BATCH_SHORT_FRAMES} + ${MRT3_OFFLINE_FLUSH_FRAMES} = ${MRT3_BATCH_SHORT_CALLS} calls`, `L：${MRT3_BATCH_LONG_FRAMES} + ${MRT3_OFFLINE_FLUSH_FRAMES} = ${MRT3_BATCH_LONG_CALLS} 次调用 · S：${MRT3_BATCH_SHORT_FRAMES} + ${MRT3_OFFLINE_FLUSH_FRAMES} = ${MRT3_BATCH_SHORT_CALLS} 次调用`)}</text>

      <rect x={phone ? 8 : 30} y={phone ? 84 : 118} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 24 : 46} y={phone ? 92 : 128} class="tag">{t('both requests', '两个请求')}</text>
      <rect x={phone ? 100 : 190} y={phone ? 84 : 118} width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--gen)" />
      <text x={phone ? 116 : 206} y={phone ? 92 : 128} class="tag" fill="var(--gen)">{t('L only', '只有 L')}</text>
      <rect x={phone ? 190 : 330} y={phone ? 84 : 118} width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 206 : 346} y={phone ? 92 : 128} class="tag">{t('S finished', 'S 已结束')}</text>

      {#each batchCalls as i (i)}
        <g data-batch-call={i} data-long-state={batchLongState(i, phase)} data-short-state={batchShortState(i, phase)}>
          <text x={batchX(i) + batchW / 2} y={phone ? 110 : 152} text-anchor="middle" class="tag">{i}</text>
          <rect x={batchX(i)} y={phone ? 116 : 160} width={batchW} height={phone ? 26 : 42} rx="4"
            fill={batchLongState(i, phase) === 'shared' ? 'var(--accent-soft)' : 'var(--bg)'}
            stroke={batchLongState(i, phase) === 'shared' ? 'var(--accent)' : batchLongState(i, phase) === 'long-only' ? 'var(--gen)' : 'var(--line)'}
            stroke-width={phase === i + 1 ? 2 : 1} />
          <text x={batchX(i) + batchW / 2} y={phone ? 134 : 187} text-anchor="middle" class="tag strong"
            fill={batchLongState(i, phase) === 'long-only' ? 'var(--gen)' : undefined}>{batchLongState(i, phase) === 'waiting' ? '·' : 'L'}</text>
          <rect x={batchX(i)} y={phone ? 142 : 212} width={batchW} height={phone ? 26 : 44} rx="4"
            fill={batchShortState(i, phase) === 'shared' ? 'var(--accent-soft)' : 'var(--bg)'}
            stroke={batchShortState(i, phase) === 'shared' ? 'var(--accent)' : 'var(--line)'}
            stroke-width={phase === i + 1 ? 2 : 1} stroke-dasharray={batchShortState(i, phase) === 'ended' ? '3 2' : undefined} />
          <text x={batchX(i) + batchW / 2} y={phone ? 160 : 240} text-anchor="middle" class="tag strong"
            fill={batchShortState(i, phase) === 'ended' ? 'var(--muted)' : undefined}>{batchShortState(i, phase) === 'waiting' ? '·' : batchShortState(i, phase) === 'ended' ? '—' : 'S'}</text>
        </g>
      {/each}
      <text x={phone ? 8 : 30} y={phone ? 134 : 187} class="tag strong">{t('L', 'L')}</text>
      <text x={phone ? 8 : 30} y={phone ? 160 : 240} class="tag strong">{t('S', 'S')}</text>

      {#if phase >= batchShortOutputPhase}
        <g data-batch-short-output-card>
          <rect x={phone ? 8 : 30} y={phone ? 176 : 286} width={phone ? 304 : 660} height={phone ? 26 : 40} rx="5" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 16 : 42} y={phone ? 194 : 312} class="small strong">{t(`S output: ${MRT3_BATCH_SHORT_CALLS} raw − ${MRT3_OFFLINE_PRIMING_FRAMES} primer = ${MRT3_BATCH_SHORT_OUTPUT_FRAMES} aligned frames`, `S 输出：${MRT3_BATCH_SHORT_CALLS} 原始帧 − ${MRT3_OFFLINE_PRIMING_FRAMES} primer = ${MRT3_BATCH_SHORT_OUTPUT_FRAMES} 对齐帧`)}</text>
        </g>
      {/if}
      {#if phase >= batchLongOutputPhase}
        <g data-batch-long-output-card>
          <rect x={phone ? 8 : 30} y={phone ? 206 : 338} width={phone ? 304 : 660} height={phone ? 26 : 40} rx="5" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 16 : 42} y={phone ? 224 : 364} class="small strong">{t(`L output: ${MRT3_BATCH_LONG_CALLS} raw − ${MRT3_OFFLINE_PRIMING_FRAMES} primer = ${MRT3_BATCH_LONG_OUTPUT_FRAMES} aligned frames`, `L 输出：${MRT3_BATCH_LONG_CALLS} 原始帧 − ${MRT3_OFFLINE_PRIMING_FRAMES} primer = ${MRT3_BATCH_LONG_OUTPUT_FRAMES} 对齐帧`)}</text>
        </g>
      {/if}
      {#if phase >= batchSummaryPhase}
        <g data-batch-summary-panel data-separate-calls={MRT3_BATCH_SEPARATE_CALLS} data-batched-calls={MRT3_BATCH_ENGINE_CALLS} data-segment-scale={comparisonStep}>
          <text x={phone ? 8 : 30} y={phone ? 242 : 390} class="tag strong">{t(phone ? `SEPARATE · ${MRT3_BATCH_SEPARATE_CALLS}` : `SEPARATE · ${MRT3_BATCH_SEPARATE_CALLS} calls`, phone ? `分开 · ${MRT3_BATCH_SEPARATE_CALLS}` : `分开 · ${MRT3_BATCH_SEPARATE_CALLS} 次调用`)}</text>
          {#each separateCalls as i (i)}
            <rect data-comparison-segment="separate" x={comparisonX + i * comparisonStep} y={phone ? 234 : 380} width={comparisonW} height={phone ? 12 : 14} rx="2" fill="var(--bg)" stroke="var(--muted)" />
          {/each}
          <text x={phone ? 8 : 30} y={phone ? 264 : 416} class="tag strong">{t(phone ? `BATCHED · ${MRT3_BATCH_ENGINE_CALLS}` : `BATCHED · ${MRT3_BATCH_ENGINE_CALLS} calls`, phone ? `合批 · ${MRT3_BATCH_ENGINE_CALLS}` : `合批 · ${MRT3_BATCH_ENGINE_CALLS} 次调用`)}</text>
          {#each batchCalls as i (i)}
            <rect data-comparison-segment="batched" x={comparisonX + i * comparisonStep} y={phone ? 256 : 406} width={comparisonW} height={phone ? 12 : 14} rx="2"
              fill={i < MRT3_BATCH_SHARED_CALLS ? 'var(--accent-soft)' : 'var(--bg)'} stroke={i < MRT3_BATCH_SHARED_CALLS ? 'var(--accent)' : 'var(--gen)'} />
          {/each}
          <text x={comparisonX + MRT3_BATCH_ENGINE_CALLS * comparisonStep + 8} y={phone ? 264 : 416} class="tag strong" fill="var(--gen)">{t(`−${MRT3_BATCH_SAVED_CALLS}`, `少 ${MRT3_BATCH_SAVED_CALLS}`)}</text>
          <text x={W / 2} y={phone ? 282 : 442} text-anchor="middle" class="small strong">{t(phone ? `raw: ${MRT3_BATCH_LONG_CALLS} L + ${MRT3_BATCH_SHORT_CALLS} S = ${MRT3_BATCH_SEPARATE_CALLS} · aligned: ${MRT3_BATCH_LONG_OUTPUT_FRAMES} L + ${MRT3_BATCH_SHORT_OUTPUT_FRAMES} S` : `raw results stay: ${MRT3_BATCH_LONG_CALLS} L + ${MRT3_BATCH_SHORT_CALLS} S = ${MRT3_BATCH_SEPARATE_CALLS} · aligned outputs: ${MRT3_BATCH_LONG_OUTPUT_FRAMES} L + ${MRT3_BATCH_SHORT_OUTPUT_FRAMES} S`, phone ? `原始：${MRT3_BATCH_LONG_CALLS} L + ${MRT3_BATCH_SHORT_CALLS} S = ${MRT3_BATCH_SEPARATE_CALLS} · 对齐：${MRT3_BATCH_LONG_OUTPUT_FRAMES} L + ${MRT3_BATCH_SHORT_OUTPUT_FRAMES} S` : `原始结果仍是 ${MRT3_BATCH_LONG_CALLS} L + ${MRT3_BATCH_SHORT_CALLS} S = ${MRT3_BATCH_SEPARATE_CALLS} · 对齐输出：${MRT3_BATCH_LONG_OUTPUT_FRAMES} L + ${MRT3_BATCH_SHORT_OUTPUT_FRAMES} S`)}</text>
        </g>
      {/if}
      {#if phase >= batchFinalPhase}
        <text x={W / 2} y={phone ? 300 : 466} text-anchor="middle" class="small strong">{t(phone ? 'L: aligned frames → which WAV bytes?' : 'each output returns to its request · how does L become a WAV file?', phone ? 'L：对齐帧怎样变成 WAV？' : '两份输出各自返回所属请求 · L 怎样变成 WAV 文件？')}</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed example · source-derived · no test or timing run' : 'Constructed 9-frame + 3-frame example from generate_batch · no Python test, server, model, GPU or timing run', phone ? '构造例 · 按源码推导 · 未运行测试或计时' : '九帧与三帧构造例按 generate_batch 推导 · 未运行 Python 测试、服务器、模型、GPU 或计时')}</text>
      {:else}
      <text x={phone ? 14 : 30} y={phone ? 16 : 28} class="title">{t(phone ? 'SERVER → COOKBOOK' : 'SERVER CLIENT → HTTP → COOKBOOK CALLER', phone ? '服务器 → cookbook' : '服务器 Client → HTTP → cookbook 调用方')}</text>
      {#if phone}<text x={14} y={34} class="pt">·</text>{/if}
      <text x={phone ? 26 : 30} y={phone ? 34 : 56} class="small">{t(phone ? '16-bit sound integers · base64 = bytes as text' : '16-bit sound integers · base64 = bytes rewritten as text', phone ? '16 位整数声音值 · base64 = 字节写成文本' : '16 位整数声音值 · base64 = 字节写成文本')}</text>
      {#if phone}
        <text x={14} y={50} class="pt">·</text>
        <text x={26} y={50} class="small">{t(`${MRT3_SAMPLE_RATE.toLocaleString('en-US')} measurements/s × 0.040 s = ${MRT3_SAMPLES_PER_CHANNEL.toLocaleString('en-US')}`, `${MRT3_SAMPLE_RATE.toLocaleString('en-US')} 次/秒 × 0.040 s = ${MRT3_SAMPLES_PER_CHANNEL.toLocaleString('en-US')} 个测量值`)}</text>
      {/if}
      {#each outputRows as row, i (row.key)}
        {#if phase >= i}
          <g data-output-row={row.key} data-state="shown">
            <rect x={phone ? 8 : 30} y={outputY(i)} width={phone ? 304 : 660} height={phone ? 26 : 44} rx="6"
              fill="var(--bg)" stroke={phase === i ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === i ? 2 : 1} />
            <text x={phone ? 16 : 42} y={outputY(i) + (phone ? 9 : 16)} class="tag strong">{row.file()}</text>
            <text x={phone ? 16 : 42} y={outputY(i) + (phone ? 22 : 34)} class="small">{row.detail()}</text>
            {#if !phone && i < outputRows.length - 1}
              <path d={`M ${phone ? 160 : 360} ${outputY(i) + 44} v 10`} fill="none" stroke="var(--muted)" stroke-width="1.5" />
              <path d={`M ${phone ? 156 : 356} ${outputY(i) + 51} l 4 4 4 -4`} fill="none" stroke="var(--muted)" stroke-width="1.5" />
            {/if}
          </g>
        {/if}
      {/each}
      {#if phase >= outputHandoffPhase}
        <g data-output-handoff="row-reuse">
          <text x={W / 2} y={phone ? H - 58 : H - 42} text-anchor="middle" class="small strong">{t(phone ? "L's WAV: cookbook caller · next chapter: new constructed A" : "L's WAV is with the external cookbook caller. The next chapter starts a new constructed example A.", phone ? 'L 的 WAV 在 cookbook 调用方手中 · 下一章用新构造例 A' : 'L 的 WAV 已交给外部 cookbook 调用方。下一章换用新的构造例 A。')}</text>
          <text x={W / 2} y={phone ? H - 42 : H - 26} text-anchor="middle" class="small strong">{t(phone ? "A's row closes: what stays for B?" : "A's row closes; what stays stored for B? Later steps reset, overwrite and mask.", phone ? 'A 的行关闭后，给 B 留下什么？' : 'A 的数据行关闭后，给 B 留下什么？后续步骤再重置、覆盖、遮住。')}</text>
          {#if phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="small strong">{t('Steps 2–5 reset, overwrite, mask', '第 2–5 步再重置、覆盖、遮住')}</text>{/if}
        </g>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'derived WAV bytes · same nine L frames · not run' : 'Same nine L frames · byte counts derive from the pinned encoder · no server, model or GPU run', phone ? '同一组九帧 · 推导字节数 · 未运行' : '同一组九个 L 帧 · 字节数按固定编码器推导 · 未运行服务器、模型或 GPU')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .tag { font-size: 12px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .footnote { font-size: 12px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .tag { font-size: 10.5px; }
    .footnote { font-size: 10.5px; }
    :global(.controls .buttons .chapter) { max-width: 50%; }
    :global(.controls .caption) { min-height: calc(1.05rem * 1.45 * 3); }
  }
</style>
