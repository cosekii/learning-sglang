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
    VOXT_PILL_DEMO_WRITTEN,
    VOXT_PILL_DEMO_SHOWN,
    VOXT_PILL_DEMO_LENGTH_MAX_S,
    VOXT_PILL_DEMO_LENGTH_AT_S,
    VOXT_PILL_DEMO_UPLOAD_MAX_S,
    VOXT_PILL_DEMO_UPLOAD_AT_S,
    VOXT_PILL_DEMO_UPLOAD_PAST_S,
    VOXT_PILL_DEMO_BOTH_AT_S,
    VOXT_PILL_DEMO_LINES_GROW,
    VOXT_PILL_DEMO_LINES_TEN,
    VOXT_PILL_DEMO_LINES_OVER,
    VOXT_PILL_DEMO_LINES_ONE_MORE,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  const stepCaptions = [{
    caption: 'The pill and answer card share one overlay that draws five modes. A kept answer card opens a second window for a new pill.',
    captionZh: '浮窗和答案卡共用同一块窗口，它画五种模式。答案卡留着时，新浮窗另开一小块。',
  }, {
    caption: 'An empty single-line pill is 148 wide and 48 tall. The row is icon, gap, waveform, with 14 pad each side.',
    captionZh: '空的单行浮窗宽 148、高 48。一行是图标、间隔、波形，两边各 14 的内边距。',
  }, {
    caption: `The default multi-line pill is ${VOXT_PILL_LINES_W} wide and 76 tall even before words. Text adds 16 a line up to ten lines; past that it scrolls.`,
    captionZh: `默认的多行浮窗还没出字就有 ${VOXT_PILL_LINES_W} 宽、76 高。每多一行加 16，最多十行；再多的就在框里滚动。`,
  }, {
    caption: 'At most ten lines show while it follows the newest words. Scroll up and new words keep coming, but the view stays put until you return.',
    captionZh: '最多显示十行，并跟着最新的字。往上翻后新字照样进来，窗口停在原处。',
  }, {
    caption: 'After the model ends, the rest shows at max(2 × left, 160) a second. This tail takes 24 frames, about 0.79 s; the test allows 2.4 s.',
    captionZh: '模型结束时，卡片按 max(2 × 剩余, 160) 每秒补字。这个还剩 140 字的尾巴要 24 帧，约 0.79 秒；测试允许 2.4 秒。',
  }, {
    caption: 'The wait note starts 0.4 s after the session starts. An unstarted microphone says “Starting the microphone…”; a loading model shows only its icon.',
    captionZh: '等待提示从会话开始 0.4 秒后才出现。麦克风没启动时写“正在启动麦克风…”；模型加载时只有图标。',
  }, {
    caption: 'While you record, the pill checks three limits in order. The first true one becomes the note; time comes before upload.',
    captionZh: '录音时，浮窗按顺序看三个上限。先成立的那个成为提示；时长排在上传前面。',
  }, {
    caption: 'Stop or cancel ends a recording. Stop sends the words; cancel drops them but keeps the recording in History for Retry.',
    captionZh: '停止或取消都能结束录音。停止把文字送去识别；取消丢文字，录音留在历史里能重试。',
  }];

  const ariaLabels = [{
    en: 'The pill and answer card share one overlay window that draws five modes: hidden (nothing), recording (icon, waveform, live line), working (icon and loading dots), notice (its own one-line view), then the answer card. The mode list highlights the current one. When a kept answer card holds this window, a new Transcribe pill opens in a second small window.',
    zh: '浮窗和答案卡共用一块窗口，画五种模式：隐藏（什么都没有）、录音（图标、波形、实时文字行）、处理中（图标和加载点）、提示（它自己的一行视图），最后是答案卡。模式列表高亮当前的一种。答案卡留着占住这块窗口时，新听写的浮窗另开一块小窗。',
  }, {
    en: 'The empty single-line pill builds from its parts: a 16 icon slot, a 10 gap and a 94 waveform slot make 120; two 14 pads make 148 wide. The 28 row plus two 10 pads makes 48 tall. This is the single-line setting with no title, time or app name.',
    zh: '空的单行浮窗由零件搭成：16 的图标槽、10 的间隔、94 的波形槽组成 120；两边各 14 内边距得到宽 148。28 的一行加两个 10 内边距得到高 48。这是单行设置、没有标题、时间或 app 名的情形。',
  }, {
    en: `The default multi-line face starts ${VOXT_PILL_LINES_W} wide and 76 tall before any words, then grows by 16 a line as text arrives: 76, 108, then up to 220 for ten lines; past ten it scrolls. A single-line face instead uses the wider of its row and its text (at most 260) plus 40.`,
    zh: `默认的多行浮窗还没出字就是 ${VOXT_PILL_LINES_W} 宽、76 高，随文字每行加 16：76、108，最多十行到 220；超过十行就滚动。单行浮窗则取一行和文字（最多 260）中较宽的一个再加 40。`,
  }, {
    en: 'The multi-line pill grows line by line: eight lines make it 188 tall, ten lines make it 220. Past ten lines the height stays 220 and the text scrolls inside the box, following the newest words. Scrolling up moves the window to earlier lines and the thumb up; while scrolled up, new words keep arriving (the total rises) but the window stays put, so the count below the window grows. The earlier lines are kept above the window. Scrolling to the bottom resumes following.',
    zh: '多行浮窗随文字一行行长高：八行 188 高，十行 220 高。超过十行时高度停在 220，文字在框里滚动，跟着最新的字。往上翻时窗口移到前面的行，滚动条滑块也往上；翻上去以后新的字照样进来（总行数增加），但窗口不动，所以窗口下方的行数增加。前面的行留在窗口上方。滚到底部会恢复跟随。',
  }, {
    en: 'The model has written 340 characters and the card shows 200, so 140 are left; the ended-model rate is max(2 × 140, 160) = 280 a second, so the next 33 ms frame adds 9 (200, 209, 218 …). It reaches 340 in 24 frames, about 0.79 s.',
    zh: '模型写了 340 个字，卡片显示 200，还剩 140；模型结束后的速度是 max(2 × 140, 160) = 280 每秒，所以下一帧 33 毫秒加 9（200、209、218……）。24 帧到达 340，约 0.79 秒。',
  }, {
    en: 'After 0.4 s from the session start: an unstarted microphone puts “Starting the microphone…” in the pill line, and the explanation says what is said now is lost. A loading model shows the starting icon instead, with no pill line, and the accessibility label says “Loading the speech model…”.',
    zh: '会话开始 0.4 秒后：麦克风还没启动时，浮窗文字行写“正在启动麦克风…”，说明文字指出现在说的话会丢。模型在加载时只显示启动图标，浮窗没有文字行，图标的读屏标签是“正在加载语音模型…”。',
  }, {
    en: 'A priority list of three limit checks, shown only while recording: (1) the length limit within 60 s, (2) the upload size already passed, (3) the upload size within 30 s. The first true check becomes the pill note. Case A has a 10:00 length limit and no upload limit; in its last minute check 1 stays true and the note counts down 0:42, 0:41, 0:40. Case B has only a 13:00 upload limit at 12:40, so only check 3 is true and the note says the sound goes in pieces soon. Case C has only a 13:00 upload limit at 13:05, so check 2 is true and check 3 is skipped, and the note says it is over and sent in pieces. Case D sets both limits to 13:00 at 12:30, so check 1 (0:30 left) and check 3 are both true and check 1 wins.',
    zh: '三条上限检查的优先级列表，只在录音时出现：(1) 时长上限剩不到 60 秒，(2) 上传大小已超过，(3) 上传大小剩不到 30 秒。第一条成立的成为浮窗提示。例子 A 是 10:00 时长上限、没有上传上限；最后 60 秒里第 1 条一直成立，提示倒数 0:42、0:41、0:40。例子 B 只有 13:00 上传上限、现在 12:40，只有第 3 条成立，提示说声音快要分段。例子 C 只有 13:00 上传上限、现在 13:05，第 2 条成立、第 3 条被跳过，提示说已超出、分段发送。例子 D 把两个上限都设成 13:00、现在 12:30，第 1 条（还剩 0:30）和第 3 条都成立，第 1 条胜出。',
  }, {
    en: 'Two ways can end the recording shown as one pill. Stop is any enabled dictation shortcut, or only the one that started the session under Strict shortcuts: it finishes the recording and sends the words to the speech model, so the recognised text comes back. The cancel shortcut (Escape by default) ends the recording and drops the words, but the audio stays in History with a Retry action. One press sends one binding: if two features share the same keys, the first in settings order wins and the later duplicate is dropped. The pill closes in both cases.',
    zh: '有两种办法能结束同一块浮窗里的录音。停止是任一已启用的听写快捷键；打开严格快捷键时，只有发起这次会话的那个键算。停止会结束录音、把文字送去语音模型，识别结果会回来。取消键（默认 Escape）会结束录音并丢掉文字，但音频留在历史里，带一个重试操作。一次按键只发送一个绑定：两个功能用同一组键时，按设置顺序排在前面的生效，后面的重复项丢掉。两种情况浮窗都会关掉。',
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
  const H = $derived((phone ? [560, 500, 610, 410, 560, 540, 620, 560] : [430, 440, 480, 430, 480, 470, 430, 430])[step]);
  const PHASE_COUNTS = [5, 4, 4, 5, 4, 3, 6, 4];
  const PHASE_MS = 1100;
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
  const modeNames = ['HIDDEN', 'RECORDING', 'WORKING', 'NOTICE', 'ANSWER'];
  // The real tail recurrence: revealRunes with the model ended (live=false),
  // dt = revealFrame, rate = max(2*left/revealCatchUp, revealMax).
  const tailSeq: number[] = [VOXT_PILL_DEMO_SHOWN];
  {
    let shown = VOXT_PILL_DEMO_SHOWN;
    const dt = VOXT_PILL_REVEAL_FRAME_MS / 1000;
    while (shown < VOXT_PILL_DEMO_WRITTEN) {
      const left = VOXT_PILL_DEMO_WRITTEN - shown;
      const rate = Math.max((2 * left) / (VOXT_PILL_REVEAL_CATCHUP_MS / 1000), VOXT_PILL_REVEAL_MAX);
      shown = Math.min(VOXT_PILL_DEMO_WRITTEN, shown + Math.max(1, Math.round(rate * dt)));
      tailSeq.push(shown);
    }
  }
  const tailFrames = tailSeq.length - 1;
  const frameAt = (p: number) => Math.min(tailFrames, Math.round(p / (PHASE_COUNTS[4] - 1) * tailFrames));
  const shownNow = $derived(tailSeq[frameAt(phase)]);
  const leftNow = $derived(VOXT_PILL_DEMO_WRITTEN - shownNow);
  const liveRate = $derived(Math.min(Math.max(leftNow / (VOXT_PILL_REVEAL_CATCHUP_MS / 1000), VOXT_PILL_REVEAL_MIN), VOXT_PILL_REVEAL_MAX));
  const tailRate = $derived(Math.max((2 * leftNow) / (VOXT_PILL_REVEAL_CATCHUP_MS / 1000), VOXT_PILL_REVEAL_MAX));
  const nextAdd = $derived(Math.max(1, Math.round(tailRate * VOXT_PILL_REVEAL_FRAME_MS / 1000)));
  const phoneBarW = (v: number) => (v / VOXT_PILL_DEMO_WRITTEN) * 120;

  const clock = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  // Step 7 phases: (A) length-only countdown 0:42/0:41/0:40; (B) upload-only near
  // at 12:40, only check 3 true; (C) upload-only over at 13:05, check 2 wins;
  // (D) both limits near at 13:00, where check 1 beats check 3.

  // limitNoteFor is a switch, not exclusivity: show the first true check.
  const limitRulesTrue = (maxLen: number, upload: number, elapsed: number) => {
    const out: number[] = [];
    if (maxLen > 0 && maxLen - elapsed <= VOXT_PILL_LENGTH_WARN_S) out.push(0);
    if (upload > 0 && elapsed >= upload) out.push(1);
    if (upload > 0 && upload - elapsed <= VOXT_PILL_UPLOAD_WARN_S) out.push(2);
    return out;
  };
  const limitCase = $derived(
    phase <= 2
      ? { key: 'A', maxLen: VOXT_PILL_DEMO_LENGTH_MAX_S, upload: 0, elapsed: VOXT_PILL_DEMO_LENGTH_AT_S + phase }
      : phase === 3
        ? { key: 'B', maxLen: 0, upload: VOXT_PILL_DEMO_UPLOAD_MAX_S, elapsed: VOXT_PILL_DEMO_UPLOAD_AT_S }
        : phase === 4
          ? { key: 'C', maxLen: 0, upload: VOXT_PILL_DEMO_UPLOAD_MAX_S, elapsed: VOXT_PILL_DEMO_UPLOAD_PAST_S }
          : { key: 'D', maxLen: VOXT_PILL_DEMO_UPLOAD_MAX_S, upload: VOXT_PILL_DEMO_UPLOAD_MAX_S, elapsed: VOXT_PILL_DEMO_BOTH_AT_S },
  );
  const limitTrue = $derived(limitRulesTrue(limitCase.maxLen, limitCase.upload, limitCase.elapsed));
  const limitMatched = $derived(limitTrue.length ? limitTrue[0] : -1);
  const limitParams = $derived(
    t(
      `${limitCase.maxLen > 0 ? 'length ' + clock(limitCase.maxLen) : 'length none'} · ${limitCase.upload > 0 ? 'upload ' + clock(limitCase.upload) : 'upload none'} · now ${clock(limitCase.elapsed)}`,
      `${limitCase.maxLen > 0 ? '时长 ' + clock(limitCase.maxLen) : '无时长'} · ${limitCase.upload > 0 ? '上传 ' + clock(limitCase.upload) : '无上传'} · 现在 ${clock(limitCase.elapsed)}`,
    ),
  );
  const limitNoteText = $derived(
    limitMatched === 0
      ? t(`length · stops in ${clock(Math.max(0, limitCase.maxLen - limitCase.elapsed))}`, `时长 · 剩 ${clock(Math.max(0, limitCase.maxLen - limitCase.elapsed))} 停`)
      : limitMatched === 1
        ? t('upload · over · sent in pieces', '上传 · 超出 · 分段发送')
        : limitMatched === 2
          ? t('upload · near · sent in pieces', '上传 · 快到 · 分段发送')
          : t('no note', '无提示'),
  );
  const limitExplain = $derived(
    limitCase.key === 'D'
      ? t('check 3 is also true; check 1 comes first', '第 3 条也成立；第 1 条排在前')
      : limitCase.key === 'C'
        ? t('no length limit; upload passed, so check 2 wins', '没有时长上限；上传已超过，第 2 条命中')
        : limitCase.key === 'B'
          ? t('no length limit; 20 s to the upload limit, so check 3 wins', '没有时长上限；离上传上限还有 20 秒，第 3 条命中')
          : t('check 1 is true; no upload limit, so 2 and 3 are false', '第 1 条成立；没有上传上限，第 2、3 条不成立'),
  );

  // Step 8: stop finishes and sends; cancel drops the words but keeps the audio for Retry.
  const endExplainEn = [
    'Any dictation key or Cancel ends the recording.',
    'Stop finishes the recording and sends the words.',
    'The recognised text comes back as the result.',
    'Cancel drops the words; the recording waits in History for Retry.',
  ];
  const endExplainZh = [
    '任一已绑定听写键或取消键都能结束录音。',
    '停止会结束录音，把文字送去识别。',
    '识别出的文字作为结果回来。',
    '取消丢掉文字；录音留在历史里等重试。',
  ];
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="fp-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
      </defs>

      {#if step === 0}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('ONE SHARED OVERLAY · FIVE MODES', '共用一块浮窗 · 五种模式')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('pill and card share; a kept card opens a second', '浮窗和答案卡共用；保留答案卡时另开一块')}</text>
        {#if !phone}
          <rect x="200" y="76" width="320" height="80" rx="14" fill="var(--bg)" stroke="var(--fg)" stroke-dasharray={phase === 0 ? '5 4' : '0'} />
          {#if phase === 0}<text x="360" y="121" text-anchor="middle" class="detail muted">{t('nothing on screen', '屏幕上什么都没有')}</text>{/if}
          {#if phase === 1}
            <rect x="236" y="102" width="16" height="28" rx="3" fill="var(--accent)" />
            {#each Array.from({ length: 16 }, (_, i) => i) as i}
              {@const h = 6 + (i * 7) % 18}
              {@const cx = 236 + 16 + 10 + i * (94 / 16) + 3}
              <line x1={cx} y1={116 - h / 2} x2={cx} y2={116 + h / 2} stroke="var(--accent)" stroke-width="3" stroke-linecap="round" />
            {/each}
            <text x="360" y="150" text-anchor="middle" class="detail">Good morning</text>
          {/if}
          {#if phase === 2}
            <rect x="300" y="102" width="16" height="28" rx="3" fill="var(--accent)" />
            {#each Array.from({ length: 5 }, (_, i) => i) as i}
              <circle cx={342 + i * 18} cy="116" r="4" fill="var(--muted)" />
            {/each}
          {/if}
          {#if phase === 3}
            <circle cx="336" cy="116" r="9" fill="none" stroke="var(--eos)" stroke-width="2" />
            <text x="336" y="121" text-anchor="middle" class="mono" fill="var(--eos)">!</text>
            <text x="372" y="121" text-anchor="middle" class="detail">{t('check the shortcut', '检查快捷键')}</text>
          {/if}
          {#if phase === 4}
            <rect x="234" y="90" width="252" height="52" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="360" y="112" text-anchor="middle" class="tag amber">{t('the answer card', '答案卡')}</text>
            <text x="360" y="132" text-anchor="middle" class="detail">{t('“Good morning.”', '“早上好。”')}</text>
          {/if}
          {#if phase === 4}
            <rect x="548" y="80" width="144" height="60" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="620" y="98" text-anchor="middle" class="tag">{t('2nd window', '第二小窗')}</text>
            <rect x="566" y="104" width="14" height="24" rx="3" fill="var(--accent)" />
            {#each Array.from({ length: 8 }, (_, i) => i) as i}
              {@const h = 5 + (i * 5) % 14}
              {@const cx = 588 + i * 9}
              <line x1={cx} y1={116 - h / 2} x2={cx} y2={116 + h / 2} stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" />
            {/each}
            <text x="620" y="132" text-anchor="middle" class="detail">{t('new Transcribe pill', '新听写浮窗')}</text>
            <text x="620" y="154" text-anchor="middle" class="detail">{t('while the answer', '答案卡留着时')}</text>
            <text x="620" y="168" text-anchor="middle" class="detail">{t('card stays open', '另开这一块')}</text>
          {/if}
          <text x={W / 2} y="180" text-anchor="middle" class="tag">{t('MODE · ', '模式 · ')}{modeNames[phase]}</text>
          {#each [['0 HIDDEN', 'nothing'], ['1 RECORDING', 'icon + waveform + live line'], ['2 WORKING', 'icon + loading dots'], ['3 NOTICE', 'its own one-line view'], ['4 ANSWER', 'the card takes the window']] as [name, what], i}
            <rect x="70" y={206 + i * 40} width={phase === i ? 584 : 0} height="32" rx="6" fill="var(--accent-soft)" />
            <text x="84" y={227 + i * 40} class={phase === i ? 'label blue' : 'label'}>{name}</text>
            <text x="230" y={227 + i * 40} class="detail">{t(what, what)}</text>
          {/each}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: overlay.go (modes, dispatch); session_overlay_window.go (mode choice).', '出处：overlay.go（模式与分发）；session_overlay_window.go（模式选择）。')}</text>
        {:else}
          <rect x="20" y="70" width={phase === 4 ? 150 : 260} height="76" rx="14" fill="var(--bg)" stroke="var(--fg)" stroke-dasharray={phase === 0 ? '5 4' : '0'} />
          {#if phase === 0}<text x="150" y="112" text-anchor="middle" class="detail muted">{t('nothing on screen', '屏幕上什么都没有')}</text>{/if}
          {#if phase === 1}
            <rect x="44" y="94" width="14" height="26" rx="3" fill="var(--accent)" />
            {#each Array.from({ length: 12 }, (_, i) => i) as i}
              {@const h = 6 + (i * 7) % 16}
              <line x1={74 + i * 13} y1={107 - h / 2} x2={74 + i * 13} y2={107 + h / 2} stroke="var(--accent)" stroke-width="3" stroke-linecap="round" />
            {/each}
          {/if}
          {#if phase === 2}
            <rect x="90" y="94" width="14" height="26" rx="3" fill="var(--accent)" />
            {#each Array.from({ length: 5 }, (_, i) => i) as i}
              <circle cx={130 + i * 16} cy="107" r="4" fill="var(--muted)" />
            {/each}
          {/if}
          {#if phase === 3}
            <circle cx="130" cy="107" r="8" fill="none" stroke="var(--eos)" stroke-width="2" />
            <text x="130" y="111" text-anchor="middle" class="mono" fill="var(--eos)">!</text>
            <text x="160" y="111" class="detail">{t('check shortcut', '检查快捷键')}</text>
          {/if}
          {#if phase === 4}
            <rect x="30" y="84" width="126" height="48" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="93" y="105" text-anchor="middle" class="tag">{t('answer card', '答案卡')}</text>
            <text x="93" y="124" text-anchor="middle" class="detail">“Good morning.”</text>
            <rect x="182" y="78" width="106" height="64" rx="8" fill="var(--bg)" stroke="var(--line)" />
            <text x="235" y="96" text-anchor="middle" class="tag">{t('2nd window', '第二小窗')}</text>
            <rect x="196" y="104" width="12" height="22" rx="2" fill="var(--accent)" />
            {#each Array.from({ length: 6 }, (_, i) => i) as i}
              {@const h = 5 + (i * 5) % 12}
              <line x1={214 + i * 10} y1={115 - h / 2} x2={214 + i * 10} y2={115 + h / 2} stroke="var(--accent)" stroke-width="2.5" stroke-linecap="round" />
            {/each}
            <text x="235" y="136" text-anchor="middle" class="detail">{t('new pill', '新浮窗')}</text>
          {/if}
          <text x={W / 2} y="160" text-anchor="middle" class="tag">{t('MODE · ', '模式 · ')}{modeNames[phase]}</text>
          {#each [['0 HIDDEN', 'nothing'], ['1 RECORDING', 'icon + wave + line'], ['2 WORKING', 'icon + dots'], ['3 NOTICE', 'one-line view'], ['4 ANSWER', 'card; may open 2nd']] as [name, what], i}
            <rect x="12" y={160 + i * 74} width={phase === i ? 276 : 0} height="62" rx="6" fill="var(--accent-soft)" />
            <text x="24" y={184 + i * 74} class={phase === i ? 'label blue' : 'label'}>{name}</text>
            <text x="24" y={206 + i * 74} class="detail">{t(what, what)}</text>
          {/each}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: overlay.go.', '出处：overlay.go。')}</text>
        {/if}

      {:else if step === 1}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('EMPTY SINGLE-LINE PILL: 148 × 48', '空的单行浮窗：148 × 48')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('single-line setting · minimal row', '单行设置 · 最小一行')}</text>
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
            <line x1={px} y1={py - 16} x2={px + VOXT_PILL_W} y2={py - 16} stroke="var(--muted)" stroke-width="1.5" marker-start="url(#fp-arrow)" marker-end="url(#fp-arrow)" />
            <text x={px + VOXT_PILL_W / 2} y={py - 22} text-anchor="middle" class="detail">{VOXT_PILL_W}</text>
            <line x1={px - 16} y1={py} x2={px - 16} y2={py + VOXT_PILL_H} stroke="var(--muted)" stroke-width="1.5" marker-start="url(#fp-arrow)" marker-end="url(#fp-arrow)" />
            <text x={px - 22} y={py + VOXT_PILL_H / 2 + 4} text-anchor="end" class="detail">{VOXT_PILL_H}</text>
          {/if}
          <text x={W / 2} y="250" text-anchor="middle" class="formula">{phase <= 0 ? '0' : phase === 1 ? `${VOXT_PILL_ICON_SLOT}` : phase === 2 ? `${VOXT_PILL_ICON_SLOT} + ${VOXT_PILL_GAP} + ${VOXT_PILL_WAVE_SLOT} = ${rowW}` : `${rowW} + ${VOXT_PILL_PAD_X} + ${VOXT_PILL_PAD_X} = ${VOXT_PILL_W}`}</text>
          <text x={W / 2} y="280" text-anchor="middle" class="formula">{phase >= 3 ? `${VOXT_PILL_ROW_H} + ${VOXT_PILL_PAD_Y} + ${VOXT_PILL_PAD_Y} = ${VOXT_PILL_H}` : ''}</text>
          <text x={W / 2} y="316" text-anchor="middle" class="detail">{t('the row: icon 16, gap 10, waveform 94; 14 pad each side', '一行：图标 16、间隔 10、波形 94；两边各 14 内边距')}</text>
          <text x={W / 2} y="344" text-anchor="middle" class="detail">{t('no title, time or app name', '没有标题、时间或 app 名')}</text>
          <text x={W / 2} y="372" text-anchor="middle" class="detail">{t('the default is multi-line: Step 3', '默认是多行：见第 3 步')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: internal/overlay/layout (PillW, PillH); overlay_size.go (empty single-line face).', '出处：internal/overlay/layout（PillW、PillH）；overlay_size.go（空单行浮窗）。')}</text>
        {:else}
          {@const px = 76}
          {@const py = 96}
          <rect x={px} y={py} width={VOXT_PILL_W} height={VOXT_PILL_H} rx="12" fill="var(--bg)" stroke="var(--fg)" />
          {#if phase >= 1}<rect x={px + VOXT_PILL_PAD_X} y={py + VOXT_PILL_PAD_Y + 6} width={VOXT_PILL_ICON_SLOT} height={VOXT_PILL_ICON_SLOT} rx="3" fill="var(--accent)" />{/if}
          {#if phase >= 2}
            {#each Array.from({ length: 16 }, (_, i) => i) as i}
              {@const h = 6 + (i * 7) % 18}
              {@const cx = px + VOXT_PILL_PAD_X + VOXT_PILL_ICON_SLOT + VOXT_PILL_GAP + i * (VOXT_PILL_WAVE_SLOT / 16) + 3}
              <line x1={cx} y1={py + VOXT_PILL_H / 2 - h / 2} x2={cx} y2={py + VOXT_PILL_H / 2 + h / 2} stroke="var(--accent)" stroke-width="3" stroke-linecap="round" />
            {/each}
          {/if}
          <text x={W / 2} y="200" text-anchor="middle" class="formula">{phase <= 0 ? '0' : phase === 1 ? `${VOXT_PILL_ICON_SLOT}` : phase === 2 ? `16 + 10 + 94 = ${rowW}` : `120 + 14 + 14 = ${VOXT_PILL_W}`}</text>
          <text x={W / 2} y="228" text-anchor="middle" class="formula">{phase >= 3 ? `28 + 10 + 10 = ${VOXT_PILL_H}` : ''}</text>
          <text x={W / 2} y="262" text-anchor="middle" class="detail">{t('single-line · minimal row', '单行 · 最小一行')}</text>
          <text x={W / 2} y="290" text-anchor="middle" class="detail">{t('no title, time or app name', '没有标题、时间或 app 名')}</text>
          <text x={W / 2} y="318" text-anchor="middle" class="detail">{t('default is multi-line (Step 3)', '默认是多行（第 3 步）')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: layout; overlay_size.go.', '出处：layout；overlay_size.go。')}</text>
        {/if}

      {:else if step === 2}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t(`DEFAULT MULTI-LINE · ${VOXT_PILL_LINES_W} × ${VOXT_PILL_LIVE_H}`, `默认多行 · ${VOXT_PILL_LINES_W} × ${VOXT_PILL_LIVE_H}`)}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('it reserves a line before any word', '出字前先留一行')}</text>
        {#if !phone}
          {@const lines = phase <= 0 ? 0 : phase === 1 ? 1 : phase === 2 ? 3 : VOXT_PILL_LINES_MAX}
          {@const lineTerm = Math.max(lines, 1)}
          {@const boxH = Math.max(VOXT_PILL_LIVE_H, VOXT_PILL_ROW_H + VOXT_PILL_LIVE_GAP + lineTerm * VOXT_PILL_LINE_H + 2 * VOXT_PILL_LIVE_PAD_Y)}
          <rect x="110" y="86" width={VOXT_PILL_LINES_W} height={boxH} rx="12" fill="var(--bg)" stroke="var(--fg)" />
          <text x="360" y="108" text-anchor="middle" class="tag">{t('default multi-line face', '默认多行浮窗')}</text>
          {#if lines === 0}
            <text x="360" y={86 + boxH / 2 + 4} text-anchor="middle" class="detail muted">{t('no words yet · still 76 tall', '还没字 · 仍有 76 高')}</text>
          {:else}
            {#each Array.from({ length: lines }, (_, i) => i) as i}
              <line x1="130" y1={130 + i * VOXT_PILL_LINE_H} x2={130 + (VOXT_PILL_LINES_TEXT_W - 60)} y2={130 + i * VOXT_PILL_LINE_H} stroke="var(--line)" stroke-width="4" stroke-linecap="round" />
            {/each}
          {/if}
          <text x={110 + VOXT_PILL_LINES_W / 2} y={86 + boxH + 24} text-anchor="middle" class="formula">{VOXT_PILL_ROW_H} + {VOXT_PILL_LIVE_GAP} + {lineTerm} × {VOXT_PILL_LINE_H} + {VOXT_PILL_LIVE_PAD_Y} + {VOXT_PILL_LIVE_PAD_Y} = {phase <= 0 ? VOXT_PILL_LIVE_H : boxH}</text>
          {#if phase >= 3}<text x={W / 2} y={86 + boxH + 50} text-anchor="middle" class="detail">{t('ten lines max · then it scrolls', '最多十行 · 再多就滚动')}</text>{/if}
          <text x={W / 2} y={H - 40} text-anchor="middle" class="detail">{t('single-line instead: width = max(row, text≤260) + 40; row adds title/time/scene', '单行时：宽 = max(一行, 文字≤260) + 40；一行还加标题／时间／现场')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: settings.go (LiveLines true); overlay_size.go; layout.go (LinesHeight, LiveWidth).', '出处：settings.go（LiveLines 默认开）；overlay_size.go；layout.go（LinesHeight、LiveWidth）。')}</text>
        {:else}
          {@const lines = phase <= 0 ? 0 : phase === 1 ? 1 : phase === 2 ? 3 : VOXT_PILL_LINES_MAX}
          {@const lineTerm = Math.max(lines, 1)}
          {@const boxH = Math.max(VOXT_PILL_LIVE_H, VOXT_PILL_ROW_H + VOXT_PILL_LIVE_GAP + lineTerm * VOXT_PILL_LINE_H + 2 * VOXT_PILL_LIVE_PAD_Y)}
          <rect x="15" y="70" width="270" height={boxH} rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x="150" y="92" text-anchor="middle" class="tag">{t('default multi-line', '默认多行')}</text>
          {#if lines === 0}
            <text x="150" y={70 + boxH / 2 + 4} text-anchor="middle" class="detail muted">{t('no words · 76 tall', '没字 · 76 高')}</text>
          {:else}
            {#each Array.from({ length: lines }, (_, i) => i) as i}
              <line x1="32" y1={112 + i * VOXT_PILL_LINE_H} x2="268" y2={112 + i * VOXT_PILL_LINE_H} stroke="var(--line)" stroke-width="4" stroke-linecap="round" />
            {/each}
          {/if}
          <text x={W / 2} y={70 + boxH + 24} text-anchor="middle" class="formula">{phase <= 0 ? `${VOXT_PILL_LINES_W} × ${VOXT_PILL_LIVE_H}` : `${VOXT_PILL_LINES_W} × ${boxH}`}</text>
          {#if phase >= 3}<text x={W / 2} y={70 + boxH + 50} text-anchor="middle" class="detail">{t('up to ten lines', '最多十行')}</text>{/if}
          <text x={W / 2} y={H - 40} text-anchor="middle" class="detail">{t('single-line: max(row, text) + 40', '单行：max(一行, 文字) + 40')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: settings.go; overlay_size.go.', '出处：settings.go；overlay_size.go。')}</text>
        {/if}

      {:else if step === 3}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('PAST TEN LINES · THE BOX SCROLLS', '超过十行 · 框内滚动')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('height stops at 220 · text scrolls inside the box', '高度停在 220 · 文字在框里滚动')}</text>
        {#if !phone}
          {@const written = [VOXT_PILL_DEMO_LINES_GROW, VOXT_PILL_DEMO_LINES_TEN, VOXT_PILL_DEMO_LINES_OVER, VOXT_PILL_DEMO_LINES_OVER, VOXT_PILL_DEMO_LINES_ONE_MORE][phase]}
          {@const follow = phase < 3}
          {@const visible = Math.min(written, VOXT_PILL_LINES_MAX)}
          {@const start = follow ? written - visible + 1 : 1}
          {@const above = start - 1}
          {@const below = written - (start + visible - 1)}
          {@const boxH = VOXT_PILL_ROW_H + VOXT_PILL_LIVE_GAP + visible * VOXT_PILL_LINE_H + 2 * VOXT_PILL_LIVE_PAD_Y}
          {@const px = 170}
          {@const py = 84}
          {@const trackTop = py + 40}
          {@const trackH = boxH - 52}
          <rect x={px} y={py} width={VOXT_PILL_LINES_W} height={boxH} rx="12" fill="var(--bg)" stroke="var(--fg)" />
          <text x={px + VOXT_PILL_LINES_W / 2} y={py + 20} text-anchor="middle" class="tag">{t('default multi-line face', '默认多行浮窗')}</text>
          {#each Array.from({ length: visible }, (_, i) => i) as i}
            {@const wy = py + 46 + i * VOXT_PILL_LINE_H}
            <line x1={px + 24} y1={wy} x2={px + 324} y2={wy} stroke="var(--line)" stroke-width="4" stroke-linecap="round" />
            <text x={px + 340} y={wy + 4} class="tag">{t(`line ${start + i}`, `第 ${start + i} 行`)}</text>
          {/each}
          {#if written > visible}
            {@const thumbH = Math.max(12, trackH * visible / written)}
            {@const thumbY = trackTop + (trackH - thumbH) * ((start - 1) / Math.max(1, written - visible))}
            <line x1={px + VOXT_PILL_LINES_W - VOXT_PILL_LIVE_PAD_X} y1={trackTop} x2={px + VOXT_PILL_LINES_W - VOXT_PILL_LIVE_PAD_X} y2={trackTop + trackH} stroke="var(--line)" stroke-width="3" stroke-linecap="round" />
            <line x1={px + VOXT_PILL_LINES_W - VOXT_PILL_LIVE_PAD_X} y1={thumbY} x2={px + VOXT_PILL_LINES_W - VOXT_PILL_LIVE_PAD_X} y2={thumbY + thumbH} stroke="var(--accent)" stroke-width="4" stroke-linecap="round" />
          {/if}
          <line x1={px - 16} y1={py} x2={px - 16} y2={py + boxH} stroke="var(--muted)" stroke-width="1.5" marker-start="url(#fp-arrow)" marker-end="url(#fp-arrow)" />
          <text x={px - 24} y={py + boxH / 2 + 4} text-anchor="end" class="detail">{boxH}</text>
          <text x={W / 2} y={py + boxH + 30} text-anchor="middle" class="formula">{VOXT_PILL_ROW_H} + {VOXT_PILL_LIVE_GAP} + {visible} × {VOXT_PILL_LINE_H} + {VOXT_PILL_LIVE_PAD_Y} + {VOXT_PILL_LIVE_PAD_Y} = {boxH}</text>
          <text x={W / 2} y={py + boxH + 52} text-anchor="middle" class="detail">{follow ? t('following the newest words', '跟着最新的字') : t('scrolled up · new words do not pull you back', '翻上去了 · 新的字不会拉你回去')}</text>
          <text x={W / 2} y={py + boxH + 74} text-anchor="middle" class="cut">{t(`${written} written · showing lines ${start}–${start + visible - 1}`, `写了 ${written} 行 · 显示 ${start}–${start + visible - 1}`)}{above > 0 ? t(` · ${above} above the window`, ` · 上方还有 ${above} 行`) : ''}{below > 0 ? t(` · ${below} below the window`, ` · 下方还有 ${below} 行`) : ''}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Source: overlay_face.go (liveLines: follows the end, scrolls up); live_text_test.go (TestLiveLinesScroll).', '出处：overlay_face.go（liveLines：跟随末尾，往上翻看前面的行）；live_text_test.go（TestLiveLinesScroll）。')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('behavior.md §5.18g.', 'behavior.md §5.18g。')}</text>
        {:else}
          {@const written = [VOXT_PILL_DEMO_LINES_GROW, VOXT_PILL_DEMO_LINES_TEN, VOXT_PILL_DEMO_LINES_OVER, VOXT_PILL_DEMO_LINES_OVER, VOXT_PILL_DEMO_LINES_ONE_MORE][phase]}
          {@const follow = phase < 3}
          {@const visible = Math.min(written, VOXT_PILL_LINES_MAX)}
          {@const start = follow ? written - visible + 1 : 1}
          {@const above = start - 1}
          {@const below = written - (start + visible - 1)}
          {@const boxH = VOXT_PILL_ROW_H + VOXT_PILL_LIVE_GAP + visible * VOXT_PILL_LINE_H + 2 * VOXT_PILL_LIVE_PAD_Y}
          {@const px = 15}
          {@const py = 66}
          {@const trackTop = py + 40}
          {@const trackH = boxH - 52}
          <rect x={px} y={py} width="270" height={boxH} rx="10" fill="var(--bg)" stroke="var(--fg)" />
          <text x={px + 135} y={py + 18} text-anchor="middle" class="tag">{t('default multi-line', '默认多行')}</text>
          {#each Array.from({ length: visible }, (_, i) => i) as i}
            {@const wy = py + 42 + i * VOXT_PILL_LINE_H}
            <line x1={px + 10} y1={wy} x2={px + 150} y2={wy} stroke="var(--line)" stroke-width="4" stroke-linecap="round" />
            <text x={px + 162} y={wy + 4} class="tag">{t(`line ${start + i}`, `第 ${start + i} 行`)}</text>
          {/each}
          {#if written > visible}
            {@const thumbH = Math.max(12, trackH * visible / written)}
            {@const thumbY = trackTop + (trackH - thumbH) * ((start - 1) / Math.max(1, written - visible))}
            <line x1={px + 244} y1={trackTop} x2={px + 244} y2={trackTop + trackH} stroke="var(--line)" stroke-width="3" stroke-linecap="round" />
            <line x1={px + 244} y1={thumbY} x2={px + 244} y2={thumbY + thumbH} stroke="var(--accent)" stroke-width="4" stroke-linecap="round" />
          {/if}
          <text x={W / 2} y={py + boxH + 24} text-anchor="middle" class="formula">{VOXT_PILL_ROW_H} + {VOXT_PILL_LIVE_GAP} + {visible} × {VOXT_PILL_LINE_H} + {VOXT_PILL_LIVE_PAD_Y} + {VOXT_PILL_LIVE_PAD_Y} = {boxH}</text>
          <text x={W / 2} y={py + boxH + 44} text-anchor="middle" class="detail">{follow ? t('following the newest words', '跟着最新的字') : t('scrolled up · new words leave the view', '翻上去了 · 新字不进窗口')}</text>
          <text x={W / 2} y={py + boxH + 64} text-anchor="middle" class="cut">{t(`${written} written · lines ${start}–${start + visible - 1}`, `写了 ${written} 行 · 显示 ${start}–${start + visible - 1}`)}{above > 0 ? t(` · ${above} above`, ` · 上方 ${above} 行`) : ''}{below > 0 ? t(` · ${below} below`, ` · 下方 ${below} 行`) : ''}</text>
          <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Source: overlay_face.go (liveLines).', '出处：overlay_face.go（liveLines）。')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('live_text_test.go · behavior.md §5.18g.', 'live_text_test.go · behavior.md §5.18g。')}</text>
        {/if}

      {:else if step === 4}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('MODEL ENDED: THE REST CATCHES UP', '模型写完：剩下的补上')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('30–160 a second live · tail max(2 × left, 160)', '实时 30–160 · 尾巴 max(2 × 剩余, 160)')}</text>
        {#if !phone}
          <text x="70" y="96" class="label">{t('WRITTEN', '写了')}</text>
          <rect x="200" y="82" width={VOXT_PILL_DEMO_WRITTEN} height="20" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={200 + VOXT_PILL_DEMO_WRITTEN + 8} y="97" class="detail">{VOXT_PILL_DEMO_WRITTEN}</text>
          <text x="70" y="136" class="label">{t('SHOWN', '显示')}</text>
          <rect x="200" y="122" width={shownNow} height="20" rx="4" fill="var(--accent)" />
          <text x={200 + shownNow + 8} y="137" class="detail">{shownNow}</text>
          <text x="70" y="176" class="label">{t('LEFT', '还剩')}</text>
          <rect x="200" y="162" width={leftNow} height="20" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={200 + leftNow + 8} y="177" class="detail">{leftNow}</text>
          <text x={W / 2} y="222" text-anchor="middle" class="formula">{t(`live rate = clamp(${leftNow} ÷ 1 s, 30, 160) = ${liveRate.toFixed(0)}/s`, `实时速度 = clamp(${leftNow} ÷ 1 秒, 30, 160) = ${liveRate.toFixed(0)}/秒`)}</text>
          <text x={W / 2} y="252" text-anchor="middle" class="formula">{t(`ended rate = max(2 × ${leftNow}, 160) = ${tailRate.toFixed(0)}/s`, `结束时速度 = max(2 × ${leftNow}, 160) = ${tailRate.toFixed(0)}/秒`)}{leftNow > 0 ? t(` → +${nextAdd} next frame`, ` → 下一帧 +${nextAdd}`) : ''}</text>
          <text x={W / 2} y="282" text-anchor="middle" class="detail">{t(`frame ${frameAt(phase)} of ${tailFrames} · ${VOXT_PILL_REVEAL_FRAME_MS} ms each`, `第 ${frameAt(phase)} 帧，共 ${tailFrames} 帧 · 每帧 ${VOXT_PILL_REVEAL_FRAME_MS} 毫秒`)}</text>
          {#if phase >= 3}<text x={W / 2} y="312" text-anchor="middle" class="cut">{t(`all ${VOXT_PILL_DEMO_WRITTEN} in ${tailFrames} frames ≈ ${(tailFrames * VOXT_PILL_REVEAL_FRAME_MS / 1000).toFixed(2)} s; test allows 2.4 s`, `${tailFrames} 帧到 ${VOXT_PILL_DEMO_WRITTEN}，约 ${(tailFrames * VOXT_PILL_REVEAL_FRAME_MS / 1000).toFixed(2)} 秒；测试允许 2.4 秒`)}</text>{/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: overlay_stream.go (revealRunes); overlay_stream_test.go (2.4 s).', '出处：overlay_stream.go（revealRunes）；overlay_stream_test.go（2.4 秒）。')}</text>
        {:else}
          <text x="24" y="86" class="label">{t('WRITTEN', '写了')}</text>
          <rect x="150" y="72" width={phoneBarW(VOXT_PILL_DEMO_WRITTEN)} height="18" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="150" y="112" class="label">{t('SHOWN', '显示')}</text>
          <rect x="150" y="98" width={phoneBarW(shownNow)} height="18" rx="4" fill="var(--accent)" />
          <text x="24" y="146" class="label">{t('LEFT', '还剩')}</text>
          <rect x="150" y="132" width={phoneBarW(leftNow)} height="18" rx="4" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={W / 2} y="180" text-anchor="middle" class="formula">{`live clamp(${leftNow},30,160)=${liveRate.toFixed(0)}/s`}</text>
          <text x={W / 2} y="208" text-anchor="middle" class="formula">{`max(2×${leftNow},160)=${tailRate.toFixed(0)}/s`}{leftNow > 0 ? ` → +${nextAdd}` : ''}</text>
          <text x={W / 2} y="238" text-anchor="middle" class="detail">{`frame ${frameAt(phase)} / ${tailFrames}`}</text>
          {#if phase >= 3}<text x={W / 2} y="270" text-anchor="middle" class="detail">{t(`${tailFrames} frames ≈ ${(tailFrames * VOXT_PILL_REVEAL_FRAME_MS / 1000).toFixed(2)} s`, `${tailFrames} 帧约 ${(tailFrames * VOXT_PILL_REVEAL_FRAME_MS / 1000).toFixed(2)} 秒`)}</text>{/if}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: overlay_stream.go.', '出处：overlay_stream.go。')}</text>
        {/if}

      {:else if step === 5}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('WHAT THE PILL WAITS FOR', '浮窗在等什么')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t(`the note starts ${VOXT_PILL_WAIT_NOTE_MS} ms after the session starts`, `会话开始 ${VOXT_PILL_WAIT_NOTE_MS} 毫秒后才提示`)}</text>
        {#if !phone}
          <rect x="150" y="78" width="420" height="96" rx="14" fill="var(--bg)" stroke="var(--fg)" />
          {#if phase === 0}
            <rect x="188" y="100" width="16" height="28" rx="3" fill="var(--accent)" />
            {#each Array.from({ length: 16 }, (_, i) => i) as i}
              {@const h = 6 + (i * 7) % 18}
              {@const cx = 188 + 16 + 10 + i * (94 / 16) + 3}
              <line x1={cx} y1={114 - h / 2} x2={cx} y2={114 + h / 2} stroke="var(--accent)" stroke-width="3" stroke-linecap="round" />
            {/each}
            <text x="360" y="150" text-anchor="middle" class="tag">{t('no wait yet', '还没在等')}</text>
          {:else if phase === 1}
            <rect x="188" y="100" width="16" height="28" rx="3" fill="var(--accent)" />
            <text x="360" y="150" text-anchor="middle" class="detail">{t('Starting the microphone…', '正在启动麦克风…')}</text>
          {:else}
            <circle cx="196" cy="114" r="13" fill="none" stroke="var(--accent)" stroke-width="3" />
            <circle cx="196" cy="114" r="5" fill="var(--accent)" />
            <text x="360" y="150" text-anchor="middle" class="tag">{t('no line · icon only', '没有文字行 · 只有图标')}</text>
          {/if}
          <rect x="60" y="196" width="300" height="112" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 4" />
          <text x="210" y="220" text-anchor="middle" class="label">{t('WaitMic', 'WaitMic')} {phase === 1 ? '◀' : ''}</text>
          <text x="210" y="246" text-anchor="middle" class="detail">{t('microphone not started', '麦克风还没启动')}</text>
          <text x="210" y="270" text-anchor="middle" class="detail">{t('what you say now is lost', '现在说的话会丢')}</text>
          <rect x="374" y="196" width="286" height="112" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 4" />
          <text x="517" y="220" text-anchor="middle" class="label">{t('WaitModel', 'WaitModel')} {phase === 2 ? '◀' : ''}</text>
          <text x="517" y="246" text-anchor="middle" class="detail">{t('model still loading', '模型还在加载')}</text>
          <text x="517" y="270" text-anchor="middle" class="detail">{t('recording kept · text later', '录音保留 · 文字晚到')}</text>
          <text x={W / 2} y="330" text-anchor="middle" class="tag">{t('dashed boxes are explanation, not pill content', '虚线框是解释，不是浮窗内容')}</text>
          <text x={W / 2} y="356" text-anchor="middle" class="detail">{t('the icon’s accessibility label: “Loading the speech model…”', '图标读屏标签：“正在加载语音模型…”')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: session_overlay_state.go; uitext/session.go; wait.go (timer from start).', '出处：session_overlay_state.go；uitext/session.go；wait.go（从开始计时）。')}</text>
        {:else}
          <rect x="20" y="70" width="260" height="88" rx="12" fill="var(--bg)" stroke="var(--fg)" />
          {#if phase === 0}
            <text x="150" y="118" text-anchor="middle" class="tag">{t('no wait yet', '还没在等')}</text>
          {:else if phase === 1}
            <text x="150" y="118" text-anchor="middle" class="detail">{t('Starting the microphone…', '正在启动麦克风…')}</text>
          {:else}
            <circle cx="70" cy="112" r="12" fill="none" stroke="var(--accent)" stroke-width="2.5" />
            <circle cx="70" cy="112" r="4" fill="var(--accent)" />
            <text x="150" y="118" text-anchor="middle" class="tag">{t('icon only', '只有图标')}</text>
          {/if}
          <rect x="15" y="176" width="270" height="120" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 4" />
          <text x="150" y="200" text-anchor="middle" class="label">WaitMic {phase === 1 ? '◀' : ''}</text>
          <text x="150" y="226" text-anchor="middle" class="detail">{t('mic not started', '麦克风没启动')}</text>
          <text x="150" y="250" text-anchor="middle" class="detail">{t('what you say is lost', '说的话会丢')}</text>
          <rect x="15" y="310" width="270" height="120" rx="10" fill="var(--bg)" stroke="var(--line)" stroke-dasharray="5 4" />
          <text x="150" y="334" text-anchor="middle" class="label">WaitModel {phase === 2 ? '◀' : ''}</text>
          <text x="150" y="360" text-anchor="middle" class="detail">{t('model loading', '模型在加载')}</text>
          <text x="150" y="384" text-anchor="middle" class="detail">{t('recording kept', '录音保留')}</text>
          <text x={W / 2} y="462" text-anchor="middle" class="tag">{t('dashed = explanation', '虚线 = 解释')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: session_overlay_state.go.', '出处：session_overlay_state.go。')}</text>
        {/if}

      {:else if step === 6}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('LIMIT NOTES · FIRST MATCH WINS', '上限提醒 · 从上往下第一条命中')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('three checks in order · only while recording', '三条检查按顺序 · 只在录音时')}</text>
        {#if !phone}
          {#each [['1 · length ≤ 60 s left', '1 · 时长剩 ≤ 60 秒'], ['2 · upload passed', '2 · 上传已超过'], ['3 · upload ≤ 30 s left', '3 · 上传剩 ≤ 30 秒']] as [en, zh], i}
            {@const x = 20 + i * 233}
            {@const isMatch = limitMatched === i}
            {@const isAlso = !isMatch && limitTrue.includes(i)}
            <rect x={x} y="76" width="214" height="60" rx="8" fill={isMatch ? 'var(--accent-soft)' : 'var(--bg)'} stroke={isMatch ? 'var(--accent)' : 'var(--line)'} stroke-width={isMatch ? 2 : 1.2} stroke-dasharray={isAlso ? '5 4' : '0'} />
            <text x={x + 12} y="100" class="label" style={isMatch ? 'fill: var(--accent)' : ''}>{t(en, zh)}</text>
            {#if isMatch}
              <text x={x + 12} y="122" class="cut">{t('matched · shown', '命中 · 显示')}</text>
            {:else if isAlso}
              <text x={x + 12} y="122" class="detail muted">{t('also true · skipped', '也成立 · 跳过')}</text>
            {:else}
              <text x={x + 12} y="122" class="detail muted">{t('not true', '不成立')}</text>
            {/if}
          {/each}
          <text x="24" y="170" class="label">{t(`NOW · CASE ${limitCase.key}`, `现在 · 例子 ${limitCase.key}`)}</text>
          <text x="24" y="194" class="detail">{limitParams}</text>
          <rect x="60" y="208" width="600" height="46" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="360" y="236" text-anchor="middle" class="cut">{limitNoteText}</text>
          <text x={W / 2} y="284" text-anchor="middle" class="detail">{limitExplain}</text>
          <text x={W / 2} y="310" text-anchor="middle" class="detail">{t('in pieces = sent to the speech model as you talk, not all at the end', '分段 = 边说边把声音送给语音模型，不是最后整段送')}</text>
          <text x={W / 2} y="336" text-anchor="middle" class="tag">{t('a note shows only while recording; it clears when recording stops', '只在录音时显示；停止录音就清空')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: session_overlay_state.go (limitNoteFor, switch order); overlay_limit_test.go (both 13:00 → length note).', '出处：session_overlay_state.go（limitNoteFor，switch 顺序）；overlay_limit_test.go（两个 13:00 → 时长提醒）。')}</text>
        {:else}
          {#each [['1 · length ≤ 60 s left', '1 · 时长剩 ≤ 60 秒'], ['2 · upload passed', '2 · 上传已超过'], ['3 · upload ≤ 30 s left', '3 · 上传剩 ≤ 30 秒']] as [en, zh], i}
            {@const y = 66 + i * 50}
            {@const isMatch = limitMatched === i}
            {@const isAlso = !isMatch && limitTrue.includes(i)}
            <rect x="12" y={y} width="276" height="42" rx="8" fill={isMatch ? 'var(--accent-soft)' : 'var(--bg)'} stroke={isMatch ? 'var(--accent)' : 'var(--line)'} stroke-width={isMatch ? 2 : 1.2} stroke-dasharray={isAlso ? '5 4' : '0'} />
            <text x="24" y={y + 18} class="label" style={isMatch ? 'fill: var(--accent)' : ''}>{t(en, zh)}</text>
            <text x="24" y={y + 34} class={isMatch ? 'cut' : 'detail muted'}>{isMatch ? t('matched · shown', '命中 · 显示') : isAlso ? t('also true · skipped', '也成立 · 跳过') : t('not true', '不成立')}</text>
          {/each}
          <text x="24" y="232" class="label">{t(`NOW · CASE ${limitCase.key}`, `现在 · 例子 ${limitCase.key}`)}</text>
          <text x="24" y="254" class="detail">{limitParams}</text>
          <rect x="12" y="266" width="276" height="44" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="150" y="293" text-anchor="middle" class="cut">{limitNoteText}</text>
          <text x={W / 2} y="330" text-anchor="middle" class="detail">{limitExplain}</text>
          <text x={W / 2} y="352" text-anchor="middle" class="detail">{t('in pieces = sent to the model as you talk', '分段 = 边说边送给模型')}</text>
          <text x={W / 2} y="374" text-anchor="middle" class="tag">{t('only while recording', '只在录音时')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: limitNoteFor (switch order); overlay_limit_test.go.', '出处：limitNoteFor（switch 顺序）；overlay_limit_test.go。')}</text>
        {/if}
      {:else}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('STOP OR CANCEL · TWO ENDINGS', '停止或取消 · 两种结局')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('two keys on the same pill', '同一浮窗上的两个键')}</text>
        {#if !phone}
          {@const stopOn = phase === 1 || phase === 2}
          {@const cancelOn = phase === 3}
          <rect x="90" y="74" width="250" height="52" rx="10" fill={stopOn ? 'var(--accent-soft)' : 'var(--bg)'} stroke={stopOn ? 'var(--accent)' : 'var(--line)'} stroke-width={stopOn ? 2 : 1.2} />
          <text x="215" y="98" text-anchor="middle" class={stopOn ? 'label blue' : 'label'}>{t('STOP', '停止')}</text>
          <text x="215" y="116" text-anchor="middle" class="detail">{t('any dictation key', '任一已绑定听写键')}</text>
          <rect x="380" y="74" width="250" height="52" rx="10" fill={cancelOn ? 'var(--gen-soft)' : 'var(--bg)'} stroke={cancelOn ? 'var(--gen)' : 'var(--line)'} stroke-width={cancelOn ? 2 : 1.2} />
          <text x="505" y="98" text-anchor="middle" class={cancelOn ? 'label amber' : 'label'}>{t('CANCEL (Esc)', '取消（Esc）')}</text>
          <text x="505" y="116" text-anchor="middle" class="detail">{t('the cancel key', '取消键')}</text>
          {#if phase <= 1}
            <rect x="250" y="150" width="220" height="58" rx="14" fill="var(--bg)" stroke="var(--fg)" />
            <rect x="280" y="166" width="16" height="28" rx="3" fill="var(--accent)" />
            {#each Array.from({ length: 10 }, (_, i) => i) as i}
              {@const h = 6 + (i * 7) % 18}
              <line x1={312 + i * 12} y1={179 - h / 2} x2={312 + i * 12} y2={179 + h / 2} stroke="var(--accent)" stroke-width="3" stroke-linecap="round" />
            {/each}
            {#if phase === 1}<text x="360" y="200" text-anchor="middle" class="tag">{t('finishing…', '收尾中…')}</text>{/if}
          {:else if phase === 2}
            <rect x="150" y="150" width="420" height="58" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="360" y="176" text-anchor="middle" class="cut">{t('words sent · text delivered', '文字送出 · 结果回来')}</text>
            <text x="360" y="196" text-anchor="middle" class="detail">{t('the recording is done', '录音结束')}</text>
          {:else}
            <rect x="150" y="150" width="420" height="58" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="360" y="176" text-anchor="middle" class="cut">{t('History · cancelled · Retry', '历史 · 已取消 · 重试')}</text>
            <text x="360" y="196" text-anchor="middle" class="detail">{t('the words are dropped', '文字被丢掉')}</text>
          {/if}
          <text x={W / 2} y="252" text-anchor="middle" class="detail">{t(endExplainEn[phase], endExplainZh[phase])}</text>
          <text x={W / 2} y="274" text-anchor="middle" class="detail">{t('one press → one binding; a shared chord keeps the first in settings order', '一次按键只发一个绑定；同一个键被两个功能占用时，排在前面的生效')}</text>
          <text x={W / 2} y="294" text-anchor="middle" class="detail">{t('Strict shortcuts: while recording, only the key that started it stops', '严格快捷键：录音时只有发起这次会话的那个键能停')}</text>
          <text x={W / 2} y="330" text-anchor="middle" class="cut">{t('NEXT · NOTICING A MEETING', '下一页 · 发现会议')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: hotkey.go (Build, Route); session_hotkeys.go; feature_keys.go.', '出处：hotkey.go（Build、Route）；session_hotkeys.go；feature_keys.go。')}</text>
        {:else}
          {@const stopOn = phase === 1 || phase === 2}
          {@const cancelOn = phase === 3}
          <rect x="12" y="62" width="276" height="40" rx="10" fill={stopOn ? 'var(--accent-soft)' : 'var(--bg)'} stroke={stopOn ? 'var(--accent)' : 'var(--line)'} stroke-width={stopOn ? 2 : 1.2} />
          <text x="150" y="80" text-anchor="middle" class={stopOn ? 'label blue' : 'label'}>{t('STOP', '停止')}</text>
          <text x="150" y="95" text-anchor="middle" class="detail">{t('any dictation key', '任一已绑定听写键')}</text>
          <rect x="12" y="110" width="276" height="40" rx="10" fill={cancelOn ? 'var(--gen-soft)' : 'var(--bg)'} stroke={cancelOn ? 'var(--gen)' : 'var(--line)'} stroke-width={cancelOn ? 2 : 1.2} />
          <text x="150" y="128" text-anchor="middle" class={cancelOn ? 'label amber' : 'label'}>{t('CANCEL (Esc)', '取消（Esc）')}</text>
          <text x="150" y="143" text-anchor="middle" class="detail">{t('the cancel key', '取消键')}</text>
          {#if phase <= 1}
            <rect x="40" y="164" width="220" height="54" rx="14" fill="var(--bg)" stroke="var(--fg)" />
            <rect x="68" y="178" width="14" height="26" rx="3" fill="var(--accent)" />
            {#each Array.from({ length: 8 }, (_, i) => i) as i}
              {@const h = 6 + (i * 7) % 16}
              <line x1={96 + i * 13} y1={191 - h / 2} x2={96 + i * 13} y2={191 + h / 2} stroke="var(--accent)" stroke-width="3" stroke-linecap="round" />
            {/each}
            {#if phase === 1}<text x="150" y="212" text-anchor="middle" class="tag">{t('finishing…', '收尾中…')}</text>{/if}
          {:else if phase === 2}
            <rect x="20" y="164" width="260" height="54" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="190" text-anchor="middle" class="cut">{t('words sent', '文字送出')}</text>
            <text x="150" y="208" text-anchor="middle" class="detail">{t('text delivered', '结果回来')}</text>
          {:else}
            <rect x="20" y="164" width="260" height="54" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="190" text-anchor="middle" class="cut">{t('History · cancelled', '历史 · 已取消')}</text>
            <text x="150" y="208" text-anchor="middle" class="detail">{t('Retry is offered', '可以重试')}</text>
          {/if}
          <text x={W / 2} y="248" text-anchor="middle" class="detail">{t(endExplainEn[phase], endExplainZh[phase])}</text>
          <text x={W / 2} y="270" text-anchor="middle" class="detail">{t('one press → one binding; a duplicate keeps the first', '一次按键只发一个绑定；重复时取前面的')}</text>
          <text x={W / 2} y="288" text-anchor="middle" class="detail">{t('Strict: while recording, only the starting key stops', '严格时只有发起录音的那个键能停')}</text>
          <text x={W / 2} y="316" text-anchor="middle" class="cut">{t('NEXT · NOTICING A MEETING', '下一页 · 发现会议')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Source: hotkey.go; session_hotkeys.go; feature_keys.go.', '出处：hotkey.go；session_hotkeys.go。')}</text>
        {/if}
      {/if}
      {#if !reduced}
        <LoopProgress ms={lapMs} {lap} x={phone ? 236 : 640} y={phone ? (step === 2 ? H - 70 : H - 44) : 20} />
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
