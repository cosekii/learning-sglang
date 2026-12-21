<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    LIFETIME_ACK_TIMEOUT_SECONDS,
    LIFETIME_DATA_REF_WIRE_VERSION,
    LIFETIME_KV_RETAINED_COUNT,
    LIFETIME_RESULT_IDS,
    LIFETIME_SHM_FREE_PERMITS_AFTER,
    LIFETIME_SHM_FREE_PERMITS_BEFORE,
    LIFETIME_SHM_WRITE_PERMITS,
    LIFETIME_SLOT_COUNT,
    LIFETIME_WAITING_COUNT,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: "This one-reader example continues request A. Its bytes stay at thinker until talker_ar finishes reading; only then can B replace them.",
    captionZh: '在这个单读者例中，A 的字节留在 thinker。talker_ar 读完，B 才能替换。',
  }, {
    caption: 'The sender builds two DataRefs for A, one per reader stage. Neither carries tensor bytes or a reader count.',
    captionZh: '发送方为 A 做两张 DataRef，每个读取 stage 一张。卡片不带 tensor 字节或读者计数。',
  }, {
    caption: "Each send creates its own pending transfer. An ACK releases only that target's wait.",
    captionZh: '每次发送各建一张 pending。ACK 只结束对应 target 的等待。',
  }, {
    caption: "The SHM receiver copies the bytes, then closes and unlinks the block. It joins the header with the tensors, then acknowledges before scheduling.",
    captionZh: '接收方复制 SHM 字节，再关闭句柄、移除共享块名字。随后把 header 和 tensor 合成 payload，回 ACK 再交给 scheduler。',
  }, {
    caption: 'The sender finishes the SHM put after the ACK. Its wait returns a write permit in finally, then the watcher removes pending.',
    captionZh: 'ACK 到了，发送方才让 SHM put 收尾。等待在 finally 归还写入名额，watcher 再删除 pending。',
  }, {
    caption: 'Failed terminal ACKs release SHM and KV resources. KV retains pending and its lease when local failure has no terminal ACK.',
    captionZh: '失败终态 ACK 让 SHM 和 KV 释放资源。KV 本地出错且无终态 ACK，pending 和租约留下。',
  }, {
    caption: 'No ACK arrives before the 30-second wait ends. SHM cleans up; marked KV retains pending because a timeout is not a terminal ACK.',
    captionZh: '回执没在 30 秒等待内到达。SHM 清理；标记 KV 超时不算终态，保留 pending 和租约。',
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  const PHASE_COUNTS = [4, 5, 13, 7, 6, 11, 8];
  let phase = $state(0);
  let reducedMotion = $state(false);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    phase = 0;
    const count = PHASE_COUNTS[s];
    if (count <= 1) return;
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
  const W = $derived(phone ? 300 : 720), H = $derived(phone ? (step <= 1 ? 304 : step === 6 ? 290 : step === 2 ? 390 : step === 5 ? 325 : 700) : (step === 2 ? 470 : step === 5 ? 525 : step === 6 ? 470 : 390));
  const panels = $derived([
    { title: t('REUSE NOW · WRONG READ', '现在覆盖 · 读错'), x: phone ? 15 : 20, y: phone ? 96 : 105, w: phone ? 270 : 325 },
    { title: t('WAIT FOR THE READER', '等读者读完'), x: phone ? 15 : 375, y: phone ? 182 : 105, w: phone ? 270 : 325 },
  ]);
  const fanout = [
    { stage: 'talker_ar', ref: 'A→talker_ar', describe: 1, use: 2, write: 1, pending: 2, notify: 3, watch: 4, ready: 5, ack: 11 },
    { stage: 'code2wav', ref: 'A→code2wav', describe: 3, use: 4, write: 6, pending: 7, notify: 8, watch: 9, ready: 10, ack: 12 },
  ];
  const FAILURE_SHM_REF = 'F→talker_ar';
  const FAILURE_KV_REF = 'K→kv_reader';
  const FAILURE_KV_ACK_REF = 'T→kv_reader';
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(cur.caption, cur.captionZh)}>
      {#if PHASE_COUNTS[step] > 1}<svelte:component this={!reducedMotion ? LoopProgress : null} ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? (step <= 1 || step >= 5 ? 20 : step === 2 ? 280 : 644) : 20} />{/if}
      <defs>
        <marker id="lifetime-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto" markerUnits="strokeWidth">
          <path d="M0,0 L8,4 L0,8 Z" fill="var(--accent)" />
        </marker>
      </defs>
      {#if step === 0}
      <text x={phone ? 15 : 20} y="20" class="tag strong">{phone ? t('Ch. 4 Step 9 · one reader', '第 4 章第 9 步 · 单读者') : t('Ch. 4 Step 9 · one-reader A · bytes at thinker · talker_ar reading', '第 4 章第 9 步 · 单读者 A · 字节在 thinker · talker_ar 正在读')}</text>
      <rect x={phone ? 15 : 20} y="33" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 31 : 36} y="42" class="tag">{t('A · first result', 'A · 先到的结果')}</text>
      <rect x={phone ? 147 : 175} y="33" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 163 : 191} y="42" class="tag">{t('next result', '下一份结果')}</text>
      <text x={phone ? 15 : 20} y={phone ? 64 : 68} class="tag">thinker → talker_ar · {LIFETIME_RESULT_IDS.length} {t('results', '份结果')} − {LIFETIME_SLOT_COUNT} {t('space', '格')} = {LIFETIME_WAITING_COUNT} {t('must wait', '份要等')}</text>
      <text x={phone ? 15 : 20} y={phone ? 82 : 90} class="tag">{phone ? t('One space is an example, not a configured limit.', '一格只是教学例子，不是实际配置的上限。') : t('The one-space pool is a teaching example, not a configured limit.', '一格只是教学例子，不是实际配置的上限。')}</text>

      {#if !phone}
        {#each panels as panel, i}
          {@const wrong = i === 0}
          {@const overwritten = wrong && phase >= 1}
          {@const readFinished = !wrong && phase >= 2}
          {@const entered = !wrong && phase >= 3}
          <rect x={panel.x} y={panel.y} width={panel.w} height="220" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x={panel.x + 14} y={panel.y + 24} class="rowlabel">{wrong ? t(`REUSE NOW${overwritten ? ' · WRONG READ' : ''}`, `现在覆盖${overwritten ? ' · 读错' : ''}`) : panel.title}</text>
          <text x={panel.x + 14} y={panel.y + 48} class="tag">thinker</text>
          <rect x={panel.x + 14} y={panel.y + 58} width="62" height="36" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-dasharray={wrong ? '4 3' : '0'} />
          <text x={panel.x + 45} y={panel.y + 81} text-anchor="middle" class="mono strong">A</text>
          <rect x={panel.x + 14} y={panel.y + 104} width="62" height="36" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={panel.x + 45} y={panel.y + 127} text-anchor="middle" class="mono strong">B</text>
          <text x={panel.x + 45} y={panel.y + 158} text-anchor="middle" class="tag">{overwritten ? t('B takes the space', 'B 占了这一格') : entered ? t('B entered after A', 'A 读完后 B 进入') : t('B waits outside', 'B 在格外等')}</text>

          <text x={panel.x + 175} y={panel.y + 48} text-anchor="middle" class="tag">{t('one space', '一格空间')}</text>
          <rect x={panel.x + 120} y={panel.y + 58} width="110" height="58" rx="8" fill={overwritten || entered ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={overwritten || entered ? 'var(--gen)' : 'var(--accent)'} />
          <text x={panel.x + 175} y={panel.y + 93} text-anchor="middle" class="mono strong">{overwritten || entered ? 'B' : 'A'}</text>
          <text x={panel.x + 175} y={panel.y + 135} text-anchor="middle" class="tag">{overwritten ? t('A was replaced', 'A 被盖掉') : entered ? t('B entered after A', 'A 读完后 B 进入') : readFinished ? t('A read finished ✓', 'A 读取完成 ✓') : t('A stays readable', 'A 保持可读')}</text>

          <rect x={panel.x + 94} y={panel.y + 169} width="162" height="38" rx="7" fill="white" stroke="var(--line)" />
          <text x={panel.x + 175} y={panel.y + 185} text-anchor="middle" class="tag strong">talker_ar</text>
          <text x={panel.x + 175} y={panel.y + 200} text-anchor="middle" class="tag">{overwritten ? t('wanted A · reads B', '要读 A · 却读到 B') : readFinished ? t('A finished · B may enter', 'A 读完 · B 才能进') : t('reading A', '正在读 A')}</text>
        {/each}
      {:else}
        {#each panels as panel, i}
          {@const wrong = i === 0}
          {@const overwritten = wrong && phase >= 1}
          {@const readFinished = !wrong && phase >= 2}
          {@const entered = !wrong && phase >= 3}
          <rect data-lifetime-panel={wrong ? 'wrong' : 'safe'} x={panel.x} y={panel.y} width={panel.w} height="78" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x={panel.x + 12} y={panel.y + 16} class="rowlabel">{wrong ? t(`REUSE NOW${overwritten ? ' · WRONG READ' : ''}`, `现在覆盖${overwritten ? ' · 读错' : ''}`) : panel.title}</text>
          <text x={panel.x + 12} y={panel.y + 34} class="tag">thinker</text>
          <rect x={panel.x + 12} y={panel.y + 41} width="30" height="22" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" stroke-dasharray={wrong ? '4 3' : '0'} />
          <text x={panel.x + 27} y={panel.y + 57} text-anchor="middle" class="mono strong">A</text>
          <rect x={panel.x + 48} y={panel.y + 41} width="30" height="22" rx="5" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={panel.x + 63} y={panel.y + 57} text-anchor="middle" class="mono strong">B</text>

          <text x={panel.x + 115} y={panel.y + 30} text-anchor="middle" class="tag">{t('one space', '一格空间')}</text>
          <rect x={panel.x + 88} y={panel.y + 33} width="54" height="26" rx="6" fill={overwritten || entered ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={overwritten || entered ? 'var(--gen)' : 'var(--accent)'} />
          <text x={panel.x + 115} y={panel.y + 51} text-anchor="middle" class="mono strong">{overwritten || entered ? 'B' : 'A'}</text>
          <text x={panel.x + 115} y={panel.y + 72} text-anchor="middle" class="tag">{overwritten ? t('B takes space', 'B 占了这格') : entered ? t('B entered', 'B 已进入') : t('B waits', 'B 等待')}</text>

          <rect x={panel.x + 156} y={panel.y + 33} width="100" height="26" rx="6" fill="white" stroke="var(--line)" />
          <text x={panel.x + 206} y={panel.y + 51} text-anchor="middle" class="tag strong">talker_ar</text>
          <text x={panel.x + 206} y={panel.y + 72} text-anchor="middle" class="tag">{overwritten ? t('wanted A → B', '要 A → 读到 B') : readFinished || entered ? t('A finished ✓', 'A 读完 ✓') : t('reading A', '正在读 A')}</text>
        {/each}
      {/if}
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('Safe reuse only; no specific transport or pool size.', '本图只讲何时能安全复用，不限定传输方式或池子大小。') : t('The diagram covers safe reuse, not a particular transport or pool size.', '本图只讲何时能安全复用，不限定传输方式或池子大小。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Next: finding A and knowing the read finished.', '下一步：读者怎样找到 A，发送方怎样知道它读完了？') : t('Next: how does the reader find A, and how does the owner know it finished?', '下一步：读者怎样找到 A，发送方怎样知道它读完了？')}</text>
      {:else if step === 1}
      <text x={phone ? 15 : 20} y="20" class="tag strong">DataRef = {phone ? t('a card for finding A', '找 A 的小卡片') : t('a small descriptor for finding a payload', '找数据的小卡片')}</text>
      <text x={phone ? 15 : 20} y={phone ? 42 : 45} class="tag">{phone ? t('Two stages · one DataRef each · SHM = shared memory', '两个 stage · 各一张 DataRef · SHM = 共享内存') : t('Two reader stages · one descriptor per stage · SHM = shared memory', '两个读取 stage · 每个 stage 一张卡片 · SHM = 共享内存')}</text>
      {#if !phone}
        <rect x="20" y="85" width="170" height="230" rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x="35" y="112" class="rowlabel">{t('SENDER BACKEND', '发送方后端')}</text>
        <rect x="42" y="140" width="126" height="82" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="105" y="174" text-anchor="middle" class="mono strong">{t('payload A', '数据 A')}</text>
        <text x="105" y="198" text-anchor="middle" class="tag">{t('tensor bytes', 'tensor 字节')}</text>
        <text x="105" y="255" text-anchor="middle" class="tag">{t('large data stays here', '大块数据留在这里')}</text>
        <text x="105" y="283" text-anchor="middle" class="tag">{t('same input for both sends', '两次发送用同一份输入')}</text>
        {#each fanout as item, i}
          {@const y = 60 + i * 150}
          <path d={`M190 185 L225 ${y + 65}`} stroke="var(--accent)" stroke-width="2" marker-end="url(#lifetime-arrow)" opacity={phase >= item.describe ? 1 : 0.15} />
          <rect data-fanout-ref={item.stage} x="225" y={y} width="230" height="130" rx="10" fill="white" stroke={phase >= item.describe ? 'var(--accent)' : 'var(--faint)'} stroke-width={phase >= item.describe ? 2 : 1} stroke-dasharray={phase >= item.describe ? '0' : '4 3'} />
          {#if phase >= item.describe}
            <text x="240" y={y + 18} class="mono strong">DataRef</text>
            <text x="240" y={y + 38} class="mono">object_id = {item.ref}</text>
            <text x="240" y={y + 58} class="mono">version = {LIFETIME_DATA_REF_WIRE_VERSION} · {t('format', '格式')}</text>
            <text x="240" y={y + 78} class="mono">transport = SHM</text>
            <text x="240" y={y + 98} class="mono">buffer = info + length</text>
            <text x="240" y={y + 119} class="tag">{t('info = find A · length = byte count', 'info = A 的位置 · length = 字节数')}</text>
          {:else}
            <text x="340" y={y + 55} text-anchor="middle" class="mono strong">DataRef · not built</text>
            <text x="340" y={y + 82} text-anchor="middle" class="tag">{t('no target key yet', '还没有 target 键')}</text>
          {/if}
          <path d={`M455 ${y + 65} H490`} stroke="var(--accent)" stroke-width="2" marker-end="url(#lifetime-arrow)" opacity={phase >= item.use ? 1 : 0.15} />
          <rect x="490" y={y} width="210" height="130" rx="10" fill="var(--bg)" stroke={phase >= item.use ? 'var(--accent)' : 'var(--line)'} />
          <text x="505" y={y + 27} class="rowlabel">{item.stage}</text>
          {#if phase >= item.use}
            <text x="595" y={y + 55} text-anchor="middle" class="tag strong">{t('FIELDS IN USE · NOT SENT', '使用字段 · 尚未发布')}</text>
            <text x="595" y={y + 81} text-anchor="middle" class="tag">{t('find A · choose SHM', '找到 A · 选择 SHM')}</text>
            <text x="595" y={y + 105} text-anchor="middle" class="tag">{t('use buffer info', '使用 buffer 信息')}</text>
          {:else}
            <text x="595" y={y + 72} text-anchor="middle" class="tag">{t('waiting for DataRef', '等待 DataRef')}</text>
          {/if}
        {/each}
      {:else}
        <rect x="15" y="48" width="270" height="22" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="27" y="63" class="tag">{t('SENDER · payload A · tensor bytes stay here', '发送方 · 数据 A · tensor 字节留在这里')}</text>
        {#each fanout as item, i}
          {@const y = 76 + i * 94}
          <rect data-fanout-ref={item.stage} x="15" y={y} width="270" height="84" rx="9" fill="white" stroke={phase >= item.describe ? 'var(--accent)' : 'var(--faint)'} stroke-width={phase >= item.describe ? 2 : 1} stroke-dasharray={phase >= item.describe ? '0' : '4 3'} />
          {#if phase >= item.describe}
            <text x="27" y={y + 14} class="mono strong">DataRef · {item.stage}</text>
            <text x="27" y={y + 27} class="mono">object_id = {item.ref}</text>
            <text x="27" y={y + 40} class="tag">version = {LIFETIME_DATA_REF_WIRE_VERSION} · {t('format', '格式')} · transport = SHM</text>
            <text x="27" y={y + 53} class="mono">buffer = info + length</text>
            <text x="27" y={y + 66} class="tag">{t('info = find A · length = byte count', 'info = A 的位置 · length = 字节数')}</text>
          {:else}
            <text x="27" y={y + 25} class="mono strong">DataRef · {item.stage} · not built</text>
            <text x="27" y={y + 46} class="tag">{t('no target key yet', '还没有 target 键')}</text>
          {/if}
          <text x="27" y={y + 79} class="tag strong">{phase >= item.use ? t('FIELDS IN USE · NOT SENT', '使用字段 · 尚未发布') : t('waiting', '等待中')}</text>
        {/each}
      {/if}
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('Target in object_id · no reader count or ACK state', 'object_id 带 target · 无读者计数或 ACK') : t('Each object_id names its target; DataRef has no reader count or ACK state.', '每个 object_id 都带 target；DataRef 没有读者计数或 ACK 状态。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Next: one pending per target', '下一步：每个 target 各留 pending') : t('Next: one pending record per target.', '下一步：每个 target 各留一张 pending 记录。')}</text>
      {:else if step === 2}
      <text x={phone ? 15 : 20} y="20" class="tag strong">pending = {phone ? t("one record per target · ACK = read receipt", '每 target 一张 pending · ACK = 读取回执') : t("sender's record waiting for an ACK · ACK = read receipt", '发送方等待 ACK 的记录 · ACK = 读取回执')}</text>
      <text x={phone ? 15 : 20} y="45" class="tag">{t('target = reader stage · two sequential sends · no global ACK', 'target = 读取 stage · 两次顺序发送 · 没有全局 ACK')}</text>
      {#if !phone}
        {#each fanout as item, i}
          {@const y = 65 + i * 155}
          {@const written = phase >= item.write}
          {@const registered = phase >= item.pending}
          {@const notified = phase >= item.notify}
          {@const watching = phase >= item.watch}
          {@const ready = phase >= item.ready}
          {@const acked = phase >= item.ack}
          <g data-fanout-lane={item.stage}>
          <rect x="20" y={y} width="680" height="135" rx="11" fill="white" stroke="var(--line)" />
          <text x="32" y={y + 18} class="rowlabel">TARGET {i + 1} · {item.stage}</text>
          <path d={`M177 ${y + 74} H190`} stroke="var(--accent)" stroke-width="2" marker-end="url(#lifetime-arrow)" opacity={registered ? 1 : 0.15} />
          <path d={`M355 ${y + 74} H368`} stroke="var(--accent)" stroke-width="2" marker-end="url(#lifetime-arrow)" opacity={notified ? 1 : 0.15} />
          <path d={`M513 ${y + 74} H526`} stroke="var(--accent)" stroke-width="2" marker-end="url(#lifetime-arrow)" opacity={watching ? 1 : 0.15} />

          <rect x="32" y={y + 28} width="145" height="92" rx="7" fill={written ? 'var(--accent-soft)' : 'var(--bg)'} stroke={written ? 'var(--accent)' : 'var(--line)'} />
          <text x="42" y={y + 47} class="rowlabel">1 · {t('WRITE', '写入')}</text>
          <text x="42" y={y + 69} class="tag strong">{written ? 'DataRef + RelayOperation' : 'write_payload()'}</text>
          <text x="42" y={y + 90} class="mono">{written ? item.ref : t('not returned', '尚未返回')}</text>
          <text x="42" y={y + 112} class="tag">{written ? (acked ? t('watcher can finish', 'watcher 可收尾') : t('write still open', '写入操作未完成')) : t('waiting for write', '等待写入')}</text>

          <rect x="190" y={y + 28} width="165" height="92" rx="7" fill={registered ? 'var(--accent-soft)' : 'var(--bg)'} stroke={registered ? 'var(--accent)' : 'var(--line)'} />
          <text x="200" y={y + 47} class="rowlabel">2 · {t('REMEMBER', '登记')}</text>
          <text x="200" y={y + 69} class="mono strong">{registered ? 'pending' : 'pending · none'}</text>
          <text x="200" y={y + 90} class="mono">{registered ? item.ref : t('no target key', '没有 target 键')}</text>
          <text data-fanout-ack={item.stage} x="200" y={y + 112} class="tag strong">{registered ? (acked ? 'ack = done ✓' : 'ack = waiting') : 'ack · no future'}</text>

          <rect x="368" y={y + 28} width="145" height="92" rx="7" fill={notified ? 'var(--accent-soft)' : 'var(--bg)'} stroke={notified ? 'var(--accent)' : 'var(--line)'} />
          <text x="378" y={y + 47} class="rowlabel">3 · {t('NOTIFY', '通知')}</text>
          <text x="378" y={y + 69} class="mono strong">DataReady</text>
          <text x="378" y={y + 90} class="tag">{notified ? t('sent to this target', '发给这个 target') : t('not sent', '尚未发送')}</text>
          <text x="378" y={y + 112} class="tag">{t('notice ≠ read', '通知 ≠ 已读取')}</text>

          <rect x="526" y={y + 28} width="162" height="92" rx="7" fill={ready ? 'var(--accent-soft)' : 'var(--bg)'} stroke={watching ? 'var(--accent)' : 'var(--line)'} />
          <text x="536" y={y + 47} class="rowlabel">4 · {t('WATCH', '等待')}</text>
          <text x="536" y={y + 69} class="mono">{watching ? 'watch_pending' : t('not started', '尚未启动')}</text>
          <text x="536" y={y + 90} class="tag strong">{ready ? 'job.ready ✓' : 'job.ready · waiting'}</text>
          <text x="536" y={y + 112} class="tag">{ready ? t('send_payload returns', 'send_payload 返回') : t('publication waits', '发布等待中')}</text>
          </g>
        {/each}
        <rect x="20" y="375" width="680" height="55" rx="8" fill="white" stroke="var(--line)" />
        <text x="360" y="398" text-anchor="middle" class="tag strong">{phase >= 12 ? '2/2 target ACKs → both operation chains can finish' : phase >= 11 ? 'talker_ar ACK ✓ · code2wav still waits' : 'Each ACK will match its own target key'}</text>
        <text x="360" y="420" text-anchor="middle" class="tag">{phase >= 12 ? t('No global ACK · pending records stay until Step 5', '没有全局 ACK · pending 到第 5 步才清理') : t('An ACK advances only its own watcher · no read is implied by job.ready', 'ACK 只推进自己的 watcher · job.ready 不表示已读取')}</text>
      {:else}
        {#each fanout as item, i}
          {@const y = 55 + i * 115}
          {@const written = phase >= item.write}
          {@const registered = phase >= item.pending}
          {@const notified = phase >= item.notify}
          {@const watching = phase >= item.watch}
          {@const ready = phase >= item.ready}
          {@const acked = phase >= item.ack}
          <g data-fanout-lane={item.stage}>
          <rect x="15" y={y} width="270" height="105" rx="10" fill="white" stroke="var(--line)" />
          <text x="27" y={y + 17} class="rowlabel">TARGET {i + 1} · {item.stage}</text>
          <text x="27" y={y + 36} class="tag strong">1 {written ? 'DataRef + RelayOperation' : 'write_payload()'}</text>
          {#if written}<text x="273" y={y + 36} text-anchor="end" class="tag">{acked ? t('watcher can finish', 'watcher 可收尾') : t('write still open', '写入操作未完成')}</text>{/if}
          <text data-fanout-ack={item.stage} x="27" y={y + 55} class="tag">2 {registered ? `PENDING(${item.ref}) · ${acked ? 'ack = done ✓' : 'ack = waiting'}` : 'PENDING · no record'}</text>
          <text x="27" y={y + 74} class="tag strong">3 {!notified ? 'DataReady · not sent' : watching ? 'DataReady ✓ → watch_pending' : t('DataReady ✓ · notice ≠ read', 'DataReady ✓ · 通知 ≠ 已读取')}</text>
          <text x="27" y={y + 93} class="tag">4 {ready ? t('job.ready ✓ · send_payload returns', 'job.ready ✓ · send_payload 返回') : watching ? 'job.ready · waiting' : t('watcher · not started', 'watcher · 尚未启动')}</text>
          </g>
        {/each}
        <rect x="15" y="295" width="270" height="50" rx="8" fill="white" stroke="var(--line)" />
        <text x="150" y="315" text-anchor="middle" class="tag strong">{phase >= 12 ? '2/2 target ACKs ✓' : phase >= 11 ? 'talker_ar ACK ✓ · code2wav waits' : t('Each ACK matches its own target', '每个 ACK 只认自己的 target')}</text>
        <text x="150" y="338" text-anchor="middle" class="tag">{phase >= 12 ? t('Both chains can finish · no global ACK', '两条链都能收尾 · 没有全局 ACK') : t('Only that target\'s watcher advances', '只推进对应 target 的 watcher')}</text>
      {/if}
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('Each key names a target · no global ACK', '每个键都带 target · 没有全局 ACK') : t('Each pending key names its target; each ACK matches only that key.', '每个 pending 键都带 target；每个 ACK 只匹配自己的键。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t("Next: talker_ar's read produces its ACK", '下一步：talker_ar 读完回 ACK') : t("Next: how the talker_ar receiver's read produces its ACK.", '下一步：talker_ar 接收方怎样读完并回 ACK。')}</text>
      {:else if step === 3}
      <text x={phone ? 15 : 20} y="20" class="tag strong">ACK = {t('receipt: the data-plane read has finished', '回执：数据平面已经读完')}</text>
      <text x={phone ? 15 : 20} y="45" class="tag">{phone ? t('SHM: copy → close handle + unlink name → ACK', 'SHM：复制 → 关句柄 + 移除名字 → ACK') : t('SHM receiver: parse → copy → close handle + unlink name → rebuild → ACK', 'SHM 接收方：解析 → 复制 → 关句柄 + 移除名字 → 还原 → ACK')}</text>
      {#if !phone}
        <path d="M170 180 H192" stroke="var(--accent)" stroke-width="2" marker-end="url(#lifetime-arrow)" opacity={phase >= 1 ? 1 : 0.25} />
        <path d="M345 180 H367" stroke="var(--accent)" stroke-width="2" marker-end="url(#lifetime-arrow)" opacity={phase >= 5 ? 1 : 0.25} />
        <path d="M520 180 H542" stroke="var(--accent)" stroke-width="2" marker-end="url(#lifetime-arrow)" opacity={phase >= 6 ? 1 : 0.25} />
        <rect x="20" y="80" width="150" height="220" rx="11" fill="var(--bg)" stroke="var(--line)" />
        <text x="32" y="108" class="rowlabel">1 · {t('PARSE', '解析')}</text>
        <text x="95" y="145" text-anchor="middle" class="mono strong">DataRef(A→talker_ar)</text>
        <text x="95" y="181" text-anchor="middle" class="mono">SHM</text>
        <text x="95" y="211" text-anchor="middle" class="mono">buffer.info</text>
        <text x="95" y="258" text-anchor="middle" class="tag">{t('choose the relay', '选择 relay')}</text>

        <g opacity={phase >= 1 ? 1 : 0.25}>
          <rect x="195" y="80" width="150" height="220" rx="11" fill="var(--bg)" stroke={phase >= 1 && phase <= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 1 && phase <= 4 ? 2 : 1} />
          <text x="207" y="108" class="rowlabel">2 · GET</text>
          <text x="270" y="128" text-anchor="middle" class="mono strong">get_async</text>
          <text x="270" y="147" text-anchor="middle" class="mono">→ ShmGetOperation</text>
          <rect x="215" y="154" width="110" height="28" rx="6" fill={phase >= 3 ? 'var(--bg)' : 'var(--accent-soft)'} stroke={phase >= 3 ? 'var(--faint)' : 'var(--accent)'} stroke-dasharray={phase >= 3 ? '4 3' : '0'} />
          <text x="270" y="173" text-anchor="middle" class="mono">{phase >= 3 ? 'SHM A · unlinked' : 'SHM block A'}</text>
          <rect x="215" y="188" width="110" height="42" rx="6" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="270" y="205" text-anchor="middle" class="mono">uint8[length]</text>
          <text x="270" y="223" text-anchor="middle" class="tag strong">{phase < 2 ? t('empty', '等待复制') : t('copy ✓', '复制完成 ✓')}</text>
          <text x="270" y="241" text-anchor="middle" class="tag" opacity={phase >= 2 ? 1 : 0.25}>await wait_for_completion</text>
          <text x="270" y="257" text-anchor="middle" class="tag" opacity={phase >= 3 ? 1 : 0.25}>{t('finally: close + unlink', 'finally：close + unlink')}</text>
          <text x="270" y="274" text-anchor="middle" class="tag strong">{phase >= 3 ? t('handle closed ✓', '句柄已关闭 ✓') : t('handle open', '句柄未关闭')}</text>
          <text x="270" y="292" text-anchor="middle" class="tag">{phase >= 4 ? t('buffer returns ✓', '接收空间返回 ✓') : t('buffer not returned', '接收空间未返回')}</text>
        </g>

        <g data-rebuild="panel" opacity={phase >= 5 ? 1 : 0.25}>
          <rect x="370" y="80" width="150" height="220" rx="11" fill="var(--bg)" stroke={phase === 5 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 5 ? 2 : 1} />
          <text x="382" y="108" class="rowlabel">3 · {t('REBUILD', '还原')}</text>
          <text x="445" y="134" text-anchor="middle" class="mono strong">DataRef.header</text>
          <text x="445" y="153" text-anchor="middle" class="tag">{t('request + data structure', '请求 + 非 tensor 结构')}</text>
          <text x="445" y="184" text-anchor="middle" class="mono strong">{t('copy + TensorMeta', '副本 + TensorMeta')}</text>
          <text x="445" y="201" text-anchor="middle" class="tag">shape · dtype</text>
          <text x="445" y="216" text-anchor="middle" class="tag">device · offset</text>
          <rect x="390" y="229" width="110" height="40" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="445" y="254" text-anchor="middle" class="mono strong">header + tensors</text>
          <text x="445" y="291" text-anchor="middle" class="tag">{t('join → payload A', '合成 → 数据 A')}</text>
        </g>

        <g opacity={phase >= 6 ? 1 : 0.25}>
          <rect x="545" y="80" width="155" height="220" rx="11" fill="white" stroke="var(--accent)" stroke-width="2" />
          <text x="557" y="108" class="rowlabel">4 · ACK</text>
          <text x="622" y="143" text-anchor="middle" class="mono strong">object_id = A→talker_ar</text>
          <text x="622" y="175" text-anchor="middle" class="mono">{phase >= 6 ? 'success = true' : 'success · waiting'}</text>
          <text x="622" y="211" text-anchor="middle" class="tag strong">{phase >= 6 ? t('read finished ✓', '读取完成 ✓') : t('not acknowledged yet', '尚未回 ACK')}</text>
          <line x1="565" y1="229" x2="680" y2="229" stroke="var(--line)" />
          <text x="622" y="257" text-anchor="middle" class="tag">{phase >= 6 ? t('then → scheduler', '然后 → scheduler') : t('scheduler waits', 'scheduler 等待')}</text>
        </g>

        <rect x="20" y="318" width="680" height="30" rx="7" fill="white" stroke="var(--line)" />
        <text x="360" y="338" text-anchor="middle" class="tag strong">{t('ACK → sender first · header + copied tensors → payload A → input handler', '先 ACK 回发送方 · header + 副本还原的 tensor → 数据 A → input handler')}</text>
      {:else}
        <path d="M150 166 V186" stroke="var(--accent)" stroke-width="2" marker-end="url(#lifetime-arrow)" opacity={phase >= 1 ? 1 : 0.25} />
        <path d="M150 371 V391" stroke="var(--accent)" stroke-width="2" marker-end="url(#lifetime-arrow)" opacity={phase >= 5 ? 1 : 0.25} />
        <path d="M150 491 V511" stroke="var(--accent)" stroke-width="2" marker-end="url(#lifetime-arrow)" opacity={phase >= 6 ? 1 : 0.25} />
        <rect x="15" y="66" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x="30" y="90" class="rowlabel">1 · {t('PARSE', '解析')} · DataRef(A→talker_ar)</text>
        <text x="150" y="121" text-anchor="middle" class="mono">SHM · buffer.info</text>
        <text x="150" y="148" text-anchor="middle" class="tag">{t('choose the relay', '选择 relay')}</text>

        <g opacity={phase >= 1 ? 1 : 0.25}>
          <rect x="15" y="186" width="270" height="185" rx="10" fill="var(--bg)" stroke={phase >= 1 && phase <= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 1 && phase <= 4 ? 2 : 1} />
          <text x="30" y="210" class="rowlabel">2 · GET · get_async</text>
          <text x="150" y="228" text-anchor="middle" class="mono">→ ShmGetOperation</text>
          <rect x="40" y="236" width="220" height="24" rx="5" fill={phase >= 3 ? 'var(--bg)' : 'var(--accent-soft)'} stroke={phase >= 3 ? 'var(--faint)' : 'var(--accent)'} stroke-dasharray={phase >= 3 ? '4 3' : '0'} />
          <text x="150" y="253" text-anchor="middle" class="mono">{phase >= 3 ? 'SHM A · unlinked' : 'SHM block A'}</text>
          <rect x="40" y="263" width="220" height="34" rx="5" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="150" y="279" text-anchor="middle" class="mono">uint8[length]</text>
          <text x="150" y="293" text-anchor="middle" class="tag strong">{phase < 2 ? t('empty', '等待复制') : t('copy ✓', '复制完成 ✓')}</text>
          <text x="150" y="313" text-anchor="middle" class="tag" opacity={phase >= 2 ? 1 : 0.25}>await wait_for_completion</text>
          <text x="150" y="329" text-anchor="middle" class="tag" opacity={phase >= 3 ? 1 : 0.25}>{t('finally: close + unlink', 'finally：close + unlink')}</text>
          <text x="150" y="346" text-anchor="middle" class="tag strong">{phase >= 3 ? t('handle closed ✓', '句柄已关闭 ✓') : t('handle open · name linked', '句柄未关 · 名字仍在')}</text>
          <text x="150" y="364" text-anchor="middle" class="tag">{phase >= 4 ? t('buffer returns ✓', '接收空间返回 ✓') : t('buffer not returned', '接收空间未返回')}</text>
        </g>

        <g data-rebuild="panel" opacity={phase >= 5 ? 1 : 0.25}>
          <rect x="15" y="391" width="270" height="104" rx="10" fill="var(--bg)" stroke={phase === 5 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 5 ? 2 : 1} />
          <text x="30" y="415" class="rowlabel">3 · {t('REBUILD', '还原')}</text>
          <text x="150" y="436" text-anchor="middle" class="tag">{t('DataRef.header → request + data structure', 'DataRef.header → 请求 + 非 tensor 结构')}</text>
          <text x="150" y="455" text-anchor="middle" class="tag">{t('copy + TensorMeta', '副本 + TensorMeta')}</text>
          <text x="150" y="473" text-anchor="middle" class="tag">shape · dtype · device · offset</text>
          <text x="150" y="487" text-anchor="middle" class="mono strong">{t('join → payload A', '合成 → 数据 A')}</text>
        </g>

        <g opacity={phase >= 6 ? 1 : 0.25}>
          <rect x="15" y="511" width="270" height="115" rx="10" fill="white" stroke="var(--accent)" stroke-width="2" />
          <text x="30" y="535" class="rowlabel">4 · ACK · object_id = A→talker_ar</text>
          <text x="150" y="566" text-anchor="middle" class="mono">{phase >= 6 ? 'success = true' : 'success · waiting'}</text>
          <text x="150" y="594" text-anchor="middle" class="tag strong">{phase >= 6 ? t('read finished ✓', '读取完成 ✓') : t('not acknowledged yet', '尚未回 ACK')}</text>
          <text x="150" y="616" text-anchor="middle" class="tag">{phase >= 6 ? t('then → scheduler', '然后 → scheduler') : t('scheduler waits', 'scheduler 等待')}</text>
        </g>
      {/if}
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('Tensor bytes use the copy, not the unlinked name.', 'tensor 字节用副本，不再读已移除的名字。') : t('Tensor bytes come from the copy, not the unlinked block name.', 'tensor 字节来自复制后的接收空间，不再读已移除的共享块名字。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Next: return a sender write permit, then clear pending.', '下一步：发送方归还写入名额，再删除 pending。') : t('Next: the sender returns a write permit, then removes pending[A→talker_ar].', '下一步：发送方归还写入名额，再删除 pending[A→talker_ar]。')}</text>
      {:else if step === 4}
      <text x={phone ? 15 : 20} y="20" class="tag strong">{phone ? t('ACK → finish SHM put → return permit → clear pending', 'ACK → SHM put 收尾 → 归还名额 → 删除 pending') : t('Normal SHM sender path: ACK → finish put → return permit → clear pending', 'SHM 发送方正常路径：ACK → put 收尾 → 归还名额 → 删除 pending')}</text>
      <text x={phone ? 15 : 20} y="45" class="tag">{t('Example: sem = 2 write permits · this put holds 1', '示例：sem = 2 个写入名额 · 本次 put 占 1 个')}</text>
      {#if !phone}
        <path d="M225 180 H252" stroke="var(--accent)" stroke-width="2" marker-end="url(#lifetime-arrow)" opacity={phase >= 2 ? 1 : 0.25} />
        <path d="M462 180 H490" stroke="var(--accent)" stroke-width="2" marker-end="url(#lifetime-arrow)" opacity={phase >= 5 ? 1 : 0.25} />
        <rect x="20" y="80" width="205" height="220" rx="12" fill="white" stroke="var(--accent)" stroke-width="2" />
        <text x="35" y="108" class="rowlabel">1 · {t('MATCH', '匹配')} · ack_transfer</text>
        <text x="122" y="142" text-anchor="middle" class="mono strong">DataAck(A→talker_ar)</text>
        <text x="122" y="174" text-anchor="middle" class="mono">success = true</text>
        <path d="M122 191 V215" stroke="var(--accent)" stroke-width="2" marker-end="url(#lifetime-arrow)" />
        <rect x="43" y="222" width="159" height="46" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="122" y="250" text-anchor="middle" class="tag">pending[A→talker_ar] found</text>
        <text x="122" y="290" text-anchor="middle" class="mono">{phase >= 1 ? 'pending.ack.set_result ✓' : 'pending.ack · waiting'}</text>

        <g opacity={phase >= 2 ? 1 : 0.25}>
          <rect x="257" y="80" width="205" height="220" rx="12" fill="var(--bg)" stroke={phase >= 2 && phase <= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 2 && phase <= 4 ? 2 : 1} />
          <text x="272" y="108" class="rowlabel">2 · {t('FINISH', '收尾')}</text>
          <text x="360" y="132" text-anchor="middle" class="mono strong">watch_pending</text>
          <rect x="279" y="142" width="161" height="44" rx="7" fill="white" stroke={phase >= 2 ? 'var(--accent)' : 'var(--faint)'} />
          <text x="360" y="159" text-anchor="middle" class="mono">mark_receiver_done</text>
          <text x="360" y="177" text-anchor="middle" class="tag strong">{phase >= 2 ? t('receiver: done ✓', '接收方：已读完 ✓') : t('receiver: reading', '接收方：正在读')}</text>
          <path d="M360 186 V192" stroke="var(--accent)" stroke-width="2" marker-end="url(#lifetime-arrow)" opacity={phase >= 3 ? 1 : 0.25} />
          <rect x="279" y="198" width="161" height="92" rx="7" fill="white" stroke={phase >= 3 ? 'var(--accent)' : 'var(--faint)'} />
          <text x="360" y="216" text-anchor="middle" class="mono" opacity={phase >= 3 ? 1 : 0.25}>wait_for_completion</text>
          <rect x="289" y="226" width="141" height="54" rx="6" fill={phase >= 4 ? 'var(--accent-soft)' : 'white'} stroke={phase >= 4 ? 'var(--accent)' : 'var(--faint)'} />
          <text x="360" y="248" text-anchor="middle" class="mono strong">{phase >= 4 ? 'finally: sem.release' : 'waiting…'}</text>
          <text x="360" y="270" text-anchor="middle" class="tag strong">{phase >= 4 ? t('free permits = 2 ✓', '空闲名额 = 2 ✓') : t('free permits = 1', '空闲名额 = 1')}</text>
        </g>

        <g opacity={phase >= 5 ? 1 : 0.25}>
          <rect x="495" y="80" width="205" height="220" rx="12" fill="var(--bg)" stroke={phase === 5 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 5 ? 2 : 1} />
          <text x="510" y="108" class="rowlabel">3 · {t('CLEAR', '清除记录')}</text>
          <rect x="518" y="127" width="159" height="52" rx="7" fill="white" stroke="var(--faint)" stroke-dasharray={phase >= 5 ? '4 3' : '0'} />
          <text x="597" y="158" text-anchor="middle" class="mono">{phase >= 5 ? 'pending: no key' : 'pending[key] · waiting'}</text>
          <text x="597" y="211" text-anchor="middle" class="mono strong">{phase >= 5 ? 'pending.pop(key) ✓' : 'pending.pop · waiting'}</text>
          <text x="597" y="250" text-anchor="middle" class="tag">{t('only the record is removed', '这里只删除记录')}</text>
        </g>

        <rect x="20" y="320" width="680" height="30" rx="7" fill="white" stroke="var(--line)" />
        <text x="360" y="340" text-anchor="middle" class="tag strong">wait_for_completion · finally: sem.release → pending.pop(A→talker_ar)</text>
      {:else}
        <path d="M150 190 V215" stroke="var(--accent)" stroke-width="2" marker-end="url(#lifetime-arrow)" opacity={phase >= 2 ? 1 : 0.25} />
        <path d="M150 375 V395" stroke="var(--accent)" stroke-width="2" marker-end="url(#lifetime-arrow)" opacity={phase >= 5 ? 1 : 0.25} />
        <rect x="15" y="70" width="270" height="120" rx="10" fill="white" stroke="var(--accent)" stroke-width="2" />
        <text x="30" y="94" class="rowlabel">1 · {t('MATCH', '匹配')} · ack_transfer</text>
        <text x="150" y="120" text-anchor="middle" class="tag">DataAck(A→talker_ar) · success = true</text>
        <rect x="40" y="130" width="220" height="30" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="150" y="150" text-anchor="middle" class="tag">pending[A→talker_ar] found</text>
        <text x="150" y="181" text-anchor="middle" class="mono">{phase >= 1 ? 'pending.ack.set_result ✓' : 'pending.ack · waiting'}</text>

        <g opacity={phase >= 2 ? 1 : 0.25}>
          <rect x="15" y="220" width="270" height="155" rx="10" fill="var(--bg)" stroke={phase >= 2 && phase <= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 2 && phase <= 4 ? 2 : 1} />
          <text x="30" y="244" class="rowlabel">2 · {t('FINISH', '收尾')} · watch_pending</text>
          <text x="150" y="263" text-anchor="middle" class="mono">mark_receiver_done</text>
          <text x="150" y="280" text-anchor="middle" class="tag strong">{phase >= 2 ? t('receiver: done ✓', '接收方：已读完 ✓') : t('receiver: reading', '接收方：正在读')}</text>
          <rect x="40" y="289" width="220" height="74" rx="6" fill="white" stroke={phase >= 3 ? 'var(--accent)' : 'var(--faint)'} />
          <text x="150" y="307" text-anchor="middle" class="mono" opacity={phase >= 3 ? 1 : 0.25}>wait_for_completion</text>
          <rect x="50" y="314" width="200" height="41" rx="5" fill={phase >= 4 ? 'var(--accent-soft)' : 'white'} stroke={phase >= 4 ? 'var(--accent)' : 'var(--faint)'} />
          <text x="150" y="330" text-anchor="middle" class="mono strong">{phase >= 4 ? 'finally: sem.release' : 'waiting…'}</text>
          <text x="150" y="348" text-anchor="middle" class="tag strong">{phase >= 4 ? t('free permits = 2 ✓', '空闲名额 = 2 ✓') : t('free permits = 1', '空闲名额 = 1')}</text>
        </g>

        <g opacity={phase >= 5 ? 1 : 0.25}>
          <rect x="15" y="395" width="270" height="100" rx="10" fill="var(--bg)" stroke={phase === 5 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 5 ? 2 : 1} />
          <text x="30" y="419" class="rowlabel">3 · {t('CLEAR', '清除记录')}</text>
          <rect x="40" y="437" width="220" height="32" rx="6" fill="white" stroke="var(--faint)" stroke-dasharray={phase >= 5 ? '4 3' : '0'} />
          <text x="150" y="458" text-anchor="middle" class="mono">{phase >= 5 ? 'pending: no key' : 'pending[key] · waiting'}</text>
          <text x="150" y="487" text-anchor="middle" class="mono strong">{phase >= 5 ? 'pending.pop(key) ✓' : 'pending.pop · waiting'}</text>
        </g>

        <rect x="15" y="515" width="270" height="55" rx="7" fill="white" stroke="var(--line)" />
        <text x="150" y="539" text-anchor="middle" class="tag strong">finally: sem.release → pending.pop(A→talker_ar)</text>
        <text x="150" y="560" text-anchor="middle" class="tag">{t('inside wait_for_completion', '在 wait_for_completion 内部')}</text>
      {/if}
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('SHM normal path; other relays use their own operations.', 'SHM 正常路径；其他 relay 用自己的 operation。') : t('This is SHM completion; other relays keep their own resource semantics.', '本图是 SHM 完成路径；其他 relay 保留各自的资源语义。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Next: what changes when the ACK reports failure?', '下一步：ACK 报告失败时，清理会怎样变化？')}</text>
      {:else if step === 5}
      <text x={phone ? 15 : 20} y="20" class="tag strong">terminal ACK = {phone ? t('final reply', '最后回复') : t("receiver's final answer · success or failure", '接收方最后回复 · 成功或失败都算')}</text>
      {#if phase >= 1}
        <rect data-legend="failure" x={phone ? 15 : 20} y="33" width="10" height="10" rx="2" fill="var(--eos-soft)" stroke="var(--eos)" />
        <text x={phone ? 31 : 36} y="42" class="tag">{t('failure', '失败')}</text>
      {/if}
      {#if phase >= 8}
        <rect data-legend="retained" x={phone ? 78 : 90} y="33" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={phone ? 94 : 106} y="42" class="tag">{t('retained resources', '保留的资源')}</text>
      {/if}
      <text x={phone ? 185 : 215} y="42" class="tag">{phone ? t('new: F/K/T', '新例：F/K/T') : t(`new: ${FAILURE_SHM_REF} + ${FAILURE_KV_REF} + ${FAILURE_KV_ACK_REF}`, `新例：${FAILURE_SHM_REF} + ${FAILURE_KV_REF} + ${FAILURE_KV_ACK_REF}`)}</text>

      {#if !phone}
        <rect x="20" y="65" width="680" height="170" rx="12" fill="var(--bg)" stroke={phase >= 1 ? 'var(--eos)' : 'var(--line)'} />
        <text x="35" y="90" class="rowlabel">SHM · {t('FAILED READ REPLY', '读取失败回复')}</text>
        <text x="35" y="113" class="tag">retain = false · E = {t('read error', '读取错误')} · sem = {LIFETIME_SHM_WRITE_PERMITS}, {t('held 1', '占 1')}</text>

        <g data-failure="ack">
          <rect x="35" y="130" width="180" height="85" rx="8" fill={phase >= 1 ? 'var(--eos-soft)' : 'white'} stroke={phase >= 1 ? 'var(--eos)' : 'var(--line)'} />
          <text x="48" y="151" class="rowlabel">1 · ACK</text>
          <text x="48" y="174" class="mono">{phase >= 1 ? `DataAck(${FAILURE_SHM_REF})` : `DataAck(${FAILURE_SHM_REF}) · waiting`}</text>
          <text x="48" y="195" class="mono">{phase >= 1 ? 'success = false' : 'receiver_terminal = false'}</text>
          {#if phase >= 1}<text x="48" y="211" class="tag">receiver_terminal = true</text>{/if}
        </g>

        <g data-failure="operation">
          <rect x="235" y="130" width="220" height="85" rx="8" fill={phase >= 2 ? 'var(--eos-soft)' : 'white'} stroke={phase >= 2 ? 'var(--eos)' : 'var(--line)'} />
          <text x="248" y="151" class="rowlabel">2 · SHM PUT</text>
          <text x="248" y="174" class="mono">{phase >= 2 ? 'mark_receiver_failed(E)' : 'SHM put · waiting'}</text>
          <text x="248" y="195" class="mono">{phase >= 3 ? 'unlink_if_present' : phase >= 2 ? t('receiver marked failed', '接收方标记失败') : `SHM block ${FAILURE_SHM_REF} · linked`}</text>
          <text x="248" y="211" class="tag">{phase >= 4 ? 'finally: sem.release' : phase >= 3 ? `SHM block ${FAILURE_SHM_REF} · unlinked` : 'free permits = 1'}</text>
        </g>

        <g data-failure="record">
          <rect x="475" y="130" width="210" height="85" rx="8" fill="white" stroke="var(--line)" />
          <text x="488" y="151" class="rowlabel">3 · SENDER RECORD</text>
          <text x="488" y="174" class="mono">{phase >= 4 ? `${LIFETIME_SHM_FREE_PERMITS_BEFORE} + 1 = ${LIFETIME_SHM_FREE_PERMITS_AFTER} free` : `free permits = ${LIFETIME_SHM_FREE_PERMITS_BEFORE}`}</text>
          <text x="488" y="195" class="mono">{phase >= 5 ? `pending.pop(${FAILURE_SHM_REF}) ✓` : `pending[${FAILURE_SHM_REF}] · waiting`}</text>
          <text x="488" y="211" class="tag">{phase >= 5 ? t('pending removed · permit returned', 'pending 已删除 · 名额已归还') : t('record still held', '记录仍保留')}</text>
        </g>

        <g opacity={phase >= 6 ? 1 : 0.22}>
          <rect x="20" y="255" width="680" height="215" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="35" y="280" class="rowlabel">KV · {t('TWO INDEPENDENT RUNS · ONLY THE EVENT DIFFERS', '两个独立例 · 只有失败事件不同')}</text>
          <text x="35" y="303" class="tag">retain_pending_on_failure = true · {t('lease = KV resource reservation', 'lease = KV 资源预留')}</text>

          <g data-kv-case="local" data-state={phase >= 8 ? 'retained' : phase >= 7 ? 'local-error' : 'waiting'}>
            <rect x="35" y="318" width="315" height="140" rx="8" fill={phase >= 8 ? 'var(--gen-soft)' : phase >= 7 ? 'var(--eos-soft)' : 'white'} stroke={phase >= 8 ? 'var(--gen)' : phase >= 7 ? 'var(--eos)' : 'var(--line)'} />
            <text x="48" y="338" class="rowlabel">{t('LOCAL ERROR', '本地出错')} · {FAILURE_KV_REF}</text>
            <text data-kv-event x="48" y="361" class="mono">{phase >= 7 ? t('local error E · no ACK', '本地错误 E · 没有 ACK') : t('local error · waiting', '本地错误 · 等待')}</text>
            <text data-kv-terminal x="48" y="379" class="mono">receiver_terminal = false</text>
            <text data-kv-guard x="48" y="397" class="tag strong">{phase >= 7 ? 'guard: true && !false = true' : t('guard · waiting for the event', '保留条件 · 等待事件')}</text>
            <text data-kv-pending x="48" y="415" class="mono">{phase >= 8 ? `pending map: no ${FAILURE_KV_REF}` : `pending[${FAILURE_KV_REF}]`}</text>
            <text data-kv-retained x="48" y="433" class="mono">{phase >= 8 ? `retained: [${FAILURE_KV_REF}] · ${LIFETIME_KV_RETAINED_COUNT}` : 'retained: empty'}</text>
            <text data-kv-lease x="48" y="451" class="tag strong">{phase >= 8 ? t('lease held until process exits', '租约保留到进程退出') : t('lease held', '租约仍持有')}</text>
          </g>

          <g data-kv-case="terminal" data-state={phase >= 10 ? 'released' : phase >= 9 ? 'terminal-ack' : 'waiting'}>
            <rect x="370" y="318" width="315" height="140" rx="8" fill={phase >= 9 ? 'var(--eos-soft)' : 'white'} stroke={phase >= 9 ? 'var(--eos)' : 'var(--line)'} />
            <text x="383" y="338" class="rowlabel">{t('FAILED TERMINAL ACK', '失败终态 ACK')} · {FAILURE_KV_ACK_REF}</text>
            <text data-kv-event x="383" y="361" class="mono">{phase >= 9 ? `DataAck(${FAILURE_KV_ACK_REF})` : `DataAck(${FAILURE_KV_ACK_REF}) · waiting`}</text>
            <text data-kv-terminal x="383" y="379" class="mono">{phase >= 9 ? 'success=false · receiver_terminal=true' : 'receiver_terminal = false'}</text>
            <text data-kv-guard x="383" y="397" class="tag strong">{phase >= 9 ? 'guard: true && !true = false' : t('guard · waiting for the event', '保留条件 · 等待事件')}</text>
            <text data-kv-pending x="383" y="415" class="mono">{phase >= 10 ? `pending.pop(${FAILURE_KV_ACK_REF}) ✓` : `pending[${FAILURE_KV_ACK_REF}]`}</text>
            <text data-kv-retained x="383" y="433" class="mono">retained: empty</text>
            <text data-kv-lease x="383" y="451" class="tag strong">{phase >= 10 ? 'lease.release() ✓' : t('lease held', '租约仍持有')}</text>
          </g>
        </g>
      {:else}
        {#if phase <= 5}
          <rect x="15" y="50" width="270" height="230" rx="11" fill="var(--bg)" stroke={phase >= 1 ? 'var(--eos)' : 'var(--line)'} />
          <text x="28" y="72" class="rowlabel">SHM · {t('FAILED READ REPLY', '读取失败回复')}</text>
          <text x="28" y="94" class="tag">retain = false · E = {t('read error', '读取错误')} · sem = {LIFETIME_SHM_WRITE_PERMITS}, {t('held 1', '占 1')}</text>
          <g data-failure="ack">
            <rect x="30" y="105" width="240" height="45" rx="7" fill={phase >= 1 ? 'var(--eos-soft)' : 'white'} stroke={phase >= 1 ? 'var(--eos)' : 'var(--line)'} />
            <text x="42" y="120" class="rowlabel">1 · ACK</text>
            <text x="42" y="135" class="tag">{phase >= 1 ? `DataAck(${FAILURE_SHM_REF}) · success = false` : `DataAck(${FAILURE_SHM_REF}) · waiting`}</text>
            <text x="42" y="148" class="tag">receiver_terminal = {phase >= 1 ? 'true' : 'false'}</text>
          </g>
          <g data-failure="operation">
            <rect x="30" y="158" width="240" height="57" rx="7" fill={phase >= 2 ? 'var(--eos-soft)' : 'white'} stroke={phase >= 2 ? 'var(--eos)' : 'var(--line)'} />
            <text x="42" y="173" class="rowlabel">2 · SHM PUT</text>
            <text x="42" y="188" class="tag">{phase >= 2 ? 'mark_receiver_failed(E)' : 'SHM put · waiting'}</text>
            <text x="42" y="201" class="tag">{phase >= 3 ? 'unlink_if_present' : phase >= 2 ? t('receiver marked failed', '接收方标记失败') : `SHM block ${FAILURE_SHM_REF} · linked`}</text>
            <text x="42" y="214" class="tag">{phase >= 4 ? 'finally: sem.release' : phase >= 3 ? `SHM block ${FAILURE_SHM_REF} · unlinked` : 'free permits = 1'}</text>
          </g>
          <g data-failure="record">
            <rect x="30" y="223" width="240" height="52" rx="7" fill="white" stroke="var(--line)" />
            <text x="42" y="238" class="rowlabel">3 · SENDER RECORD</text>
            <text x="42" y="253" class="tag">{phase >= 4 ? `${LIFETIME_SHM_FREE_PERMITS_BEFORE} + 1 = ${LIFETIME_SHM_FREE_PERMITS_AFTER} free` : `free permits = ${LIFETIME_SHM_FREE_PERMITS_BEFORE}`}</text>
            <text x="42" y="268" class="tag">{phase >= 5 ? `pending.pop(${FAILURE_SHM_REF}) ✓` : `pending[${FAILURE_SHM_REF}] · waiting`}</text>
          </g>
        {:else}
          <g data-failure="record">
            <rect x="15" y="50" width="270" height="42" rx="8" fill="var(--eos-soft)" stroke="var(--eos)" />
            <text x="28" y="64" class="rowlabel">SHM · {t('FAILED ACK → CLEANED UP', '失败 ACK → 已清理')}</text>
            <text x="28" y="78" class="tag">mark_receiver_failed(E) → unlink_if_present</text>
            <text x="28" y="90" class="tag">sem.release → pending.pop(F→talker_ar) ✓</text>
          </g>
          <text x="20" y="102" class="tag">{t('KV · same retain = true · only the event differs', 'KV · 都 retain = true · 只有失败事件不同')}</text>
          <g data-kv-case="local" data-state={phase >= 8 ? 'retained' : phase >= 7 ? 'local-error' : 'waiting'}>
            <rect x="15" y="110" width="270" height="82" rx="8" fill={phase >= 8 ? 'var(--gen-soft)' : phase >= 7 ? 'var(--eos-soft)' : 'white'} stroke={phase >= 8 ? 'var(--gen)' : phase >= 7 ? 'var(--eos)' : 'var(--line)'} />
            <text x="28" y="122" class="rowlabel">{t('LOCAL ERROR', '本地出错')} · {FAILURE_KV_REF}</text>
            <text data-kv-event x="28" y="135" class="tag">{phase >= 7 ? t('local error E · no ACK', '本地错误 E · 没有 ACK') : t('local error · waiting', '本地错误 · 等待')}</text>
            <text data-kv-terminal x="28" y="148" class="tag">receiver_terminal = false</text>
            <text data-kv-guard x="28" y="161" class="tag strong">{phase >= 7 ? 'guard: true && !false = true' : t('guard · waiting', '保留条件 · 等待')}</text>
            <text data-kv-pending x="28" y="174" class="tag">{phase >= 8 ? 'map: no K → retained: [K] · 1' : `pending[${FAILURE_KV_REF}] · retained: empty`}</text>
            <text data-kv-lease x="28" y="187" class="tag strong">{phase >= 8 ? t('lease held until process exits', '租约保留到进程退出') : t('lease held', '租约仍持有')}</text>
          </g>
          <g data-kv-case="terminal" data-state={phase >= 10 ? 'released' : phase >= 9 ? 'terminal-ack' : 'waiting'}>
            <rect x="15" y="199" width="270" height="82" rx="8" fill={phase >= 9 ? 'var(--eos-soft)' : 'white'} stroke={phase >= 9 ? 'var(--eos)' : 'var(--line)'} />
            <text x="28" y="211" class="rowlabel">{t('FAILED TERMINAL ACK', '失败终态 ACK')} · {FAILURE_KV_ACK_REF}</text>
            <text data-kv-event x="28" y="224" class="tag">{phase >= 9 ? `DataAck(${FAILURE_KV_ACK_REF}) · success=false` : `DataAck(${FAILURE_KV_ACK_REF}) · waiting`}</text>
            <text data-kv-terminal x="28" y="237" class="tag">receiver_terminal = {phase >= 9 ? 'true' : 'false'}</text>
            <text data-kv-guard x="28" y="250" class="tag strong">{phase >= 9 ? 'guard: true && !true = false' : t('guard · waiting', '保留条件 · 等待')}</text>
            <text data-kv-pending x="28" y="263" class="tag">{phase >= 10 ? 'pending.pop(T) ✓ · retained: empty' : `pending[${FAILURE_KV_ACK_REF}] · retained: empty`}</text>
            <text data-kv-lease x="28" y="276" class="tag strong">{phase >= 10 ? 'lease.release() ✓' : t('lease held', '租约仍持有')}</text>
          </g>
        {/if}
      {/if}
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('Constructed runs · no real transfer ran.', '独立构造例 · 未跑真实传输。') : t('Constructed independent runs; no real transfer or process failure ran.', '独立构造例，未运行真实传输或进程故障。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Next: what happens when no ACK arrives?', '下一步：一直没有 ACK 会怎样？')}</text>
      {:else}
      <text x={phone ? 15 : 20} y="20" class="tag strong">{phone ? t('no ACK → 30 s timeout', '没有 ACK → 30 秒超时') : t('no ACK → wait_for(..., timeout = 30 s)', '没有 ACK → wait_for(..., timeout = 30 s)')}</text>
      <rect x={phone ? 15 : 20} y="33" width="10" height="10" rx="2" fill="var(--eos-soft)" stroke="var(--eos)" />
      <text x={phone ? 31 : 36} y="42" class="tag">{t('timeout', '超时')}</text>
      <rect x={phone ? 78 : 90} y="33" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 94 : 106} y="42" class="tag">{t('retained resources', '保留的资源')}</text>
      <text x={phone ? 185 : 215} y="42" class="tag">{phone ? t('same F/K', '同一 F/K') : t('same F/K · independent no-ACK runs', '同一 F/K · 独立无 ACK 例')}</text>

      {#if !phone}
        <rect x="20" y="65" width="680" height="170" rx="12" fill="var(--bg)" stroke={phase >= 1 && phase <= 5 ? 'var(--eos)' : 'var(--line)'} />
        <text x="35" y="90" class="rowlabel">SHM · {t('NO ACK · ORDINARY CLEANUP', '没有 ACK · 普通清理')}</text>
        <text x="35" y="113" class="tag">retain = false · sem = {LIFETIME_SHM_WRITE_PERMITS}, {t('held 1', '占 1')} · receiver_terminal = false</text>

        <g data-timeout="shm-ack">
          <rect x="35" y="130" width="180" height="85" rx="8" fill={phase >= 1 ? 'var(--eos-soft)' : 'white'} stroke={phase >= 1 ? 'var(--eos)' : 'var(--line)'} />
          <text x="48" y="151" class="rowlabel">1 · {t('ACK WAIT', '等待 ACK')}</text>
          <text x="48" y="174" class="mono">{phase >= 1 ? 'TimeoutError' : 'wait_for(pending.ack)'}</text>
          <text x="48" y="195" class="mono">{phase >= 1 ? `T = ${LIFETIME_ACK_TIMEOUT_SECONDS} s` : 'ACK · no reply'}</text>
          <text x="48" y="211" class="tag">receiver_terminal = false</text>
        </g>

        <g data-timeout="shm-operation">
          <rect x="235" y="130" width="220" height="85" rx="8" fill={phase >= 2 ? 'var(--eos-soft)' : 'white'} stroke={phase >= 2 ? 'var(--eos)' : 'var(--line)'} />
          <text x="248" y="151" class="rowlabel">2 · SHM PUT</text>
          <text x="248" y="174" class="mono">{phase >= 2 ? 'mark_receiver_failed(E)' : 'SHM put · waiting'}</text>
          <text x="248" y="195" class="mono">{phase >= 3 ? 'unlink_if_present' : phase >= 2 ? t('receiver marked failed', '接收方标记失败') : `SHM block ${FAILURE_SHM_REF} · linked`}</text>
          <text x="248" y="211" class="tag">{phase >= 4 ? 'finally: sem.release' : phase >= 3 ? `SHM block ${FAILURE_SHM_REF} · unlinked` : 'free permits = 1'}</text>
        </g>

        <g data-timeout="shm-record">
          <rect x="475" y="130" width="210" height="85" rx="8" fill="white" stroke="var(--line)" />
          <text x="488" y="151" class="rowlabel">3 · SENDER RECORD</text>
          <text x="488" y="174" class="mono">{phase >= 4 ? `${LIFETIME_SHM_FREE_PERMITS_BEFORE} + 1 = ${LIFETIME_SHM_FREE_PERMITS_AFTER} free` : `free permits = ${LIFETIME_SHM_FREE_PERMITS_BEFORE}`}</text>
          <text x="488" y="195" class="mono">{phase >= 5 ? `pending.pop(${FAILURE_SHM_REF}) ✓` : `pending[${FAILURE_SHM_REF}] · waiting`}</text>
          <text x="488" y="211" class="tag">{phase >= 5 ? t('pending removed · permit returned', 'pending 已删除 · 名额已归还') : t('record still held', '记录仍保留')}</text>
        </g>

        <g opacity={phase >= 6 ? 1 : 0.22}>
          <rect x="20" y="255" width="680" height="170" rx="12" fill="var(--bg)" stroke={phase >= 7 ? 'var(--gen)' : 'var(--line)'} />
          <text x="35" y="280" class="rowlabel">KV · {t('SEPARATE NO-ACK EXAMPLE', '另一个没有 ACK 的例子')}</text>
          <text x="35" y="303" class="tag">{t('retain = keep on local failure · lease = KV resource reservation', 'retain = 本地失败时保留 · lease = KV 资源预留')}</text>

          <g data-timeout="kv-pending">
            <rect x="35" y="318" width="190" height="87" rx="8" fill="white" stroke="var(--line)" />
            <text x="48" y="339" class="rowlabel">1 · PENDING</text>
            <text x="48" y="362" class="mono">{phase >= 7 ? `pending map: no ${FAILURE_KV_REF}` : `pending[${FAILURE_KV_REF}]`}</text>
            <text x="48" y="383" class="tag">retain_pending_on_failure = true</text>
            <text x="48" y="400" class="tag">{phase >= 7 ? t('active map is empty', '活动表已清空') : t('lease held', '租约仍持有')}</text>
          </g>

          <g data-timeout="kv-ack">
            <rect x="245" y="318" width="190" height="87" rx="8" fill={phase >= 6 ? 'var(--eos-soft)' : 'white'} stroke={phase >= 6 ? 'var(--eos)' : 'var(--line)'} />
            <text x="258" y="339" class="rowlabel">2 · {t('ACK WAIT', '等待 ACK')}</text>
            <text x="258" y="362" class="mono">{phase >= 6 ? 'TimeoutError' : 'wait_for(pending.ack)'}</text>
            <text x="258" y="383" class="mono">receiver_terminal = false</text>
            <text x="258" y="400" class="tag">{phase >= 6 ? t('no terminal ACK', '没有终态 ACK') : t('waiting', '等待中')}</text>
          </g>

          <g data-timeout="kv-retained">
            <rect x="455" y="318" width="230" height="87" rx="8" fill={phase >= 7 ? 'var(--gen-soft)' : 'white'} stroke={phase >= 7 ? 'var(--gen)' : 'var(--line)'} />
            <text x="468" y="339" class="rowlabel">3 · {t('RETAINED = KEPT PENDING', '保留 = 留下的 pending')}</text>
            <text x="468" y="362" class="mono">{phase >= 7 ? `retained list: [${FAILURE_KV_REF}] · ${LIFETIME_KV_RETAINED_COUNT}` : 'retained list: empty'}</text>
            <text x="468" y="383" class="tag">{phase >= 7 ? t('no terminal ACK · transfer not resumed', '无终态 ACK · 传输不重跑') : t('nothing retained yet', '还没有保留项')}</text>
            <text x="468" y="400" class="tag">{phase >= 7 ? t('lease held until process exits', '租约保留到进程退出') : t('no early release', '不能提前释放')}</text>
          </g>
        </g>
      {:else}
        {#if phase <= 5}
          <g data-timeout="shm-ack">
            <rect x="15" y="50" width="270" height="105" rx="11" fill={phase >= 1 ? 'var(--eos-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--eos)' : 'var(--line)'} />
            <text x="28" y="70" class="rowlabel">SHM · {t('NO ACK', '没有 ACK')}</text>
            <text x="28" y="90" class="tag">{phase >= 1 ? `TimeoutError · T = ${LIFETIME_ACK_TIMEOUT_SECONDS} s` : 'wait_for(pending.ack)'}</text>
            <text x="28" y="108" class="tag">{phase >= 4 ? 'finally: sem.release' : phase >= 3 ? 'unlink_if_present' : phase >= 2 ? 'mark_receiver_failed(E)' : 'SHM put · waiting'}</text>
            <text x="28" y="126" class="tag">{phase >= 5 ? `pending.pop(${FAILURE_SHM_REF}) ✓` : phase >= 4 ? `${LIFETIME_SHM_FREE_PERMITS_BEFORE} + 1 = ${LIFETIME_SHM_FREE_PERMITS_AFTER} free` : phase >= 3 ? `SHM block ${FAILURE_SHM_REF} · unlinked · free = 1` : `SHM block ${FAILURE_SHM_REF} · linked · free = 1`}</text>
            <text x="28" y="144" class="tag">receiver_terminal = false · retain = false</text>
          </g>
        {:else if phase === 6}
          <g data-timeout="kv-ack">
            <rect x="15" y="50" width="270" height="105" rx="11" fill="var(--eos-soft)" stroke="var(--eos)" />
            <text x="28" y="70" class="rowlabel">KV · {t('NO ACK', '没有 ACK')}</text>
            <text x="28" y="90" class="tag">TimeoutError</text>
            <text x="28" y="108" class="tag">retain_pending_on_failure = true</text>
            <text x="28" y="126" class="tag">receiver_terminal = false</text>
            <text x="28" y="144" class="tag">{`pending[${FAILURE_KV_REF}] · retained list: empty`}</text>
          </g>
        {:else}
          <g data-timeout="shm-record">
            <rect x="15" y="50" width="270" height="105" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="28" y="70" class="rowlabel">SHM · {t('CLEANED UP', '已清理')}</text>
            <text x="28" y="90" class="tag">TimeoutError → mark_receiver_failed(E)</text>
            <text x="28" y="108" class="tag">unlink_if_present → finally: sem.release</text>
            <text x="28" y="126" class="tag">{LIFETIME_SHM_FREE_PERMITS_BEFORE} + 1 = {LIFETIME_SHM_FREE_PERMITS_AFTER} free → {`pending.pop(${FAILURE_SHM_REF}) ✓`}</text>
            <text x="28" y="144" class="tag">{t('pending removed · permit returned', 'pending 已删除 · 名额已归还')}</text>
          </g>
          <g data-timeout="kv-retained">
            <rect x="15" y="160" width="270" height="90" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="28" y="180" class="rowlabel">KV · {t('RETAINED', '已保留')}</text>
            <text x="28" y="198" class="tag">TimeoutError · receiver_terminal = false</text>
            <text x="28" y="214" class="tag">retain_pending_on_failure = true</text>
            <text x="28" y="230" class="tag">{`map: no K → retained: [${FAILURE_KV_REF}] · ${LIFETIME_KV_RETAINED_COUNT}`}</text>
            <text x="28" y="246" class="tag">{t('lease held · transfer not resumed', '租约保留 · 传输不重跑')}</text>
          </g>
        {/if}
      {/if}
      <text x={W / 2} y={H - 30} text-anchor="middle" class="footnote">{phone ? t('Default 30 s per wait · constructed; no timer ran.', '默认每次等待 30 秒 · 构造例，未跑计时器。') : t('Pinned default: 30 s per wait, not one shared budget. Constructed examples; no timer ran.', '固定源码默认每次等待 30 秒，不是共用总预算。构造例，未跑计时器。')}</text>
      <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Next: when can ready requests share one weight read?', '下一章：就绪请求何时共用一次权重读取？') : t("Next: A's retained transfer is not ready work; when can ready requests share one weight read?", '下一章：A 留下的传输不是就绪工作；就绪请求何时共用一次权重读取？')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>
