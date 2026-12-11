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
    caption: 'Every meeting is read twice: live while you talk, final after it ends.',
    captionZh: '一场会议认两遍：边说边出直播行，结束后再跑会后那一遍。',
  }, {
    caption: 'The live line rewrites itself as you speak. A pause stores it: 0.75 s, or 0.3 s from 4 s on.',
    captionZh: '直播行随说话改写。停顿就存下来：平常 0.75 秒，满 4 秒后 0.3 秒。',
  }, {
    caption: 'When the meeting ends, the final pass re-reads the tracks one at a time. A failed track keeps its error and the pass runs the next.',
    captionZh: '会议结束后，会后那一遍把音轨一条条重读。一条失败就记下错误，这一遍照样跑下一条。',
  }, {
    caption: 'A track that re-reads well swaps its live lines for final ones, never appends.',
    captionZh: '重读成功的音轨把直播行整组换成终稿行，不是往后加。',
  }, {
    caption: "In this second constructed case, system's re-read fails mid-track. Its live lines stay and the recording waits seven days.",
    captionZh: '这是第二个构造例：系统音轨重读到一半失败。它的直播行留下，录音留 7 天。',
  }, {
    caption: 'A mic line that mostly repeats the system track is an echo; drop it whole.',
    captionZh: '麦克风行如果大半重复系统音轨，就是回声：整行删掉。',
  }];
  const ariaLabels = [{
    en: 'The picture builds in order: the question strip live words, final transcript appears over one meeting bar holding mic.wav and system.wav. Then the live pass panel appears above: words on screen while recording. Then the final pass panel below: after the end, both WAVs are read once more. Last, two lines say live answers now, the final pass writes the transcript that stays, and name the steps of the chapter.',
    zh: '画面按顺序形成：先出现问题条「直播的字、会后的终稿」和装着 mic.wav、system.wav 的会议条。随后上方出现直播那一遍的面板：边录边出字。再出现下方会后那一遍的面板：结束后把两个 WAV 再读一遍。最后出现两行：直播管现在，会后那一遍写留下来的终稿，并列出本章各步。',
  }, {
    en: 'The picture builds in order: PCM frames arrive, an empty working line box appears, the partial text grows from the next, to the next release, to the next release is Friday and stops there. That line runs from 00:21 to 00:25, 4 seconds, so a quiet 0.3 seconds tag appears, and the line moves into the stored list with its timestamps while the working line starts empty again. Last, a time bar shows how much quiet ends a line: 0.75 seconds while the line is under 4 seconds, 0.3 seconds at 4 seconds or more, and a cut at 8 seconds.',
    zh: '画面按顺序形成：PCM 帧到达，出现一个空的工作行框，临时文字从 the next 长到 the next release 再到 the next release is Friday 后停住。这一行从 00:21 说到 00:25，共 4 秒，所以出现安静 0.3 秒的标签，这行带着起止时间进入已存列表，工作行重新空出来。最后一条时间条显示一行要多少安静才结束：不到 4 秒要 0.75 秒，满 4 秒后 0.3 秒，到 8 秒直接切。',
  }, {
    en: 'The picture is a constructed case where the mic track\'s re-read fails first. In order: the meeting has ended; mic.wav and system.wav stand side by side, each showing its store: live lines. mic.wav reads its three chunks, chunk 2 fails in red, chunk 3 never runs, and its error is kept. The pass continues to system.wav: its chunks appear and it is collected as done, while both stores still show live lines. Then write-back swaps only system\'s store to final; mic keeps its live lines. Last, four lines say: mic failed first and its error is kept; the live lines are only a first draft the final pass replaces by re-reading the saved WAV; done means finished tracks and write-back swaps their lines after all reads; i is the track order (mic 0, system 1) and p is this track\'s read progress. Then the substitution: system starts at (1 + 0) ÷ 2 = 0.5 even though mic failed.',
    zh: '这是一张构造例：麦克风先重读失败。画面按顺序形成：会议已经结束，mic.wav 和 system.wav 并排，各自写着「存档：直播行」。mic.wav 读出三块，第 2 块变红失败，第 3 块不再跑，错误被记下。这一遍继续跑 system.wav：它的块出现、被收进 done，此时两边存档都还是直播行。随后写回只把系统存档换成终稿；麦克风保留直播行。最后四行说明：麦克风先失败、错误记下；直播行只是第一稿，会后那一遍再读存下来的 WAV 换掉它；done 是认完的音轨，写回是全部读完后换掉它们的行；i 是音轨顺序（麦克风 0、系统 1），p 是这条的读取进度。最后代入：系统从 (1 + 0) ÷ 2 = 0.5 开始，即使麦克风失败。',
  }, {
    en: 'The picture builds in order: the store holds four live lines from the live pass. The re-read cuts the saved WAV into chunks: first one planned cut of at most 60 seconds, then the remote server allows only 40 seconds, so min(60, 40) = 40 and the span splits at 40 seconds. A zoom shows one chunk as the half-open sample range [100, 160): it covers 100 through 159, and 160 is not in this chunk. The chunks are transcribed into three final lines, and the store replaces its four live lines with them. A footnote says padding and the hard-cut overlap are not drawn.',
    zh: '画面按顺序形成：存档里是直播那一遍留下的四行。重读把存下的 WAV 切成块：先是一个计划跨度最多 60 秒的切块；接着远端服务器只允许 40 秒，所以 min(60, 40) = 40，跨度在 40 秒处切开。放大图把一块画成半开区间 [100, 160)：包含 100 到 159，160 不属于这一块。这些块被认成三行终稿，存档用它们换掉四行直播。脚注说明 padding 和硬切重叠没有画出来。',
  }, {
    en: 'This is a second constructed case, separate from Step 3\'s mic failure: the mic track has already succeeded and its store holds final lines. The system track\'s re-read starts, chunk 1 succeeds, chunk 2 fails in red, chunk 3 never runs. The system track\'s live lines stay in the store, the meeting pill turns to interrupted, and two lines appear: the recording is kept seven days for a retry, and a meeting that kept no recording cannot be reprocessed.',
    zh: '这是第二个构造例，和 Step 3 的麦克风失败是两回事：麦克风音轨已经认完，存档里是它的终稿行。系统音轨开始重读，第 1 块成功，第 2 块变红失败，第 3 块不再运行。系统音轨的直播行留在存档里，会议标记变成中断，并出现两行：录音留 7 天等重跑；没有留下录音的会议不能再跑，终稿保持原样。',
  }, {
    en: 'The picture builds in order: the system track line we should ship Friday appears with its plus or minus 2 seconds window, then the mic track with two lines, sounds good and the same we should ship Friday. The shared three-word runs are marked, the verdict echo drops the mic copy whole while sounds good stays, and the closing question asks which system lines are Speaker 1 and which are Speaker 2.',
    zh: '画面按顺序形成：先出现系统音轨的一行 we should ship Friday 和它的前后 2 秒窗口，再出现麦克风音轨的两行：sounds good 和同样的 we should ship Friday。标出共享的三词串，判定回声把麦克风的复制整行删掉，sounds good 留下，最后提出问题：系统音轨里哪句是 Speaker 1、哪句是 Speaker 2。',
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
  const H = $derived((phone ? [690, 350, 350, 760, 760, 800] : [510, 460, 450, 600, 500, 560])[step]);
  const LP_PHONE = [646, 292, 196, 716, 676, 660];

  const PHASE_COUNTS = [4, 7, 7, 6, 5, 5];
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
    [{ x: 15, y: 64, w: 270, h: 96 }, { x: 15, y: 180, w: 270, h: 120 }, { x: 15, y: 316, w: 270, h: 120 }, { x: 15, y: 460, w: 270, h: 110 }],
    [{ x: 75, y: 40, w: 150, h: 38 }, { x: 15, y: 72, w: 270, h: 58 }, { x: 15, y: 72, w: 270, h: 58 }, { x: 15, y: 72, w: 270, h: 58 }, { x: 80, y: 130, w: 140, h: 28 }, { x: 15, y: 150, w: 270, h: 68 }, { x: 30, y: 224, w: 240, h: 56 }],
    [{ x: 15, y: 26, w: 270, h: 20 }, { x: 10, y: 48, w: 280, h: 64 }, { x: 10, y: 88, w: 280, h: 20 }, { x: 10, y: 120, w: 280, h: 64 }, { x: 10, y: 160, w: 280, h: 20 }, { x: 10, y: 184, w: 280, h: 20 }, { x: 10, y: 202, w: 280, h: 116 }],
    [{ x: 15, y: 58, w: 270, h: 130 }, { x: 15, y: 372, w: 270, h: 150 }, { x: 15, y: 372, w: 270, h: 150 }, { x: 15, y: 540, w: 270, h: 160 }, { x: 15, y: 204, w: 270, h: 130 }, { x: 15, y: 58, w: 270, h: 300 }],
    [{ x: 15, y: 64, w: 270, h: 120 }, { x: 15, y: 200, w: 270, h: 130 }, { x: 15, y: 200, w: 270, h: 130 }, { x: 15, y: 346, w: 270, h: 150 }, { x: 15, y: 520, w: 270, h: 130 }],
    [{ x: 15, y: 64, w: 270, h: 190 }, { x: 15, y: 270, w: 270, h: 60 }, { x: 15, y: 120, w: 270, h: 130 }, { x: 15, y: 356, w: 270, h: 120 }, { x: 15, y: 560, w: 270, h: 110 }],
  ] : [
    [{ x: 160, y: 70, w: 400, h: 42 }, { x: 20, y: 200, w: 680, h: 100 }, { x: 20, y: 320, w: 680, h: 100 }, { x: 20, y: 446, w: 680, h: 40 }],
    [{ x: 90, y: 76, w: 540, h: 40 }, { x: 60, y: 136, w: 600, h: 74 }, { x: 60, y: 136, w: 600, h: 74 }, { x: 60, y: 136, w: 600, h: 74 }, { x: 60, y: 232, w: 600, h: 36 }, { x: 60, y: 288, w: 600, h: 70 }, { x: 60, y: 366, w: 600, h: 52 }],
    [{ x: 230, y: 72, w: 260, h: 36 }, { x: 20, y: 130, w: 335, h: 150 }, { x: 20, y: 240, w: 335, h: 40 }, { x: 365, y: 130, w: 335, h: 150 }, { x: 365, y: 240, w: 335, h: 40 }, { x: 365, y: 290, w: 335, h: 34 }, { x: 20, y: 322, w: 680, h: 100 }],
    [{ x: 20, y: 80, w: 300, h: 150 }, { x: 20, y: 272, w: 680, h: 130 }, { x: 20, y: 272, w: 680, h: 130 }, { x: 20, y: 412, w: 680, h: 140 }, { x: 400, y: 80, w: 300, h: 150 }, { x: 20, y: 80, w: 680, h: 180 }],
    [{ x: 365, y: 90, w: 335, h: 130 }, { x: 20, y: 90, w: 335, h: 130 }, { x: 20, y: 90, w: 335, h: 130 }, { x: 20, y: 250, w: 680, h: 120 }, { x: 20, y: 400, w: 680, h: 70 }],
    [{ x: 20, y: 80, w: 680, h: 200 }, { x: 60, y: 300, w: 600, h: 40 }, { x: 20, y: 170, w: 680, h: 120 }, { x: 20, y: 360, w: 680, h: 100 }, { x: 20, y: 486, w: 680, h: 50 }],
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
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('ONE MEETING · READ TWICE', '一场会议 · 认两遍')}</text>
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
            <text x="40" y="254" class="mono">00:02 hi · 00:04 everyone · …</text>
            <text x="40" y="278" class="detail">{t('words on screen as you talk', '你一边说，字一边上屏')}</text>
            <text x="680" y="228" text-anchor="end" class="detail">{t("Ch. 4's streaming route", '第 4 章的流式路线')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="20" y="320" width="680" height="100" rx="10" fill="var(--bg)" stroke="var(--gen)" stroke-width="1.5" />
            <text x="40" y="348" class="label amber">{t('FINAL PASS · AFTER THE END', '会后那一遍 · 结束之后')}</text>
            <text x="40" y="374" class="detail">{t('re-reads both WAVs from the files', '把两个 WAV 从文件里再读一遍')}</text>
            <text x="40" y="398" class="detail">{t('the whole file, no hurry', '整个文件，不赶时间')}</text>
            <text x="680" y="348" text-anchor="end" class="detail">{t("Ch. 4's file route", '第 4 章的文件路线')}</text>
          {/if}
          {#if phase >= 3}
            <text x="28" y="452" class="pt">·</text>
            <text x="38" y="452" class="detail">{t('live answers now; the final pass writes the transcript that stays', '直播管现在看得到，会后那一遍写留下来的终稿')}</text>
            <text x="28" y="476" class="pt">·</text>
            <text x="38" y="476" class="detail">{t('this chapter: live (Step 2), then the final pass — replace, failure, echo (Steps 3–6)', '本章：直播（第 2 步），再会后那一遍——替换、失败、回声（第 3–6 步）')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/meeting/live.go, finalize.go.', '出处：internal/meeting/live.go、finalize.go。')}</text>
        {:else}
          <rect x="15" y="64" width="270" height="40" rx="8" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 4" />
          <text x={W / 2} y="88" text-anchor="middle" class="detail">{t('live words ? · final transcript ?', '直播的字 ？· 会后的终稿 ？')}</text>
          <rect x="30" y="120" width="240" height="12" rx="6" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="114" class="tag">{t('the meeting records', '会议在录')}</text>
          <rect x="30" y="142" width="100" height="24" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="80" y="158" text-anchor="middle" class="detail">mic.wav</text>
          <rect x="140" y="142" width="120" height="24" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="200" y="158" text-anchor="middle" class="detail">system.wav</text>
          {#if phase >= 1}
            <rect x="15" y="180" width="270" height="120" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="30" y="206" class="label blue">{t('LIVE PASS · WHILE RECORDING', '直播那一遍 · 边录边认')}</text>
            <text x="30" y="232" class="mono">00:02 hi · 00:04 everyone</text>
            <text x="30" y="258" class="detail">{t('words on screen as you talk', '你一边说，字一边上屏')}</text>
            <text x="30" y="280" class="detail">{t("Ch. 4's streaming route", '第 4 章的流式路线')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="15" y="316" width="270" height="120" rx="10" fill="var(--bg)" stroke="var(--gen)" stroke-width="1.5" />
            <text x="30" y="342" class="label amber">{t('FINAL PASS · AFTER THE END', '会后那一遍 · 结束之后')}</text>
            <text x="30" y="368" class="detail">{t('re-reads both WAVs', '把两个 WAV 再读一遍')}</text>
            <text x="30" y="390" class="detail">{t('the whole file, no hurry', '整个文件，不赶时间')}</text>
            <text x="30" y="412" class="detail">{t("Ch. 4's file route", '第 4 章的文件路线')}</text>
          {/if}
          {#if phase >= 3}
            <text x="20" y="470" class="pt">·</text>
            <text x="30" y="470" class="detail">{t('live answers now; the final pass', '直播管现在看得到，')}</text>
            <text x="30" y="490" class="detail">{t('writes the transcript that stays', '会后那一遍写留下来的终稿')}</text>
            <text x="20" y="516" class="pt">·</text>
            <text x="30" y="516" class="detail">{t('live (Step 2), then the final pass:', '直播（第 2 步），再会后那一遍：')}</text>
            <text x="30" y="536" class="detail">{t('replace, failure, echo (Steps 3–6)', '替换、失败、回声（第 3–6 步）')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: live.go, finalize.go.', '出处：live.go、finalize.go。')}</text>
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('LIVE · REWRITE, THEN COMMIT', '直播 · 先改写，再定稿')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t('commit = freeze a line and store it', '定稿 = 把一行固定下来存起来')}</text>
        {#if !phone}
          {#each [0, 1, 2, 3, 4, 5] as i}
            <rect x={246 + i * 40} y="76" width="18" height="18" rx="3" fill="var(--accent)" />
          {/each}
          <text x={W / 2} y="112" text-anchor="middle" class="detail">{t('PCM frames arrive (Ch. 3)', 'PCM 帧不断到达（第 3 章）')}</text>
          <rect x="60" y="136" width="600" height="74" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-dasharray="6 4" />
          <text x="80" y="162" class="label blue">{t('WORKING LINE', '工作行')}</text>
          {#if phase >= 1 && phase < 5}
            <text x={W / 2} y="192" text-anchor="middle" class="value">{partials[Math.min(phase - 1, 2)]}</text>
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
            <text x={W / 2} y="340" text-anchor="middle" class="mono">{liveLines[3].span} · {liveLines[3].text}</text>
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
          <text x={W / 2} y={H - 24} text-anchor="middle" class="footnote">{t(`A live stream also restarts after ${VOXT_LIVE_STREAM_MAX_MINUTES} min, or ${VOXT_LIVE_STALE_PARTIAL_S} s without updates.`, `一条直播流还会在 ${VOXT_LIVE_STREAM_MAX_MINUTES} 分钟或 ${VOXT_LIVE_STALE_PARTIAL_S} 秒没有更新后重启。`)}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/meeting/live.go, committer.go.', '出处：internal/meeting/live.go、committer.go。')}</text>
        {:else}
          {#each [0, 1, 2, 3, 4] as i}
            <rect x={96 + i * 24} y="46" width="14" height="12" rx="3" fill="var(--accent)" />
          {/each}
          <text x={W / 2} y="70" text-anchor="middle" class="detail">{t('PCM frames arrive (Ch. 3)', 'PCM 帧不断到达（第 3 章）')}</text>
          <rect x="15" y="76" width="270" height="50" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-dasharray="6 4" />
          <text x="30" y="94" class="label blue">{t('WORKING LINE', '工作行')}</text>
          {#if phase >= 1 && phase < 5}
            <text x={W / 2} y="118" text-anchor="middle" class="value">{partials[Math.min(phase - 1, 2)]}</text>
          {/if}
          {#if phase === 0}
            <text x={W / 2} y="118" text-anchor="middle" class="detail">{t('(empty · listening)', '（空 · 在听）')}</text>
          {/if}
          {#if phase >= 5}
            <text x={W / 2} y="118" text-anchor="middle" class="detail">{t('(empty again)', '（又空了）')}</text>
          {/if}
          {#if phase >= 4}
            <text x={W / 2} y="144" text-anchor="middle" class="cut">{t(`quiet ${shortPauseS} s`, `安静 ${shortPauseS} 秒`)}</text>
          {/if}
          <rect x="15" y="154" width="270" height="60" rx="10" fill={phase >= 5 ? 'var(--bg)' : 'none'} stroke={phase >= 5 ? 'var(--fg)' : 'var(--muted)'} stroke-dasharray={phase >= 5 ? 'none' : '6 4'} />
          <text x="30" y="170" class="label">{t('STORED', '已存')}</text>
          {#if phase >= 5}
            <text x={W / 2} y="188" text-anchor="middle" class="mono">{liveLines[3].span}</text>
            <text x={W / 2} y="206" text-anchor="middle" class="mono">{liveLines[3].text}</text>
          {/if}
          {#if phase >= 6}
            <text x="30" y="230" class="tag">{t('0 s', '0 秒')}</text>
            <text x="150" y="230" text-anchor="middle" class="tag">{t(`${VOXT_LIVE_LONG_PHRASE_S} s`, `${VOXT_LIVE_LONG_PHRASE_S} 秒`)}</text>
            <text x="270" y="230" text-anchor="end" class="tag">{t(`${VOXT_LIVE_SEGMENT_MAX_S} s · cut`, `${VOXT_LIVE_SEGMENT_MAX_S} 秒 · 切`)}</text>
            <line x1="30" y1="238" x2="270" y2="238" stroke="var(--line)" stroke-width="3" />
            <line x1="150" y1="232" x2="150" y2="244" stroke="var(--muted)" stroke-width="2" />
            <text x="90" y="256" text-anchor="middle" class="detail">{t(`line under ${VOXT_LIVE_LONG_PHRASE_S} s`, `不到 ${VOXT_LIVE_LONG_PHRASE_S} 秒`)}</text>
            <text x="90" y="272" text-anchor="middle" class="detail">{t(`${quietMs} s quiet`, `安静 ${quietMs} 秒`)}</text>
            <text x="210" y="256" text-anchor="middle" class="detail">{t(`line ${VOXT_LIVE_LONG_PHRASE_S} s or more`, `${VOXT_LIVE_LONG_PHRASE_S} 秒以上`)}</text>
            <text x="210" y="272" text-anchor="middle" class="detail">{t(`${shortPauseS} s quiet`, `安静 ${shortPauseS} 秒`)}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(`A stream also restarts at ${VOXT_LIVE_STREAM_MAX_MINUTES} min or ${VOXT_LIVE_STALE_PARTIAL_S} s quiet.`, `一条直播流还会在 ${VOXT_LIVE_STREAM_MAX_MINUTES} 分钟或安静 ${VOXT_LIVE_STALE_PARTIAL_S} 秒后重启。`)}</text>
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
              <rect x={40 + i * 100} y="166" width="84" height="30" rx="6" fill={phase >= 2 && i === 1 ? 'var(--eos-soft)' : 'var(--accent-soft)'} stroke={phase >= 2 && i === 1 ? 'var(--eos)' : 'var(--accent)'} />
              <text x={82 + i * 100} y="185" text-anchor="middle" class="detail">{phase >= 2 && i === 2 ? t('never ran', '不再跑') : phase >= 2 && i === 1 ? t('chunk 2 ✗', '第 2 块 ✗') : t(`chunk ${i + 1}`, `第 ${i + 1} 块`)}</text>
            {/each}
            <text x="40" y="222" class="detail">{t('read → find speech → chunks → transcribe', '读文件 → 找语音 → 切块 → 逐块认')}</text>
            {#if phase >= 2}
              <text x="40" y="256" class="mono" fill="var(--eos)">{t('error kept · this track stops', '错误记下 · 这条停下')}</text>
            {/if}
          {/if}
          <text x="40" y="300" class="mono" fill="var(--muted)">{t('mic store: live lines', '麦克风存档：直播行')}</text>
          <rect x="365" y="130" width="335" height="150" rx="10" fill="var(--bg)" stroke="var(--gen)" stroke-width={phase === 3 ? 2.5 : 1.5} />
          <text x="385" y="154" class="label amber">system.wav</text>
          {#if phase >= 3}
            {#each [0, 1, 2] as i}
              <rect x={385 + i * 100} y="166" width="84" height="30" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x={427 + i * 100} y="185" text-anchor="middle" class="detail">{t(`chunk ${i + 1}`, `第 ${i + 1} 块`)}</text>
            {/each}
            <text x="385" y="222" class="detail">{t('read → find speech → chunks → transcribe', '读文件 → 找语音 → 切块 → 逐块认')}</text>
            {#if phase >= 4}
              <text x="385" y="256" class="mono" fill="var(--fg)">{t('done ✓ collected', '认完 ✓ 收进 done')}</text>
            {/if}
          {/if}
          <text x="385" y="300" class="mono" fill={phase >= 5 ? 'var(--fg)' : 'var(--muted)'}>{phase >= 5 ? t('system store: final ✓ swapped', '系统存档：终稿 ✓ 已换') : t('system store: live lines', '系统存档：直播行')}</text>
          {#if phase >= 6}
            <text x="28" y="330" class="pt">·</text>
            <text x="38" y="330" class="detail" data-role="summary">{t('mic failed first; its error is kept', '麦克风先失败；错误记下')}</text>
            <text x="28" y="350" class="pt">·</text>
            <text x="38" y="350" class="detail" data-role="summary">{t('live lines = a first draft; the final re-reads the saved WAV', '直播行只是第一稿；终稿是存下的 WAV 再读')}</text>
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
            <text x="30" y="228" class="detail" data-role="summary">{t('live draft; the final re-reads the saved WAV', '直播行=第一稿；终稿读存下的 WAV')}</text>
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
        <text x={W / 2} y={phone ? 22 : 27} text-anchor="middle" class="title">{t('REPLACE · NOT APPEND', '整组换掉 · 不是往后加')}</text>
        <text x={W / 2} y={phone ? 40 : 50} text-anchor="middle" class="subtitle">{phone ? t('cut into chunks → swap the store', '切成块 → 换掉存档') : t('the re-read cuts the WAV into chunks, then swaps the store', '重读把 WAV 切成块，再换掉存档')}</text>
        {#if !phone}
          <rect data-role="before" x="20" y="80" width="300" height="150" rx="10" fill="var(--bg)" stroke={phase >= 4 ? 'var(--muted)' : 'var(--accent)'} stroke-dasharray={phase >= 4 ? '6 4' : 'none'} />
          <text x="40" y="104" class="label">{t('BEFORE · the store', '之前 · 存档')}</text>
          {#each liveLines as line, i}
            <text x="40" y={136 + i * 26} class="mono" opacity={phase >= 4 ? 0.45 : 1}>{line.span} · {line.text}</text>
          {/each}
          <rect data-role="after" x="400" y="80" width="300" height="150" rx="10" fill="var(--bg)" stroke={phase >= 4 ? 'var(--fg)' : 'var(--muted)'} stroke-dasharray={phase >= 4 ? 'none' : '6 4'} />
          <text x="420" y="104" class="label">{t('AFTER · the store', '之后 · 存档')}</text>
          {#if phase >= 4}
            {#each finalLines as line, i}
              <text x="420" y={136 + i * 26} class="mono">{line.span} · {line.text}</text>
            {/each}
            <text x="420" y="214" class="detail">{t(`${VOXT_FINAL_LINE_COUNT} lines from the chunks`, `这些块认出的 ${VOXT_FINAL_LINE_COUNT} 行`)}</text>
            <line data-role="feed" x1="550" y1="272" x2="550" y2="234" stroke="var(--muted)" stroke-width="2" marker-end="url(#lf-arrow)" />
            <text x="560" y="260" class="tag">{t('chunks → final lines', '块 → 终稿行')}</text>
            <text x={W / 2} y="74" text-anchor="middle" class="label">{t('REPLACE · delete, then insert', '替换 · 先删，再插')}</text>
            <line x1="322" y1="155" x2="398" y2="155" stroke="var(--muted)" stroke-width="2" marker-end="url(#lf-arrow)" />
          {:else}
            <text x="420" y="160" class="detail">{t('waiting for the chunks', '等这些块认出来')}</text>
          {/if}
          {#if phase >= 5}
            <text data-role="count" x={W / 2} y="252" text-anchor="middle" class="cut">{VOXT_LIVE_LINE_COUNT} {t('lines out', '行出')} · {VOXT_FINAL_LINE_COUNT} {t('lines in', '行进')}</text>
          {/if}

          <rect x="20" y="272" width="680" height="130" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="40" y="296" class="label">{t('THE WAV · cut into chunks (plan first; padding later)', '这段 WAV · 切成块（先计划，后补 padding）')}</text>
          {#if phase >= 1}
            {#if phase < 2}
              <rect data-role="plan-chunk" x="60" y="314" width="600" height="30" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text data-role="plan-cap" x="360" y="334" text-anchor="middle" class="detail">{t(`one chunk · ≤ ${VOXT_CHUNK_MAX_S} s`, `一块 · ≤ ${VOXT_CHUNK_MAX_S} 秒`)}</text>
            {:else}
              <rect data-role="plan-chunk" x="60" y="314" width="400" height="30" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="260" y="334" text-anchor="middle" class="detail">{t(`0–${remoteChunkCapS} s`, `0–${remoteChunkCapS} 秒`)}</text>
              <rect data-role="plan-chunk" x="460" y="314" width="200" height="30" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="560" y="334" text-anchor="middle" class="detail">{t(`${remoteChunkCapS}–${VOXT_CHUNK_MAX_S} s`, `${remoteChunkCapS}–${VOXT_CHUNK_MAX_S} 秒`)}</text>
            {/if}
            <line x1="60" y1="362" x2="660" y2="362" stroke="var(--line)" stroke-width="3" />
            <text x="60" y="378" class="tag">{t('0 s', '0 秒')}</text>
            <text x="660" y="378" text-anchor="end" class="tag">{t(`${VOXT_CHUNK_MAX_S} s`, `${VOXT_CHUNK_MAX_S} 秒`)}</text>
            {#if phase < 2}
              <text data-role="cap-note" x={W / 2} y="394" text-anchor="middle" class="detail">{t(`${VOXT_CHUNK_MAX_S} s is the default limit; the remote server can allow less`, `${VOXT_CHUNK_MAX_S} 秒是默认上限；远端服务器可以只允许更短`)}</text>
            {:else}
              <text data-role="cap-note" x={W / 2} y="394" text-anchor="middle" class="detail">{t(`remote allows ${remoteChunkCapS} s → min(${VOXT_CHUNK_MAX_S} s, ${remoteChunkCapS} s) = ${remoteChunkCapS} s`, `远端只允许 ${remoteChunkCapS} 秒 → min(${VOXT_CHUNK_MAX_S} 秒, ${remoteChunkCapS} 秒) = ${remoteChunkCapS} 秒`)}</text>
            {/if}
          {/if}

          <rect x="20" y="412" width="680" height="140" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="40" y="438" class="label">{t('ONE CHUNK IN SAMPLES · half-open [start, end)', '一块的样本数 · 半开区间 [start, end)')}</text>
          {#if phase >= 3}
            <line x1="60" y1="508" x2="660" y2="508" stroke="var(--line)" stroke-width="3" />
            {#each [0, 100, 160, 200] as v}
              <line x1={60 + v * 3} y1="502" x2={60 + v * 3} y2="514" stroke="var(--muted)" stroke-width="2" />
              <text x={60 + v * 3} y="526" text-anchor="middle" class="tag">{v}</text>
            {/each}
            <rect data-role="zoom-chunk" x="360" y="470" width="180" height="28" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="450" y="489" text-anchor="middle" class="detail">[{chunkStartSample}, {chunkEndSample})</text>
            <text data-role="half-open" x={W / 2} y="546" text-anchor="middle" class="detail">{t(`samples ${chunkStartSample}–${chunkEndSample - 1}; ${chunkEndSample} is not in this chunk`, `样本 ${chunkStartSample}–${chunkEndSample - 1}；${chunkEndSample} 不属于这一块`)}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Extra 120 ms on each end and the 1.24 s hard-cut overlap are not drawn; the deep dive has the arithmetic.', '两端各多 120 毫秒的余量和硬切的 1.24 秒重叠没有画出来，算式在深入讲解里。')}</text>
        {:else}
          <rect data-role="before" x="15" y="58" width="270" height="130" rx="10" fill="var(--bg)" stroke={phase >= 4 ? 'var(--muted)' : 'var(--accent)'} stroke-dasharray={phase >= 4 ? '6 4' : 'none'} />
          <text x="30" y="80" class="label">{t('BEFORE · the store', '之前 · 存档')}</text>
          {#each liveLines as line, i}
            <text x="30" y={106 + i * 22} class="mono" opacity={phase >= 4 ? 0.45 : 1}>{line.text}</text>
          {/each}
          {#if phase >= 4}
            <text x={W / 2} y="199" text-anchor="middle" class="label">{t('↓ REPLACE · delete, then insert', '↓ 替换 · 先删，再插')}</text>
          {/if}
          <rect data-role="after" x="15" y="204" width="270" height="130" rx="10" fill="var(--bg)" stroke={phase >= 4 ? 'var(--fg)' : 'var(--muted)'} stroke-dasharray={phase >= 4 ? 'none' : '6 4'} />
          <text x="30" y="226" class="label">{t('AFTER · the store', '之后 · 存档')}</text>
          {#if phase >= 4}
            {#each finalLines as line, i}
              <text x="30" y={252 + i * 22} class="mono">{line.text}</text>
            {/each}
            <text x="30" y="322" class="detail">{t(`${VOXT_FINAL_LINE_COUNT} lines from the chunks`, `这些块认出的 ${VOXT_FINAL_LINE_COUNT} 行`)}</text>
          {:else}
            <text x="30" y="274" class="detail">{t('waiting for the chunks', '等这些块认出来')}</text>
          {/if}
          {#if phase >= 5}
            <text data-role="count" x={W / 2} y="352" text-anchor="middle" class="cut">{VOXT_LIVE_LINE_COUNT} {t('out', '出')} · {VOXT_FINAL_LINE_COUNT} {t('in', '进')}</text>
          {/if}

          <rect x="15" y="372" width="270" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="396" class="label">{t('THE WAV · cut into chunks', '这段 WAV · 切成块')}</text>
          {#if phase >= 1}
            {#if phase < 2}
              <rect data-role="plan-chunk" x="30" y="412" width="240" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text data-role="plan-cap" x="150" y="429" text-anchor="middle" class="detail">{t(`≤ ${VOXT_CHUNK_MAX_S} s plan`, `计划跨度 ≤ ${VOXT_CHUNK_MAX_S} 秒`)}</text>
            {:else}
              <rect data-role="plan-chunk" x="30" y="412" width="160" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="110" y="429" text-anchor="middle" class="detail">{t(`0–${remoteChunkCapS} s`, `0–${remoteChunkCapS} 秒`)}</text>
              <rect data-role="plan-chunk" x="190" y="412" width="80" height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="230" y="429" text-anchor="middle" class="detail">{t(`${remoteChunkCapS}–${VOXT_CHUNK_MAX_S} s`, `${remoteChunkCapS}–${VOXT_CHUNK_MAX_S} 秒`)}</text>
            {/if}
            <line x1="30" y1="450" x2="270" y2="450" stroke="var(--line)" stroke-width="3" />
            <text x="30" y="464" class="tag">{t('0 s', '0 秒')}</text>
            <text x="270" y="464" text-anchor="end" class="tag">{t(`${VOXT_CHUNK_MAX_S} s`, `${VOXT_CHUNK_MAX_S} 秒`)}</text>
            {#if phase < 2}
              <text data-role="cap-note" x={W / 2} y="482" text-anchor="middle" class="detail">{t(`${VOXT_CHUNK_MAX_S} s default; remote can allow less`, `${VOXT_CHUNK_MAX_S} 秒默认；远端可以更短`)}</text>
            {:else}
              <text x={W / 2} y="482" text-anchor="middle" class="detail">{t(`remote allows ${remoteChunkCapS} s, then`, `远端只允许 ${remoteChunkCapS} 秒，`)}</text>
              <text data-role="cap-note" x={W / 2} y="498" text-anchor="middle" class="detail">{t(`min(${VOXT_CHUNK_MAX_S} s, ${remoteChunkCapS} s) = ${remoteChunkCapS} s`, `min(${VOXT_CHUNK_MAX_S} 秒, ${remoteChunkCapS} 秒) = ${remoteChunkCapS} 秒`)}</text>
            {/if}
          {/if}

          <rect x="15" y="540" width="270" height="160" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="564" class="label">{t('ONE CHUNK IN SAMPLES', '一块的样本数')}</text>
          {#if phase >= 3}
            <line x1="30" y1="620" x2="270" y2="620" stroke="var(--line)" stroke-width="3" />
            {#each [0, 100, 160, 200] as v}
              <line x1={30 + v * 1.2} y1="614" x2={30 + v * 1.2} y2="626" stroke="var(--muted)" stroke-width="2" />
              <text x={30 + v * 1.2} y="642" text-anchor="middle" class="tag">{v}</text>
            {/each}
            <rect data-role="zoom-chunk" x="150" y="590" width="72" height="22" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="186" y="606" text-anchor="middle" class="detail">[{chunkStartSample}, {chunkEndSample})</text>
            <text data-role="half-open" x={W / 2} y="662" text-anchor="middle" class="detail">{t(`samples ${chunkStartSample}–${chunkEndSample - 1};`, `样本 ${chunkStartSample}–${chunkEndSample - 1}；`)}</text>
            <text x={W / 2} y="678" text-anchor="middle" class="detail">{t(`${chunkEndSample} is not in this chunk`, `${chunkEndSample} 不属于这一块`)}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('120 ms ends and 1.24 s overlap: see the deep dive.', '两端各多 120 毫秒、硬切重叠 1.24 秒，见深入讲解。')}</text>
        {/if}
      {:else if step === 4}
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
      {:else if step === 5}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('THE MIC HEARD THE SPEAKERS TOO', '麦克风也听到了喇叭')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t("echo = the speakers' words in your mic track", '回声 = 喇叭的话进了你的麦克风音轨')}</text>
        {#if !phone}
          <rect x="20" y="80" width="680" height="70" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="40" y="106" class="label amber">{t('SYSTEM TRACK', '系统音轨')}</text>
          <text x="40" y="132" class="mono">00:20–00:25 · we should ship Friday</text>
          <text x="680" y="106" text-anchor="end" class="detail">{t(`window: ±${VOXT_ECHO_SLACK_S} s`, `窗口：前后 ${VOXT_ECHO_SLACK_S} 秒`)}</text>
          <rect x="20" y="170" width="680" height="120" rx="10" fill="var(--bg)" stroke="var(--accent)" />
          <text x="40" y="196" class="label blue">{t('MIC TRACK', '麦克风音轨')}</text>
          <text x="40" y="226" class="mono">00:14 · sounds good</text>
          <text x="40" y="258" class="mono" opacity={phase >= 2 ? 0.45 : 1}>00:21 · we should ship Friday</text>
          {#if phase >= 2}
            <line x1="40" y1="254" x2="305" y2="254" stroke="var(--eos)" stroke-width="2" />
            <text x="680" y="284" text-anchor="end" class="label" fill="var(--eos)">{t('ECHO · dropped whole', '回声 · 整行删掉')}</text>
          {/if}
          {#if phase >= 1}
            <rect x="330" y="238" width="150" height="24" rx="6" fill="var(--bg)" stroke="var(--fg)" />
            <text x="405" y="254" text-anchor="middle" class="mono">we should ship</text>
            <rect x="490" y="238" width="150" height="24" rx="6" fill="var(--bg)" stroke="var(--fg)" />
            <text x="565" y="254" text-anchor="middle" class="mono">should ship Friday</text>
          {/if}
          {#if phase >= 2}
            <text x={W / 2} y="318" text-anchor="middle" class="formula">{t(`shared 4 of 4 words ≥ ${VOXT_ECHO_SHARE_PERCENT}% → echo`, `4 个词里 4 个共享 ≥ ${VOXT_ECHO_SHARE_PERCENT}% → 回声`)}</text>
          {/if}
          {#if phase >= 3}
            <text x="28" y="380" class="pt">·</text>
            <text x="38" y="380" class="detail">{t(`the check: ${VOXT_ECHO_RUN_WORDS} words in a row, over half the line, within ±${VOXT_ECHO_SLACK_S} s`, `检查：连续 ${VOXT_ECHO_RUN_WORDS} 个词、超过半行、前后 ${VOXT_ECHO_SLACK_S} 秒内`)}</text>
            <text x="28" y="404" class="pt">·</text>
            <text x="38" y="404" class="detail">{t('sounds good shares no run → it stays; a dropped line is never rewritten', 'sounds good 没有共享词串 → 留下；删行不改写')}</text>
            <text x="28" y="428" class="pt">·</text>
            <text x="38" y="428" class="detail">{t('checked live (an echo never lands) and again after the final pass', '直播时查一遍（回声不上屏），会后再查一遍')}</text>
          {/if}
          {#if phase >= 4}
            <text x={W / 2} y="506" text-anchor="middle" class="cut">{t('The words are final — but which system lines are Speaker 1, which Speaker 2?', '字都定稿了——系统音轨里哪句是 Speaker 1、哪句是 Speaker 2？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/meeting/echo.go, track_transcribe.go, finalize.go.', '出处：internal/meeting/echo.go、track_transcribe.go、finalize.go。')}</text>
        {:else}
          <rect x="15" y="64" width="270" height="96" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="30" y="88" class="label amber">{t('SYSTEM TRACK', '系统音轨')}</text>
          <text x="30" y="114" class="mono">00:20–00:25</text>
          <text x="30" y="138" class="mono">we should ship Friday</text>
          <rect x="15" y="176" width="270" height="130" rx="10" fill="var(--bg)" stroke="var(--accent)" />
          <text x="30" y="200" class="label blue">{t('MIC TRACK', '麦克风音轨')}</text>
          <text x="30" y="228" class="mono">00:14 · sounds good</text>
          <text x="30" y="256" class="mono" opacity={phase >= 2 ? 0.45 : 1}>00:21 · we should ship Friday</text>
          {#if phase >= 2}
            <line x1="30" y1="252" x2="250" y2="252" stroke="var(--eos)" stroke-width="2" />
            <text x="30" y="288" class="label" fill="var(--eos)">{t('ECHO · dropped whole', '回声 · 整行删掉')}</text>
          {/if}
          {#if phase >= 1}
            <text x={W / 2} y="336" text-anchor="middle" class="mono">we should ship · should ship Friday</text>
            <text x={W / 2} y="358" text-anchor="middle" class="detail">{t('shared 3-word runs', '共享的三词串')}</text>
          {/if}
          {#if phase >= 2}
            <text x={W / 2} y="392" text-anchor="middle" class="formula">{t(`4 of 4 words ≥ ${VOXT_ECHO_SHARE_PERCENT}% → echo`, `4 个词里 4 个共享 → 回声`)}</text>
          {/if}
          {#if phase >= 3}
            <text x="20" y="440" class="pt">·</text>
            <text x="30" y="440" class="detail">{t(`the check: ${VOXT_ECHO_RUN_WORDS} words in a row, over half,`, `检查：连续 ${VOXT_ECHO_RUN_WORDS} 个词、超过半行、`)}</text>
            <text x="30" y="460" class="detail">{t(`within ±${VOXT_ECHO_SLACK_S} s`, `前后 ${VOXT_ECHO_SLACK_S} 秒内`)}</text>
            <text x="20" y="486" class="pt">·</text>
            <text x="30" y="486" class="detail">{t('sounds good shares no run → it stays', 'sounds good 没有共享 → 留下')}</text>
            <text x="20" y="512" class="pt">·</text>
            <text x="30" y="512" class="detail">{t('checked live, and again after the final pass', '直播时查一遍，会后再查一遍')}</text>
          {/if}
          {#if phase >= 4}
            <text x={W / 2} y="586" text-anchor="middle" class="cut">{t('The words are final — but which system', '字都定稿了——系统音轨里')}</text>
            <text x={W / 2} y="610" text-anchor="middle" class="cut">{t('lines are Speaker 1, which Speaker 2?', '哪句是 Speaker 1、哪句是 Speaker 2？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: echo.go, track_transcribe.go, finalize.go.', '出处：echo.go、track_transcribe.go、finalize.go。')}</text>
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
