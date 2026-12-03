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
  const T = N.OVER_SAMPLE;
  const steps = [{
    caption: 'Six requests finish at different times. A four-result target arrives before the slowest two finish.',
    captionZh: '6 个请求先后完成。4 份结果的目标先于最慢两个请求达成。',
    title: 'Four results versus waiting for all six', titleZh: '只要 4 份结果与等待全部 6 份',
    mobileTitle: '4 results · or wait for all 6', mobileTitleZh: '4 份结果 · 或等待全部 6 份',
    foot: 'Constructed seconds · target time is not total runtime.', footZh: '构造秒数 · 达到目标的时刻不是总运行时间。',
    mobileFoot: 'Constructed seconds · runtime not measured.', mobileFootZh: '构造秒数 · 未测总运行时间。',
    phaseCount: 4, desktopH: 600, phoneH: 750,
  }, {
    caption: 'The experiment starts six request tasks and one monitor. The target is int(6 × 0.8) = 4.',
    captionZh: '实验启动 6 个请求任务和 1 个监控任务。目标是 int(6 × 0.8) = 4。',
    title: 'Start six tasks and one monitor', titleZh: '启动 6 个任务和 1 个监控',
    mobileTitle: '6 request tasks + 1 monitor', mobileTitleZh: '6 个请求任务 + 1 个监控',
    foot: 'OVER_SAMPLE_RATE = 0.8 is constructed · pinned default is 1.', footZh: 'OVER_SAMPLE_RATE = 0.8 是构造值 · 固定源码默认是 1。',
    mobileFoot: 'Constructed rate 0.8 · pinned default 1.', mobileFootZh: '构造比率 0.8 · 固定默认 1。',
    phaseCount: 4, desktopH: 650, phoneH: 870,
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
  const barX = $derived(phone ? 55 : 110);
  const timeScale = $derived(phone ? 24 : 55);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 30} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
        <text x={phone ? 18 : 30} y="60" class="label">{t('Each bar ends when that request finishes.', '每条横线的右端就是该请求的完成时刻。')}</text>
        {#each T.requestIds as id, i}
          {@const y = (phone ? 96 : 96) + i * (phone ? 48 : 43)}
          {@const shownAt = i < T.target ? 1 : 2}
          <text x={phone ? 18 : 30} y={y + 4} class="small strong">{id}</text>
          <rect data-request-bar={id} x={barX} y={y - 16} width={phase >= shownAt ? T.completionS[i] * timeScale : 0} height="26" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
          {#if phase >= shownAt}
            <text data-request-time={id} x={barX + T.completionS[i] * timeScale + 7} y={y + 4} class="tiny">{T.completionS[i]} s</text>
          {:else}
            <text data-request-time={id} x={barX + 7} y={y + 4} class="tiny">{t('running', '运行中')}</text>
          {/if}
        {/each}
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <rect x={phone ? 20 : 30} y={phone ? 420 : 390} width={phone ? 260 : 315} height="108" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 34 : 46} y={phone ? 450 : 420} class="small strong">{t('TARGET 4', '目标 4 份')}</text>
          <text x={phone ? 34 : 46} y={phone ? 480 : 450} class="result">{T.targetTimeS} s</text>
          <text x={phone ? 34 : 46} y={phone ? 508 : 480} class="tiny">{t(`count check at ${T.monitorPollS} s · repeats every 0.1 s`, `检查数量：${T.monitorPollS} 秒 · 每 0.1 秒一次`)}</text>
          <rect x={phone ? 20 : 375} y={phone ? 550 : 390} width={phone ? 260 : 315} height="108" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x={phone ? 34 : 391} y={phone ? 580 : 420} class="small strong">{t('WAIT FOR ALL 6', '等待全部 6 份')}</text>
          <text x={phone ? 34 : 391} y={phone ? 610 : 450} class="result">{T.lastTimeS} s</text>
          <text x={phone ? 34 : 391} y={phone ? 638 : 480} class="tiny">{t('the slowest two must finish', '最慢两个请求也必须完成')}</text>
          <text x={W / 2} y={phone ? 704 : 548} text-anchor="middle" class="small strong">{t('Next: who watches the count and stops the rest?', '下一步：谁盯着数量并停掉其余请求？')}</text>
        </g>
      {/if}
      {#if step === 1}
        <text x={phone ? 18 : 30} y="58" class="label">{t('task = one request\'s work from start to finish', 'task = 一个请求从启动到结束的工作')}</text>
        <text x={phone ? 18 : 30} y={phone ? 80 : 82} class="tiny">{t('monitor = watches how many tasks have finished', 'monitor = 盯着已经结束的 task 数量')}</text>
        <rect x={phone ? 20 : 190} y={phone ? 102 : 100} width={phone ? 260 : 340} height="68" rx="11" fill="var(--panel)" stroke="var(--line)" />
        <text x={W / 2} y={phone ? 132 : 130} text-anchor="middle" class="small strong">target_completion</text>
        <text x={W / 2} y={phone ? 156 : 154} text-anchor="middle" class="result">int(6 × {T.rate}) = {T.target}</text>
        {#each T.requestIds as id, i}
          {@const x = phone ? 20 : 30 + (i % 2) * 345}
          {@const y = phone ? 194 + i * 82 : 198 + Math.floor(i / 2) * 92}
          <rect {x} {y} width={phone ? 260 : 315} height={phone ? 64 : 70} rx="9" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          {#if i === 0}<rect x={x + 14} y={y + 13} width="13" height="13" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />{/if}
          <text x={x + (i === 0 ? 35 : 14)} y={y + 26} class="small strong">task {id}</text>
          <text data-task-status={id} x={x + (phone ? 246 : 301)} y={y + 26} text-anchor="end" class="tiny">{phase >= 1 ? t('running', '运行中') : t('waiting', '等待启动')}</text>
          <text x={x + 14} y={y + (phone ? 50 : 52)} class="tiny">{t('one request', '一个请求')}</text>
        {/each}
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <rect x={phone ? 20 : 190} y={phone ? 700 : 488} width={phone ? 260 : 340} height="72" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
          <rect x={W / 2 - 91} y={phone ? 714 : 502} width="13" height="13" rx="3" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={W / 2 + 10} y={phone ? 730 : 518} text-anchor="middle" class="small strong">monitor_task</text>
          <text x={W / 2} y={phone ? 754 : 542} text-anchor="middle" class="tiny">{t('watch completed_count', '盯着 completed_count')}</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 804 : 590} text-anchor="middle" class="result">6 tasks + 1 monitor · count 0 / {T.target}</text>
          <text x={W / 2} y={phone ? 830 : 616} text-anchor="middle" class="small strong">{t('Next: how does the count change without conflicts?', '下一步：数量怎样更新而不互相冲突？')}</text>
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
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  .reveal { transition: opacity 400ms; }
  @media (min-width: 601px) {
    .footnote { font-size: 13px; }
    .viz[data-animation-step="1"] .tiny { font-size: 13px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .result { font-size: 13px; }
  }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
