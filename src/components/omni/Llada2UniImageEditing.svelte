<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    LLADA_EDIT_SOURCE_WIDTH,
    LLADA_EDIT_SOURCE_HEIGHT,
    LLADA_EDIT_SOURCE_ASPECT,
    LLADA_EDIT_CANDIDATE_ASPECT_LIMIT,
    LLADA_EDIT_PROMPT,
  } from '../../omni/numbers';

  type Scene = 'request';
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
    scene: 'request',
    caption: 'This /v1/images/edits request needs one source and no output size. The processed source sets the output grid.',
    captionZh: '/v1/images/edits 路由要求一张原图，不收输出尺寸。处理后的原图决定输出网格。',
    title: 'ONE SOURCE · NO REQUESTED OUTPUT SIZE',
    titleZh: '一张原图 · 不收输出尺寸',
    phoneTitle: '1 SOURCE · NO SIZE',
    phoneTitleZh: '一张原图 · 不收尺寸',
    phases: ['received', 'one-source', 'dimensions', 'accepted', 'reject-size', 'reject-sources', 'question'],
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

  const PHASE_MS = 1200, REST_MS = 2400;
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
  const H = $derived(phone ? 320 : 500);
  const show = (at: number) => phase >= at ? 1 : 0;
  const ink = (at: number) => phase === at ? 'var(--accent)' : 'var(--fg)';
  const requestStatus = $derived(phase === 0 ? t('received · checks pending', '已收到 · 等待检查')
    : phase === 1 ? t('source count = 1 ✓', '原图数量 = 1 ✓')
    : phase === 2 ? t('size, width, height = absent ✓', 'size、width、height = 缺失 ✓')
    : t('accepted · output grid = source-derived ?', '已接受 · 输出网格 = 由原图推导？'));
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} data-scene={cur.scene}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      <text x={phone ? 16 : 30} y={phone ? 18 : 32} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      {#if phase >= 1}
      <rect x={phone ? 16 : 30} y={phone ? 30 : 46} width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 32 : 46} y={phone ? 40 : 58} class="tiny strong">{t('BLUE = current state change', '蓝色 = 当前状态变化')}</text>
      {/if}

      <g data-request-record data-state={phase >= 3 ? 'accepted' : 'checking'} data-source-count={phase >= 1 ? '1' : 'unchecked'} data-dimensions={phase >= 2 ? 'absent' : 'unchecked'}>
        <rect x={phone ? 16 : 40} y={phone ? 48 : 78} width={phone ? 268 : 640} height={phone ? 136 : 190} rx="8" fill={phase === 0 || phase === 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase <= 3 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 28 : 56} y={phone ? 66 : 102} class="code">A · POST /v1/images/edits</text>
        <text x={phone ? 28 : 56} y={phone ? 84 : 126} class="result">image = source.png · {LLADA_EDIT_SOURCE_WIDTH}×{LLADA_EDIT_SOURCE_HEIGHT}</text>
        <text x={phone ? 28 : 56} y={phone ? 102 : 150} class="code">{t('source long:short', '原图长短边比')} = {LLADA_EDIT_SOURCE_WIDTH}÷{LLADA_EDIT_SOURCE_HEIGHT} = {LLADA_EDIT_SOURCE_ASPECT}:1</text>
        <text x={phone ? 28 : 56} y={phone ? 120 : 174} class="code">{phone ? t(`grid long:short ≤ ${LLADA_EDIT_CANDIDATE_ASPECT_LIMIT}:1 · output = ?`, `网格长短边比 ≤ ${LLADA_EDIT_CANDIDATE_ASPECT_LIMIT}:1 · 输出 = ?`) : t(`candidate grids: long:short ≤ ${LLADA_EDIT_CANDIDATE_ASPECT_LIMIT}:1 · output grid = ?`, `候选网格：长短边比 ≤ ${LLADA_EDIT_CANDIDATE_ASPECT_LIMIT}:1 · 输出网格 = ?`)}</text>
        <text x={phone ? 28 : 56} y={phone ? 138 : 198} class="code">prompt = "{LLADA_EDIT_PROMPT}"</text>
        <text data-source-count x={phone ? 28 : 56} y={phone ? 156 : 222} class="code" fill={ink(1)}>{phase >= 1 ? t('exactly one source ✓', '恰好一张原图 ✓') : t('source count = unchecked', '原图数量 = 未检查')}</text>
        <text data-dimensions x={phone ? 28 : 56} y={phone ? 174 : 246} class="code" fill={ink(2)} opacity={phone && phase >= 3 ? 0 : 1}>{phase >= 2 ? 'size, width, height = absent ✓' : 'size, width, height = ?'}</text>
        <text data-request-status x={phone ? 28 : 56} y={phone ? 174 : 264} class="code" fill={phase === 3 ? 'var(--accent)' : 'var(--fg)'} opacity={phone ? 0 : 1}>{requestStatus}</text>
      </g>
      {#if phone && phase >= 3}<text data-request-status-phone x="28" y="174" class="code" fill="var(--accent)">{t('accepted · size absent ✓ · grid = ?', '已接受 · 尺寸缺失 ✓ · 网格 = ?')}</text>{/if}

      <g data-rejection="dimensions" opacity={show(4)}>
        <rect x={phone ? 16 : 40} y={phone ? 196 : 294} width={phone ? 268 : 310} height={phone ? 36 : 54} rx="7" fill="var(--bg)" stroke={phase === 4 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 26 : 52} y={phone ? 209 : 316} class="code">{t('B · constructed: A + size=1024×1024', 'B · 构造：A + size=1024×1024')}</text>
        <text x={phone ? 26 : 52} y={phone ? 223 : 340} class="result">{t('HTTP 400 = rejected · no model run', 'HTTP 400 = 拒绝 · 未运行模型')}</text>
      </g>
      <g data-rejection="sources" opacity={show(5)}>
        <rect x={phone ? 16 : 370} y={phone ? 238 : 294} width={phone ? 268 : 310} height={phone ? 36 : 54} rx="7" fill="var(--bg)" stroke={phase === 5 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 26 : 382} y={phone ? 251 : 316} class="code">{t('C · constructed: A + second source', 'C · 构造：A + 第二张原图')}</text>
        <text x={phone ? 26 : 382} y={phone ? 265 : 340} class="result">{t('HTTP 400 = rejected · no model run', 'HTTP 400 = 拒绝 · 未运行模型')}</text>
      </g>

      <text data-request-question x={W / 2} y={phone ? 302 : 404} text-anchor="middle" class="result" fill={ink(6)} opacity={show(6)}>{t(phone ? `Next: which ≤${LLADA_EDIT_CANDIDATE_ASPECT_LIMIT}:1 candidate before crop?` : `Next: which ≤${LLADA_EDIT_CANDIDATE_ASPECT_LIMIT}:1 candidate does ${LLADA_EDIT_SOURCE_ASPECT}:1 select before resize and center crop?`, phone ? `下一问：裁切前选哪个 ≤${LLADA_EDIT_CANDIDATE_ASPECT_LIMIT}:1 候选网格？` : `下一问：${LLADA_EDIT_SOURCE_ASPECT}:1 原图先选哪个 ≤${LLADA_EDIT_CANDIDATE_ASPECT_LIMIT}:1 候选网格，再缩放和中心裁切？`)}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => { phase = 0; step = s; }} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .tiny { font-size: 11px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 13px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 11px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .footnote { font-size: 11px; }
  @media (max-width: 900px) {
    .title { font-size: 14px; }
    .tiny { font-size: 10px; }
    .result { font-size: 10px; }
    .code { font-size: 10px; }
    .footnote { font-size: 10px; }
    :global(.viz > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 3); }
    :global(.viz > .controls .buttons) { max-width: calc(100% - 1px); }
  }
</style>
