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
    caption: `A notice is one card: an icon, a title, short lines, an action and ×. The newest is whole on top; two older cards peek under.`,
    captionZh: `通知是一张卡：图标、标题、几行字、处理按钮和 ×。最新的完整在上，下面露出两张旧卡。`,
  }, {
    caption: `The centre keeps the newest ${VOXT_NOTIFY_MAX} cards, newest first. The same problem posted again replaces its card, so it shows once.`,
    captionZh: `中心只留最新 ${VOXT_NOTIFY_MAX} 张，最新的在前。同一个问题再报会换掉那张卡，只显示一次。`,
  }, {
    caption: 'Info, success and warning cards are saved and come back after a restart. An error card stays only for its session.',
    captionZh: '信息、成功和警告的卡会保存，重启后还在。出错的卡只留这一次会话。',
  }, {
    caption: 'A dot on Settings means notices exist; clicking it opens the same cards. × removes one and Clear all empties them; a result has an answer card.',
    captionZh: '设置上的点表示有通知，点它打开同一叠卡。× 移走一张、全部清除清空，结果在答案卡里。',
  }];

  const ariaLabels = [{
    en: `A notice is one card in the stack at the foot of the sidebar. The card has a severity icon (info, success, warning or error), a title, up to ${VOXT_NOTIFY_SUMMARY_LINES} short summary lines, an optional action button and a dismiss cross. The newest card is whole on top; up to ${VOXT_NOTIFY_PEEK} older cards show their foot under it.`,
    zh: `通知是侧边栏底部那叠卡里的一张。卡上有一个表示严重程度的图标（信息、成功、警告或出错）、一个标题、最多 ${VOXT_NOTIFY_SUMMARY_LINES} 行短说明、一个可选的行动按钮和一个关闭的叉。最新的那张完整地在最上面；下面最多露出 ${VOXT_NOTIFY_PEEK} 张旧卡的底边。`,
  }, {
    en: `The centre keeps at most ${VOXT_NOTIFY_MAX} notices, newest first. When a full list takes another, the oldest drops off the bottom. Posting a notice with the same ID as one already stored replaces that card instead of adding a second, so a repeated problem shows once.`,
    zh: `通知中心最多保留 ${VOXT_NOTIFY_MAX} 条，最新的在前。列表满了再来一条，最旧的从底部掉出去。用同一个 ID 再发一条，会替换原来那张卡而不是再加一张，所以重复的问题只显示一次。`,
  }, {
    en: 'Notifications whose severity is info, success or warning are written to a document and loaded again at the next start. An error notification is kept only in memory for the session that had it; it is filtered out before saving, so it does not return after a restart.',
    zh: '严重程度是信息、成功或警告的通知会写进一份文档，下次启动再读回来。出错的通知只在出问题的那次会话的内存里保留；保存前会被滤掉，所以重启后不会回来。',
  }, {
    en: `The Settings icon in the rail shows a dot while there is at least one notice; clicking it opens the same stack in a popover, with Settings under it. × removes one card and the next rises; with more than one card a Clear all empties the stack and the dot goes. Examples that raise a card: a script name reading the history for the first time, a finished download or a ready update, and a stopped helper, each with its own action. A request's result is a separate answer card, not a notice.`,
    zh: `侧栏的设置图标在至少有一条通知时显示一个点；点它会在弹层里打开同一叠卡，下面还有一行「设置」。× 移走一张，下一张顶上来；超过一张时有「全部清除」，清空后点也没了。会弹卡的例子：一个脚本名第一次来读历史、下载完成或更新就绪、helper 停了，各自带自己的行动按钮。某次请求自己的结果是单独的答案卡，不是通知。`,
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

  const PHASE_COUNTS = [5, 5, 5, 5];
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
  const shownCards = $derived(phase >= 4 ? 0 : phase >= 3 ? 2 : 3);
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

          {#if phase >= 4}
            <rect x="42" y="150" width="228" height="12" rx="5" fill="var(--bg)" stroke="var(--line)" opacity="0.7" />
            <rect x="34" y="140" width="244" height="12" rx="5" fill="var(--bg)" stroke="var(--line)" opacity="0.85" />
          {/if}
          {#if phase >= 1}
            <rect x="26" y="126" width="260" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <circle cx="44" cy="150" r="8" fill={sevColor('warning')} />
            <text x="44" y="154" text-anchor="middle" class="glyph">{sevGlyph('warning')}</text>
            <text x="60" y="155" class="detail strong">{t('Download finished', '下载完成')}</text>
            <text x="248" y="155" text-anchor="end" class="detail muted">×</text>
          {/if}
          {#if phase >= 2}
            <text x="42" y="184" class="detail">{t('Qwen3-ASR 1.7B is ready.', 'Qwen3-ASR 1.7B 已就绪。')}</text>
            <text x="42" y="206" class="detail muted">{t('The speech model can run now.', '语音模型现在能用了。')}</text>
          {/if}
          {#if phase >= 3}
            <text x="42" y="244" class="tag strong" fill="var(--accent)">{t('Download ›', '下载 ›')}</text>
          {/if}
          {#if phase >= 4}
            <text x="26" y="300" class="detail muted">{t('older cards peek under · up to 2', '旧卡在下面露出 · 最多 2 张')}</text>
          {/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('newest on top · two older peek under', '最新在上 · 下面露两张旧卡')}</text>
        {:else}
          <rect x="16" y="70" width="330" height="430" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="36" y="96" class="label">{t('SIDEBAR · FOOT', '侧边栏 · 底部')}</text>
          <text x="36" y="116" class="detail muted">{t('the stack sits here', '通知叠放在这里')}</text>

          {#if phase >= 4}
            <rect x="72" y="356" width="254" height="14" rx="6" fill="var(--bg)" stroke="var(--line)" opacity="0.6" />
            <rect x="58" y="344" width="282" height="14" rx="6" fill="var(--bg)" stroke="var(--line)" opacity="0.8" />
          {/if}
          {#if phase >= 1}
            <rect x="44" y="142" width="310" height="180" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <circle cx="66" cy="168" r="9" fill={sevColor('warning')} />
            <text x="66" y="172" text-anchor="middle" class="glyph">{sevGlyph('warning')}</text>
            <text x="84" y="173" class="detail strong">{t('Download finished', '下载完成')}</text>
            <text x="336" y="173" text-anchor="end" class="detail muted">×</text>
          {/if}
          {#if phase >= 2}
            <text x="62" y="206" class="detail">{t('Qwen3-ASR 1.7B is ready.', 'Qwen3-ASR 1.7B 已就绪。')}</text>
            <text x="62" y="228" class="detail muted">{t('The speech model can run now.', '语音模型现在能用了。')}</text>
          {/if}
          {#if phase >= 3}
            <text x="62" y="272" class="tag strong" fill="var(--accent)">{t('Download ›', '下载 ›')}</text>
          {/if}
          {#if phase >= 4}
            <text x="44" y="386" class="detail muted">{t('older cards peek under · up to 2', '旧卡在下面露出 · 最多 2 张')}</text>
          {/if}

          <text x="372" y="96" class="boxtitle">{t('CARD PARTS', '卡上的部件')}</text>
          {#each [
            { key: 'icon', en: 'severity icon', zh: '严重程度图标', ph: 1 },
            { key: 'title', en: 'title (≤2 lines)', zh: '标题（≤2 行）', ph: 1 },
            { key: 'lines', en: `summary (≤${VOXT_NOTIFY_SUMMARY_LINES} lines)`, zh: `说明（≤${VOXT_NOTIFY_SUMMARY_LINES} 行）`, ph: 2 },
            { key: 'action', en: 'action that fixes it', zh: '能处理的按钮', ph: 3 },
            { key: 'x', en: '× dismiss', zh: '× 关闭', ph: 3 },
          ] as p, i}
            {#if phase >= p.ph}
              <text x="372" y={132 + i * 30} class="detail">{p.en}</text>
            {/if}
          {/each}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t(`The newest card is whole; up to ${VOXT_NOTIFY_PEEK} older cards peek under.`, `最新的卡完整显示；下面最多露出 ${VOXT_NOTIFY_PEEK} 张旧卡。`)}</text>
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('NEWEST 200 · SAME PROBLEM ONCE', `最新 ${VOXT_NOTIFY_MAX} 张 · 同一问题只一次`)}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('a short list, no pile-up', '一个短列表，不会越堆越多')}</text>

        {#if phone}
          <text x="28" y="86" class="label">{t('KEPT', '保留')} {phase >= 3 ? VOXT_NOTIFY_MAX : phase >= 2 ? VOXT_NOTIFY_MAX - 1 : 198} / {VOXT_NOTIFY_MAX}</text>
          {#each [0, 1, 2, 3] as c}
            {#if phase >= 3 ? c < 3 : c < 4}
              <rect x="28" y={100 + c * 54} width="244" height="44" rx="8" fill="var(--bg)" stroke="var(--line)" />
              <text x="40" y={128 + c * 54} class="detail">{t('a notice', '一条通知')} #{phase >= 3 ? c + 2 : c + 1}</text>
            {/if}
          {/each}
          {#if phase >= 3}<text x="28" y="330" class="detail">{t('oldest drops off', '最旧的掉出去')}</text>{/if}
          {#if phase >= 4}
            <rect x="28" y="356" width="244" height="60" rx="8" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
            <text x="40" y="382" class="detail strong">{t('same ID → replaced', '同一个 ID → 换掉')}</text>
            <text x="40" y="402" class="detail muted">{t('still one card', '还是只有一张')}</text>
          {/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t(`at most ${VOXT_NOTIFY_MAX}; the oldest drops`, `最多 ${VOXT_NOTIFY_MAX} 条；最旧的掉出`)}</text>
        {:else}
          <rect x="40" y="80" width="320" height="420" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="60" y="112" class="label" font-size="16">{t('KEPT', '保留')} <tspan fill="var(--fg)">{phase >= 3 ? VOXT_NOTIFY_MAX : phase >= 2 ? VOXT_NOTIFY_MAX - 1 : 198}</tspan> <tspan fill="var(--muted)">/ {VOXT_NOTIFY_MAX}</tspan></text>
          {#each [0, 1, 2, 3] as c}
            {#if phase >= 3 ? c < 3 : c < 4}
              <rect x="60" y={140 + c * 72} width="280" height="58" rx="8" fill="var(--bg)" stroke="var(--line)" />
              <text x="76" y={176 + c * 72} class="detail">{t('a notice', '一条通知')} #{phase >= 3 ? c + 2 : c + 1}</text>
            {/if}
          {/each}
          <text x="372" y="96" class="boxtitle">{t('WHAT IT DOES', '它怎么做')}</text>
          {#if phase >= 1}<text x="372" y="136" class="detail">{t(`keep the newest ${VOXT_NOTIFY_MAX}`, `只留最新 ${VOXT_NOTIFY_MAX} 条`)}</text>{/if}
          {#if phase >= 2}<text x="372" y="166" class="detail">{t('a 200th arrives', '来了第 200 条')}</text>{/if}
          {#if phase >= 3}<text x="372" y="196" class="detail">{t('a 201st → oldest drops', '第 201 条 → 最旧的掉出')}</text>{/if}
          {#if phase >= 4}
            <text x="372" y="230" class="detail">{t('same ID posted again', '同一个 ID 再发一次')}</text>
            <text x="372" y="254" class="detail muted">{t('replaces that card', '换掉那张卡')}</text>
          {/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t(`The list is newest first; posting the same ID replaces its card instead of adding one.`, `列表最新的在前；同一个 ID 再发会替换那张卡，而不是再加一张。`)}</text>
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('SAVED · EXCEPT ERRORS', '会保存 · 出错除外')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('what survives a restart', '重启后还留下什么')}</text>

        {#if phone}
          {#each [['info', 'Info'], ['success', 'Success'], ['warning', 'Warning']] as [k, name], i}
            <rect x="24" y={78 + i * 74} width="252" height="60" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <circle cx="42" cy={102 + i * 74} r="8" fill={sevColor(k)} />
            <text x="42" y={106 + i * 74} text-anchor="middle" class="glyph">{sevGlyph(k)}</text>
            <text x="58" y={106 + i * 74} class="detail">{name}</text>
            {#if phase >= 2}<text x="262" y={106 + i * 74} text-anchor="end" class="tag strong" fill="var(--accent)">{t('saved', '已存')}</text>{/if}
          {/each}
          <rect x="24" y="310" width="252" height="60" rx="8" fill="var(--bg)" stroke={phase >= 3 ? 'var(--eos)' : 'var(--line)'} stroke-dasharray={phase >= 3 ? '6 5' : undefined} opacity={phase >= 3 ? 0.5 : 1} />
          <circle cx="42" cy="334" r="8" fill={sevColor('error')} opacity={phase >= 3 ? 0.5 : 1} />
          <text x="42" y="338" text-anchor="middle" class="glyph" opacity={phase >= 3 ? 0.5 : 1}>{sevGlyph('error')}</text>
          <text x="58" y="338" class="detail" opacity={phase >= 3 ? 0.5 : 1}>Error</text>
          {#if phase >= 3}<text x="262" y="338" text-anchor="end" class="tag strong" fill="var(--eos)">{t('gone', '没了')}</text>{/if}
          {#if phase >= 1}<text x="24" y="404" class="detail">{t('restart ↻', '重启 ↻')}</text>{/if}
          {#if phase >= 4}<text x="24" y="428" class="detail muted">{t('saved cards reload; the error was never saved', '存下的卡读回来；出错的卡从没存')}</text>{/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('saved: info, success, warning · not saved: error', '存：信息、成功、警告 · 不存：出错')}</text>
        {:else}
          <text x="60" y="96" class="boxtitle">{t('BEFORE THE RESTART', '重启前')}</text>
          {#each [['info', 'Info'], ['success', 'Success'], ['warning', 'Warning']] as [k, name], i}
            <rect x="60" y={116 + i * 74} width="260" height="58" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <circle cx="80" cy={146 + i * 74} r="9" fill={sevColor(k)} />
            <text x="80" y={150 + i * 74} text-anchor="middle" class="glyph">{sevGlyph(k)}</text>
            <text x="98" y={150 + i * 74} class="detail">{name}</text>
            {#if phase >= 2}<text x="304" y={150 + i * 74} text-anchor="end" class="tag strong" fill="var(--accent)">{t('saved', '已存')}</text>{/if}
          {/each}
          <rect x="60" y="338" width="260" height="58" rx="8" fill="var(--bg)" stroke={phase >= 3 ? 'var(--eos)' : 'var(--line)'} stroke-dasharray={phase >= 3 ? '6 5' : undefined} opacity={phase >= 3 ? 0.5 : 1} />
          <circle cx="80" cy="368" r="9" fill={sevColor('error')} opacity={phase >= 3 ? 0.5 : 1} />
          <text x="80" y="372" text-anchor="middle" class="glyph" opacity={phase >= 3 ? 0.5 : 1}>{sevGlyph('error')}</text>
          <text x="98" y="372" class="detail" opacity={phase >= 3 ? 0.5 : 1}>Error</text>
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
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Error notifications stay only for the session; the centre filters them out before saving.', '出错的通知只在这会话里；中心保存前把它们滤掉。')}</text>
        {/if}
      {:else if step === 3}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('THE DOT · × · CLEAR ALL', '圆点 · × · 全部清除')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('how notices come and go', '通知怎么来、怎么走')}</text>

        {#if phone}
          <rect x="24" y="72" width="252" height="70" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="40" y="98" class="label">{t('RAIL · SETTINGS', '侧栏 · 设置')}</text>
          <circle cx="40" cy="122" r="12" fill="none" stroke="var(--fg)" stroke-width="2" />
          <text x="40" y="126" text-anchor="middle" class="glyph-mono">⚙</text>
          {#if phase < 2}<circle cx="50" cy="112" r="4" fill="var(--eos)" />{/if}
          <text x="66" y="126" class="detail">{phase < 2 ? t('dot · notices exist', '有点 · 有通知') : t('opened · stack shows', '打开 · 显示这叠')}</text>

          {#if phase >= 1}
            {#each [0, 1, 2] as c}
              {#if c < shownCards}
                <rect x="24" y={156 + c * 52} width="252" height="44" rx="8" fill="var(--bg)" stroke="var(--line)" />
                <text x="36" y={184 + c * 52} class="detail">{t('a notice', '一条通知')}</text>
                {#if phase >= 1}<text x="262" y={184 + c * 52} text-anchor="end" class="detail muted">×</text>{/if}
              {/if}
            {/each}
          {/if}
          {#if phase >= 1 && phase < 2}<text x="24" y="336" class="detail">{t('opening the stack', '打开这一叠')}</text>{/if}
          {#if phase >= 3}<text x="24" y="336" class="detail">{t('× removed the newest', '× 移走了最新一张')}</text>{/if}
          {#if phase >= 4}<text x="24" y="336" class="detail">{t('Clear all emptied the rest', '全部清除清空其余')}</text>{/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('dot = any notice · Clear all when >1', '有点=有通知 · 多于一张才全部清除')}</text>
        {:else}
          <rect x="40" y="80" width="180" height="380" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="60" y="108" class="label">{t('RAIL', '侧栏')}</text>
          <circle cx="90" cy="156" r="16" fill="none" stroke="var(--fg)" stroke-width="2" />
          <text x="90" y="161" text-anchor="middle" class="glyph-mono">⚙</text>
          {#if phase < 2}<circle cx="104" cy="142" r="5" fill="var(--eos)" />{/if}
          <text x="60" y="196" class="detail">{t('Settings', '设置')}</text>
          <text x="60" y="222" class="detail muted">{phase < 2 ? t('dot · notices exist', '有点 · 有通知') : t('opened', '打开')}</text>

          <rect x="248" y="80" width="432" height="380" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="268" y="108" class="label">{t('NOTICES', '通知')} {#if phase >= 1}<tspan class="detail muted">· {t('newest on top', '最新的在上')}</tspan>{/if}</text>
          {#if phase >= 1}
            {#if phase >= 4}
              <text x="268" y="132" class="detail">{t('0 notifications', '0 条通知')}</text>
            {:else if phase >= 2}
              <text x="268" y="132" class="detail">{t(`${3 - (phase >= 3 ? 1 : 0)} notifications`, `${3 - (phase >= 3 ? 1 : 0)} 条通知`)}  <tspan class="tag strong" fill="var(--accent)">{t('Clear all', '全部清除')}</tspan></text>
            {:else}
              <text x="268" y="132" class="detail">{t('a stack of cards', '一叠卡')}</text>
            {/if}
          {/if}
          {#each [0, 1, 2] as c}
            {#if c < shownCards}
              <rect x="268" y={150 + c * 58} width="392" height="48" rx="8" fill="var(--bg)" stroke="var(--line)" />
              <text x="284" y={180 + c * 58} class="detail">{t('a notice', '一条通知')}</text>
              <text x="644" y={180 + c * 58} text-anchor="end" class="detail muted">×</text>
            {/if}
          {/each}
          {#if phase >= 4}<text x="268" y="186" class="detail">{t('empty · dot gone', '空了 · 点也没了')}</text>{/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('The stack and Settings open from the one dot; × removes one, Clear all empties them.', '这一叠和设置都从同一个点打开；× 移走一张，全部清除清空整叠。')}</text>
        {/if}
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
