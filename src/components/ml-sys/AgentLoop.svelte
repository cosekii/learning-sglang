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
    caption: 'This request needs two model calls around one tool call. agent_name = tool_agent selects ToolAgentLoop to own that state.',
    captionZh: '这个请求要在工具调用前后各生成一次。agent_name = tool_agent 选中 ToolAgentLoop 管理交互状态。',
    title: 'Select the interaction owner', titleZh: '选中交互状态的管理者',
    mobileTitle: 'tool_agent owns the interaction', mobileTitleZh: 'tool_agent 管理交互',
    foot: 'Constructed request; registry behavior follows pinned verl.', footZh: '构造请求；registry 行为依据固定 verl 源码。',
    mobileFoot: 'Constructed request · pinned registry rules.', mobileFootZh: '构造请求 · 固定 registry 规则。',
    phaseCount: 4, desktopH: 650, phoneH: 960,
  }, {
    caption: 'New request_id u picks S1 because its assignment count is lower. The server returns A(3), which ToolAgentLoop appends with mask 1.',
    captionZh: '新 u 选择计数更小的 S1。ToolAgentLoop 收到 3 个 A token，追加后标 mask=1。',
    title: 'Generate A through token IDs', titleZh: '用 token ID 生成 A',
    mobileTitle: 'A: token IDs in and out', mobileTitleZh: 'A：token ID 进出',
    foot: 'Constructed IDs and counts; assignment count is not active load.', footZh: '构造 ID 和计数；分配计数不是当前负载。',
    mobileFoot: 'Constructed IDs · count ≠ active load.', mobileFootZh: '构造 ID · 计数 ≠ 当前负载。',
    phaseCount: 5, desktopH: 720, phoneH: 1100,
  }, {
    caption: "A yields one tool call, released in finally. Any tool exception stops before that iteration's tool responses are appended.",
    captionZh: 'A 产生一个工具调用，实例在 finally 中释放。任何工具异常都会在工具结果追加前停止循环。',
    title: 'Execute, release, or stop', titleZh: '执行、释放，或停止',
    mobileTitle: 'Tool: execute · release · stop', mobileTitleZh: '工具：执行 · 释放 · 停止',
    foot: 'Constructed success and exception alternatives; no external tool ran.', footZh: '构造成功与异常两种分支；未运行外部工具。',
    mobileFoot: 'Constructed branches · no external tool ran.', mobileFootZh: '构造分支 · 未运行外部工具。',
    phaseCount: 5, desktopH: 720, phoneH: 1100,
  }, {
    caption: 'T(2) fits after A(3), so it joins with mask 0. Same u sends P+A+T to S1; B(4) joins with mask 1.',
    captionZh: 'T 的 2 个 token 能放在 A 后，标 mask=0。同一个 u 把 P+A+T 送到 S1；返回的 4 个 B token 标 mask=1。',
    title: 'Append T, then reuse S1 for B', titleZh: '加入 T，再复用 S1 生成 B',
    mobileTitle: 'T fits · B reuses S1', mobileTitleZh: '加入 T · B 复用 S1',
    foot: 'Continuation needs used + tool < response_length; equality stops.', footZh: '只有 已用 + 工具 < response_length 才继续；相等也停止。',
    mobileFoot: 'Strict < · equality stops without appending T.', mobileFootZh: '严格小于 · 相等时不追加 T。',
    phaseCount: 6, desktopH: 720, phoneH: 1050,
  }, {
    caption: 'B has no tool call, so this request stops with nine real tokens. Other gates stop on limits, tool exceptions, or tool IDs that do not fit.',
    captionZh: 'B 没有工具调用，所以本请求留下 9 个真实 token 后停止。其他出口由长度、轮次、工具异常或工具 ID 放不下触发。',
    title: 'Stop at the first failed gate', titleZh: '在第一个满足的出口停止',
    mobileTitle: 'B: no tool call → stop', mobileTitleZh: 'B：没有工具调用 → 停止',
    foot: 'The gates are alternatives, not six events in this request.', footZh: '这些出口是不同情况，不是本请求连续发生六件事。',
    mobileFoot: 'Alternative gates · not six events in this run.', mobileFootZh: '不同出口 · 本请求没有连续发生六件事。',
    phaseCount: 6, desktopH: 850, phoneH: 1250,
  }, {
    caption: 'The worker right-pads nine response tokens to twelve. Padding gets mask 0; the seven model tokens keep mask 1.',
    captionZh: 'worker 把 9 个 token 向右补到 12 格。3 个补格 mask=0；7 个模型 token 保持 mask=1。',
    title: 'Right-pad, then clear the padding mask', titleZh: '右侧补格，再把补格 mask 清零',
    mobileTitle: 'right-pad to 12', mobileTitleZh: '向右补到 12 格',
    foot: "Constructed IDs; p is the tokenizer's pad ID, not assumed to be 0.", footZh: '构造 ID；p 是 tokenizer 的填充 ID，不假设为 0。',
    mobileFoot: 'Constructed · p = pad ID, not assumed 0.', mobileFootZh: '构造 ID · p 是填充 ID，不假设为 0。',
    phaseCount: 4, desktopH: 680, phoneH: 680,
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
  const responseTape = [
    ...N.AGENT_LOOP.A.map((id) => ({ id, kind: 'model', at: 0 })),
    ...N.AGENT_LOOP.T.map((id) => ({ id, kind: 'tool', at: 1 })),
    ...N.AGENT_LOOP.B.map((id) => ({ id, kind: 'model', at: 4 })),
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
    { title: 'tool_calls = [] · this request', titleZh: 'tool_calls = [] · 本请求', body: 'B remains · stop with 9 real tokens', bodyZh: 'B 保留 · 留下 9 个真实 token', at: 2, current: true },
    { title: 'any gathered Exception', titleZh: '汇总结果中有 Exception', body: 'that iteration’s tool IDs never append', bodyZh: '本轮工具 ID 不追加', at: 4, current: false },
    { title: 'used + tool ≥ response_length', titleZh: '已用 + 工具 ≥ response_length', body: 'encoded tool IDs never append', bodyZh: '编码后的工具 ID 不追加', at: 5, current: false },
  ];
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg class:mask-step={step === 5} viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <defs>
        <marker id="agent-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" /></marker>
        <marker id="agent-tool-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--gen)" /></marker>
      </defs>
      <text x={phone ? 18 : 36} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
        <text x={phone ? 18 : 36} y="58" class="label">{N.AGENT_LOOP.assistantTurns} {t('model calls', '次模型调用')} + {N.AGENT_LOOP.userTurns} {t('tool call', '次工具调用')} = {N.AGENT_LOOP.assistantTurns + N.AGENT_LOOP.userTurns} {t('spans', '段')}</text>
        {#if !phone}
          <rect x="36" y="88" width="154" height="72" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x="52" y="116" class="small strong">request r1</text>
          <text x="52" y="143" class="mono">agent_name</text>
          <text x="52" y="160" class="tiny">= tool_agent</text>
          <line x1="190" y1="124" x2="240" y2="124" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#agent-arrow)" opacity={phase >= 1 ? 1 : 0} />
          <g opacity={phase >= 1 ? 1 : 0} class="reveal">
            <rect x="245" y="88" width="208" height="72" rx="11" fill="var(--panel)" stroke="var(--accent)" />
            <text x="349" y="116" text-anchor="middle" class="small strong">AgentLoopWorker</text>
            <text x="349" y="142" text-anchor="middle" class="tiny">{t('registry: name → loop', 'registry：名字 → loop')}</text>
            <line x1="453" y1="124" x2="503" y2="124" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#agent-arrow)" />
            <rect data-owner="tool-agent" x="508" y="88" width="176" height="72" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="596" y="119" text-anchor="middle" class="small strong">ToolAgentLoop</text>
            <text x="596" y="144" text-anchor="middle" class="tiny">{t('owns interaction state', '管理交互状态')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} class="reveal">
            <rect x="36" y="205" width="310" height="270" rx="13" fill="var(--bg)" stroke="var(--line)" />
            <text x="56" y="235" class="tiny strong">{t('BEFORE · one owner', '之前 · 一个管理者')}</text>
            <rect x="58" y="265" width="266" height="132" rx="11" fill="var(--panel)" stroke="var(--muted)" />
            <text x="191" y="296" text-anchor="middle" class="small strong">SGLangRollout</text>
            <text x="191" y="330" text-anchor="middle" class="small">{t('token generation', 'token 生成')}</text>
            <text x="191" y="360" text-anchor="middle" class="small">{t('+ tool-call state', '+ 工具调用状态')}</text>
            <text x="191" y="426" text-anchor="middle" class="tiny">{t('two jobs inside one box', '两件事都在同一个框里')}</text>

            <rect x="374" y="205" width="310" height="270" rx="13" fill="var(--bg)" stroke="var(--line)" />
            <text x="394" y="235" class="tiny strong">{t('WITH AGENTLOOP · split owners', '使用 AGENTLOOP · 分开管理')}</text>
            <rect x="394" y="265" width="130" height="132" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="459" y="296" text-anchor="middle" class="tiny strong">ToolAgentLoop</text>
            <text x="459" y="329" text-anchor="middle" class="tiny">{t('parser · tools', '解析 · 工具')}</text>
            <text x="459" y="354" text-anchor="middle" class="tiny">{t('turns · mask', '轮次 · mask')}</text>
            <line x1="524" y1="331" x2="548" y2="331" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#agent-arrow)" />
            <rect x="553" y="265" width="111" height="132" rx="11" fill="var(--panel)" stroke="var(--muted)" />
            <text x="608" y="296" text-anchor="middle" class="tiny strong">SGLang</text>
            <text x="608" y="318" text-anchor="middle" class="tiny strong">Rollout</text>
            <text x="608" y="352" text-anchor="middle" class="tiny">prompt_ids</text>
            <text x="608" y="377" text-anchor="middle" class="tiny">→ response_ids</text>
            <text x="529" y="426" text-anchor="middle" class="tiny">{t('tool state above token generation', '工具状态移到 token 生成之外')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <text x="36" y="525" class="small">·</text>
            <text x="50" y="525" class="small">{t('missing agent_name field → single_turn_agent', '没有 agent_name 字段 → single_turn_agent')}</text>
            <text x="36" y="555" class="small">·</text>
            <text x="50" y="555" class="small">{t('unknown name → assert; no silent fallback', '未注册名字 → assert；不悄悄换 loop')}</text>
          </g>
        {:else}
          <rect x="50" y="82" width="200" height="70" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x="150" y="110" text-anchor="middle" class="small strong">request r1</text>
          <text x="150" y="137" text-anchor="middle" class="mono">agent_name = tool_agent</text>
          <line x1="150" y1="152" x2="150" y2="178" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#agent-arrow)" opacity={phase >= 1 ? 1 : 0} />
          <g opacity={phase >= 1 ? 1 : 0} class="reveal">
            <rect x="40" y="183" width="220" height="68" rx="11" fill="var(--panel)" stroke="var(--accent)" />
            <text x="150" y="211" text-anchor="middle" class="small strong">AgentLoopWorker</text>
            <text x="150" y="236" text-anchor="middle" class="tiny">{t('registry: name → loop', 'registry：名字 → loop')}</text>
            <line x1="150" y1="251" x2="150" y2="277" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#agent-arrow)" />
            <rect data-owner="tool-agent" x="40" y="282" width="220" height="68" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="311" text-anchor="middle" class="small strong">ToolAgentLoop</text>
            <text x="150" y="336" text-anchor="middle" class="tiny">{t('owns interaction state', '管理交互状态')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} class="reveal">
            <rect x="25" y="385" width="250" height="178" rx="13" fill="var(--bg)" stroke="var(--line)" />
            <text x="45" y="413" class="tiny strong">{t('BEFORE · one owner', '之前 · 一个管理者')}</text>
            <rect x="45" y="435" width="210" height="90" rx="11" fill="var(--panel)" stroke="var(--muted)" />
            <text x="150" y="464" text-anchor="middle" class="small strong">SGLangRollout</text>
            <text x="150" y="491" text-anchor="middle" class="tiny">{t('token generation + tool state', 'token 生成 + 工具状态')}</text>
            <text x="150" y="547" text-anchor="middle" class="tiny">{t('two jobs in one box', '两件事在同一个框里')}</text>

            <rect x="25" y="585" width="250" height="245" rx="13" fill="var(--bg)" stroke="var(--line)" />
            <text x="45" y="613" class="tiny strong">{t('WITH AGENTLOOP · split owners', '使用 AGENTLOOP · 分开管理')}</text>
            <rect x="45" y="635" width="210" height="64" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="661" text-anchor="middle" class="small strong">ToolAgentLoop</text>
            <text x="150" y="685" text-anchor="middle" class="tiny">{t('parser · tools · turns · mask', '解析 · 工具 · 轮次 · mask')}</text>
            <line x1="150" y1="699" x2="150" y2="721" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#agent-arrow)" />
            <rect x="45" y="726" width="210" height="64" rx="11" fill="var(--panel)" stroke="var(--muted)" />
            <text x="150" y="752" text-anchor="middle" class="small strong">SGLangRollout</text>
            <text x="150" y="777" text-anchor="middle" class="tiny">prompt_ids → response_ids</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <text x="25" y="858" class="small">·</text>
            <text x="39" y="858" class="tiny">{t('missing field → single_turn_agent', '没有字段 → single_turn_agent')}</text>
            <text x="25" y="886" class="small">·</text>
            <text x="39" y="886" class="tiny">{t('unknown name → assert, not a fallback', '未注册名字 → assert，不换 loop')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>{t('Next: how does the first model call reach a server?', '下一步：第一次模型调用怎样到达 server？')}</text>
      {/if}
      {#if step === 1}
        <text x={phone ? 18 : 36} y="58" class="label">request_id = u · {t('created once for this run', '本次运行只创建一次')}</text>
        {#if !phone}
          <rect x="36" y="88" width="170" height="82" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x="121" y="118" text-anchor="middle" class="small strong">prompt_ids = P</text>
          <text x="121" y="146" text-anchor="middle" class="tiny">{t('P = initial prompt IDs', 'P = 初始 prompt ID')}</text>
          <line x1="206" y1="129" x2="254" y2="129" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#agent-arrow)" opacity={phase >= 2 ? 1 : 0} />
          <rect x="260" y="88" width="210" height="82" rx="11" fill="var(--panel)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="365" y="115" text-anchor="middle" class="tiny strong">AsyncLLMServerManager</text>
          <text x="365" y="143" text-anchor="middle" class="tiny">{t('new ID → least assignment count', '新 ID → 最小分配计数')}</text>
          <rect x="500" y="82" width="80" height="66" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="540" y="110" text-anchor="middle" class="small strong">S0</text>
          <text x="540" y="134" text-anchor="middle" class="tiny">count = 2</text>
          <rect data-server-selected="S1" x="596" y="82" width="88" height="66" rx="10" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="640" y="110" text-anchor="middle" class="small strong">S1</text>
          <text x="640" y="134" text-anchor="middle" class="tiny">count = 1</text>
          <g opacity={phase >= 1 ? 1 : 0} class="reveal">
            <text x="592" y="184" text-anchor="middle" class="result">min(2, 1) → S1</text>
            <text x="592" y="212" text-anchor="middle" class="small">S1: 1 + 1 = 2 · store u → S1</text>
            <line x1="470" y1="129" x2="588" y2="129" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#agent-arrow)" />
          </g>
          <g opacity={phase >= 2 ? 1 : 0} class="reveal">
            <rect x="120" y="245" width="480" height="72" rx="11" fill="var(--panel)" stroke="var(--accent)" />
            <text x="360" y="274" text-anchor="middle" class="small strong">S1 · token IDs in → token IDs out</text>
            <text x="360" y="300" text-anchor="middle" class="tiny">AsyncSGLangServer → rollout worker → engine</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <text x="360" y="356" text-anchor="middle" class="small strong">{t('returned model span A', '返回的模型片段 A')}</text>
            {#each N.AGENT_LOOP.A as id, i}
              <rect x={270 + i * 64} y="378" width="58" height="48" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={299 + i * 64} y="408" text-anchor="middle" class="small strong">{id}</text>
            {/each}
          </g>
          <g opacity={phase >= 4 ? 1 : 0} class="reveal">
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
        {:else}
          <rect x="45" y="82" width="210" height="68" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x="150" y="110" text-anchor="middle" class="small strong">prompt_ids = P</text>
          <text x="150" y="136" text-anchor="middle" class="tiny">{t('P = initial prompt IDs', 'P = 初始 prompt ID')}</text>
          <line x1="150" y1="150" x2="150" y2="176" stroke="var(--accent)" stroke-width="2.5" marker-end="url(#agent-arrow)" opacity={phase >= 2 ? 1 : 0} />
          <rect x="35" y="181" width="230" height="76" rx="11" fill="var(--panel)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="150" y="209" text-anchor="middle" class="tiny strong">AsyncLLMServerManager</text>
          <text x="150" y="235" text-anchor="middle" class="tiny">{t('new ID → least count', '新 ID → 最小分配计数')}</text>
          <rect x="35" y="279" width="105" height="62" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="87" y="306" text-anchor="middle" class="small strong">S0</text>
          <text x="87" y="329" text-anchor="middle" class="tiny">count = 2</text>
          <rect data-server-selected="S1" x="160" y="279" width="105" height="62" rx="10" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="212" y="306" text-anchor="middle" class="small strong">S1</text>
          <text x="212" y="329" text-anchor="middle" class="tiny">count = 1</text>
          <g opacity={phase >= 1 ? 1 : 0} class="reveal">
            <text x="150" y="377" text-anchor="middle" class="result">min(2, 1) → S1</text>
            <text x="150" y="405" text-anchor="middle" class="tiny">S1: 1 + 1 = 2 · store u → S1</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0} class="reveal">
            <rect x="35" y="435" width="230" height="76" rx="11" fill="var(--panel)" stroke="var(--accent)" />
            <text x="150" y="463" text-anchor="middle" class="small strong">S1 · token IDs in → out</text>
            <text x="150" y="489" text-anchor="middle" class="tiny">server → worker → engine</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <text x="150" y="550" text-anchor="middle" class="small strong">{t('returned A', '返回的 A')}</text>
            {#each N.AGENT_LOOP.A as id, i}
              <rect x={43 + i * 74} y="572" width="64" height="48" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={75 + i * 74} y="602" text-anchor="middle" class="small strong">{id}</text>
            {/each}
          </g>
          <g opacity={phase >= 4 ? 1 : 0} class="reveal">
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
        {#if !phone}
          <g opacity={phase >= 1 ? 1 : 0} class="reveal">
            <rect x="34" y="205" width="126" height="82" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="97" y="235" text-anchor="middle" class="small strong">parse A</text>
            <text x="97" y="262" text-anchor="middle" class="tiny">1 FunctionCall</text>
            <line x1="160" y1="246" x2="182" y2="246" stroke="var(--gen)" stroke-width="2.5" marker-end="url(#agent-tool-arrow)" />
          </g>
          <g opacity={phase >= 2 ? 1 : 0} class="reveal">
            <rect x="187" y="205" width="126" height="82" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="250" y="235" text-anchor="middle" class="small strong">tool.create()</text>
            <text x="250" y="262" text-anchor="middle" class="tiny">instance i</text>
            <line x1="313" y1="246" x2="335" y2="246" stroke="var(--gen)" stroke-width="2.5" marker-end="url(#agent-tool-arrow)" />
            <rect x="340" y="205" width="142" height="82" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="411" y="235" text-anchor="middle" class="small strong">tool.execute</text>
            <text x="411" y="262" text-anchor="middle" class="tiny">(i, arguments)</text>
            <line x1="482" y1="246" x2="504" y2="246" stroke="var(--gen)" stroke-width="2.5" marker-end="url(#agent-tool-arrow)" />
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <rect data-tool-release="i" x="509" y="205" width="176" height="82" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="597" y="235" text-anchor="middle" class="small strong">finally: release(i)</text>
            <text x="597" y="262" text-anchor="middle" class="tiny">{t('created instance only', '仅限已创建实例')}</text>
            <rect x="190" y="340" width="340" height="70" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="360" y="370" text-anchor="middle" class="small strong">{t('success → tool response', '成功 → 工具结果')}</text>
            <text x="360" y="394" text-anchor="middle" class="tiny">{t('gathered after release', '释放后汇总结果')}</text>
          </g>
          <g opacity={phase >= 4 ? 1 : 0} class="reveal">
            <rect x="36" y="455" width="648" height="170" rx="13" fill="var(--bg)" stroke="var(--eos)" stroke-dasharray="6 4" />
            <text x="58" y="485" class="tiny strong">{t('ALTERNATIVE · execute throws', '另一种情况 · 执行抛出异常')}</text>
            <text x="58" y="520" class="small">finally {t('still releases created i', '仍释放已创建的 i')}</text>
            <text x="58" y="550" class="small">return Exception → gather → break</text>
            <text x="58" y="580" class="small strong">{t('A stays · this iteration’s tool responses never append', 'A 保留 · 本轮工具结果不追加')}</text>
            <text x="58" y="606" class="tiny">{t('no tool-response tokenization happens on this branch', '这个分支不再编码工具结果')}</text>
          </g>
        {:else}
          <g opacity={phase >= 1 ? 1 : 0} class="reveal">
            <rect x="45" y="190" width="210" height="66" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="218" text-anchor="middle" class="small strong">parse A</text>
            <text x="150" y="242" text-anchor="middle" class="tiny">1 FunctionCall</text>
            <line x1="150" y1="256" x2="150" y2="278" stroke="var(--gen)" stroke-width="2.5" marker-end="url(#agent-tool-arrow)" />
          </g>
          <g opacity={phase >= 2 ? 1 : 0} class="reveal">
            <rect x="45" y="283" width="210" height="66" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="311" text-anchor="middle" class="small strong">tool.create() · i</text>
            <text x="150" y="335" text-anchor="middle" class="tiny">{t('instance created', '实例已创建')}</text>
            <line x1="150" y1="349" x2="150" y2="371" stroke="var(--gen)" stroke-width="2.5" marker-end="url(#agent-tool-arrow)" />
            <rect x="45" y="376" width="210" height="66" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="404" text-anchor="middle" class="small strong">tool.execute</text>
            <text x="150" y="428" text-anchor="middle" class="tiny">(i, arguments)</text>
            <line x1="150" y1="442" x2="150" y2="464" stroke="var(--gen)" stroke-width="2.5" marker-end="url(#agent-tool-arrow)" />
          </g>
          <g opacity={phase >= 3 ? 1 : 0} class="reveal">
            <rect data-tool-release="i" x="45" y="469" width="210" height="66" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="497" text-anchor="middle" class="small strong">finally: release(i)</text>
            <text x="150" y="521" text-anchor="middle" class="tiny">{t('created instance only', '仅限已创建实例')}</text>
            <rect x="45" y="560" width="210" height="66" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="588" text-anchor="middle" class="small strong">{t('success → response', '成功 → 工具结果')}</text>
            <text x="150" y="612" text-anchor="middle" class="tiny">{t('gathered after release', '释放后汇总结果')}</text>
          </g>
          <g opacity={phase >= 4 ? 1 : 0} class="reveal">
            <rect x="25" y="665" width="250" height="300" rx="13" fill="var(--bg)" stroke="var(--eos)" stroke-dasharray="6 4" />
            <text x="43" y="695" class="tiny strong">{t('ALTERNATIVE · execute throws', '另一种情况 · 执行异常')}</text>
            <text x="43" y="735" class="small">finally {t('still releases i', '仍释放 i')}</text>
            <text x="43" y="775" class="small">return Exception</text>
            <text x="43" y="810" class="small">gather → break</text>
            <text x="43" y="850" class="small strong">{t('A stays · tool responses', 'A 保留 · 本轮工具结果')}</text>
            <text x="43" y="878" class="small strong">{t('never append on this branch', '在这个分支不追加')}</text>
            <text x="43" y="920" class="tiny">{t('no tool-response tokenization', '不再编码工具结果')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small" opacity={phase >= 4 ? 1 : 0}>{t(phone ? 'Next: how does T join the IDs?' : 'Next: how does the successful tool response join the IDs?', phone ? '下一步：T 怎样加入 ID？' : '下一步：成功的工具结果怎样加入 ID？')}</text>
      {/if}
      {#if step === 3}
        <text x={phone ? 18 : 36} y="56" class="label">{t(phone ? 'T = templated response − system prefix' : 'chat template(tool response) − system prefix = T(2)', phone ? 'T = 模板化结果 − system 前缀' : 'chat 模板(工具结果) − system 前缀 = T(2)')}</text>
        {#each N.AGENT_LOOP.T as id, i}
          <rect x={phone ? 25 + i * 55 : 48 + i * 72} y="82" width={phone ? 48 : 62} height="48" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={phone ? 49 + i * 55 : 79 + i * 72} y="112" text-anchor="middle" class="small strong">{id}</text>
        {/each}
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          <text x={phone ? 215 : 525} y="111" text-anchor="middle" class="result">3 + 2 = 5 &lt; 12</text>
          <text x={phone ? 215 : 525} y="139" text-anchor="middle" class="tiny">{t('fits, so T may append', '放得下，T 才能追加')}</text>
        </g>
        <text x={phone ? 18 : 36} y="196" class="small strong">{t('one accumulated response suffix', '同一条累积 response 后缀')}</text>
        {#each responseTape as cell, i}
          {@const x = phone ? 28 + i * 27 : 70 + i * 64}
          {@const cw = phone ? 23 : 56}
          <g opacity={phase >= cell.at ? 1 : 0} class="reveal">
            <rect data-tape-cell={cell.id} {x} y="220" width={cw} height="52" rx="6" fill={cell.kind === 'tool' ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={cell.kind === 'tool' ? 'var(--gen)' : 'var(--accent)'} />
            <text x={x + cw / 2} y="252" text-anchor="middle" class={phone ? 'tiny strong' : 'small strong'}>{cell.id}</text>
            <text x={x + cw / 2} y="292" text-anchor="middle" class="tiny">{cell.kind === 'tool' ? 0 : 1}</text>
          </g>
        {/each}
        <text x={phone ? 18 : 36} y="322" class="tiny">{t(phone ? 'blue = model / 1 · orange = tool / 0' : 'blue = model token / mask 1 · orange = tool token / mask 0', phone ? '蓝 = 模型 / 1 · 橙 = 工具 / 0' : '蓝 = 模型 token / mask 1 · 橙 = 工具 token / mask 0')}</text>
        <text x={phone ? 18 : 36} y="350" class="tiny">{t('P stays before this response suffix', 'P 留在这段 response 后缀之前')}</text>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <rect x={phone ? 25 : 55} y="390" width={phone ? 250 : 280} height="100" rx="11" fill="var(--panel)" stroke="var(--accent)" />
          <text x={phone ? 150 : 195} y="422" text-anchor="middle" class="small strong">request_id = u · prompt_ids = P+A+T</text>
          <text x={phone ? 150 : 195} y="452" text-anchor="middle" class="tiny">{t('the second generation call', '第二次模型调用')}</text>
        </g>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <rect x={phone ? 25 : 370} y={phone ? 515 : 390} width={phone ? 250 : 295} height={phone ? 86 : 100} rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 150 : 517} y={phone ? 540 : 416} text-anchor="middle" class="tiny strong">{t('assignment-map hit · existing u → same S1', '分配映射命中 · 已有 u → 同一个 S1')}</text>
          <text x={phone ? 150 : 517} y={phone ? 566 : 442} text-anchor="middle" class="tiny">{t('prefix/KV cache not shown', '未展示 prefix/KV cache')}</text>
          <text x={phone ? 150 : 517} y={phone ? 592 : 468} text-anchor="middle" class="tiny">S0 = 2 · S1 = 2 · {t('no new assignment', '没有新分配')}</text>
        </g>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <text x={phone ? 150 : 195} y={phone ? 640 : 525} text-anchor="middle" class="small strong">{t('B returns through the same S1', 'B 仍由同一个 S1 返回')}</text>
        </g>
        <g opacity={phase >= 5 ? 1 : 0} class="reveal">
          <rect x={phone ? 25 : 110} y={phone ? 690 : 555} width={phone ? 250 : 500} height="86" rx="11" fill="var(--panel)" stroke="var(--line)" />
          <text x={W / 2} y={phone ? 723 : 585} text-anchor="middle" class="result">3 + 2 + 4 = 9 · 3 + 4 = 7 mask 1</text>
          <text x={W / 2} y={phone ? 752 : 615} text-anchor="middle" class="small">assistant_turns = 2 · user_turns = 1</text>
        </g>
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small" opacity={phase >= 5 ? 1 : 0}>{t('Next: where can this loop stop?', '下一步：这个 loop 能在哪里停止？')}</text>
      {/if}
      {#if step === 4}
        <text x={phone ? 18 : 36} y="58" class="label">response_length = 12 · {t('current path: 9 real tokens', '本请求：9 个真实 token')}</text>
        {#each responseTape as cell, i}
          {@const x = phone ? 28 + i * 27 : 70 + i * 64}
          {@const cw = phone ? 23 : 56}
          <rect {x} y="88" width={cw} height="50" rx="6" fill={cell.kind === 'tool' ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={cell.kind === 'tool' ? 'var(--gen)' : 'var(--accent)'} />
          <text x={x + cw / 2} y="119" text-anchor="middle" class={phone ? 'tiny strong' : 'small strong'}>{cell.id}</text>
          <text x={x + cw / 2} y="157" text-anchor="middle" class="tiny">{cell.kind === 'tool' ? 0 : 1}</text>
        {/each}
        <rect x={phone ? 25 : 36} y="195" width={phone ? 250 : 648} height={phone ? 125 : 110} rx="12" fill="var(--panel)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
        <text x={W / 2} y="225" text-anchor="middle" class="small" opacity={phase >= 0 ? 1 : 0}>9 &lt; 12 · {t('response budget remains', '还有长度余量')}</text>
        <text x={W / 2} y="253" text-anchor="middle" class="small" opacity={phase >= 1 ? 1 : 0}>{t('assistant and user caps not reached', 'assistant 和 user 轮次都未到上限')}</text>
        <text x={W / 2} y={phone ? 290 : 283} text-anchor="middle" class="result" opacity={phase >= 2 ? 1 : 0}>B → tool_calls = [] → break</text>
        {#each stopGates as gate, i}
          {@const y = phone ? 380 + i * 112 : 340 + i * 68}
          <g opacity={phase >= gate.at ? 1 : 0} class="reveal" data-stop-gate={i + 1}>
            <rect x={phone ? 25 : 36} {y} width={phone ? 250 : 648} height={phone ? 96 : 58} rx="10" fill={gate.current ? 'var(--accent-soft)' : 'var(--bg)'} stroke={gate.current ? 'var(--accent)' : i === 4 ? 'var(--eos)' : 'var(--muted)'} stroke-dasharray={gate.current ? '0' : '5 3'} />
            <text x={phone ? 43 : 56} y={y + (phone ? 28 : 24)} class="small strong">{t(gate.title, gate.titleZh)}</text>
            <text x={phone ? 43 : 56} y={y + (phone ? 62 : 46)} class="tiny">{t(gate.body, gate.bodyZh)}</text>
          </g>
        {/each}
        <g opacity={phase >= 5 ? 1 : 0} class="reveal">
          {#if phone}
            <rect x="25" y="1070" width="250" height="72" rx="11" fill="var(--panel)" stroke="var(--line)" />
            <text x="150" y="1100" text-anchor="middle" class="small strong">user_turns = 1 · assistant_turns = 2</text>
            <text x="150" y="1127" text-anchor="middle" class="tiny">{t('nine real tokens leave the loop', 'loop 留下 9 个真实 token')}</text>
          {/if}
          <text x={W / 2} y={H - 42} text-anchor="middle" class="small">{t('Next: how does the worker pad this output?', '下一步：worker 怎样补齐这个输出？')}</text>
        </g>
      {/if}
      {#if step === 5}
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
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          <text x={W / 2} y="176" text-anchor="middle" class="result">{N.AGENT_LOOP.realTokens} + {N.AGENT_LOOP.padTokens} = {N.AGENT_LOOP.responseLength}</text>
          <text x={W / 2} y="200" text-anchor="middle" class="tiny">{t(phone ? 'right pad = pad cells after the answer' : 'right padding = add pad cells after the real tokens', '右侧补格 = 把 pad 加在真实 token 后面')}</text>
        </g>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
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
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text x={phone ? 18 : 36} y="478" class="small strong">final response_mask</text>
          {#each maskCells as cell, i}
            {@const x = phone ? 14 + i * 23 : 48 + i * 52}
            {@const cw = phone ? 20 : 46}
            <rect {x} y="488" width={cw} height="48" rx="5" fill={cell.kind === 'model' ? 'var(--accent-soft)' : cell.kind === 'tool' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={cell.kind === 'model' ? 'var(--accent)' : cell.kind === 'tool' ? 'var(--gen)' : 'var(--muted)'} stroke-dasharray={cell.kind === 'pad' ? '4 3' : '0'} />
            <text data-final-mask-cell={i} x={x + cw / 2} y="518" text-anchor="middle" class="small strong">{cell.final}</text>
          {/each}
          {#if phone}
            <text x={W / 2} y="566" text-anchor="middle" class="small strong">mask 1: {N.AGENT_LOOP.modelTokens} {t('model', '个模型格')}</text>
            <text x={W / 2} y="592" text-anchor="middle" class="small strong">mask 0: {N.AGENT_LOOP.toolTokens} {t('tool', '个工具格')} + {N.AGENT_LOOP.padTokens} {t('pad', '个补格')}</text>
          {:else}
            <text x={W / 2} y="578" text-anchor="middle" class="result">mask 1: {N.AGENT_LOOP.modelTokens} {t('model cells', '个模型格')} · mask 0: {N.AGENT_LOOP.toolTokens} {t('tool', '个工具格')} + {N.AGENT_LOOP.padTokens} {t('pad cells', '个补格')}</text>
          {/if}
          {#each [{ x: phone ? 25 : 190, kind: 'model', label: t('model', '模型') }, { x: phone ? 115 : 330, kind: 'tool', label: t('tool', '工具') }, { x: phone ? 205 : 470, kind: 'pad', label: t('pad', '补格') }] as item}
            <rect x={item.x} y={phone ? 616 : 606} width="14" height="14" rx="3" fill={item.kind === 'model' ? 'var(--accent-soft)' : item.kind === 'tool' ? 'var(--gen-soft)' : 'var(--bg)'} stroke={item.kind === 'model' ? 'var(--accent)' : item.kind === 'tool' ? 'var(--gen)' : 'var(--muted)'} stroke-dasharray={item.kind === 'pad' ? '3 2' : '0'} />
            <text x={item.x + 22} y={phone ? 628 : 618} class="tiny">{item.label}</text>
          {/each}
        </g>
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
    .viz[data-animation-step="0"] .tiny { font-size: 13px; }
    .viz[data-animation-step="1"] .label, .viz[data-animation-step="1"] .small, .viz[data-animation-step="1"] .tiny,
    .viz[data-animation-step="2"] .label, .viz[data-animation-step="2"] .small, .viz[data-animation-step="2"] .tiny,
    .viz[data-animation-step="3"] .label, .viz[data-animation-step="3"] .small, .viz[data-animation-step="3"] .tiny { font-size: 14px; }
    .viz[data-animation-step="4"] .label, .viz[data-animation-step="4"] .small, .viz[data-animation-step="4"] .tiny,
    .viz[data-animation-step="4"] .mono, .viz[data-animation-step="4"] .result { font-size: 16px; }
    .footnote, .mask-step .footnote { font-size: 16px; }
    .viz[data-animation-step="4"] .footnote { font-size: 24px; }
  }
  .reveal { transition: opacity 400ms; }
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
