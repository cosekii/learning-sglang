<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    QWEN_SPEECH_DEFAULT_STAGE_PROCESSES,
    QWEN_SPEECH_REPLICA2_STAGE_PROCESSES,
    QWEN_SPEECH_UNCHANGED_STAGE_COUNT,
    QWEN_SPEECH_DEFAULT_COPY_COUNT,
    QWEN_SPEECH_REPLICA2_COPY_COUNT,
    QWEN_SPEECH_DEFAULT_GPU_IDS,
    QWEN_SPEECH_REPLICA2_GPU_IDS,
    QWEN_SPEECH_DEFAULT_GPU_COUNT,
    QWEN_SPEECH_REPLICA2_GPU_COUNT,
    COLOCATED_SPEECH_GROUP,
    COLOCATED_SPEECH_STAGE_COUNT,
    COLOCATED_SPEECH_SCHEDULER_COUNT,
    COLOCATED_SPEECH_SEPARATE_PROCESS_COUNT,
    COLOCATED_SPEECH_SHARED_PROCESS_COUNT,
    TP_EXAMPLE_SIZE,
    TP_EXAMPLE_STAGE_COUNT,
    TP_EXAMPLE_GPU_IDS,
    TP_EXAMPLE_PROCESS_COUNT,
    TP_EXAMPLE_GPU_COUNT,
    TP_ROW_EXAMPLE_INPUT,
    TP_ROW_EXAMPLE_WEIGHTS,
    TP_ROW_EXAMPLE_PRODUCTS,
    TP_ROW_EXAMPLE_TOTAL,
    TP_ROW_EXAMPLE_WEIGHTS_PER_PROCESS,
    TP_ROW_EXAMPLE_PARTITIONS,
    TP_COLUMN_EXAMPLE_INPUT,
    TP_COLUMN_EXAMPLE_WEIGHTS,
    TP_COLUMN_EXAMPLE_OUTPUTS,
    TP_COLUMN_EXAMPLE_PARTITIONS,
    TP_REPLICA_EXAMPLE_REPLICA_COUNT,
    TP_REPLICA_EXAMPLE_DEVICES,
    TP_REPLICA_EXAMPLE_DEVICE_COUNT,
    TP_REPLICA_EXAMPLE_GROUPS,
    TP_REPLICA_DUPLICATE_DEVICES,
    TP_REPLICA_DUPLICATE_GROUPS,
    SHARED_GPU_REPLICA_EXAMPLE,
    SHARED_GPU_REPLICA_GROUPS,
    SHARED_GPU_REPLICA_STAGE_NAMES,
    PROCESS_REPLICA_EXAMPLE,
    PROCESS_REPLICA_INDICES,
    PROCESS_REPLICA_STAGE_INSTANCE_COUNT,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: `Two speech stages get one more process each so queued requests can use different copies. Splitting first gives ${QWEN_SPEECH_DEFAULT_COPY_COUNT} processes; adding the copies gives ${QWEN_SPEECH_REPLICA2_COPY_COUNT}.`,
    captionZh: `两个语音 stage 各添一个进程，排队请求就能用不同副本。先拆成 ${QWEN_SPEECH_DEFAULT_COPY_COUNT} 个进程，再添成 ${QWEN_SPEECH_REPLICA2_COPY_COUNT} 个。`,
  }, {
    caption: `Replication copies the whole process. Each replica keeps both stages and their route, giving ${PROCESS_REPLICA_STAGE_INSTANCE_COUNT} stage copies.`,
    captionZh: `复制的是整个进程。每份都保留两个 stage 和原路线，共有 ${PROCESS_REPLICA_STAGE_INSTANCE_COUNT} 个 stage 副本。`,
  }, {
    caption: `These two stages must use the same GPU to share a process. The colocated config moves talker_ar to GPU 0; both stages and schedulers stay.`,
    captionZh: `这两个 stage 要共用进程，就得同用一张 GPU。同卡配置把 talker_ar 挪到 GPU 0；stage 和 scheduler 仍各有两个。`,
  }, {
    caption: `One stage splits its weights across two TP ranks, one per GPU. Their partial sums, ${TP_ROW_EXAMPLE_PARTITIONS[0].partial} and ${TP_ROW_EXAMPLE_PARTITIONS[1].partial}, become ${TP_ROW_EXAMPLE_TOTAL} through SUM all-reduce.`,
    captionZh: `两个 TP rank 分担一个 stage 的权重，各占一张 GPU。各自算出 ${TP_ROW_EXAMPLE_PARTITIONS[0].partial} 和 ${TP_ROW_EXAMPLE_PARTITIONS[1].partial}，SUM all-reduce 再相加成 ${TP_ROW_EXAMPLE_TOTAL}。`,
  }, {
    caption: `Each process computes a different answer from the same input. all-gather gives both processes [${TP_COLUMN_EXAMPLE_OUTPUTS.join(', ')}].`,
    captionZh: `两个进程用同一输入，各算一个答案。all-gather 把答案收齐，两边都得到 [${TP_COLUMN_EXAMPLE_OUTPUTS.join(', ')}]。`,
  }, {
    caption: `With gather_output = false, each process returns only its own answer. Process 0 returns [${TP_COLUMN_EXAMPLE_OUTPUTS[0]}]; process 1 returns [${TP_COLUMN_EXAMPLE_OUTPUTS[1]}].`,
    captionZh: `gather_output = false 时，每个进程只返回自己的答案。进程 0 返回 [${TP_COLUMN_EXAMPLE_OUTPUTS[0]}]，进程 1 返回 [${TP_COLUMN_EXAMPLE_OUTPUTS[1]}]。`,
  }, {
    caption: `Four GPU ids form two TP pairs. A repeated GPU inside one pair is rejected.`,
    captionZh: `四个 GPU 编号组成两个 TP 组。组内重复使用一张 GPU 会被拒绝。`,
  }, {
    caption: `Two one-process copies may share GPU 0. The two 0s sit in separate groups; Step 7 put both in one TP group.`,
    captionZh: `两个单进程副本可以共用 GPU 0。这里两个 0 分属两组；第 7 步的两个 0 同在一组。`,
  }, {
    caption: `A enters rank 0, which queues work for rank 1; 17 and 53 become 70. Rank 0 sends A's result onward; which Step 1 copy takes next?`,
    captionZh: `A 进入 rank 0，工作再排队给 rank 1；17、53 合成 70。rank 0 交出 A 的结果；下个请求去哪份？`,
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  const PHASE_COUNTS = [6, 5, 5, 6, 6, 5, 5, 5, 8];
  let phase = $state(0);
  let reducedMotion = $state(false);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
    phase = 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reducedMotion = reduce;
    if (reduce) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * 1400));
      const ms = count * 1400 + 1800;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });
  const W = $derived(phone ? 300 : 720), H = $derived(phone ? (step === 0 ? 850 : step === 1 ? 900 : step === 2 ? 810 : step === 3 || step === 4 || step === 5 ? 850 : step === 6 || step === 7 ? 345 : 316) : 480);
  const panels = $derived(phone ? [
    { x: 15, y: 75, w: 270, h: 350, replica2: false },
    { x: 15, y: 440, w: 270, h: 350, replica2: true },
  ] : [
    { x: 20, y: 80, w: 325, h: 355, replica2: false },
    { x: 375, y: 80, w: 325, h: 355, replica2: true },
  ]);
  const groupPanels = $derived(phone ? [
    { x: 15, y: 85, w: 270, h: 300, shared: false },
    { x: 15, y: 405, w: 270, h: 300, shared: true },
  ] : [
    { x: 20, y: 90, w: 325, h: 300, shared: false },
    { x: 375, y: 90, w: 325, h: 300, shared: true },
  ]);
  const tpPanels = $derived(phone ? [
    { x: 15, y: 58, w: 270, h: 65, tp: false },
    { x: 15, y: 131, w: 270, h: 166, tp: true },
  ] : [
    { x: 20, y: 105, w: 325, h: 300, tp: false },
    { x: 375, y: 105, w: 325, h: 300, tp: true },
  ]);
  const replicaPanels = $derived([
    { x: phone ? 15 : 20, y: 85, w: phone ? 270 : 200, h: phone ? 220 : 260, replica: null },
    ...PROCESS_REPLICA_INDICES.map((replica) => ({
      x: phone ? 15 : 240 + replica * 240,
      y: phone ? 325 + replica * 240 : 85,
      w: phone ? 270 : 220,
      h: phone ? 220 : 260,
      replica,
    })),
  ]);
  const logicalRoute = PROCESS_REPLICA_EXAMPLE.memberStages.join(' → ');
  const otherStages = QWEN_SPEECH_DEFAULT_STAGE_PROCESSES.filter(({ stage }) => stage !== 'talker_ar' && stage !== 'code2wav');
  const replicated = QWEN_SPEECH_DEFAULT_STAGE_PROCESSES.filter(({ stage }) => stage === 'talker_ar' || stage === 'code2wav');
  const copies = (stage: string) => QWEN_SPEECH_REPLICA2_STAGE_PROCESSES.filter((process) => process.stage === stage);
  const device = (gpu: number | null) => gpu === null ? 'CPU' : `GPU ${gpu}`;
  const columnHolder = (rank: number, at: number) => {
    if (at < rank + 2) return '[]';
    if (rank === 0) return at >= 5 ? `[${TP_COLUMN_EXAMPLE_OUTPUTS.join(', ')}]` : `[${TP_COLUMN_EXAMPLE_OUTPUTS[0]}]`;
    return at >= 4 ? `[${TP_COLUMN_EXAMPLE_OUTPUTS.join(', ')}]` : `[${TP_COLUMN_EXAMPLE_OUTPUTS[1]}]`;
  };
  const columnComparisonHolder = (rank: number, at: number, gather: boolean) => {
    if (at < rank + 1) return '[]';
    if (gather && at >= (rank === 0 ? 4 : 3)) return `[${TP_COLUMN_EXAMPLE_OUTPUTS.join(', ')}]`;
    return `[${TP_COLUMN_EXAMPLE_OUTPUTS[rank]}]`;
  };
  const tpRankResult = (isTp: boolean, rank: number, at: number) => {
    if (!isTp || at < 5) return t('request A', '请求 A');
    const partial = TP_ROW_EXAMPLE_PARTITIONS[rank].partial;
    if (at === 5) return `A.p${rank} = ${partial}`;
    return `A: ${partial} → ${TP_ROW_EXAMPLE_TOTAL}`;
  };
  const tpStatus = (isTp: boolean, at: number) => {
    if (!isTp) {
      if (at >= 7) return t('A result → other stages', 'A 的结果 → 其他 stage');
      if (at >= 1) return t('same request · one process computes', '同一个请求 · 一个进程算');
      return t('one process on GPU 0', '一个进程在 GPU 0 上');
    }
    if (at >= 7) return t('rank 0: A result → other stages', 'rank 0：A 的结果 → 其他 stage');
    if (at === 6) return t('both ranks hold the layer total', '两个 rank 都得到这一层的和');
    if (at === 5) return t('Step 4 layer in A · local results', 'A 在第 4 步的一层 · 局部结果');
    if (at === 4) return t('rank 0 only: external in · other stages out', '只有 rank 0 接收外部请求并发给其他 stage');
    if (at === 3) return t('both ranks ready · no request yet', '两个 rank 就绪 · 请求尚未进入');
    return t('rank 0 ready · no request yet', 'rank 0 就绪 · 请求尚未进入');
  };
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={step === 7 ? t('Two one-process copies use replica_devices [0, 0]. The list becomes r0 [0] and r1 [0], so both groups pass and s@r0 and s@r1 use GPU 0. Step 7 instead repeated GPU 0 inside one TP pair', '两个单进程副本使用 replica_devices [0, 0]。列表分成 r0 [0] 和 r1 [0]，两组都通过，s@r0 和 s@r1 都用 GPU 0。第 7 步则是在同一个 TP 组里重复 GPU 0') : step === 0 ? 'First separate the speech stages: seven total processes and GPU ids 0 and 1, then add one copy of each: nine total processes and GPU ids 0, 1, and 2' : step === 1 ? t('One logical tail process becomes tail@r0 and tail@r1. Each replica keeps decode and postprocess with the same index and logical route, giving four stage copies', '一个 tail 逻辑进程变成 tail@r0 和 tail@r1。每份保留相同编号的 decode 和 postprocess，逻辑路线不变，共有四个 stage 副本') : step === 2 ? t(cur.caption, cur.captionZh) : step === 3 ? t(`One constructed stage splits four weights across two TP ranks on two GPUs. Local results ${TP_ROW_EXAMPLE_PARTITIONS[0].partial} and ${TP_ROW_EXAMPLE_PARTITIONS[1].partial} are summed by all-reduce, so both ranks produce ${TP_ROW_EXAMPLE_TOTAL}, matching one process`, `一个构造 stage 把四个权重分给两张 GPU 上的两个 TP rank。SUM all-reduce 把局部结果 ${TP_ROW_EXAMPLE_PARTITIONS[0].partial} 和 ${TP_ROW_EXAMPLE_PARTITIONS[1].partial} 相加，两个 rank 都得到 ${TP_ROW_EXAMPLE_TOTAL}，与一个进程相同`) : step === 4 ? t(`Two processes share input [${TP_COLUMN_EXAMPLE_INPUT.join(', ')}] but compute different answers ${TP_COLUMN_EXAMPLE_OUTPUTS.join(' and ')}. all-gather gives both the full output [${TP_COLUMN_EXAMPLE_OUTPUTS.join(', ')}], matching one process`, `两个进程共用输入 [${TP_COLUMN_EXAMPLE_INPUT.join(', ')}]，分别算出 ${TP_COLUMN_EXAMPLE_OUTPUTS.join(' 和 ')}。all-gather 让两边都得到完整答案 [${TP_COLUMN_EXAMPLE_OUTPUTS.join(', ')}]，与一个进程相同`) : step === 5 ? t(`The same two TP processes compute ${TP_COLUMN_EXAMPLE_OUTPUTS.join(' and ')}. gather_output = true gives both [${TP_COLUMN_EXAMPLE_OUTPUTS.join(', ')}]; false returns only [${TP_COLUMN_EXAMPLE_OUTPUTS[0]}] on process 0 and [${TP_COLUMN_EXAMPLE_OUTPUTS[1]}] on process 1`, `同样的两个 TP 进程分别算出 ${TP_COLUMN_EXAMPLE_OUTPUTS.join(' 和 ')}。gather_output = true 让两边都得到 [${TP_COLUMN_EXAMPLE_OUTPUTS.join(', ')}]；false 时进程 0 只返回 [${TP_COLUMN_EXAMPLE_OUTPUTS[0]}]，进程 1 只返回 [${TP_COLUMN_EXAMPLE_OUTPUTS[1]}]`) : step === 6 ? t('Two TP replicas split four GPU ids into [0, 1] and [2, 3]. A separate configuration repeats 0 inside replica 0 and is rejected before worker startup', '两个 TP 副本把四个 GPU 编号分成 [0, 1] 和 [2, 3]。另一个配置在副本 0 里重复写 0，在 worker 启动前被拒绝') : t(cur.caption, cur.captionZh)}>
      {#if step === 0}
      <text x={phone ? 15 : 30} y={phone ? 18 : 22} class="tag strong">copy = {t(phone ? 'one more stage process' : 'one more process for the same stage', '同一个 stage 多一个进程')}</text>
      <svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 0 : 10} />
      <text x={phone ? 15 : 30} y={phone ? 39 : 43} class="tag">{t('Two configs assign GPU positions; → marks a move.', '两种配置指定 GPU 位置；→ 表示换卡。')}</text>
      <rect x={phone ? 15 : 400} y="51" width="11" height="11" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 32 : 418} y="61" class="tag">{t('unchanged', '不变')}</text>
      <rect x={phone ? 105 : 500} y="51" width="11" height="11" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 122 : 518} y="61" class="tag strong">{t('changed', '有变化')}</text>

      {#each panels as panel}
        {@const innerX = panel.x + 20}
        {@const innerW = panel.w - 40}
        {@const otherY = panel.y + 35}
        {@const rowY = panel.y + 170}
        {@const boxW = panel.replica2 ? (innerW - 10) / 2 : innerW}
        <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={innerX} y={panel.y + 22} class="rowlabel">{panel.replica2 ? t('THEN COPY · SAME 7 STAGES', '再复制 · 仍是 7 个 stage') : phase === 0 ? t('CHAPTER 1 · SHARED SPEECH', '第 1 章 · 语音共用进程') : t('SPLIT FIRST · 7 STAGES', '先拆开 · 7 个 stage')}</text>

        <g opacity={!panel.replica2 || phase >= 2 ? 1 : 0} style="transition: opacity 300ms">
          <rect x={innerX} y={otherY} width={innerW} height="120" rx="9" fill="white" stroke="var(--line)" />
          <text x={innerX + 10} y={otherY + 19} class="tag strong">{QWEN_SPEECH_UNCHANGED_STAGE_COUNT} {t('other stages · unchanged', '个其他 stage · 位置不变')}</text>
          {#each otherStages as stage, i}
            <text x={innerX + 10} y={otherY + 39 + i * 16} class="mono">{stage.stage}</text>
            <text x={innerX + innerW - 10} y={otherY + 39 + i * 16} text-anchor="end" class="tag">{device(stage.gpu)}</text>
          {/each}
        </g>

        {#if !panel.replica2 && phase === 0}
          <g data-spg="shared-speech">
            <rect x={innerX} y={rowY} width={innerW} height="119" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" />
            <text x={innerX + 10} y={rowY + 31} class="mono strong">talker_ar + code2wav</text>
            <text x={innerX + 10} y={rowY + 59} class="tag strong">{t('one shared process', '一个共用进程')}</text>
            <text x={innerX + 10} y={rowY + 86} class="tag">GPU 0</text>
          </g>
        {:else}
          {#each replicated as stage, i}
            {@const copiesHere = panel.replica2 ? copies(stage.stage) : [{ ...stage, replica: 0 }]}
            {#each copiesHere as copy, j}
              {@const x = innerX + j * (boxW + 10)}
              {@const y = rowY + i * 65}
              {@const added = panel.replica2 && j === 1}
              {@const moved = (!panel.replica2 && stage.stage === 'talker_ar') || (panel.replica2 && stage.stage === 'code2wav' && j === 0)}
              {@const changed = !panel.replica2 || added || moved}
              {@const visible = !panel.replica2 || (j === 0 ? phase >= 3 : stage.stage === 'talker_ar' ? phase >= 4 : phase >= 5)}
              <g data-spg="stage-copy" data-stage={stage.stage} data-copy={j + 1} data-panel={panel.replica2 ? 'replica2' : 'default'} opacity={visible ? 1 : 0} style="transition: opacity 300ms">
                <rect {x} {y} width={boxW} height="54" rx="9" fill={changed ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={changed ? 'var(--gen)' : 'var(--accent)'} stroke-width="1.5" />
                <text x={x + 10} y={y + 17} class="mono strong">{stage.stage}</text>
                <text x={x + 10} y={y + 34} class="tag strong">{panel.replica2 ? t(`copy ${j + 1}`, `第 ${j + 1} 份`) : t('own process', '独立进程')}{added ? t(' · added', ' · 新增') : moved && panel.replica2 ? t(' · moved', ' · 换卡') : ''}</text>
                <text x={x + 10} y={y + 49} class="tag">{moved ? 'GPU 0 → GPU 1' : device(copy.gpu)}</text>
              </g>
            {/each}
          {/each}
        {/if}

        <text data-spg="process-count" data-panel={panel.replica2 ? 'replica2' : 'default'} x={panel.x + panel.w / 2} y={panel.y + panel.h - 38} text-anchor="middle" class="legend strong" opacity={!panel.replica2 || phase >= 3 ? 1 : 0} style="transition: opacity 300ms">
          {#if panel.replica2}
            {phase >= 5 ? `${QWEN_SPEECH_UNCHANGED_STAGE_COUNT} + 2 + 2 = ${QWEN_SPEECH_REPLICA2_COPY_COUNT}` : phase >= 4 ? `${QWEN_SPEECH_UNCHANGED_STAGE_COUNT} + 2 + 1 = ${QWEN_SPEECH_DEFAULT_COPY_COUNT + 1}` : `${QWEN_SPEECH_UNCHANGED_STAGE_COUNT} + 1 + 1 = ${QWEN_SPEECH_DEFAULT_COPY_COUNT}`} {t('processes', '个进程')}
          {:else}
            {phase === 0 ? `${QWEN_SPEECH_UNCHANGED_STAGE_COUNT} + 1 = ${QWEN_SPEECH_DEFAULT_COPY_COUNT - 1}` : `${QWEN_SPEECH_UNCHANGED_STAGE_COUNT} + 1 + 1 = ${QWEN_SPEECH_DEFAULT_COPY_COUNT}`} {t('processes', '个进程')}
          {/if}
        </text>
        <text data-spg="gpu-count" data-panel={panel.replica2 ? 'replica2' : 'default'} x={panel.x + panel.w / 2} y={panel.y + panel.h - 15} text-anchor="middle" class="formula" opacity={!panel.replica2 || phase >= 3 ? 1 : 0} style="transition: opacity 300ms">
          {#if panel.replica2}
            {phase >= 4 ? QWEN_SPEECH_REPLICA2_GPU_COUNT : QWEN_SPEECH_DEFAULT_GPU_COUNT} {t('GPUs', '张 GPU')} · {t('ids', '编号')} {phase >= 4 ? QWEN_SPEECH_REPLICA2_GPU_IDS.join(', ') : QWEN_SPEECH_DEFAULT_GPU_IDS.join(', ')}
          {:else}
            {phase === 0 ? 1 : QWEN_SPEECH_DEFAULT_GPU_COUNT} {t(phase === 0 ? 'GPU' : 'GPUs', '张 GPU')} · {t(phase === 0 ? 'id' : 'ids', '编号')} {phase === 0 ? '0' : QWEN_SPEECH_DEFAULT_GPU_IDS.join(', ')}
          {/if}
        </text>
      {/each}
      <text x={W / 2} y={H - 25} text-anchor="middle" class="footnote">{t('Layout only · how many copies: Ch. 13 Steps 7–10', '只讲怎么摆 · 要几份：第 13 章第 7–10 步')}</text>
      <text x={W / 2} y={H - 9} text-anchor="middle" class="footnote">{t('Next: what gets copied when a shared process is replicated?', '下一步：共用进程复制时，哪些东西一起复制？')}</text>
      {:else if step === 1}
      <defs>
        <marker id="replica-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 Z" fill="var(--muted)" />
        </marker>
      </defs>
      <svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 8 : 10} />
      <text x={phone ? 15 : 30} y="22" class="tag strong">replica = {t(phone ? 'a whole-process copy' : 'a copy of the whole process, not one stage alone', '整个进程的副本')}</text>
      <text x={phone ? 15 : 30} y="44" class="tag">{t(phone ? 'logical = plan before copies · NEW TEST' : 'logical = the plan before copies · NEW CPU UNIT TEST', 'logical = 复制前的计划 · 新的 CPU 单测')}</text>
      <rect x={phone ? 15 : 30} y="56" width="11" height="11" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 32 : 48} y="66" class="tag strong">{t('process boundary', '进程边界')}</text>
      <rect x={phone ? 160 : 240} y="56" width="11" height="11" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 177 : 258} y="66" class="tag strong">{t(phone ? 'stage inside process' : 'member stage = one stage inside the process', '进程里的一个 stage')}</text>

      {#each replicaPanels as panel}
        {@const innerX = panel.x + 12}
        {@const innerW = panel.w - 24}
        {@const stageX = innerX + 12}
        {@const stageW = innerW - 24}
        {@const stageH = phone ? 44 : 52}
        {@const firstY = panel.y + 58}
        {@const secondY = firstY + stageH + (phone ? 18 : 28)}
        {@const visible = panel.replica === null || phase >= panel.replica + 2}
        <g data-spg="whole-process" data-process={panel.replica === null ? PROCESS_REPLICA_EXAMPLE.process : `${PROCESS_REPLICA_EXAMPLE.process}@r${panel.replica}`} data-replica={panel.replica === null ? 'logical' : panel.replica} opacity={visible ? 1 : 0} style="transition: opacity 300ms">
          <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="12" fill="var(--gen-soft)" fill-opacity="0.18" stroke="var(--gen)" stroke-width="1.6" />
          <text x={innerX} y={panel.y + 22} class="rowlabel">{panel.replica === null ? `LOGICAL · ${PROCESS_REPLICA_EXAMPLE.process}` : `COPY r${panel.replica} · ${PROCESS_REPLICA_EXAMPLE.process}@r${panel.replica}`}</text>
          <text x={innerX} y={panel.y + 42} class="tag">{panel.replica === null ? (phase === 0 ? 'CPU · before expansion' : `CPU · num_replicas = ${PROCESS_REPLICA_EXAMPLE.replicaCount}`) : t(`CPU · copy number ${panel.replica}`, `CPU · 副本编号 ${panel.replica}`)}</text>
          {#each PROCESS_REPLICA_EXAMPLE.memberStages as stage, i}
            {@const y = i === 0 ? firstY : secondY}
            <g data-spg="replica-stage" data-stage={stage} data-replica={panel.replica === null ? 'logical' : panel.replica}>
              <rect x={stageX} {y} width={stageW} height={stageH} rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.3" />
              <text x={stageX + 9} y={y + 19} class="mono strong">{stage}{panel.replica === null ? '' : `@r${panel.replica}`}</text>
              <text x={stageX + 9} y={y + (phone ? 35 : 39)} class="tag">{stage === 'postprocess' ? t('final handling', '最后整理结果') : t('one stage inside the process', '进程里的一个 stage')}</text>
            </g>
          {/each}
          <line data-spg="logical-route" x1={stageX + stageW / 2} y1={firstY + stageH + 3} x2={stageX + stageW / 2} y2={secondY - 4} stroke="var(--muted)" stroke-width="1.4" marker-end="url(#replica-arrow)" />
          <text x={innerX} y={panel.y + panel.h - 45} class="tag">process: {PROCESS_REPLICA_EXAMPLE.process}{panel.replica === null ? '' : `@r${panel.replica}`}</text>
          <text x={innerX} y={panel.y + panel.h - 20} class="tag strong">{PROCESS_REPLICA_EXAMPLE.memberStages.length} {panel.replica === null ? t('member stages', '个成员 stage') : t('stage copies', '个 stage 副本')}</text>
        </g>
      {/each}

      <text data-spg="replica-count" x={W / 2} y={phone ? 805 : 370} text-anchor="middle" class="legend strong">{phase < 2 ? t(`${PROCESS_REPLICA_EXAMPLE.memberStages.length} member stages · 1 logical process`, `${PROCESS_REPLICA_EXAMPLE.memberStages.length} 个成员 stage · 1 个逻辑进程`) : phase === 2 ? t(`1 / ${PROCESS_REPLICA_EXAMPLE.replicaCount} replicas · ${PROCESS_REPLICA_EXAMPLE.memberStages.length} stage copies`, `1 / ${PROCESS_REPLICA_EXAMPLE.replicaCount} 份 · ${PROCESS_REPLICA_EXAMPLE.memberStages.length} 个 stage 副本`) : t(`${PROCESS_REPLICA_EXAMPLE.memberStages.length} stages × ${PROCESS_REPLICA_EXAMPLE.replicaCount} replicas = ${PROCESS_REPLICA_STAGE_INSTANCE_COUNT} stage copies`, `${PROCESS_REPLICA_EXAMPLE.memberStages.length} 个 stage × ${PROCESS_REPLICA_EXAMPLE.replicaCount} 份 = ${PROCESS_REPLICA_STAGE_INSTANCE_COUNT} 个 stage 副本`)}</text>
      <text data-spg="route-kept" x={W / 2} y={phone ? 828 : 395} text-anchor="middle" class="tag strong" opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">{t(`logical route kept: ${logicalRoute}`, `逻辑路线不变：${logicalRoute}`)}</text>
      <text data-spg="replica-now" x={W / 2} y={phone ? 851 : 420} text-anchor="middle" class="tag strong">now: {[
        t('one logical process holds two stages in order', '1 个逻辑进程 · 两个 stage 按顺序相连'),
        t('num_replicas = 2 requests two whole-process copies', 'num_replicas = 2 · 复制整个进程'),
        t('tail@r0 keeps decode and postprocess together', 'tail@r0 · 两个 stage 在一起'),
        t('tail@r1 pairs decode@r1 with postprocess@r1', 'tail@r1 的两个成员都用 r1'),
        t('two replicas · four stage copies · route unchanged', '2 份 · 4 个 stage 副本 · 路线不变'),
      ][phase]}</text>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Small code check · test decode ≠ Step 1 decode' : 'Separate CPU unit test = small code check · test decode ≠ Step 1 decode · no request choice', phone ? '小代码检查 · 此 decode ≠ 第 1 步 decode' : '独立 CPU 单测 = 检查一小段代码 · 此 decode ≠ 第 1 步 decode · 不画请求选择')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Next: which GPU can a shared process use?', '下一步：共用进程能用哪张 GPU？')}</text>
      {:else if step === 2}
      <defs>
        <marker id="group-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 Z" fill="var(--muted)" />
        </marker>
      </defs>
      <svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 0 : 10} />
      <rect x={phone ? 15 : 30} y="12" width="11" height="11" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 32 : 48} y="22" class="tag strong">{t('process boundary', '进程边界')}</text>
      <rect x={phone ? 150 : 255} y="12" width="11" height="11" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 167 : 273} y="22" class="tag strong">{t('stage + scheduler', 'stage + scheduler')}</text>
      <text x={phone ? 15 : 30} y="44" class="tag">{phone ? t('default → colocated · GPUs shown', '默认 → 同卡 · 画出 GPU') : t('Two of the seven stages; default and colocated GPU placements.', '7 个中的 2 个 stage · 默认和同卡配置的 GPU 位置')}</text>
      <text x={phone ? 15 : 30} y="64" class="tag">scheduler = {t('arranges one stage’s computation work', '安排本 stage 的计算工作')}</text>

      {#each groupPanels as panel}
        {@const innerX = panel.x + 18}
        {@const innerW = panel.w - 36}
        {@const cardX = innerX + 15}
        {@const cardW = innerW - 30}
        {@const arrowX = cardX + cardW - 20}
        <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text data-spg="group-panel-title" data-panel={panel.shared ? 'shared' : 'separate'} x={innerX} y={panel.y + 23} class="rowlabel">{panel.shared ? (phase === 2 ? t('CONSTRUCTED ATTEMPT · REJECTED', '构造反例 · 被拒绝') : phase >= 3 ? t('COLOCATED · ONE SHARED PROCESS', '同卡 · 共用一个进程') : t('COLOCATED · NOT FORMED', '同卡 · 尚未形成')) : t('DEFAULT · SEPARATE PROCESSES', '默认 · 分开进程')}</text>
        <text x={innerX} y={panel.y + 43} class="tag">{t('same talker_ar → code2wav route', '相同的 talker_ar → code2wav 路线')}</text>

        {#if panel.shared}
          <g data-spg="shared-boundary" data-valid={phase >= 3} opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">
            <rect x={innerX} y={panel.y + 58} width={innerW} height="190" rx="9" fill="var(--gen-soft)" fill-opacity="0.35" stroke="var(--gen)" stroke-width="1.7" />
            <text x={innerX + 10} y={panel.y + 74} class="tag strong">{phase >= 3 ? `process: talker_ar · ${COLOCATED_SPEECH_GROUP.device}` : `try: process talker_ar · ${device(replicated[0].gpu)} + ${device(replicated[1].gpu)}`}</text>
          </g>
        {:else}
          {#each replicated as stage, i}
            <g data-spg="separate-boundary" data-stage={stage.stage} data-gpu={device(stage.gpu)}>
              <rect x={innerX} y={panel.y + 58 + i * 108} width={innerW} height="82" rx="9" fill="var(--gen-soft)" fill-opacity="0.35" stroke="var(--gen)" stroke-width="1.7" />
              <text x={innerX + 10} y={panel.y + 74 + i * 108} class="tag strong">process: {stage.stage} · {device(stage.gpu)}</text>
            </g>
          {/each}
        {/if}

        {#each replicated as stage, i}
          {@const y = panel.y + 80 + i * 108}
          {@const stageGpu = panel.shared && phase >= 3 ? COLOCATED_SPEECH_GROUP.device : device(stage.gpu)}
          <g data-spg="group-stage" data-stage={stage.stage} data-panel={panel.shared ? 'shared' : 'separate'} data-gpu={stageGpu} opacity={!panel.shared || phase >= 2 ? 1 : 0} style="transition: opacity 300ms">
            <rect x={cardX} {y} width={cardW} height="45" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.4" />
            <text x={cardX + 12} y={y + 19} class="mono strong">{stage.stage}</text>
            <text x={cardX + 12} y={y + 36} class="tag">{t('stage + its scheduler', 'stage + 自己的 scheduler')} · {panel.shared && phase >= 3 && stage.stage === 'talker_ar' ? `${device(stage.gpu)} → ${stageGpu}` : stageGpu}</text>
          </g>
        {/each}

        <g data-spg="handoff" data-panel={panel.shared ? 'shared' : 'separate'} opacity={panel.shared ? phase >= 4 ? 1 : 0 : phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
          <line x1={arrowX} y1={panel.y + 128} x2={arrowX} y2={panel.y + 181} stroke="var(--muted)" stroke-width="1.5" marker-end="url(#group-arrow)" />
          <text x={arrowX - 13} y={panel.y + 157} text-anchor="end" class="tag">{panel.shared ? t('local path available', '可用进程内路径') : t('between processes', '跨进程交接')}</text>
        </g>

        <text data-spg="stage-count" data-panel={panel.shared ? 'shared' : 'separate'} x={panel.x + panel.w / 2} y={panel.y + 270} text-anchor="middle" class="legend strong" opacity={!panel.shared || phase >= 3 ? 1 : 0} style="transition: opacity 300ms">
          {COLOCATED_SPEECH_STAGE_COUNT} {t('stages', '个 stage')} · {COLOCATED_SPEECH_SCHEDULER_COUNT} {t('schedulers', '个 scheduler')}
        </text>
        {#if panel.shared && phase === 2}
          <text data-spg="group-rejection" x={panel.x + panel.w / 2} y={panel.y + 270} text-anchor="middle" class="legend strong">
            {t('REJECTED · sharing here requires one GPU', '拒绝 · 这里共用进程必须同用一张 GPU')}
          </text>
        {/if}
        <text data-spg="group-process-count" data-panel={panel.shared ? 'shared' : 'separate'} x={panel.x + panel.w / 2} y={panel.y + 291} text-anchor="middle" class="formula" opacity={panel.shared ? phase >= 4 ? 1 : 0 : phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
          {panel.shared ? COLOCATED_SPEECH_SHARED_PROCESS_COUNT : COLOCATED_SPEECH_SEPARATE_PROCESS_COUNT} {panel.shared ? t('process', '个进程') : t('processes', '个进程')}{panel.shared ? t(' · shared', ' · 共用') : ''}
        </text>
      {/each}
      <text data-spg="group-now" x={W / 2} y={phone ? 738 : 420} text-anchor="middle" class="tag strong">now: {[
        t('two stages keep their own schedulers', '两个 stage 各留一个 scheduler'),
        t('two processes · GPU 1 and GPU 0 · cross-process hand-off', '两个进程 · GPU 1 和 GPU 0 · 跨进程交接'),
        t('rejected · these two stages cannot share across GPUs', '拒绝 · 这两个 stage 不能跨卡共用进程'),
        t('config moves talker_ar to GPU 0 · shared process valid', '同卡配置把 talker_ar 挪到 GPU 0 · 共用进程通过校验'),
        t('one process on GPU 0 · the hand-off can stay inside', '一个 GPU 0 进程 · 交接可留在内部'),
      ][phase]}</text>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Layout only · measure sharing: Ch. 8 Steps 6–8', '只讲怎么摆 · 共用进程怎么测：第 8 章第 6–8 步')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Next: how can one stage use more than one GPU?', '下一步：一个 stage 怎样用多张 GPU？')}</text>
      {:else if step === 3}
      <defs>
        <marker id="row-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 Z" fill="var(--muted)" />
        </marker>
      </defs>
      <svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 200 : 640} y="10" />
      <text x={phone ? 15 : 30} y="22" class="tag strong">TP rank = {t('one process sharing one stage’s work', '分担同一 stage 的一个进程')}</text>
      <text x={phone ? 15 : 30} y="44" class="tag">weight = {t('learned number', '模型学好的数字')} · {phone ? t(`${TP_ROW_EXAMPLE_WEIGHTS.length} weights → ${TP_ROW_EXAMPLE_WEIGHTS_PER_PROCESS} + ${TP_ROW_EXAMPLE_WEIGHTS_PER_PROCESS}`, `${TP_ROW_EXAMPLE_WEIGHTS.length} 个权重 → ${TP_ROW_EXAMPLE_WEIGHTS_PER_PROCESS} + ${TP_ROW_EXAMPLE_WEIGHTS_PER_PROCESS}`) : t(`split ${TP_ROW_EXAMPLE_WEIGHTS.length} weights as ${TP_ROW_EXAMPLE_WEIGHTS_PER_PROCESS} + ${TP_ROW_EXAMPLE_WEIGHTS_PER_PROCESS} on ${TP_EXAMPLE_GPU_COUNT} GPUs`, `${TP_ROW_EXAMPLE_WEIGHTS.length} 个权重分到 ${TP_EXAMPLE_GPU_COUNT} 张 GPU，各 ${TP_ROW_EXAMPLE_WEIGHTS_PER_PROCESS} 个`)}</text>
      <text x={phone ? 15 : 30} y="66" class="tag">SUM all-reduce = {t(phone ? 'add answer parts; both get the total' : 'add the answer parts; every rank gets the total', '把部分答案相加；每个 rank 都得到总和')}</text>
      <rect x={phone ? 15 : 30} y="78" width="11" height="11" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 32 : 48} y="88" class="tag strong">{t('input + weights', '输入 + 权重')}</text>
      <g data-row="result-legend" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 155 : 240} y="78" width="11" height="11" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={phone ? 172 : 258} y="88" class="tag strong">{t('computed result', '算出的结果')}</text>
      </g>

      {@const leftPanel = { x: phone ? 15 : 20, y: 105, w: phone ? 270 : 280, h: phone ? 245 : 300 }}
      {@const rightPanel = { x: phone ? 15 : 320, y: phone ? 370 : 105, w: phone ? 270 : 380, h: phone ? 410 : 300 }}
      {@const leftInner = leftPanel.x + 18}
      {@const rightInner = rightPanel.x + 18}
      <rect x={leftPanel.x} y={leftPanel.y} width={leftPanel.w} height={leftPanel.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
      <text x={leftInner} y={leftPanel.y + 23} class="rowlabel">{t(`SAME STAGE · ${TP_ROW_EXAMPLE_WEIGHTS.length} WEIGHTS · 1 PROCESS`, `同一 STAGE · ${TP_ROW_EXAMPLE_WEIGHTS.length} 个权重 · 1 个进程`)}</text>
      <rect x={leftInner} y={leftPanel.y + 40} width={leftPanel.w - 36} height="72" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={leftInner + 10} y={leftPanel.y + 63} class="mono">x = [{TP_ROW_EXAMPLE_INPUT.join(', ')}]</text>
      <text x={leftInner + 10} y={leftPanel.y + 88} class="mono">w = [{TP_ROW_EXAMPLE_WEIGHTS.join(', ')}]</text>
      <text x={leftInner + 10} y={leftPanel.y + 108} class="tag">y = x · w</text>
      <g data-row="full-result" data-state={phase >= 1 ? 'complete' : 'waiting'} data-total={TP_ROW_EXAMPLE_TOTAL} opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={leftInner} y={leftPanel.y + 125} width={leftPanel.w - 36} height={phone ? 80 : 85} rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={leftInner + 10} y={leftPanel.y + 147} class="tag">{TP_ROW_EXAMPLE_INPUT.map((value, index) => `${value}×${TP_ROW_EXAMPLE_WEIGHTS[index]}`).join(' + ')}</text>
        <text x={leftInner + 10} y={leftPanel.y + 172} class="tag">= {TP_ROW_EXAMPLE_PRODUCTS.join(' + ')}</text>
        <text x={leftInner + 10} y={leftPanel.y + 197} class="legend strong">y = {TP_ROW_EXAMPLE_TOTAL}</text>
      </g>
      <text x={leftPanel.x + leftPanel.w / 2} y={leftPanel.y + leftPanel.h - 17} text-anchor="middle" class="tag strong">{TP_ROW_EXAMPLE_WEIGHTS.length} {t('weights · 1 process · GPU 0', '个权重 · 1 个进程 · GPU 0')}</text>

      <rect x={rightPanel.x} y={rightPanel.y} width={rightPanel.w} height={rightPanel.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
      <text x={rightInner} y={rightPanel.y + 23} class="rowlabel">{t(`ONE STAGE · ${TP_ROW_EXAMPLE_WEIGHTS.length} WEIGHTS → ${TP_EXAMPLE_SIZE} TP RANKS`, `同一 STAGE · ${TP_ROW_EXAMPLE_WEIGHTS.length} 个权重 → ${TP_EXAMPLE_SIZE} 个 TP RANK`)}</text>
      {@const cardW = (rightPanel.w - 46) / 2}
      {#each TP_ROW_EXAMPLE_PARTITIONS as part}
        {@const cardX = rightInner + part.rank * (cardW + 10)}
        {@const cardY = rightPanel.y + (phone ? 45 : 35)}
        <g data-row="process" data-rank={part.rank} data-state={phase >= part.rank + 3 ? 'local-result' : phase >= 2 ? 'formed' : 'waiting'} data-partial={part.partial} data-products={part.products.join(',')} opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">
          <rect x={cardX} y={cardY} width={cardW} height={phone ? 170 : 150} rx="9" fill="white" stroke="var(--line)" />
          <text x={cardX + 7} y={cardY + 18} class="tag strong">rank {part.rank} · GPU {part.rank}</text>
          <rect x={cardX + 7} y={cardY + 32} width={cardW - 14} height="52" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={cardX + 13} y={cardY + 51} class="tag">x{part.rank} = [{part.inputs.join(', ')}]</text>
          <text x={cardX + 13} y={cardY + 72} class="tag">w{part.rank} = [{part.weights.join(', ')}]</text>
          <g data-row="local-result" data-rank={part.rank} opacity={phase >= part.rank + 3 ? 1 : 0} style="transition: opacity 300ms">
            <rect x={cardX + 7} y={cardY + 94} width={cardW - 14} height={phone ? 61 : 46} rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x={cardX + 13} y={cardY + 112} class="tag">{part.inputs.map((value, index) => `${value}×${part.weights[index]}`).join(' + ')}</text>
            <text x={cardX + 13} y={cardY + (phone ? 145 : 132)} class="tag strong">p{part.rank} = {part.products.join(' + ')} = {part.partial}</text>
          </g>
        </g>
      {/each}
      <g data-row="all-reduce" data-state={phase >= 5 ? 'both-complete' : 'waiting'} data-total={TP_ROW_EXAMPLE_TOTAL} opacity={phase >= 5 ? 1 : 0} style="transition: opacity 300ms">
        {#each TP_ROW_EXAMPLE_PARTITIONS as part}
          {@const cardX = rightInner + part.rank * (cardW + 10)}
          <line data-row="reduce-arrow" x1={cardX + cardW / 2} y1={rightPanel.y + (phone ? 215 : 185)} x2={rightPanel.x + rightPanel.w / 2} y2={rightPanel.y + (phone ? 232 : 197)} stroke="var(--muted)" stroke-width="1.4" marker-end="url(#row-arrow)" />
        {/each}
        <rect x={rightInner} y={rightPanel.y + (phone ? 235 : 197)} width={rightPanel.w - 36} height={phone ? 110 : 74} rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={rightPanel.x + rightPanel.w / 2} y={rightPanel.y + (phone ? 253 : 214)} text-anchor="middle" class="tag strong">SUM all-reduce</text>
        <text x={rightPanel.x + rightPanel.w / 2} y={rightPanel.y + (phone ? 280 : 236)} text-anchor="middle" class="legend strong">{TP_ROW_EXAMPLE_PARTITIONS[0].partial} + {TP_ROW_EXAMPLE_PARTITIONS[1].partial} = {TP_ROW_EXAMPLE_TOTAL}</text>
        {#if phone}
          <text x={rightPanel.x + rightPanel.w / 2} y={rightPanel.y + 310} text-anchor="middle" class="tag strong">rank 0: y = {TP_ROW_EXAMPLE_TOTAL}</text>
          <text x={rightPanel.x + rightPanel.w / 2} y={rightPanel.y + 335} text-anchor="middle" class="tag strong">rank 1: y = {TP_ROW_EXAMPLE_TOTAL}</text>
        {:else}
          <text x={rightPanel.x + rightPanel.w / 2} y={rightPanel.y + 260} text-anchor="middle" class="tag strong">rank 0: y = {TP_ROW_EXAMPLE_TOTAL} · rank 1: y = {TP_ROW_EXAMPLE_TOTAL}</text>
        {/if}
      </g>
      <text x={rightPanel.x + rightPanel.w / 2} y={rightPanel.y + rightPanel.h - (phone ? 30 : 10)} text-anchor="middle" class="tag strong">{TP_ROW_EXAMPLE_WEIGHTS_PER_PROCESS} + {TP_ROW_EXAMPLE_WEIGHTS_PER_PROCESS} = {TP_ROW_EXAMPLE_WEIGHTS.length} {t('weights', '个权重')} · {TP_EXAMPLE_STAGE_COUNT} {t('stage', '个 stage')} · {TP_EXAMPLE_PROCESS_COUNT} {t('ranks', '个 rank')} · {TP_EXAMPLE_GPU_COUNT} {t('GPUs', '张 GPU')}</text>
      <text data-row="now" x={W / 2} y={phone ? 800 : 430} text-anchor="middle" class="tag strong">now: {[
        t(`one stage has ${TP_ROW_EXAMPLE_WEIGHTS.length} weights on one GPU`, `一个 stage 的 ${TP_ROW_EXAMPLE_WEIGHTS.length} 个权重在一张 GPU 上`),
        t(`one process computes y = ${TP_ROW_EXAMPLE_TOTAL}`, `一个进程算出 y = ${TP_ROW_EXAMPLE_TOTAL}`),
        t(phone ? `2 TP ranks form · each GPU gets 2 weights` : `two TP ranks form; each gets two weights on its own GPU`, `两个 TP rank 形成，各在自己的 GPU 上分到两个权重`),
        t(`rank 0 computes ${TP_ROW_EXAMPLE_PARTITIONS[0].partial}`, `rank 0 算出 ${TP_ROW_EXAMPLE_PARTITIONS[0].partial}`),
        t(`rank 1 computes ${TP_ROW_EXAMPLE_PARTITIONS[1].partial}`, `rank 1 算出 ${TP_ROW_EXAMPLE_PARTITIONS[1].partial}`),
        t(`SUM all-reduce gives both ranks ${TP_ROW_EXAMPLE_TOTAL}`, `SUM all-reduce 让两个 rank 都得到 ${TP_ROW_EXAMPLE_TOTAL}`),
      ][phase]}</text>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'One replica · constructed · split input' : 'One replica · constructed example · input starts split', '一个副本 · 构造例 · 输入已分好')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Next: what if each process computes a different answer?', '下一步：每个进程各算一个答案会怎样？')}</text>
      {:else if step === 4}
      <svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 200 : 640} y="10" />
      <text x={phone ? 15 : 30} y="22" class="tag strong">{t('one layer = multiply matching positions, then add', '同一层 = 对应位置相乘，再相加')}</text>
      <text x={phone ? 15 : 30} y="44" class="tag">{t('same input · different weights → different answers', '同一输入 · 不同权重 → 不同答案')}</text>
      <text x={phone ? 15 : 30} y="66" class="tag">all-gather = {phone ? t('collect answers; everyone gets the full list', '收齐答案；每个进程都得到完整答案') : t('collect each process’s answer; every process gets the full list', '收齐每个进程算出的答案；每个进程都得到完整答案')}</text>
      <rect x={phone ? 15 : 30} y="78" width="11" height="11" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 32 : 48} y="88" class="tag strong">{t('input + weights', '输入 + 权重')}</text>
      <g data-column="result-legend" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 155 : 240} y="78" width="11" height="11" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={phone ? 172 : 258} y="88" class="tag strong">{t('computed answer', '算出的答案')}</text>
      </g>

      {@const leftPanel = { x: phone ? 15 : 20, y: 105, w: phone ? 270 : 280, h: phone ? 245 : 300 }}
      {@const rightPanel = { x: phone ? 15 : 320, y: phone ? 370 : 105, w: phone ? 270 : 380, h: phone ? 410 : 300 }}
      {@const leftInner = leftPanel.x + 18}
      {@const rightInner = rightPanel.x + 18}
      <rect x={leftPanel.x} y={leftPanel.y} width={leftPanel.w} height={leftPanel.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
      <text x={leftInner} y={leftPanel.y + 23} class="rowlabel">{t('ONE PROCESS · SAME LAYER', '一个进程 · 同一层')}</text>
      <rect x={leftInner} y={leftPanel.y + 40} width={leftPanel.w - 36} height="98" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={leftInner + 10} y={leftPanel.y + 62} class="mono">x = [{TP_COLUMN_EXAMPLE_INPUT.join(', ')}]</text>
      {#each TP_COLUMN_EXAMPLE_WEIGHTS as weights, k}
        <text x={leftInner + 10} y={leftPanel.y + 85 + k * 23} class="mono">w{k} = [{weights.join(', ')}]</text>
      {/each}
      <g data-column="full-result" data-state={phase >= 1 ? 'complete' : 'waiting'} data-outputs={TP_COLUMN_EXAMPLE_OUTPUTS.join(',')} opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={leftInner} y={leftPanel.y + 150} width={leftPanel.w - 36} height="72" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
        {#each TP_COLUMN_EXAMPLE_PARTITIONS as part, k}
          <text x={leftInner + 10} y={leftPanel.y + 173 + k * 24} class="tag">y{k} = {TP_COLUMN_EXAMPLE_INPUT.map((value, index) => `${value}×${part.weights[index]}`).join(' + ')} = {part.output}</text>
        {/each}
        <text x={leftInner + 10} y={leftPanel.y + 214} class="legend strong">y = [{TP_COLUMN_EXAMPLE_OUTPUTS.join(', ')}]</text>
      </g>
      <text x={leftPanel.x + leftPanel.w / 2} y={leftPanel.y + leftPanel.h - 12} text-anchor="middle" class="tag strong">2 {t('answers · 1 process', '个答案 · 1 个进程')}</text>

      <rect x={rightPanel.x} y={rightPanel.y} width={rightPanel.w} height={rightPanel.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
      <text x={rightInner} y={rightPanel.y + 23} class="rowlabel">{t('ONE REPLICA = 2 PROCESSES, 1 REQUEST', '一个副本 = 2 个进程，同一请求')}</text>
      {@const cardW = (rightPanel.w - 46) / 2}
      {#each TP_COLUMN_EXAMPLE_PARTITIONS as part}
        {@const cardX = rightInner + part.rank * (cardW + 10)}
        {@const cardY = rightPanel.y + (phone ? 45 : 35)}
        <g data-column="process" data-rank={part.rank} data-state={phase >= part.rank + 2 ? 'local-result' : 'waiting'} data-output={part.output} opacity={phase >= part.rank + 2 ? 1 : 0} style="transition: opacity 300ms">
          <rect x={cardX} y={cardY} width={cardW} height={phone ? 170 : 150} rx="9" fill="white" stroke="var(--line)" />
          <text x={cardX + 7} y={cardY + 18} class="tag strong">process {part.rank} · GPU {part.rank}</text>
          <rect x={cardX + 7} y={cardY + 32} width={cardW - 14} height="76" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={cardX + 13} y={cardY + 51} class="tag">x = [{TP_COLUMN_EXAMPLE_INPUT.join(', ')}]</text>
          <text x={cardX + 13} y={cardY + 74} class="tag">w{part.rank} = [{part.weights.join(', ')}]</text>
          <text x={cardX + 13} y={cardY + 97} class="tag">{TP_COLUMN_EXAMPLE_INPUT.map((value, index) => `${value}×${part.weights[index]}`).join(' + ')}</text>
          <rect x={cardX + 7} y={cardY + 118} width={cardW - 14} height={phone ? 42 : 26} rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={cardX + 13} y={cardY + (phone ? 145 : 136)} class="tag strong">y{part.rank} = {part.products.join(' + ')} = {part.output}</text>
        </g>
      {/each}
      <g data-column="all-gather" data-state={['waiting', 'waiting', 'holders-p0', 'holders-p1', 'receive-17', 'both-complete'][phase]} data-outputs={TP_COLUMN_EXAMPLE_OUTPUTS.join(',')} data-holder0={columnHolder(0, phase)} data-holder1={columnHolder(1, phase)} opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={rightInner} y={rightPanel.y + (phone ? 235 : 189)} width={rightPanel.w - 36} height={phone ? 110 : 88} rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={rightPanel.x + rightPanel.w / 2} y={rightPanel.y + (phone ? 253 : 206)} text-anchor="middle" class="tag strong">{phase < 4 ? t('holders before all-gather', 'all-gather 前的持有情况') : phase === 4 ? t('17 · sender process 0 → receiver process 1', '答案 17 · 发送进程 0 → 接收进程 1') : t('23 · sender process 1 → receiver process 0', '答案 23 · 发送进程 1 → 接收进程 0')}</text>
        <text data-column="holder0" x={rightPanel.x + rightPanel.w / 2} y={rightPanel.y + (phone ? 280 : 228)} text-anchor="middle" class="tag strong">process 0 {t('holds', '持有')} {columnHolder(0, phase)}</text>
        <text data-column="holder1" x={rightPanel.x + rightPanel.w / 2} y={rightPanel.y + (phone ? 310 : 252)} text-anchor="middle" class="tag strong">process 1 {t('holds', '持有')} {columnHolder(1, phase)}</text>
        {#if phase >= 5}
          <text x={rightPanel.x + rightPanel.w / 2} y={rightPanel.y + (phone ? 335 : 269)} text-anchor="middle" class="tag strong">{t('process 0’s answer comes first', '进程 0 的答案在前')}: y = [{TP_COLUMN_EXAMPLE_OUTPUTS.join(', ')}]</text>
        {/if}
      </g>
      <text x={rightPanel.x + rightPanel.w / 2} y={rightPanel.y + rightPanel.h - (phone ? 30 : 5)} text-anchor="middle" class="tag strong">1 + 1 = 2 {t('answers', '个答案')}</text>
      <text data-column="now" x={W / 2} y={phone ? 800 : 430} text-anchor="middle" class="tag strong">now: {[
        t('same input; two sets of weights', '同一输入 · 两组权重'),
        t(`one process computes both answers: ${TP_COLUMN_EXAMPLE_OUTPUTS.join(' and ')}`, `一个进程算出两个答案：${TP_COLUMN_EXAMPLE_OUTPUTS.join(' 和 ')}`),
        t(`process 0 keeps all of x and computes ${TP_COLUMN_EXAMPLE_OUTPUTS[0]}`, `进程 0 用完整的 x 算出 ${TP_COLUMN_EXAMPLE_OUTPUTS[0]}`),
        t(`process 1 keeps the same x and computes ${TP_COLUMN_EXAMPLE_OUTPUTS[1]}`, `进程 1 用同一个 x 算出 ${TP_COLUMN_EXAMPLE_OUTPUTS[1]}`),
        t(`process 0 sends ${TP_COLUMN_EXAMPLE_OUTPUTS[0]} to process 1`, `进程 0 把 ${TP_COLUMN_EXAMPLE_OUTPUTS[0]} 发给进程 1`),
        t(`process 1 sends ${TP_COLUMN_EXAMPLE_OUTPUTS[1]} to process 0; both hold [${TP_COLUMN_EXAMPLE_OUTPUTS.join(', ')}]`, `进程 1 把 ${TP_COLUMN_EXAMPLE_OUTPUTS[1]} 发给进程 0；两边都有 [${TP_COLUMN_EXAMPLE_OUTPUTS.join(', ')}]`),
      ][phase]}</text>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'constructed · gather_output = true' : 'constructed with gather_output = true · every process keeps the full input', phone ? '构造设置 gather_output = true' : '构造设置 gather_output = true · 每个进程都保留完整输入')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Next: what if each process returns only its own answer?', '下一步：每个进程只返回自己的答案会怎样？')}</text>
      {:else if step === 5}
      <svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 200 : 640} y="10" />
      <text x={phone ? 15 : 30} y="22" class="tag strong">{phone ? t('false = keep your own answer', 'false = 只留自己的答案') : t('gather_output = false = return only your own answer', 'gather_output = false = 只返回自己算的答案')}</text>
      <text x={phone ? 15 : 30} y="44" class="tag">{t('same input and weights · only this setting changes', '输入和权重相同 · 只有这个设置不同')}</text>
      <rect x={phone ? 15 : 30} y="56" width="11" height="11" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 32 : 48} y="66" class="tag strong">{t('input + weights', '输入 + 权重')}</text>
      <rect x={phone ? 155 : 240} y="56" width="11" height="11" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 172 : 258} y="66" class="tag strong">{t('computed answer', '算出的答案')}</text>

      {#each [true, false] as gather, panelIndex}
        {@const panel = { x: phone ? 15 : 20 + panelIndex * 355, y: phone ? 95 + panelIndex * 335 : 95, w: phone ? 270 : 325, h: phone ? 320 : 300 }}
        {@const inner = panel.x + 14}
        <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={inner} y={panel.y + 23} class="rowlabel">{gather ? t('TRUE · COLLECT BOTH ANSWERS', 'TRUE · 收齐两个答案') : t('FALSE · KEEP YOUR OWN ANSWER', 'FALSE · 各自保留答案')}</text>
        <text x={inner} y={panel.y + 44} class="tag">gather_output = {gather ? 'true' : 'false'}</text>
        {#each TP_COLUMN_EXAMPLE_PARTITIONS as part}
          {@const cardY = panel.y + 55 + part.rank * 80}
          <rect x={inner} y={cardY} width={panel.w - 28} height="72" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={inner + 9} y={cardY + 18} class="tag strong">process {part.rank} · x = [{TP_COLUMN_EXAMPLE_INPUT.join(', ')}]</text>
          <text x={inner + 9} y={cardY + 39} class="tag">w{part.rank} = [{part.weights.join(', ')}] · {TP_COLUMN_EXAMPLE_INPUT.map((value, index) => `${value}×${part.weights[index]}`).join(' + ')}</text>
          <g data-column-comparison="local" data-setting={gather ? 'true' : 'false'} data-rank={part.rank} data-state={phase >= part.rank + 1 ? 'computed' : 'waiting'} data-output={part.output} opacity={phase >= part.rank + 1 ? 1 : 0} style="transition: opacity 300ms">
            <rect x={inner + 7} y={cardY + 48} width={panel.w - 42} height="19" rx="5" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x={inner + 12} y={cardY + 62} class="tag strong">y{part.rank} = {part.products.join(' + ')} = {part.output}</text>
          </g>
        {/each}
        <g data-column-comparison="result" data-setting={gather ? 'true' : 'false'} data-holder0={columnComparisonHolder(0, phase, gather)} data-holder1={columnComparisonHolder(1, phase, gather)} data-state={gather ? (phase >= 4 ? 'both-complete' : phase >= 3 ? 'first-gathered' : 'local') : (phase >= 2 ? 'local-complete' : 'local')} opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
          <rect x={inner} y={panel.y + 218} width={panel.w - 28} height="76" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={panel.x + panel.w / 2} y={panel.y + 238} text-anchor="middle" class="tag strong">{gather ? (phase < 3 ? t('all-gather · holders', 'all-gather · 持有情况') : phase === 3 ? t(`all-gather · ${TP_COLUMN_EXAMPLE_OUTPUTS[0]} → process 1`, `all-gather · ${TP_COLUMN_EXAMPLE_OUTPUTS[0]} → 进程 1`) : t(`all-gather · ${TP_COLUMN_EXAMPLE_OUTPUTS[1]} → process 0`, `all-gather · ${TP_COLUMN_EXAMPLE_OUTPUTS[1]} → 进程 0`)) : t('no all-gather · return own answer', '没有 all-gather · 返回自己的答案')}</text>
          {#each TP_COLUMN_EXAMPLE_PARTITIONS as part}
            <text data-column-comparison="holder" data-rank={part.rank} x={panel.x + panel.w / 2} y={panel.y + 260 + part.rank * 22} text-anchor="middle" class="tag strong">process {part.rank} {phase < part.rank + 1 ? t('waiting', '等待') : `${gather ? t('holds', '持有') : t('returns', '返回')} ${columnComparisonHolder(part.rank, phase, gather)}`}</text>
          {/each}
        </g>
      {/each}
      <text data-column-comparison="now" x={W / 2} y={phone ? 790 : 430} text-anchor="middle" class="tag strong">now: {phone ? [
        t('same inputs · different setting', '输入相同 · 设置不同'),
        t(`process 0 → ${TP_COLUMN_EXAMPLE_OUTPUTS[0]} on both sides`, `两边进程 0 都算出 ${TP_COLUMN_EXAMPLE_OUTPUTS[0]}`),
        t(`process 1 → ${TP_COLUMN_EXAMPLE_OUTPUTS[1]} on both sides`, `两边进程 1 都算出 ${TP_COLUMN_EXAMPLE_OUTPUTS[1]}`),
        t('true: gather · false: keep your own', 'true：收齐 · false：各自保留'),
        t('true: full lists · false: own answers', 'true：完整清单 · false：各自答案'),
      ][phase] : [
        t('same inputs and weights; only gather_output differs', '输入和权重相同；只有 gather_output 不同'),
        t(`both settings: process 0 computes ${TP_COLUMN_EXAMPLE_OUTPUTS[0]}`, `两种设置下，进程 0 都算出 ${TP_COLUMN_EXAMPLE_OUTPUTS[0]}`),
        t(`both settings: process 1 computes ${TP_COLUMN_EXAMPLE_OUTPUTS[1]}`, `两种设置下，进程 1 都算出 ${TP_COLUMN_EXAMPLE_OUTPUTS[1]}`),
        t(`true gathers ${TP_COLUMN_EXAMPLE_OUTPUTS[0]} into process 1; false keeps each process's own answer`, `true 把 ${TP_COLUMN_EXAMPLE_OUTPUTS[0]} 收进进程 1；false 保留各自答案`),
        t(`true gives both [${TP_COLUMN_EXAMPLE_OUTPUTS.join(', ')}]; false returns [${TP_COLUMN_EXAMPLE_OUTPUTS[0]}] and [${TP_COLUMN_EXAMPLE_OUTPUTS[1]}]`, `true 让两边都有 [${TP_COLUMN_EXAMPLE_OUTPUTS.join(', ')}]；false 分别返回 [${TP_COLUMN_EXAMPLE_OUTPUTS[0]}] 和 [${TP_COLUMN_EXAMPLE_OUTPUTS[1]}]`),
      ][phase]}</text>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'constructed · Step 5 inputs' : 'constructed · same input and weights as Step 5', phone ? '构造 · 同第 5 步输入' : '构造 · 输入和权重与第 5 步相同')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Next: how do four GPU ids split into two pairs?', '下一步：四个 GPU 编号怎样分成两组？')}</text>
      {:else if step === 6}
      <svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 200 : 640} y={10} />
      <text x={phone ? 15 : 30} y={phone ? 14 : 22} class="tag strong">TP = {phone ? t('one stage’s worker team', '同组做一个 stage') : t('processes computing one stage together', '多个进程一起做一个 stage 的活儿')}</text>
      <text x={phone ? 15 : 30} y={phone ? 31 : 44} class="tag">replica_devices = {t('GPU ids in copy order', '按副本顺序排列的 GPU 编号')}</text>
      {#if phone}
        <text x="15" y="47" class="tag">num_replicas = {TP_REPLICA_EXAMPLE_REPLICA_COUNT} · tp_size = {TP_EXAMPLE_SIZE} · {TP_REPLICA_EXAMPLE_REPLICA_COUNT} × {TP_EXAMPLE_SIZE} = {TP_REPLICA_EXAMPLE_DEVICE_COUNT} GPU ids</text>
      {/if}
      <g data-tpr="configured-legend" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 15 : 30} y="56" width="11" height="11" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 32 : 48} y="66" class="tag strong">{t('configured GPU group', '配置里的 GPU 组')}</text>
      </g>
      <g data-tpr="accepted-legend" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 160 : 250} y="56" width="11" height="11" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={phone ? 177 : 268} y="66" class="tag strong">{t('expanded processes', '展开的进程')}</text>
      </g>
      <g data-tpr="rejected-legend" opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 15 : 440} y={phone ? 76 : 56} width="11" height="11" rx="2" fill="var(--eos-soft)" stroke="var(--eos)" />
        <text x={phone ? 32 : 458} y={phone ? 86 : 66} class="tag strong">{t('duplicate rejected', '组内重复被拒')}</text>
      </g>

      {#each [
        { valid: true, devices: TP_REPLICA_EXAMPLE_DEVICES, groups: TP_REPLICA_EXAMPLE_GROUPS },
        { valid: false, devices: TP_REPLICA_DUPLICATE_DEVICES, groups: TP_REPLICA_DUPLICATE_GROUPS },
      ] as panel, panelIndex}
        {@const box = { x: phone ? 15 : 20 + panelIndex * 355, y: phone ? 90 + panelIndex * 100 : 105, w: phone ? 270 : 325, h: phone ? 90 : 250 }}
        {@const inner = box.x + 14}
        {@const cardW = (box.w - 38) / 2}
        <g data-tpr="input-panel" data-valid={panel.valid} opacity={panel.valid || phase >= 4 ? 1 : 0} style="transition: opacity 300ms">
          <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x={inner} y={box.y + (phone ? 13 : 22)} class="rowlabel">{panel.valid ? t('PUBLIC TEST INPUT · ACCEPTED', '公开单测输入 · 通过') : t('SEPARATE INPUT · REJECTED', '另一个输入 · 被拒绝')}</text>
          {#if !phone}
            <text x={inner} y={box.y + 44} class="tag">num_replicas = {TP_REPLICA_EXAMPLE_REPLICA_COUNT} · tp_size = {TP_EXAMPLE_SIZE}</text>
          {/if}
          <text x={inner} y={box.y + (phone ? 28 : 66)} class="mono">replica_devices = [{panel.devices.join(', ')}]</text>
          {#if !phone}
            <text x={inner} y={box.y + 88} class="tag">{TP_REPLICA_EXAMPLE_REPLICA_COUNT} × {TP_EXAMPLE_SIZE} = {TP_REPLICA_EXAMPLE_DEVICE_COUNT} {t('GPU ids', '个 GPU 编号')}</text>
          {/if}

          {#each panel.groups as devices, replica}
            {@const x = inner + replica * (cardW + 10)}
            {@const duplicate = !panel.valid && new Set(devices).size !== devices.length}
            <g data-tpr="device-group" data-valid={panel.valid} data-replica={replica} data-devices={devices.join(',')} data-duplicate={duplicate} opacity={panel.valid ? (phase >= replica + 1 ? 1 : 0) : (phase >= 4 ? 1 : 0)} style="transition: opacity 300ms">
              <rect {x} y={box.y + (phone ? 36 : 104)} width={cardW} height={phone ? 27 : 70} rx="8" fill={duplicate ? 'var(--eos-soft)' : 'var(--accent-soft)'} stroke={duplicate ? 'var(--eos)' : 'var(--accent)'} />
              <text x={x + 9} y={box.y + (phone ? 47 : 125)} class="tag strong">r{replica} · [{devices.join(', ')}]</text>
              <text x={x + 9} y={box.y + (phone ? 59 : 147)} class="tag">{TP_EXAMPLE_SIZE} {phone ? 'TP' : t('TP processes', '个 TP 进程')}{phone ? ` · ${duplicate ? t('repeat 0', '重复 0') : t('distinct', '不同')}` : ''}</text>
              {#if !phone}
                <text x={x + 9} y={box.y + 166} class="tag">{duplicate ? t('GPU 0 repeats', 'GPU 0 重复') : t('distinct ids', '编号不同')}</text>
              {/if}
            </g>
          {/each}

          {#if panel.valid}
            <g data-tpr="accepted" data-process-count={TP_REPLICA_EXAMPLE_DEVICE_COUNT} opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">
              <rect x={inner} y={box.y + (phone ? 66 : 190)} width={box.w - 28} height={phone ? 22 : 40} rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x={box.x + box.w / 2} y={box.y + (phone ? 74 : 207)} text-anchor="middle" class="tag strong">{t('groups accepted', '分组通过')} · {TP_REPLICA_EXAMPLE_DEVICE_COUNT} {t('worker processes', '个 worker 进程')}</text>
              <text x={box.x + box.w / 2} y={box.y + (phone ? 86 : 224)} text-anchor="middle" class="tag">thinker@r0 + thinker@r1</text>
            </g>
          {:else}
            <g data-tpr="rejected" data-replica={0} opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">
              <rect x={inner} y={box.y + (phone ? 66 : 190)} width={box.w - 28} height={phone ? 22 : 40} rx="8" fill="var(--eos-soft)" stroke="var(--eos)" />
              <text x={box.x + box.w / 2} y={box.y + (phone ? 74 : 207)} text-anchor="middle" class="tag strong">{t('REJECTED · no TP copies expand', '拒绝 · 不展开 TP 副本')}</text>
              <text x={box.x + box.w / 2} y={box.y + (phone ? 86 : 224)} text-anchor="middle" class="tag">{t('r0 repeats GPU 0', 'r0 重复使用 GPU 0')}</text>
            </g>
          {/if}
        </g>
      {/each}
      <text data-tpr="now" x={W / 2} y={phone ? 293 : 420} text-anchor="middle" class="tag strong">now: {[
        t('four GPU ids wait in copy order', '四个 GPU 编号按副本顺序排列'),
        t('r0 takes the first two ids: [0, 1]', 'r0 取列表前两项：[0, 1]'),
        t('r1 takes the next two ids: [2, 3]', 'r1 取列表后两项：[2, 3]'),
        t('two TP copies expand to four worker processes', '两个 TP 副本展开成四个 worker 进程'),
        t('separate input: r0 [0, 0] is rejected', '另一个输入：r0 的 [0, 0] 被拒绝'),
      ][phase]}</text>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Public unit-test fixtures · validation only, not a model launch', '公开单测输入 · 只讲配置校验，不启动模型')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Next: can two copies use one GPU?', '下一步：两个副本能共用一张 GPU 吗？')}</text>
      {:else if step === 7}
      <svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 200 : 640} y="10" />
      <text x={phone ? 15 : 30} y={phone ? 14 : 22} class="tag strong">tp_size = 1 = {t('one process per copy', '每个副本一个进程')}</text>
      <text x={phone ? 15 : 30} y={phone ? 31 : 44} class="tag">replica_devices = {t('GPU ids in copy order', '按副本顺序排列的 GPU 编号')}</text>
      <g data-shared="configured-legend" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 15 : 30} y={phone ? 43 : 56} width="11" height="11" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 32 : 48} y={phone ? 53 : 66} class="tag strong">{t('configured groups', '配置分组')}</text>
      </g>
      <g data-shared="accepted-legend" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 160 : 250} y={phone ? 43 : 56} width="11" height="11" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={phone ? 177 : 268} y={phone ? 53 : 66} class="tag strong">{t('expanded copies', '展开的副本')}</text>
      </g>
      <g data-shared="contrast-legend" opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 15 : 440} y={phone ? 63 : 56} width="11" height="11" rx="2" fill="var(--eos-soft)" stroke="var(--eos)" />
        <text x={phone ? 32 : 458} y={phone ? 73 : 66} class="tag strong">{t('earlier TP rejection', '此前的 TP 拒绝')}</text>
      </g>

      {@const box = { x: phone ? 15 : 20, y: phone ? 78 : 95, w: phone ? 270 : 680, h: phone ? 160 : 270 }}
      {@const inner = box.x + 14}
      {@const cardW = (box.w - 38) / 2}
      <rect x={box.x} y={box.y} width={box.w} height={box.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
      <text x={inner} y={box.y + (phone ? 14 : 22)} class="rowlabel">{t('PUBLIC TEST INPUT · s = one test stage', '公开单测输入 · s 是一个测试 stage')}</text>
      <text x={inner} y={box.y + (phone ? 31 : 44)} class="tag">num_replicas = {SHARED_GPU_REPLICA_EXAMPLE.replicaCount} · tp_size = {SHARED_GPU_REPLICA_EXAMPLE.tpSize}</text>
      <text x={inner} y={box.y + (phone ? 49 : 66)} class="mono">replica_devices = [{SHARED_GPU_REPLICA_EXAMPLE.devices.join(', ')}]</text>
      {#if !phone}
        <text x={inner} y={box.y + 88} class="tag">{SHARED_GPU_REPLICA_EXAMPLE.replicaCount} × {SHARED_GPU_REPLICA_EXAMPLE.tpSize} = {SHARED_GPU_REPLICA_EXAMPLE.devices.length} {t('GPU ids', '个 GPU 编号')}</text>
      {/if}
      {#each SHARED_GPU_REPLICA_GROUPS as devices, replica}
        {@const x = inner + replica * (cardW + 10)}
        {@const y = box.y + (phone ? 60 : 104)}
        <g data-shared="device-group" data-replica={replica} data-devices={devices.join(',')} opacity={phase >= replica + 1 ? 1 : 0} style="transition: opacity 300ms">
          <rect {x} {y} width={cardW} height={phone ? 42 : 62} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={x + 9} y={y + (phone ? 15 : 21)} class="tag strong">r{replica} {t('group', '组')} · [{devices.join(', ')}]</text>
          <text x={x + 9} y={y + (phone ? 32 : 43)} class="tag">{phone ? t('1 process · unique', '1 进程 · 无重复') : t('1 process · no repeated id', '1 个进程 · 组内没有重复')}</text>
        </g>
      {/each}
      <g data-shared="accepted" data-stage-names={SHARED_GPU_REPLICA_STAGE_NAMES.join(',')} opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={inner} y={box.y + (phone ? 110 : 182)} width={box.w - 28} height={phone ? 42 : 62} rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={box.x + box.w / 2} y={box.y + (phone ? 126 : 204)} text-anchor="middle" class="tag strong">{phone ? t('PASS', '通过') : t('GROUP CHECK PASSED', '分组检查通过')} · {SHARED_GPU_REPLICA_STAGE_NAMES.join(' + ')}</text>
        {#if phone}
          <text x={box.x + box.w / 2} y={box.y + 146} text-anchor="middle" class="tag">{SHARED_GPU_REPLICA_EXAMPLE.replicaCount} × {SHARED_GPU_REPLICA_EXAMPLE.tpSize} = {SHARED_GPU_REPLICA_EXAMPLE.devices.length} {t('ids', '编号')} · {t('both GPU 0', '都用 GPU 0')}</text>
        {:else}
          <text x={box.x + box.w / 2} y={box.y + 228} text-anchor="middle" class="tag">{t('both use GPU 0 · repeats are in different groups', '都用 GPU 0 · 两个 0 分属不同组')}</text>
        {/if}
      </g>

      <g data-shared="tp-contrast" opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 15 : 20} y={phone ? 246 : 381} width={phone ? 270 : 680} height={phone ? 46 : 38} rx="8" fill="var(--eos-soft)" stroke="var(--eos)" />
        <text x={W / 2} y={phone ? 265 : 405} text-anchor="middle" class="tag strong">{t('Step 7 · both 0s in one TP2 group → rejected', '第 7 步 · 两个 0 在同一个 TP2 组里 → 拒绝')}</text>
        {#if phone}
          <text x={W / 2} y="285" text-anchor="middle" class="tag">{t('this step · separate groups → accepted', '本步 · 分属两组 → 通过')}</text>
        {/if}
      </g>
      {#if !phone}
        <text data-shared="now" x={W / 2} y="435" text-anchor="middle" class="tag strong">now: {[
        t('two 0s wait in copy order', '两个 0 按副本顺序排列'),
        t('r0 takes the first 0 as a one-id group', 'r0 把第一个 0 分成一组'),
        t('r1 takes the second 0 as another group', 'r1 把第二个 0 分成另一组'),
        t('both copies pass and expand on GPU 0', '两个副本都通过，并在 GPU 0 上展开'),
        t('separate groups may repeat; one TP group may not', '不同组可以重复；同一 TP 组不行'),
      ][phase]}</text>
      {/if}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t('Public test · grouping only · memory + launch later', '公开单测 · 只讲分组 · 显存和启动后查') : t('Public unit test · device grouping only; memory and launch checks come later', '公开单测 · 只讲设备分组；显存和启动检查在后面')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Next: who accepts request A inside one TP copy?', '下一步：一个 TP 副本里谁接收请求 A？')}</text>
      {:else}
      <defs>
        <marker id="tp-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 Z" fill="var(--muted)" />
        </marker>
      </defs>
      <svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 0 : 10} />
      <text x={phone ? 15 : 30} y="22" class="tag strong">TP = {t('processes computing one stage together', '多个进程一起做一个 stage 的活儿')}</text>
      <text x={phone ? 15 : 30} y={phone ? 36 : 44} class="tag">{t('rank = TP process number · tp_size = rank count', 'rank = TP 进程编号 · tp_size = rank 数')}</text>
      <rect x={phone ? 15 : 30} y={phone ? 42 : 59} width="11" height="11" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 32 : 48} y={phone ? 52 : 69} class="tag strong">{t('process + GPU', '进程 + GPU')}</text>
      <rect x={phone ? 145 : 235} y={phone ? 42 : 59} width="11" height="11" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 162 : 253} y={phone ? 52 : 69} class="tag strong">{t('stage + scheduler', 'stage + scheduler')}</text>
      {#if !phone}<text x="30" y="86" class="tag">{t('leader talks to other stages · follower reads the work queue', 'leader 和其他 stage 收发 · follower 读内部工作队列')}</text>{/if}

      {#each tpPanels as panel}
        {@const innerX = panel.x + 18}
        {@const innerW = panel.w - 36}
        {@const cardW = (innerW - 10) / 2}
        {@const centerX = panel.x + panel.w / 2}
        <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
        {#if phone && !panel.tp}
          <text x={innerX} y={panel.y + 11} class="rowlabel">tp_size = 1 · gpu = 0</text>
          <text data-spg="tp-request" data-panel="tp1" x={centerX} y={panel.y + 24} text-anchor="middle" class="tag strong" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">{t('request A · same input', '同一个请求 A')}</text>
          <rect x={innerX} y={panel.y + 29} width={innerW} height="24" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
          <rect x={innerX + 5} y={panel.y + 33} width={innerW - 10} height="16" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={centerX} y={panel.y + 45} text-anchor="middle" class="tag strong">{t('only process · GPU 0 · thinker stage + scheduler', '唯一进程 · GPU 0 · thinker stage + scheduler')}</text>
          <text data-spg="tp-status" data-panel="tp1" x={centerX} y={panel.y + 61} text-anchor="middle" class="tag strong">{phase >= 7 ? t('A result → other stages', 'A 的结果 → 其他 stage') : phase >= 1 ? t('one process computes A', '一个进程计算 A') : t('process ready · no request yet', '进程就绪 · 请求尚未进入')}</text>
        {:else}
        <text x={innerX} y={panel.y + (phone ? 11 : 23)} class="rowlabel">tp_size = {panel.tp ? TP_EXAMPLE_SIZE : 1} · gpu = {panel.tp ? '[0, 1]' : '0'}</text>
        <g data-spg="tp-request" data-panel={panel.tp ? 'tp2' : 'tp1'} opacity={!panel.tp || phase >= 4 ? 1 : 0} style="transition: opacity 300ms">
          <rect x={centerX - 85} y={panel.y + (phone ? 17 : 42)} width="170" height={phone ? 20 : 34} rx="9" fill="white" stroke="var(--line)" />
          <text x={centerX} y={panel.y + (phone ? 30 : 64)} text-anchor="middle" class="legend strong">{t('request A · same input', '同一个请求 A')}</text>
        </g>

        {#each (panel.tp ? TP_EXAMPLE_GPU_IDS : [0]) as gpu, j}
          {@const x = panel.tp ? innerX + j * (cardW + 10) : centerX - cardW / 2}
          {@const targetX = x + cardW / 2}
          {@const visible = !panel.tp || (j === 0 ? phase >= 2 : phase >= 3)}
          {#if !panel.tp || j === 0}
            <line data-spg="request-arrow" data-panel={panel.tp ? 'tp2' : 'tp1'} data-target={panel.tp ? 'rank-0' : 'process-1'} x1={centerX} y1={panel.y + (phone ? 37 : 76)} x2={targetX} y2={panel.y + (phone ? 43 : 96)} stroke="var(--muted)" stroke-width="1.4" marker-end="url(#tp-arrow)" opacity={(panel.tp ? phase >= 4 : phase >= 1) ? 1 : 0} style="transition: opacity 300ms" />
          {/if}
          <g data-spg="tp-rank" data-rank={j} data-panel={panel.tp ? 'tp2' : 'tp1'} data-role={panel.tp ? (j === 0 ? 'leader' : 'follower') : 'single'} data-external-io={panel.tp ? (j === 0 ? 'accept-and-send' : 'none') : 'single'} opacity={visible ? 1 : 0} style="transition: opacity 300ms">
            <rect {x} y={panel.y + (phone ? 43 : 100)} width={cardW} height={phone ? 74 : 112} rx="9" fill="var(--gen-soft)" fill-opacity="0.35" stroke="var(--gen)" stroke-width="1.6" />
            <text x={x + 8} y={panel.y + (phone ? 56 : 119)} class="tag strong">{panel.tp ? `rank ${j} · GPU ${gpu}` : `${t('process', '进程')} ${j + 1} · GPU ${gpu}`}</text>
            <text x={x + 8} y={panel.y + (phone ? 69 : 136)} class="tag">{panel.tp ? (j === 0 ? t('leader · external', 'leader · 对外') : t('follower · internal', 'follower · 内部')) : t('only process', '唯一进程')}</text>
            <rect x={x + 7} y={panel.y + (phone ? 72 : 142)} width={cardW - 14} height={phone ? 29 : 44} rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.3" />
            <text x={x + 14} y={panel.y + (phone ? 83 : 158)} class="mono strong">thinker</text>
            <text x={x + 14} y={panel.y + (phone ? 96 : 176)} class="tag">{t('stage + scheduler', 'stage + scheduler')}</text>
            <text data-spg="rank-request" data-panel={panel.tp ? 'tp2' : 'tp1'} data-rank-result={panel.tp && phase >= 5 ? tpRankResult(panel.tp, j, phase) : undefined} x={x + 8} y={panel.y + (phone ? 111 : 207)} class="tag strong" opacity={(panel.tp ? phase >= 4 : phase >= 1) ? 1 : 0} style="transition: opacity 300ms">{tpRankResult(panel.tp, j, phase)}</text>
          </g>
        {/each}

        {#if panel.tp}
          {@const leaderX = innerX + cardW / 2}
          {@const followerX = innerX + cardW + 10 + cardW / 2}
          <g data-spg="tp-work-queue" data-request="A" opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">
            <line data-spg="leader-to-queue" x1={leaderX} y1={panel.y + (phone ? 117 : 212)} x2={leaderX} y2={panel.y + (phone ? 121 : 222)} stroke="var(--muted)" stroke-width="1.4" marker-end="url(#tp-arrow)" />
            <line data-spg="queue-to-follower" x1={followerX} y1={panel.y + (phone ? 123 : 224)} x2={followerX} y2={panel.y + (phone ? 119 : 214)} stroke="var(--muted)" stroke-width="1.4" marker-end="url(#tp-arrow)" />
            <rect x={innerX} y={panel.y + (phone ? 121 : 224)} width={innerW} height={phone ? 15 : 24} rx="7" fill="white" stroke="var(--line)" />
            <text x={centerX} y={panel.y + (phone ? 132 : 241)} text-anchor="middle" class="tag strong">{t('A · internal work queue', 'A · 内部工作队列')}</text>
          </g>
          <text data-spg="tp-all-reduce" data-request="A" x={centerX} y={panel.y + (phone ? 146 : 257)} text-anchor="middle" class="tag strong" opacity={phase >= 6 ? 1 : 0} style="transition: opacity 300ms">SUM all-reduce: {TP_ROW_EXAMPLE_PARTITIONS[0].partial} + {TP_ROW_EXAMPLE_PARTITIONS[1].partial} = {TP_ROW_EXAMPLE_TOTAL}</text>
        {/if}
        <text data-spg="tp-status" data-panel={panel.tp ? 'tp2' : 'tp1'} x={centerX} y={panel.y + (phone ? 160 : 276)} text-anchor="middle" class="tag strong" opacity={!panel.tp || phase >= 2 ? 1 : 0} style="transition: opacity 300ms">{tpStatus(panel.tp, phase)}</text>
        {#if !phone}<text data-spg="tp-count" data-panel={panel.tp ? 'tp2' : 'tp1'} x={centerX} y={panel.y + 295} text-anchor="middle" class="legend strong" opacity={panel.tp ? phase >= 4 ? 1 : 0 : phase >= 1 ? 1 : 0} style="transition: opacity 300ms">{panel.tp ? t(`${TP_EXAMPLE_STAGE_COUNT} stage · ${TP_EXAMPLE_PROCESS_COUNT} processes · ${TP_EXAMPLE_GPU_COUNT} GPUs`, `${TP_EXAMPLE_STAGE_COUNT} 个 stage · ${TP_EXAMPLE_PROCESS_COUNT} 个进程 · ${TP_EXAMPLE_GPU_COUNT} 张 GPU`) : t('1 stage · 1 process · 1 GPU', '1 个 stage · 1 个进程 · 1 张 GPU')}</text>{/if}
        {/if}
      {/each}
      {#if !phone}<text data-spg="tp-now" x={W / 2} y="435" text-anchor="middle" class="tag strong">now: {[
        t('tp_size = 1 forms one process on GPU 0', 'tp_size = 1 形成 GPU 0 上的一个进程'),
        t('request A enters that one process', '请求 A 进入这个进程'),
        t('rank 0 leader forms on GPU 0', 'rank 0 leader 在 GPU 0 上形成'),
        t('rank 1 follower forms; no request yet', 'rank 1 follower 形成；请求尚未进入'),
        t('A: rank 0 → work queue → rank 1; both compute', 'A：rank 0 → 工作队列 → rank 1；两个 rank 一起算'),
        t(`Step 4 layer in A: rank 0 makes ${TP_ROW_EXAMPLE_PARTITIONS[0].partial}; rank 1 makes ${TP_ROW_EXAMPLE_PARTITIONS[1].partial}`, `A 在第 4 步的一层：rank 0 算 ${TP_ROW_EXAMPLE_PARTITIONS[0].partial}；rank 1 算 ${TP_ROW_EXAMPLE_PARTITIONS[1].partial}`),
        t(`Step 4 layer in A: both ranks hold ${TP_ROW_EXAMPLE_TOTAL}`, `A 在第 4 步的一层：两个 rank 都得到 ${TP_ROW_EXAMPLE_TOTAL}`),
        t('A continues; only rank 0 sends its result out', 'A 继续计算；只有 rank 0 交出它的结果'),
      ][phase]}</text>{/if}
      <text x={W / 2} y={H - (phone ? 10 : 26)} text-anchor="middle" class="footnote">{t(`Step 4 layer in A: ${TP_ROW_EXAMPLE_TOTAL} is not A's final result`, `第 4 步的一层：${TP_ROW_EXAMPLE_TOTAL} 不是 A 的最终结果`)}</text>
      {#if !phone}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Next: Chapter 3 Step 1 answers with requests A, B and C.', '下一章第 1 步用请求 A、B、C 回答。')}</text>{/if}
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .formula { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  .legend.strong { font-weight: 650; }
</style>
