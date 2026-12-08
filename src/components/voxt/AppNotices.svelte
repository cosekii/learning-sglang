<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { VOXT_NOTIFY_MAX, VOXT_NOTIFY_PEEK, VOXT_NOTIFY_SUMMARY_LINES } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  const steps = [{
    caption: 'A notice is one card: an icon, a title, short lines, an action and ×. The newest is whole on top; two older cards peek under.',
    captionZh: '通知是一张卡：图标、标题、几行字、处理按钮和 ×。最新的完整在上，下面露出两张旧卡。',
  }, {
    caption: `The centre keeps the newest ${VOXT_NOTIFY_MAX} cards, newest first. The same problem posted again replaces its card, so it shows once.`,
    captionZh: `中心只留最新 ${VOXT_NOTIFY_MAX} 张，最新的在前。同一个问题再报会换掉那张卡，只显示一次。`,
  }, {
    caption: 'Info, success and warning cards are saved and come back after a restart. An error card stays only for its session.',
    captionZh: '信息、成功和警告的卡会保存，重启后还在。出错的卡只留这一次会话。',
  }, {
    caption: 'A dot on Settings means notices exist; clicking it opens the same cards. × removes the newest and Clear all empties them and closes the popover.',
    captionZh: '设置上的点表示有通知，点它打开同一叠卡。× 移走最新一张，全部清除清空其余并关掉弹层。',
  }];

  const ariaLabels = [{
    en: `A notice is one card in the stack at the foot of the sidebar. The card has a severity icon, a title, up to ${VOXT_NOTIFY_SUMMARY_LINES} short summary lines, an action button and a dismiss cross. The newest card is whole on top; up to ${VOXT_NOTIFY_PEEK} older cards show their foot under it.`,
    zh: `通知是侧边栏底部那叠卡里的一张。卡上有一个表示严重程度的图标、一个标题、最多 ${VOXT_NOTIFY_SUMMARY_LINES} 行短说明、一个行动按钮和一个关闭的叉。最新的那张完整地在最上面；下面最多露出 ${VOXT_NOTIFY_PEEK} 张旧卡的底边。`,
  }, {
    en: `The centre starts with 198 notices. Two more make 200. A 201st arrives and the oldest drops off, so the count stays at 200. Posting a notice whose ID already exists, #200, replaces that card's text instead of adding a second.`,
    zh: `中心一开始有 198 条。再来两条到 200。第 201 条来时最旧的掉出，计数仍是 200。用已有的 ID #200 再发一条，会换掉那张卡的文字，而不是再加一张。`,
  }, {
    en: 'Before a restart there are four cards: info, success, warning and error. After the restart the first three are back and the error card is gone, because a notification is saved only when its severity is not error.',
    zh: '重启前有四张卡：信息、成功、警告、出错。重启后前三张回来，出错那张不在，因为只有严重程度不是出错的通知才会被保存。',
  }, {
    en: `The Settings icon shows a dot while at least one notice exists, and opening the popover does not clear it. × removes the newest card and the next rises; Clear all removes them all, closes the popover and the dot goes when the list is empty.`,
    zh: `只要还有至少一条通知，设置图标上就有个点，打开弹层也不会清掉它。× 移走最新一张，下一张顶上来；全部清除移走全部、关掉弹层，列表空了点也没了。`,
  }];

  let step = $state(0);
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 600px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
    return () => query.removeEventListener('change', update);
  });
  const cur = $derived(steps[step]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived((phone ? [760, 720, 720, 780] : [560, 560, 560, 560])[step]);

  const PHASE_COUNTS = [5, 5, 5, 4];
  const PHASE_MS = 900;
  const REST_MS = 2200;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0), reduced = $state(false);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { phase = PHASE_COUNTS[s] - 1; return; }
    phase = 0;
    const count = PHASE_COUNTS[s];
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

  const sevColor = (s: string) => s === 'error' ? 'var(--eos)' : s === 'warning' ? 'var(--gen)' : s === 'success' ? 'var(--accent)' : 'var(--muted)';
  const sevGlyph = (s: string) => s === 'error' ? '×' : s === 'warning' ? '!' : s === 'success' ? '✓' : 'i';

  // Step 2: one explicit Post sequence; count and the top four cards derive from it.
  type S2Event = { phase: number; id: number; title: string };
  const S2_BASE = 198;
  const S2_EVENTS: S2Event[] = [
    { phase: 2, id: 199, title: 'a notice #199' },
    { phase: 2, id: 200, title: 'a notice #200' },
    { phase: 3, id: 201, title: 'a notice #201' },
    { phase: 4, id: 200, title: 'Download finished (same #200)' },
  ];
  function s2Model(ph: number) {
    let count = S2_BASE;
    let order = [198, 197, 196, 195];
    const titles = new Map<number, string>(order.map((id) => [id, `a notice #${id}`]));
    for (const e of S2_EVENTS) {
      if (e.phase > ph) continue;
      if (titles.has(e.id)) { titles.set(e.id, e.title); continue; }
      count = Math.min(VOXT_NOTIFY_MAX, count + 1);
      order = [e.id, ...order.filter((x) => x !== e.id)];
      titles.set(e.id, e.title);
    }
    return { count, top: order.slice(0, 4).map((id) => ({ id, title: titles.get(id)! })) };
  }
  const s2 = $derived(s2Model(phase));

  // Step 4: notices, dot, popover; derived from the count.
  const S4_COUNTS = [3, 3, 2, 0];
  const s4Count = $derived(S4_COUNTS[Math.min(phase, 3)]);
  const s4Open = $derived(phase >= 1 && phase < 3);
  const s4Dot = $derived(s4Count > 0);
  const s4Cards = $derived(['A', 'B', 'C'].slice(3 - s4Count));
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      {#if step === 0}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('A NOTICE IS A CARD', '通知是一张卡')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('what happened · how serious · a fix', '出了什么事 · 多要紧 · 一个处理')}</text>

        {#if phone}
          <rect x="15" y="66" width="270" height="52" rx="9" fill="var(--panel)" stroke="var(--line)" />
          <text x="28" y="90" class="label">{t('SIDEBAR · FOOT', '侧边栏 · 底部')}</text>
          <text x="28" y="108" class="detail muted">{t('the stack sits here', '通知叠放在这里')}</text>

          {#if phase >= 1}
            <rect data-card x="26" y="126" width="260" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <circle cx="46" cy="150" r="9" fill={sevColor('warning')} />
            <text x="46" y="154" text-anchor="middle" class="glyph">{sevGlyph('warning')}</text>
            <text x="64" y="155" class="detail strong">{t('Download paused', '下载已暂停')}</text>
            <text x="248" y="155" text-anchor="end" class="detail muted">×</text>
          {/if}
          {#if phase >= 2}
            <text x="42" y="186" class="detail">{t('Qwen3-ASR 1.7B', 'Qwen3-ASR 1.7B')}</text>
            <text x="42" y="208" class="detail muted">{t('Tap Download to resume.', '点「下载」继续。')}</text>
          {/if}
          {#if phase >= 3}
            <text x="42" y="248" class="tag strong" fill="var(--accent)">{t('Download ›', '下载 ›')}</text>
          {/if}
          {#if phase >= 4}
            <rect data-feet x="42" y="284" width="228" height="10" rx="5" fill="var(--bg)" stroke="var(--line)" opacity="0.85" />
            <rect data-feet x="34" y="298" width="244" height="10" rx="5" fill="var(--bg)" stroke="var(--line)" opacity="0.7" />
            <text x="26" y="332" class="detail muted">{t('older cards peek under · up to 2', '旧卡在下面露出 · 最多 2 张')}</text>
          {/if}
        {:else}
          <rect x="16" y="70" width="330" height="450" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="36" y="96" class="label">{t('SIDEBAR · FOOT', '侧边栏 · 底部')}</text>
          <text x="36" y="116" class="detail muted">{t('the stack sits here', '通知叠放在这里')}</text>

          {#if phase >= 1}
            <rect x="44" y="142" width="310" height="180" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <circle cx="66" cy="168" r="9" fill={sevColor('warning')} />
            <text x="66" y="172" text-anchor="middle" class="glyph">{sevGlyph('warning')}</text>
            <text x="84" y="173" class="detail strong">{t('Download paused', '下载已暂停')}</text>
            <text x="336" y="173" text-anchor="end" class="detail muted">×</text>
          {/if}
          {#if phase >= 2}
            <text x="62" y="206" class="detail">{t('Qwen3-ASR 1.7B', 'Qwen3-ASR 1.7B')}</text>
            <text x="62" y="228" class="detail muted">{t('Tap Download to resume.', '点「下载」继续。')}</text>
          {/if}
          {#if phase >= 3}
            <text x="62" y="272" class="tag strong" fill="var(--accent)">{t('Download ›', '下载 ›')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="72" y="328" width="254" height="12" rx="6" fill="var(--bg)" stroke="var(--line)" opacity="0.85" />
            <rect x="58" y="344" width="282" height="12" rx="6" fill="var(--bg)" stroke="var(--line)" opacity="0.7" />
            <text x="44" y="378" class="detail muted">{t('older cards peek under · up to 2', '旧卡在下面露出 · 最多 2 张')}</text>
          {/if}

          <text x="372" y="96" class="boxtitle">{t('CARD PARTS', '卡上的部件')}</text>
          {#each [
            { en: 'severity icon', zh: '严重程度图标', ph: 1 },
            { en: 'title (≤2 lines)', zh: '标题（≤2 行）', ph: 1 },
            { en: `summary (≤${VOXT_NOTIFY_SUMMARY_LINES} lines)`, zh: `说明（≤${VOXT_NOTIFY_SUMMARY_LINES} 行）`, ph: 2 },
            { en: 'action that fixes it', zh: '能处理的按钮', ph: 3 },
            { en: '× dismiss', zh: '× 关闭', ph: 3 },
          ] as p, i}
            {#if phase >= p.ph}
              <text x="372" y={132 + i * 30} class="detail">{t(p.en, p.zh)}</text>
            {/if}
          {/each}
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t(`newest whole · ${VOXT_NOTIFY_PEEK} older peek under`, `最新完整 · 下面露 ${VOXT_NOTIFY_PEEK} 张旧卡`)}</text>
      {:else if step === 1}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t(`NEWEST ${VOXT_NOTIFY_MAX} · SAME PROBLEM ONCE`, `最新 ${VOXT_NOTIFY_MAX} 张 · 同一问题只一次`)}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('a short list, no pile-up', '一个短列表，不会越堆越多')}</text>

        {#if phone}
          <text x="28" y="88" class="label" font-size="16">{t('KEPT', '保留')} <tspan fill="var(--fg)">{s2.count}</tspan> <tspan fill="var(--muted)">/ {VOXT_NOTIFY_MAX}</tspan></text>
          {#each s2.top as c, i}
            <rect x="24" y={104 + i * 58} width="252" height="46" rx="8" fill="var(--bg)" stroke={c.id === 200 && phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={c.id === 200 && phase >= 4 ? 2 : 1} />
            <text x="38" y={132 + i * 58} class="detail">#{c.id} · {c.title}</text>
          {/each}
          {#if phase >= 2 && phase < 3}<text x="24" y="366" class="detail">{t('two more → 200', '再来两条 → 200')}</text>{/if}
          {#if phase >= 3 && phase < 4}<text x="24" y="366" class="detail">{t('a 201st → oldest #197 drops', '第 201 条 → 最旧的 #197 掉出')}</text>{/if}
          {#if phase >= 4}<text x="24" y="366" class="detail">{t('same ID #200 → its card replaced', '同一个 ID #200 → 换掉那张卡')}</text>{/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t(`at most ${VOXT_NOTIFY_MAX}; the oldest drops`, `最多 ${VOXT_NOTIFY_MAX} 条；最旧的掉出`)}</text>
        {:else}
          <rect x="40" y="80" width="320" height="420" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="60" y="112" class="label" font-size="16">{t('KEPT', '保留')} <tspan fill="var(--fg)">{s2.count}</tspan> <tspan fill="var(--muted)">/ {VOXT_NOTIFY_MAX}</tspan></text>
          {#each s2.top as c, i}
            <rect x="60" y={140 + i * 72} width="280" height="58" rx="8" fill="var(--bg)" stroke={c.id === 200 && phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={c.id === 200 && phase >= 4 ? 2 : 1} />
            <text x="76" y={176 + i * 72} class="detail">#{c.id} · {c.title}</text>
          {/each}
          <text x="372" y="96" class="boxtitle">{t('WHAT IT DOES', '它怎么做')}</text>
          {#if phase >= 1}<text x="372" y="136" class="detail">{t(`keep the newest ${VOXT_NOTIFY_MAX}`, `只留最新 ${VOXT_NOTIFY_MAX} 条`)}</text>{/if}
          {#if phase >= 2}<text x="372" y="166" class="detail">{t('199 and 200 arrive → 200', '来了 199、200 → 200')}</text>{/if}
          {#if phase >= 3}<text x="372" y="196" class="detail">{t('201st → #197 drops, still 200', '第 201 条 → #197 掉出，仍是 200')}</text>{/if}
          {#if phase >= 4}
            <text x="372" y="230" class="detail">{t('same ID #200 posted again', '同一个 ID #200 再发一次')}</text>
            <text x="372" y="254" class="detail muted">{t('replaces that card, no second', '换掉那张卡，不加第二张')}</text>
          {/if}
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('198 → 199 → 200 → 201 (drops) → same #200 replaces', '198 → 199 → 200 → 201（掉出）→ 同 #200 替换')}</text>
      {:else if step === 2}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('SAVED · EXCEPT ERRORS', '会保存 · 出错除外')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('what survives a restart', '重启后还留下什么')}</text>

        {#if phone}
          {#each [['info', 'Info', '信息'], ['success', 'Success', '成功'], ['warning', 'Warning', '警告']] as [k, name, nameZh], i}
            <rect x="24" y={78 + i * 74} width="252" height="60" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <circle cx="42" cy={102 + i * 74} r="8" fill={sevColor(k)} />
            <text x="42" y={106 + i * 74} text-anchor="middle" class="glyph">{sevGlyph(k)}</text>
            <text x="58" y={106 + i * 74} class="detail">{t(name, nameZh)}</text>
            {#if phase >= 2}<text x="262" y={106 + i * 74} text-anchor="end" class="tag strong" fill="var(--accent)">{t('saved', '已存')}</text>{/if}
          {/each}
          <rect x="24" y="310" width="252" height="60" rx="8" fill="var(--bg)" stroke={phase >= 3 ? 'var(--eos)' : 'var(--line)'} stroke-dasharray={phase >= 3 ? '6 5' : undefined} opacity={phase >= 3 ? 0.5 : 1} />
          <circle cx="42" cy="334" r="8" fill={sevColor('error')} opacity={phase >= 3 ? 0.5 : 1} />
          <text x="42" y="338" text-anchor="middle" class="glyph" opacity={phase >= 3 ? 0.5 : 1}>{sevGlyph('error')}</text>
          <text x="58" y="338" class="detail" opacity={phase >= 3 ? 0.5 : 1}>{t('Error', '出错')}</text>
          {#if phase >= 3}<text x="262" y="338" text-anchor="end" class="tag strong" fill="var(--eos)">{t('gone', '没了')}</text>{/if}
          {#if phase >= 1}<text x="24" y="404" class="detail">{t('restart ↻', '重启 ↻')}</text>{/if}
          {#if phase >= 4}<text x="24" y="428" class="detail muted">{t('3 came back; the error did not', '回来 3 张；出错那张没有')}</text>{/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('saved: info, success, warning · not saved: error', '存：信息、成功、警告 · 不存：出错')}</text>
        {:else}
          <text x="60" y="96" class="boxtitle">{t('BEFORE THE RESTART', '重启前')}</text>
          {#each [['info', 'Info', '信息'], ['success', 'Success', '成功'], ['warning', 'Warning', '警告']] as [k, name, nameZh], i}
            <rect x="60" y={116 + i * 74} width="260" height="58" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <circle cx="80" cy={146 + i * 74} r="9" fill={sevColor(k)} />
            <text x="80" y={150 + i * 74} text-anchor="middle" class="glyph">{sevGlyph(k)}</text>
            <text x="98" y={150 + i * 74} class="detail">{t(name, nameZh)}</text>
            {#if phase >= 2}<text x="304" y={150 + i * 74} text-anchor="end" class="tag strong" fill="var(--accent)">{t('saved', '已存')}</text>{/if}
          {/each}
          <rect x="60" y="338" width="260" height="58" rx="8" fill="var(--bg)" stroke={phase >= 3 ? 'var(--eos)' : 'var(--line)'} stroke-dasharray={phase >= 3 ? '6 5' : undefined} opacity={phase >= 3 ? 0.5 : 1} />
          <circle cx="80" cy="368" r="9" fill={sevColor('error')} opacity={phase >= 3 ? 0.5 : 1} />
          <text x="80" y="372" text-anchor="middle" class="glyph" opacity={phase >= 3 ? 0.5 : 1}>{sevGlyph('error')}</text>
          <text x="98" y="372" class="detail" opacity={phase >= 3 ? 0.5 : 1}>{t('Error', '出错')}</text>
          {#if phase >= 3}<text x="304" y="372" text-anchor="end" class="tag strong" fill="var(--eos)">{t('gone', '没了')}</text>{/if}

          {#if phase >= 1}
            <text x="372" y={phase >= 4 ? 250 : 300} text-anchor="middle" class="label" font-size="24">↻</text>
            <text x="372" y={phase >= 4 ? 276 : 326} text-anchor="middle" class="detail">{t('restart', '重启')}</text>
          {/if}
          {#if phase >= 4}
            <text x="372" y="320" class="boxtitle">{t('AFTER', '之后')}</text>
            <text x="372" y="348" class="detail">{t('3 came back', '回来 3 张')}</text>
            <text x="372" y="372" class="detail muted">{t('the error did not', '出错那张没有')}</text>
          {/if}
          <text x="372" y="96" class="boxtitle">{t('THE RULE', '规则')}</text>
          {#if phase >= 2}<text x="372" y="132" class="detail">{t('store severity ≠ error', '保存严重程度 ≠ 出错')}</text>{/if}
          {#if phase >= 1}<text x="372" y="162" class="detail">{t('info · success · warning', '信息 · 成功 · 警告')}</text>{/if}
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('saved: info/success/warning · not saved: error', '存：信息／成功／警告 · 不存：出错')}</text>
      {:else}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('THE DOT · × · CLEAR ALL', '圆点 · × · 全部清除')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('how notices come and go', '通知怎么来、怎么走')}</text>

        {#if phone}
          <rect x="24" y="72" width="252" height="74" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="40" y="98" class="label">{t('RAIL · SETTINGS', '侧栏 · 设置')}</text>
          <circle cx="42" cy="124" r="12" fill="none" stroke="var(--fg)" stroke-width="2" />
          <text x="42" y="129" text-anchor="middle" class="glyph-mono">⚙</text>
          {#if s4Dot}<circle data-dot cx="53" cy="113" r="4" fill="var(--eos)" />{/if}
          <text x="66" y="129" class="detail">{`${s4Count} ${t('notifications', '条通知')}`}</text>

          {#if s4Open}
            <rect x="24" y="160" width="252" height="300" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="38" y="184" class="label">{t('NOTICES', '通知')} <tspan class="detail muted">· {t('newest on top', '最新的在上')}</tspan></text>
            {#if s4Count > 1}<text x="262" y="184" text-anchor="end" class="tag strong" fill="var(--accent)">{t('Clear all', '全部清除')}</text>{/if}
            {#each s4Cards as c, i}
              <rect x="38" y={196 + i * 62} width="224" height="52" rx="8" fill="var(--bg)" stroke="var(--line)" />
              <text x="52" y={226 + i * 62} class="detail">{t('notice', '通知')} {c}</text>
              <text x="248" y={226 + i * 62} text-anchor="end" class="detail muted">×</text>
            {/each}
            {#if phase >= 2 && phase < 3}<text x="38" y="404" class="detail">{t('× removed newest A', '× 移走最新的 A')}</text>{/if}
          {:else if phase >= 3}
            <rect x="24" y="160" width="252" height="120" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="6 5" />
            <text x="38" y="192" class="detail">{t('Clear all closed the popover', '全部清除关掉了弹层')}</text>
            <text x="38" y="222" class="detail muted">{t('0 notifications · dot gone', '0 条通知 · 点也没了')}</text>
          {:else}
            <text x="24" y="170" class="detail">{t('click the dot to open the stack', '点圆点打开这一叠')}</text>
          {/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('dot = notices exist; opening does not clear it', '有点=有通知；打开不会清掉')}</text>
        {:else}
          <rect x="40" y="80" width="180" height="380" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="60" y="108" class="label">{t('RAIL', '侧栏')}</text>
          <circle cx="90" cy="156" r="16" fill="none" stroke="var(--fg)" stroke-width="2" />
          <text x="90" y="162" text-anchor="middle" class="glyph-mono">⚙</text>
          {#if s4Dot}<circle data-dot cx="104" cy="142" r="5" fill="var(--eos)" />{/if}
          <text x="60" y="196" class="detail">{t('Settings', '设置')}</text>
          <text x="60" y="222" class="detail muted">{`${s4Count} ${t('notifications', '条通知')}`}</text>

          {#if s4Open}
            <rect x="248" y="80" width="432" height="380" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="268" y="108" class="label">{t('NOTICES', '通知')} <tspan class="detail muted">· {t('newest on top', '最新的在上')}</tspan></text>
            {#if s4Count > 1}<text x="660" y="108" text-anchor="end" class="tag strong" fill="var(--accent)">{t('Clear all', '全部清除')}</text>{/if}
            {#each s4Cards as c, i}
              <rect x="268" y={126 + i * 62} width="392" height="52" rx="8" fill="var(--bg)" stroke="var(--line)" />
              <text x="284" y={156 + i * 62} class="detail">{t('notice', '通知')} {c}</text>
              <text x="644" y={156 + i * 62} text-anchor="end" class="detail muted">×</text>
            {/each}
            {#if phase >= 2 && phase < 3}<text x="268" y="332" class="detail">{t('× removed newest A; B and C remain', '× 移走最新的 A；B、C 还在')}</text>{/if}
          {:else if phase >= 3}
            <rect x="248" y="80" width="432" height="380" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="6 5" />
            <text x="268" y="120" class="detail">{t('Clear all closed the popover', '全部清除关掉了弹层')}</text>
            <text x="268" y="150" class="detail muted">{t('0 notifications · dot gone', '0 条通知 · 点也没了')}</text>
          {:else}
            <text x="268" y="120" class="detail">{t('click the dot to open the stack', '点圆点打开这一叠')}</text>
          {/if}
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('dot = any notice · Clear all closes', '有点=有通知 · 全部清除关弹层')}</text>
      {/if}
      {#if !reduced}<LoopProgress ms={lapMs} {lap} x={W - 64} y={H - 44} />{/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 16px; font-weight: 650; fill: var(--fg); }
  .subtitle { font-size: 13px; font-weight: 600; fill: var(--accent); }
  .label { font-size: 12px; font-weight: 700; fill: var(--fg); }
  .boxtitle { font-size: 12px; font-weight: 700; fill: var(--accent); }
  .detail { font-size: 12px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .muted { fill: var(--muted); }
  .glyph { font-size: 12px; font-weight: 700; fill: var(--bg); }
  .glyph-mono { font-size: 18px; fill: var(--fg); }
  .tag { font-size: 11px; font-weight: 600; }
  .footnote { font-size: 11.5px; fill: var(--muted); }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .tag, .footnote { font-size: 11px; }
    .glyph { font-size: 11px; }
  }
</style>
