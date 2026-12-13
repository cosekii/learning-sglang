<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { CLOSE_VISIBLE_TEXT, CLOSE_CLIENT_EVENT_ID } from '../../omni/numbers';

  type Step = {
    caption: string;
    captionZh: string;
    title: string;
    titleZh: string;
    phoneTitle: string;
    phoneTitleZh: string;
  };

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps: Step[] = [{
    caption: 'One unfinished reply holds "partial". Three close-result groups still have no answers.',
    captionZh: '一个未完成的回答是“partial”。三组关闭结果仍没有答案。',
    title: 'A close request needs results',
    titleZh: '关闭请求需要结果',
    phoneTitle: '3 results missing',
    phoneTitleZh: '三组结果待回答',
  }];

  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });

  const PHASE_COUNTS = [4];
  const PHASE_MS = 1400, REST_MS = 2200;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
    phase = 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = count * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });

  const finalPhase = $derived(PHASE_COUNTS[step] - 1);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? 310 : 520);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      <LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 6 : 20} label={t('loops', '循环')} />
      <text x={phone ? 18 : 30} y={phone ? 18 : 32} class="title">{t(cur.phoneTitle, cur.phoneTitleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t('receipt = a client-visible close result', '回执 = 客户端可见的关闭结果')}</text>
      <text x={phone ? 18 : 30} y={phone ? 58 : 80} class="small">{t('event_id = your label for matching later events', 'event_id = 你用来对应后续事件的标签')}</text>

      {#if !phone}
        <rect x="30" y="110" width="300" height="170" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
        <rect x="48" y="123" width="10" height="10" rx="2" fill="var(--accent)" />
        <text x="64" y="137" class="small strong">{t('RUN C · PUBLIC CLOSE FIXTURE', 'RUN C · 公开关闭测试例')}</text>
        <text x="48" y="165" class="small strong">{t('REPLY CREATED · UNFINISHED', '回答已创建 · 未完成')}</text>
        <text x="48" y="199" class="code">adapter text = "{CLOSE_VISIBLE_TEXT}"</text>
        <text x="48" y="229" class="tag">{t('response.created reached the client = visible', '客户端收到 response.created = 可见')}</text>
        <text x="48" y="255" class="tag">{t('no final reply status yet', '还没有最终回答状态')}</text>

        <g data-close-receipts="unanswered">
          <rect x="390" y="110" width="300" height="170" rx="10" fill="var(--bg)" stroke={phase >= 3 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase >= 3 ? 3 : 1} />
          <rect x="408" y="123" width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--line)" />
          <text x="424" y="137" class="small strong">{t('3 RESULT GROUPS · NO ANSWERS', '三组结果 · 尚无答案')}</text>
          <text x="408" y="174" class="result">1 · reply: text + status ?</text>
          <text x="408" y="211" class="result">2 · session.closed or cleanup error ?</text>
          <text x="408" y="248" class="result">3 · WebSocket = connection frame ?</text>
        </g>

        <rect data-close-destination="realtime-runtime" data-runtime-state={phase >= 2 ? 'request-received' : 'waiting'} x="390" y="292" width="300" height="30" rx="7" fill="var(--bg)" stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 2 ? 3 : 1} />
        <text x="408" y="313" class="small strong">REALTIME RUNTIME · {t(phase >= 2 ? 'request received' : 'waiting', phase >= 2 ? '已收到请求' : '等待')}</text>
        <g data-close-request={phase >= 2 ? 'arrived' : phase >= 1 ? 'sent' : 'not-sent'}>
          <rect x="30" y="338" width="660" height="86" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" stroke-width={phase === 1 ? 3 : 1} stroke-dasharray={phase >= 1 ? 'none' : '5 4'} />
          <rect x="48" y="351" width="10" height="10" rx="2" fill="var(--gen)" />
          <text x="64" y="365" class="small strong">/v1/realtime · session.close</text>
          <text x="48" y="393" class="code">event_id = {CLOSE_CLIENT_EVENT_ID}</text>
          <text x="48" y="415" class="tag">{t(phase >= 2 ? 'the same request reached the runtime' : phase >= 1 ? 'request sent · no results yet' : 'not sent yet · amber marks the client request', phase >= 2 ? '同一请求已到达 runtime' : phase >= 1 ? '请求已发出 · 尚无结果' : '尚未发出 · 橙色表示客户端请求')}</text>
        </g>
        <path data-close-arrow={phase >= 2 ? 'arrived' : 'waiting'} d="M 540 338 V 325" fill="none" stroke="var(--gen)" stroke-width="3" opacity={phase >= 1 ? 1 : 0} />
        <text data-close-recap={phase >= 3} x="360" y="454" text-anchor="middle" class="small strong" opacity={phase >= 3 ? 1 : 0}>{t('1 reply · 3 groups · not arrival order · success or failure', '1 个回答 · 三组结果 · 非到达顺序 · 成功或失败')}</text>
        <text x="360" y="494" text-anchor="middle" class="footnote">{t('Public test supplies “partial” and client_session.close.', '公开测试给出 “partial” 和 client_session.close。')}</text>
        <text x="360" y="510" text-anchor="middle" class="footnote">{t('Source-derived animation · Python test not run', '按源码推演动画 · 未运行 Python 测试')}</text>
      {:else}
        <rect x="18" y="68" width="264" height="58" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <rect x="256" y="76" width="9" height="9" rx="2" fill="var(--accent)" />
        <text x="30" y="85" class="small strong">RUN C · {t('REPLY CREATED', '回答已创建')}</text>
        <text x="30" y="103" class="code">adapter text = "{CLOSE_VISIBLE_TEXT}"</text>
        <text x="30" y="122" class="tag">{t('created received · unfinished', '已收到 created · 未完成')}</text>

        <rect data-close-destination="realtime-runtime" data-runtime-state={phase >= 2 ? 'request-received' : 'waiting'} x="18" y="130" width="264" height="20" rx="6" fill="var(--bg)" stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 2 ? 2 : 1} />
        <text x="30" y="145" class="small strong">RUNTIME · {t(phase >= 2 ? 'request received' : 'waiting', phase >= 2 ? '已收到请求' : '等待')}</text>
        <g data-close-request={phase >= 2 ? 'arrived' : phase >= 1 ? 'sent' : 'not-sent'}>
          <rect x="18" y="154" width="264" height="42" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" stroke-width={phase === 1 ? 3 : 1} stroke-dasharray={phase >= 1 ? 'none' : '5 4'} />
          <rect x="256" y="162" width="9" height="9" rx="2" fill="var(--gen)" />
          <text x="30" y="170" class="small strong">/v1/realtime · session.close</text>
          <text x="30" y="189" class="code">event_id = {CLOSE_CLIENT_EVENT_ID}</text>
        </g>
        <path data-close-arrow={phase >= 2 ? 'arrived' : 'waiting'} d="M 258 154 V 151" fill="none" stroke="var(--gen)" stroke-width="2" opacity={phase >= 1 ? 1 : 0} />

        <g data-close-receipts="unanswered">
          <rect x="18" y="202" width="264" height="60" rx="8" fill="var(--bg)" stroke={phase >= 3 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase >= 3 ? 3 : 1} />
          <rect x="256" y="210" width="9" height="9" rx="2" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="219" class="result">1 {t('reply', '回答')}: text + status ?</text>
          <text x="30" y="237" class="result">2 session.closed / {t('cleanup error', '清理错误')} ?</text>
          <text x="30" y="255" class="result">3 WebSocket = {t('connection frame', '连接关闭帧')} ?</text>
        </g>
        <text data-close-recap={phase >= 3} x="150" y="278" text-anchor="middle" class="small strong" opacity={phase >= 3 ? 1 : 0}>{t('3 groups · not order · success or failure', '三组结果 · 非顺序 · 成功或失败')}</text>
        <text x="150" y="300" text-anchor="middle" class="footnote">{t('public fixture · test not run', '公开测试例 · 未运行测试')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 13px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .tag { font-size: 13px; fill: var(--fg); }
  .footnote { font-size: 13px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .result { font-size: 11px; }
    .code { font-size: 11px; }
    .tag { font-size: 11px; }
    .footnote { font-size: 11px; }
    :global(.controls .buttons .chapter) { max-width: 50%; }
  }
</style>
