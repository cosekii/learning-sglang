<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { CLOSE_VISIBLE_TEXT, CLOSE_CLIENT_EVENT_ID, CLOSE_CLIENT_REASON, CLOSE_ADAPTER_WAIT_S, CLOSE_TEST_WAIT_S, CLOSE_SUCCESS_WS, CLOSE_FAILURE_WS, CLOSE_FAILURE_REASON } from '../../omni/numbers';

  type Scene = 'request' | 'cleanup' | 'success' | 'failure';
  type Step = {
    scene: Scene;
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
    scene: 'request',
    caption: 'One unfinished reply holds "partial". Three close-result groups still have no answers.',
    captionZh: '一个未完成的回答是“partial”。三组关闭结果仍没有答案。',
    title: 'A close request needs results',
    titleZh: '关闭请求需要结果',
    phoneTitle: '3 results missing',
    phoneTitleZh: '三组结果待回答',
  }, {
    scene: 'cleanup',
    caption: 'The runtime enters CLOSING and discards pending input. Normal close results wait for two separate cleanup waits.',
    captionZh: 'runtime 进入 CLOSING，丢弃 pending 输入。正常关闭结果等待两段独立清理。',
    title: 'Cleanup holds the close results',
    titleZh: '清理挡住关闭结果',
    phoneTitle: 'Two cleanup waits',
    phoneTitleZh: '两段清理等待',
  }, {
    scene: 'success',
    caption: 'Cleanup succeeds. The reply ends cancelled, session.closed returns the client id, and WebSocket closes 1000.',
    captionZh: '清理成功。回答以 cancelled 结束，session.closed 带回客户端 id，WebSocket 以 1000 关闭。',
    title: 'Success orders the close results',
    titleZh: '成功后的关闭顺序',
    phoneTitle: 'Close order',
    phoneTitleZh: '关闭顺序',
  }, {
    scene: 'failure',
    caption: 'Another close stalls adapter.close until its wait times out. Fatal cleanup_timeout replaces session.closed; WebSocket closes 1011.',
    captionZh: '另一次关闭让 adapter.close 卡住，等待超时。fatal cleanup_timeout 取代 session.closed；WebSocket 以 1011 关闭。',
    title: 'A stalled cleanup replaces the success receipt',
    titleZh: '清理卡住后，失败回执取代正常回执',
    phoneTitle: 'Source-derived stall',
    phoneTitleZh: '按源码构造：清理卡住',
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

  const PHASE_COUNTS = [4, 6, 8, 9];
  const PHASE_MS = 1400, REST_MS = 2200;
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
  const H = $derived(phone ? 310 : cur.scene === 'cleanup' ? 570 : cur.scene === 'success' || cur.scene === 'failure' ? 540 : 520);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 6 : 20} label={t('loops', '循环')} />{/if}
      <text x={phone ? 18 : 30} y={phone ? 18 : 32} class="title">{t(cur.phoneTitle, cur.phoneTitleZh)}</text>
      {#if cur.scene === 'request'}
      <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t('receipt = a client-visible close result', '回执 = 客户端可见的关闭结果')}</text>
      <text x={phone ? 18 : 30} y={phone ? 58 : 80} class="small">{t('event_id = your label for matching later events', 'event_id = 你用来对应后续事件的标签')}</text>

      {#if !phone}
        <rect x="30" y="110" width="300" height="170" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
        <rect x="48" y="123" width="10" height="10" rx="2" fill="var(--accent)" />
        <text x="64" y="137" class="small strong">{t('PUBLIC TEST EXAMPLE · SUCCESS', '公开测试例 · 成功')}</text>
        <text x="48" y="165" class="small strong">{t('REPLY CREATED · UNFINISHED', '回答已创建 · 未完成')}</text>
        <text x="48" y="199" class="code">reply text = "{CLOSE_VISIBLE_TEXT}"</text>
        <text x="48" y="229" class="tag">{t('response.created reached the client = visible', '客户端收到 response.created = 可见')}</text>
        <text x="48" y="255" class="tag">{t('no final reply status yet', '还没有最终回答状态')}</text>

        <g data-close-receipts="unanswered">
          <rect x="390" y="110" width="300" height="170" rx="10" fill="var(--bg)" stroke={phase >= 3 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase >= 3 ? 3 : 1} />
          <rect x="408" y="123" width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--line)" />
          <text x="424" y="137" class="small strong">{t('3 RESULT GROUPS · NO ANSWERS', '三组结果 · 尚无答案')}</text>
          <text x="408" y="174" class="result">1 · reply: text + status ?</text>
          <text x="408" y="211" class="result">2 · session.closed or cleanup error ?</text>
          <text x="408" y="248" class="result">3 · WebSocket close message ?</text>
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
        <text x="30" y="85" class="small strong">{t('SUCCESS EXAMPLE · REPLY CREATED', '成功例子 · 回答已创建')}</text>
        <text x="30" y="103" class="code">reply text = "{CLOSE_VISIBLE_TEXT}"</text>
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
          <text x="30" y="255" class="result">3 WebSocket {t('close message', '关闭消息')} ?</text>
        </g>
        <text data-close-recap={phase >= 3} x="150" y="278" text-anchor="middle" class="small strong" opacity={phase >= 3 ? 1 : 0}>{t('3 groups · not order · success or failure', '三组结果 · 非顺序 · 成功或失败')}</text>
        <text x="150" y="300" text-anchor="middle" class="footnote">{t('public test example · not run', '公开测试例 · 未运行')}</text>
      {/if}
      {:else if cur.scene === 'cleanup'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t('pending input = audio or images not processed yet', 'pending 输入 = 尚未处理的声音或图像')}</text>
        <text x={phone ? 18 : 30} y={phone ? 58 : 80} class="small">{t('adapter = link to the backend session', 'adapter = 后端 session 的连接')}</text>
      {#if !phone}
        <rect data-runtime-state={phase >= 1 ? 'closing' : 'open'} data-close-event-id={CLOSE_CLIENT_EVENT_ID} x="30" y="110" width="300" height="190" rx="10" fill="var(--accent-soft)" stroke={phase === 1 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 1 ? 3 : 1} />
        <rect x="48" y="123" width="10" height="10" rx="2" fill="var(--accent)" />
        <text x="64" y="137" class="small strong">{t('SUCCESS', '成功')} · {CLOSE_CLIENT_EVENT_ID}</text>
        <text x="48" y="166" class="code">{phase >= 1 ? t('CLOSING = cleanup begins · client_closed', 'CLOSING = 开始清理 · client_closed') : 'OPEN'}</text>
        <text data-reply-text={CLOSE_VISIBLE_TEXT} x="48" y="193" class="code">reply text = "{CLOSE_VISIBLE_TEXT}"</text>
        <text data-pending={phase >= 2 ? 'cleared' : 'pending'} x="48" y="222" class="code">pending_pcm = {phase >= 2 ? '[]' : '[input]'}</text>
        <text x="48" y="249" class="code">pending_frames = {phase >= 2 ? '[]' : '[image]'} · {t('granted', '已允许')}</text>
        <text x="48" y="279" class="tag">{t(phase >= 2 ? 'both discarded, not processed' : 'two constructed pending inputs', phase >= 2 ? '两项都被丢弃，没有处理' : '两个构造的 pending 输入')}</text>

        <g data-close-receipts="held">
          <rect x="390" y="110" width="300" height="190" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 4" />
          <rect x="408" y="123" width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--line)" />
          <text x="424" y="137" class="small strong">{t('CLOSE RESULTS · STILL HELD', '关闭结果 · 仍在等待')}</text>
          <text x="408" y="177" class="result">response.output_text.done: not emitted</text>
          <text x="408" y="207" class="result">response.done: not emitted</text>
          <text x="408" y="237" class="result">session.closed: not emitted</text>
          <text x="408" y="267" class="result">WebSocket close message: not emitted</text>
        </g>

        <rect data-adapter={phase >= 4 ? 'returned' : phase === 3 ? 'waiting' : 'not-called'} data-adapter-wait-s={CLOSE_ADAPTER_WAIT_S} x="30" y="330" width="300" height="112" rx="9" fill="var(--gen-soft)" stroke={phase === 3 ? 'var(--fg)' : 'var(--gen)'} stroke-width={phase === 3 ? 3 : 1} />
        <rect x="48" y="343" width="10" height="10" rx="2" fill="var(--gen)" />
        <text x="64" y="357" class="small strong">1 · ADAPTER CLEANUP</text>
        <text x="48" y="384" class="code">await adapter.close() · {t(phase >= 4 ? 'returned' : phase === 3 ? 'waiting' : 'not called', phase >= 4 ? '已返回' : phase === 3 ? '等待中' : '尚未调用')}</text>
        <text x="48" y="408" class="code">cleanup_timeout_s = {CLOSE_ADAPTER_WAIT_S} s</text>
        <text x="48" y="430" class="tag">{t('close backend session → cancel output reader', '关闭后端 session → 取消输出读取')}</text>

        <rect data-local-tasks={phase >= 5 ? 'done' : phase === 4 ? 'cancelling' : 'waiting'} x="390" y="330" width="300" height="112" rx="9" fill="var(--gen-soft)" stroke={phase === 4 ? 'var(--fg)' : 'var(--gen)'} stroke-width={phase === 4 ? 3 : 1} />
        <rect x="408" y="343" width="10" height="10" rx="2" fill="var(--gen)" />
        <text x="424" y="357" class="small strong">2 · LOCAL TASK CLEANUP</text>
        <text x="408" y="384" class="code">cancel_local_tasks</text>
        <text x="408" y="408" class="code">pump + watchdog · {t(phase >= 5 ? 'done' : phase === 4 ? 'cancel + wait' : 'waiting', phase >= 5 ? '已完成' : phase === 4 ? '取消并等待' : '等待中')}</text>
        <text x="408" y="430" class="tag">{t('pump = input · watchdog = timeout', 'pump = 输入 · watchdog = 超时')}</text>

        <text data-cleanup={phase >= 5 ? 'done' : 'waiting'} data-cleanup-recap={phase >= 5} x="360" y="476" text-anchor="middle" class="small strong" opacity={phase >= 5 ? 1 : 0}>{t('pending empty → adapter returned → local tasks done', 'pending 已清空 → adapter 已返回 → 本地 task 已完成')}</text>
        <text x="360" y="504" text-anchor="middle" class="small strong" opacity={phase >= 5 ? 1 : 0}>{t('Cleanup succeeded; the close results come next.', '清理成功；下一步读取关闭结果。')}</text>
        <text x="360" y="544" text-anchor="middle" class="footnote">{t('Constructed pending entries · 30 s is a wait limit, not a total deadline.', 'pending 项为构造 · 30 s 是等待上限，不是总期限。')}</text>
        <text x="360" y="560" text-anchor="middle" class="footnote">{t('Source-derived cleanup · Python test not run', '按源码推演清理 · 未运行 Python 测试')}</text>
      {:else}
        <rect data-runtime-state={phase >= 1 ? 'closing' : 'open'} data-close-event-id={CLOSE_CLIENT_EVENT_ID} x="18" y="68" width="264" height="82" rx="8" fill="var(--accent-soft)" stroke={phase === 1 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 1 ? 3 : 1} />
        <text x="30" y="85" class="small strong">{t('SUCCESS', '成功')} · "{CLOSE_VISIBLE_TEXT}"</text>
        <text x="30" y="103" class="code">{phase >= 1 ? t('CLOSING = cleanup begins · client_closed', 'CLOSING = 开始清理 · client_closed') : 'OPEN'}</text>
        <text data-pending={phase >= 2 ? 'cleared' : 'pending'} x="30" y="121" class="code">pending_pcm = {phase >= 2 ? '[]' : '[input]'}</text>
        <text x="30" y="139" class="code">pending_frames = {phase >= 2 ? '[]' : '[image]'} · {t('granted', '已允许')}</text>

        <rect data-adapter={phase >= 4 ? 'returned' : phase === 3 ? 'waiting' : 'not-called'} data-adapter-wait-s={CLOSE_ADAPTER_WAIT_S} x="18" y="156" width="264" height="40" rx="8" fill="var(--gen-soft)" stroke={phase === 3 ? 'var(--fg)' : 'var(--gen)'} stroke-width={phase === 3 ? 3 : 1} />
        <text x="30" y="172" class="code">adapter.close() · {CLOSE_CLIENT_EVENT_ID}</text>
        <text x="30" y="189" class="tag">{t(phase >= 4 ? 'returned' : phase === 3 ? 'waiting' : 'not called', phase >= 4 ? '已返回' : phase === 3 ? '等待中' : '尚未调用')} · {t('close session · cancel reader', '关闭 session · 取消读取')}</text>

        <rect data-local-tasks={phase >= 5 ? 'done' : phase === 4 ? 'cancelling' : 'waiting'} x="18" y="202" width="264" height="36" rx="8" fill="var(--gen-soft)" stroke={phase === 4 ? 'var(--fg)' : 'var(--gen)'} stroke-width={phase === 4 ? 3 : 1} />
        <text x="30" y="218" class="code">cancel_local_tasks · {t(phase >= 5 ? 'done' : phase === 4 ? 'cancel + wait' : 'waiting', phase >= 5 ? '已完成' : phase === 4 ? '取消并等待' : '等待中')}</text>
        <text x="30" y="233" class="tag">{t('pump = input · watchdog = timeout', 'pump = 输入 · watchdog = 超时')}</text>

        <g data-close-receipts="held" data-cleanup={phase >= 5 ? 'done' : 'waiting'}>
          <rect x="18" y="244" width="264" height="44" rx="7" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 4" />
          <text data-reply-text={CLOSE_VISIBLE_TEXT} x="30" y="260" class="result">response.output_text.done + response.done</text>
          <text x="30" y="278" class="result">session.closed + WebSocket close: {t('held', '等待')}</text>
        </g>
        <text x="150" y="300" text-anchor="middle" class="footnote">{t('constructed', '构造')} · {CLOSE_ADAPTER_WAIT_S} s {t('adapter wait · no run', 'adapter 等待 · 未运行')}</text>
      {/if}
      {:else if cur.scene === 'success'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{t('terminal = final message for a reply or session', 'terminal = 回答或 session 的最终消息')}</text>
        <text x={phone ? 18 : 30} y={phone ? 58 : 80} class="small">{t('cancelled = client close ended the unfinished reply', 'cancelled = 客户端关闭使未完成回答结束')}</text>
      {#if !phone}
        <rect data-runtime-state={phase >= 3 ? 'closed' : 'closing'} data-close-event-id={CLOSE_CLIENT_EVENT_ID} data-reply-text={CLOSE_VISIBLE_TEXT} x="30" y="110" width="220" height="282" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="48" y="139" class="small strong">{t('SUCCESS EXAMPLE', '成功例子')}</text>
        <text x="48" y="172" class="code">cleanup = done</text>
        <text x="48" y="205" class="code">reply text = "{CLOSE_VISIBLE_TEXT}"</text>
        <text x="48" y="238" class="code">client_event_id =</text>
        <text x="48" y="263" class="code">{CLOSE_CLIENT_EVENT_ID}</text>
        <text x="48" y="302" class="code">runtime = {phase >= 3 ? 'CLOSED' : 'CLOSING'}</text>
        <text x="48" y="338" class="tag">{t('cleanup finished before these events', '这些事件在清理完成后到来')}</text>
        <text x="48" y="368" class="tag">{t('the reply stays unfinished until now', '回答在此之前一直未完成')}</text>

        <g data-close-receipts={phase >= 7 ? 'complete' : 'forming'}>
          <rect data-text-done={phase >= 4 ? 'sent' : phase >= 1 ? 'queued' : 'hidden'} x="280" y="100" width="410" height="64" rx="9" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 4 ? 3 : 1} stroke-dasharray={phase >= 1 ? 'none' : '5 4'} opacity={phase >= 1 ? 1 : 0.35} />
          <text x="298" y="126" class="small strong">1 · response.output_text.done</text>
          <text x="298" y="151" class="code">text = "{CLOSE_VISIBLE_TEXT}" · {t(phase >= 4 ? 'sent' : phase >= 1 ? 'queued' : 'not created', phase >= 4 ? '已发送' : phase >= 1 ? '已排队' : '尚未生成')}</text>
          <rect data-response-done={phase >= 5 ? 'sent' : phase >= 2 ? 'queued' : 'hidden'} x="280" y="178" width="410" height="64" rx="9" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 5 ? 3 : 1} stroke-dasharray={phase >= 2 ? 'none' : '5 4'} opacity={phase >= 2 ? 1 : 0.35} />
          <text x="298" y="204" class="small strong">2 · response.done</text>
          <text x="298" y="229" class="code">status = cancelled · reason = {CLOSE_CLIENT_REASON}</text>
          <rect data-session-closed={phase >= 6 ? 'sent' : phase >= 3 ? 'queued' : 'hidden'} x="280" y="256" width="410" height="64" rx="9" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 6 ? 3 : 1} stroke-dasharray={phase >= 3 ? 'none' : '5 4'} opacity={phase >= 3 ? 1 : 0.35} />
          <text x="298" y="282" class="small strong">3 · session.closed</text>
          <text x="298" y="307" class="code">client_event_id = {CLOSE_CLIENT_EVENT_ID}</text>
          <rect data-socket-close={phase >= 7 ? 'closed' : 'hidden'} x="280" y="334" width="410" height="64" rx="9" fill={phase >= 7 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 7 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 7 ? 3 : 1} stroke-dasharray={phase >= 7 ? 'none' : '5 4'} opacity={phase >= 7 ? 1 : 0.35} />
          <text x="298" y="360" class="small strong">4 · WebSocket close message</text>
          <text x="298" y="385" class="code">code = {CLOSE_SUCCESS_WS} · reason = {CLOSE_CLIENT_REASON}</text>
        </g>
        <text data-success-recap={phase >= 4} x="360" y="438" text-anchor="middle" class="small strong" opacity={phase >= 4 ? 1 : 0}>{phase >= 7 ? `text done → response.done → session.closed → WebSocket ${CLOSE_SUCCESS_WS}` : phase === 6 ? t('sent: session.closed', '已发送：session.closed') : phase === 5 ? t('sent: response.done', '已发送：response.done') : t('sent: response.output_text.done', '已发送：response.output_text.done')}</text>
        <text x="360" y="468" text-anchor="middle" class="small strong" opacity={phase >= 7 ? 1 : 0}>{t('Reply first, then session, then connection. Next: cleanup fails.', '先回答，再 session，最后连接。下一步：清理失败。')}</text>
        <text x="360" y="514" text-anchor="middle" class="footnote">{t('Public success test · text-only example · Python test not run', '公开成功测试 · 纯文字例 · 未运行 Python 测试')}</text>
        <text x="360" y="530" text-anchor="middle" class="footnote">{t('Sender sends one queued terminal at a time; no audio-done event here.', 'sender 每次只发出一个排队终态；本例没有 audio-done 事件。')}</text>
      {:else}
        <rect data-runtime-state={phase >= 3 ? 'closed' : 'closing'} data-close-event-id={CLOSE_CLIENT_EVENT_ID} data-reply-text={CLOSE_VISIBLE_TEXT} x="18" y="68" width="264" height="66" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="30" y="85" class="small strong">{t('SUCCESS', '成功')} · "{CLOSE_VISIBLE_TEXT}"</text>
        <text x="30" y="103" class="code">{CLOSE_CLIENT_EVENT_ID}</text>
        <text x="30" y="121" class="code">runtime = {phase >= 3 ? 'CLOSED' : 'CLOSING'}</text>
        <g data-close-receipts={phase >= 7 ? 'complete' : 'forming'}>
          <rect data-text-done={phase >= 4 ? 'sent' : phase >= 1 ? 'queued' : 'hidden'} x="18" y="142" width="264" height="24" rx="6" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 4 ? 2 : 1} opacity={phase >= 1 ? 1 : 0.35} />
          <text x="30" y="159" class="result">response.output_text.done · "{CLOSE_VISIBLE_TEXT}"</text>
          <rect data-response-done={phase >= 5 ? 'sent' : phase >= 2 ? 'queued' : 'hidden'} x="18" y="174" width="264" height="24" rx="6" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 5 ? 2 : 1} opacity={phase >= 2 ? 1 : 0.35} />
          <text x="30" y="191" class="tag">response.done · cancelled/{CLOSE_CLIENT_REASON}</text>
          <rect data-session-closed={phase >= 6 ? 'sent' : phase >= 3 ? 'queued' : 'hidden'} x="18" y="206" width="264" height="24" rx="6" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 6 ? 2 : 1} opacity={phase >= 3 ? 1 : 0.35} />
          <text x="30" y="223" class="result">session.closed · {CLOSE_CLIENT_EVENT_ID}</text>
          <rect data-socket-close={phase >= 7 ? 'closed' : 'hidden'} x="18" y="238" width="264" height="24" rx="6" fill={phase >= 7 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 7 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 7 ? 2 : 1} opacity={phase >= 7 ? 1 : 0.35} />
          <text x="30" y="255" class="result">WebSocket {CLOSE_SUCCESS_WS} · {CLOSE_CLIENT_REASON}</text>
        </g>
        <text data-success-recap={phase >= 4} x="150" y="278" text-anchor="middle" class="small strong" opacity={phase >= 4 ? 1 : 0}>{phase >= 7 ? t('reply → session → socket · cleanup done', '回答 → session → socket · 清理完成') : phase === 6 ? t('sent: session.closed', '已发送：session.closed') : phase === 5 ? t('sent: response.done', '已发送：response.done') : t('sent: response.output_text.done', '已发送：response.output_text.done')}</text>
        <text x="150" y="300" text-anchor="middle" class="footnote">{t('public test example · not run', '公开测试例 · 未运行')}</text>
      {/if}
      {:else if cur.scene === 'failure'}
        <text x={phone ? 18 : 30} y={phone ? 40 : 58} class="small">{phone ? t('fatal = cleanup failed · stall = no return', 'fatal = 清理失败 · 卡住 = 不返回') : t('fatal = cleanup failed · stall = adapter.close never returns', 'fatal = 清理失败 · 卡住 = adapter.close 一直不返回')}</text>
        <text x={phone ? 18 : 30} y={phone ? 58 : 80} class="small">{phone ? t('0.05 s test · 30 s shipped = 600×', '0.05 s 测试 · 默认 30 s = 600 倍') : t('test 0.05 s · shipped 30 s · 30 ÷ 0.05 = 600×', '测试 0.05 s · 默认 30 s · 30 ÷ 0.05 = 600 倍')}</text>
      {#if !phone}
        <rect data-runtime-state={phase >= 6 ? 'closed' : 'closing'} data-close-event-id={CLOSE_CLIENT_EVENT_ID} data-reply-state="empty" data-adapter-closed={phase >= 1 ? 'true' : 'false'} data-adapter-wait-s={CLOSE_TEST_WAIT_S} x="30" y="110" width="220" height="282" rx="10" fill="var(--eos-soft)" stroke={phase === 2 || phase === 3 || phase === 4 || phase === 6 ? 'var(--fg)' : 'var(--eos)'} stroke-width={phase === 2 || phase === 3 || phase === 4 || phase === 6 ? 3 : 1} />
        <rect x="48" y="123" width="10" height="10" rx="2" fill="var(--eos)" />
        <text x="64" y="137" class="small strong">{t('SOURCE-DERIVED · STALL', '按源码构造 · 关闭卡住')}</text>
        <text x="48" y="172" class="code">should_stall_close = true</text>
        <text x="48" y="197" class="code">cleanup_timeout_s = {CLOSE_TEST_WAIT_S} s</text>
        <text x="48" y="230" class="code">reply = [] · {t('no response', '没有回答')}</text>
        <text x="48" y="263" class="code">adapter.is_closed = {phase >= 1 ? 'true' : 'false'}</text>
        <text x="48" y="283" class="tag">{t('fake marker ≠ backend released', 'fake 标记 ≠ 后端资源已释放')}</text>
        <text x="48" y="310" class="code">runtime = {phase >= 6 ? 'CLOSED' : 'CLOSING'}</text>
        <text data-local-tasks={phase >= 3 ? 'done' : phase === 2 ? 'cancelling' : 'waiting'} x="48" y="340" class="code">local cleanup = {phase >= 3 ? t('done', '完成') : phase === 2 ? t('cancelling', '取消并等待') : t('waiting', '等待')}</text>
        <text data-output-cleared={phase >= 4 ? 'cleared' : 'pending'} x="48" y="370" class="code">output queue = {phase >= 4 ? t('cleared', '已清空') : t('not cleared', '未清空')}</text>

        <g data-close-receipts={phase >= 8 ? 'complete' : 'forming'}>
          <g opacity={phase >= 1 ? 1 : 0}>
            <rect data-adapter={phase >= 2 ? 'timed-out' : phase >= 1 ? 'stalled' : 'waiting'} x="280" y="100" width="410" height="64" rx="9" fill="var(--eos-soft)" stroke={phase === 1 || phase === 2 ? 'var(--fg)' : 'var(--eos)'} stroke-width={phase === 1 || phase === 2 ? 3 : 1} />
            <text x="298" y="126" class="small strong">1 · adapter.close() {t(phase >= 2 ? 'times out' : 'stalls', phase >= 2 ? '等待超时' : '卡住不返回')}</text>
            <text x="298" y="151" class="code">{phase >= 2 ? 'TimeoutError → finally: local cleanup' : `await Event().wait() · ${CLOSE_TEST_WAIT_S} s limit`}</text>
          </g>
          <g>
            <rect data-session-closed={phase >= 5 ? 'absent' : 'waiting'} x="280" y="178" width="410" height="64" rx="9" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 4" />
            <text x="298" y="204" class="small strong">2 · session.closed</text>
            <text x="298" y="229" class="code">{phase >= 5 ? t('not emitted · replaced by fatal error', '不会发出 · 由 fatal error 取代') : t('waiting · no normal receipt yet', '等待中 · 正常回执尚未到来')}</text>
          </g>
          <g opacity={phase >= 5 ? 1 : 0}>
            <rect data-failure-error={phase >= 7 ? 'sent' : phase >= 5 ? 'queued' : 'hidden'} data-error-code={CLOSE_FAILURE_REASON} data-error-message="" data-error-event-id={CLOSE_CLIENT_EVENT_ID} data-error-fatal="true" x="280" y="256" width="410" height="76" rx="9" fill="var(--eos-soft)" stroke={phase === 5 || phase === 7 ? 'var(--fg)' : 'var(--eos)'} stroke-width={phase === 5 || phase === 7 ? 3 : 1} />
            <text x="298" y="280" class="small strong">3 · error · {CLOSE_FAILURE_REASON}</text>
            <text x="298" y="305" class="code">fatal = true · message="" · {t(phase >= 7 ? 'sent' : 'queued', phase >= 7 ? '已发送' : '已排队')}</text>
            <text x="298" y="327" class="code">error.event_id = {CLOSE_CLIENT_EVENT_ID}</text>
          </g>
          <g opacity={phase >= 8 ? 1 : 0}>
            <rect data-socket-close={phase >= 8 ? 'closed' : 'hidden'} x="280" y="344" width="410" height="64" rx="9" fill="var(--eos-soft)" stroke={phase === 8 ? 'var(--fg)' : 'var(--eos)'} stroke-width={phase === 8 ? 3 : 1} />
            <text x="298" y="370" class="small strong">4 · WebSocket close message</text>
            <text x="298" y="395" class="code">code = {CLOSE_FAILURE_WS} · reason = {CLOSE_FAILURE_REASON}</text>
          </g>
        </g>
        <text data-failure-recap={phase >= 8} x="360" y="442" text-anchor="middle" class="small strong" opacity={phase >= 8 ? 1 : 0}>adapter timeout → local cleanup + queue clear → fatal {CLOSE_FAILURE_REASON} → WebSocket {CLOSE_FAILURE_WS}</text>
        <text x="360" y="472" text-anchor="middle" class="small strong" opacity={phase >= 8 ? 1 : 0}>{t(`Success: session.closed + ${CLOSE_SUCCESS_WS}. Failure: fatal error + ${CLOSE_FAILURE_WS}.`, `成功：session.closed + ${CLOSE_SUCCESS_WS}。失败：fatal error + ${CLOSE_FAILURE_WS}。`)}</text>
        <text x="360" y="514" text-anchor="middle" class="footnote">{t('Source-derived client-close variation · reply = [] · Python test not run', '按源码构造的 client-close 变化例 · reply = [] · 未运行 Python 测试')}</text>
        <text x="360" y="530" text-anchor="middle" class="footnote">{t('TimeoutError has no text → message="" · close_error="release failed" not reached', 'TimeoutError 没有文字 → message="" · close_error="release failed" 不会执行')}</text>
      {:else}
        <rect data-runtime-state={phase >= 6 ? 'closed' : 'closing'} data-close-event-id={CLOSE_CLIENT_EVENT_ID} data-reply-state="empty" data-adapter-closed={phase >= 1 ? 'true' : 'false'} data-adapter-wait-s={CLOSE_TEST_WAIT_S} x="18" y="68" width="264" height="62" rx="8" fill="var(--eos-soft)" stroke={phase === 2 || phase === 3 || phase === 4 || phase === 6 ? 'var(--fg)' : 'var(--eos)'} stroke-width={phase === 2 || phase === 3 || phase === 4 || phase === 6 ? 2 : 1} />
        <text x="30" y="82" class="small strong">should_stall_close = true</text>
        <text x="30" y="96" class="code">reply = [] · {t('no response', '没有回答')}</text>
        <text x="30" y="110" class="code">adapter.is_closed = {phase >= 1 ? 'true' : 'false'}</text>
        <text x="270" y="110" text-anchor="end" class="tag">{t('fake≠released', 'fake≠已释放')}</text>
        <text x="30" y="124" class="code">runtime = {phase >= 6 ? 'CLOSED' : 'CLOSING'}</text>
        <g data-close-receipts={phase >= 8 ? 'complete' : 'forming'}>
          <g opacity={phase >= 1 ? 1 : 0}>
            <rect data-adapter={phase >= 2 ? 'timed-out' : phase >= 1 ? 'stalled' : 'waiting'} x="18" y="136" width="264" height="22" rx="6" fill="var(--eos-soft)" stroke={phase === 1 || phase === 2 ? 'var(--fg)' : 'var(--eos)'} stroke-width={phase === 1 || phase === 2 ? 2 : 1} />
            <text x="30" y="152" class="result">adapter.close · {phase >= 2 ? 'TimeoutError → finally' : t('stalled', '卡住')}</text>
          </g>
          <g>
            <rect data-session-closed={phase >= 5 ? 'absent' : 'waiting'} x="18" y="164" width="264" height="34" rx="6" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 4" />
            <text x="30" y="179" class="result">session.closed · {phase >= 5 ? t('not emitted', '不会发出') : t('waiting', '等待中')}</text>
            <text data-local-tasks={phase >= 3 ? 'done' : phase === 2 ? 'cancelling' : 'waiting'} data-output-cleared={phase >= 4 ? 'cleared' : 'pending'} x="30" y="194" class="tag">{phase >= 4 ? t('local tasks done · queue cleared', '本地 task 完成 · 队列清空') : phase === 3 ? t('local tasks done · queue pending', '本地 task 完成 · 队列未清空') : phase === 2 ? t('finally: cancel + wait · queue pending', 'finally：取消并等待 · 队列未清空') : t('local tasks waiting · queue not cleared', '本地 task 等待 · 队列未清空')}</text>
          </g>
          <g opacity={phase >= 5 ? 1 : 0}>
            <rect data-failure-error={phase >= 7 ? 'sent' : phase >= 5 ? 'queued' : 'hidden'} data-error-code={CLOSE_FAILURE_REASON} data-error-message="" data-error-event-id={CLOSE_CLIENT_EVENT_ID} data-error-fatal="true" x="18" y="204" width="264" height="38" rx="6" fill="var(--eos-soft)" stroke={phase === 5 || phase === 7 ? 'var(--fg)' : 'var(--eos)'} stroke-width={phase === 5 || phase === 7 ? 2 : 1} />
            <text x="30" y="219" class="result">error · fatal · {CLOSE_FAILURE_REASON}</text>
            <text x="30" y="237" class="code">error.event_id={CLOSE_CLIENT_EVENT_ID}</text>
          </g>
          <g opacity={phase >= 8 ? 1 : 0}>
            <rect data-socket-close={phase >= 8 ? 'closed' : 'hidden'} x="18" y="248" width="264" height="22" rx="6" fill="var(--eos-soft)" stroke={phase === 8 ? 'var(--fg)' : 'var(--eos)'} stroke-width={phase === 8 ? 2 : 1} />
            <text x="30" y="264" class="result">WebSocket {CLOSE_FAILURE_WS} · {CLOSE_FAILURE_REASON}</text>
          </g>
        </g>
        <text data-failure-recap={phase >= 8} x="150" y="282" text-anchor="middle" class="small strong" opacity={phase >= 8 ? 1 : 0}>{t('TimeoutError has no text → message=""', 'TimeoutError 没有文字 → message=""')}</text>
        <text x="150" y="300" text-anchor="middle" class="footnote">{t('close_error="release failed" not reached · not run', 'close_error="release failed" 不执行 · 未运行')}</text>
      {/if}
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
