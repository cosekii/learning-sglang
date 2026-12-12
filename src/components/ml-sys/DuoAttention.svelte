<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { DUO_SHORT_PROMPT_K, DUO_LONG_PROMPT_K, DUO_SHORT_TOKENS, DUO_LONG_TOKENS, DUO_SHORT_SCORE_PAIRS, DUO_LONG_SCORE_PAIRS, DUO_LENGTH_RATIO, DUO_SCORE_PAIR_RATIO } from '../../ml-sys/numbers';
  import { DUO_CONTEXT_POSITIONS, DUO_STREAM_FIRST_COUNT, DUO_STREAM_RECENT_COUNT, DUO_RETRIEVAL_READ_POSITIONS, DUO_STREAM_READ_POSITIONS, DUO_RETRIEVAL_READ_COUNT, DUO_STREAM_READ_COUNT, DUO_STREAM_SKIPPED_COUNT } from '../../ml-sys/numbers';
  import { DUO_SINK_POSITIONS, DUO_QUERY_BEFORE, DUO_QUERY_AFTER, DUO_STEP3_POSITIONS, DUO_RECENT_BEFORE, DUO_RECENT_AFTER, DUO_STEP3_KEPT_COUNT } from '../../ml-sys/numbers';
  import { DUO_STEP4_POSITIONS, DUO_STEP4_QUERY_CELLS, DUO_STEP4_CHUNKS, DUO_STEP4_CHUNK_PHASES, DUO_STEP4_FULL_PAIRS, DUO_STEP4_ALLOWED_PAIRS, DUO_STEP4_SKIPPED_PAIRS, DUO_STEP4_FINAL_CACHE, DUO_STEP4_PHONE_SUMMARY } from '../../ml-sys/numbers';
  import { DUO_STEP5_TOKEN, DUO_STEP5_POSITIONS, DUO_STEP5_RETRIEVAL_BEFORE, DUO_STEP5_RETRIEVAL_DURING, DUO_STEP5_RETRIEVAL_READ, DUO_STEP5_RETRIEVAL_AFTER, DUO_STEP5_STREAM_BEFORE, DUO_STEP5_STREAM_DURING, DUO_STEP5_STREAM_READ, DUO_STEP5_STREAM_AFTER, DUO_STEP5_STREAM_PRUNED } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const fmt = (n: number) => n.toLocaleString('en-US');
  const steps = [{
    caption: 'Full attention compares every token with every token. Growing 2k to 128k tokens creates 4,096 times as many score pairs.',
    captionZh: '全注意力让每个 token 与所有 token 配对。长度从 2k 到 128k，分数对数量变为 4,096 倍。',
    title: 'Full attention at 2k and 128k', titleZh: '2k 到 128k 的全注意力',
    mobileTitle: '2k → 128k · full attention', mobileTitleZh: '2k → 128k · 全注意力',
    footSource: 'Source: sglang/light-duoattention/light-duoattention.md:7 · k = 1,024 tokens.',
    footSourceZh: '来源：sglang/light-duoattention/light-duoattention.md 第 7 行 · k = 1,024 个 token。',
    footScope: 'Full n × n pair model · no FLOP, time or memory claim.',
    footScopeZh: '按完整 n × n 分数对计数 · 不推断 FLOP、耗时或显存。',
    mobileFootSource: 'Source: light-duoattention.md:7 · k = 1,024',
    mobileFootSourceZh: '来源：light-duoattention.md 第 7 行 · k = 1,024',
    mobileFootScope: 'Pair counts only · no time or memory claim',
    mobileFootScopeZh: '只数分数对 · 不推断耗时或显存',
    phaseCount: 4, desktopH: 660, phoneH: 830,
  }, {
    caption: 'Retrieval reads all 8. Streaming reads 2 first + 3 recent, skipping 3.',
    captionZh: 'retrieval head 读全部 8 个 token。streaming head 读开头 2 个和最近 3 个，跳过 3 个。',
    title: 'Two heads read different context', titleZh: '两类 head 读不同的上下文',
    mobileTitle: 'Two heads · two context lengths', mobileTitleZh: '两类 head · 两种上下文长度',
    footSource: 'Source: sglang/light-duoattention/light-duoattention.md:27,35 · constructed 8-token example.',
    footSourceZh: '来源：sglang/light-duoattention/light-duoattention.md 第 27、35 行 · 8 token 构造例。',
    footScope: 'Constructed head assignment and context counts · no speed or accuracy claim.',
    footScopeZh: 'head 分配与上下文数量均为构造例 · 不推断速度或准确率。',
    mobileFootSource: 'Source: light-duoattention.md:27,35 · toy example',
    mobileFootSourceZh: '来源：light-duoattention.md 第 27、35 行 · 构造例',
    mobileFootScope: 'Context counts only · no speed or accuracy claim',
    mobileFootScopeZh: '只数上下文 token · 不推断速度或准确率',
    phaseCount: 5, desktopH: 540, phoneH: 310,
  }, {
    caption: `Attention sinks are early tokens that keep receiving attention, so ${DUO_SINK_POSITIONS.join(', ')} stay. Token ${DUO_QUERY_AFTER} slides the recent window to ${DUO_RECENT_AFTER.join(', ')}.`,
    captionZh: `attention sink 是持续获得注意力的开头 token，所以 ${DUO_SINK_POSITIONS.join('、')} 保留。token ${DUO_QUERY_AFTER} 到来后，recent window 滑到 ${DUO_RECENT_AFTER.join('、')}。`,
    title: 'Sinks stay while the recent window slides', titleZh: 'sink 保留，recent window 向前滑',
    mobileTitle: 'Sinks stay · recent window slides', mobileTitleZh: 'sink 保留 · recent window 滑动',
    footSource: 'Source: sglang/light-duoattention/light-duoattention.md:11,57-67 · constructed continuation.',
    footSourceZh: '来源：sglang/light-duoattention/light-duoattention.md 第 11、57–67 行 · 构造续例。',
    footScope: 'Retrieval heads are a small fraction of all heads · exact share not reported.',
    footScopeZh: 'retrieval head 只占全部 head 的一小部分 · 来源未给具体比例。',
    mobileFootSource: 'Source: light-duoattention.md:11,57-67 · toy continuation',
    mobileFootSourceZh: '来源：light-duoattention.md 第 11、57–67 行 · 构造续例',
    mobileFootScope: 'Retrieval = a small fraction · exact share not reported',
    mobileFootScopeZh: 'retrieval 只占一小部分 · 未给具体比例',
    phaseCount: 5, desktopH: 540, phoneH: 310,
  }, {
    caption: `Three chunks use one streaming mask, keeping ${DUO_STEP4_ALLOWED_PAIRS} of ${DUO_STEP4_FULL_PAIRS} causal pairs. Pruning after each chunk leaves ${DUO_STEP4_FINAL_CACHE.length} KV positions at the end.`,
    captionZh: `三块共用 streaming mask，${DUO_STEP4_FULL_PAIRS} 个因果对保留 ${DUO_STEP4_ALLOWED_PAIRS} 个。每块结束再裁剪，最后 KV 留 ${DUO_STEP4_FINAL_CACHE.length} 格。`,
    title: 'Chunk, compute, then prune the cache', titleZh: '分块计算，再裁剪 KV cache',
    mobileTitle: `${DUO_STEP4_CHUNKS.length} chunks · ${DUO_STEP4_ALLOWED_PAIRS}/${DUO_STEP4_FULL_PAIRS} pairs · ${DUO_STEP4_FINAL_CACHE.length} KV`, mobileTitleZh: `${DUO_STEP4_CHUNKS.length} 块 · ${DUO_STEP4_ALLOWED_PAIRS}/${DUO_STEP4_FULL_PAIRS} 对 · ${DUO_STEP4_FINAL_CACHE.length} 格 KV`,
    footSource: 'Source: light-duoattention.md:37,71-77,91-105,120-122 · constructed 9-position example.',
    footSourceZh: '来源：light-duoattention.md 第 37、71–77、91–105、120–122 行 · 9 位置构造例。',
    footScope: 'Logical mask + after-chunk cache sets · not physical addresses, FLOPs, time or bytes.',
    footScopeZh: '逻辑 mask 与块后 cache 集合 · 不代表物理地址、FLOP、耗时或字节数。',
    mobileFootSource: 'Source: light-duoattention.md:37,71-77,120-122 · toy example',
    mobileFootSourceZh: '来源：light-duoattention.md:37,71-77,120-122 · 构造例',
    mobileFootScope: 'Logical positions only · no time or byte claim',
    mobileFootScopeZh: '只讲逻辑位置 · 不推断耗时或字节数',
    phaseCount: 6, desktopH: 620, phoneH: 290,
  }, {
    caption: `Token ${DUO_STEP5_TOKEN} splits Q, K, V by head, then rejoins both outputs. Retrieval keeps 10 KV positions; streaming drops position 6 and keeps 5.`,
    captionZh: `decode token ${DUO_STEP5_TOKEN} 按 head 拆分 Q、K、V，再拼接两类输出。retrieval 保留 10 格 KV；streaming 丢掉位置 6，保留 5 格。`,
    title: 'Decode splits heads, then rejoins outputs', titleZh: 'decode 按 head 分算，再拼接输出',
    mobileTitle: `Token ${DUO_STEP5_TOKEN} · split → attend → concat`, mobileTitleZh: `token ${DUO_STEP5_TOKEN} · 拆分 → 注意力 → 拼接`,
    footSource: 'Source: light-duoattention.md:35,126,128-132,189-197 · constructed token-9 continuation.',
    footSourceZh: '来源：light-duoattention.md 第 35、126、128–132、189–197 行 · token 9 构造续例。',
    footScope: 'Logical head slices + KV sets · no whole-model memory, speed, accuracy or production claim.',
    footScopeZh: '逻辑 head 切片与 KV 集合 · 不推断整模型显存、速度、准确率或生产适用性。',
    mobileFootSource: 'Source: light-duoattention.md:35,126 · toy continuation',
    mobileFootSourceZh: '来源：light-duoattention.md 第 35、126 行 · 构造续例',
    mobileFootScope: 'Logical KV sets · no speed or memory claim',
    mobileFootScopeZh: '只讲逻辑 KV 集合 · 不推断速度或显存',
    phaseCount: 8, desktopH: 680, phoneH: 340,
  }];
  const panels = [
    { k: DUO_SHORT_PROMPT_K, tokens: DUO_SHORT_TOKENS, pairs: DUO_SHORT_SCORE_PAIRS },
    { k: DUO_LONG_PROMPT_K, tokens: DUO_LONG_TOKENS, pairs: DUO_LONG_SCORE_PAIRS },
  ];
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
  const PHASE_MS = 1200, REST_MS = 2800;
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
  const scale = $derived(phone ? 1.2 : 2);
  const side = (k: number) => k * scale;
  const headExamples = [
    { kind: 'retrieval', title: 'RETRIEVAL HEAD', titleZh: 'retrieval head', rule: 'reads the whole prompt', ruleZh: '读完整 prompt', read: DUO_RETRIEVAL_READ_POSITIONS, reveal: 1 },
    { kind: 'streaming', title: 'STREAMING HEAD', titleZh: 'streaming head', rule: 'reads first + recent tokens', ruleZh: '只读开头和最近 token', read: DUO_STREAM_READ_POSITIONS, reveal: 2 },
  ];
  const step3Panels = [
    { kind: 'before', query: DUO_QUERY_BEFORE },
    { kind: 'after', query: DUO_QUERY_AFTER },
  ];
  const step3State = (panel: string, position: number) => {
    if (panel === 'before') {
      if (DUO_SINK_POSITIONS.includes(position)) return 'sink';
      if (DUO_RECENT_BEFORE.includes(position)) return 'recent';
      return 'skipped';
    }
    if (phase === 0) return 'idle';
    if (DUO_SINK_POSITIONS.includes(position)) return 'sink';
    if (phase === 1) {
      if (DUO_RECENT_BEFORE.includes(position)) return 'recent';
      if (position === DUO_QUERY_AFTER) return 'incoming';
      return 'skipped';
    }
    if (DUO_RECENT_AFTER.includes(position)) return 'recent';
    return 'skipped';
  };
  const step3Fill = (state: string) => state === 'sink' ? 'var(--accent)' : state === 'recent' ? 'var(--gen)' : state === 'skipped' ? 'var(--muted)' : 'var(--bg)';
  const step4CellState = (query: number, key: number) => {
    const cell = DUO_STEP4_QUERY_CELLS[query];
    if (cell.future.includes(key)) return 'future';
    if (phase < DUO_STEP4_CHUNK_PHASES[Math.floor(query / 3)]) return 'waiting';
    return cell.allowed.includes(key) ? 'allowed' : 'skipped';
  };
  const step4ChunkState = (index: number) => {
    if (phase < DUO_STEP4_CHUNK_PHASES[index]) return 'waiting';
    if (index === 0 || phase > DUO_STEP4_CHUNK_PHASES[index]) return 'after';
    return 'during';
  };
  const step4Cache = (index: number) => {
    const state = step4ChunkState(index);
    if (state === 'waiting') return [];
    return state === 'during' ? DUO_STEP4_CHUNKS[index].duringCache : DUO_STEP4_CHUNKS[index].afterCache;
  };
  type Step5Head = 'retrieval' | 'streaming';
  const step5Heads: Step5Head[] = ['retrieval', 'streaming'];
  const step5Cache = (kind: Step5Head) => {
    if (phase < 2) return kind === 'retrieval' ? DUO_STEP5_RETRIEVAL_BEFORE : DUO_STEP5_STREAM_BEFORE;
    if (phase < 4) return kind === 'retrieval' ? DUO_STEP5_RETRIEVAL_DURING : DUO_STEP5_STREAM_DURING;
    return kind === 'retrieval' ? DUO_STEP5_RETRIEVAL_AFTER : DUO_STEP5_STREAM_AFTER;
  };
  const step5Read = (kind: Step5Head) => phase >= 3
    ? kind === 'retrieval' ? DUO_STEP5_RETRIEVAL_READ : DUO_STEP5_STREAM_READ
    : [];
  const step5Pruned = (kind: Step5Head) => phase >= 4 && kind === 'streaming' ? DUO_STEP5_STREAM_PRUNED : [];
  const step5CellState = (kind: Step5Head, position: number) => {
    if (step5Pruned(kind).includes(position)) return 'pruned';
    if (!step5Cache(kind).includes(position)) return 'absent';
    return step5Read(kind).includes(position) ? 'read' : 'cached';
  };
  const step5Flow = (start: number) => phase >= start ? 'complete' : 'waiting';
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 30} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>
      {#if step === 0}
      <text x={phone ? 18 : 30} y="58" class="label">{phone ? t('Every query pairs with every key.', '每个 query 与每个 key 配对。') : t('Full attention pairs every query token with every key token.', '全注意力让每个 query token 与每个 key token 配对。')}</text>
      <text x={phone ? 18 : 30} y="86" class="small">{t('One query-key comparison is one score pair.', '一次 query-key 比较就是一个分数对。')}</text>
      <text x={phone ? 18 : 30} y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('token axis', 'token 轴')} <tspan fill="var(--gen)">■</tspan> {phone ? t('score-pair area · same scale', '分数对面积 · 同比例') : t('score-pair area · same scale in both panels', '分数对面积 · 两图同比例')}</text>

      {#each panels as item, panel}
        {@const x = phone ? 18 : 30 + panel * 345}
        {@const y = phone ? 130 + panel * 280 : 130}
        {@const gy = y + (phone ? 62 : 82)}
        {@const sidePx = side(item.k)}
        <rect {x} {y} width={phone ? 264 : 315} height={phone ? 255 : 400} rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x={x + 20} y={y + 28} class="tiny strong">{item.k}k {t('TOKENS · ONE ATTENTION HEAD', '个 token · 一个 attention head')}</text>
        <text x={x + 20} y={y + 50} class="tiny">n = {item.k}k = {item.k} × 1,024 = {fmt(item.tokens)} {t('tokens', '个 token')}</text>
        <line x1={x + 20} y1={gy} x2={x + 20 + sidePx} y2={gy} stroke="var(--accent)" stroke-width="3" />
        {#if !phone}
          <text x={x + 20} y={gy - 10} class="tiny">{phase >= 1 ? t('keys → · queries ↓ · n each', 'keys → · queries ↓ · 各 n 个') : t('n key tokens →', 'n 个 key token →')}</text>
        {/if}
        <line x1={x + 20} y1={gy} x2={x + 20} y2={gy + sidePx} stroke="var(--accent)" stroke-width="3" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms" />
        <rect data-score-grid={item.k} data-side={sidePx} x={x + 20} y={gy} width={sidePx} height={sidePx}
          fill={phase >= 2 ? 'var(--gen)' : 'var(--bg)'} stroke="var(--gen)" stroke-width="1.5"
          opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms, fill 300ms" />
        <text x={x + 20} y={y + (phone ? 229 : 355)} class="small" opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">{phone ? t('queries × keys', 'query × key') : t('score pairs', '分数对')} = n × n = n²</text>
        <text x={x + 20} y={y + (phone ? 247 : 382)} class="tiny" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">{fmt(item.tokens)} × {fmt(item.tokens)} = {fmt(item.pairs)}</text>
      {/each}

      <text x={W / 2} y={phone ? 700 : 550} text-anchor="middle" class="result" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">{fmt(DUO_LONG_TOKENS)} ÷ {fmt(DUO_SHORT_TOKENS)} = {DUO_LENGTH_RATIO}× {t('tokens', '个 token')}</text>
      <text x={W / 2} y={phone ? 726 : 578} text-anchor="middle" class="result" opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">{DUO_LENGTH_RATIO} × {DUO_LENGTH_RATIO} = {fmt(DUO_SCORE_PAIR_RATIO)}× {t('score pairs', '分数对')}</text>
      {#if phone}
        <text x={W / 2} y="756" text-anchor="middle" class="small strong" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">{t('Could different attention heads', '不同的 attention head')}</text>
        <text x={W / 2} y="778" text-anchor="middle" class="small strong" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">{t('need different amounts of context?', '需要不同长度的上下文吗？')}</text>
      {:else}
        <text x={W / 2} y="612" text-anchor="middle" class="small strong" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">{t('Could different attention heads need different amounts of context?', '不同的 attention head 需要不同长度的上下文吗？')}</text>
      {/if}
      {/if}

      {#if step === 1}
        <text x={phone ? 18 : 30} y={phone ? 46 : 58} class="label">{t('Same query at token 7 · same 8-token prompt', '同一个 token 7 的 query · 同一份 8 token prompt')}</text>
        <text x={phone ? 18 : 30} y={phone ? 66 : 86} class="small">{t('Each cell is one key position the head can read.', '每格是一个可供 head 读取的 key 位置。')}</text>
        <text x={phone ? 18 : 30} y={phone ? 84 : 114} class="tiny"><tspan fill="var(--accent)">■</tspan> {t('read', '读取')} <tspan fill="var(--muted)">■</tspan> {t('skipped', '跳过')}</text>
        {#each headExamples as head, panel}
          {@const x = phone ? 18 : 30 + panel * 345}
          {@const y = phone ? 92 + panel * 80 : 140}
          {@const cellY = y + (phone ? 34 : 82)}
          {@const cellW = phone ? 24 : 30}
          {@const stride = phone ? 28 : 34}
          <rect {x} {y} width={phone ? 264 : 315} height={phone ? 74 : 250} rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x={x + 20} y={y + (phone ? 16 : 28)} class="small strong">{t(head.title, head.titleZh)}</text>
          <text x={x + 20} y={y + (phone ? 30 : 50)} class="tiny">{t(head.rule, head.ruleZh)}</text>
          {#each DUO_CONTEXT_POSITIONS as position}
            {@const read = phase >= head.reveal && head.read.includes(position)}
            {@const skipped = phase >= head.reveal && !head.read.includes(position)}
            <rect data-head={head.kind} data-position={position} data-read={read} data-skipped={skipped}
              x={x + 20 + position * stride} y={cellY} width={cellW} height={phone ? 20 : 42} rx="4"
              fill={read ? 'var(--accent)' : skipped ? 'var(--muted)' : 'var(--bg)'}
              fill-opacity={read ? 0.28 : skipped ? 0.18 : 1}
              stroke={read ? 'var(--accent)' : 'var(--line)'} style="transition: fill 300ms, stroke 300ms" />
            <text x={x + 20 + position * stride + cellW / 2} y={cellY + (phone ? 14 : 27)} text-anchor="middle" class="celltext">{position}</text>
          {/each}
          <text data-head-count={head.kind} x={x + 20} y={y + (phone ? 70 : 154)} class="tiny strong" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">
            {head.kind === 'retrieval'
              ? t(`${DUO_RETRIEVAL_READ_COUNT} of ${DUO_CONTEXT_POSITIONS.length} read`, `读取 ${DUO_RETRIEVAL_READ_COUNT} / ${DUO_CONTEXT_POSITIONS.length} 个`)
              : phone
                ? t(`${DUO_STREAM_FIRST_COUNT} + ${DUO_STREAM_RECENT_COUNT} = ${DUO_STREAM_READ_COUNT} read · ${DUO_STREAM_SKIPPED_COUNT} skipped`, `${DUO_STREAM_FIRST_COUNT} + ${DUO_STREAM_RECENT_COUNT} = 读 ${DUO_STREAM_READ_COUNT} · 跳过 ${DUO_STREAM_SKIPPED_COUNT}`)
                : t(`${DUO_STREAM_FIRST_COUNT} first + ${DUO_STREAM_RECENT_COUNT} recent = ${DUO_STREAM_READ_COUNT} read`, `开头 ${DUO_STREAM_FIRST_COUNT} + 最近 ${DUO_STREAM_RECENT_COUNT} = 读取 ${DUO_STREAM_READ_COUNT} 个`)}
          </text>
          {#if head.kind === 'streaming' && !phone}
            <text x={x + 20} y={y + 180} class="tiny" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">{t(`${DUO_STREAM_SKIPPED_COUNT} middle positions skipped`, `跳过中间 ${DUO_STREAM_SKIPPED_COUNT} 个位置`)}</text>
          {/if}
        {/each}
        {#if !phone || phase < 4}
          <text data-context-comparison x={W / 2} y={phone ? 262 : 438} text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">{DUO_CONTEXT_POSITIONS.length} {t('read', '读取')} vs {DUO_STREAM_READ_COUNT} {t('read', '读取')} · {DUO_CONTEXT_POSITIONS.length} − {DUO_STREAM_READ_COUNT} = {DUO_STREAM_SKIPPED_COUNT} {t('skipped', '跳过')}</text>
        {/if}
        <text x={W / 2} y={phone ? 262 : 480} text-anchor="middle" class="small strong" opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">{t('Why keep the first 2 tokens?', '为什么保留开头 2 个 token？')}</text>
      {/if}

      {#if step === 2}
        <text x={phone ? 18 : 30} y={phone ? 46 : 58} class="label">{phone ? t('sink = early tokens still read later', 'sink = 后面 query 仍读的开头 token') : t('attention sink = an early token that keeps receiving attention', 'attention sink = 持续获得注意力的开头 token')}</text>
        <text x={phone ? 18 : 30} y={phone ? 66 : 86} class="small">{t('recent window = the latest 3 positions', 'recent window = 最近 3 个位置')}</text>
        <text x={phone ? 18 : 30} y={phone ? 84 : 114} class="tiny"><tspan fill="var(--accent)">■</tspan> {t('sink', 'sink')} <tspan fill="var(--gen)">■</tspan> {t('recent', 'recent')} <tspan fill="var(--muted)">■</tspan> {t('not kept', '不保留')}</text>
        {#each step3Panels as panel, index}
          {@const x = phone ? 18 : 30 + index * 345}
          {@const y = phone ? 92 + index * 80 : 140}
          {@const cellY = y + (phone ? 34 : 82)}
          {@const cellW = phone ? 20 : 26}
          {@const stride = phone ? 24 : 30}
          <rect {x} {y} width={phone ? 264 : 315} height={phone ? 74 : 250} rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x={x + 20} y={y + (phone ? 16 : 28)} class="small strong">{panel.kind === 'before' ? t(`BEFORE · query at token ${panel.query}`, `之前 · token ${panel.query} 的 query`) : t(`AFTER · query at token ${panel.query}`, `之后 · token ${panel.query} 的 query`)}</text>
          <text x={x + 20} y={y + (phone ? 30 : 50)} class="tiny">{panel.kind === 'before' ? t(`sink ${DUO_SINK_POSITIONS.join(', ')} + latest ${DUO_STREAM_RECENT_COUNT}`, `sink ${DUO_SINK_POSITIONS.join('、')} + 最近 ${DUO_STREAM_RECENT_COUNT} 个`) : t(`${DUO_SINK_POSITIONS.join(', ')} stay · ${DUO_RECENT_BEFORE[0]} can leave`, `${DUO_SINK_POSITIONS.join('、')} 保留 · ${DUO_RECENT_BEFORE[0]} 可离开`)}</text>
          {#each (panel.kind === 'before' ? DUO_CONTEXT_POSITIONS : DUO_STEP3_POSITIONS) as position}
            {@const state = step3State(panel.kind, position)}
            <rect data-step3-panel={panel.kind} data-position={position} data-step3-state={state}
              x={x + 20 + position * stride} y={cellY} width={cellW} height={phone ? 20 : 42} rx="4"
              fill={step3Fill(state)} fill-opacity={state === 'sink' || state === 'recent' ? 0.28 : state === 'skipped' ? 0.18 : 1}
              stroke={state === 'sink' ? 'var(--accent)' : state === 'recent' || state === 'incoming' ? 'var(--gen)' : 'var(--line)'}
              stroke-dasharray={state === 'incoming' ? '4 3' : undefined} style="transition: fill 300ms, stroke 300ms" />
            <text x={x + 20 + position * stride + cellW / 2} y={cellY + (phone ? 14 : 27)} text-anchor="middle" class="celltext">{position}</text>
          {/each}
          <text data-step3-count={panel.kind} x={x + 20} y={y + (phone ? 70 : 154)} class="tiny strong" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">
            {panel.kind === 'before'
              ? t(`${DUO_SINK_POSITIONS.length} sink + ${DUO_RECENT_BEFORE.length} recent = ${DUO_STEP3_KEPT_COUNT} kept`, `${DUO_SINK_POSITIONS.length} sink + ${DUO_RECENT_BEFORE.length} recent = 保留 ${DUO_STEP3_KEPT_COUNT}`)
              : t(`${DUO_RECENT_BEFORE[0]} leaves · still ${DUO_STEP3_KEPT_COUNT} kept`, `${DUO_RECENT_BEFORE[0]} 离开 · 仍保留 ${DUO_STEP3_KEPT_COUNT}`)}
          </text>
        {/each}
        {#if !phone || phase < 4}
          <text data-step3-summary x={W / 2} y={phone ? 262 : 438} text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">{phone ? t(`${DUO_SINK_POSITIONS.join(', ')} stay · ${DUO_RECENT_BEFORE[0]} out · ${DUO_STEP3_KEPT_COUNT} kept`, `${DUO_SINK_POSITIONS.join('、')} 保留 · ${DUO_RECENT_BEFORE[0]} 离开 · 保留 ${DUO_STEP3_KEPT_COUNT}`) : t(`${DUO_SINK_POSITIONS.length} sink + ${DUO_RECENT_AFTER.length} recent = ${DUO_STEP3_KEPT_COUNT} kept · token ${DUO_RECENT_BEFORE[0]} leaves`, `${DUO_SINK_POSITIONS.length} sink + ${DUO_RECENT_AFTER.length} recent = 保留 ${DUO_STEP3_KEPT_COUNT} · token ${DUO_RECENT_BEFORE[0]} 离开`)}</text>
        {/if}
        <text x={W / 2} y={phone ? 262 : 480} text-anchor="middle" class="small strong" opacity={phase >= 4 ? 1 : 0} style="transition: opacity 300ms">{phone ? t(`How does chunked prefill fill these ${DUO_STEP3_KEPT_COUNT} slots?`, `chunked prefill 怎样填入这 ${DUO_STEP3_KEPT_COUNT} 格？`) : t(`How does chunked prefill fill these ${DUO_STEP3_KEPT_COUNT} slots without a memory spike?`, `chunked prefill 怎样填入这 ${DUO_STEP3_KEPT_COUNT} 格而不抬高显存峰值？`)}</text>
      {/if}

      {#if step === 3}
        <defs>
          <pattern id="duo-step4-future" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="6" stroke="var(--muted)" stroke-width="2" opacity="0.35" />
          </pattern>
        </defs>
        {@const gridX = phone ? 44 : 66}
        {@const gridY = phone ? 130 : 174}
        {@const cell = phone ? 14 : 24}
        <text x={phone ? 18 : 30} y={phone ? 48 : 58} class="label" opacity={phone && phase >= 5 ? 0 : 1}>{t('chunked prefill = process 3 queries at a time', 'chunked prefill = 每次处理 3 个 query')}</text>
        {#if phone}<text x="18" y="48" class="small strong" opacity={phase >= 5 ? 1 : 0} style="transition: opacity 300ms">{t('3 chunks done · next: decode token 9', '3 块完成 · 下一步 decode token 9')}</text>{/if}
        <text x={phone ? 18 : 30} y={phone ? 66 : 80} class="small">{phone ? t('position_ids = q (absolute query position)', 'position_ids = q（query 的绝对位置）') : t('position_ids = absolute query positions · recent 3 includes the query', 'position_ids = query 的绝对位置 · 最近 3 格包含当前 query')}</text>
        <text x={phone ? 18 : 30} y={phone ? 84 : 102} class="tiny">{phone ? t('recent 3 = q−2…q · key≤q · sink OR recent', 'recent 3 = q−2…q · key≤q · sink 或 recent') : t('causal rule: key ≤ query; then sink OR latest 3', '因果规则：key ≤ query，再取 sink 或最近 3 格')}</text>
        <text x={phone ? 18 : 30} y={phone ? 96 : 124} class="tiny">
          {#if phase >= 1}<tspan fill="var(--accent)">■</tspan> {t('causal+stream', '因果+stream')} {/if}
          {#if phase >= 2}<tspan fill="var(--muted)">■</tspan> {t('causal only', '仅因果')} {/if}
          {#if phase < 5}<tspan>□</tspan> {t('wait', '待算')} {/if}
          <tspan>░</tspan> {t('future', '未来')}
          {#if phase >= 1}<tspan fill="var(--gen)">■</tspan> KV{/if}
        </text>
        <text x={gridX + cell * 4.5} y={gridY - (phone ? 20 : 30)} text-anchor="middle" class="tiny strong">{t('keys →', 'key →')}</text>
        {#if !phone}<text x={gridX - 48} y={gridY - 30} class="tiny strong">{t('queries ↓', 'query ↓')}</text>{/if}
        {#each DUO_STEP4_POSITIONS as key}
          <text x={gridX + key * cell + cell / 2} y={gridY - (phone ? 7 : 10)} text-anchor="middle" class="celltext">{key}</text>
        {/each}
        {#each (phone ? DUO_STEP4_QUERY_CELLS.slice(5) : DUO_STEP4_QUERY_CELLS) as row, rowIndex}
          <text x={gridX - 10} y={gridY + (phone ? rowIndex : row.query) * cell + cell * 0.72} text-anchor="end" class="celltext">{phone ? `q${row.query}` : row.query}</text>
          {#each DUO_STEP4_POSITIONS as key}
            {@const state = step4CellState(row.query, key)}
            <rect data-step4-cell={`${row.query}-${key}`} data-step4-state={state}
              x={gridX + key * cell} y={gridY + (phone ? rowIndex : row.query) * cell} width={cell - 1} height={cell - 1} rx="1.5"
              fill={state === 'allowed' ? 'var(--accent)' : state === 'skipped' ? 'var(--muted)' : state === 'future' ? 'url(#duo-step4-future)' : 'var(--bg)'}
              fill-opacity={state === 'allowed' ? 0.32 : state === 'skipped' ? 0.22 : 1}
              stroke={state === 'allowed' ? 'var(--accent)' : state === 'skipped' ? 'var(--muted)' : 'var(--line)'}
              stroke-dasharray={state === 'future' ? '2 2' : undefined} />
          {/each}
        {/each}
        {#each DUO_STEP4_CHUNKS as chunk, index}
          {#if !phone}<text x={gridX - 36} y={gridY + (index * 3 + 1.5) * cell} text-anchor="middle" class="tiny strong">{chunk.id}</text>{/if}
          {@const state = step4ChunkState(index)}
          {@const cache = step4Cache(index)}
          {@const cardX = phone ? 12 + index * 92 : 330}
          {@const cardY = phone ? 194 : 150 + index * 125}
          <rect data-step4-chunk={chunk.id} data-step4-chunk-state={state}
            x={cardX} y={cardY} width={phone ? 86 : 360} height={phone ? 40 : 110} rx="8"
            fill="var(--bg)" stroke={state === 'waiting' ? 'var(--line)' : 'var(--fg)'} stroke-width={state === 'waiting' ? 1 : 1.5} />
          {#if phone}
            <text x={cardX + 6} y={cardY + 12} class="tiny strong">{chunk.id} {chunk.queries[0]}–{chunk.queries[chunk.queries.length - 1]}{state === 'waiting' ? '' : ` · ${chunk.allowedPairs}/${chunk.fullPairs}`}</text>
            {#each DUO_STEP4_POSITIONS as position}
              <rect data-step4-cache={chunk.id} data-position={position} data-cached={cache.includes(position)}
                x={cardX + 6 + position * 7} y={cardY + 18} width="6" height="6" rx="1"
                fill={cache.includes(position) ? 'var(--gen)' : 'var(--bg)'} fill-opacity={cache.includes(position) ? 0.35 : 1}
                stroke={cache.includes(position) ? 'var(--gen)' : 'var(--line)'} />
            {/each}
            <text x={cardX + 6} y={cardY + 36} class="tiny">{state === 'waiting' ? t('waiting', '待算') : t(state === 'during' ? 'during' : 'after', state === 'during' ? '块中' : '块后')} · {cache.length} KV</text>
          {:else}
            <text x={cardX + 16} y={cardY + 23} class="small strong">CHUNK {chunk.id} · position_ids {chunk.queries.join(', ')}</text>
            <text data-step4-pairs={chunk.id} x={cardX + 16} y={cardY + 45} class="tiny">{state === 'waiting' ? t('waiting for its queries', '等待本块 query') : t(`allowed / full causal = ${chunk.allowedPairs} / ${chunk.fullPairs}`, `保留 / 全因果 = ${chunk.allowedPairs} / ${chunk.fullPairs}`)}</text>
            {#each DUO_STEP4_POSITIONS as position}
              <rect data-step4-cache={chunk.id} data-position={position} data-cached={cache.includes(position)}
                x={cardX + 16 + position * 24} y={cardY + 56} width="18" height="18" rx="3"
                fill={cache.includes(position) ? 'var(--gen)' : 'var(--bg)'} fill-opacity={cache.includes(position) ? 0.35 : 1}
                stroke={cache.includes(position) ? 'var(--gen)' : 'var(--line)'} />
              <text x={cardX + 25 + position * 24} y={cardY + 69} text-anchor="middle" class="celltext">{position}</text>
            {/each}
            <text x={cardX + 16} y={cardY + 96} class="tiny">
              {state === 'waiting' ? t('cache not computed yet', '尚未计算 cache') : index === 0 ? t(`after · ${cache.length} KV · sink and recent overlap`, `块后 · ${cache.length} 格 KV · sink 与 recent 重叠`) : state === 'during' && index === 1 ? t(`during · ${cache.length} KV · q3,q4 read 2; q5 masks it`, `块中 · ${cache.length} 格 KV · q3、q4 读 2；q5 不读`) : state === 'during' ? t(`during · ${cache.length} KV · 4 and 5 stay for q6 and q7`, `块中 · ${cache.length} 格 KV · q6、q7 仍需 4、5`) : t(`after · ${cache.length} KV · ${chunk.pruned.join(', ')} pruned`, `块后 · ${cache.length} 格 KV · 裁掉 ${chunk.pruned.join('、')}`)}
            </text>
          {/if}
        {/each}
        <text data-step4-summary x={W / 2} y={phone ? 246 : 540} text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0} style="transition: opacity 300ms">
          {phone ? DUO_STEP4_PHONE_SUMMARY : $lang === 'zh' ? `${DUO_STEP4_FULL_PAIRS} 因果 = ${DUO_STEP4_ALLOWED_PAIRS} 保留 + ${DUO_STEP4_SKIPPED_PAIRS} 遮住` : `${DUO_STEP4_FULL_PAIRS} causal = ${DUO_STEP4_ALLOWED_PAIRS} allowed + ${DUO_STEP4_SKIPPED_PAIRS} masked`}
        </text>
        {#if !phone}<text x={W / 2} y="568" text-anchor="middle" class="small strong" opacity={phase >= 5 ? 1 : 0} style="transition: opacity 300ms">
          {t('Streaming KV is {0,1,6,7,8}. What changes when token 9 decodes?', 'streaming KV 是 {0,1,6,7,8}。token 9 decode 时会发生什么？')}
        </text>{/if}
      {/if}

      {#if step === 4}
        <text x={phone ? 18 : 30} y={phone ? 48 : 58} class="label">{t(`decode token ${DUO_STEP5_TOKEN} = one token after Step 4's prompt`, `decode token ${DUO_STEP5_TOKEN} = 在第 4 步 prompt 后再加 1 个 token`)}</text>
        <text x={phone ? 18 : 30} y={phone ? 64 : 82} class="small">{t("head slice = one head group's Q, K, V columns", 'head slice = 一组 head 对应的 Q、K、V 列')}</text>
        {#if !phone}<text x="30" y="106" class="tiny">
          <tspan fill="var(--gen)">■</tspan> {t('KV cached', 'KV 已缓存')}
          {#if phase >= 3}<tspan fill="var(--accent)">□</tspan> {t('q9 reads', 'q9 读取')}{/if}
          <tspan fill="var(--muted)">■</tspan> {t('not read after token 9', 'token 9 后不读')}
        </text>{/if}

        {#if phone}
          <g data-step5-flow="split" data-state={step5Flow(1)}>
            <rect x="60" y="92" width="180" height="26" rx="7" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="150" y="109" text-anchor="middle" class="tiny strong">Q, K, V · {t('split by head', '按 head 拆分')}</text>
            {#if phase >= 1}
              <line x1="112" y1="118" x2="79" y2="126" stroke="var(--accent)" />
              <line x1="188" y1="118" x2="221" y2="126" stroke="var(--accent)" />
            {/if}
          </g>
          {#each step5Heads as kind, index}
            {@const x = 12 + index * 142}
            {@const cache = step5Cache(kind)}
            <g data-step5-phone={kind} data-cache={cache.join(',')} data-read={step5Read(kind).join(',')} data-pruned={step5Pruned(kind).join(',')}>
              <rect {x} y="126" width="134" height="118" rx="8" fill="var(--panel)" stroke="var(--line)" />
              <text x={x + 8} y="142" class="tiny strong">{kind === 'retrieval' ? 'RETRIEVAL' : 'STREAMING'}</text>
              <text x={x + 8} y="156" class="tiny">{kind === 'retrieval' ? t('head group · full', 'head 组 · 全量') : t('head group · sink+recent', 'head 组 · sink+recent')}</text>
              <text x={x + 8} y="172" class="tiny">{kind === 'retrieval' ? t('before 0–8 · 9 KV', '之前 0–8 · 9 格') : t('before 0,1,6,7,8 · 5', '之前 0、1、6、7、8 · 5 格')}</text>
              <text x={x + 8} y="188" class="tiny">
                {#if phase >= 2}{kind === 'retrieval' ? t('cache 0–9 · 10 KV', 'cache 0–9 · 10 格') : t('+9 → 6 KV', '加入 9 → 6 格')}{:else}{t('append 9 · wait', '加入 9 · 等待')}{/if}
              </text>
              <text x={x + 8} y="204" class="tiny">
                {#if phase >= 3}{kind === 'retrieval' ? t('q9: all 10 read', 'q9：读取全部 10 格') : t('read 0,1,7,8,9', '读取 0、1、7、8、9')}{:else}{t('q9 read · wait', 'q9 读取 · 等待')}{/if}
              </text>
              <text x={x + 8} y="220" class="tiny">
                {#if phase >= 4}{kind === 'retrieval' ? t('after: 10 KV', '之后：10 格') : t('drop position 6 → 5 KV', '丢掉位置 6 → 5 格')}{:else}{t('after · wait', '之后 · 等待')}{/if}
              </text>
              <text x={x + 8} y="236" class="tiny strong" data-step5-flow="outputs" data-state={step5Flow(5)}>{phase >= 5 ? `${kind === 'retrieval' ? 'y_R' : 'y_S'} · ${t('attention output', '注意力输出')}` : `${kind === 'retrieval' ? 'y_R' : 'y_S'} · ${t('waiting', '等待')}`}</text>
            </g>
          {/each}
          <g data-step5-flow="concat" data-state={step5Flow(6)}>
            <rect x="12" y="252" width="276" height="48" rx="8" fill={phase >= 6 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase >= 6 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase >= 6 ? undefined : '4 3'} />
            <text x="24" y="269" class="tiny strong">{phase >= 6 ? `concat = ${t('join y_R + y_S by head', '按 head 拼接 y_R + y_S')}` : t('concat · waiting for both outputs', 'concat · 等待两类输出')}</text>
            <text x="24" y="289" class="tiny" data-step5-flow="projection" data-state={step5Flow(7)}>{phase < 7 ? t('O projection · waiting for concat', 'O projection · 等待 concat') : ''}</text>
          </g>
          <text data-step5-summary x="24" y="289" class="tiny" opacity={phase >= 7 ? 1 : 0} style="transition: opacity 300ms">O projection → layer output {DUO_STEP5_TOKEN}</text>
        {:else}
          <g data-step5-flow="split" data-state={step5Flow(1)}>
            <rect x="220" y="120" width="280" height="38" rx="9" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x="360" y="144" text-anchor="middle" class="small strong">Q, K, V · token {DUO_STEP5_TOKEN} · {t('split by head', '按 head 拆分')}</text>
            {#if phase >= 1}
              <line x1="292" y1="158" x2="185" y2="180" stroke="var(--accent)" stroke-width="2" />
              <line x1="428" y1="158" x2="535" y2="180" stroke="var(--accent)" stroke-width="2" />
            {/if}
          </g>
          {#each step5Heads as kind, index}
            {@const x = 20 + index * 350}
            {@const cache = step5Cache(kind)}
            <g data-step5-panel={kind}>
              <rect {x} y="180" width="330" height="250" rx="10" fill="var(--panel)" stroke="var(--line)" />
              <text x={x + 16} y="204" class="small strong">{kind === 'retrieval' ? 'RETRIEVAL-HEAD GROUP' : 'STREAMING-HEAD GROUP'}</text>
              <text x={x + 16} y="226" class="tiny">{kind === 'retrieval' ? t('full attention · all history', '全注意力 · 全部历史') : t('streaming attention · sinks + recent', '流式注意力 · sink + recent')}</text>
              <text x={x + 16} y="250" class="tiny">{kind === 'retrieval' ? t('before: 0–8 · 9 KV', '之前：0–8 · 9 格 KV') : t('before: {0,1,6,7,8} · 5 KV', '之前：{0,1,6,7,8} · 5 格 KV')}</text>
              {#each DUO_STEP5_POSITIONS as position}
                {@const state = step5CellState(kind, position)}
                <rect data-step5-cell={`${kind}-${position}`} data-step5-head={kind} data-position={position} data-step5-state={state}
                  x={x + 16 + position * 30} y="264" width="24" height="24" rx="4"
                  fill={state === 'read' || state === 'cached' ? 'var(--gen)' : 'var(--muted)'}
                  fill-opacity={state === 'read' || state === 'cached' ? 0.26 : 0.16}
                  stroke={state === 'read' ? 'var(--accent)' : state === 'cached' ? 'var(--gen)' : 'var(--muted)'}
                  stroke-width={state === 'read' ? 2.5 : 1} stroke-dasharray={state === 'pruned' ? '3 2' : undefined} />
                <text x={x + 28 + position * 30} y="281" text-anchor="middle" class="celltext">{position}</text>
              {/each}
              <text x={x + 16} y="312" class="tiny">
                {#if phase >= 2}{kind === 'retrieval' ? t('append K/V 9 → 0–9 · 10 KV', '加入 K/V 9 → 0–9 · 10 格 KV') : t('append 9: {0,1,6,7,8} + 9 → 6 KV', '加入 9：{0,1,6,7,8} + 9 → 6 格 KV')}{:else}{t('append K/V 9 · waiting', '加入 K/V 9 · 等待')}{/if}
              </text>
              <text x={x + 16} y="336" class="tiny">
                {#if phase >= 3}{kind === 'retrieval' ? t('q9 reads 0–9 · all 10 positions', 'q9 读取 0–9 · 全部 10 个位置') : t('q9 reads {0,1,7,8,9} · 6 not read', 'q9 读取 {0,1,7,8,9} · 不读 6')}{:else}{t('q9 read · waiting', 'q9 读取 · 等待')}{/if}
              </text>
              <text x={x + 16} y="360" class="tiny">
                {#if phase >= 4}{kind === 'retrieval' ? t('after: 0–9 · 10 KV · no pruning', '之后：0–9 · 10 格 KV · 不裁剪') : t('after: drop position 6 → 5 KV', '之后：丢掉位置 6 → 5 格 KV')}{:else}{t('after q9 · waiting', 'token 9 之后 · 等待')}{/if}
              </text>
              <text x={x + 16} y="384" class="tiny">{kind === 'retrieval' ? t('retrieval keeps full history', 'retrieval 保留全部历史') : t('recent 3 at q9 = {7,8,9}', 'q9 的 recent 3 = {7,8,9}')}</text>
              <text x={x + 16} y="412" class="small strong" data-step5-flow="outputs" data-state={step5Flow(5)}>{phase >= 5 ? `${kind === 'retrieval' ? 'y_R' : 'y_S'} · ${t('attention output', '注意力输出')}` : `${kind === 'retrieval' ? 'y_R' : 'y_S'} · ${t('waiting', '等待')}`}</text>
            </g>
          {/each}
          {#if phase >= 5}
            <line x1="185" y1="430" x2="292" y2="458" stroke="var(--accent)" stroke-width="2" />
            <line x1="535" y1="430" x2="428" y2="458" stroke="var(--accent)" stroke-width="2" />
          {/if}
          <g data-step5-flow="concat" data-state={step5Flow(6)}>
            <rect x="200" y="458" width="320" height="58" rx="9" fill={phase >= 6 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase >= 6 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase >= 6 ? undefined : '4 3'} />
            <text x="360" y="482" text-anchor="middle" class="small strong">{phase >= 6 ? t('CONCAT ALONG HEAD DIMENSION', '按 HEAD 维度拼接') : t('CONCAT · WAITING FOR BOTH OUTPUTS', 'CONCAT · 等待两类输出')}</text>
            <text x="360" y="505" text-anchor="middle" class="tiny">{phase >= 6 ? t('put y_R and y_S side by side', '把 y_R 和 y_S 按 head 并排拼接') : 'y_R + y_S'}</text>
          </g>
          {#if phase >= 7}<line x1="360" y1="516" x2="360" y2="536" stroke="var(--accent)" stroke-width="2" />{/if}
          <g data-step5-flow="projection" data-state={step5Flow(7)}>
            <rect x="200" y="536" width="320" height="58" rx="9" fill={phase >= 7 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase >= 7 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase >= 7 ? undefined : '4 3'} />
            <text x="360" y="560" text-anchor="middle" class="small strong">{phase >= 7 ? `O projection → layer output ${DUO_STEP5_TOKEN}` : t('O projection · waiting for concat', 'O projection · 等待 concat')}</text>
            <text x="360" y="583" text-anchor="middle" class="tiny">{t('existing output weights produce this layer’s output', '已有输出权重生成本层输出')}</text>
          </g>
          <text data-step5-summary x="360" y="620" text-anchor="middle" class="small strong" opacity={phase >= 7 ? 1 : 0} style="transition: opacity 300ms">
            {t(`split Q,K,V → two attention paths → concat → O projection → layer output ${DUO_STEP5_TOKEN}`, `拆分 Q、K、V → 两路注意力 → concat → O projection → 本层输出 ${DUO_STEP5_TOKEN}`)}
          </text>
        {/if}
      {/if}
      <text x={W / 2} y={H - (step >= 1 && !phone ? 32 : 26)} text-anchor="middle" class="footnote">{phone ? t(cur.mobileFootSource, cur.mobileFootSourceZh) : t(cur.footSource, cur.footSourceZh)}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(cur.mobileFootScope, cur.mobileFootScopeZh) : t(cur.footScope, cur.footScopeZh)}</text>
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
  .celltext { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  @media (min-width: 601px) {
    .footnote { font-size: 12px; }
    figure[data-animation-step] :is(.label, .tiny, .small, .footnote) { font-size: 14px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 11px; }
    .tiny { font-size: 11px; }
    .result { font-size: 13px; }
    .celltext { font-size: 11px; }
    figure[data-animation-step="3"] .tiny, figure[data-animation-step="3"] .celltext { font-size: 10px; }
    figure[data-animation-step="4"] .canvas { max-width: 300px; margin-inline: auto; }
  }
</style>
