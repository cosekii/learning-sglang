<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { fade } from 'svelte/transition';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { DEMO_DICTATION_COUNT, DEMO_SESSION_COUNT } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Each dictation gets a new session ID, a tag for its results.',
    captionZh: '每次听写都有新的 session ID，也就是结果的标签。',
  }, {
    caption: 'One key press starts session A. Two stops write its two texts: heard, then final.',
    captionZh: '按一下键启动 session A。两站各写它的一段文字：先听到的，再最后的。',
  }, {
    caption: 'Rewrite answer A stepped back; B is a new dictation. Late A keeps its own window, B is written.',
    captionZh: '改写答案 A 让到后台，B 是新听写。晚到的 A 回自己的小窗，B 写进 B。',
  }, {
    caption: 'Cancel A during recognition or tidying. Nothing is delivered; the record keeps the heard words only if recognition had finished.',
    captionZh: '识别中或整理中取消 A。都不交付；只有识别已经完成时，记录里才留着听到的话。',
  }, {
    caption: 'A session has a name for where it is. The six stops are six names; done, cancelled and failed end it.',
    captionZh: 'session 每站有一个名字。六站六个名字；done、cancelled、failed 都是结束。',
  }, {
    caption: 'Start refuses while a foreground session is live. Only a start that needs no card runs beside an answer in the back.',
    captionZh: '有前台 session 在跑时，开始请求被拒绝。只有不需要卡片的开始，才能和后台答案一起跑。',
  }, {
    caption: "Four checks kept A's result with A. A late or cancelled result cannot mix into the next dictation.",
    captionZh: '四道检查让 A 的结果留在 A。晚到或被取消的结果，不会混进下一次听写。',
  }];
  const ariaLabels = [{
    en: 'The picture builds in order: dictation 1 appears, then its new session ID A, then its results; dictation 2, session ID B and results 2 follow; A and B are different, so the two results stay apart.',
    zh: '画面按顺序形成：先出现第 1 次听写，再出现它的新 session ID A，再出现它的结果；随后是第 2 次听写、session ID B 和第 2 次的结果；A 和 B 不同，两次结果因此分开。',
  }, {
    en: 'One key press starts session A, and the blue A tag walks the six stops in order: key press, helper, sound to words, tidy words, you see text, save text. Each stop, with its name and product, appears as the tag arrives and stays; no stop gets a new tag. The speech stop writes the heard text as RawText, the tidy stop writes the final text as Result, and the save stop keeps both in one record.',
    zh: '按一下键启动 session A，蓝色的 A 标签按顺序走过六站：按键、helper、声音变文字、整理文字、看到文字、保存文字。标签走到哪一站，哪一站才带着名字和产物出现并留下；没有一站换新标签。语音这一站把听到的话写成 RawText，整理这一站把最后的话写成 Result，保存这一站把两份一起留在同一条记录里。',
  }, {
    en: 'This is a new constructed example, not Step 2: A is a rewrite answer that stepped back while still composing, and B is a new dictation. Late A arrives at the same-session check, which first shows only its question; the answer A ≠ B then lands on it, and A is kept out of B, going to A’s own result window and saved results; B’s own result meets the same unanswered check, the answer B = B lands, and B is written into B.',
    zh: '这是一个新的构造例子，不是第 2 步：A 是一张还在整理时让到后台的改写答案，B 是一次新听写。晚到的 A 到达「同一个 session 吗？」的检查，检查先只有问题；随后答案 A ≠ B 落在它上面，A 被挡在 B 外，回到 A 自己的结果小窗和保存记录；B 自己的结果遇到同一条还没答案的检查，答案 B = B 落下，B 写进 B。',
  }, {
    en: 'This is another new constructed example: A is a Transcribe, not Step 3’s rewrite answer. You press cancel while A recognizes or tidies. A is marked cancelled first. Only one of the two late results arrives — the recognized words or the tidied words — and the two cases play in turn, then stay side by side: each result’s card arrives and travels on, then the cancelled mark lands on its path and it is not delivered, so the screen shows nothing; the saved record says cancelled, leaves Result empty in both cases, and keeps RawText only in the tidy case, where recognition had already finished.',
    zh: '这是另一个新的构造例子：A 是一次听写，不是第 3 步的改写答案。你在 A 识别或整理时按取消。A 先被标记为已取消。晚到的只是其中一种结果——识别出的文字或整理后的文字——两种情形依次上演、随后并列留下：各自的结果卡先到达并往前走，随后取消的标记落在它的路上，不交付，屏幕上什么都没有；保存记录写着已取消，两种情形 Result 都空；只有整理这一种情形里，识别已经完成，RawText 才留着。',
  }, {
    en: 'Six state boxes appear in order: idle with no session, recording while sound comes in, recognizing as sound becomes words, composing while words are tidied, delivering while text is put in place, and done after the session finishes. Then a cancelled box and a failed box appear below as the other two endings. The session ID stays A throughout; these are the names of its state.',
    zh: '六个状态框按顺序出现：没有 session 的 idle、正在收音的 recording、声音变文字时的 recognizing、整理文字时的 composing、放置文字时的 delivering、session 结束后的 done。随后下方出现 cancelled 和 failed 两个框，作为另外两种结束。session ID 一直是 A；这些是它的状态名字。',
  }, {
    en: 'One start request card changes through four cases, and its gate answer changes with it. A foreground session is running: the gate refuses with ErrBusy. No foreground session, an answer writing in the back, and a start that needs no card (a plain dictation or a card-off Translate): it starts B. No foreground session, an answer writing in the back, and a start that needs its own card (Try, rewrite, card-on Translate, retry): the gate refuses with ErrBusy. Nothing is live: it starts. A footnote explains ErrBusy and the answer card.',
    zh: '同一张开始请求卡走四种情况，门给出的答案也跟着变。有前台 session 在跑：门返回 ErrBusy 拒绝。没有前台 session、后台答案在写、这次开始不需要卡片（普通听写或关掉答案卡的翻译）：开始 B。没有前台 session、后台答案在写、这次开始需要自己的卡片（Try、改写、开着答案卡的翻译、重试）：门返回 ErrBusy 拒绝。什么都没在跑：开始。脚注解释 ErrBusy 和答案卡。',
  }, {
    en: 'One card for A’s late result changes through four checks, and its check and result fields change with it. A successful Start makes a new ID (A ≠ B). A late result writes only into its own run (late A does not write into B). A cancelled run delivers nothing (Result empty). Start refuses immediately while a session is live (Start = ErrBusy). Then a band says A’s text stays in A and B’s text stays in B.',
    zh: '同一张 A 晚到结果的卡走四道检查，它的检查和结果字段跟着变。每次成功开始生成新的 ID（A ≠ B）。晚到的结果只写回自己的 run（晚到的 A 不写进 B）。取消的 run 什么都不交付（Result 空）。有 session 在跑时，Start 立即拒绝（Start = ErrBusy）。随后一条带子说明 A 的文字留在 A、B 的文字留在 B。',
  }];
  const route = [
    { name: 'YOU PRESS', nameZh: '你按一下', detail: 'one key', detailZh: '一个键', slot: '', slotZh: '' },
    { name: 'HELPER', nameZh: 'helper', detail: 'brings sound in', detailZh: '把声音送进来', slot: '', slotZh: '' },
    { name: 'SOUND → WORDS', nameZh: '声音 → 文字', detail: '“um, hi”', detailZh: '“嗯，你好”', slot: '→ RawText', slotZh: '→ RawText' },
    { name: 'TIDY WORDS', nameZh: '整理文字', detail: 'um, hi → Hi!', detailZh: '嗯，你好 → 你好', slot: '→ Result', slotZh: '→ Result' },
    { name: 'YOU SEE TEXT', nameZh: '看到文字', detail: 'at cursor', detailZh: '光标处', slot: '', slotZh: '' },
    { name: 'SAVE TEXT', nameZh: '保存文字', detail: 'RawText + Result', detailZh: 'RawText + Result', slot: '→ both kept', slotZh: '→ 两份都留下' },
  ];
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
  const demoDictations = Array.from({ length: DEMO_DICTATION_COUNT }, (_, i) => i + 1);
  const gateRows = [{ id: 'A', ok: false }, { id: 'B', ok: true }];
  const cancelSources = [
    { name: 'SOUND → WORDS', nameZh: '声音 → 文字', detail: 'late “um, hi”', detailZh: '晚到的“嗯，你好”' },
    { name: 'TIDY WORDS', nameZh: '整理文字', detail: 'late “Hi!”', detailZh: '晚到的“你好！”' },
  ];
  const sessionStates = [
    { name: 'idle', detail: 'no session yet', detailZh: '还没有 session', stop: 'before a key', stopZh: '按键前' },
    { name: 'recording', detail: 'sound coming in', detailZh: '声音进来', stop: 'key, helper', stopZh: '按键、helper' },
    { name: 'recognizing', detail: 'sound → words', detailZh: '声音 → 文字', stop: 'speech model', stopZh: '语音模型' },
    { name: 'composing', detail: 'tidying words', detailZh: '整理文字', stop: 'clean-up', stopZh: '整理' },
    { name: 'delivering', detail: 'putting text', detailZh: '放好文字', stop: 'cursor or card', stopZh: '光标或卡片' },
    { name: 'done', detail: 'finished', detailZh: '已结束', stop: 'history if on', stopZh: '开启时写历史' },
  ];
  const startCases = [
    { name: 'A FOREGROUND SESSION IS RUNNING', nameZh: '有前台 session 在运行', cond: 'a foreground session is recording or tidying', condZh: '有前台 session 在录音或整理', fg: 'live', fgZh: '在跑', back: '—', backZh: '—', kind: 'any', kindZh: '任意', result: 'refused · ErrBusy', resultZh: '拒绝 · ErrBusy', ok: false },
    { name: 'ANSWER IN BACK · NO CARD', nameZh: '后台有答案 · 不带卡片', cond: 'no foreground session; a plain dictation or a card-off Translate', condZh: '没有前台 session；普通听写或关掉答案卡的翻译', fg: 'free', fgZh: '空', back: 'writing', backZh: '在写', kind: 'no card', kindZh: '不带卡片', result: 'starts B', resultZh: '开始 B', ok: true },
    { name: 'ANSWER IN BACK · OWN CARD', nameZh: '后台有答案 · 要自己卡片', cond: 'no foreground session; Try, rewrite, card-on Translate, retry', condZh: '没有前台 session；Try、改写、开着答案卡的翻译、重试', fg: 'free', fgZh: '空', back: 'writing', backZh: '在写', kind: 'own card', kindZh: '要自己卡片', result: 'refused · ErrBusy', resultZh: '拒绝 · ErrBusy', ok: false },
    { name: 'NOTHING LIVE', nameZh: '什么都没在跑', cond: 'no foreground session, no answer in the back', condZh: '没有前台 session，后台也没有答案', fg: 'free', fgZh: '空', back: '—', backZh: '—', kind: 'any', kindZh: '任意', result: 'starts', resultZh: '开始', ok: true },
  ];
  const recapCases = [
    { gate: '1 · NEW TAG', gateZh: '1 · 新标签', short: 'TAG', shortZh: '标签', rule: 'each successful Start makes a new session ID', ruleZh: '每次成功开始生成新的 session ID', result: 'A ≠ B', resultZh: 'A ≠ B' },
    { gate: '2 · SAME RUN?', gateZh: '2 · 同一个 run？', short: 'RUN', shortZh: 'run', rule: 'a late result writes only into its own run', ruleZh: '晚到的结果只写回自己的 run', result: 'late A: no write into B', resultZh: '晚到 A：不写进 B' },
    { gate: '3 · CANCELLED?', gateZh: '3 · 取消了吗？', short: 'CANCEL', shortZh: '取消', rule: 'a cancelled run delivers nothing', ruleZh: '取消的 run 什么都不交付', result: 'Result = empty', resultZh: 'Result = 空' },
    { gate: '4 · ONE LIVE?', gateZh: '4 · 只有一个在跑？', short: 'LIVE', shortZh: '在跑', rule: 'Start refuses immediately while a session is live', ruleZh: '有 session 在跑时，Start 立即拒绝', result: 'Start = ErrBusy', resultZh: 'Start = ErrBusy' },
  ];
  const W = $derived(phone ? 300 : 720), H = $derived(phone ? [440, 640, 640, 640, 680, 280, 250][step] : [390, 390, 390, 390, 390, 440, 440][step]);

  // All seven steps build as a process: Step 1 adds dictation → tag → results
  // for A then B, then A ≠ B; Step 2 walks one A tag through the six stops;
  // Step 3 plays late A into an unanswered same-session check, the verdict
  // lands on it (A ≠ B, bounced), then B's result meets the same check and
  // its verdict (B = B, written) turns B's boxes green; Step 4 plays cancel →
  // cancelled state → each late result arrives and travels, then the
  // cancelled mark lands on its path → nothing on screen → record;
  // Step 5 names the state at each stop and adds the cancelled and failed
  // endings; Step 6 lists the start gate's four outcomes; Step 7 collects the
  // chapter's four checks into a recap.
  const ANIMATED = [true, true, true, true, true, true, true];
  const PHASE_COUNTS = [7, 6, 8, 8, 8, 4, 4];
  // Phone LoopProgress spot per step, kept clear of each step's titles.
  const LP_PHONE: [number, number][] = [[227, 14], [220, 46], [220, 46], [230, 52], [222, 600], [224, 6], [224, 6]];
  const PHASE_MS = 900;
  const REST_MS = 2200;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0), reduced = $state(false);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!ANIMATED[s] || reduced) { phase = PHASE_COUNTS[s] - 1; return; }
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
  // The travelling A badge's top-left corner on the current stop.
  const badgePos = $derived(phone
    ? { x: 35 + 230 - 29, y: 90 + phase * 78 + 7 }
    : { x: 20 + phase * 116 + 71, y: 127 });
</script>

<figure class="viz" data-animation-step={ANIMATED[step] ? step : undefined} data-animation-phase={ANIMATED[step] ? phase : undefined} data-animation-final-phase={ANIMATED[step] ? PHASE_COUNTS[step] - 1 : undefined}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="session-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
        <marker id="accept-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--gen)" />
        </marker>
        <marker id="cancel-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--eos)" />
        </marker>
      </defs>
      {#if ANIMATED[step] && !reduced}
        {#if phone}<LoopProgress ms={lapMs} {lap} x={LP_PHONE[step][0]} y={LP_PHONE[step][1]} />{:else}<LoopProgress ms={lapMs} {lap} />{/if}
      {/if}
      {#if step === 0}
        {#if !phone}
          <text x="360" y="34" text-anchor="middle" class="title">{t(`How do ${DEMO_DICTATION_COUNT} dictations keep their results apart?`, `${DEMO_DICTATION_COUNT} 次听写怎样分开各自的结果？`)}</text>
          <text x="120" y="75" text-anchor="middle" class="rowlabel">{t('YOU SPEAK', '你说一句话')}</text>
          <text x="360" y="75" text-anchor="middle" class="rowlabel">{t(`${DEMO_SESSION_COUNT} DIFFERENT TAGS`, `${DEMO_SESSION_COUNT} 个不同标签`)}</text>
          <text x="600" y="75" text-anchor="middle" class="rowlabel">{t('RESULTS STAY HERE', '结果跟对标签')}</text>
          {#each demoDictations as n, i}
            {@const y = 105 + i * 115}
            {@const tag = i === 0 ? 'A' : 'B'}
            {@const base = i * 3}
            {#if phase >= base}
              <g in:fade={{ duration: 250 }}>
                <rect x="35" y={y} width="170" height="72" rx="12" fill="var(--bg)" stroke={phase === base ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === base ? 2.5 : 1} />
                <text x="120" y={y + 43} text-anchor="middle" class="label">{t(`dictation ${n}`, `第 ${n} 次听写`)}</text>
              </g>
            {/if}
            {#if phase >= base + 1}
              <g in:fade={{ duration: 250 }}>
                <line x1="205" y1={y + 36} x2="272" y2={y + 36} stroke="var(--muted)" stroke-width="2" marker-end="url(#session-arrow)" />
                <rect x="282" y={y} width="156" height="72" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width={phase === base + 1 ? 2.5 : 2} />
                <text x="360" y={y + 29} text-anchor="middle" class="tag session">session ID</text>
                <text x="360" y={y + 53} text-anchor="middle" class="session-id">{tag}</text>
              </g>
            {/if}
            {#if phase >= base + 2}
              <g in:fade={{ duration: 250 }}>
                <line x1="438" y1={y + 36} x2="505" y2={y + 36} stroke="var(--muted)" stroke-width="2" marker-end="url(#session-arrow)" />
                <rect x="515" y={y} width="170" height="72" rx="12" fill="var(--bg)" stroke={phase === base + 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === base + 2 ? 2.5 : 1} />
                <text x="600" y={y + 43} text-anchor="middle" class="label">{t(`results ${n}`, `第 ${n} 次的结果`)}</text>
              </g>
            {/if}
          {/each}
          {#if phase >= 6}
            <g in:fade={{ duration: 250 }}>
              <rect x="265" y="324" width="190" height="38" rx="19" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width={phase === 6 ? 2 : 0} />
              <text x="360" y="349" text-anchor="middle" class="formula">A ≠ B</text>
            </g>
          {/if}
        {:else}
          <text x="150" y="28" text-anchor="middle" class="title">{t(`${DEMO_DICTATION_COUNT} dictations`, `${DEMO_DICTATION_COUNT} 次听写`)}</text>
          <text x="150" y="50" text-anchor="middle" class="title">{t('keep their results apart', '怎样分开结果？')}</text>
          {#each demoDictations as n, i}
            {@const y = 72 + i * 145}
            {@const tag = i === 0 ? 'A' : 'B'}
            {@const base = i * 3}
            {#if phase >= base}
              <g in:fade={{ duration: 250 }}>
                <rect x="20" y={y} width="260" height="112" rx="12" fill="var(--bg)" stroke={phase === base ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === base ? 2.5 : 1} />
                <text x="150" y={y + 26} text-anchor="middle" class="label">{t(`dictation ${n}`, `第 ${n} 次听写`)}</text>
              </g>
            {/if}
            {#if phase >= base + 1}
              <g in:fade={{ duration: 250 }}>
                <rect x="64" y={y + 38} width="172" height="38" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
                <text x="150" y={y + 63} text-anchor="middle" class="session">session ID = {tag}</text>
              </g>
            {/if}
            {#if phase >= base + 2}
              <text x="150" y={y + 98} text-anchor="middle" class="label" in:fade={{ duration: 250 }}>↓ {t(`results ${n}`, `第 ${n} 次的结果`)}</text>
            {/if}
          {/each}
          {#if phase >= 6}
            <g in:fade={{ duration: 250 }}>
              <rect x="75" y="366" width="150" height="38" rx="19" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width={phase === 6 ? 2 : 0} />
              <text x="150" y="391" text-anchor="middle" class="formula">A ≠ B</text>
            </g>
          {/if}
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('A and B stand for two different real session IDs.', 'A、B 代表两个不同的真实 session ID。')}</text>
      {:else if step === 1}
        <text x={W / 2} y={phone ? 28 : 34} text-anchor="middle" class="title">{t('ONE SENTENCE · ONE TAG', '一句话 · 一个标签')}</text>
        <rect x={W / 2 - 66} y={phone ? 44 : 52} width="132" height="32" rx="16" fill="var(--accent-soft)" />
        <text x={W / 2} y={phone ? 65 : 74} text-anchor="middle" class="session">session ID = A</text>
        {#each route as stop, i}
          {@const x = phone ? 35 : 20 + i * 116}
          {@const y = phone ? 90 + i * 78 : 120}
          {@const w = phone ? 230 : 100}
          {@const h = phone ? 64 : 126}
          {@const cx = x + w / 2}
          {#if phase >= i}
            <g in:fade={{ duration: 250 }}>
              <rect {x} {y} width={w} height={h} rx="12" fill={phase === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === i ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === i ? 2.5 : 1} />
              <text x={cx} y={y + (phone ? 22 : 52)} text-anchor="middle" class="route-name">{t(stop.name, stop.nameZh)}</text>
              <text x={cx} y={y + (phone ? 42 : 72)} text-anchor="middle" class="route-detail">{t(stop.detail, stop.detailZh)}</text>
              {#if i === 4}
                <text x={cx} y={y + (phone ? 56 : 94)} text-anchor="middle" class="route-detail">{t('or result window', '或结果小窗')}</text>
              {:else if stop.slot}
                <text x={cx} y={y + (phone ? 56 : 94)} text-anchor="middle" class="route-detail" fill="var(--accent)">{t(stop.slot, stop.slotZh)}</text>
              {/if}
            </g>
          {/if}
          {#if i < route.length - 1 && phase > i}
            {#if phone}
              <line x1={cx} y1={y + h} x2={cx} y2={y + h + 12} stroke="var(--muted)" stroke-width="2" marker-end="url(#session-arrow)" />
            {:else}
              <line x1={x + w} y1={y + h / 2} x2={x + w + 14} y2={y + h / 2} stroke="var(--muted)" stroke-width="2" marker-end="url(#session-arrow)" />
            {/if}
          {/if}
        {/each}
        <g style="transform: translate({badgePos.x}px, {badgePos.y}px); transition: transform 0.45s ease;">
          <rect width="22" height="22" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
          <text x="11" y="16" text-anchor="middle" class="route-tag">A</text>
        </g>
        <rect x={phone ? 37 : 176} y={phone ? 562 : 291} width="22" height="22" rx="6" fill="var(--accent-soft)" />
        <text x={phone ? 48 : 187} y={phone ? 578 : 307} text-anchor="middle" class="route-tag">A</text>
        <text x={phone ? 70 : 207} y={phone ? 578 : 307} class="route-detail">{t("= this sentence's session ID", '= 这句话的 session ID')}</text>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'Result window: your pick or a stuck spot.' : 'Text stays in the result window by choice or if it cannot go where you type.', phone ? '结果小窗：你选的，或文字贴不进去时的去处。' : '你选结果小窗，或贴不到打字位置时，文字留在结果小窗。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'It succeeded; tidying and saving are on.' : 'This dictation succeeded; tidying and saving are on.', '这次听写成功；整理和保存都开着。')}</text>
      {:else if step === 2}
        <text x={W / 2} y={phone ? 24 : 28} text-anchor="middle" class="title">{t(phone ? 'LATE A STAYS WITH A' : 'LATE A STAYS WITH A, NOT B', phone ? '晚到的 A 留在 A' : '晚到的 A 留在 A，不写进 B')}</text>
        {#if phone}
          <text x="150" y="46" text-anchor="middle" class="title">{t('NOT B', '不写进 B')}</text>
        {/if}
        <text x={W / 2} y={phone ? 69 : 55} text-anchor="middle" class="route-detail">{t(phone ? 'new example: rewrite A, dictation B' : 'New example: A is a rewrite answer, B a new dictation', phone ? '新例子：A 改写答案，B 新听写' : '新例子：A 是一张改写答案，B 是一次新听写')}</text>
        <text x={W / 2} y={phone ? 89 : 75} text-anchor="middle" class="route-detail">{t(phone ? 'A stepped back; result late' : 'A stepped back while the model was writing it; its result arrives late', phone ? 'A 让到后台，结果晚到' : 'A 在模型还在写的时候让到后台，结果稍后才到')}</text>
        {#each gateRows as row, i}
          {@const base = i * 3 + 1}
          {#if !phone}
            {@const y = 100 + i * 125}
            {#if phase >= base}
              <g in:fade={{ duration: 250 }}>
                <rect x="20" {y} width="180" height="88" rx="12" fill={row.ok && phase >= base + 2 ? 'var(--gen-soft)' : phase === base ? 'var(--accent-soft)' : 'var(--bg)'} stroke={row.ok && phase >= base + 2 ? 'var(--gen)' : phase === base ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === base ? 2.5 : 1} />
                <text x="110" y={y + 28} text-anchor="middle" class={row.ok && phase >= base + 2 ? 'session ok' : 'label'}>session {row.id}</text>
                <text x="110" y={y + 52} text-anchor="middle" class="route-detail">{row.ok ? t('current result', '当前结果') : t('late result', '晚到的结果')}</text>
              </g>
            {/if}
            {#if phase >= base + 1}
              <g in:fade={{ duration: 250 }}>
                <line x1="200" y1={y + 44} x2="245" y2={y + 44} stroke="var(--muted)" stroke-width="2" marker-end="url(#session-arrow)" />
                <rect x="255" {y} width="210" height="88" rx="12" fill={phase === base + 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === base + 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === base + 1 ? 2.5 : 1} />
                <text x="360" y={y + 23} text-anchor="middle" class="route-name">{t('SAME SESSION?', '同一个 session 吗？')}</text>
              </g>
            {/if}
            {#if phase >= base + 2}
              <g in:fade={{ duration: 250 }}>
                <text x="360" y={y + 50} text-anchor="middle" class={row.ok ? 'check yes' : 'check no'}>{row.id} {row.ok ? '=' : '≠'} B</text>
                <text x="360" y={y + 73} text-anchor="middle" class={row.ok ? 'check yes' : 'check no'}>{row.ok ? t('write into B', '写进 B') : t('keep out of B', '不写进 B')}</text>
                {#if row.ok}
                  <line x1="465" y1={y + 44} x2="515" y2={y + 44} stroke="var(--gen)" stroke-width="3" marker-end="url(#accept-arrow)" />
                {:else}
                  <line x1="465" y1={y + 44} x2="495" y2={y + 44} stroke="var(--muted)" stroke-width="2" />
                  <path d="M500 {y + 36} l16 16 M516 {y + 36} l-16 16" stroke="var(--eos)" stroke-width="3" />
                {/if}
                <rect x="525" {y} width="170" height="88" rx="12" fill={row.ok ? 'var(--gen-soft)' : phase === base + 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={row.ok ? 'var(--gen)' : phase === base + 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === base + 2 ? 2.5 : 1} stroke-dasharray={row.ok ? undefined : '5 4'} />
                <text x="610" y={y + 23} text-anchor="middle" class="route-name">{t("B'S RESULT", 'B 这次的结果')}</text>
                <text x="610" y={y + 47} text-anchor="middle" class="route-detail">{t('typing spot or result window', '打字位置或结果小窗')}</text>
                <text x="610" y={y + 70} text-anchor="middle" class="route-detail">{row.ok ? t('B’s text appears', '显示 B 的文字') : t('no A here', 'A 写不进来')}</text>
                {#if !row.ok}
                  <text x="110" y={y + 75} text-anchor="middle" class="route-detail">{t("→ A's window + saved results", '→ A 的结果小窗 + 保存记录')}</text>
                {/if}
              </g>
            {/if}
          {:else}
            {@const y = 105 + i * 245}
            {#if phase >= base}
              <g in:fade={{ duration: 250 }}>
                <rect x="35" {y} width="230" height="46" rx="11" fill={row.ok && phase >= base + 2 ? 'var(--gen-soft)' : phase === base ? 'var(--accent-soft)' : 'var(--bg)'} stroke={row.ok && phase >= base + 2 ? 'var(--gen)' : phase === base ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === base ? 2.5 : 1} />
                <text x="150" y={y + 18} text-anchor="middle" class={row.ok && phase >= base + 2 ? 'session ok' : 'label'}>session {row.id}</text>
                <text x="150" y={y + 37} text-anchor="middle" class="route-detail">{row.ok ? t('current result', '当前结果') : phase >= base + 2 ? t('late → result window + saved results', '晚到 → 结果小窗 + 保存记录') : t('late result', '晚到的结果')}</text>
              </g>
            {/if}
            {#if phase >= base + 1}
              <g in:fade={{ duration: 250 }}>
                <line x1="150" y1={y + 46} x2={150} y2={y + 58} stroke="var(--muted)" stroke-width="2" marker-end="url(#session-arrow)" />
                <rect x="35" y={y + 62} width="230" height="64" rx="11" fill={phase === base + 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === base + 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === base + 1 ? 2.5 : 1} />
                <text x="150" y={y + 84} text-anchor="middle" class="route-name">{t('SAME SESSION?', '同一个 session 吗？')}</text>
              </g>
            {/if}
            {#if phase >= base + 2}
              <g in:fade={{ duration: 250 }}>
                <text x="150" y={y + 101} text-anchor="middle" class={row.ok ? 'check yes' : 'check no'}>{row.id} {row.ok ? '=' : '≠'} B</text>
                <text x="150" y={y + 118} text-anchor="middle" class={row.ok ? 'check yes' : 'check no'}>{row.ok ? t('write into B', '写进 B') : t('keep out of B', '不写进 B')}</text>
                {#if row.ok}
                  <line x1="150" y1={y + 126} x2="150" y2={y + 146} stroke="var(--gen)" stroke-width="3" marker-end="url(#accept-arrow)" />
                {:else}
                  <line x1="150" y1={y + 126} x2="150" y2={y + 134} stroke="var(--muted)" stroke-width="2" />
                  <path d="M142 {y + 134} l16 16 M158 {y + 134} l-16 16" stroke="var(--eos)" stroke-width="3" />
                {/if}
                <rect x="35" y={y + 150} width="230" height="60" rx="11" fill={row.ok ? 'var(--gen-soft)' : phase === base + 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={row.ok ? 'var(--gen)' : phase === base + 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === base + 2 ? 2.5 : 1} stroke-dasharray={row.ok ? undefined : '5 4'} />
                <text x="150" y={y + 169} text-anchor="middle" class="route-name">{t("B'S RESULT", 'B 这次的结果')}</text>
                <text x="150" y={y + 187} text-anchor="middle" class="route-detail">{t('typing spot or result window', '打字位置或结果小窗')}</text>
                <text x="150" y={y + 203} text-anchor="middle" class="route-detail">{row.ok ? t('B’s text appears', '显示 B 的文字') : t('no A here', 'A 写不进来')}</text>
              </g>
            {/if}
          {/if}
        {/each}
        {#if phase >= 7}
          {#if !phone}
            <text x="360" y="338" text-anchor="middle" class="route-detail" in:fade={{ duration: 250 }}><tspan fill="var(--eos)">× {t('A keeps out of B', 'A 不写进 B')}</tspan><tspan dx="24" fill="var(--gen)">✓ {t('B writes into B', 'B 写进 B')}</tspan></text>
          {:else}
            <text x="150" y="574" text-anchor="middle" class="route-detail" in:fade={{ duration: 250 }}><tspan fill="var(--eos)">× {t('A keeps out of B', 'A 不写进 B')}</tspan><tspan dx="18" fill="var(--gen)">✓ {t('B writes into B', 'B 写进 B')}</tspan></text>
          {/if}
        {/if}
        {#if !phone}
          <text x="360" y="352" text-anchor="middle" class="footnote">{t("Both rows show B's result. You can choose the result window.", '两行都是 B 这次的结果；你可选结果小窗。')}</text>
          <text x="360" y="368" text-anchor="middle" class="footnote">{t('If insertion fails, text stays in the window.', '能贴就到打字位置，贴不进去就留在结果小窗。')}</text>
          <text x="360" y="384" text-anchor="middle" class="footnote">{t('Clean-up succeeds and saving is on in this example.', '本例整理成功，并开启保存记录。')}</text>
        {:else}
          <text x="150" y="594" text-anchor="middle" class="footnote">{t("Both rows are B's result; the window is optional.", '两行都是 B 这次的结果；你可选结果小窗。')}</text>
          <text x="150" y="612" text-anchor="middle" class="footnote">{t('If insertion fails, text stays in the window.', '能贴就到打字位置，贴不进去就留在结果小窗。')}</text>
          <text x="150" y="630" text-anchor="middle" class="footnote">{t('Clean-up succeeds and saving is on in this example.', '本例整理成功，并开启保存记录。')}</text>
        {/if}
      {:else if step === 3}
        {#if !phone}
          <text x="360" y="28" text-anchor="middle" class="title">{t('CANCEL A · LATE RESULTS NOT DELIVERED', '取消 A · 晚到的结果不交付')}</text>
          <text x="20" y="58" class="route-detail">{t('New example: A is a Transcribe', '新例子：A 是一次听写')}</text>
          <g in:fade={{ duration: 250 }}>
            <rect x="270" y="44" width="180" height="42" rx="12" fill="var(--bg)" stroke="var(--eos)" stroke-width={phase === 0 ? 3 : 2} />
            <text x="360" y="65" text-anchor="middle" class="cancel-title">{t('YOU PRESS CANCEL', '你按取消键')}</text>
            <text x="360" y="81" text-anchor="middle" class="route-detail">{t('while recognizing or tidying', '识别或整理时')}</text>
          </g>
          {#if phase >= 1}
            <g in:fade={{ duration: 250 }}>
              <line x1="360" y1="86" x2="360" y2="100" stroke="var(--eos)" stroke-width="2" marker-end="url(#cancel-arrow)" />
              <rect x="270" y="104" width="180" height="58" rx="12" fill="var(--bg)" stroke="var(--eos)" stroke-width={phase === 1 ? 3 : 2} />
              <text x="360" y="127" text-anchor="middle" class="cancel-title">{t('A = CANCELLED', 'A = 已取消')}</text>
              <text x="360" y="147" text-anchor="middle" class="route-detail">{t('every late result checks this', '每个晚到结果都先查它')}</text>
            </g>
          {/if}
          {#if phase >= 2}
            <text x="115" y="172" text-anchor="middle" class="route-detail" in:fade={{ duration: 250 }}>{t('only one of these two arrives late', '晚到的只是其中一种')}</text>
          {/if}
          {#each cancelSources as source, i}
            {@const y = 186 + i * 66}
            {@const arrive = 2 + i * 2}
            {#if phase >= arrive}
              <g in:fade={{ duration: 250 }}>
                <rect x="20" {y} width="190" height="54" rx="12" fill={phase === arrive ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === arrive ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === arrive ? 2.5 : 1} />
                <text x="115" y={y + 22} text-anchor="middle" class="route-name">{t(source.name, source.nameZh)}</text>
                <text x="115" y={y + 41} text-anchor="middle" class="route-detail">{t(source.detail, source.detailZh)}</text>
                <line x1="210" y1={y + 27} x2="244" y2={y + 27} stroke="var(--muted)" stroke-width="2" marker-end="url(#session-arrow)" />
              </g>
            {/if}
            {#if phase >= arrive + 1}
              <g in:fade={{ duration: 250 }}>
                <path d="M248 {y + 19} l14 14 M262 {y + 19} l-14 14" stroke="var(--eos)" stroke-width="3" />
                <text x="272" y={y + 31} class="route-detail" fill="var(--eos)">{t('cancelled', '已取消')}</text>
              </g>
            {/if}
          {/each}
          {#if phase >= 6}
            <g in:fade={{ duration: 250 }}>
              <line x1="326" y1="213" x2="348" y2="226" stroke="var(--muted)" stroke-width="2" />
              <line x1="326" y1="279" x2="348" y2="266" stroke="var(--muted)" stroke-width="2" />
              <rect x="350" y="204" width="200" height="88" rx="12" fill={phase === 6 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 6 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 6 ? 2.5 : 1} />
              <text x="450" y="228" text-anchor="middle" class="route-name">{t('YOU SEE TEXT', '看到文字')}</text>
              <text x="450" y="250" text-anchor="middle" class="route-detail">{t('typing spot or result window', '打字位置或结果小窗')}</text>
              <text x="450" y="274" text-anchor="middle" class="check no">{t('× no late A result', '× 没有晚到的 A 结果')}</text>
            </g>
          {/if}
          {#if phase >= 7}
            <g in:fade={{ duration: 250 }}>
              <path d="M450 129 H590 V325 H580" fill="none" stroke="var(--muted)" stroke-width="2" marker-end="url(#session-arrow)" />
              <text x="517" y="121" text-anchor="middle" class="route-detail">{t('save cancellation', '保存取消状态')}</text>
              <rect x="340" y="300" width="240" height="50" rx="12" fill={phase === 7 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 7 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 7 ? 2.5 : 1} />
              <text x="460" y="316" text-anchor="middle" class="route-name">{t('SAVED RECORD · A · cancelled', '保存记录 · A · 已取消')}</text>
              <text x="460" y="331" text-anchor="middle" class="route-detail">{t('recognizing: RawText empty', '识别中取消：RawText 空')}</text>
              <text x="460" y="345" text-anchor="middle" class="route-detail">{t('tidying: RawText “um, hi”', '整理中取消：RawText “嗯，你好”')}</text>
            </g>
          {/if}
          <text x="360" y="364" text-anchor="middle" class="footnote">{t('Result is empty in both; history is on and the recording is long enough.', '两种情形 Result 都空；本例历史开着，录音也够长。')}</text>
          <text x="360" y="380" text-anchor="middle" class="footnote">{t('Next: what name does the session have at each stop?', '接下来：session 在每一站叫什么？')}</text>
        {:else}
          <text x="150" y="24" text-anchor="middle" class="title">{t('NEW EXAMPLE: A IS A TRANSCRIBE', '新例子：A 是一次听写')}</text>
          <text x="150" y="44" text-anchor="middle" class="title">{t('CANCEL A', '取消 A')}</text>
          <g in:fade={{ duration: 250 }}>
            <rect x="60" y="56" width="180" height="42" rx="12" fill="var(--bg)" stroke="var(--eos)" stroke-width={phase === 0 ? 3 : 2} />
            <text x="150" y="77" text-anchor="middle" class="cancel-title">{t('YOU PRESS CANCEL', '你按取消键')}</text>
            <text x="150" y="93" text-anchor="middle" class="route-detail">{t('while recognizing or tidying', '识别或整理时')}</text>
          </g>
          {#if phase >= 1}
            <g in:fade={{ duration: 250 }}>
              <line x1="150" y1="98" x2="150" y2="112" stroke="var(--eos)" stroke-width="2" marker-end="url(#cancel-arrow)" />
              <rect x="50" y="116" width="200" height="64" rx="12" fill="var(--bg)" stroke="var(--eos)" stroke-width={phase === 1 ? 3 : 2} />
              <text x="150" y="139" text-anchor="middle" class="cancel-title">{t('A = CANCELLED', 'A = 已取消')}</text>
              <text x="150" y="162" text-anchor="middle" class="route-detail">{t('every late result checks this', '每个晚到结果都先查它')}</text>
            </g>
          {/if}
          {#if phase >= 2}
            <text x="150" y="196" text-anchor="middle" class="route-detail" in:fade={{ duration: 250 }}>{t('only one of these two arrives late', '晚到的只是其中一种')}</text>
          {/if}
          {#each cancelSources as source, i}
            {@const y = 206 + i * 90}
            {@const arrive = 2 + i * 2}
            {#if phase >= arrive}
              <g in:fade={{ duration: 250 }}>
                <rect x="60" {y} width="180" height="54" rx="12" fill={phase === arrive ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === arrive ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === arrive ? 2.5 : 1} />
                <text x="150" y={y + 22} text-anchor="middle" class="route-name">{t(source.name, source.nameZh)}</text>
                <text x="150" y={y + 41} text-anchor="middle" class="route-detail">{t(source.detail, source.detailZh)}</text>
                <line x1="150" y1={y + 54} x2={150} y2={y + 68} stroke="var(--muted)" stroke-width="2" marker-end="url(#session-arrow)" />
              </g>
            {/if}
            {#if phase >= arrive + 1}
              <g in:fade={{ duration: 250 }}>
                <path d="M143 {y + 72} l14 14 M157 {y + 72} l-14 14" stroke="var(--eos)" stroke-width="3" />
                <text x="170" y={y + 82} class="route-detail" fill="var(--eos)">{t('cancelled', '已取消')}</text>
              </g>
            {/if}
          {/each}
          {#if phase >= 6}
            <g in:fade={{ duration: 250 }}>
              <line x1="150" y1="388" x2="150" y2="400" stroke="var(--muted)" stroke-width="2" marker-end="url(#session-arrow)" />
              <rect x="60" y="404" width="180" height="80" rx="12" fill={phase === 6 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 6 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 6 ? 2.5 : 1} />
              <text x="150" y="428" text-anchor="middle" class="route-name">{t('YOU SEE TEXT', '看到文字')}</text>
              <text x="150" y="448" text-anchor="middle" class="route-detail">{t('typing spot or window', '打字位置或小窗')}</text>
              <text x="150" y="472" text-anchor="middle" class="check no">{t('× no late result', '× 没有晚到的结果')}</text>
            </g>
          {/if}
          {#if phase >= 7}
            <g in:fade={{ duration: 250 }}>
              <text x="150" y="506" text-anchor="middle" class="route-detail">{t('A ends → saved record', 'A 结束 → 保存记录')}</text>
              <rect x="40" y="516" width="220" height="68" rx="12" fill={phase === 7 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 7 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 7 ? 2.5 : 1} />
              <text x="150" y="534" text-anchor="middle" class="route-name">{t('SAVED RECORD · A · cancelled', '保存记录 · A · 已取消')}</text>
              <text x="150" y="552" text-anchor="middle" class="route-detail">{t('recognizing: RawText empty', '识别中取消：RawText 空')}</text>
              <text x="150" y="570" text-anchor="middle" class="route-detail">{t('tidying: RawText “um, hi”', '整理中取消：RawText “嗯，你好”')}</text>
            </g>
          {/if}
          <text x="150" y="614" text-anchor="middle" class="footnote">{t('Result empty in both; history on.', '两种 Result 都空；历史开着。')}</text>
          <text x="150" y="630" text-anchor="middle" class="footnote">{t('Next: what name at each stop?', '接下来：每站叫什么？')}</text>
        {/if}
      {:else if step === 4}
        {#if !phone}
          <text x="360" y="34" text-anchor="middle" class="title">{t("THE SESSION'S NAME AT EACH STOP", '每站一个名字')}</text>
          <text x="360" y="60" text-anchor="middle" class="route-detail">{t('A keeps its ID; each name below is its state.', 'A 的 ID 不变；下面每个名字是它的状态。')}</text>
          {#each sessionStates as s, i}
            {@const x = 18 + i * 116}
            {#if phase >= i}
              <g in:fade={{ duration: 250 }}>
                <rect {x} y="90" width="100" height="96" rx="10" fill={phase === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === i ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === i ? 2.5 : 1} />
                <text x={x + 50} y="116" text-anchor="middle" class="state-name">{s.name}</text>
                <text x={x + 50} y="140" text-anchor="middle" class="route-detail">{t(s.detail, s.detailZh)}</text>
                <text x={x + 50} y="166" text-anchor="middle" class="route-detail">{t(s.stop, s.stopZh)}</text>
              </g>
            {/if}
            {#if i < sessionStates.length - 1 && phase > i}
              <line x1={x + 101} y1="138" x2={x + 115} y2="138" stroke="var(--muted)" stroke-width="2" marker-end="url(#session-arrow)" />
            {/if}
          {/each}
          {#if phase >= 6}
            <g in:fade={{ duration: 250 }}>
              <path d="M134 196 H582" fill="none" stroke="var(--eos)" stroke-width="2" stroke-dasharray="5 4" />
              <path d="M134 190 V196 M582 190 V196" fill="none" stroke="var(--eos)" stroke-width="2" stroke-dasharray="5 4" />
              <path d="M245 196 V220" fill="none" stroke="var(--eos)" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#cancel-arrow)" />
              <text x="360" y="212" text-anchor="middle" class="route-detail" fill="var(--eos)">{t('any live state', '任何 live 状态')}</text>
              <rect x="150" y="222" width="190" height="62" rx="10" fill="var(--bg)" stroke="var(--eos)" stroke-width={phase === 6 ? 2.5 : 1} />
              <text x="245" y="246" text-anchor="middle" class="state-name end">cancelled</text>
              <text x="245" y="266" text-anchor="middle" class="route-detail">{t('you press cancel while live', '运行中按取消')}</text>
            </g>
          {/if}
          {#if phase >= 7}
            <g in:fade={{ duration: 250 }}>
              <path d="M475 196 V220" fill="none" stroke="var(--eos)" stroke-width="2" stroke-dasharray="5 4" marker-end="url(#cancel-arrow)" />
              <rect x="380" y="222" width="190" height="62" rx="10" fill="var(--bg)" stroke="var(--eos)" stroke-width={phase === 7 ? 2.5 : 1} />
              <text x="475" y="246" text-anchor="middle" class="state-name end">failed</text>
              <text x="475" y="266" text-anchor="middle" class="route-detail">{t('an error ends it', '出错结束')}</text>
            </g>
          {/if}
          <text x="360" y="364" text-anchor="middle" class="footnote">{t('reading: a Translate session reads your selection before it records; not on this dictation path.', 'reading：翻译会在录音前先读你的选区；不属于听写这条线。')}</text>
          <text x="360" y="380" text-anchor="middle" class="footnote">{t('done, cancelled and failed all end the session; only one of them happens.', 'done、cancelled、failed 都是结束；一次只会发生一种。')}</text>
        {:else}
          <text x="150" y="22" text-anchor="middle" class="title">{t('THE NAME AT EACH STOP', '每站一个名字')}</text>
          <text x="150" y="42" text-anchor="middle" class="route-detail">{t('id stays A; name = state', 'ID 一直是 A；名字是状态')}</text>
          {#each sessionStates as s, i}
            {@const y = 64 + i * 74}
            {#if phase >= i}
              <g in:fade={{ duration: 250 }}>
                <rect x="40" {y} width="220" height="62" rx="10" fill={phase === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === i ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === i ? 2.5 : 1} />
                <text x="150" y={y + 20} text-anchor="middle" class="state-name">{s.name}</text>
                <text x="150" y={y + 37} text-anchor="middle" class="route-detail">{t(s.detail, s.detailZh)}</text>
                <text x="150" y={y + 55} text-anchor="middle" class="route-detail">{t(s.stop, s.stopZh)}</text>
              </g>
            {/if}
            {#if i < sessionStates.length - 1 && phase > i}
              <line x1="150" y1={y + 62} x2="150" y2={y + 72} stroke="var(--muted)" stroke-width="2" marker-end="url(#session-arrow)" />
            {/if}
          {/each}
          {#if phase >= 6}
            <g in:fade={{ duration: 250 }}>
              <rect x="15" y="514" width="130" height="56" rx="10" fill="var(--bg)" stroke="var(--eos)" stroke-width={phase === 6 ? 2.5 : 1} />
              <text x="80" y="536" text-anchor="middle" class="state-name end">cancelled</text>
              <text x="80" y="556" text-anchor="middle" class="route-detail">{t('cancel while live', '运行中按取消')}</text>
            </g>
          {/if}
          {#if phase >= 7}
            <g in:fade={{ duration: 250 }}>
              <rect x="155" y="514" width="130" height="56" rx="10" fill="var(--bg)" stroke="var(--eos)" stroke-width={phase === 7 ? 2.5 : 1} />
              <text x="220" y="536" text-anchor="middle" class="state-name end">failed</text>
              <text x="220" y="556" text-anchor="middle" class="route-detail">{t('an error', '出错')}</text>
            </g>
          {/if}
          <text x="150" y="654" text-anchor="middle" class="footnote">{t('reading is Translate only; not drawn.', 'reading 只用于翻译，本图没画。')}</text>
          <text x="150" y="670" text-anchor="middle" class="footnote">{t('done, cancelled, failed all end it.', 'done、cancelled、failed 都结束。')}</text>
        {/if}
      {:else if step === 5}
        {#if !phone}
          {@const sc = startCases[Math.min(phase, startCases.length - 1)]}
          {@const k = Math.min(phase, startCases.length - 1) + 1}
          <text x="360" y="26" text-anchor="middle" class="title">{t('THE START GATE', '开始门')}</text>
          <g data-card="gate">
            <rect x="16" y="44" width="688" height="104" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="32" y="66" class="panel-title">{t('THE GATE NOW', '当前这道门')} · {k} / 4</text>
            <text x="32" y="92" class="rowlabel">{t('FOREGROUND SESSION', '前台 session')}</text>
            <text x="32" y="114" class="state-name">{t(sc.fg, sc.fgZh)}</text>
            <text x="214" y="92" class="rowlabel">{t('ANSWER IN BACK', '后台答案')}</text>
            <text x="214" y="114" class="state-name">{t(sc.back, sc.backZh)}</text>
            <text x="400" y="92" class="rowlabel">{t('THIS START', '这次开始')}</text>
            <text x="400" y="114" class="state-name">{t(sc.kind, sc.kindZh)}</text>
            <text x="688" y="92" text-anchor="end" class="rowlabel">{t('THE GATE ANSWERS', '门的答案')}</text>
            <text x="688" y="116" text-anchor="end" class={sc.ok ? 'check yes' : 'check no'}>{t(sc.result, sc.resultZh)}</text>
          </g>
          <text x="22" y="160" class="rowlabel">{t('ALL FOUR CASES', '四种情况')}</text>
          {#each startCases as r, i}
            {@const y = 168 + i * 52}
            <rect x="16" y={y} width="688" height="46" rx="8" fill={phase === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === i ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === i ? 2 : 1} />
            <text x="32" y={y + 18} class="route-name">{t(r.name, r.nameZh)}</text>
            <text x="32" y={y + 36} class="route-detail">{t(r.cond, r.condZh)}</text>
            <text x="688" y={y + 27} text-anchor="end" class={r.ok ? 'check yes' : 'check no'}>{t(r.result, r.resultZh)}</text>
          {/each}
          <text x="360" y={H - 26} text-anchor="middle" class="footnote">{t('Card = the answer card where a result waits. ErrBusy = nothing starts.', '卡片 = 结果等待的答案卡。ErrBusy = 什么都不开始。')}</text>
          <text x="360" y={H - 10} text-anchor="middle" class="footnote">{t('Next: the four checks that kept A’s result with A.', '接下来：让 A 的结果留在 A 的四道检查。')}</text>
        {:else}
          {@const sc = startCases[Math.min(phase, startCases.length - 1)]}
          {@const k = Math.min(phase, startCases.length - 1) + 1}
          <text x="150" y="30" text-anchor="middle" class="title">{t('THE START GATE', '开始门')}</text>
          <g data-card="gate">
            <rect x="12" y="44" width="276" height="162" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="150" y="66" text-anchor="middle" class="panel-title">{t('THE GATE', '这道门')} · {k} / 4</text>
            <text x="26" y="92" class="route-detail">{t('FOREGROUND SESSION', '前台 session')}</text>
            <text x="274" y="92" text-anchor="end" class="state-name">{t(sc.fg, sc.fgZh)}</text>
            <text x="26" y="116" class="route-detail">{t('ANSWER IN BACK', '后台答案')}</text>
            <text x="274" y="116" text-anchor="end" class="state-name">{t(sc.back, sc.backZh)}</text>
            <text x="26" y="140" class="route-detail">{t('THIS START', '这次开始')}</text>
            <text x="274" y="140" text-anchor="end" class="state-name">{t(sc.kind, sc.kindZh)}</text>
            <text x="150" y="164" text-anchor="middle" class="route-detail">{t(sc.cond, sc.condZh)}</text>
            <text x="150" y="192" text-anchor="middle" class={sc.ok ? 'check yes' : 'check no'}>{t(sc.result, sc.resultZh)}</text>
          </g>
          <text x="150" y={H - 26} text-anchor="middle" class="footnote">{t('ErrBusy: nothing starts. Card = the answer card.', 'ErrBusy：什么都不开始。卡片 = 答案卡。')}</text>
          <text x="150" y={H - 10} text-anchor="middle" class="footnote">{t('Next: the four checks for A.', '接下来：A 的四道检查。')}</text>
        {/if}
      {:else}
        {#if !phone}
          {@const rc = recapCases[Math.min(phase, recapCases.length - 1)]}
          {@const k = Math.min(phase, recapCases.length - 1) + 1}
          <text x="360" y="26" text-anchor="middle" class="title">{t("WHY A'S RESULT STAYS WITH A", 'A 的结果为什么留在 A')}</text>
          <g data-card="recap">
            <rect x="16" y="44" width="688" height="120" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="32" y="66" class="panel-title">{t("A'S LATE RESULT", 'A 晚到的结果')} · {k} / 4</text>
            <text x="32" y="92" class="rowlabel">{t('CHECK', '检查')}</text>
            <text x="32" y="114" class="state-name">{t(rc.gate, rc.gateZh)}</text>
            <text x="688" y="92" text-anchor="end" class="rowlabel">{t('RESULT', '结果')}</text>
            <text x="688" y="114" text-anchor="end" class="route-name">{t(rc.result, rc.resultZh)}</text>
            <text x="32" y="140" class="rowlabel">{t('RULE', '规则')}</text>
            <text x="96" y="140" class="route-detail">{t(rc.rule, rc.ruleZh)}</text>
          </g>
          <text x="22" y="180" class="rowlabel">{t('ALL FOUR CHECKS', '四道检查')}</text>
          {#each recapCases as r, i}
            {@const y = 184 + i * 50}
            <rect x="16" y={y} width="688" height="44" rx="8" fill={phase === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === i ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === i ? 2 : 1} />
            <text x="32" y={y + 16} class="route-name">{t(r.gate, r.gateZh)}</text>
            <text x="32" y={y + 34} class="route-detail">{t(r.rule, r.ruleZh)}</text>
            <text x="688" y={y + 24} text-anchor="end" class="route-name">{t(r.result, r.resultZh)}</text>
          {/each}
          <text x="360" y="394" text-anchor="middle" class="route-name">{t("A's text stays in A; B's stays in B.", 'A 的文字留在 A，B 的留在 B。')}</text>
          <text x="360" y={H - 10} text-anchor="middle" class="footnote">{t('Next: how does one key become a message the Go app reads?', '接下来：一个按键怎样变成 Go app 读到的消息？')}</text>
        {:else}
          {@const rc = recapCases[Math.min(phase, recapCases.length - 1)]}
          {@const k = Math.min(phase, recapCases.length - 1) + 1}
          <text x="150" y="30" text-anchor="middle" class="title">{t("WHY A'S RESULT STAYS", 'A 的结果为什么留下')}</text>
          {#each recapCases as r, i}
            {@const x = 12 + i * 70}
            <rect {x} y="46" width="64" height="40" rx="9" fill={phase === i ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === i ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === i ? 2 : 1} />
            <text x={x + 32} y="62" text-anchor="middle" class="state-name">{i + 1}</text>
            <text x={x + 32} y="78" text-anchor="middle" class="route-detail">{t(r.short, r.shortZh)}</text>
          {/each}
          <g data-card="recap">
            <rect x="12" y="96" width="276" height="104" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" />
            <text x="150" y="118" text-anchor="middle" class="panel-title">{t('CHECK', '检查')} · {k} / 4</text>
            <text x="150" y="146" text-anchor="middle" class="state-name">{t(rc.gate, rc.gateZh)}</text>
            <text x="150" y="180" text-anchor="middle" class="route-name">{t(rc.result, rc.resultZh)}</text>
          </g>
          <text x="150" y={H - 40} text-anchor="middle" class="route-name">{t('A stays in A; B in B.', 'A 留 A，B 留 B。')}</text>
          <text x="150" y={H - 10} text-anchor="middle" class="footnote">{t('Next: how does one key reach the Go app?', '接下来：一个按键怎样到达 Go app？')}</text>
        {/if}
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 16px; font-weight: 650; fill: var(--fg); }
  .label { font-size: 14px; font-weight: 600; fill: var(--fg); }
  .session { font-family: var(--mono); font-size: 12px; font-weight: 650; fill: var(--accent); }
  .session.ok { fill: var(--gen); }
  .session-id { font-family: var(--mono); font-size: 19px; font-weight: 700; fill: var(--accent); }
  .formula { font-family: var(--mono); font-size: 18px; font-weight: 650; fill: var(--accent); }
  .route-name { font-size: 11px; font-weight: 700; fill: var(--fg); }
  .route-detail { font-size: 11px; fill: var(--fg); }
  .route-tag { font-family: var(--mono); font-size: 13px; font-weight: 700; fill: var(--accent); }
  .cancel-title { font-size: 12px; font-weight: 700; fill: var(--eos); }
  .state-name { font-family: var(--mono); font-size: 12px; font-weight: 700; fill: var(--accent); }
  .state-name.end { fill: var(--eos); }
  .panel-title { font-size: 12px; font-weight: 700; fill: var(--fg); }
  .check { font-family: var(--mono); font-size: 14px; font-weight: 700; }
  .check.yes { fill: var(--gen); }
  .check.no { fill: var(--eos); }
  @media (max-width: 600px) {
    .title { font-size: 14px; }
    .label, .session, .rowlabel, .footnote, .route-name, .route-detail, .check { font-size: 12px; }
  }
</style>
