<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    REQUEST_BINDING_PROCESS_NAME,
    REQUEST_BINDING_REQUEST_IDS,
    REQUEST_BINDING_ASSIGNMENTS,
    REQUEST_BINDING_TERMINAL_RESULTS,
    REQUEST_BINDING_SESSION_ID,
    REQUEST_BINDING_SESSION_OPEN_INDEX,
    REQUEST_BINDING_SESSION_OWNERS,
    REQUEST_BINDING_ABORT_TRANSFER,
    REQUEST_BINDING_ABORT_PAGE_COUNT,
    REQUEST_BINDING_ABORT_SET_MAX_BEFORE_TRIM,
    REQUEST_BINDING_ABORT_SET_KEPT_AFTER_TRIM,
    REQUEST_BINDING_ABORT_SET_AFTER_ADD,
    REQUEST_BINDING_ABORT_SET_OTHER_IDS,
    REQUEST_BINDING_ABORT_SET_REMOVED,
    REQUEST_BINDING_ABORT_TRIM_ADDED_ID,
    REQUEST_BINDING_ABORT_TRIM_READ_ORDER,
    PROCESS_REPLICA_EXAMPLE,
    PROCESS_REPLICA_INDICES,
    SESSION_OPEN_EXAMPLE,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Two copies take turns: A and C use copy 0, and B uses copy 1. A\'s work is in copy 0, so its saved binding sends it there again.',
    captionZh: '两个副本轮流接：A、C 去第 0 份，B 去第 1 份。A 的记录在第 0 份；下次照绑定，仍去那里。',
  }, {
    caption: 'One request keeps the same copy across both stages. req0 uses copy 0; req1 uses copy 1.',
    captionZh: '同一请求的两个 stage 用同一副本。req0 用第 0 份，req1 用第 1 份。',
  }, {
    caption: 'Finishing A removes its work record, but its result-wait record stays. Collecting the result clears that record and frees A\'s name.',
    captionZh: 'A 做完后，工作记录删掉，等结果的记录还在。结果取走后，这张记录也删掉，名字 A 才能给新请求用。',
  }, {
    caption: "Both copies clean A's data and remember the cancellation, so use a fresh id.",
    captionZh: '两份都清理 A 的数据并记住取消，所以要换新 id。',
  }, {
    caption: "Abort cannot free A's shared pages while the receiver may still read. A final ACK lets the sender clear the transfer record and release them.",
    captionZh: '取消不能立刻释放 A 的共享页，接收方可能还在读。最终 ACK 到达后，发送方才清除传输记录并释放页。',
  }, {
    caption: 'Abort sets trim from 10,001 to 5,000 in read order, not id age. Here A leaves the stage set but stays in the KV set.',
    captionZh: '两份取消记录各从 10,001 裁到 5,000，按读取顺序，不看新旧。本例中，A 离开 stage 记录，但仍在 KV 记录里。',
  }, {
    caption: 'partial_results holds the first of two terminal results. A second result merges the pair; abort clears the wait instead.',
    captionZh: 'partial_results 存第一份末端结果。第二份到齐就合并；取消则清空等待。',
  }, {
    caption: 'Both runs record each open attempt before its reply. ok returns its session identity; reused closes in reverse and returns the original open error.',
    captionZh: '两个例子都先记打开尝试，再等回复。ok 返回 session 身份；reused 反序清理并返回原打开错误。',
  }, {
    caption: 'A session closes its fixed owners in reverse order. An old opening number cannot operate a later session with the same name.',
    captionZh: 'session 按相反顺序关闭固定 owner。同名的新 session 不收旧开场编号。',
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  const PHASE_COUNTS = [4, 5, 3, 3, 5, 6, 5, 6, 7];
  const NO_LOOP_BADGE_STEPS = new Set([1, 3, 4]);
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
  const PHONE_HEIGHTS = [940, 980, 720, 900, 1020, 960, 950, 310, 304];
  const DESKTOP_HEIGHTS = [530, 580, 450, 500, 630, 580, 520, 580, 510];
  const W = $derived(phone ? 300 : 720), H = $derived((phone ? PHONE_HEIGHTS : DESKTOP_HEIGHTS)[step]);
  const firstResult = REQUEST_BINDING_TERMINAL_RESULTS[0];
  const secondResult = REQUEST_BINDING_TERMINAL_RESULTS[1];
  const sessionId = REQUEST_BINDING_SESSION_ID;
  const oldOpenIndex = REQUEST_BINDING_SESSION_OPEN_INDEX;
  const newOpenIndex = oldOpenIndex + 1;
  const closedOwnerCount = $derived(Math.max(0, Math.min(REQUEST_BINDING_SESSION_OWNERS.length, phase - 1)));
  const panels = $derived(REQUEST_BINDING_REQUEST_IDS.map((id, i) => phone
    ? { id, copy: REQUEST_BINDING_ASSIGNMENTS[i], x: 15, y: 85 + i * 175, w: 270, h: 160 }
    : { id, copy: REQUEST_BINDING_ASSIGNMENTS[i], x: 20 + i * 235, y: 85, w: 215, h: 260 }));
  const laterPanels = $derived(phone
    ? [{ x: 15, y: 640, w: 270, copy: 0 }, { x: 15, y: 765, w: 270, copy: 1 }]
    : [{ x: 20, y: 380, w: 325, copy: 0 }, { x: 375, y: 380, w: 325, copy: 1 }]);
  const arrival = (i: number) => t(`${i + 1}${['st', 'nd', 'rd'][i]} ARRIVAL`, `第 ${i + 1} 个到达`);
  const releaseId = REQUEST_BINDING_REQUEST_IDS[0];
  const releasePanels = $derived([
    { title: t('1 · WORKING', '1 · 正在算'), work: releaseId, waiting: releaseId, status: t(`name ${releaseId}: taken`, `名字 ${releaseId}：被占用`) },
    { title: t('2 · RESULT READY', '2 · 结果已出'), work: '—', waiting: releaseId, status: t(`name ${releaseId}: still taken`, `名字 ${releaseId}：仍被占用`) },
    { title: t('3 · RESULT COLLECTED', '3 · 结果取走'), work: '—', waiting: '—', status: t(`name ${releaseId}: free`, `名字 ${releaseId}：可以给新请求用`) },
  ].map((panel, i) => phone
    ? { ...panel, x: 15, y: 100 + i * 190, w: 270, h: 165 }
    : { ...panel, x: 20 + i * 240, y: 110, w: 200, h: 230 }));
  const abortPanels = $derived([
    { title: t('1 · WORKING', '1 · 正在算'), work: releaseId, copy0: '—', copy1: '—', note: t('A’s work is in copy 0', 'A 的记录在第 0 份'), status: t('A is running', 'A 正在算') },
    { title: t('2 · AFTER BOTH HANDLE', '2 · 两份处理后'), work: '—', copy0: releaseId, copy1: releaseId, note: t('stop message → both copies', '停止消息 → 两个副本'), status: t('both block old/new mixups', '两份都不让旧活算给新 A') },
    { title: t('3 · SAME ID AGAIN', '3 · 同名再用'), work: '—', copy0: releaseId, copy1: releaseId, note: t('A rejected · D passes name check', 'A 被拒 · D 通过名字检查'), status: t('use a fresh id', '要换新 id') },
  ].map((panel, i) => phone
    ? { ...panel, x: 15, y: 100 + i * 250, w: 270, h: 220 }
    : { ...panel, x: 20 + i * 240, y: 100, w: 200, h: 310 }));
  const [decodeStage, postprocessStage] = PROCESS_REPLICA_EXAMPLE.memberStages;
  const processChoices = $derived(phase === 0 ? 0 : phase >= 4 ? PROCESS_REPLICA_EXAMPLE.replicaCount : 1);
  const projectionPanels = $derived(PROCESS_REPLICA_INDICES.map((index) => phone
    ? { index, x: 15, y: 120 + index * 400, w: 270, h: 330 }
    : { index, x: 35 + index * 350, y: 120, w: 300, h: 330 }));
  const sessionCases = $derived([
    { key: 'success', id: SESSION_OPEN_EXAMPLE.successId, title: t('SUCCESS BASELINE', '成功对照'), visible: true, x: phone ? 15 : 20, y: phone ? 150 : 150, w: phone ? 270 : 680, h: phone ? 216 : 140 },
    { key: 'reused', id: SESSION_OPEN_EXAMPLE.reusedId, title: t('PUBLIC PARTIAL OPEN', '公开测试 · 部分打开'), visible: true, x: phone ? 15 : 20, y: phone ? 380 : 310, w: phone ? 270 : 680, h: phone ? 390 : 170 },
  ]);
  const ownerStatus = (example: string, owner: string) => {
    if (example === 'success') {
      if (owner === 'source') {
        if (phase === 0) return { state: 'unrecorded', tone: 'line', text: t('not recorded', '尚未记录') };
        if (phase === 1) return { state: 'awaiting-open', tone: 'line', text: t('recorded · waiting', '已记录 · 等回复') };
        return { state: 'open-confirmed', tone: 'accent', text: t('open confirmed', '打开已确认') };
      }
      if (phase <= 1) return { state: 'unrecorded', tone: 'line', text: t('not recorded', '尚未记录') };
      if (phase === 2) return { state: 'awaiting-open', tone: 'line', text: t('recorded · waiting', '已记录 · 等回复') };
      return { state: 'open-confirmed', tone: 'accent', text: t('open confirmed', '打开已确认') };
    }
    if (owner === 'source') {
      if (phase === 0) return { state: 'unrecorded', tone: 'line', text: t('not recorded', '尚未记录') };
      if (phase === 1) return { state: 'awaiting-open', tone: 'line', text: t('recorded · waiting', '已记录 · 等回复') };
      if (phase >= 5) return { state: 'close-confirmed', tone: 'accent', text: t('close confirmed', '关闭已确认') };
      return { state: 'open-confirmed', tone: 'accent', text: t('open confirmed', '打开已确认') };
    }
    if (phase <= 1) return { state: 'unrecorded', tone: 'line', text: t('not recorded', '尚未记录') };
    if (phase === 2) return { state: 'awaiting-open', tone: 'line', text: t('recorded · waiting', '已记录 · 等回复') };
    if (phase === 3) return { state: 'open-failed', tone: 'gen', text: t('open failed', '打开失败') };
    return { state: 'close-noop-confirmed', tone: 'accent', text: t('no open state · close OK', '无打开状态 · 关闭确认') };
  };
  const sessionOutcome = (example: string) => {
    if (example === 'success') {
      if (phase === 0) return { state: 'started', lines: [t('open_route(ok) started', 'open_route(ok) 开始')] };
      if (phase === 1) return { state: 'record-before-reply', lines: [t('source attempt saved before reply', '先存 source 尝试 · 再等回复')] };
      if (phase === 2) return { state: 'source-confirmed', lines: [t('source confirmed · sink waiting', 'source 已确认 · sink 等回复')] };
      return { state: 'returned', lines: phone
        ? [t('open_route(ok) returned · session ready', 'open_route(ok) 返回 · session 就绪'), t('caller received session identity', '调用方收到 session 身份')]
        : [t('open_route(ok) returned', 'open_route(ok) 返回'), t('caller received session identity', '调用方收到 session 身份'), t('session ready', 'session 就绪')] };
    }
    if (phase === 0) return { state: 'resolved', lines: [t('route resolved once', '路线只解析一次')] };
    if (phase === 1) return { state: 'record-before-reply', lines: [t('attempt saved before reply', '先存尝试 · 再等回复')] };
    if (phase === 2) return { state: 'source-confirmed', lines: [t('source open confirmed', 'source 打开确认')] };
    if (phase === 3) return { state: 'open-failed', lines: [t('open failed · no session ready', '打开失败 · session 不就绪')] };
    if (phase === 4) return { state: 'unconfirmed-source', lines: [t('unconfirmed = [source]', '未确认 = [source]')] };
    return { state: 'released', lines: phone
      ? [t('session deleted · new opening allowed', '删除 session · 允许再次开场'), t('original open error returned', '返回原打开错误')]
      : [t('session deleted', '删除 session'), t('original open error returned', '返回原打开错误'), t('new opening allowed', '允许再次开场')] };
  };
  const openRecord = () => {
    if (phase === 0) return '';
    if (phase === 1) return 'source';
    return SESSION_OPEN_EXAMPLE.owners.join(',');
  };
  const abortTransfer = REQUEST_BINDING_ABORT_TRANSFER;
  const abortTransferSender = $derived({
    pendingState: phase >= 4 ? 'released' : phase >= 3 ? 'finishing' : 'waiting',
    pendingText: phase >= 4 ? '—' : phase >= 3 ? t('ACK arrived · finishing', 'ACK 已到 · 收尾中') : t('waiting for ACK', '等待 ACK'),
    cleanupRequested: phase >= 1,
    leaseState: phase >= 4 ? 'released' : 'held',
    leaseText: phase >= 4 ? t('released', '已释放') : t('held · pages reserved', '保留中 · 页仍预留'),
    terminal: phase >= 3,
  });
  const abortTransferReceiver = $derived({
    inboundState: phase >= 2 ? 'cleared' : phase >= 1 ? 'abort-recorded' : 'copying',
    inboundText: phase >= 2 ? '—' : phase >= 1 ? t('copying · abort recorded', '复制中 · 已记取消') : t('copying', '正在复制'),
    abortRecorded: phase >= 1,
    ackState: phase >= 2 ? 'failed-sent' : 'not-sent',
    ackText: phase >= 2 ? t('failed · sent to sender', '失败 · 已发给发送方') : t('not sent', '尚未发送'),
  });
  const abortTransferCards = $derived(phone
    ? [
        { key: 'sender', x: 15, y: 130, w: 270, h: 360 },
        { key: 'receiver', x: 15, y: 550, w: 270, h: 360 },
      ]
    : [
        { key: 'sender', x: 20, y: 130, w: 300, h: 370 },
        { key: 'receiver', x: 400, y: 130, w: 300, h: 370 },
      ]);
  const formatCount = (value: number) => value.toLocaleString('en-US');
  const trimCountFor = (key: string) => formatCount(key === 'stage'
    ? phase === 0
      ? REQUEST_BINDING_ABORT_SET_MAX_BEFORE_TRIM
      : phase === 1
        ? REQUEST_BINDING_ABORT_SET_AFTER_ADD
        : REQUEST_BINDING_ABORT_SET_KEPT_AFTER_TRIM
    : phase <= 2
      ? REQUEST_BINDING_ABORT_SET_MAX_BEFORE_TRIM
      : phase === 3
        ? REQUEST_BINDING_ABORT_SET_AFTER_ADD
        : REQUEST_BINDING_ABORT_SET_KEPT_AFTER_TRIM);
  const trimPanels = $derived([
    { key: 'stage', title: t('STAGE · NAME CHECK', 'STAGE · 名字检查'), code: t('cancelled-id record from Step 4', '第 4 步的取消 id 记录') },
    { key: 'kv', title: t('KV · TRANSFER CHECK', 'KV · 传输检查'), code: t('cancelled-id record from Step 5', '第 5 步的取消 id 记录') },
  ].map((panel, index) => phone
    ? { ...panel, x: 15, y: 95 + index * 340, w: 270, h: 320 }
    : { ...panel, x: 20 + index * 350, y: 80, w: 330, h: 320 }));
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={step === 0 ? t('Requests A, B and C arrive in order. The two talker_ar copies take turns: A and C bind to copy 0, B binds to copy 1. A has work in copy 0. Following its saved binding finds that work; switching to copy 1 would not.', '请求 A、B、C 依次到达。两个 talker_ar 副本轮流接收：A、C 绑定第 0 份，B 绑定第 1 份。A 的计算记录在第 0 份。照绑定去第 0 份能找到记录，改去第 1 份则没有。') : step === 1 ? t('req0 selects copy 0 once for the tail process. Its binding maps decode and postprocess to copy 0, so its route is decode@r0 then postprocess@r0 without another selection. req1 follows decode@r1 and then postprocess@r1.', 'req0 为 tail 进程选择一次第 0 份。绑定把 decode 和 postprocess 都写到第 0 份，所以路线是 decode@r0 再到 postprocess@r0，中途不再选择。req1 先走 decode@r1，再走 postprocess@r1。') : step === 2 ? t('Request A has a work record and a result-wait record. Finishing removes only the work record, so the name A stays taken. Collecting the result clears the remaining record and frees the name.', '请求 A 有工作记录和等结果的记录。做完只删工作记录，名字 A 仍被占用。结果取走后，剩下的记录也清空，这个名字才能给新请求用。') : step === 3 ? t('After both copies handle A’s abort, its work record clears and both keep an abort marker. Both run comm.cleanup(A) to clean A’s data. This prevents late old work from being confused with a new A. A is rejected; D passes the name check.', '两个副本处理 A 的取消后，工作记录清空，两份都留着取消标记并执行 comm.cleanup(A) 清理 A 的数据。旧活晚到也不会算给新 A。A 被拒绝，D 通过名字检查。') : step === 4 ? t('A sender has published two KV pages for request A and the receiver is copying them. Abort requests cleanup on both sides, but the sender keeps its unfinished transfer record and page lease. The receiver finishes with a failed ACK. The sender handles that terminal reply, clears the transfer record and releases the lease. The transfer is cancelled without stopping the stage. The abort marker remains.', '发送方已经发布请求 A 的两页 KV，接收方正在复制。两边收到取消后开始清理，但发送方仍保留未完成的传输记录和页租约。接收方以失败 ACK 收尾。发送方处理最终回复后清除传输记录并释放租约。传输取消不会让 stage 停止，取消标记仍保留。') : step === 5 ? t('The stage abort set and the KV abort set each hold 10,000 cancelled ids. Adding B makes 10,001, so each set removes 5,001 entries in its own read order, not id age. In this constructed outcome, A leaves the stage set, so only that name-marker check passes. A stays in the KV set, so a KV transfer is still cancelled.', 'stage 和 KV 的两份取消记录各有 10,000 个 id。加入 B 后变成 10,001，两份各自按读取顺序删除 5,001 个，不看 id 新旧。本例中，A 离开 stage 集合，只通过这项名字标记检查；A 仍在 KV 集合里，KV 传输仍会取消。') : step === 6 ? t('Two branches start with one audio result waiting in partial_results. In the normal branch, a text result completes the merged answer and clears the partial record. In the abort branch, abort clears the partial record and a late text result is ignored.', '两条分支都先把 audio 结果存在 partial_results。正常分支里，text 结果到齐后合并并清空部分记录。取消分支里，取消清空部分记录，晚到的 text 结果被忽略。') : step === 7 ? t('The ok and reused runs record each open attempt before its reply. ok returns its session identity after two confirmations; reused returns the original open error after reverse cleanup. The reused session records source, confirms it, then records sink and fails its open. Reverse cleanup confirms closing sink with no saved open state and then source, so the session is deleted and may reopen with the original open error returned.', 'ok 和 reused 都先记录打开尝试，再等回复。ok 在两次确认后返回 session 身份；reused 反序清理后返回原打开错误。reused 先记录 source 并确认，再记录 sink 并打开失败。反序清理先确认没有打开状态的 sink 关闭，再确认 source 关闭，因此删除 session，返回原打开错误并允许重开。') : t('Session S opening 7 has three fixed owners. Closing drops queued output and pending input, then closes owners 3, 2 and 1. All confirmations remove the session and free capacity. Opening 8 replaces it; old ticket 7 is stale and rejected.', 'session S 第 7 次开场有 3 个固定 owner。关闭时先丢弃排队输出和待处理输入，再依次关闭 owner 3、2、1。全部确认后删除 session 并释放容量。第 8 次开场接替它，旧票号 7 已过期并被拒绝。')}>
      {#if step === 0}
      <defs>
        <marker id="binding-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 Z" fill="var(--muted)" />
        </marker>
      </defs>
      <text x={phone ? 5 : 20} y="20" class="pt">·</text>
      <text x={phone ? 15 : 30} y="20" class="tag strong">binding = {t('the copy choice saved for one request', '一个请求记住的副本选择')}</text>
      <text x={phone ? 5 : 20} y="42" class="pt">·</text>
      <text x={phone ? 15 : 30} y="42" class="tag">{t('An arrow shows which copy receives the request.', '箭头表示请求去了哪一份。')}</text>
      <text x={phone ? 5 : 20} y="64" class="pt">·</text>
      <text x={phone ? 15 : 30} y="64" class="tag">{t('The counter starts at 0; the two copies take turns.', '计数从 0 开始，两个副本轮流接。')}</text>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 76 : 16} />

      {#each panels as panel, i}
      <g opacity={phase >= i ? 1 : 0} style="transition: opacity 300ms">
        <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={panel.x + 15} y={panel.y + 22} class="rowlabel">{arrival(i)}</text>
        {#if phone}
          <rect x={panel.x + 15} y={panel.y + 37} width="78" height="42" rx="8" fill="white" stroke="var(--line)" />
          <text x={panel.x + 54} y={panel.y + 62} text-anchor="middle" class="legend strong">{t('request', '请求')} {panel.id}</text>
          <line x1={panel.x + 96} y1={panel.y + 58} x2={panel.x + 151} y2={panel.y + 58} stroke="var(--muted)" stroke-width="1.4" marker-end="url(#binding-arrow)" />
          <text x={panel.x + 124} y={panel.y + 45} text-anchor="middle" class="tag">{t('goes to', '分到')}</text>
          <rect x={panel.x + 158} y={panel.y + 32} width="97" height="54" rx="8" fill="white" stroke="var(--line)" />
          <text x={panel.x + 206} y={panel.y + 53} text-anchor="middle" class="mono strong">{REQUEST_BINDING_PROCESS_NAME}</text>
          <text x={panel.x + 206} y={panel.y + 73} text-anchor="middle" class="tag strong">{t('copy', '第')} {panel.copy} {t('', '份')}</text>
          <rect x={panel.x + 15} y={panel.y + 103} width="240" height="40" rx="8" fill="white" stroke="var(--line)" />
          <text x={panel.x + 135} y={panel.y + 128} text-anchor="middle" class="legend strong">{panel.id} → {REQUEST_BINDING_PROCESS_NAME}: {panel.copy} · {t('saved', '已记住')}</text>
        {:else}
          <rect x={panel.x + 57} y={panel.y + 40} width="100" height="40" rx="8" fill="white" stroke="var(--line)" />
          <text x={panel.x + 107} y={panel.y + 65} text-anchor="middle" class="legend strong">{t('request', '请求')} {panel.id}</text>
          <line x1={panel.x + 107} y1={panel.y + 84} x2={panel.x + 107} y2={panel.y + 119} stroke="var(--muted)" stroke-width="1.4" marker-end="url(#binding-arrow)" />
          <text x={panel.x + 120} y={panel.y + 105} class="tag">{t('goes to', '分到')}</text>
          <rect x={panel.x + 35} y={panel.y + 128} width="145" height="55" rx="8" fill="white" stroke="var(--line)" />
          <text x={panel.x + 107} y={panel.y + 150} text-anchor="middle" class="mono strong">{REQUEST_BINDING_PROCESS_NAME}</text>
          <text x={panel.x + 107} y={panel.y + 172} text-anchor="middle" class="tag strong">{t('copy', '第')} {panel.copy} {t('', '份')}</text>
          <rect x={panel.x + 20} y={panel.y + 202} width="175" height="42" rx="8" fill="white" stroke="var(--line)" />
          <text x={panel.x + 107} y={panel.y + 220} text-anchor="middle" class="tag">{t('binding saved', '记住绑定')}</text>
          <text x={panel.x + 107} y={panel.y + 237} text-anchor="middle" class="mono strong">{panel.id} → {REQUEST_BINDING_PROCESS_NAME}: {panel.copy}</text>
        {/if}
      </g>
      {/each}

      <g opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">
      <text x={phone ? 15 : 30} y={phone ? 620 : 360} class="rowlabel">{t('REQUEST A SENDS AGAIN · ITS WORK IS IN COPY 0', '请求 A 再发消息 · 算到一半的记录在第 0 份')}</text>
      {#each laterPanels as panel}
        {@const saved = panel.copy === REQUEST_BINDING_ASSIGNMENTS[0]}
        <rect x={panel.x} y={panel.y} width={panel.w} height={phone ? 110 : 100} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={panel.x + 15} y={panel.y + 22} class="rowlabel">{saved ? t('USE SAVED BINDING', '照记住的绑定') : t('IF IT SWITCHED', '假如改去另一份')}</text>
        <rect x={panel.x + 15} y={panel.y + 38} width={phone ? 55 : 70} height="52" rx="8" fill="white" stroke="var(--line)" />
        <text x={panel.x + (phone ? 42 : 50)} y={panel.y + 69} text-anchor="middle" class="legend strong">A</text>
        <line x1={panel.x + (phone ? 73 : 90)} y1={panel.y + 64} x2={panel.x + (phone ? 101 : 121)} y2={panel.y + 64} stroke="var(--muted)" stroke-width="1.4" marker-end="url(#binding-arrow)" />
        <rect x={panel.x + (phone ? 110 : 130)} y={panel.y + 38} width={phone ? 145 : 180} height="52" rx="8" fill="white" stroke="var(--line)" />
        <text x={panel.x + (phone ? 182 : 220)} y={panel.y + 58} text-anchor="middle" class="legend strong">{t('copy', '第')} {panel.copy} {t('', '份')}</text>
        <text x={panel.x + (phone ? 182 : 220)} y={panel.y + 79} text-anchor="middle" class="tag strong">{saved ? t('A\'s record is here', '有 A 的记录') : t('no record for A', '没有 A 的记录')}</text>
      {/each}
      </g>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('This step covers binding, not completion or abort.', '本步只讲绑定，不讲完成或取消。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Next: how does one choice cover two stages?', '下一步：一次选择怎样管住两个 stage？')}</text>
      {:else if step === 1}
      <defs>
        <marker id="projection-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 Z" fill="var(--muted)" />
        </marker>
        <marker id="projection-arrow-active" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 Z" fill="var(--accent)" />
        </marker>
      </defs>
      <text x={phone ? 5 : 20} y="20" class="pt">·</text>
      <text x={phone ? 15 : 30} y="20" class="tag strong">{PROCESS_REPLICA_EXAMPLE.process} = {t('one process with two stages', '一个进程，里面有两个 stage')}</text>
      <text x={phone ? 5 : 20} y="44" class="pt">·</text>
      <text x={phone ? 15 : 30} y="44" class="tag">{decodeStage} → {postprocessStage} · {t('one request keeps one copy', '同一请求不换副本')}</text>
      <text data-projection="choices" data-choice-count={processChoices} x={phone ? 15 : 30} y="70" class="mono strong">{phone ? 'choices' : 'process choices'} = {processChoices} · {t(phone ? 'admissions, not stage visits' : 'admission selections, not stage visits', '选副本，不是 stage 运行次数')}</text>
      <rect x={phone ? 15 : 30} y="84" width="10" height="10" rx="2" fill="var(--accent)" />
      <text x={phone ? 31 : 46} y="93" class="tag">{t('blue = saved binding and its route', '蓝 = 记住的绑定和路线')}</text>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y="16" />

      {#each projectionPanels as panel}
        {@const requestId = `req${panel.index}`}
        {@const chosen = panel.index === 0 ? phase >= 1 : phase >= 4}
        {@const decodeActive = panel.index === 0 ? phase >= 2 : phase >= 4}
        {@const postActive = panel.index === 0 ? phase >= 3 : phase >= 4}
        <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={panel.x + 15} y={panel.y + 25} class="rowlabel">{PROCESS_REPLICA_EXAMPLE.process}@r{panel.index}</text>

        <g opacity={panel.index === 0 || phase >= 4 ? 1 : 0} style="transition: opacity 300ms">
          <rect x={panel.x + 15} y={panel.y + 43} width={panel.w - 30} height="34" rx="7" fill="white" stroke={chosen ? 'var(--accent)' : 'var(--line)'} />
          <text x={panel.x + 27} y={panel.y + 65} class="legend strong">{requestId}</text>
          <text x={panel.x + panel.w - 27} y={panel.y + 65} text-anchor="end" class="tag">{chosen ? t(`chose copy ${panel.index}`, `选了第 ${panel.index} 份`) : t('arrived', '到达')}</text>
          <line x1={panel.x + panel.w / 2} y1={panel.y + 79} x2={panel.x + panel.w / 2} y2={panel.y + 91} stroke={decodeActive ? 'var(--accent)' : 'var(--muted)'} stroke-width="1.4" marker-end={decodeActive ? 'url(#projection-arrow-active)' : 'url(#projection-arrow)'} />
        </g>

        <rect data-projection={`decode-${panel.index}`} x={panel.x + 15} y={panel.y + 95} width={panel.w - 30} height="65" rx="8" fill="white" stroke={decodeActive ? 'var(--accent)' : 'var(--line)'} />
        <text x={panel.x + 27} y={panel.y + 121} class="mono strong">{decodeStage}@r{panel.index}</text>
        <text x={panel.x + 27} y={panel.y + 146} class="legend">{decodeActive ? `${requestId} · ${t('on this route', '在这条路线上')}` : t('not used yet', '还没用到')}</text>

        <line x1={panel.x + panel.w / 2} y1={panel.y + 163} x2={panel.x + panel.w / 2} y2={panel.y + 188} stroke={postActive ? 'var(--accent)' : 'var(--muted)'} stroke-width="1.4" marker-end={postActive ? 'url(#projection-arrow-active)' : 'url(#projection-arrow)'} />
        <text x={panel.x + panel.w / 2 + 12} y={panel.y + 180} class="tag">{postActive ? t('same binding', '同一绑定') : t('hand-off', '交接')}</text>

        <rect data-projection={`post-${panel.index}`} x={panel.x + 15} y={panel.y + 195} width={panel.w - 30} height="65" rx="8" fill="white" stroke={postActive ? 'var(--accent)' : 'var(--line)'} />
        <text x={panel.x + 27} y={panel.y + 221} class="mono strong">{postprocessStage}@r{panel.index}</text>
        <text x={panel.x + 27} y={panel.y + 246} class="legend">{postActive ? `${requestId} · ${t('on this route', '在这条路线上')}` : t('not used yet', '还没用到')}</text>

        <g data-projection={`binding-${panel.index}`} opacity={chosen ? 1 : 0} style="transition: opacity 300ms">
          <rect x={panel.x + 15} y={panel.y + 275} width={panel.w - 30} height="42" rx="7" fill="white" stroke="var(--accent)" />
          <text x={panel.x + 27} y={panel.y + 292} class="tag">{requestId} · {t('saved binding', '记住的绑定')}</text>
          <text x={panel.x + 27} y={panel.y + 309} class="mono strong">{decodeStage}: {panel.index} · {postprocessStage}: {panel.index}</text>
        </g>
      {/each}

      {#if phase >= 3}
        <text data-projection="summary" x={W / 2} y={phone ? 890 : 490} text-anchor="middle" class="legend strong">{phase >= 4 ? t('req0 used copy 0 twice; req1 used copy 1 twice.', 'req0 → 0、0；req1 → 1、1') : t('The hand-off did not choose again: choices stayed at 1.', '交接没有重新选择：次数仍是 1。')}</text>
      {/if}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Test bindings + policy counter; no execution.' : 'Bindings from the CPU test; counter from the policy; no execution or timing.', '绑定来自 CPU 测试，计数来自策略；不运行或计时。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Next: when can another request use the name A?', '下一步：名字 A 什么时候能给新请求用？')}</text>
      {:else if step === 2}
      <defs>
        <marker id="release-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 Z" fill="var(--muted)" />
        </marker>
      </defs>
      <text x={phone ? 15 : 30} y="20" class="tag strong">request id = {t(`the request's name; ${releaseId} in this example`, `请求的名字；本例叫 ${releaseId}`)}</text>
      <text x={phone ? 15 : 30} y="48" class="tag">{t('Each row is a record under A’s name. — means cleared.', '每一行都是以 A 的名字登记的一条记录；— 表示已清空。')}</text>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 70 : 16} />

      {#each releasePanels as panel, i}
      <g opacity={phase >= i ? 1 : 0} style="transition: opacity 300ms">
        <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={panel.x + 14} y={panel.y + 25} class="rowlabel">{panel.title}</text>
        <rect x={panel.x + 12} y={panel.y + (phone ? 40 : 62)} width={panel.w - 24} height={phone ? 38 : 48} rx="7" fill="white" stroke={panel.work === '—' ? 'var(--line)' : 'var(--accent)'} stroke-dasharray={panel.work === '—' ? '4 3' : '0'} />
        <text x={panel.x + 22} y={panel.y + (phone ? 64 : 91)} class="tag">{t('work record', '工作记录')}</text>
        <text x={panel.x + panel.w - 22} y={panel.y + (phone ? 64 : 91)} text-anchor="end" class="legend strong">{panel.work}</text>
        <rect x={panel.x + 12} y={panel.y + (phone ? 84 : 122)} width={panel.w - 24} height={phone ? 38 : 48} rx="7" fill="white" stroke={panel.waiting === '—' ? 'var(--line)' : 'var(--accent)'} stroke-dasharray={panel.waiting === '—' ? '4 3' : '0'} />
        <text x={panel.x + 22} y={panel.y + (phone ? 108 : 151)} class="tag">{t('result-wait record', '等结果记录')}</text>
        <text x={panel.x + panel.w - 22} y={panel.y + (phone ? 108 : 151)} text-anchor="end" class="legend strong">{panel.waiting}</text>
        <text x={panel.x + panel.w / 2} y={panel.y + (phone ? 146 : 204)} text-anchor="middle" class="legend strong">{panel.status}</text>
        {#if i < releasePanels.length - 1}
          <line x1={phone ? panel.x + panel.w / 2 : panel.x + panel.w + 7} y1={phone ? panel.y + panel.h + 5 : panel.y + 115} x2={phone ? panel.x + panel.w / 2 : panel.x + panel.w + 33} y2={phone ? panel.y + panel.h + 20 : panel.y + 115} stroke="var(--muted)" stroke-width="1.4" marker-end="url(#release-arrow)" opacity={phase >= i + 1 ? 1 : 0} style="transition: opacity 300ms" />
        {/if}
      </g>
      {/each}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Normal completion only; memory cleanup is not drawn.', '只讲正常做完；不画显存清理。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Next: what changes if A is cancelled?', '下一步：如果 A 没做完就被取消，会怎样？')}</text>
      {:else if step === 3}
      <defs>
        <marker id="abort-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 Z" fill="var(--muted)" />
        </marker>
      </defs>
      <text x={phone ? 5 : 20} y="20" class="pt">·</text>
      <text x={phone ? 15 : 30} y="20" class="tag strong">abort marker = {t('a stage’s record that this id was cancelled', 'stage 记下这个名字已取消')}</text>
      <text x={phone ? 5 : 20} y="48" class="pt">·</text>
      <text x={phone ? 15 : 30} y="48" class="tag">{t('Blue border = record remains.', '蓝框 = 记录还在。')}</text>
      <text x={phone ? 15 : 30} y="70" class="tag">{t('— = no record now: not created yet, or cleared.', '— = 现在没记录：还没建立，或已经清掉。')}</text>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 78 : 16} />

      {#each abortPanels as panel, i}
      <g opacity={phase >= i ? 1 : 0} style="transition: opacity 300ms">
        <rect data-abort-panel={i} x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={panel.x + 14} y={panel.y + 25} class="rowlabel">{panel.title}</text>
        <rect x={panel.x + 12} y={panel.y + (phone ? 38 : 55)} width={panel.w - 24} height={phone ? 34 : 42} rx="7" fill="white" stroke={panel.work === '—' ? 'var(--line)' : 'var(--accent)'} stroke-dasharray={panel.work === '—' ? '4 3' : '0'} />
        <text x={panel.x + 22} y={panel.y + (phone ? 60 : 82)} class="tag">{t('work record', '工作记录')}</text>
        <text x={panel.x + panel.w - 22} y={panel.y + (phone ? 60 : 82)} text-anchor="end" class="legend strong">{panel.work}</text>
        <rect x={panel.x + 12} y={panel.y + (phone ? 80 : 111)} width={panel.w - 24} height={phone ? 34 : 42} rx="7" fill="white" stroke={panel.copy0 === '—' ? 'var(--line)' : 'var(--accent)'} stroke-dasharray={panel.copy0 === '—' ? '4 3' : '0'} />
        <text x={panel.x + 22} y={panel.y + (phone ? 102 : 138)} class="tag">{t('copy 0 · abort marker', '第 0 份 · 取消标记')}</text>
        <text x={panel.x + panel.w - 22} y={panel.y + (phone ? 102 : 138)} text-anchor="end" class="legend strong">{panel.copy0}</text>
        <rect x={panel.x + 12} y={panel.y + (phone ? 122 : 167)} width={panel.w - 24} height={phone ? 34 : 42} rx="7" fill="white" stroke={panel.copy1 === '—' ? 'var(--line)' : 'var(--accent)'} stroke-dasharray={panel.copy1 === '—' ? '4 3' : '0'} />
        <text x={panel.x + 22} y={panel.y + (phone ? 144 : 194)} class="tag">{t('copy 1 · abort marker', '第 1 份 · 取消标记')}</text>
        <text x={panel.x + panel.w - 22} y={panel.y + (phone ? 144 : 194)} text-anchor="end" class="legend strong">{panel.copy1}</text>
        {#if i === 1}
          <text data-abort="comm-cleanup" x={panel.x + 22} y={panel.y + (phone ? 164 : 224)} class="tag">comm.cleanup(A) = {t("clean A's data", '清理 A 的数据')}</text>
        {/if}
        <text x={panel.x + panel.w / 2} y={panel.y + (phone ? (i === 1 ? 188 : 174) : (i === 1 ? 264 : 242))} text-anchor="middle" class="tag">{panel.note}</text>
        <text x={panel.x + panel.w / 2} y={panel.y + (phone ? (i === 1 ? 206 : 202) : (i === 1 ? 292 : 282))} text-anchor="middle" class="legend strong">{panel.status}</text>
        {#if i < abortPanels.length - 1}
          <line x1={phone ? panel.x + panel.w / 2 : panel.x + panel.w + 7} y1={phone ? panel.y + panel.h + 5 : panel.y + 155} x2={phone ? panel.x + panel.w / 2 : panel.x + panel.w + 33} y2={phone ? panel.y + panel.h + 25 : panel.y + 155} stroke="var(--muted)" stroke-width="1.4" marker-end="url(#abort-arrow)" opacity={phase >= i + 1 ? 1 : 0} style="transition: opacity 300ms" />
        {/if}
      </g>
      {/each}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Cleanup calls shown; GPU page operations not drawn' : 'Cleanup calls are named; physical GPU page operations are not drawn.', '标出清理调用，不画物理 GPU 页操作。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Next: when can shared pages be freed?', '下一步：共享页何时能释放？') : t('Next: if A already shared KV pages, when can abort free them?', '下一步：A 已共享 KV 页，取消何时能释放它们？')}</text>
      {:else if step === 4}
      <defs>
        <marker id="abort-transfer-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 Z" fill="var(--accent)" />
        </marker>
        <marker id="abort-transfer-failed-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 Z" fill="var(--gen)" />
        </marker>
        <marker id="abort-transfer-neutral-arrow" markerWidth="7" markerHeight="7" refX="6" refY="3.5" orient="auto">
          <path d="M0,0 L7,3.5 L0,7 Z" fill="var(--line)" />
        </marker>
      </defs>
      {#if phone}
        <text x="15" y="20" class="tag strong">KV pages = {t("A's saved attention data", 'A 保存的 attention 数据')}</text>
        <text x="15" y="42" class="tag">DataReady = {t('pages ready to read', '页已开放，可以读取')}</text>
        <text x="15" y="64" class="tag">ACK = {t("receiver's final read result", '接收方最后的读取结果')}</text>
        <text x="15" y="86" class="tag">lease = {t("sender's page reservation", '发送方对共享页的预留')}</text>
      {:else}
        <text x="30" y="20" class="tag strong">KV pages = {t("A's saved attention data", 'A 保存的 attention 数据')} · {REQUEST_BINDING_ABORT_PAGE_COUNT} {t('pages here', '页')}</text>
        <text x="30" y="44" class="tag">DataReady = {t('pages ready to read', '页已开放，可以读取')} · ACK = {t("receiver's final read result", '接收方最后的读取结果')}</text>
        <text x="30" y="68" class="tag">lease = {t("sender's reservation that keeps shared pages alive", '发送方保留共享页的预留')}</text>
      {/if}
      <g data-abort-legend="held" opacity={phase < 4 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 15 : 30} y={phone ? 100 : 96} width="10" height="10" rx="2" fill="var(--accent)" />
        <text x={phone ? 31 : 46} y={phone ? 109 : 105} class="tag">{t('held', '保留')}</text>
      </g>
      <g data-abort-legend="abort" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 80 : 140} y={phone ? 100 : 96} width="10" height="10" rx="2" fill="var(--gen)" />
        <text x={phone ? 96 : 156} y={phone ? 109 : 105} class="tag">{t('abort', '取消')}</text>
      </g>
      <g data-abort-legend="released" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 150 : 270} y={phone ? 100 : 96} width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="2 2" />
        <text x={phone ? 166 : 286} y={phone ? 109 : 105} class="tag">{t('released', '已释放')}</text>
      </g>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y="16" />

      {#each abortTransferCards as card}
        {@const sender = card.key === 'sender'}
        <rect x={card.x} y={card.y} width={card.w} height={card.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={card.x + 15} y={card.y + 28} class="rowlabel">{sender ? t('SENDER', '发送方') : t('RECEIVER', '接收方')} · {sender ? abortTransfer.fromStage : abortTransfer.toStage}</text>
        <text x={card.x + 15} y={card.y + 52} class="tag">{abortTransfer.requestId} · {sender ? `${REQUEST_BINDING_ABORT_PAGE_COUNT} KV pages [${abortTransfer.pageIndices.join(', ')}]` : t('GPU-to-GPU copy destination', 'GPU 之间的复制目标')}</text>

        {#if sender}
          <g data-abort-transfer="pending" data-state={abortTransferSender.pendingState} data-terminal={abortTransferSender.terminal}>
            <rect x={card.x + 15} y={card.y + 74} width="10" height="10" rx="2" fill={phase >= 4 ? 'var(--bg)' : 'var(--accent)'} stroke={phase >= 4 ? 'var(--line)' : 'none'} stroke-dasharray={phase >= 4 ? '2 2' : '0'} />
            <text x={card.x + 32} y={card.y + 83} class="tag">pending = {t('unfinished transfer record', '未完成的传输记录')}</text>
            <text x={card.x + 32} y={card.y + 107} class="legend strong">{abortTransfer.transferId} · {abortTransferSender.pendingText}</text>
          </g>
          <g data-abort-transfer="cleanup-requested" data-state={abortTransferSender.cleanupRequested ? 'true' : 'false'}>
            <rect x={card.x + 15} y={card.y + 134} width="10" height="10" rx="2" fill={phase >= 1 ? 'var(--gen)' : 'var(--line)'} />
            <text x={card.x + 32} y={card.y + 143} class="tag">{t('cleanup requested by abort', '取消请求清理')}</text>
            <text x={card.x + 32} y={card.y + 167} class="legend strong">{abortTransferSender.cleanupRequested ? t('yes', '是') : t('no', '否')}</text>
          </g>
          <g data-abort-transfer="lease" data-state={abortTransferSender.leaseState}>
            <rect x={card.x + 15} y={card.y + 194} width="10" height="10" rx="2" fill={phase >= 4 ? 'var(--bg)' : 'var(--accent)'} stroke={phase >= 4 ? 'var(--line)' : 'none'} stroke-dasharray={phase >= 4 ? '2 2' : '0'} />
            <text x={card.x + 32} y={card.y + 203} class="tag">{t('page lease', '页租约')}</text>
            <text x={card.x + 32} y={card.y + 227} class="legend strong">{abortTransferSender.leaseText}</text>
          </g>
          <g data-abort-transfer="sender-abort-record" data-state={phase >= 1 ? 'recorded' : 'empty'}>
            <rect x={card.x + 15} y={card.y + 254} width="10" height="10" rx="2" fill={phase >= 1 ? 'var(--gen)' : 'var(--line)'} />
            <text x={card.x + 32} y={card.y + 263} class="tag">{t('communication abort record', '通信取消记录')}</text>
            <text x={card.x + 32} y={card.y + 287} class="legend strong">{phase >= 1 ? `${abortTransfer.requestId} · ${t('stays rejected', '仍被拒绝')}` : '—'}</text>
          </g>
          <text x={card.x + 15} y={card.y + 330} class="tag">{t('transfer outcome', '传输结果')}</text>
          <text x={card.x + 15} y={card.y + 354} class="legend strong">{phase >= 4 ? t('cancelled · stage keeps running', '已取消 · stage 继续运行') : t('waiting for cleanup', '等待清理')}</text>
        {:else}
          <g data-abort-transfer="inbound" data-state={abortTransferReceiver.inboundState}>
            <rect x={card.x + 15} y={card.y + 74} width="10" height="10" rx="2" fill={phase >= 2 ? 'var(--bg)' : 'var(--accent)'} stroke={phase >= 2 ? 'var(--line)' : 'none'} stroke-dasharray={phase >= 2 ? '2 2' : '0'} />
            <text x={card.x + 32} y={card.y + 83} class="tag">{t('receiver copy record', '接收方复制记录')}</text>
            <text x={card.x + 32} y={card.y + 107} class="legend strong">{abortTransfer.transferId} · {abortTransferReceiver.inboundText}</text>
          </g>
          <g data-abort-transfer="abort-error" data-state={abortTransferReceiver.abortRecorded ? 'recorded' : 'empty'}>
            <rect x={card.x + 15} y={card.y + 134} width="10" height="10" rx="2" fill={phase >= 1 ? 'var(--gen)' : 'var(--line)'} />
            <text x={card.x + 32} y={card.y + 143} class="tag">{t('receiver abort error', '接收方取消错误')}</text>
            <text x={card.x + 32} y={card.y + 167} class="legend strong">{abortTransferReceiver.abortRecorded ? t('recorded', '已记录') : '—'}</text>
          </g>
          <g data-abort-transfer="ack" data-state={abortTransferReceiver.ackState}>
            <rect x={card.x + 15} y={card.y + 194} width="10" height="10" rx="2" fill={phase >= 2 ? 'var(--gen)' : 'var(--line)'} />
            <text x={card.x + 32} y={card.y + 203} class="tag">{t('final ACK', '最终 ACK')}</text>
            <text x={card.x + 32} y={card.y + 227} class="legend strong">{abortTransferReceiver.ackText}</text>
          </g>
          <g data-abort-transfer="receiver-abort-record" data-state={phase >= 1 ? 'recorded' : 'empty'}>
            <rect x={card.x + 15} y={card.y + 254} width="10" height="10" rx="2" fill={phase >= 1 ? 'var(--gen)' : 'var(--line)'} />
            <text x={card.x + 32} y={card.y + 263} class="tag">{t('communication abort record', '通信取消记录')}</text>
            <text x={card.x + 32} y={card.y + 287} class="legend strong">{phase >= 1 ? `${abortTransfer.requestId} · ${t('stays rejected', '仍被拒绝')}` : '—'}</text>
          </g>
          <text x={card.x + 15} y={card.y + 340} class="legend strong">{phase >= 2 ? t('destination cancelled · copy not accepted', '目标页取消 · 复制结果未接收') : t('destination reserved · copy running', '目标页已预留 · 正在复制')}</text>
        {/if}
      {/each}

      {#if phone}
        <line x1="110" y1="496" x2="110" y2="544" stroke={phase >= 4 ? 'var(--line)' : 'var(--accent)'} stroke-width="1.4" marker-end={phase >= 4 ? 'url(#abort-transfer-neutral-arrow)' : 'url(#abort-transfer-arrow)'} />
        <text x="122" y="518" class="tag">DataReady</text>
        <g opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">
          <line x1="190" y1="544" x2="190" y2="496" stroke="var(--gen)" stroke-width="1.4" marker-end="url(#abort-transfer-failed-arrow)" />
          <text x="202" y="540" class="tag">{t('failed ACK', '失败 ACK')}</text>
        </g>
      {:else}
        <line x1="325" y1="190" x2="395" y2="190" stroke={phase >= 4 ? 'var(--line)' : 'var(--accent)'} stroke-width="1.4" marker-end={phase >= 4 ? 'url(#abort-transfer-neutral-arrow)' : 'url(#abort-transfer-arrow)'} />
        <text x="360" y="176" text-anchor="middle" class="tag">DataReady</text>
        <g opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">
          <line x1="395" y1="230" x2="325" y2="230" stroke="var(--gen)" stroke-width="1.4" marker-end="url(#abort-transfer-failed-arrow)" />
          <text x="360" y="253" text-anchor="middle" class="tag">{t('failed ACK', '失败 ACK')}</text>
        </g>
      {/if}

      <text data-abort-transfer="summary" x={W / 2} y={phone ? 940 : 550} text-anchor="middle" class="legend strong">{[
        t(phone ? 'DataReady sent · copying · lease held' : 'DataReady published · receiver reading · lease held', phone ? '已发布 · 正在复制 · 租约保留' : 'DataReady 已发布 · 接收方在读 · 租约保留'),
        t(phone ? 'abort recorded · record and lease held' : 'abort recorded on both sides · transfer record and lease stay', phone ? '已记取消 · 记录和租约保留' : '两边都记下取消 · 传输记录和租约仍保留'),
        t(phone ? 'destination cancelled · failed ACK sent' : 'receiver cancelled its destination · failed ACK sent', phone ? '目标页取消 · 已发失败 ACK' : '接收方取消目标页 · 已发失败 ACK'),
        t(phone ? 'final ACK received · cleanup finishing' : 'terminal ACK reached sender · cleanup still finishing', phone ? 'ACK 已到 · 清理仍在收尾' : '最终 ACK 到发送方 · 清理仍在收尾'),
        t(phone ? 'record cleared · lease released · A rejected' : 'transfer record cleared · lease released · A stays rejected', phone ? '记录清除 · 租约释放 · A 仍被拒绝' : '传输记录清除 · 租约释放 · A 仍被拒绝'),
      ][phase]}</text>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t('Started-copy branch; other cleanup branches omitted.', '只画已开始复制的分支，其他清理分支略去。') : t('Constructed GPU-to-GPU transfer; preparation and not-started cleanup branches are omitted.', '构造 GPU 间传输；准备阶段和未开始复制的清理分支略去。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Next: do abort records stay forever?', '下一步：取消记录会永远留下吗？') : t('Next: the abort records remain; can they ever forget A?', '下一步：取消记录仍在；它们会不会删掉 A？')}</text>
      {:else if step === 5}
      <text x={phone ? 15 : 30} y="20" class="tag strong">{phone ? t('trim = over 10,000 → keep 5,000 in read order', '裁剪 = 超过 10,000，按读取顺序留 5,000 个') : t('trim = over 10,000 ids, delete in read order; keep 5,000', '裁剪 = 超过 10,000 个 id 时按读取顺序删除，留下 5,000 个')}</text>
      <text x={phone ? 15 : 30} y={phone ? 44 : 46} class="tag">{phone ? t('read order = each set’s own walk, not id age', '读取顺序 = 程序逐个读 id 的顺序，不看新旧') : t('read order = the program’s own walk, not id age · sets walk separately', '读取顺序 = 程序逐项读取的顺序，不是 id 新旧；两份各自读取')}</text>
      <g>
        <rect x={phone ? 15 : 30} y={phone ? 58 : 58} width="10" height="10" rx="2" fill="var(--accent)" />
        <text x={phone ? 31 : 46} y={phone ? 67 : 67} class="tag">{t('blue = id kept', '蓝 = id 保留')}</text>
      </g>
      <g opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 135 : 140} y={phone ? 58 : 58} width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="2 2" />
        <text x={phone ? 151 : 156} y={phone ? 67 : 67} class="tag">{t('grey = id removed', '灰 = id 删除')}</text>
      </g>
      <g opacity={phase >= 5 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 15 : 300} y={phone ? 76 : 58} width="10" height="10" rx="2" fill="var(--gen)" />
        <text x={phone ? 31 : 316} y={phone ? 85 : 67} class="tag">{t('orange = KV cancelled', '橙 = KV 传输取消')}</text>
      </g>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y="16" />

      {#each trimPanels as panel}
        {@const stageSet = panel.key === 'stage'}
        {@const addPhase = stageSet ? 1 : 3}
        {@const trimPhase = stageSet ? 2 : 4}
        {@const added = phase >= addPhase}
        {@const trimmed = phase >= trimPhase}
        {@const aRemoved = trimmed && stageSet}
        <rect data-trim-panel={panel.key} x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={panel.x + 15} y={panel.y + 26} class="rowlabel">{panel.title}</text>
        <text x={panel.x + 15} y={panel.y + 52} class="tag">{panel.code}</text>
        <text data-trim-count={panel.key} x={panel.x + 15} y={panel.y + 92} class="legend strong">{t('ids now', '当前 id 数')} = {trimCountFor(panel.key)}</text>
        <text data-trim-operation={panel.key} x={panel.x + 15} y={panel.y + 120} class="tag">{!added
          ? t(`A + ${formatCount(REQUEST_BINDING_ABORT_SET_OTHER_IDS)} other ids`, `A + 另外 ${formatCount(REQUEST_BINDING_ABORT_SET_OTHER_IDS)} 个 id`)
          : !trimmed
            ? t(`+ ${REQUEST_BINDING_ABORT_TRIM_ADDED_ID} · inside ${stageSet ? 'stage' : 'communication'} cleanup`, `+ ${REQUEST_BINDING_ABORT_TRIM_ADDED_ID} · ${stageSet ? 'stage' : '通信'}清理里`)
            : t(`${formatCount(REQUEST_BINDING_ABORT_SET_REMOVED)} removed · ${formatCount(REQUEST_BINDING_ABORT_SET_KEPT_AFTER_TRIM)} kept · about half each`, `删 ${formatCount(REQUEST_BINDING_ABORT_SET_REMOVED)} · 留 ${formatCount(REQUEST_BINDING_ABORT_SET_KEPT_AFTER_TRIM)} · 各约一半`)}</text>

        <g opacity={trimmed ? 1 : 0} style="transition: opacity 300ms">
        <rect data-trim-removed={panel.key} x={panel.x + 15} y={panel.y + 142} width={phone ? 110 : 135} height="96" rx="8" fill="white" stroke="var(--line)" stroke-dasharray="4 3" />
        <text x={panel.x + 25} y={panel.y + 164} class="tag">{t('first in read order', '读取顺序前段')}</text>
        <text x={panel.x + 25} y={panel.y + 186} class="legend strong">{formatCount(REQUEST_BINDING_ABORT_SET_REMOVED)} {t('removed', '删除')}</text>
        <text data-trim-a-removed={panel.key} x={panel.x + 25} y={panel.y + 216} class="mono strong">{(stageSet ? REQUEST_BINDING_ABORT_TRIM_READ_ORDER.stage.removed : REQUEST_BINDING_ABORT_TRIM_READ_ORDER.kv.removed).join(' → ')} → …</text>

        <rect data-trim-kept={panel.key} x={panel.x + (phone ? 145 : 180)} y={panel.y + 142} width={phone ? 110 : 135} height="96" rx="8" fill="white" stroke={trimmed ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={trimmed ? '0' : '4 3'} />
        <text x={panel.x + (phone ? 155 : 190)} y={panel.y + 164} class="tag">{t('rest of read order', '读取顺序后段')}</text>
        <text x={panel.x + (phone ? 155 : 190)} y={panel.y + 186} class="legend strong">{formatCount(REQUEST_BINDING_ABORT_SET_KEPT_AFTER_TRIM)} {t('kept', '保留')}</text>
        <text data-trim-a-kept={panel.key} x={panel.x + (phone ? 155 : 190)} y={panel.y + 216} class="mono strong">… → {(stageSet ? REQUEST_BINDING_ABORT_TRIM_READ_ORDER.stage.kept : REQUEST_BINDING_ABORT_TRIM_READ_ORDER.kv.kept).join(' → ')}</text>
        </g>

        <text data-trim-a-status={panel.key} x={panel.x + 15} y={panel.y + 268} class="tag" fill={aRemoved ? 'var(--muted)' : 'var(--accent)'}>{aRemoved ? t('A was removed here', 'A 从这份记录删除') : trimmed ? t('A stays in this set', 'A 留在这份记录里') : t('A is in this set', 'A 在这份记录里')}</text>
        <text data-trim-check={panel.key} x={panel.x + 15} y={panel.y + 296} class="legend strong" fill={phase >= 5 && !stageSet ? 'var(--gen)' : 'var(--fg)'}>{phase < 5
          ? t(trimmed ? 'trimmed · check at the end' : 'check after trimming', trimmed ? '已裁剪 · 最后检查' : '裁剪后再检查')
          : stageSet
            ? t('submit(A): marker check passes only', 'submit(A)：仅名字标记检查通过')
            : t('KV transfer(A): cancelled', 'KV transfer(A)：取消')}</text>
      {/each}

      <text data-trim-summary x={W / 2} y={phone ? 790 : 450} text-anchor="middle" class="legend strong">{[
        phone ? t('both sets: A + 9,999 other ids', '两份都有 A 和另外 9,999 个 id') : t('after Step 5: both sets hold A among 10,000 cancelled ids', '接第 5 步：两份记录都有 A，各有 10,000 个取消 id'),
        t('stage cleanup: +B → 10,001', 'stage 清理：+B → 10,001'),
        t('stage trim: 5,001 out · A removed', 'stage 裁剪：删 5,001 · A 删除'),
        t('KV cleanup: +B → 10,001', 'KV 清理：+B → 10,001'),
        t('KV trim: 5,001 out · A kept', 'KV 裁剪：删 5,001 · A 保留'),
        t('A passes only the stage marker check; KV still cancels A', 'A 只通过 stage 标记检查；KV 仍取消 A'),
      ][phase]}</text>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t('Constructed outcome · add + trim inside cleanup', '构造结果 · 一次调用内先加再裁') : t('Constructed allowed outcome; each synchronous cleanup adds and trims before returning.', '构造一种允许的结果；每次同步清理先添加再裁剪，然后返回。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Next: where does result 1 wait?', '下一步：第一份结果存在哪里？') : t('Next: if A needs two terminal results, where does the first wait?', '下一步：A 要等两个末端结果，第一份先存在哪里？')}</text>
      {:else if step === 6}
      <text x={phone ? 15 : 30} y="20" class="tag strong">partial_results = {t('terminal results waiting for the rest', '先到的末端结果在这里等其余结果')}</text>
      <rect x={phone ? 15 : 30} y={phone ? 38 : 34} width="10" height="10" rx="2" fill="var(--accent)" />
      <text x={phone ? 31 : 46} y={phone ? 47 : 43} class="tag">{t('result arrived', '结果到了')}</text>
      <rect x={phone ? 115 : 160} y={phone ? 38 : 34} width="10" height="10" rx="2" fill="var(--gen)" />
      <text x={phone ? 131 : 176} y={phone ? 47 : 43} class="tag">{t('merge stopped', '合不上了')}</text>
      <text x={phone ? 235 : 300} y={phone ? 47 : 43} class="tag">— = {t('empty', '空')}</text>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 70 : 16} />

      {#each ['normal', 'abort'] as branch}
        {@const normal = branch === 'normal'}
        {@const panelX = phone ? 15 : 20}
        {@const panelY = phone ? (normal ? 100 : 510) : (normal ? 85 : 280)}
        {@const panelW = phone ? 270 : 680}
        {@const panelH = phone ? (normal ? 380 : 400) : (normal ? 180 : 190)}
        {@const firstX = panelX + 15}
        {@const secondX = panelX + (phone ? 15 : 225)}
        {@const recordX = panelX + (phone ? 15 : 435)}
        {@const firstY = panelY + 45}
        {@const secondY = panelY + (phone ? 145 : 45)}
        {@const recordY = panelY + (phone ? 245 : 45)}
        {@const cardW = phone ? 240 : 190}
        {@const recordW = phone ? 240 : 225}
        {@const done = normal ? phase >= 2 : phase >= 3}
        <rect x={panelX} y={panelY} width={panelW} height={panelH} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={panelX + 15} y={panelY + 24} class="rowlabel">{normal ? t('NORMAL · THE SECOND RESULT ARRIVES', '正常 · 第二份结果到了') : t('ABORT BEFORE THE SECOND RESULT', '第二份没到就取消')}</text>

        <rect x={firstX} y={firstY} width={cardW} height={phone ? 85 : 105} rx="8" fill="white" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase >= 1 ? '0' : '4 3'} />
        <text x={firstX + 12} y={firstY + 22} class="tag">1 · {firstResult.key}</text>
        <text x={firstX + 12} y={firstY + 49} class="legend strong">{phase >= 1 ? firstResult.value : '—'}</text>
        <text x={firstX + 12} y={firstY + 73} class="tag">{phase >= 1 ? t('arrived', '到了') : t('not yet', '还没到')}</text>

        <rect x={secondX} y={secondY} width={cardW} height={phone ? 85 : 105} rx="8" fill="white" stroke={normal && phase >= 2 ? 'var(--accent)' : !normal && phase >= 3 ? 'var(--gen)' : 'var(--line)'} stroke-dasharray={(normal ? phase >= 2 : phase >= 3) ? '0' : '4 3'} />
        <text x={secondX + 12} y={secondY + 22} class="tag">{normal ? `2 · ${secondResult.key}` : phase >= 4 ? t('LATE · text', '晚到 · text') : phase >= 3 ? 'abort(A)' : `2 · ${secondResult.key}`}</text>
        <text x={secondX + 12} y={secondY + 49} class="legend strong">{normal ? (phase >= 2 ? secondResult.value : '—') : (phase >= 4 ? secondResult.value : phase >= 3 ? 'stop' : '—')}</text>
        <text x={secondX + 12} y={secondY + 73} class="tag">{normal ? (phase >= 2 ? t('arrived', '到了') : t('not yet', '还没到')) : (phase >= 4 ? t('ignored', '不收') : phase >= 3 ? t('merge stopped', '合不上了') : t('not yet', '还没到'))}</text>

        <rect x={recordX} y={recordY} width={recordW} height={phone ? 100 : 105} rx="8" fill="white" stroke="var(--line)" />
        <text x={recordX + 12} y={recordY + 20} class="tag">{t('COORDINATOR RECORDS', '协调器记录')}</text>
        <text x={recordX + 12} y={recordY + 43} class="mono">partial_results[A]={phase === 0 ? '{}' : !done ? `{${firstResult.key}:${firstResult.value}}` : '—'}</text>
        <text x={recordX + 12} y={recordY + 65} class="mono">requests[A] = {done ? '—' : 'A'}</text>
        <text x={recordX + 12} y={recordY + 87} class="tag strong">{normal && phase >= 2 ? `merged = {${firstResult.key}: ${firstResult.value}, ${secondResult.key}: ${secondResult.value}}` : !normal && phase >= 4 ? t('late result ignored', '晚到结果不收') : !normal && phase >= 3 ? t('wait cleared', '等待记录清空') : 'merged = —'}</text>
      {/each}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t('Two terminals · same first result', '两个末端 · 第一份相同') : t('Constructed terminals: audio and text. Both branches share the same first result.', '构造两个末端：audio 和 text；两条分支的第一份结果相同。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Next: reuse a route + its owners (stage copies)', '下一步：复用路线和 owner（stage 副本）') : t('Next: how can later inputs reuse one route and its stage copies (owners)?', '下一步：后续输入怎样复用一条路线和路上的 stage 副本（owner）？')}</text>
      {:else if step === 7}
      {#if phone}
      <text x="5" y="14" class="pt">·</text>
      <text x="15" y="14" class="tag strong">session = {t('fixed route', '固定路线')} · owner = {t('stage copy', 'stage 副本')}</text>
      <text x="5" y="30" class="pt">·</text>
      <text x="15" y="30" class="tag strong">opened = {t('attempts before replies, not success', '回复前的尝试，不是成功')}</text>
      <text x="5" y="46" class="pt">·</text>
      <text x="15" y="46" class="tag">{t('record first: reply may be lost', '先记录：回复可能丢失')}</text>
      <text x="5" y="62" class="pt">·</text>
      <text x="15" y="62" class="tag">{t('cleanup: sink uses source’s output · closes first', '清理：sink 用 source 的输出 · 先关闭')}</text>
      <rect x="15" y="70" width="10" height="10" rx="2" fill="var(--accent)" />
      <text x="31" y="79" class="tag">{t('confirmed', '已确认')}</text>
      <rect x="95" y="70" width="10" height="10" rx="2" fill="var(--gen)" />
      <text x="111" y="79" class="tag">{t('failed', '失败')}</text>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={230} y={70} />

      {#each sessionCases as panel}
        {@const outcome = sessionOutcome(panel.key)}
        {@const y = panel.key === 'success' ? 88 : 186}
        <g data-open-case={panel.key} opacity={panel.visible ? 1 : 0} style="transition: opacity 300ms">
          <rect x="15" y={y} width="270" height="90" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y={y + 12} class="tag strong">{panel.title} · {panel.id}</text>
          <text data-open-record x="30" y={y + 27} class="mono strong">opened=[{openRecord()}]</text>
          {#each SESSION_OPEN_EXAMPLE.owners as owner, i}
            {@const status = ownerStatus(panel.key, owner)}
            <g data-open-owner={owner} data-state={status.state} data-tone={status.tone}>
              <rect x="30" y={y + 33 + i * 14} width="9" height="9" rx="2" fill={status.tone === 'accent' ? 'var(--accent)' : status.tone === 'gen' ? 'var(--gen)' : 'var(--line)'} />
              <text x="45" y={y + 41 + i * 14} class="tag strong">{owner} · {status.text}</text>
            </g>
          {/each}
          <g data-open-outcome data-state={outcome.state}>
            {#each outcome.lines as line, i}
              <text x="30" y={y + 69 + i * 14} class="tag strong">{line}</text>
            {/each}
          </g>
        </g>
      {/each}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Public reused test · constructed ok baseline', 'reused 公开测试 · ok 源码推演')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Next: how does a session close?', '下一步：session 怎样关闭？')}</text>
      {:else}
      <text x="20" y="20" class="pt">·</text>
      <text x={phone ? 15 : 30} y="20" class="tag strong">session = {t('fixed route', '固定路线')} · owner = {t(phone ? 'stage copy' : 'one stage copy on that route', '路上的一个 stage 副本')}</text>
      <text x={phone ? 5 : 20} y="44" class="pt">·</text>
      <text x={phone ? 15 : 30} y="44" class="tag strong">opened = {t(phone ? 'attempts, not successful opens' : 'attempts recorded before replies, not successful opens', '先记录的打开尝试，不是打开成功')}</text>
      <text x={phone ? 5 : 20} y="68" class="pt">·</text>
      <text x={phone ? 15 : 30} y="68" class="tag">{t(phone ? 'reply may be lost after allocation' : 'Record first: an owner may allocate before its reply is lost.', '先记录：owner 可能已分配资源，回复才丢失。')}</text>
      <text x={phone ? 5 : 20} y="92" class="pt">·</text>
      <text x={phone ? 15 : 30} y="92" class="tag">{t(phone ? 'sink uses source’s output · sink closes first' : 'Reverse cleanup: sink uses source’s output, so sink closes first.', '反序清理：先用 source 输出的 sink 先关。')}</text>
      <rect x={phone ? 15 : 30} y="116" width="10" height="10" rx="2" fill="var(--accent)" />
      <text x={phone ? 31 : 46} y="125" class="tag">{t('confirmed operation', '操作已确认')}</text>
      <rect x={phone ? 135 : 170} y="116" width="10" height="10" rx="2" fill="var(--gen)" />
      <text x={phone ? 151 : 186} y="125" class="tag">{t('failed operation', '操作失败')}</text>
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 104 : 16} />

      {#each sessionCases as panel}
        {@const outcome = sessionOutcome(panel.key)}
        <g data-open-case={panel.key} opacity={panel.visible ? 1 : 0} style="transition: opacity 300ms">
          <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x={panel.x + 15} y={panel.y + 22} class="rowlabel">{panel.title} · {panel.id}</text>
          <text data-open-record x={panel.x + 15} y={panel.y + 48} class="mono strong">opened=[{openRecord()}]</text>
          {#each SESSION_OPEN_EXAMPLE.owners as owner, i}
            {@const status = ownerStatus(panel.key, owner)}
            <g data-open-owner={owner} data-state={status.state} data-tone={status.tone}>
              <rect x={panel.x + (phone ? 15 : 260)} y={panel.y + (phone ? 64 : 32) + i * 38} width="10" height="10" rx="2" fill={status.tone === 'accent' ? 'var(--accent)' : status.tone === 'gen' ? 'var(--gen)' : 'var(--line)'} />
              <text x={panel.x + (phone ? 31 : 276)} y={panel.y + (phone ? 72 : 40) + i * 38} class="mono strong">{owner}</text>
              <text x={panel.x + (phone ? 81 : 336)} y={panel.y + (phone ? 72 : 40) + i * 38} class="tag strong">{status.text}</text>
            </g>
          {/each}
          <g data-open-outcome data-state={outcome.state}>
            {#each outcome.lines as line, i}
              <text x={panel.x + (phone ? 15 : 480)} y={panel.y + (phone ? 150 : 40) + i * 22} class="tag strong">{line}</text>
            {/each}
          </g>
        </g>
      {/each}

      <text data-open-summary x={W / 2} y={phone ? 850 : 530} text-anchor="middle" class="legend strong">{[
        t('one fixed source → sink route · no owner recorded yet', '固定 source → sink 路线 · 尚未记录'),
        t('reused · opened=[source] before the open reply', 'reused · 等回复前已记录 source'),
        t('reused · source confirmed · sink recorded and waiting', 'reused · source 已确认 · sink 已记录等回复'),
        t('reused · sink open failed after its record', 'reused · sink 先记录，再打开失败'),
        t('reused · sink close confirmed; source remains', 'reused · sink 关闭确认 · 还剩 source'),
        t('reused · source close confirmed · session released', 'reused · source 关闭确认 · 释放 session'),
      ][phase]}</text>
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Public reused test · constructed ok baseline' : 'Public partial-open test for reused; ok is a source-derived success baseline.', 'reused 来自公开测试；ok 是源码推演的成功对照。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Next: how does a session close?', '下一步：session 怎样关闭？') : t('Next: how does a session close its owners and reject an old ticket?', '下一步：session 怎样关闭 owner，并拒绝旧票号？')}</text>
      {/if}
      {:else}
      <text x={phone ? 5 : 20} y="20" class="pt">·</text>
      <text x={phone ? 15 : 30} y="20" class="tag strong">owners = {t('fixed stage copies · open 1 → 2 → 3', '固定的 stage 副本 · 打开顺序 1 → 2 → 3')}</text>
      <text x={phone ? 5 : 20} y="46" class="pt">·</text>
      <text x={phone ? 15 : 30} y="46" class="tag">{sessionId}#{oldOpenIndex} = {t('name + opening number · close in reverse', '名字 + 开场编号 · 倒序关闭')}</text>
      {#if phase < 4 || phase >= 5}
        <g data-legend="open">
          <rect x={phone ? 15 : 30} y="62" width="10" height="10" rx="2" fill="var(--accent)" />
          <text x={phone ? 31 : 46} y="71" class="tag">{t('open', '开着')}</text>
        </g>
      {/if}
      {#if phase >= 2}
        <g data-legend="closed">
          <rect x={phone ? 85 : 125} y="62" width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="2 2" />
          <text x={phone ? 101 : 141} y="71" class="tag">{t('closed', '已关')}</text>
        </g>
      {/if}
      {#if phase >= 6}
        <g data-legend="stale">
          <rect x={phone ? 175 : 230} y="62" width="10" height="10" rx="2" fill="var(--gen)" />
          <text x={phone ? 191 : 246} y="71" class="tag">{t('stale ticket', '旧票号')}</text>
        </g>
      {/if}
      <svelte:component this={!reducedMotion && !NO_LOOP_BADGE_STEPS.has(step + 1) ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 82 : 16} />

      {#each REQUEST_BINDING_SESSION_OWNERS as owner, i}
        {@const closed = (i === 2 && phase >= 2) || (i === 1 && phase >= 3) || (i === 0 && phase >= 4)}
        {@const x = phone ? 15 : 20 + i * 235}
        {@const y = phone ? 90 + i * 38 : 85}
        <rect data-session-owner={i + 1} data-state={closed ? 'closed' : 'open'} x={x} y={y} width={phone ? 270 : 215} height={phone ? 32 : 140} rx="10" fill="white" stroke={closed ? 'var(--line)' : 'var(--accent)'} stroke-dasharray={closed ? '4 3' : '0'} />
        {#if phone}
          <text x={x + 12} y={y + 13} class="rowlabel">owner {i + 1} · {owner}</text>
          <text x={x + 12} y={y + 26} class="tag strong">{closed ? `close ${REQUEST_BINDING_SESSION_OWNERS.length - i} · done · ${t('close confirmed', '关闭已确认')}` : `${t('open', '开着')} · ${t('waiting for reverse close', '等倒序关闭')}`}</text>
        {:else}
          <text x={x + 15} y={y + 26} class="rowlabel">owner {i + 1}</text>
          <text x={x + 15} y={y + 54} class="mono strong">{owner}</text>
          <text x={x + 15} y={y + 100} class="legend strong">{closed ? `close ${REQUEST_BINDING_SESSION_OWNERS.length - i} · done` : t('open', '开着')}</text>
          <text x={x + 15} y={y + 125} class="tag">{closed ? t('close confirmed', '关闭已确认') : t('waiting for reverse close', '等倒序关闭')}</text>
        {/if}
      {/each}

      {#if phone}
        <rect data-session-panel x="15" y="204" width="270" height="62" rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x="30" y="215" class="tag strong">CLOSE SESSION {sessionId}#{oldOpenIndex} · confirmed closes = {closedOwnerCount} / {REQUEST_BINDING_SESSION_OWNERS.length}</text>
        <text x="30" y="230" class="tag">{phase >= 1 ? t('outputs dropped · pending inputs cleared', '排队输出丢弃 · 待处理输入清空') : t('outputs queued · pending inputs waiting', '输出在排队 · 输入待处理')}</text>
        <text data-session-route x="30" y="245" class="mono" style:fill={phase >= 5 ? 'var(--accent)' : 'var(--fg)'}>{phase >= 5 ? `${sessionId}#${newOpenIndex} · A → thinker:0` : phase >= 4 ? 'sessions[S] = —' : `sessions[S] = opening ${oldOpenIndex}`}</text>
        <text x="270" y="245" text-anchor="end" class="tag strong">capacity = {phase >= 5 ? t('reserved', '已保留') : phase === 4 ? t('free', '已释放') : t('reserved', '仍保留')}</text>
        {#if phase >= 6}
          <text data-old-ticket x="30" y="260" class="tag strong" style:fill="var(--gen)">{t(`old ticket ${sessionId}#${oldOpenIndex} · append`, `旧票号 ${sessionId}#${oldOpenIndex} · append`)}</text>
          <text data-old-ticket-verdict x="270" y="260" text-anchor="end" class="tag strong" style:fill="var(--gen)">{oldOpenIndex} ≠ {newOpenIndex} → stale · rejected</text>
        {:else}
          <text data-current-ticket={phase >= 5 ? 'true' : undefined} x="30" y="260" class="tag strong" style:fill={phase >= 5 ? 'var(--accent)' : 'var(--fg)'}>{phase >= 5 ? t(`new ticket ${sessionId}#${newOpenIndex} · current opening`, `新票号 ${sessionId}#${newOpenIndex} · 当前开场`) : t(`name ${sessionId} may reopen later · close finished first`, `名字 ${sessionId} 之后可重开 · 先完成关闭`)}</text>
        {/if}
      {:else}
        {@const statusY = 240}
        <rect x="20" y={statusY} width="680" height="145" rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x="35" y={statusY + 28} class="rowlabel">CLOSE SESSION {sessionId}#{oldOpenIndex}</text>
        <text x="35" y={statusY + 52} class="legend strong">confirmed closes = {closedOwnerCount} / {REQUEST_BINDING_SESSION_OWNERS.length}</text>
        <text x="35" y={statusY + 80} class="tag">{phase >= 1 ? t('outputs dropped · pending inputs cleared', '排队输出丢弃 · 待处理输入清空') : t('outputs queued · pending inputs waiting', '输出在排队 · 输入待处理')}</text>
        <text data-session-route x="35" y={statusY + 108} class="mono" style:fill={phase >= 5 ? 'var(--accent)' : 'var(--fg)'}>sessions[{sessionId}] = {phase >= 5 ? `opening ${newOpenIndex} · next A → thinker:0` : phase >= 4 ? '—' : `opening ${oldOpenIndex}`}</text>
        <text x="35" y={statusY + 136} class="tag strong">capacity = {phase >= 5 ? t(`reserved for ${sessionId}#${newOpenIndex}`, `为 ${sessionId}#${newOpenIndex} 保留`) : phase === 4 ? t('free', '已释放') : t('reserved', '仍保留')}</text>

        {@const staleY = 400}
        <rect x="20" y={staleY} width="680" height="60" rx="10" fill="white" stroke={phase >= 6 ? 'var(--gen)' : phase >= 5 ? 'var(--accent)' : 'var(--line)'} />
        <text x="35" y={staleY + 25} class="legend strong">{phase >= 6 ? t(`old ticket ${sessionId}#${oldOpenIndex} · append`, `旧票号 ${sessionId}#${oldOpenIndex} · append`) : phase >= 5 ? t(`new ticket ${sessionId}#${newOpenIndex} · current`, `新票号 ${sessionId}#${newOpenIndex} · 当前开场`) : t(`name ${sessionId} may open again later`, `名字 ${sessionId} 之后可能再次开场`)}</text>
        <text x="35" y={staleY + 48} class="tag strong">{phase >= 6 ? `${oldOpenIndex} ≠ ${newOpenIndex} → stale · rejected` : phase >= 5 ? t('the new opening is current', '当前是这次新开场') : t('closing finished before reopening', '先关闭，再重新开场')}</text>
      {/if}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{phone ? t('Unconfirmed owner → capacity stays reserved', 'owner 未确认 → 容量仍保留') : t('If an owner does not confirm, its capacity stays reserved.', '如果有 owner 没有确认关闭，它的容量仍然保留。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t("Next: when can S#8's thinker:0 dispatch request A?", '下一章：S#8 的 thinker:0 何时把请求 A 交给 scheduler？')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .viz[data-animation-step='1'] .tag,
  .viz[data-animation-step='1'] .mono,
  .viz[data-animation-step='1'] .footnote,
  .viz[data-animation-step='7'] .tag,
  .viz[data-animation-step='7'] .mono,
  .viz[data-animation-step='7'] .footnote { font-size: 11px; }
  @media (min-width: 901px) {
    .viz[data-animation-step='4'] text,
    .viz[data-animation-step='5'] text { font-size: 12px; }
  }
</style>
