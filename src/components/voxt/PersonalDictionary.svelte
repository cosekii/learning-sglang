<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_DICT_TERM, VOXT_DICT_ALIAS, VOXT_DICT_SECOND_TERM, VOXT_DICT_TERM_COUNT,
    VOXT_DICT_ROW_NOTE, VOXT_DICT_WIDE_NOTE_1, VOXT_DICT_WIDE_NOTE_2,
    VOXT_DICT_HINT_COUNT, VOXT_DICT_HINT_SLOTS, VOXT_ASR_ALIYUN_MAX_HOT_WORDS,
    VOXT_ASR_DOUBAO_DUPLEX_HINT_TOKENS, VOXT_DICT_GLOSSARY_ALL_UP_TO,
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
    VOXT_LEARN_EXAMPLE_PASTE, VOXT_LEARN_EXAMPLE_FIXED, VOXT_LEARN_EXAMPLE_PASTE_CHARS, VOXT_LEARN_EXAMPLE_EDITS, VOXT_LEARN_EXAMPLE_PERCENT,
    VOXT_LEARN_REJECT_PASTE, VOXT_LEARN_REJECT_FINAL, VOXT_LEARN_REJECT_PASTE_CHARS, VOXT_LEARN_REJECT_EDITS, VOXT_LEARN_REJECT_PERCENT,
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
  const glossaryUpTo = VOXT_DICT_GLOSSARY_ALL_UP_TO;
  const glossaryAbove = glossaryUpTo + 1;
  const fmt = (n: number) => n.toLocaleString('en-US');
  const steps = [{
    caption: 'Recognition wrote Preeya. One row swaps it locally to Priya; by hand that takes 11 keystrokes.',
    captionZh: '识别写成了 Preeya。词典一行在本地把它换成 Priya；手动改要按 11 次键。',
  }, {
    caption: 'One row helps three ways. Dictionary-wide notes are the fourth; two routes work outside the language model.',
    captionZh: '一行词条有三个去处。整部词典的备注是第四个；两个去处不用语言模型。',
  }, {
    caption: 'Hints are words to favour. Enabled terms go newest first; a service with fewer slots drops hints from the end.',
    captionZh: '提示是让语音模型偏向的词。启用的词条按最近改的排前面；槽位不够就从末尾删。',
  }, {
    caption: 'The recognized sentence goes in; the alias comes out as the term. It runs before cleanup, so the swap works with the model off.',
    captionZh: '识别出的句子进去，别名换回词条再出来。清理前就换好，模型关掉也照样换。',
  }, {
    caption: 'Cleanup reads the glossary to write terms as listed; small dictionaries put it in system. Large dictionaries put matches at user\'s start, within 60 lines and 2,000 bytes.',
    captionZh: '清理照术语表把词写对；小词典放进 system。大词典把匹配词放在 user 开头，限 60 行和 2,000 字节内。',
  }, {
    caption: 'Dictionary-wide notes are free text for the language model. They never reach the recognizer.',
    captionZh: '全词典备注是写给语言模型的自由文字，不会到识别器。',
  }, {
    caption: 'A dictionary holds named profiles, like Default and Work. Only the active profile feeds the three routes; dictionary notes and speech context stay shared.',
    captionZh: '词典可以分成有名字的档案，比如 Default 和 Work（profile）。三个去处只读当前档案；全词典备注和说话背景不变。',
  }, {
    caption: 'Importing a file adds new terms and fills gaps in known ones. On Work, it never overwrites a row note you already wrote.',
    captionZh: '导入文件加新词，并补上老词缺的别名或行内备注。在 Work 里，你写过的行内备注不会被覆盖。',
  }, {
    caption: 'After you paste into another app and fix one word, Voxt suggests the term. The suggestion is saved, but no dictionary row is written until Add or Save.',
    captionZh: '粘贴进别的应用并改对一个词后，Voxt 会把它变成建议。建议会先存起来，但点「添加」或保存之前不会写词典行。',
  }, {
    caption: `Scan history sends ${VOXT_LEARN_SCAN_BATCH} unread results at a time to the model Transcribe uses. It suggests names; you still add each one.`,
    captionZh: `「扫描历史」每次把 ${VOXT_LEARN_SCAN_BATCH} 条没读的结果，发给听写用的模型。它只给建议，每个词还要你点「添加」。`,
  }, {
    caption: 'Hints and alias replacement work without the model; the glossary and dictionary notes do not. How long does Voxt keep the recording?',
    captionZh: '提示和别名替换不需要模型；术语表和全词典备注需要。Voxt 把录音留多久？',
  }];
  const ariaLabels = [{
    en: 'One dictation walks through six stages: audio, speech model, recognized text, local swap, language-model cleanup, and final text. Your voice says call Priya, the speech model writes call Preeya, and the dictionary row swaps the alias Preeya to the term Priya locally, outside the language model. The language-model cleanup is the model stage and receives call Priya; by hand the fix costs 6 deletes plus 5 keys, 11 keystrokes. The dictionary row’s own row note stays private and is never sent anywhere.',
    zh: '一次听写走过六个阶段：声音、语音模型、识别文字、本地替换、语言模型清理、最终文字。你的声音说 call Priya，语音模型写成 call Preeya，词典那一行在语言模型之外本地把别名 Preeya 换成词条 Priya。语言模型清理是模型那一步，收到的是 call Priya；手动改要删 6 个字符再打 5 个字符，共 11 次按键。词典这一行自己的行内备注私有，从不发送到任何地方。',
  }, {
    en: 'One dictation runs through six stages: audio, speech model, recognized text, local swap, language-model cleanup, and final text. One dictionary row has term Priya, alias Preeya, and a private row note that is not sent. Route 1 sends the enabled term as hints to the speech model, outside the language model. Route 2 uses the alias to replace Preeya with Priya in local text, outside the language model and before cleanup. Route 3 sends term and aliases as the glossary inside the language-model prompt. Route 4 sends dictionary-wide settings.Dictionary.Notes inside the language-model prompt when notes are on.',
    zh: '一次听写走过六个阶段：声音、语音模型、识别文字、本地替换、语言模型清理、最终文字。词典一行有词条 Priya、别名 Preeya，和一个不发送的私有行内备注。第 1 个去处把启用的词条当提示发给语音模型，在语言模型之外。第 2 个去处用别名在本地文字里把 Preeya 换成 Priya，也在语言模型之外、清理之前。第 3 个去处把词条和别名组成术语表，放进语言模型的提示里。第 4 个去处把整部词典的 settings.Dictionary.Notes 放进语言模型的提示里，需要在备注开启时。',
  }, {
    en: `Hints are words to favour: the speech model leans toward these spellings, so a rare name like Priya is more likely to be written right. The enabled terms alone are sent, newest change first; a slot is one hint spot, so on a constructed service with ${VOXT_DICT_HINT_SLOTS} slot, slot 1 keeps Priya and ${VOXT_DICT_SECOND_TERM} is dropped from the end. The alias ${VOXT_DICT_ALIAS} is not sent, because sending it would ask the speech model to favour the wrong spelling. In the app, a row is added with Add term on the Dictionary page and switched on with Use this term; in Dictionary settings, Use the dictionary and Speech hints must both be on. Voxt sends at most ${VOXT_ASR_ALIYUN_MAX_HOT_WORDS} terms to Aliyun and ${VOXT_ASR_DOUBAO_DUPLEX_HINT_TOKENS} tokens of hot words to Doubao duplex.`,
    zh: `提示是让语音模型偏向的词：它会更容易写出这些拼法，所以 Priya 这样的生僻名字更可能写对。只发启用的词条，最近改过的排前面；槽位就是放一条提示的位置，所以在只有 ${VOXT_DICT_HINT_SLOTS} 个槽位的构造例服务里，位置 1 留下 Priya，${VOXT_DICT_SECOND_TERM} 从末尾被删。别名 ${VOXT_DICT_ALIAS} 不发，因为发过去等于让语音模型偏向错误的拼法。在应用里，词条在词典页用「添加词条」加进来，勾上「使用这个词条」才算启用；词典设置里的「使用词典」和「识别热词」两个开关也要同时开着。Voxt 最多向阿里云发 ${VOXT_ASR_ALIYUN_MAX_HOT_WORDS} 个词条、向豆包 duplex 发 ${VOXT_ASR_DOUBAO_DUPLEX_HINT_TOKENS} 个 token 的热词。`,
  }, {
    en: 'The recognized sentence call Preeya. goes into the local swap outside the language model. The alias Preeya becomes the term Priya; the small words call and the final period stay unchanged, so the result is call Priya. With the language model on, cleanup receives call Priya. In this one-sentence example, with the model off or failing, cleanup is skipped or errors, and the final text is still call Priya., the already swapped text, not the raw call Preeya.; the swap runs before cleanup. For a long dictation split into parts, a failed part keeps its swapped text while successful parts keep their cleaned answers, so a failure can return partially cleaned text. A Latin alias like Preeya matches whole words, ignoring case: a letter or digit outside Han, Hiragana, Katakana and Hangul on either side blocks the match. A side of the alias that ends in punctuation skips that side’s boundary check. Aliases written in Han, Hiragana, Katakana or Hangul match anywhere; when several aliases could match at the same spot, the longest wins. A term already written correctly is left alone.',
    zh: '识别出的原句 call Preeya. 走进语言模型之外的本地替换。别名 Preeya 换成词条 Priya，前后的 call 和最后的句号不变，结果是 call Priya.。语言模型开着时，清理收到 call Priya.；在这一句的例子里，模型关掉或失败时，清理被跳过或出错，最终文字仍是已经换好的 call Priya.，不是原来的 call Preeya.；因为替换在清理之前已经跑完。长听写分成多段时，失败的那段保留换好的文字，成功的段保留清理后的答案，所以失败可能返回部分清理过的文字。像 Preeya 这样的拉丁别名按整词匹配、不分大小写：旁边紧挨着汉字、平假名、片假名、韩文以外的字母或数字就不匹配。若别名某一端是标点，那一端不查边界。用汉字、平假名、片假名或韩文写的别名可以在任意位置匹配；同一位置有多个别名能匹配时，最长的胜出。已经写对的词条保持原样。',
  }, {
    en: 'With 30 distinct enabled terms, all 30 become candidates and the rendered glossary sits in the system message; with 31 distinct terms, only terms the replaced text or its aliases name become candidates, and system keeps only the generic rule. System holds fixed rules for every dictation; user holds this dictation\'s text. Example A names Priya, so its user message opens with a non-empty glossary, then the input; example B names none, so its user message is only the input. The request input is call Priya after alias replacement. Cleanup reads the glossary to write each term exactly as listed, even when the recognizer heard it differently. Candidates stay in store order, alphabetical ignoring case then id, and the glossary keeps the longest candidate prefix within both 60 lines and 2,000 bytes, stopping at the first line that would cross either limit; later shorter lines are not taken. On phones the same rules appear in compact lines. The on-stage 900-byte lines are a constructed example.',
    zh: '30 个不同的启用词条时，全部 30 个成为候选，渲染出的术语表放在 system 消息里；31 个不同词条时，只有替换后的文字或其别名点到的词条成为候选，system 只留通用规则。system 放每次听写都一样的固定规则；user 放这次听写的文字。例 A 点到 Priya，user 消息先放非空术语表，再放输入；例 B 没点到，user 消息只有输入。这次请求的输入是别名替换后的 call Priya。清理读取术语表，把每个术语按上面的写法输出，即使识别器听成了别的写法。候选保持存储顺序（忽略大小写按字母序，再按 id），术语表只取同时不超过 60 行和 2,000 字节的最长候选前缀，遇到第一个会超限的行就停；后面的短行也不再取。手机上用紧凑行写出同样的规则。舞台上的 900 字节行是构造例。',
  }, {
    en: 'Dictionary-wide settings.Dictionary.Notes is free text, separate from a row’s private store.Term.Note. When enabled, it joins the language model system layers and never goes to the speech model or transcript replacement. Final messages are system, then history, then user; this request input sits only in user. Notes-off keeps the dictionary notes out of the prompt even while the dictionary is on. The example is a shared Markdown note, not the row note on the design team; that row note stays on its row and is never sent.',
    zh: '整部词典的 settings.Dictionary.Notes 是自由文字，和行内私有的 store.Term.Note 不同。开启时，它作为单独一层进入语言模型的 system，从不去语音模型或文字稿替换。最终消息顺序是 system、history、user，这次请求的输入只在 user 里。即使词典开着，关掉备注也能让全词典备注不进提示。例子是一段共享的 Markdown 备注，不是那一行的行内备注；行内备注留在自己那一行，从不发送。',
  }, {
    en: 'The dictionary has two named profiles, Default and Work. Default starts active with three rows, two of them switched on; those two enabled rows feed the three routes: speech hints, alias replacement and the glossary. A switch makes Work active, and the same three routes now read Work’s two terms while Default’s rows wait untouched. A strip at the bottom stays shared by both: dictionary notes, which are the personal-dictionary Markdown from the previous step, and speech context, which says who is speaking and about what.',
    zh: '词典有两个有名字的档案，Default 和 Work。Default 一开始是当前档案，有三行、其中两行开着；这两个开着的词条进入三个去处：语音提示、别名替换和术语表。切换后 Work 成为当前档案，同样的三个去处改读 Work 的两个词条，Default 的行原样等着。底部一条是两个档案共享的：全词典备注（也就是上一步的个人词典 Markdown）和说话背景（谁在说、说什么）。',
  }, {
    en: 'The active profile is Work. A file comes in with three rows: a known term with a new alias and a row note, a new term, and a row whose term is empty. Import matches each row to the active profile by term, ignoring case. The known term only gains the alias it lacked; its existing row note stays and the file’s row note is ignored. The new term is added, the row with the empty term is skipped, and Sam, who is not in the file, stays unchanged. The note column is the row note; dictionary-wide settings.Dictionary.Notes is a separate field and no import or export touches it.',
    zh: '当前档案是 Work。进来一个文件，三行：一个老词条带着新别名和一条行内备注，一个新词条，一个词条为空的记录。导入按词条把每行对进当前档案，不分大小写。老词条只补它缺的别名；它原来的行内备注留着，文件里的行内备注被忽略。新词条加进来，词条为空的那行跳过；Sam 不在文件里，保持不变。CSV 的 note 列是行内备注；全词典的 settings.Dictionary.Notes 是另一处字段，导入和导出都不碰它。',
  }, {
    en: `After you paste a Transcribe result into another app's text field and fix one word, Voxt's watcher can read that field for up to ${VOXT_LEARN_WATCH_SECONDS} seconds: the first read comes ${learnFirstReadSec} seconds after the paste, then one read every ${learnPollSec} second, ${VOXT_LEARN_READ_PAD} UTF-16 units on each side of the insertion. The field text it reads is not saved or sent. A local rule compares the field before and after the fix: edits divided by the whole pasted text's length must be at most ${VOXT_LEARN_MAX_EDIT_PERCENT} percent, not divided by the changed word, and the changed piece must be one whole term of up to four words, with numbers and times skipped. In the constructed accepted example, this fix from ${VOXT_LEARN_EXAMPLE_PASTE} to ${VOXT_LEARN_EXAMPLE_FIXED} has ${VOXT_LEARN_EXAMPLE_PASTE_CHARS} pasted characters and ${VOXT_LEARN_EXAMPLE_EDITS} edits: ${VOXT_LEARN_EXAMPLE_EDITS} ÷ ${VOXT_LEARN_EXAMPLE_PASTE_CHARS} ≈ ${VOXT_LEARN_EXAMPLE_PERCENT} percent, kept. In the constructed rejected example, pasting ${VOXT_LEARN_REJECT_PASTE} and rewriting it to ${VOXT_LEARN_REJECT_FINAL} has ${VOXT_LEARN_REJECT_PASTE_CHARS} pasted characters and ${VOXT_LEARN_REJECT_EDITS} edits: ${VOXT_LEARN_REJECT_EDITS} ÷ ${VOXT_LEARN_REJECT_PASTE_CHARS} = ${VOXT_LEARN_REJECT_PERCENT} percent, dropped. The kept edit becomes a suggestion saved in dict:suggestions, shown as Priya, heard as Preeya, from your correction, with Add, Edit… and Ignore. No dictionary row is written until Add or Save succeeds. The two branches are alternatives: pick one, and each starts from its own copy of the saved suggestion. The ADD branch removes its own suggestion copy and writes a new row with term Priya, enabled, no aliases and an empty row note, with no dialog. The EDIT… branch opens the term dialog prefilled with Priya, enabled, no aliases and an empty note; you change the term, aliases, the row note and enabled, then Save writes that row and removes its own suggestion copy. Heard as Preeya is never filled into aliases by itself. Neither branch touches dictionary notes.`,
    zh: `把识别结果粘贴进别的应用的输入框后，你改对一个词，Voxt 的观察器最多读那个输入框 ${VOXT_LEARN_WATCH_SECONDS} 秒：头一次在粘贴后 ${learnFirstReadSec} 秒，之后每秒读一次，取插入点前后各 ${VOXT_LEARN_READ_PAD} 个 UTF-16 单位。它读到的输入框文字不保存、不发送。一条本地规则比较改前和改后的输入框：改动次数除以整段粘贴文字的长度不能超过 ${VOXT_LEARN_MAX_EDIT_PERCENT}%，不是除以被改词条的长度；改出来的得是一个整词条、最多四个词，数字和时间跳过。构造的接受例里，这次从 ${VOXT_LEARN_EXAMPLE_PASTE} 改成 ${VOXT_LEARN_EXAMPLE_FIXED} 的修改有 ${VOXT_LEARN_EXAMPLE_PASTE_CHARS} 个粘贴字符、${VOXT_LEARN_EXAMPLE_EDITS} 次改动：${VOXT_LEARN_EXAMPLE_EDITS} ÷ ${VOXT_LEARN_EXAMPLE_PASTE_CHARS} ≈ ${VOXT_LEARN_EXAMPLE_PERCENT}%，留下。构造的拒绝例里，粘贴 ${VOXT_LEARN_REJECT_PASTE} 后整段改写成 ${VOXT_LEARN_REJECT_FINAL} 有 ${VOXT_LEARN_REJECT_PASTE_CHARS} 个粘贴字符、${VOXT_LEARN_REJECT_EDITS} 次改动：${VOXT_LEARN_REJECT_EDITS} ÷ ${VOXT_LEARN_REJECT_PASTE_CHARS} = ${VOXT_LEARN_REJECT_PERCENT}%，丢掉。留下的改动变成一条存在 dict:suggestions 里的建议，显示为 Priya、听成 Preeya、来自你的改正，还有「添加」「编辑…」「忽略」。点「添加」或保存成功之前不会写词典行。两个分支是二选一，每个分支从自己那份已存建议开始。「添加」分支移除自己那份建议，直接写一行新词条 Priya、启用、无别名、行内备注为空，不开对话框。「编辑…」分支打开词条对话框，预填 Priya、启用、无别名、无行内备注；你改词条、别名、行内备注和启用，点保存写下这一行并移除自己那份建议。听成 Preeya 不会自己填进别名。两个分支都不碰全词典备注。`,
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
  const H = $derived((phone ? [310, 324, 324, 320, 319, 620, 700, 720, 324, 760, 620] : [440, 500, 452, 450, 520, 452, 500, 520, 500, 520, 520])[step]);

  const PHASE_COUNTS = [6, 5, 3, 5, 3, 3, 5, 5, 6, 5, 4];
  const PHASE_MS = 800;
  const REST_MS = 2400;
  const motionFrames = (isPhone: boolean, s: number): { x: number; y: number; w: number; h: number }[] => (isPhone ? [
    [],
    [],
    [],
    [],
    [{ x: 14, y: 174, w: 272, h: 12 }, { x: 14, y: 174, w: 272, h: 12 }, { x: 24, y: 194, w: 252, h: 46 }],
    [{ x: 20, y: 62, w: 260, h: 120 }, { x: 20, y: 212, w: 260, h: 96 }, { x: 20, y: 330, w: 260, h: 70 }],
    [{ x: 20, y: 72, w: 260, h: 140 }, { x: 20, y: 372, w: 260, h: 150 }, { x: 20, y: 232, w: 260, h: 120 }, { x: 20, y: 372, w: 260, h: 150 }, { x: 20, y: 540, w: 260, h: 80 }],
    [{ x: 20, y: 62, w: 260, h: 280 }, { x: 28, y: 100, w: 244, h: 58 }, { x: 28, y: 388, w: 244, h: 76 }, { x: 28, y: 470, w: 244, h: 80 }, { x: 20, y: 568, w: 260, h: 72 }],
    [{ x: 17, y: 21, w: 266, h: 14 }, { x: 17, y: 21, w: 266, h: 14 }, { x: 17, y: 88, w: 266, h: 75 }, { x: 17, y: 172, w: 266, h: 58 }, { x: 17, y: 186, w: 266, h: 38 }, { x: 17, y: 232, w: 266, h: 50 }],
    [{ x: 20, y: 62, w: 260, h: 110 }, { x: 20, y: 190, w: 260, h: 96 }, { x: 20, y: 300, w: 260, h: 110 }, { x: 20, y: 420, w: 260, h: 96 }, { x: 20, y: 530, w: 260, h: 150 }],
    [{ x: 20, y: 80, w: 260, h: 66 }, { x: 20, y: 160, w: 260, h: 66 }, { x: 20, y: 240, w: 260, h: 66 }, { x: 20, y: 320, w: 260, h: 66 }],
  ] : [
    [{ x: 20, y: 62, w: 102, h: 88 }, { x: 135, y: 62, w: 102, h: 88 }, { x: 250, y: 62, w: 102, h: 88 }, { x: 365, y: 62, w: 102, h: 88 }, { x: 480, y: 62, w: 102, h: 88 }, { x: 595, y: 62, w: 102, h: 88 }],
    [{ x: 20, y: 162, w: 680, h: 64 }, { x: 30, y: 266, w: 352, h: 88 }, { x: 30, y: 364, w: 352, h: 100 }, { x: 414, y: 266, w: 276, h: 100 }, { x: 414, y: 376, w: 276, h: 90 }],
    [{ x: 384, y: 66, w: 316, h: 176 }, { x: 384, y: 66, w: 316, h: 176 }, { x: 384, y: 66, w: 316, h: 176 }],
    [{ x: 20, y: 62, w: 150, h: 82 }, { x: 190, y: 62, w: 150, h: 82 }, { x: 360, y: 62, w: 150, h: 82 }, { x: 530, y: 62, w: 170, h: 82 }, { x: 376, y: 156, w: 324, h: 186 }],
    [{ x: 348, y: 178, w: 336, h: 40 }, { x: 350, y: 200, w: 332, h: 16 }, { x: 348, y: 230, w: 336, h: 62 }],
    [{ x: 20, y: 72, w: 240, h: 140 }, { x: 324, y: 72, w: 376, h: 140 }, { x: 20, y: 240, w: 680, h: 90 }],
    [{ x: 20, y: 72, w: 300, h: 150 }, { x: 400, y: 72, w: 300, h: 292 }, { x: 20, y: 250, w: 300, h: 132 }, { x: 400, y: 72, w: 300, h: 292 }, { x: 20, y: 400, w: 680, h: 60 }],
    [{ x: 20, y: 66, w: 320, h: 316 }, { x: 28, y: 126, w: 304, h: 60 }, { x: 368, y: 108, w: 324, h: 70 }, { x: 368, y: 188, w: 324, h: 106 }, { x: 20, y: 398, w: 680, h: 64 }],
    [{ x: 23, y: 85, w: 206, h: 40 }, { x: 23, y: 139, w: 206, h: 40 }, { x: 247, y: 61, w: 222, h: 246 }, { x: 487, y: 61, w: 210, h: 246 }, { x: 23, y: 339, w: 324, h: 122 }, { x: 373, y: 339, w: 324, h: 122 }],
    [{ x: 20, y: 64, w: 680, h: 96 }, { x: 20, y: 176, w: 210, h: 88 }, { x: 270, y: 176, w: 190, h: 88 }, { x: 500, y: 176, w: 200, h: 88 }, { x: 20, y: 300, w: 680, h: 120 }],
    [{ x: 20, y: 80, w: 510, h: 52 }, { x: 20, y: 146, w: 510, h: 52 }, { x: 20, y: 212, w: 510, h: 52 }, { x: 20, y: 278, w: 510, h: 52 }],
  ])[s];

  const chainX = [20, 135, 250, 365, 480, 595];
  const chainIds = ['audio', 'speech', 'recognized', 'local', 'cleanup', 'final'];
  const chainFill = ['var(--faint)', 'var(--bg)', 'var(--gen-soft)', 'var(--accent-soft)', 'var(--bg)', 'var(--bg)'];
  const chainStroke = ['var(--line)', 'var(--line)', 'var(--gen)', 'var(--accent)', 'var(--line)', 'var(--line)'];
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
  const focus = $derived(motion.length ? motion[Math.min(phase, motion.length - 1)] : undefined);
  const chainActive = $derived(step === 0 ? phase : step === 1 ? [-1, 1, 3, 4, 4][Math.min(phase, 4)] : -1);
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
        <text x="20" y="22" class="tag strong">{t('ONE DICTATION, SIX STAGES', '一次听写，六个阶段')}</text>
        {#if phone}
          <text x="20" y="38" class="tag">{t('by hand: 6 deletes + 5 keys = 11 keystrokes', '手动改：删 6 个字符 + 打 5 个字符 = 11 次按键')}</text>
          {#each chainIds as id, i}
            {@const y = 44 + i * 20}
            {@const active = phase === i}
            <g data-chain={id} data-active={active ? 'true' : 'false'}>
              <rect x="20" y={y} width="260" height="16" rx="5" fill={chainFill[i]} stroke={active ? 'var(--accent)' : chainStroke[i]} stroke-width={active ? 2 : 1} />
              {#if i === 0}
                <text x="28" y={y + 11.5} class="tag strong">{t('audio', '声音')}</text>
                <text x="272" y={y + 11.5} text-anchor="end" class="tag" data-value="“call Priya”">“call Priya”</text>
              {:else if i === 1}
                <text x="28" y={y + 11.5} class="tag strong">{t('speech model', '语音模型')}</text>
                <text x="272" y={y + 11.5} text-anchor="end" class="tag" data-value={t('writes words', '写出文字')}>{t('writes words', '写出文字')}</text>
              {:else if i === 2}
                <text x="28" y={y + 11.5} class="tag strong">{t('recognized text', '识别文字')}</text>
                {#if phase >= 2}
                  <text x="272" y={y + 11.5} text-anchor="end" class="tag strong" data-value={`call ${VOXT_DICT_ALIAS}.`}>call <tspan style="fill: var(--gen)">{VOXT_DICT_ALIAS}</tspan>.</text>
                {:else}
                  <text x="272" y={y + 11.5} text-anchor="end" class="tag" data-value={t('waiting', '等待')}>{t('waiting', '等待')}</text>
                {/if}
              {:else if i === 3}
                <text x="28" y={y + 11.5} class="tag strong">{t('local swap · outside', '本地替换 · 模型外')}</text>
                {#if phase >= 3}
                  <text x="272" y={y + 11.5} text-anchor="end" class="tag strong" data-value={`${VOXT_DICT_ALIAS} → ${VOXT_DICT_TERM}`}><tspan style="fill: var(--gen)">{VOXT_DICT_ALIAS}</tspan> → <tspan style="fill: var(--accent)">{VOXT_DICT_TERM}</tspan></text>
                {:else}
                  <text x="272" y={y + 11.5} text-anchor="end" class="tag" data-value={t('waiting', '等待')}>{t('waiting', '等待')}</text>
                {/if}
              {:else if i === 4}
                <text x="28" y={y + 11.5} class="tag strong">{t('language-model cleanup · inside', '语言模型清理 · 模型内')}</text>
                {#if phase >= 4}
                  <text x="272" y={y + 11.5} text-anchor="end" class="tag strong" data-value={`call ${VOXT_DICT_TERM}.`}>call {VOXT_DICT_TERM}.</text>
                {:else}
                  <text x="272" y={y + 11.5} text-anchor="end" class="tag" data-value={t('waiting', '等待')}>{t('waiting', '等待')}</text>
                {/if}
              {:else}
                <text x="28" y={y + 11.5} class="tag strong">{t('final text', '最终文字')}</text>
                {#if phase >= 5}
                  <text x="272" y={y + 11.5} text-anchor="end" class="tag strong" style="fill: var(--accent)" data-value={`call ${VOXT_DICT_TERM}.`}>call {VOXT_DICT_TERM}.</text>
                {:else}
                  <text x="272" y={y + 11.5} text-anchor="end" class="tag" data-value={t('waiting', '等待')}>{t('waiting', '等待')}</text>
                {/if}
              {/if}
            </g>
          {/each}
          <rect x="20" y="168" width="260" height="100" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="32" y="188" class="rowlabel">{t('dictionary row', '词典一行')}</text>
          <text x="32" y="212" class="tag">{t('term', '词条')} <tspan class="mono strong" style="fill: var(--accent)">{VOXT_DICT_TERM}</tspan></text>
          <text x="124" y="212" class="tag">{t('alias', '别名')} <tspan class="mono strong" style="fill: var(--gen)">{VOXT_DICT_ALIAS}</tspan></text>
          <text x="32" y="232" class="tag">{t(`row note: ${VOXT_DICT_ROW_NOTE} · private, not sent`, `行内备注：在设计团队里 · 私有、不发送`)}</text>
          <text x="32" y="254" class="tag">{phase >= 3 ? t(`alias matches → local swap writes ${VOXT_DICT_TERM}`, `别名匹配 → 本地替换写成 ${VOXT_DICT_TERM}`) : t('alias matches the recognized word', '别名匹配识别文字')}</text>
        {:else}
          <text x="20" y="44" class="tag">{t('One row swaps the name locally, before the language-model cleanup.', '词典一行先在本地把名字换对，再交给语言模型清理。')}</text>
          {#each [0, 1, 2, 3, 4] as i}
            <path d={`M${123 + i * 115} 106 H${133 + i * 115}`} stroke="var(--muted)" stroke-width="2" marker-end="url(#dict-arrow)" />
          {/each}
          {#each chainX as x, i}
            {@const active = phase === i}
            <g data-chain={chainIds[i]} data-active={active ? 'true' : 'false'}>
              <rect x={x} y="62" width="102" height="88" rx="8" fill={chainFill[i]} stroke={active ? 'var(--accent)' : chainStroke[i]} stroke-width={active ? 2 : 1} />
              {#if i === 0}
                <text x={x + 51} y="86" text-anchor="middle" class="tag strong">{t('audio', '声音')}</text>
                <text x={x + 51} y="118" text-anchor="middle" class="tag" data-value="“call Priya”">“call Priya”</text>
              {:else if i === 1}
                <text x={x + 51} y="86" text-anchor="middle" class="tag strong">{t('speech model', '语音模型')}</text>
                <text x={x + 51} y="118" text-anchor="middle" class="tag" data-value={t('writes words', '写出文字')}>{t('writes words', '写出文字')}</text>
              {:else if i === 2}
                <text x={x + 51} y="86" text-anchor="middle" class="tag strong">{t('recognized text', '识别文字')}</text>
                {#if phase >= 2}
                  <text x={x + 51} y="118" text-anchor="middle" class="tag strong" data-value={`call ${VOXT_DICT_ALIAS}.`}>call <tspan style="fill: var(--gen)">{VOXT_DICT_ALIAS}</tspan>.</text>
                {:else}
                  <text x={x + 51} y="118" text-anchor="middle" class="tag" data-value={t('waiting', '等待')}>{t('waiting', '等待')}</text>
                {/if}
              {:else if i === 3}
                <text x={x + 51} y="82" text-anchor="middle" class="tag strong">{t('local swap', '本地替换')}</text>
                <text x={x + 51} y="96" text-anchor="middle" class="tag">{t('outside model', '模型外')}</text>
                {#if phase >= 3}
                  <text x={x + 51} y="120" text-anchor="middle" class="tag strong" data-value={`${VOXT_DICT_ALIAS} → ${VOXT_DICT_TERM}`}><tspan style="fill: var(--gen)">{VOXT_DICT_ALIAS}</tspan> → <tspan style="fill: var(--accent)">{VOXT_DICT_TERM}</tspan></text>
                {:else}
                  <text x={x + 51} y="120" text-anchor="middle" class="tag" data-value={t('waiting', '等待')}>{t('waiting', '等待')}</text>
                {/if}
              {:else if i === 4}
                <text x={x + 51} y="80" text-anchor="middle" class="tag strong">{t('language-model', '语言模型')}</text>
                <text x={x + 51} y="93" text-anchor="middle" class="tag strong">{t('cleanup', '清理')}</text>
                {#if phase >= 4}
                  <text x={x + 51} y="114" text-anchor="middle" class="tag strong" data-value={`call ${VOXT_DICT_TERM}.`}>call {VOXT_DICT_TERM}.</text>
                {:else}
                  <text x={x + 51} y="114" text-anchor="middle" class="tag" data-value={t('waiting', '等待')}>{t('waiting', '等待')}</text>
                {/if}
                <text x={x + 51} y="132" text-anchor="middle" class="tag">{t('inside model', '模型内')}</text>
              {:else}
                <text x={x + 51} y="86" text-anchor="middle" class="tag strong">{t('final text', '最终文字')}</text>
                {#if phase >= 5}
                  <text x={x + 51} y="118" text-anchor="middle" class="tag strong" style="fill: var(--accent)" data-value={`call ${VOXT_DICT_TERM}.`}>call {VOXT_DICT_TERM}.</text>
                {:else}
                  <text x={x + 51} y="118" text-anchor="middle" class="tag" data-value={t('waiting', '等待')}>{t('waiting', '等待')}</text>
                {/if}
              {/if}
            </g>
          {/each}
          <rect x="20" y="172" width="680" height="86" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="34" y="196" class="rowlabel">{t('dictionary row', '词典一行')}</text>
          <text x="34" y="224" class="tag">{t('term', '词条')} <tspan class="mono strong" style="fill: var(--accent)">{VOXT_DICT_TERM}</tspan></text>
          <text x="160" y="224" class="tag">{t('alias', '别名')} <tspan class="mono strong" style="fill: var(--gen)">{VOXT_DICT_ALIAS}</tspan></text>
          <text x="320" y="224" class="tag">{t('row note', '行内备注')} <tspan style="fill: var(--fg)">{t(VOXT_DICT_ROW_NOTE, '在设计团队里')}</tspan></text>
          <text x="686" y="224" text-anchor="end" class="tag">{t('private · not sent anywhere', '私有 · 不发送到任何地方')}</text>
          <text x="34" y="248" class="tag">{phase >= 3 ? t(`the alias ${VOXT_DICT_ALIAS} matches the recognized word; local swap writes ${VOXT_DICT_TERM}`, `别名 ${VOXT_DICT_ALIAS} 匹配识别文字；本地替换写成 ${VOXT_DICT_TERM}`) : t('the alias is what recognition writes; the term is what you want; the note is free text.', '别名是识别会写的样子；词条是你要的写法；备注是自由文字。')}</text>
          <text x="20" y="286" class="tag strong">{t('fixing by hand: 6 deletes + 5 keys = 11 keystrokes', '手动改：删 6 个字符 + 打 5 个字符 = 11 次按键')}</text>
          <text x="20" y="310" class="tag">{t('Local swap runs in Voxt before the language-model cleanup, so it works even when the model is off.', '本地替换在 Voxt 里先于语言模型清理运行，所以模型关掉也照样换。')}</text>
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('source: dict.go · Term, Aliases', '出处：dict.go · Term、Aliases') : t('Source: Voxt/internal/dict/dict.go · a term carries aliases and a note', '出处：Voxt/internal/dict/dict.go · 一个词条带别名和备注')}</text>

      {:else if step === 1}
        <text x="20" y={phone ? 14 : 22} class="tag strong">{t('ONE ROW, FOUR ROUTES, ONE DICTATION', '一行词条，一次听写，四个去处')}</text>
        {#if phone}
          <text x="20" y="30" class="tag">{t('outside the model: 1–2 · inside the model: 3–4', '模型外：1–2 · 模型内：3–4')}</text>
          {#each chainIds as id, i}
            {@const y = 36 + i * 20}
            {@const active = chainActive === i}
            <g data-chain={id} data-active={active ? 'true' : 'false'}>
              <rect x="20" y={y} width="260" height="16" rx="5" fill={chainFill[i]} stroke={active ? 'var(--accent)' : chainStroke[i]} stroke-width={active ? 2 : 1} />
              {#if i === 0}
                <text x="28" y={y + 11.5} class="tag strong">{t('audio', '声音')}</text>
                <text x="272" y={y + 11.5} text-anchor="end" class="tag">“call Priya”</text>
              {:else if i === 1}
                <text x="28" y={y + 11.5} class="tag strong">{t('speech model', '语音模型')}</text>
                <text x="272" y={y + 11.5} text-anchor="end" class="tag">{t('writes words', '写出文字')}</text>
              {:else if i === 2}
                <text x="28" y={y + 11.5} class="tag strong">{t('recognized text', '识别文字')}</text>
                <text x="272" y={y + 11.5} text-anchor="end" class="tag strong">call <tspan style="fill: var(--gen)">{VOXT_DICT_ALIAS}</tspan>.</text>
              {:else if i === 3}
                <text x="28" y={y + 11.5} class="tag strong">{t('local swap · outside', '本地替换 · 模型外')}</text>
                <text x="272" y={y + 11.5} text-anchor="end" class="tag strong"><tspan style="fill: var(--gen)">{VOXT_DICT_ALIAS}</tspan> → <tspan style="fill: var(--accent)">{VOXT_DICT_TERM}</tspan></text>
              {:else if i === 4}
                <text x="28" y={y + 11.5} class="tag strong">{t('language-model cleanup · inside', '语言模型清理 · 模型内')}</text>
                <text x="272" y={y + 11.5} text-anchor="end" class="tag strong">call {VOXT_DICT_TERM}.</text>
              {:else}
                <text x="28" y={y + 11.5} class="tag strong">{t('final text', '最终文字')}</text>
                <text x="272" y={y + 11.5} text-anchor="end" class="tag strong" style="fill: var(--accent)">call {VOXT_DICT_TERM}.</text>
              {/if}
            </g>
          {/each}
          <rect x="20" y="158" width="260" height="18" rx="5" fill="var(--accent-soft)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 2 : 1} />
          <text x="28" y="171" class="tag">{t(`term ${VOXT_DICT_TERM} · alias ${VOXT_DICT_ALIAS} · row note not sent`, `词条 ${VOXT_DICT_TERM} · 别名 ${VOXT_DICT_ALIAS} · 行内备注不发送`)}</text>
          {#each [
            { id: '1', group: 'outside', y: 180, title: t('1 · SPEECH MODEL · hints', '1 · 语音模型 · 提示'), sent: t(`sent: ${VOXT_DICT_TERM} · dict + speech hints`, `发送：${VOXT_DICT_TERM} · 词典 + 语音提示`), wait: t('term only · dict + speech hints', '只发词条 · 词典 + 语音提示') },
            { id: '2', group: 'outside', y: 208, title: t('2 · TRANSCRIPT · local swap', '2 · 文字稿 · 本地替换'), sent: t(`replace: ${VOXT_DICT_ALIAS} → ${VOXT_DICT_TERM} · dict on`, `替换：${VOXT_DICT_ALIAS} → ${VOXT_DICT_TERM} · 词典开着`), wait: t('alias → term · dict on', '别名 → 词条 · 词典开着') },
            { id: '3', group: 'inside', y: 236, title: t('3 · GLOSSARY · term + aliases', '3 · 术语表 · 词条 + 别名'), sent: t(`sent: ${VOXT_DICT_TERM} + ${VOXT_DICT_ALIAS} · dict + glossary`, `发送：${VOXT_DICT_TERM} + ${VOXT_DICT_ALIAS} · 词典 + 术语表`), wait: t('term + aliases · dict + glossary', '词条 + 别名 · 词典 + 术语表') },
            { id: '4', group: 'inside', y: 264, title: t('4 · DICTIONARY NOTES', '4 · 全词典备注'), sent: t('sent: notes text · dict + notes on', '发送：备注文字 · 词典 + 备注开启'), wait: t('settings.Dictionary.Notes · notes on', 'settings.Dictionary.Notes · 备注开启') },
          ] as r, i}
            {@const active = phase === i + 1}
            <g data-route={r.id} data-group={r.group} data-active={active ? 'true' : 'false'}>
              <rect x="20" y={r.y} width="260" height="27" rx="7" fill={active ? 'var(--accent-soft)' : 'var(--bg)'} stroke={active ? 'var(--accent)' : 'var(--line)'} stroke-width={active ? 2 : 1} />
              <text x="30" y={r.y + 11} class="tag strong">{r.title}</text>
              <text x="30" y={r.y + 23} class="tag">{phase >= i + 1 ? r.sent : r.wait}</text>
            </g>
          {/each}
        {:else}
          <text x="20" y="46" class="tag">{t('Two routes run outside the language model; glossary and notes ride inside its request.', '两个去处不用语言模型；术语表和备注放进它的请求里。')}</text>
          {#each [0, 1, 2, 3, 4] as i}
            <path d={`M${123 + i * 115} 106 H${133 + i * 115}`} stroke="var(--muted)" stroke-width="2" marker-end="url(#dict-arrow)" />
          {/each}
          {#each chainX as x, i}
            {@const active = chainActive === i}
            <g data-chain={chainIds[i]} data-active={active ? 'true' : 'false'}>
              <rect x={x} y="62" width="102" height="88" rx="8" fill={chainFill[i]} stroke={active ? 'var(--accent)' : chainStroke[i]} stroke-width={active ? 2 : 1} />
              {#if i === 0}
                <text x={x + 51} y="86" text-anchor="middle" class="tag strong">{t('audio', '声音')}</text>
                <text x={x + 51} y="118" text-anchor="middle" class="tag">“call Priya”</text>
              {:else if i === 1}
                <text x={x + 51} y="86" text-anchor="middle" class="tag strong">{t('speech model', '语音模型')}</text>
                <text x={x + 51} y="118" text-anchor="middle" class="tag">{t('writes words', '写出文字')}</text>
              {:else if i === 2}
                <text x={x + 51} y="86" text-anchor="middle" class="tag strong">{t('recognized text', '识别文字')}</text>
                <text x={x + 51} y="118" text-anchor="middle" class="tag strong">call <tspan style="fill: var(--gen)">{VOXT_DICT_ALIAS}</tspan>.</text>
              {:else if i === 3}
                <text x={x + 51} y="82" text-anchor="middle" class="tag strong">{t('local swap', '本地替换')}</text>
                <text x={x + 51} y="96" text-anchor="middle" class="tag">{t('outside model', '模型外')}</text>
                <text x={x + 51} y="120" text-anchor="middle" class="tag strong"><tspan style="fill: var(--gen)">{VOXT_DICT_ALIAS}</tspan> → <tspan style="fill: var(--accent)">{VOXT_DICT_TERM}</tspan></text>
              {:else if i === 4}
                <text x={x + 51} y="80" text-anchor="middle" class="tag strong">{t('language-model', '语言模型')}</text>
                <text x={x + 51} y="93" text-anchor="middle" class="tag strong">{t('cleanup', '清理')}</text>
                <text x={x + 51} y="114" text-anchor="middle" class="tag strong">call {VOXT_DICT_TERM}.</text>
                <text x={x + 51} y="132" text-anchor="middle" class="tag">{t('inside model', '模型内')}</text>
              {:else}
                <text x={x + 51} y="86" text-anchor="middle" class="tag strong">{t('final text', '最终文字')}</text>
                <text x={x + 51} y="118" text-anchor="middle" class="tag strong" style="fill: var(--accent)">call {VOXT_DICT_TERM}.</text>
              {/if}
            </g>
          {/each}
          <rect x="20" y="162" width="680" height="64" rx="8" fill="var(--accent-soft)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 2 : 1} />
          <text x="34" y="182" class="rowlabel">{t('dictionary row', '词典一行')}</text>
          <text x="686" y="182" text-anchor="end" class="tag">{t('typed once, reused every dictation', '写一次，每次听写都用')}</text>
          <text x="34" y="208" class="tag">{t('term', '词条')} <tspan class="mono strong" style="fill: var(--accent)">{VOXT_DICT_TERM}</tspan></text>
          <text x="140" y="208" class="tag">{t('alias', '别名')} <tspan class="mono strong" style="fill: var(--gen)">{VOXT_DICT_ALIAS}</tspan></text>
          <text x="270" y="208" class="tag">{t('row note', '行内备注')} <tspan style="fill: var(--fg)">{t('on the design team', '在设计团队里')}</tspan></text>
          <text x="686" y="208" text-anchor="end" class="tag">{t('private · not sent anywhere', '私有 · 不发送到任何地方')}</text>
          <rect x="20" y="232" width="372" height="238" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="34" y="252" class="tag strong">{t('OUTSIDE THE LANGUAGE MODEL', '语言模型之外')}</text>
          <rect x="404" y="232" width="296" height="238" rx="10" fill="var(--panel)" stroke="var(--line)" />
          <text x="414" y="252" class="tag strong">{t('INSIDE THE LANGUAGE MODEL · its request', '语言模型之内 · 它的请求')}</text>
          <g data-route="1" data-group="outside" data-active={phase === 1 ? 'true' : 'false'}>
            <rect x="30" y="266" width="352" height="88" rx="8" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2 : 1} />
            <text x="42" y="288" class="tag strong">{t('1 · SPEECH MODEL · hints', '1 · 语音模型 · 提示')}</text>
            <text x="42" y="308" class="tag" style="fill: {phase >= 1 ? 'var(--accent)' : 'var(--muted)'}">{phase >= 1 ? t(`sent: ${VOXT_DICT_TERM}`, `发送：${VOXT_DICT_TERM}`) : t('term only', '只发词条')}</text>
            <text x="42" y="328" class="tag">{t('outside the language model', '在语言模型之外')}</text>
            <text x="42" y="346" class="tag">{t('needs dictionary + speech hints', '需要词典 + 语音提示')}</text>
          </g>
          <g data-route="2" data-group="outside" data-active={phase === 2 ? 'true' : 'false'}>
            <rect x="30" y="364" width="352" height="100" rx="8" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 2 : 1} />
            <text x="42" y="386" class="tag strong">{t('2 · TRANSCRIPT · local swap', '2 · 文字稿 · 本地替换')}</text>
            <text x="42" y="406" class="tag" style="fill: {phase >= 2 ? 'var(--accent)' : 'var(--muted)'}">{phase >= 2 ? t(`replace: ${VOXT_DICT_ALIAS} → ${VOXT_DICT_TERM}`, `替换：${VOXT_DICT_ALIAS} → ${VOXT_DICT_TERM}`) : t('alias → term', '别名 → 词条')}</text>
            <text x="42" y="426" class="tag">{t('outside the language model · before cleanup', '在语言模型之外 · 清理之前')}</text>
            <text x="42" y="446" class="tag">{t('needs dictionary on', '需要词典开着')}</text>
          </g>
          <g data-route="3" data-group="inside" data-active={phase === 3 ? 'true' : 'false'}>
            <rect x="414" y="266" width="276" height="100" rx="8" fill={phase === 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 3 ? 2 : 1} />
            <text x="426" y="288" class="tag strong">{t('3 · GLOSSARY · term + aliases', '3 · 术语表 · 词条 + 别名')}</text>
            <text x="426" y="308" class="tag" style="fill: {phase >= 3 ? 'var(--accent)' : 'var(--muted)'}">{phase >= 3 ? t(`sent: ${VOXT_DICT_TERM} + ${VOXT_DICT_ALIAS}`, `发送：${VOXT_DICT_TERM} + ${VOXT_DICT_ALIAS}`) : t('term + aliases', '词条 + 别名')}</text>
            <text x="426" y="328" class="tag">{t('inside the language-model request', '在语言模型的请求里')}</text>
            <text x="426" y="348" class="tag">{t('needs dictionary + glossary', '需要词典 + 术语表')}</text>
          </g>
          <g data-route="4" data-group="inside" data-active={phase === 4 ? 'true' : 'false'}>
            <rect x="414" y="376" width="276" height="90" rx="8" fill={phase === 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 4 ? 2 : 1} />
            <text x="426" y="398" class="tag strong">{t('4 · DICTIONARY NOTES', '4 · 全词典备注')}</text>
            <text x="426" y="418" class="tag" style="fill: {phase >= 4 ? 'var(--accent)' : 'var(--muted)'}">{phase >= 4 ? t('sent: notes text', '发送：备注文字') : 'settings.Dictionary.Notes'}</text>
            <text x="426" y="438" class="tag">{t('inside the language-model request', '在语言模型的请求里')}</text>
            <text x="426" y="456" class="tag">{t('needs dictionary, notes on', '需要词典，备注开启')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('switches: dictionary, hints, glossary, notes off', '开关：词典、提示、术语表、关闭备注') : t('Switches: dictionary on/off · speech hints · glossary · notes off', '开关：词典开/关 · 语音提示 · 术语表 · 关闭备注')}</text>

      {:else if step === 2}
        <text x={phone ? 14 : 20} y={phone ? 16 : 22} class="tag strong">{t('1 OF 4 · TERM → SPEECH HINTS', '第 1/4 个 · 词条 → 语音提示')}</text>
        {#if phone}
          <text x="14" y="30" class="tag">{t('Hints are words the speech model leans toward.', '提示是语音模型会偏向的词。')}</text>
          <rect x="14" y="34" width="272" height="62" rx="8" fill="var(--accent-soft)" stroke="var(--line)" stroke-width="1" data-source-card />
          <text x="26" y="48" class="rowlabel">{t('enabled terms · Use this term ✓', '启用的词条 · 勾了「使用这个词条」')}</text>
          <text x="26" y="62" class="mono strong">1 · {VOXT_DICT_TERM} · 2 · {VOXT_DICT_SECOND_TERM}</text>
          <text x="26" y="76" class="detail">{t('Settings: Use the dictionary + Speech hints', '设置：使用词典 + 识别热词')}</text>
          <text x="26" y="90" class="detail">{t('Dictionary page: Add term → Use this term ✓', '词典页：添加词条 → 勾「使用这个词条」')}</text>
          <path d="M150 96 V106" stroke="var(--muted)" stroke-width="2" marker-end="url(#dict-arrow)" data-hint-arrow />
          <rect x="14" y="108" width="272" height="64" rx="8" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 1 ? 2 : 1} data-speech-card />
          <text x="26" y="122" class="rowlabel" data-speech-line>{t('speech model · hints = words to favour', '语音模型 · 提示 = 让它偏向的词')}</text>
          {#if phase === 0}
            <text x="26" y="143" class="detail" data-speech-line>{t('waiting for hints', '等提示')}</text>
          {:else if phase === 1}
            <text x="26" y="137" class="mono strong" data-speech-line>1 · {VOXT_DICT_TERM} · 2 · {VOXT_DICT_SECOND_TERM}</text>
            <text x="26" y="152" class="detail" data-speech-line>{t(`${VOXT_DICT_HINT_COUNT} hints · newest first · no aliases`, `${VOXT_DICT_HINT_COUNT} 条提示 · 最近改的在前 · 没有别名`)}</text>
          {:else}
            <text x="26" y="137" class="detail" data-speech-line>{t(`service with ${VOXT_DICT_HINT_SLOTS} slot = 1 hint spot (constructed)`, `只有 ${VOXT_DICT_HINT_SLOTS} 个槽位的服务 = 只放 1 条提示（构造例）`)}</text>
            <text x="26" y="152" class="mono strong" data-hint-slot="1" data-speech-line>slot 1: {VOXT_DICT_TERM} ✓</text>
            <text x="26" y="167" class="detail" data-speech-line>{t(`dropped from end: ${VOXT_DICT_SECOND_TERM}`, `从末尾删掉：${VOXT_DICT_SECOND_TERM}`)}</text>
          {/if}
          <rect x="14" y="176" width="272" height="64" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="26" y="190" class="rowlabel">{t('WHY HINTS HELP', '提示为什么有帮助')}</text>
          <text x="26" y="205" class="tag" style="fill: var(--fg)" data-why-line>{t('sound “call Priya” → no hint: guesses Preeya', '声音是 “call Priya” → 没有提示：猜成 Preeya')}</text>
          <text x="26" y="220" class="tag" style="fill: var(--fg)" data-why-lean>{t('hint Priya → leans to Priya (more likely)', '提示里有 Priya → 偏向 Priya（更可能）')}</text>
          <text x="26" y="235" class="detail">{t('favour = more likely, not forced', '偏向 = 更可能选中，不是强迫')}</text>
          <rect x="14" y="244" width="272" height="34" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="26" y="257" class="tag strong" fill="var(--gen)">{t(`${VOXT_DICT_ALIAS} ✗ · alias not sent`, `${VOXT_DICT_ALIAS} ✗ · 别名不发`)}</text>
          <text x="26" y="272" class="tag">{t('sending it would favour the wrong spelling', '发过去等于让它偏向错误的拼法')}</text>
        {:else}
          <text x="20" y="46" class="tag">{t('Hints are words to favour: the speech model leans toward them.', '提示是让语音模型偏向的词：它会更倾向于写这些词。')}</text>
          <rect x="20" y="66" width="300" height="176" rx="10" fill="var(--accent-soft)" stroke="var(--line)" stroke-width="1" data-source-card />
          <text x="34" y="92" class="rowlabel">{t('enabled terms · Use this term ✓', '启用的词条 · 勾了「使用这个词条」')}</text>
          <text x="34" y="126" class="mono strong">{VOXT_DICT_TERM}</text>
          <text x="304" y="126" text-anchor="end" class="detail">{t('changed most recently', '最近改过')}</text>
          <text x="34" y="156" class="mono strong">{VOXT_DICT_SECOND_TERM}</text>
          <text x="304" y="156" text-anchor="end" class="detail">{t('second term', '第二个词条')}</text>
          <text x="34" y="180" class="detail">{t(`${VOXT_DICT_TERM_COUNT} terms → ${VOXT_DICT_HINT_COUNT} hints`, `${VOXT_DICT_TERM_COUNT} 个词条 → ${VOXT_DICT_HINT_COUNT} 条提示`)}</text>
          <text x="34" y="202" class="detail">{t('Settings: Use the dictionary + Speech hints', '设置：使用词典 + 识别热词')}</text>
          <text x="34" y="224" class="detail">{t('Dictionary page: Add term → Use this term ✓', '词典页：添加词条 → 勾「使用这个词条」')}</text>
          <path d="M324 154 H370" stroke="var(--muted)" stroke-width="2" marker-end="url(#dict-arrow)" data-hint-arrow />
          <rect x="384" y="66" width="316" height="176" rx="10" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 1 ? 2 : 1} data-speech-card />
          <text x="398" y="92" class="rowlabel" data-speech-line>{t('speech model', '语音模型')}</text>
          <text x="398" y="114" class="detail" data-speech-line>{t('hints = words to favour', '提示 = 让它偏向的词')}</text>
          {#if phase === 0}
            <text x="398" y="152" class="detail" data-speech-line>{t('waiting for hints', '等提示')}</text>
          {:else if phase === 1}
            <text x="398" y="144" class="mono strong" data-speech-line>1 · {VOXT_DICT_TERM}</text>
            <text x="398" y="166" class="mono strong" data-speech-line>2 · {VOXT_DICT_SECOND_TERM}</text>
            <text x="398" y="200" class="detail" data-speech-line>{t(`${VOXT_DICT_HINT_COUNT} hints · newest first · no aliases`, `${VOXT_DICT_HINT_COUNT} 条提示 · 最近改的在前 · 没有别名`)}</text>
          {:else}
            <text x="398" y="140" class="detail" data-speech-line>{t(`service with ${VOXT_DICT_HINT_SLOTS} slot = 1 hint spot (constructed)`, `只有 ${VOXT_DICT_HINT_SLOTS} 个槽位的服务 = 只放 1 条提示（构造例）`)}</text>
            <rect x="398" y="150" width="288" height="24" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="408" y="166" class="detail" data-hint-slot="1" data-speech-line>slot 1: {VOXT_DICT_TERM} ✓</text>
            <text x="408" y="194" class="detail" data-speech-line>{t(`dropped from the end: ${VOXT_DICT_SECOND_TERM}`, `从末尾删掉：${VOXT_DICT_SECOND_TERM}`)}</text>
            <text x="398" y="222" class="detail" data-speech-line>{t('newest-changed stay at the front', '最近改的留在前面')}</text>
          {/if}
          <rect x="20" y="254" width="680" height="106" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="278" class="rowlabel">{t('WHY HINTS HELP', '提示为什么有帮助')}</text>
          <text x="34" y="302" class="tag" style="fill: var(--fg)" data-why-line>{t('The sound is “call Priya”. Without a hint the speech model guesses a similar spelling: call Preeya.', '声音是 “call Priya”。没有提示时，语音模型会猜一个相近的拼法：写成 call Preeya。')}</text>
          <text x="34" y="326" class="tag" style="fill: var(--fg)" data-why-lean>{t('With Priya in the hint list, it leans toward Priya: the right name is more likely.', '提示里有 Priya，语音模型就会偏向 Priya：更可能写对。')}</text>
          <text x="34" y="346" class="detail">{t('favour = more likely to pick, not forced', '偏向 = 更可能选中，不是强迫')}</text>
          <rect x="20" y="370" width="680" height="54" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="34" y="394" class="tag strong" fill="var(--gen)">{t(`${VOXT_DICT_ALIAS} ✗ · an alias is not sent`, `${VOXT_DICT_ALIAS} ✗ · 别名不发`)}</text>
          <text x="34" y="414" class="tag">{t('Sending it would tell the speech model to favour the wrong spelling it already writes.', '把它发过去，等于让语音模型偏向它本来就会写错的那个拼法。')}</text>
        {/if}
        {#if phone}
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(`Voxt limits: Aliyun ${VOXT_ASR_ALIYUN_MAX_HOT_WORDS} terms · Doubao duplex ${VOXT_ASR_DOUBAO_DUPLEX_HINT_TOKENS} tokens`, `Voxt 上限：阿里云 ${VOXT_ASR_ALIYUN_MAX_HOT_WORDS} 个词条 · 豆包 duplex ${VOXT_ASR_DOUBAO_DUPLEX_HINT_TOKENS} 个 token`)}</text>
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('dict.Hints · asr.go: words to favour', 'dict.Hints · asr.go：让模型偏向的词')}</text>
        {:else}
          <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t(`Source: dict.Hints() · asr.go (hints are words to favour) · Voxt limits: Aliyun ${VOXT_ASR_ALIYUN_MAX_HOT_WORDS} terms, Doubao duplex ${VOXT_ASR_DOUBAO_DUPLEX_HINT_TOKENS} tokens`, `出处：dict.Hints() · asr.go（提示是让模型偏向的词）· Voxt 上限：阿里云 ${VOXT_ASR_ALIYUN_MAX_HOT_WORDS} 个词条、豆包 duplex ${VOXT_ASR_DOUBAO_DUPLEX_HINT_TOKENS} 个 token`)}</text>
        {/if}

      {:else if step === 3}
        <text x={phone ? 14 : 20} y={phone ? 16 : 22} class="tag strong">{t('2 OF 4 · ALIAS → TRANSCRIPT', '第 2/4 个 · 别名 → 文字稿')}</text>
        {#if phone}
          <text x="14" y="30" class="tag">{t('Only the alias word changes, before cleanup.', '只有别名那个词变了，在清理之前。')}</text>
          <g>
            <rect data-box="original" x="14" y="36" width="272" height="24" rx="6" fill="var(--gen-soft)" stroke={phase === 0 ? 'var(--accent)' : 'var(--gen)'} stroke-width={phase === 0 ? 2 : 1} />
            <text x="24" y="52" class="tag strong">{t('recognized original', '识别原句')}</text>
            <text x="276" y="52" text-anchor="end" class="tag strong" data-swap-original>call <tspan fill="var(--gen)">{VOXT_DICT_ALIAS}</tspan>.</text>
          </g>
          <g>
            <rect data-box="swap" x="14" y="63" width="272" height="24" rx="6" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2 : 1} />
            <text x="24" y="79" class="tag strong">{t('local swap · outside model', '本地替换 · 模型外')}</text>
            {#if phase >= 1}
              <text x="276" y="79" text-anchor="end" class="tag strong" data-swap-value><tspan fill="var(--gen)">{VOXT_DICT_ALIAS}</tspan> → <tspan fill="var(--accent)">{VOXT_DICT_TERM}</tspan></text>
            {:else}
              <text x="276" y="79" text-anchor="end" class="tag" data-swap-value>{t('waiting', '等待')}</text>
            {/if}
          </g>
          <g>
            <rect data-box="result" x="14" y="90" width="272" height="24" rx="6" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 2 : 1} />
            <text x="24" y="106" class="tag strong">{t('after the swap', '替换之后')}</text>
            {#if phase >= 2}
              <text x="276" y="106" text-anchor="end" class="tag strong" data-swap-result>call <tspan fill="var(--accent)">{VOXT_DICT_TERM}</tspan>.</text>
            {:else}
              <text x="276" y="106" text-anchor="end" class="tag" data-swap-result>{t('waiting', '等待')}</text>
            {/if}
          </g>
          <g>
            <rect data-box="cleanup" x="14" y="117" width="272" height="24" rx="6" fill={phase === 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 3 ? 2 : 1} />
            <text x="24" y="133" class="tag strong">{t('language-model cleanup', '语言模型清理')}</text>
            {#if phase >= 3}
              <text x="276" y="133" text-anchor="end" class="tag strong" data-swap-cleanup>{t('receives: call ', '收到：call ')}{VOXT_DICT_TERM}.</text>
            {:else}
              <text x="276" y="133" text-anchor="end" class="tag" data-swap-cleanup>{t('waiting', '等待')}</text>
            {/if}
          </g>
          <rect x="14" y="145" width="272" height="78" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="26" y="158" class="rowlabel">{t('matching rules', '匹配规则')}</text>
          <text x="26" y="172" class="tag">{VOXT_DICT_ALIAS}{t(': whole words, any case', '：整词，不分大小写')}</text>
          <text x="26" y="184" class="tag">{t('punctuation end: that side not checked', '标点端：那一端不查边界')}</text>
          <text x="26" y="196" class="tag">{t('Han / Hiragana / Katakana / Hangul: anywhere', '汉字/平假名/片假名/韩文：任意位置')}</text>
          <text x="26" y="208" class="tag">{t('same spot: the longest wins', '同一位置：最长的胜出')}</text>
          <text x="26" y="220" class="tag">{t('a correct term stays', '已经对的词条不动')}</text>
          <rect data-box="branch" x="14" y="227" width="272" height="64" rx="8" fill={phase >= 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 4 ? 2 : 1} />
          <text x="26" y="241" class="rowlabel">{t('MODEL OFF OR FAILING · THIS SENTENCE', '模型关掉或失败 · 这一句')}</text>
          {#if phase >= 4}
            <text x="26" y="257" class="tag strong" fill="var(--accent)" data-swap-branch>{t('final text: call ', '最终文字：call ')}{VOXT_DICT_TERM}.</text>
            <text x="26" y="273" class="tag" data-swap-branch>{t('not raw call Preeya. · swap ran first', '不是原句 call Preeya. · 替换先跑')}</text>
          {:else}
            <text x="26" y="257" class="tag" data-swap-branch>{t('cleanup skipped or fails', '清理被跳过或出错')}</text>
            <text x="26" y="273" class="tag" data-swap-branch>{t('what is the final text?', '最终文字是什么？')}</text>
          {/if}
        {:else}
          <text x="20" y="46" class="tag">{t('One sentence goes in; only the alias word changes. Swap runs before cleanup.', '一句话走进去，只把别名那个词换掉。替换在清理之前跑。')}</text>
          <g data-box="original">
            <rect x="20" y="62" width="150" height="82" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="32" y="82" class="rowlabel">{t('recognized original', '识别原句')}</text>
            <text x="32" y="110" class="tag strong" data-swap-original>call <tspan fill="var(--gen)">{VOXT_DICT_ALIAS}</tspan>.</text>
            <text x="32" y="131" class="detail">{t('from the speech model', '来自语音模型')}</text>
          </g>
          <path d="M172 103 H188" stroke="var(--muted)" stroke-width="2" marker-end="url(#dict-arrow)" />
          <g data-box="swap">
            <rect x="190" y="62" width="150" height="82" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="202" y="81" class="rowlabel">{t('local swap', '本地替换')}</text>
            <text x="202" y="96" class="detail">{t('outside the model', '模型之外')}</text>
            {#if phase >= 1}
              <text x="202" y="119" class="tag strong" data-swap-value><tspan fill="var(--gen)">{VOXT_DICT_ALIAS}</tspan> → <tspan fill="var(--accent)">{VOXT_DICT_TERM}</tspan></text>
            {:else}
              <text x="202" y="119" class="tag" data-swap-value>{t('waiting', '等待')}</text>
            {/if}
          </g>
          <path d="M342 103 H358" stroke="var(--muted)" stroke-width="2" marker-end="url(#dict-arrow)" />
          <g data-box="result">
            <rect x="360" y="62" width="150" height="82" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="372" y="80" class="rowlabel">{t('after the swap', '替换之后')}</text>
            {#if phase >= 2}
              <text x="372" y="104" class="tag strong" data-swap-result>call <tspan fill="var(--accent)">{VOXT_DICT_TERM}</tspan>.</text>
              <text x="372" y="121" class="detail">{t('only Preeya changed', '只换了 Preeya')}</text>
              <text x="372" y="137" class="detail">{t('call and . stay', 'call 和 . 不变')}</text>
            {:else}
              <text x="372" y="108" class="tag" data-swap-result>{t('waiting', '等待')}</text>
            {/if}
          </g>
          <path d="M512 103 H528" stroke="var(--muted)" stroke-width="2" marker-end="url(#dict-arrow)" />
          <g data-box="cleanup">
            <rect x="530" y="62" width="170" height="82" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="542" y="81" class="rowlabel">{t('language-model cleanup', '语言模型清理')}</text>
            {#if phase >= 3}
              <text x="542" y="110" class="tag strong" data-swap-cleanup>{t('receives: call ', '收到：call ')}{VOXT_DICT_TERM}.</text>
              <text x="542" y="131" class="detail">{t('gets the swapped text', '收到的是换好的文字')}</text>
            {:else}
              <text x="542" y="110" class="tag" data-swap-cleanup>{t('waiting', '等待')}</text>
            {/if}
          </g>
          <rect x="20" y="156" width="340" height="186" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="182" class="rowlabel">{t('matching rules', '匹配规则')}</text>
          <text x="34" y="212" class="tag">{VOXT_DICT_ALIAS}{t(': whole words, any case', '：整词，不分大小写')}</text>
          <text x="34" y="236" class="tag">{t('alias ends in punctuation: that end is not checked', '别名以标点结尾：那一端不查边界')}</text>
          <text x="34" y="260" class="tag">{t('Han / Hiragana / Katakana / Hangul: anywhere', '汉字/平假名/片假名/韩文：任意位置都能匹配')}</text>
          <text x="34" y="284" class="tag">{t('same spot: the longest wins', '同一位置有多个能匹配时，最长的胜出')}</text>
          <text x="34" y="308" class="tag">{t('a term already written stays', '已经写对的词条保持原样')}</text>
          <g data-box="branch">
            <rect x="376" y="156" width="324" height="186" rx="10" fill={phase >= 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} />
            <text x="390" y="182" class="rowlabel">{t('MODEL OFF OR FAILING · THIS SENTENCE', '模型关掉或失败 · 这一句')}</text>
            {#if phase >= 4}
              <text x="390" y="216" class="tag strong" fill="var(--accent)" data-swap-branch>{t('final text: call ', '最终文字：call ')}{VOXT_DICT_TERM}.</text>
              <text x="390" y="240" class="tag" data-swap-branch>{t('not the raw call Preeya.', '不是原来的 call Preeya.')}</text>
              <text x="390" y="264" class="tag" data-swap-branch>{t('the swap already ran before cleanup', '替换在清理之前已经跑完')}</text>
              <text x="390" y="286" class="detail" data-swap-branch>{t('this one sentence: the swapped text stays whole', '这一句：整句保持换好的文字')}</text>
            {:else}
              <text x="390" y="216" class="detail" data-swap-branch>{t('cleanup skipped or errors', '清理被跳过或出错')}</text>
              <text x="390" y="240" class="detail" data-swap-branch>{t('what is the final text?', '最终文字是什么？')}</text>
            {/if}
            <text x="390" y="304" class="detail">{t('run.go:301 spoken(raw) → :312 transcribe(text)', 'run.go:301 spoken(raw) → :312 transcribe(text)')}</text>
            <text x="390" y="322" class="detail">{t('cleanup.go:88 result := text', 'cleanup.go:88 result := text')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('dict.Replace · spoken() before transcribe() · run.go:301,312', 'dict.Replace · transcribe() 前的 spoken() · run.go:301,312') : t('Source: dict.Replace() · run.go:301 spoken(raw) → :312 transcribe(text) · cleanup.go:88 result := text', '出处：dict.Replace() · run.go:301 spoken(raw) → :312 transcribe(text) · cleanup.go:88 result := text')}</text>
      {:else if step === 4}
        <text x={phone ? 14 : 20} y={phone ? 16 : 20} class="tag strong">{t('3 OF 4 · GLOSSARY → MODEL MESSAGES', '第 3/4 个 · 术语表 → 模型消息')}</text>
        {#if phone}
          <text x="14" y="29" class="tag">{t('Cleanup uses it: write terms exactly as listed.', '清理用它：把术语按上面写法写对。')}</text>
          <rect x="14" y="34" width="272" height="98" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="47" class="rowlabel">≤ {glossaryUpTo} · {t('ALL TERMS → SYSTEM', '全部词条 → SYSTEM')}</text>
          <rect x="24" y="53" width="252" height="48" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="34" y="67" class="detail">{t('system · fixed rules', 'system · 固定规则')}</text>
          <text x="34" y="80" class="mono">- {VOXT_DICT_SECOND_TERM}</text>
          <text x="34" y="93" class="mono">- {VOXT_DICT_TERM} ({t('heard as', '可能被听成')}: {VOXT_DICT_ALIAS})</text>
          <text x="24" y="113" class="tag">{t(`user · this text: call ${VOXT_DICT_TERM}.`, `user · 这次文字：call ${VOXT_DICT_TERM}.`)}</text>
          <text x="24" y="126" class="tag">{t('Order: store A→Z (term, id), not newest first', '顺序：存储 A→Z（词条、id），不是最近改的')}</text>

          <rect x="14" y="138" width="272" height="128" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="151" class="rowlabel">&gt; {glossaryUpTo} · {t('NAMED → START OF USER', '点到的 → USER 开头')}</text>
          <text x="24" y="165" class="tag">{t(`n = ${glossaryUpTo}: all · n = ${glossaryAbove}: named · system: generic rule`, `n = ${glossaryUpTo}：全部 · n = ${glossaryAbove}：点到的 · system：通用规则`)}</text>
          <text x="24" y="184" class="tag strong" data-glossary-candidate={phase >= 1 ? VOXT_DICT_TERM : '—'}>{t(`A · input: call ${VOXT_DICT_TERM}. · candidate: `, `A · 输入：call ${VOXT_DICT_TERM}. · 候选：`)}<tspan class="mono">{phase >= 1 ? VOXT_DICT_TERM : '—'}</tspan></text>
          <rect x="24" y="194" width="252" height="50" rx="6" fill="var(--bg)" stroke="var(--line)" />
          <g data-glossary-block={phase >= 2 ? 'shown' : 'none'}>
          {#if phase >= 2}
            <text x="34" y="207" class="tag">{t('user · message: ', 'user · 消息：')}<tspan class="mono">&lt;glossary&gt;</tspan></text>
            <text x="34" y="221" class="mono">- {VOXT_DICT_TERM} ({t('heard as', '可能被听成')}: {VOXT_DICT_ALIAS})</text>
            <text x="34" y="235" class="tag">{t('</glossary> call Priya.', '</glossary> call Priya.')}</text>
          {:else}
            <text x="34" y="215" class="tag">{t('user · message: ', 'user · 消息：')}<tspan class="mono">call {VOXT_DICT_TERM}.</tspan></text>
            <text x="34" y="232" class="detail">{t('no glossary line yet', '还没有术语表行')}</text>
          {/if}
          </g>
          <text x="24" y="257" class="tag">{t('B · call Sam. → user: call Sam. (no glossary)', 'B · call Sam. → user：call Sam.（无术语表）')}</text>

          <text x="14" y="279" class="tag">{t(`cap ${VOXT_DICT_GLOSSARY_MAX_TERMS} lines, ${fmt(VOXT_DICT_GLOSSARY_MAX_BYTES)} B · `, `上限 ${VOXT_DICT_GLOSSARY_MAX_TERMS} 行、${fmt(VOXT_DICT_GLOSSARY_MAX_BYTES)} 字节 · `)}{fmt(capLine)}+1+{fmt(capLine)}={fmt(capKept)} {t('kept', '留')}</text>
          <text x="14" y="291" class="tag">{fmt(capKept)}+1+{fmt(capLine)}={fmt(capStop)} &gt; {fmt(VOXT_DICT_GLOSSARY_MAX_BYTES)} {t('stop', '停')}</text>
        {:else}
          <text x="20" y="42" class="tag">{t('Cleanup uses the glossary to write terms exactly; system = fixed rules, user = this dictation.', '清理用术语表把术语写对；system 是固定规则，user 是这次听写的文字。')}</text>
          <rect x="20" y="56" width="300" height="228" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="76" class="rowlabel">≤ {glossaryUpTo} · {t('ALL TERMS → SYSTEM', '全部词条 → SYSTEM')}</text>
          <rect x="34" y="84" width="272" height="104" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="48" y="102" class="detail">{t('system · fixed rules, same every dictation', 'system · 固定规则，每次听写都一样')}</text>
          <text x="48" y="122" class="mono">- {VOXT_DICT_SECOND_TERM}</text>
          <text x="48" y="140" class="mono">- {VOXT_DICT_TERM} ({t('heard as', '可能被听成')}: {VOXT_DICT_ALIAS})</text>
          <text x="48" y="160" class="tag">{t('cleanup reads it: write these terms exactly,', '清理读取它：把这些术语按原样写出，')}</text>
          <text x="48" y="176" class="tag">{t('even when the recognizer heard them differently.', '即使识别器把它们听成了别的写法。')}</text>
          <rect x="34" y="196" width="272" height="58" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="214" class="detail">{t('user · this dictation’s text', 'user · 这次听写的文字')}</text>
          <text x="48" y="238" class="tag">call {VOXT_DICT_TERM}.</text>
          <text x="34" y="270" class="tag">{t('Order: store A→Z (term, id), not newest first', '顺序：存储 A→Z（词条、id），不是最近改的')}</text>

          <rect x="20" y="292" width="300" height="110" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="312" class="rowlabel">{t('30-TERM BOUNDARY · WORKED', '30 条边界 · 代入例')}</text>
          <text x="34" y="332" class="tag">{t(`n = ${glossaryUpTo} distinct → all ${glossaryUpTo} candidates`, `n = ${glossaryUpTo} 个不同词条 → 全部 ${glossaryUpTo} 个候选`)}</text>
          <text x="34" y="350" class="tag">{t(`n = ${glossaryAbove} distinct → only named candidates`, `n = ${glossaryAbove} 个不同词条 → 只有点到的候选`)}</text>
          <text x="34" y="368" class="tag">{t('Text names “Priya” then “MOSS-Transcribe”;', '文字先提到“Priya”，再提到“MOSS-Transcribe”；')}</text>
          <text x="34" y="386" class="tag">{t('glossary still lists MOSS-Transcribe, then Priya.', '术语表仍先列 MOSS-Transcribe，再列 Priya。')}</text>

          <rect x="332" y="56" width="368" height="346" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="346" y="76" class="rowlabel">&gt; {glossaryUpTo} · {t('NAMED TERMS → START OF USER', '点到的词条 → USER 开头')}</text>
          <rect x="346" y="84" width="340" height="50" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="360" y="102" class="detail">{t('system · fixed rules, only the generic glossary rule', 'system · 固定规则，只留通用术语表规则')}</text>
          <text x="360" y="122" class="tag">{t('write <glossary> terms exactly; never output the block', '把 <glossary> 里的术语按原样写出；不要输出这个块')}</text>
          <text x="346" y="150" class="tag">{t('candidate = replaced text names the term or an alias', '候选 = 替换后的文字提到词条本身或某个别名')}</text>
          <text x="346" y="166" class="tag strong">{t(`A · input: call ${VOXT_DICT_TERM}. · names ${VOXT_DICT_TERM}`, `A · 输入：call ${VOXT_DICT_TERM}. · 点名 ${VOXT_DICT_TERM}`)}</text>
          <rect x="346" y="176" width="340" height="44" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="360" y="192" class="detail">{t('compose', '组装')}</text>
          <text x="360" y="211" class="tag" data-glossary-candidate={phase >= 1 ? VOXT_DICT_TERM : '—'}>{t('input: ', '输入：')}<tspan class="mono">call {VOXT_DICT_TERM}.</tspan> · {t('candidates: ', '候选：')}<tspan class="mono">{phase >= 1 ? VOXT_DICT_TERM : '—'}</tspan></text>
          <rect x="346" y="228" width="340" height="66" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="360" y="244" class="detail">{t('user · message · glossary first', 'user · 消息 · 术语表在前')}</text>
          <g data-glossary-block={phase >= 2 ? 'shown' : 'none'}>
          {#if phase >= 2}
            <text x="360" y="261" class="mono">&lt;glossary&gt;</text>
            <text x="360" y="275" class="detail">- {VOXT_DICT_TERM} ({t('heard as', '可能被听成')}: {VOXT_DICT_ALIAS})</text>
            <text x="360" y="289" class="tag">{t('</glossary> call Priya.', '</glossary> call Priya.')}</text>
          {:else}
            <text x="360" y="266" class="tag">call {VOXT_DICT_TERM}.</text>
            <text x="360" y="286" class="detail">{t('no glossary line yet', '还没有术语表行')}</text>
          {/if}
          </g>

          <text x="346" y="312" class="tag strong">{t('B · input: call Sam. · names no term', 'B · 输入：call Sam. · 没点到词条')}</text>
          <rect x="346" y="318" width="340" height="52" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="360" y="334" class="detail">{t('compose · candidates: none', '组装 · 候选：无')}</text>
          <text x="360" y="354" class="tag">{t('user · message: call Sam. (no glossary)', 'user · 消息：call Sam.（无术语表）')}</text>
          <text x="346" y="388" class="tag">{t('Matches keep store order (A→Z), not mention order', '匹配词保持存储顺序 A→Z，不按提到先后')}</text>

          <text x="20" y="428" class="tag">{t('Cleanup template: write these terms exactly, even when the recognizer heard them differently.', '清理提示：把这些术语按原样写出，即使识别器听成了别的写法。')}</text>
          <text x="20" y="446" class="tag">{t(`caps: ${VOXT_DICT_GLOSSARY_MAX_TERMS} lines, ${fmt(VOXT_DICT_GLOSSARY_MAX_BYTES)} UTF-8 bytes (line bytes + newlines) · constructed 3×${capLine} B`, `上限 ${VOXT_DICT_GLOSSARY_MAX_TERMS} 行、${fmt(VOXT_DICT_GLOSSARY_MAX_BYTES)} 个 UTF-8 字节（行字节 + 换行）· 构造例 3×${capLine} 字节`)}</text>
          <text x="20" y="466" class="tag">{t(`${fmt(capLine)} kept · ${fmt(capLine)} + 1 + ${fmt(capLine)} = ${fmt(capKept)} kept · ${fmt(capKept)} + 1 + ${fmt(capLine)} = ${fmt(capStop)} > ${fmt(VOXT_DICT_GLOSSARY_MAX_BYTES)} stop`, `${fmt(capLine)} 留 · ${fmt(capLine)} + 1 + ${fmt(capLine)} = ${fmt(capKept)} 留 · ${fmt(capKept)} + 1 + ${fmt(capLine)} = ${fmt(capStop)} > ${fmt(VOXT_DICT_GLOSSARY_MAX_BYTES)} 停`)}</text>
          <text x="20" y="486" class="tag">{t('Shapes cleanup only; never sent to speech model or local swap, and does not force the model.', '只影响清理输出；从不发给语音模型或本地替换，也不强迫模型照做。')}</text>
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('compose.Build · GlossaryAllUpTo 30', 'compose.Build · GlossaryAllUpTo 30') : t('Source: compose.Build · GlossaryAllUpTo 30 · templates/glossary.txt', '出处：compose.Build · GlossaryAllUpTo 30 · templates/glossary.txt')}</text>

      {:else if step === 5}
        <text x="20" y="22" class="tag strong">{t('4 OF 4 · DICTIONARY NOTES → SYSTEM', '第 4/4 个 · 全词典备注 → SYSTEM')}</text>
        <text x="20" y="46" class="tag">{t('separate from the row’s private note.', '和行内私有备注不是一回事。')}</text>
        {#if phone}
          <rect x="20" y="62" width="260" height="120" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="34" y="86" class="rowlabel">{t('dictionary-wide notes', '全词典备注')}</text>
          <text x="34" y="112" class="detail">settings.Dictionary.Notes</text>
          <text x="34" y="136" class="detail">{t(`e.g. “${VOXT_DICT_WIDE_NOTE_1}`, `例如 “文档里写全 MOSS-Transcribe；`)}</text>
          <text x="34" y="158" class="detail">{t(`${VOXT_DICT_WIDE_NOTE_2}”`, `不缩写成 MT。”`)}</text>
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
          <text x="20" y="552" class="tag">{t('row note (store.Term.Note):', '行内备注（store.Term.Note）：')}</text>
          <text x="20" y="574" class="tag">{t('stays on its row · private · never sent', '留在自己那一行 · 私有 · 从不发送')}</text>
        {:else}
          <rect x="20" y="72" width="240" height="140" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="34" y="98" class="rowlabel">{t('dictionary-wide notes', '全词典备注')}</text>
          <text x="34" y="126" class="detail">settings.Dictionary.Notes</text>
          <text x="34" y="152" class="detail">{t(`“${VOXT_DICT_WIDE_NOTE_1}`, `“文档里写全 MOSS-Transcribe；`)}</text>
          <text x="34" y="174" class="detail">{t(`${VOXT_DICT_WIDE_NOTE_2}”`, `不缩写成 MT。”`)}</text>
          <text x="34" y="198" class="detail">{t('shared Markdown · separate from row notes', '共享 Markdown · 不是行内备注')}</text>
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
          <text x="20" y="410" class="tag">{t('A row note (store.Term.Note) stays on its row, private, never sent.', '行内备注（store.Term.Note）留在自己那一行，私有，从不发送。')}</text>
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
            <text x="34" y="592" class="tag">• {t('dictionary notes (Step 6 Markdown)', '全词典备注（第 6 步 Markdown）')}</text>
            <text x="34" y="614" class="tag">• {t('speech: who, what · row notes stay in rows', '说话背景：谁、说什么 · 行内备注留在行里')}</text>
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
            <text x="34" y="448" class="tag">{t('dictionary notes (Step 6’s Markdown) · speech context: who speaks, about what · row notes stay in rows', '全词典备注（第 6 步的 Markdown）· 说话背景：谁在说、说什么 · 行内备注留在行里')}</text>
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
          <text x="40" y="122" class="tag strong">{VOXT_DICT_IMPORT_KNOWN_TERM} · {VOXT_DICT_IMPORT_ALIAS} · {t('row note:', '行内备注：')} {VOXT_DICT_IMPORT_NOTE}</text>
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
          <text x="34" y="452" class="detail">{t(`row note: ${VOXT_DICT_IMPORT_KNOWN_NOTE}`, `行内备注：${VOXT_DICT_IMPORT_KNOWN_NOTE}`)}{phase >= 2 ? t(' · kept', ' · 保留') : ''}</text>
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
            <text x="34" y="612" class="detail">{t('CSV keeps term, aliases, row note, enabled', 'CSV 保留词条、别名、行内备注、启用')}</text>
            <text x="34" y="628" class="detail">{t('text drops the row note; skips off rows', '文本丢行内备注；停用行跳过')}</text>
          {:else}
            <text x="34" y="612" class="detail">{t('a row note you wrote is never overwritten', '你写过的行内备注不会被覆盖')}</text>
          {/if}
          <text x="20" y="662" class="tag">{t('dictionary notes are separate, not in the file', '全词典备注是另一处设置，不在这份文件里')}</text>
        {:else}
          <rect x="20" y="66" width="320" height="316" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="34" y="92" class="rowlabel">{t('the file you import', '你导入的文件')}</text>
          <text x="34" y="114" class="detail">{t('rows: term · aliases · row note', '每行：词条 · 别名 · 行内备注')}</text>
          <rect x="28" y="126" width="304" height="60" rx="7" fill="var(--faint)" />
          <text x="40" y="152" class="tag strong">{VOXT_DICT_IMPORT_KNOWN_TERM} · {VOXT_DICT_IMPORT_ALIAS} · {t('row note:', '行内备注：')} {VOXT_DICT_IMPORT_NOTE}</text>
          <text x="40" y="174" class="detail">{phase >= 2 ? t('known term · alias added; its row note is ignored', '老词条 · 补上别名；文件行内备注被忽略') : phase >= 1 ? t('known term · matched; file row note ignored', '老词条 · 对上了；文件行内备注忽略') : t('a known term with a new alias and a row note', '一个老词条带着新别名和行内备注')}</text>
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
          <text x="374" y="168" class="detail">{t(`row note: ${VOXT_DICT_IMPORT_KNOWN_NOTE}`, `行内备注：${VOXT_DICT_IMPORT_KNOWN_NOTE}`)}{phase >= 2 ? t(' · kept', ' · 保留') : ''}</text>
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
          <text x="34" y="448" class="detail">{phase >= 4 ? t('CSV keeps term, aliases, row note, enabled; text drops the row note; dictionary notes never imported', 'CSV 保留词条、别名、行内备注、启用；文本丢行内备注；全词典备注不导入') : t('a row note you wrote is never overwritten', '你写过的行内备注永远不会被覆盖')}</text>
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('dict.Import() · Merge() keeps a row note', 'dict.Import() · Merge() 保留行内备注') : t('Source: dict.Import() · Merge() fills a gap and keeps an existing row note; dictionary notes are not imported', '出处：dict.Import() · Merge() 补缺口、保留已有行内备注；全词典备注不导入')}</text>

      {:else if step === 8}
        <text x={phone ? 14 : 20} y={phone ? 11 : 22} class="tag strong">{t('A WORD YOU FIXED BY HAND', '你手动改对的一个词')}</text>
        {#if phone}
          <rect data-field-before x="14" y="17" width="272" height="22" rx="7" fill="var(--faint)" stroke="var(--line)" />
          <text x="22" y="32" class="tag strong">{t('other app (constructed):', '别的应用（构造例）：')} call <tspan fill="var(--gen)">{VOXT_DICT_ALIAS}</tspan>. →{#if phase >= 1}{' '}call <tspan fill="var(--accent)" font-weight="600">{VOXT_LEARN_SUGGESTED_TERM}</tspan>.{:else}{' '}<tspan fill="var(--muted)">{t('waiting', '等你改')}</tspan>{/if}</text>
          <rect data-watcher x="14" y="41" width="272" height="42" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="22" y="53" class="tag">{t(`watcher: that app's field · up to ${VOXT_LEARN_WATCH_SECONDS} s`, `观察器：看那个应用的输入框 · 最多 ${VOXT_LEARN_WATCH_SECONDS} 秒`)}</text>
          <text x="22" y="66" class="tag">{t(`${learnFirstReadSec} s first, then ${learnPollSec} s · ±${VOXT_LEARN_READ_PAD} UTF-16 units`, `头一次 ${learnFirstReadSec} 秒，之后 ${learnPollSec} 秒 · ±${VOXT_LEARN_READ_PAD} 个 UTF-16 单位`)}</text>
          <text x="22" y="79" class="tag">{t('no model · field text not saved or sent', '不用模型 · 输入框文字不保存、不发送')}</text>
          <rect data-rules x="14" y="85" width="272" height="81" rx="7" fill="var(--bg)" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 2 : 1} />
          <text x="22" y="97" class="tag strong">{t(`rule: edits ÷ whole pasted text ≤ ${VOXT_LEARN_MAX_EDIT_PERCENT}% · no model`, `规则：改动次数 ÷ 整段粘贴字数 ≤ ${VOXT_LEARN_MAX_EDIT_PERCENT}% · 不用模型`)}</text>
          {#if phase >= 2}
            <text x="22" y="110" class="tag">{t(`accepted (constructed): ${VOXT_LEARN_EXAMPLE_PASTE} → ${VOXT_LEARN_EXAMPLE_FIXED}`, `接受（构造例）：${VOXT_LEARN_EXAMPLE_PASTE} → ${VOXT_LEARN_EXAMPLE_FIXED}`)}</text>
            <text x="22" y="123" class="tag" data-rule-keep>{t(`${VOXT_LEARN_EXAMPLE_PASTE_CHARS} pasted chars, ${VOXT_LEARN_EXAMPLE_EDITS} edits → ${VOXT_LEARN_EXAMPLE_EDITS} ÷ ${VOXT_LEARN_EXAMPLE_PASTE_CHARS} ≈ ${VOXT_LEARN_EXAMPLE_PERCENT}% ✓ kept`, `${VOXT_LEARN_EXAMPLE_PASTE_CHARS} 个粘贴字符、${VOXT_LEARN_EXAMPLE_EDITS} 次改动 → ${VOXT_LEARN_EXAMPLE_EDITS} ÷ ${VOXT_LEARN_EXAMPLE_PASTE_CHARS} ≈ ${VOXT_LEARN_EXAMPLE_PERCENT}% ✓ 留下`)}</text>
            <text x="22" y="136" class="tag">{t(`rejected (constructed): ${VOXT_LEARN_REJECT_PASTE} → ${VOXT_LEARN_REJECT_FINAL}`, `拒绝（构造例）：${VOXT_LEARN_REJECT_PASTE} → ${VOXT_LEARN_REJECT_FINAL}`)}</text>
            <text x="22" y="149" class="tag" data-rule-reject>{t(`${VOXT_LEARN_REJECT_PASTE_CHARS} pasted chars, ${VOXT_LEARN_REJECT_EDITS} edits → ${VOXT_LEARN_REJECT_EDITS} ÷ ${VOXT_LEARN_REJECT_PASTE_CHARS} = ${VOXT_LEARN_REJECT_PERCENT}% ✗ dropped`, `${VOXT_LEARN_REJECT_PASTE_CHARS} 个粘贴字符、${VOXT_LEARN_REJECT_EDITS} 次改动 → ${VOXT_LEARN_REJECT_EDITS} ÷ ${VOXT_LEARN_REJECT_PASTE_CHARS} = ${VOXT_LEARN_REJECT_PERCENT}% ✗ 丢掉`)}</text>
          {:else}
            <text x="22" y="110" class="tag" fill="var(--muted)">{t('waiting for your fix', '等你改')}</text>
          {/if}
          <text x="22" y="162" class="tag">{t('one term ≤ 4 words · numbers skipped', '一个整词条 ≤ 4 个词 · 数字跳过')}</text>
          {#if phase <= 2}
            <rect data-suggestion x="14" y="169" width="272" height="56" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="22" y="182" class="tag strong">{t('suggestion · dict:suggestions', '建议 · dict:suggestions')}</text>
            <text x="22" y="202" class="tag" fill="var(--muted)">{t('nothing yet', '还没有')}</text>
          {:else if phase === 3}
            <rect data-suggestion x="14" y="169" width="272" height="64" rx="8" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
            <text x="22" y="182" class="rowlabel">{t('saved suggestion · dict:suggestions', '已存建议 · dict:suggestions')}</text>
            <text x="22" y="197" class="tag strong"><tspan fill="var(--accent)">{VOXT_LEARN_SUGGESTED_TERM}</tspan> · {t('heard as: ', '听成：')}{VOXT_LEARN_SUGGESTED_HEARD} · {t('from your correction', '来自你的改正')}</text>
            <rect x="22" y="201" width="78" height="15" rx="5" fill="var(--bg)" stroke="var(--line)" />
            <text x="61" y="212" text-anchor="middle" class="tag">{t('Add', '添加')}</text>
            <rect x="106" y="201" width="84" height="15" rx="5" fill="var(--bg)" stroke="var(--line)" />
            <text x="148" y="212" text-anchor="middle" class="tag">{t('Edit…', '编辑…')}</text>
            <rect x="196" y="201" width="80" height="15" rx="5" fill="var(--bg)" stroke="var(--line)" />
            <text x="236" y="212" text-anchor="middle" class="tag">{t('Ignore', '忽略')}</text>
            <text x="22" y="228" class="tag" fill="var(--muted)">{t('no dictionary row until Add or Save', '点「添加」或保存前不写词典行')}</text>
          {:else}
            <text x="22" y="177" class="tag strong" data-choose-label>{t('alternatives · pick one · own suggestion copy per branch', '两个选择 · 选一个 · 各用自己的建议副本')}</text>
            <g data-branch="add">
              <rect data-add-card x="14" y="183" width="272" height="44" rx="7" fill="var(--bg)" stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 4 ? 2 : 1} />
              <text x="22" y="195" class="tag strong">{t('ADD branch · own suggestion: Priya → removed', '「添加」分支 · 自己那份建议 Priya → 移除')}</text>
              <text x="22" y="208" class="tag">{t(`click Add → row: ${VOXT_LEARN_SUGGESTED_TERM} · enabled ✓`, `点「添加」→ 行：${VOXT_LEARN_SUGGESTED_TERM} · 启用 ✓`)}</text>
              <text x="22" y="221" class="tag" data-add-row>{t('aliases — · note — · no dialog', '别名 — · 备注 — · 不开对话框')}</text>
            </g>
            <g data-branch="edit">
              <rect data-edit-card x="14" y="229" width="272" height="56" rx="7" fill="var(--bg)" stroke={phase === 5 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 5 ? 2 : 1} />
              {#if phase >= 5}
                <text x="22" y="241" class="tag strong">{t('EDIT… branch · own suggestion: Priya → removed', '「编辑…」分支 · 自己那份建议 Priya → 移除')}</text>
                <text x="22" y="254" class="tag" data-edit-start>{t(`dialog: ${VOXT_LEARN_SUGGESTED_TERM} · enabled ✓ · aliases — · note —`, `对话框：${VOXT_LEARN_SUGGESTED_TERM} · 启用 ✓ · 别名 — · 备注 —`)}</text>
                <text x="22" y="267" class="tag">{t(`you change: alias ${VOXT_DICT_ALIAS} · note ${VOXT_DICT_ROW_NOTE}`, `你改：别名 ${VOXT_DICT_ALIAS} · 备注 在设计团队里`)}</text>
                <text x="22" y="280" class="tag strong" data-edit-row>{t(`saved row: ${VOXT_LEARN_SUGGESTED_TERM} · ${VOXT_DICT_ALIAS} · ${VOXT_DICT_ROW_NOTE} · ✓`, `存下这一行：${VOXT_LEARN_SUGGESTED_TERM} · ${VOXT_DICT_ALIAS} · 在设计团队里 · ✓`)}</text>
              {:else}
                <text x="22" y="241" class="tag strong">{t('EDIT… branch · own suggestion: Priya', '「编辑…」分支 · 自己那份建议 Priya')}</text>
                <text x="22" y="254" class="tag" fill="var(--muted)">{t('pick Edit… instead → opens its dialog', '改点「编辑…」→ 打开它的对话框')}</text>
              {/if}
            </g>
          {/if}
        {:else}
          <text x="20" y="44" class="tag">{t("You paste into another app's text field, then fix one word there. Voxt can remember it.", '你把识别结果粘贴进别的应用的输入框，在那里改对一个词。Voxt 可以记住它。')}</text>
          <text x="20" y="74" class="rowlabel">{t("the other app's text field", '别的应用的输入框')}</text>
          <rect data-field-before x="20" y="82" width="212" height="46" rx="8" fill="var(--faint)" stroke="var(--line)" />
          <text x="32" y="98" class="tag">{t('before you fix', '你改之前')}</text>
          <text x="32" y="116" class="tag strong">call <tspan fill="var(--gen)">{VOXT_DICT_ALIAS}</tspan>.</text>
          <rect data-field-after x="20" y="136" width="212" height="46" rx="8" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="32" y="152" class="tag">{t('after you fix', '你改之后')}</text>
          {#if phase >= 1}
            <text x="32" y="170" class="tag strong">call <tspan fill="var(--accent)" font-weight="600">{VOXT_LEARN_SUGGESTED_TERM}</tspan>.</text>
          {:else}
            <text x="32" y="170" class="tag" fill="var(--muted)">{t('waiting for your fix', '等你改')}</text>
          {/if}
          <rect data-watcher x="20" y="192" width="212" height="118" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="32" y="212" class="rowlabel">{t('watcher', '观察器')}</text>
          <text x="32" y="232" class="tag">{t("watches the other app's field", '读别的应用的那个输入框')}</text>
          <text x="32" y="250" class="tag">{t(`up to ${VOXT_LEARN_WATCH_SECONDS} s · first read ${learnFirstReadSec} s`, `最多 ${VOXT_LEARN_WATCH_SECONDS} 秒 · 头一次 ${learnFirstReadSec} 秒`)}</text>
          <text x="32" y="268" class="tag">{t(`then every ${learnPollSec} s after that`, `之后每 ${learnPollSec} 秒读一次`)}</text>
          <text x="32" y="286" class="tag">{t(`reads ±${VOXT_LEARN_READ_PAD} UTF-16 units each side`, `读插入点前后各 ${VOXT_LEARN_READ_PAD} 个 UTF-16 单位`)}</text>
          <text x="32" y="304" class="tag">{t('field text not saved or sent', '输入框文字不保存、不发送')}</text>
          <rect data-rules x="244" y="58" width="228" height="252" rx="8" fill="var(--bg)" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 2 : 1} />
          <text x="256" y="80" class="rowlabel">{t('local rules, no model', '本地规则，不用模型')}</text>
          <text x="256" y="102" class="tag">{t('constructed examples', '构造例')}</text>
          <text x="256" y="124" class="tag strong">{t(`edits ÷ whole pasted text ≤ ${VOXT_LEARN_MAX_EDIT_PERCENT}%`, `改动次数 ÷ 整段粘贴字数 ≤ ${VOXT_LEARN_MAX_EDIT_PERCENT}%`)}</text>
          {#if phase >= 2}
            <text x="256" y="148" class="tag">{t('accepted (this fix, constructed)', '接受（这次修改，构造例）')}</text>
            <text x="256" y="168" class="tag">{t(`${VOXT_LEARN_EXAMPLE_PASTE} → ${VOXT_LEARN_EXAMPLE_FIXED} · ${VOXT_LEARN_EXAMPLE_PASTE_CHARS} chars`, `${VOXT_LEARN_EXAMPLE_PASTE} → ${VOXT_LEARN_EXAMPLE_FIXED} · ${VOXT_LEARN_EXAMPLE_PASTE_CHARS} 字符`)}</text>
            <text x="256" y="188" class="tag" data-rule-keep>{t(`${VOXT_LEARN_EXAMPLE_EDITS} edits: ${VOXT_LEARN_EXAMPLE_EDITS} ÷ ${VOXT_LEARN_EXAMPLE_PASTE_CHARS} ≈ ${VOXT_LEARN_EXAMPLE_PERCENT}% ≤ ${VOXT_LEARN_MAX_EDIT_PERCENT}% ✓ kept`, `${VOXT_LEARN_EXAMPLE_EDITS} 次改动：${VOXT_LEARN_EXAMPLE_EDITS} ÷ ${VOXT_LEARN_EXAMPLE_PASTE_CHARS} ≈ ${VOXT_LEARN_EXAMPLE_PERCENT}% ≤ ${VOXT_LEARN_MAX_EDIT_PERCENT}% ✓ 留下`)}</text>
            <text x="256" y="214" class="tag">{t(`rejected (constructed): ${VOXT_LEARN_REJECT_PASTE} → ${VOXT_LEARN_REJECT_FINAL}`, `拒绝（构造例）：${VOXT_LEARN_REJECT_PASTE} → ${VOXT_LEARN_REJECT_FINAL}`)}</text>
            <text x="256" y="234" class="tag" data-rule-reject>{t(`${VOXT_LEARN_REJECT_PASTE_CHARS} chars, ${VOXT_LEARN_REJECT_EDITS} edits → ${VOXT_LEARN_REJECT_EDITS} ÷ ${VOXT_LEARN_REJECT_PASTE_CHARS} = ${VOXT_LEARN_REJECT_PERCENT}% ✗ dropped`, `${VOXT_LEARN_REJECT_PASTE_CHARS} 字符、${VOXT_LEARN_REJECT_EDITS} 次改动 → ${VOXT_LEARN_REJECT_EDITS} ÷ ${VOXT_LEARN_REJECT_PASTE_CHARS} = ${VOXT_LEARN_REJECT_PERCENT}% ✗ 丢掉`)}</text>
          {:else}
            <text x="256" y="188" class="tag" fill="var(--muted)">{t('waiting for your fix', '等你改')}</text>
          {/if}
          <text x="256" y="258" class="tag">{t('one term ≤ 4 words · numbers skipped', '一个整词条 ≤ 4 个词 · 数字跳过')}</text>
          {#if phase <= 2}
            <rect data-suggestion x="484" y="58" width="216" height="252" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="496" y="80" class="tag strong">{t('suggestion · dict:suggestions', '建议 · dict:suggestions')}</text>
            <text x="496" y="106" class="detail" fill="var(--muted)">{t('nothing yet', '还没有')}</text>
          {:else if phase === 3}
            <rect data-suggestion x="484" y="58" width="216" height="252" rx="8" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
            <text x="496" y="80" class="tag strong">{t('saved suggestion · dict:suggestions', '已存建议 · dict:suggestions')}</text>
            <text x="496" y="108" class="tag strong" fill="var(--accent)">{VOXT_LEARN_SUGGESTED_TERM}</text>
            <text x="496" y="130" class="detail">{t('heard as: ', '听成：')}{VOXT_LEARN_SUGGESTED_HEARD}</text>
            <text x="496" y="152" class="detail">{t('from your correction', '来自你的改正')}</text>
            <rect x="496" y="166" width="58" height="24" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="525" y="182" text-anchor="middle" class="tag">{t('Add', '添加')}</text>
            <rect x="560" y="166" width="64" height="24" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="592" y="182" text-anchor="middle" class="tag">{t('Edit…', '编辑…')}</text>
            <rect x="630" y="166" width="58" height="24" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="659" y="182" text-anchor="middle" class="tag">{t('Ignore', '忽略')}</text>
            <text x="496" y="218" class="tag" fill="var(--muted)">{t('no dictionary row until Add or Save', '点「添加」或保存前不写词典行')}</text>
            <text x="496" y="240" class="detail">{t('two branches below copy it separately', '下面两个分支各留一份')}</text>
          {:else}
            <rect data-suggestion x="484" y="58" width="216" height="252" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="496" y="80" class="tag strong">{t('start · one saved suggestion', '起点 · 一条已存建议')}</text>
            <text x="496" y="108" class="tag strong">{t('dict:suggestions: Priya', 'dict:suggestions：Priya')}</text>
            <text x="496" y="132" class="detail">{t('heard as: Preeya', '听成：Preeya')}</text>
            <text x="496" y="154" class="detail">{t('field text not saved or sent', '输入框文字不保存、不发送')}</text>
            <text x="496" y="184" class="tag" fill="var(--muted)">{t('each branch below uses its own copy', '下面每个分支用自己那份副本')}</text>
          {/if}
          {#if phase >= 4}
            <text x="20" y="326" class="tag strong" data-choose-label>{t('two alternatives · pick one branch · each starts from its own copy of the saved suggestion', '两个选择 · 选一个分支 · 每个分支从自己那份已存建议开始')}</text>
            <g data-branch="add">
              <rect data-add-card x="20" y="336" width="330" height="128" rx="10" fill="var(--bg)" stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 4 ? 2 : 1} />
              <text x="34" y="358" class="tag strong">{t('ADD branch · own suggestion copy: Priya', '「添加」分支 · 自己那份建议副本：Priya')}</text>
              <text x="34" y="380" class="tag">{t('click Add → this branch\'s suggestion removed', '点「添加」→ 这个分支的建议移除')}</text>
              <rect x="34" y="392" width="302" height="48" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="46" y="412" class="tag strong">{t(`row written: ${VOXT_LEARN_SUGGESTED_TERM} · enabled ✓`, `写下一行：${VOXT_LEARN_SUGGESTED_TERM} · 启用 ✓`)}</text>
              <text x="46" y="432" class="tag" data-add-row>{t('aliases — · row note —', '别名 — · 行内备注 —')}</text>
              <text x="34" y="454" class="detail">{t('no dialog · one dictionary row for this branch', '不开对话框 · 只给这个分支写一行')}</text>
            </g>
            <g data-branch="edit">
              <rect data-edit-card x="370" y="336" width="330" height="128" rx="10" fill="var(--bg)" stroke={phase === 5 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 5 ? 2 : 1} />
              {#if phase >= 5}
                <text x="384" y="358" class="tag strong">{t('EDIT… branch · own suggestion copy: Priya', '「编辑…」分支 · 自己那份建议副本：Priya')}</text>
                <text x="384" y="380" class="tag" data-edit-start>{t(`click Edit… → dialog: ${VOXT_LEARN_SUGGESTED_TERM} · enabled ✓ · no alias, no note`, `点「编辑…」→ 对话框：${VOXT_LEARN_SUGGESTED_TERM} · 启用 ✓ · 无别名、无备注`)}</text>
                <text x="384" y="400" class="tag">{t(`you change: alias ${VOXT_DICT_ALIAS} · note ${VOXT_DICT_ROW_NOTE}`, `你改：别名 ${VOXT_DICT_ALIAS} · 备注 在设计团队里`)}</text>
                <text x="384" y="420" class="tag strong" data-edit-row>{t(`row written: ${VOXT_LEARN_SUGGESTED_TERM} · alias ${VOXT_DICT_ALIAS} · note ${VOXT_DICT_ROW_NOTE} · ✓`, `写下一行：${VOXT_LEARN_SUGGESTED_TERM} · 别名 ${VOXT_DICT_ALIAS} · 备注 在设计团队里 · ✓`)}</text>
                <text x="384" y="442" class="detail">{t('this branch\'s suggestion removed · same accept path', '这个分支的建议移除 · 同一条接受路径')}</text>
              {:else}
                <text x="384" y="358" class="tag strong">{t('EDIT… branch · own suggestion copy: Priya', '「编辑…」分支 · 自己那份建议副本：Priya')}</text>
                <text x="384" y="380" class="tag" fill="var(--muted)">{t('pick Edit… instead → opens its dialog for its own copy', '改选「编辑…」→ 用它的副本打开对话框')}</text>
              {/if}
            </g>
          {/if}
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('saved in dict:suggestions; row only on Add/Save', '存进 dict:suggestions；只在添加或保存时写行') : t('Source: internal/learn/watch.go, propose.go, learn.go, book.go · suggestion saved before a button; row only on Add or Save', '出处：internal/learn/watch.go、propose.go、learn.go、book.go · 建议先存；只在添加或保存时写行')}</text>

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
        <rect class="motion-focus" class:instant={step === 4 || step === 8} x={focus.x - 4} y={focus.y - 4} width={focus.w + 8} height={focus.h + 8} rx="10" fill="none" stroke="var(--eos)" stroke-width="3" />
      {/if}
      <LoopProgress ms={lapMs} {lap} x={phone ? 236 : 640} y={phone ? (step === 2 ? 8 : H - 30) : 20} />
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .detail { font-size: 11px; fill: var(--fg); }
  .motion-focus { pointer-events: none; transition: x 240ms, y 240ms, width 240ms, height 240ms; }
  .motion-focus.instant { transition: none; }
</style>
