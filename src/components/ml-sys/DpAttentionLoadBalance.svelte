<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { DP_BALANCE as D } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: "Eight real rows become 24 rows in each GPU's gather buffer. Sixteen cells are padding.",
    captionZh: '8 行真数据进入每卡 24 行收集缓冲区。16 行是补格。',
    title: 'Uneven local work creates padding', titleZh: '各卡工作不均，补格变多',
    mobileTitle: 'Uneven work → padding', mobileTitleZh: '工作不均 → 补格',
    foot: 'Constructed rows · buffer counts, not network traffic or elapsed time.',
    footZh: '构造行数 · 只算缓冲区，不是网络流量或耗时。',
    mobileFoot: 'Constructed buffers · traffic and time unmeasured.', mobileFootZh: '构造缓冲区 · 流量与耗时不测。',
    phaseCount: 6, desktopH: 630, phoneH: 920,
  }, {
    caption: 'Round robin sends A, B and C to ranks 0, 1 and 2. Rank 3 receives no request.',
    captionZh: 'round robin 把 A、B、C 分给 rank 0、1、2。rank 3 没收到请求。',
    title: 'Round robin sends, then advances', titleZh: 'round robin 先发一个，再前进一格',
    mobileTitle: 'Send · advance · wrap', mobileTitleZh: '发送 · 前进 · 回绕',
    foot: 'Implemented round_robin_scheduler · request sizes are constructed.',
    footZh: '已实现 round_robin_scheduler · 请求大小为构造值。',
    mobileFoot: 'Implemented round robin · constructed request sizes.', mobileFootZh: '已实现 round robin · 构造请求大小。',
    phaseCount: 5, desktopH: 600, phoneH: 850,
  }, {
    caption: 'A separate batch of four two-row requests needs no padding. The uneven batch needs sixteen.',
    captionZh: '另一批四个请求各有 2 行，不用补格。不均匀批次要补 16 行。',
    title: 'Same row total, less padding', titleZh: '总行数相同，补格更少',
    mobileTitle: 'Same total · less padding', mobileTitleZh: '同总数 · 少补格',
    foot: 'Separate constructed batch · no request migration or throughput measurement.',
    footZh: '另一批构造请求 · 不迁移请求，也不测吞吐。',
    mobileFoot: 'Separate batch · no migration or speed claim.', mobileFootZh: '另一批请求 · 不迁移，不断言速度。',
    phaseCount: 4, desktopH: 540, phoneH: 780,
  }, {
    caption: 'A tokenized request goes to one worker. Other control messages go to every worker.',
    captionZh: 'tokenized 请求只进一个 worker。其他控制消息发给所有 worker。',
    title: 'One request, or a broadcast', titleZh: '一个请求，或一次广播',
    mobileTitle: 'One destination · all destinations', mobileTitleZh: '一个去处 · 全部去处',
    foot: 'Control-message types are not named; only their pinned branch is shown.',
    footZh: '不点名控制消息类型，只展示固定源码中的分支。',
    mobileFoot: 'Unnamed control type · pinned branch only.', mobileFootZh: '不点名类型 · 只画固定分支。',
    phaseCount: 4, desktopH: 600, phoneH: 850,
  }, {
    caption: 'SHORTEST_QUEUE exists in the enum, but its first request raises NotImplementedError.',
    captionZh: 'SHORTEST_QUEUE 虽在枚举里，首个请求就抛出 NotImplementedError。',
    title: 'A named option that is not implemented', titleZh: '有名字，但没有实现的选项',
    mobileTitle: 'Named · not implemented', mobileTitleZh: '有名字 · 未实现',
    foot: 'Pinned source only · no shortest-queue behavior inferred.',
    footZh: '只依据固定源码 · 不推测 shortest-queue 行为。',
    mobileFoot: 'Pinned failure branch · no inferred queue behavior.', mobileFootZh: '固定失败分支 · 不推测队列行为。',
    phaseCount: 6, desktopH: 650, phoneH: 1020,
  }, {
    caption: 'Round robin is implemented; shortest-queue routing is not. A separate even batch would remove sixteen padding rows here.',
    captionZh: 'round robin 已实现，shortest-queue 路由未实现。另一批均匀请求在本例会少 16 行补格。',
    title: 'Choose by implementation and batch shape', titleZh: '看实现状态，也看批次形状',
    mobileTitle: 'Implementation · batch shape', mobileTitleZh: '实现状态 · 批次形状',
    foot: 'Constructed summary · no throughput or production recommendation.',
    footZh: '构造总结 · 不测吞吐，也不给生产配置建议。',
    mobileFoot: 'Constructed summary · no speed or production claim.', mobileFootZh: '构造总结 · 不断言速度或生产建议。',
    phaseCount: 6, desktopH: 650, phoneH: 1450,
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
  const repeats = (index: number) => ![2, 4, 5].includes(index);
  $effect(() => {
    const count = steps[step].phaseCount;
    const repeating = repeats(step);
    phase = 0;
    if (reduceMotion) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      timers.length = 0;
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      if (repeating) {
        const ms = count * PHASE_MS + REST_MS;
        timers.push(setTimeout(run, ms));
        nextLap(ms);
      }
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const cur = $derived(steps[step]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  const rowPosition = (rank: number) => phone
    ? { x: 18 + (rank % 2) * 140, y: 140 + Math.floor(rank / 2) * 320, w: 124, h: 280 }
    : { x: 25 + rank * 172, y: 140, w: 150, h: 310 };
  const requestNames = ['A', 'B', 'C'];
  const rrWorkerPosition = (rank: number) => phone
    ? { x: 18 + (rank % 2) * 140, y: 500 + Math.floor(rank / 2) * 120, w: 124, h: 100 }
    : { x: 390, y: 150 + rank * 82, w: 290, h: 64 };
  const comparePosition = (even: boolean) => phone
    ? { x: 18, y: even ? 440 : 140, w: 264, h: 260 }
    : { x: even ? 370 : 30, y: 140, w: 320, h: 300 };
  const messageWorkerPosition = (rank: number) => phone
    ? { x: 18 + (rank % 2) * 140, y: 490 + Math.floor(rank / 2) * 130, w: 124, h: 110 }
    : { x: 25 + rank * 172, y: 360, w: 150, h: 120 };
  const failureCards = [
    { title: 'CONFIG', titleZh: '配置', body: 'load_balance_method', bodyZh: 'load_balance_method', body2: '= SHORTEST_QUEUE', body2Zh: '= SHORTEST_QUEUE' },
    { title: 'METHOD LOOKUP', titleZh: '方法查找', body: 'dispatching =', bodyZh: 'dispatching =', body2: 'shortest_queue_scheduler', body2Zh: 'shortest_queue_scheduler' },
    { title: 'FIRST REQUEST', titleZh: '首个请求', body: 'TokenizedGenerateReqInput', bodyZh: 'TokenizedGenerateReqInput', body2: 'arrives at event_loop', body2Zh: '到达 event_loop' },
    { title: 'FUNCTION BODY', titleZh: '函数体', body: 'raise NotImplementedError()', bodyZh: 'raise NotImplementedError()', body2: 'no worker send', body2Zh: '没有发送给 worker' },
    { title: 'RUNNER CATCH', titleZh: 'runner 捕获', body: 'except Exception', bodyZh: 'except Exception', body2: 'logger.error → kill_parent_process', body2Zh: 'logger.error → kill_parent_process' },
  ];
  const failureCardPosition = (i: number) => phone
    ? { x: 18, y: 130 + i * 120, w: 264, h: 100 }
    : { x: 35, y: 130 + i * 88, w: 440, h: 72 };
  const closePosition = (panel: 'batch' | 'dispatch' | 'message') => {
    if (phone) return {
      batch: { x: 18, y: 120, w: 264, h: 400 },
      dispatch: { x: 18, y: 540, w: 264, h: 400 },
      message: { x: 18, y: 960, w: 264, h: 400 },
    }[panel];
    return {
      batch: { x: 25, y: 130, w: 210, h: 400 },
      dispatch: { x: 255, y: 130, w: 210, h: 400 },
      message: { x: 485, y: 130, w: 210, h: 400 },
    }[panel];
  };
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion && repeats(step)}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 30} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
        <text x={phone ? 18 : 30} y="58" class="label">{t('New constructed example · four DP workers', '新构造例 · 四个 DP worker')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{t('gather buffer = received rows before shared TP work', '收集缓冲区 = 共享 TP 计算前收到的行')}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('real activation row', '真激活行')} <tspan fill="var(--muted)">■</tspan> {t('padding', '补格')}</text>
        {#each D.unevenRows as count, rank}
          {@const p = rowPosition(rank)}
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x={p.x + 12} y={p.y + 28} class="small strong">rank {rank}</text>
          <text data-local-count={rank} x={p.x + 12} y={p.y + 52} class="tiny" opacity={phase >= rank + 1 ? 1 : 0}>{count} {count === 1 ? t('real row', '行真数据') : t('real rows', '行真数据')}{count === 0 ? t(' · idle', ' · 空闲') : ''}</text>
          {#each Array(D.unevenMax) as _, i}
            {@const real = i < count}
            {@const visible = real ? phase >= rank + 1 : phase >= 5}
            <rect data-row-cell={`${rank}-${i}`} x={p.x + 12} y={p.y + 68 + i * 36} width={p.w - 24} height="27" rx="5" fill={visible ? real ? 'var(--accent-soft)' : 'var(--panel)' : 'var(--bg)'} stroke={visible && real ? 'var(--accent)' : 'var(--line)'} opacity={visible ? 1 : 0.35} />
            <text x={p.x + 22} y={p.y + 87 + i * 36} class="tiny" opacity={visible ? 1 : 0}>{real ? t('real', '真') : 'pad'}</text>
          {/each}
          
        {/each}
        <g opacity={phase >= 5 ? 1 : 0} class="reveal">
          <text x={W / 2} y={phone ? 790 : 500} text-anchor="middle" class="result">max(6,1,1,0) = 6 · 4 × 6 = {D.unevenBufferRows}</text>
          <text x={W / 2} y={phone ? 830 : 540} text-anchor="middle" class="small">{t('rows in each GPU’s gather buffer', '每张 GPU 的收集缓冲区行数')}</text>
          <text data-padding-total x={W / 2} y={phone ? 872 : 580} text-anchor="middle" class="result">24 − 8 = {D.unevenPaddingRows} {t('padding rows', '行补格')}</text>
        </g>
      {/if}
      {#if step === 1}
        <text x={phone ? 18 : 30} y="58" class="label">{t('round robin = send to the next rank, then wrap to 0', 'round robin = 发给下一个 rank，再回绕到 0')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{t('A, B and C bring 6, 1 and 1 prompt positions', 'A、B、C 分别带来 6、1、1 个 prompt 位置')}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('assigned request and its local rows', '已分配请求及其本地行')}</text>
        <text data-rr-counter x={phone ? 282 : 690} y="114" text-anchor="end" class="tiny strong">counter = {Math.min(phase, 3)}</text>
        {#each D.requestRows as count, i}
          {@const y = phone ? 140 + i * 100 : 150 + i * 100}
          <rect x={phone ? 18 : 35} {y} width={phone ? 264 : 310} height={phone ? 82 : 76} rx="10" fill={phase > i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase > i ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? 32 : 52} y={y + 27} class="small strong">{requestNames[i]} · {count} {count === 1 ? t('row', '行') : t('rows', '行')}</text>
          <text data-rr-request={i} x={phone ? 32 : 52} y={y + 55} class="tiny">{phase > i ? `→ rank ${i}` : t('waiting', '等待')}</text>
        {/each}
        {#each D.unevenRows as count, rank}
          {@const p = rrWorkerPosition(rank)}
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="10" fill={phase > rank ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase > rank ? 'var(--accent)' : 'var(--line)'} />
          <text x={p.x + 12} y={p.y + 26} class="small strong">rank {rank}</text>
          <text data-rr-worker={rank} x={p.x + 12} y={p.y + (phone ? 60 : 45)} class="tiny">{phase > rank ? `${count} ${count === 1 ? t('row', '行') : t('rows', '行')}${count === 0 ? t(' · idle', ' · 空闲') : ''}` : t('no assignment yet', '尚未分配')}</text>
        {/each}
        <text x={W / 2} y={phone ? 790 : 550} text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>local rows = [6,1,1,0]</text>
      {/if}
      {#if step === 2}
        <text x={phone ? 18 : 30} y="58" class="label">{t('Two constructed batches · no request migration', '两批构造请求 · 不迁移请求')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{t('8 rows in each batch · same 24-row scale', '两批各 8 行 · 共用 24 行刻度')}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('real rows', '真数据行')} <tspan fill="var(--muted)">■</tspan> {t('padding', '补格')}</text>
        {#each [false, true] as even}
          {@const p = comparePosition(even)}
          {@const rows = even ? D.evenRows : D.unevenRows}
          {@const maxRows = even ? D.evenMax : D.unevenMax}
          {@const bufferRows = even ? D.evenBufferRows : D.unevenBufferRows}
          {@const padRows = even ? D.evenPaddingRows : D.unevenPaddingRows}
          {@const visible = phase >= (even ? 2 : 1)}
          {@const barMax = phone ? 220 : 260}
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x={p.x + 20} y={p.y + 28} class="small strong">{even ? t('SEPARATE EVEN BATCH', '另一批：均匀') : t('UNEVEN · STEP 2', '不均匀 · 第 2 步')}</text>
          <text x={p.x + 20} y={p.y + 56} class="tiny">local = [{rows.join(',')}] · max = {maxRows}</text>
          <text x={p.x + 20} y={p.y + 84} class="tiny">{t('each local tensor pads to max', '每份本地张量补到最大值')}</text>
          <rect data-compare-track={even ? 'even' : 'uneven'} x={p.x + 20} y={p.y + 120} width={barMax * bufferRows / D.unevenBufferRows} height="34" rx="6" fill="var(--panel)" stroke="var(--line)" />
          <g opacity={visible ? 1 : 0} class="reveal">
            <rect data-compare-valid={even ? 'even' : 'uneven'} x={p.x + 20} y={p.y + 120} width={barMax * D.validRows / D.unevenBufferRows} height="34" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            {#if padRows > 0}
              <rect data-compare-padding={even ? 'even' : 'uneven'} x={p.x + 20 + barMax * D.validRows / D.unevenBufferRows} y={p.y + 120} width={barMax * padRows / D.unevenBufferRows} height="34" fill="var(--panel)" stroke="var(--muted)" />
            {/if}
            <text x={p.x + 20} y={p.y + 184} class="result">{bufferRows} {t('rows per GPU', '行 / 每卡')}</text>
            <text data-compare-label={even ? 'even' : 'uneven'} x={p.x + 20} y={p.y + 216} class="tiny">8 real + {padRows} pad</text>
            <text x={p.x + 20} y={p.y + 244} class="tiny">{even ? t('four different 2-row requests', '另一批四个 2 行请求') : t('A, B and C stay whole', 'A、B、C 不拆分')}</text>
          </g>
        {/each}
        <text x={W / 2} y={phone ? 736 : 490} text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0}>24 − 8 = 16 {t('fewer buffered rows per GPU', '每卡少缓冲的行数')}</text>
      {/if}
      {#if step === 3}
        <text x={phone ? 18 : 30} y="58" class="label">{t('After A, B and C · counter = 3 · D is a new request', 'A、B、C 之后 · counter = 3 · D 是新请求')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{t('D brings 2 prompt positions · no request migration', 'D 带来 2 个 prompt 位置 · 不迁移请求')}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> D <tspan fill="var(--gen)">■</tspan> CTRL · {t('delivery destinations', '送达去处')}</text>
        <text data-message-counter x={phone ? 282 : 690} y="114" text-anchor="end" class="tiny strong">counter = {phase >= 1 ? 0 : 3}</text>
        <rect x={phone ? 18 : 40} y={phone ? 140 : 150} width={phone ? 264 : 300} height="120" rx="11" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 34 : 58} y={phone ? 168 : 178} class="small strong">D · TokenizedGenerateReqInput</text>
        <text x={phone ? 34 : 58} y={phone ? 196 : 206} class="tiny">2 prompt positions</text>
        <text data-request-destination x={phone ? 34 : 58} y={phone ? 230 : 240} class="tiny strong">{phase >= 1 ? t('→ rank 3 only · counter wraps to 0', '只到 rank 3 · counter 回绕到 0') : t('waiting to dispatch', '等待分配')}</text>
        <rect x={phone ? 18 : 380} y={phone ? 290 : 150} width={phone ? 264 : 300} height="120" rx="11" fill={phase >= 2 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} />
        <text x={phone ? 34 : 398} y={phone ? 318 : 178} class="small strong">CTRL · {t('other message type', '其他消息类型')}</text>
        <text x={phone ? 34 : 398} y={phone ? 346 : 206} class="tiny">{t('not a tokenized request', '不是 tokenized 请求')}</text>
        <text data-control-destination x={phone ? 34 : 398} y={phone ? 380 : 240} class="tiny strong">{phase >= 2 ? t('→ ranks 0, 1, 2, 3', '发到 rank 0、1、2、3') : t('waiting for its branch', '等待进入分支')}</text>
        {#each D.unevenRows as count, rank}
          {@const p = messageWorkerPosition(rank)}
          {@const newCount = count + (rank === 3 && phase >= 1 ? 2 : 0)}
          <rect x={p.x} y={p.y} width={p.w} height={p.h} rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--gen)' : phase >= 1 && rank === 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x={p.x + 12} y={p.y + 26} class="small strong">rank {rank}</text>
          <text data-message-worker={rank} x={p.x + 12} y={p.y + 52} class="tiny">{newCount} {newCount === 1 ? t('row', '行') : t('rows', '行')}</text>
          {#if phase >= 1 && rank === 3}<text x={p.x + 12} y={p.y + 78} class="tiny" fill="var(--accent)">D ✓</text>{/if}
          {#if phase >= 2}<text x={p.x + 12} y={p.y + 102} class="tiny" fill="var(--gen)">CTRL ✓</text>{/if}
        {/each}
        <text x={W / 2} y={phone ? 790 : 540} text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0}>{t('request: 1 destination · control: 4 destinations', '请求：1 个去处 · 控制消息：4 个去处')}</text>
      {/if}
      {#if step === 4}
        <text x={phone ? 18 : 30} y="58" class="label">{t('SHORTEST_QUEUE is a name in LoadBalanceMethod', 'SHORTEST_QUEUE 是 LoadBalanceMethod 里的名字')}</text>
        <text x={phone ? 18 : 30} y="86" class="small">{phone ? t('enum + lookup only select the function', '枚举和查找只选函数') : t('enum + lookup select a function; they do not implement it', '枚举和查找只选择函数，并不实现函数')}</text>
        <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--eos)">■</tspan> {t('error raised by the selected function', '选中函数抛出的错误')}</text>
        {#each failureCards as card, i}
          {@const p = failureCardPosition(i)}
          <g opacity={phase >= i ? 1 : 0} class="reveal">
            <rect data-failure-card={i} x={p.x} y={p.y} width={p.w} height={p.h} rx="10" fill={i === 3 ? 'var(--eos-soft)' : 'var(--bg)'} stroke={i === 3 ? 'var(--eos)' : 'var(--line)'} />
            <text x={p.x + 14} y={p.y + 25} class="small strong">{t(card.title, card.titleZh)}</text>
            <text x={p.x + 14} y={p.y + (phone ? 52 : 47)} class="tiny">{t(card.body, card.bodyZh)}</text>
            <text x={p.x + 14} y={p.y + (phone ? 78 : 65)} class="tiny">{t(card.body2, card.body2Zh)}</text>
          </g>
        {/each}
        <text x={phone ? 18 : 510} y={phone ? 730 : 150} class="small strong" opacity={phase >= 5 ? 1 : 0}>{t('workers · requests received', 'worker · 已收到请求')}</text>
        {#each D.unevenRows as _, rank}
          {@const x = phone ? 18 + (rank % 2) * 140 : 510}
          {@const y = phone ? 760 + Math.floor(rank / 2) * 100 : 180 + rank * 90}
          <g opacity={phase >= 5 ? 1 : 0} class="reveal">
            <rect data-shortest-worker={rank} {x} {y} width={phone ? 124 : 175} height={phone ? 80 : 70} rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x={x + 12} y={y + 28} class="small strong">rank {rank}</text>
            <text x={x + 12} y={y + 54} class="tiny">0 {t('received', '已收到')}</text>
          </g>
        {/each}
        <text x={W / 2} y={phone ? 970 : 600} text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>{t('request not sent · no queue-length choice happened', '请求未发送 · 没有发生队长选择')}</text>
      {/if}
      {#if step === 5}
        {@const batch = closePosition('batch')}
        {@const dispatch = closePosition('dispatch')}
        {@const message = closePosition('message')}
        <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('Two batches · buffers before D', '两批请求 · D 前缓冲区') : t('Closing map · two constructed batches · buffers before D', '收尾地图 · 两批构造请求 · 缓冲区在 D 之前')}</text>
        <text x={phone ? 18 : 30} y="86" class="small"><tspan fill="var(--accent)">■</tspan> {t('real rows or implemented delivery', '真数据或已送达')} <tspan fill="var(--eos)">■</tspan> {t('error', '错误')}</text>

        <rect x={batch.x} y={batch.y} width={batch.w} height={batch.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
        <text x={batch.x + 18} y={batch.y + 28} class="small strong">{t('BUFFER · BEFORE D', '缓冲区 · D 之前')}</text>
        <g opacity={phase >= 0 ? 1 : 0}>
          <text x={batch.x + 18} y={batch.y + 64} class="tiny">uneven · [6,1,1,0]</text>
          <rect x={batch.x + 18} y={batch.y + 82} width={batch.w - 36} height="28" rx="5" fill="var(--panel)" stroke="var(--line)" />
          <rect data-close-uneven-valid x={batch.x + 18} y={batch.y + 82} width={(batch.w - 36) * D.validRows / D.unevenBufferRows} height="28" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
          <rect data-close-uneven-pad x={batch.x + 18 + (batch.w - 36) * D.validRows / D.unevenBufferRows} y={batch.y + 82} width={(batch.w - 36) * D.unevenPaddingRows / D.unevenBufferRows} height="28" fill="var(--panel)" stroke="var(--muted)" />
          <text x={batch.x + 18} y={batch.y + 140} class="result">24 rows · 16 pad</text>
        </g>
        <g opacity={phase >= 1 ? 1 : 0} class="reveal">
          <text x={batch.x + 18} y={batch.y + 194} class="tiny">{t('even batch · [2,2,2,2]', '另一批 · [2,2,2,2]')}</text>
          <rect data-close-even-track x={batch.x + 18} y={batch.y + 212} width={(batch.w - 36) * D.evenBufferRows / D.unevenBufferRows} height="28" rx="5" fill="var(--panel)" stroke="var(--line)" />
          <rect data-close-even-valid x={batch.x + 18} y={batch.y + 212} width={(batch.w - 36) * D.validRows / D.unevenBufferRows} height="28" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={batch.x + 18} y={batch.y + 270} class="result">8 rows · 0 pad</text>
          <text x={batch.x + 18} y={batch.y + 312} class="tiny">max = 6 → 24 · max = 2 → 8</text>
          <text x={batch.x + 18} y={batch.y + 342} class="tiny">24 − 8 = 16 {t('less padding', '少补格')}</text>
        </g>

        <rect x={dispatch.x} y={dispatch.y} width={dispatch.w} height={dispatch.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
        <text x={dispatch.x + 18} y={dispatch.y + 28} class="small strong">DISPATCH</text>
        <text x={dispatch.x + 18} y={dispatch.y + 64} class="tiny strong">ROUND_ROBIN</text>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text x={dispatch.x + 18} y={dispatch.y + 98} class="tiny">A → 0 · B → 1 · C → 2</text>
          <text x={dispatch.x + 18} y={dispatch.y + 128} class="tiny">counter = 3 · rank 3 idle</text>
          <text x={dispatch.x + 18} y={dispatch.y + 164} class="tiny" fill="var(--accent)">implemented ✓</text>
        </g>
        <text x={dispatch.x + 18} y={dispatch.y + 220} class="tiny strong">{t('ALT · SHORTEST_QUEUE', '另一配置 · SHORTEST_QUEUE')}</text>
        <g opacity={phase >= 4 ? 1 : 0} class="reveal">
          <text data-close-shortest x={dispatch.x + 18} y={dispatch.y + 254} class="tiny" fill="var(--eos)">NotImplementedError</text>
          <text x={dispatch.x + 18} y={dispatch.y + 284} class="tiny">4 workers · 0 received</text>
          <text x={dispatch.x + 18} y={dispatch.y + 314} class="tiny">no queue-length choice</text>
        </g>

        <rect x={message.x} y={message.y} width={message.w} height={message.h} rx="11" fill="var(--bg)" stroke="var(--line)" />
        <text x={message.x + 18} y={message.y + 28} class="small strong">{t('MESSAGE PATHS', '消息路径')}</text>
        <text x={message.x + 18} y={message.y + 64} class="tiny strong">D · tokenized request</text>
        <g opacity={phase >= 2 ? 1 : 0} class="reveal">
          <text x={message.x + 18} y={message.y + 98} class="tiny">D → rank 3 only</text>
          <text x={message.x + 18} y={message.y + 128} class="tiny">counter: 3 → 0</text>
        </g>
        <text x={message.x + 18} y={message.y + 184} class="tiny strong">CTRL · other type</text>
        <g opacity={phase >= 3 ? 1 : 0} class="reveal">
          <text x={message.x + 18} y={message.y + 218} class="tiny">CTRL → ranks 0,1,2,3</text>
          <text x={message.x + 18} y={message.y + 248} class="tiny">counter stays 0</text>
          <text x={message.x + 18} y={message.y + 306} class="result">1 vs 4</text>
          <text x={message.x + 18} y={message.y + 336} class="tiny">{t('destinations', '个去处')}</text>
        </g>
        {#if phone}
          <text x={W / 2} y="1380" text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>{t('ROUND_ROBIN ✓ · SHORTEST_QUEUE ✗', 'round robin ✓ · shortest-queue 报错')}</text>
          <text x={W / 2} y="1412" text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>{t('speed unmeasured', '速度未测')}</text>
        {:else}
          <text x={W / 2} y="590" text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0}>{t('ROUND_ROBIN implemented · SHORTEST_QUEUE raises · speed unmeasured', 'round robin 已实现 · shortest-queue 报错 · 速度未测')}</text>
        {/if}
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(cur.mobileFoot, cur.mobileFootZh) : t(cur.foot, cur.footZh)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 19px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .tiny { font-size: 12px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .result { font-family: var(--mono); font-size: 17px; font-weight: 650; fill: var(--fg); }
  .reveal { transition: none; }
  @media (min-width: 601px) {
    .footnote { font-size: 12px; }
    figure[data-animation-step="0"] :is(.tiny, .small, .footnote),
    figure[data-animation-step="1"] :is(.tiny, .small, .footnote),
    figure[data-animation-step="2"] :is(.tiny, .small, .footnote),
    figure[data-animation-step="3"] :is(.tiny, .small, .footnote),
    figure[data-animation-step="4"] :is(.tiny, .small, .footnote),
    figure[data-animation-step="5"] :is(.tiny, .small, .footnote) { font-size: 14px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 11px; }
    .tiny { font-size: 11px; }
    .result { font-size: 13px; }
  }
  @media (prefers-reduced-motion: reduce) { .reveal { transition: none; } }
</style>
