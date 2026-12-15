<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_DICT_TERM, VOXT_DICT_ALIAS, VOXT_DICT_SECOND_TERM, VOXT_DICT_TERM_COUNT,
    VOXT_DICT_HINT_COUNT, VOXT_DICT_GLOSSARY_ALL_UP_TO,
    VOXT_DICT_GLOSSARY_MAX_TERMS, VOXT_DICT_GLOSSARY_MAX_BYTES,
    VOXT_DICT_PROFILE_NAMES, VOXT_DICT_PROFILE_COUNT,
    VOXT_DICT_PROFILE_DEFAULT_ROWS, VOXT_DICT_PROFILE_WORK_ROWS,
    VOXT_DICT_PROFILE_ROW_ROUTES, VOXT_DICT_PROFILE_SHARED,
    VOXT_DICT_MAX_IMPORT_ROWS, VOXT_DICT_MAX_TERM_CHARS,
    VOXT_DICT_IMPORT_ACTIVE_PROFILE, VOXT_DICT_IMPORT_KNOWN_TERM, VOXT_DICT_IMPORT_KNOWN_ALIAS,
    VOXT_DICT_IMPORT_KNOWN_NOTE, VOXT_DICT_IMPORT_UNCHANGED_TERM, VOXT_DICT_IMPORT_NEW_TERM, VOXT_DICT_IMPORT_NEW_ALIAS,
    VOXT_DICT_IMPORT_ALIAS, VOXT_DICT_IMPORT_NOTE,
    VOXT_DICT_IMPORT_ADDED, VOXT_DICT_IMPORT_UPDATED, VOXT_DICT_IMPORT_SKIPPED,
    VOXT_LEARN_WATCH_SECONDS, VOXT_LEARN_FIRST_READ_MS, VOXT_LEARN_POLL_MS, VOXT_LEARN_READ_PAD,
    VOXT_LEARN_MAX_EDIT_PERCENT, VOXT_LEARN_SCAN_BATCH, VOXT_LEARN_SCAN_RECORD_CHARS,
    VOXT_LEARN_MAX_PENDING, VOXT_LEARN_MAX_DISMISSED, VOXT_LEARN_DISMISS_DAYS,
    VOXT_LEARN_SUGGESTED_TERM, VOXT_LEARN_SUGGESTED_HEARD, VOXT_LEARN_SCAN_UNREAD, VOXT_LEARN_SCAN_FOUND,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const maxImportRows = VOXT_DICT_MAX_IMPORT_ROWS.toLocaleString('en-US');
  const learnFirstReadSec = (VOXT_LEARN_FIRST_READ_MS / 1000).toFixed(1);
  const learnPollSec = (VOXT_LEARN_POLL_MS / 1000).toString();
  const scanUnreadAfter = VOXT_LEARN_SCAN_UNREAD - VOXT_LEARN_SCAN_BATCH;
  const capLine = 900;
  const capKept = capLine * 2 + 1;
  const capStop = capKept + 1 + capLine;
  const fmt = (n: number) => n.toLocaleString('en-US');
  const steps = [{
    caption: 'Recognition wrote Preeya. One row maps Preeya to Priya; fixing by hand costs 11 keystrokes.',
    captionZh: '识别写成了 Preeya。词典一行把 Preeya 配到 Priya；手动改要按 11 次键。',
  }, {
    caption: 'One row helps three ways. Dictionary-wide notes are the fourth.',
    captionZh: '一行词条有三个去处。整部词典的备注是第四个。',
  }, {
    caption: 'Only enabled terms go to the speech model as hints. An alias stays out.',
    captionZh: '发给语音模型的提示只含启用的词条。别名不进去。',
  }, {
    caption: 'Aliases become the term before cleanup. This works without the language model.',
    captionZh: '别名在清理之前就换成词条。没有语言模型也照样换。',
  }, {
    caption: "Small dictionaries put the whole glossary in system. Large ones list matches at user's start, up to 60 lines or 2,000 bytes.",
    captionZh: '小词典把整个术语表放进 system。大词典把匹配到的词条放在 user 开头，最多 60 行或 2,000 字节。',
  }, {
    caption: 'Dictionary-wide notes are free text for the language model. They never reach the recognizer.',
    captionZh: '全词典备注是写给语言模型的自由文字，不会到识别器。',
  }, {
    caption: 'A dictionary holds named profiles, like Default and Work. Only the active profile feeds the three routes; dictionary notes and speech context stay shared.',
    captionZh: '词典可以分成有名字的档案，比如 Default 和 Work（profile）。三个去处只读当前档案；全词典备注和说话背景不变。',
  }, {
    caption: 'Importing a file adds new terms and fills gaps in known ones. On Work, it never overwrites a note you already wrote.',
    captionZh: '导入文件会把新词加进来，并补上老词缺的别名或备注。在 Work 里，你写过的备注不会被覆盖。',
  }, {
    caption: 'After you paste, Voxt can suggest one word you fixed. Nothing saves by itself: Add saves it as is, Edit changes it first.',
    captionZh: '粘贴之后，Voxt 会把你改对的一个词变成建议。它不会自己保存：点「添加」原样存，点「编辑」改完再存。',
  }, {
    caption: `Scan history sends ${VOXT_LEARN_SCAN_BATCH} unread results at a time to the model Transcribe uses. It suggests names; you still add each one.`,
    captionZh: `「扫描历史」每次把 ${VOXT_LEARN_SCAN_BATCH} 条没读的结果，发给听写用的模型。它只给建议，每个词还要你点「添加」。`,
  }, {
    caption: 'Hints and alias replacement work without the model; the glossary and dictionary notes do not. How long does Voxt keep the recording?',
    captionZh: '提示和别名替换不需要模型；术语表和全词典备注需要。Voxt 把录音留多久？',
  }];
  const ariaLabels = [{
    en: 'Your voice says call Priya, but the speech model writes call Preeya, the wrong name. A separate box shows the text after the dictionary replaces the alias with the term. One dictionary row does this once: a term with its aliases, and an optional private note.',
    zh: '你的声音说 call Priya，语音模型却写成 call Preeya，名字错了。另一个框显示词典把别名换回词条后的文字。词典里一行就能一次修好：一个词条、它的别名，和可选的私有备注。',
  }, {
    en: 'One dictionary row has three parts. The term is the spelling you want. Aliases are what recognition tends to write instead. The row note is private and is not sent anywhere. The row helps in three places: speech hints from the term (a word list the recognizer can expect), alias replacement in the transcript, and a language-model glossary made only from the term and aliases (a term list the model should keep as written). The fourth destination is separate: dictionary-wide settings.Dictionary.Notes goes to the language-model prompt when notes are enabled.',
    zh: '一行词典有三部分。词条是你想要的写法，别名是识别常写成的样子，行内备注是私有的，不发送到任何地方。这行有三个去处：词条去语音模型当提示（一份给识别器的词表），别名在文字稿里换回词条，只有词条和别名组成语言模型术语表（一份让模型照写的词条表）。第四个去处来自另一处设置：整部词典的 settings.Dictionary.Notes 在备注开启时进入语言模型提示。',
  }, {
    en: 'The enabled terms alone are sent to the speech model as hints, the most recently changed first. The alias is not sent, because it is exactly what recognition gets wrong. The dictionary settings must have both the dictionary and the speech hints on. A service with fewer hint slots drops hints from the end, so the newest-changed terms stay at the front.',
    zh: '只有启用的词条会作为提示发给语音模型，最近改过的排前面。别名不发，因为别名正是识别会写错的样子。词典设置里要同时打开词典和语音提示。槽位更少的服务从末尾删提示，最近改过的词条留在前面。',
  }, {
    en: 'After recognition, enabled aliases are replaced by their term in the text, before any language-model cleanup. A Latin alias like Preeya matches whole words, ignoring case: a letter or digit outside Han, Hiragana, Katakana and Hangul on either side blocks the match. A side of the alias that ends in punctuation skips that side’s boundary check. Aliases written in Han, Hiragana, Katakana or Hangul match anywhere; when several aliases could match at the same spot, the longest wins. A term already written correctly is left alone, so this works with the language model off or failing.',
    zh: '识别之后、语言模型清理之前，启用的别名会在文字里换回词条。像 Preeya 这样的拉丁别名按整词匹配、不分大小写：旁边紧挨着汉字、平假名、片假名、韩文以外的字母或数字就不匹配。若别名某一端是标点，那一端不查边界。用汉字、平假名、片假名或韩文写的别名可以在任意位置匹配；同一位置有多个别名能匹配时，最长的胜出。已经写对的词条保持原样，所以语言模型关掉或失败时这一步照样有效。',
  }, {
    en: 'With 30 or fewer distinct enabled terms, all terms become candidates and the rendered glossary sits in the system message. With more than 30, a term becomes a candidate when the replaced text mentions it or any of its aliases; system keeps generic rules. Each example has a labelled compose box with the input and its candidates, and a separate labelled user message box. Example A names a term, so its user message opens with a non-empty glossary, then the input; example B names none, so its user message is only the input. The request input is call Priya after alias replacement. The glossary keeps the longest candidate prefix within 60 lines and 2,000 bytes, stopping at the first line that would cross either limit; later shorter lines are not taken.',
    zh: '不超过 30 个不同的启用词条时，全部成为候选，渲染出的术语表放在 system 消息里。超过 30 个时，替换后的文字提到某个词条本身或它的任一别名，那个词条才成为候选；system 只留通用规则。每个例子各有一个「组装」框，放输入和候选，另有一个单独的「user · 消息」框。例 A 点名词条，user 消息先放非空术语表，再放输入；例 B 没点到，user 消息只有输入。这次请求的输入是别名替换后的 call Priya。术语表只取候选行里不超过 60 行、2,000 字节的最长一段，遇到第一个会超限的行就停；后面的短行也不再取。',
  }, {
    en: 'Dictionary-wide settings.Dictionary.Notes is free text, separate from a row’s private store.Term.Note. When enabled, it joins the language model system layers and never goes to the speech model or transcript replacement. Final messages are system, then history, then user; this request input sits only in user. Notes-off keeps the dictionary notes out of the prompt even while the dictionary is on.',
    zh: '整部词典的 settings.Dictionary.Notes 是自由文字，和行内私有的 store.Term.Note 不同。开启时，它作为单独一层进入语言模型的 system，从不去语音模型或文字稿替换。最终消息顺序是 system、history、user，这次请求的输入只在 user 里。即使词典开着，关掉备注也能让全词典备注不进提示。',
  }, {
    en: 'The dictionary has two named profiles, Default and Work. Default starts active with three rows, two of them switched on; those two enabled rows feed the three routes: speech hints, alias replacement and the glossary. A switch makes Work active, and the same three routes now read Work’s two terms while Default’s rows wait untouched. A strip at the bottom stays shared by both: dictionary notes, which are the personal-dictionary Markdown from the previous step, and speech context, which says who is speaking and about what.',
    zh: '词典有两个有名字的档案，Default 和 Work。Default 一开始是当前档案，有三行、其中两行开着；这两个开着的词条进入三个去处：语音提示、别名替换和术语表。切换后 Work 成为当前档案，同样的三个去处改读 Work 的两个词条，Default 的行原样等着。底部一条是两个档案共享的：全词典备注（也就是上一步的个人词典 Markdown）和说话背景（谁在说、说什么）。',
  }, {
    en: 'The active profile is Work. A file comes in with three rows: a known term with a new alias and a note, a new term, and a row whose term is empty. Import matches each row to the active profile by term, ignoring case. The known term only gains the alias it lacked; its existing note stays and the file’s note is ignored. The new term is added, the row with the empty term is skipped, and Sam, who is not in the file, stays unchanged.',
    zh: '当前档案是 Work。进来一个文件，三行：一个老词条带着新别名和一条备注，一个新词条，一个词条为空的记录。导入按词条把每行对进当前档案，不分大小写。老词条只补它缺的别名；它原来的备注留着，文件里的备注被忽略。新词条加进来，词条为空的那行跳过；Sam 不在文件里，保持不变。',
  }, {
    en: `After a Transcribe result is pasted into another app, Voxt can watch that text field for up to ${VOXT_LEARN_WATCH_SECONDS} seconds: the first read comes after ${learnFirstReadSec} seconds, then one read every ${learnPollSec} second, taking ${VOXT_LEARN_READ_PAD} characters on each side of the insertion. A local rule compares the field before and after the fix: the edit distance must be at most ${VOXT_LEARN_MAX_EDIT_PERCENT} percent of the whole pasted result's length, not of the changed term, and the changed piece must be one whole term of up to four words, with numbers and times skipped. It then turns the fixed term into a suggestion, Priya suggested after you replaced the heard Preeya. This road sends nothing to a language model and keeps the text in memory. The suggestion card offers Add, Edit and Ignore. Voxt saves nothing by itself: Add saves the suggestion as it stands, with no alias, while Edit opens the term dialog, lets you change it, and saves it through the same accept path.`,
    zh: `一次识别结果粘贴进别的应用后，Voxt 可以看着那个输入框最多 ${VOXT_LEARN_WATCH_SECONDS} 秒：头一次读取在 ${learnFirstReadSec} 秒后，之后每 ${learnPollSec} 秒读一次，取插入点前后各 ${VOXT_LEARN_READ_PAD} 个字符。一条本地规则比较改前和改后的输入框：改动的编辑距离不能超过整段粘贴文字长度的 ${VOXT_LEARN_MAX_EDIT_PERCENT}%，不是被改词条的长度；改出来的得是一个整词条、最多四个词，数字和时间跳过。这样它才把改对的词变成建议，比如把听错的 Preeya 换成 Priya 后建议 Priya。这条路不把文字发给语言模型，只在内存里放着。建议卡上有「添加」「编辑…」「忽略」。Voxt 不会自己保存：点「添加」原样存，不带别名；点「编辑」打开词条对话框，改完再走同一条接受路径保存。`,
  }, {
    en: `Scan history is the other road. Voxt takes the finished Transcribe results it has not read yet, oldest first, and sends them ${VOXT_LEARN_SCAN_BATCH} at a time to the language model that Transcribe uses, with a fixed prompt that asks for names and terms; each result is cut to its first ${VOXT_LEARN_SCAN_RECORD_CHARS} characters, and the dictionary is never sent. A local filter drops generic words, reference phrases, route and transport numbers, and names the model made up. The kept names become suggestions, not dictionary entries. After a successful batch of ${VOXT_LEARN_SCAN_BATCH}, its ${VOXT_LEARN_SCAN_UNREAD} unread results become ${VOXT_LEARN_SCAN_UNREAD} − ${VOXT_LEARN_SCAN_BATCH} = ${scanUnreadAfter} and the mark moves so the next scan starts after them. Stopping keeps the suggestions already found; at most ${VOXT_LEARN_MAX_PENDING} wait, ${VOXT_LEARN_MAX_DISMISSED} ignored stay hidden for ${VOXT_LEARN_DISMISS_DAYS} days, and a word already in the dictionary as a term or alias is never suggested.`,
    zh: `扫描历史是另一条路。Voxt 取还没读过的识别结果，从最旧的开始，每 ${VOXT_LEARN_SCAN_BATCH} 条一批，发给听写用的那个语言模型，用固定的提示词要它找名字和术语；每条结果只留前 ${VOXT_LEARN_SCAN_RECORD_CHARS} 个字符，词典从不发出去。一条本地规则会丢掉通用词、指代短语、路线和车次航班号，以及模型自己编的名字。留下的名字变成建议，不直接进词典。一批 ${VOXT_LEARN_SCAN_BATCH} 条成功后，没读的 ${VOXT_LEARN_SCAN_UNREAD} 条变成 ${VOXT_LEARN_SCAN_UNREAD} − ${VOXT_LEARN_SCAN_BATCH} = ${scanUnreadAfter} 条，标记前移，下次扫描从它后面开始。中途停止会保留已经找到的建议；最多 ${VOXT_LEARN_MAX_PENDING} 条等待，${VOXT_LEARN_MAX_DISMISSED} 条忽略的记录保留 ${VOXT_LEARN_DISMISS_DAYS} 天，词典里已有的词条或别名不会再被建议。`,
  }, {
    en: 'With the language model off or failing, the speech hints and the alias replacement still work. The glossary and dictionary-wide notes do not, because both ride in the language-model messages. The master dictionary switch turns all four off. The next chapter asks how long Voxt keeps the recording and its history.',
    zh: '语言模型关掉或失败时，语音提示和别名替换仍然有效。术语表和全词典备注不行，因为两者都随语言模型消息发送。词典总开关一关，四个都不走。下一章看 Voxt 把录音和历史留多久。',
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
  const H = $derived((phone ? [640, 720, 640, 700, 900, 620, 700, 720, 680, 760, 620] : [470, 520, 430, 450, 520, 430, 500, 520, 480, 520, 520])[step]);

  const PHASE_COUNTS = [3, 5, 3, 5, 3, 3, 5, 5, 5, 5, 4];
  const PHASE_MS = 800;
  const REST_MS = 2400;
  const motionFrames = (isPhone: boolean, s: number): { x: number; y: number; w: number; h: number }[] => (isPhone ? [
    [{ x: 20, y: 174, w: 260, h: 46 }, { x: 20, y: 342, w: 260, h: 196 }, { x: 20, y: 230, w: 260, h: 52 }],
    [{ x: 20, y: 62, w: 260, h: 132 }, { x: 20, y: 222, w: 260, h: 86 }, { x: 20, y: 320, w: 260, h: 86 }, { x: 20, y: 418, w: 260, h: 86 }, { x: 20, y: 516, w: 260, h: 86 }],
    [{ x: 20, y: 62, w: 260, h: 150 }, { x: 20, y: 244, w: 260, h: 96 }, { x: 20, y: 244, w: 260, h: 96 }],
    [{ x: 20, y: 62, w: 260, h: 58 }, { x: 20, y: 146, w: 260, h: 58 }, { x: 20, y: 230, w: 260, h: 52 }, { x: 20, y: 306, w: 260, h: 134 }, { x: 20, y: 454, w: 260, h: 70 }],
    [{ x: 34, y: 358, w: 232, h: 66 }, { x: 34, y: 404, w: 232, h: 22 }, { x: 34, y: 432, w: 232, h: 108 }],
    [{ x: 20, y: 62, w: 260, h: 120 }, { x: 20, y: 212, w: 260, h: 96 }, { x: 20, y: 330, w: 260, h: 70 }],
    [{ x: 20, y: 72, w: 260, h: 140 }, { x: 20, y: 372, w: 260, h: 150 }, { x: 20, y: 232, w: 260, h: 120 }, { x: 20, y: 372, w: 260, h: 150 }, { x: 20, y: 540, w: 260, h: 80 }],
    [{ x: 20, y: 62, w: 260, h: 280 }, { x: 28, y: 100, w: 244, h: 58 }, { x: 28, y: 388, w: 244, h: 76 }, { x: 28, y: 470, w: 244, h: 80 }, { x: 20, y: 568, w: 260, h: 72 }],
    [{ x: 20, y: 62, w: 260, h: 48 }, { x: 20, y: 120, w: 260, h: 48 }, { x: 20, y: 182, w: 260, h: 84 }, { x: 20, y: 280, w: 260, h: 134 }, { x: 20, y: 426, w: 260, h: 196 }],
    [{ x: 20, y: 62, w: 260, h: 110 }, { x: 20, y: 190, w: 260, h: 96 }, { x: 20, y: 300, w: 260, h: 110 }, { x: 20, y: 420, w: 260, h: 96 }, { x: 20, y: 530, w: 260, h: 150 }],
    [{ x: 20, y: 80, w: 260, h: 66 }, { x: 20, y: 160, w: 260, h: 66 }, { x: 20, y: 240, w: 260, h: 66 }, { x: 20, y: 320, w: 260, h: 66 }],
  ] : [
    [{ x: 348, y: 66, w: 150, h: 82 }, { x: 20, y: 240, w: 680, h: 150 }, { x: 512, y: 66, w: 188, h: 82 }],
    [{ x: 20, y: 78, w: 220, h: 300 }, { x: 300, y: 66, w: 400, h: 72 }, { x: 300, y: 156, w: 400, h: 72 }, { x: 300, y: 246, w: 400, h: 72 }, { x: 300, y: 336, w: 400, h: 72 }],
    [{ x: 20, y: 72, w: 300, h: 190 }, { x: 384, y: 96, w: 316, h: 140 }, { x: 384, y: 96, w: 316, h: 140 }],
    [{ x: 20, y: 76, w: 150, h: 66 }, { x: 204, y: 76, w: 176, h: 66 }, { x: 414, y: 76, w: 286, h: 66 }, { x: 20, y: 164, w: 370, h: 176 }, { x: 410, y: 164, w: 290, h: 150 }],
    [{ x: 334, y: 158, w: 352, h: 60 }, { x: 334, y: 205, w: 352, h: 16 }, { x: 334, y: 224, w: 352, h: 94 }],
    [{ x: 20, y: 72, w: 240, h: 140 }, { x: 324, y: 72, w: 376, h: 140 }, { x: 20, y: 240, w: 680, h: 90 }],
    [{ x: 20, y: 72, w: 300, h: 150 }, { x: 400, y: 72, w: 300, h: 292 }, { x: 20, y: 250, w: 300, h: 132 }, { x: 400, y: 72, w: 300, h: 292 }, { x: 20, y: 400, w: 680, h: 60 }],
    [{ x: 20, y: 66, w: 320, h: 316 }, { x: 28, y: 126, w: 304, h: 60 }, { x: 368, y: 108, w: 324, h: 70 }, { x: 368, y: 188, w: 324, h: 106 }, { x: 20, y: 398, w: 680, h: 64 }],
    [{ x: 20, y: 72, w: 320, h: 54 }, { x: 20, y: 154, w: 320, h: 54 }, { x: 20, y: 236, w: 320, h: 84 }, { x: 384, y: 66, w: 316, h: 120 }, { x: 384, y: 206, w: 316, h: 206 }],
    [{ x: 20, y: 64, w: 680, h: 96 }, { x: 20, y: 176, w: 210, h: 88 }, { x: 270, y: 176, w: 190, h: 88 }, { x: 500, y: 176, w: 200, h: 88 }, { x: 20, y: 300, w: 680, h: 120 }],
    [{ x: 20, y: 80, w: 510, h: 52 }, { x: 20, y: 146, w: 510, h: 52 }, { x: 20, y: 212, w: 510, h: 52 }, { x: 20, y: 278, w: 510, h: 52 }],
  ])[s];

  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  const routePayload = (i: number) => t(
    ['sent: Priya', 'replace: Preeya → Priya', 'sent: Priya + Preeya', 'sent: notes text'][i],
    ['发送：Priya', '替换：Preeya → Priya', '发送：Priya + Preeya', '发送：备注文字'][i],
  );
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
  const motion = $derived(motionFrames(phone, step));
  const focus = $derived(motion[Math.min(phase, motion.length - 1)]);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="dict-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
        <marker id="dict-arrow-accent" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" />
        </marker>
        <marker id="dict-arrow-gen" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--gen)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x="20" y="22" class="tag strong">{t('RECOGNITION HEARD IT WRONG', '识别听错了')}</text>
        <text x="20" y="46" class="tag">{t('One spoken sentence, one wrong word.', '一句话，一个词听错。')}</text>
        {#if phone}
          <rect x="20" y="62" width="260" height="46" rx="8" fill="var(--faint)" />
          <text x="34" y="80" class="rowlabel">{t('your voice', '你的声音')}</text>
          <text x="34" y="100" class="tag">“call Priya”</text>
          <path d="M150 110 V118" stroke="var(--muted)" stroke-width="2" marker-end="url(#dict-arrow)" />
          <rect x="20" y="118" width="260" height="46" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="136" class="rowlabel">{t('speech model', '语音模型')}</text>
          <text x="34" y="156" class="tag">{t('writes words', '写出文字')}</text>
          <path d="M150 166 V174" stroke="var(--muted)" stroke-width="2" marker-end="url(#dict-arrow)" />
          <rect x="20" y="174" width="260" height="46" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="34" y="192" class="rowlabel">{t('recognized text', '识别文字')}</text>
          <text x="34" y="212" class="tag strong">call <tspan fill="var(--gen)">{VOXT_DICT_ALIAS}</tspan>.</text>
          <path d="M150 222 V230" stroke="var(--muted)" stroke-width="2" marker-end="url(#dict-arrow)" />
          <rect x="20" y="230" width="260" height="52" rx="8" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="34" y="248" class="rowlabel">{t('after replacement', '替换后')}</text>
          {#if phase >= 2}
            <text x="34" y="272" class="tag strong">call <tspan fill="var(--accent)" font-weight="600">{VOXT_DICT_TERM}</tspan>.</text>
          {:else}
            <text x="34" y="272" class="detail">{t('waiting for the row', '等这一行')}</text>
          {/if}
          <text x="20" y="298" class="tag">{t('you meant: ', '你想要的：')}<tspan fill="var(--accent)" font-weight="600">call {VOXT_DICT_TERM}.</tspan></text>
          <text x="20" y="322" class="tag strong">{t('fixing by hand: 6 deletes + 5 keys = 11 keystrokes', '手动改：删 6 个字符 + 打 5 个字符 = 11 次按键')}</text>
        {:else}
          <rect x="20" y="66" width="150" height="82" rx="8" fill="var(--faint)" />
          <text x="34" y="92" class="rowlabel">{t('your voice', '你的声音')}</text>
          <text x="34" y="120" class="tag">“call Priya”</text>
          <path d="M170 107 H184" stroke="var(--muted)" stroke-width="2" marker-end="url(#dict-arrow)" />
          <rect x="184" y="66" width="150" height="82" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="198" y="92" class="rowlabel">{t('speech model', '语音模型')}</text>
          <text x="198" y="120" class="tag">{t('writes words', '写出文字')}</text>
          <path d="M334 107 H348" stroke="var(--muted)" stroke-width="2" marker-end="url(#dict-arrow)" />
          <rect x="348" y="66" width="150" height="82" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="362" y="92" class="rowlabel">{t('recognized text', '识别文字')}</text>
          <text x="362" y="120" class="tag strong">call <tspan fill="var(--gen)">{VOXT_DICT_ALIAS}</tspan>.</text>
          <path d="M498 107 H512" stroke="var(--muted)" stroke-width="2" marker-end="url(#dict-arrow)" />
          <rect x="512" y="66" width="188" height="82" rx="8" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="526" y="92" class="rowlabel">{t('after replacement', '替换后')}</text>
          {#if phase >= 2}
            <text x="526" y="120" class="tag strong">call <tspan fill="var(--accent)" font-weight="600">{VOXT_DICT_TERM}</tspan>.</text>
          {:else}
            <text x="526" y="120" class="detail">{t('waiting for the row', '等这一行')}</text>
          {/if}
          <text x="20" y="184" class="tag">{t('you meant: ', '你想要的：')}<tspan fill="var(--accent)" font-weight="600">call {VOXT_DICT_TERM}.</tspan></text>
          <text x="20" y="208" class="tag strong">{t('fixing by hand: 6 deletes + 5 keys = 11 keystrokes', '手动改：删 6 个字符 + 打 5 个字符 = 11 次按键')}</text>
        {/if}
        {#if phone}
          <rect x="20" y="342" width="260" height="196" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="34" y="368" class="rowlabel">{t('dictionary row', '词典一行')}</text>
          <text x="34" y="396" class="tag">{t('term', '词条')}</text>
          <text x="266" y="396" text-anchor="end" class="mono strong" fill="var(--accent)">{VOXT_DICT_TERM}</text>
          <text x="34" y="426" class="tag">{t('alias', '别名')}</text>
          <text x="266" y="426" text-anchor="end" class="mono strong" fill="var(--gen)">{VOXT_DICT_ALIAS}</text>
          <text x="34" y="456" class="tag">{t('note', '备注')}</text>
          <text x="266" y="456" text-anchor="end" class="detail">{t('on the design team', '在设计团队里')}</text>
          <text x="34" y="494" class="tag">{phase >= 1 ? t('alias Preeya matches the word above', '别名 Preeya 匹配上面的文字') : t('the alias is what recognition writes.', '别名就是识别会写的样子。')}</text>
          <text x="34" y="518" class="tag">{t('the term is what you want instead.', '词条是你要换成的写法。')}</text>
        {:else}
          <rect x="20" y="240" width="680" height="150" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="34" y="266" class="rowlabel">{t('dictionary row', '词典一行')}</text>
          <text x="40" y="304" class="tag strong">{t('term', '词条')}</text>
          <text x="40" y="330" class="mono strong" fill="var(--accent)">{VOXT_DICT_TERM}</text>
          <text x="230" y="304" class="tag strong">{t('aliases', '别名')}</text>
          <text x="230" y="330" class="mono strong" fill="var(--gen)">{VOXT_DICT_ALIAS}</text>
          <text x="420" y="304" class="tag strong">{t('note', '备注')}</text>
          <text x="420" y="330" class="detail">{t('on the design team', '在设计团队里')}</text>
          <text x="34" y="366" class="tag">{phase >= 1 ? t('alias Preeya matches the recognized word', '别名 Preeya 匹配上面的识别文字') : t('the alias is what recognition writes; the term is what you want; the note is free text.', '别名是识别会写的样子；词条是你要的写法；备注是自由文字。')}</text>
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('source: dict.go · Term, Aliases', '出处：dict.go · Term、Aliases') : t('Source: Voxt/internal/dict/dict.go · a term carries aliases and a note', '出处：Voxt/internal/dict/dict.go · 一个词条带别名和备注')}</text>

      {:else if step === 1}
        <text x="20" y="22" class="tag strong">{t('THREE ROW ROUTES + ONE SETTINGS ROUTE', '词条三个去处 + 设置一个去处')}</text>
        <text x="20" y="46" class="tag">{t(phone ? 'hint: a word list · glossary: a term list' : 'hint: a word list for the recognizer · glossary: a term list for the model', 'hint：给识别器的词表 · glossary：给模型的词条表')}</text>
        {#if phone}
          <rect x="20" y="62" width="260" height="132" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="34" y="86" class="rowlabel">{t('term', '词条')} <tspan class="mono" fill="var(--accent)">{VOXT_DICT_TERM}</tspan></text>
          <text x="34" y="116" class="rowlabel">{t('alias', '别名')} <tspan class="mono" fill="var(--gen)">{VOXT_DICT_ALIAS}</tspan></text>
          <text x="34" y="146" class="rowlabel">{t('row note', '行内备注')} <tspan class="detail">{t('private · not sent', '私有 · 不发送')}</tspan></text>
          <text x="34" y="176" class="detail">{t('the row you typed once', '你写一次的那行')}</text>
          <path d="M150 194 V214" stroke="var(--muted)" stroke-width="2" marker-end="url(#dict-arrow)" />
          {#each [
            { y: 222, name: t('1 · SPEECH MODEL', '1 · 语音模型'), part: t('term → hint', '词条 → 提示'), note: t('needs dictionary + speech hints', '需要词典 + 语音提示') },
            { y: 320, name: t('2 · TRANSCRIPT', '2 · 文字稿'), part: t('alias → term', '别名 → 词条'), note: t('needs dictionary', '需要词典') },
            { y: 418, name: t('3 · LANGUAGE MODEL · glossary', '3 · 语言模型 · 术语表'), part: t('term + alias', '词条 + 别名'), note: t('needs dictionary + glossary', '需要词典 + 术语表') },
            { y: 516, name: t('4 · LANGUAGE MODEL · dictionary notes', '4 · 语言模型 · 全词典备注'), part: t('settings.Dictionary.Notes', 'settings.Dictionary.Notes'), note: t('needs dictionary, notes not off', '需要词典，备注未关') },
          ] as d, i}
            <rect x="20" y={d.y} width="260" height="86" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="34" y={d.y + 24} class="tag strong">{d.name}</text>
            <text x="34" y={d.y + 50} class="detail">{phase >= i + 1 ? routePayload(i) : d.part}</text>
            <text x="34" y={d.y + 72} class="detail">{d.note}</text>
          {/each}
        {:else}
          <rect x="20" y="78" width="220" height="300" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="34" y="104" class="rowlabel">{t('dictionary row', '词典一行')}</text>
          <text x="34" y="140" class="tag strong">{t('term', '词条')}</text>
          <text x="34" y="162" class="mono strong" fill="var(--accent)">{VOXT_DICT_TERM}</text>
          <text x="34" y="200" class="tag strong">{t('aliases', '别名')}</text>
          <text x="34" y="222" class="mono strong" fill="var(--gen)">{VOXT_DICT_ALIAS}</text>
          <text x="34" y="260" class="tag strong">{t('row note', '行内备注')}</text>
          <text x="34" y="282" class="detail">{t('private · not sent anywhere', '私有 · 不发送到任何地方')}</text>
          <text x="34" y="348" class="detail">{t('typed once, reused every dictation', '写一次，每次听写都用')}</text>
          {#each [
            { y: 66, name: t('1 · SPEECH MODEL · hints', '1 · 语音模型 · 提示'), part: t('term only', '只发词条'), note: t('dictionary + speech hints', '词典 + 语音提示') },
            { y: 156, name: t('2 · TRANSCRIPT · replace', '2 · 文字稿 · 替换'), part: t('alias → term', '别名 → 词条'), note: t('dictionary on', '词典开着') },
            { y: 246, name: t('3 · LANGUAGE MODEL · glossary', '3 · 语言模型 · 术语表'), part: t('term + aliases', '词条 + 别名'), note: t('dictionary + glossary', '词典 + 术语表') },
            { y: 336, name: t('4 · LANGUAGE MODEL · dictionary notes', '4 · 语言模型 · 全词典备注'), part: t('settings.Dictionary.Notes', 'settings.Dictionary.Notes'), note: t('dictionary + notes on', '词典 + 备注开启') },
          ] as d, i}
            <rect x="300" y={d.y} width="400" height="72" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="314" y={d.y + 26} class="tag strong">{d.name}</text>
            <text x="314" y={d.y + 50} class="detail">{phase >= i + 1 ? routePayload(i) : d.part} · {d.note}</text>
            {#if i < 3}
              <line x1="244" y1={[146, 208, 222][i]} x2="292" y2={d.y + 36} stroke="var(--muted)" stroke-width="1.5" marker-end="url(#dict-arrow)" />
            {/if}
          {/each}
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('switches: dictionary, hints, glossary, notes off', '开关：词典、提示、术语表、关闭备注') : t('Switches: dictionary on/off · speech hints · glossary · notes off', '开关：词典开/关 · 语音提示 · 术语表 · 关闭备注')}</text>

      {:else if step === 2}
        <text x="20" y="22" class="tag strong">{t('1 OF 4 · TERM → SPEECH HINTS', '第 1/4 个 · 词条 → 语音提示')}</text>
        <text x="20" y="46" class="tag">{t('A word list you give the recognizer.', '发给识别器的一份词表。')}</text>
        {#if phone}
          <rect x="20" y="62" width="260" height="150" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="34" y="86" class="rowlabel">{t('enabled terms (switched on)', '启用的词条（开着的）')}</text>
          <text x="34" y="114" class="mono strong">{VOXT_DICT_TERM}</text>
          <text x="34" y="140" class="mono strong">{VOXT_DICT_SECOND_TERM} <tspan class="detail" font-weight="400">{t('· second term', '· 第二个词条')}</tspan></text>
          <text x="34" y="176" class="detail">{t('newest change first', '最近改的排前面')}</text>
          <path d="M150 212 V236" stroke="var(--accent)" stroke-width="2" marker-end="url(#dict-arrow-accent)" />
          <rect x="20" y="244" width="260" height="96" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="268" class="rowlabel">{t('speech model', '语音模型')}</text>
          <text x="34" y="296" class="mono">{phase >= 2 ? `${VOXT_DICT_TERM} · ${VOXT_DICT_SECOND_TERM}` : phase >= 1 ? VOXT_DICT_TERM : t('waiting', '等待')}</text>
          <text x="34" y="320" class="detail">{phase >= 2 ? VOXT_DICT_HINT_COUNT : phase >= 1 ? 1 : 0} {t('hints', '条提示')}</text>
          <text x="20" y="370" class="tag strong" fill="var(--gen)">{VOXT_DICT_ALIAS} ✗</text>
          <text x="20" y="394" class="tag">{t('an alias is not a hint', '别名不当提示')}</text>
          <text x="20" y="418" class="tag">{t('it is what recognition gets wrong', '它正是识别会写错的')}</text>
          <text x="20" y="458" class="tag">{t('fewer slots: drop the end; newest stay first', '槽位更少：从末尾删，最近改的排前面')}</text>
        {:else}
          <rect x="20" y="72" width="300" height="190" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="34" y="98" class="rowlabel">{t('enabled terms (switched on)', '启用的词条（开着的）')}</text>
          <text x="34" y="132" class="mono strong">{VOXT_DICT_TERM}</text>
          <text x="34" y="162" class="mono strong">{VOXT_DICT_SECOND_TERM} <tspan class="detail" font-weight="400">{t('· second term', '· 第二个词条')}</tspan></text>
          <text x="34" y="200" class="detail">{t('most recently changed first', '最近改过的排前面')}</text>
          <text x="34" y="226" class="detail">{VOXT_DICT_TERM_COUNT} {t('terms →', '个词条 →')} {VOXT_DICT_HINT_COUNT} {t('hints', '条提示')}</text>
          <path d="M320 160 H372" stroke="var(--accent)" stroke-width="2" marker-end="url(#dict-arrow-accent)" />
          <rect x="384" y="96" width="316" height="140" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="398" y="122" class="rowlabel">{t('speech model', '语音模型')}</text>
          {#if phase >= 1}<text x="398" y="154" class="mono">{VOXT_DICT_TERM}</text>{:else}<text x="398" y="154" class="detail">{t('waiting', '等待')}</text>{/if}
          {#if phase >= 2}<text x="398" y="180" class="mono">{VOXT_DICT_SECOND_TERM}</text>{/if}
          <text x="398" y="212" class="detail">{phase >= 2 ? t('2 hints · no aliases', '2 条提示 · 没有别名') : phase >= 1 ? t('1 hint · no aliases', '1 条提示 · 没有别名') : t('0 hints', '0 条提示')}</text>
          <rect x="20" y="286" width="680" height="72" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="34" y="312" class="tag strong" fill="var(--gen)">{VOXT_DICT_ALIAS} ✗</text>
          <text x="34" y="338" class="detail">{t('An alias is not sent: it is what recognition gets wrong.', '别名不发：它正是识别会写错的样子。')}</text>
          <text x="20" y="390" class="tag">{t('A service with fewer slots drops hints from the end, so the newest-changed terms stay at the front.', '槽位更少的服务从末尾删，最近改过的词条就留在前面。')}</text>
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('dict.Hints · enabled terms, newest first', 'dict.Hints · 启用的词条，最近优先') : t('Source: dict.Hints() · enabled terms, each once, newest change first', '出处：dict.Hints() · 启用的词条各一次，最近改过优先')}</text>

      {:else if step === 3}
        <text x="20" y="22" class="tag strong">{t('2 OF 4 · ALIAS → TRANSCRIPT', '第 2/4 个 · 别名 → 文字稿')}</text>
        <text x="20" y="46" class="tag">{t('Swapped before cleanup, while it is still plain text.', '在清理之前换掉，此时还是纯文字。')}</text>
        {#if phone}
          <rect x="20" y="62" width="260" height="58" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="34" y="86" class="rowlabel">{t('recognized', '识别结果')}</text>
          <text x="34" y="108" class="tag">call <tspan fill="var(--gen)">Preeya</tspan>.</text>
          <path d="M150 120 V140" stroke="var(--accent)" stroke-width="2" marker-end="url(#dict-arrow-accent)" />
          <rect x="20" y="146" width="260" height="58" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="34" y="170" class="rowlabel">{phase >= 1 ? t('replaced', '替换后') : t('before the swap', '换之前')}</text>
          <text x="34" y="192" class="tag">call <tspan fill={phase >= 1 ? 'var(--accent)' : 'var(--gen)'} font-weight={phase >= 1 ? '600' : '400'}>{phase >= 1 ? VOXT_DICT_TERM : VOXT_DICT_ALIAS}</tspan>.</text>
          <path d="M150 204 V224" stroke="var(--muted)" stroke-width="2" marker-end="url(#dict-arrow)" />
          <rect x="20" y="230" width="260" height="60" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="252" class="rowlabel">{t('language-model cleanup', '语言模型清理')}</text>
          <text x="34" y="274" class="tag">{phase >= 2 ? t('receives: call Priya.', '收到：call Priya.') : t('waits for plain text', '等纯文字')}</text>
          <text x="20" y="312" class="tag strong">{t('matching rules', '匹配规则')}</text>
          <text x="20" y="336" class="tag">{t('Preeya: whole words, any case', 'Preeya：整词，不分大小写')}</text>
          <text x="20" y="360" class="tag">{t('alias ends in punctuation: that end is not checked', '别名以标点结尾：那一端不查边界')}</text>
          <text x="20" y="384" class="tag">{t('Han / Hiragana / Katakana / Hangul: anywhere', '汉字/平假名/片假名/韩文：任意位置')}</text>
          <text x="20" y="408" class="tag">{t('same spot: the longest wins', '同一位置：最长的胜出')}</text>
          <text x="20" y="432" class="tag">{t('a correct term is left alone', '已经对的词条不动')}</text>
          <rect x="20" y="454" width="260" height="70" rx="8" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 4" />
          <text x="34" y="478" class="tag strong">{phase >= 4 ? t('model off: still call Priya', '模型关掉：仍是 call Priya') : t('model off or failed?', '模型关了或失败？')}</text>
          <text x="34" y="504" class="tag">{t('still “call Priya”', '仍是 “call Priya”')}</text>
        {:else}
          <rect x="20" y="76" width="150" height="66" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="34" y="100" class="rowlabel">{t('recognized', '识别结果')}</text>
          <text x="34" y="126" class="tag">call <tspan fill="var(--gen)">Preeya</tspan>.</text>
          <path d="M170 109 H192" stroke="var(--accent)" stroke-width="2" marker-end="url(#dict-arrow-accent)" />
          <rect x="204" y="76" width="176" height="66" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="218" y="100" class="rowlabel">{phase >= 1 ? t('replaced', '替换后') : t('before the swap', '换之前')}</text>
          <text x="218" y="126" class="tag">call <tspan fill={phase >= 1 ? 'var(--accent)' : 'var(--gen)'} font-weight={phase >= 1 ? '600' : '400'}>{phase >= 1 ? VOXT_DICT_TERM : VOXT_DICT_ALIAS}</tspan>.</text>
          <path d="M380 109 H402" stroke="var(--muted)" stroke-width="2" marker-end="url(#dict-arrow)" />
          <rect x="414" y="76" width="286" height="66" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="428" y="100" class="rowlabel">{t('language-model cleanup', '语言模型清理')}</text>
          <text x="428" y="126" class="detail">{phase >= 2 ? t('receives: call Priya.', '收到：call Priya.') : t('waits for plain text', '等纯文字')}</text>
          <rect x="20" y="164" width="370" height="176" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="190" class="rowlabel">{t('matching rules', '匹配规则')}</text>
          <text x="34" y="216" class="tag">{t('Preeya: whole words, any case', 'Preeya：整词，不分大小写')}</text>
          <text x="34" y="240" class="tag">{t('alias ends in punctuation: that end is not checked', '别名以标点结尾：那一端不查边界')}</text>
          <text x="34" y="264" class="tag">{t('Han / Hiragana / Katakana / Hangul: anywhere', '汉字/平假名/片假名/韩文：任意位置都能匹配')}</text>
          <text x="34" y="288" class="tag">{t('when several could match at one spot, the longest wins', '同一位置有多个能匹配时，最长的胜出')}</text>
          <text x="34" y="312" class="tag">{t('a term already written stays', '已经写对的词条保持原样')}</text>
          <rect x="410" y="164" width="290" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 4" />
          <text x="424" y="190" class="rowlabel">{phase >= 4 ? t('model off: the swap still ran', '模型关掉：替换照样跑了') : t('with the model off or failing', '模型关掉或失败时')}</text>
          <text x="424" y="222" class="tag strong">call <tspan fill="var(--accent)">{VOXT_DICT_TERM}</tspan>.</text>
          <text x="424" y="252" class="tag">{t('the swap runs before cleanup', '替换在清理之前跑')}</text>
          <text x="424" y="276" class="tag">{t('so it does not need the model', '所以不靠语言模型')}</text>
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('dict.Replace · spoken() before transcribe()', 'dict.Replace · transcribe() 前的 spoken()') : t('Source: dict.Replace() · session.cleanup.go spoken() runs before transcribe()', '出处：dict.Replace() · session.cleanup.go 的 spoken() 在 transcribe() 之前')}</text>

      {:else if step === 4}
        <text x="20" y="22" class="tag strong">{t('3 OF 4 · GLOSSARY → MODEL MESSAGES', '第 3/4 个 · 术语表 → 模型消息')}</text>
        <text x="20" y="46" class="tag">{t('its place depends on the dictionary size.', '位置由词典大小决定。')}</text>
        {#if phone}
          <rect x="20" y="62" width="260" height="190" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="84" class="rowlabel">≤ {VOXT_DICT_GLOSSARY_ALL_UP_TO} · {t('GLOSSARY IN SYSTEM', '术语表在 SYSTEM')}</text>
          <rect x="34" y="94" width="232" height="84" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="46" y="112" class="detail">system</text>
          <text x="46" y="130" class="detail">{t('general rules', '通用规则')}</text>
          <text x="46" y="150" class="mono">- {VOXT_DICT_SECOND_TERM}</text>
          <text x="46" y="168" class="mono">- {VOXT_DICT_TERM} ({VOXT_DICT_ALIAS})</text>
          <rect x="34" y="186" width="232" height="54" rx="6" fill="var(--bg)" stroke="var(--line)" />
          <text x="46" y="204" class="detail">user</text>
          <text x="46" y="226" class="tag">call {VOXT_DICT_TERM}.</text>

          <rect x="20" y="262" width="260" height="452" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="286" class="rowlabel">&gt; {VOXT_DICT_GLOSSARY_ALL_UP_TO} · {t('GLOSSARY IN USER', '术语表在 USER')}</text>
          <rect x="34" y="296" width="232" height="36" rx="6" fill="var(--bg)" stroke="var(--line)" />
          <text x="46" y="312" class="detail">system</text>
          <text x="46" y="328" class="detail">{t('generic rules only', '只有通用规则')}</text>

          <text x="34" y="350" class="tag strong">{t('A · input: call Priya.', 'A · 输入：call Priya.')}</text>
          <rect x="34" y="358" width="232" height="66" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="46" y="376" class="detail">{t('compose', '组装')}</text>
          <text x="46" y="396" class="tag">{t('input: ', '输入：')}<tspan class="mono">call {VOXT_DICT_TERM}.</tspan></text>
          <text x="46" y="418" class="tag">{t('candidates: ', '候选：')}<tspan class="mono">{phase >= 1 ? VOXT_DICT_TERM : '—'}</tspan></text>

          <rect x="34" y="432" width="232" height="108" rx="6" fill="var(--bg)" stroke="var(--line)" />
          <text x="46" y="450" class="detail">{t('user · message', 'user · 消息')}</text>
          {#if phase >= 2}
            <text x="46" y="470" class="mono">&lt;glossary&gt;</text>
            <text x="46" y="490" class="detail">- {VOXT_DICT_TERM} ({t('heard as', '可能被听成')}: {VOXT_DICT_ALIAS})</text>
            <text x="46" y="510" class="mono">&lt;/glossary&gt;</text>
            <text x="46" y="534" class="tag">call {VOXT_DICT_TERM}.</text>
          {:else}
            <text x="46" y="488" class="tag">call {VOXT_DICT_TERM}.</text>
            <text x="46" y="510" class="detail">{t('no glossary line yet', '还没有术语表行')}</text>
          {/if}

          <text x="34" y="554" class="tag strong">{t('B · input: call Sam.', 'B · 输入：call Sam.')}</text>
          <rect x="34" y="562" width="232" height="66" rx="6" fill="var(--bg)" stroke="var(--line)" />
          <text x="46" y="580" class="detail">{t('compose', '组装')}</text>
          <text x="46" y="600" class="tag">{t('input: ', '输入：')}<tspan class="mono">call Sam.</tspan></text>
          <text x="46" y="622" class="tag">{t('candidates: none', '候选：无')}</text>

          <rect x="34" y="636" width="232" height="64" rx="6" fill="var(--bg)" stroke="var(--line)" />
          <text x="46" y="654" class="detail">{t('user · message', 'user · 消息')}</text>
          <text x="46" y="674" class="tag">call Sam.</text>
          <text x="46" y="694" class="detail">{t('no glossary: no term named', '没有术语表：没点到词条')}</text>

          <text x="20" y="740" class="tag">{t(`≤30 all terms · >30 named terms`, '≤30 全部 · >30 点到的')}</text>
          <text x="20" y="762" class="tag">{t(`cap ${VOXT_DICT_GLOSSARY_MAX_TERMS} lines or ${fmt(VOXT_DICT_GLOSSARY_MAX_BYTES)} B · 3 lines of ${capLine} B`, `上限 ${VOXT_DICT_GLOSSARY_MAX_TERMS} 行或 ${fmt(VOXT_DICT_GLOSSARY_MAX_BYTES)} 字节 · 3 行各 ${capLine} 字节`)}</text>
          <text x="20" y="784" class="tag">{fmt(capLine)} → {fmt(capKept)} {t('kept', '留')} → {fmt(capStop)} {t('stop', '停')}</text>
          <text x="20" y="806" class="tag">{t('later lines stay out', '后面的行不再取')}</text>
        {:else}
          <rect x="20" y="66" width="300" height="234" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="88" class="rowlabel">≤ {VOXT_DICT_GLOSSARY_ALL_UP_TO} · {t('GLOSSARY IN SYSTEM', '术语表在 SYSTEM')}</text>
          <rect x="34" y="98" width="272" height="100" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="48" y="116" class="detail">system</text>
          <text x="48" y="136" class="detail">{t('general rules', '通用规则')}</text>
          <text x="48" y="160" class="mono">- {VOXT_DICT_SECOND_TERM}</text>
          <text x="48" y="182" class="mono">- {VOXT_DICT_TERM} ({t('heard as', '可能被听成')}: {VOXT_DICT_ALIAS})</text>
          <rect x="34" y="206" width="272" height="82" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="224" class="detail">user</text>
          <text x="48" y="252" class="tag">call {VOXT_DICT_TERM}.</text>

          <rect x="320" y="66" width="380" height="400" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="334" y="88" class="rowlabel">&gt; {VOXT_DICT_GLOSSARY_ALL_UP_TO} · {t('GLOSSARY IN USER', '术语表在 USER')}</text>
          <rect x="334" y="98" width="352" height="38" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="348" y="116" class="detail">system</text>
          <text x="348" y="134" class="detail">{t('generic rules only', '只有通用规则')}</text>

          <text x="334" y="152" class="tag strong">{t('A · input: call Priya.', 'A · 输入：call Priya.')}</text>
          <rect x="334" y="158" width="352" height="60" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="348" y="176" class="detail">{t('compose', '组装')}</text>
          <text x="348" y="196" class="tag">{t('input: ', '输入：')}<tspan class="mono">call {VOXT_DICT_TERM}.</tspan></text>
          <text x="348" y="214" class="tag">{t('candidates: ', '候选：')}<tspan class="mono">{phase >= 1 ? VOXT_DICT_TERM : '—'}</tspan></text>

          <rect x="334" y="224" width="352" height="94" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="348" y="242" class="detail">{t('user · message', 'user · 消息')}</text>
          {#if phase >= 2}
            <text x="348" y="260" class="mono">&lt;glossary&gt;</text>
            <text x="348" y="278" class="detail">- {VOXT_DICT_TERM} ({t('heard as', '可能被听成')}: {VOXT_DICT_ALIAS})</text>
            <text x="348" y="296" class="mono">&lt;/glossary&gt;</text>
            <text x="348" y="314" class="tag">call {VOXT_DICT_TERM}.</text>
          {:else}
            <text x="348" y="266" class="tag">call {VOXT_DICT_TERM}.</text>
            <text x="348" y="288" class="detail">{t('no glossary line yet', '还没有术语表行')}</text>
          {/if}

          <text x="334" y="332" class="tag strong">{t('B · input: call Sam.', 'B · 输入：call Sam.')}</text>
          <rect x="334" y="338" width="352" height="60" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="348" y="355" class="detail">{t('compose', '组装')}</text>
          <text x="348" y="375" class="tag">{t('input: ', '输入：')}<tspan class="mono">call Sam.</tspan></text>
          <text x="348" y="393" class="tag">{t('candidates: none', '候选：无')}</text>

          <rect x="334" y="404" width="352" height="62" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="348" y="422" class="detail">{t('user · message', 'user · 消息')}</text>
          <text x="348" y="442" class="tag">call Sam.</text>
          <text x="348" y="460" class="detail">{t('no glossary: no term named', '没有术语表：没点到词条')}</text>

          <text x="20" y="476" class="tag">{t(`≤30 all terms · >30 named terms · cap ${VOXT_DICT_GLOSSARY_MAX_TERMS} lines or ${fmt(VOXT_DICT_GLOSSARY_MAX_BYTES)} B`, `≤30 全部 · >30 点到的 · 上限 ${VOXT_DICT_GLOSSARY_MAX_TERMS} 行或 ${fmt(VOXT_DICT_GLOSSARY_MAX_BYTES)} 字节`)}</text>
          <text x="20" y="492" class="tag">{t(`3 lines of ${capLine} B: ${fmt(capLine)} → ${fmt(capKept)} kept → ${fmt(capStop)} stop; later lines stay out`, `3 行各 ${capLine} 字节：${fmt(capLine)} → ${fmt(capKept)} 留 → ${fmt(capStop)} 停；后面的行不再取`)}</text>
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('compose.Build · GlossaryAllUpTo 30', 'compose.Build · GlossaryAllUpTo 30') : t('Source: compose.Build · GlossaryAllUpTo 30', '出处：compose.Build · GlossaryAllUpTo 30')}</text>

      {:else if step === 5}
        <text x="20" y="22" class="tag strong">{t('4 OF 4 · DICTIONARY NOTES → SYSTEM', '第 4/4 个 · 全词典备注 → SYSTEM')}</text>
        <text x="20" y="46" class="tag">{t('separate from the row’s private note.', '和行内私有备注不是一回事。')}</text>
        {#if phone}
          <rect x="20" y="62" width="260" height="120" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="34" y="86" class="rowlabel">{t('dictionary-wide notes', '全词典备注')}</text>
          <text x="34" y="112" class="detail">settings.Dictionary.Notes</text>
          <text x="34" y="136" class="detail">{t('e.g. “Priya is on the design team;', '例如 “Priya 在设计团队；')}</text>
          <text x="34" y="158" class="detail">{t('heard as ‘Preeya’.”', '被听成 ‘Preeya’。”')}</text>
          <path d="M150 182 V204" stroke="var(--accent)" stroke-width="2" marker-end="url(#dict-arrow-accent)" />
          <rect x="20" y="212" width="260" height="96" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="236" class="rowlabel">{t('system prompt · notes layer', 'system 提示 · 备注一层')}</text>
          <text x="34" y="262" class="mono">{phase >= 1 ? t('notes join the system layers', '备注加入 system 各层') : t('no notes layer yet', '还没有备注层')}</text>
          <text x="34" y="288" class="detail">{t('no request input here', '这次请求的输入不在这里')}</text>
          {#if phase >= 2}
            <text x="20" y="340" class="tag strong">{t('never sent to', '从不发到')}</text>
            <text x="20" y="366" class="tag" fill="var(--gen)">✗ {t('speech model', '语音模型')}</text>
            <text x="20" y="390" class="tag" fill="var(--gen)">✗ {t('transcript replacement', '文字稿替换')}</text>
          {/if}
          <text x="20" y="428" class="tag">{t('messages: system → history → user', '消息：system → history → user')}</text>
          <text x="20" y="452" class="tag">{t('this request is in user', '这次请求的输入在 user')}</text>
          <text x="20" y="490" class="tag">{t('notes-off keeps them out', '关掉备注就不进提示')}</text>
          <text x="20" y="514" class="tag">{t('even while the dictionary is on', '词典开着也一样')}</text>
        {:else}
          <rect x="20" y="72" width="240" height="140" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="34" y="98" class="rowlabel">{t('dictionary-wide notes', '全词典备注')}</text>
          <text x="34" y="126" class="detail">settings.Dictionary.Notes</text>
          <text x="34" y="152" class="detail">{t('“Priya is on the design team;', '“Priya 在设计团队；')}</text>
          <text x="34" y="174" class="detail">{t('heard as ‘Preeya’.”', '被听成 ‘Preeya’。”')}</text>
          <text x="34" y="198" class="detail">{t('any notes that help', '任何有用的说明都行')}</text>
          <path d="M260 142 H312" stroke="var(--accent)" stroke-width="2" marker-end="url(#dict-arrow-accent)" />
          <rect x="324" y="72" width="376" height="140" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="338" y="98" class="rowlabel">{t('system prompt · notes layer', 'system 提示 · 备注一层')}</text>
          <text x="338" y="128" class="detail">{phase >= 1 ? t('role · task rules · dictionary notes', '角色 · 任务规则 · 全词典备注') : t('role · task rules', '角色 · 任务规则')}</text>
          <text x="338" y="156" class="mono">{phase >= 1 ? t('notes join the system layers', '备注加入 system 各层') : t('no notes layer yet', '还没有备注层')}</text>
          <text x="338" y="186" class="detail">{t('no request input here', '这次请求的输入不在这里')}</text>
          {#if phase >= 2}
            <rect x="20" y="240" width="680" height="90" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="34" y="266" class="tag strong" fill="var(--gen)">{t('never sent to', '从不发到')}</text>
            <text x="34" y="294" class="tag">✗ {t('speech model (hints come from the term)', '语音模型（提示只来自词条）')}</text>
            <text x="34" y="318" class="tag">✗ {t('the transcript (replacement reads aliases)', '文字稿（替换只读别名）')}</text>
          {/if}
          <text x="20" y="356" class="tag">{t('messages: system → history → user · this request is in user', '消息：system → history → user · 这次请求的输入在 user')}</text>
          <text x="20" y="384" class="tag">{t('Notes-off keeps the notes out of the prompt even while the dictionary is on.', '即使词典开着，关掉备注也能让全词典备注不进提示。')}</text>
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('PromptDictionary · compose addDictionary', 'PromptDictionary · compose addDictionary') : t('Source: session/text.go PromptDictionary() · compose/dictionary.go addDictionary()', '出处：session/text.go PromptDictionary() · compose/dictionary.go addDictionary()')}</text>

      {:else if step === 6}
        <text x="20" y="22" class="tag strong">{t('NAMED PROFILES · ONE ACTIVE AT A TIME', '有名字的档案 · 一次只用当前那个')}</text>
        <text x="20" y="46" class="tag">{t('Each profile holds its own rows.', '每个档案装自己的一组词条。')}</text>
        {#if phone}
          <rect x="20" y="72" width="260" height="140" rx="10" fill={phase >= 3 ? 'var(--bg)' : 'var(--accent-soft)'} stroke={phase >= 3 ? 'var(--line)' : 'var(--accent)'} stroke-width={phase >= 3 ? 1 : 2} />
          <text x="34" y="98" class="rowlabel">Default</text>
          <text x="266" y="98" text-anchor="end" class="tag strong" fill={phase >= 3 ? 'var(--muted)' : 'var(--accent)'}>{phase >= 3 ? t('waiting', '等待') : t('✓ active', '✓ 当前')}</text>
          <text x="34" y="126" class="tag">Preeya → Priya</text>
          <text x="34" y="150" class="tag">MOSS-Transcribe</text>
          <text x="34" y="174" class="tag" fill="var(--muted)">{t('Kubernetes · off', 'Kubernetes · 关')}</text>
          <text x="34" y="198" class="detail">{t(`${VOXT_DICT_PROFILE_DEFAULT_ROWS} rows · ${VOXT_DICT_TERM_COUNT} on`, `${VOXT_DICT_PROFILE_DEFAULT_ROWS} 个词条 · ${VOXT_DICT_TERM_COUNT} 个开`)}</text>

          <rect x="20" y="232" width="260" height="120" rx="10" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 3 ? 2 : 1} />
          <text x="34" y="258" class="rowlabel">Work</text>
          <text x="266" y="258" text-anchor="end" class="tag strong" fill={phase >= 3 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 3 ? t('✓ active', '✓ 当前') : (phase >= 2 ? t('switch here', '在这里切换') : t('waiting', '等待'))}</text>
          <text x="34" y="286" class="tag">Ascend → Ascend NPU</text>
          <text x="34" y="310" class="tag">Sam</text>
          <text x="34" y="334" class="detail">{VOXT_DICT_PROFILE_WORK_ROWS} {t('rows', '个词条')}</text>
          {#if phase === 2}
            <path d="M150 216 V230" stroke="var(--eos)" stroke-width="2" marker-end="url(#dict-arrow)" />
          {/if}

          <rect x="20" y="372" width="260" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="398" class="rowlabel">{t('reads the active rows', '读当前档案的词条')}</text>
          <text x="34" y="426" class="tag">• {t('speech hints', '语音提示')}</text>
          <text x="34" y="450" class="tag">• {t('alias → term', '别名 → 词条')}</text>
          <text x="34" y="474" class="tag">• {t('glossary', '术语表')}</text>
          <text x="34" y="504" class="detail">{phase >= 3 ? 'Work' : 'Default'}</text>

          {#if phase >= 4}
            <rect x="20" y="540" width="260" height="80" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="34" y="566" class="rowlabel">{t('shared by every profile', '每个档案共享')}</text>
            <text x="34" y="592" class="tag">• {t('notes (Step 6 Markdown)', '备注（第 6 步的 Markdown）')}</text>
            <text x="34" y="614" class="tag">• {t('speech context: who, about what', '说话背景：谁在说、说什么')}</text>
          {/if}
        {:else}
          <rect x="20" y="72" width="300" height="150" rx="10" fill={phase >= 3 ? 'var(--bg)' : 'var(--accent-soft)'} stroke={phase >= 3 ? 'var(--line)' : 'var(--accent)'} stroke-width={phase >= 3 ? 1 : 2} />
          <text x="34" y="98" class="rowlabel">Default</text>
          <text x="306" y="98" text-anchor="end" class="tag strong" fill={phase >= 3 ? 'var(--muted)' : 'var(--accent)'}>{phase >= 3 ? t('waiting', '等待') : t('✓ active', '✓ 当前')}</text>
          <text x="34" y="128" class="tag">Preeya → Priya</text>
          <text x="34" y="154" class="tag">MOSS-Transcribe</text>
          <text x="34" y="180" class="tag" fill="var(--muted)">{t('Kubernetes · off', 'Kubernetes · 关')}</text>
          <text x="34" y="206" class="detail">{t(`${VOXT_DICT_PROFILE_DEFAULT_ROWS} rows · ${VOXT_DICT_TERM_COUNT} on`, `${VOXT_DICT_PROFILE_DEFAULT_ROWS} 个词条 · ${VOXT_DICT_TERM_COUNT} 个开`)}</text>

          <rect x="20" y="250" width="300" height="132" rx="10" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 3 ? 2 : 1} />
          <text x="34" y="276" class="rowlabel">Work</text>
          <text x="306" y="276" text-anchor="end" class="tag strong" fill={phase >= 3 ? 'var(--accent)' : 'var(--muted)'}>{phase >= 3 ? t('✓ active', '✓ 当前') : (phase >= 2 ? t('switch here', '在这里切换') : t('waiting', '等待'))}</text>
          <text x="34" y="304" class="tag">Ascend → Ascend NPU</text>
          <text x="34" y="330" class="tag">Sam</text>
          <text x="34" y="356" class="detail">{VOXT_DICT_PROFILE_WORK_ROWS} {t('rows', '个词条')}</text>
          {#if phase === 2}
            <path d="M170 234 V248" stroke="var(--eos)" stroke-width="2" marker-end="url(#dict-arrow)" />
          {/if}

          {#if phase >= 1}
            <path d={phase >= 3 ? 'M320 316 H340' : 'M320 147 H340'} stroke="var(--accent)" stroke-width="2" />
            <path d="M340 110 V316" stroke="var(--accent)" stroke-width="2" />
            <path d="M340 110 H392" stroke="var(--accent)" stroke-width="2" marker-end="url(#dict-arrow-accent)" />
            <path d="M340 202 H392" stroke="var(--accent)" stroke-width="2" marker-end="url(#dict-arrow-accent)" />
            <path d="M340 294 H392" stroke="var(--accent)" stroke-width="2" marker-end="url(#dict-arrow-accent)" />
          {/if}

          {#each [t('speech hints', '语音提示'), t('alias → term', '别名 → 词条'), t('glossary', '术语表')] as name, i}
            {@const y = 72 + i * 92}
            <rect x="400" y={y} width="300" height="76" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="414" y={y + 26} class="rowlabel">{name}</text>
            <text x="414" y={y + 54} class="tag">{phase < 1 ? '—' : phase >= 3 ? [t('Ascend NPU, Sam', 'Ascend NPU、Sam'), 'Ascend → Ascend NPU', t('Ascend NPU, Sam', 'Ascend NPU、Sam')][i] : i === 2 ? t('MOSS-Transcribe, Priya', 'MOSS-Transcribe、Priya') : [t('Priya, MOSS-Transcribe', 'Priya、MOSS-Transcribe'), 'Preeya → Priya'][i]}</text>
          {/each}
          {#if phase >= 1}
            <text x="414" y="358" class="detail">{t('reads the active rows:', '读当前档案：')} <tspan class="tag strong" fill="var(--accent)">{phase >= 3 ? 'Work' : 'Default'}</tspan></text>
            <text x="414" y="386" class="detail">{t('hints: newest change first · glossary: A→Z by term', '提示：最近改的在前 · 术语表：按词条 A→Z')}</text>
          {/if}

          {#if phase >= 4}
            <rect x="20" y="400" width="680" height="60" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="34" y="426" class="rowlabel">{t('shared by every profile', '每个档案共享')}</text>
            <text x="34" y="448" class="tag">{t('dictionary notes (Step 6’s Markdown) · speech context: who speaks, about what', '全词典备注（第 6 步的 Markdown）· 说话背景：谁在说、说什么')}</text>
          {/if}
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('dictionary_profiles.go · the active profile', 'dictionary_profiles.go · 当前档案') : t('Source: dictionary_profiles.go · store.ActivateProfile() · docs/dictionary-profiles.md', '出处：dictionary_profiles.go · store.ActivateProfile() · docs/dictionary-profiles.md')}</text>

      {:else if step === 7}
        <text x="20" y="22" class="tag strong">{t('IMPORT A FILE · MATCH BY TERM', '导入一个文件 · 按词条对上')}</text>
        <text x="20" y="46" class="tag">{t('New terms join; known terms only fill gaps.', '新词加进来；老词只补缺的。')}</text>
        {#if phone}
          <rect x="20" y="62" width="260" height="280" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="86" class="rowlabel">{t('the file you import', '你导入的文件')}</text>
          <rect x="28" y="100" width="244" height="58" rx="7" fill="var(--faint)" />
          <text x="40" y="122" class="tag strong">{VOXT_DICT_IMPORT_KNOWN_TERM} · {VOXT_DICT_IMPORT_ALIAS} · {t('note:', '备注：')} {VOXT_DICT_IMPORT_NOTE}</text>
          <text x="40" y="144" class="detail">{phase >= 2 ? t('known term · alias added', '老词条 · 补上别名') : phase >= 1 ? t('known term · matched', '老词条 · 对上了') : t('a known term', '一个老词条')}</text>
          <rect x="28" y="168" width="244" height="58" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="40" y="190" class="tag strong">{VOXT_DICT_IMPORT_NEW_TERM} · {VOXT_DICT_IMPORT_NEW_ALIAS}</text>
          <text x="40" y="212" class="detail">{t('a new term', '一个新词条')}</text>
          <rect x="28" y="236" width="244" height="58" rx="7" fill="var(--faint)" />
          <text x="40" y="258" class="tag strong">{t('(term empty)', '（词条为空）')}</text>
          <text x="40" y="280" class="detail">{phase >= 3 ? t('skipped', '跳过') : t('CSV row: , , , true', 'CSV 行：, , , true')}</text>
          <text x="34" y="322" class="detail">{t(`up to ${maxImportRows} valid rows · ${VOXT_DICT_MAX_TERM_CHARS} chars per term`, `最多 ${maxImportRows} 个有效词条 · 每词条 ${VOXT_DICT_MAX_TERM_CHARS} 字`)}</text>

          <rect x="20" y="356" width="260" height="196" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="34" y="380" class="rowlabel">{t(`the dictionary after · ${VOXT_DICT_IMPORT_ACTIVE_PROFILE}`, `导入后的词典 · ${VOXT_DICT_IMPORT_ACTIVE_PROFILE}`)}</text>
          <text x="34" y="406" class="tag strong" fill="var(--accent)">{VOXT_DICT_IMPORT_KNOWN_TERM}</text>
          <text x="34" y="428" class="detail">{phase >= 2 ? t(`aliases: ${VOXT_DICT_IMPORT_KNOWN_ALIAS}, ${VOXT_DICT_IMPORT_ALIAS}`, `别名：${VOXT_DICT_IMPORT_KNOWN_ALIAS}、${VOXT_DICT_IMPORT_ALIAS}`) : t(`alias: ${VOXT_DICT_IMPORT_KNOWN_ALIAS}`, `别名：${VOXT_DICT_IMPORT_KNOWN_ALIAS}`)}</text>
          <text x="34" y="452" class="detail">{t(`note: ${VOXT_DICT_IMPORT_KNOWN_NOTE}`, `备注：${VOXT_DICT_IMPORT_KNOWN_NOTE}`)}{phase >= 2 ? t(' · kept', ' · 保留') : ''}</text>
          {#if phase >= 3}
            <text x="34" y="486" class="tag strong" fill="var(--gen)">{VOXT_DICT_IMPORT_NEW_TERM}</text>
            <text x="34" y="508" class="detail">{t('alias: ', '别名：')}{VOXT_DICT_IMPORT_NEW_ALIAS}</text>
          {:else}
            <text x="34" y="486" class="detail">{t('waiting for the new term', '等新词条')}</text>
          {/if}
          <text x="34" y="530" class="tag strong" style="fill: var(--muted)">{VOXT_DICT_IMPORT_UNCHANGED_TERM}</text>
          <text x="266" y="530" text-anchor="end" class="detail">{t('unchanged', '未改动')}</text>

          <rect x="20" y="568" width="260" height="72" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="590" class="tag strong">{t('added', '新增')} {phase >= 3 ? VOXT_DICT_IMPORT_ADDED : 0} · {t('updated', '更新')} {phase >= 2 ? VOXT_DICT_IMPORT_UPDATED : 0} · {t('skipped', '跳过')} {phase >= 3 ? VOXT_DICT_IMPORT_SKIPPED : 0}</text>
          {#if phase >= 4}
            <text x="34" y="612" class="detail">{t('CSV keeps term, aliases, note, enabled', 'CSV 保留词条、别名、备注、启用')}</text>
            <text x="34" y="628" class="detail">{t('text drops the note; disabled rows skipped', '文本丢备注；停用行会跳过')}</text>
          {:else}
            <text x="34" y="612" class="detail">{t('a note you wrote is never overwritten', '你写过的备注不会被覆盖')}</text>
          {/if}
        {:else}
          <rect x="20" y="66" width="320" height="316" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="92" class="rowlabel">{t('the file you import', '你导入的文件')}</text>
          <text x="34" y="114" class="detail">{t('rows: term · aliases · note', '每行：词条 · 别名 · 备注')}</text>
          <rect x="28" y="126" width="304" height="60" rx="7" fill="var(--faint)" />
          <text x="40" y="152" class="tag strong">{VOXT_DICT_IMPORT_KNOWN_TERM} · {VOXT_DICT_IMPORT_ALIAS} · {t('note:', '备注：')} {VOXT_DICT_IMPORT_NOTE}</text>
          <text x="40" y="174" class="detail">{phase >= 2 ? t('known term · alias added; its note is ignored', '老词条 · 补上别名；文件备注被忽略') : phase >= 1 ? t('known term · matched; its note will not replace yours', '老词条 · 对上了；文件备注不会换掉你的') : t('a known term with a new alias and a note', '一个老词条带着新别名和备注')}</text>
          <rect x="28" y="196" width="304" height="60" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="40" y="222" class="tag strong">{VOXT_DICT_IMPORT_NEW_TERM} · {VOXT_DICT_IMPORT_NEW_ALIAS}</text>
          <text x="40" y="244" class="detail">{t('a new term', '一个新词条')}</text>
          <rect x="28" y="266" width="304" height="60" rx="7" fill="var(--faint)" />
          <text x="40" y="292" class="tag strong">{t('(term empty)', '（词条为空）')}</text>
          <text x="40" y="314" class="detail">{phase >= 3 ? t('skipped, not an error', '跳过，不算错') : t('CSV row: , , , true', 'CSV 行：, , , true')}</text>
          <text x="34" y="356" class="detail">{t(`up to ${maxImportRows} valid rows · ${VOXT_DICT_MAX_TERM_CHARS} chars per term`, `最多 ${maxImportRows} 个有效词条 · 每词条 ${VOXT_DICT_MAX_TERM_CHARS} 字`)}</text>

          <rect x="360" y="66" width="340" height="270" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="374" y="92" class="rowlabel">{t(`the dictionary after import · ${VOXT_DICT_IMPORT_ACTIVE_PROFILE}`, `导入后的词典 · ${VOXT_DICT_IMPORT_ACTIVE_PROFILE}`)}</text>
          <text x="374" y="120" class="tag strong" fill="var(--accent)">{VOXT_DICT_IMPORT_KNOWN_TERM}</text>
          <text x="374" y="144" class="detail">{phase >= 2 ? t(`aliases: ${VOXT_DICT_IMPORT_KNOWN_ALIAS}, ${VOXT_DICT_IMPORT_ALIAS}`, `别名：${VOXT_DICT_IMPORT_KNOWN_ALIAS}、${VOXT_DICT_IMPORT_ALIAS}`) : t(`alias: ${VOXT_DICT_IMPORT_KNOWN_ALIAS}`, `别名：${VOXT_DICT_IMPORT_KNOWN_ALIAS}`)}</text>
          <text x="374" y="168" class="detail">{t(`note: ${VOXT_DICT_IMPORT_KNOWN_NOTE}`, `备注：${VOXT_DICT_IMPORT_KNOWN_NOTE}`)}{phase >= 2 ? t(' · kept', ' · 保留') : ''}</text>
          {#if phase >= 3}
            <text x="374" y="206" class="tag strong" fill="var(--gen)">{VOXT_DICT_IMPORT_NEW_TERM}</text>
            <text x="374" y="230" class="detail">{t('alias: ', '别名：')}{VOXT_DICT_IMPORT_NEW_ALIAS}</text>
          {:else}
            <text x="374" y="206" class="detail">{t('waiting for the new term', '等新词条')}</text>
          {/if}
          <text x="374" y="270" class="tag strong" style="fill: var(--muted)">{VOXT_DICT_IMPORT_UNCHANGED_TERM}</text>
          <text x="686" y="270" text-anchor="end" class="detail">{t('unchanged', '未改动')}</text>
          <text x="374" y="294" class="detail">{t('matched by term, ignoring case', '按词条对上，不分大小写')}</text>

          <rect x="20" y="398" width="680" height="64" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="424" class="tag strong">{t('added', '新增')} {phase >= 3 ? VOXT_DICT_IMPORT_ADDED : 0} · {t('updated', '更新')} {phase >= 2 ? VOXT_DICT_IMPORT_UPDATED : 0} · {t('skipped', '跳过')} {phase >= 3 ? VOXT_DICT_IMPORT_SKIPPED : 0}</text>
          <text x="34" y="448" class="detail">{phase >= 4 ? t('CSV keeps term, aliases, note, enabled; text drops the note and skips disabled rows', 'CSV 保留词条、别名、备注、启用；文本丢备注，停用行会跳过') : t('a note you wrote is never overwritten', '你写过的备注永远不会被覆盖')}</text>
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('dict.Import() · Merge() keeps an existing note', 'dict.Import() · Merge() 保留已有备注') : t('Source: dict.Import() · Merge() fills a gap and keeps an existing note', '出处：dict.Import() · Merge() 补缺口，保留已有备注')}</text>

      {:else if step === 8}
        <text x="20" y="22" class="tag strong">{t('A WORD YOU FIXED BY HAND', '你手动改对的一个词')}</text>
        <text x="20" y="44" class="tag">{t('You paste, then fix one word. Voxt can remember it.', '你先粘贴，再改对一个词。Voxt 可以记住它。')}</text>
        {#if phone}
          <text x="20" y="58" class="tag">{t('before you fix', '你改之前')}</text>
          <rect x="20" y="62" width="260" height="48" rx="8" fill="var(--faint)" />
          <text x="34" y="94" class="tag strong">call <tspan fill="var(--gen)">{VOXT_DICT_ALIAS}</tspan>.</text>
          <text x="20" y="116" class="tag">{t('after your fix', '你改之后')}</text>
          <rect x="20" y="120" width="260" height="48" rx="8" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          {#if phase >= 1}
            <text x="34" y="152" class="tag strong">call <tspan fill="var(--accent)" font-weight="600">{VOXT_LEARN_SUGGESTED_TERM}</tspan>.</text>
          {:else}
            <text x="34" y="152" class="detail">{t('waiting for your fix', '等你改')}</text>
          {/if}
          <rect x="20" y="182" width="260" height="84" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="206" class="rowlabel">{t('watcher', '观察')}</text>
          <text x="34" y="230" class="detail">{t(`up to ${VOXT_LEARN_WATCH_SECONDS} s · first read ${learnFirstReadSec} s`, `最多 ${VOXT_LEARN_WATCH_SECONDS} 秒 · 头一次 ${learnFirstReadSec} 秒`)}</text>
          <text x="34" y="252" class="detail">{t(`then every ${learnPollSec} s · ±${VOXT_LEARN_READ_PAD} characters`, `之后每 ${learnPollSec} 秒一次 · 前后各 ${VOXT_LEARN_READ_PAD} 个字符`)}</text>
          <rect x="20" y="280" width="260" height="134" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="304" class="rowlabel">{t('local rules, no model', '本地规则，不用模型')}</text>
          <text x="34" y="330" class="detail">{t('one whole term, up to 4 words', '一个整词条，最多 4 个词')}</text>
          <text x="34" y="352" class="detail">{t(`edits ≤ ${VOXT_LEARN_MAX_EDIT_PERCENT}% of the paste`, `改动不超过这段话的 ${VOXT_LEARN_MAX_EDIT_PERCENT}%`)}</text>
          <text x="34" y="374" class="detail">{t('numbers and times skipped', '数字和时间跳过')}</text>
          <text x="34" y="396" class="detail">{t('text stays on this Mac', '文字不出这台 Mac')}</text>
          <rect x="20" y="426" width="260" height="196" rx="10" fill={phase >= 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} />
          <text x="34" y="452" class="rowlabel">{t('SUGGESTION', '建议')}</text>
          {#if phase >= 3}
            <text x="34" y="484" class="tag strong" fill="var(--accent)">{VOXT_LEARN_SUGGESTED_TERM}</text>
            <text x="34" y="510" class="detail">{t('heard as: ', '听成：')}{VOXT_LEARN_SUGGESTED_HEARD}</text>
            <text x="34" y="532" class="detail">{t('from your correction', '来自你的改正')}</text>
          {:else}
            <text x="34" y="510" class="detail">{t('nothing yet', '还没有')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="34" y="548" width="70" height="28" rx="6" fill="var(--accent)" />
            <text x="69" y="567" text-anchor="middle" class="tag onbox">{t('Add', '添加')}</text>
            <rect x="114" y="548" width="70" height="28" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="149" y="567" text-anchor="middle" class="tag">{t('Edit…', '编辑…')}</text>
            <rect x="194" y="548" width="70" height="28" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="229" y="567" text-anchor="middle" class="tag">{t('Ignore', '忽略')}</text>
          {/if}
          <text x="34" y="606" class="detail">{t('Add saves as is · Edit changes it first', '「添加」原样存 ·「编辑」先改再存')}</text>
        {:else}
          <text x="20" y="66" class="tag">{t('before you fix', '你改之前')}</text>
          <rect x="20" y="72" width="320" height="54" rx="8" fill="var(--faint)" />
          <text x="34" y="104" class="tag strong">call <tspan fill="var(--gen)">{VOXT_DICT_ALIAS}</tspan>.</text>
          <text x="20" y="148" class="tag">{t('after your fix', '你改之后')}</text>
          <rect x="20" y="154" width="320" height="54" rx="8" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          {#if phase >= 1}
            <text x="34" y="186" class="tag strong">call <tspan fill="var(--accent)" font-weight="600">{VOXT_LEARN_SUGGESTED_TERM}</tspan>.</text>
          {:else}
            <text x="34" y="186" class="detail">{t('waiting for your fix', '等你改')}</text>
          {/if}
          <rect x="20" y="236" width="320" height="84" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="262" class="rowlabel">{t('watcher', '观察')}</text>
          <text x="34" y="286" class="detail">{t(`up to ${VOXT_LEARN_WATCH_SECONDS} s · first read ${learnFirstReadSec} s · then every ${learnPollSec} s`, `最多 ${VOXT_LEARN_WATCH_SECONDS} 秒 · 头一次 ${learnFirstReadSec} 秒 · 之后每 ${learnPollSec} 秒一次`)}</text>
          <text x="34" y="308" class="detail">{t(`reads ±${VOXT_LEARN_READ_PAD} characters around the cursor`, `读光标前后各 ${VOXT_LEARN_READ_PAD} 个字符`)}</text>
          <rect x="384" y="66" width="316" height="120" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="398" y="92" class="rowlabel">{t('local rules, no model', '本地规则，不用模型')}</text>
          <text x="398" y="118" class="detail">{t('one whole term, up to 4 words', '一个整词条，最多 4 个词')}</text>
          <text x="398" y="140" class="detail">{t(`edits ≤ ${VOXT_LEARN_MAX_EDIT_PERCENT}% of the paste`, `改动不超过这段话的 ${VOXT_LEARN_MAX_EDIT_PERCENT}%`)}</text>
          <text x="398" y="162" class="detail">{t('numbers and times skipped', '数字和时间跳过')}</text>
          <text x="398" y="184" class="detail">{t('text stays on this Mac', '文字不出这台 Mac')}</text>
          <rect x="384" y="206" width="316" height="206" rx="10" fill={phase >= 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} />
          <text x="398" y="232" class="rowlabel">{t('SUGGESTION', '建议')}</text>
          {#if phase >= 3}
            <text x="398" y="264" class="tag strong" fill="var(--accent)">{VOXT_LEARN_SUGGESTED_TERM}</text>
            <text x="398" y="290" class="detail">{t('heard as: ', '听成：')}{VOXT_LEARN_SUGGESTED_HEARD}</text>
            <text x="398" y="312" class="detail">{t('from your correction', '来自你的改正')}</text>
          {:else}
            <text x="398" y="290" class="detail">{t('nothing yet', '还没有')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="398" y="326" width="84" height="28" rx="6" fill="var(--accent)" />
            <text x="440" y="345" text-anchor="middle" class="tag onbox">{t('Add', '添加')}</text>
            <rect x="490" y="326" width="84" height="28" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="532" y="345" text-anchor="middle" class="tag">{t('Edit…', '编辑…')}</text>
            <rect x="582" y="326" width="104" height="28" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="634" y="345" text-anchor="middle" class="tag">{t('Ignore', '忽略')}</text>
          {/if}
          <text x="398" y="392" class="detail">{t('Add saves as is · Edit changes it first', '「添加」原样存 ·「编辑」先改再存')}</text>
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('Source: internal/learn/watch.go · Add saves the word alone', '出处：internal/learn/watch.go · 「添加」只加词') : t('Source: internal/learn/watch.go, propose.go, book.go · Add saves the term alone, no alias', '出处：internal/learn/watch.go、propose.go、book.go · 「添加」只加词条，不带别名')}</text>

      {:else if step === 9}
        <text x="20" y="22" class="tag strong">{t('SCAN HISTORY', '扫描历史')}</text>
        <text x="20" y="44" class="tag">{t('It sends only results it has not read yet.', '它只发送还没读过的结果。')}</text>
        {#if phone}
          <rect x="20" y="62" width="260" height="110" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="86" class="rowlabel">{t('your Transcribe history', '你的听写历史')}</text>
          <rect x="34" y="96" width={phase >= 4 ? 202 - 34 : 120} height="24" rx="5" fill="var(--faint)" />
          <text x="40" y="113" class="tag">{t('already read', '读过了')}</text>
          <rect x={phase >= 4 ? 204 : 160} y="96" width={phase >= 4 ? 266 - 204 : 106} height="24" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phase >= 4 ? 210 : 166} y="113" class="tag strong">{phase >= 4 ? t(`${scanUnreadAfter} not read`, `${scanUnreadAfter} 条没读`) : t(`${VOXT_LEARN_SCAN_UNREAD} not read`, `${VOXT_LEARN_SCAN_UNREAD} 条没读`)}</text>
          <line x1={phase >= 4 ? 202 : 158} y1="94" x2={phase >= 4 ? 202 : 158} y2="122" stroke="var(--eos)" stroke-width="2" stroke-dasharray="3 3" />
          <text x="34" y="150" class="detail">{phase >= 4 ? t(`${VOXT_LEARN_SCAN_UNREAD} − ${VOXT_LEARN_SCAN_BATCH} = ${scanUnreadAfter} still unread; the mark moved`, `${VOXT_LEARN_SCAN_UNREAD} − ${VOXT_LEARN_SCAN_BATCH} = ${scanUnreadAfter} 条还没读；标记前移了`) : t('a mark remembers how far it read', '一个标记记住读到哪')}</text>
          <rect x="20" y="190" width="260" height="96" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="214" class="rowlabel">{t('batch', '一批')}</text>
          <text x="34" y="240" class="detail">{phase >= 1 ? t(`${VOXT_LEARN_SCAN_BATCH} results taken`, `取了 ${VOXT_LEARN_SCAN_BATCH} 条`) : t('waits for a scan', '等一次扫描')}</text>
          <text x="34" y="262" class="detail">{phase >= 1 ? t(`each cut to ${VOXT_LEARN_SCAN_RECORD_CHARS} characters`, `每条只留 ${VOXT_LEARN_SCAN_RECORD_CHARS} 个字符`) : t('oldest first', '从最旧的开始')}</text>
          <rect x="20" y="300" width="260" height="110" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="324" class="rowlabel">{t('the model', '模型')}</text>
          <text x="34" y="350" class="detail">{t('the one Transcribe uses', '听写用的那一个')}</text>
          <text x="34" y="372" class="detail">{phase >= 2 ? t('asks for names and terms', '要名字和术语') : t('waiting', '在等')}</text>
          <text x="34" y="394" class="detail">{t('the dictionary is not sent', '词典不发出去')}</text>
          <rect x="20" y="420" width="260" height="96" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="444" class="rowlabel">{t('local filter', '本地过滤')}</text>
          <text x="34" y="470" class="detail">{phase >= 3 ? t(`keeps ${VOXT_LEARN_SCAN_FOUND} names`, `留下 ${VOXT_LEARN_SCAN_FOUND} 个名字`) : t('drops generic words,', '丢掉通用词、')}</text>
          <text x="34" y="492" class="detail">{phase >= 3 ? t('drops routes and made-up', '丢掉路线号和编的') : t('routes, numbers, made-up', '路线号、数字、编的')}</text>
          <rect x="20" y="530" width="260" height="150" rx="10" fill={phase >= 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} />
          <text x="34" y="556" class="rowlabel">{t('SUGGESTIONS', '建议')}</text>
          {#if phase >= 4}
            <rect x="34" y="568" width="140" height="26" rx="5" fill="var(--bg)" stroke="var(--accent)" />
            <text x="104" y="585" text-anchor="middle" class="tag strong">Kubernetes</text>
            <rect x="184" y="568" width="80" height="26" rx="5" fill="var(--bg)" stroke="var(--accent)" />
            <text x="224" y="585" text-anchor="middle" class="tag strong">Qwen3</text>
            <rect x="34" y="602" width="140" height="26" rx="5" fill="var(--bg)" stroke="var(--accent)" />
            <text x="104" y="619" text-anchor="middle" class="tag strong">Hong Kong</text>
            <text x="34" y="654" class="detail">{t('you still add each one', '每个还要你点「添加」')}</text>
          {:else}
            <text x="34" y="590" class="detail">{t('nothing yet', '还没有')}</text>
          {/if}
        {:else}
          <rect x="20" y="64" width="680" height="96" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="88" class="rowlabel">{t('your Transcribe history', '你的听写历史')}</text>
          <rect x="34" y="98" width={phase >= 4 ? 442 - 34 : 240} height="30" rx="5" fill="var(--faint)" />
          <text x="42" y="118" class="tag">{t('already read', '读过了')}</text>
          <rect x={phase >= 4 ? 444 : 280} y="98" width={phase >= 4 ? 686 - 444 : 406} height="30" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phase >= 4 ? 452 : 288} y="118" class="tag strong">{phase >= 4 ? t(`${scanUnreadAfter} results not read yet`, `${scanUnreadAfter} 条结果没读`) : t(`${VOXT_LEARN_SCAN_UNREAD} results not read yet`, `${VOXT_LEARN_SCAN_UNREAD} 条结果没读`)}</text>
          <line x1={phase >= 4 ? 442 : 278} y1="96" x2={phase >= 4 ? 442 : 278} y2="132" stroke="var(--eos)" stroke-width="2" stroke-dasharray="3 3" />
          <text x="34" y="150" class="detail">{phase >= 4 ? t(`${VOXT_LEARN_SCAN_UNREAD} − ${VOXT_LEARN_SCAN_BATCH} = ${scanUnreadAfter} still unread; the mark moved`, `${VOXT_LEARN_SCAN_UNREAD} − ${VOXT_LEARN_SCAN_BATCH} = ${scanUnreadAfter} 条还没读；标记前移了`) : t('a mark remembers how far it read', '一个标记记住读到哪')}</text>
          <rect x="20" y="176" width="210" height="88" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="200" class="rowlabel">{t('batch', '一批')}</text>
          <text x="34" y="226" class="detail">{phase >= 1 ? t(`${VOXT_LEARN_SCAN_BATCH} results taken`, `取了 ${VOXT_LEARN_SCAN_BATCH} 条`) : t('waits for a scan', '等一次扫描')}</text>
          <text x="34" y="248" class="detail">{phase >= 1 ? t(`each cut to ${VOXT_LEARN_SCAN_RECORD_CHARS} characters`, `每条只留 ${VOXT_LEARN_SCAN_RECORD_CHARS} 个字符`) : t('oldest first', '从最旧的开始')}</text>
          <path d="M230 220 H268" stroke="var(--muted)" stroke-width="2" marker-end="url(#dict-arrow)" />
          <rect x="270" y="176" width="190" height="88" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="284" y="200" class="rowlabel">{t('the model', '模型')}</text>
          <text x="284" y="226" class="detail">{t('the one Transcribe uses', '听写用的那一个')}</text>
          <text x="284" y="248" class="detail">{phase >= 2 ? t('asks for names and terms', '要名字和术语') : t('waiting', '在等')}</text>
          <text x="270" y="286" class="detail">{t('the dictionary is not sent', '词典不发出去')}</text>
          <path d="M460 220 H498" stroke="var(--muted)" stroke-width="2" marker-end="url(#dict-arrow)" />
          <rect x="500" y="176" width="200" height="88" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="514" y="200" class="rowlabel">{t('local filter', '本地过滤')}</text>
          <text x="514" y="226" class="detail">{phase >= 3 ? t(`keeps ${VOXT_LEARN_SCAN_FOUND} names`, `留下 ${VOXT_LEARN_SCAN_FOUND} 个名字`) : t('drops generic words,', '丢掉通用词、')}</text>
          <text x="514" y="248" class="detail">{phase >= 3 ? t('drops routes and made-up', '丢掉路线号和编的') : t('routes, numbers, made-up', '路线号、数字、编的')}</text>
          <rect x="20" y="300" width="680" height="120" rx="10" fill={phase >= 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} />
          <text x="34" y="326" class="rowlabel">{t('SUGGESTIONS · you still add each one', '建议 · 每个还要你点「添加」')}</text>
          {#if phase >= 4}
            <rect x="34" y="342" width="150" height="30" rx="6" fill="var(--bg)" stroke="var(--accent)" />
            <text x="109" y="362" text-anchor="middle" class="tag strong">Kubernetes</text>
            <rect x="194" y="342" width="110" height="30" rx="6" fill="var(--bg)" stroke="var(--accent)" />
            <text x="249" y="362" text-anchor="middle" class="tag strong">Qwen3</text>
            <rect x="314" y="342" width="150" height="30" rx="6" fill="var(--bg)" stroke="var(--accent)" />
            <text x="389" y="362" text-anchor="middle" class="tag strong">Hong Kong</text>
            <text x="34" y="400" class="detail">{t(`${VOXT_LEARN_SCAN_FOUND} names; you still add each one`, `${VOXT_LEARN_SCAN_FOUND} 个名字；每个还要你点「添加」`)}</text>
          {:else}
            <text x="34" y="362" class="detail">{t('nothing yet', '还没有')}</text>
          {/if}
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t(`Constructed example · ${VOXT_LEARN_SCAN_BATCH} per batch, ${VOXT_LEARN_SCAN_RECORD_CHARS} characters`, `构造例子 · 每批 ${VOXT_LEARN_SCAN_BATCH} 条，每条 ${VOXT_LEARN_SCAN_RECORD_CHARS} 字符`) : t(`Constructed example · limits: ${VOXT_LEARN_SCAN_BATCH} per batch, ${VOXT_LEARN_SCAN_RECORD_CHARS} characters, ${VOXT_LEARN_MAX_PENDING} pending / ${VOXT_LEARN_MAX_DISMISSED} ignored (${VOXT_LEARN_DISMISS_DAYS} days) · source: internal/learn/scan.go, book.go`, `构造例子 · 上限：每批 ${VOXT_LEARN_SCAN_BATCH} 条、每条 ${VOXT_LEARN_SCAN_RECORD_CHARS} 字符、${VOXT_LEARN_MAX_PENDING} 条待处理／${VOXT_LEARN_MAX_DISMISSED} 条忽略（${VOXT_LEARN_DISMISS_DAYS} 天）· 出处：internal/learn/scan.go、book.go`)}</text>

      {:else if step === 10}
        <text x="20" y="22" class="tag strong">{t('WHAT SURVIVES WITHOUT THE MODEL', '没有语言模型时还剩什么')}</text>
        <text x="20" y="46" class="tag">{t('The dictionary has two kinds of help.', '词典有两种帮忙方式。')}</text>
        {#if phone}
          <text x="266" y="70" text-anchor="end" class="detail">{t('model off', '模型关掉')}</text>
          {#each [
            { y: 80, name: t('speech hints', '语音提示'), without: true, note: t('from the term', '来自词条') },
            { y: 160, name: t('alias → term', '别名 → 词条'), without: true, note: t('before cleanup', '清理之前') },
            { y: 240, name: t('glossary', '术语表'), without: false, note: t('inside the prompt', '在提示里') },
            { y: 320, name: t('dictionary notes', '全词典备注'), without: false, note: t('inside the prompt', '在提示里') },
          ] as r, i}
            {@const solved = phase >= i}
            <rect x="20" y={r.y} width="260" height="66" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="34" y={r.y + 26} class="tag strong">{r.name}</text>
            <text x="34" y={r.y + 50} class="detail">{r.note}</text>
            <text x="266" y={r.y + 36} text-anchor="end" class="tag strong" fill={solved ? (r.without ? 'var(--gen)' : 'var(--muted)') : 'var(--line)'}>{solved ? (r.without ? '✓' : '✗') : '·'}</text>
          {/each}
          <text x="20" y="418" class="tag">{t('✓ still works · ✗ needs the language model.', '✓ 仍然有效 · ✗ 需要语言模型。')}</text>
          <text x="20" y="446" class="tag">{t('the master switch turns all four off', '总开关一关，四个都不走')}</text>
          <rect x="20" y="470" width="260" height="86" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-dasharray="5 4" />
          <text x="34" y="496" class="rowlabel">{t('the recording → history', '录音 → 历史')}</text>
          <text x="34" y="526" class="tag strong">{t('kept for how long?', '留多久？')}</text>
        {:else}
          <text x="624" y="70" text-anchor="middle" class="detail">{t('model off', '模型关掉')}</text>
          {#each [
            { y: 80, name: t('speech hints', '语音提示'), without: true, note: t('from the term', '来自词条') },
            { y: 146, name: t('alias → term', '别名 → 词条'), without: true, note: t('before cleanup', '清理之前') },
            { y: 212, name: t('glossary', '术语表'), without: false, note: t('inside the prompt', '在提示里') },
            { y: 278, name: t('dictionary notes', '全词典备注'), without: false, note: t('inside the prompt', '在提示里') },
          ] as r, i}
            {@const solved = phase >= i}
            <rect x="20" y={r.y} width="510" height="52" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="34" y={r.y + 21} class="tag strong">{r.name}</text>
            <text x="34" y={r.y + 43} class="detail">{r.note}</text>
            <rect x="548" y={r.y} width="152" height="52" rx="8" fill={solved ? (r.without ? 'var(--gen-soft)' : 'var(--faint)') : 'var(--bg)'} stroke={solved ? (r.without ? 'var(--gen)' : 'var(--line)') : 'var(--line)'} />
            <text x="624" y={r.y + 33} text-anchor="middle" class="tag strong" fill={solved ? (r.without ? 'var(--gen)' : 'var(--muted)') : 'var(--line)'}>{solved ? (r.without ? '✓' : '✗') : '·'}</text>
          {/each}
          <text x="20" y="356" class="tag">{t('Hints and alias replacement run outside the language model, so they survive its failure.', '提示和别名替换在语言模型之外运行，所以模型失败也还在。')}</text>
          <text x="20" y="380" class="tag">{t('The master dictionary switch turns all four off.', '词典总开关一关，四个都不走。')}</text>
          <rect x="20" y="402" width="680" height="86" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-dasharray="5 4" />
          <text x="34" y="428" class="rowlabel">{t('the recording → history', '录音 → 历史')}</text>
          <text x="34" y="458" class="tag strong">{t('kept for how long?', '留多久？')}</text>
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('recording → history: next chapter', '录音 → 历史：下一章') : t('The recording and its history are next. Source: session/cleanup.go spoken()', '接下来看录音和历史。出处：session/cleanup.go spoken()')}</text>
      {/if}
      {#if focus}
        <rect class="motion-focus" x={focus.x - 4} y={focus.y - 4} width={focus.w + 8} height={focus.h + 8} rx="10" fill="none" stroke="var(--eos)" stroke-width="3" />
      {/if}
      <LoopProgress ms={lapMs} {lap} x={phone ? 236 : 640} y={phone ? H - 30 : 20} />
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .detail { font-size: 11px; fill: var(--fg); }
  .motion-focus { pointer-events: none; transition: x 240ms, y 240ms, width 240ms, height 240ms; }
</style>
