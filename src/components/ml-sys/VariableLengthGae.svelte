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
    caption: `Three answers contain ${N.GAE_BATCH.realCells} real tokens. A ${N.GAE_BATCH.B} × ${N.GAE_BATCH.T} batch reserves ${N.GAE_BATCH.batchCells} cells.`,
    captionZh: `三条回答有 ${N.GAE_BATCH.realCells} 个真实 token。${N.GAE_BATCH.B} × ${N.GAE_BATCH.T} 批次有 ${N.GAE_BATCH.batchCells} 格，多出 ${N.GAE_BATCH.responsePads} 格。`,
    title: 'Uneven answers add three padding cells', titleZh: '不等长回答多出 3 个填充格',
    mobileTitle: '9 real + 3 pad = 12 cells', mobileTitleZh: '9 真实 + 3 填充 = 12 格',
    foot: 'Constructed example; cell counts are per input tensor.', footZh: '构造例；格子数按单个输入 tensor 计算。',
    mobileFoot: 'Constructed; counts per input tensor.', mobileFootZh: '构造例；按单个输入 tensor 计数。',
  }, {
    caption: 'The get_advantages_and_returns_batch wrapper left-aligns rewards and values. It zero-fills the rest, then calls GAE once.',
    captionZh: 'wrapper 就是 get_advantages_and_returns_batch。它把 reward 和 value 靠左放好，余格填 0，再调用一次 GAE。',
    title: 'Copy left, zero-fill, then call GAE once', titleZh: '靠左复制，右侧填 0，调用一次 GAE',
    mobileTitle: 'Copy left · zero-fill · one call', mobileTitleZh: '靠左复制 · 填 0 · 一次调用',
    foot: 'Pinned wrapper, CP1 branch; no gather is needed.', footZh: '固定 wrapper 的 CP1 分支；不需要 gather。',
    mobileFoot: 'Pinned wrapper · CP1; no gather.', mobileFootZh: '固定 wrapper · CP1；无需 gather。',
  }, {
    caption: `The backward scan meets zero pads first. Their zero advantages leave all ${N.GAE_BATCH.realCells} real advantages unchanged.`,
    captionZh: `反向扫描先遇到补零格。它们的优势分为 0，${N.GAE_BATCH.realCells} 个真实结果不变。`,
    title: 'Right pads produce zero advantages', titleZh: '右侧填充格的优势分为 0',
    mobileTitle: 'Zero pads → zero advantages', mobileTitleZh: '补零格 → 优势分为 0',
    foot: 'Dependency view, not a default-path execution timeline.', footZh: '这是依赖关系图，不是默认路径的执行时间线。',
    mobileFoot: 'Dependency view · not an execution timeline.', mobileFootZh: '依赖关系图 · 不是执行时间线。',
  }, {
    caption: `Under CP1, the wrapper keeps the first L cells per row. It returns ${N.GAE_BATCH.realCells} advantages and ${N.GAE_BATCH.realCells} returns.`,
    captionZh: `CP1 下，每行只保留前 L 格。两种输出各有 ${N.GAE_BATCH.realCells} 个真实值。`,
    title: 'Slice each output back to its length', titleZh: '把每行输出切回原长度',
    mobileTitle: 'Keep the first L cells', mobileTitleZh: '每行只留前 L 格',
    foot: 'CP1 only; CP>1 gather and rank slicing are not expanded.', footZh: '只展开 CP1；不讲 CP>1 的 gather 和按 rank 切片。',
    mobileFoot: 'CP1 only · CP>1 not expanded.', mobileFootZh: '仅 CP1 · 不展开 CP>1。',
  }, {
    caption: 'Direct C = 3 reverses four deltas, then pads to six. Each row now has two chunks.',
    captionZh: '直接调用 C=3，先把 4 个 delta 反转，再补到 6 格。每行有 2 个 chunk。',
    title: 'C = 3 pads after reversal', titleZh: 'C=3 在反转后补零',
    mobileTitle: 'Reverse 4 · pad to 6', mobileTitleZh: '反转 4 格 · 补到 6 格',
    foot: 'Direct teaching call; the wrapper does not pass C=3.', footZh: '这是直接教学调用；wrapper 没有传 C=3。',
    mobileFoot: 'Direct call · wrapper does not pass C=3.', mobileFootZh: '直接调用 · wrapper 未传 C=3。',
  }, {
    caption: 'C = 3 makes six logical local scans. One matrix multiplication represents all six.',
    captionZh: 'C=3 产生 6 个局部扫描。一次矩阵乘法表示全部 6 个。',
    title: 'Six row-chunks share one matrix multiplication', titleZh: '6 个 row-chunk 共用一次矩阵乘法',
    mobileTitle: '6 row-chunks · one matrix multiply', mobileTitleZh: '6 个 row-chunk · 一次矩阵乘法',
    foot: 'Shape and data view; no timing or kernel-launch claim.', footZh: '只展示形状和数据；不声称耗时或 kernel 启动次数。',
    mobileFoot: 'Data shapes · no timing or launch claim.', mobileFootZh: '数据形状 · 不计时或启动次数。',
  }, {
    caption: `Chunk 0 sends one state into chunk 1. ${N.GAE_BATCH.directC3.consumedCarries} carries restore all ${N.GAE_BATCH.realCells} advantages.`,
    captionZh: `chunk 0 向 chunk 1 传一个状态。${N.GAE_BATCH.directC3.consumedCarries} 次传递还原 ${N.GAE_BATCH.realCells} 个优势分。`,
    title: `${N.GAE_BATCH.directC3.consumedCarries} carries complete all ${N.GAE_BATCH.realCells} advantages`, titleZh: `${N.GAE_BATCH.directC3.consumedCarries} 次传递补全 ${N.GAE_BATCH.realCells} 个优势分`,
    mobileTitle: `${N.GAE_BATCH.directC3.consumedCarries} carries · ${N.GAE_BATCH.realCells} final advantages`, mobileTitleZh: `${N.GAE_BATCH.directC3.consumedCarries} 次传递 · ${N.GAE_BATCH.realCells} 个优势分`,
    foot: 'Reversed-time data view; each row uses one carry from chunk 0.', footZh: '反转时间的数据图；每行从 chunk 0 传入一个值。',
    mobileFoot: 'Reversed-time view · one carry per row.', mobileFootZh: '反转时间图 · 每行一次传递。',
  }, {
    caption: 'Different padding and carries return the same 9 advantages. Actor loss drives a gradient and weight update; training can still differ.',
    captionZh: '填充和传递不同，仍返回 9 个相同优势分。随后算出梯度并更新权重；训练可以不同。',
    title: 'Same 9 advantages, then actor loss', titleZh: '9 个优势分进入 actor loss',
    mobileTitle: '9 advantages → actor loss', mobileTitleZh: '9 个优势分 → actor loss',
    foot: 'Constructed shapes and consumer sketch; no timing or training run.', footZh: '构造形状和消费者示意；未计时或运行训练。',
    mobileFoot: 'Constructed shapes and consumer sketch.', mobileFootZh: '构造形状和消费者示意。',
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
  const PHASE_COUNTS = [4, 6, 6, 5, 5, 9, 6, 5];
  const PHASE_MS = 1100, REST_MS = 2800;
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
  const cur = $derived(steps[step]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? [650, 1080, 920, 1220, 950, 1350, 1100, 310][step] : [500, 620, 630, 700, 820, 760, 520, 500][step]);
  const localRows = N.GAE_BATCH.rows.flatMap((row) => row.chunks.map((input, chunk) => ({
    id: `${row.id}·c${chunk}`,
    rowId: row.id,
    chunk,
    input,
    local: row.localChunks[chunk],
  })));
  const chunkComparisons = [
    { id: 'direct', title: 'DIRECT TEACHING CALL', titleZh: '直接教学调用', layout: N.GAE_BATCH.directC3 },
    { id: 'default', title: 'WRAPPER DEFAULT', titleZh: 'WRAPPER 默认', layout: N.GAE_BATCH.wrapperDefault },
  ];
  const gridX = $derived(phone ? 42 : 62);
  const gridY = $derived(phone ? 150 : 130);
  const cellW = $derived(phone ? 52 : 96);
  const rowH = $derived(phone ? 68 : 76);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 36} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
      <text x={phone ? 18 : 36} y="57" class="label">{t('Each blue cell is one real response token.', '每个蓝格是一个真实回答 token。')}</text>
      <rect x={phone ? 18 : 36} y="76" width="14" height="14" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 40 : 58} y="87" class="tiny">{t('blue = real token', '蓝 = 真实 token')}</text>
      {#if phase >= 2}
        <rect x={phone ? 156 : 210} y="76" width="14" height="14" rx="3" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="3 2" />
        <text x={phone ? 178 : 232} y="87" class="tiny">{t('grey = added padding', '灰 = 后补的填充格')}</text>
      {/if}

      <text x={gridX} y={gridY - (phone ? 30 : 18)} class="tiny">{t('token position →', 'token 位置 →')}</text>
      {#each N.GAE_BATCH.rows as row, r}
        {@const offset = phase >= 1 ? 0 : r * 18}
        <g style={`transform: translateX(${offset}px)`} class="align-row">
          <text x={phone ? gridX : gridX - 12} y={phone ? gridY + r * rowH - 8 : gridY + r * rowH + 31} text-anchor={phone ? 'start' : 'end'} class="small strong">{row.id} · L={row.length}</text>
          {#each row.rewards as _, c}
            <rect data-real-cell={`${row.id}-${c}`} x={gridX + c * cellW} y={gridY + r * rowH} width={cellW - 8} height="48" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={gridX + c * cellW + (cellW - 8) / 2} y={gridY + r * rowH + 30} text-anchor="middle" class="small strong">{row.id}{c}</text>
          {/each}
          {#if phase >= 2}
            {#each Array(N.GAE_BATCH.T - row.length) as _, p}
              <rect data-pad-cell={`${row.id}-${row.length + p}`} x={gridX + (row.length + p) * cellW} y={gridY + r * rowH} width={cellW - 8} height="48" rx="7" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="4 3" class="reveal" />
            {/each}
          {/if}
        </g>
      {/each}
      {#if phase >= 1}
        <line x1={gridX} y1={gridY + 3 * rowH + 7} x2={gridX + 4 * cellW - 8} y2={gridY + 3 * rowH + 7} stroke="var(--fg)" />
        <text x={gridX + 2 * cellW - 4} y={gridY + 3 * rowH + 28} text-anchor="middle" class="tiny">T = max(2, 3, 4) = {N.GAE_BATCH.T}</text>
      {/if}

      {#if phase >= 3}
        <g class="reveal" data-cell-counts="9+3=12">
          {#if !phone}
            <text x="510" y="140" class="small strong">{t('one input tensor', '单个输入 tensor')}</text>
            <text x="510" y="178" class="mono">B × T = 3 × 4 = {N.GAE_BATCH.batchCells}</text>
            <text x="510" y="216" class="mono">real = 2 + 3 + 4 = {N.GAE_BATCH.realCells}</text>
            <text x="510" y="254" class="mono">pad = 12 − 9 = {N.GAE_BATCH.responsePads}</text>
            <rect x="495" y="286" width="190" height="70" rx="11" fill="var(--panel)" stroke="var(--line)" />
            <text x="590" y="316" text-anchor="middle" class="result">9 + 3 = 12</text>
            <text x="590" y="340" text-anchor="middle" class="tiny">{t('real + padding', '真实 + 填充')}</text>
          {:else}
            <text x="150" y="405" text-anchor="middle" class="small strong">{t('one input tensor', '单个输入 tensor')}</text>
            <text x="150" y="440" text-anchor="middle" class="mono">B × T = 3 × 4 = {N.GAE_BATCH.batchCells}</text>
            <text x="150" y="475" text-anchor="middle" class="mono">real = 2 + 3 + 4 = {N.GAE_BATCH.realCells}</text>
            <text x="150" y="510" text-anchor="middle" class="mono">pad = 12 − 9 = {N.GAE_BATCH.responsePads}</text>
            <rect x="45" y="540" width="210" height="58" rx="11" fill="var(--panel)" stroke="var(--line)" />
            <text x="150" y="576" text-anchor="middle" class="result">9 {t('real', '真实')} + 3 {t('pad', '填充')} = 12</text>
          {/if}
        </g>
      {/if}
      <text x={W / 2} y={H - 40} text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>{t('Next: what fills the empty cells?', '下一步：空格里填什么？')}</text>
      {/if}
      {#if step === 1}
        <defs>
          <marker id="gae-batch-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" /></marker>
        </defs>
        <text x={phone ? 18 : 36} y="58" class="label">{t('Blue 0 is real input. Grey 0 is padding.', '蓝色 0 是真实输入，灰色 0 是填充。')}</text>
        <rect x={phone ? 18 : 36} y="78" width="14" height="14" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 40 : 58} y="89" class="tiny">{t('copied reward / value', '复制的 reward / value')}</text>
        {#if phase >= 4}
          <rect x={phone ? 184 : 252} y="78" width="14" height="14" rx="3" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="3 2" />
          <text x={phone ? 206 : 274} y="89" class="tiny">{t('zero padding', '补零格')}</text>
        {/if}
        {#each [{ key: 'rewards', title: 'full_rewards' }, { key: 'values', title: 'full_values' }] as tensor, ti}
          {@const gx = phone ? 46 : 55 + ti * 330}
          {@const gy = phone ? (ti === 0 ? 190 : 480) : 190}
          {@const cw = phone ? 46 : 58}
          <text x={gx} y={gy - 45} class="small strong">{tensor.title} · [3, 4]</text>
          <text x={gx} y={gy - 22} class="tiny">row[i, :L] = input[i]</text>
          {#each N.GAE_BATCH.rows as row, r}
            {@const copied = phase > r}
            <text x={gx} y={gy + r * 70 - 4} class="tiny strong">{row.id} · L={row.length}</text>
            {#each Array(N.GAE_BATCH.T) as _, c}
              {@const real = c < row.length}
              {@const value = tensor.key === 'rewards' ? row.paddedRewards[c] : row.paddedValues[c]}
              <rect data-input-cell={`${tensor.key}-${row.id}-${c}`} x={gx + c * (cw + 6)} y={gy + r * 70 + 12} width={cw} height="44" rx="6"
                fill={copied && real ? 'var(--accent-soft)' : 'var(--bg)'}
                stroke={copied && real ? 'var(--accent)' : 'var(--muted)'}
                stroke-dasharray={!real && phase >= 4 ? '4 3' : '2 2'} />
              {#if copied && real}
                <text x={gx + c * (cw + 6) + cw / 2} y={gy + r * 70 + 40} text-anchor="middle" class="small strong">{value}</text>
              {:else if !real && phase >= 4}
                <text x={gx + c * (cw + 6) + cw / 2} y={gy + r * 70 + 40} text-anchor="middle" class="small">0</text>
              {/if}
            {/each}
          {/each}
          {#if phase >= 5}
            {#if phone}
              <path data-call-path={tensor.key} d={ti === 0 ? 'M 150 420 H 28 V 748 H 110 V 785' : 'M 150 710 V 748 H 190 V 785'} fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#gae-batch-arrow)" />
            {:else}
              <line x1={gx + 115} y1="410" x2="360" y2="450" stroke="var(--accent)" stroke-width="2" marker-end="url(#gae-batch-arrow)" />
            {/if}
          {/if}
        {/each}
        {#if phase >= 5}
          <g class="reveal" data-batched-calls="1">
            <rect x={phone ? 25 : 80} y={phone ? 790 : 455} width={phone ? 250 : 560} height={phone ? 160 : 100} rx="12" fill="var(--panel)" stroke="var(--accent)" />
            {#if !phone}
              <text x="360" y="482" text-anchor="middle" class="small strong">3 {t('uneven lists per input', '个不等长输入列表')} → 1 {t('batched GAE call', '次合批 GAE 调用')}</text>
              <text x="360" y="510" text-anchor="middle" class="mono">get_advantages_and_returns_batch</text>
              <text x="360" y="535" text-anchor="middle" class="tiny">chunked=True · no chunk_size argument</text>
            {:else}
              <text x="150" y="820" text-anchor="middle" class="small strong">3 {t('uneven lists per input', '个不等长输入列表')}</text>
              <text x="150" y="847" text-anchor="middle" class="small strong">→ 1 {t('batched GAE call', '次合批 GAE 调用')}</text>
              <text x="150" y="878" text-anchor="middle" class="mono">get_advantages_and_returns_batch</text>
              <text x="150" y="906" text-anchor="middle" class="tiny">chunked=True</text>
              <text x="150" y="930" text-anchor="middle" class="tiny">no chunk_size argument</text>
            {/if}
          </g>
        {/if}
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small" opacity={phase >= 5 ? 1 : 0}>{t('Next: can those zero pads change the result?', '下一步：补零会改变真实结果吗？')}</text>
      {/if}
      {#if step === 2}
        <text x={W / 2} y="57" text-anchor="middle" class="mono">δₜ = rₜ + γVₜ₊₁ − Vₜ · Aₜ = δₜ + 0.5 Aₜ₊₁</text>
        <text x={W / 2} y="82" text-anchor="middle" class="tiny">{t(phone ? 'δ = one-step difference · A = advantage' : 'δ = one-step difference · A = advantage · dependency view', 'δ = 一步差值 · A = 优势分 · 依赖关系图')}</text>
        {#if !phone}
          <text x="60" y="116" class="tiny">A rewards = [0, 4, 0, 0] · values = [1, 2, 0, 0]</text>
        {:else}
          <text x="45" y="116" class="tiny">A rewards = [0, 4, 0, 0]</text>
          <text x="45" y="140" class="tiny">A values = [1, 2, 0, 0]</text>
        {/if}
        <rect x={phone ? 45 : 60} y={phone ? 158 : 134} width="14" height="14" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 67 : 82} y={phone ? 169 : 145} class="tiny">{t('real δ / A', '真实 δ / A')}</text>
        <rect x={phone ? 160 : 172} y={phone ? 158 : 134} width="14" height="14" rx="3" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="3 2" />
        <text x={phone ? 182 : 194} y={phone ? 169 : 145} class="tiny">{t('zero pad', '补零格')}</text>
        {#if phase >= 1 && phase <= 4}
          <rect x={phone ? 248 : 282} y={phone ? 158 : 134} width="14" height="14" rx="3" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={phone ? 270 : 304} y={phone ? 169 : 145} class="tiny">{t('scan', '扫描')}</text>
        {/if}

        {@const gx = phone ? 45 : 60}
        {@const gy = phone ? 220 : 200}
        {@const cw = phone ? 44 : 70}
        {@const rh = phone ? 70 : 75}
        <text x={gx} y={gy - 27} class="tiny">{t('padded δ → padded A · right to left', '补零后的 δ → 优势分 A · 从右往左')}</text>
        {#each N.GAE_BATCH.rows as row, r}
          <text x={gx} y={gy + r * rh - 3} class="tiny strong">{row.id} · L={row.length}</text>
          {#each Array(N.GAE_BATCH.T) as _, c}
            {@const real = c < row.length}
            {@const scanned = phase >= 4 - c}
            {@const current = phase >= 1 && phase <= 4 && c === 4 - phase}
            <rect data-scan-cell={`${row.id}-${c}`} x={gx + c * (cw + 10)} y={gy + r * rh + 10} width={cw} height="52" rx="6"
              fill={current ? 'var(--gen-soft)' : real ? 'var(--accent-soft)' : 'var(--bg)'}
              stroke={current ? 'var(--gen)' : real ? 'var(--accent)' : 'var(--muted)'}
              stroke-width={current ? 3 : 1} stroke-dasharray={real ? '0' : '4 3'} />
            {#if scanned}
              <text x={gx + c * (cw + 10) + cw / 2} y={gy + r * rh + 30} text-anchor="middle" class="tiny">δ={row.deltas[c]}</text>
              <text x={gx + c * (cw + 10) + cw / 2} y={gy + r * rh + 51} text-anchor="middle" class="small strong">A={row.paddedAdvantages[c]}</text>
            {:else}
              <text x={gx + c * (cw + 10) + cw / 2} y={gy + r * rh + 41} text-anchor="middle" class="small">δ={row.deltas[c]}</text>
            {/if}
          {/each}
        {/each}

        <rect x={phone ? 25 : 445} y={phone ? 460 : 180} width={phone ? 250 : 235} height={phone ? 250 : 250} rx="12" fill="var(--panel)" stroke="var(--line)" />
        <text x={phone ? 150 : 562} y={phone ? 490 : 210} text-anchor="middle" class="small strong">{t('row A proof', 'A 行验算')}</text>
        {#if phase >= 1}<text x={phone ? 45 : 465} y={phone ? 525 : 245} class="mono">A3 = 0 · pad</text>{/if}
        {#if phase >= 2}<text x={phone ? 45 : 465} y={phone ? 560 : 280} class="mono">A2 = 0 · pad</text>{/if}
        {#if phase >= 3}<text x={phone ? 45 : 465} y={phone ? 595 : 315} class="mono">A1 = 2 + 0.5 × 0 = 2</text>{/if}
        {#if phase >= 4}<text x={phone ? 45 : 465} y={phone ? 630 : 350} class="mono">A0 = 1 + 0.5 × 2 = 2</text>{/if}
        {#if phase >= 5}
          <text x={phone ? 45 : 465} y={phone ? 670 : 390} class="tiny">return = advantage + value</text>
          <text x={phone ? 45 : 465} y={phone ? 700 : 415} class="mono">[2+1, 2+2] = [3, 4]</text>
        {/if}

        {#if phase >= 5}
          <g class="reveal" data-reference-match="9">
            <rect x={phone ? 25 : 95} y={phone ? 745 : 475} width={phone ? 250 : 530} height={phone ? 80 : 72} rx="12" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x={W / 2} y={phone ? 777 : 505} text-anchor="middle" class="result">9 / 9 {t('real advantages match separate scans', '个真实优势分与单独扫描一致')}</text>
            <text x={W / 2} y={phone ? 805 : 530} text-anchor="middle" class="tiny">{t('same inputs · same recurrence · no padding contribution', '相同输入和递推 · 填充没有贡献')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 42} text-anchor="middle" class="small" opacity={phase >= 5 ? 1 : 0}>{t('Next: which cells leave the batch?', '下一步：哪些格子离开批次？')}</text>
      {/if}
      {#if step === 3}
        <text x={W / 2} y="60" text-anchor="middle" class="label">{t(phone ? 'Keep the first L output cells.' : 'Keep a prefix of each output row, not a prefix of each answer.', '按输出位置保留前缀，不是按回答内容挑选。')}</text>
        <rect x={phone ? 35 : 150} y="82" width="14" height="14" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 57 : 172} y="93" class="tiny">{t('blue = keep', '蓝 = 保留')}</text>
        <rect x={phone ? 164 : 266} y="82" width="14" height="14" rx="3" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="3 2" />
        <text x={phone ? 186 : 288} y="93" class="tiny">{t('grey = discard', '灰 = 移走')}</text>
        {#each [
          { key: 'advantages', title: 'full_advantages', list: 'advantages_list' },
          { key: 'returns', title: 'full_returns', list: 'returns_list' }
        ] as tensor, ti}
          {@const gx = phone ? 45 : 55 + ti * 330}
          {@const gy = phone ? (ti === 0 ? 190 : 650) : 180}
          {@const cw = phone ? 46 : 58}
          <text x={gx} y={gy - 45} class="small strong">{tensor.title} · [3, 4]</text>
          <text x={gx} y={gy - 22} class="tiny">{tensor.list}[i] = {tensor.title}[i, :L]</text>
          {#each N.GAE_BATCH.rows as row, r}
            {@const sliced = phase > r}
            <text x={gx} y={gy + r * 70 - 4} class="tiny strong">{row.id} · keep {row.length}</text>
            {#each Array(N.GAE_BATCH.T) as _, c}
              {@const real = c < row.length}
              {@const value = tensor.key === 'advantages' ? row.paddedAdvantages[c] : row.paddedReturns[c]}
              <rect data-slice-cell={`${tensor.key}-${row.id}-${c}`} x={gx + c * (cw + 6)} y={gy + r * 70 + 12} width={cw} height="44" rx="6"
                fill={real ? 'var(--accent-soft)' : 'var(--bg)'} stroke={real ? 'var(--accent)' : 'var(--muted)'}
                stroke-dasharray={real ? '0' : '4 3'} opacity={!real && sliced ? 0.25 : 1} />
              <text x={gx + c * (cw + 6) + cw / 2} y={gy + r * 70 + 40} text-anchor="middle" class="small" opacity={!real && sliced ? 0.25 : 1}>{value}</text>
            {/each}
            {#if sliced}
              <g class="reveal" data-sliced-row={`${tensor.key}-${row.id}`}>
                <rect x={gx - 8} y={gy + 228 + r * 48} width={phone ? 230 : 275} height="38" rx="7" fill="var(--panel)" stroke="var(--accent)" />
                <text x={gx + 4} y={gy + 253 + r * 48} class="mono">{row.id} → [{((tensor.key === 'advantages') ? row.advantages : row.returns).join(', ')}]</text>
              </g>
            {/if}
          {/each}
          <text x={gx} y={gy + 211} class="tiny">{t('ragged output list', '不等长输出列表')}</text>
        {/each}
        {#if phase >= 4}
          <g class="reveal" data-output-counts="9+9">
            <rect x={phone ? 25 : 110} y={H - 112} width={phone ? 250 : 500} height="58" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x={W / 2} y={H - 77} text-anchor="middle" class="result">2 + 3 + 4 = 9 advantages · 9 returns</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 40} text-anchor="middle" class="small" opacity={phase >= 4 ? 1 : 0}>{t('Next: where does chunk padding appear?', '下一步：chunk 填充在哪里出现？')}</text>
      {/if}
      {#if step === 4}
        <text x={W / 2} y="59" text-anchor="middle" class="mono">chunked_gae(..., chunk_size = 3)</text>
        <text x={W / 2} y="84" text-anchor="middle" class="tiny">{t('reversed time = read each row from right to left', '反转时间 = 每行都从右往左读')}</text>
        <rect x={phone ? 45 : 180} y="103" width="14" height="14" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 67 : 202} y="114" class="tiny">{t('real δ', '真实 δ')}</text>
        <rect x={phone ? 120 : 282} y="103" width="14" height="14" rx="3" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="3 2" />
        <text x={phone ? 142 : 304} y="114" class="tiny">{t('response pad', '回答填充')}</text>
        {#if phase >= 2}
          <rect x={phone ? 220 : 435} y="103" width="14" height="14" rx="3" fill="var(--line)" stroke="var(--fg)" />
          <line x1={phone ? 223 : 438} y1="106" x2={phone ? 231 : 446} y2="114" stroke="var(--fg)" />
          <text x={phone ? 242 : 457} y="114" class="tiny">{t('chunk pad', 'chunk 格')}</text>
        {/if}

        {@const ogx = phone ? 45 : 180}
        {@const ogy = phone ? 160 : 170}
        {@const ocw = phone ? 44 : 70}
        <g opacity={phase >= 1 ? 0.28 : 1}>
          <text x={ogx} y={ogy - 20} class="small strong">{t('normal time · padded δ', '正常时间 · 补零后的 δ')}</text>
          {#each N.GAE_BATCH.rows as row, r}
            <text x={ogx} y={ogy + r * 60 - 3} class="tiny strong">{row.id}</text>
            {#each Array(N.GAE_BATCH.T) as _, c}
              {@const real = c < row.length}
              <rect x={ogx + c * (ocw + (phone ? 8 : 10))} y={ogy + r * 60 + 10} width={ocw} height="42" rx="6" fill={real ? 'var(--accent-soft)' : 'var(--bg)'} stroke={real ? 'var(--accent)' : 'var(--muted)'} stroke-dasharray={real ? '0' : '4 3'} />
              <text x={ogx + c * (ocw + (phone ? 8 : 10)) + ocw / 2} y={ogy + r * 60 + 37} text-anchor="middle" class="small">{row.deltas[c]}</text>
            {/each}
          {/each}
        </g>

        {#if phase >= 1}
          {@const rgx = phone ? 35 : 150}
          {@const rgy = phone ? 430 : 395}
          {@const rcw = phone ? 38 : 60}
          {@const gap = phone ? 6 : 8}
          <text x={rgx} y={rgy - 20} class="small strong">{t('reversed time · flip(δ)', '反转时间 · flip(δ)')}</text>
          {#each N.GAE_BATCH.rows as row, r}
            <text x={rgx} y={rgy + r * 60 - 3} class="tiny strong">{row.id}</text>
            {#each Array(phase >= 2 ? 6 : 4) as _, c}
              {@const responsePad = c < N.GAE_BATCH.T - row.length}
              {@const chunkPad = c >= N.GAE_BATCH.T}
              <rect data-reversed-cell={`${row.id}-${c}`} x={rgx + c * (rcw + gap)} y={rgy + r * 60 + 10} width={rcw} height="42" rx="6"
                fill={chunkPad ? 'var(--line)' : responsePad ? 'var(--bg)' : 'var(--accent-soft)'}
                stroke={chunkPad ? 'var(--fg)' : responsePad ? 'var(--muted)' : 'var(--accent)'}
                stroke-dasharray={responsePad || chunkPad ? '3 2' : '0'} />
              <text x={rgx + c * (rcw + gap) + rcw / 2} y={rgy + r * 60 + 37} text-anchor="middle" class="small">{row.reversedPaddedDeltas[c]}</text>
              {#if chunkPad}
                <line x1={rgx + c * (rcw + gap) + 5} y1={rgy + r * 60 + 16} x2={rgx + c * (rcw + gap) + rcw - 5} y2={rgy + r * 60 + 46} stroke="var(--fg)" />
              {/if}
            {/each}
          {/each}
          {#if phase >= 3}
            {@const splitX = rgx + 3 * (rcw + gap) - gap / 2}
            <line x1={splitX} y1={rgy + 5} x2={splitX} y2={rgy + 3 * 60 + 52} stroke="var(--gen)" stroke-width="3" />
            <text x={rgx + 1.5 * (rcw + gap)} y={rgy + 3 * 60 + 25} text-anchor="middle" class="tiny">chunk 0 · 3 cells</text>
            <text x={rgx + 4.5 * (rcw + gap)} y={rgy + 3 * 60 + 25} text-anchor="middle" class="tiny">chunk 1 · 3 cells</text>
            <text x={W / 2} y={rgy + 3 * 60 + 58} text-anchor="middle" class="mono">pad = 3 − (4 mod 3) = 2 / row</text>
            <text x={W / 2} y={rgy + 3 * 60 + 84} text-anchor="middle" class="mono">T_pad = 4 + 2 = 6 · n_chunks = 6 ÷ 3 = 2</text>
          {/if}
        {/if}
        {#if phase >= 4}
          <g class="reveal" data-padding-kinds="3 response + 6 chunk">
            <rect x={phone ? 25 : 100} y={phone ? 725 : 690} width={phone ? 250 : 520} height={phone ? 105 : 58} rx="11" fill="var(--panel)" stroke="var(--line)" />
            {#if !phone}
              <text x="360" y="715" text-anchor="middle" class="small strong">3 response pads in Step 1 · 3 × 2 = 6 chunk pads here</text>
              <text x="360" y="737" text-anchor="middle" class="tiny">B × n_chunks = 3 × 2 = 6 row-chunks</text>
            {:else}
              <text x="150" y="752" text-anchor="middle" class="small strong">3 response pads in Step 1</text>
              <text x="150" y="780" text-anchor="middle" class="small strong">3 × 2 = 6 chunk pads here</text>
              <text x="150" y="808" text-anchor="middle" class="tiny">B × n_chunks = 3 × 2 = 6 row-chunks</text>
            {/if}
          </g>
        {/if}
        <text x={W / 2} y={H - 40} text-anchor="middle" class="small" opacity={phase >= 4 ? 1 : 0}>{t('Next: how do six row-chunks compute together?', '下一步：6 个 row-chunk 怎样一起算？')}</text>
      {/if}
      {#if step === 5}
        {#if !phone}
          <text x={W / 2} y="60" text-anchor="middle" class="mono">deltas_flat [6,3] @ M [3,3] = S_local_flat [6,3]</text>
        {:else}
          <text x={W / 2} y="55" text-anchor="middle" class="mono">deltas_flat [6,3] @ M [3,3]</text>
          <text x={W / 2} y="80" text-anchor="middle" class="mono">= S_local_flat [6,3]</text>
        {/if}
        <rect x={phone ? 25 : 95} y="96" width="14" height="14" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 47 : 117} y="107" class="tiny">{t('reversed δ', '反转 δ')}</text>
        <rect x={phone ? 133 : 230} y="96" width="14" height="14" rx="3" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={phone ? 155 : 252} y="107" class="tiny">{t('local result', '局部结果')}</text>
        <rect x={phone ? 225 : 372} y="96" width="14" height="14" rx="3" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="3 2" />
        <text x={phone ? 247 : 394} y="107" class="tiny">{t('unused', '不使用')}</text>

        {#if !phone}
          <text x="20" y="145" class="small strong">deltas_flat · [6,3]</text>
          <text x="280" y="145" class="small strong" opacity={phase >= 2 ? 1 : 0}>M · [3,3]</text>
          <text x="465" y="145" class="small strong">S_local_flat · [6,3]</text>
          <text x="250" y="205" class="result">@</text>
          <text x="435" y="205" class="result">=</text>
          {#each localRows as row, i}
            {@const groupGap = phase >= 1 ? 0 : 10}
            {@const y = 180 + i * 55 + Math.floor(i / 2) * groupGap}
            <text x="20" y={y + 25} class="tiny strong">{row.id}</text>
            {#each row.input as value, c}
              <rect x={70 + c * 55} y={y} width="50" height="38" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={95 + c * 55} y={y + 25} text-anchor="middle" class="small">{value}</text>
            {/each}
            {#if phase >= i + 3}
              <g class="reveal" data-local-row={row.id}>
                <text x="465" y={y + 25} class="tiny strong">{row.id}</text>
                {#each row.local as value, c}
                  {@const unused = row.chunk === 1 && c >= 1}
                  <rect x={515 + c * 55} y={y} width="50" height="38" rx="5" fill={unused ? 'var(--bg)' : 'var(--gen-soft)'} stroke={unused ? 'var(--muted)' : 'var(--gen)'} stroke-dasharray={unused ? '3 2' : '0'} />
                  <text x={540 + c * 55} y={y + 25} text-anchor="middle" class="small">{value}</text>
                {/each}
              </g>
            {/if}
          {/each}
          {#if phase >= 1}
            <rect x="12" y="165" width="222" height={6 * 55 + 5} rx="8" fill="none" stroke="var(--fg)" stroke-width="2" />
            <text x="125" y="540" text-anchor="middle" class="tiny">6 row-chunks → one [6,3] input</text>
          {/if}
          {#if phase >= 2}
            {#each N.GAE_BATCH.directC3.M as row, r}
              {#each row as value, c}
                <rect x={280 + c * 46} y={180 + r * 55} width="42" height="38" rx="5" fill="var(--panel)" stroke="var(--line)" />
                <text x={301 + c * 46} y={205 + r * 55} text-anchor="middle" class="tiny">{value}</text>
              {/each}
            {/each}
            <text x="349" y="370" text-anchor="middle" class="tiny">Mᵢⱼ = 0.5ʲ⁻ⁱ · j ≥ i</text>
          {/if}
        {:else}
          <text x="90" y="135" class="small strong" opacity={phase >= 2 ? 1 : 0}>M · [3,3]</text>
          {#if phase >= 2}
            {#each N.GAE_BATCH.directC3.M as row, r}
              {#each row as value, c}
                <rect x={90 + c * 45} y={155 + r * 45} width="40" height="35" rx="5" fill="var(--panel)" stroke="var(--line)" />
                <text x={110 + c * 45} y={178 + r * 45} text-anchor="middle" class="tiny">{value}</text>
              {/each}
            {/each}
            <text x="150" y="310" text-anchor="middle" class="tiny">Mᵢⱼ = 0.5ʲ⁻ⁱ · j ≥ i</text>
          {/if}
          {#each localRows as row, i}
            {@const y = 350 + i * 140}
            <rect x="25" y={y} width="250" height="125" rx="10" fill={phase >= 1 ? 'var(--panel)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="40" y={y + 24} class="small strong">{row.id}</text>
            <text x="40" y={y + 50} class="mono">δ [{row.input.join(', ')}]</text>
            {#if phase >= i + 3}
              <g class="reveal" data-local-row={row.id}>
                {#each row.local as value, c}
                  {@const unused = row.chunk === 1 && c >= 1}
                  <rect x={40 + c * 70} y={y + 62} width="60" height="32" rx="5" fill={unused ? 'var(--bg)' : 'var(--gen-soft)'} stroke={unused ? 'var(--muted)' : 'var(--gen)'} stroke-dasharray={unused ? '3 2' : '0'} />
                  <text x={70 + c * 70} y={y + 84} text-anchor="middle" class="small">{value}</text>
                {/each}
              </g>
            {/if}
            <text x="40" y={y + 114} class="tiny">{row.chunk === 0 ? t('all 3 written', '3 个都写入') : t('only first value written', '只写入第一个值')}</text>
          {/each}
        {/if}
        {#if phase >= 8}
          <g class="reveal" data-local-scans="6">
            <rect x={phone ? 25 : 85} y={phone ? 1200 : 575} width={phone ? 250 : 550} height={phone ? 90 : 72} rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x={W / 2} y={phone ? 1228 : 605} text-anchor="middle" class="result">6 {t('logical local scans · one @', '个局部扫描 · 一次 @')}</text>
            {#if phone}
              <text x={W / 2} y="1254" text-anchor="middle" class="tiny">effectiveLengths = [3, 1]</text>
              <text x={W / 2} y="1280" text-anchor="middle" class="tiny">{t('chunk 1 writes only its first value', 'chunk 1 只写入第一个值')}</text>
            {:else}
              <text x={W / 2} y="630" text-anchor="middle" class="tiny">effectiveLengths = [3, 1] · {t('second chunk writes only its first value', '第二个 chunk 只写入第一个值')}</text>
            {/if}
          </g>
        {/if}
        <text x={W / 2} y={H - 40} text-anchor="middle" class="small" opacity={phase >= 8 ? 1 : 0}>{t('Next: what must cross each chunk boundary?', '下一步：每个 chunk 边界要传什么？')}</text>
      {/if}
      {#if step === 6}
        <defs>
          <marker id="gae-variable-carry" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--gen)" /></marker>
        </defs>
        <text x={W / 2} y="50" text-anchor="middle" class="mono">S_global[0] = S_local[0] + {N.GAE_BATCH.w} × s_prev</text>
        {#if !phone}
          <text x={W / 2} y="74" text-anchor="middle" class="tiny">{t('s_prev = last used value in chunk 0 · S_global = local value plus weighted carry', 's_prev = chunk 0 最后使用的值 · S_global = 局部值加上加权后的传入值')}</text>
        {:else}
          <text x={W / 2} y="76" text-anchor="middle" class="tiny">{t('s_prev = last used value in chunk 0', 's_prev = chunk 0 最后使用的值')}</text>
          <text x={W / 2} y="98" text-anchor="middle" class="tiny">{t('S_global = local value plus weighted carry', 'S_global = 局部值加上加权后的传入值')}</text>
        {/if}
        <rect x={phone ? 20 : 180} y={phone ? 116 : 88} width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={phone ? 36 : 196} y={phone ? 126 : 98} class="tiny">{t(phone ? 'orange = carry' : 'orange = carry + correction', '橙 = 传递与修正')}</text>
        <rect x={phone ? 180 : 430} y={phone ? 116 : 88} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 196 : 446} y={phone ? 126 : 98} class="tiny">{t(phone ? 'blue = final' : 'blue = final advantages', '蓝 = 最终优势分')}</text>
        {#each N.GAE_BATCH.rows as row, r}
          {@const active = phase >= r + 1}
          {@const y = phone ? 160 + r * 250 : 115 + r * 85}
          {#if !phone}
            <rect x="45" {y} width="175" height="70" rx="10" fill="var(--panel)" stroke={active ? 'var(--gen)' : 'var(--line)'} stroke-width={active ? 2 : 1} />
            <text x="58" y={y + 18} class="tiny strong">{row.id}·c0 · local</text>
            <text x="58" y={y + 41} class="mono">[{row.localChunks[0].join(', ')}]</text>
            <text x="58" y={y + 62} class="small strong">{active ? 's_prev' : 'last used'} = {row.carry}</text>
            {#if active}
              <line x1="229" y1={y + 35} x2="290" y2={y + 35} stroke="var(--gen)" stroke-width="3" marker-end="url(#gae-variable-carry)" class="reveal" />
            {/if}
            <rect x="305" {y} width="195" height="70" rx="10" fill="var(--panel)" stroke={active ? 'var(--gen)' : 'var(--line)'} stroke-width={active ? 2 : 1} />
            <text x="318" y={y + 18} class="tiny strong">{row.id}·c1 · first local</text>
            {#if active}
              <text x="318" y={y + 41} class="mono">{row.localChunks[1][0]} + {N.GAE_BATCH.w} × {row.carry} = {row.secondChunkFirst}</text>
              <text x="318" y={y + 62} class="small strong">S_global[0] = {row.secondChunkFirst}</text>
            {:else}
              <text x="318" y={y + 41} class="mono">S_local[0] = {row.localChunks[1][0]}</text>
            {/if}
            {#if active}
              <g class="reveal" data-carry-row={row.id}>
                <rect x="540" {y} width="150" height="70" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
                <text x="553" y={y + 20} class="tiny strong">flip · keep L={row.length}</text>
                <text x="553" y={y + 47} class="mono">{row.id} → [{row.advantages.join(', ')}]</text>
              </g>
            {/if}
          {:else}
            <rect x="25" {y} width="250" height="72" rx="10" fill="var(--panel)" stroke={active ? 'var(--gen)' : 'var(--line)'} stroke-width={active ? 2 : 1} />
            <text x="40" y={y + 22} class="tiny strong">{row.id}·c0 · local [{row.localChunks[0].join(', ')}]</text>
            <text x="40" y={y + 51} class="small strong">{active ? 's_prev' : 'last used'} = {row.carry}</text>
            {#if active}
              <line x1="150" y1={y + 75} x2="150" y2={y + 94} stroke="var(--gen)" stroke-width="3" marker-end="url(#gae-variable-carry)" class="reveal" />
            {/if}
            <rect x="25" y={y + 100} width="250" height="82" rx="10" fill="var(--panel)" stroke={active ? 'var(--gen)' : 'var(--line)'} stroke-width={active ? 2 : 1} />
            <text x="40" y={y + 122} class="tiny strong">{row.id}·c1 · first local = {row.localChunks[1][0]}</text>
            {#if active}
              <text x="40" y={y + 149} class="mono">{row.localChunks[1][0]} + {N.GAE_BATCH.w} × {row.carry} = {row.secondChunkFirst}</text>
              <text x="40" y={y + 172} class="tiny strong">S_global[0] = {row.secondChunkFirst}</text>
            {/if}
            {#if active}
              <g class="reveal" data-carry-row={row.id}>
                <rect x="25" y={y + 190} width="250" height="45" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
                <text x="40" y={y + 218} class="mono">flip · L={row.length} → [{row.advantages.join(', ')}]</text>
              </g>
            {/if}
          {/if}
        {/each}
        {#if phase >= 4}
          <g class="reveal" data-final-advantages={N.GAE_BATCH.realCells}>
            <rect x={phone ? 25 : 120} y={phone ? 920 : 375} width={phone ? 250 : 480} height="64" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={W / 2} y={phone ? 948 : 402} text-anchor="middle" class="result">{N.GAE_BATCH.directC3.consumedCarries} carries · {N.GAE_BATCH.realCells} / {N.GAE_BATCH.realCells} {t('advantages match Step 3', '个优势分与第 3 步一致')}</text>
            <text x={W / 2} y={phone ? 974 : 426} text-anchor="middle" class="tiny">{t('one carry per response · no padding in the final lists', '每条回答传一次 · 最终列表不含填充格')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 40} text-anchor="middle" class="small" opacity={phase >= 5 ? 1 : 0}>{t(`Next: what changes with the wrapper's default C = ${N.GAE_BATCH.wrapperDefault.chunkSize}?`, `下一步：wrapper 默认 C=${N.GAE_BATCH.wrapperDefault.chunkSize} 会改变什么？`)}</text>
      {/if}
      {#if step === 7}
        <text x={W / 2} y={phone ? 48 : 55} text-anchor="middle" class="label">T = {N.GAE_BATCH.T} {t(phone ? 'in both calls' : 'in both calls · same inputs and final advantages', '用于两次调用 · 输入和最终优势分相同')}</text>
        {#if phone}
          {#each chunkComparisons as panel, i}
            {@const reveal = i === 0 ? phase >= 1 : phase >= 2}
            {@const x = 15 + i * 145}
            <rect {x} y="60" width="125" height="95" rx="10" fill="var(--panel)" stroke="var(--line)" />
            <text x={x + 62.5} y="76" text-anchor="middle" class="tiny strong">{t(i === 0 ? 'DIRECT' : 'DEFAULT', i === 0 ? '直接' : '默认')} · C={panel.layout.chunkSize}</text>
            {#if reveal}
              <g class="reveal" data-shape-panel={panel.id}>
                <text x={x + 62.5} y="93" text-anchor="middle" class="tiny">T=4→{panel.layout.paddedT} · pad {panel.layout.padPerRow}/row</text>
                <text x={x + 62.5} y="110" text-anchor="middle" class="tiny">{N.GAE_BATCH.B * panel.layout.padPerRow} pads · {panel.layout.chunksPerRow} {panel.layout.chunksPerRow === 1 ? 'chunk' : 'chunks'}/row</text>
                <text x={x + 62.5} y="127" text-anchor="middle" class="tiny">{panel.layout.rowChunks} row-chunks</text>
                <text x={x + 62.5} y="144" text-anchor="middle" class="tiny">{panel.layout.consumedCarries} carries</text>
              </g>
            {/if}
          {/each}
          {#if phase >= 3}
            <g class="reveal" data-default-match="9">
              <rect x="15" y="165" width="270" height="115" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="150" y="184" text-anchor="middle" class="small strong">C=3 vs C=128 → 9/9 {t('match', '一致')}</text>
              <text x="150" y="201" text-anchor="middle" class="tiny">{t('same inputs + recurrence', '输入和递推相同')}</text>
              {#if phase >= 4}
                <g class="reveal" data-actor-loss-consumer="9">
                  <text x="150" y="218" text-anchor="middle" class="tiny strong">{t('9 advantages → actor loss · Ch. 8 Step 4', '9 个优势分 → actor loss · Ch. 8 Step 4')}</text>
                  <text x="150" y="235" text-anchor="middle" class="tiny strong">{t('same type → gradient → weight update', '同类型接口 → gradient → 权重更新')}</text>
                  <text x="150" y="252" text-anchor="middle" class="tiny">{t('new sketch · no Ch. 8 records', '新增示意 · 不写入 Ch. 8 记录')}</text>
                  <text x="150" y="269" text-anchor="middle" class="tiny">{t('same GAE ≠ same training', 'GAE 相同不等于训练相同')}</text>
                </g>
              {/if}
            </g>
          {/if}
        {:else}
          {#each chunkComparisons as panel, i}
            {@const reveal = i === 0 ? phase >= 1 : phase >= 2}
            {@const x = 35 + i * 340}
            <rect {x} y="85" width="310" height="260" rx="12" fill="var(--panel)" stroke="var(--line)" />
            <text x={x + 16} y="112" class="tiny strong">{t(panel.title, panel.titleZh)}</text>
            <text x={x + 16} y="147" class="result">C = {panel.layout.chunkSize}</text>
            <text x={x + 16} y="179" class="mono">T = {N.GAE_BATCH.T}{reveal ? ` → T_pad = ${panel.layout.paddedT}` : ''}</text>
            {#if reveal}
              <g class="reveal" data-shape-panel={panel.id}>
                <text x={x + 16} y="213" class="mono">chunk pad = {panel.layout.padPerRow} / row</text>
                <text x={x + 16} y="241" class="mono">{N.GAE_BATCH.B} × {panel.layout.padPerRow} = {N.GAE_BATCH.B * panel.layout.padPerRow} total pads</text>
                <text x={x + 16} y="275" class="mono">{panel.layout.chunksPerRow} {panel.layout.chunksPerRow === 1 ? 'chunk' : 'chunks'} / row</text>
                <text x={x + 16} y="303" class="mono">{N.GAE_BATCH.B} × {panel.layout.chunksPerRow} = {panel.layout.rowChunks} row-chunks</text>
                <text x={x + 16} y="337" class="mono">{N.GAE_BATCH.B} × ({panel.layout.chunksPerRow} − 1) = {panel.layout.consumedCarries} carries</text>
              </g>
            {/if}
          {/each}
          {#if phase >= 3}
            <g class="reveal" data-default-match="9">
              <rect x="110" y="355" width="500" height="125" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="360" y="378" text-anchor="middle" class="result">C = {N.GAE_BATCH.directC3.chunkSize} {t('and', '和')} C = {N.GAE_BATCH.wrapperDefault.chunkSize} → {N.GAE_BATCH.realCells} / {N.GAE_BATCH.realCells} {t('matching advantages', '个优势分一致')}</text>
              <text x="360" y="400" text-anchor="middle" class="tiny">{t('same inputs + recurrence · different padding and carries', '输入和递推相同 · 填充和传递不同')}</text>
              {#if phase >= 4}
                <g class="reveal" data-actor-loss-consumer="9">
                  <text x="360" y="425" text-anchor="middle" class="small strong">{t('9 advantages → actor loss input · Ch. 8 Step 4 type', '9 个优势分 → actor loss 输入 · Ch. 8 Step 4 同类型接口')}</text>
                  <text x="360" y="448" text-anchor="middle" class="small strong">→ gradient → {t('weight update', '权重更新')}</text>
                  <text x="360" y="472" text-anchor="middle" class="tiny">{t('NEW CONSUMER SKETCH · no Ch. 8 records · same GAE ≠ same training', '新增消费者示意 · 不写入 Ch. 8 记录 · GAE 相同不等于训练相同')}</text>
                </g>
              {/if}
            </g>
          {/if}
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
  .align-row { transition: transform 700ms; }
  .reveal { transition: opacity 400ms; }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .tiny { font-size: 11px; }
    .mono, .result { font-size: 12px; }
  }
  @media (prefers-reduced-motion: reduce) { .align-row, .reveal { transition: none; } }
</style>
