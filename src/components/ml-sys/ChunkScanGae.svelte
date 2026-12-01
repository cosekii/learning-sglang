<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import * as N from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: `GAE gives each token an advantage score. This reported serial scan takes ${N.GAE_BENCH_SERIAL_S.toFixed(6)} seconds.`,
    captionZh: `GAE 给每个 token 算一个优势分。这里的串行扫描报告耗时 ${N.GAE_BENCH_SERIAL_S.toFixed(6)} 秒。`,
    title: 'A long GAE pass can take seconds', titleZh: '长序列的 GAE 计算要数秒',
    mobileTitle: 'A long GAE pass takes seconds', mobileTitleZh: '长序列 GAE 要数秒',
    foot: 'Reported GAE-only timing; hardware and run count are not stated.', footZh: '原文只报告 GAE 耗时；未说明硬件和重复次数。',
    mobileFoot: 'GAE-only report; hardware and run count unstated.', mobileFootZh: '仅 GAE 报告；硬件和重复次数未说明。',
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
  const PHASE_COUNTS = [4];
  const PHASE_MS = 1100, REST_MS = 2800;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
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
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? [540][step] : [480][step]);
  const barX = $derived(phone ? 35 : 100);
  const barW = $derived(phone ? 230 : 520);
  const serialW = $derived(phase >= 1 ? barW : 0);
  const chunkW = $derived(phase >= 2 ? barW * N.GAE_BENCH_CHUNK_S / N.GAE_BENCH_SERIAL_S : 0);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 36} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
        <text x={phone ? 18 : 36} y="56" class="label">{t('GAE = one advantage score per token', 'GAE = 每个 token 一个优势分')}</text>
        <text x={phone ? 18 : 36} y="79" class="small">{t('advantage = what happened − what the model expected', '优势分 = 实际结果 − 模型预期')}</text>
        <text x={phone ? 18 : 36} y="105" class="small strong">{N.GAE_BENCH_BATCH} {t('answers', '条回答')} × {N.GAE_BENCH_TOKENS.toLocaleString('en-US')} {t('tokens each', '个 token')}</text>

        <text x={barX} y="142" class="small strong">{t(phone ? 'serial scan' : 'serial · one token after another', phone ? '串行扫描' : '串行 · 一个 token 接一个')}</text>
        <text x={barX + barW} y="142" text-anchor="end" class="result">{N.GAE_BENCH_SERIAL_S.toFixed(6)} s</text>
        <rect x={barX} y="158" width={barW} height="30" rx="6" fill="var(--bg)" stroke="var(--line)" />
        <rect data-bar="serial" x={barX} y="158" width={serialW} height="30" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" class="bar" />
        <text x={barX} y="211" class="tiny">{t('blue = serial GAE scan', '蓝 = 串行 GAE 扫描')}</text>

        <text x={barX} y="252" class="small strong">{t(phone ? 'chunk 256' : 'chunk 256 · 256 tokens per piece', phone ? 'chunk 256' : 'chunk 256 · 每小块 256 个 token')}</text>
        <text x={barX + barW} y="252" text-anchor="end" class="result">{N.GAE_BENCH_CHUNK_S.toFixed(6)} s</text>
        <rect x={barX} y="268" width={barW} height="30" rx="6" fill="var(--bg)" stroke="var(--line)" />
        <rect data-bar="chunk" x={barX} y="268" width={chunkW} height="30" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" class="bar" />
        <text x={barX} y="321" class="tiny">{t(phone ? 'orange = chunked · same time scale' : 'orange = chunked GAE scan · same 0–6 s scale', phone ? '橙 = 分块 · 同一时间刻度' : '橙 = 分块 GAE 扫描 · 共用 0–6 秒刻度')}</text>

        <g opacity={phase >= 3 ? 1 : 0} class="reveal" data-speedup={N.GAE_BENCH_SPEEDUP.toFixed(1)}>
          <rect x={phone ? 25 : 100} y="350" width={phone ? 250 : 520} height="66" rx="12" fill="var(--panel)" stroke="var(--line)" />
          <text x={W / 2} y="379" text-anchor="middle" class="result">{N.GAE_BENCH_SERIAL_S.toFixed(6)} ÷ {N.GAE_BENCH_CHUNK_S.toFixed(6)} = {N.GAE_BENCH_SPEEDUP.toFixed(1)}×</text>
          <text x={W / 2} y="403" text-anchor="middle" class="small">{t('same GAE work · not whole training', '同一项 GAE 工作 · 不是完整训练')}</text>
        </g>
        <text x={W / 2} y="445" text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>{t('Next: why must the serial scan wait?', '下一步：串行扫描为什么必须等？')}</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(cur.mobileFoot, cur.mobileFootZh) : t(cur.foot, cur.footZh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .tiny { font-size: 11px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .result { font-family: var(--mono); font-size: 14px; font-weight: 650; fill: var(--fg); }
  .bar { transition: width 800ms; }
  .reveal { transition: opacity 400ms; }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .tiny { font-size: 11px; }
    .result { font-size: 12px; }
  }
  @media (prefers-reduced-motion: reduce) { .bar, .reveal { transition: none; } }
</style>
