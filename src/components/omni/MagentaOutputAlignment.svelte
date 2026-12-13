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
    MRT3_CONTENT_KEPT_ANSWERS,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: `Both outputs last ${MRT3_OFFLINE_DURATION_MS} ms. Content alignment starts with ${MRT3_CONTENT_SILENCE_MS} ms of silence and keeps only A0–A2.`,
    captionZh: `两个输出都是 ${MRT3_OFFLINE_DURATION_MS} ms。content 对齐先静音 ${MRT3_CONTENT_SILENCE_MS} ms，只保留 A0–A2。`,
  }];
  const frames = Array.from({ length: MRT3_OFFLINE_INPUT_FRAMES }, (_, i) => i);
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

  const PHASE_COUNT = 27, PHASE_MS = 900, REST_MS = 2400;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    phase = 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { phase = PHASE_COUNT - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      phase = 0;
      for (let i = 1; i < PHASE_COUNT; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = PHASE_COUNT * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const W = $derived(phone ? 320 : 720);
  const H = $derived(phone ? 322 : 500);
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
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNT - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}
      data-offline-frames={MRT3_OFFLINE_INPUT_FRAMES} data-content-lead={MRT3_CONTENT_LEAD_FRAMES}
      data-offline-result={phase >= 26 ? 'ready' : 'waiting'} data-omission-note={phase >= 25 ? 'shown' : 'waiting'}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 238 : 640} y={phone ? 14 : 16} label={t('loops', '循环')} />{/if}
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
      <text x={phone ? 24 : 46} y={phone ? 144 : 210} class="small strong">{t(phone ? 'STREAM · own slots · A0 silent as model gets ready' : 'STREAM · answers keep their own slots · A0 is silent while the model gets ready', phone ? 'STREAM · 原位回答 · A0 在模型准备时静音' : 'STREAM · 回答留在自己的格子里 · A0 在模型准备时静音')}</text>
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
            <text x="360" y="412" text-anchor="middle" class="small strong">{t(`initial silence: (6 zero frames + A0) × ${MRT3_FRAME_MS} ms = ${MRT3_CONTENT_SILENCE_MS} ms`, `开头静音：(6 个零帧 + A0) × ${MRT3_FRAME_MS} ms = ${MRT3_CONTENT_SILENCE_MS} ms`)}</text>
            <text x="360" y="436" text-anchor="middle" class="small strong">{t(`both start at 0 ms · CONTENT music at 6 × ${MRT3_FRAME_MS} = ${MRT3_CONTENT_SHIFT_MS} ms · answers 9 − 6 = ${MRT3_CONTENT_KEPT_ANSWERS}`, `同时从 0 ms 播放 · CONTENT 伴奏 6 × ${MRT3_FRAME_MS} = ${MRT3_CONTENT_SHIFT_MS} ms · 回答 9 − 6 = ${MRT3_CONTENT_KEPT_ANSWERS}`)}</text>
            <text x="360" y="464" text-anchor="middle" class="small strong">{t('Why does CONTENT have no slot for A3–A8 instead of making the file longer?', '为什么 CONTENT 没有 A3–A8 的位置，而不是把文件变长？')}</text>
          {:else}
            <text x="160" y="250" text-anchor="middle" class="small strong">{t(`9 × ${MRT3_FRAME_MS} = ${MRT3_OFFLINE_DURATION_MS} ms · silence = (6 + A0) × ${MRT3_FRAME_MS} = ${MRT3_CONTENT_SILENCE_MS} ms`, `9 × ${MRT3_FRAME_MS} = ${MRT3_OFFLINE_DURATION_MS} ms · 静音 = (6 + A0) × ${MRT3_FRAME_MS} = ${MRT3_CONTENT_SILENCE_MS} ms`)}</text>
            <text x="160" y="270" text-anchor="middle" class="small strong">{t(`both start 0 ms · CONTENT at 6 × ${MRT3_FRAME_MS} = ${MRT3_CONTENT_SHIFT_MS} ms · answers ${MRT3_CONTENT_KEPT_ANSWERS}`, `同时从 0 ms 播放 · CONTENT 伴奏 6 × ${MRT3_FRAME_MS} = ${MRT3_CONTENT_SHIFT_MS} ms · 回答 ${MRT3_CONTENT_KEPT_ANSWERS}`)}</text>
            <text x="160" y="294" text-anchor="middle" class="small strong">{t('Why does CONTENT have no slot for A3–A8?', '为什么 CONTENT 没有 A3–A8 的位置？')}</text>
          {/if}
        </g>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'public: 9 × 40 ms · 6 = default, not derived · not run' : 'Public test: 9 frames × 40 ms · 6 is the default, not derived · no server, model or GPU run', phone ? '公开设置：9 × 40 ms · 6 是默认值，非推导 · 未运行' : '公开测试：9 帧 × 40 ms · 6 是默认值，不由 9 推导 · 未运行服务器、模型或 GPU')}</text>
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
  }
</style>
