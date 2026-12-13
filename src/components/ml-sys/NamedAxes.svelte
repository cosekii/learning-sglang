<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import NamedTmem from './NamedTmem.svelte';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  type Localized = { en: string; phoneEn?: string; zh: string; phoneZh?: string };
  const tmemActions: Localized[] = [
    { en: 'Ch. 43 used one linear slot. TMEM needs two directions.', phoneEn: 'TMEM needs two directions, not one slot.', zh: 'TMEM 要两个方向，不是一个线性格号。', phoneZh: 'TMEM 要两个方向。' },
    { en: 'TMEM has 128 lane rows and up to 512 32-bit columns.', phoneEn: '128 lane rows · up to 512 32-bit columns', zh: 'TMEM 有 128 个 lane 行，最多 512 个 32-bit 列。', phoneZh: '128 行，≤512 个 32-bit 列。' },
    { en: 'The accumulator holds matrix results: 128 lanes × 256 columns.', phoneEn: 'Accumulator = matrix-result storage · 128×256', zh: 'accumulator 存矩阵结果，占 128 × 256 格。', phoneZh: '结果存储占 128 × 256 格。' },
    { en: 'Linear memory maps row 2, column 3 to 2×16+3=35@m.', phoneEn: 'Linear: row 2, column 3 → 35@m', zh: '线性内存把第 2 行第 3 列算成 35@m。', phoneZh: '线性内存：第 2 行第 3 列 → 35@m。' },
    { en: 'TMEM returns two coordinates: 2@TLane and 3@TCol, not integer 35.', phoneEn: 'TMEM: 2@TLane + 3@TCol, not 35', zh: 'TMEM 返回两个坐标：2@TLane 和 3@TCol，不是整数 35。', phoneZh: 'TMEM：2@TLane＋3@TCol，不是 35。' },
    { en: 'Next: why does cell 43 need lane ID and fragment slot?', phoneEn: 'Next: why does cell 43 need both?', zh: '下一步：格子 43 为什么需要 lane ID 和 fragment slot？', phoneZh: '下一步：格子 43 为什么要两个坐标？' },
  ];
  const steps = [
    { caption: 'TMEM uses lane and column coordinates. One linear address cannot name both.', captionZh: 'TMEM 用 lane 和 column 两个坐标。一个整数不能同时表示它们。', actions: tmemActions, desktopH: 580, phoneH: 400 },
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

  const PHASE_MS = 1400, REST_MS = 6000;
  const cur = $derived(steps[step]);
  const FINAL_PHASE = $derived(cur.actions.length - 1);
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

  const caption = $derived(cur.caption);
  const captionZh = $derived(cur.captionZh);
  const current = $derived(cur.actions[Math.min(phase, FINAL_PHASE)]);
  const actionText = $derived(phone && (current.phoneEn || current.phoneZh) ? t(current.phoneEn ?? current.en, current.phoneZh ?? current.zh) : t(current.en, current.zh));
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={FINAL_PHASE}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? captionZh : caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 12 : 10} />{/if}
      <NamedTmem {phone} {phase} action={actionText} />
    </svg>
  </div>
  <StepControls {step} total={steps.length} {caption} {captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  @media (max-width: 600px) {
    .canvas > svg { max-height: 336px; }
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
