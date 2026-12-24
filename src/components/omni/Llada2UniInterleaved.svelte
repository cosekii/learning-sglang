<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    LLADA_INTERLEAVED_DEFAULT_MAX_FRAMES,
    LLADA_INTERLEAVED_REJECT_MAX_FRAMES,
    LLADA_INTERLEAVED_FIXTURE_MAX_FRAMES,
    LLADA_INTERLEAVED_DISPATCH_CAP,
    LLADA_INTERLEAVED_FIXTURE_ESTIMATE,
    LLADA_INTERLEAVED_DEFAULT_ESTIMATE,
    LLADA_INTERLEAVED_REJECT_ESTIMATE,
    LLADA_INTERLEAVED_GRID_H,
    LLADA_INTERLEAVED_GRID_W,
    LLADA_INTERLEAVED_GRID_TOKENS,
    LLADA_INTERLEAVED_MAX_IMAGE_TOKENS,
    LLADA_INTERLEAVED_IMAGE_MAX_NEW_TOKENS,
    LLADA_INTERLEAVED_SOI_ID,
    LLADA_INTERLEAVED_EOI_ID,
    LLADA_INTERLEAVED_BOI_ID,
    LLADA_INTERLEAVED_H_ID,
    LLADA_INTERLEAVED_W_ID,
    LLADA_INTERLEAVED_FIRST_THINK,
    LLADA_INTERLEAVED_SECOND_THINK,
    LLADA_INTERLEAVED_CLOSING_THINK,
    LLADA_INTERLEAVED_FRAME_IDS,
    LLADA_INTERLEAVED_COMPLETED_FRAMES,
    LLADA_INTERLEAVED_FINAL_SEGMENTS,
    LLADA_INTERLEAVED_EMISSION_BATCHES,
    LLADA_INTERLEAVED_MESSAGE_CONTENT,
  } from '../../omni/numbers';

  type Scene = 'admission' | 'header' | 'frame' | 'fork' | 'queue' | 'slots' | 'response';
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
  const steps: Step[] = [{
    scene: 'admission',
    caption: 'The server estimates 3F+2 dispatches before starting. Ten pass; eleven fail.',
    captionZh: '开始前，服务器按 3F+2 估算 dispatch。10 帧通过；11 帧被拒绝。',
    title: 'ADMISSION ESTIMATE · 3F+2 ≤ CAP 32',
    titleZh: '准入估算 · 3F+2 ≤ 上限 32',
    phoneTitle: '3F+2 · CAP 32',
    phoneTitleZh: '3F+2 · 上限 32',
    phases: ['request', 'formula', 'fixture', 'default', 'reject', 'question'],
  }, {
    scene: 'header',
    caption: 'An exact header opens a 2×3 grid. Text 71 stays outside it.',
    captionZh: '严格的图像头打开 2×3 网格。文字 71 不属于头部。',
    title: 'EXACT HEADER · TEXT 71 + 2×3 GRID',
    titleZh: '严格图像头 · 文字 71＋2×3 网格',
    phoneTitle: 'HEADER · 2×3 GRID',
    phoneTitleZh: '图像头 · 2×3 网格',
    phases: ['input', 'suffix', 'map', 'grid', 'budget', 'question'],
  }, {
    scene: 'frame',
    caption: 'Six image IDs fill the grid. The state then appends EOI, not the model.',
    captionZh: '六个图像 ID 填满网格。随后由状态追加 EOI，不是模型生成。',
    title: 'SIX IDS FILL GRID · STATE APPENDS EOI',
    titleZh: '六个 ID 填满网格 · state 追加 EOI',
    phoneTitle: '6 IDS → GRID → EOI',
    phoneTitleZh: '6 个 ID → 网格 → EOI',
    phases: ['input', 'result', 'fill', 'remaining', 'eoi', 'close'],
  }, {
    scene: 'fork',
    caption: 'For frame 1, the adapter dispatches next-text THINK and PNG DECODE together. Their inputs differ.',
    captionZh: '首帧完成后，adapter 同时派出文字 THINK 和 PNG DECODE。两者输入不同。',
    title: 'ONE FRAME · TWO DISPATCHES · TWO INPUTS',
    titleZh: '一帧完成 · 两项 dispatch · 两份输入',
    phoneTitle: 'F1 → THINK + DECODE',
    phoneTitleZh: '首帧 → THINK＋DECODE',
    phases: ['source', 'snapshot', 'think', 'decode', 'both', 'question'],
  }, {
    scene: 'queue',
    caption: 'Frame 2 waits while PNG 1 decodes. THINK still writes 72 and 75.',
    captionZh: 'PNG 1 解码时，第 2 帧排队。THINK 仍写出 72 和 75。',
    title: 'ONE ACTIVE PNG · FRAME 2 QUEUES · TEXT 72 + 75',
    titleZh: '每次一张 PNG · 第 2 帧排队 · 文字 72＋75',
    phoneTitle: '1 PNG · F2 QUEUES',
    phoneTitleZh: '1 张 PNG · 第 2 帧排队',
    phases: ['active', 'text72', 'waiting', 'closing', 'done', 'question'],
  }, {
    scene: 'slots',
    caption: 'PNG 1 starts DECODE 2, then releases image 1 with text 72. PNG 2 releases image 2 with text 75.',
    captionZh: 'PNG 1 启动 DECODE 2，再按序发出图片 1 和文字 72。PNG 2 发出图片 2 和文字 75。',
    title: 'TWO PNG RETURNS → FIVE ORDERED OUTPUTS',
    titleZh: '两次 PNG 返回 → 五个有序输出',
    phoneTitle: 'SLOTS · 5 OUTPUTS',
    phoneTitleZh: '有序 slot · 五个输出',
    phases: ['before', 'first-png', 'decode-two', 'first-output', 'second-png', 'second-output', 'question'],
  }, {
    scene: 'response',
    caption: 'The response keeps five ordered segments. Its content joins only the three text segments: 717275.',
    captionZh: '响应保留五个有序 segment。content 只拼接三段文字：717275。',
    title: 'FIVE ORDERED SEGMENTS · TEXT-ONLY CONTENT',
    titleZh: '五个有序 segment · 纯文字 content',
    phoneTitle: '5 SEGMENTS',
    phoneTitleZh: '5 个 segment · 纯文字',
    phases: ['outputs', 'segments', 'text-slots', 'content', 'message', 'question'],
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
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => (phone = query.matches);
    const updateMotion = () => (reducedMotion = motionQuery.matches);
    update();
    updateMotion();
    query.addEventListener('change', update);
    motionQuery.addEventListener('change', updateMotion);
    return () => {
      query.removeEventListener('change', update);
      motionQuery.removeEventListener('change', updateMotion);
    };
  });

  const PHASE_MS = 1100, REST_MS = 2200;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = cur.phases.length;
    phase = 0;
    if (reducedMotion) { phase = count - 1; return; }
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
  const H = $derived(phone ? (cur.scene === 'response' ? 320 : cur.scene === 'slots' ? 360 : cur.scene === 'queue' ? 350 : cur.scene === 'admission' || cur.scene === 'fork' ? 360 : 340) : 500);
  const show = (at: number) => phase >= at ? 1 : 0;
  const ink = (at: number) => phase === at ? 'var(--accent)' : 'var(--fg)';
  const headerRecord = $derived(phase === 0 ? t('suffix = unchecked · H = ? · W = ?', '后缀 = 未检查 · H = ? · W = ?')
    : phase === 1 ? t('suffix = SOI/H/W/BOI ✓', '后缀 = SOI/H/W/BOI ✓')
    : phase === 2 ? t('H = 2 (height) · W = 3 (width)', 'H = 2（高）· W = 3（宽）')
    : phase === 3 ? t('text = 71 · remaining = 6', '文字 = 71 · remaining = 6')
    : phase === 4 ? t('grid ✓ · end-marker budget ✓', '网格 ✓ · 结尾标记预算 ✓')
    : 'phase = image · remaining = 6');
  const slotStates = [
    ['emitted', 'pending', 'held', 'pending', 'held'],
    ['emitted', 'PNG ready', 'held', 'pending', 'held'],
    ['emitted', 'PNG ready', 'held', 'pending', 'held'],
    ['emitted', 'emitted', 'emitted', 'pending', 'held'],
    ['emitted', 'emitted', 'emitted', 'PNG ready', 'held'],
    ['emitted', 'emitted', 'emitted', 'emitted', 'emitted'],
    ['emitted', 'emitted', 'emitted', 'emitted', 'emitted'],
  ] as const;
  const slots = $derived(LLADA_INTERLEAVED_FINAL_SEGMENTS.map((segment, index) => ({
    ...segment,
    state: slotStates[phase][index],
    changed: (phase === 1 && index === 1) || (phase === 3 && (index === 1 || index === 2))
      || (phase === 4 && index === 3) || (phase === 5 && (index === 3 || index === 4)),
  })));
  const slotsRun = $derived(phase === 0
    ? { decoding: 'png1', waiting: 'frame2', status: phone ? 'PNG 1 active · waiting = [F2]' : 'PNG 1 active · waiting = [frame 2]' }
    : phase === 1
      ? { decoding: 'none', waiting: 'frame2', status: phone ? 'decoding = none · waiting = [F2]' : 'PNG 1 returned · decoding = none · waiting = [frame 2]' }
      : phase <= 3
        ? { decoding: 'png2', waiting: 'empty', status: 'DECODE 2 active · waiting = []' }
        : phase === 4
          ? { decoding: 'none', waiting: 'empty', status: phone ? 'decoding = none · waiting = []' : 'PNG 2 returned · decoding = none · waiting = []' }
          : { decoding: 'none', waiting: 'empty', status: 'DECODE 2 done · waiting = []' });
  const emissionSummary = [
    `[${LLADA_INTERLEAVED_EMISSION_BATCHES[0].map((segment) => segment.label).join(' + ')}] · PNG 1 → DECODE 2 → [${LLADA_INTERLEAVED_EMISSION_BATCHES[1].map((segment) => segment.label).join(' + ')}]`,
    `PNG 2 → [${LLADA_INTERLEAVED_EMISSION_BATCHES[2].map((segment) => segment.label).join(' + ')}]`,
  ];
  const responseTextIndexes = LLADA_INTERLEAVED_FINAL_SEGMENTS
    .map((segment, index) => ({ ...segment, index }))
    .filter((segment) => segment.kind === 'text')
    .map((segment) => segment.index);
  const responseTextFormula = `${LLADA_INTERLEAVED_FINAL_SEGMENTS
    .filter((segment) => segment.kind === 'text')
    .map((segment) => `"${segment.label}"`)
    .join(' + ')} = "${LLADA_INTERLEAVED_MESSAGE_CONTENT}"`;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} data-scene={cur.scene}>
      <defs>
        <marker id="arrow-line" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 0 L 10 5 L 0 10 z" fill="var(--line)" />
        </marker>
      </defs>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      <text x={phone ? 16 : 30} y={phone ? 18 : 32} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      {#if phase >= 1}
      <rect x={phone ? 16 : 30} y={phone ? 30 : 46} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 32 : 46} y={phone ? 40 : 58} class="tiny strong">{t('BLUE = current state change', '蓝色 = 当前状态变化')}</text>
      {/if}

      {#if cur.scene === 'admission'}
      <g data-admission-request>
        <rect x={phone ? 16 : 40} y={phone ? 52 : 82} width={phone ? 268 : 640} height={phone ? 48 : 64} rx="8" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 28 : 56} y={phone ? 72 : 106} class="result">INPUT · max_frames = F = {t('picture cap', '图片上限')}</text>
        <text x={phone ? 28 : 56} y={phone ? 90 : 130} class="code">dispatch = {t('one stage job', '一项 stage 工作')} · cap = {LLADA_INTERLEAVED_DISPATCH_CAP}</text>
      </g>
      <text x={phone ? 18 : 42} y={phone ? 114 : 164} class="tiny">{t('PREPARE = set up · THINK = write IDs', 'PREPARE = 准备 · THINK = 写 ID')}</text>
      <text x={phone ? 18 : 42} y={phone ? 130 : 184} class="tiny">{t('DECODE = Ch.39 picture decoder', 'DECODE = 第 39 章图片解码器')}</text>
      <g opacity={show(1)} data-admission-formula>
        <text x={W / 2} y={phone ? 150 : 214} text-anchor="middle" class="result" fill={ink(1)}>{phone ? 'F × (text + image + PNG DECODE) = 3F' : '1 PREPARE + F × (text THINK + image THINK + PNG DECODE) + 1 closing text THINK'}</text>
        <text x={W / 2} y={phone ? 168 : 238} text-anchor="middle" class="result" fill={ink(1)}>{phone ? '1 PREPARE + 1 close + 3F = 3F+2' : 'phases_needed(F) = 3F + 2'}</text>
      </g>
      <g data-admission-row="fixture" data-state={phase >= 2 ? 'estimated' : 'pending'}>
        <rect x={phone ? 28 : 70} y={phone ? 186 : 264} width={phone ? 244 : 580} height={phone ? 38 : 52} rx="7" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 40 : 86} y={phone ? 201 : 284} class="tiny strong">PUBLIC FIXTURE · F={LLADA_INTERLEAVED_FIXTURE_MAX_FRAMES}</text>
        <text x={phone ? 40 : 220} y={phone ? 217 : 304} class="result">{phase >= 2 ? `3×3+2=${LLADA_INTERLEAVED_FIXTURE_ESTIMATE} ≤ 32 · ${t('START PREPARE', '启动 PREPARE')}` : 'estimate = ? · decision = pending'}</text>
      </g>
      <g data-admission-row="default" data-state={phase >= 3 ? 'estimated' : 'pending'}>
        <rect x={phone ? 28 : 70} y={phone ? 230 : 328} width={phone ? 244 : 580} height={phone ? 38 : 52} rx="7" fill={phase === 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 40 : 86} y={phone ? 245 : 348} class="tiny strong">DEFAULT CONFIG · F={LLADA_INTERLEAVED_DEFAULT_MAX_FRAMES}</text>
        <text x={phone ? 40 : 220} y={phone ? 261 : 368} class="result">{phase >= 3 ? `3×10+2=${LLADA_INTERLEAVED_DEFAULT_ESTIMATE} ≤ 32 · ${t('PASS', '通过')}` : 'estimate = ? · decision = pending'}</text>
      </g>
      <g data-admission-row="reject" data-state={phase >= 4 ? 'estimated' : 'pending'}>
        <rect x={phone ? 28 : 70} y={phone ? 274 : 392} width={phone ? 244 : 580} height={phone ? 38 : 52} rx="7" fill={phase === 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 40 : 86} y={phone ? 289 : 412} class="tiny strong">PUBLIC REJECTION · F={LLADA_INTERLEAVED_REJECT_MAX_FRAMES}</text>
        <text x={phone ? 40 : 220} y={phone ? 305 : 432} class="result">{phase >= 4 ? `3×11+2=${LLADA_INTERLEAVED_REJECT_ESTIMATE} > 32 · ${t('REJECT', '拒绝')}` : 'estimate = ? · decision = pending'}</text>
      </g>
      <text x={W / 2} y={phone ? 332 : 468} text-anchor="middle" class="result" fill={ink(5)} opacity={show(5)}>{t('Next: what does the first THINK return?', '下一问：第一次 THINK 返回什么？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote" opacity={show(2)}>{phone ? t('Estimate ≠ actual dispatch count', '估算 ≠ 实际 dispatch 次数') : t('Admission estimate, not a worst-case bound: partial image results can require more THINK dispatches.', '这是准入估算，不是最坏情况上限：图像分批返回会增加 THINK dispatch。')}</text>
      {/if}

      {#if cur.scene === 'header'}
      <g data-header-input data-state={['raw', 'suffix-checked', 'dimensions-mapped', 'parsed', 'budget-checked', 'image'][phase]}>
        <text x={phone ? 18 : 42} y={phone ? 64 : 84} class="small strong">THINK 1 · {t('public token IDs', '公开 token ID')}</text>
        <rect x={phone ? 16 : 40} y={phone ? 72 : 96} width={phone ? 268 : 640} height={phone ? 70 : 82} rx="8" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke="var(--accent)" />
        <text x={W / 2} y={phone ? 96 : 126} text-anchor="middle" class="result">[{LLADA_INTERLEAVED_FIRST_THINK.join(' | ')}]</text>
        <text data-header-record x={W / 2} y={phone ? 124 : 156} text-anchor="middle" class="code" fill={phase >= 1 ? 'var(--accent)' : 'var(--fg)'}>{headerRecord}</text>
      </g>
      <g opacity={show(1)}>
        <text x={W / 2} y={phone ? 160 : 198} text-anchor="middle" class="result">71 | SOI / H / W / BOI</text>
        <text x={W / 2} y={phone ? 178 : 220} text-anchor="middle" class="code">{phone ? 'SOI = image start · BOI = image begin' : 'SOI = <|image|> = image start · BOI = <boi> = image begin'}</text>
      </g>
      <g data-header-map opacity={show(2)}>
        <text x={phone ? 24 : 70} y={phone ? 202 : 252} class="code">{LLADA_INTERLEAVED_SOI_ID} → SOI</text>
        <text x={phone ? 170 : 230} y={phone ? 202 : 252} class="code">{LLADA_INTERLEAVED_BOI_ID} → BOI</text>
        <text x={phone ? 24 : 390} y={phone ? 220 : 252} class="code">{LLADA_INTERLEAVED_H_ID} → H = {LLADA_INTERLEAVED_GRID_H}{phone ? ' height' : ''}</text>
        <text x={phone ? 170 : 550} y={phone ? 220 : 252} class="code">{LLADA_INTERLEAVED_W_ID} → W = {LLADA_INTERLEAVED_GRID_W}{phone ? ' width' : ''}</text>
      </g>
      <g data-header-text opacity={show(3)}>
        <rect x={phone ? 18 : 54} y={phone ? 236 : 300} width={phone ? 100 : 190} height={phone ? 48 : 82} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 68 : 149} y={phone ? 258 : 332} text-anchor="middle" class="result">text 71</text>
        <text x={phone ? 68 : 149} y={phone ? 276 : 356} text-anchor="middle" class="tiny">{t('emitted first', '先发出')}</text>
      </g>
      <g data-header-grid opacity={show(3)}>
        <text x={phone ? 142 : 330} y={phone ? 242 : 306} class="small strong">{LLADA_INTERLEAVED_GRID_H} × {LLADA_INTERLEAVED_GRID_W} = {LLADA_INTERLEAVED_GRID_TOKENS} {t('empty cells', '个空格')}</text>
        {#each LLADA_INTERLEAVED_FRAME_IDS as _, i}
        <rect x={(phone ? 142 : 330) + (i % 3) * (phone ? 42 : 82)} y={(phone ? 250 : 320) + Math.floor(i / 3) * (phone ? 28 : 48)} width={phone ? 36 : 72} height={phone ? 22 : 40} rx="4" fill="var(--bg)" stroke="var(--line)" />
        <text x={(phone ? 160 : 366) + (i % 3) * (phone ? 42 : 82)} y={(phone ? 266 : 346) + Math.floor(i / 3) * (phone ? 28 : 48)} text-anchor="middle" class="code">?</text>
        {/each}
      </g>
      <g opacity={show(4)}>
        <text x={W / 2} y={phone ? 318 : 424} text-anchor="middle" class="code">{phone ? `${LLADA_INTERLEAVED_GRID_TOKENS}≤${LLADA_INTERLEAVED_MAX_IMAGE_TOKENS.toLocaleString('en-US')} · ${LLADA_INTERLEAVED_GRID_TOKENS}+1≤${LLADA_INTERLEAVED_IMAGE_MAX_NEW_TOKENS.toLocaleString('en-US')} · +1 = state end marker` : `grid: ${LLADA_INTERLEAVED_GRID_TOKENS} ≤ ${LLADA_INTERLEAVED_MAX_IMAGE_TOKENS.toLocaleString('en-US')} · generation: ${LLADA_INTERLEAVED_GRID_TOKENS}+1 ≤ ${LLADA_INTERLEAVED_IMAGE_MAX_NEW_TOKENS.toLocaleString('en-US')} · +1 = state end marker`}</text>
      </g>
      <text x={W / 2} y={phone ? 334 : 456} text-anchor="middle" class="result" fill={ink(5)} opacity={show(5)}>phase = image · remaining = {LLADA_INTERLEAVED_GRID_TOKENS} · {t('what ends the grid?', '网格怎样结束？')}</text>
      {/if}

      {#if cur.scene === 'frame'}
      <text x={phone ? 18 : 42} y={phone ? 70 : 88} class="small strong">IMAGE 1 · {t('one public result fills all six cells', '一个公开结果同时填满六格')}</text>
      <g data-frame-result data-state={phase >= 1 ? 'received' : 'pending'}>
        <rect x={phone ? 16 : 46} y={phone ? 82 : 104} width={phone ? 268 : 628} height={phone ? 56 : 68} rx="8" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
        <text x={W / 2} y={phone ? 105 : 130} text-anchor="middle" class="code">{phase >= 1 ? LLADA_INTERLEAVED_FRAME_IDS.slice(0, 3).join(', ') : 'image result = pending'}</text>
        <text x={W / 2} y={phone ? 125 : 154} text-anchor="middle" class="code">{phase >= 1 ? LLADA_INTERLEAVED_FRAME_IDS.slice(3).join(', ') : 'IDs = ?'}</text>
      </g>
      <g data-frame-grid data-state={phase >= 2 ? 'filled' : 'empty'}>
        {#each LLADA_INTERLEAVED_FRAME_IDS as id, i}
        <rect x={(phone ? 34 : 96) + (i % 3) * (phone ? 78 : 180)} y={(phone ? 154 : 202) + Math.floor(i / 3) * (phone ? 42 : 66)} width={phone ? 70 : 164} height={phone ? 34 : 54} rx="5" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
        <text x={(phone ? 69 : 178) + (i % 3) * (phone ? 78 : 180)} y={(phone ? 176 : 235) + Math.floor(i / 3) * (phone ? 42 : 66)} text-anchor="middle" class="code">{phase >= 2 ? id : '?'}</text>
        {/each}
      </g>
      <text data-frame-remaining x={W / 2} y={phone ? 250 : 360} text-anchor="middle" class="result" fill={ink(3)}>remaining = {phase >= 3 ? 0 : LLADA_INTERLEAVED_GRID_TOKENS}</text>
      <g data-frame-eoi data-state={phase >= 4 ? 'appended' : 'pending'}>
        <rect x={phone ? 24 : 108} y={phone ? 264 : 382} width={phone ? 252 : 504} height={phone ? 38 : 48} rx="7" fill={phase === 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
        <text x={W / 2} y={phone ? 288 : 412} text-anchor="middle" class="result">{phase >= 4 ? `state appends EOI = <|/image|> = ${LLADA_INTERLEAVED_EOI_ID}` : 'EOI = not appended'}</text>
      </g>
      <text x={W / 2} y={phone ? 312 : 456} text-anchor="middle" class="result" fill={ink(5)}>emit_frame = {phase >= 5 ? 'true' : 'false'}{#if phase >= 5} · {phone ? t('queued for PNG DECODE', '排队等待 PNG DECODE') : t('UMM adapter queues PNG DECODE · not caller output', 'UMM adapter 排队 PNG DECODE · 不是发给调用方')}{/if}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote" opacity={show(4)}>{t('The grid count ends the image; EOI joins the prompt afterward.', '网格数量结束图片；随后 EOI 才加入 prompt。')}</text>
      {/if}

      {#if cur.scene === 'fork'}
      <g data-fork-source>
        <rect x={phone ? 16 : 40} y={phone ? 52 : 82} width={phone ? 268 : 640} height={phone ? 56 : 70} rx="8" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
        <text x={W / 2} y={phone ? 72 : 106} text-anchor="middle" class="result">FRAME 1 ✓ · emit_frame = true</text>
        <text x={W / 2} y={phone ? 94 : 132} text-anchor="middle" class="code">{phone ? t('full state = old IDs + 6 image IDs + EOI', '完整状态 = 旧 ID＋6 图像 ID＋EOI') : t('full request state = earlier IDs + 6 image IDs + EOI', '完整请求状态 = 旧 ID＋6 个图像 ID＋EOI')}</text>
      </g>
      {#if !phone}
      <path d="M 525 152 L 525 186" fill="none" stroke="var(--line)" stroke-width="2" marker-end="url(#arrow-line)" opacity={show(1)} />
      <path d="M 195 152 L 195 186" fill="none" stroke="var(--line)" stroke-width="2" marker-end="url(#arrow-line)" opacity={show(2)} />
      {/if}
      <g data-fork-snapshot data-state={phase >= 3 ? 'dispatched' : phase >= 1 ? 'ready' : 'pending'} opacity={show(1)}>
        <rect x={phone ? 16 : 370} y={phone ? 198 : 190} width={phone ? 268 : 310} height={phone ? 80 : 170} rx="8" fill={phase === 1 || phase === 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 1 || phase === 3 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 150 : 525} y={phone ? 218 : 220} text-anchor="middle" class="result">FRAME SNAPSHOT</text>
        <text x={phone ? 150 : 525} y={phone ? 236 : 248} text-anchor="middle" class="tiny">{t("one frame's decode input · no EOI or full prompt", '一帧的解码输入 · 无 EOI 或完整 prompt')}</text>
        <text x={phone ? 150 : 525} y={phone ? 254 : 278} text-anchor="middle" class="code">{phone ? t('6 IDs + image settings', '6 个 ID＋图像设置') : t('6 image IDs + image settings', '6 个图像 ID＋图像设置')}</text>
        <text x={phone ? 150 : 525} y={phone ? 272 : 326} text-anchor="middle" class="result" fill={ink(3)}>{phase >= 3 ? t('PNG DECODE dispatched · result pending', 'PNG DECODE 已派出 · 等待结果') : t('not dispatched yet', '尚未派出')}</text>
      </g>
      <g data-fork-think data-state={phase >= 2 ? 'dispatched' : 'pending'} opacity={show(2)}>
        <rect x={phone ? 16 : 40} y={phone ? 120 : 190} width={phone ? 268 : 310} height={phone ? 66 : 170} rx="8" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={ink(2)} />
        <text x={phone ? 150 : 195} y={phone ? 140 : 220} text-anchor="middle" class="result">THINK → next text</text>
        <text x={phone ? 150 : 195} y={phone ? 158 : 252} text-anchor="middle" class="code">INPUT = {t('full request state', '完整请求状态')}</text>
        {#if !phone}<text x="195" y="282" text-anchor="middle" class="tiny">{t('keeps earlier IDs + 6 image IDs + EOI', '保留旧 ID＋6 个图像 ID＋EOI')}</text>{/if}
        <text x={phone ? 150 : 195} y={phone ? 176 : 326} text-anchor="middle" class="result" fill={ink(2)}>{t('dispatched · result pending', '已派出 · 等待结果')}</text>
      </g>
      <text x={W / 2} y={phone ? 298 : 396} text-anchor="middle" class="result" fill={ink(4)} opacity={show(4)}>{t('Both dispatches await results', '两项 dispatch 都在等待结果')}</text>
      <text x={W / 2} y={phone ? 328 : 438} text-anchor="middle" class="code" opacity={show(5)}>{phone ? t('Fixture: PNG 1 pending · frame 2 waits where?', '下一问：PNG 1 未返回，第 2 帧去哪等？') : t('Next in the fixture: frame 2 is ready before PNG 1. Where does it wait?', '下一问：fixture 先备好第 2 帧，PNG 1 后返回。第 2 帧去哪等？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote" opacity={show(4)}>{phone ? t('No proof of GPU overlap or speedup', '不证明 GPU 同时执行或提速') : t('Two dispatches do not prove simultaneous GPU kernels or speedup.', '两项 dispatch 不证明 GPU kernel 同时执行，也不证明提速。')}</text>
      {/if}

      {#if cur.scene === 'queue'}
      <g data-queue-active data-waiting={phase >= 2 ? 1 : 0}>
        <rect x={phone ? 16 : 80} y={phone ? 52 : 78} width={phone ? 268 : 560} height={phone ? 56 : 62} rx="8" fill={phase === 0 || phase === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 0 || phase === 2 ? 'var(--accent)' : 'var(--line)'} />
        <text x={W / 2} y={phone ? 74 : 102} text-anchor="middle" class="result" fill={phase === 2 ? 'var(--accent)' : 'var(--fg)'}>PNG 1 = ACTIVE · active = 1 · waiting = {phase >= 2 ? 1 : 0}</text>
        <text x={W / 2} y={phone ? 96 : 126} text-anchor="middle" class="tiny">{t('one active PNG decode per request', '每个请求只有一张 PNG 在解码')}</text>
      </g>
      <g data-queue-text72 opacity={show(1)}>
        <text x={W / 2} y={phone ? 122 : 174} text-anchor="middle" class="result">THINK 2 = [{LLADA_INTERLEAVED_SECOND_THINK.join(phone ? ' | ' : ', ')}]</text>
        <text x={W / 2} y={phone ? 140 : 198} text-anchor="middle" class="code" fill={ink(1)}>{phone ? t('72 generated · header opens F2', '72 已生成 · 头部打开第 2 帧') : t('72 generated · new caller output = none · header opens FRAME 2', '72 已生成 · 调用方无新增输出 · 头部打开第 2 帧')}</text>
        {#if phone}<text x={W / 2} y="158" text-anchor="middle" class="code">{t('new caller output = none', '调用方无新增输出')}</text>{/if}
      </g>
      <g data-queue-image-result data-state={phase >= 2 ? 'received' : 'pending'} opacity={show(1)}>
        <text x={W / 2} y={phone ? 178 : 216} text-anchor="middle" class="code" fill={ink(2)}>IMAGE RESULT 2 = {phase >= 2 ? t('six IDs received', '收到六个 ID') : 'pending'}</text>
      </g>
      <g data-queue-waiting data-state={phase >= 2 ? 'queued' : 'pending'} opacity={show(2)}>
        <rect x={phone ? 16 : 118} y={phone ? 190 : 226} width={phone ? 268 : 484} height={phone ? 58 : 78} rx="7" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
        <text x={W / 2} y={phone ? 206 : 246} text-anchor="middle" class="result">{phone ? 'F2 ✓ → waiting = [F2]' : 'FRAME 2 ✓ → waiting = [frame 2]'}</text>
        <text x={W / 2} y={phone ? 223 : 270} text-anchor="middle" class="code">{t('DECODE 2 not started · PNG 1 still active', 'DECODE 2 未启动 · PNG 1 仍在解码')}</text>
        <text x={W / 2} y={phone ? 240 : 294} text-anchor="middle" class="code">{t('new caller output = none', '调用方无新增输出')}</text>
      </g>
      <g data-queue-closing opacity={show(3)}>
        <text x={W / 2} y={phone ? 262 : 330} text-anchor="middle" class="result">closing THINK = [{LLADA_INTERLEAVED_CLOSING_THINK.join(phone ? ' | ' : ', ')}]</text>
        <text x={W / 2} y={phone ? 280 : 354} text-anchor="middle" class="code" fill={ink(3)}>{t('75 generated · new caller output = none', '75 已生成 · 调用方无新增输出')}</text>
        <text x={W / 2} y={phone ? 298 : 378} text-anchor="middle" class="code">{t('2 = EOS = end of THINK', '2 = EOS = THINK 结束标记')}</text>
      </g>
      <g data-queue-done opacity={show(4)}>
        <text x={W / 2} y={phone ? 314 : 410} text-anchor="middle" class="result" fill={ink(4)}>THINK done · {t('RESPONSE NOT COMPLETE', '响应尚未完成')}</text>
        <text x={W / 2} y={phone ? 330 : 434} text-anchor="middle" class="code">{phone ? '2 frames < cap 3 · PNG 1 active · F2 waiting' : `${LLADA_INTERLEAVED_COMPLETED_FRAMES} frames < max_frames ${LLADA_INTERLEAVED_FIXTURE_MAX_FRAMES} · decode 1 active · frame 2 waiting`}</text>
      </g>
      <text x={W / 2} y={phone ? 346 : 470} text-anchor="middle" class="result" fill={ink(5)} opacity={show(5)}>{t('Next: when can the caller read 72 and 75?', '下一问：调用方何时能读到 72 和 75？')}</text>
      {/if}

      {#if cur.scene === 'slots'}
      <text x={phone ? 18 : 42} y={phone ? 56 : 76} class="small">{t(phone ? 'ordered slot = model output position' : 'ordered slot = one output position in model order', 'ordered slot = 模型顺序里的一个输出位置')}</text>
      {#each slots as slot, i}
      <g data-slot={i} data-state={slot.state} data-changed={slot.changed}>
        <rect x={phone ? 30 : 36 + i * 130} y={phone ? 66 + i * 30 : 104} width={phone ? 240 : 118} height={phone ? 26 : 126} rx="7" fill={slot.changed ? 'var(--accent-soft)' : 'var(--bg)'} stroke={slot.changed ? 'var(--accent)' : slot.state === 'pending' ? 'var(--faint)' : 'var(--line)'} stroke-dasharray={slot.state === 'pending' ? '5 3' : '0'} />
        <text x={phone ? 40 : 48 + i * 130} y={phone ? 84 + i * 30 : 128} class="tiny">{i} · {slot.kind}</text>
        <text x={phone ? 150 : 95 + i * 130} y={phone ? 84 + i * 30 : 168} text-anchor="middle" class="result">{slot.label}</text>
        <text x={phone ? 260 : 95 + i * 130} y={phone ? 84 + i * 30 : 204} text-anchor={phone ? 'end' : 'middle'} class={phone ? 'tiny' : 'code'}>{slot.state}</text>
      </g>
      {/each}
      <g data-slots-run data-decoding={slotsRun.decoding} data-waiting={slotsRun.waiting}>
        <rect x={phone ? 16 : 40} y={phone ? 216 : 252} width={phone ? 268 : 640} height={phone ? 58 : 90} rx="8" fill={phase === 1 || phase === 2 || phase === 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 1 || phase === 2 || phase === 4 ? 'var(--accent)' : 'var(--line)'} />
        <text x={W / 2} y={phone ? 232 : 276} text-anchor="middle" class="result" fill={phase === 1 || phase === 2 || phase === 4 ? 'var(--accent)' : 'var(--fg)'}>{slotsRun.status}</text>
        <text x={W / 2} y={phone ? 250 : 302} text-anchor="middle" class="code" opacity={show(2)}>DECODE 2 ← frame 2 · frame_index = 2</text>
        <text x={W / 2} y={phone ? 268 : 326} text-anchor="middle" class="code" opacity={show(2)}>{t('input = same six image IDs + image settings', '输入 = 同样六个图像 ID＋图像设置')}</text>
      </g>
      <text data-slots-output x={W / 2} y={phone ? 286 : 374} text-anchor="middle" class="result" fill={phase === 3 || phase === 5 ? 'var(--accent)' : 'var(--fg)'} opacity={phase === 3 || phase >= 5 ? 1 : 0}>{phase >= 5 ? 'caller outputs = (image 2, text 75)' : 'caller outputs = (image 1, text 72)'}</text>
      <text data-slots-emitted x={W / 2} y={phone ? 302 : 406} text-anchor="middle" class="result">emitted = {phase >= 5 ? '5 / 5' : phase >= 3 ? '3 / 5' : '1 / 5'} · {t('model order preserved', '保持模型顺序')}</text>
      <text x={W / 2} y={phone ? 318 : 424} text-anchor="middle" class="code" opacity={show(5)}>{emissionSummary[0]}</text>
      <text x={W / 2} y={phone ? 334 : 442} text-anchor="middle" class="code" opacity={show(5)}>{emissionSummary[1]}</text>
      <text x={W / 2} y={phone ? 350 : 464} text-anchor="middle" class="result" fill={ink(6)} opacity={show(6)}>{t(phone ? 'Next: which response fields?' : 'Next: which response fields carry these five outputs?', phone ? '下一问：哪些响应字段？' : '下一问：哪些响应字段装这五个输出？')}</text>
      {#if !phone}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote" opacity={show(1)}>{t('Intermediate cards split two adapter transitions; the fixture supplies fake PNG labels.', '中间卡拆开两次 adapter 转换；fixture 提供假 PNG 标签。')}</text>{/if}
      {/if}

      {#if cur.scene === 'response'}
      <text x={phone ? 18 : 42} y={phone ? 62 : 82} class="small">{t('segment = one text or image output', 'segment = 一段文字或一张图片的输出')}</text>
      <g data-response-segments data-state={phase >= 1 ? 'formed' : 'pending'}>
        {#each LLADA_INTERLEAVED_FINAL_SEGMENTS as segment, i}
        {@const selected = phase >= 2 && segment.kind === 'text'}
        {@const changed = phase === 1 || (phase === 2 && segment.kind === 'text')}
        <g data-response-segment={i} data-kind={segment.kind} data-state={phase === 0 ? 'output' : phase === 1 ? 'indexed' : selected ? 'join-text' : 'keep-segment'} data-changed={changed}>
        <rect x={phone ? 8 + i * 58 : 36 + i * 130} y={phone ? 70 : 104} width={phone ? 54 : 118} height={phone ? 60 : 90} rx="7" fill={changed ? 'var(--accent-soft)' : 'var(--bg)'} stroke={changed ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 14 + i * 58 : 48 + i * 130} y={phone ? 88 : 126} class="tiny">{i} · {segment.kind}</text>
        <text x={phone ? 35 + i * 58 : 95 + i * 130} y={phone ? 118 : 164} text-anchor="middle" class="result">{segment.label}</text>
        </g>
        {/each}
      </g>
      <g data-response-segment-field data-state={phase >= 1 ? 'formed' : 'pending'}>
        <rect x={phone ? 22 : 96} y={phone ? 140 : 216} width={phone ? 256 : 528} height={phone ? 34 : 42} rx="8" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
        <text x={W / 2} y={phone ? 162 : 242} text-anchor="middle" class="result" fill={ink(1)}>{phase >= 1 ? `message.segments = [${LLADA_INTERLEAVED_FINAL_SEGMENTS.length}] · ${t('model order ✓', '模型顺序 ✓')}` : 'message.segments = pending'}</text>
      </g>
      <text data-response-text-slots x={W / 2} y={phone ? 190 : 282} text-anchor="middle" class="code" opacity={show(2)}>{t(`text slots = [${responseTextIndexes.join(', ')}] · images stay in segments`, `文字位置 = [${responseTextIndexes.join(', ')}] · 图片留在 segments`)}</text>
      <g data-response-content data-state={phase >= 3 ? 'formed' : phase >= 2 ? 'joining' : 'pending'}>
        <rect x={phone ? 22 : 96} y={phone ? 200 : 300} width={phone ? 256 : 528} height={phone ? 52 : 72} rx="8" fill={phase === 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 2 || phase === 3 ? 'var(--accent)' : 'var(--line)'} />
        <text x={W / 2} y={phone ? 218 : 324} text-anchor="middle" class="small strong">message.content = {t('text only · + concatenates strings', '纯文字 · + 是拼接，不是加法')}</text>
        <text x={W / 2} y={phone ? 240 : 352} text-anchor="middle" class="result" fill={ink(3)}>{phase >= 3 ? responseTextFormula : phase >= 2 ? responseTextFormula.replace(`"${LLADA_INTERLEAVED_MESSAGE_CONTENT}"`, '?') : 'message.content = pending'}</text>
      </g>
      <text data-response-message x={W / 2} y={phone ? 266 : 404} text-anchor="middle" class="result" fill={ink(4)} opacity={show(4)}>{t(`caller message = 5 segments + content "${LLADA_INTERLEAVED_MESSAGE_CONTENT}"`, `调用方 message = 5 个 segment + content "${LLADA_INTERLEAVED_MESSAGE_CONTENT}"`)}</text>
      <text data-response-recap x={W / 2} y={phone ? 282 : 424} text-anchor="middle" class="result" opacity={show(4)}>{t('3F+2 → IDs → ordered outputs → response fields', '3F+2 → ID → 有序输出 → 响应字段')}</text>
      {#if !phone}<text x={W / 2} y="446" text-anchor="middle" class="code" opacity={show(4)}>estimate → header → grid + EOI → THINK + DECODE → queue → ordered outputs</text>{/if}
      <text data-response-next x={W / 2} y={phone ? 296 : 470} text-anchor="middle" class="result" fill={ink(5)} opacity={show(5)}>{t(phone ? 'Next: /v1/images/edits · no size · grid?' : 'Next: /v1/images/edits rejects output dimensions. What sets its grid?', phone ? '下一问：编辑路由不收尺寸，网格由谁决定？' : '下一问：/v1/images/edits 不收输出尺寸，网格由谁决定？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote" opacity={show(4)}>{t(phone ? 'Fixture · source-derived, not run' : 'Fixture outputs · response mapping derived from pinned source, not run', phone ? 'fixture · 固定源码推导，未运行' : 'fixture 输出 · 响应映射按固定源码推导，未运行')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => { phase = 0; step = s; }} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .tiny { font-size: 11px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 13px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .footnote { font-size: 11px; }
  @media (max-width: 900px) {
    .title { font-size: 14px; }
    .small { font-size: 11px; }
    .tiny { font-size: 10px; }
    .result { font-size: 10px; }
    .code { font-size: 10px; }
    .footnote { font-size: 10px; }
    :global(.viz > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 3); }
    :global(.viz > .controls .buttons) { max-width: calc(100% - 1px); }
  }
</style>
