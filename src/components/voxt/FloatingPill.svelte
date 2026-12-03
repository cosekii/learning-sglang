<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_PILL_ICON_SLOT,
    VOXT_PILL_GAP,
    VOXT_PILL_WAVE_SLOT,
    VOXT_PILL_ROW_H,
    VOXT_PILL_PAD_X,
    VOXT_PILL_PAD_Y,
    VOXT_PILL_W,
    VOXT_PILL_H,
    VOXT_PILL_LIVE_PAD_X,
    VOXT_PILL_LIVE_PAD_Y,
    VOXT_PILL_LIVE_GAP,
    VOXT_PILL_LINE_H,
    VOXT_PILL_LIVE_H,
    VOXT_PILL_LIVE_TEXT_W,
    VOXT_PILL_LIVE_MAX_W,
    VOXT_PILL_LINES_TEXT_W,
    VOXT_PILL_LINES_W,
    VOXT_PILL_LINES_MAX,
    VOXT_PILL_REVEAL_FRAME_MS,
    VOXT_PILL_REVEAL_MIN,
    VOXT_PILL_REVEAL_MAX,
    VOXT_PILL_REVEAL_CATCHUP_MS,
    VOXT_PILL_WAIT_NOTE_MS,
    VOXT_PILL_LENGTH_WARN_S,
    VOXT_PILL_UPLOAD_WARN_S,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  // A constructed session: the model has written more than the card shows, and
  // a recording is 8:40 into a 10-minute length limit with a 13-minute upload
  // limit. Both limits and the pace come from the pinned Voxt source.
  const stepCaptions = [{
    caption: 'One floating window changes what it shows. It can be hidden, recording, working, a short notice, or an answer card.',
    captionZh: '同一块浮窗换着显示不同东西。它可以是隐藏、录音、处理中、一句提示，或一张答案卡。',
  }, {
    caption: 'The pill without text is 148 wide and 48 tall. The row is icon, 10 gap, waveform; 14 pad each side.',
    captionZh: '没有文字时浮窗宽 148、高 48。一行是图标、10 的间隔、波形，两边各 14 的内边距。',
  }, {
    caption: 'With words, the pill grows to 76 tall and up to 300 wide. The default wraps in a 500-wide box up to ten lines.',
    captionZh: '有字时浮窗长到高 76、最宽 300。默认在 500 宽的框里换行，最多十行。',
  }, {
    caption: 'The card shows drafts at 30–160 characters a second, one frame every 33 ms. When the model ends, the rest arrives within about a second.',
    captionZh: '卡片每秒露出 30 到 160 个字，每 33 毫秒走一帧。模型写完，剩下的约一秒内补上。',
  }, {
    caption: 'For the first 0.4 s the pill says nothing. A silent microphone warns that sound is not recorded; a starting model delays the text.',
    captionZh: '头 0.4 秒浮窗不说话。麦克风没声音时提醒录不进去；模型启动时只让文字晚来。',
  }, {
    caption: 'In the last minute before the length limit, the pill counts down. From 30 s before the upload size, it says the sound goes in pieces.',
    captionZh: '快到时长上限的最后一分钟，浮窗倒数剩余时间。快到上传大小上限的 30 秒前，它说声音会分段发送。',
  }];

  const ariaLabels = [{
    en: 'One floating pill changes mode: hidden (nothing), recording (icon, waveform, live text), working (icon and loading dots), notice (icon and one line), then an answer card. The list shows the five modes and highlights the current one.',
    zh: '同一块浮窗换模式：隐藏（什么都没有）、录音（图标、波形、实时文字）、处理中（图标和加载点）、提示（图标和一行字），最后是一张答案卡。下面的列表列出五种模式并高亮当前的一种。',
  }, {
    en: 'The pill builds from its parts: a 16 icon slot, a 10 gap and a 94 waveform slot make the 120 row; two 14 pads make 148 wide. The 28 row plus two 10 pads makes 48 tall.',
    zh: '浮窗按零件搭起来：16 的图标槽、10 的间隔、94 的波形槽组成 120 的一行；两边各 14 的内边距让它宽 148。28 的一行加两个 10 的内边距让高为 48。',
  }, {
    en: 'The pill gets one line of text: the 28 row, an 8 gap, a 16 line and two 12 pads make 76 tall; the text up to 260 plus two 20 pads makes 300 wide. The default wraps text at 480 into a 500-wide box, up to ten lines.',
    zh: '浮窗下面加一行字：28 的一行、8 的间隔、16 的一行字、两边各 12，得到高 76；文字最多 260，两边各 20，得到宽 300。默认在 480 处换行，框宽 500，最多十行。',
  }, {
    en: 'The model has written 340 characters, the card shows 200, so 140 are left; at 140 a second the next 33 ms frame adds 5. When the model ends, the rate becomes at least twice what is left, so the rest shows in about a second.',
    zh: '模型写了 340 个字，卡片显示 200，还剩 140；按每秒 140 个，下一帧 33 毫秒加 5 个。模型结束后，速度至少是剩余的两倍，所以剩下的约一秒内显示完。',
  }, {
    en: 'For the first 0.4 s nothing is said. Then a silent microphone shows a warning that what you say now is not recorded; a starting model shows that recording continues and the text comes later.',
    zh: '头 0.4 秒什么都不说。之后麦克风没声音时显示提醒：现在说的话录不进去；模型启动时显示录音照常、文字晚点到。',
  }, {
    en: 'A timeline of a 10-minute recording: in the last 60 s the pill counts down the time left, shown as 0:42 at 9:18. A second bar shows the upload limit: 30 s before it the pill says the sound goes in pieces, and after it that it is over. The length limit is checked first.',
    zh: '一段 10 分钟录音的时间线：最后 60 秒浮窗倒数剩余时间，9:18 时显示 0:42。第二条是上传上限：提前 30 秒时提示声音会分段，超过后说已超出。先检查时长上限。',
  }];

  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= stepCaptions.length) step = q - 1;
  });
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 600px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });
  const cur = $derived(stepCaptions[step]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived((phone ? [560, 470, 560, 520, 500, 540] : [420, 430, 460, 470, 440, 470])[step]);
  const PHASE_COUNTS = [5, 4, 4, 4, 3, 3];
  const PHASE_MS = 900;
  const REST_MS = 2400;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0), reduced = $state(false);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    phase = 0;
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { phase = PHASE_COUNTS[s] - 1; return; }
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

  const rowW = VOXT_PILL_ICON_SLOT + VOXT_PILL_GAP + VOXT_PILL_WAVE_SLOT;
  // Step 4 numbers: 340 written, 200 shown, 140 left; per-frame add at 140/s.
  const written = 340, shownChars = 200;
  const leftChars = written - shownChars;
  const perSecond = Math.min(Math.max(leftChars / (VOXT_PILL_REVEAL_CATCHUP_MS / 1000), VOXT_PILL_REVEAL_MIN), VOXT_PILL_REVEAL_MAX);
  const perFrame = Math.max(1, Math.round(perSecond * VOXT_PILL_REVEAL_FRAME_MS / 1000));
  const catchUpAfterEnd = Math.min(leftChars, Math.max(2 * leftChars, VOXT_PILL_REVEAL_MAX));
  // Step 6: 8:40 of 10:00, so the length warning starts at 9:00; 9:18 shows 0:42 left.
  const maxLenS = 600, uploadLenS = 780, elapsedS = 558;
  const lengthLeftS = maxLenS - elapsedS;
  const uploadLeftS = uploadLenS - elapsedS;
  const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="fp-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
        <marker id="fp-arrow-a" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('ONE WINDOW · FIVE MODES', '一块浮窗 · 五种模式')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('the same box changes what it shows', '同一个框，换着显示不同东西')}</text>
        {#if !phone}
          <rect x="230" y="78" width="260" height="64" rx="14" fill="var(--bg)" stroke="var(--fg)" stroke-dasharray={phase === 0 ? '5 4' : '0'} />
          {#if phase === 0}<text x="360" y="116" text-anchor="middle" class="detail muted">{t('nothing on screen', '屏幕上什么都没有')}</text>{/if}
          {#if phase === 1}
            <rect x={250} y="94" width="16" height="28" rx="3" fill="var(--accent)" />
            {#each Array.from({ length: 16 }, (_, i) => i) as i}
              {@const h = 6 + (i * 7) % 18}
              <line x1={250 + VOXT_PILL_ICON_SLOT + 10 + i * (94 / 16) + 3} y1={108 - h / 2} x2={250 + VOXT_PILL_ICON_SLOT + 10 + i * (94 / 16) + 3} y2={108 + h / 2} stroke="var(--accent)" stroke-width="3" stroke-linecap="round" />
            {/each}
            <text x="440" y="134" text-anchor="middle" class="tag">{t('recording', '录音')}</text>
          {/if}
          {#if phase === 2}
            <rect x={300} y="94" width="16" height="28" rx="3" fill="var(--accent)" />
            {#each Array.from({ length: 5 }, (_, i) => i) as i}
              <circle cx={340 + i * 18} cy="108" r="4" fill="var(--muted)" />
            {/each}
            <text x="410" y="134" text-anchor="middle" class="tag">{t('working', '处理中')}</text>
          {/if}
          {#if phase === 3}
            <circle cx="330" cy="108" r="9" fill="none" stroke="var(--eos)" stroke-width="2" />
            <text x="330" y="113" text-anchor="middle" class="mono" fill="var(--eos)">!</text>
            <text x="360" y="113" text-anchor="middle" class="detail">{t('check the shortcut', '检查快捷键')}</text>
          {/if}
          {#if phase === 4}
            <rect x="250" y="88" width="220" height="44" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="360" y="105" text-anchor="middle" class="tag amber">{t('answer card (Ch. 19)', '答案卡（第 19 章）')}</text>
            <text x="360" y="123" text-anchor="middle" class="detail">{t('“Good morning.”', '“早上好。”')}</text>
          {/if}
          {#each [['HIDDEN', 'nothing'], ['RECORDING', 'icon + waveform + text'], ['WORKING', 'icon + loading dots'], ['NOTICE', 'icon + one line'], ['ANSWER', 'the answer card (Ch. 19)']] as [name, what], i}
            <rect x="70" y={176 + i * 40} width={phase === i ? 584 : 0} height="32" rx="6" fill="var(--accent-soft)" />
            <text x="84" y={197 + i * 40} class={phase === i ? 'label blue' : 'label'}>{name}</text>
            <text x="220" y={197 + i * 40} class="detail">{t(what, what)}</text>
          {/each}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: overlay.go (overlayMode).', '出处：overlay.go（overlayMode）。')}</text>
        {:else}
          <rect x="20" y="70" width="260" height="60" rx="12" fill="var(--bg)" stroke="var(--fg)" stroke-dasharray={phase === 0 ? '5 4' : '0'} />
          {#if phase === 0}<text x="150" y="105" text-anchor="middle" class="detail muted">{t('nothing on screen', '屏幕上什么都没有')}</text>{/if}
          {#if phase === 1}
            <rect x="40" y="86" width="14" height="26" rx="3" fill="var(--accent)" />
            {#each Array.from({ length: 12 }, (_, i) => i) as i}
              {@const h = 6 + (i * 7) % 16}
              <line x1={70 + i * 13} y1={99 - h / 2} x2={70 + i * 13} y2={99 + h / 2} stroke="var(--accent)" stroke-width="3" stroke-linecap="round" />
            {/each}
          {/if}
          {#if phase === 2}
            <rect x="70" y="86" width="14" height="26" rx="3" fill="var(--accent)" />
            {#each Array.from({ length: 5 }, (_, i) => i) as i}
              <circle cx={110 + i * 18} cy="99" r="4" fill="var(--muted)" />
            {/each}
          {/if}
          {#if phase === 3}
            <circle cx="120" cy="99" r="8" fill="none" stroke="var(--eos)" stroke-width="2" />
            <text x="120" y="103" text-anchor="middle" class="mono" fill="var(--eos)">!</text>
            <text x="150" y="103" class="detail">{t('check shortcut', '检查快捷键')}</text>
          {/if}
          {#if phase === 4}
            <rect x="40" y="80" width="220" height="42" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="105" text-anchor="middle" class="detail">“Good morning.”</text>
          {/if}
          {#each [['HIDDEN', 'nothing'], ['RECORDING', 'icon + wave + text'], ['WORKING', 'icon + dots'], ['NOTICE', 'icon + one line'], ['ANSWER', 'answer card (Ch. 19)']] as [name, what], i}
            <rect x="12" y={156 + i * 66} width={phase === i ? 276 : 0} height="56" rx="6" fill="var(--accent-soft)" />
            <text x="24" y={178 + i * 66} class={phase === i ? 'label blue' : 'label'}>{name}</text>
            <text x="24" y={198 + i * 66} class="detail">{t(what, what)}</text>
          {/each}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: overlay.go.', '出处：overlay.go。')}</text>
        {/if}

      {:else if step === 1}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('THE COMPACT PILL IS 148 × 48', '紧凑浮窗 148 × 48')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('icon, gap and waveform in one row', '图标、间隔、波形组成一行')}</text>
        {#if !phone}
          {@const px = 286}
          {@const py = 120}
          <rect x={px} y={py} width={VOXT_PILL_W} height={VOXT_PILL_H} rx="12" fill="var(--bg)" stroke="var(--fg)" />
          {#if phase >= 1}<rect x={px + VOXT_PILL_PAD_X} y={py + VOXT_PILL_PAD_Y + 6} width={VOXT_PILL_ICON_SLOT} height={VOXT_PILL_ICON_SLOT} rx="3" fill="var(--accent)" />{/if}
          {#if phase >= 2}
            {#each Array.from({ length: 16 }, (_, i) => i) as i}
              {@const h = 6 + (i * 7) % 18}
              {@const cx = px + VOXT_PILL_PAD_X + VOXT_PILL_ICON_SLOT + VOXT_PILL_GAP + i * (VOXT_PILL_WAVE_SLOT / 16) + 3}
              <line x1={cx} y1={py + VOXT_PILL_H / 2 - h / 2} x2={cx} y2={py + VOXT_PILL_H / 2 + h / 2} stroke="var(--accent)" stroke-width="3" stroke-linecap="round" />
            {/each}
          {/if}
          {#if phase >= 3}
            <line x1={px} y1={py - 18} x2={px + VOXT_PILL_W} y2={py - 18} stroke="var(--muted)" stroke-width="1.5" marker-start="url(#fp-arrow)" marker-end="url(#fp-arrow)" />
            <text x={px + VOXT_PILL_W / 2} y={py - 24} text-anchor="middle" class="detail">{VOXT_PILL_W}</text>
            <line x1={px - 18} y1={py} x2={px - 18} y2={py + VOXT_PILL_H} stroke="var(--muted)" stroke-width="1.5" marker-start="url(#fp-arrow)" marker-end="url(#fp-arrow)" />
            <text x={px - 26} y={py + VOXT_PILL_H / 2 + 4} text-anchor="end" class="detail">{VOXT_PILL_H}</text>
          {/if}
          <text x={W / 2} y="240" text-anchor="middle" class="formula">{VOXT_PILL_ICON_SLOT} + {VOXT_PILL_GAP} + {VOXT_PILL_WAVE_SLOT} = {rowW}</text>
          <text x={W / 2} y="266" text-anchor="middle" class="formula">{rowW} + {VOXT_PILL_PAD_X} + {VOXT_PILL_PAD_X} = {VOXT_PILL_W}</text>
          <text x={W / 2} y="292" text-anchor="middle" class="formula">{VOXT_PILL_ROW_H} + {VOXT_PILL_PAD_Y} + {VOXT_PILL_PAD_Y} = {VOXT_PILL_H}</text>
          <text x={W / 2} y="322" text-anchor="middle" class="detail">{t('row = icon + gap + waveform · pad on both sides', '一行 = 图标 + 间隔 + 波形 · 两边有内边距')}</text>
          <text x="84" y={py + VOXT_PILL_PAD_Y - 4} class="tag">{t('icon', '图标')}</text>
          <text x="300" y={py + VOXT_PILL_H + 24} text-anchor="middle" class="tag">{t('waveform', '波形')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: internal/overlay/layout (IconSlot, Gap, WaveSlotW, PillPadX/Y).', '出处：internal/overlay/layout（IconSlot、Gap、WaveSlotW、PillPadX/Y）。')}</text>
        {:else}
          {@const px = 76}
          {@const py = 100}
          <rect x={px} y={py} width={VOXT_PILL_W} height={VOXT_PILL_H} rx="12" fill="var(--bg)" stroke="var(--fg)" />
          {#if phase >= 1}<rect x={px + VOXT_PILL_PAD_X} y={py + VOXT_PILL_PAD_Y + 6} width={VOXT_PILL_ICON_SLOT} height={VOXT_PILL_ICON_SLOT} rx="3" fill="var(--accent)" />{/if}
          {#if phase >= 2}
            {#each Array.from({ length: 16 }, (_, i) => i) as i}
              {@const h = 6 + (i * 7) % 18}
              {@const cx = px + VOXT_PILL_PAD_X + VOXT_PILL_ICON_SLOT + VOXT_PILL_GAP + i * (VOXT_PILL_WAVE_SLOT / 16) + 3}
              <line x1={cx} y1={py + VOXT_PILL_H / 2 - h / 2} x2={cx} y2={py + VOXT_PILL_H / 2 + h / 2} stroke="var(--accent)" stroke-width="3" stroke-linecap="round" />
            {/each}
          {/if}
          {#if phase >= 3}
            <line x1={px} y1={py - 16} x2={px + VOXT_PILL_W} y2={py - 16} stroke="var(--muted)" stroke-width="1.5" marker-start="url(#fp-arrow)" marker-end="url(#fp-arrow)" />
            <text x={px + VOXT_PILL_W / 2} y={py - 22} text-anchor="middle" class="detail">{VOXT_PILL_W}</text>
            <line x1={px - 16} y1={py} x2={px - 16} y2={py + VOXT_PILL_H} stroke="var(--muted)" stroke-width="1.5" marker-start="url(#fp-arrow)" marker-end="url(#fp-arrow)" />
            <text x={px - 22} y={py + VOXT_PILL_H / 2 + 4} text-anchor="end" class="detail">{VOXT_PILL_H}</text>
          {/if}
          <text x={W / 2} y="210" text-anchor="middle" class="formula">{VOXT_PILL_ICON_SLOT} + {VOXT_PILL_GAP} + {VOXT_PILL_WAVE_SLOT} = {rowW}</text>
          <text x={W / 2} y="238" text-anchor="middle" class="formula">{rowW} + {VOXT_PILL_PAD_X} + {VOXT_PILL_PAD_X} = {VOXT_PILL_W}</text>
          <text x={W / 2} y="266" text-anchor="middle" class="formula">{VOXT_PILL_ROW_H} + {VOXT_PILL_PAD_Y} + {VOXT_PILL_PAD_Y} = {VOXT_PILL_H}</text>
          <text x={W / 2} y="298" text-anchor="middle" class="detail">{t('row = icon + gap + waveform', '一行 = 图标 + 间隔 + 波形')}</text>
          <text x={W / 2} y="326" text-anchor="middle" class="detail">{t('pad on both sides', '两边有内边距')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: overlay/layout.', '出处：overlay/layout。')}</text>
        {/if}

      {:else if step === 2}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('WORDS MAKE IT 76 TALL, UP TO 300 WIDE', '有字就长到高 76、最宽 300')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('the same pill, now with a line of text', '同一块浮窗，多了一行字')}</text>
        {#if !phone}
          {@const px = 210}
          {@const py = 96}
          <rect x={px} y={py} width={VOXT_PILL_LIVE_MAX_W} height={VOXT_PILL_LIVE_H} rx="12" fill="var(--bg)" stroke="var(--fg)" />
          <rect x={px + VOXT_PILL_LIVE_PAD_X} y={py + VOXT_PILL_LIVE_PAD_Y + 6} width={VOXT_PILL_ICON_SLOT} height={VOXT_PILL_ICON_SLOT} rx="3" fill="var(--accent)" />
          {#each Array.from({ length: 16 }, (_, i) => i) as i}
            {@const h = 6 + (i * 7) % 18}
            {@const cx = px + VOXT_PILL_LIVE_PAD_X + VOXT_PILL_ICON_SLOT + VOXT_PILL_GAP + i * (VOXT_PILL_WAVE_SLOT / 16) + 3}
            <line x1={cx} y1={py + VOXT_PILL_LIVE_PAD_Y + 14 - h / 2} x2={cx} y2={py + VOXT_PILL_LIVE_PAD_Y + 14 + h / 2} stroke="var(--accent)" stroke-width="3" stroke-linecap="round" />
          {/each}
          {#if phase >= 1}<text x={px + VOXT_PILL_LIVE_PAD_X} y={py + VOXT_PILL_ROW_H + VOXT_PILL_LIVE_GAP + VOXT_PILL_LINE_H - 2} class="detail">{t('Good morning, here is', '早上好，这是')}</text>{/if}
          {#if phase >= 2}
            <line x1={px} y1={py - 16} x2={px + VOXT_PILL_LIVE_MAX_W} y2={py - 16} stroke="var(--muted)" stroke-width="1.5" marker-start="url(#fp-arrow)" marker-end="url(#fp-arrow)" />
            <text x={px + VOXT_PILL_LIVE_MAX_W / 2} y={py - 22} text-anchor="middle" class="detail">{VOXT_PILL_LIVE_MAX_W}</text>
            <line x1={px - 16} y1={py} x2={px - 16} y2={py + VOXT_PILL_LIVE_H} stroke="var(--muted)" stroke-width="1.5" marker-start="url(#fp-arrow)" marker-end="url(#fp-arrow)" />
            <text x={px - 22} y={py + VOXT_PILL_LIVE_H / 2 + 4} text-anchor="end" class="detail">{VOXT_PILL_LIVE_H}</text>
          {/if}
          {#if phase >= 3}
            <rect x={86} y="196" width={VOXT_PILL_LINES_W} height="150" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x={W / 2} y="220" text-anchor="middle" class="tag">{t('default: multi-line box', '默认：多行框')}</text>
            {#each [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as i}
              <line x1="106" y1={240 + i * 11} x2={106 + (VOXT_PILL_LINES_TEXT_W - 60)} y2={240 + i * 11} stroke="var(--line)" stroke-width="2" />
            {/each}
            <text x={W / 2} y="366" text-anchor="middle" class="detail">{t(`text wraps at ${VOXT_PILL_LINES_TEXT_W}, up to ${VOXT_PILL_LINES_MAX} lines`, `文字在 ${VOXT_PILL_LINES_TEXT_W} 处换行，最多 ${VOXT_PILL_LINES_MAX} 行`)}</text>
          {/if}
          <text x={W / 2} y="396" text-anchor="middle" class="formula">{VOXT_PILL_ROW_H} + {VOXT_PILL_LIVE_GAP} + {VOXT_PILL_LINE_H} + {VOXT_PILL_LIVE_PAD_Y} + {VOXT_PILL_LIVE_PAD_Y} = {VOXT_PILL_LIVE_H}</text>
          <text x={W / 2} y="420" text-anchor="middle" class="formula">{VOXT_PILL_LIVE_TEXT_W} + {VOXT_PILL_LIVE_PAD_X} + {VOXT_PILL_LIVE_PAD_X} = {VOXT_PILL_LIVE_MAX_W}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: internal/overlay/layout (LiveH, LiveMaxW, LinesTextW, LinesMax).', '出处：internal/overlay/layout（LiveH、LiveMaxW、LinesTextW、LinesMax）。')}</text>
        {:else}
          {@const px = 20}
          {@const py = 70}
          <rect x={px} y={py} width={VOXT_PILL_LIVE_MAX_W} height={VOXT_PILL_LIVE_H} rx="12" fill="var(--bg)" stroke="var(--fg)" />
          <rect x={px + VOXT_PILL_LIVE_PAD_X} y={py + VOXT_PILL_LIVE_PAD_Y + 6} width={VOXT_PILL_ICON_SLOT} height={VOXT_PILL_ICON_SLOT} rx="3" fill="var(--accent)" />
          {#each Array.from({ length: 16 }, (_, i) => i) as i}
            {@const h = 6 + (i * 7) % 18}
            {@const cx = px + VOXT_PILL_LIVE_PAD_X + VOXT_PILL_ICON_SLOT + VOXT_PILL_GAP + i * (VOXT_PILL_WAVE_SLOT / 16) + 3}
            <line x1={cx} y1={py + VOXT_PILL_LIVE_PAD_Y + 14 - h / 2} x2={cx} y2={py + VOXT_PILL_LIVE_PAD_Y + 14 + h / 2} stroke="var(--accent)" stroke-width="3" stroke-linecap="round" />
          {/each}
          {#if phase >= 1}<text x={px + VOXT_PILL_LIVE_PAD_X} y={py + VOXT_PILL_ROW_H + VOXT_PILL_LIVE_GAP + VOXT_PILL_LINE_H - 2} class="detail">Good morning</text>{/if}
          <text x={W / 2} y="170" text-anchor="middle" class="formula">28 + 8 + 16 + 12 + 12 = {VOXT_PILL_LIVE_H}</text>
          <text x={W / 2} y="196" text-anchor="middle" class="formula">260 + 20 + 20 = {VOXT_PILL_LIVE_MAX_W}</text>
          {#if phase >= 2}
            <rect x="20" y="220" width="260" height="150" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="150" y="242" text-anchor="middle" class="tag">{t('default: multi-line', '默认：多行')}</text>
            {#each [0, 1, 2, 3, 4, 5, 6, 7, 8, 9] as i}
              <line x1="36" y1={258 + i * 11} x2="264" y2={258 + i * 11} stroke="var(--line)" stroke-width="2" />
            {/each}
          {/if}
          {#if phase >= 3}<text x={W / 2} y="392" text-anchor="middle" class="detail">{t(`wrap at ${VOXT_PILL_LINES_TEXT_W}, up to ${VOXT_PILL_LINES_MAX} lines`, `在 ${VOXT_PILL_LINES_TEXT_W} 处换行，最多 ${VOXT_PILL_LINES_MAX} 行`)}</text>{/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: overlay/layout.', '出处：overlay/layout。')}</text>
        {/if}

      {:else if step === 3}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('DRAFTS SHOW AT A STEADY PACE', '草稿按匀速显示')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('not one jump per chunk from the model', '不是模型来一块就跳一下')}</text>
        {#if !phone}
          <text x="70" y="96" class="label">{t('MODEL HAS WRITTEN', '模型写了')}</text>
          <rect x="220" y="82" width={written} height="20" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={220 + written + 8} y="97" class="detail">{written}</text>
          <text x="70" y="136" class="label">{t('CARD SHOWS', '卡片显示')}</text>
          <rect x="220" y="122" width={shownChars} height="20" rx="4" fill="var(--accent)" />
          <text x={220 + shownChars + 8} y="137" class="detail">{shownChars}</text>
          <text x="70" y="176" class="label">{t('LEFT TO SHOW', '还剩')}</text>
          <rect x="220" y="162" width={leftChars} height="20" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={220 + leftChars + 8} y="177" class="detail">{leftChars}</text>
          {#if phase >= 1}
            <text x={W / 2} y="226" text-anchor="middle" class="formula">{t(`rate = left ÷ ${VOXT_PILL_REVEAL_CATCHUP_MS / 1000} s = ${leftChars}/s (clamped ${VOXT_PILL_REVEAL_MIN}–${VOXT_PILL_REVEAL_MAX})`, `速度 = 剩余 ÷ ${VOXT_PILL_REVEAL_CATCHUP_MS / 1000} 秒 = ${leftChars}/秒（限 ${VOXT_PILL_REVEAL_MIN}–${VOXT_PILL_REVEAL_MAX}）`)}</text>
          {/if}
          {#if phase >= 2}
            <text x={W / 2} y="256" text-anchor="middle" class="formula">{t(`next ${VOXT_PILL_REVEAL_FRAME_MS} ms frame ≈ +${perFrame} characters`, `下一帧 ${VOXT_PILL_REVEAL_FRAME_MS} 毫秒约 +${perFrame} 个字`)}</text>
            <text x={W / 2} y="282" text-anchor="middle" class="detail">{t('a frame every 33 ms, so the text glides', '每 33 毫秒一帧，文字就滑顺了')}</text>
          {/if}
          {#if phase >= 3}
            <text x="70" y="326" class="label">{t('MODEL ENDED', '模型写完')}</text>
            <text x={W / 2} y="352" text-anchor="middle" class="formula">{t(`rate = max(2 × left, ${VOXT_PILL_REVEAL_MAX}) → all ${leftChars} in about a second`, `速度 = max(2 × 剩余, ${VOXT_PILL_REVEAL_MAX}) → ${leftChars} 个约一秒内显示完`)}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: overlay_stream.go (revealFrame, revealMin/Max, revealCatchUp).', '出处：overlay_stream.go（revealFrame、revealMin/Max、revealCatchUp）。')}</text>
        {:else}
          <text x="24" y="86" class="label">{t('MODEL WROTE', '模型写了')}</text>
          <rect x="140" y="72" width="140" height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="286" y="86" text-anchor="end" class="detail">{written}</text>
          <text x="24" y="122" class="label">{t('CARD SHOWS', '卡片显示')}</text>
          <rect x="140" y="108" width="84" height="18" rx="4" fill="var(--accent)" />
          <text x="286" y="122" text-anchor="end" class="detail">{shownChars}</text>
          <text x="24" y="158" class="label">{t('LEFT', '还剩')}</text>
          <rect x="140" y="144" width="56" height="18" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="286" y="158" text-anchor="end" class="detail">{leftChars}</text>
          {#if phase >= 1}<text x={W / 2} y="196" text-anchor="middle" class="formula">{t(`rate = ${leftChars} ÷ 1 s = ${leftChars}/s`, `速度 = ${leftChars} ÷ 1 秒 = ${leftChars}/秒`)}</text>{/if}
          {#if phase >= 2}
            <text x={W / 2} y="224" text-anchor="middle" class="detail">{t(`every ${VOXT_PILL_REVEAL_FRAME_MS} ms ≈ +${perFrame} characters`, `每 ${VOXT_PILL_REVEAL_FRAME_MS} 毫秒约 +${perFrame} 个字`)}</text>
          {/if}
          {#if phase >= 3}
            <text x="24" y="266" class="label">{t('MODEL ENDED', '模型写完')}</text>
            <text x={W / 2} y="294" text-anchor="middle" class="detail">{t(`rate = max(2 × left, ${VOXT_PILL_REVEAL_MAX})`, `速度 = max(2 × 剩余, ${VOXT_PILL_REVEAL_MAX})`)}</text>
            <text x={W / 2} y="320" text-anchor="middle" class="detail">{t('the rest in about a second', '剩下的约一秒内显示完')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: overlay_stream.go.', '出处：overlay_stream.go。')}</text>
        {/if}

      {:else if step === 4}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('WHAT THE PILL WAITS FOR', '浮窗在等什么')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t(`nothing for the first ${VOXT_PILL_WAIT_NOTE_MS} ms`, `头 ${VOXT_PILL_WAIT_NOTE_MS} 毫秒什么都不说`)}</text>
        {#if !phone}
          <rect x="30" y="80" width="300" height="240" rx="10" fill="var(--bg)" stroke="var(--eos)" />
          <text x="180" y="108" text-anchor="middle" class="label red">{t('MIC SILENT', '麦克风没声音')}</text>
          <text x="180" y="136" text-anchor="middle" class="detail">WaitMic</text>
          <rect x="70" y="156" width="14" height="26" rx="3" fill="var(--muted)" />
          {#each Array.from({ length: 10 }, (_, i) => i) as i}
            <line x1={110 + i * 14} y1="169" x2={110 + i * 14} y2="169" stroke="var(--line)" stroke-width="4" />
          {/each}
          <text x="180" y="214" text-anchor="middle" class="detail">{t('what you say now', '现在说的话')}</text>
          <text x="180" y="238" text-anchor="middle" class="detail">{t('is not recorded', '录不进去')}</text>
          <text x="180" y="282" text-anchor="middle" class="tag red">{t('fix the microphone', '检查麦克风')}</text>
          <rect x="390" y="80" width="300" height="240" rx="10" fill="var(--bg)" stroke="var(--gen)" />
          <text x="540" y="108" text-anchor="middle" class="label amber">{t('MODEL STARTING', '模型在启动')}</text>
          <text x="540" y="136" text-anchor="middle" class="detail">WaitModel</text>
          <rect x="430" y="156" width="14" height="26" rx="3" fill="var(--accent)" />
          {#each Array.from({ length: 10 }, (_, i) => i) as i}
            {@const h = 6 + (i * 7) % 16}
            <line x1={470 + i * 14} y1={169 - h / 2} x2={470 + i * 14} y2={169 + h / 2} stroke="var(--accent)" stroke-width="3" stroke-linecap="round" />
          {/each}
          <text x="540" y="214" text-anchor="middle" class="detail">{t('recording goes on', '录音照常进行')}</text>
          <text x="540" y="238" text-anchor="middle" class="detail">{t('the text comes late', '文字晚点到')}</text>
          <text x="540" y="282" text-anchor="middle" class="tag">{t('nothing to fix', '不用处理')}</text>
          <text x={W / 2} y="352" text-anchor="middle" class="detail">{t('a short wait under 0.4 s gets no word', '短于 0.4 秒的等待不提示')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: internal/session/wait.go; session.go (DefaultWaitNote).', '出处：internal/session/wait.go；session.go（DefaultWaitNote）。')}</text>
        {:else}
          <rect x="15" y="70" width="270" height="170" rx="10" fill="var(--bg)" stroke="var(--eos)" />
          <text x="150" y="96" text-anchor="middle" class="label red">{t('MIC SILENT', '麦克风没声音')}</text>
          <text x="150" y="122" text-anchor="middle" class="detail">{t('what you say now', '现在说的话')}</text>
          <text x="150" y="146" text-anchor="middle" class="detail">{t('is not recorded', '录不进去')}</text>
          <text x="150" y="186" text-anchor="middle" class="tag red">{t('fix the microphone', '检查麦克风')}</text>
          {#if phase >= 1}
            <rect x="15" y="260" width="270" height="170" rx="10" fill="var(--bg)" stroke="var(--gen)" />
            <text x="150" y="286" text-anchor="middle" class="label amber">{t('MODEL STARTING', '模型在启动')}</text>
            <text x="150" y="312" text-anchor="middle" class="detail">{t('recording goes on', '录音照常进行')}</text>
            <text x="150" y="336" text-anchor="middle" class="detail">{t('the text comes late', '文字晚点到')}</text>
            <text x="150" y="376" text-anchor="middle" class="tag">{t('nothing to fix', '不用处理')}</text>
          {/if}
          {#if phase >= 2}<text x={W / 2} y="452" text-anchor="middle" class="detail">{t('under 0.4 s: no word', '短于 0.4 秒不提示')}</text>{/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: session/wait.go.', '出处：session/wait.go。')}</text>
        {/if}

      {:else}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('WARNINGS BEFORE THE LIMITS', '到上限前的提醒')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('one line in the pill, while recording', '录音时，浮窗里一行字')}</text>
        {#if !phone}
          <text x="70" y="92" class="label">{t('LENGTH · 10:00', '时长 · 10:00')}</text>
          <line x1="70" y1="112" x2="650" y2="112" stroke="var(--line)" stroke-width="3" />
          <rect x={70 + 600 * (maxLenS - VOXT_PILL_LENGTH_WARN_S) / maxLenS} y="104" width={600 * VOXT_PILL_LENGTH_WARN_S / maxLenS} height="16" fill="var(--gen-soft)" stroke="var(--gen)" />
          <line x1={70 + 600 * elapsedS / maxLenS} y1="98" x2={70 + 600 * elapsedS / maxLenS} y2="126" stroke="var(--fg)" stroke-width="2" />
          <text x={70 + 600 * elapsedS / maxLenS} y="90" text-anchor="middle" class="detail">{t('now 9:18', '现在 9:18')}</text>
          {#if phase >= 1}<text x={W / 2} y="150" text-anchor="middle" class="detail amber">{t('last 60 s: pill counts down', '最后 60 秒：浮窗倒数')}</text>{/if}
          {#if phase >= 2}
            <rect x="250" y="164" width="220" height="52" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <circle cx="282" cy="190" r="8" fill="none" stroke="var(--eos)" stroke-width="2" />
            <text x="282" y="194" text-anchor="middle" class="mono" fill="var(--eos)">!</text>
            <text x="300" y="196" class="detail">{t(`stops in ${clock(lengthLeftS)}`, `还剩 ${clock(lengthLeftS)} 停`)}</text>
          {/if}
          {#if phase >= 2}
            <text x="70" y="270" class="label">{t('UPLOAD SIZE · 13:00', '上传大小 · 13:00')}</text>
            <line x1="70" y1="290" x2="650" y2="290" stroke="var(--line)" stroke-width="3" />
            <rect x={70 + 600 * (uploadLenS - VOXT_PILL_UPLOAD_WARN_S) / uploadLenS} y="282" width={600 * VOXT_PILL_UPLOAD_WARN_S / uploadLenS} height="16" fill="var(--accent-soft)" stroke="var(--accent)" />
            <line x1={70 + 600 * elapsedS / uploadLenS} y1="276" x2={70 + 600 * elapsedS / uploadLenS} y2="304" stroke="var(--fg)" stroke-width="2" />
            <text x="70" y="330" class="detail">{t('30 s before: near the size, sent in pieces', '提前 30 秒：快到大小上限，会分段发送')}</text>
            <text x="70" y="356" class="detail">{t('after: over the size, still sent in pieces', '超过后：已超出，仍分段发送')}</text>
          {/if}
          {#if phase >= 2}<text x={W / 2} y="392" text-anchor="middle" class="cut">{t('length limit is checked first', '先检查时长上限')}</text>{/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: session_overlay_state.go (limitNoteFor, #3840).', '出处：session_overlay_state.go（limitNoteFor，#3840）。')}</text>
        {:else}
          <text x="20" y="86" class="label">{t('LENGTH · 10:00', '时长 · 10:00')}</text>
          <line x1="20" y1="104" x2="280" y2="104" stroke="var(--line)" stroke-width="3" />
          <rect x={20 + 260 * (maxLenS - VOXT_PILL_LENGTH_WARN_S) / maxLenS} y="96" width={260 * VOXT_PILL_LENGTH_WARN_S / maxLenS} height="16" fill="var(--gen-soft)" stroke="var(--gen)" />
          <line x1={20 + 260 * elapsedS / maxLenS} y1="90" x2={20 + 260 * elapsedS / maxLenS} y2="118" stroke="var(--fg)" stroke-width="2" />
          <text x={20 + 260 * elapsedS / maxLenS} y="84" text-anchor="middle" class="detail">9:18</text>
          {#if phase >= 1}<text x={W / 2} y="142" text-anchor="middle" class="detail amber">{t('last 60 s: countdown', '最后 60 秒倒数')}</text>{/if}
          {#if phase >= 2}
            <rect x="20" y="158" width="260" height="48" rx="10" fill="var(--bg)" stroke="var(--fg)" />
            <text x="40" y="188" class="detail">{t(`stops in ${clock(lengthLeftS)}`, `还剩 ${clock(lengthLeftS)} 停`)}</text>
            <text x="20" y="240" class="label">{t('UPLOAD · 13:00', '上传 · 13:00')}</text>
            <line x1="20" y1="258" x2="280" y2="258" stroke="var(--line)" stroke-width="3" />
            <rect x={20 + 260 * (uploadLenS - VOXT_PILL_UPLOAD_WARN_S) / uploadLenS} y="250" width={260 * VOXT_PILL_UPLOAD_WARN_S / uploadLenS} height="16" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="20" y="298" class="detail">{t('30 s before: in pieces', '提前 30 秒：分段发送')}</text>
            <text x="20" y="322" class="detail">{t('after: over, still pieces', '超过后：仍分段')}</text>
            <text x={W / 2} y="360" text-anchor="middle" class="cut">{t('length checked first', '先检查时长')}</text>
          {/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: limitNoteFor.', '出处：limitNoteFor。')}</text>
        {/if}
      {/if}
      {#if !reduced}
        <LoopProgress ms={lapMs} {lap} x={phone ? 236 : 640} y={phone ? H - 44 : 20} />
      {/if}
    </svg>
  </div>
  <StepControls {step} total={stepCaptions.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 16px; font-weight: 650; fill: var(--fg); }
  .subtitle { font-size: 13px; font-weight: 600; fill: var(--accent); }
  .label { font-size: 12px; font-weight: 700; fill: var(--fg); }
  .detail { font-size: 11px; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 11.5px; fill: var(--fg); }
  .formula { font-family: var(--mono); font-size: 13px; font-weight: 650; fill: var(--fg); }
  .tag { font-size: 10.5px; fill: var(--muted); }
  .cut { font-size: 12px; font-weight: 650; fill: var(--accent); }
  .footnote { font-size: 11px; }
  .blue { fill: var(--accent); }
  .red { fill: var(--eos); }
  .amber { fill: var(--gen); }
  .muted { fill: var(--muted); }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .footnote, .cut { font-size: 11px; }
    .mono { font-size: 10.5px; }
    .formula { font-size: 11px; }
    .tag { font-size: 10px; }
  }
</style>
