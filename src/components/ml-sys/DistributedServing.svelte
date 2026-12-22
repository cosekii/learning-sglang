<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { DYNAMO_LOG_READY_US, DYNAMO_LOG_HTTP_US, DYNAMO_READY_TO_HTTP_US, DYNAMO_HTTP_PORT, DYNAMO_VERSION_SHORT, DYNAMO_GUIDE_SGLANG_VERSION, DYNAMO_NUM_NODES, DYNAMO_DIST_INIT_PORT, DYNAMO_TP_SIZE, DYNAMO_TP_PER_NODE, DYNAMO_TP_RANKS_BY_NODE, DYNAMO_SMOKE_MAX_TOKENS, DEMO_REQUEST_SENT_MS, DEMO_FIRST_TOKEN_MS, DEMO_LAST_TOKEN_MS, DEMO_TTFT_MS, DEMO_ITL_GAPS_MS, DEMO_ITL_TOTAL_MS, DEMO_E2E_MS } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const seconds = (us: number) => (us / 1_000_000).toFixed(6);
  const steps = [{
    caption: `The public log waits ${(DYNAMO_LOG_READY_US / 1_000_000).toFixed(2)} s for SGLang readiness. HTTP starts ${(DYNAMO_READY_TO_HTTP_US / 1_000_000).toFixed(2)} s later, after the worker is ready.`,
    captionZh: `公开日志里，SGLang 就绪等了 ${(DYNAMO_LOG_READY_US / 1_000_000).toFixed(2)} 秒。HTTP 又过 ${(DYNAMO_READY_TO_HTTP_US / 1_000_000).toFixed(2)} 秒才启动。`,
  }, {
    caption: 'Check the entrance, then ask one question. A returned answer shows the model ran once.',
    captionZh: '先查入口，再问一个问题。有回答就说明模型跑了一次。',
  }, {
    caption: 'If startup fails, match the error to its layer. Fix that layer before changing the service setup.',
    captionZh: '启动失败时，先按报错找层。先修那层，再改服务配置。',
  }, {
    caption: 'The public config gives both nodes one model and meeting address. Only node 0 accepts HTTP; node 1 uses in=none.',
    captionZh: '两节点共用模型和会合地址。0 号接 HTTP；1 号写 in=none。',
  }, {
    caption: `TP splits one model's math across ${DYNAMO_TP_SIZE} workers. This config places ${DYNAMO_TP_PER_NODE} workers on each node.`,
    captionZh: `TP 把同一模型的计算分给 ${DYNAMO_TP_SIZE} 个 worker。每节点 ${DYNAMO_TP_PER_NODE} 个。`,
  }, {
    caption: `Each node waits for its ${DYNAMO_TP_PER_NODE} local workers. If readiness never arrives, inspect the SGLang worker logs.`,
    captionZh: `每个节点先等本机 ${DYNAMO_TP_PER_NODE} 个 worker。没等到就绪，就查 SGLang worker 日志。`,
  }, {
    caption: 'Stream:true returns answer pieces as SSE deltas. The cap still limits generation to 8 tokens.',
    captionZh: 'stream:true 让回答按 SSE delta 逐段返回。最多仍生成 8 个 token。',
  }, {
    caption: "Name Step 7's request rid=r0. Watch its last answer piece, t0, come home.",
    captionZh: '把第 7 步的请求叫 rid=r0。看它的最后回答片段 t0 返回客户端。',
  }, {
    caption: 'For this streaming request, TTFT ends when delta 1 arrives. Add three later gaps to get E2E.',
    captionZh: '这条流式请求收到第 1 个 delta，TTFT 就结束。再加 3 段间隔，就是 E2E。',
  }, {
    caption: 'A verification record lists what ran and what stayed unchecked. One returned stream proves neither quality nor speed.',
    captionZh: '验证记录写清跑过什么、没查什么。一条返回流不能证明质量或速度。',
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
  const PHASE_COUNTS = [4, 3, 4, 3, 3, 5, 4, 7, 6, 5];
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
  const tokenTimes = DEMO_ITL_GAPS_MS.reduce((times, gap) => [...times, times[times.length - 1] + gap], [DEMO_FIRST_TOKEN_MS]);
  const arrivalIndex = $derived(Math.min(Math.max(phase - 1, 0), 3));
  const arrivalTop = $derived(['DELTA 1 ARRIVES', 'DELTA 2 ARRIVES', 'DELTA 3 ARRIVES', 'LAST DELTA ARRIVES'][arrivalIndex]);
  const arrivalTopZh = $derived(['收到第 1 个 delta', '收到第 2 个 delta', '收到第 3 个 delta', '收到末个 delta'][arrivalIndex]);
  const gapsSoFar = $derived(DEMO_ITL_GAPS_MS.slice(0, arrivalIndex).reduce((sum, gap) => sum + gap, 0));
  const cur = $derived(steps[step]);
  const REQUEST_FLOW = [
    { owner: 'HTTP', state: 'accepted' },
    { owner: 'RANK 0', state: 'running' },
    { owner: 'TP WORKERS', state: 'running' },
    { owner: 'TP WORKERS', state: 'token' },
    { owner: 'RANK 0', state: 'token' },
    { owner: 'HTTP', state: 'delta' },
    { owner: 'CLIENT', state: 'done' },
  ];
  const requestFlow = $derived(REQUEST_FLOW[Math.min(phase, REQUEST_FLOW.length - 1)]);
  const W = $derived(phone ? 300 : 720), H = $derived(phone ? (step === 0 ? 550 : step === 1 ? 500 : step === 2 ? 600 : step === 5 ? 310 : step === 6 ? 640 : step === 7 ? 306 : step === 8 ? 306 : step === 9 ? 760 : 520) : (step === 1 || step === 2 ? 400 : step === 5 ? 490 : step === 9 ? 460 : step === 6 ? 460 : step === 7 ? 460 : 400));
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}
  data-request-id={step === 7 ? 'r0' : undefined} data-request-owner={step === 7 ? requestFlow.owner : undefined} data-request-state={step === 7 ? requestFlow.state : undefined}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion && step !== 9}<LoopProgress ms={lapMs} {lap} x={phone ? (step === 7 || step === 8 ? 230 : 214) : 640} y={phone && (step === 7 || step === 8) ? 6 : 4} />{/if}
      <defs>
        <marker id="serve-arrow-blue" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" />
        </marker>
        <marker id="serve-arrow-orange" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--gen)" />
        </marker>
      </defs>
      {#if step === 0}
        <text x={phone ? 18 : 36} y="30" class="title">{t('A service starts before it can serve', '服务先完成启动，才能接请求')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'public log · microsecond timestamps' : 'public startup log · timestamps include microseconds', '公开启动日志 · 时间戳精确到微秒')}</text>
        {#if !phone}
          {#each [
            { x: 40, title: 'waiting for sglang0', titleZh: '等待 sglang0', time: '20:32:52.029318', color: 'var(--accent)' },
            { x: 270, title: 'sglang0 is ready', titleZh: 'sglang0 已就绪', time: '20:33:13.629792', color: 'var(--accent)' },
            { x: 500, title: `HTTP :${DYNAMO_HTTP_PORT} starts`, titleZh: `HTTP :${DYNAMO_HTTP_PORT} 启动`, time: '20:33:14.477283', color: 'var(--gen)' },
          ] as event, i}
            <g opacity={phase > i ? 1 : 0}>
              <rect x={event.x} y="104" width="180" height="104" rx="12" fill={i === 2 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={event.color} />
              <text x={event.x + 90} y="139" text-anchor="middle" class="small strong">{t(event.title, event.titleZh)}</text>
              <text x={event.x + 90} y="178" text-anchor="middle" class="timestamp">{event.time}</text>
            </g>
          {/each}
          <line x1="220" y1="156" x2="260" y2="156" stroke="var(--accent)" stroke-width="3" marker-end="url(#serve-arrow-blue)" opacity={phase >= 1 ? 1 : 0} />
          <text x="245" y="91" text-anchor="middle" class="delta" opacity={phase >= 1 ? 1 : 0}>+{seconds(DYNAMO_LOG_READY_US)} s</text>
          <line x1="450" y1="156" x2="490" y2="156" stroke="var(--gen)" stroke-width="3" marker-end="url(#serve-arrow-orange)" opacity={phase >= 2 ? 1 : 0} />
          <text x="475" y="91" text-anchor="middle" class="delta" opacity={phase >= 2 ? 1 : 0}>+{seconds(DYNAMO_READY_TO_HTTP_US)} s</text>
          <g opacity={phase >= 3 ? 1 : 0}>
            <rect x="40" y="238" width="640" height="62" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="360" y="265" text-anchor="middle" class="result">ready = {t('startup done · computes for requests', '启动完成 · 为请求计算')}</text>
            <text x="360" y="288" text-anchor="middle" class="small">{t('request → HTTP → ready worker (constructed) · blue = startup · orange = HTTP', '请求 → HTTP → 就绪 worker（构造角色）· 蓝 = 启动 · 橙 = HTTP')}</text>
            <text x="360" y="337" text-anchor="middle" class="result">{seconds(DYNAMO_LOG_READY_US)} + {seconds(DYNAMO_READY_TO_HTTP_US)} = {seconds(DYNAMO_LOG_HTTP_US)} s</text>
            <text x="360" y="363" text-anchor="middle" class="small">{t('from the first log line to HTTP startup', '从第一条日志到 HTTP 启动的总时间')}</text>
          </g>
        {:else}
          {#each [
            { y: 72, title: 'waiting for sglang0', titleZh: '等待 sglang0', time: '20:32:52.029318' },
            { y: 200, title: 'sglang0 is ready', titleZh: 'sglang0 已就绪', time: '20:33:13.629792' },
            { y: 328, title: `HTTP :${DYNAMO_HTTP_PORT} starts`, titleZh: `HTTP :${DYNAMO_HTTP_PORT} 启动`, time: '20:33:14.477283' },
          ] as event, i}
            <g opacity={phase > i ? 1 : 0}>
              <rect x="35" y={event.y} width="230" height="70" rx="11" fill={i === 2 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={i === 2 ? 'var(--gen)' : 'var(--accent)'} />
              <text x="150" y={event.y + 27} text-anchor="middle" class="small strong">{t(event.title, event.titleZh)}</text>
              <text x="150" y={event.y + 53} text-anchor="middle" class="timestamp">{event.time}</text>
            </g>
          {/each}
          <line x1="150" y1="142" x2="150" y2="190" stroke="var(--accent)" stroke-width="3" marker-end="url(#serve-arrow-blue)" opacity={phase >= 1 ? 1 : 0} />
          <text x="165" y="169" class="delta" opacity={phase >= 1 ? 1 : 0}>+{seconds(DYNAMO_LOG_READY_US)} s</text>
          <line x1="150" y1="270" x2="150" y2="318" stroke="var(--gen)" stroke-width="3" marker-end="url(#serve-arrow-orange)" opacity={phase >= 2 ? 1 : 0} />
          <text x="165" y="297" class="delta" opacity={phase >= 2 ? 1 : 0}>+{seconds(DYNAMO_READY_TO_HTTP_US)} s</text>
          <g opacity={phase >= 3 ? 1 : 0}>
            <text x="150" y="425" text-anchor="middle" class="result">ready = {t('computes for requests', '为请求计算')}</text>
            <text x="150" y="452" text-anchor="middle" class="small">{t('request → HTTP → ready worker · constructed', '请求 → HTTP → 就绪 worker · 构造角色')}</text>
            <text x="150" y="482" text-anchor="middle" class="small">{t('blue = worker · orange = HTTP', '蓝 = worker · 橙 = HTTP')}</text>
            <text x="150" y="512" text-anchor="middle" class="result">{seconds(DYNAMO_LOG_HTTP_US)} s {t('to HTTP', '到 HTTP')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Public single-node log, not a multi-node timing target.', '公开单节点日志，不是多节点耗时目标。')}</text>
      {:else if step === 1}
        <text x={phone ? 18 : 36} y="30" class="title">{t('One service, one question', '一个服务，一个问题')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t('blue = current card · ? = not reached yet', '蓝 = 当前卡片 · ? = 还没走到')}</text>
        <rect x={phone ? 20 : 40} y="76" width={phone ? 260 : 640} height={phone ? 70 : 48} rx="11" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
        <text x={W / 2} y={phone ? 101 : 96} text-anchor="middle" class="small strong">{t('EXAMPLE VERSIONS · RECORD YOUR OWN', '版本示例 · 自己安装的要另记')}</text>
        {#if phone}
          <text x="150" y="123" text-anchor="middle" class="tiny">Dynamo {DYNAMO_VERSION_SHORT}</text>
          <text x="150" y="139" text-anchor="middle" class="tiny">SGLang {DYNAMO_GUIDE_SGLANG_VERSION}</text>
        {:else}
          <text x="360" y="117" text-anchor="middle" class="code">Dynamo {DYNAMO_VERSION_SHORT} · SGLang {DYNAMO_GUIDE_SGLANG_VERSION}</text>
        {/if}
        {#each [
          { phase: 1, title: '1 · IS THE SERVICE THERE?', titleZh: '1 · 服务在吗？', lines: [
            ['SGLang /health → 200 = replied OK', 'SGLang /health → 200 = 服务器回答 OK'],
            ['Dynamo /v1/models → model listed', 'Dynamo /v1/models → 模型已登记'],
            ['choose one server address', '选一个服务器地址'],
            ['it replies before model runs', '地址先回应，模型还没跑'],
          ] },
          { phase: 2, title: '2 · CAN IT ANSWER?', titleZh: '2 · 能回答吗？', lines: [
            ['stream:false = one whole answer', 'stream:false = 一次完整回答'],
            [`cap: ${DYNAMO_SMOKE_MAX_TOKENS} tokens`, `上限：${DYNAMO_SMOKE_MAX_TOKENS} 个 token`],
            ['one answer = model ran once', '一个回答 = 模型跑了一次'],
            ['quality, speed, other machines: unchecked', '质量、速度、其他机器：都没查'],
          ] },
        ] as check, i}
          {@const x = phone ? 20 : i === 0 ? 40 : 370}
          {@const y = phone ? i === 0 ? 162 : 298 : 140}
          <rect x={x} y={y} width={phone ? 260 : 310} height="120" rx="11" fill={phase === check.phase ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === check.phase ? 'var(--accent)' : 'var(--line)'} />
          {#if phase >= check.phase}
            <text x={x + 16} y={y + 24} class="small strong">{t(check.title, check.titleZh)}</text>
            {#each check.lines as line, j}
              <text x={x + 16} y={y + 47 + j * 19} class="tiny">{t(line[0], line[1])}</text>
            {/each}
          {:else}
            <text x={x + (phone ? 130 : 155)} y={y + 69} text-anchor="middle" class="result">?</text>
          {/if}
        {/each}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Dynamo: /v1/models, not /health.' : 'Fixed Dynamo has no /health route; /v1/models is its entrance check.', 'Dynamo 查 /v1/models，不查 /health。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Next: match errors to layers.' : 'Next: match a startup failure to the layer to inspect.', '下一步：按报错找到要检查的层。')}</text>
      {:else if step === 2}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? 'Read the error first' : 'Read the error before changing the service setup', '先看报错，再改服务配置')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t('blue = current clue · ? = not reached yet', '蓝 = 当前线索 · ? = 还没走到')}</text>
        {#each [
          { title: 'GPU MEMORY FULL', titleZh: 'GPU 显存已满', lines: [['weights loading or answering?', '加载权重还是回答时？'], ['check GPU memory first', '先检查 GPU 显存']] },
          { title: 'CUDA / DRIVER ERROR', titleZh: 'CUDA / 驱动报错', lines: [["driver = GPU's driver software", 'driver = GPU 的驱动软件'], ['check driver + installed packages', '检查驱动和已安装的软件包']] },
          { title: 'MODEL DOWNLOAD STOPS', titleZh: '模型下载停住', lines: [['check network + model permission', '检查网络和模型权限'], ['check disk space', '检查磁盘空间']] },
          { title: 'PORT ALREADY BUSY', titleZh: '端口已被占用', lines: [["port = HTTP's numbered door", 'port = HTTP 的编号门'], ['change --port + request address', '修改 --port 和请求地址']] },
        ] as error, i}
          {@const x = phone ? 20 : i % 2 === 0 ? 40 : 370}
          {@const y = phone ? 88 + i * 112 : 88 + Math.floor(i / 2) * 108}
          <rect x={x} y={y} width={phone ? 260 : 310} height="92" rx="11" fill={phase === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === i ? 'var(--accent)' : 'var(--line)'} />
          {#if phase >= i}
            <text x={x + 16} y={y + 25} class="small strong">{t(error.title, error.titleZh)}</text>
            {#each error.lines as line, j}
              <text x={x + 16} y={y + 51 + j * 21} class="tiny">{t(line[0], line[1])}</text>
            {/each}
          {:else}
            <text x={x + (phone ? 130 : 155)} y={y + 55} text-anchor="middle" class="result">?</text>
          {/if}
        {/each}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Guide categories, not failures we ran.' : 'These are deployment-guide categories, not failures we ran.', '这些是指南里的故障类别，不是本章实际发生的故障。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Next: two nodes join one service.' : 'Next: two nodes share one model and a meeting address.', '下一步：两个节点加入同一服务。')}</text>
      {:else if step === 3}
        <text x={phone ? 18 : 36} y="30" class="title">{t('Two nodes, two request roles', '两台节点，两种请求入口')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'node = one machine · one shared address' : 'node = one machine · dist-init-addr = shared meeting address', 'node = 一台机器 · dist-init-addr 是会合地址')}</text>
        {#if !phone}
          {#each [
            { x: 40, rank: 0, input: 'http', role: 'accepts client requests', roleZh: '接收客户端请求', note: `HTTP :${DYNAMO_HTTP_PORT}` },
            { x: 380, rank: 1, input: 'none', role: 'no HTTP input here', roleZh: '这里不开 HTTP 输入', note: 'worker still runs', noteZh: 'worker 仍然运行' },
          ] as node, i}
            <g opacity={phase > i ? 1 : 0}>
              <rect x={node.x} y="82" width="300" height="205" rx="13" fill="var(--bg)" stroke={node.rank === 0 ? 'var(--gen)' : 'var(--accent)'} />
              <text x={node.x + 20} y="113" class="section">NODE {node.rank} · node-rank {node.rank}</text>
              <text x={node.x + 150} y="151" text-anchor="middle" class="code">dynamo-run in={node.input} out=sglang</text>
              <text x={node.x + 150} y="190" text-anchor="middle" class="small strong">{t(node.role, node.roleZh)}</text>
              <rect x={node.x + 55} y="214" width="190" height="43" rx="9" fill={node.rank === 0 ? 'var(--gen-soft)' : 'var(--accent-soft)'} />
              <text x={node.x + 150} y="241" text-anchor="middle" class="result">{t(node.note, node.noteZh ?? node.note)}</text>
            </g>
          {/each}
          <g opacity={phase >= 2 ? 1 : 0}>
            <rect x="40" y="311" width="640" height="61" rx="11" fill="var(--panel)" stroke="var(--line)" />
            <text x="360" y="336" text-anchor="middle" class="code">--num-nodes {DYNAMO_NUM_NODES} · --model-path &lt;model&gt;</text>
            <text x="360" y="360" text-anchor="middle" class="code">--dist-init-addr &lt;node0-ip&gt;:{DYNAMO_DIST_INIT_PORT}</text>
          </g>
        {:else}
          {#each [
            { y: 76, rank: 0, input: 'http', role: 'accepts client requests', roleZh: '接收客户端请求', note: `HTTP :${DYNAMO_HTTP_PORT}` },
            { y: 229, rank: 1, input: 'none', role: 'no HTTP input here', roleZh: '这里不开 HTTP 输入', note: 'worker still runs', noteZh: 'worker 仍然运行' },
          ] as node, i}
            <g opacity={phase > i ? 1 : 0}>
              <rect x="20" y={node.y} width="260" height="137" rx="12" fill="var(--bg)" stroke={node.rank === 0 ? 'var(--gen)' : 'var(--accent)'} />
              <text x="150" y={node.y + 27} text-anchor="middle" class="section">NODE {node.rank} · rank {node.rank}</text>
              <text x="150" y={node.y + 58} text-anchor="middle" class="code">in={node.input} out=sglang</text>
              <text x="150" y={node.y + 87} text-anchor="middle" class="small">{t(node.role, node.roleZh)}</text>
              <text x="150" y={node.y + 116} text-anchor="middle" class="result">{t(node.note, node.noteZh ?? node.note)}</text>
            </g>
          {/each}
          <g opacity={phase >= 2 ? 1 : 0}>
            <rect x="20" y="387" width="260" height="82" rx="11" fill="var(--panel)" stroke="var(--line)" />
            <text x="150" y="412" text-anchor="middle" class="code">--num-nodes {DYNAMO_NUM_NODES}</text>
            <text x="150" y="437" text-anchor="middle" class="code">--model-path &lt;model&gt;</text>
            <text x="150" y="461" text-anchor="middle" class="code">dist-init :{DYNAMO_DIST_INIT_PORT}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t("Placeholders replace the article's local path and IP.", '占位符代替原文的本机路径和 IP。')}</text>
      {:else if step === 4}
        <text x={phone ? 18 : 36} y="30" class="title">{t('The TP flag assigns eight workers', 'TP 参数安排 8 个 worker')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'TP = split model math across workers' : 'tensor parallel (TP) = split one model\'s math across workers', 'TP = 把同一模型的计算分给多个 worker')}</text>
        {#if !phone}
          {#each DYNAMO_TP_RANKS_BY_NODE as ranks, node}
            {@const x = 40 + node * 340}
            <g opacity={phase > node ? 1 : 0}>
              <rect x={x} y="82" width="300" height="205" rx="13" fill="var(--bg)" stroke="var(--line)" />
              <text x={x + 20} y="113" class="section">NODE {node} · node-rank {node}</text>
              {#each ranks as rank, i}
                <rect x={x + 15 + i * 69} y="139" width="60" height="74" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
                <text x={x + 45 + i * 69} y="166" text-anchor="middle" class="small">rank</text>
                <text x={x + 45 + i * 69} y="195" text-anchor="middle" class="result">{rank}</text>
              {/each}
              <text x={x + 150} y="250" text-anchor="middle" class="result">{DYNAMO_TP_PER_NODE} {t('workers', '个 worker')}</text>
            </g>
          {/each}
          <g opacity={phase >= 2 ? 1 : 0}>
            <rect x="40" y="311" width="640" height="61" rx="11" fill="var(--panel)" stroke="var(--line)" />
            <text x="360" y="336" text-anchor="middle" class="result">{DYNAMO_TP_SIZE} TP workers ÷ {DYNAMO_NUM_NODES} nodes = {DYNAMO_TP_PER_NODE} workers / node</text>
            <text x="360" y="360" text-anchor="middle" class="code">--tensor-parallel-size {DYNAMO_TP_SIZE}</text>
          </g>
        {:else}
          {#each DYNAMO_TP_RANKS_BY_NODE as ranks, node}
            {@const y = 76 + node * 157}
            <g opacity={phase > node ? 1 : 0}>
              <rect x="20" y={y} width="260" height="141" rx="12" fill="var(--bg)" stroke="var(--line)" />
              <text x="150" y={y + 27} text-anchor="middle" class="section">NODE {node} · node-rank {node}</text>
              {#each ranks as rank, i}
                <rect x={31 + i * 61} y={y + 45} width="52" height="52" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
                <text x={57 + i * 61} y={y + 76} text-anchor="middle" class="result">r{rank}</text>
              {/each}
              <text x="150" y={y + 122} text-anchor="middle" class="small">{DYNAMO_TP_PER_NODE} {t('workers', '个 worker')}</text>
            </g>
          {/each}
          <g opacity={phase >= 2 ? 1 : 0}>
            <rect x="20" y="398" width="260" height="72" rx="11" fill="var(--panel)" stroke="var(--line)" />
            <text x="150" y="424" text-anchor="middle" class="result">{DYNAMO_TP_SIZE} ÷ {DYNAMO_NUM_NODES} = {DYNAMO_TP_PER_NODE} workers / node</text>
            <text x="150" y="451" text-anchor="middle" class="code">--tensor-parallel-size {DYNAMO_TP_SIZE}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Blue = one TP worker; ranks are unique across nodes.', '蓝色 = 一个 TP worker；rank 跨节点不重复。')}</text>
      {:else if step === 5}
        <text x={phone ? 18 : 36} y="30" class="title">{t('Check first, then wait for readiness', '先检查配置，再等 worker 就绪')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t('preflight = checks before starting the workers', 'preflight = 启动 worker 前的检查')}</text>
        {#if !phone}
          {#each [
            { x: 40, text: 'same model', textZh: '同一模型' },
            { x: 258, text: 'compatible versions', textZh: '版本兼容' },
            { x: 476, text: 'meeting address reachable', textZh: '会合地址可达' },
          ] as check}
            <rect x={check.x} y="74" width="204" height="38" rx="9" fill="var(--panel)" stroke="var(--line)" />
            <text x={check.x + 102} y="99" text-anchor="middle" class="small">✓ {t(check.text, check.textZh)}</text>
          {/each}
          {#each DYNAMO_TP_RANKS_BY_NODE as ranks, node}
            {@const x = 40 + node * 340}
            <g opacity={phase >= (node === 0 ? 1 : 3) ? 1 : 0}>
              <rect x={x} y="132" width="300" height="160" rx="13" fill="var(--bg)" stroke="var(--line)" />
              <text x={x + 20} y="160" class="section">NODE {node}</text>
              {#each ranks as rank, i}
                <rect x={x + 15 + i * 69} y="178" width="60" height="48" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
                <text x={x + 45 + i * 69} y="208" text-anchor="middle" class="result">r{rank} ✓</text>
              {/each}
              <text x={x + 150} y="260" text-anchor="middle" class="small strong">{DYNAMO_TP_PER_NODE} {t('local workers ready', '个本机 worker 就绪')}</text>
            </g>
            <g opacity={phase >= (node === 0 ? 2 : 4) ? 1 : 0}>
              <line x1={x + 150} y1="292" x2={x + 150} y2="316" stroke={node === 0 ? 'var(--gen)' : 'var(--accent)'} stroke-width="3" marker-end={node === 0 ? 'url(#serve-arrow-orange)' : 'url(#serve-arrow-blue)'} />
              <rect x={x} y="326" width="300" height="64" rx="11" fill={node === 0 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={node === 0 ? 'var(--gen)' : 'var(--accent)'} />
              <text x={x + 150} y="353" text-anchor="middle" class="result">{node === 0 ? `HTTP :${DYNAMO_HTTP_PORT}` : 'in=none'}</text>
              <text x={x + 150} y="377" text-anchor="middle" class="small">{node === 0 ? t('starts after local ready', '本机就绪后启动') : t('workers join the TP group', 'worker 加入 TP 组')}</text>
            </g>
          {/each}
          <text x="360" y="416" text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>{DYNAMO_TP_PER_NODE} local + {DYNAMO_TP_PER_NODE} local = {DYNAMO_TP_SIZE} {t('workers must start', '个 worker 都要启动')}</text>
          {#if phase >= 4}
            <text data-service-ready x="360" y="442" text-anchor="middle" class="small strong">{t(`service ready = ${DYNAMO_TP_SIZE} workers + HTTP :${DYNAMO_HTTP_PORT} · request not sent`, `服务就绪 = ${DYNAMO_TP_SIZE} 个 worker + HTTP :${DYNAMO_HTTP_PORT} · 尚未发请求`)}</text>
          {/if}
        {:else}
          <rect x="20" y="60" width="260" height="44" rx="8" fill="var(--panel)" stroke="var(--line)" />
          <text x="150" y="78" text-anchor="middle" class="tiny">✓ {t('same model · compatible versions', '同一模型 · 版本兼容')}</text>
          <text x="150" y="95" text-anchor="middle" class="tiny">✓ {t('meeting address reachable', '会合地址可达')}</text>
          {#each DYNAMO_TP_RANKS_BY_NODE as ranks, node}
            {@const x = 20 + node * 135}
            <g opacity={phase >= (node === 0 ? 1 : 3) ? 1 : 0}>
              <rect {x} y="112" width="125" height="88" rx="9" fill="var(--bg)" stroke={node === 0 ? 'var(--gen)' : 'var(--accent)'} />
              <text x={x + 62.5} y="128" text-anchor="middle" class="tiny strong">NODE {node}</text>
              <text x={x + 62.5} y="146" text-anchor="middle" class="tiny">r{ranks[0]} ✓ · r{ranks[1]} ✓</text>
              <text x={x + 62.5} y="162" text-anchor="middle" class="tiny">r{ranks[2]} ✓ · r{ranks[3]} ✓</text>
              <text x={x + 62.5} y="180" text-anchor="middle" class="tiny">{phase >= (node === 0 ? 2 : 4) ? `4 ready → ${node === 0 ? `HTTP :${DYNAMO_HTTP_PORT}` : 'in=none'}` : `4 ${t('workers ready', '个 worker 就绪')}`}</text>
              <text x={x + 62.5} y="195" text-anchor="middle" class="tiny">{node === 0 ? t('after local ready', '本机就绪后启动') : t('joins the TP group', '加入 TP 组')}</text>
            </g>
          {/each}
          <g opacity={phase >= 4 ? 1 : 0}>
            <text x="150" y="218" text-anchor="middle" class="tiny strong">{DYNAMO_TP_PER_NODE} + {DYNAMO_TP_PER_NODE} = {DYNAMO_TP_SIZE} {t('workers must start', '个 worker 都要启动')}</text>
            <text x="150" y="238" text-anchor="middle" class="tiny">{t('a ready log is not a response yet', '就绪日志还不等于请求成功')}</text>
            <text data-service-ready x="150" y="264" text-anchor="middle" class="tiny strong">{t(`service ready = ${DYNAMO_TP_SIZE} workers + HTTP · no request yet`, `服务就绪 = ${DYNAMO_TP_SIZE} 个 worker + HTTP · 尚未发请求`)}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Old guide: initialization failure may exit silently.', '旧版指南提醒：初始化失败可能静默退出。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Check worker logs; ready is not a response.' : 'Check worker processes and logs; a ready log is not a response.', '检查 worker 进程与日志；就绪不等于请求成功。')}</text>
      {:else if step === 6}
        <text x={phone ? 18 : 36} y="30" class="title">{t(phone ? 'One streaming request' : 'Send one streaming request', '发一个流式请求')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'SSE delta = a new answer piece' : 'SSE delta = one new answer piece on the same HTTP response', phone ? 'SSE delta = 新回答片段' : 'SSE delta = 同一次 HTTP 回答里新到的一小段')}</text>
        {#if !phone}
          <rect x="40" y="82" width="250" height="230" rx="13" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="60" y="113" class="section">CLIENT · {t('new terminal', '新终端')}</text>
          <text x="60" y="145" class="code">POST /v1/chat/completions</text>
          <text x="60" y="175" class="code">model: &lt;model&gt;</text>
          <text x="60" y="205" class="code">messages: [one question]</text>
          <text x="60" y="235" class="code">max_completion_tokens: {DYNAMO_SMOKE_MAX_TOKENS}</text>
          <text x="60" y="265" class="code">stream: true</text>
          <g opacity={phase >= 1 ? 1 : 0}>
            <rect x="430" y="82" width="250" height="230" rx="13" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="555" y="125" text-anchor="middle" class="section">NODE 0</text>
            <text x="555" y="169" text-anchor="middle" class="result">HTTP :{DYNAMO_HTTP_PORT}</text>
            <text x="555" y="207" text-anchor="middle" class="code">in=http out=sglang</text>
            <text x="555" y="247" text-anchor="middle" class="small">{t('the only client entrance', '唯一的客户端入口')}</text>
            <line x1="290" y1="139" x2="420" y2="139" stroke="var(--accent)" stroke-width="3" marker-end="url(#serve-arrow-blue)" />
            <text x="355" y="121" text-anchor="middle" class="small">{t('request', '请求')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0}>
            <line x1="430" y1="229" x2="300" y2="229" stroke="var(--gen)" stroke-width="3" marker-end="url(#serve-arrow-orange)" />
            <text x="355" y="214" text-anchor="middle" class="small">SSE deltas</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0}>
            <rect x="40" y="338" width="640" height="72" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="360" y="366" text-anchor="middle" class="result">✓ data: choices[0].delta.content = {t('new answer piece', '新回答片段')}</text>
            <text x="360" y="394" text-anchor="middle" class="small">{t('last answer piece = t0', '最后回答片段 = t0')} · data: [DONE]</text>
          </g>
        {:else}
          <rect x="20" y="76" width="260" height="190" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="150" y="105" text-anchor="middle" class="section">CLIENT</text>
          <text x="150" y="134" text-anchor="middle" class="code">POST /v1/chat/completions</text>
          <text x="150" y="162" text-anchor="middle" class="code">model: &lt;model&gt;</text>
          <text x="150" y="190" text-anchor="middle" class="code">messages: [one question]</text>
          <text x="150" y="218" text-anchor="middle" class="code">max tokens: {DYNAMO_SMOKE_MAX_TOKENS}</text>
          <text x="150" y="246" text-anchor="middle" class="code">stream: true</text>
          <g opacity={phase >= 1 ? 1 : 0}>
            <line x1="150" y1="266" x2="150" y2="296" stroke="var(--accent)" stroke-width="3" marker-end="url(#serve-arrow-blue)" />
            <rect x="20" y="306" width="260" height="91" rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="339" text-anchor="middle" class="section">NODE 0 · HTTP :{DYNAMO_HTTP_PORT}</text>
            <text x="150" y="371" text-anchor="middle" class="code">in=http out=sglang</text>
          </g>
          <line x1="150" y1="397" x2="150" y2="433" stroke="var(--gen)" stroke-width="3" marker-end="url(#serve-arrow-orange)" opacity={phase >= 2 ? 1 : 0} />
          <g opacity={phase >= 3 ? 1 : 0}>
            <rect x="20" y="443" width="260" height="116" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="150" y="472" text-anchor="middle" class="small">✓ choices[0].delta.content</text>
            <text x="150" y="503" text-anchor="middle" class="result">{t('new answer piece', '新回答片段')}</text>
            <text x="150" y="534" text-anchor="middle" class="small">{t('last piece = t0', '最后片段 = t0')} · [DONE]</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Placeholders replace local names; 8 is a teaching cap.', '占位符代替本机名称；8 是教学上限。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('One stream does not test quality, speed or concurrency.', '一条流不检验质量、速度或并发。')}</text>
      {:else if step === 7}
        <text x={phone ? 18 : 36} y="30" class="title">{t('One request keeps its rid', '一个请求始终带着 rid')}</text>
        {#if phone}
          <text x="18" y="48" class="label">{t('rid=r0 = request alias · worker r0 = rank 0', 'rid=r0 是请求别名 · worker r0 是 rank 0')}</text>
          <text x="18" y="68" class="label">{t('t0 = last answer piece · blue in · orange out', 't0 是最后回答片段 · 蓝进 · 橙出')}</text>
        {:else}
          <text x="36" y="55" class="label">{t('rid=r0 = request alias · worker r0 = rank 0', 'rid=r0 是请求别名 · worker r0 是 rank 0')}</text>
          <text x="684" y="55" text-anchor="end" class="label">{t('blue = input · orange = output', '蓝 = 输入 · 橙 = 输出')}</text>
        {/if}
        {#if !phone}
          <text x="20" y="78" class="small strong">{t('REQUEST · stream:true', '请求 · stream:true')}</text>
          <text x="282" y="82" text-anchor="middle" class="small">local ZMQ = {t('local messages', '本机消息')}</text>
          <text x="452" y="82" text-anchor="middle" class="small">{t('cross-rank handoff', '跨 rank 交接')}</text>
          <rect x="20" y="96" width="95" height="116" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="67" y="130" text-anchor="middle" class="small strong">CLIENT</text>
          <text x="67" y="166" text-anchor="middle" class="tiny">rid=r0 · {t('question', '问题')}</text>
          <g opacity={phase >= 0 ? 1 : 0}>
            <line x1="115" y1="136" x2="133" y2="136" stroke="var(--accent)" stroke-width="3" marker-end="url(#serve-arrow-blue)" />
            <rect x="140" y="96" width="130" height="116" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="205" y="124" text-anchor="middle" class="small strong">NODE 0 · HTTP</text>
            <text x="205" y="154" text-anchor="middle" class="small">{t('question → request', '问题 → 请求')}</text>
            <text x="205" y="188" text-anchor="middle" class="tiny">rid=r0 · accepted</text>
          </g>
          <g opacity={phase >= 1 ? 1 : 0}>
            <line x1="270" y1="136" x2="288" y2="136" stroke="var(--accent)" stroke-width="3" marker-end="url(#serve-arrow-blue)" />
            <rect x="295" y="96" width="145" height="116" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="367" y="124" text-anchor="middle" class="small strong">NODE 0 · LEADER</text>
            <text x="367" y="154" text-anchor="middle" class="small">{t('rank 0 · assigns work', 'rank 0 给 worker 派活')}</text>
            <text x="367" y="188" text-anchor="middle" class="tiny">rid=r0 · running</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0}>
            <line x1="440" y1="136" x2="458" y2="136" stroke="var(--accent)" stroke-width="3" marker-end="url(#serve-arrow-blue)" />
            <rect x="465" y="96" width="235" height="116" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="582" y="111" text-anchor="middle" class="small strong">TP GROUP · 8</text>
            <text x="473" y="136" class="tiny">N0</text>
            {#each [0, 1, 2, 3] as r, i}
              <rect x={497 + i * 48} y="122" width="44" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={519 + i * 48} y="139" text-anchor="middle" class="tiny">r{r}</text>
            {/each}
            <line x1="505" y1="150" x2="505" y2="164" stroke="var(--accent)" stroke-width="2" marker-end="url(#serve-arrow-blue)" />
            <text x="515" y="161" class="tiny">torch distributed</text>
            <text x="473" y="186" class="tiny">N1</text>
            {#each [4, 5, 6, 7] as r, i}
              <rect x={497 + i * 48} y="172" width="44" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={519 + i * 48} y="189" text-anchor="middle" class="tiny">r{r}</text>
            {/each}
            <text x="582" y="207" text-anchor="middle" class="tiny">rid=r0 · running · {t('tensors · Ch. 4', '交换张量 · 第 4 章')}</text>
          </g>
          <text x="20" y="238" class="small strong">{t('RESPONSE · rid=r0 · t0 = last answer piece', '回答 · rid=r0 · t0 是最后回答片段')}</text>
          <g opacity={phase >= 3 ? 1 : 0}>
            <rect x="465" y="247" width="235" height="105" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="582" y="262" text-anchor="middle" class="small strong">TP GROUP · 8</text>
            <text x="473" y="286" class="tiny">N0</text>
            {#each [0, 1, 2, 3] as r, i}
              <rect x={497 + i * 48} y="272" width="44" height="24" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x={519 + i * 48} y="289" text-anchor="middle" class="tiny">r{r}</text>
            {/each}
            <text x="473" y="320" class="tiny">N1</text>
            {#each [4, 5, 6, 7] as r, i}
              <rect x={497 + i * 48} y="306" width="44" height="24" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x={519 + i * 48} y="323" text-anchor="middle" class="tiny">r{r}</text>
            {/each}
            <text x="582" y="345" text-anchor="middle" class="tiny">{t('rank 0 sends', 'rank 0 送出')} rid=r0 · token t0</text>
          </g>
          <g opacity={phase >= 4 ? 1 : 0}>
            <line x1="465" y1="292" x2="447" y2="292" stroke="var(--gen)" stroke-width="3" marker-end="url(#serve-arrow-orange)" />
            <rect x="295" y="247" width="145" height="105" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="367" y="273" text-anchor="middle" class="small strong">NODE 0 · LEADER</text>
            <text x="367" y="301" text-anchor="middle" class="tiny">local ZMQ · {t('token output', 'token 输出')}</text>
            <text x="367" y="330" text-anchor="middle" class="tiny">rid=r0 · token t0</text>
          </g>
          <g opacity={phase >= 5 ? 1 : 0}>
            <line x1="295" y1="292" x2="277" y2="292" stroke="var(--gen)" stroke-width="3" marker-end="url(#serve-arrow-orange)" />
            <rect x="140" y="247" width="130" height="105" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="205" y="273" text-anchor="middle" class="small strong">NODE 0 · HTTP</text>
            <text x="205" y="301" text-anchor="middle" class="tiny">{t('t0 → delta text', 't0 → delta 文本')}</text>
            <text x="205" y="330" text-anchor="middle" class="tiny">rid=r0 · delta t0</text>
          </g>
          <g opacity={phase >= 6 ? 1 : 0}>
            <line x1="140" y1="292" x2="122" y2="292" stroke="var(--gen)" stroke-width="3" marker-end="url(#serve-arrow-orange)" />
            <rect x="20" y="247" width="95" height="105" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="67" y="273" text-anchor="middle" class="small strong">CLIENT</text>
            <text x="67" y="301" text-anchor="middle" class="tiny">rid=r0 · done</text>
            <text x="67" y="330" text-anchor="middle" class="tiny">delta t0 · [DONE]</text>
          </g>
          <text data-request-tracker x="360" y="383" text-anchor="middle" class="result">rid=r0 · owner={requestFlow.owner} · state={requestFlow.state}</text>
          <text x="360" y="409" text-anchor="middle" class="small">{t('constructed owner/state labels · ', 'owner/state 是构造的教学状态 · ')}1 {t('stream', '条流')} · 2 {t('nodes', '台节点')} · 8 {t('TP workers', '个 TP worker')}</text>
        {:else}
          <rect x="20" y="78" width="260" height="48" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text data-request-tracker x="150" y="97" text-anchor="middle" class="tiny strong">rid=r0 · owner={requestFlow.owner} · state={requestFlow.state}</text>
          <text x="150" y="117" text-anchor="middle" class="tiny">{t('constructed owner/state labels', 'owner/state 是构造的教学状态')}</text>
          <text x="20" y="143" class="tiny strong">{t('ROUTE · same rid=r0', '路线 · 同一个 rid=r0')}</text>
          <rect x="20" y="150" width="76" height="58" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="58" y="167" text-anchor="middle" class="tiny strong">HTTP</text>
          <text x="58" y="185" text-anchor="middle" class="tiny">accepted</text>
          <text x="58" y="200" text-anchor="middle" class="tiny">{t('question', '问题')}</text>
          <g opacity={phase >= 1 ? 1 : 0}>
            <line x1="96" y1="179" x2="108" y2="179" stroke="var(--accent)" stroke-width="2" marker-end="url(#serve-arrow-blue)" />
            <rect x="112" y="150" width="76" height="58" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="167" text-anchor="middle" class="tiny strong">RANK 0</text>
            <text x="150" y="185" text-anchor="middle" class="tiny">running</text>
            <text x="150" y="200" text-anchor="middle" class="tiny">local ZMQ</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0}>
            <line x1="188" y1="179" x2="200" y2="179" stroke="var(--accent)" stroke-width="2" marker-end="url(#serve-arrow-blue)" />
            <rect x="204" y="150" width="76" height="58" rx="8" fill={phase >= 3 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--gen)' : 'var(--line)'} />
            <text x="242" y="167" text-anchor="middle" class="tiny strong">TP · 8</text>
            <text x="242" y="185" text-anchor="middle" class="tiny">{phase >= 3 ? 'token t0' : 'running'}</text>
            <text x="242" y="200" text-anchor="middle" class="tiny">rid=r0</text>
            <text x="20" y="218" class="tiny">N0: r0–r3 · N1: r4–r7</text>
            <text x="280" y="143" text-anchor="end" class="tiny">torch distributed · Ch. 4</text>
          </g>
          <g opacity={phase >= 4 ? 1 : 0}>
            <line x1="242" y1="208" x2="242" y2="224" stroke="var(--gen)" stroke-width="2" marker-end="url(#serve-arrow-orange)" />
            <rect x="204" y="224" width="76" height="58" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="242" y="241" text-anchor="middle" class="tiny strong">RANK 0</text>
            <text x="242" y="259" text-anchor="middle" class="tiny">token t0</text>
            <text x="242" y="274" text-anchor="middle" class="tiny">local ZMQ</text>
          </g>
          <g opacity={phase >= 5 ? 1 : 0}>
            <line x1="204" y1="253" x2="192" y2="253" stroke="var(--gen)" stroke-width="2" marker-end="url(#serve-arrow-orange)" />
            <rect x="112" y="224" width="76" height="58" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="150" y="241" text-anchor="middle" class="tiny strong">HTTP</text>
            <text x="150" y="259" text-anchor="middle" class="tiny">delta t0</text>
            <text x="150" y="274" text-anchor="middle" class="tiny">SSE text</text>
          </g>
          <g opacity={phase >= 6 ? 1 : 0}>
            <line x1="112" y1="253" x2="100" y2="253" stroke="var(--gen)" stroke-width="2" marker-end="url(#serve-arrow-orange)" />
            <rect x="20" y="224" width="76" height="58" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="58" y="241" text-anchor="middle" class="tiny strong">CLIENT</text>
            <text x="58" y="259" text-anchor="middle" class="tiny">done</text>
            <text x="58" y="274" text-anchor="middle" class="tiny">[DONE]</text>
          </g>
        {/if}
        {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Aliases only; SSE carries text, not these IDs.', '别名只用于讲解；SSE 传文本，不传这些 ID。')}</text>{/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Aliases only; SSE text · buffering omitted.' : 'Fixed Dynamo path; serialization and socket buffering are omitted.', phone ? '别名只用于讲解；SSE 传文本；不展开缓冲。' : '固定 Dynamo 路径；不展开序列化和 socket 缓冲。')}</text>
      {:else if step === 8}
        <text x={phone ? 18 : 36} y="30" class="title">{t('Put the timers at the client', '在客户端放计时点')}</text>
        {#if phone}
          <text x="18" y="48" class="label">{t('same rid=r0 · orange = deltas · blue = times', '同一 rid=r0 · 橙 = delta · 蓝 = 时间')}</text>
          <text x="18" y="68" class="label">{t('cards not to scale', '卡片不按比例')}</text>
        {:else}
          <text x="36" y="55" class="label">{t('same rid=r0 stream:true request · orange = deltas · blue = times · arrows not to scale', '同一条 rid=r0 的 stream:true 请求 · 橙 = delta · 蓝 = 时间 · 箭头不按比例')}</text>
        {/if}
        {#if !phone}
          {#each [
            { x: 40, top: 'rid=r0 · SENT', topZh: 'rid=r0 · 发出', time: DEMO_REQUEST_SENT_MS, orange: false },
            { x: 270, top: 'rid=r0 · DELTA 1', topZh: 'rid=r0 · 第 1 个 delta', time: DEMO_FIRST_TOKEN_MS, orange: true },
            { x: 500, top: 'rid=r0 · LAST', topZh: 'rid=r0 · 末个 delta', time: DEMO_LAST_TOKEN_MS, orange: true },
          ] as event, i}
            <g opacity={phase >= (i === 0 ? 0 : i === 1 ? 1 : 2) ? 1 : 0}>
              <rect x={event.x} y="90" width="180" height="91" rx="12" fill={event.orange ? 'var(--gen-soft)' : 'var(--bg)'} stroke={event.orange ? 'var(--gen)' : 'var(--line)'} />
              <text x={event.x + 90} y="124" text-anchor="middle" class="small strong">{i === 2 && arrivalIndex === 3 ? t('rid=r0 · t0 · LAST', 'rid=r0 · t0 · 末个') : i === 2 ? `rid=r0 · ${t(arrivalTop, arrivalTopZh)}` : t(event.top, event.topZh)}</text>
              <text x={event.x + 90} y="158" text-anchor="middle" class="result">{i === 2 ? tokenTimes[arrivalIndex] : event.time} ms</text>
            </g>
          {/each}
          <g opacity={phase >= 1 ? 1 : 0}>
            <line x1="220" y1="136" x2="260" y2="136" stroke="var(--accent)" stroke-width="3" marker-end="url(#serve-arrow-blue)" />
            <text x="245" y="78" text-anchor="middle" class="delta">TTFT</text>
            <text x="245" y="207" text-anchor="middle" class="result">+{DEMO_TTFT_MS} ms</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0}>
            <line x1="450" y1="136" x2="490" y2="136" stroke="var(--accent)" stroke-width="3" marker-end="url(#serve-arrow-blue)" />
            <text x="475" y="78" text-anchor="middle" class="delta">{arrivalIndex} ITL</text>
            <text x="475" y="207" text-anchor="middle" class="result">+{gapsSoFar} ms</text>
          </g>
          <g opacity={phase >= 5 ? 1 : 0}>
            <rect x="40" y="234" width="640" height="91" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="360" y="269" text-anchor="middle" class="result">E2E = {DEMO_LAST_TOKEN_MS} − {DEMO_REQUEST_SENT_MS} = {DEMO_TTFT_MS} + {DEMO_ITL_TOTAL_MS} = {DEMO_E2E_MS} ms</text>
            <text x="360" y="304" text-anchor="middle" class="small">{DEMO_ITL_TOTAL_MS} ms = {DEMO_ITL_GAPS_MS.join(' + ')} ms · 4 {t('deltas carry 4 tokens ≤ cap', '个 delta 携带 4 个 token ≤ 上限')} {DYNAMO_SMOKE_MAX_TOKENS}</text>
          </g>
        {:else}
          {#each [
            { x: 20, title: 'SENT', titleZh: '发出', time: DEMO_REQUEST_SENT_MS },
            { x: 74, title: 'delta 1', titleZh: '第 1 个', time: tokenTimes[0] },
            { x: 128, title: 'delta 2', titleZh: '第 2 个', time: tokenTimes[1] },
            { x: 182, title: 'delta 3', titleZh: '第 3 个', time: tokenTimes[2] },
            { x: 236, title: 'LAST', titleZh: '末个', time: tokenTimes[3] },
          ] as event, i}
            <g opacity={phase >= i ? 1 : 0}>
              <rect x={event.x} y="82" width="48" height="66" rx="8" fill={i === 0 ? 'var(--bg)' : 'var(--gen-soft)'} stroke={i === 0 ? 'var(--line)' : 'var(--gen)'} />
              <text x={event.x + 24} y={i === 4 ? 98 : 105} text-anchor="middle" class="tiny strong">{t(event.title, event.titleZh)}</text>
              {#if i === 4}<text x={event.x + 24} y="116" text-anchor="middle" class="tiny">t0</text>{/if}
              <text x={event.x + 24} y={i === 4 ? 137 : 131} text-anchor="middle" class="tiny">{event.time} ms</text>
            </g>
          {/each}
          <g opacity={phase >= 1 ? 1 : 0}>
            <text x="150" y="174" text-anchor="middle" class="delta">TTFT = {DEMO_FIRST_TOKEN_MS} − {DEMO_REQUEST_SENT_MS} = {DEMO_TTFT_MS} ms</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0}>
            <text x="150" y="196" text-anchor="middle" class="delta">{arrivalIndex} ITL = {gapsSoFar} ms = {DEMO_ITL_GAPS_MS.slice(0, arrivalIndex).join(' + ')}</text>
          </g>
          <g opacity={phase >= 5 ? 1 : 0}>
            <rect x="20" y="200" width="260" height="64" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="224" text-anchor="middle" class="result">E2E = {DEMO_LAST_TOKEN_MS} − {DEMO_REQUEST_SENT_MS} = {DEMO_TTFT_MS} + {DEMO_ITL_TOTAL_MS} = {DEMO_E2E_MS} ms</text>
            <text x="150" y="248" text-anchor="middle" class="tiny">{DEMO_ITL_TOTAL_MS} ms = {DEMO_ITL_GAPS_MS.join(' + ')} · 4 delta = 4 token ≤ {DYNAMO_SMOKE_MAX_TOKENS}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('What did this one stream actually prove?', '这一条流到底证明了什么？')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Ch. 1 times · 1 token per delta here.' : 'Chapter 1 constructed times; one token per delta here, but real SSE events may differ.', phone ? '第 1 章构造时间；本例 1 delta = 1 token。' : '第 1 章构造时间；本例每个 delta 一个 token，真实 SSE 事件未必如此。')}</text>
      {:else if step === 9}
        <text x={phone ? 18 : 36} y="30" class="title">{t('A service verification record', '服务验证记录')}</text>
        <text x={phone ? 18 : 36} y="55" class="label">{t(phone ? 'blue = recorded · orange = missing' : 'record = evidence to recheck · blue = recorded · orange = missing', '蓝 = 已记录 · 橙 = 还缺')}</text>
        {#if !phone}
          <rect x="30" y="82" width="320" height="278" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="46" y="110" class="section">SETUP</text>
          {#each [
            { y: 140, text: `VERSION · Dynamo ${DYNAMO_VERSION_SHORT}`, textZh: `版本 · Dynamo ${DYNAMO_VERSION_SHORT}` },
            { y: 180, text: `CONFIG · ${DYNAMO_NUM_NODES} nodes · 4 / node · TP ${DYNAMO_TP_SIZE} · <model>`, textZh: `配置 · ${DYNAMO_NUM_NODES} 节点 · 4 / node · TP ${DYNAMO_TP_SIZE} · <model>` },
            { y: 220, text: 'HARDWARE · GPU + memory: ______', textZh: '硬件 · GPU + 显存：______', missing: true },
            { y: 260, text: `ENTRY · HTTP :${DYNAMO_HTTP_PORT} · stream:true`, textZh: `入口 · HTTP :${DYNAMO_HTTP_PORT} · stream:true` },
          ] as row}
            <text x="46" y={row.y} class="small" style:fill={row.missing ? 'var(--gen)' : 'var(--accent)'}>{t(row.text, row.textZh)}</text>
          {/each}
          <rect x="370" y="82" width="320" height="278" rx="12" fill="var(--bg)" stroke="var(--gen)" />
          <text x="386" y="110" class="section">EVIDENCE · FILL ON A REAL RUN</text>
          <g opacity={phase >= 1 ? 1 : 0}>
            <text x="386" y="140" class="small" style:fill="var(--gen)">{t('LOGS · startup + errors: ______', '日志 · 启动 + 错误：______')}</text>
            <text x="386" y="180" class="small" style:fill="var(--gen)">{t('WARMUP · practice requests: ______', '预热 · 计时前练习请求：______')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0}>
            <text x="386" y="220" class="small" style:fill="var(--gen)">{t('RUNS · success: ___ / ___', '运行 · 成功：___ / ___')}</text>
            <text x="386" y="260" class="small" style:fill="var(--gen)">EACH RUN · TTFT · ITL · E2E</text>
          </g>
          <text x="386" y="300" class="small" style:fill="var(--gen)" opacity={phase >= 3 ? 1 : 0}>{t('OUTPUT · expected answer: ______', '输出 · 期望回答：______')}</text>
          <g opacity={phase >= 4 ? 1 : 0}>
            <rect x="30" y="376" width="660" height="44" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="360" y="395" text-anchor="middle" class="tiny strong">{t('NOT VERIFIED HERE', '本实验未验证')}</text>
            <text x="360" y="412" text-anchor="middle" class="tiny">{t('multi-node readiness · quality · speed', '多节点就绪 · 质量 · 速度')}</text>
          </g>
        {:else}
          <rect x="20" y="82" width="260" height="220" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="36" y="110" class="section">SETUP</text>
          {#each [
            { y: 140, text: `VERSION · Dynamo ${DYNAMO_VERSION_SHORT}`, textZh: `版本 · Dynamo ${DYNAMO_VERSION_SHORT}` },
            { y: 180, text: `CONFIG · ${DYNAMO_NUM_NODES} nodes · 4 / node · TP ${DYNAMO_TP_SIZE}`, textZh: `配置 · ${DYNAMO_NUM_NODES} 节点 · 4 / node · TP ${DYNAMO_TP_SIZE}` },
            { y: 220, text: 'HARDWARE · GPU + memory: ______', textZh: '硬件 · GPU + 显存：______', missing: true },
            { y: 260, text: `ENTRY · HTTP :${DYNAMO_HTTP_PORT} · stream:true`, textZh: `入口 · HTTP :${DYNAMO_HTTP_PORT} · stream:true` },
          ] as row}
            <text x="36" y={row.y} class="tiny" style:fill={row.missing ? 'var(--gen)' : 'var(--accent)'}>{t(row.text, row.textZh)}</text>
          {/each}
          <rect x="20" y="320" width="260" height="270" rx="12" fill="var(--bg)" stroke="var(--gen)" />
          <text x="36" y="346" class="section">EVIDENCE · FILL ON A REAL RUN</text>
          <g opacity={phase >= 1 ? 1 : 0}>
            <text x="36" y="380" class="tiny" style:fill="var(--gen)">{t('LOGS · startup + errors: ______', '日志 · 启动 + 错误：______')}</text>
            <text x="36" y="420" class="tiny" style:fill="var(--gen)">{t('WARMUP · practice requests: ______', '预热 · 计时前练习请求：______')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0}>
            <text x="36" y="460" class="tiny" style:fill="var(--gen)">{t('RUNS · success: ___ / ___', '运行 · 成功：___ / ___')}</text>
            <text x="36" y="500" class="tiny" style:fill="var(--gen)">EACH RUN · TTFT · ITL · E2E</text>
          </g>
          <text x="36" y="540" class="tiny" style:fill="var(--gen)" opacity={phase >= 3 ? 1 : 0}>{t('OUTPUT · expected answer: ______', '输出 · 期望回答：______')}</text>
          <g opacity={phase >= 4 ? 1 : 0}>
            <rect x="20" y="610" width="260" height="56" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="634" text-anchor="middle" class="small strong">{t('NOT VERIFIED HERE', '本实验未验证')}</text>
            <text x="150" y="656" text-anchor="middle" class="tiny">{t('multi-node readiness · quality · speed', '多节点就绪 · 质量 · 速度')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Blanks are unrecorded, not zero.', '空白表示没记录，不表示 0。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? "Next: slime's answers → training → new weights" : 'Next: how does slime connect answers, training and new weights in a loop?', phone ? '下一章：slime 怎样重复回答 → 训练 → 新权重？' : '下一章：slime 怎样连成回答、训练和新权重的循环？')}</text>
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
  .code { font-family: var(--mono); font-size: 14px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .timestamp { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .delta { font-family: var(--mono); font-size: 12px; font-weight: 650; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .tiny { font-size: 10px; }
    .timestamp { font-size: 12px; }
    .section { font-size: 14px; }
    .code { font-size: 12px; }
    .delta { font-size: 11px; }
    .result { font-size: 12px; }
  }
</style>
