<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    READINESS_ONE_SHOT_INPUTS,
    READINESS_ONE_SHOT_ARRIVED_COUNTS,
    READINESS_ONE_SHOT_REQUIRED_COUNT,
    READINESS_STREAM_CHUNK_IDS,
    READINESS_STREAM_STORED_COUNTS,
    READINESS_STREAM_WHOLE_ARRIVED,
    READINESS_BUILD_MIN_CHUNKS,
    READINESS_BUILD_SNAPSHOTS,
    READINESS_FEEDBACK_SNAPSHOTS,
    READINESS_FEEDBACK_WAIT_SNAPSHOTS,
    READINESS_FEEDBACK_VECTORS,
    READINESS_REJOIN_BATCH_ROWS,
    READINESS_REJOIN_WAITING_ROWS,
    READINESS_REJOIN_FEEDBACK_ARRIVED,
    READINESS_REJOIN_KV_STATE,
    READINESS_FAILURE_MESSAGE,
    READINESS_STATE_FIELDS,
    READINESS_STATE_FIELD_COUNT,
    READINESS_EMPTY_STATE_FIELD_COUNT,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: "S#8's request A uses bound thinker:0. Both whole results must arrive before a one-shot handoff to scheduler, not prefill.",
    captionZh: 'S#8 的请求 A 走绑定的 thinker:0。两份完整结果到齐才 one-shot 交给 scheduler，不是开始 prefill。',
  }, {
    caption: 'Talker_ar opts in to store early chunks in order. Without that opt-in, an early chunk fails the request.',
    captionZh: 'talker_ar 允许先存早到的 chunk。没这项允许，早到 chunk 会让请求失败。',
  }, {
    caption: 'By default, five usable chunks can start building the request early. A finished stream can also start building with fewer chunks.',
    captionZh: '默认存够 5 段可用 chunk 就能提前构建。流结束后，不够 5 段也能构建。',
  }, {
    caption: 'While text flows, the next step needs feedback and next text. After text ends, a fixed pad can replace text, but feedback is still required.',
    captionZh: '文字流未结束时，下一步要 feedback 和下一段文字。文字结束后，固定 pad 可代替文字，但仍要 feedback。',
  }, {
    caption: "Replay A's waiting moment with its KV state in excluded_batch. It rejoins after B's result, then becomes ready when feedback arrives.",
    captionZh: '重演 A 带 KV 状态在 excluded_batch 等的一刻。B 出结果后 A 回来；feedback 到了才就绪。',
  }, {
    caption: "B's decode fails. A still returns from excluded_batch with the same KV state.",
    captionZh: 'B 的 decode 失败。A 仍带同样的 KV 状态从 excluded_batch 合回。',
  }, {
    caption: 'Done ends a stream with no more chunks; error raises the failure. Close wakes the reader and drops late chunks.',
    captionZh: 'done 表示没有更多 chunk，error 抛出失败。close 唤醒读者，并丢弃迟到的 chunk。',
  }, {
    caption: 'A closed id returns None. An unknown id raises RuntimeError because it has neither a queue nor a close marker.',
    captionZh: 'A 已 close，返回 None。未知的 X 没有队列，也没有 close 标记，所以 get(X) 抛出 RuntimeError。',
  }, {
    caption: "store_state writes the request's state into payload.data. load_state rebuilds the same fields at the next stage.",
    captionZh: 'store_state 把请求状态写进 payload.data。load_state 在下一个 stage 还原同样的字段。',
  }, {
    caption: 'Empty stream_state is not stored. Restoring keeps it empty.',
    captionZh: '空的 stream_state 不写进 payload.data。还原后仍为空。',
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  const PHASE_COUNTS = [3, 5, 3, 6, 4, 3, 5, 3, 4, 4];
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
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? [256, 650, 500, 560, 700, 560, 690, 360, 720, 284][step] : [340, 500, 390, 500, 500, 450, 480, 480, 450, 450][step]);
  const terminalPanels = $derived([
    { key: 'done', title: t('NORMAL END', '正常结束'), method: 'put_done(A)', signal: 'StreamSignal(is_done=true)', result: 'get(A) → None', at: 1, color: 'var(--accent)', soft: 'var(--accent-soft)' },
    { key: 'error', title: t('FAILURE', '失败'), method: 'put_error(A, E)', signal: 'StreamSignal(error=E)', result: 'get(A) raises E', at: 2, color: 'var(--gen)', soft: 'var(--gen-soft)' },
    { key: 'close', title: t('CLEANUP', '清理'), method: 'close(A)', signal: 'queues[A] removed', result: 'get(A) → None', at: 3, color: 'var(--fg)', soft: 'var(--panel)' },
  ].map((panel, index) => ({
    ...panel,
    x: phone ? 15 : 20 + index * 235,
    y: phone ? 100 + index * 170 : 110,
  })));
  const terminalNow = $derived([
    t('three separate cases wait after chunk 0', '三个独立情况都已读完 chunk 0，正在等下一段'),
    t('done adds a signal; get returns None', 'done 放入信号；get 返回 None'),
    t('error adds a signal; get raises that error', 'error 放入信号；get 抛出同一个错误'),
    t('close removes the queue and wakes the reader', 'close 移除队列，并唤醒等待的读者'),
    t('a late chunk finds no queue and is dropped', '迟到的 chunk 找不到队列，被丢弃'),
  ][phase]);
  const lookupPanels = $derived([
    { key: 'closed', title: t('CLOSED ID A', '已关闭的 A'), shortTitle: t('CLOSED A', '已关闭 A'), method: 'get(A)', queue: t('1 · queues[A] → missing', '1 · queues[A] → 不存在'), closed: t('2 · closed has A? yes', '2 · closed 里有 A？有'), shortClosed: t('closed A? yes', 'closed 有 A？有'), at: 1, color: 'var(--accent)', soft: 'var(--accent-soft)' },
    { key: 'unknown', title: t('UNKNOWN ID X', '未知的 X'), shortTitle: t('UNKNOWN X', '未知 X'), method: 'get(X)', queue: t('1 · queues[X] → missing', '1 · queues[X] → 不存在'), closed: t('2 · closed has X? no', '2 · closed 里有 X？没有'), shortClosed: t('closed X? no', 'closed 有 X？没有'), at: 2, color: 'var(--gen)', soft: 'var(--gen-soft)' },
  ].map((panel, index) => ({
    ...panel,
    x: phone ? 15 + index * 140 : 20 + index * 360,
    y: phone ? 140 : 155,
  })));
  const lookupNow = $derived([
    t('both lookups start with the same empty queue map', '两次读取从同一个空 queues 开始'),
    t('A has a close marker, so get(A) returns None', 'A 有 close 标记，所以 get(A) 返回 None'),
    t('X has no queue or close marker, so get(X) raises', 'X 没有队列或 close 标记，所以 get(X) 抛出错误'),
  ][phase]);
  const stateCards = $derived([
    { key: 'source', title: 'state · stream_state', x: phone ? 40 : 20, y: phone ? 100 : 110 },
    { key: 'payload', title: 'payload.data · stream_state', x: phone ? 40 : 260, y: phone ? 265 : 110 },
    { key: 'restored', title: 'restored · stream_state', x: phone ? 40 : 500, y: phone ? 430 : 110 },
  ]);
  const stateFilled = (key: string) => key === 'source' || (key === 'payload' ? phase >= 1 : phase >= 2);
  const stateNow = $derived([
    t('start with three fields in state.stream_state', '先看 state.stream_state 里的三个字段'),
    phone ? t('store_state writes those fields into payload.data', 'store_state 把这三个字段写进 payload.data') : t('store_state replaces payload.data with state.to_dict()', 'store_state 用 state.to_dict() 替换 payload.data'),
    phone ? t('load_state restores Qwen3OmniPipelineState', 'load_state 还原 Qwen3OmniPipelineState') : t('load_state calls Qwen3OmniPipelineState.from_dict(payload.data)', 'load_state 调用 Qwen3OmniPipelineState.from_dict(payload.data)'),
    t('compare the same three fields: 3 / 3 match', '比较同样的三个字段：3 / 3 全部一致'),
  ][phase]);
  const emptyStateCards = $derived([
    { key: 'source', title: 'state', x: phone ? 40 : 20, y: phone ? 72 : 110 },
    { key: 'payload', title: 'payload.data', x: phone ? 40 : 260, y: phone ? 108 : 110 },
    { key: 'restored', title: 'restored', x: phone ? 40 : 500, y: phone ? 144 : 110 },
  ]);
  const emptyStateNow = $derived([
    t('start: stream_state has zero fields', '开始：stream_state 有 0 个字段'),
    phone ? t('store_state → to_dict: no stream_state field', 'store_state → to_dict：不写 stream_state 字段') : t('store_state assigns state.to_dict() to payload.data; the empty stream_state is omitted', 'store_state 把 state.to_dict() 赋给 payload.data；不写 stream_state 字段'),
    phone ? t('load_state → Qwen3OmniPipelineState.from_dict', 'load_state → Qwen3OmniPipelineState.from_dict') : t('load_state → Qwen3OmniPipelineState.from_dict(payload.data)', 'load_state → Qwen3OmniPipelineState.from_dict(payload.data)'),
    phone ? t('both round trips keep the field count', '两次往返都保留字段数') : t('compare with Step 9: both round trips preserve the field count', '对照第 9 步：两次往返都保留字段数'),
  ][phase]);
  const rejoinNow = $derived([
    phone ? t('ready check: only B is ready', '就绪检查：只有 B 就绪') : t('ready check: A waits; only B is ready', '就绪检查：A 等待；只有 B 就绪'),
    phone ? t('copy_rows: A keeps its KV state', 'copy_rows：A 保留 KV 状态') : t("copy_rows keeps A's KV slot, length and next input id", 'copy_rows 保留 A 的 KV 位置、长度和下一个输入 id'),
    phone ? t('merge_excluded_rows: A returns, still waiting', 'merge_excluded_rows：A 回来，仍等待') : t("B's result is processed; A returns unchanged, still not ready", 'B 的结果处理完；A 原样回来，但仍未就绪'),
    phone ? t('feedback ✓ · A can decode next', 'feedback ✓ · A 下轮可以 decode') : t('feedback arrives; A can decode next', 'feedback 到了；A 下轮可以 decode'),
  ][phase]);
  const failureNow = $derived([
    phone ? t('start: B decodes; A waits outside', '开场：B decode；A 在外等待') : t('start: B decodes while A waits in excluded_batch', '开场：B decode，A 在 excluded_batch 等待'),
    phone ? t('failure handler: B gets E; A still waits', '失败处理：B 收到 E；A 仍等待') : t('handle_batch_failure: B gets E and aborts; A is not in this batch yet', 'handle_batch_failure：B 收到 E 并中止；A 还不在本轮 batch'),
    phone ? t('merge: A returns with the same KV state', '合回：A 带同样的 KV 状态回来') : t('merge_excluded_rows: A returns with the same KV state; no next decode shown', 'merge_excluded_rows：A 带同样的 KV 状态合回；不画下一次 decode'),
  ][phase]);

</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={step === 9 ? t('A Qwen pipeline state starts with an empty stream_state dictionary. store_state assigns the result of to_dict to payload.data, and that result has no stream_state field. load_state calls Qwen3OmniPipelineState.from_dict and restores an empty stream_state. Step 9 preserves three fields; this empty example preserves zero.', 'Qwen pipeline state 从空的 stream_state 字典开始。store_state 把 to_dict 的结果赋给 payload.data，结果不含 stream_state 字段。load_state 调用 Qwen3OmniPipelineState.from_dict，还原后仍为空。第 9 步保留 3 个字段，本例保留 0 个字段。') : step === 0 ? t('S#8\'s image-only request A uses bound thinker:0 and needs complete image_encoder and preprocessing inputs. With zero or one of the two inputs, thinker waits. With both inputs, thinker dispatches the request to the scheduler. This waiting rule is a one-shot handoff.', 'S#8 只有图的请求 A 使用绑定的 thinker:0，需要 image_encoder 和 preprocessing 的完整输入。两份输入到 0 份或 1 份时，thinker 等待；两份都到齐时，thinker 把请求交给 scheduler，而不是开始 prefill。这种等待规则叫 one-shot handoff。') : step === 1 ? t('Talker_ar opts in to store one, two, then three early chunks in arrival order. In a fresh example with opt-in off, chunk zero does not enter the scheduler\'s to-do list. The stage aborts request A and sends a failure notice with success false. Storage does not imply computation has started.', 'talker_ar 允许按到达顺序存下 1、2、3 段早到 chunk。新例子关闭这项允许，chunk 0 不进入 scheduler 待办列表；stage 中止请求 A，并发送 success=false 的失败通知。存下不表示开始计算。') : step === 2 ? t('The default early-build minimum is five usable chunks. Four usable chunks with an open stream wait; five can enter the request builder. A finished stream can also enter with two usable chunks. Entering the builder does not mean GPU work has started.', '默认至少 5 段可用 chunk 才能提前构建。流未结束时，4 段等待，5 段进入请求构建器；流已结束时，2 段也能进入。进入构建器不表示 GPU 已开始计算。') : step === 3 ? t('In the first run, next text [20, 20] arrives before feedback [1, 2]. Their sum is [21, 22]. In a separate run, feedback arrives but text is missing. The request waits while the text stream is open. After the stream ends, pad [7, 8] becomes eligible, and feedback plus pad makes [8, 10].', '第一例中，下段文字 [20, 20] 先于 feedback [1, 2] 到达，相加得到 [21, 22]。另起一例，feedback 已到但文字缺失；文字流未结束时请求等待。流结束后，pad [7, 8] 才能使用，feedback 加 pad 得到 [8, 10]。') : step === 4 ? t('Replay the moment before Step 4 feedback arrived. Request A waits in excluded_batch while B decodes. The waiting row keeps constructed slot 7, three tokens and next input id 9. After B produces a result, A rejoins unchanged but is not ready until feedback arrives.', '重演第 4 步 feedback 到达前的一刻。A 进入 excluded_batch 等待，B 继续 decode。等待行保留构造的 slot 7、3 个 token 和下一输入 id 9。B 出结果后，A 原样回来，但仍要等 feedback 才就绪。') : step === 5 ? t('B\'s decode fails while A waits in excluded_batch. The failure handler aborts B, then merge_excluded_rows returns A with the same KV state.', 'B 的 decode 失败，A 在 excluded_batch 等待。失败处理先中止 B，再由 merge_excluded_rows 让 A 带同样的 KV 状态合回。') : step === 6 ? t('Three separate StreamQueue cases show normal completion, failure and cleanup. Done returns None, error raises the stored exception, and close removes the queue, returns None and drops a late chunk.', '三个独立 StreamQueue 情况分别展示正常结束、失败和清理。done 返回 None，error 抛出保存的错误，close 移除队列、返回 None 并丢弃迟到的 chunk。') : step === 7 ? t('Two independent get calls start with an empty queue map and closed set A. Closed request A has no queue but has a close marker, so get(A) returns None. Unknown request X was never opened or closed, so get(X) raises RuntimeError: No queue for X.', '两次独立 get 从空 queues 和只含 A 的 closed 开始。已关闭的 A 没有队列但有 close 标记，所以 get(A) 返回 None。X 从未 open 或 close，所以 get(X) 抛出 RuntimeError：No queue for X。') : t('A Qwen3OmniPipelineState has three stream_state fields: token ids 7 and 11, text Hi, and emitted text H. store_state writes them into payload.data. load_state restores all three unchanged.', 'Qwen3OmniPipelineState 的 stream_state 有三个字段：token ids 7 和 11、文字 Hi、已输出文字 H。store_state 把它们写进 payload.data，load_state 原样还原。')}>
      {#if step === 0}
      {@const arrived = READINESS_ONE_SHOT_ARRIVED_COUNTS[Math.min(phase, READINESS_ONE_SHOT_ARRIVED_COUNTS.length - 1)]}
      {@const canDispatch = arrived === READINESS_ONE_SHOT_REQUIRED_COUNT}
      <text x={phone ? 15 : 20} y="20" class="tag strong">one-shot handoff = {t('each source delivers one whole result', '每个来源一次交来整份结果')}</text>
      <text x={phone ? 15 : 20} y="44" class="tag">{t('Blue border = whole result arrived · gray dashes = not yet', '蓝框 = 整份结果已到 · 灰虚线 = 还没到')}</text>
      <text x={phone ? 15 : 20} y="68" class="tag">{phone ? t('S#8 · A → thinker:0 · early results wait', 'S#8 · A → thinker:0 · 先到的等待') : t('S#8 · request A → thinker:0 · image only · early results wait', 'S#8 · 请求 A → thinker:0 · 只有图 · 先到的等待')}</text>
      <svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 76 : 16} />

      {#if !phone}
        {@const panel = { x: 255, y: 100, w: 210, h: 170 }}
        <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="12" fill="var(--bg)" stroke={canDispatch ? 'var(--accent)' : 'var(--line)'} stroke-width={canDispatch ? 2 : 1} style="transition: stroke 300ms" />
        <text x={panel.x + 12} y={panel.y + 23} class="rowlabel">{arrived} / {READINESS_ONE_SHOT_REQUIRED_COUNT} {t('ARRIVED', '份已到')}</text>
        {#each READINESS_ONE_SHOT_INPUTS as input, j}
          {@const ready = arrived > j}
          <rect x={panel.x + 12} y={panel.y + 43 + j * 42} width={panel.w - 24} height="32" rx="6" fill={ready ? 'var(--accent-soft)' : 'white'} stroke={ready ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={ready ? '0' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
          <text x={panel.x + 21} y={panel.y + 64 + j * 42} class="mono">{input}</text>
          <text x={panel.x + panel.w - 21} y={panel.y + 64 + j * 42} text-anchor="end" class="tag strong">{ready ? t('✓ at thinker', '✓ 到 thinker') : t('— not yet', '— 未到')}</text>
        {/each}
        <rect x={panel.x + 12} y={panel.y + 132} width={panel.w - 24} height="28" rx="6" fill={canDispatch ? 'var(--accent-soft)' : 'white'} stroke={canDispatch ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={canDispatch ? '0' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
        <text x={panel.x + panel.w / 2} y={panel.y + 151} text-anchor="middle" class="legend strong">{canDispatch ? 'thinker → scheduler' : `thinker · ${t('WAIT', '等待')}`}</text>
      {:else}
        <text x="55" y="94" text-anchor="middle" class="mono">image_encoder</text>
        <text x="150" y="94" text-anchor="middle" class="mono">preprocessing</text>
        <text x="245" y="94" text-anchor="middle" class="mono">thinker</text>
        {@const y = 104}
        <rect x="10" y={y} width="280" height="68" rx="9" fill="var(--bg)" stroke={canDispatch ? 'var(--accent)' : 'var(--line)'} stroke-width={canDispatch ? 2 : 1} style="transition: stroke 300ms" />
        <text x="18" y={y + 15} class="rowlabel">{arrived} / {READINESS_ONE_SHOT_REQUIRED_COUNT} {t('ARRIVED', '份已到')}</text>
        {#each [0, 1, 2] as column}
          {@const ready = column < 2 ? arrived > column : canDispatch}
          <rect x={15 + column * 95} y={y + 23} width="80" height="34" rx="6" fill={ready ? 'var(--accent-soft)' : 'white'} stroke={ready ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={ready ? '0' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
          <text x={55 + column * 95} y={y + 45} text-anchor="middle" class="tag strong">{column === 2 ? (canDispatch ? '→ scheduler' : t('WAIT', '等待')) : (ready ? t('✓ at thinker', '✓ 到 thinker') : t('— not yet', '— 未到'))}</text>
        {/each}
      {/if}

      {#if phone}
        <text data-map="rules" x="150" y="184" text-anchor="middle" class="tag strong">{t('WAITING MAP · 1 one-shot', '等待地图 · 1 one-shot')}</text>
        <text x="150" y="206" text-anchor="middle" class="tag strong">{t('2 buffered stream (Steps 2–3) · 3 decode feedback', '2 buffered stream（第 2–3 步）· 3 decode feedback')}</text>
      {:else}
        <text data-map="rules" x="360" y="292" text-anchor="middle" class="tag strong">{t('WAITING MAP · 1 one-shot · 2 buffered stream (Steps 2–3) · 3 decode feedback', '等待地图 · 1 one-shot · 2 buffered stream（第 2–3 步）· 3 decode feedback')}</text>
      {/if}
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{t("Example: image_encoder's result arrives first.", '本例：image_encoder 的完整结果先到。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Next: what if a result arrives in pieces instead?', '下一步：结果分成小段送来，也要全部到齐吗？')}</text>
      {:else if step === 1}
      {@const count = READINESS_STREAM_STORED_COUNTS[Math.min(phase, READINESS_STREAM_STORED_COUNTS.length - 1)]}
      {@const wholeArrived = READINESS_STREAM_WHOLE_ARRIVED[Math.min(phase, READINESS_STREAM_WHOLE_ARRIVED.length - 1)]}
      {@const rejectStarted = phase >= 3}
      {@const failureSent = phase >= 4}
      <text x={phone ? 15 : 20} y="20" class="tag strong">chunk = {t('one small piece of a result', '一小段结果')}</text>
      <rect x={phone ? 15 : 20} y="33" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 31 : 36} y="42" class="tag">{t('received', '已收到')}</text>
      <rect x={phone ? 118 : 130} y="33" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--gen)" />
      <text x={phone ? 134 : 146} y="42" class="tag">{t('new chunk', '新到的小段')}</text>
      <text x={phone ? 15 : 20} y="64" class="tag">thinker → talker_ar · {t('chunk numbers start at 0', 'chunk 编号从 0 开始')}</text>
      <text x={phone ? 15 : 20} y="86" class="tag">{t('opt in = this stage allows early chunks', 'opt in = 这个 stage 允许早到 chunk')}</text>
      <svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 95 : 16} />

      {#if !phone}
        {@const accepted = { x: 30, y: 110, w: 310, h: 220 }}
        {@const rejected = { x: 380, y: 110, w: 310, h: 220 }}
        <rect data-stream="accepted-panel" x={accepted.x} y={accepted.y} width={accepted.w} height={accepted.h} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={accepted.x + 12} y={accepted.y + 23} class="rowlabel">{t('SHIPPED · OPT IN', '实际配置 · 允许')}</text>
        <text x={accepted.x + 12} y={accepted.y + 47} class="tag">{count} {t(count === 1 ? 'chunk stored' : 'chunks stored', '段已存')}</text>
        <text x={accepted.x + 12} y={accepted.y + 68} class="mono">thinker → talker_ar</text>
        {#each READINESS_STREAM_CHUNK_IDS.slice(0, count) as chunkId, j}
          {@const isNew = j === count - 1}
          <rect data-stream="chunk" data-chunk={chunkId} x={accepted.x + 15 + j * 48} y={accepted.y + 82} width="40" height="32" rx="6" fill="var(--accent-soft)" stroke={isNew ? 'var(--gen)' : 'var(--accent)'} stroke-width={isNew ? 2 : 1} style="transition: stroke 300ms" />
          <text x={accepted.x + 35 + j * 48} y={accepted.y + 103} text-anchor="middle" class="mono">{chunkId}</text>
        {/each}
        <rect data-stream="payload" x={accepted.x + 12} y={accepted.y + 135} width={accepted.w - 24} height="44" rx="6" fill={wholeArrived ? 'var(--accent-soft)' : 'white'} stroke={wholeArrived ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={wholeArrived ? '0' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
        {#if wholeArrived}
          <text x={accepted.x + accepted.w / 2} y={accepted.y + 152} text-anchor="middle" class="tag strong">{t('payload · arrived', 'payload · 已到')}</text>
          <text data-stream="attached" x={accepted.x + accepted.w / 2} y={accepted.y + 169} text-anchor="middle" class="mono">prefetched_chunks = [0,1,2]</text>
        {:else}
          <text x={accepted.x + accepted.w / 2} y={accepted.y + 158} text-anchor="middle" class="tag strong">{t('whole result · not yet', '整份结果 · 还未到')}</text>
        {/if}
        <text x={accepted.x + 12} y={accepted.y + 204} class="tag">{t('early chunks wait in arrival order', '早到 chunk 按到达顺序等待')}</text>

        <rect data-stream="reject-panel" x={rejected.x} y={rejected.y} width={rejected.w} height={rejected.h} rx="12" fill="var(--bg)" stroke={failureSent ? 'var(--eos)' : 'var(--faint)'} stroke-dasharray={rejectStarted ? '0' : '4 3'} style="transition: stroke 300ms" />
        <text x={rejected.x + 12} y={rejected.y + 23} class="rowlabel">{t('NEW EXAMPLE · SAME A', '新例子 · 同一 A')}</text>
        <text x={rejected.x + 12} y={rejected.y + 47} class="tag">{t('fresh start · opt in off', '重新开始 · 关闭允许')}</text>
        <text data-stream="reject-flag" x={rejected.x + 12} y={rejected.y + 72} class="tag">can_accept_stream_before_payload = false</text>
        {#if rejectStarted}
          <rect data-stream="reject-chunk" x={rejected.x + 15} y={rejected.y + 90} width="40" height="32" rx="6" fill="var(--accent-soft)" stroke="var(--gen)" stroke-width="2" />
          <text x={rejected.x + 35} y={rejected.y + 111} text-anchor="middle" class="mono">0</text>
          <text x={rejected.x + 65} y={rejected.y + 111} class="tag">{t('chunk 0 arrives first', 'chunk 0 先到')}</text>
          <text data-stream="empty-inbox" x={rejected.x + 12} y={rejected.y + 147} class="tag strong">{t('0 stored · scheduler\'s to-do list empty', '0 段已存 · scheduler 待办列表为空')}</text>
          {#if failureSent}
            <text data-stream="failure" x={rejected.x + 12} y={rejected.y + 164} class="tag" style="fill:var(--eos)">{t('failure notice · CompleteMessage(success=false)', '失败通知 · CompleteMessage(success=false)')}</text>
            <text x={rejected.x + 12} y={rejected.y + 186} class="tag">{t('early chunk rejected before the whole request', '整份请求还没到，早到 chunk 被拒绝')}</text>
            <rect data-stream="failure-swatch" x={rejected.x + 12} y={rejected.y + 199} width="10" height="10" rx="2" fill="var(--eos-soft)" stroke="var(--eos)" />
            <text x={rejected.x + 28} y={rejected.y + 208} class="tag">{t('red = failed request', '红 = 请求失败')}</text>
          {:else}
            <text data-stream="abort" x={rejected.x + 12} y={rejected.y + 164} class="mono">scheduler.abort(A)</text>
            <text x={rejected.x + 12} y={rejected.y + 186} class="tag">{t('abort = stop the request', 'abort = 停止请求')}</text>
            <text x={rejected.x + 12} y={rejected.y + 208} class="tag">{t('no request building', '不进入请求构建')}</text>
          {/if}
        {:else}
          <text x={rejected.x + rejected.w / 2} y={rejected.y + 130} text-anchor="middle" class="tag">{t('only the permission changes', '只改变这项允许')}</text>
          <text x={rejected.x + rejected.w / 2} y={rejected.y + 153} text-anchor="middle" class="tag">{t('this run starts after the shipped run', '实际配置演完后再开始')}</text>
        {/if}
      {:else}
        {@const acceptedY = 104}
        {@const rejectedY = 320}
        <rect data-stream="accepted-panel" x="10" y={acceptedY} width="280" height="190" rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x="18" y={acceptedY + 20} class="rowlabel">{t('SHIPPED · OPT IN', '实际配置 · 允许')}</text>
        <text x="18" y={acceptedY + 43} class="tag">{count} {t(count === 1 ? 'chunk stored' : 'chunks stored', '段已存')}</text>
        <text x="18" y={acceptedY + 65} class="mono">thinker → talker_ar</text>
        {#each READINESS_STREAM_CHUNK_IDS.slice(0, count) as chunkId, j}
          {@const isNew = j === count - 1}
          <rect data-stream="chunk" data-chunk={chunkId} x={18 + j * 42} y={acceptedY + 78} width="34" height="32" rx="6" fill="var(--accent-soft)" stroke={isNew ? 'var(--gen)' : 'var(--accent)'} stroke-width={isNew ? 2 : 1} style="transition: stroke 300ms" />
          <text x={35 + j * 42} y={acceptedY + 99} text-anchor="middle" class="mono">{chunkId}</text>
        {/each}
        <rect data-stream="payload" x="18" y={acceptedY + 128} width="262" height="44" rx="6" fill={wholeArrived ? 'var(--accent-soft)' : 'white'} stroke={wholeArrived ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={wholeArrived ? '0' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
        {#if wholeArrived}
          <text x="149" y={acceptedY + 145} text-anchor="middle" class="tag strong">{t('payload · arrived', 'payload · 已到')}</text>
          <text data-stream="attached" x="149" y={acceptedY + 162} text-anchor="middle" class="tag">prefetched = [0,1,2]</text>
        {:else}
          <text x="149" y={acceptedY + 151} text-anchor="middle" class="tag strong">{t('whole · not yet', '整份 · 还未到')}</text>
        {/if}

        <rect data-stream="reject-panel" x="10" y={rejectedY} width="280" height="230" rx="9" fill="var(--bg)" stroke={failureSent ? 'var(--eos)' : 'var(--faint)'} stroke-dasharray={rejectStarted ? '0' : '4 3'} style="transition: stroke 300ms" />
        <text x="18" y={rejectedY + 23} class="rowlabel">{t('NEW EXAMPLE · SAME A', '新例子 · 同一 A')}</text>
        <text x="18" y={rejectedY + 47} class="tag">{t('fresh start · opt in off', '重新开始 · 关闭允许')}</text>
        <text data-stream="reject-flag" x="18" y={rejectedY + 72} class="tag">can_accept_stream_before_payload = false</text>
        {#if rejectStarted}
          <rect data-stream="reject-chunk" x="18" y={rejectedY + 90} width="34" height="32" rx="6" fill="var(--accent-soft)" stroke="var(--gen)" stroke-width="2" />
          <text x="35" y={rejectedY + 111} text-anchor="middle" class="mono">0</text>
          <text x="62" y={rejectedY + 111} class="tag">{t('chunk 0 arrives first', 'chunk 0 先到')}</text>
          <text data-stream="empty-inbox" x="18" y={rejectedY + 147} class="tag strong">{t('0 stored · to-do list empty', '0 段已存 · 待办列表为空')}</text>
          {#if failureSent}
            <text data-stream="failure" x="18" y={rejectedY + 164} class="tag" style="fill:var(--eos)">{t('failure notice · CompleteMessage(success=false)', '失败通知 · CompleteMessage(success=false)')}</text>
            <text x="18" y={rejectedY + 186} class="tag">{t('early chunk rejected before whole request', '整份请求还没到，早到 chunk 被拒绝')}</text>
            <rect data-stream="failure-swatch" x="18" y={rejectedY + 199} width="10" height="10" rx="2" fill="var(--eos-soft)" stroke="var(--eos)" />
            <text x="34" y={rejectedY + 208} class="tag">{t('red = failed request', '红 = 请求失败')}</text>
          {:else}
            <text data-stream="abort" x="18" y={rejectedY + 164} class="mono">scheduler.abort(A)</text>
            <text x="18" y={rejectedY + 186} class="tag">{t('abort = stop the request', 'abort = 停止请求')}</text>
            <text x="18" y={rejectedY + 208} class="tag">{t('no request building', '不进入请求构建')}</text>
          {/if}
        {:else}
          <text x="150" y={rejectedY + 130} text-anchor="middle" class="tag">{t('only the permission changes', '只改变这项允许')}</text>
          <text x="150" y={rejectedY + 153} text-anchor="middle" class="tag">{t('starts after the shipped run', '实际配置演完后再开始')}</text>
        {/if}
      {/if}

      {#if phone}
        <text data-map="buffered-gloss" x="150" y="575" text-anchor="middle" class="tag strong">{t('buffered stream = early chunks wait in order', 'buffered stream = 早到 chunk 按顺序等待')}</text>
        <text data-map="buffered-store" x="150" y="600" text-anchor="middle" class="tag strong">{t('2 of 3 · store 1 of 2', '2 of 3 · store 1 of 2')}</text>
      {:else}
        <text data-map="buffered-store" x="360" y="380" text-anchor="middle" class="tag strong">{t('buffered stream · 2 of 3 · store 1 of 2 = early chunks wait in order', 'buffered stream · 2 of 3 · store 1 of 2 = 早到 chunk 按顺序等待')}</text>
      {/if}
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{t(phone ? 'Shipped run: 3 chunks; other results vary.' : 'The shipped run has 3 chunks; other results can have more or fewer.', phone ? '实际配置 3 小段；其他结果可不同' : '实际配置的例子有 3 小段，别的结果可以更多或更少。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Saving does not start work · Next: when does it start?', '存下不等于开始算。下一步：何时能开始算？')}</text>
      {:else if step === 2}
      {@const main = phase === 0 ? READINESS_BUILD_SNAPSHOTS[0] : READINESS_BUILD_SNAPSHOTS[1]}
      {@const mainReady = main.done || main.usable >= READINESS_BUILD_MIN_CHUNKS}
      {@const doneCase = READINESS_BUILD_SNAPSHOTS[2]}
      <text x={phone ? 15 : 20} y="20" class="tag strong">build-ready = {t('can build a request from stored data', '能把已存数据构建成请求')}</text>
      <text x={phone ? 15 : 20} y="44" class="tag">{t('Default: 5 usable chunks early · stream done also passes', '默认：5 段可提前构建 · 流结束也通过')}</text>
      <text x={phone ? 15 : 20} y="68" class="tag">{t('usable = stored, except a trailing end marker', '可用 = 已存下，末尾结束标记不算')}</text>
      <rect x={phone ? 15 : 20} y="81" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 31 : 36} y="90" class="tag">{t('item ready', '该项就绪')}</text>
      <rect x={phone ? 137 : 140} y="81" width="10" height="10" rx="2" fill="white" stroke="var(--faint)" stroke-dasharray="3 2" />
      <text x={phone ? 153 : 156} y="90" class="tag">{t('not ready', '未就绪')}</text>
      <svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 96 : 16} />

      {#if !phone}
        {@const panel = { x: 140, y: 116, w: 210, h: 188 }}
        <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="12" fill="var(--bg)" stroke={mainReady ? 'var(--accent)' : 'var(--line)'} stroke-width={mainReady ? 2 : 1} style="transition: stroke 300ms" />
        <text x={panel.x + 10} y={panel.y + 24} class="rowlabel">A · {main.usable} / {READINESS_BUILD_MIN_CHUNKS} {t('usable', '段可用')}</text>
        {#each Array.from({ length: READINESS_BUILD_MIN_CHUNKS }, (_, j) => j) as j}
          {@const arrived = j < main.usable}
          <rect x={panel.x + 10 + j * 36} y={panel.y + 43} width="29" height="32" rx="5" fill={arrived ? 'var(--accent-soft)' : 'white'} stroke={arrived ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={arrived ? '0' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
          <text x={panel.x + 10 + j * 36 + 14.5} y={panel.y + 64} text-anchor="middle" class="mono">{arrived ? j : '—'}</text>
        {/each}
        <rect x={panel.x + 12} y={panel.y + 94} width={panel.w - 24} height="32" rx="6" fill="white" stroke="var(--faint)" stroke-dasharray="4 3" />
        <text x={panel.x + panel.w / 2} y={panel.y + 115} text-anchor="middle" class="tag strong">{t('stream · open', '流 · 未结束')}</text>
        <rect x={panel.x + 12} y={panel.y + 140} width={panel.w - 24} height="32" rx="6" fill={mainReady ? 'var(--accent-soft)' : 'white'} stroke={mainReady ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={mainReady ? '0' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
        <text x={panel.x + panel.w / 2} y={panel.y + 161} text-anchor="middle" class="tag strong">{mainReady ? t('→ build request', '→ 构建请求') : t('WAIT', '等待')}</text>
        {#if phase >= 2}
          {@const donePanel = { x: 390, y: 116, w: 210, h: 188 }}
          <g style="transition: opacity 300ms">
            <rect x={donePanel.x} y={donePanel.y} width={donePanel.w} height={donePanel.h} rx="12" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
            <text x={donePanel.x + 10} y={donePanel.y + 24} class="rowlabel">B · {doneCase.stored} {t('stored', '段已存')} · {doneCase.usable} / {READINESS_BUILD_MIN_CHUNKS} {t('usable', '段可用')}</text>
            {#each [0, 1, 'im_end'] as chunk, j}
              {@const isEnd = chunk === 'im_end'}
              <rect data-build="done-chunk" data-end={isEnd} x={donePanel.x + 10 + j * 36} y={donePanel.y + 43} width={isEnd ? 48 : 29} height="32" rx="5" fill={isEnd ? 'white' : 'var(--accent-soft)'} stroke={isEnd ? 'var(--faint)' : 'var(--accent)'} stroke-dasharray={isEnd ? '4 3' : '0'} />
              <text x={donePanel.x + 10 + j * 36 + (isEnd ? 24 : 14.5)} y={donePanel.y + 64} text-anchor="middle" class={isEnd ? 'tag' : 'mono'}>{chunk}</text>
            {/each}
            <rect x={donePanel.x + 12} y={donePanel.y + 94} width={donePanel.w - 24} height="32" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={donePanel.x + donePanel.w / 2} y={donePanel.y + 115} text-anchor="middle" class="tag strong">{t('stream · done', '流 · 已结束')}</text>
            <rect x={donePanel.x + 12} y={donePanel.y + 140} width={donePanel.w - 24} height="32" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={donePanel.x + donePanel.w / 2} y={donePanel.y + 161} text-anchor="middle" class="tag strong">{t('→ build request', '→ 构建请求')}</text>
          </g>
        {/if}
      {:else}
        {@const panel = { x: 10, y: 110, w: 280, h: 96 }}
        <rect x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="12" fill="var(--bg)" stroke={mainReady ? 'var(--accent)' : 'var(--line)'} stroke-width={mainReady ? 2 : 1} style="transition: stroke 300ms" />
        <text x={panel.x + 10} y={panel.y + 16} class="rowlabel">A · {main.usable} / {READINESS_BUILD_MIN_CHUNKS} {t('usable', '段可用')}</text>
        {#each Array.from({ length: READINESS_BUILD_MIN_CHUNKS }, (_, j) => j) as j}
          {@const arrived = j < main.usable}
          <rect x={panel.x + 10 + j * 25} y={panel.y + 26} width="20" height="25" rx="5" fill={arrived ? 'var(--accent-soft)' : 'white'} stroke={arrived ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={arrived ? '0' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
          <text x={panel.x + 10 + j * 25 + 10} y={panel.y + 44} text-anchor="middle" class="mono">{arrived ? j : '—'}</text>
        {/each}
        <rect x="154" y={panel.y + 26} width="126" height="25" rx="5" fill="white" stroke="var(--faint)" stroke-dasharray="4 3" />
        <text x="217" y={panel.y + 44} text-anchor="middle" class="tag strong">{t('stream · open', '流 · 未结束')}</text>
        <rect x="20" y={panel.y + 61} width="260" height="26" rx="6" fill={mainReady ? 'var(--accent-soft)' : 'white'} stroke={mainReady ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={mainReady ? '0' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
        <text x="150" y={panel.y + 79} text-anchor="middle" class="tag strong">{mainReady ? t('→ build request', '→ 构建请求') : t('WAIT', '等待')}</text>
        {#if phase >= 2}
          {@const donePanel = { x: 10, y: 240, w: 280, h: 96 }}
          <g style="transition: opacity 300ms">
            <rect x={donePanel.x} y={donePanel.y} width={donePanel.w} height={donePanel.h} rx="12" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
            <text x={donePanel.x + 10} y={donePanel.y + 16} class="rowlabel">B · {doneCase.stored} {t('stored', '段已存')} · {doneCase.usable} / {READINESS_BUILD_MIN_CHUNKS} {t('usable', '段可用')}</text>
            {#each [0, 1, 'im_end'] as chunk, j}
              {@const isEnd = chunk === 'im_end'}
              <rect data-build="done-chunk" data-end={isEnd} x={donePanel.x + 10 + j * 25} y={donePanel.y + 26} width={isEnd ? 60 : 20} height="25" rx="5" fill={isEnd ? 'white' : 'var(--accent-soft)'} stroke={isEnd ? 'var(--faint)' : 'var(--accent)'} stroke-dasharray={isEnd ? '4 3' : '0'} />
              <text x={donePanel.x + 10 + j * 25 + (isEnd ? 30 : 10)} y={donePanel.y + 44} text-anchor="middle" class={isEnd ? 'tag' : 'mono'}>{chunk}</text>
            {/each}
            <rect x="154" y={donePanel.y + 26} width="126" height="25" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="217" y={donePanel.y + 44} text-anchor="middle" class="tag strong">{t('stream · done', '流 · 已结束')}</text>
            <rect x="20" y={donePanel.y + 61} width="260" height="26" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y={donePanel.y + 79} text-anchor="middle" class="tag strong">{t('→ build request', '→ 构建请求')}</text>
          </g>
        {/if}
      {/if}
      <text data-map="buffered-build" x={W / 2} y={phone ? 370 : 334} text-anchor="middle" class="tag strong">{t('buffered stream · 2 of 3 · build 2 of 2', 'buffered stream · 2 of 3 · build 2 of 2')}</text>
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{t('Build readiness only; admission and GPU work come later.', '只讲能否构建；准入和 GPU 计算还在后面。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Next: why does one decode step wait for the previous step?', '下一步：为什么下一步 decode 要等上一步？')}</text>
      {:else if step === 3}
      {@const snapshot = READINESS_FEEDBACK_SNAPSHOTS[Math.min(phase, READINESS_FEEDBACK_SNAPSHOTS.length - 1)]}
      {@const waitSnapshot = READINESS_FEEDBACK_WAIT_SNAPSHOTS[Math.max(0, Math.min(phase - 3, READINESS_FEEDBACK_WAIT_SNAPSHOTS.length - 1))]}
      {@const nextReady = snapshot.feedback && snapshot.text}
      {@const panel = phone ? { x: 10, y: 116, w: 280, h: 140 } : { x: 255, y: 100, w: 210, h: 235 }}
      {@const waitPanel = phone ? { x: 10, y: 270, w: 280, h: 210 } : { x: 490, y: 100, w: 210, h: 310 }}
      <text x={phone ? 15 : 20} y="20" class="tag strong">feedback = {t('input made by this step for the next step', '本步为下一步准备的输入')}</text>
      <text x={phone ? 15 : 20} y="44" class="tag">{phase < 3 ? t('feedback: this talker step · next text: thinker stream', 'feedback：当前 talker 步 · 下一段文字：thinker 流') : t('pad = fixed input used only after the text stream ends', 'pad = 文字流结束后才使用的固定输入')}</text>
      <text x={phone ? 15 : 20} y="68" class="tag">{phase < 3 ? t('Request A · next text arrives first · stream still open', '请求 A · 下一段文字先到 · 文字流未结束') : phase === 3 ? t('Separate run · feedback arrives first · next text missing', '另起一例 · feedback 先到 · 下一段文字缺失') : t('Open stream: wait · ended stream: pad may replace text', '流未结束：等待 · 流已结束：pad 可代替文字')}</text>
      <rect x={phone ? 15 : 20} y="81" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 31 : 36} y="90" class="tag">{t('input ready', '输入已到')}</text>
      <rect x={phone ? 137 : 140} y="81" width="10" height="10" rx="2" fill="white" stroke="var(--faint)" stroke-dasharray="3 2" />
      <text x={phone ? 153 : 156} y="90" class="tag">{t('not yet', '还没到')}</text>
      <svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 96 : 16} />

      <rect data-feedback="original-panel" x={panel.x} y={panel.y} width={panel.w} height={panel.h} rx="12" fill="var(--bg)" stroke={nextReady ? 'var(--accent)' : 'var(--line)'} stroke-width={nextReady ? 2 : 1} style="transition: stroke 300ms" />
      <text x={panel.x + 10} y={panel.y + (phone ? 16 : 24)} class="rowlabel">A · {t('NEXT DECODE', '下一步 DECODE')}</text>
      <rect x={panel.x + 10} y={panel.y + (phone ? 26 : 45)} width={panel.w - 20} height={phone ? 30 : 56} rx="6" fill={snapshot.feedback ? 'var(--accent-soft)' : 'white'} stroke={snapshot.feedback ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={snapshot.feedback ? '0' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
      {#if phone}
        <text x={panel.x + 20} y={panel.y + 46} class="tag strong">feedback {snapshot.feedback ? READINESS_FEEDBACK_VECTORS.feedback : '—'}</text>
        <text x={panel.x + panel.w - 20} y={panel.y + 46} text-anchor="end" class="tag strong">{snapshot.feedback ? t('✓ ready', '✓ 已到') : t('— not yet', '— 未到')}</text>
      {:else}
        <text x={panel.x + panel.w / 2} y={panel.y + 67} text-anchor="middle" class="tag strong">feedback {snapshot.feedback ? READINESS_FEEDBACK_VECTORS.feedback : '—'}</text>
        <text x={panel.x + panel.w / 2} y={panel.y + 88} text-anchor="middle" class="tag strong">{snapshot.feedback ? t('✓ ready', '✓ 已到') : t('— not yet', '— 未到')}</text>
      {/if}
      <rect x={panel.x + 10} y={panel.y + (phone ? 62 : 115)} width={panel.w - 20} height={phone ? 30 : 56} rx="6" fill={snapshot.text ? 'var(--accent-soft)' : 'white'} stroke={snapshot.text ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={snapshot.text ? '0' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
      {#if phone}
        <text x={panel.x + 20} y={panel.y + 82} class="tag strong">{t('next text', '下段文字')} {READINESS_FEEDBACK_VECTORS.text}</text>
        <text x={panel.x + panel.w - 20} y={panel.y + 82} text-anchor="end" class="tag strong">{snapshot.text ? t('✓ ready', '✓ 已到') : t('— not yet', '— 未到')}</text>
      {:else}
        <text x={panel.x + panel.w / 2} y={panel.y + 137} text-anchor="middle" class="tag strong">{t('next thinker text', '下一段 thinker 文字')} {READINESS_FEEDBACK_VECTORS.text}</text>
        <text x={panel.x + panel.w / 2} y={panel.y + 158} text-anchor="middle" class="tag strong">{snapshot.text ? t('✓ ready', '✓ 已到') : t('— not yet', '— 未到')}</text>
      {/if}
      <rect x={panel.x + 10} y={panel.y + (phone ? 100 : 185)} width={panel.w - 20} height={phone ? 28 : 36} rx="6" fill={nextReady ? 'var(--accent-soft)' : 'white'} stroke={nextReady ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={nextReady ? '0' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
      <text data-feedback="outcome" x={panel.x + panel.w / 2} y={panel.y + (phone ? 119 : 208)} text-anchor="middle" class={snapshot.combined ? 'mono strong' : 'tag strong'}>{snapshot.combined ? `${READINESS_FEEDBACK_VECTORS.feedback} + ${READINESS_FEEDBACK_VECTORS.text} = ${READINESS_FEEDBACK_VECTORS.textSum}` : nextReady ? t('2 / 2 inputs · ready', '2 / 2 份输入 · 就绪') : t('excluded this decode', '本轮 decode 排除')}</text>
      {#if !phone}
        <rect data-feedback="peer" x="20" y="100" width="210" height="70" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="32" y="123" class="rowlabel">B · {t('ORIGINAL BATCH', '原例 batch')}</text>
        <text x="32" y="146" class="tag">feedback ✓ · text ✓</text>
        <text x="32" y="164" class="tag strong">{t('decodes', '本轮运行')}</text>
      {:else if phase < 3}
        <rect data-feedback="peer" x="10" y="270" width="280" height="56" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="20" y="289" class="rowlabel">B · {t('ORIGINAL BATCH', '原例 batch')}</text>
        <text x="20" y="312" class="tag strong">feedback ✓ · text ✓ → {t('decodes', '本轮运行')}</text>
      {/if}

      {#if phase >= 3}
        <rect data-feedback="wait-panel" x={waitPanel.x} y={waitPanel.y} width={waitPanel.w} height={waitPanel.h} rx="12" fill="var(--bg)" stroke={waitSnapshot.padReady ? 'var(--accent)' : 'var(--line)'} stroke-width={waitSnapshot.padReady ? 2 : 1} style="transition: stroke 300ms" />
        <text x={waitPanel.x + 10} y={waitPanel.y + (phone ? 18 : 24)} class="rowlabel">{t('NEW EXAMPLE · SAME A', '新例子 · 同一 A')}</text>
        <rect data-feedback="wait-feedback" x={waitPanel.x + 10} y={waitPanel.y + (phone ? 32 : 40)} width={waitPanel.w - 20} height={phone ? 30 : 44} rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
        {#if phone}
          <text x={waitPanel.x + 20} y={waitPanel.y + 52} class="tag strong">feedback {READINESS_FEEDBACK_VECTORS.feedback}</text>
          <text x={waitPanel.x + waitPanel.w - 20} y={waitPanel.y + 52} text-anchor="end" class="tag strong">✓ {t('ready', '已到')}</text>
        {:else}
          <text x={waitPanel.x + 20} y={waitPanel.y + 59} class="tag strong">feedback {READINESS_FEEDBACK_VECTORS.feedback}</text>
          <text x={waitPanel.x + 20} y={waitPanel.y + 77} class="tag strong">✓ {t('ready', '已到')}</text>
        {/if}
        <rect data-feedback="wait-text" x={waitPanel.x + 10} y={waitPanel.y + (phone ? 68 : 94)} width={waitPanel.w - 20} height={phone ? 30 : 44} rx="6" fill="white" stroke="var(--faint)" stroke-dasharray="4 3" />
        {#if phone}
          <text x={waitPanel.x + 20} y={waitPanel.y + 88} class="tag strong">{t('next text: empty', '下段文字：空')}</text>
          <text x={waitPanel.x + waitPanel.w - 20} y={waitPanel.y + 88} text-anchor="end" class="tag strong">— {t('missing', '缺失')}</text>
        {:else}
          <text x={waitPanel.x + 20} y={waitPanel.y + 113} class="tag strong">{t('next text: empty', '下段文字：空')}</text>
          <text x={waitPanel.x + 20} y={waitPanel.y + 131} class="tag strong">— {t('missing', '缺失')}</text>
        {/if}
        <text data-feedback="wait-stream" x={waitPanel.x + 12} y={waitPanel.y + (phone ? 116 : 158)} class="tag">{waitSnapshot.streamDone ? t('text stream · done', '文字流 · 已结束') : t('text stream · open', '文字流 · 未结束')}</text>
        <rect data-feedback="wait-pad" x={waitPanel.x + 10} y={waitPanel.y + (phone ? 126 : 172)} width={waitPanel.w - 20} height={phone ? 30 : 44} rx="6" fill={waitSnapshot.padReady ? 'var(--accent-soft)' : 'white'} stroke={waitSnapshot.padReady ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={waitSnapshot.padReady ? '0' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
        {#if phone}
          <text x={waitPanel.x + 20} y={waitPanel.y + 146} class="tag strong">pad {READINESS_FEEDBACK_VECTORS.pad}</text>
          <text x={waitPanel.x + waitPanel.w - 20} y={waitPanel.y + 146} text-anchor="end" class="tag strong">{waitSnapshot.padReady ? t('✓ ready', '✓ 可用') : t('— waits', '— 等待')}</text>
        {:else}
          <text x={waitPanel.x + 20} y={waitPanel.y + 191} class="tag strong">tts_pad_embed {READINESS_FEEDBACK_VECTORS.pad}</text>
          <text x={waitPanel.x + 20} y={waitPanel.y + 209} class="tag strong">{waitSnapshot.padReady ? t('✓ ready', '✓ 可用') : t('— not eligible while stream is open', '— 流未结束，不能用')}</text>
        {/if}
        <rect data-feedback="wait-outcome-box" x={waitPanel.x + 10} y={waitPanel.y + (phone ? 168 : 230)} width={waitPanel.w - 20} height={phone ? 30 : 64} rx="6" fill={waitSnapshot.padReady ? 'var(--accent-soft)' : 'white'} stroke={waitSnapshot.padReady ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={waitSnapshot.padReady ? '0' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
        {#if phone}
          <text data-feedback="wait-outcome" x={waitPanel.x + waitPanel.w / 2} y={waitPanel.y + 188} text-anchor="middle" class={waitSnapshot.combined ? 'mono strong' : 'tag strong'}>{waitSnapshot.combined ? `${READINESS_FEEDBACK_VECTORS.feedback} + ${READINESS_FEEDBACK_VECTORS.pad} = ${READINESS_FEEDBACK_VECTORS.padSum}` : waitSnapshot.padReady ? t('2 / 2 inputs · ready', '2 / 2 份输入 · 就绪') : t('WAIT · feedback kept', '等待 · feedback 保留')}</text>
        {:else}
          <text data-feedback="wait-outcome" x={waitPanel.x + waitPanel.w / 2} y={waitPanel.y + 254} text-anchor="middle" class={waitSnapshot.combined ? 'mono strong' : 'tag strong'}>{waitSnapshot.combined ? `${READINESS_FEEDBACK_VECTORS.feedback} + ${READINESS_FEEDBACK_VECTORS.pad} = ${READINESS_FEEDBACK_VECTORS.padSum}` : waitSnapshot.padReady ? t('2 / 2 inputs · ready', '2 / 2 份输入 · 就绪') : t('WAIT · feedback kept', '等待 · feedback 保留')}</text>
          <text x={waitPanel.x + waitPanel.w / 2} y={waitPanel.y + 278} text-anchor="middle" class="tag">{waitSnapshot.combined ? t('open: wait · done: pad ready', '未结束：等待 · 已结束：pad 可用') : waitSnapshot.padReady ? t('feedback + pad', 'feedback + pad') : t('no text; stream still open', '没有文字；流未结束')}</text>
        {/if}
      {/if}
      <text data-map="decode-feedback" x={W / 2} y={phone ? 500 : 435} text-anchor="middle" class="tag strong">{t('decode feedback · 3 of 3', 'decode feedback · 3 of 3')}</text>
      <text x={W / 2} y={H - 32} text-anchor="middle" class="footnote">{t(phone ? 'Pinned vectors · separate A runs.' : 'Vectors match the pinned tests · the two A runs are separate.', '向量来自固定测试 · 两个 A 例子相互独立。')}</text>
      <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t(phone ? "Next: replay the first A's earlier wait." : "Next: replay the first A's earlier wait; where does it go?", '下一步：重演第一个 A 先前的等待；它去了哪里？')}</text>
      {:else if step === 4}
      {@const waiting = phase === 1}
      {@const resultProcessed = phase >= 2}
      {@const feedbackReady = READINESS_REJOIN_FEEDBACK_ARRIVED[Math.min(phase, READINESS_REJOIN_FEEDBACK_ARRIVED.length - 1)]}
      {@const runningCount = READINESS_REJOIN_BATCH_ROWS.length - (waiting ? READINESS_REJOIN_WAITING_ROWS.length : 0)}
      {@const aX = phone ? 25 : 385}
      {@const aY = phone ? (waiting ? 410 : 215) : (waiting ? 330 : 155)}
      <text x={phone ? 15 : 20} y="20" class="tag strong">{t("REPLAY · before Step 4's feedback arrived", '重演 · 第 4 步 feedback 到达前')}</text>
      <text x={phone ? 15 : 20} y="44" class="tag">excluded_batch = {phone ? t('waiting rows', '等待行') : t('waiting rows, not failed requests', '等待的请求行，不是失败请求')}</text>
      <text x={phone ? 15 : 20} y="68" class="tag">{t("KV state = old tokens' place + count + next input", 'KV 状态 = 旧 token 的位置、数量、下一输入')}</text>
      <rect x={phone ? 15 : 20} y="82" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 31 : 36} y="91" class="tag">{t('ready to decode', '可以 decode')}</text>
      <rect x={phone ? 137 : 150} y="82" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 153 : 166} y="91" class="tag">{t('waiting for input', '等待输入')}</text>
      <svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 44 : 16} />

      <rect data-rejoin="running-panel" x={phone ? 10 : 60} y="110" width={phone ? 280 : 600} height={phone ? 190 : 140} rx="12" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 20 : 72} y="132" class="rowlabel">running batch · {runningCount} {t(runningCount === 1 ? 'row' : 'rows', '行')}</text>
      <rect data-rejoin="excluded-panel" x={phone ? 10 : 60} y={phone ? 350 : 300} width={phone ? 280 : 600} height={phone ? 180 : 130} rx="12" fill="var(--bg)" stroke={waiting ? 'var(--gen)' : 'var(--line)'} style="transition: stroke 300ms" />
      <text x={phone ? 20 : 72} y={phone ? 372 : 322} class="rowlabel">excluded_batch · {waiting ? READINESS_REJOIN_WAITING_ROWS.length : 0} {t(waiting ? 'row' : 'rows', '行')}</text>
      {#if !waiting}
        <text data-rejoin="empty" x={W / 2} y={phone ? 445 : 375} text-anchor="middle" class="tag">{t('empty', '空')}</text>
      {/if}

      <g data-rejoin="b" transform={`translate(${phone ? 25 : 85} ${phone ? 140 : 155})`}>
        <rect width={phone ? 250 : 220} height={phone ? 65 : 82} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="12" y="22" class="rowlabel">B · {resultProcessed ? t('result processed', '结果已处理') : phase >= 1 ? t('decodes', '正在 decode') : t('ready', '已就绪')}</text>
        <text x="12" y="43" class="tag">feedback ✓ · text ✓</text>
        <text x="12" y={phone ? 58 : 63} class="tag">{resultProcessed ? t("B's step finishes", 'B 的本步完成') : phase >= 1 ? t('only B in this decode', '本轮只有 B decode') : t('ready; not started yet', '已就绪；尚未开始')}</text>
      </g>
      <g data-rejoin="a" data-location={waiting ? 'excluded' : 'running'} data-ready={feedbackReady} style={`transform: translate(${aX}px, ${aY}px); transition: transform 500ms`}>
        <rect width={phone ? 250 : 220} height={phone ? 65 : 82} rx="8" fill={feedbackReady ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={feedbackReady ? 'var(--accent)' : 'var(--gen)'} style="transition: fill 300ms, stroke 300ms" />
        <text x="12" y="22" class="rowlabel">A · {feedbackReady ? t('ready', '就绪') : t('waiting', '等待')}</text>
        <text x="12" y="43" class="tag">{t(`slot ${READINESS_REJOIN_KV_STATE.slot} · ${READINESS_REJOIN_KV_STATE.length} tokens · next id ${READINESS_REJOIN_KV_STATE.nextInputId}`, `位置 ${READINESS_REJOIN_KV_STATE.slot} · ${READINESS_REJOIN_KV_STATE.length} 个 token · 下一 id ${READINESS_REJOIN_KV_STATE.nextInputId}`)}</text>
        <text x="12" y={phone ? 58 : 63} class="tag">feedback {feedbackReady ? '✓' : '—'} · text ✓</text>
      </g>

      <text data-rejoin="now" x={W / 2} y={phone ? 575 : 455} text-anchor="middle" class="tag strong">now: {rejoinNow}</text>
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t(`slot ${READINESS_REJOIN_KV_STATE.slot} constructed · ${READINESS_REJOIN_KV_STATE.length} tokens · next id ${READINESS_REJOIN_KV_STATE.nextInputId}`, `位置 ${READINESS_REJOIN_KV_STATE.slot} 为构造值 · ${READINESS_REJOIN_KV_STATE.length} 个 token · 下一 id ${READINESS_REJOIN_KV_STATE.nextInputId}`) : t(`slot ${READINESS_REJOIN_KV_STATE.slot} is constructed; length ${READINESS_REJOIN_KV_STATE.length} and next id ${READINESS_REJOIN_KV_STATE.nextInputId} match the pinned test.`, `位置 ${READINESS_REJOIN_KV_STATE.slot} 是构造值；长度 ${READINESS_REJOIN_KV_STATE.length} 和下一 id ${READINESS_REJOIN_KV_STATE.nextInputId} 来自固定测试。`)}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Next: what if B’s decode fails?', '下一步：如果 B 的 decode 失败呢？') : t("Next: A waits outside B's decode; what happens if that decode fails?", '下一步：A 在 B 的 decode 外等待；如果这次 decode 失败会怎样？')}</text>
      {:else if step === 5}
      {@const failed = phase >= 1}
      {@const merged = phase >= 2}
      {@const aY = phone ? (merged ? 200 : 345) : (merged ? 145 : 295)}
      <text x={phone ? 15 : 20} y="20" class="tag strong">{phone ? t('NEW EXAMPLE · B fails', '新例子 · B 失败') : t("NEW EXAMPLE · Step 5's waiting A, now B fails", '新例子 · 沿用第 5 步等待的 A，这次 B 失败')}</text>
      <text x={phone ? 15 : 20} y="44" class="tag">handle_batch_failure</text>
      <text x={phone ? 15 : 20} y="68" class="tag">{phone ? t('generic handler: current rows · then merge_excluded_rows', '通用失败处理只处理当前行 · 再 merge_excluded_rows') : t('generic failure handler: current batch rows · then merge_excluded_rows', '通用失败处理只处理当前 batch 的行 · 再 merge_excluded_rows')}</text>
      <rect x={phone ? 15 : 20} y="82" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 31 : 36} y="91" class="tag">{t('waiting A', '等待的 A')}</text>
      <rect data-failure="b-swatch" x={phone ? 137 : 150} y="82" width="10" height="10" rx="2" fill={failed ? 'var(--eos-soft)' : 'var(--accent-soft)'} stroke={failed ? 'var(--eos)' : 'var(--accent)'} />
      <text x={phone ? 153 : 166} y="91" class="tag">{failed ? t('failed B', '失败的 B') : t('decoding B', '正在 decode 的 B')}</text>
      <svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y="16" />

      <rect data-failure="running-panel" x={phone ? 10 : 60} y={phone ? 100 : 110} width={phone ? 280 : 600} height={phone ? 180 : 140} rx="12" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 20 : 72} y={phone ? 122 : 132} class="rowlabel">running batch · {merged ? 2 : 1} {t(merged ? 'rows' : 'row', '行')}</text>
      <rect data-failure="excluded-panel" x={phone ? 10 : 60} y={phone ? 300 : 270} width={phone ? 280 : 600} height={phone ? 130 : 110} rx="12" fill="var(--bg)" stroke={merged ? 'var(--line)' : 'var(--gen)'} style="transition: stroke 300ms" />
      <text x={phone ? 20 : 72} y={phone ? 322 : 292} class="rowlabel">excluded_batch · {merged ? 0 : 1} {t(merged ? 'rows' : 'row', '行')}</text>
      {#if merged}
        <text data-failure="empty" x={W / 2} y={phone ? 390 : 345} text-anchor="middle" class="tag">{t('empty', '空')}</text>
      {/if}

      <g data-failure="b" data-status={failed ? 'failed' : 'decoding'} transform={`translate(${phone ? 25 : 85} ${phone ? 125 : 145})`}>
        <rect width={phone ? 250 : 220} height={phone ? 65 : 75} rx="8" fill={failed ? 'var(--eos-soft)' : 'var(--accent-soft)'} stroke={failed ? 'var(--eos)' : 'var(--accent)'} style="transition: fill 300ms, stroke 300ms" />
        <text x="12" y="22" class="rowlabel">B · {failed ? t('failed', '失败') : t('decoding', '正在 decode')}</text>
        <text x="12" y="43" class="tag">{failed ? `E: ${READINESS_FAILURE_MESSAGE} · abort(B)` : 'feedback ✓ · text ✓'}</text>
        <text x="12" y={phone ? 58 : 63} class="tag">{failed ? t('generic handler handled B only', '通用失败处理只处理 B') : t('only B in this decode', '本轮只有 B decode')}</text>
      </g>
      <g data-failure="a" data-location={merged ? 'running' : 'excluded'} style={`transform: translate(${phone ? 25 : 385}px, ${aY}px); transition: transform 500ms`}>
        <rect width={phone ? 250 : 220} height={phone ? 65 : 75} rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="12" y="22" class="rowlabel">A · {t('waiting', '等待')}</text>
        <text x="12" y="43" class="tag">{t(`slot ${READINESS_REJOIN_KV_STATE.slot} · ${READINESS_REJOIN_KV_STATE.length} tokens · next id ${READINESS_REJOIN_KV_STATE.nextInputId}`, `位置 ${READINESS_REJOIN_KV_STATE.slot} · ${READINESS_REJOIN_KV_STATE.length} 个 token · 下一 id ${READINESS_REJOIN_KV_STATE.nextInputId}`)}</text>
        <text x="12" y={phone ? 58 : 63} class="tag">{merged ? t('same row, same KV state', '同一行，同样的 KV 状态') : t('outside B’s failed batch', '不在 B 失败的这轮 batch 里')}</text>
      </g>

      <text data-failure="now" x={W / 2} y={phone ? 470 : 405} text-anchor="middle" class="tag strong">now: {failureNow}</text>
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('Test: 1 excluded row rejoins · 3 ids remain', '固定测试：1 个排除行合回 · 3 个 id 保留') : t('Pinned test: one excluded row rejoins; all three ids remain · this teaching example has two rows.', '固定测试：1 个排除行合回，3 个 id 都保留；本教学例子有 2 行。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t("Next: how does A's text stream end?", '下一步：A 的文字流怎样结束？')}</text>
      {:else if step === 6}
      <text x="20" y="20" class="tag strong">{phone ? t('StreamQueue · 3 separate cases', 'StreamQueue · 三个独立情况') : t('StreamQueue · three independent outcomes', 'StreamQueue · 三个独立的结束结果')}</text>
      <text x="20" y="44" class="tag">{phone ? t('A’s ordered queue · signal = end · dashed = not yet', 'A 的有序队列 · signal = 结束 · 虚线 = 未到') : t('StreamQueue = one request’s ordered queue · signal = end event · dashed = not yet', 'StreamQueue = 一个请求的有序队列 · signal = 结束事件 · 虚线 = 尚未发生')}</text>
      <rect x="20" y="58" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x="36" y="68" class="tag">done</text>
      <rect x={phone ? 80 : 120} y="58" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 96 : 136} y="68" class="tag">error</text>
      <rect data-terminal-swatch="close" x={phone ? 150 : 230} y="58" width="10" height="10" rx="2" fill="var(--panel)" stroke="var(--fg)" />
      <text x={phone ? 166 : 246} y="68" class="tag">close</text>
      <rect x={phone ? 220 : 340} y="58" width="10" height="10" rx="2" fill="white" stroke="var(--faint)" stroke-dasharray="3 2" />
      <text x={phone ? 236 : 356} y="68" class="tag">{t('not yet', '尚未')}</text>
      <svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
      {#each terminalPanels as panel}
        {@const happened = phase >= panel.at}
        <rect data-terminal-panel={panel.key} x={panel.x} y={panel.y} width={phone ? 270 : 210} height={phone ? 150 : 220} rx="10" fill="var(--bg)" stroke={happened ? panel.color : 'var(--line)'} stroke-width={happened ? 2 : 1} style="transition: stroke 300ms" />
        <text x={panel.x + 12} y={panel.y + 23} class="rowlabel">{panel.title}</text>
        <text x={panel.x + 12} y={panel.y + 43} class="mono strong">{panel.method}</text>
        <text x={panel.x + 12} y={panel.y + 62} class="tag">chunk {READINESS_STREAM_CHUNK_IDS[0]} · {t('already read', '已读完')}</text>
        <rect data-terminal-signal={panel.key} x={panel.x + 10} y={panel.y + 72} width={phone ? 250 : 190} height="50" rx="6" fill={happened ? panel.soft : 'white'} stroke={happened ? panel.color : 'var(--faint)'} stroke-dasharray={happened ? '0' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
        {#if happened}
          <text x={panel.x + 18} y={panel.y + 91} class="tag strong">{panel.signal}</text>
          <text data-terminal-result={panel.key} x={panel.x + 18} y={panel.y + 111} class="tag strong">{panel.result}</text>
        {:else}
          <text x={panel.x + (phone ? 135 : 105)} y={panel.y + 102} text-anchor="middle" class="tag">{t('waiting for next item', '等待下一段')}</text>
        {/if}
        {#if panel.key === 'close' && happened}
          <text data-terminal-late x={panel.x + 12} y={panel.y + (phone ? 140 : 202)} class="tag strong">closed={'{A}'} · {phase >= 4 ? t(`late chunk ${READINESS_STREAM_CHUNK_IDS[1]} dropped`, `迟到 chunk ${READINESS_STREAM_CHUNK_IDS[1]} 被丢弃`) : t('reader awake', '读者已唤醒')}</text>
        {/if}
      {/each}
      <text x={W / 2} y={phone ? 620 : 390} text-anchor="middle" class="tag strong">now: {terminalNow}</text>
      <text x={W / 2} y={phone ? 646 : 420} text-anchor="middle" class="tag">{phone ? t('None = no more chunks', 'None = 没有更多 chunk') : t('None = no more chunks · E = the stored exception', 'None = 没有更多 chunk · E = 保存的错误')}</text>
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{t('After close, put() returns without adding the chunk.', 'close 后，put() 直接返回，不再加入 chunk。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Next: what if get() finds no queue or close marker?', '下一步：get() 找不到队列或 close 标记时会怎样？')}</text>
      {:else if step === 7}
      <text x="20" y="20" class="tag strong">{phone ? t('get(): no queue, two outcomes', 'get()：没有队列，结果有两种') : t('get(): a missing queue has two different outcomes', 'get()：没有队列，可能有两种结果')}</text>
      <text x="20" y="44" class="tag">{phone ? t('A closed · X never opened or closed · dashed = pending', 'A 已 close · X 从未 open 或 close · 虚线 = 未定') : t('A is closed · X was never opened or closed · dashed = not resolved', 'A 已 close · X 从未 open 或 close · 虚线 = 尚未确定')}</text>
      <rect x="20" y="58" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x="36" y="68" class="tag">{t('closed A', '已关闭 A')}</text>
      <rect x={phone ? 100 : 140} y="58" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 116 : 156} y="68" class="tag">{t('unknown X', '未知 X')}</text>
      {#if phase < 2}
        <rect data-lookup-legend="pending" x={phone ? 205 : 340} y="58" width="10" height="10" rx="2" fill="white" stroke="var(--faint)" stroke-dasharray="3 2" />
        <text x={phone ? 221 : 356} y="68" class="tag">{t('not resolved', '尚未确定')}</text>
      {/if}
      <svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />

      <rect data-lookup-state x={phone ? 15 : 20} y="85" width={phone ? 270 : 680} height={phone ? 50 : 60} rx="9" fill="var(--panel)" stroke="var(--line)" />
      <text x={phone ? 27 : 32} y={phone ? 104 : 107} class="mono">queues = {'{}'} · {t('no queue for A or X', 'A 和 X 都没有队列')}</text>
      <text x={phone ? 27 : 32} y={phone ? 124 : 129} class="mono">closed = {'{A}'} · {t('X has no close marker', 'X 没有 close 标记')}</text>

      {#each lookupPanels as panel}
        {@const happened = phase >= panel.at}
        <rect data-lookup-panel={panel.key} x={panel.x} y={panel.y} width={phone ? 130 : 320} height={phone ? 130 : 180} rx="10" fill={panel.soft} stroke={happened ? panel.color : 'var(--line)'} stroke-width={happened ? 2 : 1} style="transition: stroke 300ms" />
        <text x={panel.x + 8} y={panel.y + (phone ? 18 : 23)} class="rowlabel">{phone ? panel.shortTitle : panel.title}</text>
        <text x={panel.x + 8} y={panel.y + (phone ? 35 : 45)} class="mono strong">{panel.method}</text>
        {#if phone}
          <text x={panel.x + 8} y={panel.y + 52} class="tag">1 · queues[{panel.key === 'closed' ? 'A' : 'X'}]</text>
          <text x={panel.x + 8} y={panel.y + 66} class="tag">→ {t('missing', '不存在')}</text>
          <text x={panel.x + 8} y={panel.y + 81} class="tag">2 · {panel.shortClosed}</text>
        {:else}
          <text x={panel.x + 12} y={panel.y + 68} class="tag">{panel.queue}</text>
          <text x={panel.x + 12} y={panel.y + 91} class="tag">{panel.closed}</text>
        {/if}
        <rect data-lookup-result-box={panel.key} x={panel.x + (phone ? 6 : 10)} y={panel.y + (phone ? 88 : 108)} width={phone ? 118 : 300} height={phone ? 34 : 42} rx="6" fill={happened ? panel.soft : 'white'} stroke={happened ? panel.color : 'var(--faint)'} stroke-dasharray={happened ? '0' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
        {#if happened && panel.key === 'closed'}
          <text data-lookup-result="closed" x={panel.x + (phone ? 12 : 18)} y={panel.y + (phone ? 110 : 135)} class="tag strong">{phone ? '→ None' : 'get(A) → None'}</text>
        {:else if happened}
          <text data-lookup-result="unknown" x={panel.x + (phone ? 12 : 18)} y={panel.y + (phone ? 103 : 127)} class="tag strong">{phone ? 'raises RuntimeError' : 'get(X) raises RuntimeError'}</text>
          <text data-lookup-error x={panel.x + (phone ? 12 : 18)} y={panel.y + (phone ? 119 : 146)} class="mono strong">"No queue for X"</text>
        {:else}
          <text x={panel.x + (phone ? 65 : 160)} y={panel.y + (phone ? 110 : 135)} text-anchor="middle" class="tag">{phone ? t('waiting', '等待') : t('waiting for lookup', '等待读取结果')}</text>
        {/if}
      {/each}
      <text data-lookup-now x={W / 2} y={phone ? 290 : 390} text-anchor="middle" class="tag strong">now: {lookupNow}</text>
      <text x={W / 2} y={phone ? 310 : 420} text-anchor="middle" class="tag">{phone ? t('RuntimeError = throws, not a returned chunk', 'RuntimeError = 抛出错误，不返回 chunk') : t('RuntimeError = the call throws an error instead of returning a chunk', 'RuntimeError = 调用抛出错误，不返回 chunk')}</text>
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('Constructed: A closed · X never opened or closed', '构造例：A 已 close · X 从未 open 或 close') : t('Constructed ids: close(A) already ran; open(X) and close(X) never ran.', '构造 id：close(A) 已执行；open(X) 和 close(X) 从未执行。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Next: how does request state cross to the next stage?', '下一步：请求状态怎样交到下一个 stage？')}</text>
      {:else if step === 8}
      <text x="20" y="20" class="tag strong">state = {t('one request’s saved work', '一个请求已保存的工作')}</text>
      <text x="20" y="44" class="tag">payload = {t('the box handed to the next stage', '交给下一个 stage 的包裹')}</text>
      <rect x="20" y="58" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x="36" y="68" class="tag">{t('fields written', '字段已写入')}</text>
      {#if phase < 2}
        <g data-state-legend="pending">
          <rect x={phone ? 145 : 190} y="58" width="10" height="10" rx="2" fill="white" stroke="var(--faint)" stroke-dasharray="3 2" />
          <text x={phone ? 161 : 206} y="68" class="tag">{t('not written yet', '尚未写入')}</text>
        </g>
      {/if}
      <svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
      {#each stateCards as card}
        {@const filled = stateFilled(card.key)}
        <rect data-state-card={card.key} x={card.x} y={card.y} width={phone ? 220 : 200} height={phone ? 130 : 210} rx="10" fill={filled ? 'var(--accent-soft)' : 'white'} stroke={filled ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={filled ? '0' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
        <text x={card.x + 12} y={card.y + 24} class="rowlabel">{card.title}</text>
        {#if filled}
          {#each READINESS_STATE_FIELDS as field, j}
            <text data-state-field={card.key} x={card.x + 14} y={card.y + 58 + j * 34} class="mono">{field.key} = {field.value}</text>
            {#if card.key === 'restored'}
              <text data-state-check={j} x={card.x + (phone ? 206 : 186)} y={card.y + 58 + j * 34} text-anchor="end" class="tag strong" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">✓</text>
            {/if}
          {/each}
        {:else}
          <rect x={card.x + 10} y={card.y + 44} width={phone ? 200 : 180} height={phone ? 66 : 110} rx="6" fill="white" stroke="var(--faint)" stroke-dasharray="4 3" />
          <text x={card.x + (phone ? 110 : 100)} y={card.y + (phone ? 82 : 104)} text-anchor="middle" class="tag">{t('not written yet', '尚未写入')}</text>
        {/if}
      {/each}
      <text data-state-arrow="store" x={phone ? 150 : 240} y={phone ? 248 : 220} text-anchor="middle" class="rowlabel" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">{phone ? '↓' : '→'}</text>
      <text data-state-arrow="load" x={phone ? 150 : 480} y={phone ? 413 : 220} text-anchor="middle" class="rowlabel" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">{phone ? '↓' : '→'}</text>
      <text x={W / 2} y={phone ? 600 : 365} text-anchor="middle" class="tag strong">now: {stateNow}</text>
      <text data-state-match x={W / 2} y={phone ? 630 : 395} text-anchor="middle" class="mono strong" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">{READINESS_STATE_FIELD_COUNT} / {READINESS_STATE_FIELD_COUNT} {t('fields match · request_id stays A', '个字段一致 · request_id 仍是 A')}</text>
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{t('store_state replaces payload.data; it does not merge it.', 'store_state 替换 payload.data，不是合并。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Next: what if stream_state has no fields?', '下一步：stream_state 没有字段时会怎样？')}</text>
      {:else}
      <text x="20" y="20" class="tag strong">empty stream_state = {READINESS_EMPTY_STATE_FIELD_COUNT} {t('fields', '个字段')}</text>
      <text x="20" y="44" class="tag">store_state → to_dict · load_state → from_dict</text>
      <rect x="20" y="58" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x="36" y="68" class="tag">{t('current result', '当前结果')}</text>
      {#if phase < 2}
        <g data-empty-state-legend="pending">
          <rect x={phone ? 145 : 190} y="58" width="10" height="10" rx="2" fill="white" stroke="var(--faint)" stroke-dasharray="3 2" />
          <text x={phone ? 161 : 206} y="68" class="tag">{t('not resolved yet', '尚未还原')}</text>
        </g>
      {/if}
      <svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={16} />
      {#each emptyStateCards as card}
        {@const filled = stateFilled(card.key)}
        <rect data-empty-state-card={card.key} x={card.x} y={card.y} width={phone ? 220 : 200} height={phone ? 32 : 180} rx="10" fill={filled ? 'var(--accent-soft)' : 'white'} stroke={filled ? 'var(--accent)' : 'var(--faint)'} stroke-dasharray={filled ? '0' : '4 3'} style="transition: fill 300ms, stroke 300ms" />
        <text x={card.x + 12} y={card.y + (phone ? 12 : 24)} class="rowlabel">{card.title}</text>
        {#if filled}
          {#if card.key === 'payload'}
            <text data-empty-state-value={card.key} x={card.x + 14} y={card.y + (phone ? 29 : 58)} class="mono strong">{'{}'}</text>
            <text data-empty-state-omission={card.key} x={card.x + (phone ? 40 : 14)} y={card.y + (phone ? 29 : 86)} class="tag strong">{phone ? t('stream_state not written', '未写 stream_state') : t('stream_state field not written', '未写入 stream_state 字段')}</text>
          {:else}
            <text data-empty-state-value={card.key} x={card.x + 14} y={card.y + (phone ? 29 : 58)} class="mono strong">stream_state = {'{}'}</text>
            {#if !phone}
              <text x={card.x + 14} y={card.y + 86} class="tag">{READINESS_EMPTY_STATE_FIELD_COUNT} {t(card.key === 'restored' ? 'fields restored' : 'fields', card.key === 'restored' ? '个字段已还原' : '个字段')}</text>
            {/if}
          {/if}
        {:else}
          <rect x={card.x + 10} y={card.y + (phone ? 17 : 40)} width={phone ? 200 : 180} height={phone ? 13 : 100} rx="6" fill="white" stroke="var(--faint)" stroke-dasharray="4 3" />
          <text x={card.x + (phone ? 110 : 100)} y={card.y + (phone ? 29 : 94)} text-anchor="middle" class="tag">{t('not resolved yet', '尚未还原')}</text>
        {/if}
      {/each}
      <text data-empty-state-arrow="store" x={phone ? 275 : 240} y={phone ? 88 : 205} text-anchor="middle" class="rowlabel" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">{phone ? '↓' : '→'}</text>
      <text data-empty-state-arrow="load" x={phone ? 275 : 480} y={phone ? 124 : 205} text-anchor="middle" class="rowlabel" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">{phone ? '↓' : '→'}</text>
      <text x={W / 2} y={phone ? 196 : 330} text-anchor="middle" class="tag strong">now: {emptyStateNow}</text>
      <text data-empty-state-compare="previous" x={W / 2} y={phone ? 218 : 362} text-anchor="middle" class="mono strong" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">{t('Step 9 · request A', '第 9 步 · 请求 A')}: {READINESS_STATE_FIELD_COUNT} {t('fields', '个字段')} → {READINESS_STATE_FIELD_COUNT} {t('fields', '个字段')}</text>
      <text data-empty-state-compare="empty" x={W / 2} y={phone ? 238 : 390} text-anchor="middle" class="mono strong" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">{t('Step 10', '第 10 步')}: {READINESS_EMPTY_STATE_FIELD_COUNT} {t('fields', '个字段')} → {t('not written', '未写入')} → {READINESS_EMPTY_STATE_FIELD_COUNT} {t('fields', '个字段')}</text>
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{t('Other state fields and transport stay outside this example.', '其他状态字段和传输过程不在本例展开。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t("Next: where does A's payload wait before B replaces it?", '下一章：A 的 payload 在哪里等，B 何时替换？') : t("Next: Step 9 restored A's state; where can its payload wait before B replaces it?", '下一章：第 9 步还原了 A 的状态；A 的 payload 在哪里等，B 何时才能替换？')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>
