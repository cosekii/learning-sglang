<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_CORRECT_BATCH_LINES,
    VOXT_CORRECT_BATCH_RUNES,
    VOXT_SUMMARY_WINDOW_MAX_RUNES,
    VOXT_SUMMARY_INTERMEDIATE_MAX_RUNES,
    VOXT_FOLLOWUP_WINDOW_MAX_RUNES,
    VOXT_FOLLOWUP_MAX_WINDOWS,
    VOXT_POST_MEETING_LINES,
    VOXT_LONG_MEETING_RUNES,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'The stored transcript can still mishear a name and has no summary yet. Correct and summarize run by themselves, but ask and export wait for your click.',
    captionZh: '存好的终稿还可能听错名字，也还没有总结。纠正和总结自己跑，但追问和导出要等你点。',
  }, {
    caption: 'The lines go to the language model in batches. A line the answer skips keeps its recognized text.',
    captionZh: '这些行分批发给语言模型。答案里没提的行保留识别的原文。',
  }, {
    caption: 'The mic track finishes first. Its correction runs while the system track still transcribes, and the result is reused later.',
    captionZh: '麦克风音轨先转写完。它在系统音轨还在转写时先跑，结果留到后面复用。',
  }, {
    caption: 'The summary reads the stored transcript in windows. One window holds 12,000 runes.',
    captionZh: '总结按窗读存好的终稿。一个窗装 12,000 字。',
  }, {
    caption: 'Each window answer is short. The answers are summarized again until one is left.',
    captionZh: '每段窗答案都很短。把答案再总结，直到只剩一段。',
  }, {
    caption: 'The answer is one JSON object. The title gets its own column; a summary JSON holds the body and to-dos.',
    captionZh: '答案是一个 JSON 对象。标题单独一列，正文、待办和时间装进一段总结 JSON。',
  }, {
    caption: 'Three rules pick the windows. Short takes all, a whole-meeting question takes the ends, the rest the top three.',
    captionZh: '挑窗有三条规则。短稿全取，整场取首尾，其余按重复词取前三。',
  }, {
    caption: 'Copy puts the text version on the clipboard. Save writes a .txt or .md from the same stored lines.',
    captionZh: '复制把文本版放进剪贴板。导出用同样的行写 .txt 或 .md。',
  }, {
    caption: 'Four jobs all read the same meeting row. Which of them have tests or evaluation evidence?',
    captionZh: '四个活都读同一行会议记录。哪些有测试或评测证据？',
  }];
  // The constructed stored meeting: five lines, two speakers (src/voxt/numbers.ts).
  const meet = [
    { span: '00:05', sp: 'me', raw: 'can Preeya join Thursday', fixed: 'can Priya join Thursday' },
    { span: '00:40', sp: 's1', raw: 'she reviews the budget first', fixed: 'she reviews the budget first' },
    { span: '01:10', sp: 's1', raw: 'then we send the file', fixed: 'then we send the file' },
    { span: '01:55', sp: 'me', raw: 'sounds right', fixed: 'sounds right' },
    { span: '02:30', sp: 's1', raw: 'I will send it Friday', fixed: 'I will send it Friday' },
  ];
  const spName = (sp: string) => (sp === 'me' ? 'Me' : 'Speaker 1');
  const spColor = (sp: string) => (sp === 'me' ? 'var(--muted)' : 'var(--gen)');
  const spSoft = (sp: string) => (sp === 'me' ? 'var(--bg)' : 'var(--gen-soft)');
  // The batch counts text runes only; the summary's record adds labels and newlines.
  const textLineRunes = meet.map((l) => [...l.raw].length);
  const textSum = textLineRunes.join(' + ');
  const textRunes = meet.reduce((n, l) => n + [...l.raw].length, 0);
  const recordLines = meet.map((l) => `${spName(l.sp)}：${l.fixed}`);
  const recordLineRunes = recordLines.map((l) => [...l].length);
  const recordNewlines = recordLines.length - 1;
  const recordLineSum = recordLineRunes.join(' + ');
  const recordRunes = recordLineRunes.reduce((n, c) => n + c, 0) + recordNewlines;
  const ariaLabels: { en: string; zh: string; phoneEn?: string; phoneZh?: string }[] = [{
    en: 'The picture builds in order: a constructed stored transcript of five lines — constructed meaning invented for this chapter, not a real recording — each with a speaker tag, noted as still able to mishear a name and having no title or summary yet. Two boxes appear one at a time, correct and summarize, which run with no click, then two more that only act when you click, ask and export. A chain line says transcript to correct to summary runs by itself; another says it starts after the final pass only if the auto-summary switch is on; a failed correction still leads to a summary, and two lines list the chapter\'s nine steps.',
    zh: '画面按顺序形成：一份存好的五行终稿（构造例：本章编的，不是真实录音），每行带说话人标签，并标出还可能听错名字、还没有标题和总结。两个框逐个出现：纠正、总结，自己跑、不用点；再出现两个只有你点才做的框：追问、导出。一行链说明终稿到纠正到总结自己跑，另一行说明会后那一遍跑完、自动总结开关打开时才跑；纠正失败也照常总结，最后两行列出本章九步。',
    phoneEn: 'The picture builds in order: a constructed stored transcript of five lines — constructed meaning invented for this chapter, not a real recording — each with a speaker tag, noted as still able to mishear a name and having no title or summary yet. Two boxes appear one at a time, correct and summarize, which run with no click, then a line marks ask and export as only acting when you click. A chain line says transcript to correct to summary runs by itself; another says it starts after the final pass only if the auto-summary switch is on.',
    phoneZh: '画面按顺序形成：一份存好的五行终稿（构造例：本章编的，不是真实录音），每行带说话人标签，并标出还可能听错名字、还没有标题和总结。两个框逐个出现：纠正、总结，自己跑、不用点；再一行标出追问、导出只有你点才做。一行链说明终稿到纠正到总结自己跑，另一行说明会后那一遍跑完、自动总结开关打开时才跑。',
  }, {
    en: 'The picture builds in order: the stored transcript before correction, five lines, line 1 with the misheard Preeya. The five lines pack into one batch: the LINES row reads 5 ≤ 250, and the RUNES row reads 24 + 28 + 21 + 12 + 21 = 106 ≤ 20,000, so one request. A rune is one character; a space or punctuation mark counts too, and the count is text only. The caps are app-set, not a model limit: a following line starts a new batch when the batch already holds 250 lines or adding it would pass 20,000 runes, and a single line longer than 20,000 goes alone. The request goes out as one list of line number and text, with the dictionary riding along, Preeya to Priya. After correction the answer fixes Preeya to Priya but leaves line 4 out, and the stored transcript changes only that one word. A last line says a failed batch keeps its lines and the rest land in one save.',
    zh: '画面按顺序形成：纠正前存好的终稿，五行，第 1 行是听错的 Preeya。五行打进一批：行那行读作 5 ≤ 250，正文字数那行读作 24 + 28 + 21 + 12 + 21 = 106 ≤ 20,000，所以一个请求。一个 rune 是一个字符，空格和标点也各算一个，这个数只算正文。上限是 app 自己定的，不是模型的上限：下一行在当前批已有 250 行、或加上它会超过 20,000 字时另起一批；单独一行超过 20,000 字就自己成一批。请求以一张清单发出，每条是行号和文字，词典跟着走，Preeya 改成 Priya。纠正后答案把 Preeya 改成 Priya，但漏了第 4 行；存回的终稿只改了那一个词。最后一行说失败的一批保留原文，其余批次一次存回。',
  }, {
    en: 'The picture builds in order from a new constructed example: 250 short mic lines on track 1 and 1 system line on track 2. A track is one audio source\'s recording. The mic track finishes transcribing first; its 250 mic lines fill one correction batch, which runs while the system track still transcribes, one request at a time, and its result is kept by recognised line text. Echo dropping removes whole mic lines only, so a kept line\'s correction stays valid. When the system track finishes, the final correction splits into a 250-mic batch, which is reused and not asked again, and a 1-system batch, which is asked because the mic-only results have no system lines. A failed batch is left out and asked again. The summary then reads the stored transcript. A language model on this Mac does not overlap, because it shares the GPU and memory with recognition. Release 2.1.4 ships this; related proposals #4640 (closed, not merged) and #4644 (open) are not drawn as a shipped speedup.',
    zh: '画面按顺序形成，用一条新构造例：音轨 1 是 250 行短麦克风文字，音轨 2 是 1 行系统文字。音轨是一个音源的录音。麦克风音轨先转写完，250 行填满一批纠正，在系统音轨还在转写时就跑起来，一次只有一个请求，结果按识别出的行文字留着。回声剔除只删整行麦克风文字，所以留下的行，它的纠正仍然有效。系统音轨也转写完后，正式纠正分成两批：250 行麦克风那批复用、不再问；1 行系统那批再问一次，因为只装麦克风的表里没有系统行。失败的那批会被跳过，之后再问。然后总结读存好的终稿。在 Mac 本机跑的语言模型不重叠，因为它和识别共用 GPU 和内存。2.1.4 发布里有这个机制；相关的 #4640（已关闭、未合并）和 #4644（开着）不画成已经发布的速度收益。',
  }, {
    en: `The picture builds in order: the summary re-reads the stored transcript as speaker and text lines — the corrected text if correction landed, the recognized text if it failed — and the five lines plus the four line breaks between them are ${recordRunes} runes, which fit one 12,000-rune window (${recordLineSum} + ${recordNewlines} line breaks = ${recordRunes}). Then a constructed long call of 100,000 runes appears as one bar and splits into 9 windows, one per 12,000-rune chunk; this constructed input cuts at the cap, while real text also cuts at sentence boundaries. The 12,000-rune window is an app-set cap, not a model limit.`,
    zh: `画面按顺序形成：总结把存好的终稿重读成说话人加文字的行——纠正成功读改好的、失败读识别的——五行加上它们之间的四个换行共 ${recordRunes} 字，装进一个 12,000 字的窗（${recordLineSum} + ${recordNewlines} = ${recordRunes}）。接着一场构造的长会议 100,000 字画成一根长条，再切成 9 个窗，每窗 12,000 字一块；这个构造输入按上限切，真实文字还会在句末切。12,000 字的窗是 app 自己定的上限，不是模型的上限。`,
  }, {
    en: 'The picture builds in order: nine constructed window answers of 3,998 runes each appear, just under the 4,000-rune cap. Three answers plus the two line breaks between them are 3 × 3,998 + 2 × 2 = 11,998, under the 12,000-rune window, so three answers go into one group; the nine answers merge into three, then into one. The 4,000 trim is an app-set cap, not a model limit.',
    zh: '画面按顺序形成：九段构造的窗答案出现，每段 3,998 字，略低于 4,000 字上限。三段答案加上它们之间的两个换行是 3 × 3,998 + 2 × 2 = 11,998，在 12,000 字的窗内，所以三段并成一组；九段答案并成三段，再并成一段。4,000 字的裁断是 app 自己定的上限，不是模型的上限。',
  }, {
    en: 'The picture builds in order: one empty JSON object { } appears, then it fills into valid JSON — transcript_summary opens with quoted title and content, then quoted todo_list appears — two top-level keys and three leaf values, the model\'s answer. Then the answer is saved on the meeting row two ways: the title goes into its own title column, and one summary column holds a JSON with title, body, todos and generated_at. The title is stored in the column and again inside the summary; content becomes body, todo_list becomes todos, and the save time becomes generated_at. The summary is written in your main language.',
    zh: '画面按顺序形成：一个空的 JSON 对象 { } 出现，然后填成合法 JSON——transcript_summary 打开并带上带引号的 title 和 content，再出现带引号的 todo_list——两个顶层键、三个叶子值，这是模型的答案。接着答案分两处存到会议行上：标题放进单独的 title 列，另有一个 summary 列装一段 JSON，带 title、body、todos、generated_at。标题既进那一列、又在总结里再存一次；content 变成 body，todo_list 变成 todos，存下的时刻变成 generated_at。总结用你的主要语言写。',
  }, {
    en: 'The picture builds in order: three rules for picking windows, then six pre-cut windows, one line each, made up for this picture. The 6,000 context cap is app-set, not a model limit. The question who will send the file splits into the words who, will, send, the and file; the first question has no earlier Q&A. The score appears one window at a time: window 1 is 0, then window 2 is 2, window 3 is 4, window 4 is 1, window 5 is 4, window 6 is 3. Then the top windows fill one at a time: window 3 at 4, then window 5 ties at 4 but the earlier window 3 wins, then window 6 at 3 gives the top three windows 3, 5 and 6. Their lines join in order: 35, then plus 2 and 26 gives 63, then plus 2 and 25 gives 90, so 35 + 26 + 25 + 2 + 2 = 90, under the 6,000-rune cap; each +2 is the blank line between two windows, two newline runes, and a rune is one character, with a space or a punctuation mark counting too. A CJK (Chinese, Japanese, Korean) example shows 发送文件 adding its whole word and the bigrams 发送, 送文 and 文件, so a window holding it once scores 4. The request carries the question, the summary and those windows; the transcript outranks the summary, and the answer Speaker 1 on Friday is read from window 3. The windows are already cut: cutting a raw transcript is not shown.',
    zh: '画面按顺序形成：三条挑窗规则，再是六个预先切好的窗，每窗一行，这张图编的例子。6,000 字的上下文上限是 app 自己定的，不是模型的上限。问题 who will send the file 拆成 who、will、send、the、file 这几个词；第一问没有更早的问答。得分一个窗一个窗出现：第 1 窗 0，接着第 2 窗 2、第 3 窗 4、第 4 窗 1、第 5 窗 4、第 6 窗 3。然后靠前的窗一个接一个亮起：第 3 窗是 4，接着第 5 窗也是 4 但靠前的第 3 窗胜出，第 6 窗是 3，前三名是第 3、5、6 窗。它们的行按顺序合并：35，加 2 和 26 得 63，再加 2 和 25 得 90，即 35 + 26 + 25 + 2 + 2 = 90，在 6,000 字上限内；每个 +2 是两个窗之间的空行，也就是两个换行 rune，而一个 rune 是一个字符，空格和标点也各算一个。CJK（中文、日文、韩文）例子：发送文件 整词加上二元组 发送、送文、文件，一个窗里出现一次就得分 4。请求带着问题、总结和这些窗，终稿比总结更算数，答案 Speaker 1 周五发从第 3 窗读出。这些窗是预先切好的：不画把原始终稿切成窗的过程。',
  }, {
    en: 'The picture builds in order: the five stored lines with a Copy and a Save button. Copy fills the clipboard with plain lines, time, name, text, and a constructed translation rides on the next line after its line, marked with an arrow. Save writes Thursday plan dot txt through a file dialog, named from the meeting\'s title column. The Markdown variant appears with a title line and bold times, and the same translation rides on the next line after its line, marked with a greater-than sign. A last line gives the label rules.',
    zh: '画面按顺序形成：五行存稿和复制、导出两个按钮。复制把纯文本行放进剪贴板：时间、名字、文字；一句构造的译文挂在原文下一行，前面带箭头。导出经文件对话框写出 Thursday plan.txt，文件名取自会议的标题列。Markdown 版出现：一行标题加粗体时间，同一句译文挂在原文下一行，前面带大于号。最后一行给出标签规则。',
  }, {
    en: 'The picture builds four rows one at a time: correct reads the stored lines and the dictionary and rewrites words only, summarize reads the stored transcript (corrected or not) and writes two places on the meeting row, the title in its own title column and one summary JSON holding the title, body and to-dos, ask reads picked windows, the summary and earlier answers and appends the answer, export reads the stored lines and the title column for the file name and writes the clipboard or a file. The closing question asks which of these claims have tests or evaluation evidence.',
    zh: '画面逐行形成四行：纠正读存稿和词典、只改文字；总结读存好的终稿（无论纠正成没成功），往会议行写两处——标题写进单独的 title 列，再写一段 summary JSON 装标题、正文和待办；追问读挑出的窗、总结和历史问答、追加答案；导出读存稿和标题列（拿文件名），写剪贴板或文件。收尾问题问这些结论哪些有测试或评测证据。',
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
  const H = $derived((phone ? [300, 780, 560, 640, 620, 326, 560, 326, 291] : [560, 560, 560, 560, 560, 560, 560, 580, 530])[step]);
  const LP_PHONE = [6, 736, 520, 596, 576, 6, 520, 6, 6];

  const PHASE_COUNTS = [6, 5, 5, 4, 4, 5, 13, 5, 5];
  const PHASE_MS = [900, 900, 900, 900, 900, 900, 600, 900, 900];
  const REST_MS = 2200;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    phase = 0;
    const count = PHASE_COUNTS[s];
    const msPer = PHASE_MS[s];
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * msPer));
      const ms = count * msPer + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const motionFrames = (isPhone: boolean, s: number): { x: number; y: number; w: number; h: number }[] => (isPhone ? [
    [{ x: 15, y: 50, w: 270, h: 106 }, { x: 15, y: 160, w: 270, h: 32 }, { x: 15, y: 196, w: 270, h: 32 }, { x: 15, y: 248, w: 270, h: 14 }, { x: 15, y: 234, w: 270, h: 14 }, { x: 15, y: 264, w: 270, h: 14 }],
    [{ x: 15, y: 64, w: 270, h: 180 }, { x: 15, y: 260, w: 270, h: 100 }, { x: 15, y: 372, w: 270, h: 100 }, { x: 15, y: 488, w: 270, h: 140 }, { x: 15, y: 644, w: 270, h: 76 }],
    [{ x: 15, y: 64, w: 270, h: 116 }, { x: 15, y: 64, w: 270, h: 56 }, { x: 15, y: 190, w: 270, h: 84 }, { x: 15, y: 284, w: 270, h: 100 }, { x: 15, y: 390, w: 270, h: 64 }],
    [{ x: 15, y: 64, w: 270, h: 216 }, { x: 15, y: 282, w: 270, h: 52 }, { x: 15, y: 346, w: 270, h: 80 }, { x: 15, y: 440, w: 270, h: 100 }],
    [{ x: 15, y: 64, w: 270, h: 140 }, { x: 15, y: 64, w: 270, h: 140 }, { x: 15, y: 210, w: 270, h: 120 }, { x: 15, y: 350, w: 270, h: 100 }],
    [{ x: 15, y: 36, w: 270, h: 116 }, { x: 15, y: 36, w: 270, h: 116 }, { x: 15, y: 36, w: 270, h: 116 }, { x: 15, y: 36, w: 270, h: 116 }, { x: 15, y: 162, w: 270, h: 150 }],
    askFramesPhone,
    [{ x: 15, y: 36, w: 270, h: 78 }, { x: 15, y: 114, w: 270, h: 78 }, { x: 15, y: 192, w: 270, h: 38 }, { x: 15, y: 230, w: 270, h: 68 }, { x: 15, y: 296, w: 270, h: 26 }],
    [{ x: 15, y: 34, w: 270, h: 58 }, { x: 15, y: 96, w: 270, h: 44 }, { x: 15, y: 144, w: 270, h: 44 }, { x: 15, y: 192, w: 270, h: 44 }, { x: 15, y: 242, w: 270, h: 22 }],
  ] : [
    [{ x: 20, y: 70, w: 680, h: 176 }, { x: 20, y: 266, w: 320, h: 76 }, { x: 380, y: 266, w: 320, h: 76 }, { x: 20, y: 362, w: 680, h: 66 }, { x: 20, y: 448, w: 680, h: 50 }, { x: 20, y: 496, w: 680, h: 38 }],
    [{ x: 20, y: 70, w: 680, h: 150 }, { x: 20, y: 236, w: 680, h: 76 }, { x: 20, y: 328, w: 680, h: 72 }, { x: 20, y: 416, w: 680, h: 100 }, { x: 20, y: 416, w: 680, h: 118 }],
    [{ x: 20, y: 70, w: 680, h: 130 }, { x: 20, y: 76, w: 680, h: 58 }, { x: 20, y: 210, w: 680, h: 84 }, { x: 20, y: 304, w: 680, h: 92 }, { x: 20, y: 404, w: 680, h: 60 }],
    [{ x: 20, y: 70, w: 680, h: 146 }, { x: 160, y: 222, w: 400, h: 30 }, { x: 20, y: 254, w: 680, h: 70 }, { x: 20, y: 338, w: 680, h: 100 }],
    [{ x: 20, y: 80, w: 680, h: 108 }, { x: 20, y: 80, w: 680, h: 108 }, { x: 20, y: 210, w: 680, h: 108 }, { x: 20, y: 350, w: 680, h: 108 }],
    [{ x: 20, y: 64, w: 680, h: 190 }, { x: 20, y: 64, w: 680, h: 190 }, { x: 20, y: 64, w: 680, h: 190 }, { x: 20, y: 64, w: 680, h: 190 }, { x: 20, y: 278, w: 680, h: 150 }],
    askFramesDesktop,
    [{ x: 20, y: 70, w: 680, h: 140 }, { x: 20, y: 222, w: 680, h: 136 }, { x: 20, y: 372, w: 680, h: 50 }, { x: 20, y: 436, w: 680, h: 80 }, { x: 20, y: 522, w: 680, h: 30 }],
    [{ x: 20, y: 70, w: 680, h: 84 }, { x: 20, y: 174, w: 680, h: 76 }, { x: 20, y: 270, w: 680, h: 76 }, { x: 20, y: 366, w: 680, h: 76 }, { x: 20, y: 462, w: 680, h: 40 }],
  ])[s];
  const frames = $derived(motionFrames(phone, step));
  const focus = $derived(frames[Math.min(phase, frames.length - 1)]);

  const longWindows = Math.ceil(VOXT_LONG_MEETING_RUNES / VOXT_SUMMARY_WINDOW_MAX_RUNES);
  const capK = (VOXT_SUMMARY_INTERMEDIATE_MAX_RUNES / 1000).toFixed(0);
  // Constructed answers just under the 4,000 cap, so three plus two separators fit one 12,000 window.
  const answerRunes = 3998;
  const answerJoin = 3 * answerRunes + 2 * 2;
  // Step 7 uses pre-cut windows: each line IS one window, so ranking and joining can be checked by hand.
  const askTerms = ['who', 'will', 'send', 'the', 'file'];
  // CJK: a question adds its whole run plus each two-character run (followUpSearchTerms).
  const cjkChars = [...'发送文件'];
  const cjkTerms = [cjkChars.join(''), ...cjkChars.slice(0, -1).map((c, i) => c + cjkChars[i + 1])];
  const cjkWindow = '我们明天发送文件给客户';
  const cjkScore = cjkTerms.reduce((n, term) => n + (cjkWindow.split(term).length - 1), 0);
  const askWindows = [
    'calm opening, no questions',
    'Priya will review the budget',
    'Speaker 1 will send the file Friday',
    'the budget goes out today',
    'the file: will you send it',
    'send the plan to the team',
  ];
  const askPicks = askWindows.map((line, i) => {
    const lower = line.toLowerCase();
    const per = askTerms
      .map((term) => ({ term, count: lower.split(term).length - 1 }))
      .filter((p) => p.count > 0);
    return { i, line, per, score: per.reduce((n, p) => n + p.count, 0) };
  });
  const askRanked = [...askPicks].sort((a, b) => b.score - a.score || a.i - b.i);
  const askTopPicks = askRanked.slice(0, VOXT_FOLLOWUP_MAX_WINDOWS);
  const askTop = askTopPicks.map((p) => p.i + 1);
  const askTopList = askTop.map((n) => 'w' + n).join(' · ');
  const askTie = askRanked.length > 1 && askRanked[0].score === askRanked[1].score
    ? { a: askRanked[0].i + 1, b: askRanked[1].i + 1, score: askRanked[0].score }
    : null;
  let askRun = 0;
  const askJoin = askTopPicks.map((p, k) => {
    const sep = k > 0 ? 2 : 0;
    askRun += sep + [...p.line].length;
    return { w: p.i + 1, sep, total: askRun };
  });
  const askLens = askTopPicks.map((p) => [...p.line].length);
  const askSepText = askJoin.slice(1).map((j) => j.sep).join(' + ');
  const askArith = askSepText
    ? `${askLens.join(' + ')} + ${askSepText} = ${askRun}`
    : `${askLens.join(' + ')} = ${askRun}`;
  const askOrder = askJoin.map((j) => `w${j.w} ${j.total}`).join(' → ');
  const askTopRank = (i: number) => {
    const idx = askTopPicks.findIndex((p) => p.i === i);
    return idx < 0 ? 99 : 9 + idx;
  };
  const askRowFramesDesktop = askPicks.map((_, i) => ({ x: 20, y: 110 + i * 30, w: 680, h: 28 }));
  const askFramesDesktop = [
    { x: 20, y: 96, w: 680, h: 196 },
    { x: 20, y: 294, w: 680, h: 60 },
    { x: 40, y: 358, w: 640, h: 22 },
    ...askRowFramesDesktop,
    { x: 80, y: 378, w: 560, h: 22 },
    { x: 80, y: 378, w: 560, h: 22 },
    { x: 80, y: 378, w: 560, h: 22 },
    { x: 20, y: 398, w: 680, h: 122 },
  ];
  const askRowFramesPhone = askPicks.map((_, i) => ({ x: 15, y: 96 + i * 32, w: 270, h: 30 }));
  const askFramesPhone = [
    { x: 15, y: 92, w: 270, h: 198 },
    { x: 15, y: 292, w: 270, h: 60 },
    { x: 15, y: 356, w: 270, h: 30 },
    ...askRowFramesPhone,
    { x: 15, y: 382, w: 270, h: 22 },
    { x: 15, y: 382, w: 270, h: 22 },
    { x: 15, y: 382, w: 270, h: 22 },
    { x: 15, y: 402, w: 270, h: 106 },
  ];
  const jobRows = [
    { job: t('correct', '纠正'), reads: t('stored lines + your dictionary', '存稿 + 你的词典'), writes: t('rewrites words only — times, speakers, order stay', '只改文字 —— 时间、说话人、顺序不动') },
    { job: t('summarize', '总结'), reads: t('the stored transcript, corrected or not', '存好的终稿，无论纠正成没成功'), writes: t('title column + summary JSON', '标题列 + 总结 JSON') },
    { job: t('ask', '追问'), reads: t('picked windows + summary + earlier Q&A', '挑出的窗 + 总结 + 历史问答'), writes: t('appends the answer to the chat', '把答案追加进问答记录') },
    { job: t('export', '导出'), reads: t('the stored lines + title', '存好的行 + 标题列'), writes: t('the clipboard or a file', '剪贴板或文件') },
  ];
  const ariaLabel = (i: number) => {
    const a = ariaLabels[i];
    const en = phone && a.phoneEn ? a.phoneEn : a.en;
    const zh = phone && a.phoneZh ? a.phoneZh : a.zh;
    return t(en, zh);
  };
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={ariaLabel(step)}>
      <defs>
        <marker id="se-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={phone ? 15 : W / 2} y={phone ? 20 : 27} text-anchor={phone ? 'start' : 'middle'} class="title">{phone ? t('AFTER THE MEETING', '散会之后') : t('AFTER THE MEETING · THE CHAIN', '散会之后 · 一条链')}</text>
        <text x={phone ? 15 : W / 2} y={phone ? 36 : 50} text-anchor={phone ? 'start' : 'middle'} class="subtitle">{t('chain = jobs that run one after another', '链 = 一个接一个跑的活')}</text>
        {#if !phone}
          <rect x="20" y="70" width="680" height="176" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="96" class="label">{t('THE STORED TRANSCRIPT · a constructed Thursday-plan meeting (invented, not a real recording)', '存好的终稿 · 新构造的周四计划会（本章编的，不是真实录音）')}</text>
          {#each meet as line, i}
            <text x="40" y={124 + i * 23} class="mono">{line.span} · {line.raw}</text>
            <rect x="596" y={111 + i * 23} width={line.sp === 'me' ? 40 : 84} height="19" rx="6" fill={spSoft(line.sp)} stroke={spColor(line.sp)} />
            <text x={line.sp === 'me' ? 616 : 638} y={125 + i * 23} text-anchor="middle" class="tagpill" fill={spColor(line.sp)}>{spName(line.sp)}</text>
          {/each}
          <text x="40" y="238" class="detail" data-role="stored-motiv">{t('still can mishear a name · no title or summary yet', '还可能听错名字 · 还没有标题和总结')}</text>
          {#if phase >= 1}
            <rect x="20" y="266" width="320" height="76" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="40" y="296" class="label blue">{t('CORRECT · runs by itself (no click)', '纠正 · 自己跑（不用点）')}</text>
            <text x="40" y="322" class="detail">{t('fixes misheard words', '修听错的词')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="380" y="266" width="320" height="76" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="400" y="296" class="label blue">{t('SUMMARIZE · runs by itself (no click)', '总结 · 自己跑（不用点）')}</text>
            <text x="400" y="322" class="detail">{t('writes a title and to-dos', '写标题和待办')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="20" y="362" width="320" height="66" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="390" class="label">{t('ASK · only when you click', '追问 · 只有你点才做')}</text>
            <text x="40" y="412" class="detail">{t('questions about the meeting', '问这场会议的问题')}</text>
            <rect x="380" y="362" width="320" height="66" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="400" y="390" class="label">{t('EXPORT · only when you click', '导出 · 只有你点才做')}</text>
            <text x="400" y="412" class="detail">{t('clipboard or file', '剪贴板或文件')}</text>
          {/if}
          {#if phase >= 4}
            <text x={W / 2} y="472" text-anchor="middle" class="formula">{t('transcript → correct → summary · runs by itself (no click)', '终稿 → 纠正 → 总结 · 自己跑（不用点）')}</text>
            <text x={W / 2} y="494" text-anchor="middle" class="detail">{t('a failed correction still leads to a summary — it reads the recognized text', '纠正失败也照常总结 —— 那时读的是识别的原文')}</text>
          {/if}
          {#if phase >= 5}
            <text x="28" y="510" class="pt">·</text>
            <text x="38" y="510" class="detail" data-role="trigger">{t('runs after the final pass only if the auto-summary switch is on', '会后那一遍跑完、自动总结开关打开时才跑')}</text>
            <text x="28" y="530" class="pt">·</text>
            <text x="38" y="530" class="detail">{t('this chapter: the chain (1) · correct (2) · overlap (3) · summarize (4–6) · ask (7) · export (8) · the evidence question (9)', '本章：链（1）· 纠正（2）· 重叠（3）· 总结（4–6）· 追问（7）· 导出（8）· 证据之问（9）')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: internal/meeting/manager_finalize.go; settings/meeting.go.', '出处：internal/meeting/manager_finalize.go；settings/meeting.go。')}</text>
        {:else}
          <rect x="15" y="50" width="270" height="106" rx="10" fill="var(--bg)" stroke="var(--fg)" data-role="stored-panel" />
          <text x="30" y="64" class="label">{t('CONSTRUCTED = INVENTED HERE, NOT REAL', '存好的终稿 · 构造例（本章编的，非真实录音）')}</text>
          {#each meet as line, i}
            <text x="30" y={78 + i * 14} class="mono">{line.span} · {line.raw.length > 17 ? line.raw.slice(0, 16) + '…' : line.raw}</text>
            <text x="270" y={78 + i * 14} text-anchor="end" class="tagpill" fill={spColor(line.sp)}>{spName(line.sp)}</text>
          {/each}
          <text x="30" y="150" class="detail" data-role="stored-motiv">{t('name may be misheard · no title or summary yet', '可能听错名字 · 还没有标题和总结')}</text>
          {#if phase >= 1}
            <rect x="15" y="160" width="270" height="32" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="30" y="174" class="label blue">{t('CORRECT · runs by itself (no click)', '纠正 · 自己跑（不用点）')}</text>
            <text x="30" y="189" class="detail">{t('fixes misheard words', '修听错的词')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="15" y="196" width="270" height="32" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="30" y="210" class="label blue">{t('SUMMARIZE · runs by itself (no click)', '总结 · 自己跑（不用点）')}</text>
            <text x="30" y="225" class="detail">{t('writes a title and to-dos', '写标题和待办')}</text>
          {/if}
          {#if phase >= 4}
            <text x={W / 2} y="242" text-anchor="middle" class="formula">{t('transcript → correct → summary (no click)', '终稿 → 纠正 → 总结（不用点）')}</text>
          {/if}
          {#if phase >= 3}
            <text x={W / 2} y="256" text-anchor="middle" class="detail">{t('ASK · EXPORT · only when you click', '追问 · 导出 · 只有你点才做')}</text>
          {/if}
          {#if phase >= 5}
            <text x={W / 2} y="272" text-anchor="middle" class="detail" data-role="trigger">{t('only after final pass · auto-summary switch on', '会后那一遍跑完、自动总结开关打开时才跑')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: manager_finalize.go.', '出处：manager_finalize.go。')}</text>
        {/if}
      {:else if step === 1}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('CORRECT · IN BATCHES', '纠正 · 分批')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{t('batch = the lines one request carries', '一批 = 一个请求装的行')}</text>
        <text x={W / 2} y={phone ? 59 : 64} text-anchor="middle" class="subtitle2">{phone ? t('app-set cap, not a model limit', 'app-set 上限，不是模型上限') : t("app-set cap = a size chosen in the app's code, not measured from the model", 'app-set 上限 = app 代码里定的尺寸，不是从模型量出来的')}</text>
        {#if !phone}
          <rect x="20" y="70" width="680" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="94" class="label">{t('STORED · BEFORE CORRECTION (constructed)', '存好的终稿 · 纠正前（构造例）')}</text>
          {#each meet as line, i}
            <text x="40" y={118 + i * 20} class="mono">{line.span} · {spName(line.sp)} · {line.raw}</text>
          {/each}
          <text x="680" y="210" text-anchor="end" class="detail">{t('the recognized text — correct reads exactly these lines', '识别原文 —— 纠正读的就是这几行')}</text>
          {#if phase >= 1}
            <rect x="20" y="236" width="680" height="76" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="40" y="262" class="label">{t('AT MOST 250 LINES OR 20,000 RUNES · WHICHEVER FILLS FIRST SPLITS', '最多 250 行或 20,000 字 · 谁先满谁就先分批')}</text>
            <text x="40" y="290" class="formula">{t('LINES', '行')} {VOXT_POST_MEETING_LINES} ≤ {VOXT_CORRECT_BATCH_LINES} · {t('RUNES', '正文字数')} {textSum} = {textRunes} ≤ {(VOXT_CORRECT_BATCH_RUNES / 1000).toFixed(0)},000 → 1 {t('request', '个请求')}</text>
            <text x="40" y="308" class="detail">{t('a rune = 1 character (space and punctuation count); one line over 20,000 goes alone', '一个 rune = 一个字符（空格和标点也算）；单独一行超过 20,000 字就自己成一批')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="20" y="328" width="680" height="72" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="40" y="352" class="label blue">{t('THE REQUEST · ONE LIST', '请求 · 一张清单')}</text>
            <text x="40" y="376" class="mono">{'[{"i":1,"text":"can Preeya join Thursday"}, …]'}</text>
            <text x="680" y="394" text-anchor="end" class="detail">{t('your dictionary rides along (Ch. 8): Preeya → Priya', '你的词典跟着走（第 8 章）：Preeya → Priya')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="20" y="416" width="680" height="100" rx="10" fill="var(--bg)" stroke="var(--gen)" stroke-width="1.5" />
            <text x="40" y="440" class="label">{t('AFTER CORRECTION → STORED', '纠正后 → 存回')}</text>
            <text x="40" y="464" class="mono">i:1 · can <tspan font-weight="700" fill="var(--gen)">Priya</tspan> join Thursday · {t('fixed', '改好了')}</text>
            <text x="40" y="486" class="mono">i:4 · {t('missing from the answer → stays as recognized', '答案里没提 → 保留识别的原文')}</text>
            <text x="40" y="508" class="detail">{t('times, speakers and order never change — only words', '时间、说话人、顺序都不动 —— 只改文字')}</text>
          {/if}
          {#if phase >= 4}
            <text x="38" y="532" class="detail">{t('a failed batch keeps its lines; the rest land in one save (Ch. 6\'s per-part fallback)', '失败的一批保留原文，其余批次一次存回（第 6 章的逐段兜底）')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: internal/meeting/correct.go (CorrectTranscript).', '出处：internal/meeting/correct.go（CorrectTranscript）。')}</text>
        {:else}
          <rect x="15" y="64" width="270" height="180" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="88" class="label">{t('STORED · BEFORE CORRECTION', '存好的终稿 · 纠正前')}</text>
          {#each meet as line, i}
            <text x="30" y={114 + i * 25} class="mono">{line.span} · {line.raw.length > 24 ? line.raw.slice(0, 23) + '…' : line.raw}</text>
          {/each}
          {#if phase >= 1}
            <rect x="15" y="260" width="270" height="108" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="30" y="284" class="label">{t('AT MOST 250 LINES OR 20,000', '最多 250 行或 20,000 字')}</text>
            <text x="30" y="310" class="formula">{t('LINES', '行')} {VOXT_POST_MEETING_LINES} ≤ {VOXT_CORRECT_BATCH_LINES}</text>
            <text x="30" y="334" class="formula">{t('RUNES', '正文字数')} {textSum}</text>
            <text x="30" y="350" class="formula">= {textRunes} ≤ {(VOXT_CORRECT_BATCH_RUNES / 1000).toFixed(0)},000 → 1 {t('request', '个请求')}</text>
            <text x="30" y="364" class="detail">{t('first full splits · 1 rune = 1 char', '谁先满谁分批 · 1 个 rune = 1 字符')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="15" y="372" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="30" y="396" class="label blue">{t('THE REQUEST · ONE LIST', '请求 · 一张清单')}</text>
            <text x="30" y="420" class="mono">{'[{"i":1,"text":"can Preeya…"}'}</text>
            <text x="30" y="446" class="detail">{t('dictionary rides along (Ch. 8):', '词典跟着走（第 8 章）：')}</text>
            <text x="30" y="464" class="detail">Preeya → Priya</text>
          {/if}
          {#if phase >= 3}
            <rect x="15" y="488" width="270" height="140" rx="10" fill="var(--bg)" stroke="var(--gen)" stroke-width="1.5" />
            <text x="30" y="512" class="label">{t('AFTER CORRECTION → STORED', '纠正后 → 存回')}</text>
            <text x="30" y="536" class="mono">i:1 · can Priya… · {t('fixed', '改好了')}</text>
            <text x="30" y="560" class="mono">i:4 · {t('missing → stays', '没提 → 保留')}</text>
            <text x="30" y="590" class="detail">{t('times, speakers and order', '时间、说话人、顺序')}</text>
            <text x="30" y="610" class="detail">{t('never change — only words', '都不动 —— 只改文字')}</text>
          {/if}
          {#if phase >= 4}
            <text x="30" y="664" class="detail">{t('a failed batch keeps its lines;', '失败的一批保留原文；')}</text>
            <text x="30" y="684" class="detail">{t('the rest land in one save (Ch. 6)', '其余一次存回（第 6 章）')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: correct.go.', '出处：correct.go。')}</text>
        {/if}
      {:else if step === 2}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('CORRECT · OVERLAP WITH TRACK 2', '纠正 · 和音轨 2 重叠')}</text>
        <text x={W / 2} y={phone ? 45 : 50} text-anchor="middle" class="subtitle">{t("track = one audio source's recording", '音轨 = 一个音源的录音')}</text>
        <text x={W / 2} y={phone ? 59 : 64} text-anchor="middle" class="subtitle2">{t('overlap = correct track 1 while track 2 still transcribes', '重叠 = 音轨 2 还在转写时先纠正音轨 1')}</text>
        {#if !phone}
          <rect x="20" y="70" width="680" height="130" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="92" class="label">{t('TWO TRACKS · new constructed example', '两条音轨 · 新构造例')}</text>
          <text x="40" y="118" class="mono">{t(`TRACK 1 · mic · ${VOXT_CORRECT_BATCH_LINES} short lines`, `音轨 1 · 麦克风 · ${VOXT_CORRECT_BATCH_LINES} 行短文字`)}</text>
          <rect x="300" y="104" width="220" height="18" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="410" y="117" text-anchor="middle" class="detail">{phase >= 1 ? t('transcribed', '转写完了') : t('transcribing', '正在转写')}</text>
          <text x="680" y="118" text-anchor="end" class="detail">{phase >= 1 ? t('done first', '先完成') : ''}</text>
          <text x="40" y="150" class="mono">{t('TRACK 2 · system · 1 line', '音轨 2 · 系统 · 1 行')}</text>
          <rect x="300" y="136" width="220" height="18" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="410" y="149" text-anchor="middle" class="detail">{phase >= 3 ? t('transcribed', '转写完了') : t('transcribing', '正在转写')}</text>
          <text x="680" y="150" text-anchor="end" class="detail">{phase >= 3 ? t('both done', '两条都完成') : t('still transcribing', '还在转写')}</text>
          {#if phase >= 1}
            <text x="40" y="184" class="detail">{t('track 1 finishes first, so its correction can start early', '音轨 1 先转完，所以它的纠正可以提前开始')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="20" y="210" width="680" height="84" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="40" y="232" class="label blue">{t('CORRECT TRACK 1 · one request at a time', '纠正音轨 1 · 一次一个请求')}</text>
            <rect x="40" y="242" width="300" height="38" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="190" y="265" text-anchor="middle" class="mono">{t(`batch 1 · ${VOXT_CORRECT_BATCH_LINES} mic lines`, `第 1 批 · ${VOXT_CORRECT_BATCH_LINES} 行麦克风`)}</text>
            <text x="360" y="265" class="detail">{phase >= 3 ? t('done · kept by recognised line text', '完成 · 按识别出的行文字留着') : t('runs while track 2 still transcribes', '在音轨 2 还在转写时跑')}</text>
            <text x="40" y="286" class="detail">{t('a failed batch is left out and asked again after the final pass', '失败的那批先跳过，会后那一遍跑完再问一次')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="20" y="304" width="680" height="92" rx="10" fill="var(--bg)" stroke="var(--gen)" stroke-width="1.5" />
            <text x="40" y="326" class="label">{t('TRACK 2 DONE · the final correction runs', '音轨 2 也完成 · 正式纠正开跑')}</text>
            <text x="40" y="348" class="mono" fill="var(--gen)">{t(`batch [${VOXT_CORRECT_BATCH_LINES} mic] reused — not asked again`, `第 [${VOXT_CORRECT_BATCH_LINES} 行麦克风] 批直接复用 —— 不再问一次`)}</text>
            <text x="40" y="370" class="mono">{t('batch [1 system] asked — the mic-only results have no system lines', '第 [1 行系统] 批再问一次 —— 只存麦克风的结果里没有系统行')}</text>
            <text x="40" y="388" class="detail">{t('echo drop removes whole mic lines only, so a kept line keeps its fix', '回声剔除只删整行麦克风文字，所以留下的行保留纠正')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="20" y="404" width="680" height="60" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="426" class="label">{t('SUMMARY · re-reads the stored transcript', '总结 · 重读存好的终稿')}</text>
            <text x="40" y="448" class="detail">{t('corrected where it worked, recognised where it failed', '纠正成功的读改好的，失败的读识别原文')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('A language model on this Mac does not overlap: it shares the GPU and memory with recognition.', '在 Mac 本机跑的语言模型不重叠：它和识别共用 GPU 和内存。')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Shipped in release 2.1.4 (#4649). Related proposals not drawn: #4640 closed-unmerged · #4644 open.', '2.1.4 发布里有这个机制（#4649）。相关提案不画： #4640 已关闭未合并 · #4644 开着。')}</text>
        {:else}
          <rect x="15" y="64" width="270" height="116" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="84" class="label">{t('TWO TRACKS · new constructed example', '两条音轨 · 新构造例')}</text>
          <text x="30" y="108" class="mono">{t(`TRACK 1 · mic · ${VOXT_CORRECT_BATCH_LINES} lines`, `音轨 1 · 麦克风 · ${VOXT_CORRECT_BATCH_LINES} 行`)}</text>
          <text x="270" y="108" text-anchor="end" class="detail">{phase >= 1 ? t('transcribed', '转写完了') : t('transcribing', '正在转写')}</text>
          <text x="30" y="132" class="mono">{t('TRACK 2 · system · 1 line', '音轨 2 · 系统 · 1 行')}</text>
          <text x="270" y="132" text-anchor="end" class="detail">{phase >= 3 ? t('transcribed', '转写完了') : t('still transcribing', '还在转写')}</text>
          {#if phase >= 1}
            <text x="30" y="160" class="detail">{t('track 1 finishes first', '音轨 1 先转完')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="15" y="190" width="270" height="84" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="30" y="212" class="label blue">{t('CORRECT TRACK 1 · 1 request', '纠正音轨 1 · 一次一个请求')}</text>
            <rect x="30" y="222" width="240" height="30" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="242" text-anchor="middle" class="mono">{t(`batch · ${VOXT_CORRECT_BATCH_LINES} mic`, `第 1 批 · ${VOXT_CORRECT_BATCH_LINES} 行麦克风`)}</text>
            <text x="30" y="266" class="detail">{phase >= 3 ? t('done · left for reuse', '完成 · 留给后面复用') : t('runs during track 2', '在音轨 2 转写时跑')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="15" y="284" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--gen)" stroke-width="1.5" />
            <text x="30" y="306" class="label">{t('TRACK 2 DONE', '音轨 2 也完成')}</text>
            <text x="30" y="328" class="mono" fill="var(--gen)">{t(`reuse [${VOXT_CORRECT_BATCH_LINES} mic]`, `复用 [${VOXT_CORRECT_BATCH_LINES} 行麦克风]`)}</text>
            <text x="30" y="348" class="mono">{t('ask again [1 system]', '再问 [1 行系统]')}</text>
            <text x="30" y="368" class="detail">{t('echo drop removes whole lines only', '回声剔除只删整行')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="15" y="390" width="270" height="64" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="412" class="label">{t('SUMMARY reads the store', '总结读存好的终稿')}</text>
            <text x="30" y="434" class="detail">{t('corrected if landed, recognised if failed', '成功读改好的，失败读原文')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Mac-local model: no overlap, shared GPU.', 'Mac 本机模型：不重叠，共用 GPU。')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('2.1.4 · #4640 closed-unmerged · #4644 open', '2.1.4 · #4640 关未合并 · #4644 开着')}</text>
        {/if}
      {:else if step === 3}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('SUMMARIZE · READ IN WINDOWS', '总结 · 按窗读')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{phone ? t('window = a 12,000-rune chunk the app sends', '窗 = app 一次送出的一块，12,000 字') : t('window = a 12,000-rune chunk the app sends at a time', '窗 = app 一次送出的一块，12,000 字')}</text>
        <text x={W / 2} y={phone ? 59 : 64} text-anchor="middle" class="subtitle2">{t('12,000 = app-set cap, not a model limit', '12,000 = app-set 上限，不是模型上限')}</text>
        {#if !phone}
          <rect x="20" y="70" width="680" height="146" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="92" class="label">{t('THE SUMMARY RE-READS THE STORE', '总结重读存好的终稿')}</text>
          {#each recordLines as line, i}
            <text x="40" y={116 + i * 20} class="mono">{line}</text>
          {/each}
          <text x="680" y="210" text-anchor="end" class="detail">{t('corrected text if correction landed, recognized if it failed', '纠正成功读改好的，失败读识别的')}</text>
          {#if phase >= 1}
            <text x={W / 2} y="240" text-anchor="middle" class="formula">{recordLineSum} + {recordNewlines} {t('line breaks', '个换行')} = {recordRunes} ≤ {(VOXT_SUMMARY_WINDOW_MAX_RUNES / 1000).toFixed(0)},000 {t('runes → 1 window', '字 → 1 个窗')}</text>
            <g data-windows={phase >= 3 ? longWindows : 1}>
              {#if phase < 3}
                <rect x="20" y="254" width="680" height="70" rx="10" fill="var(--bg)" stroke="var(--gen)" stroke-width="1.5" />
                <text x="40" y="278" class="label">{t('WINDOW 1 · 145 RUNES (FITS 12,000)', '窗 1 · 145 字（12,000 以内）')}</text>
                <text x="40" y="302" class="detail">{t('one chunk the app sends at once', 'app 一次送出的一块')}</text>
                {#if phase >= 2}
                  <text x="40" y="352" class="label">{t('THE SAME CALL AT FULL LENGTH · 100,000 RUNES (CONSTRUCTED)', '同一场会议完整长度 · 100,000 字（构造例）')}</text>
                  <rect x="20" y="362" width="680" height="26" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
                  <text x="680" y="409" text-anchor="end" class="detail">{t('too long for one window', '一个窗装不下')}</text>
                {/if}
              {:else}
                <text x="40" y="278" class="label">{t('THE SAME CALL AT FULL LENGTH · 100,000 RUNES → 9 WINDOWS (CONSTRUCTED)', '同一场会议完整长度 · 100,000 字 → 9 个窗（构造例）')}</text>
                {#each Array.from({ length: longWindows }) as _, k}
                  <rect x={20 + k * 75} y="292" width="70" height="34" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" data-window={k + 1} />
                  <text x={55 + k * 75} y="314" text-anchor="middle" class="tag">w{k + 1}</text>
                {/each}
                <text x="40" y="352" class="detail">{t('100,000 ÷ 12,000 = 8.33 → 9 windows', '100,000 ÷ 12,000 = 8.33 → 9 个窗')}</text>
              {/if}
            </g>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('This constructed input cuts at the 12,000-rune cap; real text also cuts at sentence boundaries.', '这个构造输入在 12,000 字上限切；真实文字还会按句子边界切。')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/meeting/manager_summary.go, summary.go.', '出处：internal/meeting/manager_summary.go、summary.go。')}</text>
        {:else}
          <rect x="15" y="64" width="270" height="216" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="88" class="label">{t('THE SUMMARY RE-READS THE STORE', '总结重读存好的终稿')}</text>
          {#each recordLines as line, i}
            <text x="30" y={114 + i * 25} class="mono">{line}</text>
          {/each}
          <text x="30" y="248" class="detail">{t('corrected if it landed,', '纠正成功读改好的，')}</text>
          <text x="30" y="266" class="detail">{t('recognized if it failed', '失败读识别的')}</text>
          {#if phase >= 1}
            <text x={W / 2} y="300" text-anchor="middle" class="formula">{recordRunes} ≤ {(VOXT_SUMMARY_WINDOW_MAX_RUNES / 1000).toFixed(0)},000 {t('runes → 1 window', '字 → 1 个窗')}</text>
            <text x={W / 2} y="322" text-anchor="middle" class="detail">{t(`= ${recordLineSum} + ${recordNewlines} line breaks`, `= ${recordLineSum} + ${recordNewlines} 个换行`)}</text>
            <g data-windows={phase >= 3 ? longWindows : 1}>
              {#if phase < 3}
                <rect x="15" y="346" width="270" height="80" rx="10" fill="var(--bg)" stroke="var(--gen)" stroke-width="1.5" />
                <text x="30" y="372" class="label">{t('WINDOW 1 · 145 RUNES', '窗 1 · 145 字')}</text>
                <text x="30" y="396" class="detail">{t('fits 12,000', '12,000 以内')}</text>
                {#if phase >= 2}
                  <text x="30" y="456" class="label">{t('FULL LENGTH · 100,000 RUNES (CONSTRUCTED)', '完整长度 · 100,000 字（构造例）')}</text>
                  <rect x="15" y="466" width="270" height="22" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
                {/if}
              {:else}
                <text x="30" y="456" class="label">{t('FULL LENGTH · 100,000 → 9 WINDOWS', '完整长度 · 100,000 → 9 个窗')}</text>
                {#each Array.from({ length: longWindows }) as _, k}
                  <rect x={15 + (k % 3) * 90} y={470 + Math.floor(k / 3) * 28} width="80" height="22" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" data-window={k + 1} />
                  <text x={55 + (k % 3) * 90} y={485 + Math.floor(k / 3) * 28} text-anchor="middle" class="tag">w{k + 1}</text>
                {/each}
                <text x={W / 2} y="578" text-anchor="middle" class="formula">100,000 ÷ 12,000 → {longWindows}</text>
              {/if}
            </g>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Constructed; real text also cuts at sentences.', '构造例；真实文字也按句末切。')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: manager_summary.go, summary.go.', '出处：manager_summary.go、summary.go。')}</text>
        {/if}
      {:else if step === 4}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('SUMMARIZE · SUMMARIZE AGAIN', '总结 · 再总结一次')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{phone ? t('answers trimmed to 4,000', '答案裁到 4,000 字') : t('nine answers trimmed to 4,000', '九段答案裁到 4,000 字')}</text>
        <text x={W / 2} y={phone ? 59 : 64} text-anchor="middle" class="subtitle2">{t('4,000 = app-set cap, not a model limit', '4,000 = app-set 上限，不是模型上限')}</text>
        {#if !phone}
          <g data-answer-cards={phase >= 2 ? 1 : phase >= 1 ? 3 : longWindows}>
            {#if phase === 0}
              {#each Array.from({ length: longWindows }) as _, k}
                <rect x={20 + k * 75} y="90" width="70" height="60" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" data-card={k + 1} />
                <text x={55 + k * 75} y="116" text-anchor="middle" class="tag">w{k + 1}</text>
                <text x={55 + k * 75} y="136" text-anchor="middle" class="detail">{answerRunes.toLocaleString()}</text>
              {/each}
            {:else if phase === 1}
              {#each [0, 1, 2] as j}
                <rect x={20 + j * 226} y="90" width="210" height="90" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" stroke-width="1.5" data-card={j + 1} />
                <text x={125 + j * 226} y="124" text-anchor="middle" class="label">3 {t('answers', '段答案')}</text>
                <text x={125 + j * 226} y="150" text-anchor="middle" class="detail">{t(`3 × 3,998 + 2 × 2 = 11,998`, `3 × 3,998 + 2 × 2 = 11,998`)}</text>
              {/each}
            {:else}
              <rect x="20" y="90" width="680" height="110" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" stroke-width="1.5" data-card="1" />
              <text x={W / 2} y="140" text-anchor="middle" class="label">{t('1 summary of the 9 answers', '九段答案合成 1 段总结')}</text>
              <text x={W / 2} y="168" text-anchor="middle" class="detail">{t(`3 × 3,998 + 2 × 2 = ${answerJoin.toLocaleString()} ≤ 12,000`, `3 × 3,998 + 2 × 2 = ${answerJoin.toLocaleString()} ≤ 12,000`)}</text>
            {/if}
          </g>
          {#if phase >= 1}
            <text x={W / 2} y="210" text-anchor="middle" class="formula">{t(`9 constructed answers of ${answerRunes.toLocaleString()} (cap 4,000)`, `九段构造答案，每段 ${answerRunes.toLocaleString()} 字（上限 4,000）`)}</text>
            <text x={W / 2} y="242" text-anchor="middle" class="formula">{t(`each group: 3 × ${answerRunes.toLocaleString()} + 2 × 2 = ${answerJoin.toLocaleString()} ≤ 12,000`, `每组：3 × ${answerRunes.toLocaleString()} + 2 × 2 = ${answerJoin.toLocaleString()} ≤ 12,000`)}</text>
            <text x={W / 2} y="276" text-anchor="middle" class="formula">{phase >= 2 ? t('9 → 3 → 1 answer', '9 → 3 → 1 段答案') : t('9 → 3 summaries', '9 → 3 段总结')}</text>
          {/if}
          {#if phase >= 3}
            <text x={W / 2} y="316" text-anchor="middle" class="detail">{t('summarize again until one answer is left', '一直再总结，直到只剩一段答案')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: summary.go (GenerateSummary).', '出处：summary.go（GenerateSummary）。')}</text>
        {:else}
          <g data-answer-cards={phase >= 2 ? 1 : phase >= 1 ? 3 : longWindows}>
            {#if phase === 0}
              {#each Array.from({ length: longWindows }) as _, k}
                <rect x={20 + (k % 3) * 88} y={80 + Math.floor(k / 3) * 64} width="80" height="48" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" data-card={k + 1} />
                <text x={60 + (k % 3) * 88} y={108 + Math.floor(k / 3) * 64} text-anchor="middle" class="tag">w{k + 1} {answerRunes.toLocaleString()}</text>
              {/each}
            {:else if phase === 1}
              {#each [0, 1, 2] as j}
                <rect x="15" y={80 + j * 64} width="270" height="52" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" stroke-width="1.5" data-card={j + 1} />
                <text x="150" y={111 + j * 64} text-anchor="middle" class="label">3 {t('answers', '段答案')} · 11,998</text>
              {/each}
            {:else}
              <rect x="15" y="80" width="270" height="96" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" stroke-width="1.5" data-card="1" />
              <text x="150" y="122" text-anchor="middle" class="label">{t('1 summary of 9', '九段合成 1 段')}</text>
              <text x="150" y="150" text-anchor="middle" class="detail">{answerJoin.toLocaleString()} ≤ 12,000</text>
            {/if}
          </g>
          {#if phase >= 1}
            <text x={W / 2} y="310" text-anchor="middle" class="formula">{t(`9 constructed answers of ${answerRunes.toLocaleString()} (cap 4,000)`, `九段构造答案，每段 ${answerRunes.toLocaleString()} 字（上限 4,000）`)}</text>
            <text x={W / 2} y="342" text-anchor="middle" class="formula">{t(`3 × 3,998 + 2 × 2 = ${answerJoin.toLocaleString()}`, `3 × 3,998 + 2 × 2 = ${answerJoin.toLocaleString()}`)}</text>
            <text x={W / 2} y="374" text-anchor="middle" class="formula">{phase >= 2 ? t('9 → 3 → 1', '9 → 3 → 1') : t('9 → 3 summaries', '9 → 3 段总结')}</text>
          {/if}
          {#if phase >= 3}
            <text x={W / 2} y="410" text-anchor="middle" class="detail">{t('again until one is left', '一直再总结到剩一段')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: summary.go.', '出处：summary.go。')}</text>
        {/if}
      {:else if step === 5}
        <text x={phone ? 15 : W / 2} y={phone ? 18 : 27} text-anchor={phone ? 'start' : 'middle'} class="title">{t('SUMMARIZE · THE ANSWER', '总结 · 交回的答案')}</text>
        <text x={W / 2} y={phone ? 32 : 50} text-anchor="middle" class="subtitle">{phone ? t('one JSON object · written in your main language', '一个 JSON 对象 · 用你的主要语言写') : t('one JSON object stored on the meeting row', '一个 JSON 对象，存到会议行上')}</text>
        {#if !phone}
          <g data-fields={phase >= 3 ? 3 : phase >= 2 ? 2 : phase >= 1 ? 1 : 0}>
            <rect x="20" y="64" width="680" height="190" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="40" y="88" class="label blue">{t("THE MODEL'S ANSWER · ONE VALID JSON OBJECT", '模型交回的答案 · 一个合法 JSON 对象')}</text>
            {#if phase === 0}
              <text x={W / 2} y="176" text-anchor="middle" class="mono" data-json-line>{'{ }'}</text>
            {/if}
            {#if phase >= 1}
              <text x="40" y="114" class="mono" data-json-line>{'{'}</text>
              <text x="52" y="134" class="mono" data-json-line>{'"transcript_summary": {'}</text>
              <text x="72" y="154" class="mono" data-json-line>{'"title": "Thursday plan",'}</text>
            {/if}
            {#if phase >= 2}
              <text x="72" y="174" class="mono" data-json-line>{'"content": "Priya joins; budget first…"'}</text>
              <text x="52" y="194" class="mono" data-json-line>{'},'}</text>
            {/if}
            {#if phase >= 3}
              <text x="52" y="214" class="mono" data-json-line>{'"todo_list": ["send the file Friday"]'}</text>
              <text x="40" y="234" class="mono" data-json-line>{'}'}</text>
            {/if}
          </g>
          {#if phase >= 4}
            <text x="40" y="282" class="label blue">{t('SAVED ON THE MEETING ROW · TITLE COLUMN + SUMMARY COLUMN', '存到会议行 · 标题列 + 总结列')}</text>
            <rect x="20" y="292" width="196" height="70" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" data-store="title" />
            <text x="32" y="316" class="label">{t('title column', '标题列')}</text>
            <text x="32" y="342" class="mono">Thursday plan</text>
            <rect x="228" y="292" width="472" height="70" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" data-store="summary" />
            <text x="240" y="316" class="label">{t('summary column · JSON keys', '总结列 · JSON 键')}</text>
            <text x="240" y="342" class="mono">{t('title · body · todos · generated_at', 'title · body · todos · generated_at')}</text>
            <text x="40" y="392" class="formula">{t('title → its own column, and again inside the summary', '标题 → 单独一列，总结里再存一次')}</text>
            <text x="40" y="412" class="formula">{t('content → body · todo_list → todos · the save time → generated_at', 'content → body · todo_list → todos · 存下的时刻 → generated_at')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('written in your main language', '用你的主要语言写')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: manager_summary.go, summary.go, store.go.', '出处：manager_summary.go、summary.go、store.go。')}</text>
        {:else}
          <g data-fields={phase >= 3 ? 3 : phase >= 2 ? 2 : phase >= 1 ? 1 : 0}>
            <rect x="15" y="36" width="270" height="116" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="30" y="50" class="label blue">{t("THE MODEL'S ANSWER · VALID JSON", '模型交回的答案 · 合法 JSON')}</text>
            {#if phase === 0}
              <text x="150" y="96" text-anchor="middle" class="mono" data-json-line>{'{ }'}</text>
            {/if}
            {#if phase >= 1}
              <text x="30" y="66" class="mono" data-json-line>{'{ "transcript_summary": {'}</text>
              <text x="58" y="80" class="mono" data-json-line>{'"title": "Thursday plan",'}</text>
            {/if}
            {#if phase >= 2}
              <text x="30" y="94" class="mono" data-json-line>"content":</text>
              <text x="44" y="108" class="mono" data-json-line>"Priya joins; budget first…"</text>
              <text x="42" y="122" class="mono" data-json-line>{'},'}</text>
            {/if}
            {#if phase >= 3}
              <text x="30" y="136" class="mono" data-json-line>"todo_list": ["send the file Friday"]</text>
              <text x="30" y="150" class="mono" data-json-line>{'}'}</text>
            {/if}
          </g>
          {#if phase >= 4}
            <text x="30" y="168" class="label blue">{t('SAVED ON THE ROW', '存到会议行')}</text>
            <rect x="15" y="174" width="270" height="30" rx="8" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" data-store="title" />
            <text x="30" y="192" class="label">{t('title column', '标题列')}</text>
            <text x="128" y="192" class="mono">Thursday plan</text>
            <rect x="15" y="208" width="270" height="50" rx="8" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" data-store="summary" />
            <text x="30" y="224" class="label">{t('summary column · JSON keys', '总结列 · JSON 键')}</text>
            <text x="30" y="246" class="mono">title · body · todos · generated_at</text>
            <text x="30" y="274" class="formula">{t('title → column + inside summary', '标题 → 一列 + 总结里')}</text>
            <text x="30" y="288" class="detail">{t('content→body · todo_list→todos', 'content→body · todo_list→todos')}</text>
            <text x="30" y="302" class="detail">{t('save time → generated_at', '存下的时刻 → generated_at')}</text>
          {/if}
          <text x={W / 2} y={H - 8} text-anchor="middle" class="footnote">{t('Sources: manager_summary.go, summary.go, store.go.', '出处：manager_summary.go、summary.go、store.go。')}</text>
        {/if}
      {:else if step === 6}
        <text x={W / 2} y={phone ? 25 : 27} text-anchor="middle" class="title">{t('ASK · PICKING WINDOWS', '追问 · 挑窗')}</text>
        <text x={W / 2} y={phone ? 47 : 50} text-anchor="middle" class="subtitle">{phone
          ? t('score = how often the question\'s words appear', '得分 = 问题的词在窗里出现几次')
          : t('score = how often the question\'s words appear in a window', '得分 = 问题的词在一个窗里出现几次')}</text>
        {#if !phone}
          <text x={W / 2} y="68" text-anchor="middle" class="label">{t('PICK WINDOWS · 6,000 = app-set cap, not a model limit · uses ③', '挑窗 · 6,000 = app-set 上限，不是模型上限 · 用 ③')}</text>
          <text x={W / 2} y="85" text-anchor="middle" class="detail"><tspan data-rule="1">① {t('fits (≤ 3 windows, ≤ 6,000 runes) → all', '装得下（≤ 3 窗、≤ 6,000 字）→ 全部')}</tspan> · <tspan data-rule="2">② {t('whole meeting → first + last', '问整场 → 首尾')}</tspan> · <tspan class="blue" font-weight="700" data-rule="3">③ {t('else → score, tie → earlier, top 3', '其余 → 按词频，同分靠前，取前三')}</tspan></text>
          <text x="40" y="102" class="label">{t('SIX PRE-CUT WINDOWS · one line each (made up for this picture)', '六个预先切好的窗 · 每窗一行（这张图编的例子）')}</text>
          {#each askPicks as p, i}
            {@const isTop = phase >= askTopRank(p.i)}
            <rect x="20" y={110 + i * 30} width="680" height="28" rx="8"
              data-win={p.i + 1} data-top={isTop ? '1' : '0'}
              fill={isTop ? 'var(--gen-soft)' : 'var(--bg)'}
              stroke={isTop ? 'var(--gen)' : 'var(--line)'}
              stroke-width={isTop ? 1.5 : 1} />
            <text x="32" y={128 + i * 30} class="tag">w{p.i + 1}</text>
            <text x="62" y={128 + i * 30} class="mono">{p.line}</text>
            {#if phase >= 3 + i}
              <text x="470" y={128 + i * 30} data-match={p.i + 1} class="detail">{p.per.length ? p.per.map((x) => x.term + (x.count > 1 ? '×' + x.count : '')).join(' · ') : '—'}</text>
              <text x="690" y={128 + i * 30} data-score={p.i + 1} text-anchor="end" class="formula">= {p.score}</text>
            {/if}
          {/each}
          {#if phase >= 1}
            <rect x="20" y="294" width="680" height="60" rx="10" fill="var(--bg)" stroke="var(--line)" data-question="1" />
            <text x="40" y="314" class="label">{t('THE QUESTION', '问题')}</text>
            <text x="150" y="314" class="mono">"who will send the file?"</text>
            <text x="40" y="334" class="detail">{t('its words (2+ letters): who · will · send · the · file — each window is scored on these', '它的词（两个字母以上）：who · will · send · the · file —— 每个窗按这些词打分')}</text>
          {/if}
          {#if phase >= 2}
            <text x="40" y="370" data-cjk="1" class="detail">{t(`CJK (Chinese, Japanese, Korean): ${cjkChars.join('')} → ${cjkTerms.join(' · ')}; one hit each = 1+1+1+1 = ${cjkScore}`, `CJK（中文、日文、韩文）：${cjkChars.join('')} → ${cjkTerms.join(' · ')}；每个词各出现一次 = 1+1+1+1 = ${cjkScore}`)}</text>
          {/if}
          {#if phase >= 9}
            <text x={W / 2} y="390" text-anchor="middle" data-rank="1" class="formula">{#if phase >= 11}{t(`top 3: ${askTopList}`, `前三：${askTopList}`)}{:else if askTie && phase >= 10}{t(`w${askTie.a} = w${askTie.b} = ${askTie.score} → tie, earlier w${askTie.a} wins`, `w${askTie.a} = w${askTie.b} = ${askTie.score} → 并列，靠前的 w${askTie.a} 胜出`)}{:else}{t(`w${askTop[0]} = ${askTopPicks[0].score} → rank 1`, `w${askTop[0]} = ${askTopPicks[0].score} → 第 1`)}{/if}</text>
          {/if}
          {#if phase >= 12}
            <rect x="20" y="398" width="680" height="122" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" data-budget="1" />
            <text x="40" y="418" class="label blue">{t('BUDGET + REQUEST · 6,000 = app-set cap, not a model limit', '预算 + 请求 · 6,000 = app-set 上限，不是模型上限')}</text>
            <text x="40" y="438" data-budget-sum="1" class="formula">{askArith} ≤ {(VOXT_FOLLOWUP_WINDOW_MAX_RUNES / 1000).toFixed(0)},000</text>
            <text x="40" y="456" class="detail">{t(`join order: ${askOrder}`, `合并顺序：${askOrder}`)}</text>
            <text x="40" y="474" data-newline="1" data-rune="1" class="detail">{t('each +2 = the blank line\'s two newlines; a rune = one character, so spaces and punctuation count', '每个 +2 = 两窗之间空行的两个换行 rune；一个 rune = 一个字符，空格和标点也算')}</text>
            <text x="40" y="492" data-firstq="1" class="detail">{t(`the request carries the question · earlier Q&A (none on the first question) · the summary · ${askTopList}`, `请求带着问题 · 历史问答（第一问没有）· 总结 · ${askTopList}`)}</text>
            <text x="40" y="510" class="detail">{t('the transcript outranks the summary; the answer “Speaker 1, on Friday” is read from w3', '终稿比总结更算数；答案「Speaker 1，周五发」从 w3 读出')}</text>
          {/if}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Pre-cut windows: each line is one whole window; cutting a raw transcript is not shown.', '预先切好的窗：每行就是一个完整窗，不画把原稿切成窗的过程。')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: internal/meeting/followup.go (RelevantFollowUpContext, followUpSearchTerms, joinFollowUpSelectedWindows).', '出处：internal/meeting/followup.go（RelevantFollowUpContext、followUpSearchTerms、joinFollowUpSelectedWindows）。')}</text>
        {:else}
          <text x="18" y="62" data-rule="1" class="detail">{t('① fits (≤ 3 windows, ≤ 6,000) → all', '① 装得下（≤ 3 窗、≤ 6,000 字）→ 全部')}</text>
          <text x="18" y="76" data-rule="2" class="detail">{t('② whole meeting → first + last', '② 问整场 → 首尾')}</text>
          <text x="18" y="90" data-rule="3" class="detail blue" font-weight="700">{t('③ else → score, tie → earlier, top 3', '③ 其余 → 按词频，同分靠前，取前三')}</text>
          {#each askPicks as p, i}
            {@const isTop = phase >= askTopRank(p.i)}
            <rect x="15" y={96 + i * 32} width="270" height="30" rx="8"
              data-win={p.i + 1} data-top={isTop ? '1' : '0'}
              fill={isTop ? 'var(--gen-soft)' : 'var(--bg)'}
              stroke={isTop ? 'var(--gen)' : 'var(--line)'}
              stroke-width={isTop ? 1.5 : 1} />
            <text x="28" y={108 + i * 32} class="tag">w{p.i + 1}</text>
            {#if phase >= 3 + i}
              <text x="272" y={108 + i * 32} data-score={p.i + 1} text-anchor="end" class="formula">{t('score', '得分')} {p.score}</text>
            {/if}
            <text x="28" y={123 + i * 32} class="mono">{p.line}</text>
          {/each}
          {#if phase >= 1}
            <rect x="15" y="292" width="270" height="60" rx="10" fill="var(--bg)" stroke="var(--line)" data-question="1" />
            <text x="28" y="312" class="label">{t('THE QUESTION', '问题')}</text>
            <text x="28" y="334" class="mono">"who will send the file?"</text>
            <text x="28" y="350" class="detail">{t('its words: who · will · send · the · file', '它的词：who · will · send · the · file')}</text>
          {/if}
          {#if phase >= 2}
            <text x="15" y="364" data-cjk="1" class="detail">{t(`CJK (Chinese, Japanese, Korean): ${cjkChars.join('')} →`, `CJK（中文、日文、韩文）：${cjkChars.join('')} →`)}</text>
            <text x="15" y="378" data-cjk="1" class="detail">{cjkTerms.join(' · ')}; 1+1+1+1 = {cjkScore}</text>
          {/if}
          {#if phase >= 9}
            <text x={W / 2} y="394" text-anchor="middle" data-rank="1" class="formula">{#if phase >= 11}{t(`top 3: ${askTopList}`, `前三：${askTopList}`)}{:else if askTie && phase >= 10}{t(`w${askTie.a} = w${askTie.b} = ${askTie.score}, tie; earlier w${askTie.a} wins`, `w${askTie.a} = w${askTie.b} = ${askTie.score}，并列；靠前的 w${askTie.a} 胜出`)}{:else}{t(`w${askTop[0]} = ${askTopPicks[0].score} → rank 1`, `w${askTop[0]} = ${askTopPicks[0].score} → 第 1`)}{/if}</text>
          {/if}
          {#if phase >= 12}
            <rect x="15" y="402" width="270" height="106" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" data-budget="1" />
            <text x="28" y="418" class="label blue">{t('6,000 = app-set cap, not a model limit', '6,000 = app-set 上限，不是模型上限')}</text>
            <text x="28" y="435" data-budget-sum="1" class="formula">{askArith} ≤ {(VOXT_FOLLOWUP_WINDOW_MAX_RUNES / 1000).toFixed(0)},000</text>
            <text x="28" y="452" class="detail">{t(`join: ${askOrder}`, `合并：${askOrder}`)}</text>
            <text x="28" y="469" data-newline="1" data-rune="1" class="detail">{t('+2 = 2 newlines; rune = 1 char, space & punct', '每个 +2 = 两个换行；rune = 1 个字符，含空格和标点')}</text>
            <text x="28" y="486" data-firstq="1" class="detail">{t(`question · summary · ${askTopList}; no earlier Q&A`, `问题 · 总结 · ${askTopList}；第一问没有更早问答`)}</text>
            <text x="28" y="503" class="cut">{t('transcript outranks summary; answer ← w3', '终稿比总结更算数；答案 ← w3')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Pre-cut windows, one per line; source followup.go.', '预先切好的窗，每行一个；出处 followup.go。')}</text>
        {/if}
      {:else if step === 7}
        <text x={phone ? 15 : W / 2} y={phone ? 18 : 27} text-anchor={phone ? 'start' : 'middle'} class="title">{phone ? t('EXPORT · TXT OR MD', '导出 · TXT 或 MD') : t('EXPORT · TXT OR MARKDOWN', '导出 · TXT 或 Markdown')}</text>
        <text x={W / 2} y={phone ? 32 : 50} text-anchor="middle" class="subtitle">{t('export = taking the transcript out of the app', '导出 = 把终稿拿出 app')}</text>
        {#if !phone}
          <rect x="20" y="70" width="680" height="140" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="94" class="label">{t('THE STORED LINES · TWO BUTTONS', '存好的行 · 两个按钮')}</text>
          <text x="40" y="120" class="mono" data-stored-row="1">00:05 · Me · can Priya join Thursday</text>
          <text x="40" y="142" class="mono" data-stored-row="2">00:40 · Speaker 1 · she reviews the budget first · +3 {t('more', '行')}</text>
          <rect x="480" y="108" width="90" height="30" rx="8" fill="var(--bg)" stroke="var(--fg)" />
          <text x="525" y="128" text-anchor="middle" class="detail">{t('Copy', '复制')}</text>
          <rect x="586" y="108" width="94" height="30" rx="8" fill="var(--bg)" stroke="var(--fg)" />
          <text x="633" y="128" text-anchor="middle" class="detail">{t('Save…', '导出…')}</text>
          <text x="40" y="184" class="detail">{t('both read the same stored lines', '两个按钮读同样的存稿行')}</text>
          {#if phase >= 1}
            <rect x="20" y="222" width="680" height="136" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="40" y="248" class="label blue">{t('COPY → THE CLIPBOARD · PLAIN TEXT', '复制 → 剪贴板 · 纯文本')}</text>
            <text x="40" y="274" class="mono" data-clip-row="1">00:05 Me can Priya join Thursday</text>
            <text x="52" y="296" class="mono">{t('-> ', '-> ')}Priya 周四能来吗</text>
            <text x="40" y="318" class="mono" data-clip-row="2">00:40 Speaker 1 she reviews the budget first</text>
            <text x="40" y="344" class="detail">{t('time · name · text; a stored translation takes the next line, started by -> (constructed)', '时间 · 名字 · 文字；译文在下一行，以 -> 开头（构造例）')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="20" y="372" width="680" height="50" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="402" class="detail">{t('SAVE… → a file dialog writes a file named from the title column', '导出… → 文件对话框写一个文件，名字取自标题列')}</text>
            <text x="680" y="402" text-anchor="end" class="mono">Thursday plan.txt</text>
          {/if}
          {#if phase >= 3}
            <rect x="20" y="436" width="680" height="60" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="40" y="462" class="label">{t('THE .md VARIANT · marks like # and **', 'Markdown 版 · 用 # 和 ** 做记号')}</text>
            <text x="40" y="486" class="mono"># Thursday plan · **00:05** Me can Priya join Thursday</text>
            <text x="40" y="510" class="mono">&gt; Priya 周四能来吗</text>
            <text x="680" y="510" text-anchor="end" class="detail">{t('> marks the same translation', '> 表示同一句译文')}</text>
          {/if}
          {#if phase >= 4}
            <text x="38" y="536" class="detail">{t('labels: me → Me · s1 → Speaker 1 · the same translation rides as -> (txt) or > (md)', '标签：me → Me · s1 → Speaker 1 · 同一句译文挂成 ->（txt）或 >（md）')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/meeting/export.go; Voxt/meetings_detail_controller.go.', '出处：internal/meeting/export.go；Voxt/meetings_detail_controller.go。')}</text>
        {:else}
          <rect x="15" y="34" width="270" height="62" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="48" class="label">{t('THE STORED LINES', '存好的行')}</text>
          <rect x="150" y="36" width="54" height="18" rx="6" fill="var(--bg)" stroke="var(--fg)" />
          <text x="177" y="49" text-anchor="middle" class="detail">{t('Copy', '复制')}</text>
          <rect x="208" y="36" width="60" height="18" rx="6" fill="var(--bg)" stroke="var(--fg)" />
          <text x="238" y="49" text-anchor="middle" class="detail">{t('Save…', '导出…')}</text>
          <text x="30" y="64" class="mono" data-stored-row="1">00:05 · Me · can Priya…</text>
          <text x="30" y="78" class="mono" data-stored-row="2">00:40 · Speaker 1 · she…</text>
          <text x="30" y="92" class="detail">{t('both read the same stored lines', '两个按钮读同样的行')}</text>
          {#if phase >= 1}
            <rect x="15" y="100" width="270" height="76" rx="10" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="30" y="114" class="label blue">{t('COPY → CLIPBOARD · PLAIN TEXT', '复制 → 剪贴板 · 纯文本')}</text>
            <text x="30" y="128" class="mono" data-clip-row="1">00:05 Me can Priya…</text>
            <text x="42" y="142" class="mono">-> Priya 周四能来吗</text>
            <text x="30" y="156" class="mono" data-clip-row="2">00:40 Speaker 1 she…</text>
            <text x="30" y="170" class="detail">{t('time·name·text; -> next line (constructed)', '时间·名字·文字；译文下一行（构造）')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="15" y="180" width="270" height="34" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="196" class="detail">{t('SAVE… named from the title column', '导出… 名字取自标题列')}</text>
            <text x="30" y="210" class="mono">Thursday plan.txt</text>
          {/if}
          {#if phase >= 3}
            <rect x="15" y="218" width="270" height="58" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="30" y="232" class="label">{t('THE .md VARIANT · # and **', 'Markdown 版 · # 和 **')}</text>
            <text x="30" y="246" class="mono"># Thursday plan</text>
            <text x="30" y="260" class="mono">**00:05** Me can Priya…</text>
            <text x="30" y="274" class="mono">&gt; Priya 周四能来吗</text>
          {/if}
          {#if phase >= 4}
            <text x="30" y="290" class="detail">{t('me → Me · s1 → Speaker 1 · -> txt, > md', 'me → Me · s1 → Speaker 1 · -> 是 txt，> 是 md')}</text>
          {/if}
          <text x={W / 2} y={H - 8} text-anchor="middle" class="footnote">{t('Sources: export.go.', '出处：export.go。')}</text>
        {/if}
      {:else if step === 8}
        <text x={phone ? 15 : W / 2} y={phone ? 18 : 27} text-anchor={phone ? 'start' : 'middle'} class="title">{phone ? t('ONE ROW · FOUR JOBS', '一行 · 四个活') : t('ONE MEETING ROW · FOUR JOBS', '一行会议记录 · 四个活')}</text>
        <text x={W / 2} y={phone ? 32 : 50} text-anchor="middle" class="subtitle">{t('the meeting row = one meeting\'s stored record', '会议记录行 = 一场会议存下的那条记录')}</text>
        {#if !phone}
          {#each jobRows as row, i}
            {#if phase >= i}
              <rect x="20" y={70 + i * 100} width="680" height="84" rx="10" fill="var(--bg)" stroke={phase === i ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === i ? 1.5 : 1} />
              <text x="40" y={102 + i * 100} class="label">{row.job}</text>
              <text x="40" y={128 + i * 100} class="detail">{t('reads', '读')} · {row.reads}</text>
              <text x="40" y={148 + i * 100} class="detail">{t('writes', '写')} · {row.writes}</text>
            {/if}
          {/each}
          {#if phase >= 4}
            <text x={W / 2} y="490" text-anchor="middle" class="cut">{t('The chain is done — which of these claims have tests or evaluation evidence?', '功能链走完了 —— 哪些结论有测试或评测证据？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/meeting/correct.go, summary.go, followup.go, export.go.', '出处：internal/meeting/correct.go、summary.go、followup.go、export.go。')}</text>
        {:else}
          <rect x="15" y="34" width="270" height="58" rx="10" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 1.5 : 1} />
          <text x="30" y="48" class="label">{jobRows[0].job}</text>
          <text x="30" y="62" class="detail">{t('reads', '读')} · {jobRows[0].reads}</text>
          <text x="30" y="76" class="detail">{t('writes', '写')} · {t('rewrites words only —', '只改文字 ——')}</text>
          <text x="30" y="90" class="detail">{t('times, speakers, order stay', '时间、说话人、顺序不动')}</text>
          {#if phase >= 1}
            <rect x="15" y="96" width="270" height="44" rx="10" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 1.5 : 1} />
            <text x="30" y="110" class="label">{jobRows[1].job}</text>
            <text x="30" y="124" class="detail">{t('reads', '读')} · {jobRows[1].reads}</text>
            <text x="30" y="138" class="detail">{t('writes', '写')} · {jobRows[1].writes}</text>
          {/if}
          {#if phase >= 2}
            <rect x="15" y="144" width="270" height="44" rx="10" fill="var(--bg)" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 1.5 : 1} />
            <text x="30" y="158" class="label">{jobRows[2].job}</text>
            <text x="30" y="172" class="detail">{t('reads', '读')} · {t('picked windows + summary + chat', '挑出的窗 + 总结 + 历史问答')}</text>
            <text x="30" y="186" class="detail">{t('writes', '写')} · {jobRows[2].writes}</text>
          {/if}
          {#if phase >= 3}
            <rect x="15" y="192" width="270" height="44" rx="10" fill="var(--bg)" stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 3 ? 1.5 : 1} />
            <text x="30" y="206" class="label">{jobRows[3].job}</text>
            <text x="30" y="220" class="detail">{t('reads', '读')} · {jobRows[3].reads}</text>
            <text x="30" y="234" class="detail">{t('writes', '写')} · {jobRows[3].writes}</text>
          {/if}
          {#if phase >= 4}
            <text x={W / 2} y="250" text-anchor="middle" class="cut">{t('Which claims have tests or evaluation evidence?', '哪些结论有测试或评测证据？')}</text>
          {/if}
          <text x={W / 2} y="266" text-anchor="middle" class="footnote">{t('Sources: correct.go, summary.go,', '出处：correct.go、summary.go、')}</text>
          <text x={W / 2} y="280" text-anchor="middle" class="footnote">{t('followup.go, export.go.', 'followup.go、export.go。')}</text>
        {/if}
      {/if}
      {#if focus && !(phone && (step === 5 || step === 7 || step === 8))}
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
  .subtitle2 { font-size: 12px; font-weight: 600; fill: var(--accent); }
  .label { font-size: 12px; font-weight: 700; fill: var(--fg); }
  .detail { font-size: 11px; fill: var(--fg); }
  .cut { font-size: 12px; font-weight: 650; fill: var(--accent); }
  .formula { font-family: var(--mono); font-size: 12px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 11.5px; fill: var(--fg); }
  .tag { font-size: 11px; fill: var(--muted); }
  .tagpill { font-family: var(--mono); font-size: 11px; font-weight: 700; }
  .blue { fill: var(--accent); }
  .footnote { font-size: 10.5px; }
  .pt { font-size: 11px; fill: var(--muted); }
  .motion-focus { pointer-events: none; transition: x 240ms, y 240ms, width 240ms, height 240ms; }
  .viz :global(.tag) { font-size: 11px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .cut, .formula, .footnote { font-size: 11px; }
    .subtitle2 { font-size: 10.5px; }
    .mono { font-size: 10.5px; }
    .tagpill { font-size: 10.5px; }
  }
</style>
