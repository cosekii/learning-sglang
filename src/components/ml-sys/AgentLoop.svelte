<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import * as N from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Request r1 records A → T → B: model call, tool result, model answer. agent_name = tool_agent selects ToolAgentLoop to own that record.',
    captionZh: 'r1 依次记录模型 A、工具 T、模型 B。agent_name = tool_agent 选中 ToolAgentLoop 管理这份记录。',
    title: 'One request: model → tool → model', titleZh: '一个请求：模型 → 工具 → 模型',
    mobileTitle: 'r1: model → tool → model', mobileTitleZh: 'r1：模型 → 工具 → 模型',
    foot: 'Constructed request and record; registry behavior follows pinned verl.', footZh: '构造请求与记录；registry 行为依据固定 verl 源码。',
    mobileFoot: 'Constructed request · pinned registry rules.', mobileFootZh: '构造请求 · 固定 registry 规则。',
    phaseCount: 7, desktopH: 700, phoneH: 960,
  }, {
    caption: "New request_id u picks S1 because its assignment count is lower. ToolAgentLoop appends S1's A(3); mask 1 marks model tokens for the training loss.",
    captionZh: '新 u 选择计数更小的 S1。ToolAgentLoop 追加 S1 的 3 个 A token；mask=1 把模型 token 选入训练 loss。',
    title: 'Generate A through token IDs', titleZh: '用 token ID 生成 A',
    mobileTitle: 'A: token IDs in and out', mobileTitleZh: 'A：token ID 进出',
    foot: 'Constructed IDs and counts; assignment count is not active load.', footZh: '构造 ID 和计数；分配计数不是当前负载。',
    mobileFoot: 'Constructed IDs · count ≠ active load.', mobileFootZh: '构造 ID · 计数 ≠ 当前负载。',
    phaseCount: 5, desktopH: 740, phoneH: 1100,
  }, {
    caption: 'The parser makes add(390, 1); the tool returns 391 as T0 and T1. One instance goes created → executing → released; an exception exits the loop before T appends.',
    captionZh: 'parser 把 A 变成 add(390, 1)，工具返回 391，再得到 T0、T1。同一实例经历 created→executing→released；异常退出 loop，本轮 T 不追加。',
    title: 'Parse add(390, 1), execute, release', titleZh: '解析 add(390, 1)，执行并释放',
    mobileTitle: 'parse → 391 → T IDs', mobileTitleZh: '解析 → 391 → T ID',
    foot: 'Constructed parser text, arguments, result and IDs; no external tool or tokenizer ran.', footZh: '构造 parser 文本、参数、结果和 ID；未运行外部工具或 tokenizer。',
    mobileFoot: 'Constructed text, result and IDs · no tool ran.', mobileFootZh: '构造文本、结果和 ID · 未运行工具。',
    phaseCount: 6, desktopH: 760, phoneH: 1100,
  }, {
    caption: 'T(2) and GEN(1) fit after A(3), joining with mask 0. Same u sends P+A+T+GEN to S1; B(4) joins with mask 1.',
    captionZh: 'T 的 2 个 token 和 1 个 GEN 能放在 A 后，都标 mask=0。同一个 u 把 P+A+T+GEN 送到 S1；返回的 4 个 B token 标 mask=1。',
    title: 'Append T and GEN, then reuse S1 for B', titleZh: '加入 T 和 GEN，再复用 S1 生成 B',
    mobileTitle: 'T + GEN fit · B reuses S1', mobileTitleZh: '加入 T + GEN · B 复用 S1',
    foot: 'Continuation needs used + tool + GEN < response_length; equality stops.', footZh: '只有 已用 + 工具 + GEN < response_length 才继续；相等也停止。',
    mobileFoot: 'Strict < · equality stops without appending T + GEN.', mobileFootZh: '严格小于 · 相等时不追加 T + GEN。',
    phaseCount: 7, desktopH: 720, phoneH: 1050,
  }, {
    caption: 'B has no tool call, so this request stops with ten real tokens. Other gates stop on limits, tool exceptions, or tool IDs that do not fit.',
    captionZh: 'B 没有工具调用，所以本请求留下 10 个真实 token 后停止。其他出口由长度、轮次、工具异常或工具 ID 放不下触发。',
    title: 'Stop at the first failed gate', titleZh: '在第一个满足的出口停止',
    mobileTitle: 'B: no tool call → stop', mobileTitleZh: 'B：没有工具调用 → 停止',
    foot: 'The gates are alternatives, not six events in this request.', footZh: '这些出口是不同情况，不是本请求连续发生六件事。',
    mobileFoot: 'Alternative gates · not six events in this run.', mobileFootZh: '不同出口 · 本请求没有连续发生六件事。',
    phaseCount: 6, desktopH: 850, phoneH: 1250,
  }, {
    caption: `The worker pads ten tokens to twelve; each mask feeds its own consumer. In ${N.PARALLEL_TOOLS.requestId}, can ${N.PARALLEL_TOOLS.calls[0].expression} and ${N.PARALLEL_TOOLS.calls[1].expression} share their waiting?`,
    captionZh: `worker 把 10 个 token 补到 12 格，两种 mask 各有消费者。${N.PARALLEL_TOOLS.requestId} 的 ${N.PARALLEL_TOOLS.calls[0].expression} 和 ${N.PARALLEL_TOOLS.calls[1].expression} 能共享哪段等待？`,
    title: 'Right-pad for a rectangular training batch', titleZh: '右侧补格，组成矩形训练 batch',
    mobileTitle: 'pad to 12 → batch, model, loss', mobileTitleZh: '补到 12 格 → batch、模型、loss',
    foot: "Constructed IDs and a new r2 row; p is the tokenizer's pad ID, not assumed to be 0.", footZh: '构造 ID 和新 r2 行；p 是 tokenizer 的填充 ID，不假设为 0。',
    mobileFoot: 'Constructed IDs + new r2 · p = pad ID.', mobileFootZh: '构造 ID + 新 r2 · p = 填充 ID。',
    phaseCount: 5, desktopH: 680, phoneH: 254,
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
  $effect(() => {
    const count = steps[step].phaseCount;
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
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  const interactionRecord = [
    { id: 'A', kind: 'model call', kindZh: '模型调用', text: `add(${N.AGENT_LOOP.leftOperand}, ${N.AGENT_LOOP.rightOperand})`, note: 'asks the tool', noteZh: '请求工具计算' },
    { id: 'T', kind: 'tool result', kindZh: '工具结果', text: `${N.AGENT_LOOP.toolResult}`, note: 'answers the tool call', noteZh: '返回计算结果' },
    { id: 'B', kind: 'model answer', kindZh: '模型回答', text: `${N.AGENT_LOOP.leftOperand} + ${N.AGENT_LOOP.rightOperand} = ${N.AGENT_LOOP.toolResult}`, note: 'answers the user', noteZh: '回答用户' },
  ];
  const parserText = [
    '<tool_call>{"name":"add",',
    `"arguments":{"a":${N.AGENT_LOOP.leftOperand},"b":${N.AGENT_LOOP.rightOperand}}}</tool_call>`,
  ];
  const parserPhoneText = [
    parserText[0],
    `"arguments":{"a":${N.AGENT_LOOP.leftOperand},`,
    `"b":${N.AGENT_LOOP.rightOperand}}}</tool_call>`,
  ];
  const functionCallText = `name = "add" · arguments = '{"a": ${N.AGENT_LOOP.leftOperand}, "b": ${N.AGENT_LOOP.rightOperand}}'`;
  const instanceState = $derived(phase < 2 ? 'absent' : phase === 2 ? 'created' : phase === 3 ? 'executing' : 'released');
  const instanceStateZh = $derived(phase < 2 ? '不存在' : phase === 2 ? '已创建' : phase === 3 ? '执行中' : '已释放');
  const responseTape = [
    ...N.AGENT_LOOP.A.map((id) => ({ id, kind: 'model', at: 1 })),
    ...N.AGENT_LOOP.T.map((id) => ({ id, kind: 'tool', at: 2 })),
    ...N.AGENT_LOOP.GEN.map((id) => ({ id, kind: 'tool', at: 2 })),
    ...N.AGENT_LOOP.B.map((id) => ({ id, kind: 'model', at: 5 })),
  ];
  const maskCells = N.AGENT_LOOP.responseIds.map((id, i) => ({
    id,
    raw: N.AGENT_LOOP.rawMask[i],
    attention: N.AGENT_LOOP.attention[i],
    final: N.AGENT_LOOP.finalMask[i],
    kind: i >= N.AGENT_LOOP.realTokens ? 'pad' : N.AGENT_LOOP.rawMask[i] === 1 ? 'model' : 'tool',
  }));
  const stopGates = [
    { title: 'response budget: len(mask) ≥ 12', titleZh: '长度：len(mask) ≥ 12', body: 'model span already appended', bodyZh: '模型片段已经追加', at: 3, current: false },
    { title: 'assistant-turn cap reached', titleZh: '达到 assistant 轮次上限', body: 'stop before parsing tools', bodyZh: '在解析工具前停止', at: 3, current: false },
    { title: 'user-turn cap reached', titleZh: '达到 user 轮次上限', body: 'stop before parsing tools', bodyZh: '在解析工具前停止', at: 3, current: false },
    { title: 'tool_calls = [] · this request', titleZh: 'tool_calls = [] · 本请求', body: 'B remains · stop with 10 real tokens', bodyZh: 'B 保留 · 留下 10 个真实 token', at: 2, current: true },
    { title: 'any gathered Exception', titleZh: '汇总结果中有 Exception', body: 'that iteration’s tool IDs and GEN never append', bodyZh: '本轮工具 ID 和 GEN 不追加', at: 4, current: false },
    { title: 'used + tool + GEN ≥ response_length', titleZh: '已用 + 工具 + GEN ≥ response_length', body: 'encoded tool IDs and GEN never append', bodyZh: '编码后的工具 ID 和 GEN 不追加', at: 5, current: false },
  ];
</script>

<figure class="viz agent-loop" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg class:mask-step={step === 5} viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <defs>
        <marker id="agent-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" /></marker>
        <marker id="agent-tool-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--gen)" /></marker>
      </defs>
      <text x={phone ? 18 : 36} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
        <text x={phone ? 18 : 36} y="58" class="label">request r1 · user: "What is {N.AGENT_LOOP.leftOperand} + {N.AGENT_LOOP.rightOperand}?"</text>
        <rect x={phone ? 25 : 36} y="82" width={phone ? 250 : 648} height="64" rx="11" fill="var(--panel)" stroke="var(--line)" />
        <text x={phone ? 150 : 56} y="110" text-anchor={phone ? 'middle' : 'start'} class="small strong">request r1</text>
        <text x={phone ? 150 : 56} y="135" text-anchor={phone ? 'middle' : 'start'} class="mono">agent_name = tool_agent</text>
        <text x={phone ? 25 : 36} y={phone ? 160 : 169} class="tiny strong">{t('the record, in execution order', '按执行顺序排列的记录')}</text>
        {#each interactionRecord as item, i}
          {@const x = phone ? 45 : 36 + i * 232}
          {@const y = phone ? 172 + i * 92 : 180}
          <g data-record={item.id} opacity={phase >= i + 1 ? 1 : 0} class="reveal">
            <rect {x} {y} width={phone ? 210 : 184} height={phone ? 68 : 96} rx="11" fill={item.id === 'T' ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={item.id === 'T' ? 'var(--gen)' : 'var(--accent)'} />
            <text x={x + (phone ? 105 : 92)} y={y + (phone ? 21 : 25)} text-anchor="middle" class="small strong">{item.id} · {t(item.kind, item.kindZh)}</text>
            <text x={x + (phone ? 105 : 92)} y={y + (phone ? 43 : 57)} text-anchor="middle" class="mono">{item.text}</text>
            <text x={x + (phone ? 105 : 92)} y={y + (phone ? 60 : 82)} text-anchor="middle" class="tiny">{t(item.note, item.noteZh)}</text>
          </g>
          {#if i < interactionRecord.length - 1}
            {#if phone}
              <line x1="150" y1={y + 68} x2="150" y2={y + 86} stroke="var(--accent)" stroke-width="2.5" marker-end="url(#agent-arrow)" opacity={phase >= i + 2 ? 1 : 0} />
            {:else}
              <line x1={x + 184} y1="228" x2={x + 224} y2="228" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#agent-arrow)" opacity={phase >= i + 2 ? 1 : 0} />
            {/if}
          {/if}
        {/each}
        <text x={W / 2} y={phone ? 452 : 306} text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0}>same r1 · A → T → B</text>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <rect x={phone ? 45 : 36} y={phone ? 480 : 336} width={phone ? 210 : 270} height={phone ? 60 : 70} rx="11" fill="var(--panel)" stroke="var(--accent)" />
          <text x={phone ? 150 : 171} y={phone ? 505 : 364} text-anchor="middle" class="small strong">AgentLoopWorker</text>
          <text x={phone ? 150 : 171} y={phone ? 529 : 390} text-anchor="middle" class="tiny">{t('registry: agent_name → loop', 'registry：agent_name → loop')}</text>
          {#if phone}
            <line x1="150" y1="540" x2="150" y2="556" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#agent-arrow)" />
          {:else}
            <line x1="306" y1="371" x2="406" y2="371" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#agent-arrow)" />
          {/if}
          <rect data-owner="tool-agent" x={phone ? 45 : 414} y={phone ? 562 : 336} width={phone ? 210 : 270} height={phone ? 60 : 70} rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 150 : 549} y={phone ? 587 : 364} text-anchor="middle" class="small strong">ToolAgentLoop</text>
          <text x={phone ? 150 : 549} y={phone ? 611 : 390} text-anchor="middle" class="tiny">{t('owns r1’s interaction record', '管理 r1 的交互记录')}</text>
        </g>
        <g opacity={phase >= 5 ? 1 : 0} class="reveal">
          <rect x={phone ? 45 : 36} y={phone ? 650 : 440} width={phone ? 210 : 310} height={phone ? 80 : 110} rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 150 : 191} y={phone ? 675 : 468} text-anchor="middle" class="tiny strong">ToolAgentLoop · {t('interaction owner', '交互管理者')}</text>
          <text x={phone ? 150 : 191} y={phone ? 704 : 503} text-anchor="middle" class="tiny">{t('parse A · run tool · append T', '解析 A · 调用工具 · 加入 T')}</text>
          <text x={phone ? 150 : 191} y={phone ? 725 : 530} text-anchor="middle" class="tiny">{t('turns + response mask', '轮次 + response mask')}</text>
          {#if phone}
            <line x1="150" y1="730" x2="150" y2="749" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#agent-arrow)" />
          {:else}
            <line x1="346" y1="495" x2="368" y2="495" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#agent-arrow)" />
          {/if}
          <rect x={phone ? 45 : 374} y={phone ? 755 : 440} width={phone ? 210 : 310} height={phone ? 80 : 110} rx="11" fill="var(--panel)" stroke="var(--muted)" />
          <text x={phone ? 150 : 529} y={phone ? 780 : 468} text-anchor="middle" class="tiny strong">SGLangRollout · {t('token generator', 'token 生成器')}</text>
          <text x={phone ? 150 : 529} y={phone ? 809 : 503} text-anchor="middle" class="tiny">{t('generate A · generate B', '生成 A · 生成 B')}</text>
          <text x={phone ? 150 : 529} y={phone ? 830 : 530} text-anchor="middle" class="tiny">prompt_ids → response_ids</text>
          <text x={W / 2} y={phone ? 852 : 572} text-anchor="middle" class="small">{t('both owners hand r1’s record back and forth', '两个管理者交接同一份 r1 记录')}</text>
        </g>
        <g opacity={phase >= 6 ? 1 : 0} class="reveal">
          <text x={phone ? 25 : 36} y={phone ? 870 : 590} class="small">·</text>
          <text x={phone ? 39 : 50} y={phone ? 870 : 590} class={phone ? 'tiny' : 'small'}>{t('missing agent_name field → single_turn_agent', '没有 agent_name 字段 → single_turn_agent')}</text>
          <text x={phone ? 25 : 36} y={phone ? 900 : 620} class="small">·</text>
          <text x={phone ? 39 : 50} y={phone ? 900 : 620} class={phone ? 'tiny' : 'small'}>{t('unknown name → assert; no silent fallback', '未注册名字 → assert；不悄悄换 loop')}</text>
        </g>
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small" opacity={phase >= 6 ? 1 : 0}>{t('Next: how does the first model call reach a server?', '下一步：第一次模型调用怎样到达 server？')}</text>
      {/if}
      {#if step === 1}
        <text x={phone ? 18 : 36} y="58" class="label">request_id = u · {t('created once for this run', '本次运行只创建一次')}</text>
        {#if !phone}
          <rect x="36" y="88" width="170" height="82" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x="121" y="118" text-anchor="middle" class="small strong">prompt_ids = P</text>
          <text x="121" y="146" text-anchor="middle" class="tiny">{t('P = initial prompt IDs', 'P = 初始 prompt ID')}</text>
          <line x1="206" y1="129" x2="254" y2="129" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#agent-arrow)" opacity={phase >= 2 ? 1 : 0} />
          <rect x="260" y="88" width="210" height="82" rx="11" fill="var(--panel)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="365" y="109" text-anchor="middle" class="tiny strong">AsyncLLMServerManager</text>
          <text x="365" y="133" text-anchor="middle" class="tiny">{t('new ID → least count', '新 ID → 最小分配计数')}</text>
          <text x="365" y="157" text-anchor="middle" class="tiny">{t('existing ID → stored server', '已有 ID → 原 server')}</text>
          <rect x="500" y="82" width="80" height="66" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="540" y="110" text-anchor="middle" class="small strong">S0</text>
          <text x="540" y="134" text-anchor="middle" class="tiny">count = 2</text>
          <rect data-server-selected="S1" x="596" y="82" width="88" height="66" rx="10" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="640" y="110" text-anchor="middle" class="small strong">S1</text>
          <text x="640" y="134" text-anchor="middle" class="tiny">count = 1</text>
          <g opacity={phase >= 1 ? 1 : 0} class="reveal">
            <text x="592" y="184" text-anchor="middle" class="result">min(2, 1) → S1</text>
            <text x="360" y="212" text-anchor="middle" class="small">new u → S1 · assigned IDs: 1 + 1 = 2</text>
            <text data-existing-assignment x="360" y="240" text-anchor="middle" class="small">{t('same u again → stored S1 · assigned IDs stay 2', '同一个 u 再次到来 → 原 S1 · 分配 ID 数保持 2')}</text>
            <line x1="470" y1="129" x2="588" y2="129" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#agent-arrow)" />
          </g>
          <g opacity={phase >= 2 ? 1 : 0} class="reveal" transform="translate(0,20)">
            <rect x="120" y="245" width="480" height="72" rx="11" fill="var(--panel)" stroke="var(--accent)" />
            <text x="360" y="274" text-anchor="middle" class="small strong">S1 · token IDs in → token IDs out</text>
            <text x="360" y="300" text-anchor="middle" class="tiny">AsyncSGLangServer → rollout worker → engine</text>
            <text data-sticky-purpose x="360" y="336" text-anchor="middle" class="small">{t('same S1 can reuse prefix/KV state · no cache hit shown', '同一个 S1 可复用 prefix/KV state · 未展示缓存命中')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal" transform="translate(0,30)">
            <text x="360" y="356" text-anchor="middle" class="small strong">{t('returned model span A', '返回的模型片段 A')}</text>
            {#each N.AGENT_LOOP.A as id, i}
              <rect x={270 + i * 64} y="378" width="58" height="48" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={299 + i * 64} y="408" text-anchor="middle" class="small strong">{id}</text>
            {/each}
          </g>
          <g opacity={phase >= 4 ? 1 : 0} class="reveal" transform="translate(0,30)">
            <text x="70" y="485" class="small strong">{t('accumulated IDs', '累积的 ID')}</text>
            <rect x="70" y="505" width="80" height="52" rx="7" fill="var(--panel)" stroke="var(--line)" />
            <text x="110" y="537" text-anchor="middle" class="small strong">P</text>
            {#each N.AGENT_LOOP.A as id, i}
              <rect data-appended-a={id} x={170 + i * 78} y="505" width="72" height="52" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={206 + i * 78} y="537" text-anchor="middle" class="small strong">{id}</text>
              <text x={206 + i * 78} y="580" text-anchor="middle" class="tiny">mask = 1</text>
            {/each}
            <rect x="490" y="485" width="180" height="92" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="580" y="520" text-anchor="middle" class="result">assistant_turns = 1</text>
            <text x="580" y="550" text-anchor="middle" class="tiny">{t('mask 1 = model token', 'mask 1 = 模型 token')}</text>
          </g>
          <g data-mask-consumer="loss" opacity={phase >= 4 ? 1 : 0} class="reveal">
            <rect x="70" y="622" width="600" height="50" rx="11" fill="var(--panel)" stroke="var(--accent)" />
            <text x="370" y="643" text-anchor="middle" class="small strong">response_mask → training loss · mask 1 = model tokens</text>
            <text x="370" y="665" text-anchor="middle" class="tiny">{t('loss is the error used to update weights', 'loss 是用来更新模型权重的误差')}</text>
          </g>
        {:else}
          <rect x="45" y="82" width="210" height="68" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x="150" y="110" text-anchor="middle" class="small strong">prompt_ids = P</text>
          <text x="150" y="136" text-anchor="middle" class="tiny">{t('P = initial prompt IDs', 'P = 初始 prompt ID')}</text>
          <line x1="150" y1="150" x2="150" y2="176" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#agent-arrow)" opacity={phase >= 2 ? 1 : 0} />
          <rect x="35" y="181" width="230" height="76" rx="11" fill="var(--panel)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="150" y="202" text-anchor="middle" class="tiny strong">AsyncLLMServerManager</text>
          <text x="150" y="226" text-anchor="middle" class="tiny">{t('new ID → least count', '新 ID → 最小分配计数')}</text>
          <text x="150" y="249" text-anchor="middle" class="tiny">{t('existing ID → stored server', '已有 ID → 原 server')}</text>
          <rect x="35" y="279" width="105" height="62" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="87" y="306" text-anchor="middle" class="small strong">S0</text>
          <text x="87" y="329" text-anchor="middle" class="tiny">count = 2</text>
          <rect data-server-selected="S1" x="160" y="279" width="105" height="62" rx="10" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="212" y="306" text-anchor="middle" class="small strong">S1</text>
          <text x="212" y="329" text-anchor="middle" class="tiny">count = 1</text>
          <g opacity={phase >= 1 ? 1 : 0} class="reveal">
            <text x="150" y="377" text-anchor="middle" class="result">min(2, 1) → S1</text>
            <text x="150" y="405" text-anchor="middle" class="tiny">new u → S1 · assigned IDs: 1 + 1 = 2</text>
            <text data-existing-assignment x="150" y="433" text-anchor="middle" class="tiny">{t('same u again → stored S1 · IDs stay 2', '同一个 u 再到原 S1 · 分配 ID 数保持 2')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} class="reveal" transform="translate(0,30)">
            <rect x="35" y="435" width="230" height="76" rx="11" fill="var(--panel)" stroke="var(--accent)" />
            <text x="150" y="463" text-anchor="middle" class="small strong">S1 · token IDs in → out</text>
            <text x="150" y="489" text-anchor="middle" class="tiny">server → worker → engine</text>
            <text data-sticky-purpose x="150" y="536" text-anchor="middle" class="tiny">{t('same S1 · prefix/KV reuse possible, not proven', '同一个 S1 · 可复用 prefix/KV，未证明命中')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal" transform="translate(0,40)">
            <text x="150" y="550" text-anchor="middle" class="small strong">{t('returned A', '返回的 A')}</text>
            {#each N.AGENT_LOOP.A as id, i}
              <rect x={43 + i * 74} y="572" width="64" height="48" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={75 + i * 74} y="602" text-anchor="middle" class="small strong">{id}</text>
            {/each}
          </g>
          <g opacity={phase >= 4 ? 1 : 0} class="reveal" transform="translate(0,40)">
            <text x="35" y="665" class="small strong">{t('accumulated IDs', '累积的 ID')}</text>
            <rect x="35" y="687" width="48" height="52" rx="7" fill="var(--panel)" stroke="var(--line)" />
            <text x="59" y="719" text-anchor="middle" class="small strong">P</text>
            {#each N.AGENT_LOOP.A as id, i}
              <rect data-appended-a={id} x={93 + i * 58} y="687" width="52" height="52" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={119 + i * 58} y="719" text-anchor="middle" class="small strong">{id}</text>
              <text x={119 + i * 58} y="762" text-anchor="middle" class="tiny">mask=1</text>
            {/each}
            <rect x="35" y="820" width="230" height="86" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="855" text-anchor="middle" class="result">assistant_turns = 1</text>
            <text x="150" y="884" text-anchor="middle" class="tiny">{t('mask 1 = model token', 'mask 1 = 模型 token')}</text>
          </g>
          <g data-mask-consumer="loss" opacity={phase >= 4 ? 1 : 0} class="reveal">
            <rect x="25" y="972" width="250" height="58" rx="11" fill="var(--panel)" stroke="var(--accent)" />
            <text x="150" y="995" text-anchor="middle" class="small strong">response_mask → training loss</text>
            <text x="150" y="1018" text-anchor="middle" class="tiny">{t('mask 1 = model tokens · loss updates weights', 'mask 1 = 模型 token · loss 更新权重')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small" opacity={phase >= 4 ? 1 : 0}>{t('Next: what happens when A contains a tool call?', '下一步：A 里有工具调用时会发生什么？')}</text>
      {/if}
      {#if step === 2}
        <text x={phone ? 18 : 36} y="58" class="label">{t('A stays in the record with mask 1', 'A 已以 mask 1 留在记录里')}</text>
        {#each N.AGENT_LOOP.A as id, i}
          <rect x={phone ? 62 + i * 64 : 252 + i * 76} y="84" width={phone ? 54 : 66} height="48" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 89 + i * 64 : 285 + i * 76} y="114" text-anchor="middle" class="small strong">{id}</text>
          <text x={phone ? 89 + i * 64 : 285 + i * 76} y="151" text-anchor="middle" class="tiny">mask=1</text>
        {/each}
        <text data-instance-state={instanceState} x={phone ? 282 : 684} y={phone ? 76 : 58} text-anchor="end" class="tiny strong">{t(`success i: ${instanceState}`, `成功路径 i：${instanceStateZh}`)}</text>
        {#if !phone}
          <g opacity={phase >= 1 ? 1 : 0} class="reveal">
            <rect x="34" y="170" width="650" height="120" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="56" y="194" class="small strong">{t('constructed parser input · decoded A text', '构造 parser 输入 · A 解码后的文本')}</text>
            <g data-parser-input>
              <text x="56" y="220" class="mono">{parserText[0]}</text>
              <text x="56" y="244" class="mono">{parserText[1]}</text>
            </g>
            <text data-function-call data-function-arguments x="56" y="274" class="tiny strong">→ FunctionCall · {functionCallText}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} class="reveal" data-instance-created>
            <rect x="34" y="310" width="250" height="82" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text data-parsed-arguments x="159" y="328" text-anchor="middle" class="tiny">1 json.loads(arguments)</text>
            <text x="159" y="350" text-anchor="middle" class="tiny">{t('JSON text → tool_args (object)', 'JSON 文本 → tool_args（对象）')}</text>
            <text x="159" y="378" text-anchor="middle" class="small strong">2 i = tool.create()</text>
            <line x1="284" y1="351" x2="296" y2="351" stroke="var(--gen)" stroke-width="2.5" marker-end="url(#agent-tool-arrow)" />
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal" data-instance-executing>
            <rect x="300" y="310" width="182" height="82" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="391" y="340" text-anchor="middle" class="small strong">3 tool.execute</text>
            <text x="391" y="367" text-anchor="middle" class="tiny">(i, tool_args)</text>
            <line x1="482" y1="351" x2="504" y2="351" stroke="var(--gen)" stroke-width="2.5" marker-end="url(#agent-tool-arrow)" />
          </g>
          <g opacity={phase >= 4 ? 1 : 0} class="reveal">
            <rect data-tool-release="i" x="509" y="310" width="176" height="82" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="597" y="334" text-anchor="middle" class="small strong">4 finally: release(i)</text>
            <text x="597" y="358" text-anchor="middle" class="tiny">{t('after the tool attempt', '工具调用尝试之后')}</text>
            <text x="597" y="380" text-anchor="middle" class="tiny">{t('created instance only', '仅限已创建实例')}</text>
            <rect x="190" y="420" width="340" height="100" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text data-tool-result x="360" y="450" text-anchor="middle" class="small strong">{`{ role: "tool", content: "${N.AGENT_LOOP.toolResult}" }`}</text>
            <text data-gather x="360" y="476" text-anchor="middle" class="tiny">5 {t('gather after release: collect this iteration', '释放后 gather：收集本轮结果')}</text>
            <text data-tool-ids x="360" y="502" text-anchor="middle" class="tiny">tool content → {N.AGENT_LOOP.T.join(' ')} · {t('constructed IDs', '构造 ID')}</text>
          </g>
          <g opacity={phase >= 5 ? 1 : 0} class="reveal">
            <rect x="36" y="545" width="648" height="150" rx="13" fill="var(--bg)" stroke="var(--eos)" stroke-dasharray="6 4" />
            <text x="58" y="570" class="tiny strong">{t('ALTERNATIVE · execute throws', '另一种情况 · 执行抛出异常')}</text>
            <text x="58" y="598" class="small">finally {t('still releases created i', '仍释放已创建的 i')}</text>
            <text x="58" y="624" class="small">return Exception ({t('tool failure', '工具失败')}) → gather(this iteration)</text>
            <text data-exception-break x="58" y="650" class="small strong">{t('break exits model/tool loop · this iteration’s T never appends', 'break 退出 model/tool loop · 本轮 T 不追加')}</text>
            <text x="58" y="676" class="tiny">{t('A stays · no tool-response tokenization on this branch', 'A 保留 · 这个分支不再编码工具结果')}</text>
          </g>
        {:else}
          <g opacity={phase >= 1 ? 1 : 0} class="reveal">
            <rect x="25" y="170" width="250" height="160" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="40" y="194" class="tiny strong">{t('constructed parser input', '构造 parser 输入')}</text>
            <g data-parser-input>
              <text x="40" y="220" class="mono">{parserPhoneText[0]}</text>
              <text x="40" y="244" class="mono">{parserPhoneText[1]}</text>
              <text x="40" y="268" class="mono">{parserPhoneText[2]}</text>
            </g>
            <text data-function-call x="40" y="296" class="tiny strong">→ FunctionCall · name="add"</text>
            <text data-function-arguments x="40" y="322" class="tiny">arguments={`'{"a":${N.AGENT_LOOP.leftOperand},"b":${N.AGENT_LOOP.rightOperand}}'`}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} class="reveal" data-instance-created>
            <rect x="45" y="350" width="210" height="66" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text data-parsed-arguments x="150" y="368" text-anchor="middle" class="tiny">1 json.loads(arguments)</text>
            <text x="150" y="388" text-anchor="middle" class="tiny">{t('JSON text → tool_args', 'JSON 文本 → tool_args')}</text>
            <text x="150" y="408" text-anchor="middle" class="small strong">2 i = tool.create()</text>
            <line x1="150" y1="416" x2="150" y2="432" stroke="var(--gen)" stroke-width="2.5" marker-end="url(#agent-tool-arrow)" />
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal" data-instance-executing>
            <rect x="45" y="436" width="210" height="66" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="464" text-anchor="middle" class="small strong">3 tool.execute</text>
            <text x="150" y="488" text-anchor="middle" class="tiny">(i, tool_args)</text>
            <line x1="150" y1="502" x2="150" y2="518" stroke="var(--gen)" stroke-width="2.5" marker-end="url(#agent-tool-arrow)" />
          </g>
          <g opacity={phase >= 4 ? 1 : 0} class="reveal">
            <rect data-tool-release="i" x="45" y="522" width="210" height="66" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="544" text-anchor="middle" class="small strong">4 finally: release(i)</text>
            <text x="150" y="566" text-anchor="middle" class="tiny">{t('after the tool attempt', '工具调用尝试之后')}</text>
            <text x="150" y="584" text-anchor="middle" class="tiny">{t('created instance only', '仅限已创建实例')}</text>
            <rect x="45" y="608" width="210" height="110" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text data-tool-result x="150" y="632" text-anchor="middle" class="tiny strong">{`{ role: "tool", content: "${N.AGENT_LOOP.toolResult}" }`}</text>
            <text data-gather x="150" y="656" text-anchor="middle" class="tiny">5 {t('gather = collect this iteration', 'gather = 收集本轮结果')}</text>
            <text x="150" y="680" text-anchor="middle" class="tiny">tool content IDs</text>
            <text data-tool-ids x="150" y="704" text-anchor="middle" class="tiny">→ {N.AGENT_LOOP.T.join(' ')} · {t('constructed IDs', '构造 ID')}</text>
          </g>
          <g opacity={phase >= 5 ? 1 : 0} class="reveal">
            <rect x="25" y="742" width="250" height="288" rx="13" fill="var(--bg)" stroke="var(--eos)" stroke-dasharray="6 4" />
            <text x="43" y="772" class="tiny strong">{t('ALTERNATIVE · execute throws', '另一种情况 · 执行异常')}</text>
            <text x="43" y="810" class="small">finally {t('still releases i', '仍释放 i')}</text>
            <text x="43" y="847" class="small">return Exception = {t('tool failure', '工具失败')}</text>
            <text x="43" y="882" class="small">gather(this iteration)</text>
            <text data-exception-break x="43" y="917" class="small strong">break model/tool loop</text>
            <text x="43" y="945" class="small strong">{t('this iteration’s T never appends', '本轮 T 不追加')}</text>
            <text x="43" y="990" class="tiny">{t('A stays · no tool-response tokenization', 'A 保留 · 不再编码工具结果')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small" opacity={phase >= 5 ? 1 : 0}>{t(phone ? 'Next: how do T0, T1 and GEN join A?' : 'Next: how do T0, T1 and GEN join A with mask 0?', phone ? '下一步：T0、T1 和 GEN 怎样加入 A？' : '下一步：T0、T1 和 GEN 怎样以 mask 0 加入 A？')}</text>
      {/if}
      {#if step === 3}
        <text x={phone ? 18 : 36} y={phone ? 52 : 50} class={phone ? 'tiny' : 'label'}>tool_response_ids = full_ids[len(system_prompt_ids):]</text>
        {#if phone}<text x="18" y="74" class="tiny">GEN = {t('assistant generation prompt', 'assistant 生成提示')}</text>{/if}
        <text x={phone ? 18 : 36} y={phone ? 94 : 72} class={phone ? 'tiny' : 'label'}>{t(phone ? 'token-ID slice, not character subtraction' : 'GEN = assistant generation prompt · token-ID slice, not character subtraction', phone ? 'token ID 切片，不是字符相减' : 'GEN = assistant 生成提示 · token ID 切片，不是字符相减')}</text>
        <g data-prefix-slicing>
          <rect x={phone ? 25 : 36} y={phone ? 104 : 82} width={phone ? 250 : 380} height="124" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text data-sliced-ids x={phone ? 40 : 48} y={phone ? 124 : 102} class="tiny strong">{ t('constructed r1', '构造 r1') } · full_ids[{N.AGENT_LOOP.prefixLength}:] = [{N.AGENT_LOOP.toolResponseIds.join(', ')}]</text>
          <text data-full-text x={phone ? 40 : 48} y={phone ? 146 : 124} class="tiny">full text = "{N.AGENT_LOOP.fullTemplateText}"</text>
          <text data-system-prompt x={phone ? 40 : 48} y={phone ? 168 : 146} class="tiny">system prompt = "{N.AGENT_LOOP.systemPromptText}"</text>
          <text data-full-ids x={phone ? 40 : 48} y={phone ? 190 : 168} class="tiny">full_ids = [{N.AGENT_LOOP.fullIds.join(', ')}] · len = {N.AGENT_LOOP.fullIds.length}</text>
          <text data-system-prompt-ids x={phone ? 40 : 48} y={phone ? 212 : 190} class="tiny">system_prompt_ids = [{N.AGENT_LOOP.systemPromptIds.join(', ')}] · len = {N.AGENT_LOOP.prefixLength}</text>
        </g>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text x={phone ? 150 : 525} y={phone ? 246 : 96} text-anchor="middle" class={phone ? 'tiny' : 'result'}>L = response_length = {N.AGENT_LOOP.responseLength}</text>
          <text x={phone ? 150 : 525} y={phone ? 270 : 126} text-anchor="middle" class="small strong">3 + 2 + 1 = 6 &lt; L</text>
          <text x={phone ? 150 : 525} y={phone ? 286 : 153} text-anchor="middle" class="tiny">{t('fits, so T + GEN may append', '放得下，T + GEN 才能追加')}</text>
        </g>
        <text x={phone ? 18 : 36} y={phone ? 310 : 216} class="small strong">{t('training response suffix = A + T + GEN + B', '训练 response 后缀 = A + T + GEN + B')}</text>
        <text x={phone ? 18 : 420} y={phone ? 334 : 216} class="small strong">{t('model input = P + suffix', '模型输入 = P + suffix')}</text>
        {#each responseTape as cell, i}
          {@const x = phone ? 28 + i * 27 : 70 + i * 64}
          {@const cw = phone ? 23 : 56}
          <g opacity={phase >= cell.at ? 1 : 0} class="reveal">
            <rect data-tape-cell={cell.id} {x} y={phone ? 360 : 240} width={cw} height="52" rx="6" fill={cell.kind === 'tool' ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={cell.kind === 'tool' ? 'var(--gen)' : 'var(--accent)'} />
            <text x={x + cw / 2} y={phone ? 392 : 272} text-anchor="middle" class={phone ? 'tiny strong' : 'small strong'}>{cell.id}</text>
            <text x={x + cw / 2} y={phone ? 432 : 312} text-anchor="middle" class="tiny">{cell.kind === 'tool' ? 0 : 1}</text>
          </g>
        {/each}
        <text x={phone ? 18 : 36} y={phone ? 462 : 342} class="tiny">{t(phone ? 'blue = model / 1 · orange = tool + GEN / 0' : 'blue = model token / mask 1 · orange = tool + GEN / mask 0', phone ? '蓝 = 模型 / 1 · 橙 = 工具 + GEN / 0' : '蓝 = 模型 token / mask 1 · 橙 = 工具 + GEN / mask 0')}</text>
        <text x={phone ? 18 : 36} y={phone ? 490 : 370} class="tiny">{t('P is not in the response budget or mask', 'P 不计入 response 预算或 mask')}</text>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <rect x={phone ? 25 : 55} y={phone ? 550 : 390} width={phone ? 250 : 280} height="100" rx="11" fill="var(--panel)" stroke="var(--accent)" />
          <text x={phone ? 150 : 195} y={phone ? 582 : 422} text-anchor="middle" class="small strong">request_id = u · prompt_ids = P+A+T+GEN</text>
          <text x={phone ? 150 : 195} y={phone ? 612 : 452} text-anchor="middle" class="tiny">{t('the second generation call', '第二次模型调用')}</text>
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <rect x={phone ? 25 : 370} y={phone ? 650 : 390} width={phone ? 250 : 295} height={phone ? 86 : 100} rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 150 : 517} y={phone ? 675 : 416} text-anchor="middle" class="tiny strong">{t('assignment-map hit · existing u → same S1', '分配映射命中 · 已有 u → 同一个 S1')}</text>
          <text x={phone ? 150 : 517} y={phone ? 701 : 442} text-anchor="middle" class="tiny">{t('prefix/KV cache not shown', '未展示 prefix/KV cache')}</text>
          <text x={phone ? 150 : 517} y={phone ? 727 : 468} text-anchor="middle" class="tiny">S0 = 2 · S1 = 2 · {t('no new assignment', '没有新分配')}</text>
        </g>
        <g opacity={phase >= 5 ? 1 : 0} class="reveal">
          <text x={phone ? 150 : 195} y={phone ? 780 : 525} text-anchor="middle" class="small strong">{t('B returns through the same S1', 'B 仍由同一个 S1 返回')}</text>
        </g>
        <g opacity={phase >= 6 ? 1 : 0} class="reveal">
          <rect x={phone ? 25 : 110} y={phone ? 860 : 555} width={phone ? 250 : 500} height="86" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x={W / 2} y={phone ? 893 : 585} text-anchor="middle" class="result">3 + 2 + 1 + 4 = 10 · 3 + 4 = 7 mask 1</text>
          <text x={W / 2} y={phone ? 922 : 615} text-anchor="middle" class="small">assistant_turns = 2 · user_turns = 1</text>
        </g>
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small" opacity={phase >= 6 ? 1 : 0}>{t('Next: where can this loop stop?', '下一步：这个 loop 能在哪里停止？')}</text>
      {/if}
      {#if step === 4}
        <text x={phone ? 18 : 36} y="58" class="label">response_length = 12 · {t(phone ? '10 real tokens' : 'current path: 10 real tokens', phone ? '10 个真实 token' : '本请求：10 个真实 token')}</text>
        {#each responseTape as cell, i}
          {@const x = phone ? 28 + i * 27 : 70 + i * 64}
          {@const cw = phone ? 23 : 56}
          <rect {x} y="88" width={cw} height="50" rx="6" fill={cell.kind === 'tool' ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={cell.kind === 'tool' ? 'var(--gen)' : 'var(--accent)'} />
          <text x={x + cw / 2} y="119" text-anchor="middle" class={phone ? 'tiny strong' : 'small strong'}>{cell.id}</text>
          <text x={x + cw / 2} y="157" text-anchor="middle" class="tiny">{cell.kind === 'tool' ? 0 : 1}</text>
        {/each}
        <rect x={phone ? 25 : 36} y="195" width={phone ? 250 : 648} height={phone ? 125 : 110} rx="12" fill="var(--panel)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
        <text x={W / 2} y="225" text-anchor="middle" class="small" opacity={phase >= 0 ? 1 : 0}>10 &lt; 12 · {t('response budget remains', '还有长度余量')}</text>
        <text x={W / 2} y="253" text-anchor="middle" class="small" opacity={phase >= 1 ? 1 : 0}>{t('assistant and user caps not reached', 'assistant 和 user 轮次都未到上限')}</text>
        <text x={W / 2} y={phone ? 290 : 283} text-anchor="middle" class="result" opacity={phase >= 2 ? 1 : 0}>B → tool_calls = [] → break</text>
        {#each stopGates as gate, i}
          {@const y = phone ? 380 + i * 112 : 340 + i * 64}
          <g opacity={phase >= gate.at ? 1 : 0} class="reveal" data-stop-gate={i + 1}>
            <rect x={phone ? 25 : 36} {y} width={phone ? 250 : 648} height={phone ? 96 : 58} rx="10" fill={gate.current ? 'var(--accent-soft)' : 'var(--bg)'} stroke={gate.current ? 'var(--accent)' : i === 4 ? 'var(--eos)' : 'var(--muted)'} stroke-dasharray={gate.current ? '0' : '5 3'} />
            <text x={phone ? 43 : 56} y={y + (phone ? 28 : 24)} class="small strong">{t(gate.title, gate.titleZh)}</text>
            <text x={phone ? 43 : 56} y={y + (phone ? 62 : 46)} class="tiny">{t(gate.body, gate.bodyZh)}</text>
          </g>
        {/each}
        <g opacity={phase >= 5 ? 1 : 0} class="reveal">
          <rect x={phone ? 25 : 180} y={phone ? 1070 : 724} width={phone ? 250 : 360} height={phone ? 72 : 56} rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text data-turn-counters x={phone ? 150 : 360} y={phone ? 1100 : 746} text-anchor="middle" class="small strong">user_turns = 1 · assistant_turns = 2</text>
          <text x={phone ? 150 : 360} y={phone ? 1127 : 768} text-anchor="middle" class="tiny">{t('ten real tokens leave the loop', 'loop 留下 10 个真实 token')}</text>
          <text x={W / 2} y={H - 42} text-anchor="middle" class="small">{t('Next: how does the worker pad this output?', '下一步：worker 怎样补齐这个输出？')}</text>
        </g>
      {/if}
      {#if step === 5}
        {#if phone}
          <text x="18" y="48" class="label">{N.AGENT_LOOP.realTokens} {t('real tokens', '个真实 token')} · response_length = {N.AGENT_LOOP.responseLength}</text>
          <text x="18" y="62" class="tiny strong">response_ids</text>
          {#each maskCells as cell, i}
            {@const x = 14 + i * 23}
            <g opacity={phase >= (cell.kind === 'pad' ? 1 : 0) ? 1 : 0} class="reveal">
              <rect data-response-cell={i} {x} y="68" width="20" height="22" rx="4" fill={cell.kind === 'model' ? 'var(--accent-soft)' : cell.kind === 'tool' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={cell.kind === 'model' ? 'var(--accent)' : cell.kind === 'tool' ? 'var(--gen)' : 'var(--muted)'} stroke-dasharray={cell.kind === 'pad' ? '4 3' : '0'} />
              <text x={x + 10} y="84" text-anchor="middle" class="tiny strong">{cell.id === 'pad' ? '·' : cell.id}</text>
            </g>
          {/each}
          <g opacity={phase >= 1 && phase < 2 ? 1 : 0} class="reveal">
            <text x={W / 2} y="116" text-anchor="middle" class="result">{N.AGENT_LOOP.realTokens} + {N.AGENT_LOOP.padTokens} = {N.AGENT_LOOP.responseLength}</text>
            <text x={W / 2} y="138" text-anchor="middle" class="tiny">{t('right pad = pad cells after the answer', '右侧补格 = 把 pad 加在真实 token 后面')}</text>
          </g>
          <g opacity={phase >= 2 && phase < 3 ? 1 : 0} class="reveal">
            <text x="18" y="108" class="tiny strong">response_attention_mask</text>
            {#each maskCells as cell, i}
              {@const x = 14 + i * 23}
              <rect {x} y="114" width="20" height="22" rx="4" fill={cell.kind === 'pad' ? 'var(--bg)' : 'var(--panel)'} stroke={cell.kind === 'pad' ? 'var(--muted)' : 'var(--line)'} stroke-dasharray={cell.kind === 'pad' ? '4 3' : '0'} />
              <text data-attention-cell={i} x={x + 10} y="130" text-anchor="middle" class="tiny">{cell.attention}</text>
            {/each}
            <text x="18" y="152" class="tiny strong">padded response_mask</text>
            {#each maskCells as cell, i}
              {@const x = 14 + i * 23}
              <rect {x} y="158" width="20" height="22" rx="4" fill={cell.kind === 'model' ? 'var(--accent-soft)' : cell.kind === 'tool' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={cell.kind === 'model' ? 'var(--accent)' : cell.kind === 'tool' ? 'var(--gen)' : 'var(--muted)'} stroke-dasharray={cell.kind === 'pad' ? '4 3' : '0'} />
              <text data-raw-mask-cell={i} x={x + 10} y="174" text-anchor="middle" class="tiny">{cell.raw ?? 'p'}</text>
            {/each}
            <text x={W / 2} y="202" text-anchor="middle" class="tiny">final = raw mask × response attention</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <text x="18" y="108" class="tiny strong">final response_mask</text>
            {#each maskCells as cell, i}
              {@const x = 14 + i * 23}
              <rect {x} y="114" width="20" height="22" rx="4" fill={cell.kind === 'model' ? 'var(--accent-soft)' : cell.kind === 'tool' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={cell.kind === 'model' ? 'var(--accent)' : cell.kind === 'tool' ? 'var(--gen)' : 'var(--muted)'} stroke-dasharray={cell.kind === 'pad' ? '4 3' : '0'} />
              <text data-final-mask-cell={i} x={x + 10} y="130" text-anchor="middle" class="tiny strong">{cell.final}</text>
            {/each}
            <rect x="18" y="140" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="32" y="150" class="tiny">{N.AGENT_LOOP.modelTokens} {t('model cells', '模型格')}=1</text>
            <rect x="105" y="140" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="119" y="150" class="tiny">{N.AGENT_LOOP.toolTokens} {t('tool cells', '工具格')} + {N.AGENT_LOOP.genTokens} GEN=0</text>
            <rect x="230" y="140" width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="3 2" />
            <text x="244" y="150" class="tiny">{N.AGENT_LOOP.padTokens} {t('pads', '补格')}=0</text>
            {#if phase === 3}
              <text x={W / 2} y="170" text-anchor="middle" class="tiny">p × 0 = 0 · {t('padding leaves the loss', '补格不参与 loss')}</text>
            {:else}
              <text data-mask-summary x={W / 2} y="166" text-anchor="middle" class="tiny">raw mask × response attention = final mask</text>
              <g data-attention-consumer>
                <text x={W / 2} y="182" text-anchor="middle" class="tiny">attention → {t('model', '模型')} → logits ({t('scores', '分数')}) · mask → {t('loss', '训练 loss')}</text>
              </g>
              <g data-fixed-batch>
                <text x={W / 2} y="198" text-anchor="middle" class="tiny">r1 {N.AGENT_LOOP.realTokens}+{N.AGENT_LOOP.padTokens}=12 · r2 {N.AGENT_LOOP.secondRealTokens}+{N.AGENT_LOOP.secondPadTokens}=12 → [{N.AGENT_LOOP.batchRows}, {N.AGENT_LOOP.responseLength}]</text>
              </g>
              <g data-next-parallel-calls={N.PARALLEL_TOOLS.requestId}>
                <text x={W / 2} y="214" text-anchor="middle" class="tiny strong">{t('Next · new constructed r3 · neither needs the other', '下一章 · 新构造 r3 · 独立 = 不需要对方结果')}</text>
                <text data-next-independent x={W / 2} y="230" text-anchor="middle" class="tiny">A {N.PARALLEL_TOOLS.calls[0].expression} 120 ms · B {N.PARALLEL_TOOLS.calls[1].expression} 80 ms</text>
              </g>
            {/if}
          </g>
        {:else}
        <text x={phone ? 18 : 36} y="58" class="label">{#if !phone}Step 5 output:&nbsp;{/if}{N.AGENT_LOOP.realTokens} {t('real tokens', '个真实 token')} · response_length = {N.AGENT_LOOP.responseLength}</text>
        <text x={phone ? 18 : 36} y="88" class="small strong">response_ids</text>
        {#each maskCells as cell, i}
          {@const x = phone ? 14 + i * 23 : 48 + i * 52}
          {@const cw = phone ? 20 : 46}
          <g opacity={phase >= (cell.kind === 'pad' ? 1 : 0) ? 1 : 0} class="reveal">
            <rect data-response-cell={i} {x} y="100" width={cw} height="48" rx="5" fill={cell.kind === 'model' ? 'var(--accent-soft)' : cell.kind === 'tool' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={cell.kind === 'model' ? 'var(--accent)' : cell.kind === 'tool' ? 'var(--gen)' : 'var(--muted)'} stroke-dasharray={cell.kind === 'pad' ? '4 3' : '0'} />
            <text x={x + cw / 2} y="130" text-anchor="middle" class="tiny strong">{cell.id === 'pad' && phone ? '·' : cell.id}</text>
          </g>
        {/each}
        <g opacity={phase >= 1 && phase < 4 ? 1 : 0} class="reveal">
          <text x={W / 2} y="176" text-anchor="middle" class="result">{N.AGENT_LOOP.realTokens} + {N.AGENT_LOOP.padTokens} = {N.AGENT_LOOP.responseLength}</text>
          <text x={W / 2} y="200" text-anchor="middle" class="tiny">{t(phone ? 'right pad = pad cells after the answer' : 'right padding = add pad cells after the real tokens', '右侧补格 = 把 pad 加在真实 token 后面')}</text>
        </g>
        <g opacity={phase >= 2 && phase < 4 ? 1 : 0} class="reveal">
          <text x={phone ? 18 : 36} y="232" class="small strong">response_attention_mask</text>
          {#each maskCells as cell, i}
            {@const x = phone ? 14 + i * 23 : 48 + i * 52}
            {@const cw = phone ? 20 : 46}
            <rect {x} y="242" width={cw} height="42" rx="5" fill={cell.kind === 'pad' ? 'var(--bg)' : 'var(--panel)'} stroke={cell.kind === 'pad' ? 'var(--muted)' : 'var(--line)'} stroke-dasharray={cell.kind === 'pad' ? '4 3' : '0'} />
            <text data-attention-cell={i} x={x + cw / 2} y="269" text-anchor="middle" class="tiny">{cell.attention}</text>
          {/each}
          <text x={phone ? 18 : 36} y="306" class="tiny">{t('1 = real response · 0 = padding', '1 = 真实 response · 0 = 补格')}</text>
          <text x={phone ? 18 : 36} y="326" class="small strong">padded response_mask</text>
          {#each maskCells as cell, i}
            {@const x = phone ? 14 + i * 23 : 48 + i * 52}
            {@const cw = phone ? 20 : 46}
            <rect {x} y="336" width={cw} height="42" rx="5" fill={cell.kind === 'model' ? 'var(--accent-soft)' : cell.kind === 'tool' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={cell.kind === 'model' ? 'var(--accent)' : cell.kind === 'tool' ? 'var(--gen)' : 'var(--muted)'} stroke-dasharray={cell.kind === 'pad' ? '4 3' : '0'} />
            <text data-raw-mask-cell={i} x={x + cw / 2} y="363" text-anchor="middle" class="tiny">{cell.raw ?? 'p'}</text>
          {/each}
          {#if phone}
            <text x={W / 2} y="410" text-anchor="middle" class="tiny">final mask = padded raw mask</text>
            <text x={W / 2} y="434" text-anchor="middle" class="tiny">× response_attention_mask</text>
          {:else}
            <text x={W / 2} y="414" text-anchor="middle" class="small">final mask = padded raw mask × response_attention_mask</text>
          {/if}
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal" style={`transform: translateY(${phase >= 4 ? -300 : 0}px); transition: opacity 400ms, transform 400ms;`}>
          <text x={phone ? 18 : 36} y="478" class="small strong">final response_mask</text>
          {#each maskCells as cell, i}
            {@const x = phone ? 14 + i * 23 : 48 + i * 52}
            {@const cw = phone ? 20 : 46}
            <rect {x} y="488" width={cw} height="48" rx="5" fill={cell.kind === 'model' ? 'var(--accent-soft)' : cell.kind === 'tool' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={cell.kind === 'model' ? 'var(--accent)' : cell.kind === 'tool' ? 'var(--gen)' : 'var(--muted)'} stroke-dasharray={cell.kind === 'pad' ? '4 3' : '0'} />
            <text data-final-mask-cell={i} x={x + cw / 2} y="518" text-anchor="middle" class="small strong">{cell.final}</text>
          {/each}
          {#if phone}
            <text x={W / 2} y="566" text-anchor="middle" class="small strong">mask 1: {N.AGENT_LOOP.modelTokens} {t('model', '个模型格')}</text>
            <text x={W / 2} y="592" text-anchor="middle" class="small strong">mask 0: {N.AGENT_LOOP.toolTokens} {t('tool', '个工具格')} + {N.AGENT_LOOP.genTokens} GEN + {N.AGENT_LOOP.padTokens} {t('pad', '个补格')}</text>
          {:else}
            <text x={W / 2} y="578" text-anchor="middle" class="result">mask 1: {N.AGENT_LOOP.modelTokens} {t('model cells', '个模型格')} · mask 0: {N.AGENT_LOOP.toolTokens} {t('tool', '个工具格')} + {N.AGENT_LOOP.genTokens} GEN + {N.AGENT_LOOP.padTokens} {t('pad cells', '个补格')}</text>
          {/if}
          {#each [{ x: phone ? 25 : 190, kind: 'model', label: t('model', '模型') }, { x: phone ? 115 : 330, kind: 'tool', label: t('tool + GEN', '工具 + GEN') }, { x: phone ? 205 : 470, kind: 'pad', label: t('pad', '补格') }] as item}
            <rect x={item.x} y={phone ? 616 : 606} width="14" height="14" rx="3" fill={item.kind === 'model' ? 'var(--accent-soft)' : item.kind === 'tool' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={item.kind === 'model' ? 'var(--accent)' : item.kind === 'tool' ? 'var(--gen)' : 'var(--muted)'} stroke-dasharray={item.kind === 'pad' ? '3 2' : '0'} />
            <text x={item.x + 22} y={phone ? 628 : 618} class="tiny">{item.label}</text>
          {/each}
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          {#if !phone}
            <text data-mask-summary x={W / 2} y="360" text-anchor="middle" class="tiny">{N.AGENT_LOOP.realTokens} {t('real', '真实')} + {N.AGENT_LOOP.padTokens} {t('pad', '补格')} · padded raw mask × response_attention_mask = final response_mask</text>
            <g data-attention-consumer>
              <rect x="36" y="380" width="310" height="96" rx="11" fill="var(--panel)" stroke="var(--line)" />
              <text x="191" y="406" text-anchor="middle" class="small strong">response_attention_mask</text>
              <text x="191" y="435" text-anchor="middle" class="tiny">→ attention_mask → {t('model', '模型')} → logits</text>
              <text x="191" y="459" text-anchor="middle" class="tiny">logits = {t('scores for each candidate next token', '模型给每个候选 token 的分数')}</text>
            </g>
            <g data-loss-consumer>
              <rect x="374" y="380" width="310" height="96" rx="11" fill="var(--panel)" stroke="var(--accent)" />
              <text x="529" y="406" text-anchor="middle" class="small strong">final response_mask</text>
              <text x="529" y="435" text-anchor="middle" class="tiny">→ {t('training loss', '训练 loss')} · 1 = {t('model tokens', '模型 token')}</text>
            </g>
            <g data-fixed-batch>
              <rect x="36" y="484" width="648" height="100" rx="11" fill="var(--panel)" stroke="var(--line)" />
              <text x="360" y="508" text-anchor="middle" class="small strong">{t('r2 is a new constructed row · both rows have 12 columns', 'r2 是新构造行 · 两行都有 12 列')}</text>
              <text x="56" y="536" class="tiny">r1: {N.AGENT_LOOP.realTokens} {t('real', '真实')} + {N.AGENT_LOOP.padTokens} {t('pad', '补格')} = {N.AGENT_LOOP.responseLength}</text>
              <text x="56" y="564" class="tiny">r2: {N.AGENT_LOOP.secondRealTokens} {t('real', '真实')} + {N.AGENT_LOOP.secondPadTokens} {t('pad', '补格')} = {N.AGENT_LOOP.responseLength}</text>
              <rect x="320" y="520" width={140 * N.AGENT_LOOP.realTokens / N.AGENT_LOOP.responseLength} height="18" rx="4" fill="var(--panel)" stroke="var(--line)" />
              <rect x={320 + 140 * N.AGENT_LOOP.realTokens / N.AGENT_LOOP.responseLength} y="520" width={140 * N.AGENT_LOOP.padTokens / N.AGENT_LOOP.responseLength} height="18" rx="4" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="4 3" />
              <rect x="320" y="548" width={140 * N.AGENT_LOOP.secondRealTokens / N.AGENT_LOOP.responseLength} height="18" rx="4" fill="var(--panel)" stroke="var(--line)" />
              <rect x={320 + 140 * N.AGENT_LOOP.secondRealTokens / N.AGENT_LOOP.responseLength} y="548" width={140 * N.AGENT_LOOP.secondPadTokens / N.AGENT_LOOP.responseLength} height="18" rx="4" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="4 3" />
              <text x="560" y="536" text-anchor="middle" class="result">[{N.AGENT_LOOP.batchRows}, {N.AGENT_LOOP.responseLength}]</text>
              <text x="560" y="564" text-anchor="middle" class="tiny">{t('rectangular batch', '矩形 batch')}</text>
            </g>
          {:else}
            <text data-mask-summary x={W / 2} y="354" text-anchor="middle" class="tiny">{N.AGENT_LOOP.realTokens} {t('real', '真实')} + {N.AGENT_LOOP.padTokens} {t('pad', '补格')} · raw mask × response_attention</text>
            <text x={W / 2} y="376" text-anchor="middle" class="tiny">= final response_mask</text>
            <rect x="25" y="402" width="250" height="110" rx="11" fill="var(--panel)" stroke="var(--line)" />
            <g data-attention-consumer>
              <text x="150" y="424" text-anchor="middle" class="small strong">response_attention_mask</text>
              <text x="150" y="444" text-anchor="middle" class="tiny">→ attention_mask → {t('model', '模型')} → logits</text>
              <text x="150" y="464" text-anchor="middle" class="tiny">logits = {t('scores for each candidate token', '模型给每个候选 token 的分数')}</text>
            </g>
            <g data-loss-consumer>
              <text x="150" y="486" text-anchor="middle" class="small strong">final response_mask</text>
              <text x="150" y="506" text-anchor="middle" class="tiny">→ {t('training loss', '训练 loss')} · 1 = {t('model tokens', '模型 token')}</text>
            </g>
            <g data-fixed-batch>
              <rect x="25" y="520" width="250" height="68" rx="11" fill="var(--panel)" stroke="var(--line)" />
              <text x="150" y="540" text-anchor="middle" class="small strong">[{N.AGENT_LOOP.batchRows}, {N.AGENT_LOOP.responseLength}] · {t('rectangular batch', '矩形 batch')}</text>
              <text x="150" y="560" text-anchor="middle" class="tiny">{t('r2 new constructed · 12 columns each', 'r2 新构造 · 每行 12 列')}</text>
              <text x="150" y="580" text-anchor="middle" class="tiny">r1: {N.AGENT_LOOP.realTokens}+{N.AGENT_LOOP.padTokens}={N.AGENT_LOOP.responseLength} · r2: {N.AGENT_LOOP.secondRealTokens}+{N.AGENT_LOOP.secondPadTokens}={N.AGENT_LOOP.responseLength}</text>
            </g>
          {/if}
          <g data-next-parallel-calls={N.PARALLEL_TOOLS.requestId}>
            {#if phone}
              <rect x="25" y="596" width="250" height="62" rx="11" fill="var(--panel)" stroke="var(--line)" />
              <text x={W / 2} y="614" text-anchor="middle" class="tiny strong">{t('Next · new constructed r3', '下一章 · 新构造 r3')}</text>
              <text x={W / 2} y="634" text-anchor="middle" class="tiny">A {N.PARALLEL_TOOLS.calls[0].expression} {N.PARALLEL_TOOLS.calls[0].ms} ms · B {N.PARALLEL_TOOLS.calls[1].expression} {N.PARALLEL_TOOLS.calls[1].ms} ms</text>
              <text data-next-independent x={W / 2} y="654" text-anchor="middle" class="tiny">{t('Independent: neither needs the other. Share which wait?', '独立 = 不需要对方结果。能共享哪段等待？')}</text>
            {:else}
              <text x={W / 2} y="610" text-anchor="middle" class="tiny strong">{t(`Next · new constructed r3 · tool A ${N.PARALLEL_TOOLS.calls[0].expression} ${N.PARALLEL_TOOLS.calls[0].ms} ms · tool B ${N.PARALLEL_TOOLS.calls[1].expression} ${N.PARALLEL_TOOLS.calls[1].ms} ms`, `下一章 · 新构造 r3 · 工具 A ${N.PARALLEL_TOOLS.calls[0].expression} ${N.PARALLEL_TOOLS.calls[0].ms} ms · 工具 B ${N.PARALLEL_TOOLS.calls[1].expression} ${N.PARALLEL_TOOLS.calls[1].ms} ms`)}</text>
              <text data-next-independent x={W / 2} y="638" text-anchor="middle" class="small">{t("Independent = neither needs the other's result. Which waiting can they share?", '独立 = 两个调用都不需要对方的结果。它们能共享哪段等待？')}</text>
            {/if}
          </g>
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
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .tiny { font-size: 11px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .mono, .result { font-family: var(--mono); font-size: 13px; font-weight: 650; fill: var(--fg); }
  .result { font-size: 15px; }
  .mask-step .label, .mask-step .small, .mask-step .tiny, .mask-step .footnote { font-size: 14px; }
  @media (min-width: 601px) {
    .viz[data-animation-step="0"] .label, .viz[data-animation-step="0"] .small, .viz[data-animation-step="0"] .tiny,
    .viz[data-animation-step="0"] .mono { font-size: 14px; }
    .viz[data-animation-step="1"] .label, .viz[data-animation-step="1"] .small, .viz[data-animation-step="1"] .tiny { font-size: 15px; }
    .viz[data-animation-step="2"] .label, .viz[data-animation-step="2"] .small, .viz[data-animation-step="2"] .tiny,
    .viz[data-animation-step="2"] .mono { font-size: 15px; }
    .viz[data-animation-step="3"] .label, .viz[data-animation-step="3"] .small, .viz[data-animation-step="3"] .tiny { font-size: 14px; }
    .viz[data-animation-step="4"] .label, .viz[data-animation-step="4"] .small, .viz[data-animation-step="4"] .tiny,
    .viz[data-animation-step="4"] .mono, .viz[data-animation-step="4"] .result { font-size: 17px; }
    .footnote, .mask-step .footnote { font-size: 16px; }
    .viz[data-animation-step="4"] .footnote { font-size: 24px; }
  }
  .reveal { transition: opacity 400ms; }
  @media (min-width: 901px) {
    :global(.stage:has(.agent-loop)) { height: auto; min-height: 100vh; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .tiny { font-size: 11px; }
    .mono, .result { font-size: 12px; }
    .mask-step .label, .mask-step .small { font-size: 12px; }
    .mask-step .tiny, .mask-step .footnote { font-size: 11px; }
  }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
