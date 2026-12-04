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
  const T = N.CONSTRAINT_DECODING;
  const steps = [{
    caption: 'Two of three model answers break the JSON parser. The program needs a fixed structure.',
    captionZh: '3 个模型回答有 2 个过不了 JSON parser。程序需要固定结构。',
    title: 'Two answers a program cannot read', titleZh: '程序读不了的两个回答',
    mobileTitle: '2 answers the parser rejects', mobileTitleZh: 'parser 拒绝的 2 个回答',
    foot: 'Constructed outputs · not a model failure-rate measurement.', footZh: '构造输出 · 不是模型失败率实测。',
    mobileFoot: 'Constructed outputs · not a measured rate.', mobileFootZh: '构造输出 · 不是实测比率。',
    phaseCount: 5, desktopH: 660, phoneH: 820,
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
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 30} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
        <text x={phone ? 18 : 30} y={phone ? 54 : 58} class="label">{phone ? t('JSON = named fields · parser = reader', 'JSON = 命名字段 · parser = 读取程序') : t('JSON = text with named fields · parser = the program reading it', 'JSON = 带命名字段的文本 · parser = 读取它的程序')}</text>
        {#each [
          { text: '{"ok":true}', note: 'target structure', noteZh: '目标结构', at: 1, ok: true },
          { text: '{"ok":tru}', note: 'tru is not JSON', noteZh: 'tru 不是 JSON', at: 2, ok: false },
          { text: '{"ok":true} sure!', note: 'extra prose after JSON', noteZh: 'JSON 后多了普通文字', at: 3, ok: false },
        ] as item, i}
          {@const y = phone ? 120 + i * 170 : 110 + i * 140}
          <rect data-output-card={i} x={phone ? 20 : 60} {y} width={phone ? 260 : 600} height={phone ? 130 : 110} rx="11" fill={phase >= item.at ? item.ok ? 'var(--accent-soft)' : 'var(--bg)' : 'var(--panel)'} stroke={phase >= item.at ? item.ok ? 'var(--accent)' : 'var(--eos)' : 'var(--line)'} />
          <text x={phone ? 36 : 82} y={y + 40} class="code">{item.text}</text>
          <text x={phone ? 36 : 82} y={y + 70} class="tiny">{t(item.note, item.noteZh)}</text>
          <text data-output-status={i} x={phone ? 36 : 82} y={y + (phone ? 106 : 94)} class="small strong">{phase >= item.at ? item.ok ? t('PARSER · accept', 'parser · 接受') : t('PARSER · reject', 'parser · 拒绝') : t('waiting for parser', '等待 parser 检查')}</text>
        {/each}
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 652 : 548} text-anchor="middle" class="result">{t(`${T.invalidExamples} of ${T.totalExamples} outputs fail the parser`, `3 个输出有 ${T.invalidExamples} 个被 parser 拒绝`)}</text>
          <text x={W / 2} y={phone ? 704 : 598} text-anchor="middle" class="small strong">{t('Next: how can decoding reject an invalid token first?', '下一步：怎样在解码时先拒绝不合法 token？')}</text>
        </g>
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
  .tiny { font-size: 12px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .code { font-family: var(--mono); font-size: 18px; font-weight: 650; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 16px; font-weight: 650; fill: var(--fg); }
  .reveal { transition: opacity 400ms; }
  @media (min-width: 601px) { .footnote { font-size: 13px; } }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .code { font-size: 16px; }
    .result { font-size: 13px; }
  }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
