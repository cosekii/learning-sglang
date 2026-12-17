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
    caption: "Another app holds your selected text and where the answer goes. Voxt's small answer card is the middle stop.",
    captionZh: '另一个 app 同时拿着你选中的文字和答案要放的位置。Voxt 的答案卡是中间站。',
  }, {
    caption: "Voxt asks the system's Accessibility read for the selected text. When it returns usable text, Voxt uses it without touching the clipboard.",
    captionZh: 'Voxt 先用系统的辅助功能读取选中的文字。读回能用的文字，就直接用它，不碰剪贴板。',
  }, {
    caption: 'The shortcut starts the microphone and opens the card together. The selection lands as a block; type more, paste up to 4 pictures.',
    captionZh: '快捷键同时启动麦克风、打开卡片。选中的文字落成一个块；你可以再打字，最多再贴 4 张图。',
  }, {
    caption: 'One request carries the parts in a fixed order: selection, typed text, spoken instruction.',
    captionZh: '一个请求按固定顺序装三部分：选中文字、补打的字、指令。',
  }, {
    caption: 'The answer streams into the card. Once complete, the Chapter 7 checks run and paste it back into the same app.',
    captionZh: '答案一段一段流进卡片。答案完整后，第 7 章的检查通过，再把它贴回同一个 app。',
  }, {
    caption: 'If Accessibility returns nothing usable, Voxt copies with ⌘C only when the app allows it. The old clipboard goes back.',
    captionZh: '辅助功能读不到能用的文字时，只有 app 允许才用 ⌘C 复制。原来的剪贴板会放回去。',
  }, {
    caption: 'Translate walks the same route with a language as the instruction. An answer that looks untranslated is asked again, more firmly.',
    captionZh: '翻译走同一条路，指令换成目标语言。看着没译的答案，会更坚决地再问一次。',
  }];
  type AriaVariant = { en: string; zh: string };
  const ariaLabels: (AriaVariant & { phone?: AriaVariant })[] = [{
    en: 'The picture builds in order: another app window holds the selected sentence and says it owns both the selection and the insertion point. A reading arrow leads to the answer card, Voxt\'s small window, where the selected text lands. The card adds the typed text and the spoken instruction as one request to the language model, then shows the answer. A return arrow leads back to the same app, which shows the answer pasted after the Ch. 7 checks pass. A map lists the seven steps, and the closing question asks how Voxt reads the selection.',
    zh: '画面按顺序形成：另一个 app 的窗口里有一句选中的话，并说它同时拥有选区和插入点。一条读取箭头指向答案卡——Voxt 的小窗口，选中的文字落在里面。卡片加上补打的字和口述指令，组成发给语言模型的一个请求，然后显示答案。一条返回箭头回到同一个 app，检查通过第 7 章后，答案贴在那里。下面的地图列出本章七步，最后问 Voxt 怎样读选区。',
    phone: {
      en: 'The picture builds in order: another app window holds the selected sentence and says it owns both the selection and the insertion point. The answer card below, Voxt\'s small window, shows the selected text, then the one request, then the answer. The same app window changes to show the answer pasted after the Ch. 7 checks pass. A map lists the seven steps, and the closing question asks how Voxt reads the selection.',
      zh: '画面按顺序形成：另一个 app 的窗口里有一句选中的话，并说它同时拥有选区和插入点。下面的答案卡——Voxt 的小窗口——先显示选中的文字，再显示这一个请求，再显示答案。同一个 app 窗口变成答案，表示第 7 章检查通过后贴了进去。地图列出本章七步，最后问 Voxt 怎样读选区。',
    },
  }, {
    en: 'The picture builds in order: another app window shows the selected sentence. The system\'s Accessibility read returns it, so Voxt uses it directly, with no command-C and no change to the clipboard. A line notes that an empty or unusable read takes the copy fallback in Step 6.',
    zh: '画面按顺序形成：另一个 app 的窗口显示选中的那句话。系统的辅助功能读取拿回它，所以 Voxt 直接用这段文字，不按 ⌘C，也不改剪贴板。一行小字说明空的或不能用的读取会走第 6 步的复制回退。',
    phone: {
      en: 'The picture builds in order: another app window shows the selected sentence. Accessibility returns it, so Voxt uses it directly, with no command-C and no change to the clipboard. A line notes that an empty or unusable read takes the copy fallback in Step 6.',
      zh: '画面按顺序形成：另一个 app 的窗口显示选中的那句话。辅助功能读取拿回它，所以 Voxt 直接用这段文字，不按 ⌘C，也不改剪贴板。一行小字说明空的或不能用的读取会走第 6 步的复制回退。',
    },
  }, {
    en: 'The picture builds in order: a pill for the Rewrite shortcut, a box saying the microphone starts, and a card panel. The selection lands in the card as a block, a typed line grows from add to add the time and a row of up to four picture slots appears, a send strip says the shortcut again or Enter sends and Esc closes without sending, and a failure strip says a failed send comes back with everything kept and Enter sends again.',
    zh: '画面按顺序形成：一个改写快捷键的牌子、一个写着麦克风启动的框和一个卡片面板。选中的文字落成卡片里的一个块，补打的那行字从 add 长成 add the time，出现一排最多四张图的格子，发送条说再按快捷键或回车发送、Esc 不发送就关闭，失败条说发送失败会带着错误回来、所有内容保留、回车再发。',
  }, {
    en: 'The picture builds in order: one box labelled USER MESSAGE SENT TO THE MODEL shows the complete text the model receives; the subtitle says these exact labels go to the model and a slash closes a part. A panel beside the box defines the roles: <selected_text> is the writing to rewrite, <typed_text> is extra writing, and <instruction> says what to do. Inside the box the three tagged parts appear one at a time, each new part outlined: <selected_text> around the selected sentence, then <typed_text> around add the time, then <instruction> around make it sound sure. Two no-selection examples follow: with typed text and speech, the typed text becomes <selected_text> and there is no <typed_text> block; with typed text and no speech, the typed text becomes <instruction> alone. A formula then keeps the tag order selected_text, typed_text, instruction and says an empty part is left out. The last lines add that nothing selected or typed sends the spoken instruction alone, and that no typed or spoken instruction sends nothing.',
    zh: '画面按顺序形成：一个标着「发给模型的用户消息」的框显示模型收到的完整文字；副标题说这些标签原样发给模型，带斜杠的标签结束这一部分。框旁边的面板说明三个角色：<selected_text> 是要改写的文字，<typed_text> 是另外补打的字，<instruction> 说要做什么。框里三个带标签的部分一个一个出现，新出现的那部分被红框圈住：<selected_text> 包着选中的句子，然后 <typed_text> 包着 add the time，最后 <instruction> 包着 make it sound sure。接着是两个没选中的例子：补打又说话时，补打的字变成 <selected_text>，没有 <typed_text> 块；只补打没说话时，补打的字单独变成 <instruction>。然后一行公式固定标签顺序 selected_text、typed_text、instruction，并说空的部分不写。最后几行补充：没选中也没补打，就只发口述指令；没补打也没口述指令，就什么都不发。',
    phone: {
      en: 'The picture builds in order: one box labelled USER MESSAGE SENT TO THE MODEL shows the complete text the model receives; the subtitle says these exact labels go to the model and a slash closes a part. Inside the box the roles are defined: <selected_text> is the writing to rewrite, <typed_text> is extra writing, and <instruction> says what to do. The three tagged parts appear one at a time, and the red outline moves onto the instruction line as it appears: <selected_text> around the selected sentence, then <typed_text> around add the time, then <instruction> around make it sound sure. Two no-selection examples follow: with typed text and speech, the typed text becomes <selected_text> and there is no <typed_text> block; with typed text and no speech, the typed text becomes <instruction> alone. A formula then keeps the tag order selected_text, typed_text, instruction. Two lines add that nothing selected or typed sends the spoken instruction alone, and that no typed or spoken instruction sends nothing.',
      zh: '画面按顺序形成：一个标着「发给模型的用户消息」的框显示模型收到的完整文字；副标题说这些标签原样发给模型，带斜杠的标签结束这一部分。框里说明三个角色：<selected_text> 是要改写的文字，<typed_text> 是另外补打的字，<instruction> 说要做什么。三个带标签的部分一个一个出现，指令出现时红框移到它上面：<selected_text> 包着选中的句子，然后 <typed_text> 包着 add the time，最后 <instruction> 包着 make it sound sure。接着是两个没选中的例子：补打又说话时，补打的字变成 <selected_text>，没有 <typed_text> 块；只补打没说话时，补打的字单独变成 <instruction>。然后一行公式固定标签顺序 selected_text、typed_text、instruction。两行小字补充：没选中也没补打，就只发口述指令；没补打也没口述指令，就什么都不发。',
    },
  }, {
    en: 'The picture builds in order: the card shows the answer growing word by word from I to the whole sentence. The same app window on the right still shows the selected text. Once the answer is complete, the insert strip says to activate the original app first and run the Ch. 7 checks; then the same app shows the answer pasted, with a check that the Ch. 7 checks passed. Two lines add that a refused insert keeps the answer in the card and a failed request stays there to try again.',
    zh: '画面按顺序形成：卡片里的答案一段一段长出来，从 I 长到整句。右边同一个 app 的窗口还显示选中的文字。答案完整后，插入条说先激活原来的 app 并跑第 7 章的检查；接着同一个 app 显示已经贴进去的答案，并打勾说第 7 章检查通过。最后两行补充被拒绝的插入会把答案留在卡片里，失败的请求也留在那里可以重试。',
    phone: {
      en: 'The picture builds in order: the card shows the answer growing word by word from I to the whole sentence. The same app window below still shows the selected text. Once the answer is complete, the insert strip says to activate the original app first and run the Ch. 7 checks; then the same app shows the answer pasted, with a check that the Ch. 7 checks passed.',
      zh: '画面按顺序形成：卡片里的答案一段一段长出来，从 I 长到整句。下面同一个 app 的窗口还显示选中的文字。答案完整后，插入条说先激活原来的 app 并跑第 7 章的检查；接着同一个 app 显示已经贴进去的答案，并打勾说第 7 章检查通过。',
    },
  }, {
    en: 'The picture builds in order: Case B, an empty or unusable Accessibility read shown as blank, spaces, one U+FFFC picture marker, or no text at all; the app allows command-C, while an editable caret or copy off returns none. A strip waits out a 600-millisecond settle, checking every 60 milliseconds. The copy runs in four beats: held shortcut keys lift within 800 milliseconds, the clipboard is snapshotted, command-C waits 300 milliseconds for a change, and the text is read and the snapshot put back; a clipboard line reports each value. Two lines add the retry every 100 milliseconds while the keys stay down and the 1,500-millisecond copy budget for a long selection.',
    zh: '画面按顺序形成：情形 B，空的或不能用的辅助功能读取，显示成全空白、全空格、一个 U+FFFC 图片记号，或者没有文字；app 允许 ⌘C，但真正的可编辑光标或关掉复制只能返回 none。一条带子等 600 毫秒稳定期，每 60 毫秒看一次。复制分四拍：按着的快捷键最多 800 毫秒内松开，给剪贴板拍照，⌘C 最多等 300 毫秒的变化，读出文字并把照片放回；一条剪贴板行写出每一拍的值。最后两行补充键还按着时每 100 毫秒重读，以及长选区 1,500 毫秒的复制预算。',
    phone: {
      en: 'The picture builds in order: Case B, an empty or unusable Accessibility read shown as blank, spaces, one U+FFFC picture marker, or no text at all; the app allows command-C, while an editable caret or copy off returns none. A strip waits out a 600-millisecond settle, checking every 60. The copy runs in four beats: held keys lift within 800 milliseconds, the clipboard is snapshotted, command-C waits 300 milliseconds for a change, and the text is read and the snapshot put back; a clipboard line reports each value. Two lines add the retry every 100 milliseconds while the keys stay down and the 1,500-millisecond copy budget for a long selection.',
      zh: '画面按顺序形成：情形 B，空的或不能用的辅助功能读取，显示成全空白、全空格、一个 U+FFFC 图片记号，或者没有文字；app 允许 ⌘C，但真正的可编辑光标或关掉复制只能返回 none。一条带子等 600 毫秒稳定期，每 60 毫秒看一次。复制分四拍：按着的快捷键最多 800 毫秒内松开，给剪贴板拍照，⌘C 最多等 300 毫秒的变化，读出文字并把照片放回；一条剪贴板行写出每一拍的值。最后两行补充键还按着时每 100 毫秒重读，以及长选区 1,500 毫秒的复制预算。',
    },
  }, {
    en: 'The picture builds in order: two entry rows, translate what you said and translate the selection directly with no speech. A rule strip says an answer comes back in your main language when no language is picked. On the right entry the selected source, see you tomorrow, first comes back unchanged and the equality check rejects it as untranslated, and a check panel lists three signs an answer looks untranslated — the answer is the source again, the whole source sits unbracketed beside its translation (a name kept in brackets is fine), or it is mostly in the wrong script. The signs are for a source in another script; a source already written in the target script, such as Chinese into Chinese, is never judged. It also says the 〈指令〉 tags are not a sign: a normal translation inside is accepted, an echo still retries. A Strict retry then asks again, the answer becomes 明天见, and a branch strip shows the same retry failing two ways: a failed request keeps the first answer, and a returned echo keeps the same echo; both then reach the same final echo-and-script check, which ends Failed and inserts nothing for this Chinese target. A recap lists the rules the reader can now use, and the closing question asks how one spoken trigger types a whole saved passage.',
    zh: '画面按顺序形成：两行入口，翻译你说的话和直接翻译选区不需要说话。一条规则带说没挑语言时答案译回你的主要语言。右边入口先显示选中的原文 see you tomorrow，第一次答案原样返回、相等检查判定没译而拒绝它，一个检查面板列出答案看着没译的三种迹象：答案和原文一样；原文整段不带括号地摆在译文旁边（像 谷歌（Google）这样带括号留下的名字不算）；或者大部分不是目标文字。这些迹象只对「原文是另一种文字」成立；原文已经是目标文字（如中文译中文）就不判。面板还说〈指令〉标签不是迹象：正常 → 接受，重复 → 再问。接着 Strict 重试再问一次，答案变成 明天见，一条分支带画出同一个重试的两种失败：请求失败保留第一个答案，重试又回同样的回显；两者都进同一道最后的回显和文字检查，对这个中文目标都以 Failed 结束、不插入。最后回收现在能判断的规则，再问一句暗号怎样打出存好的一整段。',
    phone: {
      en: 'The picture builds in order: two entry rows stacked, translate what you said and translate the selection directly with no speech. A rule strip says an answer comes back in your main language when no language is picked. On the lower entry the selected source, see you tomorrow, first comes back unchanged and the equality check rejects it as untranslated, and a check panel lists three signs an answer looks untranslated — the answer is the source again, the whole source sits unbracketed beside its translation (a name kept in brackets is fine), or it is mostly in the wrong script. The signs are for a source in another script; a source already written in the target script, such as Chinese into Chinese, is never judged. It also says the 〈指令〉 tags are not a sign: a normal translation inside is accepted, an echo still retries. A Strict retry then asks again, the answer becomes 明天见, and a branch strip shows the same retry failing two ways: a failed request keeps the first answer, and a returned echo keeps the same echo; both then reach the same final echo-and-script check, which ends Failed and inserts nothing for this Chinese target. A recap lists the rules the reader can now use, and the closing question asks how one spoken trigger types a whole saved passage.',
      zh: '画面按顺序形成：两行入口上下排开，翻译你说的话和直接翻译选区不需要说话。一条规则带说没挑语言时答案译回你的主要语言。下方入口先显示选中的原文 see you tomorrow，第一次答案原样返回、相等检查判定没译而拒绝它，一个检查面板列出答案看着没译的三种迹象：答案和原文一样；原文整段不带括号地摆在译文旁边（像 谷歌（Google）这样带括号留下的名字不算）；或者大部分不是目标文字。这些迹象只对「原文是另一种文字」成立；原文已经是目标文字（如中文译中文）就不判。面板还说〈指令〉标签不是迹象：正常 → 接受，重复 → 再问。接着 Strict 重试再问一次，答案变成 明天见，一条分支带画出同一个重试的两种失败：请求失败保留第一个答案，重试又回同样的回显；两者都进同一道最后的回显和文字检查，对这个中文目标都以 Failed 结束、不插入。最后回收现在能判断的规则，再问一句暗号怎样打出存好的一整段。',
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
  const W = $derived(phone ? (step === 2 || step === 3 || step === 5 || step === 6 ? 340 : 300) : 720);
  const H = $derived((phone ? [314, 300, 306, 356, 314, 356, 356] : [560, 430, 560, 560, 440, 560, 560])[step]);
  const LP_PHONE = [6, 6, 6, 6, 6, 6, 6];

  const PHASE_COUNTS = [6, 4, 5, 7, 6, 8, 6];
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
    [{ x: 14, y: 60, w: 272, h: 46 }, { x: 14, y: 166, w: 272, h: 34 }, { x: 14, y: 196, w: 272, h: 18 }, { x: 14, y: 208, w: 272, h: 34 }, { x: 14, y: 60, w: 272, h: 42 }, { x: 14, y: 250, w: 272, h: 44 }],
    [{ x: 14, y: 70, w: 272, h: 54 }, { x: 14, y: 128, w: 272, h: 20 }, { x: 14, y: 146, w: 272, h: 36 }, { x: 14, y: 192, w: 272, h: 20 }],
    [{ x: 8, y: 38, w: 324, h: 40 }, { x: 16, y: 102, w: 308, h: 44 }, { x: 16, y: 144, w: 308, h: 44 }, { x: 16, y: 186, w: 308, h: 42 }, { x: 16, y: 224, w: 308, h: 48 }],
    [{ x: 12, y: 41, w: 316, h: 133 }, { x: 12, y: 41, w: 316, h: 133 }, { x: 14, y: 110, w: 312, h: 14 }, { x: 8, y: 183, w: 324, h: 54 }, { x: 8, y: 240, w: 324, h: 38 }, { x: 14, y: 281.5, w: 312, h: 13.5 }, { x: 8, y: 302, w: 324, h: 26 }],
    [{ x: 14, y: 60, w: 272, h: 48 }, { x: 14, y: 60, w: 272, h: 48 }, { x: 14, y: 60, w: 272, h: 48 }, { x: 14, y: 60, w: 272, h: 48 }, { x: 10, y: 238, w: 280, h: 44 }, { x: 14, y: 156, w: 272, h: 42 }],
    [{ x: 14, y: 58, w: 312, h: 26 }, { x: 14, y: 90, w: 312, h: 56 }, { x: 10, y: 156, w: 320, h: 34 }, { x: 14, y: 212, w: 312, h: 22 }, { x: 14, y: 230, w: 312, h: 22 }, { x: 14, y: 248, w: 312, h: 22 }, { x: 14, y: 266, w: 312, h: 22 }, { x: 10, y: 310, w: 320, h: 28 }],
    [{ x: 8, y: 34, w: 324, h: 66 }, { x: 8, y: 99, w: 324, h: 26 }, { x: 8, y: 123, w: 324, h: 78 }, { x: 8, y: 208, w: 324, h: 58 }, { x: 8, y: 214, w: 324, h: 50 }, { x: 8, y: 260, w: 324, h: 74 }],
  ] : [
    [{ x: 16, y: 98, w: 318, h: 72 }, { x: 386, y: 98, w: 318, h: 62 }, { x: 386, y: 164, w: 318, h: 42 }, { x: 386, y: 210, w: 318, h: 52 }, { x: 16, y: 96, w: 318, h: 68 }, { x: 20, y: 292, w: 680, h: 108 }],
    [{ x: 16, y: 104, w: 688, h: 56 }, { x: 16, y: 168, w: 688, h: 44 }, { x: 16, y: 196, w: 688, h: 44 }, { x: 16, y: 246, w: 688, h: 28 }],
    [{ x: 20, y: 110, w: 170, h: 164 }, { x: 250, y: 106, w: 430, h: 56 }, { x: 250, y: 172, w: 430, h: 120 }, { x: 250, y: 316, w: 430, h: 56 }, { x: 20, y: 462, w: 680, h: 56 }],
    [{ x: 32, y: 102, w: 382, h: 48 }, { x: 32, y: 164, w: 382, h: 48 }, { x: 32, y: 226, w: 382, h: 48 }, { x: 20, y: 290, w: 680, h: 56 }, { x: 20, y: 352, w: 680, h: 56 }, { x: 24, y: 420, w: 672, h: 24 }, { x: 22, y: 445, w: 676, h: 37 }],
    [{ x: 16, y: 104, w: 318, h: 66 }, { x: 16, y: 104, w: 318, h: 66 }, { x: 16, y: 104, w: 318, h: 66 }, { x: 16, y: 104, w: 318, h: 66 }, { x: 16, y: 276, w: 688, h: 58 }, { x: 386, y: 104, w: 318, h: 68 }],
    [{ x: 16, y: 98, w: 688, h: 40 }, { x: 16, y: 112, w: 688, h: 64 }, { x: 16, y: 230, w: 688, h: 44 }, { x: 32, y: 310, w: 160, h: 62 }, { x: 198, y: 310, w: 160, h: 62 }, { x: 364, y: 310, w: 160, h: 62 }, { x: 530, y: 310, w: 160, h: 62 }, { x: 16, y: 450, w: 688, h: 40 }],
    [{ x: 370, y: 64, w: 330, h: 100 }, { x: 370, y: 64, w: 330, h: 100 }, { x: 370, y: 64, w: 330, h: 100 }, { x: 370, y: 64, w: 330, h: 100 }, { x: 16, y: 320, w: 688, h: 72 }, { x: 16, y: 396, w: 688, h: 130 }],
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

  const selL1 = t('i might be able to', 'i might be able to');
  const selL2 = t('come friday, not sure yet', 'come friday, not sure yet');
  const typedShown = $derived(phase >= 3 ? typedText : t('add', 'add'));
  const answerShown = $derived([
    'I',
    'I can come',
    'I can come Friday,',
    answer,
    answer,
    answer,
  ][Math.min(phase, 5)]);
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
    t('answer = source?', '答案和原文一样？'),
    t('same as source → rejected', '和原文一样 → 拒绝'),
    t('Strict retry · asking again', 'Strict 重试 · 再问一次'),
    t('translated back → accepted', '译回来了 → 接受'),
    t('translated back → accepted', '译回来了 → 接受'),
  ][Math.min(phase, 5)]);

  // Step 6's clipboard: the snapshot value, the copied selection, then the
  // old value put back. The line reports the value at each phase.
  const clipOld = t('Dear Ann,', 'Dear Ann,');
  const clipNew = $derived(phone ? t('i might be…', 'i might be…') : selShort);
  const clipboardLine = $derived(
    phase >= 7 ? t(`clipboard back: "${clipOld}" ✓`, `剪贴板放回："${clipOld}" ✓`)
    : phase >= 6 ? t(`clipboard back: "${clipOld}"`, `剪贴板放回："${clipOld}"`)
    : phase >= 5 ? t(`clipboard now: "${clipNew}"`, `剪贴板现在是："${clipNew}"`)
    : phase >= 4 ? t(`snapshot taken: "${clipOld}"`, `拍了照："${clipOld}"`)
    : t(`clipboard now: "${clipOld}"`, `剪贴板现在是："${clipOld}"`),
  );

  // Step 6 fixes the copy's four beats in order; each phase lights the beat
  // the helper is in, so the walk through them is the animation.
  const beatState = (i: number) => (phase - 3 > i ? 'done' : phase - 3 === i ? 'now' : 'next');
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
        <text x={phone ? 14 : W / 2} y={phone ? 24 : 27} text-anchor={phone ? 'start' : 'middle'} class="title">{phone ? t('REWRITE · MAINLINE', '改写 · 主线') : t('REWRITE · ONE SELECTED SENTENCE', '改写 · 一句选中的话')}</text>
        <text x={W / 2} y={phone ? 38 : 50} text-anchor="middle" class="subtitle">{phone ? t('another app owns both the text and the spot', '另一个 app 既管选区，也管插入点') : t('another app owns the selection and the insertion point; Voxt\'s answer card is the stop between', '另一个 app 同时管选区和插入点；Voxt 的答案卡是中间站')}</text>
        {#if !phone}
          <rect x="20" y="68" width="310" height="210" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="36" y="92" class="label">{t('ANOTHER APP · ON YOUR SCREEN', '另一个 app · 在你的屏幕上')}</text>
          {#if phase < 4}
            <rect x="36" y="102" width="278" height="64" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="48" y="128" class="mono">{selL1}</text>
            <text x="48" y="150" class="mono">{selL2}</text>
            <text x="36" y="190" class="detail">{t('owns the selection (the text you marked)', '管选区（你标出的文字）')}</text>
            <text x="36" y="212" class="detail">{t('owns the insertion point (where text goes)', '管插入点（文字要去的位置）')}</text>
          {:else}
            <rect x="36" y="102" width="278" height="52" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="175" y="134" text-anchor="middle" class="mono">{answer}</text>
            <text x="36" y="190" class="detail ok">{t('✓ Ch. 7 checks passed', '✓ 第 7 章检查通过')}</text>
            <text x="36" y="212" class="detail">{t('pasted at the insertion point', '贴进了插入点')}</text>
            <text x="36" y="234" class="detail">{t('the same app that gave the selection', '就是给出选区的那个 app')}</text>
          {/if}
          <rect x="390" y="68" width="310" height="210" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="406" y="92" class="label">{t("THE CARD · Voxt's small window", '答案卡 · Voxt 的小窗口')}</text>
          {#if phase < 1}
            <rect x="406" y="102" width="278" height="64" rx="8" fill="none" stroke="var(--fg)" stroke-dasharray="6 5" />
            <text x="545" y="138" text-anchor="middle" class="detail muted">{t('waits for the selected text', '等选中的文字落进来')}</text>
          {:else}
            <rect x="406" y="102" width="278" height="58" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="420" y="120" class="label blue">{t('SELECTED TEXT', '选中的文字')}</text>
            <text x="420" y="140" class="mono">{selL1}</text>
            <text x="420" y="156" class="mono">{selL2}</text>
          {/if}
          {#if phase >= 2}
            <text x="406" y="184" class="detail">{t(`typed: ${typedText} · spoken: ${instruction}`, `补打：加了时间 · 口述：说得肯定些`)}</text>
            <text x="406" y="204" class="detail">{t('one request → the language model (Ch. 5)', '一个请求 → 语言模型（第 5 章）')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="406" y="214" width="278" height="46" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="420" y="242" class="mono">{t(`answer → ${answer}`, `答案 → ${answer}`)}</text>
          {/if}
          {#if phase >= 1}
            <line x1="332" y1="130" x2="386" y2="130" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
          {/if}
          {#if phase >= 4}
            <line x1="386" y1="188" x2="334" y2="188" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
          {/if}
          {#if phase >= 5}
            <text x={W / 2} y="300" text-anchor="middle" class="cut">{t('one language-model connection (Ch. 5) · Rewrite and Translate both use it', '同一个语言模型连接（第 5 章）· 改写和翻译都用它')}</text>
            <text x="28" y="326" class="pt">·</text>
            <text x="38" y="326" class="detail">{t('this chapter, 7 steps: mainline (1) · read succeeds (2) · card (3) · request (4)', '本章 7 步：主线（1）· 读到了（2）· 输入卡（3）· 请求（4）')}</text>
            <text x="28" y="348" class="pt">·</text>
            <text x="38" y="348" class="detail">{t('answer + checked insert (5) · empty read + copy fallback (6) · Translate (7)', '答案 + 检查后插入（5）· 空读取的复制回退（6）· 翻译（7）')}</text>
            <text x={W / 2} y="386" text-anchor="middle" class="cut">{t('first: how does Voxt read the selection?', '先看：Voxt 怎样读选区？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: rewrite_box.go; internal/session/write.go.', '出处：rewrite_box.go；internal/session/write.go。')}</text>
        {:else}
          <rect x="10" y="44" width="280" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="22" y="58" class="label">{t('ANOTHER APP · ON YOUR SCREEN', '另一个 app · 在你的屏幕上')}</text>
          {#if phase < 4}
            <rect x="20" y="64" width="260" height="38" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="28" y="80" class="mono">{selL1}</text>
            <text x="28" y="96" class="mono">{selL2}</text>
            <text x="22" y="120" class="detail">{t('owns the selection', '管选区')}</text>
            <text x="22" y="136" class="detail">{t('owns the insertion point', '管插入点')}</text>
          {:else}
            <rect x="20" y="64" width="260" height="34" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="86" text-anchor="middle" class="mono">{answer}</text>
            <text x="22" y="118" class="detail ok">{t('✓ Ch. 7 checks passed', '✓ 第 7 章检查通过')}</text>
            <text x="22" y="134" class="detail">{t('pasted at the insertion point', '贴进了插入点')}</text>
          {/if}
          <rect x="10" y="148" width="280" height="96" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="22" y="163" class="label">{t("THE CARD · Voxt's small window", '答案卡 · Voxt 的小窗口')}</text>
          {#if phase < 1}
            <rect x="20" y="170" width="260" height="26" rx="6" fill="none" stroke="var(--fg)" stroke-dasharray="6 5" />
            <text x="150" y="187" text-anchor="middle" class="detail muted">{t('waits for the selected text', '等选中的文字')}</text>
          {:else}
            <rect x="20" y="170" width="260" height="26" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="28" y="188" class="mono">{t(`selected: ${selShort}`, `选中：${selShort}`)}</text>
          {/if}
          {#if phase >= 2}
            <text x="22" y="206" class="detail">{t('one request: selected + typed + spoken', '一个请求：选中 + 补打 + 口述')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="20" y="212" width="260" height="26" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="28" y="230" class="mono">{t(`answer: ${answer}`, `答案：${answer}`)}</text>
          {/if}
          {#if phase >= 5}
            <text x="14" y="258" class="detail">{t('· 1 mainline · 2 read · 3 card · 4 request', '· 1 主线 · 2 读选区 · 3 卡片 · 4 请求')}</text>
            <text x="14" y="272" class="detail">{t('· 5 answer+insert · 6 copy fallback · 7 Translate', '· 5 答案+插入 · 6 复制回退 · 7 翻译')}</text>
            <text x="150" y="288" text-anchor="middle" class="cut">{t('first: how does Voxt read the selection?', '先看：Voxt 怎样读选区？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: rewrite_box.go; write.go.', '出处：rewrite_box.go；write.go。')}</text>
        {/if}
      {/if}

      {#if step === 1}
        <text x={phone ? 14 : W / 2} y={phone ? 24 : 27} text-anchor={phone ? 'start' : 'middle'} class="title">{phone ? t('READING THE SELECTION', '读选区 · 辅助功能读回') : t('READING THE SELECTION · ACCESSIBILITY RETURNS IT', '读选区 · 辅助功能读回')}</text>
        <text x={W / 2} y={phone ? 39 : 50} text-anchor="middle" class="subtitle">{phone ? t('the system reads your marked text; no ⌘C', '系统读你标出的文字；不按 ⌘C') : t('the system reads the text you marked; no ⌘C when it returns text', '系统读你标出的文字；读到了就不按 ⌘C')}</text>
        {#if !phone}
          <rect x="20" y="70" width="680" height="212" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="36" y="96" class="label">{t('ANOTHER APP · YOUR SELECTED TEXT', '另一个 app · 你选中的文字')}</text>
          <rect x="36" y="108" width="648" height="48" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="48" y="138" class="mono">{selText}</text>
          {#if phase >= 1}
            <text x="36" y="184" class="detail blue">{t('Accessibility returns it (the permission from Ch. 2)', '辅助功能读回这句（第 2 章的权限）')}</text>
            <text x="36" y="208" class="detail ok">{t('✓ use it · no ⌘C', '✓ 直接用它 · 不按 ⌘C')}</text>
            <text x="36" y="232" class="detail">{t('this selection read: no ⌘C, no clipboard change', '这次读取：不按 ⌘C，不改剪贴板')}</text>
          {/if}
          {#if phase >= 2}
            <text x="36" y="264" class="detail">{t('empty or unusable read → the copy fallback (Step 6)', '空的或不能用的读取 → 复制回退（第 6 步）')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/session/run_selection.go; docs/helper-protocol.md.', '出处：internal/session/run_selection.go；docs/helper-protocol.md。')}</text>
        {:else}
          <rect x="10" y="50" width="280" height="190" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="22" y="66" class="label">{t('ANOTHER APP · YOUR SELECTED TEXT', '另一个 app · 你选中的文字')}</text>
          <rect x="20" y="74" width="260" height="48" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="28" y="92" class="mono">{selL1}</text>
          <text x="28" y="108" class="mono">{selL2}</text>
          {#if phase >= 1}
            <text x="22" y="140" class="detail blue">{t('Accessibility returns it', '辅助功能读回这句')}</text>
            <text x="22" y="158" class="detail ok">{t('✓ use it · no ⌘C', '✓ 直接用它 · 不按 ⌘C')}</text>
            <text x="22" y="176" class="detail">{t('this read: no ⌘C, no clipboard change', '这次读取：不按 ⌘C，不改剪贴板')}</text>
          {/if}
          {#if phase >= 2}
            <text x="22" y="204" class="detail">{t('empty read → copy fallback (Step 6)', '空读取 → 复制回退（第 6 步）')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('run_selection.go; helper-protocol.md.', '出处：run_selection.go；helper-protocol.md。')}</text>
        {/if}
      {/if}

      {#if step === 2}
        <text x={phone ? 14 : W / 2} y={phone ? 20 : 27} text-anchor={phone ? 'start' : 'middle'} class="title">{phone ? t('THE CARD · MIC ON', '输入卡 · 来了') : t('THE CARD · OPENS WITH THE MICROPHONE', '输入卡 · 和麦克风一起来')}</text>
        <text x={W / 2} y={phone ? 34 : 50} text-anchor="middle" class="subtitle">{t('one press of the Rewrite shortcut does both', '按一下改写快捷键，两件事同时发生')}</text>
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
          <rect x="10" y="42" width="155" height="34" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="18" y="57" class="detail">{t('you press the', '你按下')}</text>
          <text x="18" y="71" class="detail">{t('Rewrite shortcut', '改写快捷键')}</text>
          <rect x="175" y="42" width="155" height="34" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="183" y="57" class="detail">{t('the microphone', '麦克风')}</text>
          <text x="183" y="71" class="detail">{t('starts', '开始录音')}</text>
          <rect x="10" y="84" width="320" height="196" rx="10" fill={phase >= 1 ? 'var(--bg)' : 'none'} stroke="var(--fg)" stroke-dasharray={phase >= 1 ? '' : '6 5'} />
          {#if phase >= 1}
            <text x="22" y="100" class="label">{t('THE CARD', '这张卡片')}</text>
            <rect x="20" y="106" width="300" height="36" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="30" y="120" class="label blue">{t('SELECTED TEXT', '选中的文字')}</text>
            <text x="30" y="136" class="mono">{selShort}</text>
          {/if}
          {#if phase >= 2}
            <rect x="20" y="148" width="190" height="36" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="30" y="170" class="detail">{`TYPED · ${typedShown}`}</text>
            {#each Array(VOXT_BOX_MAX_IMAGES) as _, i}
              <rect x={220 + i * 25} y="150" width="20" height="18" rx="5" fill="none" stroke="var(--fg)" stroke-dasharray="4 3" />
            {/each}
            <text x="220" y="182" class="detail">{t(`≤ ${VOXT_BOX_MAX_IMAGES} pictures`, `≤ ${VOXT_BOX_MAX_IMAGES} 张图`)}</text>
          {/if}
          {#if phase >= 3}
            <rect x="20" y="190" width="300" height="34" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="205" class="detail">{t('shortcut again / Enter · sends', '再按快捷键 / 回车 · 发送')}</text>
            <text x="30" y="220" class="detail">{t('Esc closes · nothing sent', 'Esc 关闭 · 不发送')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="20" y="228" width="300" height="40" rx="8" fill="var(--bg)" stroke="var(--eos)" />
            <text x="30" y="243" class="label">{t('a failed send comes back', '发送失败会回来')}</text>
            <text x="30" y="259" class="detail">{t('everything kept · Enter sends again', '所有内容保留 · 回车再发一次')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`Source: rewrite_box.go · ≤ ${VOXT_BOX_MAX_IMAGES} pictures.`, `出处：rewrite_box.go · 最多 ${VOXT_BOX_MAX_IMAGES} 张图。`)}</text>
        {/if}
      {/if}

      {#if step === 3}
        {#if !phone}
          <text x={W / 2} y="27" text-anchor="middle" class="title">{t('ONE REQUEST · ONE TEXT MESSAGE', '一个请求 · 一条文字消息')}</text>
          <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('the exact labels the model gets; a slash closes a part', '这些标签原样发给模型；带斜杠的标签结束这一部分')}</text>
          <rect x="20" y="62" width="406" height="222" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="36" y="84" class="label">{t('USER MESSAGE SENT TO THE MODEL', '发给模型的用户消息')}</text>
          <rect x="36" y="94" width="374" height="182" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <g data-rt="main-message">
            <text x="50" y="112" class="code blue" data-part="selected">{t('<selected_text>', '<selected_text>')}</text>
            <text x="50" y="128" class="code" data-part="selected">{selText}</text>
            <text x="50" y="144" class="code blue" data-part="selected">{t('</selected_text>', '</selected_text>')}</text>
            {#if phase >= 1}
              <text x="50" y="174" class="code ok" data-part="typed">{t('<typed_text>', '<typed_text>')}</text>
              <text x="50" y="190" class="code" data-part="typed">{typedText}</text>
              <text x="50" y="206" class="code ok" data-part="typed">{t('</typed_text>', '</typed_text>')}</text>
            {/if}
            {#if phase >= 2}
              <text x="50" y="236" class="code" data-part="instruction">{t('<instruction>', '<instruction>')}</text>
              <text x="50" y="252" class="code" data-part="instruction">{instruction}</text>
              <text x="50" y="268" class="code" data-part="instruction">{t('</instruction>', '</instruction>')}</text>
            {/if}
          </g>
          <rect x="438" y="62" width="262" height="222" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="454" y="88" class="label">{t('WHAT EACH PART MEANS', '每个部分是什么')}</text>
          <text x="454" y="122" class="code blue">{t('<selected_text>', '<selected_text>')}</text>
          <text x="454" y="140" class="detail">{t('= the writing to rewrite', '= 要改写的文字')}</text>
          <text x="454" y="172" class="code ok">{t('<typed_text>', '<typed_text>')}</text>
          <text x="454" y="190" class="detail">{t('= extra writing', '= 另外补打的字')}</text>
          <text x="454" y="222" class="code">{t('<instruction>', '<instruction>')}</text>
          <text x="454" y="240" class="detail">{t('= what to do', '= 说要做什么')}</text>
          {#if phase >= 3}
            <rect x="20" y="290" width="680" height="56" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="36" y="310" class="exlabel">{t('no selection: typed + spoke → typed is <selected_text>', '没选中：补打 + 说话 → 补打的字是 <selected_text>')}</text>
            <g data-rt="example-a-message">
              <text x="36" y="334" class="code"><tspan fill="var(--accent)">{'<selected_text>'}</tspan>{typedText}<tspan fill="var(--accent)">{'</selected_text>'}</tspan>{'  '}{'<instruction>'}{instruction}{'</instruction>'}</text>
            </g>
          {/if}
          {#if phase >= 4}
            <rect x="20" y="352" width="680" height="56" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="36" y="372" class="exlabel">{t('no selection: typed only → typed is <instruction>', '没选中：只补打 → 补打的字是 <instruction>')}</text>
            <g data-rt="example-b-message">
              <text x="36" y="396" class="code">{'<instruction>'}{typedText}{'</instruction>'}</text>
            </g>
          {/if}
          {#if phase >= 5}
            <text data-rt="formula" x={W / 2} y="432" text-anchor="middle" class="formula">{t('selected_text → typed_text → instruction · an empty part is left out', 'selected_text → typed_text → instruction · 空的部分不写')}</text>
          {/if}
          {#if phase >= 6}
            <g data-rt="notes">
              <text x="28" y="456" class="pt">·</text>
              <text x="38" y="456" class="detail">{t('nothing selected or typed → the spoken instruction alone', '没选中也没补打 → 只有口述指令')}</text>
              <text x="28" y="478" class="pt">·</text>
              <text x="38" y="478" class="detail">{t('no typed or spoken instruction → nothing sent', '没补打也没口述指令 → 什么都不发')}</text>
            </g>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/session/write.go; internal/compose/compose.go (RewriteMessage).', '出处：internal/session/write.go；internal/compose/compose.go（RewriteMessage）。')}</text>
        {:else}
          <text x="14" y="16" text-anchor="start" class="title">{t('ONE REQUEST · MESSAGE', '一个请求 · 一条消息')}</text>
          <text x={W / 2} y="30" text-anchor="middle" class="subtitle">{t('the exact labels the model gets; a slash closes a part', '这些标签原样发给模型；带斜杠的标签结束这一部分')}</text>
          <rect x="8" y="37" width="324" height="141" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="20" y="50" class="label">{t('USER MESSAGE SENT TO THE MODEL', '发给模型的用户消息')}</text>
          <g data-rt="main-message">
            <text x="18" y="67" class="code" data-part="selected"><tspan fill="var(--accent)">{'<selected_text>'}</tspan>{'i might be able to come friday,'}</text>
            <text x="18" y="81.5" class="code" data-part="selected">{'not sure yet'}<tspan fill="var(--accent)">{'</selected_text>'}</tspan></text>
            {#if phase >= 1}
              <text x="18" y="100" class="code" data-part="typed"><tspan fill="var(--gen)">{'<typed_text>'}</tspan>{typedText}<tspan fill="var(--gen)">{'</typed_text>'}</tspan></text>
            {/if}
            {#if phase >= 2}
              <text x="18" y="120.5" class="code" data-part="instruction">{'<instruction>'}{instruction}{'</instruction>'}</text>
            {/if}
          </g>
          <text x="18" y="142" class="code blue">{t('<selected_text>', '<selected_text>')}</text>
          <text x="130" y="142" class="detail">{t('= the writing to rewrite', '= 要改写的文字')}</text>
          <text x="18" y="157" class="code ok">{t('<typed_text>', '<typed_text>')}</text>
          <text x="130" y="157" class="detail">{t('= extra writing', '= 另外补打的字')}</text>
          <text x="18" y="172" class="code">{t('<instruction>', '<instruction>')}</text>
          <text x="130" y="172" class="detail">{t('= what to do', '= 说要做什么')}</text>
          {#if phase >= 3}
            <rect x="8" y="183" width="324" height="54" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="16" y="197" class="exlabel">{t('no selection: typed + spoke → typed is <selected_text>', '没选中：补打 + 说话 → 补打的字是 <selected_text>')}</text>
            <g data-rt="example-a-message">
              <text x="16" y="214" class="code"><tspan fill="var(--accent)">{'<selected_text>'}</tspan>{typedText}<tspan fill="var(--accent)">{'</selected_text>'}</tspan></text>
              <text x="16" y="229" class="code">{'<instruction>'}{instruction}{'</instruction>'}</text>
            </g>
          {/if}
          {#if phase >= 4}
            <rect x="8" y="240" width="324" height="38" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="16" y="254" class="exlabel">{t('no selection: typed only → typed is <instruction>', '没选中：只补打 → 补打的字是 <instruction>')}</text>
            <g data-rt="example-b-message">
              <text x="16" y="271" class="code">{'<instruction>'}{typedText}{'</instruction>'}</text>
            </g>
          {/if}
          {#if phase >= 5}
            <text data-rt="formula" x={W / 2} y="292" text-anchor="middle" class="formula">{t('selected_text → typed_text → instruction', 'selected_text → typed_text → instruction')}</text>
          {/if}
          {#if phase >= 6}
            <g data-rt="notes">
              <text x="12" y="311.5" class="pt">·</text>
              <text x="20" y="311.5" class="detail">{t('nothing selected or typed → the spoken instruction alone', '没选中也没补打 → 只有口述指令')}</text>
              <text x="12" y="326.5" class="pt">·</text>
              <text x="20" y="326.5" class="detail">{t('no typed or spoken instruction → nothing sent', '没补打也没口述指令 → 什么都不发')}</text>
            </g>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('write.go; compose.go (RewriteMessage).', '出处：write.go；compose.go（RewriteMessage）。')}</text>
        {/if}
      {/if}

      {#if step === 4}
        <text x={phone ? 14 : W / 2} y={phone ? 24 : 27} text-anchor={phone ? 'start' : 'middle'} class="title">{phone ? t('THE ANSWER · INSERTED', '答案 · 检查后插入') : t('THE ANSWER · THEN THE CHECKED INSERT', '答案 · 检查后插入')}</text>
        <text x={W / 2} y={phone ? 38 : 50} text-anchor="middle" class="subtitle">{phone ? t('answer into the card, then Chapter 7 checks paste it', '答案进卡片，第 7 章检查后贴回去') : t('the answer streams into the card, then the Ch. 7 checks paste it back', '答案流进卡片，第 7 章的检查再把它贴回去')}</text>
        {#if !phone}
          <rect x="20" y="70" width="310" height="190" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="36" y="96" class="label">{t('THE CARD', '答案卡')}</text>
          <rect x="36" y="108" width="278" height="58" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="175" y="142" text-anchor="middle" class="mono">{answerShown}</text>
          <text x="36" y="196" class="detail">{t('the answer arrives piece by piece', '答案一段一段出现')}</text>
          <rect x="390" y="70" width="310" height="190" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="406" y="96" class="label">{t('THE SAME APP · YOUR TEXT', '同一个 app · 你的文字')}</text>
          {#if phase < 5}
            <rect x="406" y="108" width="278" height="64" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="420" y="132" class="mono">{selL1}</text>
            <text x="420" y="152" class="mono">{selL2}</text>
            {#if phase >= 4}
              <text x="406" y="196" class="detail blue">{t('activate the app first → the Ch. 7 checks run', '先激活 app → 跑第 7 章的检查')}</text>
            {/if}
          {:else}
            <rect x="406" y="108" width="278" height="52" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="545" y="140" text-anchor="middle" class="mono">{answer}</text>
            <text x="406" y="196" class="detail ok">{t('✓ Ch. 7 checks passed', '✓ 第 7 章检查通过')}</text>
            <text x="406" y="218" class="detail">{t('pasted at the insertion point', '贴进了插入点')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="20" y="280" width="680" height="50" rx="10" fill={phase >= 5 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={phase >= 5 ? 'var(--gen)' : 'var(--accent)'} stroke-width="1.5" />
            <text x="36" y="302" class="label blue">{phase >= 5 ? t('✓ CHECKS PASSED · ANSWER PASTED', '✓ 检查通过 · 答案已贴上') : t('INSERT · THE ANSWER IS COMPLETE', '插入 · 答案已经完整')}</text>
            <text x="36" y="322" class="detail">{phase >= 5 ? t('the Ch. 7 checks ran again, then the answer went back into the same app', '第 7 章的检查又跑了一遍，然后答案回到同一个 app') : t('activate the original app first (the Ch. 7 checks), then paste', '先激活原来的 app（第 7 章的检查），再粘贴')}</text>
          {/if}
          {#if phase >= 5}
            <text x="28" y="370" class="pt">·</text>
            <text x="38" y="370" class="detail">{t('a refused insert keeps the answer in the card', '插入被拒绝时，答案留在卡片里')}</text>
            <text x="28" y="392" class="pt">·</text>
            <text x="38" y="392" class="detail">{t('a failed request stays in the card, to try again', '失败的请求留在卡片里，可以重试')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/session/write.go; session_answer.go; rewrite_box.go.', '出处：internal/session/write.go；session_answer.go；rewrite_box.go。')}</text>
        {:else}
          <rect x="10" y="44" width="280" height="90" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="22" y="58" class="label">{t('THE CARD', '答案卡')}</text>
          <rect x="20" y="64" width="260" height="38" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="150" y="88" text-anchor="middle" class="mono">{answerShown}</text>
          <text x="22" y="122" class="detail">{t('arrives piece by piece', '一段一段出现')}</text>
          <rect x="10" y="138" width="280" height="96" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="22" y="152" class="label">{t('THE SAME APP · YOUR TEXT', '同一个 app · 你的文字')}</text>
          {#if phase < 5}
            <rect x="20" y="160" width="260" height="38" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="28" y="176" class="mono">{selL1}</text>
            <text x="28" y="192" class="mono">{selL2}</text>
            {#if phase >= 4}
              <text x="22" y="220" class="detail blue">{t('activate app first → the Ch. 7 checks run', '先激活 app → 跑第 7 章的检查')}</text>
            {/if}
          {:else}
            <rect x="20" y="160" width="260" height="34" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="182" text-anchor="middle" class="mono">{answer}</text>
            <text x="22" y="220" class="detail ok">{t('✓ Ch. 7 checks passed · pasted', '✓ 第 7 章检查通过 · 已贴上')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="10" y="242" width="280" height="36" rx="10" fill={phase >= 5 ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={phase >= 5 ? 'var(--gen)' : 'var(--accent)'} stroke-width="1.5" />
            <text x="20" y="256" class="label blue">{phase >= 5 ? t('✓ CHECKS PASSED', '✓ 检查通过') : t('INSERT · ANSWER COMPLETE', '插入 · 答案已完整')}</text>
            <text x="20" y="272" class="detail">{phase >= 5 ? t('pasted at the insertion point', '贴进了插入点') : t('activate app first · Ch. 7 checks', '先激活 app · 第 7 章检查')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: write.go; session_answer.go.', '出处：write.go；session_answer.go。')}</text>
        {/if}
      {/if}

      {#if step === 5}
        <text x={phone ? 14 : W / 2} y={phone ? 22 : 27} text-anchor={phone ? 'start' : 'middle'} class="title">{phone ? t('AN EMPTY READ · ⌘C COPY', '空读取 · ⌘C 复制') : t('AN EMPTY READ · COPY WITH ⌘C IF ALLOWED', '空读取 · 允许才用 ⌘C 复制')}</text>
        <text x={W / 2} y={phone ? 36 : 50} text-anchor="middle" class="subtitle">{phone ? t('Accessibility returned nothing usable', '辅助功能读不到能用的文字') : t('when Accessibility returns nothing usable, the app may allow ⌘C', '辅助功能读不到能用的文字时，app 可能允许 ⌘C')}</text>
        {#if !phone}
          <rect x="20" y="68" width="680" height="154" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="36" y="92" class="label">{t('CASE B · EMPTY OR UNUSABLE READ', '情形 B · 空的或不能用的读取')}</text>
          <rect x="36" y="102" width="300" height="32" rx="6" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="4 3" />
          <text x="46" y="123" class="mono">{t('"" · "   " · U+FFFC', '"" · "   " · U+FFFC')}</text>
          {#if phase >= 1}
            <text x="36" y="158" class="detail">{t('blank, U+FFFC, or no text at all', '全空白、U+FFFC，或者没有文字')}</text>
            <text x="36" y="182" class="detail">{t('U+FFFC = the marker for a picture', 'U+FFFC = 代表一张图的记号')}</text>
            <text x="380" y="128" class="detail blue">{t('app allows ⌘C → copy', 'app 允许 ⌘C → 复制')}</text>
            <text x="380" y="152" class="detail">{t('editable caret or copy off → none', '可编辑光标或关掉复制 → none')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="20" y="234" width="680" height="36" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="36" y="257" class="detail">{t(`a fresh ⌘A selection can lag: wait ${VOXT_SELECTION_SETTLE_MS} ms, checking every ${VOXT_SELECTION_POLL_MS} ms`, `刚按的 ⌘A 选区可能慢半拍：等 ${VOXT_SELECTION_SETTLE_MS} ms，每 ${VOXT_SELECTION_POLL_MS} ms 看一次`)}</text>
          {/if}
          {#if phase >= 3}
            <rect x="20" y="278" width="680" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="36" y="302" class="label">{t('the copy, four beats', '复制四拍')}</text>
            <rect x="36" y="314" width="152" height="54" rx="8" fill={beatFill(0)} data-rt="beat-0" data-state={beatState(0)} stroke={beatStroke(0)} stroke-width={beatState(0) === 'now' ? 2.5 : 1} />
            <text x="48" y="334" class="detail">{t('1 · held shortcut', '1 · 按着的快捷键')}</text>
            <text x="48" y="356" class="detail">{t(`keys lift · ≤ ${VOXT_SELECTION_MODIFIER_WAIT_MS} ms`, `键松开 · ≤ ${VOXT_SELECTION_MODIFIER_WAIT_MS} ms`)}</text>
            <line x1="190" y1="341" x2="198" y2="341" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
            <rect x="202" y="314" width="152" height="54" rx="8" fill={beatFill(1)} data-rt="beat-1" data-state={beatState(1)} stroke={beatStroke(1)} stroke-width={beatState(1) === 'now' ? 2.5 : 1} />
            <text x="214" y="334" class="detail">{t('2 · snapshot', '2 · 给剪贴板')}</text>
            <text x="214" y="356" class="detail">{t('the clipboard', '拍一张照')}</text>
            <line x1="356" y1="341" x2="364" y2="341" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
            <rect x="368" y="314" width="152" height="54" rx="8" fill={beatFill(2)} data-rt="beat-2" data-state={beatState(2)} stroke={beatStroke(2)} stroke-width={beatState(2) === 'now' ? 2.5 : 1} />
            <text x="380" y="334" class="detail">{t('3 · ⌘C · wait for', '3 · ⌘C · 等变化')}</text>
            <text x="380" y="356" class="detail">{t(`a change · ≤ ${VOXT_SELECTION_COPY_MS} ms`, `等变化 · ≤ ${VOXT_SELECTION_COPY_MS} ms`)}</text>
            <line x1="522" y1="341" x2="530" y2="341" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
            <rect x="534" y="314" width="152" height="54" rx="8" fill={beatFill(3)} data-rt="beat-3" data-state={beatState(3)} stroke={beatStroke(3)} stroke-width={beatState(3) === 'now' ? 2.5 : 1} />
            <text x="546" y="334" class="detail">{t('4 · read it · put the', '4 · 读出来 · 把照片')}</text>
            <text x="546" y="356" class="detail">{t('snapshot back', '放回去')}</text>
            <text x="36" y="412" class="mono" data-rt="clipboard-line">{clipboardLine}</text>
          {/if}
          {#if phase >= 7}
            <text x="28" y="458" class="pt">·</text>
            <text x="38" y="458" class="detail">{t(`keys still down → the helper skips ⌘C and reads again every ${VOXT_SELECTION_RETRY_MS} ms (Rewrite reads while you speak)`, `键还按着 → helper 跳过 ⌘C，每 ${VOXT_SELECTION_RETRY_MS} ms 重读一次（改写时边说边读）`)}</text>
            <text x="28" y="482" class="pt">·</text>
            <text x="38" y="482" class="detail">{t(`the last read happens when the recording ends; a long selection's copy gets ${VOXT_REWRITE_COPY_MS} ms`, `最后一次读取在录音结束时；长选区的复制给 ${VOXT_REWRITE_COPY_MS} ms`)}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/session/run_selection.go; docs/helper-protocol.md.', '出处：internal/session/run_selection.go；docs/helper-protocol.md。')}</text>
        {:else}
          <rect x="10" y="42" width="320" height="112" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="20" y="56" class="label">{t('CASE B · EMPTY OR UNUSABLE READ', '情形 B · 空的或不能用的读取')}</text>
          <rect x="20" y="62" width="300" height="22" rx="6" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="4 3" />
          <text x="28" y="78" class="mono">{t('"" · "   " · U+FFFC', '"" · "   " · U+FFFC')}</text>
          {#if phase >= 1}
            <text x="20" y="96" class="detail">{t('blank, U+FFFC, or no text at all', '全空白、U+FFFC，或没有文字')}</text>
            <text x="20" y="111" class="detail">{t('U+FFFC = the marker for a picture', 'U+FFFC = 代表一张图的记号')}</text>
            <text x="20" y="126" class="detail blue">{t('app allows ⌘C → copy', 'app 允许 ⌘C → 复制')}</text>
            <text x="20" y="141" class="detail">{t('editable caret or copy off → none', '可编辑光标或关掉复制 → none')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="10" y="158" width="320" height="30" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="20" y="172" class="detail">{t('a fresh ⌘A selection can lag', '刚按的 ⌘A 选区可能慢半拍')}</text>
            <text x="20" y="186" class="detail">{t(`wait ${VOXT_SELECTION_SETTLE_MS} ms · check every ${VOXT_SELECTION_POLL_MS} ms`, `等 ${VOXT_SELECTION_SETTLE_MS} ms · 每 ${VOXT_SELECTION_POLL_MS} ms 看一次`)}</text>
          {/if}
          {#if phase >= 3}
            <rect x="10" y="192" width="320" height="112" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="20" y="206" class="label">{t('the copy, four beats', '复制四拍')}</text>
            {#each [
              t(`1 · held keys lift · ≤ ${VOXT_SELECTION_MODIFIER_WAIT_MS} ms`, `1 · 键松开 · ≤ ${VOXT_SELECTION_MODIFIER_WAIT_MS} ms`),
              t('2 · snapshot the clipboard', '2 · 给剪贴板拍照'),
              t(`3 · ⌘C · wait for a change · ≤ ${VOXT_SELECTION_COPY_MS} ms`, `3 · ⌘C · 等变化 · ≤ ${VOXT_SELECTION_COPY_MS} ms`),
              t('4 · read it · put the snapshot back', '4 · 读出 · 把照片放回'),
            ] as label, i}
              <rect x="20" y={214 + i * 18} width="300" height="15" rx="6" fill={beatFill(i)} data-rt={`beat-${i}`} data-state={beatState(i)} stroke={beatStroke(i)} stroke-width={beatState(i) === 'now' ? 2.5 : 1} />
              <text x="28" y={226 + i * 18} class="detail">{label}</text>
            {/each}
            <text x="20" y="296" class="mono" data-rt="clipboard-line">{clipboardLine}</text>
          {/if}
          {#if phase >= 7}
            <text x="12" y="316" class="detail">{t(`· keys down → skip ⌘C, retry every ${VOXT_SELECTION_RETRY_MS} ms`, `· 键还按着 → 跳过 ⌘C，每 ${VOXT_SELECTION_RETRY_MS} ms 重读`)}</text>
            <text x="12" y="331" class="detail">{t(`· last read at stop · long copy ${VOXT_REWRITE_COPY_MS} ms`, `· 最后读取在结束时 · 长选区复制 ${VOXT_REWRITE_COPY_MS} ms`)}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('run_selection.go; helper-protocol.md.', '出处：run_selection.go；helper-protocol.md。')}</text>
        {/if}
      {/if}

      {#if step === 6}
        <text x={phone ? 14 : W / 2} y={phone ? 18 : 27} text-anchor={phone ? 'start' : 'middle'} class="title">{phone ? t('TRANSLATE · A LANGUAGE', '翻译 · 指令换成一种语言') : t('TRANSLATE · A LANGUAGE AS THE INSTRUCTION', '翻译 · 指令换成一种语言')}</text>
        <text x={W / 2} y={phone ? 33 : 50} text-anchor="middle" class="subtitle">{t('the same route as Rewrite, one word changed', '和改写同一条路，只换了一个词')}</text>
        {#if !phone}
          <rect x="20" y="64" width="330" height="58" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="86" class="detail">{t('you speak → translate what you said', '你说话 → 翻译你说的')}</text>
          <text x="40" y="108" class="mono">{t('明天见 → See you tomorrow.', '明天见 → See you tomorrow.')}</text>
          <rect x="370" y="64" width="330" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="390" y="86" class="label">{t('SELECTION · NO SPEECH NEEDED', '选中 · 不需要说话')}</text>
          <text x="390" y="108" class="mono">{`source: ${sourceLine}`}</text>
          <text x="390" y="130" class="mono" class:eos={phase === 2}>{`answer: ${translateAnswer}`}</text>
          <text x="390" y="152" class="detail" class:eos={phase === 2}>{translateStatus}</text>
          {#if phase >= 1}
            <rect x="20" y="172" width="680" height="32" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="193" class="detail">{t('no language picked? the answer comes back in your main language', '没挑语言？答案译回你的主要语言')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="20" y="210" width="680" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="232" class="label">{t('LOOKS UNTRANSLATED? THREE SIGNS · SOURCE IN ANOTHER SCRIPT', '看着没译？原文是另一种文字时的三种迹象')}</text>
            <text x="48" y="254" class="pt">·</text>
            <text x="58" y="254" class="detail">{t("the answer is the source again (a source already in the target's script, e.g. Chinese into Chinese, is never judged)", '答案和原文一模一样（原文已经是目标文字，如中文译中文，就不判）')}</text>
            <text x="48" y="274" class="pt">·</text>
            <text x="58" y="274" class="detail">{t('the whole source beside it · a name kept in brackets, like 谷歌（Google）, is fine', '原文整段在旁边 · 像 谷歌（Google）这样带括号留下的名字不算')}</text>
            <text x="48" y="294" class="pt">·</text>
            <text x="58" y="294" class="detail">{t('it is mostly in the wrong script · 〈指令〉tags are not a sign · normal → accept, echo → retry', '大部分不是目标文字 · 〈指令〉标签不是迹象 · 正常 → 接受，重复 → 再问')}</text>
          {/if}
          {#if phase >= 3}
            <text x={W / 2} y="326" text-anchor="middle" class="label blue">{t('one Strict retry · two failure branches', '同一个 Strict 重试 · 两条失败分支')}</text>
            <rect x="20" y="334" width="330" height="56" rx="10" fill={phase >= 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 4 ? 2 : 1.5} />
            <text x="40" y="352" class="label">{t('REQUEST FAILS', '请求失败')}</text>
            <rect x="370" y="334" width="330" height="56" rx="10" fill={phase >= 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 4 ? 2 : 1.5} />
            <text x="390" y="352" class="label">{t('RETURNS THE ECHO', '又回同样的回显')}</text>
          {/if}
          {#if phase >= 4}
            <text x="40" y="368" class="detail">{t('first answer kept', '第一个答案留着')}</text>
            <text x="40" y="384" class="detail">{t('→ the same final check', '→ 同一道最后检查')}</text>
            <text x="390" y="368" class="detail">{t('same echo back', '同样的回显')}</text>
            <text x="390" y="384" class="detail">{t('→ the same final check', '→ 同一道最后检查')}</text>
          {/if}
          {#if phase >= 5}
            <line x1="185" y1="390" x2="300" y2="404" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
            <line x1="535" y1="390" x2="420" y2="404" stroke="var(--muted)" stroke-width="1.5" marker-end="url(#rt-arrow)" />
            <rect x="150" y="404" width="420" height="40" rx="10" fill="var(--eos-soft)" stroke="var(--eos)" stroke-width="2" />
            <text x="360" y="422" text-anchor="middle" class="detail">{t('final check: still an echo + wrong script', '最后检查：还是回显 + 文字不对')}</text>
            <text x="360" y="438" text-anchor="middle" class="label" fill="var(--eos)">{t('→ FAILED · no insert', '→ FAILED · 不插入')}</text>
            <text x="28" y="464" class="pt">·</text>
            <text x="38" y="464" class="detail">{t('you can now tell: read the selection first · no typed or spoken instruction → nothing sent', '现在能判断：先读选区 · 没补打也没说话 → 不发')}</text>
            <text x="28" y="484" class="pt">·</text>
            <text x="38" y="484" class="detail">{t('the answer comes back to the card · Ch. 7 checks run before paste · one Strict retry fixes echoes', '答案先回卡片 · 插入前跑第 7 章检查 · Strict 重试处理回显')}</text>
            <text x={W / 2} y="516" text-anchor="middle" class="cut">{t('Next: how does one spoken trigger type a whole saved passage?', '下一章：说一句暗号，怎样打出存好的一整段？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/session/write.go; internal/compose/translate.go.', '出处：internal/session/write.go；internal/compose/translate.go。')}</text>
        {:else}
          <rect x="8" y="36" width="150" height="32" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="16" y="49" class="detail">{t('you speak → translate it', '你说话 → 翻译它')}</text>
          <text x="16" y="64" class="mono">{t('明天见 → See you…', '明天见 → See you…')}</text>
          <rect x="162" y="36" width="170" height="62" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="170" y="49" class="label">{t('SELECTION · NO SPEECH', '选中 · 不需要说话')}</text>
          <text x="170" y="64" class="mono">{`source: ${sourceLine}`}</text>
          <text x="170" y="79" class="mono" class:eos={phase === 2}>{`answer: ${translateAnswer}`}</text>
          <text x="170" y="94" class="detail" class:eos={phase === 2}>{translateStatus}</text>
          {#if phase >= 1}
            <rect x="8" y="102" width="324" height="20" rx="8" fill="var(--bg)" stroke="var(--fg)" />
            <text x="16" y="116" class="detail">{t('no language picked? back in your main language', '没挑语言？译回你的主要语言')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="8" y="126" width="324" height="72" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="16" y="139" class="label">{t('THREE SIGNS · OTHER-SCRIPT SOURCE', '三种迹象 · 原文另一种文字')}</text>
            <text x="14" y="154" class="pt">·</text>
            <text x="24" y="154" class="detail">{t('= source again (not Chinese→Chinese)', '和原文一样（中文译中文不算）')}</text>
            <text x="14" y="169" class="pt">·</text>
            <text x="24" y="169" class="detail">{t('whole source beside it; a bracketed name is fine', '原文整段在旁；括号里的名字不算')}</text>
            <text x="14" y="184" class="pt">·</text>
            <text x="24" y="184" class="detail">{t('mostly wrong script · tags: normal→accept, echo→retry', '大多不是目标文字 · 标签：正常→接受，重复→再问')}</text>
          {/if}
          {#if phase >= 3}
            <text x={W / 2} y="212" text-anchor="middle" class="label blue">{t('one Strict retry · two failure branches', '同一个 Strict 重试 · 两条失败分支')}</text>
            <rect x="8" y="218" width="160" height="40" rx="10" fill={phase >= 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 4 ? 2 : 1.5} />
            <text x="16" y="233" class="label">{t('REQUEST FAILS', '请求失败')}</text>
            <rect x="172" y="218" width="160" height="40" rx="10" fill={phase >= 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 4 ? 2 : 1.5} />
            <text x="180" y="233" class="label">{t('RETURNS THE ECHO', '又回同样的回显')}</text>
          {/if}
          {#if phase >= 4}
            <text x="16" y="249" class="detail">{t('first answer → same check', '第一个答案留着 → 同一道检查')}</text>
            <text x="180" y="249" class="detail">{t('same echo → same check', '同样的回显 → 同一道检查')}</text>
          {/if}
          {#if phase >= 5}
            <rect x="8" y="264" width="324" height="22" rx="8" fill="var(--eos-soft)" stroke="var(--eos)" stroke-width="2" />
            <text x="16" y="279" class="detail">{t('final check: echo + wrong script → FAILED · no insert', '最后检查：回显 + 文字不对 → FAILED · 不插入')}</text>
            <text x="16" y="295" class="detail">{t('· read first · ⌘C only if empty and allowed', '· 先读选区 · 空的且允许才用 ⌘C')}</text>
            <text x="16" y="310" class="detail">{t('· no words → nothing sent · one Strict retry', '· 没补打也没说话 → 不发 · 一次 Strict 重试')}</text>
            <text x={W / 2} y="328" text-anchor="middle" class="cut">{t('Next: one spoken trigger types a saved passage?', '下一章：一句暗号打出存好的一整段？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('write.go; translate.go.', '出处：write.go；translate.go。')}</text>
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
  .exlabel { font-size: 12px; font-weight: 600; fill: var(--fg); }
  .detail { font-size: 11px; fill: var(--fg); }
  .cut { font-size: 12px; font-weight: 650; fill: var(--accent); }
  .formula { font-family: var(--mono); font-size: 12px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 11.5px; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 11.5px; fill: var(--fg); }
  .blue { fill: var(--accent); }
  .ok { fill: var(--gen); }
  .eos { fill: var(--eos); }
  .footnote { font-size: 10.5px; }
  .pt { font-size: 11px; fill: var(--muted); }
  .motion-focus { pointer-events: none; transition: x 240ms, y 240ms, width 240ms, height 240ms; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .exlabel, .detail, .cut, .formula, .footnote { font-size: 11px; }
    .mono { font-size: 10.5px; }
    .code { font-size: 11px; }
  }
</style>
