<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { TRIM_WINDOW_TOKENS as WINDOW, TRIM_PREFIX_TOKENS as PREFIX, TRIM_NEW_TOKENS_PER_ROUND as NEW_PER_ROUND, TRIM_FIRST_FULL_ROUND as FIRST_FULL_ROUND, TRIM_RETAINED_TOKENS as RETAINED, TRIM_CUT_TOKENS as CUT, TRIM_SHIFTED_TOKENS as SHIFTED, TRIM_FREE_TOKENS as FREE, TRIM_ROUNDS_PER_CYCLE as ROUNDS, TRIM_NEW_TOKENS_PER_CYCLE as NEW_PER_CYCLE, TRIM_CYCLE_WITH_SHIFT as WITH_SHIFT, TRIM_AVERAGE_WITH_SHIFT as AVERAGE, TRIM_COST_RATIO as COST_RATIO, TRIM_TOKEN_EXAMPLE as TOKENS, TRIM_ROPE_DEGREES_PER_POSITION as ROPE_DEGREES, TRIM_ROPE_OLD_POSITION as ROPE_OLD_P, TRIM_ROPE_NEW_POSITION as ROPE_NEW_P, TRIM_ROPE_BASE_KEY as ROPE_BASE, TRIM_ROPE_QUERY as ROPE_QUERY, TRIM_ROPE_OLD_ANGLE as ROPE_OLD_ANGLE, TRIM_ROPE_NEW_ANGLE as ROPE_NEW_ANGLE, TRIM_ROPE_OLD_KEY as ROPE_OLD_KEY, TRIM_ROPE_NEW_KEY as ROPE_NEW_KEY, TRIM_ROPE_OLD_SCORE as ROPE_OLD_SCORE, TRIM_ROPE_NEW_SCORE as ROPE_NEW_SCORE } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const fmt = (n: number) => n.toLocaleString('en-US');
  const vec = (values: number[]) => `(${values.join(', ')})`;
  const dotWork = (left: number[], right: number[]) => `${left[0]} × (${right[0]}) + ${left[1]} × (${right[1]})`;
  const steps = [{
    caption: `After one trim, ${ROUNDS} rounds process ${fmt(WITH_SHIFT)} tokens, including ${fmt(SHIFTED)} shifted tokens. The average is ${fmt(AVERAGE)} per round, ${COST_RATIO} times the earlier append-only rounds.`,
    captionZh: `裁剪后，${ROUNDS} 轮处理 ${fmt(WITH_SHIFT)} 个 token。平均每轮 ${fmt(AVERAGE)}，是之前追加轮的 ${COST_RATIO} 倍。`,
    title: 'Token calculations after a trim', titleZh: '裁剪后的 token 计算量',
    mobileTitle: 'After one trim', mobileTitleZh: '一次裁剪后',
    foot: 'Constructed 32-round cycles · token counts, not latency or official harness behavior.',
    footZh: '32 轮构造周期 · 只数 token，不代表耗时或官方 harness 行为。',
    mobileFoot: 'Constructed counts · not official harness behavior.', mobileFootZh: '构造计数 · 非官方 harness 行为。',
    phaseCount: 5, desktopH: 660, phoneH: 270,
  }, {
    caption: `Before trimming, each round appends ${fmt(NEW_PER_ROUND)} tokens to the old prompt. Prefix reuse leaves only those ${fmt(NEW_PER_ROUND)} for prefill.`,
    captionZh: `裁剪前，每轮在旧 prompt 后加 ${fmt(NEW_PER_ROUND)} 个 token。复用前缀后，只需 prefill 这些新 token。`,
    title: 'Append a tail, reuse the old KV', titleZh: '接上尾部，复用旧 KV',
    mobileTitle: 'Append 3,000', mobileTitleZh: '每轮追加 3,000',
    foot: 'Same constructed example · bar lengths show total prompt tokens on one scale.',
    footZh: '同一构造例 · 各柱用同一比例表示 prompt 总 token 数。',
    mobileFoot: 'One token scale · constructed example.', mobileFootZh: '同一 token 比例 · 构造例。',
    phaseCount: 4, desktopH: 650, phoneH: 270,
  }, {
    caption: `This trim keeps 75% of ${fmt(WINDOW)} tokens. The ${fmt(FREE)} free slots hold ${ROUNDS} rounds of ${fmt(NEW_PER_ROUND)} new tokens.`,
    captionZh: `这次裁剪保留 ${fmt(WINDOW)} 的 75%。空出的 ${fmt(FREE)} 个位置，够 ${ROUNDS} 轮各加 ${fmt(NEW_PER_ROUND)} 个 token。`,
    title: 'Keep 75%, open 32 rounds', titleZh: '保留 75%，腾出 32 轮空间',
    mobileTitle: '75% kept · 32 rounds', mobileTitleZh: '保留 75% · 32 轮',
    foot: 'Constructed trim · 75% is not the official NL2repo message-retention rule.',
    footZh: '构造裁剪 · 75% 不是 NL2repo 官方的消息保留规则。',
    mobileFoot: 'Constructed 75% trim · not official.', mobileFootZh: '构造 75% 裁剪 · 非官方规则。',
    phaseCount: 4, desktopH: 700, phoneH: 270,
  }, {
    caption: 'Removing a middle block moves every later token left. Their token IDs stay the same, but their positions change.',
    captionZh: '删掉中间一段后，后面的 token 都向左移。token 本身没变，位置却变了。',
    title: 'The tokens stay; their positions move', titleZh: 'token 没变，位置变了',
    mobileTitle: 'Same IDs · new positions', mobileTitleZh: '同一 token · 新位置',
    foot: 'Six constructed tokens illustrate the middle cut; positions are zero-based.',
    footZh: '六个构造 token 展示中间裁剪；position 从 0 开始编号。',
    mobileFoot: 'Constructed tokens · positions from 0.', mobileFootZh: '构造 token · position 从 0 开始。',
    phaseCount: 4, desktopH: 700, phoneH: 270,
  }, {
    caption: 'RoPE rotates query and key vectors by position. After tool moves to p2, its p4 K/V pair must be recomputed.',
    captionZh: 'RoPE 按位置旋转 query 和 key。tool 移到 p2 后，p4 的这对 K/V 要重算。',
    title: 'A new position needs a new key', titleZh: '新位置需要新的 key',
    mobileTitle: 'New position · new key', mobileTitleZh: '新位置 · 新 key',
    foot: 'RoPE rotates Q/K, not V · a mismatched K prevents reuse of the cached pair.',
    footZh: 'RoPE 旋转 Q/K，不旋转 V · K 不匹配使这对缓存 K/V 不能复用。',
    mobileFoot: 'RoPE: Q/K, not V · recompute mismatched K.', mobileFootZh: 'RoPE 管 Q/K，不管 V · K 不匹配就重算。',
    phaseCount: 4, desktopH: 700, phoneH: 270,
  }, {
    caption: `After trimming, ${fmt(PREFIX)} tokens keep old KV, but ${fmt(SHIFTED)} tokens need new KV. The next ${ROUNDS} rounds average ${fmt(AVERAGE)} prefill tokens.`,
    captionZh: `裁剪后，${fmt(PREFIX)} 个前缀 token 继续用缓存，${fmt(SHIFTED)} 个移动 token 重算 KV。接下来 ${ROUNDS} 轮平均每轮 prefill ${fmt(AVERAGE)} 个。`,
    title: 'Reuse 24,000, recompute 264,000', titleZh: '复用 24,000，重算 264,000',
    mobileTitle: '24K reused · 264K recomputed', mobileTitleZh: '24K 复用 · 264K 重算',
    foot: 'Chapter closes · constructed token account; other KV storage layouts and latency are not covered.',
    footZh: '本章收尾 · 构造 token 账；不展开其他 KV 存储布局和耗时。',
    mobileFoot: 'Chapter closes · no storage layouts or timing.', mobileFootZh: '本章收尾 · 不讲存储布局和耗时。',
    phaseCount: 4, desktopH: 700, phoneH: 278,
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
  const PHASE_MS = 1200, REST_MS = 2800;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  const repeats = (index: number) => [0, 1, 2, 3, 4, 5].includes(index);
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
  const barMax = $derived(phone ? 220 : 250);
  const scale = $derived(barMax / WITH_SHIFT);
  const newWidth = $derived(NEW_PER_CYCLE * scale);
  const shiftedWidth = $derived(SHIFTED * scale);
  const promptScale = $derived(barMax / WINDOW);
  const roundOneCachedWidth = $derived(PREFIX * promptScale);
  const fullCachedWidth = $derived((WINDOW - NEW_PER_ROUND) * promptScale);
  const newTokenWidth = $derived(NEW_PER_ROUND * promptScale);
  const tokenX = (index: number) => (phone ? 30 + index * 42 : 42 + index * 108);
  const tokenWidth = $derived(phone ? 36 : 96);
  const shiftedIndex = (index: number) => TOKENS.slice(0, index).filter((token) => !token.removed).length;
  const summaryRetainedWidth = $derived(RETAINED * scale);
  const prefixWidth = $derived(PREFIX * scale);
  const layoutX = $derived(phone ? 38 : 60);
  const layoutWidth = $derived(phone ? 220 : 600);
  const layoutScale = $derived(layoutWidth / WINDOW);
  const layoutPrefixWidth = $derived(PREFIX * layoutScale);
  const layoutCutWidth = $derived(CUT * layoutScale);
  const layoutShiftedWidth = $derived(SHIFTED * layoutScale);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={cur.phaseCount - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}>
      {#if !reduceMotion && repeats(step)}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={4} />{/if}
      <text x={phone ? 18 : 30} y="30" class="title">{phone ? t(cur.mobileTitle, cur.mobileTitleZh) : t(cur.title, cur.titleZh)}</text>

      {#if step === 0}
        {#if phone}
          <text x="200" y="30" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('new', '新')} <tspan fill="var(--gen)">■</tspan> {t('shifted', '移动')}</text>
          <text x="18" y="46" class="small">{t('KV = key + value vectors · cache = saved pairs', 'KV = key + value 向量 · cache = 保存的一对')}</text>
          <text x="18" y="60" class="small">{t('prefill = compute K/V without a valid cached pair', 'prefill = 没有有效缓存对时计算 K/V')}</text>
          <text x="18" y="74" class="label">{t('constructed · window = prompt capacity', '构造例 · window = prompt 容量')}</text>
          <text x="18" y="88" class="small">24,000 {t('system prompt + tool guide', 'system prompt + 工具指南')}</text>
          <text x="18" y="102" class="small" opacity={phase >= 1 ? 1 : 0}>+3,000 × 120 → 384,000 {t('full', '装满')}</text>
          <text x="18" y="116" class="tiny" opacity={phase >= 2 ? 1 : 0}>{t('trim = drop', 'trim = 删除')} 96,000 → 288,000 {t('kept', '保留')}</text>
          <text x="18" y="130" class="tiny" opacity={phase >= 2 ? 1 : 0}>24,000 {t('stay', '不动')} + 264,000 {t('shift', '左移')} → {t('new KV', '新 KV')}</text>
          <g opacity={phase >= 3 ? 1 : 0}>
            <text x="18" y="144" class="tiny strong">{t('PREVIOUS 32 · BEFORE TRIM', '本次裁剪前 · 过去 32 轮')}</text>
            <text x="18" y="158" class="tiny">32 × 3,000 = 96,000</text>
            <rect x="38" y="166" width={barMax} height="10" rx="3" fill="var(--bg)" stroke="var(--line)" />
          </g>
          <rect data-new-bar="0" x="38" y="166" width={phase >= 3 ? newWidth : 0} height="10" rx="3" fill="var(--accent)" />
          <text x="18" y="190" class="tiny" opacity={phase >= 2 ? 1 : 0}>{fmt(WINDOW)} × 75% − {fmt(PREFIX)} = {fmt(SHIFTED)} {t('shifted', '左移')}</text>
          <g opacity={phase >= 3 ? 1 : 0}>
            <text x="18" y="204" class="tiny strong">{t('NEXT 32 · AFTER TRIM', '本次裁剪后 · 接下来 32 轮')}</text>
            <text x="18" y="218" class="tiny">96,000 + 264,000 = 360,000 · ÷ 32 = 11,250</text>
            <rect x="38" y="226" width={barMax} height="10" rx="3" fill="var(--bg)" stroke="var(--line)" />
          </g>
          <rect data-new-bar="1" x="38" y="226" width={phase >= 3 ? newWidth : 0} height="10" rx="3" fill="var(--accent)" />
          <rect data-shift-bar x={38 + newWidth} y="226" width={phase >= 2 ? shiftedWidth : 0} height="10" fill="var(--gen)" />
          <text data-cost-ratio x="18" y="246" class="tiny strong" opacity={phase >= 4 ? 1 : 0}>{COST_RATIO}× · {t('Why prefill only the new tail?', '为什么只 prefill 新尾部？')}</text>
        {:else}
          <text x="30" y="58" class="label">{t('KV = each token\'s key + value vectors · cache = saved K/V pairs', 'KV = 每个 token 的 key + value 向量 · cache = 保存的 K/V 对')}</text>
          <text x="30" y="82" class="small">{t('prefill = compute K/V for tokens without a valid cached pair', 'prefill = 为没有有效缓存对的 token 计算 K/V')}</text>
          <text x="30" y="110" class="label">{t('CONSTRUCTED · window = prompt capacity · 24,000 = system prompt + tool guide', '构造例 · window = prompt 容量 · 24,000 = system prompt + 工具指南')}</text>
          <text x="30" y="138" class="small" opacity={phase >= 1 ? 1 : 0}>24,000 → +3,000 × 120 → 384,000 {t('full', '装满')} → {t('trim', '裁剪')} −96,000 → 288,000 {t('kept', '保留')}</text>
          <text x="30" y="166" class="tiny" opacity={phase >= 2 ? 1 : 0}>{t('trim = drop old context when full', 'trim = 装满后删除旧内容')} · 288,000 {t('kept', '保留')} = 24,000 {t('unmoved', '不动')} + 264,000 {t('shifted', '左移')}</text>
          <text x="30" y="194" class="tiny">{t('re-prefill = new KV · ', 're-prefill = 重算 KV · ')}<tspan fill="var(--accent)">■</tspan> {t('new tokens', '新 token')} <tspan fill="var(--gen)">■</tspan> {t('shifted tokens', '左移 token')}</text>
          {#each [0, 1] as panel}
            {@const x = 30 + panel * 345}
            {@const y = 220}
            {@const barX = x + 20}
            <rect {x} {y} width="315" height="300" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x={x + 157.5} y={y + 32} text-anchor="middle" class="small strong">{panel === 0 ? t('PREVIOUS 32 ROUNDS · BEFORE THIS TRIM', '本次裁剪前 · 过去 32 轮') : t('NEXT 32 ROUNDS · AFTER THIS TRIM', '本次裁剪后 · 接下来 32 轮')}</text>
            <text x={x + 20} y={y + 68} class="tiny">{t('tokens sent through prefill', '送入 prefill 的 token')}</text>
            <rect x={barX} y={y + 88} width={barMax} height="38" rx="4" fill="var(--bg)" stroke="var(--line)" />
            <rect data-new-bar={panel} x={barX} y={y + 88} width={phase >= 3 ? newWidth : 0} height="38" rx="4" fill="var(--accent)" />
            {#if panel === 1}
              <rect data-shift-bar x={barX + newWidth} y={y + 88} width={phase >= 2 ? shiftedWidth : 0} height="38" fill="var(--gen)" />
            {/if}
            <text x={x + 20} y={y + 154} class="result" opacity={phase >= 3 ? 1 : 0}>{panel === 0 ? `${ROUNDS} × ${fmt(NEW_PER_ROUND)} = ${fmt(NEW_PER_CYCLE)}` : `${fmt(NEW_PER_CYCLE)} + ${fmt(SHIFTED)} = ${fmt(WITH_SHIFT)}`}</text>
            {#if panel === 1}
              <text x={x + 20} y={y + 184} class="tiny" opacity={phase >= 2 ? 1 : 0}>{fmt(WINDOW)} × 75% − {fmt(PREFIX)} = {fmt(SHIFTED)} {t('shifted', '左移')}</text>
            {/if}
            <text x={x + 20} y={y + 220} class="small" opacity={phase >= 3 ? 1 : 0}>{panel === 0 ? `${fmt(NEW_PER_CYCLE)} ÷ ${ROUNDS} = ${fmt(NEW_PER_ROUND)} / ${t('round', '轮')}` : `${fmt(WITH_SHIFT)} ÷ ${ROUNDS} = ${fmt(AVERAGE)} / ${t('round', '轮')}`}</text>
            {#if panel === 1}
              <text data-cost-ratio x={x + 20} y={y + 260} class="result" opacity={phase >= 4 ? 1 : 0}>{fmt(AVERAGE)} ÷ {fmt(NEW_PER_ROUND)} = {COST_RATIO}×</text>
            {/if}
          {/each}
          <text x={W / 2} y="575" text-anchor="middle" class="small strong" opacity={phase >= 4 ? 1 : 0}>{t('Before trimming, why does each round prefill only its new tail?', '裁剪前，为什么每轮只 prefill 新尾部？')}</text>
        {/if}
      {/if}

      {#if step === 1}
        {#if phone}
          <text x="200" y="30" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('cached', '缓存')} <tspan fill="var(--gen)">■</tspan> {t('new', '新增')}</text>
          <text x="18" y="46" class="small">{t('KV = key + value vectors · cache = saved pairs', 'KV = key + value 向量 · cache = 保存的一对')}</text>
          <text x="18" y="60" class="small">{t('prefill = compute K/V without a valid cached pair', 'prefill = 没有有效缓存对时计算 K/V')}</text>
          <text x="18" y="74" class="label">{t('window = prompt capacity · 384,000', 'window = prompt 容量 · 384,000')}</text>
          <text x="18" y="88" class="small">24,000 = {t('system prompt + tool guide', 'system prompt + 工具指南')}</text>
          <text x="18" y="102" class="small">{t('prefix reuse = read old KV', 'prefix reuse = 读旧 KV')}</text>
          <text x="18" y="126" class="tiny strong">{t('ROUND 1', '第 1 轮')} · 24,000 + 3,000 = 27,000</text>
          <rect x="38" y="134" width={roundOneCachedWidth + newTokenWidth} height="10" rx="3" fill="var(--bg)" stroke="var(--line)" />
          <rect data-cached-bar="0" x="38" y="134" width={roundOneCachedWidth} height="10" rx="3" fill="var(--accent)" />
          <rect data-new-tail="0" x={38 + roundOneCachedWidth} y="134" width={newTokenWidth} height="10" fill="var(--gen)" />
          <text x="18" y="154" class="tiny">24,000 {t('cached', '缓存')} + 3,000 {t('new', '新增')} · prefill = 3,000</text>
          <g opacity={phase >= 1 ? 1 : 0}>
            <text x="18" y="176" class="tiny strong">{t('ROUND 120', '第 120 轮')} · 24,000 + 120 × 3,000 = 384,000</text>
            <rect x="38" y="184" width={barMax} height="10" rx="3" fill="var(--bg)" stroke="var(--line)" />
          </g>
          <rect data-cached-bar="1" x="38" y="184" width={phase >= 1 ? fullCachedWidth : 0} height="10" rx="3" fill="var(--accent)" />
          {#if phase >= 1}<rect data-new-tail="1" x={38 + fullCachedWidth} y="184" width={newTokenWidth} height="10" fill="var(--gen)" />{/if}
          <text x="18" y="204" class="tiny" opacity={phase >= 2 ? 1 : 0}>381,000 {t('cached', '缓存')} + 3,000 {t('new', '新增')} · prefill = 3,000</text>
          <text x="18" y="244" class="tiny strong" opacity={phase >= 3 ? 1 : 0}>{t('Next: 387,000 > window · what gets dropped?', '387,000 > window · 该删什么？')}</text>
        {:else}
          <text x="30" y="58" class="label">{t('KV = each token\'s key + value vectors · cache = saved K/V pairs', 'KV = 每个 token 的 key + value 向量 · cache = 保存的 K/V 对')}</text>
          <text x="30" y="82" class="small">{t('prefill = compute K/V for tokens without a valid cached pair', 'prefill = 为没有有效缓存对的 token 计算 K/V')}</text>
          <text x="30" y="110" class="label">{t('CONSTRUCTED · window = 384,000 · 24,000 = system prompt + tool guide', '构造例 · window = 384,000 · 24,000 = system prompt + 工具指南')}</text>
          <text x="30" y="138" class="small">{t('prefix reuse = read old KV instead of computing it again', 'prefix reuse = 直接读旧 KV，不再重算')}</text>
          <text x="30" y="166" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('cached prompt KV', '已缓存 prompt KV')} <tspan fill="var(--gen)">■</tspan> {t('new tail', '新尾部')}</text>
          {#each [0, 1] as panel}
            {@const x = 30 + panel * 345}
            {@const y = 200}
            {@const barX = x + 20}
            {@const cachedWidth = panel === 0 ? roundOneCachedWidth : fullCachedWidth}
            <rect {x} {y} width="315" height="300" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x={x + 157.5} y={y + 32} text-anchor="middle" class="small strong">{panel === 0 ? t('ROUND 1 · NONZERO PREFIX', '第 1 轮 · 已有前缀') : t('ROUND 120 · WINDOW FULL', '第 120 轮 · 窗口装满')}</text>
            <text x={x + 20} y={y + 68} class="tiny">{t('prompt length · one shared scale', 'prompt 长度 · 同一比例')}</text>
            <rect x={barX} y={y + 88} width={panel === 0 ? cachedWidth + newTokenWidth : barMax} height="38" rx="4" fill="var(--bg)" stroke="var(--line)" />
            <rect data-cached-bar={panel} x={barX} y={y + 88} width={panel === 0 || phase >= 1 ? cachedWidth : 0} height="38" rx="4" fill="var(--accent)" />
            {#if panel === 0 || phase >= 1}
              <rect data-new-tail={panel} x={barX + cachedWidth} y={y + 88} width={newTokenWidth} height="38" fill="var(--gen)" />
            {/if}
            {#if panel === 0}
              <text x={x + 20} y={y + 154} class="result">{fmt(PREFIX)} + {fmt(NEW_PER_ROUND)} = {fmt(PREFIX + NEW_PER_ROUND)}</text>
              <text x={x + 20} y={y + 184} class="tiny">{fmt(PREFIX)} {t('cached', '已缓存')} + {fmt(NEW_PER_ROUND)} {t('new', '新增')}</text>
            {:else}
              <text x={x + 20} y={y + 154} class="result" opacity={phase >= 2 ? 1 : 0}>{fmt(PREFIX)} + {FIRST_FULL_ROUND} × {fmt(NEW_PER_ROUND)}</text>
              <text x={x + 20} y={y + 184} class="result" opacity={phase >= 2 ? 1 : 0}>= {fmt(WINDOW)}</text>
              <text x={x + 20} y={y + 214} class="tiny" opacity={phase >= 2 ? 1 : 0}>{fmt(WINDOW - NEW_PER_ROUND)} {t('cached', '已缓存')} + {fmt(NEW_PER_ROUND)} {t('new', '新增')}</text>
            {/if}
            <text x={x + 20} y={y + 250} class="small strong" opacity={panel === 0 || phase >= 2 ? 1 : 0}>prefill = {fmt(NEW_PER_ROUND)} {t('new tokens only', '只算新 token')}</text>
          {/each}
          <text x={W / 2} y="555" text-anchor="middle" class="small strong" opacity={phase >= 3 ? 1 : 0}>{t('The next 3,000 would make 387,000. What gets dropped?', '再来 3,000 就变成 387,000。该删掉什么？')}</text>
        {/if}
      {/if}

      {#if step === 2}
        {#if phone}
          <text x="18" y="48" class="label">{t('window = prompt capacity · one token scale', 'window = prompt 容量 · 同一 token 比例')}</text>
          <text x="18" y="64" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('unmoved', '不动')} <tspan fill="var(--muted)">■</tspan> CUT_OLD <tspan fill="var(--gen)">■</tspan> {t('shifted', '移动')} <tspan>□</tspan> FREE</text>
          <text x="18" y="80" class="small strong">{t('BEFORE · full window', '裁剪前 · 窗口装满')}</text>
          <rect x={layoutX} y="88" width={layoutWidth} height="16" rx="3" fill="var(--bg)" stroke="var(--line)" />
          <rect data-before-prefix x={layoutX} y="88" width={layoutPrefixWidth} height="16" fill="var(--accent)" />
          <rect data-before-cut x={layoutX + layoutPrefixWidth} y="88" width={layoutCutWidth} height="16" fill="var(--muted)" />
          <rect data-before-previous-new x={layoutX + layoutPrefixWidth + layoutCutWidth} y="88" width={layoutShiftedWidth} height="16" fill="var(--gen)" opacity={phase >= 1 ? 0.22 : 0} />
          <rect data-moving-suffix data-after-shifted data-position={phase >= 1 ? 'after' : 'before'} x={phase >= 1 ? layoutX + layoutPrefixWidth : layoutX + layoutPrefixWidth + layoutCutWidth} y={phase >= 1 ? 154 : 88} width={layoutShiftedWidth} height="16" fill="var(--gen)" />
          <text x="18" y="114" class="tiny">24,000 {t('at', '位于')} p0 · 96,000 CUT_OLD {t('at', '位于')} p24,000</text>
          <text x="18" y="128" class="tiny">264,000 PREVIOUS_NEW {t('at', '位于')} p120,000</text>
          <g opacity={phase >= 1 ? 1 : 0}>
            <text x="18" y="146" class="small strong">{t('AFTER · same slots', '裁剪后 · 同样位置')}</text>
            <rect x={layoutX} y="154" width={layoutWidth} height="16" rx="3" fill="var(--bg)" stroke="var(--line)" />
            <rect data-after-prefix x={layoutX} y="154" width={layoutPrefixWidth} height="16" fill="var(--accent)" />
            <rect data-after-free x={layoutX + layoutPrefixWidth + layoutShiftedWidth} y="154" width={layoutCutWidth} height="16" fill="none" stroke="var(--line)" stroke-dasharray="5 4" />
            <text x="18" y="180" class="tiny">24,000 {t('at', '位于')} p0 · 264,000 {t('shifted to', '移到')} p24,000</text>
            <text x="18" y="194" class="tiny">96,000 FREE {t('at', '位于')} p288,000 = NEXT_NEW</text>
            <text x="18" y="216" class="tiny">384,000 × 75% = 288,000 {t('kept', '保留')}</text>
            <text x="18" y="230" class="tiny">384,000 − 288,000 = 96,000 FREE</text>
            <text data-cycle-length x="18" y="244" class="tiny strong">NEXT_NEW: 96,000 ÷ 3,000 = 32 {t('rounds', '轮')}</text>
          </g>
        {:else}
          <text x="30" y="58" class="label">{t('window = the most tokens one prompt can hold', 'window = 一个 prompt 最多能装的 token 数')}</text>
          <text x="30" y="86" class="small">{t('BEFORE and AFTER use one token scale', '裁剪前后使用同一 token 比例')}</text>
          <text x="30" y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('unmoved', '不动')} <tspan fill="var(--muted)">■</tspan> CUT_OLD <tspan fill="var(--gen)">■</tspan> {t('shifted / previous new', '移动／此前新增')} <tspan>□</tspan> FREE</text>
          <rect x="30" y="140" width="660" height="480" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y="170" text-anchor="middle" class="small strong">{t('BEFORE · full window', '裁剪前 · 窗口装满')}</text>
          <rect x={layoutX} y="190" width={layoutWidth} height="38" rx="4" fill="var(--bg)" stroke="var(--line)" />
          <rect data-before-prefix x={layoutX} y="190" width={layoutPrefixWidth} height="38" fill="var(--accent)" />
          <rect data-before-cut x={layoutX + layoutPrefixWidth} y="190" width={layoutCutWidth} height="38" fill="var(--muted)" />
          <rect data-before-previous-new x={layoutX + layoutPrefixWidth + layoutCutWidth} y="190" width={layoutShiftedWidth} height="38" fill="var(--gen)" opacity={phase >= 1 ? 0.22 : 0} />
          <rect data-moving-suffix data-after-shifted data-position={phase >= 1 ? 'after' : 'before'} x={phase >= 1 ? layoutX + layoutPrefixWidth : layoutX + layoutPrefixWidth + layoutCutWidth} y={phase >= 1 ? 370 : 190} width={layoutShiftedWidth} height="38" fill="var(--gen)" />
          <text x={W / 2} y="252" text-anchor="middle" class="small">24,000 {t('unmoved', '不动')} · 96,000 CUT_OLD · 264,000 PREVIOUS_NEW</text>
          <text x={W / 2} y="280" text-anchor="middle" class="tiny">p0–23,999 · p24,000–119,999 · p120,000–383,999</text>
          <g opacity={phase >= 1 ? 1 : 0}>
            <text x={W / 2} y="350" text-anchor="middle" class="small strong">{t('AFTER · the same 384,000 slots', '裁剪后 · 同样的 384,000 个位置')}</text>
            <rect x={layoutX} y="370" width={layoutWidth} height="38" rx="4" fill="var(--bg)" stroke="var(--line)" />
            <rect data-after-prefix x={layoutX} y="370" width={layoutPrefixWidth} height="38" fill="var(--accent)" />
            <rect data-after-free x={layoutX + layoutPrefixWidth + layoutShiftedWidth} y="370" width={layoutCutWidth} height="38" fill="none" stroke="var(--line)" stroke-dasharray="5 4" />
            <text x={W / 2} y="432" text-anchor="middle" class="small">24,000 {t('unmoved', '不动')} · 264,000 {t('shifted', '左移')} · 96,000 FREE = {t('room for NEXT_NEW', 'NEXT_NEW 的空间')}</text>
            <text x={W / 2} y="460" text-anchor="middle" class="tiny">p0–23,999 · p24,000–287,999 · p288,000–383,999 = FREE</text>
          </g>
          <text x={W / 2} y="505" text-anchor="middle" class="result" opacity={phase >= 1 ? 1 : 0}>{fmt(WINDOW)} × 75% = {fmt(RETAINED)} {t('kept', '保留')}</text>
          <text x={W / 2} y="545" text-anchor="middle" class="result" opacity={phase >= 1 ? 1 : 0}>{fmt(WINDOW)} − {fmt(RETAINED)} = {fmt(CUT)} CUT_OLD = FREE</text>
          <text data-cycle-length x={W / 2} y="585" text-anchor="middle" class="result" opacity={phase >= 2 ? 1 : 0}>NEXT_NEW: {fmt(FREE)} ÷ {fmt(NEW_PER_ROUND)} = {ROUNDS} {t('rounds', '轮')}</text>
          <text x={W / 2} y="660" text-anchor="middle" class="small strong" opacity={phase >= 3 ? 1 : 0}>{t('Which tokens fill each region after the cut?', '裁剪后，每个区域里是哪些 token？')}</text>
        {/if}
      {/if}

      {#if step === 3}
        {#if phone}
          <text x="18" y="48" class="label">{t('position = a token\'s numbered place', 'position = token 的位置编号')}</text>
          <text x="18" y="62" class="tiny">{t('card = token ID · pN below = position', '卡内 = token ID · 卡下 pN = position')}</text>
          <text x="18" y="76" class="tiny"><tspan fill="var(--accent)">■</tspan> SYS + A · <tspan fill="var(--gen)">■</tspan> tool + answer · <tspan fill="var(--muted)">■</tspan> CUT_OLD</text>
          <text x="18" y="90" class="tiny">{t('blue = unmoved · orange = shifted · grey = removed', '蓝 = 不动 · 橙 = 移动 · 灰 = 删除')}</text>
          <text x="18" y="104" class="small strong">BEFORE</text>
          {#each TOKENS as token, index}
            <g data-before-token={token.id} opacity={phase >= 1 && token.removed ? 0.3 : 1}>
              <rect x={tokenX(index)} y="112" width={tokenWidth} height="28" rx="4" fill={token.removed ? 'var(--bg)' : token.id === 'SYS' || token.id === 'A' ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={token.removed ? 'var(--muted)' : token.id === 'SYS' || token.id === 'A' ? 'var(--accent)' : 'var(--gen)'} />
              <text x={tokenX(index) + tokenWidth / 2} y="130" text-anchor="middle" class="tiny">{token.id}</text>
              <text x={tokenX(index) + tokenWidth / 2} y="150" text-anchor="middle" class="tiny">p{index}</text>
            </g>
          {/each}
          <text x="18" y="164" class="small strong">AFTER</text>
          {#each TOKENS as token, index}
            {@const movePhase = token.id === 'tool' ? 2 : token.id === 'answer' ? 3 : 0}
            {@const afterIndex = token.removed ? index : phase >= movePhase ? shiftedIndex(index) : index}
            {#if !token.removed || phase < 1}
              <g data-after-token={token.id} data-position={afterIndex}>
                <rect x={tokenX(afterIndex)} y="172" width={tokenWidth} height="28" rx="4" fill={token.removed ? 'var(--bg)' : movePhase > 0 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={token.removed ? 'var(--muted)' : movePhase > 0 ? 'var(--gen)' : 'var(--accent)'} />
                <text x={tokenX(afterIndex) + tokenWidth / 2} y="190" text-anchor="middle" class="tiny">{token.id}</text>
                <text x={tokenX(afterIndex) + tokenWidth / 2} y="210" text-anchor="middle" class="tiny">p{afterIndex}</text>
              </g>
            {/if}
          {/each}
          {#if phase >= 3}
            {#each [4, 5] as index}
              <rect x={tokenX(index)} y="172" width={tokenWidth} height="28" rx="4" fill="none" stroke="var(--line)" stroke-dasharray="4 3" />
            {/each}
          {/if}
          <text x="18" y="230" class="tiny" opacity={phase >= 3 ? 1 : 0}>tool: p4 → p2 · answer: p5 → p3</text>
          <text x="18" y="244" class="tiny" opacity={phase >= 3 ? 1 : 0}>{t('empty p4–p5 = FREE for NEXT_NEW', '空的 p4–p5 = NEXT_NEW 的 FREE')}</text>
        {:else}
          <text x="30" y="58" class="label">{t('position = a token\'s numbered place in the prompt', 'position = token 在 prompt 里的位置编号')}</text>
          <text x="30" y="86" class="small">{t('A middle cut changes positions; it does not change token IDs.', '中间裁剪会改变 position，不会改变 token 本身。')}</text>
          <text x="30" y="110" class="tiny">SYS + A = {t('unmoved prefix', '未移动前缀')} · old 1 + old 2 = CUT_OLD</text>
          <text x="30" y="134" class="tiny">tool + answer = {t('shifted suffix', '移动后缀')} · {t('card = token ID · pN below = position', '卡内 = token ID · 卡下 pN = position')}</text>
          <text x="30" y="158" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('unmoved', '未移动')} <tspan fill="var(--gen)">■</tspan> {t('shifted', '位置移动')} <tspan fill="var(--muted)">■</tspan> {t('removed', '被删除')}</text>
          <g transform="translate(0 50)">
          <rect x="30" y="140" width="660" height="480" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="42" y="168" class="small strong">{t('BEFORE · positions 0–5', '裁剪前 · position 0–5')}</text>
          {#each TOKENS as token, index}
            <g data-before-token={token.id} opacity={phase >= 1 && token.removed ? 0.3 : 1}>
              <rect x={tokenX(index)} y="185" width={tokenWidth} height="70" rx="6" fill={token.removed ? 'var(--bg)' : token.id === 'SYS' || token.id === 'A' ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={token.removed ? 'var(--muted)' : token.id === 'SYS' || token.id === 'A' ? 'var(--accent)' : 'var(--gen)'} />
              <text x={tokenX(index) + tokenWidth / 2} y="224" text-anchor="middle" class="tiny">{token.id}</text>
              <text x={tokenX(index) + tokenWidth / 2} y="278" text-anchor="middle" class="tiny">p{index}</text>
            </g>
          {/each}
          <text x="42" y="335" class="small strong">{t('AFTER · the same kept cards move left', '裁剪后 · 保留的卡向左移')}</text>
          {#each TOKENS as token, index}
            {@const movePhase = token.id === 'tool' ? 2 : token.id === 'answer' ? 3 : 0}
            {@const afterIndex = token.removed ? index : phase >= movePhase ? shiftedIndex(index) : index}
            {#if !token.removed || phase < 1}
              <g data-after-token={token.id} data-position={afterIndex}>
                <rect x={tokenX(afterIndex)} y="355" width={tokenWidth} height="70" rx="6" fill={token.removed ? 'var(--bg)' : movePhase > 0 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={token.removed ? 'var(--muted)' : movePhase > 0 ? 'var(--gen)' : 'var(--accent)'} />
                <text x={tokenX(afterIndex) + tokenWidth / 2} y="394" text-anchor="middle" class="tiny">{token.id}</text>
                <text x={tokenX(afterIndex) + tokenWidth / 2} y="448" text-anchor="middle" class="tiny">p{afterIndex}</text>
              </g>
            {/if}
          {/each}
          {#if phase >= 3}
            {#each [4, 5] as index}
              <rect x={tokenX(index)} y="355" width={tokenWidth} height="70" rx="6" fill="none" stroke="var(--line)" stroke-dasharray="4 3" />
            {/each}
          {/if}
          <text x={W / 2} y="480" text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>{t('empty p4–p5 = FREE for NEXT_NEW', '空的 p4–p5 = 留给 NEXT_NEW 的 FREE')}</text>
          <text x={W / 2} y="510" text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0}>tool: p4 → p2 · answer: p5 → p3</text>
          <text x={W / 2} y="550" text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>{t('Same token IDs. Different positions.', 'token 相同，position 不同。')}</text>
          <text x={W / 2} y="590" text-anchor="middle" class="small strong" opacity={phase >= 3 ? 1 : 0}>{t('KV for tool was written at p4. Does it fit p2?', 'tool 的旧 KV 写在 p4，还能用于 p2 吗？')}</text>
          </g>
        {/if}
      {/if}

      {#if step === 4}
        {#if phone}
          <text x="18" y="48" class="label">{t('RoPE = turn Q/K by position · V unchanged', 'RoPE = 按位置旋转 Q/K · V 不变')}</text>
          <text x="18" y="62" class="tiny">2D: k_tool = q0 = {vec(ROPE_BASE)} · θ = p × {ROPE_DEGREES}°</text>
          <text data-tool-position x="18" y="76" class="tiny">tool: {phase >= 1 ? 'p4 → p2' : 'p4'} · <tspan fill="var(--accent)">■</tspan> {t('cached', '缓存')} <tspan fill="var(--gen)">■</tspan> {t('recomputed', '重算')}</text>
          <text x="18" y="90" class="small strong">CACHED · p4</text>
          <text x="18" y="128" class="tiny">q0 at p0 = {vec(ROPE_QUERY)} · θ_key = 4 × 45° = {ROPE_OLD_ANGLE}°</text>
          <text x="18" y="160" class="tiny">{t('stored with V_tool · V is not rotated', '和 V_tool 一起存着 · V 不旋转')}</text>
          <g opacity={phase >= 2 ? 1 : 0}>
            <text x="18" y="174" class="small strong">AFTER TRIM · p2</text>
            <text x="18" y="212" class="tiny">q0 at p0 = {vec(ROPE_QUERY)} · θ_key = 2 × 45° = {ROPE_NEW_ANGLE}°</text>
          </g>
          {#if phase >= 2}
            <text data-cached-key x="18" y="112" class="result">K_tool(p4) = {vec(ROPE_OLD_KEY)}</text>
            <text data-cached-score x="18" y="144" class="tiny">q0 · K(p4): {dotWork(ROPE_QUERY, ROPE_OLD_KEY)} = {ROPE_OLD_SCORE}</text>
          {/if}
          <g data-moving-key data-key-position={phase >= 2 ? 'p2' : 'p4'} transform={`translate(0 ${phase >= 2 ? 84 : 0})`}>
            <text x="18" y="112" class="result">{phase >= 2 ? `K_tool(p2) = ${vec(ROPE_NEW_KEY)}` : `K_tool(p4) = ${vec(ROPE_OLD_KEY)}`}</text>
            <text x="18" y="144" class="tiny">{phase >= 2 ? `q0 · K(p2): ${dotWork(ROPE_QUERY, ROPE_NEW_KEY)} = ${ROPE_NEW_SCORE}` : `q0 · K(p4): ${dotWork(ROPE_QUERY, ROPE_OLD_KEY)} = ${ROPE_OLD_SCORE}`}</text>
          </g>
          <text x="18" y="246" class="tiny strong" opacity={phase >= 3 ? 1 : 0}>{t('SYS p0 + A p1: old keys fit · tool: recompute for p2', 'SYS p0、A p1：旧 key 可用 · tool：为 p2 重算')}</text>
        {:else}
          <text x="30" y="58" class="label">{t('RoPE = turn Q/K by an angle chosen by the token position', 'RoPE = 按 token 位置旋转 Q/K')}</text>
          <text x="30" y="86" class="small">{t('K finds tokens · V carries content · RoPE leaves V unchanged', 'K 找 token · V 装内容 · RoPE 不改变 V')}</text>
          <text x="30" y="114" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('cached pair', '缓存的一对 K/V')} <tspan fill="var(--gen)">■</tspan> {t('recomputed pair', '重算的一对 K/V')}</text>
          <text data-tool-position x={W / 2} y="150" text-anchor="middle" class="small">tool: {phase >= 1 ? 'p4 → p2' : 'p4'} · constructed 2D: k_tool = q0 = {vec(ROPE_BASE)} · θ = p × {ROPE_DEGREES}°</text>
          <text x={W / 2} y="178" text-anchor="middle" class="tiny">{t('q0 is a separate query fixed at p0, so RoPE leaves it (1, 0).', 'q0 是固定在 p0 的另一个 query，RoPE 让它保持 (1, 0)。')}</text>
          {#each [0, 1] as panel}
            {@const x = 30 + panel * 345}
            {@const y = 200}
            <rect {x} {y} width="315" height="230" rx="10" fill={panel === 0 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={panel === 0 ? 'var(--accent)' : 'var(--gen)'} opacity={panel === 0 || phase >= 2 ? 1 : 0} />
            {#if panel === 0 || phase >= 2}
              <text x={x + 20} y={y + 34} class="small strong">{panel === 0 ? t('CACHED · p4', '已缓存 · p4') : t('AFTER TRIM · p2', '裁剪后 · p2')}</text>
              <text x={x + 20} y={y + 110} class="small">q0 at p0 = {vec(ROPE_QUERY)} · θ_key = {panel === 0 ? ROPE_OLD_P : ROPE_NEW_P} × 45° = {panel === 0 ? ROPE_OLD_ANGLE : ROPE_NEW_ANGLE}°</text>
              <text x={x + 20} y={y + 182} class="tiny">{panel === 0 ? t('stored with V_tool · V is not rotated', '和 V_tool 一起存着 · V 不旋转') : t('compute a new K/V pair', '重算一对 K/V')}</text>
            {/if}
          {/each}
          {#if phase >= 2}
            <text data-cached-key x="50" y="278" class="result">K_tool(p4) = {vec(ROPE_OLD_KEY)}</text>
            <text data-cached-score x="50" y="350" class="tiny">q0 · K(p4): {dotWork(ROPE_QUERY, ROPE_OLD_KEY)} = {ROPE_OLD_SCORE}</text>
          {/if}
          <g data-moving-key data-key-position={phase >= 2 ? 'p2' : 'p4'} transform={`translate(${phase >= 2 ? 345 : 0} 0)`}>
            <text x="50" y="278" class="result">{phase >= 2 ? `K_tool(p2) = ${vec(ROPE_NEW_KEY)}` : `K_tool(p4) = ${vec(ROPE_OLD_KEY)}`}</text>
            <text x="50" y="350" class="tiny">{phase >= 2 ? `q0 · K(p2): ${dotWork(ROPE_QUERY, ROPE_NEW_KEY)} = ${ROPE_NEW_SCORE}` : `q0 · K(p4): ${dotWork(ROPE_QUERY, ROPE_OLD_KEY)} = ${ROPE_OLD_SCORE}`}</text>
          </g>
          <text x={W / 2} y="500" text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0}>K_tool(p4) ≠ K_tool(p2)</text>
          <text x={W / 2} y="540" text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>{t('The wrong cached K changes the score, so the pair cannot move to p2.', '旧缓存 K 会改变分数，这对 K/V 不能直接移到 p2。')}</text>
          <text x={W / 2} y="580" text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>{t('Unmoved SYS and A keep valid cached keys.', '未移动的 SYS 和 A 的缓存 key 仍有效。')}</text>
          <text x={W / 2} y="640" text-anchor="middle" class="small strong" opacity={phase >= 3 ? 1 : 0}>{t('How many retained tokens need this recompute?', '有多少保留 token 需要这样重算？')}</text>
        {/if}
      {/if}

      {#if step === 5}
        {#if phone}
          <text x="18" y="48" class="label">{t('cache = KV saved from earlier computation', 'cache = 先前计算后保存的 KV')}</text>
          <text x="18" y="62" class="tiny"><tspan fill="var(--accent)">■</tspan> {t('reuse cached KV', '复用缓存 KV')} <tspan fill="var(--gen)">■</tspan> {t('prefill work', 'prefill 工作')}</text>
          <text x="18" y="78" class="small strong">{t('RETAINED AFTER TRIM', '裁剪后保留')}</text>
          <rect x="38" y="86" width={summaryRetainedWidth} height="16" rx="3" fill="var(--bg)" stroke="var(--line)" />
          <rect data-prefix-cache x="38" y="86" width={prefixWidth} height="16" fill="var(--accent)" />
          <rect data-retained-shift x={38 + prefixWidth} y="86" width={shiftedWidth} height="16" fill="var(--gen)" />
          <text x="18" y="112" class="tiny">288,000 = 24,000 {t('reused', '复用')} + 264,000 {t('recomputed', '重算')}</text>
          <text x="18" y="130" class="small strong">{t('NEXT 32 · AFTER TRIM', '本次裁剪后 · 接下来 32 轮')}</text>
          <rect x="38" y="138" width={barMax} height="16" rx="3" fill="var(--bg)" stroke="var(--line)" />
          <rect data-summary-shift-work x="38" y="138" width={phase >= 1 ? shiftedWidth : 0} height="16" fill="var(--gen)" />
          <rect data-summary-new-work x={38 + shiftedWidth} y="138" width={phase >= 2 ? newWidth : 0} height="16" fill="var(--gen)" />
          <text x="18" y="164" class="tiny">264,000 {t('shifted', '移动')} + 96,000 {t('new', '新增')} = 360,000</text>
          <text data-final-ratio x="18" y="180" class="tiny" opacity={phase >= 3 ? 1 : 0}>360,000 ÷ 32 = 11,250 · 3.75×</text>
          <g opacity={phase >= 3 ? 1 : 0}>
            <text x="18" y="194" class="tiny">{t('storage address = byte location', '存储地址 = 字节存放处')}</text>
            <text x="18" y="208" class="tiny">{t('token position = p for RoPE', 'token position = RoPE 的 p')}</text>
            <text data-storage-mismatch x="18" y="224" class="tiny">p2 request → slot 17 [K_tool(p4) + V_tool]</text>
            <text x="18" y="238" class="tiny">MISMATCH · slot 99: K_tool(p4) {t('still wrong', '仍然错误')}</text>
            <text x="18" y="252" class="tiny strong">{t('Close: only the shifted suffix needs new KV', '本章收尾 · 只有移动后缀需要新 KV')}</text>
          </g>
        {:else}
          <text x="30" y="58" class="label">{t('cache = KV saved from earlier computation', 'cache = 先前计算后保存的 KV')}</text>
          <text x="30" y="86" class="small"><tspan fill="var(--accent)">■</tspan> {t('reuse cached KV', '复用缓存 KV')} <tspan fill="var(--gen)">■</tspan> {t('prefill work', 'prefill 工作')}</text>
          <text x="30" y="114" class="tiny">{t('Both bars use one token scale.', '两条柱用同一 token 比例。')}</text>
          {#each [0, 1] as panel}
            {@const x = 30 + panel * 345}
            {@const y = 150}
            {@const barX = x + 20}
            <rect {x} {y} width="315" height="320" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x={x + 157.5} y={y + 32} text-anchor="middle" class="small strong">{panel === 0 ? t('RETAINED AFTER TRIM', '裁剪后保留') : t('NEXT 32 ROUNDS · AFTER THIS TRIM', '本次裁剪后 · 接下来 32 轮')}</text>
            <text x={x + 20} y={y + 68} class="tiny">{panel === 0 ? t('which cache rule applies?', '各自怎样处理？') : t('which tokens are computed?', '要算哪些 token？')}</text>
            <rect x={barX} y={y + 88} width={panel === 0 ? summaryRetainedWidth : barMax} height="38" rx="4" fill="var(--bg)" stroke="var(--line)" />
            {#if panel === 0}
              <rect data-prefix-cache x={barX} y={y + 88} width={prefixWidth} height="38" rx="4" fill="var(--accent)" />
              <rect data-retained-shift x={barX + prefixWidth} y={y + 88} width={shiftedWidth} height="38" fill="var(--gen)" />
            {:else}
              <rect data-summary-shift-work x={barX} y={y + 88} width={phase >= 1 ? shiftedWidth : 0} height="38" rx="4" fill="var(--gen)" stroke="var(--bg)" />
              <rect data-summary-new-work x={barX + shiftedWidth} y={y + 88} width={phase >= 2 ? newWidth : 0} height="38" fill="var(--gen)" stroke="var(--bg)" />
            {/if}
            {#if panel === 0}
              <text x={x + 20} y={y + 154} class="result">{fmt(RETAINED)} = {fmt(PREFIX)} + {fmt(SHIFTED)}</text>
              <text x={x + 20} y={y + 194} class="small">{fmt(PREFIX)} · {t('reuse old KV', '复用旧 KV')}</text>
              <text x={x + 20} y={y + 230} class="small">{fmt(SHIFTED)} · {t('recompute KV', '重算 KV')}</text>
            {:else}
              <text x={x + 20} y={y + 154} class="result">{fmt(SHIFTED)} + {fmt(NEW_PER_CYCLE)} = {fmt(WITH_SHIFT)}</text>
              <text x={x + 20} y={y + 194} class="tiny" opacity={phase >= 2 ? 1 : 0}>{fmt(SHIFTED)} {t('shifted', '移动')} + {fmt(NEW_PER_CYCLE)} {t('new', '新增')}</text>
              <text x={x + 20} y={y + 230} class="small" opacity={phase >= 3 ? 1 : 0}>{fmt(WITH_SHIFT)} ÷ {ROUNDS} = {fmt(AVERAGE)}</text>
              <text data-final-ratio x={x + 20} y={y + 266} class="result" opacity={phase >= 3 ? 1 : 0}>{fmt(AVERAGE)} ÷ {fmt(NEW_PER_ROUND)} = {COST_RATIO}×</text>
            {/if}
          {/each}
          <text x={W / 2} y="510" text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>{t('storage address = where bytes sit · token position = the p used by RoPE', '存储地址 = 字节存放处 · token position = RoPE 使用的 p')}</text>
          <text data-storage-mismatch x={W / 2} y="545" text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>p2 request → cache slot 17 [K_tool(p4) + V_tool] → MISMATCH</text>
          <text x={W / 2} y="580" text-anchor="middle" class="small" opacity={phase >= 3 ? 1 : 0}>{t('Move the pair to slot 99: K_tool(p4) is still wrong for p2.', '把这 pair 搬到 slot 99：K_tool(p4) 用于 p2 仍然错误。')}</text>
          <text x={W / 2} y="630" text-anchor="middle" class="small strong" opacity={phase >= 3 ? 1 : 0}>{t('Chapter closes · only the shifted suffix needs new KV.', '本章收尾 · 只有位置移动的后缀要重算 KV。')}</text>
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
  @media (min-width: 601px) {
    .footnote { font-size: 12px; }
    figure[data-animation-step] :is(.label, .tiny, .small, .footnote) { font-size: 14px; }
  }
  @media (max-width: 600px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 11px; }
    .tiny { font-size: 11px; }
    .result { font-size: 13px; }
  }
</style>
