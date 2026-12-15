<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_BOX_MAX_IMAGES,
    VOXT_SELECTION_SETTLE_MS,
    VOXT_SELECTION_POLL_MS,
    VOXT_SELECTION_MODIFIER_WAIT_MS,
    VOXT_SELECTION_COPY_MS,
    VOXT_REWRITE_COPY_MS,
    VOXT_SELECTION_RETRY_MS,
    VOXT_DRAFT_EVERY_MS,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Rewrite starts from text on the screen. Translate can use that text or your voice; both use the connection from Chapter 5.',
    captionZh: '改写从屏幕上的文字出发。翻译也能用这段文字或你的声音；两者都用第 5 章的连接。',
  }, {
    caption: 'If the Accessibility read returns usable text, Voxt uses it. An empty or unusable read is copied with ⌘C only when the app allows it.',
    captionZh: '辅助功能读回能用的文字，就直接用它。读不到能用的文字时，只有 app 允许才用 ⌘C 复制。',
  }, {
    caption: 'The shortcut starts the microphone and opens the card together. The selection lands as a block; type more, paste up to 4 pictures.',
    captionZh: '快捷键同时启动麦克风、打开卡片。选中的文字落成一个块；你可以再打字，最多再贴 4 张图。',
  }, {
    caption: 'One request carries the parts in a fixed order: selection, typed text, spoken instruction.',
    captionZh: '一个请求按固定顺序装三部分：选中文字、补打的字、指令。',
  }, {
    caption: 'Nothing typed or spoken sends nothing, including selection only or an earlier turn only. Otherwise plain; typed-only or spoke-only with no selection and no earlier turn is titled.',
    captionZh: '没补打也没说话就不发，包括只有选区或只有上一轮。其余纯文本；只补打或只说话、没选区、第一轮才带标题。',
  }, {
    caption: 'Translate walks the same route with a language as the instruction. An answer that looks untranslated is asked again, more firmly.',
    captionZh: '翻译走同一条路，指令换成目标语言。看着没译的答案，会更坚决地再问一次。',
  }];
  type AriaVariant = { en: string; zh: string };
  const ariaLabels: (AriaVariant & { phone?: AriaVariant })[] = [{
    en: 'The picture builds in order: a left panel sums up the Transcribe route, voice to text at the cursor. A right panel appears with the Rewrite and Translate route, selected text to an answer card and back into the app. A shared box below says both routes use one language-model connection, its line changing as it draws in to say both routes send here and then that Rewrite and Translate both use it, two pills say what Rewrite and Translate each do, and two lines list the chapter\'s six steps with the question how Voxt gets the text you point at. A note says Translate can also start from your voice.',
    zh: '画面按顺序形成：左侧面板回顾 Transcribe 路线，从声音到光标处的文字。右侧面板出现，是改写和翻译的路线：选中的文字到答案卡再回到 app。下方一个共用的框说两条路用同一个语言模型连接，框里的字随箭头长起来，先说两条路都送进来、再说改写和翻译都用它，两个小牌分别说改写和翻译做什么，最后两行列出本章六步和 Voxt 怎样拿到你指着的文字这个问题。右侧还补一句：翻译也能直接从你的声音出发。',
    phone: {
      en: 'The picture builds in order: a top panel sums up the Transcribe route, voice to text at the cursor. A second panel below it appears with the Rewrite and Translate route, selected text to an answer card and back into the app. A shared box below says both routes use one language-model connection, its text changing as it draws in, then two more boxes say what Rewrite and Translate each do, and two lines list the chapter\'s six steps with the question how Voxt gets the text you point at. A note says Translate can also start from your voice.',
      zh: '画面按顺序形成：上方一个面板回顾 Transcribe 路线，从声音到光标处的文字。下方一个面板出现，是改写和翻译的路线：选中的文字到答案卡再回到 app。再下面一个共用的框说两条路用同一个语言模型连接，框里的字随箭头长起来，接着两个框分别说改写和翻译做什么，最后两行列出本章六步和 Voxt 怎样拿到你指着的文字这个问题。面板上还补一句：翻译也能直接从你的声音出发。',
    },
  }, {
    en: 'Two independent examples sit side by side. Case A, an app window holds a selected sentence and the Accessibility read returns it, so Voxt uses that text; this selection read uses no command-C and changes nothing on the clipboard. Case B, an empty or unusable Accessibility read: blank, all spaces, one U+FFFC picture marker, or no text at all. When this app allows command-C, Case B copies; a genuine editable caret, or an app with copying off, returns none. The copy runs in four beats, held shortcut keys lift within 800 milliseconds, the clipboard is snapshotted, command-C waits 300 milliseconds for a change, the text is read and the snapshot put back; a clipboard line reports each value, ending with the old text restored with a check. A strip says a fresh command-A selection can lag, waited out with 600 milliseconds while checking every 60. Two lines add the retry every 100 milliseconds while the keys stay down and the 1,500-millisecond copy budget for a long selection.',
    zh: '两个独立的例子左右并排。例子 A，一个 app 窗口里有一句选中的话，辅助功能读取拿回它，所以 Voxt 直接用这段文字；这次读取不按 ⌘C，也不改剪贴板。例子 B，是一次空的或不能用的辅助功能读取：全空白、全空格、一个 U+FFFC 图片记号，或者干脆没有文字。app 允许 ⌘C 时例子 B 才复制；真正的可编辑光标、或 app 关掉复制时，直接返回 none。复制分四拍：按着的快捷键最多 800 毫秒内松开，给剪贴板拍照，⌘C 最多等 300 毫秒的变化，读出文字并把照片放回；一条剪贴板行写出每一拍装的值，最后把最初那段放回并打勾。一条带子说刚按的 ⌘A 选区可能慢半拍，等 600 毫秒、每 60 毫秒看一次。最后两行补充键还按着时每 100 毫秒重读，以及长选区 1,500 毫秒的复制预算。',
    phone: {
      en: 'Two independent examples stack. Case A, an app window with a selected sentence: the Accessibility read returns it, so Voxt uses that text; this selection read uses no command-C and changes nothing on the clipboard. Case B, an empty or unusable Accessibility read: blank, all spaces, one U+FFFC picture marker, or no text at all. When this app allows command-C, Case B copies; a genuine editable caret, or an app with copying off, returns none. The copy runs in four beats, held shortcut keys lift within 800 milliseconds, the clipboard is snapshotted, command-C waits 300 milliseconds for a change, the text is read and the snapshot put back; a clipboard line reports the value at each beat, ending with the old text restored. A strip adds the 600-millisecond settle, checking every 60, because a fresh command-A selection can lag. Two lines add the retry while the keys stay down and the long-selection copy budget.',
      zh: '两个独立的例子上下排开。例子 A，app 窗口里有一句选中的话，辅助功能读回它，所以 Voxt 直接用这段文字；这次读取不按 ⌘C，也不改剪贴板。例子 B，是一次空的或不能用的辅助功能读取：全空白、全空格、一个 U+FFFC 图片记号，或者干脆没有文字。app 允许 ⌘C 时例子 B 才复制；真正的可编辑光标、或 app 关掉复制时，直接返回 none。复制分四拍：键最多 800 毫秒内松开、给剪贴板拍照、⌘C 等 300 毫秒变化、读出并把照片放回；剪贴板行写出每一拍的值，最后把最初那段放回。一条带子补充 600 毫秒稳定期、每 60 毫秒看一次，因为刚按的 ⌘A 可能慢半拍。最后两行补充键还按着时的重读与长选区复制预算。',
    },
  }, {
    en: 'The picture builds in order: a pill for the Rewrite shortcut, a box saying the microphone starts, and a card panel. The selection lands in the card as a block, a typed line grows from add to add the time and a row of up to four picture slots appears, a send strip says the shortcut again or Enter sends and Esc closes without sending, and a failure strip says a failed send comes back with everything kept and Enter sends again.',
    zh: '画面按顺序形成：一个改写快捷键的牌子、一个写着麦克风启动的框和一个卡片面板。选中的文字落成卡片里的一个块，补打的那行字从 add 长成 add the time，出现一排最多四张图的格子，发送条说再按快捷键或回车发送、Esc 不发送就关闭，失败条说发送失败会带着错误回来、所有内容保留、回车再发。',
  }, {
    en: 'The picture builds in order: three tagged blocks, selected text, typed text and the spoken instruction, merge into one request box whose second line changes from to the language model to selection + typed to selection + typed + instruction and finally to sent in that order. A formula line fixes the order, two strips give the typed-text cases (when nothing is selected, typed text with speech is the source; typed text alone becomes the instruction) and the speech-alone request; with no speech and no typed text, nothing is sent, because the request would have no instruction. Two lines say the card\'s latest text and pictures are read at send and win over the clipboard picture.',
    zh: '画面按顺序形成：三个带标签的块——选中的文字、补打的字和口述的指令——汇入一个请求框，框里的第二行从发给语言模型变成选中 + 补打、再变成选中 + 补打 + 指令，最后变成按这个顺序发出。一行算式固定顺序，两条带子分别给出补打的字的情况（没选中时，补打和说话一起才是来源；只补打时变成指令）和只有语音的情况；连话也没说、也没补打时，什么也不发，因为请求会没有指令。最后两行说发送时才读卡片上最新的文字和图片，并且它们盖过剪贴板里的图。',
  }, {
    en: 'The picture builds in order: a card whose answer grows word by word from I to I can come Friday, at 3 pm. and is complete before the insert panel appears. A panel is a table of what you gave and the answer: nothing typed or spoken sends nothing; a selection only sends nothing; an earlier turn only sends nothing; a selection plus typed or spoken gets plain text; typed plus spoken with no selection gets plain text; an earlier turn plus typed or spoken gets plain text; typed only or spoke only, with nothing selected and no earlier turn, gets a titled card. A strip shows a follow-up replaying the earlier turns, an insert strip says the original app is activated first and the answer pasted there, and three lines add the full-screen panel, the repeated checks and a failure staying in the card.',
    zh: '画面按顺序形成：一张卡片里答案一段一段长出来，从 I 长到 I can come Friday, at 3 pm.，长完整之后才出现插入面板。一个面板是一张「你给了什么 → 答案」的表：没补打也没说话，不发；只有选区，不发；只有上一轮，不发；有选区、又有补打或说话，是纯文本；补打又说话、没选区，是纯文本；有上一轮、又有补打或说话，是纯文本；只补打或只说话、没选区、没上一轮，是带标题的卡。一条带子展示追问会重放之前的轮次，插入条说先激活原来的 app 再把答案粘贴进去，最后三行补充全屏时的面板、插入前再跑一遍检查和失败留在卡片里。',
  }, {
    en: 'The picture builds in order: two entry rows, translate what you said and translate the selection directly with no speech. A rule strip says an answer comes back in your main language when no language is picked. On the right entry the selected source, see you tomorrow, first comes back unchanged and the equality check rejects it as untranslated, and a check panel lists three signs an answer looks untranslated — the answer is the source again, the whole source sits unbracketed beside its translation (a name kept in brackets is fine), or it is mostly in the wrong script. The signs are for a source in another script; a source already written in the target script, such as Chinese into Chinese, is never judged. It also says the 〈指令〉 tags are not a sign: a normal translation inside is accepted, an echo still retries. A Strict retry then asks again, the answer becomes 明天见, and a branch strip shows the same retry failing two ways: a failed request keeps the first answer, and a returned echo keeps the same echo; both then reach the same final echo-and-script check, which ends Failed and inserts nothing for this Chinese target. The closing question asks how one spoken trigger types a whole saved passage.',
    zh: '画面按顺序形成：两行入口，翻译你说的话和直接翻译选区不需要说话。一条规则带说没挑语言时答案译回你的主要语言。右边入口先显示选中的原文 see you tomorrow，第一次答案原样返回、相等检查判定没译而拒绝它，一个检查面板列出答案看着没译的三种迹象：答案和原文一样；原文整段不带括号地摆在译文旁边（像 谷歌（Google）这样带括号留下的名字不算）；或者大部分不是目标文字。这些迹象只对「原文是另一种文字」成立；原文已经是目标文字（如中文译中文）就不判。面板还说〈指令〉标签不是迹象：正常 → 接受，重复 → 再问。接着 Strict 重试再问一次，答案变成 明天见，一条分支带画出同一个重试的两种失败：请求失败保留第一个答案，重试又回同样的回显；两者都进同一道最后的回显和文字检查，对这个中文目标都以 Failed 结束、不插入。收尾问题问一句暗号怎样打出存好的一整段。',
    phone: {
      en: 'The picture builds in order: two entry rows stacked, translate what you said and translate the selection directly with no speech. A rule strip says an answer comes back in your main language when no language is picked. On the lower entry the selected source, see you tomorrow, first comes back unchanged and the equality check rejects it as untranslated, and a check panel lists three signs an answer looks untranslated — the answer is the source again, the whole source sits unbracketed beside its translation (a name kept in brackets is fine), or it is mostly in the wrong script. The signs are for a source in another script; a source already written in the target script, such as Chinese into Chinese, is never judged. It also says the 〈指令〉 tags are not a sign: a normal translation inside is accepted, an echo still retries. A Strict retry then asks again, the answer becomes 明天见, and a branch strip shows the same retry failing two ways: a failed request keeps the first answer, and a returned echo keeps the same echo; both then reach the same final echo-and-script check, which ends Failed and inserts nothing for this Chinese target. The closing question asks how one spoken trigger types a whole saved passage.',
      zh: '画面按顺序形成：两行入口上下排开，翻译你说的话和直接翻译选区不需要说话。一条规则带说没挑语言时答案译回你的主要语言。下方入口先显示选中的原文 see you tomorrow，第一次答案原样返回、相等检查判定没译而拒绝它，一个检查面板列出答案看着没译的三种迹象：答案和原文一样；原文整段不带括号地摆在译文旁边（像 谷歌（Google）这样带括号留下的名字不算）；或者大部分不是目标文字。这些迹象只对「原文是另一种文字」成立；原文已经是目标文字（如中文译中文）就不判。面板还说〈指令〉标签不是迹象：正常 → 接受，重复 → 再问。接着 Strict 重试再问一次，答案变成 明天见，一条分支带画出同一个重试的两种失败：请求失败保留第一个答案，重试又回同样的回显；两者都进同一道最后的回显和文字检查，对这个中文目标都以 Failed 结束、不插入。收尾问题问一句暗号怎样打出存好的一整段。',
    },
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
  const ariaFor = (i: number) => {
    const a = ariaLabels[i];
    if (phone && a.phone) return t(a.phone.en, a.phone.zh);
    return t(a.en, a.zh);
  };
  const cur = $derived(steps[step]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived((phone ? [706, 886, 766, 746, 876, 850] : [560, 560, 560, 560, 560, 668])[step]);
  const LP_PHONE = [602, 842, 722, 702, 832, 760];

  const PHASE_COUNTS = [5, 9, 5, 5, 5, 6];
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
    [{ x: 15, y: 60, w: 270, h: 170 }, { x: 15, y: 246, w: 270, h: 170 }, { x: 15, y: 432, w: 270, h: 52 }, { x: 15, y: 500, w: 270, h: 88 }, { x: 15, y: 500, w: 270, h: 88 }],
    [{ x: 15, y: 58, w: 270, h: 364 }, { x: 15, y: 58, w: 270, h: 176 }, { x: 15, y: 246, w: 270, h: 176 }, { x: 15, y: 436, w: 270, h: 48 }, { x: 30, y: 534, w: 240, h: 40 }, { x: 30, y: 586, w: 240, h: 40 }, { x: 30, y: 638, w: 240, h: 40 }, { x: 30, y: 690, w: 240, h: 40 }, { x: 15, y: 782, w: 270, h: 40 }],
    [{ x: 15, y: 58, w: 270, h: 104 }, { x: 30, y: 204, w: 240, h: 60 }, { x: 30, y: 268, w: 240, h: 128 }, { x: 30, y: 408, w: 240, h: 88 }, { x: 15, y: 528, w: 270, h: 76 }],
    [{ x: 15, y: 58, w: 270, h: 204 }, { x: 15, y: 272, w: 270, h: 64 }, { x: 15, y: 392, w: 270, h: 64 }, { x: 15, y: 468, w: 270, h: 64 }, { x: 15, y: 548, w: 270, h: 64 }],
    [{ x: 15, y: 58, w: 270, h: 150 }, { x: 15, y: 218, w: 270, h: 230 }, { x: 15, y: 462, w: 270, h: 90 }, { x: 15, y: 58, w: 270, h: 150 }, { x: 15, y: 568, w: 270, h: 80 }],
    [{ x: 15, y: 148, w: 270, h: 150 }, { x: 15, y: 148, w: 270, h: 150 }, { x: 15, y: 148, w: 270, h: 150 }, { x: 15, y: 148, w: 270, h: 150 }, { x: 15, y: 58, w: 270, h: 240 }, { x: 15, y: 566, w: 270, h: 200 }],
  ] : [
    [{ x: 20, y: 70, w: 320, h: 200 }, { x: 380, y: 70, w: 320, h: 200 }, { x: 160, y: 306, w: 400, h: 52 }, { x: 130, y: 384, w: 460, h: 46 }, { x: 20, y: 456, w: 680, h: 44 }],
    [{ x: 20, y: 68, w: 680, h: 168 }, { x: 20, y: 68, w: 330, h: 168 }, { x: 370, y: 68, w: 330, h: 168 }, { x: 20, y: 248, w: 680, h: 40 }, { x: 36, y: 338, w: 152, h: 54 }, { x: 202, y: 338, w: 152, h: 54 }, { x: 368, y: 338, w: 152, h: 54 }, { x: 534, y: 338, w: 152, h: 54 }, { x: 20, y: 468, w: 680, h: 44 }],
    [{ x: 20, y: 110, w: 170, h: 164 }, { x: 250, y: 106, w: 430, h: 56 }, { x: 250, y: 172, w: 430, h: 120 }, { x: 250, y: 316, w: 430, h: 56 }, { x: 20, y: 462, w: 680, h: 56 }],
    [{ x: 20, y: 86, w: 300, h: 224 }, { x: 380, y: 150, w: 320, h: 120 }, { x: 20, y: 380, w: 680, h: 44 }, { x: 20, y: 436, w: 680, h: 44 }, { x: 20, y: 430, w: 680, h: 80 }],
    [{ x: 20, y: 70, w: 330, h: 190 }, { x: 370, y: 70, w: 330, h: 190 }, { x: 20, y: 280, w: 680, h: 60 }, { x: 20, y: 70, w: 330, h: 190 }, { x: 20, y: 356, w: 680, h: 60 }],
    [{ x: 370, y: 70, w: 330, h: 150 }, { x: 370, y: 70, w: 330, h: 150 }, { x: 370, y: 70, w: 330, h: 150 }, { x: 370, y: 70, w: 330, h: 150 }, { x: 370, y: 70, w: 330, h: 150 }, { x: 20, y: 414, w: 680, h: 158 }],
  ])[s];
  const frames = $derived(motionFrames(phone, step));
  const focus = $derived(frames[Math.min(phase, frames.length - 1)]);

  // The constructed example (src/voxt/numbers.ts holds the code constants):
  // a wishy-washy line, an instruction, and the rewritten answer.
  const selText = t('i might be able to come friday, not sure yet', 'i might be able to come friday, not sure yet');
  const selShort = t('i might be able to come friday…', 'i might be able to come friday…');
  const typedText = t('add the time', 'add the time');
  const instruction = t('make it sound sure', 'make it sound sure');
  const answer = t('I can come Friday, at 3 pm.', 'I can come Friday, at 3 pm.');

  // Each step changes one object with the phase, so the mechanism is visible
  // without stepping: arrows grow, the connection line grows, the answer is
  // published piece by piece, and the Translate answer is replaced in place.
  const grow = $derived(phase >= 3 ? 1 : 0.35);
  const connection = $derived(phase >= 4
    ? t('one connection · Rewrite and Translate', '同一个连接 · 改写和翻译都用')
    : phase >= 3
      ? t('one connection · both routes send here', '同一个连接 · 两条路都送进来')
      : t('one language-model connection (Ch. 5)', '同一个语言模型连接（第 5 章）'));
  const typedShown = $derived(phase >= 3 ? typedText : t('add', 'add'));
  const requestLine = $derived([
    t('to the language model', '发给语言模型'),
    t('selection + typed', '选中 + 补打'),
    t('selection + typed + instruction', '选中 + 补打 + 指令'),
    t('→ sent in that order', '→ 按这个顺序发出'),
  ][Math.min(Math.max(phase - 1, 0), 3)]);
  const answerShown = $derived([
    'I',
    'I can come',
    'I can come Friday,',
    answer,
    answer,
  ][Math.min(phase, 4)]);
  const sourceLine = t('see you tomorrow', 'see you tomorrow');
  const translated = t('明天见', '明天见');
  const translateAnswer = $derived([
    t('—', '—'),
    sourceLine,
    sourceLine,
    sourceLine,
    translated,
    translated,
  ][Math.min(phase, 5)]);
  const translateStatus = $derived([
    t('waiting for the answer', '等答案'),
    t('answer = the source?', '答案和原文一样？'),
    t('same as the source → rejected', '和原文一样 → 拒绝'),
    t('Strict retry · asking again', 'Strict 重试 · 再问一次'),
    t('a translation back → accepted', '译回来了 → 接受'),
    t('a translation back → accepted', '译回来了 → 接受'),
  ][Math.min(phase, 5)]);

  // Step 2's clipboard: the snapshot value, the copied selection, then the
  // old value put back. The line reports the value at each phase.
  const clipOld = t('Dear Ann,', 'Dear Ann,');
  const clipNew = $derived(phone ? t('i might be…', 'i might be…') : selShort);
  const clipboardLine = $derived(
    phase >= 8 ? t(`clipboard back: "${clipOld}" ✓`, `剪贴板放回："${clipOld}" ✓`)
    : phase >= 7 ? t(`clipboard back: "${clipOld}"`, `剪贴板放回："${clipOld}"`)
    : phase >= 6 ? t(`clipboard now: "${clipNew}"`, `剪贴板现在是："${clipNew}"`)
    : phase >= 5 ? t(`snapshot taken: "${clipOld}"`, `拍了照："${clipOld}"`)
    : t(`clipboard now: "${clipOld}"`, `剪贴板现在是："${clipOld}"`),
  );

  // Step 2 fixes the copy's four beats in order; each phase lights the beat
  // the helper is in, so the walk through them is the animation.
  const beatState = (i: number) => (phase - 4 > i ? 'done' : phase - 4 === i ? 'now' : 'next');
  const beatFill = (i: number) => (beatState(i) === 'done' ? 'var(--gen-soft)' : 'var(--accent-soft)');
  const beatStroke = (i: number) => (beatState(i) === 'now' ? 'var(--accent)' : beatState(i) === 'done' ? 'var(--gen)' : 'var(--muted)');
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={ariaFor(step)}>
      <defs>
        <marker id="rt-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{phone ? t('REWRITE & TRANSLATE', '改写与翻译') : t('REWRITE & TRANSLATE · TEXT ON THE SCREEN', '改写与翻译 · 从屏幕上的文字出发')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('two more routes into the same language model', '通往同一个语言模型的另外两条路')}</text>
        {#if !phone}
          <rect x="20" y="70" width="320" height="200" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="96" class="label">{t('TRANSCRIBE · your voice (Ch. 1–6)', 'TRANSCRIBE · 你的声音（第 1–6 章）')}</text>
          <text x="40" y="130" class="detail">{t('you speak a sentence', '你说一句话')}</text>
          <text x="40" y="156" class="detail">{t('↓ microphone → recognition → clean-up', '↓ 麦克风 → 识别 → 整理')}</text>
          <text x="40" y="182" class="detail">{t('↓', '↓')}</text>
          <text x="40" y="208" class="detail">{t('text lands at the cursor', '文字落在光标处')}</text>
          <rect x="380" y="70" width="320" height="200" rx="10" fill="none" stroke="var(--fg)" stroke-dasharray="6 5" />
          {#if phase >= 1}
            <rect x="380" y="70" width="320" height="200" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="400" y="96" class="label">{t('REWRITE · TRANSLATE · text you point at', 'REWRITE · TRANSLATE · 你指着的文字')}</text>
            <text x="400" y="130" class="detail">{t('you select text in any app', '你在任意 app 里选中文字')}</text>
            <text x="400" y="156" class="detail">{t('↓ the answer card', '↓ 答案卡')}</text>
            <text x="400" y="182" class="detail">{t('↓', '↓')}</text>
            <text x="400" y="208" class="detail">{t('text goes back into that app', '文字放回那个 app')}</text>
            <text x="400" y="234" class="detail">{t('Translate can also start from your voice', '翻译也能直接从你的声音出发')}</text>
          {/if}
          {#if phase >= 2}
            <line x1="180" y1="270" x2={180 + 100 * grow} y2={270 + 36 * grow} stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
            <line x1="540" y1="270" x2={540 - 100 * grow} y2={270 + 36 * grow} stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
            <rect x="160" y="306" width="400" height="52" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="360" y="337" text-anchor="middle" class="label blue">{connection}</text>
          {/if}
          {#if phase >= 3}
            <rect x="130" y="384" width="220" height="46" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="240" y="412" text-anchor="middle" class="detail">{t('REWRITE · change what you wrote', '改写 · 改动你写的文字')}</text>
            <rect x="370" y="384" width="220" height="46" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="480" y="412" text-anchor="middle" class="detail">{t('TRANSLATE · another language', '翻译 · 换成另一种语言')}</text>
          {/if}
          {#if phase >= 4}
            <text x="28" y="472" class="pt">·</text>
            <text x="38" y="472" class="detail">{t('this chapter: the map (1) · reading the selection (2) · the card (3)', '本章：地图（1）· 读选区（2）· 卡片（3）')}</text>
            <text x="28" y="494" class="pt">·</text>
            <text x="38" y="494" class="detail">{t('one request (4) · the answer back (5) · Translate (6)', '一个请求（4）· 答案回来（5）· 翻译（6）')}</text>
            <text x={W / 2} y="522" text-anchor="middle" class="cut">{t('first: how does Voxt get the text you point at?', '先看：Voxt 怎样拿到你指着的文字？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: rewrite_box.go; internal/session/write.go.', '出处：rewrite_box.go；internal/session/write.go。')}</text>
        {:else}
          <rect x="15" y="60" width="270" height="170" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="84" class="label">{t('TRANSCRIBE (Ch. 1–6)', 'TRANSCRIBE（第 1–6 章）')}</text>
          <text x="30" y="114" class="detail">{t('you speak a sentence', '你说一句话')}</text>
          <text x="30" y="140" class="detail">{t('↓ recognition → clean-up', '↓ 识别 → 整理')}</text>
          <text x="30" y="166" class="detail">{t('↓ text at the cursor', '↓ 文字落在光标处')}</text>
          <rect x="15" y="246" width="270" height="170" rx="10" fill="none" stroke="var(--fg)" stroke-dasharray="6 5" />
          {#if phase >= 1}
            <rect x="15" y="246" width="270" height="170" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="270" class="label">{t('REWRITE · TRANSLATE', 'REWRITE · TRANSLATE')}</text>
            <text x="30" y="300" class="detail">{t('you select text in an app', '你在 app 里选中文字')}</text>
            <text x="30" y="326" class="detail">{t('↓ the answer card', '↓ 答案卡')}</text>
            <text x="30" y="352" class="detail">{t('↓ back into that app', '↓ 放回那个 app')}</text>
            <text x="30" y="378" class="detail">{t('Translate: or your voice', '翻译：也可以用你的声音')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="15" y="432" width="270" height="52" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="150" y="463" text-anchor="middle" class="label blue">{connection}</text>
          {/if}
          {#if phase >= 3}
            <rect x="15" y="500" width="270" height="40" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="150" y="525" text-anchor="middle" class="detail">{t('REWRITE · change what you wrote', '改写 · 改动你写的文字')}</text>
            <rect x="15" y="548" width="270" height="40" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="150" y="573" text-anchor="middle" class="detail">{t('TRANSLATE · another language', '翻译 · 换成另一种语言')}</text>
          {/if}
          {#if phase >= 4}
            <text x="22" y="610" class="pt">·</text>
            <text x="32" y="610" class="detail">{t('map (1) · selection (2) · card (3)', '地图（1）· 选区（2）· 卡片（3）')}</text>
            <text x="22" y="632" class="pt">·</text>
            <text x="32" y="632" class="detail">{t('request (4) · answer (5) · Translate (6)', '请求（4）· 答案（5）· 翻译（6）')}</text>
            <text x={W / 2} y="656" text-anchor="middle" class="cut">{t('first: how does Voxt get', '先看：Voxt 怎样拿到')}</text>
            <text x={W / 2} y="678" text-anchor="middle" class="cut">{t('the text you point at?', '你指着的文字？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: rewrite_box.go; write.go.', '出处：rewrite_box.go；write.go。')}</text>
        {/if}
      {/if}

      {#if step === 1}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('READING THE SELECTION · TWO PATHS', '读选区 · 两条路')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('the selection = the text you marked in another app', '选区 = 你在别的 app 里选中的文字')}</text>
        {#if !phone}
          <rect x="20" y="68" width="330" height="168" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="92" class="label blue">{t('CASE A · READ SUCCEEDS', '情形 A · 读到了')}</text>
          <rect x="36" y="102" width="298" height="30" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="46" y="122" class="mono">{selShort}</text>
          {#if phase >= 1}
            <text x="40" y="152" class="detail">{t('any app · you selected this', '任意 app · 你选中了这句')}</text>
            <text x="40" y="176" class="detail blue">{t('Accessibility returns it', '辅助功能读回这句')}</text>
            <text x="40" y="200" class="detail ok" data-rt="caseA-use">{t('✓ use it · no ⌘C', '✓ 直接用它 · 不按 ⌘C')}</text>
            <text x="40" y="224" class="detail" data-rt="caseA-clip">{t('this read: no ⌘C, no clipboard change', '这次读取：不按 ⌘C，不改剪贴板')}</text>
          {/if}

          <rect x="370" y="68" width="330" height="168" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="390" y="92" class="label blue">{t('CASE B · EMPTY READ → COPY IF ALLOWED', '情形 B · 空读取 · 允许才复制')}</text>
          <rect x="386" y="102" width="298" height="30" rx="6" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="4 3" />
          <text x="396" y="122" class="mono">{t('"" · "   " · U+FFFC', '"" · "   " · U+FFFC')}</text>
          {#if phase >= 2}
            <text x="390" y="152" class="detail" data-rt="caseB-selection">{t('blank, U+FFFC, or no text at all', '全空白、U+FFFC，或者没有文字')}</text>
            <text x="390" y="176" class="detail">{t('U+FFFC = the marker for a picture', 'U+FFFC = 代表一张图的记号')}</text>
            <text x="390" y="200" class="detail" data-rt="caseB-allow">{t('app allows ⌘C → copy', 'app 允许 ⌘C → 复制')}</text>
            <text x="390" y="224" class="detail" data-rt="caseB-none">{t('editable caret or copy off → none', '可编辑光标或关掉复制 → none')}</text>
          {/if}

          {#if phase >= 3}
            <rect x="20" y="248" width="680" height="40" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="36" y="273" class="detail">{t(`a fresh ⌘A selection can lag: wait ${VOXT_SELECTION_SETTLE_MS} ms, checking every ${VOXT_SELECTION_POLL_MS} ms`, `刚按的 ⌘A 选区可能慢半拍：等 ${VOXT_SELECTION_SETTLE_MS} ms，每 ${VOXT_SELECTION_POLL_MS} ms 看一次`)}</text>
          {/if}

          {#if phase >= 4}
            <rect x="20" y="300" width="680" height="152" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="324" class="label" data-rt="copy-card">{t('Case B → the copy, four beats', '例子 B → 复制四拍')}</text>
            <rect x="36" y="338" width="152" height="54" rx="8" fill={beatFill(0)} data-rt="beat-0" data-state={beatState(0)} stroke={beatStroke(0)} stroke-width={beatState(0) === 'now' ? 2.5 : 1} />
            <text x="48" y="358" class="detail">{t('1 · held shortcut', '1 · 按着的快捷键')}</text>
            <text x="48" y="380" class="detail">{t(`keys lift · ≤ ${VOXT_SELECTION_MODIFIER_WAIT_MS} ms`, `键松开 · ≤ ${VOXT_SELECTION_MODIFIER_WAIT_MS} ms`)}</text>
            <line x1="190" y1="365" x2="198" y2="365" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
            <rect x="202" y="338" width="152" height="54" rx="8" fill={beatFill(1)} data-rt="beat-1" data-state={beatState(1)} stroke={beatStroke(1)} stroke-width={beatState(1) === 'now' ? 2.5 : 1} />
            <text x="214" y="358" class="detail">{t('2 · snapshot', '2 · 给剪贴板')}</text>
            <text x="214" y="380" class="detail">{t('the clipboard', '拍一张照')}</text>
            <line x1="356" y1="365" x2="364" y2="365" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
            <rect x="368" y="338" width="152" height="54" rx="8" fill={beatFill(2)} data-rt="beat-2" data-state={beatState(2)} stroke={beatStroke(2)} stroke-width={beatState(2) === 'now' ? 2.5 : 1} />
            <text x="380" y="358" class="detail">{t('3 · ⌘C · wait for', '3 · ⌘C · 等变化')}</text>
            <text x="380" y="380" class="detail">{t(`a change · ≤ ${VOXT_SELECTION_COPY_MS} ms`, `等变化 · ≤ ${VOXT_SELECTION_COPY_MS} ms`)}</text>
            <line x1="522" y1="365" x2="530" y2="365" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
            <rect x="534" y="338" width="152" height="54" rx="8" fill={beatFill(3)} data-rt="beat-3" data-state={beatState(3)} stroke={beatStroke(3)} stroke-width={beatState(3) === 'now' ? 2.5 : 1} />
            <text x="546" y="358" class="detail">{t('4 · read it · put the', '4 · 读出来 · 把照片')}</text>
            <text x="546" y="380" class="detail">{t('snapshot back', '放回去')}</text>
            <text x="40" y="426" class="mono" data-rt="clipboard-line">{clipboardLine}</text>
          {/if}
          {#if phase >= 8}
            <text x="28" y="474" class="pt">·</text>
            <text x="38" y="474" class="detail">{t(`keys still down → the helper skips ⌘C and reads again every ${VOXT_SELECTION_RETRY_MS} ms (Rewrite reads while you speak)`, `键还按着 → helper 跳过 ⌘C，每 ${VOXT_SELECTION_RETRY_MS} ms 重读一次（改写时边说边读）`)}</text>
            <text x="28" y="498" class="pt">·</text>
            <text x="38" y="498" class="detail">{t(`the last read happens when the recording ends; a long selection's copy gets ${VOXT_REWRITE_COPY_MS} ms`, `最后一次读取在录音结束时；长选区的复制给 ${VOXT_REWRITE_COPY_MS} ms`)}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/session/run_selection.go; docs/helper-protocol.md.', '出处：internal/session/run_selection.go；docs/helper-protocol.md。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="176" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="82" class="label blue">{t('CASE A · READ SUCCEEDS', '情形 A · 读到了')}</text>
          <rect x="30" y="92" width="240" height="30" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="40" y="112" class="mono">{selShort}</text>
          {#if phase >= 1}
            <text x="30" y="142" class="detail">{t('any app · you selected this', '任意 app · 你选中了这句')}</text>
            <text x="30" y="166" class="detail blue">{t('Accessibility returns it', '辅助功能读回这句')}</text>
            <text x="30" y="190" class="detail ok" data-rt="caseA-use">{t('✓ use it · no ⌘C', '✓ 直接用它 · 不按 ⌘C')}</text>
            <text x="30" y="214" class="detail" data-rt="caseA-clip">{t('this read: no ⌘C, no clipboard change', '这次读取：不按 ⌘C，不改剪贴板')}</text>
          {/if}

          <rect x="15" y="246" width="270" height="176" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="270" class="label blue">{t('CASE B · COPY IF ALLOWED', '情形 B · 允许才复制')}</text>
          <rect x="30" y="280" width="240" height="30" rx="6" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="4 3" />
          <text x="40" y="300" class="mono">{t('"" · "   " · U+FFFC', '"" · "   " · U+FFFC')}</text>
          {#if phase >= 2}
            <text x="30" y="330" class="detail" data-rt="caseB-selection">{t('blank, U+FFFC, or no text at all', '全空白、U+FFFC，或者没有文字')}</text>
            <text x="30" y="354" class="detail">{t('U+FFFC = the marker for a picture', 'U+FFFC = 代表一张图的记号')}</text>
            <text x="30" y="378" class="detail" data-rt="caseB-allow">{t('app allows ⌘C → copy', 'app 允许 ⌘C → 复制')}</text>
            <text x="30" y="402" class="detail" data-rt="caseB-none">{t('editable caret or copy off → none', '可编辑光标或关掉复制 → none')}</text>
          {/if}

          {#if phase >= 3}
            <rect x="15" y="436" width="270" height="48" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="458" class="detail">{t('a fresh ⌘A selection can lag', '刚按的 ⌘A 选区可能慢半拍')}</text>
            <text x="30" y="476" class="detail">{t(`wait ${VOXT_SELECTION_SETTLE_MS} ms · check every ${VOXT_SELECTION_POLL_MS} ms`, `等 ${VOXT_SELECTION_SETTLE_MS} ms · 每 ${VOXT_SELECTION_POLL_MS} ms 看一次`)}</text>
          {/if}

          {#if phase >= 4}
            <rect x="15" y="496" width="270" height="268" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="520" class="label" data-rt="copy-card">{t('Case B → the copy, four beats', '例子 B → 复制四拍')}</text>
            <rect x="30" y="534" width="240" height="40" rx="8" fill={beatFill(0)} data-rt="beat-0" data-state={beatState(0)} stroke={beatStroke(0)} stroke-width={beatState(0) === 'now' ? 2.5 : 1} />
            <text x="42" y="559" class="detail">{t(`1 · held keys lift · ≤ ${VOXT_SELECTION_MODIFIER_WAIT_MS} ms`, `1 · 键松开 · ≤ ${VOXT_SELECTION_MODIFIER_WAIT_MS} ms`)}</text>
            <rect x="30" y="586" width="240" height="40" rx="8" fill={beatFill(1)} data-rt="beat-1" data-state={beatState(1)} stroke={beatStroke(1)} stroke-width={beatState(1) === 'now' ? 2.5 : 1} />
            <text x="42" y="611" class="detail">{t('2 · snapshot the clipboard', '2 · 给剪贴板拍照')}</text>
            <rect x="30" y="638" width="240" height="40" rx="8" fill={beatFill(2)} data-rt="beat-2" data-state={beatState(2)} stroke={beatStroke(2)} stroke-width={beatState(2) === 'now' ? 2.5 : 1} />
            <text x="42" y="663" class="detail">{t(`3 · ⌘C · wait · ≤ ${VOXT_SELECTION_COPY_MS} ms`, `3 · ⌘C · 等变化 · ≤ ${VOXT_SELECTION_COPY_MS} ms`)}</text>
            <rect x="30" y="690" width="240" height="40" rx="8" fill={beatFill(3)} data-rt="beat-3" data-state={beatState(3)} stroke={beatStroke(3)} stroke-width={beatState(3) === 'now' ? 2.5 : 1} />
            <text x="42" y="715" class="detail">{t('4 · read · put it back', '4 · 读出 · 把照片放回')}</text>
            <text x="30" y="750" class="mono" data-rt="clipboard-line">{clipboardLine}</text>
          {/if}
          {#if phase >= 8}
            <text x="22" y="788" class="pt">·</text>
            <text x="32" y="788" class="detail">{t(`keys down → skip ⌘C, retry every ${VOXT_SELECTION_RETRY_MS} ms`, `键还按着 → 跳过 ⌘C，每 ${VOXT_SELECTION_RETRY_MS} ms 重读`)}</text>
            <text x="22" y="812" class="pt">·</text>
            <text x="32" y="812" class="detail">{t(`last read at stop · long copy ${VOXT_REWRITE_COPY_MS} ms`, `最后读取在结束时 · 长选区复制 ${VOXT_REWRITE_COPY_MS} ms`)}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: run_selection.go;', '出处：run_selection.go；')}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('docs/helper-protocol.md.', 'docs/helper-protocol.md。')}</text>
        {/if}
      {/if}

      {#if step === 2}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('THE CARD · OPENS WITH THE MICROPHONE', '输入卡 · 和麦克风一起来')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('one press of the Rewrite shortcut does both', '按一下改写快捷键，两件事同时发生')}</text>
        {#if !phone}
          <rect x="20" y="110" width="170" height="60" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="105" y="136" text-anchor="middle" class="detail">{t('you press the', '你按下')}</text>
          <text x="105" y="156" text-anchor="middle" class="detail">{t('Rewrite shortcut', '改写快捷键')}</text>
          <line x1="105" y1="170" x2="105" y2="206" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
          <rect x="20" y="210" width="170" height="60" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="105" y="236" text-anchor="middle" class="detail">{t('the microphone', '麦克风')}</text>
          <text x="105" y="256" text-anchor="middle" class="detail">{t('starts', '开始录音')}</text>
          <line x1="190" y1="200" x2="230" y2="200" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
          <rect x="230" y="70" width="470" height="380" rx="10" fill="none" stroke="var(--fg)" stroke-dasharray="6 5" />
          {#if phase >= 1}
            <rect x="230" y="70" width="470" height="380" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="250" y="94" class="label">{t('THE CARD', '这张卡片')}</text>
            <rect x="250" y="106" width="430" height="56" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="266" y="128" class="label blue">{t('SELECTED TEXT', '选中的文字')}</text>
            <text x="266" y="150" class="mono">{selText}</text>
          {/if}
          {#if phase >= 2}
            <rect x="250" y="178" width="430" height="46" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="266" y="206" class="detail">{`TYPED · ${typedShown}`}</text>
            <rect x="250" y="240" width="430" height="60" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            {#each Array(VOXT_BOX_MAX_IMAGES) as _, i}
              <rect x={266 + i * 58} y="252" width="44" height="36" rx="6" fill="none" stroke="var(--fg)" stroke-dasharray="4 3" />
            {/each}
            <text x="520" y="276" class="detail">{t(`paste or drop · up to ${VOXT_BOX_MAX_IMAGES} pictures`, `粘贴或拖入 · 最多 ${VOXT_BOX_MAX_IMAGES} 张图`)}</text>
          {/if}
          {#if phase >= 3}
            <rect x="250" y="316" width="430" height="56" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="266" y="340" class="detail">{t('shortcut again or Enter · sends', '再按快捷键或回车 · 发送')}</text>
            <text x="266" y="362" class="detail">{t('Esc · closes without sending', 'Esc · 不发送就关闭')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="20" y="462" width="680" height="56" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text x="40" y="486" class="label">{t('a send that fails comes back with the error', '发送失败会带着错误回来')}</text>
            <text x="40" y="508" class="detail">{t('everything kept · Enter sends again', '所有内容都保留 · 回车再发一次')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`Source: rewrite_box.go — the box holds at most ${VOXT_BOX_MAX_IMAGES} pictures.`, `出处：rewrite_box.go —— 卡片最多装 ${VOXT_BOX_MAX_IMAGES} 张图。`)}</text>
        {:else}
          <rect x="15" y="52" width="270" height="44" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="150" y="79" text-anchor="middle" class="detail">{t('you press the Rewrite shortcut', '你按下改写快捷键')}</text>
          <rect x="15" y="112" width="270" height="44" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="150" y="139" text-anchor="middle" class="detail">{t('the microphone starts', '麦克风开始录音')}</text>
          <rect x="15" y="172" width="270" height="330" rx="10" fill="none" stroke="var(--fg)" stroke-dasharray="6 5" />
          {#if phase >= 1}
            <rect x="15" y="172" width="270" height="330" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="194" class="label">{t('THE CARD', '这张卡片')}</text>
            <rect x="30" y="204" width="240" height="60" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="42" y="226" class="label blue">{t('SELECTED TEXT', '选中的文字')}</text>
            <text x="42" y="248" class="mono">{selShort}</text>
          {/if}
          {#if phase >= 2}
            <rect x="30" y="280" width="240" height="44" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="42" y="306" class="detail">{`TYPED · ${typedShown}`}</text>
            <rect x="30" y="340" width="240" height="56" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            {#each Array(VOXT_BOX_MAX_IMAGES) as _, i}
              <rect x={42 + i * 46} y="350" width="36" height="30" rx="6" fill="none" stroke="var(--fg)" stroke-dasharray="4 3" />
            {/each}
            <text x="228" y="370" class="detail">{`≤ ${VOXT_BOX_MAX_IMAGES}`}</text>
          {/if}
          {#if phase >= 3}
            <rect x="30" y="412" width="240" height="76" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="42" y="436" class="detail">{t('shortcut again / Enter', '再按快捷键 / 回车')}</text>
            <text x="42" y="458" class="detail">{t('· sends', '· 发送')}</text>
            <text x="42" y="480" class="detail">{t('Esc closes · nothing sent', 'Esc 关闭 · 不发送')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="15" y="528" width="270" height="76" rx="10" fill="var(--bg)" stroke="var(--eos)" />
            <text x="30" y="552" class="label">{t('a failed send comes back', '发送失败会回来')}</text>
            <text x="30" y="576" class="detail">{t('everything kept', '所有内容保留')}</text>
            <text x="30" y="596" class="detail">{t('Enter sends again', '回车再发一次')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`Source: rewrite_box.go · ≤ ${VOXT_BOX_MAX_IMAGES} pictures.`, `出处：rewrite_box.go · 最多 ${VOXT_BOX_MAX_IMAGES} 张图。`)}</text>
        {/if}
      {/if}

      {#if step === 3}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('ONE REQUEST · A FIXED ORDER', '一个请求 · 固定顺序')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('the parts always travel in the same order', '几个部分永远按同一个顺序走')}</text>
        {#if !phone}
          <rect x="20" y="86" width="300" height="64" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="36" y="110" class="label blue">{t('<selected_text>', '<selected_text>')}</text>
          <text x="36" y="134" class="mono">{selShort}</text>
          <rect x="20" y="166" width="300" height="64" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="36" y="190" class="label">{t('<typed_text>', '<typed_text>')}</text>
          <text x="36" y="214" class="mono">{typedText}</text>
          <rect x="20" y="246" width="300" height="64" rx="8" fill="var(--bg)" stroke="var(--fg)" />
          <text x="36" y="270" class="label">{t('<instruction>', '<instruction>')}</text>
          <text x="36" y="294" class="mono">{t('spoken: "make it sound sure"', '口述："make it sound sure"')}</text>
          {#if phase >= 1}
            <line x1="320" y1="118" x2="390" y2="190" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
            <line x1="320" y1="198" x2="390" y2="210" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
            <line x1="320" y1="278" x2="390" y2="230" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
            <rect x="396" y="150" width="304" height="120" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="548" y="196" text-anchor="middle" class="label">{t('ONE REQUEST', '一个请求')}</text>
            <text x="548" y="224" text-anchor="middle" class="detail">{requestLine}</text>
            <text x={W / 2} y="346" text-anchor="middle" class="formula">{t('selection → typed → instruction · always this order', '选中文字 → 补打的字 → 指令 · 永远这个顺序')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="20" y="380" width="680" height="44" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="407" class="detail">{t('nothing selected? typed and spoke → the typed text is the source; typed and did not speak → it becomes the instruction', '没选中？补打又说了话 → 补打的字是来源；补打但没说话 → 它变成指令')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="20" y="436" width="680" height="44" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="463" class="detail">{t('nothing selected or typed? speech alone; no typed or spoken instruction → nothing sent', '没选中也没补打？只有口述；没补打也没说话 → 不发')}</text>
          {/if}
          {#if phase >= 4}
            <text x="28" y="506" class="pt">·</text>
            <text x="38" y="506" class="detail">{t("text and pictures are read off the card when the answer is asked for", '要发送时才读卡片上最新的文字和图片')}</text>
            <text x="28" y="528" class="pt">·</text>
            <text x="38" y="528" class="detail">{t("they win over the clipboard's picture; a window that will not be sent is never shot", '它们盖过剪贴板里的图；不会发送的窗口不会被截图')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/session/write.go; internal/compose/compose.go (RewriteMessage).', '出处：internal/session/write.go；internal/compose/compose.go（RewriteMessage）。')}</text>
        {:else}
          <rect x="15" y="52" width="270" height="60" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="30" y="74" class="label blue">{t('<selected_text>', '<selected_text>')}</text>
          <text x="30" y="98" class="mono">{selShort}</text>
          <rect x="15" y="124" width="270" height="60" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="30" y="146" class="label">{t('<typed_text>', '<typed_text>')}</text>
          <text x="30" y="170" class="mono">{typedText}</text>
          <rect x="15" y="196" width="270" height="60" rx="8" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="218" class="label">{t('<instruction>', '<instruction>')}</text>
          <text x="30" y="242" class="mono">{t('spoken instruction', '口述的指令')}</text>
          {#if phase >= 1}
            <rect x="15" y="272" width="270" height="64" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="150" y="298" text-anchor="middle" class="label">{t('ONE REQUEST', '一个请求')}</text>
            <text x="150" y="322" text-anchor="middle" class="detail">{requestLine}</text>
            <text x={W / 2} y="366" text-anchor="middle" class="formula">{t('selected → typed → instruction', '选中 → 补打 → 指令')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="15" y="392" width="270" height="64" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="416" class="detail">{t('nothing selected? typed and spoke', '没选中？补打又说了话')}</text>
            <text x="30" y="440" class="detail">{t('→ source; did not speak → instruction', '→ 是来源；没说话 → 变成指令')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="15" y="468" width="270" height="64" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="492" class="detail">{t('nothing selected or typed? speech alone', '没选中也没补打？只有口述')}</text>
            <text x="30" y="516" class="detail">{t('no typed or spoken instruction → nothing sent', '没补打也没说话 → 不发')}</text>
          {/if}
          {#if phase >= 4}
            <text x="22" y="560" class="pt">·</text>
            <text x="32" y="560" class="detail">{t('card text & pictures read at send', '发送时才读卡片的字和图')}</text>
            <text x="22" y="582" class="pt">·</text>
            <text x="32" y="582" class="detail">{t('they win over the clipboard picture', '它们盖过剪贴板的图')}</text>
            <text x="22" y="604" class="pt">·</text>
            <text x="32" y="604" class="detail">{t('an unsent window is never shot', '不发送的窗口不截图')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: write.go; compose.go.', '出处：write.go；compose.go。')}</text>
        {/if}
      {/if}

      {#if step === 4}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('THE ANSWER COMES BACK', '答案回来')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('into the card first, then back into the app you came from', '先流进卡片，再放回你原来的 app')}</text>
        {#if !phone}
          <rect x="20" y="70" width="330" height="190" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="96" class="label">{t('THE CARD', '这张卡片')}</text>
          <rect x="40" y="110" width="290" height="52" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="56" y="142" class="mono">{answerShown}</text>
          <text x="40" y="206" class="detail">{t('the answer arrives piece by piece', '答案一段一段出现')}</text>
          {#if phase >= 1}
            <rect x="370" y="70" width="330" height="200" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="390" y="96" class="label">{t('WHAT YOU GAVE → THE ANSWER', '你给了什么 → 答案')}</text>
            <text x="390" y="120" class="detail">{t('nothing typed or spoken → nothing sent', '没补打也没说话 → 不发')}</text>
            <text x="390" y="141" class="detail">{t('selection only → nothing sent', '只有选区 → 不发')}</text>
            <text x="390" y="162" class="detail">{t('an earlier turn only → nothing sent', '只有上一轮 → 不发')}</text>
            <text x="390" y="183" class="detail">{t('selection + typed or spoken → plain', '有选区 + 补打或说话 → 纯文本')}</text>
            <text x="390" y="204" class="detail">{t('typed + spoken, no selection → plain', '补打 + 说话、没选区 → 纯文本')}</text>
            <text x="390" y="225" class="detail">{t('an earlier turn + typed or spoken → plain', '有上一轮 + 补打或说话 → 纯文本')}</text>
            <text x="390" y="246" class="detail">{t('typed or spoke only, nothing selected, first turn → titled', '只补打或只说话、没选区、第一轮 → 带标题')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="20" y="280" width="680" height="60" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="304" class="label">{t('a follow-up replays the earlier turns as the conversation', '追问会把之前的轮次重放进对话')}</text>
            <text x="40" y="328" class="mono">{t('user: make it sound sure → assistant: I can come Friday… → user: shorter', '用户：make it sound sure → 助手：I can come Friday… → 用户：shorter')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="20" y="356" width="680" height="60" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="40" y="380" class="label blue">{t('INSERT · the answer is complete', '插入 · 答案已经完整')}</text>
            <text x="40" y="404" class="detail">{t('activate the original app first (the Ch. 7 checks), then paste the answer there', '先激活原来的 app（第 7 章的检查），再把答案粘贴进去')}</text>
            <text x="28" y="446" class="pt">·</text>
            <text x="38" y="446" class="detail">{t('over a full-screen app the card is a panel — an ordinary window cannot show there', '在全屏 app 上，卡片是一个面板 —— 普通窗口在那里显示不出来')}</text>
            <text x="28" y="468" class="pt">·</text>
            <text x="38" y="468" class="detail">{t('the Ch. 7 checks run again before inserting; a refused insert keeps the answer in the card', '插入前第 7 章的检查再跑一遍；被拒绝的插入会把答案留在卡片里')}</text>
            <text x="28" y="490" class="pt">·</text>
            <text x="38" y="490" class="detail">{t('a failed request stays in the card, to try again', '失败的请求留在卡片里，可以重试')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/session/write.go; session_answer.go; rewrite_box.go.', '出处：internal/session/write.go；session_answer.go；rewrite_box.go。')}</text>
        {:else}
          <rect x="15" y="52" width="270" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="76" class="label">{t('THE CARD', '这张卡片')}</text>
          <rect x="30" y="88" width="240" height="48" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="42" y="117" class="mono">{answerShown}</text>
          <text x="30" y="186" class="detail">{t('arrives piece by piece', '一段一段出现')}</text>
          {#if phase >= 1}
            <rect x="15" y="218" width="270" height="230" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="242" class="label">{t('WHAT YOU GAVE → ANSWER', '你给了什么 → 答案')}</text>
            <text x="30" y="266" class="detail">{t('nothing typed or spoken → nothing sent', '没补打也没说话 → 不发')}</text>
            <text x="30" y="288" class="detail">{t('selection only → nothing sent', '只有选区 → 不发')}</text>
            <text x="30" y="310" class="detail">{t('an earlier turn only → nothing sent', '只有上一轮 → 不发')}</text>
            <text x="30" y="332" class="detail">{t('selection + typed or spoken → plain', '有选区 + 补打或说话 → 纯文本')}</text>
            <text x="30" y="354" class="detail">{t('typed + spoken, no selection → plain', '补打 + 说话、没选区 → 纯文本')}</text>
            <text x="30" y="376" class="detail">{t('an earlier turn + typed or spoken → plain', '有上一轮 + 补打或说话 → 纯文本')}</text>
            <text x="30" y="398" class="detail">{t('typed or spoke only, nothing selected,', '只补打或只说话、没选区、')}</text>
            <text x="30" y="420" class="detail">{t('first turn → titled', '第一轮 → 带标题')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="15" y="462" width="270" height="90" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="486" class="label">{t('a follow-up replays', '追问会重放')}</text>
            <text x="30" y="510" class="label">{t('the earlier turns', '之前的轮次')}</text>
            <text x="30" y="538" class="mono">{t('user → assistant → user', '用户 → 助手 → 用户')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="15" y="568" width="270" height="80" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="30" y="592" class="label blue">{t('INSERT · answer complete', '插入 · 答案已完整')}</text>
            <text x="30" y="616" class="detail">{t('activate the app first (Ch. 7)', '先激活原 app（第 7 章）')}</text>
            <text x="30" y="638" class="detail">{t('then paste the answer there', '再把答案粘贴进去')}</text>
            <text x="22" y="680" class="pt">·</text>
            <text x="32" y="680" class="detail">{t('full-screen app → the card is a panel', '全屏 app → 卡片变成面板')}</text>
            <text x="22" y="702" class="pt">·</text>
            <text x="32" y="702" class="detail">{t('checks run again before inserting', '插入前再跑一遍检查')}</text>
            <text x="22" y="724" class="pt">·</text>
            <text x="32" y="724" class="detail">{t('a failure stays in the card', '失败留在卡片里')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: write.go; session_answer.go.', '出处：write.go；session_answer.go。')}</text>
        {/if}
      {/if}

      {#if step === 5}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{phone ? t('TRANSLATE · A LANGUAGE', '翻译 · 指令换成一种语言') : t('TRANSLATE · A LANGUAGE AS THE INSTRUCTION', '翻译 · 指令换成一种语言')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('the same route as Rewrite, one word changed', '和改写同一条路，只换了一个词')}</text>
        {#if !phone}
          <rect x="20" y="70" width="330" height="80" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="98" class="detail">{t('you speak → translate what you said', '你说话 → 翻译你说的')}</text>
          <text x="40" y="128" class="mono">{t('明天见 → See you tomorrow.', '明天见 → See you tomorrow.')}</text>
          <rect x="370" y="70" width="330" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="390" y="96" class="label">{t('SELECTION · NO SPEECH NEEDED', '选中 · 不需要说话')}</text>
          <text x="390" y="122" class="mono">{`source: ${sourceLine}`}</text>
          <text x="390" y="148" class="mono" class:eos={phase === 2}>{`answer: ${translateAnswer}`}</text>
          <text x="390" y="176" class="detail" class:eos={phase === 2}>{translateStatus}</text>
          {#if phase >= 1}
            <rect x="20" y="232" width="680" height="44" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="259" class="detail">{t('no language picked? the answer comes back in your main language', '没挑语言？答案译回你的主要语言')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="20" y="288" width="680" height="120" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="314" class="label">{t('LOOKS UNTRANSLATED? THREE SIGNS · SOURCE IN ANOTHER SCRIPT', '看着没译？原文是另一种文字时的三种迹象')}</text>
            <text x="48" y="340" class="pt">·</text>
            <text x="58" y="340" class="detail">{t("the answer is the source again (a source already in the target's script, e.g. Chinese into Chinese, is never judged)", '答案和原文一模一样（原文已经是目标文字，如中文译中文，就不判）')}</text>
            <text x="48" y="362" class="pt">·</text>
            <text x="58" y="362" class="detail">{t('the whole source beside it · a name kept in brackets, like 谷歌（Google）, is fine', '原文整段在旁边 · 像 谷歌（Google）这样带括号留下的名字不算')}</text>
            <text x="48" y="384" class="pt">·</text>
            <text x="58" y="384" class="detail">{t('it is mostly in the wrong script · 〈指令〉tags are not a sign · normal → accept, echo → retry', '大部分不是目标文字 · 〈指令〉标签不是迹象 · 正常 → 接受，重复 → 再问')}</text>
          {/if}
          {#if phase >= 3}
            <text x={W / 2} y="434" text-anchor="middle" class="label blue">{t('one Strict retry · two failure branches', '同一个 Strict 重试 · 两条失败分支')}</text>
            <rect x="20" y="444" width="330" height="66" rx="10" fill={phase >= 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 4 ? 2 : 1.5} />
            <text x="40" y="466" class="label">{t('REQUEST FAILS', '请求失败')}</text>
            <rect x="370" y="444" width="330" height="66" rx="10" fill={phase >= 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 4 ? 2 : 1.5} />
            <text x="390" y="466" class="label">{t('RETURNS THE ECHO', '又回同样的回显')}</text>
          {/if}
          {#if phase >= 4}
            <text x="40" y="488" class="detail">{t('first answer kept', '第一个答案留着')}</text>
            <text x="40" y="504" class="detail">{t('→ the same final check', '→ 同一道最后检查')}</text>
            <text x="390" y="488" class="detail">{t('same echo back', '同样的回显')}</text>
            <text x="390" y="504" class="detail">{t('→ the same final check', '→ 同一道最后检查')}</text>
          {/if}
          {#if phase >= 5}
            <line x1="185" y1="510" x2="300" y2="524" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
            <line x1="535" y1="510" x2="420" y2="524" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
            <rect x="150" y="524" width="420" height="44" rx="10" fill="var(--eos-soft)" stroke="var(--eos)" stroke-width="2" />
            <text x="360" y="545" text-anchor="middle" class="detail">{t('final check: still an echo + wrong script', '最后检查：还是回显 + 文字不对')}</text>
            <text x="360" y="563" text-anchor="middle" class="label" fill="var(--eos)">{t('→ FAILED · no insert', '→ FAILED · 不插入')}</text>
          {/if}
          {#if phase >= 4}
            <text x={W / 2} y="596" text-anchor="middle" class="cut">{t('Text can be rewritten and translated —', '文字能改、能译 ——')}</text>
            <text x={W / 2} y="618" text-anchor="middle" class="cut">{t('how does one spoken trigger', '说一句暗号，')}</text>
            <text x={W / 2} y="640" text-anchor="middle" class="cut">{t('type a whole saved passage?', '怎样打出存好的一整段？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/session/write.go; internal/compose/translate.go.', '出处：internal/session/write.go；internal/compose/translate.go。')}</text>
        {:else}
          <rect x="15" y="52" width="270" height="84" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="76" class="detail">{t('you speak → translate it', '你说话 → 翻译它')}</text>
          <text x="30" y="106" class="mono">{t('明天见 → See you…', '明天见 → See you…')}</text>
          <rect x="15" y="148" width="270" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="172" class="label">{t('SELECTION · NO SPEECH', '选中 · 不需要说话')}</text>
          <text x="30" y="198" class="mono">{`source: ${sourceLine}`}</text>
          <text x="30" y="224" class="mono" class:eos={phase === 2}>{`answer: ${translateAnswer}`}</text>
          <text x="30" y="252" class="detail" class:eos={phase === 2}>{translateStatus}</text>
          {#if phase >= 1}
            <rect x="15" y="312" width="270" height="72" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="336" class="detail">{t('no language picked? back into', '没挑语言？译回你的')}</text>
            <text x="30" y="358" class="detail">{t('your main language', '主要语言')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="15" y="398" width="270" height="160" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="422" class="label">{t('THREE SIGNS · OTHER-SCRIPT SOURCE', '三种迹象 · 原文另一种文字')}</text>
            <text x="34" y="450" class="pt">·</text>
            <text x="44" y="450" class="detail">{t('= source again (not Chinese→Chinese)', '和原文一样（中文译中文不算）')}</text>
            <text x="34" y="472" class="pt">·</text>
            <text x="44" y="472" class="detail">{t('whole source beside it,', '原文整段在旁，')}</text>
            <text x="44" y="490" class="detail">{t('a bracketed name is fine', '括号里的名字不算')}</text>
            <text x="34" y="512" class="pt">·</text>
            <text x="44" y="512" class="detail">{t('mostly the wrong script', '大多不是目标文字')}</text>
            <text x="30" y="538" class="detail">{t('tags: normal → accept, echo → retry', '标签：正常 → 接受，重复 → 再问')}</text>
          {/if}
          {#if phase >= 3}
            <text x={W / 2} y="576" text-anchor="middle" class="label blue">{t('one Strict retry · two failure branches', '同一个 Strict 重试 · 两条失败分支')}</text>
            <rect x="15" y="584" width="270" height="52" rx="10" fill={phase >= 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 4 ? 2 : 1.5} />
            <text x="28" y="604" class="label">{t('REQUEST FAILS', '请求失败')}</text>
            <rect x="15" y="644" width="270" height="52" rx="10" fill={phase >= 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 4 ? 2 : 1.5} />
            <text x="28" y="664" class="label">{t('RETURNS THE ECHO', '又回同样的回显')}</text>
          {/if}
          {#if phase >= 4}
            <text x="28" y="623" class="detail">{t('first answer kept → same check', '第一个答案留着 → 同一道检查')}</text>
            <text x="28" y="683" class="detail">{t('same echo → same check', '同样的回显 → 同一道检查')}</text>
          {/if}
          {#if phase >= 5}
            <line x1="150" y1="696" x2="150" y2="708" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
            <rect x="15" y="706" width="270" height="52" rx="10" fill="var(--eos-soft)" stroke="var(--eos)" stroke-width="2" />
            <text x="28" y="726" class="detail">{t('final check: echo + wrong script', '最后检查：回显 + 文字不对')}</text>
            <text x="28" y="746" class="label" fill="var(--eos)">{t('→ FAILED · no insert', '→ FAILED · 不插入')}</text>
          {/if}
          {#if phase >= 4}
            <text x={W / 2} y="784" text-anchor="middle" class="cut">{t('Text can be rewritten —', '文字能改、能译 ——')}</text>
            <text x={W / 2} y="806" text-anchor="middle" class="cut">{t('how does one spoken trigger', '说一句暗号，')}</text>
            <text x={W / 2} y="828" text-anchor="middle" class="cut">{t('type a saved passage?', '怎样打出存好的一整段？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: write.go; translate.go.', '出处：write.go；translate.go。')}</text>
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
  .mono { font-family: var(--mono); font-size: 11.5px; fill: var(--fg); }
  .blue { fill: var(--accent); }
  .ok { fill: var(--gen); }
  .eos { fill: var(--eos); }
  .footnote { font-size: 10.5px; }
  .pt { font-size: 11px; fill: var(--muted); }
  .motion-focus { pointer-events: none; transition: x 240ms, y 240ms, width 240ms, height 240ms; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .cut, .formula, .footnote { font-size: 11px; }
    .mono { font-size: 10.5px; }
  }
</style>
