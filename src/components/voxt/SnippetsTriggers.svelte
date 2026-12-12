<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_SNIPPET_MAX_TRIGGER,
    VOXT_SNIPPET_MAX_TEXT,
    VOXT_SNIPPET_MIN_WORDLESS,
    VOXT_SNIPPET_MAX_IMPORT_MB,
    VOXT_SNIPPET_MAX_IMPORT_ITEMS,
    VOXT_SNIPPET_NOTICE_S,
    VOXT_SNIPPET_NOTICE_SKIPPED_S,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'A snippet saves text you retype under a trigger. Say the trigger, and Voxt types the saved text.',
    captionZh: '片段把重复打的文字存在一个暗号下。说出暗号，Voxt 打出存好的文字。',
  }, {
    caption: 'Say only the trigger and the saved text lands as saved. This delivery sends no new clean-up request, because the model would rewrite it.',
    captionZh: '只说暗号，存好的文字原样落下。这次交付不发新的整理请求，因为模型会改写它。',
  }, {
    caption: 'A match ignores case, spaces and punctuation. Traditional and Simplified Chinese count as the same.',
    captionZh: '命中忽略大小写、空格和标点。繁体和简体中文算同一个字。',
  }, {
    caption: 'A Latin trigger matches whole words only. A Chinese one matches anywhere, so it takes at least 3 characters.',
    captionZh: '拉丁字母的暗号只命中完整的词。中文暗号哪里都能命中，所以至少三个字。',
  }, {
    caption: 'In a dictation, marks keep the trigger through clean-up; it is replaced after. One the model wrote stays as written.',
    captionZh: '口述里的暗号带着记号过整理，之后才被替换。模型自己写的暗号保持原样。',
  }, {
    caption: 'The page searches, sorts and imports snippets. Retrying a dictation applies them too, Transcribe only for now.',
    captionZh: '片段页能搜索、排序和导入。从历史重试也会应用片段；目前只用于 Transcribe。',
  }];
  const ariaLabels = [{
    en: 'The picture builds in order: a panel showing the same email address typed again and again. A snippet card appears, the trigger my email address standing for the address, saved in Resources, Snippets. Two doors appear, say it alone and say it in a sentence. A chapter map lists the five steps to come, and a question asks what counts as saying the trigger.',
    zh: '画面按顺序形成：一个面板里是同一个邮箱地址被一遍又一遍地打。一张片段卡出现，暗号 my email address 代表这个地址，存在 Resources 的 Snippets 里。两扇门出现：单独说、混在句子里说。一张本章地图列出后面五步，最后一个问题问：怎样算说出了这个暗号。',
  }, {
    en: 'The picture builds in order: you dictate the sentence My email address. A check strip says the whole dictation is one sentence and exactly the trigger. The saved address lands as saved, ends trimmed. A greyed clean-up box with a cross says this delivery sends no new clean-up request, and an answer from an earlier one, if any, is not used. A history row keeps what you said.',
    zh: '画面按顺序形成：你口述 My email address 这一句。一条检查带说整段口述是一个句子、正好是暗号。存好的地址原样落下，去掉首尾空白。一个变灰打叉的整理框说这次交付不发新的整理请求，之前如果有整理结果也不用。一行历史留下你说的话。',
  }, {
    en: 'The picture builds in order: you say My linked in with varied case and a period. A rule strip keeps only letters and digits, lowercase, turning both the saying and the trigger my LinkedIn into mylinkedin. A fold strip turns traditional Chinese into simplified, counting them as the same. An equal sign then says it fires. A line adds the longest trigger wins, left to right.',
    zh: '画面按顺序形成：你说 My linked in，大小写和句号都不同。一条规则带只留字母和数字并转小写，把这句话和暗号 my LinkedIn 都变成 mylinkedin。一条折叠带把繁体中文折成简体，算同一个字。然后一个等号说命中了。最后一行补充：最长的暗号先命中，从左到右。',
  }, {
    en: 'The picture builds in order: border one, the Latin trigger my email does not fire inside my emailed, it matches whole words only. Border two, a Chinese trigger matches anywhere, so 地址 would fire inside 收货地址, and that is why one takes at least 3 characters, like 我的邮箱. Border three, a trigger never crosses a sentence end, my period Email me holds no my email. A recap strip lists the three borders.',
    zh: '画面按顺序形成：边界一，拉丁暗号 my email 在 my emailed 里不命中，它只命中完整的词。边界二，中文暗号哪里都能命中，所以「地址」会在「收货地址」里走火，这就是为什么中文暗号至少三个字，比如「我的邮箱」。边界三，暗号不跨过句子结尾，my 句号 Email me 里没有 my email。一条小结带列出三条边界。',
  }, {
    en: 'The picture builds in order: you say send it to my email address please. Before the model the trigger is wrapped in marks with a rule to keep it as written. The model cleans up around the marks. After clean-up the marked trigger becomes the saved address. A second row says a trigger the model wrote stays as written. Three placement notes: ends trimmed, closing punctuation gives way, a space next to Chinese.',
    zh: '画面按顺序形成：你说 send it to my email address please。到模型之前，暗号被记号包住，带一条保持原样的规则。模型围着记号整理。整理之后，带记号的暗号变成存好的地址。第二行说：模型自己写的暗号保持原样。三条相接规则：去掉首尾空格、结尾标点让位、挨着中文加空格。',
  }, {
    en: 'The picture builds in order: the Snippets page with search, sort and an add dialog, and the checks a save runs. An import panel reads a JSON file with its size and count limits and the field names it accepts, skips counted. A merge strip says an existing trigger updates its text and the notice lasts 2 or 3 seconds. Two lines add that retrying a dictation applies snippets and they are Transcribe only for now. The closing question asks whether each chapter 17 answer is kept when the next one covers it.',
    zh: '画面按顺序形成：片段页有搜索、排序和添加对话框，以及保存时的检查。一个导入面板读 JSON 文件，带大小和条数上限、接受的字段名，跳过的计数。一条合并带说已有暗号更新文字，导入结果显示 2 或 3 秒。两行补充：从历史重试也应用片段，目前只用于 Transcribe。收尾问题问：第 17 章的每个答案被下一个盖住时会留住吗。',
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
  const H = $derived((phone ? [726, 726, 686, 846, 450, 826] : [560, 560, 560, 560, 560, 560])[step]);
  const LP_PHONE = [682, 682, 642, 802, 410, 782];

  const PHASE_COUNTS = [6, 6, 6, 6, 6, 6];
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
    [{ x: 15, y: 60, w: 270, h: 120 }, { x: 15, y: 196, w: 270, h: 140 }, { x: 15, y: 196, w: 270, h: 140 }, { x: 15, y: 352, w: 270, h: 50 }, { x: 15, y: 412, w: 270, h: 50 }, { x: 15, y: 486, w: 270, h: 180 }],
    [{ x: 15, y: 58, w: 270, h: 80 }, { x: 15, y: 154, w: 270, h: 90 }, { x: 15, y: 154, w: 270, h: 90 }, { x: 15, y: 260, w: 270, h: 100 }, { x: 15, y: 376, w: 270, h: 120 }, { x: 15, y: 512, w: 270, h: 100 }],
    [{ x: 15, y: 58, w: 270, h: 70 }, { x: 15, y: 144, w: 270, h: 130 }, { x: 15, y: 144, w: 270, h: 130 }, { x: 15, y: 386, w: 270, h: 100 }, { x: 15, y: 290, w: 270, h: 80 }, { x: 15, y: 502, w: 270, h: 90 }],
    [{ x: 15, y: 58, w: 270, h: 130 }, { x: 15, y: 58, w: 270, h: 130 }, { x: 15, y: 204, w: 270, h: 120 }, { x: 15, y: 340, w: 270, h: 90 }, { x: 15, y: 446, w: 270, h: 130 }, { x: 15, y: 592, w: 270, h: 120 }],
    [{ x: 15, y: 58, w: 270, h: 110 }, { x: 15, y: 58, w: 270, h: 110 }, { x: 15, y: 58, w: 270, h: 110 }, { x: 15, y: 58, w: 270, h: 110 }, { x: 15, y: 176, w: 270, h: 120 }, { x: 15, y: 310, w: 270, h: 90 }],
    [{ x: 15, y: 58, w: 270, h: 160 }, { x: 15, y: 234, w: 270, h: 210 }, { x: 15, y: 234, w: 270, h: 210 }, { x: 15, y: 458, w: 270, h: 116 }, { x: 15, y: 588, w: 270, h: 50 }, { x: 15, y: 650, w: 270, h: 80 }],
  ] : [
    [{ x: 20, y: 70, w: 320, h: 130 }, { x: 380, y: 70, w: 320, h: 180 }, { x: 380, y: 70, w: 320, h: 180 }, { x: 20, y: 280, w: 330, h: 60 }, { x: 370, y: 280, w: 330, h: 60 }, { x: 20, y: 360, w: 680, h: 140 }],
    [{ x: 20, y: 70, w: 680, h: 70 }, { x: 20, y: 156, w: 680, h: 62 }, { x: 20, y: 156, w: 680, h: 62 }, { x: 20, y: 234, w: 680, h: 80 }, { x: 20, y: 330, w: 680, h: 80 }, { x: 20, y: 426, w: 680, h: 62 }],
    [{ x: 20, y: 70, w: 680, h: 62 }, { x: 20, y: 148, w: 680, h: 120 }, { x: 20, y: 148, w: 680, h: 120 }, { x: 20, y: 362, w: 680, h: 80 }, { x: 20, y: 284, w: 680, h: 62 }, { x: 20, y: 458, w: 680, h: 44 }],
    [{ x: 20, y: 70, w: 330, h: 150 }, { x: 20, y: 70, w: 330, h: 150 }, { x: 370, y: 70, w: 330, h: 150 }, { x: 370, y: 236, w: 330, h: 62 }, { x: 20, y: 236, w: 330, h: 150 }, { x: 20, y: 426, w: 680, h: 62 }],
    [{ x: 20, y: 66, w: 680, h: 100 }, { x: 20, y: 66, w: 680, h: 100 }, { x: 20, y: 66, w: 680, h: 100 }, { x: 20, y: 66, w: 680, h: 100 }, { x: 20, y: 182, w: 680, h: 62 }, { x: 20, y: 264, w: 680, h: 80 }],
    [{ x: 20, y: 66, w: 330, h: 190 }, { x: 370, y: 66, w: 330, h: 210 }, { x: 370, y: 66, w: 330, h: 210 }, { x: 20, y: 288, w: 680, h: 56 }, { x: 20, y: 362, w: 680, h: 50 }, { x: 20, y: 452, w: 680, h: 60 }],
  ])[s];
  const frames = $derived(motionFrames(phone, step));
  const focus = $derived(frames[Math.min(phase, frames.length - 1)]);

  // The example snippets are the code's own test fixtures
  // (internal/session/snippets_test.go, snippets_place_test.go).
  const trig1 = t('my email address', 'my email address');
  const text1 = t('ruiling@example.com', 'ruiling@example.com');
  const said1 = t('My email address.', 'My email address.');

  // Every step's central object changes with the phase, so the mechanism is
  // visible without pressing next: the trigger expands into the saved text, the
  // match key is normalized one step at a time, the marks are replaced in
  // place, and imported rows land in the list.
  const typeOut = $derived(phase >= 2 ? text1 : '…');
  const checkLine = $derived(phase >= 2
    ? t('"My email address." → "my email address" = trigger ✓', '"My email address." → "my email address" = 暗号 ✓')
    : t('checking: one sentence, one trigger…', '检查中：一个句子，一个暗号…'));
  const checkShort = $derived(phase >= 2
    ? t('"my email address" = trigger ✓', '"my email address" = 暗号 ✓')
    : t('checking…', '检查中…'));
  const saidKey = $derived(['My linked in.', 'My linked in.', 'mylinkedin', 'mylinkedin', 'mylinkedin'][Math.min(phase, 4)]);
  const trigKey = $derived(['my LinkedIn', 'my LinkedIn', 'mylinkedin', 'mylinkedin', 'mylinkedin'][Math.min(phase, 4)]);
  const sentenceLabel = $derived([
    t('YOU SAY', '你说'),
    t('BEFORE THE MODEL · MARKS ADDED', '到模型之前 · 加记号'),
    t('THE MODEL CLEANS UP AROUND THE MARKS', '模型围着记号整理'),
    t('AFTER CLEAN-UP · MARKS REPLACED', '整理之后 · 记号被替换'),
    t('AFTER CLEAN-UP · MARKS REPLACED', '整理之后 · 记号被替换'),
    t('AFTER CLEAN-UP · MARKS REPLACED', '整理之后 · 记号被替换'),
  ][Math.min(phase, 5)]);
  const sentenceStage = $derived([
    t('send it to my email address please', 'send it to my email address please'),
    t('send it to ⟦my email address⟧ please', 'send it to ⟦my email address⟧ please'),
    t('Send it to ⟦my email address⟧, please.', 'Send it to ⟦my email address⟧, please.'),
    t(`Send it to ${text1}, please.`, `Send it to ${text1}, please.`),
    t(`Send it to ${text1}, please.`, `Send it to ${text1}, please.`),
    t(`Send it to ${text1}, please.`, `Send it to ${text1}, please.`),
  ][Math.min(phase, 5)]);
  const phoneLine1 = $derived(phase >= 2 ? t('Send it to', 'Send it to') : phase >= 1 ? t('send it to', 'send it to') : t('send it to my email', 'send it to my email'));
  const phoneLine2 = $derived([
    t('address please', 'address please'),
    t('⟦my email address⟧ please', '⟦my email address⟧ please'),
    t('⟦my email address⟧, please.', '⟦my email address⟧, please.'),
    t(`${text1}, please.`, `${text1}, please.`),
    t(`${text1}, please.`, `${text1}, please.`),
    t(`${text1}, please.`, `${text1}, please.`),
  ][Math.min(phase, 5)]);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="st-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{phone ? t('SNIPPETS · SAVE ONCE', '片段 · 存一次，说暗号') : t('SNIPPETS · SAVE ONCE, SAY THE TRIGGER', '片段 · 存一次，说出暗号')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('a trigger stands for text you saved', '一个暗号代表你存好的文字')}</text>
        {#if !phone}
          <rect x="20" y="70" width="320" height="130" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="96" class="label">{t('THE PROBLEM', '这个问题')}</text>
          <text x="40" y="126" class="detail">{t('you type the same address', '同一个地址，')}</text>
          <text x="40" y="150" class="detail">{t('again and again', '一遍又一遍地打')}</text>
          <text x="40" y="182" class="mono">{text1}</text>
          {#if phase >= 1}
            <rect x="380" y="70" width="320" height="180" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="400" y="96" class="label blue">{t('SAVE IT ONCE', '存一次')}</text>
            <rect x="400" y="112" width="280" height="52" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="416" y="134" class="detail">{t('TRIGGER', '暗号')}</text>
            <text x="416" y="154" class="mono">{trig1}</text>
            <text x="400" y="196" class="detail">{t('→ types:', '→ 打出：')}</text>
            <text x="400" y="222" class="mono">{typeOut}</text>
            <text x="400" y="244" class="detail">{t('saved in Resources → Snippets', '存在 Resources → Snippets')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="20" y="280" width="330" height="60" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="185" y="305" text-anchor="middle" class="detail">{t('SAY IT ALONE', '单独说')}</text>
            <text x="185" y="327" text-anchor="middle" class="detail">{t('→ the saved text, as saved', '→ 存好的文字，原样')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="370" y="280" width="330" height="60" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="535" y="305" text-anchor="middle" class="detail">{t('SAY IT IN A SENTENCE', '混在句子里说')}</text>
            <text x="535" y="327" text-anchor="middle" class="detail">{t('→ replaced after clean-up', '→ 整理之后替换')}</text>
          {/if}
          {#if phase >= 5}
            <text x="28" y="372" class="pt">·</text>
            <text x="38" y="372" class="detail">{t('this chapter: alone (2) · a match (3) · three borders (4)', '本章：单独说（2）· 命中（3）· 三条边界（4）')}</text>
            <text x="28" y="394" class="pt">·</text>
            <text x="38" y="394" class="detail">{t('through the model (5) · the page and imports (6)', '经过模型（5）· 片段页与导入（6）')}</text>
            <text x={W / 2} y="466" text-anchor="middle" class="cut">{t('first: what counts as saying', '先看：怎样算说出了')}</text>
            <text x={W / 2} y="490" text-anchor="middle" class="cut">{t('"my email address"?', '"my email address"？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/snippet/snippet.go; snippets_page.go.', '出处：internal/snippet/snippet.go；snippets_page.go。')}</text>
        {:else}
          <rect x="15" y="60" width="270" height="120" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="84" class="label">{t('THE PROBLEM', '这个问题')}</text>
          <text x="30" y="112" class="detail">{t('you type the same address', '同一个地址，')}</text>
          <text x="30" y="134" class="detail">{t('again and again', '一遍又一遍地打')}</text>
          <text x="30" y="162" class="mono">{text1}</text>
          {#if phase >= 1}
            <rect x="15" y="196" width="270" height="140" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="220" class="label blue">{t('SAVE IT ONCE', '存一次')}</text>
            <rect x="30" y="234" width="240" height="48" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="42" y="254" class="detail">{t('TRIGGER', '暗号')}</text>
            <text x="42" y="274" class="mono">{trig1}</text>
            <text x="30" y="306" class="mono">{`→ ${typeOut}`}</text>
            <text x="30" y="328" class="detail">{t('Resources → Snippets', 'Resources → Snippets')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="15" y="352" width="270" height="50" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="150" y="374" text-anchor="middle" class="detail">{t('SAY IT ALONE → as saved', '单独说 → 原样打出')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="15" y="412" width="270" height="50" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="150" y="434" text-anchor="middle" class="detail">{t('IN A SENTENCE → after clean-up', '混在句子里 → 整理后替换')}</text>
          {/if}
          {#if phase >= 5}
            <text x="22" y="498" class="pt">·</text>
            <text x="32" y="498" class="detail">{t('alone (2) · a match (3)', '单独说（2）· 命中（3）')}</text>
            <text x="22" y="520" class="pt">·</text>
            <text x="32" y="520" class="detail">{t('borders (4) · the model (5)', '边界（4）· 模型（5）')}</text>
            <text x="22" y="542" class="pt">·</text>
            <text x="32" y="542" class="detail">{t('the page and imports (6)', '片段页与导入（6）')}</text>
            <text x={W / 2} y="626" text-anchor="middle" class="cut">{t('first: what counts as saying', '先看：怎样算说出了')}</text>
            <text x={W / 2} y="650" text-anchor="middle" class="cut">{t('"my email address"?', '"my email address"？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: snippet.go; snippets_page.go.', '出处：snippet.go；snippets_page.go。')}</text>
        {/if}
      {/if}

      {#if step === 1}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('THE TRIGGER ALONE', '单独说暗号')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('the whole dictation is one trigger', '整段口述只是一个暗号')}</text>
        {#if !phone}
          <rect x="20" y="70" width="680" height="70" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="98" class="label">{t('YOU DICTATE', '你口述')}</text>
          <text x="40" y="124" class="mono">{said1}</text>
          {#if phase >= 1}
            <rect x="20" y="156" width="680" height="62" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="182" class="label">{t('THE CHECK', '检查')}</text>
            <text x="40" y="206" class="detail">{checkLine}</text>
          {/if}
          {#if phase >= 3}
            <rect x="20" y="234" width="680" height="80" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="40" y="262" class="label blue">{t('DELIVERED', '交付')}</text>
            <text x="40" y="292" class="mono">{text1}</text>
            <text x="420" y="292" class="detail">{t('as saved · ends trimmed', '原样 · 去掉首尾空白')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="20" y="330" width="680" height="80" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 5" />
            <text x="40" y="352" class="label muted">{t('CLEAN-UP · the language model (Ch. 6)', '整理 · 语言模型（第 6 章）')}</text>
            <text x="40" y="378" class="detail">{t('✗ sends no new clean-up request', '✗ 不发新的整理请求')}</text>
            <text x="40" y="398" class="detail">{t('an earlier answer is not used', '之前整理的结果不用')}</text>
          {/if}
          {#if phase >= 5}
            <rect x="20" y="426" width="680" height="62" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="452" class="label">{t('HISTORY (Ch. 9)', '历史（第 9 章）')}</text>
            <text x="40" y="476" class="detail">{t('keeps what you said:', '留下你说的话：')}</text>
            <text x="230" y="476" class="mono">{said1}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/session/snippets.go; internal/snippet/snippet.go.', '出处：internal/session/snippets.go；internal/snippet/snippet.go。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="80" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="82" class="label">{t('YOU DICTATE', '你口述')}</text>
          <text x="30" y="112" class="mono">{said1}</text>
          {#if phase >= 1}
            <rect x="15" y="154" width="270" height="90" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="178" class="label">{t('THE CHECK', '检查')}</text>
            <text x="30" y="204" class="detail">{checkShort}</text>
            <text x="30" y="226" class="detail">{phase >= 2 ? t('delivered as saved', '原样交付') : t('one sentence, one trigger', '一个句子，一个暗号')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="15" y="260" width="270" height="100" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="30" y="284" class="label blue">{t('DELIVERED', '交付')}</text>
            <text x="30" y="314" class="mono">{text1}</text>
            <text x="30" y="342" class="detail">{t('as saved · ends trimmed', '原样 · 去掉首尾空白')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="15" y="376" width="270" height="120" rx="10" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray="6 5" />
            <text x="30" y="400" class="label muted">{t('CLEAN-UP (Ch. 6)', '整理（第 6 章）')}</text>
            <text x="30" y="428" class="detail">{t('✗ sends no new', '✗ 不发新的')}</text>
            <text x="30" y="450" class="detail">{t('clean-up request', '整理请求')}</text>
            <text x="30" y="472" class="detail">{t('an earlier answer is not used', '之前整理的结果不用')}</text>
          {/if}
          {#if phase >= 5}
            <rect x="15" y="512" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="536" class="label">{t('HISTORY (Ch. 9)', '历史（第 9 章）')}</text>
            <text x="30" y="562" class="detail">{t('keeps what you said:', '留下你说的话：')}</text>
            <text x="30" y="590" class="mono">{said1}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: snippets.go; snippet.go.', '出处：snippets.go；snippet.go。')}</text>
        {/if}
      {/if}

      {#if step === 2}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('WHAT COUNTS AS A MATCH', '怎样算命中')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('only letters and digits, lowercase', '只留字母和数字，转成小写')}</text>
        {#if !phone}
          <rect x="20" y="70" width="680" height="62" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="96" class="label">{t('YOU SAY', '你说')}</text>
          <text x="40" y="120" class="mono">{t('My linked in.', 'My linked in.')}</text>
          <text x="360" y="120" class="detail">{t('← case, spaces, a period', '← 大小写、空格、句号都不同')}</text>
          {#if phase >= 1}
            <rect x="20" y="148" width="680" height="120" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="174" class="label">{t('KEEP LETTERS AND DIGITS · LOWERCASE', '只留字母和数字 · 转小写')}</text>
            <text x="40" y="208" class="mono">{`${t('you said: ', '你说的：')}${saidKey}`}</text>
            <text x="40" y="240" class="mono">{`${t('the trigger: ', '暗号：')}${trigKey}`}</text>
          {/if}
          {#if phase >= 4}
            <rect x="20" y="284" width="680" height="62" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="40" y="310" class="label blue">{t('EQUAL → IT FIRES', '相等 → 命中')}</text>
            <text x="40" y="334" class="detail">{t('case, spaces and punctuation all ignored', '大小写、空格和标点都不计较')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="20" y="362" width="680" height="80" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="388" class="label">{t('CHINESE FOLDS TOO', '中文也会折叠')}</text>
            <text x="40" y="418" class="mono">{t('資料 → 资料 · traditional and simplified count as the same', '資料 → 资料 · 繁体和简体算同一个字')}</text>
          {/if}
          {#if phase >= 5}
            <text x="20" y="476" class="detail">{t('the longest trigger at each place wins, left to right', '每个位置取最长的暗号，从左到右')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: internal/snippet/snippet.go (normalize, foldScript).', '出处：internal/snippet/snippet.go（normalize、foldScript）。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="70" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="82" class="label">{t('YOU SAY', '你说')}</text>
          <text x="30" y="110" class="mono">{t('My linked in.', 'My linked in.')}</text>
          {#if phase >= 1}
            <rect x="15" y="144" width="270" height="130" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="168" class="label">{t('LETTERS+DIGITS · LOWERCASE', '字母和数字 · 转小写')}</text>
            <text x="30" y="198" class="mono">{`${t('said: ', '说：')}${saidKey}`}</text>
            <text x="30" y="222" class="mono">{`${t('trig: ', '暗号：')}${trigKey}`}</text>
            {#if phase >= 2}
              <text x="30" y="252" class="mono">{t('→ both mylinkedin', '→ 都成 mylinkedin')}</text>
            {/if}
          {/if}
          {#if phase >= 4}
            <rect x="15" y="290" width="270" height="80" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="30" y="314" class="label blue">{t('EQUAL → IT FIRES', '相等 → 命中')}</text>
            <text x="30" y="340" class="detail">{t('case, spaces, punctuation', '大小写、空格、')}</text>
            <text x="30" y="360" class="detail">{t('all ignored', '标点都不计较')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="15" y="386" width="270" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="410" class="label">{t('CHINESE FOLDS TOO', '中文也会折叠')}</text>
            <text x="30" y="438" class="mono">{t('資料 → 资料', '資料 → 资料')}</text>
            <text x="30" y="464" class="detail">{t('traditional = simplified', '繁体 = 简体')}</text>
          {/if}
          {#if phase >= 5}
            <text x="22" y="522" class="pt">·</text>
            <text x="32" y="522" class="detail">{t('the longest trigger wins,', '最长的暗号先命中，')}</text>
            <text x="32" y="544" class="detail">{t('left to right', '从左到右')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: snippet.go (normalize).', '出处：snippet.go（normalize）。')}</text>
        {/if}
      {/if}

      {#if step === 3}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('THREE BORDERS', '三条边界')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('where a match must stop', '命中必须停下的地方')}</text>
        {#if !phone}
          {#if phase >= 1}
            <rect x="20" y="70" width="330" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="96" class="label">{t('1 · LATIN: WHOLE WORDS', '1 · 拉丁字母：完整的词')}</text>
            <text x="40" y="128" class="detail">{t('trigger: my email', '暗号：my email')}</text>
            <text x="40" y="158" class="mono">{t('my emailed ✗', 'my emailed ✗')}</text>
            <text x="40" y="186" class="detail">{t('a match never cuts a word', '命中不把词切开')}</text>
          {/if}
          <rect x="370" y="70" width="330" height="150" rx="10" fill="none" stroke="var(--fg)" stroke-dasharray="6 5" />
          {#if phase >= 2}
            <rect x="370" y="70" width="330" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="390" y="96" class="label">{t('2 · CHINESE: ANYWHERE', '2 · 中文：哪里都行')}</text>
            <text x="390" y="128" class="detail">{t('a trigger fires inside longer words', '暗号在更长的词里也走火')}</text>
            <text x="390" y="158" class="mono">{t('地址 → 收货地址 · would fire ✗', '地址 → 收货地址 也会命中 ✗')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="370" y="236" width="330" height="62" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="390" y="262" class="label blue">{`so it takes ≥ ${VOXT_SNIPPET_MIN_WORDLESS} characters`}</text>
            <text x="390" y="286" class="mono">{t('我的邮箱 · 4 ≥ 3 ✓', '我的邮箱 · 4 ≥ 3 ✓')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="20" y="236" width="330" height="150" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="262" class="label">{t('3 · NEVER ACROSS A SENTENCE', '3 · 不跨过句子结尾')}</text>
            <text x="40" y="294" class="mono">{t('my. Email me ✗', 'my. Email me ✗')}</text>
            <text x="40" y="322" class="detail">{t('holds no my email', '里面没有 my email')}</text>
            <text x="40" y="352" class="detail">{t('。！？ · a line break · . ! ? + space', '。！？ · 换行 · . ! ? 加空格')}</text>
          {/if}
          {#if phase >= 5}
            <rect x="20" y="426" width="680" height="62" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x={W / 2} y="452" text-anchor="middle" class="label">{t('whole words · anywhere (CJK, ≥ 3) · never across a sentence', '完整的词 · 哪里都行（中文，≥ 3 字）· 不跨句')}</text>
            <text x={W / 2} y="476" text-anchor="middle" class="detail">{t('every trigger obeys all three', '每个暗号都受这三条约束')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: internal/snippet/snippet.go (wordRune, tooShort, sentenceEnd).', '出处：internal/snippet/snippet.go（wordRune、tooShort、sentenceEnd）。')}</text>
        {:else}
          {#if phase >= 1}
            <rect x="15" y="58" width="270" height="130" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="82" class="label">{t('1 · LATIN: WHOLE WORDS', '1 · 拉丁：完整的词')}</text>
            <text x="30" y="110" class="detail">{t('trigger: my email', '暗号：my email')}</text>
            <text x="30" y="138" class="mono">{t('my emailed ✗', 'my emailed ✗')}</text>
            <text x="30" y="166" class="detail">{t('a match never cuts a word', '命中不把词切开')}</text>
          {/if}
          {#if phase >= 2}
            <rect x="15" y="204" width="270" height="120" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="228" class="label">{t('2 · CHINESE: ANYWHERE', '2 · 中文：哪里都行')}</text>
            <text x="30" y="256" class="detail">{t('fires inside longer words', '在更长的词里也走火')}</text>
            <text x="30" y="286" class="mono">{t('地址 → 收货地址', '地址 → 收货地址')}</text>
            <text x="30" y="312" class="detail">{t('would fire ✗', '也会命中 ✗')}</text>
          {/if}
          {#if phase >= 3}
            <rect x="15" y="340" width="270" height="90" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="30" y="366" class="label blue">{`so it takes ≥ ${VOXT_SNIPPET_MIN_WORDLESS} characters`}</text>
            <text x="30" y="396" class="mono">{t('我的邮箱 · 4 ≥ 3 ✓', '我的邮箱 · 4 ≥ 3 ✓')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="15" y="446" width="270" height="130" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="470" class="label">{t('3 · NEVER ACROSS', '3 · 不跨句子结尾')}</text>
            <text x="30" y="498" class="mono">{t('my. Email me ✗', 'my. Email me ✗')}</text>
            <text x="30" y="524" class="detail">{t('holds no my email', '里面没有 my email')}</text>
            <text x="30" y="552" class="detail">{t('。！？ · line break · . ! ? + space', '。！？ · 换行 · . ! ? 加空格')}</text>
          {/if}
          {#if phase >= 5}
            <rect x="15" y="592" width="270" height="120" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="150" y="620" text-anchor="middle" class="label">{t('whole words · anywhere (≥ 3)', '完整的词 · 哪里都行（≥ 3 字）')}</text>
            <text x="150" y="648" text-anchor="middle" class="label">{t('· never across a sentence', '· 不跨句')}</text>
            <text x="150" y="682" text-anchor="middle" class="detail">{t('every trigger obeys all three', '每个暗号都受这三条约束')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: snippet.go (sentenceEnd).', '出处：snippet.go（sentenceEnd）。')}</text>
        {/if}
      {/if}

      {#if step === 4}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{phone ? t('THROUGH THE MODEL', '经过模型，不被改掉') : t('THROUGH THE MODEL, UNCHANGED', '经过模型，片段不被改掉')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('marks guard the trigger through clean-up', '记号护送暗号穿过整理')}</text>
        {#if !phone}
          <rect x="20" y="66" width="680" height="100" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="90" class="label" class:blue={phase >= 3}>{sentenceLabel}</text>
          <text x="40" y="122" class="mono">{sentenceStage}</text>
          {#if phase >= 1 && phase < 3}
            <text x="40" y="150" class="detail">{t('rule: keep what is inside ⟦ ⟧ as written', '规则：⟦ ⟧ 里面的字保持原样')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="20" y="182" width="680" height="62" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="206" class="label">{t('ONE THE MODEL WROTE STAYS', '模型自己写的保持原样')}</text>
            <text x="40" y="232" class="detail">{t('you said my mail → the model wrote my email address → stays, not replaced', '你说 my mail → 模型写成 my email address → 保留，不替换')}</text>
          {/if}
          {#if phase >= 5}
            <text x="28" y="276" class="pt">·</text>
            <text x="38" y="276" class="detail">{t('where it meets the text: ends trimmed, line breaks kept', '相接的地方：去掉首尾空格，保留换行')}</text>
            <text x="28" y="298" class="pt">·</text>
            <text x="38" y="298" class="detail">{t('its closing punctuation gives way: Best, + . → Best.', '结尾标点让位：Best, 遇上 . → Best.')}</text>
            <text x="28" y="320" class="pt">·</text>
            <text x="38" y="320" class="detail">{t('a space next to Chinese: 发到a@b.com → 发到 a@b.com', '挨着中文加空格：发到a@b.com → 发到 a@b.com')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: internal/snippet/snippet.go; internal/session/snippets.go.', '出处：internal/snippet/snippet.go；internal/session/snippets.go。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="110" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="80" class="label" class:blue={phase >= 3}>{sentenceLabel}</text>
          <text x="30" y="110" class="mono">{phoneLine1}</text>
          <text x="30" y="132" class="mono">{phoneLine2}</text>
          {#if phase >= 1 && phase < 3}
            <text x="30" y="156" class="detail">{t('rule: keep ⟦ ⟧ as written', '规则：⟦ ⟧ 里的字保持原样')}</text>
          {/if}
          {#if phase >= 4}
            <rect x="15" y="176" width="270" height="120" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="200" class="label">{t('ONE THE MODEL WROTE STAYS', '模型自己写的保留')}</text>
            <text x="30" y="226" class="detail">{t('you said my mail → the model', '你说 my mail → 模型')}</text>
            <text x="30" y="248" class="detail">{t('wrote my email address', '写成 my email address')}</text>
            <text x="30" y="270" class="detail">{t('→ stays, not replaced', '→ 保留，不替换')}</text>
          {/if}
          {#if phase >= 5}
            <text x="22" y="322" class="pt">·</text>
            <text x="32" y="322" class="detail">{t('ends trimmed, line breaks kept', '去首尾空格，留换行')}</text>
            <text x="22" y="344" class="pt">·</text>
            <text x="32" y="344" class="detail">{t('Best, + . → Best.', 'Best, 遇上 . → Best.')}</text>
            <text x="22" y="366" class="pt">·</text>
            <text x="32" y="366" class="detail">{t('发到a@b.com → 发到 a@b.com', '发到a@b.com → 发到 a@b.com')}</text>
            <text x="32" y="388" class="detail">{t('a space next to Chinese', '挨着中文加空格')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: snippet.go; snippets.go.', '出处：snippet.go；snippets.go。')}</text>
        {/if}
      {/if}

      {#if step === 5}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{phone ? t('THE PAGE AND IMPORTS', '片段页、导入与接下来') : t('THE PAGE, IMPORTS, AND WHAT IS NEXT', '片段页、导入，以及接下来')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('where snippets live, and how they move in', '片段住在哪里，怎样搬进来')}</text>
        {#if !phone}
          <rect x="20" y="66" width="330" height="190" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="40" y="92" class="label">{t('RESOURCES → SNIPPETS', 'RESOURCES → SNIPPETS')}</text>
          <text x="40" y="120" class="detail">{t('search · sort · Add snippet', '搜索 · 排序 · 添加片段')}</text>
          <rect x="36" y="138" width="298" height="100" rx="8" fill="var(--bg)" stroke="var(--fg)" stroke-dasharray="4 3" />
          <text x="52" y="162" class="detail">{t('a save is checked:', '保存时检查：')}</text>
          <text x="52" y="186" class="detail">{t('a trigger and a text · no twin', '要有暗号和文字 · 不重复')}</text>
          <text x="52" y="210" class="mono">{`≤ ${VOXT_SNIPPET_MAX_TRIGGER} / ≤ ${VOXT_SNIPPET_MAX_TEXT} chars`}</text>
          {#if phase >= 1}
            <rect x="370" y="66" width="330" height="210" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="390" y="92" class="label">{t('IMPORT A JSON FILE', '导入一个 JSON 文件')}</text>
            <text x="390" y="120" class="detail">{`≤ ${VOXT_SNIPPET_MAX_IMPORT_MB} MB · ≤ ${VOXT_SNIPPET_MAX_IMPORT_ITEMS} items`}</text>
            <text x="390" y="148" class="detail">{t('trigger = trigger / keyword / name', '暗号 = trigger / keyword / name')}</text>
            <text x="390" y="170" class="detail">{t('text = text / expansion / content / snippet', '文字 = text / expansion / content / snippet')}</text>
            <text x="390" y="192" class="detail">{t("Wispr Flow's and Raycast's exports also fit", 'Wispr Flow 和 Raycast 的导出也行')}</text>
            <text x="390" y="214" class="mono">{t('my email address → ruiling@…', 'my email address → ruiling@…')}</text>
            {#if phase >= 2}
              <text x="390" y="236" class="mono">{t('我的邮箱 → zhao@example.com', '我的邮箱 → zhao@example.com')}</text>
              <text x="390" y="258" class="detail">{t('a 2-character trigger 地址 → skipped, counted', '2 个字的暗号 地址 → 跳过并计数')}</text>
            {:else}
              <text x="390" y="236" class="detail">{t('reading the file…', '正在读文件…')}</text>
            {/if}
          {/if}
          {#if phase >= 3}
            <rect x="20" y="288" width="680" height="56" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="312" class="label">{t('MERGE', '合并')}</text>
            <text x="40" y="336" class="detail">{t(`a trigger you have updates its text, the rest are added · the notice lasts ${VOXT_SNIPPET_NOTICE_S} s, ${VOXT_SNIPPET_NOTICE_SKIPPED_S} s with skips`, `已有暗号更新文字，其余新增 · 结果显示 ${VOXT_SNIPPET_NOTICE_S} 秒，有跳过时 ${VOXT_SNIPPET_NOTICE_SKIPPED_S} 秒`)}</text>
          {/if}
          {#if phase >= 4}
            <text x="28" y="368" class="pt">·</text>
            <text x="38" y="368" class="detail">{t('retrying a dictation from History applies the snippets too', '从历史里重试一次听写，也会应用片段')}</text>
            <text x="28" y="390" class="pt">·</text>
            <text x="38" y="390" class="detail">{t('Transcribe only for now', '目前只用于 Transcribe')}</text>
            <text x="28" y="412" class="pt">·</text>
            <text x="38" y="412" class="detail">{t('a file it cannot read imports nothing; the list stays as it is', '读不了的文件什么也不导入，列表保持原样')}</text>
          {/if}
          {#if phase >= 5}
            <text x={W / 2} y="460" text-anchor="middle" class="cut">{t('A snippet lands as saved. And each Ch. 17 answer —', '片段原样落下。那第 17 章的每个答案 ——')}</text>
            <text x={W / 2} y="484" text-anchor="middle" class="cut">{t('is it kept when the next one covers it?', '被下一个盖住时，会留住吗？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: snippets_page.go; internal/snippet/import.go; CHANGELOG.md.', '出处：snippets_page.go；internal/snippet/import.go；CHANGELOG.md。')}</text>
        {:else}
          <rect x="15" y="58" width="270" height="160" rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="30" y="82" class="label">{t('THE SNIPPETS PAGE', '片段页')}</text>
          <text x="30" y="108" class="detail">{t('search · sort · add', '搜索 · 排序 · 添加')}</text>
          <text x="30" y="138" class="detail">{t('a save is checked: trigger + text,', '保存检查：暗号 + 文字，')}</text>
          <text x="30" y="162" class="detail">{t('no twin', '不重复')}</text>
          <text x="30" y="192" class="mono">{`≤ ${VOXT_SNIPPET_MAX_TRIGGER} / ≤ ${VOXT_SNIPPET_MAX_TEXT}`}</text>
          {#if phase >= 1}
            <rect x="15" y="234" width="270" height="210" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="258" class="label">{t('IMPORT A JSON FILE', '导入 JSON 文件')}</text>
            <text x="30" y="282" class="detail">{`≤ ${VOXT_SNIPPET_MAX_IMPORT_MB} MB · ≤ ${VOXT_SNIPPET_MAX_IMPORT_ITEMS}`}</text>
            <text x="30" y="304" class="detail">{t('trigger / keyword / name', 'trigger / keyword / name')}</text>
            <text x="30" y="326" class="detail">{t('text / expansion / content / snippet', 'text / expansion / content / snippet')}</text>
            <text x="30" y="348" class="detail">{t('Wispr Flow · Raycast fit', 'Wispr Flow · Raycast 也行')}</text>
            <text x="30" y="370" class="mono">{t('my email → ruiling@…', 'my email → ruiling@…')}</text>
            <text x="30" y="392" class="mono">{phase >= 2 ? t('我的邮箱 → zhao@…', '我的邮箱 → zhao@…') : t('reading…', '正在读…')}</text>
            {#if phase >= 2}
              <text x="30" y="414" class="detail">{t('地址 (2 chars) → skipped', '地址（2 字）→ 跳过')}</text>
            {/if}
          {/if}
          {#if phase >= 3}
            <rect x="15" y="458" width="270" height="116" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="30" y="482" class="label">{t('MERGE', '合并')}</text>
            <text x="30" y="508" class="detail">{t('a twin updates its text,', '已有暗号更新文字，')}</text>
            <text x="30" y="530" class="detail">{t('the rest are added', '其余新增')}</text>
            <text x="30" y="552" class="detail">{t(`· ${VOXT_SNIPPET_NOTICE_S} s · ${VOXT_SNIPPET_NOTICE_SKIPPED_S} s with skips`, `· ${VOXT_SNIPPET_NOTICE_S} 秒 · 有跳过 ${VOXT_SNIPPET_NOTICE_SKIPPED_S} 秒`)}</text>
          {/if}
          {#if phase >= 4}
            <text x="22" y="600" class="pt">·</text>
            <text x="32" y="600" class="detail">{t('retry from History applies them too', '从历史重试也应用片段')}</text>
            <text x="22" y="622" class="pt">·</text>
            <text x="32" y="622" class="detail">{t('Transcribe only for now', '目前只用于 Transcribe')}</text>
            <text x="22" y="644" class="pt">·</text>
            <text x="32" y="644" class="detail">{t('a file it cannot read imports nothing', '读不了的文件什么也不导入')}</text>
          {/if}
          {#if phase >= 5}
            <text x={W / 2} y="664" text-anchor="middle" class="cut">{t('A snippet lands as saved.', '片段原样落下。')}</text>
            <text x={W / 2} y="688" text-anchor="middle" class="cut">{t('Is each Ch. 17 answer kept', '第 17 章的每个答案，')}</text>
            <text x={W / 2} y="712" text-anchor="middle" class="cut">{t('when the next one covers it?', '被下一个盖住时会留住吗？')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Sources: snippets_page.go; import.go.', '出处：snippets_page.go；import.go。')}</text>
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
  .motion-focus { pointer-events: none; transition: x 240ms, y 240ms, width 240ms, height 240ms; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .cut, .footnote { font-size: 11px; }
    .mono { font-size: 10.5px; }
  }
</style>
