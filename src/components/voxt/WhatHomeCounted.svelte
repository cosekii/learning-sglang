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
    caption: 'The counts live in their own document, activity:days, one entry a local day. An entry holds counts, characters and milliseconds, no words.',
    captionZh: '这些计数放在它们自己的文档 activity:days 里，一个本地日期一条。每条只有次数、字数、毫秒数，没有文字。',
  }, {
    caption: 'With no document yet, Voxt counts the finished history it has. A result that lands during that read waits, so it is counted once.',
    captionZh: '还没有这个文档时，Voxt 先把已有的完成历史数一遍。读数时新来的结果先等着，不会数两遍。',
  }, {
    caption: 'Today is today’s characters; 30 days is the 30 days ending today. Speed is spoken characters a minute, over the whole log.',
    captionZh: '「今天」就是今天写的字数；「30 天」是到今天就结束的 30 天。速度是每分钟说出的字数，用整份日志来算。',
  }, {
    caption: 'Clear history keeps the counts; Erase everything removes them too. With history off, nothing new is counted.',
    captionZh: '清空历史删掉文字、留下计数；清除全部内容两样都删。关闭历史时，新结果什么都不加。',
  }];

  // The constructed log: one entry per active day (src/voxt/numbers.ts).
  const active = new Map(VOXT_ACTIVITY_DAYS.map((d) => [d.i, d]));
  const totalSpoken = VOXT_ACTIVITY_DAYS.reduce((n, d) => n + d.spoken, 0);
  const totalAudioMs = VOXT_ACTIVITY_DAYS.reduce((n, d) => n + d.audioMs, 0);
  const perMinute = totalAudioMs > 0 ? Math.trunc((totalSpoken * 60000) / totalAudioMs) : 0;
  // 2026-12-01 is a Tuesday: today sits on row 2 of the last Sunday-based week.
  const today = (VOXT_ACTIVITY_WEEKS - 1) * 7 + 2;
  const todayChars = active.get(today)?.chars ?? 0;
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
    en: `The picture builds in order: three formulas appear. Today is today’s day entry’s characters (${nf(todayChars)}). 30 days adds the 30 natural days ending today, today included (${nf(monthChars)}). Speed is spoken characters a minute over every day in the log (${nf(totalSpoken)} × 60,000 ÷ ${nf(totalAudioMs)} ms ≈ ${nf(perMinute)}), not just these 30.`,
    zh: `画面按顺序形成：三行算式依次出现。「今天」取今天那一条的字数（${nf(todayChars)}）。「30 天」把到今天就结束的 30 个自然日相加，含今天（${nf(monthChars)}）。速度是每分钟说出的字数，用日志里每一天来算（${nf(totalSpoken)} × 60,000 ÷ ${nf(totalAudioMs)} 毫秒 ≈ ${nf(perMinute)}），不只用这 30 天。`,
  }, {
    en: 'The picture builds in order: the history and the counts document sit side by side. Clear history strikes the words and leaves the counts; then Erase everything strikes the counts too, because the data folder goes; history off then marks a new result as not counted.',
    zh: '画面按顺序形成：历史框和计数文档并排摆着。清空历史给文字划掉、计数留着；接着清除全部内容把计数也划掉，因为数据文件夹整个删掉；最后关闭历史，新结果标成不计数。',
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
  const H = $derived((phone ? [760, 780, 780, 780, 760, 740] : [560, 560, 560, 560, 560, 540])[step]);
  const LP_PHONE = [716, 736, 736, 736, 716, 696];

  const PHASE_COUNTS = [4, 6, 4, 5, 3, 4];
  const PHASE_MS = 900;
  const REST_MS = 2200;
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
  const frames = $derived((phone ? [
    [{ x: 12, y: 62, w: 276, h: 300 }, { x: 12, y: 62, w: 276, h: 300 }, { x: 12, y: 62, w: 276, h: 300 }, { x: 12, y: 372, w: 276, h: 300 }],
    [{ x: 12, y: 62, w: 276, h: 190 }, { x: 12, y: 262, w: 276, h: 210 }, { x: 12, y: 262, w: 276, h: 210 }, { x: 12, y: 262, w: 276, h: 210 }, { x: 12, y: 262, w: 276, h: 210 }, { x: 12, y: 482, w: 276, h: 150 }],
    [{ x: 12, y: 62, w: 276, h: 190 }, { x: 12, y: 62, w: 276, h: 190 }, { x: 12, y: 262, w: 276, h: 190 }, { x: 12, y: 460, w: 276, h: 140 }],
    [{ x: 12, y: 62, w: 276, h: 250 }, { x: 12, y: 62, w: 276, h: 250 }, { x: 12, y: 322, w: 276, h: 210 }, { x: 12, y: 542, w: 276, h: 120 }, { x: 12, y: 542, w: 276, h: 120 }],
    [{ x: 12, y: 62, w: 276, h: 110 }, { x: 12, y: 190, w: 276, h: 110 }, { x: 12, y: 318, w: 276, h: 170 }],
    [{ x: 12, y: 62, w: 276, h: 320 }, { x: 12, y: 402, w: 276, h: 120 }, { x: 12, y: 232, w: 276, h: 160 }, { x: 12, y: 606, w: 276, h: 40 }],
  ] : [
    [{ x: 16, y: 66, w: 320, h: 320 }, { x: 16, y: 66, w: 320, h: 320 }, { x: 16, y: 66, w: 320, h: 320 }, { x: 360, y: 66, w: 344, h: 320 }],
    [{ x: 16, y: 66, w: 360, h: 300 }, { x: 250, y: 170, w: 130, h: 140 }, { x: 250, y: 170, w: 130, h: 140 }, { x: 250, y: 170, w: 130, h: 140 }, { x: 250, y: 170, w: 130, h: 140 }, { x: 396, y: 300, w: 308, h: 140 }],
    [{ x: 16, y: 66, w: 300, h: 260 }, { x: 16, y: 66, w: 300, h: 260 }, { x: 340, y: 66, w: 364, h: 260 }, { x: 340, y: 66, w: 364, h: 260 }],
    [{ x: 16, y: 66, w: 360, h: 300 }, { x: 16, y: 66, w: 360, h: 300 }, { x: 396, y: 66, w: 308, h: 220 }, { x: 396, y: 300, w: 308, h: 140 }, { x: 396, y: 300, w: 308, h: 140 }],
    [{ x: 16, y: 66, w: 688, h: 90 }, { x: 16, y: 166, w: 688, h: 110 }, { x: 16, y: 286, w: 688, h: 150 }],
    [{ x: 16, y: 66, w: 688, h: 130 }, { x: 16, y: 206, w: 688, h: 90 }, { x: 16, y: 306, w: 688, h: 96 }, { x: 16, y: 410, w: 688, h: 30 }],
  ])[step]);
  const focus = $derived(frames[Math.min(phase, frames.length - 1)]);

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
            <text x="380" y="160" class="detail">{t('characters today', '今天写的字')}</text>
            <text x="380" y="212" class="stat">{f(monthChars)}</text>
            <text x="380" y="236" class="detail">{t('characters in 30 days', '30 天写的字')}</text>
            <text x="380" y="288" class="stat">{f(perMinute)}</text>
            <text x="380" y="312" class="detail">{t('characters a minute', '每分钟字数')}</text>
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
            <text x="28" y="426" class="detail">{t('characters today', '今天写的字')}</text>
            <text x="28" y="466" class="stat">{f(monthChars)}</text>
            <text x="28" y="488" class="detail">{t('characters in 30 days', '30 天写的字')}</text>
            <text x="28" y="528" class="stat">{f(perMinute)}</text>
            <text x="28" y="550" class="detail">{t('characters a minute', '每分钟字数')}</text>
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
          <text x="34" y="90" class="label">{t('HISTORY (WORDS)', '历史（文字）')}</text>
          {#each ['09:12 · Send it to Priya.', '09:40 · call Priya', '10:05 · Thursday plan'] as line, i}
            <text x="34" y={122 + i * 26} class="mono">{line}</text>
          {/each}
          {#if phase >= 1}
            <text x="34" y="202" class="detail">{t('text always stored', '文字一定存')}</text>
            <text x="34" y="220" class="detail">{t('audio only if KeepAudio is on', '录音只在开着 KeepAudio 时存')}</text>
            <text x="34" y="238" class="detail">{t('or a 7-day retry copy (Ch. 9 Step 5)', '或者留作 7 天重试副本（第 9 章第 5 步）')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="340" y="66" width="364" height="260" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="358" y="90" class="label blue">{t('ACTIVITY:DAYS (NO WORDS)', 'ACTIVITY:DAYS（没有文字）')}</text>
            <text x="358" y="122" class="mono">{'{"days": {'}</text>
            <text x="358" y="146" class="mono">{'  "2026-12-01": {'}</text>
            <text x="358" y="170" class="mono">{'    "count": 4, "chars": 3200,'}</text>
            <text x="358" y="194" class="mono">{'    "spoken": 3600,'}</text>
            <text x="358" y="218" class="mono">{'    "audio_ms": 1500000'}</text>
            <text x="358" y="242" class="mono">{'  }}}'}</text>
            <text x="358" y="280" class="detail">{t('one entry per local day; no text is stored', '一个本地日期一条；不存文字')}</text>
          {/if}
          {#if phase >= 3}
            <text x="358" y="304" class="detail">{t('Clear history leaves this document; Erase everything removes it', '清空历史留着这个文档；清除全部内容才删它')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: internal/activity/activity.go (Key, Day); home_activity_controller.go.', '出处：internal/activity/activity.go（Key、Day）；home_activity_controller.go。')}</text>
        {:else}
          <rect x="12" y="62" width="276" height="190" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="28" y="86" class="label">{t('HISTORY (WORDS)', '历史（文字）')}</text>
          <text x="28" y="116" class="mono">09:12 · Send it to Priya.</text>
          <text x="28" y="140" class="mono">09:40 · call Priya</text>
          {#if phase >= 1}
            <text x="28" y="168" class="detail">{t('text always stored', '文字一定存')}</text>
            <text x="28" y="186" class="detail">{t('audio only if KeepAudio', '录音只在开着 KeepAudio')}</text>
            <text x="28" y="204" class="detail">{t('or a 7-day retry copy (Ch. 9 Step 5)', '或留作 7 天重试副本（第 9 章第 5 步）')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="12" y="262" width="276" height="190" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="28" y="286" class="label blue">{t('ACTIVITY:DAYS (NO WORDS)', 'ACTIVITY:DAYS（没有文字）')}</text>
            <text x="28" y="312" class="mono">{'{"days": {'}</text>
            <text x="28" y="334" class="mono">{'  "2026-12-01": {'}</text>
            <text x="28" y="356" class="mono">{'    count: 4, chars: 3200,'}</text>
            <text x="28" y="378" class="mono">{'    spoken: 3600,'}</text>
            <text x="28" y="400" class="mono">{'    audio_ms: 1500000'}</text>
            <text x="28" y="422" class="mono">{'  }}}'}</text>
            <text x="28" y="440" class="detail">{t('no text stored', '不存文字')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="12" y="460" width="276" height="140" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="28" y="478" class="detail">{t('Clear history: keeps it', '清空历史：留着它')}</text>
            <text x="28" y="506" class="detail">{t('Erase everything: removes it', '清除全部内容：删掉它')}</text>
          {/if}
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
            <text x="414" y="200" class="detail">{t('a day can hold many results', '一天可以有多条')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="396" y="300" width="308" height="140" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="6 4" />
            <text x="414" y="326" class="label">{t('A RESULT LANDS MID-READ', '读数时来了新结果')}</text>
            <text x="414" y="352" class="detail">{t('id 7f2a waits in pending', 'id 7f2a 放进 pending 等')}</text>
            {#if phase >= 4}
              <text x="414" y="378" class="detail">{t('seen = the last 2 days, by ID', 'seen = 最近 2 天的条目，按 ID')}</text>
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
            <text x="28" y="430" class="detail">{t('each entry once; a day can hold many', '每条数一次；一天可有多条')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="12" y="542" width="276" height="120" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="6 4" />
            <text x="28" y="568" class="detail">{t('a result lands: id 7f2a', '来了结果：id 7f2a')}</text>
            <text x="28" y="592" class="detail">{t('seen = last 2 days, by ID', 'seen = 最近 2 天，按 ID')}</text>
            <text x="28" y="616" class="detail">{t('7f2a in seen → skip', '7f2a 在 seen → 跳过')}</text>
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
            <rect x="16" y="166" width="688" height="110" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="34" y="192" class="label">{t('30 DAYS', '30 天')}</text>
            <text x="34" y="226" class="formula">{t(`30 natural days ending today = ${f(monthChars)}`, `到今天为止的 30 个自然日相加 = ${f(monthChars)}`)}</text>
            <text x="34" y="254" class="detail">{t('today is included in the 30', '这 30 天里包含今天')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="16" y="286" width="688" height="150" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="34" y="312" class="label blue">{t('SPEED · CHARACTERS A MINUTE', '速度 · 每分钟字数')}</text>
            <text x="34" y="344" class="formula">{t(`${f(totalSpoken)} × 60,000 ÷ ${f(totalAudioMs)} ms ≈ ${f(perMinute)}`, `${f(totalSpoken)} × 60,000 ÷ ${f(totalAudioMs)} 毫秒 ≈ ${f(perMinute)}`)}</text>
            <text x="34" y="374" class="detail">{t('spoken characters × 60,000 ÷ speech milliseconds; before any speech, it shows —', '说出的字 × 60,000 ÷ 说话毫秒；还没记过时长时显示 —')}</text>
            <text x="34" y="400" class="detail">{t('over the whole log, not just these 30 days; latency comes from the usage log', '用整份日志来算，不只用这 30 天；延迟来自用量日志')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: internal/activity/activity.go (Stats).', '出处：internal/activity/activity.go（Stats）。')}</text>
        {:else}
          <rect x="12" y="62" width="276" height="110" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="28" y="86" class="label">{t('TODAY', '今天')}</text>
          <text x="28" y="116" class="detail">{t('today’s entry chars', '今天那一条的字数')}</text>
          <text x="28" y="150" class="formula">{f(todayChars)}</text>
          {#if phase >= 1}
            <rect x="12" y="190" width="276" height="110" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="28" y="214" class="label">{t('30 DAYS', '30 天')}</text>
            <text x="28" y="244" class="detail">{t('30 days ending today', '到今天为止的 30 天')}</text>
            <text x="28" y="278" class="formula">{f(monthChars)}</text>
          {/if}
          {#if phase >= 2}
            <rect x="12" y="318" width="276" height="170" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="28" y="342" class="label blue">{t('SPEED · PER MINUTE', '速度 · 每分钟')}</text>
            <text x="28" y="372" class="detail">{f(totalSpoken)} × 60,000</text>
            <text x="28" y="396" class="detail">÷ {f(totalAudioMs)} ms</text>
            <text x="28" y="424" class="formula">≈ {f(perMinute)}</text>
            <text x="28" y="452" class="detail">{t('whole log; latency from usage log', '整份日志；延迟来自用量日志')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: activity.go (Stats).', '出处：activity.go（Stats）。')}</text>
        {/if}
      {:else if step === 5}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('WHAT CLEARS WHAT', '谁来清掉谁')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t('two boxes: words and counts', '两个框：文字和计数')}</text>
        {#if !phone}
          <rect x="16" y="66" width="300" height="130" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="34" y="90" class="label">{t('HISTORY', '历史')}</text>
          <text x="34" y="120" class="mono" fill={phase >= 1 ? 'var(--muted)' : 'var(--fg)'} text-decoration={phase >= 1 ? 'line-through' : undefined}>{t('the words', '文字')}</text>
          <text x="34" y="150" class="detail">{t('Clear history and Erase both remove them', '清空历史和清除全部内容都会删它')}</text>
          <rect x="404" y="66" width="300" height="130" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="422" y="90" class="label blue">{t('ACTIVITY:DAYS', 'ACTIVITY:DAYS')}</text>
          <text x="422" y="120" class="mono" fill={phase >= 2 ? 'var(--muted)' : 'var(--fg)'} text-decoration={phase >= 2 ? 'line-through' : undefined}>{t('the counts', '计数')}</text>
          <text x="422" y="150" class="detail">{t('Clear history keeps it; Erase removes it', '清空历史留着；清除全部内容删掉')}</text>
          {#if phase >= 1}
            <rect x="16" y="206" width="688" height="90" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-width="1.5" />
            <text x="34" y="232" class="label">{t('CLEAR HISTORY', '清空历史')}</text>
            <text x="34" y="260" class="detail">{t('DeleteAll removes every history row and recording; the counts stay', 'DeleteAll 删掉所有历史记录和录音；计数留着')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="16" y="306" width="688" height="96" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="34" y="332" class="label">{t('ERASE EVERYTHING', '清除全部内容')}</text>
            <text x="34" y="358" class="detail">{t('the data folder goes, so both boxes go', '整个数据文件夹删掉，两个框一起走')}</text>
            <text x="34" y="384" class="detail">{t('success path shown; a file that will not delete is kept', '这里只演成功路径；删不掉的文件会保留')}</text>
          {/if}
          {#if phase >= 3}
            <text x="34" y="426" class="detail">{t('HISTORY OFF · a new result is not counted at all', '关闭历史 · 新结果一个数都不加')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: settings_privacy_controller.go; datadir.go (eraseEverything).', '出处：settings_privacy_controller.go；datadir.go（eraseEverything）。')}</text>
        {:else}
          <rect x="12" y="62" width="276" height="160" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="28" y="86" class="label">{t('HISTORY', '历史')}</text>
          <text x="28" y="116" class="mono" fill={phase >= 1 ? 'var(--muted)' : 'var(--fg)'} text-decoration={phase >= 1 ? 'line-through' : undefined}>{t('the words', '文字')}</text>
          <text x="28" y="146" class="detail">{t('Clear history and Erase everything', '清空历史和清除全部内容')}</text>
          <text x="28" y="170" class="detail">{t('both remove it', '都会删它')}</text>
          <rect x="12" y="232" width="276" height="160" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="28" y="256" class="label blue">{t('ACTIVITY:DAYS', 'ACTIVITY:DAYS')}</text>
          <text x="28" y="286" class="mono" fill={phase >= 2 ? 'var(--muted)' : 'var(--fg)'} text-decoration={phase >= 2 ? 'line-through' : undefined}>{t('the counts', '计数')}</text>
          <text x="28" y="316" class="detail">{t('Clear history keeps it', '清空历史留着它')}</text>
          <text x="28" y="340" class="detail">{t('Erase everything removes it', '清除全部内容删掉')}</text>
          {#if phase >= 1}
            <rect x="12" y="402" width="276" height="120" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-width="1.5" />
            <text x="28" y="428" class="label">{t('CLEAR HISTORY', '清空历史')}</text>
            <text x="28" y="454" class="detail">{t('DeleteAll: history rows', 'DeleteAll：历史记录')}</text>
            <text x="28" y="478" class="detail">{t('and recordings go', '和录音都删')}</text>
            <text x="28" y="502" class="detail">{t('the counts stay', '计数留着')}</text>
          {/if}
          {#if phase >= 2}
            <text x="28" y="536" class="detail">{t('Erase everything: the data folder goes,', '清除全部内容：数据文件夹删掉，')}</text>
            <text x="28" y="560" class="detail">{t('so both boxes go', '两个框一起走')}</text>
            <text x="28" y="584" class="detail">{t('success path; a file left is kept', '成功路径；删不掉的会保留')}</text>
          {/if}
          {#if phase >= 3}
            <text x="28" y="616" class="detail">{t('history off: nothing new counted', '关闭历史：新结果不计数')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: settings_privacy_controller.go; datadir.go.', '出处：settings_privacy_controller.go；datadir.go。')}</text>
        {/if}
      {/if}
      {#if focus}
        <rect class="motion-focus" x={focus.x - 4} y={focus.y - 4} width={focus.w + 8} height={focus.h + 8} rx="10" fill="none" stroke="var(--eos)" stroke-width="3" />
      {/if}
      <LoopProgress ms={lapMs} {lap} x={phone ? 236 : 640} y={phone ? LP_PHONE[step] : 20} />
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
  .motion-focus { pointer-events: none; transition: x 240ms, y 240ms, width 240ms, height 240ms; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .formula, .footnote { font-size: 11px; }
    .mono { font-size: 10.5px; }
    .stat { font-size: 22px; }
  }
</style>
