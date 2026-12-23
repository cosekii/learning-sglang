<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { VOXCPM_CAP_FIXTURES, VOXCPM_DEFAULT_MAX_NEW_TOKENS, VOXCPM_MOTIVATION_EXTRA_PATCHES } from '../../omni/numbers';

  type Scene = 'budget';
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
    scene: 'budget',
    caption: 'Two limits cap the patches. The smaller one wins.',
    captionZh: '生成数量有两个上限。较小的那个生效。',
    title: 'THE SMALLER PATCH LIMIT WINS',
    titleZh: '较小的 patch 上限生效',
    phoneTitle: 'MIN WINS',
    phoneTitleZh: '较小上限',
    phases: ['rule', '681-input', '681-bound', '681-cap', '682-input', '682-bound', '682-cap', 'large-input', 'large-bound', 'large-cap', 'small-input', 'small-bound', 'small-cap', 'question'],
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
  const H = $derived(phone ? 344 : 500);
  const budgetRowStates = $derived(VOXCPM_CAP_FIXTURES.map((_, i) => cur.scene !== 'budget' ? 0 : phase >= 3 + i * 3 ? 3 : phase >= 2 + i * 3 ? 2 : phase >= 1 + i * 3 ? 1 : 0));
  const activeBudgetRow = $derived(cur.scene === 'budget' && phase >= 1 && phase <= 12 ? Math.floor((phase - 1) / 3) : -1);
  const capReveal = $derived(budgetRowStates.filter((state) => state === 3).length);
  const visibleCaps = $derived(VOXCPM_CAP_FIXTURES.filter((_, i) => budgetRowStates[i] === 3).map((fixture) => fixture.cap));
  const lastCap = $derived(capReveal ? VOXCPM_CAP_FIXTURES[capReveal - 1].cap : 0);
  const budgetQuestion = $derived(cur.scene === 'budget' && phase >= 13);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}
      data-scene={cur.scene} data-cap-reveal={capReveal} data-visible-caps={visibleCaps.join(',')} data-last-cap={lastCap}
      data-budget-states={budgetRowStates.join(',')} data-active-budget-row={activeBudgetRow}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      <text x={phone ? 18 : 30} y={phone ? 18 : 32} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>

      {#if cur.scene === 'budget'}
      <rect data-budget-swatch x={phone ? 18 : 30} y={phone ? 30 : 46} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" opacity={activeBudgetRow >= 0 ? 1 : 0} />
      <text data-budget-legend-label x={phone ? 34 : 46} y={phone ? 40 : 58} class="small strong">{activeBudgetRow >= 0 ? t('BLUE = evaluating this row', '蓝框 = 正在计算这一行') : t(phone ? 'PUBLIC EXAMPLE · direct inputs' : 'PUBLIC EXAMPLE · direct target-token inputs', phone ? '公开例子 · 直接输入' : '公开例子 · 直接输入目标 token 数')}</text>
      <g data-budget-rule>
        <rect x={phone ? 18 : 30} y={phone ? 50 : 76} width={phone ? 264 : 660} height={phone ? 78 : 118} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 42} y={phone ? 65 : 98} class="result">cap = min(request, 6T + 10)</text>
        <text x={phone ? 28 : 42} y={phone ? 79 : 116} class="code">T = {t('target text tokens', '目标文本 token 数')}</text>
        <text x={phone ? 28 : 42} y={phone ? 93 : 134} class="code">request default = {VOXCPM_DEFAULT_MAX_NEW_TOKENS.toLocaleString('en-US')} patches</text>
        <text x={phone ? 28 : 42} y={phone ? 107 : 152} class="code">T=682 · 5,000→4,102 · {VOXCPM_MOTIVATION_EXTRA_PATCHES} {t('not generated', '个不生成')}</text>
        <text x={phone ? 28 : 42} y={phone ? 121 : 170} class="small">{t('1 step → patch numbers → decoder → sound', '一步模型 → patch 数字 → 声音解码器 → 声音')}</text>
      </g>

      {#each VOXCPM_CAP_FIXTURES as fixture, i}
        <g data-cap-row={i} opacity={budgetRowStates[i] > 0 ? 1 : 0} style="transition: opacity 350ms">
          <rect x={phone ? 18 : 30} y={phone ? 136 + i * 34 : 202 + i * 56} width={phone ? 264 : 660} height={phone ? 28 : 48} rx="7" fill={activeBudgetRow === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={activeBudgetRow === i ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? 28 : 42} y={phone ? 147 + i * 34 : 222 + i * 56} class="code">T={fixture.targetTokens} · request={fixture.requestLabel}</text>
          <text x={phone ? 28 : 42} y={phone ? 160 + i * 34 : 241 + i * 56} class="code" opacity={budgetRowStates[i] >= 2 ? 1 : 0}>6T+10={fixture.relativeBound.toLocaleString('en-US')}</text>
          <text x={phone ? 272 : 678} y={phone ? 160 + i * 34 : 241 + i * 56} text-anchor="end" class="result" opacity={budgetRowStates[i] >= 3 ? 1 : 0}>cap={fixture.cap.toLocaleString('en-US')}</text>
        </g>
      {/each}

      <text x={W / 2} y={phone ? 288 : 444} text-anchor="middle" class="result" opacity={budgetQuestion ? 1 : 0}>{t(phone ? 'Which model versions decode' : 'Which model versions decode these patches into sound?', phone ? '哪些模型版本把这些' : '哪些模型版本把这些 patch 解码成声音？')}</text>
      {#if phone}<text x={W / 2} y="303" text-anchor="middle" class="result" opacity={budgetQuestion ? 1 : 0}>{t('these patches into sound?', 'patch 解码成声音？')}</text>{/if}
      <text x={W / 2} y={phone ? 319 : H - 26} text-anchor="middle" class="footnote">{t(phone ? 'patch ≠ text token · patch ≠ one PCM sample' : 'one acoustic patch is not a text token or one PCM sample', phone ? 'patch ≠ 文本 token · patch ≠ 单个 PCM 采样' : '一个 acoustic patch 不是文本 token 或单个 PCM 采样')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('patch duration is not fixed', 'patch 的时长不固定')}</text>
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
    :global(.viz > .controls .buttons) { max-width: calc(100% - 1px); }
  }
</style>
