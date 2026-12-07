<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { DUO_SHORT_PROMPT_K, DUO_LONG_PROMPT_K, DUO_SHORT_TOKENS, DUO_LONG_TOKENS, DUO_SHORT_SCORE_PAIRS, DUO_LONG_SCORE_PAIRS, DUO_LENGTH_RATIO, DUO_SCORE_PAIR_RATIO } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const fmt = (n: number) => n.toLocaleString('en-US');
  const steps = [{
    caption: 'Full attention compares every token with every token. Growing 2k to 128k tokens creates 4,096 times as many score pairs.',
    captionZh: '全注意力让每个 token 与所有 token 配对。长度从 2k 到 128k，分数对数量变为 4,096 倍。',
    title: 'Full attention at 2k and 128k', titleZh: '2k 到 128k 的全注意力',
    mobileTitle: '2k → 128k · full attention', mobileTitleZh: '2k → 128k · 全注意力',
    footSource: 'Source: sglang/light-duoattention/light-duoattention.md:7 · k = 1,024 tokens.',
    footSourceZh: '来源：sglang/light-duoattention/light-duoattention.md 第 7 行 · k = 1,024 个 token。',
    footScope: 'Full n × n pair model · no FLOP, time or memory claim.',
    footScopeZh: '按完整 n × n 分数对计数 · 不推断 FLOP、耗时或显存。',
    mobileFootSource: 'Source: light-duoattention.md:7 · k = 1,024',
    mobileFootSourceZh: '来源：light-duoattention.md 第 7 行 · k = 1,024',
    mobileFootScope: 'Pair counts only · no time or memory claim',
    mobileFootScopeZh: '只数分数对 · 不推断耗时或显存',
    phaseCount: 4, desktopH: 660, phoneH: 830,
  }];
  const panels = [
    { k: DUO_SHORT_PROMPT_K, tokens: DUO_SHORT_TOKENS, pairs: DUO_SHORT_SCORE_PAIRS },
    { k: DUO_LONG_PROMPT_K, tokens: DUO_LONG_TOKENS, pairs: DUO_LONG_SCORE_PAIRS },
  ];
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
  const PHASE_MS = 1200, REST_MS = 2800;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = steps[step].phaseCount;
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
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  const scale = $derived(phone ? 1.2 : 2);
  const side = (k: number) => k * scale;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 30} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('Every query pairs with every key.', '每个 query 与每个 key 配对。') : t('Full attention pairs every query token with every key token.', '全注意力让每个 query token 与每个 key token 配对。')}</text>
      <text x={phone ? 18 : 30} y="86" class="small">{t('One query-key comparison is one score pair.', '一次 query-key 比较就是一个分数对。')}</text>
      <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('token axis', 'token 轴')} <tspan fill="var(--gen)">■</tspan> {phone ? t('score-pair area · same scale', '分数对面积 · 同比例') : t('score-pair area · same scale in both panels', '分数对面积 · 两图同比例')}</text>

      {#each panels as item, panel}
        {@const x = phone ? 18 : 30 + panel * 345}
        {@const y = phone ? 130 + panel * 280 : 130}
        {@const gy = y + (phone ? 62 : 82)}
        {@const sidePx = side(item.k)}
        <rect {x} {y} width={phone ? 264 : 315} height={phone ? 255 : 400} rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x={x + 20} y={y + 28} class="tiny strong">{item.k}k {t('TOKENS · ONE ATTENTION HEAD', '个 token · 一个 attention head')}</text>
        <text x={x + 20} y={y + 50} class="tiny">n = {item.k}k = {item.k} × 1,024 = {fmt(item.tokens)} {t('tokens', '个 token')}</text>
        <line x1={x + 20} y1={gy} x2={x + 20 + sidePx} y2={gy} stroke="var(--accent)" stroke-width="3" />
        {#if !phone}
          <text x={x + 20} y={gy - 10} class="tiny">{phase >= 1 ? t('keys → · queries ↓ · n each', 'keys → · queries ↓ · 各 n 个') : t('n key tokens →', 'n 个 key token →')}</text>
        {/if}
        <line x1={x + 20} y1={gy} x2={x + 20} y2={gy + sidePx} stroke="var(--accent)" stroke-width="3" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms" />
        <rect data-score-grid={item.k} data-side={sidePx} x={x + 20} y={gy} width={sidePx} height={sidePx}
          fill={phase >= 2 ? 'var(--gen)' : 'var(--bg)'} stroke="var(--gen)" stroke-width="1.5"
          opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms, fill 300ms" />
        <text x={x + 20} y={y + (phone ? 229 : 355)} class="small" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">{phone ? t('queries × keys', 'query × key') : t('score pairs', '分数对')} = n × n = n²</text>
        <text x={x + 20} y={y + (phone ? 247 : 382)} class="tiny" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">{fmt(item.tokens)} × {fmt(item.tokens)} = {fmt(item.pairs)}</text>
      {/each}

      <text x={W / 2} y={phone ? 700 : 550} text-anchor="middle" class="result" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">{fmt(DUO_LONG_TOKENS)} ÷ {fmt(DUO_SHORT_TOKENS)} = {DUO_LENGTH_RATIO}× {t('tokens', '个 token')}</text>
      <text x={W / 2} y={phone ? 726 : 578} text-anchor="middle" class="result" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">{DUO_LENGTH_RATIO} × {DUO_LENGTH_RATIO} = {fmt(DUO_SCORE_PAIR_RATIO)}× {t('score pairs', '分数对')}</text>
      {#if phone}
        <text x={W / 2} y="756" text-anchor="middle" class="small strong" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">{t('Could different attention heads', '不同的 attention head')}</text>
        <text x={W / 2} y="778" text-anchor="middle" class="small strong" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">{t('need different amounts of context?', '需要不同长度的上下文吗？')}</text>
      {:else}
        <text x={W / 2} y="612" text-anchor="middle" class="small strong" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">{t('Could different attention heads need different amounts of context?', '不同的 attention head 需要不同长度的上下文吗？')}</text>
      {/if}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t(cur.mobileFootSource, cur.mobileFootSourceZh) : t(cur.footSource, cur.footSourceZh)}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(cur.mobileFootScope, cur.mobileFootScopeZh) : t(cur.footScope, cur.footScopeZh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 19px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .tiny { font-size: 12px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .result { font-family: var(--mono); font-size: 17px; font-weight: 650; fill: var(--fg); }
  @media (min-width: 601px) {
    .footnote { font-size: 12px; }
    figure[data-animation-step] :is(.label, .tiny, .small, .footnote) { font-size: 14px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 11px; }
    .tiny { font-size: 11px; }
    .result { font-size: 13px; }
  }
</style>
