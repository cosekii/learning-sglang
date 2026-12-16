<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    FISH_FIRST_WINDOW_FRAMES,
    FISH_ENCODER_RATES,
    FISH_QUANTIZER_DOWNSAMPLE_RATES,
    FISH_ENCODER_HOP_SAMPLES,
    FISH_FRAME_DOWNSAMPLE,
    FISH_SAMPLES_PER_FRAME,
    FISH_CODEC_SAMPLE_RATE,
    FISH_TEACHING_REFERENCE_SAMPLES,
    FISH_REFERENCE_FRAMES,
    FISH_REFERENCE_PADDED_SAMPLES,
    FISH_REFERENCE_PADDING_SAMPLES,
    FISH_FAST_INITIAL_CALLS,
    FISH_FAST_REMAINING_ROWS,
    FISH_FAST_CALLS_PER_FRAME,
    FISH_ENGINE_ROWS_PER_FRAME,
    FISH_CHECKPOINT_SEMANTIC_BEGIN_ID,
    FISH_TEACHING_RAW_SEMANTIC_TOKEN,
    FISH_TEACHING_SEM_ID,
    FISH_REFERENCE_A_CODES,
    FISH_REFERENCE_B_CODES,
    FISH_TEACHING_GENERATED_FRAMES,
    FISH_TEACHING_GENERATED_SAMPLES,
    FISH_TEACHING_GENERATED_MS,
    FISH_TEACHING_GENERATED_FAST_CALLS,
    FISH_REQUEST_DEFAULT_MAX_NEW_TOKENS,
    FISH_IMPLEMENTATION_MAX_NEW_TOKENS,
    FISH_CONTEXT_LENGTH,
    FISH_TEACHING_PROMPT_TOKENS,
    FISH_TEACHING_CONTEXT_ROOM,
    FISH_TEACHING_EFFECTIVE_CAP,
    FISH_STREAM_TOTAL_FRAMES,
    FISH_STREAM_NEXT_NEW_FRAMES,
    FISH_STREAM_LEFT_CONTEXT_FRAMES,
    FISH_STREAM_FINAL_NEW_FRAMES,
    FISH_STREAM_TAIL_SAMPLES,
    FISH_STREAM_NEXT_INPUT_FRAMES,
    FISH_STREAM_FINAL_INPUT_FRAMES,
    FISH_STREAM_TOTAL_INPUT_FRAMES,
    FISH_STREAM_REDECODED_FRAMES,
    FISH_NONSTREAM_BATCH_SIZE,
    FISH_NONSTREAM_A_FRAMES,
    FISH_NONSTREAM_B_FRAMES,
    FISH_NONSTREAM_PADDED_FRAMES,
    FISH_NONSTREAM_B_PADDING_FRAMES,
    FISH_NONSTREAM_A_SAMPLES,
    FISH_NONSTREAM_B_SAMPLES,
    FISH_NONSTREAM_MAX_BATCH,
    FISH_NONSTREAM_WAIT_MS,
    DUPLEX_GENERATED_MS,
    DUPLEX_DELIVERED_MS,
    DUPLEX_HEARD_MS,
    DUPLEX_SERVER_QUEUED_MS,
    DUPLEX_DELIVERED_UNPLAYED_MS,
    VOC_FISH_CODEBOOK_ROWS,
  } from '../../omni/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const steps = [{
    caption: 'One frame uses one semantic codebook and nine residual codebooks. Slow samples raw; the engine derives c0; Fast fills c1–c9.',
    captionZh: '每帧用 1 个语义 codebook 和 9 个残差 codebooks。Slow 采样 raw，engine 得到 c0，Fast 补 c1–c9。',
  }, {
    caption: "The reference DAC turns one second into 22 reference frames. Those frames are separate from Step 1's 22 generated frames.",
    captionZh: '参考 DAC 把 1 秒声音变成 22 个参考帧。它们和第 1 步的 22 个生成帧是两个独立算例。',
  }, {
    caption: 'One reference position combines 1 text and 10 codec embeddings. Slow then samples raw semantic_token.',
    captionZh: '每个参考位置合并 1 份文字和 10 份 codec embeddings。Slow 再采样 raw semantic_token。',
  }, {
    caption: 'This checkpoint maps raw 151,680 to c0 = 2. Fast fills c1–c9; the vocoder reads those ten codes.',
    captionZh: '本 checkpoint 把 raw 151,680 映成 c0 = 2。Fast 补 c1–c9，vocoder 只读这十个 codes。',
  }, {
    caption: 'Slow keeps earlier frames; Fast call 0 resets inner KV after Slow samples raw. Cross-request reuse fingerprints all ten reference rows.',
    captionZh: 'Slow 保留之前的帧；Slow 采样 raw 后，Fast 第 0 次重置内层 KV。跨请求复用对全部十行参考 codes 做指纹。',
  }, {
    caption: 'The cap is min(1,024, 2,048, context room). Three branches show which frames the collector accepts.',
    captionZh: '生成上限取三者最小值。三条分支展示 collector 接受哪些帧。',
  }, {
    caption: 'Crossfade fades the old tail out as refreshed sound fades in. Nonfinal windows hold 512 samples; reread sound is not replayed.',
    captionZh: '交叉混合让旧尾巴淡出、重算声音淡入。未结束窗口留 512 点；重读声音不重复播放。',
  }, {
    caption: 'Dropping raw leaves ten code rows. Completed requests pad to [batch, rows, frames] = [2,10,90], then trim.',
    captionZh: '去掉 raw 后剩十行 codes。已完成请求补成 [batch, rows, frames] = [2,10,90]，再裁切。',
  }, {
    caption: 'Three audio chunks leave before the final result. It carries modality and sample rate, with optional usage and finish reason.',
    captionZh: '三段声音先离开，最终结果随后才离开。结果有模态和采样率，也可能有用量和结束原因。',
  }, {
    caption: 'G, D and H are 2.5, 2.0 and 1.2 seconds. The gaps show where audio still waits.',
    captionZh: 'G=2.5 秒、D=2.0 秒、H=1.2 秒。两段差距说明声音还在哪里等。',
  }];
  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  let phone = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 900px)');
    const update = () => (phone = query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  });
  const cur = $derived(steps[step]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? [360, 360, 360, 360, 790, 400, 400, 360, 308, 306][step] : [650, 630, 600, 650, 600, 630, 730, 660, 650, 610][step]);
  const fmt = (value: number) => value.toLocaleString('en-US', { maximumFractionDigits: 0 });
  const streamEvents = [
    {
      title: `W0 · input ${FISH_FIRST_WINDOW_FRAMES} new`, titleZh: `窗口 0 · 输入 ${FISH_FIRST_WINDOW_FRAMES} 新帧`,
      delivered: `deliver = (40F−${FISH_STREAM_TAIL_SAMPLES}) new`, deliveredZh: `交付 = (40F−${FISH_STREAM_TAIL_SAMPLES}) 新声音`,
      tail: 'tail in 0 → hold 512', tailZh: '旧尾巴 0 → 留下 512',
      discard: 'reread discard = 0', discardZh: '重读丢弃 = 0',
    },
    {
      title: `W1 · input ${FISH_STREAM_LEFT_CONTEXT_FRAMES} old + ${FISH_STREAM_NEXT_NEW_FRAMES} new = ${FISH_STREAM_NEXT_INPUT_FRAMES}`, titleZh: `窗口 1 · 输入 ${FISH_STREAM_LEFT_CONTEXT_FRAMES} 旧帧 + ${FISH_STREAM_NEXT_NEW_FRAMES} 新帧 = ${FISH_STREAM_NEXT_INPUT_FRAMES}`,
      delivered: 'deliver = 512 crossfade + (45F−512) new = 45F', deliveredZh: '交付 = 512 点混合 + (45F−512) 新声音 = 45F',
      deliveredPhone: 'deliver 512 fade + (45F−512) new = 45F', deliveredPhoneZh: '交付 512 点混合 + (45F−512) 新 = 45F',
      tail: 'old tail + refreshed 512 → crossfade · hold new 512', tailZh: '旧尾巴 + 重算 512 → 交叉混合 · 留下新 512',
      tailPhone: 'old tail + refreshed 512 → fade', tailPhoneZh: '旧尾巴 + 重算 512 → 混合',
      discard: 'other reread sound → discard', discardZh: '其余重读声音 → 丢弃',
      discardPhone: 'other reread → discard · hold new 512', discardPhoneZh: '其余重读 → 丢弃 · 留新 512',
    },
    {
      title: `W2 · input ${FISH_STREAM_LEFT_CONTEXT_FRAMES} old + ${FISH_STREAM_FINAL_NEW_FRAMES} new = ${FISH_STREAM_FINAL_INPUT_FRAMES}`, titleZh: `窗口 2 · 输入 ${FISH_STREAM_LEFT_CONTEXT_FRAMES} 旧帧 + ${FISH_STREAM_FINAL_NEW_FRAMES} 新帧 = ${FISH_STREAM_FINAL_INPUT_FRAMES}`,
      delivered: 'deliver = 512 crossfade + 5F new', deliveredZh: '交付 = 512 点混合 + 5F 新声音',
      tail: 'old tail + refreshed 512 → crossfade · release tail', tailZh: '旧尾巴 + 重算 512 → 交叉混合 · 释放尾巴',
      tailPhone: 'old tail + refreshed 512 → fade · release', tailPhoneZh: '旧尾巴 + 重算 512 → 混合 · 释放',
      discard: 'other reread sound → discard', discardZh: '其余重读声音 → 丢弃',
    },
  ];
  const streamOutputs = [
    { window: 'W0', samples: `${FISH_FIRST_WINDOW_FRAMES}F−${FISH_STREAM_TAIL_SAMPLES}` },
    { window: 'W1', samples: `${FISH_STREAM_NEXT_NEW_FRAMES}F` },
    { window: 'W2', samples: `${FISH_STREAM_FINAL_NEW_FRAMES}F+${FISH_STREAM_TAIL_SAMPLES}` },
  ];
  const timeRows = [
    { key: 'G', name: 'MODEL · G', nameZh: 'MODEL · G', ms: DUPLEX_GENERATED_MS, gloss: 'generated', glossZh: '已生成', at: 0 },
    { key: 'D', name: 'SERVER CONNECTION · D', nameZh: 'SERVER CONNECTION · D', ms: DUPLEX_DELIVERED_MS, gloss: 'delivered', glossZh: '已交付', at: 1 },
    { key: 'H', name: 'PLAYER · H', nameZh: 'PLAYER · H', ms: DUPLEX_HEARD_MS, gloss: 'heard', glossZh: '已播放', at: 2 },
  ];
  const seconds = (ms: number) => (ms / 1000).toFixed(1);
  const barWidth = (ms: number) => 410 * ms / DUPLEX_GENERATED_MS;
  const phoneBarWidth = (ms: number) => 174 * ms / DUPLEX_GENERATED_MS;

  // Each phase changes the mechanism on screen, then holds the finished scene before looping.
  const PHASE_COUNTS = [5, 4, 3, 12, 8, 6, 3, 4, 5, 5];
  const PHASE_MS = [1000, 1100, 1100, 650, 1100, 1200, 1800, 1100, 1200, 1200];
  const REST_MS = 1800;
  type Frame = { x: number; y: number; w: number; h: number };
  const motionFrames = (isPhone: boolean, s: number): Frame[] => {
    if (s === 0) return isPhone ? [
      { x: 18, y: 102, w: 264, h: 42 }, { x: 18, y: 146, w: 264, h: 28 },
      { x: 18, y: 146, w: 264, h: 28 }, { x: 18, y: 190, w: 264, h: 40 },
      { x: 18, y: 190, w: 264, h: 40 },
    ] : [
      { x: 180, y: 196, w: 360, h: 282 }, { x: 30, y: 86, w: 300, h: 76 },
      { x: 390, y: 86, w: 300, h: 76 }, { x: 180, y: 196, w: 360, h: 80 },
      { x: 180, y: 196, w: 360, h: 282 },
    ];
    if (s === 1) return isPhone ? [
      { x: 18, y: 84, w: 264, h: 24 }, { x: 18, y: 106, w: 264, h: 24 },
      { x: 18, y: 130, w: 264, h: 116 }, { x: 18, y: 250, w: 264, h: 78 },
    ] : [
      { x: 30, y: 91, w: 135, h: 86 }, { x: 195, y: 91, w: 135, h: 86 },
      { x: 360, y: 91, w: 135, h: 86 }, { x: 30, y: 214, w: 660, h: 342 },
    ];
    if (s === 2) return isPhone ? [
      { x: 18, y: 70, w: 264, h: 92 }, { x: 18, y: 118, w: 264, h: 96 }, { x: 18, y: 214, w: 264, h: 80 },
    ] : [
      { x: 30, y: 91, w: 300, h: 424 }, { x: 382, y: 221, w: 133, h: 114 }, { x: 562, y: 221, w: 128, h: 114 },
    ];
    if (s === 3) return isPhone ? [
      { x: 18, y: 66, w: 264, h: 24 }, { x: 18, y: 96, w: 264, h: 58 },
      ...Array.from({ length: FISH_FAST_REMAINING_ROWS }, (_, i) => ({ x: 18 + i * 29, y: 218, w: 24, h: 30 })),
      { x: 18, y: 306, w: 264, h: 30 },
    ] : [
      { x: 70, y: 287, w: 270, h: 61 }, { x: 428, y: 207, w: 244, h: 82 },
      ...Array.from({ length: FISH_FAST_REMAINING_ROWS }, (_, i) => ({ x: 70 + i * 29, y: 400, w: 24, h: 47 })),
      { x: 428, y: 462, w: 244, h: 93 },
    ];
    if (s === 4) return isPhone ? [
      { x: 32, y: 102, w: 101, h: 58 }, { x: 171, y: 102, w: 97, h: 58 },
      { x: 18, y: 337, w: 264, h: 130 }, { x: 18, y: 205, w: 264, h: 120 },
      { x: 18, y: 479, w: 264, h: 105 }, { x: 18, y: 596, w: 264, h: 174 },
      { x: 18, y: 596, w: 264, h: 174 }, { x: 18, y: 596, w: 264, h: 174 },
    ] : [
      { x: 48, y: 106, w: 185, h: 47 }, { x: 435, y: 106, w: 237, h: 47 },
      { x: 255, y: 190, w: 210, h: 190 }, { x: 30, y: 190, w: 210, h: 190 },
      { x: 480, y: 190, w: 210, h: 190 }, { x: 30, y: 400, w: 660, h: 160 },
      { x: 30, y: 400, w: 660, h: 160 }, { x: 30, y: 400, w: 660, h: 160 },
    ];
    if (s === 5) return isPhone ? [
      { x: 18, y: 62, w: 264, h: 86 }, { x: 18, y: 158, w: 264, h: 106 },
      { x: 18, y: 158, w: 264, h: 106 }, { x: 18, y: 158, w: 264, h: 106 },
      { x: 18, y: 158, w: 264, h: 106 }, { x: 18, y: 276, w: 264, h: 104 },
    ] : [
      { x: 30, y: 82, w: 660, h: 94 }, { x: 30, y: 196, w: 210, h: 300 },
      { x: 255, y: 196, w: 210, h: 300 }, { x: 480, y: 196, w: 210, h: 300 },
      { x: 480, y: 196, w: 210, h: 300 }, { x: 30, y: 518, w: 660, h: 72 },
    ];
    if (s === 7) return isPhone ? [
      { x: 18, y: 66, w: 264, h: 26 }, { x: 18, y: 94, w: 264, h: 62 },
      { x: 18, y: 158, w: 264, h: 68 }, { x: 18, y: 278, w: 264, h: 62 },
    ] : [
      { x: 30, y: 90, w: 160, h: 365 }, { x: 228, y: 90, w: 224, h: 365 },
      { x: 244, y: 373, w: 192, h: 55 }, { x: 488, y: 90, w: 202, h: 365 },
    ];
    if (s === 8) return isPhone ? [
      { x: 18, y: 86, w: 264, h: 96 }, { x: 18, y: 86, w: 264, h: 96 },
      { x: 18, y: 86, w: 264, h: 96 }, { x: 18, y: 86, w: 264, h: 96 },
      { x: 18, y: 194, w: 264, h: 72 },
    ] : [
      { x: 30, y: 90, w: 660, h: 88 }, { x: 30, y: 264, w: 145, h: 142 },
      { x: 195, y: 264, w: 145, h: 142 }, { x: 360, y: 264, w: 145, h: 142 },
      { x: 525, y: 264, w: 145, h: 164 },
    ];
    if (s === 9) return isPhone ? [
      { x: 110, y: 96, w: 174, h: 24 }, { x: 110, y: 140, w: 139.2, h: 24 },
      { x: 110, y: 184, w: 83.52, h: 24 }, { x: 18, y: 218, w: 264, h: 50 },
      { x: 18, y: 218, w: 264, h: 50 },
    ] : [
      { x: 240, y: 110, w: 410, h: 50 }, { x: 240, y: 200, w: 328, h: 50 },
      { x: 240, y: 290, w: 196.8, h: 50 }, { x: 30, y: 420, w: 660, h: 66 },
      { x: 30, y: 510, w: 660, h: 70 },
    ];
    return [];
  };
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const s = step;
    phase = 0;
    const count = PHASE_COUNTS[s];
    if (!count) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS[s]));
      const ms = count * PHASE_MS[s] + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });
  const focus = $derived(motionFrames(phone, step)[phase]);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={Math.max(0, PHASE_COUNTS[step] - 1)}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} style:--fish-small={H >= 700 ? '15px' : '13px'} style:--fish-footnote={H >= 700 ? '15px' : H >= 650 ? '13px' : H >= 630 ? '12.5px' : H >= 600 ? '12px' : '10.5px'}>
      <defs>
        <marker id="fish-arrow" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--accent)" />
        </marker>
        <marker id="fish-arrow-gen" markerWidth="8" markerHeight="8" refX="7" refY="4" orient="auto">
          <path d="M0,0 L8,4 L0,8 z" fill="var(--gen)" />
        </marker>
      </defs>
      {#if step === 0}
        {#if phone}
          <text x="18" y="34" class="title">{t('Dual-AR · 1 semantic + 9 residual', 'Dual-AR · 1 语义 + 9 残差')}</text>
          <text x="18" y="50" class="label">{t('Ch. 10 Step 9 · two AR loops: KV → sound?', '第 10 章第 9 步 · 两层 AR：KV → 声音？')}</text>
          <text x="18" y="70" class="small">{t('AR = earlier → next · frame = short sound', 'AR = 根据前面选下一个 · 帧 = 一小段声音')}</text>
          <text x="18" y="90" class="small">{t('code = learned table row · c0 main · c1–c9 detail', 'code = 声音表编号 · c0 主要 · c1–c9 补细节')}</text>
          <text x="18" y="114" class="small strong">{t('text + reference voice → Slow raw', '文字＋参考声音 → Slow raw')}</text>
          <text x="18" y="134" class="small strong">{t('→ Fast residual → DAC vocoder → sound', '→ Fast residual → DAC vocoder → 声音')}</text>
          <text x="18" y="160" class="result">{t(
            ['Slow AR goes first', 'Slow AR samples one choice', 'Fast call 0 · reset · no code', 'sem_id = c0', 'raw → call 0 → engine c0 → Fast c1–c9'][phase],
            ['先轮到 Slow AR', 'Slow AR 采样做一次选择', 'Fast 第 0 次 · 重置 · 无 code', 'sem_id = c0', 'raw → 第 0 次 → engine c0 → Fast c1–c9'][phase],
          )}</text>
          <text x="18" y="184" class="small">1 {t('semantic', '语义')} + 9 {t('residual', '残差')} = 10 codes</text>
          {#each Array(VOC_FISH_CODEBOOK_ROWS) as _, i}
            {@const chosen = i === 0 ? phase >= 3 : phase >= 4}
            <g opacity={chosen ? 1 : 0.16} style="transition: opacity 350ms">
              <rect x={18 + i * 27} y="198" width="22" height="24" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={29 + i * 27} y="215" text-anchor="middle" class="code">c{i}</text>
            </g>
          {/each}
          <text x="18" y="248" class="small strong">22 {t('accepted', '个接受帧')} · 45,056 {t('samples', '个采样点')} ≈1.022 s</text>
          <text x="18" y="270" class="small">22 Slow {t('choices', '次选择')} · 22 × 10 = 220 Fast {t('calls', '次调用')}</text>
          <text x="18" y="292" class="small">encoder {FISH_ENCODER_RATES.join('×')} = {fmt(FISH_ENCODER_HOP_SAMPLES)}</text>
          <text x="18" y="314" class="small">quantizer {FISH_QUANTIZER_DOWNSAMPLE_RATES.join('×')} = {FISH_FRAME_DOWNSAMPLE} · 512 × 4 = {fmt(FISH_SAMPLES_PER_FRAME)} {t('samples', '个采样点')}</text>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('accepted nonterminal · terminal work excluded · not timed', '非结束接受帧 · 不含结束工作 · 未计时')}</text>
        {:else}
        <text x={phone ? 18 : 30} y="30" class={phone ? 'small strong' : 'title'}>preprocessing → tts_engine → vocoder</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'Ch. 10 Step 9 · two AR loops: KV → sound?' : 'Ch. 10 Step 9 · How do two AR loops reuse KV and deliver sound?', phone ? '第 10 章第 9 步 · 两层 AR 怎样复用 KV 并送出声音？' : '第 10 章第 9 步 · 两层 AR 循环怎样复用 KV 并交付声音？')}</text>
        {#each [
          { name: '1 · Slow AR', sub: 'outer loop · AR = earlier items → next', subZh: '外层循环 · AR = 根据前面选下一个' },
          { name: '2 · Fast AR', sub: 'inner loop · frame = a short sound slice', subZh: '内层循环 · 帧 = 一小段声音' },
        ] as loop, i}
          {@const active = i === 0 ? phase < 2 : phase >= 2}
          <g opacity={active ? 1 : 0.28} style="transition: opacity 350ms">
            <rect x={phone ? 18 : 30 + i * 360} y={phone ? 84 + i * 93 : 86} width={phone ? 264 : 300} height={phone ? 67 : 76} rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x={phone ? 150 : 180 + i * 360} y={phone ? 111 + i * 93 : 116} text-anchor="middle" class="small strong">{loop.name}</text>
            <text x={phone ? 150 : 180 + i * 360} y={phone ? 135 + i * 93 : 142} text-anchor="middle" class="small">{t(loop.sub, loop.subZh)}</text>
          </g>
        {/each}
        <rect x={phone ? 18 : 180} y={phone ? 270 : 196} width={phone ? 264 : 360} height="282" rx="12" fill="var(--bg)" stroke="var(--line)" />
        {#if phone}
          <text x="150" y="288" text-anchor="middle" class="small strong">{t('text + reference voice → Slow raw', '文字＋参考声音 → Slow raw')}</text>
          <text x="150" y="308" text-anchor="middle" class="small strong">{t('→ Fast residual → DAC vocoder → sound', '→ Fast residual → DAC vocoder → 声音')}</text>
          <text x="150" y="328" text-anchor="middle" class="small">{t('code = row # in a learned sound table', 'code = 在模型学到的声音表里选一个编号')}</text>
          <text x="150" y="348" text-anchor="middle" class="small">{t('c0 = main sound · c1–c9 = 9 residual codes', 'c0 = 主要声音 · c1–c9 = 9 个残差 codes')}</text>
        {:else}
          <text x="360" y="218" text-anchor="middle" class="small strong">{t('text + reference voice → Slow raw → Fast residual → DAC vocoder → sound', '文字＋参考声音 → Slow raw → Fast residual → DAC vocoder → 声音')}</text>
          <text x="360" y="238" text-anchor="middle" class="small">{t('code = a row number in a learned sound table', 'code = 在模型学到的声音表里选一个编号')}</text>
          <text x="360" y="258" text-anchor="middle" class="small">{t('c0: semantic codebook = main content · c1–c9: 9 residual codebooks = detail', 'c0：语义 codebook = 主要内容 · c1–c9：9 个残差 codebooks = 补充细节')}</text>
        {/if}
        {#each Array(VOC_FISH_CODEBOOK_ROWS) as _, i}
          {@const chosen = i === 0 ? phase >= 3 : phase >= 4}
          <g opacity={chosen ? 1 : 0.16} style="transition: opacity 350ms">
            <text x={phone ? 48 : 220} y={phone ? 370 + i * 16 : 282 + i * 16} class="code">c{i}</text>
            <rect x={phone ? 80 : 250} y={phone ? 362 + i * 16 : 274 + i * 16} width={phone ? 170 : 250} height="9" rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
          </g>
        {/each}
        <text x={phone ? 150 : 360} y={phone ? 530 : 450} text-anchor="middle" class="small strong">{t(
          (phone
            ? ['Slow AR goes first', 'Slow AR samples one choice', 'Fast call 0 · reset · no code', 'sem_id = c0', 'raw → call 0 → engine c0 → Fast c1–c9']
            : ['Slow AR goes first', '1 · Slow AR samples one choice', 'reset + Fast call 0 · no code yet', 'sem_id = c0 · Slow choice appears', 'Slow raw → call 0 → engine c0 → Fast c1–c9'])[phase],
          (phone
            ? ['先轮到 Slow AR', 'Slow AR 采样，做一个选择', 'Fast 第 0 次 · 重置 · 无 code', 'sem_id = c0', 'raw → 第 0 次 → engine c0 → Fast c1–c9']
            : ['先轮到 Slow AR', '1 · Slow AR 采样，做一个选择', '重置 + Fast 第 0 次调用 · 还没有 code', 'sem_id = c0 · Slow 的选择出现', 'Slow raw → 第 0 次 → engine c0 → Fast c1–c9'])[phase],
        )}</text>
        <text x={phone ? 150 : 360} y={phone ? 546 : 472} text-anchor="middle" class="result" opacity={phase >= 4 ? 1 : 0.06} style="transition: opacity 350ms">1 {t('semantic', '语义')} + 9 {t('residual', '残差')} = 10 codes</text>
        <rect x={phone ? 18 : 30} y={phone ? 570 : 500} width={phone ? 264 : 660} height={phone ? 190 : 120} rx="12" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 150 : 360} y={phone ? 594 : 516} text-anchor="middle" class="small strong">{FISH_TEACHING_GENERATED_FRAMES} {t(phone ? 'FRAMES · OPERATION COUNT' : 'GENERATED FRAMES · OPERATION COUNT', '个生成帧 · 调用次数')}</text>
        <text x={phone ? 150 : 360} y={phone ? 620 : 542} text-anchor="middle" class="small">{FISH_TEACHING_GENERATED_FRAMES} × {fmt(FISH_SAMPLES_PER_FRAME)} = {fmt(FISH_TEACHING_GENERATED_SAMPLES)} {t('audio samples', '个声音采样点')}{phone ? '' : ` · ≈${(FISH_TEACHING_GENERATED_MS / 1000).toFixed(3)} s`}</text>
        {#if phone}
          <text x="150" y="646" text-anchor="middle" class="small">≈{(FISH_TEACHING_GENERATED_MS / 1000).toFixed(3)} s · {FISH_TEACHING_GENERATED_FRAMES} Slow {t('choices', '次选择')}</text>
          <text x="150" y="672" text-anchor="middle" class="result">{FISH_TEACHING_GENERATED_FRAMES} × {FISH_FAST_CALLS_PER_FRAME} = {FISH_TEACHING_GENERATED_FAST_CALLS} Fast {t('calls', '次调用')}</text>
          <text x="150" y="698" text-anchor="middle" class="small">encoder: {FISH_ENCODER_RATES.join(' × ')} = {fmt(FISH_ENCODER_HOP_SAMPLES)}</text>
          <text x="150" y="724" text-anchor="middle" class="small">quantizer: {FISH_QUANTIZER_DOWNSAMPLE_RATES.join(' × ')} = {FISH_FRAME_DOWNSAMPLE}</text>
          <text x="150" y="750" text-anchor="middle" class="small">frame: {fmt(FISH_ENCODER_HOP_SAMPLES)} × {FISH_FRAME_DOWNSAMPLE} = {fmt(FISH_SAMPLES_PER_FRAME)} {t('audio samples', '个声音采样点')}</text>
        {:else}
          <text x="360" y="566" text-anchor="middle" class="result">{FISH_TEACHING_GENERATED_FRAMES} Slow {t('choices', '次选择')} · {FISH_TEACHING_GENERATED_FRAMES} × {FISH_FAST_CALLS_PER_FRAME} = {FISH_TEACHING_GENERATED_FAST_CALLS} Fast {t('calls', '次调用')}</text>
          <text x="360" y="590" text-anchor="middle" class="small">encoder rates: {FISH_ENCODER_RATES.join(' × ')} = {fmt(FISH_ENCODER_HOP_SAMPLES)} · quantizer rates: {FISH_QUANTIZER_DOWNSAMPLE_RATES.join(' × ')} = {FISH_FRAME_DOWNSAMPLE}</text>
          <text x="360" y="614" text-anchor="middle" class="small">frame = {fmt(FISH_ENCODER_HOP_SAMPLES)} × {FISH_FRAME_DOWNSAMPLE} = {fmt(FISH_SAMPLES_PER_FRAME)} {t('audio samples', '个声音采样点')} · call 0 + calls 1–9 = {FISH_FAST_CALLS_PER_FRAME}</text>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Source only · constructed frames · no model run or timing' : 'Pinned source · constructed 22 accepted nonterminal frames · no model run or latency measurement', phone ? '源码依据 · 构造帧 · 未运行模型或计时' : '源码依据 · 构造 22 个非结束接受帧 · 未运行模型，不是实测延迟')}</text>
        {/if}
      {:else if step === 1}
        {#if phone}
          <text x="18" y="34" class="title">{t('Reference DAC → [10,22]', '参考 DAC → [10,22]')}</text>
          <text x="18" y="50" class="label">{t('reference = wanted voice · blue = codes', '参考声音 = 要模仿的录音 · 蓝 = codes')}</text>
          <text x="18" y="70" class="small">{t('waveform: sound over time · sample: one value', '波形 = 声音随时间变化 · 采样点 = 一个声音值')}</text>
          <g opacity={phase >= 0 ? 1 : 0.14}>
            <text x="18" y="96" class="small strong">16,000 → resample → 44,100 {t('audio samples', '个声音采样点')}</text>
          </g>
          <g opacity={phase >= 1 ? 1 : 0.14} style="transition: opacity 350ms">
            <text x="18" y="118" class="small">1 s {t('reference waveform', '参考波形')} → reference DAC</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0.14} style="transition: opacity 350ms">
            <text x="18" y="140" class="small strong">10 {t('rows', '行')} × 22 {t('reference frames', '个参考帧')}</text>
            {#each Array(VOC_FISH_CODEBOOK_ROWS) as _, row}
              {#each Array(FISH_REFERENCE_FRAMES) as _, col}
                <rect x={48 + col * 10} y={150 + row * 9} width="8" height="7" rx="1" fill="var(--accent-soft)" stroke="var(--accent)" />
              {/each}
            {/each}
          </g>
          <g opacity={phase >= 3 ? 1 : 0.06} style="transition: opacity 350ms">
            <text x="18" y="260" class="small">round up(44,100 ÷ 2,048) = 22</text>
            <text x="18" y="282" class="small">22 × 2,048 = 45,056 · padding = 956</text>
            <text x="18" y="304" class="small">{t('padding fills a frame, not more recording', '补位只填满帧，不增加录音时长')}</text>
            <text x="18" y="326" class="small">{t('reference DAC → Slow codes · vocoder → sound', '参考 DAC → Slow codes · vocoder → 声音')}</text>
          </g>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('16 kHz constructed input · shipped DAC geometry', '构造 16 kHz 输入 · 默认 DAC 几何')}</text>
        {:else}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'Reference DAC → ten code rows' : 'Reference DAC → ten rows of codes', '参考 DAC → 十行 codes')}</text>
        <text x={phone ? 18 : 30} y={phone ? 45 : 55} class="label">{t(phone ? 'reference = wanted voice · blue = codes' : 'reference = wanted voice · waveform = sound over time · 1 sample = 1 sound value · blue = codes', phone ? '参考声音 = 要模仿的录音 · 蓝 = codes' : '参考声音 = 要模仿的录音 · 波形 = 声音随时间的变化 · 1 个采样点 = 1 个声音值 · 蓝 = codes')}</text>
        {#if phone}
          <text x="18" y="65" class="label">{t('waveform: sound over time · sample: one value', '波形 = 声音随时间变化 · 采样点 = 一个声音值')}</text>
        {/if}
        {#if !phone}
          {#each [
            { x: 30, top: '1 s reference', bottom: `${fmt(FISH_TEACHING_REFERENCE_SAMPLES)} samples`, topZh: '1 秒参考声音', bottomZh: `${fmt(FISH_TEACHING_REFERENCE_SAMPLES)} 个采样点` },
            { x: 195, top: 'resample', bottom: `${fmt(FISH_CODEC_SAMPLE_RATE)} samples`, topZh: '重采样', bottomZh: `${fmt(FISH_CODEC_SAMPLE_RATE)} 个采样点` },
            { x: 360, top: 'reference codec', bottom: `pad to ${fmt(FISH_REFERENCE_PADDED_SAMPLES)}`, topZh: '参考 codec', bottomZh: `补到 ${fmt(FISH_REFERENCE_PADDED_SAMPLES)}` },
            { x: 525, top: '[10,22]', bottom: 'code matrix', topZh: '[10,22]', bottomZh: 'code 矩阵' },
          ] as box, i}
            <g opacity={phase >= i ? 1 : 0.14} style="transition: opacity 350ms">
              <rect x={box.x} y="91" width="135" height="86" rx="10" fill={i === 3 && phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={i === 3 && phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
              <text x={box.x + 67.5} y="124" text-anchor="middle" class="small strong">{t(box.top, box.topZh)}</text>
              <text x={box.x + 67.5} y="151" text-anchor="middle" class="small">{t(box.bottom, box.bottomZh)}</text>
              {#if i === 1}
                <text x={box.x + 67.5} y="170" text-anchor="middle" class="small">{t('still 1 second', '仍是 1 秒')}</text>
              {/if}
            </g>
            {#if i < 3}
              <line x1={box.x + 137} y1="134" x2={box.x + 158} y2="134" stroke="var(--accent)" stroke-width="2" marker-end="url(#fish-arrow)" opacity={phase > i ? 1 : 0.08} style="transition: opacity 350ms" />
            {/if}
          {/each}
          <rect x="30" y="214" width="660" height="342" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <g opacity={phase >= 3 ? 1 : 0.06} style="transition: opacity 350ms">
            <text x="48" y="242" class="small strong">{t('OUTPUT · 10 ROWS × 22 FRAMES', '输出 · 10 行 × 22 帧')}</text>
            {#each Array(VOC_FISH_CODEBOOK_ROWS) as _, row}
              <text x="48" y={286 + row * 19} class="code">c{row}</text>
              {#each Array(FISH_REFERENCE_FRAMES) as _, col}
                <rect x={82 + col * 10} y={274 + row * 19} width="8" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
              {/each}
            {/each}
            <text x="82" y="481" class="small">22 {t('reference frames', '个参考帧')}</text>
            <text x="350" y="303" class="small strong">round up({fmt(FISH_CODEC_SAMPLE_RATE)} ÷ {fmt(FISH_SAMPLES_PER_FRAME)}) = {FISH_REFERENCE_FRAMES}</text>
            <text x="350" y="337" class="small">{t('reference DAC: voice → Slow prompt codes', '参考 DAC：声音 → Slow prompt codes')}</text>
            <text x="350" y="394" class="small">{FISH_REFERENCE_FRAMES} × {fmt(FISH_SAMPLES_PER_FRAME)} = {fmt(FISH_REFERENCE_PADDED_SAMPLES)}</text>
            <text x="350" y="427" class="small">{fmt(FISH_REFERENCE_PADDED_SAMPLES)} − {fmt(FISH_CODEC_SAMPLE_RATE)}</text>
            <text x="350" y="459" class="result">= {FISH_REFERENCE_PADDING_SAMPLES} {t('padding samples', '个补位采样点')}</text>
            <text x="350" y="493" class="small">{t('padding fills a frame, not more recording', '补位只填满帧，不增加录音时长')}</text>
            <text x="350" y="527" class="small">{t('vocoder DAC: generated codes → sound', 'vocoder DAC：生成的 codes → 声音')}</text>
          </g>
        {:else}
          {#each [
            { y: 82, top: '1 s reference', bottom: `${fmt(FISH_TEACHING_REFERENCE_SAMPLES)} samples`, topZh: '1 秒参考声音', bottomZh: `${fmt(FISH_TEACHING_REFERENCE_SAMPLES)} 个采样点` },
            { y: 166, top: 'resample', bottom: `${fmt(FISH_CODEC_SAMPLE_RATE)} samples · still 1 s`, topZh: '重采样', bottomZh: `${fmt(FISH_CODEC_SAMPLE_RATE)} 个采样点 · 仍是 1 秒` },
            { y: 250, top: 'reference codec', bottom: `pad to ${fmt(FISH_REFERENCE_PADDED_SAMPLES)}`, topZh: '参考 codec', bottomZh: `补到 ${fmt(FISH_REFERENCE_PADDED_SAMPLES)}` },
            { y: 334, top: '[10,22]', bottom: 'code matrix', topZh: '[10,22]', bottomZh: 'code 矩阵' },
          ] as box, i}
            <g opacity={phase >= i ? 1 : 0.14} style="transition: opacity 350ms">
              <rect x="18" y={box.y} width="264" height="62" rx="9" fill={i === 3 && phase >= 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={i === 3 && phase >= 3 ? 'var(--accent)' : 'var(--line)'} />
              <text x="150" y={box.y + 25} text-anchor="middle" class="small strong">{t(box.top, box.topZh)}</text>
              <text x="150" y={box.y + 48} text-anchor="middle" class="small">{t(box.bottom, box.bottomZh)}</text>
            </g>
            {#if i < 3}
              <line x1="150" y1={box.y + 63} x2="150" y2={box.y + 80} stroke="var(--accent)" stroke-width="2" marker-end="url(#fish-arrow)" opacity={phase > i ? 1 : 0.08} style="transition: opacity 350ms" />
            {/if}
          {/each}
          <rect x="18" y="425" width="264" height="340" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <g opacity={phase >= 3 ? 1 : 0.06} style="transition: opacity 350ms">
            <text x="32" y="451" class="small strong">10 {t('rows', '行')} × 22 {t('reference frames', '个参考帧')}</text>
            {#each Array(VOC_FISH_CODEBOOK_ROWS) as _, row}
              {#each Array(FISH_REFERENCE_FRAMES) as _, col}
                <rect x={48 + col * 9} y={465 + row * 15} width="7" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
              {/each}
            {/each}
            <text x="32" y="638" class="small">round up({fmt(FISH_CODEC_SAMPLE_RATE)} ÷ {fmt(FISH_SAMPLES_PER_FRAME)}) = {FISH_REFERENCE_FRAMES}</text>
            <text x="32" y="670" class="small">{fmt(FISH_REFERENCE_PADDED_SAMPLES)} − {fmt(FISH_CODEC_SAMPLE_RATE)}</text>
            <text x="32" y="701" class="result">= {FISH_REFERENCE_PADDING_SAMPLES} {t('padding samples', '个补位采样点')}</text>
            <text x="32" y="724" class="small">{t('padding fills a frame, not more recording', '补位只填满帧，不增加录音时长')}</text>
            <text x="32" y="750" class="small">{t('vocoder DAC: generated codes → sound', 'vocoder DAC：生成的 codes → 声音')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Constructed 16,000 samples/s input' : 'Constructed 16,000 samples/s input; resampling and 2,048-sample frames follow the shipped DAC.', phone ? '构造每秒 16,000 点的输入' : '每秒 16,000 点的输入是构造算例；重采样和 2,048 采样点帧来自默认 DAC。')}</text>
        {/if}
      {:else if step === 2}
        {#if phone}
          <text x="18" y="34" class="title">{t('Slow AR reads the prompt → raw', 'Slow AR 读取 prompt → raw')}</text>
          <text x="18" y="50" class="label">{t('outer loop · blue = reference · orange = new', '外层循环 · 蓝 = 参考 · 橙 = 新选择')}</text>
          <text x="18" y="80" class="small strong">{t('THE PROMPT', 'PROMPT')}</text>
          <text x="18" y="102" class="small">“Read this sentence.” → {t('ordinary tokens', '普通 tokens')}</text>
          <g opacity={phase >= 1 ? 1 : 0.10} style="transition: opacity 350ms">
            <text x="18" y="126" class="small">c0 → text token · x_j = Slow input</text>
            <text x="18" y="146" class="small">{t('embedding = number list · Σ = add rows', 'embedding = 一串数 · Σ = 把各行相加')}</text>
            <text x="18" y="166" class="small">1 text + 10 codec = 11 embeddings</text>
            <text x="18" y="186" class="small">x_j = [text(c0,j) + Σ codec(r,j)]</text>
            <text x="18" y="206" class="small">÷√11 = {t('scale the sum', '缩放总和')} · r = 0…9</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0.06} style="transition: opacity 350ms">
            <rect x="18" y="222" width="264" height="64" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="249" text-anchor="middle" class="small strong">{t('frame 1 · raw semantic_token', '第 1 帧 · raw semantic_token')}</text>
            <text x="150" y="273" text-anchor="middle" class="small">1 {t('frame', '帧')} → 1 raw token</text>
          </g>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Same position, 11 embeddings · Step 4 derives c0', '同一位置合并 11 份 embeddings · 第 4 步得到 c0')}</text>
        {:else}
        <text x={phone ? 18 : 30} y="30" class="title">{t('Slow AR reads the voice prompt', 'Slow AR 读取声音 prompt')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'Slow AR = one frame at a time · orange = new' : 'Slow AR = one frame at a time · blue = reference codes · orange = new choice', phone ? 'Slow AR = 一次一帧 · 橙 = 新选择' : 'Slow AR = 一次走一帧 · 蓝 = 参考 codes · 橙 = 新选择')}</text>
        {#if !phone}
          <rect x="30" y="91" width="300" height="424" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="119" class="small strong">{t('THE PROMPT', 'PROMPT')}</text>
          <rect x="48" y="140" width="264" height="76" rx="9" fill="white" stroke="var(--line)" />
          <text x="64" y="169" class="small strong">{t('target text', '目标文字')}</text>
          <text x="64" y="196" class="small">“Read this sentence.” → {t('ordinary tokens', '普通 tokens')}</text>
          <g opacity={phase >= 1 ? 1 : 0.10} style="transition: opacity 350ms">
            <rect x="48" y="228" width="264" height="260" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="64" y="252" class="small strong">{t('reference voice · [10,22]', '参考声音 · [10,22]')}</text>
            {#each Array(VOC_FISH_CODEBOOK_ROWS) as _, row}
              {#each Array(FISH_REFERENCE_FRAMES) as _, col}
                <rect x={65 + col * 9} y={266 + row * 9} width="7" height="7" rx="2" fill="var(--accent)" stroke={col === 0 ? 'var(--fg)' : 'none'} />
              {/each}
            {/each}
            <text x="64" y="376" class="small">c0 → text token · x_j = Slow input</text>
            <text x="64" y="400" class="small">{t('embedding = number list · Σ = add rows', 'embedding = 一串数 · Σ = 把各行相加')}</text>
            <text x="64" y="424" class="small">1 text + 10 codec = 11 embeddings</text>
            <text x="64" y="450" class="small">x_j = [text(c0,j) + Σ codec(r,j)]</text>
            <text x="64" y="476" class="small">÷√11 = {t('scale the sum', '缩放总和')} · r = 0…9</text>
          </g>
          <g opacity={phase >= 1 ? 1 : 0.10} style="transition: opacity 350ms">
            <line x1="334" y1="278" x2="370" y2="278" stroke="var(--gen)" stroke-width="2" marker-end="url(#fish-arrow-gen)" />
            <rect x="382" y="221" width="133" height="114" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="448" y="264" text-anchor="middle" class="result" style="fill:var(--gen)">Slow AR</text>
            <text x="448" y="296" text-anchor="middle" class="small">{t('one frame at a time', '一次一帧')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0.06} style="transition: opacity 350ms">
            <line x1="519" y1="278" x2="550" y2="278" stroke="var(--gen)" stroke-width="2" marker-end="url(#fish-arrow-gen)" />
            <rect x="562" y="221" width="128" height="114" rx="11" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="626" y="256" text-anchor="middle" class="small strong">{t('frame 1', '第 1 帧')}</text>
            <text x="626" y="295" text-anchor="middle" class="small strong" style="fill:var(--gen)">raw semantic_token</text>
            <text x="448" y="382" text-anchor="middle" class="small">{t('one time position', '一个时间位置')}</text>
            <text x="448" y="410" text-anchor="middle" class="small">{t('one new choice', '一个新选择')}</text>
            <text x="448" y="472" text-anchor="middle" class="result">1 {t('frame', '帧')} → 1 raw token</text>
          </g>
        {:else}
          <rect x="18" y="84" width="264" height="362" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="32" y="110" class="small strong">{t('THE PROMPT', 'PROMPT')}</text>
          <rect x="32" y="127" width="236" height="73" rx="8" fill="white" stroke="var(--line)" />
          <text x="45" y="154" class="small strong">{t('target text', '目标文字')}</text>
          <text x="45" y="180" class="small">“Read this sentence.”</text>
          <g opacity={phase >= 1 ? 1 : 0.10} style="transition: opacity 350ms">
            <rect x="32" y="218" width="236" height="202" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="45" y="244" class="small strong">{t('reference · [10,22]', '参考声音 · [10,22]')}</text>
            {#each Array(VOC_FISH_CODEBOOK_ROWS) as _, row}
              {#each Array(FISH_REFERENCE_FRAMES) as _, col}
                <rect x={49 + col * 8} y={258 + row * 9} width="6" height="6" rx="2" fill="var(--accent)" />
              {/each}
            {/each}
            <text x="45" y="368" class="small">22 {t('reference frames', '个参考帧')}</text>
            <text x="45" y="397" class="small">code 0 → token · 10 {t('rows add detail', '行补充细节')}</text>
          </g>
          <g opacity={phase >= 1 ? 1 : 0.10} style="transition: opacity 350ms">
            <line x1="150" y1="449" x2="150" y2="477" stroke="var(--gen)" stroke-width="2" marker-end="url(#fish-arrow-gen)" />
            <rect x="18" y="488" width="264" height="82" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="522" text-anchor="middle" class="result" style="fill:var(--gen)">Slow AR</text>
            <text x="150" y="550" text-anchor="middle" class="small">{t('one frame at a time', '一次一帧')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0.06} style="transition: opacity 350ms">
            <line x1="150" y1="574" x2="150" y2="601" stroke="var(--gen)" stroke-width="2" marker-end="url(#fish-arrow-gen)" />
            <rect x="18" y="612" width="264" height="86" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="644" text-anchor="middle" class="small strong">{t('frame 1', '第 1 帧')}</text>
            <text x="150" y="677" text-anchor="middle" class="small strong" style="fill:var(--gen)">raw semantic_token</text>
            <text x="150" y="735" text-anchor="middle" class="result">1 {t('frame', '帧')} → 1 raw token</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Slow samples raw; Step 4 derives c0' : 'Slow samples raw semantic_token; Step 4 derives c0. Reference code 0 becomes a token; all ten rows add detail.', phone ? 'Slow 采样得到 raw；第 4 步得到 c0' : 'Slow 采样得到 raw semantic_token；参考位置的 code 0 形成 token，十行 codes 一起补充声音细节。')}</text>
        {/if}
      {:else if step === 3}
        {#if phone}
          <text x="18" y="34" class="title">{t('Fast AR fills 9 residual rows', 'Fast AR 补齐 9 个残差行')}</text>
          <text x="18" y="50" class="label">{t('inner loop · orange = Slow · blue = vocoder', '内层循环 · 橙 = Slow · 蓝 = vocoder')}</text>
          <text x="18" y="80" class="small strong" style="fill:var(--gen)">Slow raw = {fmt(FISH_TEACHING_RAW_SEMANTIC_TOKEN)}</text>
          <rect x="18" y="96" width="264" height="58" rx="9" fill="var(--bg)" stroke="var(--line)" />
          <text x="30" y="120" class="small strong">call 0 · reset + Slow hidden state</text>
          <text x="30" y="142" class="small">{t('= Slow’s computed numbers · no code', '= Slow 算出的数 · 不选 code')}</text>
          <g opacity={phase >= 1 ? 1 : 0.08} style="transition: opacity 250ms">
            <text x="18" y="168" class="small strong">sem_id = c0 = raw − {fmt(FISH_CHECKPOINT_SEMANTIC_BEGIN_ID)} = {FISH_TEACHING_SEM_ID}</text>
            <text x="18" y="188" class="small">{fmt(FISH_CHECKPOINT_SEMANTIC_BEGIN_ID)} = {t('first semantic ID here', '本 checkpoint 的首个语义 ID')}</text>
            <text x="18" y="208" class="small">{t('this checkpoint only', '仅限这个 checkpoint')}</text>
          </g>
          {#each Array(FISH_FAST_REMAINING_ROWS) as _, i}
            <g opacity={phase > i + 1 ? 1 : 0.08} style="transition: opacity 250ms">
              <rect x={18 + i * 29} y="218" width="24" height="28" rx="4" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={30 + i * 29} y="237" text-anchor="middle" class="code">c{i + 1}</text>
            </g>
          {/each}
          <text x="18" y="264" class="result">{FISH_FAST_INITIAL_CALLS} + {Math.max(0, Math.min(phase - 1, FISH_FAST_REMAINING_ROWS))} = {FISH_FAST_INITIAL_CALLS + Math.max(0, Math.min(phase - 1, FISH_FAST_REMAINING_ROWS))} Fast {t('calls', '次调用')}</text>
          <g opacity={phase > FISH_FAST_REMAINING_ROWS ? 1 : 0.08} style="transition: opacity 300ms">
            <text x="18" y="286" class="small">engine: raw + c0 + residual 1–9 = 11 {t('rows', '行')}</text>
            <text x="18" y="306" class="small">{t('no call after code 9', 'code 9 之后没有调用')}</text>
          </g>
          <g opacity={phase > FISH_FAST_CALLS_PER_FRAME ? 1 : 0.06} style="transition: opacity 300ms">
            <text x="18" y="332" class="small strong">drop raw → 10 {t('rows', '行')} → DAC vocoder → {t('sound', '声音')}</text>
          </g>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed raw · call 0 supplies context, no code', '构造 raw · 第 0 次调用提供上下文，不选 code')}</text>
        {:else}
        <text x={phone ? 18 : 30} y="30" class="title">{t('Fast AR fills one frame', 'Fast AR 补齐一帧')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'Fast AR = loop inside one frame · blue = codes' : 'Fast AR = loop inside one frame · orange = Slow choice · blue = vocoder codes', phone ? 'Fast AR = 一帧内的循环 · 蓝 = codes' : 'Fast AR = 一帧内的循环 · 橙 = Slow 选择 · 蓝 = vocoder codes')}</text>
        {#if !phone}
          <rect x="30" y="88" width="350" height="508" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <rect x="52" y="113" width="306" height="76" rx="9" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="205" y="143" text-anchor="middle" class="result" style="fill:var(--gen)">Slow AR · {t('one choice', '一个选择')}</text>
          <text x="205" y="171" text-anchor="middle" class="small">Slow raw = {fmt(FISH_TEACHING_RAW_SEMANTIC_TOKEN)} · {t('sampled', '已采样')}</text>
          <line x1="205" y1="193" x2="205" y2="227" stroke="var(--accent)" stroke-width="2" marker-end="url(#fish-arrow)" />
          <rect x="52" y="239" width="306" height="302" rx="10" fill="white" stroke="var(--accent)" />
          <text x="70" y="267" class="result" style="fill:var(--accent)">Fast AR · {t('inside one frame', '在一帧内')}</text>
          <rect x="70" y="287" width="270" height="61" rx="8" fill="var(--bg)" stroke="var(--line)" />
          <text x="84" y="313" class="small strong">call 0 · {t('reset + Slow hidden state', '重置 + Slow hidden state')}</text>
          <text x="84" y="336" class="small">{t('= Slow’s computed numbers · no code', '= Slow 算出的数 · 不选 code')}</text>
          <text x="70" y="381" class="small strong">calls 1–9 · {t('one residual code each', '每次选一个残差 code')}</text>
          {#each Array(FISH_FAST_REMAINING_ROWS) as _, i}
            <g opacity={phase > i + 1 ? 1 : 0.08} style="transition: opacity 250ms">
              <rect x={70 + i * 29} y="400" width="24" height="47" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={82 + i * 29} y="429" text-anchor="middle" class="code">c{i + 1}</text>
            </g>
          {/each}
          <text x="205" y="493" text-anchor="middle" class="result">{FISH_FAST_INITIAL_CALLS} + {Math.max(0, Math.min(phase - 1, FISH_FAST_REMAINING_ROWS))} = {FISH_FAST_INITIAL_CALLS + Math.max(0, Math.min(phase - 1, FISH_FAST_REMAINING_ROWS))} Fast {t('calls', '次调用')}</text>
          <text x="205" y="523" text-anchor="middle" class="small" opacity={phase > FISH_FAST_REMAINING_ROWS ? 1 : 0.08} style="transition: opacity 250ms">{t('no call after code 9', 'code 9 之后没有调用')}</text>
          <rect x="410" y="88" width="280" height="508" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="428" y="117" class="small strong">{t('ONE FRAME IN THE ENGINE', 'ENGINE 里的一帧')}</text>
          <rect x="428" y="138" width="244" height="52" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
          <text x="550" y="170" text-anchor="middle" class="small strong">row 0 · {t('raw token for next Slow', 'raw token 留给下次 Slow')}</text>
          <g opacity={phase >= 1 ? 1 : 0.08} style="transition: opacity 300ms">
            <rect x="428" y="207" width="244" height="82" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="550" y="229" text-anchor="middle" class="small strong">c0 = {fmt(FISH_TEACHING_RAW_SEMANTIC_TOKEN)} − {fmt(FISH_CHECKPOINT_SEMANTIC_BEGIN_ID)} = {FISH_TEACHING_SEM_ID}</text>
            <text x="550" y="251" text-anchor="middle" class="small">{fmt(FISH_CHECKPOINT_SEMANTIC_BEGIN_ID)} = {t('first semantic ID', '首个语义 ID')}</text>
            <text x="550" y="273" text-anchor="middle" class="small">sem_id = c0 · {t('this checkpoint', '仅限本 checkpoint')}</text>
          </g>
          <g opacity={phase > FISH_FAST_REMAINING_ROWS ? 1 : 0.08} style="transition: opacity 300ms">
            <rect x="428" y="305" width="244" height="65" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="550" y="332" text-anchor="middle" class="small strong">rows 2–10</text>
            <text x="550" y="356" text-anchor="middle" class="small">residual codes 1–9 · Fast AR</text>
            <text x="550" y="399" text-anchor="middle" class="result">1 + 1 + 9 = {FISH_ENGINE_ROWS_PER_FRAME} {t('rows', '行')}</text>
          </g>
          <g opacity={phase > FISH_FAST_CALLS_PER_FRAME ? 1 : 0.06} style="transition: opacity 300ms">
            <line x1="550" y1="416" x2="550" y2="450" stroke="var(--accent)" stroke-width="2" marker-end="url(#fish-arrow)" />
            <rect x="428" y="462" width="244" height="93" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="550" y="491" text-anchor="middle" class="small strong">{t('vocoder skips that raw row', 'vocoder 不读这个原始行')}</text>
            <text x="550" y="529" text-anchor="middle" class="small strong">{VOC_FISH_CODEBOOK_ROWS} {t('rows', '行')} → DAC vocoder → {t('sound', '声音')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Call 0 receives projected Slow hidden state; c0 follows' : 'Constructed raw 151,680 · call 0 supplies context, no code · engine derives c0', phone ? '第 0 次调用接收投影后的 Slow hidden state，再得到 c0' : '构造 raw 151,680 · 第 0 次提供上下文，不选 code · engine 得到 c0')}</text>
        {/if}
      {:else if step === 4}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'Reuse map' : 'Four reuse domains', '四种复用范围')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'KV = attention work · blue codes · orange Slow' : 'KV = saved attention keys + values · blue = codes · orange = Slow KV', phone ? 'KV = 注意力工作 · 蓝 codes · 橙 Slow' : 'KV = 存下的注意力 key、value · 蓝 = codes · 橙 = Slow KV')}</text>
        {#if !phone}
          <rect x="30" y="86" width="660" height="86" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <rect x="48" y="106" width="185" height="47" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="140" y="135" text-anchor="middle" class="small strong">frame f · raw + {VOC_FISH_CODEBOOK_ROWS} codes</text>
          <g opacity={phase >= 1 ? 1 : 0.08} style="transition: opacity 350ms">
            <line x1="240" y1="129" x2="421" y2="129" stroke="var(--accent)" stroke-width="2" marker-end="url(#fish-arrow)" />
            <text x="330" y="116" text-anchor="middle" class="small">{t('forward = compute', '前向 = 计算')}</text>
            <rect x="435" y="106" width="237" height="47" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="553" y="135" text-anchor="middle" class="small strong">frame f+1 · Slow input + forward</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0.06} style="transition: opacity 350ms">
            <text x="360" y="162" text-anchor="middle" class="small">{t('Slow samples raw → Fast call 0 → engine c0 → Fast calls 1–9', 'Slow 采样 raw → Fast 第 0 次 → engine c0 → Fast 第 1–9 次')}</text>
          </g>

          <rect x="30" y="190" width="210" height="190" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="218" class="result" style="fill:var(--gen)">Slow KV</text>
          <rect x="48" y="240" width="78" height="42" rx="7" fill="white" stroke="var(--line)" />
          <text x="87" y="266" text-anchor="middle" class="small">frame f</text>
          <g opacity={phase >= 1 ? 1 : 0.08} style="transition: opacity 350ms">
            <rect x="138" y="240" width="84" height="42" rx="7" fill="white" stroke="var(--line)" />
            <text x="180" y="266" text-anchor="middle" class="small">frame f+1</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0.06} style="transition: opacity 350ms">
            <rect x="48" y="302" width="174" height="44" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="135" y="329" text-anchor="middle" class="small strong">{t('KV kept across frames', 'KV 跨帧保留')}</text>
            <text x="48" y="366" class="small">{t('prompt + earlier frames', 'prompt + 之前的帧')}</text>
          </g>

          <rect x="255" y="190" width="210" height="190" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="273" y="218" class="result">Fast KV</text>
          <g opacity={phase >= 2 ? 0.25 : 1} style="transition: opacity 350ms">
            <rect x="273" y="240" width="78" height="42" rx="7" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray={phase >= 2 ? '5 4' : undefined} />
            <text x="312" y="266" text-anchor="middle" class="small">{t('old 0–9', '旧 0–9')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0.08} style="transition: opacity 350ms">
            <rect x="363" y="240" width="84" height="42" rx="7" fill="var(--bg)" stroke="var(--muted)" />
            <text x="405" y="266" text-anchor="middle" class="small">{t('fresh 0–9', '新 0–9')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0.06} style="transition: opacity 350ms">
            <text x="273" y="309" class="small strong">{t('call 0: reset inner KV', '第 0 次：重置内层 KV')}</text>
            <text x="273" y="335" class="small">{t('+ Slow hidden state', '+ Slow hidden state')}</text>
            <text x="273" y="366" class="small">{t('calls 1–9 · one frame only', '第 1–9 次 · 仅限本帧')}</text>
          </g>

          <rect x="480" y="190" width="210" height="190" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="498" y="218" class="result">CPU reference cache</text>
          <g opacity={phase >= 4 ? 1 : 0.06} style="transition: opacity 350ms">
            <rect x="498" y="240" width="174" height="42" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="585" y="266" text-anchor="middle" class="small strong">[10,22] codes</text>
            <text x="498" y="309" class="small">{t('CPU copy per request', '每个请求拿 CPU 副本')}</text>
            <text x="498" y="335" class="small">{t('not Slow or Fast KV', '不是 Slow 或 Fast KV')}</text>
            <text x="498" y="366" class="small">{t('encoded artifact', '编码成品，不是注意力工作')}</text>
          </g>

          <g opacity={phase >= 5 ? 1 : 0.06} style="transition: opacity 350ms">
            <rect x="30" y="400" width="660" height="160" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="48" y="422" class="small strong">{t('RADIX PREFIX KV = saved attention work shared by matching prompts · constructed', 'RADIX 前缀 KV = 相同 prompt 共享的注意力工作 · 构造 A/B')}</text>
            <text x="48" y="446" class="small">c0, c1–c9 · A [{FISH_REFERENCE_A_CODES.join(', ')}]</text>
            <text x="48" y="470" class="small">c0, c1–c9 · B [{FISH_REFERENCE_B_CODES.join(', ')}]</text>
            <text x="48" y="496" class="small strong">{t('extra_key = fingerprint of all 10 rows · A ≠ B → no shared prefix', 'extra_key = 全部十行的指纹 · A ≠ B → 不共享前缀')}</text>
            <text x="48" y="524" class="small">{phase === 5
              ? t('C/D · same 10 rows + shared prefix · CACHED → reuse', 'C/D · 十行相同 + 共享前缀 · CACHED → 复用')
              : phase === 6
                ? t('C/D · shared prefix · EVICTED', 'C/D · 共享前缀 · EVICTED（已逐出）')
                : t('C/D · shared prefix · RECOMPUTED', 'C/D · 共享前缀 · RECOMPUTED（已重算）')}</text>
            {#if phase >= 7}
              <text x="48" y="550" class="small">{t('cache path: CACHED → EVICTED → RECOMPUTED', '缓存路径：CACHED → EVICTED → RECOMPUTED')}</text>
            {/if}
          </g>
        {:else}
          <rect x="18" y="82" width="264" height="101" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <rect x="32" y="102" width="101" height="58" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="82" y="127" text-anchor="middle" class="small strong">frame f</text>
          <text x="82" y="150" text-anchor="middle" class="small">raw + {VOC_FISH_CODEBOOK_ROWS} codes</text>
          <g opacity={phase >= 1 ? 1 : 0.08} style="transition: opacity 350ms">
            <line x1="140" y1="131" x2="159" y2="131" stroke="var(--accent)" stroke-width="2" marker-end="url(#fish-arrow)" />
            <rect x="171" y="102" width="97" height="58" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="219" y="127" text-anchor="middle" class="small strong">f+1 · Slow</text>
            <text x="219" y="150" text-anchor="middle" class="small">input + forward</text>
            <text x="150" y="176" text-anchor="middle" class="small">{t('forward = compute → Slow raw', '前向 = 计算 → Slow raw')}</text>
          </g>

          <rect x="18" y="205" width="264" height="120" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="32" y="232" class="result" style="fill:var(--gen)">Slow KV</text>
          <text x="32" y="260" class="small">frame f → frame f+1</text>
          <g opacity={phase >= 3 ? 1 : 0.06} style="transition: opacity 350ms">
            <rect x="32" y="278" width="236" height="34" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="150" y="300" text-anchor="middle" class="small strong">{t('prompt + earlier frames', 'prompt + 之前的帧')}</text>
          </g>

          <rect x="18" y="337" width="264" height="130" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="32" y="364" class="result">Fast KV</text>
          <g opacity={phase >= 2 ? 0.25 : 1} style="transition: opacity 350ms">
            <rect x="32" y="381" width="110" height="38" rx="7" fill="var(--bg)" stroke="var(--muted)" stroke-dasharray={phase >= 2 ? '5 4' : undefined} />
            <text x="87" y="405" text-anchor="middle" class="small">{t('old 0–9', '旧 0–9')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0.08} style="transition: opacity 350ms">
            <rect x="158" y="381" width="110" height="38" rx="7" fill="var(--bg)" stroke="var(--muted)" />
            <text x="213" y="405" text-anchor="middle" class="small">{t('fresh 0–9', '新 0–9')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0.06} style="transition: opacity 350ms">
            <text x="32" y="440" class="small strong">{t('call 0: reset KV + Slow hidden state', '第 0 次：重置 KV + Slow hidden state')}</text>
            <text x="32" y="460" class="small">{t('engine c0 → Fast calls 1–9 · one frame', 'engine c0 → Fast 第 1–9 次 · 本帧')}</text>
          </g>

          <rect x="18" y="479" width="264" height="105" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="32" y="506" class="result">CPU reference cache</text>
          <g opacity={phase >= 4 ? 1 : 0.06} style="transition: opacity 350ms">
            <rect x="32" y="520" width="236" height="30" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="540" text-anchor="middle" class="small strong">[10,22] codes · CPU copies</text>
            <text x="32" y="574" class="small">{t('encoded artifact · not AR KV', '编码成品 · 不是 AR KV')}</text>
          </g>

          <g opacity={phase >= 5 ? 1 : 0.06} style="transition: opacity 350ms">
            <rect x="18" y="596" width="264" height="174" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="32" y="618" class="small strong">{t('RADIX PREFIX KV = shared attention work', 'RADIX 前缀 KV = 共享的注意力工作')}</text>
            <text x="32" y="640" class="small">{t('A/B constructed · extra_key = fingerprint', '构造 A/B · extra_key = 指纹')}</text>
            <text x="32" y="664" class="small">A · c0={FISH_REFERENCE_A_CODES[0]} · c1–c9={FISH_REFERENCE_A_CODES[1]},{FISH_REFERENCE_A_CODES[2]},…,{FISH_REFERENCE_A_CODES[9]}</text>
            <text x="32" y="688" class="small">B · c0={FISH_REFERENCE_B_CODES[0]} · c1–c9={FISH_REFERENCE_B_CODES[1]},{FISH_REFERENCE_B_CODES[2]},…,{FISH_REFERENCE_B_CODES[9]}</text>
            <text x="32" y="712" class="small strong">{t('A ≠ B → no shared prefix', 'A ≠ B → 不共享前缀')}</text>
            <text x="32" y="738" class="small">{phase === 5
              ? t('C/D · same rows · CACHED → reuse', 'C/D · 十行相同 · CACHED → 复用')
              : phase === 6
                ? t('C/D · shared prefix · EVICTED', 'C/D · 共享前缀 · EVICTED（已逐出）')
                : t('C/D · shared prefix · RECOMPUTED', 'C/D · 共享前缀 · RECOMPUTED（已重算）')}</text>
            {#if phase >= 7}
              <text x="32" y="760" class="small">CACHED → EVICTED → RECOMPUTED</text>
            {/if}
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Fast resets after Slow samples · a cache miss recomputes', 'Fast 在 Slow 采样后重置 · 缓存未命中就重算')}</text>
      {:else if step === 5}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'Stop map' : 'Budget first, then three exits', phone ? '三个出口' : '先看上限，再看三个出口')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'blue = accepted · orange = not delivered' : 'blue = accepted · orange = terminal or pending work', phone ? '蓝 = 接受帧 · 橙 = 不交付' : '蓝 = 接受帧 · 橙 = 结束或待交付工作')}</text>
        {#if !phone}
          <rect x="30" y="82" width="660" height="106" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="110" class="small">M = min(request default {fmt(FISH_REQUEST_DEFAULT_MAX_NEW_TOKENS)}, implementation max {fmt(FISH_IMPLEMENTATION_MAX_NEW_TOKENS)}, max({fmt(FISH_CONTEXT_LENGTH)}−1−P, 1))</text>
          <text x="48" y="142" class="result">P = {fmt(FISH_TEACHING_PROMPT_TOKENS)} → min({fmt(FISH_REQUEST_DEFAULT_MAX_NEW_TOKENS)}, {fmt(FISH_IMPLEMENTATION_MAX_NEW_TOKENS)}, {fmt(FISH_TEACHING_CONTEXT_ROOM)}) = {fmt(FISH_TEACHING_EFFECTIVE_CAP)}</text>
          <text x="48" y="164" class="small">{t('M = generation cap · P = prompt tokens · 4,096 = context tokens', 'M = 生成上限 · P = prompt token 数 · 上下文共 4,096 tokens')}</text>
          <text x="48" y="184" class="small">{t('−1 keeps one token spare · cap ≠ accepted frames', '−1 留一个 token 空位 · 上限 ≠ 接受帧数')}</text>

          <g opacity={phase >= 1 ? 1 : 0.06} style="transition: opacity 350ms">
            <rect x="30" y="196" width="210" height="300" rx="12" fill="var(--bg)" stroke="var(--gen)" />
            <text x="48" y="224" class="result" style="fill:var(--gen)">R_EOS</text>
            <text x="48" y="254" class="small strong">Slow → &lt;|im_end|&gt;</text>
            <text x="48" y="282" class="small">{t('Fast still runs', 'Fast 仍然运行')}</text>
            <text x="48" y="310" class="small">{t('collector drops terminal', 'collector 丢掉结束帧')}</text>
            <rect x="48" y="332" width="174" height="55" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="135" y="365" text-anchor="middle" class="small strong">accepted = earlier</text>
            <text x="48" y="414" class="small">finish_reason = stop</text>
            <text x="48" y="450" class="small">0 accepted → {t('error', '报错')}</text>
            <text x="48" y="476" class="small">{t('not empty audio', '不返回空声音')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0.06} style="transition: opacity 350ms">
            <rect x="255" y="196" width="210" height="300" rx="12" fill="var(--bg)" stroke="var(--gen)" />
            <text x="273" y="224" class="result" style="fill:var(--gen)">R_LENGTH</text>
            <text x="273" y="254" class="small strong">Slow → Fast → collector</text>
            <text x="273" y="282" class="small">{t('reach M → stop generating', '达到 M → 停止生成')}</text>
            <text x="273" y="310" class="small">{t('collector keeps earlier', 'collector 保留之前帧')}</text>
            <rect x="273" y="332" width="174" height="55" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="360" y="365" text-anchor="middle" class="small strong">accepted = earlier</text>
            <text x="273" y="414" class="small">finish_reason = length</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0.06} style="transition: opacity 350ms">
            <rect x="480" y="196" width="210" height="300" rx="12" fill="var(--bg)" stroke="var(--gen)" />
            <text x="498" y="224" class="result" style="fill:var(--gen)">R_ABORT</text>
            <text x="498" y="254" class="small strong">Slow → Fast → collector</text>
            <text x="498" y="282" class="small">{t('cancel requested', '请求中止')}</text>
            <text x="498" y="310" class="small">{t('pending withheld · no success', '拦截待送输出 · 不送成功')}</text>
            <rect x="498" y="332" width="174" height="55" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="585" y="357" text-anchor="middle" class="small strong">abort_state = request id</text>
            <text x="585" y="377" text-anchor="middle" class="small strong">{t('+ clear stream state', '+ 清理流状态')}</text>
            <text x="498" y="414" class="small" opacity={phase >= 4 ? 1 : 0.06} style="transition: opacity 350ms">{t('cleanup returned = local done', 'cleanup 返回 = 本地完成')}</text>
            <text x="498" y="442" class="small">{t('no ACK (reply) or task.cancel', '没有 ACK（回复）或 task.cancel')}</text>
            <text x="498" y="468" class="small">{t('delivered cannot be recalled', '已交付 chunks 无法收回')}</text>
          </g>
          <g opacity={phase >= 5 ? 1 : 0.06} style="transition: opacity 350ms">
            <rect x="30" y="518" width="660" height="72" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="360" y="540" text-anchor="middle" class="small strong">{t('accepted = collector-appended nonterminal frames · work alone ≠ accepted', 'accepted = collector 追加的非结束帧 · 算完不等于 accepted')}</text>
            <text x="360" y="562" text-anchor="middle" class="small">{t('abort+EOS+cap → pending output skipped · no EOS/length winner claimed', 'abort+EOS+上限 → 跳过待处理输出 · 不声明 EOS/长度谁决定最终状态')}</text>
          </g>
        {:else}
          <rect x="18" y="62" width="264" height="86" rx="10" fill="var(--bg)" stroke="var(--line)" />
          <text x="32" y="74" class="small">{t('M = generation cap · P = prompt tokens', 'M = 生成上限 · P = prompt token 数')}</text>
          <text x="32" y="88.5" class="small">{t('4,096 tokens total · −1 keeps one spare', '上下文共 4,096 tokens · −1 留一个空位')}</text>
          <text x="32" y="103" class="small">room = max({fmt(FISH_CONTEXT_LENGTH)}−1−P, 1)</text>
          <text x="32" y="117.5" class="small">M = min({fmt(FISH_REQUEST_DEFAULT_MAX_NEW_TOKENS)} default, {fmt(FISH_IMPLEMENTATION_MAX_NEW_TOKENS)} impl, room)</text>
          <text x="32" y="132" class="small">P=1,000 → room={fmt(FISH_TEACHING_CONTEXT_ROOM)} → M={fmt(FISH_TEACHING_EFFECTIVE_CAP)}</text>
          <text x="32" y="146.5" class="small">{t('cap ≠ accepted-frame count', '上限 ≠ 接受帧数')}</text>

          <rect x="18" y="158" width="264" height="106" rx="11" fill="var(--bg)" stroke={phase >= 1 ? 'var(--gen)' : 'var(--line)'} />
          {#if phase === 0}
            <text x="32" y="180" class="small strong">{t('Three independent R branches', '同一输入 R 的三个独立分支')}</text>
            <text x="32" y="204" class="small">Slow → Fast → collector</text>
            <text x="32" y="228" class="small">{t('budget → branch exits', '上限 → 分支出口')}</text>
          {:else if phase === 1}
            <text x="32" y="180" class="small strong">R_EOS · Slow → Fast → collector</text>
            <text x="32" y="204" class="small">{t('im_end → Fast runs → drop terminal', 'im_end → Fast 运行 → 丢掉结束帧')}</text>
            <text x="32" y="228" class="small">{t('accepted = earlier · finish = stop', '接受之前帧 · finish = stop')}</text>
            <text x="32" y="252" class="small">0 accepted → {t('error', '报错')}</text>
          {:else if phase === 2}
            <text x="32" y="180" class="small strong">R_LENGTH · Slow → Fast → collector</text>
            <text x="32" y="204" class="small">{t('reach M → stop generating', '达到 M → 停止生成')}</text>
            <text x="32" y="228" class="small">{t('accepted = earlier · finish = length', '接受之前帧 · finish = length')}</text>
          {:else if phase === 3}
            <text x="32" y="180" class="small strong">R_ABORT · Slow → Fast → collector</text>
            <text x="32" y="204" class="small">{t('cancel → pending withheld · no success', '中止 → 拦截待送输出 · 不送成功')}</text>
            <text x="32" y="228" class="small">abort_state = request id + clear</text>
            <text x="32" y="252" class="small">{t('delivered cannot be recalled', '已交付 chunks 无法收回')}</text>
          {:else if phase === 4}
            <text x="32" y="180" class="small strong">R_ABORT · {t('local cleanup', '本地清理')}</text>
            <text x="32" y="204" class="small">{t('cleanup returned = local done', 'cleanup 返回 = 本地完成')}</text>
            <text x="32" y="228" class="small">{t('no ACK (reply) or task.cancel', '没有 ACK（回复）或 task.cancel')}</text>
          {:else}
            <text x="32" y="180" class="small">R_EOS · {t('Fast runs → drop terminal → earlier', 'Fast 运行 → 丢结束帧 → 之前帧')}</text>
            <text x="32" y="204" class="small">R_LENGTH · {t('reach M → earlier', '达到 M → 之前帧')}</text>
            <text x="32" y="228" class="small">R_ABORT · {t('requested → abort_state + clear', '请求 → abort_state + 清理')}</text>
            <text x="32" y="252" class="small">Slow → Fast → collector</text>
          {/if}

          <g opacity={phase >= 5 ? 1 : 0.06} style="transition: opacity 350ms">
            <rect x="18" y="276" width="264" height="104" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="32" y="288" class="small strong">{t('accepted = collector-added nonterminal', 'accepted = collector 追加的非结束帧')}</text>
            <text x="32" y="302.5" class="small">{t('abort+EOS+cap → pending skipped', 'abort+EOS+上限 → 跳过待处理输出')}</text>
            <text x="32" y="317" class="small">{t('0 accepted → error · delivered stays', '0 accepted → 报错 · 已交付保留')}</text>
            <text x="32" y="331.5" class="small">{t('no EOS/length winner claimed', '不声明 EOS/长度谁决定最终状态')}</text>
            <text x="32" y="346" class="small">{t('abort_state = request id + clear', 'abort_state = 请求 id + 清理')}</text>
            <text x="32" y="360.5" class="small">{t('cleanup returned = local done', 'cleanup 返回 = 本地完成')}</text>
            <text x="32" y="375" class="small">{t('no ACK (reply) or task.cancel', '没有 ACK（回复）或 task.cancel')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Three independent runs of input R · distinct request ids', '同一输入 R 的三次独立运行 · request id 不同')}</text>
      {:else if step === 6}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'Stream map' : 'Accepted frames enter three windows', '接受帧进入三个窗口')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'F=2,048 samples · W1/W2 reread 20 old' : 'W0 → W1 → W2 · tail ledger', phone ? 'F=2,048 点 · 窗口 1/2 重读 20 旧帧' : '窗口 0 → 1 → 2 · 尾巴账')}</text>
        {#if !phone}
          <text x="30" y="76" class="small">{t('F = 2,048 samples · W1/W2 reread 20 old frames', 'F = 2,048 个采样点 · 窗口 1/2 重读 20 个旧帧')}</text>
          {#each streamEvents as event, i}
            {@const y = 82 + i * 156}
            <g opacity={i <= phase ? 1 : 0.08} style="transition: opacity 400ms">
              <rect x="30" y={y} width="660" height="140" rx="11" fill="var(--bg)" stroke="var(--line)" />
              <text x="48" y={y + 26} class="small strong">{t(event.title, event.titleZh)}</text>
              <text x="48" y={y + 56} class="result">{t(event.delivered, event.deliveredZh)}</text>
              <text x="48" y={y + 84} class="small">{t(event.tail, event.tailZh)}</text>
              <text x="48" y={y + 112} class="small">{t(event.discard, event.discardZh)}</text>
            </g>
          {/each}
          <g opacity={phase >= 2 ? 1 : 0.06} style="transition: opacity 400ms">
            <text x="360" y="566" text-anchor="middle" class="result">{t('total input', '总输入')} = {FISH_FIRST_WINDOW_FRAMES} + {FISH_STREAM_NEXT_INPUT_FRAMES} + {FISH_STREAM_FINAL_INPUT_FRAMES} = {FISH_STREAM_TOTAL_INPUT_FRAMES}</text>
            <text x="360" y="594" text-anchor="middle" class="small">{t('reread context', '重读上下文')} = 20 + 20 = {FISH_STREAM_REDECODED_FRAMES} {t('frames · not played again', '帧 · 不再次播放')}</text>
            <text x="360" y="622" text-anchor="middle" class="result">{t('delivered', '实际交付')} = (40F−512) + 45F + (5F+512) = 90F</text>
            <text x="360" y="650" text-anchor="middle" class="small">512 ÷ 44,100 ≈ 11.6 ms</text>
            <text x="360" y="680" text-anchor="middle" class="small strong">{t('held 512 = crossfade input · not a fixed playback delay', '留下 512 = 交叉混合的输入 · 不是固定播放延迟')}</text>
          </g>
        {:else}
          <rect x="18" y="66" width="264" height="150" rx="11" fill="var(--bg)" stroke="var(--line)" />
          {#if phase < 2}
            {@const event = streamEvents[phase]}
            <text x="32" y="92" class="small strong">{t(event.title, event.titleZh)}</text>
            <text x="32" y="120" class="small">{t(event.deliveredPhone ?? event.delivered, event.deliveredPhoneZh ?? event.deliveredZh)}</text>
            <text x="32" y="148" class="small">{t(event.tailPhone ?? event.tail, event.tailPhoneZh ?? event.tailZh)}</text>
            <text x="32" y="176" class="small">{t(event.discardPhone ?? event.discard, event.discardPhoneZh ?? event.discardZh)}</text>
          {:else}
            <text x="32" y="88" class="small">W0 in40 → (40F−512)new · {t('hold 512', '留 512')}</text>
            <text x="32" y="110" class="small">W1 in20 old +45 new =65</text>
            <text x="32" y="132" class="small">{t('old tail + refreshed 512 → crossfade', '旧尾巴 + 重算 512 → 交叉混合')}</text>
            <text x="32" y="154" class="small">512 fade +(45F−512)new=45F · {t('hold', '留下')}</text>
            <text x="32" y="176" class="small">W2 in20 old +5 new =25</text>
            <text x="32" y="198" class="small">512 fade +5Fnew · {t('release tail', '释放尾巴')}</text>
          {/if}
          <g opacity={phase >= 2 ? 1 : 0.06} style="transition: opacity 400ms">
            <rect x="18" y="230" width="264" height="142" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="32" y="256" class="small">{t('input', '输入')} = 40 + 65 + 25 = {FISH_STREAM_TOTAL_INPUT_FRAMES}</text>
            <text x="32" y="280" class="small">{t('reread', '重读')} = 20 + 20 = {FISH_STREAM_REDECODED_FRAMES} · {t('not replayed', '不重播')}</text>
            <text x="32" y="304" class="small">(40F−512) + 45F + (5F+512) = 90F</text>
            <text x="32" y="328" class="small">512 ÷ 44,100 ≈ 11.6 ms</text>
            <text x="32" y="352" class="small strong">{t('held 512 ≠ fixed playback delay', '留下 512 ≠ 固定播放延迟')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'New constructed request · 90 frames' : 'New constructed request · 90 accepted frames · shipped window rules', phone ? '新构造请求 · 90 帧' : '新构造请求 · 90 个接受帧 · 默认窗口规则')}</text>
      {:else if step === 7}
        {#if phone}
          <text x="18" y="34" class="title">{t('Batch completed requests', '已完成请求合并')}</text>
          <text x="18" y="50" class="label">{t('two completed requests · one vocoder call', '两个已完成请求 · 一次 vocoder 调用')}</text>
          <text x="18" y="80" class="small strong">A [11,90] + B [11,40] · Dual-AR {t('done', '完成')}</text>
          <g opacity={phase >= 1 ? 1 : 0.08} style="transition: opacity 350ms">
            <text x="18" y="102" class="small">{t('11 stored − raw = 10 vocoder rows', '保存 11 行 − raw = 10 行 vocoder codes')}</text>
            <text x="18" y="124" class="small">[batch, code rows, frames] = [2,10,90]</text>
            <text x="18" y="146" class="small">B: 90 − 40 = 50 {t('padding frames', '帧补位')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0.06} style="transition: opacity 350ms">
            <text x="18" y="174" class="small strong">1 vocoder {t('call', '次调用')} → {t('trim each output', '裁切每份输出')}</text>
            <text x="18" y="196" class="small">A: 90F = 184,320 ≈ 4.18 s</text>
            <text x="18" y="218" class="small">B: 40F = 81,920 ≈ 1.86 s</text>
          </g>
          <g opacity={phase >= 1 ? 1 : 0.06} style="transition: opacity 350ms">
            <text x="18" y="240" class="small" style="font-size:10px">Slow raw · engine c0 · Fast c1–c9 · 10 {t('calls', '次调用')} · 11→10</text>
            <text x="18" y="262" class="small" style="font-size:10px">call 0 = context, no code · Slow KV {t('kept', '保留')} · Fast {t('reset', '重置')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0.06} style="transition: opacity 350ms">
            <text x="18" y="286" class="small strong">{t('NEXT · stream the windows', '下一步 · 流式送出三个窗口')}</text>
            <text x="18" y="308" class="small">{t('W0 → W1 → W2 audio → result', '窗口 0 → 1 → 2 声音 → 结果')}</text>
            <text x="18" y="330" class="small">{t('Which message order?', '消息顺序是什么？')}</text>
          </g>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(`Completed: max ${FISH_NONSTREAM_MAX_BATCH} · wait up to ${FISH_NONSTREAM_WAIT_MS} ms`, `已完成：最多 ${FISH_NONSTREAM_MAX_BATCH} 个 · 最多等 ${FISH_NONSTREAM_WAIT_MS} ms`)}</text>
        {:else}
        <text x={phone ? 18 : 30} y="30" class="title">{t(phone ? 'Batch completed requests' : 'Completed requests share one vocoder call', '已完成请求共用一次 vocoder 调用')}</text>
        <text x={phone ? 18 : 30} y="55" class="label">{t(phone ? 'blue = real codes · grey = padding' : 'blue = real code frames · grey = padding removed afterward', '蓝 = 真实 code 帧 · 灰 = 随后裁掉的补位')}</text>
        {#if !phone}
          <rect x="30" y="90" width="160" height="365" rx="12" fill="var(--bg)" stroke="var(--line)" />
          <text x="46" y="119" class="small strong">{t('CONSTRUCTED · COMPLETED', '构造 · 已完成')}</text>
          <rect x="46" y="145" width="128" height="86" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="110" y="179" text-anchor="middle" class="small strong">A · [11,{FISH_NONSTREAM_A_FRAMES}]</text>
          <text x="110" y="207" text-anchor="middle" class="small">{FISH_NONSTREAM_A_FRAMES} {t('frames', '帧')}</text>
          <rect x="46" y="256" width="128" height="86" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="110" y="290" text-anchor="middle" class="small strong">B · [11,{FISH_NONSTREAM_B_FRAMES}]</text>
          <text x="110" y="318" text-anchor="middle" class="small">{FISH_NONSTREAM_B_FRAMES} {t('frames', '帧')}</text>
          <text x="110" y="387" text-anchor="middle" class="small">{t('Dual-AR is done', 'Dual-AR 已完成')}</text>
          <g opacity={phase >= 1 ? 1 : 0.08} style="transition: opacity 350ms">
            <line x1="194" y1="249" x2="216" y2="249" stroke="var(--accent)" stroke-width="2" marker-end="url(#fish-arrow)" />
            <rect x="228" y="90" width="224" height="365" rx="12" fill="var(--bg)" stroke="var(--accent)" />
            <text x="244" y="119" class="small strong">{t('PAD INTO ONE BATCH', '补位成一个 batch')}</text>
            <text x="244" y="145" class="small">{t('11 stored − raw = 10 rows', '保存 11 行 − raw = 10 行')}</text>
            <text x="244" y="171" class="small">[batch, code rows, frames]</text>
            <text x="244" y="201" class="result">[{FISH_NONSTREAM_BATCH_SIZE},10,{FISH_NONSTREAM_PADDED_FRAMES}]</text>
            <text x="244" y="229" class="small">A · 90 {t('real frames', '帧真实内容')}</text>
            <rect x="244" y="242" width="135" height="30" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="244" y="296" class="small">B · 40 + 50</text>
            <rect x="244" y="309" width="60" height="30" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <rect x="304" y="309" width="75" height="30" rx="5" fill="var(--bg)" stroke="var(--faint)" stroke-dasharray="5 4" />
            <text x="244" y="363" class="small">90 − 40 = {FISH_NONSTREAM_B_PADDING_FRAMES} {t('padding frames', '帧补位')}</text>
          </g>
          <g opacity={phase >= 2 ? 1 : 0.06} style="transition: opacity 350ms">
            <rect x="244" y="373" width="192" height="55" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="340" y="407" text-anchor="middle" class="small strong">1 vocoder {t('call', '次调用')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0.06} style="transition: opacity 350ms">
            <line x1="456" y1="249" x2="476" y2="249" stroke="var(--accent)" stroke-width="2" marker-end="url(#fish-arrow)" />
            <rect x="488" y="90" width="202" height="365" rx="12" fill="var(--bg)" stroke="var(--line)" />
            <text x="504" y="119" class="small strong">{t('TRIM EACH OUTPUT', '裁切每份输出')}</text>
            <rect x="504" y="145" width="170" height="108" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="589" y="175" text-anchor="middle" class="small strong">A · 90F</text>
            <text x="589" y="203" text-anchor="middle" class="small">90 × 2,048</text>
            <text x="589" y="231" text-anchor="middle" class="small">= {fmt(FISH_NONSTREAM_A_SAMPLES)} · ≈4.18 s</text>
            <rect x="504" y="278" width="170" height="108" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="589" y="308" text-anchor="middle" class="small strong">B · 40F</text>
            <text x="589" y="336" text-anchor="middle" class="small">40 × 2,048</text>
            <text x="589" y="364" text-anchor="middle" class="small">= {fmt(FISH_NONSTREAM_B_SAMPLES)} · ≈1.86 s</text>
            <text x="589" y="422" text-anchor="middle" class="small">{t('samples, after trimming', '裁切后的采样点')}</text>
          </g>
          <g opacity={phase >= 1 ? 1 : 0.06} style="transition: opacity 350ms">
            <text x="360" y="478" text-anchor="middle" class="small">{t('each frame: Slow raw + engine c0 + Fast c1–c9 · call 0 = context, no code', '每帧：Slow raw + engine c0 + Fast c1–c9 · 第 0 次调用提供上下文，不选 code')}</text>
            <text x="360" y="501" text-anchor="middle" class="small">{t('10 Fast calls · 11 rows · Slow KV kept · Fast reset after each Slow sample · 11→10 vocoder rows', '10 次 Fast 调用 · 保存 11 行 · Slow KV 保留 · 每次 Slow 采样后重置 Fast KV · 送 vocoder 10 行')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0.06} style="transition: opacity 350ms">
            <rect x="30" y="515" width="660" height="100" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="360" y="544" text-anchor="middle" class="small strong">{t('NEXT · STREAM THE WINDOWS', '下一步 · 流式送出三个窗口')}</text>
            <text x="360" y="567" text-anchor="middle" class="small">{t('W0 audio → W1 audio → W2 audio → result', '窗口 0 声音 → 窗口 1 声音 → 窗口 2 声音 → 结果')}</text>
            <text x="360" y="594" text-anchor="middle" class="result">{t('Which messages leave, and in what order?', '哪些消息离开，顺序是什么？')}</text>
          </g>
        {:else}
          <rect x="18" y="82" width="264" height="128" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="32" y="109" class="small strong">{t('CONSTRUCTED · COMPLETED', '构造 · 已完成')}</text>
          <rect x="32" y="126" width="110" height="62" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="87" y="152" text-anchor="middle" class="small strong">A · [11,{FISH_NONSTREAM_A_FRAMES}]</text>
          <text x="87" y="176" text-anchor="middle" class="small">{FISH_NONSTREAM_A_FRAMES} {t('frames', '帧')}</text>
          <rect x="158" y="126" width="110" height="62" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="213" y="152" text-anchor="middle" class="small strong">B · [11,{FISH_NONSTREAM_B_FRAMES}]</text>
          <text x="213" y="176" text-anchor="middle" class="small">{FISH_NONSTREAM_B_FRAMES} {t('frames', '帧')}</text>
          <g opacity={phase >= 1 ? 1 : 0.08} style="transition: opacity 350ms">
            <line x1="150" y1="214" x2="150" y2="237" stroke="var(--accent)" stroke-width="2" marker-end="url(#fish-arrow)" />
            <rect x="18" y="249" width="264" height="212" rx="11" fill="var(--bg)" stroke="var(--accent)" />
            <text x="32" y="277" class="small strong">{t('PAD INTO ONE BATCH', '补位成一个 batch')}</text>
            <text x="32" y="309" class="result">[{FISH_NONSTREAM_BATCH_SIZE},10,{FISH_NONSTREAM_PADDED_FRAMES}]</text>
            <text x="32" y="343" class="small">A · 90 {t('real frames', '帧真实内容')}</text>
            <rect x="32" y="356" width="216" height="25" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="32" y="410" class="small">B · 40 + 50 = 90</text>
            <rect x="32" y="422" width="96" height="25" rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <rect x="128" y="422" width="120" height="25" rx="5" fill="var(--bg)" stroke="var(--faint)" stroke-dasharray="5 4" />
          </g>
          <g opacity={phase >= 2 ? 1 : 0.06} style="transition: opacity 350ms">
            <line x1="150" y1="465" x2="150" y2="488" stroke="var(--accent)" stroke-width="2" marker-end="url(#fish-arrow)" />
            <rect x="18" y="500" width="264" height="58" rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="536" text-anchor="middle" class="small strong">1 vocoder {t('call', '次调用')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0.06} style="transition: opacity 350ms">
            <rect x="18" y="585" width="264" height="147" rx="11" fill="var(--bg)" stroke="var(--line)" />
            <text x="32" y="613" class="small strong">{t('TRIM EACH OUTPUT', '裁切每份输出')}</text>
            <text x="32" y="649" class="small">A · 90F = {fmt(FISH_NONSTREAM_A_SAMPLES)} · ≈4.18 s</text>
            <text x="32" y="681" class="small">B · 40F = {fmt(FISH_NONSTREAM_B_SAMPLES)} · ≈1.86 s</text>
            <text x="32" y="713" class="small">{t('samples · B loses 50 pad frames', '采样点 · B 裁掉 50 帧补位')}</text>
          </g>
          <g opacity={phase >= 1 ? 1 : 0.06} style="transition: opacity 350ms">
            <text x="150" y="750" text-anchor="middle" class="small">{t('frame: raw + c0 + c1–c9 · 10 Fast calls', '每帧：raw + c0 + c1–c9 · 10 次 Fast 调用')}</text>
            <text x="150" y="773" text-anchor="middle" class="small">{t('Slow KV kept · Fast reset · 11→10 vocoder rows', 'Slow KV 保留 · Fast 重置 · 送 vocoder 10 行')}</text>
          </g>
          <g opacity={phase >= 3 ? 1 : 0.06} style="transition: opacity 350ms">
            <rect x="18" y="785" width="264" height="92" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="150" y="809" text-anchor="middle" class="small strong">{t('NEXT · STREAM THE WINDOWS', '下一步 · 流式送出三个窗口')}</text>
            <text x="150" y="834" text-anchor="middle" class="small">{t('W0 → W1 → W2 audio → result', '窗口 0 → 1 → 2 声音 → 结果')}</text>
            <text x="150" y="860" text-anchor="middle" class="result">{t('Which message order?', '消息顺序是什么？')}</text>
          </g>
        {/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t(`Completed: max ${FISH_NONSTREAM_MAX_BATCH} · wait up to ${FISH_NONSTREAM_WAIT_MS} ms`, `已完成：最多 ${FISH_NONSTREAM_MAX_BATCH} 个 · 最多等 ${FISH_NONSTREAM_WAIT_MS} ms`) : t(`Completed defaults: max ${FISH_NONSTREAM_MAX_BATCH}, wait up to ${FISH_NONSTREAM_WAIT_MS} ms for more. Streaming stays per request.`, `已完成请求默认最多 ${FISH_NONSTREAM_MAX_BATCH} 个，额外请求最多等 ${FISH_NONSTREAM_WAIT_MS} ms；流式 chunks 仍逐请求运行。`)}</text>
        {/if}
      {:else if step === 8}
        {#if phone}
          <text x="18" y="34" class="title">{t('Stream, then result', '先送声音，再送结果')}</text>
          <text x="18" y="50" class="label">{t("Step 7's R · 90 accepted frames", '第 7 步的 R · 90 个接受帧')}</text>
          <text x="18" y="72" class="small">{t('result = final note · usage = token/time counts', 'result = 最终说明 · usage = token／时间计数')}</text>
          <rect x="18" y="86" width="264" height="96" rx="10" fill={phase >= 4 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} />
          {#if phase === 0}
            <text x="32" y="114" class="small strong">R · 90 {t('accepted frames', '个接受帧')}</text>
            <text x="32" y="142" class="small">W0 → W1 → W2</text>
            <text x="32" y="168" class="small">{t('No message has left yet', '还没有消息离开')}</text>
          {:else if phase < 4}
            {@const output = streamOutputs[phase - 1]}
            <text x="32" y="114" class="small strong">{phase} · {output.window} · type="stream"</text>
            <text x="32" y="142" class="result">{t('audio', '声音')} = {output.samples}</text>
            <text x="32" y="168" class="small">{t('one audio piece leaves', '一段声音离开')}</text>
          {:else}
            <text x="32" y="108" class="small strong">4 · type="result"</text>
            <text x="32" y="132" class="small">modality = audio ({t('output kind', '输出种类')})</text>
            <text x="32" y="154" class="small">sample_rate · usage?</text>
            <text x="32" y="176" class="small">finish_reason? · ? = {t('if present', '如果存在')}</text>
          {/if}
          <g opacity={phase >= 4 ? 1 : 0} style="transition: opacity 350ms">
            <rect x="18" y="194" width="264" height="72" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="32" y="216" class="small">1 W0 → 2 W1 → 3 W2 · stream audio</text>
            <text x="32" y="238" class="small">4 result · modality + sample_rate</text>
            <text x="32" y="260" class="small strong">3 {t('audio', '段声音')} + 1 result · {t('audio first', '声音在前')}</text>
            <text x="18" y="282" class="small strong">{t('NEXT · D delivered / H heard · where waits?', '下一步 · D 已交付 / H 已播放 · 在哪等？')}</text>
          </g>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed order · no network or playback timing', '构造顺序 · 未测网络或播放时间')}</text>
        {:else}
          <text x="30" y="30" class="title">{t('Streaming audio leaves before the final result', '流式声音先于最终结果离开')}</text>
          <text x="30" y="55" class="label">{t("Step 7's constructed R · 90 accepted frames · one request", '第 7 步的构造请求 R · 90 个接受帧 · 同一请求')}</text>
          <text x="30" y="78" class="small">{t('stream = one audio piece · result = final note · usage = token/time counts', 'stream = 一段声音 · result = 最终说明 · usage = token／时间计数')}</text>
          <rect x="30" y="90" width="660" height="88" rx="11" fill="var(--bg)" stroke="var(--line)" />
          <text x="48" y="120" class="small strong">{t('THE SAME THREE WINDOWS FROM STEP 7', '第 7 步的同一组三个窗口')}</text>
          <text x="48" y="150" class="small">W0 → W1 → W2 · 90 {t('accepted frames', '个接受帧')}</text>
          <line x1="360" y1="184" x2="360" y2="234" stroke="var(--accent)" stroke-width="2" marker-end="url(#fish-arrow)" opacity={phase >= 1 ? 1 : 0.08} style="transition: opacity 350ms" />
          <text x="30" y="222" class="small strong">{t('OUTBOX · messages leaving the scheduler', 'OUTBOX · 离开 scheduler 的消息')}</text>
          {#each streamOutputs as output, i}
            {@const x = 30 + i * 165}
            <g opacity={phase >= i + 1 ? 1 : 0} style="transition: opacity 350ms">
              <rect x={x} y="264" width="145" height="142" rx="10" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={x + 12} y="290" class="small strong">{i + 1} · {output.window}</text>
              <text x={x + 12} y="318" class="small">type="stream"</text>
              <text x={x + 12} y="348" class="result">{output.samples}</text>
              <text x={x + 12} y="378" class="small">{t('audio leaves', '声音离开')}</text>
              {#if i < 2}
                <line x1={x + 149} y1="335" x2={x + 161} y2="335" stroke="var(--accent)" stroke-width="2" marker-end="url(#fish-arrow)" />
              {/if}
            </g>
          {/each}
          <g opacity={phase >= 4 ? 1 : 0} style="transition: opacity 350ms">
            <rect x="525" y="264" width="145" height="164" rx="10" fill="var(--gen-soft)" stroke="var(--gen)" />
            <text x="537" y="290" class="small strong">4 · type="result"</text>
            <text x="537" y="314" class="small">modality = audio</text>
            <text x="537" y="336" class="small">({t('output kind', '输出种类')})</text>
            <text x="537" y="358" class="small">sample_rate</text>
            <text x="537" y="380" class="small">usage?</text>
            <text x="537" y="400" class="small">finish_reason?</text>
            <text x="537" y="420" class="small">? = {t('if present', '如果存在')}</text>
            <rect x="30" y="470" width="660" height="110" rx="12" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="360" y="500" text-anchor="middle" class="small strong">{t('NEXT · DELIVERED IS NOT HEARD', '下一步 · 已交付不等于已播放')}</text>
            <text x="360" y="530" text-anchor="middle" class="small">D = delivered · H = heard</text>
            <text x="360" y="558" text-anchor="middle" class="result">{t('Where does audio wait before it is heard?', '声音播放前在哪里等待？')}</text>
          </g>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed message order from pinned source · no network or playback timing', '构造消息顺序来自 pinned 源码 · 未测网络或播放时间')}</text>
        {/if}
      {:else if step === 9}
        {#if phone}
          <text x="18" y="34" class="title">{t('Delivered is not heard', '交付不等于播放')}</text>
          <text x="18" y="50" class="label">{t('new reply ≠ R · Ch. 12 Step 1', '独立新回答 ≠ R · 第 12 章第 1 步')}</text>
          <text x="18" y="72" class="small">G = generated · D = delivered · H = heard</text>
          {#each timeRows as row}
            <g opacity={phase >= row.at ? 1 : 0} style="transition: opacity 350ms">
              <text x="18" y={96 + row.at * 44 + 16} class="small strong">{row.key} = {seconds(row.ms)} s</text>
              <text x="18" y={96 + row.at * 44 + 34} class="small">{t(row.gloss, row.glossZh)}</text>
              <rect x="110" y={96 + row.at * 44} width={phoneBarWidth(row.ms)} height="24" rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
            </g>
          {/each}
          <g opacity={phase >= 3 ? 1 : 0} style="transition: opacity 350ms">
            <rect x={110 + phoneBarWidth(DUPLEX_DELIVERED_MS)} y="96" width={phoneBarWidth(DUPLEX_SERVER_QUEUED_MS)} height="24" rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
            <rect x={110 + phoneBarWidth(DUPLEX_HEARD_MS)} y="140" width={phoneBarWidth(DUPLEX_DELIVERED_UNPLAYED_MS)} height="24" rx="6" fill="var(--eos-soft)" stroke="var(--eos)" />
            <text x="18" y="236" class="small" style="fill:var(--gen)">G−D = {seconds(DUPLEX_SERVER_QUEUED_MS)} s · {t('server queue', '服务器队列')}</text>
            <text x="18" y="258" class="small" style="fill:var(--eos)">D−H = {seconds(DUPLEX_DELIVERED_UNPLAYED_MS)} s · {t('client unplayed', '客户端未播放')}</text>
          </g>
          <g opacity={phase >= 4 ? 1 : 0} style="transition: opacity 350ms">
            <text x="18" y="278" class="small strong">{t('NEXT · Ch. 12 Step 1 · what can the server drop?', '下一步 · 第 12 章第 1 步 · 服务器能删什么？')}</text>
          </g>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed positions · delivery ≠ acoustic playback', '构造位置 · 交付不等于真实播放')}</text>
        {:else}
          <text x="30" y="30" class="title">{t('Delivered is not heard', '交付不等于播放')}</text>
          <text x="30" y="55" class="label">{t('New constructed old reply · same 2.5 s as Ch. 12 Step 1', '新构造旧回答 · 与第 12 章第 1 步同为 2.5 秒')}</text>
          <text x="30" y="78" class="small">G = generated · D = delivered · H = heard · {t('one time scale', '同一把时间尺')}</text>
          {#each timeRows as row}
            {@const y = 110 + row.at * 90}
            <g opacity={phase >= row.at ? 1 : 0} style="transition: opacity 350ms">
              <text x="30" y={y + 20} class="small strong">{t(row.name, row.nameZh)}</text>
              <text x="30" y={y + 42} class="small">{row.key} = {seconds(row.ms)} s · {t(row.gloss, row.glossZh)}</text>
              <rect x="240" y={y} width={barWidth(row.ms)} height="50" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x="655" y={y + 31} text-anchor="end" class="result">{seconds(row.ms)} s</text>
            </g>
          {/each}
          <g opacity={phase >= 3 ? 1 : 0} style="transition: opacity 350ms">
            <rect x={240 + barWidth(DUPLEX_DELIVERED_MS)} y="110" width={barWidth(DUPLEX_SERVER_QUEUED_MS)} height="50" rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
            <rect x={240 + barWidth(DUPLEX_HEARD_MS)} y="200" width={barWidth(DUPLEX_DELIVERED_UNPLAYED_MS)} height="50" rx="7" fill="var(--eos-soft)" stroke="var(--eos)" />
            <rect x="30" y="420" width="660" height="66" rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x="48" y="444" class="small" style="fill:var(--gen)">G−D = {seconds(DUPLEX_GENERATED_MS)}−{seconds(DUPLEX_DELIVERED_MS)} = {seconds(DUPLEX_SERVER_QUEUED_MS)} s · {t('server queue', '服务器队列')}</text>
            <text x="48" y="470" class="small" style="fill:var(--eos)">D−H = {seconds(DUPLEX_DELIVERED_MS)}−{seconds(DUPLEX_HEARD_MS)} = {seconds(DUPLEX_DELIVERED_UNPLAYED_MS)} s · {t('client unplayed', '客户端未播放')}</text>
          </g>
          <g opacity={phase >= 4 ? 1 : 0} style="transition: opacity 350ms">
            <rect x="30" y="510" width="660" height="70" rx="11" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="360" y="538" text-anchor="middle" class="small strong">{t('NEXT · WHAT CAN THE SERVER DROP?', '下一步 · 服务器能删什么？')}</text>
            <text x="360" y="564" text-anchor="middle" class="small">Ch. 12 Step 1 · {t('same constructed reply · what is outside its queues?', '同一构造旧回答 · 什么已经离开队列？')}</text>
          </g>
          <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t('Constructed positions · delivery does not prove acoustic playback', '构造位置 · 交付不能证明真实播放')}</text>
        {/if}
      {/if}
      {#if PHASE_COUNTS[step] > 0}
        <LoopProgress ms={lapMs} {lap} x={phone ? (step === 4 ? 236 : 214) : 640} y={phone ? 8 : 68} label={step === 6 ? t('loops', '循环') : step === 9 ? t('loops · frame = current', '循环 · 描边 = 当前') : t('loops · red = current', '循环 · 红框 = 当前')} />
      {/if}
      {#if focus}
        <rect class="motion-focus" x={focus.x - 4} y={focus.y - 4} width={focus.w + 8} height={focus.h + 8} rx="12" fill="none" stroke={step === 9 ? 'var(--fg)' : 'var(--eos)'} stroke-width="3" />
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} caption={cur.caption} captionZh={cur.captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .label { font-size: 13px; fill: var(--fg); }
  .small { font-size: 13px; fill: var(--fg); }
  .result { font-family: var(--mono); font-size: 15px; font-weight: 650; fill: var(--fg); }
  .code { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .motion-focus { pointer-events: none; transition: x 240ms, y 240ms, width 240ms, height 240ms; }
  @media (min-width: 901px) {
    .label, .small, .code { font-size: var(--fish-small); }
    .canvas :global(.footnote), .canvas :global(.tag) { font-size: var(--fish-footnote); }
  }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .label, .small { font-size: 12px; }
    .result { font-size: 12px; }
    .code { font-size: 12px; }
  }
</style>
