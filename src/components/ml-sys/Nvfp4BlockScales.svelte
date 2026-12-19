<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { BLOCK_SCALE_K, BLOCK_SCALE_NVFP4_K_BLK, BLOCK_SCALE_SF_K, BLOCK_SCALE_BLOCKS, BLOCK_SCALE_PROBES } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  type Action = { en: string; zh: string; phoneEn: string; phoneZh: string };
  const blockActions: Action[] = [
    ...BLOCK_SCALE_PROBES.map((probe): Action => ({
      en: `k=${probe.k}: ${probe.k} // 16 = ${probe.sfk} with remainder ${probe.remainder}, so it joins sfk ${probe.sfk}.`,
      zh: `k=${probe.k}：${probe.k} // 16 = ${probe.sfk}，余 ${probe.remainder}，所以进入 sfk ${probe.sfk}。`,
      phoneEn: `k=${probe.k} → ${probe.k}//16=${probe.sfk} r${probe.remainder} → sfk ${probe.sfk}`,
      phoneZh: `k=${probe.k} → ${probe.k}//16=${probe.sfk} 余${probe.remainder} → sfk ${probe.sfk}`,
    })),
    {
      en: 'Each probe used k // 16 before joining its block. K=64 needs four blocks.',
      zh: '每个输入都先算 k // 16，再进入所在组。K=64 需要四组。',
      phoneEn: 'k // 16 places each input · K=64 → 4 blocks',
      phoneZh: 'k // 16 决定分组 · K=64 → 4 组',
    },
  ];
  const steps = [{
    caption: `NVFP4 shares one scale across 16 K values. K=${BLOCK_SCALE_K} therefore needs four scale blocks.`,
    captionZh: `NVFP4 每 16 个 K 值共用一个乘数。K=${BLOCK_SCALE_K} 因此分成 4 组。`,
    actions: blockActions, desktopH: 600, phoneH: 360,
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

  const PHASE_MS = 1400, REST_MS = 6000;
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
  const activeProbe = $derived(BLOCK_SCALE_PROBES[Math.min(phase, BLOCK_SCALE_PROBES.length - 1)]);
  const acceptedFor = (sfk: number) => BLOCK_SCALE_PROBES.slice(0, Math.min(phase + 1, BLOCK_SCALE_PROBES.length)).filter((probe) => probe.sfk === sfk);
  const blockState = (index: number) => phase < index ? 'waiting' : phase === index ? 'current' : 'complete';
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={FINAL_PHASE}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? captionZh : caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 230 : 650} y={8} />{/if}
      {#if step === 0}
        <text x={phone ? 8 : 20} y={phone ? 20 : 30} class="title">{phone ? t('K=64 inputs for one output cell', 'K=64：一个输出格的输入') : t('One output cell has 64 paired inputs (K=64)', '一个输出格有 64 对输入（K=64）')}</text>
        <text x={phone ? 8 : 20} y={phone ? 40 : 52} class="label">{phone ? t('NVFP4 = fewer bits · 16 values → 1 scale', 'NVFP4 = 更少 bit · 16 个值共用一个乘数') : t('NVFP4 stores values with fewer bits; every 16 share one scale factor.', 'NVFP4 用更少 bit 存值；每 16 个值共用一个 scale factor。')}</text>
        <text x={phone ? 8 : 20} y={phone ? 56 : 72} class="label">{phone ? t('scale factor = shared multiplier · scale block = its group', 'scale factor = 共用的乘数 · scale block = 这一组') : t('scale block = one group whose values use one shared multiplier', 'scale block = 里面的值共用一个乘数的一组')}</text>
        <text x={phone ? 8 : 20} y={phone ? 76 : 94} class="action">{actionText}</text>

        <g data-mech="k-probe" data-record="k-probe" data-state={phase === FINAL_PHASE ? 'complete' : 'current'} data-values={phase === FINAL_PHASE ? 'probe=complete;acceptedK=0,17,33,63' : `k=${activeProbe.k};quotient=${activeProbe.sfk};remainder=${activeProbe.remainder};sfk=${activeProbe.sfk}`}>
          <rect x={phone ? 8 : 20} y={phone ? 86 : 108} width={phone ? 284 : 680} height={phone ? 42 : 64} rx="8" fill={phase === FINAL_PHASE ? 'var(--panel)' : 'var(--accent-soft)'} stroke={phase === FINAL_PHASE ? 'var(--line)' : 'var(--accent)'} />
          {#if phase === FINAL_PHASE}
            <text x={phone ? 18 : 34} y={phone ? 102 : 130} class="boxtitle">k = 0, 17, 33, 63 → sfk = 0, 1, 2, 3</text>
            <text x={phone ? 18 : 34} y={phone ? 118 : 154} class="small">{t('Every input computed k // 16 before joining.', '每个输入都先算 k // 16，再入组。')}</text>
          {:else}
            <text x={phone ? 18 : 34} y={phone ? 102 : 130} class="boxtitle">{t(`input ${phase + 1} of 4 · k=${activeProbe.k} → sfk ${activeProbe.sfk}`, `输入 ${phase + 1}/4 · k=${activeProbe.k} → sfk ${activeProbe.sfk}`)}</text>
            <text x={phone ? 18 : 34} y={phone ? 118 : 154} class="mono">{phone ? `${activeProbe.k}//16=${activeProbe.sfk} ${t(`r${activeProbe.remainder}`, `余${activeProbe.remainder}`)} · // ${t('drops remainder', '丢余数')}` : `${activeProbe.k} // 16 = ${activeProbe.sfk} · ${t(`remainder ${activeProbe.remainder}`, `余 ${activeProbe.remainder}`)} · // ${t('drops the remainder', '丢掉余数')}`}</text>
          {/if}
        </g>

        {#each BLOCK_SCALE_BLOCKS as block, i}
          {@const accepted = acceptedFor(block.sfk)}
          {@const x = phone ? 8 : 20}
          {@const y = phone ? 132 + i * 39 : 180 + i * 68}
          <g data-mech="scale-blocks" data-record={`scale-block-${block.sfk}`} data-state={blockState(i)} data-values={`sfk=${block.sfk};k=${block.start}-${block.end};values=${block.size};acceptedK=${accepted.map((probe) => probe.k).join(',')}`} class:current-field={phase === i}>
            <rect x={x} y={y} width={phone ? 284 : 680} height={phone ? 32 : 56} rx="8" fill={phase === i ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === i ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase < i ? '4 4' : undefined} opacity={phase < i ? 0.45 : 1} />
            <text x={x + 10} y={y + (phone ? 11 : 18)} class="boxtitle">sfk {block.sfk} · k={block.start}{phone ? '–' : '…'}{block.end}</text>
            <text x={x + 10} y={y + (phone ? 27 : 44)} class="small">{accepted.length ? (phone ? `${accepted[0].k}//16=${accepted[0].sfk} ${t(`r${accepted[0].remainder}`, `余${accepted[0].remainder}`)}` : `${accepted[0].k} // 16 = ${accepted[0].sfk} · ${t(`remainder ${accepted[0].remainder}`, `余 ${accepted[0].remainder}`)}`) : t('waiting for an input', '等待输入')}</text>
          </g>
        {/each}

        {#if phase < FINAL_PHASE}
          <g data-mech="blue-key">
            <rect x={phone ? 230 : 600} y={phone ? 286 : 456} width={phone ? 9 : 12} height={phone ? 9 : 12} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={phone ? 245 : 618} y={phone ? 295 : 467} class="tag">{t('current group', '当前组')}</text>
          </g>
        {/if}
        <g data-mech="scale-count" data-state="complete" data-values={`SF_K=${BLOCK_SCALE_SF_K};formula=${BLOCK_SCALE_K}/${BLOCK_SCALE_NVFP4_K_BLK}=${BLOCK_SCALE_SF_K};scope=total`}>
          <text x={phone ? 8 : 20} y={phone ? 310 : 500} class="total">SF_K = {BLOCK_SCALE_K} ÷ {BLOCK_SCALE_NVFP4_K_BLK} = {BLOCK_SCALE_SF_K} · {t('total scale blocks', '总组数')}</text>
          {#if phase === FINAL_PHASE}
            <text x={phone ? 8 : 20} y={phone ? 332 : 534} class="action">{t("Next: what does one block's scale multiply?", '下一步：一组的乘数要乘哪些值？')}</text>
          {/if}
        </g>
        <text x={W / 2} y={H - 10} class="footnote" text-anchor="middle">{phone ? t('constructed · no GPU ran', '构造算例 · 未运行 GPU') : t('constructed K=64 example · no instruction or GPU ran', '构造 K=64 算例 · 未运行指令或 GPU')}</text>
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
    .canvas > svg { max-height: 330px; }
    .boxtitle, .mono, .tag, .small, .tiny, .footnote { font-size: 11px; }
    .title, .label { font-size: 11px; }
    .action { font-size: 11.5px; }
    .total { font-size: 12.5px; }
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
