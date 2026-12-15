<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_LIVE_COMMIT_QUIET_MS,
    VOXT_LIVE_LONG_PHRASE_S,
    VOXT_LIVE_SHORT_PAUSE_MS,
    VOXT_LIVE_SEGMENT_MAX_S,
    VOXT_CHUNK_MAX_S,
    VOXT_LIVE_STREAM_MAX_MINUTES,
    VOXT_LIVE_STALE_PARTIAL_S,
    VOXT_ECHO_SLACK_S,
    VOXT_ECHO_RUN_WORDS,
    VOXT_ECHO_SHARE_PERCENT,
    VOXT_FINAL_PASS_TRACK_COUNT,
    VOXT_LIVE_LINE_COUNT,
    VOXT_FINAL_LINE_COUNT,
    VOXT_MEETING_FAILED_KEEP_DAYS,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'A meeting is read live while you talk, then read again after it ends.',
    captionZh: '会议先边说边认，结束后再读一遍。',
  }, {
    caption: 'The live line rewrites itself as you speak. A pause stores it: 0.75 s, or 0.3 s from 4 s on.',
    captionZh: '直播行随说话改写。停顿就存下来：平常 0.75 秒，满 4 秒后 0.3 秒。',
  }, {
    caption: 'When the meeting ends, the final pass re-reads the tracks one at a time. A failed track keeps its error and the pass runs the next.',
    captionZh: '会议结束后，会后那一遍把音轨一条条重读。一条失败就记下错误，这一遍照样跑下一条。',
  }, {
    caption: 'Two speech runs at most 850 ms apart become one request: one wait, not two. A long run is cut at 60 s, or the remote limit.',
    captionZh: '不超过 850 毫秒的两段语音并成一个请求：两次等待变一次。长语音最多切 60 秒，远端更小时按更小的。',
  }, {
    caption: 'A track that re-reads well swaps its live lines for final ones, never appends.',
    captionZh: '重读成功的音轨把直播行整组换成终稿行，不是往后加。',
  }, {
    caption: "In this second constructed case, system's re-read fails mid-track. Its live lines stay and the recording waits seven days.",
    captionZh: '这是第二个构造例：系统音轨重读到一半失败。它的直播行留下，录音留 7 天。',
  }, {
    caption: 'A mic line with ≥50% of its words in shared three-word runs is an echo. Drop it whole.',
    captionZh: '麦克风行至少一半的词落在共享的三词串里，就是回声。整行删掉。',
  }];
  const ariaLabels = [{
    en: 'The picture builds in order: the question strip live words, final transcript appears over one meeting bar holding mic.wav and system.wav. Then the live pass panel appears above: words go on screen, but live recognition commits without later sound, so its 00:21 line stops at the next release and a saved line is not rewritten. Then the final pass panel below: it runs after the end, hears the whole sentence the next release is Friday from the saved file, keeps only the speech, and writes the transcript that stays. Last, two lines name the parts and steps of the chapter.',
    zh: '画面按顺序形成：先出现问题条「直播的字、会后的终稿」和装着 mic.wav、system.wav 的会议条。随后上方出现直播那一遍的面板：边录边出字，但直播只看已到的声音就定稿，00:21 那行停在 the next release，存下的行不再改写。再出现下方会后那一遍的面板：结束后从存下的文件里听到整句话 the next release is Friday，只读人声，写出留下来的终稿。最后两行列本章各步。',
  }, {
    en: 'The picture builds in order: PCM frames arrive, an empty working line box appears, the partial text grows from the next, to the next release, to the next release is Friday and stops there. That line runs from 00:21 to 00:25, 4 seconds, so a quiet 0.3 seconds tag appears, and the line moves into the stored list with its timestamps. Once stored, that line is fixed and the working line starts empty again. Last, a time bar shows how much quiet ends a line: 0.75 seconds while the line is under 4 seconds, 0.3 seconds at 4 seconds or more, and a cut at 8 seconds.',
    zh: '画面按顺序形成：PCM 帧到达，出现一个空的工作行框，临时文字从 the next 长到 the next release 再到 the next release is Friday 后停住。这一行从 00:21 说到 00:25，共 4 秒，所以出现安静 0.3 秒的标签，这行带着起止时间进入已存列表。存下后这行不再改写，工作行重新空出来。最后一条时间条显示一行要多少安静才结束：不到 4 秒要 0.75 秒，满 4 秒后 0.3 秒，到 8 秒直接切。',
  }, {
    en: 'The picture is a constructed case where the mic track\'s re-read fails first. In order: the meeting has ended; mic.wav and system.wav stand side by side, each showing its store: live lines. mic.wav reads its three chunks, chunk 2 fails in red, chunk 3 never runs, and its error is kept. The pass continues to system.wav: its chunks appear and it is collected as done, while both stores still show live lines. Then write-back swaps only system\'s store to final; mic keeps its live lines. Last, four lines say: mic failed first and its error is kept; the live lines are only a first draft the final pass replaces by re-reading the saved WAV; done means finished tracks and write-back swaps their lines after all reads; i is the track order (mic 0, system 1) and p is this track\'s read progress. Then the substitution: system starts at (1 + 0) ÷ 2 = 0.5 even though mic failed.',
    zh: '这是一张构造例：麦克风先重读失败。画面按顺序形成：会议已经结束，mic.wav 和 system.wav 并排，各自写着「存档：直播行」。mic.wav 读出三块，第 2 块变红失败，第 3 块不再跑，错误被记下。这一遍继续跑 system.wav：它的块出现、被收进 done，此时两边存档都还是直播行。随后写回只把系统存档换成终稿；麦克风保留直播行。最后四行说明：麦克风先失败、错误记下；直播行只是第一稿，会后那一遍再读存下来的 WAV 换掉它；done 是认完的音轨，写回是全部读完后换掉它们的行；i 是音轨顺序（麦克风 0、系统 1），p 是这条的读取进度。最后代入：系统从 (1 + 0) ÷ 2 = 0.5 开始，即使麦克风失败。',
  }, {
    en: 'The picture builds in order. Example A is two speech runs, 0–8 s and 8.5–16 s, with a gap of at most 850 ms; 8.5 − 8 = 0.5 s = 500 ms. First two requests cover the runs, and each request waits for its own answer, so two waits. Then one request covers both runs and the gap and waits once. A compact summary keeps Example A\'s two runs and 2 requests / 2 waits → 1 request / 1 wait. Example B is one 60-second WAV: one chunk covers it up to the 60 s cap, or a smaller remote limit; with a 40 s remote limit the cut is hard at 40 s and the next planned span starts at 39 s, so the spans read 0–40 s and 39–60 s, two chunks and two requests with two waits. A zoom shows one chunk as the half-open sample range [100, 160): samples 100 through 159, and 160 is not in this chunk. A footnote says padding and the overlap are not drawn.',
    zh: '画面按顺序形成。例 A 是两段语音，0–8 秒和 8.5–16 秒，中间隔着不超过 850 毫秒的空隙；8.5 − 8 = 0.5 秒 = 500 毫秒。先是两个请求各盖一段，每个请求各等自己的结果回来，所以等两次。随后一个请求盖住两段和中间的空隙，只等一次。一个紧凑的摘要保留例 A 的两段和「2 个请求 / 等 2 次 → 1 个请求 / 等 1 次」。例 B 是一段 60 秒的 WAV：一块最多盖到 60 秒上限，远端更小时按更小的；远端只允许 40 秒时，在 40 秒处硬切，下一段计划跨度从 39 秒开始，两段写成 0–40 秒和 39–60 秒，成为两块、两个请求、等两次。放大图把一块画成半开样本区间 [100, 160)：包含样本 100 到 159，160 不属于这一块。脚注说明 padding 和重叠没有画出来。',
  }, {
    en: 'This separate constructed track holds four live lines. Its three chunks are transcribed into three final lines; the replace deletes the four live lines and inserts the three, so the count reads four out and three in. A track with audio but no words re-reads to an empty set, so its live lines go too.',
    zh: '这条单独的构造音轨存档里是四行直播。它切出的三块被认成三行终稿；替换删掉四行直播、插入三行终稿，计数是 4 行出、3 行进。有声音但没认出一个字的音轨会换成空集合，它的直播行也一起走。',
  }, {
    en: 'This is a second constructed case, separate from Step 3\'s mic failure: the mic track has already succeeded and its store holds final lines. The system track\'s re-read starts, chunk 1 succeeds, chunk 2 fails in red, chunk 3 never runs. The system track\'s live lines stay in the store, the meeting pill turns to interrupted, and two lines appear: the recording is kept seven days for a retry, and a meeting that kept no recording cannot be reprocessed.',
    zh: '这是第二个构造例，和 Step 3 的麦克风失败是两回事：麦克风音轨已经认完，存档里是它的终稿行。系统音轨开始重读，第 1 块成功，第 2 块变红失败，第 3 块不再运行。系统音轨的直播行留在存档里，会议标记变成中断，并出现两行：录音留 7 天等重跑；没有留下录音的会议不能再跑，终稿保持原样。',
  }, {
    en: 'The picture builds in order: the system track line 18–20 s says we should ship, then the mic track at 14–16 s says sounds good and at 21–25 s says we should ship Friday. The mic line 21–25 s is widened 2 s at each end to 19–27 s; the 18–20 s system line crosses 19 s, so 20 ≥ 21−2 and 18 ≤ 25+2 include it, while the mic span alone would skip it. The shared run we should ship covers 3 of the mic line\'s 4 words, so the echo check drops the mic copy whole while sounds good stays, and the closing question asks how a finished system line gets a speaker label.',
    zh: '画面按顺序形成：先出现系统音轨 18–20 秒的一行 we should ship，再出现麦克风音轨 14–16 秒的 sounds good 和 21–25 秒的 we should ship Friday。麦克风行 21–25 秒两端各外移 2 秒变成 19–27 秒；18–20 秒这条系统行跨过 19 秒，所以 20 ≥ 21−2、18 ≤ 25+2 把它算进来，只看麦克风区间会漏掉。共享串 we should ship 盖住麦克风行 4 个词里的 3 个，于是回声检查把这条麦克风复制整行删掉，sounds good 留下；最后提出问题：一条定稿的系统行，怎么知道是谁说的。',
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
  const H = $derived((phone ? [350, 350, 350, 325, 300, 760, 820] : [510, 528, 450, 440, 450, 500, 595])[step]);
  const LP_PHONE = [6, 6, 196, 6, 6, 716, 20];

  const PHASE_COUNTS = [4, 7, 7, 6, 4, 5, 5];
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
  const motionFrames = (isPhone: boolean, s: number): { x: number; y: number; w: number; h: number }[] => (isPhone ? [
    [{ x: 15, y: 44, w: 270, h: 90 }, { x: 15, y: 136, w: 270, h: 70 }, { x: 15, y: 214, w: 270, h: 70 }, { x: 15, y: 290, w: 270, h: 42 }],
    [{ x: 75, y: 40, w: 150, h: 38 }, { x: 15, y: 72, w: 270, h: 48 }, { x: 15, y: 72, w: 270, h: 48 }, { x: 15, y: 72, w: 270, h: 48 }, { x: 80, y: 118, w: 140, h: 20 }, { x: 15, y: 138, w: 270, h: 52 }, { x: 30, y: 194, w: 240, h: 44 }],
    [{ x: 15, y: 26, w: 270, h: 20 }, { x: 10, y: 48, w: 280, h: 64 }, { x: 10, y: 88, w: 280, h: 20 }, { x: 10, y: 120, w: 280, h: 64 }, { x: 10, y: 160, w: 280, h: 20 }, { x: 10, y: 184, w: 280, h: 20 }, { x: 10, y: 202, w: 280, h: 116 }],
    [{ x: 8, y: 74, w: 284, h: 110 }, { x: 8, y: 74, w: 284, h: 110 }, { x: 8, y: 74, w: 284, h: 110 }, { x: 8, y: 44, w: 284, h: 162 }, { x: 8, y: 44, w: 284, h: 162 }, { x: 8, y: 212, w: 284, h: 96 }],
    [{ x: 8, y: 40, w: 284, h: 84 }, { x: 8, y: 40, w: 284, h: 84 }, { x: 8, y: 138, w: 284, h: 84 }, { x: 8, y: 232, w: 284, h: 40 }],
    [{ x: 15, y: 64, w: 270, h: 120 }, { x: 15, y: 200, w: 270, h: 130 }, { x: 15, y: 200, w: 270, h: 130 }, { x: 15, y: 346, w: 270, h: 150 }, { x: 15, y: 520, w: 270, h: 130 }],
    [{ x: 15, y: 64, w: 270, h: 250 }, { x: 15, y: 330, w: 270, h: 260 }, { x: 15, y: 604, w: 270, h: 42 }, { x: 15, y: 652, w: 270, h: 84 }, { x: 15, y: 756, w: 270, h: 38 }],
  ] : [
    [{ x: 160, y: 70, w: 400, h: 42 }, { x: 20, y: 200, w: 680, h: 100 }, { x: 20, y: 320, w: 680, h: 100 }, { x: 20, y: 446, w: 680, h: 40 }],
    [{ x: 90, y: 76, w: 540, h: 40 }, { x: 60, y: 136, w: 600, h: 74 }, { x: 60, y: 136, w: 600, h: 74 }, { x: 60, y: 136, w: 600, h: 74 }, { x: 60, y: 232, w: 600, h: 36 }, { x: 60, y: 288, w: 600, h: 70 }, { x: 60, y: 366, w: 600, h: 52 }],
    [{ x: 230, y: 72, w: 260, h: 36 }, { x: 20, y: 130, w: 335, h: 150 }, { x: 20, y: 240, w: 335, h: 40 }, { x: 365, y: 130, w: 335, h: 150 }, { x: 365, y: 240, w: 335, h: 40 }, { x: 365, y: 290, w: 335, h: 34 }, { x: 20, y: 322, w: 680, h: 100 }],
    [{ x: 50, y: 126, w: 620, h: 90 }, { x: 50, y: 126, w: 620, h: 90 }, { x: 50, y: 126, w: 620, h: 90 }, { x: 20, y: 72, w: 680, h: 180 }, { x: 20, y: 72, w: 680, h: 180 }, { x: 20, y: 276, w: 680, h: 140 }],
    [{ x: 20, y: 80, w: 300, h: 150 }, { x: 20, y: 272, w: 680, h: 70 }, { x: 400, y: 80, w: 300, h: 150 }, { x: 20, y: 368, w: 680, h: 50 }],
    [{ x: 365, y: 90, w: 335, h: 130 }, { x: 20, y: 90, w: 335, h: 130 }, { x: 20, y: 90, w: 335, h: 130 }, { x: 20, y: 250, w: 680, h: 120 }, { x: 20, y: 400, w: 680, h: 70 }],
    [{ x: 20, y: 70, w: 680, h: 176 }, { x: 20, y: 258, w: 680, h: 180 }, { x: 20, y: 450, w: 680, h: 36 }, { x: 20, y: 496, w: 680, h: 64 }, { x: 20, y: 554, w: 680, h: 16 }],
  ])[s];
  const frames = $derived(motionFrames(phone, step));
  const focus = $derived(frames[Math.min(phase, frames.length - 1)]);

  const remoteChunkCapS = 40;
  const chunkStartSample = 100;
  const chunkEndSample = 160;
  const quietMs = VOXT_LIVE_COMMIT_QUIET_MS / 1000;
  const shortPauseS = VOXT_LIVE_SHORT_PAUSE_MS / 1000;
  // The constructed mic lines: four live commits, three final lines.
  const liveLines = [
    { span: '00:02–00:03', text: 'hi' },
    { span: '00:04–00:05', text: 'everyone' },
    { span: '00:14–00:16', text: 'sounds good' },
    { span: '00:21–00:25', text: 'the next release is Friday' },
  ];
  const finalLines = [
    { span: '00:02–00:05', text: 'hi everyone' },
    { span: '00:14–00:16', text: 'sounds good' },
    { span: '00:21–00:25', text: 'the next release is Friday' },
  ];
  const partials = ['“the next”', '“the next release”', '“the next release is Friday”'];
  const echoMicStart = 21;
  const echoMicEnd = 25;
  const echoSysStart = 18;
  const echoSysEnd = 20;
  const echoAxisMin = 14;
  const echoAxisMax = 28;
  const echoAxisX0 = $derived(phone ? 30 : 100);
  const echoAxisX1 = $derived(phone ? 270 : 660);
  const echoX = (t: number) => echoAxisX0 + ((t - echoAxisMin) * (echoAxisX1 - echoAxisX0)) / (echoAxisMax - echoAxisMin);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="lf-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('ONE MEETING · LIVE, THEN FINAL', '一场会议 · 先直播，再终稿')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t('pass = one full read of the sound', '一遍 = 把声音完整读一次')}</text>
        {#if !phone}
          <rect x="160" y="70" width="400" height="42" rx="8" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 4" />
          <text x={W / 2} y="96" text-anchor="middle" class="detail">{t('live words ? · the final transcript ?', '直播的字 ？· 会后的终稿 ？')}</text>
          <rect x="60" y="128" width="600" height="12" rx="6" fill="var(--bg)" stroke="var(--line)" />
          <text x="60" y="122" class="tag">{t('the meeting records', '会议在录')}</text>
          <rect x="240" y="150" width="110" height="26" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="295" y="167" text-anchor="middle" class="detail">mic.wav</text>
          <rect x="370" y="150" width="130" height="26" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="435" y="167" text-anchor="middle" class="detail">system.wav</text>
          <text x="516" y="167" class="detail">{t('(Ch. 12)', '（第 12 章）')}</text>
          {#if phase >= 1}
            <rect x="20" y="200" width="680" height="100" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="40" y="228" class="label blue">{t('LIVE PASS · WHILE RECORDING', '直播那一遍 · 边录边认')}</text>
            <text x="40" y="254" class="mono" data-role="live-sentence">00:21 “the next release”</text>
            <text x="40" y="278" class="detail" data-role="live-causal">{t('live commits without later sound; saved lines do not change', '直播只看已到的声音就定稿；存下的行不再改')}</text>
            <text x="680" y="228" text-anchor="end" class="detail">{t('Ch. 4 Step 3 · streaming', '第 4 章第 3 步 · 流式')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="20" y="320" width="680" height="100" rx="10" fill="var(--bg)" stroke="var(--gen)" stroke-width="1.5" />
            <text x="40" y="348" class="label amber">{t('FINAL PASS · AFTER THE END', '会后那一遍 · 结束之后')}</text>
            <text x="40" y="374" class="detail">{t('re-reads both WAVs from the files', '把两个 WAV 从文件里再读一遍')}</text>
            <text x="40" y="398" class="mono" data-role="sentence">00:21 “the next release is Friday”</text>
            <text x="40" y="412" class="detail" data-role="final-causal">{t('hears the whole sentence; after the end, speech only', '听得到整句话；结束后读，只读人声')}</text>
            <text x="680" y="348" text-anchor="end" class="detail">{t('Ch. 4 Step 2 · file', '第 4 章第 2 步 · 文件型')}</text>
          {/if}
          {#if phase >= 3}
            <text x="28" y="452" class="pt">·</text>
            <text x="38" y="452" class="detail">{t('live answers now; the final pass writes the transcript that stays', '直播管现在看得到，会后那一遍写留下来的终稿')}</text>
            <text x="28" y="476" class="pt">·</text>
            <text x="38" y="476" class="detail">{t('this chapter: live (Step 2), then the final pass — replace, failure, echo (Steps 3–7)', '本章：直播（第 2 步），再会后那一遍——替换、失败、回声（第 3–7 步）')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/meeting/live.go, finalize.go.', '出处：internal/meeting/live.go、finalize.go。')}</text>
        {:else}
          <rect x="15" y="44" width="270" height="30" rx="8" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 4" />
          <text x={W / 2} y="63" text-anchor="middle" class="detail">{t('live words ? · final transcript ?', '直播的字 ？· 会后的终稿 ？')}</text>
          <text x="30" y="88" class="tag">{t('the meeting records', '会议在录')}</text>
          <rect x="30" y="94" width="240" height="8" rx="4" fill="var(--bg)" stroke="var(--line)" />
          <rect x="30" y="110" width="100" height="22" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="80" y="125" text-anchor="middle" class="detail">mic.wav</text>
          <rect x="140" y="110" width="120" height="22" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="200" y="125" text-anchor="middle" class="detail">system.wav</text>
          {#if phase >= 1}
            <rect x="15" y="136" width="270" height="70" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="30" y="152" class="label blue">{t('LIVE PASS · WHILE RECORDING', '直播那一遍 · 边录边认')}</text>
            <text x="30" y="169" class="mono" data-role="live-sentence">00:21 “the next release”</text>
            <text x="30" y="185" class="detail" data-role="live-causal">{t('live: no later sound; saved lines stay', '直播：没有后面的声音；存下不改')}</text>
            <text x="30" y="201" class="detail">{t('Ch. 4 Step 3 · streaming', '第 4 章第 3 步 · 流式')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="15" y="214" width="270" height="70" rx="10" fill="var(--bg)" stroke="var(--gen)" stroke-width="1.5" />
            <text x="30" y="230" class="label amber">{t('FINAL PASS · AFTER THE END', '会后那一遍 · 结束之后')}</text>
            <text x="30" y="247" class="mono" data-role="sentence">00:21 “the next release is Friday”</text>
            <text x="30" y="263" class="detail" data-role="final-causal">{t('final: whole sentence, after the end', '会后：整句话，结束后读')}</text>
            <text x="30" y="279" class="detail">{t('Ch. 4 Step 2 · file', '第 4 章第 2 步 · 文件型')}</text>
          {/if}
          {#if phase >= 3}
            <text x="20" y="302" class="pt">·</text>
            <text x="30" y="302" class="detail">{t('live: now · final: the transcript that stays', '直播管现在；会后那一遍写终稿')}</text>
            <text x="20" y="322" class="pt">·</text>
            <text x="30" y="322" class="detail">{t('live (Step 2) · final pass (Steps 3–7)', '直播（第 2 步）· 会后那一遍（第 3–7 步）')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: live.go, finalize.go.', '出处：live.go、finalize.go。')}</text>
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('LIVE · REWRITE, THEN COMMIT', '直播 · 先改写，再定稿')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t('commit = store a line heard so far', '定稿 = 把目前听到的一行存起来')}</text>
        {#if !phone}
          {#each [0, 1, 2, 3, 4, 5] as i}
            <rect x={246 + i * 40} y="76" width="18" height="18" rx="3" fill="var(--accent)" />
          {/each}
          <text x={W / 2} y="112" text-anchor="middle" class="detail">{t('PCM frames arrive (Ch. 3)', 'PCM 帧不断到达（第 3 章）')}</text>
          <rect x="60" y="136" width="600" height="74" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-dasharray="6 4" />
          <text x="80" y="162" class="label blue">{t('WORKING LINE', '工作行')}</text>
          {#if phase >= 1 && phase < 5}
            <text x={W / 2} y="192" text-anchor="middle" class="value" data-role="working-line">{partials[Math.min(phase - 1, 2)]}</text>
          {/if}
          {#if phase === 0}
            <text x={W / 2} y="192" text-anchor="middle" class="detail">{t('(empty · listening)', '（空 · 在听）')}</text>
          {/if}
          {#if phase >= 5}
            <text x={W / 2} y="192" text-anchor="middle" class="detail">{t('(empty again)', '（又空了）')}</text>
          {/if}
          {#if phase >= 4}
            <text x={W / 2} y="252" text-anchor="middle" class="cut">{t(`quiet ${shortPauseS} s`, `安静 ${shortPauseS} 秒`)}</text>
          {/if}
          <rect x="60" y="288" width="600" height="70" rx="10" fill={phase >= 5 ? 'var(--bg)' : 'none'} stroke={phase >= 5 ? 'var(--fg)' : 'var(--muted)'} stroke-dasharray={phase >= 5 ? 'none' : '6 4'} />
          <text x="80" y="314" class="label">{t('STORED', '已存')}</text>
          {#if phase >= 5}
            <text x={W / 2} y="340" text-anchor="middle" class="mono" data-role="stored-line">{liveLines[3].span} · {liveLines[3].text}</text>
          {/if}
          {#if phase >= 6}
            <text x="60" y="376" class="tag">{t('0 s', '0 秒')}</text>
            <text x="360" y="376" text-anchor="middle" class="tag">{t(`${VOXT_LIVE_LONG_PHRASE_S} s`, `${VOXT_LIVE_LONG_PHRASE_S} 秒`)}</text>
            <text x="660" y="376" text-anchor="end" class="tag">{t(`${VOXT_LIVE_SEGMENT_MAX_S} s · cut`, `${VOXT_LIVE_SEGMENT_MAX_S} 秒 · 切`)}</text>
            <line x1="60" y1="386" x2="660" y2="386" stroke="var(--line)" stroke-width="3" />
            <line x1="360" y1="380" x2="360" y2="392" stroke="var(--muted)" stroke-width="2" />
            <text x="210" y="408" text-anchor="middle" class="detail">{t(`line under ${VOXT_LIVE_LONG_PHRASE_S} s: ${quietMs} s quiet → commit`, `不到 ${VOXT_LIVE_LONG_PHRASE_S} 秒：安静 ${quietMs} 秒 → 定稿`)}</text>
            <text x="510" y="408" text-anchor="middle" class="detail">{t(`line ${VOXT_LIVE_LONG_PHRASE_S} s or more: ${shortPauseS} s quiet → commit`, `${VOXT_LIVE_LONG_PHRASE_S} 秒以上：安静 ${shortPauseS} 秒 → 定稿`)}</text>
          {/if}
          <rect x="20" y="422" width="680" height="86" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="32" y="440" class="label">{t('ROTATION', '轮换')}</text>
          <text x="22" y="458" class="pt">·</text>
          <text x="32" y="458" class="detail" data-role="rotation-age">{t(`10 min old, or sound keeps coming in but the working line hasn't changed for ${VOXT_LIVE_STALE_PARTIAL_S} s (or since it opened)`, `到 ${VOXT_LIVE_STREAM_MAX_MINUTES} 分钟，或声音还在进来、但工作行 ${VOXT_LIVE_STALE_PARTIAL_S} 秒没变（一次都没有就从开流算起）`)}</text>
          <text x="22" y="476" class="pt">·</text>
          <text x="32" y="476" class="detail" data-role="rotation-swap">{t('the old stream ends; a new one opens where it stopped, so no sound is lost', '旧流结束；在停下的地方开一条新的，声音不丢')}</text>
          <text x="22" y="494" class="pt">·</text>
          <text x="32" y="494" class="detail" data-role="rotation-retry">{t('the next audio push (new sound handed in) retries a failed open', '开新流失败，下一次音频 Push（把新声音交进来）会重试')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/meeting/live.go, committer.go.', '出处：internal/meeting/live.go、committer.go。')}</text>
        {:else}
          {#each [0, 1, 2, 3, 4] as i}
            <rect x={96 + i * 24} y="42" width="14" height="12" rx="3" fill="var(--accent)" />
          {/each}
          <text x={W / 2} y="66" text-anchor="middle" class="detail">{t('PCM frames arrive (Ch. 3)', 'PCM 帧不断到达（第 3 章）')}</text>
          <rect x="15" y="72" width="270" height="48" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-dasharray="6 4" />
          <text x="30" y="88" class="label blue">{t('WORKING LINE', '工作行')}</text>
          {#if phase >= 1 && phase < 5}
            <text x={W / 2} y="109" text-anchor="middle" class="value" data-role="working-line">{partials[Math.min(phase - 1, 2)]}</text>
          {/if}
          {#if phase === 0}
            <text x={W / 2} y="109" text-anchor="middle" class="detail">{t('(empty · listening)', '（空 · 在听）')}</text>
          {/if}
          {#if phase >= 5}
            <text x={W / 2} y="109" text-anchor="middle" class="detail">{t('(empty again)', '（又空了）')}</text>
          {/if}
          {#if phase >= 4}
            <text x={W / 2} y="130" text-anchor="middle" class="cut">{t(`quiet ${shortPauseS} s`, `安静 ${shortPauseS} 秒`)}</text>
          {/if}
          <rect x="15" y="138" width="270" height="52" rx="10" fill={phase >= 5 ? 'var(--bg)' : 'none'} stroke={phase >= 5 ? 'var(--fg)' : 'var(--muted)'} stroke-dasharray={phase >= 5 ? 'none' : '6 4'} />
          <text x="30" y="154" class="label">{t('STORED', '已存')}</text>
          {#if phase >= 5}
            <text x={W / 2} y="170" text-anchor="middle" class="mono" data-role="stored-line">{liveLines[3].span}</text>
            <text x={W / 2} y="185" text-anchor="middle" class="mono">{liveLines[3].text}</text>
          {/if}
          {#if phase >= 6}
            <text x="30" y="204" class="tag">{t('0 s', '0 秒')}</text>
            <text x="150" y="204" text-anchor="middle" class="tag">{t(`${VOXT_LIVE_LONG_PHRASE_S} s`, `${VOXT_LIVE_LONG_PHRASE_S} 秒`)}</text>
            <text x="270" y="204" text-anchor="end" class="tag">{t(`${VOXT_LIVE_SEGMENT_MAX_S} s · cut`, `${VOXT_LIVE_SEGMENT_MAX_S} 秒 · 切`)}</text>
            <line x1="30" y1="212" x2="270" y2="212" stroke="var(--line)" stroke-width="3" />
            <line x1="150" y1="206" x2="150" y2="218" stroke="var(--muted)" stroke-width="2" />
            <text x="90" y="230" text-anchor="middle" class="detail">{t(`under ${VOXT_LIVE_LONG_PHRASE_S} s: ${quietMs} s quiet`, `不到 ${VOXT_LIVE_LONG_PHRASE_S} 秒：安静 ${quietMs} 秒`)}</text>
            <text x="210" y="230" text-anchor="middle" class="detail">{t(`${VOXT_LIVE_LONG_PHRASE_S} s+: ${shortPauseS} s quiet`, `${VOXT_LIVE_LONG_PHRASE_S} 秒以上：安静 ${shortPauseS} 秒`)}</text>
          {/if}
          <rect x="8" y="240" width="284" height="94" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="20" y="256" class="label">{t('ROTATION', '轮换')}</text>
          <text x="12" y="272" class="pt">·</text>
          <text x="22" y="272" class="detail" data-role="rotation-age">{t(`${VOXT_LIVE_STREAM_MAX_MINUTES} min, or speech + no partial for ${VOXT_LIVE_STALE_PARTIAL_S} s`, `${VOXT_LIVE_STREAM_MAX_MINUTES} 分钟，或有声音但 ${VOXT_LIVE_STALE_PARTIAL_S} 秒没有新临时结果`)}</text>
          <text x="22" y="288" class="detail">{t('(count from stream open if none)', '（一次都没有就从开流算起）')}</text>
          <text x="12" y="304" class="pt">·</text>
          <text x="22" y="304" class="detail" data-role="rotation-swap">{t('old ends; new opens at the same sound', '旧流结束；新流从同一个声音接着开')}</text>
          <text x="12" y="320" class="pt">·</text>
          <text x="22" y="320" class="detail" data-role="rotation-retry">{t('failed open: the next audio push retries', '开新流失败：下一次音频 Push 重试')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: live.go, committer.go.', '出处：live.go、committer.go。')}</text>
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 22 : 27} text-anchor="middle" class="title">{t('THE FINAL PASS · ONE TRACK AT A TIME', '会后那一遍 · 一次一条音轨')}</text>
        <text x={W / 2} y={phone ? 40 : 50} text-anchor="middle" class="subtitle">{t("constructed case: mic's re-read fails first", '构造例：麦克风先重读失败')}</text>
        {#if !phone}
          <rect x="230" y="66" width="260" height="32" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x={W / 2} y="87" text-anchor="middle" class="label">{phase < 1 ? t('the meeting has ended', '会议已经结束') : phase < 3 ? t(`FINAL PASS · track 1 of ${VOXT_FINAL_PASS_TRACK_COUNT}`, `会后那一遍 · 第 1 条，共 ${VOXT_FINAL_PASS_TRACK_COUNT} 条`) : phase < 5 ? t(`FINAL PASS · track 2 of ${VOXT_FINAL_PASS_TRACK_COUNT}`, `会后那一遍 · 第 2 条，共 ${VOXT_FINAL_PASS_TRACK_COUNT} 条`) : t('write-back', '写回存档')}</text>
          <rect x="20" y="130" width="335" height="150" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width={phase === 1 ? 2.5 : 1.5} />
          <text x="40" y="154" class="label blue">mic.wav</text>
          {#if phase >= 1}
            {#each [0, 1, 2] as i}
              <rect data-role={`mic-chunk-${i + 1}`} x={40 + i * 100} y="166" width="84" height="30" rx="6" fill={phase >= 2 && i === 1 ? 'var(--eos-soft)' : 'var(--accent-soft)'} stroke={phase >= 2 && i === 1 ? 'var(--eos)' : 'var(--accent)'} />
              <text x={82 + i * 100} y="185" text-anchor="middle" class="detail">{phase >= 2 && i === 2 ? t('never ran', '不再跑') : phase >= 2 && i === 1 ? t('chunk 2 ✗', '第 2 块 ✗') : t(`chunk ${i + 1}`, `第 ${i + 1} 块`)}</text>
            {/each}
            <text x="40" y="222" class="detail">{t('read → find speech → chunks → transcribe', '读文件 → 找语音 → 切块 → 逐块认')}</text>
            {#if phase >= 2}
              <text x="40" y="256" class="mono" fill="var(--eos)" data-role="mic-error">{t('error kept · this track stops', '错误记下 · 这条停下')}</text>
            {/if}
          {/if}
          <text x="40" y="300" class="mono" fill="var(--muted)" data-role="mic-store">{t('mic store: live lines', '麦克风存档：直播行')}</text>
          <rect x="365" y="130" width="335" height="150" rx="10" fill="var(--bg)" stroke="var(--gen)" stroke-width={phase === 3 ? 2.5 : 1.5} />
          <text x="385" y="154" class="label amber">system.wav</text>
          {#if phase >= 3}
            {#each [0, 1, 2] as i}
              <rect data-role={`system-chunk-${i + 1}`} x={385 + i * 100} y="166" width="84" height="30" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x={427 + i * 100} y="185" text-anchor="middle" class="detail">{t(`chunk ${i + 1}`, `第 ${i + 1} 块`)}</text>
            {/each}
            <text x="385" y="222" class="detail">{t('read → find speech → chunks → transcribe', '读文件 → 找语音 → 切块 → 逐块认')}</text>
            {#if phase >= 4}
              <text x="385" y="256" class="mono" fill="var(--fg)" data-role="system-done">{t('done ✓ collected', '认完 ✓ 收进 done')}</text>
            {/if}
          {/if}
          <text x="385" y="300" class="mono" fill={phase >= 5 ? 'var(--fg)' : 'var(--muted)'} data-role="system-store">{phase >= 5 ? t('system store: final ✓ swapped', '系统存档：终稿 ✓ 已换') : t('system store: live lines', '系统存档：直播行')}</text>
          {#if phase >= 6}
            <text x="28" y="330" class="pt">·</text>
            <text x="38" y="330" class="detail" data-role="summary">{t('mic failed first; its error is kept', '麦克风先失败；错误记下')}</text>
            <text x="28" y="350" class="pt">·</text>
            <text x="38" y="350" class="detail" data-role="summary">{t('live = the draft you watch; final = the transcript that stays, from the WAV', '直播 = 你边看边出的草稿；终稿 = 从存下的 WAV 重读、留下来的那份')}</text>
            <text x="28" y="370" class="pt">·</text>
            <text x="38" y="370" class="detail" data-role="summary">{t('done = finished tracks; write-back swaps their lines after all reads', 'done = 认完的音轨；写回 = 全部读完后换掉它们的行')}</text>
            <text x="28" y="390" class="pt">·</text>
            <text x="38" y="390" class="detail" data-role="summary">{t('i = track order (mic 0, system 1), not a count; p = its read progress', 'i = 音轨顺序（麦克风 0、系统 1），不是计数；p = 它的读取进度')}</text>
            <text x={W / 2} y="414" text-anchor="middle" class="formula" data-role="summary-formula">{t('system starts at (1 + 0) ÷ 2 = 0.5 even though mic failed', '系统从 (1 + 0) ÷ 2 = 0.5 开始，即使麦克风失败')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: internal/meeting/finalize.go.', '出处：internal/meeting/finalize.go。')}</text>
        {:else}
          <rect x="15" y="52" width="270" height="56" rx="8" fill="var(--bg)" stroke="var(--accent)" stroke-width={phase === 1 ? 2.5 : 1.5} data-role="mic-row" />
          <text x="30" y="70" class="label blue">mic.wav</text>
          {#if phase >= 1}
            {#each [0, 1, 2] as i}
              <rect x={96 + i * 58} y="58" width="52" height="18" rx="5" fill={phase >= 2 && i === 1 ? 'var(--eos-soft)' : 'var(--accent-soft)'} stroke={phase >= 2 && i === 1 ? 'var(--eos)' : 'var(--accent)'} />
              <text x={122 + i * 58} y="71" text-anchor="middle" class="detail">{phase >= 2 && i === 2 ? t('never ran', '不再跑') : phase >= 2 && i === 1 ? t('chunk 2 ✗', '第 2 块 ✗') : t(`chunk ${i + 1}`, `第 ${i + 1} 块`)}</text>
            {/each}
            {#if phase >= 2}
              <text x="30" y="98" class="mono" fill="var(--eos)" data-role="mic-error">{t('error kept · this track stops', '错误记下 · 这条停下')}</text>
            {/if}
          {/if}
          <text x="30" y="120" class="mono" fill="var(--muted)">{t('mic store: live lines', '麦克风存档：直播行')}</text>
          <rect x="15" y="124" width="270" height="56" rx="8" fill="var(--bg)" stroke="var(--gen)" stroke-width={phase === 3 ? 2.5 : 1.5} data-role="system-row" />
          <text x="30" y="142" class="label amber">system.wav</text>
          {#if phase >= 3}
            {#each [0, 1, 2] as i}
              <rect x={96 + i * 58} y="130" width="52" height="18" rx="5" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x={122 + i * 58} y="143" text-anchor="middle" class="detail">{t(`chunk ${i + 1}`, `第 ${i + 1} 块`)}</text>
            {/each}
            {#if phase >= 4}
              <text x="30" y="170" class="mono" fill="var(--fg)" data-role="system-done">{t('done ✓ collected', '认完 ✓ 收进 done')}</text>
            {/if}
          {/if}
          <text x="30" y="192" class="mono" fill={phase >= 5 ? 'var(--fg)' : 'var(--muted)'} data-role="system-store">{phase >= 5 ? t('system store: final ✓ swapped', '系统存档：终稿 ✓ 已换') : t('system store: live lines', '系统存档：直播行')}</text>
          {#if phase >= 6}
            <text x="20" y="210" class="pt">·</text>
            <text x="30" y="210" class="detail" data-role="summary">{t('mic failed first; its error is kept', '麦克风先失败；错误记下')}</text>
            <text x="20" y="228" class="pt">·</text>
            <text x="30" y="228" class="detail" data-role="summary">{t('live = draft you watch; final = what stays', '直播 = 给你看的草稿；终稿 = 留下的')}</text>
            <text x="20" y="246" class="pt">·</text>
            <text x="30" y="246" class="detail" data-role="summary">{t('done = finished; write-back after all reads', 'done = 认完；写回 = 全读完换行')}</text>
            <text x="20" y="264" class="pt">·</text>
            <text x="30" y="264" class="detail" data-role="summary">{t('i = order (mic 0, system 1);', 'i = 顺序（麦克风 0、系统 1）；')}</text>
            <text x="30" y="282" class="detail" data-role="summary">{t('p = read progress', 'p = 读取进度')}</text>
            <text x={W / 2} y="306" text-anchor="middle" class="formula" data-role="summary-formula">{t('system: (1 + 0) ÷ 2 = 0.5 though mic failed', '系统：(1 + 0) ÷ 2 = 0.5，即使麦克风失败')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: finalize.go.', '出处：finalize.go。')}</text>
        {/if}
      {:else if step === 3}
        <text x={W / 2} y={phone ? 18 : 27} text-anchor="middle" class="title">{t('HOW THE WAV IS CUT', 'WAV 怎样切成块')}</text>
        <text x={W / 2} y={phone ? 32 : 50} text-anchor="middle" class="subtitle">{phone ? t('wait per request; join close runs', '每个请求等一次；并挨得近的语音') : t('join close speech, then cut long runs', '先并挨得近的语音，再切长段')}</text>
        {#if !phone}
          <rect x="20" y="72" width="680" height="180" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="40" y="96" class="label">{phase < 3 ? t('EXAMPLE A · TWO SPEECH RUNS', '例 A · 两段语音') : t('EXAMPLE B · ONE 60 s WAV', '例 B · 一段 60 秒语音')}</text>
          <text x="40" y="118" class="detail" data-role="cost">{t('each request waits for its answer, not for more speech', '每个请求等的是自己的结果，不是等更多语音')}</text>
          {#if phase === 1}
            <text x="680" y="96" text-anchor="end" class="detail" data-role="join-summary">{t('2 requests · 2 waits', '2 个请求 · 等 2 次')}</text>
          {:else if phase === 2}
            <text x="680" y="96" text-anchor="end" class="detail" data-role="join-summary">{t('1 request · 1 wait', '1 个请求 · 等 1 次')}</text>
          {:else if phase === 3}
            <text x="680" y="96" text-anchor="end" class="detail" data-role="join-summary">{t('B: 1 request · 1 wait', 'B：1 个请求 · 等 1 次')}</text>
          {:else if phase >= 4}
            <text x="680" y="96" text-anchor="end" class="detail" data-role="join-summary">{t('B: 2 requests · 2 waits', 'B：2 个请求 · 等 2 次')}</text>
          {/if}
          {#if phase < 3}
            <rect data-role="speech-run" x="60" y="140" width="300" height="30" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="210" y="159" text-anchor="middle" class="detail">{t('speech 0–8 s', '语音 0–8 秒')}</text>
            <rect data-role="speech-run" x="380" y="140" width="280" height="30" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="520" y="159" text-anchor="middle" class="detail">{t('speech 8.5–16 s', '语音 8.5–16 秒')}</text>
            <text x="370" y="132" text-anchor="middle" class="tag">{t('8.5 − 8 = 0.5 s = 500 ms ≤ 850 ms', '8.5 − 8 = 0.5 秒 = 500 毫秒 ≤ 850 毫秒')}</text>
            {#if phase === 1}
              <rect data-role="join-request" x="60" y="180" width="300" height="26" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <rect data-role="join-wait" x="68" y="186" width="46" height="14" rx="7" fill="var(--bg)" stroke="var(--muted)" />
              <text x="91" y="197" text-anchor="middle" class="tag">{t('wait', '等')}</text>
              <rect data-role="join-request" x="380" y="180" width="280" height="26" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <rect data-role="join-wait" x="388" y="186" width="46" height="14" rx="7" fill="var(--bg)" stroke="var(--muted)" />
              <text x="411" y="197" text-anchor="middle" class="tag">{t('wait', '等')}</text>
            {:else if phase >= 2}
              <rect data-role="join-request" x="60" y="180" width="600" height="26" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <rect data-role="join-wait" x="68" y="186" width="46" height="14" rx="7" fill="var(--bg)" stroke="var(--muted)" />
              <text x="91" y="197" text-anchor="middle" class="tag">{t('wait', '等')}</text>
            {/if}
            <line x1="60" y1="220" x2="660" y2="220" stroke="var(--line)" stroke-width="3" />
            <text x="60" y="236" class="tag">{t('0 s', '0 秒')}</text>
            <text x="660" y="236" text-anchor="end" class="tag">{t('16 s', '16 秒')}</text>
          {:else}
            <line x1="60" y1="220" x2="660" y2="220" stroke="var(--line)" stroke-width="3" />
            <text x="60" y="236" class="tag">{t('0 s', '0 秒')}</text>
            <text x="660" y="236" text-anchor="end" class="tag">{t('60 s', '60 秒')}</text>
            {#if phase === 3}
              <rect data-role="plan-chunk" x="60" y="140" width="600" height="52" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text data-role="plan-cap" x="360" y="172" text-anchor="middle" class="detail">{t(`one chunk · ≤ ${VOXT_CHUNK_MAX_S} s`, `一块 · ≤ ${VOXT_CHUNK_MAX_S} 秒`)}</text>
              <text x={W / 2} y="258" text-anchor="middle" class="detail" data-role="cap-note">{t(`${VOXT_CHUNK_MAX_S} s is the default limit; the remote server can allow less`, `${VOXT_CHUNK_MAX_S} 秒是默认上限；远端服务器可以只允许更短`)}</text>
            {:else}
              <rect data-role="plan-chunk" x="60" y="140" width="400" height="52" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="260" y="172" text-anchor="middle" class="detail">{t(`0–${remoteChunkCapS} s`, `0–${remoteChunkCapS} 秒`)}</text>
              <rect data-role="plan-chunk" x="450" y="140" width="210" height="52" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="555" y="172" text-anchor="middle" class="detail">{t(`${remoteChunkCapS - 1}–${VOXT_CHUNK_MAX_S} s`, `${remoteChunkCapS - 1}–${VOXT_CHUNK_MAX_S} 秒`)}</text>
              <text x={W / 2} y="258" text-anchor="middle" class="detail" data-role="cap-note">{t(`remote ${remoteChunkCapS} s → min(${VOXT_CHUNK_MAX_S} s, ${remoteChunkCapS} s) = ${remoteChunkCapS} s; hard cut → ${remoteChunkCapS - 1}–${VOXT_CHUNK_MAX_S} s; 2 chunks = 2 requests / 2 waits`, `远端只允许 ${remoteChunkCapS} 秒 → min(${VOXT_CHUNK_MAX_S} 秒, ${remoteChunkCapS} 秒) = ${remoteChunkCapS} 秒；硬切 → ${remoteChunkCapS - 1}–${VOXT_CHUNK_MAX_S} 秒；2 块 = 2 个请求 / 等 2 次`)}</text>
            {/if}
          {/if}
          {#if phase >= 3}
            <text x="40" y="210" class="detail" data-role="example-a-recap">{t('A: 0–8 s, 8.5–16 s · 2 requests / 2 waits → 1 request / 1 wait', 'A：0–8 秒、8.5–16 秒 · 2 个请求 / 等 2 次 → 1 个请求 / 等 1 次')}</text>
          {/if}

          <rect x="20" y="276" width="680" height="140" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="40" y="300" class="label">{t('ONE CHUNK IN SAMPLES · half-open [start, end)', '一块的样本数 · 半开区间 [start, end)')}</text>
          {#if phase >= 5}
            <line x1="60" y1="370" x2="660" y2="370" stroke="var(--line)" stroke-width="3" />
            {#each [0, 100, 160, 200] as v}
              <line x1={60 + v * 3} y1="364" x2={60 + v * 3} y2="376" stroke="var(--muted)" stroke-width="2" />
              <text x={60 + v * 3} y="388" text-anchor="middle" class="tag">{v}</text>
            {/each}
            <rect data-role="zoom-chunk" x="360" y="332" width="180" height="26" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="450" y="350" text-anchor="middle" class="detail">[{chunkStartSample}, {chunkEndSample})</text>
            <text data-role="half-open" x={W / 2} y="408" text-anchor="middle" class="detail">{t(`samples ${chunkStartSample}–${chunkEndSample - 1}; ${chunkEndSample} is not in this chunk`, `样本 ${chunkStartSample}–${chunkEndSample - 1}；${chunkEndSample} 不属于这一块`)}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Extra 120 ms each end and the 1.24 s hard-cut overlap are not drawn; the deep dive has the arithmetic.', '两端各多 120 毫秒、硬切重叠 1.24 秒没有画出来，算式在深入讲解里。')}</text>
        {:else}
          <rect x="8" y="44" width="284" height="162" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="20" y="60" class="label">{phase < 3 ? t('EXAMPLE A · TWO RUNS', '例 A · 两段语音') : t('EXAMPLE B · ONE 60 s WAV', '例 B · 一段 60 秒语音')}</text>
          {#if phase === 1}
            <text x="280" y="74" text-anchor="end" class="detail" data-role="join-summary">{t('2 requests · 2 waits', '2 个请求 · 等 2 次')}</text>
          {:else if phase === 2}
            <text x="280" y="74" text-anchor="end" class="detail" data-role="join-summary">{t('1 request · 1 wait', '1 个请求 · 等 1 次')}</text>
          {:else if phase === 3}
            <text x="280" y="74" text-anchor="end" class="detail" data-role="join-summary">{t('B: 1 request · 1 wait', 'B：1 个请求 · 等 1 次')}</text>
          {:else if phase >= 4}
            <text x="280" y="74" text-anchor="end" class="detail" data-role="join-summary">{t('B: 2 requests · 2 waits', 'B：2 个请求 · 等 2 次')}</text>
          {/if}
          {#if phase < 3}
            <rect data-role="speech-run" x="20" y="84" width="130" height="22" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="85" y="99" text-anchor="middle" class="detail">{t('speech 0–8 s', '语音 0–8 秒')}</text>
            <rect data-role="speech-run" x="158" y="84" width="122" height="22" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="219" y="99" text-anchor="middle" class="detail">{t('speech 8.5–16 s', '语音 8.5–16 秒')}</text>
            <text x="154" y="114" text-anchor="middle" class="tag">{t('8.5 − 8 = 0.5 s = 500 ms ≤ 850 ms', '8.5 − 8 = 0.5 秒 = 500 毫秒 ≤ 850 毫秒')}</text>
            {#if phase === 1}
              <rect data-role="join-request" x="20" y="120" width="130" height="22" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <rect data-role="join-wait" x="25" y="125" width="34" height="12" rx="6" fill="var(--bg)" stroke="var(--muted)" />
              <text x="42" y="134" text-anchor="middle" class="tag">{t('wait', '等')}</text>
              <rect data-role="join-request" x="158" y="120" width="122" height="22" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <rect data-role="join-wait" x="163" y="125" width="34" height="12" rx="6" fill="var(--bg)" stroke="var(--muted)" />
              <text x="180" y="134" text-anchor="middle" class="tag">{t('wait', '等')}</text>
            {:else if phase >= 2}
              <rect data-role="join-request" x="20" y="120" width="260" height="22" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <rect data-role="join-wait" x="25" y="125" width="34" height="12" rx="6" fill="var(--bg)" stroke="var(--muted)" />
              <text x="42" y="134" text-anchor="middle" class="tag">{t('wait', '等')}</text>
            {/if}
            <line x1="20" y1="158" x2="280" y2="158" stroke="var(--line)" stroke-width="3" />
            <text x="20" y="172" class="tag">{t('0 s', '0 秒')}</text>
            <text x="280" y="172" text-anchor="end" class="tag">{t('16 s', '16 秒')}</text>
          {:else}
            <text x="20" y="120" class="detail" data-role="example-a-recap">{t('A: 0–8, 8.5–16 s', 'A：0–8、8.5–16 秒')}</text>
            <text x="20" y="136" class="detail" data-role="example-a-recap">{t('2 req/2 waits → 1 req/1 wait', '2 个请求/等 2 次 → 1 个请求/等 1 次')}</text>
            <line x1="20" y1="152" x2="280" y2="152" stroke="var(--line)" stroke-width="3" />
            <text x="20" y="166" class="tag">{t('0 s', '0 秒')}</text>
            <text x="280" y="166" text-anchor="end" class="tag">{t('60 s', '60 秒')}</text>
            {#if phase === 3}
              <rect data-role="plan-chunk" x="20" y="82" width="260" height="28" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text data-role="plan-cap" x="150" y="101" text-anchor="middle" class="detail">{t(`one chunk · ≤ ${VOXT_CHUNK_MAX_S} s`, `一块 · ≤ ${VOXT_CHUNK_MAX_S} 秒`)}</text>
              <text x={W / 2} y="190" text-anchor="middle" class="detail" data-role="cap-note">{t(`${VOXT_CHUNK_MAX_S} s default; remote can allow less`, `${VOXT_CHUNK_MAX_S} 秒默认；远端可以更短`)}</text>
            {:else}
              <rect data-role="plan-chunk" x="20" y="82" width="173" height="28" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="106" y="101" text-anchor="middle" class="detail">{t(`0–${remoteChunkCapS} s`, `0–${remoteChunkCapS} 秒`)}</text>
              <rect data-role="plan-chunk" x="189" y="82" width="91" height="28" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="234" y="101" text-anchor="middle" class="detail">{t(`${remoteChunkCapS - 1}–${VOXT_CHUNK_MAX_S} s`, `${remoteChunkCapS - 1}–${VOXT_CHUNK_MAX_S} 秒`)}</text>
              <text x={W / 2} y="182" text-anchor="middle" class="detail" data-role="cap-note">{t(`remote: min(${VOXT_CHUNK_MAX_S}, ${remoteChunkCapS}) = ${remoteChunkCapS} s; hard cut → ${remoteChunkCapS - 1}–${VOXT_CHUNK_MAX_S} s`, `远端：min(${VOXT_CHUNK_MAX_S}, ${remoteChunkCapS}) = ${remoteChunkCapS} 秒；硬切 → ${remoteChunkCapS - 1}–${VOXT_CHUNK_MAX_S} 秒`)}</text>
              <text x={W / 2} y="198" text-anchor="middle" class="detail">{t(`B: 2 chunks = 2 requests / 2 waits`, `B：2 块 = 2 个请求 / 等 2 次`)}</text>
            {/if}
          {/if}

          <rect x="8" y="212" width="284" height="96" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="20" y="228" class="label">{t('ONE CHUNK IN SAMPLES', '一块的样本数')}</text>
          {#if phase >= 5}
            <line x1="20" y1="266" x2="280" y2="266" stroke="var(--line)" stroke-width="3" />
            {#each [0, 100, 160, 200] as v}
              <line x1={20 + v * 1.3} y1="260" x2={20 + v * 1.3} y2="272" stroke="var(--muted)" stroke-width="2" />
              <text x={20 + v * 1.3} y="282" text-anchor="middle" class="tag">{v}</text>
            {/each}
            <rect data-role="zoom-chunk" x="150" y="240" width="78" height="20" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="189" y="254" text-anchor="middle" class="detail">[{chunkStartSample}, {chunkEndSample})</text>
            <text data-role="half-open" x={W / 2} y="298" text-anchor="middle" class="detail">{t(`samples ${chunkStartSample}–${chunkEndSample - 1}; ${chunkEndSample} not in this chunk`, `样本 ${chunkStartSample}–${chunkEndSample - 1}；${chunkEndSample} 不属于这一块`)}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('120 ms ends + 1.24 s overlap: see the deep dive.', '两端各多 120 毫秒、硬切重叠 1.24 秒，见深入讲解。')}</text>
        {/if}
      {:else if step === 4}
        <text x={W / 2} y={phone ? 18 : 27} text-anchor="middle" class="title">{t('REPLACE · NOT APPEND', '整组换掉 · 不是往后加')}</text>
        <text x={W / 2} y={phone ? 32 : 50} text-anchor="middle" class="subtitle">{phone ? t('the chunks become final lines; the store swaps', '块认成终稿行，再换掉存档') : t("the re-read's chunks become final lines; the store swaps", '重读的块认成终稿行，再换掉存档')}</text>
        {#if !phone}
          <rect data-role="before" x="20" y="80" width="300" height="150" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--muted)' : 'var(--accent)'} stroke-dasharray={phase >= 2 ? '6 4' : 'none'} />
          <text x="40" y="104" class="label">{t('BEFORE · the store', '之前 · 存档')}</text>
          {#each liveLines as line, i}
            <text x="40" y={136 + i * 26} class="mono" opacity={phase >= 2 ? 0.45 : 1}>{line.span} · {line.text}</text>
          {/each}
          <rect data-role="after" x="400" y="80" width="300" height="150" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--fg)' : 'var(--muted)'} stroke-dasharray={phase >= 2 ? 'none' : '6 4'} />
          <text x="420" y="104" class="label">{t('AFTER · the store', '之后 · 存档')}</text>
          {#if phase >= 2}
            {#each finalLines as line, i}
              <text x="420" y={136 + i * 26} class="mono">{line.span} · {line.text}</text>
            {/each}
            <text x="420" y="214" class="detail">{t(`${VOXT_FINAL_LINE_COUNT} lines from the chunks`, `这些块认出的 ${VOXT_FINAL_LINE_COUNT} 行`)}</text>
            <text x={W / 2} y="74" text-anchor="middle" class="label">{t('REPLACE · delete, then insert', '替换 · 先删，再插')}</text>
            <line x1="322" y1="155" x2="398" y2="155" stroke="var(--muted)" stroke-width="2" marker-end="url(#lf-arrow)" />
          {:else}
            <text x="420" y="160" class="detail">{t('waiting for the chunks', '等这些块认出来')}</text>
          {/if}

          <rect x="20" y="272" width="680" height="70" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="40" y="294" class="label">{t('THE CHUNKS · a separate constructed track', '这些块 · 另一条构造音轨')}</text>
          {#if phase >= 1}
            <rect x="40" y="306" width="80" height="22" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <rect x="130" y="306" width="80" height="22" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <rect x="220" y="306" width="80" height="22" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="60" y="321" text-anchor="middle" class="tag">1</text>
            <text x="150" y="321" text-anchor="middle" class="tag">2</text>
            <text x="240" y="321" text-anchor="middle" class="tag">3</text>
            <line data-role="feed" x1="310" y1="317" x2="470" y2="236" stroke="var(--muted)" stroke-width="2" marker-end="url(#lf-arrow)" />
          {/if}
          {#if phase >= 3}
            <text data-role="count" x={W / 2} y="380" text-anchor="middle" class="cut">{VOXT_LIVE_LINE_COUNT} {t('lines out', '行出')} · {VOXT_FINAL_LINE_COUNT} {t('lines in', '行进')}</text>
            <text data-role="empty" x={W / 2} y="404" text-anchor="middle" class="detail">{t('a track with audio but no words re-reads to an empty set; its live lines go too', '有声音但没认出一个字的音轨会换成空集合，它的直播行也一起走')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: ReplaceSegments; empty set: finalize.go:167-168.', '出处：ReplaceSegments；空集合：finalize.go:167-168。')}</text>
        {:else}
          <rect data-role="before" x="8" y="40" width="284" height="84" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--muted)' : 'var(--accent)'} stroke-dasharray={phase >= 2 ? '6 4' : 'none'} />
          <text x="20" y="56" class="label">{t('BEFORE · the store', '之前 · 存档')}</text>
          {#each liveLines as line, i}
            <text x="20" y={72 + i * 14} class="mono" opacity={phase >= 2 ? 0.45 : 1}>{line.text}</text>
          {/each}
          {#if phase >= 2}
            <text x={W / 2} y="133" text-anchor="middle" class="label">{t('↓ REPLACE · delete, then insert', '↓ 替换 · 先删，再插')}</text>
          {/if}
          <rect data-role="after" x="8" y="138" width="284" height="84" rx="10" fill="var(--bg)" stroke={phase >= 2 ? 'var(--fg)' : 'var(--muted)'} stroke-dasharray={phase >= 2 ? 'none' : '6 4'} />
          <text x="20" y="154" class="label">{t('AFTER · the store', '之后 · 存档')}</text>
          {#if phase >= 2}
            {#each finalLines as line, i}
              <text x="20" y={170 + i * 14} class="mono">{line.text}</text>
            {/each}
            <text x="20" y="214" class="detail">{t(`${VOXT_FINAL_LINE_COUNT} lines from the chunks`, `这些块认出的 ${VOXT_FINAL_LINE_COUNT} 行`)}</text>
          {:else}
            <text x="20" y="170" class="detail">{t('waiting for the chunks', '等这些块认出来')}</text>
          {/if}
          {#if phase >= 3}
            <text data-role="count" x={W / 2} y="240" text-anchor="middle" class="cut">{VOXT_LIVE_LINE_COUNT} {t('out', '出')} · {VOXT_FINAL_LINE_COUNT} {t('in', '进')}</text>
            <text data-role="empty" x={W / 2} y="258" text-anchor="middle" class="detail">{t('no words → an empty set; its live lines go too', '没字 → 空集合，直播行也一起走')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: ReplaceSegments; empty set: finalize.go.', '出处：ReplaceSegments；空集合：finalize.go。')}</text>
        {/if}
      {:else if step === 5}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('A FAILED RE-READ KEEPS THE LIVE LINES', '重读失败 · 直播行留下')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t('constructed case: system fails mid-track', '构造例：系统音轨中途失败')}</text>
        {#if !phone}
          <rect x="20" y="90" width="335" height="130" rx="10" fill="var(--bg)" stroke="var(--gen)" />
          <text x="40" y="116" class="label amber">{t('SYSTEM TRACK · re-reading', '系统音轨 · 正在重读')}</text>
          {#if phase >= 1}
            <rect x="40" y="136" width="90" height="32" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="85" y="157" text-anchor="middle" class="detail">{t('chunk 1 ✓', '第 1 块 ✓')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="140" y="136" width="90" height="32" rx="6" fill="var(--eos-soft)" stroke="var(--eos)" />
            <text x="185" y="157" text-anchor="middle" class="detail">{t('chunk 2 ✗', '第 2 块 ✗')}</text>
            <rect x="240" y="136" width="90" height="32" rx="6" fill="none" stroke="var(--muted)" stroke-dasharray="4 3" />
            <text x="285" y="157" text-anchor="middle" class="detail">{t('never ran', '不再跑')}</text>
          {/if}
          {#if phase >= 2}
            <text x="40" y="200" class="detail">{t('the pass stops mid-track', '这一遍停在半路')}</text>
          {/if}
          <rect x="365" y="90" width="335" height="130" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="385" y="116" class="label">{t('THE STORE', '存档')}</text>
          <text x="385" y="146" class="mono">mic · {t('final lines', '终稿行')} ✓</text>
          <text x="385" y="176" class="mono">system · {phase >= 3 ? t('live lines · kept', '直播行 · 留下') : t('live lines', '直播行')}</text>
          {#if phase >= 3}
            <rect x="230" y="250" width="260" height="40" rx="9" fill="var(--eos-soft)" stroke="var(--eos)" />
            <text x={W / 2} y="275" text-anchor="middle" class="label">{t('meeting: INTERRUPTED', '会议：中断')}</text>
          {/if}
          {#if phase >= 3}
            <text x="28" y="330" class="pt">·</text>
            <text x="38" y="330" class="detail">{t('the mic track was replaced first, so it keeps its final lines', '麦克风音轨先认完，所以它留下终稿行')}</text>
            <text x="28" y="354" class="pt">·</text>
            <text x="38" y="354" class="detail">{t('the failed track keeps its live lines — nothing is lost', '失败的音轨留下直播行——什么都没丢')}</text>
          {/if}
          {#if phase >= 4}
            <text x="28" y="404" class="pt">·</text>
            <text x="38" y="404" class="detail">{t(`the recording waits ${VOXT_MEETING_FAILED_KEEP_DAYS} days for a reprocess (Ch. 12 Step 6's clock)`, `录音留 ${VOXT_MEETING_FAILED_KEEP_DAYS} 天等重跑（第 12 章第 6 步的钟）`)}</text>
            <text x="28" y="428" class="pt">·</text>
            <text x="38" y="428" class="detail">{t('a meeting that kept no recording cannot be reprocessed — its transcript stays', '没留下录音的会议不能再跑——终稿保持原样')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/meeting/finalize.go, manager_finalize.go.', '出处：internal/meeting/finalize.go、manager_finalize.go。')}</text>
        {:else}
          <rect x="15" y="64" width="270" height="120" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="88" class="label">{t('THE STORE', '存档')}</text>
          <text x="30" y="116" class="mono">mic · {t('final lines', '终稿行')} ✓</text>
          <text x="30" y="144" class="mono">system · {phase >= 3 ? t('live lines · kept', '直播行 · 留下') : t('live lines', '直播行')}</text>
          <rect x="15" y="200" width="270" height="130" rx="10" fill="var(--bg)" stroke="var(--gen)" />
          <text x="30" y="224" class="label amber">{t('SYSTEM TRACK · re-reading', '系统音轨 · 正在重读')}</text>
          {#if phase >= 1}
            <rect x="30" y="242" width="72" height="30" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="66" y="262" text-anchor="middle" class="detail">{t('chunk 1 ✓', '第 1 块 ✓')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="114" y="242" width="72" height="30" rx="6" fill="var(--eos-soft)" stroke="var(--eos)" />
            <text x="150" y="262" text-anchor="middle" class="detail">{t('chunk 2 ✗', '第 2 块 ✗')}</text>
            <rect x="198" y="242" width="72" height="30" rx="6" fill="none" stroke="var(--muted)" stroke-dasharray="4 3" />
            <text x="234" y="262" text-anchor="middle" class="detail">{t('never ran', '不再跑')}</text>
            <text x="30" y="306" class="detail">{t('the pass stops mid-track', '这一遍停在半路')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="45" y="346" width="210" height="38" rx="9" fill="var(--eos-soft)" stroke="var(--eos)" />
            <text x={W / 2} y="370" text-anchor="middle" class="label">{t('meeting: INTERRUPTED', '会议：中断')}</text>
            <text x="20" y="420" class="pt">·</text>
            <text x="30" y="420" class="detail">{t('the mic track was replaced first,', '麦克风音轨先认完，')}</text>
            <text x="30" y="440" class="detail">{t('so it keeps its final lines', '所以它留下终稿行')}</text>
            <text x="20" y="466" class="pt">·</text>
            <text x="30" y="466" class="detail">{t('the failed track keeps its live lines', '失败的音轨留下直播行')}</text>
          {/if}
          {#if phase >= 4}
            <text x="20" y="530" class="pt">·</text>
            <text x="30" y="530" class="detail">{t(`the recording waits ${VOXT_MEETING_FAILED_KEEP_DAYS} days`, `录音留 ${VOXT_MEETING_FAILED_KEEP_DAYS} 天等重跑`)}</text>
            <text x="30" y="550" class="detail">{t("for a reprocess (Ch. 12 Step 6's clock)", '（第 12 章第 6 步的钟）')}</text>
            <text x="20" y="576" class="pt">·</text>
            <text x="30" y="576" class="detail">{t('no recording kept → no reprocess;', '没留下录音 → 不能再跑；')}</text>
            <text x="30" y="596" class="detail">{t('the transcript stays', '终稿保持原样')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: finalize.go, manager_finalize.go.', '出处：finalize.go、manager_finalize.go。')}</text>
        {/if}
      {:else if step === 6}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('THE MIC HEARD THE SPEAKERS TOO', '麦克风也听到了喇叭')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t("echo = the speakers' words in your mic track", '回声 = 喇叭的话进了你的麦克风音轨')}</text>
        {#if !phone}
          <rect x="20" y="70" width="680" height="64" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="40" y="94" class="label amber">{t('SYSTEM TRACK', '系统音轨')}</text>
          <text x="40" y="120" class="mono">00:18–00:20 · we should ship</text>
          <rect x="20" y="146" width="680" height="100" rx="10" fill="var(--bg)" stroke="var(--accent)" />
          <text x="40" y="170" class="label blue">{t('MIC TRACK', '麦克风音轨')}</text>
          <text x="680" y="170" text-anchor="end" class="detail">{t(`mic line 21–25 s · both ends out ${VOXT_ECHO_SLACK_S} s → 19–27 s`, `麦克风行 21–25 秒 · 两端各外移 ${VOXT_ECHO_SLACK_S} 秒 → 19–27 秒`)}</text>
          <text x="40" y="196" class="mono">00:14–00:16 · sounds good</text>
          <text x="40" y="222" class="mono" opacity={phase >= 2 ? 0.45 : 1}>00:21–00:25 · we should ship Friday</text>
          {#if phase >= 2}
            <line x1="40" y1="218" x2="330" y2="218" stroke="var(--eos)" stroke-width="2" />
            <text x="680" y="222" text-anchor="end" class="label" fill="var(--eos)">{t('ECHO · dropped whole', '回声 · 整行删掉')}</text>
          {/if}
          {#if phase >= 1}
            <rect x="20" y="258" width="680" height="180" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="40" y="282" class="label">{t('THE WINDOW · [19, 27] s', '时间窗口 · [19, 27] 秒')}</text>
            <text x="40" y="302" class="detail">{t('mic line [21, 25] s; window [19, 27] s', '麦克风行 [21, 25] 秒；窗口 [19, 27] 秒')}</text>
            <text x="40" y="318" class="detail">{t('(both ends out 2 s) · bars: system line (amber), mic line (blue)', '（两端各外移 2 秒） · 两条：系统行（黄），麦克风行（蓝）')}</text>
            <line data-role="echo-window" x1={echoX(19)} y1="330" x2={echoX(27)} y2="330" stroke="var(--fg)" stroke-width="2" stroke-dasharray="6 4" />
            <line x1={echoX(19)} y1="324" x2={echoX(19)} y2="336" stroke="var(--fg)" stroke-width="2" />
            <line x1={echoX(27)} y1="324" x2={echoX(27)} y2="336" stroke="var(--fg)" stroke-width="2" />
            <rect data-role="system-span" x={echoX(18)} y="342" width={echoX(20) - echoX(18)} height="24" rx="5" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x={(echoX(18) + echoX(20)) / 2} y="358" text-anchor="middle" class="detail">18–20</text>
            <rect data-role="mic-span" x={echoX(21)} y="342" width={echoX(25) - echoX(21)} height="24" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={(echoX(21) + echoX(25)) / 2} y="358" text-anchor="middle" class="detail">21–25</text>
            <line data-role="window-edge" x1={echoX(19)} y1="336" x2={echoX(19)} y2="372" stroke="var(--fg)" stroke-width="1.5" />
            <line x1={echoX(14)} y1="376" x2={echoX(28)} y2="376" stroke="var(--line)" stroke-width="2" />
            {#each [19, 21, 25, 27] as tk}
              <line x1={echoX(tk)} y1="372" x2={echoX(tk)} y2="380" stroke="var(--muted)" stroke-width="1.5" />
              <text x={echoX(tk)} y="394" text-anchor="middle" class="tag">{tk}</text>
            {/each}
            <text x="40" y="412" class="detail" data-role="window-predicate">{t(`20 ≥ 21−2 = 19 ✓   18 ≤ 25+2 = 27 ✓`, `20 ≥ 21−2 = 19 ✓   18 ≤ 25+2 = 27 ✓`)}</text>
            <text x="40" y="428" class="detail">{t('→ the 18–20 s system line counts; inside [21,25] alone: 18 < 21 → skipped', '→ 18–20 秒系统行算进来；只看 [21,25]：18 < 21 → 会漏掉')}</text>
          {/if}
          {#if phase >= 2}
            <text x={W / 2} y="458" text-anchor="middle" class="formula">{t(`3 of 4 mic words in the shared run ≥ ${VOXT_ECHO_SHARE_PERCENT}% → echo`, `4 个麦克风词里 3 个在共享串 ≥ ${VOXT_ECHO_SHARE_PERCENT}% → 回声`)}</text>
            <text x={W / 2} y="478" text-anchor="middle" class="detail">{t('shared run "we should ship" (3 words); the mic line has 4 words', '共享串 "we should ship"（3 个词）；麦克风行有 4 个词')}</text>
          {/if}
          {#if phase >= 3}
            <text x="28" y="506" class="pt">·</text>
            <text x="38" y="506" class="detail">{t(`the check: ${VOXT_ECHO_RUN_WORDS} words in a row, at least half the mic line`, `检查：连续 ${VOXT_ECHO_RUN_WORDS} 个词、至少一半（麦克风行）`)}</text>
            <text x="28" y="528" class="pt">·</text>
            <text x="38" y="528" class="detail">{t('sounds good: 0 of 2 words in a shared run → it stays; a dropped line is never rewritten', 'sounds good：2 个词里 0 个在共享串 → 留下；删行不改写')}</text>
            <text x="28" y="550" class="pt">·</text>
            <text x="38" y="550" class="detail">{t('checked live (an echo never lands) and again after the final pass', '直播时查一遍（回声不上屏），会后再查一遍')}</text>
          {/if}
          {#if phase >= 4}
            <text x={W / 2} y="568" text-anchor="middle" class="cut">{t('The words are final — but how does a finished system line get a speaker label?', '字都定稿了——一条定稿的系统行，怎么知道是谁说的？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/meeting/echo.go, track_transcribe.go, finalize.go.', '出处：internal/meeting/echo.go、track_transcribe.go、finalize.go。')}</text>
        {:else}
          <rect x="15" y="64" width="270" height="86" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="30" y="88" class="label amber">{t('SYSTEM TRACK', '系统音轨')}</text>
          <text x="30" y="114" class="mono">00:18–00:20</text>
          <text x="30" y="136" class="mono">we should ship</text>
          <rect x="15" y="164" width="270" height="150" rx="10" fill="var(--bg)" stroke="var(--accent)" />
          <text x="30" y="188" class="label blue">{t('MIC TRACK', '麦克风音轨')}</text>
          <text x="30" y="206" class="detail">{t(`mic 21–25 s, both ends out ${VOXT_ECHO_SLACK_S} s → 19–27 s`, `麦克风 21–25 秒，两端各外移 ${VOXT_ECHO_SLACK_S} 秒 → 19–27 秒`)}</text>
          <text x="30" y="234" class="mono">00:14–00:16 · sounds good</text>
          <text x="30" y="260" class="mono" opacity={phase >= 2 ? 0.45 : 1}>00:21–00:25 · we should ship Friday</text>
          {#if phase >= 2}
            <line x1="30" y1="256" x2="250" y2="256" stroke="var(--eos)" stroke-width="2" />
            <text x="30" y="292" class="label" fill="var(--eos)">{t('ECHO · dropped whole', '回声 · 整行删掉')}</text>
          {/if}
          {#if phase >= 1}
            <rect x="15" y="330" width="270" height="260" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="30" y="354" class="label">{t('THE WINDOW · [19, 27] s', '时间窗口 · [19, 27] 秒')}</text>
            <text x="30" y="374" class="detail">{t('mic line [21, 25] s; window [19, 27] s', '麦克风行 [21, 25] 秒；窗口 [19, 27] 秒')}</text>
            <text x="30" y="390" class="detail">{t('(both ends out 2 s) · system amber, mic blue', '（两端各外移 2 秒） · 系统黄，麦克风蓝')}</text>
            <line data-role="echo-window" x1={echoX(19)} y1="404" x2={echoX(27)} y2="404" stroke="var(--fg)" stroke-width="2" stroke-dasharray="5 3" />
            <line x1={echoX(19)} y1="398" x2={echoX(19)} y2="410" stroke="var(--fg)" stroke-width="2" />
            <line x1={echoX(27)} y1="398" x2={echoX(27)} y2="410" stroke="var(--fg)" stroke-width="2" />
            <rect data-role="system-span" x={echoX(18)} y="414" width={echoX(20) - echoX(18)} height="22" rx="5" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x={(echoX(18) + echoX(20)) / 2} y="429" text-anchor="middle" class="detail">18–20</text>
            <rect data-role="mic-span" x={echoX(21)} y="414" width={echoX(25) - echoX(21)} height="22" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={(echoX(21) + echoX(25)) / 2} y="429" text-anchor="middle" class="detail">21–25</text>
            <line data-role="window-edge" x1={echoX(19)} y1="408" x2={echoX(19)} y2="444" stroke="var(--fg)" stroke-width="1.5" />
            <line x1={echoX(14)} y1="448" x2={echoX(28)} y2="448" stroke="var(--line)" stroke-width="2" />
            {#each [19, 21, 25, 27] as tk}
              <line x1={echoX(tk)} y1="444" x2={echoX(tk)} y2="452" stroke="var(--muted)" stroke-width="1.5" />
              <text x={echoX(tk)} y="466" text-anchor="middle" class="tag">{tk}</text>
            {/each}
            <text x="30" y="488" class="detail" data-role="window-predicate">{t('20 ≥ 21−2 = 19 ✓', '20 ≥ 21−2 = 19 ✓')}</text>
            <text x="30" y="506" class="detail">{t('18 ≤ 25+2 = 27 ✓', '18 ≤ 25+2 = 27 ✓')}</text>
            <text x="30" y="530" class="detail">{t('→ the 18–20 s system line counts', '→ 18–20 秒系统行算进来')}</text>
            <text x="30" y="548" class="detail">{t('inside [21,25]: 18 < 21 → skipped', '只看 [21,25]：18 < 21 → 会漏掉')}</text>
          {/if}
          {#if phase >= 2}
            <text x={W / 2} y="616" text-anchor="middle" class="formula">{t(`3 of 4 words in the run ≥ ${VOXT_ECHO_SHARE_PERCENT}% → echo`, `4 个词里 3 个在共享串 ≥ ${VOXT_ECHO_SHARE_PERCENT}% → 回声`)}</text>
            <text x={W / 2} y="636" text-anchor="middle" class="detail">{t('run "we should ship" = 3 words', '共享串 "we should ship" = 3 个词')}</text>
          {/if}
          {#if phase >= 3}
            <text x="20" y="664" class="pt">·</text>
            <text x="30" y="664" class="detail">{t(`the check: ${VOXT_ECHO_RUN_WORDS}-word run, at least half`, `检查：连续 ${VOXT_ECHO_RUN_WORDS} 个词、至少一半`)}</text>
            <text x="30" y="682" class="detail">{t('the mic line; system lines in [19,27]', '麦克风行；系统行在 [19,27] 内')}</text>
            <text x="20" y="704" class="pt">·</text>
            <text x="30" y="704" class="detail">{t('sounds good: 0 of 2 → stays', 'sounds good：2 个里 0 个 → 留下')}</text>
            <text x="20" y="726" class="pt">·</text>
            <text x="30" y="726" class="detail">{t('checked live, and after the final pass', '直播时查一遍，会后再查一遍')}</text>
          {/if}
          {#if phase >= 4}
            <text x={W / 2} y="766" text-anchor="middle" class="cut">{t('The words are final — but how does a', '字都定稿了——一条定稿的')}</text>
            <text x={W / 2} y="790" text-anchor="middle" class="cut">{t('finished system line get a label?', '系统行，怎么知道是谁说的？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: echo.go, track_transcribe.go, finalize.go.', '出处：echo.go、track_transcribe.go、finalize.go。')}</text>
        {/if}
      {/if}
      {#if focus}
        <rect class="motion-focus" x={focus.x - 4} y={focus.y - 4} width={focus.w + 8} height={focus.h + 8} rx="10" fill="none" stroke="var(--eos)" stroke-width="3" />
      {/if}
      <LoopProgress ms={lapMs} {lap} label={phone ? '' : 'loops'} x={phone ? 236 : 640} y={phone ? LP_PHONE[step] : 20} />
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
  .cut { font-size: 12px; font-weight: 650; fill: var(--accent); }
  .formula { font-family: var(--mono); font-size: 12px; font-weight: 650; fill: var(--fg); }
  .value { font-size: 16px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 11.5px; fill: var(--fg); }
  .tag { font-size: 11px; fill: var(--muted); }
  .blue { fill: var(--accent); }
  .amber { fill: var(--gen); }
  .footnote { font-size: 10.5px; }
  .pt { font-size: 11px; fill: var(--muted); }
  .motion-focus { pointer-events: none; transition: x 240ms, y 240ms, width 240ms, height 240ms; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .cut, .formula, .footnote { font-size: 11px; }
    .mono { font-size: 10.5px; }
    .value { font-size: 14px; }
  }
</style>
