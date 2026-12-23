<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    LLADA_DEFAULT_IMAGE_WIDTH,
    LLADA_DEFAULT_IMAGE_HEIGHT,
    LLADA_PIXELS_PER_GRID_CELL,
    LLADA_GRID_WIDTH,
    LLADA_GRID_HEIGHT,
    LLADA_IMAGE_TOKEN_COUNT,
    LLADA_TOY_CELL_COUNT,
    LLADA_TOY_CODES,
    LLADA_CONFIDENCE_THRESHOLD,
    LLADA_CONFIDENCES,
    LLADA_UNMASK_QUOTAS,
    LLADA_SELECTION_ROUNDS,
    LLADA_CFG_CONDITIONAL_LOGIT,
    LLADA_CFG_NO_TEXT_LOGIT,
    LLADA_CFG_SCALE,
    LLADA_CFG_GUIDED_LOGIT,
    LLADA_CFG_KEEP,
    LLADA_PUBLIC_TOY_CODES,
    LLADA_PUBLIC_OUTPUT_IDS,
    LLADA_UPSAMPLED_FLAT,
    LLADA_UPSAMPLED_ID_COUNT,
    LLADA_SIGVQ_INNER_DIM,
    LLADA_PUBLIC_STUB_FEATURE_DIM,
    LLADA_STUB_FEATURE_ROWS,
    LLADA_DECODER_DEFAULT_TIME_POINTS,
    LLADA_DECODER_DEFAULT_UPDATES,
    LLADA_SAMPLER_TOY_UPDATES,
    LLADA_VAE_CONSTRUCTED_SAMPLE,
    LLADA_VAE_STUB_SCALING_FACTOR,
    LLADA_VAE_STUB_SHIFT_FACTOR,
    LLADA_VAE_CONSTRUCTED_INPUT,
    LLADA_VAE_STUB_SECOND_INPUT,
    LLADA_VAE_STUB_RAW_CHANNELS,
    LLADA_VAE_NORMALIZED_CHANNELS,
    LLADA_VAE_PIXEL_BYTES,
    LLADA_VAE_GRID_TO_PIXELS,
    LLADA_VAE_TOY_RESOLUTION_MULTIPLIER,
    LLADA_VAE_DEFAULT_RESOLUTION_MULTIPLIER,
    LLADA_VAE_TOY_GRID_HEIGHT,
    LLADA_VAE_TOY_GRID_WIDTH,
    LLADA_VAE_TOY_IMAGE_HEIGHT,
    LLADA_VAE_TOY_IMAGE_WIDTH,
    LLADA_VAE_DEFAULT_IMAGE_HEIGHT,
    LLADA_VAE_DEFAULT_IMAGE_WIDTH,
  } from '../../omni/numbers';

  type Scene = 'opening' | 'parallel' | 'confidence' | 'cfg' | 'grid' | 'features' | 'sampler' | 'vae';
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
    scene: 'opening',
    caption: 'The default request needs 1,024 image tokens. Three jobs turn them into an image.',
    captionZh: '默认请求需要 1,024 个图像 token。三项工作把它们变成图片。',
    title: '1,024 IMAGE TOKENS · ONE REQUEST',
    titleZh: '1,024 个图像 token · 一个请求',
    phoneTitle: '1,024 TOKENS · ONE IMAGE',
    phoneTitleZh: '1,024 token · 一张图',
    phases: ['request', 'divide', 'grid', 'tokens', 'preprocessing', 'encoder', 'thinker', 'decoder', 'question'],
  }, {
    scene: 'parallel',
    caption: 'One forward gives all six cells a code. They change together.',
    captionZh: '一次前向给六个格子各选一个码。它们同时变化。',
    title: 'ONE FORWARD · SIX CELLS SCORED',
    titleZh: '一次前向 · 六格同时打分',
    phoneTitle: '1 FORWARD · 6 CELLS',
    phoneTitleZh: '1 次前向 · 6 格',
    phases: ['input', 'forward', 'scores', 'question'],
  }, {
    scene: 'confidence',
    caption: 'Three cells commit first. Three rounds fill all six.',
    captionZh: 'confidence 先提交三格。三轮把六格全部填完。',
    title: 'CONFIDENCE + QUOTAS · 3 ROUNDS USED',
    titleZh: 'confidence＋配额 · 实际三轮',
    phoneTitle: '3 ROUNDS · 3+2+1',
    phoneTitleZh: '三轮 · 3＋2＋1',
    phases: ['input', 'quotas', 'round-1', 'round-2', 'round-3', 'close'],
  }, {
    scene: 'cfg',
    caption: 'Two score rows become one decision. Both grids commit the same cells.',
    captionZh: '两行分数形成一次选择。两个网格提交相同的格子。',
    title: 'TWO SCORE ROWS · ONE SHARED DECISION',
    titleZh: '两行分数 · 同一次选择',
    phoneTitle: '2 ROWS · 1 DECISION',
    phoneTitleZh: '两行 · 一次选择',
    phases: ['inputs', 'guidance', 'commit', 'question'],
  }, {
    scene: 'grid',
    caption: 'Two IDs become a 1×2 code grid. Nearest upsampling repeats each cell four times.',
    captionZh: '两个 ID 变成 1×2 码格。最近邻放大把每格复制成四格。',
    title: 'OUTPUT IDs → CODE GRID → 2× ID GRID',
    titleZh: '输出 ID → 码格 → 2× ID 格',
    phoneTitle: 'IDs → 1×2 → 2×4',
    phoneTitleZh: 'ID → 1×2 → 2×4',
    phases: ['output-ids', 'subtract', 'reshape', 'upsample', 'question'],
  }, {
    scene: 'features',
    caption: 'SigVQ turns each ID into a feature row. Eight rows feed the decoder.',
    captionZh: 'SigVQ 把每个 ID 变成特征行。八行特征交给 decoder。',
    title: 'SIGVQ · IDs → FEATURE ROWS',
    titleZh: 'SIGVQ · ID → 特征行',
    phoneTitle: 'SIGVQ · FEATURES',
    phoneTitleZh: 'SIGVQ · 特征行',
    phases: ['ids', 'stub-features', 'real-features', 'consumer', 'question'],
  }, {
    scene: 'sampler',
    caption: 'The sampler makes 49 default updates. Feature rows guide each one.',
    captionZh: 'sampler 默认更新 49 次。特征行引导每一次。',
    title: 'DECODER SAMPLER · 50 POINTS → 49 UPDATES',
    titleZh: 'decoder sampler · 50 个时间点 → 49 次更新',
    phoneTitle: '49 UPDATES',
    phoneTitleZh: '49 次更新',
    phases: ['start', 'call-1', 'update-1', 'call-2', 'update-2', 'default', 'question'],
  }, {
    scene: 'vae',
    caption: 'The stub returns fixed colour values. The caller, the code requesting this image, receives a 1024×1024 default image.',
    captionZh: 'stub 返回固定颜色值。调用方（请求图片的代码）收到 1024×1024 的默认图片。',
    title: 'VAE · WORKING NUMBERS → IMAGE',
    titleZh: 'VAE · 工作数值 → 图片',
    phoneTitle: 'VAE → IMAGE',
    phoneTitleZh: 'VAE → 图片',
    phases: ['input', 'scale-shift', 'second-probe', 'decode', 'normalise', 'pixel', 'toy-size', 'default-size', 'close'],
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

  const PHASE_MS = 1500, REST_MS = 2400;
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
  const H = $derived(phone ? (cur.scene === 'confidence' ? 310 : cur.scene === 'cfg' || cur.scene === 'grid' || cur.scene === 'features' || cur.scene === 'sampler' || cur.scene === 'vae' ? 320 : 280) : 500);
  const gridLines = Array.from({ length: 33 }, (_, i) => i);
  const packet = $derived(phase === 4 ? 0 : phase === 6 ? 2 : phase >= 7 ? 3 : -1);
  const committed = (code: number) => phase >= 2 && LLADA_SELECTION_ROUNDS.slice(0, phase - 1).some((round) => round.includes(code));
  const committing = (code: number) => phase >= 2 && phase <= 4 && LLADA_SELECTION_ROUNDS[phase - 2].includes(code);
  const route = [
    { name: 'preprocessing', reveal: 4 },
    { name: 'image_encoder', reveal: 5 },
    { name: 'thinker', reveal: 6 },
    { name: 'image_decode', reveal: 7 },
  ] as const;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} data-scene={cur.scene}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      <text x={phone ? 18 : 30} y={phone ? 18 : 32} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      {#if cur.scene === 'features' || cur.scene === 'sampler' || cur.scene === 'vae' ? phase >= 1 : (cur.scene !== 'confidence' && cur.scene !== 'cfg') || (cur.scene === 'confidence' && phase >= 2) || (cur.scene === 'cfg' && phase >= 2)}
      <rect x={phone ? 18 : 30} y={phone ? 30 : 46} width="10" height="10" rx="2" fill={cur.scene === 'vae' ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={cur.scene === 'vae' ? 'var(--gen)' : 'var(--accent)'} />
      <text x={phone ? 34 : 46} y={phone ? 40 : 58} class="small strong">{t(cur.scene === 'opening' ? 'BLUE = current change · token budget moves' : cur.scene === 'parallel' ? 'BLUE = current highlight · scored cells' : cur.scene === 'confidence' || cur.scene === 'cfg' ? 'BLUE = committed cells' : cur.scene === 'grid' ? 'BLUE = current representation' : cur.scene === 'features' ? 'BLUE = produced feature values' : cur.scene === 'sampler' ? 'BLUE = calculated values' : cur.scene === 'vae' ? 'AMBER = new values' : 'BLUE = current change · token budget moves', cur.scene === 'opening' ? '蓝色 = 当前变化 · token 预算在移动' : cur.scene === 'parallel' ? '蓝色 = 当前高亮 · 已打分批格' : cur.scene === 'confidence' || cur.scene === 'cfg' ? '蓝色 = 已提交码的格子' : cur.scene === 'grid' ? '蓝色 = 当前数据形态' : cur.scene === 'features' ? '蓝色 = 产生的特征值' : cur.scene === 'sampler' ? '蓝色 = 已算出的值' : cur.scene === 'vae' ? '橙色 = 新产生的值' : '蓝色 = 当前变化 · token 预算在移动')}</text>
      {/if}

      {#if cur.scene === 'opening'}
      <g data-request-record data-grid={phase >= 1 ? '32×32' : 'unknown'} data-budget={phase >= 3 ? LLADA_IMAGE_TOKEN_COUNT : 'unknown'}>
        <rect x={phone ? 18 : 42} y={phone ? 48 : 70} width={phone ? 264 : 636} height={phone ? 60 : 84} rx="8" fill="var(--bg)" stroke={phase === 0 || phase === 1 || phase === 3 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 26 : 54} y={phone ? 64 : 92} class="code">POST /v1/images/generations</text>
        <text x={phone ? 26 : 54} y={phone ? 82 : 116} class="result">size = {LLADA_DEFAULT_IMAGE_WIDTH} × {LLADA_DEFAULT_IMAGE_HEIGHT} · {t('text-to-image', '文字生成图片')}</text>
        <text data-request-values x={phone ? 26 : 54} y={phone ? 100 : 140} class="code" fill={phase === 1 || phase === 3 ? 'var(--accent)' : 'var(--fg)'}>grid = {phase >= 1 ? `${LLADA_GRID_WIDTH} × ${LLADA_GRID_HEIGHT}` : '? × ?'} · max_new_tokens = {phase >= 3 ? LLADA_IMAGE_TOKEN_COUNT.toLocaleString('en-US') : '?'}</text>
      </g>

      <g data-grid-arithmetic opacity={phase >= 1 ? 1 : 0} style="transition: opacity 400ms">
        {#if phone}
          <text x="150" y="126" text-anchor="middle" class="code" fill={phase === 1 ? 'var(--accent)' : 'var(--fg)'}>1 cell = 32 px · 1024 ÷ 32 = 32</text>
        {:else}
          <text x={W / 2} y="178" text-anchor="middle" class="result" fill={phase === 1 ? 'var(--accent)' : 'var(--fg)'}>1 cell = 32 × 32 px · 1024 ÷ 32 = 32 rows = 32 columns</text>
        {/if}
      </g>

      <g data-token-grid opacity={phase >= 2 ? 1 : 0} style="transition: opacity 400ms">
        <rect x={phone ? 18 : 68} y={phone ? 130 : 198} width={phone ? 58 : 160} height={phone ? 58 : 160} fill="var(--bg)" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
        {#each gridLines as line}
          <path d={phone ? `M${18 + line * 1.8125} 130V188 M18 ${130 + line * 1.8125}H76` : `M${68 + line * 5} 198V358 M68 ${198 + line * 5}H228`} stroke="var(--line)" stroke-width="0.45" />
        {/each}
      </g>

      <g data-token-count opacity={phase >= 3 ? 1 : 0} style="transition: opacity 400ms">
        <rect x={phone ? 86 : 270} y={phone ? 130 : 198} width={phone ? 92 : 250} height={phone ? 58 : 160} rx="8" fill="var(--bg)" stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} />
        {#if phone}
          <text x="92" y="147" class="result">32×32=1,024</text>
          <text x="92" y="167" class="tiny">{t('image tokens', '图像 token')}</text>
          <text x="92" y="184" class="tiny">{t('1 cell = 1 code', '1 格 = 1 个码')}</text>
        {:else}
          <text x="395" y="238" text-anchor="middle" class="result">32 × 32 = 1,024</text>
          <text x="395" y="270" text-anchor="middle" class="small">{t('image tokens to generate', '要生成的图像 token')}</text>
          <text x="395" y="304" text-anchor="middle" class="code">{t('1 image token = one cell’s code', '1 个图像 token = 一个格子的码')}</text>
        {/if}
      </g>

      <g data-mask-definition opacity={phase >= 2 ? 1 : 0} style="transition: opacity 400ms">
        {#if phone}
          <rect x="186" y="130" width="96" height="58" rx="8" fill="var(--bg)" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
          <text x="192" y="149" class="tiny">masked = blank</text>
          <text x="192" y="168" class="tiny">{t('cell waits', '空格等待')}</text>
          <text x="192" y="184" class="tiny">{t('for a code', '一个码')}</text>
        {:else}
          <text x="68" y="378" class="code">32 × 32 masked cells</text>
          <text x="68" y="398" class="tiny">{t('masked = a blank cell waiting for a code', 'masked = 等待一个码的空白格')}</text>
        {/if}
      </g>

      <text x={phone ? 18 : 42} y={phone ? 200 : 416} class="small strong" opacity={phase >= 4 ? 1 : 0}>{t(phone ? 'IMAGE BRANCH · text decode omitted' : 'IMAGE-PRODUCING BRANCH · text decode not drawn', phone ? '图片分支 · 省略文字 decode' : '生成图片的分支 · 不画文字 decode 分支')}</text>
      {#if phone}
        <g data-route opacity={phase >= 4 ? 1 : 0}>
          <path d="M144 217H152 M219 228V231H81V234 M144 245H152" stroke="var(--fg)" fill="none" />
          {#each route as item, i}
            {@const x = 18 + (i % 2) * 138}
            {@const y = 206 + Math.floor(i / 2) * 28}
            <g data-stage={item.name}>
              <rect x={x} y={y} width="126" height="22" rx="5" fill="var(--bg)" stroke={packet === i || (i === 1 && phase === 5) ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={i === 1 ? '4 3' : undefined} />
              <text x={x + 6} y={y + 16} class="code">{item.name}</text>
              {#if i === 1}<text data-encoder-skip x={x + 120} y={y + 16} text-anchor="end" class="code" opacity={phase >= 5 ? 1 : 0}>SKIP</text>{/if}
            </g>
          {/each}
          <g data-token-packet opacity={packet >= 0 ? 1 : 0} transform={`translate(${packet % 2 === 0 ? 138 : 276} ${packet < 2 ? 223 : 251})`} style="transition: none">
            <rect x="-32" y="-13" width="32" height="17" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="-4" y="0" text-anchor="end" class="code" fill="var(--accent)">1,024</text>
          </g>
        </g>
        <text data-opening-question x="150" y="272" text-anchor="middle" class="result" opacity={phase >= 8 ? 1 : 0} fill={phase === 8 ? 'var(--accent)' : 'var(--fg)'}>{t('Next: 1,024 tokens = 1,024 passes?', '下一问：1,024 token = 1,024 次前向？')}</text>
      {:else}
        <g data-route opacity={phase >= 4 ? 1 : 0}>
          {#each route as item, i}
            <g data-stage={item.name}>
              <rect x={42 + i * 160} y="428" width="150" height="52" rx="6" fill="var(--bg)" stroke={packet === i || (i === 1 && phase === 5) ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={i === 1 ? '5 3' : undefined} />
              <text x={117 + i * 160} y="449" text-anchor="middle" class="code">{item.name}</text>
              {#if i === 1}<text data-encoder-skip x={117 + i * 160} y="470" text-anchor="middle" class="code" opacity={phase >= 5 ? 1 : 0}>SKIP · no source image</text>{/if}
              {#if i > 0}<path d={`M${202 + (i - 1) * 160} 454H${220 + (i - 1) * 160}`} stroke="var(--fg)" stroke-width="1.5" />{/if}
            </g>
          {/each}
          <g data-token-packet opacity={packet >= 0 ? 1 : 0} transform={`translate(${packet >= 0 ? 117 + packet * 160 : 0} 0)`} style="transition: none">
            <rect x="-30" y="458" width="60" height="17" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="0" y="471" text-anchor="middle" class="code" fill="var(--accent)">1,024 tokens</text>
          </g>
        </g>
        <text data-opening-question x="395" y="330" text-anchor="middle" class="code" opacity={phase >= 8 ? 1 : 0} fill={phase === 8 ? 'var(--accent)' : 'var(--fg)'}>{t('Next: 1,024 tokens', '下一问：1,024 个 token')}</text>
        <text x="395" y="348" text-anchor="middle" class="code" opacity={phase >= 8 ? 1 : 0} fill={phase === 8 ? 'var(--accent)' : 'var(--fg)'}>{t('= 1,024 forward passes?', '要前向 1,024 次吗？')}</text>
      {/if}
      {:else if cur.scene === 'parallel'}
      <g data-parallel-grid>
        {#each LLADA_TOY_CODES as code, i}
          {@const scored = phase >= 2}
          {@const x = phone ? 18 + (i % 3) * 88 : 42 + (i % 3) * 108}
          {@const y = phone ? 58 + Math.floor(i / 3) * 44 : 82 + Math.floor(i / 3) * 82}
          <g data-mask-cell={i} data-state={scored ? 'scored' : 'masked'}>
            <rect x={x} y={y} width={phone ? 80 : 100} height={phone ? 40 : 72} rx="6" fill={scored ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
            <text x={x + 8} y={y + (phone ? 15 : 22)} class="tiny">p{i}</text>
            <text x={x + (phone ? 40 : 50)} y={y + (phone ? 33 : 51)} text-anchor="middle" class="result" fill={phase === 2 ? 'var(--accent)' : 'var(--fg)'}>{scored ? `c${code}` : '?'}</text>
          </g>
        {/each}
      </g>
      <g data-forward-card opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 18 : 408} y={phone ? 150 : 96} width={phone ? 264 : 270} height={phone ? 44 : 112} rx="8" fill="var(--bg)" stroke={phase === 1 || phase === 2 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 150 : 543} y={phone ? 168 : 128} text-anchor="middle" class="result">1 forward → {LLADA_TOY_CELL_COUNT} {t('cells', '格')}</text>
        <text x={phone ? 150 : 543} y={phone ? 186 : 158} text-anchor="middle" class="code" opacity={phase >= 2 ? 1 : 0}>{t('every cell gets candidate scores', '每格都得到候选分数')}</text>
        {#if !phone}<text x="543" y="184" text-anchor="middle" class="tiny" opacity={phase >= 2 ? 1 : 0}>{t('same operation for Step 1’s 1,024 cells', '与第 1 步的 1,024 格使用同一操作')}</text>{/if}
      </g>
      {#if phone}<text x="150" y="220" text-anchor="middle" class="code" opacity={phase >= 2 ? 1 : 0}>{t('Step 1: 1,024 cells · same operation', '第 1 步：1,024 格 · 同一操作')}</text>{/if}
      <text data-parallel-question x={W / 2} y={phone ? 268 : 438} text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0} fill={phase === 3 ? 'var(--accent)' : 'var(--fg)'}>{t('Next: which cells may take their codes?', '下一问：哪些格子可以填上自己的码？')}</text>
      {#if !phone}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('constructed code labels · output-ID conversion comes later', '构造 code 标签 · 输出 ID 换算后续再讲')}</text>{/if}
      {:else if cur.scene === 'confidence'}
      <g data-confidence-rule>
        <rect x={phone ? 18 : 42} y={phone ? 48 : 66} width={phone ? 264 : 636} height={phone ? 54 : 78} rx="8" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
        <text x={W / 2} y={phone ? 64 : 86} text-anchor="middle" class="code">{t(phone ? 'CONSTRUCTED confidence = win probability' : 'CONSTRUCTED · confidence = winning code’s probability', '构造 confidence = 胜出码的概率')}</text>
        <text x={W / 2} y={phone ? 81 : 110} text-anchor="middle" class="code">{t('?·c = predicted, still masked · c = committed', '?·c = 已预测但仍 masked · c = 已提交')}</text>
        <text x={W / 2} y={phone ? 98 : 134} text-anchor="middle" class="code">{t(phone ? `>${LLADA_CONFIDENCE_THRESHOLD.toFixed(2)} commits · quota = minimum top q` : `>${LLADA_CONFIDENCE_THRESHOLD.toFixed(2)} commits · quota = at least q highest-confidence cells`, `>${LLADA_CONFIDENCE_THRESHOLD.toFixed(2)} 提交 · 配额 = 至少 q 个高 confidence 格`)}</text>
      </g>
      <g data-confidence-grid>
        {#each LLADA_TOY_CODES as code, i}
          {@const filled = committed(code)}
          {@const current = committing(code)}
          {@const x = phone ? 18 + (i % 3) * 88 : 42 + (i % 3) * 108}
          {@const y = phone ? 108 + Math.floor(i / 3) * 50 : 152 + Math.floor(i / 3) * 82}
          <g data-confidence-cell={code} data-state={filled ? 'committed' : 'masked-prediction'}>
            <rect x={x} y={y} width={phone ? 80 : 100} height={phone ? 44 : 72} rx="6" fill={filled ? 'var(--accent-soft)' : 'var(--bg)'} stroke={current ? 'var(--accent)' : 'var(--line)'} />
            <text x={x + 7} y={y + (phone ? 11 : 18)} class="tiny">p{i}</text>
            <text x={x + (phone ? 40 : 50)} y={y + (phone ? 26 : 42)} text-anchor="middle" class="result" fill={current ? 'var(--accent)' : 'var(--fg)'}>{filled ? `c${code}` : `?·c${code}`}</text>
            <text x={x + (phone ? 40 : 50)} y={y + (phone ? 40 : 62)} text-anchor="middle" class="tiny">{LLADA_CONFIDENCES[code].toFixed(2)}</text>
          </g>
        {/each}
      </g>
      <g data-quota-card opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 18 : 408} y={phone ? 208 : 152} width={phone ? 264 : 270} height={phone ? 74 : 112} rx="8" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 28 : 424} y={phone ? 224 : 176} class="tiny">{t(`6÷4: 1 each + first 2 extras → ${LLADA_UNMASK_QUOTAS.join(',')}`, `6÷4：每轮1格，前2轮各加1格→${LLADA_UNMASK_QUOTAS.join(',')}`)}</text>
        <text data-round-1 x={phone ? 28 : 424} y={phone ? 240 : 202} class="code" opacity={phase >= 2 ? 1 : 0}>R1: p0,p1,p2 = 3</text>
        <text data-round-2 x={phone ? 28 : 424} y={phone ? 256 : 228} class="code" opacity={phase >= 3 ? 1 : 0}>R2: p3,p4 = 2</text>
        <text data-round-3 x={phone ? 28 : 424} y={phone ? 272 : 254} class="code" opacity={phase >= 4 ? 1 : 0}>R3: p5 = 1 · {t('3<4 rounds', '实际3<4轮')}</text>
      </g>
      <text data-confidence-close x={W / 2} y={phone ? 296 : 414} text-anchor="middle" class="result" opacity={phase >= 5 ? 1 : 0} fill={phase === 5 ? 'var(--accent)' : 'var(--fg)'}>{t('Next: what changes with two score rows?', '下一问：两行分数会怎样改变选择？')}</text>
      {#if !phone}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('constructed confidences · threshold is strict: 0.95 does not pass', '构造 confidence · 严格大于阈值：0.95 不通过')}</text>{/if}
      {:else if cur.scene === 'cfg'}
      <g data-cfg-scope>
        <text x={W / 2} y={phone ? 64 : 82} text-anchor="middle" class="code">{t(phone ? 'NEW EXAMPLE · Step 3 R1 commits' : 'NEW CONSTRUCTED EXAMPLE · two score rows guide one choice', phone ? '新例 · 第 3 步第 1 轮提交' : '新的构造例 · 两行分数引导一次选择')}</text>
        <text x={W / 2} y={phone ? 82 : 104} text-anchor="middle" class="tiny">{t(phone ? `same image header · scale=${LLADA_CFG_SCALE}, no rescale` : 'default scale = 1: no second row', phone ? `相同图像头部 · scale=${LLADA_CFG_SCALE}，不做 rescale` : '默认 scale = 1：没有第二行')}</text>
        {#if phone}<text x={W / 2} y="100" text-anchor="middle" class="tiny">{t('default scale 1 → no second row', '默认 scale 1 → 没有第二行')}</text>{/if}
      </g>
      {#each [
        { id: 'text', label: `WITH TEXT · C=${LLADA_CFG_CONDITIONAL_LOGIT}`, labelZh: `有文字 · C=${LLADA_CFG_CONDITIONAL_LOGIT}`, note: 'with-text prompt', noteZh: '有文字的 prompt' },
        { id: 'no-text', label: `NO TEXT · U=${LLADA_CFG_NO_TEXT_LOGIT}`, labelZh: `无文字 · U=${LLADA_CFG_NO_TEXT_LOGIT}`, note: '<uncondition> + same header', noteZh: '<uncondition>＋相同头部' },
      ] as branch, branchIndex}
        <g data-cfg-branch={branch.id}>
          <rect x={phone ? 18 + branchIndex * 138 : 42 + branchIndex * 326} y={phone ? 110 : 126} width={phone ? 126 : 310} height={phone ? 92 : 182} rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x={phone ? 24 + branchIndex * 138 : 58 + branchIndex * 326} y={phone ? 127 : 152} class="small strong">{t(branch.label, branch.labelZh)}</text>
          <text x={phone ? 24 + branchIndex * 138 : 58 + branchIndex * 326} y={phone ? 143 : 176} class="tiny">{t(phone ? (branch.id === 'text' ? 'conditional' : '<uncondition>') : branch.note, branch.noteZh)}</text>
          {#each LLADA_TOY_CODES as code, i}
            {@const committed = phase >= 2 && LLADA_CFG_KEEP.includes(code)}
            {@const x = phone ? 24 + branchIndex * 138 + (i % 3) * 38 : 58 + branchIndex * 326 + (i % 3) * 96}
            {@const y = phone ? 146 + Math.floor(i / 3) * 24 : 194 + Math.floor(i / 3) * 48}
            <g data-cfg-cell={code} data-state={committed ? 'committed' : 'predicted'}>
              <rect x={x} y={y} width={phone ? 34 : 88} height={phone ? 20 : 42} rx="4" fill={committed ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 2 && committed ? 'var(--accent)' : 'var(--line)'} />
              <text x={x + (phone ? 17 : 44)} y={y + (phone ? 14 : 28)} text-anchor="middle" class="code" fill={phase === 2 && committed ? 'var(--accent)' : 'var(--fg)'}>{committed ? `c${code}` : `?·c${code}`}</text>
            </g>
          {/each}
        </g>
      {/each}
      <g data-cfg-formula opacity={phase >= 1 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 18 : 190} y={phone ? 210 : 330} width={phone ? 264 : 340} height={phone ? 44 : 68} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={W / 2} y={phone ? 228 : 356} text-anchor="middle" class="result">guided G = {LLADA_CFG_NO_TEXT_LOGIT} + {LLADA_CFG_SCALE} × ({LLADA_CFG_CONDITIONAL_LOGIT}−{LLADA_CFG_NO_TEXT_LOGIT}) = {LLADA_CFG_GUIDED_LOGIT}</text>
        <text x={W / 2} y={phone ? 246 : 380} text-anchor="middle" class="tiny">{t('one candidate score at p0 · other candidates not drawn', 'p0 的一个候选分数 · 其他候选不画')}</text>
      </g>
      <text data-cfg-shared x={W / 2} y={phone ? 272 : 426} text-anchor="middle" class="result" opacity={phase >= 2 ? 1 : 0}>{t('same predictions + same commits = no grid drift', '相同预测＋相同提交 = 两个网格不分叉')}</text>
      <text data-cfg-question x={W / 2} y={phone ? 302 : 456} text-anchor="middle" class="result" opacity={phase >= 3 ? 1 : 0} fill="var(--fg)">{t('Next: how do output IDs become a grid?', '下一问：输出 ID 怎样变回网格？')}</text>
      {#if !phone}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('new constructed example · R1 commits come from Step 3', '新的构造例 · 第 1 轮提交来自第 3 步')}</text>{/if}
      {:else if cur.scene === 'grid'}
      <g data-grid-scope>
        <text x={W / 2} y={phone ? 64 : 78} text-anchor="middle" class="code">{t(phone ? 'stub = test replacement · codes [1,2]' : 'NEW CONSTRUCTED EXAMPLE · stub = small test replacement · codes [1,2]', phone ? '新构造例 · stub = 测试替身 · 码 [1,2]' : '新构造例 · stub = 小型测试替身 · 码 [1,2]')}</text>
        <text x={W / 2} y={phone ? 82 : 100} text-anchor="middle" class="tiny">image_token_offset = 157184</text>
      </g>
      <g data-output-panel>
        <rect x={phone ? 18 : 42} y={phone ? 84 : 104} width={phone ? 264 : 190} height={phone ? 52 : 100} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 150 : 137} y={phone ? 98 : 126} text-anchor="middle" class="tiny">OUTPUT IDs</text>
      </g>
      <g data-vq-panel opacity={phase >= 2 ? 1 : 0}>
        <rect x={phone ? 18 : 300} y={phone ? 168 : 104} width={phone ? 126 : 170} height={phone ? 54 : 100} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 81 : 385} y={phone ? 182 : 126} text-anchor="middle" class="tiny">1×2 {t('CODE GRID', '码格')}</text>
      </g>
      <g data-offset-arithmetic opacity={phase >= 1 ? 1 : 0}>
        <text x={phone ? 28 : 42} y={phone ? 152 : 226} class="code">157185−157184=1</text>
        <text x={phone ? 164 : 254} y={phone ? 152 : 226} class="code">157186−157184=2</text>
        <!-- phone formulas stay above the two grids -->      </g>
      {#each LLADA_PUBLIC_TOY_CODES as code, i}
        {@const x = phone ? (phase >= 2 ? 28 + i * 58 : 68 + i * 96) : (phase >= 2 ? 318 + i * 76 : 60 + i * 90)}
        {@const y = phone ? (phase >= 2 ? 188 : 104) : 140}
        <g data-vq-record={i} data-state={phase >= 1 ? 'code' : 'output-id'} transform={`translate(${x} ${y})`} style="transition: none">
          <rect width={phone ? (phase >= 2 ? 52 : 80) : (phase >= 2 ? 68 : 80)} height={phone ? 28 : 40} rx="5" fill={phase < 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase < 3 ? 'var(--accent)' : 'var(--line)'} />
          <text x={phone ? (phase >= 2 ? 26 : 40) : (phase >= 2 ? 34 : 40)} y={phone ? 19 : 27} text-anchor="middle" class="code" fill={phase < 3 ? 'var(--accent)' : 'var(--fg)'}>{phase >= 1 ? code : LLADA_PUBLIC_OUTPUT_IDS[i]}</text>
        </g>
      {/each}
      <g data-upsample-panel opacity={phase >= 3 ? 1 : 0}>
        <rect x={phone ? 156 : 492} y={phone ? 168 : 104} width={phone ? 126 : 186} height={phone ? 80 : 190} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 219 : 585} y={phone ? 182 : 126} text-anchor="middle" class="tiny">2× {t('UPSAMPLED IDs', '放大后的 ID')}</text>
        {#each LLADA_UPSAMPLED_FLAT as code, i}
          {@const x = phone ? 164 + (i % 4) * 27 : 500 + (i % 4) * 42}
          {@const y = phone ? 190 + Math.floor(i / 4) * 26 : 140 + Math.floor(i / 4) * 42}
          <g data-upsample-cell={i}>
            <rect x={x} y={y} width={phone ? 24 : 38} height={phone ? 22 : 38} rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={x + (phone ? 12 : 19)} y={y + (phone ? 16 : 26)} text-anchor="middle" class="code" fill="var(--accent)">{code}</text>
          </g>
        {/each}
        {#if !phone}
          <text x="585" y="248" text-anchor="middle" class="code">[{LLADA_UPSAMPLED_FLAT.join(',')}]</text>
          <text x="585" y="274" text-anchor="middle" class="tiny">{t('nearest: repeat each cell 2×2', '最近邻：每格复制成 2×2')}</text>
        {/if}
      </g>
      <g data-default-feature-grid opacity={phase >= 3 ? 1 : 0}>
        <rect x={phone ? 18 : 42} y={phone ? 256 : 320} width={phone ? 264 : 636} height={phone ? 32 : 72} rx="6" fill="var(--bg)" stroke="var(--line)" />
        <text x={W / 2} y={phone ? 270 : 348} text-anchor="middle" class="result">32×32 IDs → 64×64 IDs</text>
        <text x={W / 2} y={phone ? 284 : 376} text-anchor="middle" class="tiny">64×64 = {LLADA_UPSAMPLED_ID_COUNT.toLocaleString('en-US')} {t('ID positions', 'ID 位置')}</text>
      </g>
      <text data-grid-question x={W / 2} y={phone ? 314 : 442} text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0} fill="var(--fg)">{t('Next: what reads these upsampled IDs?', '下一问：谁来读取这些放大后的 ID？')}</text>
      {#if !phone}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('public stub codes [1,2] · output IDs are constructed', '公开 stub 码 [1,2] · 输出 ID 为构造值')}</text>{/if}
      {:else if cur.scene === 'features'}
      <g data-feature-scope>
        <text x={W / 2} y={phone ? 60 : 80} text-anchor="middle" class="code">{t('SAME 8 IDs · PUBLIC STUB vs REAL SIGVQ', '同样 8 个 ID · 公开 stub vs 真实 SIGVQ')}</text>
        <text x={W / 2} y={phone ? 76 : 100} text-anchor="middle" class="tiny">{t('feature row = numbers for one position · no model run', '特征行 = 一个位置的数 · 未运行模型')}</text>
      </g>
      <g data-stub-panel>
        <rect x={phone ? 18 : 42} y={phone ? 88 : 118} width={phone ? 264 : 310} height={phone ? 90 : 220} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 26 : 56} y={phone ? 102 : 142} class={phone ? 'tiny strong' : 'small strong'}>{t('PUBLIC STUB = small test replacement', '公开 stub = 小型测试替身')}</text>
        <text x={phone ? 26 : 56} y={phone ? 115 : 164} class="tiny">{t(`${LLADA_PUBLIC_STUB_FEATURE_DIM} repeats per ID · not real model features`, `每个 ID 重复 ${LLADA_PUBLIC_STUB_FEATURE_DIM} 次 · 不是真实模型特征`)}</text>
        {#each LLADA_STUB_FEATURE_ROWS as row, i}
          {@const x = phone ? 26 + (i % 4) * 62 : 56 + (i % 4) * 70}
          {@const y = phone ? 122 + Math.floor(i / 4) * 26 : 200 + Math.floor(i / 4) * 50}
          <g data-sigvq-cell={i} data-state={phase >= 1 ? 'features' : 'ids'} data-feature-dim={phase >= 1 ? LLADA_PUBLIC_STUB_FEATURE_DIM : 'pending'}>
            <rect x={x} y={y} width={phone ? 56 : 64} height={phone ? 22 : 40} rx="4" fill={phase >= 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x={x + (phone ? 28 : 32)} y={y + (phone ? 16 : 27)} text-anchor="middle" class="code" fill={phase >= 1 ? 'var(--accent)' : 'var(--fg)'}>{phase >= 1 ? `${row.id}→[${row.id}…${row.id}]` : row.id}</text>
          </g>
        {/each}
        {#if !phone}<text x="56" y="318" class="tiny">{t('the stub repeats each ID itself', 'stub 把每个 ID 自身重复排列')}</text>{/if}
      </g>
      <g data-real-sigvq data-feature-dim={LLADA_SIGVQ_INNER_DIM} opacity={phase >= 2 ? 1 : 0} style="transition: opacity 300ms">
        <rect x={phone ? 18 : 372} y={phone ? 186 : 118} width={phone ? 264 : 306} height={phone ? 88 : 220} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 26 : 386} y={phone ? 200 : 142} class={phone ? 'tiny strong' : 'small strong'}>{t('REAL SIGVQ · not repeated IDs', '真实 SIGVQ · 不是重复 ID')}</text>
        <text x={phone ? 26 : 386} y={phone ? 216 : 190} class="code">ID → E(ID) → P(E(ID)) → f</text>
        {#if phone}
          <text x="26" y="232" class="tiny">{t('E finds a vector · P transforms it', 'E 找到向量 · P 变换向量')}</text>
          <text x="26" y="248" class="tiny">f = {LLADA_SIGVQ_INNER_DIM.toLocaleString('en-US')} {t('numbers per ID', '个数 / ID')}</text>
          <text x="26" y="264" class="tiny">{t('weights needed · values not drawn', '需要权重 · 数值不画')}</text>
        {:else}
          <text x="386" y="222" class="tiny">{t('E = embedding: finds the ID’s vector', 'E = embedding：找到这个 ID 的向量')}</text>
          <text x="386" y="248" class="tiny">{t('P = projector: transforms that vector', 'P = projector：变换这个向量')}</text>
          <text x="386" y="282" class="result" fill="var(--accent)">f = {LLADA_SIGVQ_INNER_DIM.toLocaleString('en-US')} {t('numbers per ID', '个数 / ID')}</text>
          <text x="386" y="314" class="tiny">{t('weights needed · real values not drawn', '需要权重 · 真实数值不画')}</text>
        {/if}
      </g>
      <g data-feature-consumer opacity={phase >= 3 ? 1 : 0} style="transition: opacity 300ms">
        {#if !phone}<rect x="42" y="356" width="636" height="62" rx="7" fill="var(--bg)" stroke="var(--line)" />{/if}
        <text x={W / 2} y={phone ? 286 : 380} text-anchor="middle" class="result">8 {t('feature rows', '特征行')} → positive_caption_features</text>
        <text x={W / 2} y={phone ? 300 : 402} text-anchor="middle" class="tiny">{t('the decoder model’s feature input', 'decoder model 的特征输入')}</text>
      </g>
      <text data-feature-question x={W / 2} y={phone ? 316 : 450} text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0}>{t('Next: how do features guide sampling?', '下一问：这些特征怎样引导 decoder 采样？')}</text>
      {#if !phone}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('public stub test fixture · real feature values need model weights', '公开 stub 测试 fixture · 真实特征值需要模型权重')}</text>{/if}
      {:else if cur.scene === 'sampler'}
      <g data-sampler-scope>
        <text x={W / 2} y={phone ? 60 : 72} text-anchor="middle" class="code">{t(phone ? 'CONSTRUCTED · z = one number for all values' : 'CONSTRUCTED · z = one number standing for all working values', '构造例 · z 用一个数代表所有待更新的数')}</text>
        <text x={W / 2} y={phone ? 76 : 94} text-anchor="middle" class="tiny">{t('sampler = repeatedly updates z · no model run', 'sampler = 反复更新 z · 未运行模型')}</text>
        <text x={W / 2} y={phone ? 92 : 116} text-anchor="middle" class="code">{t(phone ? 't=r/(r+6−6r) · 1/2→1/7' : 'original r → mapped t=r/(r+6−6r) · [0,1/2,1]→[0,1/7,1]', phone ? 't=r/(r+6−6r) · 1/2→1/7' : '原始 r → 映射后 t=r/(r+6−6r) · [0,1/2,1]→[0,1/7,1]')}</text>
      </g>
      <g data-sampler-model>
        <rect x={phone ? 18 : 42} y={phone ? 102 : 132} width={phone ? 264 : 636} height={phone ? 42 : 56} rx="7" fill="var(--bg)" stroke="var(--line)" />
        <text x={W / 2} y={phone ? 118 : 154} text-anchor="middle" class="code">8 {t('feature rows', '特征行')} + z + t → decoder model</text>
        <text x={W / 2} y={phone ? 136 : 176} text-anchor="middle" class="tiny">{t('v = predicted change per time unit', 'v = 每个时间单位预计改变多少')}</text>
      </g>
      {#each LLADA_SAMPLER_TOY_UPDATES as update, i}
        {@const callPhase = i * 2 + 1}
        {@const resultPhase = i * 2 + 2}
        {@const x = phone ? 18 : 42 + i * 326}
        {@const y = phone ? 150 + i * 64 : 196}
        <g data-sampler-update={i}>
          <rect x={x} y={y} width={phone ? 264 : 310} height={phone ? 58 : 128} rx="8" fill="var(--bg)" stroke={phase === callPhase || phase === resultPhase ? 'var(--accent)' : 'var(--line)'} />
          <text x={x + 10} y={y + (phone ? 16 : 28)} class="code">point {i} · {t('original', '原始')} {update.from.rawLabel} → t{i}={update.from.timeLabel} · z{i}={i === 0 || phase >= resultPhase - 2 ? update.from.z : '?'}</text>
          <text data-sampler-call={i} data-state={phase >= callPhase ? 'calculated' : 'pending'} x={x + 10} y={y + (phone ? 32 : 58)} class="code" fill={phase >= callPhase ? 'var(--accent)' : 'var(--fg)'}>{phone ? `model call ${i + 1} → v${i}=${phase >= callPhase ? update.velocity : '?'}` : `model call ${i + 1} · z${i}+t${i} → v${i}=${phase >= callPhase ? update.velocity : '?'}`}</text>
          <text data-sampler-result={i} data-state={phase >= resultPhase ? 'calculated' : 'pending'} x={x + 10} y={y + (phone ? 48 : 88)} class="code" fill={phase >= resultPhase ? 'var(--accent)' : 'var(--fg)'}>z{i + 1} = {i === 0 || phase >= resultPhase - 2 ? update.from.z : '?'} + ({update.deltaLabel}) × {phase >= callPhase ? update.velocity : '?'} = {phase >= resultPhase ? update.next : '?'}</text>
          {#if i === 1}<text data-sampler-final-point x={x + 10} y={y + (phone ? 72 : 114)} class="code" opacity={phase >= resultPhase ? 1 : 0}>point 2 · {t('original', '原始')} 1 → t2=1 · z2={update.next}</text>{/if}
        </g>
      {/each}
      <g data-sampler-default opacity={phase >= 5 ? 1 : 0} style="transition: opacity 300ms">
        {#if !phone}<rect x="42" y="342" width="636" height="60" rx="7" fill="var(--bg)" stroke="var(--line)" />{/if}
        <text x={W / 2} y={phone ? 300 : 372} text-anchor="middle" class="result">{t(`DEFAULT · ${LLADA_DECODER_DEFAULT_TIME_POINTS} points − 1 = ${LLADA_DECODER_DEFAULT_UPDATES} updates`, `默认 · ${LLADA_DECODER_DEFAULT_TIME_POINTS} 个时间点 − 1 = ${LLADA_DECODER_DEFAULT_UPDATES} 次更新`)}</text>
      </g>
      <text data-sampler-question x={W / 2} y={phone ? 316 : 444} text-anchor="middle" class="result" opacity={phase >= 6 ? 1 : 0}>{t('Next: what turns z2 into pixels?', '下一问：什么把 z2 变成像素？')}</text>
      {#if !phone}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('pinned time map · both 6 coefficients are fixed · no model run', '固定实现的时间映射 · 两个系数 6 都固定 · 未运行模型')}</text>{/if}
      {:else if cur.scene === 'vae'}
      <g data-vae-scope>
        <text x={W / 2} y={phone ? 60 : 80} text-anchor="middle" class="code">{t(`CONSTRUCTED z2=${LLADA_VAE_CONSTRUCTED_SAMPLE} · PUBLIC STUB VAE`, `构造 z2=${LLADA_VAE_CONSTRUCTED_SAMPLE} · 公开 stub VAE`)}</text>
        <text x={W / 2} y={phone ? 76 : 100} text-anchor="middle" class="tiny">{t('VAE = picture decoder · no model run', 'VAE = 把数值解码成图片 · 未运行模型')}</text>
      </g>
      {#each [
        { key: 'scale', title: '1 · SCALE + SHIFT', titleZh: '1 · 缩放＋平移', reveal: 1 },
        { key: 'decode', title: '2 · VAE DECODE', titleZh: '2 · VAE 解码', reveal: 2 },
        { key: 'normalise', title: '3 · FIT INTO 0…1', titleZh: '3 · 限制到 0…1', reveal: 4 },
      ] as card, i}
        {@const x = phone ? 18 + i * 92 : 42 + i * 218}
        <g data-vae-stage={card.key}>
          <rect x={x} y={phone ? 88 : 118} width={phone ? 80 : 200} height={phone ? 92 : 124} rx="8" fill={phase >= card.reveal ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase === card.reveal ? 'var(--gen)' : 'var(--line)'} />
          <text x={x + 8} y={phone ? 102 : 138} class="tiny strong">{t(phone ? card.title.replace('SCALE + SHIFT', 'SCALE').replace('VAE DECODE', 'VAE').replace('FIT INTO 0…1', 'FIT 0…1') : card.title, phone ? card.titleZh.replace('缩放＋平移', '缩放').replace('VAE 解码', 'VAE').replace('限制到 0…1', '0…1') : card.titleZh)}</text>
          {#if card.key === 'scale'}
            <text x={x + 8} y={phone ? 120 : 162} class="code">z2={LLADA_VAE_CONSTRUCTED_SAMPLE}</text>
            <text x={x + 8} y={phone ? 136 : 184} class="tiny">{phone ? `scale=${LLADA_VAE_STUB_SCALING_FACTOR}` : `scaling=${LLADA_VAE_STUB_SCALING_FACTOR} · shift=${LLADA_VAE_STUB_SHIFT_FACTOR}`}</text>
            {#if phone}<text x={x + 8} y="151" class="tiny">shift={LLADA_VAE_STUB_SHIFT_FACTOR}</text>{/if}
            <text data-vae-latent data-state={phase >= 1 ? 'calculated' : 'pending'} x={x + 8} y={phone ? 174 : 216} class="code" fill={phase >= 1 ? 'var(--gen)' : 'var(--fg)'}>{LLADA_VAE_CONSTRUCTED_SAMPLE}÷{LLADA_VAE_STUB_SCALING_FACTOR}+{LLADA_VAE_STUB_SHIFT_FACTOR}={phase >= 1 ? LLADA_VAE_CONSTRUCTED_INPUT : '?'}</text>
          {:else if card.key === 'decode'}
            <text x={x + 8} y={phone ? 120 : 160} class="tiny">{t(phone ? 'red/green/blue' : 'stub red/green/blue values', phone ? '红／绿／蓝值' : 'stub 的红／绿／蓝值')}</text>
            <text data-vae-probe x={x + 8} y={phone ? 136 : 182} class="tiny" opacity={phase >= 2 ? 1 : 0}>{t(phone ? `B = ${LLADA_VAE_STUB_SECOND_INPUT}` : `constructed probe B = ${LLADA_VAE_STUB_SECOND_INPUT}`, phone ? `B = ${LLADA_VAE_STUB_SECOND_INPUT}` : `构造探测 B = ${LLADA_VAE_STUB_SECOND_INPUT}`)}</text>
            {#if phone}<text data-vae-probe-pair x={x + 8} y="152" class="code" opacity={phase >= 3 ? 1 : 0}>A{LLADA_VAE_CONSTRUCTED_INPUT},B{LLADA_VAE_STUB_SECOND_INPUT}→</text>{/if}
            <text data-vae-raw data-state={phase >= 3 ? 'calculated' : 'pending'} x={x + 8} y={phone ? 170 : 216} class="code" fill={phase >= 3 ? 'var(--gen)' : 'var(--fg)'}>{phase >= 3 ? (phone ? `[${LLADA_VAE_STUB_RAW_CHANNELS.join(',')}]` : `A ${LLADA_VAE_CONSTRUCTED_INPUT}, B ${LLADA_VAE_STUB_SECOND_INPUT} → [${LLADA_VAE_STUB_RAW_CHANNELS.join(',')}]`) : '?'}</text>
          {:else}
            <text x={x + 8} y={phone ? 120 : 164} class="code">(values+1)÷2</text>
            <text data-vae-normalized data-state={phase >= 4 ? 'calculated' : 'pending'} x={x + 8} y={phone ? 140 : 202} class="code" fill={phase >= 4 ? 'var(--gen)' : 'var(--fg)'}>{phase >= 4 ? `[${LLADA_VAE_NORMALIZED_CHANNELS.join(',')}]` : '?'}</text>
            <g data-vae-clamp opacity={phase >= 4 ? 1 : 0}>
              <text x={x + 8} y={phone ? 158 : 224} class="tiny">−0.5→0</text>
              <text x={x + (phone ? 8 : 82)} y={phone ? 174 : 224} class="tiny">1.5→1</text>
            </g>
          {/if}
        </g>
      {/each}
      <g data-vae-pixel-card>
        <rect x={phone ? 18 : 42} y={phone ? 190 : 264} width={phone ? 264 : 300} height={phone ? 50 : 132} rx="8" fill={phase >= 5 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase === 5 ? 'var(--gen)' : 'var(--line)'} />
        <text x={phone ? 26 : 56} y={phone ? 203 : 286} class="tiny strong">{t(phone ? 'TOY IMAGE PIXEL (0,0) = coloured dot' : '4 · TOY IMAGE · PIXEL (0,0)', phone ? '小例图像素 (0,0) = 彩色点' : '4 · 小例图 · 像素 (0,0)')}</text>
        {#if !phone}<text x="56" y="308" class="tiny">{t('pixel = one coloured dot · 0…255 integers', '像素 = 一个彩色点 · 0…255 的整数')}</text>{/if}
        <g data-vae-pixel-produced opacity={phase >= 5 ? 1 : 0}>
          <text data-vae-pixel data-state={phase >= 5 ? 'calculated' : 'pending'} x={phone ? 26 : 56} y={phone ? 219 : 332} class="code" fill="var(--gen)">0.5×255=127.5 → {LLADA_VAE_PIXEL_BYTES[1]}</text>
          <text data-vae-pixel-bytes x={phone ? 26 : 56} y={phone ? 235 : 356} class="code" fill="var(--gen)">{t(phone ? `(${LLADA_VAE_PIXEL_BYTES.join(',')}) · 0…255 integers` : `pixel bytes = (${LLADA_VAE_PIXEL_BYTES.join(',')})`, phone ? `(${LLADA_VAE_PIXEL_BYTES.join(',')}) · 0…255 整数` : `像素字节 = (${LLADA_VAE_PIXEL_BYTES.join(',')})`)}</text>
          <rect data-vae-swatch x={phone ? 256 : 294} y={phone ? 216 : 324} width={phone ? 14 : 32} height={phone ? 14 : 32} fill={`rgb(${LLADA_VAE_PIXEL_BYTES.join(',')})`} stroke="var(--fg)" />
          {#if !phone}<text x="310" y="372" text-anchor="middle" class="tiny">{t('actual', '实际颜色')}</text>{/if}
        </g>
      </g>
      <g data-vae-size-card>
        <rect x={phone ? 18 : 364} y={phone ? 248 : 264} width={phone ? 264 : 314} height={phone ? 60 : 132} rx="8" fill={phase >= 6 ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase === 6 || phase === 7 ? 'var(--gen)' : 'var(--line)'} />
        {#if !phone}<text x="378" y="286" class="tiny strong">{t('5 · WIDTH W × HEIGHT H', '5 · 宽 W × 高 H')}</text>{/if}
        <text x={phone ? 26 : 378} y={phone ? 260 : 308} class="tiny">{t(phone ? 'W=width · H=height · m=size multiplier' : '16×2=32 = Step 1 cell edge in pixels', phone ? 'W=宽 · H=高 · m=尺寸倍数' : '16×2=32 = 第 1 步格子的边长像素')}</text>
        <text x={phone ? 26 : 378} y={phone ? 274 : 330} class="tiny">{t(phone ? '16×2=32 = Step 1 cell px' : 'm = output-size multiplier', phone ? '16×2=32 = 第 1 步格子像素' : 'm = 输出尺寸倍数')}</text>
        <text data-vae-toy-size data-state={phase >= 6 ? 'calculated' : 'pending'} x={phone ? 26 : 378} y={phone ? 288 : 354} class="code" fill={phase >= 6 ? 'var(--gen)' : 'var(--fg)'}>{t('toy', '小例')} W={LLADA_VAE_TOY_GRID_WIDTH}×{LLADA_VAE_GRID_TO_PIXELS}×{LLADA_VAE_TOY_RESOLUTION_MULTIPLIER}={phase >= 6 ? LLADA_VAE_TOY_IMAGE_WIDTH : '?'} · H={LLADA_VAE_TOY_GRID_HEIGHT}×{LLADA_VAE_GRID_TO_PIXELS}×{LLADA_VAE_TOY_RESOLUTION_MULTIPLIER}={phase >= 6 ? LLADA_VAE_TOY_IMAGE_HEIGHT : '?'}</text>
        <text data-vae-default-size data-state={phase >= 7 ? 'calculated' : 'pending'} x={phone ? 26 : 378} y={phone ? 302 : 378} class="code" fill={phase >= 7 ? 'var(--gen)' : 'var(--fg)'}>{t('default', '默认')} W=H={LLADA_GRID_WIDTH}×{LLADA_VAE_GRID_TO_PIXELS}×{LLADA_VAE_DEFAULT_RESOLUTION_MULTIPLIER}={phase >= 7 ? LLADA_VAE_DEFAULT_IMAGE_WIDTH.toLocaleString('en-US') : '?'}</text>
      </g>
      <text data-vae-close x={W / 2} y={phone ? 316 : 426} text-anchor="middle" class={phone ? 'code' : 'result'} opacity={phase >= 8 ? 1 : 0}>{t(phone ? 'IDs → z2 → VAE → caller · 1024×1024' : 'mask filling → IDs · decoder sampler → z2 · VAE → caller’s image', phone ? 'ID → z2 → VAE → 调用方 · 1024×1024' : '掩码填充 → ID · decoder sampler → z2 · VAE → 调用方图片')}</text>
      {#if !phone}<text data-vae-caller x={W / 2} y="452" text-anchor="middle" class="result" opacity={phase >= 8 ? 1 : 0}>{t(`caller receives default ${LLADA_VAE_DEFAULT_IMAGE_WIDTH.toLocaleString('en-US')}×${LLADA_VAE_DEFAULT_IMAGE_HEIGHT.toLocaleString('en-US')} image`, `调用方收到默认 ${LLADA_VAE_DEFAULT_IMAGE_WIDTH.toLocaleString('en-US')}×${LLADA_VAE_DEFAULT_IMAGE_HEIGHT.toLocaleString('en-US')} 图片`)}</text>{/if}
      {#if !phone}<text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('constructed probes · public stub output · no model run', '构造探测 · 公开 stub 输出 · 未运行模型')}</text>{/if}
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
  .footnote { font-size: 12px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .tiny { font-size: 10px; }
    .result { font-size: 11px; }
    .code { font-size: 10px; }
    .footnote { font-size: 11px; }
    :global(.viz > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 3); }
    :global(.viz > .controls .buttons) { max-width: calc(100% - 1px); }
  }
</style>
