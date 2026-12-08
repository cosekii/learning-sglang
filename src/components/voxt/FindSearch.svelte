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
    caption: 'A match ignores case and can sit inside a word. The whole query is found anywhere; Chinese goes by character.',
    captionZh: '匹配不分大小写，也能在一个词的中间。整个搜索词哪里出现都算；中文按字算。',
  }, {
    caption: 'Return steps forward, Shift+Return back, wrapping around at the ends. The row with the current match scrolls into view.',
    captionZh: '回车往前、Shift+回车往后，到头就绕回来。当前匹配所在的那一行会滚进视野。',
  }, {
    caption: 'The same box sits on every page; each searches its own text. Settings marks only names; the prompt uses the accent colour.',
    captionZh: '同一个搜索框出现在每一页；各自搜自己的文字。设置只标名字；规则里的查找用强调色。',
  }];

  const ariaLabels = [{
    en: 'A dictionary search box with the word march. Two terms hold march. Both turn red; the one you are on is white on a red block, and the count beside the box reads 2 matches, then 1 of 2, then 2 of 2 as Return is pressed.',
    zh: '词典页的搜索框里打着 march。有两条词条带 march。两处都变红；当前一处在红块上是白字，旁边的计数先是「2 处」，按回车后变「第 1 处，共 2 处」，再按变「第 2 处，共 2 处」。',
  }, {
    en: 'The query march matches March with a capital M: case is ignored. The query arch matches inside the word March. The query zzz matches nothing, so the box says Not found. Chinese is matched character by character.',
    zh: '搜索词 march 能匹配大写的 March：不分大小写。搜索词 arch 能在 March 这个词中间匹配。搜索词 zzz 什么也匹配不到，框里说「没有找到」。中文按一个一个字匹配。',
  }, {
    en: 'A list with three matches holds 1 of 3, 2 of 3, 3 of 3 as Return is pressed; the third match sits below the fold, so the list scrolls up to show it. One more Return wraps to 1 of 3. Shift+Return goes back, and the first Shift+Return jumps to the last match.',
    zh: '一个有三处匹配的列表，按回车依次是「第 1 处，共 3 处」「第 2 处，共 3 处」「第 3 处，共 3 处」；第三处在屏幕下方，列表滚上去把它露出来。再按一次回车绕回「第 1 处，共 3 处」。Shift+回车往回走，第一次 Shift+回车直接跳到最后一处。',
  }, {
    en: 'One search box is shared by several pages. The Dictionary searches terms, aliases and notes; History searches each record; Settings marks only the setting names; Find in the prompt shows matches in the accent colour. Meetings, logs and snippets use the same box.',
    zh: '同一个搜索框被几页共用。词典搜词条、别名和备注；历史搜每条记录；设置页只标设置名；规则里的查找用强调色。会议、日志和片段用的也是同一个框。',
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
  const H = $derived((phone ? [560, 540, 560, 560] : [360, 340, 360, 360])[step]);

  const PHASE_COUNTS = [4, 4, 4, 4];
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

  // Step 3: current match index (1..3), and wrap.
  const cur3 = $derived(step === 2 ? (phase >= 3 ? 1 : phase >= 2 ? 3 : phase >= 1 ? 2 : 1) : 0);
  const scrolled = $derived(step === 2 && phase >= 2 && phase < 3);

  const CHARW = 6.6;
  const query = 'march';
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)} data-cur={step === 0 ? cur1 : step === 2 ? cur3 : 0} data-count={step === 0 ? count1 : ''} data-scrolled={scrolled ? 'yes' : 'no'}>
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
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('WHAT COUNTS AS A MATCH', '怎样才算匹配')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('case-blind, anywhere, by character', '不分大小写、哪里都算、按字算')}</text>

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

        {#if phase >= 3}
          <rect x={phone ? 14 : 366} y={phone ? 336 : 168} width={phone ? 272 : 320} height="70" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 26 : 382} y={phone ? 360 : 192} class="label">{t('CHINESE BY CHARACTER', '中文按字算')}</text>
          <text x={phone ? 26 : 382} y={phone ? 386 : 218} class="mono">{t('query ', '查找 ')}会 → <tspan fill="var(--eos)" font-weight={700}>会</tspan>议记录 {t('(1 of 1)', '（1 处）')}</text>
        {/if}

        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Source: find_marks.go (findFolded).', '出处：find_marks.go（findFolded）。') : t('Source: find_marks.go (findFolded: rune offsets, case folded).', '出处：find_marks.go（findFolded：按字切、忽略大小写）。')}</text>
      {:else if step === 2}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('STEP AND WRAP', '一处一处跳')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('Return forward, Shift+Return back, around the ends', '回车往前、Shift+回车往后、到头绕回')}</text>

        <text x={phone ? 14 : 34} y={phone ? 78 : 82} class="detail" fill="var(--accent)">{t('visible part of the list', '列表露出来的部分')}</text>
        <rect data-window x={phone ? 14 : 34} y={phone ? 86 : 90} width={phone ? 220 : 420} height={phone ? 80 : 84} rx="8" fill="none" stroke="var(--accent)" stroke-dasharray="5 4" />
        <!-- a thin scrollbar shows the list sliding as the match leaves the top -->
        <rect x={phone ? 224 : 446} y={phone ? 88 : 92} width="4" height={phone ? 76 : 80} rx="2" fill="var(--line)" />
        <rect data-thumb x={phone ? 224 : 446} y={scrolled ? (phone ? 128 : 134) : (phone ? 88 : 92)} width="4" height={phone ? 34 : 36} rx="2" fill="var(--accent)" />

        {@const gap = phone ? 38 : 40}
        {@const row0y = phone ? 92 : 98}
        {@const scrollOff = (phase >= 2 && phase < 3) ? 1 : 0}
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
        <text data-count x={msgX} y={msgY0} class="count">{cur3 === 3 ? t('3 of 3', '第 3 处，共 3 处') : cur3 === 2 ? t('2 of 3', '第 2 处，共 3 处') : t('1 of 3', '第 1 处，共 3 处')}</text>
        <text x={msgX} y={msgY0 + 24} class="detail">{cur3 === 1 && phase >= 3 ? t('wrapped to the top', '绕回最上面') : t('Return → next', '回车 → 下一处')}</text>
        {#if phase >= 3}<text x={msgX} y={msgY0 + 48} class="detail" fill="var(--accent)">{t('first Shift+Return → last', '第一次 Shift+回车 → 最后')}</text>{/if}

        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: find_marks.go (advance, rowOf).', '出处：find_marks.go（advance、rowOf）。')}</text>
      {:else}
        <text x={W / 2} y={phone ? 24 : 30} text-anchor="middle" class="title">{t('ONE BOX, EVERY PAGE', '一个框，每一页')}</text>
        <text x={W / 2} y={phone ? 45 : 52} text-anchor="middle" class="subtitle">{t('each searches its own text', '各自搜自己的文字')}</text>

        {@const cards = [t('Dictionary', '词典'), t('History', '历史'), t('Settings', '设置'), t('Prompt', '规则')]}
        {@const bodies = [t('terms · aliases · notes', '词条 · 别名 · 备注'), t('each record', '每条记录'), t('names only', '只标名字'), t('accent colour', '强调色')]}
        {#each cards as card, i}
          {@const active = phase === i}
          {@const col = phone ? 0 : i % 2}
          {@const row = phone ? i : Math.floor(i / 2)}
          {@const x0 = (phone ? 14 : 34) + col * (phone ? 0 : 340)}
          {@const y0 = (phone ? 72 : 74) + row * (phone ? 92 : 100)}
          <rect data-page={i} x={x0} y={y0} width={phone ? 272 : 316} height={phone ? 80 : 86} rx="9" fill="var(--bg)" stroke={active ? 'var(--accent)' : 'var(--line)'} />
          <text x={x0 + 14} y={y0 + 26} class="label">{card}</text>
          <text x={x0 + 14} y={y0 + 52} class="detail">{t('searches: ', '搜：')}{bodies[i]}</text>
          {#if active}
            <text data-page-hi={i} x={x0 + 14} y={y0 + 74} class="detail" fill="var(--accent)">{i === 3 ? t('shown in the accent colour', '用强调色标出') : t('N of M beside the box', '框旁边写第几处，共几处')}</text>
          {/if}
        {/each}
        <text x={W / 2} y={H - 26} text-anchor="middle" class="detail">{t('Meetings, logs and snippets share the same box.', '会议、日志和片段用的也是同一个框。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Source: find_marks.go; CHANGELOG #3869.', '出处：find_marks.go；CHANGELOG #3869。') : t('Source: find_marks.go; behavior.md 7.10, 8.12, 6.15; CHANGELOG #3869.', '出处：find_marks.go；behavior.md 7.10、8.12、6.15；CHANGELOG #3869。')}</text>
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
