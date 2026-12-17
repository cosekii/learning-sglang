<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { fade } from 'svelte/transition';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    VOXT_ASR_DEMO_BYTES,
    VOXT_ASR_DEMO_SECONDS,
    VOXT_ASR_FILE_PCM_BYTES,
    VOXT_ASR_FILE_SECONDS,
    VOXT_ASR_FILE_WAV_BYTES,
    VOXT_ASR_GUESS_ACCEPTED_COUNT,
    VOXT_ASR_GUESS_COUNT,
    VOXT_ASR_GUESS_TRIM_COUNT,
    VOXT_ASR_JOIN_INSERTED_SPACES,
    VOXT_ASR_JOIN_PIECE_COUNT,
    VOXT_ASR_ROUTE_COUNT,
    VOXT_ASR_RAW_RESULT_COUNT,
    VOXT_ASR_SPLIT_MAX_SECONDS,
    VOXT_ASR_SPLIT_PAUSE_MS,
    VOXT_ASR_SPLIT_PAUSE_START_MS,
    VOXT_ASR_SPLIT_PIECE_COUNT,
    VOXT_ASR_SPLIT_QUIET_MS,
    VOXT_ASR_SPLIT_SEARCH_SECONDS,
    VOXT_ASR_SPLIT_SECONDS,
    VOXT_ASR_STREAM_CALLS,
    VOXT_ASR_STREAM_SENDS,
    VOXT_OMNI_FIRST_DECODE_MS,
    VOXT_OMNI_PREVIEW_TIMES_MS,
    VOXT_PCM_BYTES_PER_SECOND,
    VOXT_PERF_4589_FINAL_NONE_AFTER_MS,
    VOXT_PERF_4589_FINAL_NONE_BEFORE_MS,
    VOXT_WAV_HEADER_BYTES,
  } from '../../voxt/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'Only the selected speech service receives the recording. The other two routes receive nothing.',
    captionZh: '只有选中的识别服务收到录音。另外两条路线收不到。',
  }, {
    caption: 'A file transcriber waits for the whole recording. It returns final text after the stop.',
    captionZh: '文件型识别等整段录音结束。停止后，它返回最终文字。',
  }, {
    caption: 'Streaming recognition revises a draft as sound arrives. The final result replaces the draft.',
    captionZh: '流式识别边收声音边改草稿。最终文字取代草稿。',
  }, {
    caption: 'Oversized audio is cut in a quiet part of the last quarter. Both pieces fit the upload limit.',
    captionZh: '超长录音在最后四分之一的安静处切开。两块都不超过上传上限。',
  }, {
    caption: 'Pieces are recognised in order. Adjacent English words are joined with one space.',
    captionZh: '各块按顺序识别。英文相邻文字之间补一个空格。',
  }, {
    caption: 'The preview text is a guess; the Final still decodes the 3 s audio. M4, Qwen3-ASR 1.7B 8-bit, no dictionary, guess plus reuse cut 535 to 290 ms.',
    captionZh: '预览文字只是一份猜测，Final 仍要重新听 3 秒声音。M4 上 Qwen3-ASR 1.7B 8-bit、无词典，猜测加复用把 535 降到 290 毫秒。',
  }, {
    caption: 'The model checks all guesses in one pass. It keeps the matching start, drops the first miss, and continues from its own pick.',
    captionZh: '模型一遍核对所有猜测。留下对上的开头，丢掉第一个错字，从模型自选的字继续。',
  }, {
    caption: 'The Final can fail after the stop. The session keeps its preview text and warns that the Final failed.',
    captionZh: 'Final 可能在停止后失败。会话留住已有的预览文字，并提示 Final 失败了。',
  }, {
    caption: 'The recognition route delivers raw text here. Next, see what else the language model receives.',
    captionZh: '识别路线到这里交出原话。下一章看语言模型还收到什么。',
  }];
  const ariaLabels = [{
    en: 'The picture builds in order: the recording box appears first, then the three route cards one at a time, and last the selection appears — route 1 is selected in this example and the other two routes receive nothing.',
    zh: '画面按顺序形成：先出现录音框，再依次出现三条路线卡，最后出现选择结果——本例选中第 1 条，另外两条路线收不到录音。',
  }, {
    en: 'One recording card builds in order: its waveform draws one second at a time up to the stop at three seconds, the same card becomes a WAV file with a 44-byte header and its size formula, and the same card then shows the final text after one upload.',
    zh: '同一张录音卡按顺序变化：波形一秒一秒画出，直到三秒处停止；同一张卡变成带 44 字节文件头的 WAV 文件并给出大小算式；一次上传后，同一张卡显示最终文字。',
  }, {
    en: 'The picture builds in order: one live-draft box appears empty; the first Send writes the whole draft Good into the same slot, the second Send replaces that slot with Good mor, the third Send replaces it with Good morning, and Finish replaces the draft with the final text Good morning. in that same box.',
    zh: '画面按顺序形成：先出现一个空的实时草稿框；第 1 次 Send 在同一个位置写入整份草稿 Good；第 2 次 Send 把同一格换成 Good mor；第 3 次 Send 再换成 Good morning；最后 Finish 又把同一格的草稿换成最终文字 Good morning.。',
  }, {
    en: 'The picture builds in order: the ten-second waveform appears, then the nine-second limit and the last-quarter search range; six representative 100 ms probes appear one scan step at a time from the limit backward (the real scan steps 50 ms). Energy is a loudness score, so a lower number is quieter. The first probe, 8.9 s with energy 26, is the best so far; 8.7 s with energy 9 is lower and becomes the new best; 8.6 s ties at 9 but keeps 8.7 because 8.7 was scanned first; 8.2 s, 7.6 s and 6.9 s are all higher, so the best stays 8.7. The cut lands at 8.75 s inside the pause, and the same waveform bars split into two rows, piece one before the cut and piece two after it; the final frame keeps both energies above the rows, 8.7 s at 9 as the winner and 8.6 s at 9 losing the tie because it was scanned later.',
    zh: '画面按顺序形成：先出现十秒波形，再出现九秒上限和最后四分之一的搜索范围；六个代表性 100 ms 探针从上限往回逐扫出现（真实扫描步长 50 ms）。能量是响度分数，数字越低越安静。第一个探针 8.9 秒、能量 26，是当前最优；8.7 秒、能量 9 更低，成为新最优；8.6 秒也是能量 9，但 8.7 先扫到，所以保留 8.7；8.2 秒、7.6 秒、6.9 秒都更高，最优仍是 8.7。切点落在 8.75 秒的停顿里，同一组波形柱分成两行，第 1 块在切点前，第 2 块在切点后；末相把两个能量留在两行上方：8.7 秒、能量 9 胜出，8.6 秒同样 9，因为后扫到而输掉并列。',
  }, {
    en: 'The same two waveform rows from the previous step, split at the same cut, are the two pieces; the first row turns into its text Good in place, then the second row turns into morning. in place; both texts then move into one join bar below, which repeats them as Good plus one inserted space plus morning. and then shows the joined text Good morning.; the final frame labels each piece in its row as PIECE 1 · 0 s → pause · “Good” and PIECE 2 · pause → 10 s · “morning.”, so both source texts stay readable after the move.',
    zh: '上一步在同一个切点分出的两行波形原样接过来，就是这两块；第一行在原位变成文字 Good，接着第二行在原位变成 morning.；两份文字随后一起移进下面的合并条，合并条把它们重写为 Good 加一个补充空格再加 morning.，最后给出合并后的文字 Good morning.；末相在各自的行上标出「第 1 块 · 0 秒 → 停顿 · “Good”」和「第 2 块 · 停顿 → 10 秒 · “morning.”」，移动之后两份源文字仍读得到。',
  }, {
    en: 'The picture builds in order: the same live text box waits, then shows draft one Good at 0.1 seconds, replaces it in place with Good mor at 1.1 seconds, then Good morning at 2.1 seconds; after the three-second stop the default Final decodes the whole clip again, because three seconds is shorter than one eight-second window; the preview text is offered only as a guess the Final checks; last, a separate public measurement on an M4 MacBook Air, Qwen3-ASR 1.7B 8-bit with DFlash, 93 clips of 2–38 seconds and no dictionary, shows guess plus window reuse cut the Final mean from 535 to 290 milliseconds; guess alone was 15% faster and window reuse alone 30% faster, so 290 milliseconds needs both.',
    zh: '画面按顺序形成：同一个实时文字框先等待，在零点一秒显示草稿 Good，原地换成一点一秒的 Good mor，再换成二点一秒的 Good morning；三秒停止后，默认 Final 又把整段声音解码一遍，因为三秒短于一个八秒窗口；预览文字只作为待核对的猜测交给 Final；最后另起一行给出公开测量：M4 MacBook Air、Qwen3-ASR 1.7B 8-bit 加 DFlash、93 段 2–38 秒、无词典；猜测加窗口复用把 Final 平均从 535 毫秒降到 290 毫秒；只给猜测快 15%，只复用窗口快 30%，290 毫秒要两者一起。',
  }, {
    en: 'This constructed guess check runs without DFlash and builds in order: a prompt and three guessed tokens Good, morning, and a period wait for one forward pass. The prompt pass fills the target\'s own next-token picks: Good after the prompt, morning after guess one, and an exclamation mark after guess two. Comparing in order, the first pick matches guess one, so the loop commits Good and accepted_count becomes one; the second pick matches guess two, so it commits morning and accepted_count becomes two; the third pick, an exclamation mark, does not match the third guess, a period, so the loop stops at the first mismatch. The model keeps the two committed guesses, trims one slot for the unmatched suffix from the three guessed positions, and drops the period. In this path without DFlash, the target\'s own pick, the exclamation mark, becomes the next token and plain decoding continues from it. DFlash is a separate helper model that proposes token blocks for the target to verify; it is not the streaming preview draft from Step 3.',
    zh: '这个构造的猜测核对不使用 DFlash，按顺序形成：一个 prompt 和三个猜测 token Good、morning、句号，等一次前向。Prompt pass 填出 target 自己选的下一个 token：prompt 之后选 Good，猜 1 之后选 morning，猜 2 之后选感叹号。按顺序比较，第一个选择对上猜 1，循环马上提交 Good，accepted_count 变成 1；第二个选择对上猜 2，提交 morning，accepted_count 变成 2；第三个选择感叹号不等于第三个猜测句号，循环停在第一个不一样。模型留下两个已提交的猜测，把三个猜测位置里对不上的后缀截掉 1 格，丢掉句号。在这条不使用 DFlash 的路径里，target 自己选的感叹号成为下一个 token，从它继续普通解码。DFlash 是另一个辅助模型，提出 token 块交给 target 核对，不是第 3 步的流式预览草稿。',
  }, {
    en: 'The picture builds in order: the recording stops and the same live text box holds the preview Good morning; the Final starts and fails; the same box keeps that preview instead of dropping it and shows a warning; the kept text goes on to cleanup. A break during recording is different: it ends failed with nothing.',
    zh: '画面按顺序形成：录音停止，同一个实时文字框显示预览 Good morning；Final 开始后失败；同一个框没有丢字，保留这份预览并显示一个警告；留下的文字继续交给整理。录音途中出错则不同：直接以失败结束，不贴字。',
  }, {
    en: 'A new constructed successful run: the recognition result appears first, then the arrow into the next chapter box, then its two questions, and last the closing line that recognition is done.',
    zh: '这是一个新的构造成功运行：先出现识别结果，再出现指向下一章框的箭头，随后出现两个问题，最后出现识别阶段完成的收尾行。',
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
  const H = $derived((phone ? [650, 570, 300, 300, 310, 570, 302, 560, 480] : [440, 410, 450, 480, 480, 440, 470, 420, 370])[step]);
  const draftText = ['Good', 'Good mor', 'Good morning'];
  // Every step builds its mechanism as a looping process: Step 1 forms the
  // three routes then the selection; Step 2 draws speech up to the stop, then
  // the upload and the final text; Step 3 rewrites one live slot and lets the
  // Final replace that slot; Step 4 forms the limit, the search window, the
  // pause and the cut; Step 5 reuses Step 4's split rows, turns them into text
  // and joins both in one bar below them; Step 6 plays preview drafts then the
  // final pass; Step 7 keeps the preview when that Final fails; Step 8 hands
  // the raw text over.
  const PHASE_COUNTS = [5, 7, 5, 10, 5, 8, 7, 4, 4];
  // Phone LoopProgress spot per step, kept clear of rows, cards and footnotes.
  const LP_PHONE: [number, number][] = [[225, 608], [225, 528], [225, 262], [225, 256], [225, 252], [225, 532], [225, 267], [225, 518], [225, 426]];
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
  // Step 2: one recording card changes form; its waveform is revealed one second at a time.
  const speakX0 = $derived(phone ? 44 : 100);
  const speakX1 = $derived(phone ? 256 : 620);
  const speakY = $derived(phone ? 250 : 190);
  const speakRevealW = $derived(speakX0 + (speakX1 - speakX0) * Math.min(phase, 3) / 3 + 6);
  // Step 4: SplitPCM scans 100 ms windows from the limit backward, keeps the
  // first strictly-lowest energy (ties keep the window scanned first, i.e. the
  // one nearer the limit), and cuts at that window's middle. The candidate
  // energies are a constructed illustration; the selection rule is pinned.
  const pauseStart = VOXT_ASR_SPLIT_PAUSE_START_MS / 1000;
  const pauseEnd = pauseStart + VOXT_ASR_SPLIT_PAUSE_MS / 1000;
  const scanProbes = [
    { t: 6.9, e: 61 }, { t: 7.6, e: 33 }, { t: 8.2, e: 18 },
    { t: 8.6, e: 9 }, { t: 8.7, e: 9 }, { t: 8.9, e: 26 },
  ];
  // Scan order starts at the limit (largest window end) and steps back.
  const scanOrder = [...scanProbes].sort((a, b) => b.t - a.t);
  const scanBest = scanOrder.reduce((best, p) => (p.e < best.e ? p : best));
  const tieProbe = scanOrder.find((p) => p !== scanBest && p.e === scanBest.e);
  const cutSeconds = scanBest.t + VOXT_ASR_SPLIT_QUIET_MS / 2000;
  // Step 4 reveals one probe per phase; the scanned set is a prefix of scanOrder.
  const scanState = (p: number) => {
    const n = Math.max(0, Math.min(scanOrder.length, p - 1));
    const scanned = scanOrder.slice(0, n);
    const best = scanned.reduce<{ t: number; e: number } | null>((b, q) => (b === null || q.e < b.e ? q : b), null);
    return { scanned, best };
  };
  const scanCaption = (p: number) => {
    const { scanned, best } = scanState(p);
    const last = scanned[scanned.length - 1];
    if (!last || !best) return { en: '', zh: '' };
    if (last !== best && last.e === best.e) return { en: `scan ${last.t} s → ${last.e} · tie, keep ${best.t} s (scanned first)`, zh: `扫到 ${last.t} 秒 → ${last.e} · 并列，保留先扫到的 ${best.t} 秒` };
    if (last === best) return { en: `scan ${last.t} s → ${last.e} · ${scanned.length === 1 ? 'best so far' : 'lower, new best'} ${best.t} s`, zh: `扫到 ${last.t} 秒 → ${last.e} · ${scanned.length === 1 ? '当前最优' : '更低，新最优'} ${best.t} 秒` };
    return { en: `scan ${last.t} s → ${last.e} · higher, best stays ${best.t} s`, zh: `扫到 ${last.t} 秒 → ${last.e} · 更高，最优仍是 ${best.t} 秒` };
  };
  // Step 7: one prompt pass checks guessed tokens from left to right. The
  // tokens, picks and the first miss are constructed; the loop is pinned code.
  const guessTokens = ['Good', 'morning', '.'];
  const guessPicks = ['Good', 'morning', '!'];
  const guessX = (i: number, p: boolean) => p ? 72 + i * 72 : 176 + i * 164;
  const guessW = (p: boolean) => p ? 66 : 140;
  const guessPhaseText = (p: number, short: boolean) => {
    if (p <= 0) return { en: short ? `START · prompt + ${VOXT_ASR_GUESS_COUNT} guesses` : `START · prompt + ${VOXT_ASR_GUESS_COUNT} guesses · one forward pass next`, zh: short ? `开始 · prompt + ${VOXT_ASR_GUESS_COUNT} 个猜测` : `开始 · prompt + ${VOXT_ASR_GUESS_COUNT} 个猜测 · 接下来一次前向` };
    if (p === 1) return { en: short ? '1 · PROMPT PASS · read all at once' : `1 · PROMPT PASS · reads prompt + all ${VOXT_ASR_GUESS_COUNT} guesses once`, zh: short ? '1 · PROMPT PASS · 一次读完' : `1 · PROMPT PASS · 一次读完 prompt 和 ${VOXT_ASR_GUESS_COUNT} 个猜测` };
    if (p === 2) return { en: short ? '2 · CHECK 1 · Good = Good ✓ · commit 1' : `2 · CHECK 1 · ${guessPicks[0]} = ${guessTokens[0]} ✓ · commit ${guessTokens[0]} · accepted_count = 1`, zh: short ? '2 · 核对 1 · Good = Good ✓ · 提交 1' : `2 · 核对第 1 个 · ${guessPicks[0]} = ${guessTokens[0]} ✓ · 提交 ${guessTokens[0]} · accepted_count = 1` };
    if (p === 3) return { en: short ? '3 · CHECK 2 · morning = morning ✓ · commit 2' : `3 · CHECK 2 · ${guessPicks[1]} = ${guessTokens[1]} ✓ · commit ${guessTokens[1]} · accepted_count = ${VOXT_ASR_GUESS_ACCEPTED_COUNT}`, zh: short ? '3 · 核对 2 · morning = morning ✓ · 提交 2' : `3 · 核对第 2 个 · ${guessPicks[1]} = ${guessTokens[1]} ✓ · 提交 ${guessTokens[1]} · accepted_count = ${VOXT_ASR_GUESS_ACCEPTED_COUNT}` };
    if (p === 4) return { en: short ? `4 · FIRST MISS · ${guessPicks[2]} ≠ ${guessTokens[2]} ✗ · stop` : `4 · FIRST MISMATCH · ${guessPicks[2]} ≠ ${guessTokens[2]} ✗ · stop comparing`, zh: short ? `4 · 第一个错 · ${guessPicks[2]} ≠ ${guessTokens[2]} ✗ · 停` : `4 · 第一个不一样 · ${guessPicks[2]} ≠ ${guessTokens[2]} ✗ · 停止比较` };
    if (p === 5) return { en: short ? `5 · TRIM ONLY · ${VOXT_ASR_GUESS_COUNT} − ${VOXT_ASR_GUESS_ACCEPTED_COUNT} = ${VOXT_ASR_GUESS_TRIM_COUNT} slot` : `5 · TRIM ONLY · drop unmatched suffix · ${VOXT_ASR_GUESS_COUNT} − ${VOXT_ASR_GUESS_ACCEPTED_COUNT} = ${VOXT_ASR_GUESS_TRIM_COUNT} slot`, zh: short ? `5 · 只截尾 · ${VOXT_ASR_GUESS_COUNT} − ${VOXT_ASR_GUESS_ACCEPTED_COUNT} = ${VOXT_ASR_GUESS_TRIM_COUNT} 格` : `5 · 只截尾 · 丢掉对不上的后缀 · ${VOXT_ASR_GUESS_COUNT} − ${VOXT_ASR_GUESS_ACCEPTED_COUNT} = ${VOXT_ASR_GUESS_TRIM_COUNT} 格` };
    return { en: short ? `6 · NEXT = ${guessPicks[2]} · without DFlash: plain decode` : `6 · NEXT TOKEN = target pick at accepted_count (${VOXT_ASR_GUESS_ACCEPTED_COUNT}) → ${guessPicks[2]} · without DFlash: plain decode continues`, zh: short ? `6 · 下一个 = ${guessPicks[2]} · 不用 DFlash 继续解码` : `6 · 下一个 token = accepted_count（${VOXT_ASR_GUESS_ACCEPTED_COUNT}）处的 target 选择 → ${guessPicks[2]} · 不用 DFlash：继续普通解码` };
  };
  // Steps 4 and 5 share one bar series so the split rows carry over unchanged.
  const ASR_BAR_COUNT = 81;
  const asrBars = (left: number, track: number) =>
    Array.from({ length: ASR_BAR_COUNT }, (_, i) => {
      const seconds = i / (ASR_BAR_COUNT - 1) * VOXT_ASR_SPLIT_SECONDS;
      const quiet = seconds >= pauseStart && seconds <= pauseEnd;
      return { x: left + track * i / (ASR_BAR_COUNT - 1), quiet, height: quiet ? 2 : phone ? 8 + (i * 11 % 34) * 0.6 : 12 + (i * 11 % 34), piece: seconds < cutSeconds ? 1 : 2 };
    });
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={t(ariaLabels[step].en, ariaLabels[step].zh)}>
      <defs>
        <marker id="asr-route-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--muted)" />
        </marker>
        <marker id="asr-pick-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" />
        </marker>
        <clipPath id="asr-speak-reveal">
          <rect x="0" y={speakY - 22} width={speakRevealW} height="44" />
        </clipPath>
      </defs>
      {#if !reduced}
        {#if phone}<LoopProgress ms={lapMs} {lap} x={LP_PHONE[step][0]} y={LP_PHONE[step][1]} />{:else}<LoopProgress ms={lapMs} {lap} />{/if}
      {/if}
      {#if step === 0}
      <text x={W / 2} y="27" text-anchor="middle" class="title">{t('ONE RECORDING · CHOOSE ONE ROUTE', '同一段录音 · 选一条识别路线')}</text>
      <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('ASR = speech recognition: sound becomes words', 'ASR = 语音识别：把声音听成文字')}</text>

      <rect x={phone ? 45 : 250} y="70" width={phone ? 210 : 220} height="75" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
      <text x={W / 2} y="94" text-anchor="middle" class="label">{t('PROCESSED AUDIO FROM CH. 3', '第 3 章处理好的声音')}</text>
      <text x={W / 2} y="121" text-anchor="middle" class="formula">{VOXT_ASR_DEMO_SECONDS} s = {VOXT_ASR_DEMO_BYTES.toLocaleString('en-US')} {t('bytes', '字节')}</text>
      <text x={W / 2} y="138" text-anchor="middle" class="detail">{t('blue = the same recording', '蓝色 = 同一段录音')}</text>
      <text x={W / 2} y={phone ? 166 : 165} text-anchor="middle" class="cut">{t(`CHOOSE 1 OF ${VOXT_ASR_ROUTE_COUNT}`, `${VOXT_ASR_ROUTE_COUNT} 条里选 1 条`)}</text>

      {#if phase >= 2}
      {#if !phone}
        <rect in:fade={{ duration: 250 }} x="25" y="205" width="420" height="190" rx="12" fill="none" stroke="var(--line)" stroke-dasharray="5 4" />
        <text in:fade={{ duration: 250 }} x="42" y="227" class="detail">{t('THIS MAC · sound stays here on these two routes', '这台 Mac · 这两条路线里，声音留在这里')}</text>
      {:else}
        <rect in:fade={{ duration: 250 }} x="15" y="195" width="270" height="270" rx="12" fill="none" stroke="var(--line)" stroke-dasharray="5 4" />
        <text in:fade={{ duration: 250 }} x="150" y="216" text-anchor="middle" class="detail">{t('THIS MAC · sound stays here', '这台 Mac · 声音留在这里')}</text>
      {/if}
      {/if}

      {#if phase >= 1}
      {#if !phone}<line in:fade={{ duration: 250 }} x1={W / 2} y1="175" x2="155" y2="240" stroke={phase >= 4 ? 'var(--accent)' : 'var(--muted)'} stroke-width="2" marker-end={phase >= 4 ? 'url(#asr-pick-arrow)' : 'url(#asr-route-arrow)'} />{/if}
      <g in:fade={{ duration: 250 }}>
      <rect x={phone ? 35 : 45} y={phone ? 230 : 245} width={phone ? 230 : 180} height={phone ? 108 : 125} rx="9" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 150 : 135} y={phone ? 253 : 270} text-anchor="middle" class="label">{t('1 · LOCAL OMNI', '1 · 本机 Omni')}</text>
      <text x={phone ? 150 : 135} y={phone ? 276 : 294} text-anchor="middle" class="detail">Qwen3-ASR</text>
      <text x={phone ? 150 : 135} y={phone ? 297 : 317} text-anchor="middle" class="detail">127.0.0.1</text>
      <text x={phone ? 150 : 135} y={phone ? 316 : 342} text-anchor="middle" class="detail">{t('model server on this Mac', '模型服务就在这台 Mac')}</text>
      {#if phase >= 4}<text in:fade={{ duration: 250 }} x={phone ? 150 : 135} y={phone ? 331 : 360} text-anchor="middle" class="detail picked">{t('selected in this example', '本例选中这条')}</text>{/if}
      </g>
      {/if}

      {#if phase >= 2}
      {#if !phone}<line in:fade={{ duration: 250 }} x1="360" y1="175" x2="340" y2="240" stroke="var(--muted)" stroke-width="2" stroke-dasharray={phase >= 4 ? '4 3' : ''} marker-end={phase >= 4 ? '' : 'url(#asr-route-arrow)'} />{/if}
      <g in:fade={{ duration: 250 }}>
      <rect x={phone ? 35 : 245} y={phone ? 352 : 245} width={phone ? 230 : 180} height={phone ? 108 : 125} rx="9" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 150 : 335} y={phone ? 375 : 270} text-anchor="middle" class="label">{t('2 · SYSTEM DICTATION', '2 · 系统听写')}</text>
      <text x={phone ? 150 : 335} y={phone ? 398 : 294} text-anchor="middle" class="detail">macOS SFSpeechRecognizer</text>
      <text x={phone ? 150 : 335} y={phone ? 419 : 317} text-anchor="middle" class="detail">{t('through the helper', '经过 helper')}</text>
      <text x={phone ? 150 : 335} y={phone ? 438 : 342} text-anchor="middle" class="detail">{t('built into this Mac', '这台 Mac 自带')}</text>
      {#if phase >= 4}<text in:fade={{ duration: 250 }} x={phone ? 150 : 335} y={phone ? 453 : 360} text-anchor="middle" class="detail muted">{t('receives nothing', '收不到录音')}</text>{/if}
      </g>
      {/if}

      {#if phase >= 3}
      {#if !phone}<line in:fade={{ duration: 250 }} x1={W / 2} y1="175" x2="585" y2="240" stroke="var(--muted)" stroke-width="2" stroke-dasharray={phase >= 4 ? '4 3' : ''} marker-end={phase >= 4 ? '' : 'url(#asr-route-arrow)'} />{/if}
      <g in:fade={{ duration: 250 }}>
      <rect x={phone ? 35 : 465} y={phone ? 474 : 245} width={phone ? 230 : 230} height={phone ? 118 : 125} rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 150 : 580} y={phone ? 498 : 270} text-anchor="middle" class="label amber">{t('3 · CONFIGURED ASR API', '3 · 配置的 ASR API')}</text>
      <text x={phone ? 150 : 580} y={phone ? 521 : 294} text-anchor="middle" class="detail">{t('example: OpenAI Transcribe', '例子：OpenAI Transcribe')}</text>
      <text x={phone ? 150 : 580} y={phone ? 542 : 317} text-anchor="middle" class="detail">https:// · wss://</text>
      <text x={phone ? 150 : 580} y={phone ? 561 : 342} text-anchor="middle" class="detail">{t('another computer in this example', '本例在另一台电脑上')}</text>
      {#if phase >= 4}<text in:fade={{ duration: 250 }} x={phone ? 150 : 580} y={phone ? 584 : 360} text-anchor="middle" class="detail muted">{t('receives nothing', '收不到录音')}</text>{/if}
      </g>
      {#if !phone}<text in:fade={{ duration: 250 }} x="580" y="390" text-anchor="middle" class="detail amber">{t('OUTSIDE THIS MAC', '这台 Mac 之外')}</text>{/if}
      {/if}
      <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('An API at 127.0.0.1 stays on this Mac too.', 'API 地址是 127.0.0.1 时，声音也留在本机。')}</text>
      {:else if step === 1}
      <text data-step2-title={phase >= 5 ? 'final' : phase >= 4 ? 'wav' : phase >= 3 ? 'stopped' : 'speaking'} x={W / 2} y="27" text-anchor="middle" class="title">{t(
        phase >= 5 ? 'FILE RECOGNITION · ONE UPLOAD → TEXT' : phase >= 4 ? 'FILE RECOGNITION · STOPPED → WAV' : phase >= 3 ? 'FILE RECOGNITION · STOPPED' : 'FILE RECOGNITION · SPEAKING',
        phase >= 5 ? '文件型识别 · 一次上传 → 文字' : phase >= 4 ? '文件型识别 · 停了 → WAV' : phase >= 3 ? '文件型识别 · 已停止' : '文件型识别 · 正在说话',
      )}</text>
      <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('file transcriber = receives one finished recording', '文件型识别 = 接收一段完整录音')}</text>

      <rect x={phone ? 20 : 60} y="78" width={phone ? 260 : 600} height={phone ? 372 : 248} rx="12" fill="var(--bg)" stroke={phase >= 5 ? 'var(--gen)' : phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 4 ? 2 : 1.5} />
      <text data-step2-card={phase >= 5 ? 'final' : phase >= 4 ? 'wav' : phase >= 3 ? 'stopped' : 'speaking'} x={W / 2} y={phone ? 102 : 106} text-anchor="middle" class="label" class:amber={phase >= 5}>{phase >= 5 ? t('SAME RECORDING → FINAL TEXT', '同一段录音 → 最终文字') : phase >= 4 ? t('SAME RECORDING → WAV FILE', '同一段录音 → WAV 文件') : phase >= 3 ? t('ONE RECORDING · STOPPED', '一段录音 · 已停止') : t('ONE RECORDING · YOU SPEAK', '一段录音 · 你正在说话')}</text>

      {#if phase >= 1 && phase < 5}
      <g clip-path="url(#asr-speak-reveal)">
        {#each Array.from({ length: 30 }, (_, i) => i) as i}
          {@const x = speakX0 + i * (speakX1 - speakX0) / 29}
          {@const height = 8 + ((i * 7) % 19)}
          <line x1={x} y1={speakY - height / 2} x2={x} y2={speakY + height / 2} stroke="var(--accent)" stroke-width={phone ? 3 : 5} stroke-linecap="round" />
        {/each}
      </g>
      <text in:fade={{ duration: 200 }} x={speakX0} y={speakY + 38} text-anchor="middle" class="detail">0 s</text>
      <text in:fade={{ duration: 200 }} x={speakX0 + (speakX1 - speakX0) / 3} y={speakY + 38} text-anchor="middle" class="detail">1 s</text>
      {/if}
      {#if phase >= 2 && phase < 5}<text in:fade={{ duration: 200 }} x={speakX0 + (speakX1 - speakX0) * 2 / 3} y={speakY + 38} text-anchor="middle" class="detail">2 s</text>{/if}
      {#if phase >= 3 && phase < 5}
      <line in:fade={{ duration: 200 }} x1={speakX1} y1={speakY - 30} x2={speakX1} y2={speakY + 30} stroke="var(--gen)" stroke-width="2" />
      <text in:fade={{ duration: 200 }} x={speakX1} y={speakY + 38} text-anchor="middle" class="detail amber">3 s · {t('STOP', '停止')}</text>
      {/if}

      {#if phase >= 4 && phase < 5}
      <rect in:fade={{ duration: 250 }} x={speakX0} y={speakY - 48} width={phone ? 78 : 86} height="14" rx="3" fill="var(--accent)" />
      <text in:fade={{ duration: 250 }} x={speakX0 + (phone ? 39 : 43)} y={speakY - 37} text-anchor="middle" class="tag onbox">{t('44 B header', '44 字节头')}</text>
      <text in:fade={{ duration: 250 }} x={speakX0 + (phone ? 86 : 94)} y={speakY - 37} class="tag">{t('+ PCM sound', '+ PCM 声音')}</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y={speakY + 66} text-anchor="middle" class="formula">{VOXT_ASR_FILE_SECONDS} × {VOXT_PCM_BYTES_PER_SECOND.toLocaleString('en-US')} + {VOXT_WAV_HEADER_BYTES}</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y={speakY + 92} text-anchor="middle" class="formula">= {VOXT_ASR_FILE_WAV_BYTES.toLocaleString('en-US')} {t('bytes', '字节')}</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y={speakY + 118} text-anchor="middle" class="cut">{t('ONE UPLOAD · WAV → FINAL', '只上传一次 · WAV → 最终文字')}</text>
      {/if}

      {#if phase >= 5}
      <text in:fade={{ duration: 250 }} x={W / 2} y={phone ? 218 : 176} text-anchor="middle" class="result">“Good morning.”</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y={phone ? 262 : 216} text-anchor="middle" class="detail">{t(`one result after the stop · WAV ${VOXT_ASR_FILE_WAV_BYTES.toLocaleString('en-US')} bytes`, `停止后返回一份结果 · WAV 共 ${VOXT_ASR_FILE_WAV_BYTES.toLocaleString('en-US')} 字节`)}</text>
      {/if}
      {#if phase >= 6}
      <text in:fade={{ duration: 250 }} x={W / 2} y={phone ? 420 : 310} text-anchor="middle" class="cut">{t('STOP → ONE UPLOAD → ONE FINAL RESULT', '停止 → 一次上传 → 一份最终结果')}</text>
      {/if}
      <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t(`${VOXT_ASR_FILE_SECONDS} s example · OpenAI-compatible WAV upload.`, `构造的 ${VOXT_ASR_FILE_SECONDS} 秒例子；OpenAI 兼容接口上传 WAV。`)}</text>
      {:else if step === 2}
      {@const draftBox = phone ? { x: 25, y: 60, w: 250, h: 175 } : { x: 180, y: 84, w: 360, h: 210 }}
      {@const slotText = phase >= 4 ? 'Good morning.' : draftText[Math.min(2, phase - 1)]}
      <text x={W / 2} y="27" text-anchor="middle" class="title">{t('STREAMING · DRAFTS CAN CHANGE', '流式识别 · 草稿可以变化')}</text>
      <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('stream = recognise while sound is still arriving', '流式 = 声音还在送来，识别已经开始')}</text>
      <rect x={draftBox.x} y={draftBox.y} width={draftBox.w} height={draftBox.h} rx="12" fill="var(--bg)" stroke={phase >= 4 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 4 ? 2 : 1.5} />
      <text x={W / 2} y={draftBox.y + (phone ? 28 : 26)} text-anchor="middle" class={phase >= 4 ? 'label amber' : 'label'}>{phase >= 4 ? t('FINAL · THE SAME BOX', '最终文字 · 同一个框') : t('LIVE DRAFT · THE SAME BOX', '实时草稿 · 同一个框')}</text>
      {#if phase < 1}
      <text x={W / 2} y={draftBox.y + draftBox.h / 2} text-anchor="middle" class="detail muted">{t('waiting for the first Send', '等第 1 次 Send')}</text>
      {:else}
      <text x={draftBox.x + draftBox.w - 12} y={draftBox.y + (phone ? 28 : 26)} text-anchor="end" class="detail muted">{phase >= 4 ? 'FINISH' : `SEND ${phase}`}</text>
      <text data-slot="draft" x={W / 2} y={draftBox.y + (phone ? 105 : 150)} text-anchor="middle" class="result">“{slotText}”</text>
      <text x={W / 2} y={draftBox.y + (phone ? 140 : 188)} text-anchor="middle" class="detail" class:muted={phase < 4}>{phase >= 4 ? t('the Final replaced the draft in this box', 'Final 在这个框里替换了草稿') : t('the whole text, replaced', '整份文字，被替换')}</text>
      {/if}
      {#if phase >= 3}
      <text in:fade={{ duration: 250 }} x={W / 2} y={phone ? 248 : 320} text-anchor="middle" class="cut">{t('EACH SEND REPLACES THE WHOLE TEXT', '每次 Send 替换整份文字 · 不是多加一句')}</text>
      {/if}
      <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t(`${VOXT_ASR_STREAM_SENDS} Send calls + 1 Finish = ${VOXT_ASR_STREAM_CALLS} calls in this example.`, `本例 ${VOXT_ASR_STREAM_SENDS} 次 Send + 1 次 Finish = ${VOXT_ASR_STREAM_CALLS} 次调用。`)}</text>
      {:else if step === 3}
      {@const left = phone ? 20 : 40}
      {@const track = phone ? 260 : 640}
      {@const cutX = left + track * cutSeconds / VOXT_ASR_SPLIT_SECONDS}
      {@const rowA = phone ? 96 : 250}
      {@const rowB = phone ? 160 : 360}
      <text x={W / 2} y={phone ? 22 : 27} text-anchor="middle" class="title">{t('SPLIT OVERSIZED AUDIO AT A QUIET PLACE', '超长上传 · 在安静处切开')}</text>
      <text x={W / 2} y={phone ? 40 : 50} text-anchor="middle" class="subtitle">{t('last quarter = the final 1/4 of the 9-second budget', '最后四分之一 = 9 秒上限的最后 1/4')}</text>
      <text x={W / 2} y={phone ? 56 : 74} text-anchor="middle" class={phase >= 8 ? 'cut' : 'label'}>{phase >= 8 ? t(`BEST 8.7–8.8 s → CUT ${cutSeconds.toFixed(2)} s → 2 PIECES`, `最优窗 8.7–8.8 秒 → 切点 ${cutSeconds.toFixed(2)} 秒 → 2 块`) : `${VOXT_ASR_SPLIT_SECONDS} s ${t('RECORDING', '录音')} · ${t('LIMIT', '上限')} ${VOXT_ASR_SPLIT_MAX_SECONDS} s`}</text>
      {#if phase < 8}
      <line x1={left} y1={phone ? 84 : 133} x2={left + track} y2={phone ? 84 : 133} stroke="var(--line)" />
      {/if}
      {#each asrBars(left, track) as bar}
        {@const baseY = phase < 8 ? (phone ? 84 : 133) : bar.piece === 1 ? rowA : rowB}
        <line x1={bar.x} y1={baseY - bar.height / 2} x2={bar.x} y2={baseY + bar.height / 2} stroke={bar.quiet ? 'var(--muted)' : 'var(--accent)'} stroke-width={phone ? 2 : 4} stroke-linecap="round" />
      {/each}
      {#if phase < 8}
      <text x={left} y={phone ? 112 : 172} class="detail">0 s</text>
      <text x={left + track * 0.675} y={phone ? 112 : 172} text-anchor="middle" class="detail">{VOXT_ASR_SPLIT_SEARCH_SECONDS} s</text>
      <text x={left + track} y={phone ? 112 : 172} text-anchor="end" class="detail">10 s</text>
      {#if phase >= 1}
      <line in:fade={{ duration: 250 }} x1={left + track * 0.9} y1={phone ? 58 : 96} x2={left + track * 0.9} y2={phone ? 110 : 166} stroke="var(--muted)" stroke-dasharray="3 3" />
      {#if !phone}<text in:fade={{ duration: 250 }} x={left + track * 0.9} y="88" text-anchor="middle" class="detail">{VOXT_ASR_SPLIT_MAX_SECONDS} s · {t('LIMIT', '上限')}</text>{/if}
      <rect in:fade={{ duration: 250 }} x={left + track * 0.675} y={phone ? 60 : 91} width={track * 0.225} height={phone ? 50 : 82} fill="var(--accent-soft)" />
      {/if}

      {#if phase >= 2}
      {@const cx0 = phone ? 45 : 95}
      {@const cx1 = phone ? 255 : 625}
      {@const st = scanState(phase)}
      {@const scanned = st.scanned}
      {@const currentBest = st.best}
      {@const cap = scanCaption(phase)}
      <text x={W / 2} y={phone ? 130 : 202} text-anchor="middle" class="label">{phone ? t('SAMPLE 100 ms WINDOWS · SCAN FROM THE LIMIT', '代表性 100 ms 窗 · 从上限往回扫') : t('REPRESENTATIVE 100 ms WINDOWS · SCAN FROM THE LIMIT', '代表性 100 ms 窗 · 从上限往回扫')}</text>
      <text x={W / 2} y={phone ? 144 : 217} text-anchor="middle" class="detail">{t('each bar = one 100 ms window', '每根柱 = 一个 100 ms 窗')}</text>
      <text x={W / 2} y={phone ? 158 : 232} text-anchor="middle" class="detail">{t('energy = loudness score · lower = quieter', '能量 = 响度分数 · 越低越安静')}</text>
      {#each scanProbes as probe, i}
        {@const px = cx0 + (cx1 - cx0) * i / (scanProbes.length - 1)}
        {@const barH = (phone ? 30 : 42) * probe.e / 61}
        {@const top = (phone ? 208 : 292) - barH}
        {@const isBest = currentBest !== null && probe === currentBest}
        {@const isTie = currentBest !== null && probe !== currentBest && probe.e === currentBest.e}
        {#if scanned.includes(probe)}
        <rect data-probe={probe.t} data-e={probe.e} data-best={isBest ? '1' : '0'} data-tie={isTie ? '1' : '0'} x={px - 5} y={top} width="10" height={barH} fill={isBest ? 'var(--gen)' : 'var(--accent-soft)'} stroke={isBest ? 'var(--gen)' : isTie ? 'var(--muted)' : 'var(--accent)'} stroke-dasharray={isTie ? '3 2' : ''} />
        <text x={px} y={top - 5} text-anchor="middle" class="detail">{probe.e}</text>
        {#if isBest}<text data-best-tag="1" x={px} y={top - 19} text-anchor="middle" class="detail amber">{t('BEST', '最优')}</text>{/if}
        <text x={px} y={phone ? 224 : 308} text-anchor="middle" class="detail">{probe.t.toFixed(1)}</text>
        {/if}
      {/each}
      <text data-best-label={currentBest ? currentBest.t : ''} x={W / 2} y={phone ? 240 : 326} text-anchor="middle" class="detail amber">{t(cap.en, cap.zh)}</text>
      {/if}
      {:else}
      <text in:fade={{ duration: 250 }} x={W / 2} y={phone ? 188 : 96} text-anchor="middle" class="detail">{t(`quietest window: ${scanBest.t} s · energy ${scanBest.e}`, `最安静的窗：${scanBest.t} 秒 · 能量 ${scanBest.e}`)}</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y={phone ? 202 : 112} text-anchor="middle" class="detail">{t(`${tieProbe.t} s is also ${tieProbe.e} · scanned later, so ${scanBest.t} stays`, `${tieProbe.t} 秒也是 ${tieProbe.e} · 后扫到，保留 ${scanBest.t}`)}</text>
      <line in:fade={{ duration: 250 }} x1={cutX} y1={rowA - 30} x2={cutX} y2={rowB + 30} stroke="var(--gen)" stroke-width="2" stroke-dasharray="4 3" />
      <text in:fade={{ duration: 250 }} x={W / 2} y={phone ? 218 : 202} text-anchor="middle" class="detail">{t(`cut inside the ${VOXT_ASR_SPLIT_PAUSE_MS} ms pause · ${pauseStart}–${pauseEnd} s`, `在 ${VOXT_ASR_SPLIT_PAUSE_MS} ms 停顿里切开 · ${pauseStart}–${pauseEnd} 秒`)}</text>
      <text in:fade={{ duration: 250 }} x={left} y={rowA - (phone ? 24 : 26)} class="label">{t('PIECE 1', '第 1 块')} · 0 s → {t('pause', '停顿')}</text>
      <text in:fade={{ duration: 250 }} x={left + track} y={rowB - (phone ? 24 : 26)} text-anchor="end" class="label">{t('PIECE 2', '第 2 块')} · {t('pause', '停顿')} → 10 s</text>
      {#if phase >= 9}
      <text in:fade={{ duration: 250 }} x={W / 2} y={phone ? 236 : 420} text-anchor="middle" class="cut">{VOXT_ASR_SPLIT_PIECE_COUNT} {t('PIECES · EACH FITS THE 9-SECOND LIMIT', '块 · 每块都不超过 9 秒上限')}</text>
      {/if}
      {/if}
      <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Real step 50 ms; probes/energies constructed.', '真实步长 50 ms；探针与能量为构造。')}</text>
      {:else if step === 4}
      {@const left = phone ? 20 : 40}
      {@const track = phone ? 260 : 640}
      {@const cutX = left + track * cutSeconds / VOXT_ASR_SPLIT_SECONDS}
      {@const rowA = phone ? 96 : 250}
      {@const rowB = phone ? 160 : 360}
      {@const bars = asrBars(left, track)}
      {@const p1Row = { x: Math.max(64, Math.min(W - 64, (left + cutX) / 2)), y: rowA + 8 }}
      {@const p2Row = { x: Math.max(64, Math.min(W - 64, (cutX + left + track) / 2)), y: rowB + 8 }}
      {@const join = phone ? { x: 25, y: 178, w: 250, h: 64 } : { x: 120, y: 380, w: 480, h: 68 }}
      {@const p1Join = { x: W / 2 - (phone ? 58 : 52), y: join.y + 38 }}
      {@const p2Join = { x: W / 2 + (phone ? 52 : 46), y: join.y + 38 }}
      <text x={W / 2} y={phone ? 22 : 27} text-anchor="middle" class="title">{t('RECOGNISE IN ORDER · JOIN IN ORDER', '按顺序识别 · 按顺序接回文字')}</text>
      <text x={W / 2} y={phone ? 40 : 50} text-anchor="middle" class="subtitle">{t('join = put the text back in recording order', '合并 = 按录音顺序把文字接回来')}</text>
      <text x={left} y={rowA - 26} class="label">{phase >= 4 ? t('PIECE 1 · 0 s → pause · “Good”', '第 1 块 · 0 秒 → 停顿 · “Good”') : t('PIECE 1 · 0 s → pause', '第 1 块 · 0 秒 → 停顿')}</text>
      <text x={phone ? left : left + track} y={rowB - 26} text-anchor={phone ? 'start' : 'end'} class="label">{phase >= 4 ? t('PIECE 2 · pause → 10 s · “morning.”', '第 2 块 · 停顿 → 10 秒 · “morning.”') : t('PIECE 2 · pause → 10 s', '第 2 块 · 停顿 → 10 秒')}</text>
      {#if phase < 2}
      <line x1={cutX} y1={rowA - 30} x2={cutX} y2={rowB + 30} stroke="var(--gen)" stroke-width="2" stroke-dasharray="4 3" />
      <text x={W / 2} y={phone ? 56 : 202} text-anchor="middle" class="detail">{t(`cut inside the ${VOXT_ASR_SPLIT_PAUSE_MS} ms pause · ${pauseStart}–${pauseEnd} s`, `在 ${VOXT_ASR_SPLIT_PAUSE_MS} ms 停顿里切开 · ${pauseStart}–${pauseEnd} 秒`)}</text>
      {/if}
      {#if phase < 1}
        {#each bars.filter((bar) => bar.piece === 1) as bar}
          <line x1={bar.x} y1={rowA - bar.height / 2} x2={bar.x} y2={rowA + bar.height / 2} stroke={bar.quiet ? 'var(--muted)' : 'var(--accent)'} stroke-width={phone ? 2 : 4} stroke-linecap="round" />
        {/each}
      {:else if phase < 4}
        <text in:fade={{ duration: 250 }} x={p1Row.x} y={p1Row.y} text-anchor="middle" class="result"
          style="transform: translate({phase >= 3 ? p1Join.x - p1Row.x : 0}px, {phase >= 3 ? p1Join.y - p1Row.y : 0}px); transition: transform 600ms ease;">“Good”</text>
      {/if}
      {#if phase < 2}
        {#each bars.filter((bar) => bar.piece === 2) as bar}
          <line x1={bar.x} y1={rowB - bar.height / 2} x2={bar.x} y2={rowB + bar.height / 2} stroke={bar.quiet ? 'var(--muted)' : 'var(--accent)'} stroke-width={phone ? 2 : 4} stroke-linecap="round" />
        {/each}
      {:else if phase < 4}
        <text in:fade={{ duration: 250 }} x={p2Row.x} y={p2Row.y} text-anchor="middle" class="result"
          style="transform: translate({phase >= 3 ? p2Join.x - p2Row.x : 0}px, {phase >= 3 ? p2Join.y - p2Row.y : 0}px); transition: transform 600ms ease;">“morning.”</text>
      {/if}
      {#if phase >= 3}
      <rect in:fade={{ duration: 250 }} x={join.x} y={join.y} width={join.w} height={join.h} rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
      {#if phase >= 4}
      <text in:fade={{ duration: 250 }} x={W / 2} y={join.y + 16} text-anchor="middle" class="label amber">{t('JOINED FINAL TEXT · +1 SPACE', '合并后的文字 · 补 1 个空格')}</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y={join.y + 38} text-anchor="middle" class="detail">“Good” + 1 {t('space', '个空格')} + “morning.”</text>
      <text in:fade={{ duration: 250 }} x={W / 2} y={join.y + 60} text-anchor="middle" class="result">“Good morning.”</text>
      {/if}
      {/if}
      <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{VOXT_ASR_JOIN_PIECE_COUNT} {t('pieces', '块')} · {VOXT_ASR_JOIN_INSERTED_SPACES} {t('inserted space', '个补充空格')}</text>
      {:else if step === 5}
      {@const tlX0 = phone ? 35 : 120}
      {@const tlX1 = phone ? 265 : 600}
      {@const tlY = phone ? 104 : 92}
      {@const cardX = phone ? 25 : 120}
      {@const cardW = phone ? 250 : 480}
      {@const cardY = phone ? 150 : 140}
      {@const cardH = phone ? 270 : 230}
      {@const dotT = phase >= 5 ? 3 : phase >= 3 ? 2.1 : phase >= 2 ? 1.1 : phase >= 1 ? 0.1 : 0}
      {@const shownText = phase >= 3 ? draftText[2] : phase >= 2 ? draftText[1] : phase >= 1 ? draftText[0] : ''}
      <text x={W / 2} y="27" text-anchor="middle" class="title">{t('LOCAL OMNI · PREVIEW, THEN FINAL', '本机 Omni · 先预览，再最终识别')}</text>
      <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('Qwen3-ASR reads in 8 s windows · LiveResult off', 'Qwen3-ASR 按 8 秒一段听 · LiveResult 关闭')}</text>

      <text x={tlX0} y={tlY - 12} class="detail">0 s</text>
      <text x={tlX1} y={tlY - 12} text-anchor="end" class="detail amber">3 s · {t('STOP', '停止')}</text>
      <line x1={tlX0} y1={tlY} x2={tlX1} y2={tlY} stroke="var(--line)" />
      <line in:fade={{ duration: 200 }} x1={tlX1} y1={tlY - 8} x2={tlX1} y2={tlY + 8} stroke="var(--gen)" stroke-width="2" />
      {#each [0.1, 1.1, 2.1] as tickTime}
        <line x1={tlX0 + (tlX1 - tlX0) * tickTime / 3} y1={tlY - 6} x2={tlX0 + (tlX1 - tlX0) * tickTime / 3} y2={tlY + 6} stroke="var(--muted)" stroke-width="1.5" />
      {/each}
      <circle cx={tlX0 + (tlX1 - tlX0) * dotT / 3} cy={tlY} r="5" fill="var(--accent)" />
      {#if phase >= 6}
      <line in:fade={{ duration: 250 }} x1={tlX0} y1={tlY} x2={tlX1} y2={tlY} stroke="var(--gen)" stroke-width="4" />
      <text in:fade={{ duration: 250 }} x={tlX0} y={tlY + 24} class="detail amber">{t('the 3 s audio is decoded again', '3 秒声音重新解码')}</text>
      {/if}

      <rect x={cardX} y={cardY} width={cardW} height={cardH} rx="12" fill="var(--bg)" stroke={phase >= 5 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 5 ? 2 : 1.5} />
      <text x={W / 2} y={cardY + 26} text-anchor="middle" class={phase >= 6 ? 'label amber' : 'label'}>{phase >= 7 ? t('FINAL · PREVIEW GUESS CHECKED', '最终识别 · 猜测已核对') : phase >= 6 ? t('FINAL · PREVIEW TEXT AS A GUESS', '最终识别 · 预览文字当猜测') : phase >= 5 ? t('FINAL · ONE PASS OVER 3 s', '最终识别 · 重听完整 3 秒') : t('LIVE TEXT BOX · THE SAME BOX', '实时文字框 · 一直是同一个')}</text>
      <text x={W / 2} y={cardY + 52} text-anchor="middle" class="detail">{phase >= 5 ? t(`LiveResult off · stop at ${VOXT_ASR_FILE_SECONDS} s`, `LiveResult 关闭 · ${VOXT_ASR_FILE_SECONDS} 秒处停止`) : phase >= 4 ? t('about every 1 second · the draft can change', '约每 1 秒更新 · 草稿可以变化') : phase >= 3 ? `+${VOXT_OMNI_PREVIEW_TIMES_MS[2] / 1000} s · ${t('PREVIEW 3', '预览 3')}` : phase >= 2 ? `+${VOXT_OMNI_PREVIEW_TIMES_MS[1] / 1000} s · ${t('PREVIEW 2', '预览 2')}` : phase >= 1 ? `+${VOXT_OMNI_PREVIEW_TIMES_MS[0] / 1000} s · ${t('PREVIEW 1', '预览 1')}` : t(`first decode after about ${VOXT_OMNI_FIRST_DECODE_MS} ms`, `约 ${VOXT_OMNI_FIRST_DECODE_MS} ms 后开始第一次解码`)}</text>
      {#if phase >= 1}
      <text in:fade={{ duration: 250 }} x={W / 2} y={cardY + (phone ? 130 : 120)} text-anchor="middle" class="result">“{phase >= 5 ? 'Good morning.' : shownText}”</text>
      {/if}
      <text x={W / 2} y={cardY + (phone ? 168 : 158)} text-anchor="middle" class="detail" class:muted={phase < 5}>{phase >= 6 ? t('the preview text is only a guess', '预览文字只是一份猜测') : phase >= 5 ? t('the whole 3 seconds is recognised again', '重新识别完整 3 秒') : phase >= 1 ? t('each preview replaces the text in this box', '每份预览都在这个框里替换上一份') : t('waiting for the first preview', '等待第一份预览')}</text>
      {#if phase >= 6}
      <text in:fade={{ duration: 250 }} x={W / 2} y={cardY + (phone ? 194 : 184)} text-anchor="middle" class="detail amber">{t('3 s < one 8 s window · audio decoded', '3 秒不足 8 秒一段 · 声音仍要解码')}</text>
      {/if}
      {#if phase >= 5}
      <line in:fade={{ duration: 250 }} x1={tlX0} y1={cardY + cardH + 16} x2={tlX1} y2={cardY + cardH + 16} stroke={phase >= 7 ? 'var(--accent)' : 'var(--gen)'} stroke-width="2" />
      <text in:fade={{ duration: 250 }} x={W / 2} y={cardY + cardH + 34} text-anchor="middle" class={phase >= 7 ? 'label reuse' : 'label amber'}>{phase >= 7 ? t(`GUESS+REUSE 2–38 s · ${VOXT_PERF_4589_FINAL_NONE_BEFORE_MS}→${VOXT_PERF_4589_FINAL_NONE_AFTER_MS} ms #4589`, `猜测+复用 2–38 秒 · ${VOXT_PERF_4589_FINAL_NONE_BEFORE_MS}→${VOXT_PERF_4589_FINAL_NONE_AFTER_MS} 毫秒 #4589`) : t('THIS 3 s CLIP · NO WINDOW TO REUSE', '这个 3 秒 · 没有整段可复用')}</text>
      {/if}
      <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{phone ? t('#4589 M4 1.7B 8b+DFlash, no dict, 93 clips', '公开 #4589 M4 1.7B 8b+DFlash、无词典、93 段') : t('#4589 · M4 MacBook Air, Qwen3-ASR 1.7B 8-bit + DFlash, 93 clips, no dictionary, guess+reuse', '公开 #4589：M4 MacBook Air、Qwen3-ASR 1.7B 8-bit + DFlash、93 段、无词典、猜测+复用')}</text>
      {:else if step === 6}
      {@const phaseLine = guessPhaseText(phase, phone)}
      {@const acceptedNow = phase >= 3 ? VOXT_ASR_GUESS_ACCEPTED_COUNT : phase >= 2 ? 1 : 0}
      <text x={W / 2} y={phone ? 15 : 26} text-anchor="middle" class="title">{t('GUESSED TOKENS · ONE PASS CHECKS THEM', '猜测的 token · 一次前向核对')}</text>
      <text x={W / 2} y={phone ? 30 : 48} text-anchor="middle" class="subtitle">{phone ? t('target = Final model · guess = token to check', 'target = 写 Final 的模型 · 猜测 = 待核对字') : t('target = the model that writes Final text · guess = a token it checks first', 'target = 写最终文字的模型 · 猜测 = 先交给它核对的一个 token')}</text>
      <text x={W / 2} y={phone ? 45 : 66} text-anchor="middle" class={phone ? 'tiny' : 'detail'}>{phone ? t('1 word = 1 token · without DFlash', '1 个词 = 1 个 token · 不用 DFlash') : t('constructed example · without DFlash · 1 word = 1 token', '构造例 · 不用 DFlash · 本例 1 个词 = 1 个 token')}</text>
      {#if phone}
      <text x={W / 2} y="58" text-anchor="middle" class="tiny">{t('DFlash = separate helper model proposing token blocks', 'DFlash 是另一个辅助模型，提出 token 块')}</text>
      <text x={W / 2} y="71" text-anchor="middle" class="tiny">{t('not the streaming preview draft', '不是流式预览草稿')}</text>
      {:else}
      <text x={W / 2} y="82" text-anchor="middle" class="detail">{t('DFlash = separate helper model that proposes token blocks, not the streaming preview draft', 'DFlash 是另一个辅助模型，提出 token 块，不是流式预览草稿')}</text>
      {/if}
      <text x={W / 2} y={phone ? 85 : 182} text-anchor="middle" class="cut">{t(phaseLine.en, phaseLine.zh)}</text>

      {#if phone}
      <rect data-guess-prompt="1" x="10" y="89" width="54" height="32" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" />
      <text x="37" y="108" text-anchor="middle" class="detail">{t('PROMPT', 'PROMPT')}</text>
      {:else}
      <rect data-guess-prompt="1" x="34" y="108" width="118" height="54" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="1.5" />
      <text x="93" y="130" text-anchor="middle" class="label">{t('PROMPT', 'PROMPT')}</text>
      <text x="93" y="148" text-anchor="middle" class="detail">{t('from earlier text', '前面的文字')}</text>
      {/if}

      {#each guessTokens as g, i}
        {@const committed = i < acceptedNow}
        {@const missed = phase >= 4 && i === VOXT_ASR_GUESS_ACCEPTED_COUNT}
        {@const dropped = phase >= 5 && i >= VOXT_ASR_GUESS_ACCEPTED_COUNT}
        {#if !phone}<text x={guessX(i, phone) + guessW(phone) / 2} y="100" text-anchor="middle" class="detail">{t(`GUESS ${i + 1}`, `猜测 ${i + 1}`)}</text>{/if}
        <rect data-guess={i + 1} data-guess-state={dropped ? 'dropped' : committed ? 'kept' : missed ? 'miss' : 'pending'} x={guessX(i, phone)} y={phone ? 89 : 108} width={guessW(phone)} height={phone ? 32 : 54} rx={phone ? 7 : 9} fill={committed ? 'var(--gen-soft)' : dropped ? 'var(--bg)' : missed ? 'var(--eos-soft)' : 'var(--accent-soft)'} stroke={dropped || missed ? 'var(--eos)' : committed ? 'var(--gen)' : 'var(--accent)'} stroke-width={committed || missed ? 2 : 1.5} stroke-dasharray={dropped ? '4 3' : ''} />
        {#if phone}<text x={guessX(i, phone) + guessW(phone) / 2} y="100" text-anchor="middle" class="tiny muted">{t(`G${i + 1}`, `猜${i + 1}`)}</text>{/if}
        <text data-guess-token={i + 1} x={guessX(i, phone) + guessW(phone) / 2} y={phone ? 116 : 144} text-anchor="middle" class={`tok${dropped ? ' struck' : ''}`}>{g}</text>
      {/each}

      {#each guessPicks as pick, i}
        {@const state = phase >= 2 + i ? (i < VOXT_ASR_GUESS_ACCEPTED_COUNT ? 'match' : 'miss') : 'pending'}
        {@const active = (phase === 2 && i === 0) || (phase === 3 && i === 1) || (phase === 4 && i === 2)}
        <rect data-check={i + 1} data-check-state={state} x={guessX(i, phone)} y={phone ? 125 : 194} width={guessW(phone)} height={phone ? 56 : 98} rx={phone ? 7 : 10} fill={state === 'miss' ? 'var(--eos-soft)' : state === 'match' ? 'var(--gen-soft)' : active ? 'var(--accent-soft)' : 'var(--bg)'} stroke={state === 'miss' ? 'var(--eos)' : state === 'match' ? 'var(--gen)' : active ? 'var(--accent)' : 'var(--line)'} stroke-width={active || state !== 'pending' ? 2 : 1} />
        <text x={guessX(i, phone) + guessW(phone) / 2} y={phone ? 138 : 214} text-anchor="middle" class="detail muted">{phone ? (i === 0 ? t('prompt →', 'prompt 后') : t(`guess ${i} →`, `猜 ${i} 后`)) : (i === 0 ? t('after prompt', 'prompt 之后') : t(`after guess ${i}`, `猜 ${i} 之后`))}</text>
        <text data-pick={i + 1} x={guessX(i, phone) + guessW(phone) / 2} y={phone ? 156 : 242} text-anchor="middle" class={`tok${phase < 1 ? ' muted' : ' amber'}`}>{phase >= 1 ? pick : '?'}</text>
        <text data-compare={i + 1} x={guessX(i, phone) + guessW(phone) / 2} y={phone ? 173 : 272} text-anchor="middle" class={`${phone ? 'tiny' : 'detail'}${state === 'miss' ? ' miss' : state === 'match' ? ' amber' : ' muted'}`}>{state === 'pending' ? (phone ? t('later', '稍后') : t('compare later', '稍后比较')) : state === 'match' ? (phone ? t('same ✓', '一样 ✓') : `${pick} = ${guessTokens[i]} ✓`) : (phone ? t('first miss ✗', '第一个错 ✗') : `${pick} ≠ ${guessTokens[i]} ✗ first miss`)}</text>
      {/each}

      {#if phone}
      <rect data-result="accepted" x="10" y="187" width="88" height="78" rx="8" fill="var(--bg)" stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase === 2 || phase === 3 ? 2 : 1.2} />
      <text x="16" y="200" class="tiny muted">accepted_count</text>
      <text data-accepted={acceptedNow} x="16" y="219" class="formula">= {acceptedNow}</text>
      <text x="16" y="235" class="tiny">{phase >= 3 ? 'Good, morning' : phase === 2 ? 'Good' : t('not checked', '还没核对')}</text>
      <text x="16" y="250" class="tiny">{phase >= 5 ? t('kept ✓', '留下 ✓') : phase === 4 ? t('stop at miss', '停在错处') : phase >= 2 ? t('committed ✓', '已提交 ✓') : ''}</text>

      <rect data-result="trim" x="102" y="187" width="88" height="78" rx="8" fill={phase >= 5 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 5 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase === 5 ? 2 : 1.2} />
      <text x="108" y="200" class="tiny muted">trim</text>
      <text data-trim={phase >= 5 ? `3-2=${VOXT_ASR_GUESS_TRIM_COUNT}` : ''} x="108" y="219" class={phase >= 5 ? 'formula' : 'tiny muted'}>{phase >= 5 ? `${VOXT_ASR_GUESS_COUNT} − ${VOXT_ASR_GUESS_ACCEPTED_COUNT} = ${VOXT_ASR_GUESS_TRIM_COUNT}` : t('wait for miss', '先等第一个错')}</text>
      <text x="108" y="235" class="tiny">{phase >= 5 ? t('slot cut', '截掉 1 格') : ''}</text>
      <text x="108" y="250" class="tiny">{phase >= 5 ? t('drop .', '丢掉 .') : ''}</text>

      <rect data-result="next" x="194" y="187" width="96" height="78" rx="8" fill={phase >= 6 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 6 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase === 6 ? 2 : 1.2} />
      <text x="200" y="200" class="tiny muted">{t('NEXT TOKEN', 'NEXT TOKEN')}</text>
      <text data-next={phase >= 6 ? guessPicks[2] : ''} x="200" y={phase >= 6 ? '222' : '220'} class={phase >= 6 ? 'result amber' : 'tok muted'}>{phase >= 6 ? guessPicks[2] : '?'}</text>
      <text x="200" y="238" class="tiny">{t('without DFlash', '不用 DFlash')}</text>
      <text x="200" y="252" class="tiny">{phase >= 6 ? t('plain decode', '继续解码') : t('after trim', '截尾之后')}</text>

      <rect x="10" y="268" width="9" height="9" rx="2" fill="var(--accent)" />
      <text x="23" y="276" class="tiny">{t('guess', '猜测')}</text>
      <rect x="64" y="268" width="9" height="9" rx="2" fill="var(--gen)" />
      <text x="77" y="276" class="tiny">{t('target', 'target')}</text>
      <rect x="120" y="268" width="9" height="9" rx="2" fill="var(--eos)" />
      <text x="133" y="276" class="tiny">{t('first miss', '第一个错')}</text>
      {:else}
      <rect data-result="accepted" x="34" y="308" width="196" height="112" rx="11" fill="var(--bg)" stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase === 2 || phase === 3 ? 2 : 1.5} />
      <text x="48" y="330" class="label">ACCEPTED_COUNT</text>
      <text x="48" y="346" class="detail muted">{t('matched from the start', '从开头连续对上几个')}</text>
      <text data-accepted={acceptedNow} x="48" y="370" class="formula">accepted_count = {acceptedNow}</text>
      <text x="48" y="388" class="detail">{phase >= 5 ? t(`${acceptedNow} kept: Good, morning`, `留 ${acceptedNow} 个：Good, morning`) : phase >= 2 ? t(`committed: ${phase === 2 ? 'Good' : 'Good, morning'}`, `已提交：${phase === 2 ? 'Good' : 'Good, morning'}`) : t('nothing checked yet', '还没开始核对')}</text>
      <text x="48" y="404" class="detail">{phase === 4 ? t('stop at miss', '停在错处') : ''}</text>

      <rect data-result="trim" x="246" y="308" width="196" height="112" rx="11" fill={phase >= 5 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 5 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase === 5 ? 2 : 1.5} />
      <text x="260" y="330" class="label">TRIM</text>
      <text x="260" y="346" class="detail muted">{t('drop unmatched suffix', '丢掉对不上的后缀')}</text>
      <text data-trim={phase >= 5 ? `3-2=${VOXT_ASR_GUESS_TRIM_COUNT}` : ''} x="260" y="370" class={phase >= 5 ? 'formula' : 'detail muted'}>{phase >= 5 ? t(`${VOXT_ASR_GUESS_COUNT} − ${VOXT_ASR_GUESS_ACCEPTED_COUNT} = ${VOXT_ASR_GUESS_TRIM_COUNT} slot cut`, `截掉 ${VOXT_ASR_GUESS_COUNT} − ${VOXT_ASR_GUESS_ACCEPTED_COUNT} = ${VOXT_ASR_GUESS_TRIM_COUNT} 格`) : t('wait for the first miss', '先等第一个错')}</text>
      <text x="260" y="388" class={phase >= 5 ? 'detail' : 'detail muted'}>{phase >= 5 ? t('drop . · saved: prompt + 2', '丢掉 . · 留下：prompt + 2 个') : t('cut only after the miss', '只截错字后面的猜测')}</text>

      <rect data-result="next" x="458" y="308" width="228" height="112" rx="11" fill={phase >= 6 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 6 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase === 6 ? 2 : 1.5} />
      <text x="472" y="330" class="label">{t('NEXT TOKEN · WITHOUT DFLASH', 'NEXT TOKEN · 不用 DFlash')}</text>
      <text x="472" y="346" class="detail muted">{t('target pick at accepted_count', 'accepted_count 处的 target 选择')}</text>
      <text data-next={phase >= 6 ? guessPicks[2] : ''} x="472" y="370" class={phase >= 6 ? 'formula amber' : 'detail muted'}>{phase >= 6 ? t(`next token = ${guessPicks[2]}`, `下一个 token = ${guessPicks[2]}`) : '?'}</text>
      <text x="472" y="388" class={phase >= 6 ? 'detail' : 'detail muted'}>{phase >= 6 ? t('without DFlash: plain decoding continues', '不用 DFlash：继续普通解码') : t('taken after the trim', '截尾之后再取')}</text>

      <rect x="142" y="430" width="10" height="10" rx="2" fill="var(--accent)" />
      <text x="158" y="438" class="detail">{t('prompt + guessed tokens', 'prompt + 猜测的 token')}</text>
      <rect x="300" y="430" width="10" height="10" rx="2" fill="var(--gen)" />
      <text x="316" y="438" class="detail">{t("target's own pick", 'target 自己的选择')}</text>
      <rect x="452" y="430" width="10" height="10" rx="2" fill="var(--eos)" />
      <text x="468" y="438" class="detail">{t('first miss / dropped', '第一个错 / 丢掉')}</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('without DFlash · qwen3_asr_transcriber.cpp:370-397', '不用 DFlash · qwen3_asr_transcriber.cpp:370-397') : t('Constructed 3-token example · without DFlash: qwen3_asr_transcriber.cpp:370-397 · DFlash prompt pass: dflash_draft.cpp:246-284', '构造的 3 个猜测例子 · 不用 DFlash：qwen3_asr_transcriber.cpp:370-397 · DFlash prompt pass：dflash_draft.cpp:246-284')}</text>
      {:else if step === 7}
      <text x={W / 2} y={phone ? 24 : 27} text-anchor="middle" class="title">{t('FINAL FAILS · KEEP THE PREVIEW', 'Final 失败 · 留住预览')}</text>
      <text x={W / 2} y={phone ? 46 : 50} text-anchor="middle" class="subtitle">{t('the same 3-second recording · this Final fails', '同一段 3 秒录音 · 这次 Final 失败')}</text>
      <rect x={phone ? 25 : 120} y={phone ? 80 : 95} width={phone ? 250 : 480} height={phone ? 250 : 200} rx="12" fill="var(--bg)" stroke={phase >= 2 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase >= 2 ? 2 : 1.5} />
      <text x={W / 2} y={phone ? 110 : 126} text-anchor="middle" class={phase >= 2 ? 'label' : 'label muted'}>{phase >= 3 ? t('PREVIEW KEPT · FINAL FAILED', '预览已留 · Final 失败') : phase >= 2 ? t('FINAL FAILED · KEEP THE PREVIEW', 'Final 失败 · 留住预览') : phase >= 1 ? t('FINAL PASS · ERROR', 'Final 这一步出错') : t('RECORDING STOPPED · PREVIEW HELD', '录音已停 · 预览还在')}</text>
      <text x={W / 2} y={phone ? 168 : 180} text-anchor="middle" class="result">“Good morning”</text>
      {#if phase >= 1}
        <text in:fade={{ duration: 250 }} x={phone ? W / 2 : 590} y={phone ? 300 : 112} text-anchor={phone ? 'middle' : 'end'} class="detail">{t('final error', 'Final 出错')}</text>
      {/if}
      <text x={W / 2} y={phone ? 210 : 214} text-anchor="middle" class="detail">{phase >= 3 ? t('the kept text goes on to cleanup', '留下的文字继续交给整理') : phase >= 2 ? t('the preview is kept, not dropped', '预览被留下，没有丢') : phase >= 1 ? t('the stop started a Final pass', '停止后开始一次 Final') : t('the last preview from the recording', '录音留下的最后一份预览')}</text>
      {#if phase >= 2}
        <rect in:fade={{ duration: 250 }} x={W / 2 - 52} y={phone ? 232 : 232} width="104" height="24" rx="12" fill="var(--bg)" stroke="var(--fg)" />
        <text in:fade={{ duration: 250 }} x={W / 2} y={phone ? 249 : 249} text-anchor="middle" class="detail">{t('WARNING', '警告')}</text>
      {/if}
      {#if phase >= 3}
        <text in:fade={{ duration: 250 }} x={W / 2} y={phone ? 380 : 340} text-anchor="middle" class="cut">{t('KEPT WITH A WARNING · NOT A SILENT SUCCESS', '带警告保留 · 不是悄悄成功')}</text>
      {/if}
      <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('After the stop only; a break during recording still fails.', '只限停止后；录音途中出错仍直接失败。')}</text>
      {:else if step === 8}
      <text x={W / 2} y="27" text-anchor="middle" class="title">{t('THE ASR ROUTE HANDS OVER RAW TEXT', '识别路线交出原话')}</text>
      <text x={W / 2} y="50" text-anchor="middle" class="subtitle">{t('raw text = recognised words before cleanup', '原话 = 识别出来、尚未由语言模型整理的文字')}</text>
      <text data-step8="new-run" x={W / 2} y="74" text-anchor="middle" class="detail amber">{t('NEW CONSTRUCTED RUN · FINAL SUCCEEDED', '新的构造例 · Final 成功')}</text>
      <g in:fade={{ duration: 250 }}>
      <rect x={phone ? 35 : 55} y="90" width={phone ? 230 : 260} height="130" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 150 : 185} y="120" text-anchor="middle" class="label amber">{t('ONE RECOGNITION RESULT', '一份识别结果')}</text>
      <text x={phone ? 150 : 185} y="158" text-anchor="middle" class="result">“Good morning.”</text>
      <text x={phone ? 150 : 185} y="190" text-anchor="middle" class="detail">{t('raw text · not polished here', '原话 · 本章尚未润色')}</text>
      </g>
      {#if phase >= 1}
      <line in:fade={{ duration: 250 }} x1={phone ? 150 : 320} y1={phone ? 225 : 155} x2={phone ? 150 : 385} y2={phone ? 260 : 155} stroke="var(--muted)" stroke-width="2" marker-end="url(#asr-route-arrow)" />
      <g in:fade={{ duration: 250 }}>
      <rect x={phone ? 35 : 395} y={phone ? 270 : 90} width={phone ? 230 : 270} height={phone ? 145 : 180} rx="11" fill="var(--bg)" stroke="var(--accent)" stroke-dasharray="5 4" />
      <text x={phone ? 150 : 530} y={phone ? 299 : 120} text-anchor="middle" class="label">{t('NEXT CHAPTER · LANGUAGE MODEL', '下一章 · 语言模型')}</text>
      <text x={phone ? 150 : 530} y={phone ? 327 : 151} text-anchor="middle" class="detail">{t('a model that organises the wording', '负责整理文字的模型')}</text>
      {#if phase >= 2}
      <text in:fade={{ duration: 250 }} x={phone ? 150 : 530} y={phone ? 361 : 190} text-anchor="middle" class="cut">{t('WHAT ELSE DOES IT RECEIVE?', '它还收到什么？')}</text>
      <text in:fade={{ duration: 250 }} x={phone ? 150 : 530} y={phone ? 392 : 225} text-anchor="middle" class="cut">{t('WHERE DOES ITS API KEY LIVE?', '它的 API key 放在哪里？')}</text>
      {#if !phone}<text in:fade={{ duration: 250 }} x="530" y="250" text-anchor="middle" class="detail">endpoint · model · key</text>{/if}
      {/if}
      </g>
      {/if}
      {#if phase >= 3}
      <text in:fade={{ duration: 250 }} x={W / 2} y={H - 32} text-anchor="middle" class="cut">{VOXT_ASR_RAW_RESULT_COUNT} {t('RAW TEXT RESULT · RECOGNITION IS DONE', '份原话 · 识别阶段到此完成')}</text>
      {/if}
      <text x={W / 2} y={H - 14} text-anchor="middle" class="footnote">{t('Cleanup and delivery are later chapters.', '文字整理和交付留到后面章节。')}</text>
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
  .formula { font-family: var(--mono); font-size: 13px; font-weight: 650; fill: var(--fg); }
  .result { font-size: 20px; font-weight: 650; fill: var(--fg); }
  .struck { fill: var(--muted); }
  .tok { font-family: var(--mono); font-size: 16px; font-weight: 650; fill: var(--fg); }
  .miss { fill: var(--eos); font-weight: 650; }
  .tiny { font-size: 10.5px; fill: var(--fg); }
  .amber { fill: var(--gen); }
  .reuse { fill: var(--accent); }
  .picked { fill: var(--accent); font-weight: 650; }
  .muted { fill: var(--muted); }
  .footnote { font-size: 10.5px; }
  @media (max-width: 600px) {
    .title { font-size: 13px; }
    .tok { font-size: 12.5px; }
    .subtitle, .label, .detail, .cut, .formula, .footnote { font-size: 11px; }
  }
</style>
