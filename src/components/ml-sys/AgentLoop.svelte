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
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <defs>
        <marker id="agent-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" /></marker>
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
  .reveal { transition: opacity 400ms; }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .tiny { font-size: 11px; }
    .mono, .result { font-size: 12px; }
  }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
