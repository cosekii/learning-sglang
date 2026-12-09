<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { BENCH_SGLANG_COMMIT, BENCH_REQUEST_IDS, BENCH_Y_INPUT_TOTAL, BENCH_REPORTED_OUTPUT_TOTAL, BENCH_RETURNED_TOKEN_TOTAL, BENCH_WARMUP_OUTPUT_CAP, BENCH_WARMUP_OUTPUT_LEN, BENCH_WARMUP_INPUT_LEN, BENCH_WARMUP_TOTAL_TOKENS, BENCH_WARMUP_INCLUDED_REQUESTS, BENCH_WARMUP_INCLUDED_INPUT, BENCH_WARMUP_INCLUDED_OUTPUT, BENCH_WARMUP_INCLUDED_TOTAL } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  type Localized = { en: string; zh: string };
  const L = (en: string, zh: string): Localized => ({ en, zh });
  type StepSpec = {
    caption: string; captionZh: string; title: string; titleZh: string; mobileTitle: string; mobileTitleZh: string;
    subtitle: Localized; footnote: Localized; note: Localized; actions: readonly Localized[]; desktopH: number; phoneH: number;
  };
  const steps: StepSpec[] = [{
    caption: `Warmup reuses A with min(8, ${BENCH_WARMUP_OUTPUT_CAP}) = ${BENCH_WARMUP_OUTPUT_LEN}. Its ${BENCH_WARMUP_TOTAL_TOKENS} tokens stay outside the ${BENCH_RETURNED_TOKEN_TOTAL}-token report.`,
    captionZh: `warmup 复用 A，输出上限是 min(8, ${BENCH_WARMUP_OUTPUT_CAP}) = ${BENCH_WARMUP_OUTPUT_LEN}。它的 ${BENCH_WARMUP_TOTAL_TOKENS} 个 token 不进入 ${BENCH_RETURNED_TOKEN_TOTAL} token 的报告。`,
    title: 'Warmup runs before the report', titleZh: 'warmup 在报告之前运行',
    mobileTitle: 'Warmup stays outside', mobileTitleZh: 'warmup 不计入报告',
    subtitle: L('warmup = one practice request before measurement', 'warmup = 正式测量前的 1 个练习请求'),
    footnote: L('constructed responses only', '仅使用构造响应'),
    note: L('W copies A; it is not measured.', 'W 复制 A，不计入正式集合。'),
    desktopH: 600, phoneH: 340,
    actions: [
      L('W copies A: input 16, requested output 8.', 'W 复制 A：输入 16，申请输出 8。'),
      L(`W returns ${BENCH_WARMUP_TOTAL_TOKENS} tokens; it is excluded.`, `W 返回 ${BENCH_WARMUP_TOTAL_TOKENS} 个 token，被排除。`),
      L(`Four successes carry ${BENCH_RETURNED_TOKEN_TOTAL} returned tokens.`, `四个成功请求带 ${BENCH_RETURNED_TOKEN_TOTAL} 个返回 token。`),
      L(`Including W wrongly gives ${BENCH_WARMUP_INCLUDED_REQUESTS} requests and ${BENCH_WARMUP_INCLUDED_TOTAL} tokens.`, `错误计入 W 会得到 ${BENCH_WARMUP_INCLUDED_REQUESTS} 个请求和 ${BENCH_WARMUP_INCLUDED_TOTAL} 个 token。`),
    ],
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
  const PHASE_MS = 1400, REST_MS = 3000;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = steps[step].actions.length;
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
  const current = $derived(cur.actions[Math.min(phase, cur.actions.length - 1)]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  const warmupBox = $derived(phone ? { x: 12, y: 100, w: 276, h: 220 } : { x: 20, y: 100, w: 330, h: 290 });
  const reportBox = $derived(phone ? { x: 12, y: 340, w: 276, h: 180 } : { x: 370, y: 100, w: 330, h: 290 });
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.actions.length - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 230 : 640} y={10} />{/if}
      <text x={phone ? 14 : 20} y="32" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 14 : 20} y="56" class="label">{t(cur.subtitle.en, cur.subtitle.zh)}</text>
      <text x={phone ? 14 : 20} y="82" class="action">{t(current.en, current.zh)}</text>
      {#if step === 0}
        {#if phone}
          <rect x="12" y="96" width="276" height="90" rx="10" fill="var(--panel)" stroke="var(--gen)" />
          <text x="26" y="120" class="boxtitle">A → WARMUP W</text>
          <text x="26" y="143" class="mono">16 in · min(8, {BENCH_WARMUP_OUTPUT_CAP}) = {BENCH_WARMUP_OUTPUT_LEN}</text>
          <g data-warmup="W" data-state={phase >= 1 ? 'excluded' : 'waiting'}>
            {#if phase >= 1}
              <text x="26" y="172" class="total">W: 16 + 8 = 24 · {t('EXCLUDED', '排除')}</text>
            {:else}
              <text x="26" y="172" class="mono">W · {t('waiting', '等待')}</text>
            {/if}
          </g>
          <rect x="12" y="198" width="276" height="58" rx="10" fill="var(--panel)" stroke="var(--accent)" />
          <text x="26" y="220" class="boxtitle">{t('MEASURED A–D', '正式请求 A–D')}</text>
          <g data-report-account data-populated={phase >= 2}>
            {#if phase >= 2}
              <text x="26" y="245" class="total">4 / 4 · 64 + 24 = 88</text>
            {:else}
              <text x="26" y="245" class="mono">0 {t('responses', '个响应')}</text>
            {/if}
          </g>
          {#if phase >= 3}
            <rect x="12" y="264" width="276" height="34" rx="8" fill="var(--eos-soft)" stroke="var(--eos)" stroke-dasharray="4 3" data-counterfactual="warmup-included" />
            <text x="26" y="286" class="total">{t(`WRONG: ${BENCH_WARMUP_INCLUDED_REQUESTS} req · ${BENCH_WARMUP_INCLUDED_INPUT} + ${BENCH_WARMUP_INCLUDED_OUTPUT} = ${BENCH_WARMUP_INCLUDED_TOTAL}`, `错误：${BENCH_WARMUP_INCLUDED_REQUESTS} 请求 · ${BENCH_WARMUP_INCLUDED_INPUT} + ${BENCH_WARMUP_INCLUDED_OUTPUT} = ${BENCH_WARMUP_INCLUDED_TOTAL}`)}</text>
          {/if}
        {:else}
        <rect x={warmupBox.x} y={warmupBox.y} width={warmupBox.w} height={warmupBox.h} rx="12" fill="var(--panel)" stroke="var(--gen)" />
        <rect x={warmupBox.x + 14} y={warmupBox.y + 14} width="12" height="12" rx="2" fill="var(--gen)" />
        <text x={warmupBox.x + 34} y={warmupBox.y + 25} class="boxtitle">{t('FIRST ROW A → WARMUP W', '第一条数据行 A → warmup W')}</text>
        <text x={warmupBox.x + 16} y={warmupBox.y + 61} class="mono">A · input {BENCH_WARMUP_INPUT_LEN} · requested {BENCH_WARMUP_OUTPUT_LEN}</text>
        <text x={warmupBox.x + 16} y={warmupBox.y + 90} class="mono">min({BENCH_WARMUP_OUTPUT_LEN}, {BENCH_WARMUP_OUTPUT_CAP}) = {BENCH_WARMUP_OUTPUT_LEN}</text>
        <g data-warmup="W" data-state={phase >= 1 ? 'excluded' : 'waiting'}>
          <rect x={warmupBox.x + 14} y={warmupBox.y + 112} width={warmupBox.w - 28} height={phone ? 88 : 104} rx="9" fill={phase >= 1 ? 'var(--gen-soft)' : 'var(--bg)'} stroke="var(--gen)" stroke-dasharray={phase >= 1 ? undefined : '4 3'} />
          <text x={warmupBox.x + 28} y={warmupBox.y + 140} class="boxtitle">W · default warmup = 1</text>
          {#if phase >= 1}
            <text x={warmupBox.x + 28} y={warmupBox.y + 168} class="mono">{BENCH_WARMUP_INPUT_LEN} input + {BENCH_WARMUP_OUTPUT_LEN} output = {BENCH_WARMUP_TOTAL_TOKENS}</text>
            <text x={warmupBox.x + 28} y={warmupBox.y + 196} class="total" data-warmup-excluded="true">{t('EXCLUDED FROM MEASURED OUTPUTS', '不进入正式输出集合')}</text>
          {:else}
            <text x={warmupBox.x + 28} y={warmupBox.y + 174} class="mono">{t('waiting for its response', '等待 warmup 响应')}</text>
          {/if}
        </g>
        {#if !phone}
          <text x={warmupBox.x + 16} y={warmupBox.y + 254} class="small">{t('Warmup finishes before the measured clock starts.', 'warmup 结束后，正式计时时钟才开始。')}</text>
        {/if}

        <rect x={reportBox.x} y={reportBox.y} width={reportBox.w} height={reportBox.h} rx="12" fill="var(--panel)" stroke="var(--accent)" />
        <rect x={reportBox.x + 14} y={reportBox.y + 14} width="12" height="12" rx="2" fill="var(--accent)" />
        <text x={reportBox.x + 34} y={reportBox.y + 25} class="boxtitle">{t('MEASURED OUTPUTS', '正式输出集合')}</text>
        <text x={reportBox.x + 16} y={reportBox.y + 60} class="mono">{BENCH_REQUEST_IDS.join(' · ')}</text>
        <g data-report-account data-populated={phase >= 2}>
          {#if phase >= 2}
            <text x={reportBox.x + 16} y={reportBox.y + 96} class="total">4 / 4 {t('successful', '成功')}</text>
            <text x={reportBox.x + 16} y={reportBox.y + 127} class="mono">Σ input = {BENCH_Y_INPUT_TOTAL}</text>
            <text x={reportBox.x + 16} y={reportBox.y + 154} class="mono">Σ output = {BENCH_REPORTED_OUTPUT_TOTAL}</text>
            <text x={reportBox.x + 16} y={reportBox.y + (phone ? 174 : 184)} class="total" data-returned-total={BENCH_RETURNED_TOKEN_TOTAL}>Σ returned = {BENCH_RETURNED_TOKEN_TOTAL}</text>
          {:else}
            <text x={reportBox.x + 16} y={reportBox.y + 104} class="mono">0 {t('measured responses so far', '个正式响应')}</text>
          {/if}
        </g>
        {#if !phone}
          <text x={reportBox.x + 16} y={reportBox.y + 254} class="small">{t('W never enters this list or these sums.', 'W 不进入这个列表，也不进入这些求和。')}</text>
        {/if}

        {#if phase >= 3}
          <rect x="20" y={phone ? 540 : 430} width={W - 40} height={phone ? 100 : 108} rx="12" fill="var(--eos-soft)" stroke="var(--eos)" stroke-dasharray="5 3" data-counterfactual="warmup-included" />
          <text x="34" y={phone ? 566 : 456} class="boxtitle">{t('COUNTERFACTUAL · W WRONGLY INCLUDED', '反事实 · 错误地把 W 计入')}</text>
          <text x="34" y={phone ? 592 : 484} class="mono">{BENCH_WARMUP_INCLUDED_REQUESTS} requests · {BENCH_WARMUP_INCLUDED_INPUT} input + {BENCH_WARMUP_INCLUDED_OUTPUT} output</text>
          <text x="34" y={phone ? 618 : 512} class="total">= {BENCH_WARMUP_INCLUDED_TOTAL} tokens · {t(`not the ${BENCH_RETURNED_TOKEN_TOTAL}-token report`, `不是 ${BENCH_RETURNED_TOKEN_TOTAL} token 的报告`)}</text>
        {/if}
        {/if}
      {/if}
      {#if !phone}<text x={W / 2} y={H - 34} text-anchor="middle" class="note">{t(cur.note.en, cur.note.zh)}</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">SGLang {BENCH_SGLANG_COMMIT.slice(0, 7)} · {t(cur.footnote.en, cur.footnote.zh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 19px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .action { font-size: 14px; font-weight: 650; fill: var(--fg); }
  .boxtitle { font-size: 12px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .total { font-size: 13px; font-weight: 700; fill: var(--fg); }
  .note { font-size: 13px; fill: var(--fg); }
  @media (min-width: 601px) { .footnote { font-size: 12px; } }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small, .note { font-size: 11px; }
    .action, .boxtitle, .total { font-size: 11px; }
    .mono { font-size: 10px; }
  }
</style>
