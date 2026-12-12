<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_ACTIVITY_WEEKS,
    VOXT_ACTIVITY_DAYS,
    VOXT_ACTIVITY_ONE_RESULT_CHARS,
    VOXT_ACTIVITY_ONE_RESULT_AUDIO_MS,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const nf = (n: number) => n.toLocaleString('en-US');

  const steps = [{
    caption: 'After all those sentences, Home’s Looking back draws one square a day. Its shade counts that day’s finished results.',
    captionZh: '说完这么多话，首页的「回顾」一天画一个方格。方格深浅数的是那天完成的结果。',
  }, {
    caption: 'A finished result adds four counts to its start day. The counts are results, characters, spoken characters and speech time.',
    captionZh: '一个完成的结果往开始那天加四个数。四个数是结果条数、字数、说出的字数和说话时长。',
  }, {
    caption: 'The counts live in activity:days, one entry per day with results on your Mac. An entry holds a count, characters, spoken characters and milliseconds, no words.',
    captionZh: '计数放在 activity:days 里，你 Mac 上有结果的日子才各有一条。每条只有次数、字数、说出的字数和毫秒数，没有文字。',
  }, {
    caption: 'With no document yet, Voxt counts the finished history it has. A result that lands during that read waits, so it is counted once.',
    captionZh: '还没有这个文档时，Voxt 先把已有的完成历史数一遍。读数时新来的结果先等着，不会数两遍。',
  }, {
    caption: 'Today is today’s characters; 30 days is the 30 days ending today. Speed is spoken characters a minute, over the whole log.',
    captionZh: '「今天」就是今天写的字数；「30 天」是到今天就结束的 30 天。速度是每分钟说出的字数，用整份日志来算。',
  }, {
    caption: 'Clear history removes the words and keeps the counts. Erase works and both go; a file that will not delete stays.',
    captionZh: '清空历史删掉文字、留下计数。顺利时两样都删；删不掉的文件会留下。',
  }];

  // The constructed log: one entry per active day (src/voxt/numbers.ts).
  const active = new Map(VOXT_ACTIVITY_DAYS.map((d) => [d.i, d]));
  const totalSpoken = VOXT_ACTIVITY_DAYS.reduce((n, d) => n + d.spoken, 0);
  const totalAudioMs = VOXT_ACTIVITY_DAYS.reduce((n, d) => n + d.audioMs, 0);
  const perMinute = totalAudioMs > 0 ? Math.trunc((totalSpoken * 60000) / totalAudioMs) : 0;
  // 2026-12-01 is a Tuesday: today sits on row 2 of the last Sunday-based week.
  const today = (VOXT_ACTIVITY_WEEKS - 1) * 7 + 2;
  const todayChars = active.get(today)?.chars ?? 0;
  const todayCount = active.get(today)?.count ?? 0;
  const todaySpoken = active.get(today)?.spoken ?? 0;
  const todayAudioMs = active.get(today)?.audioMs ?? 0;
  const todayAudioMin = Math.round(todayAudioMs / 60000);
  // Stats sums the 30 natural days ending today, today included.
  const monthChars = Array.from({ length: 30 }, (_, ago) => active.get(today - ago)?.chars ?? 0)
    .reduce((n, c) => n + c, 0);
  const level = (count: number) => (count <= 0 ? 0 : count <= 2 ? 1 : count <= 5 ? 2 : count <= 10 ? 3 : 4);
  const shade = (count: number) => [0, 0.18, 0.35, 0.6, 1][level(count)];
  const dayAt = (i: number) => active.get(i)?.count ?? 0;
  const grid = Array.from({ length: VOXT_ACTIVITY_WEEKS }, (_, col) => Array.from({ length: 7 }, (_, row) => col * 7 + row));
  const todaySquare = { col: Math.floor(today / 7), row: today % 7 };

  const ariaLabels = [{
    en: `The picture builds in order: a calendar of 22 weeks, one square a day, shaded in four steps by how many finished results that day had, with today marked by a darker edge in the last week's Tuesday row and the days after it dotted as not here yet. Beside it three numbers appear: ${nf(todayChars)} characters today, ${nf(monthChars)} in 30 days and ${nf(perMinute)} characters a minute.`,
    zh: `画面按顺序形成：一张 22 周的日历，一天一个方格，按那天完成的结果数分成四档深浅；今天在最后一列的周二那一行，边描得更深，之后还没到的日子画成虚线。旁边依次出现三个数：今天 ${nf(todayChars)} 字、30 天 ${nf(monthChars)} 字、每分钟 ${nf(perMinute)} 字。`,
  }, {
    en: 'The picture builds in order: a finished result card, then four counts added to today’s square one at a time — one result, 14 characters, 14 spoken characters, 5,000 ms of speech. A last line lists what adds nothing: a Try, an empty result, or history off.',
    zh: '画面按顺序形成：一张完成的结卡片，然后四个数逐个加到今天的方格上——多一条结果、14 字、说出 14 字、5,000 毫秒。最后一行列出什么都不加的：试一下、空结果、或关闭历史。',
  }, {
    en: 'The picture builds in order: a finished result writes its words into the history and, as a second write, four counts into a document of its own, activity:days, wrapped under a days key. The document shows one JSON entry for a day, a note that it holds no words, and that the audio is kept only when KeepAudio is on, or as a 7-day retry copy.',
    zh: '画面按顺序形成：一个完成的结果把文字写进历史，另外再写一次，把四个计数写进它自己的文档 activity:days，外面包一层 days。文档显出某一天的一条 JSON，注明里面没有文字，并说明录音只在开着 KeepAudio 时保留，或者留作 7 天的重试副本。',
  }, {
    en: 'The picture builds in order: a history of four entries is read, the failed and the empty ones are skipped, the two finished entries with text are counted into a new document (26 characters), and a result that lands during the read waits in pending under an id that is already in seen, so it is skipped and not counted twice.',
    zh: '画面按顺序形成：读四条历史，失败的和空的跳过，两条有文字的完成结果数进新文档（26 字）；读数时新来的结果带着一个 ID 进 pending 等，这个 ID 已经在 seen 里，于是跳过，不会数两遍。',
  }, {
    en: `The picture builds in order: today’s day entry shows its characters (${nf(todayChars)}). A bar of the window’s days with results then fills in groups, its running total climbing from the first days to the whole 30 natural days ending today, today included (${nf(monthChars)}). Last, the speed formula appears: spoken characters a minute over every day in the log (${nf(totalSpoken)} × 60,000 ÷ ${nf(totalAudioMs)} ms ≈ ${nf(perMinute)}), not just these 30.`,
    zh: `画面按顺序形成：今天那一条先给出字数（${nf(todayChars)}）。接着一根条按组填出窗口里有结果的日子，运行中的总数从最初几天一路涨到整个到今天就结束的 30 个自然日，含今天（${nf(monthChars)}）。最后出现速度算式：每分钟说出的字数，用日志里每一天来算（${nf(totalSpoken)} × 60,000 ÷ ${nf(totalAudioMs)} 毫秒 ≈ ${nf(perMinute)}），不只用这 30 天。`,
  }, {
    en: 'The picture builds in order: the same starting pair of boxes, history with the words and activity:days with the counts. Then two results of that same start: Clear history strikes the words and marks them removed while the counts stay kept; Erase everything, on its success path, strikes both and marks both gone, because the data folder goes. A file that will not delete stays; if that file is the database voxtnew.db, the counts stay with it. Then history off marks a new result as not counted. A closing band replays Ch.1’s route — you press, helper, sound to words, tidy words, you see text, save text — and shows what each finished result feeds: the result, character, spoken and time counts. It recaps the whole book and does not depend on whether the erase above removed the counts.',
    zh: '画面按顺序形成：同一个起点的两个框，历史装文字、activity:days 装计数。接着是这个起点下的两个结果：清空历史给文字划掉、标成删掉，计数留着；清除全部内容在成功路径下把两样都划掉、标成没了，因为数据文件夹整个删掉。删不掉的文件会留下；如果留下的是数据库 voxtnew.db，计数也跟着留。接着关闭历史，新结果标成不计数。最后一条带子重放第 1 章的路线——你按一下、helper、声音→文字、整理文字、看到文字、保存文字——说明每条完成结果喂给什么：条数、字数、说出字数和时长四个计数。这是全书的回顾，和上面的清除有没有删掉计数无关。',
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
  const H = $derived((phone ? [760, 780, 780, 780, 760, 760] : [560, 560, 560, 560, 560, 560])[step]);
  const LP_PHONE = [716, 736, 704, 736, 716, 720];

  const PHASE_COUNTS = [4, 6, 4, 5, 5, 5];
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
  const frames = $derived((phone ? [
    [{ x: 12, y: 62, w: 276, h: 300 }, { x: 12, y: 62, w: 276, h: 300 }, { x: 12, y: 62, w: 276, h: 300 }, { x: 12, y: 372, w: 276, h: 300 }],
    [{ x: 12, y: 62, w: 276, h: 190 }, { x: 12, y: 262, w: 276, h: 210 }, { x: 12, y: 262, w: 276, h: 210 }, { x: 12, y: 262, w: 276, h: 210 }, { x: 12, y: 262, w: 276, h: 210 }, { x: 12, y: 482, w: 276, h: 150 }],
    [{ x: 12, y: 62, w: 276, h: 190 }, { x: 12, y: 62, w: 276, h: 190 }, { x: 12, y: 262, w: 276, h: 190 }, { x: 12, y: 460, w: 276, h: 140 }],
    [{ x: 12, y: 62, w: 276, h: 250 }, { x: 12, y: 62, w: 276, h: 250 }, { x: 12, y: 322, w: 276, h: 210 }, { x: 12, y: 542, w: 276, h: 120 }, { x: 12, y: 542, w: 276, h: 120 }],
    [{ x: 12, y: 62, w: 276, h: 110 }, { x: 12, y: 186, w: 276, h: 150 }, { x: 12, y: 186, w: 276, h: 150 }, { x: 12, y: 186, w: 276, h: 150 }, { x: 12, y: 350, w: 276, h: 190 }],
    [{ x: 12, y: 82, w: 276, h: 104 }, { x: 12, y: 214, w: 276, h: 98 }, { x: 12, y: 342, w: 276, h: 170 }, { x: 12, y: 528, w: 276, h: 20 }, { x: 12, y: 556, w: 276, h: 144 }],
  ] : [
    [{ x: 16, y: 66, w: 320, h: 320 }, { x: 16, y: 66, w: 320, h: 320 }, { x: 16, y: 66, w: 320, h: 320 }, { x: 360, y: 66, w: 344, h: 320 }],
    [{ x: 16, y: 66, w: 360, h: 300 }, { x: 250, y: 170, w: 130, h: 140 }, { x: 250, y: 170, w: 130, h: 140 }, { x: 250, y: 170, w: 130, h: 140 }, { x: 250, y: 170, w: 130, h: 140 }, { x: 396, y: 300, w: 308, h: 140 }],
    [{ x: 16, y: 66, w: 300, h: 260 }, { x: 16, y: 66, w: 300, h: 260 }, { x: 340, y: 66, w: 364, h: 260 }, { x: 340, y: 66, w: 364, h: 260 }],
    [{ x: 16, y: 66, w: 360, h: 300 }, { x: 16, y: 66, w: 360, h: 300 }, { x: 396, y: 66, w: 308, h: 220 }, { x: 396, y: 300, w: 308, h: 140 }, { x: 396, y: 300, w: 308, h: 140 }],
    [{ x: 16, y: 66, w: 688, h: 90 }, { x: 16, y: 166, w: 688, h: 150 }, { x: 16, y: 166, w: 688, h: 150 }, { x: 16, y: 166, w: 688, h: 150 }, { x: 16, y: 326, w: 688, h: 150 }],
    [{ x: 16, y: 94, w: 688, h: 52 }, { x: 16, y: 184, w: 688, h: 54 }, { x: 16, y: 266, w: 688, h: 110 }, { x: 16, y: 384, w: 688, h: 20 }, { x: 16, y: 424, w: 688, h: 92 }],
  ])[step]);
  const focus = $derived(frames[Math.min(phase, frames.length - 1)]);

  // Step 5's aggregation: the window's days with results, newest first, added in
  // three groups so the running total climbs to the same 13,100 the formula gives.
  const monthActiveNewest = VOXT_ACTIVITY_DAYS.filter((d) => d.i > today - 30).sort((a, b) => b.i - a.i);
  const monthShownCount = (p: number) => (p <= 0 ? 0 : p === 1 ? 2 : p === 2 ? 4 : monthActiveNewest.length);
  const monthBar = (maxW: number) => {
    let x = 0;
    return monthActiveNewest.map((d) => { const w = (d.chars / monthChars) * maxW; const seg = { x, w, chars: d.chars }; x += w; return seg; });
  };
  // The arithmetic behind each running total, from the same five day values.
  const addLine = $derived.by(() => {
    const c = monthActiveNewest.map((d) => d.chars);
    if (phase <= 0) return '';
    if (phase === 1) return `${f(c[0])} + ${f(c[1])} = ${f(c[0] + c[1])}`;
    if (phase === 2) return `${f(c[0] + c[1])} + ${f(c[2])} + ${f(c[3])} = ${f(c[0] + c[1] + c[2] + c[3])}`;
    return `${f(c[0] + c[1] + c[2] + c[3])} + ${f(c[4])} = ${f(monthChars)}`;
  });

  function gridX(col: number) { return 42 + col * (phone ? 10 : 12); }
  function gridY(row: number) { return 118 + row * (phone ? 10 : 12); }
  const cell = phone ? 7 : 9;
  function f(n: number) { return nf(n); }
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="whc-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('LOOKING BACK · ONE SQUARE A DAY', '首页回看 · 一天一个方格')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t('square = one day · shade = finished results', '方格 = 一天 · 深浅 = 完成的结果数')}</text>
        {#if !phone}
          <rect x="16" y="66" width="320" height="320" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="34" y="90" class="label">{t('22 WEEKS (CONSTRUCTED)', '22 周（构造例）')}</text>
          {#each grid as week, col}
            {#each week as day, row}
              <rect x={gridX(col)} y={gridY(row)} width={cell} height={cell} rx="1.5"
                fill={dayAt(day) > 0 && phase >= 1 ? 'var(--accent)' : 'var(--bg)'} fill-opacity={dayAt(day) > 0 ? shade(dayAt(day)) : 1}
                stroke={day > today ? 'var(--line)' : day === today && phase >= 2 ? 'var(--fg)' : 'var(--line)'} stroke-width={day === today && phase >= 2 ? 2 : 0.6}
                stroke-dasharray={day > today ? '1.5 2' : undefined} />
            {/each}
          {/each}
          {#if phase >= 2}
            <text x="34" y="216" class="detail">{t('darker edge = today · dotted = not here yet', '边更深 = 今天 · 虚线 = 还没到')}</text>
          {/if}
          {#if phase >= 2}
            <text x="34" y="250" class="label">{t('SHADE · FINISHED RESULTS', '深浅 · 完成结果数')}</text>
            {#each [1, 3, 6, 12] as c, i}
              <rect x={34 + i * 62} y="262" width="16" height="16" rx="2" fill="var(--accent)" fill-opacity={shade(c)} stroke="var(--line)" stroke-width="0.6" />
              <text x={34 + i * 62 + 8} y="296" text-anchor="middle" class="tag">{t(['1–2', '3–5', '6–10', 'more'][i], ['1–2', '3–5', '6–10', '更多'][i])}</text>
            {/each}
          {/if}
          {#if phase >= 3}
            <rect x="360" y="66" width="344" height="320" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="380" y="90" class="label">{t('BESIDE THE CALENDAR', '日历旁边')}</text>
            <text x="380" y="136" class="stat">{f(todayChars)}</text>
            <text x="380" y="160" class="detail">{t('characters today · about one page', '今天写的字 · 约一页')}</text>
            <text x="380" y="212" class="stat">{f(monthChars)}</text>
            <text x="380" y="236" class="detail">{t('characters in 30 days · about four pages', '30 天写的字 · 约四页')}</text>
            <text x="380" y="288" class="stat">{f(perMinute)}</text>
            <text x="380" y="312" class="detail">{t('characters a minute · about 24 words', '每分钟字数 · 约 24 个词')}</text>
            <text x="380" y="350" class="detail">{t('the fourth number, latency, comes from the usage log', '第四个数字「延迟」来自用量日志')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: home_activity_view_state.go; internal/activity/activity.go.', '出处：home_activity_view_state.go；internal/activity/activity.go。')}</text>
        {:else}
          <rect x="12" y="62" width="276" height="300" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="28" y="86" class="label">{t('22 WEEKS (CONSTRUCTED)', '22 周（构造例）')}</text>
          {#each grid as week, col}
            {#each week as day, row}
              <rect x={gridX(col)} y={gridY(row)} width={cell} height={cell} rx="1.5"
                fill={dayAt(day) > 0 && phase >= 1 ? 'var(--accent)' : 'var(--bg)'} fill-opacity={dayAt(day) > 0 ? shade(dayAt(day)) : 1}
                stroke={day > today ? 'var(--line)' : day === today && phase >= 2 ? 'var(--fg)' : 'var(--line)'} stroke-width={day === today && phase >= 2 ? 1.5 : 0.5}
                stroke-dasharray={day > today ? '1.5 2' : undefined} />
            {/each}
          {/each}
          {#if phase >= 2}
            <text x="28" y="320" class="detail">{t('darker edge = today · dotted = not yet', '深边 = 今天 · 虚线 = 还没到')}</text>
            <text x="28" y="342" class="detail">{t('4 shades: 1–2 · 3–5 · 6–10 · more', '4 档：1–2 · 3–5 · 6–10 · 更多')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="12" y="372" width="276" height="300" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="28" y="404" class="stat">{f(todayChars)}</text>
            <text x="28" y="426" class="detail">{t('today · about one page', '今天 · 约一页')}</text>
            <text x="28" y="466" class="stat">{f(monthChars)}</text>
            <text x="28" y="488" class="detail">{t('30-day total · about four pages', '30 天 · 约四页')}</text>
            <text x="28" y="528" class="stat">{f(perMinute)}</text>
            <text x="28" y="550" class="detail">{t('a minute · about 24 words', '每分钟 · 约 24 个词')}</text>
            <text x="28" y="580" class="detail">{t('latency comes from the usage log', '延迟来自用量日志')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: home_activity_view_state.go.', '出处：home_activity_view_state.go。')}</text>
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('ONE FINISHED RESULT ADDS FOUR COUNTS', '一个完成结果加四个数')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t('on the day it started, not the day it ended', '加在它开始的那天，不是结束那天')}</text>
        {#if !phone}
          <rect x="16" y="66" width="360" height="300" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="34" y="90" class="label blue">{t('FINISHED · “Send it to Priya.”', '完成 ·「Send it to Priya.」')}</text>
          <text x="34" y="128" class="detail">{t(`${VOXT_ACTIVITY_ONE_RESULT_CHARS} characters · ${VOXT_ACTIVITY_ONE_RESULT_CHARS} spoken · ${(VOXT_ACTIVITY_ONE_RESULT_AUDIO_MS / 1000).toFixed(1)} s`, `${VOXT_ACTIVITY_ONE_RESULT_CHARS} 字 · 说出 ${VOXT_ACTIVITY_ONE_RESULT_CHARS} 字 · ${(VOXT_ACTIVITY_ONE_RESULT_AUDIO_MS / 1000).toFixed(1)} 秒`)}</text>
          <text x="34" y="160" class="detail">{t('started 09:12, finished 09:12:05', '09:12 开始，09:12:05 结束')}</text>
          <rect x="34" y="190" width="120" height="120" rx="8" fill="var(--bg)" stroke="var(--fg)" stroke-width="2" />
          <text x="94" y="240" text-anchor="middle" class="label">{t('TODAY', '今天')}</text>
          <text x="94" y="264" text-anchor="middle" class="detail">{t('one square', '一个方格')}</text>
          <line x1="180" y1="250" x2="250" y2="250" stroke="var(--muted)" stroke-width="2" marker-end="url(#whc-arrow)" />
          {#if phase >= 1}
            <text x="270" y="196" class="label">{t('THE DAY’S COUNTS', '这天的计数')}</text>
            <text x="270" y="222" class="detail">count + 1</text>
          {/if}
          {#if phase >= 2}
            <text x="270" y="246" class="detail">{t('chars', '字数')} + {VOXT_ACTIVITY_ONE_RESULT_CHARS}</text>
          {/if}
          {#if phase >= 3}
            <text x="270" y="270" class="detail">{t('spoken', '说出')} + {VOXT_ACTIVITY_ONE_RESULT_CHARS}</text>
          {/if}
          {#if phase >= 4}
            <text x="270" y="294" class="detail">{t('audio', '时长')} + {VOXT_ACTIVITY_ONE_RESULT_AUDIO_MS} ms</text>
          {/if}
          {#if phase >= 5}
            <rect x="396" y="300" width="308" height="140" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 4" />
            <text x="414" y="326" class="label">{t('ADDS NOTHING', '什么都不加')}</text>
            <text x="414" y="352" class="detail">· {t('a Try', '试一下')}</text>
            <text x="414" y="376" class="detail">· {t('an empty result', '空结果')}</text>
            <text x="414" y="400" class="detail">· {t('history off', '关闭历史')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: home_activity_controller.go (recordActivity).', '出处：home_activity_controller.go（recordActivity）。')}</text>
        {:else}
          <rect x="12" y="62" width="276" height="190" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="28" y="86" class="label blue">{t('FINISHED · “Send it to Priya.”', '完成 ·「Send it to Priya.」')}</text>
          <text x="28" y="116" class="detail">{VOXT_ACTIVITY_ONE_RESULT_CHARS} {t('characters · said', '字 · 说出')} {VOXT_ACTIVITY_ONE_RESULT_CHARS}</text>
          <text x="28" y="142" class="detail">{(VOXT_ACTIVITY_ONE_RESULT_AUDIO_MS / 1000).toFixed(1)} {t('seconds of speech', '秒说话')}</text>
          <text x="28" y="176" class="detail">{t('started 09:12', '09:12 开始')}</text>
          <text x="28" y="204" class="detail">{t('adds to today’s square', '加到今天的方格')}</text>
          {#if phase >= 1}
            <rect x="12" y="262" width="276" height="210" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="28" y="288" class="label">{t('THE DAY’S COUNTS', '这天的计数')}</text>
            <text x="28" y="316" class="detail">count + 1</text>
            {#if phase >= 2}<text x="28" y="342" class="detail">{t('chars', '字数')} + {VOXT_ACTIVITY_ONE_RESULT_CHARS}</text>{/if}
            {#if phase >= 3}<text x="28" y="368" class="detail">{t('spoken', '说出')} + {VOXT_ACTIVITY_ONE_RESULT_CHARS}</text>{/if}
            {#if phase >= 4}<text x="28" y="394" class="detail">{t('audio', '时长')} + {VOXT_ACTIVITY_ONE_RESULT_AUDIO_MS} ms</text>{/if}
          {/if}
          {#if phase >= 5}
            <rect x="12" y="482" width="276" height="150" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 4" />
            <text x="28" y="508" class="label">{t('ADDS NOTHING', '什么都不加')}</text>
            <text x="28" y="534" class="detail">· {t('a Try', '试一下')}</text>
            <text x="28" y="558" class="detail">· {t('an empty result', '空结果')}</text>
            <text x="28" y="582" class="detail">· {t('history off', '关闭历史')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: recordActivity.', '出处：recordActivity。')}</text>
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('ITS OWN DOCUMENT · activity:days', '自己的文档 · activity:days')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t('counts go here, words go to the history', '计数进这里，文字进历史')}</text>
        {#if !phone}
          <rect x="16" y="66" width="300" height="260" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="34" y="90" class="label">{t('HISTORY · PAST DICTATIONS', '历史 · 过去的听写')}</text>
          {#each ['09:12 · Send it to Priya.', '09:40 · call Priya', '10:05 · Thursday plan'] as line, i}
            <text x="34" y={122 + i * 26} class="mono">{line}</text>
          {/each}
          {#if phase >= 1}
            <text x="34" y="220" class="detail">{t('text always stored', '文字一定存')}</text>
            <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('recording kept only if KeepAudio, or a 7-day retry copy (Ch. 9 Step 5)', '录音只在开着 KeepAudio 或留作 7 天重试副本时保留（第 9 章第 5 步）')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="340" y="66" width="364" height="260" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="358" y="90" class="label blue">{t('ACTIVITY:DAYS (NO WORDS)', 'ACTIVITY:DAYS（没有文字）')}</text>
            <text x="358" y="122" class="mono">{'{"days": {'}</text>
            <text x="358" y="146" class="mono">{'  "2026-12-01": {'}</text>
            <text x="358" y="170" class="mono">{'    "count": ' + todayCount + ', "chars": ' + todayChars + ','}</text>
            <text x="358" y="194" class="mono">{'    "spoken": ' + todaySpoken + ','}</text>
            <text x="358" y="218" class="mono">{'    "audio_ms": ' + todayAudioMs}</text>
            <text x="560" y="218" class="detail">{t('= ' + todayAudioMin + ' min', '= ' + todayAudioMin + ' 分钟')}</text>
            <text x="358" y="242" class="mono">{'  }}}'}</text>
            <text x="358" y="280" class="detail">{t('one entry per day on your Mac that has results; no text is stored', '按你 Mac 上的日期，有结果的日子一天一条；不存文字')}</text>
          {/if}
          {#if phase >= 3}
            <text x="358" y="300" class="detail">{t('activity:days is a slot in the database file voxtnew.db, not a file', 'activity:days 是数据库文件 voxtnew.db 里的一个格子，不是文件')}</text>
            <text x="358" y="320" class="detail">{t('Clear history leaves it; Erase removes it on success', '清空历史留着它；清除全部内容成功才删')}</text>
          {/if}
          <rect x="40" y="452" width="12" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="58" y="463" class="detail">{t('blue: the counts document', '蓝色：计数文档')}</text>
          <rect x="300" y="452" width="12" height="12" rx="2" fill="none" stroke="var(--eos)" stroke-width="2" />
          <text x="318" y="463" class="detail">{t('red outline: current focus', '红框：当前焦点')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: internal/activity/activity.go (Key, Day); home_activity_controller.go.', '出处：internal/activity/activity.go（Key、Day）；home_activity_controller.go。')}</text>
        {:else}
          <rect x="12" y="62" width="276" height="190" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="28" y="86" class="label">{t('HISTORY · PAST DICTATIONS', '历史 · 过去的听写')}</text>
          <text x="28" y="116" class="mono">09:12 · Send it to Priya.</text>
          <text x="28" y="140" class="mono">09:40 · call Priya</text>
          {#if phase >= 1}
            <text x="28" y="184" class="detail">{t('text always stored', '文字一定存')}</text>
            <text x={W / 2} y={H - 44} text-anchor="middle" class="footnote">{t('recording kept only if KeepAudio,', '录音只在开着 KeepAudio 时保留，')}</text>
            <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('or a 7-day retry copy (Ch. 9 Step 5)', '或留作 7 天重试副本（第 9 章第 5 步）')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="12" y="262" width="276" height="190" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="28" y="286" class="label blue">{t('ACTIVITY:DAYS (NO WORDS)', 'ACTIVITY:DAYS（没有文字）')}</text>
            <text x="28" y="312" class="mono">{'{"days": {'}</text>
            <text x="28" y="334" class="mono">{'  "2026-12-01": {'}</text>
            <text x="28" y="356" class="mono">{'    count: ' + todayCount + ', chars: ' + todayChars + ','}</text>
            <text x="28" y="378" class="mono">{'    spoken: ' + todaySpoken + ','}</text>
            <text x="28" y="400" class="mono">{'    audio_ms: ' + todayAudioMs}</text>
            <text x="190" y="400" class="detail">{t('= ' + todayAudioMin + ' min', '= ' + todayAudioMin + ' 分钟')}</text>
            <text x="28" y="422" class="mono">{'  }}}'}</text>
            <text x="28" y="440" class="detail">{t('per day with results · no text stored', '有结果的日子才一条 · 不存文字')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="12" y="460" width="276" height="140" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="28" y="478" class="detail">{t('a slot in the database file voxtnew.db', '数据库文件 voxtnew.db 里的一个格子')}</text>
            <text x="28" y="502" class="detail">{t('Clear history keeps it', '清空历史留着它')}</text>
            <text x="28" y="526" class="detail">{t('Erase removes it on success', '清除全部内容成功才删')}</text>
          {/if}
          <rect x="12" y="610" width="276" height="92" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="630" class="label">{t('KEY', '图例')}</text>
          <rect x="24" y="642" width="16" height="16" rx="2" fill="var(--accent)" stroke="var(--accent)" />
          <text x="46" y="655" class="keytext">{t('blue = the counts document', '蓝色 = 计数文档')}</text>
          <rect x="24" y="668" width="16" height="16" rx="2" fill="none" stroke="var(--eos)" stroke-width="3" />
          <text x="46" y="681" class="keytext">{t('red outline = current focus', '红框 = 当前焦点')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: activity.go; home_activity_controller.go.', '出处：activity.go；home_activity_controller.go。')}</text>
        {/if}
      {:else if step === 3}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('FIRST OPEN · COUNT THE HISTORY ONCE', '第一次打开 · 把历史数一遍')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t('only finished results with text', '只数有文字的完成结果')}</text>
        {#if !phone}
          <rect x="16" y="66" width="360" height="300" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="34" y="90" class="label">{t('READ THE HISTORY', '读历史')}</text>
          {#each [
            { txt: 'Send it to Priya.', ok: true },
            { txt: 'call Priya (failed)', ok: false },
            { txt: '(empty result)', ok: false },
            { txt: 'Thursday plan', ok: true },
          ] as e, i}
            <text x="34" y={124 + i * 30} class="mono" fill={e.ok ? 'var(--fg)' : 'var(--muted)'}>{e.ok ? '✓ ' : '× '}{e.txt}</text>
            {#if phase >= 1}
              <text x="300" y={124 + i * 30} text-anchor="end" class="detail" fill={e.ok ? 'var(--gen)' : 'var(--muted)'}>{e.ok ? t('counted', '数') : t('skip', '跳过')}</text>
            {/if}
          {/each}
          {#if phase >= 2}
            <rect x="396" y="66" width="308" height="220" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="414" y="90" class="label blue">{t('NEW DOCUMENT', '新文档')}</text>
            <text x="414" y="122" class="mono">{'2026-12-01: { count: 2,'}</text>
            <text x="414" y="146" class="mono">{'  chars: 26 }'}</text>
            <text x="414" y="180" class="detail">{t('each history entry counted once;', '每条历史只数一次；')}</text>
            <text x="414" y="200" class="detail">{t('a day can hold many; 26 ≈ one short sentence', '一天可以有多条；26 字约一句短话')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="396" y="300" width="308" height="140" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="6 4" />
            <text x="414" y="326" class="label">{t('A RESULT LANDS MID-READ', '读数时来了新结果')}</text>
            <text x="414" y="352" class="detail">{t('pending = a waiting list; 7f2a waits there', 'pending 就是一张等待表；7f2a 在那等')}</text>
            {#if phase >= 4}
              <text x="414" y="378" class="detail">{t('seen = IDs already counted (last 2 days)', 'seen = 已经数过的 ID（最近 2 天）')}</text>
              <text x="414" y="404" class="detail">{t('7f2a is in seen → skip, not twice', '7f2a 在 seen 里 → 跳过，不数两遍')}</text>
            {/if}
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: home_activity_controller.go (readActivity, loadActivity).', '出处：home_activity_controller.go（readActivity、loadActivity）。')}</text>
        {:else}
          <rect x="12" y="62" width="276" height="250" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="28" y="86" class="label">{t('READ THE HISTORY', '读历史')}</text>
          {#each [
            { txt: 'Send it to Priya.', ok: true },
            { txt: 'call (failed)', ok: false },
            { txt: '(empty)', ok: false },
            { txt: 'Thursday plan', ok: true },
          ] as e, i}
            <text x="28" y={120 + i * 30} class="mono" fill={e.ok ? 'var(--fg)' : 'var(--muted)'}>{e.ok ? '✓ ' : '× '}{e.txt}</text>
            {#if phase >= 1}
              <text x="270" y={120 + i * 30} text-anchor="end" class="detail" fill={e.ok ? 'var(--gen)' : 'var(--muted)'}>{e.ok ? t('count', '数') : t('skip', '跳')}</text>
            {/if}
          {/each}
          {#if phase >= 2}
            <rect x="12" y="322" width="276" height="210" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="28" y="346" class="label blue">{t('NEW DOCUMENT', '新文档')}</text>
            <text x="28" y="374" class="mono">{'2026-12-01: {'}</text>
            <text x="28" y="398" class="mono">{'  count: 2, chars: 26 }'}</text>
            <text x="28" y="430" class="detail">{t('each entry once; a day holds many', '每条数一次；一天可有多条')}</text>
            <text x="28" y="452" class="detail">{t('26 chars ≈ one short sentence', '26 字约一句短话')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="12" y="542" width="276" height="120" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="6 4" />
            <text x="28" y="568" class="detail">{t('pending = a waiting list', 'pending 是一张等待表')}</text>
            <text x="28" y="592" class="detail">{t('7f2a waits there', '7f2a 在那等')}</text>
            <text x="28" y="616" class="detail">{t('seen has it → skip', 'seen 里有它 → 跳过')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: readActivity, loadActivity.', '出处：readActivity、loadActivity。')}</text>
        {/if}
      {:else if step === 4}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('THE THREE NUMBERS', '三个数')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t('from the day counts, not from the words', '从每天的计数来，不从文字来')}</text>
        {#if !phone}
          <rect x="16" y="66" width="688" height="90" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="34" y="90" class="label">{t('TODAY', '今天')}</text>
          <text x="34" y="126" class="formula">{t(`today’s day entry: chars = ${f(todayChars)}`, `今天那一条：字数 = ${f(todayChars)}`)}</text>
          {#if phase >= 1}
            <rect x="16" y="166" width="688" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="34" y="192" class="label">{t('30 DAYS · ADD THE WINDOW UP', '30 天 · 把窗口里的日子加起来')}</text>
            <rect x="34" y="208" width="420" height="22" rx="3" fill="none" stroke="var(--line)" />
            {#each monthBar(420) as seg, i}
              {#if i < monthShownCount(phase)}
                <rect x={34 + seg.x} y="208" width={seg.w} height="22" fill="var(--accent)" fill-opacity={0.45 + i * 0.1} />
                <text x={34 + seg.x + seg.w / 2} y="248" text-anchor="middle" class="tag">{f(seg.chars)}</text>
              {/if}
            {/each}
            <text x="34" y="274" class="formula">{addLine}</text>
            <text x="34" y="298" class="detail">{t('each segment is one day with results; the window ends today, today included', '每一段是一个有结果的日子；窗口到今天为止，含今天')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="16" y="326" width="688" height="150" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="34" y="352" class="label blue">{t('SPEED · CHARACTERS A MINUTE', '速度 · 每分钟字数')}</text>
            <text x="34" y="384" class="formula">{t(`${f(totalSpoken)} × 60,000 ÷ ${f(totalAudioMs)} ms ≈ ${f(perMinute)}`, `${f(totalSpoken)} × 60,000 ÷ ${f(totalAudioMs)} 毫秒 ≈ ${f(perMinute)}`)}</text>
            <text x="34" y="414" class="detail">{t('spoken characters × 60,000 ÷ speech milliseconds; before any speech, it shows —', '说出的字 × 60,000 ÷ 说话毫秒；还没记过时长时显示 —')}</text>
            <text x="34" y="440" class="detail">{t('over the whole log, not just these 30 days; latency comes from the usage log', '用整份日志来算，不只用这 30 天；延迟来自用量日志')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: internal/activity/activity.go (Stats).', '出处：internal/activity/activity.go（Stats）。')}</text>
        {:else}
          <rect x="12" y="62" width="276" height="110" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="28" y="86" class="label">{t('TODAY', '今天')}</text>
          <text x="28" y="116" class="detail">{t('today’s entry chars', '今天那一条的字数')}</text>
          <text x="28" y="150" class="formula">{f(todayChars)}</text>
          {#if phase >= 1}
            <rect x="12" y="186" width="276" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="28" y="210" class="label">{t('30 DAYS', '30 天')}</text>
            <rect x="28" y="226" width="200" height="20" rx="3" fill="none" stroke="var(--line)" />
            {#each monthBar(200) as seg, i}
              {#if i < monthShownCount(phase)}
                <rect x={28 + seg.x} y="226" width={seg.w} height="20" fill="var(--accent)" fill-opacity={0.45 + i * 0.1} />
              {/if}
            {/each}
            <text x="28" y="256" class="tag">{monthActiveNewest.slice(0, monthShownCount(phase)).map((d) => f(d.chars)).join('  ')}</text>
            <text x="28" y="280" class="mono">{addLine}</text>
            <text x="28" y="302" class="detail">{t('segments = days with results, left to right', '每一段 = 一个有结果的日子，从左到右')}</text>
            <text x="28" y="326" class="detail">{t('30 days ending today, today included', '到今天为止 30 天，含今天')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="12" y="350" width="276" height="190" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="28" y="374" class="label blue">{t('SPEED · PER MINUTE', '速度 · 每分钟')}</text>
            <text x="28" y="404" class="detail">{f(totalSpoken)} × 60,000</text>
            <text x="28" y="428" class="detail">÷ {f(totalAudioMs)} ms</text>
            <text x="28" y="456" class="formula">≈ {f(perMinute)}</text>
            <text x="28" y="482" class="detail">{t('before any speech → —', '还没说话时 → —')}</text>
            <text x="28" y="506" class="detail">{t('whole log; latency from usage log', '整份日志；延迟来自用量日志')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: activity.go (Stats).', '出处：activity.go（Stats）。')}</text>
        {/if}
      {:else if step === 5}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('WHAT CLEARS WHAT', '谁来清掉谁')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t('two boxes of the same start, two actions', '同样的两个框，两个动作')}</text>
        {#if !phone}
          <text x="34" y="86" class="label">{t('SAME START', '同一个起点')}</text>
          <rect x="16" y="94" width="330" height="52" rx="8" fill="var(--bg)" stroke="var(--fg)" />
          <text x="34" y="126" class="mono">{t('HISTORY · the words', '历史 · 文字')}</text>
          <rect x="374" y="94" width="330" height="52" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="392" y="126" class="mono blue">{t('ACTIVITY:DAYS · the counts', 'ACTIVITY:DAYS · 计数')}</text>
          {#if phase >= 1}
            <text x="34" y="184" class="label">{t('CLEAR HISTORY · SUCCESS', '清空历史 · 成功路径')}</text>
            <rect x="16" y="194" width="330" height="44" rx="8" fill="var(--bg)" stroke="var(--muted)" />
            <text x="34" y="221" class="mono" fill="var(--muted)" text-decoration="line-through">{t('the words', '文字')}</text>
            <text x="330" y="221" text-anchor="end" class="detail">{t('removed', '删掉')}</text>
            <rect x="374" y="194" width="330" height="44" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="392" y="221" class="mono blue">{t('the counts', '计数')}</text>
            <text x="688" y="221" text-anchor="end" class="detail">{t('kept', '留着')}</text>
          {/if}
          {#if phase >= 2}
            <text x="34" y="266" class="label">{t('ERASE EVERYTHING', '清除全部内容')}</text>
            <rect x="16" y="276" width="330" height="44" rx="8" fill="var(--bg)" stroke="var(--muted)" />
            <text x="34" y="303" class="mono" fill="var(--muted)" text-decoration="line-through">{t('the words', '文字')}</text>
            <text x="330" y="303" text-anchor="end" class="detail">{t('gone', '没了')}</text>
            <rect x="374" y="276" width="330" height="44" rx="8" fill="var(--bg)" stroke="var(--muted)" />
            <text x="392" y="303" class="mono" fill="var(--muted)" text-decoration="line-through">{t('the counts', '计数')}</text>
            <text x="688" y="303" text-anchor="end" class="detail">{t('gone', '没了')}</text>
            <text x="34" y="340" class="detail">{t('success path: the data folder goes, both boxes go', '成功路径：数据文件夹删掉，两个框都没了')}</text>
            <text x="34" y="360" class="detail">{t('a file that will not delete stays; if it is voxtnew.db the counts stay', '删不掉的文件会留下；若是 voxtnew.db，计数也留')}</text>
            <text x="34" y="382" class="detail">{t('both are success paths; a failed delete may leave some data', '两者都是成功路径；删失败可能留下部分数据')}</text>
          {/if}
          {#if phase >= 3}
            <text x="34" y="412" class="detail">{t('HISTORY OFF · a new result is not counted at all', '关闭历史 · 新结果一个数都不加')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="16" y="424" width="688" height="92" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="34" y="448" class="label">{t('THE ROUTE FROM CH.1 · WHAT IT FEEDS', '第 1 章的路线 · 喂给什么')}</text>
            <text x="34" y="476" class="detail">{t('you press → helper → sound→words → tidy words → you see text → save text', '你按一下 → helper → 声音→文字 → 整理文字 → 看到文字 → 保存文字')}</text>
            <text x="34" y="498" class="detail">{t('each finished result on that route adds the result, character, spoken and time counts', '那条路线每完成一条结果，就加进条数、字数、说出字数和时长四个计数')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: settings_privacy_controller.go; datadir.go (eraseEverything).', '出处：settings_privacy_controller.go；datadir.go（eraseEverything）。')}</text>
        {:else}
          <text x="28" y="82" class="label">{t('SAME START', '同一个起点')}</text>
          <rect x="12" y="90" width="276" height="44" rx="8" fill="var(--bg)" stroke="var(--fg)" />
          <text x="28" y="117" class="mono">{t('HISTORY · the words', '历史 · 文字')}</text>
          <rect x="12" y="142" width="276" height="44" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="28" y="169" class="mono blue">{t('ACTIVITY:DAYS · the counts', 'ACTIVITY:DAYS · 计数')}</text>
          {#if phase >= 1}
            <text x="28" y="214" class="label">{t('CLEAR HISTORY · SUCCESS', '清空历史 · 成功路径')}</text>
            <rect x="12" y="224" width="276" height="40" rx="8" fill="var(--bg)" stroke="var(--muted)" />
            <text x="28" y="249" class="mono" fill="var(--muted)" text-decoration="line-through">{t('the words', '文字')}</text>
            <text x="272" y="249" text-anchor="end" class="detail">{t('removed', '删掉')}</text>
            <rect x="12" y="272" width="276" height="40" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="28" y="297" class="mono blue">{t('the counts', '计数')}</text>
            <text x="272" y="297" text-anchor="end" class="detail">{t('kept', '留着')}</text>
          {/if}
          {#if phase >= 2}
            <text x="28" y="342" class="label">{t('ERASE EVERYTHING', '清除全部内容')}</text>
            <rect x="12" y="352" width="276" height="40" rx="8" fill="var(--bg)" stroke="var(--muted)" />
            <text x="28" y="377" class="mono" fill="var(--muted)" text-decoration="line-through">{t('the words', '文字')}</text>
            <text x="272" y="377" text-anchor="end" class="detail">{t('gone', '没了')}</text>
            <rect x="12" y="400" width="276" height="40" rx="8" fill="var(--bg)" stroke="var(--muted)" />
            <text x="28" y="425" class="mono" fill="var(--muted)" text-decoration="line-through">{t('the counts', '计数')}</text>
            <text x="272" y="425" text-anchor="end" class="detail">{t('gone', '没了')}</text>
            <text x="28" y="462" class="detail">{t('success path: data folder gone,', '成功路径：数据文件夹删掉，')}</text>
            <text x="28" y="482" class="detail">{t('both boxes gone; a file that will not', '两个框都没了；删不掉的')}</text>
            <text x="28" y="502" class="detail">{t('delete stays; voxtnew.db keeps counts', '文件留下；voxtnew.db 留计数')}</text>
            <text x="28" y="522" class="detail">{t('both success paths; a failed delete may leave data', '两者都成功路径；删失败或留数据')}</text>
          {/if}
          {#if phase >= 3}
            <text x="28" y="548" class="detail">{t('history off: nothing new counted', '关闭历史：新结果不计数')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="12" y="556" width="276" height="144" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="28" y="580" class="label">{t('CH.1 ROUTE · WHAT IT FEEDS', '第 1 章的路线 · 喂给什么')}</text>
            <text x="28" y="606" class="detail">{t('you press → helper', '你按一下 → helper')}</text>
            <text x="28" y="626" class="detail">{t('→ sound→words → tidy', '→ 声音→文字 → 整理')}</text>
            <text x="28" y="646" class="detail">{t('→ you see text → save text', '→ 看到文字 → 保存文字')}</text>
            <text x="28" y="666" class="detail">{t('each finished result adds', '每完成一条结果，就加进')}</text>
            <text x="28" y="686" class="detail">{t('the result, character, speech, time counts', '条数、字数、说出字数、时长')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: settings_privacy_controller.go; datadir.go.', '出处：settings_privacy_controller.go；datadir.go。')}</text>
        {/if}
      {/if}
      {#if !reduced}
        {#if focus}
          <rect class="motion-focus" x={focus.x - 4} y={focus.y - 4} width={focus.w + 8} height={focus.h + 8} rx="10" fill="none" stroke="var(--eos)" stroke-width="3" />
        {/if}
        <LoopProgress ms={lapMs} {lap} x={phone ? 236 : 640} y={phone ? LP_PHONE[step] : 20} />
      {/if}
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
  .formula { font-family: var(--mono); font-size: 12px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 11.5px; fill: var(--fg); }
  .tag { font-size: 10.5px; fill: var(--muted); }
  .stat { font-family: var(--mono); font-size: 24px; font-weight: 700; fill: var(--accent); }
  .blue { fill: var(--accent); }
  .footnote { font-size: 10.5px; }
  .keytext { font-size: 13px; fill: var(--fg); }
  .motion-focus { pointer-events: none; transition: x 240ms, y 240ms, width 240ms, height 240ms; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .formula, .footnote { font-size: 11px; }
    .mono { font-size: 10.5px; }
    .stat { font-size: 22px; }
  }
</style>
