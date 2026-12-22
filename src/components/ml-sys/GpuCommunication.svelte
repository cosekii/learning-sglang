<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { COMM_EXAMPLE_COMPUTE_BEFORE_MS, COMM_EXAMPLE_COMPUTE_AFTER_MS, COMM_EXAMPLE_WAIT_BEFORE_MS, COMM_EXAMPLE_WAIT_AFTER_MS, COMM_EXAMPLE_TOTAL_BEFORE_MS, COMM_EXAMPLE_TOTAL_AFTER_MS, COMM_EXAMPLE_COMPUTE_SAVED_MS, COMM_EXAMPLE_WAIT_ADDED_MS, COMM_EXAMPLE_TOTAL_ADDED_MS, COMM_WORLD_SIZE, COMM_PARTIAL_TENSORS, COMM_REDUCED_TENSOR, COMM_TENSOR_TEXT, COMM_RING_PHASE_STEPS, COMM_RING_TOTAL_STEPS, COMM_RING_PER_RANK_SEND_TENSORS, COMM_CHUNK_IDS, COMM_RING_SCHEDULE } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: `Compute halves to ${COMM_EXAMPLE_COMPUTE_AFTER_MS} ms, but communication grows from ${COMM_EXAMPLE_WAIT_BEFORE_MS} ms to ${COMM_EXAMPLE_WAIT_AFTER_MS} ms. Total time rises by ${COMM_EXAMPLE_TOTAL_ADDED_MS} ms.`,
    captionZh: `计算从 ${COMM_EXAMPLE_COMPUTE_BEFORE_MS} ms 减到 ${COMM_EXAMPLE_COMPUTE_AFTER_MS} ms，通信却从 ${COMM_EXAMPLE_WAIT_BEFORE_MS} ms 增到 ${COMM_EXAMPLE_WAIT_AFTER_MS} ms。总时间多了 ${COMM_EXAMPLE_TOTAL_ADDED_MS} ms。`,
  }, {
    caption: `Each GPU starts with its own four-number tensor. All-reduce updates each one to ${COMM_TENSOR_TEXT(COMM_REDUCED_TENSOR)}.`,
    captionZh: `每张卡先有自己的四格张量。all-reduce 把每份都更新为 ${COMM_TENSOR_TEXT(COMM_REDUCED_TENSOR)}。`,
  }, {
    caption: `One process drives each GPU in this example. Rank names the process; world size counts all ${COMM_WORLD_SIZE}.`,
    captionZh: `这个例子里，一个进程管一张 GPU。rank 是进程编号，world size 是总数 ${COMM_WORLD_SIZE}。`,
  }, {
    caption: 'torch.distributed exposes the all-reduce call. Its NCCL backend moves GPU tensors.',
    captionZh: 'torch.distributed 提供 all-reduce 接口。NCCL 后端负责搬 GPU 张量。',
  }, {
    caption: 'NVLink connects GPUs. SYS crosses PCIe and the interconnect between NUMA nodes.',
    captionZh: 'NVLink 连接 GPU。SYS 还经过 PCIe 和 NUMA 节点间连线。',
  }, {
    caption: `Reduce-Scatter takes ${COMM_RING_PHASE_STEPS} rounds. All-Gather takes ${COMM_RING_PHASE_STEPS} more, giving every GPU all four chunks.`,
    captionZh: `前 ${COMM_RING_PHASE_STEPS} 轮算出分块，后 ${COMM_RING_PHASE_STEPS} 轮发齐。每卡最后都有 4 块。`,
  }, {
    caption: 'Topology changes the path. A slower transfer makes dependent rounds wait.',
    captionZh: '拓扑改变传输路径。一次传送变慢，后续轮次就要等。',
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
    update();
    updateMotion();
    query.addEventListener('change', update);
    motion.addEventListener('change', updateMotion);
    return () => {
      query.removeEventListener('change', update);
      motion.removeEventListener('change', updateMotion);
    };
  });
  const PHASE_COUNTS = [3, 3, 5, 4, 2, 8, 4];
  const PHASE_MS = 1000, REST_MS = 2800;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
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
  const W = $derived(phone ? 300 : 720), H = $derived(phone ? (step === 5 ? 660 : step === 6 ? 665 : 510) : (step === 5 ? 520 : step === 6 ? 540 : 410));
  const barScale = 22;
  const ring = $derived(COMM_RING_SCHEDULE[phase]);
  const ringArrived = (rank: number, chunk: number) => ring.transfers.some((transfer) => transfer.to === rank && transfer.chunk === chunk);
  const ringCellFill = (rank: number, chunk: number, value: number | null) => {
    if (value === null) return 'var(--bg)';
    if (ring.operation === 'complete' || (ring.operation === 'reduce-scatter' && ring.round === COMM_RING_PHASE_STEPS && value === COMM_REDUCED_TENSOR[chunk])) return 'var(--gen-soft)';
    if (ring.operation === 'all-gather' && !ringArrived(rank, chunk)) return 'var(--gen-soft)';
    if (ringArrived(rank, chunk)) return 'var(--accent-soft)';
    return 'var(--panel)';
  };
  const ringCellStroke = (rank: number, chunk: number, value: number | null) => {
    const fill = ringCellFill(rank, chunk, value);
    return fill === 'var(--gen-soft)' ? 'var(--gen)' : fill === 'var(--accent-soft)' ? 'var(--accent)' : 'var(--line)';
  };
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      {#if step === 0}
        <text x={phone ? 18 : 36} y="30" class="title">{t('More GPUs can still finish later', 'GPU 更多，总时间也可能更长')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t('constructed example · same work · same scale', '构造示例 · 同一份计算 · 同一把毫秒标尺')}</text>
        {#if !phone}
          {#each [{ x: 40, gpus: 4, compute: COMM_EXAMPLE_COMPUTE_BEFORE_MS, wait: COMM_EXAMPLE_WAIT_BEFORE_MS, total: COMM_EXAMPLE_TOTAL_BEFORE_MS }, { x: 380, gpus: 8, compute: COMM_EXAMPLE_COMPUTE_AFTER_MS, wait: COMM_EXAMPLE_WAIT_AFTER_MS, total: COMM_EXAMPLE_TOTAL_AFTER_MS }] as row, i}
            <g opacity={phase > i ? 1 : 0}>
              <rect x={row.x} y="82" width="300" height="196" rx="13" fill="var(--bg)" stroke="var(--line)" />
              <text x={row.x + 20} y="113" class="section">{row.gpus} GPUs</text>
              <text x={row.x + 20} y="145" class="small">{t('compute', '计算')} · {row.compute} ms</text>
              <rect x={row.x + 20} y="158" width={row.compute * barScale} height="32" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={row.x + 20} y="215" class="small">{t('communication', '通信')} · {row.wait} ms</text>
              <rect x={row.x + 20} y="228" width={row.wait * barScale} height="32" rx="5" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x={row.x + 280} y="113" text-anchor="end" class="total">{row.total} ms</text>
            </g>
          {/each}
          <g opacity={phase >= 2 ? 1 : 0}>
            <rect x="40" y="300" width="640" height="62" rx="11" fill="var(--panel)" stroke="var(--line)" />
            <text x="360" y="326" text-anchor="middle" class="result">4 → 8 GPUs: −{COMM_EXAMPLE_COMPUTE_SAVED_MS} ms {t('compute', '计算')} · +{COMM_EXAMPLE_WAIT_ADDED_MS} ms {t('communication', '通信')} · +{COMM_EXAMPLE_TOTAL_ADDED_MS} ms {t('total', '总时间')}</text>
            <text x="360" y="350" text-anchor="middle" class="small">{t('communication = moving tensors between GPUs and waiting', '通信 = 在 GPU 之间搬张量，并等它到齐')}</text>
            <text x="60" y="385" class="small"><tspan fill="var(--accent)">■</tspan> {t('compute', '计算')}   <tspan fill="var(--gen)">■</tspan> {t('communication', '通信')}</text>
          </g>
        {:else}
          {#each [{ y: 76, gpus: 4, compute: COMM_EXAMPLE_COMPUTE_BEFORE_MS, wait: COMM_EXAMPLE_WAIT_BEFORE_MS, total: COMM_EXAMPLE_TOTAL_BEFORE_MS }, { y: 246, gpus: 8, compute: COMM_EXAMPLE_COMPUTE_AFTER_MS, wait: COMM_EXAMPLE_WAIT_AFTER_MS, total: COMM_EXAMPLE_TOTAL_AFTER_MS }] as row, i}
            <g opacity={phase > i ? 1 : 0}>
              <rect x="18" y={row.y} width="264" height="154" rx="12" fill="var(--bg)" stroke="var(--line)" />
              <text x="32" y={row.y + 27} class="section">{row.gpus} GPUs</text>
              <text x="266" y={row.y + 27} text-anchor="end" class="total">{row.total} ms</text>
              <text x="32" y={row.y + 55} class="small">{t('compute', '计算')} {row.compute} ms</text>
              <rect x="32" y={row.y + 65} width={row.compute * 13} height="22" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="32" y={row.y + 111} class="small">{t('communication', '通信')} {row.wait} ms</text>
              <rect x="32" y={row.y + 121} width={row.wait * 13} height="22" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
            </g>
          {/each}
          <g opacity={phase >= 2 ? 1 : 0}>
            <text x="150" y="427" text-anchor="middle" class="result">−{COMM_EXAMPLE_COMPUTE_SAVED_MS} ms {t('compute', '计算')} · +{COMM_EXAMPLE_WAIT_ADDED_MS} ms {t('communication', '通信')}</text>
            <text x="150" y="453" text-anchor="middle" class="result">{t('total', '总时间')} +{COMM_EXAMPLE_TOTAL_ADDED_MS} ms</text>
            <text x="150" y="479" text-anchor="middle" class="small">{t('communication moves tensors and waits', '通信要搬张量，也要等待')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Teaching values, not a local benchmark.', '构造的教学数值，不是本机实测。')}</text>
      {:else if step === 1}
        <text x={phone ? 18 : 36} y="30" class="title">{t('All-reduce · update each tensor', 'all-reduce · 更新每份张量')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t('a tensor is a row of numbers · four numbers here', '张量就是一排数 · 这里每份有 4 格')}</text>
        {#if !phone}
          {#each COMM_PARTIAL_TENSORS as tensor, i}
            <g data-mech="all-reduce-tensor" data-id={`gpu-${i}`} data-rank={i} data-state={phase >= 2 ? 'reduced' : 'local'} data-values={COMM_TENSOR_TEXT(phase >= 2 ? COMM_REDUCED_TENSOR : tensor)}>
              <rect x={25 + i * 172} y="86" width="150" height="116" rx="11" fill={phase >= 2 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={phase >= 2 ? 'var(--gen)' : 'var(--accent)'} />
              <text x={100 + i * 172} y="114" text-anchor="middle" class="small strong">GPU {i} · x{i}</text>
              <text x={100 + i * 172} y="150" text-anchor="middle" class="tensor">{COMM_TENSOR_TEXT(phase >= 2 ? COMM_REDUCED_TENSOR : tensor)}</text>
              <text x={100 + i * 172} y="180" text-anchor="middle" class="small">{phase >= 2 ? t(`was ${COMM_TENSOR_TEXT(tensor)}`, `原值 ${COMM_TENSOR_TEXT(tensor)}`) : t('local input', '本地输入')}</text>
            </g>
          {/each}
          <g opacity={phase >= 1 ? 1 : 0}>
            <text x="360" y="239" text-anchor="middle" class="result">{t('1 + 2 + 3 + 4 = 10 · the same sum in all 4 positions', '每一格都是 1 + 2 + 3 + 4 = 10，共 4 格')}</text>
          </g>
          <text x="360" y="278" text-anchor="middle" class="small">{t('conceptual before/after · no communication schedule', '概念上的前后对照 · 不表示通信日程')}</text>
          <g opacity={phase >= 2 ? 1 : 0}>
            <text x="360" y="320" text-anchor="middle" class="small strong">{t('same GPU cards and tensor names · local values become reduced values', 'GPU 卡和张量名不变 · 本地值变成归约值')}</text>
            <text x="360" y="360" text-anchor="middle" class="small"><tspan fill="var(--accent)">■</tspan> {t('local input', '本地输入')}   <tspan fill="var(--gen)">■</tspan> {t('reduced value', '归约值')}</text>
          </g>
        {:else}
          {#each COMM_PARTIAL_TENSORS as tensor, i}
            <g data-mech="all-reduce-tensor" data-id={`gpu-${i}`} data-rank={i} data-state={phase >= 2 ? 'reduced' : 'local'} data-values={COMM_TENSOR_TEXT(phase >= 2 ? COMM_REDUCED_TENSOR : tensor)}>
              <rect x={18 + (i % 2) * 137} y={78 + Math.floor(i / 2) * 112} width="127" height="102" rx="10" fill={phase >= 2 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={phase >= 2 ? 'var(--gen)' : 'var(--accent)'} />
              <text x={81 + (i % 2) * 137} y={101 + Math.floor(i / 2) * 112} text-anchor="middle" class="small strong">GPU {i} · x{i}</text>
              <text x={81 + (i % 2) * 137} y={133 + Math.floor(i / 2) * 112} text-anchor="middle" class="tensor">{COMM_TENSOR_TEXT(phase >= 2 ? COMM_REDUCED_TENSOR : tensor)}</text>
              <text x={81 + (i % 2) * 137} y={159 + Math.floor(i / 2) * 112} text-anchor="middle" class="small">{phase >= 2 ? t(`was ${COMM_TENSOR_TEXT(tensor)}`, `原值 ${COMM_TENSOR_TEXT(tensor)}`) : t('local input', '本地输入')}</text>
            </g>
          {/each}
          <g opacity={phase >= 1 ? 1 : 0}>
            <text x="150" y="322" text-anchor="middle" class="result">1 + 2 + 3 + 4 = 10</text>
            <text x="150" y="347" text-anchor="middle" class="result">{t('all 4 positions sum to 10', '4 格求和都是 10')}</text>
          </g>
          <text x="150" y="382" text-anchor="middle" class="small">{t('conceptual · no communication schedule', '概念对照 · 不表示通信日程')}</text>
          <g opacity={phase >= 2 ? 1 : 0}>
            <text x="150" y="418" text-anchor="middle" class="small strong">{t('same cards · new reduced values', '同一张卡 · 更新为归约值')}</text>
            <text x="150" y="456" text-anchor="middle" class="small"><tspan fill="var(--accent)">■</tspan> {t('local', '本地值')}   <tspan fill="var(--gen)">■</tspan> {t('reduced', '归约值')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed values; the operation is SUM.', '构造数值；这里的归约操作是求和。')}</text>
      {:else if step === 2}
        <text x={phone ? 18 : 36} y="30" class="title">{t('One process group · four GPUs', '一个进程组 · 四个 GPU 工作者')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t('rank = process # · world size = process count', 'rank = 进程编号 · world size = 进程总数')}</text>
        {#if !phone}
          <rect x="40" y="72" width="640" height="264" rx="15" fill="var(--bg)" stroke="var(--accent)" stroke-dasharray="7 5" />
          <text x="58" y="96" class="small strong">{t('process group', '进程组')}</text>
          {#each COMM_PARTIAL_TENSORS as tensor, i}
            <g opacity={phase > i ? 1 : 0}>
              <rect x="70" y={108 + i * 53} width="210" height="42" rx="8" fill="var(--panel)" stroke="var(--line)" />
              <text x="88" y={135 + i * 53} class="small strong">{t('process', '进程')} {i} · rank {i}</text>
              <line x1="280" y1={129 + i * 53} x2="425" y2={129 + i * 53} stroke="var(--accent)" stroke-width="2" />
              <path d={`M425,${129 + i * 53} l-10,-6 v12 z`} fill="var(--accent)" />
              <rect x="435" y={108 + i * 53} width="210" height="42" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="453" y={135 + i * 53} class="small strong">GPU {i} · {COMM_TENSOR_TEXT(tensor)}</text>
            </g>
          {/each}
          <g opacity={phase >= 4 ? 1 : 0}>
            <rect x="200" y="351" width="320" height="37" rx="18" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="360" y="375" text-anchor="middle" class="result">world size = {COMM_WORLD_SIZE}</text>
          </g>
        {:else}
          <rect x="12" y="70" width="276" height="326" rx="14" fill="var(--bg)" stroke="var(--accent)" stroke-dasharray="7 5" />
          <text x="26" y="93" class="small strong">{t('process group', '进程组')}</text>
          {#each COMM_PARTIAL_TENSORS as tensor, i}
            <g opacity={phase > i ? 1 : 0}>
              <rect x="25" y={105 + i * 67} width="108" height="49" rx="8" fill="var(--panel)" stroke="var(--line)" />
              <text x="79" y={125 + i * 67} text-anchor="middle" class="small strong">{t('process', '进程')} {i}</text>
              <text x="79" y={145 + i * 67} text-anchor="middle" class="small">rank {i}</text>
              <line x1="133" y1={129 + i * 67} x2="162" y2={129 + i * 67} stroke="var(--accent)" stroke-width="2" />
              <path d={`M162,${129 + i * 67} l-8,-5 v10 z`} fill="var(--accent)" />
              <rect x="170" y={105 + i * 67} width="103" height="49" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="221" y={125 + i * 67} text-anchor="middle" class="small strong">GPU {i}</text>
              <text x="221" y={145 + i * 67} text-anchor="middle" class="small">{COMM_TENSOR_TEXT(tensor)}</text>
            </g>
          {/each}
          <g opacity={phase >= 4 ? 1 : 0}>
            <rect x="45" y="415" width="210" height="39" rx="19" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="440" text-anchor="middle" class="result">world size = {COMM_WORLD_SIZE}</text>
            <text x="150" y="477" text-anchor="middle" class="small">{t('one process per GPU in this example', '本例：一个进程对应一张 GPU')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('One process per GPU is an example, not a rule.', '一进程一卡是本例安排，不是唯一做法。')}</text>
      {:else if step === 3}
        <text x={phone ? 18 : 36} y="30" class="title">{t('Follow the call into NCCL', '跟着一次调用走进 NCCL 后端')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t("NCCL = NVIDIA's GPU communication library", 'NCCL = NVIDIA 的 GPU 集合通信库')}</text>
        {#if !phone}
          <rect x="42" y="86" width="155" height="226" rx="13" fill="var(--bg)" stroke="var(--line)" />
          <text x="120" y="113" text-anchor="middle" class="small strong">{t('all participants call', '所有参与者都调用')}</text>
          {#each COMM_PARTIAL_TENSORS as _, i}
            <rect x="66" y={130 + i * 42} width="108" height="31" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="120" y={151 + i * 42} text-anchor="middle" class="small">rank {i}</text>
          {/each}
          <g opacity={phase >= 1 ? 1 : 0}>
            <line x1="197" y1="199" x2="238" y2="199" stroke="var(--accent)" stroke-width="3" />
            <path d="M238,199 l-11,-7 v14 z" fill="var(--accent)" />
            <rect x="248" y="86" width="422" height="65" rx="11" fill="var(--panel)" stroke="var(--line)" />
            <text x="459" y="113" text-anchor="middle" class="code">dist.all_reduce(tensor,</text>
            <text x="459" y="137" text-anchor="middle" class="code">op=dist.ReduceOp.SUM)</text>
            <line x1="459" y1="151" x2="459" y2="174" stroke="var(--gen)" stroke-width="3" />
            <path d="M459,180 l-8,-13 h16 z" fill="var(--gen)" />
          </g>
          <g opacity={phase >= 2 ? 1 : 0}>
            <rect x="248" y="187" width="422" height="51" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="459" y="219" text-anchor="middle" class="section">torch.distributed</text>
            <line x1="459" y1="238" x2="459" y2="261" stroke="var(--gen)" stroke-width="3" />
            <path d="M459,267 l-8,-13 h16 z" fill="var(--gen)" />
          </g>
          <g opacity={phase >= 3 ? 1 : 0}>
            <rect x="248" y="274" width="422" height="55" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="459" y="308" text-anchor="middle" class="section">NCCL backend</text>
            <text x="459" y="360" text-anchor="middle" class="small">{t('collective call → GPU communication backend', '集合通信调用 → GPU 通信后端')}</text>
          </g>
        {:else}
          <rect x="45" y="76" width="210" height="39" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="150" y="101" text-anchor="middle" class="small strong">rank 0–3 · {t('same call', '同一个调用')}</text>
          <line x1="150" y1="115" x2="150" y2="132" stroke="var(--gen)" stroke-width="3" />
          <path d="M150,137 l-7,-11 h14 z" fill="var(--gen)" />
          <g opacity={phase >= 1 ? 1 : 0}>
            <rect x="22" y="143" width="256" height="76" rx="10" fill="var(--panel)" stroke="var(--line)" />
            <text x="150" y="174" text-anchor="middle" class="code">dist.all_reduce(tensor,</text>
            <text x="150" y="201" text-anchor="middle" class="code">op=SUM)</text>
            <line x1="150" y1="219" x2="150" y2="239" stroke="var(--gen)" stroke-width="3" />
            <path d="M150,245 l-7,-11 h14 z" fill="var(--gen)" />
          </g>
          <g opacity={phase >= 2 ? 1 : 0}>
            <rect x="22" y="251" width="256" height="57" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="286" text-anchor="middle" class="section">torch.distributed</text>
            <line x1="150" y1="308" x2="150" y2="328" stroke="var(--gen)" stroke-width="3" />
            <path d="M150,334 l-7,-11 h14 z" fill="var(--gen)" />
          </g>
          <g opacity={phase >= 3 ? 1 : 0}>
            <rect x="22" y="340" width="256" height="59" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="376" text-anchor="middle" class="section">NCCL backend</text>
            <text x="150" y="434" text-anchor="middle" class="small">{t('interface above', '上面：程序调用的接口')}</text>
            <text x="150" y="460" text-anchor="middle" class="small">{t('GPU communication below', '下面：GPU 通信后端')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('PyTorch selects the NCCL backend with backend="nccl".', 'PyTorch 用 backend="nccl" 选择 NCCL 后端。')}</text>
      {:else if step === 4}
        <text x={phone ? 18 : 36} y="30" class="title">{t('The tensor crosses physical links', '张量要走实际的硬件链路')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t('two reported examples · different machines', '两份实际输出示例 · 不是同一台机器的两个选项')}</text>
        {#if !phone}
          <g opacity={phase >= 0 ? 1 : 0}>
          <rect x="35" y="82" width="310" height="254" rx="13" fill="var(--bg)" stroke="var(--line)" />
          <text x="190" y="112" text-anchor="middle" class="section">NV18</text>
          <rect x="58" y="148" width="82" height="48" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="99" y="178" text-anchor="middle" class="small strong">GPU 0</text>
          <line x1="140" y1="172" x2="238" y2="172" stroke="var(--gen)" stroke-width="5" />
          <rect x="240" y="148" width="82" height="48" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="281" y="178" text-anchor="middle" class="small strong">GPU 1</text>
          <text x="190" y="224" text-anchor="middle" class="result">NV18 = 18 × NVLink</text>
          <text x="190" y="263" text-anchor="middle" class="small">{t('NVLink = a link between GPUs', 'NVLink = GPU 之间的链路')}</text>
          <text x="190" y="301" text-anchor="middle" class="small">{t('18 links form this reported connection', '这份输出里，18 条链路组成该连接')}</text>

          </g>
          <g opacity={phase >= 1 ? 1 : 0}>
          <rect x="375" y="82" width="310" height="254" rx="13" fill="var(--bg)" stroke="var(--line)" />
          <text x="530" y="112" text-anchor="middle" class="section">SYS</text>
          <rect x="394" y="140" width="70" height="40" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="429" y="165" text-anchor="middle" class="small strong">GPU 0</text>
          <path d="M464,160 H493" stroke="var(--gen)" stroke-width="3" />
          <path d="M493,160 l-8,-5 v10 z" fill="var(--gen)" />
          <rect x="497" y="140" width="62" height="40" rx="8" fill="var(--panel)" stroke="var(--gen)" />
          <text x="528" y="165" text-anchor="middle" class="small">PCIe</text>
          <path d="M559,160 H588" stroke="var(--gen)" stroke-width="3" />
          <path d="M588,160 l-8,-5 v10 z" fill="var(--gen)" />
          <rect x="592" y="140" width="74" height="40" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="629" y="165" text-anchor="middle" class="small">NUMA 0↕1</text>
          <path d="M629,180 V204 H528 V219" stroke="var(--gen)" stroke-width="3" fill="none" />
          <path d="M528,224 l-6,-13 h12 z" fill="var(--gen)" />
          <rect x="497" y="224" width="62" height="40" rx="8" fill="var(--panel)" stroke="var(--gen)" />
          <text x="528" y="249" text-anchor="middle" class="small">PCIe</text>
          <path d="M497,244 H469" stroke="var(--gen)" stroke-width="3" fill="none" />
          <path d="M464,244 l13,-7 v14 z" fill="var(--gen)" />
          <rect x="394" y="224" width="70" height="40" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="429" y="249" text-anchor="middle" class="small strong">GPU 1</text>
          <text x="530" y="291" text-anchor="middle" class="small">{t('PCIe = GPU-to-host channel', 'PCIe = GPU 与主机之间的通道')}</text>
          <text x="530" y="316" text-anchor="middle" class="small">{t('NUMA nodes = host CPU/memory partitions', 'NUMA 节点 = 主机里的 CPU／内存分区')}</text>
          </g>
        {:else}
          <g>
          <rect x="18" y="72" width="264" height="118" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="96" text-anchor="middle" class="section">NV18 = 18 × NVLink</text>
          <rect x="35" y="112" width="70" height="36" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="70" y="135" text-anchor="middle" class="small strong">GPU 0</text>
          <line x1="105" y1="130" x2="195" y2="130" stroke="var(--gen)" stroke-width="4" />
          <rect x="195" y="112" width="70" height="36" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="230" y="135" text-anchor="middle" class="small strong">GPU 1</text>
          <text x="150" y="173" text-anchor="middle" class="small">{t('NVLink connects GPUs', 'NVLink 连接 GPU')}</text>

          </g>
          <g opacity={phase >= 1 ? 1 : 0}>
          <rect x="18" y="205" width="264" height="255" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="231" text-anchor="middle" class="section">SYS</text>
          <rect x="31" y="249" width="65" height="36" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="63" y="272" text-anchor="middle" class="small strong">GPU 0</text>
          <path d="M96,267 H108" stroke="var(--gen)" stroke-width="2" />
          <path d="M110,267 l-7,-5 v10 z" fill="var(--gen)" />
          <rect x="114" y="249" width="57" height="36" rx="8" fill="var(--panel)" stroke="var(--gen)" />
          <text x="142" y="272" text-anchor="middle" class="small">PCIe</text>
          <path d="M171,267 H183" stroke="var(--gen)" stroke-width="2" />
          <path d="M185,267 l-7,-5 v10 z" fill="var(--gen)" />
          <rect x="189" y="249" width="80" height="36" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="229" y="272" text-anchor="middle" class="small">NUMA 0↕1</text>
          <path d="M229,285 V302 H142 V315" stroke="var(--gen)" stroke-width="2" fill="none" />
          <path d="M142,320 l-6,-12 h12 z" fill="var(--gen)" />
          <rect x="114" y="320" width="57" height="36" rx="8" fill="var(--panel)" stroke="var(--gen)" />
          <text x="142" y="343" text-anchor="middle" class="small">PCIe</text>
          <path d="M114,338 H96" stroke="var(--gen)" stroke-width="2" />
          <path d="M91,338 l12,-6 v12 z" fill="var(--gen)" />
          <rect x="31" y="320" width="65" height="36" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="63" y="343" text-anchor="middle" class="small strong">GPU 1</text>
          <text x="150" y="387" text-anchor="middle" class="small">{t('PCIe connects a GPU to the host', 'PCIe 连接 GPU 与主机')}</text>
          <text x="150" y="414" text-anchor="middle" class="small">{t('NUMA nodes partition', 'NUMA 节点划分')}</text>
          <text x="150" y="437" text-anchor="middle" class="small">{t('host CPUs and memory', '主机里的 CPU 和内存')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Route labels come from nvidia-smi topo -m.', '路径标签来自 nvidia-smi topo -m 的输出示例。')}</text>
      {:else if step === 5}
        <text x={phone ? 18 : 36} y="30" class="title">Ring all-reduce · 4 GPUs · {COMM_RING_TOTAL_STEPS} rounds</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t('S = input tensor bytes · A–D are chunks of S/4', 'S = 一份输入张量的字节数 · A–D 是四块，每块 S/4')}</text>
        <text x={phone ? 282 : 680} y="80" text-anchor="end" class="small">GPU 0 → 1 → 2 → 3 → 0</text>
        <text x={phone ? 18 : 40} y={phone ? 100 : 105} class="section">{ring.operation === 'inputs' ? t('Inputs · one tensor per GPU', '输入 · 每卡一份张量') : ring.operation === 'reduce-scatter' ? `Reduce-Scatter · ${t('round', '轮')} ${ring.round}/3` : ring.operation === 'all-gather' ? `All-Gather · ${t('round', '轮')} ${ring.round - 3}/3` : t('Complete · all 4 chunks per GPU', '完成 · 每卡集齐 4 块')}</text>
        {#if !phone}
          <text x="50" y="128" class="small strong">chunk</text>
          <text x="105" y="128" class="small strong">{t('sender → receiver', '发送方 → 接收方')}</text>
          <text x="265" y="128" class="small strong">{ring.operation === 'reduce-scatter' ? t('receiver old + incoming = new', '接收方原值 + 来块 = 新值') : t('reduced value', '归约值')}</text>
          <text x="585" y="128" class="small strong">{t('new holder', '新持有者')}</text>
          {#if ring.operation === 'inputs'}
            <text x="360" y="170" text-anchor="middle" class="small">{t('No transfers yet. The grid below shows every initial holder.', '还没有传送。下表显示每块最初在哪些卡上。')}</text>
          {:else}
            {#each ring.transfers as transfer, i}
              <rect x="40" y={139 + i * 26} width="640" height="24" rx="5" fill={i % 2 === 0 ? 'var(--bg)' : 'var(--panel)'} />
              <text x="52" y={157 + i * 26} class="small strong">{COMM_CHUNK_IDS[transfer.chunk]}</text>
              <text x="105" y={157 + i * 26} class="small">GPU {transfer.from} → GPU {transfer.to}</text>
              <text x="265" y={157 + i * 26} class="small">{ring.operation === 'reduce-scatter' ? `${transfer.before} + ${transfer.sent} = ${transfer.after}` : `${transfer.after} · ${t('no addition', '不再相加')}`}</text>
              <text x="585" y={157 + i * 26} class="small">GPU {transfer.to}</text>
            {/each}
          {/if}
          <text x="40" y="265" class="small strong">{t('current holders · rows = GPUs · columns = chunks', '当前持有者 · 行是 GPU · 列是分块')}</text>
          {#each COMM_CHUNK_IDS as id, chunk}
            <text x={185 + chunk * 140} y="290" text-anchor="middle" class="small strong">{id}</text>
          {/each}
          {#each ring.grid as row, rank}
            <text x="45" y={321 + rank * 30} class="small strong">GPU {rank}</text>
            {#each row as value, chunk}
              <rect x={130 + chunk * 140} y={302 + rank * 30} width="110" height="26" rx="5" fill={ringCellFill(rank, chunk, value)} stroke={ringCellStroke(rank, chunk, value)} />
              <text x={185 + chunk * 140} y={321 + rank * 30} text-anchor="middle" class="small">{value ?? '·'}</text>
            {/each}
          {/each}
          <text x="360" y="443" text-anchor="middle" class="result">{ring.operation === 'complete' ? `2 × (4 − 1) = ${COMM_RING_TOTAL_STEPS} ${t('rounds · each GPU sends S/4 per round', '轮 · 每卡每轮发送 S/4')}` : ring.operation === 'inputs' ? t('Each row starts as that GPU’s local tensor.', '每一行起初都是那张卡自己的张量。') : ring.operation === 'reduce-scatter' ? t('4 arrivals · each receiver adds its old chunk and the incoming chunk', '每轮到 4 块 · 接收方把原值和来块相加') : t('4 arrivals · each reduced chunk gains a new holder', '每轮到 4 块 · 归约分块有了新持有者')}</text>
          <text x="360" y="468" text-anchor="middle" class="result">{ring.operation === 'complete' ? `${t('sent per GPU', '每卡发送')} = ${COMM_RING_TOTAL_STEPS} × S/4 = ${COMM_RING_PER_RANK_SEND_TENSORS}S` : ring.operation === 'reduce-scatter' && ring.round === COMM_RING_PHASE_STEPS ? t('B, C, D, A are fully reduced on GPUs 0, 1, 2, 3', 'GPU 0、1、2、3 分别留下归约块 B、C、D、A') : ring.operation === 'all-gather' ? t('Grid tracks reduced chunks only · old partials are not copied', '表格只跟踪归约块 · 旧部分和不复制') : t('Every non-empty cell is a current holder of that chunk.', '每个非空格都是对应分块的一个当前持有者。')}</text>
          <text x="360" y="493" text-anchor="middle" class="small"><tspan fill="var(--accent)">■</tspan> {t('arrived this round', '本轮新到')}   <tspan fill="var(--gen)">■</tspan> {t('fully reduced', '已完成归约')}</text>
        {:else}
          {#if ring.operation === 'inputs'}
            <text x="150" y="132" text-anchor="middle" class="small">{t('No transfers yet.', '还没有传送。')}</text>
            <text x="150" y="154" text-anchor="middle" class="small">{t('The grid shows the initial holders.', '下表显示最初持有者。')}</text>
          {:else}
            {#each ring.transfers as transfer, i}
              <rect x="18" y={112 + i * 58} width="264" height="50" rx="7" fill={i % 2 === 0 ? 'var(--bg)' : 'var(--panel)'} stroke="var(--line)" />
              <text x="30" y={132 + i * 58} class="small strong">{COMM_CHUNK_IDS[transfer.chunk]} · GPU {transfer.from} → GPU {transfer.to}</text>
              <text x="30" y={153 + i * 58} class="small">{ring.operation === 'reduce-scatter' ? `${transfer.before} + ${transfer.sent} = ${transfer.after}` : `${transfer.after} · ${t('no addition', '不再相加')}`} · GPU {transfer.to}</text>
            {/each}
          {/if}
          <text x="18" y="365" class="small strong">{t('current holders · GPU rows × chunk columns', '当前持有者 · 行是 GPU，列是分块')}</text>
          {#each COMM_CHUNK_IDS as id, chunk}
            <text x={85 + chunk * 60} y="390" text-anchor="middle" class="small strong">{id}</text>
          {/each}
          {#each ring.grid as row, rank}
            <text x="20" y={424 + rank * 30} class="small strong">GPU {rank}</text>
            {#each row as value, chunk}
              <rect x={60 + chunk * 60} y={405 + rank * 30} width="50" height="26" rx="5" fill={ringCellFill(rank, chunk, value)} stroke={ringCellStroke(rank, chunk, value)} />
              <text x={85 + chunk * 60} y={424 + rank * 30} text-anchor="middle" class="small">{value ?? '·'}</text>
            {/each}
          {/each}
          <text x="150" y="548" text-anchor="middle" class="result">{ring.operation === 'complete' ? `2 × (4 − 1) = ${COMM_RING_TOTAL_STEPS} ${t('rounds', '轮')}` : ring.operation === 'inputs' ? t('Each row is one local tensor.', '每行是一份本地张量。') : ring.operation === 'reduce-scatter' ? t('4 arrivals · old + incoming = new', '到 4 块 · 原值 + 来块 = 新值') : t('4 arrivals · no addition', '到 4 块 · 不再相加')}</text>
          <text x="150" y="573" text-anchor="middle" class="result">{ring.operation === 'complete' ? `${COMM_RING_TOTAL_STEPS} × S/4 = ${COMM_RING_PER_RANK_SEND_TENSORS}S ${t('sent per GPU', '每卡发送')}` : ring.operation === 'reduce-scatter' && ring.round === COMM_RING_PHASE_STEPS ? t('GPU 0/1/2/3 hold B/C/D/A = 10', 'GPU 0/1/2/3 留下 B/C/D/A = 10') : ring.operation === 'all-gather' ? t('Only reduced chunks · old partials stay', '只跟踪归约块 · 旧部分和不复制') : t('Non-empty cells are current holders.', '非空格是当前持有者。')}</text>
          <text x="150" y="603" text-anchor="middle" class="small"><tspan fill="var(--accent)">■</tspan> {t('new holder', '本轮新持有者')}   <tspan fill="var(--gen)">■</tspan> {t('fully reduced', '已完成归约')}</text>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Teaching ring; payload only, not a time forecast.', '教学 Ring；只算张量载荷，不预测耗时。')}</text>
      {:else if step === 6}
        <text x={phone ? 18 : 36} y="30" class="title">{t('A slower link delays later rounds', '一条链路变慢，后面的轮次就要等')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t('topology = GPU link map · same Ring and S', '拓扑 = GPU 链路图 · 两边的 Ring、S 和 6 轮相同')}</text>
        {#if !phone}
          {#each [35, 375] as x, i}
            <g opacity={i === 0 ? 1 : phase >= 1 ? 1 : 0}>
              <rect x={x} y="78" width="310" height="112" rx="12" fill="var(--bg)" stroke="var(--line)" />
              <text x={x + 18} y="99" class="small strong">{i === 0 ? t('BASELINE RING', '对照 Ring') : t('ROUND 2 · EDGE 1→2 +d', '第 2 轮 · 边 1→2 +d')}</text>
              <line x1={x + 79} y1="124" x2={x + 145} y2="124" stroke="var(--accent)" stroke-width="3" />
              <line x1={x + 167} y1="138" x2={x + 167} y2="155" stroke={i === 1 && phase >= 2 ? 'var(--gen)' : 'var(--accent)'} stroke-width={i === 1 && phase >= 2 ? 5 : 3} />
              <line x1={x + 145} y1="169" x2={x + 79} y2="169" stroke="var(--accent)" stroke-width="3" />
              <line x1={x + 35} y1="155" x2={x + 35} y2="138" stroke="var(--accent)" stroke-width="3" />
              <rect x={x + 35} y="110" width="44" height="28" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <rect x={x + 145} y="110" width="44" height="28" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <rect x={x + 145} y="155" width="44" height="28" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <rect x={x + 35} y="155" width="44" height="28" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={x + 57} y="129" text-anchor="middle" class="small">0</text>
              <text x={x + 167} y="129" text-anchor="middle" class="small">1</text>
              <text x={x + 167} y="174" text-anchor="middle" class="small">2</text>
              <text x={x + 57} y="174" text-anchor="middle" class="small">3</text>
              <text x={x + 240} y="187" text-anchor="middle" class="small">0→1→2→3→0</text>
            </g>
          {/each}
          <text x="360" y="211" text-anchor="middle" class="small" opacity={phase >= 1 ? 1 : 0}>Step 6 · Reduce-Scatter round 2 · A · GPU 1 → GPU 2 · 3 + 3 = 6</text>
          <g transform="translate(0,150)">
          <rect x="35" y="82" width="650" height="120" rx="13" fill="var(--bg)" stroke="var(--line)" />
          <text x="55" y="108" class="small strong">{t('baseline · each dependent round takes t', '对照路径 · 每段相关轮次都花 t')}</text>
          {#each [55, 145, 235, 325, 415, 505] as x, i}
            <rect x={x} y="126" width="80" height="36" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={x + 40} y="150" text-anchor="middle" class="small">{i + 1} · t</text>
          {/each}
          <text x="360" y="185" text-anchor="middle" class="result">{t('dependent chain', '这条相关链')} = 6t</text>

          <g opacity={phase >= 1 ? 1 : 0}>
            <rect x="35" y="218" width="650" height="132" rx="13" fill="var(--bg)" stroke="var(--line)" />
            <text x="55" y="244" class="small strong">{t('change one link · round 2 takes t + d', '只改变一条链路 · 第 2 轮花 t + d')}</text>
          </g>
          {#each [{ x: 55, w: 80, time: 't' }, { x: 145, w: 140, time: 't+d' }, { x: 295, w: 80, time: 't' }, { x: 385, w: 80, time: 't' }, { x: 475, w: 80, time: 't' }, { x: 565, w: 80, time: 't' }] as round, i}
            <g opacity={phase >= (i === 0 ? 1 : i === 1 ? 2 : 3) ? 1 : 0}>
              <rect x={round.x} y="260" width={round.w} height="36" rx="7" fill={i === 1 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={i === 1 ? 'var(--gen)' : 'var(--accent)'} />
              <text x={round.x + round.w / 2} y="284" text-anchor="middle" class="small">{i + 1} · {round.time}</text>
            </g>
          {/each}
          <g opacity={phase >= 3 ? 1 : 0}>
            <text x="360" y="310" text-anchor="middle" class="result">5t + (t+d) = 6t+d · {t('extra wait', '多等')} = d</text>
            <text x="360" y="340" text-anchor="middle" class="small"><tspan fill="var(--accent)">■</tspan> {t('unchanged rounds', '未改变的轮次')}   <tspan fill="var(--gen)">■</tspan> {t('slower transfer; later rounds shift right', '变慢的传送；后续轮次向右推迟')}</text>
          </g>
          </g>
        {:else}
          {#each [15, 155] as x, i}
            <g opacity={i === 0 ? 1 : phase >= 1 ? 1 : 0}>
              <rect x={x} y="78" width="130" height="112" rx="11" fill="var(--bg)" stroke="var(--line)" />
              <text x={x + 10} y="96" class="small strong">{i === 0 ? t('SAME RING', '相同 Ring') : t('edge 1→2 +d', '边 1→2 +d')}</text>
              <line x1={x + 44} y1="121" x2={x + 75} y2="121" stroke="var(--accent)" stroke-width="2" />
              <line x1={x + 99} y1="132" x2={x + 99} y2="150" stroke={i === 1 && phase >= 2 ? 'var(--gen)' : 'var(--accent)'} stroke-width={i === 1 && phase >= 2 ? 4 : 2} />
              <line x1={x + 75} y1="172" x2={x + 44} y2="172" stroke="var(--accent)" stroke-width="2" />
              <line x1={x + 20} y1="150" x2={x + 20} y2="132" stroke="var(--accent)" stroke-width="2" />
              <rect x={x + 20} y="110" width="24" height="22" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
              <rect x={x + 75} y="110" width="24" height="22" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
              <rect x={x + 75} y="150" width="24" height="22" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
              <rect x={x + 20} y="150" width="24" height="22" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={x + 32} y="125" text-anchor="middle" class="small">0</text>
              <text x={x + 87} y="125" text-anchor="middle" class="small">1</text>
              <text x={x + 87} y="165" text-anchor="middle" class="small">2</text>
              <text x={x + 32} y="165" text-anchor="middle" class="small">3</text>
              <text x={x + 65} y="187" text-anchor="middle" class="small">0→1→2→3→0</text>
            </g>
          {/each}
          <text x="150" y="211" text-anchor="middle" class="small" opacity={phase >= 1 ? 1 : 0}>Reduce-Scatter round 2 · A · 1→2 · 3+3=6</text>
          <g transform="translate(0,150)">
          <rect x="18" y="78" width="264" height="137" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="102" text-anchor="middle" class="small strong">{t('baseline · every round t', '对照路径 · 每轮都花 t')}</text>
          {#each [25, 61, 97, 133, 169, 205] as x, i}
            <rect x={x} y="119" width="30" height="37" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={x + 15} y="142" text-anchor="middle" class="small">{i + 1}</text>
          {/each}
          <text x="150" y="180" text-anchor="middle" class="small">{t('each block = t', '每一格 = t')}</text>
          <text x="150" y="202" text-anchor="middle" class="result">{t('chain', '相关链')} = 6t</text>

          <g opacity={phase >= 1 ? 1 : 0}>
            <rect x="18" y="229" width="264" height="157" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="150" y="253" text-anchor="middle" class="small strong">{t('round 2 now takes t + d', '第 2 轮现在花 t + d')}</text>
          </g>
          {#each [{ x: 25, w: 30 }, { x: 61, w: 75 }, { x: 142, w: 30 }, { x: 178, w: 30 }, { x: 214, w: 30 }, { x: 250, w: 30 }] as round, i}
            <g opacity={phase >= (i === 0 ? 1 : i === 1 ? 2 : 3) ? 1 : 0}>
              <rect x={round.x} y="270" width={round.w} height="38" rx="6" fill={i === 1 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={i === 1 ? 'var(--gen)' : 'var(--accent)'} />
              <text x={round.x + round.w / 2} y="294" text-anchor="middle" class="small">{i + 1}</text>
            </g>
          {/each}
          <g opacity={phase >= 3 ? 1 : 0}>
            <text x="150" y="331" text-anchor="middle" class="small">{t('orange adds d; later rounds shift', '橙色多花 d；后续轮次推迟')}</text>
            <text x="150" y="357" text-anchor="middle" class="result">5t + (t+d) = 6t+d</text>
            <text x="150" y="379" text-anchor="middle" class="small">{t('extra wait = d', '多等的时间 = d')}</text>
            <text x="150" y="420" text-anchor="middle" class="small">{t('same 6 rounds and tensor S', '两边都是同样的 6 轮和张量 S')}</text>
            <text x="150" y="448" text-anchor="middle" class="small">{t('only the transfer path changes', '只改变传输路径')}</text>
          </g>
          </g>
        {/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Next: how does a request reach a ready worker?' : 'Next: how does a request reach a ready service worker?', phone ? '下一章：请求怎样到达就绪的 worker？' : '下一章：请求怎样到达就绪的服务 worker？')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Simplified dependency model, not an NCCL timing forecast.', '简化的相关链模型，不是 NCCL 耗时预测。')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .viz :global(.tag) { font-size: 11px; }
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label { font-size: 13px; fill: var(--fg); }
  .section { font-family: var(--mono); font-size: 17px; font-weight: 700; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .total { font-family: var(--mono); font-size: 18px; font-weight: 700; fill: var(--fg); }
  .tensor { font-family: var(--mono); font-size: 18px; font-weight: 700; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 15px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .section, .total, .tensor { font-size: 15px; }
    .result { font-size: 13px; }
  }
</style>
