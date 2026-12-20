<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { BLOCK_SCALE_K, BLOCK_SCALE_NVFP4_K_BLK, BLOCK_SCALE_SF_K, BLOCK_SCALE_BLOCKS, BLOCK_SCALE_PROBES, BLOCK_SCALE_EXAMPLE, BLOCK_SCALE_SCALED_SUM, BLOCK_SCALE_C, BLOCK_SCALE_D, BLOCK_SCALE_M, BLOCK_SCALE_SCALE_BYTES, BLOCK_SCALE_SFA_BYTES, BLOCK_SCALE_BASE_LANES, BLOCK_SCALE_BASE_BITS_PER_LANE, BLOCK_SCALE_BASE_BYTES_PER_LANE, BLOCK_SCALE_BASE_TILE_BYTES, BLOCK_SCALE_TCOL_BYTES, BLOCK_SCALE_M_GROUP_COUNT, BLOCK_SCALE_PACK_GROUPS, BLOCK_SCALE_OFFSET_EXAMPLE, BLOCK_SCALE_OFFSET_TARGET, BLOCK_SCALE_OFFSET_LIST, BLOCK_SCALE_PARTITION_SIZE, BLOCK_SCALE_PARTITIONS, BLOCK_SCALE_REPLICATION_STRIDE, BLOCK_SCALE_PHYSICAL_COPIES } from '../../ml-sys/numbers';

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
  const scaleExample = BLOCK_SCALE_EXAMPLE[0];
  const scaleActions: Action[] = [
    {
      en: 'Block 0 contains sixteen A_low=2 and sixteen B_low=1.',
      zh: '第 0 组有 16 个 A_low=2 和 16 个 B_low=1。',
      phoneEn: 'block 0 · 16 A=2 · 16 B=1',
      phoneZh: '第 0 组 · 16 个 A=2 · 16 个 B=1',
    },
    {
      en: `SFA[m,0]=${scaleExample.sfa} scales A: A_real=${scaleExample.aLow}×${scaleExample.sfa}=${scaleExample.aReal}.`,
      zh: `SFA[m,0]=${scaleExample.sfa} 乘 A：A_real=${scaleExample.aLow}×${scaleExample.sfa}=${scaleExample.aReal}。`,
      phoneEn: `SFA=${scaleExample.sfa} · A_real=${scaleExample.aLow}×${scaleExample.sfa}=${scaleExample.aReal}`,
      phoneZh: `SFA=${scaleExample.sfa} · A_real=${scaleExample.aLow}×${scaleExample.sfa}=${scaleExample.aReal}`,
    },
    {
      en: `SFB[n,0]=${scaleExample.sfb} scales B: B_real=${scaleExample.bLow}×${scaleExample.sfb}=${scaleExample.bReal}.`,
      zh: `SFB[n,0]=${scaleExample.sfb} 乘 B：B_real=${scaleExample.bLow}×${scaleExample.sfb}=${scaleExample.bReal}。`,
      phoneEn: `SFB=${scaleExample.sfb} · B_real=${scaleExample.bLow}×${scaleExample.sfb}=${scaleExample.bReal}`,
      phoneZh: `SFB=${scaleExample.sfb} · B_real=${scaleExample.bLow}×${scaleExample.sfb}=${scaleExample.bReal}`,
    },
    {
      en: `The 16 scaled pairs contribute 16×${scaleExample.aReal}×${scaleExample.bReal}=${scaleExample.scaledContribution}.`,
      zh: `16 对缩放后的输入贡献 16×${scaleExample.aReal}×${scaleExample.bReal}=${scaleExample.scaledContribution}。`,
      phoneEn: `16×${scaleExample.aReal}×${scaleExample.bReal}=${scaleExample.scaledContribution}`,
      phoneZh: `16×${scaleExample.aReal}×${scaleExample.bReal}=${scaleExample.scaledContribution}`,
    },
    {
      en: `Setting both scales to 1 would give ${scaleExample.unscaledContribution}. The actual scaled contribution is ${scaleExample.scaledContribution}.`,
      zh: `把两个乘数都设为 1 会得到 ${scaleExample.unscaledContribution}；实际缩放后是 ${scaleExample.scaledContribution}。`,
      phoneEn: `scales=1 → ${scaleExample.unscaledContribution} · actual → ${scaleExample.scaledContribution}`,
      phoneZh: `乘数=1 → ${scaleExample.unscaledContribution} · 实际 → ${scaleExample.scaledContribution}`,
    },
  ];
  const runningTotals = BLOCK_SCALE_EXAMPLE.reduce((totals, block) => [
    ...totals, totals[totals.length - 1] + block.scaledContribution,
  ], [BLOCK_SCALE_C]);
  const runningTotalList = runningTotals.join('→');
  const contributionList = BLOCK_SCALE_EXAMPLE.map((block) => block.scaledContribution).join('+');
  const sumActions: Action[] = [
    {
      en: `C=${BLOCK_SCALE_C} is already in the output cell. No scale block has been added yet.`,
      zh: `输出格已有 C=${BLOCK_SCALE_C}，还没有加入任何一组。`,
      phoneEn: `C=${BLOCK_SCALE_C} · 0 blocks added · running=${runningTotals[0]}`,
      phoneZh: `C=${BLOCK_SCALE_C} · 已加 0 组 · 合计=${runningTotals[0]}`,
    },
    ...BLOCK_SCALE_EXAMPLE.map((block): Action => ({
      en: `Block ${block.sfk} contributes 16×${block.aReal}×${block.bReal}=${block.scaledContribution}; the running total is ${runningTotals[block.sfk + 1]}.`,
      zh: `第 ${block.sfk} 组贡献 16×${block.aReal}×${block.bReal}=${block.scaledContribution}，当前合计 ${runningTotals[block.sfk + 1]}。`,
      phoneEn: `P${block.sfk}=16×${block.aReal}×${block.bReal}=${block.scaledContribution} · running=${runningTotals[block.sfk + 1]}`,
      phoneZh: `P${block.sfk}=16×${block.aReal}×${block.bReal}=${block.scaledContribution} · 合计=${runningTotals[block.sfk + 1]}`,
    })),
    {
      en: `The blocks add ${contributionList}=${BLOCK_SCALE_SCALED_SUM}. C=${BLOCK_SCALE_C} makes D=${BLOCK_SCALE_C}+${BLOCK_SCALE_SCALED_SUM}=${BLOCK_SCALE_D}.`,
      zh: `四组贡献 ${contributionList}=${BLOCK_SCALE_SCALED_SUM}，加上 C=${BLOCK_SCALE_C} 得到 D=${BLOCK_SCALE_D}。`,
      phoneEn: `${contributionList}=${BLOCK_SCALE_SCALED_SUM} · ${BLOCK_SCALE_C}+${BLOCK_SCALE_SCALED_SUM}=${BLOCK_SCALE_D}`,
      phoneZh: `${contributionList}=${BLOCK_SCALE_SCALED_SUM} · ${BLOCK_SCALE_C}+${BLOCK_SCALE_SCALED_SUM}=${BLOCK_SCALE_D}`,
    },
  ];
  const packActions: Action[] = [
    {
      en: `${BLOCK_SCALE_M} A rows each hold ${BLOCK_SCALE_SF_K} one-byte scales: ${BLOCK_SCALE_M}×${BLOCK_SCALE_SF_K}×${BLOCK_SCALE_SCALE_BYTES} B=${BLOCK_SCALE_SFA_BYTES} B.`,
      zh: `${BLOCK_SCALE_M} 个 A 行各有 ${BLOCK_SCALE_SF_K} 个 ${BLOCK_SCALE_SCALE_BYTES} B 乘数：${BLOCK_SCALE_M}×${BLOCK_SCALE_SF_K}×${BLOCK_SCALE_SCALE_BYTES} B=${BLOCK_SCALE_SFA_BYTES} B。`,
      phoneEn: `${BLOCK_SCALE_M} rows × ${BLOCK_SCALE_SF_K} scales × ${BLOCK_SCALE_SCALE_BYTES} B = ${BLOCK_SCALE_SFA_BYTES} B`,
      phoneZh: `${BLOCK_SCALE_M} 行 × ${BLOCK_SCALE_SF_K} 个乘数 × ${BLOCK_SCALE_SCALE_BYTES} B = ${BLOCK_SCALE_SFA_BYTES} B`,
    },
    {
      en: `.32x128b: ${BLOCK_SCALE_BASE_LANES} lanes × ${BLOCK_SCALE_BASE_BITS_PER_LANE} bits = ${BLOCK_SCALE_BASE_LANES} × ${BLOCK_SCALE_BASE_BYTES_PER_LANE} B = ${BLOCK_SCALE_BASE_TILE_BYTES} B.`,
      zh: `.32x128b：${BLOCK_SCALE_BASE_LANES} 个 lane × ${BLOCK_SCALE_BASE_BITS_PER_LANE} bit = ${BLOCK_SCALE_BASE_LANES} × ${BLOCK_SCALE_BASE_BYTES_PER_LANE} B = ${BLOCK_SCALE_BASE_TILE_BYTES} B。`,
      phoneEn: `${BLOCK_SCALE_BASE_LANES} lanes × ${BLOCK_SCALE_BASE_BYTES_PER_LANE} B = ${BLOCK_SCALE_BASE_TILE_BYTES} B · 128 bits = 16 B`,
      phoneZh: `${BLOCK_SCALE_BASE_LANES} 个 lane × ${BLOCK_SCALE_BASE_BYTES_PER_LANE} B = ${BLOCK_SCALE_BASE_TILE_BYTES} B · 128 bit = 16 B`,
    },
    ...BLOCK_SCALE_PACK_GROUPS.map((group): Action => ({
      en: `m=${group.representativeM}: //32 gives row group ${group.mGroup}; %32 gives lane 0. This row fills TCol ${group.tcol}.`,
      zh: `m=${group.representativeM}：//32 得第 ${group.mGroup} 组，%32 得 lane 0，所以这一行进入 TCol ${group.tcol}。`,
      phoneEn: `m=${group.representativeM} → group ${group.mGroup} · lane 0 → TCol ${group.tcol}`,
      phoneZh: `m=${group.representativeM} → 第 ${group.mGroup} 组 · lane 0 → TCol ${group.tcol}`,
    })),
    {
      en: `Four ${BLOCK_SCALE_TCOL_BYTES} B TCol cells fill each lane. SFA and base tile both total ${BLOCK_SCALE_BASE_TILE_BYTES} B.`,
      zh: `每个 lane 装满四个 ${BLOCK_SCALE_TCOL_BYTES} B 的 TCol 格。SFA 和 base tile 都为 ${BLOCK_SCALE_BASE_TILE_BYTES} B。`,
      phoneEn: `${BLOCK_SCALE_BASE_LANES} lanes × ${BLOCK_SCALE_M_GROUP_COUNT} TCol × ${BLOCK_SCALE_TCOL_BYTES} B = ${BLOCK_SCALE_BASE_TILE_BYTES} B`,
      phoneZh: `${BLOCK_SCALE_BASE_LANES} 个 lane × ${BLOCK_SCALE_M_GROUP_COUNT} 个 TCol × ${BLOCK_SCALE_TCOL_BYTES} B = ${BLOCK_SCALE_BASE_TILE_BYTES} B`,
    },
  ];
  const offsetTarget = BLOCK_SCALE_OFFSET_TARGET;
  const offsetListText = BLOCK_SCALE_OFFSET_LIST.join(',');
  const offsetActions: Action[] = [
    {
      en: `SFA[${offsetTarget.m},${offsetTarget.sfk}] means A row ${offsetTarget.m}, scale block ${offsetTarget.sfk}.`,
      zh: `SFA[${offsetTarget.m},${offsetTarget.sfk}] 表示 A 第 ${offsetTarget.m} 行、第 ${offsetTarget.sfk} 组的乘数。`,
      phoneEn: `SFA[${offsetTarget.m},${offsetTarget.sfk}] · row ${offsetTarget.m} · sfk ${offsetTarget.sfk}`,
      phoneZh: `SFA[${offsetTarget.m},${offsetTarget.sfk}] · 第 ${offsetTarget.m} 行 · 第 ${offsetTarget.sfk} 组`,
    },
    {
      en: `${offsetTarget.m} % 32 = ${offsetTarget.localLane} and ${offsetTarget.m} // 32 = ${offsetTarget.mGroup}, so it uses local lane ${offsetTarget.localLane} and TCol ${offsetTarget.tcol}.`,
      zh: `${offsetTarget.m} % 32 = ${offsetTarget.localLane}，${offsetTarget.m} // 32 = ${offsetTarget.mGroup}，所以它使用 local lane ${offsetTarget.localLane} 和 TCol ${offsetTarget.tcol}。`,
      phoneEn: `${offsetTarget.m}%32=${offsetTarget.localLane} · ${offsetTarget.m}//32=${offsetTarget.mGroup} → lane ${offsetTarget.localLane} · TCol ${offsetTarget.tcol}`,
      phoneZh: `${offsetTarget.m}%32=${offsetTarget.localLane} · ${offsetTarget.m}//32=${offsetTarget.mGroup} → lane ${offsetTarget.localLane} · TCol ${offsetTarget.tcol}`,
    },
    {
      en: `sfk=${offsetTarget.sfk} selects byte ${offsetTarget.byte} inside that four-byte TCol cell.`,
      zh: `sfk=${offsetTarget.sfk} 选中这个四字节 TCol 格里的第 ${offsetTarget.byte} 字节。`,
      phoneEn: `byte = sfk = ${offsetTarget.byte} · inside TCol ${offsetTarget.tcol}`,
      phoneZh: `byte = sfk = ${offsetTarget.byte} · 在 TCol ${offsetTarget.tcol} 内`,
    },
    {
      en: `byte_offset = TCol×4 + byte = ${offsetTarget.tcol}×4+${offsetTarget.byte} = ${offsetTarget.byteOffset} B inside local lane ${offsetTarget.localLane}.`,
      zh: `byte_offset = TCol×4 + byte = ${offsetTarget.tcol}×4+${offsetTarget.byte} = ${offsetTarget.byteOffset} B，这是 local lane ${offsetTarget.localLane} 内的位置。`,
      phoneEn: `offset = ${offsetTarget.tcol}×4+${offsetTarget.byte} = ${offsetTarget.byteOffset} B · inside lane ${offsetTarget.localLane}`,
      phoneZh: `offset = ${offsetTarget.tcol}×4+${offsetTarget.byte} = ${offsetTarget.byteOffset} B · 在 lane ${offsetTarget.localLane} 内`,
    },
    {
      en: `Rows 0, 32, 64 and 96 with sfk=2 have offsets ${offsetListText} B: four different cells, not copies.`,
      zh: `第 0、32、64、96 行的 sfk=2，offset 分别为 ${offsetListText} B：四个不同的格，不是副本。`,
      phoneEn: `sfk=2 · offsets ${offsetListText} B · four different cells`,
      phoneZh: `sfk=2 · offset ${offsetListText} B · 四个不同的格`,
    },
    {
      en: `Target offset = ${offsetTarget.byteOffset} B. Copies and SFB are not covered yet.`,
      zh: `目标 offset = ${offsetTarget.byteOffset} B。复制和 SFB 暂不展开。`,
      phoneEn: `target offset = ${offsetTarget.byteOffset} B · no copies or SFB yet`,
      phoneZh: `目标 offset = ${offsetTarget.byteOffset} B · 复制和 SFB 暂不展开`,
    },
  ];
  const replicationActions: Action[] = [
    {
      en: `Step 5 located SFA[${offsetTarget.m},${offsetTarget.sfk}] at local lane ${offsetTarget.localLane}, TCol ${offsetTarget.tcol}, byte ${offsetTarget.byte}, offset ${offsetTarget.byteOffset} B.`,
      zh: `第 5 步把 SFA[${offsetTarget.m},${offsetTarget.sfk}] 定位到 local lane ${offsetTarget.localLane}、TCol ${offsetTarget.tcol}、byte ${offsetTarget.byte}、offset ${offsetTarget.byteOffset} B。`,
      phoneEn: `Step 5 · SFA[${offsetTarget.m},${offsetTarget.sfk}] · lane ${offsetTarget.localLane} · TCol ${offsetTarget.tcol} · byte ${offsetTarget.byte} · ${offsetTarget.byteOffset} B`,
      phoneZh: `第 5 步 · SFA[${offsetTarget.m},${offsetTarget.sfk}] · lane ${offsetTarget.localLane} · TCol ${offsetTarget.tcol} · byte ${offsetTarget.byte} · ${offsetTarget.byteOffset} B`,
    },
    {
      en: `The MMA reads four ${BLOCK_SCALE_PARTITION_SIZE}-lane partitions. .warpx4 multicasts the packed tile to each one.`,
      zh: `MMA 读取四个 ${BLOCK_SCALE_PARTITION_SIZE}-lane partition。.warpx4 把装好的 tile 组播到每一个。`,
      phoneEn: `4 partitions × ${BLOCK_SCALE_PARTITION_SIZE} lanes · .warpx4 copies the tile`,
      phoneZh: `4 个 partition × ${BLOCK_SCALE_PARTITION_SIZE} lane · .warpx4 复制 tile`,
    },
    ...BLOCK_SCALE_PARTITIONS.map((partition): Action => ({
      en: `p=${partition.p}: TLane = ${offsetTarget.localLane} + ${BLOCK_SCALE_REPLICATION_STRIDE}×${partition.p} = ${partition.tlane}. The same byte is now at (${partition.tlane},${partition.tcol},${partition.byte}).`,
      zh: `p=${partition.p}：TLane = ${offsetTarget.localLane} + ${BLOCK_SCALE_REPLICATION_STRIDE}×${partition.p} = ${partition.tlane}。同一个字节到了 (${partition.tlane},${partition.tcol},${partition.byte})。`,
      phoneEn: `p=${partition.p} · TLane=${offsetTarget.localLane}+${BLOCK_SCALE_REPLICATION_STRIDE}×${partition.p}=${partition.tlane} · (${partition.tlane},${partition.tcol},${partition.byte})`,
      phoneZh: `p=${partition.p} · TLane=${offsetTarget.localLane}+${BLOCK_SCALE_REPLICATION_STRIDE}×${partition.p}=${partition.tlane} · (${partition.tlane},${partition.tcol},${partition.byte})`,
    })),
    {
      en: `R[4:${BLOCK_SCALE_REPLICATION_STRIDE}@TLane] records ${BLOCK_SCALE_PHYSICAL_COPIES} copies. Step 5's four cells held different source bytes.`,
      zh: `R[4:${BLOCK_SCALE_REPLICATION_STRIDE}@TLane] 记录 ${BLOCK_SCALE_PHYSICAL_COPIES} 个副本。第 5 步的四个格是不同的来源字节。`,
      phoneEn: `R4 = ${BLOCK_SCALE_PHYSICAL_COPIES} copies · Step 5 held different cells`,
      phoneZh: `R4 = ${BLOCK_SCALE_PHYSICAL_COPIES} 个副本 · 第 5 步是不同格`,
    },
  ];
  const steps = [{
    caption: `NVFP4 shares one scale across 16 K values. K=${BLOCK_SCALE_K} therefore needs four scale blocks.`,
    captionZh: `NVFP4 每 16 个 K 值共用一个乘数。K=${BLOCK_SCALE_K} 因此分成 4 组。`,
    actions: blockActions, desktopH: 600, phoneH: 360,
  }, {
    caption: `A and B use separate scales. Block 0 contributes 16 × (2×1) × (1×0.5) = ${scaleExample.scaledContribution}.`,
    captionZh: `A、B 各自先乘自己的乘数。第 0 组得到 16×(2×1)×(1×0.5)=${scaleExample.scaledContribution}。`,
    actions: scaleActions, desktopH: 600, phoneH: 360,
  }, {
    caption: `Four blocks contribute ${contributionList.replaceAll('+', ', ')}. Adding C=${BLOCK_SCALE_C} gives D=${BLOCK_SCALE_D}.`,
    captionZh: `四组分别贡献 ${contributionList.replaceAll('+', '、')}。加上已有的 C=${BLOCK_SCALE_C}，输出格得到 D=${BLOCK_SCALE_D}。`,
    actions: sumActions, desktopH: 600, phoneH: 360,
  }, {
    caption: `${BLOCK_SCALE_M} SFA rows need ${BLOCK_SCALE_SFA_BYTES} bytes. The base tile packs them into ${BLOCK_SCALE_BASE_LANES} lanes.`,
    captionZh: `${BLOCK_SCALE_M} 行 SFA 共 ${BLOCK_SCALE_SFA_BYTES} B。base tile 把它们分进 ${BLOCK_SCALE_BASE_LANES} 个 lane。`,
    actions: packActions, desktopH: 600, phoneH: 360,
  }, {
    caption: `SFA[${offsetTarget.m},${offsetTarget.sfk}] selects TCol ${offsetTarget.tcol} and byte ${offsetTarget.byte}. Its offset is ${offsetTarget.tcol}×4+${offsetTarget.byte}=${offsetTarget.byteOffset} B inside local lane ${offsetTarget.localLane}.`,
    captionZh: `SFA[${offsetTarget.m},${offsetTarget.sfk}] 在 TCol ${offsetTarget.tcol} 的第 ${offsetTarget.byte} 字节。在 local lane 0 内，offset=${offsetTarget.tcol}×4+${offsetTarget.byte}=${offsetTarget.byteOffset} B。`,
    actions: offsetActions, desktopH: 600, phoneH: 360,
  }, {
    caption: `.warpx4 copies SFA[${offsetTarget.m},${offsetTarget.sfk}] into four partitions. TLane becomes 0, 32, 64, 96; TCol and byte stay ${offsetTarget.tcol}.`,
    captionZh: `.warpx4 把 SFA[${offsetTarget.m},${offsetTarget.sfk}] 复制到四个 partition。TLane 变为 0、32、64、96；TCol 和 byte 仍为 ${offsetTarget.tcol}。`,
    actions: replicationActions, desktopH: 600, phoneH: 360,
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
  const completedBlocks = $derived(Math.min(phase, BLOCK_SCALE_EXAMPLE.length));
  const runningTotal = $derived(runningTotals[completedBlocks]);
  const scaledBlockState = (index: number) => phase < index + 1 ? 'waiting' : phase === index + 1 ? 'current' : 'complete';
  const packGroupState = (index: number) => phase < index + 2 ? 'waiting' : phase === index + 2 ? 'current' : 'complete';
  const replicaState = (p: number) => phase < p + 2 ? 'waiting' : phase === p + 2 ? 'current' : 'complete';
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
      {:else if step === 1}
        <text x={phone ? 8 : 20} y={phone ? 20 : 30} class="title">{t('Block 0: unscaled 32 → scaled 16', '第 0 组：未缩放 32 → 缩放后 16')}</text>
        <text x={phone ? 8 : 20} y={phone ? 40 : 52} class="label">{t('SFA scales the A input; SFB scales the B input.', 'SFA 乘 A 输入，SFB 乘 B 输入。')}</text>
        <text x={phone ? 8 : 20} y={phone ? 56 : 72} class="label">{t('A_real = A_low × SFA · B_real = B_low × SFB', 'A_real = A_low × SFA · B_real = B_low × SFB')}</text>
        <text x={phone ? 8 : 20} y={phone ? 76 : 94} class="action">{actionText}</text>
        <g data-mech="blue-key">
          <rect x={phone ? 230 : 590} y={phone ? 306 : 60} width={phone ? 9 : 12} height={phone ? 9 : 12} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 245 : 608} y={phone ? 315 : 71} class="tag">{t('current', '当前')}</text>
        </g>

        {#if !phone}
          <rect x="20" y="120" width="330" height="340" rx="10" fill="var(--panel)" stroke={phase === FINAL_PHASE ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase < FINAL_PHASE ? '5 4' : undefined} />
          <rect x="370" y="120" width="330" height="340" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="36" y="145" class="boxtitle">{t('COUNTERFACTUAL · every scale = 1', '反事实 · 两个乘数都为 1')}</text>
          <text x="386" y="145" class="boxtitle">{t('ACTUAL · block-scaled', '实际 · 按块缩放')}</text>

          <g data-mech="scale-a" data-record="scale-a" data-state={phase < 1 ? 'waiting' : phase === 1 ? 'current' : 'complete'} data-values={`SFA=${scaleExample.sfa};A_low=${scaleExample.aLow};A_real=${scaleExample.aReal}`} class:current-field={phase === 1}>
            <text x="386" y="180" class="small">16 × A_low={scaleExample.aLow}</text>
            {#if phase >= 1}
              <text x="386" y="205" class="mono">SFA[m,0]={scaleExample.sfa}</text>
              <text x="386" y="230" class="mono">A_real={scaleExample.aLow}×{scaleExample.sfa}={scaleExample.aReal}</text>
            {:else}<text x="386" y="207" class="small">{t('SFA waiting', '等待 SFA')}</text>{/if}
            {#if phase === FINAL_PHASE}
              <text x="36" y="180" class="small">16 × A_low={scaleExample.aLow}</text>
              <text x="36" y="205" class="mono">SFA[m,0]=1</text>
              <text x="36" y="230" class="mono">A_real={scaleExample.aLow}×1={scaleExample.aLow}</text>
            {/if}
          </g>
          <g data-mech="scale-b" data-record="scale-b" data-state={phase < 2 ? 'waiting' : phase === 2 ? 'current' : 'complete'} data-values={`SFB=${scaleExample.sfb};B_low=${scaleExample.bLow};B_real=${scaleExample.bReal}`} class:current-field={phase === 2}>
            <text x="386" y="275" class="small">16 × B_low={scaleExample.bLow}</text>
            {#if phase >= 2}
              <text x="386" y="300" class="mono">SFB[n,0]={scaleExample.sfb}</text>
              <text x="386" y="325" class="mono">B_real={scaleExample.bLow}×{scaleExample.sfb}={scaleExample.bReal}</text>
            {:else}<text x="386" y="302" class="small">{t('SFB waiting', '等待 SFB')}</text>{/if}
            {#if phase === FINAL_PHASE}
              <text x="36" y="275" class="small">16 × B_low={scaleExample.bLow}</text>
              <text x="36" y="300" class="mono">SFB[n,0]=1</text>
              <text x="36" y="325" class="mono">B_real={scaleExample.bLow}×1={scaleExample.bLow}</text>
            {/if}
          </g>
          <g data-mech="block-product" data-record="block-product" data-state={phase < 3 ? 'waiting' : phase === 3 ? 'current' : 'complete'} data-values={`pairs=16;scaled=${scaleExample.scaledContribution}`} class:current-field={phase === 3}>
            {#if phase >= 3}
              <text x="386" y="385" class="boxtitle">{t('contribution', '本组贡献')}</text>
              <text x="386" y="415" class="total">16×{scaleExample.aReal}×{scaleExample.bReal}={scaleExample.scaledContribution}</text>
            {:else}<text x="386" y="395" class="small">{t('product waiting', '等待乘积')}</text>{/if}
          </g>
          <g data-mech="unscaled-product" data-record="unscaled-product" data-state={phase === FINAL_PHASE ? 'current' : 'waiting'} data-values={`counterfactualScales=1;unscaled=${scaleExample.unscaledContribution}`} class:current-field={phase === FINAL_PHASE}>
            {#if phase === FINAL_PHASE}
              <text x="36" y="385" class="boxtitle">{t('unscaled contribution', '未缩放贡献')}</text>
              <text x="36" y="415" class="total">16×{scaleExample.aLow}×{scaleExample.bLow}={scaleExample.unscaledContribution}</text>
            {/if}
          </g>
        {:else}
          <rect x="6" y="92" width="140" height="210" rx="8" fill="var(--panel)" stroke={phase === FINAL_PHASE ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase < FINAL_PHASE ? '4 3' : undefined} />
          <rect x="154" y="92" width="140" height="210" rx="8" fill="var(--panel)" stroke="var(--line)" />
          <text x="14" y="110" class="boxtitle">{t('scales = 1', '乘数 = 1')}</text>
          <text x="162" y="110" class="boxtitle">{t('ACTUAL', '实际')}</text>

          <g data-mech="scale-a" data-record="scale-a" data-state={phase < 1 ? 'waiting' : phase === 1 ? 'current' : 'complete'} data-values={`SFA=${scaleExample.sfa};A_low=${scaleExample.aLow};A_real=${scaleExample.aReal}`} class:current-field={phase === 1}>
            <text x="162" y="132" class="small">16×A={scaleExample.aLow}</text>
            {#if phase >= 1}
              <text x="162" y="152" class="mono">SFA={scaleExample.sfa}</text>
              <text x="162" y="172" class="mono">A_real={scaleExample.aReal}</text>
            {:else}<text x="162" y="154" class="small">{t('SFA waiting', '等待 SFA')}</text>{/if}
            {#if phase === FINAL_PHASE}
              <text x="14" y="132" class="small">16×A={scaleExample.aLow}</text>
              <text x="14" y="152" class="mono">SFA=1</text>
              <text x="14" y="172" class="mono">A_real={scaleExample.aLow}</text>
            {/if}
          </g>
          <g data-mech="scale-b" data-record="scale-b" data-state={phase < 2 ? 'waiting' : phase === 2 ? 'current' : 'complete'} data-values={`SFB=${scaleExample.sfb};B_low=${scaleExample.bLow};B_real=${scaleExample.bReal}`} class:current-field={phase === 2}>
            <text x="162" y="194" class="small">16×B={scaleExample.bLow}</text>
            {#if phase >= 2}
              <text x="162" y="214" class="mono">SFB={scaleExample.sfb}</text>
              <text x="162" y="234" class="mono">B_real={scaleExample.bReal}</text>
            {:else}<text x="162" y="216" class="small">{t('SFB waiting', '等待 SFB')}</text>{/if}
            {#if phase === FINAL_PHASE}
              <text x="14" y="194" class="small">16×B={scaleExample.bLow}</text>
              <text x="14" y="214" class="mono">SFB=1</text>
              <text x="14" y="234" class="mono">B_real={scaleExample.bLow}</text>
            {/if}
          </g>
          <g data-mech="block-product" data-record="block-product" data-state={phase < 3 ? 'waiting' : phase === 3 ? 'current' : 'complete'} data-values={`pairs=16;scaled=${scaleExample.scaledContribution}`} class:current-field={phase === 3}>
            {#if phase >= 3}
              <text x="162" y="262" class="boxtitle">{t('contribution', '本组贡献')}</text>
              <text x="162" y="284" class="total">16×{scaleExample.aReal}×{scaleExample.bReal}={scaleExample.scaledContribution}</text>
            {:else}<text x="162" y="272" class="small">{t('waiting', '等待乘积')}</text>{/if}
          </g>
          <g data-mech="unscaled-product" data-record="unscaled-product" data-state={phase === FINAL_PHASE ? 'current' : 'waiting'} data-values={`counterfactualScales=1;unscaled=${scaleExample.unscaledContribution}`} class:current-field={phase === FINAL_PHASE}>
            {#if phase === FINAL_PHASE}
              <text x="14" y="262" class="boxtitle">{t('unscaled', '未缩放')}</text>
              <text x="14" y="284" class="total">16×{scaleExample.aLow}×{scaleExample.bLow}={scaleExample.unscaledContribution}</text>
            {/if}
          </g>
        {/if}
        {#if phase === FINAL_PHASE}
          <text x={phone ? 8 : 20} y={phone ? 328 : 510} class="action">{t('Next: what do all four blocks add to D?', '下一步：四组合起来给 D 加多少？')}</text>
        {/if}
        <text x={W / 2} y={H - 10} class="footnote" text-anchor="middle">{phone ? t('constructed arithmetic · no GPU ran', '构造算术 · 未运行 GPU') : t('exact teaching arithmetic · counterfactual sets both scales to 1 · no GPU ran', '精确教学算术 · 反事实把两个乘数设为 1 · 未运行 GPU')}</text>
      {:else if step === 2}
        <text x={phone ? 8 : 20} y={phone ? 20 : 30} class="title">{phone ? t(`Four blocks: 96 + C=${BLOCK_SCALE_C} → D=${BLOCK_SCALE_D}`, `四组贡献 96，C=${BLOCK_SCALE_C} 得到 D=${BLOCK_SCALE_D}`) : t('Four scaled blocks accumulate into one output cell', '四个缩放后的分组累加进同一个输出格')}</text>
        <text x={phone ? 8 : 20} y={phone ? 38 : 52} class="label">{phone ? t('Each block scales its own 16 pairs.', '每组缩放自己的 16 对输入。') : t('Each block applies its own SFA and SFB to 16 A/B pairs.', '每组用自己的 SFA 和 SFB 缩放 16 对 A／B 输入。')}</text>
        <text x={phone ? 8 : 20} y={phone ? 53 : 72} class="label">{phone ? t(`P_sfk = block contribution · C=${BLOCK_SCALE_C} starts in the cell`, `P_sfk = 本组贡献 · 输出格已有 C=${BLOCK_SCALE_C}`) : t(`P_sfk = one block's contribution · C=${BLOCK_SCALE_C} is already in the output cell`, `P_sfk = 一组的贡献 · 输出格已有 C=${BLOCK_SCALE_C}`)}</text>
        <text x={phone ? 8 : 20} y={phone ? 69 : 94} class="action">{actionText}</text>

        {#each BLOCK_SCALE_EXAMPLE as block}
          {@const x = phone ? 8 : 20}
          {@const y = phone ? 82 + block.sfk * 45 : 118 + block.sfk * 82}
          <g data-mech="dot-block" data-record={`dot-block-${block.sfk}`} data-state={scaledBlockState(block.sfk)} data-values={`sfk=${block.sfk};pairs=16;A_low=${block.aLow};SFA=${block.sfa};A_real=${block.aReal};B_low=${block.bLow};SFB=${block.sfb};B_real=${block.bReal};contribution=${block.scaledContribution}`} class:current-field={phase === block.sfk + 1}>
            <rect x={x} y={y} width={phone ? 284 : 680} height={phone ? 42 : 74} rx="7" fill={phase === block.sfk + 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === block.sfk + 1 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase < block.sfk + 1 ? '4 3' : undefined} opacity={phase < block.sfk + 1 ? 0.55 : 1} />
            <text x={x + 10} y={y + (phone ? 12 : 21)} class="boxtitle">sfk {block.sfk} · k={BLOCK_SCALE_BLOCKS[block.sfk].start}{phone ? '–' : '…'}{BLOCK_SCALE_BLOCKS[block.sfk].end} · 16 {t('pairs', '对')}</text>
            {#if phase > block.sfk}
              <text x={x + 10} y={y + (phone ? 26 : 46)} class="mono">A_real={block.aLow}×{block.sfa}={block.aReal} · B_real={block.bLow}×{block.sfb}={block.bReal}</text>
              <text x={x + 10} y={y + (phone ? 40 : 68)} class="mono">P{block.sfk}=16×{block.aReal}×{block.bReal}={block.scaledContribution}</text>
            {:else}
              <text x={x + 10} y={y + (phone ? 26 : 46)} class="small">A_low={block.aLow} SFA={block.sfa} · B_low={block.bLow} SFB={block.sfb}</text>
              <text x={x + 10} y={y + (phone ? 40 : 68)} class="small">{t('waiting to scale and add', '等待缩放并加入')}</text>
            {/if}
          </g>
        {/each}

        <rect x={phone ? 8 : 20} y={phone ? 268 : 452} width={phone ? 284 : 680} height={phone ? 48 : 86} rx="8" fill="var(--panel)" stroke="var(--line)" />
        {#if phase < FINAL_PHASE}
          <g data-mech="start-c" data-record="start-c" data-state={phase === 0 ? 'current' : 'complete'} data-values={`C=${BLOCK_SCALE_C}`} class:current-field={phase === 0}>
            <text x={phone ? 18 : 34} y={phone ? 282 : 476} class="small">C={BLOCK_SCALE_C} · {t('already in the output cell', '输出格已有')}</text>
          </g>
        {/if}
        {#if phase < FINAL_PHASE}
          <g data-mech="running-total" data-record="running-total" data-state="updated" data-values={`completed=${completedBlocks};parts=${BLOCK_SCALE_EXAMPLE.slice(0, completedBlocks).map((block) => block.scaledContribution).join(',')};total=${runningTotal}`}>
            <text x={phone ? 18 : 34} y={phone ? 301 : 503} class="total">{t('running total', '当前合计')} = {runningTotal} · {completedBlocks}/4 {t('blocks', '组')}</text>
          </g>
          <g data-mech="blue-key">
            <rect x={phone ? 230 : 600} y={phone ? 273 : 460} width={phone ? 9 : 12} height={phone ? 9 : 12} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={phone ? 245 : 618} y={phone ? 282 : 471} class="tag">{t('current', '当前')}</text>
          </g>
        {:else}
          <g data-mech="dot-sum" data-record="dot-sum" data-state="complete" data-values={`running=${runningTotals.join(',')};parts=${contributionList};scaledSum=${BLOCK_SCALE_SCALED_SUM};C=${BLOCK_SCALE_C};D=${BLOCK_SCALE_D}`}>
            <text x={phone ? 18 : 34} y={phone ? 282 : 476} class="boxtitle">{runningTotalList} · D=C+P0+P1+P2+P3</text>
            <text x={phone ? 18 : 34} y={phone ? 301 : 505} class="total">{contributionList}={BLOCK_SCALE_SCALED_SUM} · D={BLOCK_SCALE_C}+{BLOCK_SCALE_SCALED_SUM}={BLOCK_SCALE_D}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} class="footnote" text-anchor="middle">{phone ? t('constructed · teaching order · no GPU ran', '构造算例 · 顺序仅为教学 · 未运行 GPU') : t('constructed exact arithmetic · 0→3 is a teaching order · no GPU ran', '构造精确算术 · 0→3 只是教学顺序 · 未运行 GPU')}</text>
      {:else if step === 3}
        <text x={phone ? 8 : 20} y={phone ? 20 : 30} class="title">{phone ? t(`${BLOCK_SCALE_M} rows → ${BLOCK_SCALE_BASE_LANES} lanes · ${BLOCK_SCALE_SFA_BYTES} B`, `${BLOCK_SCALE_M} 行 → ${BLOCK_SCALE_BASE_LANES} 个 lane · ${BLOCK_SCALE_SFA_BYTES} B`) : t(`Pack ${BLOCK_SCALE_M} SFA rows into one ${BLOCK_SCALE_BASE_LANES}-lane base tile`, `把 ${BLOCK_SCALE_M} 行 SFA 装进一个 ${BLOCK_SCALE_BASE_LANES}-lane base tile`)}</text>
        <text x={phone ? 8 : 20} y={phone ? 38 : 52} class="label">{phone ? t(`new SFA example · M=${BLOCK_SCALE_M} A rows · ${BLOCK_SCALE_SF_K} scales/row`, `新 SFA 算例 · M=${BLOCK_SCALE_M} 个 A 行 · 每行 ${BLOCK_SCALE_SF_K} 个乘数`) : t(`NEW STORAGE EXAMPLE · M=${BLOCK_SCALE_M} A rows · SF_K=${BLOCK_SCALE_SF_K} scales per row · 1 scale = 1 B`, `新存储算例 · M=${BLOCK_SCALE_M} 个 A 行 · 每行 SF_K=${BLOCK_SCALE_SF_K} 个乘数 · 每个 1 B`)}</text>
        <text x={phone ? 8 : 20} y={phone ? 54 : 72} class="label">{phone ? t('base tile = copy block · 128 bits = 16 B', 'base tile = 搬运块 · 128 bit = 16 B') : t('base tile = tcgen05.cp block · lane = row slot · TCol = 4 B cell', 'base tile = tcgen05.cp 搬运块 · lane = 行位置 · TCol = 4 B 列格')}</text>
        {#if phone}<text x="8" y="70" class="label">{t('lane = row slot · TCol = 4 B cell', 'lane = 行位置 · TCol = 4 B 列格')}</text>{/if}
        <text x={phone ? 8 : 20} y={phone ? 90 : 94} class="action">{actionText}</text>

        <g data-mech="logical-sfa" data-record="logical-sfa-bytes" data-state={phase === 0 ? 'current' : 'complete'} data-values={`M=${BLOCK_SCALE_M};SF_K=${BLOCK_SCALE_SF_K};scaleBytes=${BLOCK_SCALE_SCALE_BYTES};totalBytes=${BLOCK_SCALE_SFA_BYTES}`} class:current-field={phase === 0}>
          <rect x={phone ? 8 : 20} y={phone ? 102 : 126} width={phone ? 138 : 300} height={phone ? 46 : 90} rx="8" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? 16 : 32} y={phone ? 115 : 148} class="boxtitle">{t('LOGICAL SFA', '逻辑 SFA')} · M={BLOCK_SCALE_M}</text>
          {#if !phone}<text x="32" y="174" class="small">{BLOCK_SCALE_M} rows × {BLOCK_SCALE_SF_K} scales × {BLOCK_SCALE_SCALE_BYTES} B</text>{/if}
          <text x={phone ? 16 : 32} y={phone ? 135 : 200} class="total">{phone ? `${BLOCK_SCALE_M}×${BLOCK_SCALE_SF_K}×${BLOCK_SCALE_SCALE_BYTES} B = ${BLOCK_SCALE_SFA_BYTES} B` : `= ${BLOCK_SCALE_SFA_BYTES} B`}</text>
        </g>
        <g data-mech="base-shape" data-record="base-tile-shape" data-state={phase < 1 ? 'waiting' : phase === 1 ? 'current' : 'complete'} data-values={`lanes=${BLOCK_SCALE_BASE_LANES};bitsPerLane=${BLOCK_SCALE_BASE_BITS_PER_LANE};bytesPerLane=${BLOCK_SCALE_BASE_BYTES_PER_LANE};totalBytes=${BLOCK_SCALE_BASE_TILE_BYTES}`} class:current-field={phase === 1}>
          <rect x={phone ? 154 : 400} y={phone ? 102 : 126} width={phone ? 138 : 300} height={phone ? 46 : 90} rx="8" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase < 1 ? '4 3' : undefined} opacity={phase < 1 ? 0.55 : 1} />
          <text x={phone ? 162 : 412} y={phone ? 115 : 148} class="boxtitle">.32x128b · BASE TILE</text>
          {#if phase >= 1}
            {#if !phone}<text x="412" y="174" class="small">{BLOCK_SCALE_BASE_LANES} lanes × {BLOCK_SCALE_BASE_BITS_PER_LANE} bits = {BLOCK_SCALE_BASE_LANES} × {BLOCK_SCALE_BASE_BYTES_PER_LANE} B</text>{/if}
            <text x={phone ? 162 : 412} y={phone ? 135 : 200} class="total">{phone ? `${BLOCK_SCALE_BASE_LANES} × ${BLOCK_SCALE_BASE_BYTES_PER_LANE} B = ${BLOCK_SCALE_BASE_TILE_BYTES} B` : `= ${BLOCK_SCALE_BASE_TILE_BYTES} B`}</text>
          {:else}
            <text x={phone ? 162 : 412} y={phone ? 134 : 180} class="small">{t('waiting for base shape', '等待 base shape')}</text>
          {/if}
        </g>

        <text x={phone ? 8 : 20} y={phone ? 164 : 240} class="label">{phone ? t('lane=m%32 · group=m//32 · TCol=group · % = remainder', 'lane=m%32 · group=m//32 · TCol=group · % = 余数') : t('lane=m%32 · row group=m//32=TCol · % = remainder · // drops it', 'lane=m%32 · 行组=m//32=TCol · % = 余数 · // 丢余数')}</text>
        {#each BLOCK_SCALE_PACK_GROUPS as group}
          {@const leftX = phone ? 8 : 20}
          {@const rightX = phone ? 154 : 400}
          {@const y = phone ? 174 + group.mGroup * 35 : 270 + group.mGroup * 64}
          <g data-mech="pack-group" data-record={`pack-group-${group.mGroup}`} data-state={packGroupState(group.mGroup)} data-values={`representativeM=${group.representativeM};localLane=0;Mgroup=${group.mGroup};TCol=${group.tcol};rows=${group.start}-${group.end};rowBytes=${BLOCK_SCALE_SF_K};groupBytes=${BLOCK_SCALE_BASE_LANES * BLOCK_SCALE_SF_K}`} class:current-field={phase === group.mGroup + 2}>
            <rect x={leftX} y={y} width={phone ? 138 : 300} height={phone ? 31 : 54} rx="6" fill={phase === group.mGroup + 2 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === group.mGroup + 2 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase < group.mGroup + 2 ? '4 3' : undefined} opacity={phase < group.mGroup + 2 ? 0.55 : 1} />
            <rect x={rightX} y={y} width={phone ? 138 : 300} height={phone ? 31 : 54} rx="6" fill={phase === group.mGroup + 2 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === group.mGroup + 2 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase < group.mGroup + 2 ? '4 3' : undefined} opacity={phase < group.mGroup + 2 ? 0.55 : 1} />
            <text x={leftX + 8} y={y + (phone ? 10 : 19)} class="boxtitle">{phone ? t('group', '行组') : t('row group', '行组')} {group.mGroup} · m={group.start}{phone ? '–' : '…'}{group.end}</text>
            <text x={leftX + 8} y={y + (phone ? 24 : 42)} class="small">{BLOCK_SCALE_BASE_LANES} rows × {BLOCK_SCALE_SF_K} B = {BLOCK_SCALE_BASE_LANES * BLOCK_SCALE_SF_K} B</text>
            {#if phase >= group.mGroup + 2}
              <text x={rightX + 8} y={y + (phone ? 10 : 19)} class="boxtitle">{phone ? `TCol ${group.tcol} · SFA[${group.representativeM},0:4]` : `TCol ${group.tcol} · lane 0 ← SFA[${group.representativeM},0:4]`}</text>
              <text x={rightX + 8} y={y + (phone ? 24 : 42)} class="small">{phone ? '32 rows → lanes 0…31' : `m ${group.start}…${group.end} distributed across lanes 0…31`}</text>
            {:else}
              <text x={rightX + 8} y={y + (phone ? 10 : 19)} class="boxtitle">TCol {group.tcol} · {t('waiting', '等待')}</text>
              <text x={rightX + 8} y={y + (phone ? 24 : 42)} class="small">{phone ? 'group' : 'row group'} {group.mGroup} {t('not packed', '尚未装入')}</text>
            {/if}
          </g>
        {/each}
        {#if phase < FINAL_PHASE}
          <g data-mech="blue-key">
            <rect x={phone ? 230 : 600} y={phone ? 316 : 530} width={phone ? 9 : 12} height={phone ? 9 : 12} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={phone ? 245 : 618} y={phone ? 325 : 541} class="tag">{t('current', '当前')}</text>
          </g>
        {:else}
          <g data-mech="base-tile-total" data-record="base-tile-total" data-state="complete" data-values={`rows=${BLOCK_SCALE_M};lanes=${BLOCK_SCALE_BASE_LANES};Mgroups=${BLOCK_SCALE_M_GROUP_COUNT};TColBytes=${BLOCK_SCALE_TCOL_BYTES};totalBytes=${BLOCK_SCALE_BASE_TILE_BYTES}`}>
            <text x={phone ? 8 : 20} y={phone ? 330 : 550} class="total">{phone ? `${BLOCK_SCALE_BASE_LANES} lanes × ${BLOCK_SCALE_M_GROUP_COUNT} TCol × ${BLOCK_SCALE_TCOL_BYTES} B = ${BLOCK_SCALE_BASE_TILE_BYTES} B · ${BLOCK_SCALE_M} rows packed` : `${BLOCK_SCALE_M} rows = ${BLOCK_SCALE_BASE_LANES} lanes × ${BLOCK_SCALE_M_GROUP_COUNT} row groups · ${BLOCK_SCALE_BASE_LANES} lanes × ${BLOCK_SCALE_M_GROUP_COUNT} TCol × ${BLOCK_SCALE_TCOL_BYTES} B = ${BLOCK_SCALE_BASE_TILE_BYTES} B`}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} class="footnote" text-anchor="middle">{phone ? t('base packing only · no replication or GPU run', '仅 base packing · 未展开复制 · 未运行 GPU') : t('base packing only · replication and performance not covered · no GPU ran', '仅 base packing · 不展开复制和性能 · 未运行 GPU')}</text>
      {:else if step === 4}
        <text x={phone ? 8 : 20} y={phone ? 20 : 30} class="title">{phone ? t(`SFA[${offsetTarget.m},${offsetTarget.sfk}] → offset ${offsetTarget.byteOffset} B`, `SFA[${offsetTarget.m},${offsetTarget.sfk}] → offset ${offsetTarget.byteOffset} B`) : t('Find one SFA byte inside local lane 0', '在 local lane 0 内找到一个 SFA 字节')}</text>
        <text x={phone ? 8 : 20} y={phone ? 38 : 52} class="label">{phone ? t('Step 4 chose TCol · sfk picks one byte', '第 4 步选好 TCol · sfk 再选一个 byte') : t('Step 4 chose the TCol; sfk now selects one byte inside its 4 B cell.', '第 4 步选好 TCol；sfk 再在这个 4 B 格内选一个 byte。')}</text>
        <text x={phone ? 8 : 20} y={phone ? 54 : 72} class="label">{phone ? 'byte = sfk · byte_offset = TCol × 4 + byte' : t('byte = sfk · byte_offset = TCol × 4 + byte · offset = byte position inside one local lane', 'byte = sfk · byte_offset = TCol × 4 + byte · offset = 一个 local lane 内的字节位置')}</text>
        {#if phone}<text x="8" y="70" class="label">{t('offset = byte position inside one local lane', 'offset = 一个 local lane 内的字节位置')}</text>{/if}
        <text x={phone ? 8 : 20} y={phone ? 90 : 94} class="action">{actionText}</text>

        {#each BLOCK_SCALE_PACK_GROUPS as group}
          {@const colX = phone ? 8 + group.tcol * 72 : 20 + group.tcol * 170}
          {@const colY = phone ? 112 : 126}
          {@const colW = phone ? 66 : 160}
          <g data-mech="offset-tcol" data-record={`offset-tcol-${group.tcol}`} data-state={group.tcol === offsetTarget.tcol ? (phase < 1 ? 'waiting' : phase === 1 ? 'current' : 'complete') : 'complete'} data-values={`TCol=${group.tcol};cellBytes=${BLOCK_SCALE_TCOL_BYTES}`} class:current-field={phase === 1 && group.tcol === offsetTarget.tcol}>
            <rect x={colX} y={colY} width={colW} height={phone ? 128 : 250} rx="7" fill={phase === 1 && group.tcol === offsetTarget.tcol ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 1 && group.tcol === offsetTarget.tcol ? 'var(--accent)' : 'var(--line)'} />
            <text x={colX + (phone ? 6 : 12)} y={colY + (phone ? 16 : 24)} class="boxtitle">TCol {group.tcol}</text>
            {#if !phone}<text x={colX + 12} y={colY + 42} class="small">4 B cell</text>{/if}
            {#each [0, 1, 2, 3] as byte}
              {@const isTarget = group.tcol === offsetTarget.tcol && byte === offsetTarget.byte}
              {@const isComparison = byte === offsetTarget.byte}
              {@const row = BLOCK_SCALE_OFFSET_EXAMPLE[group.tcol]}
              {@const showOffset = isTarget ? phase >= 3 : isComparison && phase >= 4}
              {@const slotY = colY + (phone ? 22 + byte * 24 : 48 + byte * 46)}
              <g data-mech={isTarget ? 'offset-target-cell' : isComparison ? 'offset-comparison-cell' : 'offset-byte-slot'} data-record={isTarget ? 'offset-target-cell' : isComparison ? `offset-comparison-${group.tcol}` : undefined} data-state={isTarget ? (phase < 2 ? 'waiting' : phase <= 3 ? 'current' : 'complete') : isComparison ? (phase < 4 ? 'waiting' : phase === 4 ? 'current' : 'complete') : undefined} data-values={isTarget ? `SFA=${offsetTarget.m},${offsetTarget.sfk};localLane=${offsetTarget.localLane};TCol=${offsetTarget.tcol};byte=${offsetTarget.byte};byteOffset=${offsetTarget.byteOffset}` : isComparison ? `SFA=${row.m},${row.sfk};localLane=${row.localLane};TCol=${row.tcol};byte=${row.byte};byteOffset=${row.byteOffset}` : undefined} class:current-field={isTarget && (phase === 2 || phase === 3)}>
                <rect x={colX + (phone ? 5 : 12)} y={slotY} width={phone ? 56 : 136} height={phone ? 20 : 38} rx="4" fill={isTarget && (phase === 2 || phase === 3) ? 'var(--accent-soft)' : 'var(--panel)'} stroke={isTarget && (phase === 2 || phase === 3) ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase < 2 ? '3 3' : undefined} opacity={phase < 2 ? 0.5 : 1} />
                {#if phase >= 2}
                  <text x={colX + (phone ? 9 : 20)} y={slotY + (phone ? 14 : 24)} class="mono">{phone ? (showOffset ? `${byte} · ${row.byteOffset} B` : `byte ${byte}`) : (showOffset ? `byte ${byte} · ${row.byteOffset} B` : `byte ${byte}`)}</text>
                {:else}
                  <text x={colX + (phone ? 9 : 20)} y={slotY + (phone ? 14 : 24)} class="small">·</text>
                {/if}
              </g>
            {/each}
          </g>
        {/each}

        <rect x={phone ? 8 : 20} y={phone ? 252 : 400} width={phone ? 284 : 680} height={phone ? 58 : 88} rx="8" fill="var(--panel)" stroke="var(--line)" />
        {#if phase === 0}
          <g data-mech="offset-source" data-record="offset-source" data-state="current" data-values={`SFA=${offsetTarget.m},${offsetTarget.sfk};m=${offsetTarget.m};sfk=${offsetTarget.sfk}`} class:current-field={true}>
            <text x={phone ? 18 : 34} y={phone ? 270 : 426} class="boxtitle">SFA[{offsetTarget.m},{offsetTarget.sfk}] · m={offsetTarget.m} · sfk={offsetTarget.sfk}</text>
            <text x={phone ? 18 : 34} y={phone ? 292 : 456} class="small">{t('Step 4 packed this logical byte. Locate it now.', '第 4 步已把这个逻辑字节装箱；现在找它的位置')}</text>
          </g>
        {:else if phase === 1}
          <g data-mech="offset-coordinates" data-record="offset-coordinates" data-state="current" data-values={`m=${offsetTarget.m};localLane=${offsetTarget.localLane};Mgroup=${offsetTarget.mGroup};TCol=${offsetTarget.tcol}`} class:current-field={true}>
            <text x={phone ? 18 : 34} y={phone ? 270 : 426} class="mono">{phone ? `${offsetTarget.m}%32=${offsetTarget.localLane}=lane · ${offsetTarget.m}//32=${offsetTarget.mGroup}=TCol` : `${offsetTarget.m} % 32 = ${offsetTarget.localLane} = local_lane · ${offsetTarget.m} // 32 = ${offsetTarget.mGroup} = Mgroup = TCol`}</text>
            <text x={phone ? 18 : 34} y={phone ? 292 : 456} class="small">{t('the row chooses the lane and the four-byte cell', '这一行先选 lane，再选四字节格')}</text>
          </g>
        {:else if phase === 2}
          <g data-mech="offset-byte-rule" data-record="offset-byte-rule" data-state="current" data-values={`sfk=${offsetTarget.sfk};byte=${offsetTarget.byte};TCol=${offsetTarget.tcol}`} class:current-field={true}>
            <text x={phone ? 18 : 34} y={phone ? 270 : 426} class="mono">{phone ? `byte=sfk=${offsetTarget.byte} · TCol ${offsetTarget.tcol}: bytes 0–3` : `byte = sfk = ${offsetTarget.byte} · TCol ${offsetTarget.tcol} ${t('holds bytes 0, 1, 2, 3', '里有第 0、1、2、3 字节')}`}</text>
            <text x={phone ? 18 : 34} y={phone ? 292 : 456} class="small">{t('the scale-block index selects the byte inside the cell', '组号再选格内的字节')}</text>
          </g>
        {:else if phase === 3}
          <g data-mech="offset-formula" data-record="offset-formula" data-state="current" data-values={`TCol=${offsetTarget.tcol};byte=${offsetTarget.byte};byteOffset=${offsetTarget.byteOffset};unit=B`} class:current-field={true}>
            <text x={phone ? 18 : 34} y={phone ? 270 : 426} class="total">byte_offset = {offsetTarget.tcol}×4+{offsetTarget.byte} = {offsetTarget.byteOffset} B</text>
            <text x={phone ? 18 : 34} y={phone ? 292 : 456} class="small">{t('inside local lane 0 · this is a position, not a new copy', '在 local lane 0 内 · 这是位置，不是新副本')}</text>
          </g>
        {:else if phase === 4}
          <g data-mech="offset-comparison" data-record="offset-comparison" data-state="current" data-values={`rows=${BLOCK_SCALE_OFFSET_EXAMPLE.map((row) => row.m).join(',')};sfk=${offsetTarget.sfk};offsets=${offsetListText};distinctCells=4`} class:current-field={true}>
            <text x={phone ? 18 : 34} y={phone ? 270 : 426} class="mono">{phone ? 'm=0,32,64,96 · sfk=2' : 'SFA[0,2]→2 B · SFA[32,2]→6 B · SFA[64,2]→10 B · SFA[96,2]→14 B'}</text>
            <text x={phone ? 18 : 34} y={phone ? 292 : 456} class="boxtitle">{phone ? `offset = ${offsetListText} B · ${t('four cells', '四个格')}` : t('Same sfk and local lane, four different TCol cells, not copies', 'sfk 和 local lane 相同，但在四个不同的 TCol 格，不是副本')}</text>
          </g>
        {:else}
          <g data-mech="offset-final" data-record="offset-final" data-state="complete" data-values={`target=SFA${offsetTarget.m},${offsetTarget.sfk};localLane=${offsetTarget.localLane};TCol=${offsetTarget.tcol};byte=${offsetTarget.byte};byteOffset=${offsetTarget.byteOffset};offsets=${offsetListText};distinctCells=4;replication=not-started`}>
            <text x={phone ? 18 : 34} y={phone ? 270 : 426} class="mono">SFA[{offsetTarget.m},{offsetTarget.sfk}]: lane {offsetTarget.localLane} · TCol {offsetTarget.tcol} · byte {offsetTarget.byte} → {offsetTarget.byteOffset} B</text>
            <text x={phone ? 18 : 34} y={phone ? 292 : 456} class="boxtitle">{phone ? t(`${offsetListText} B · 4 cells · no copies`, `${offsetListText} B · 四个格 · 无副本`) : t(`offsets ${offsetListText} B · four different cells · no copies yet`, `offset ${offsetListText} B · 四个不同的格 · 还没有副本`)}</text>
          </g>
        {/if}
        {#if phase < FINAL_PHASE}
          <g data-mech="blue-key">
            <rect x={phone ? 230 : 600} y={phone ? 320 : 520} width={phone ? 9 : 12} height={phone ? 9 : 12} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={phone ? 245 : 618} y={phone ? 329 : 531} class="tag">{t('current', '当前')}</text>
          </g>
        {:else}
          <text x={phone ? 8 : 20} y={phone ? 330 : 550} class="action">{phone ? t('Next: how does this byte reach four partitions?', '下一步：这个字节怎样到达四个 partition？') : t('Next: how does this byte reach four TMEM partitions?', '下一步：这个字节怎样到达四个 TMEM partition？')}</text>
        {/if}
        <text x={W / 2} y={H - 10} class="footnote" text-anchor="middle">{phone ? t('offset only · no replication or GPU run', '只讲 offset · 未展开复制 · 未运行 GPU') : t('base-tile offset only · .warpx4 replication and performance not covered · no GPU ran', '只讲 base-tile offset · 不展开 .warpx4 复制和性能 · 未运行 GPU')}</text>
      {:else}
        <text x={phone ? 8 : 20} y={phone ? 20 : 30} class="title">{phone ? t(`SFA[${offsetTarget.m},${offsetTarget.sfk}] → ${BLOCK_SCALE_PHYSICAL_COPIES} physical copies`, `SFA[${offsetTarget.m},${offsetTarget.sfk}] → ${BLOCK_SCALE_PHYSICAL_COPIES} 个物理副本`) : t('One logical SFA byte, four TMEM addresses', '一个逻辑 SFA 字节，四个 TMEM 地址')}</text>
        {#if phone}
          <g data-mech="replica-rule" data-record="replica-rule" data-state={phase < 1 ? 'waiting' : phase === 1 ? 'current' : 'complete'} data-values={`qualifier=.warpx4;partitions=${BLOCK_SCALE_PHYSICAL_COPIES};lanesPerPartition=${BLOCK_SCALE_PARTITION_SIZE};multicast=base-tile`} class:current-field={phase === 1}>
            <text x="8" y="38" class="label">{t('.warpx4 = one base tile → four TMEM partitions', '.warpx4 = 一个 base tile → 四个 TMEM partition')}</text>
          </g>
        {:else}
          <text x="20" y="52" class="label">{t('.warpx4 = multicast the packed base tile into four TMEM partitions', '.warpx4 = 把装好的 base tile 组播到四个 TMEM partition')}</text>
        {/if}
        <text x={phone ? 8 : 20} y={phone ? 54 : 72} class="label">{phone ? t(`partition = ${BLOCK_SCALE_PARTITION_SIZE} lanes read by the MMA`, `partition = MMA 读取的 ${BLOCK_SCALE_PARTITION_SIZE} 个 lane`) : t(`partition = one ${BLOCK_SCALE_PARTITION_SIZE}-lane region read by the MMA · Ch. 48 Step 4`, `partition = MMA 读取的一个 ${BLOCK_SCALE_PARTITION_SIZE}-lane 区域 · 第 48 章第 4 步`)}</text>
        <text x={phone ? 8 : 20} y={phone ? 72 : 94} class="action">{actionText}</text>

        <g data-mech="replica-source" data-record="replica-source" data-state={phase === 0 ? 'current' : 'complete'} data-values={`SFA=${offsetTarget.m},${offsetTarget.sfk};localLane=${offsetTarget.localLane};TCol=${offsetTarget.tcol};byte=${offsetTarget.byte};byteOffset=${offsetTarget.byteOffset};logicalBytes=1`} class:current-field={phase === 0}>
          <rect x={phone ? 8 : 20} y={phone ? 82 : 126} width={phone ? 284 : 220} height={phone ? 42 : 266} rx="8" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
          {#if phone}
            <text x="18" y="97" class="boxtitle">{t('STEP 5 · ONE LOGICAL BYTE', '第 5 步 · 一个逻辑字节')} · SFA[{offsetTarget.m},{offsetTarget.sfk}]</text>
            <text x="18" y="115" class="mono">lane {offsetTarget.localLane} · TCol {offsetTarget.tcol} · byte {offsetTarget.byte} · {offsetTarget.byteOffset} B</text>
          {:else}
            <text x="34" y="151" class="boxtitle">{t('STEP 5 · BASE TILE', '第 5 步 · base tile')}</text>
            <text x="34" y="183" class="total">SFA[{offsetTarget.m},{offsetTarget.sfk}]</text>
            <text x="34" y="216" class="mono">local_lane = {offsetTarget.localLane}</text>
            <text x="34" y="246" class="mono">TCol = {offsetTarget.tcol} · byte = {offsetTarget.byte}</text>
            <text x="34" y="276" class="mono">offset = {offsetTarget.tcol}×4+{offsetTarget.byte} = {offsetTarget.byteOffset} B</text>
            <text x="34" y="326" class="boxtitle">{t('ONE LOGICAL BYTE', '一个逻辑字节')}</text>
            <text x="34" y="356" class="small">{t('located, not copied yet', '已定位，还没有复制')}</text>
          {/if}
        </g>

        {#if !phone}
          <g data-mech="replica-rule" data-record="replica-rule" data-state={phase < 1 ? 'waiting' : phase === 1 ? 'current' : 'complete'} data-values={`qualifier=.warpx4;partitions=${BLOCK_SCALE_PHYSICAL_COPIES};lanesPerPartition=${BLOCK_SCALE_PARTITION_SIZE};multicast=base-tile`} class:current-field={phase === 1}>
            <text x="275" y="246" class="tag" text-anchor="middle">.warpx4</text>
            <path d="M246 264 H304" fill="none" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width="2" />
            <path d="M296 256 L304 264 L296 272" fill="none" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width="2" />
          </g>
          <text x="310" y="114" class="small">(TLane, TCol, byte) · {t('same byte, four copies', '同一个字节，四个副本')}</text>
        {/if}

        {#each BLOCK_SCALE_PARTITIONS as partition}
          {@const y = phone ? 132 + partition.p * 38 : 126 + partition.p * 70}
          <g data-mech="replica-partition" data-record={`replica-p-${partition.p}`} data-state={replicaState(partition.p)} data-values={`p=${partition.p};start=${partition.start};end=${partition.end};TLane=${partition.tlane};TCol=${partition.tcol};byte=${partition.byte};byteOffset=${partition.byteOffset}`} class:current-field={phase === partition.p + 2}>
            <rect x={phone ? 8 : 310} y={y} width={phone ? 284 : 390} height={phone ? 32 : 56} rx="7" fill={phase === partition.p + 2 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === partition.p + 2 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase < partition.p + 2 ? '4 3' : undefined} opacity={phase < partition.p + 2 ? 0.5 : 1} />
            <text x={phone ? 18 : 324} y={y + (phone ? 11 : 20)} class="boxtitle">{phone ? `p${partition.p}` : `partition ${partition.p}`} · TLane {partition.start}{phone ? '–' : '…'}{partition.end}</text>
            {#if phase >= partition.p + 2}
              <text x={phone ? 18 : 324} y={y + (phone ? 25 : 43)} class="mono">{phone ? `(TLane,TCol,byte)=(${partition.tlane},${partition.tcol},${partition.byte}) · ${partition.byteOffset} B` : `TLane=${offsetTarget.localLane}+${BLOCK_SCALE_REPLICATION_STRIDE}×${partition.p}=${partition.tlane} → (${partition.tlane},${partition.tcol},${partition.byte}) · offset ${partition.byteOffset} B`}</text>
            {:else}
              <text x={phone ? 18 : 324} y={y + (phone ? 25 : 43)} class="small">{t('waiting for this copy', '等待写入这个副本')}</text>
            {/if}
          </g>
        {/each}

        <rect x={phone ? 8 : 20} y={phone ? 286 : 420} width={phone ? 284 : 680} height={phone ? 52 : 112} rx="8" fill="var(--panel)" stroke="var(--line)" />
        {#if phase < FINAL_PHASE}
          <g data-mech="replica-progress" data-record="replica-progress" data-state="updated" data-values={`completeCopies=${Math.max(0, Math.min(BLOCK_SCALE_PHYSICAL_COPIES, phase - 1))};totalCopies=${BLOCK_SCALE_PHYSICAL_COPIES};SFA=${offsetTarget.m},${offsetTarget.sfk}`}>
            <text x={phone ? 18 : 34} y={phone ? 302 : 448} class="boxtitle">{t('copies written', '已写入副本')}: {Math.max(0, Math.min(BLOCK_SCALE_PHYSICAL_COPIES, phase - 1))}/{BLOCK_SCALE_PHYSICAL_COPIES} · SFA[{offsetTarget.m},{offsetTarget.sfk}]</text>
            <text x={phone ? 18 : 34} y={phone ? 324 : 480} class="small">{t(`TCol=${offsetTarget.tcol} and byte=${offsetTarget.byte} stay unchanged`, `TCol=${offsetTarget.tcol} 和 byte=${offsetTarget.byte} 不变`)}</text>
          </g>
          <g data-mech="blue-key">
            <rect x={phone ? 230 : 600} y={phone ? 286 : 500} width={phone ? 9 : 12} height={phone ? 9 : 12} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={phone ? 245 : 618} y={phone ? 295 : 511} class="tag">{t('current', '当前')}</text>
          </g>
        {:else}
          <g data-mech="replica-final" data-record="replica-final" data-state="complete" data-values={`SFA=${offsetTarget.m},${offsetTarget.sfk};logicalBytes=1;physicalCopies=${BLOCK_SCALE_PHYSICAL_COPIES};TLanes=${BLOCK_SCALE_PARTITIONS.map((partition) => partition.tlane).join(',')};TCol=${offsetTarget.tcol};byte=${offsetTarget.byte};replication=R4:${BLOCK_SCALE_REPLICATION_STRIDE}@TLane`}>
            {#if phone}
              <text x="18" y="300" class="mono">R[4:{BLOCK_SCALE_REPLICATION_STRIDE}@TLane] · TLane={offsetTarget.localLane}+{BLOCK_SCALE_REPLICATION_STRIDE}·p</text>
              <text x="18" y="316" class="boxtitle">{BLOCK_SCALE_PARTITIONS.map((partition) => partition.tlane).join(',')} · {t('1 logical byte → 4 copies', '1 逻辑字节 → 4 物理副本')}</text>
              <text x="18" y="332" class="small">{t('MMA reads all 4 copies · Step 5: different cells', 'MMA 读取全部 4 份 · 第 5 步：不同格')}</text>
            {:else}
              <text x="34" y="444" class="total">TLane = local_lane + {BLOCK_SCALE_REPLICATION_STRIDE}·p = {offsetTarget.localLane} + {BLOCK_SCALE_REPLICATION_STRIDE}·p</text>
              <text x="34" y="470" class="mono">R[4:{BLOCK_SCALE_REPLICATION_STRIDE}@TLane] · r=0,1,2,3 → offsets {BLOCK_SCALE_PARTITIONS.map((partition) => partition.tlane).join(',')}</text>
              <text x="34" y="496" class="small">{t('Step 5: different source bytes change TCol · Step 6: copies change TLane', '第 5 步：不同来源字节改变 TCol · 第 6 步：副本改变 TLane')}</text>
              <text x="34" y="520" class="boxtitle">{t(`Every partition reads SFA[${offsetTarget.m},${offsetTarget.sfk}] at TCol ${offsetTarget.tcol}, byte ${offsetTarget.byte}.`, `每个 partition 都在 TCol ${offsetTarget.tcol}、byte ${offsetTarget.byte} 读取 SFA[${offsetTarget.m},${offsetTarget.sfk}]。`)}</text>
            {/if}
          </g>
        {/if}
        <text x={W / 2} y={H - 10} class="footnote" text-anchor="middle">{phone ? t('layout rule · SFB not expanded · no GPU ran', '布局规则 · 不展开 SFB · 未运行 GPU') : t('source layout and replication rules · SFB and performance not expanded · no instruction or GPU ran', '来源布局与复制规则 · 不展开 SFB 和性能 · 未运行指令或 GPU')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} {caption} {captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .current-field > text { fill: var(--accent); }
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
