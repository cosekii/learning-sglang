<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { fade, fly } from 'svelte/transition';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { VOXT_COMPOSE_CLEANED_PIECE_COUNT, VOXT_COMPOSE_FAILED_PIECE_COUNT, VOXT_COMPOSE_ORDERED_RESULT_COUNT, VOXT_COMPOSE_PIECE_COUNT, VOXT_COMPOSE_PROMPT_PART_COUNT, VOXT_COMPOSE_TASK_COUNT, VOXT_COMPOSE_TRUNCATED_ANSWER_COUNT, VOXT_COMPOSE_UNSEEN_INSERT_COUNT, VOXT_REWRITE_SPEECH_FALLBACK_COUNT, VOXT_TRANSLATE_STRICT_RETRY_COUNT } from '../../voxt/numbers';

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
    caption: 'Long dictation is split into pieces. Their answers rejoin in speech order.',
    captionZh: '长听写会分成几片。各片答案按原话顺序合回来。',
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
    caption: 'Long Transcribe cleans each finished piece while you speak. The stop waits for the last one.',
    captionZh: '长听写边说边整理，每说完一片就清理一片。按下停止时只剩最后一片。',
  }, {
    caption: 'After Stop the text waits on recognition, then cleanup, then insert. Each wait starts only when the one before is done.',
    captionZh: '按下停止后，文字先等识别，再等整理，最后等插入。前一个等完，后一个才开始。',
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
    en: 'The picture builds in order: one long dictation appears, then three requests form one at a time inside a dashed box that carries the same system, and each request adds its answer fragment Good, morning, all. Those fragments then join into one ordered result that grows from Good, to Good morning, to Good morning, all., and finally the count three pieces into one ordered dictation appears.',
    zh: '画面按顺序形成：先出现一段长听写，虚线框里带着相同的 system，三个请求逐一形成，每个请求给出自己的答案片段 Good、morning,、all.。这些片段随后合进一份有序结果，依次变长成 Good、Good morning,、Good morning, all.，最后出现 3 个分片合成 1 段有序听写。',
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
    en: 'The picture builds in order: two timelines with the same three speaking pieces. The first, before, waits for the stop and then cleans the three pieces one after another, so its text chip appears last. The second, now, cleans each piece as soon as it finishes while you keep speaking, so at the stop only the last piece is cleaned and its text chip appears sooner. Both end with the same cleaned text; the second is ready earlier. This is a constructed successful run for a long Transcribe of 60 seconds or more with the head start on; shorter recordings, or clean-after-stop, clean the whole text at Stop, and the Step 5 rules decide how many requests that whole-text cleanup uses.',
    zh: '画面按顺序形成：两条时间线都先出现同样的三段说话块。第一条「以前」等到停止后才把三片逐片整理，文字标记最后才出现。第二条「现在」边说边整理，每片说完就清理，到停止时只剩最后一片要整理，文字标记更早出现。两条最后得到同一段清理后的文字，第二条更早准备好。这是为 60 秒以上、开了 head start 的长听写构造的成功示例；更短或「停止后整理」时，停止后整理整段文字，用几个请求由第 5 步的规则决定。',
  }, {
    en: 'The picture builds in order: three wait cards appear after a stop mark, all grey. A small dark text token moves from the stop to the recognition card; the card turns blue only on the next phase, when that wait is done, and only then does the token move on to the cleanup card; the cleanup card turns blue on the next phase, then the token moves to the insert card; the insert card turns blue last. Finally the count three waits, one after another, before one insert appears, and the question of who receives that insert. This example has the recognition Final arrive after the stop; Step 9 leaves only the last cleanup piece.',
    zh: '画面按顺序形成：停止标记后面先出现三张灰色的等待卡。一个写着「文字」的小深色块从停止标记移到识别卡；到下一相、识别这一等待做完，这张卡才变蓝，文字块这时才移向整理卡；到再下一相整理做完，整理卡才变蓝，文字块再移向插入卡；插入卡最后变蓝。最后出现「三个等待、一个接一个，才等到一次插入」，再问这次插入由谁接收。本例的识别 Final 在停止之后才到；第 9 步只剩最后一片要整理。',
  }];
  const tasks = [
    { name: 'TRANSCRIBE', nameZh: '整理听写', output: '“Good morning.”', note: 'words to tidy', noteZh: '要整理的文字' },
    { name: 'TRANSLATE', nameZh: '翻译', output: '“Good morning.”', note: 'words to translate', noteZh: '要翻译的文字' },
    { name: 'REWRITE', nameZh: '改写', output: '“Make it shorter.”', note: 'an instruction, not the result', noteZh: '这是指令，不是改写结果' },
  ];
  const stopWaits = [
    { name: 'WAIT 1 · FINAL', nameZh: '等待 1 · 识别', a: 'last words recognised', aZh: '最后几个字识别完', b: 'at the stop', bZh: '在停止那一刻' },
    { name: 'WAIT 2 · CLEANUP', nameZh: '等待 2 · 整理', a: 'last piece cleaned', aZh: '最后一片整理完', b: 'pieces joined in order', bZh: '各片按顺序合回' },
    { name: 'WAIT 3 · INSERT', nameZh: '等待 3 · 插入', a: 'text enters the app', aZh: '文字放进 app', b: 'where you are typing', bZh: '在正在输入的地方' },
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
  const W = $derived(phone ? 300 : 720);
  const H = $derived((phone ? [680, 620, 700, 660, 650, 650, 710, 610, 420, 500] : [480, 410, 460, 420, 430, 430, 460, 440, 430, 440])[step]);
  const L = $derived(phone
    ? { u: 28, sw: 24, x0: 12, stop: 96, labA: 92, inA: 106, hA: 114, cA: 142, labB: 206, inB: 220, hB: 228, cB: 256, close: 312, question: 338 }
    : { u: 70, sw: 64, x0: 40, stop: 250, labA: 100, inA: 114, hA: 122, cA: 150, labB: 214, inB: 228, hB: 236, cB: 264, close: 330, question: 358 });
  // Every step builds its state instead of showing a finished picture:
  // Step 1: one result, then the three task cards one at a time, then the count.
  // Step 2: the system card, then the optional history card, then the user card.
  // Step 3: an empty system box, the four layers stack in one at a time, then the
  //   user card joins, then the 4 + 1 count.
  // Step 4: three empty contract cards; each task then plays its own cleaning:
  //   the model answer appears, then what Voxt keeps.
  // Step 5: one long dictation, the three piece requests form one at a time,
  //   then the answers join in order.
  // Step 6: three neutral pieces; piece 1 is cleaned, piece 2 fails and keeps
  //   its recognized words, piece 3 is cleaned, then the join and Done.
  // Step 7: two job cards; the Translate echo, the retry, the final echo and
  //   the failed exit, then the Rewrite failure and its failed exit.
  // Step 8: the answer card frame, the truncated answer, the move into the
  //   answer card, then Done and the zero unseen inserts.
  // Step 9: two same-scale timelines; before cleans all three after the stop,
  //   now cleans each finished piece while speaking, leaving one at the stop.
  //   The last cleaning, the stop and the output land in separate phases.
  // Step 10: after the stop, one text token passes three waits in a row:
  //   recognition, cleanup, insert; each card turns blue only when reached.
  const PHASE_COUNTS = [5, 6, 7, 8, 9, 6, 8, 5, 13, 6];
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
      {#if !reduced}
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
        <text x={W / 2} y="27" text-anchor="middle" class="title">{t('LONG DICTATION · SPLIT · REJOIN IN ORDER', '长听写 · 分片 · 按顺序合回')}</text>
        <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('piece = one shorter request from the dictation', '分片 = 长听写拆出的一份较短请求')}</text>
        <rect x={phone ? 35 : 30} y={phone ? 75 : 150} width={phone ? 230 : 160} height={phone ? 90 : 140} rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
        <text x={phone ? 150 : 110} y={phone ? 104 : 185} text-anchor="middle" class="label" fill="var(--accent)">1 {t('LONG DICTATION', '段长听写')}</text>
        <text x={phone ? 150 : 110} y={phone ? 137 : 222} text-anchor="middle" class="value">{t('spoken words', '识别出的原话')}</text>
        {#if !phone}<text x="110" y="254" text-anchor="middle" class="detail">{t('from Ch. 4', '来自第 4 章')}</text>{/if}
        {#if phase >= 1}
          <line x1={phone ? 150 : 195} y1={phone ? 170 : 220} x2={phone ? 150 : 240} y2={phone ? 195 : 220} stroke="var(--muted)" stroke-width="2" marker-end="url(#compose-arrow)" transition:fade />
          <rect x={phone ? 15 : 250} y={phone ? 205 : 65} width={phone ? 270 : 230} height={phone ? 145 : 275} rx="10" fill="none" stroke="var(--line)" stroke-dasharray="5 4" transition:fade />
          <text x={phone ? 150 : 365} y={phone ? 226 : 89} text-anchor="middle" class="label" transition:fade>{VOXT_COMPOSE_PIECE_COUNT} {t('REQUESTS · SAME SYSTEM', '个请求 · 相同 system')}</text>
        {/if}
        {#each [
          { answer: 'Good', answerZh: 'Good' },
          { answer: 'morning,', answerZh: 'morning,' },
          { answer: 'all.', answerZh: 'all.' },
        ] as part, i}
          {@const x = phone ? 25 + i * 87 : 270}
          {@const y = phone ? 240 : 105 + i * 80}
          {@const w = phone ? 80 : 190}
          {#if phase >= i + 2}
            <g in:fly={{ y: 30, duration: 450 }}>
              <rect {x} {y} width={w} height={phone ? 90 : 68} rx="8" fill="var(--bg)" stroke="var(--line)" />
              <text x={x + w / 2} y={y + 20} text-anchor="middle" class="label">{t('PIECE', '分片')} {i + 1}</text>
              <text x={x + w / 2} y={y + (phone ? 48 : 40)} text-anchor="middle" class="detail">user {i + 1}</text>
              <text x={x + w / 2} y={y + (phone ? 74 : 60)} text-anchor="middle" class="detail" fill="var(--accent)">→ {t(part.answer, part.answerZh)}</text>
            </g>
          {/if}
        {/each}
        {#if phase >= 5}
          <g in:fly={{ y: 30, duration: 500 }}>
            <line x1={phone ? 150 : 485} y1={phone ? 355 : 220} x2={phone ? 150 : 530} y2={phone ? 390 : 220} stroke="var(--muted)" stroke-width="2" marker-end="url(#compose-arrow)" />
            <rect x={phone ? 35 : 540} y={phone ? 400 : 150} width={phone ? 230 : 160} height={phone ? 110 : 140} rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
            <text x={phone ? 150 : 620} y={phone ? 429 : 183} text-anchor="middle" class="label" fill="var(--accent)">{VOXT_COMPOSE_ORDERED_RESULT_COUNT} {t('ORDERED RESULT', '份有序结果')}</text>
            <text x={phone ? 150 : 620} y={phone ? 462 : 220} text-anchor="middle" class="detail" fill="var(--accent)" transition:fade>{phase >= 7 ? t('Good morning, all.', 'Good morning, all.') : phase >= 6 ? t('Good morning,', 'Good morning,') : t('Good', 'Good')}</text>
            <text x={phone ? 150 : 620} y={phone ? 487 : 249} text-anchor="middle" class="detail">{t('answers in speech order', '答案按原话顺序')}</text>
          </g>
        {/if}
        {#if phase >= 8}
          <text x={W / 2} y={phone ? 555 : 370} text-anchor="middle" class="cut" transition:fade>{VOXT_COMPOSE_PIECE_COUNT} {t('PIECES', '个分片')} → {VOXT_COMPOSE_ORDERED_RESULT_COUNT} {t('ORDERED DICTATION', '段有序听写')}</text>
        {/if}
        <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('Constructed three-piece example.', '构造的三片示例。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Translate and Rewrite each use one request.', '翻译和改写各用一个请求。')}</text>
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
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('piece = one finished stretch (constructed)', '分片 = 你说完的一小段（构造）')}</text>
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
          <text x={W / 2} y={L.close} text-anchor="middle" class="cut">{t('AFTER THE STOP · BEFORE ' + VOXT_COMPOSE_PIECE_COUNT + ' PIECES · NOW 1', '停止之后 · 以前 ' + VOXT_COMPOSE_PIECE_COUNT + ' 片 · 现在 1 片')}</text>
          <text x={W / 2} y={L.question} text-anchor="middle" class="cut">{t('CLEANED TEXT · WHERE DOES IT LAND?', '整理好的文字 · 落到哪里？')}</text>
        {/if}
        <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('Long Transcribe · 60 s+ · head start on', '长听写 · 60 秒以上 · head start 已开')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Shorter or clean-after-stop = whole text at Stop', '更短或停止后整理 = 停止时整理整段')}</text>
      {:else}
        {@const waits = stopWaits}
        {@const rail = phone ? 250 : 270}
        {@const gateBottom = phone ? 0 : 216}
        {@const tokenX = phone ? 230 : [24, 108, 313, 518, 518, 518][phase]}
        {@const tokenY = phone ? [91, 143, 239, 335, 335, 335][phase] : 260}
        {@const tokenW = phone ? 40 : 44}
        {@const tokenH = phone ? 18 : 20}
        <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('AFTER THE STOP · THREE WAITS', '停止之后 · 三个等待')}</text>
        <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('each wait starts after the one before', '一个接一个 = 前一个等完，后一个才开始')}</text>
        <g>
          <rect x={phone ? 20 : 30} y={phone ? 61 : 66} width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 36 : 46} y={phone ? 69 : 74} class="detail">{t('not yet', '还没到')}</text>
          <rect x={phone ? 104 : 120} y={phone ? 61 : 66} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 120 : 136} y={phone ? 69 : 74} class="detail">{t('done', '已完成')}</text>
          {#if !phone}
            <rect x="205" y="66" width="18" height="10" rx="3" fill="var(--fg)" />
            <text x="229" y="74" class="detail">{t('the text', '文字')}</text>
          {/if}
        </g>
        {#each waits as wait, i}
          {@const reached = phase >= i + 2}
          {@const x = phone ? 14 : 45 + i * 205}
          {@const y = phone ? 112 + i * 96 : 120}
          {@const w = phone ? 196 : 170}
          {@const h = phone ? 80 : 96}
          {@const cx = x + w / 2}
          <line x1={phone ? x + w : cx} y1={phone ? y + h / 2 : gateBottom} x2={phone ? rail : cx} y2={phone ? y + h / 2 : rail} stroke="var(--muted)" stroke-width="1.5" />
          <rect data-chain="gate" data-gate={i} data-done={reached ? 'yes' : 'no'} {x} {y} width={w} height={h} rx="10" fill={reached ? 'var(--accent-soft)' : 'var(--bg)'} stroke={reached ? 'var(--accent)' : 'var(--line)'} stroke-width={reached ? 2 : 1.5} />
          <text x={cx} y={y + (phone ? 22 : 24)} text-anchor="middle" class="label" fill={reached ? 'var(--accent)' : 'var(--fg)'}>{t(wait.name, wait.nameZh)}</text>
          <text x={cx} y={y + (phone ? 46 : 52)} text-anchor="middle" class="detail" fill={reached ? 'var(--accent)' : 'var(--muted)'}>{t(wait.a, wait.aZh)}</text>
          <text x={cx} y={y + (phone ? 64 : 72)} text-anchor="middle" class="detail" fill={reached ? 'var(--accent)' : 'var(--muted)'}>{t(wait.b, wait.bZh)}</text>
        {/each}
        {#if phone}
          <line x1={rail} y1="92" x2={rail} y2="360" stroke="var(--muted)" stroke-width="2" marker-end="url(#compose-arrow)" />
          <text x={rail} y="88" text-anchor="middle" class="detail">STOP</text>
        {:else}
          <line x1="46" y1={rail} x2="660" y2={rail} stroke="var(--muted)" stroke-width="2" marker-end="url(#compose-arrow)" />
          <text x="46" y={rail + 22} text-anchor="middle" class="detail">STOP</text>
        {/if}
        <g data-chain="text" style="transform: translate({tokenX}px, {tokenY}px); transition: transform {instant ? 0 : 0.3}s ease;">
          <rect width={tokenW} height={tokenH} rx="6" fill="var(--fg)" />
          <text x={tokenW / 2} y={tokenH / 2 + 4} text-anchor="middle" class="mono" fill="var(--bg)">{t('text', '文字')}</text>
        </g>
        {#if phase >= 4}
          <text x={W / 2} y={phone ? 396 : 326} text-anchor="middle" class="cut" transition:fade>{waits.length} {t('WAITS', '个等待')} · {t('ONE AFTER ANOTHER', '一个接一个')} · 1 {t('INSERT', '次插入')}</text>
        {/if}
        {#if phase >= 5}
          <text x={W / 2} y={phone ? 424 : 354} text-anchor="middle" class="cut" transition:fade>{t('TEXT READY · WHO RECEIVES THE INSERT?', '文字好了 · 谁来接收这次插入？')}</text>
        {/if}
        <text x={W / 2} y={H - 28} text-anchor="middle" class="footnote">{t('Constructed · cleanup off skips wait 2.', '构造的图 · 关掉整理时跳过等待 2。')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Step 9 leaves only the last cleanup piece.', '第 9 步只剩最后一片要整理。')}</text>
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
