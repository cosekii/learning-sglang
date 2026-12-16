<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_LOG_RING_LINES,
    VOXT_LOG_KEEP_FILES,
    VOXT_MALFORMED_TEXT_FRAME_LOG_BYTES,
    VOXT_ISSUE_BODY_MAX_BYTES,
    VOXT_EVAL_SHORT_CLIPS,
    VOXT_EVAL_SHORT_SECONDS,
    VOXT_EVAL_LONG_CLIPS,
    VOXT_EVAL_LONG_SECONDS,
    VOXT_EVAL_CLIP_COUNT,
    VOXT_EVAL_DICT_CLIPS,
    VOXT_EVAL_DICT_TERMS,
    VOXT_EVAL_DICT_WITH,
    VOXT_EVAL_DICT_WITHOUT,
    VOXT_TEST_FILE_COUNT,
    VOXT_TEST_ROOT_FILES,
    VOXT_TEST_SESSION_FILES,
    VOXT_TEST_MEETING_FILES,
    VOXT_TEST_ASR_FILES,
    VOXT_TEST_OMNI_FILES,
    VOXT_TEST_LLM_FILES,
    VOXT_TEST_COMPOSE_FILES,
    VOXT_TEST_OTHER_FILES,
    VOXT_MANUAL_TEST_MINUTES,
    VOXT_EVAL_DICT_CLIP_ID,
    VOXT_EVAL_DICT_CLIP_TEXT,
    VOXT_EVAL_DICT_CLIP_TERM,
    VOXT_EVAL_DICT_CLIP_WRONG,
    VOXT_EVAL_DICT_MODEL,
    VOXT_SPLIT_TEST_SECONDS,
    VOXT_SPLIT_TEST_PAUSE_AT_SECONDS,
    VOXT_SPLIT_TEST_PAUSE_SECONDS,
    VOXT_SPLIT_TEST_MAX_SECONDS,
    VOXT_SPLIT_TEST_FIRST_PIECE_SECONDS,
    VOXT_SPLIT_TEST_SECOND_PIECE_SECONDS,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Chapter 15 asked which claims have evidence. Three kinds of proof hang on the route.',
    captionZh: '第 15 章问哪些结论有证据。三种证据挂上这条路线。',
  }, {
    caption: 'The app checks itself with 515 test files. One test splits a 10-second clip and checks both pieces join back.',
    captionZh: 'app 用 515 份测试自己考自己。一份测试切开 10 秒录音，再检查两段拼回原样。',
  }, {
    caption: '31 fixed recordings get scored. One clip shows the dictionary fixing VoxtNew: 7 of 10 terms land against 4.',
    captionZh: '31 段固定录音被打分。有词典写对 VoxtNew，10 个术语中 7 个落上，没词典 4 个。',
  }, {
    caption: "The manual's required checks take about 80 minutes, not counting downloads. This book ran none of them.",
    captionZh: '手册的必做检查约 80 分钟，不含模型下载。本书一项也没跑。',
  }, {
    caption: 'The diary keeps keys out. Normal log lines take recognized text only if text logging is on.',
    captionZh: '日记不让钥匙进来。正常的日志行要打开文字记录才记识别文字。',
  }, {
    caption: 'Every station has tests; samples cover recognition. The manual covers the human parts but was not run; the rest stays open.',
    captionZh: '每站都有测试，样本覆盖识别。手册覆盖人的部分，但没跑；其余仍是空白。',
  }, {
    caption: 'Merged, beta, release, your Mac: four distribution states. The beta and stable tags are separate releases; the last state is not run.',
    captionZh: '合并、测试版、正式版、你的 Mac：四个分发状态。测试版和正式版的 tag 是分开的发布；最后一个状态没跑。',
  }];
  const ariaLabels = [{
    en: 'The picture builds in order: chapter 15\'s question about evidence, then the book\'s six-station route from you press to save text. Three tag cards appear one at a time — code test, the app checks itself; sample eval, fixed recordings scored; real check, a person on a real Mac — and as each card appears, its coloured dot lands on the question bar. A last line lists the chapter\'s seven steps.',
    zh: '画面按顺序形成：第 15 章关于证据的问题，然后是本书从你按一下到保存文字的六站路线。三张标签卡逐个出现——代码测试，app 自己考自己；样本评测，固定录音打分；真机检查，人在真机上做——每出现一张，它的色点落到问题条上。最后一行列出本章七步。',
  }, {
    en: 'The picture builds in order: test files counted by home, root package 258, session 53, meeting 36, asr 16, omni 13, llm 10, compose 8 and everywhere else 121. The sum panel adds the rows up — the formula lands first, the result 515 test files follows — then one pinned test, SplitPCM: its input is a 10-second clip with a 0.3-second pause at 8.5 seconds and a 9-second piece limit, the check asks for two pieces cut inside the pause that join back to the input, and the expected result from the pinned function is 8.75 seconds plus 1.25 seconds, joining back; this chapter does not run the test (NOT RUN HERE).',
    zh: '画面按顺序形成：按归属数出的测试文件，root 包 258、session 53、meeting 36、asr 16、omni 13、llm 10、compose 8 和其余 121。合计面板把各行加起来——先落算式，再落结果 515 份测试——然后是一份钉住的测试 SplitPCM：输入是 10 秒录音、8.5 秒处停 0.3 秒、每段最多 9 秒；检查要求切出 2 段、切点落在停顿里、两段拼回原样；按钉住的函数推出的预期结果是 8.75 秒加 1.25 秒，拼回原样；本章没有跑这份测试（本章未跑）。',
  }, {
    en: 'The picture builds in order: 29 short clip tiles and 2 long bars, the sum 29 plus 2 equals 31 fixed recordings. One clip, dict-1, says “VoxtNew 的新版本用 MLX 在本地跑语音模型。”; the check asks whether the term VoxtNew is written exactly. Without the dictionary asr.accurate writes “Vox Tunew”, a miss; with the dictionary it writes “VoxtNew”, a hit. Across the five dict clips’ 10 terms, 4 of 10 land without and 7 of 10 with. Warnings follow: real dictation scores worse, the speaker 11 of 11 was the old scoring, and the cleanup evals no longer run.',
    zh: '画面按顺序形成：29 个短录音格和 2 条长录音，出现算式 29 加 2 等于 31 段固定录音。一段录音 dict-1 说的是“VoxtNew 的新版本用 MLX 在本地跑语音模型。”；检查问术语 VoxtNew 是否写得完全一样。没有词典时 asr.accurate 写成“Vox Tunew”，没落上；有词典时写成“VoxtNew”，落上了。五个 dict 录音的 10 个术语里，没有词典落上 4 个，有词典落上 7 个。随后是警示：真人听写分数更差，分人的 11/11 是旧口径，整理的评测不再跑了。',
  }, {
    en: 'The picture builds one record: a MANUAL CHECKLIST card with a title saying this book ran none, a dark NOT RUN badge, four examples from the manual, the line required part ≈ 80 minutes (1 h 20) = two 40-minute classes, downloads excluded, and a title that says this book ran none. Four named entries — real microphone, permission dialogs, the key listener, reading other apps — appear one at a time inside the same record. The badge stays NOT RUN and no entry is ticked, because this book did not run the manual. A legend says dark is the real check status and red is the current focus.',
    zh: '画面搭出同一张记录：一张「手册清单」卡，标题写着「本书没有跑」、深色「没跑」徽标、手册里的四个例子，「必做部分 ≈ 80 分钟（1 h 20）= 两节 40 分钟的课、不含模型下载」一行，标题写着「本书没有跑」。四个条目——真麦克风、权限弹窗、按键监听、读别的 app——一条条出现在同一张记录里。徽标一直是「没跑」，没有一条打勾，因为本书没有跑这份清单。图例写明深色是真机检查的状态、红色是当前高亮。',
  }, {
    en: `The picture builds in order: a log panel where three lines arrive, the rule that the newest 2,000 lines stay in memory, three log files each capped at 5 MB, an authorization line that lands whole and is then struck through as the redaction lands, the rule that keys and tokens never reach the log and normal result lines carry recognized or generated text only when text logging is on (a malformed text frame from a remote speech provider can still put up to ${VOXT_MALFORMED_TEXT_FRAME_LOG_BYTES} bytes of its text into a warning line, even with logging off), and a diagnostics bundle. Its diagnostics.txt holds no words you said; its logs follow the text-logging switch; its settings.json can independently hold text you saved, such as the speech context, dictionary notes or a recognition prompt, so the zip is not word-free even with logging off. The last state shows the logs carrying words when text logging is on. The prefilled issue cuts only the diagnostics to 5,000 bytes, then adds its headings and a code fence.`,
    zh: `画面按顺序形成：一个日志面板到达三行，出现最新 2,000 行留在内存的规则，三个各不超过 5 MB 的日志文件，一条授权行先完整落下、随后删除线落在它上面，还有钥匙和令牌永远进不了日志、正常的日志行只在打开文字记录时才带上识别或生成的文字（远端语音服务返回异常的文本帧时，就算文字记录关着，最多 ${VOXT_MALFORMED_TEXT_FRAME_LOG_BYTES} 字节的文字仍会作为警告进日志）；然后是一个诊断包：diagnostics.txt 不含你说的话，日志跟着文字记录开关，settings.json 则可能独立存着你写过的文字，比如语音上下文、词典备注或识别提示词——所以就算文字记录关着，诊断包也不是完全没字。最后一相显示打开文字记录时日志带上你的话。预填 issue 只把诊断裁到 5,000 字节，再加标题和代码围栏。`,
  }, {
    en: 'The picture builds in order: the six-station route, then blue test tags land on every station, an amber sample tag lands on sound to words, and dashed manual tags land on you press, helper and you see text. A solid tag is evidence shown here; a dashed tag is documented in the manual and not run. A dashed band lists what stays open: noisy rooms and real voices, more than four speakers, your Mac with your apps. A closing line says code says what it does, samples say how well on those recordings, and the manual\'s human parts stay open because this book did not run them.',
    zh: '画面按顺序形成：六站路线，蓝色测试标签落到每一站，琥珀色样本标签落到声音变文字，虚线的「手册」标签落到你按一下、helper 和看到文字。实心标签是这里展示过的证据；虚线标签是手册有记录、但没跑。一条虚线带列出仍空白的：噪声房间和真人嗓音、超过四人的会议、你的 Mac 和你的 app。收束行说：代码说清了做什么，样本说清了那些录音上的成绩，手册里人的部分因为本书没跑，仍留在空白里。',
  }, {
    en: 'The picture builds in order: four distribution states, labelled separate examples, not one change\'s history. Code merged lands first — example "a change lands", state "in source"; it proves the code is in the source, not that it runs. Then a beta with the tag voxt-v2.1.5-beta.20261129.152, state "in beta"; it proves a signed prerelease was built, not stable quality. Then stable with voxt-v2.1.4 on 2026-11-26, state "released"; it proves it was offered to every user, not that it works on your Mac. Then a dashed your-Mac row, "your apps, your mic", state "not run"; it proves nothing yet. A verdict line changes each phase from "nothing checked yet" to "the Mac check is not run — still open". A line says a lower state proves nothing about a higher one. The closing lines recap 515 test files in total covering every station, 31 synthetic recordings where real voices score worse, the unrun manual, and the release rule. The visible question, which Chapter 17 answers: what can Voxt do with text you already have?',
    zh: '画面按顺序形成：四个分发状态，标着「分开的例子」，不是同一个改动的历史。先落「代码合并」，例子「改动进了源码」，状态「在源码里」；它证明代码在源码里，不证明它能跑。再是「测试版」，tag 是 voxt-v2.1.5-beta.20261129.152，状态「在测试版」；它证明构建了一个签名预发布，不证明稳定质量。然后是「正式版」，2026-11-26 的 voxt-v2.1.4，状态「已发布」；它证明发给了所有用户，不证明你的 Mac 能用。最后是虚线的「你的 Mac」一行，「你的 app、你的麦克风」，状态「没跑」；它什么都还没证明。一行结论随相位从「还什么都没查」变到「Mac 检查没跑 —— 还没完」。一行说明低一级证明不了高一级。收尾几行回顾：总共 515 份测试文件覆盖每一站、31 段合成录音（真人更差）、没跑的手册、发布规则。可见的收尾问题由第 17 章回答：Voxt 还能对已经存在的文字做什么？',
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
  const W = $derived(phone ? (step === 1 || step === 2 ? 335 : 300) : 720);
  const H = $derived((phone ? [700, 320, 322, 440, 740, 780, 680] : [470, 460, 480, 370, 520, 530, 530])[step]);
  const LP_PHONE_X = [236, 271, 271, 236, 236, 236, 236];
  const LP_PHONE = [664, 304, 306, 528, 704, 744, 20];

  const PHASE_COUNTS = [6, 8, 8, 5, 7, 6, 6];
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
    [{ x: 13, y: 60, w: 274, h: 60 }, { x: 13, y: 140, w: 274, h: 150 }, { x: 13, y: 326, w: 274, h: 86 }, { x: 13, y: 428, w: 274, h: 86 }, { x: 13, y: 530, w: 274, h: 86 }, { x: 13, y: 612, w: 274, h: 50 }],
    [{ x: 10, y: 46, w: 315, h: 86 }, { x: 10, y: 46, w: 315, h: 86 }, { x: 10, y: 46, w: 315, h: 86 }, { x: 10, y: 138, w: 315, h: 84 }, { x: 10, y: 138, w: 315, h: 84 }, { x: 10, y: 228, w: 315, h: 68 }, { x: 10, y: 228, w: 315, h: 68 }, { x: 10, y: 228, w: 315, h: 68 }],
    [{ x: 10, y: 46, w: 315, h: 80 }, { x: 10, y: 46, w: 315, h: 80 }, { x: 10, y: 130, w: 315, h: 104 }, { x: 10, y: 130, w: 315, h: 104 }, { x: 10, y: 130, w: 315, h: 104 }, { x: 10, y: 130, w: 315, h: 104 }, { x: 10, y: 130, w: 315, h: 104 }, { x: 10, y: 244, w: 315, h: 48 }],
    [{ x: 13, y: 60, w: 274, h: 102 }, { x: 13, y: 174, w: 274, h: 38 }, { x: 13, y: 216, w: 274, h: 38 }, { x: 13, y: 258, w: 274, h: 38 }, { x: 13, y: 300, w: 274, h: 38 }],
    [{ x: 13, y: 60, w: 274, h: 130 }, { x: 13, y: 206, w: 274, h: 40 }, { x: 13, y: 262, w: 274, h: 90 }, { x: 13, y: 368, w: 274, h: 120 }, { x: 13, y: 368, w: 274, h: 120 }, { x: 13, y: 504, w: 274, h: 180 }, { x: 13, y: 504, w: 274, h: 180 }],
    [{ x: 13, y: 60, w: 274, h: 340 }, { x: 13, y: 60, w: 274, h: 400 }, { x: 13, y: 60, w: 274, h: 400 }, { x: 13, y: 60, w: 274, h: 400 }, { x: 13, y: 440, w: 274, h: 190 }, { x: 13, y: 646, w: 274, h: 80 }],
    [{ x: 13, y: 450, w: 274, h: 40 }, { x: 13, y: 84, w: 274, h: 410 }, { x: 13, y: 178, w: 274, h: 316 }, { x: 13, y: 272, w: 274, h: 222 }, { x: 13, y: 366, w: 274, h: 152 }, { x: 13, y: 456, w: 274, h: 200 }],
  ] : [
    [{ x: 20, y: 62, w: 680, h: 40 }, { x: 30, y: 116, w: 660, h: 70 }, { x: 20, y: 222, w: 213, h: 118 }, { x: 253, y: 222, w: 213, h: 118 }, { x: 487, y: 222, w: 213, h: 118 }, { x: 20, y: 366, w: 680, h: 60 }],
    [{ x: 20, y: 66, w: 350, h: 250 }, { x: 20, y: 66, w: 350, h: 250 }, { x: 20, y: 66, w: 350, h: 250 }, { x: 390, y: 66, w: 310, h: 250 }, { x: 390, y: 66, w: 310, h: 250 }, { x: 20, y: 336, w: 680, h: 96 }, { x: 20, y: 336, w: 680, h: 96 }, { x: 20, y: 336, w: 680, h: 96 }],
    [{ x: 20, y: 66, w: 680, h: 130 }, { x: 20, y: 66, w: 680, h: 130 }, { x: 20, y: 258, w: 680, h: 140 }, { x: 20, y: 258, w: 680, h: 140 }, { x: 20, y: 258, w: 680, h: 140 }, { x: 20, y: 258, w: 680, h: 140 }, { x: 20, y: 258, w: 680, h: 140 }, { x: 20, y: 404, w: 680, h: 44 }],
    [{ x: 20, y: 66, w: 680, h: 110 }, { x: 20, y: 188, w: 680, h: 28 }, { x: 20, y: 218, w: 680, h: 28 }, { x: 20, y: 248, w: 680, h: 28 }, { x: 20, y: 278, w: 680, h: 28 }],
    [{ x: 20, y: 66, w: 680, h: 104 }, { x: 20, y: 186, w: 680, h: 34 }, { x: 20, y: 230, w: 680, h: 70 }, { x: 20, y: 312, w: 680, h: 66 }, { x: 20, y: 312, w: 680, h: 66 }, { x: 20, y: 394, w: 680, h: 100 }, { x: 20, y: 394, w: 680, h: 100 }],
    [{ x: 30, y: 96, w: 660, h: 130 }, { x: 30, y: 96, w: 660, h: 160 }, { x: 30, y: 96, w: 660, h: 190 }, { x: 30, y: 96, w: 660, h: 190 }, { x: 20, y: 296, w: 680, h: 110 }, { x: 20, y: 422, w: 680, h: 60 }],
    [{ x: 20, y: 320, w: 680, h: 30 }, { x: 20, y: 74, w: 680, h: 272 }, { x: 20, y: 134, w: 680, h: 212 }, { x: 20, y: 194, w: 680, h: 152 }, { x: 20, y: 254, w: 680, h: 120 }, { x: 20, y: 320, w: 680, h: 130 }],
  ])[s];  const frames = $derived(motionFrames(phone, step));
  const focus = $derived(frames[Math.min(phase, frames.length - 1)]);
  const manualEntries = [
    { name: 'REAL MICROPHONE', nameZh: '真麦克风', note: 'your voice, your room', noteZh: '你的嗓音，你的房间' },
    { name: 'PERMISSION DIALOGS', nameZh: '权限弹窗', note: 'the Mac asks, you answer', noteZh: 'Mac 问，你来答' },
    { name: 'THE KEY LISTENER', nameZh: '按键监听', note: 'a real finger presses', noteZh: '真的手指按下去' },
    { name: 'READING OTHER APPS', nameZh: '读别的 app', note: 'the real front window', noteZh: '真实的前台窗口' },
  ];
  const manualEntryCount = $derived(phase === 0 ? 0 : Math.min(phase, 4));

  // The book's route, station names shared with Ch. 1 Step 2.
  const route = [
    { name: 'YOU PRESS', nameZh: '你按一下' },
    { name: 'HELPER', nameZh: 'helper' },
    { name: 'SOUND → WORDS', nameZh: '声音 → 文字' },
    { name: 'TIDY WORDS', nameZh: '整理文字' },
    { name: 'YOU SEE TEXT', nameZh: '看到文字' },
    { name: 'SAVE TEXT', nameZh: '保存文字' },
  ];
  const kinds = [
    { id: 'test', name: 'CODE TEST', nameZh: '代码测试', gloss: 'the app checks itself', glossZh: 'app 自己考自己', extra: 're-runs any time', extraZh: '随时能再跑一遍', color: 'var(--accent)', soft: 'var(--accent-soft)' },
    { id: 'sample', name: 'SAMPLE EVAL', nameZh: '样本评测', gloss: 'fixed recordings, scored', glossZh: '固定录音，打分', extra: 'the same ones every run', extraZh: '每次都重放同几段', color: 'var(--gen)', soft: 'var(--gen-soft)' },
    { id: 'real', name: 'REAL CHECK', nameZh: '真机检查', gloss: 'a person on a real Mac', glossZh: '人在真机上做', extra: 'cannot be faked', extraZh: '伪造不了', color: 'var(--fg)', soft: 'var(--bg)' },
  ];
  // Step 2: test files counted by home (pinned source; src/voxt/numbers.ts).
  const testRows = $derived([
    { name: 'root package', count: VOXT_TEST_ROOT_FILES, phase: 1 },
    { name: 'session', count: VOXT_TEST_SESSION_FILES, phase: 1 },
    { name: 'meeting', count: VOXT_TEST_MEETING_FILES, phase: 1 },
    { name: 'asr', count: VOXT_TEST_ASR_FILES, phase: 1 },
    { name: 'omni', count: VOXT_TEST_OMNI_FILES, phase: 2 },
    { name: 'llm', count: VOXT_TEST_LLM_FILES, phase: 2 },
    { name: 'compose', count: VOXT_TEST_COMPOSE_FILES, phase: 2 },
    { name: t('everywhere else', '其余各处'), count: VOXT_TEST_OTHER_FILES, phase: 2 },
  ]);
  // Step 7: four distribution states; each card shows what its own state proves and does not prove.
  const releaseRungs = [
    { name: 'CODE MERGED', nameZh: '代码合并', example: 'a change lands', exampleZh: '改动进了源码', state: 'in source', stateZh: '在源码里', proves: 'the code is in the source', provesZh: '代码在源码里', not: 'that it runs', notZh: '它能跑', color: 'var(--muted)', soft: 'var(--bg)' },
    { name: 'BETA', nameZh: '测试版', example: 'voxt-v2.1.5-beta.20261129.152', exampleZh: 'voxt-v2.1.5-beta.20261129.152', state: 'in beta', stateZh: '在测试版', proves: 'a signed prerelease was built', provesZh: '构建了一个签名预发布', not: 'stable quality', notZh: '稳定质量', color: 'var(--gen)', soft: 'var(--gen-soft)' },
    { name: 'STABLE', nameZh: '正式版', example: 'voxt-v2.1.4 · 2026-11-26', exampleZh: 'voxt-v2.1.4 · 2026-11-26', state: 'released', stateZh: '已发布', proves: 'it was offered to every user', provesZh: '发给了所有用户', not: 'works on your Mac', notZh: '你的 Mac 能用', color: 'var(--accent)', soft: 'var(--accent-soft)' },
    { name: 'YOUR MAC', nameZh: '你的 Mac', example: 'your apps, your mic', exampleZh: '你的 app、你的麦克风', state: 'not run', stateZh: '没跑', proves: 'not run', provesZh: '没跑', not: 'anything yet', notZh: '什么都还没证明', color: 'var(--eos)', soft: 'var(--bg)' },
  ];
  const verdicts = [
    { en: 'nothing checked yet', zh: '还什么都没查' },
    { en: 'in the source does not mean it runs', zh: '在源码里不等于能跑' },
    { en: 'a beta does not mean stable quality', zh: '有测试版不等于稳定' },
    { en: 'released does not mean it works on your Mac', zh: '发布了不等于你的 Mac 能用' },
    { en: 'the Mac check is not run — still open', zh: 'Mac 检查没跑 —— 还没完' },
  ];
  // Step 6: which tags land on which station (0-based station index).
  const stationTags: Record<number, { test: number; sample: number; real: number }> = {
    0: { test: 1, sample: 0, real: 1 },
    1: { test: 1, sample: 0, real: 1 },
    2: { test: 1, sample: 1, real: 0 },
    3: { test: 1, sample: 0, real: 0 },
    4: { test: 1, sample: 0, real: 1 },
    5: { test: 1, sample: 0, real: 0 },
  };
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="ev-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('THE ROUTE · THREE KINDS OF PROOF', '这条路线 · 三种证据')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t('proof = something you can check', '证据 = 能核对的东西')}</text>
        <rect x={phone ? 13 : 20} y={phone ? 60 : 62} width={phone ? 274 : 680} height={phone ? 60 : 40} rx="9" fill="var(--bg)" stroke="var(--line)" />
        {#if phone}
          <text x={W / 2} y="84" text-anchor="middle" class="detail">{t('Ch. 15 Step 9 asks: which claims', '第 15 章第 9 步问：')}</text>
          <text x={W / 2} y="104" text-anchor="middle" class="detail">{t('have tests or evaluation evidence?', '哪些结论有测试或评测证据？')}</text>
        {:else}
          <text x={W / 2} y="88" text-anchor="middle" class="detail">{t('Ch. 15 Step 9 asks: which claims have tests or evaluation evidence?', '第 15 章第 9 步问：哪些结论有测试或评测证据？')}</text>
        {/if}
        {#each kinds as kind, k}
          {#if phase >= 2 + k}
            <circle cx={phone ? 244 + k * 15 : 636 + k * 18} cy={phone ? 90 : 82} r="6" fill={kind.color} in:fade={{ duration: 250 }} />
          {/if}
        {/each}
        {#if phase >= 1}
          {#each route as station, i}
            {@const x = phone ? 13 + (i % 3) * 94 : 30 + i * 112}
            {@const y = phone ? 140 + Math.floor(i / 3) * 76 : 116}
            <rect x={x} {y} width={phone ? 86 : 100} height="64" rx="9" fill="var(--bg)" stroke="var(--fg)" stroke-width="1.5" />
            <text x={x + (phone ? 43 : 50)} y={y + 28} text-anchor="middle" class="boxname">{t(station.name, station.nameZh)}</text>
            {#if !phone && i < route.length - 1}
              <line x1={x + 100} y1={y + 32} x2={x + 112} y2={y + 32} stroke="var(--muted)" stroke-width="2" marker-end="url(#ev-arrow)" />
            {/if}
          {/each}
          {#if phone}<text x={W / 2} y="306" text-anchor="middle" class="detail">{t('the route from Ch. 1 Step 2', '第 1 章第 2 步的路线')}</text>{/if}
        {/if}
        {#each kinds as kind, k}
          {#if phase >= 2 + k}
            {@const x = phone ? 13 : 20 + k * 233.5}
            {@const y = phone ? 326 + k * 102 : 222}
            <rect {x} {y} width={phone ? 274 : 213} height={phone ? 86 : 118} rx="10" fill={kind.soft} stroke={kind.color} stroke-width="1.5" />
            <rect x={x + 16} y={y + 16} width="14" height="14" rx="4" fill={kind.color} />
            <text x={x + 40} y={y + 28} class="label" fill={kind.color}>{t(kind.name, kind.nameZh)}</text>
            <text x={x + 16} y={y + (phone ? 52 : 62)} class="detail">{t(kind.gloss, kind.glossZh)}</text>
            <text x={x + 16} y={y + (phone ? 74 : 92)} class="detail">{t(kind.extra, kind.extraZh)}</text>
          {/if}
        {/each}
        {#if phase >= 5}
          {#if phone}
            <text x="20" y="632" class="pt">·</text>
            <text x="30" y="632" class="detail">{t('tests (2) · samples (3) · a real Mac (4)', '测试（2）· 样本（3）· 真机（4）')}</text>
            <text x="30" y="652" class="detail">{t('the diary (5) · the map (6) · the ladder (7)', '日记（5）· 全图（6）· 楼梯（7）')}</text>
          {:else}
            <text x="28" y="392" class="pt">·</text>
            <text x="38" y="392" class="detail">{t('this chapter: tests (2) · samples (3) · a real Mac (4) · the diary (5) · the map (6) · the ladder (7)', '本章：测试（2）· 样本（3）· 真机（4）· 日记（5）· 全图（6）· 楼梯（7）')}</text>
            <text x="28" y="416" class="pt">·</text>
            <text x="38" y="416" class="detail">{t('the station names are the ones from Ch. 1 Step 2', '站名沿用第 1 章第 2 步')}</text>
          {/if}
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Tags are this chapter\'s map legend, not a coverage audit.', '标签是本章的地图图例，不是覆盖审计。')}</text>
      {:else if step === 1}
        <text x={W / 2} y={phone ? 22 : 27} text-anchor="middle" class="title">{t('CODE TESTS · 515 SELF-CHECKS', '代码测试 · 515 份自检')}</text>
        <text x={W / 2} y={phone ? 40 : 50} text-anchor="middle" class="subtitle">{t('a test = a small check the app runs on itself', '测试 = app 对自己跑的小检查')}</text>
        {#if phone}
          <rect x="10" y="46" width="315" height="86" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="20" y="61" class="label">{t('TEST FILES BY HOME', '按归属数测试文件')}</text>
          {#each testRows as row, i}
            {#if phase >= row.phase}
              <text x={i < 4 ? 20 : 175} y={76 + (i % 4) * 16} class="mono">{row.name}</text>
              <text x={i < 4 ? 160 : 315} y={76 + (i % 4) * 16} text-anchor="end" class="mono">{row.count}</text>
            {/if}
          {/each}
          <rect x="10" y="138" width="315" height="84" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" />
          <text x="20" y="153" class="label blue">{t('IN ALL', '合计')}</text>
          {#if phase >= 3}
            <text x="20" y="168" class="formula">{VOXT_TEST_ROOT_FILES}+{VOXT_TEST_SESSION_FILES}+{VOXT_TEST_MEETING_FILES}+{VOXT_TEST_ASR_FILES}+{VOXT_TEST_OMNI_FILES}+{VOXT_TEST_LLM_FILES}+{VOXT_TEST_COMPOSE_FILES}+{VOXT_TEST_OTHER_FILES}</text>
          {/if}
          {#if phase >= 4}
            <text x="20" y="184" class="formula" in:fade={{ duration: 250 }}>= {VOXT_TEST_FILE_COUNT} {t('test files', '份测试')}</text>
            <text x="20" y="200" class="detail" in:fade={{ duration: 250 }}>{t('each pins one behavior', '每份钉住一个行为')}</text>
            <text x="20" y="215" class="detail" in:fade={{ duration: 250 }}>{t('and runs again after each change', '每次改动后再跑')}</text>
          {/if}
          <rect x="10" y="228" width="315" height="68" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="20" y="243" class="label">{t('ONE TEST · SplitPCM (Ch. 4 Step 4)', '一份测试 · SplitPCM（第 4 章第 4 步）')}</text>
          {#if phase >= 5}
            <text x="20" y="259" class="pt">·</text>
            <text x="30" y="259" class="detail">{t(`in: ${VOXT_SPLIT_TEST_SECONDS} s clip · pause ${VOXT_SPLIT_TEST_PAUSE_SECONDS} s at ${VOXT_SPLIT_TEST_PAUSE_AT_SECONDS} s · max ${VOXT_SPLIT_TEST_MAX_SECONDS} s`, `输入：${VOXT_SPLIT_TEST_SECONDS} 秒声音，${VOXT_SPLIT_TEST_PAUSE_AT_SECONDS} 秒处停 ${VOXT_SPLIT_TEST_PAUSE_SECONDS} 秒，最长 ${VOXT_SPLIT_TEST_MAX_SECONDS} 秒`)}</text>
          {/if}
          {#if phase >= 6}
            <text x="20" y="273" class="pt">·</text>
            <text x="30" y="273" class="detail">{t('check: 2 pieces · cut in pause · join = input', '检查：2 段 · 切在停顿里 · 拼回原样')}</text>
          {/if}
          {#if phase >= 7}
            <text x="20" y="287" class="pt">·</text>
            <text x="30" y="287" class="detail">{t(`expected: ${VOXT_SPLIT_TEST_FIRST_PIECE_SECONDS} s + ${VOXT_SPLIT_TEST_SECOND_PIECE_SECONDS} s · NOT RUN HERE`, `预期：${VOXT_SPLIT_TEST_FIRST_PIECE_SECONDS} 秒 + ${VOXT_SPLIT_TEST_SECOND_PIECE_SECONDS} 秒 · 本章未跑`)}</text>
          {/if}
        {:else}
          <rect x="20" y="66" width="350" height="250" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="92" class="label">{t('TEST FILES BY HOME', '按归属数测试文件')}</text>
          {#each testRows as row, i}
            {#if phase >= row.phase}
              <text x="40" y={124 + i * 26} class="mono">{row.name}</text>
              <text x="350" y={124 + i * 26} text-anchor="end" class="mono">{row.count}</text>
            {/if}
          {/each}
          <rect x="390" y="66" width="310" height="250" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" />
          <text x="410" y="96" class="label blue">{t('IN ALL', '合计')}</text>
          {#if phase >= 3}
            <text x="410" y="140" class="formula">{VOXT_TEST_ROOT_FILES} + {VOXT_TEST_SESSION_FILES} + {VOXT_TEST_MEETING_FILES} + {VOXT_TEST_ASR_FILES}</text>
            <text x="410" y="168" class="formula">+ {VOXT_TEST_OMNI_FILES} + {VOXT_TEST_LLM_FILES} + {VOXT_TEST_COMPOSE_FILES} + {VOXT_TEST_OTHER_FILES}</text>
          {/if}
          {#if phase >= 4}
            <text x="410" y="212" class="formula" in:fade={{ duration: 250 }}>= {VOXT_TEST_FILE_COUNT} {t('test files', '份测试')}</text>
            <text x="410" y="250" class="detail" in:fade={{ duration: 250 }}>{t('each pins one behavior', '每份钉住一个行为')}</text>
            <text x="410" y="278" class="detail" in:fade={{ duration: 250 }}>{t('and runs again after each change', '每次改动后再跑')}</text>
          {/if}
          <rect x="20" y="336" width="680" height="96" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="40" y="360" class="label">{t('ONE TEST · SplitPCM · Ch. 4 Step 4\'s fixture', '一份测试 · SplitPCM · 第 4 章第 4 步的夹具')}</text>
          {#if phase >= 5}
            <text x="28" y="384" class="pt">·</text>
            <text x="38" y="384" class="detail">{t(`input: ${VOXT_SPLIT_TEST_SECONDS} s clip · ${VOXT_SPLIT_TEST_PAUSE_SECONDS} s pause at ${VOXT_SPLIT_TEST_PAUSE_AT_SECONDS} s · max piece ${VOXT_SPLIT_TEST_MAX_SECONDS} s`, `输入：${VOXT_SPLIT_TEST_SECONDS} 秒录音 · 在 ${VOXT_SPLIT_TEST_PAUSE_AT_SECONDS} 秒处停 ${VOXT_SPLIT_TEST_PAUSE_SECONDS} 秒 · 每段最多 ${VOXT_SPLIT_TEST_MAX_SECONDS} 秒`)}</text>
          {/if}
          {#if phase >= 6}
            <text x="28" y="404" class="pt">·</text>
            <text x="38" y="404" class="detail">{t('check: 2 pieces · cut inside the pause · joining both = input', '检查：切成 2 段 · 切点落在停顿里 · 两段拼回等于输入')}</text>
          {/if}
          {#if phase >= 7}
            <text x="28" y="424" class="pt">·</text>
            <text x="38" y="424" class="detail">{t(`expected: ${VOXT_SPLIT_TEST_FIRST_PIECE_SECONDS} s + ${VOXT_SPLIT_TEST_SECOND_PIECE_SECONDS} s = ${VOXT_SPLIT_TEST_SECONDS} s · join = input · NOT RUN HERE`, `预期：${VOXT_SPLIT_TEST_FIRST_PIECE_SECONDS} 秒 + ${VOXT_SPLIT_TEST_SECOND_PIECE_SECONDS} 秒 = ${VOXT_SPLIT_TEST_SECONDS} 秒 · 拼回输入 · 本章未跑`)}</text>
          {/if}
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('Pinned source count.', '按固定源码数出。') : t('Counted from the pinned source tree; each file can hold many checks.', '按固定的源码树数出；每份文件里有多条检查。')}</text>
      {:else if step === 2}
        <text x={W / 2} y={phone ? 22 : 27} text-anchor="middle" class="title">{t(phone ? 'SAMPLE EVALUATIONS · SCORED' : 'SAMPLE EVALUATIONS · SCORED RECORDINGS', '样本评测 · 被打分的录音')}</text>
        <text x={W / 2} y={phone ? 40 : 50} text-anchor="middle" class="subtitle">{t('a sample = the same recording, replayed every run', '样本 = 每次都重放的同一段录音')}</text>
        {#if phone}
          <rect x="10" y="46" width="315" height="80" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="20" y="58" class="label">{t('31 FIXED RECORDINGS · SYNTHETIC VOICES', '31 段固定录音 · 合成嗓音')}</text>
          {#each Array(VOXT_EVAL_SHORT_CLIPS) as _, i}
            <rect x={20 + i * 9} y="62" width="6" height="8" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          {/each}
          <rect x="20" y="73" width="140" height="5" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <rect x="168" y="73" width="148" height="5" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={W / 2} y="91" text-anchor="middle" class="detail">{t(`${VOXT_EVAL_SHORT_CLIPS} short · ${VOXT_EVAL_SHORT_SECONDS} s · ${VOXT_EVAL_LONG_CLIPS} long · ${VOXT_EVAL_LONG_SECONDS[0]} s + ${VOXT_EVAL_LONG_SECONDS[1]} s`, `${VOXT_EVAL_SHORT_CLIPS} 段短 · ${VOXT_EVAL_SHORT_SECONDS} 秒 · ${VOXT_EVAL_LONG_CLIPS} 段长 · ${VOXT_EVAL_LONG_SECONDS[0]} 秒 + ${VOXT_EVAL_LONG_SECONDS[1]} 秒`)}</text>
          {#if phase >= 1}
            <text x={W / 2} y="106" text-anchor="middle" class="detail">{t(`${VOXT_EVAL_SHORT_CLIPS} + ${VOXT_EVAL_LONG_CLIPS} = ${VOXT_EVAL_CLIP_COUNT} · same ones every run`, `${VOXT_EVAL_SHORT_CLIPS} + ${VOXT_EVAL_LONG_CLIPS} = ${VOXT_EVAL_CLIP_COUNT} 段 · 每次重放同样几段`)}</text>
          {/if}
          <text x={W / 2} y="121" text-anchor="middle" class="detail">{t('synthetic voice = a model reading lines, not a person', '合成嗓音 = 模型念稿子，不是真人')}</text>
          <rect x="10" y="130" width="315" height="104" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" />
          <text x="20" y="145" class="label blue">{t(`ONE CLIP · ${VOXT_EVAL_DICT_CLIP_ID} · ${VOXT_EVAL_DICT_MODEL}`, `一条录音 · ${VOXT_EVAL_DICT_CLIP_ID} · ${VOXT_EVAL_DICT_MODEL}`)}</text>
          {#if phase >= 2}
            <text x="20" y="161" class="detail">“{VOXT_EVAL_DICT_CLIP_TEXT}”</text>
          {/if}
          {#if phase >= 3}
            <text x="20" y="177" class="detail">{t(`check: is ${VOXT_EVAL_DICT_CLIP_TERM} written exactly?`, `检查：${VOXT_EVAL_DICT_CLIP_TERM} 写对了吗？`)}</text>
          {/if}
          {#if phase >= 4}
            <text x="20" y="193" class="detail">{t(`without dictionary: writes “${VOXT_EVAL_DICT_CLIP_WRONG}” → ${VOXT_EVAL_DICT_CLIP_TERM} ✗`, `没有词典：写成“${VOXT_EVAL_DICT_CLIP_WRONG}” → ${VOXT_EVAL_DICT_CLIP_TERM} ✗`)}</text>
          {/if}
          {#if phase >= 5}
            <text x="20" y="209" class="detail">{t(`with dictionary: writes “${VOXT_EVAL_DICT_CLIP_TERM}” → ${VOXT_EVAL_DICT_CLIP_TERM} ✓`, `有词典：写成“${VOXT_EVAL_DICT_CLIP_TERM}” → ${VOXT_EVAL_DICT_CLIP_TERM} ✓`)}</text>
          {/if}
          {#if phase >= 6}
            <text x="20" y="225" class="detail">{t(`${VOXT_EVAL_DICT_CLIPS} dict clips · ${VOXT_EVAL_DICT_TERMS} terms: ${VOXT_EVAL_DICT_WITHOUT}/${VOXT_EVAL_DICT_TERMS} → ${VOXT_EVAL_DICT_WITH}/${VOXT_EVAL_DICT_TERMS} (+${VOXT_EVAL_DICT_WITH - VOXT_EVAL_DICT_WITHOUT})`, `${VOXT_EVAL_DICT_CLIPS} 个 dict 录音 · ${VOXT_EVAL_DICT_TERMS} 个术语：${VOXT_EVAL_DICT_WITHOUT}/${VOXT_EVAL_DICT_TERMS} → ${VOXT_EVAL_DICT_WITH}/${VOXT_EVAL_DICT_TERMS}（+${VOXT_EVAL_DICT_WITH - VOXT_EVAL_DICT_WITHOUT}）`)}</text>
          {/if}
          {#if phase >= 7}
            <text x="18" y="252" class="pt">·</text>
            <text x="28" y="252" class="detail">{t('real dictation scores worse (the doc says so)', '文档自己写：真人听写分数更差')}</text>
            <text x="18" y="268" class="pt">·</text>
            <text x="28" y="268" class="detail">{t('speaker 11/11 was old scoring (Ch. 14 Step 6)', '分人 11/11 是旧口径（第 14 章第 6 步）')}</text>
            <text x="18" y="284" class="pt">·</text>
            <text x="28" y="284" class="detail">{t('cleanup evals are a record; they no longer run', '整理的评测只留记录，不再跑')}</text>
          {/if}
        {:else}
          <rect x="20" y="66" width="440" height="130" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="90" class="label">{t('SHORT CLIPS · SYNTHETIC VOICES', '短录音 · 合成嗓音')}</text>
          {#each Array(VOXT_EVAL_SHORT_CLIPS) as _, i}
            <rect x={40 + (i % 15) * 27} y={102 + Math.floor(i / 15) * 24} width="20" height="16" rx="3" fill="var(--gen-soft)" stroke="var(--gen)" />
          {/each}
          <text x="40" y="168" class="detail">{VOXT_EVAL_SHORT_CLIPS} {t('short ·', '段短的 · 共')} {VOXT_EVAL_SHORT_SECONDS} s</text>
          <text x="40" y="186" class="detail">{t('synthetic voice = a model reading lines, not a person', '合成嗓音 = 模型念稿子，不是真人')}</text>
          <rect x="480" y="66" width="220" height="130" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="500" y="90" class="label">{t('LONG ONES', '长录音')}</text>
          <rect x="500" y="104" width="120" height="18" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
          <rect x="500" y="130" width="120" height="18" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="500" y="176" class="detail">{VOXT_EVAL_LONG_CLIPS} {t('long ·', '段长的 ·')} {VOXT_EVAL_LONG_SECONDS[0]} s + {VOXT_EVAL_LONG_SECONDS[1]} s</text>
          {#if phase >= 1}
            <text x={W / 2} y="240" text-anchor="middle" class="formula">{VOXT_EVAL_SHORT_CLIPS} + {VOXT_EVAL_LONG_CLIPS} = {VOXT_EVAL_CLIP_COUNT} {t('fixed recordings · the same ones every run', '段固定录音 · 每次都重放这几段')}</text>
          {/if}
          <rect x="20" y="258" width="680" height="140" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" />
          <text x="40" y="280" class="label blue">{t(`ONE CLIP · ${VOXT_EVAL_DICT_CLIP_ID} · THE DICTIONARY TEST (Ch. 8)`, `一段录音 · ${VOXT_EVAL_DICT_CLIP_ID} · 词典测试（第 8 章）`)}</text>
          {#if phase >= 2}
            <text x="40" y="298" class="detail">{t(`clip: ${VOXT_EVAL_DICT_CLIP_TEXT}`, `录音：${VOXT_EVAL_DICT_CLIP_TEXT}`)}</text>
          {/if}
          {#if phase >= 3}
            <text x="40" y="316" class="detail">{t(`check: is ${VOXT_EVAL_DICT_CLIP_TERM} written exactly as the dictionary spells it?`, `检查：词典术语 ${VOXT_EVAL_DICT_CLIP_TERM} 是否写得完全一样？`)}</text>
          {/if}
          {#if phase >= 4}
            <text x="40" y="338" class="detail">{t(`without dictionary: ${VOXT_EVAL_DICT_MODEL} writes “${VOXT_EVAL_DICT_CLIP_WRONG}” → ${VOXT_EVAL_DICT_CLIP_TERM} ✗`, `没有词典：${VOXT_EVAL_DICT_MODEL} 写成“${VOXT_EVAL_DICT_CLIP_WRONG}” → ${VOXT_EVAL_DICT_CLIP_TERM} ✗`)}</text>
          {/if}
          {#if phase >= 5}
            <text x="40" y="356" class="detail">{t(`with dictionary: ${VOXT_EVAL_DICT_MODEL} writes “${VOXT_EVAL_DICT_CLIP_TERM}” → ${VOXT_EVAL_DICT_CLIP_TERM} ✓`, `有词典：${VOXT_EVAL_DICT_MODEL} 写成“${VOXT_EVAL_DICT_CLIP_TERM}” → ${VOXT_EVAL_DICT_CLIP_TERM} ✓`)}</text>
          {/if}
          {#if phase >= 6}
            <text x="40" y="378" class="label blue">{t(`${VOXT_EVAL_DICT_CLIPS} dict clips · ${VOXT_EVAL_DICT_TERMS} terms: without ${VOXT_EVAL_DICT_WITHOUT}/${VOXT_EVAL_DICT_TERMS} → with ${VOXT_EVAL_DICT_WITH}/${VOXT_EVAL_DICT_TERMS} (+${VOXT_EVAL_DICT_WITH - VOXT_EVAL_DICT_WITHOUT})`, `${VOXT_EVAL_DICT_CLIPS} 个 dict 录音 · ${VOXT_EVAL_DICT_TERMS} 个术语：没有 ${VOXT_EVAL_DICT_WITHOUT}/${VOXT_EVAL_DICT_TERMS} → 有 ${VOXT_EVAL_DICT_WITH}/${VOXT_EVAL_DICT_TERMS}（+${VOXT_EVAL_DICT_WITH - VOXT_EVAL_DICT_WITHOUT}）`)}</text>
          {/if}
          {#if phase >= 7}
            <text x="28" y="420" class="pt">·</text>
            <text x="38" y="420" class="detail">{t('studio-clean synthetic voices — the doc itself warns: real dictation scores worse', '录音棚级的干净合成嗓音 —— 文档自己警告：真人听写分数更差')}</text>
            <text x="28" y="442" class="pt">·</text>
            <text x="38" y="442" class="detail">{t('the speaker 11 / 11 was the old scoring (Ch. 14 Step 6); the cleanup evals are a kept record and no longer run', '分人的 11/11 是旧口径（第 14 章第 6 步）；整理的评测是留下的记录，不再跑了')}</text>
          {/if}
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'eval.md (pinned).' : 'Source: Voxt/docs/eval.md at the pinned revision.', phone ? '出处：eval.md。' : '出处：固定版本的 Voxt/docs/eval.md。')}</text>
      {:else if step === 3}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('REAL-MAC CHECKS · THIS BOOK RAN NONE', '真机检查 · 本书没有跑')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle" style="fill: var(--fg)">{t('four examples from the manual', '手册里的四个例子')}</text>
        <g data-role="manual-record" data-entries={manualEntryCount} data-status="not-run">
          <rect x={phone ? 13 : 20} y={phone ? 60 : 66} width={phone ? 274 : 680} height={phone ? 290 : 252} rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x={phone ? 28 : 40} y={phone ? 84 : 92} class="label">{phone ? t('MANUAL CHECKLIST', '手册清单') : t('MANUAL CHECKLIST · one person, one real Mac', '手册清单 · 一个人，一台真 Mac')}</text>
          <rect x={phone ? 28 : 40} y={phone ? 96 : 104} width={phone ? 200 : 220} height={phone ? 24 : 26} rx="6" fill="var(--fg)" />
          <text x={phone ? 38 : 50} y={phone ? 113 : 122} class="runstatus" fill="var(--bg)" data-role="manual-status">{t('NOT RUN', '没跑')}</text>
          {#if phone}
            <text x="28" y="136" class="formula">{t('required part', '必做部分')} ≈ {VOXT_MANUAL_TEST_MINUTES} {t('min', '分钟')} ({Math.floor(VOXT_MANUAL_TEST_MINUTES / 60)} h {VOXT_MANUAL_TEST_MINUTES % 60})</text>
            <text x="28" y="154" class="detail">{t(`= two ${VOXT_MANUAL_TEST_MINUTES / 2}-min classes · downloads excluded`, `= 两节 ${VOXT_MANUAL_TEST_MINUTES / 2} 分钟课 · 不含模型下载`)}</text>
          {:else}
            <text x="40" y="148" class="formula">{t('required part', '必做部分')} ≈ {VOXT_MANUAL_TEST_MINUTES} {t('minutes', '分钟')} ({Math.floor(VOXT_MANUAL_TEST_MINUTES / 60)} h {VOXT_MANUAL_TEST_MINUTES % 60})</text>
            <text x="40" y="166" class="detail">{t(`= two ${VOXT_MANUAL_TEST_MINUTES / 2}-minute classes · downloads excluded`, `= 两节 ${VOXT_MANUAL_TEST_MINUTES / 2} 分钟的课 · 不含模型下载`)}</text>
          {/if}
          {#each manualEntries as item, i}
            {#if phase >= i + 1}
              {@const y = phone ? 174 + i * 42 : 188 + i * 30}
              <g data-entry={i + 1}>
                <line x1={phone ? 28 : 40} y1={y + 12} x2={phone ? 40 : 52} y2={y + 12} stroke="var(--muted)" stroke-width="2" />
                {#if phone}
                  <text x="50" y={y + 16} class="label">{t(item.name, item.nameZh)}</text>
                  <text x="50" y={y + 32} class="detail">{t(item.note, item.noteZh)}</text>
                {:else}
                  <text x="60" y={y + 18} class="label">{t(item.name, item.nameZh)}</text>
                  <text x="270" y={y + 18} class="detail">{t(item.note, item.noteZh)}</text>
                {/if}
              </g>
            {/if}
          {/each}
        </g>
        <rect x={phone ? 13 : 20} y={phone ? 356 : 322} width={phone ? 274 : 680} height={phone ? 24 : 28} rx="6" fill="var(--bg)" stroke="var(--line)" />
        <rect x={phone ? 24 : 32} y={phone ? 364 : 332} width="10" height="10" rx="2" fill="var(--fg)" />
        <text x={phone ? 40 : 48} y={phone ? 373 : 341} class="label">{t("this book's result", '本书的结果')}</text>
        <rect x={phone ? 160 : 250} y={phone ? 364 : 332} width="10" height="10" rx="2" fill="none" stroke="var(--eos)" stroke-width="2" />
        <text x={phone ? 176 : 266} y={phone ? 373 : 341} class="label">{t('current focus', '当前高亮')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: Voxt/docs/manual-test.md at the pinned revision.', '出处：固定版本的 Voxt/docs/manual-test.md。')}</text>
      {:else if step === 4}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('LOGS · THE APP\'S DIARY', '日志 · app 的日记')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t('a log = the app writing down what it did', '日志 = app 记下自己做的事')}</text>
        <rect x={phone ? 13 : 20} y={phone ? 60 : 66} width={phone ? 274 : 680} height={phone ? 130 : 104} rx="10" fill="var(--bg)" stroke="var(--fg)" />
        <text x={phone ? 30 : 40} y={phone ? 84 : 90} class="label">{t('THE DIARY · newest first (constructed)', '日记 · 新的在前（构造例）')}</text>
        {#if phone}
          <text x="30" y="112" class="mono">09:15:06 INFO app saved A</text>
          <text x="30" y="138" class="mono">09:15:04 WARN helper slow 1.2 s</text>
          <text x="30" y="164" class="mono">09:15:02 INFO app started A</text>
        {:else}
          <text x="40" y="118" class="mono">2026-11-28 09:15:06.770 INFO app · session A saved</text>
          <text x="40" y="140" class="mono">2026-11-28 09:15:04.401 WARN helper · answer took 1.2 s</text>
          <text x="40" y="162" class="mono">2026-11-28 09:15:02.113 INFO app · session A started</text>
        {/if}
        {#if phase >= 1}
          <text x={W / 2} y={phone ? 224 : 204} text-anchor="middle" class="detail">{t(phone ? `newest ${VOXT_LOG_RING_LINES} lines stay; older roll off` : `the newest ${VOXT_LOG_RING_LINES} lines stay in memory — older ones roll off`, phone ? `最新 ${VOXT_LOG_RING_LINES} 行留着；更老的滚出去` : `最新 ${VOXT_LOG_RING_LINES} 行留在内存 —— 更老的滚出去`)}</text>
        {/if}
        {#if phase >= 2}
          {#each ['voxtnew.log', 'voxtnew.log.1', 'voxtnew.log.2'] as name, i}
            <rect x={(phone ? 30 : 60) + i * (phone ? 82 : 205)} y={phone ? 262 : 236} width={phone ? 76 : 185} height="34" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x={(phone ? 30 : 60) + i * (phone ? 82 : 205) + (phone ? 38 : 92)} y={phone ? 283 : 258} text-anchor="middle" class="mono">{phone ? name.replace('voxtnew', '…new') : name}</text>
          {/each}
          <text x={W / 2} y={phone ? 330 : 292} text-anchor="middle" class="detail">{t(`each capped at 5 MB · ${VOXT_LOG_KEEP_FILES} old ones kept`, `每个不超过 5 MB · 留 ${VOXT_LOG_KEEP_FILES} 个旧的`)}</text>
        {/if}
        {#if phase >= 3}
          <rect x={phone ? 13 : 20} y={phone ? 368 : 312} width={phone ? 274 : 680} height={phone ? 120 : 66} rx="10" fill={phase >= 4 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--gen)' : 'var(--line)'} stroke-width="1.5" style="transition: fill 0.3s, stroke 0.3s" />
          <text x={phone ? 30 : 40} y={phone ? 394 : 338} class="mono" text-decoration={phase >= 4 ? 'line-through' : undefined}>Authorization: Bearer sk-demo…1234</text>
        {/if}
        {#if phase >= 4}
          {#if phone}
            <text x="30" y="424" class="detail" in:fade={{ duration: 250 }}>{t('keys, tokens and passwords', '钥匙、令牌和密码')}</text>
            <text x="30" y="444" class="detail" in:fade={{ duration: 250 }}>{t('never reach the diary', '永远进不了日记')}</text>
            <text x="30" y="472" class="detail" in:fade={{ duration: 250 }}>{t('normal lines: recognized text, logging on', '正常日志行：打开才记识别文字')}</text>
          {:else}
            <text x="40" y="364" class="detail" in:fade={{ duration: 250 }}>{t('keys, tokens and passwords never reach the diary · normal log lines take recognized text only if text logging is on', '钥匙、令牌和密码永远进不了日记 · 正常的日志行要打开文字记录才记识别文字')}</text>
          {/if}
        {/if}
        {#if phase >= 5}
          <rect x={phone ? 13 : 20} y={phone ? 504 : 394} width={phone ? 274 : 680} height={phone ? 180 : 100} rx="10" fill={phase >= 6 ? 'var(--eos-soft)' : 'var(--bg)'} stroke={phase >= 6 ? 'var(--eos)' : 'var(--accent)'} stroke-width="1.5" style="transition: fill 0.3s, stroke 0.3s" />
          <text x={phone ? 30 : 40} y={phone ? 530 : 418} class="label blue">{t('REPORT A BUG → a diagnostics .zip', '报告问题 → 一个诊断 .zip')}</text>
          {#if phone}
            <text x="30" y="556" class="detail">{t('diagnostics.txt · no words you said', 'diagnostics.txt · 没有你说的话')}</text>
            <text x="30" y="582" class="detail" fill={phase >= 6 ? 'var(--eos)' : 'var(--fg)'}>{phase >= 6 ? t('text logging ON: logs can hold your words', '文字记录打开：日志可能带上你的话') : t('text logging off: lengths, not words', '文字记录关：只记长度，不记文字')}</text>
            <text x="30" y="608" class="detail" style="fill: var(--eos)">{t('exception: a malformed text frame', '例外：异常文本帧')}</text>
            <text x="30" y="628" class="detail" style="fill: var(--eos)">{t(`can keep up to ${VOXT_MALFORMED_TEXT_FRAME_LOG_BYTES} B in a warning`, `最多留 ${VOXT_MALFORMED_TEXT_FRAME_LOG_BYTES} 字节在警告行`)}</text>
            <text x="30" y="650" class="detail">{t('settings.json · may hold text you saved', 'settings.json · 可能存着你写过的文字')}</text>
            <text x="30" y="672" class="detail">{t(`diagnostics in issue cut to ${VOXT_ISSUE_BODY_MAX_BYTES} bytes`, `issue 里的诊断裁到 ${VOXT_ISSUE_BODY_MAX_BYTES} 字节`)}</text>
          {:else}
            <text x="40" y="436" class="detail">{t('diagnostics.txt · no words you said', 'diagnostics.txt · 没有你说的话')}</text>
            <text x="680" y="436" text-anchor="end" class="detail">{t(`diagnostics in issue cut to ${VOXT_ISSUE_BODY_MAX_BYTES} bytes`, `issue 里的诊断裁到 ${VOXT_ISSUE_BODY_MAX_BYTES} 字节`)}</text>
            <text x="40" y="454" class="detail" fill={phase >= 6 ? 'var(--eos)' : 'var(--fg)'}>{phase >= 6 ? t('text logging ON: logs can hold your words', '文字记录打开：日志可能带上你的话') : t('text logging off (default): logs keep lengths, not words', '文字记录关（默认）：日志只记长度，不记文字')}</text>
            <text x="40" y="472" class="detail" style="fill: var(--eos)">{t(`logs · exception: a malformed text frame can leave up to ${VOXT_MALFORMED_TEXT_FRAME_LOG_BYTES} B of its text in a warning line`, `日志 · 例外：异常文本帧最多可把 ${VOXT_MALFORMED_TEXT_FRAME_LOG_BYTES} 字节文字留在一条警告行里`)}</text>
            <text x="40" y="490" class="detail">{t('settings.json · may hold text you saved', 'settings.json · 可能存着你写过的文字')}</text>
          {/if}
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: logs.go; settings_about_controller.go.', '出处：logs.go；settings_about_controller.go。')}</text>
      {:else if step === 5}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('THE WHOLE BOOK · WHAT HAS EVIDENCE', '整本书 · 哪里有证据')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{phone ? t('solid = evidence; dashed = manual, not run', '实心 = 证据；虚线 = 手册，没跑') : t('solid = evidence shown here; dashed = in the manual, not run', '实心 = 这里展示过证据；虚线 = 手册有，没跑')}</text>
        {#if phone}
          {#each route as station, i}
            {@const y = 60 + i * 56}
            <rect x="13" {y} width="274" height="48" rx="9" fill="var(--bg)" stroke="var(--fg)" stroke-width="1.5" />
            <text x="26" y={y + 29} class="boxname">{t(station.name, station.nameZh)}</text>
            {#if phase >= 1 && stationTags[i].test}
              <rect x="152" y={y + 13} width="42" height="22" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="173" y={y + 28} text-anchor="middle" class="tagpill" fill="var(--accent)">TEST</text>
            {/if}
            {#if phase >= 2 && stationTags[i].sample}
              <rect x="198" y={y + 13} width="54" height="22" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x="225" y={y + 28} text-anchor="middle" class="tagpill" fill="var(--gen)">SAMPLE</text>
            {/if}
            {#if phase >= 3 && stationTags[i].real}
              <rect x="198" y={y + 13} width="52" height="22" rx="7" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="4 3" />
              <text x="224" y={y + 28} text-anchor="middle" class="tagpill" fill="var(--muted)">{t('MANUAL', '手册')}</text>
            {/if}
          {/each}
          {#if phase >= 1}
            <rect x="20" y="406" width="12" height="12" rx="4" fill="var(--accent)" />
            <text x="38" y="417" class="detail">{t('test · every station', '测试 · 每一站')}</text>
            <rect x="150" y="406" width="12" height="12" rx="4" fill="var(--gen)" />
            <text x="168" y="417" class="detail">{t('sample · recognition', '样本 · 识别')}</text>
          {/if}
        {:else}
          {#each route as station, i}
            {@const x = 30 + i * 112}
            <rect {x} y="96" width="100" height="64" rx="9" fill="var(--bg)" stroke="var(--fg)" stroke-width="1.5" />
            <text x={x + 50} y="124" text-anchor="middle" class="boxname">{t(station.name, station.nameZh)}</text>
            {#if i < route.length - 1}
              <line x1={x + 100} y1="128" x2={x + 112} y2="128" stroke="var(--muted)" stroke-width="2" marker-end="url(#ev-arrow)" />
            {/if}
            {#if phase >= 1 && stationTags[i].test}
              <rect x={x + 16} y="170" width="68" height="22" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={x + 50} y="185" text-anchor="middle" class="tagpill" fill="var(--accent)">TEST</text>
            {/if}
            {#if phase >= 2 && stationTags[i].sample}
              <rect x={x + 9} y="198" width="82" height="22" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x={x + 50} y="213" text-anchor="middle" class="tagpill" fill="var(--gen)">SAMPLE</text>
            {/if}
            {#if phase >= 3 && stationTags[i].real}
              <rect x={x + 14} y={stationTags[i].sample ? 226 : 198} width="72" height="22" rx="7" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="4 3" />
              <text x={x + 50} y={stationTags[i].sample ? 241 : 213} text-anchor="middle" class="tagpill" fill="var(--muted)">{t('MANUAL', '手册')}</text>
            {/if}
          {/each}
          {#if phase >= 1}
            <rect x="30" y="262" width="12" height="12" rx="4" fill="var(--accent)" />
            <text x="48" y="273" class="detail">{t('CODE TEST · every station (Step 2)', '代码测试 · 每一站（第 2 步）')}</text>
            <rect x="270" y="262" width="12" height="12" rx="4" fill="var(--gen)" />
            <text x="288" y="273" class="detail">{t('SAMPLE EVAL · recognition (Step 3)', '样本评测 · 识别（第 3 步）')}</text>
            <rect x="510" y="262" width="12" height="12" rx="4" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="3 2" />
            <text x="528" y="273" class="detail">{t('MANUAL · not run (Step 4)', '手册 · 没跑（第 4 步）')}</text>
          {/if}
        {/if}
        {#if phase >= 4}
          <rect x={phone ? 13 : 20} y={phone ? 440 : 296} width={phone ? 274 : 680} height={phone ? 190 : 110} rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-width="1.5" stroke-dasharray="6 5" />
          <text x={phone ? 30 : 40} y={phone ? 466 : 322} class="label" fill="var(--muted)">{t('STILL OPEN · nothing above proves these', '仍是空白 · 上面的都证明不了这些')}</text>
          {#if phone}
            <text x="30" y="496" class="detail">{t('noisy rooms and real voices', '噪声房间和真人嗓音')}</text>
            <text x="30" y="524" class="detail">{t('meetings with more than', '超过 4 个人的会议')}</text>
            <text x="30" y="544" class="detail">{t('4 speakers (Ch. 14 Step 6)', '（第 14 章第 6 步）')}</text>
            <text x="30" y="572" class="detail">{t('your Mac, your apps,', '你的 Mac、你的 app、')}</text>
            <text x="30" y="592" class="detail">{t('your way of talking', '你说话的方式')}</text>
          {:else}
            <text x="28" y="352" class="pt">·</text>
            <text x="38" y="352" class="detail">{t('noisy rooms, real voices and accents — the eval doc\'s own not-measured list', '噪声房间、真人嗓音和口音 —— 评测文档自己列的未测项')}</text>
            <text x="28" y="374" class="pt">·</text>
            <text x="38" y="374" class="detail">{t('meetings with more than 4 speakers (Ch. 14 Step 6)', '超过 4 个人的会议（第 14 章第 6 步）')}</text>
            <text x="28" y="396" class="pt">·</text>
            <text x="38" y="396" class="detail">{t('your Mac, your apps and your way of talking, together', '你的 Mac、你的 app 和你说话的方式，合在一起')}</text>
          {/if}
        {/if}
        {#if phase >= 5}
          {#if phone}
            <text x={W / 2} y="666" text-anchor="middle" class="cut">{t('code says what it does;', '代码说清了做什么；')}</text>
            <text x={W / 2} y="690" text-anchor="middle" class="cut">{t('samples say how well on them;', '样本说清了那些录音的成绩；')}</text>
            <text x={W / 2} y="714" text-anchor="middle" class="cut">{t('manual parts not run, still open', '手册部分没跑，仍是空白')}</text>
          {:else}
            <text x={W / 2} y="452" text-anchor="middle" class="cut">{t('code says what it does · samples say how well on those recordings', '代码说清了做什么 · 样本说清了那些录音上的成绩')}</text>
            <text x={W / 2} y="478" text-anchor="middle" class="cut">{t('the manual lists the human parts but did not run them — they stay open', '手册列了人的部分但没跑 —— 仍是空白')}</text>
          {/if}
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: eval.md; MTDEvaluation; manual-test.md.', '出处：eval.md、MTDEvaluation、manual-test。')}</text>
      {:else if step === 6}
        <text x={W / 2} y={phone ? 25 : 24} text-anchor="middle" class="title">{t('MERGED IS NOT ENOUGH', '合并不等于能用')}</text>
        <text x={W / 2} y={phone ? 47 : 44} text-anchor="middle" class="subtitle">{t('four distribution states · each proves only part', '四个分发状态 · 每个只证明一部分')}</text>
        <text x={W / 2} y={phone ? 70 : 64} text-anchor="middle" class="label" fill="var(--accent)">{t('SEPARATE EXAMPLES · not one change\'s history', '分开的例子 · 不是同一个改动的历史')}</text>
        {#each releaseRungs as rung, i}
          {#if phase >= i + 1}
            {@const x = phone ? 13 : 20}
            {@const y = phone ? 88 + i * 94 : 78 + i * 60}
            {@const w = phone ? 274 : 680}
            {@const h = phone ? 84 : 54}
            {@const last = i === 3}
            <rect {x} {y} width={w} height={h} rx="10" fill={rung.soft} stroke={last ? 'var(--eos)' : rung.color} stroke-width="1.5" stroke-dasharray={last ? '6 4' : undefined} data-rung={i} data-edge={last ? 'dashed' : 'solid'} />
            <text x={x + 16} y={y + 18} class="label" fill={rung.color}>{i + 1} · {t(rung.name, rung.nameZh)}</text>
            <text x={x + w - 16} y={y + 18} text-anchor="end" class="label" fill={rung.color}>{t(rung.state, rung.stateZh)}</text>
            <text x={x + 16} y={y + (phone ? 38 : 38)} class="detail">{t(rung.example, rung.exampleZh)}</text>
            {#if i === 3}
              <text x={phone ? x + 16 : 340} y={y + (phone ? 60 : 18)} class="detail">{t('not run · proves nothing yet', '没跑 · 什么都还没证明')}</text>
            {:else}
              <text x={phone ? x + 16 : 340} y={y + (phone ? 60 : 18)} class="detail">{t('proves: ', '证明：')}{t(rung.proves, rung.provesZh)}</text>
              <text x={phone ? x + 16 : 340} y={y + (phone ? 80 : 38)} class="detail">{t('not: ', '不证明：')}{t(rung.not, rung.notZh)}</text>
            {/if}
          {/if}
        {/each}
        <text x={W / 2} y={phone ? 470 : 336} text-anchor="middle" class="subtitle" data-verdict={Math.min(phase, 4)}>{t(verdicts[Math.min(phase, 4)].en, verdicts[Math.min(phase, 4)].zh)}</text>
        {#if phase >= 4}
          {#if phone}
            <text x={W / 2} y="492" text-anchor="middle" class="detail">{t('a lower state proves nothing', '低一级证明不了高一级')}</text>
            <text x={W / 2} y="512" text-anchor="middle" class="detail">{t('about a higher one', '上面那一级')}</text>
          {:else}
            <text x={W / 2} y="360" text-anchor="middle" class="detail">{t('a lower state proves nothing about a higher one', '低一级证明不了高一级')}</text>
          {/if}
        {/if}
        {#if phase >= 5}
          {#if phone}
            <text x="18" y="536" class="pt">·</text>
            <text x="28" y="536" class="detail">{t('code: 515 files total, every station', '代码：总共 515 份，覆盖每一站')}</text>
            <text x="18" y="556" class="pt">·</text>
            <text x="28" y="556" class="detail">{t('samples: 31 synthetic; real voices score worse', '样本：31 段合成；真人更差')}</text>
            <text x="18" y="576" class="pt">·</text>
            <text x="28" y="576" class="detail">{t('manual: listed, not run', '手册：列了，没跑')}</text>
            <text x="18" y="596" class="pt">·</text>
            <text x="28" y="596" class="detail">{t('release: each state needs its own proof', '发布：每个状态都要自己的证明')}</text>
            <text x={W / 2} y="624" text-anchor="middle" class="cut">{t('What can Voxt do with text', 'Voxt 还能对已经')}</text>
            <text x={W / 2} y="646" text-anchor="middle" class="cut">{t('you already have?', '存在的文字做什么？')}</text>
          {:else}
            <text x="18" y="386" class="pt">·</text>
            <text x="28" y="386" class="detail">{t('code: 515 test files in total; tests cover every station · samples: 31 synthetic recordings; real voices score worse', '代码：总共 515 份测试文件，覆盖每一站 · 样本：31 段合成录音；真人更差')}</text>
            <text x="18" y="406" class="pt">·</text>
            <text x="28" y="406" class="detail">{t('manual: listed, not run · release: each distribution state needs its own proof, so low does not prove high', '手册：列了，没跑 · 发布：每个分发状态都要自己的证明，低的不证明高的')}</text>
            <text x={W / 2} y="432" text-anchor="middle" class="cut">{t('What can Voxt do with text you already have?', 'Voxt 还能对已经存在的文字做什么？')}</text>
          {/if}
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote" style="font-size: 11px">{phone ? t('Sources: release.md; the pinned release read.', '出处：release.md；固定的发布读取。') : t('Sources: release.md; the pinned release read (stable v2.1.4; beta tag).', '出处：release.md；固定读取的发布记录（稳定版 v2.1.4；beta tag）。')}</text>
      {/if}
      {#if focus}
        <rect class="motion-focus" x={focus.x - 4} y={focus.y - 4} width={focus.w + 8} height={focus.h + 8} rx="10" fill="none" stroke="var(--eos)" stroke-width="3" />
      {/if}
      <LoopProgress ms={lapMs} {lap} x={phone ? LP_PHONE_X[step] : 640} y={phone ? LP_PHONE[step] : 20} />
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 16px; font-weight: 650; fill: var(--fg); }
  .subtitle { font-size: 13px; font-weight: 600; fill: var(--accent); }
  .label { font-size: 12px; font-weight: 700; fill: var(--fg); }
  .boxname { font-size: 11px; font-weight: 700; fill: var(--fg); }
  .detail { font-size: 11px; fill: var(--fg); }
  .cut { font-size: 12px; font-weight: 650; fill: var(--accent); }
  .formula { font-family: var(--mono); font-size: 12px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 11.5px; fill: var(--fg); }
  .tagpill { font-family: var(--mono); font-size: 10.5px; font-weight: 700; }
  .blue { fill: var(--accent); }
  .footnote { font-size: 10.5px; }
  .pt { font-size: 11px; fill: var(--muted); }
  .runstatus { font-family: var(--mono); font-size: 13px; font-weight: 700; }
  .motion-focus { pointer-events: none; transition: x 240ms, y 240ms, width 240ms, height 240ms; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .runstatus { font-size: 12px; }
    .subtitle, .label, .boxname, .detail, .cut, .formula, .footnote { font-size: 11px; }
    .mono { font-size: 10.5px; }
    .tagpill { font-size: 10px; }
  }
</style>
