<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_CARD_COPY_MARK_S,
    VOXT_SESSION_TITLE_MAX,
    VOXT_SESSION_SHORT_MAX,
    VOXT_SESSION_TITLE_INPUT,
    VOXT_SESSION_TITLE_TIMEOUT_S,
    VOXT_SESSION_NAME_MAX,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Every answer keeps a card. It holds the result, what it worked on, and its buttons.',
    captionZh: '每个答案都留一张卡。卡里有结果、加工过的文字和按钮。',
  }, {
    caption: 'A covered card waits underneath and comes back on its own. Only one card waits in this session.',
    captionZh: '被盖住的卡在下面等，路空了自己回来。这个会话只留一张等待卡。',
  }, {
    caption: "Each session keeps its card; in the card's app Rewrite may continue its answer. Elsewhere, or with nothing to continue, it starts a new session unless this is empty.",
    captionZh: '每个会话各留一张卡；卡片那个 app 里改写接着答案问。在别处，或没有答案可接，就开新会话；这段还空着就直接用它。',
  }, {
    caption: 'Option+Tab switches sessions. A streaming answer finishes in the background, in its own session.',
    captionZh: 'Option+Tab 切换会话。还在写的回答转去后台，在自己的会话里写完。',
  }, {
    caption: 'A session is titled after its first instruction. The model sums it up; your own name stays.',
    captionZh: '会话用第一条指令起标题。模型会概括它；你改的名字一直在。',
  }, {
    caption: 'With history on, sessions survive a restart. With it off, they end when Voxt quits.',
    captionZh: '历史开着，重启后会话还在。历史关着，退出 Voxt 时会话结束。',
  }];
  const ariaLabels = [{
    en: 'The picture builds in order: a question strip recalls chapter 18, you rewrote and got a good answer, then started the next thing, so where does the card go. An answer card appears, a Rewrite in Mail, and fills: first its result bar, then the words result · the answer, then what it worked on, then the one turn it ran. A panel lists the five things its buttons do: copy with a two-second mark, insert back into the app it started in, try again in another language, follow up on this conversation, close. Then two of them play on the same card: copy marks a ✓ for two seconds, and insert hides the card while it pastes into Mail and brings it back when the paste is not confirmed. Then try again answers the same text in another language, and follow-up starts a second turn that is still arriving. Close removes the whole card and cancels that follow-up, so the card is gone. A separate recap box keeps the chain copy ✓ 2 s → insert hides card → paste unconfirmed → back, and a chapter map lists the five steps to come; the first question asks where a covered card goes.',
    zh: '画面按顺序形成：一个问题条回顾第 18 章，你改写出一个好答案，然后去做下一件事，卡片去哪儿了。一张答案卡出现，是在 Mail 里的一次改写，然后一格一格填满：先是结果条，再是「结果 · 答案」这行字，然后是它加工的文字，最后是它跑过的那一轮。一个面板列出按钮能做的五件事：复制并亮勾两秒、插回开始的 app、换个语言再问、就这段对话追问、关闭。然后其中两件在同一张卡上演一遍：复制亮起一个勾两秒，插入时卡片先藏起来贴进 Mail，粘贴没确认就回来。接着再问一次用同样的文字换另一种语言作答，追问开始第 2 轮、还在写。关闭移除整张卡并取消这次追问，所以卡没了。一个单独的回顾框保留这条链：复制 ✓ 2 秒 → 插入时卡先藏 → 没确认 → 回来；一张本章地图列出后面五步，第一个问题问：被盖住的卡片去哪儿。',
  }, {
    en: 'The picture builds in order, a fresh example (not the card Step 1 closed): a new Card A, a rewrite answer, sits open; you start a Translate that is not a follow-up, so card A slides down into a dashed grey box that waits underneath, untouched. You cancel the Translate before it answers, so it leaves no card, and the same card A slides back up into its old place. A rule box says only one card waits in this session: a newer waiting card takes the older card\'s place. The same Card A then shows the limit: while it waits, a newer card B arrives, takes that one waiting slot, and Card A is dropped. The final state keeps the chain: Card A waits, the covering Translate leaves no card, Card A returns, and a newer card replaces Card A in the slot. A question strip asks how to keep two conversations at once, in Mail and in Slack.',
    zh: '画面按顺序形成，一个新的例子（不是第 1 步关掉的那张卡）：一张新的卡片 A 是一次改写答案，开着；你开始一次不是追问的翻译，同一张卡片 A 就往下滑进一个虚线灰框，在下面等着，原样不动。你在翻译写出答案前取消它，它没留下卡片，同一张卡片 A 又滑回原来的位置。一条规则说这个会话只留一张等待卡：更新的等待卡顶掉旧的。还是同一张卡片 A 演这条限制：它等着时，一张更新的卡片 B 来了，占住那唯一的等待位，卡片 A 被丢掉。末态保留这条链：卡片 A 进等待位、覆盖的翻译会话没留下卡、卡片 A 回来、更新的卡在等待位顶掉卡片 A。一个问题条问：怎样同时留住 Mail 和 Slack 里的两段对话。',
  }, {
    en: 'The picture builds in order: a settings strip shows the Sessions switch, experimental and off by default, where one session behaves as before. A rule says that with sessions on, a Rewrite in the card\'s own app may continue the card\'s answer; elsewhere, or with nothing to continue, it starts a new session once this one was used, and the last one keeps its card. An answer card appears with a session row under its title: one chip numbered one with a delete mark, and a plus. A Rewrite press adds a second chip and makes it current, as a strip says Rewrite, Translate and Transcribe run in the current session, each keeping its own card, waiting card and conversation. The recording pill reads Session 2, and the menu bar lists both sessions, the current one checked.',
    zh: '画面按顺序形成：一条设置带显示会话开关，实验功能、默认关闭，关闭时一个会话和原来一样。一条规则说打开会话后，在卡片自己的 app 里按改写可能接着卡片的答案问；在别处、或没有答案可接时，才会在本会话用过之后开一个新会话，上一个留着它的卡。一张答案卡出现，标题下面有一行会话：编号 1 一个标签，带删除叉，行尾一个加号。按一次改写就多出第二个标签并成为当前，一条带子说改写、翻译、转录都在当前会话里跑，各留自己的卡、等待的卡和对话。录音条写着 Session 2，菜单栏列出两个会话，当前的打勾。',
  }, {
    en: 'The picture builds in order: the ways to switch, Option+Tab by default, a click on a chip, or the menu bar. Two session panels appear, session 1 current, each with its own card. The highlight moves to session 2: session 1 parks its card untouched, and session 2 gets its own back. A note says a session without a card shows the empty card, where the next Rewrite, Translate or Transcribe will run, and a strip lists when switching does nothing: recording, recognizing, a paste inserting. Session 2 starts an answer and its card says the answer is still arriving. You switch back to session 1 anyway: session 2 is parked but keeps writing in the background, and a strip says so. The answer finishes while session 2 is parked, and its card waits there. A last strip says the delete mark removes the current session with its cards, the only one becomes a new empty one, and its streaming answer is cancelled.',
    zh: '画面按顺序形成：切换的办法，默认 Option+Tab、点一个标签、或菜单栏。两块会话面板出现，会话 1 是当前，各自带着自己的卡。高亮移到会话 2：会话 1 的卡原样收起，会话 2 拿回自己的卡。一条说明说没有卡的会话显示一张空卡，下一次改写、翻译或转录就在这里跑，一条带子列出不切换的时刻：录音、识别、粘贴插入中。会话 2 开始写一个回答，它的卡写着回答还在写。你照样切回会话 1：会话 2 收起，但在后台继续写，一条带子说明这一点。会话 2 还没回来时回答就写完了，卡在那里等你。最后一条说删除叉删掉当前会话和它的卡，删唯一的一个会换成新的空会话，它正在写的回答被取消。',
  }, {
    en: 'The picture builds in order: a first instruction arrives and a chip shows its head as the title at once, eighteen columns on the current chip, eight on the others, a Chinese character taking two. Rewrite\'s language model is asked for a few words, at most five, in the message\'s language, and its answer replaces the head on the same chip. The boundaries of that ask: it runs outside the session, only the instruction goes out, the first thousand characters, fifteen seconds at most, and a failure or no model leaves the head. A double click turns the chip into an empty field, the automatic title Tuesday reply left grey as its placeholder, at most forty characters; it fills with a name you type, here Ann reply, which is marked as your name. A last line says a name you gave is never replaced, and an untitled session shows New session.',
    zh: '画面按顺序形成：第一条指令到达，一个标签立刻把开头显示成标题，当前标签最多十八列，其他标签八列，一个汉字占两列。改写的语言模型被要求概括几个词，最多五个，用消息的语言，它的回答就在同一个标签上替换掉开头。这个请求的边界：在会话之外跑，只把指令发出去，取前一千个字符，最多十五秒，失败或没有模型就留下开头。双击让标签变成一个空输入框，自动标题 Tuesday reply 以灰色留在框里当占位，最多四十字；你打的名字填进去，例子是 Ann reply，并标明这是你起的名字。最后一行说你改的名字不会被替换，没有标题的会话显示「新会话」。',
  }, {
    en: 'The picture builds in order: a box lists what is saved with history on, the sessions document holding the order, the titles, your names, the current one, and each card\'s conversation id. A second box says the cards\' text is rebuilt from History, which stays the only copy: delete an entry while its card is open and the card stays on screen and a name you gave stays, while its automatic title goes only when that conversation has no history entries left; after a restart, a turn left in the history still rebuilds the card, while with none left it cannot come back. A strip says at start no card pops up: the rebuilt card waits until called, and a half-written answer is not resumed. A strip says that with history off, or sessions off, nothing is written and saved sessions are deleted at once, so sessions end when Voxt quits, and Clear history ends the other sessions. The closing question asks what travels to another Mac and what stays.',
    zh: '画面按顺序形成：一个框列出历史开着时存下的东西，sessions 文档装着顺序、标题、你改的名字、当前是哪一个，以及每张卡属于哪段对话。第二个框说卡片的文字从历史里重建，历史 = 过去听写的清单：卡片开着时删掉它那条记录，卡片留在屏幕上，你改的名字还在；只有这段对话一条历史都不剩，才去掉自动标题。重启后，历史里还剩轮次时仍能重建卡片；一条不剩时才回不来。一条带子说启动时没有卡片自己弹出：重建的卡等你叫它，写了一半的回答不会续写。一条带子说历史关着或会话关着时，什么都不写，已存的立刻删除，所以退出 Voxt 时会话结束，清除历史会结束其他会话。收尾问题问：换一台 Mac，什么跟着走，什么留下。',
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
  const H = $derived((phone ? [726, 600, 806, 946, 846, 870] : [560, 560, 560, 560, 560, 560])[step]);
  const LP_PHONE = [682, 566, 762, 902, 792, 816];

  const PHASE_COUNTS = [14, 8, 6, 9, 5, 6];
  const PHASE_MS = 900;
  const COPY_HOLD_MS = VOXT_CARD_COPY_MARK_S * 1000;
  const REST_MS = 2200;
  // Step 1 holds the copy mark for the real 2 s before insert replaces it.
  const dwellMs = (s: number, i: number) => (s === 0 && i === 6 ? COPY_HOLD_MS : PHASE_MS);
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
      let acc = 0;
      for (let i = 1; i < count; i++) {
        acc += dwellMs(s, i - 1);
        timers.push(setTimeout(() => (phase = i), acc));
      }
      const ms = acc + dwellMs(s, count - 1) + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const motionFrames = (isPhone: boolean, s: number): { x: number; y: number; w: number; h: number }[] => (isPhone ? [
    [{ x: 15, y: 58, w: 270, h: 70 }, { x: 15, y: 144, w: 270, h: 180 }, { x: 15, y: 144, w: 270, h: 180 }, { x: 15, y: 144, w: 270, h: 180 }, { x: 15, y: 144, w: 270, h: 180 }, { x: 15, y: 340, w: 270, h: 190 }, { x: 15, y: 144, w: 270, h: 180 }, { x: 15, y: 144, w: 270, h: 180 }, { x: 15, y: 144, w: 270, h: 180 }, { x: 15, y: 144, w: 270, h: 180 }, { x: 15, y: 144, w: 270, h: 180 }, { x: 15, y: 144, w: 270, h: 180 }, { x: 15, y: 144, w: 270, h: 180 }, { x: 15, y: 552, w: 270, h: 90 }],
    [{ x: 15, y: 58, w: 270, h: 130 }, { x: 15, y: 200, w: 270, h: 138 }, { x: 15, y: 58, w: 270, h: 130 }, { x: 15, y: 58, w: 270, h: 130 }, { x: 15, y: 350, w: 270, h: 110 }, { x: 15, y: 58, w: 270, h: 272 }, { x: 15, y: 58, w: 270, h: 272 }, { x: 15, y: 470, w: 270, h: 100 }],
    [{ x: 15, y: 58, w: 270, h: 100 }, { x: 15, y: 174, w: 270, h: 100 }, { x: 15, y: 290, w: 270, h: 190 }, { x: 15, y: 290, w: 270, h: 190 }, { x: 15, y: 496, w: 270, h: 130 }, { x: 15, y: 642, w: 270, h: 114 }],
    [{ x: 15, y: 58, w: 270, h: 100 }, { x: 15, y: 174, w: 270, h: 150 }, { x: 15, y: 174, w: 270, h: 150 }, { x: 15, y: 340, w: 270, h: 100 }, { x: 15, y: 456, w: 270, h: 100 }, { x: 155, y: 174, w: 130, h: 150 }, { x: 15, y: 174, w: 270, h: 150 }, { x: 155, y: 174, w: 130, h: 150 }, { x: 15, y: 718, w: 270, h: 130 }],
    [{ x: 15, y: 58, w: 270, h: 160 }, { x: 15, y: 58, w: 270, h: 160 }, { x: 15, y: 360, w: 270, h: 130 }, { x: 15, y: 58, w: 270, h: 160 }, { x: 15, y: 652, w: 270, h: 100 }],
    [{ x: 15, y: 58, w: 270, h: 160 }, { x: 15, y: 234, w: 270, h: 134 }, { x: 15, y: 384, w: 270, h: 150 }, { x: 15, y: 384, w: 270, h: 150 }, { x: 15, y: 58, w: 270, h: 160 }, { x: 15, y: 714, w: 270, h: 70 }],
  ] : [
    [{ x: 20, y: 66, w: 680, h: 54 }, { x: 20, y: 136, w: 400, h: 220 }, { x: 20, y: 136, w: 400, h: 220 }, { x: 20, y: 136, w: 400, h: 220 }, { x: 20, y: 136, w: 400, h: 220 }, { x: 440, y: 136, w: 260, h: 220 }, { x: 20, y: 136, w: 400, h: 220 }, { x: 20, y: 136, w: 400, h: 220 }, { x: 20, y: 136, w: 400, h: 220 }, { x: 20, y: 136, w: 400, h: 220 }, { x: 20, y: 136, w: 400, h: 220 }, { x: 20, y: 136, w: 400, h: 220 }, { x: 20, y: 136, w: 680, h: 220 }, { x: 20, y: 390, w: 680, h: 110 }],
    [{ x: 20, y: 66, w: 320, h: 150 }, { x: 20, y: 236, w: 320, h: 150 }, { x: 370, y: 66, w: 330, h: 150 }, { x: 20, y: 66, w: 320, h: 150 }, { x: 20, y: 388, w: 680, h: 60 }, { x: 20, y: 66, w: 680, h: 314 }, { x: 20, y: 66, w: 680, h: 314 }, { x: 20, y: 456, w: 680, h: 74 }],
    [{ x: 20, y: 66, w: 680, h: 64 }, { x: 20, y: 146, w: 680, h: 64 }, { x: 20, y: 226, w: 680, h: 140 }, { x: 20, y: 226, w: 680, h: 140 }, { x: 20, y: 382, w: 680, h: 64 }, { x: 20, y: 462, w: 680, h: 60 }],
    [{ x: 20, y: 66, w: 680, h: 56 }, { x: 20, y: 138, w: 680, h: 120 }, { x: 20, y: 138, w: 680, h: 120 }, { x: 20, y: 270, w: 680, h: 52 }, { x: 20, y: 334, w: 680, h: 52 }, { x: 380, y: 138, w: 320, h: 120 }, { x: 20, y: 138, w: 680, h: 120 }, { x: 380, y: 138, w: 320, h: 120 }, { x: 20, y: 474, w: 680, h: 52 }],
    [{ x: 20, y: 66, w: 680, h: 110 }, { x: 20, y: 66, w: 680, h: 110 }, { x: 20, y: 288, w: 680, h: 80 }, { x: 20, y: 66, w: 680, h: 110 }, { x: 20, y: 470, w: 680, h: 60 }],
    [{ x: 20, y: 66, w: 330, h: 180 }, { x: 370, y: 66, w: 330, h: 180 }, { x: 20, y: 262, w: 680, h: 76 }, { x: 20, y: 262, w: 680, h: 76 }, { x: 20, y: 66, w: 330, h: 180 }, { x: 20, y: 448, w: 680, h: 72 }],
  ])[s];
  const frames = $derived(motionFrames(phone, step));
  const focus = $derived(frames[Math.min(phase, frames.length - 1)]);
  const cardDY = $derived(step === 1 ? (phone ? [0, 146, 146, 0, 0, 0] : [0, 174, 174, 0, 0, 0])[Math.min(phase, 5)] : 0);
  const cardWaiting = $derived(step === 1 && phase >= 1 && phase <= 2);
  const s1Current = $derived(phase < 2 || phase >= 6);
  const s2Current = $derived(phase >= 2 && phase < 6);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="ac-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('ONE CARD PER ANSWER', '每个答案一张卡')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('what a card holds, and what its buttons do', '卡里装什么，按钮做什么')}</text>
        {#if !phone}
          <rect x="20" y="66" width="680" height="54" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="88" class="label">{t('FROM CH. 18', '从第 18 章来')}</text>
          <text x="40" y="108" class="detail">{t('a good Rewrite answer, then the next thing — where does the card go?', '改写出一个好答案，然后做下一件事 —— 卡片去哪儿了？')}</text>
          {#if phase >= 1 && phase !== 7 && phase < 11}
            <rect x="20" y="136" width="400" height="220" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="162" class="label">{t('ANSWER CARD · REWRITE IN MAIL', '答案卡 · 在 Mail 里改写')}</text>
            <rect x="40" y="172" width={phase >= 2 ? 360 : 120} height="22" rx="5" fill="var(--accent-soft)" />
          {/if}
          {#if phase >= 2 && phase !== 7 && phase < 11}
            <text x="40" y="216" class="detail">{phase >= 9 ? t('result · the answer, in another language', '结果 · 答案，换成另一种语言') : t('result · the answer', '结果 · 答案')}</text>
          {/if}
          {#if phase >= 3 && phase !== 7 && phase < 11}
            <text x="40" y="244" class="detail">{t('worked on: the paragraph you selected', '加工过：你选中的那一段')}</text>
          {/if}
          {#if phase >= 4 && phase !== 7 && phase < 11}
            <text x="40" y="272" class="detail">{t('turn 1 · make this shorter → the answer', '第 1 轮 · 缩短一点 → 答案')}</text>
            <text x="40" y="306" class="detail">{phase >= 10 ? t('turn 2 · … still writing…', '第 2 轮 · … 还在写…') : t('a failed one shows why instead', '失败的卡则写明原因')}</text>
          {/if}
          {#if phase >= 5 && phase !== 7 && phase < 11}
            <text x="40" y="330" class="label blue">{phase === 10 ? t('follow-up · a second turn is still arriving', '追问 · 第 2 轮还在写') : phase === 9 ? t('try again · the same text, another language', '再问一次 · 同样的文字，另一种语言') : phase === 8 ? t('paste not confirmed → card comes back', '粘贴没确认 → 卡回来了') : phase === 6 ? t(`✓ copied · the ✓ shows ${VOXT_CARD_COPY_MARK_S} s`, `✓ 已复制 · 勾亮 ${VOXT_CARD_COPY_MARK_S} 秒`) : t('result (or why) · input · turns', '结果（或原因）· 输入 · 轮次')}</text>
          {/if}
          {#if phase >= 5 && phase < 12}
            <rect x="440" y="136" width="260" height="220" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="460" y="162" class="label">{t('ITS BUTTONS', '它的按钮')}</text>
            <text x="460" y="192" class={phase === 6 ? 'detail blue' : 'detail'}>{t(`copy · the ✓ shows ${VOXT_CARD_COPY_MARK_S} s`, `复制 · 勾亮 ${VOXT_CARD_COPY_MARK_S} 秒`)}</text>
            <text x="460" y="220" class={phase === 7 || phase === 8 ? 'detail blue' : 'detail'}>{t('insert · back into its app', '插入 · 回到开始的 app')}</text>
            <text x="460" y="248" class={phase === 9 ? 'detail blue' : 'detail'}>{t('try again · another language', '再问一次 · 换个语言')}</text>
            <text x="460" y="276" class={phase === 10 ? 'detail blue' : 'detail'}>{t('follow-up · on this conversation', '追问 · 接着这段对话')}</text>
            <text x="460" y="304" class={phase === 11 ? 'detail blue' : 'detail'}>{t('close', '关闭')}</text>
          {/if}
          {#if phase === 7}
            <rect x="20" y="136" width="400" height="220" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 5" />
            <text x="40" y="162" class="label muted">{t('CARD A · INSERTING', '卡片 A · 插入中')}</text>
            <text x="40" y="210" class="detail">{t('the card hides while it pastes', '粘贴时卡片先藏起来')}</text>
            <text x="40" y="234" class="detail">{t('into Mail, the app it started in', '贴进 Mail，它开始的那个 app')}</text>
            <text x="40" y="286" class="detail">{t('if the paste is not confirmed, back it comes', '粘贴没确认的话，它就回来')}</text>
          {/if}
          {#if phase === 11}
            <rect x="20" y="136" width="400" height="220" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 5" />
            <text x="40" y="162" class="label muted">{t('CARD CLOSED', '卡片已关闭')}</text>
            <text x="40" y="210" class="detail">{t('close clears this card: result, input, turns', '关闭清掉这张卡：结果、输入、轮次')}</text>
            <text x="40" y="234" class="detail">{t('the follow-up it was writing is cancelled', '它还在写的追问被取消')}</text>
            <text x="40" y="258" class="detail">{t('this answer card is gone', '这张答案卡没了')}</text>
            <text x="40" y="286" class="detail">{t('a different waiting card can still come back (Step 2)', '别的等待卡仍可能回来（第 2 步）')}</text>
          {/if}
          {#if phase >= 12}
            <rect x="20" y="136" width="680" height="220" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="40" y="162" class="label blue">{t('RECAP · ONE CARD, FIVE BUTTONS', '回顾 · 一张卡，五个按钮')}</text>
            <text x="40" y="196" class="detail">{t('copy ✓ 2 s → insert hides card → paste unconfirmed → back', '复制 ✓ 2 秒 → 插入时卡先藏 → 没确认 → 回来')}</text>
            <text x="40" y="228" class="detail">{t('try again → another language · follow-up → still writing · close → card gone', '再问一次 → 另一种语言 · 追问 → 还在写 · 关闭 → 卡没了')}</text>
          {/if}
          {#if phase >= 13}
            <text x="28" y="398" class="pt">·</text>
            <text x="38" y="398" class="detail">{t('this chapter: a covered card waits (2) · sessions (3) · switching (4)', '本章：被盖住的卡会等（2）· 会话（3）· 切换（4）')}</text>
            <text x="28" y="420" class="pt">·</text>
            <text x="38" y="420" class="detail">{t('titles (5) · restart and the history switch (6)', '标题（5）· 重启与历史开关（6）')}</text>
            <text x={W / 2} y="466" text-anchor="middle" class="cut">{t('next: a fresh Card A gets covered —', '下一个例子：一张新的卡片 A 被盖住 ——')}</text>
            <text x={W / 2} y="490" text-anchor="middle" class="cut">{t('where does it go?', '它去哪儿了？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: session_answer.go; session_restore.go.', '出处：session_answer.go；session_restore.go。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="70" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="80" class="label">{t('FROM CH. 18', '从第 18 章来')}</text>
          <text x="30" y="104" class="detail">{t('a good answer, then the next', '一个好答案，然后做下一件事')}</text>
          <text x="30" y="122" class="detail">{t('thing — where does the card go?', '—— 卡片去哪儿了？')}</text>
          {#if phase >= 1 && phase !== 7 && phase < 11}
            <rect x="15" y="144" width="270" height="180" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="168" class="label">{t('ANSWER CARD · REWRITE', '答案卡 · 在 Mail 里改写')}</text>
            <rect x="30" y="184" width={phase >= 2 ? 240 : 80} height="18" rx="5" fill="var(--accent-soft)" />
          {/if}
          {#if phase >= 2 && phase !== 7 && phase < 11}
            <text x="30" y="218" class="detail">{phase >= 9 ? t('result · the answer, in another language', '结果 · 答案，换成另一种语言') : t('result · the answer', '结果 · 答案')}</text>
          {/if}
          {#if phase >= 3 && phase !== 7 && phase < 11}
            <text x="30" y="248" class="detail">{t('worked on: the paragraph', '加工过：你选中的那一段')}</text>
          {/if}
          {#if phase >= 4 && phase !== 7 && phase < 11}
            <text x="30" y="276" class="detail">{t('turn 1 · shorter → the answer', '第 1 轮 · 缩短 → 答案')}</text>
            <text x="30" y="306" class="detail">{phase >= 10 ? t('turn 2 · … still writing…', '第 2 轮 · … 还在写…') : t('a failed one shows why', '失败的卡写明原因')}</text>
          {/if}
          {#if phase >= 5 && phase < 12}
            <rect x="15" y="340" width="270" height="190" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="364" class="label">{t('ITS BUTTONS', '它的按钮')}</text>
            <text x="30" y="390" class={phase === 6 ? 'detail blue' : 'detail'}>{t(`copy · the ✓ shows ${VOXT_CARD_COPY_MARK_S} s`, `复制 · 勾亮 ${VOXT_CARD_COPY_MARK_S} 秒`)}</text>
            <text x="30" y="414" class={phase === 7 || phase === 8 ? 'detail blue' : 'detail'}>{t('insert · back into its app', '插入 · 回到开始的 app')}</text>
            <text x="30" y="438" class={phase === 9 ? 'detail blue' : 'detail'}>{t('try again · another language', '再问一次 · 换个语言')}</text>
            <text x="30" y="462" class={phase === 10 ? 'detail blue' : 'detail'}>{t('follow-up · this conversation', '追问 · 接着这段对话')}</text>
            <text x="30" y="486" class={phase === 11 ? 'detail blue' : 'detail'}>{t('close', '关闭')}</text>
            {#if phase !== 7 && phase !== 11}
              <text x="30" y="512" class="label blue">{phase === 10 ? t('follow-up · still writing', '追问 · 还在写') : phase === 9 ? t('try again · another language', '再问一次 · 另一种语言') : phase === 8 ? t('paste not confirmed → card back', '粘贴没确认 → 卡回来了') : phase === 6 ? t(`✓ copied · shows ${VOXT_CARD_COPY_MARK_S} s`, `✓ 已复制 · 勾亮 ${VOXT_CARD_COPY_MARK_S} 秒`) : t('result (or why) · input · turns', '结果（或原因）· 输入 · 轮次')}</text>
            {/if}
          {/if}
          {#if phase === 7}
            <rect x="15" y="144" width="270" height="180" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 5" />
            <text x="30" y="170" class="label muted">{t('CARD A · INSERTING', '卡片 A · 插入中')}</text>
            <text x="30" y="212" class="detail">{t('the card hides while it pastes', '粘贴时卡片先藏起来')}</text>
            <text x="30" y="236" class="detail">{t('into Mail — if not confirmed, back it comes', '贴进 Mail —— 没确认就回来')}</text>
          {/if}
          {#if phase === 11}
            <rect x="15" y="144" width="270" height="180" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 5" />
            <text x="30" y="170" class="label muted">{t('CARD CLOSED', '卡片已关闭')}</text>
            <text x="30" y="206" class="detail">{t('close clears this card:', '关闭清掉这张卡：')}</text>
            <text x="30" y="228" class="detail">{t('result, input, turns', '结果、输入、轮次')}</text>
            <text x="30" y="252" class="detail">{t('its follow-up is cancelled', '它的追问被取消')}</text>
            <text x="30" y="276" class="detail">{t('this card is gone', '这张卡没了')}</text>
            <text x="30" y="300" class="detail">{t('a waiting card can come back (2)', '等待的卡还能回来（2）')}</text>
          {/if}
          {#if phase >= 12}
            <rect x="15" y="144" width="270" height="180" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="30" y="170" class="label blue">{t('RECAP · ONE CARD, FIVE BUTTONS', '回顾 · 一张卡，五个按钮')}</text>
            <text x="30" y="200" class="detail">{t('copy ✓ 2 s → hides → unconfirmed → back', '复制 ✓ 2 秒 → 藏起 → 没确认 → 回来')}</text>
            <text x="30" y="224" class="detail">{t('try again → another language', '再问一次 → 另一种语言')}</text>
            <text x="30" y="246" class="detail">{t('follow-up → still writing', '追问 → 还在写')}</text>
            <text x="30" y="268" class="detail">{t('close → card gone', '关闭 → 卡没了')}</text>
          {/if}
          {#if phase >= 13}
            <text x="22" y="560" class="pt">·</text>
            <text x="32" y="560" class="detail">{t('waits (2) · sessions (3)', '等待（2）· 会话（3）')}</text>
            <text x="22" y="580" class="pt">·</text>
            <text x="32" y="580" class="detail">{t('switching (4) · titles (5)', '切换（4）· 标题（5）')}</text>
            <text x="32" y="600" class="detail">{t('· restart and history (6)', '· 重启与历史（6）')}</text>
            <text x={W / 2} y="630" text-anchor="middle" class="cut">{t('next: a fresh card gets covered — where?', '下一个例子：新卡片被盖住 —— 去哪儿？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: session_answer.go.', '出处：session_answer.go。')}</text>
        {/if}
      {/if}

      {#if step === 1}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('A COVERED CARD WAITS', '被盖住的卡会等着')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('a fresh example: one waits underneath, and comes back', '新例子：一张卡在下面等，路空了就回来')}</text>
        {#if !phone}
          {#if phase < 5}
            {#if phase >= 1 && phase <= 2}
              <rect x="20" y="66" width="320" height="150" rx="10" fill="none" stroke="var(--muted)" stroke-dasharray="6 5" />
              <text x="40" y="110" class="label muted">{t("THE NEW SESSION'S PLACE", '新会话占的位置')}</text>
              <text x="40" y="138" class="detail">{t('no card here yet', '这里还没有卡')}</text>
              <rect x="16" y="236" width="328" height="158" rx="12" fill="none" stroke="var(--muted)" stroke-dasharray="6 5" />
            {/if}
            <g style="transform: translate(0px, {cardDY}px); transition: transform 320ms ease;">
              <rect x="20" y="66" width="320" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
              <text x="40" y="92" class="label">{t('CARD A · REWRITE ANSWER', '卡片 A · 改写答案')}</text>
              <rect x="40" y="108" width="280" height="18" rx="5" fill="var(--accent-soft)" />
              <rect x="40" y="134" width="220" height="12" rx="5" fill="var(--accent-soft)" />
              <text x="40" y="176" class="detail">{t('a good answer, not inserted yet', '一个好答案，还没插入')}</text>
              {#if cardWaiting}
                <text x="40" y="200" class="detail">{t('untouched: result, input, turns · no button lost', '原样不动：结果、输入、轮次 · 一个按钮也没丢')}</text>
              {/if}
            </g>
            <rect x="370" y="66" width="330" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="390" y="92" class="label">{t('YOU START A TRANSLATE (NOT A FOLLOW-UP)', '你开始一次翻译（不是追问）')}</text>
            {#if phase >= 2}
              <text x="390" y="122" class="detail">{t('you cancel it before it answers', '在它写出答案前取消')}</text>
              <text x="390" y="146" class="detail">{t('it leaves no card', '它没留下卡片')}</text>
            {:else}
              <text x="390" y="122" class="detail">{t('a new session needs the screen', '新任务要占屏幕')}</text>
            {/if}
            {#if phase === 1 || phase === 2}
              <line x1="180" y1="218" x2="180" y2="238" stroke="var(--muted)" stroke-width="2" marker-end="url(#ac-arrow)" />
            {/if}
            {#if phase === 3}
              <line x1="180" y1="238" x2="180" y2="218" stroke="var(--accent)" stroke-width="2" marker-end="url(#ac-arrow)" />
            {/if}
          {/if}
          {#if phase >= 4}
            <rect x="20" y="392" width="680" height="56" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="414" class="label">{t('ONLY ONE WAITS IN THIS SESSION', '这个会话只留一张等待卡')}</text>
            <text x="40" y="438" class="detail">{t('a newer waiting card takes the older card\u2019s place', '更新的等待卡会顶掉旧的')}</text>
          {/if}
          {#if phase >= 5}
            <rect x="20" y="66" width="320" height="150" rx="10" fill="none" stroke="var(--muted)" stroke-dasharray="6 5" data-slot="waiting" />
            {#if phase === 5}
              <text x="40" y="92" class="label">{t('CARD A · WAITING', '卡片 A · 等待中')}</text>
              <rect x="40" y="108" width="260" height="16" rx="5" fill="var(--accent-soft)" />
              <rect x="40" y="132" width="200" height="10" rx="5" fill="var(--accent-soft)" />
              <text x="40" y="176" class="detail">{t('the same card sits in the only waiting slot', '同一张卡占着唯一的等待位')}</text>
              <text x="40" y="200" class="detail muted">{t('BEFORE', '之前')}</text>
              <rect x="370" y="66" width="330" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
              <text x="390" y="92" class="label">{t('A NEWER CARD ARRIVES', '一张更新的卡来了')}</text>
              <rect x="390" y="108" width="130" height="78" rx="8" fill="var(--bg)" stroke="var(--fg)" data-card2="1" />
              <text x="402" y="132" class="detail">{t('CARD B · NEWER', '卡片 B · 更新的')}</text>
              <rect x="402" y="144" width="100" height="10" rx="4" fill="var(--accent-soft)" />
              <text x="402" y="176" class="detail muted">{t('not in a slot yet', '还没进等待位')}</text>
              <line x1="364" y1="150" x2="342" y2="150" stroke="var(--muted)" stroke-width="2" marker-end="url(#ac-arrow)" />
            {/if}
            {#if phase >= 6}
              <rect x="36" y="80" width="288" height="120" rx="8" fill="var(--bg)" stroke="var(--fg)" data-card2="1" />
              <text x="52" y="106" class="label">{t('CARD B · NOW IN THE SLOT', '卡片 B · 现在占着等待位')}</text>
              <rect x="52" y="120" width="240" height="16" rx="5" fill="var(--accent-soft)" />
              <rect x="52" y="144" width="180" height="10" rx="5" fill="var(--accent-soft)" />
              <text x="52" y="184" class="detail">{t('the newer card keeps the one slot', '更新的卡占住这一个等待位')}</text>
              <text x="40" y="200" class="detail muted">{t('AFTER', '之后')}</text>
              <rect x="370" y="66" width="330" height="150" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 5" opacity="0.5" />
              <text x="390" y="92" class="label muted">{t('CARD A · DROPPED', '卡片 A · 被丢掉')}</text>
              <rect x="390" y="108" width="200" height="14" rx="5" fill="var(--accent-soft)" />
              <line x1="390" y1="115" x2="590" y2="115" stroke="var(--eos)" stroke-width="2" />
              <text x="390" y="150" class="detail muted">{t('a newer card replaced waiting Card A', '更新的卡顶掉了等待中的卡片 A')}</text>
            {/if}
          {/if}
          {#if phase >= 7}
            <text x={W / 2} y="470" text-anchor="middle" class="detail">{t('recap: Card A waits → the covering Translate leaves no card → Card A returns → a newer card replaces Card A', '回顾：卡片 A 进等待位 → 覆盖的翻译会话没留下卡 → 卡片 A 回来 → 更新的卡顶掉卡片 A')}</text>
            <text x={W / 2} y="494" text-anchor="middle" class="cut">{t('One waiter covers a detour. Two conversations at once —', '一张等着的卡够应付临时离开。要同时留住两段对话 ——')}</text>
            <text x={W / 2} y="518" text-anchor="middle" class="cut">{t('one in Mail, one in Slack?', '一段在 Mail，一段在 Slack 呢？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: session_control.go (the caller), session_answer.go (setAside, resurface).', '出处：session_control.go（调用条件）、session_answer.go（setAside、resurface）。')}</text>
        {:else}
          {#if phase < 5}
            {#if phase >= 1 && phase <= 2}
              <rect x="15" y="58" width="270" height="130" rx="10" fill="none" stroke="var(--muted)" stroke-dasharray="6 5" />
              <text x="30" y="96" class="label muted">{t('TRANSLATE · NOT A FOLLOW-UP', '翻译 · 不是追问')}</text>
              <text x="30" y="126" class="detail">{phase >= 2 ? t('you cancel it; no card left', '你一取消；没留下卡') : t('a new session needs the screen', '新任务要占屏幕')}</text>
              <rect x="11" y="200" width="278" height="138" rx="12" fill="none" stroke="var(--muted)" stroke-dasharray="6 5" />
            {/if}
            <g style="transform: translate(0px, {cardDY}px); transition: transform 320ms ease;">
              <rect x="15" y="58" width="270" height="130" rx="10" fill="var(--bg)" stroke="var(--fg)" />
              <text x="30" y="82" class="label">{t('CARD A · REWRITE ANSWER', '卡片 A · 改写答案')}</text>
              <rect x="30" y="98" width="240" height="18" rx="5" fill="var(--accent-soft)" />
              <rect x="30" y="124" width="190" height="12" rx="5" fill="var(--accent-soft)" />
              <text x="30" y="168" class="detail">{cardWaiting ? t('untouched: result, input, turns', '原样不动：结果、输入、轮次') : t('a good answer, not inserted yet', '好答案，还没插入')}</text>
            </g>
            {#if phase === 1 || phase === 2}
              <line x1="150" y1="188" x2="150" y2="200" stroke="var(--muted)" stroke-width="2" marker-end="url(#ac-arrow)" />
            {/if}
            {#if phase === 3}
              <line x1="150" y1="200" x2="150" y2="188" stroke="var(--accent)" stroke-width="2" marker-end="url(#ac-arrow)" />
            {/if}
          {/if}
          {#if phase >= 4}
            <rect x="15" y="350" width="270" height="110" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="374" class="label">{t('ONLY ONE WAITS IN THIS SESSION', '这个会话只留一张等待卡')}</text>
            <text x="30" y="398" class="detail">{t('a newer waiting card takes', '更新的等待卡会顶掉')}</text>
            <text x="30" y="420" class="detail">{t("the older card's place", '旧的卡片的位置')}</text>
          {/if}
          {#if phase >= 5}
            <rect x="15" y="58" width="270" height="150" rx="10" fill="none" stroke="var(--muted)" stroke-dasharray="6 5" data-slot="waiting" />
            {#if phase === 5}
              <text x="30" y="84" class="label">{t('CARD A · WAITING', '卡片 A · 等待中')}</text>
              <rect x="30" y="98" width="230" height="14" rx="5" fill="var(--accent-soft)" />
              <rect x="30" y="120" width="170" height="10" rx="5" fill="var(--accent-soft)" />
              <text x="30" y="160" class="detail">{t('the same card sits in the only waiting slot', '同一张卡占着唯一的等待位')}</text>
              <text x="30" y="190" class="detail muted">{t('BEFORE', '之前')}</text>
              <text x="30" y="232" class="label">{t('A NEWER CARD ARRIVES', '更新的卡来了')}</text>
              <rect x="30" y="244" width="150" height="64" rx="8" fill="var(--bg)" stroke="var(--fg)" data-card2="1" />
              <text x="42" y="266" class="detail">{t('CARD B · NEWER', '卡片 B · 更新的')}</text>
              <rect x="42" y="278" width="110" height="10" rx="4" fill="var(--accent-soft)" />
              <text x="42" y="300" class="detail muted">{t('not in a slot yet', '还没进等待位')}</text>
              <line x1="105" y1="242" x2="105" y2="212" stroke="var(--muted)" stroke-width="2" marker-end="url(#ac-arrow)" />
            {/if}
            {#if phase >= 6}
              <rect x="28" y="70" width="230" height="110" rx="8" fill="var(--bg)" stroke="var(--fg)" data-card2="1" />
              <text x="40" y="92" class="label">{t('CARD B · NOW IN THE SLOT', '卡片 B · 现在占着等待位')}</text>
              <rect x="40" y="104" width="206" height="14" rx="5" fill="var(--accent-soft)" />
              <rect x="40" y="126" width="150" height="10" rx="5" fill="var(--accent-soft)" />
              <text x="40" y="162" class="detail">{t('the newer card keeps the slot', '更新的卡占住等待位')}</text>
              <text x="30" y="190" class="detail muted">{t('AFTER', '之后')}</text>
              <text x="30" y="232" class="label muted">{t('CARD A · DROPPED', '卡片 A · 被丢掉')}</text>
              <rect x="30" y="244" width="150" height="64" rx="8" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 5" opacity="0.5" />
              <line x1="42" y1="276" x2="168" y2="276" stroke="var(--eos)" stroke-width="2" />
            {/if}
          {/if}
          {#if phase >= 7}
            <text x={W / 2} y="466" text-anchor="middle" class="detail">{t('recap: Card A waits', '回顾：卡片 A 进等待位')}</text>
            <text x={W / 2} y="482" text-anchor="middle" class="detail">{t('→ the covering Translate leaves no card', '→ 覆盖的翻译会话没留下卡')}</text>
            <text x={W / 2} y="498" text-anchor="middle" class="detail">{t('→ Card A returns', '→ 卡片 A 回来')}</text>
            <text x={W / 2} y="514" text-anchor="middle" class="detail">{t('→ a newer card replaces Card A', '→ 更新的卡顶掉卡片 A')}</text>
            <text x={W / 2} y="538" text-anchor="middle" class="cut">{t('Two conversations at once —', '要同时留住两段对话 ——')}</text>
            <text x={W / 2} y="560" text-anchor="middle" class="cut">{t('one in Mail, one in Slack?', '一段在 Mail，一段在 Slack？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: session_control.go; session_answer.go.', '出处：session_control.go；session_answer.go。')}</text>
        {/if}
      {/if}

      {#if step === 2}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('SESSIONS · A ROW OF CHIPS', '会话 · 卡片上的一行标签')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('each session keeps its own card', '每个会话各留各的卡')}</text>
        {#if !phone}
          <rect x="20" y="66" width="680" height="64" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="90" class="label">{t('SETTINGS → EXPERIMENTAL · SESSIONS (EXPERIMENTAL)', '设置 → 实验功能 · 会话（实验功能）')}</text>
          <text x="40" y="114" class="detail">{t('off by default → one session, everything as before (Ch. 17)', '默认关闭 → 一个会话，一切和原来一样（第 17 章）')}</text>
          {#if phase >= 1}
            <rect x="20" y="146" width="680" height="64" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="170" class="label">{t("ON → CARD'S APP MAY CONTINUE ITS ANSWER; ELSEWHERE, ONCE USED, NEW", '打开 → 卡片 app 里可接着答案；别处用过才开新会话')}</text>
            <text x="40" y="194" class="detail">{t('a fresh session keeps the answer; with nothing to continue it starts one', '还空着的会话直接用它；没有可接内容就开新')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="20" y="226" width="680" height="140" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            {#if phase >= 3}
              <rect x="40" y="242" width="150" height="30" rx="15" fill="var(--bg)" stroke="var(--fg)" />
              <text x="58" y="262" class="detail">{t('1 Reply to Ann', '1 回复 Ann')}</text>
              <rect x="200" y="242" width="140" height="30" rx="15" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="218" y="262" class="detail">{t('2 New session ✕', '2 新会话 ✕')}</text>
              <rect x="350" y="242" width="30" height="30" rx="15" fill="var(--bg)" stroke="var(--fg)" />
              <text x="359" y="262" class="detail">+</text>
              <text x="400" y="262" class="detail">{t('a press elsewhere added session 2 · it is current', '在别处按了一下多出会话 2 · 它是当前')}</text>
            {:else}
              <rect x="40" y="242" width="150" height="30" rx="15" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="58" y="262" class="detail">{t('1 Reply to Ann ✕', '1 回复 Ann ✕')}</text>
              <rect x="200" y="242" width="30" height="30" rx="15" fill="var(--bg)" stroke="var(--fg)" />
              <text x="209" y="262" class="detail">+</text>
              <text x="250" y="262" class="detail">{t('one chip per session · click to switch · ✕ deletes · + adds', '每个会话一个标签 · 点击切换 · ✕ 删除 · + 新建')}</text>
            {/if}
            <rect x="40" y="292" width="360" height="18" rx="5" fill="var(--accent-soft)" />
            <rect x="40" y="318" width="300" height="12" rx="5" fill="var(--accent-soft)" />
            <text x="40" y="354" class="detail">{t("this session's card, under the session row", '这个会话自己的卡，在会话行下面')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="20" y="382" width="680" height="64" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="406" class="label">{t('WHAT RUNS WHERE', '什么在哪里跑')}</text>
            <text x="40" y="428" class="detail">{t('Rewrite · Translate · Transcribe run in the current session; each keeps its own card, waiting card and conversation', '改写 · 翻译 · 转录都在当前会话里跑；各留各的卡、等待的卡和对话')}</text>
          {/if}
          {#if phase >= 5}
            <rect x="20" y="462" width="330" height="60" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="486" class="label">{t('THE RECORDING PILL', '录音条')}</text>
            <text x="40" y="508" class="detail">{t('says "Session 2" with two or more', '有两个以上时写着「Session 2」')}</text>
            <rect x="370" y="462" width="330" height="60" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="390" y="486" class="label">{t('THE MENU BAR', '菜单栏')}</text>
            <text x="390" y="508" class="detail">{t('1 Reply to Ann · ✓ 2 New session', '1 回复 Ann · ✓ 2 新会话')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: session_slots.go; overlay_session_row.go; CHANGELOG.md (#4005).', '出处：session_slots.go；overlay_session_row.go；CHANGELOG.md（#4005）。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="82" class="label">{t('SETTINGS → EXPERIMENTAL', '设置 → 实验功能')}</text>
          <text x="30" y="106" class="detail">{t('Sessions (experimental), off by default', '会话（实验功能），默认关闭')}</text>
          <text x="30" y="130" class="detail">{t('→ one session, as before (Ch. 17)', '→ 一个会话，和原来一样（第 17 章）')}</text>
          {#if phase >= 1}
            <rect x="15" y="174" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="198" class="label">{t('ON → ELSEWHERE, ONCE USED, NEW', '打开 → 别处用过才开新会话')}</text>
            <text x="30" y="222" class="detail">{t("card's app may continue its answer", '卡片 app 里可接着答案')}</text>
            <text x="30" y="244" class="detail">{t('a fresh session keeps the answer', '本会话还空着就直接用它')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="15" y="290" width="270" height="190" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            {#if phase >= 3}
              <rect x="30" y="306" width="110" height="28" rx="14" fill="var(--bg)" stroke="var(--fg)" />
              <text x="40" y="324" class="detail">{t('1 Reply…', '1 回复…')}</text>
              <rect x="146" y="306" width="104" height="28" rx="14" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="156" y="324" class="detail">{t('2 New… ✕', '2 新… ✕')}</text>
              <text x="30" y="362" class="detail">{t('elsewhere, a press added session 2', '在别处按一下多出会话 2')}</text>
            {:else}
              <rect x="30" y="306" width="120" height="28" rx="14" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="40" y="324" class="detail">{t('1 Reply… ✕', '1 回复… ✕')}</text>
              <rect x="156" y="306" width="26" height="28" rx="13" fill="var(--bg)" stroke="var(--fg)" />
              <text x="165" y="324" class="detail">+</text>
              <text x="30" y="362" class="detail">{t('one chip per session · click to switch', '每个会话一个标签 · 点击切换')}</text>
            {/if}
            <text x="30" y="386" class="detail">{t('✕ deletes · + adds', '✕ 删除 · + 新建')}</text>
            <rect x="30" y="404" width="220" height="16" rx="5" fill="var(--accent-soft)" />
            <rect x="30" y="428" width="180" height="11" rx="5" fill="var(--accent-soft)" />
            <text x="30" y="466" class="detail">{t("this session's own card", '这个会话自己的卡')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="15" y="496" width="270" height="130" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="520" class="label">{t('WHAT RUNS WHERE', '什么在哪里跑')}</text>
            <text x="30" y="546" class="detail">{t('Rewrite · Translate · Transcribe', '改写 · 翻译 · 转录')}</text>
            <text x="30" y="568" class="detail">{t('run in the current session;', '都在当前会话里跑；')}</text>
            <text x="30" y="590" class="detail">{t('each keeps its own card, waiting', '各留各的卡、等待的卡')}</text>
            <text x="30" y="612" class="detail">{t('card and conversation', '和对话')}</text>
          {/if}
          {#if phase >= 5}
            <rect x="15" y="642" width="270" height="114" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="666" class="label">{t('THE PILL AND THE MENU BAR', '录音条和菜单栏')}</text>
            <text x="30" y="692" class="detail">{t('the pill says "Session 2"', '录音条写着「Session 2」')}</text>
            <text x="30" y="716" class="detail">{t('the menu bar: 1 Reply to Ann', '菜单栏里：1 回复 Ann')}</text>
            <text x="30" y="738" class="detail">{t('· ✓ 2 New session', '· ✓ 2 新会话')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: session_slots.go; CHANGELOG.md.', '出处：session_slots.go；CHANGELOG.md。')}</text>
        {/if}
      {/if}

      {#if step === 3}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('SWITCHING SESSIONS', '切换会话')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('park here, restore there', '这边收起，那边原样回来')}</text>
        {#if !phone}
          <rect x="20" y="66" width="680" height="56" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="90" class="label">{t('THE WAYS TO SWITCH', '切换的办法')}</text>
          <text x="40" y="112" class="detail">{t('Option+Tab — the default, cycles, rebindable · click a chip · the menu bar', 'Option+Tab —— 默认、轮换、可改 · 点一个标签 · 菜单栏')}</text>
          {#if phase >= 1}
            <rect x="20" y="138" width="320" height="120" rx="10" fill={s1Current && phase >= 6 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={s1Current ? 'var(--accent)' : 'var(--fg)'} />
            <text x="40" y="164" class={s1Current ? 'label blue' : 'label muted'}>{s1Current ? t('SESSION 1 · CURRENT', '会话 1 · 当前') : t('SESSION 1 · PARKED', '会话 1 · 收起了')}</text>
            <rect x="40" y="176" width="130" height="54" rx="8" fill="var(--bg)" stroke={s1Current ? 'var(--fg)' : 'var(--muted)'} stroke-dasharray={s1Current ? undefined : '5 4'} />
            <rect x="52" y="188" width="100" height="10" rx="4" fill="var(--accent-soft)" />
            <rect x="52" y="206" width="70" height="8" rx="4" fill="var(--accent-soft)" />
            <text x="40" y="246" class="detail">{s1Current ? (phase >= 6 ? t('its cards come back, unchanged', '它的卡原样回来') : t('its card and waiting card are here', '它的卡和等待的卡都在这里')) : t('its card parks here, untouched', '它的卡收在这里，原样不动')}</text>
            <rect x="380" y="138" width="320" height="120" rx="10" fill={s2Current ? 'var(--accent-soft)' : 'var(--bg)'} stroke={s2Current ? 'var(--accent)' : 'var(--fg)'} />
            <text x="400" y="164" class={s2Current ? 'label blue' : phase >= 5 ? 'label muted' : 'label'}>{s2Current ? t('SESSION 2 · CURRENT', '会话 2 · 当前') : phase >= 5 ? t('SESSION 2 · PARKED', '会话 2 · 收起了') : t('SESSION 2', '会话 2')}</text>
            <rect x="400" y="176" width="130" height="54" rx="8" fill="var(--bg)" stroke={s2Current ? 'var(--fg)' : 'var(--muted)'} stroke-dasharray={s2Current ? undefined : phase >= 5 ? '5 4' : undefined} />
            <rect x="412" y="188" width="100" height="10" rx="4" fill="var(--accent-soft)" />
            <rect x="412" y="206" width="70" height="8" rx="4" fill="var(--accent-soft)" />
            <text x="400" y="246" class="detail">{phase >= 7 ? t('finished ✓ · its card waits here', '写完了 ✓ · 卡在这里等') : phase >= 5 ? t('its answer is still arriving…', '它的回答还在写…') : s2Current ? t('its own cards come back, unchanged', '它的卡原样回来') : t('its own card waits here', '它自己的卡在这里等')}</text>
          {/if}
          {#if phase === 1 || phase === 2}
            <line x1="344" y1="198" x2="374" y2="198" stroke={phase === 2 ? 'var(--accent)' : 'var(--muted)'} stroke-width="2" marker-end="url(#ac-arrow)" />
          {/if}
          {#if phase >= 6}
            <line x1="374" y1="198" x2="344" y2="198" stroke="var(--accent)" stroke-width="2" marker-end="url(#ac-arrow)" />
          {/if}
          {#if phase >= 3}
            <rect x="20" y="270" width="680" height="52" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="292" class="label">{t('A SESSION WITHOUT A CARD', '没有卡的会话')}</text>
            <text x="40" y="312" class="detail">{t('shows the empty card: the next Rewrite, Translate or Transcribe runs here', '显示一张空卡：下一次改写、翻译或转录在这里跑')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="20" y="334" width="680" height="52" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="356" class="label">{t('NO SWITCH WHILE', '这些时刻不切换')}</text>
            <text x="40" y="376" class="detail">{t('recording · recognizing · a paste inserting', '录音中 · 识别中 · 粘贴插入中')}</text>
          {/if}
          {#if phase >= 6}
            <rect x="20" y="398" width="680" height="64" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="40" y="422" class="label blue">{t('AN ANSWER STILL STREAMING', '还在写的回答')}</text>
            <text x="40" y="446" class="detail">{t('you switch back anyway → it keeps writing in the background; its card waits there', '照样切回去 → 它在后台继续写；卡在那里等你回来')}</text>
          {/if}
          {#if phase >= 8}
            <rect x="20" y="474" width="680" height="52" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="496" class="label">{t('✕ DELETES THE CURRENT SESSION, WITH ITS CARDS', '✕ 删掉当前会话和它的卡')}</text>
            <text x="40" y="516" class="detail">{t('you land on the neighbour · deleting the only one makes a new empty one · its streaming answer is cancelled', '落到相邻的会话 · 删掉唯一的一个会换成新的空会话 · 它正在写的回答被取消')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: session_slots.go; internal/settings/features.go.', '出处：session_slots.go；internal/settings/features.go。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="82" class="label">{t('THE WAYS TO SWITCH', '切换的办法')}</text>
          <text x="30" y="106" class="detail">{t('Option+Tab — default, cycles,', 'Option+Tab —— 默认、轮换、')}</text>
          <text x="30" y="128" class="detail">{t('rebindable · click a chip · menu bar', '可改 · 点标签 · 菜单栏')}</text>
          {#if phase >= 1}
            <rect x="15" y="174" width="130" height="150" rx="10" fill={s1Current && phase >= 6 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={s1Current ? 'var(--accent)' : 'var(--fg)'} />
            <text x="24" y="198" class={s1Current ? 'label blue' : 'label muted'}>{s1Current ? t('SESSION 1 · CURRENT', '会话 1 · 当前') : t('SESSION 1 · PARKED', '会话 1 · 收起')}</text>
            <rect x="24" y="210" width="80" height="10" rx="4" fill="var(--accent-soft)" stroke={s1Current ? 'none' : 'var(--muted)'} stroke-dasharray={s1Current ? undefined : '4 3'} />
            <rect x="24" y="226" width="56" height="8" rx="4" fill="var(--accent-soft)" />
            <text x="24" y="274" class="detail">{s1Current ? (phase >= 6 ? t('cards come back', '卡原样回来') : t('card + waiter here', '卡和等待的卡在这')) : t('parked, untouched', '收起，原样不动')}</text>
            <rect x="155" y="174" width="130" height="150" rx="10" fill={s2Current ? 'var(--accent-soft)' : 'var(--bg)'} stroke={s2Current ? 'var(--accent)' : 'var(--fg)'} />
            <text x="164" y="198" class={s2Current ? 'label blue' : phase >= 5 ? 'label muted' : 'label'}>{s2Current ? t('SESSION 2 · CURRENT', '会话 2 · 当前') : phase >= 5 ? t('SESSION 2 · PARKED', '会话 2 · 收起') : t('SESSION 2', '会话 2')}</text>
            <rect x="164" y="210" width="80" height="10" rx="4" fill="var(--accent-soft)" stroke={s2Current ? 'none' : 'var(--muted)'} stroke-dasharray={s2Current ? undefined : phase >= 5 ? '4 3' : undefined} />
            <rect x="164" y="226" width="56" height="8" rx="4" fill="var(--accent-soft)" />
            <text x="164" y="274" class="detail">{phase >= 7 ? t('finished ✓', '写完了 ✓') : phase >= 5 ? t('still arriving…', '回答还在写…') : t('its own card', '它自己的卡')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="15" y="340" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="364" class="label">{t('A SESSION WITHOUT A CARD', '没有卡的会话')}</text>
            <text x="30" y="390" class="detail">{t('shows the empty card: the next', '显示一张空卡：下一次改写、')}</text>
            <text x="30" y="412" class="detail">{t('Rewrite, Translate or Transcribe here', '翻译或转录就在这里跑')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="15" y="456" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="480" class="label">{t('NO SWITCH WHILE', '这些时刻不切换')}</text>
            <text x="30" y="506" class="detail">{t('recording · recognizing', '录音中 · 识别中')}</text>
            <text x="30" y="528" class="detail">{t('· a paste inserting', '· 粘贴插入中')}</text>
          {/if}
          {#if phase >= 6}
            <rect x="15" y="572" width="270" height="130" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="30" y="596" class="label blue">{t('AN ANSWER STILL STREAMING', '还在写的回答')}</text>
            <text x="30" y="622" class="detail">{t('you switch back anyway →', '照样切回去 →')}</text>
            <text x="30" y="644" class="detail">{t('it keeps writing in the background;', '它在后台继续写；')}</text>
            <text x="30" y="666" class="detail">{t('its card waits there for you', '卡在那里等你回来')}</text>
          {/if}
          {#if phase >= 8}
            <rect x="15" y="718" width="270" height="130" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="742" class="label">{t('✕ DELETES THE CURRENT ONE', '✕ 删掉当前会话')}</text>
            <text x="30" y="768" class="detail">{t('with its cards → the neighbour;', '和它的卡 → 落到相邻会话；')}</text>
            <text x="30" y="790" class="detail">{t('the only one → a new empty one;', '删唯一的一个 → 换成新空会话；')}</text>
            <text x="30" y="812" class="detail">{t('its streaming answer is cancelled', '它正在写的回答被取消')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: session_slots.go.', '出处：session_slots.go。')}</text>
        {/if}
      {/if}

      {#if step === 4}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('A SESSION GETS A TITLE', '会话的标题')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('the first instruction, then the model', '先是指令开头，再是模型概括')}</text>
        {#if !phone}
          <rect x="20" y="66" width="680" height="110" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="90" class="label">{t('THE FIRST INSTRUCTION, AT ONCE', '第一条指令，立刻')}</text>
          <text x="40" y="114" class="mono">{t('reply to Ann about Tuesday…', 'reply to Ann about Tuesday…')}</text>
          <text x="40" y="140" class="detail">{t(`its head is the title · the current chip shows ≤ ${VOXT_SESSION_TITLE_MAX} columns`, `开头就是标题 · 当前标签最多 ${VOXT_SESSION_TITLE_MAX} 列`)}</text>
          <text x="40" y="160" class="detail">{t(`the others ${VOXT_SESSION_SHORT_MAX} · a Chinese character takes two`, `其他 ${VOXT_SESSION_SHORT_MAX} 列 · 一个汉字占两列`)}</text>
          {#if phase < 3}
            <rect x="480" y="90" width="200" height="32" rx="16" fill="var(--bg)" stroke="var(--accent)" />
            <text x="496" y="111" class="detail" data-title-chip={phase >= 1 ? 'auto' : 'head'}>{phase >= 1 ? t('1 Tuesday reply ✕', '1 Tuesday reply ✕') : t('1 reply to Ann abo…', '1 reply to Ann abo…')}</text>
          {:else if phase === 3}
            <rect x="480" y="90" width="200" height="32" rx="8" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
            <text x="496" y="111" class="detail" style="fill: var(--muted)" data-title-chip="placeholder">{t('Tuesday reply', 'Tuesday reply')}<tspan fill="var(--accent)">|</tspan></text>
          {:else}
            <rect x="480" y="90" width="200" height="32" rx="8" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
            <text x="496" y="111" class="detail" data-title-chip="name">{t('Ann reply (your name)', 'Ann reply（你起的名字）')}</text>
          {/if}
          {#if phase >= 1}
            <rect x="20" y="192" width="680" height="80" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="216" class="label">{t("REWRITE'S MODEL SUMS IT UP", '改写的模型概括它')}</text>
            <text x="40" y="242" class="detail">{t('asked for at most five words, in the message\'s language → "Tuesday reply"', '要求最多五个词、用消息的语言 →「Tuesday reply」')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="20" y="288" width="680" height="80" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="312" class="label">{t('THE ASK, BOUNDED', '这个请求的边界')}</text>
            <text x="40" y="336" class="detail">{t(`runs outside the session · only the instruction goes out, its first ${VOXT_SESSION_TITLE_INPUT} characters`, `在会话之外跑 · 只把指令发出去，取前 ${VOXT_SESSION_TITLE_INPUT} 个字符`)}</text>
            <text x="40" y="358" class="detail">{t(`${VOXT_SESSION_TITLE_TIMEOUT_S} s at most · a failure or no model leaves the head`, `最多 ${VOXT_SESSION_TITLE_TIMEOUT_S} 秒 · 失败或没有模型就留下开头`)}</text>
          {/if}
          {#if phase >= 3}
            <rect x="20" y="384" width="680" height="76" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="408" class="label">{t('DOUBLE-CLICK TO RENAME', '双击改名')}</text>
            <text x="40" y="430" class="detail">{t(`the field starts empty, the automatic title its placeholder · at most ${VOXT_SESSION_NAME_MAX} characters`, `输入框从空开始，自动标题做占位 · 最多 ${VOXT_SESSION_NAME_MAX} 字`)}</text>
            <text x="40" y="452" class="detail">{t('an empty Return brings the automatic title back', '什么都不打就回车，回到自动标题')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="20" y="470" width="680" height="60" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="492" class="detail">{t('a name you gave is never replaced by the automatic title', '你改的名字不会被自动标题盖掉')}</text>
            <text x="40" y="514" class="detail">{t('a session without a title shows "New session"', '还没有标题的会话显示「新会话」')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: session_title.go; session_slots.go.', '出处：session_title.go；session_slots.go。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="160" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="82" class="label">{t('THE FIRST INSTRUCTION', '第一条指令，立刻')}</text>
          <text x="30" y="108" class="mono">{t('reply to Ann about…', 'reply to Ann about…')}</text>
          {#if phase < 3}
            <rect x="30" y="126" width="240" height="32" rx="16" fill="var(--bg)" stroke="var(--accent)" />
            <text x="44" y="147" class="detail" data-title-chip={phase >= 1 ? 'auto' : 'head'}>{phase >= 1 ? t('1 Tuesday reply ✕', '1 Tuesday reply ✕') : t('1 reply to Ann abo…', '1 reply to Ann abo…')}</text>
          {:else if phase === 3}
            <rect x="30" y="126" width="240" height="32" rx="8" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
            <text x="44" y="147" class="detail" style="fill: var(--muted)" data-title-chip="placeholder">{t('Tuesday reply', 'Tuesday reply')}<tspan fill="var(--accent)">|</tspan></text>
          {:else}
            <rect x="30" y="126" width="240" height="32" rx="8" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
            <text x="44" y="147" class="detail" data-title-chip="name">{t('Ann reply (your name)', 'Ann reply（你起的名字）')}</text>
          {/if}
          <text x="30" y="186" class="detail">{t(`≤ ${VOXT_SESSION_TITLE_MAX} columns on the current chip,`, `当前标签最多 ${VOXT_SESSION_TITLE_MAX} 列，`)}</text>
          <text x="30" y="208" class="detail">{t(`${VOXT_SESSION_SHORT_MAX} on the others · a Chinese character takes two`, `其他 ${VOXT_SESSION_SHORT_MAX} 列 · 一个汉字占两列`)}</text>
          {#if phase >= 1}
            <rect x="15" y="234" width="270" height="134" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="258" class="label">{t("THE MODEL SUMS IT UP", '模型概括它')}</text>
            <text x="30" y="284" class="detail">{t('at most five words, in the', '最多五个词，用消息的语言')}</text>
            <text x="30" y="306" class="detail">{t("message's language → the answer", '→ 它的回答替换掉开头；')}</text>
            <text x="30" y="330" class="detail">{t('replaces the head, once', '之后的指令不再改标题')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="15" y="360" width="270" height="130" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="384" class="label">{t('THE ASK, BOUNDED', '请求的边界')}</text>
            <text x="30" y="410" class="detail">{t('outside the session · only the', '在会话之外 · 只发指令，')}</text>
            <text x="30" y="432" class="detail">{t(`instruction, its first ${VOXT_SESSION_TITLE_INPUT} chars`, `取前 ${VOXT_SESSION_TITLE_INPUT} 个字符`)}</text>
            <text x="30" y="458" class="detail">{t(`${VOXT_SESSION_TITLE_TIMEOUT_S} s at most · a failure or no model`, `最多 ${VOXT_SESSION_TITLE_TIMEOUT_S} 秒 · 失败或没有模型`)}</text>
            <text x="30" y="478" class="detail">{t('leaves the head', '就留下开头')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="15" y="506" width="270" height="130" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="530" class="label">{t('DOUBLE-CLICK TO RENAME', '双击改名')}</text>
            <text x="30" y="556" class="detail">{t('the field starts empty, the title', '输入框从空开始，自动标题做占位')}</text>
            <text x="30" y="578" class="detail">{t(`its placeholder · ≤ ${VOXT_SESSION_NAME_MAX} characters`, `· 最多 ${VOXT_SESSION_NAME_MAX} 字`)}</text>
            <text x="30" y="602" class="detail">{t('an empty Return brings the', '什么都不打就回车，')}</text>
            <text x="30" y="624" class="detail">{t('automatic title back', '回到自动标题')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="15" y="652" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="676" class="detail">{t('a name you gave is never replaced', '你改的名字不会被盖掉')}</text>
            <text x="30" y="702" class="detail">{t('· untitled shows "New session"', '· 没标题的显示「新会话」')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: session_title.go.', '出处：session_title.go。')}</text>
        {/if}
      {/if}

      {#if step === 5}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('RESTART AND THE HISTORY SWITCH', '重启与历史开关')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('what is saved, what is rebuilt', '存下什么，重建什么')}</text>
        {#if !phone}
          <rect x="20" y="66" width="330" height="180" rx="10" fill="var(--bg)" stroke={phase >= 4 ? 'var(--muted)' : 'var(--fg)'} />
          <text x="40" y="92" class="label">{phase >= 4 ? t('SAVED · DELETED AT ONCE', '存下 · 立刻删除') : t('SAVED · THE "sessions" DOCUMENT', '存下 · sessions 文档')}</text>
          <text x="40" y="122" class={phase >= 4 ? 'detail muted' : 'detail'}>{t('the order of the sessions', '会话的顺序')}</text>
          <text x="40" y="146" class={phase >= 4 ? 'detail muted' : 'detail'}>{t('titles and your names', '标题和你改的名字')}</text>
          <text x="40" y="170" class={phase >= 4 ? 'detail muted' : 'detail'}>{t('which one is current', '当前是哪一个')}</text>
          <text x="40" y="194" class={phase >= 4 ? 'detail muted' : 'detail'}>{t("each card's conversation id", '每张卡属于哪段对话')}</text>
          <text x="40" y="226" class="detail">{phase >= 4 ? t('(history off → gone)', '（历史关着 → 没了）') : t('(with history on)', '（历史开着时）')}</text>
          {#if phase >= 1}
            <rect x="370" y="66" width="330" height="180" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="390" y="92" class="label">{t('REBUILT · FROM HISTORY (CH. 9)', '重建 · 从历史（第 9 章）')}</text>
            <text x="390" y="122" class="detail">{t("for restart, its only saved copy is in history", '重启时，它唯一存下的副本在历史里')}</text>
            <text x="390" y="146" class="detail">{t('HISTORY = THE LIST OF PAST DICTATIONS', '历史 = 过去听写的清单')}</text>
            <text x="390" y="178" class="detail">{t('delete one entry: open card stays; name stays', '删一条：开着的卡和名字留下')}</text>
            <text x="390" y="202" class="detail">{t('two turns: delete one, one stays; title stays', '两轮删一轮：还剩一轮，标题还在')}</text>
            <text x="390" y="226" class="detail">{t('no turns left: title goes; restart cannot rebuild', '一轮不剩：标题才走；重启也建不回来')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="20" y="262" width="680" height="76" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="286" class="label">{t('AT START', '启动时')}</text>
            <text x="40" y="308" class="detail">{t('no card pops up — it waits until you call it; not resumed', '没有卡片自己弹出 —— 等你叫它；不续写')}</text>
            <rect x="560" y="272" width="120" height="40" rx="8" fill="var(--bg)" stroke={phase >= 3 ? 'var(--muted)' : 'var(--fg)'} stroke-dasharray={phase >= 3 ? '5 4' : undefined} />
            <text x="572" y="297" class="detail">{phase >= 3 ? t('not resumed', '不续写') : t('rebuilt card', '重建的卡')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="20" y="348" width="680" height="80" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="372" class="label">{t('HISTORY OFF (OR SESSIONS OFF)', '历史关着（或会话关着）')}</text>
            <text x="40" y="396" class="detail">{t('nothing is written, saved sessions are deleted at once · sessions end when Voxt quits — Settings says so', '什么都不写，已存的立刻删除 · 退出 Voxt 时会话结束 —— 设置里会说明')}</text>
            <text x="40" y="418" class="detail">{t('Clear history ends the other sessions; the current one stays, untitled', '清除历史会结束其他会话；当前的留下，去掉标题')}</text>
          {/if}
          {#if phase >= 5}
            <text x={W / 2} y="470" text-anchor="middle" class="cut">{t('Cards and history live on this Mac. Move to another Mac —', '卡片和历史都在这台 Mac 上。换一台 Mac ——')}</text>
            <text x={W / 2} y="494" text-anchor="middle" class="cut">{t('what travels, what stays?', '什么跟着走，什么留下？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: session_keep.go; session_restore.go.', '出处：session_keep.go；session_restore.go。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="160" rx="10" fill="var(--bg)" stroke={phase >= 4 ? 'var(--muted)' : 'var(--fg)'} />
          <text x="30" y="82" class="label">{phase >= 4 ? t('SAVED · DELETED AT ONCE', '存下 · 立刻删除') : t('SAVED · "sessions" DOCUMENT', '存下 · sessions 文档')}</text>
          <text x="30" y="108" class={phase >= 4 ? 'detail muted' : 'detail'}>{t('the order of the sessions', '会话的顺序')}</text>
          <text x="30" y="130" class={phase >= 4 ? 'detail muted' : 'detail'}>{t('titles and your names', '标题和你改的名字')}</text>
          <text x="30" y="152" class={phase >= 4 ? 'detail muted' : 'detail'}>{t('which one is current', '当前是哪一个')}</text>
          <text x="30" y="174" class={phase >= 4 ? 'detail muted' : 'detail'}>{t("each card's conversation id", '每张卡属于哪段对话')}</text>
          <text x="30" y="204" class="detail">{phase >= 4 ? t('(history off → gone)', '（历史关着 → 没了）') : t('(with history on)', '（历史开着时）')}</text>
          {#if phase >= 1}
            <rect x="15" y="234" width="270" height="134" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="258" class="label">{t('REBUILT · FROM HISTORY', '重建 · 从历史')}</text>
            <text x="30" y="284" class="detail">{t("text lives only in history (past dictations)", '文字只在历史（过去听写）里')}</text>
            <text x="30" y="306" class="detail">{t('delete: card, name stay;', '删一条：卡和名字留下；')}</text>
            <text x="30" y="330" class="detail">{t('two turns: one left, title stays', '两轮删一轮：还剩一轮，标题还在')}</text>
            <text x="30" y="352" class="detail">{t("no turns: title goes, can't rebuild", '一轮不剩：标题走，重启建不回来')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="15" y="384" width="270" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="408" class="label">{t('AT START', '启动时')}</text>
            <text x="30" y="432" class="detail">{t('no card pops up — it waits', '没有卡片自己弹出 ——')}</text>
            <text x="30" y="454" class="detail">{t('until you call it; not resumed', '等你叫它；不续写')}</text>
            <rect x="30" y="472" width="120" height="32" rx="8" fill="var(--bg)" stroke={phase >= 3 ? 'var(--muted)' : 'var(--fg)'} stroke-dasharray={phase >= 3 ? '5 4' : undefined} />
            <text x="42" y="493" class="detail">{phase >= 3 ? t('not resumed', '不续写') : t('rebuilt card', '重建的卡')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="15" y="550" width="270" height="160" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="574" class="label">{t('HISTORY OFF', '历史关着（或会话关着）')}</text>
            <text x="30" y="600" class="detail">{t('nothing is written, saved sessions', '什么都不写，已存的立刻删除')}</text>
            <text x="30" y="622" class="detail">{t('are deleted at once · sessions end', '· 退出 Voxt 时会话结束')}</text>
            <text x="30" y="644" class="detail">{t('when Voxt quits — Settings says so', '—— 设置里会说明')}</text>
            <text x="30" y="670" class="detail">{t('Clear history ends the other', '清除历史结束其他会话；')}</text>
            <text x="30" y="692" class="detail">{t('sessions; the current stays, untitled', '当前的留下，去掉标题')}</text>
          {/if}
          {#if phase >= 5}
            <text x={W / 2} y="730" text-anchor="middle" class="cut">{t('Move to another Mac —', '换一台 Mac ——')}</text>
            <text x={W / 2} y="754" text-anchor="middle" class="cut">{t('what travels, what stays?', '什么跟着走，什么留下？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: session_keep.go.', '出处：session_keep.go。')}</text>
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
  .label.muted { fill: var(--muted); }
  .detail { font-size: 11px; fill: var(--fg); }
  .cut { font-size: 12px; font-weight: 650; fill: var(--accent); }
  .mono { font-family: var(--mono); font-size: 11.5px; fill: var(--fg); }
  .blue { fill: var(--accent); }
  .footnote { font-size: 10.5px; }
  .pt { font-size: 11px; fill: var(--muted); }
  .motion-focus { pointer-events: none; transition: x 320ms, y 320ms, width 320ms, height 320ms; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .cut, .footnote { font-size: 11px; }
    .mono { font-size: 10.5px; }
  }
</style>
