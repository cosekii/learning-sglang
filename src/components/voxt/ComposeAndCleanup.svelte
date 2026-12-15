<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { VOXT_COMPOSE_CLEANED_PIECE_COUNT, VOXT_COMPOSE_FAILED_PIECE_COUNT, VOXT_COMPOSE_LONG_TOTAL_WORDS, VOXT_COMPOSE_LONG_WORDS, VOXT_COMPOSE_ORDERED_RESULT_COUNT, VOXT_COMPOSE_PARTS_TOGETHER, VOXT_COMPOSE_PIECE_COUNT, VOXT_COMPOSE_PROMPT_PART_COUNT, VOXT_COMPOSE_SPLIT_WORDS, VOXT_COMPOSE_TASK_COUNT, VOXT_COMPOSE_TRUNCATED_ANSWER_COUNT, VOXT_COMPOSE_UNSEEN_INSERT_COUNT, VOXT_REWRITE_SPEECH_FALLBACK_COUNT, VOXT_TRANSLATE_STRICT_RETRY_COUNT } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Recognition can feed three tasks. Rewrite treats speech as an instruction.',
    captionZh: '识别结果可以进入三种任务。改写任务把口述当作指令。',
  }, {
    caption: 'Stable instructions stay in system. This run’s input stays in user.',
    captionZh: '固定说明放进 system。本次输入放进 user。',
  }, {
    caption: 'Four instruction layers join one input. They form one Transcribe cleanup prompt.',
    captionZh: '四层说明加入一份输入，组成整理听写的 prompt。',
  }, {
    caption: 'Each task has its own answer contract. Built-in Transcribe extracts &lt;output&gt;.',
    captionZh: '三种任务各有输出约定。内置整理听写会取出 &lt;output&gt; 内容。',
  }, {
    caption: 'A long dictation splits where whole sentences change language, and at a 300-word soft cap. Answers rejoin in speech order.',
    captionZh: '整句换语言、或超过 300 词软上限时，长听写切开。各片答案按原话顺序合回。',
  }, {
    caption: 'A failed piece keeps its recognized words. Other pieces can still be cleaned.',
    captionZh: '失败的分片保留识别原话。其他分片仍能使用清理结果。',
  }, {
    caption: 'Translate retries an echoed answer once. Rewrite never inserts its spoken instruction.',
    captionZh: '翻译发现回答照抄原文时会重试一次。改写不会插入口述指令。',
  }, {
    caption: 'A cut-off Translate or Rewrite answer waits in the answer card. It never inserts unseen.',
    captionZh: '截断的翻译或改写回答留在答案卡。它不会在你没看到时插入。',
  }, {
    caption: 'A long Transcribe with cleanup on can clean each finished piece while you speak. Any gate off cleans the whole text at Stop; Step 5 sets the request count.',
    captionZh: '条件都满足时，长听写边说边整理，停止只等最后一片。缺一条，停止后整理整段文字，请求数看第 5 步。',
  }, {
    caption: 'After Stop, recognition and cleanup may run at the same time. Insert waits until both are done.',
    captionZh: '停止后，识别和整理可以同时跑。两个都做完，才开始插入。',
  }];
  const ariaLabels = [{
    en: 'The picture builds in order: one recognized result appears first, then the three task cards arrive one at a time. Transcribe treats words such as Good morning as text to tidy, Translate treats them as text to translate, and Rewrite treats words such as Make it shorter as an instruction. Finally the count one times three equals three route choices appears.',
    zh: '画面按顺序形成：先出现一份识别结果，随后三张任务卡逐一到达。整理听写把 Good morning 这类话当作要整理的文字，翻译把它当作要翻译的文字，改写把 Make it shorter 这类话当作指令。最后出现 1 乘 3 等于 3 条路线选择。',
  }, {
    en: 'The picture builds in order: the system card with reusable instructions appears first, then the dashed optional history card, then the user card with this run’s input, and finally the line reuse the instructions, replace the input.',
    zh: '画面按顺序形成：先出现装着可复用说明的 system 卡，再出现虚线的可选 history 卡，再出现装着本次输入的 user 卡，最后出现「复用说明、替换本次输入」一行。',
  }, {
    en: 'The picture builds in order: an empty system box appears, then the role, cleanup, task and output layers stack into it one at a time, then the user card joins with the recognized text inside an input wrapper, and finally the count four plus one equals five parts in one prompt.',
    zh: '画面按顺序形成：先出现空的 system 框，角色、清理规则、任务、输出约定四层说明逐层落入，再是 user 卡带着 input 包裹里的识别文字加入，最后出现 4 加 1 等于一份 prompt 的 5 个部分。',
  }, {
    en: 'The picture builds in order: three contract cards appear, then each task plays its cleaning on one answer slot. Transcribe’s slot changes from the tagged answer to only its inner text, with the tags removed. Translate’s slot keeps the same text because those tags belong to the text. Rewrite’s slot changes from its title and content fields to one joined value. Finally the count three tasks, three answer contracts appears.',
    zh: '画面按顺序形成：先出现三张约定卡，随后每种任务在同一个回答格里演自己的清理。整理听写的格子从带标签的回答变成标签内的文字，标签被去掉；翻译的格子保留同一段文字，因为这些标签属于正文；改写的格子从标题和正文字段变成一份拼好的值。最后出现 3 种任务、3 种输出约定。',
  }, {
    en: 'The picture builds in order: one constructed long dictation appears, made of two Chinese sentences of 300 counted words each and then one English sentence of 20 words. It splits into those three whole sentences: the Chinese stretch is past the 300-word soft cap, and whole sentences change language at the English sentence. All three pieces share one system prompt and are asked together, because a remote service runs at most four at once. Piece 3 and then piece 2 finish, but the live text keeps changing only piece 1’s partial draft, which grows from “我” to “我们先把” to “我们先把这段讲完，”, while the finished later pieces stay out. Piece 1 finishes last, and then every answer joins in speech order into one result. The live text grows inside the first unfinished piece; it cannot show a later finished piece before that one. A single sentence over 300 words is cut at punctuation, then spaces, then anywhere; a snippet mark ⟦…⟧ is kept whole, so that piece can exceed 300 words.',
    zh: '画面按顺序形成：先出现一段构造的长听写，由两句各 300 词的中文，再加一句 20 词的英文组成。它在这三整句处切开：中文那段超过 300 词软上限，而整句换语言发生在英文那句。三片共用同一个 system prompt，一起发出，因为远程服务最多同时处理四片。第 3 片、再第 2 片先答完，但实时文字只在第 1 片的部分草稿里变长，从「我」到「我们先把」到「我们先把这段讲完，」，完成的较晚分片不进来。第 1 片最后答完，所有答案再按原话顺序合成一段结果。实时文字只在第一个没做完的分片里长；在它完成前，不能显示较晚完成的分片。单句超过 300 词时，先按标点、再按空格、最后任意位置切开；但 ⟦…⟧ 标记整体保留，那一片可以超过 300 词。',
  }, {
    en: 'The picture builds in order: three neutral piece cards appear, then piece one turns cleaned and keeps cleaned one, piece two fails, turns orange and keeps its recognized words, piece three turns cleaned and keeps cleaned three. Then the count two cleaned plus one recognized joins into one ordered result, and the session ends Done with ProblemLLM and Degraded true.',
    zh: '画面按顺序形成：先出现三张中性的分片卡，第一片变为清理成功并保留清理结果 1，第二片失败、变为橙色并保留识别原话 2，第三片变为清理成功并保留清理结果 3。随后出现 2 片清理加 1 片原话合成 1 段有序结果，会话以 Done、ProblemLLM 和 Degraded 为 true 结束。',
  }, {
    en: 'The picture builds in order: two job cards appear with their inputs. On the Translate card the answer slot first shows an echo of the selection, the same slot clears while one strict do-not-echo retry runs, then the same slot returns the same echo with evidence of the wrong language, and the session ends failed with no insert. On the Rewrite card the answer slot shows a failed request, and the session ends failed with no insert and zero instructions used as results.',
    zh: '画面按顺序形成：先出现两张任务卡和各自的输入。翻译卡的回答格先显示照抄选区的回显，同一个格子在一次 strict「不要照抄」重试期间清空，随后同一个格子又回到同样的回显并带语言不正确的证据，会话失败且不插入。改写卡的回答格显示请求失败，会话失败且不插入，被当作结果的指令为 0 个。',
  }, {
    en: 'The picture builds in order: a model answer card appears, the incomplete text with finish reason length fills it, then the same answer text moves out of the model card into one answer card for review, the session ends Done with ProblemTruncated and Degraded true, and finally the count one partial answer, one answer card and zero unseen inserts appears.',
    zh: '画面按顺序形成：先出现模型回答卡，不完整的文字和 length 结束原因填入，随后同一段回答文字离开模型卡、移进一张答案卡供检查，会话以 Done、ProblemTruncated 和 Degraded 为 true 结束，最后出现 1 份不完整回答、1 张答案卡和 0 次未查看就插入。',
  }, {
    en: 'The picture builds in order: two timelines with the same three speaking pieces. The first, before, waits for the stop and then cleans the three pieces one after another, so its text chip appears last. The second, now, cleans each piece as soon as it finishes while you keep speaking, so at the stop only the last piece is cleaned and its text chip appears sooner. Then a When this runs list names the start gates that must all hold: a Transcribe with cleanup on and clean while speaking; the head start on with a ready remote service, no screenshot or image, live text off, and no short-input shortcut; a recording of 45 seconds by default, 60 seconds in this pinned build; and, in the pinned build only, a small dictionary and word hints. A separate line says the Final text must still match the early stretches to reuse their answers, otherwise the whole text is cleaned at Stop. Finally a counterexample: a 30 second recording is too short, so the whole text is cleaned at Stop, and Step 5 decides how many requests that takes.',
    zh: '画面按顺序形成：两条时间线都先出现同样的三段说话块。第一条「以前」等到停止后才把三片逐片整理，文字标记最后才出现。第二条「现在」边说边整理，每片说完就清理，到停止时只剩最后一片要整理，文字标记更早出现。随后出现「什么时候才这样跑」的清单，列出开始提前整理必须同时满足的条件：整理听写、整理开着、边说边整理；head start 开着、远程服务就绪、没有截图或图片、实时文字关、短输入不走近路；录音默认 45 秒以上，本版 60 秒；本版还要求词典和词语提示不大。另有一行说明：最后文字要对得上已经整理的分片，早先的答案才能复用，否则整段在停止后整理。最后是反例：30 秒的录音太短，整段文字在停止后整理，用几个请求由第 5 步决定。',
  }, {
    en: 'The picture builds in order: three lanes appear after a stop mark. The two waits overlap. The cleanup bar appears first and starts left of the stop, because Step 9 already began cleaning the last piece while you spoke. The recognition bar then appears starting at the stop; this example has its Final arrive after Stop, and an ASR Final that already arrived before the recording ended would finish this wait earlier. The insert bar appears only after both bars have ended, starting at the later end. Then the count two waits done, one insert, and the question of who receives it. The bar lengths are constructed, not measured, and either wait may finish first; the insert still needs both.',
    zh: '画面按顺序形成：停止标记后面出现三条道。两条等待并排，可以同时进行。整理条先出现，而且从停止线左边开始，因为第 9 步在说话时就已开始清理最后一片。识别条随后从停止线开始；本例的 Final 在停止之后才到，录音结束前就到的 ASR Final 会更早完成这个等待。插入条只在两条都结束后才出现，从较晚的那个终点开始。最后出现「两个等待都完，才插入一次」，再问这次插入由谁接收。柱长是构造的，不是实测；两个等待谁先完都可以，插入仍要两个都完。',
  }];
  const tasks = [
    { name: 'TRANSCRIBE', nameZh: '整理听写', output: '“Good morning.”', note: 'words to tidy', noteZh: '要整理的文字' },
    { name: 'TRANSLATE', nameZh: '翻译', output: '“Good morning.”', note: 'words to translate', noteZh: '要翻译的文字' },
    { name: 'REWRITE', nameZh: '改写', output: '“Make it shorter.”', note: 'an instruction, not the result', noteZh: '这是指令，不是改写结果' },
  ];
  const stopLanes = [
    { key: 'final', name: 'FINAL', nameZh: '识别', note: 'last words', noteZh: '最后几个字' },
    { key: 'cleanup', name: 'CLEANUP', nameZh: '整理', note: 'started before Stop · Step 9', noteZh: '停止前就开始了 · 第 9 步' },
    { key: 'insert', name: 'INSERT', nameZh: '插入', note: 'starts when both are done', noteZh: '两个都做完才开始' },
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
  const W = $derived(phone ? (step === 4 ? 340 : 300) : 720);
  const H = $derived((phone ? [680, 620, 700, 660, 360, 650, 710, 610, 318, 360] : [480, 410, 460, 420, 520, 430, 460, 440, 470, 440])[step]);
  const L = $derived(phone
    ? { u: 28, sw: 24, x0: 12, stop: 96, labA: 48, inA: 60, hA: 70, cA: 92, labB: 122, inB: 134, hB: 144, cB: 166, gLabel: 198, g1: 212, g2: 226, g3: 240, g4: 254, g5: 268, reuse: 285, ce: 302, ceLabel: 302, ceText: 302 }
    : { u: 70, sw: 64, x0: 40, stop: 250, labA: 100, inA: 114, hA: 122, cA: 150, labB: 202, inB: 216, hB: 224, cB: 252, gLabel: 292, g1: 310, g2: 326, g3: 342, g4: 358, g5: 374, reuse: 396, ceLabel: 418, ceText: 436, ce: 418 });
  // Every step builds its state instead of showing a finished picture:
  // Step 1: one result, then the three task cards one at a time, then the count.
  // Step 2: the system card, then the optional history card, then the user card.
  // Step 3: an empty system box, the four layers stack in one at a time, then the
  //   user card joins, then the 4 + 1 count.
  // Step 4: three empty contract cards; each task then plays its own cleaning:
  //   the model answer appears, then what Voxt keeps.
  // Step 5: one long dictation bar, then it splits into three whole sentences at
  //   the 300-word soft cap and a whole-sentence language change, the three share
  //   one system and are asked together, piece 3 then piece 2 answer while the live
  //   text grows only inside piece 1 (the first unfinished piece), piece 1 answers
  //   last, the join fills in speech order, then the count.
  // Step 6: three neutral pieces; piece 1 is cleaned, piece 2 fails and keeps
  //   its recognized words, piece 3 is cleaned, then the join and Done.
  // Step 7: two job cards; the Translate echo, the retry, the final echo and
  //   the failed exit, then the Rewrite failure and its failed exit.
  // Step 8: the answer card frame, the truncated answer, the move into the
  //   answer card, then Done and the zero unseen inserts.
  // Step 9: two same-scale timelines; before cleans all three after the stop,
  //   now cleans each finished piece while speaking, leaving one at the stop.
  //   Then the WHEN THIS RUNS gates and a too-short counterexample.
  //   The last cleaning, the stop, the output and the gates land in separate phases.
  // Step 10: after the stop two waits may overlap: cleanup already started before
  //   the stop (Step 9), recognition starts at the stop, and insert starts at the
  //   later end. One bar appears per phase.
  const PHASE_COUNTS = [5, 6, 7, 8, 7, 6, 8, 5, 14, 6];
  const PHASE_MS = 900;
  const REST_MS = 2200;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0), reduced = $state(false), instant = $state(false);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduced) { phase = PHASE_COUNTS[s] - 1; return; }
    phase = 0;
    const count = PHASE_COUNTS[s];
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      instant = true;
      phase = 0;
      timers.push(setTimeout(() => (instant = false), 40));
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = count * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="compose-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
      </defs>
      {#if !reduced && step !== 9 && !(phone && step === 4)}
        {#if phone}<LoopProgress ms={lapMs} {lap} x={228} y={60} />{:else}<LoopProgress ms={lapMs} {lap} />{/if}
      {/if}
      {#if step === 0}
      <text x={W / 2} y="27" text-anchor="middle" class="title">{t('AFTER RECOGNITION · THREE TASK ROUTES', '识别之后 · 三条任务路线')}</text>
      <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('task = the job you ask the model to do', '任务 = 你请语言模型做的工作')}</text>
      <rect x={phone ? 35 : 30} y={phone ? 72 : 150} width={phone ? 230 : 190} height={phone ? 100 : 135} rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
      <text x={phone ? 150 : 125} y={phone ? 99 : 180} text-anchor="middle" class="label" fill="var(--accent)">{t('RECOGNIZED WORDS', '识别出的文字')}</text>
      <text x={phone ? 150 : 125} y={phone ? 130 : 217} text-anchor="middle" class="value">1 {t('RESULT', '份结果')}</text>
      <text x={phone ? 150 : 125} y={phone ? 153 : 254} text-anchor="middle" class="detail">{t('from Ch. 4 Step 8', '来自第 4 章第 8 步')}</text>
      {#each tasks as task, i}
        {@const x = phone ? 20 : 315}
        {@const y = phone ? 205 + i * 125 : 75 + i * 115}
        {@const w = phone ? 260 : 370}
        {@const h = phone ? 100 : 90}
        {#if phase >= i + 1}
          <g in:fly={{ y: 40, duration: 500 }}>
            {#if phone}
              {#if i === 0}
                <line x1="150" y1="176" x2="150" y2={y - 5} stroke="var(--muted)" stroke-width="2" marker-end="url(#compose-arrow)" />
              {:else}
                <text x="150" y={y - 8} text-anchor="middle" class="detail">{t('OR', '或')}</text>
              {/if}
            {:else}
              <line x1="225" y1="217" x2={x - 8} y2={y + h / 2} stroke="var(--muted)" stroke-width="2" marker-end="url(#compose-arrow)" />
            {/if}
            <rect {x} {y} width={w} height={h} rx="10" fill="var(--bg)" stroke="var(--line)" stroke-width="1.5" />
            <text x={x + w / 2} y={y + 24} text-anchor="middle" class="label">{i + 1} · {t(task.name, task.nameZh)}</text>
            <text x={x + w / 2} y={y + 52} text-anchor="middle" class="value">{task.output}</text>
            <text x={x + w / 2} y={y + 76} text-anchor="middle" class="detail">{t(task.note, task.noteZh)}</text>
          </g>
        {/if}
      {/each}
      {#if phase >= 4}
        <text x={W / 2} y={phone ? 595 : 425} text-anchor="middle" class="cut" transition:fade>1 × {VOXT_COMPOSE_TASK_COUNT} = {VOXT_COMPOSE_TASK_COUNT} {t('ROUTE CHOICES · CHOOSE 1', '条路线选择 · 选 1 条')}</text>
      {/if}
      <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('Rewrite can also use selected or typed text.', '改写还可以使用选区或框内输入。')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed inputs · each run chooses one route.', '构造的输入 · 每次运行选择一条路线。')}</text>
      {:else if step === 1}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('ONE REQUEST · ORDERED MESSAGES', '一个请求 · 按顺序排列的消息')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('message = one labelled parcel for the model', '消息 = 交给模型的一份带标签内容')}</text>
        <rect x={phone ? 16 : 40} y={phone ? 76 : 74} width={phone ? 268 : 640} height={phone ? 352 : 236} rx="11" fill="var(--bg)" stroke="var(--line)" stroke-width="1.5" />
        <text x={phone ? 28 : 58} y={phone ? 98 : 96} class="label">{t('MESSAGES · SENT IN THIS ORDER', '消息 · 按这个顺序发出')}</text>
        {#each [
          { name: '1 · SYSTEM', nameZh: '1 · SYSTEM', detail: 'role · task · output rules', detailZh: '角色 · 任务 · 输出约定', tag: 'STAYS STABLE', tagZh: '保持稳定' },
          { name: '2 · HISTORY', nameZh: '2 · HISTORY', detail: 'examples or earlier turns', detailZh: '示例或前几轮对话', tag: 'OPTIONAL', tagZh: '可选' },
          { name: '3 · USER', nameZh: '3 · USER', detail: '“Good morning.”', detailZh: '“Good morning.”', tag: 'NEW EACH RUN', tagZh: '每次换新' },
        ] as role, i}
          {@const rx = phone ? 26 : 56}
          {@const ry = phone ? 112 + i * 102 : 118 + i * 64}
          {@const rw = phone ? 248 : 608}
          {@const rh = phone ? 88 : 56}
          {#if phase >= i + 1}
            <g in:fly={{ y: 24, duration: 450 }}>
              <rect x={rx} y={ry} width={rw} height={rh} rx="8" fill={i === 2 ? 'var(--accent-soft)' : 'white'} stroke={i === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={i === 2 ? 2 : 1.5} stroke-dasharray={i === 1 ? '5 4' : undefined} />
              <text x={rx + 14} y={ry + 23} class="label" fill={i === 2 ? 'var(--accent)' : 'var(--fg)'}>{t(role.name, role.nameZh)}</text>
              <text x={rx + rw - 14} y={ry + 23} text-anchor="end" class="detail" fill={i === 2 && phase >= 4 ? 'var(--accent)' : 'var(--muted)'}>{i === 2 && phase >= 4 ? t('NEW INPUT', '新输入') : t(role.tag, role.tagZh)}</text>
              <text x={rx + 14} y={ry + (phone ? 50 : 41)} class="detail" fill={i === 2 && phase >= 4 ? 'var(--accent)' : 'var(--fg)'} transition:fade>{i === 2 && phase >= 4 ? '“Meeting at noon.”' : t(role.detail, role.detailZh)}</text>
            </g>
          {/if}
        {/each}
        {#if phase >= 4}
          <text x={W / 2} y={phone ? 452 : 330} text-anchor="middle" class="cut" transition:fade>{t('RUN 2 · SLOTS 1 AND 2 STAY · 3 SWAPS', '第 2 次运行 · 第 1、2 格不变 · 第 3 格换新')}</text>
        {/if}
        {#if phase >= 5}
          <text x={W / 2} y={phone ? 486 : 356} text-anchor="middle" class="cut" transition:fade>{t('REUSE THE INSTRUCTIONS · REPLACE THE INPUT', '复用说明 · 替换本次输入')}</text>
        {/if}
        <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('History can be empty when there are no earlier turns.', '没有前几轮对话时，history 可以为空。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Each run supplies a new user input.', '每次运行都会提供新的 user 输入。')}</text>
      {:else if step === 2}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('TRANSCRIBE + CLEANUP · ONE PROMPT', '整理听写 + 清理 · 一份 prompt')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('prompt = the complete instructions and input', 'prompt = 完整的说明和输入')}</text>
        <rect x={phone ? 20 : 30} y={phone ? 72 : 75} width={phone ? 260 : 400} height={phone ? 350 : 290} rx="11" fill="var(--bg)" stroke="var(--fg)" stroke-width="1.5" />
        <text x={phone ? 150 : 230} y={phone ? 98 : 102} text-anchor="middle" class="label">SYSTEM · 4 {t('INSTRUCTION LAYERS', '层说明')}</text>
        {#each [
          { name: '1 · ROLE', nameZh: '1 · 角色', detail: 'who should do the work', detailZh: '谁来做这项工作' },
          { name: '2 · CLEANUP', nameZh: '2 · 清理规则', detail: 'remove fillers such as “um”', detailZh: '去掉“嗯”这类口头填充' },
          { name: '3 · TASK', nameZh: '3 · 任务', detail: 'tidy this dictation', detailZh: '整理这段听写' },
          { name: '4 · OUTPUT', nameZh: '4 · 输出约定', detail: 'tags around the answer', detailZh: '答案前后的标签' },
        ] as layer, i}
          {@const x = phone ? 35 : 50}
          {@const y = phone ? 112 + i * 73 : 115 + i * 60}
          {@const w = phone ? 230 : 360}
          {#if phase >= i + 1}
            <g in:fly={{ y: -30, duration: 450 }}>
              <rect {x} {y} width={w} height={phone ? 62 : 50} rx="8" fill="white" stroke="var(--line)" />
              <text x={x + 14} y={y + (phone ? 23 : 20)} class="label">{t(layer.name, layer.nameZh)}</text>
              <text x={x + 14} y={y + (phone ? 47 : 39)} class="detail">{t(layer.detail, layer.detailZh)}</text>
            </g>
          {/if}
        {/each}
        {#if phase >= 5}
          <g in:fly={{ y: 40, duration: 500 }}>
            {#if phone}
              <line x1="150" y1="426" x2="150" y2="445" stroke="var(--muted)" stroke-width="2" marker-end="url(#compose-arrow)" />
            {:else}
              <line x1="435" y1="220" x2="475" y2="220" stroke="var(--muted)" stroke-width="2" marker-end="url(#compose-arrow)" />
            {/if}
            <rect x={phone ? 35 : 485} y={phone ? 450 : 145} width={phone ? 230 : 200} height={phone ? 120 : 150} rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
            <text x={phone ? 150 : 585} y={phone ? 475 : 174} text-anchor="middle" class="label" fill="var(--accent)">USER · 1 {t('INPUT', '份输入')}</text>
            <text x={phone ? 150 : 585} y={phone ? 500 : 213} text-anchor="middle" class="mono">&lt;input&gt;</text>
            <text x={phone ? 150 : 585} y={phone ? 526 : 244} text-anchor="middle" class="value small">“Good morning.”</text>
            <text x={phone ? 150 : 585} y={phone ? 552 : 272} text-anchor="middle" class="mono">&lt;/input&gt;</text>
          </g>
        {/if}
        {#if phase >= 6}
          <text x={W / 2} y={phone ? 610 : 390} text-anchor="middle" class="cut" transition:fade>4 + 1 = {VOXT_COMPOSE_PROMPT_PART_COUNT} {t('PARTS · ONE PROMPT', '个部分 · 一份 prompt')}</text>
        {/if}
        <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('Tags mark where text starts and ends.', '标签标出文字从哪里开始、到哪里结束。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Simplified map · constructed input.', '简化图 · 构造的输入。')}</text>
      {:else if step === 3}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('THREE TASKS · THREE ANSWER CONTRACTS', '三种任务 · 三种输出约定')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('answer contract = the shape Voxt expects back', '输出约定 = Voxt 期望收到的回答形状')}</text>
        {#each [
          { name: 'TRANSCRIBE', nameZh: '整理听写', scope: 'BUILT-IN CLEANUP', scopeZh: '内置清理', raw: '<output>Hi.</output>', kept: 'Hi.', action: 'remove the tags', actionZh: '去掉标签' },
          { name: 'TRANSLATE', nameZh: '翻译', scope: 'TAGS IN THE TEXT', scopeZh: '正文里的标签', raw: '“<output>”', kept: '“<output>”', action: 'tags are text · kept', actionZh: '标签是正文 · 保留' },
          { name: 'REWRITE', nameZh: '改写', scope: 'FIRST NEW DOCUMENT', scopeZh: '首次写新文档', raw: '{title:“Note”,content:“Hi.”}', kept: '“Note” + “Hi.”', action: 'title + content', actionZh: '取标题 + 正文' },
        ] as contract, i}
          {@const x = phone ? 25 : 25 + i * 230}
          {@const y = phone ? 62 + i * 160 : 75}
          {@const w = phone ? 250 : 210}
          <rect {x} {y} width={w} height={phone ? 150 : 230} rx="10" fill="var(--bg)" stroke="var(--line)" stroke-width="1.5" />
          <text x={x + w / 2} y={y + 22} text-anchor="middle" class="label">{t(contract.name, contract.nameZh)}</text>
          <text x={x + w / 2} y={y + 42} text-anchor="middle" class="detail">{t(contract.scope, contract.scopeZh)}</text>
          {#if phase >= i * 2 + 2}
            <text x={x + w / 2} y={y + (phone ? 70 : 78)} text-anchor="middle" class="detail" fill="var(--accent)" transition:fade>{t('VOXT KEEPS', 'VOXT 保留')}</text>
            <text x={x + w / 2} y={y + (phone ? 96 : 108)} text-anchor="middle" class="mono" fill="var(--accent)" transition:fade>{contract.kept}</text>
            <text x={x + w / 2} y={y + (phone ? 124 : 142)} text-anchor="middle" class="detail" fill="var(--accent)" transition:fade>{t(contract.action, contract.actionZh)}</text>
          {:else if phase >= i * 2 + 1}
            <text x={x + w / 2} y={y + (phone ? 70 : 78)} text-anchor="middle" class="detail" transition:fade>{t('MODEL ANSWER', '模型回答')}</text>
            <text x={x + w / 2} y={y + (phone ? 96 : 108)} text-anchor="middle" class="mono" transition:fade>{contract.raw}</text>
            <text x={x + w / 2} y={y + (phone ? 124 : 142)} text-anchor="middle" class="detail" fill="var(--muted)" transition:fade>{t('as returned', '模型原样返回')}</text>
          {/if}
        {/each}
        {#if phase >= 7}
          <text x={W / 2} y={phone ? 556 : 340} text-anchor="middle" class="cut" transition:fade>{VOXT_COMPOSE_TASK_COUNT} {t('TASKS', '种任务')} = {VOXT_COMPOSE_TASK_COUNT} {t('ANSWER CONTRACTS', '种输出约定')}</text>
        {/if}
        <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('Constructed answers · later Rewrite turns use plain text.', '构造的回答 · 后续改写轮次使用纯文本。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Only built-in Transcribe removes output tags.', '只有内置整理听写会去掉 output 标签。')}</text>
      {:else if step === 4}
        {#if phone}
          <text x={W / 2} y="18" text-anchor="middle" class="title">{t('WHY IT SPLITS · REJOIN IN ORDER', '为什么分片 · 按顺序合回')}</text>
          <text x={W / 2} y="34" text-anchor="middle" class="subtitle">{t('piece = one shorter request cut from the dictation', '分片 = 从长听写里切出的一份较短请求')}</text>
          {#if phase < 1}
            <rect x="15" y="58" width="310" height="54" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
            <text x={W / 2} y="86" text-anchor="middle" class="label" fill="var(--accent)">1 {t('LONG DICTATION', '段长听写')} · {VOXT_COMPOSE_LONG_TOTAL_WORDS} {t('WORDS', '词')}</text>
            <text x={W / 2} y="106" text-anchor="middle" class="detail">{t('Chinese + English · constructed', '中文 + English · 构造示例')}</text>
          {:else}
            <text x={W / 2} y="52" text-anchor="middle" class="label">1 {t('LONG DICTATION', '段长听写')} · {VOXT_COMPOSE_LONG_TOTAL_WORDS} {t('WORDS · CONSTRUCTED', '词 · 构造')}</text>
            <text x={W / 2} y="68" text-anchor="middle" class="detail">{VOXT_COMPOSE_LONG_TOTAL_WORDS} {t('words · 2 Chinese sentences ×300 + 1 English ×20', '词 · 2 句中文各 300 + 1 句英文 20')}</text>
            {#each [
              { lang: 'Chinese', langZh: '中文', w: VOXT_COMPOSE_SPLIT_WORDS[0], done: 5 },
              { lang: 'Chinese', langZh: '中文', w: VOXT_COMPOSE_SPLIT_WORDS[1], done: 4 },
              { lang: 'English', langZh: 'English', w: VOXT_COMPOSE_SPLIT_WORDS[2], done: 3 },
            ] as piece, i}
              {@const x = 8 + i * 110}
              {@const y = 82}
              {@const w = 104}
              {@const ready = phase >= piece.done}
              <g in:fly={{ y: 16, duration: 400 }}>
                <rect {x} {y} width={w} height="76" rx="8" fill={ready ? 'var(--accent-soft)' : 'var(--bg)'} stroke={ready ? 'var(--accent)' : 'var(--line)'} stroke-width={ready ? 2 : 1.4} />
                <text x={x + w / 2} y={y + 18} text-anchor="middle" class="label">P{i + 1} · {t(piece.lang, piece.langZh)}</text>
                <text x={x + w / 2} y={y + 38} text-anchor="middle" class="detail">{piece.w} {t('words', '词')}</text>
                {#if phase >= 2}
                  {#if ready}
                    <text x={x + w / 2} y={y + 62} text-anchor="middle" class="detail" fill="var(--accent)" transition:fade>✓ {t('done', '完成')}</text>
                  {:else}
                    <text x={x + w / 2} y={y + 62} text-anchor="middle" class="detail" fill="var(--muted)" transition:fade>{t('writing…', '写…')}</text>
                  {/if}
                {/if}
              </g>
            {/each}
            <text x={W / 2} y="174" text-anchor="middle" class="detail" transition:fade>① {t('past the 300-word soft cap → cut', '超过 300 词的软上限 → 切开')}</text>
            <text x={W / 2} y="190" text-anchor="middle" class="detail" transition:fade>② {t('whole sentences change language → new piece', '整句换了语言 → 新片')}</text>
            <text x={W / 2} y="206" text-anchor="middle" class="detail" transition:fade>{VOXT_COMPOSE_PIECE_COUNT} {t('REQUESTS · SAME SYSTEM', '个请求 · 同一个 system')}</text>
            <text x={W / 2} y="222" text-anchor="middle" class="detail" transition:fade>{t('sent together · remote at most ' + VOXT_COMPOSE_PARTS_TOGETHER, '一起发出 · 远程最多 ' + VOXT_COMPOSE_PARTS_TOGETHER + ' 个')}</text>
            {#if phase >= 2}
              <text x={W / 2} y="238" text-anchor="middle" class="label" transition:fade>LIVE TEXT · {t('GROWS IN THE FIRST UNFINISHED PIECE', '只在第一个没做完的分片里长')}</text>
              <rect x="15" y="248" width="310" height="38" rx="8" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" />
              {#if phase >= 5}
                <text x={W / 2} y="272" text-anchor="middle" class="detail" fill="var(--accent)" transition:fade>{t('我们先把这段讲完，再把英文那句加上。Good morning.', '我们先把这段讲完，再把英文那句加上。Good morning.')}</text>
              {:else}
                <text x={W / 2} y="272" text-anchor="middle" class="detail" fill="var(--accent)" transition:fade>{phase >= 4 ? t('我们先把这段讲完，', '我们先把这段讲完，') : phase >= 3 ? t('我们先把', '我们先把') : t('我', '我')}</text>
              {/if}
              {#if phase >= 5}
                <text x={W / 2} y="302" text-anchor="middle" class="detail" transition:fade>{t('all done · joined in speech order', '全部完成 · 按原话顺序合回')}</text>
              {:else if phase >= 4}
                <text x={W / 2} y="302" text-anchor="middle" class="detail" transition:fade>{t('piece 2 done · live text still only piece 1', '第 2 片完成 · 实时文字仍只有第 1 片')}</text>
              {:else if phase >= 3}
                <text x={W / 2} y="302" text-anchor="middle" class="detail" transition:fade>{t('piece 3 done · live text still only piece 1', '第 3 片完成 · 实时文字仍只有第 1 片')}</text>
              {:else}
                <text x={W / 2} y="302" text-anchor="middle" class="detail" transition:fade>{t('live text shows piece 1’s partial only', '实时文字只显示第 1 片的部分')}</text>
              {/if}
            {/if}
            {#if phase >= 6}
              <text x={W / 2} y="320" text-anchor="middle" class="cut" transition:fade>{VOXT_COMPOSE_PIECE_COUNT} {t('PIECES', '个分片')} → {VOXT_COMPOSE_ORDERED_RESULT_COUNT} {t('ORDERED RESULT', '段有序结果')}</text>
            {/if}
          {/if}
        {:else}
          <text x={W / 2} y="27" text-anchor="middle" class="title">{t('WHY IT SPLITS · REJOIN IN ORDER', '为什么分片 · 按顺序合回')}</text>
          <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('piece = one shorter request cut from the dictation', '分片 = 从长听写里切出的一份较短请求')}</text>
          {#if phase < 1}
            <rect x="35" y="112" width="650" height="64" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
            <text x={W / 2} y="142" text-anchor="middle" class="label" fill="var(--accent)">1 {t('LONG DICTATION', '段长听写')} · {VOXT_COMPOSE_LONG_TOTAL_WORDS} {t('WORDS', '词')}</text>
            <text x={W / 2} y="162" text-anchor="middle" class="detail">{t('Chinese + English · constructed', '中文 + English · 构造示例')}</text>
          {:else}
            <text x={W / 2} y="80" text-anchor="middle" class="label">1 {t('LONG DICTATION', '段长听写')} · {VOXT_COMPOSE_LONG_TOTAL_WORDS} {t('WORDS · CONSTRUCTED', '词 · 构造')}</text>
            <text x={W / 2} y="98" text-anchor="middle" class="detail">{t('2 Chinese sentences of 300 counted words each + 1 English sentence of 20 = 620', '2 句中文各 300 词 + 1 句英文 20 词 = 620')}</text>
            {#each [
              { name: 'PIECE 1', nameZh: '分片 1', lang: 'Chinese', langZh: '中文', w: VOXT_COMPOSE_SPLIT_WORDS[0], answer: '我们先把这段讲完，', answerZh: '我们先把这段讲完，', done: 5 },
              { name: 'PIECE 2', nameZh: '分片 2', lang: 'Chinese', langZh: '中文', w: VOXT_COMPOSE_SPLIT_WORDS[1], answer: '再把英文那句加上。', answerZh: '再把英文那句加上。', done: 4 },
              { name: 'PIECE 3', nameZh: '分片 3', lang: 'English', langZh: 'English', w: VOXT_COMPOSE_SPLIT_WORDS[2], answer: 'Good morning.', answerZh: 'Good morning.', done: 3 },
            ] as piece, i}
              {@const x = 35 + i * 220}
              {@const y = 112}
              {@const w = 205}
              {@const ready = phase >= piece.done}
              <g in:fly={{ y: 20, duration: 450 }}>
                <rect {x} {y} width={w} height="118" rx="10" fill={ready ? 'var(--accent-soft)' : 'var(--bg)'} stroke={ready ? 'var(--accent)' : 'var(--line)'} stroke-width={ready ? 2 : 1.5} />
                <text x={x + w / 2} y={y + 24} text-anchor="middle" class="label">{t(piece.name, piece.nameZh)} · {t(piece.lang, piece.langZh)}</text>
                <text x={x + w / 2} y={y + 46} text-anchor="middle" class="detail">{t('one whole sentence · ' + piece.w + ' words', '整句 · ' + piece.w + ' 词')}</text>
                {#if phase >= 2}
                  <text x={x + w / 2} y={y + 74} text-anchor="middle" class="detail">{t('ANSWER', '答案')}</text>
                  {#if ready}
                    <text x={x + w / 2} y={y + 98} text-anchor="middle" class="detail" fill="var(--accent)" transition:fade>✓ {t(piece.answer, piece.answerZh)}</text>
                  {:else}
                    <text x={x + w / 2} y={y + 98} text-anchor="middle" class="detail" fill="var(--muted)" transition:fade>{t('writing…', '写…')}</text>
                  {/if}
                {/if}
              </g>
            {/each}
            <text x="247" y="250" text-anchor="middle" class="detail" transition:fade>① {t('past the 300-word soft cap → cut', '超过 300 词的软上限 → 切开')}</text>
            <text x="467" y="268" text-anchor="middle" class="detail" transition:fade>② {t('whole sentences change language → new piece', '整句换了语言 → 新片')}</text>
            <text x={W / 2} y="288" text-anchor="middle" class="detail" transition:fade>{VOXT_COMPOSE_PIECE_COUNT} {t('REQUESTS · SAME SYSTEM · sent together · a remote service runs at most ' + VOXT_COMPOSE_PARTS_TOGETHER + ' at once', '个请求 · 同一个 system · 一起发出 · 远程最多同时 ' + VOXT_COMPOSE_PARTS_TOGETHER + ' 个')}</text>
            {#if phase >= 2}
              <text x={W / 2} y="314" text-anchor="middle" class="label" transition:fade>LIVE TEXT · {t('GROWS IN THE FIRST UNFINISHED PIECE', '只在第一个没做完的分片里长')}</text>
              <rect x="35" y="324" width="650" height="38" rx="8" fill="var(--bg)" stroke="var(--accent)" stroke-width="1.5" />
              {#if phase >= 5}
                <text x={W / 2} y="348" text-anchor="middle" class="detail" fill="var(--accent)" transition:fade>{t('我们先把这段讲完，再把英文那句加上。Good morning.', '我们先把这段讲完，再把英文那句加上。Good morning.')}</text>
              {:else}
                <text x={W / 2} y="348" text-anchor="middle" class="detail" fill="var(--accent)" transition:fade>{phase >= 4 ? t('我们先把这段讲完，', '我们先把这段讲完，') : phase >= 3 ? t('我们先把', '我们先把') : t('我', '我')}</text>
              {/if}
              {#if phase >= 5}
                <text x={W / 2} y="378" text-anchor="middle" class="detail" transition:fade>{t('all done · joined in speech order', '全部完成 · 按原话顺序合回')}</text>
              {:else if phase >= 4}
                <text x={W / 2} y="378" text-anchor="middle" class="detail" transition:fade>{t('piece 2 done · live text still only piece 1', '第 2 片完成 · 实时文字仍只有第 1 片')}</text>
              {:else if phase >= 3}
                <text x={W / 2} y="378" text-anchor="middle" class="detail" transition:fade>{t('piece 3 done · live text still only piece 1', '第 3 片完成 · 实时文字仍只有第 1 片')}</text>
              {:else}
                <text x={W / 2} y="378" text-anchor="middle" class="detail" transition:fade>{t('live text shows piece 1’s partial only', '实时文字只显示第 1 片的部分')}</text>
              {/if}
            {/if}
            {#if phase >= 6}
              <text x={W / 2} y="402" text-anchor="middle" class="cut" transition:fade>{VOXT_COMPOSE_PIECE_COUNT} {t('PIECES', '个分片')} → {VOXT_COMPOSE_ORDERED_RESULT_COUNT} {t('ORDERED RESULT', '段有序结果')}</text>
            {/if}
          {/if}
        {/if}
        <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('Over 300 words: punctuation → spaces → anywhere.', '超过 300 词：标点 → 空格 → 任意位置。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('A ⟦…⟧ mark stays whole; its piece can pass 300.', '⟦…⟧ 标记整体保留，那一片可以超过 300 词。')}</text>
      {:else if step === 5}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('TRANSCRIBE · ONE PIECE FAILS', '整理听写 · 一片失败')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('degraded = finished with some recognized words left', 'degraded = 完成，但仍有原话分片')}</text>
        {#each Array(VOXT_COMPOSE_PIECE_COUNT) as _, i}
          {@const failed = i === 1}
          {@const settled = phase >= i + 1}
          {@const x = phone ? 25 : 25 + i * 230}
          {@const y = phone ? 70 + i * 130 : 80}
          {@const w = phone ? 250 : 210}
          <rect {x} {y} width={w} height={phone ? 110 : 190} rx="10" fill={settled ? (failed ? 'var(--gen-soft)' : 'var(--accent-soft)') : 'var(--bg)'} stroke={settled ? (failed ? 'var(--gen)' : 'var(--accent)') : 'var(--line)'} stroke-width="1.5" />
          <text x={x + w / 2} y={y + 23} text-anchor="middle" class="label">{t('PIECE', '分片')} {i + 1}</text>
          {#if settled}
            <text x={x + w / 2} y={y + 46} text-anchor="middle" class="detail" transition:fade>{failed ? t('CLEANUP FAILED', '清理失败') : t('CLEANUP OK', '清理成功')}</text>
            {#if phone}
              <text x={x + 14} y={y + 83} class="detail" transition:fade>{t('KEEPS', '保留')}</text>
              <text x={x + w - 14} y={y + 83} text-anchor="end" class="value small" fill={failed ? 'var(--gen)' : 'var(--accent)'} transition:fade>{failed ? t('RECOGNIZED 2', '识别原话 2') : t(`CLEANED ${i + 1}`, `清理结果 ${i + 1}`)}</text>
            {:else}
              <line x1={x + w / 2} y1={y + 61} x2={x + w / 2} y2={y + 88} stroke="var(--muted)" stroke-width="2" marker-end="url(#compose-arrow)" transition:fade />
              <text x={x + w / 2} y={y + 113} text-anchor="middle" class="detail" transition:fade>{t('KEEPS', '保留')}</text>
              <text x={x + w / 2} y={y + 146} text-anchor="middle" class="value small" fill={failed ? 'var(--gen)' : 'var(--accent)'} transition:fade>{failed ? t('RECOGNIZED 2', '识别原话 2') : t(`CLEANED ${i + 1}`, `清理结果 ${i + 1}`)}</text>
            {/if}
          {/if}
        {/each}
        {#if phase >= 4}
          <text x={W / 2} y={phone ? 490 : 320} text-anchor="middle" class="cut" transition:fade>{VOXT_COMPOSE_CLEANED_PIECE_COUNT} {t('CLEANED', '片清理')} + {VOXT_COMPOSE_FAILED_PIECE_COUNT} {t('RECOGNIZED', '片原话')} → {VOXT_COMPOSE_ORDERED_RESULT_COUNT} {t('ORDERED RESULT', '段有序结果')}</text>
        {/if}
        {#if phase >= 5}
          {#if phone}
            <text x={W / 2} y="540" text-anchor="middle" class="label" transition:fade>DONE · ProblemLLM</text>
            <text x={W / 2} y="563" text-anchor="middle" class="label" transition:fade>Degraded = true</text>
          {:else}
            <text x={W / 2} y="365" text-anchor="middle" class="label" transition:fade>DONE · ProblemLLM · Degraded = true</text>
          {/if}
        {/if}
        <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('Constructed failure in piece 2.', '构造第二片失败的情形。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">ProblemLLM = {t('model cleanup failed', '模型清理失败')}</text>
      {:else if step === 6}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('TRANSLATE AND REWRITE · DIFFERENT EXITS', '翻译和改写 · 不同出口')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('echo = the answer repeats the source', '回显 = 答案照抄原文')}</text>
        {#each [
          { name: 'TRANSLATE · SELECTION', nameZh: '翻译 · 选区', input: '“Good morning.”', role: 'ANSWER REPEATS THE SELECTION', roleZh: '回答重复选区原文' },
          { name: 'REWRITE · SPEECH', nameZh: '改写 · 口述', input: '“Make it shorter.”', role: 'SPEECH IS AN INSTRUCTION', roleZh: '口述内容是指令' },
        ] as job, i}
          {@const x = phone ? 25 : 40 + i * 340}
          {@const y = phone ? 70 + i * 285 : 75}
          {@const w = phone ? 250 : 300}
          {@const cx = x + w / 2}
          <rect {x} {y} width={w} height={phone ? 260 : 300} rx="10" fill="var(--bg)" stroke="var(--line)" stroke-width="1.5" />
          <text x={cx} y={y + 24} text-anchor="middle" class="label">{t(job.name, job.nameZh)}</text>
          <text x={cx} y={y + 58} text-anchor="middle" class="value">{job.input}</text>
          <text x={cx} y={y + 82} text-anchor="middle" class="detail">{t(job.role, job.roleZh)}</text>
          {#if i === 0}
            {#if phase >= 1}
              <text x={cx} y={y + (phone ? 100 : 112)} text-anchor="middle" class="detail" fill="var(--gen)" transition:fade>{phase >= 3 ? t('STILL AN ECHO', '仍然是回显') : t('ECHO · REPEATS THE INPUT', '回显 · 照抄输入')}</text>
              <text x={cx} y={y + (phone ? 124 : 140)} text-anchor="middle" class="value" fill="var(--gen)" transition:fade>{phase >= 2 && phase < 3 ? '…' : '“Good morning.”'}</text>
            {/if}
            {#if phase >= 2}
              <text x={cx} y={y + (phone ? 150 : 170)} text-anchor="middle" class="detail" fill="var(--accent)" transition:fade>{t('RETRY × ', '重试 × ')}{VOXT_TRANSLATE_STRICT_RETRY_COUNT}{t(' · strict, do not echo', ' · strict，不要照抄')}</text>
            {/if}
            {#if phase >= 3}
              <text x={cx} y={y + (phone ? 174 : 196)} text-anchor="middle" class="detail" fill="var(--gen)" transition:fade>+ {t('EVIDENCE OF WRONG LANGUAGE', '语言不正确的证据')}</text>
            {/if}
            {#if phase >= 4}
              <text x={cx} y={y + (phone ? 208 : 248)} text-anchor="middle" class="value small" fill="var(--gen)" transition:fade>FAILED · {t('NO INSERT', '不插入')}</text>
            {/if}
          {:else}
            {#if phase >= 5}
              <text x={cx} y={y + (phone ? 100 : 112)} text-anchor="middle" class="detail" fill="var(--gen)" transition:fade>{t('MODEL ANSWER', '模型回答')}</text>
              <text x={cx} y={y + (phone ? 124 : 140)} text-anchor="middle" class="value small" fill="var(--gen)" transition:fade>{t('request failed', '请求失败')}</text>
              <text x={cx} y={y + (phone ? 150 : 170)} text-anchor="middle" class="detail" transition:fade>{t('THE REQUEST DID NOT FINISH', '请求没有完成')}</text>
            {/if}
            {#if phase >= 6}
              <text x={cx} y={y + (phone ? 208 : 248)} text-anchor="middle" class="value small" fill="var(--gen)" transition:fade>FAILED · {t('NO INSERT', '不插入')}</text>
              <text x={cx} y={y + (phone ? 232 : 272)} text-anchor="middle" class="detail" fill="var(--gen)" transition:fade>{VOXT_REWRITE_SPEECH_FALLBACK_COUNT} {t('INSTRUCTIONS USED AS RESULTS', '个指令被当作结果')}</text>
            {/if}
          {/if}
        {/each}
        {#if phase >= 7}
          <text x={W / 2} y={phone ? 655 : 415} text-anchor="middle" class="cut" transition:fade>{VOXT_TRANSLATE_STRICT_RETRY_COUNT} {t('RETRY', '次重试')} · {VOXT_REWRITE_SPEECH_FALLBACK_COUNT} {t('INSTRUCTIONS INSERTED', '个指令被插入')}</text>
        {/if}
        <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('Constructed failures · no real model was called.', '构造的失败路径 · 没有调用真实模型。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Examples: selected Translate and spoken Rewrite.', '示例分别是选区翻译和口述改写。')}</text>
      {:else if step === 7}
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('LENGTH LIMIT · SHOW, DO NOT INSERT', '长度上限 · 先展示，不直接插入')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('truncated = the model stopped at its length limit', '截断 = 模型在长度上限处停止')}</text>
        <rect x={phone ? 25 : 35} y={phone ? 70 : 105} width={phone ? 250 : 245} height={phone ? 145 : 175} rx="10" fill="var(--gen-soft)" stroke="var(--gen)" stroke-width="1.5" />
        <text x={phone ? 150 : 157} y={phone ? 96 : 132} text-anchor="middle" class="label">{t('MODEL ANSWER', '模型回答')}</text>
        {#if phase >= 1}
          <text x={phone ? 150 : 157} y={phone ? 164 : 211} text-anchor="middle" class="detail" transition:fade>{t('INCOMPLETE TEXT', '不完整的文字')}</text>
          <text x={phone ? 150 : 157} y={phone ? 190 : 249} text-anchor="middle" class="mono" transition:fade>finish_reason = “length”</text>
        {/if}
        {#if phase >= 2}
          <g in:fly={{ y: 30, duration: 500 }}>
            <line x1={phone ? 150 : 285} y1={phone ? 220 : 192} x2={phone ? 150 : 330} y2={phone ? 250 : 192} stroke="var(--muted)" stroke-width="2" marker-end="url(#compose-arrow)" />
            <rect x={phone ? 25 : 345} y={phone ? 260 : 75} width={phone ? 250 : 335} height={phone ? 240 : 240} rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
            <text x={phone ? 150 : 512} y={phone ? 289 : 105} text-anchor="middle" class="label" fill="var(--accent)">{VOXT_COMPOSE_TRUNCATED_ANSWER_COUNT} {t('ANSWER CARD', '张答案卡')}</text>
            <text x={phone ? 150 : 512} y={phone ? 314 : 130} text-anchor="middle" class="detail">{t('REVIEW BEFORE INSERTING', '检查后再插入')}</text>
          </g>
        {/if}
        {#if phase >= 1}
          <g data-move="trunc" style="transform: translate({phase >= 2 ? (phone ? 0 : 355) : 0}px, {phase >= 2 ? (phone ? 224 : 3) : 0}px); transition: transform {instant ? 0 : 0.6}s ease;">
            <text x={phone ? 150 : 157} y={phone ? 133 : 174} text-anchor="middle" class="value">“大家早上…”</text>
          </g>
        {/if}
        {#if phase >= 3}
          <text x={phone ? 150 : 512} y={phone ? 393 : 219} text-anchor="middle" class="label" transition:fade>DONE · ProblemTruncated</text>
          <text x={phone ? 150 : 512} y={phone ? 418 : 244} text-anchor="middle" class="label" transition:fade>Degraded = true</text>
        {/if}
        {#if phase >= 4}
          <text x={phone ? 150 : 512} y={phone ? 465 : 291} text-anchor="middle" class="value small" fill="var(--gen)" transition:fade>{VOXT_COMPOSE_UNSEEN_INSERT_COUNT} {t('UNSEEN INSERTS', '次未查看就插入')}</text>
          <text x={W / 2} y={phone ? 535 : 355} text-anchor="middle" class="cut" transition:fade>{VOXT_COMPOSE_TRUNCATED_ANSWER_COUNT} {t('PARTIAL ANSWER', '份不完整回答')} → {VOXT_COMPOSE_TRUNCATED_ANSWER_COUNT} {t('ANSWER CARD', '张答案卡')}</text>
        {/if}
        <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('Constructed response · no real model call.', '构造的翻译回答 · 没有调用真实模型。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('This is degraded Done, not Failed.', '这是降级的 Done，不是 Failed。')}</text>
      {:else if step === 8}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('WHERE THE CLEANUP RUNS', '整理在哪一段时间跑')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('head start = a live pass that already heard you', 'head start = 提前听到你说话的通道')}</text>
        <g>
          <rect x={phone ? 28 : 150} y={phone ? 58 : 68} width="10" height="10" rx="2" fill="var(--line)" stroke="var(--muted)" />
          <text x={phone ? 44 : 166} y={phone ? 67 : 77} class="detail">{t('speaking', '说话')}</text>
          <rect x={phone ? 118 : 280} y={phone ? 58 : 68} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 134 : 296} y={phone ? 67 : 77} class="detail">{t('cleaning', '整理')}</text>
          <line x1={phone ? 214 : 400} y1={phone ? 54 : 64} x2={phone ? 214 : 400} y2={phone ? 66 : 78} stroke="var(--fg)" stroke-width="2" />
          <text x={phone ? 222 : 410} y={phone ? 67 : 77} class="detail">{t('stop', '停止')}</text>
        </g>
        {#if phase >= 1}
          <text x={W / 2} y={L.labA} text-anchor="middle" class="label">{t('BEFORE · CLEAN AFTER THE STOP', '以前 · 停止后才整理')}</text>
          <text data-step9="before-input" x={L.x0} y={L.inA} class="detail" fill="var(--muted)">{t('spoken: Good morning, all.', '说的是：Good morning, all.')}</text>
          {#each Array(VOXT_COMPOSE_PIECE_COUNT) as _, i}
            <rect data-step9="before-speech" x={L.x0 + i * L.u} y={L.hA} width={L.sw} height="20" rx="3" fill="var(--line)" stroke="var(--muted)" />
          {/each}
        {/if}
        {#if phase >= 2}
          <line data-step9="before-stop" x1={L.stop} y1={L.hA - 4} x2={L.stop} y2={L.cA + 22} stroke="var(--fg)" stroke-width="2" />
          <rect data-step9="before-clean" x={L.stop + 4} y={L.cA} width={L.sw} height="20" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
        {/if}
        {#if phase >= 3}
          <rect data-step9="before-clean" x={L.stop + 4 + L.u} y={L.cA} width={L.sw} height="20" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
        {/if}
        {#if phase >= 4}
          <rect data-step9="before-clean" x={L.stop + 4 + 2 * L.u} y={L.cA} width={L.sw} height="20" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
        {/if}
        {#if phase >= 5}
          <text data-step9="before-text" x={L.stop + 8 + 2 * L.u + L.sw} y={L.cA + 15} class="label" fill="var(--accent)">{t('Good morning, all.', 'Good morning, all.')}</text>
        {/if}
        {#if phase >= 6}
          <text x={W / 2} y={L.labB} text-anchor="middle" class="label">{t('NOW · CLEAN WHILE YOU SPEAK', '现在 · 边说边整理')}</text>
          <text data-step9="now-input" x={L.x0} y={L.inB} class="detail" fill="var(--muted)">{t('spoken: Good morning, all.', '说的是：Good morning, all.')}</text>
          {#each Array(VOXT_COMPOSE_PIECE_COUNT) as _, i}
            <rect data-step9="now-speech" x={L.x0 + i * L.u} y={L.hB} width={L.sw} height="20" rx="3" fill="var(--line)" stroke="var(--muted)" />
          {/each}
        {/if}
        {#if phase >= 7}
          <rect data-step9="now-clean" x={L.x0 + L.sw + (phone ? 2 : 4)} y={L.cB} width={L.sw} height="20" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
        {/if}
        {#if phase >= 8}
          <rect data-step9="now-clean" x={L.x0 + L.u + L.sw + (phone ? 2 : 4)} y={L.cB} width={L.sw} height="20" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
        {/if}
        {#if phase >= 9}
          <rect data-step9="now-clean" x={L.x0 + 2 * L.u + L.sw + (phone ? 2 : 4)} y={L.cB} width={L.sw} height="20" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
        {/if}
        {#if phase >= 10}
          <line data-step9="now-stop" x1={L.stop} y1={L.hB - 4} x2={L.stop} y2={L.cB + 22} stroke="var(--fg)" stroke-width="2" />
        {/if}
        {#if phase >= 11}
          <text data-step9="now-text" x={L.x0 + 2 * L.u + 2 * L.sw + 8} y={L.cB + 15} class="label" fill="var(--accent)">{t('Good morning, all.', 'Good morning, all.')}</text>
        {/if}
        {#if phase >= 12}
          <text x={W / 2} y={L.gLabel} text-anchor="middle" class="label" transition:fade>{t('WHEN THIS RUNS · ALL MUST HOLD', '什么时候才这样跑 · 条件全满足')}</text>
          <text x={W / 2} y={L.g1} text-anchor="middle" class="detail" transition:fade>{t('Transcribe · cleanup on · clean while speaking', '整理听写 · 整理开着 · 边说边整理')}</text>
          <text x={W / 2} y={L.g2} text-anchor="middle" class="detail" transition:fade>{t('head start on · remote service ready · live text off', 'head start 开着 · 远程服务就绪 · 实时文字关')}</text>
          <text x={W / 2} y={L.g3} text-anchor="middle" class="detail" transition:fade>{t('no screenshot or image · no short-input shortcut', '没有截图或图片 · 短输入不走近路')}</text>
          <text x={W / 2} y={L.g4} text-anchor="middle" class="detail" transition:fade>{t('≥ 45 s default · 60 s pinned', '默认 45 秒 · 本版 60 秒')}</text>
          <text x={W / 2} y={L.g5} text-anchor="middle" class="detail" transition:fade>{t('pinned also caps dictionary & word hints', '本版还限制词典和词语提示')}</text>
        {/if}
        {#if phase >= 13}
          <text x={W / 2} y={L.reuse} text-anchor="middle" class="detail" transition:fade>{t('Final must still match, else whole text at Stop', '最后文字要对得上，否则整段在停止后整理')}</text>
          {#if phone}
            <text x={W / 2} y={L.ce} text-anchor="middle" class="detail" fill="var(--gen)" transition:fade>{t('COUNTEREXAMPLE · 30 s → whole text at Stop', '反例 · 30 秒 → 整段文字停止后整理')}</text>
          {:else}
            <text x={W / 2} y={L.ceLabel} text-anchor="middle" class="label" fill="var(--gen)" transition:fade>{t('COUNTEREXAMPLE · 30 s', '反例 · 30 秒')}</text>
            <text x={W / 2} y={L.ceText} text-anchor="middle" class="detail" fill="var(--gen)" transition:fade>{t('30 s is too short → whole text at Stop', '30 秒太短 → 整段文字停止后整理')}</text>
          {/if}
        {/if}
        {#if !phone}
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed times · Step 5 decides the whole-text request count.', '时间是构造的 · 整段用几个请求由第 5 步决定。')}</text>
        {/if}
      {:else}
        {@const geo = phone
          ? { stop: 170, top: 82, bot: 238, labelX: 14, lanes: [
              { x0: 170, x1: 225, labelY: 88, noteY: 102, barY: 108 },
              { x0: 100, x1: 260, labelY: 146, noteY: 160, barY: 166 },
              { x0: 260, x1: 292, labelY: 204, noteY: 218, barY: 224 },
            ], countY: 270, qY: 300 }
          : { stop: 250, top: 96, bot: 312, labelX: 30, lanes: [
              { x0: 250, x1: 500, labelY: 112, noteY: 126, barY: 132 },
              { x0: 150, x1: 580, labelY: 192, noteY: 206, barY: 212 },
              { x0: 580, x1: 690, labelY: 272, noteY: 286, barY: 292 },
            ], countY: 350, qY: 378 } }
        {@const vis = [phase >= 2, phase >= 1, phase >= 3]}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('AFTER THE STOP · TWO WAITS, THEN INSERT', '停止之后 · 两个等待，然后插入')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('insert starts when both are done', '两个都做完，插入才开始')}</text>
        <line data-stop x1={geo.stop} y1={geo.top} x2={geo.stop} y2={geo.bot} stroke="var(--fg)" stroke-width="2" />
        <text x={geo.stop} y={geo.top - 8} text-anchor="middle" class="detail">STOP</text>
        <line data-both x1={phone ? 260 : 580} y1={geo.top + 4} x2={phone ? 260 : 580} y2={geo.bot} stroke="var(--muted)" stroke-dasharray="4 4" />
        <text x={phone ? 254 : 586} y={phone ? 78 : 92} text-anchor={phone ? 'end' : 'start'} class="detail">{t('both done', '两个都完')}</text>
        {#each stopLanes as lane, i}
          {@const g = geo.lanes[i]}
          <text x={geo.labelX} y={g.labelY} class="label">{t(lane.name, lane.nameZh)}</text>
          <text x={geo.labelX} y={g.noteY} class="detail">{t(lane.note, lane.noteZh)}</text>
          {#if vis[i]}
            <rect data-lane={lane.key} data-x0={g.x0} data-x1={g.x1} x={g.x0} y={g.barY} width={g.x1 - g.x0} height={phone ? 14 : 18} rx="4" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" transition:fade />
          {/if}
        {/each}
        {#if phase >= 4}
          <text x={W / 2} y={geo.countY} text-anchor="middle" class="cut" transition:fade>2 {t('WAITS DONE', '个等待都完')} · 1 {t('INSERT', '次插入')}</text>
        {/if}
        {#if phase >= 5}
          <text x={W / 2} y={geo.qY} text-anchor="middle" class="cut" transition:fade>{t('TEXT READY · WHO RECEIVES THE INSERT?', '文字好了 · 谁来接收这次插入？')}</text>
        {/if}
        <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('Bar lengths are constructed, not measured.', '柱长是构造的，不是实测。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Either wait may finish first; insert waits for both.', '谁先完都可以；插入要等两个都完。')}</text>
      {/if}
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
  .value { font-size: 16px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .footnote { font-size: 10.5px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .subtitle, .label, .detail, .cut, .mono, .footnote { font-size: 11px; }
    .value { font-size: 14px; }
  }
</style>
