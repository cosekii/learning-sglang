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
  } from '../../omni/numbers';

  type Scene = 'opening';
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
    phoneTitle: '0.273 s EARLIER · −38.34%',
    phoneTitleZh: '早 0.273 秒 · 吞吐 −38.34%',
    phases: ['routes', 'stream', 'nonstream', 'throughput', 'question'],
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
  const H = $derived(phone ? 490 : 500);
  const timeWidth = (seconds: number) => (phone ? 264 : 500) * seconds / MING_BENCHMARK_TIME_SCALE_S;
  const qpsWidth = (qps: number) => (phone ? 194 : 400) * qps / MING_BENCHMARK_QPS_SCALE;
  const streamTimeWidth = $derived(cur.scene === 'opening' && phase >= 1 ? timeWidth(MING_C1_STREAM_FIRST_S) : 0);
  const nonstreamTimeWidth = $derived(cur.scene === 'opening' && phase >= 2 ? timeWidth(MING_C1_NONSTREAM_FULL_S) : 0);
  const streamQpsWidth = $derived(cur.scene === 'opening' && phase >= 3 ? qpsWidth(MING_C1_STREAM_QPS) : 0);
  const nonstreamQpsWidth = $derived(cur.scene === 'opening' && phase >= 3 ? qpsWidth(MING_C1_NONSTREAM_QPS) : 0);
  const openingDeltaVisible = $derived(cur.scene === 'opening' && phase >= 2);
  const openingThroughputVisible = $derived(cur.scene === 'opening' && phase >= 3);
  const openingQuestionVisible = $derived(cur.scene === 'opening' && phase >= 4);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}
      data-scene={cur.scene} data-stream-time-width={streamTimeWidth} data-nonstream-time-width={nonstreamTimeWidth}
      data-stream-qps-width={streamQpsWidth} data-nonstream-qps-width={nonstreamQpsWidth}
      data-opening-delta={openingDeltaVisible} data-opening-throughput={openingThroughputVisible}>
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

      <text x={phone ? 18 : 30} y={phone ? 214 : 202} class="small strong">{t(`TIME · same 0–${MING_BENCHMARK_TIME_SCALE_S} s scale`, `时间 · 同一 0–${MING_BENCHMARK_TIME_SCALE_S} 秒刻度`)}</text>
      <text x={phone ? 18 : 30} y={phone ? 232 : 228} class="code">{t('streaming first chunk', '流式首块')}</text>
      <rect x={phone ? 18 : 150} y={phone ? 240 : 215} width={phone ? 264 : 500} height="18" rx="4" fill="var(--bg)" stroke="var(--line)" />
      <rect data-stream-time-bar x={phone ? 18 : 150} y={phone ? 240 : 215} width={streamTimeWidth} height="18" rx="4" fill="var(--accent)" style="transition: width 700ms" />
      <text x={phone ? 282 : 666} y={phone ? 254 : 229} text-anchor="end" class="result">{phase >= 1 ? `${MING_C1_STREAM_FIRST_S} s` : '…'}</text>
      <text x={phone ? 18 : 30} y={phone ? 278 : 268} class="code">{t('non-streaming full response', '非流式完整响应')}</text>
      <rect x={phone ? 18 : 150} y={phone ? 286 : 255} width={phone ? 264 : 500} height="18" rx="4" fill="var(--bg)" stroke="var(--line)" />
      <rect data-nonstream-time-bar x={phone ? 18 : 150} y={phone ? 286 : 255} width={nonstreamTimeWidth} height="18" rx="4" fill="var(--gen)" style="transition: width 700ms" />
      <text x={phone ? 282 : 666} y={phone ? 300 : 269} text-anchor="end" class="result">{phase >= 2 ? `${MING_C1_NONSTREAM_FULL_S} s` : '…'}</text>

      <g data-opening-delta opacity={openingDeltaVisible ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 18 : 150} y={phone ? 316 : 292} width={phone ? 264 : 500} height="38" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={W / 2 + (phone ? 0 : 60)} y={phone ? 340 : 317} text-anchor="middle" class="result">{MING_C1_NONSTREAM_FULL_S} − {MING_C1_STREAM_FIRST_S} = {MING_C1_FIRST_DELTA_S.toFixed(3)} s {t('earlier', '更早')}</text>
      </g>

      <text x={phone ? 18 : 30} y={phone ? 374 : 354} class="small strong">{t(phone ? `THROUGHPUT · req/s · 0–${MING_BENCHMARK_QPS_SCALE} scale` : `THROUGHPUT · completed requests/s · same 0–${MING_BENCHMARK_QPS_SCALE} scale`, phone ? `吞吐 · 请求/秒 · 0–${MING_BENCHMARK_QPS_SCALE} 刻度` : `吞吐 · 每秒完成请求 · 同一 0–${MING_BENCHMARK_QPS_SCALE} 刻度`)}</text>
      <text x={phone ? 18 : 30} y={phone ? 394 : 382} class="code">streaming</text>
      <rect x={phone ? 88 : 160} y={phone ? 382 : 367} width={phone ? 194 : 400} height="15" rx="4" fill="var(--bg)" stroke="var(--line)" />
      <rect data-stream-qps-bar x={phone ? 88 : 160} y={phone ? 382 : 367} width={streamQpsWidth} height="15" rx="4" fill="var(--accent)" style="transition: width 700ms" />
      <text x={phone ? 282 : 590} y={phone ? 394 : 380} text-anchor="end" class="result">{phase >= 3 ? MING_C1_STREAM_QPS : '…'}</text>
      <text x={phone ? 18 : 30} y={phone ? 420 : 414} class="code">non-streaming</text>
      <rect x={phone ? 88 : 160} y={phone ? 408 : 399} width={phone ? 194 : 400} height="15" rx="4" fill="var(--bg)" stroke="var(--line)" />
      <rect data-nonstream-qps-bar x={phone ? 88 : 160} y={phone ? 408 : 399} width={nonstreamQpsWidth} height="15" rx="4" fill="var(--gen)" style="transition: width 700ms" />
      <text x={phone ? 282 : 590} y={phone ? 420 : 412} text-anchor="end" class="result">{phase >= 3 ? MING_C1_NONSTREAM_QPS : '…'}</text>
      <text x={phone ? 18 : 690} y={phone ? 440 : 439} text-anchor={phone ? 'start' : 'end'} class="result" opacity={openingThroughputVisible ? 1 : 0}>{phone ? `−${MING_C1_THROUGHPUT_COST_PERCENT.toFixed(2)}%` : `(${MING_C1_NONSTREAM_QPS} − ${MING_C1_STREAM_QPS}) ÷ ${MING_C1_NONSTREAM_QPS} = ${MING_C1_THROUGHPUT_COST_PERCENT.toFixed(2)}% ${t('lower', '更低')} · ${MING_C1_FIRST_RATIO.toFixed(2)}× ${t('time ratio', '时间比')}`}</text>
      <text x={W / 2} y={phone ? 452 : 458} text-anchor="middle" class="result" opacity={openingQuestionVisible ? 1 : 0}>{t('Where can streaming release audio before the reply ends?', '流式路径能在回答结束前，从哪里提前发出音频？')}</text>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'historical PR/local-patch row' : 'historical PR/local-patch evidence · not a current-production guarantee', phone ? '历史 PR/local-patch 数据' : '历史 PR/local-patch 证据 · 不保证当前生产表现')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'run count / spread: not reported' : 'run count and spread: not reported · measurements were not rerun', phone ? '次数／离散程度未报告 · 未重跑' : '未报告次数和离散程度 · 本章没有重跑测量')}</text>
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
