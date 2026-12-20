<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    MRT3_REUSE_RESERVED_ROWS, MRT3_REUSE_STATE_ROWS, MRT3_REUSE_ROW_INDEX,
    MRT3_REUSE_A_CALLS, MRT3_REUSE_A_MODEL_FRAMES, MRT3_REUSE_WINDOW_SLOTS,
    MRT3_REUSE_REAL_WINDOW_SLOTS, MRT3_REUSE_B_CALLS, MRT3_REUSE_MASKED_TOKEN,
    MRT3_REUSE_FIRST_DISTANCES, MRT3_REUSE_FIRST_VALID, MRT3_REUSE_OUTPUT_CODEBOOKS,
    MRT3_REUSE_SECOND_DISTANCES, MRT3_REUSE_SECOND_VALID, MRT3_REUSE_B_STREAM_FRAMES,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: `A finishes six calls; <code>finally</code> frees row ${MRT3_REUSE_ROW_INDEX}. Five A K/V window slots remain stored.`,
    captionZh: `A 完成六次调用，<code>finally</code> 释放第 ${MRT3_REUSE_ROW_INDEX} 行。五个 A 的 K/V 窗口格还留着。`,
  }, {
    caption: `B acquires row ${MRT3_REUSE_ROW_INDEX}. Codec and model inputs reset; A's K/V stays stored.`,
    captionZh: `B 获取第 ${MRT3_REUSE_ROW_INDEX} 行。codec 和模型输入重置，A 的 K/V 仍保留。`,
  }, {
    caption: 'B\'s first call primes the encoder. Received becomes 1; model frame stays 0.',
    captionZh: 'B 的第一次调用只准备 encoder。received 变成 1，模型帧号仍为 0。',
  }, {
    caption: 'B0 overwrites slot 0 before attention. The mask hides A1–A4 without deleting them.',
    captionZh: 'B0 先覆盖第 0 格，再做 attention。mask 遮住 A1–A4，但不删除它们。',
  }, {
    caption: 'Each level writes depth K/V, reads its prefix, then replaces its scores and code.',
    captionZh: '每级先写深度 K/V 并读前缀，再替换自己的分数和 code。',
  }, {
    caption: 'B\'s first decode multiplies the new frames by zero. The flag then clears for the next decode.',
    captionZh: '第一次 decode 把新帧乘成零。随后 first 标记清零，供下次 decode 使用。',
  }, {
    caption: 'Frame 1 reads only B0–B1. The next decode is not forced silent, and B keeps its own output.',
    captionZh: '第 1 帧只读 B0–B1。下次 decode 不再强制静音，B 保留自己的输出。',
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  const plain = (html: string) => html.replace(/<[^>]*>/g, '');
  let phone = $state(false);
  let reducedMotion = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });
  onMount(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => (reducedMotion = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });

  const PHASE_COUNTS = [5, 6, 5, 5, 26, 5, 8], PHASE_MS = 900, REST_MS = 2200;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = PHASE_COUNTS[step];
    phase = 0;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { phase = count - 1; return; }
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
  const W = $derived(phone ? 320 : 720);
  const H = $derived(phone ? (step === 0 ? 306 : 330) : 500);
  const slots = Array.from({ length: MRT3_REUSE_WINDOW_SLOTS }, (_, i) => i);
  const slotX = (i: number) => (phone ? 18 + i * 58 : 80 + i * 112);
  const slotW = $derived(phone ? 50 : 96);
  const hostState = $derived(phase === 0 ? 'held' : phase === 1 ? 'closing' : 'removed');
  const maskX = (i: number) => (phone ? 86 + i * 45 : 130 + i * 108);
  const maskW = $derived(phone ? 40 : 90);
  const windowValue = (i: number, p: number) => (p >= 2 && i === 0 ? 'B0' : `A${i}`);
  const depthLevels = Array.from({ length: MRT3_REUSE_OUTPUT_CODEBOOKS }, (_, i) => i);
  const depthX = (i: number) => (phone ? 14 + i * 24.5 : 62 + i * 50);
  const depthW = $derived(phone ? 22 : 46);
  const currentDepthLevel = (p: number) => Math.min(Math.max(Math.floor((p - 1) / 2), 0), MRT3_REUSE_OUTPUT_CODEBOOKS - 1);
  const depthIsB = (i: number, p: number) => p >= 25 || (p >= 1 && i <= currentDepthLevel(p));
  const depthCodeIsB = (i: number, p: number) => p >= 25 || (p >= 2 && (i < currentDepthLevel(p) || (i === currentDepthLevel(p) && p % 2 === 0)));
  const depthIsValid = (i: number, p: number) => p >= 1 && i <= (p >= 25 ? 1 : currentDepthLevel(p));
  const depthCodeBoundary = (p: number) => p >= 25 ? 11 : p >= 2 && p % 2 === 0 ? currentDepthLevel(p) : currentDepthLevel(p) - 1;
  const secondWindowValue = (i: number, p: number) => i === 0 ? 'B0' : p >= 2 && i === 1 ? 'B1' : `A${i}`;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={PHASE_COUNTS[step] - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={plain($lang === 'zh' ? cur.captionZh : cur.caption)}
      data-reuse-row={MRT3_REUSE_ROW_INDEX} data-host-state={step === 0 ? hostState : undefined} data-free-row={step === 0 ? (phase >= 2 ? MRT3_REUSE_ROW_INDEX : 'none') : undefined}
      data-retained-caches={step === 0 ? (phase >= 3 ? MRT3_REUSE_A_MODEL_FRAMES : 'unmarked') : undefined} data-output-independent={step === 0 ? (phase >= 4 ? 'shown' : 'waiting') : undefined}
      data-acquire-state={step === 1 ? (phase >= 1 ? 'acquired' : 'free') : undefined} data-codec-state={step === 1 ? (phase >= 2 ? 'reset' : 'old') : undefined}
      data-model-reset={step === 1 ? (phase >= 3 ? 'done' : 'old') : undefined} data-control-state={step === 1 ? (phase >= 4 ? 'configured' : 'old') : undefined}
      data-retained-state={step === 1 ? (phase >= 5 ? 'confirmed' : 'stored') : undefined} data-b-output={step === 1 ? 'allocated' : undefined}
      data-primer-encode={step === 2 ? (phase >= 1 ? 'ran' : 'waiting') : undefined} data-primer-gates={step === 2 ? (phase >= 2 ? 'skipped' : 'waiting') : undefined}
      data-primer-output={step === 2 ? (phase >= 3 ? 'zero' : 'waiting') : undefined} data-primer-counters={step === 2 ? (phase >= 4 ? 'received1-frame0' : 'waiting') : undefined}
      data-encode-first={step === 2 ? (phase >= 1 ? 0 : 1) : undefined} data-decode-first={step === 2 ? 1 : undefined}
      data-window-distances={step === 3 ? (phase >= 1 ? MRT3_REUSE_FIRST_DISTANCES.join(',') : 'waiting') : undefined}
      data-window-write={step === 3 ? (phase >= 2 ? 'B0-slot0' : 'waiting') : undefined}
      data-window-valid={step === 3 ? (phase >= 3 ? MRT3_REUSE_FIRST_VALID.join(',') : 'waiting') : undefined}
      data-window-readable={step === 3 ? (phase >= 4 ? 'B0-only' : 'waiting') : undefined}
      data-depth-level={step === 4 ? (phase >= 25 ? 'complete' : phase >= 1 ? currentDepthLevel(phase) : 'waiting') : undefined}
      data-depth-valid={step === 4 ? (phase >= 1 ? depthLevels.map((i) => Number(depthIsValid(i, phase))).join(',') : 'waiting') : undefined}
      data-depth-codes={step === 4 ? (phase >= 1 && depthCodeBoundary(phase) >= 0 ? `B-through-${depthCodeBoundary(phase)}` : 'A-through-11') : undefined}
      data-depth-order={step === 4 ? (phase >= 25 ? 'full-chain' : phase >= 1 ? (phase % 2 === 1 ? 'write-attend' : 'logits-sample-code') : 'waiting') : undefined}
      data-depth-next={step === 4 ? (phase >= 25 ? 'first-decode' : 'waiting') : undefined}
      data-first-decode-frames={step === 5 ? (phase >= 1 ? 'w1' : 'waiting') : undefined}
      data-first-decode-output={step === 5 ? (phase >= 2 ? 'zero' : 'waiting') : undefined}
      data-first-decode-flag={step === 5 ? (phase >= 3 ? 'cleared' : 'first') : undefined}
      data-first-decode-counters={step === 5 ? (phase >= 3 ? 'received2-generated1-frame1' : 'waiting') : undefined}
      data-first-decode-next={step === 5 ? (phase >= 4 ? 'frame1' : 'waiting') : undefined}
      data-second-distances={step === 6 ? (phase >= 1 ? MRT3_REUSE_SECOND_DISTANCES.join(',') : 'waiting') : undefined}
      data-second-write={step === 6 ? (phase >= 2 ? 'B1-slot1' : 'waiting') : undefined}
      data-second-valid={step === 6 ? (phase >= 3 ? MRT3_REUSE_SECOND_VALID.join(',') : 'waiting') : undefined}
      data-second-readable={step === 6 ? (phase >= 4 ? 'B0-B1' : 'waiting') : undefined}
      data-second-codes={step === 6 ? (phase >= 5 ? 'replaced-frame1' : 'waiting') : undefined}
      data-second-decode={step === 6 ? (phase >= 6 ? 'not-forced-zero' : 'waiting') : undefined}
      data-second-counters={step === 6 ? (phase >= 6 ? 'received3-generated2-frame2' : 'waiting') : undefined}
      data-second-close={step === 6 ? (phase >= 7 ? 'closed-output-kept' : 'waiting') : undefined}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 238 : 640} y={phone ? 14 : 16} label={t('loops', '循环')} />{/if}
      {#if step === 0}
      <text x={phone ? 14 : 30} y={phone ? 16 : 28} class="title">{t(phone ? 'FREE ROW, KEEP CELLS' : 'CLOSE FREES THE ROW, NOT ITS CELLS', phone ? '释放行，旧格还在' : '关闭释放数据行，不清掉里面的格子')}</text>
      <text x={phone ? 14 : 30} y={phone ? 36 : 56} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 36 : 56} class="small">{t(phone ? 'row = reusable workspace for one request' : 'row = one request\'s reusable workspace', phone ? '行 = 一个请求反复使用的工作区' : 'row = 一个请求可复用的工作区')}</text>
      <text x={phone ? 14 : 30} y={phone ? 56 : 78} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 56 : 78} class="small">{t(phone ? 'K/V = attention numbers · At = frame t' : 'K/V = numbers attention rereads · At = values from frame t', phone ? 'K/V = attention 要读的数 · At = 第 t 帧的数' : 'K/V = attention 重读的数 · At = 第 t 帧算出的数')}</text>

      <text x={phone ? 14 : 30} y={phone ? 72 : 106} class="tag strong">{t(`1 request + ${MRT3_REUSE_RESERVED_ROWS} reserved = ${MRT3_REUSE_STATE_ROWS} rows`, `1 个请求行 + ${MRT3_REUSE_RESERVED_ROWS} 个保留行 = ${MRT3_REUSE_STATE_ROWS} 行`)}</text>
      {#each Array.from({ length: MRT3_REUSE_STATE_ROWS }, (_, i) => i) as i (i)}
        <g data-reuse-object={i === MRT3_REUSE_ROW_INDEX ? 'row-4' : `reserved-${i}`} data-state={i === MRT3_REUSE_ROW_INDEX ? (phase >= 2 ? 'free' : 'held') : 'reserved'}>
          <rect x={phone ? 14 + i * 58 : 30 + i * 88} y={phone ? 80 : 116} width={phone ? 50 : 76} height={phone ? 28 : 40} rx="5"
            fill={i === MRT3_REUSE_ROW_INDEX && phase < 2 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={i === MRT3_REUSE_ROW_INDEX && phase < 2 ? 'var(--gen)' : 'var(--line)'} />
          <text x={phone ? 39 + i * 58 : 68 + i * 88} y={phone ? 99 : 142} text-anchor="middle" class="tag strong">{i === MRT3_REUSE_ROW_INDEX ? (phase >= 2 ? (phone ? `4 · free` : `row ${i} · free`) : `A · row ${i}`) : i}</text>
        </g>
      {/each}

      <g data-reuse-object="host" data-state={hostState}>
        <rect x={phone ? 14 : 30} y={phone ? 118 : 182} width={phone ? 292 : 660} height={phone ? 50 : 62} rx="6" fill="var(--bg)"
          stroke={phase === 1 ? 'var(--gen)' : 'var(--line)'} stroke-dasharray={phase >= 1 ? '5 3' : undefined} />
        <text x={phone ? 24 : 44} y={phone ? 138 : 206} class="small strong">{phase < 2
          ? t('A host record = “A uses row 4”', 'A 的主机记录 =「A 正在用第 4 行」')
          : t('host record removed · this is not a reset', '主机记录已删除 · 这不是重置')}</text>
        <text x={phone ? 24 : 44} y={phone ? 158 : 228} class="tag">{phase === 0
          ? t(phone ? `6 received · 5 generated · 1 warm-up + 5 model` : `received=${MRT3_REUSE_A_CALLS} · generated=${MRT3_REUSE_A_MODEL_FRAMES} · 6 calls = 1 primer (warm-up) + 5 model frames`, phone ? `收到 6 · 生成 5 · 1 准备 + 5 模型` : `received=${MRT3_REUSE_A_CALLS} · generated=${MRT3_REUSE_A_MODEL_FRAMES} · 6 次调用 = 1 次 primer（准备）+ 5 次模型帧`)
          : t(phone ? 'finally → close_row(4) → free for B' : 'finally → close_row(4) → free list = rows another request can take', phone ? 'finally → close_row(4) → B 可用' : 'finally → close_row(4) → 空闲列表 = 其他请求可取的行')}</text>
      </g>

      <rect x={phone ? 14 : 30} y={phone ? 174 : 260} width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 30 : 46} y={phone ? 186 : 272} class="small strong">{t(phone ? 'orange = A K/V · five window slots remain' : 'orange = A\'s stored K/V · five window slots remain', phone ? '橙色 = A 的 K/V · 五个窗口格还在' : '橙色 = A 的实存 K/V · 五个窗口格仍然保留')}</text>
      {#each slots as i (i)}
        <g data-reuse-object={`cache-${i}`} data-state="retained">
          <rect x={slotX(i)} y={phone ? 196 : 282} width={slotW} height={phone ? 34 : 48} rx="5" fill="var(--gen-soft)"
            stroke="var(--gen)" stroke-width={phase === 3 ? 2.5 : 1} />
          <text x={slotX(i) + slotW / 2} y={phone ? 218 : 312} text-anchor="middle" class="tag strong">A{i}</text>
        </g>
      {/each}

      {#if phase >= 4}
        <g data-reuse-object="output" data-state="independent">
          <rect x={phone ? 14 : 30} y={phone ? 234 : 382} width={phone ? 292 : 660} height={phone ? 32 : 50} rx="6" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 24 : 44} y={phone ? 246 : 404} class="small strong">{t('A.raw: 6 frames · A.raw[1:] → 5 frames', 'A.raw：6 帧 · A.raw[1:] → 5 帧')}</text>
          <text x={phone ? 24 : 44} y={phone ? 260 : 422} class="tag">{t(phone ? 'B gets row 4 next: what resets?' : 'B takes row 4 next: which fields reset?', phone ? 'B 接着拿第 4 行：什么重置？' : 'B 接着使用第 4 行：哪些字段会重置？')}</text>
        </g>
      {/if}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? "Ch.23 L's WAV with the caller · new constructed A ≠ L" : "Ch.23 Step 4 returned L's WAV · this A is a new constructed example, not L", phone ? 'Ch.23 的 L 已把 WAV 交给调用方 · 新构造 A 不是 L' : 'Ch.23 第 4 步已把 L 的 WAV 交给调用方 · 这里的 A 是新的构造例，不是 L')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? `tiny 4+1=5 · real 50+1=${MRT3_REUSE_REAL_WINDOW_SLOTS} · not run` : `Constructed: 4 past + 1 current = 5 · real: 50 past + 1 current = ${MRT3_REUSE_REAL_WINDOW_SLOTS} · no model or GPU run`, phone ? `小例 4+1=5 · 真实 50+1=${MRT3_REUSE_REAL_WINDOW_SLOTS} · 未运行` : `构造小例：4 个历史帧 + 1 个当前帧 = 5 · 真实：50 + 1 = ${MRT3_REUSE_REAL_WINDOW_SLOTS} · 未运行模型或 GPU`)}</text>
      {:else if step === 1}
      {#if !phone}
        <text x="30" y="28" class="title">ACQUIRE RESETS SELECTED FIELDS</text>
        <text x="30" y="56" class="pt">·</text>
        <text x="42" y="56" class="small">acquire = take a free row · reset = replace A's inputs for B</text>
        <text x="30" y="78" class="pt">·</text>
        <text x="42" y="78" class="small">codec = sound ↔ codes · -1 = no code supplied</text>
        <rect x="30" y="98" width="660" height="46" rx="6" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
        <text x="44" y="127" class="small strong">{phase >= 1 ? `B acquires row 4 · B.raw stays ${MRT3_REUSE_B_CALLS} zeroed frames` : `B.raw: ${MRT3_REUSE_B_CALLS} zeroed output frames · allocated before open_row`}</text>

        <g data-reuse-object="codec" data-state={phase >= 2 ? 'reset' : 'old'}>
          <rect x="30" y="160" width="320" height="90" rx="6" fill="var(--bg)" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 2 : 1} />
          <text x="44" y="184" class="small strong">CODEC · saved sound work</text>
          <text x="44" y="208" class="tag">{phase >= 2 ? 'buffers: A → 0' : 'buffers: A'}</text>
          <text x="44" y="230" class="tag">{phase >= 2 ? 'first flags: 1 · start fresh' : 'first flags: old values'}</text>
        </g>
        <g data-reuse-object="model-reset" data-state={phase >= 3 ? 'done' : 'old'}>
          <rect x="370" y="160" width="320" height="90" rx="6" fill="var(--bg)" stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 3 ? 2 : 1} />
          <text x="384" y="184" class="small strong">MODEL INPUTS</text>
          <text x="384" y="208" class="tag">{phase >= 3 ? 'frame_index 5→0 · previous_tokens 0' : 'frame_index 5 · old tokens'}</text>
          <text x="384" y="230" class="tag">{phase >= 3 ? `audio_codes ${MRT3_REUSE_MASKED_TOKEN} · forced_codes ${MRT3_REUSE_MASKED_TOKEN}` : 'old audio + forced codes'}</text>
        </g>
        <g data-reuse-object="host-controls" data-state={phase >= 4 ? 'configured' : 'old'}>
          <rect x="30" y="266" width="320" height="90" rx="6" fill="var(--bg)" stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 4 ? 2 : 1} />
          <text x="44" y="290" class="small strong">NEW B RECORD + CONTROLS</text>
          <text x="44" y="314" class="tag">{phase >= 4 ? 'received 0 · generated 0' : 'A host record was removed'}</text>
          <text x="44" y="336" class="tag">{phase >= 4 ? 'configure writes B controls' : 'A controls remain for now'}</text>
        </g>
        <g data-reuse-object="retained" data-state={phase >= 5 ? 'confirmed' : 'stored'}>
          <rect x="370" y="266" width="320" height="90" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" stroke-width={phase === 5 ? 2.5 : 1} />
          <text x="384" y="290" class="small strong">STILL PHYSICALLY A</text>
          <text x="384" y="314" class="tag">A0–A4 K/V window slots</text>
          <text x="384" y="336" class="tag">A4 codes + scores used to choose codes</text>
        </g>
        {#if phase >= 5}
          <rect x="30" y="382" width="660" height="52" rx="6" fill="var(--bg)" stroke="var(--line)" />
          <text x="44" y="404" class="small strong">reset inputs ≠ erase saved values</text>
          <text x="44" y="424" class="tag">B's first call: can A4's old codes leak?</text>
        {/if}
      {:else}
        <text x="14" y="16" class="title">RESET + KEEP</text>
        <text x="14" y="36" class="pt">·</text>
        <text x="26" y="36" class="small">acquire = take a free row</text>
        <text x="14" y="56" class="pt">·</text>
        <text x="26" y="56" class="small">codec = sound ↔ codes · -1 = no code</text>
        <rect x="14" y="70" width="292" height="40" rx="6" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
        <text x="24" y="95" class="small strong">{phase >= 1 ? 'B row 4 · B.raw unchanged' : `B.raw: ${MRT3_REUSE_B_CALLS} zeros · before open_row`}</text>
        <g data-reuse-object="codec" data-state={phase >= 2 ? 'done' : 'old'}>
          <rect x="14" y="114" width="292" height="34" rx="5" fill="var(--bg)" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="127" class="tag strong">{phase >= 2 ? 'codec buffers: 0' : 'codec: A sound work'}</text>
          <text x="24" y="141" class="tag">{phase >= 2 ? 'first flags 1 · fresh' : 'first flags: old'}</text>
        </g>
        <g data-reuse-object="model-reset" data-state={phase >= 3 ? 'done' : 'old'}>
          <rect x="14" y="152" width="292" height="34" rx="5" fill="var(--bg)" stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="165" class="tag strong">{phase >= 3 ? 'frame_index 5→0 · previous_tokens 0' : 'frame_index 5 · previous_tokens A'}</text>
          <text x="24" y="179" class="tag">{phase >= 3 ? 'audio_codes=-1 · forced_codes=-1' : 'audio_codes + forced_codes: old'}</text>
        </g>
        <g data-reuse-object="host-controls" data-state={phase >= 4 ? 'done' : 'old'}>
          <rect x="14" y="190" width="292" height="34" rx="5" fill="var(--bg)" stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="203" class="tag strong">{phase >= 4 ? 'B · received 0 · generated 0' : 'A host removed'}</text>
          <text x="24" y="217" class="tag">{phase >= 4 ? 'configure writes B controls' : 'A model controls stay'}</text>
        </g>
        <g data-reuse-object="retained" data-state={phase >= 5 ? 'confirmed' : 'stored'}>
          <rect x="14" y="228" width="292" height="34" rx="5" fill="var(--gen-soft)" stroke="var(--gen)" stroke-width={phase === 5 ? 2.5 : 1} />
          <text x="24" y="241" class="tag strong">A0–A4 K/V + A4 output codes</text>
          <text x="24" y="255" class="tag">scores used to choose codes stay</text>
        </g>
        {#if phase >= 5}
          <rect x="14" y="266" width="292" height="36" rx="6" fill="var(--bg)" stroke="var(--line)" />
          <text x="24" y="282" class="small strong">reset inputs ≠ erase saved values</text>
          <text x="24" y="298" class="tag">first call: can A4 codes leak?</text>
        {/if}
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed acquire trace · not run' : 'Constructed acquire trace from open_row · no model or GPU run', phone ? '构造获取过程 · 未运行' : '按 open_row 构造获取过程 · 未运行模型或 GPU')}</text>
      {:else if step === 2}
      {#if !phone}
        <text x="30" y="28" class="title">PRIME, DO NOT GENERATE</text>
        <text x="30" y="56" class="pt">·</text>
        <text x="42" y="56" class="small">primer = first warm-up call · B0 = first music input</text>
        <text x="30" y="78" class="pt">·</text>
        <text x="42" y="78" class="small">encode first flag ≠ decode first flag</text>
        <g data-reuse-object="primer-input" data-state={phase >= 1 ? 'encoded' : 'waiting'}>
          <rect x="30" y="104" width="660" height="56" rx="6" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="44" y="128" class="small strong">B0 enters with 3 reserved rows · 1 + 3 = 4 encode rows</text>
          <text x="44" y="150" class="tag">{phase >= 1 ? 'first encode output codes: 0 · encode first flag 1→0' : 'encoder waiting · encode first flag 1'}</text>
        </g>
        <g data-reuse-object="primer-gates" data-state={phase >= 2 ? 'skipped' : 'waiting'}>
          <rect x="30" y="184" width="660" height="62" rx="6" fill="var(--bg)" stroke={phase === 2 ? 'var(--gen)' : 'var(--line)'} />
          <text x="44" y="208" class="small strong">host received = 0 → generating filter is false</text>
          <text x="44" y="230" class="tag">{phase >= 2 ? 'MODEL SKIPPED · DECODE SKIPPED · decode first flag stays 1' : 'model + decode wait · decode first flag 1'}</text>
        </g>
        <g data-reuse-object="primer-output" data-state={phase >= 3 ? 'zero' : 'waiting'}>
          <rect x="30" y="270" width="660" height="56" rx="6" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="44" y="294" class="small strong">{phase >= 3 ? 'B.raw[0] = 0 · engine zero, not decoded audio' : 'B.raw[0] waits'}</text>
          <text x="44" y="316" class="tag">A4 codes stay stored · nothing decodes them</text>
        </g>
        {#if phase >= 4}
          <g data-reuse-object="primer-counters" data-state="received1-frame0">
            <rect x="30" y="350" width="660" height="70" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="44" y="376" class="small strong">AFTER CALL · host received 0→1 · model frame_index 0→0</text>
            <text x="44" y="400" class="tag">{t("next: encode's one-frame lag returns B0 codes · which K/V slot?", '下一步：encode 延迟一帧后返回 B0 的 codes · 写入哪个 K/V 格？')}</text>
          </g>
        {/if}
      {:else}
        <text x="14" y="16" class="title">PRIME ONLY</text>
        <text x="14" y="36" class="pt">·</text>
        <text x="26" y="36" class="small">primer = first warm-up call</text>
        <text x="14" y="56" class="pt">·</text>
        <text x="26" y="56" class="small">encode first ≠ decode first</text>
        <text x="14" y="76" class="pt">·</text>
        <text x="26" y="76" class="small">{t('B0 = first music input', 'B0 = 第一帧音乐输入')}</text>
        <g data-reuse-object="primer-input" data-state={phase >= 1 ? 'encoded' : 'waiting'}>
          <rect x="14" y="92" width="292" height="42" rx="6" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="109" class="tag strong">B0 enters · 1 + 3 = 4 encode rows</text>
          <text x="24" y="126" class="tag">{phase >= 1 ? 'encode output codes 0 · first 1→0' : 'encoder waits · first 1'}</text>
        </g>
        <g data-reuse-object="primer-gates" data-state={phase >= 2 ? 'skipped' : 'waiting'}>
          <rect x="14" y="140" width="292" height="42" rx="6" fill="var(--bg)" stroke={phase === 2 ? 'var(--gen)' : 'var(--line)'} />
          <text x="24" y="157" class="tag strong">received 0 → no generation</text>
          <text x="24" y="174" class="tag">{phase >= 2 ? 'MODEL + DECODE skipped · decode first 1' : 'model + decode wait'}</text>
        </g>
        <g data-reuse-object="primer-output" data-state={phase >= 3 ? 'zero' : 'waiting'}>
          <rect x="14" y="188" width="292" height="40" rx="6" fill={phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x="24" y="205" class="tag strong">{phase >= 3 ? 'B.raw[0] = 0 · engine zero' : 'B.raw[0] waits'}</text>
          <text x="24" y="221" class="tag">no decode · A4 codes stay</text>
        </g>
        {#if phase >= 4}
          <g data-reuse-object="primer-counters" data-state="received1-frame0">
            <rect x="14" y="234" width="292" height="56" rx="6" fill="var(--bg)" stroke="var(--line)" />
            <text x="24" y="253" class="tag strong">received 0→1 · frame_index 0→0</text>
            <text x="24" y="271" class="tag">decode first 1 · model still has A K/V</text>
            <text x="24" y="286" class="tag">{t('next: B0 codes after encode lag · which slot?', '下一步：encode 延迟一帧返回 B0 codes · 写哪格？')}</text>
          </g>
        {/if}
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed primer trace · not run' : 'Constructed primer trace from engine.step · no model or GPU run', phone ? '构造 primer 过程 · 未运行' : '按 engine.step 构造 primer 过程 · 未运行模型或 GPU')}</text>
      {:else if step === 3}
      <defs>
        <pattern id="mask-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="var(--muted)" stroke-width="2" />
        </pattern>
      </defs>
      <text x={phone ? 14 : 30} y={phone ? 16 : 28} class="title">{t(phone ? 'WRITE, THEN MASK' : 'WRITE FIRST, THEN MASK', phone ? '先写入，再遮住' : '先覆盖当前格，再用 mask 挡住旧格')}</text>
      <text x={phone ? 14 : 30} y={phone ? 36 : 56} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 36 : 56} class="small">{t(phone ? 'B0 cell = K/V from B0 music' : 'B0 cell = K/V computed from B\'s first music input', phone ? 'B0 格 = B0 音乐的 K/V' : 'B0 格 = 从 B 的第一帧音乐算出的 K/V')}</text>
      <text x={phone ? 14 : 30} y={phone ? 56 : 78} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 56 : 78} class="small">{t(phone ? 'mask: valid=0 blocks reading' : 'mask = valid=0 blocks a read · stored ≠ readable', phone ? 'mask：valid=0 不可读' : 'mask = valid=0 禁止读取 · 实存不等于可读')}</text>
      <text x={phone ? 14 : 30} y={phone ? 78 : 102} class="tag strong">{t(phone ? 'frame_index=0 · write=0 mod 5=0' : 'frame_index=0 · write slot = 0 mod 5 = 0 · distance=(0−slot) mod 5 · 0−1 wraps to 4', phone ? 'frame_index=0 · 写入=0 mod 5=0' : 'frame_index=0 · 写入格 = 0 mod 5 = 0 · distance=(0−slot) mod 5 · 0−1 回绕为 4')}</text>
      {#if phone}<text x="14" y="96" class="tag strong">{t('distance=(0−slot) mod 5 · 0−1 wraps to 4', 'distance=(0−slot) mod 5 · 0−1 回绕为 4')}</text>{/if}
      <rect x={phone ? 14 : 30} y={phone ? 102 : 114} width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 30 : 46} y={phone ? 112 : 126} class="tag">{t('orange=A · blue=B · hatch=valid 0', '橙色=A · 蓝色=B · 斜线=valid 0')}</text>
      {#each slots as i (i)}
        <text x={maskX(i) + maskW / 2} y={phone ? 124 : 148} text-anchor="middle" class="tag strong">{i}</text>
        <g data-reuse-object={`distance-${i}`} data-state={phase >= 1 ? 'shown' : 'waiting'}>
          <rect x={maskX(i)} y={phone ? 132 : 158} width={maskW} height={phone ? 28 : 32} rx="4" fill="var(--bg)" stroke="var(--line)" />
          <text x={maskX(i) + maskW / 2} y={phone ? 151 : 180} text-anchor="middle" class="tag">{phase >= 1 ? MRT3_REUSE_FIRST_DISTANCES[i] : '·'}</text>
        </g>
        <g data-reuse-object={`physical-${i}`} data-state={phase >= 2 && i === 0 ? 'overwritten' : 'stored'}>
          <rect x={maskX(i)} y={phone ? 170 : 206} width={maskW} height={phone ? 34 : 44} rx="4" fill={phase >= 2 && i === 0 ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={phase >= 2 && i === 0 ? 'var(--accent)' : 'var(--gen)'} stroke-width={phase === 2 && i === 0 ? 2.5 : 1} />
          <text x={maskX(i) + maskW / 2} y={phone ? 192 : 234} text-anchor="middle" class="tag strong">{windowValue(i, phase)}</text>
        </g>
        <g data-reuse-object={`valid-${i}`} data-state={phase >= 3 ? (MRT3_REUSE_FIRST_VALID[i] ? 'valid' : 'masked') : 'waiting'}>
          <rect x={maskX(i)} y={phone ? 214 : 266} width={maskW} height={phone ? 28 : 34} rx="4" fill={phase >= 4 && !MRT3_REUSE_FIRST_VALID[i] ? 'url(#mask-hatch)' : 'var(--bg)'} stroke={phase >= 3 && !MRT3_REUSE_FIRST_VALID[i] ? 'var(--muted)' : 'var(--line)'} stroke-dasharray={phase >= 3 && !MRT3_REUSE_FIRST_VALID[i] ? '3 2' : undefined} />
          <text x={maskX(i) + maskW / 2} y={phone ? 233 : 289} text-anchor="middle" class="tag strong">{phase >= 3 ? MRT3_REUSE_FIRST_VALID[i] : '·'}</text>
        </g>
        <g data-reuse-object={`readable-${i}`} data-state={phase >= 4 ? (i === 0 ? 'read' : 'hidden') : 'waiting'}>
          <rect x={maskX(i)} y={phone ? 252 : 326} width={maskW} height={phone ? 24 : 40} rx="4" fill={phase >= 4 && i === 0 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 && i === 0 ? 'var(--accent)' : 'var(--line)'} />
          <text x={maskX(i) + maskW / 2} y={phone ? 272 : 352} text-anchor="middle" class="tag strong">{phase >= 4 ? (i === 0 ? 'B0' : '—') : '?'}</text>
        </g>
      {/each}
      <text x={phone ? 8 : 30} y={phone ? 151 : 180} class="tag strong">{t('distance', '距离')}</text>
      <text x={phone ? 8 : 30} y={phone ? 192 : 234} class="tag strong">{t('physical', '实存')}</text>
      <text x={phone ? 8 : 30} y={phone ? 233 : 289} class="tag strong">{t('valid', '有效')}</text>
      <text x={phone ? 8 : 30} y={phone ? 272 : 352} class="tag strong">{t('readable', '可读')}</text>
      {#if phase >= 4}
        <text x={W / 2} y={phone ? 288 : 404} text-anchor="middle" class="small strong">{t(phone ? 'read B0 only · A1–A4 stay stored' : 'attention reads B0 only · A1–A4 remain stored but masked', phone ? '只读 B0 · A1–A4 仍实存' : 'attention 只读 B0 · A1–A4 仍实存但被遮住')}</text>
        <text x={W / 2} y={phone ? 306 : 430} text-anchor="middle" class="tag">{t(phone ? "next: 12 levels replace A's old codes + scores?" : "next: how do the 12 code levels replace A's old output codes and scores?", phone ? '下一步：12 级怎样替换 A 的旧 codes 和分数？' : '下一步：12 个 code 级别怎样替换 A 的旧输出 codes 和分数？')}</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed 5-slot window · not run' : 'Constructed 5-slot window · write before attend · no model or GPU run', phone ? '构造 5 格窗口 · 未运行' : '构造 5 格窗口 · 先写后读 · 未运行模型或 GPU')}</text>
      {:else if step === 4}
      <defs>
        <pattern id="depth-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="var(--muted)" stroke-width="2" />
        </pattern>
      </defs>
      <text x={phone ? 14 : 30} y={phone ? 16 : 28} class="title">{t(phone ? '12 LEVELS' : 'WRITE EACH DEPTH LEVEL', phone ? '12 级' : '逐级替换深度状态')}</text>
      <text x={phone ? 14 : 30} y={phone ? 36 : 56} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 36 : 56} class="small">{t('12 levels = 12 code positions, not transformer layers', '12 级 = 12 个 code 位置，不是 transformer 层')}</text>
      <text x={phone ? 14 : 30} y={phone ? 56 : 78} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 56 : 78} class="small">{t('cℓ = chosen B code · Lℓ = scores used to choose it', 'cℓ = 选出的 B code · Lℓ = 用来选它的分数')}</text>

      <text x={phone ? 14 : 30} y={phone ? 70 : 104} class="tag strong">{t('depth K/V · orange=A · blue=B', '深度 K/V · 橙色=A · 蓝色=B')}</text>
      {#each depthLevels as i (i)}
        <g data-reuse-object={`depth-kv-${i}`} data-state={depthIsB(i, phase) ? (phase < 25 && i === currentDepthLevel(phase) ? 'B-current' : 'B-written') : 'A-stored'}>
          <rect x={depthX(i)} y={phone ? 76 : 112} width={depthW} height={phone ? 20 : 30} rx="3"
            fill={depthIsB(i, phase) ? 'var(--accent-soft)' : 'var(--gen-soft)'}
            stroke={phase >= 1 && i === currentDepthLevel(phase) ? 'var(--accent)' : depthIsB(i, phase) ? 'var(--accent)' : 'var(--gen)'}
            stroke-width={phase >= 1 && phase < 25 && i === currentDepthLevel(phase) ? 2.5 : 1} />
          <text x={depthX(i) + depthW / 2} y={phone ? 91 : 133} text-anchor="middle" class="tag strong">{i}</text>
        </g>
      {/each}

      <text x={phone ? 14 : 30} y={phone ? 106 : 156} class="tag strong">{phase >= 25
        ? t('valid example: level 1 · hatch = 0', '有效位示例：第 1 级 · 斜线 = 0')
        : t('valid for current level · hatch = 0', '当前级的有效位 · 斜线 = 0')}</text>
      {#each depthLevels as i (i)}
        <g data-reuse-object={`depth-valid-${i}`} data-state={phase >= 1 ? (depthIsValid(i, phase) ? 'valid' : 'masked') : 'waiting'}>
          <rect x={depthX(i)} y={phone ? 112 : 164} width={depthW} height={phone ? 20 : 26} rx="3"
            fill={phase >= 1 && !depthIsValid(i, phase) ? 'url(#depth-hatch)' : 'var(--bg)'}
            stroke={phase >= 1 && !depthIsValid(i, phase) ? 'var(--muted)' : 'var(--line)'} />
          <text x={depthX(i) + depthW / 2} y={phone ? 127 : 183} text-anchor="middle" class="tag strong">{phase >= 1 ? Number(depthIsValid(i, phase)) : '·'}</text>
        </g>
      {/each}

      <text x={phone ? 14 : 30} y={phone ? 140 : 208} class="tag strong">{t('output code at each level', '每级的输出 code')}</text>
      {#each depthLevels as i (i)}
        <g data-reuse-object={`depth-code-${i}`} data-state={depthCodeIsB(i, phase) ? 'B-code' : 'A-code'}>
          <rect x={depthX(i)} y={phone ? 146 : 216} width={depthW} height={phone ? 20 : 30} rx="3"
            fill={depthCodeIsB(i, phase) ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={depthCodeIsB(i, phase) ? 'var(--accent)' : 'var(--gen)'} />
          <text x={depthX(i) + depthW / 2} y={phone ? 161 : 237} text-anchor="middle" class="tag strong">{depthCodeIsB(i, phase) ? `c${i}` : `A${i}`}</text>
        </g>
      {/each}

      <g data-reuse-object="depth-operation" data-state={phase >= 25 ? 'complete' : phase >= 1 ? `${currentDepthLevel(phase)}-${phase % 2 === 1 ? 'write' : 'code'}` : 'waiting'}>
        <rect x={phone ? 14 : 30} y={phone ? 174 : 258} width={phone ? 292 : 660} height={phone ? 46 : 64} rx="6" fill="var(--bg)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 24 : 44} y={phone ? 191 : 281} class="tag strong">{phase >= 25
          ? t('all 12 codes and score rows belong to B', '12 个 code 和分数行都换成 B 的')
          : phase >= 1 && phase % 2 === 1
          ? t(`level ${currentDepthLevel(phase)}: write depth K/V[${currentDepthLevel(phase)}] before attention`, `第 ${currentDepthLevel(phase)} 级：先写深度 K/V[${currentDepthLevel(phase)}]，再做 attention`)
          : phase >= 1
          ? t(`level ${currentDepthLevel(phase)}: write last_logits[${currentDepthLevel(phase)}]=L${currentDepthLevel(phase)}`, `第 ${currentDepthLevel(phase)} 级：写入 last_logits[${currentDepthLevel(phase)}]=L${currentDepthLevel(phase)}`)
          : t('start: A depth K/V, codes and score rows remain', '开始：A 的深度 K/V、codes 和分数行还在')}</text>
        <text x={phone ? 24 : 44} y={phone ? 209 : 305} class="tag">{phase >= 25
          ? t('write K/V → attend prefix → write scores → choose code', '写 K/V → 读有效前缀 → 写分数 → 选 code')
          : phase >= 1 && phase % 2 === 1
          ? t(`attend reads 0…${currentDepthLevel(phase)} · later levels masked`, `attention 读取 0…${currentDepthLevel(phase)} · 后面的级被遮住`)
          : phase >= 1
          ? t(`choose from those scores → output_codes[${currentDepthLevel(phase)}]=c${currentDepthLevel(phase)}`, `用这些分数选择 → output_codes[${currentDepthLevel(phase)}]=c${currentDepthLevel(phase)}`)
          : t('level ℓ writes slot ℓ, then reads only levels 0…ℓ', '第 ℓ 级写第 ℓ 格，然后只读 0…ℓ 级')}</text>
      </g>

      {#if phase >= 25}
        <g data-reuse-object="depth-account" data-state="complete">
          <rect x={phone ? 14 : 30} y={phone ? 226 : 340} width={phone ? 292 : 660} height={phone ? 58 : 90} rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 24 : 44} y={phone ? 243 : 363} class="tag strong">{t('level 1 mask above: read 0…1 · mask 2…11', '上方第 1 级 mask：读 0…1 · 遮住 2…11')}</text>
          <text x={phone ? 24 : 44} y={phone ? 259 : 386} class="tag">{phone
            ? t('depth 9→4 · L [0.2,0.1]→[2.0,1.0] · code 7→0', '深度 9→4 · L [0.2,0.1]→[2.0,1.0] · code 7→0')
            : t('constructed: depth 9→4 · scores [0.2,0.1]→[2.0,1.0] · code 7→0', '构造值：深度 9→4 · 分数 [0.2,0.1]→[2.0,1.0] · code 7→0')}</text>
          <text x={phone ? 24 : 44} y={phone ? 275 : 409} class="tag">{t('next: what does B\'s first decode return?', '下一步：B 的第一次 decode 返回什么？')}</text>
        </g>
      {/if}
      <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'one cache per depth layer · same rule' : 'one representative depth cache · each depth layer applies this rule in its own cache', phone ? '每个深度层自己的缓存 · 同一规则' : '一个代表性深度缓存 · 每个深度层都在自己的缓存里用这套规则')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed 12-level trace · not run' : 'Constructed 12-level trace · write before attention · no model or GPU run', phone ? '构造 12 级过程 · 未运行' : '构造 12 级过程 · 先写后读 · 未运行模型或 GPU')}</text>
      {:else if step === 5}
      <text x={phone ? 14 : 30} y={phone ? 16 : 28} class="title">{t(phone ? 'FIRST DECODE = 0' : 'THE FIRST DECODE IS FORCED TO ZERO', phone ? '第一次 decode = 0' : '第一次 decode 被乘成零')}</text>
      <text x={phone ? 14 : 30} y={phone ? 36 : 56} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 36 : 56} class="small">{t('w1 = decoded frames from B\'s 12 new codes', 'w1 = 用 B 的 12 个新 code decode 出的帧')}</text>
      <text x={phone ? 14 : 30} y={phone ? 56 : 78} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 56 : 78} class="small">{t('first = a flag that zeroes the first decode only', 'first = 只让第一次 decode 为零的标记')}</text>

      <g data-reuse-object="first-input" data-state="ready">
        <rect x={phone ? 14 : 30} y={phone ? 72 : 108} width={phone ? 292 : 660} height={phone ? 42 : 58} rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 24 : 44} y={phone ? 91 : 133} class="small strong">{t('INPUT · c0…c11 from Step 5', '输入 · 第 5 步的 c0…c11')}</text>
        <text x={phone ? 24 : 44} y={phone ? 107 : 153} class="tag">{t('decode first flag = 1', 'decode first 标记 = 1')}</text>
      </g>
      <g data-reuse-object="first-frames" data-state={phase >= 1 ? 'decoded' : 'waiting'}>
        <rect x={phone ? 14 : 30} y={phone ? 122 : 186} width={phone ? 292 : 660} height={phone ? 42 : 58} rx="6" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 24 : 44} y={phone ? 141 : 211} class="small strong">{phase >= 1 ? t('DECODE c0…c11 → w1', 'decode c0…c11 → w1') : t('decode waits', '等待 decode')}</text>
        <text x={phone ? 24 : 44} y={phone ? 157 : 231} class="tag">{t('w1 is not A\'s old output', 'w1 不是 A 的旧输出')}</text>
      </g>
      <g data-reuse-object="first-zero" data-state={phase >= 2 ? 'zero' : 'waiting'}>
        <rect x={phone ? 14 : 30} y={phone ? 172 : 264} width={phone ? 292 : 660} height={phone ? 48 : 66} rx="6" fill={phase >= 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 2 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 24 : 44} y={phone ? 192 : 290} class="small strong">{phase >= 2 ? t('w1 × (1 − first) = w1 × 0 = 0', 'w1 × (1 − first) = w1 × 0 = 0') : t('w1 × (1 − first) waits', 'w1 × (1 − first) 等待')}</text>
        <text x={phone ? 24 : 44} y={phone ? 210 : 314} class="tag">{phase >= 2 ? t('B.raw[1] = 0 · first decode is silent', 'B.raw[1] = 0 · 第一次 decode 静音') : t('B.raw[1] waits', 'B.raw[1] 等待')}</text>
      </g>
      {#if phase >= 3}
        <g data-reuse-object="first-after" data-state="cleared">
          <rect x={phone ? 14 : 30} y={phone ? 228 : 350} width={phone ? 292 : 660} height={phone ? 50 : 74} rx="6" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 24 : 44} y={phone ? 248 : 375} class="small strong">{t('AFTER · decode first flag 1→0', '之后 · decode first 标记 1→0')}</text>
          <text x={phone ? 24 : 44} y={phone ? 265 : 399} class="tag">{t('received 1→2 · generated 0→1 · frame_index 0→1', 'received 1→2 · generated 0→1 · frame_index 0→1')}</text>
        </g>
      {/if}
      {#if phase >= 4}
        <text x={W / 2} y={phone ? 296 : 452} text-anchor="middle" class="tag">{t(phone ? 'next: frame 1 reads which old cells?' : 'next: frame 1 reads which old window cells?', phone ? '下一步：第 1 帧读哪些旧格？' : '下一步：第 1 帧读哪些旧窗口格？')}</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed first decode · w1 not measured' : 'Constructed first decode · new codes, zero multiplier · no model or GPU run', phone ? '构造第一次 decode · w1 未测量' : '构造第一次 decode · 新 code、零乘数 · 未运行模型或 GPU')}</text>
      {:else if step === 6}
      <defs>
        <pattern id="second-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="var(--muted)" stroke-width="2" />
        </pattern>
      </defs>
      <text x={phone ? 14 : 30} y={phone ? 16 : 28} class="title">{t(phone ? 'FRAME 1 + CLOSE' : 'FRAME 1, SECOND DECODE, CLOSE', phone ? '第 1 帧 + 关闭' : '第 1 帧、第二次 decode、关闭')}</text>
      <text x={phone ? 14 : 30} y={phone ? 36 : 56} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 36 : 56} class="small">{t('B1 cell = K/V from B\'s second music input', 'B1 格 = 从 B 的第二帧音乐算出的 K/V')}</text>
      <text x={phone ? 14 : 30} y={phone ? 56 : 78} class="pt">·</text>
      <text x={phone ? 26 : 42} y={phone ? 56 : 78} class="small">{t('w2 = second decoded frames · first flag is now 0', 'w2 = 第二次 decode 的帧 · first 标记已为 0')}</text>
      <text x={phone ? 14 : 30} y={phone ? 70 : 102} class="tag strong">{t('frame_index=1 · write=1 mod 5=1 · distance=(1−slot) mod 5', 'frame_index=1 · 写入=1 mod 5=1 · distance=(1−slot) mod 5')}</text>
      {#if phone}<text x="14" y="86" class="tag strong">orange=A · blue=B · hatch=valid 0</text>{:else}<text x="30" y="126" class="tag">orange=A · blue=B · hatch=valid 0</text>{/if}
      {#each slots as i (i)}
        <text x={maskX(i) + maskW / 2} y={phone ? 116 : 148} text-anchor="middle" class="tag strong">{i}</text>
        <g data-reuse-object={`second-distance-${i}`} data-state={phase >= 1 ? 'shown' : 'waiting'}>
          <rect x={maskX(i)} y={phone ? 126 : 158} width={maskW} height={phone ? 20 : 32} rx="4" fill="var(--bg)" stroke="var(--line)" />
          <text x={maskX(i) + maskW / 2} y={phone ? 141 : 180} text-anchor="middle" class="tag">{phase >= 1 ? MRT3_REUSE_SECOND_DISTANCES[i] : '·'}</text>
        </g>
        <g data-reuse-object={`second-physical-${i}`} data-state={phase >= 2 && i === 1 ? 'overwritten' : 'stored'}>
          <rect x={maskX(i)} y={phone ? 154 : 206} width={maskW} height={phone ? 24 : 44} rx="4" fill={(i === 0 || (phase >= 2 && i === 1)) ? 'var(--accent-soft)' : 'var(--gen-soft)'} stroke={(i === 0 || (phase >= 2 && i === 1)) ? 'var(--accent)' : 'var(--gen)'} />
          <text x={maskX(i) + maskW / 2} y={phone ? 171 : 234} text-anchor="middle" class="tag strong">{secondWindowValue(i, phase)}</text>
        </g>
        <g data-reuse-object={`second-valid-${i}`} data-state={phase >= 3 ? (MRT3_REUSE_SECOND_VALID[i] ? 'valid' : 'masked') : 'waiting'}>
          <rect x={maskX(i)} y={phone ? 186 : 266} width={maskW} height={phone ? 20 : 34} rx="4" fill={phase >= 3 && !MRT3_REUSE_SECOND_VALID[i] ? 'url(#second-hatch)' : 'var(--bg)'} stroke={phase >= 3 && !MRT3_REUSE_SECOND_VALID[i] ? 'var(--muted)' : 'var(--line)'} />
          <text x={maskX(i) + maskW / 2} y={phone ? 201 : 289} text-anchor="middle" class="tag strong">{phase >= 3 ? MRT3_REUSE_SECOND_VALID[i] : '·'}</text>
        </g>
        <g data-reuse-object={`second-readable-${i}`} data-state={phase >= 4 ? (i <= 1 ? 'read' : 'hidden') : 'waiting'}>
          <rect x={maskX(i)} y={phone ? 214 : 326} width={maskW} height={phone ? 20 : 40} rx="4" fill={phase >= 4 && i <= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 4 && i <= 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x={maskX(i) + maskW / 2} y={phone ? 229 : 352} text-anchor="middle" class="tag strong">{phase >= 4 ? (i <= 1 ? `B${i}` : '—') : '?'}</text>
        </g>
      {/each}
      <text x={phone ? 8 : 30} y={phone ? 141 : 180} class="tag strong">{t('distance', '距离')}</text>
      <text x={phone ? 8 : 30} y={phone ? 171 : 234} class="tag strong">{t('physical', '实存')}</text>
      <text x={phone ? 8 : 30} y={phone ? 201 : 289} class="tag strong">{t('valid', '有效')}</text>
      <text x={phone ? 8 : 30} y={phone ? 229 : 352} class="tag strong">{t('readable', '可读')}</text>
      {#if phase >= 5}
        <g data-reuse-object="second-finish" data-state={phase >= 7 ? 'closed' : phase >= 6 ? 'decoded' : 'codes'}>
          <rect x={phone ? 14 : 30} y={phone ? 242 : 380} width={phone ? 292 : 660} height={phone ? 58 : 90} rx="6" fill={phase >= 6 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 6 ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? 24 : 44} y={phone ? 253 : 398} class="tag strong">{phase >= 7
            ? t('finally → close_row(4) · host removed · row free', 'finally → close_row(4) · 主机记录删除 · 行释放')
            : phase >= 6
            ? t('second decode · w2 × (1 − 0) = w2', '第二次 decode · w2 × (1 − 0) = w2')
            : t('12 levels repeat Step 5 → new codes + scores', '12 级重复第 5 步 → 新 codes + 分数')}</text>
          <text x={phone ? 24 : 44} y={phone ? 267 : 416} class="tag">{phase >= 7
            ? (phone
              ? t(`3 raw → drop 0 (primer) → B.raw[1:] = ${MRT3_REUSE_B_STREAM_FRAMES}`, `3 帧 → 丢 primer → B.raw[1:] = ${MRT3_REUSE_B_STREAM_FRAMES}`)
              : t(`B.raw: 3 frames → drop frame 0 (primer) → B.raw[1:] = ${MRT3_REUSE_B_STREAM_FRAMES}`, `B.raw：3 帧 → 丢掉第 0 帧（primer）→ B.raw[1:] = ${MRT3_REUSE_B_STREAM_FRAMES}`))
            : phase >= 6
            ? t('B.raw[2] = w2 · not forced silent', 'B.raw[2] = w2 · 不再强制静音')
            : t('frame_index 1→2', 'frame_index 1→2')}</text>
          {#if phase >= 6}
            <text x={phone ? 24 : 44} y={phone ? 281 : 434} class="tag">{t('received 2→3 · generated 1→2 · frame_index 1→2', 'received 2→3 · generated 1→2 · frame_index 1→2')}</text>
          {/if}
          {#if phase >= 7}
            <text x={phone ? 24 : 44} y={phone ? 295 : 452} class="tag">{phone
              ? t(`2 request frames → B's alignment → caller`, `2 帧请求输出 → B 的对齐 → 调用方`)
              : t(`2 request-owned frames → B's alignment → caller response`, `2 帧请求自有输出 → B 的对齐 → 调用方响应`)}</text>
          {/if}
        </g>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed frame 1 · w2 not measured' : 'Constructed frame 1 · second decode is not forced zero · no model or GPU run', phone ? '构造第 1 帧 · w2 未测量' : '构造第 1 帧 · 第二次 decode 不强制为零 · 未运行模型或 GPU')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .tag { font-size: 12px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .footnote { font-size: 12px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .tag { font-size: 10.5px; }
    .footnote { font-size: 10.5px; }
    :global(.controls .buttons .chapter) { max-width: 50%; }
  }
</style>
