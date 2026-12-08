<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import StepControls from '../StepControls.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  const steps = [{
    caption: 'Type a word: every match turns red. The current one is white on red; Return goes to the next.',
    captionZh: '打一个词：每一处都变红。当前这一处是红底白字；回车跳到下一处。',
  }, {
    caption: 'A match ignores case. The whole query is found anywhere, even inside a word.',
    captionZh: '匹配不分大小写。整个搜索词哪里出现都算，词的中间也算。',
  }, {
    caption: 'Chinese is matched one character at a time, not one byte at a time.',
    captionZh: '中文按一个字一个字匹配，不按字节。',
  }, {
    caption: 'Return steps forward, wrapping around at the end. The row with the current match scrolls into view.',
    captionZh: '回车一处一处往前，到头绕回最上面。当前匹配所在的那一行会滚进视野。',
  }, {
    caption: 'The same box sits on these pages; each searches its own text. Settings marks names only; the prompt marks matches red as well.',
    captionZh: '同一个搜索框出现在这几页；各自搜自己的文字。设置只标名字；规则里的标记也是红的。',
  }];

  const ariaLabels = [{
    en: 'A dictionary search box with the word march. Two terms hold march. Both turn red; the one you are on is white on a red block, and the count beside the box reads 2 matches, then 1 of 2, then 2 of 2 as Return is pressed.',
    zh: '词典页的搜索框里打着 march。有两条词条带 march。两处都变红；当前一处在红块上是白字，旁边的计数先是「2 处」，按回车后变「第 1 处，共 2 处」，再按变「第 2 处，共 2 处」。',
  }, {
    en: 'The query march matches March with a capital M, so case is ignored. The query arch matches inside the word March, so the whole query is found anywhere. The query zzz matches nothing and the box says Not found.',
    zh: '搜索词 march 能匹配大写的 March：不分大小写。搜索词 arch 能在 March 这个词中间匹配：整个搜索词哪里出现都算。搜索词 zzz 什么也匹配不到，框里说「没有找到」。',
  }, {
    en: 'The query 会 matches the first character of 会议记录. The query 记录 matches its last two characters. Chinese is matched one character at a time, not one byte at a time.',
    zh: '搜索词 会 匹配 会议记录 的第一个字。搜索词 记录 匹配最后两个字。中文按一个字一个字匹配，不按字节。',
  }, {
    en: 'A list with three matches holds 1 of 3, 2 of 3, 3 of 3 as Return is pressed; the third match sits below the fold, so the list scrolls up to show it. One more Return wraps to 1 of 3.',
    zh: '一个有三处匹配的列表，按回车依次是「第 1 处，共 3 处」「第 2 处，共 3 处」「第 3 处，共 3 处」；第三处在屏幕下方，列表滚上去把它露出来。再按一次回车绕回「第 1 处，共 3 处」。',
  }, {
    en: 'One search box is shared by these pages. The Dictionary searches terms, aliases and notes; History searches each record; Meetings searches the transcript; Settings filters by title, description and English name and marks only the setting names; the Logs search each line. Find in the prompt marks every match of the whole rules text in red, the current one heavier and selected. Snippets use a plain filter with no marks or Return, so they are not part of this.',
    zh: '同一个搜索框被这几页共用。词典搜词条、别名和备注；历史搜每条记录；会议搜转写；设置按标题、说明和英文名过滤、只标设置名；日志搜每一行。规则里的查找把整段规则文字的每一处都标成红色，当前一处更粗并被选中。片段用的是普通过滤，没有标记也没有回车跳转，不算在这个框里。',
  }];

  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 600px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });
  const cur = $derived(steps[step]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived((phone ? [560, 540, 470, 560, 560] : [360, 340, 300, 360, 360])[step]);

  const PHASE_COUNTS = [4, 4, 3, 7, 5];
  const PHASE_MS = 1200;
  const REST_MS = 2600;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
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

  // Step 1: the current match, 0 = none, 1 or 2.
  const cur1 = $derived(step === 0 ? (phase >= 3 ? 2 : phase >= 2 ? 1 : 0) : 0);
  const count1 = $derived(phase >= 3 ? t('2 of 2', '第 2 处，共 2 处') : phase >= 2 ? t('1 of 2', '第 1 处，共 2 处') : phase >= 1 ? t('2 matches', '2 处') : '');

  // Step 4: current match index (0..3), the key pressed, and scroll.
  const cur3 = $derived(step === 3 ? ([0, 3, 2, 1, 2, 3, 1][phase] ?? 0) : 0);
  const scrolled = $derived(step === 3 && cur3 === 3);
  const key3 = $derived(step === 3 ? (phase === 0 ? t('type the word', '打下搜索词') : phase <= 3 ? 'Shift+Return' : 'Return') : '');
  const count3 = $derived(cur3 === 0 ? t('3 matches', '3 处') : t(`${cur3} of 3`, `第 ${cur3} 处，共 3 处`));
  const msg3 = $derived(step === 3 ? (phase === 0 ? t('no current yet', '还没有当前一处') : phase === 6 ? t('wrapped to the top', '绕回最上面') : phase <= 3 ? t('backward', '往回走') : t('forward', '往前走')) : '');

  const CHARW = 6.6;
  const query = 'march';
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)} data-cur={step === 0 ? cur1 : step === 3 ? cur3 : 0} data-count={step === 0 ? count1 : ''} data-scrolled={scrolled ? 'yes' : 'no'}>
      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('FIND EVERY MATCH', '标出每一处')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('type a word, every hit turns red', '打一个词，每一处都变红')}</text>

        <rect data-field x={phone ? 14 : 34} y={phone ? 62 : 72} width={phone ? 272 : 300} height={phone ? 32 : 34} rx="8" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 26 : 48} y={phone ? 84 : 94} class="mono" fill={phase >= 1 ? 'var(--fg)' : 'var(--muted)'}>{phase >= 1 ? query : t('Find', '查找')}</text>
        {#if phase >= 1}
          <text data-count x={phone ? 274 : 350} y={phone ? 84 : 94} text-anchor={phone ? 'end' : 'start'} class="count">{count1}</text>
        {/if}

        <text x={phone ? 14 : 34} y={phone ? 120 : 138} class="label">{t('TERMS', '词条')}</text>

        <rect x={phone ? 14 : 34} y={phone ? 132 : 150} width={phone ? 272 : 650} height="24" rx="5" fill="var(--bg)" stroke="var(--line)" />
        {#if phase >= 1 && cur1 !== 1}<rect data-tint="1" x={phone ? 18 : 40} y={phone ? 134 : 152} width={query.length * CHARW + 6} height="20" rx="4" fill="var(--eos)" opacity="0.16" />{/if}
        {#if cur1 === 1}<rect data-cur-block="1" x={phone ? 18 : 40} y={phone ? 134 : 152} width={query.length * CHARW + 6} height="20" rx="4" fill="var(--eos)" />{/if}
        <text x={phone ? 20 : 40} y={phone ? 149 : 167} class="mono">
          <tspan fill={cur1 === 1 ? '#ffffff' : (phase >= 1 ? 'var(--eos)' : 'var(--fg)')} font-weight={phase >= 1 ? 700 : 400}>{query}</tspan>
          <tspan fill="var(--fg)">{t(' budget · planned spend', ' 预算 · 计划开销')}</tspan>
        </text>

        <rect x={phone ? 14 : 34} y={phone ? 164 : 182} width={phone ? 272 : 650} height="24" rx="5" fill="var(--bg)" stroke="var(--line)" />
        {#if phase >= 1 && cur1 !== 2}<rect data-tint="2" x={phone ? 18 : 40} y={phone ? 166 : 184} width={query.length * CHARW + 6} height="20" rx="4" fill="var(--eos)" opacity="0.16" />{/if}
        {#if cur1 === 2}<rect data-cur-block="2" x={phone ? 18 : 40} y={phone ? 166 : 184} width={query.length * CHARW + 6} height="20" rx="4" fill="var(--eos)" />{/if}
        <text x={phone ? 20 : 40} y={phone ? 181 : 199} class="mono">
          <tspan fill={cur1 === 2 ? '#ffffff' : (phase >= 1 ? 'var(--eos)' : 'var(--fg)')} font-weight={phase >= 1 ? 700 : 400}>{query}</tspan>
          <tspan fill="var(--fg)">{t(' meeting · weekly sync', ' 会议 · 每周同步')}</tspan>
        </text>

        <rect x={phone ? 14 : 34} y={phone ? 196 : 214} width={phone ? 272 : 650} height="24" rx="5" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 20 : 40} y={phone ? 213 : 231} class="mono">{t('April review · notes', '四月复盘 · 笔记')}</text>

        <text x={W / 2} y={H - 26} text-anchor="middle" class="detail">{t('red = a match · white on red = the one Return is on', '红字 = 匹配 · 红底白字 = 回车停的那一处')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: find_marks.go (markSpans, count).', '出处：find_marks.go（markSpans、count）。')}</text>
      {:else if step === 1}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHERE A MATCH IS FOUND', '在哪里算匹配')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('case-blind, and found anywhere', '不分大小写，哪里都算')}</text>

        <rect x={phone ? 14 : 34} y="72" width={phone ? 272 : 320} height="78" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 26 : 48} y="96" class="label">{t('CASE IS IGNORED', '不分大小写')}</text>
        <text x={phone ? 26 : 48} y="122" class="mono">{t('query ', '查找 ')}<tspan fill="var(--muted)">march</tspan>{t(' → ', ' → ')}<tspan fill={phase >= 1 ? 'var(--eos)' : 'var(--fg)'} font-weight={phase >= 1 ? 700 : 400}>March</tspan></text>
        {#if phase >= 1}<text x={phone ? 26 : 48} y="142" class="detail" fill="var(--accent)">{t('✓ matched', '✓ 匹配')}</text>{/if}

        <rect x={phone ? 14 : 366} y={phone ? 160 : 72} width={phone ? 272 : 320} height="78" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 26 : 382} y={phone ? 184 : 96} class="label">{t('INSIDE A WORD', '词的中间')}</text>
        <text x={phone ? 26 : 382} y={phone ? 210 : 122} class="mono">{t('query ', '查找 ')}<tspan fill="var(--muted)">arch</tspan>{t(' → ', ' → ')}M<tspan fill={phase >= 2 ? 'var(--eos)' : 'var(--fg)'} font-weight={phase >= 2 ? 700 : 400}>arch</tspan></text>
        {#if phase >= 2}<text x={phone ? 26 : 382} y={phone ? 230 : 142} class="detail" fill="var(--accent)">{t('✓ the whole query, anywhere', '✓ 整个搜索词，哪里都算')}</text>{/if}

        <rect x={phone ? 14 : 34} y={phone ? 248 : 168} width={phone ? 272 : 320} height="70" rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 26 : 48} y={phone ? 272 : 192} class="label">{t('NO MATCH', '没有匹配')}</text>
        <text x={phone ? 26 : 48} y={phone ? 298 : 218} class="mono">{t('query ', '查找 ')}<tspan fill="var(--muted)">zzz</tspan>{t(' → ', ' → ')}{phase >= 3 ? t('Not found', '没有找到') : ''}</text>

        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Source: find_marks.go (findFolded).', '出处：find_marks.go（findFolded）。') : t('Source: find_marks.go (findFolded: case folded, whole query anywhere).', '出处：find_marks.go（findFolded：折大小写、整个搜索词哪里都算）。')}</text>
      {:else if step === 2}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('BY CHARACTER, NOT BYTE', '按字，不按字节')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('one Chinese character = one match unit', '一个汉字 = 一格')}</text>

        <rect x={phone ? 14 : 34} y="72" width={phone ? 272 : 320} height="78" rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 26 : 48} y="96" class="label">{t('ONE CHARACTER', '一个字')}</text>
        <text x={phone ? 26 : 48} y="122" class="mono">{t('query ', '查找 ')}<tspan fill="var(--muted)">会</tspan>{t(' → ', ' → ')}<tspan fill={phase >= 1 ? 'var(--eos)' : 'var(--fg)'} font-weight={phase >= 1 ? 700 : 400}>会</tspan>议记录</text>
        {#if phase >= 1}<text x={phone ? 26 : 48} y="142" class="detail" fill="var(--accent)">{t('✓ 1 of 1', '✓ 第 1 处，共 1 处')}</text>{/if}

        <rect x={phone ? 14 : 366} y={phone ? 160 : 72} width={phone ? 272 : 320} height="78" rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 26 : 382} y={phone ? 184 : 96} class="label">{t('TWO CHARACTERS', '两个字')}</text>
        <text x={phone ? 26 : 382} y={phone ? 210 : 122} class="mono">{t('query ', '查找 ')}<tspan fill="var(--muted)">记录</tspan>{t(' → 会议', ' → 会议')}<tspan fill={phase >= 2 ? 'var(--eos)' : 'var(--fg)'} font-weight={phase >= 2 ? 700 : 400}>记录</tspan></text>
        {#if phase >= 2}<text x={phone ? 26 : 382} y={phone ? 230 : 142} class="detail" fill="var(--accent)">{t('✓ 1 of 1', '✓ 第 1 处，共 1 处')}</text>{/if}

        <text x={W / 2} y={H - 26} text-anchor="middle" class="detail">{t('“会” is 3 bytes, but it is 1 match unit.', '「会」占 3 个字节，但只算 1 格。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Source: find_marks.go (findFolded).', '出处：find_marks.go（findFolded）。') : t('Source: find_marks.go (findFolded: rune offsets).', '出处：find_marks.go（findFolded：按 rune 给偏移）。')}</text>
      {:else if step === 3}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('STEP AND WRAP', '一处一处跳')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('Return forward, Shift+Return back, around the ends', '回车往前、Shift+回车往后、到头绕回')}</text>

        <text x={phone ? 14 : 34} y={phone ? 78 : 82} class="detail" fill="var(--accent)">{t('visible part of the list', '列表露出来的部分')}</text>
        <rect data-window x={phone ? 14 : 34} y={phone ? 86 : 90} width={phone ? 220 : 420} height={phone ? 80 : 84} rx="8" fill="none" stroke="var(--accent)" stroke-dasharray="5 4" />
        <rect x={phone ? 224 : 446} y={phone ? 88 : 92} width="4" height={phone ? 76 : 80} rx="2" fill="var(--line)" />
        <rect data-thumb x={phone ? 224 : 446} y={scrolled ? (phone ? 128 : 134) : (phone ? 88 : 92)} width="4" height={phone ? 34 : 36} rx="2" fill="var(--accent)" />

        {@const gap = phone ? 38 : 40}
        {@const row0y = phone ? 92 : 98}
        {@const scrollOff = cur3 === 3 ? 1 : 0}
        {@const labels = [t(' budget', ' 预算'), t(' meeting', ' 会议'), t(' review', ' 复盘')]}
        {#each [0, 1] as slot}
          {@const ri = scrollOff + slot}
          {@const y = row0y + slot * gap}
          {@const isCur = (ri + 1) === cur3}
          <rect x={phone ? 20 : 44} y={y} width={phone ? 200 : 396} height={phone ? 24 : 26} rx="5" fill="var(--bg)" stroke="var(--line)" />
          {#if isCur}<rect data-row-cur={ri + 1} x={phone ? 27 : 51} y={y + 3} width={query.length * CHARW + 6} height="20" rx="4" fill="var(--eos)" />{/if}
          <text x={phone ? 30 : 54} y={y + (phone ? 16 : 18)} class="mono">
            <tspan fill={isCur ? '#ffffff' : 'var(--eos)'} font-weight={700}>{query}</tspan>
            <tspan fill="var(--fg)">{labels[ri]}</tspan>
          </text>
        {/each}
        {@const msgX = phone ? 14 : 470}
        {@const msgY0 = phone ? 190 : 100}
        <text data-count x={msgX} y={msgY0} class="count">{count3}</text>
        <text data-key x={msgX} y={msgY0 + 24} class="detail" fill="var(--accent)">{t('key: ', '按键：')}{key3}</text>
        <text x={msgX} y={msgY0 + 48} class="detail">{msg3}</text>

        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: find_marks.go (advance, rowOf).', '出处：find_marks.go（advance、rowOf）。')}</text>
      {:else}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('ONE BOX, SEVERAL PAGES', '一个框，几页共用')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('the same query, each page’s own text', '同一个搜索词，各页自己的文字')}</text>

        <rect data-field x={phone ? 14 : 34} y={phone ? 62 : 70} width={phone ? 272 : 300} height={phone ? 32 : 34} rx="8" fill="var(--bg)" stroke="var(--accent)" />
        <text x={phone ? 26 : 48} y={phone ? 84 : 92} class="mono">meeting</text>
        <text x={phone ? 274 : 350} y={phone ? 84 : 92} text-anchor={phone ? 'end' : 'start'} class="detail">{t('this page’s field', '这一页的搜索框')}</text>

        {@const pageNames = [t('Dictionary', '词典'), t('History', '历史'), t('Meetings', '会议'), t('Settings', '设置'), t('Find in the prompt', '规则里的查找')]}
        {@const pagePre = ['', '', 'the ', '', 'kept ']}
        {@const pageHit = ['meeting', 'meeting', 'meeting', 'Meetings', 'meeting']}
        {@const pagePost = [' · weekly sync', ' transcript · 12:03', ' started at 9', ' (a setting row)', ' notes short']}
        {@const pageCount = ['1 of 1', '1 of 1', '1 of 2', '1 of 1', '1 of 3']}
        {@const pageScope = [t('searches terms, aliases, notes', '搜词条、别名、备注'), t('searches each record', '搜每条记录'), t('searches the transcript', '搜转写'), t('filters title/description/English; marks names only', '按标题/说明/英文过滤；只标名字'), t('whole rules text; red, current heavier + selected', '整段规则；红色，当前更粗并选中')]}
        {@const i = phase}
        {#if !phone}
          {#each pageNames as nm, j}
            <rect data-page={j} x={34 + j * 130} y="116" width="122" height="26" rx="6" fill="var(--bg)" stroke={j === i ? 'var(--accent)' : 'var(--line)'} />
            <text x={34 + j * 130 + 61} y="133" text-anchor="middle" class="detail" fill={j === i ? 'var(--accent)' : 'var(--fg)'}>{nm}</text>
          {/each}
        {/if}
        <rect data-panel x={phone ? 14 : 34} y={phone ? 104 : 154} width={phone ? 272 : 652} height={phone ? 150 : 120} rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 26 : 48} y={phone ? 128 : 180} class="label">{pageNames[i]}</text>
        {@const lineX = phone ? 26 : 48}
        {@const lineY = phone ? 162 : 214}
        {@const preW = pagePre[i].length * CHARW}
        {@const hitW = pageHit[i].length * CHARW}
        {#if i === 4}
          <rect data-sel x={lineX + preW} y={lineY - 15} width={hitW} height="20" rx="3" fill="none" stroke="var(--accent)" stroke-width="1.5" />
          <text x={lineX} y={lineY} class="mono"><tspan fill="var(--fg)">{pagePre[i]}</tspan><tspan fill="var(--eos)" font-weight={900}>{pageHit[i]}</tspan><tspan fill="var(--fg)">{pagePost[i]}</tspan></text>
        {:else}
          <rect data-hit x={lineX + preW} y={lineY - 15} width={hitW} height="20" rx="3" fill="var(--eos)" />
          <text x={lineX} y={lineY} class="mono"><tspan fill="var(--fg)">{pagePre[i]}</tspan><tspan fill="#ffffff" font-weight={700}>{pageHit[i]}</tspan><tspan fill="var(--fg)">{pagePost[i]}</tspan></text>
        {/if}
        <text data-count x={phone ? 26 : 48} y={phone ? 190 : 238} class="count">{pageCount[i]}</text>
        <text data-scope x={phone ? 26 : 48} y={phone ? 214 : 262} class="detail">{pageScope[i]}</text>

        <text x={W / 2} y={H - 26} text-anchor="middle" class="detail">{phone ? t('Logs share it; snippets do not.', '日志共用；片段不算。') : t('Meetings and logs share the box; snippets use a plain filter.', '会议和日志共用这个框；片段用普通过滤。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Source: find_marks.go; CHANGELOG #3869.', '出处：find_marks.go；CHANGELOG #3869。') : t('Source: find_marks.go; feature_prompts.go:112-120; settings_filter.go; CHANGELOG #3869.', '出处：find_marks.go；feature_prompts.go:112-120；settings_filter.go；CHANGELOG #3869。')}</text>
      {/if}
      <LoopProgress ms={lapMs} {lap} x={phone ? 236 : 640} y={phone ? H - 70 : 20} />
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 16px; font-weight: 650; fill: var(--fg); }
  .subtitle { font-size: 13px; font-weight: 600; fill: var(--accent); }
  .label { font-size: 12px; font-weight: 700; fill: var(--fg); }
  .detail { font-size: 11px; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .count { font-family: var(--mono); font-size: 12px; font-weight: 700; fill: var(--accent); }
  .footnote { font-size: 11px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .mono, .count, .footnote { font-size: 11px; }
  }
</style>
