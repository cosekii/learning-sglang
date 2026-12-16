<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    TCGEN05_M, TCGEN05_N, TCGEN05_K_SLICE,
    TCGEN05_OLD_D, TCGEN05_FIRST_A, TCGEN05_FIRST_B,
    TCGEN05_SECOND_A, TCGEN05_SECOND_B,
    TCGEN05_FIRST_PARTIAL, TCGEN05_SECOND_PARTIAL, TCGEN05_FINAL_D,
  } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  type Action = { en: string; zh: string; phoneEn: string; phoneZh: string };
  const accumulationActions: Action[] = [
    {
      en: `A K slice pairs ${TCGEN05_K_SLICE} A values with ${TCGEN05_K_SLICE} B values for one output.`,
      zh: `一段 K 把 ${TCGEN05_K_SLICE} 个 A 值和 ${TCGEN05_K_SLICE} 个 B 值配对，算一个输出。`,
      phoneEn: `1 K slice = ${TCGEN05_K_SLICE} A/B pairs`,
      phoneZh: `一段 K = ${TCGEN05_K_SLICE} 对 A/B`,
    },
    {
      en: `accum=0 writes ${TCGEN05_K_SLICE} × ${TCGEN05_FIRST_A} × ${TCGEN05_FIRST_B} = ${TCGEN05_FIRST_PARTIAL}; old D=${TCGEN05_OLD_D} is not added.`,
      zh: `accum=0 直接写入 ${TCGEN05_K_SLICE}×${TCGEN05_FIRST_A}×${TCGEN05_FIRST_B}=${TCGEN05_FIRST_PARTIAL}，不加旧值 ${TCGEN05_OLD_D}。`,
      phoneEn: `accum=0: D=${TCGEN05_FIRST_PARTIAL}, not ${TCGEN05_OLD_D}+${TCGEN05_FIRST_PARTIAL}`,
      phoneZh: `accum=0：写入 ${TCGEN05_FIRST_PARTIAL}，不加 ${TCGEN05_OLD_D}`,
    },
    {
      en: `The next K slice contributes ${TCGEN05_K_SLICE} × ${TCGEN05_SECOND_A} × ${TCGEN05_SECOND_B} = ${TCGEN05_SECOND_PARTIAL}.`,
      zh: `下一段 K 贡献 ${TCGEN05_K_SLICE}×${TCGEN05_SECOND_A}×${TCGEN05_SECOND_B}=${TCGEN05_SECOND_PARTIAL}。`,
      phoneEn: `slice 2 → ${TCGEN05_SECOND_PARTIAL}`,
      phoneZh: `第 2 段 → ${TCGEN05_SECOND_PARTIAL}`,
    },
    {
      en: `accum=1 updates the same cell: ${TCGEN05_FIRST_PARTIAL} + ${TCGEN05_SECOND_PARTIAL} = ${TCGEN05_FINAL_D}.`,
      zh: `accum=1 更新同一格：${TCGEN05_FIRST_PARTIAL}+${TCGEN05_SECOND_PARTIAL}=${TCGEN05_FINAL_D}。`,
      phoneEn: `accum=1: ${TCGEN05_FIRST_PARTIAL}+${TCGEN05_SECOND_PARTIAL}=${TCGEN05_FINAL_D}`,
      phoneZh: `accum=1：${TCGEN05_FIRST_PARTIAL}+${TCGEN05_SECOND_PARTIAL}=${TCGEN05_FINAL_D}`,
    },
    {
      en: `Stopping at ${TCGEN05_FIRST_PARTIAL} loses ${TCGEN05_SECOND_PARTIAL}; the last slice makes the result final.`,
      zh: `停在 ${TCGEN05_FIRST_PARTIAL} 会少 ${TCGEN05_SECOND_PARTIAL}；最后一段完成后才是最终结果。`,
      phoneEn: `final only after slice 2`,
      phoneZh: `第 2 段后才是最终结果`,
    },
  ];
  const steps = [{
    caption: `Two K slices update one TMEM tile. The first overwrites it; the second adds to it.`,
    captionZh: `两段 K 先后更新同一块 TMEM。第一段直接写入，第二段累加。`,
    actions: accumulationActions, desktopH: 600, phoneH: 330,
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

  const PHASE_MS = 1800, REST_MS = 6000;
  const cur = $derived(steps[step]);
  const FINAL_PHASE = $derived(cur.actions.length - 1);
  const caption = $derived(cur.caption);
  const captionZh = $derived(cur.captionZh);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = cur.actions.length;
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

  const current = $derived(cur.actions[Math.min(phase, FINAL_PHASE)]);
  const actionText = $derived(phone ? t(current.phoneEn, current.phoneZh) : t(current.en, current.zh));
  const accumulator = $derived([TCGEN05_OLD_D, TCGEN05_FIRST_PARTIAL, TCGEN05_FIRST_PARTIAL, TCGEN05_FINAL_D, TCGEN05_FINAL_D][Math.min(phase, 4)]);
  const sliceState = (index: number) => {
    if (index === 1) return phase === 0 ? 'current' : 'complete';
    return phase < 2 ? 'waiting' : phase === 2 ? 'current' : 'complete';
  };
  const accumulatorState = $derived(phase === 1 || phase === 3 ? 'current' : phase === 0 ? 'old' : 'held');
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={FINAL_PHASE}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? captionZh : caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 230 : 640} y={8} />{/if}
      {#if step === 0}
        <text x={phone ? 8 : 20} y={phone ? 18 : 30} class="title">{phone ? t('After slice 1: 32 ≠ 224 · 192 missing', '第 1 段后：32 ≠ 224 · 还缺 192') : t('After slice 1: arithmetic = 32 ≠ 224 · 192 missing', '第 1 段后的算术：32 ≠ 224 · 还缺 192')}</text>
        <text x={phone ? 8 : 20} y={phone ? 36 : 52} class="label">{t(`D: ${TCGEN05_M} × ${TCGEN05_N} result tile · one output cell`, `D：${TCGEN05_M} × ${TCGEN05_N} 结果 tile · 一个输出格`)}</text>
        <text x={phone ? 8 : 20} y={phone ? 58 : 76} class="action">{actionText}</text>
        <g data-mech="blue-key">
          <rect x={phone ? 252 : 560} y={phone ? 16 : 548} width={phone ? 8 : 12} height={phone ? 8 : 12} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 264 : 578} y={phone ? 24 : 559} class="tag">{t('current', '当前')}</text>
        </g>

        {#if !phone}
          <g data-mech="slice-1" data-state={sliceState(1)} data-values={`K=0...15;A=${TCGEN05_FIRST_A};B=${TCGEN05_FIRST_B};partial=${TCGEN05_FIRST_PARTIAL}`} class:current-field={phase === 0}>
            <rect x="20" y="104" width="270" height="126" rx="10" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 2 : 1} />
            <text x="36" y="130" class="boxtitle">{t('K SLICE 1 · k=0…15', '第 1 段 K · k=0…15')}</text>
            <text x="36" y="158" class="mono">A: sixteen {TCGEN05_FIRST_A}s · B: sixteen {TCGEN05_FIRST_B}s</text>
            <text x="36" y="184" class="small">{t('multiply each pair, then add all 16', '逐对相乘，再把 16 个乘积相加')}</text>
            <text x="36" y="210" class="total">{TCGEN05_K_SLICE} × {TCGEN05_FIRST_A} × {TCGEN05_FIRST_B} = {TCGEN05_FIRST_PARTIAL}</text>
          </g>
          <g data-mech="slice-2" data-state={sliceState(2)} data-values={`K=16...31;A=${TCGEN05_SECOND_A};B=${TCGEN05_SECOND_B};partial=${TCGEN05_SECOND_PARTIAL}`} class:current-field={phase === 2}>
            <rect x="20" y="248" width="270" height="126" rx="10" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 2 : 1} />
            <text x="36" y="274" class="boxtitle">{t('K SLICE 2 · k=16…31', '第 2 段 K · k=16…31')}</text>
            <text x="36" y="302" class="mono">A: sixteen {TCGEN05_SECOND_A}s · B: sixteen {TCGEN05_SECOND_B}s</text>
            <text x="36" y="328" class="small">{t('same D cell · new partial', '同一个 D 格，新的部分积')}</text>
            <text x="36" y="354" class="total">{TCGEN05_K_SLICE} × {TCGEN05_SECOND_A} × {TCGEN05_SECOND_B} = {TCGEN05_SECOND_PARTIAL}</text>
          </g>

          <g data-mech="accumulator" data-state={accumulatorState} data-values={`D=${accumulator};TMEM;same-cell`} class:current-field={phase === 1 || phase === 3}>
            <rect x="310" y="104" width="180" height="270" rx="10" fill={phase === 1 || phase === 3 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 1 || phase === 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 || phase === 3 ? 2 : 1} />
            <text x="326" y="130" class="boxtitle">TMEM · {t('one D cell', '一个 D 格')}</text>
            <text x="326" y="156" class="small">D: {TCGEN05_M} × {TCGEN05_N} tile</text>
            <text x="326" y="178" class="small">{t('tile = a block of results', 'tile = 一块结果')}</text>
            <text x="400" y="232" class="total" text-anchor="middle">D = {accumulator}</text>
            <text x="400" y="264" class="small" text-anchor="middle">{phase === 0 ? t('old value', '旧值') : phase === 1 ? t('overwritten', '直接写入') : phase === 2 ? t('held for the next slice', '等待下一段') : t('both slices included', '两段都已计入')}</text>
            <text x="400" y="300" class="mono" text-anchor="middle">{phase === 0 ? 'accum=?' : phase === 1 ? 'accum=0' : phase === 2 ? 'next: accum=1' : 'accum=1'}</text>
            <text x="400" y="338" class="small" text-anchor="middle">{t('TMEM = on-chip storage', 'TMEM = 芯片内存储')}</text>
            <text x="400" y="358" class="small" text-anchor="middle">{t('for the running result', '保存累计结果')}</text>
          </g>

          <g data-mech="account" data-state={phase === FINAL_PHASE ? 'complete' : 'building'} data-values={`${TCGEN05_FIRST_PARTIAL}+${TCGEN05_SECOND_PARTIAL}=${TCGEN05_FINAL_D}`}>
            <rect x="510" y="104" width="190" height="270" rx="10" fill="var(--panel)" stroke="var(--line)" />
            <text x="526" y="130" class="boxtitle">{t('ARITHMETIC ACCOUNT', '算术账')}</text>
            <text x="526" y="160" class="small">D⁽⁰⁾ = {TCGEN05_OLD_D}</text>
            {#if phase >= 1}
              <text x="526" y="188" class="small">P₁ = {TCGEN05_FIRST_PARTIAL}</text>
              <text x="526" y="214" class="small">accum=0 → D⁽¹⁾ = {TCGEN05_FIRST_PARTIAL}</text>
            {/if}
            {#if phase >= 2}<text x="526" y="246" class="small">P₂ = {TCGEN05_SECOND_PARTIAL}</text>{/if}
            {#if phase >= 3}
              <text x="526" y="274" class="small">accum=1</text>
              <text x="526" y="306" class="total">D⁽²⁾ = {TCGEN05_FIRST_PARTIAL} + {TCGEN05_SECOND_PARTIAL}</text>
              <text x="526" y="334" class="total">= {TCGEN05_FINAL_D}</text>
            {/if}
          </g>

          <g data-mech="closing" data-state={phase === FINAL_PHASE ? 'current' : 'waiting'} data-values={`after-slice-1=${TCGEN05_FIRST_PARTIAL};not-added=${TCGEN05_SECOND_PARTIAL};final=${TCGEN05_FINAL_D}`} class:current-field={phase === FINAL_PHASE}>
            {#if phase === FINAL_PHASE}
              <rect x="20" y="410" width="680" height="116" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="360" y="444" class="total" text-anchor="middle">{t('Arithmetic after slice 1: 32 · slice 2 not yet added: 192', '第 1 段后的算术：32 · 第 2 段尚未加入：192')}</text>
              <text x="360" y="478" class="total" text-anchor="middle">{TCGEN05_FIRST_PARTIAL} + {TCGEN05_SECOND_PARTIAL} = {TCGEN05_FINAL_D}</text>
              <text x="360" y="504" class="small" text-anchor="middle">{t('This is an arithmetic account; the next slide covers safe consumption.', '这里只记算术；下一步讲消费者何时能安全读取。')}</text>
            {/if}
          </g>
        {:else}
          <g data-mech="slice-1" data-state={sliceState(1)} data-values={`K=0...15;A=${TCGEN05_FIRST_A};B=${TCGEN05_FIRST_B};partial=${TCGEN05_FIRST_PARTIAL}`} class:current-field={phase === 0}>
            <rect x="6" y="66" width="140" height="82" rx="8" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 2 : 1} />
            <text x="14" y="84" class="boxtitle">{t('SLICE 1 · k=0…15', '第 1 段 · k=0…15')}</text>
            <text x="14" y="102" class="small">A:16×{TCGEN05_FIRST_A} · B:16×{TCGEN05_FIRST_B}</text>
            <text x="14" y="120" class="small">{t('pair, multiply, add', '逐对相乘再相加')}</text>
            <text x="14" y="140" class="total">{TCGEN05_K_SLICE}×{TCGEN05_FIRST_A}×{TCGEN05_FIRST_B}={TCGEN05_FIRST_PARTIAL}</text>
          </g>
          <g data-mech="slice-2" data-state={sliceState(2)} data-values={`K=16...31;A=${TCGEN05_SECOND_A};B=${TCGEN05_SECOND_B};partial=${TCGEN05_SECOND_PARTIAL}`} class:current-field={phase === 2}>
            <rect x="154" y="66" width="140" height="82" rx="8" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 2 : 1} />
            <text x="162" y="84" class="boxtitle">{t('SLICE 2 · k=16…31', '第 2 段 · k=16…31')}</text>
            <text x="162" y="102" class="small">A:16×{TCGEN05_SECOND_A} · B:16×{TCGEN05_SECOND_B}</text>
            <text x="162" y="120" class="small">{t('same D cell', '同一个 D 格')}</text>
            <text x="162" y="140" class="total">{TCGEN05_K_SLICE}×{TCGEN05_SECOND_A}×{TCGEN05_SECOND_B}={TCGEN05_SECOND_PARTIAL}</text>
          </g>
          <g data-mech="accumulator" data-state={accumulatorState} data-values={`D=${accumulator};TMEM;same-cell`} class:current-field={phase === 1 || phase === 3}>
            <rect x="6" y="154" width="288" height="62" rx="8" fill={phase === 1 || phase === 3 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 1 || phase === 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 || phase === 3 ? 2 : 1} />
            <text x="14" y="172" class="boxtitle">{t('TMEM = on-chip result storage', 'TMEM = 芯片内结果存储')}</text>
            <text x="14" y="194" class="mono">D = {accumulator}</text>
            <text x="176" y="194" class="small">D:{TCGEN05_M}×{TCGEN05_N} tile</text>
            <text x="14" y="208" class="small">{phase === 0 ? `accum=? · ${t('old value', '旧值')}` : phase === 1 ? `accum=0 · ${t('overwritten', '直接写入')}` : phase === 2 ? t('held for slice 2', '等待第 2 段') : `accum=1 · ${t('both slices', '两段计入')}`}</text>
            <text x="176" y="208" class="small">{t('tile = result block', 'tile = 结果块')}</text>
          </g>
          <g data-mech="account" data-state={phase === FINAL_PHASE ? 'complete' : 'building'} data-values={`${TCGEN05_FIRST_PARTIAL}+${TCGEN05_SECOND_PARTIAL}=${TCGEN05_FINAL_D}`}>
            <rect x="6" y="222" width="288" height="82" rx="8" fill="var(--panel)" stroke="var(--line)" />
            <text x="14" y="240" class="boxtitle">{t('ARITHMETIC ACCOUNT', '算术账')}</text>
            <text x="14" y="260" class="small">D⁽⁰⁾={TCGEN05_OLD_D}</text>
            {#if phase === 1}<text x="14" y="280" class="small">accum=0 → D⁽¹⁾={TCGEN05_FIRST_PARTIAL}</text>{/if}
            {#if phase >= 2}<text x="14" y="280" class="small">accum=0→{TCGEN05_FIRST_PARTIAL} · P₂={TCGEN05_SECOND_PARTIAL}</text>{/if}
            {#if phase >= 3}<text x="14" y="298" class="total">D⁽²⁾={TCGEN05_FINAL_D} · {TCGEN05_FIRST_PARTIAL}+{TCGEN05_SECOND_PARTIAL}</text>{/if}
          </g>
          <g data-mech="closing" data-state={phase === FINAL_PHASE ? 'current' : 'waiting'} data-values={`after-slice-1=${TCGEN05_FIRST_PARTIAL};not-added=${TCGEN05_SECOND_PARTIAL};final=${TCGEN05_FINAL_D}`} class:current-field={phase === FINAL_PHASE}>
            {#if phase === FINAL_PHASE}<rect x="6" y="222" width="288" height="82" rx="8" fill="none" stroke="var(--accent)" stroke-width="2" />{/if}
          </g>
        {/if}
        <text x={W / 2} y={H - 10} class="footnote" text-anchor="middle">{phone ? t('constructed 2×16-wide K · no GPU ran', '构造两段 16 宽 K · 未运行 GPU') : t('two constructed 16-wide K slices · no instruction, kernel or GPU ran', '构造的两段 16 宽 K · 未运行指令、kernel 或 GPU')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} {caption} {captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  @media (min-width: 601px) {
    .mono, .boxtitle, .tag, .footnote { font-size: 12px; }
  }
  @media (max-width: 600px) {
    .canvas > svg { max-height: 400px; }
    .boxtitle, .mono, .tag, .small, .footnote { font-size: 10px; }
    .title, .label { font-size: 10.5px; }
    .action { font-size: 11px; }
    .total { font-size: 12px; }
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
