<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import StepControls from '../StepControls.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_TRANSCRIBE_DEMO_SECONDS,
    VOXT_TRANSCRIBE_PCM_BYTES,
    VOXT_TRANSCRIBE_WAV_BYTES,
    VOXT_TRANSCRIBE_MEETING_SECONDS,
    VOXT_TRANSCRIBE_MEETING_BYTES,
    VOXT_TRANSCRIBE_MEETING_MB,
    VOXT_TRANSCRIBE_PHOTO_MB,
    VOXT_CUTTER_FRAME_MS,
    VOXT_CUTTER_SILENCE_MS,
    VOXT_CUTTER_MAX_SEGMENT_S,
    VOXT_CUTTER_PREROLL_MS,
    VOXT_CUTTER_QUIET_SEARCH_MS,
    VOXT_CUTTER_QUIET_WINDOW_MS,
    VOXT_CUTTER_SPEECH_RMS,
    VOXT_TRANSCRIBE_CUE_COUNT,
    VOXT_TRANSCRIBE_CUE_STARTS_MS,
    VOXT_TRANSCRIBE_CUE_ENDS_MS,
    VOXT_TRANSCRIBE_SPEECH_STARTS_MS,
    VOXT_TRANSCRIBE_SPEECH_ENDS_MS,
    VOXT_TRANSCRIBE_CUE_TEXT,
    VOXT_TRANSCRIBE_LONG_SECONDS,
    VOXT_TRANSCRIBE_CUT_MS,
    VOXT_TRANSCRIBE_INPUT_QUIET_MS,
    VOXT_TRANSCRIBE_REMAIN_MS,
    VOXT_WAV_HEADER_BYTES,
    VOXT_PCM_BYTES_PER_SECOND,
    VOXT_PCM_BYTES_PER_SAMPLE,
    VOXT_CAPTURE_SAMPLE_RATE,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'A dictation ends at a cursor. This one ends as a file.',
    captionZh: '听写的结果落在光标处。这次转写的结果是一个文件。',
  }, {
    caption: 'The command uses a Mac tool to turn the file into 16 kHz mono PCM.',
    captionZh: '命令用 Mac 工具把文件转成 16 kHz 单声道 PCM。',
  }, {
    caption: 'It sends that PCM to the running Voxt over a local socket.',
    captionZh: '它把 PCM 通过本机 socket 送给正在运行的 Voxt。',
  }, {
    caption: 'A pause of 450 ms ends a cue.',
    captionZh: '停顿满 450 ms 就结束一句。',
  }, {
    caption: 'A new cue starts 300 ms before its speech.',
    captionZh: '新的一句在讲话前 300 ms 开始。',
  }, {
    caption: 'At 7 s, Voxt cuts at the quietest point in the last second.',
    captionZh: '到 7 秒，Voxt 在最后 1 秒最安静处切开。',
  }, {
    caption: 'Voxt recognizes each cue with the Transcribe model.',
    captionZh: 'Voxt 用 Transcribe 的模型逐句识别。',
  }, {
    caption: 'SRT keeps the cue times; TXT keeps one line per cue.',
    captionZh: 'SRT 保留每句的时间；TXT 每句一行。',
  }, {
    caption: 'Three runs share one talk.srt. One fails recognition, one writes, one fails the write.',
    captionZh: '三次运行都从同一个 talk.srt 开始。一次识别失败，一次写成新文件，一次写盘失败。',
  }, {
    caption: 'The file route keeps no history and no recording. Its log line has no transcript.',
    captionZh: '文件路线不写历史，也不留录音。应用收下的合法请求只写一行不含识别出的文字的日志。',
  }, {
    caption: 'Audio goes to Transcribe, local or remote. How do its model files reach this Mac?',
    captionZh: '音频交给 Transcribe 模型，本机或远程。模型文件怎么来到这台 Mac？',
  }];
  const ariaLabels = [{
    en: `Two routes. A dictation goes from the microphone through a dictation session and cleanup to the cursor, with a history row when history is enabled. The example recording goes from disk through Voxt transcribe to text in a file kept on disk; it reuses the model set for Transcribe but opens no session and runs no cleanup. A one-hour meeting is 3600 seconds of sound; decoded, meaning unpacked into raw sound, that is ${VOXT_TRANSCRIBE_MEETING_MB.toFixed(1)} MB before recognition, about ${Math.round(VOXT_TRANSCRIBE_MEETING_MB / VOXT_TRANSCRIBE_PHOTO_MB)} phone photos at ${VOXT_TRANSCRIBE_PHOTO_MB} MB each; Step 2 counts the bytes.`,
    zh: `两条路线。听写从麦克风经过听写 session 和整理，到光标处的文字；历史开启时还会写一条历史记录。图里这段录音从磁盘经过 Voxt transcribe，变成存在磁盘上的文件文字；它复用 Transcribe 选定的模型，但不打开 session，也不做整理。一小时的会议是 3600 秒的声音；解码就是展开成原始声音，识别前有 ${VOXT_TRANSCRIBE_MEETING_MB.toFixed(1)} MB，约 ${Math.round(VOXT_TRANSCRIBE_MEETING_MB / VOXT_TRANSCRIBE_PHOTO_MB)} 张 ${VOXT_TRANSCRIBE_PHOTO_MB} MB 的手机照片；第 2 步算这笔账。`,
  }, {
    en: 'A constructed eight-second file is decoded by a Mac sound tool to 16 kHz mono PCM, held as a temporary file. Eight seconds times 32000 bytes a second is 256000 PCM bytes, plus a 44-byte header.',
    zh: '构造的八秒文件由 Mac 的声音工具转成 16 kHz 单声道 PCM，放进一个临时文件。八秒乘每秒 32000 字节是 256000 字节 PCM，再加 44 字节文件头。',
  }, {
    en: 'The command sends one JSON request line and 256000 PCM bytes to the running Voxt through a local socket named transcribe.sock. The command writes the PCM while it reads replies, and the app cuts and recognizes the stream as it arrives, so one reply for each finished piece of speech can come back before the last PCM byte.',
    zh: '命令把一行 JSON 请求和 256000 字节 PCM，通过名为 transcribe.sock 的本机 socket 送给运行中的 Voxt。命令一边写 PCM 一边读回复，应用边收边切句、识别，所以最后一块 PCM 还没传完，就可能已经有句子回来。',
  }, {
    en: 'The cutter looks at 10 ms slices, a different, smaller unit than the 100 ms audio frames of chapter 3. After cue one\'s speech ends, its right edge grows with the quiet that accumulates; once 450 ms has built up, the edge closes at 3.35 seconds. That quiet stays with the cue. Cue two only opens when its speech arrives at 3.70 seconds. Its speech ends at 7.40 seconds; its right edge then grows with its own quiet and closes at 7.85 seconds. Step 5 explains that its reported start is backdated 300 ms to 3.40 seconds.',
    zh: '切句器每 10 ms 看一小片，比第 3 章 100 ms 的音频帧更小。第 1 句讲话结束后，右边随累计的安静一点点往后长；累计满 450 ms，就在 3.35 秒合上。这段安静跟着句子留下。第 2 句要等它的讲话在 3.70 秒来到才打开。它的讲话在 7.40 秒结束；右边随它自己的安静一起长，满 450 ms 在 7.85 秒合上。第 5 步再讲它报出的起点往前挪 300 ms 到 3.40 秒。',
  }, {
    en: 'A new cue starts 300 ms before its first speech frame, so the first consonant is not lost. Cue two\'s left edge is drawn by extending 300 ms back from its speech at 3.70 seconds, which lands at 3.40 seconds.',
    zh: '新的一句在第一个讲话帧前 300 ms 开始，这样第一个辅音不会被切掉。第 2 句的左边界，是从 3.70 秒的讲话往回扩 300 ms 得到的，落在 3.40 秒。',
  }, {
    en: 'A constructed nine-second stretch never pauses for 450 ms. At seven seconds the cutter searches the last second for the quietest 100 ms and reports the cut at 6.51 seconds. The rest is 2.49 seconds and becomes the next cue.',
    zh: '构造的九秒连续讲话没有 450 ms 的停顿。到七秒时，切句器在最后 1 秒里找最安静的 100 ms，报告切点在 6.51 秒。剩下 2.49 秒，成为下一句。',
  }, {
    en: 'Voxt sends each cue to the speech model chosen for Transcribe. Cue one returns Good morning and cue two returns See you at noon. A cue whose text is empty is left out.',
    zh: 'Voxt 把每一句送给 Transcribe 选定的语音模型。第一句返回 Good morning，第二句返回 See you at noon。文字为空的句子会被丢掉。',
  }, {
    en: 'The same two cues shown in two formats as previews. SRT keeps a number, the start and end times, and the text of each cue. TXT keeps only the text, one line per cue. The command writes one chosen format per run, not both.',
    zh: '同样的两句，用两种格式预览。SRT 保留编号、起止时间和每句文字；TXT 只保留文字，每句一行。命令每次运行只写其中一种格式，不会两个都写。',
  }, {
    en: 'A constructed talk.srt from an earlier one-cue run sits on disk, and three separate runs start from it. Run A fails recognition at cue one; the command opens no file, so talk.srt keeps its old cue. Run B succeeds and replaces the whole file with the two new cues, 96 bytes. Run C writes once but the disk write fails partway, leaving a 92-byte prefix cut inside cue two. Each run has its own record: zero history rows and no recording kept. Each run also writes one log line; run A\'s line is warning-level because recognition fails, while runs B and C write normal-level lines. In this demo a cue line is `number`, the times, then the text.',
    zh: '磁盘上放着一段构造的 talk.srt，来自更早一次只有一句的运行，三次独立的运行都从它开始。运行 A 在第 1 句识别失败，命令不打开文件，所以 talk.srt 还是旧的那一句。运行 B 成功，用新的两句整份替换，96 字节。运行 C 写了一次盘，中途失败，只留下 92 字节，截在第 2 句里面。每次运行有各自的记录：0 条历史、不留录音。每次运行还各写一行日志；运行 A 那一行因为识别失败是警告级，运行 B、C 写的是正常级。这个例子里每句一行是编号、时间、文字。',
  }, {
    en: 'Dictation writes history only when history is enabled, which is the default. The file route writes no history row and keeps no recording; the record shows 0 history rows and no recording kept. A valid request that reaches the app writes one log line with the audio length and the cue count, never the transcript. Any error the transcription handler returns, such as no speech model installed for Transcribe, a recognition failure, or an upload that ends early, turns that same line into a warning. A dial failure or a malformed request returns before the handler logs anything, and a disk-write failure happens after the line is written, so neither changes it.',
    zh: '听写只在历史开启时写历史，默认开启。文件路线不写历史记录，也不留录音；记录上是 0 条历史、不留录音。应用收下的合法请求写一行日志，记音频长度和句子数，不记识别出的文字。转写处理返回的任何错误——例如 Transcribe 没装语音模型、识别失败、上传提前结束——把那同一行记成警告。拨号失败或请求格式不对时，处理还没写日志就返回；写盘失败发生在这行之后，两者都不改它。',
  }, {
    en: 'The audio goes to the one model set for Transcribe: on this Mac or a configured remote service. A selector shows both choices, but only the chosen model receives each cue\'s audio and the other is marked not selected. The next chapter asks how the on-device model files reach this Mac.',
    zh: '声音送给 Transcribe 选定的那一个模型：本机或配置的远端服务。一个选择器列出两个选项，但每句声音只送给选中的那个，另一个标成未选中。下一章问本机模型的文件怎样到达这台 Mac。',
  }];
  let step = $state(0);
  let clock = $state(0), lap = $state(0), lapMs = $state(0), reduced = $state(false);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    if (step !== 3) { clock = 0; return; }
    // ?clock=<ms> pins the sweep at one instant so audits can assert exact states.
    const pinned = new URLSearchParams(window.location.search).get('clock');
    if (pinned !== null && Number.isFinite(Number(pinned))) { clock = Number(pinned); reduced = true; return; }
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { clock = 8000; return; }
    const SPAN = 8000, SLOW = 1.6, REST = 1400, lapLen = SPAN / SLOW + REST;
    let raf = 0, t0 = 0;
    const tick = (now: number) => {
      if (!t0 || now - t0 >= lapLen) { t0 = now; nextLap(lapLen); }
      clock = Math.min(SPAN, (now - t0) * SLOW);
      raf = requestAnimationFrame(tick);
    };
    clock = 0;
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  });
  // Mechanism values make an animated step change an object the reader can point
  // at, not just reveal new lines: the send bar fills, the answer count climbs, and
  // the write status advances. Each value is a pure function of the phase.
  // 64,000-byte reads: cue 1's reply arrives after two reads (128,000 B) in Step 3,
  // so the sent bar must be at 0.5 when the first reply appears.
  const sendFrac = $derived([0, 0, 0.25, 0.5, 0.75, 1][Math.min(phase, 5)]);
  const sentBytes = $derived(Math.round(VOXT_TRANSCRIBE_PCM_BYTES * sendFrac));
  const answeredCues = $derived([0, 1, 1, 2, 2, 2][Math.min(phase, 5)]);
  const decodeFrac = $derived([0, 0.5, 1, 1, 1, 1][Math.min(phase, 5)]);
  // Step 8 shows two format *previews* of the same cues; the command writes one
  // chosen format per run (Write selects FormatText or FormatSRT), not both.
  const previewStatus = $derived([
    'preview: SRT · cue 1', 'preview: SRT · cue 2', 'preview: SRT · ready', 'preview: TXT · one line a cue', 'preview: TXT · ready', 'preview: TXT · ready',
  ][Math.min(phase, 5)]);
  const previewStatusZh = $derived([
    '预览 SRT · 第 1 句', '预览 SRT · 第 2 句', '预览 SRT · 好', '预览 TXT · 每句一行', '预览 TXT · 好', '预览 TXT · 好',
  ][Math.min(phase, 5)]);
  const workNow = $derived(phase === 0 || phase === 2);
  const run = $derived(['A', 'B', 'C'][Math.min(phase, 2)]);
  // Steps 0–2 and 4–10 loop a phase build-up: Step 0 shows the two routes, then the file's input
  // and transcribe, then its output; Step 1 shows the file, then the converter, then the decoded
  // bytes, then the size comparison; Step 2 shows the socket route, then the request, then the PCM
  // going, then the replies coming back; Step 4 shows the waveform, then cue 2's early bracket,
  // then the 300 ms head start, then the numbers; Step 5 shows the speech with no pause, then the
  // zoomed search with representative candidate windows held one per phase and the lowest-RMS
  // one kept, then the reported cut, then the two cues it makes; Step 6 sends cue 1, returns its text,
  // sends cue 2, returns its text, then notes empty answers; Step 7 builds the SRT panel cue by
  // cue, then the TXT panel; Step 8 shows talk.srt unchanged after the failed cue, then rewritten
  // once after success, then cut short by a failed write, with the job's record beside it; Step 9
  // shows the record's three fields, then the one log line, then what it contains;
  // Step 10 shows the audio, then the Transcribe selector, then the one chosen provider with the
  // other marked unselected, then the closing question. Step 3 has its own clock sweep instead.
  const STEP_PHASES: Record<number, number> = { 0: 3, 1: 4, 2: 6, 4: 4, 5: 6, 6: 5, 7: 5, 8: 3, 9: 3, 10: 4 };
  const PHASE_MS = 900, REST_MS = 2200;
  let phase = $state(0);
  $effect(() => {
    const count = STEP_PHASES[step];
    if (count === undefined) { phase = 0; return; }
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { phase = count - 1; return; }
    const lapLen = count * PHASE_MS + REST_MS;
    let timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      phase = 0;
      timers = [
        ...Array.from({ length: count - 1 }, (_, i) => setTimeout(() => (phase = i + 1), (i + 1) * PHASE_MS)),
        setTimeout(run, lapLen),
      ];
      nextLap(lapLen);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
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
  const H = $derived((phone ? [810, 760, 820, 760, 760, 500, 760, 650, 720, 620, 540] : [470, 430, 450, 460, 450, 424, 430, 470, 440, 470, 460])[step]);

  const srt = (ms: number) => {
    const h = Math.floor(ms / 3_600_000);
    const m = Math.floor(ms / 60_000) % 60;
    const s = Math.floor(ms / 1000) % 60;
    const r = ms % 1000;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')},${String(r).padStart(3, '0')}`;
  };
  const sec = (ms: number) => (ms / 1000).toFixed(2);
  const arrow = '-->';
  const requestLine = JSON.stringify({ op: 'transcribe', bytes: VOXT_TRANSCRIBE_PCM_BYTES });
  const requestSplit = requestLine.indexOf('"bytes"');
  const requestHead = requestLine.slice(0, requestSplit);
  const requestTail = requestLine.slice(requestSplit);
  const replyLines = ['{"segment": …}', '{"segment": …}', `{"done":true,"count":${VOXT_TRANSCRIBE_CUE_COUNT}}`];
  const pcm = VOXT_TRANSCRIBE_PCM_BYTES.toLocaleString('en-US');
  const photoCount = Math.round(VOXT_TRANSCRIBE_MEETING_MB / VOXT_TRANSCRIBE_PHOTO_MB);
  const searchStartMs = VOXT_CUTTER_MAX_SEGMENT_S * 1000 - VOXT_CUTTER_QUIET_SEARCH_MS;
  const searchEndMs = VOXT_CUTTER_MAX_SEGMENT_S * 1000;
  const quietFromMs = VOXT_TRANSCRIBE_INPUT_QUIET_MS - VOXT_CUTTER_QUIET_WINDOW_MS / 2;
  const quietToMs = VOXT_TRANSCRIBE_INPUT_QUIET_MS + VOXT_CUTTER_QUIET_WINDOW_MS / 2;
  // Constructed frame RMS on the pinned 800 speech gate: every non-trough frame is at or
  // above 800, so 6.00–6.44 s never reaches 450 ms of quiet and the 7 s cap still calls
  // cutAtQuietest. Only the 100 ms trough is quiet. Bar heights are a separate visual scale.
  const SPEECH_GATE = VOXT_CUTTER_SPEECH_RMS;
  const QUIET_FRAME_RMS = 40;
  const frameRmsAt = (ms: number) => {
    if (ms >= quietFromMs && ms <= quietToMs) return QUIET_FRAME_RMS;
    const d = Math.min(500, Math.abs(ms - VOXT_TRANSCRIBE_INPUT_QUIET_MS));
    return SPEECH_GATE + Math.round((160 * d) / 500);
  };
  const barHeightAt = (ms: number) => {
    const r = frameRmsAt(ms);
    return r < SPEECH_GATE ? 3 : 18 + Math.round(((r - SPEECH_GATE) / 160) * 24);
  };
  const rmsOver = (leftMs: number) => {
    let sum = 0, n = 0;
    for (let t = leftMs; t < leftMs + VOXT_CUTTER_QUIET_WINDOW_MS; t += VOXT_CUTTER_FRAME_MS) {
      const a = frameRmsAt(t);
      sum += a * a; n += 1;
    }
    return Math.sqrt(sum / Math.max(1, n));
  };
  // Representative candidate windows held one per phase, so each can be read; phase 0 has none.
  const SCAN_LEFTS = [searchStartMs, 6100, 6300, 6450, 6460, 6900];
  const candLeft = $derived(SCAN_LEFTS[Math.min(phase, SCAN_LEFTS.length - 1)]);
  const candRms = $derived(rmsOver(candLeft));
  const bestOf = $derived.by(() => {
    let bl = searchStartMs, br = Number.POSITIVE_INFINITY;
    for (let l = searchStartMs; l <= candLeft + 0.001; l += VOXT_CUTTER_FRAME_MS) {
      const r = rmsOver(l);
      if (r < br) { br = r; bl = l; }
    }
    return { left: bl, rms: br };
  });
  const tieNow = $derived(candLeft === 6460 && bestOf.left === 6450);
  // Step 4 grows cue 1's right edge with the quiet and closes it once 450 ms has built
  // up; step 5 derives cue 2's left edge by extending 300 ms back from its speech.
  const cue1EndMs = VOXT_TRANSCRIBE_CUE_ENDS_MS[0];
  const speechEnd0Ms = VOXT_TRANSCRIBE_SPEECH_ENDS_MS[0];
  const cue1RightMs = $derived(Math.min(clock, cue1EndMs));
  const quietBuiltMs = $derived(Math.max(0, Math.min(clock - speechEnd0Ms, VOXT_CUTTER_SILENCE_MS)));
  const cue1Closed = $derived(clock >= cue1EndMs);
  const quietStarted = $derived(clock >= speechEnd0Ms);
  const cue2Open = $derived(clock >= VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1]);
  const cue2EndMs = VOXT_TRANSCRIBE_CUE_ENDS_MS[1];
  const speech2EndMs = VOXT_TRANSCRIBE_SPEECH_ENDS_MS[1];
  const cue2RightMs = $derived(Math.min(clock, cue2EndMs));
  const cue2Closed = $derived(clock >= cue2EndMs);
  const cue2QuietMs = $derived(Math.max(0, Math.min(clock - speech2EndMs, VOXT_CUTTER_SILENCE_MS)));
  // Coarse phase for the transcript's settle check; the animation itself is the clock.
  const pausePhase = $derived(clock >= cue2EndMs ? 4 : clock >= VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1] ? 3 : clock >= cue1EndMs ? 2 : quietStarted ? 1 : 0);
  const prerollFrac = $derived([0, 0.5, 1, 1][Math.min(phase, 3)]);
  const secX = (ms: number) => 40 + (ms / 1000) * 80;
  const secXPhone = (ms: number) => 20 + (ms / 1000) * 32.5;
  // Step 5's cue-2 bracket left edge moves with the preroll, from the speech onset
  // (3.70 s) toward the backdated start (3.40 s), not a fixed line.
  const cue2BracketX = $derived(secX(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1]) - prerollFrac * (secX(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1]) - secX(VOXT_TRANSCRIBE_CUE_STARTS_MS[1])));
  const cue2BracketXPhone = $derived(secXPhone(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1]) - prerollFrac * (secXPhone(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1]) - secXPhone(VOXT_TRANSCRIBE_CUE_STARTS_MS[1])));
</script>

<figure class="viz" data-animation-step={step in STEP_PHASES || step === 3 ? step : undefined} data-animation-phase={step === 3 ? pausePhase : step in STEP_PHASES ? phase : undefined} data-animation-final-phase={step === 3 ? 4 : step in STEP_PHASES ? STEP_PHASES[step] - 1 : undefined} data-pause-state={step === 3 ? (cue1Closed ? 'closed' : quietStarted ? 'quiet' : 'speech') : undefined} data-quiet-ms={step === 3 ? Math.round(quietBuiltMs) : undefined} data-clock-ms={step === 3 ? Math.round(clock) : undefined} data-cue2-state={step === 3 ? (cue2Open ? (cue2Closed ? 'closed' : 'open') : 'none') : undefined} data-cue2-quiet-ms={step === 3 ? Math.round(cue2QuietMs) : undefined}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="ft-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
        <marker id="ft-arrow-accent" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" />
        </marker>
        <marker id="ft-arrow-gen" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--gen)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('TWO ROUTES TO TEXT', '两条得到文字的路')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t(phone ? 'dictation → cursor · recording → a file' : 'dictation ends at a cursor · a recording’s text can end in a file', phone ? '听写到光标 · 录音落成文件' : '听写落到光标 · 录音的文字可以落成文件')}</text>

        {#if !phone}
          <rect x="20" y="70" width="330" height="280" rx="12" fill="var(--bg)" stroke="var(--accent)" />
          <text x="185" y="94" text-anchor="middle" class="label">{t('DICTATION · TO THE CURSOR', '听写 · 到光标')}</text>
          <rect x="45" y="110" width="280" height="50" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="185" y="131" text-anchor="middle" class="detail">{t('microphone + helper (Ch. 2–3)', '麦克风 + helper（第 2–3 章）')}</text>
          <text x="185" y="149" text-anchor="middle" class="detail">{t('16 kHz audio frames', '16 kHz 音频帧')}</text>
          <line x1="185" y1="160" x2="185" y2="185" stroke="var(--muted)" stroke-width="2" marker-end="url(#ft-arrow)" />
          <rect x="45" y="193" width="280" height="60" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="185" y="215" text-anchor="middle" class="label">{t('one dictation session', '一次听写 session')}</text>
          <text x="185" y="237" text-anchor="middle" class="detail">{t('model → cleanup → history?', '模型 → 整理 → 历史？')}</text>
          <line x1="185" y1="253" x2="185" y2="278" stroke="var(--muted)" stroke-width="2" marker-end="url(#ft-arrow)" />
          <rect x="45" y="286" width="280" height="52" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="185" y="309" text-anchor="middle" class="label">{t('TEXT AT THE CURSOR', '光标处的文字')}</text>
          <text x="185" y="328" text-anchor="middle" class="detail">{t('history row if enabled', '历史开启时写一条')}</text>

          <rect x="370" y="70" width="330" height="280" rx="12" fill="var(--bg)" stroke="var(--gen)" />
          <text x="535" y="94" text-anchor="middle" class="label amber">{t('FILE · TO A FILE', '文件 · 到文件')}</text>
          {#if phase >= 1}
            <rect x="395" y="110" width="280" height="50" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="535" y="131" text-anchor="middle" class="detail">{t('a meeting you recorded', '你录好的一场会议')}</text>
            <text x="535" y="149" text-anchor="middle" class="detail">{t('1 hour of sound · on disk', '1 小时的声音 · 在磁盘上')}</text>
            <line x1="535" y1="160" x2="535" y2="185" stroke="var(--muted)" stroke-width="2" marker-end="url(#ft-arrow)" />
            <rect x="395" y="193" width="280" height="60" rx="9" fill="var(--bg)" stroke="var(--line)" />
            <text x="535" y="215" text-anchor="middle" class="label">{t('Voxt transcribe', 'Voxt transcribe')}</text>
            <text x="535" y="237" text-anchor="middle" class="detail">{t('reuses Transcribe\'s model, no session', '复用 Transcribe 的模型，不开 session')}</text>
          {/if}
          {#if phase >= 2}
            <line x1="535" y1="253" x2="535" y2="278" stroke="var(--muted)" stroke-width="2" marker-end="url(#ft-arrow)" />
            <rect x="395" y="286" width="280" height="52" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="535" y="309" text-anchor="middle" class="label amber">{t('TEXT IN A FILE', '文件里的文字')}</text>
            <text x="535" y="328" text-anchor="middle" class="detail">{t('kept on disk', '存在磁盘上')}</text>

            <text x="28" y="370" class="pt">·</text>
            <text x="38" y="370" class="detail">{t(`a one-hour meeting is ${VOXT_TRANSCRIBE_MEETING_SECONDS.toLocaleString('en-US')} s of sound`, `一小时的会议是 ${VOXT_TRANSCRIBE_MEETING_SECONDS.toLocaleString('en-US')} 秒的声音`)}</text>
            <text x="38" y="392" class="detail">{t(`decoded = unpacked into raw sound: ${VOXT_TRANSCRIBE_MEETING_MB.toFixed(1)} MB ≈ ${photoCount} phone photos; Step 2 counts the bytes`, `解码 = 展开成原始声音：${VOXT_TRANSCRIBE_MEETING_MB.toFixed(1)} MB，约 ${photoCount} 张手机照片；第 2 步算这笔账`)}</text>
            <text x="28" y="414" class="pt">·</text>
            <text x="38" y="414" class="detail">{t('both use Voxt and a speech model', '两条都用 Voxt 和语音模型')}</text>
            <text x="28" y="436" class="pt">·</text>
            <text x="38" y="436" class="detail">{t('the file route skips the session, cleanup and history row', '文件路线不经过 session、整理和历史记录')}</text>
          {/if}
          {#if phase >= 1}
            <rect x="392" y={phase >= 2 ? 283 : 107} width="286" height={phase >= 2 ? 58 : 56} rx="10" fill="none" stroke="var(--accent)" stroke-width="2.5" />
          {/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Orange marks the route this chapter follows.', '橙色是本章要走的路线。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {:else}
          <rect x="15" y="68" width="270" height="250" rx="12" fill="var(--bg)" stroke="var(--accent)" />
          <text x="150" y="92" text-anchor="middle" class="label">{t('DICTATION · TO THE CURSOR', '听写 · 到光标')}</text>
          <rect x="30" y="106" width="240" height="44" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="150" y="133" text-anchor="middle" class="detail">{t('microphone + helper', '麦克风 + helper')}</text>
          <line x1="150" y1="150" x2="150" y2="170" stroke="var(--muted)" stroke-width="2" marker-end="url(#ft-arrow)" />
          <rect x="30" y="178" width="240" height="52" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="200" text-anchor="middle" class="label">{t('one dictation session', '一次听写 session')}</text>
          <text x="150" y="219" text-anchor="middle" class="detail">{t('model → cleanup → history?', '模型 → 整理 → 历史？')}</text>
          <line x1="150" y1="230" x2="150" y2="250" stroke="var(--muted)" stroke-width="2" marker-end="url(#ft-arrow)" />
          <rect x="30" y="258" width="240" height="48" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="150" y="280" text-anchor="middle" class="label">{t('TEXT AT THE CURSOR', '光标处的文字')}</text>
          <text x="150" y="297" text-anchor="middle" class="detail">{t('history row if enabled', '历史开启时写一条')}</text>

          <rect x="15" y="330" width="270" height="250" rx="12" fill="var(--bg)" stroke="var(--gen)" />
          <text x="150" y="354" text-anchor="middle" class="label amber">{t('FILE · TO A FILE', '文件 · 到文件')}</text>
          {#if phase >= 1}
            <rect x="30" y="368" width="240" height="44" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="395" text-anchor="middle" class="detail">{t('1-hour meeting · a recording', '1 小时会议的录音')}</text>
            <line x1="150" y1="412" x2="150" y2="432" stroke="var(--muted)" stroke-width="2" marker-end="url(#ft-arrow)" />
            <rect x="30" y="440" width="240" height="52" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="150" y="462" text-anchor="middle" class="label">{t('Voxt transcribe', 'Voxt transcribe')}</text>
            <text x="150" y="481" text-anchor="middle" class="detail">{t('Transcribe\'s model, no session', 'Transcribe 的模型，不开 session')}</text>
          {/if}
          {#if phase >= 2}
            <line x1="150" y1="492" x2="150" y2="512" stroke="var(--muted)" stroke-width="2" marker-end="url(#ft-arrow)" />
            <rect x="30" y="520" width="240" height="48" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="542" text-anchor="middle" class="label amber">{t('TEXT IN A FILE', '文件里的文字')}</text>
            <text x="150" y="559" text-anchor="middle" class="detail">{t('kept on disk', '存在磁盘上')}</text>

            <text x="20" y="606" class="pt">·</text>
            <text x="30" y="606" class="detail">{t(`a one-hour meeting is ${VOXT_TRANSCRIBE_MEETING_SECONDS.toLocaleString('en-US')} s of sound`, `一小时的会议是 ${VOXT_TRANSCRIBE_MEETING_SECONDS.toLocaleString('en-US')} 秒的声音`)}</text>
            <text x="30" y="628" class="detail">{t('decoded = unpacked into raw sound:', '解码 = 展开成原始声音：')}</text>
            <text x="30" y="650" class="detail">{t(`${VOXT_TRANSCRIBE_MEETING_MB.toFixed(1)} MB ≈ ${photoCount} photos (Step 2)`, `${VOXT_TRANSCRIBE_MEETING_MB.toFixed(1)} MB，约 ${photoCount} 张手机照片（第 2 步）`)}</text>
            <text x="20" y="672" class="pt">·</text>
            <text x="30" y="672" class="detail">{t('both use Voxt and a speech model', '两条都用 Voxt 和语音模型')}</text>
            <text x="20" y="694" class="pt">·</text>
            <text x="30" y="694" class="detail">{t('the file route skips the session,', '文件路线不经过 session、')}</text>
            <text x="30" y="716" class="detail">{t('cleanup and history row', '整理和历史记录')}</text>
          {/if}
          {#if phase >= 1}
            <rect x="27" y={phase >= 2 ? 517 : 365} width="246" height={phase >= 2 ? 51 : 47} rx="9" fill="none" stroke="var(--accent)" stroke-width="2.5" />
          {/if}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Orange marks the route this chapter follows.', '橙色是本章要走的路线。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {/if}
      {:else if step === 1}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('DECODE THE FILE TO PCM', '把文件转成 PCM')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t(phone ? 'PCM = raw sound · mono · 16-bit = 2 B' : 'PCM = raw sound the model reads; mono = one channel; 16-bit = 2 bytes a sample', 'PCM = 原始声音；单声道 = 一条；16 位 = 每个采样 2 字节')}</text>
        {#if !phone}
          <rect x="20" y="80" width="150" height="78" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="95" y="108" text-anchor="middle" class="label amber">talk.m4a</text>
          <text x="95" y="132" text-anchor="middle" class="detail">8 s {t('of sound', '声音')}</text>
          {#if phase >= 1}
            <line x1="172" y1="119" x2="212" y2="119" stroke="var(--muted)" stroke-width="2" marker-end="url(#ft-arrow)" />
            <rect x="218" y="70" width="230" height="98" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="333" y="94" text-anchor="middle" class="label">{t('Mac sound tool', 'Mac 声音工具')}</text>
            <text x="333" y="115" text-anchor="middle" class="detail">{t('macOS\'s own converter', 'Mac 自带的转换器')}</text>
            <text x="333" y="136" text-anchor="middle" class="mono">{t('16 kHz · mono · 16-bit', '16 kHz · 单声道 · 16 位')}</text>
            <rect x="232" y="150" width="202" height="6" rx="3" fill="var(--line)" />
            <rect x="232" y="150" width={Math.max(2, 202 * decodeFrac)} height="6" rx="3" fill="var(--accent)" />
          {/if}
          {#if phase >= 2}
            <line x1="450" y1="119" x2="490" y2="119" stroke="var(--muted)" stroke-width="2" marker-end="url(#ft-arrow)" />
            <rect x="496" y="80" width="204" height="78" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="598" y="108" text-anchor="middle" class="label">audio.wav</text>
            <text x="598" y="132" text-anchor="middle" class="detail">{t('temporary file', '临时文件')}</text>

            <rect x="70" y="200" width="580" height="140" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="360" y="226" text-anchor="middle" class="formula">{VOXT_TRANSCRIBE_DEMO_SECONDS} s × {VOXT_CAPTURE_SAMPLE_RATE.toLocaleString('en-US')} × {VOXT_PCM_BYTES_PER_SAMPLE} B = {pcm} B PCM</text>
            <text x="360" y="255" text-anchor="middle" class="formula">+ {VOXT_WAV_HEADER_BYTES} B {t('file header', '文件头')} = {VOXT_TRANSCRIBE_WAV_BYTES.toLocaleString('en-US')} B</text>
          {/if}
          {#if phase >= 3}
            <text x="360" y="282" text-anchor="middle" class="detail">{t('about 256 KB, smaller than one phone photo', '约 256 KB，比一张手机照片小')}</text>
            <text x="360" y="308" text-anchor="middle" class="formula">{t(`one hour: ${VOXT_TRANSCRIBE_MEETING_SECONDS.toLocaleString('en-US')} × ${VOXT_CAPTURE_SAMPLE_RATE.toLocaleString('en-US')} × ${VOXT_PCM_BYTES_PER_SAMPLE} B`, `一小时：${VOXT_TRANSCRIBE_MEETING_SECONDS.toLocaleString('en-US')} × ${VOXT_CAPTURE_SAMPLE_RATE.toLocaleString('en-US')} × ${VOXT_PCM_BYTES_PER_SAMPLE} B`)}</text>
            <text x="360" y="330" text-anchor="middle" class="formula">{t(`= ${VOXT_TRANSCRIBE_MEETING_BYTES.toLocaleString('en-US')} B = ${VOXT_TRANSCRIBE_MEETING_MB.toFixed(1)} MB (≈${photoCount} photos at ${VOXT_TRANSCRIBE_PHOTO_MB} MB each)`, `= ${VOXT_TRANSCRIBE_MEETING_BYTES.toLocaleString('en-US')} B = ${VOXT_TRANSCRIBE_MEETING_MB.toFixed(1)} MB（每张 ${VOXT_TRANSCRIBE_PHOTO_MB} MB，≈${photoCount} 张）`)}</text>
          {/if}
          <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Constructed 8-second example; the temporary file is deleted after reading the PCM.', '构造的 8 秒例子；命令读完 PCM 后就删掉临时文件。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {:else}
          <rect x="40" y="70" width="220" height="62" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="150" y="95" text-anchor="middle" class="label amber">talk.m4a · 8 s</text>
          <text x="150" y="116" text-anchor="middle" class="detail">{t('on disk', '磁盘上')}</text>
          {#if phase >= 1}
            <line x1="150" y1="132" x2="150" y2="158" stroke="var(--muted)" stroke-width="2" marker-end="url(#ft-arrow)" />
            <rect x="30" y="166" width="240" height="92" rx="9" fill="var(--bg)" stroke="var(--accent)" />
            <text x="150" y="190" text-anchor="middle" class="label">{t('Mac sound tool', 'Mac 声音工具')}</text>
            <text x="150" y="211" text-anchor="middle" class="detail">{t('macOS\'s own converter', 'Mac 自带的转换器')}</text>
            <text x="150" y="232" text-anchor="middle" class="mono">{t('16 kHz · mono · 16-bit', '16 kHz · 单声道 · 16 位')}</text>
            <rect x="44" y="240" width="212" height="6" rx="3" fill="var(--line)" />
            <rect x="44" y="240" width={Math.max(2, 212 * decodeFrac)} height="6" rx="3" fill="var(--accent)" />
          {/if}
          {#if phase >= 2}
            <line x1="150" y1="258" x2="150" y2="284" stroke="var(--muted)" stroke-width="2" marker-end="url(#ft-arrow)" />
            <rect x="40" y="292" width="220" height="60" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="316" text-anchor="middle" class="label">audio.wav</text>
            <text x="150" y="337" text-anchor="middle" class="detail">{t('temporary file', '临时文件')}</text>

            <rect x="20" y="380" width="260" height="230" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="150" y="406" text-anchor="middle" class="formula">{VOXT_TRANSCRIBE_DEMO_SECONDS} s × {VOXT_CAPTURE_SAMPLE_RATE.toLocaleString('en-US')} × {VOXT_PCM_BYTES_PER_SAMPLE} B</text>
            <text x="150" y="434" text-anchor="middle" class="formula">= {pcm} B PCM</text>
            <text x="150" y="466" text-anchor="middle" class="formula">+ {VOXT_WAV_HEADER_BYTES} B {t('header', '文件头')}</text>
            <text x="150" y="494" text-anchor="middle" class="formula">= {VOXT_TRANSCRIBE_WAV_BYTES.toLocaleString('en-US')} B</text>
          {/if}
          {#if phase >= 3}
            <text x="150" y="526" text-anchor="middle" class="detail">{t('about 256 KB', '约 256 KB，比一张手机照片小')}</text>
            <text x="150" y="552" text-anchor="middle" class="formula">{t(`one hour: ${VOXT_TRANSCRIBE_MEETING_SECONDS.toLocaleString('en-US')} × ${VOXT_CAPTURE_SAMPLE_RATE.toLocaleString('en-US')} × ${VOXT_PCM_BYTES_PER_SAMPLE} B`, `一小时：${VOXT_TRANSCRIBE_MEETING_SECONDS.toLocaleString('en-US')} × ${VOXT_CAPTURE_SAMPLE_RATE.toLocaleString('en-US')} × ${VOXT_PCM_BYTES_PER_SAMPLE} B`)}</text>
            <text x="150" y="574" text-anchor="middle" class="formula">{t(`= ${VOXT_TRANSCRIBE_MEETING_BYTES.toLocaleString('en-US')} B = ${VOXT_TRANSCRIBE_MEETING_MB.toFixed(1)} MB`, `= ${VOXT_TRANSCRIBE_MEETING_BYTES.toLocaleString('en-US')} B = ${VOXT_TRANSCRIBE_MEETING_MB.toFixed(1)} MB`)}</text>
            <text x="150" y="596" text-anchor="middle" class="detail">{t(`≈${photoCount} photos at ${VOXT_TRANSCRIBE_PHOTO_MB} MB each`, `每张 ${VOXT_TRANSCRIBE_PHOTO_MB} MB 的手机照片，≈${photoCount} 张`)}</text>
          {/if}
          <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Constructed 8 s example; file deleted after reading.', '构造的 8 秒例子；读完删掉临时文件。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {/if}
      {:else if step === 2}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('SEND THE PCM TO THE RUNNING APP', '把 PCM 送给运行中的应用')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('socket = a door between two programs on this Mac', 'socket = 同一台 Mac 上两个程序之间的一扇门')}</text>
        {#if !phone}
          <rect x="20" y="72" width="170" height="64" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="105" y="96" text-anchor="middle" class="label amber">{t('the command', '命令')}</text>
          <text x="105" y="118" text-anchor="middle" class="mono">Voxt transcribe</text>
          <line x1="192" y1="104" x2="214" y2="104" stroke="var(--muted)" stroke-width="2" marker-end="url(#ft-arrow)" />
          <rect x="220" y="80" width="130" height="48" rx="24" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="285" y="100" text-anchor="middle" class="label">transcribe.sock</text>
          <text x="285" y="118" text-anchor="middle" class="detail">{t('your account only', '只有你的账户')}</text>
          <line x1="352" y1="104" x2="374" y2="104" stroke="var(--muted)" stroke-width="2" marker-end="url(#ft-arrow)" />
          <rect x="380" y="72" width="320" height="64" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="540" y="96" text-anchor="middle" class="label">{t('running Voxt', '运行中的 Voxt')}</text>
          <text x="540" y="118" text-anchor="middle" class="detail">{t('picks Transcribe\'s model', '选 Transcribe 的模型')}</text>

          {#if phase >= 1}
            <text x="36" y="150" class="mono">{requestLine}</text>
          {/if}
          {#if phase >= 2}
            <rect x="20" y="164" width="680" height="186" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 4" />
            <text x="36" y="194" class="label">{t('PCM →', 'PCM →')}</text>
            <rect x="110" y="180" width="550" height="20" rx="4" fill="var(--bg)" stroke="var(--line)" />
            <rect x="110" y="180" width={Math.max(2, 550 * sendFrac)} height="20" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            <line x1="660" y1="190" x2="676" y2="190" stroke="var(--accent)" stroke-width="2" marker-end="url(#ft-arrow-accent)" />
            {#if sendFrac >= 1}
              <text x="400" y="220" text-anchor="middle" class="detail">{t(`${pcm} bytes, all sent`, `${pcm} 字节，全部送完`)}</text>
            {:else}
              <text x="400" y="220" text-anchor="middle" class="detail">{t(`${sentBytes.toLocaleString('en-US')} of ${pcm} B sent`, `${sentBytes.toLocaleString('en-US')} / ${pcm} 字节已送`)}</text>
            {/if}
          {/if}
          {#if phase >= 3}
            <text x="36" y="252" class="label">{t('← one reply per piece of speech', '← 每段讲话一行回复')}</text>
            <line x1="660" y1="258" x2="110" y2="258" stroke="var(--accent)" stroke-width="2" marker-end="url(#ft-arrow-accent)" />
            <text x="120" y="286" class="mono">{replyLines[0]}</text>
          {/if}
          {#if phase >= 4}
            <text x="120" y="308" class="mono">{replyLines[1]}</text>
          {/if}
          {#if phase >= 5}
            <text x="120" y="330" class="mono">{replyLines[2]}</text>
            <text x="36" y="350" class="detail">{t('op = action · segment = one cue · done + count = finished, how many', 'op = 要做什么 · segment = 一句 · done + count = 完成和句数')}</text>
          {/if}
          <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('No network port; only your account can open it; Voxt reads none of your folders.', '没有网络端口；只有你的账户能打开；Voxt 不读你的文件夹。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {:else}
          <rect x="30" y="70" width="240" height="62" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="150" y="94" text-anchor="middle" class="label amber">{t('the command', '命令')}</text>
          <text x="150" y="116" text-anchor="middle" class="mono">Voxt transcribe</text>
          <line x1="150" y1="134" x2="150" y2="154" stroke="var(--muted)" stroke-width="2" marker-end="url(#ft-arrow)" />
          <rect x="70" y="158" width="160" height="48" rx="24" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="150" y="178" text-anchor="middle" class="label">transcribe.sock</text>
          <text x="150" y="196" text-anchor="middle" class="detail">{t('your account only', '只有你的账户')}</text>
          <line x1="150" y1="208" x2="150" y2="228" stroke="var(--muted)" stroke-width="2" marker-end="url(#ft-arrow)" />
          <rect x="30" y="232" width="240" height="56" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="255" text-anchor="middle" class="label">{t('running Voxt', '运行中的 Voxt')}</text>
          <text x="150" y="275" text-anchor="middle" class="detail">{t('picks Transcribe\'s model', '选 Transcribe 的模型')}</text>

          {#if phase >= 1}
            <text x="26" y="316" class="mono small">{requestHead}</text>
            <text x="26" y="336" class="mono small">{requestTail}</text>
          {/if}
          {#if phase >= 2}
            <rect x="15" y="348" width="270" height="290" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 4" />
            <text x="26" y="374" class="label">PCM →</text>
            <rect x="30" y="384" width="240" height="18" rx="4" fill="var(--bg)" stroke="var(--line)" />
            <rect x="30" y="384" width={Math.max(2, 240 * sendFrac)} height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            <line x1="270" y1="393" x2="282" y2="393" stroke="var(--accent)" stroke-width="2" marker-end="url(#ft-arrow-accent)" />
            {#if sendFrac >= 1}
              <text x="150" y="414" text-anchor="middle" class="detail">{t(`${pcm} bytes, all sent`, `${pcm} 字节，全部送完`)}</text>
            {:else}
              <text x="150" y="414" text-anchor="middle" class="detail">{t(`${sentBytes.toLocaleString('en-US')} / ${pcm} B sent`, `${sentBytes.toLocaleString('en-US')} / ${pcm} 字节已送`)}</text>
            {/if}
          {/if}
          {#if phase >= 3}
            <text x="26" y="444" class="label">← {t('one reply per piece', '每段讲话一行回复')}</text>
            <line x1="270" y1="450" x2="30" y2="450" stroke="var(--accent)" stroke-width="2" marker-end="url(#ft-arrow-accent)" />
            <text x="36" y="474" class="mono small">{replyLines[0]}</text>
          {/if}
          {#if phase >= 4}
            <text x="36" y="496" class="mono small">{replyLines[1]}</text>
          {/if}
          {#if phase >= 5}
            <text x="36" y="518" class="mono small">{replyLines[2]}</text>
            <text x="36" y="536" class="detail">{t('op = action · segment = one cue', 'op = 要做什么 · segment = 一句')}</text>
            <text x="36" y="556" class="detail">{t('done + count = finished, how many', 'done + count = 完成和句数')}</text>
          {/if}
          <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('No network port; only your account can open it.', '没有网络端口；只有你的账户能打开。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {/if}
      {:else if step === 3}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('A PAUSE ENDS A CUE', '停顿结束一句')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('cue = one stretch of speech sent to the model', '一句 = 送去模型的一段讲话')}</text>
        {#if !phone}
          <text x="174" y="84" text-anchor="middle" class="label">{t('CUE 1', '第 1 句')}{cue1Closed ? ` 0.00–${sec(cue1EndMs)} s` : ''}</text>
          <line x1="40" y1="96" x2={secX(cue1RightMs)} y2="96" stroke="var(--accent)" stroke-width="2" />
          <line x1="40" y1="90" x2="40" y2="102" stroke="var(--accent)" stroke-width="2" />
          <line data-role="cue1-end" x1={secX(cue1RightMs)} y1="90" x2={secX(cue1RightMs)} y2="102" stroke="var(--accent)" stroke-width="2" />
          {#if cue2Open}
            <text data-role="cue2-label" x="500" y="84" text-anchor="middle" class="label">{cue2Closed ? t(`CUE 2 · ends ${sec(cue2EndMs)} s`, `第 2 句 · ${sec(cue2EndMs)} 秒结束`) : t('CUE 2 · opens at speech', '第 2 句 · 讲话到了才开')}</text>
            <line data-role="cue2-open" x1={secX(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1])} y1="96" x2={secX(cue2RightMs)} y2="96" stroke="var(--accent)" stroke-width="2" />
            <line x1={secX(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1])} y1="90" x2={secX(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1])} y2="102" stroke="var(--accent)" stroke-width="2" />
            <line data-role="cue2-end" x1={secX(cue2RightMs)} y1="90" x2={secX(cue2RightMs)} y2="102" stroke="var(--accent)" stroke-width="2" />
            {#if clock >= speech2EndMs}
              <rect data-role="cue2-quiet" x={secX(speech2EndMs)} y="182" width={Math.max(0, secX(cue2RightMs) - secX(speech2EndMs))} height="12" fill="var(--gen-soft)" stroke="var(--gen)" />
            {/if}
          {/if}
          {#each Array.from({ length: 160 }, (_, i) => i) as i}
            {@const time = i / 20}
            {@const speech = (time <= VOXT_TRANSCRIBE_SPEECH_ENDS_MS[0] / 1000) || (time >= VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1] / 1000 && time <= VOXT_TRANSCRIBE_SPEECH_ENDS_MS[1] / 1000)}
            {@const height = speech ? 10 + (i * 13 % 40) : 3}
            <line x1={40 + i * 4} y1={150 - height / 2} x2={40 + i * 4} y2={150 + height / 2}
              stroke={speech ? 'var(--accent)' : 'var(--line)'} stroke-width="3" stroke-linecap="round" />
          {/each}
          <line x1={secX(clock)} y1="128" x2={secX(clock)} y2="172" stroke="var(--fg)" stroke-width="2" />
          <circle cx={secX(clock)} cy="124" r="4" fill="var(--fg)" />
          {#if clock >= speechEnd0Ms}
            <rect data-role="quiet-build" x={secX(speechEnd0Ms)} y="182" width={Math.max(0, secX(cue1RightMs) - secX(speechEnd0Ms))} height="12" fill="var(--gen-soft)" stroke="var(--gen)" />
          {/if}
          {#if cue1Closed}
            <rect x={secX(speechEnd0Ms)} y="182" width={secX(cue1EndMs) - secX(speechEnd0Ms)} height="12" fill="none" stroke="var(--fg)" stroke-width="2" />
          {/if}
          <text data-role="quiet-count" x="290" y="214" text-anchor="middle" class="detail amber">{!quietStarted ? t('quiet has not started', '安静还没开始') : t(`quiet ${Math.round(quietBuiltMs)} / ${VOXT_CUTTER_SILENCE_MS} ms`, `安静 ${Math.round(quietBuiltMs)} / ${VOXT_CUTTER_SILENCE_MS} ms`)}</text>
          <text data-role="quiet-state" x="290" y="232" text-anchor="middle" class="detail">{cue1Closed ? t(`${VOXT_CUTTER_SILENCE_MS} ms closes cue 1 at ${sec(cue1EndMs)} s`, `${VOXT_CUTTER_SILENCE_MS} ms 安静在第 ${sec(cue1EndMs)} 秒结束第 1 句`) : quietStarted ? t('quiet is building', '安静在累计') : t('speech is still going', '讲话还在进行')}</text>
          <text x="40" y="270" class="pt">·</text>
          <text x="50" y="270" class="detail">{t(`the cutter looks at ${VOXT_CUTTER_FRAME_MS} ms slices`, `切句器每 ${VOXT_CUTTER_FRAME_MS} ms 看一小片`)}</text>
          <text x="40" y="294" class="pt">·</text>
          <text x="50" y="294" class="detail">{t('the cue keeps that quiet at its end', '句尾的安静也一起留下')}</text>
          <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Constructed 8-second example; quiet parts depend on the sound.', '构造的 8 秒例子；安静段由实际声音决定。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {:else}
          <text x="65" y="82" text-anchor="middle" class="label">{t('CUE 1', '第 1 句')}{cue1Closed ? t(' · closed', ' · 已结束') : ''}</text>
          {#if cue2Open}
            <text x="210" y="82" text-anchor="middle" class="label">{cue2Closed ? t(`CUE 2 · ends ${sec(cue2EndMs)} s`, `第 2 句 · ${sec(cue2EndMs)} 秒结束`) : t('CUE 2', '第 2 句')}</text>
          {/if}
          <line x1="20" y1="94" x2={secXPhone(cue1RightMs)} y2="94" stroke="var(--accent)" stroke-width="2" />
          <line x1="20" y1="88" x2="20" y2="100" stroke="var(--accent)" stroke-width="2" />
          <line data-role="cue1-end" x1={secXPhone(cue1RightMs)} y1="88" x2={secXPhone(cue1RightMs)} y2="100" stroke="var(--accent)" stroke-width="2" />
          {#if cue2Open}
            <line data-role="cue2-open" x1={secXPhone(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1])} y1="94" x2={secXPhone(cue2RightMs)} y2="94" stroke="var(--accent)" stroke-width="2" />
            <line x1={secXPhone(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1])} y1="88" x2={secXPhone(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1])} y2="100" stroke="var(--accent)" stroke-width="2" />
            <line data-role="cue2-end" x1={secXPhone(cue2RightMs)} y1="88" x2={secXPhone(cue2RightMs)} y2="100" stroke="var(--accent)" stroke-width="2" />
          {/if}
          {#each Array.from({ length: 80 }, (_, i) => i) as i}
            {@const time = i / 10}
            {@const x = 20 + i * 3.25}
            {@const speech = (time <= VOXT_TRANSCRIBE_SPEECH_ENDS_MS[0] / 1000) || (time >= VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1] / 1000 && time <= VOXT_TRANSCRIBE_SPEECH_ENDS_MS[1] / 1000)}
            {@const height = speech ? 8 + (i * 13 % 30) : 3}
            <line x1={x} y1={150 - height / 2} x2={x} y2={150 + height / 2}
              stroke={speech ? 'var(--accent)' : 'var(--line)'} stroke-width="2.5" stroke-linecap="round" />
          {/each}
          <line x1={secXPhone(clock)} y1="132" x2={secXPhone(clock)} y2="168" stroke="var(--fg)" stroke-width="2" />
          <circle cx={secXPhone(clock)} cy="128" r="3.5" fill="var(--fg)" />
          {#if clock >= speechEnd0Ms}
            <rect data-role="quiet-build" x={secXPhone(speechEnd0Ms)} y="172" width={Math.max(0, secXPhone(cue1RightMs) - secXPhone(speechEnd0Ms))} height="10" fill="var(--gen-soft)" stroke="var(--gen)" />
          {/if}
          {#if cue1Closed}
            <rect x={secXPhone(speechEnd0Ms)} y="172" width={secXPhone(cue1EndMs) - secXPhone(speechEnd0Ms)} height="10" fill="none" stroke="var(--fg)" stroke-width="2" />
          {/if}
          {#if cue2Open && clock >= speech2EndMs}
            <rect data-role="cue2-quiet" x={secXPhone(speech2EndMs)} y="172" width={Math.max(0, secXPhone(cue2RightMs) - secXPhone(speech2EndMs))} height="10" fill="var(--gen-soft)" stroke="var(--gen)" />
          {/if}
          <text x="65" y="178" text-anchor="middle" class="detail">{cue1Closed ? `0.00–${sec(cue1EndMs)} s` : ''}</text>
          <text x="30" y="216" class="pt">·</text>
          <text data-role="quiet-state" x="40" y="216" class="detail">{cue1Closed ? t(`${VOXT_CUTTER_SILENCE_MS} ms quiet closes cue 1 at ${sec(cue1EndMs)} s`, `满 ${VOXT_CUTTER_SILENCE_MS} ms 安静在 ${sec(cue1EndMs)} 秒结束第 1 句`) : quietStarted ? t(`quiet ${Math.round(quietBuiltMs)} / ${VOXT_CUTTER_SILENCE_MS} ms, building`, `安静 ${Math.round(quietBuiltMs)} / ${VOXT_CUTTER_SILENCE_MS} ms，在累计`) : t('speech still going; quiet not started', '还在讲话，安静还没开始')}</text>
          <text x="30" y="242" class="pt">·</text>
          <text x="40" y="242" class="detail">{t('10 ms slices', '每片 10 ms')}</text>
          <text x="30" y="268" class="pt">·</text>
          <text x="40" y="268" class="detail">{t('the quiet stays with the cue', '安静跟着句子留下')}</text>
          <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Constructed 8-second example.', '构造的 8 秒例子。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={232} y={62} />{/if}
        {/if}
      {:else if step === 4}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('A CUE STARTS A LITTLE EARLY', '一句稍微提前开始')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('so the first consonant is not cut off', '这样第一个辅音不会被切掉')}</text>
        {#if !phone}
          <text x="174" y="84" text-anchor="middle" class="label">{t('CUE 1', '第 1 句')} 0.00–{sec(cue1EndMs)} s</text>
          <line x1="40" y1="96" x2={secX(cue1EndMs)} y2="96" stroke="var(--accent)" stroke-width="2" />
          <line x1="40" y1="90" x2="40" y2="102" stroke="var(--accent)" stroke-width="2" />
          <line x1={secX(cue1EndMs)} y1="90" x2={secX(cue1EndMs)} y2="102" stroke="var(--accent)" stroke-width="2" />
          <line x1={secX(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1])} y1="100" x2={secX(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1])} y2="176" stroke="var(--muted)" stroke-dasharray="3 3" />
          <text x={secX(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1])} y="84" text-anchor="middle" class="detail">{t('speech starts 3.70 s', '讲话从 3.70 秒开始')}</text>
          {#if phase >= 1}
            <text x="490" y="84" text-anchor="middle" class="label">{phase >= 3 ? `${t('CUE 2', '第 2 句')} ${sec(VOXT_TRANSCRIBE_CUE_STARTS_MS[1])}–${sec(VOXT_TRANSCRIBE_CUE_ENDS_MS[1])} s` : t('CUE 2', '第 2 句')}</text>
            <line data-role="cue2-bracket" x1={cue2BracketX} y1="96" x2={phase >= 3 ? secX(VOXT_TRANSCRIBE_CUE_ENDS_MS[1]) : 676} y2="96" stroke="var(--accent)" stroke-width="2" stroke-dasharray={phase >= 3 ? 'none' : '6 4'} />
            <line x1={cue2BracketX} y1="90" x2={cue2BracketX} y2="102" stroke="var(--accent)" stroke-width="2" />
            {#if phase >= 3}
              <line data-role="cue2-end" x1={secX(VOXT_TRANSCRIBE_CUE_ENDS_MS[1])} y1="90" x2={secX(VOXT_TRANSCRIBE_CUE_ENDS_MS[1])} y2="102" stroke="var(--accent)" stroke-width="2" />
            {/if}
          {/if}
          {#each Array.from({ length: 160 }, (_, i) => i) as i}
            {@const time = i / 20}
            {@const speech = (time <= VOXT_TRANSCRIBE_SPEECH_ENDS_MS[0] / 1000) || (time >= VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1] / 1000 && time <= VOXT_TRANSCRIBE_SPEECH_ENDS_MS[1] / 1000)}
            {@const height = speech ? 10 + (i * 13 % 40) : 3}
            <line x1={40 + i * 4} y1={150 - height / 2} x2={40 + i * 4} y2={150 + height / 2}
              stroke={speech ? 'var(--accent)' : 'var(--line)'} stroke-width="3" stroke-linecap="round" />
          {/each}
          <line x1={40 + (Math.min(phase, 3) / 3) * 636} y1="116" x2={40 + (Math.min(phase, 3) / 3) * 636} y2="184" stroke="var(--fg)" stroke-width="2" />
          <circle cx={40 + (Math.min(phase, 3) / 3) * 636} cy="112" r="4" fill="var(--fg)" />
          {#if phase >= 1}
            <rect data-role="cue2-start" x={secX(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1]) - prerollFrac * (secX(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1]) - secX(VOXT_TRANSCRIBE_CUE_STARTS_MS[1]))} y="182" width={prerollFrac * (secX(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1]) - secX(VOXT_TRANSCRIBE_CUE_STARTS_MS[1]))} height="12" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="368" y="214" text-anchor="middle" class="detail">{Math.round(prerollFrac * VOXT_CUTTER_PREROLL_MS)} ms</text>
            <text x="368" y="232" text-anchor="middle" class="detail">{prerollFrac < 1 ? t('extending', '还在扩') : t('lead-in', '提前量')}</text>
          {/if}
          {#if phase >= 3}
            <text x="40" y="270" class="pt">·</text>
            <text x="50" y="270" class="detail">{t(`speech starts at ${sec(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1])} s; the cue starts at ${sec(VOXT_TRANSCRIBE_CUE_STARTS_MS[1])} s`, `讲话从 ${sec(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1])} 秒开始；句子从 ${sec(VOXT_TRANSCRIBE_CUE_STARTS_MS[1])} 秒开始`)}</text>
            <text x="40" y="294" class="pt">·</text>
            <text x="50" y="294" class="detail">{t('that keeps the first consonant', '这样保住第一个辅音')}</text>
          {/if}
          <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Constructed 8-second example; the cue starts before its speech.', '构造的 8 秒例子；句子在讲话前开始。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {:else}
          <text x="65" y="82" text-anchor="middle" class="label">{t('CUE 1', '第 1 句')}</text>
          <line x1="20" y1="94" x2={secXPhone(cue1EndMs)} y2="94" stroke="var(--accent)" stroke-width="2" />
          <line x1="20" y1="88" x2="20" y2="100" stroke="var(--accent)" stroke-width="2" />
          <line x1={secXPhone(cue1EndMs)} y1="88" x2={secXPhone(cue1EndMs)} y2="100" stroke="var(--accent)" stroke-width="2" />
          <line x1={secXPhone(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1])} y1="98" x2={secXPhone(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1])} y2="176" stroke="var(--muted)" stroke-dasharray="3 3" />
          {#if phase >= 1}
            <text x="222" y="82" text-anchor="middle" class="label">{phase >= 3 ? `${t('CUE 2', '第 2 句')} ${sec(VOXT_TRANSCRIBE_CUE_STARTS_MS[1])}–${sec(VOXT_TRANSCRIBE_CUE_ENDS_MS[1])} s` : t('CUE 2', '第 2 句')}</text>
            <line data-role="cue2-bracket" x1={cue2BracketXPhone} y1="94" x2={phase >= 3 ? secXPhone(VOXT_TRANSCRIBE_CUE_ENDS_MS[1]) : 276} y2="94" stroke="var(--accent)" stroke-width="2" stroke-dasharray={phase >= 3 ? 'none' : '5 3'} />
            <line x1={cue2BracketXPhone} y1="88" x2={cue2BracketXPhone} y2="100" stroke="var(--accent)" stroke-width="2" />
            {#if phase >= 3}
              <line data-role="cue2-end" x1={secXPhone(VOXT_TRANSCRIBE_CUE_ENDS_MS[1])} y1="88" x2={secXPhone(VOXT_TRANSCRIBE_CUE_ENDS_MS[1])} y2="100" stroke="var(--accent)" stroke-width="2" />
            {/if}
          {/if}
          {#each Array.from({ length: 80 }, (_, i) => i) as i}
            {@const time = i / 10}
            {@const x = 20 + i * 3.25}
            {@const speech = (time <= VOXT_TRANSCRIBE_SPEECH_ENDS_MS[0] / 1000) || (time >= VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1] / 1000 && time <= VOXT_TRANSCRIBE_SPEECH_ENDS_MS[1] / 1000)}
            {@const height = speech ? 8 + (i * 13 % 30) : 3}
            <line x1={x} y1={150 - height / 2} x2={x} y2={150 + height / 2}
              stroke={speech ? 'var(--accent)' : 'var(--line)'} stroke-width="2.5" stroke-linecap="round" />
          {/each}
          <line x1={20 + (Math.min(phase, 3) / 3) * 256} y1="126" x2={20 + (Math.min(phase, 3) / 3) * 256} y2="176" stroke="var(--fg)" stroke-width="2" />
          <circle cx={20 + (Math.min(phase, 3) / 3) * 256} cy="122" r="3.5" fill="var(--fg)" />
          {#if phase >= 1}
            <rect data-role="cue2-start" x={secXPhone(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1]) - prerollFrac * (secXPhone(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1]) - secXPhone(VOXT_TRANSCRIBE_CUE_STARTS_MS[1]))} y="182" width={prerollFrac * (secXPhone(VOXT_TRANSCRIBE_SPEECH_STARTS_MS[1]) - secXPhone(VOXT_TRANSCRIBE_CUE_STARTS_MS[1]))} height="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="216" text-anchor="middle" class="detail">{Math.round(prerollFrac * VOXT_CUTTER_PREROLL_MS)} ms</text>
            <text x="150" y="234" text-anchor="middle" class="detail">{prerollFrac < 1 ? t('extending', '还在扩') : t('lead-in', '提前量')}</text>
          {/if}
          {#if phase >= 3}
            <text x="30" y="270" class="pt">·</text>
            <text x="40" y="270" class="detail">{t('speech at 3.70 s', '讲话在 3.70 秒')}</text>
            <text x="30" y="296" class="pt">·</text>
            <text x="40" y="296" class="detail">{t('cue at 3.40 s', '句子在 3.40 秒')}</text>
          {/if}
          <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Constructed 8-second example.', '构造的 8 秒例子。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {/if}
      {:else if step === 5}
        <text x={W / 2} y="24" text-anchor="middle" class="title">{t('NO PAUSE? CUT AT THE QUIETEST POINT', '没有停顿？在最安静处切')}</text>
        <text x={W / 2} y="44" text-anchor="middle" class="subtitle">{t(`the quietest ${VOXT_CUTTER_QUIET_WINDOW_MS} ms in the last second`, `在最后 1 秒找最安静的 ${VOXT_CUTTER_QUIET_WINDOW_MS} ms`)}</text>
        {#if !phone}
          {#if phase >= 5}
            <text x="240" y="62" text-anchor="middle" class="label">{t('CUE 1', '第 1 段')} 0–{sec(VOXT_TRANSCRIBE_CUT_MS)} s</text>
            <text x={40 + 640 * VOXT_TRANSCRIBE_CUT_MS / (VOXT_TRANSCRIBE_LONG_SECONDS * 1000) + 90} y="62" text-anchor="middle" class="label">{t('CUE 2', '第 2 段')} {sec(VOXT_TRANSCRIBE_CUT_MS)}–{VOXT_TRANSCRIBE_LONG_SECONDS} s</text>
            <line x1="40" y1="72" x2={40 + 640 * VOXT_TRANSCRIBE_CUT_MS / (VOXT_TRANSCRIBE_LONG_SECONDS * 1000)} y2="72" stroke="var(--accent)" stroke-width="2" />
            <line x1="40" y1="66" x2="40" y2="78" stroke="var(--accent)" stroke-width="2" />
            <line x1={40 + 640 * VOXT_TRANSCRIBE_CUT_MS / (VOXT_TRANSCRIBE_LONG_SECONDS * 1000)} y1="66" x2={40 + 640 * VOXT_TRANSCRIBE_CUT_MS / (VOXT_TRANSCRIBE_LONG_SECONDS * 1000)} y2="78" stroke="var(--accent)" stroke-width="2" />
            <line x1={40 + 640 * VOXT_TRANSCRIBE_CUT_MS / (VOXT_TRANSCRIBE_LONG_SECONDS * 1000)} y1="72" x2="680" y2="72" stroke="var(--accent)" stroke-width="2" />
            <line x1="680" y1="66" x2="680" y2="78" stroke="var(--accent)" stroke-width="2" />
          {/if}
          <rect x="40" y="86" width="640" height="238" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="52" y="108" class="label">{t('SEARCH 6.0–7.0 s, ZOOMED · one 100 ms window = 64 px', '搜索 6.0–7.0 秒放大 · 一个 100 ms 窗口 = 64 像素')}</text>
          {#each Array.from({ length: 100 }, (_, i) => i) as i}
            {@const tm = searchStartMs + i * 10}
            {@const q = tm >= quietFromMs && tm <= quietToMs}
            {@const hh = barHeightAt(tm)}
            <line x1={40 + i * 6.4} y1={196 - hh / 2} x2={40 + i * 6.4} y2={196 + hh / 2} stroke={q ? 'var(--muted)' : 'var(--accent)'} stroke-width="2.2" stroke-linecap="round" />
          {/each}
          {#if phase >= 1}
            <rect data-role="candidate-window" x={40 + 640 * (candLeft - searchStartMs) / (searchEndMs - searchStartMs)} y="168" width={640 * VOXT_CUTTER_QUIET_WINDOW_MS / (searchEndMs - searchStartMs)} height="58" fill="var(--accent-soft)" fill-opacity="0.35" stroke="var(--accent)" stroke-width="2" />
            <rect data-role="best-window" x={40 + 640 * (bestOf.left - searchStartMs) / (searchEndMs - searchStartMs)} y="168" width={640 * VOXT_CUTTER_QUIET_WINDOW_MS / (searchEndMs - searchStartMs)} height="58" fill="var(--gen-soft)" fill-opacity="0.45" stroke="var(--gen)" stroke-width="2" />
          {/if}
          {#if phase >= 1}
            <text x="52" y="250" class="detail">{t('candidate', '候选')} {sec(candLeft)}–{sec(candLeft + VOXT_CUTTER_QUIET_WINDOW_MS)} s · RMS {Math.round(candRms)}</text>
            <text x="52" y="270" class="detail amber">{t('best so far', '当前最安静')} {sec(bestOf.left)}–{sec(bestOf.left + VOXT_CUTTER_QUIET_WINDOW_MS)} s · RMS {Math.round(bestOf.rms)}{#if tieNow}{t(' · tie keeps 6.45', ' · 并列保留 6.45')}{/if}</text>
          {/if}
          {#if phase >= 4}
            <line x1={40 + 640 * (quietFromMs + VOXT_CUTTER_QUIET_WINDOW_MS / 2 - searchStartMs) / (searchEndMs - searchStartMs)} y1="164" x2={40 + 640 * (quietFromMs + VOXT_CUTTER_QUIET_WINDOW_MS / 2 - searchStartMs) / (searchEndMs - searchStartMs)} y2="230" stroke="var(--muted)" stroke-dasharray="4 3" />
            <line x1={40 + 640 * (VOXT_TRANSCRIBE_CUT_MS - searchStartMs) / (searchEndMs - searchStartMs)} y1="164" x2={40 + 640 * (VOXT_TRANSCRIBE_CUT_MS - searchStartMs) / (searchEndMs - searchStartMs)} y2="230" stroke="var(--gen)" stroke-width="2" />
            <text x={40 + 640 * (quietFromMs + VOXT_CUTTER_QUIET_WINDOW_MS / 2 - searchStartMs) / (searchEndMs - searchStartMs)} y="292" text-anchor="middle" class="detail">{t('window mid 6.50 s', '窗口中点 6.50 秒')}</text>
            <text x={40 + 640 * (quietFromMs + VOXT_CUTTER_QUIET_WINDOW_MS / 2 - searchStartMs) / (searchEndMs - searchStartMs)} y="312" text-anchor="middle" class="detail amber">{t('reported cut 6.51 s = mid + one 10 ms slice', '报告切点 6.51 秒 = 中点 + 一个 10 ms 小片')}</text>
          {/if}
          <text x="40" y="348" class="pt">·</text>
          <text x="50" y="348" class="detail">{t(`at ${VOXT_CUTTER_MAX_SEGMENT_S} s, no 450 ms pause arrived`, `到 ${VOXT_CUTTER_MAX_SEGMENT_S} 秒还没有 450 ms 停顿`)}</text>
          {#if phase >= 1}
            <text x="40" y="368" class="pt">·</text>
            <text x="50" y="368" class="detail">{t(`hold a few 100 ms windows across the last second, keep the lowest RMS`, `在最后 1 秒里依次看几个 100 ms 窗口，留下 RMS 最低的`)}</text>
          {/if}
          {#if phase >= 5}
            <text x="40" y="388" class="pt">·</text>
            <text x="50" y="388" class="detail">{t(`the rest is ${sec(VOXT_TRANSCRIBE_REMAIN_MS)} s and becomes the next cue`, `剩下 ${sec(VOXT_TRANSCRIBE_REMAIN_MS)} 秒，成为下一句`)}</text>
          {/if}
          <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Constructed 9-second stretch: speech frames sit on or above the 800 speech gate; only 6.45–6.55 s is quiet.', '构造的 9 秒连续讲话：讲话帧都在 800 讲话门限之上，只有 6.45–6.55 秒是安静的。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {:else}
          {#if phase >= 5}
            <text x="70" y="62" text-anchor="middle" class="label">{t('CUE 1', '第 1 段')}</text>
            <text x="225" y="62" text-anchor="middle" class="label">{t('CUE 2', '第 2 段')}</text>
            <line x1="20" y1="72" x2={20 + 260 * VOXT_TRANSCRIBE_CUT_MS / (VOXT_TRANSCRIBE_LONG_SECONDS * 1000)} y2="72" stroke="var(--accent)" stroke-width="2" />
            <line x1="20" y1="66" x2="20" y2="78" stroke="var(--accent)" stroke-width="2" />
            <line x1={20 + 260 * VOXT_TRANSCRIBE_CUT_MS / (VOXT_TRANSCRIBE_LONG_SECONDS * 1000)} y1="66" x2={20 + 260 * VOXT_TRANSCRIBE_CUT_MS / (VOXT_TRANSCRIBE_LONG_SECONDS * 1000)} y2="78" stroke="var(--accent)" stroke-width="2" />
            <line x1={20 + 260 * VOXT_TRANSCRIBE_CUT_MS / (VOXT_TRANSCRIBE_LONG_SECONDS * 1000)} y1="72" x2="280" y2="72" stroke="var(--accent)" stroke-width="2" />
            <line x1="280" y1="66" x2="280" y2="78" stroke="var(--accent)" stroke-width="2" />
          {/if}
          <rect x="15" y="84" width="270" height="300" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="27" y="104" class="label">{t('SEARCH 6.0–7.0 s, ZOOMED', '搜索 6.0–7.0 秒放大')}</text>
          <text x="27" y="122" class="detail">{t('one 100 ms window = 26 px', '一个 100 ms 窗口 = 26 像素')}</text>
          {#each Array.from({ length: 50 }, (_, i) => i) as i}
            {@const tm = searchStartMs + i * 20}
            {@const q = tm >= quietFromMs && tm <= quietToMs}
            {@const hh = barHeightAt(tm)}
            <line x1={20 + i * 5.2} y1={200 - hh / 2} x2={20 + i * 5.2} y2={200 + hh / 2} stroke={q ? 'var(--muted)' : 'var(--accent)'} stroke-width="2.2" stroke-linecap="round" />
          {/each}
          {#if phase >= 1}
            <rect data-role="candidate-window" x={20 + 260 * (candLeft - searchStartMs) / (searchEndMs - searchStartMs)} y="172" width={260 * VOXT_CUTTER_QUIET_WINDOW_MS / (searchEndMs - searchStartMs)} height="56" fill="var(--accent-soft)" fill-opacity="0.35" stroke="var(--accent)" stroke-width="2" />
            <rect data-role="best-window" x={20 + 260 * (bestOf.left - searchStartMs) / (searchEndMs - searchStartMs)} y="172" width={260 * VOXT_CUTTER_QUIET_WINDOW_MS / (searchEndMs - searchStartMs)} height="56" fill="var(--gen-soft)" fill-opacity="0.45" stroke="var(--gen)" stroke-width="2" />
          {/if}
          {#if phase >= 1}
            <text x="27" y="252" class="detail">{t('candidate', '候选')} {sec(candLeft)}–{sec(candLeft + VOXT_CUTTER_QUIET_WINDOW_MS)} s · RMS {Math.round(candRms)}</text>
            <text x="27" y="274" class="detail amber">{t('best', '最安静')} {sec(bestOf.left)}–{sec(bestOf.left + VOXT_CUTTER_QUIET_WINDOW_MS)} s · RMS {Math.round(bestOf.rms)}{#if tieNow}{t(' · tie 6.45', ' · 并列 6.45')}{/if}</text>
          {/if}
          {#if phase >= 4}
            <line x1={20 + 260 * (quietFromMs + VOXT_CUTTER_QUIET_WINDOW_MS / 2 - searchStartMs) / (searchEndMs - searchStartMs)} y1="168" x2={20 + 260 * (quietFromMs + VOXT_CUTTER_QUIET_WINDOW_MS / 2 - searchStartMs) / (searchEndMs - searchStartMs)} y2="232" stroke="var(--muted)" stroke-dasharray="4 3" />
            <line x1={20 + 260 * (VOXT_TRANSCRIBE_CUT_MS - searchStartMs) / (searchEndMs - searchStartMs)} y1="168" x2={20 + 260 * (VOXT_TRANSCRIBE_CUT_MS - searchStartMs) / (searchEndMs - searchStartMs)} y2="232" stroke="var(--gen)" stroke-width="2" />
            <text x="150" y="320" text-anchor="middle" class="detail">{t('window mid 6.50 s', '窗口中点 6.50 秒')}</text>
            <text x="150" y="342" text-anchor="middle" class="detail amber">{t('cut 6.51 s = mid + one 10 ms slice', '切点 6.51 秒 = 中点 + 一个 10 ms 小片')}</text>
          {/if}
          <text x="20" y="408" class="pt">·</text>
          <text x="30" y="408" class="detail">{t('no 450 ms pause by 7 s', '到 7 秒还没有停顿')}</text>
          {#if phase >= 1}
            <text x="20" y="430" class="pt">·</text>
            <text x="30" y="430" class="detail">{t('hold a few 100 ms windows, keep lowest RMS', '依次看几个 100 ms 窗口，留 RMS 最低的')}</text>
          {/if}
          {#if phase >= 5}
            <text x="20" y="452" class="pt">·</text>
            <text x="30" y="452" class="detail">{t(`the rest is ${sec(VOXT_TRANSCRIBE_REMAIN_MS)} s, the next cue`, `剩下 ${sec(VOXT_TRANSCRIBE_REMAIN_MS)} 秒，成为下一句`)}</text>
          {/if}
          <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Constructed 9 s; only 6.45–6.55 s is quiet.', '构造的 9 秒；只有 6.45–6.55 秒安静。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {/if}
      {:else if step === 6}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('ONE CUE AT A TIME', '一句一句识别')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('the model set for Transcribe does the work', '干活的是 Transcribe 选定的模型')}</text>
        {#if !phone}
          <rect x="170" y="70" width="380" height="64" rx="10" fill="var(--accent-soft)" stroke={workNow ? 'var(--gen)' : 'var(--accent)'} stroke-width={workNow ? 3 : 1.5} />
          <text x="360" y="95" text-anchor="middle" class="label">{t('Transcribe\'s speech model', 'Transcribe 的语音模型')}</text>
          <text x="360" y="117" text-anchor="middle" class="detail">{t('chosen in Settings → Speech models', '在设置 → Speech models 里选')}</text>
          <text x="360" y="150" text-anchor="middle" class="detail">{t(`${answeredCues} of 2 cues answered`, `已识别 ${answeredCues} / 2 句`)}</text>
          {#each [0, 1] as i}
            {@const y = 168 + i * 100}
            {#if phase >= i * 2}
              <rect x="35" y={y} width="190" height="62" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x="130" y={y + 24} text-anchor="middle" class="label amber">{t('CUE', '第')} {i + 1}{t('', ' 句')}</text>
              <text x="130" y={y + 46} text-anchor="middle" class="detail">{sec(VOXT_TRANSCRIBE_CUE_STARTS_MS[i])}–{sec(VOXT_TRANSCRIBE_CUE_ENDS_MS[i])} s</text>
              <line x1="228" y1={y + 31} x2="300" y2={y + 31} stroke="var(--muted)" stroke-width="2" marker-end="url(#ft-arrow)" />
            {/if}
            {#if phase >= i * 2 + 1}
              <rect x="306" y={y} width="380" height="62" rx="8" fill="var(--bg)" stroke="var(--line)" />
              <text x="496" y={y + 38} text-anchor="middle" class="result">“{VOXT_TRANSCRIBE_CUE_TEXT[i]}”</text>
            {/if}
          {/each}
          {#if phase >= 4}
            <text x={W / 2} y={H - 32} text-anchor="middle" class="detail">{t('an empty answer is left out', '返回空文字的句子会被丢掉')}</text>
          {/if}
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {:else}
          <rect x="25" y="68" width="250" height="58" rx="10" fill="var(--accent-soft)" stroke={workNow ? 'var(--gen)' : 'var(--accent)'} stroke-width={workNow ? 3 : 1.5} />
          <text x="150" y="93" text-anchor="middle" class="label">{t('Transcribe\'s speech model', 'Transcribe 的语音模型')}</text>
          <text x="150" y="113" text-anchor="middle" class="detail">{t('Settings → Speech models', '设置 → Speech models')}</text>
          <text x="150" y="140" text-anchor="middle" class="detail">{t(`${answeredCues} / 2 cues`, `已识别 ${answeredCues} / 2 句`)}</text>
          {#each [0, 1] as i}
            {@const y = 150 + i * 150}
            {#if phase >= i * 2}
              <rect x="25" y={y} width="250" height="52" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x="150" y={y + 21} text-anchor="middle" class="label amber">{t('CUE', '第')} {i + 1}{t('', ' 句')} · {sec(VOXT_TRANSCRIBE_CUE_STARTS_MS[i])}–{sec(VOXT_TRANSCRIBE_CUE_ENDS_MS[i])} s</text>
              <text x="150" y={y + 42} text-anchor="middle" class="detail">{t('sent to the model', '送给模型')}</text>
              <line x1="150" y1={y + 52} x2="150" y2={y + 76} stroke="var(--muted)" stroke-width="2" marker-end="url(#ft-arrow)" />
            {/if}
            {#if phase >= i * 2 + 1}
              <rect x="25" y={y + 84} width="250" height="48" rx="8" fill="var(--bg)" stroke="var(--line)" />
              <text x="150" y={y + 114} text-anchor="middle" class="result small">“{VOXT_TRANSCRIBE_CUE_TEXT[i]}”</text>
            {/if}
          {/each}
          {#if phase >= 4}
            <text x={W / 2} y={H - 32} text-anchor="middle" class="detail">{t('an empty answer is left out', '返回空文字的句子会被丢掉')}</text>
          {/if}
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 20} />{/if}
        {/if}
      {:else if step === 7}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('WRITE SRT OR TXT', '写成 SRT 或 TXT')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('the same two cues, two file formats', '同样的两句，两种文件格式')}</text>
        {#if !phone}
          <rect x="25" y="72" width="340" height="332" rx="10" fill="var(--bg)" stroke="var(--accent)" />
          <text x="195" y="96" text-anchor="middle" class="label">{t('SRT · CUES WITH TIMES', 'SRT · 带时间的字幕')}</text>
          <text x="40" y="128" class="mono">1</text>
          <text x="40" y="148" class="mono">{srt(VOXT_TRANSCRIBE_CUE_STARTS_MS[0])} {arrow} {srt(VOXT_TRANSCRIBE_CUE_ENDS_MS[0])}</text>
          <text x="40" y="168" class="mono">{VOXT_TRANSCRIBE_CUE_TEXT[0]}</text>
          {#if phase >= 1}
            <text x="40" y="204" class="mono">2</text>
            <text x="40" y="224" class="mono">{srt(VOXT_TRANSCRIBE_CUE_STARTS_MS[1])} {arrow} {srt(VOXT_TRANSCRIBE_CUE_ENDS_MS[1])}</text>
            <text x="40" y="244" class="mono">{VOXT_TRANSCRIBE_CUE_TEXT[1]}</text>
          {/if}
          {#if phase >= 2}
            <text x="195" y="288" text-anchor="middle" class="detail">{t('numbered cue + start + end + text', '编号 + 开始 + 结束 + 文字')}</text>
            <text x="195" y="310" text-anchor="middle" class="detail">{t('players show it as subtitles', '播放器把它当字幕显示')}</text>
            <text x="195" y="332" text-anchor="middle" class="detail">{t('times: HH:MM:SS,mmm (hours:minutes:seconds,ms)', '时间：时:分:秒,毫秒')}</text>
          {/if}

          {#if phase >= 3}
            <rect x="385" y="72" width="310" height="332" rx="10" fill="var(--bg)" stroke="var(--gen)" />
            <text x="540" y="96" text-anchor="middle" class="label amber">{t('TXT · ONE LINE A CUE', 'TXT · 每句一行')}</text>
            <text x="400" y="136" class="mono">{VOXT_TRANSCRIBE_CUE_TEXT[0]}</text>
            <text x="400" y="162" class="mono">{VOXT_TRANSCRIBE_CUE_TEXT[1]}</text>
          {/if}
          {#if phase >= 4}
            <text x="540" y="220" text-anchor="middle" class="detail">{t('no numbers, no times', '没有编号，没有时间')}</text>
            <text x="540" y="242" text-anchor="middle" class="detail">{t('easy to read or feed to a script', '方便阅读或交给脚本')}</text>
          {/if}
          <text x={W / 2} y={H - 36} text-anchor="middle" class="detail amber">{t(previewStatus, previewStatusZh)}</text>
          <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Source: fileasr.go Write.', '出处：fileasr.go 的 Write。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {:else}
          <rect x="15" y="68" width="270" height="270" rx="10" fill="var(--bg)" stroke="var(--accent)" />
          <text x="150" y="92" text-anchor="middle" class="label">{t('SRT · CUES WITH TIMES', 'SRT · 带时间的字幕')}</text>
          <text x="26" y="122" class="mono small">1</text>
          <text x="26" y="142" class="mono small">{srt(VOXT_TRANSCRIBE_CUE_STARTS_MS[0])}</text>
          <text x="26" y="160" class="mono small">{arrow} {srt(VOXT_TRANSCRIBE_CUE_ENDS_MS[0])}</text>
          <text x="26" y="180" class="mono small">{VOXT_TRANSCRIBE_CUE_TEXT[0]}</text>
          {#if phase >= 1}
            <text x="26" y="214" class="mono small">2</text>
            <text x="26" y="234" class="mono small">{srt(VOXT_TRANSCRIBE_CUE_STARTS_MS[1])}</text>
            <text x="26" y="252" class="mono small">{arrow} {srt(VOXT_TRANSCRIBE_CUE_ENDS_MS[1])}</text>
            <text x="26" y="272" class="mono small">{VOXT_TRANSCRIBE_CUE_TEXT[1]}</text>
          {/if}
          {#if phase >= 2}
            <text x="150" y="306" text-anchor="middle" class="detail">{t('number + times + text', '编号 + 时间 + 文字')}</text>
            <text x="150" y="324" text-anchor="middle" class="detail">{t('times: HH:MM:SS,mmm (h:m:s,ms)', '时间：时:分:秒,毫秒')}</text>
          {/if}

          {#if phase >= 3}
            <rect x="15" y="352" width="270" height="170" rx="10" fill="var(--bg)" stroke="var(--gen)" />
            <text x="150" y="376" text-anchor="middle" class="label amber">{t('TXT · ONE LINE A CUE', 'TXT · 每句一行')}</text>
            <text x="26" y="410" class="mono small">{VOXT_TRANSCRIBE_CUE_TEXT[0]}</text>
            <text x="26" y="434" class="mono small">{VOXT_TRANSCRIBE_CUE_TEXT[1]}</text>
          {/if}
          {#if phase >= 4}
            <text x="150" y="478" text-anchor="middle" class="detail">{t('no numbers, no times', '没有编号，没有时间')}</text>
            <text x="150" y="500" text-anchor="middle" class="detail">{t('easy to read or feed to a script', '方便阅读或交给脚本')}</text>
          {/if}

          <text x={W / 2} y={H - 90} text-anchor="middle" class="detail amber">{t(previewStatus, previewStatusZh)}</text>
          <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Source: fileasr.go Write.', '出处：fileasr.go 的 Write。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={H - 44} />{/if}
        {/if}
      {:else if step === 8}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('THREE RUNS · ONE TALK.SRT', '三次运行 · 同一个 talk.srt')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('the file opens only after every cue succeeds', '每一句都成功后才打开文件')}</text>
        {#if !phone}
          <rect x="25" y="76" width="330" height="250" rx="10" fill="var(--bg)" stroke={phase === 0 ? 'var(--eos)' : 'var(--accent)'} stroke-dasharray={phase === 2 ? '5 4' : undefined} />
          <text x="45" y="102" class="label" fill={phase === 0 ? 'var(--eos)' : 'var(--accent)'}>{t(`RUN ${run} · talk.srt`, `运行 ${run} · talk.srt`)}</text>
          {#if phase === 0}
            <text x="45" y="136" class="mono file-line">1</text>
            <text x="45" y="158" class="mono file-line">00:00:00,000 --> 00:00:02,000</text>
            <text x="45" y="180" class="mono file-line">Meeting at noon.</text>
            <text x="45" y="224" class="detail">{t('recognition failed at cue 1', '第 1 句识别失败')}</text>
            <text x="45" y="248" class="detail">{t('the file is never opened · unchanged', '文件没有打开 · 保持原样')}</text>
          {:else if phase === 1}
            <text x="45" y="126" class="mono file-line">1</text>
            <text x="45" y="148" class="mono file-line">00:00:00,000 --> 00:00:03,350</text>
            <text x="45" y="170" class="mono file-line">Good morning.</text>
            <text x="45" y="192" class="mono file-line">2</text>
            <text x="45" y="214" class="mono file-line">00:00:03,400 --> 00:00:07,850</text>
            <text x="45" y="236" class="mono file-line">See you at noon.</text>
            <text x="45" y="280" class="detail">{t('opened once · 96 B', '打开一次 · 96 B')}</text>
          {:else}
            <text x="45" y="126" class="mono file-line">1</text>
            <text x="45" y="148" class="mono file-line">00:00:00,000 --> 00:00:03,350</text>
            <text x="45" y="170" class="mono file-line">Good morning.</text>
            <text x="45" y="192" class="mono file-line">2</text>
            <text x="45" y="214" class="mono file-line">00:00:03,400 --> 00:00:07,850</text>
            <text x="45" y="236" class="mono file-line">See you at no</text>
            <text x="45" y="280" class="detail amber">{t('a failed write left it cut short', '写盘失败，只留下半截')}</text>
          {/if}

          <rect x="365" y="76" width="330" height="250" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="385" y="102" class="label">{t(`RUN ${run} · RECORD`, `运行 ${run} · 记录`)}</text>
          <text x="385" y="142" class="detail">{t('history rows', '历史记录')}</text>
          <text x="675" y="142" text-anchor="end" class="mono">0</text>
          <text x="385" y="182" class="detail">{t('recording kept', '留下的录音')}</text>
          <text x="675" y="182" text-anchor="end" class="mono">{t('no', '没有')}</text>
          <text x="385" y="222" class="detail">{t('log line', '日志行')}</text>
          <text x="675" y="222" text-anchor="end" class="mono">{phase === 0 ? t('1 · warning', '1 行 · 警告') : t('1 · normal', '1 行 · 正常')}</text>
          <text x="385" y="276" class="detail">{t('every run: no history row, no recording', '每次运行：都不写历史，不留录音')}</text>
          <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Constructed: runs A, B, C start from the same one-cue talk.srt; sources in the deep dive.', '构造的例子：A、B、C 三次运行都从同一个只有一句的 talk.srt 开始；出处见深入讲解。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {:else}
          <rect x="15" y="64" width="270" height="330" rx="10" fill="var(--bg)" stroke={phase === 0 ? 'var(--eos)' : 'var(--accent)'} stroke-dasharray={phase === 2 ? '5 4' : undefined} />
          <text x="30" y="88" class="label" fill={phase === 0 ? 'var(--eos)' : 'var(--accent)'}>{t(`RUN ${run} · talk.srt`, `运行 ${run} · talk.srt`)}</text>
          {#if phase === 0}
            <text x="30" y="122" class="mono file-line">1</text>
            <text x="30" y="144" class="mono file-line">00:00:00,000 --> 00:00:02,000</text>
            <text x="30" y="166" class="mono file-line">Meeting at noon.</text>
            <text x="30" y="208" class="detail">{t('recognition failed at cue 1', '第 1 句识别失败')}</text>
            <text x="30" y="232" class="detail">{t('the file is never opened', '文件没有打开')}</text>
            <text x="30" y="256" class="detail">{t('unchanged', '保持原样')}</text>
          {:else if phase === 1}
            <text x="30" y="114" class="mono file-line">1</text>
            <text x="30" y="136" class="mono file-line">00:00:00,000 --> 00:00:03,350</text>
            <text x="30" y="158" class="mono file-line">Good morning.</text>
            <text x="30" y="180" class="mono file-line">2</text>
            <text x="30" y="202" class="mono file-line">00:00:03,400 --> 00:00:07,850</text>
            <text x="30" y="224" class="mono file-line">See you at noon.</text>
            <text x="30" y="264" class="detail">{t('opened once · 96 B', '打开一次 · 96 B')}</text>
          {:else}
            <text x="30" y="114" class="mono file-line">1</text>
            <text x="30" y="136" class="mono file-line">00:00:00,000 --> 00:00:03,350</text>
            <text x="30" y="158" class="mono file-line">Good morning.</text>
            <text x="30" y="180" class="mono file-line">2</text>
            <text x="30" y="202" class="mono file-line">00:00:03,400 --> 00:00:07,850</text>
            <text x="30" y="224" class="mono file-line">See you at no</text>
            <text x="30" y="264" class="detail amber">{t('a failed write left it cut short', '写盘失败，只留下半截')}</text>
          {/if}

          <rect x="15" y="410" width="270" height="190" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="434" class="label">{t(`RUN ${run} · RECORD`, `运行 ${run} · 记录`)}</text>
          <text x="30" y="472" class="detail">{t('history rows', '历史记录')}</text>
          <text x="270" y="472" text-anchor="end" class="mono">0</text>
          <text x="30" y="506" class="detail">{t('recording kept', '留下的录音')}</text>
          <text x="270" y="506" text-anchor="end" class="mono">{t('no', '没有')}</text>
          <text x="30" y="540" class="detail">{t('log line', '日志行')}</text>
          <text x="270" y="540" text-anchor="end" class="mono">{phase === 0 ? t('1 · warning', '1 行 · 警告') : t('1 · normal', '1 行 · 正常')}</text>
          <text x="30" y="574" class="detail">{t('every run: no history row,', '每次运行：都不写历史，')}</text>
          <text x="30" y="594" class="detail">{t('no recording', '不留录音')}</text>
          <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Constructed example; sources in the deep dive.', '构造的例子；出处见深入讲解。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={660} />{/if}
        {/if}
      {:else if step === 9}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('NO HISTORY OR RECORDING', '不写历史，不留录音')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('dictation may write history; this route does not', '听写可能写历史；这条路线不写')}</text>
        {#if !phone}
          <rect x="25" y="72" width="330" height="160" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="190" y="96" text-anchor="middle" class="label">{t("THIS JOB'S RECORD", '这次任务的记录')}</text>
          <text x="45" y="128" class="detail">{t('history rows', '历史记录')}</text>
          <text x="335" y="128" text-anchor="end" class="mono">0</text>
          <text x="45" y="156" class="detail">{t('recording kept', '留下的录音')}</text>
          <text x="335" y="156" text-anchor="end" class="mono">{t('no', '没有')}</text>
          <text x="45" y="184" class="detail">{t('transcript in the log', '日志里的识别文字')}</text>
          <text x="335" y="184" text-anchor="end" class="mono">{t('none', '没有')}</text>
          <text x="45" y="212" class="detail">{t('(no cursor, no session)', '（没有光标，没有 session）')}</text>

          {#if phase >= 1}
            <rect x="365" y="72" width="330" height="160" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="530" y="96" text-anchor="middle" class="label amber">{t('WRITTEN', '留下')}</text>
            <text x="385" y="126" class="detail">{t("one line in the app's own log (not Ch. 9's access log):", '应用自己的日志（不是第 9 章的访问日志）：')}</text>
            <text x="385" y="152" class="mono">transcribed a file for the</text>
            <text x="385" y="172" class="mono">command line: {VOXT_TRANSCRIBE_DEMO_SECONDS}s of audio,</text>
            <text x="385" y="192" class="mono">{VOXT_TRANSCRIBE_CUE_COUNT} segments</text>
          {/if}
          {#if phase >= 2}
            <text x="26" y="280" class="pt">·</text>
            <text x="36" y="280" class="detail">{t('length and cue count, never the transcript', '只有长度和句子数，没有识别出的文字')}</text>
            <text x="26" y="308" class="pt">·</text>
            <text x="36" y="308" class="detail">{t('after Voxt takes a valid request, any transcription error makes that line a warning; history stays 0', 'Voxt 收下合法请求后，转写时的任何错误把那行变成警告，历史仍是 0')}</text>
          {/if}
          <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Source: Voxt/transcribe_socket.go.', '出处：Voxt/transcribe_socket.go。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {:else}
          <rect x="15" y="68" width="270" height="190" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="150" y="92" text-anchor="middle" class="label">{t("THIS JOB'S RECORD", '这次任务的记录')}</text>
          <text x="30" y="128" class="detail">{t('history rows', '历史记录')}</text>
          <text x="270" y="128" text-anchor="end" class="mono">0</text>
          <text x="30" y="160" class="detail">{t('recording kept', '留下的录音')}</text>
          <text x="270" y="160" text-anchor="end" class="mono">{t('no', '没有')}</text>
          <text x="30" y="192" class="detail">{t('transcript in the log', '日志里的识别文字')}</text>
          <text x="270" y="192" text-anchor="end" class="mono">{t('none', '没有')}</text>
          <text x="30" y="224" class="detail">{t('no cursor, no session', '没有光标，没有 session')}</text>

          {#if phase >= 1}
            <rect x="15" y="276" width="270" height="190" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="300" text-anchor="middle" class="label amber">{t('WRITTEN', '留下')}</text>
            <text x="30" y="330" class="detail">{t("app's own log (not Ch. 9's):", '应用自己的日志（不是第 9 章）：')}</text>
            <text x="30" y="356" class="mono">transcribed a file for the</text>
            <text x="30" y="378" class="mono">command line: {VOXT_TRANSCRIBE_DEMO_SECONDS}s of</text>
            <text x="30" y="400" class="mono">audio, {VOXT_TRANSCRIBE_CUE_COUNT} segments</text>
          {/if}
          {#if phase >= 2}
            <text x="16" y="500" class="pt">·</text>
            <text x="26" y="500" class="detail">{t('length and cue count, never the transcript', '只有长度和句子数，没有识别出的文字')}</text>
            <text x="16" y="522" class="pt">·</text>
            <text x="26" y="522" class="detail">{t('after Voxt takes a valid request,', 'Voxt 收下合法请求后，')}</text>
            <text x="26" y="544" class="detail">{t('any transcription error', '转写过程中的任何错误')}</text>
            <text x="26" y="566" class="detail">{t('turns that line into a warning', '把那行变成警告')}</text>
          {/if}
          <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Source: transcribe_socket.go, docs/transcribe.md.', '出处：transcribe_socket.go、docs/transcribe.md。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={582} />{/if}
        {/if}
      {:else if step === 10}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('WHERE THE AUDIO GOES', '声音去哪里')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{phone ? t('set for Transcribe: this Mac or a remote', '按 Transcribe：本机或远端') : t('the model set for Transcribe: this Mac or a remote service', '按 Transcribe 的设置：本机或远端服务')}</text>
        {#if !phone}
          <rect x="180" y="64" width="360" height="34" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <rect x={phase === 1 ? 362 : 182} y="66" width="176" height="30" rx="7" fill="var(--accent-soft)" stroke="none" />
          <rect x={phase === 1 ? 362 : 182} y="66" width="176" height="30" rx="7" fill="none" stroke="var(--accent)" stroke-width="2" />
          <text x="270" y="86" text-anchor="middle" class={phase === 1 ? 'detail notchosen' : 'detail'}>{t('This Mac', '这台 Mac')}</text>
          <text x="450" y="86" text-anchor="middle" class={phase === 1 ? 'detail' : 'detail notchosen'}>{t('Remote service', '远端服务')}</text>

          <rect x="240" y="112" width="240" height="48" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="360" y="132" text-anchor="middle" class="label">{t('THE DECODED AUDIO', '解码后的声音')}</text>
          <text x="360" y="150" text-anchor="middle" class="detail">{t('sent as each cue is cut', '每切出一句就送一次')}</text>

          {#if phase >= 1}
            <path d={`M360,160 L360,182 L${phase === 1 ? 530 : 190},182 L${phase === 1 ? 530 : 190},203`} fill="none" stroke="var(--accent)" stroke-width="2" marker-end="url(#ft-arrow-accent)" />

            <rect x="55" y="208" width="270" height="76" rx="9" fill={phase === 1 ? 'var(--bg)' : 'var(--accent-soft)'} stroke={phase === 1 ? 'var(--line)' : 'var(--accent)'} stroke-dasharray={phase === 1 ? '5 4' : undefined} />
            <text x="190" y="222" text-anchor="middle" class={phase === 1 ? 'tag' : 'tag strong'}>{phase === 1 ? t('not selected', '未选中') : t('current path', '当前路径')}</text>
            <text x="190" y="244" text-anchor="middle" class={phase === 1 ? 'detail notchosen' : 'detail'}>{t('the on-device speech model', '本机语音模型')}</text>
            <text x="190" y="266" text-anchor="middle" class={phase === 1 ? 'detail notchosen' : 'detail'}>{t('runs on this Mac', '就在这台 Mac 上跑')}</text>

            <rect x="395" y="208" width="270" height="76" rx="9" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase === 1 ? undefined : '5 4'} />
            <text x="530" y="222" text-anchor="middle" class={phase === 1 ? 'tag strong' : 'tag'}>{phase === 1 ? t('current path', '当前路径') : t('not selected', '未选中')}</text>
            <text x="530" y="244" text-anchor="middle" class={phase === 1 ? 'detail' : 'detail notchosen'}>{t('the remote speech service', '远端语音服务')}</text>
            <text x="530" y="266" text-anchor="middle" class={phase === 1 ? 'detail' : 'detail notchosen'}>{t('set for Transcribe', '按 Transcribe 的设置')}</text>
          {/if}

          {#if phase >= 2}
            <text x={W / 2} y="308" text-anchor="middle" class="detail">{t('one setting at a time; the other is not sent', '一次一个设置；另一个不送')}</text>
          {/if}

          {#if phase >= 3}
            <text x={W / 2} y={H - 46} text-anchor="middle" class="cut">{t('SO HOW DO THESE MODEL FILES REACH THIS MAC?', '那么这些模型文件怎样到达这台 Mac？')}</text>
          {/if}
          <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Source: transcribe_socket.go:64-80, docs/transcribe.md.', '出处：transcribe_socket.go:64-80、docs/transcribe.md。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} />{/if}
        {:else}
          <rect x="15" y="64" width="270" height="32" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <rect x={phase === 1 ? 152 : 17} y="66" width="131" height="28" rx="7" fill="var(--accent-soft)" stroke="none" />
          <rect x={phase === 1 ? 152 : 17} y="66" width="131" height="28" rx="7" fill="none" stroke="var(--accent)" stroke-width="2" />
          <text x="82" y="85" text-anchor="middle" class={phase === 1 ? 'detail notchosen' : 'detail'}>{t('This Mac', '这台 Mac')}</text>
          <text x="218" y="85" text-anchor="middle" class={phase === 1 ? 'detail' : 'detail notchosen'}>{t('Remote service', '远端服务')}</text>

          <rect x="15" y="104" width="270" height="52" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="150" y="126" text-anchor="middle" class="label">{t('THE DECODED AUDIO', '解码后的声音')}</text>
          <text x="150" y="144" text-anchor="middle" class="detail">{t('sent as each cue is cut', '每切出一句就送一次')}</text>

          {#if phase >= 1}
            <line x1="150" y1="156" x2="150" y2="184" stroke="var(--accent)" stroke-width="2" marker-end="url(#ft-arrow-accent)" />

            <rect x="15" y="188" width="270" height="82" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="202" text-anchor="middle" class="tag strong">{t('current path', '当前路径')}</text>
            {#if phase === 1}
              <text x="150" y="224" text-anchor="middle" class="detail">{t('the remote speech service', '远端语音服务')}</text>
              <text x="150" y="246" text-anchor="middle" class="detail">{t('set for Transcribe', '按 Transcribe 的设置')}</text>
            {:else}
              <text x="150" y="224" text-anchor="middle" class="detail">{t('the on-device speech model', '本机语音模型')}</text>
              <text x="150" y="246" text-anchor="middle" class="detail">{t('runs on this Mac', '就在这台 Mac 上跑')}</text>
            {/if}

            <text x="150" y="288" text-anchor="middle" class="detail notchosen">{t('or', '或者')}</text>

            <rect x="15" y="300" width="270" height="82" rx="9" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 4" />
            <text x="150" y="314" text-anchor="middle" class="tag">{t('not selected', '未选中')}</text>
            {#if phase === 1}
              <text x="150" y="336" text-anchor="middle" class="detail notchosen">{t('the on-device speech model', '本机语音模型')}</text>
              <text x="150" y="358" text-anchor="middle" class="detail notchosen">{t('runs on this Mac', '就在这台 Mac 上跑')}</text>
            {:else}
              <text x="150" y="336" text-anchor="middle" class="detail notchosen">{t('the remote speech service', '远端语音服务')}</text>
              <text x="150" y="358" text-anchor="middle" class="detail notchosen">{t('set for Transcribe', '按 Transcribe 的设置')}</text>
            {/if}
          {/if}

          {#if phase >= 2}
            <text x="150" y="400" text-anchor="middle" class="detail">{t('one setting at a time; the other is not sent', '一次一个设置；另一个不送')}</text>
          {/if}

          {#if phase >= 3}
            <text x={W / 2} y={H - 66} text-anchor="middle" class="cut">{t('SO HOW DO THESE MODEL FILES', '那么这些模型文件')}</text>
            <text x={W / 2} y={H - 44} text-anchor="middle" class="cut">{t('REACH THIS MAC?', '怎样到达这台 Mac？')}</text>
          {/if}
          <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Source: transcribe_socket.go:64-80.', '出处：transcribe_socket.go:64-80。')}</text>
          {#if !reduced}<LoopProgress ms={lapMs} {lap} x={236} y={414} />{/if}
        {/if}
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
  .cut { font-size: 12px; font-weight: 650; fill: var(--accent); }
  .formula { font-family: var(--mono); font-size: 13px; font-weight: 650; fill: var(--fg); }
  .result { font-size: 20px; font-weight: 650; fill: var(--fg); }
  .result.small { font-size: 16px; }
  .mono { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .mono.small { font-size: 10.5px; }
  .amber { fill: var(--gen); }
  .notchosen { fill: var(--muted); }
  .footnote { font-size: 10.5px; }
  .pt { font-size: 11px; fill: var(--muted); }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .cut, .formula, .footnote { font-size: 11px; }
    .mono { font-size: 10.5px; }
    .mono.small { font-size: 9.5px; }
    .result { font-size: 16px; }
    .result.small { font-size: 13px; }
  }
</style>
