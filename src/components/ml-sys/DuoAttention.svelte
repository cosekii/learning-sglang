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
  }
</style>
