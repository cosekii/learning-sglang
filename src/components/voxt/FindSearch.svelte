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
    caption: 'Return steps forward and Shift+Return steps back, wrapping at the ends. The current match’s row scrolls into view.',
    captionZh: '回车往前、Shift+回车往后，到头绕回。当前匹配所在的那一行会滚进视野。',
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
    en: 'A list with three matches. A fresh search has no current one; the first Shift+Return jumps to the last match, 3 of 3, and the list scrolls to show it. Shift+Return then walks back 3, 2, 1; Return walks forward 1, 2, 3 and scrolls again, then wraps to 1 of 3.',
    zh: '一个有三处匹配的列表。刚打词时还没有当前一处；第一次 Shift+回车直接跳到最后那处「第 3 处，共 3 处」，列表滚上去把它露出来。接着 Shift+回车往回走 3、2、1；回车往前走 1、2、3 并再次滚动，再按一次绕回第 1 处。',
  }, {
    en: 'One search box is shared by these pages. The Dictionary searches terms, aliases and notes; History shows one line for each record — the title, or the first line of its result, raw text or source text that holds the query — and counts the matches in that line; Meetings counts only the row\'s title and snippet and also shows the first transcript or translation line that holds the query, without counting it; Settings filters by title, description and English name and marks only the setting names; the Logs search each line. Find in the prompt marks every match of the whole rules text in red, the current one heavier and selected. Snippets use a plain filter with no marks or Return, so they are not part of this.',
    zh: '同一个搜索框被这几页共用。词典搜词条、别名和备注；历史给每条记录显示一行——标题，或结果、原文、来源里含词的第一行——并在这一行里数匹配；会议只统计记录的标题和摘要，另外显示含词的转写或翻译第一行，但不计数；设置按标题、说明和英文名过滤、只标设置名；日志搜每一行。规则里的查找把整段规则文字的每一处都标成红色，当前一处更粗并被选中。片段用的是普通过滤，没有标记也没有回车跳转，不算在这个框里。',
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
  const H = $derived((phone ? [280, 280, 280, 290, 280] : [360, 340, 300, 360, 380])[step]);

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
  const ord = (n: number) => (n === 1 ? '1st' : n === 2 ? '2nd' : n === 3 ? '3rd' : `${n}th`);
  const query = 'march';
  const segX = (segs: string[]) => { let x = 0; return segs.map((seg) => { const at = x; x += seg.length * CHARW; return at; }); };
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" style={phone ? 'max-width: 352px; margin-inline: auto;' : ''} aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)} data-cur={step === 0 ? cur1 : step === 3 ? cur3 : 0} data-count={step === 0 ? count1 : ''} data-scrolled={scrolled ? 'yes' : 'no'}>
      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('FIND EVERY MATCH', '标出每一处')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('type a word, every hit turns red', '打一个词，每一处都变红')}</text>

        <rect data-field x={phone ? 14 : 34} y={phone ? 62 : 72} width={phone ? 272 : 300} height={phone ? 32 : 34} rx="8" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 26 : 48} y={phone ? 84 : 94} class="mono" fill={phase >= 1 ? 'var(--fg)' : 'var(--muted)'}>{phase >= 1 ? query : t('Find', '查找')}</text>
        {#if phase >= 1}
          <text data-count x={phone ? 274 : 350} y={phone ? 84 : 94} text-anchor={phone ? 'end' : 'start'} class="count">{count1}</text>
        {/if}

        <text x={phone ? 14 : 34} y={phone ? 120 : 138} class="label">{t('TERMS · one dictionary entry a row', '词条 · 每行一个')}</text>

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

        {#if $lang === 'en' && cur1 > 0}<text x={W / 2} y={H - 46} text-anchor="middle" class="detail">{t(`= the ${ord(cur1)} of 2 matches`, '')}</text>{/if}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="detail">{t('red = a match · white on red = the one Return is on', '红字 = 匹配 · 红底白字 = 回车停的那一处')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: find_marks.go (markSpans, count).', '出处：find_marks.go（markSpans、count）。')}</text>
      {:else if step === 1}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHERE A MATCH IS FOUND', '在哪里算匹配')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('case-blind, and found anywhere', '不分大小写，哪里都算')}</text>

        <rect x={phone ? 14 : 34} y={phone ? 62 : 72} width={phone ? 272 : 320} height={phone ? 68 : 78} rx="9" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 26 : 48} y={phone ? 82 : 96} class="label">{t('CASE IS IGNORED', '不分大小写')}</text>
        <text x={phone ? 26 : 48} y={phone ? 106 : 122} class="mono">{t('query ', '查找 ')}<tspan fill="var(--muted)">march</tspan>{t(' → ', ' → ')}<tspan fill={phase >= 1 ? 'var(--eos)' : 'var(--fg)'} font-weight={phase >= 1 ? 700 : 400}>March</tspan></text>
        {#if phase >= 1}<text x={phone ? 26 : 48} y={phone ? 122 : 142} class="detail" fill="var(--accent)">{t('✓ matched', '✓ 匹配')}</text>{/if}

        <rect x={phone ? 14 : 366} y={phone ? 136 : 72} width={phone ? 272 : 320} height={phone ? 68 : 78} rx="9" fill="var(--bg)" stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 26 : 382} y={phone ? 156 : 96} class="label">{t('INSIDE A WORD', '词的中间')}</text>
        <text x={phone ? 26 : 382} y={phone ? 180 : 122} class="mono">{t('query ', '查找 ')}<tspan fill="var(--muted)">arch</tspan>{t(' → ', ' → ')}M<tspan fill={phase >= 2 ? 'var(--eos)' : 'var(--fg)'} font-weight={phase >= 2 ? 700 : 400}>arch</tspan></text>
        {#if phase >= 2}<text x={phone ? 26 : 382} y={phone ? 196 : 142} class="detail" fill="var(--accent)">{t('✓ the whole query, anywhere', '✓ 整个搜索词，哪里都算')}</text>{/if}

        <rect x={phone ? 14 : 34} y={phone ? 208 : 168} width={phone ? 272 : 320} height={phone ? 46 : 70} rx="9" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 26 : 48} y={phone ? 228 : 192} class="label">{t('NO MATCH', '没有匹配')}</text>
        <text x={phone ? 26 : 48} y={phone ? 248 : 218} class="mono">{t('query ', '查找 ')}<tspan fill="var(--muted)">zzz</tspan>{t(' → ', ' → ')}{phase >= 3 ? t('Not found', '没有找到') : ''}</text>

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

        <text x={W / 2} y={H - 26} text-anchor="middle" class="detail">{phone ? t('“会” = 3 bytes (3 storage cells), but 1 unit.', '「会」占 3 字节（3 个存储小格），但只算 1 格。') : t('“会” takes 3 bytes (3 storage cells), but it is 1 match unit.', '「会」占 3 个字节（3 个存储小格），但只算 1 格。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Source: find_marks.go (findFolded).', '出处：find_marks.go（findFolded）。') : t('Source: find_marks.go (findFolded: rune offsets).', '出处：find_marks.go（findFolded：按 rune 给偏移）。')}</text>
      {:else if step === 3}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('STEP AND WRAP', '一处一处跳')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('Return forward, Shift+Return back, around the ends', '回车往前、Shift+回车往后、到头绕回')}</text>

        <text x={phone ? 14 : 34} y={phone ? 72 : 82} class="detail" fill="var(--accent)">{t('visible part of the list', '列表露出来的部分')}</text>
        <rect data-window x={phone ? 14 : 34} y={phone ? 80 : 90} width={phone ? 220 : 420} height={phone ? 72 : 84} rx="8" fill="none" stroke="var(--accent)" stroke-dasharray="5 4" />
        <rect x={phone ? 224 : 446} y={phone ? 82 : 92} width="4" height={phone ? 68 : 80} rx="2" fill="var(--line)" />
        <rect data-thumb x={phone ? 224 : 446} y={scrolled ? (phone ? 116 : 134) : (phone ? 82 : 92)} width="4" height={phone ? 30 : 36} rx="2" fill="var(--accent)" />

        {@const gap = phone ? 34 : 40}
        {@const row0y = phone ? 86 : 98}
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
        {@const msgY0 = phone ? 168 : 100}
        <text data-count x={msgX} y={msgY0} class="count">{count3}</text>
        {#if $lang === 'en' && cur3 > 0}<text x={phone ? 62 : 520} y={msgY0} class="detail">{t(`= the ${ord(cur3)} of 3 matches`, '')}</text>{/if}
        <text data-key x={msgX} y={msgY0 + 24} class="detail" fill="var(--accent)">{t('key: ', '按键：')}{key3}</text>
        <text x={msgX} y={msgY0 + 48} class="detail">{msg3}</text>
        {#if phase === 6}
          <text x={msgX} y={msgY0 + 72} class="detail">{t('rows: 1 budget · 2 meeting · 3 review', '三处：1 预算 · 2 会议 · 3 复盘')}</text>
          <text x={msgX} y={msgY0 + 96} class="detail">{t('0 → 3 → 2 → 1 (Shift+Return)', '0 → 3 → 2 → 1（Shift+回车）')}</text>
        {/if}

        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: find_marks.go (advance, rowOf).', '出处：find_marks.go（advance、rowOf）。')}</text>
      {:else}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('ONE BOX, SEVERAL PAGES', '一个框，几页共用')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('the same query, each page’s own text', '同一个搜索词，各页自己的文字')}</text>

        <rect data-field x={phone ? 14 : 34} y={phone ? 62 : 70} width={phone ? 272 : 300} height={phone ? 32 : 34} rx="8" fill="var(--bg)" stroke="var(--accent)" />
        <text x={phone ? 26 : 48} y={phone ? 84 : 92} class="mono">meeting</text>
        <text x={phone ? 274 : 350} y={phone ? 84 : 92} text-anchor={phone ? 'end' : 'start'} class="detail">{t('this page’s field', '这一页的搜索框')}</text>

        {@const pageNames = [t('Dictionary', '词典'), t('History', '历史'), t('Meetings', '会议'), t('Settings', '设置'), t('Find in the prompt', '规则里的查找')]}
        {@const pageSegs = [
          ['', 'meeting', ' · weekly sync'],
          ['', 'meeting', ' transcript · 12:03'],
          phone ? ['T: ', 'meeting', ' weekly · S: ', 'meeting', ' time'] : ['title: ', 'meeting', ' weekly · snippet: ends at ', 'meeting', ' time'],
          ['Detect ', 'meeting', 's'],
          ['', 'meeting', ' one; ', 'meeting', ' two; ', 'meeting', ' three'],
        ]}
        {@const pageMarks = [
          phone ? t('Dictionary counts text · aliases · note', '词典：数正文 · 别名 · 备注') : t('Dictionary counts matches in term text · aliases · note', '词典：数词条正文 · 别名 · 备注里的匹配'),
          phone ? t('History counts the line it shows', '历史：数它显示的那一行') : t('History counts the matches in the one line it shows', '历史：数它显示的那一行里的匹配'),
          phone ? t('Meetings counts title · snippet', '会议：只数标题 · 摘要') : t('Meetings counts only the title · snippet', '会议：只数标题 · 摘要里的匹配'),
          phone ? t('admits: name · desc (row 2) · hidden English', '筛：名字 · 说明（第 2 行）· 隐藏英文') : t('Settings admits a row by name · description (row 2) · hidden English source', '设置按名字 · 说明（第 2 行）· 隐藏的英文原文决定显示'),
          phone ? t('Find in the prompt counts every match', '规则里的查找：数每一处匹配') : t('Find in the prompt counts every match in the whole rules text', '规则里的查找：数整段规则文字里的每一处'),
        ]}
        {@const pageShows = [
          t('shows terms whose text · aliases · note hold it', '正文/别名/备注含词才显示'),
          phone ? t('line: title, or first result line', '那一行：标题，或结果里第一处') : t('that line: the title, or the first of result / raw / source that holds it', '那一行：标题，或结果 / 原文 / 来源里含词的第一行'),
          phone ? t('transcript line: shown, not counted', '转写那行：只显示，不计数') : t('the transcript or translation line is shown, not counted', '含词的转写或翻译第一行：只显示，不计数'),
          phone ? t('only the shown name counts; row 2 has none', '只数显示的名字；第 2 行没词') : t('it marks and counts only the shown name; row 2 has no match there', '只标、只数显示出来的名字；第 2 行名字里没有词'),
          t('every match red; current heavier + selected', '每处都红；当前更粗并选中'),
        ]}
        {@const i = phase}
        {@const segs = pageSegs[i]}
        {@const xs = segX(segs)}
        {@const n = (segs.length - 1) / 2}
        {#if !phone}
          {#each pageNames as nm, j}
            <rect data-page={j} x={34 + j * 130} y="116" width="122" height="26" rx="6" fill="var(--bg)" stroke={j === i ? 'var(--accent)' : 'var(--line)'} />
            <text x={34 + j * 130 + 61} y="133" text-anchor="middle" class="detail" fill={j === i ? 'var(--accent)' : 'var(--fg)'}>{nm}</text>
          {/each}
        {/if}
        <rect data-panel x={phone ? 14 : 34} y={phone ? 104 : 154} width={phone ? 272 : 652} height={phone ? 140 : 170} rx="9" fill="var(--bg)" stroke="var(--line)" />
        {#if phone}
          <text x="26" y="124" class="detail">
            <tspan fill={i === 0 ? 'var(--accent)' : 'var(--fg)'} font-weight={i === 0 ? 700 : 400}>{pageNames[0]}</tspan>
            <tspan fill="var(--muted)"> · </tspan>
            <tspan fill={i === 1 ? 'var(--accent)' : 'var(--fg)'} font-weight={i === 1 ? 700 : 400}>{pageNames[1]}</tspan>
            <tspan fill="var(--muted)"> · </tspan>
            <tspan fill={i === 2 ? 'var(--accent)' : 'var(--fg)'} font-weight={i === 2 ? 700 : 400}>{pageNames[2]}</tspan>
          </text>
          <text x="26" y="140" class="detail">
            <tspan fill={i === 3 ? 'var(--accent)' : 'var(--fg)'} font-weight={i === 3 ? 700 : 400}>{pageNames[3]}</tspan>
            <tspan fill="var(--muted)"> · </tspan>
            <tspan fill={i === 4 ? 'var(--accent)' : 'var(--fg)'} font-weight={i === 4 ? 700 : 400}>{pageNames[4]}</tspan>
          </text>
        {:else}
          <text x="48" y="180" class="label">{pageNames[i]}</text>
        {/if}
        {@const lineX = phone ? 26 : 48}
        {@const lineY = phone ? 158 : 214}
        {@const extra = phone ? (i === 2 || i === 3 ? 14 : 0) : (i === 2 || i === 3 ? 22 : 0)}
        {@const rowBY = lineY + (phone ? 16 : 22)}
        {#each segs as seg, k}
          {#if k % 2 === 1}
            {#if i === 4 && k === 1}
              <rect data-sel x={lineX + xs[k] - 2} y={lineY - 15} width={seg.length * CHARW + 4} height="20" rx="3" fill="none" stroke="var(--accent)" stroke-width="1.5" />
            {:else if i < 4 && k === 1}
              <rect data-hit x={lineX + xs[k]} y={lineY - 14} width={seg.length * CHARW} height="18" rx="3" fill="var(--eos)" />
            {:else if i < 4}
              <rect x={lineX + xs[k]} y={lineY - 14} width={seg.length * CHARW} height="18" rx="3" fill="var(--eos)" opacity="0.16" />
            {/if}
          {/if}
        {/each}
        <text data-line x={lineX} y={lineY} class="mono">
          {#each segs as seg, k}
            <tspan fill={i < 4 && k === 1 ? '#ffffff' : (k % 2 === 1 ? 'var(--eos)' : 'var(--fg)')} font-weight={k % 2 === 1 ? (i === 4 && k === 1 ? 900 : 700) : 400}>{seg}</tspan>
          {/each}
        </text>
        {#if i === 2}
          <text x={lineX} y={rowBY} class="mono" fill="var(--muted)">{t('12:03 meeting starts', '12:03 会议开始')}</text>
          <text x={lineX + (phone ? 138 : 170)} y={rowBY} class="tag">{t('shown, not counted', '只显示，不计数')}</text>
        {:else if i === 3}
          <text x={lineX} y={rowBY} class="mono" fill="var(--muted)">Start recording automatically</text>
          <text x={lineX + (phone ? 200 : 212)} y={rowBY} class="tag">{phone ? t('desc: match', '说明有 meeting') : t('its description holds “meeting”', '说明里有 meeting')}</text>
        {/if}
        <text data-count x={phone ? 26 : 48} y={(phone ? 178 : 240) + extra} class="count">{t(`1 of ${n}`, `第 1 处，共 ${n} 处`)}</text>
        {#if $lang === 'en'}<text x={phone ? 76 : 120} y={(phone ? 178 : 240) + extra} class="detail">{t(`= the 1st of ${n} matches`, '')}</text>{/if}
        <text data-scope x={phone ? 26 : 48} y={(phone ? 198 : 262) + extra} class="detail">{pageMarks[i]}</text>
        <text data-shows x={phone ? 26 : 48} y={(phone ? 218 : 284) + extra} class="detail">{pageShows[i]}</text>

        <text x={W / 2} y={H - 26} text-anchor="middle" class="detail">{phone ? t('Logs share; snippets don’t; settings in English.', '日志共用；片段不算；设置按英文画。') : t('Meetings and logs share the box; snippets use a plain filter. Settings rows are drawn in English; Detect meetings is on.', '会议和日志共用这个框；片段用普通过滤；设置两行按英文画；检测会议开着。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Source: find_marks.go; CHANGELOG #3869.', '出处：find_marks.go；CHANGELOG #3869。') : t('Source: find_marks.go; feature_prompts.go:99-120; settings_filter.go; meetings_page.go:35-40; CHANGELOG #3869.', '出处：find_marks.go；feature_prompts.go:99-120；settings_filter.go；meetings_page.go:35-40；CHANGELOG #3869。')}</text>
      {/if}
      <LoopProgress ms={lapMs} {lap} x={phone ? 64 : 640} y={phone ? 6 : 20} />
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
