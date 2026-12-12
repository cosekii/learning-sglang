<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { SNAP_BENCH_REQUESTS, SNAP_SPIKE_GB, SNAP_BASELINE_GB, SNAP_GPU_NAME, SNAP_TIMELINE_PEAK_GB, SNAP_DUMP_PATH, SNAP_DUMP_DIRECTORY, SNAP_DUMP_FILENAME, SNAP_DUMP_RANK, SNAP_DUMP_PID, SNAP_OPT_BLOCK_MB, SNAP_BLOCK_STAY_GB, SNAP_BLOCK_START_GB, SNAP_BLOCK_THIRD_GB, SNAP_BLOCK_STEP3_GB, SNAP_BLOCK_STEP4_GB, SNAP_DRIFT_PER_STEP_GB, SNAP_OPT_ALLOC_MIB, SNAP_OPT_ALLOC_MB, SNAP_FSDP2_EXPANDABLE_PR, SNAP_FSDP2_EXPANDABLE_SETTING, SNAP_RECLAIM_MAX_RETRIES, SNAP_RECLAIM_RETRY_GIB, SNAP_RECLAIM_ATTEMPTS, SNAP_RECLAIM_SCALE_GIB, SNAP_RECLAIM_EVERY_S, SNAP_RECLAIM_EVERY_REQUESTS, SNAP_MEM_FRAC_LLM, SNAP_MEM_FRAC_VLM, SNAP_MEM_FRAC_LOW, SNAP_REQS_PER_WORKER_RULE } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: `Five hundred requests end; allocated returns to ${SNAP_BASELINE_GB} GB. Without reclaim, reserved keeps growing.`,
    captionZh: `${SNAP_BENCH_REQUESTS} 条请求结束，allocated 回到 ${SNAP_BASELINE_GB} GB。不回收，reserved 一直涨。`,
  }, {
    caption: 'memory_summary and snapshots each see one process. list_gpu_processes lists the whole rank.',
    captionZh: 'memory_summary 和快照都只看一个进程。list_gpu_processes 列出整卡进程。',
  }, {
    caption: 'Record before big allocations. Each process finishes queued GPU work, dumps one pickle, and memory_viz draws the views.',
    captionZh: '大块分配前先开录像。各进程等 GPU 排队工作完成，再存 pickle 给 memory_viz。',
  }, {
    caption: `The timeline peaks near ${SNAP_TIMELINE_PEAK_GB} GB. One spike's stack names FSDP forward.`,
    captionZh: `时间线最高约 ${SNAP_TIMELINE_PEAK_GB} GB。一个尖峰的调用栈指向 FSDP forward。`,
  }, {
    caption: `A ${SNAP_OPT_BLOCK_MB} MB optimizer-state record climbs across three snapshots. The piling fragments are the leak.`,
    captionZh: `${SNAP_OPT_BLOCK_MB} MB 优化器状态记录在快照里升高。下面的碎片就是泄露。`,
  }, {
    caption: "This case's inspected fragments carry creation stacks. They point to the fast image processor.",
    captionZh: '本例检查的碎片留有创建调用栈，指向 fast tokenizer 的图像处理。',
  }, {
    caption: 'FSDP2 all-gather needs a large temporary block. Expandable segments grow an existing segment when scattered holes cannot fit it.',
    captionZh: 'FSDP2 要一整块临时空间，零散白洞放不下。expandable segments 把已有段接长。',
  }, {
    caption: `Cleanup retries after freeing ${SNAP_RECLAIM_RETRY_GIB} GiB or more. It stops below that, or after ${SNAP_RECLAIM_MAX_RETRIES} tries.`,
    captionZh: `释放至少 ${SNAP_RECLAIM_RETRY_GIB} GiB 就再试。不到就停，最多 ${SNAP_RECLAIM_MAX_RETRIES} 次。`,
  }, {
    caption: 'The scheduler reclaims periodically or at rollout end, not at sleep. Lower the KV budget for images.',
    captionZh: 'scheduler 定期或在 rollout 结束时回收，不在 sleep 时。图像处理不归 KV 预算管，预算调低。',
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
  const PHASE_COUNTS = [5, 5, 5, 5, 4, 5, 5, 6, 7];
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
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? [590, 670, 360, 340, 340, 340, 360, 720, 730][step] : [460, 430, 450, 460, 480, 470, 500, 480, 480][step]);
  // Step 1 chart: GB on the rank, 120..190 GB over y 90..300 (desktop) or a vertical-scale phone chart.
  const gy = (gb: number) => 300 - ((gb - 120) / 70) * 210;
  const gyp = (gb: number) => 430 - ((gb - 120) / 70) * 330;
  // Step 5 address bar: 7.0..10.0 GB inside a 190 px panel bar (desktop) or 240 px (phone).
  const ax = (gb: number, x0: number) => x0 + ((gb - 7.0) / 3.0) * 190;
  const blockW = (SNAP_OPT_BLOCK_MB / 1024 / 3.0) * 190;
  // Step 4: a schematic Active Memory Timeline; only the reported peak and producer are claims.
  const timelinePoints = [
    { x: 0, gb: 2 }, { x: 0.07, gb: 3 }, { x: 0.14, gb: 10 }, { x: 0.2, gb: 4 },
    { x: 0.29, gb: 13 }, { x: 0.36, gb: 5 }, { x: 0.45, gb: 11 }, { x: 0.52, gb: 6 },
    { x: 0.6, gb: 16 }, { x: 0.67, gb: 7 }, { x: 0.75, gb: 12 }, { x: 0.82, gb: 8 },
    { x: 0.88, gb: SNAP_TIMELINE_PEAK_GB }, { x: 0.94, gb: 9 }, { x: 1, gb: 14 },
  ];
  const selectedSpike = { x: 0.6, gb: 16 };
  const wholePeak = { x: 0.88, gb: SNAP_TIMELINE_PEAK_GB };
  const tx = (x: number) => (phone ? 26 : 50) + x * (phone ? 248 : 350);
  const ty = (gb: number) => (phone ? 150 : 280) - (gb / SNAP_TIMELINE_PEAK_GB) * (phone ? 70 : 170);
  const timelinePath = $derived(timelinePoints.map((p, i) => `${i === 0 ? 'M' : 'L'} ${tx(p.x)} ${ty(p.gb)}`).join(' '));
  // Step 8: one constructed record per attempt; the same reserved bar shrinks after cleanup.
  const retryX = (i: number) => phone ? 20 : 30 + i * 340;
  const retryY = (i: number) => phone ? 146 + i * 194 : 126;
  const retryW = $derived(phone ? 260 : 320);
  const retryInnerW = $derived(phone ? 220 : 280);
  const retryBarW = (gb: number) => (gb / SNAP_RECLAIM_SCALE_GIB) * retryInnerW;
  // Step 7: the same schematic allocator record in both panels; widths are not byte measurements.
  const expandBlocks = [{ x: 8, w: 34 }, { x: 56, w: 34 }, { x: 104, w: 30 }];
  const expandHoles = [{ x: 42, w: 14 }, { x: 90, w: 14 }, { x: 134, w: 46 }];
  const expandPanels = $derived([0, 1].map((i) => {
    const x = phone ? 18 + i * 138 : 30 + i * 340;
    const y = phone ? 112 : 138;
    const scale = phone ? 88 / 180 : 1;
    const segX = x + (phone ? 8 : 20);
    const segY = y + (phone ? 28 : 42);
    const uX = segX + 55 * scale;
    const uY = segY + (phone ? 45 : 78);
    return {
      kind: i === 0 ? 'default' : 'expandable', x, y, scale, segX, segY, uX, uY,
      center: x + (phone ? 63 : 160),
      segW: phone ? 88 : 180,
      tailW: phone ? 22 : 50,
      uW: 70 * scale,
      uH: phone ? 22 : 34,
      uEndX: segX + 139 * scale,
      uEndY: segY + (phone ? 8 : 10),
    };
  }));
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <defs>
        <marker id="snap-arrow-blue" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" />
        </marker>
      </defs>
      {#if step === 0}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? 'One number does not come back' : 'Requests end; one number does not come back', '请求结束了，有个数却不回来')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'allocated = in use · reserved = pool total' : 'allocated = in use by tensors · reserved = held by the memory pool', phone ? 'allocated = 在用 · reserved = 池子总量' : 'allocated = tensor 正在用 · reserved = 显存池占着的总量')}</text>
        {#if !phone}
          {#if phase >= 1}
            <line x1="70" y1="90" x2="70" y2="300" stroke="var(--line)" stroke-width="2" />
            <line x1="70" y1="300" x2="690" y2="300" stroke="var(--line)" stroke-width="2" />
            <text x="62" y={gy(190) + 4} text-anchor="end" class="tiny">190</text>
            <text x="62" y={gy(SNAP_BASELINE_GB) + 4} text-anchor="end" class="tiny">{SNAP_BASELINE_GB}</text>
            <text x="62" y={gy(120) + 4} text-anchor="end" class="tiny">120</text>
            <text x="40" y="80" class="tiny">GB · {SNAP_GPU_NAME} rank</text>
            <text x="690" y="318" text-anchor="end" class="tiny">{t('time →', '时间 →')}</text>
            <line x1="70" y1={gy(SNAP_BASELINE_GB)} x2="690" y2={gy(SNAP_BASELINE_GB)} stroke="var(--line)" stroke-width="1.5" stroke-dasharray="5 4" />
            <text x="686" y={gy(SNAP_BASELINE_GB) - 6} text-anchor="end" class="tiny">{SNAP_BASELINE_GB} GB · {t('before the burst', '请求来之前')}</text>
            <line x1="90" y1="345" x2="114" y2="345" stroke="var(--accent)" stroke-width="3" />
            <text x="122" y="349" class="small">allocated</text>
            <line x1="330" y1="345" x2="354" y2="345" stroke="var(--gen)" stroke-width="3" />
            <text x="362" y="349" class="small">reserved</text>
          {/if}
          {#if phase >= 2}
            <path d="M 70 {gy(SNAP_BASELINE_GB)} L 200 {gy(SNAP_BASELINE_GB)} L 300 {gy(SNAP_BASELINE_GB + SNAP_SPIKE_GB)}" fill="none" stroke="var(--accent)" stroke-width="3" />
            <path d="M 70 {gy(SNAP_BASELINE_GB)} L 200 {gy(SNAP_BASELINE_GB)} L 300 {gy(SNAP_BASELINE_GB + SNAP_SPIKE_GB)}" fill="none" stroke="var(--gen)" stroke-width="3" />
            <text x="300" y={gy(SNAP_BASELINE_GB + SNAP_SPIKE_GB) - 10} text-anchor="middle" class="small strong">+{SNAP_SPIKE_GB} GB</text>
            <text x="300" y={gy(SNAP_BASELINE_GB + SNAP_SPIKE_GB) + 16} text-anchor="middle" class="tiny">{SNAP_BENCH_REQUESTS} {t('image requests at once', '条带图请求同时到')}</text>
          {/if}
          {#if phase >= 3}
            <path d="M 300 {gy(SNAP_BASELINE_GB + SNAP_SPIKE_GB)} L 500 {gy(SNAP_BASELINE_GB)}" fill="none" stroke="var(--accent)" stroke-width="3" />
            <line x1="90" y1="377" x2="114" y2="377" stroke="var(--accent)" stroke-width="3" />
            <text x="122" y="381" class="small">{t('all requests done · allocated back ✓', '请求全部结束 · allocated 回来 ✓')}</text>
          {/if}
          {#if phase >= 4}
            <path d="M 300 {gy(SNAP_BASELINE_GB + SNAP_SPIKE_GB)} L 500 {gy(SNAP_BASELINE_GB)}" fill="none" stroke="var(--gen)" stroke-width="3" />
            <line x1="90" y1="403" x2="114" y2="403" stroke="var(--gen)" stroke-width="3" />
            <text x="122" y="407" class="small">{t('reclaim every 1 s · reserved back ✓', '每秒回收 · reserved 也回来 ✓')}</text>
            <path d="M 300 {gy(SNAP_BASELINE_GB + SNAP_SPIKE_GB)} L 500 {gy(SNAP_BASELINE_GB + SNAP_SPIKE_GB - 8)} L 660 {gy(SNAP_BASELINE_GB + SNAP_SPIKE_GB + 10)}" fill="none" stroke="var(--gen)" stroke-width="3" stroke-dasharray="7 5" />
            <line x1="330" y1="403" x2="354" y2="403" stroke="var(--gen)" stroke-width="3" stroke-dasharray="7 5" />
            <text x="362" y="407" class="small strong">{t('no reclaim · reserved keeps climbing', '不回收 · reserved 一直涨')}</text>
            <text x="360" y="285" text-anchor="middle" class="small strong">{t('Who holds the extra reserved? The totals cannot say.', '多出的 reserved 被谁占着？总数说不出来。')}</text>
            <text x="360" y="432" text-anchor="middle" class="small">{t('separate multi-turn case · fragments → OOM (allocation fails)', '另一个 multi-turn 案例：碎片 → OOM（分配失败）')}</text>
          {/if}
        {:else}
          {#if phase >= 1}
            <line x1="52" y1="100" x2="52" y2="430" stroke="var(--line)" stroke-width="2" />
            <line x1="52" y1="430" x2="284" y2="430" stroke="var(--line)" stroke-width="2" />
            <text x="46" y={gyp(190) + 4} text-anchor="end" class="tiny">190</text>
            <text x="46" y={gyp(SNAP_BASELINE_GB) + 4} text-anchor="end" class="tiny">{SNAP_BASELINE_GB}</text>
            <text x="46" y={gyp(120) + 4} text-anchor="end" class="tiny">120</text>
            <text x="20" y="90" class="tiny">GB · {SNAP_GPU_NAME}</text>
            <line x1="52" y1={gyp(SNAP_BASELINE_GB)} x2="284" y2={gyp(SNAP_BASELINE_GB)} stroke="var(--line)" stroke-width="1.5" stroke-dasharray="5 4" />
            <rect x="60" y="452" width="12" height="12" rx="3" fill="var(--accent)" />
            <text x="78" y="463" class="small">allocated</text>
            <rect x="170" y="452" width="12" height="12" rx="3" fill="var(--gen)" />
            <text x="188" y="463" class="small">reserved</text>
          {/if}
          {#if phase >= 2}
            <path d="M 52 {gyp(SNAP_BASELINE_GB)} L 110 {gyp(SNAP_BASELINE_GB)} L 160 {gyp(SNAP_BASELINE_GB + SNAP_SPIKE_GB)}" fill="none" stroke="var(--accent)" stroke-width="3" />
            <path d="M 52 {gyp(SNAP_BASELINE_GB)} L 110 {gyp(SNAP_BASELINE_GB)} L 160 {gyp(SNAP_BASELINE_GB + SNAP_SPIKE_GB)}" fill="none" stroke="var(--gen)" stroke-width="3" />
            <text x="166" y={gyp(SNAP_BASELINE_GB + SNAP_SPIKE_GB) - 6} class="tiny">+{SNAP_SPIKE_GB} GB · {SNAP_BENCH_REQUESTS} {t('requests', '条请求')}</text>
          {/if}
          {#if phase >= 3}
            <path d="M 160 {gyp(SNAP_BASELINE_GB + SNAP_SPIKE_GB)} L 250 {gyp(SNAP_BASELINE_GB)}" fill="none" stroke="var(--accent)" stroke-width="3" />
            <text x="168" y={gyp(SNAP_BASELINE_GB + 10)} class="tiny">allocated ✓</text>
          {/if}
          {#if phase >= 4}
            <path d="M 160 {gyp(SNAP_BASELINE_GB + SNAP_SPIKE_GB)} L 250 {gyp(SNAP_BASELINE_GB)}" fill="none" stroke="var(--gen)" stroke-width="3" />
            <text x="252" y={gyp(SNAP_BASELINE_GB + 22)} class="tiny" text-anchor="end">{t('1 s reclaim ✓', '每秒回收 ✓')}</text>
            <path d="M 160 {gyp(SNAP_BASELINE_GB + SNAP_SPIKE_GB)} L 240 {gyp(SNAP_BASELINE_GB + SNAP_SPIKE_GB - 6)} L 278 {gyp(SNAP_BASELINE_GB + SNAP_SPIKE_GB + 8)}" fill="none" stroke="var(--gen)" stroke-width="3" stroke-dasharray="7 5" />
            <text x="168" y={gyp(SNAP_BASELINE_GB + SNAP_SPIKE_GB + 4)} class="tiny">{t('no reclaim · reserved ↑', '不回收 · reserved 一直涨')}</text>
            <text x="150" y="486" text-anchor="middle" class="small strong">{t('Who holds the extra reserved?', '多出的 reserved 被谁占着？')}</text>
            <text x="150" y="520" text-anchor="middle" class="tiny">{t('separate multi-turn case', '另一个 multi-turn 案例')}</text>
            <text x="150" y="542" text-anchor="middle" class="tiny">{t('fragments → OOM (allocation fails)', '碎片 → OOM（分配失败）')}</text>
          {/if}
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'One public B200 experiment, summarized.' : 'One public B200 experiment; the curves summarize its reported values.', '一次公开的 B200 实验；曲线是报告数值的概括。')}</text>
      {:else if step === 1}
        <text x={phone ? 18 : 36} y="30" class="title">{t('One process, or the whole rank', '一个进程，或整卡')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'process = a program of its own' : 'process = a program of its own; it cannot see another’s variables', phone ? '进程 = 各自独立的程序' : '进程 = 各自独立的程序，互相看不到变量')}</text>
        {#if !phone}
          {#if phase >= 1}
            <rect x="40" y="82" width="640" height="172" rx="13" fill="var(--bg)" stroke="var(--line)" />
            <text x="60" y="111" class="section">ONE GPU RANK · {t('one real RL setup', '一套真实 RL 配置')}</text>
            {#each [
              { x: 60, name: 'FSDP WORKER', nameZh: 'FSDP WORKER', note: 'training process', noteZh: '训练进程' },
              { x: 225, name: 'SCHEDULER', nameZh: 'SCHEDULER', note: 'holds most GPU memory', noteZh: '占最多显存' },
              { x: 390, name: 'TOKENIZER MGR', nameZh: 'TOKENIZER MGR', note: 'SGLang engine', noteZh: 'SGLang engine' },
              { x: 555, name: 'DETOKENIZER', nameZh: 'DETOKENIZER', note: 'SGLang engine', noteZh: 'SGLang engine' },
            ] as p}
              <rect x={p.x} y="128" width="125" height="104" rx="10" fill={p.name === 'SCHEDULER' ? 'var(--accent-soft)' : 'var(--panel)'} stroke={p.name === 'SCHEDULER' ? 'var(--accent)' : 'var(--line)'} />
              <text x={p.x + 62} y="160" text-anchor="middle" class="tiny strong">{t(p.name, p.nameZh)}</text>
              <text x={p.x + 62} y="190" text-anchor="middle" class="tiny">{t(p.note, p.noteZh)}</text>
              <text x={p.x + 62} y="212" text-anchor="middle" class="tiny">{t('one process', '一个进程')}</text>
            {/each}
          {/if}
          {#if phase >= 2}
            <rect x="218" y="121" width="139" height="118" rx="12" fill="none" stroke="var(--gen)" stroke-width="3" stroke-dasharray="8 5" data-tool="memory_summary" data-scope="scheduler" />
            <rect x="40" y="272" width="200" height="76" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="140" y="300" text-anchor="middle" class="small strong">memory_summary</text>
            <text x="140" y="326" text-anchor="middle" class="tiny">{t('one process · pool totals', '本进程 · 池子总数')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="53" y="121" width="139" height="118" rx="12" fill="none" stroke="var(--accent)" stroke-width="3" data-tool="_dump_snapshot" data-scope="worker" />
            <rect x="260" y="272" width="200" height="76" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="360" y="300" text-anchor="middle" class="small strong">_dump_snapshot</text>
            <text x="360" y="326" text-anchor="middle" class="tiny">{t('one process · tensor stacks', '本进程 · tensor 调用栈')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="40" y="82" width="640" height="172" rx="13" fill="none" stroke="var(--fg)" stroke-width="2" stroke-dasharray="2 5" data-tool="list_gpu_processes" data-scope="rank" />
            <rect x="480" y="272" width="200" height="76" rx="11" fill="var(--panel)" stroke="var(--fg)" />
            <text x="580" y="300" text-anchor="middle" class="small strong">list_gpu_processes</text>
            <text x="580" y="326" text-anchor="middle" class="tiny">{t('whole rank · process list', '整卡 · 进程名单')}</text>
            <text x="360" y="383" text-anchor="middle" class="result">{t('A worker snapshot never sees the scheduler’s tensors.', 'worker 快照看不到 scheduler 的 tensor。')}</text>
            <text x="360" y="407" text-anchor="middle" class="tiny">{t('call stack = the list of functions that created the tensor', '调用栈 = 创建这块 tensor 的函数名单')}</text>
          {/if}
        {:else}
          {#if phase >= 1}
            <rect x="20" y="76" width="260" height="260" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="150" y="103" text-anchor="middle" class="section">ONE RANK</text>
            {#each [
              { y: 118, name: 'FSDP WORKER', note: 'training', noteZh: '训练进程' },
              { y: 172, name: 'SCHEDULER', note: 'most memory', noteZh: '占最多显存' },
              { y: 226, name: 'TOKENIZER MGR', note: 'SGLang', noteZh: 'SGLang engine' },
              { y: 280, name: 'DETOKENIZER', note: 'SGLang', noteZh: 'SGLang engine' },
            ] as p}
              <rect x="35" y={p.y} width="230" height="46" rx="9" fill={p.name === 'SCHEDULER' ? 'var(--accent-soft)' : 'var(--panel)'} stroke={p.name === 'SCHEDULER' ? 'var(--accent)' : 'var(--line)'} />
              <text x="150" y={p.y + 20} text-anchor="middle" class="tiny strong">{p.name}</text>
              <text x="150" y={p.y + 38} text-anchor="middle" class="tiny">{t(p.note, p.noteZh)}</text>
            {/each}
          {/if}
          {#if phase >= 2}
            <rect x="31" y="168" width="238" height="54" rx="10" fill="none" stroke="var(--gen)" stroke-width="3" stroke-dasharray="8 5" data-tool="memory_summary" data-scope="scheduler" />
            <rect x="20" y="352" width="260" height="58" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="376" text-anchor="middle" class="small strong">memory_summary</text>
            <text x="150" y="398" text-anchor="middle" class="tiny">{t('one process · pool totals', '本进程 · 池子总数')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="31" y="114" width="238" height="54" rx="10" fill="none" stroke="var(--accent)" stroke-width="3" data-tool="_dump_snapshot" data-scope="worker" />
            <rect x="20" y="420" width="260" height="58" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="444" text-anchor="middle" class="small strong">_dump_snapshot</text>
            <text x="150" y="466" text-anchor="middle" class="tiny">{t('one process · tensor stacks', '本进程 · tensor 调用栈')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="20" y="76" width="260" height="260" rx="12" fill="none" stroke="var(--fg)" stroke-width="2" stroke-dasharray="2 5" data-tool="list_gpu_processes" data-scope="rank" />
            <rect x="20" y="488" width="260" height="58" rx="10" fill="var(--panel)" stroke="var(--fg)" />
            <text x="150" y="512" text-anchor="middle" class="small strong">list_gpu_processes</text>
            <text x="150" y="534" text-anchor="middle" class="tiny">{t('whole rank · process list', '整卡 · 进程名单')}</text>
            <text x="150" y="574" text-anchor="middle" class="small strong">{t('A worker snapshot never sees', 'worker 快照看不到')}</text>
            <text x="150" y="600" text-anchor="middle" class="small strong">{t('the scheduler’s tensors.', 'scheduler 的 tensor。')}</text>
            <text x="150" y="630" text-anchor="middle" class="tiny">{t('call stack = functions that created the tensor', '调用栈 = 创建 tensor 的函数名单')}</text>
          {/if}
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'worker and engine: different processes.' : 'verl’s FSDP worker starts the SGLang engine, so they live in different processes.', phone ? 'worker 和 engine 在不同进程。' : 'verl 的 FSDP worker 进程里启动 SGLang engine，两边不同进程。')}</text>
      {:else if step === 2}
        <g data-dump-flow data-sync={phase >= 3 ? 'done' : 'pending'} data-path={phase >= 3 ? SNAP_DUMP_PATH : ''} data-all-rank-sync={phase >= 4 ? 'todo' : 'not-shown'}></g>
        <text x={phone ? 18 : 36} y="30" class="title">{t('Record, run, dump: one process', '录像、照跑、存盘：一个进程')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'record early · late misses · sync ends queue' : 'the recorder watches new allocations after it starts', phone ? '早开录像 · 开晚会漏 · 同步等排队完成' : '录像机只盯开启后的新分配')}</text>
        {#if !phone}
          {#each [
            { title: 'RECORDER ON', titleZh: '开录像', code: '_record_memory_history', body: 'entries capped', bodyZh: '条数有上限', detail: 'new replaces oldest', detailZh: '新记录覆盖最旧', warn: 'stack cap if supported', warnZh: '栈深上限看版本', tone: 'orange' },
            { title: 'RUN', titleZh: '照跑', code: 'training as usual', body: 'new alloc / free logged', bodyZh: '每次创建、销毁都记一条', detail: 'history keeps recording', detailZh: '录像继续 · 旧记录会被覆盖', warn: 'more entries → larger file', warnZh: '保留条目越多，文件越大', tone: 'blue' },
            { title: 'DUMP', titleZh: '存盘', code: 'device.synchronize()', body: 'queued GPU work finishes', bodyZh: '先做完排队 GPU 工作', detail: '_dump_snapshot → pickle', detailZh: '_dump_snapshot → pickle', warn: 'then save this moment', warnZh: '再存下这个时刻', tone: 'blue' },
            { title: 'VIEW', titleZh: '看图', code: 'memory_viz', body: 'upload pickles → timeline', bodyZh: '上传 pickle → timeline', detail: 'allocator state', detailZh: 'allocator state', warn: '= used blocks + free holes', warnZh: '= 已用块＋空闲洞', tone: 'blue' },
          ] as card, i}
            {@const x = 30 + i * 175}
            {#if phase > i}
              {#if i > 0}<line x1={x - 22} y1="76" x2={x - 5} y2="76" stroke="var(--accent)" stroke-width="3" marker-end="url(#snap-arrow-blue)" />{/if}
              <rect x={x} y="90" width="155" height="150" rx="12" fill={card.tone === 'orange' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={card.tone === 'orange' ? 'var(--gen)' : 'var(--line)'} />
              <text x={x + 77} y="116" text-anchor="middle" class="small strong">{t(card.title, card.titleZh)}</text>
              <text x={x + 77} y="142" text-anchor="middle" class="tiny code">{card.code}</text>
              <text x={x + 77} y="168" text-anchor="middle" class="tiny">{t(card.body, card.bodyZh)}</text>
              <text x={x + 77} y="192" text-anchor="middle" class="tiny">{t(card.detail, card.detailZh)}</text>
              <text x={x + 77} y="216" text-anchor="middle" class="tiny">{t(card.warn, card.warnZh)}</text>
            {/if}
          {/each}
          {#if phase >= 1}
            <rect x="30" y="270" width="300" height="118" rx="12" fill="var(--panel)" stroke="var(--line)" data-timing-panel />
            <text x="46" y="292" class="tiny strong">{t('TIMING TRAP', '时机提醒')}</text>
            <g data-late-start-note>
              <text x="46" y={$lang === 'zh' ? 324 : 316} class="small strong">{t('Started late? Earlier creation stacks', '开晚会漏掉早建 tensor 的创建栈。')}</text>
              {#if $lang !== 'zh'}<text x="46" y="338" class="small strong">stay missing.</text>{/if}
            </g>
            <text x="46" y={$lang === 'zh' ? 354 : 366} class="tiny">{t('The caps limit file growth.', '上限管住文件增长。')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="345" y="270" width="330" height="144" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" data-dump-receipt-panel />
            <text x="360" y="292" class="tiny strong">{t('one pickle = Python data file · constructed', '一份 pickle = Python 数据文件 · 构造名')}</text>
            <text x="360" y="314" class="tiny">{t('sync: finish this device’s queued work before this dump', '同步：先做完本设备排队工作，再存这个时刻')}</text>
            <text x="360" y="338" class="tiny code" data-dump-path={SNAP_DUMP_PATH}>{SNAP_DUMP_PATH}</text>
            <text x="360" y="360" class="tiny">rank {SNAP_DUMP_RANK} = {t('GPU worker id', 'GPU worker 编号')} · pid {SNAP_DUMP_PID} = {t('process id', '进程编号')}</text>
            {#if phase >= 4}
              <text x="360" y="380" class="tiny strong">{t('same folder does not prove same time', '同目录不代表同一时刻')}</text>
              <text x="360" y="400" class="tiny strong">{t('all-rank sync: not done', '全 rank 同步：未做')}</text>
            {/if}
          {/if}
        {:else}
          {#each [
            { title: 'RECORD', titleZh: '开录像', code: '_record_memory_history', body: 'latest · old replaced', bodyZh: '留最新 · 覆盖最旧', tone: 'orange' },
            { title: 'RUN', titleZh: '照跑', code: 'training as usual', body: 'new alloc / free logged', bodyZh: '新创建、销毁都记', tone: 'blue' },
            { title: 'DUMP', titleZh: '存盘', code: 'device.synchronize()', body: '→ _dump_snapshot', bodyZh: '→ _dump_snapshot', tone: 'blue' },
            { title: 'VIEW', titleZh: '看图', code: 'memory_viz', body: 'upload pickles', bodyZh: '上传 pickle', tone: 'blue' },
          ] as card, i}
            {@const x = i % 2 === 0 ? 15 : 155}
            {@const y = 70 + Math.floor(i / 2) * 76}
            {#if phase > i}
              <rect x={x} y={y} width="130" height="64" rx="10" fill={card.tone === 'orange' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={card.tone === 'orange' ? 'var(--gen)' : 'var(--line)'} />
              <text x={x + 65} y={y + 18} text-anchor="middle" class="tiny strong">{i + 1} · {t(card.title, card.titleZh)}</text>
              <text x={x + 65} y={y + 36} text-anchor="middle" class="tiny code">{card.code}</text>
              <text x={x + 65} y={y + 54} text-anchor="middle" class="tiny">{t(card.body, card.bodyZh)}</text>
            {/if}
          {/each}
          {#if phase >= 3}
            <rect x="15" y="224" width="270" height="114" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="27" y="240" class="tiny strong">{t('one pickle = Python data file · constructed', '一份 pickle = Python 数据文件 · 构造名')}</text>
            <g data-dump-path={SNAP_DUMP_PATH}>
              <text x="27" y="258" class="tiny code">{SNAP_DUMP_DIRECTORY}/</text>
              <text x="27" y="276" class="tiny code">{SNAP_DUMP_FILENAME}</text>
            </g>
            <text x="27" y="294" class="tiny">rank {SNAP_DUMP_RANK} = {t('GPU worker id', 'GPU worker 编号')} · pid {SNAP_DUMP_PID} = {t('process id', '进程编号')}</text>
            {#if phase >= 4}
              <text x="27" y="312" class="tiny strong">{t('same folder does not prove same time', '同目录不代表同一时刻')}</text>
              <text x="27" y="330" class="tiny strong">{t('all-rank sync: not done', '全 rank 同步：未做')}</text>
            {/if}
          {/if}
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'PR 3099 · constructed filename.' : 'PR 3099 helper; filename values are constructed.', phone ? 'PR 3099；文件名各值都是构造例。' : 'PR 3099 辅助代码；文件名各值都是构造例。')}</text>
      {:else if step === 3}
        <g data-timeline-inspection data-peak={phase >= 2 ? SNAP_TIMELINE_PEAK_GB : 0} data-selected={phase >= 3 ? 'one spike' : 'none'} data-work={phase >= 4 ? 'FSDP forward' : '?'}></g>
        <text x={phone ? 18 : 36} y="30" class="title">{t('From the peak to one spike', '从最高点看到一个尖峰')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'timeline = live memory over time' : 'Active Memory Timeline = live memory over time', phone ? '时间线 = 存活 tensor 随时间的变化' : 'Active Memory Timeline = 存活 tensor 随时间的变化')}</text>
        {#if phase >= 1}
          <rect x={phone ? 20 : 30} y={phone ? 58 : 80} width={phone ? 260 : 390} height={phone ? 120 : 250} rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 34 : 50} y={phone ? 76 : 106} class="small strong">ACTIVE MEMORY TIMELINE</text>
          <line x1={tx(0)} y1={ty(0)} x2={tx(1)} y2={ty(0)} stroke="var(--line)" stroke-width="2" />
          <line x1={tx(0)} y1={ty(0)} x2={tx(0)} y2={ty(SNAP_TIMELINE_PEAK_GB)} stroke="var(--line)" stroke-width="2" />
          <text x={tx(0) - 6} y={ty(0) + 4} text-anchor="end" class="tiny">0</text>
          <text x={tx(0) - 6} y={ty(SNAP_TIMELINE_PEAK_GB) + 4} text-anchor="end" class="tiny">{SNAP_TIMELINE_PEAK_GB}</text>
          <text x={tx(0)} y={ty(SNAP_TIMELINE_PEAK_GB) + (phone ? 20 : 28)} class="tiny">GB</text>
          <path d={timelinePath} fill="none" stroke="var(--accent)" stroke-width="3" />
          <text x={tx(1)} y={ty(0) + (phone ? 20 : 25)} text-anchor="end" class="tiny">{t('recorded time →', '记录时间 →')}</text>
          {#if !phone}<text x={tx(0) + 12} y={ty(0) + 42} class="tiny">{t('active = tensors alive now', 'active = 此刻存活的 tensor')}</text>{/if}
        {/if}
        {#if phase >= 2}
          <line x1={tx(0)} y1={ty(SNAP_TIMELINE_PEAK_GB)} x2={tx(1)} y2={ty(SNAP_TIMELINE_PEAK_GB)} stroke="var(--gen)" stroke-width="1.5" stroke-dasharray="5 4" />
          <circle cx={tx(wholePeak.x)} cy={ty(wholePeak.gb)} r="10" fill="none" stroke="var(--gen)" stroke-width="3" data-timeline-peak-marker />
          <text x={tx(1) - 4} y={ty(SNAP_TIMELINE_PEAK_GB) + 24} text-anchor="end" class="tiny strong">{t(`whole peak ≈ ${SNAP_TIMELINE_PEAK_GB} GB`, `全图最高 ≈ ${SNAP_TIMELINE_PEAK_GB} GB`)}</text>
        {/if}
        {#if phase >= 3}
          <circle cx={tx(selectedSpike.x)} cy={ty(selectedSpike.gb)} r="13" fill="var(--gen-soft)" stroke="var(--gen)" stroke-width="3" data-timeline-selected-marker />
          {#if !phone}<line x1={tx(selectedSpike.x) + 14} y1={ty(selectedSpike.gb)} x2="440" y2={ty(selectedSpike.gb)} stroke="var(--gen)" stroke-width="2" />{/if}
          <rect x={phone ? 20 : 445} y={phone ? 190 : 80} width={phone ? 260 : 245} height={phone ? 110 : 250} rx="12" fill="var(--panel)" stroke="var(--gen)" />
          <text x={phone ? 34 : 462} y={phone ? 208 : 108} class="small strong">{t('ZOOMED SPIKE', '放大一个尖峰')}</text>
          <text x={phone ? 34 : 462} y={phone ? 226 : 144} class="tiny">{t(phone ? 'selected: one spike · a temporary rise' : 'selected: one spike', phone ? '选中：一个尖峰 · 暂时升高' : '选中：一个尖峰')}</text>
          <text x={phone ? 34 : 462} y={phone ? 244 : 176} class="tiny">work: <tspan class="strong" data-timeline-work>{phase >= 4 ? 'FSDP forward' : '?'}</tspan></text>
          <text x={phone ? 34 : 462} y={phone ? 260 : 206} class="tiny">{phase >= 4 ? t('source: its recorded stack', '来源：它记录的调用栈') : t('next: read its stack', '接着：读它的调用栈')}</text>
          {#if !phone}<text x="462" y="248" class="tiny">{t('spike = a temporary rise', '尖峰 = 暂时升高')}</text>{/if}
          <text x={phone ? 34 : 462} y={phone ? 292 : 278} class="tiny">{t(`this spike ≠ the ${SNAP_TIMELINE_PEAK_GB} GB peak`, `这个尖峰 ≠ ${SNAP_TIMELINE_PEAK_GB} GB 最高点`)}</text>
          {#if phase >= 4}
            <text x={phone ? 34 : 462} y={phone ? 276 : 306} class="tiny">{t('forward = the model computes a batch', 'forward = 模型计算一批数据')}</text>
          {/if}
        {/if}
        {#if phase >= 4}
          {#if phone}
            <text x="150" y="312" text-anchor="middle" class="small strong">{t('What changes between training steps?', '不同训练步之间，什么变了？')}</text>
          {:else}
            <text x="360" y="382" text-anchor="middle" class="small strong">{t('One spike names one moment. What changes between training steps?', '一个尖峰说清一个时刻。不同训练步之间，什么变了？')}</text>
          {/if}
        {/if}
        {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('The selected spike is illustrative; the article does not publish the deeper frames.', '选中的尖峰是示意；原文未公开更深的调用栈。')}</text>{/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? '25 GB reported; shape schematic; deeper frames withheld.' : `Reported peak ≈${SNAP_TIMELINE_PEAK_GB} GB; the timeline shape is a schematic summary.`, phone ? '25 GB 有报告；形状为示意；更深调用栈未公开。' : `最高点约 ${SNAP_TIMELINE_PEAK_GB} GB 来自报告；曲线形状是示意。`)}</text>
      {:else if step === 4}
        <text x={phone ? 18 : 36} y="30" class="title">{t('One optimizer-state record climbs', '同用途记录，每步位置更高')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'matched records ≠ the same block' : 'same purpose + size match records, not one surviving block', phone ? '对应记录 ≠ 同一块' : '颜色、大小帮助对应记录，不证明是不是同一块')}</text>
        {#if !phone}
          {#each [
            { tag: 'TRAINING STEP 2 END', tagZh: '训练第 2 步结束', b: SNAP_BLOCK_START_GB, frag: 1 },
            { tag: 'TRAINING STEP 3 END', tagZh: '训练第 3 步结束', b: SNAP_BLOCK_STEP3_GB, frag: 2 },
            { tag: 'TRAINING STEP 4 END', tagZh: '训练第 4 步结束', b: SNAP_BLOCK_STEP4_GB, frag: 3 },
          ] as panel, i}
            {@const x = 30 + i * 235}
            {@const aX = ax(SNAP_BLOCK_STAY_GB, x + 12)}
            {@const bX = ax(panel.b, x + 12)}
            {#if phase > i}
              <rect x={x} y="82" width="215" height="180" rx="12" fill="var(--bg)" stroke="var(--line)" />
              <text x={x + 107} y="109" text-anchor="middle" class="small strong">{t(panel.tag, panel.tagZh)}</text>
              <text x={x + 12} y="130" class="tiny">7.0 GB</text>
              <text x={x + 203} y="130" text-anchor="end" class="tiny">10.0</text>
              <rect x={x + 12} y="136" width="191" height="86" rx="6" fill="var(--panel)" stroke="var(--line)" />
              <rect x={aX} y="142" width={blockW} height="20" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={aX + blockW + 5} y="157" class="tiny">A · {SNAP_OPT_BLOCK_MB} MB @ {SNAP_BLOCK_STAY_GB}</text>
              <rect x={bX} y="168" width={blockW} height="20" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
              {#if bX + blockW + 90 < x + 203}
                 <text x={bX + blockW + 5} y="183" class="tiny">B · {SNAP_OPT_BLOCK_MB} MB @ {i === 2 ? `>${panel.b}` : panel.b}</text>
               {:else}
                 <text x={bX - 5} y="183" text-anchor="end" class="tiny">B · {SNAP_OPT_BLOCK_MB} MB @ {i === 2 ? `>${panel.b}` : panel.b}</text>
              {/if}
              {#each Array(panel.frag * 3) as _, f}
                <rect x={x + 20 + f * 18} y={196 + (f % 2) * 10} width="9" height="8" rx="2" fill="var(--muted)" opacity="0.55" />
              {/each}
              <text x={x + 107} y="246" text-anchor="middle" class="tiny strong">{i === 0 ? t('two matched records among fragments', '碎片中间有两条对应记录') : t(i === 1 ? `B climbed +${SNAP_DRIFT_PER_STEP_GB.toFixed(1)} GB since last step` : `B climbed >${SNAP_DRIFT_PER_STEP_GB.toFixed(1)} GB since last step`, i === 1 ? `B 比上一步又高了 ${SNAP_DRIFT_PER_STEP_GB.toFixed(1)} GB` : `B 比上一步又高了超过 ${SNAP_DRIFT_PER_STEP_GB.toFixed(1)} GB`)}</text>
            {/if}
          {/each}
          {#if phase >= 3}
            <rect x="30" y="284" width="685" height="100" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" data-snapshot-match="cross-snapshot-records" />
            <text x="372" y="317" text-anchor="middle" class="result">A / B = {t('optimizer state · saved update numbers · Ch. 8', '优化器状态 · 训练保存的更新数值 · 第 8 章')}</text>
            <text x="372" y="346" text-anchor="middle" class="small">{t('matched 512 MB records, not proof one block survived or rebuilt', '对应 512 MB 记录，不证明同一块活着或每步重建')}</text>
            <text x="372" y="370" text-anchor="middle" class="small strong">{t('B rises as unfreed fragments pile up below = the leak', 'B 升高时，下面未释放的碎片也在增多 = 泄露')}</text>
          {/if}
        {:else}
          {#each [
            { tag: 'STEP 2 END', tagZh: '第 2 步末', b: SNAP_BLOCK_START_GB, frag: 1 },
            { tag: 'STEP 3 END', tagZh: '第 3 步末', b: SNAP_BLOCK_STEP3_GB, frag: 2 },
            { tag: 'STEP 4 END', tagZh: '第 4 步末', b: SNAP_BLOCK_STEP4_GB, frag: 3 },
          ] as panel, i}
            {@const x = 10 + i * 95}
            {#if phase > i}
              <rect x={x} y="76" width="85" height="120" rx="10" fill="var(--bg)" stroke="var(--line)" />
              <text x={x + 42} y="94" text-anchor="middle" class="tiny strong">{t(panel.tag, panel.tagZh)}</text>
              <text x={x + 8} y="109" class="tiny">7.0</text>
              <text x={x + 77} y="109" text-anchor="end" class="tiny">10.0</text>
              <rect x={x + 8} y="116" width="69" height="34" rx="4" fill="var(--panel)" stroke="var(--line)" />
              <rect x={x + 8 + ((SNAP_BLOCK_STAY_GB - 7.0) / 3.0) * 69} y="121" width="12" height="24" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
              {#each Array(panel.frag * 4) as _, f}
                <rect x={x + 20 + f * 5} y={125 + (f % 2) * 10} width="4" height="5" rx="1" fill="var(--muted)" opacity="0.55" />
              {/each}
              <rect x={x + 8 + ((panel.b - 7.0) / 3.0) * 69} y="121" width="12" height="24" rx="3" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x={x + 42} y="166" text-anchor="middle" class="tiny">A {SNAP_BLOCK_STAY_GB}</text>
              <text x={x + 42} y="183" text-anchor="middle" class="tiny">B {i === 2 ? `>${panel.b}` : panel.b}{i === 1 ? ` · +${SNAP_DRIFT_PER_STEP_GB.toFixed(1)}` : i === 2 ? ` · >${SNAP_DRIFT_PER_STEP_GB.toFixed(1)}` : ''}</text>
            {/if}
          {/each}
          {#if phase >= 3}
            <rect x="20" y="208" width="260" height="88" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" data-snapshot-match="cross-snapshot-records" />
            <text x="150" y="224" text-anchor="middle" class="small strong">A / B = {t('512 MB optimizer state', '512 MB 优化器状态')}</text>
            <text x="150" y="246" text-anchor="middle" class="tiny">{t('saved update numbers · matched records', '训练保存的更新数值 · 对应记录')}</text>
            <text x="150" y="268" text-anchor="middle" class="tiny">{t('not proof one block survived or rebuilt', '不能证明同一块活着或每步重建')}</text>
            <text x="150" y="290" text-anchor="middle" class="small strong">{t('B rises as fragments pile up = the leak', 'B 升高时，碎片也在增多 = 泄露')}</text>
          {/if}
        {/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? `Training step 2: third ${SNAP_OPT_BLOCK_MB} MB @ ${SNAP_BLOCK_THIRD_GB} GB, omitted` : `Training step 2 held a third ${SNAP_OPT_BLOCK_MB} MB block at ${SNAP_BLOCK_THIRD_GB} GB, not drawn.`, phone ? `训练第 2 步：第三块 ${SNAP_OPT_BLOCK_MB} MB @ ${SNAP_BLOCK_THIRD_GB} GB，未画出` : `训练第 2 步还有第三个 ${SNAP_OPT_BLOCK_MB} MB 块在 ${SNAP_BLOCK_THIRD_GB} GB，未画出。`)}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Three real snapshots; reported addresses.' : 'Three real snapshots from one VLM RL run; addresses as reported.', '一次 VLM RL 运行的三份真实快照；地址按报告。')}</text>
      {:else if step === 5}
        <text x={phone ? 18 : 36} y="30" class="title">{t('The stack names the owner', '调用栈说出主人是谁')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'image processor = picture → tensors' : 'image processor = the code that turns a picture into tensors', 'image processor = 把图片变成 tensor 的代码')}</text>
        {#if !phone}
          {#if phase >= 1}
            <rect x="30" y="82" width="310" height="180" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="185" y="110" text-anchor="middle" class="small strong">ALLOCATOR STATE</text>
            <rect x="50" y="128" width="270" height="40" rx="6" fill="var(--panel)" stroke="var(--line)" />
            {#each [
              { x: 54, w: 52, c: 'var(--accent)' }, { x: 116, w: 34, c: 'var(--gen)' }, { x: 180, w: 58, c: 'var(--accent)' }, { x: 262, w: 24, c: 'var(--gen)' },
            ] as b}
              <rect x={b.x} y="133" width={b.w} height="30" rx="4" fill={b.c} opacity="0.75" />
            {/each}
            <rect x="108" y="133" width="6" height="30" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="2 2" />
            <rect x="152" y="133" width="26" height="30" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="2 2" />
            <rect x="240" y="133" width="20" height="30" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="2 2" />
            <rect x="288" y="133" width="26" height="30" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="2 2" />
            <rect x="50" y="182" width="12" height="12" rx="3" fill="var(--accent)" opacity="0.75" />
            <text x="68" y="193" class="tiny">allocated</text>
            <rect x="150" y="182" width="12" height="12" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="2 2" />
            <text x="168" y="193" class="tiny">reserved, {t('not allocated', '没被占用')}</text>
            <text x="185" y="228" text-anchor="middle" class="tiny">{t('one reserved segment; the white holes stay empty', '一个 reserved 段；白洞一直空着')}</text>
            <text x="185" y="248" text-anchor="middle" class="tiny">{t('more, smaller holes = harder to fit a big block', '白洞越碎，大块越难放进去')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="360" y="82" width="330" height="180" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="525" y="110" text-anchor="middle" class="small strong">{t('ONE FRAGMENT’S STACK', '一块碎片的调用栈')}</text>
            {#each [
              { fn: 'preprocess', file: 'image_processing_qwen2_vl_fast.py' },
              { fn: 'process_mm_data', file: 'base_processor.py' },
              { fn: 'generate_request', file: 'tokenizer_manager.py' },
            ] as frame, i}
              {#if phase >= 3 || i < phase - 1}
                <rect x="380" y={126 + i * 40} width="290" height="32" rx="7" fill="var(--panel)" stroke="var(--line)" />
                <text x="390" y={147 + i * 40} class="tiny code">{frame.fn}</text>
                <text x="660" y={147 + i * 40} text-anchor="end" class="tiny">{frame.file}</text>
              {/if}
            {/each}
          {/if}
          {#if phase >= 3}
            <rect x="360" y="284" width="330" height="100" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" data-optimizer-holder="adam-single-record" />
            <text x="525" y="314" text-anchor="middle" class="small strong">{t('owner: the fast tokenizer’s image processor', '主人：fast tokenizer 的图像处理')}</text>
            <text x="525" y="340" text-anchor="middle" class="small">{t('fix: upgrade SGLang · leak gone (verl PR 3183)', '修复：升级 SGLang 就不再漏（verl PR 3183）')}</text>
            {#if phase >= 4}
              <text x="525" y="361" text-anchor="middle" class="tiny">{t(`A @${SNAP_BLOCK_STAY_GB} across snapshots · B: ${SNAP_BLOCK_START_GB} → ${SNAP_BLOCK_STEP3_GB} → >${SNAP_BLOCK_STEP4_GB}`, `A 三份快照都在 ${SNAP_BLOCK_STAY_GB} · B：${SNAP_BLOCK_START_GB} → ${SNAP_BLOCK_STEP3_GB} → >${SNAP_BLOCK_STEP4_GB}`)}</text>
              <text x="525" y="378" text-anchor="middle" class="tiny">{t(`adam.py: ${SNAP_OPT_ALLOC_MIB} MiB ≈ ${SNAP_OPT_ALLOC_MB.toFixed(1)} MB · safe to keep`, `adam.py：${SNAP_OPT_ALLOC_MIB} MiB ≈ ${SNAP_OPT_ALLOC_MB.toFixed(1)} MB · 应该保留`)}</text>
            {/if}
          {/if}
          {#if phase >= 3}
            <text x="185" y="330" text-anchor="middle" class="small strong">{t('holes scattered = fragmentation → OOM', '白洞碎一地 = 碎片化 → OOM')}</text>
            <text x="185" y="360" text-anchor="middle" class="tiny">{t('free memory exists, but no big continuous piece', '总量够，却连不成一大块')}</text>
          {/if}
        {:else}
          {#if phase >= 1}
            <rect x="20" y="70" width="125" height="130" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="82" y="88" text-anchor="middle" class="tiny strong">ALLOCATOR STATE</text>
            <rect x="30" y="98" width="105" height="24" rx="4" fill="var(--panel)" stroke="var(--line)" />
            {#each [{ x: 34, w: 18, c: 'var(--accent)' }, { x: 58, w: 14, c: 'var(--gen)' }, { x: 82, w: 18, c: 'var(--accent)' }, { x: 106, w: 8, c: 'var(--gen)' }] as b}
              <rect x={b.x} y="102" width={b.w} height="16" rx="3" fill={b.c} opacity="0.75" />
            {/each}
            <rect x="53" y="102" width="4" height="16" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="2 2" />
            <rect x="74" y="102" width="6" height="16" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="2 2" />
            <rect x="101" y="102" width="4" height="16" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="2 2" />
            <rect x="30" y="132" width="10" height="10" rx="2" fill="var(--accent)" opacity="0.75" />
            <text x="46" y="141" class="tiny">allocated</text>
            <rect x="30" y="152" width="10" height="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="2 2" />
            <text x="46" y="161" class="tiny">reserved · {t('free', '空闲')}</text>
            <text x="82" y="178" text-anchor="middle" class="tiny">{t('holes: no big piece', '白洞：无大连续块')}</text>
            <text x="82" y="194" text-anchor="middle" class="tiny">→ OOM</text>
          {/if}
          {#if phase >= 2}
            <rect x="155" y="70" width="125" height="136" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="217" y="88" text-anchor="middle" class="tiny strong">{t('FRAGMENT STACK', '碎片调用栈')}</text>
            {#each [
              { fn: 'preprocess', fnY: 104, files: [{ text: 'image_processing_qwen2_', y: 120 }, { text: 'vl_fast.py', y: 136 }] },
              { fn: 'process_mm_data', fnY: 152, files: [{ text: 'base_processor.py', y: 168 }] },
              { fn: 'generate_request', fnY: 184, files: [{ text: 'tokenizer_manager.py', y: 200 }] },
            ] as frame, i}
              {#if phase >= 3 || i < phase - 1}
                <text x="165" y={frame.fnY} class="tiny code">{frame.fn}</text>
                {#each frame.files as file}<text x="165" y={file.y} class="tiny">{file.text}</text>{/each}
              {/if}
            {/each}
          {/if}
          {#if phase >= 3}
            <rect x="20" y="216" width="260" height="88" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" data-optimizer-holder="adam-single-record" />
            <text x="150" y="234" text-anchor="middle" class="small strong">{t('owner: fast tokenizer image processor', '主人：fast tokenizer 的图像处理')}</text>
            <text x="150" y="254" text-anchor="middle" class="small">{t('fix: upgrade SGLang (PR 3183)', '修复：升级 SGLang（verl PR 3183）')}</text>
            {#if phase >= 4}
              <text x="150" y="273" text-anchor="middle" class="tiny">{t(`A @${SNAP_BLOCK_STAY_GB} ×3 · B: ${SNAP_BLOCK_START_GB}→${SNAP_BLOCK_STEP3_GB}→>${SNAP_BLOCK_STEP4_GB}`, `A 三份都在 ${SNAP_BLOCK_STAY_GB} · B：${SNAP_BLOCK_START_GB}→${SNAP_BLOCK_STEP3_GB}→>${SNAP_BLOCK_STEP4_GB}`)}</text>
              <text x="150" y="292" text-anchor="middle" class="tiny">{t(`adam.py: ${SNAP_OPT_ALLOC_MIB} MiB ≈ ${SNAP_OPT_ALLOC_MB.toFixed(1)} MB · safe to keep`, `adam.py：${SNAP_OPT_ALLOC_MIB} MiB ≈ ${SNAP_OPT_ALLOC_MB.toFixed(1)} MB · 应该保留`)}</text>
            {/if}
          {/if}
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Stacks shortened; sizes stay exact.' : 'Stack frames shortened to three; the reported sizes stay exact.', '调用栈精简到三层；报告的尺寸照原样。')}</text>
      {:else if step === 6}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? 'FSDP2 OOM: grow one segment' : 'A separate FSDP2 OOM: grow one segment', '另一个 FSDP2 OOM：把已有段接长')}</text>
        {#if !phone}
          <text x="36" y="55" class="label">{t("segment = one continuous container · block = a tensor's space inside", 'segment = 一整块连续空间 · block = 里面放 tensor 的小块')}</text>
          <text x="36" y="82" class="tiny">{t('all-gather joins parameter shards into full layer U · Ch. 8 Step 4 · U size not reported', 'all-gather 把参数分片聚成完整一层 U · 第 8 章第 4 步 · U 的大小未公开')}</text>
        {:else}
          <text x="18" y="43" class="tiny">{t('segment = one continuous container', 'segment = 一整块连续空间')}</text>
          <text x="18" y="58" class="tiny">{t("block = a tensor's space inside", 'block = 里面放 tensor 的小块')}</text>
          <text x="18" y="76" class="tiny">{t('all-gather = shards → full layer U · Ch. 8 Step 4', 'all-gather = 分片 → 整层 U · 第 8 章第 4 步')}</text>
          <text x="18" y="91" class="tiny">{t('U size not reported', 'U 大小未公开')}</text>
        {/if}
        {#if phase >= 1}
          <rect x={phone ? 18 : 36} y={phone ? 96 : 100} width="10" height="10" rx="2" fill="var(--accent)" />
          <text x={phone ? 34 : 52} y={phone ? 105 : 109} class="tiny">{t(phone ? 'allocated' : 'allocated block', '已用块')}</text>
          <rect x={phone ? 94 : 180} y={phone ? 96 : 100} width="10" height="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="2 2" />
          <text x={phone ? 110 : 196} y={phone ? 105 : 109} class="tiny">{t(phone ? 'free' : 'free hole', '白洞')}</text>
          <rect x={phone ? 170 : 294} y={phone ? 96 : 100} width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" stroke-width="2" stroke-dasharray="5 3" data-u-swatch />
          <text x={phone ? 186 : 310} y={phone ? 105 : 109} class="tiny">{t(phone ? 'U' : 'temporary U', '临时 U')}</text>
          {#each expandPanels as p}
            <rect x={p.x} y={p.y} width={phone ? 126 : 320} height={phone ? 128 : 200} rx="12" fill="var(--bg)" stroke="var(--line)" data-expand-panel={p.kind} />
            <text x={p.center} y={p.y + (phone ? 16 : 22)} text-anchor="middle" class="small strong">{p.kind === 'default' ? t('DEFAULT', '默认') : (phone ? 'EXPANDABLE' : 'EXPANDABLE SEGMENTS')}</text>
            <rect x={p.segX} y={p.segY} width={p.kind === 'expandable' && phase >= 3 ? p.segW + p.tailW : p.segW} height={phone ? 36 : 54} rx="5" fill="var(--panel)" stroke="var(--line)" data-expand-segment={p.kind} data-width={p.kind === 'expandable' && phase >= 3 ? p.segW + p.tailW : p.segW} />
            {#each expandBlocks as b}
              <rect x={p.segX + b.x * p.scale} y={p.segY + (phone ? 4 : 5)} width={b.w * p.scale} height={phone ? 28 : 44} rx="3" fill="var(--accent)" opacity="0.78" />
            {/each}
            {#each expandHoles as h}
              <rect x={p.segX + h.x * p.scale} y={p.segY + (phone ? 4 : 5)} width={h.w * p.scale} height={phone ? 28 : 44} fill="var(--bg)" stroke="var(--line)" stroke-dasharray="2 2" data-expand-hole />
            {/each}
            {#if p.kind === 'expandable' && phase >= 3}
              <rect x={p.segX + p.segW} y={p.segY} width={p.tailW} height={phone ? 36 : 54} rx="5" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="2 2" data-expand-tail />
            {/if}
            <g data-expand-u={p.kind} data-state={p.kind === 'default' ? (phase >= 2 ? 'oom' : 'waiting') : (phase >= 3 ? 'allocated' : 'waiting')}
              transform={`translate(${p.kind === 'expandable' && phase >= 3 ? p.uEndX - p.uX : 0} ${p.kind === 'expandable' && phase >= 3 ? p.uEndY - p.uY : 0})`} style="transition: transform 600ms">
              <rect x={p.uX} y={p.uY} width={p.uW} height={p.uH} rx="5" fill={p.kind === 'expandable' && phase >= 3 ? 'var(--gen)' : 'var(--gen-soft)'} stroke="var(--gen)" stroke-width="2" stroke-dasharray={p.kind === 'expandable' && phase >= 3 ? undefined : '5 3'} />
              <text x={p.uX + p.uW / 2} y={p.uY + (phone ? 16 : 23)} text-anchor="middle" class="small strong">U</text>
            </g>
            {#if p.kind === 'default' && phase >= 2}
              <text x={p.center} y={p.y + (phone ? 102 : 170)} text-anchor="middle" class="tiny">{t(phone ? 'no fit → new segment' : 'No hole fits U → request a new segment', phone ? '放不下 → 新段' : '白洞都放不下 U → 申请新段')}</text>
              <text x={p.center} y={p.y + (phone ? 120 : 190)} text-anchor="middle" class="tiny strong">{t(phone ? 'reported OOM' : 'reported FSDP2 case: OOM', phone ? '报告：OOM' : '报告的 FSDP2 案例：OOM')}</text>
            {:else if p.kind === 'expandable' && phase >= 3}
              <text x={p.center} y={p.y + (phone ? 102 : 170)} text-anchor="middle" class="tiny">{t(phone ? 'added free space' : 'segment grows = added free space', phone ? '接长 = 新增空位' : '接长 = 新增空位')}</text>
              <text x={p.center} y={p.y + (phone ? 120 : 190)} text-anchor="middle" class="tiny">{t(phone ? 'U fits · no new segment' : 'U fits; no new segment in this path', phone ? 'U 放得下 · 不申请新段' : 'U 放得下 · 这条路径不申请新段')}</text>
            {/if}
          {/each}
        {/if}
        {#if phase >= 4}
          <rect x={phone ? 20 : 30} y={phone ? 252 : 370} width={phone ? 260 : 660} height={phone ? 56 : 82} rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 28 : 48} y={phone ? 272 : 398} class="pt">·</text>
          <text x={phone ? 38 : 58} y={phone ? 272 : 398} class={phone ? 'tiny' : 'small'}>{t(phone ? "Separate case ≠ Step 6 leak" : "This is a separate FSDP2 case, not Step 6's live-tensor leak.", phone ? '另一个案例 ≠ 第 6 步泄露' : '另一个 FSDP2 案例，不是第 6 步的泄露。')}</text>
          <text x={phone ? 28 : 48} y={phone ? 294 : 428} class="pt">·</text>
          <text x={phone ? 38 : 58} y={phone ? 294 : 428} class={phone ? 'tiny' : 'small'}>{t(phone ? 'Unused blocks → cleanup next' : 'Unused pool blocks still need cleanup; the next step decides when to retry.', phone ? '空闲块 → 下一步清理' : '空闲块仍要清理；下一步看何时重试。')}</text>
        {/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? `verl PR ${SNAP_FSDP2_EXPANDABLE_PR} · ${SNAP_FSDP2_EXPANDABLE_SETTING}` : `verl PR ${SNAP_FSDP2_EXPANDABLE_PR} · torch.cuda.memory._set_allocator_settings("${SNAP_FSDP2_EXPANDABLE_SETTING}")`, phone ? `verl PR ${SNAP_FSDP2_EXPANDABLE_PR} · ${SNAP_FSDP2_EXPANDABLE_SETTING}` : `verl PR ${SNAP_FSDP2_EXPANDABLE_PR} · torch.cuda.memory._set_allocator_settings("${SNAP_FSDP2_EXPANDABLE_SETTING}")`)}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Schematic; no sizes published.' : 'Schematic layout; U and segment sizes were not reported.', phone ? '布局为示意；大小均未公开。' : '布局为示意；U 和段的大小均未公开。')}</text>
      {:else if step === 7}
        <text x={phone ? 18 : 36} y="30" class="title">{t('Retry while cleanup frees enough', '腾出够多，就再清理一次')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'one attempt: gc.collect → empty_cache → sync' : 'one attempt = gc.collect → empty_cache → synchronize', phone ? '一次：gc.collect → empty_cache → 同步' : '一次清理 = gc.collect → empty_cache → synchronize')}</text>
        {#if !phone}
          <text x="36" y="78" class="tiny">{t('gc.collect frees unreachable Python objects · empty_cache returns unused pool blocks to the driver', 'gc.collect 释放不再用到的 Python 对象 · empty_cache 把空闲池块还给驱动')}</text>
          <text x="36" y="100" class="tiny">{t(`synchronize waits for GPU work · 1 GiB = 1,024³ bytes · max ${SNAP_RECLAIM_MAX_RETRIES} attempts · earlier GB = article units`, `同步 = 等 GPU 做完 · 1 GiB = 1,024³ 字节 · 最多 ${SNAP_RECLAIM_MAX_RETRIES} 次 · 前文 GB 照原文`)}</text>
        {:else}
          <text x="18" y="76" class="tiny">{t('gc.collect = free unreachable Python objects', 'gc.collect = 释放不再用到的对象')}</text>
          <text x="18" y="96" class="tiny">{t('empty_cache = return unused pool blocks to driver', 'empty_cache = 把空闲池块还给驱动')}</text>
          <text x="18" y="116" class="tiny">{t(`sync = wait for GPU work · max ${SNAP_RECLAIM_MAX_RETRIES} attempts`, `同步 = 等 GPU 做完 · 最多 ${SNAP_RECLAIM_MAX_RETRIES} 次`)}</text>
          <text x="18" y="136" class="tiny">{t('1 GiB = 1,024³ B · earlier GB = article units', '1 GiB = 1,024³ 字节 · GB 照原文')}</text>
        {/if}
        {#each SNAP_RECLAIM_ATTEMPTS as attempt, i}
          {@const complete = phase >= i * 2 + 2}
          {@const current = complete ? attempt.after : attempt.before}
          {@const decision = complete ? (attempt.freed >= SNAP_RECLAIM_RETRY_GIB && i + 1 < SNAP_RECLAIM_MAX_RETRIES ? 'retry' : 'stop') : 'measuring'}
          {#if phase >= i * 2 + 1}
            <g data-reclaim-attempt={i + 1} data-reserved={current.toFixed(1)} data-freed={complete ? attempt.freed.toFixed(1) : '?'} data-decision={decision}>
              <rect x={retryX(i)} y={retryY(i)} width={retryW} height="180" rx="12" fill="var(--bg)" stroke={complete ? 'var(--accent)' : 'var(--line)'} />
              <text x={retryX(i) + 20} y={retryY(i) + 30} class="small strong">{t(`ATTEMPT ${i + 1} / ${SNAP_RECLAIM_MAX_RETRIES}`, `第 ${i + 1} 次 / 最多 ${SNAP_RECLAIM_MAX_RETRIES} 次`)}</text>
              <rect x={retryX(i) + 20} y={retryY(i) + 45} width="10" height="10" rx="2" fill="var(--gen)" />
              <text x={retryX(i) + 38} y={retryY(i) + 55} class="tiny">{complete ? t('after' , '清理后') : t('before', '清理前')}: reserved {current.toFixed(1)} GiB</text>
              <rect x={retryX(i) + 20} y={retryY(i) + 68} width={retryInnerW} height="24" rx="5" fill="var(--panel)" stroke="var(--line)" />
              <rect x={retryX(i) + 20} y={retryY(i) + 68} width={retryBarW(current)} height="24" rx="5" fill="var(--gen)" data-reclaim-reserved-bar />
              <text x={retryX(i) + 20} y={retryY(i) + 106} class="tiny">0</text>
              <text x={retryX(i) + 20 + retryInnerW} y={retryY(i) + 106} text-anchor="end" class="tiny">{SNAP_RECLAIM_SCALE_GIB.toFixed(1)} GiB</text>
              {#if complete}
                <text x={retryX(i) + 20} y={retryY(i) + 140} class="small">{attempt.before.toFixed(1)} − {attempt.after.toFixed(1)} = {attempt.freed.toFixed(1)} GiB {t('freed', '释放')}</text>
                <rect x={retryX(i) + 20} y={retryY(i) + 158} width="10" height="10" rx="2" fill="var(--accent)" />
                <text x={retryX(i) + 38} y={retryY(i) + 168} class="small strong" fill="var(--accent)">{attempt.freed.toFixed(1)} {attempt.freed >= SNAP_RECLAIM_RETRY_GIB ? '≥' : '<'} {SNAP_RECLAIM_RETRY_GIB} GiB → {decision === 'retry' ? t('RETRY', '再试') : t('STOP', '停止')}</text>
              {:else}
                <text x={retryX(i) + 20} y={retryY(i) + 140} class="small">{t('freed = before − after', '释放量 = 清理前 − 清理后')}</text>
                <text x={retryX(i) + 20} y={retryY(i) + 168} class="tiny">{t('clean, synchronize, then measure', '清理、同步，再量一次')}</text>
              {/if}
            </g>
          {/if}
        {/each}
        {#if phase >= 5}
          <rect x={phone ? 20 : 30} y={phone ? 544 : 350} width={phone ? 260 : 660} height={phone ? 110 : 82} rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={W / 2} y={phone ? 574 : 380} text-anchor="middle" class="result">{t(`2 attempts in this example · cap = ${SNAP_RECLAIM_MAX_RETRIES}`, `这个例子试了 2 次 · 上限 ${SNAP_RECLAIM_MAX_RETRIES} 次`)}</text>
          <text x={W / 2} y={phone ? 608 : 410} text-anchor="middle" class="small strong">{t('Who should run cleanup, and when?', '该由谁清理，在什么时刻？')}</text>
          {#if phone}<text x={W / 2} y="636" text-anchor="middle" class="tiny">{t('Next: the right process and moment', '下一步：对的进程和时机')}</text>{/if}
        {/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Separate workaround, not Step 6’s PR 3183 root fix.' : 'Separate cleanup workaround, not Step 6’s PR 3183 root fix.', '另一项回收办法，不是第 6 步 PR 3183 的根治。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Constructed values; rule and cap: verl PR 3136.' : 'Constructed GiB values; the retry rule and attempt cap come from verl PR 3136.', phone ? '数值为构造；规则和上限来自 verl PR 3136。' : '数值为构造；重试规则和次数上限来自 verl PR 3136。')}</text>
      {:else if step === 8}
        <text x={phone ? 18 : 36} y="30" class="title">{t('Reclaim at the right moment', '在对的时刻回收')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t('mem-fraction-static = the KV budget from Ch. 2', 'mem-fraction-static = 第 2 章的 KV 预算')}</text>
        {#if !phone}
          {#if phase >= 1}
            <rect x="40" y="76" width="200" height="78" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="140" y="102" text-anchor="middle" class="small strong">ROLLOUT · {t('running', '进行中')}</text>
            <text x="140" y="128" text-anchor="middle" class="tiny">{t('image requests come and go', '带图请求来来去去')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="260" y="76" width="200" height="78" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" data-reclaim="scheduler-periodic" />
            <text x="360" y="100" text-anchor="middle" class="small strong">SCHEDULER · {t('periodic', '定期')}</text>
            <text x="360" y="122" text-anchor="middle" class="tiny">gc.collect + empty_cache</text>
            <text x="360" y="142" text-anchor="middle" class="tiny">{t(`every ${SNAP_RECLAIM_EVERY_S} s or ${SNAP_RECLAIM_EVERY_REQUESTS} requests`, `每 ${SNAP_RECLAIM_EVERY_S} 秒或 ${SNAP_RECLAIM_EVERY_REQUESTS} 个请求`)}</text>
          {/if}
          {#if phase >= 3}
            <rect x="480" y="76" width="200" height="78" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" data-reclaim="rollout-end" />
            <text x="580" y="100" text-anchor="middle" class="small strong">SCHEDULER · {t('rollout end', 'rollout 结束')}</text>
            <text x="580" y="122" text-anchor="middle" class="tiny">{t('same two calls', '同样两个调用')}</text>
            <text x="580" y="142" text-anchor="middle" class="tiny">{t('after the last request', '最后一个请求结束后')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="40" y="176" width="640" height="70" rx="11" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="6 4" data-reclaim="sleep-wake" />
            <text x="360" y="202" text-anchor="middle" class="small strong">✗ FSDP → sleep / wake_up · PR 3136</text>
            <text x="360" y="228" text-anchor="middle" class="tiny">{t('wrong caller and moment · pool swapped · rollout fragments unreachable', '调用进程和时机都错 · 显存池已换 · 收不到 rollout 碎片')}</text>
          {/if}
          {#if phase >= 5}
            <rect x="40" y="268" width="640" height="96" rx="11" fill="var(--panel)" stroke="var(--line)" />
            <text x="360" y="298" text-anchor="middle" class="result">mem-fraction-static · LLM {SNAP_MEM_FRAC_LLM} → VLM {SNAP_MEM_FRAC_VLM}{t(` (even ${SNAP_MEM_FRAC_LOW})`, `（甚至 ${SNAP_MEM_FRAC_LOW}）`)}</text>
            <text x="360" y="326" text-anchor="middle" class="small">{t('the image processor’s memory is outside that budget', '图像处理的显存不归这个预算管')}</text>
            <text x="360" y="350" text-anchor="middle" class="tiny">{t(`requests per worker = batch × group ÷ workers < ${SNAP_REQS_PER_WORKER_RULE}: KV space is not tight`, `每 worker 请求 = batch × group ÷ worker 数 < ${SNAP_REQS_PER_WORKER_RULE}：KV 空间不紧张`)}</text>
          {/if}
          {#if phase >= 6}
            <text x="360" y="406" text-anchor="middle" class="result">{t('Cause found. How is the fix handed over for review?', '原因找到了。修改怎样交给别人复现、评审？')}</text>
            <text x="360" y="438" text-anchor="middle" class="small">{t('Next chapter: reproduce, locate, minimal change, review', '下一章：复现、定位、最小修改、评审')}</text>
          {/if}
        {:else}
          {#if phase >= 1}
            <rect x="20" y="76" width="260" height="58" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="100" text-anchor="middle" class="small strong">ROLLOUT · {t('running', '进行中')}</text>
            <text x="150" y="122" text-anchor="middle" class="tiny">{t('image requests come and go', '带图请求来来去去')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="20" y="150" width="260" height="82" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" data-reclaim="scheduler-periodic" />
            <text x="150" y="174" text-anchor="middle" class="small strong">SCHEDULER · {t('periodic', '定期')}</text>
            <text x="150" y="198" text-anchor="middle" class="tiny">gc.collect + empty_cache</text>
            <text x="150" y="220" text-anchor="middle" class="tiny">{t(`every ${SNAP_RECLAIM_EVERY_S} s or ${SNAP_RECLAIM_EVERY_REQUESTS} requests`, `每 ${SNAP_RECLAIM_EVERY_S} 秒或 ${SNAP_RECLAIM_EVERY_REQUESTS} 个请求`)}</text>
          {/if}
          {#if phase >= 3}
            <rect x="20" y="248" width="260" height="82" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" data-reclaim="rollout-end" />
            <text x="150" y="272" text-anchor="middle" class="small strong">SCHEDULER · {t('rollout end', 'rollout 结束')}</text>
            <text x="150" y="296" text-anchor="middle" class="tiny">{t('same two calls', '同样两个调用')}</text>
            <text x="150" y="318" text-anchor="middle" class="tiny">{t('after the last request', '最后一个请求结束后')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="20" y="346" width="260" height="92" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="6 4" data-reclaim="sleep-wake" />
            <text x="150" y="372" text-anchor="middle" class="small strong">✗ FSDP → sleep / wake_up</text>
            <text x="150" y="398" text-anchor="middle" class="tiny">{t('wrong caller and moment · pool swapped', '进程和时机都错 · 显存池已换')}</text>
            <text x="150" y="420" text-anchor="middle" class="tiny">{t('rollout fragments unreachable (PR 3136)', '收不到 rollout 碎片（PR 3136）')}</text>
          {/if}
          {#if phase >= 5}
            <rect x="20" y="454" width="260" height="116" rx="10" fill="var(--panel)" stroke="var(--line)" />
            <text x="150" y="482" text-anchor="middle" class="small strong">mem-fraction-static</text>
            <text x="150" y="508" text-anchor="middle" class="small">LLM {SNAP_MEM_FRAC_LLM} → VLM {SNAP_MEM_FRAC_VLM}（{SNAP_MEM_FRAC_LOW}）</text>
            <text x="150" y="534" text-anchor="middle" class="tiny">{t('image processor memory is outside it', '图像处理不归它管')}</text>
            <text x="150" y="556" text-anchor="middle" class="tiny">{t(`reqs/worker < ${SNAP_REQS_PER_WORKER_RULE}: KV not tight`, `每 worker 请求 < ${SNAP_REQS_PER_WORKER_RULE}：KV 不紧张`)}</text>
          {/if}
          {#if phase >= 6}
            <text x="150" y="610" text-anchor="middle" class="small strong">{t('Cause found. How is the fix', '原因找到了。修改怎样')}</text>
            <text x="150" y="636" text-anchor="middle" class="small strong">{t('handed over for review?', '交给别人复现、评审？')}</text>
            <text x="150" y="668" text-anchor="middle" class="tiny">{t('Next chapter: reproduce → minimal change → review', '下一章：复现 → 最小修改 → 评审')}</text>
          {/if}
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Every-second reclaim hurts serving; RL can do it.' : 'Reclaiming every second hurts online serving; periodic reclaim fits RL for now.', '每秒回收太伤线上 serving；定期回收目前只适合 RL。')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label { font-size: 13px; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .tiny { font-size: 11px; fill: var(--fg); }
  .section { font-family: var(--mono); font-size: 16px; font-weight: 700; fill: var(--fg); }
  .code { font-family: var(--mono); }
  .strong { font-weight: 650; }
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .tiny { font-size: 10px; }
    .section { font-size: 14px; }
    .result { font-size: 12px; }
  }
</style>
