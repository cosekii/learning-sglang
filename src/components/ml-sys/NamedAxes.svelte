<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { DATA_LAYOUT_NAMED_AXES_EXAMPLE, NAMED_AXES_FRAGMENT, NAMED_AXES_MESH_LOCAL_OFFSET, NAMED_AXES_TMEM_REPLICATION } from '../../ml-sys/numbers';
  import NamedTmem from './NamedTmem.svelte';
  import NamedFragment from './NamedFragment.svelte';
  import NamedReplication from './NamedReplication.svelte';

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
  const fragment = DATA_LAYOUT_NAMED_AXES_EXAMPLE;
  const fragmentValueCount = NAMED_AXES_FRAGMENT.lanes * NAMED_AXES_FRAGMENT.slotsPerLane;
  const fragmentActions: Localized[] = [
    { en: `New storage: a register fragment, not TMEM, spreads an ${NAMED_AXES_FRAGMENT.rows}×${NAMED_AXES_FRAGMENT.columns} tile across a warp.`, phoneEn: 'new storage · register fragment ≠ TMEM', zh: `换种存储：register fragment 不是 TMEM，它把 ${NAMED_AXES_FRAGMENT.rows}×${NAMED_AXES_FRAGMENT.columns} tile 分给一个 warp。`, phoneZh: '新存储 · fragment ≠ TMEM' },
    { en: `The warp’s ${NAMED_AXES_FRAGMENT.lanes} lanes hold two slots each: ${NAMED_AXES_FRAGMENT.lanes}×${NAMED_AXES_FRAGMENT.slotsPerLane}=${fragmentValueCount}.`, phoneEn: `${NAMED_AXES_FRAGMENT.lanes} lanes × ${NAMED_AXES_FRAGMENT.slotsPerLane} slots = ${fragmentValueCount} values`, zh: `warp 的 ${NAMED_AXES_FRAGMENT.lanes} 个 lane 各有 ${NAMED_AXES_FRAGMENT.slotsPerLane} 个 slot，共 ${fragmentValueCount} 格。`, phoneZh: `${NAMED_AXES_FRAGMENT.lanes} 个 lane × ${NAMED_AXES_FRAGMENT.slotsPerLane} 个 slot = ${fragmentValueCount} 格` },
    { en: `Cell ${fragment.logical} is row ${fragment.row}, column ${fragment.column}: ${fragment.logical}=${fragment.row}×${NAMED_AXES_FRAGMENT.columns}+${fragment.column}.`, phoneEn: `${fragment.logical} = ${fragment.row}×${NAMED_AXES_FRAGMENT.columns}+${fragment.column} → row ${fragment.row}, column ${fragment.column}`, zh: `格子 ${fragment.logical} 在第 ${fragment.row} 行第 ${fragment.column} 列：${fragment.logical}=${fragment.row}×${NAMED_AXES_FRAGMENT.columns}+${fragment.column}。`, phoneZh: `${fragment.logical}=${fragment.row}×${NAMED_AXES_FRAGMENT.columns}+${fragment.column} → 第 ${fragment.row} 行第 ${fragment.column} 列` },
    { en: `Columns ${fragment.columnPair * 2} and ${fragment.columnPair * 2 + 1} form pair ${fragment.columnPair}, so lane ID=${fragment.row}×${NAMED_AXES_FRAGMENT.lanesPerRow}+${fragment.columnPair}=${fragment.laneId}.`, phoneEn: `pair ${fragment.columnPair} = columns ${fragment.columnPair * 2},${fragment.columnPair * 2 + 1} · lane ${fragment.laneId}`, zh: `第 ${fragment.columnPair * 2}、${fragment.columnPair * 2 + 1} 列组成第 ${fragment.columnPair} 对，lane ID=${fragment.row}×${NAMED_AXES_FRAGMENT.lanesPerRow}+${fragment.columnPair}=${fragment.laneId}。`, phoneZh: `第 ${fragment.columnPair * 2}、${fragment.columnPair * 2 + 1} 列是第 ${fragment.columnPair} 对 → lane ${fragment.laneId}` },
    { en: `Column ${fragment.column} is second in that pair, so fragment slot=${fragment.fragmentSlot}.`, phoneEn: `second in pair → slot ${fragment.fragmentSlot} (count from 0)`, zh: `第 ${fragment.column} 列是这对的第 2 个，从 0 数就是 slot ${fragment.fragmentSlot}。`, phoneZh: `一对里的第 2 个 → slot ${fragment.fragmentSlot}` },
    { en: `An m8n8 operand consumer uses owner lane ${fragment.laneId}, local slot ${fragment.fragmentSlot} to read cell ${fragment.logical}; layout only, no instruction runs.`, phoneEn: `m8n8: cell ${fragment.logical} ← lane ${fragment.laneId} / slot ${fragment.fragmentSlot} · layout only`, zh: `m8n8 按 lane ${fragment.laneId}、局部 slot ${fragment.fragmentSlot} 取格子 ${fragment.logical}；只查布局，不执行指令。`, phoneZh: `m8n8：格子 ${fragment.logical} ← lane ${fragment.laneId} / slot ${fragment.fragmentSlot}` },
    { en: 'Next: how can one value have four physical copies?', phoneEn: 'Next: one value → four copies?', zh: '下一步：一个值怎样有四个物理副本？', phoneZh: '下一步：一个值 → 四个副本？' },
  ];
  const replicationActions: Localized[] = [
    { en: `R[${NAMED_AXES_TMEM_REPLICATION.replicas}:${NAMED_AXES_TMEM_REPLICATION.stride}@TLane] makes ${NAMED_AXES_TMEM_REPLICATION.replicas} copies. The GPU mesh compares R and O independently.`, phoneEn: `R${NAMED_AXES_TMEM_REPLICATION.replicas} = ${NAMED_AXES_TMEM_REPLICATION.replicas} copies · independent R/O`, zh: `R[${NAMED_AXES_TMEM_REPLICATION.replicas}:${NAMED_AXES_TMEM_REPLICATION.stride}@TLane] 做出 ${NAMED_AXES_TMEM_REPLICATION.replicas} 个副本，GPU mesh 独立对照 R 和 O。`, phoneZh: `R${NAMED_AXES_TMEM_REPLICATION.replicas} = ${NAMED_AXES_TMEM_REPLICATION.replicas} 个副本 · 独立 R/O` },
    { en: 'R assigns replica IDs 0 and 1 along gpuid_x, adding a second copy.', phoneEn: 'R: r=0 keeps · r=1 adds a copy', zh: 'R 沿 gpuid_x 给副本编号 0 和 1，新增第二个副本。', phoneZh: 'R：r=0 保留，r=1 新增副本' },
    { en: `Replication keeps one logical value in two physical places, both at local m=${NAMED_AXES_MESH_LOCAL_OFFSET}.`, phoneEn: `R: 1 value → 2 copies · m=${NAMED_AXES_MESH_LOCAL_OFFSET} in both`, zh: `replication 让同一个值有两个物理副本，局部 m 都是 ${NAMED_AXES_MESH_LOCAL_OFFSET}。`, phoneZh: `R：一个值 → 两个副本，m 都是 ${NAMED_AXES_MESH_LOCAL_OFFSET}` },
    { en: 'Offset shifts the base from (0,1) to (1,1); the old position is empty.', phoneEn: 'O: (0,1) → (1,1) · old empty', zh: 'offset 把位置从 (0,1) 挪到 (1,1)，原位置空了。', phoneZh: 'O：(0,1) → (1,1)，原位置空了' },
    { en: `Offset leaves one physical copy at local m=${NAMED_AXES_MESH_LOCAL_OFFSET}; it creates no second copy.`, phoneEn: `O: 1 value · 1 copy · m=${NAMED_AXES_MESH_LOCAL_OFFSET}`, zh: `offset 只留下一个局部 m=${NAMED_AXES_MESH_LOCAL_OFFSET} 的副本，没有新增。`, phoneZh: `O：一个值 · 一个副本 · m=${NAMED_AXES_MESH_LOCAL_OFFSET}` },
    { en: 'R means more places; O means one moved place.', phoneEn: 'R = more places · O = moved place', zh: 'R 是多处都有，O 是位置挪了。', phoneZh: 'R 多处都有，O 挪位置' },
  ];
  const steps = [
    { caption: 'TMEM uses lane and column coordinates. One linear address cannot name both.', captionZh: 'TMEM 用 lane 和 column 两个坐标。一个整数不能同时表示它们。', actions: tmemActions, desktopH: 580, phoneH: 400 },
    { caption: `Cell ${fragment.logical} maps to lane ${fragment.laneId}, slot ${fragment.fragmentSlot}. An m8n8 consumer reads the operand there.`, captionZh: `格子 ${fragment.logical} 在 lane ${fragment.laneId} 的 slot ${fragment.fragmentSlot}。m8n8 按这两个坐标取操作数。`, actions: fragmentActions, desktopH: 610, phoneH: 400 },
    { caption: 'In the GPU mesh, replication makes two copies; offset moves one without copying.', captionZh: 'GPU mesh 里，replication 做出两个副本，offset 只挪位置。', actions: replicationActions, desktopH: 580, phoneH: 400 },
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
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone && step === 2 ? 260 : phone ? 230 : 640} y={phone ? 12 : 10} />{/if}
      {#if step === 0}
        <NamedTmem {phone} {phase} action={actionText} />
      {:else if step === 1}
        <NamedFragment {phone} {phase} action={actionText} />
      {:else}
        <NamedReplication {phone} {phase} action={actionText} />
      {/if}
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
