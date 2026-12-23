<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    DRAMA3_DEFAULT_STAGES,
    DRAMA3_FP8_ENGINE_WEIGHT_GB,
    DRAMA3_INT4_ENGINE_WEIGHT_GB,
    DRAMA3_WEIGHT_BAR_SCALE_GB,
    DRAMA3_WEIGHT_SAVING_GB,
    DRAMA3_WEIGHT_SAVING_PERCENT,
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
    caption: 'Int4 cuts engine weights from 37.0 to 20.8 GB. The request crosses three stages.',
    captionZh: 'int4 把引擎权重从 37.0 降到 20.8 GB。请求经过三个阶段变成声音。',
    title: 'LESS WEIGHT MEMORY · THREE STAGES',
    titleZh: '更少权重显存 · 三个阶段',
    phoneTitle: '20.8 GB · 3 STAGES',
    phoneTitleZh: '20.8 GB · 三个阶段',
    phases: ['fp8', 'int4', 'saving', 'preprocessing', 'engine', 'vocoder', 'question'],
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
  const H = $derived(phone ? 480 : 500);
  const weightWidth = (gb: number) => (phone ? 190 : 400) * gb / DRAMA3_WEIGHT_BAR_SCALE_GB;
  const stageNotes = [
    { en: 'prepare text + references', zh: '准备文本和参考声音' },
    { en: 'make new audio frames', zh: '生成新的声音帧' },
    { en: 'turn frames into sound', zh: '把声音帧变成声音' },
  ] as const;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} data-scene={cur.scene}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      <text x={phone ? 18 : 30} y={phone ? 18 : 32} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <rect x={phone ? 18 : 30} y={phone ? 30 : 46} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 34 : 46} y={phone ? 40 : 58} class="small strong">{t('BLUE = new · public weight costs', '蓝色 = 本相新内容 · 公开权重数据')}</text>

      <g data-weight="fp8" style={phase === 0 ? 'color: var(--accent)' : ''}>
        <text x={phone ? 18 : 42} y={phone ? 68 : 90} class="small strong" fill={phase === 0 ? 'var(--accent)' : 'var(--fg)'}>FP8 · {t('engine weights', '引擎权重')}</text>
        <rect x={phone ? 18 : 42} y={phone ? 80 : 104} width={weightWidth(DRAMA3_FP8_ENGINE_WEIGHT_GB)} height="28" rx="5" fill="var(--accent-soft)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} style="transition: width 500ms" />
        <text x={phone ? 218 : 458} y={phone ? 99 : 124} class="result">{DRAMA3_FP8_ENGINE_WEIGHT_GB.toFixed(1)} GB</text>
      </g>
      <g data-weight="int4" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 400ms">
        <text x={phone ? 18 : 42} y={phone ? 136 : 164} class="small strong" fill={phase === 1 ? 'var(--accent)' : 'var(--fg)'}>int4 · {t('engine weights', '引擎权重')}</text>
        <rect x={phone ? 18 : 42} y={phone ? 148 : 178} width={weightWidth(DRAMA3_INT4_ENGINE_WEIGHT_GB)} height="28" rx="5" fill="var(--accent-soft)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} style="transition: width 500ms" />
        <text x={phone ? 218 : 458} y={phone ? 167 : 198} class="result">{DRAMA3_INT4_ENGINE_WEIGHT_GB.toFixed(1)} GB</text>
      </g>
      <g data-weight-saving opacity={phase >= 2 ? 1 : 0} style="transition: opacity 400ms">
        {#if phone}
          <text x="18" y="202" class="result" fill="var(--accent)">{DRAMA3_WEIGHT_SAVING_GB.toFixed(1)} GB {t('less', '更少')}</text>
          <text x="18" y="222" class="code">37.0−20.8=16.2 · 16.2÷37.0={DRAMA3_WEIGHT_SAVING_PERCENT.toFixed(1)}%</text>
        {:else}
          <rect x="520" y="76" width="160" height="126" rx="8" fill="var(--bg)" stroke="var(--accent)" />
          <text x="600" y="110" text-anchor="middle" class="result" fill="var(--accent)">−{DRAMA3_WEIGHT_SAVING_GB.toFixed(1)} GB</text>
          <text x="600" y="140" text-anchor="middle" class="result">−{DRAMA3_WEIGHT_SAVING_PERCENT.toFixed(1)}%</text>
          <text x="600" y="170" text-anchor="middle" class="code">37.0−20.8</text>
        {/if}
      </g>

      <text x={phone ? 18 : 42} y={phone ? 240 : 266} class="code">/v1/audio/speech · {t('one request', '一个请求')}</text>
      {#each DRAMA3_DEFAULT_STAGES as stage, i}
        {@const reveal = phase >= 3 + i}
        {@const active = phase === 3 + i}
        {#if phone}
          <g data-stage={stage} opacity={reveal ? 1 : 0} style="transition: opacity 400ms">
            <rect x="38" y={254 + i * 56} width="224" height="42" rx="7" fill="var(--bg)" stroke={active ? 'var(--accent)' : 'var(--line)'} />
            <text x="150" y={273 + i * 56} text-anchor="middle" class="small strong" fill={active ? 'var(--accent)' : 'var(--fg)'}>{stage}</text>
            <text x="150" y={289 + i * 56} text-anchor="middle" class="tiny">{t(stageNotes[i].en, stageNotes[i].zh)} · GPU 0</text>
            {#if i > 0}<path d={`M150 ${246 + i * 56} V${252 + i * 56}`} stroke="var(--accent)" stroke-width="2" />{/if}
          </g>
        {:else}
          <g data-stage={stage} opacity={reveal ? 1 : 0} style="transition: opacity 400ms">
            <rect x={42 + i * 223} y="286" width="190" height="104" rx="8" fill="var(--bg)" stroke={active ? 'var(--accent)' : 'var(--line)'} />
            <text x={137 + i * 223} y="318" text-anchor="middle" class="small strong" fill={active ? 'var(--accent)' : 'var(--fg)'}>{stage}</text>
            <text x={137 + i * 223} y="346" text-anchor="middle" class="tiny">{t(stageNotes[i].en, stageNotes[i].zh)}</text>
            <text x={137 + i * 223} y="372" text-anchor="middle" class="code">GPU 0</text>
            {#if i > 0}<path d={`M${9 + i * 223} 338 H${39 + i * 223}`} stroke="var(--accent)" stroke-width="2" />{/if}
          </g>
        {/if}
      {/each}
      <text data-route-output x={phone ? 150 : 583} y={phone ? 438 : 420} text-anchor="middle" class="code" opacity={phase >= 5 ? 1 : 0}>{t('PCM / WAV to the caller', 'PCM / WAV 交给调用方')}</text>
      <text data-opening-question x={W / 2} y={phone ? 456 : 452} text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0} style={phase === 6 ? 'fill: var(--accent); transition: opacity 400ms' : 'transition: opacity 400ms'}>{t('Next: which speaker tag passes?', '下一问：哪个 speaker tag 能通过？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'int4 keeps some parts in bf16' : 'int4 quantizes listed modules; the rest stay in bf16 · no fit claim', phone ? 'int4 仍有部分权重使用 bf16' : 'int4 只量化列出的模块，其余仍为 bf16 · 不据此保证能装下')}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => { phase = 0; step = s; }} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .tiny { font-size: 11px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 13px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .footnote { font-size: 12px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .tiny { font-size: 10px; }
    .result { font-size: 11px; }
    .code { font-size: 10px; }
    .footnote { font-size: 11px; }
    :global(.viz > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 3); }
    :global(.viz > .controls .buttons) { max-width: calc(100% - 1px); }
  }
</style>
