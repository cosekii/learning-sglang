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
    TCGEN05_ISSUING_THREADS, TCGEN05_MBARRIER_COUNT, TCGEN05_LD_WAITS,
    WGMMA_WARPGROUP_WARPS, WGMMA_WARP_THREADS, WGMMA_WARPGROUP_THREADS,
    TCGEN05_MAP_M, TCGEN05_MAP_N, TCGEN05_MAP_ODD_M,
    TCGEN05_CG1_M64_GROUP, TCGEN05_CG1_M64_ROW, TCGEN05_CG1_M64_START, TCGEN05_CG1_M64_LANE,
    TCGEN05_CG2_M256_LOCAL, TCGEN05_CG2_M256_ODD_LOCAL,
    TCGEN05_CG2_M128_LOCAL, TCGEN05_CG2_M128_N_HALF, TCGEN05_CG2_M128_LANE, TCGEN05_CG2_M128_COL,
    TCGEN05_LOCAL_B_N, TCGEN05_WARPX4_SIZE, TCGEN05_WARPX4_STARTS, TCGEN05_WARPX4_COUNT,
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
  const completionActions: Action[] = [
    {
      en: `${WGMMA_WARPGROUP_THREADS} WGMMA threads work together. One elected thread issues this whole tile.`,
      zh: `${WGMMA_WARPGROUP_THREADS} 个线程一起执行 WGMMA。这里一个当选线程发起整个 tile。`,
      phoneEn: `WGMMA ${WGMMA_WARPGROUP_THREADS} → 1 elected · whole tile`,
      phoneZh: `WGMMA ${WGMMA_WARPGROUP_THREADS} 线程 → 1 个当选线程`,
    },
    {
      en: 'The same thread commits. An mbarrier now tracks the asynchronous MMA.',
      zh: '同一线程执行 commit，mbarrier 开始跟踪这次异步 MMA。',
      phoneEn: 'commit → mbarrier tracks the MMA',
      phoneZh: 'commit → mbarrier 跟踪 MMA',
    },
    {
      en: `Hardware finishes D=${TCGEN05_FINAL_D} and signals completion through the mbarrier.`,
      zh: `硬件完成 D=${TCGEN05_FINAL_D}，通过 mbarrier 发出完成信号。`,
      phoneEn: `D=${TCGEN05_FINAL_D} done → mbarrier signal`,
      phoneZh: `D=${TCGEN05_FINAL_D} 完成 → mbarrier 信号`,
    },
    {
      en: 'The consumer waits, then fences that completion before any TMEM load.',
      zh: '消费者先等待，再用 fence 把完成通知排在 TMEM 读取前。',
      phoneEn: 'wait + fence → allow tcgen05.ld',
      phoneZh: '等待 + fence → 允许 tcgen05.ld',
    },
    {
      en: 'tcgen05.ld starts. Its destination registers still need wait::ld.',
      zh: 'tcgen05.ld 开始，目的地 register 仍需 wait::ld。',
      phoneEn: 'load running · registers not ready',
      phoneZh: '装入中 · register 未就绪',
    },
    {
      en: `The load wait completes. Output may read D=${TCGEN05_FINAL_D} from registers.`,
      zh: `装入等待完成，输出可以读取 register 中的 D=${TCGEN05_FINAL_D}。`,
      phoneEn: `wait::ld done · output reads ${TCGEN05_FINAL_D}`,
      phoneZh: `wait::ld 完成 · 输出读取 ${TCGEN05_FINAL_D}`,
    },
  ];
  const mappingActions: Action[] = [
    {
      en: 'cta_group::1, M=128: logical row m becomes TLane m in the current CTA.',
      zh: 'cta_group::1、M=128：逻辑行 m 直接成为当前 CTA 的 TLane m。',
      phoneEn: '::1 M=128 · current CTA · lane = m',
      phoneZh: '::1 M=128 · 当前 CTA · lane = m',
    },
    {
      en: 'M=64 uses four 16-row groups. Their lane regions start 32 lanes apart.',
      zh: 'M=64 分成四个 16 行组，每组所在的 lane 区域相隔 32 行。',
      phoneEn: 'M=64 · 16-row groups · lane stride 32',
      phoneZh: 'M=64 · 每组 16 行 · lane 间距 32',
    },
    {
      en: 'cta_group::2, M=256: rows 0–127 go to the even CTA; 128–255 go to the odd CTA.',
      zh: 'cta_group::2、M=256：行 0–127 归偶数 CTA，行 128–255 归奇数 CTA。',
      phoneEn: '::2 M=256 · split rows at 128',
      phoneZh: '::2 M=256 · 在行 128 处分组',
    },
    {
      en: 'cta_group::2, M=128: split M at 64 and fold N=16 into two halves of 8.',
      zh: 'cta_group::2、M=128：M 在 64 处分组，N=16 折成两个 8 列半区。',
      phoneEn: '::2 M=128 · split M at 64 · fold N at 8',
      phoneZh: '::2 M=128 · M 在 64 分组 · N 在 8 折叠',
    },
    {
      en: `The same C[${TCGEN05_MAP_M},${TCGEN05_MAP_N}] now has four checkable TMEM addresses.`,
      zh: `同一个 C[${TCGEN05_MAP_M},${TCGEN05_MAP_N}]，现在得到四个可验算的 TMEM 地址。`,
      phoneEn: 'Same cell · four addresses · one lane ruler',
      phoneZh: '同一格 · 四个地址 · 同一把 lane 尺',
    },
  ];
  const scaleActions: Action[] = [
    {
      en: `C[${TCGEN05_MAP_M},${TCGEN05_MAP_N}] and C[${TCGEN05_MAP_ODD_M},${TCGEN05_MAP_N}] need A-row and B-column multipliers.`,
      zh: `两个输出格都要按 A 行和 B 列找到乘数。`,
      phoneEn: 'both: SFB[11,sfk] + own-row SFA',
      phoneZh: '两者：SFB[11,sfk] + 本行 SFA',
    },
    {
      en: 'TMA fills each local SMEM. A and B can go straight to the pair MMA.',
      zh: 'TMA 把输入搬入本地 SMEM，A、B 可直接进入 pair MMA。',
      phoneEn: 'TMA → local SMEM · A,B direct',
      phoneZh: 'TMA → 本地 SMEM · A、B 直接读',
    },
    {
      en: `SFA follows M. warpx4 repeats each local half in ${TCGEN05_WARPX4_COUNT} 32-lane regions.`,
      zh: `SFA 按 M 分开，warpx4 把每半份复制到 ${TCGEN05_WARPX4_COUNT} 个 32-lane 区。`,
      phoneEn: `SFA split by M · ${TCGEN05_WARPX4_COUNT} lane regions each`,
      phoneZh: `SFA 按 M 分开 · 各复制到 ${TCGEN05_WARPX4_COUNT} 区`,
    },
    {
      en: `SFB multicast = full copies to both SMEMs. warpx4 then fills ${TCGEN05_WARPX4_COUNT} TMEM regions.`,
      zh: `SFB 组播＝完整复制到两个 SMEM，warpx4 再填 ${TCGEN05_WARPX4_COUNT} 个 TMEM 区。`,
      phoneEn: `SFB full to both SMEMs · ${TCGEN05_WARPX4_COUNT} TMEM regions`,
      phoneZh: `SFB 完整到两个 SMEM · ${TCGEN05_WARPX4_COUNT} 个 TMEM 区`,
    },
    {
      en: 'The copies complete in order. One pair MMA reads A, complete B, SFA and SFB.',
      zh: '复制按序完成后，一个 pair MMA 读取 A、完整 B、SFA 和 SFB。',
      phoneEn: 'copy done + ordered → pair MMA reads',
      phoneZh: '复制完成并排序 → pair MMA 读取',
    },
    {
      en: "SFA is split by rows; SFB is full in both. Step 2's waits still govern output.",
      zh: 'SFA 按行分开，SFB 两边完整；输出仍遵守第 2 步等待。',
      phoneEn: `SFA split · SFB full ×2 · both ×${TCGEN05_WARPX4_COUNT} · Step 2 waits`,
      phoneZh: `SFA 分开 · SFB 完整 ×2 · 两者 ×${TCGEN05_WARPX4_COUNT} · 第 2 步等待`,
    },
  ];
  const steps = [{
    caption: `Two K slices update one TMEM tile. The first overwrites it; the second adds to it.`,
    captionZh: `两段 K 先后更新同一块 TMEM。第一段直接写入，第二段累加。`,
    actions: accumulationActions, desktopH: 600, phoneH: 330,
  }, {
    caption: `WGMMA's ${WGMMA_WARPGROUP_THREADS}-thread warpgroup executes together. Here, one elected thread issues the tile, and completion checks make ${TCGEN05_FINAL_D} safe to read.`,
    captionZh: `第 47 章第 4 步的 ${WGMMA_WARPGROUP_THREADS} 线程 warpgroup 一起执行 WGMMA。这里一个当选线程发起 tile，完成检查通过后才能读取 ${TCGEN05_FINAL_D}。`,
    actions: completionActions, desktopH: 600, phoneH: 330,
  }, {
    caption: `cta_group chooses one CTA or a pair. These four maps place C[${TCGEN05_MAP_M},${TCGEN05_MAP_N}] differently.`,
    captionZh: `cta_group 选择一个 CTA 或一对 CTA。这四种映射把 C[${TCGEN05_MAP_M},${TCGEN05_MAP_N}] 放在不同位置。`,
    actions: mappingActions, desktopH: 600, phoneH: 330,
  }, {
    caption: 'SFA follows the A rows split across the CTA pair. Both CTAs keep the full SFB.',
    captionZh: 'SFA 跟着 A 行分到两个 CTA。两个 CTA 都保留完整的 SFB。',
    actions: scaleActions, desktopH: 600, phoneH: 350,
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
  const completionState = (index: number) => phase < index ? 'waiting' : phase === index ? 'current' : 'complete';
  const mappingState = (index: number) => phase < index ? 'waiting' : phase === index ? 'current' : 'complete';
  const laneX = (lane: number) => (phone ? 210 : 510) + (lane / 127) * (phone ? 72 : 150);
  const scaleCtas = [
    { id: 'even', rowStart: 0, cellM: TCGEN05_MAP_M },
    { id: 'odd', rowStart: TCGEN05_M, cellM: TCGEN05_MAP_ODD_M },
  ];
  const scaleRows = (start: number) => `${start}–${start + TCGEN05_M - 1}`;
  const scaleN = `0–${TCGEN05_N - 1}`;
  const scalePartition = (start: number) => `${start}–${start + TCGEN05_WARPX4_SIZE - 1}`;
  const scaleNeedValues = scaleCtas.map((cta) => `${cta.id}:C=${cta.cellM},${TCGEN05_MAP_N};SFA=${cta.cellM},sfk;SFB=${TCGEN05_MAP_N},sfk`).join('|');
  const scaleInputValues = scaleCtas.map((cta) => `${cta.id}:A=${scaleRows(cta.rowStart)};B=local ${TCGEN05_LOCAL_B_N} of ${TCGEN05_N};SFA=${scaleRows(cta.rowStart)},sfk;SFB=${scaleN},sfk;at=SMEM`).join('|');
  const scaleSfaValues = scaleCtas.map((cta) => `${cta.id}:SFA=${scaleRows(cta.rowStart)},sfk;from=SMEM;to=TMEM;partitions=0-31|32-63|64-95|96-127;copies=${TCGEN05_WARPX4_COUNT}`).join('|');
  const scaleSfbValues = scaleCtas.map((cta) => `${cta.id}:SFB=${scaleN},sfk;from=SMEM;to=TMEM;partitions=0-31|32-63|64-95|96-127;copies=${TCGEN05_WARPX4_COUNT}`).join('|');
</script>

<figure class="viz" class:block-scaled={step === 3} data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={FINAL_PHASE}>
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
              <text x="360" y="504" class="small" text-anchor="middle">{t('Next · who issues the tile, and when is 224 safe to read?', '下一步 · 谁发起整个 tile，何时才能安全读取 224？')}</text>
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
      {:else if step === 1}
        <text x={phone ? 8 : 20} y={phone ? 18 : 30} class="title">{phone ? t('Issue → completion → output', '发起 → 完成 → 输出') : t('One issuer, then a safe path to output', '一个发起者，再到安全输出')}</text>
        <text x={phone ? 8 : 20} y={phone ? 34 : 52} class="label">{phone ? t('elected = chosen worker · async = finish later', '当选 = 选出的计算单元 · async = 稍后完成') : t('elected thread = one chosen worker · async = start now, finish later', '当选线程 = 选出的一个计算单元 · async = 现在开始，稍后完成')}</text>
        <text x={phone ? 8 : 20} y={phone ? 52 : 76} class="action">{actionText}</text>
        <g data-mech="blue-key">
          <rect x={phone ? 8 : 560} y={phone ? 274 : 548} width={phone ? 10 : 12} height={phone ? 10 : 12} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 24 : 578} y={phone ? 285 : 559} class="tag">{t('blue = current', '蓝色 = 当前')}</text>
        </g>

        {#if !phone}
          <g data-mech="issue" data-state={completionState(0)} data-values={`wgmmaWarps=${WGMMA_WARPGROUP_WARPS};wgmmaThreadsPerWarp=${WGMMA_WARP_THREADS};wgmmaThreads=${WGMMA_WARPGROUP_THREADS};wgmmaScope=warpgroup;threads=${TCGEN05_ISSUING_THREADS};issue=single-thread;execution=hardware-full-tile;tile=whole;async=start now,finish later`} class:current-field={phase === 0}>
            <rect x="20" y="104" width="208" height="178" rx="10" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
            <text x="36" y="130" class="boxtitle">1 · ISSUE</text>
            <text x="36" y="158" class="tiny">WGMMA · {WGMMA_WARPGROUP_WARPS}×{WGMMA_WARP_THREADS}={WGMMA_WARPGROUP_THREADS}</text>
            <text x="36" y="184" class="tiny">{TCGEN05_ISSUING_THREADS} {t('elected', '个当选线程')} · tcgen05.mma</text>
            <text x="36" y="210" class="small">{t('hardware runs the whole tile', '硬件计算整个 tile')}</text>
            <text x="36" y="236" class="tag">{t('others: no duplicate MMA issue', '其他线程：不重复发起 MMA')}</text>
            <text x="36" y="262" class="tag">{t('async = start now, finish later', 'async = 现在开始，稍后完成')}</text>
          </g>
          <g data-mech="commit" data-state={completionState(1)} data-values={`sameThread=true;mbarrier=${TCGEN05_MBARRIER_COUNT};tracks=async MMA;complete=false`} class:current-field={phase === 1}>
            <rect x="256" y="104" width="208" height="178" rx="10" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="272" y="130" class="boxtitle">2 · COMMIT</text>
            {#if phase >= 1}
              <text x="272" y="158" class="small">same thread · tcgen05.commit</text>
              <text x="272" y="184" class="small">{t('mbarrier tracks the MMA', 'mbarrier 跟踪这次 MMA')}</text>
              <text x="272" y="210" class="small">commit ≠ complete</text>
            {:else}
              <text x="272" y="170" class="small">{t('waiting for the issue', '等待发起')}</text>
            {/if}
            <text x="272" y="252" class="tag">{TCGEN05_MBARRIER_COUNT} {t('mbarrier = completion tracker', '个 mbarrier = 完成跟踪器')}</text>
          </g>
          <g data-mech="mma-complete" data-state={completionState(2)} data-values={`D=${TCGEN05_FINAL_D};at=TMEM;signal=mbarrier`} class:current-field={phase === 2}>
            <rect x="492" y="104" width="208" height="178" rx="10" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
            <text x="508" y="130" class="boxtitle">3 · MMA COMPLETE</text>
            {#if phase >= 2}
              <text x="508" y="162" class="total">D={TCGEN05_FINAL_D}</text>
              <text x="508" y="190" class="small">{t('in TMEM', '在 TMEM 中')}</text>
              <text x="508" y="218" class="small">{t('hardware signals mbarrier', '硬件通过 mbarrier 发出信号')}</text>
            {:else}
              <text x="508" y="170" class="small">{t('D · not ready', 'D · 未准备好')}</text>
              <text x="508" y="198" class="small">{t('MMA still running', 'MMA 仍在运行')}</text>
            {/if}
            <text x="508" y="252" class="tag">{t('the arithmetic from Step 1', '第 1 步的算术结果')}</text>
          </g>
          <g data-mech="consumer-gate" data-state={completionState(3)} data-values="wait=done;fence=after_thread_sync;next=tcgen05.ld" class:current-field={phase === 3}>
            <rect x="20" y="310" width="208" height="178" rx="10" fill={phase === 3 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} />
            <text x="36" y="336" class="boxtitle">4 · CONSUMER GATE</text>
            {#if phase >= 3}
              <text x="36" y="364" class="small">{t('mbarrier wait done', 'mbarrier 等待完成')}</text>
              <text x="36" y="390" class="tiny">tcgen05.fence::</text>
              <text x="36" y="410" class="tiny">after_thread_sync</text>
              <text x="36" y="436" class="small">{t('completion → TMEM access', '完成通知 → TMEM 访问')}</text>
            {:else}
              <text x="36" y="376" class="small">{t('consumer waits', '消费者等待')}</text>
              <text x="36" y="404" class="small">{t('no TMEM load yet', '尚不读取 TMEM')}</text>
            {/if}
            <text x="36" y="460" class="tag">{t('then tcgen05.ld may start', '随后 tcgen05.ld 才能开始')}</text>
          </g>
          <g data-mech="register-load" data-state={completionState(4)} data-values={`D=${TCGEN05_FINAL_D};from=TMEM;to=registers;wait=tcgen05.wait::ld`} class:current-field={phase === 4}>
            <rect x="256" y="310" width="208" height="178" rx="10" fill={phase === 4 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
            <text x="272" y="336" class="boxtitle">5 · REGISTER LOAD</text>
            {#if phase >= 4}
              <text x="272" y="364" class="small">tcgen05.ld</text>
              <text x="272" y="392" class="small">TMEM → registers</text>
              <text x="272" y="420" class="small">{phase === 4 ? t('load running', '装入中') : t('load complete', '装入完成')}</text>
            {:else}
              <text x="272" y="376" class="small">{t('load blocked', '装入未开始')}</text>
            {/if}
            <text x="272" y="460" class="tag">tcgen05.wait::ld · {TCGEN05_LD_WAITS} wait</text>
          </g>
          <g data-mech="output" data-state={completionState(5)} data-values={`D=${TCGEN05_FINAL_D};at=registers;consumer=output`} class:current-field={phase === 5}>
            <rect x="492" y="310" width="208" height="178" rx="10" fill={phase === 5 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 5 ? 'var(--accent)' : 'var(--line)'} />
            <text x="508" y="336" class="boxtitle">6 · OUTPUT</text>
            {#if phase >= 5}
              <text x="508" y="368" class="total">D={TCGEN05_FINAL_D}</text>
              <text x="508" y="396" class="small">{t('in registers', '在 register 中')}</text>
              <text x="508" y="424" class="small">{t('output may read', '输出可以读取')}</text>
            {:else}
              <text x="508" y="376" class="small">{t('output blocked', '输出未开始')}</text>
              <text x="508" y="404" class="small">{t('registers not usable', 'register 尚不能使用')}</text>
            {/if}
            <text x="508" y="460" class="tag">{t('same value, safe consumer', '同一个值，安全的消费者')}</text>
          </g>
          <rect x="20" y="510" width="680" height="54" rx="9" fill="var(--panel)" stroke="var(--line)" />
          <text x="360" y="542" class="small" text-anchor="middle">{t('issue → commit → signal → wait + fence → load + wait → output', '发起 → commit → 信号 → 等待 + fence → 装入 + 等待 → 输出')}</text>
        {:else}
          <g data-mech="issue" data-state={completionState(0)} data-values={`wgmmaWarps=${WGMMA_WARPGROUP_WARPS};wgmmaThreadsPerWarp=${WGMMA_WARP_THREADS};wgmmaThreads=${WGMMA_WARPGROUP_THREADS};wgmmaScope=warpgroup;threads=${TCGEN05_ISSUING_THREADS};issue=single-thread;execution=hardware-full-tile;tile=whole;async=start now,finish later`} class:current-field={phase === 0}>
            <rect x="6" y="62" width="288" height="30" rx="7" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
            <text x="14" y="73" class="tiny">WGMMA {WGMMA_WARPGROUP_WARPS}×{WGMMA_WARP_THREADS}={WGMMA_WARPGROUP_THREADS} → {TCGEN05_ISSUING_THREADS} {t('elected', '个当选线程')}</text>
            <text x="14" y="87" class="small">tcgen05.mma → {t('hardware: whole tile', '硬件计算整个 tile')}</text>
          </g>
          <g data-mech="commit" data-state={completionState(1)} data-values={`sameThread=true;mbarrier=${TCGEN05_MBARRIER_COUNT};tracks=async MMA;complete=false`} class:current-field={phase === 1}>
            <rect x="6" y="94" width="288" height="30" rx="7" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="14" y="105" class="boxtitle">{t('2 COMMIT ≠ COMPLETE · same thread', '2 COMMIT ≠ COMPLETE · 同一线程')}</text>
            {#if phase >= 1}
              <text x="14" y="119" class="small">{t('tcgen05.commit → mbarrier tracks MMA', 'tcgen05.commit → mbarrier 跟踪 MMA')}</text>
            {:else}<text x="14" y="119" class="small">{t('waiting for the issue', '等待发起')}</text>{/if}
          </g>
          <g data-mech="mma-complete" data-state={completionState(2)} data-values={`D=${TCGEN05_FINAL_D};at=TMEM;signal=mbarrier`} class:current-field={phase === 2}>
            <rect x="6" y="130" width="288" height="30" rx="7" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
            <text x="14" y="141" class="boxtitle">3 MMA COMPLETE</text>
            {#if phase >= 2}
              <text x="14" y="155" class="small">D={TCGEN05_FINAL_D} {t('in TMEM · hardware signals mbarrier', '在 TMEM · 硬件通过 mbarrier 发出信号')}</text>
            {:else}<text x="14" y="155" class="small">{t('D not ready · MMA running', 'D 未准备好 · MMA 运行中')}</text>{/if}
          </g>
          <g data-mech="consumer-gate" data-state={completionState(3)} data-values="wait=done;fence=after_thread_sync;next=tcgen05.ld" class:current-field={phase === 3}>
            <rect x="6" y="166" width="288" height="30" rx="7" fill={phase === 3 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} />
            <text x="14" y="177" class="boxtitle">4 CONSUMER GATE → TMEM LOAD</text>
            {#if phase >= 3}
              <text x="14" y="191" class="small">{t('wait done', '等待完成')} · tcgen05.fence::after_thread_sync</text>
            {:else}<text x="14" y="191" class="small">{t('consumer waits · no TMEM load yet', '消费者等待 · 尚不读取 TMEM')}</text>{/if}
          </g>
          <g data-mech="register-load" data-state={completionState(4)} data-values={`D=${TCGEN05_FINAL_D};from=TMEM;to=registers;wait=tcgen05.wait::ld`} class:current-field={phase === 4}>
            <rect x="6" y="202" width="288" height="30" rx="7" fill={phase === 4 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
            <text x="14" y="213" class="boxtitle">{phase < 4 ? '5 REGISTER LOAD' : phase === 4 ? t('5 LOAD · running', '5 装入 · 运行中') : t('5 LOAD · complete', '5 装入 · 完成')}</text>
            {#if phase >= 4}
              <text x="14" y="227" class="small">tcgen05.ld → registers · tcgen05.wait::ld</text>
            {:else}<text x="14" y="227" class="small">{t('load blocked', '装入未开始')}</text>{/if}
          </g>
          <g data-mech="output" data-state={completionState(5)} data-values={`D=${TCGEN05_FINAL_D};at=registers;consumer=output`} class:current-field={phase === 5}>
            <rect x="6" y="238" width="288" height="30" rx="7" fill={phase === 5 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 5 ? 'var(--accent)' : 'var(--line)'} />
            <text x="14" y="249" class="boxtitle">6 OUTPUT</text>
            {#if phase >= 5}
              <text x="14" y="263" class="small">D={TCGEN05_FINAL_D} {t('in registers · output may read', '在 register · 输出可以读取')}</text>
            {:else}<text x="14" y="263" class="small">{t('output blocked · registers not usable', '输出未开始 · register 尚不能使用')}</text>{/if}
          </g>
        {/if}
        {#if phase >= 5}<text x={W / 2} y={H - 26} class="footnote" text-anchor="middle">{phone ? t('next: cta_group changes the TMEM map?', '下一步：cta_group 怎样改变 TMEM 映射？') : t('Next · how does cta_group change the TMEM map?', '下一步 · cta_group 怎样改变 TMEM 映射？')}</text>{/if}
        <text x={W / 2} y={H - 10} class="footnote" text-anchor="middle">{phone ? t('mbarrier wait not expanded · no GPU ran', '不展开 mbarrier 等待指令 · 未运行 GPU') : t('constructed completion order · exact mbarrier wait instruction and performance not expanded · no GPU ran', '构造完成顺序 · 不展开 mbarrier 等待指令和性能 · 未运行 GPU')}</text>
      {:else if step === 2}
        <text x={phone ? 8 : 20} y={phone ? 18 : 30} class="title">{phone ? t('C/D = same accumulator · four maps', 'C/D = 同一个累计结果 · 四种映射') : t(`C/D = same accumulator · one C[${TCGEN05_MAP_M},${TCGEN05_MAP_N}], four maps`, `C/D = 同一个累计结果 · 一个 C[${TCGEN05_MAP_M},${TCGEN05_MAP_N}]，四种映射`)}</text>
        <text x={phone ? 8 : 20} y={phone ? 34 : 52} class="label">{phone ? t(`C[${TCGEN05_MAP_M},${TCGEN05_MAP_N}] · CTA = thread group · pair = even + odd`, `C[${TCGEN05_MAP_M},${TCGEN05_MAP_N}] · CTA = 线程组 · pair = 偶数 + 奇数`) : t('CTA = one thread group · pair = even + odd · dense A = every A value stored', 'CTA = 一个线程组 · pair = 偶数 + 奇数 · dense A = 每个 A 值都显式存储')}</text>
        <text x={phone ? 8 : 20} y={phone ? 50 : 76} class="action">{actionText}</text>

        {#if !phone}
          <g data-mech="cg1-m128" data-state={mappingState(0)} data-values={`group=1;M=128;CTA=current;input=${TCGEN05_MAP_M},${TCGEN05_MAP_N};TLane=${TCGEN05_MAP_M};TCol=${TCGEN05_MAP_N}`} class:current-field={phase === 0}>
            <rect x="20" y="96" width="680" height="88" rx="9" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 2 : 1} />
            <text x="36" y="118" class="boxtitle">cta_group::1 · M=128</text>
            <text x="36" y="144" class="small">{t('current CTA · logical row m maps directly', '当前 CTA · 逻辑行 m 直接映射')}</text>
            <text x="36" y="166" class="mono">C[{TCGEN05_MAP_M},{TCGEN05_MAP_N}] → TLane {TCGEN05_MAP_M} · TCol {TCGEN05_MAP_N}</text>
            <text x="510" y="124" class="tag">0</text><text x="660" y="124" class="tag" text-anchor="end">127</text>
            <line x1="510" y1="136" x2="660" y2="136" stroke="var(--line)" stroke-width="3" />
            <circle data-marker data-lane={TCGEN05_MAP_M} cx={laneX(TCGEN05_MAP_M)} cy="136" r="6" fill="var(--gen)" />
            <text x="510" y="160" class="small">TLane {TCGEN05_MAP_M}</text><text x="590" y="160" class="small">TCol {TCGEN05_MAP_N}</text>
            <text x="510" y="178" class="tag">{t('current CTA', '当前 CTA')}</text>
          </g>

          <g data-mech="cg1-m64" data-state={mappingState(1)} data-values={`group=1;M=64;CTA=current;input=${TCGEN05_MAP_M},${TCGEN05_MAP_N};TLane=${TCGEN05_CG1_M64_LANE};TCol=${TCGEN05_MAP_N}`} class:current-field={phase === 1}>
            <rect x="20" y="196" width="680" height="88" rx="9" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2 : 1} />
            <text x="36" y="218" class="boxtitle">cta_group::1 · M=64 · {t('lane start', 'lane 起点')}=0</text>
            {#if phase >= 1}
              <text x="36" y="244" class="mono">{TCGEN05_MAP_M} ÷ 16 = {TCGEN05_CG1_M64_GROUP} {t('remainder', '余')} {TCGEN05_CG1_M64_ROW} → group {TCGEN05_CG1_M64_GROUP}, row {TCGEN05_CG1_M64_ROW}</text>
              <text x="36" y="266" class="mono">TLane = {TCGEN05_CG1_M64_GROUP} × 32 + {TCGEN05_CG1_M64_START} + {TCGEN05_CG1_M64_ROW} = {TCGEN05_CG1_M64_LANE} · TCol = {TCGEN05_MAP_N}</text>
              <text x="510" y="224" class="tag">0</text><text x="660" y="224" class="tag" text-anchor="end">127</text>
              <line x1="510" y1="236" x2="660" y2="236" stroke="var(--line)" stroke-width="3" />
              <circle data-marker data-lane={TCGEN05_CG1_M64_LANE} cx={laneX(TCGEN05_CG1_M64_LANE)} cy="236" r="6" fill="var(--gen)" />
              <text x="510" y="260" class="small">TLane {TCGEN05_CG1_M64_LANE}</text><text x="590" y="260" class="small">TCol {TCGEN05_MAP_N}</text>
              <text x="510" y="278" class="tag">{t('current CTA', '当前 CTA')}</text>
            {:else}<text x="36" y="250" class="small">{t('waiting for the direct map', '等待直接映射')}</text>{/if}
          </g>

          <g data-mech="cg2-m256" data-state={mappingState(2)} data-values={`group=2;M=256;CTA=even+odd;input=${TCGEN05_MAP_M},${TCGEN05_MAP_N};TLane=${TCGEN05_CG2_M256_LOCAL};TCol=${TCGEN05_MAP_N};oddInput=${TCGEN05_MAP_ODD_M},${TCGEN05_MAP_N};oddTLane=${TCGEN05_CG2_M256_ODD_LOCAL};oddTCol=${TCGEN05_MAP_N}`} class:current-field={phase === 2}>
            <rect x="20" y="296" width="680" height="88" rx="9" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 2 : 1} />
            <text x="36" y="318" class="boxtitle">cta_group::2 · M=256</text>
            {#if phase >= 2}
              <text x="36" y="344" class="small">C[{TCGEN05_MAP_M},{TCGEN05_MAP_N}]: {TCGEN05_MAP_M} &lt; 128 → {t('even CTA', '偶数 CTA')} · TLane {TCGEN05_CG2_M256_LOCAL} · TCol {TCGEN05_MAP_N}</text>
              <text x="36" y="366" class="small">C[{TCGEN05_MAP_ODD_M},{TCGEN05_MAP_N}]: {TCGEN05_MAP_ODD_M} ≥ 128 → {t('odd CTA', '奇数 CTA')} · TLane {TCGEN05_CG2_M256_ODD_LOCAL} · TCol {TCGEN05_MAP_N}</text>
              <text x="510" y="324" class="tag">0</text><text x="660" y="324" class="tag" text-anchor="end">127</text>
              <line x1="510" y1="336" x2="660" y2="336" stroke="var(--line)" stroke-width="3" />
              <circle data-marker data-lane={TCGEN05_CG2_M256_LOCAL} cx={laneX(TCGEN05_CG2_M256_LOCAL)} cy="336" r="6" fill="var(--gen)" />
              <circle cx={laneX(TCGEN05_CG2_M256_ODD_LOCAL)} cy="336" r="6" fill="var(--gen)" />
              <text x="510" y="360" class="small">{t('even', '偶数')}: {TCGEN05_CG2_M256_LOCAL},{TCGEN05_MAP_N}</text>
              <text x="510" y="378" class="small">{t('odd', '奇数')}: {TCGEN05_CG2_M256_ODD_LOCAL},{TCGEN05_MAP_N}</text>
            {:else}<text x="36" y="350" class="small">{t('waiting for the CTA pair', '等待 CTA pair')}</text>{/if}
          </g>

          <g data-mech="cg2-m128" data-state={mappingState(3)} data-values={`group=2;M=128;CTA=even;input=${TCGEN05_MAP_M},${TCGEN05_MAP_N};TLane=${TCGEN05_CG2_M128_LANE};TCol=${TCGEN05_CG2_M128_COL}`} class:current-field={phase === 3}>
            <rect x="20" y="396" width="680" height="88" rx="9" fill={phase === 3 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 3 ? 2 : 1} />
            <text x="36" y="418" class="boxtitle">cta_group::2 · M=128 · dense A</text>
            {#if phase >= 3}
              <text x="36" y="440" class="small">{TCGEN05_MAP_M} &lt; 64 → {t('even CTA', '偶数 CTA')} · {t('row in CTA', 'CTA 内行号')} = {TCGEN05_CG2_M128_LOCAL}</text>
              <text x="36" y="460" class="mono">{TCGEN05_MAP_N} ≥ {TCGEN05_CG2_M128_N_HALF} → TLane = 64 + {TCGEN05_CG2_M128_LOCAL} = {TCGEN05_CG2_M128_LANE}</text>
              <text x="36" y="480" class="mono">TCol = {TCGEN05_MAP_N} − {TCGEN05_CG2_M128_N_HALF} = {TCGEN05_CG2_M128_COL}</text>
              <text x="510" y="424" class="tag">0</text><text x="660" y="424" class="tag" text-anchor="end">127</text>
              <line x1="510" y1="436" x2="660" y2="436" stroke="var(--line)" stroke-width="3" />
              <circle data-marker data-lane={TCGEN05_CG2_M128_LANE} cx={laneX(TCGEN05_CG2_M128_LANE)} cy="436" r="6" fill="var(--gen)" />
              <text x="510" y="460" class="small">TLane {TCGEN05_CG2_M128_LANE}</text><text x="590" y="460" class="small">TCol {TCGEN05_CG2_M128_COL}</text>
              <text x="510" y="478" class="tag">{t('even CTA', '偶数 CTA')}</text>
            {:else}<text x="36" y="450" class="small">{t('waiting for the dense-A pair map', '等待 dense-A pair 映射')}</text>{/if}
          </g>

          <g data-mech="closing" data-state={phase === FINAL_PHASE ? 'current' : 'waiting'} data-values={`inputs=${TCGEN05_MAP_M},${TCGEN05_MAP_N}+${TCGEN05_MAP_ODD_M},${TCGEN05_MAP_N};layouts=4;laneScale=0...127;next=block-scaled`} class:current-field={phase === FINAL_PHASE}>
            <rect x="20" y="510" width="680" height="42" rx="9" fill={phase === FINAL_PHASE ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === FINAL_PHASE ? 'var(--accent)' : 'var(--line)'} />
            <text x="36" y="536" class="small">TLane=row · TCol=column · 0–127 {t('shared ruler', '共用尺')}</text>
            <g data-mech="blue-key"><rect x="430" y="520" width="12" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" /><text x="448" y="531" class="tag">{t('current', '当前')}</text></g>
            <circle cx="540" cy="526" r="5" fill="var(--gen)" /><text x="552" y="531" class="tag">{t('C cells', 'C 格')}</text>
          </g>
        {:else}
          <g data-mech="cg1-m128" data-state={mappingState(0)} data-values={`group=1;M=128;CTA=current;input=${TCGEN05_MAP_M},${TCGEN05_MAP_N};TLane=${TCGEN05_MAP_M};TCol=${TCGEN05_MAP_N}`} class:current-field={phase === 0}>
            <rect x="6" y="58" width="288" height="48" rx="7" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 2 : 1} />
            <text x="14" y="72" class="boxtitle">cta_group::1 M=128 · {t('current CTA', '当前 CTA')}</text>
            <text x="14" y="90" class="small">C[{TCGEN05_MAP_M},{TCGEN05_MAP_N}] → lane {TCGEN05_MAP_M} · col {TCGEN05_MAP_N}</text>
            <line x1="210" y1="82" x2="282" y2="82" stroke="var(--line)" stroke-width="2" /><circle data-marker data-lane={TCGEN05_MAP_M} cx={laneX(TCGEN05_MAP_M)} cy="82" r="4" fill="var(--gen)" />
            <text x="210" y="99" class="tag">0</text><text x="282" y="99" class="tag" text-anchor="end">127</text>
          </g>
          <g data-mech="cg1-m64" data-state={mappingState(1)} data-values={`group=1;M=64;CTA=current;input=${TCGEN05_MAP_M},${TCGEN05_MAP_N};TLane=${TCGEN05_CG1_M64_LANE};TCol=${TCGEN05_MAP_N}`} class:current-field={phase === 1}>
            <rect x="6" y="110" width="288" height="48" rx="7" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2 : 1} />
            <text x="14" y="124" class="boxtitle">cta_group::1 M=64 · {t('current CTA', '当前 CTA')}</text>
            {#if phase >= 1}
              <text x="14" y="138" class="small">{TCGEN05_MAP_M}÷16 = {TCGEN05_CG1_M64_GROUP} {t('remainder', '余')} {TCGEN05_CG1_M64_ROW}</text>
              <text x="14" y="152" class="small">lane={TCGEN05_CG1_M64_GROUP}×32+{TCGEN05_CG1_M64_START}+{TCGEN05_CG1_M64_ROW}={TCGEN05_CG1_M64_LANE} · col {TCGEN05_MAP_N}</text>
              <line x1="210" y1="134" x2="282" y2="134" stroke="var(--line)" stroke-width="2" /><circle data-marker data-lane={TCGEN05_CG1_M64_LANE} cx={laneX(TCGEN05_CG1_M64_LANE)} cy="134" r="4" fill="var(--gen)" />
              <text x="210" y="151" class="tag">0</text><text x="282" y="151" class="tag" text-anchor="end">127</text>
            {:else}<text x="14" y="144" class="small">{t('waiting', '等待')}</text>{/if}
          </g>
          <g data-mech="cg2-m256" data-state={mappingState(2)} data-values={`group=2;M=256;CTA=even+odd;input=${TCGEN05_MAP_M},${TCGEN05_MAP_N};TLane=${TCGEN05_CG2_M256_LOCAL};TCol=${TCGEN05_MAP_N};oddInput=${TCGEN05_MAP_ODD_M},${TCGEN05_MAP_N};oddTLane=${TCGEN05_CG2_M256_ODD_LOCAL};oddTCol=${TCGEN05_MAP_N}`} class:current-field={phase === 2}>
            <rect x="6" y="162" width="288" height="48" rx="7" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 2 : 1} />
            <text x="14" y="176" class="boxtitle">cta_group::2 M=256 · {t('split at 128', '在 128 分组')}</text>
            {#if phase >= 2}
              <text x="14" y="190" class="small">C[{TCGEN05_MAP_M},{TCGEN05_MAP_N}] → {t('even', '偶数')} · lane {TCGEN05_CG2_M256_LOCAL} · col {TCGEN05_MAP_N}</text>
              <text x="14" y="204" class="small">C[{TCGEN05_MAP_ODD_M},{TCGEN05_MAP_N}] → {t('odd', '奇数')} · lane {TCGEN05_CG2_M256_ODD_LOCAL} · col {TCGEN05_MAP_N}</text>
              <line x1="210" y1="186" x2="282" y2="186" stroke="var(--line)" stroke-width="2" /><circle data-marker data-lane={TCGEN05_CG2_M256_LOCAL} cx={laneX(TCGEN05_CG2_M256_LOCAL)} cy="186" r="4" fill="var(--gen)" /><circle cx={laneX(TCGEN05_CG2_M256_ODD_LOCAL)} cy="186" r="4" fill="var(--gen)" />
              <text x="210" y="203" class="tag">0</text><text x="282" y="203" class="tag" text-anchor="end">127</text>
            {:else}<text x="14" y="196" class="small">{t('waiting', '等待')}</text>{/if}
          </g>
          <g data-mech="cg2-m128" data-state={mappingState(3)} data-values={`group=2;M=128;CTA=even;input=${TCGEN05_MAP_M},${TCGEN05_MAP_N};TLane=${TCGEN05_CG2_M128_LANE};TCol=${TCGEN05_CG2_M128_COL}`} class:current-field={phase === 3}>
            <rect x="6" y="214" width="288" height="48" rx="7" fill={phase === 3 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 3 ? 2 : 1} />
            <text x="14" y="228" class="boxtitle">cta_group::2 M=128 · dense A = {t('all stored', '全部存储')}</text>
            {#if phase >= 3}
              <text x="14" y="242" class="small">{TCGEN05_MAP_M}&lt;64 {t('even', '偶数')} · row {TCGEN05_CG2_M128_LOCAL} · {TCGEN05_MAP_N}≥{TCGEN05_CG2_M128_N_HALF}</text>
              <text x="14" y="256" class="small">lane=64+{TCGEN05_CG2_M128_LOCAL}={TCGEN05_CG2_M128_LANE} · col={TCGEN05_MAP_N}−{TCGEN05_CG2_M128_N_HALF}={TCGEN05_CG2_M128_COL}</text>
              <line x1="210" y1="238" x2="282" y2="238" stroke="var(--line)" stroke-width="2" /><circle data-marker data-lane={TCGEN05_CG2_M128_LANE} cx={laneX(TCGEN05_CG2_M128_LANE)} cy="238" r="4" fill="var(--gen)" />
              <text x="210" y="255" class="tag">0</text><text x="282" y="255" class="tag" text-anchor="end">127</text>
            {:else}<text x="14" y="248" class="small">{t('waiting', '等待')}</text>{/if}
          </g>
          <g data-mech="closing" data-state={phase === FINAL_PHASE ? 'current' : 'waiting'} data-values={`inputs=${TCGEN05_MAP_M},${TCGEN05_MAP_N}+${TCGEN05_MAP_ODD_M},${TCGEN05_MAP_N};layouts=4;laneScale=0...127;next=block-scaled`} class:current-field={phase === FINAL_PHASE}>
            <rect x="6" y="268" width="288" height="24" rx="7" fill={phase === FINAL_PHASE ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === FINAL_PHASE ? 'var(--accent)' : 'var(--line)'} />
            <text x="14" y="285" class="small">TLane=row · TCol=column</text>
            <g data-mech="blue-key"><rect x="150" y="274" width="8" height="8" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" /><text x="163" y="282" class="tag">{t('current', '当前')}</text></g>
            <circle cx="224" cy="278" r="4" fill="var(--gen)" /><text x="233" y="282" class="tag">{t('C cells', 'C 格')}</text>
          </g>
        {/if}
        {#if phase === FINAL_PHASE}<text x={W / 2} y={H - 26} class="footnote" text-anchor="middle">{phone ? t('Next · block-scaled shared multipliers?', '下一步 · block-scaled 的共享乘数？') : t('Next · block-scaled MMA: where do the shared A/B multipliers go?', '下一步 · block-scaled MMA 的共享 A/B 乘数放在哪里？')}</text>{/if}
        <text x={W / 2} y={H - 10} class="footnote" text-anchor="middle">{phone ? t('constructed coordinates · no GPU ran', '构造坐标 · 未运行 GPU') : t('ordinary dense-A maps · constructed coordinates, not a hardware run · no GPU ran', '普通 dense-A 映射 · 构造坐标而非硬件实测 · 未运行 GPU')}</text>
      {:else}
        <text x={phone ? 8 : 20} y={phone ? 18 : 30} class="title">{phone ? t('Scale copies in a CTA pair', 'CTA pair 中的乘数复制') : t('Block-scaled MMA · scale copies follow the CTA pair', 'block-scaled MMA · 乘数复制跟随 CTA pair')}</text>
        <text x={phone ? 8 : 20} y={phone ? 34 : 52} class="label">{phone ? t('SFA=A rows · SFB=B cols · sfk=K block', 'SFA=A 行 · SFB=B 列 · sfk=K 块序号') : t('SFA = A-row multipliers · SFB = B-column multipliers · sfk = K-block index', 'SFA = A 行乘数 · SFB = B 列乘数 · sfk = K 块序号')}</text>
        <text x={phone ? 8 : 20} y={phone ? 50 : 76} class="action">{actionText}</text>

        {#if !phone}
          {#each scaleCtas as cta, index}
            {@const x = 20 + index * 350}
            <rect x={x} y="96" width="330" height="350" rx="10" fill="var(--panel)" stroke="var(--line)" />
            <text x={x + 14} y="118" class="boxtitle">{t(cta.id === 'even' ? 'EVEN CTA' : 'ODD CTA', cta.id === 'even' ? '偶数 CTA' : '奇数 CTA')} · C {t('rows', '行')} {scaleRows(cta.rowStart)}</text>
          {/each}

          <g data-mech="scale-need" data-state={mappingState(0)} data-values={scaleNeedValues} class:current-field={phase === 0}>
            {#each scaleCtas as cta, index}
              {@const x = 20 + index * 350}
              <rect x={x + 12} y="132" width="306" height="54" rx="7" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
              <text x={x + 24} y="153" class="small">C[{cta.cellM},{TCGEN05_MAP_N}] {t('needs', '需要')}</text>
              <text x={x + 24} y="175" class="mono">SFA[{cta.cellM},sfk] + SFB[{TCGEN05_MAP_N},sfk]</text>
            {/each}
          </g>

          <g data-mech="scale-inputs" data-state={mappingState(1)} data-values={scaleInputValues} class:current-field={phase === 1}>
            {#each scaleCtas as cta, index}
              {@const x = 20 + index * 350}
              <rect x={x + 12} y="198" width="306" height="70" rx="7" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
              {#if phase >= 1}
                <text x={x + 24} y="216" class="tag">GMEM → TMA → SMEM · {t('local', '本地')}</text>
                <text data-record={`${cta.id}-ab`} x={x + 24} y="237" class="small">A {scaleRows(cta.rowStart)} · B: {TCGEN05_LOCAL_B_N} {t('of', '列，共')} {TCGEN05_N} {t('columns', '列')}</text>
                <text data-record={`${cta.id}-sfa-input`} x={x + 24} y="257" class="small">SFA {scaleRows(cta.rowStart)} · SFB {scaleN}{phase >= 3 ? ' · multicast' : ''}</text>
              {:else}
                <text x={x + 24} y="238" class="small">{t('waiting for TMA', '等待 TMA')}</text>
              {/if}
            {/each}
          </g>

          <g data-mech="sfa-placement" data-state={mappingState(2)} data-values={scaleSfaValues} class:current-field={phase === 2}>
            {#each scaleCtas as cta, index}
              {@const x = 20 + index * 350}
              <rect x={x + 12} y="292" width="306" height="142" rx="7" fill="var(--bg)" stroke="var(--line)" />
              <text x={x + 24} y="312" class="boxtitle">TMEM · {t('local', '本地')}</text>
              <text data-record={`${cta.id}-sfa-tmem`} x={x + 24} y="334" class="small">{phase >= 2 ? `SFA ${scaleRows(cta.rowStart)} ×${TCGEN05_WARPX4_COUNT}` : 'SFA · waiting'}</text>
              {#if phase >= 2}
                {#each TCGEN05_WARPX4_STARTS as start, partition}
                  <rect x={x + 14 + partition * 77} y="342" width="70" height="22" rx="4" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
                  <text x={x + 49 + partition * 77} y="357" class="tag" text-anchor="middle">{scalePartition(start)}</text>
                {/each}
              {/if}
            {/each}
          </g>

          <g data-mech="sfb-placement" data-state={mappingState(3)} data-values={scaleSfbValues} class:current-field={phase === 3}>
            {#each scaleCtas as cta, index}
              {@const x = 20 + index * 350}
              <text data-record={`${cta.id}-sfb-tmem`} x={x + 24} y="384" class="small">{phase >= 3 ? `SFB ${scaleN} ×${TCGEN05_WARPX4_COUNT}` : 'SFB · waiting'}</text>
              {#if phase >= 3}
                {#each TCGEN05_WARPX4_STARTS as start, partition}
                  <rect x={x + 14 + partition * 77} y="392" width="70" height="22" rx="4" fill={phase === 3 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} />
                  <text x={x + 49 + partition * 77} y="407" class="tag" text-anchor="middle">{scalePartition(start)}</text>
                {/each}
              {/if}
            {/each}
          </g>

          <text x="360" y="282" class="tag" text-anchor="middle">{phase >= 2 ? 'tcgen05.cp.32x128b.warpx4 · scales only' : 'tcgen05.cp · waiting for SMEM'}</text>
          <g data-mech="scale-mma" data-state={mappingState(4)} data-values={`scope=cta_group::2;A,B=SMEM;B=complete ${TCGEN05_N};SFA,SFB=TMEM;copyComplete=${phase >= 4};ordered=${phase >= 4};C=50,11|130,11`} class:current-field={phase === 4}>
            <rect x="20" y="458" width="680" height="52" rx="8" fill={phase === 4 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
            <text x="36" y="480" class="boxtitle">{phase >= 4 ? 'PAIR MMA · copy complete + ordered' : 'PAIR MMA · waiting for scale copies'}</text>
            <text x="36" y="500" class="small">A,B: SMEM · complete B={TCGEN05_N} · SFA,SFB: TMEM → C</text>
          </g>
          <g data-mech="scale-closing" data-state={phase === FINAL_PHASE ? 'current' : 'waiting'} data-values={`SFA=split M;SFB=full N both;warpx4=${TCGEN05_WARPX4_COUNT};A,B=GMEM>TMA>SMEM>MMA;scales=GMEM>TMA>SMEM>tcgen05.cp>TMEM>MMA`} class:current-field={phase === FINAL_PHASE}>
            {#if phase === FINAL_PHASE}
              <rect x="20" y="516" width="680" height="58" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="36" y="528" class="small">SFA split by M · SFB full N in both · both ×{TCGEN05_WARPX4_COUNT} lane regions</text>
              <text x="36" y="548" class="small">A,B: GMEM → TMA → SMEM → MMA</text>
              <text x="36" y="568" class="small">SFA,SFB: GMEM → TMA → SMEM → tcgen05.cp → TMEM → MMA</text>
            {/if}
          </g>
        {:else}
          {#each scaleCtas as cta, index}
            {@const x = 6 + index * 148}
            <rect x={x} y="58" width="140" height="226" rx="8" fill="var(--panel)" stroke="var(--line)" />
            <text x={x + 8} y="72" class="boxtitle" textLength="124" lengthAdjust="spacingAndGlyphs">{t(cta.id === 'even' ? 'EVEN' : 'ODD', cta.id === 'even' ? '偶数' : '奇数')} · C{scaleRows(cta.rowStart)} · GMEM→TMA</text>
          {/each}
          <g data-mech="scale-need" data-state={mappingState(0)} data-values={scaleNeedValues} class:current-field={phase === 0}>
            {#each scaleCtas as cta, index}
              {@const x = 6 + index * 148}
              <rect x={x + 6} y="80" width="128" height="36" rx="6" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
              <text x={x + 12} y="94" class="small">C[{cta.cellM},{TCGEN05_MAP_N}]</text>
              <text x={x + 12} y="114" class="tiny">SFA[{cta.cellM},sfk]</text>
            {/each}
          </g>
          <g data-mech="scale-inputs" data-state={mappingState(1)} data-values={scaleInputValues} class:current-field={phase === 1}>
            {#each scaleCtas as cta, index}
              {@const x = 6 + index * 148}
              <rect x={x + 6} y="122" width="128" height="60" rx="6" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
              {#if phase >= 1}
                <text data-record={`${cta.id}-ab`} x={x + 12} y="136" class="tiny">A{scaleRows(cta.rowStart)}·B{TCGEN05_LOCAL_B_N}/{TCGEN05_N}</text>
                <text data-record={`${cta.id}-sfa-input`} x={x + 12} y="156" class="tiny">SFA{scaleRows(cta.rowStart)}</text>
                <text data-record={`${cta.id}-sfb-input`} x={x + 12} y="176" class="tiny" textLength={phase >= 3 ? 112 : undefined} lengthAdjust="spacingAndGlyphs">SFB{scaleN}{phase >= 3 ? '·multicast' : ''}</text>
              {:else}<text x={x + 12} y="154" class="small">{t('waiting', '等待')}</text>{/if}
            {/each}
          </g>
          <text x="150" y="200" class="tag" text-anchor="middle">{phase >= 2 ? 'tcgen05.cp.32x128b.warpx4 → TMEM' : 'tcgen05.cp → TMEM'}</text>
          <g data-mech="sfa-placement" data-state={mappingState(2)} data-values={scaleSfaValues} class:current-field={phase === 2}>
            {#each scaleCtas as cta, index}
              {@const x = 6 + index * 148}
              <rect x={x + 6} y="206" width="128" height="78" rx="6" fill="var(--bg)" stroke="var(--line)" />
              <text data-record={`${cta.id}-sfa-tmem`} x={x + 12} y="220" class="tiny">{phase >= 2 ? `SFA${scaleRows(cta.rowStart)} ×${TCGEN05_WARPX4_COUNT}` : 'SFA · waiting'}</text>
              {#if phase >= 2}
                <text x={x + 12} y="260" class="tiny">0–31 · 32–63</text>
                <text x={x + 12} y="280" class="tiny">64–95 · 96–127</text>
              {/if}
            {/each}
          </g>
          <g data-mech="sfb-placement" data-state={mappingState(3)} data-values={scaleSfbValues} class:current-field={phase === 3}>
            {#each scaleCtas as cta, index}
              {@const x = 6 + index * 148}
              <text data-record={`${cta.id}-sfb-tmem`} x={x + 12} y="240" class="tiny">{phase >= 3 ? `SFB${scaleN} ×${TCGEN05_WARPX4_COUNT}` : 'SFB · waiting'}</text>
            {/each}
          </g>
          <g data-mech="scale-mma" data-state={mappingState(4)} data-values={`scope=cta_group::2;A,B=SMEM;B=complete ${TCGEN05_N};SFA,SFB=TMEM;copyComplete=${phase >= 4};ordered=${phase >= 4};C=50,11|130,11`} class:current-field={phase === 4}>
            <rect x="6" y="290" width="288" height="36" rx="7" fill={phase === 4 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
            <text x="14" y="300" class="boxtitle">{phase >= 4 ? 'PAIR MMA · copy done + ordered' : 'PAIR MMA · waiting'}</text>
            <text x="14" y="320" class="tiny" textLength="270" lengthAdjust="spacingAndGlyphs">A,B: SMEM · full B={TCGEN05_N} · SF: TMEM → C</text>
          </g>
          <g data-mech="scale-closing" data-state={phase === FINAL_PHASE ? 'current' : 'waiting'} data-values={`SFA=split M;SFB=full N both;warpx4=${TCGEN05_WARPX4_COUNT};A,B=GMEM>TMA>SMEM>MMA;scales=GMEM>TMA>SMEM>tcgen05.cp>TMEM>MMA`} class:current-field={phase === FINAL_PHASE}>
            {#if phase === FINAL_PHASE}<rect x="6" y="58" width="288" height="268" rx="8" fill="none" stroke="var(--accent)" stroke-width="2" />{/if}
          </g>
        {/if}
        <g data-mech="blue-key">
          <rect x={phone ? 244 : 586} y={phone ? 294 : 82} width={phone ? 9 : 12} height={phone ? 9 : 12} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 258 : 604} y={phone ? 303 : 93} class="tag">{t('current', '当前')}</text>
        </g>
        <text x={W / 2} y={H - 10} class="footnote" text-anchor="middle">{phone ? t('constructed placement · no GPU ran', '构造放置 · 未运行 GPU') : t('constructed M=256,N=16 placement · copy ordering without instruction detail · no GPU ran', '构造 M=256,N=16 放置 · 复制顺序不展开具体指令 · 未运行 GPU')}</text>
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
    .block-scaled .canvas > svg { max-height: 330px; }
    .block-scaled .boxtitle, .block-scaled .mono, .block-scaled .tag, .block-scaled .small, .block-scaled .tiny, .block-scaled .footnote { font-size: 10.7px; }
    .block-scaled .title, .block-scaled .label { font-size: 11.2px; }
    .block-scaled .action { font-size: 11.7px; }
    .block-scaled .total { font-size: 12.8px; }
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
