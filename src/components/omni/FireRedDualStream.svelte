<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { FR_SAMPLE_RATE, FR_LATENT_FRAMES_PER_SECOND, FR_LATENT_FRAME_MS, FR_PATCH_FRAMES, FR_PATCH_MS, FR_PATCH_SAMPLES, FR_EXAMPLE_PATCHES, FR_EXAMPLE_MS, FR_EXAMPLE_SAMPLES, FR_EULER_STEPS, FR_TEXT_STEPS, FR_PATCH_STEPS, FR_CONTROL_TOKEN, FR_TEXT_PAD_TOKEN, FR_MAX_PATCHES, FR_ENGINE_TOKEN_SLACK, FR_ENGINE_TOKEN_BUDGET, FR_FEED_TOKENS, FR_FEED_PATCH_COUNTS, FR_PATCH_VALUES, FR_CFG, FR_CFG_CONDITIONAL_WEIGHT, FR_EXAMPLE_CONDITIONAL_VELOCITY, FR_EXAMPLE_UNCONDITIONAL_VELOCITY, FR_EXAMPLE_BLENDED_VELOCITY, FR_PATCH_ENCODER_DEPTH, FR_BACKBONE_HIDDEN, FR_DEFAULT_STOP_THRESHOLD, FR_DEFAULT_MIN_PATCHES, FR_DEFAULT_MIN_MS, FR_MAX_MS, FR_TEST_STOP_THRESHOLD, FR_TEST_MIN_PATCHES, FR_TEST_STOP_DECODE, FR_TEST_STOP_PATCHES, FR_TEST_STOP_NEW_PATCHES } from '../../omni/numbers';

  type Scene = 'patch' | 'schedule' | 'flow' | 'feedback' | 'stop';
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
    scene: 'patch',
    caption: 'One patch holds 160 ms and needs ten Euler updates. Replaying it repeats that work and duplicates its audio.',
    captionZh: '一个 patch 有 160 ms，要做 10 次 Euler 更新。重放会重复计算，还会多发声音。',
    title: 'ONE PATCH · 160 ms · 10 UPDATES',
    titleZh: '一个 patch · 160 ms · 10 次更新',
    phoneTitle: '160 ms · 10 UPDATES',
    phoneTitleZh: '160 ms · 10 次更新',
    phases: ['frames', 'noise', 'u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8', 'u9', 'u10', 'audio', 'question'],
  }, {
    scene: 'schedule',
    caption: 'The Speaker example alternates two text feeds and one patch feed. The seven feeds produce two patches.',
    captionZh: 'Speaker 算例按两次文本 feed、一次 patch feed 交替。七次 feed 产生两个 patch。',
    title: 'TWO TEXT FEEDS, THEN ONE PATCH FEED',
    titleZh: '两次文本 feed，再一次 patch feed',
    phoneTitle: '2 TEXT + 1 PATCH',
    phoneTitleZh: '2 次文本 + 1 次 patch',
    phases: ['prefill', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6', 'budget', 'question'],
  }, {
    scene: 'flow',
    caption: 'One C feed runs ten Euler updates. Each blends two velocities, then changes only the last four frames.',
    captionZh: '一次 C feed 做 10 次 Euler 更新。每次混合两种变化量，只改最后四帧。',
    title: 'TEN GUIDED UPDATES MAKE ONE PATCH',
    titleZh: '十次引导更新做出一个 patch',
    phoneTitle: '10 UPDATES · 1 PATCH',
    phoneTitleZh: '10 次更新 · 1 个 patch',
    phases: ['inputs', 'rows', 'blend', 'u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8', 'u9', 'u10', 'result', 'question'],
  }, {
    scene: 'feedback',
    caption: 'Each patch goes to the vocoder now and back into the backbone. The next patch feed uses that folded embedding.',
    captionZh: '每个 patch 立即交给 vocoder，也折回 backbone。下一次 patch feed 使用折叠后的 embedding。',
    title: 'ONE PATCH, TWO CONSUMERS',
    titleZh: '一个 patch，两个消费者',
    phoneTitle: '1 PATCH · 2 CONSUMERS',
    phoneTitleZh: '1 个 patch · 2 个消费者',
    phases: ['patch', 'fork', 'vocoder', 'samples', 'encoder', 'queue', 'next', 'question'],
  }, {
    scene: 'stop',
    caption: 'The stopping patch arrives before the next patch feed checks stop. This test finishes at decode 6 with two patches.',
    captionZh: '先产出停止 patch，下一次 patch feed 才判停。本测试在 decode 6 判停，保留两个 patch。',
    title: 'THE NEXT PATCH FEED OWNS STOP',
    titleZh: '下一次 patch feed 决定停止',
    phoneTitle: 'STOP AFTER THE PATCH',
    phoneTitleZh: '先出 patch，再判停',
    phases: ['schedule', 'patch1', 'patch2', 'score', 'minimum', 'finish', 'defaults', 'question'],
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

  const PHASE_MS = 1200, REST_MS = 2400;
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
  const H = $derived(phone ? (cur.scene === 'schedule' || cur.scene === 'feedback' ? 390 : cur.scene === 'flow' || cur.scene === 'stop' ? 400 : 320) : 500);
  const fmt = (n: number) => n.toLocaleString('en-US');
  const updateCount = $derived(phase >= 12 ? FR_EULER_STEPS : Math.max(0, phase - 1));
  const activeUpdate = $derived(updateCount);
  const patchCount = $derived(phase >= 12 ? FR_EXAMPLE_PATCHES : 0);
  const sampleCount = $derived(patchCount * FR_PATCH_SAMPLES);
  const updates = Array.from({ length: FR_EULER_STEPS }, (_, i) => i + 1);
  const feedRows = FR_FEED_TOKENS.map((token, index) => ({
    token,
    event: index === 0 ? 'post_prefill' : `decode ${index}`,
    phoneEvent: index === 0 ? 'prefill' : `decode ${index}`,
    patches: FR_FEED_PATCH_COUNTS[index],
  }));
  const visibleFeedCount = $derived(cur.scene === 'schedule' ? Math.min(phase + 1, feedRows.length) : 0);
  const schedulePatchCount = $derived(visibleFeedCount ? feedRows[visibleFeedCount - 1].patches : 0);
  const currentFeedIndex = $derived(cur.scene === 'schedule' && phase < feedRows.length ? phase : -1);
  const flowUpdateCount = $derived(cur.scene === 'flow' ? (phase >= 13 ? FR_EULER_STEPS : Math.max(0, phase - 2)) : 0);
  const streamedPatchCount = $derived(cur.scene === 'feedback' && phase >= 2 ? 1 : 0);
  const feedbackQueueCount = $derived(cur.scene === 'feedback' && phase >= 5 ? 1 : 0);
  const nextPatchFeed = $derived(cur.scene === 'feedback' && phase >= 6 ? 'ready' : 'waiting');
  const stopPatchCount = $derived(cur.scene === 'stop' ? (phase >= 2 ? FR_TEST_STOP_PATCHES : phase >= 1 ? 1 : 0) : 0);
  const stopFinished = $derived(cur.scene === 'stop' && phase >= 5);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} data-update-count={updateCount} data-patch-count={patchCount} data-sample-count={sampleCount} data-feed-count={visibleFeedCount} data-schedule-patch-count={schedulePatchCount} data-current-feed-index={currentFeedIndex} data-engine-token-budget={cur.scene === 'schedule' && phase >= 7 ? FR_ENGINE_TOKEN_BUDGET : 0} data-flow-update-count={flowUpdateCount} data-blended-velocity={cur.scene === 'flow' && phase >= 2 ? FR_EXAMPLE_BLENDED_VELOCITY.toFixed(1) : 'waiting'} data-streamed-patch-count={streamedPatchCount} data-feedback-queue-count={feedbackQueueCount} data-next-patch-feed={nextPatchFeed} data-stop-patch-count={stopPatchCount} data-stop-finished={stopFinished} data-stop-new-patches={stopFinished ? FR_TEST_STOP_NEW_PATCHES : 0}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      {#if cur.scene === 'patch'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">{t(phone ? 'NEW · text → Speaker → patches → sound' : 'NEW CONSTRUCTED · text → Speaker → patches → sound', '新构造例 · 文本 → Speaker → patch → 声音')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 77} class="small">{t(phone ? 'latent frame = 40 ms of sound features' : 'latent frame = 40 ms of sound features · 4 frames = 1 patch', phone ? 'latent 帧 = 40 ms 声音特征' : 'latent 帧 = 40 ms 声音特征 · 4 帧 = 1 个 patch')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 97} class="small">{t(phone ? 'Euler update = one small change' : 'Euler update = one small change from noise toward a patch', phone ? 'Euler 更新 = 向 patch 改一小步' : 'Euler 更新 = 从噪声向 patch 改一小步')}</text>

      <rect x={phone ? 18 : 30} y={phone ? 80 : 116} width={phone ? 264 : 660} height={phone ? 46 : 72} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 28 : 48} y={phone ? 98 : 142} class="code">1 ÷ {FR_LATENT_FRAMES_PER_SECOND} s = {FR_LATENT_FRAME_MS} ms · {FR_PATCH_FRAMES} × {FR_LATENT_FRAME_MS} = {FR_PATCH_MS} ms</text>
      <text x={phone ? 28 : 48} y={phone ? 116 : 168} class="code">{phone ? `${FR_PATCH_MS / 1000} × ${fmt(FR_SAMPLE_RATE)} = ${fmt(FR_PATCH_SAMPLES)} samples` : `${FR_PATCH_MS / 1000} s × ${fmt(FR_SAMPLE_RATE)} samples/s = ${fmt(FR_PATCH_SAMPLES)} samples`}</text>

      <g data-noise-patch>
        <rect x={phone ? 18 : 30} y={phone ? 136 : 210} width={phone ? 80 : 180} height={phone ? 66 : 94} rx="8" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 3 : 1} />
        <text x={phone ? 58 : 120} y={phone ? 152 : 232} text-anchor="middle" class="small strong">{t(phone ? 'NOISE' : 'NOISE + HISTORY', phone ? '噪声' : '噪声 + 历史')}</text>
        {#each Array(FR_PATCH_FRAMES) as _, i}
          <rect x={phone ? 25 + i * 17 : 48 + i * 38} y={phone ? 160 : 246} width={phone ? 13 : 30} height={phone ? 22 : 34} rx="3" fill="var(--accent-soft)" stroke="var(--accent)" opacity={phase >= 1 ? 1 : 0.45} />
        {/each}
        <text x={phone ? 58 : 120} y={phone ? 195 : 294} text-anchor="middle" class="tag">4 × 64{phone ? '' : ` · ${t('last 4 frames change', '只改最后 4 帧')}`}</text>
      </g>
      <path d={phone ? 'M 100 169 H 105' : 'M 214 257 H 236'} stroke="var(--line)" stroke-width="2" />

      <g data-euler-updates>
        <rect x={phone ? 108 : 240} y={phone ? 136 : 210} width={phone ? 88 : 240} height={phone ? 66 : 94} rx="8" fill="var(--bg)" stroke={phase >= 2 && phase <= 11 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 2 && phase <= 11 ? 3 : 1} />
        <text x={phone ? 152 : 360} y={phone ? 152 : 232} text-anchor="middle" class="small strong">{updateCount} / {FR_EULER_STEPS} {t('UPDATES', '次更新')}</text>
        {#each updates as update}
          <rect data-update={update} x={phone ? 114 + ((update - 1) % 5) * 15 : 258 + ((update - 1) % 5) * 42} y={phone ? 160 + Math.floor((update - 1) / 5) * 17 : 246 + Math.floor((update - 1) / 5) * 25} width={phone ? 12 : 34} height={phone ? 13 : 20} rx="3" fill={update <= updateCount ? 'var(--accent-soft)' : 'var(--bg)'} stroke={update === activeUpdate && updateCount > 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={update === activeUpdate && updateCount > 0 ? 2 : 1} />
          <text x={phone ? 120 + ((update - 1) % 5) * 15 : 275 + ((update - 1) % 5) * 42} y={phone ? 170 + Math.floor((update - 1) / 5) * 17 : 261 + Math.floor((update - 1) / 5) * 25} text-anchor="middle" class="tick">{update}</text>
        {/each}
      </g>
      <path d={phone ? 'M 198 169 H 201' : 'M 484 257 H 506'} stroke="var(--line)" stroke-width="2" />

      <g data-generated-patch opacity={phase >= 12 ? 1 : 0.25}>
        <rect x={phone ? 204 : 510} y={phone ? 136 : 210} width={phone ? 78 : 180} height={phone ? 66 : 94} rx="8" fill="var(--accent-soft)" stroke={phase >= 12 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 12 ? 3 : 1} />
        <text x={phone ? 243 : 600} y={phone ? 152 : 232} text-anchor="middle" class="small strong">{t('NEW PATCH', '新 PATCH')}</text>
        {#each Array(FR_PATCH_FRAMES) as _, i}
          <rect x={phone ? 211 + i * 16 : 528 + i * 38} y={phone ? 160 : 246} width={phone ? 12 : 30} height={phone ? 22 : 34} rx="3" fill="var(--accent-soft)" stroke="var(--accent)" />
        {/each}
        <text x={phone ? 243 : 600} y={phone ? 195 : 294} text-anchor="middle" class="tag">{FR_PATCH_MS} ms{phone ? '' : ` · ${t('one patch', '一个 patch')}`}</text>
      </g>

      <g data-example-total opacity={phase >= 12 ? 1 : 0.2}>
        <rect x={phone ? 18 : 30} y={phone ? 212 : 330} width={phone ? 264 : 660} height={phone ? 46 : 68} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 48} y={phone ? 230 : 356} class="code">{t('chapter example', '本章算例')} · {FR_EXAMPLE_PATCHES} × {FR_PATCH_MS} ms = {FR_EXAMPLE_MS} ms</text>
        <text x={phone ? 28 : 48} y={phone ? 248 : 382} class="code">{FR_EXAMPLE_PATCHES} × {fmt(FR_PATCH_SAMPLES)} = {fmt(FR_EXAMPLE_SAMPLES)} samples · {t('no duplicate', '不重复')}</text>
      </g>
      <rect x={phone ? 18 : 30} y={phone ? 264 : 416} width={phone ? 9 : 10} height={phone ? 9 : 10} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 33 : 48} y={phone ? 272 : 426} class="tag">{t('blue = sound features and patches', '蓝 = 声音特征和 patch')}</text>
      <text data-next-question="schedule" x={W / 2} y={phone ? 290 : 458} text-anchor="middle" class="result" opacity={phase >= 13 ? 1 : 0}>{t(phone ? '2 text + 1 patch: what order?' : 'Two text feeds, one patch feed: what order?', phone ? '文本 + patch：顺序是什么？' : '两次文本 feed、一次 patch feed：顺序是什么？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'shape + updates · no timing or quality' : 'Shape and update count only · no latency or audio quality measured', phone ? '形状和更新 · 未测时间或音质' : '只画形状和更新次数 · 未测延迟或音质')}</text>
      {:else if cur.scene === 'schedule'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">(2,1) = {t('2 text feeds + 1 patch feed per group', '每组 2 次文本 feed + 1 次 patch feed')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 77} class="small">C = control token {FR_CONTROL_TOKEN} · P = {t('text padding', '文本 padding')} {FR_TEXT_PAD_TOKEN}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 95} class="small">{t('C keeps the engine rail; it is not an audio token', 'C 只保持引擎轨道，不是声音 token')}</text>
      <rect x={phone ? 18 : 30} y={phone ? 80 : 112} width={phone ? 264 : 660} height={phone ? 36 : 34} rx="7" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 28 : 48} y={phone ? 103 : 135} class="code">{t(phone ? 'public test · 7 feeds · same request' : 'public test · post_prefill + decode 1–6 · same request', phone ? '公开测试 · 7 次 feed · 同一请求' : '公开测试 · post_prefill + decode 1–6 · 同一请求')}</text>

      {#each feedRows as row, i}
        {@const desktopX = 48 + i * 90}
        {@const desktopY = 174}
        {@const phoneX = 18 + (i % 4) * 66}
        {@const phoneY = 138 + Math.floor(i / 4) * 70}
        {@const shown = i < visibleFeedCount}
        <g data-feed={i} opacity={shown ? 1 : 0.15}>
          <rect x={phone ? phoneX : desktopX} y={phone ? phoneY : desktopY} width={phone ? 60 : 82} height={phone ? 56 : 88} rx="7" fill={row.token === FR_CONTROL_TOKEN ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={i === currentFeedIndex ? 'var(--fg)' : 'var(--line)'} stroke-width={i === currentFeedIndex ? 3 : 1} />
          <text x={phone ? phoneX + 30 : desktopX + 41} y={phone ? phoneY - 10 : desktopY - 10} text-anchor="middle" class="tag">{t(phone ? row.phoneEvent : row.event, phone ? row.phoneEvent : row.event)}</text>
          <text x={phone ? phoneX + 30 : desktopX + 41} y={phone ? phoneY + 20 : desktopY + 27} text-anchor="middle" class="code strong">{row.token === FR_CONTROL_TOKEN ? 'C' : row.token === FR_TEXT_PAD_TOKEN ? 'P' : row.token}</text>
          <text x={phone ? phoneX + 30 : desktopX + 41} y={phone ? phoneY + 35 : desktopY + 48} text-anchor="middle" class="tag">{row.token === FR_CONTROL_TOKEN ? `id=${FR_CONTROL_TOKEN}` : row.token === FR_TEXT_PAD_TOKEN ? FR_TEXT_PAD_TOKEN : t('text', '文本')}</text>
          <text x={phone ? phoneX + 30 : desktopX + 41} y={phone ? phoneY + 50 : desktopY + 73} text-anchor="middle" class="code">p={row.patches}</text>
        </g>
      {/each}

      <rect x={phone ? 18 : 30} y={phone ? 270 : 274} width={phone ? 9 : 10} height={phone ? 9 : 10} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 33 : 48} y={phone ? 278 : 284} class="tag">{t('blue = text feed', '蓝 = 文本 feed')}</text>
      <rect x={phone ? 142 : 330} y={phone ? 270 : 274} width={phone ? 9 : 10} height={phone ? 9 : 10} rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 157 : 348} y={phone ? 278 : 284} class="tag">{t('orange = patch feed', '橙 = patch feed')}</text>

      <g data-group-map>
        <rect x={phone ? 18 : 30} y={phone ? 284 : 294} width={phone ? 264 : 660} height={phone ? 44 : 76} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 48} y={phone ? 300 : 320} class="code" opacity={phase >= 2 ? 1 : 0.2}>G1 · [101, 102, C] → patch 1</text>
        <text x={phone ? 28 : 48} y={phone ? 318 : 344} class="code" opacity={phase >= 5 ? 1 : 0.2}>G2 · [103, P, C] → patch 2 · P {t('starts G3', '开启 G3')}</text>
        {#if !phone}<text x="48" y="362" class="tag">7 feeds · 2 patches · {t('the last P belongs to the next group', '最后的 P 属于下一组')}</text>{/if}
      </g>
      <g data-engine-budget opacity={phase >= 7 ? 1 : 0.15}>
        <rect x={phone ? 18 : 30} y={phone ? 334 : 386} width={phone ? 264 : 660} height={phone ? 30 : 56} rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 28 : 48} y={phone ? 353 : 410} class="code">({FR_TEXT_STEPS} + {FR_PATCH_STEPS}) ÷ {FR_PATCH_STEPS} × {FR_MAX_PATCHES} + {FR_ENGINE_TOKEN_SLACK} = {fmt(FR_ENGINE_TOKEN_BUDGET)}</text>
        {#if !phone}<text x="48" y="430" class="tag">feeds per patch × maximum patches + engine slack</text>{/if}
      </g>
      <text data-next-question="flow" x={W / 2} y={phone ? 374 : 464} text-anchor="middle" class="result" opacity={phase >= 8 ? 1 : 0}>{t(phone ? 'Inside C: what makes the patch?' : 'Inside C: what makes the patch?', phone ? 'C 里面怎样做出 patch？' : 'C 里面怎样做出 patch？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'public schedule · C is not sound' : 'Exact public schedule · C is a rail token, not sampled audio', phone ? '公开日程 · C 不是声音 token' : '公开测试日程 · C 不是采样声音 token')}</text>
      {:else if cur.scene === 'flow'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">DiT = {t('the patch calculator', 'patch 计算器')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 77} class="small">velocity = {t('how much an update moves the values', '一次更新让数值改变多少')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 95} class="small">guidance = {t(phone ? 'blend two velocities' : 'blend conditioned and zero-conditioned velocities', '混合有条件与零条件的变化量')}</text>
      {#if !phone}
        <g data-flow-inputs>
          <rect x="30" y="116" width="200" height="126" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="48" y="140" class="small strong">INPUTS · C FEED</text>
          <text x="48" y="168" class="code">noise = 4 × 64 = {FR_PATCH_VALUES}</text>
          <text x="48" y="194" class="code">history = unchanged</text>
          <text x="48" y="220" class="code">conditioning = text hints</text>
        </g>
        <g data-guidance-rows opacity={phase >= 1 ? 1 : 0.2}>
          <rect x="260" y="116" width="200" height="126" rx="8" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 3 : 1} />
          <text x="278" y="140" class="small strong">TWO DIT ROWS</text>
          <text x="278" y="170" class="code">1 · with conditioning</text>
          <text x="278" y="202" class="code">2 · conditioning × 0</text>
          <text x="278" y="226" class="tag">same noise + history</text>
        </g>
        <g data-guidance-blend opacity={phase >= 2 ? 1 : 0.2}>
          <rect x="490" y="116" width="200" height="126" rx="8" fill="var(--gen-soft)" stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase === 2 ? 3 : 1} />
          <text x="508" y="140" class="small strong">BLEND · cfg={FR_CFG}</text>
          <text x="508" y="168" class="code">v = {FR_CFG_CONDITIONAL_WEIGHT.toFixed(1)}vᶜ − {FR_CFG.toFixed(1)}vᵘ</text>
          <text x="508" y="196" class="code">constructed: vᶜ=3, vᵘ=1</text>
          <text x="508" y="224" class="code orange">v = 2.2×3 − 1.2×1 = {FR_EXAMPLE_BLENDED_VELOCITY.toFixed(1)}</text>
        </g>
        <g data-flow-update-track>
          <rect x="30" y="268" width="660" height="82" rx="8" fill="var(--bg)" stroke={phase >= 3 && phase <= 12 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 3 && phase <= 12 ? 3 : 1} />
          <text x="48" y="292" class="small strong">{flowUpdateCount} / {FR_EULER_STEPS} EULER UPDATES · {t('only the last 4 frames change', '只改最后 4 帧')}</text>
          {#each updates as update}
            <rect data-flow-update={update} x={48 + (update - 1) * 62} y="308" width="48" height="24" rx="4" fill={update <= flowUpdateCount ? 'var(--gen-soft)' : 'var(--bg)'} stroke={update === flowUpdateCount ? 'var(--gen)' : 'var(--line)'} stroke-width={update === flowUpdateCount ? 2 : 1} />
            <text x={72 + (update - 1) * 62} y="325" text-anchor="middle" class="code">{update}</text>
          {/each}
        </g>
        <text x="360" y="374" text-anchor="middle" class="code" opacity={phase >= 13 ? 1 : 0.2}>noise + history + conditioning → 10 updates → NEW PATCH · 4 × 64</text>
        <rect x="30" y="390" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="48" y="400" class="tag">blue = conditioned inputs</text>
        <rect x="330" y="390" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="348" y="400" class="tag">orange = blended update + new patch</text>
        <text data-next-question="feedback" x="360" y="448" text-anchor="middle" class="result" opacity={phase >= 14 ? 1 : 0}>Patch made: who uses it next?</text>
      {:else}
        <g data-flow-inputs>
          <rect x="18" y="82" width="264" height="40" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="28" y="98" class="code">C input · noise 4×64={FR_PATCH_VALUES} · history kept</text>
          <text x="28" y="115" class="tag">text-model hints · {t('same request', '同一请求')}</text>
        </g>
        <g data-guidance-rows opacity={phase >= 1 ? 1 : 0.2}>
          <rect x="18" y="130" width="126" height="52" rx="7" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="28" y="150" class="code">row 1 · conditioned</text>
          <text x="28" y="171" class="tag">noise + history + cond.</text>
          <rect x="156" y="130" width="126" height="52" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="166" y="150" class="code">row 2 · cond. × 0</text>
          <text x="166" y="171" class="tag">same noise + history</text>
        </g>
        <g data-guidance-blend opacity={phase >= 2 ? 1 : 0.2}>
          <rect x="18" y="190" width="264" height="46" rx="7" fill="var(--gen-soft)" stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} />
          <text x="28" y="207" class="code">v = 2.2vᶜ − 1.2vᵘ · constructed 3, 1</text>
          <text x="28" y="226" class="code orange">v = 2.2×3 − 1.2×1 = {FR_EXAMPLE_BLENDED_VELOCITY.toFixed(1)}</text>
        </g>
        <g data-flow-update-track>
          <rect x="18" y="246" width="264" height="64" rx="7" fill="var(--bg)" stroke={phase >= 3 && phase <= 12 ? 'var(--gen)' : 'var(--line)'} />
          <text x="28" y="262" class="small strong">{flowUpdateCount}/{FR_EULER_STEPS} updates · {t('last 4 frames only', '只改最后 4 帧')}</text>
          {#each updates as update}
            <rect data-flow-update={update} x={28 + ((update - 1) % 5) * 50} y={270 + Math.floor((update - 1) / 5) * 19} width="42" height="15" rx="3" fill={update <= flowUpdateCount ? 'var(--gen-soft)' : 'var(--bg)'} stroke={update === flowUpdateCount ? 'var(--gen)' : 'var(--line)'} />
            <text x={49 + ((update - 1) % 5) * 50} y={281 + Math.floor((update - 1) / 5) * 19} text-anchor="middle" class="tick">{update}</text>
          {/each}
        </g>
        <text x="150" y="332" text-anchor="middle" class="code orange" opacity={phase >= 13 ? 1 : 0.2}>10 updates → NEW PATCH · 4×64</text>
        <rect x="18" y="344" width="9" height="9" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="33" y="352" class="tag">blue = inputs</text>
        <rect x="142" y="344" width="9" height="9" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="157" y="352" class="tag">orange = update</text>
        <text data-next-question="feedback" x="150" y="376" text-anchor="middle" class="result" opacity={phase >= 14 ? 1 : 0}>Patch made: who uses it?</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed blend · no model run' : 'Constructed velocity example · ten source updates · no model run', phone ? '构造变化量 · 未运行模型' : '构造变化量算例 · 源码十次更新 · 未运行模型')}</text>
      {:else if cur.scene === 'feedback'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">vocoder = {t('turns latent patches into sound', '把 latent patch 变成声音')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 77} class="small">PatchEncoder = {t(phone ? 'folds one patch into one input' : 'folds one patch into one backbone input', '把一个 patch 折成一份 backbone 输入')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 95} class="small">backbone = {t('the text model giving hints', '给出提示的文本模型')}</text>
      <g data-feedback-patch>
        <rect x={phone ? 90 : 280} y={phone ? 82 : 110} width={phone ? 120 : 160} height={phone ? 42 : 70} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 150 : 360} y={phone ? 100 : 138} text-anchor="middle" class="small strong">NEW PATCH · 4 × 64</text>
        <text x={phone ? 150 : 360} y={phone ? 117 : 164} text-anchor="middle" class="tag">one patch · {FR_PATCH_MS} ms</text>
      </g>
      <g data-feedback-fork opacity={phase >= 1 ? 1 : 0.15}>
        <path d={phone ? 'M 130 126 L 80 138 M 170 126 L 220 138' : 'M 330 182 L 155 250 M 390 182 L 565 250'} stroke="var(--accent)" stroke-width="2" fill="none" />
      </g>
      <g data-vocoder opacity={phase >= 2 ? 1 : 0.2}>
        <rect x={phone ? 18 : 30} y={phone ? 138 : 250} width={phone ? 126 : 250} height={phone ? 108 : 120} rx="8" fill="var(--bg)" stroke={phase >= 2 && phase <= 3 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 2 && phase <= 3 ? 3 : 1} />
        <text x={phone ? 28 : 48} y={phone ? 158 : 276} class="small strong">1 · VOCODER</text>
        <text x={phone ? 28 : 48} y={phone ? 184 : 308} class="code">stream = {streamedPatchCount} patch</text>
        <text x={phone ? 28 : 48} y={phone ? 207 : 338} class="code orange">{phase >= 3 ? `→ ${fmt(FR_PATCH_SAMPLES)} samples` : '→ waiting'}</text>
        <text x={phone ? 28 : 48} y={phone ? 229 : 360} class="tag">{t('output audio now', '立即输出声音')}</text>
      </g>
      <g data-patch-encoder opacity={phase >= 4 ? 1 : 0.2}>
        <rect x={phone ? 156 : 440} y={phone ? 138 : 250} width={phone ? 126 : 250} height={phone ? 108 : 120} rx="8" fill="var(--bg)" stroke={phase >= 4 && phase <= 5 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 4 && phase <= 5 ? 3 : 1} />
        <text x={phone ? 166 : 458} y={phone ? 158 : 276} class="small strong">2 · PATCHENCODER</text>
        <text x={phone ? 166 : 458} y={phone ? 184 : 308} class="code">{FR_PATCH_ENCODER_DEPTH} layers · 4×64={FR_PATCH_VALUES}</text>
        <text x={phone ? 166 : 458} y={phone ? 207 : 338} class="code orange">→ 1 × {fmt(FR_BACKBONE_HIDDEN)}</text>
        <text x={phone ? 166 : 458} y={phone ? 229 : 360} class="code">feedback queue = {feedbackQueueCount}</text>
      </g>
      <g data-next-patch-feed opacity={phase >= 6 ? 1 : 0.2}>
        <rect x={phone ? 18 : 30} y={phone ? 258 : 390} width={phone ? 264 : 660} height={phone ? 44 : 40} rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x={phone ? 28 : 48} y={phone ? 284 : 416} class="code">{t(phone ? 'next C uses the folded embedding' : 'next C · queued embedding replaces the ordinary token embedding', phone ? '下一次 C 使用折叠后的 embedding' : '下一次 C · 排队 embedding 替代普通 token embedding')}</text>
      </g>
      <rect x={phone ? 18 : 30} y={phone ? 312 : 438} width={phone ? 9 : 10} height={phone ? 9 : 10} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 33 : 48} y={phone ? 320 : 448} class="tag">{t('blue = generated patch', '蓝 = 生成的 patch')}</text>
      <rect x={phone ? 156 : 330} y={phone ? 312 : 438} width={phone ? 9 : 10} height={phone ? 9 : 10} rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 171 : 348} y={phone ? 320 : 448} class="tag">{t(phone ? 'orange = outputs' : 'orange = consumer outputs', '橙 = 消费者输出')}</text>
      <text data-next-question="stop" x={W / 2} y={phone ? 354 : 468} text-anchor="middle" class="result" opacity={phase >= 7 ? 1 : 0}>{t('When should this loop stop?', '这个循环何时停止？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'one patch → sound + next input' : 'Dual stream emits one patch per message · no audio-token logits', phone ? '一个 patch → 声音 + 下次输入' : 'dual stream 每条消息一个 patch · 没有声音 token logits')}</text>
      {:else if cur.scene === 'stop'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">stop head = {t('a score that can end the loop', '可以结束循环的分数')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 77} class="small">min_patches = {t(phone ? 'patches required to stop' : 'required patches before stop is allowed', '允许停止前必须已有的 patch 数')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 95} class="small">{t(`test · threshold=${FR_TEST_STOP_THRESHOLD.toFixed(1)} · min=${FR_TEST_MIN_PATCHES} · constructed score=0.0`, `测试 · threshold=${FR_TEST_STOP_THRESHOLD.toFixed(1)} · min=${FR_TEST_MIN_PATCHES} · 构造分数=0.0`)}</text>
      {#each feedRows as row, i}
        {@const x = (phone ? 18 + (i % 4) * 66 : 48 + i * 90)}
        {@const y = (phone ? 100 + Math.floor(i / 4) * 60 : 128)}
        <g data-stop-feed={i}>
          <rect x={x} y={y} width={phone ? 60 : 82} height={phone ? 50 : 78} rx="7" fill={row.token === FR_CONTROL_TOKEN ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={(i === 5 && phase >= 2) || (i === 6 && stopFinished) ? 'var(--gen)' : 'var(--line)'} stroke-width={(i === 5 && phase >= 2) || (i === 6 && stopFinished) ? 3 : 1} />
          <text x={x + (phone ? 30 : 41)} y={y - 8} text-anchor="middle" class="tag">{phone ? (i === 0 ? 'prefill' : `d${i}`) : row.event}</text>
          <text x={x + (phone ? 30 : 41)} y={y + 20} text-anchor="middle" class="code strong">{row.token === FR_CONTROL_TOKEN ? 'C' : row.token === FR_TEXT_PAD_TOKEN ? 'P' : row.token}</text>
          <text x={x + (phone ? 30 : 41)} y={y + (phone ? 40 : 54)} text-anchor="middle" class="code">p={row.patches}</text>
        </g>
      {/each}
      <rect x={phone ? 18 : 30} y={phone ? 216 : 220} width={phone ? 9 : 10} height={phone ? 9 : 10} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 33 : 48} y={phone ? 224 : 230} class="tag">blue = text</text>
      <rect x={phone ? 142 : 240} y={phone ? 216 : 220} width={phone ? 9 : 10} height={phone ? 9 : 10} rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 157 : 258} y={phone ? 224 : 230} class="tag">orange = patch + stop</text>
      <g data-stop-decision>
        <rect x={phone ? 18 : 30} y={phone ? 232 : 250} width={phone ? 264 : 660} height={phone ? 70 : 128} rx="8" fill="var(--bg)" stroke={phase >= 3 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 3 ? 3 : 1} />
        <text x={phone ? 28 : 48} y={phone ? 250 : 276} class="small strong">decode {FR_TEST_STOP_DECODE} · {t('NEXT PATCH FEED CHECKS STOP', '下一次 PATCH FEED 检查停止')}</text>
        <text x={phone ? 28 : 48} y={phone ? 270 : 306} class="code" opacity={phase >= 3 ? 1 : 0.2}>0.0 ≥ threshold {FR_TEST_STOP_THRESHOLD.toFixed(1)} ✓</text>
        <text x={phone ? 28 : 48} y={phone ? 288 : 332} class="code" opacity={phase >= 4 ? 1 : 0.2}>patches {FR_TEST_STOP_PATCHES} ≥ min {FR_TEST_MIN_PATCHES} ✓</text>
        {#if !phone}<text x="48" y="360" class="code orange" opacity={stopFinished ? 1 : 0.2}>FINISH_MATCHED_TOKEN · patches={stopPatchCount} · no third patch</text>{/if}
      </g>
      {#if phone}<text x="150" y="312" text-anchor="middle" class="code orange" opacity={stopFinished ? 1 : 0.2}>FINISH · patches={stopPatchCount} · no third</text>{/if}
      <g data-stop-defaults opacity={phase >= 6 ? 1 : 0.2}>
        <rect x={phone ? 18 : 30} y={phone ? 322 : 394} width={phone ? 264 : 660} height={phone ? 30 : 44} rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 28 : 48} y={phone ? 341 : 422} class="code">{t(phone ? `defaults · ${FR_DEFAULT_MIN_PATCHES} patches=${FR_DEFAULT_MIN_MS} ms · max=${FR_MAX_MS / 1000} s` : `defaults · score ≥ ${FR_DEFAULT_STOP_THRESHOLD} + patches ≥ ${FR_DEFAULT_MIN_PATCHES} → ${FR_DEFAULT_MIN_MS} ms · max ${FR_MAX_PATCHES} → ${FR_MAX_MS / 1000} s`, phone ? `默认 · ${FR_DEFAULT_MIN_PATCHES} 个=${FR_DEFAULT_MIN_MS} ms · 上限=${FR_MAX_MS / 1000} s` : `默认 · 分数 ≥ ${FR_DEFAULT_STOP_THRESHOLD} + patch ≥ ${FR_DEFAULT_MIN_PATCHES} → ${FR_DEFAULT_MIN_MS} ms · 上限 ${FR_MAX_PATCHES} → ${FR_MAX_MS / 1000} s`)}</text>
      </g>
      <text data-next-question="replay" x={W / 2} y={phone ? 374 : 466} text-anchor="middle" class="result" opacity={phase >= 7 ? 1 : 0}>{t(phone ? 'Paused here: replay without a duplicate?' : 'Paused before this feed: replay without a duplicate?', phone ? '在此暂停：重放会重复 patch 吗？' : '在这次 feed 前暂停：重放会重复 patch 吗？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'patch first · stop second' : 'Public stop order · stopping patch is emitted before the stop check', phone ? '先出 patch · 再判停' : '公开停止顺序 · 先产出停止 patch，再检查停止')}</text>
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
  .code { font-family: var(--mono); font-size: 13px; fill: var(--fg); }
  .strong { font-weight: 650; }
  .orange { fill: var(--gen); }
  .tag { font-size: 13px; fill: var(--fg); }
  .tick { font-family: var(--mono); font-size: 10px; fill: var(--fg); pointer-events: none; }
  .footnote { font-size: 13px; }
  @media (max-width: 900px) {
    .title { font-size: 16px; }
    .small { font-size: 11px; }
    .result { font-size: 11px; }
    .code { font-size: 11px; }
    .tag { font-size: 11px; }
    .tick { font-size: 10px; }
    .footnote { font-size: 11px; }
    :global(.controls .buttons .chapter) { max-width: 50%; }
    :global(.viz > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 4); }
  }
</style>
