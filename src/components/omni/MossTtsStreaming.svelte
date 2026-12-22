<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    MOSS_CODEBOOK_COUNT,
    MOSS_R_FRAME_COUNT,
    MOSS_VOCODER_BATCH_SHAPE,
    MOSS_STREAM_SLOT_COUNT,
    MOSS_STREAM_R_SLOT,
    MOSS_STREAM_S_SLOT,
    MOSS_STREAM_DEFAULT_INITIAL_FRAMES,
    MOSS_STREAM_STEADY_FRAMES,
    MOSS_STREAM_JOIN_FLOOR_FRAMES,
    MOSS_STREAM_R_FIRST_OVERRIDE,
    MOSS_STREAM_ZERO_OVERRIDE,
    MOSS_STREAM_LARGE_OVERRIDE,
    MOSS_STREAM_S_FRAME_COUNT,
    MOSS_STREAM_U_FRAME_COUNT,
    MOSS_STREAM_SHARED_FRAMES,
    MOSS_STREAM_R_CHUNKS,
    MOSS_STREAM_S_CHUNKS,
    MOSS_STREAM_U_CHUNKS,
    MOSS_STREAM_R_FINAL_FRAMES,
    MOSS_STREAM_S_SHORT_TAIL,
    MOSS_STREAM_R_EMITTED_AFTER_SHARED,
    MOSS_STREAM_S_EMITTED_AFTER_SHARED,
    MOSS_STREAM_R_PENDING_BEFORE_SHARED,
    MOSS_STREAM_S_PENDING_BEFORE_SHARED,
    MOSS_STREAM_R_PENDING_AFTER_SHARED,
    MOSS_STREAM_R_PENDING_AT_TAIL,
    MOSS_STREAM_U_INPUT_SHAPE,
  } from '../../omni/numbers';

  type Scene = 'override' | 'shared' | 'short-tail' | 'starved' | 'final';
  type Step = {
    scene: Scene;
    caption: string;
    captionZh: string;
    title: string;
    titleZh: string;
    phoneTitle: string;
    phoneTitleZh: string;
    phases: readonly string[];
  };

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const chunks = (values: readonly number[]) => `[${values.join(',')}]`;
  const steps: Step[] = [{
    scene: 'override',
    caption: `R's first ${MOSS_STREAM_R_FIRST_OVERRIDE} frames leave the ordered pending list once. Its next threshold becomes ${MOSS_STREAM_STEADY_FRAMES}.`,
    captionZh: `R 的前 ${MOSS_STREAM_R_FIRST_OVERRIDE} 帧只离开等待队列一次。随后，门槛变成 ${MOSS_STREAM_STEADY_FRAMES} 帧。`,
    title: `FIRST CHUNK ${MOSS_STREAM_R_FIRST_OVERRIDE} · THEN STEADY ${MOSS_STREAM_STEADY_FRAMES}`,
    titleZh: `首块 ${MOSS_STREAM_R_FIRST_OVERRIDE} 帧 · 随后稳态 ${MOSS_STREAM_STEADY_FRAMES} 帧`,
    phoneTitle: `FIRST ${MOSS_STREAM_R_FIRST_OVERRIDE} → STEADY ${MOSS_STREAM_STEADY_FRAMES}`,
    phoneTitleZh: `首块 ${MOSS_STREAM_R_FIRST_OVERRIDE} → 稳态 ${MOSS_STREAM_STEADY_FRAMES}`,
    phases: ['request', 'two-ready', 'first-emitted', 'threshold-steady', 'resolver-edges', 'question'],
  }, {
    scene: 'shared',
    caption: `R has ${MOSS_STREAM_R_PENDING_BEFORE_SHARED} pending frames; S has ${MOSS_STREAM_S_PENDING_BEFORE_SHARED}. They share a ${MOSS_STREAM_SHARED_FRAMES}-frame call without padding.`,
    captionZh: `R 有 ${MOSS_STREAM_R_PENDING_BEFORE_SHARED} 帧等待，S 有 ${MOSS_STREAM_S_PENDING_BEFORE_SHARED} 帧。它们同批解码 ${MOSS_STREAM_SHARED_FRAMES} 帧，不补成长块。`,
    title: `TWO STATE SLOTS · ONE ${MOSS_STREAM_SHARED_FRAMES}-FRAME CALL`,
    titleZh: `两个状态 slot · 同批 ${MOSS_STREAM_SHARED_FRAMES} 帧`,
    phoneTitle: `R ${MOSS_STREAM_R_PENDING_BEFORE_SHARED} + S ${MOSS_STREAM_S_PENDING_BEFORE_SHARED} → T=${MOSS_STREAM_SHARED_FRAMES}`,
    phoneTitleZh: `R ${MOSS_STREAM_R_PENDING_BEFORE_SHARED} + S ${MOSS_STREAM_S_PENDING_BEFORE_SHARED} → 同批 ${MOSS_STREAM_SHARED_FRAMES}`,
    phases: ['backlogs', 'select', 'batch', 'consume', 'identity', 'question'],
  }, {
    scene: 'short-tail',
    caption: `R gains five frames, then S finishes with three. The short-tail rule decodes S alone and leaves R's ${MOSS_STREAM_R_PENDING_AT_TAIL} intact.`,
    captionZh: `R 先到 5 帧，S 再留下 ${MOSS_STREAM_S_SHORT_TAIL} 帧结束。短尾规则只解码 S，R 的 ${MOSS_STREAM_R_PENDING_AT_TAIL} 帧保持不动。`,
    title: `DONE TAIL ${MOSS_STREAM_S_SHORT_TAIL} < JOIN FLOOR ${MOSS_STREAM_JOIN_FLOOR_FRAMES}`,
    titleZh: `结束短尾 ${MOSS_STREAM_S_SHORT_TAIL} < 合批下限 ${MOSS_STREAM_JOIN_FLOOR_FRAMES}`,
    phoneTitle: `TAIL ${MOSS_STREAM_S_SHORT_TAIL} · S ONLY`,
    phoneTitleZh: `短尾 ${MOSS_STREAM_S_SHORT_TAIL} · 只解 S`,
    phases: ['backlogs', 'r-topup', 'arrival', 'short-tail', 'decode-tail', 's-complete', 'question'],
  }, {
    scene: 'starved',
    caption: `Earlier, U finishes with ${MOSS_STREAM_U_FRAME_COUNT} frames and no slot. Completion uses one full-sequence decode, not a streaming call.`,
    captionZh: `此前，U 带 ${MOSS_STREAM_U_FRAME_COUNT} 帧结束，却没有状态 slot。完成时整段解码一次，不做 streaming 调用。`,
    title: `EARLIER · U ARRIVES BEFORE SLOT ${MOSS_STREAM_S_SLOT} IS FREE`,
    titleZh: `更早 · U 到来时 slot ${MOSS_STREAM_S_SLOT} 尚未释放`,
    phoneTitle: `EARLIER · U${MOSS_STREAM_U_FRAME_COUNT} · SLOT NONE`,
    phoneTitleZh: `更早 · U${MOSS_STREAM_U_FRAME_COUNT} · 无 slot`,
    phases: ['starved', 'release', 'no-reacquire', 'fallback', 'r-continues', 'question'],
  }, {
    scene: 'final',
    caption: `Done makes R's ${MOSS_STREAM_R_FINAL_FRAMES} frames due. Audio drains before the result; each request keeps its own float32 PCM.`,
    captionZh: `done 让 R 的 ${MOSS_STREAM_R_FINAL_FRAMES} 帧到期，声音先于结果发完。R、S、U 各收自己的 float32 PCM。`,
    title: 'FINAL DRAIN → AUDIO → RESULT',
    titleZh: '最终排空 → 声音 → 结果',
    phoneTitle: `DRAIN ${MOSS_STREAM_R_FINAL_FRAMES} → RESULT`,
    phoneTitleZh: `排空 ${MOSS_STREAM_R_FINAL_FRAMES} → 结果`,
    phases: ['done-six', 'drain', 'release', 'result', 'identities', 'recap'],
  }];

  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  const cur = $derived(steps[step]);
  let phone = $state(false);
  let reducedMotion = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });

  const PHASE_MS = 1400, REST_MS = 2400;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = steps[step].phases.length;
    phase = 0;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    reducedMotion = reduce;
    if (reduce) { phase = count - 1; return; }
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

  const finalPhase = $derived(cur.phases.length - 1);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? ({ override: 320, shared: 330, 'short-tail': 320, starved: 322, final: 330 }[cur.scene]) : 500);
  const rFirstEmitted = $derived(cur.scene === 'override' && phase >= 2 ? MOSS_STREAM_R_FIRST_OVERRIDE : 0);
  const rThreshold = $derived(cur.scene === 'override' && phase >= 3 ? MOSS_STREAM_STEADY_FRAMES : MOSS_STREAM_R_FIRST_OVERRIDE);
  const resolverEdgesReady = $derived(cur.scene === 'override' && phase >= 4);
  const overrideQuestionReady = $derived(cur.scene === 'override' && phase >= 5);
  const sharedPlanReady = $derived(cur.scene === 'shared' && phase >= 1);
  const sharedBatchReady = $derived(cur.scene === 'shared' && phase >= 2);
  const sharedConsumeReady = $derived(cur.scene === 'shared' && phase >= 3);
  const sharedPendingR = $derived(sharedConsumeReady ? MOSS_STREAM_R_PENDING_AFTER_SHARED : MOSS_STREAM_R_PENDING_BEFORE_SHARED);
  const sharedPendingS = $derived(sharedConsumeReady ? 0 : MOSS_STREAM_S_PENDING_BEFORE_SHARED);
  const sharedIdentityReady = $derived(cur.scene === 'shared' && phase >= 4);
  const sharedQuestionReady = $derived(cur.scene === 'shared' && phase >= 5);
  const tailRArrived = $derived(cur.scene === 'short-tail' && phase >= 1);
  const tailSArrived = $derived(cur.scene === 'short-tail' && phase >= 2);
  const tailRPending = $derived(tailRArrived ? MOSS_STREAM_R_PENDING_AT_TAIL : MOSS_STREAM_R_PENDING_AFTER_SHARED);
  const tailSPending = $derived(cur.scene === 'short-tail' && phase >= 4 ? 0 : tailSArrived ? MOSS_STREAM_S_SHORT_TAIL : 0);
  const tailDecoded = $derived(cur.scene === 'short-tail' && phase >= 4);
  const tailComplete = $derived(cur.scene === 'short-tail' && phase >= 5);
  const tailQuestionReady = $derived(cur.scene === 'short-tail' && phase >= 6);
  const slotReleased = $derived(cur.scene === 'starved' && phase >= 1);
  const starvationFallbackReady = $derived(cur.scene === 'starved' && phase >= 3);
  const starvedUPending = $derived(starvationFallbackReady ? 0 : MOSS_STREAM_U_FRAME_COUNT);
  const starvedRContinues = $derived(cur.scene === 'starved' && phase >= 4);
  const starvedQuestionReady = $derived(cur.scene === 'starved' && phase >= 5);
  const finalDrained = $derived(cur.scene === 'final' && phase >= 1);
  const finalReleased = $derived(cur.scene === 'final' && phase >= 2);
  const finalResultReady = $derived(cur.scene === 'final' && phase >= 3);
  const finalIdentitiesReady = $derived(cur.scene === 'final' && phase >= 4);
  const finalRecapReady = $derived(cur.scene === 'final' && phase >= 5);
  const frameIndexes = Array.from({ length: MOSS_R_FRAME_COUNT }, (_, index) => index);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}
      data-scene={cur.scene}
      data-r-first-emitted={rFirstEmitted} data-r-threshold={rThreshold} data-resolver-edges={resolverEdgesReady}
      data-shared-r-pending={sharedPendingR} data-shared-s-pending={sharedPendingS} data-shared-t={sharedPlanReady ? MOSS_STREAM_SHARED_FRAMES : 'pending'} data-shared-batch={sharedBatchReady ? MOSS_VOCODER_BATCH_SHAPE.join(',') : 'pending'} data-shared-identity={sharedIdentityReady}
      data-tail-decoded={tailDecoded} data-tail-r-pending={cur.scene === 'short-tail' ? tailRPending : 'not-applicable'} data-tail-s-pending={cur.scene === 'short-tail' ? tailSPending : 'not-applicable'} data-tail-complete={tailComplete}
      data-u-slot="none" data-u-pending={starvedUPending} data-slot-released={slotReleased} data-u-fallback={starvationFallbackReady} data-r-continues={starvedRContinues}
      data-final-pending={finalDrained ? 0 : MOSS_STREAM_R_FINAL_FRAMES} data-final-released={finalReleased} data-final-result={finalResultReady} data-final-identities={finalIdentitiesReady} data-final-recap={finalRecapReady}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      <text x={phone ? 18 : 30} y={phone ? 18 : 32} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>

      {#if cur.scene === 'override'}
        <text x={phone ? 18 : 30} y={phone ? 38 : 58} class="small">{t('threshold = pending frames needed before a decode', '门槛 = 解码前需要等待的帧数')}</text>
        <text x={phone ? 18 : 30} y={phone ? 54 : 80} class="small">{t(`default first ${MOSS_STREAM_DEFAULT_INITIAL_FRAMES} · later ${MOSS_STREAM_STEADY_FRAMES} · same R from Ch. 29 Step 3`, `默认首块 ${MOSS_STREAM_DEFAULT_INITIAL_FRAMES} · 后续 ${MOSS_STREAM_STEADY_FRAMES} · 同一个 R 来自第 29 章第 3 步`)}</text>
        <g data-override-request>
          <rect x={phone ? 18 : 30} y={phone ? 66 : 106} width={phone ? 264 : 660} height={phone ? 54 : 64} rx="8" fill="var(--accent-soft)" stroke={phase === 0 ? 'var(--fg)' : 'var(--accent)'} stroke-width={phase === 0 ? 3 : 1} />
          <text x={phone ? 30 : 48} y={phone ? 86 : 132} class="code strong">R · {MOSS_R_FRAME_COUNT} frames · initial_codec_chunk_frames={MOSS_STREAM_R_FIRST_OVERRIDE}</text>
          <text x={phone ? 30 : 48} y={phone ? 106 : 156} class="small">{t(phone ? `override = first threshold · default ${MOSS_STREAM_DEFAULT_INITIAL_FRAMES}` : `override = this request's first threshold · default would be ${MOSS_STREAM_DEFAULT_INITIAL_FRAMES}`, phone ? `override = 首块门槛 · 默认 ${MOSS_STREAM_DEFAULT_INITIAL_FRAMES}` : `override = 这个请求的首块门槛 · 默认值是 ${MOSS_STREAM_DEFAULT_INITIAL_FRAMES}`)}</text>
        </g>
        <g data-first-chunk>
          <text x={phone ? 30 : 48} y={phone ? 140 : 196} class="small strong">{t(`${rFirstEmitted} emitted · threshold ${rThreshold}`, `已发 ${rFirstEmitted} 帧 · 门槛 ${rThreshold}`)}</text>
          {#each frameIndexes as index}
            <rect data-first-frame={index + 1} x={phone ? 30 + index * 11 : 48 + index * 27} y={phone ? 152 : 214} width={phone ? 9 : 22} height={phone ? 16 : 24} rx="2"
              fill={index < rFirstEmitted ? 'var(--accent-soft)' : 'var(--bg)'} stroke={index < rFirstEmitted ? 'var(--accent)' : 'var(--line)'} opacity={index < MOSS_STREAM_R_FIRST_OVERRIDE || rFirstEmitted > 0 ? 1 : 0.35} />
          {/each}
          <text x={phone ? 30 : 48} y={phone ? 186 : 262} class="code">{phase >= 2 ? t(`[${MOSS_STREAM_R_FIRST_OVERRIDE}] consumed once · ${MOSS_R_FRAME_COUNT - rFirstEmitted} not emitted yet`, `[${MOSS_STREAM_R_FIRST_OVERRIDE}] 只消费一次 · ${MOSS_R_FRAME_COUNT - rFirstEmitted} 帧尚未发出`) : t(`waiting for two frames · ${MOSS_R_FRAME_COUNT} not emitted yet`, `等待两帧 · ${MOSS_R_FRAME_COUNT} 帧尚未发出`)}</text>
        </g>
        <g data-threshold-change opacity={phase >= 3 ? 1 : 0.15}>
          <rect x={phone ? 18 : 30} y={phone ? 200 : 292} width={phone ? 264 : 660} height={phone ? 36 : 54} rx="8" fill="var(--bg)" stroke={phase === 3 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 3 ? 3 : 1} />
          <text x={phone ? 30 : 48} y={phone ? 223 : 326} class="result">{t(`first success → threshold ${MOSS_STREAM_R_FIRST_OVERRIDE} becomes ${MOSS_STREAM_STEADY_FRAMES}`, `首次成功后 → 门槛 ${MOSS_STREAM_R_FIRST_OVERRIDE} 变成 ${MOSS_STREAM_STEADY_FRAMES}`)}</text>
        </g>
        <text x={W / 2} y={phone ? 254 : 382} text-anchor="middle" class="code" opacity={resolverEdgesReady ? 1 : 0}>{t(`override ${MOSS_STREAM_ZERO_OVERRIDE} → ${MOSS_STREAM_STEADY_FRAMES} · override ${MOSS_STREAM_LARGE_OVERRIDE} → clamped to ${MOSS_STREAM_STEADY_FRAMES}`, `override ${MOSS_STREAM_ZERO_OVERRIDE} → ${MOSS_STREAM_STEADY_FRAMES} · override ${MOSS_STREAM_LARGE_OVERRIDE} → 截到 ${MOSS_STREAM_STEADY_FRAMES}`)}</text>
        <text x={W / 2} y={phone ? 286 : 452} text-anchor="middle" class="result" opacity={overrideQuestionReady ? 1 : 0}>{t(phone ? 'Share one call without padding?' : 'How can R and S share one call without padding?', phone ? '怎样不补帧同批解码？' : 'R 和 S 怎样不补帧也能同批解码？')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'ordered input · no duplicate/gap checker' : 'constructed · ordered input · no upstream duplicate or gap checker', phone ? '有序输入 · 不检查重复或缺帧' : '构造 · 有序输入 · 不检查上游重复或缺帧')}</text>

      {:else if cur.scene === 'shared'}
        <text x={phone ? 18 : 30} y={phone ? 38 : 58} class="small">{t('state slot = decoder memory leased to one request', '状态 slot = 租给一个请求的解码器记忆')}</text>
        <text x={phone ? 18 : 30} y={phone ? 54 : 80} class="small">{t(phone ? `started + ${MOSS_STREAM_JOIN_FLOOR_FRAMES} pending → rides` : `S already started · ${MOSS_STREAM_JOIN_FLOOR_FRAMES} pending frames are enough to ride`, phone ? `已开始 + ${MOSS_STREAM_JOIN_FLOOR_FRAMES} 帧等待 → 搭批` : `S 已开始 · 等待 ${MOSS_STREAM_JOIN_FLOOR_FRAMES} 帧即可搭批`)}</text>
        <g data-shared-r>
          <rect x={phone ? 18 : 30} y={phone ? 62 : 106} width={phone ? 264 : 315} height={phone ? 72 : 150} rx="8" fill="var(--accent-soft)" stroke={phase >= 1 && phase <= 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 1 && phase <= 3 ? 3 : 1} />
          <text x={phone ? 30 : 48} y={phone ? 82 : 132} class="small strong">R · slot {MOSS_STREAM_R_SLOT} · {sharedPendingR} {t('pending', '等待')}</text>
          <text x={phone ? 30 : 48} y={phone ? 102 : 162} class="code">{MOSS_STREAM_R_PENDING_BEFORE_SHARED} ≥ {MOSS_STREAM_STEADY_FRAMES} → {t('due', '到期')}</text>
          <text x={phone ? 30 : 48} y={phone ? 122 : 194} class="small">{sharedConsumeReady ? t(`emitted ${MOSS_STREAM_R_EMITTED_AFTER_SHARED} total · 5 left`, `累计已发 ${MOSS_STREAM_R_EMITTED_AFTER_SHARED} 帧 · 还剩 5 帧`) : t(`already emitted ${MOSS_STREAM_R_FIRST_OVERRIDE} · new backlog 10`, `已发 ${MOSS_STREAM_R_FIRST_OVERRIDE} 帧 · 新等待 10 帧`)}</text>
          {#if !phone}<text x="48" y="226" class="code">pending {MOSS_STREAM_R_PENDING_BEFORE_SHARED} → {sharedPendingR}</text>{/if}
        </g>
        <g data-shared-s>
          <rect x={phone ? 18 : 375} y={phone ? 140 : 106} width={phone ? 264 : 315} height={phone ? 72 : 150} rx="8" fill="var(--gen-soft)" stroke={phase >= 1 && phase <= 3 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 1 && phase <= 3 ? 3 : 1} />
          <text x={phone ? 30 : 393} y={phone ? 160 : 132} class="small strong">S · slot {MOSS_STREAM_S_SLOT} · {sharedPendingS} {t('pending', '等待')}</text>
          <text x={phone ? 30 : 393} y={phone ? 180 : 162} class="code">{t(`started + ${MOSS_STREAM_S_PENDING_BEFORE_SHARED} pending`, `已开始 + ${MOSS_STREAM_S_PENDING_BEFORE_SHARED} 帧等待`)} → {t('rides', '搭批')}</text>
          <text x={phone ? 30 : 393} y={phone ? 200 : 194} class="small">{sharedConsumeReady ? t(`emitted ${MOSS_STREAM_S_EMITTED_AFTER_SHARED} total · 0 left`, `累计已发 ${MOSS_STREAM_S_EMITTED_AFTER_SHARED} 帧 · 还剩 0 帧`) : t(`already emitted ${MOSS_STREAM_DEFAULT_INITIAL_FRAMES} · not due alone`, `已发 ${MOSS_STREAM_DEFAULT_INITIAL_FRAMES} 帧 · 单独未到期`)}</text>
          {#if !phone}<text x="393" y="226" class="code">pending {MOSS_STREAM_S_PENDING_BEFORE_SHARED} → {sharedPendingS}</text>{/if}
        </g>
        <g data-shared-batch opacity={sharedPlanReady ? 1 : 0.15}>
          <rect x={phone ? 18 : 30} y={phone ? 220 : 282} width={phone ? 264 : 660} height={phone ? 62 : 116} rx="8" fill="var(--bg)" stroke={phase >= 2 && phase <= 4 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase >= 2 && phase <= 4 ? 3 : 1} />
          <text x={phone ? 30 : 48} y={phone ? 240 : 308} class="result">T = min({MOSS_STREAM_R_PENDING_BEFORE_SHARED}, {MOSS_STREAM_S_PENDING_BEFORE_SHARED}, {MOSS_STREAM_STEADY_FRAMES}) = {MOSS_STREAM_SHARED_FRAMES}</text>
          <text x={phone ? 30 : 48} y={phone ? 258 : 338} class="code">{sharedBatchReady ? `R [${MOSS_CODEBOOK_COUNT},${MOSS_STREAM_SHARED_FRAMES}] + S [${MOSS_CODEBOOK_COUNT},${MOSS_STREAM_SHARED_FRAMES}] → [${MOSS_VOCODER_BATCH_SHAPE.join(',')}]` : t(phone ? 'equal prefixes · batch pending' : 'equal prefixes selected · batch not formed yet', phone ? '等长前缀 · 尚未组批' : '已选等长前缀 · 尚未组成批次')}</text>
          <text x={phone ? 30 : 48} y={phone ? 276 : 370} class="small">{sharedIdentityReady ? t(`slot ${MOSS_STREAM_R_SLOT} → R +${MOSS_STREAM_SHARED_FRAMES} · slot ${MOSS_STREAM_S_SLOT} → S +${MOSS_STREAM_SHARED_FRAMES} · no frame padding`, `slot ${MOSS_STREAM_R_SLOT} → R +${MOSS_STREAM_SHARED_FRAMES} · slot ${MOSS_STREAM_S_SLOT} → S +${MOSS_STREAM_SHARED_FRAMES} · 不补帧`) : t('both inputs use T=5 · remainders stay pending', '两份输入都用 T=5 · 余下帧继续等待')}</text>
        </g>
        <text x={W / 2} y={phone ? 300 : 452} text-anchor="middle" class="result" opacity={sharedQuestionReady ? 1 : 0}>{t(phone ? `S ends with ${MOSS_STREAM_S_SHORT_TAIL}. What now?` : `What happens when S finishes with only ${MOSS_STREAM_S_SHORT_TAIL} frames?`, phone ? `S 只剩 ${MOSS_STREAM_S_SHORT_TAIL} 帧结束，怎么办？` : `如果 S 结束时只剩 ${MOSS_STREAM_S_SHORT_TAIL} 帧，会怎样？`)}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed arrivals · no request padding' : 'constructed arrival script · no real padding into a shorter request', phone ? '构造到达 · 不补帧' : '构造到达日程 · 不给较短请求补帧')}</text>

      {:else if cur.scene === 'short-tail'}
        <text x={phone ? 18 : 30} y={phone ? 38 : 58} class="small">{t(phone ? 'done + pending = due' : 'done + pending = due even below the ordinary threshold', phone ? 'done + 等待 = 到期' : 'done + 等待帧 = 即使低于普通门槛也到期')}</text>
        <text x={phone ? 18 : 30} y={phone ? 54 : 80} class="small">{t(phone ? `short < floor ${MOSS_STREAM_JOIN_FLOOR_FRAMES} · steady ${MOSS_STREAM_STEADY_FRAMES}` : `short tail means below join floor ${MOSS_STREAM_JOIN_FLOOR_FRAMES}, not below steady ${MOSS_STREAM_STEADY_FRAMES}`, phone ? `短尾 < 下限 ${MOSS_STREAM_JOIN_FLOOR_FRAMES} · 稳态 ${MOSS_STREAM_STEADY_FRAMES}` : `短尾指低于合批下限 ${MOSS_STREAM_JOIN_FLOOR_FRAMES}，不是低于稳态 ${MOSS_STREAM_STEADY_FRAMES}`)}</text>
        <g data-tail-r>
          <rect x={phone ? 18 : 30} y={phone ? 66 : 106} width={phone ? 264 : 315} height={phone ? 82 : 150} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width={phase === 1 ? 3 : 1} />
          <text x={phone ? 30 : 48} y={phone ? 86 : 132} class="small strong">R · ongoing · {tailRPending} pending</text>
          <text x={phone ? 30 : 48} y={phone ? 108 : 164} class="code">{tailRArrived ? `${MOSS_STREAM_R_PENDING_AFTER_SHARED} + ${MOSS_STREAM_JOIN_FLOOR_FRAMES} = ${MOSS_STREAM_R_PENDING_AT_TAIL} ≥ ${MOSS_STREAM_STEADY_FRAMES} → ${t('ordinary due', '普通到期')}` : `${MOSS_STREAM_R_PENDING_AFTER_SHARED} + ${MOSS_STREAM_JOIN_FLOOR_FRAMES} new = ${MOSS_STREAM_R_PENDING_AT_TAIL} next`}</text>
          <text x={phone ? 30 : 48} y={phone ? 130 : 198} class="result">{!tailRArrived ? t(`waiting for ${MOSS_STREAM_JOIN_FLOOR_FRAMES} new frames`, `等待新到 ${MOSS_STREAM_JOIN_FLOOR_FRAMES} 帧`) : phase >= 3 ? t(`excluded this call · ${MOSS_STREAM_R_PENDING_AT_TAIL} → ${MOSS_STREAM_R_PENDING_AT_TAIL}`, `本轮不参与 · ${MOSS_STREAM_R_PENDING_AT_TAIL} → ${MOSS_STREAM_R_PENDING_AT_TAIL}`) : t('not decoded yet', '尚未解码')}</text>
          {#if !phone}<text x="48" y="230" class="small">{t('its ten-frame backlog is not cut to three', '它的 10 帧等待不会被切成 3 帧')}</text>{/if}
        </g>
        <g data-tail-s>
          <rect x={phone ? 18 : 375} y={phone ? 156 : 106} width={phone ? 264 : 315} height={phone ? 82 : 150} rx="8" fill="var(--gen-soft)" stroke="var(--gen)" stroke-width={(phase >= 2 && phase <= 4) || phase === 5 ? 3 : 1} />
          <text x={phone ? 30 : 393} y={phone ? 176 : 132} class="small strong">S · {tailSArrived ? 'done' : 'ongoing'} · {tailSPending} pending</text>
          <text x={phone ? 30 : 393} y={phone ? 198 : 164} class="code">{tailSArrived ? `${MOSS_STREAM_S_SHORT_TAIL} < floor ${MOSS_STREAM_JOIN_FLOOR_FRAMES} → ${t('short tail', '短尾')}` : t('last 3 frames not here yet', '最后 3 帧尚未到达')}</text>
          <text x={phone ? 30 : 393} y={phone ? 220 : 198} class="result">{tailDecoded ? t('decoded alone · T=3', '单独解码 · T=3') : phase >= 3 ? t('selected alone · decode next', '只选 S · 随后解码') : tailSArrived ? t('waiting for participant selection', '等待选择参与者') : t('waiting for the last 3 frames', '等待最后 3 帧')}</text>
          {#if !phone}<text x="393" y="230" class="code">{phase >= 3 ? 'participants = {S}' : 'participants = pending'}</text>{/if}
        </g>
        <g data-tail-outcome opacity={tailDecoded ? 1 : 0.12}>
          <text x={W / 2} y={phone ? 250 : 302} text-anchor="middle" class="result">S: {chunks(MOSS_STREAM_S_CHUNKS)} = {MOSS_STREAM_S_FRAME_COUNT} · R: {MOSS_STREAM_R_PENDING_AT_TAIL} pending</text>
          <text x={W / 2} y={phone ? 272 : 334} text-anchor="middle" class="code">{tailComplete ? `slot ${MOSS_STREAM_S_SLOT} released + reset · ${MOSS_STREAM_DEFAULT_INITIAL_FRAMES}+${MOSS_STREAM_SHARED_FRAMES}+${MOSS_STREAM_S_SHORT_TAIL}=${MOSS_STREAM_S_FRAME_COUNT}` : t(phone ? 'audio → empty → slot release' : 'audio before result · slot release follows the empty buffer', phone ? '声音 → 清空 → 释放 slot' : '声音先于结果 · 缓冲区归零后才释放 slot')}</text>
        </g>
        <text x={W / 2} y={phone ? 292 : 452} text-anchor="middle" class="result" opacity={tailQuestionReady ? 1 : 0}>{t(phone ? 'Earlier: slots full. What happens to U?' : 'Earlier, while both state slots are occupied, what happens when U arrives?', phone ? '更早时 slot 已满，U 会怎样？' : '更早时两个状态 slot 都被占用，U 到来后会怎样？')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'arrival D · short tails may share; S is alone' : 'constructed arrival D · the special set can hold several short tails; this one holds S', phone ? '到达 D · 短尾可同批；本例只有 S' : '构造到达 D · 特殊集合可容多个短尾；本例只有 S')}</text>

      {:else if cur.scene === 'starved'}
        <text x={phone ? 18 : 30} y={phone ? 38 : 58} class="small">{t(phone ? 'slot=None → U cannot join' : 'slot = None excludes U from slotted participant selection', phone ? 'slot=None → U 不能参与' : 'slot = None 让 U 不能进入有 slot 的参与者集合')}</text>
        <text x={phone ? 18 : 30} y={phone ? 54 : 80} class="small">{t(phone ? 'release waits for the next input' : 'a released slot is retried on ingestion, not by release alone', phone ? '释放后等下次输入重试' : '空出的 slot 等下一次输入时重试，不会在释放时自动领取')}</text>
        <g data-starved-slots>
          <rect x={phone ? 18 : 30} y={phone ? 66 : 102} width={phone ? 126 : 315} height={phone ? 38 : 64} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 30 : 48} y={phone ? 90 : 140} class="code strong">{phone ? `slot ${MOSS_STREAM_R_SLOT} R · ${MOSS_STREAM_R_PENDING_AT_TAIL}` : `slot ${MOSS_STREAM_R_SLOT} → R · ${MOSS_STREAM_R_PENDING_AT_TAIL} pending`}</text>
          <rect x={phone ? 156 : 375} y={phone ? 66 : 102} width={phone ? 126 : 315} height={phone ? 38 : 64} rx="8" fill={slotReleased ? 'var(--bg)' : 'var(--gen-soft)'} stroke={slotReleased ? 'var(--line)' : 'var(--gen)'} />
          <text x={phone ? 166 : 393} y={phone ? 90 : 140} class="code strong">{phone ? `slot ${MOSS_STREAM_S_SLOT} ${slotReleased ? t('free', '空闲') : 'S'}` : `slot ${MOSS_STREAM_S_SLOT} → ${slotReleased ? t('free', '空闲') : 'S'}`}</text>
        </g>
        <g data-starved-u>
          <rect x={phone ? 18 : 30} y={phone ? 116 : 188} width={phone ? 264 : 660} height={phone ? 70 : 100} rx="8" fill="var(--bg)" stroke={phase === 0 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 0 ? 3 : 1} />
          <text x={phone ? 30 : 48} y={phone ? 136 : 214} class="small strong">new U · done · {starvedUPending} pending · slot=None</text>
          <text x={phone ? 30 : 48} y={phone ? 158 : 244} class="code">{MOSS_STREAM_U_FRAME_COUNT} ≥ initial {MOSS_STREAM_DEFAULT_INITIAL_FRAMES} · {slotReleased ? t(phone ? 'free slot · no new U chunk' : 'free slot exists, but no new U chunk arrived', phone ? '有空 slot · 无新 U 帧' : '已有空 slot，但 U 没有新帧到达') : t(phone ? 'slots full → no stream' : 'both slots occupied → no stream message', phone ? 'slot 已满 → 无 stream' : '两个 slot 都占用 → 没有 stream 消息')}</text>
          <text x={phone ? 30 : 48} y={phone ? 178 : 270} class="small">{starvationFallbackReady ? t('former 8 frames keep their order in [8,12]', '原来的 8 帧在 [8,12] 中保持顺序') : t('frames stay in arrival order inside U.pending', '帧按到达顺序留在 U.pending')}</text>
        </g>
        <g data-starved-fallback opacity={starvationFallbackReady ? 1 : 0.12}>
          <rect x={phone ? 18 : 30} y={phone ? 198 : 310} width={phone ? 264 : 660} height={phone ? 58 : 76} rx="8" fill="var(--bg)" stroke={phase === 3 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 3 ? 3 : 1} />
          <text x={phone ? 30 : 48} y={phone ? 220 : 336} class="result">{t(phone ? 'before: 8' : 'U.pending (8 before)')} → [{MOSS_STREAM_U_INPUT_SHAPE.join(',')}] → {t('full-sequence decode', '整段解码')}</text>
          <text x={phone ? 30 : 48} y={phone ? 242 : 364} class="code">{chunks(MOSS_STREAM_U_CHUNKS)} = {MOSS_STREAM_U_FRAME_COUNT} {t(phone ? 'frames · one whole decode' : 'frames in one non-streaming waveform chunk', phone ? '帧 · 一次整段解码' : '帧组成一个非 streaming 波形块')}</text>
        </g>
        <text x={W / 2} y={phone ? 278 : 414} text-anchor="middle" class="code" opacity={starvedRContinues ? 1 : 0}>R: {chunks(MOSS_STREAM_R_CHUNKS.slice(0, 3))} = {MOSS_R_FRAME_COUNT - MOSS_STREAM_R_FINAL_FRAMES} · {t(`${MOSS_STREAM_R_FINAL_FRAMES} still to arrive`, `还有 ${MOSS_STREAM_R_FINAL_FRAMES} 帧未到`)}</text>
        <text x={W / 2} y={phone ? 296 : 452} text-anchor="middle" class="result" opacity={starvedQuestionReady ? 1 : 0}>{t(phone ? 'Drain R without a second copy?' : 'How does R drain its last frames without a second copy?', phone ? 'R 怎样排空且不复制？' : 'R 怎样排空最后几帧，又不复制一遍？')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed U · no borrowed slot' : 'constructed starvation · U borrows no slot and resets none', phone ? '构造 U · 不借用 slot' : '构造的 slot 不足 · U 不借用也不重置其他 slot')}</text>

      {:else}
        <text x={phone ? 18 : 30} y={phone ? 38 : 58} class="small">{t(`done makes pending frames due below threshold ${MOSS_STREAM_STEADY_FRAMES}`, `done 让等待帧低于门槛 ${MOSS_STREAM_STEADY_FRAMES} 也到期`)}</text>
        <text x={phone ? 18 : 30} y={phone ? 54 : 80} class="small">{t(phone ? 'audio before result · no full replay' : 'audio chunks precede the terminal result · no whole-utterance replay', phone ? '声音先于结果 · 不重放整段' : '声音块先于终止结果 · 不再重放整段声音')}</text>
        <g data-final-r>
          <rect x={phone ? 18 : 30} y={phone ? 62 : 102} width={phone ? 264 : 660} height={phone ? 82 : 108} rx="8" fill="var(--accent-soft)" stroke={phase <= 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 3 : 1} />
          <text x={phone ? 30 : 48} y={phone ? 82 : 128} class="small strong">R · done · {finalDrained ? 0 : MOSS_STREAM_R_FINAL_FRAMES} pending · threshold {MOSS_STREAM_STEADY_FRAMES}</text>
          <text x={phone ? 30 : 48} y={phone ? 104 : 158} class="result">{finalDrained ? (finalReleased ? t(`T=${MOSS_STREAM_R_FINAL_FRAMES} → pending 0 → slot ${MOSS_STREAM_R_SLOT} released`, `T=${MOSS_STREAM_R_FINAL_FRAMES} → 等待 0 → 释放 slot ${MOSS_STREAM_R_SLOT}`) : t(`T=${MOSS_STREAM_R_FINAL_FRAMES} → pending 0 · slot ${MOSS_STREAM_R_SLOT} still leased`, `T=${MOSS_STREAM_R_FINAL_FRAMES} → 等待 0 · slot ${MOSS_STREAM_R_SLOT} 仍持有`)) : t(`T=${MOSS_STREAM_R_FINAL_FRAMES} · done makes this final chunk due`, `T=${MOSS_STREAM_R_FINAL_FRAMES} · done 让最后一块到期`)}</text>
          <text x={phone ? 30 : 48} y={phone ? 126 : 188} class="code">R {chunks(MOSS_STREAM_R_CHUNKS)} = {MOSS_R_FRAME_COUNT} · {finalResultReady ? t('audio complete → result', '声音完成 → 结果') : finalReleased ? t('result comes next', '随后发结果') : finalDrained ? t('result waits for slot release', '结果等待释放 slot') : t(phone ? 'wait: pending 0' : 'result waits for the empty buffer', phone ? '先等缓冲区归零' : '结果等待缓冲区排空')}</text>
        </g>
        <g data-final-identities opacity={finalIdentitiesReady ? 1 : 0.12}>
          <rect x={phone ? 18 : 30} y={phone ? 150 : 240} width={phone ? 264 : 200} height={phone ? 34 : 104} rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 30 : 48} y={phone ? 166 : 268} class="code strong">request_id=R · {MOSS_R_FRAME_COUNT} frames</text>
          <text x={phone ? 30 : 48} y={phone ? 180 : 296} class="small">{chunks(MOSS_STREAM_R_CHUNKS)} · float32 stereo</text>
          {#if !phone}<text x="48" y="324" class="tag">{t('only R waveform messages', '只拼接 R 的波形消息')}</text>{/if}
          <rect x={phone ? 18 : 260} y={phone ? 190 : 240} width={phone ? 264 : 200} height={phone ? 34 : 104} rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x={phone ? 30 : 278} y={phone ? 206 : 268} class="code strong">request_id=S · {MOSS_STREAM_S_FRAME_COUNT} frames</text>
          <text x={phone ? 30 : 278} y={phone ? 220 : 296} class="small">{chunks(MOSS_STREAM_S_CHUNKS)} · float32 stereo</text>
          {#if !phone}<text x="278" y="324" class="tag">{t('only S waveform messages', '只拼接 S 的波形消息')}</text>{/if}
          <rect x={phone ? 18 : 490} y={phone ? 230 : 240} width={phone ? 264 : 200} height={phone ? 34 : 104} rx="7" fill="var(--bg)" stroke="var(--fg)" />
          <text x={phone ? 30 : 508} y={phone ? 246 : 268} class="code strong">request_id=U · {MOSS_STREAM_U_FRAME_COUNT} frames</text>
          <text x={phone ? 30 : 508} y={phone ? 260 : 296} class="small">{chunks(MOSS_STREAM_U_CHUNKS)} · float32 stereo</text>
          {#if !phone}<text x="508" y="324" class="tag">{t('one full-sequence waveform', '一个整段解码波形')}</text>{/if}
        </g>
        <text x={W / 2} y={phone ? 276 : 388} text-anchor="middle" class="small strong" opacity={finalRecapReady ? 1 : 0}>{t(phone ? 'duration guides · boundaries differ' : 'duration guides generation · transport and decode boundaries differ', phone ? 'duration 引导 · 边界各自独立' : 'duration 引导生成 · 传输与解码边界各自独立')}</text>
        <text x={W / 2} y={phone ? 290 : 414} text-anchor="middle" class="code" opacity={finalRecapReady ? 1 : 0}>{t(phone ? 'ordered · consume once · own PCM' : 'ordered input · accepted prefixes consumed once · request_id selects each PCM', phone ? '有序 · 只消费一次 · 各自 PCM' : '有序输入 · 接受的前缀只消费一次 · request_id 选定各自 PCM')}</text>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'no upstream duplicate/gap checker' : 'no sequence checker detects an upstream duplicate or gap', phone ? '不检查上游重复或缺帧' : '没有序列检查器发现上游重复或缺帧')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'float32 here · PCM16 in Ch. 29 Step 6' : 'internal float32 PCM · Ch. 29 Step 6 converts to PCM16 later', phone ? '这里 float32 · 第 29 章第 6 步转 PCM16' : '内部 float32 PCM · 第 29 章第 6 步随后才转 PCM16')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 13px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .tag { font-size: 11px; fill: var(--fg); }
  .footnote { font-size: 12px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .result { font-size: 11px; }
    .code { font-size: 10px; }
    .tag { font-size: 10px; }
    .footnote { font-size: 11px; }
    :global(.controls .buttons .chapter) { max-width: 50%; }
    :global(.viz > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 2); }
  }
</style>
