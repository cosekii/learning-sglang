<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { PP_COUNTS as C, PP_EXAMPLE as D, PP_MEMORY as M, PP_IMBALANCE as I, PP_HANDOFFS as K, PP_PREFILL_CHUNKS as F } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const splitStart = (index: number) => 1 + index * 2;
  const splitDelivery = (index: number) => splitStart(index) + 1;
  const splitCompare = K.originalGroups * 2 + 1;
  const splitBenefit = splitCompare + 1;
  const splitCost = splitCompare + 2;
  const splitPhaseCount = splitCost + 1;
  const steps = [{
    caption: `One ${M.gpuCapacityGb} GB card cannot hold ${M.oneCardTotalGb} GB. Two cards fit; A leaves ${C.singleGroupIdle} idle cells.`,
    captionZh: `${M.totalWeightGb} GB 权重加 ${M.totalKvGb} GB KV，超过一张 ${M.gpuCapacityGb} GB 卡。两张卡各装 ${M.stageTotalGb} GB，A 仍留下两格空闲。`,
    title: 'Fit the model, then cross two stages', titleZh: '先装下模型，再依次经过两段',
    mobileTitle: 'Fit, then two stages', mobileTitleZh: '先装下，再经过两段',
    foot: 'Constructed memory and forward-only grid · equal one-slot stages · communication excluded.',
    footZh: '构造的显存与前向网格 · 每段一格 · 不计通信。',
    mobileFoot: 'Constructed memory and grid · communication excluded.', mobileFootZh: '构造显存与网格 · 不计通信。',
    phaseCount: 6, desktopH: 680, phoneH: 270,
  }, {
    caption: `Four request groups take ${C.serialSlots} slots without overlap.`,
    captionZh: `四组请求不重叠，要走 ${C.serialSlots} 个时间片。`,
    title: 'Constructed serial baseline: eight slots', titleZh: '构造的串行基线：八个时间片',
    mobileTitle: 'Constructed serial · 8 slots', mobileTitleZh: '构造串行基线 · 8 片',
    foot: 'Fully serial constructed baseline · one group finishes both stages before the next starts.',
    footZh: '完全串行的构造基线 · 一组走完两段，下一组才开始。',
    mobileFoot: 'Fully serial constructed baseline · one group at a time.', mobileFootZh: '完全串行构造基线 · 一次一组。',
    phaseCount: 10, desktopH: 600, phoneH: 280,
  }, {
    caption: 'Several requests can decode together. Stage 0 launches new work, handles earlier results, then sends activations to stage 1.',
    captionZh: '多个请求可以一起 decode。stage 0 启动新工作，处理较早结果，再把激活交给 stage 1。',
    title: 'From constructed grid to real PP', titleZh: '从构造网格到真实 PP',
    mobileTitle: 'Grid → real PP', mobileTitleZh: '构造网格 → 真实 PP',
    foot: 'Constructed groups and request IDs · no one-request default · communication excluded.',
    footZh: '构造组与请求 ID · 并非默认一请求一格 · 不计通信。',
    mobileFoot: 'Constructed batches and IDs · not one-request defaults.', mobileFootZh: '构造 batch 与 ID · 并非默认一请求一格。',
    phaseCount: 5, desktopH: 600, phoneH: 304,
  }, {
    caption: `Four microbatches finish in ${C.pipelineSlots} slots. Start and finish leave ${C.pipelineIdle} idle cells.`,
    captionZh: `四个 microbatch ${C.pipelineSlots} 片走完。开头和结尾留下 ${C.pipelineIdle} 格空闲。`,
    title: 'Fill, overlap, drain: five slots', titleZh: '填入、重叠、收尾：五片',
    mobileTitle: 'Full schedule · 5 slots', mobileTitleZh: '完整日程 · 5 片',
    foot: 'Constructed forward-only grid · not a literal event_loop_pp trace.',
    footZh: '构造的前向网格 · 不是 event_loop_pp 的逐格实录。',
    mobileFoot: 'Constructed grid · not an SGLang trace.', mobileFootZh: '构造网格 · 不是 SGLang 实录。',
    phaseCount: 7, desktopH: 600, phoneH: 700,
  }, {
    caption: `Both schedules do ${C.usefulJobs} jobs. Their whole-batch time ratio is ${C.serialSlots} ÷ ${C.pipelineSlots} = ${C.idealTimeRatio}.`,
    captionZh: `两种安排都做 ${C.usefulJobs} 份工作。整批耗时比是 ${C.serialSlots} ÷ ${C.pipelineSlots} = ${C.idealTimeRatio}。`,
    title: 'Same work, less ideal time', titleZh: '工作相同，理想耗时更少',
    mobileTitle: 'Same work · 8t vs 5t', mobileTitleZh: '工作相同 · 8t 对 5t',
    foot: 'Constructed grids · 1.6 compares whole batches, not one request’s latency or a measurement.',
    footZh: '构造网格 · 1.6 比较整批，不表示单请求更快，也不是实测。',
    mobileFoot: 'Constructed · not per-request latency or measured.', mobileFootZh: '构造例 · 不表示单请求更快，也不是实测。',
    phaseCount: 5, desktopH: 700, phoneH: 308,
  }, {
    caption: `When stage 1 takes ${I.slowStageSlots} slots, two groups need ${I.unequalSlots} slots. The faster stage waits again.`,
    captionZh: `stage 1 每份 ${I.slowStageSlots} 片，两组就要 ${I.unequalSlots} 片。快的 stage 又等待。`,
    title: 'Unequal stages add waiting', titleZh: '两段不一样快，又多出等待',
    mobileTitle: 'Unequal stages · more waits', mobileTitleZh: '两段不均 · 等待更多',
    foot: 'Constructed runtimes · same cell scale · communication excluded.',
    footZh: '构造耗时 · 同一格宽 · 不计通信。',
    mobileFoot: 'Constructed times · same cell scale.', mobileFootZh: '构造耗时 · 同一格宽。',
    phaseCount: 4, desktopH: 650, phoneH: 308,
  }, {
    caption: `Eight half-size microbatches cut ideal bubble time from ${K.originalBubbleTime}t to ${K.smallerBubbleTime}t. They double fixed hand-offs; total work stays unchanged.`,
    captionZh: `八个小份把理想气泡时间从 ${K.originalBubbleTime}t 降到 ${K.smallerBubbleTime}t。交接翻倍，总工作不变。`,
    title: 'Smaller batches: less bubble, more hand-offs', titleZh: '更小 microbatch：气泡更少，交接更多',
    mobileTitle: 'Less bubble, more hand-offs', mobileTitleZh: '气泡更少，交接更多',
    foot: 'Constructed rows, bytes and t/c units · no measured latency.',
    footZh: '构造的行数、字节与 t/c 单位 · 不是实测延迟。',
    mobileFoot: 'Constructed rows/bytes/t/c · no latency measured.', mobileFootZh: '构造行数、字节与 t/c · 未测延迟。',
    phaseCount: splitPhaseCount, desktopH: 800, phoneH: 308,
  }, {
    caption: 'Decode cannot use future tokens as microbatches. Existing prompt chunks flow through prefill; fill and drain leave idle cells.',
    captionZh: 'decode 不能用未来 token 凑组。已有 prompt 分块可走 prefill，填入和收尾会留下空格。',
    title: 'Use existing work, not future tokens', titleZh: '用已有工作，不用未来 token',
    mobileTitle: 'Existing work only', mobileTitleZh: '只用已有工作',
    foot: 'Forward-only scope · PP does not guarantee lower single-token latency.',
    footZh: '只讲前向 · PP 不保证单 token 延迟更低。',
    mobileFoot: 'Forward only · fill/drain bubbles · no latency promise.', mobileFootZh: '只讲前向 · 填入／收尾气泡仍在 · 不保证单 token 更快。',
    phaseCount: 5, desktopH: 700, phoneH: 273,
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
  const repeats = (index: number) => [0, 1, 2, 3].includes(index);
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
  const singleCell = (stage: number, slot: number) => {
    if (phase < 3) return '';
    if (stage === 0 && slot === 0) return 'A';
    if (stage === 0 && slot === 1) return phase >= 4 ? '·' : '';
    if (stage === 1 && slot === 0) return '·';
    return phase >= 4 ? 'A' : '';
  };
  const singleState = (stage: number, slot: number) => singleCell(stage, slot) === 'A' ? 'compute' : singleCell(stage, slot) === '·' ? 'idle' : 'waiting';
  const memoryWidth = (gb: number, width: number) => width * gb / M.scaleGb;
  const serialSlotIds = Array.from({ length: C.serialSlots }, (_, i) => i);
  const serialState = (stage: number, slot: number) => phase <= slot ? 'waiting' : slot % 2 === stage ? 'compute' : 'idle';
  const serialValue = (stage: number, slot: number) => phase <= slot ? '' : slot % 2 === stage ? D.microbatches[Math.floor(slot / 2)] : '·';
  const previewSlotIds = [0, 1, 2];
  const previewState = (stage: number, slot: number) => phase <= slot ? 'waiting' : stage === 1 && slot === 0 ? 'idle' : 'compute';
  const previewValue = (stage: number, slot: number) => {
    if (phase <= slot) return '';
    if (stage === 1 && slot === 0) return '·';
    return D.microbatches[slot - stage];
  };
  const pipelineSlotIds = Array.from({ length: C.pipelineSlots }, (_, i) => i);
  const pipelineState = (stage: number, slot: number) => {
    if (phase <= slot) return 'waiting';
    const group = slot - stage;
    return group >= 0 && group < C.microbatches ? 'compute' : 'idle';
  };
  const pipelineValue = (stage: number, slot: number) => {
    if (phase <= slot) return '';
    const group = slot - stage;
    return group >= 0 && group < C.microbatches ? D.microbatches[group] : '·';
  };
  const serialFinalState = (stage: number, slot: number) => slot % 2 === stage ? 'compute' : 'idle';
  const serialFinalValue = (stage: number, slot: number) => slot % 2 === stage ? D.microbatches[Math.floor(slot / 2)] : '·';
  const pipelineFinalState = (stage: number, slot: number) => {
    const group = slot - stage;
    return group >= 0 && group < C.microbatches ? 'compute' : 'idle';
  };
  const equalSlotIds = Array.from({ length: I.equalSlots }, (_, i) => i);
  const unequalSlotIds = Array.from({ length: I.unequalSlots }, (_, i) => i);
  const equalState = (stage: number, slot: number) => stage === 0 ? (slot < 2 ? 'compute' : 'idle') : (slot === 0 ? 'idle' : 'compute');
  const equalValue = (stage: number, slot: number) => stage === 0 ? (I.groups[slot] || '·') : (slot === 0 ? '·' : I.groups[slot - 1]);
  const unequalState = (stage: number, slot: number) => {
    if (phase < 1) return 'waiting';
    if (stage === 0) return slot < 2 ? 'compute' : 'idle';
    return slot === 0 ? 'idle' : 'compute';
  };
  const unequalValue = (stage: number, slot: number) => {
    if (phase < 1) return '';
    if (stage === 0) return I.groups[slot] || '·';
    if (slot === 0) return '·';
    return I.groups[Math.floor((slot - 1) / 2)];
  };
  const smallerGroups = D.microbatches.flatMap((group) => [`${group}1`, `${group}2`]);
  const activeSplit = $derived(phase >= 1 && phase < splitCompare ? Math.floor((phase - 1) / 2) : -1);
  const deliveredOriginals = $derived(D.microbatches.filter((_, i) => phase >= splitDelivery(i)).length);
  const ppIndex = $derived(Math.min(Math.max(phase - 1, 0), D.decodeSequence.length - 1));
  const ppCurrent = $derived(D.decodeBatches[D.decodeSequence[ppIndex]]);
  const ppPrevious = $derived(ppIndex === 0 ? null : D.decodeBatches[D.decodeSequence[ppIndex - 1]]);
  const ppMbId = $derived(D.decodeSequence[ppIndex]);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion && repeats(step)}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 30} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>

      {#if step === 0}
        {@const panelY = phone ? 58 : 76}
        {@const panelW = phone ? 128 : 320}
        {@const barMax = phone ? 116 : 280}
        {@const barY = panelY + (phone ? 38 : 94)}
        {@const barH = phone ? 8 : 18}
        {@const leftX = phone ? 18 : 30}
        {@const rightX = phone ? 154 : 370}
        {@const leftBarX = leftX + (phone ? 6 : 20)}
        {@const rightBarX = rightX + (phone ? 6 : 20)}
        <text x={phone ? 18 : 30} y={phone ? 48 : 58} class={phone ? 'tiny' : 'small'}>{t(phone ? `${M.layerWeightGb} GB/layer · ` : `Constructed · ${M.layerWeightGb} GB weights per layer · `, `每层权重 ${M.layerWeightGb} GB · `)}<tspan fill="var(--gen)">■</tspan> {t(phone ? 'weights · KV = token history' : 'weights · KV = saved token history, separate', '权重 · KV = 已存 token 历史')}</text>
        <g data-memory-case="one" data-total={M.oneCardTotalGb} data-limit={M.gpuCapacityGb} data-scale={M.scaleGb}>
          {#if !phone || phase <= 1}
            <rect x={leftX} y={panelY} width={panelW} height={phone ? 63 : 140} rx="7" fill="var(--bg)" stroke="var(--eos)" />
            <text x={leftBarX} y={panelY + (phone ? 12 : 28)} class={phone ? 'tiny strong' : 'small strong'}>ONE {M.gpuCapacityGb} GB GPU</text>
            {#if phone}
              <text x={leftBarX} y={panelY + 30} class="tiny">{C.layers}×{M.layerWeightGb} + {M.totalKvGb} KV = {M.oneCardTotalGb} GB</text>
            {:else}
              <text x={leftBarX} y={panelY + 54} class="tiny">{t('weights', '权重')}: {C.layers}×{M.layerWeightGb} = {M.totalWeightGb} GB</text>
              <text x={leftBarX} y={panelY + 78} class="tiny">KV: {M.totalKvGb} GB · {t('total', '合计')} {M.oneCardTotalGb} GB</text>
            {/if}
            <rect data-memory-track x={leftBarX} y={barY} width={barMax} height={barH} fill="var(--bg)" stroke="var(--line)" />
            <rect data-memory-weight x={leftBarX} y={barY} width={memoryWidth(M.totalWeightGb, barMax)} height={barH} fill="var(--gen-soft)" stroke="var(--gen)" />
            <rect data-memory-kv x={leftBarX + memoryWidth(M.totalWeightGb, barMax)} y={barY} width={memoryWidth(M.totalKvGb, barMax)} height={barH} fill="var(--panel)" stroke="var(--fg)" />
            <line data-memory-limit x1={leftBarX + memoryWidth(M.gpuCapacityGb, barMax)} x2={leftBarX + memoryWidth(M.gpuCapacityGb, barMax)} y1={barY - 3} y2={barY + barH + 3} stroke="var(--eos)" />
            <text data-memory-result x={leftBarX} y={panelY + (phone ? 58 : 128)} class="tiny strong" fill="var(--eos)">{M.oneCardTotalGb} &gt; {M.gpuCapacityGb} GB · {t('NO FIT', '装不下')}</text>
          {:else}
            <text data-memory-result x="18" y="66" class="tiny strong" fill="var(--eos)">{t('one', '一张卡')}: {C.layers}×{M.layerWeightGb}={M.totalWeightGb} + {M.totalKvGb} KV = {M.oneCardTotalGb} &gt; {M.gpuCapacityGb} GB</text>
          {/if}
        </g>
        <g data-memory-case="split" data-total={M.stageTotalGb} data-limit={M.gpuCapacityGb} data-scale={M.scaleGb} opacity={phase >= 1 ? 1 : 0} class="reveal">
          {#if !phone || phase <= 1}
            <rect x={rightX} y={panelY} width={panelW} height={phone ? 63 : 140} rx="7" fill="var(--bg)" stroke="var(--line)" />
            <text x={rightBarX} y={panelY + (phone ? 12 : 28)} class={phone ? 'tiny strong' : 'small strong'}>TWO {M.gpuCapacityGb} GB GPUs</text>
            {#if phone}
              <text x={rightBarX} y={panelY + 30} class="tiny">{D.layersPerStage}×{M.layerWeightGb} + {M.kvPerStageGb} KV = {M.stageTotalGb} GB</text>
            {:else}
              <text x={rightBarX} y={panelY + 54} class="tiny">{t('weights', '权重')}: {D.layersPerStage}×{M.layerWeightGb} = {M.stageWeightGb} GB</text>
              <text x={rightBarX} y={panelY + 78} class="tiny">KV: {M.kvPerStageGb} GB · {t('total', '合计')} {M.stageTotalGb} GB</text>
            {/if}
            <rect data-memory-track x={rightBarX} y={barY} width={barMax} height={barH} fill="var(--bg)" stroke="var(--line)" />
            <rect data-memory-weight x={rightBarX} y={barY} width={memoryWidth(M.stageWeightGb, barMax)} height={barH} fill="var(--gen-soft)" stroke="var(--gen)" />
            <rect data-memory-kv x={rightBarX + memoryWidth(M.stageWeightGb, barMax)} y={barY} width={memoryWidth(M.kvPerStageGb, barMax)} height={barH} fill="var(--panel)" stroke="var(--fg)" />
            <line data-memory-limit x1={rightBarX + memoryWidth(M.gpuCapacityGb, barMax)} x2={rightBarX + memoryWidth(M.gpuCapacityGb, barMax)} y1={barY - 3} y2={barY + barH + 3} stroke="var(--eos)" />
            <text data-memory-result x={rightBarX} y={panelY + (phone ? 58 : 128)} class="tiny strong">S0=S1 · {M.stageTotalGb}≤{M.gpuCapacityGb} GB</text>
          {:else}
            <text data-memory-result x="18" y="84" class="tiny strong">S0=S1: {D.layersPerStage}×{M.layerWeightGb}={M.stageWeightGb} + {M.kvPerStageGb} KV = {M.stageTotalGb}≤{M.gpuCapacityGb} GB</text>
          {/if}
        </g>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          {#if phone}
            <text x="18" y="102" class="tiny">{t('PP stage = consecutive layers · slot = time column', 'PP stage = 连续几层 · slot = 一列时间')}</text>
            <text x="18" y="120" class="tiny">{t('A = request group · stage-slot = cell', 'A = 一组请求 · stage-slot = 一段的一格')}</text>
            <text x="18" y="138" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('compute', '计算')} <tspan fill="var(--muted)">■</tspan> {t('idle · activation = layer output', '空闲 · 激活 = 层输出')}</text>
          {:else}
            <text x="30" y="232" class="small">{t('PP stage = consecutive layers · A = one request group · slot = one time column', 'PP stage = 连续几层 · A = 一组请求 · slot = 一列时间')}</text>
            <text x="30" y="256" class="small">{t('stage-slot = one stage’s cell · KV = saved token history · activation = layer output', 'stage-slot = 一段的一格 · KV = 已存 token 历史 · 激活 = 层输出')}</text>
            <text x="30" y="278" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('compute', '计算')} <tspan fill="var(--muted)">■</tspan> {t('idle · no useful computation', '空闲 · 没有有效计算')}</text>
          {/if}
          {#each [0, 1] as stage}
            {@const y = phone ? 150 + stage * 30 : 290 + stage * 115}
            <rect x={phone ? 18 : 30} {y} width={phone ? 264 : 660} height={phone ? 28 : 90} rx="7" fill="var(--bg)" stroke="var(--line)" />
            {#if phone}
              <text x="26" y={y + 12} class="tiny strong">GPU {stage} · S{stage} · L{stage * D.layersPerStage + 1}–{(stage + 1) * D.layersPerStage}</text>
            {:else}
              <text x="48" y={y + 25} class="small strong">GPU {stage} · PP stage {stage} · {t(`layers ${stage * D.layersPerStage + 1}–${(stage + 1) * D.layersPerStage}`, `第 ${stage * D.layersPerStage + 1}–${(stage + 1) * D.layersPerStage} 层`)}</text>
              <text x="48" y={y + 49} class="tiny">{M.stageWeightGb} GB {t('weights', '权重')} + {M.kvPerStageGb} GB KV {t('stay here', '留在这里')}</text>
            {/if}
            {#each [0, 1] as slot}
              {@const value = singleCell(stage, slot)}
              {@const state = singleState(stage, slot)}
              {@const x = phone ? 140 + slot * 75 : 340 + slot * 180}
              {@const cellY = y + (phone ? 10 : 32)}
              {#if !phone || stage === 0}<text x={x + (phone ? 27 : 70)} y={cellY - (phone ? 6 : 8)} text-anchor="middle" class="tiny">{t(`slot ${slot + 1}`, `时间片 ${slot + 1}`)}</text>{/if}
              <rect data-single-cell={`${stage}-${slot}`} data-state={state} x={x} y={cellY} width={phone ? 55 : 140} height={phone ? 15 : 42} rx="5" fill={state === 'compute' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={state === 'compute' ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={state === 'waiting' ? '3 3' : undefined} />
              <text x={x + (phone ? 27 : 70)} y={cellY + (phone ? 14 : 27)} text-anchor="middle" class="result" fill={state === 'idle' ? 'var(--muted)' : 'var(--fg)'}>{value}</text>
            {/each}
          {/each}
          {#if !phone}<text x={W / 2} y="395" text-anchor="middle" class="tiny">{t('activation = A’s layer output →', '激活 = A 的层输出 →')}</text>{/if}
        </g>
        <g opacity={phase >= 5 ? 1 : 0} class="reveal">
          <text data-single-count x={W / 2} y={phone ? 224 : 540} text-anchor="middle" class="result">{C.singleGroupJobs} {t('compute', '格计算')} + {C.singleGroupIdle} {t('idle', '格空闲')} = {C.singleGroupCapacity} {t('stage-slots', '个 stage 格')}</text>
          {#if phone}
            <text data-single-overlap x={W / 2} y="242" text-anchor="middle" class="small">{t('A goes S0 → S1; groups can overlap. How?', 'A 先 S0 后 S1；不同组怎样重叠？')}</text>
          {:else}
            <text data-single-overlap x={W / 2} y="575" text-anchor="middle" class="small">{t('A goes S0 → S1; different groups can overlap.', 'A 先 S0 后 S1；不同组可以同时计算。')}</text>
            <text x={W / 2} y="610" text-anchor="middle" class="small">{t('How can they use the empty cells?', '它们怎样用上空闲格？')}</text>
          {/if}
        </g>
      {/if}

      {#if step === 1}
        <text x={phone ? 18 : 30} y={phone ? 52 : 58} class="label">{phone ? t('Finish A everywhere before B starts', 'A 走完两段，B 才开始') : t('One group finishes both stages before the next group starts', '一组走完两个阶段，下一组才开始')}</text>
        <text x={phone ? 18 : 30} y={phone ? 74 : 86} class="small">{phone ? 'A0 → A1 → B0 → B1 → C0 → C1 → D0 → D1' : 'A@S0 → A@S1 → B@S0 → B@S1 → C@S0 → C@S1 → D@S0 → D@S1'}</text>
        <text x={phone ? 18 : 30} y={phone ? 94 : 114} class="tiny"><tspan fill="var(--accent)">■</tspan> {t('compute', '计算')} <tspan fill="var(--muted)">■</tspan> {t('idle', '空闲')}</text>
        {#each [0, 1] as stage}
          {@const rowY = phone ? 122 + stage * 48 : 165 + stage * 150}
          <text x={phone ? 18 : 30} y={rowY + (phone ? 8 : 44)} class="small strong">GPU {stage}</text>
          <text x={phone ? 18 : 30} y={rowY + (phone ? 22 : 68)} class="tiny">S{stage}</text>
          {#each serialSlotIds as slot}
            {@const state = serialState(stage, slot)}
            {@const value = serialValue(stage, slot)}
            {@const x = (phone ? 58 : 200) + slot * (phone ? 29 : 56)}
            <text x={x + (phone ? 12 : 25)} y={rowY - (phone ? 8 : 10)} text-anchor="middle" class="tiny">{slot + 1}</text>
            <rect data-serial-cell={`${stage}-${slot}`} data-state={state} x={x} y={rowY} width={phone ? 25 : 50} height={phone ? 24 : 90} rx="5" fill={state === 'compute' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={state === 'compute' ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={state === 'waiting' ? '3 3' : undefined} />
            <text x={x + (phone ? 12 : 25)} y={rowY + (phone ? 17 : 55)} text-anchor="middle" class="result" fill={state === 'idle' ? 'var(--muted)' : 'var(--fg)'}>{value}</text>
          {/each}
        {/each}
        <g opacity={phase >= 9 ? 1 : 0} class="reveal">
          <text data-serial-count x={W / 2} y={phone ? 222 : 525} text-anchor="middle" class={phone ? 'small' : 'result'}>{C.usefulJobs} {t('compute', '格计算')} + {C.serialCapacity - C.usefulJobs} {t('idle', '格空闲')} = {C.serialCapacity} {t('stage-slots', '个 stage 格')}</text>
          <text x={W / 2} y={phone ? 248 : 560} text-anchor="middle" class="small">{t('Where could B start earlier?', 'B 可以提早从哪里开始？')}</text>
        </g>
      {/if}

      {#if step === 2}
        <text x={phone ? 18 : 30} y={phone ? 48 : 58} class="label">{phone ? t('microbatch = small existing work · ordinary decode', 'microbatch = 一小份已有工作 · 普通 decode') : t('microbatch = small existing work · ScheduleBatch = one batch + its requests', 'microbatch = 一小份已有工作 · ScheduleBatch = 一个 batch 和它的请求')}</text>
        <text x={phone ? 18 : 30} y={phone ? 64 : 86} class="small">{phone ? t('ScheduleBatch = batch + requests · mb_id = slot', 'ScheduleBatch = batch + 请求 · mb_id = 槽位号') : t('running_mbs = saved running batches · mb_id = slot number', 'running_mbs = 保存的 running batch · mb_id = 槽位号')}</text>
        {#if phone}
          <text x="18" y="80" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('busy', '计算')} <tspan fill="var(--muted)">■</tspan> {t('idle', '空闲')} · running_mbs = {t('saved batches', '保存的 batch')}</text>
        {:else}
          <text x="30" y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('compute', '计算')} <tspan fill="var(--muted)">■</tspan> {t('idle', '空闲')}</text>
        {/if}
        {#each [0, 1] as stage}
          {@const rowY = phone ? 99 + stage * 36 : 140 + stage * 90}
          {#if phone}
            <text x="18" y={rowY + 18} class="tiny strong">GPU {stage} · S{stage}</text>
          {:else}
            <text x="30" y={rowY + 26} class="small strong">GPU {stage}</text>
            <text x="30" y={rowY + 48} class="tiny">{t(`stage ${stage}`, `段 ${stage}`)}</text>
          {/if}
          {#each previewSlotIds as slot}
            {@const state = previewState(stage, slot)}
            {@const value = previewValue(stage, slot)}
            {@const x = (phone ? 66 : 225) + slot * (phone ? 72 : 140)}
            {#if !phone || stage === 0}<text x={x + (phone ? 28 : 62)} y={rowY - (phone ? 6 : 10)} text-anchor="middle" class="tiny">{t(`slot ${slot + 1}`, `片 ${slot + 1}`)}</text>{/if}
            <rect data-preview-cell={`${stage}-${slot}`} data-state={state} x={x} y={rowY} width={phone ? 56 : 125} height={phone ? 28 : 60} rx="6" fill={state === 'compute' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={state === 'compute' ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={state === 'waiting' ? '3 3' : undefined} />
            <text x={x + (phone ? 28 : 62)} y={rowY + (phone ? 20 : 38)} text-anchor="middle" class="result" fill={state === 'idle' ? 'var(--muted)' : 'var(--fg)'}>{value}</text>
          {/each}
        {/each}
        <g data-pp-real data-current={ppCurrent.name} data-mb-id={ppMbId} data-previous={ppPrevious?.name ?? 'none'} opacity={phase >= 1 ? 1 : 0} class="reveal">
          <rect x={phone ? 18 : 30} y={phone ? 166 : 320} width={phone ? 264 : 660} height={phone ? 88 : 204} rx="8" fill="var(--bg)" stroke="var(--line)" />
          {#if phone}
            <text data-pp-scope x="24" y="179" class="code strong">{t('S0 NON-LAST · no extra slot · S1: outputs', 'S0 NON-LAST · 无额外槽位 · S1: outputs')}</text>
            <text data-pp-running x="24" y="192" class="code">running_mbs[{ppMbId}] = running_batch</text>
            <text data-pp-reqs x="24" y="205" class="code">{ppCurrent.name}.reqs = [{ppCurrent.reqs.join(', ')}] · {t('1 token/req', '每请求 1 token')}</text>
            <text data-pp-action x="24" y="218" class="code">{t(`launch ${ppCurrent.name}(no wait)→${ppPrevious ? `process ${ppPrevious.name}` : 'none yet'}→send ${ppCurrent.name} proxy`, `启动 ${ppCurrent.name}(不等待)→${ppPrevious ? `处理 ${ppPrevious.name}` : '尚无上一份'}→发送 ${ppCurrent.name} proxy`)}</text>
            <text data-pp-proxy x="24" y="231" class="code">{t('proxy = boundary activation', 'proxy = 边界激活')}</text>
            <text data-pp-chain x="24" y="244" class="code" opacity={phase >= 4 ? 1 : 0}>{t('real decode: A → B → A · C = grid only', '真实 decode：A → B → A · C 仅在网格')}</text>
          {:else}
            <text data-pp-scope x="50" y="344" class="code strong">{t('REAL PP · stage 0 (non-last) → stage 1 · ordinary decode · no extra slot', '真实 PP · stage 0（non-last）→ stage 1 · 普通 decode · 无额外槽位')}</text>
            <text data-pp-running x="50" y="370" class="code">running_mbs[{ppMbId}] = running_batch</text>
            <text data-pp-reqs x="50" y="396" class="code">{ppCurrent.name}.reqs = [{ppCurrent.reqs.join(', ')}] · DECODE: {t('1 next token/request', '每请求 1 token')}</text>
            <text data-pp-action x="50" y="422" class="code">{t(`1 launch current ${ppCurrent.name} → 2 ${ppPrevious ? `process previous ${ppPrevious.name} result` : 'no previous result yet'} → 3 send current ${ppCurrent.name} proxy`, `1 启动当前 ${ppCurrent.name} → 2 ${ppPrevious ? `处理 ${ppPrevious.name} 结果` : '尚无上一份结果'} → 3 发送当前 ${ppCurrent.name} proxy`)}</text>
            <text data-pp-proxy x="50" y="448" class="code">{t('S0 proxy = boundary activations → S1 · last rank sends outputs', 'S0 proxy = 边界激活 → S1 · 末段发送 outputs')}</text>
            <text data-pp-launch x="50" y="474" class="code">{t('launch = start, not wait', 'launch = 启动 GPU，不等待')}</text>
            <text data-pp-chain x="50" y="500" class="code" opacity={phase >= 4 ? 1 : 0}>{t('real decode sequence: A → B → A · C belongs only to the constructed grid', '真实 decode 顺序：A → B → A · C 只属于构造网格')}</text>
          {/if}
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          {#if phone}
            <text data-preview-overlap x={W / 2} y="274" text-anchor="middle" class="small">{t('Slots 2+3: both compute · what after D?', '第 2、3 片同时计算 · D 之后呢？')}</text>
          {:else}
            <text data-preview-overlap x={W / 2} y="550" text-anchor="middle" class="result">{t('Slots 2 and 3 · both GPUs compute', '第 2、3 片 · 两张 GPU 同时计算')}</text>
            <text x={W / 2} y="568" text-anchor="middle" class="small">{t('What happens after D enters stage 0?', 'D 进入 stage 0 后会怎样？')}</text>
          {/if}
        </g>
      {/if}

      {#if step === 3}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('fill → both work → drain', '填入 → 同时工作 → 收尾') : t('fill: S1 waits at start · drain: S0 waits at the end', '填入：开头 S1 等待 · 收尾：最后 S0 等待')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{phone ? t('1 column = 1 slot · 1 stage job = 1 slot', '一列 = 一片 · 每段每组 = 一片') : t('Each column is one slot · every stage still costs one slot per group', '每列是一格时间 · 每段处理每组仍用一格')}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('compute', '计算')} <tspan fill="var(--muted)">■</tspan> {t('idle · fill or drain', '空闲 · 填入或收尾')}</text>
        {#each [0, 1] as stage}
          {@const rowY = phone ? 175 + stage * 180 : 165 + stage * 150}
          <text x={phone ? 18 : 30} y={rowY + 44} class="small strong">GPU {stage}</text>
          <text x={phone ? 18 : 30} y={rowY + 68} class="tiny">S{stage}</text>
          {#each pipelineSlotIds as slot}
            {@const state = pipelineState(stage, slot)}
            {@const value = pipelineValue(stage, slot)}
            {@const x = (phone ? 58 : 205) + slot * (phone ? 46 : 86)}
            <text x={x + (phone ? 20 : 39)} y={rowY - 10} text-anchor="middle" class="tiny">{slot + 1}</text>
            <rect data-pipeline-cell={`${stage}-${slot}`} data-state={state} x={x} y={rowY} width={phone ? 40 : 78} height={phone ? 82 : 90} rx="6" fill={state === 'compute' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={state === 'compute' ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={state === 'waiting' ? '3 3' : undefined} />
            <text x={x + (phone ? 20 : 39)} y={rowY + (phone ? 49 : 55)} text-anchor="middle" class="result" fill={state === 'idle' ? 'var(--muted)' : 'var(--fg)'}>{value}</text>
          {/each}
        {/each}
        <g opacity={phase >= 6 ? 1 : 0} class="reveal">
          <text data-pipeline-count x={W / 2} y={phone ? 585 : 525} text-anchor="middle" class="result">{C.usefulJobs} {t('compute', '格计算')} + {C.pipelineIdle} {t('idle', '格空闲')} = {C.pipelineCapacity} {t('stage-slots', '个 stage 格')}</text>
          <text x={W / 2} y={phone ? 625 : 560} text-anchor="middle" class="small">{t('How do 8 slots and 5 slots compare on one scale?', '八片和五片怎样在同一尺度比较？')}</text>
        </g>
      {/if}

      {#if step === 4}
        <text x={phone ? 18 : 30} y={phone ? 46 : 58} class="label">{phone ? t(`t = one stage slot · same ${C.usefulJobs} jobs`, `t = 每段一片 · 同样 ${C.usefulJobs} 份工作`) : t('t = one stage computation slot · same cell size and eight jobs in both schedules', 't = 每段计算一片 · 两种日程格宽相同，也都有八份工作')}</text>
        <text x={phone ? 18 : 30} y={phone ? 64 : 86} class="small"><tspan fill="var(--accent)">■</tspan> {t('compute', '计算')} <tspan fill="var(--muted)">■</tspan> {t('idle', '空闲')}</text>
        <text x={phone ? 18 : 46} y={phone ? 82 : 160} class="small strong">{t(phone ? 'CONSTRUCTED SERIAL' : 'CONSTRUCTED SERIAL · NO OVERLAP', '构造串行基线')}</text>
        <text x={phone ? 164 : 416} y={phone ? 82 : 160} class="small strong">{t('WITH MICROBATCHES', 'microbatch 重叠')}</text>
        {#each [0, 1] as stage}
          {@const rowY = (phone ? 66 : 140) + stage * (phone ? 24 : 50)}
          <text x={phone ? 18 : 46} y={rowY + (phone ? 33 : 45)} class="tiny">S{stage}</text>
          {#each serialSlotIds as slot}
            {@const state = serialFinalState(stage, slot)}
            {@const x = (phone ? 38 : 76) + slot * (phone ? 14 : 30)}
            <rect data-compare-serial={`${stage}-${slot}`} data-state={state} x={x} y={rowY + (phone ? 20 : 55)} width={phone ? 12 : 26} height={phone ? 18 : 32} rx="3" fill={state === 'compute' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={state === 'compute' ? 'var(--accent)' : 'var(--line)'} />
            <text x={x + (phone ? 6 : 13)} y={rowY + (phone ? 33 : 77)} text-anchor="middle" class="tiny" fill={state === 'idle' ? 'var(--muted)' : 'var(--fg)'}>{serialFinalValue(stage, slot)}</text>
          {/each}
        {/each}
        <text x={phone ? 18 : 46} y={phone ? 146 : 285} class="small strong">{C.serialSlots}t · {C.serialCapacity - C.usefulJobs} {t('idle', '格空闲')}</text>
        {#each [0, 1] as stage}
          {@const rowY = (phone ? 66 : 140) + stage * (phone ? 24 : 50)}
          <text x={phone ? 164 : 416} y={rowY + (phone ? 33 : 45)} class="tiny">S{stage}</text>
          {#each pipelineSlotIds as slot}
            {@const state = pipelineFinalState(stage, slot)}
            {@const group = slot - stage}
            {@const x = (phone ? 184 : 446) + slot * (phone ? 14 : 30)}
            <rect data-compare-pipeline={`${stage}-${slot}`} data-state={state} x={x} y={rowY + (phone ? 20 : 55)} width={phone ? 12 : 26} height={phone ? 18 : 32} rx="3" fill={state === 'compute' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={state === 'compute' ? 'var(--accent)' : 'var(--line)'} />
            <text x={x + (phone ? 6 : 13)} y={rowY + (phone ? 33 : 77)} text-anchor="middle" class="tiny" fill={state === 'idle' ? 'var(--muted)' : 'var(--fg)'}>{state === 'compute' ? D.microbatches[group] : '·'}</text>
          {/each}
        {/each}
        <text x={phone ? 164 : 416} y={phone ? 146 : 285} class="small strong">{C.pipelineSlots}t · {C.pipelineIdle} {t('idle', '格空闲')}</text>
        <text x={W / 2} y={phone ? 164 : 315} text-anchor="middle" class="tiny" opacity={phase >= 2 ? 1 : 0}>{phone ? t('A ends at 2t · B, C, D add 1t → 5t', 'A 到 2t 走完 · B、C、D 各加 1t → 5t') : t('A finishes at 2t · B, C, D add 1t each', 'A 用 2t 走完 · B、C、D 各加 1t')}</text>
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          <text data-compare-useful x={W / 2} y={phone ? 182 : 420} text-anchor="middle" class="result">{C.microbatches} {t('groups', '组')} × {D.stageCount} {t('stages', '段')} = {C.usefulJobs} {t('useful jobs', '份有效工作')}</text>
        </g>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text data-compare-times x={W / 2} y={phone ? 200 : 465} text-anchor="middle" class="result">{C.microbatches} × 2t = {C.serialSlots}t · ({C.microbatches} + 2 − 1)t = {C.pipelineSlots}t</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text data-compare-makespan x={W / 2} y={phone ? 218 : 505} text-anchor="middle" class="small">{t('whole-batch makespan = first start → last finish', '整批 makespan = 首次开始 → 最后完成')}</text>
          <text data-compare-ratio x={W / 2} y={phone ? 236 : 540} text-anchor="middle" class="result">{t('makespan ratio', 'makespan 比')} = {C.serialSlots}t ÷ {C.pipelineSlots}t = {C.idealTimeRatio}</text>
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <text data-compare-bubble-capacity x={W / 2} y={phone ? 254 : 590} text-anchor="middle" class={phone ? 'small' : 'result'}>{t(`idle cells ÷ all ${C.pipelineCapacity} stage-slots`, `空闲格 ÷ 全部 ${C.pipelineCapacity} 个 stage 格`)} = {C.pipelineIdle} ÷ {C.pipelineCapacity} = {C.bubbleRatio * 100}%</text>
          <text data-compare-bubble-work x={W / 2} y={phone ? 272 : 630} text-anchor="middle" class={phone ? 'small' : 'result'}>{t(`idle cells ÷ ${C.usefulJobs} useful cells`, `空闲格 ÷ ${C.usefulJobs} 格有效工作`)} = {C.pipelineIdle} ÷ {C.usefulJobs} = {C.idleToWorkRatio * 100}%</text>
        </g>
      {/if}

      {#if step === 5}
        {#if phone}
          <text x="18" y="48" class="label">{t('Same groups A, B · same cell width', '同样 A、B 两组 · 相同格宽')}</text>
          <text x="18" y="64" class="small"><tspan fill="var(--accent)">■</tspan> {t('compute', '计算')} <tspan fill="var(--muted)">■</tspan> {t('idle', '空闲')}</text>
          <text x="18" y="82" class="tiny">{t('Two separate grids · unequal S1 adds waiting', '两个独立网格 · S1 不均增加等待')}</text>
          <text x="18" y="102" class="small strong">{t('EQUAL · 1 slot', '相等 · 一片')}</text>
          <text x="158" y="102" class="small strong">{t('UNEQUAL · S1 = 2', '不均 · S1 两片')}</text>
          {#each [0, 1] as stage}
            {@const rowY = 122 + stage * 32}
            <text x="18" y={rowY + 15} class="tiny">S{stage}</text>
            {#each equalSlotIds as slot}
              {@const state = equalState(stage, slot)}
              {@const x = 36 + slot * 21}
              <rect data-equal-cell={`${stage}-${slot}`} data-state={state} x={x} y={rowY} width="18" height="22" rx="4" fill={state === 'compute' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={state === 'compute' ? 'var(--accent)' : 'var(--line)'} />
              <text x={x + 9} y={rowY + 15} text-anchor="middle" class="result" fill={state === 'idle' ? 'var(--muted)' : 'var(--fg)'}>{equalValue(stage, slot)}</text>
            {/each}
            <text x="158" y={rowY + 15} class="tiny">S{stage}</text>
            {#each unequalSlotIds as slot}
              {@const state = unequalState(stage, slot)}
              {@const x = 176 + slot * 21}
              <rect data-unequal-cell={`${stage}-${slot}`} data-state={state} x={x} y={rowY} width="18" height="22" rx="4" fill={state === 'compute' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={state === 'compute' ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={state === 'waiting' ? '3 3' : undefined} />
              <text x={x + 9} y={rowY + 15} text-anchor="middle" class="result" fill={state === 'idle' ? 'var(--muted)' : 'var(--fg)'}>{unequalValue(stage, slot)}</text>
            {/each}
          {/each}
          <g opacity={phase >= 2 ? 1 : 0} class="reveal">
            <text data-equal-count x="18" y="195" class="small strong">{I.equalSlots} {t('slots', '片')} · {I.equalUseful}+{I.equalIdle}</text>
            <text data-unequal-count x="158" y="195" class="small strong">{I.unequalSlots} {t('slots', '片')} · {I.unequalUseful}+{I.unequalIdle}</text>
            <text data-unequal-arithmetic x={W / 2} y="220" text-anchor="middle" class="result">2 × 1 + 2 × 2 = {I.unequalUseful} · 2 × {I.unequalSlots} − {I.unequalUseful} = {I.unequalIdle}</text>
            <text x={W / 2} y="245" text-anchor="middle" class="small">{t('S0 finishes B in slot 2, then waits in slots 3–5', 'S0 第 2 片算完 B，第 3–5 片等待')}</text>
          </g>
          <text data-step6-handoff x={W / 2} y="275" text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>{t('Step 5’s A–D · equal stages · split each group?', '第 5 步 A–D · 每段一片 · 每组拆半？')}</text>
        {:else}
          <text x="30" y="58" class="label">{t('Same groups A and B · stage 1 now takes two slots per group', '同样 A、B 两组 · 现在 stage 1 每组用两片')}</text>
          <text x="30" y="86" class="small"><tspan fill="var(--accent)">■</tspan> {t('compute', '计算')} <tspan fill="var(--muted)">■</tspan> {t('idle', '空闲')}</text>
          <text x="46" y="140" class="small strong">{t('EQUAL · 1 slot each', '相等 · 每段一片')}</text>
          <text x="416" y="140" class="small strong">{t('UNEQUAL · S1 = 2 slots', '不均 · S1 每份两片')}</text>
          {#each [0, 1] as stage}
            {@const rowY = 180 + stage * 80}
            <text x="46" y={rowY + 32} class="tiny">S{stage}</text>
            {#each equalSlotIds as slot}
              {@const state = equalState(stage, slot)}
              {@const x = 80 + slot * 50}
              <rect data-equal-cell={`${stage}-${slot}`} data-state={state} x={x} y={rowY} width="44" height="50" rx="5" fill={state === 'compute' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={state === 'compute' ? 'var(--accent)' : 'var(--line)'} />
              <text x={x + 22} y={rowY + 31} text-anchor="middle" class="result" fill={state === 'idle' ? 'var(--muted)' : 'var(--fg)'}>{equalValue(stage, slot)}</text>
            {/each}
          {/each}
          <text data-equal-count x="46" y="365" class="small strong" opacity={phase >= 2 ? 1 : 0}>{I.equalSlots} {t('slots', '片')} · {I.equalUseful} {t('compute', '计算')} + {I.equalIdle} {t('idle', '空闲')}</text>
          {#each [0, 1] as stage}
            {@const rowY = 180 + stage * 80}
            <text x="416" y={rowY + 32} class="tiny">S{stage}</text>
            {#each unequalSlotIds as slot}
              {@const state = unequalState(stage, slot)}
              {@const x = 416 + slot * 50}
              <rect data-unequal-cell={`${stage}-${slot}`} data-state={state} x={x} y={rowY} width="44" height="50" rx="5" fill={state === 'compute' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={state === 'compute' ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={state === 'waiting' ? '3 3' : undefined} />
              <text x={x + 22} y={rowY + 31} text-anchor="middle" class="result" fill={state === 'idle' ? 'var(--muted)' : 'var(--fg)'}>{unequalValue(stage, slot)}</text>
            {/each}
          {/each}
          <g opacity={phase >= 2 ? 1 : 0} class="reveal">
            <text data-unequal-count x="416" y="365" class="small strong">{I.unequalSlots} {t('slots', '片')} · {I.unequalUseful} {t('compute', '计算')} + {I.unequalIdle} {t('idle', '空闲')}</text>
            <text data-unequal-arithmetic x={W / 2} y="470" text-anchor="middle" class="result">2 × 1 + 2 × 2 = {I.unequalUseful} · 2 × {I.unequalSlots} − {I.unequalUseful} = {I.unequalIdle}</text>
            <text x={W / 2} y="510" text-anchor="middle" class="small">{t('S0 finishes B in slot 2, then waits in slots 3–5', 'S0 第 2 片算完 B，第 3–5 片等待')}</text>
          </g>
          <text data-step6-handoff x={W / 2} y="570" text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>{t('Back to Step 5’s A–D and equal one-slot stages: what changes when each group splits?', '回到第 5 步的 A–D 和每段一片：每组拆半会怎样？')}</text>
        {/if}
      {/if}

      {#if step === 6}
        <text x={phone ? 18 : 30} y={phone ? 48 : 58} class="label">{t(phone ? 'matrix row = one row of request work · 1 MB/row' : 'matrix row = one row of a request’s matrix work · 1 MB/row', '矩阵行 = 请求矩阵工作中的一行 · 1 MB/行')}</text>
        <text x={phone ? 18 : 30} y={phone ? 64 : 86} class="small">{t(phone ? 't = original stage time · c = fixed cost/hand-off' : 't = one original microbatch’s stage time · c = fixed scheduling + hand-off cost', phone ? 't = 原 microbatch 的段耗时 · c = 每次固定交接成本' : 't = 一个原 microbatch 的段耗时 · c = 每次固定的调度与交接成本')}</text>
        <text x={phone ? 18 : 30} y={phone ? 80 : 112} class="tiny"><tspan fill="var(--accent)">■</tspan> {t('work', '工作')} <tspan fill="var(--muted)">■</tspan> {t('bubble', '气泡')} · {t(phone ? 'hand-off: microbatch S0→S1' : 'box = microbatch · hand-off = S0→S1 delivery', phone ? '交接：microbatch S0→S1' : '框 = microbatch · 交接 = S0→S1 传送')}</text>
        <text data-original-header x={W / 2} y={phone ? 94 : 145} text-anchor="middle" class="small strong">{phone ? t(`${K.originalGroups} microbatches · ${K.rowsPerOriginal} rows · original ${K.originalDeliveries} hand-offs`, `${K.originalGroups} 个 microbatch · 每个 ${K.rowsPerOriginal} 行 · 原 ${K.originalDeliveries} 次交接`) : t(`${K.originalGroups} microbatches · ${K.rowsPerOriginal} rows each`, `${K.originalGroups} 个 microbatch · 每个 ${K.rowsPerOriginal} 行`)}</text>
        {#each D.microbatches as group, i}
          {@const cardW = phone ? 60 : 120}
          {@const x = (W - K.originalGroups * cardW) / 2 + i * cardW}
          <rect data-original-group={group} data-rows={K.rowsPerOriginal} data-activation-mb={K.originalActivationMb} x={x + 2} y={phone ? 106 : 175} width={cardW - 4} height={phone ? 22 : 50} rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-dasharray={activeSplit === i ? '3 3' : undefined} opacity={activeSplit === i ? 0.25 : 1} />
          <text x={x + cardW / 2} y={(phone ? 106 : 175) + (phone ? 16 : 32)} text-anchor="middle" class="result" opacity={activeSplit === i ? 0 : 1}>{group}</text>
          {#if phase >= splitCompare || phase < splitDelivery(i)}
            <text data-original-handoff={group} x={x + cardW / 2} y={phone ? 140 : 255} text-anchor="middle" class={phone ? 'small' : 'result'}>↓</text>
          {/if}
        {/each}
        {#if !phone}
          <text data-handoff-account x={W / 2} y="280" text-anchor="middle" class="small strong">{phase === 0 ? t(`S0 → S1 · ${K.originalDeliveries} boundary deliveries`, `S0 → S1 · ${K.originalDeliveries} 次边界交接`) : phase < splitCompare ? t(`S0 → S1 · ${K.originalDeliveries - deliveredOriginals} original + ${deliveredOriginals * 2} smaller = ${K.originalDeliveries + deliveredOriginals} hand-offs`, `S0 → S1 · ${K.originalDeliveries - deliveredOriginals} 份原 microbatch + ${deliveredOriginals * 2} 份小份 = ${K.originalDeliveries + deliveredOriginals} 次交接`) : t(`S0 → S1 · ${K.originalDeliveries} original → ${K.smallerDeliveries} smaller deliveries`, `S0 → S1 · 原 ${K.originalDeliveries} 次 → 小份 ${K.smallerDeliveries} 次交接`)}</text>
        {/if}
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          {#if activeSplit >= 0}
            {@const group = D.microbatches[activeSplit]}
            <text data-split-note={group} x={W / 2} y={phone ? 158 : 320} text-anchor="middle" class="small strong">{t(phone ? `${group}: ${K.rowsPerSmaller}+${K.rowsPerSmaller}=${K.rowsPerOriginal} rows · ${K.smallerActivationMb}+${K.smallerActivationMb}=${K.originalActivationMb} MB · hand-offs ${K.originalDeliveries + deliveredOriginals}` : `${group}: ${K.rowsPerSmaller} + ${K.rowsPerSmaller} = ${K.rowsPerOriginal} rows · ${K.smallerActivationMb} MB + ${K.smallerActivationMb} MB = ${K.originalActivationMb} MB`, phone ? `${group}: ${K.rowsPerSmaller}+${K.rowsPerSmaller}=${K.rowsPerOriginal} 行 · ${K.smallerActivationMb}+${K.smallerActivationMb}=${K.originalActivationMb} MB · 交接 ${K.originalDeliveries + deliveredOriginals} 次` : `${group}: ${K.rowsPerSmaller} + ${K.rowsPerSmaller} = ${K.rowsPerOriginal} 行 · ${K.smallerActivationMb} MB + ${K.smallerActivationMb} MB = ${K.originalActivationMb} MB`)}</text>
          {:else}
            <text data-split-summary x={W / 2} y={phone ? 158 : 320} text-anchor="middle" class="small strong">{t(phone ? `${K.smallerGroups} half-size · ${K.rowsPerSmaller}+${K.rowsPerSmaller}=${K.rowsPerOriginal} rows/original · ${K.originalDeliveries}→${K.smallerDeliveries} hand-offs` : `${K.smallerGroups} half-size microbatches · ${K.rowsPerSmaller} rows each · ${K.rowsPerSmaller} + ${K.rowsPerSmaller} = ${K.rowsPerOriginal} per original`, phone ? `${K.smallerGroups} 小份 · 每组 ${K.rowsPerSmaller}+${K.rowsPerSmaller}=${K.rowsPerOriginal} 行 · 交接 ${K.originalDeliveries}→${K.smallerDeliveries}` : `${K.smallerGroups} 个半量 microbatch · 每个 ${K.rowsPerSmaller} 行 · 每组 ${K.rowsPerSmaller} + ${K.rowsPerSmaller} = ${K.rowsPerOriginal} 行`)}</text>
          {/if}
          {#each smallerGroups as group, i}
            {@const originalIndex = Math.floor(i / 2)}
            {#if phase >= splitStart(originalIndex)}
              {@const delivered = phase >= splitDelivery(originalIndex)}
              {@const cardW = phone ? 30 : 60}
              {@const x = (W - K.smallerGroups * cardW) / 2 + i * cardW}
              <g class="split-piece" data-source-stage="S0" data-destination-stage="S1" style:transform={`translateY(${delivered ? 0 : phone ? -64 : -170}px)`}>
                <rect data-smaller-group={group} data-split-for={D.microbatches[originalIndex]} data-piece-state={delivered ? 'delivered' : 'split-at-original'} data-rows={K.rowsPerSmaller} data-activation-mb={K.smallerActivationMb} x={x + 2} y={phone ? 170 : 345} width={cardW - 4} height={phone ? 22 : 50} rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
                <text x={x + cardW / 2} y={(phone ? 170 : 345) + (phone ? 16 : 32)} text-anchor="middle" class="result">{group}</text>
                <text data-smaller-handoff={group} x={x + cardW / 2} y={phone ? 204 : 425} text-anchor="middle" class={phone ? 'small' : 'result'} opacity={delivered ? 1 : 0}>↓</text>
              </g>
            {/if}
          {/each}
        </g>
        <g data-work-conservation opacity={phase >= splitCompare ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 220 : 480} text-anchor="middle" class="small strong">{t(phone ? `${K.originalGroups}×${K.rowsPerOriginal}=${K.smallerGroups}×${K.rowsPerSmaller}=${K.rowsPerStage} rows/stage · ${K.totalActivationMb} MB both` : `${K.originalGroups}×${K.rowsPerOriginal} = ${K.smallerGroups}×${K.rowsPerSmaller} = ${K.rowsPerStage} rows/stage · ${K.originalGroups}×${K.originalActivationMb} MB = ${K.smallerGroups}×${K.smallerActivationMb} MB = ${K.totalActivationMb} MB`, phone ? `${K.originalGroups}×${K.rowsPerOriginal}=${K.smallerGroups}×${K.rowsPerSmaller}=${K.rowsPerStage} 行/段 · 都是 ${K.totalActivationMb} MB` : `每段 ${K.originalGroups}×${K.rowsPerOriginal} = ${K.smallerGroups}×${K.rowsPerSmaller} = ${K.rowsPerStage} 行 · 激活都是 ${K.totalActivationMb} MB`)}</text>
        </g>
        <g data-benefit opacity={phase >= splitBenefit ? 1 : 0} class="reveal">
          {#if phone}
            <text x={W / 2} y="238" text-anchor="middle" class="small strong">{t(`${K.originalBubbleTime}t→${K.smallerBubbleTime}t bubble · ${K.originalMakespan}t→${K.smallerMakespan}t batch · ${K.usefulComputeTime}t work`, `气泡 ${K.originalBubbleTime}t→${K.smallerBubbleTime}t · 整批 ${K.originalMakespan}t→${K.smallerMakespan}t · 工作 ${K.usefulComputeTime}t`)}</text>
          {:else}
            <text x="46" y="510" class="small strong">{K.originalGroups} {t('MICROBATCHES', '个 MICROBATCH')}</text>
            <text x="386" y="510" class="small strong">{K.smallerGroups} {t('HALF-SIZE MICROBATCHES', '个半量 MICROBATCH')}</text>
            <text x="46" y="535" class="tiny">{t('makespan', '整批耗时')} {K.originalMakespan}t</text>
            <text x="386" y="535" class="tiny">{t('makespan', '整批耗时')} {K.smallerMakespan}t</text>
            <rect data-makespan-bar="original" data-time={K.originalMakespan} data-scale="50" x="46" y="545" width={K.originalMakespan * 50} height="14" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
            <rect data-makespan-bar="smaller" data-time={K.smallerMakespan} data-scale="50" x="386" y="545" width={K.smallerMakespan * 50} height="14" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="46" y="580" class="tiny">{t('bubble', '气泡')} {K.originalBubbleTime}t</text>
            <text x="386" y="580" class="tiny">{t('bubble', '气泡')} {K.smallerBubbleTime}t</text>
            <rect data-bubble-bar="original" data-time={K.originalBubbleTime} data-scale="50" x="46" y="590" width={K.originalBubbleTime * 50} height="14" rx="3" fill="var(--panel)" stroke="var(--muted)" />
            <rect data-bubble-bar="smaller" data-time={K.smallerBubbleTime} data-scale="50" x="386" y="590" width={K.smallerBubbleTime * 50} height="14" rx="3" fill="var(--panel)" stroke="var(--muted)" />
            <text x={W / 2} y="620" text-anchor="middle" class="tiny">{t(`50 px = 1t · useful compute = ${K.usefulComputeTime}t in both`, `50 px = 1t · 两边有效计算都是 ${K.usefulComputeTime}t`)}</text>
          {/if}
        </g>
        <g data-cost opacity={phase >= splitCost ? 1 : 0} class="reveal">
          {#if phone}
            <text data-cost-comparison x={W / 2} y="256" text-anchor="middle" class="small strong">{t(`rows/job ${K.rowsPerOriginal}→${K.rowsPerSmaller} · fixed cost ${K.originalDeliveries}c→${K.smallerDeliveries}c`, `矩阵行/份 ${K.rowsPerOriginal}→${K.rowsPerSmaller} · 固定成本 ${K.originalDeliveries}c→${K.smallerDeliveries}c`)}</text>
            <text x={W / 2} y="278" text-anchor="middle" class="small">{t('Which existing work can become a microbatch?', '哪些已有工作能组成 microbatch？')}</text>
          {:else}
            <text x={W / 2} y="655" text-anchor="middle" class="small strong">{t(`COST · matrix rows/job ${K.rowsPerOriginal} → ${K.rowsPerSmaller} · fixed hand-offs ${K.originalDeliveries} → ${K.smallerDeliveries}`, `代价 · 每份矩阵行数 ${K.rowsPerOriginal} → ${K.rowsPerSmaller} · 固定交接 ${K.originalDeliveries} → ${K.smallerDeliveries}`)}</text>
            <text data-cost-comparison x={W / 2} y="685" text-anchor="middle" class="result">{t(`total cost model: ${K.originalMakespan}t + ${K.originalDeliveries}c  vs  ${K.smallerMakespan}t + ${K.smallerDeliveries}c`, `总成本模型：${K.originalMakespan}t + ${K.originalDeliveries}c 对 ${K.smallerMakespan}t + ${K.smallerDeliveries}c`)}</text>
            <text x={W / 2} y="715" text-anchor="middle" class="small">{t('Smaller jobs may underuse the GPU · c is constructed, not measured', '较小计算份可能用不满 GPU · c 是构造单位，不是实测')}</text>
            <text x={W / 2} y="755" text-anchor="middle" class="small">{t('Which existing work can become a microbatch?', '哪些已有工作能组成 microbatch？')}</text>
          {/if}
        </g>
      {/if}

      {#if step === 7}
        <text x={phone ? 18 : 30} y={phone ? 52 : 58} class="label">{phone ? t('New examples · existing work only', '新构造例 · 只用已有工作') : t('Two new constructed examples · work must already exist', '两个新构造例 · 工作必须已经存在')}</text>
        <text x={phone ? 18 : 30} y={phone ? 70 : 86} class="small"><tspan fill="var(--accent)">■</tspan> {phone ? t('available', '已有') : t('available work', '已有工作')} <tspan fill="var(--muted)">■</tspan> {phone ? t('idle', '空闲') : t('idle bubble', '空闲气泡')} · ? = {phone ? t('future', '未来') : t('future token', '未来 token')}</text>
        {#if phone}
          <rect x="18" y="78" width="264" height="80" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="96" class="small strong">DECODE · {t('one request', '一个请求')}</text>
          <text x="34" y="111" class="tiny">{t('next token needs the current token', '下一个 token 依赖当前 token')}</text>
          <rect data-decode-current x="34" y="117" width="50" height="24" rx="5" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="59" y="135" text-anchor="middle" class="result">t1</text>
          <rect data-decode-future x="94" y="117" width="50" height="24" rx="5" fill="var(--bg)" stroke={phase >= 2 ? 'var(--eos)' : 'var(--line)'} stroke-dasharray="4 3" />
          <text x="119" y="135" text-anchor="middle" class="result" fill={phase >= 2 ? 'var(--eos)' : 'var(--fg)'}>{phase >= 2 ? '?' : 't2'}</text>
          <text x="156" y="124" class="tiny">S0 → S1</text>
          <text x="156" y="140" class="tiny" opacity={phase >= 1 ? 1 : 0}>{t('t1 can advance', 't1 可以前进')}</text>
          <text data-decode-blocked x="34" y="153" class="tiny strong" opacity={phase >= 2 ? 1 : 0}>{t('t2 = not generated · no microbatch', 't2 尚未生成 · 不能凑组')}</text>

          <rect x="18" y="166" width="264" height="72" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="184" class="small strong">PREFILL · {t('one existing prompt', '一个已有 prompt')}</text>
          <text x="34" y="199" class="tiny">{t('each existing chunk = one microbatch', '每个已有分块 = 一个 microbatch')}</text>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            {#each [0, 1] as stage}
              <text x="34" y={217 + stage * 18} class="tiny">S{stage}</text>
              {#each pipelineSlotIds as slot}
                {@const group = slot - stage}
                {@const state = group >= 0 && group < F.length ? 'compute' : 'idle'}
                {@const x = 64 + slot * 40}
                <rect data-prefill-cell={`${stage}-${slot}`} data-state={state} x={x} y={205 + stage * 18} width="35" height="14" rx="3" fill={state === 'compute' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={state === 'compute' ? 'var(--accent)' : 'var(--line)'} />
                <text x={x + 17} y={217 + stage * 18} text-anchor="middle" class="tiny" fill={state === 'idle' ? 'var(--muted)' : 'var(--fg)'}>{state === 'compute' ? F[group] : '·'}</text>
              {/each}
            {/each}
          </g>
          <text data-chapter-close x={W / 2} y="249" text-anchor="middle" class="small strong" opacity={phase >= 4 ? 1 : 0}>{t('smaller chunks: less bubble time, more hand-offs', '分块更小：气泡时间更少，交接更多')}</text>
        {:else}
          <rect x="30" y="120" width="320" height="340" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="46" y="150" class="small strong">DECODE · {t('one request', '一个请求')}</text>
          <text x="46" y="178" class="tiny">{t('the next token depends on the current one', '下一个 token 依赖当前 token')}</text>
          <rect data-decode-current x="55" y="205" width="64" height="52" rx="6" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="87" y="238" text-anchor="middle" class="result">t1</text>
          <rect data-decode-future x="145" y="205" width="64" height="52" rx="6" fill="var(--bg)" stroke={phase >= 2 ? 'var(--eos)' : 'var(--line)'} stroke-dasharray="4 3" />
          <text x="177" y="238" text-anchor="middle" class="result" fill={phase >= 2 ? 'var(--eos)' : 'var(--fg)'}>{phase >= 2 ? '?' : 't2'}</text>
          <text x="55" y="292" class="tiny">S0 → S1</text>
          <text x="55" y="322" class="small" opacity={phase >= 1 ? 1 : 0}>{t('t1 can advance', 't1 可以前进')}</text>
          <g opacity={phase >= 2 ? 1 : 0} class="reveal">
            <text data-decode-blocked x="55" y="352" class="small strong">{t('t2 = not generated', 't2 = 尚未生成')}</text>
            <text x="55" y="382" class="tiny">{t('no future-token microbatch', '未来 token 不能凑组')}</text>
          </g>
          <rect x="370" y="120" width="320" height="340" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="386" y="150" class="small strong">PREFILL · {t('one existing prompt', '一个已有 prompt')}</text>
          <text x="386" y="178" class="tiny">{t('each existing chunk = one microbatch', '每个已有分块 = 一个 microbatch')}</text>
          {#each F as chunk, i}
            {@const x = 386 + i * 64}
            <rect data-prefill-chunk={chunk} x={x} y="205" width="58" height="52" rx="5" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase >= 3 ? undefined : '3 3'} />
            <text x={x + 29} y="238" text-anchor="middle" class="result">{phase >= 3 ? chunk : '·'}</text>
          {/each}
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            {#each [0, 1] as stage}
              <text x="386" y={310 + stage * 55} class="tiny">S{stage}</text>
              {#each pipelineSlotIds as slot}
                {@const group = slot - stage}
                {@const state = group >= 0 && group < F.length ? 'compute' : 'idle'}
                {@const x = 416 + slot * 48}
                <rect data-prefill-cell={`${stage}-${slot}`} data-state={state} x={x} y={285 + stage * 55} width="42" height="38" rx="4" fill={state === 'compute' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={state === 'compute' ? 'var(--accent)' : 'var(--line)'} />
                <text x={x + 21} y={310 + stage * 55} text-anchor="middle" class="tiny" fill={state === 'idle' ? 'var(--muted)' : 'var(--fg)'}>{state === 'compute' ? F[group] : '·'}</text>
              {/each}
            {/each}
            <text data-prefill-ready x="386" y="430" class="small">{t('existing chunks can flow', '已有分块可以流动')}</text>
          </g>
          <g opacity={phase >= 4 ? 1 : 0} class="reveal">
            <text data-chapter-close x={W / 2} y="565" text-anchor="middle" class="small strong">{t('PP splits layers · microbatches overlap existing work', 'PP 按层拆分 · microbatch 重叠已有工作')}</text>
            <text data-chapter-tradeoff x={W / 2} y="605" text-anchor="middle" class="small">{t('remaining bubbles = fill and drain idle cells · smaller chunks add hand-offs', '剩余气泡 = 填入和收尾的空闲格 · 更小分块增加交接')}</text>
          </g>
        {/if}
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
  .result { font-family: var(--mono); font-size: 17px; font-weight: 650; }
  .code { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .reveal { transition: none; }
  .split-piece { transition: transform 400ms ease; }
  @media (prefers-reduced-motion: reduce) {
    .split-piece { transition: none; }
  }
  @media (min-width: 601px) {
    .footnote { font-size: 12px; }
    figure[data-animation-step] :is(.tiny, .small, .footnote) { font-size: 14px; }
    figure[data-animation-step="6"] :is(.label, .tiny, .small, .footnote, .result) { font-size: 18px; }
    figure[data-animation-step="7"] :is(.label, .small, .footnote) { font-size: 17px; }
    figure[data-animation-step="7"] .tiny { font-size: 16px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 11px; }
    .tiny { font-size: 11px; }
    .result { font-size: 13px; }
    .code { font-size: 10px; }
  }
</style>
