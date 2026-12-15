<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_DELIVER_VERIFY_MS, VOXT_RESTORE_AFTER_INSERT_MS, VOXT_RESTORE_DEFAULT_MS,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'You press the shortcut in one app, then may switch. The text goes to the focus\'s owner, not necessarily back to the start app.',
    captionZh: '你在一个 app 按快捷键，之后可能切走。文字去焦点的所属进程，不一定回按快捷键的那个 app。',
  }, {
    caption: 'First check: is the focused field a password field? If so, nothing is typed; the card opens only if that feature\'s card is on.',
    captionZh: '先检查焦点是不是密码框。是的话什么都不贴；功能开了卡片才显示。',
  }, {
    caption: 'Next check: can that focused element take text? If not, the same exit applies.',
    captionZh: '再检查焦点能不能收文字。不能就走同一个出口。',
  }, {
    caption: 'After pasting, read the field again. A same ordinary field is unconfirmed, or secureInput when another app holds secure input on.',
    captionZh: '贴完再读一次焦点。普通框一样算没确认，别的 app 开着 secure input 则报 secureInput。',
  }, {
    caption: 'Save the old clipboard and put it back after the paste. A reader may still need what was there.',
    captionZh: '贴之前记住剪贴板，贴完把原来的放回去。里面可能有读者还要用的东西。',
  }];
  const ariaLabels = [{
    en: 'The picture builds in order: the start app with the shortcut press, then the switch arrow, then the focus owner with an empty focused field and its cursor, then the text fills that field in two beats to send the deck to Priya, and finally the two lines saying the owner can be the start app, another app or a floating window, and that the start app is not automatically the destination.',
    zh: '画面按顺序形成：先出现按快捷键的 start app，再是切换箭头，再是焦点所属进程和它空着、只有光标的焦点框，然后文字分两拍填进这个框，最后是底部两行：所属进程可以是 start app、别的 app 或浮窗，start app 不一定是目的地。',
  }, {
    en: 'The picture builds in order: the focused password field appears, then its verdict changes from reading to secure stop, then the orange STOP, then the card-on exit with its clipboard still showing grocery list, then the card-off exit whose clipboard shows the copied result send the deck to Priya.',
    zh: '画面按顺序形成：先出现有焦点的密码框，再是判定从「正在读」变成「密码框，停」，再是橙色的 STOP，再是开卡片的出口，剪贴板仍是 grocery list；再是关卡片的出口，剪贴板变成复制出来的结果 send the deck to Priya。',
  }, {
    en: 'The picture builds in order: the focused AXWebArea element and its verdict, which changes from start-app writable to another-app must be editable, then the three rule cards, then the ordinary-delivery and card-Insert lines, and finally the not-writable stop that reuses Step 2\'s exit.',
    zh: '画面按顺序形成：先出现有焦点的 AXWebArea 元素和它的判定，判定从「start app 能写」变成「别的 app 必须可编辑」；再是三张规则卡，再是普通投递和卡片 Insert 两行，最后是不能写就停下、走第 2 步的出口。',
  }, {
    en: 'The picture builds in order: one field shows send the deck to with its cursor at the end, then the ⌘V posted mark, then the same field types the rest so the text grows to send the deck to Priya and the cursor moves, then the readings show 16 grew to 22, then the compare card shows text 16 → 22 and cursor 16 → 22, then the exits: a same ordinary field with secure input off is unconfirmed, and with secure input on reports secureInput; the helper path for a same web area, with secure input off or on, reports unknown and counts as inserted; a visible label says the next two lines are Go only, a direct input the current helper cannot reach; there a web area inserts with secure input off and reports secureInput with it on; a note that secure input means another app is guarding its keys, so ⌘V may not arrive; and an unreadable field trusted, then the 1000 ms wait.',
    zh: '画面按顺序形成：先是一个框写着 send the deck to，光标在末尾；再是 ⌘V 已发出的标记；同一个框接着打进后面的字，变成 send the deck to Priya，光标跟着移动；再是读数从 16 变成 22；再是比较卡写着文字 16 → 22、光标 16 → 22；然后是几个出口：一样且是普通框，secure input 关着算没确认、开着报 secureInput；一样且是网页区域，走 helper 路径，secure input 开或关都报 unknown，按贴入；一行可见标签写明下两行是 Go 专用，是当前 helper 到不了的直接输入；那里网页区域 secure input 关着按贴入、开着报 secureInput；再一句白话，secure input 是别的 app 在护着自己的输入，⌘V 可能进不来；读不出按贴入；最后是等待最多 1000 ms。',
  }, {
    en: 'The picture builds two labelled runs. The normal run: one clipboard box holds grocery list, a snapshot chip records it, the box changes to send the deck to Priya, then back to grocery list with the timing lines. The other-writer run: a second clipboard box starts at send the deck to Priya, changes to someone else\'s note, and says the restore is skipped. Then the unconfirmed exit, the answer text and the closing question.',
    zh: '画面并排形成两种标注过的走法。正常运行：一个剪贴板框装着 grocery list，快照小卡把它记下来，框变成 send the deck to Priya，再变回 grocery list，旁边是计时行。别人写入的那种：第二个剪贴板框从 send the deck to Priya 开始，变成 someone else\'s note，并写着跳过放回。然后是未确认的出口、答案文字和收尾问题。',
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
  const H = $derived((phone ? [560, 600, 490, 310, 660] : [440, 500, 460, 490, 560])[step]);
  // Each step changes one object with the phase, not just reveals boxes.
  // Step 1: the focus owner's field fills in two beats; the start app stays empty.
  // Step 2: the verdict changes to secure stop while the clipboard stays old.
  // Step 3: the AXWebArea verdict flips from start-app writable to other-app
  //   must-be-editable, then to stop.
  // Step 4: one field's text and cursor play from send the deck to through
  //   send the deck to Priya, and the before/after readings compare, then the
  //   exits keep the helper's web-area path and the Go unchanged branch apart.
  // Step 5: two labelled runs; the normal clipboard box goes old -> prepared ->
  //   restored, the other-writer box goes prepared -> someone else's note and
  //   says the restore is skipped.
  const PHASE_COUNTS = [5, 5, 6, 6, 8];
  // Phone LoopProgress spots per step, kept clear of titles, boxes and footnotes.
  const LP_PHONE: [number, number][] = [[228, 516], [228, 562], [228, 428], [228, 14], [228, 86]];
  const PHASE_MS = 900;
  const REST_MS = 2200;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0), reduced = $state(false);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { phase = PHASE_COUNTS[s] - 1; return; }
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
  const preText = 'send the deck to';
  const midText = 'send the deck to P';
  const postText = 'send the deck to Priya';
  const preLen = preText.length;
  const oldClip = 'grocery list';
  const otherClip = "someone else's note";

  // The focused field in steps 1 and 4 is the same object across phases.
  const fieldShown = $derived(
    step === 0 && phase >= 4 ? postText
    : step === 0 && phase >= 3 ? preText
    : phase >= 3 ? postText
    : phase >= 2 ? midText
    : preText,
  );
  const fieldLen = $derived(fieldShown.length);

  // Step 2's verdict and Step 3's element verdict are the objects that change.
  const secureVerdict = $derived(
    phase >= 2 ? t('secure first → stop', '先查密码框 → 停')
    : phase >= 1 ? t('subrole = AXSecureTextField', 'subrole = AXSecureTextField')
    : t('reading the focused element…', '正在读焦点元素…'),
  );
  const writeVerdict = $derived(
    phase >= 5 ? t('not writable → stop', '不能写 → 停')
    : phase >= 2 ? t('another app: must be editable', '别的 app：必须可编辑')
    : phase >= 1 ? t('start app: writable', 'start app：能写')
    : t('reading the element…', '正在读元素…'),
  );

  // Step 5's two runs share one story: the normal run restores the old value,
  // the other-writer run starts from the prepared value and keeps the newer write.
  const clipNormal = $derived(phase >= 3 ? oldClip : phase >= 2 ? postText : oldClip);
  const clipNormalLabel = $derived(
    phase >= 3 ? t('restored · normal run', '放回 · 正常运行')
    : phase >= 2 ? t('prepared text · normal run', '准备好的文字 · 正常运行')
    : t('old clipboard · normal run', '旧剪贴板 · 正常运行'),
  );
  const clipOther = $derived(phase >= 5 ? otherClip : postText);
  const clipOtherLabel = $derived(
    phase >= 5 ? t('restore skipped · this write stays', '跳过放回 · 这一次留下')
    : t('prepared text · other-writer run', '准备好的文字 · 别人写入的那种'),
  );
  const normalFill = $derived(phase === 2 ? 'var(--gen-soft)' : 'var(--accent-soft)');
  const normalStroke = $derived(phase === 2 ? 'var(--gen)' : 'var(--accent)');
  const otherFill = $derived(phase >= 5 ? 'var(--eos-soft)' : 'var(--gen-soft)');
  const otherStroke = $derived(phase >= 5 ? 'var(--eos)' : 'var(--gen)');
  const clipLegend = $derived(
    (phone ? t('Blue old/restored', '蓝=旧/放回') : t('Blue: old or restored', '蓝：旧的或放回的值'))
    + (phase >= 2 ? (phone ? t(' · orange prepared', ' · 橙=准备') : t(' · orange: prepared text', ' · 橙：准备好的文字')) : '')
    + (phase >= 5 ? (phone ? t(' · red other app', ' · 红=别人写') : t(' · red: other app wrote', ' · 红：别的 app 写入')) : ''),
  );
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="deliver-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
        <marker id="deliver-arrow-accent" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" />
        </marker>
      </defs>
      {#if !reduced}
        {#if phone}<LoopProgress ms={lapMs} {lap} x={LP_PHONE[step][0]} y={LP_PHONE[step][1]} />{:else}<LoopProgress ms={lapMs} {lap} />{/if}
      {/if}
      {#if step === 0}
        <text x="20" y="22" class="tag strong">{t('the destination is the focus\'s owner', '目的地是焦点的所属进程')}</text>
        <text x="20" y="46" class="tag">{t('start app: the app in front when you pressed the shortcut.', 'start app：按快捷键那一刻在前面的 app。')}</text>
        <text x="20" y="68" class="tag">{t('focus: the field where typing goes.', '焦点：打字会落下的框。')}</text>
        <rect x="20" y="96" width="260" height="140" rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x="34" y="122" class="rowlabel">start app</text>
        <rect x="34" y="136" width="232" height="52" rx="7" fill="var(--faint)" />
        <text x="42" y="166" class="tag">{t('you press the shortcut here', '你在这里按快捷键')}</text>
        {#if phase >= 1}
          <g transition:fade>
            {#if phone}
              <path d="M150 250 V292" stroke="var(--accent)" stroke-width="2" marker-end="url(#deliver-arrow-accent)" />
              <text x="160" y="276" class="tag">{t('you switch', '你切了 app')}</text>
            {:else}
              <path d="M296 166 H392" stroke="var(--muted)" stroke-width="2" marker-end="url(#deliver-arrow)" />
              <text x="300" y="158" class="tag">{t('you switch', '你切了 app')}</text>
            {/if}
          </g>
        {/if}
        {#if phase >= 2}
          <g in:fly={{ y: 30, duration: 500 }}>
            <rect x={phone ? 20 : 400} y={phone ? 300 : 96} width={phone ? 260 : 280} height="140" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
            <text x={phone ? 34 : 414} y={phone ? 326 : 122} class="rowlabel">{t('focus owner', '焦点所属进程')}</text>
            <rect x={phone ? 34 : 414} y={phone ? 340 : 136} width={phone ? 232 : 252} height="52" rx="7" fill="white" stroke="var(--accent)" />
            {#if phase < 3}
              <text x={phone ? 42 : 422} y={phone ? 372 : 168} class="mono" fill="var(--accent)">▏</text>
            {/if}
          </g>
        {/if}
        {#if phase >= 3}
          <g transition:fade>
            <text x={phone ? 42 : 422} y={phone ? 372 : 168} class="mono strong" data-probe="field">{fieldShown}<tspan fill="var(--accent)">▏</tspan></text>
          </g>
        {/if}
        {#if phase >= 4}
          <g transition:fade>
            <text x={phone ? 42 : 422} y={phone ? 392 : 188} class="tag strong">{t('text lands in this focused field', '文字贴进这个有焦点的框')}</text>
            <text x="20" y={phone ? 470 : 272} class="tag strong">{phone ? t('Owner: start app, another app, or a floating window.', '所属进程：start app、别的 app 或浮窗。') : t('The owner can be the start app, another app, or a floating window.', '所属进程可以是 start app、别的 app，或一个浮窗。')}</text>
            <text x="20" y={phone ? 492 : 300} class="tag strong">{phone ? t('Remembered, but not automatically the destination.', '会被记住，但不一定是目的地。') : t('The start app is remembered, but it is not automatically the destination.', 'start app 会被记住，但它不一定是目的地。')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('TextIO focus() · PasteCheck.targetReached', 'TextIO focus() · PasteCheck.targetReached') : t('Source: TextIO.swift focus() · PasteCheck.targetReached', '出处：TextIO.swift focus() · PasteCheck.targetReached')}</text>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('New constructed example · not Ch. 6\'s.', '新构造例 · 不是第 6 章那段。')}</text>
      {:else if step === 1}
        <text x="20" y="22" class="tag strong">{t('gate 1 · password field', '第一道门 · 密码框')}</text>
        <text x="20" y="46" class="tag">{phone ? t('Read the field before typing.', '动键盘前先读焦点。') : t('Read the focused field before typing anything.', '动键盘之前，先读焦点是什么。')}</text>
        <rect x="20" y="84" width={W - 40} height="118" rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x="34" y="108" class="rowlabel">{t('focus owner', '焦点所属进程')} · {t('focused field', '有焦点的框')}</text>
        <rect x="34" y="120" width={phone ? 232 : 300} height="44" rx="7" fill="white" stroke="var(--gen)" stroke-width="2" />
        <text x="44" y="149" class="mono strong">••••••••</text>
        <text x={phone ? 44 : 360} y={phone ? 182 : 149} class="tag strong" fill="var(--gen)">AXSecureTextField</text>
        <text x="34" y={phone ? 200 : 190} class="mono strong" fill="var(--accent)" data-probe="verdict">{secureVerdict}</text>
        {#if phase >= 2}
          <g in:fly={{ y: 20, duration: 450 }}>
            <rect x="20" y="216" width={W - 40} height="58" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="34" y="240" class="tag strong">{t('STOP · nothing is typed', '停下 · 一个字也不贴')}</text>
            <text x="34" y="262" class="tag">{t('Reason: secure', '原因：secure')}</text>
          </g>
        {/if}
        {#if phase >= 3}
          <text x="20" y="296" class="tag strong" transition:fade>{t('If nothing is typed, the exit depends on the card:', '没贴入时，出口看卡片：')}</text>
          <g in:fly={{ y: 20, duration: 450 }}>
            <rect x="20" y="306" width={phone ? 260 : 330} height={phone ? 96 : 108} rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="34" y="328" class="rowlabel">{t('card on', '开卡片')}</text>
            <text x="34" y="352" class="tag strong">{t('answer card', '答案卡')}</text>
            <text x="34" y="374" class="tag">{t('Insert or Copy', 'Insert 或 Copy')}</text>
            <text x="34" y="396" class="tag">{t('clipboard: ', '剪贴板：')}“{oldClip}” · {t('unchanged', '没动')}</text>
          </g>
        {/if}
        {#if phase >= 4}
          <g in:fly={{ y: 20, duration: 450 }}>
            <rect x={phone ? 20 : 370} y={phone ? 416 : 306} width={phone ? 260 : 330} height={phone ? 118 : 108} rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x={phone ? 34 : 384} y={phone ? 438 : 328} class="rowlabel">{t('card off', '关卡片')}</text>
            <text x={phone ? 34 : 384} y={phone ? 462 : 352} class="tag strong">{t('copied result', '复制结果')}</text>
            <text x={phone ? 34 : 384} y={phone ? 484 : 374} class="tag">{phone ? t('notice: not inserted, copied.', '提示：未贴入，已复制。') : t('notice: Not inserted. Copied: press ⌘V to paste.', '提示：未贴入，已复制，按 ⌘V 粘贴。')}</text>
            {#if phone}
              <text x="34" y="504" class="tag">{t('press ⌘V to paste', '按 ⌘V 粘贴')}</text>
            {/if}
            <text x={phone ? 34 : 384} y={phone ? 526 : 396} class="tag">{t('clipboard: ', '剪贴板：')}“{postText}”</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('deliver.go · secure field check', 'deliver.go · 密码框检查') : t('Source: deliver.go · Secure(); f.Subrole == AXSecureTextField', '出处：deliver.go · Secure()；f.Subrole == AXSecureTextField')}</text>
      {:else if step === 2}
        <text x="20" y="22" class="tag strong">{t('gate 2 · can the focus take text?', '第二道门 · 焦点能收文字吗？')}</text>
        <text x="20" y="46" class="tag">{phone ? t('Start app: an unread element counts as writable.', 'start app：读不出的元素也算能写。') : t('Start app: an element it cannot read, even a web area, counts as writable.', 'start app：读不出的元素，包括网页区域，也算能写。')}</text>
        <text x="20" y="68" class="tag">{phone ? t('Another app: must report editable.', '别的 app：元素必须报可编辑。') : t('Another app: the element must report editable; a page being read is not enough.', '别的 app：元素必须报可编辑；正在阅读的网页不算。')}</text>
        <rect x="20" y="84" width={W - 40} height={phone ? 74 : 54} rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="34" y={phone ? 108 : 110} class="rowlabel">{t('focused element', '焦点元素')} · AXWebArea</text>
        <text x={phone ? 34 : 686} y={phone ? 136 : 110} text-anchor={phone ? 'start' : 'end'} class="tag strong" fill="var(--accent)" data-probe="verdict">{writeVerdict}</text>
        {#each [
          { y: phone ? 174 : 150, title: t('same as start app', '和 start app 一样'), sub: t('unknown → writable', '读不出 → 能写'), tag: 'Writable' },
          { y: phone ? 240 : 214, title: t('another app', '另一个 app'), sub: t('must be editable', '必须可编辑'), tag: 'Editable' },
          { y: phone ? 306 : 278, title: t('replace a selection, or Voxt window', '替换选区，或 Voxt 自己窗口'), sub: t('must be editable', '必须可编辑'), tag: 'Editable' },
        ] as rule, i}
          {#if phase >= i + 1}
            <g in:fly={{ y: 20, duration: 450 }}>
              <rect x="20" y={rule.y} width={phone ? 260 : 680} height={phone ? 60 : 56} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="34" y={rule.y + 24} class="tag strong">{rule.title}</text>
              <text x="34" y={rule.y + 46} class="tag">{rule.sub}</text>
              {#if !phone}
                <text x="684" y={rule.y + 34} text-anchor="end" class="mono">{rule.tag}</text>
              {/if}
            </g>
          {/if}
        {/each}
        {#if phase >= 4}
          <g transition:fade>
            <text x="20" y={phone ? 396 : 356} class="tag">{t('Ordinary delivery: a button or a list is not writable.', '普通投递：按钮或列表不能写。')}</text>
            <text x="20" y={phone ? 418 : 378} class="tag">{phone ? t('Card Insert skips that check; a password still stops.', '卡片 Insert 跳过这道检查；密码框仍停下。') : t('Card Insert (user chose) skips that start-app check; a password still stops.', '卡片 Insert（用户自己选）跳过 start app 的这道检查；密码框仍停下。')}</text>
          </g>
        {/if}
        {#if phase >= 5}
          <text x={W / 2} y={phone ? 454 : 414} text-anchor="middle" class="tag strong" transition:fade>{t('Not writable → the same exit as Step 2.', '不能写 → 和第 2 步同一个出口。')}</text>
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{t('Source: deliver.go · Writable(), check()', '出处：deliver.go · Writable()、check()')}</text>
      {:else if step === 3}
        <text x="20" y="22" class="tag strong">{t('after ⌘V · re-read the field', '贴完 ⌘V · 再读一次焦点')}</text>
        <text x="20" y={phone ? 34 : 46} class="tag">{phone ? t('Reads the field before and after ⌘V.', '在 ⌘V 前后各读一次焦点。') : t('The helper reads what the field shows before and after the paste.', 'helper 在贴之前和贴之后，各读一次焦点显示的内容。')}</text>
        <text x="20" y={phone ? 48 : 68} class="tag">{t('Text and cursor, not the whole page.', '读它显示的文字和光标，不读整页。')}</text>
        <rect x="20" y={phone ? 54 : 88} width={W - 40} height={phone ? 40 : 76} rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x="34" y={phone ? 68 : 110} class="rowlabel">{t('the focused field', '有焦点的框')}</text>
        <text x="34" y={phone ? 86 : 146} class="mono strong" data-probe="field">{fieldShown}<tspan fill="var(--accent)">▏</tspan></text>
        {#if phase >= 1}
          <text x={W - 34} y={phone ? 68 : 110} text-anchor="end" class="tag strong" transition:fade>⌘V {t('posted', '已发出')}</text>
        {/if}
        {#if phone}
          <text x="34" y="108" class="mono" data-probe="readings">{phase >= 3 ? t(`readings: before ${preLen} → after ${fieldLen} chars`, `读数：贴前 ${preLen} → 贴后 ${fieldLen} 字`) : t(`readings: before ${preLen} chars · cursor ${preLen}`, `读数：贴前 ${preLen} 字 · 光标 ${preLen}`)}</text>
          {#if phase >= 4}
            <g in:fly={{ y: 20, duration: 450 }}>
              <rect x="20" y="118" width="260" height="40" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="34" y="132" class="rowlabel">{t('compare', '比较')}</text>
              <text x="34" y="145" class="tag strong">{t('different → inserted', '不同 → 贴进去')}</text>
              <text x="34" y="158" class="mono">{t('text', '文字')} {preLen} → {fieldLen} · {t('cursor', '光标')} {preLen} → {fieldLen}</text>
            </g>
          {/if}
        {:else}
          <g in:fly={{ y: 20, duration: 450 }}>
            <rect x="20" y="184" width="210" height="52" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="34" y="206" class="rowlabel">{t('before', '贴之前')}</text>
            <text x="34" y="228" class="mono">{preLen} {t('chars · cursor', '字 · 光标')} {preLen}</text>
          </g>
          {#if phase >= 3}
            <g in:fly={{ y: 20, duration: 450 }}>
              <rect x="250" y="184" width="210" height="52" rx="10" fill="var(--bg)" stroke="var(--accent)" />
              <text x="264" y="206" class="rowlabel">{t('after', '贴之后')}</text>
              <text x="264" y="228" class="mono">{fieldLen} {t('chars · cursor', '字 · 光标')} {fieldLen}</text>
            </g>
          {/if}
          {#if phase >= 4}
            <g in:fly={{ y: 20, duration: 450 }}>
              <rect x="480" y="184" width="220" height="110" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="494" y="206" class="rowlabel">{t('compare', '比较')}</text>
              <text x="494" y="230" class="tag strong">{t('different → inserted', '不同 → 贴进去')}</text>
              <text x="494" y="252" class="mono">{t('text', '文字')} {preLen} → {fieldLen}</text>
              <text x="494" y="272" class="mono">{t('cursor', '光标')} {preLen} → {fieldLen}</text>
            </g>
          {/if}
        {/if}
        {#if phase >= 5}
          <g transition:fade>
            {#if phone}
              <text x="20" y="172" class="tag">{t('same · ordinary, secure input off → unconfirmed', '一样 · 普通框，secure input 关着 → 没确认')}</text>
              <text x="20" y="186" class="tag">{t('same · ordinary, secure input on → secureInput', '一样 · 普通框，secure input 开着 → secureInput')}</text>
              <text x="20" y="200" class="tag">{t('helper: web area, off or on → unknown → inserted', 'helper：网页区域，开或关 → unknown → 贴入')}</text>
              <text x="20" y="214" class="tag">{t('Go only · direct input; current helper can\'t reach', 'Go 专用：直接输入，当前 helper 到不了')}</text>
              <text x="20" y="228" class="tag">{t('same web area · secure input off → inserted', '一样网页区域 · secure input 关着 → 贴入')}</text>
              <text x="20" y="242" class="tag">{t('same web area · secure input on → secureInput', '一样网页区域 · secure input 开着 → secureInput')}</text>
              <text x="20" y="256" class="tag">{t('secure input: an app guards its keys; ⌘V may miss', 'secure input：app 护着自己输入，⌘V 可能不来')}</text>
              <text x="20" y="270" class="tag">{t('cannot read → inserted', '读不出 → 按贴入')}</text>
              <text x="20" y="284" class="mono">{t('check waits up to', '最多等')} {VOXT_DELIVER_VERIFY_MS} ms</text>
            {:else}
              <text x="20" y="306" class="tag">{t('same · ordinary, secure input off → unconfirmed', '一样 · 普通框，secure input 关着 → 没确认')}</text>
              <text x="20" y="325" class="tag">{t('same · ordinary, secure input on → secureInput', '一样 · 普通框，secure input 开着 → secureInput')}</text>
              <text x="20" y="344" class="tag">{t('helper: web area, off or on → unknown → inserted', 'helper：网页区域，开或关 → unknown → 贴入')}</text>
              <text x="20" y="363" class="tag">{t('Go only · direct input; current helper can\'t reach', 'Go 专用：直接输入，当前 helper 到不了')}</text>
              <text x="20" y="382" class="tag">{t('same web area · secure input off → inserted', '一样网页区域 · secure input 关着 → 贴入')}</text>
              <text x="20" y="401" class="tag">{t('same web area · secure input on → secureInput', '一样网页区域 · secure input 开着 → secureInput')}</text>
              <text x="20" y="420" class="tag">{t('secure input: an app guards its keys; ⌘V may miss', 'secure input：app 护着自己输入，⌘V 可能不来')}</text>
              <text x="20" y="439" class="tag">{t('cannot read → inserted', '读不出 → 按贴入')}</text>
              <text x="20" y="458" class="mono">{t('check waits up to', '最多等')} {VOXT_DELIVER_VERIFY_MS} ms</text>
            {/if}
          </g>
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('deliver.go DefaultVerifyMS · PasteCheck.compare', 'deliver.go DefaultVerifyMS · PasteCheck.compare') : t('Source: deliver.go DefaultVerifyMS = 1000 · a changed reading is evidence, not proof', '出处：deliver.go DefaultVerifyMS = 1000 · 读到变化是证据，不是证明')}</text>
      {:else if step === 4}
        <text x="20" y="22" class="tag strong">{t('clipboard · two runs of the same paste', '剪贴板 · 同一次粘贴的两种走法')}</text>
        <text x="20" y="46" class="tag">{phone ? t('Top: restore the old value. Bottom: keep a newer write.', '上：放回旧值。下：留下更新的写入。') : t('The left run puts the old value back; the right run keeps a newer write.', '左边把旧值放回；右边留下别人更新的写入。')}</text>
        <text x="20" y="68" class="tag">{clipLegend}</text>
        <text x="20" y={phone ? 92 : 96} class="rowlabel">{t('normal run', '正常运行')}</text>
        {#if phase >= 4}
          <text x={phone ? 20 : 370} y={phone ? 316 : 96} class="rowlabel" transition:fade>{t('other-writer run', '别人写入的那种')}</text>
        {/if}
        <rect x="20" y={phone ? 100 : 106} width={phone ? 270 : 330} height={phone ? 84 : 70} rx="10" fill={normalFill} stroke={normalStroke} stroke-width="2" />
        <text x="34" y={phone ? 122 : 130} class="rowlabel">{t('clipboard', '剪贴板')}</text>
        <text x={phone ? 34 : 340} y={phone ? 142 : 130} text-anchor={phone ? 'start' : 'end'} class="tag strong">{clipNormalLabel}</text>
        <text x="34" y={phone ? 168 : 160} class="mono strong" data-probe="clipboard">“{clipNormal}”</text>
        {#if phase >= 1}
          <g in:fly={{ y: 20, duration: 450 }}>
            <rect x="20" y={phone ? 192 : 190} width={phone ? 270 : 330} height="38" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="34" y={phone ? 216 : 214} class="tag">{t('snapshot held: ', '记住了快照：')}“{oldClip}”</text>
          </g>
        {/if}
        {#if phase >= 3}
          <g transition:fade>
            <text x="20" y="258" class="mono">{t('inserted', '贴入')} {VOXT_RESTORE_AFTER_INSERT_MS} ms {t('from', '从')} ⌘V</text>
            <text x="20" y="278" class="mono">{t('unknown', '不确定')} {VOXT_RESTORE_DEFAULT_MS} ms {t('after check', '查完后')}</text>
            <text x="20" y="298" class="tag">{phone ? t('150 ms from ⌘V; check time is subtracted.', '150 ms 从 ⌘V；检查时间减掉。') : t('The 150 ms budget counts from ⌘V; checking time is subtracted.', '150 ms 预算从 ⌘V 起算；检查时间会减掉。')}</text>
          </g>
        {/if}
        {#if phase >= 4}
          <g in:fly={{ y: 20, duration: 450 }}>
            <rect x={phone ? 20 : 370} y={phone ? 324 : 106} width={phone ? 270 : 330} height={phone ? 84 : 70} rx="10" fill={otherFill} stroke={otherStroke} stroke-width="2" />
            <text x={phone ? 34 : 384} y={phone ? 346 : 130} class="rowlabel">{t('clipboard', '剪贴板')}</text>
            <text x={phone ? 34 : 690} y={phone ? 366 : 130} text-anchor={phone ? 'start' : 'end'} class="tag strong">{clipOtherLabel}</text>
            <text x={phone ? 34 : 384} y={phone ? 392 : 160} class="mono strong" data-probe="clipboard-other">“{clipOther}”</text>
          </g>
          <g in:fly={{ y: 20, duration: 450 }}>
            <rect x={phone ? 20 : 370} y={phone ? 416 : 190} width={phone ? 270 : 330} height="38" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x={phone ? 34 : 384} y={phone ? 440 : 214} class="tag">{t('snapshot held: ', '记住了快照：')}“{oldClip}”</text>
          </g>
        {/if}
        {#if phase >= 5}
          <g transition:fade>
            <text x={phone ? 20 : 370} y={phone ? 472 : 258} class="tag strong" fill="var(--eos)">{t('another app wrote meanwhile', '这中间别的 app 写过')}</text>
            <text x={phone ? 20 : 370} y={phone ? 492 : 278} class="mono">changeCount {t('differs', '不同')}</text>
            <text x={phone ? 20 : 370} y={phone ? 512 : 298} class="tag">{t('Restore skipped; that write stays.', '跳过放回；那次写入留下。')}</text>
          </g>
        {/if}
        {#if phase >= 6}
          <text x="20" y={phone ? 540 : 336} class="tag strong" transition:fade>{t('Paste unconfirmed: card if on, else copied + notice.', '粘贴未确认：开卡片则显示卡片，否则复制并提示。')}</text>
        {/if}
        {#if phase >= 7}
          <g in:fly={{ y: 20, duration: 450 }}>
            <rect x="20" y={phone ? 556 : 358} width={W - 40} height={phone ? 52 : 48} rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="34" y={phone ? 578 : 378} class="rowlabel">{t('answer text', '答案文字')}</text>
            <text x="34" y={phone ? 598 : 398} class="tag">{t('send the deck to ', '把文件发给 ')}<tspan font-weight="600">Priya</tspan></text>
            <text x={W / 2} y={phone ? 628 : 442} text-anchor="middle" class="tag strong">{t('How does Voxt spell "Priya" right next time?', '下一次，Voxt 怎么把 “Priya” 写对？')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 12} text-anchor="middle" class="footnote">{phone ? t('TextIO.swift · restore counts from ⌘V', 'TextIO.swift · 放回从 ⌘V 起算') : t('Source: helper TextIO.swift · restore counts from ⌘V; 150 ms if inserted, else 500 ms', '出处：helper TextIO.swift · 放回从 ⌘V 起算；贴入 150 ms，否则 500 ms')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>
