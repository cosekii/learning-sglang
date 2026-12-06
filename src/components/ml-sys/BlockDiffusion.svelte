<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { DIFFUSION_COUNTS as C, DIFFUSION_EXAMPLE as D } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: `A fresh ${D.blockSize}-mask block takes ${C.selectionPasses} selection passes plus a final pass. That is ${C.forwards} forwards, not a timing result.`,
    captionZh: `新的 ${D.blockSize} 掩码块要做 ${C.selectionPasses} 次选择前向和 ${C.finalPasses} 次完成前向。共 ${C.forwards} 次前向，不是耗时。`,
    title: 'A block is not a one-pass shortcut', titleZh: '一个块不是一次前向就能算完',
    mobileTitle: '4 + 1 forwards', mobileTitleZh: '4 + 1 次前向',
    foot: 'LowConfidence · fresh block, all 4 positions masked · no CAP or threshold decoder.',
    footZh: 'LowConfidence · 四个位置全是掩码的新块 · 不用 CAP 或 threshold decoder。',
    mobileFoot: 'Fresh 4-mask block · call count, not time.', mobileFootZh: '四掩码新块 · 调用数，不是耗时。',
    phaseCount: 7, desktopH: 650, phoneH: 820,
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
  const PHASE_MS = 1100, REST_MS = 2800;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  const repeats = (index: number) => [0].includes(index);
  $effect(() => {
    const count = steps[step].phaseCount;
    const repeating = repeats(step);
    phase = 0;
    if (reduceMotion) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      timers.length = 0;
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      if (repeating) {
        const ms = count * PHASE_MS + REST_MS;
        timers.push(setTimeout(run, ms));
        nextLap(ms);
      }
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const cur = $derived(steps[step]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion && repeats(step)}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 30} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>

      {#if step === 0}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('1 selection pass = unmask 1 position', '每次选择前向揭开 1 个位置') : t('LowConfidence = unmask one position per selection pass', 'LowConfidence = 每次选择前向揭开一个位置')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{t('One more forward runs after the block is complete', '整个块完成后，还要再跑一次前向')}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--muted)">■</tspan> {t('masked input', '掩码输入')} <tspan fill="var(--gen)">■</tspan> {t('selection pass', '选择前向')}</text>
        {#each D.positions as index}
          {@const x = phone ? 30 + (index % 2) * 130 : 60 + index * 150}
          {@const y = phone ? 150 + Math.floor(index / 2) * 130 : 160}
          <rect data-mask-position={index} {x} {y} width={phone ? 110 : 120} height="86" rx="8" fill={phase >= index + 1 ? 'var(--gen-soft)' : 'var(--canvas)'} stroke={phase >= index + 1 ? 'var(--gen)' : 'var(--line)'} />
          <text x={x + (phone ? 55 : 60)} y={y + 35} text-anchor="middle" class="result">p{index}</text>
          <text x={x + (phone ? 55 : 60)} y={y + 64} text-anchor="middle" class="tiny">{phase >= index + 1 ? t(`pass ${index + 1}`, `第 ${index + 1} 次`) : 'mask_id'}</text>
        {/each}
        <g opacity={phase >= 5 ? 1 : 0} class="reveal">
          <rect data-final-forward x={phone ? 30 : 180} y={phone ? 440 : 340} width={phone ? 240 : 360} height="72" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={W / 2} y={phone ? 475 : 375} text-anchor="middle" class="small strong">{t('final forward · completed block', '最终前向 · 完整块')}</text>
          <text x={W / 2} y={phone ? 498 : 398} text-anchor="middle" class="tiny">{t('runs after every mask is replaced', '所有掩码都被替换后运行')}</text>
          <text data-forward-count x={W / 2} y={phone ? 565 : 470} text-anchor="middle" class="result">{C.selectionPasses} + {C.finalPasses} = {C.forwards} {t('forwards', '次前向')}</text>
        </g>
        <g opacity={phase >= 6 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 650 : 535} text-anchor="middle" class="small">{t('NEXT · masked input → attention → confidence', '接下来 · 掩码输入 → attention → 置信度')}</text>
          <text x={W / 2} y={phone ? 680 : 565} text-anchor="middle" class="small">{t('unmask → same KV slots → block commit', '揭开 → 同一组 KV 槽 → 提交整个块')}</text>
          <text x={W / 2} y={phone ? 730 : 605} text-anchor="middle" class="tiny">{t('First: put four masks after a cached prompt.', '先把四个掩码放到已缓存 prompt 后。')}</text>
        </g>
      {/if}

      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(cur.mobileFoot, cur.mobileFootZh) : t(cur.foot, cur.footZh)}</text>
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
  .reveal { transition: none; }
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
