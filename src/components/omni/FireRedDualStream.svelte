<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { FR_SAMPLE_RATE, FR_LATENT_FRAMES_PER_SECOND, FR_LATENT_FRAME_MS, FR_PATCH_FRAMES, FR_PATCH_MS, FR_PATCH_SAMPLES, FR_EXAMPLE_PATCHES, FR_EXAMPLE_MS, FR_EXAMPLE_SAMPLES, FR_EULER_STEPS, FR_CONTROL_TOKEN, FR_TEXT_PAD_TOKEN, FR_MAX_PATCHES, FR_FEED_TOKENS, FR_FEED_PATCH_COUNTS, FR_PATCH_VALUES, FR_CFG, FR_CFG_CONDITIONAL_WEIGHT, FR_EXAMPLE_CONDITIONAL_VELOCITY, FR_EXAMPLE_UNCONDITIONAL_VELOCITY, FR_EXAMPLE_BLENDED_VELOCITY, FR_PATCH_ENCODER_DEPTH, FR_BACKBONE_HIDDEN, FR_DEFAULT_STOP_THRESHOLD, FR_DEFAULT_MIN_PATCHES, FR_DEFAULT_MIN_MS, FR_MAX_MS, FR_TEST_STOP_THRESHOLD, FR_TEST_MIN_PATCHES, FR_TEST_STOP_DECODE, FR_TEST_STOP_PATCHES, FR_TEST_STOP_NEW_PATCHES, FR_REPLAY_NEW_PATCHES } from '../../omni/numbers';

  type Scene = 'patch' | 'schedule' | 'flow' | 'feedback' | 'stop' | 'replay';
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
    caption: 'One patch holds 160 ms and needs ten changes. Two patches make 320 ms or 7,680 samples.',
    captionZh: '一个 patch 有 160 ms，要改 10 次。两个 patch 共 320 ms、7,680 个采样。',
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
    phases: ['prefill', 'd1', 'd2', 'd3', 'd4', 'd5', 'd6', 'question'],
  }, {
    scene: 'flow',
    caption: 'One C feed runs ten Euler updates. Each blends two velocities, then changes only the last four frames.',
    captionZh: '一次 C feed 做 10 次 Euler 更新。每次混合两种变化量，只改最后四帧。',
    title: 'TEN CHANGES MAKE ONE PATCH',
    titleZh: '十次改动做出一个 patch',
    phoneTitle: '10 UPDATES · 1 PATCH',
    phoneTitleZh: '10 次更新 · 1 个 patch',
    phases: ['inputs', 'rows', 'blend', 'u1', 'u2', 'u3', 'u4', 'u5', 'u6', 'u7', 'u8', 'u9', 'u10', 'result', 'question'],
  }, {
    scene: 'feedback',
    caption: 'Each patch goes to the vocoder now and back into the text model. The next patch feed uses that folded input vector.',
    captionZh: '每个 patch 立即交给 vocoder，也折回文本模型。下一次 patch feed 使用折叠后的输入向量。',
    title: 'ONE PATCH, TWO CONSUMERS',
    titleZh: '一个 patch，两个消费者',
    phoneTitle: 'PATCH → 2 USES',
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
  }, {
    scene: 'replay',
    caption: 'Re-prefill replays retained feeds and resumes the next feed once. A pending stop generates no new patch.',
    captionZh: 're-prefill 重放保留 feed，只恢复一次下一 feed。pending stop 不生成新 patch。',
    title: 'REPLAY THE FEEDS, NOT THE PATCHES',
    titleZh: '重放 feed，不重复 patch',
    phoneTitle: 'REPLAY · NO DUPLICATE',
    phoneTitleZh: '重放 · 不重复',
    phases: ['normal', 'retract', 'text', 'patch', 'restore', 'resume', 'stop', 'recap'],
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
  const H = $derived(phone ? (cur.scene === 'schedule' ? 390 : cur.scene === 'feedback' ? 300 : cur.scene === 'flow' || cur.scene === 'stop' || cur.scene === 'replay' ? 400 : 320) : 500);
  const fmt = (n: number) => n.toLocaleString('en-US');
  const updateCount = $derived(phase >= 12 ? FR_EULER_STEPS : Math.max(0, phase - 1));
  const activeUpdate = $derived(updateCount);
  const patchCount = $derived(phase >= 12 ? FR_EXAMPLE_PATCHES : 0);
  const sampleCount = $derived(patchCount * FR_PATCH_SAMPLES);
  const updates = Array.from({ length: FR_EULER_STEPS }, (_, i) => i + 1);
  const feedRows = FR_FEED_TOKENS.map((token, index) => ({
    token,
    event: index === 0 ? 'first feed' : `decode ${index}`,
    phoneEvent: index === 0 ? 'first' : `decode ${index}`,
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
  const stopPatches = (index: number) => {
    if (index < 2) return 0;
    if (index === 2) return phase >= 1 ? 1 : '…';
    if (index < 5) return phase >= 1 ? 1 : '…';
    if (index === 5) return phase >= 2 ? 2 : '…';
    return stopFinished ? FR_TEST_STOP_PATCHES : '…';
  };
  const resumedFeed = $derived(cur.scene === 'replay' ? (phase >= 6 ? 'C' : phase >= 5 ? 'P' : 'waiting') : 'waiting');
  const stopPending = $derived(cur.scene === 'replay' && phase >= 6);
  const replayNow = $derived([
    'ordinary decode · next feed P',
    'pause · keep 2 patches + noise position; clear temporary workspace',
    'replay text 101, 102, 103, P in retained order',
    'replay two C feeds with retained patch embeddings · generate 0 patches',
    'restore saved hints + noise position · no interrupted feedback to requeue',
    'CASE A · no stop predicted · resume next feed P',
    'CASE B · stop predicted · return C · run 0 patch updates',
    'recap · case A resumes P; case B stops on C · patches 2 → 2',
  ][phase]);
  const replayNowPhone = $derived(['next feed P', 'keep 2 patches + noise position', 'replay text 101,102,103,P', 'replay 2 C · +0 patch', 'restore hints · no requeue', 'CASE A · no stop · P', 'CASE B · stop · C · updates 0', 'A: P · B: C · patches 2'][phase]);
  const replayNowPhoneZh = $derived(['下一 feed P', '保留 2 个 patch 和噪声位置', '重放 101、102、103、P', '重放两个 C · 新增 0', '恢复提示 · 无需重排队', '情况 A · 无停止 · P', '情况 B · 停止 · C · 更新 0 次', 'A：P · B：C · 两个 patch'][phase]);
  const replayNowZh = $derived([
    '普通 decode · 下一 feed P',
    '暂停 · 保留 2 个 patch 和噪声位置，清理临时工作区',
    '按保留顺序重放文本 101、102、103、P',
    '用保留 patch 的 embedding 重放两个 C · 生成 0 个 patch',
    '恢复保存的提示和噪声位置 · 没有中断反馈要重新排队',
    '情况 A · 没有停止预测 · 恢复下一 feed P',
    '情况 B · 预测停止 · 返回 C · patch 更新 0 次',
    '回顾 · 情况 A 恢复 P，情况 B 以 C 停止 · patch 2 → 2',
  ][phase]);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} data-update-count={updateCount} data-patch-count={patchCount} data-sample-count={sampleCount} data-feed-count={visibleFeedCount} data-schedule-patch-count={schedulePatchCount} data-current-feed-index={currentFeedIndex} data-flow-update-count={flowUpdateCount} data-blended-velocity={cur.scene === 'flow' && phase >= 2 ? FR_EXAMPLE_BLENDED_VELOCITY.toFixed(1) : 'waiting'} data-streamed-patch-count={streamedPatchCount} data-feedback-queue-count={feedbackQueueCount} data-next-patch-feed={nextPatchFeed} data-stop-patch-count={stopPatchCount} data-stop-finished={stopFinished} data-stop-new-patches={stopFinished ? FR_TEST_STOP_NEW_PATCHES : 0} data-resumed-feed={resumedFeed} data-stop-pending={stopPending} data-replay-new-patches={cur.scene === 'replay' && phase >= 3 ? FR_REPLAY_NEW_PATCHES : 0} data-replay-now={cur.scene === 'replay' ? replayNow : ''}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      {#if cur.scene === 'patch'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">{t(phone ? 'NEW · text → Speaker → patches → sound' : 'NEW CONSTRUCTED · text → Speaker → patches → sound', '新构造例 · 文本 → Speaker → patch → 声音')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 77} class="small">{t(phone ? 'sound-feature frame = 40 ms' : 'sound-feature frame = 40 ms · 4 frames = 1 patch', phone ? '声音特征帧 = 40 ms' : '声音特征帧 = 40 ms · 4 帧 = 1 个 patch')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 97} class="small">{t(phone ? 'each box = one change toward the patch' : 'each box = one change from noise toward the patch', phone ? '每格 = 向 patch 改一次' : '每格 = 从噪声向 patch 改一次')}</text>

      <rect x={phone ? 18 : 30} y={phone ? 80 : 116} width={phone ? 264 : 660} height={phone ? 46 : 72} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 28 : 48} y={phone ? 98 : 142} class="code">1 ÷ {FR_LATENT_FRAMES_PER_SECOND} s = {FR_LATENT_FRAME_MS} ms · {FR_PATCH_FRAMES} × {FR_LATENT_FRAME_MS} = {FR_PATCH_MS} ms</text>
      <text x={phone ? 28 : 48} y={phone ? 116 : 168} class="code">{phone ? `${FR_PATCH_MS / 1000} × ${fmt(FR_SAMPLE_RATE)} = ${fmt(FR_PATCH_SAMPLES)} samples` : `${FR_PATCH_MS / 1000} s × ${fmt(FR_SAMPLE_RATE)} samples/s = ${fmt(FR_PATCH_SAMPLES)} samples`}</text>

      <g data-noise-patch>
        <rect x={phone ? 18 : 30} y={phone ? 136 : 210} width={phone ? 80 : 180} height={phone ? 66 : 94} rx="8" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 3 : 1} />
        <text x={phone ? 58 : 120} y={phone ? 152 : 232} text-anchor="middle" class="small strong">{t(phone ? 'NOISE' : 'NOISE + OLD PATCHES', phone ? '噪声' : '噪声 + 早期 patch')}</text>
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
        <text x={phone ? 28 : 48} y={phone ? 248 : 382} class="code">{FR_EXAMPLE_PATCHES} × {fmt(FR_PATCH_SAMPLES)} = {fmt(FR_EXAMPLE_SAMPLES)} samples</text>
      </g>
      <rect x={phone ? 18 : 30} y={phone ? 264 : 416} width={phone ? 9 : 10} height={phone ? 9 : 10} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 33 : 48} y={phone ? 272 : 426} class="tag">{t('blue = sound features and patches', '蓝 = 声音特征和 patch')}</text>
      <text data-next-question="schedule" x={W / 2} y={phone ? 290 : 458} text-anchor="middle" class="result" opacity={phase >= 13 ? 1 : 0}>{t(phone ? '2 text + 1 patch: what order?' : 'Two text feeds, one patch feed: what order?', phone ? '文本 + patch：顺序是什么？' : '两次文本 feed、一次 patch feed：顺序是什么？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'shape + updates · no timing or quality' : 'Shape and update count only · no latency or audio quality measured', phone ? '形状和更新 · 未测时间或音质' : '只画形状和更新次数 · 未测延迟或音质')}</text>
      {:else if cur.scene === 'schedule'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">(2,1) = {t('2 text feeds + 1 patch feed per group', '每组 2 次文本 feed + 1 次 patch feed')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 77} class="small">C = control token {FR_CONTROL_TOKEN} · P = {t('text padding', '文本 padding')} {FR_TEXT_PAD_TOKEN}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 95} class="small">{t('C marks patch work; P fills unused text slots', 'C 标记 patch 工作；P 填满空文本位')}</text>
      <rect x={phone ? 18 : 30} y={phone ? 80 : 112} width={phone ? 264 : 660} height={phone ? 36 : 34} rx="7" fill="var(--bg)" stroke="var(--line)" />
      <text x={phone ? 28 : 48} y={phone ? 103 : 135} class="code">{t(phone ? 'public test · 7 feeds · same request' : 'public test · first feed + decode 1–6 · same request', phone ? '公开测试 · 7 次 feed · 同一请求' : '公开测试 · 首次 feed + decode 1–6 · 同一请求')}</text>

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
          <text x={phone ? phoneX + 30 : desktopX + 41} y={phone ? phoneY + 50 : desktopY + 73} text-anchor="middle" class="code">total {row.patches}</text>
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
      <text data-next-question="flow" x={W / 2} y={phone ? 374 : 464} text-anchor="middle" class="result" opacity={phase >= 7 ? 1 : 0}>{t(phone ? 'Inside C: what makes the patch?' : 'Inside C: what makes the patch?', phone ? 'C 里面怎样做出 patch？' : 'C 里面怎样做出 patch？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'public schedule · C is not sound' : 'Exact public schedule · C marks patch work, not sampled audio', phone ? '公开日程 · C 不是声音 token' : '公开测试日程 · C 标记 patch 工作，不是声音 token')}</text>
      {:else if cur.scene === 'flow'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">patch calculator = {t('the model part that changes noise', '把噪声改成 patch 的模型部分')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 77} class="small">change amount = {t(phone ? 'update distance' : 'how far one update moves the values', '一次更新让数值改变多少')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 95} class="small">blend = {t(phone ? 'mix two change amounts' : 'mix conditioned and zero-conditioned change amounts', '混合有条件与零条件的变化量')}</text>
      {#if !phone}
        <g data-flow-inputs>
          <rect x="30" y="116" width="200" height="126" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="48" y="140" class="small strong">{t('INPUTS · C FEED', '输入 · C FEED')}</text>
          <text x="48" y="168" class="code">{t(`noise = 4 × 64 = ${FR_PATCH_VALUES}`, `噪声 = 4 × 64 = ${FR_PATCH_VALUES}`)}</text>
          <text x="48" y="194" class="code">{t('history = old patches', '历史 = 早期 patch')}</text>
          <text x="48" y="220" class="code">{t('conditioning = text hints', '条件 = 文本提示')}</text>
        </g>
        <g data-guidance-rows opacity={phase >= 1 ? 1 : 0.2}>
          <rect x="260" y="116" width="200" height="126" rx="8" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 3 : 1} />
          <text x="278" y="140" class="small strong">{t('TWO CALCULATOR ROWS', '两行计算')}</text>
          <text x="278" y="170" class="code">{t('1 · with conditioning', '1 · 有条件')}</text>
          <text x="278" y="202" class="code">{t('2 · conditioning × 0', '2 · 条件 × 0')}</text>
          <text x="278" y="226" class="tag">{t('same noise + history', '同样的噪声和历史')}</text>
        </g>
        <g data-guidance-blend opacity={phase >= 2 ? 1 : 0.2}>
          <rect x="490" y="116" width="200" height="126" rx="8" fill="var(--gen-soft)" stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase === 2 ? 3 : 1} />
          <text x="508" y="140" class="small strong">{t('BLEND', '混合')} · cfg={FR_CFG}</text>
          <text x="508" y="168" class="code">v = {FR_CFG_CONDITIONAL_WEIGHT.toFixed(1)}vᶜ − {FR_CFG.toFixed(1)}vᵘ</text>
          <text x="508" y="196" class="code">{t('constructed: vᶜ=3, vᵘ=1', '构造：vᶜ=3、vᵘ=1')}</text>
          <text x="508" y="224" class="code orange">v = 2.2×3 − 1.2×1 = {FR_EXAMPLE_BLENDED_VELOCITY.toFixed(1)}</text>
        </g>
        <g data-flow-update-track>
          <rect x="30" y="268" width="660" height="82" rx="8" fill="var(--bg)" stroke={phase >= 3 && phase <= 12 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 3 && phase <= 12 ? 3 : 1} />
          <text x="48" y="292" class="small strong">{flowUpdateCount} / {FR_EULER_STEPS} {t('EULER UPDATES', '次 EULER 更新')} · {t('only the last 4 frames change', '只改最后 4 帧')}</text>
          {#each updates as update}
            <rect data-flow-update={update} x={48 + (update - 1) * 62} y="308" width="48" height="24" rx="4" fill={update <= flowUpdateCount ? 'var(--gen-soft)' : 'var(--bg)'} stroke={update === flowUpdateCount ? 'var(--gen)' : 'var(--line)'} stroke-width={update === flowUpdateCount ? 2 : 1} />
            <text x={72 + (update - 1) * 62} y="325" text-anchor="middle" class="code">{update}</text>
          {/each}
        </g>
        <text x="360" y="374" text-anchor="middle" class="code" opacity={phase >= 13 ? 1 : 0.2}>{t('noise + history + conditioning → 10 updates → NEW PATCH · 4 × 64', '噪声 + 历史 + 条件 → 10 次更新 → 新 PATCH · 4 × 64')}</text>
        <rect x="30" y="390" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="48" y="400" class="tag">{t('blue = conditioned inputs', '蓝 = 有条件输入')}</text>
        <rect x="330" y="390" width="10" height="10" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="348" y="400" class="tag">{t('orange = blended update + new patch', '橙 = 混合更新和新 patch')}</text>
        <text data-next-question="feedback" x="360" y="448" text-anchor="middle" class="result" opacity={phase >= 14 ? 1 : 0}>{t('Patch made: who uses it next?', 'patch 完成：谁接着用它？')}</text>
      {:else}
        <g data-flow-inputs>
          <rect x="18" y="82" width="264" height="40" rx="7" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="28" y="98" class="code">{t(`C input · noise 4×64=${FR_PATCH_VALUES} · history kept`, `C 输入 · 噪声 4×64=${FR_PATCH_VALUES} · 保留历史`)}</text>
          <text x="28" y="115" class="tag">text-model hints · {t('same request', '同一请求')}</text>
        </g>
        <g data-guidance-rows opacity={phase >= 1 ? 1 : 0.2}>
          <rect x="18" y="130" width="126" height="52" rx="7" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
          <text x="28" y="150" class="code">{t('row 1 · conditioned', '第 1 行 · 有条件')}</text>
          <text x="28" y="171" class="tag">{t('noise + history + cond.', '噪声 + 历史 + 条件')}</text>
          <rect x="156" y="130" width="126" height="52" rx="7" fill="var(--bg)" stroke="var(--line)" />
          <text x="166" y="150" class="code">{t('row 2 · cond. × 0', '第 2 行 · 条件 × 0')}</text>
          <text x="166" y="171" class="tag">{t('same noise + history', '同样的噪声和历史')}</text>
        </g>
        <g data-guidance-blend opacity={phase >= 2 ? 1 : 0.2}>
          <rect x="18" y="190" width="264" height="46" rx="7" fill="var(--gen-soft)" stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} />
          <text x="28" y="207" class="code">v = 2.2vᶜ − 1.2vᵘ · {t('constructed 3, 1', '构造 3、1')}</text>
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
        <text x="150" y="332" text-anchor="middle" class="code orange" opacity={phase >= 13 ? 1 : 0.2}>{t('10 updates → NEW PATCH · 4×64', '10 次更新 → 新 PATCH · 4×64')}</text>
        <rect x="18" y="344" width="9" height="9" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="33" y="352" class="tag">{t('blue = inputs', '蓝 = 输入')}</text>
        <rect x="142" y="344" width="9" height="9" rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text x="157" y="352" class="tag">{t('orange = update', '橙 = 更新')}</text>
        <text data-next-question="feedback" x="150" y="376" text-anchor="middle" class="result" opacity={phase >= 14 ? 1 : 0}>{t('Patch made: who uses it?', 'patch 完成：谁用它？')}</text>
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'constructed blend · no model run' : 'Constructed velocity example · ten source updates · no model run', phone ? '构造变化量 · 未运行模型' : '构造变化量算例 · 源码十次更新 · 未运行模型')}</text>
      {:else if cur.scene === 'feedback'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">vocoder = {t('turns latent patches into sound', '把 latent patch 变成声音')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 77} class="small">PatchEncoder = {t('folds one patch into one input vector', '把一个 patch 折成一条输入向量')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 95} class="small">stream=true · {t('one patch → sound + one input vector', '一个 patch → 声音 + 一条输入向量')}</text>
      <g data-feedback-patch>
        <rect x={phone ? 90 : 280} y={phone ? 82 : 110} width={phone ? 120 : 160} height={phone ? 42 : 70} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 150 : 360} y={phone ? 100 : 138} text-anchor="middle" class="small strong">NEW PATCH · 4 × 64</text>
        <text x={phone ? 150 : 360} y={phone ? 117 : 164} text-anchor="middle" class="tag">one patch · {FR_PATCH_MS} ms</text>
      </g>
      <g data-feedback-fork opacity={phase >= 1 ? 1 : 0.15}>
        <path d={phone ? 'M 130 126 L 80 134 M 170 126 L 220 134' : 'M 330 182 L 155 250 M 390 182 L 565 250'} stroke="var(--accent)" stroke-width="2" fill="none" />
      </g>
      <g data-vocoder opacity={phase >= 2 ? 1 : 0.2}>
        <rect x={phone ? 18 : 30} y={phone ? 132 : 250} width={phone ? 126 : 250} height={phone ? 82 : 120} rx="8" fill="var(--bg)" stroke={phase >= 2 && phase <= 3 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 2 && phase <= 3 ? 3 : 1} />
        <text x={phone ? 28 : 48} y={phone ? 150 : 276} class="small strong">1 · VOCODER</text>
        <text x={phone ? 28 : 48} y={phone ? 170 : 308} class="code">stream = {streamedPatchCount} patch</text>
        <text x={phone ? 28 : 48} y={phone ? 190 : 338} class="code orange">{phase >= 3 ? `→ ${fmt(FR_PATCH_SAMPLES)} samples` : '→ waiting'}</text>
        <text x={phone ? 28 : 48} y={phone ? 206 : 360} class="tag">{t('output audio now', '立即输出声音')}</text>
      </g>
      <g data-patch-encoder opacity={phase >= 4 ? 1 : 0.2}>
        <rect x={phone ? 156 : 440} y={phone ? 132 : 250} width={phone ? 126 : 250} height={phone ? 82 : 120} rx="8" fill="var(--bg)" stroke={phase >= 4 && phase <= 5 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 4 && phase <= 5 ? 3 : 1} />
        <text x={phone ? 166 : 458} y={phone ? 150 : 276} class="small strong">2 · PATCHENCODER</text>
        <text x={phone ? 166 : 458} y={phone ? 170 : 308} class="code">{FR_PATCH_ENCODER_DEPTH} {t('layers', '层')} · {phone ? FR_PATCH_VALUES : `4×64=${FR_PATCH_VALUES}`}</text>
        <text x={phone ? 166 : 458} y={phone ? 190 : 338} class="code orange">→ 1 × {fmt(FR_BACKBONE_HIDDEN)}</text>
        <text x={phone ? 166 : 458} y={phone ? 206 : 360} class="code">{t(phone ? 'queued' : 'queued feedback', '排队反馈')} = {feedbackQueueCount}</text>
      </g>
      <g data-next-patch-feed opacity={phase >= 6 ? 1 : 0.2}>
        <rect x={phone ? 18 : 30} y={phone ? 222 : 390} width={phone ? 264 : 660} height={phone ? 36 : 40} rx="7" fill="var(--gen-soft)" stroke="var(--gen)" />
        <text data-next-question={phone && phase >= 7 ? 'stop' : undefined} x={phone && phase >= 7 ? 150 : phone ? 28 : 48} y={phone ? 246 : 416} text-anchor={phone && phase >= 7 ? 'middle' : undefined} class={phone && phase >= 7 ? 'result' : 'code'}>{phone && phase >= 7 ? t('When should this loop stop?', '这个循环何时停止？') : t(phone ? 'next C uses the folded input vector' : 'next C · queued input vector replaces the ordinary token input', phone ? '下一次 C 使用折叠后的输入向量' : '下一次 C · 排队输入向量替代普通 token 输入')}</text>
      </g>
      <rect x={phone ? 18 : 30} y={phone ? 266 : 438} width={phone ? 9 : 10} height={phone ? 9 : 10} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 33 : 48} y={phone ? 274 : 448} class="tag">{t('blue = generated patch', '蓝 = 生成的 patch')}</text>
      <rect x={phone ? 156 : 330} y={phone ? 266 : 438} width={phone ? 9 : 10} height={phone ? 9 : 10} rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 171 : 348} y={phone ? 274 : 448} class="tag">{t(phone ? 'orange = outputs' : 'orange = consumer outputs', '橙 = 消费者输出')}</text>
      {#if !phone}<text data-next-question="stop" x={W / 2} y="468" text-anchor="middle" class="result" opacity={phase >= 7 ? 1 : 0}>{t('When should this loop stop?', '这个循环何时停止？')}</text>{/if}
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
          <rect x={x} y={y} width={phone ? 60 : 82} height={phone ? 50 : 78} rx="7" fill={i === 6 ? (stopFinished ? 'var(--gen-soft)' : 'var(--bg)') : row.token === FR_CONTROL_TOKEN ? 'var(--gen-soft)' : 'var(--accent-soft)'} stroke={(i === 5 && phase >= 2) || (i === 6 && stopFinished) ? 'var(--gen)' : 'var(--line)'} stroke-width={(i === 5 && phase >= 2) || (i === 6 && stopFinished) ? 3 : 1} />
          <text x={x + (phone ? 30 : 41)} y={y - 8} text-anchor="middle" class="tag">{phone ? (i === 0 ? 'prefill' : `d${i}`) : row.event}</text>
          <text x={x + (phone ? 30 : 41)} y={y + 20} text-anchor="middle" class="code strong">{i === 6 ? (stopFinished ? 'C' : '…') : row.token === FR_CONTROL_TOKEN ? 'C' : row.token === FR_TEXT_PAD_TOKEN ? 'P' : row.token}</text>
          <text x={x + (phone ? 30 : 41)} y={y + (phone ? 40 : 54)} text-anchor="middle" class="code">p={stopPatches(i)}</text>
        </g>
      {/each}
      <rect x={phone ? 18 : 30} y={phone ? 216 : 220} width={phone ? 9 : 10} height={phone ? 9 : 10} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 33 : 48} y={phone ? 224 : 230} class="tag">{t('blue = text', '蓝 = 文本')}</text>
      <rect x={phone ? 142 : 240} y={phone ? 216 : 220} width={phone ? 9 : 10} height={phone ? 9 : 10} rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 157 : 258} y={phone ? 224 : 230} class="tag">{t('orange = patch + stop', '橙 = patch 和停止')}</text>
      <g data-stop-decision>
        <rect x={phone ? 18 : 30} y={phone ? 232 : 250} width={phone ? 264 : 660} height={phone ? 70 : 128} rx="8" fill="var(--bg)" stroke={phase >= 3 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 3 ? 3 : 1} />
        <text x={phone ? 28 : 48} y={phone ? 250 : 276} class="small strong">decode {FR_TEST_STOP_DECODE} · {t('NEXT PATCH FEED CHECKS STOP', '下一次 PATCH FEED 检查停止')}</text>
        <text x={phone ? 28 : 48} y={phone ? 270 : 306} class="code" opacity={phase >= 3 ? 1 : 0.2}>0.0 ≥ threshold {FR_TEST_STOP_THRESHOLD.toFixed(1)} ✓</text>
        <text x={phone ? 28 : 48} y={phone ? 288 : 332} class="code" opacity={phase >= 4 ? 1 : 0.2}>patches {FR_TEST_STOP_PATCHES} ≥ min {FR_TEST_MIN_PATCHES} ✓</text>
        {#if !phone}<text x="48" y="360" class="code orange" opacity={stopFinished ? 1 : 0.2}>{t('FINISH · stop matched C', '结束 · 匹配 C 停止')} · patches={stopPatchCount} · {t('no third patch', '没有第三个 patch')}</text>{/if}
      </g>
      {#if phone}<text x="150" y="312" text-anchor="middle" class="code orange" opacity={stopFinished ? 1 : 0.2}>{t('FINISH', '结束')} · patches={stopPatchCount} · {t('no third', '没有第三个')}</text>{/if}
      <g data-stop-defaults opacity={phase >= 6 ? 1 : 0.2}>
        <rect x={phone ? 18 : 30} y={phone ? 322 : 394} width={phone ? 264 : 660} height={phone ? 30 : 44} rx="7" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 48} y={phone ? 341 : 422} class="code">{t(phone ? `default 0.5 + min ${FR_DEFAULT_MIN_PATCHES} → ${FR_DEFAULT_MIN_MS} ms · max ${FR_MAX_MS / 1000} s` : `defaults · score ≥ ${FR_DEFAULT_STOP_THRESHOLD} + patches ≥ ${FR_DEFAULT_MIN_PATCHES} → ${FR_DEFAULT_MIN_MS} ms · max ${FR_MAX_PATCHES} → ${FR_MAX_MS / 1000} s`, phone ? `默认 0.5 + 至少 ${FR_DEFAULT_MIN_PATCHES} 个 → ${FR_DEFAULT_MIN_MS} ms · 上限 ${FR_MAX_MS / 1000} s` : `默认 · 分数 ≥ ${FR_DEFAULT_STOP_THRESHOLD} + patch ≥ ${FR_DEFAULT_MIN_PATCHES} → ${FR_DEFAULT_MIN_MS} ms · 上限 ${FR_MAX_PATCHES} → ${FR_MAX_MS / 1000} s`)}</text>
      </g>
      <text data-next-question="replay" x={W / 2} y={phone ? 374 : 466} text-anchor="middle" class="result" opacity={phase >= 7 ? 1 : 0}>{t(phone ? 'Paused here: replay without a duplicate?' : 'Paused before this feed: replay without a duplicate?', phone ? '在此暂停：重放会重复 patch 吗？' : '在这次 feed 前暂停：重放会重复 patch 吗？')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'patch first · stop second' : 'Public stop order · stopping patch is emitted before the stop check', phone ? '先出 patch · 再判停' : '公开停止顺序 · 先产出停止 patch，再检查停止')}</text>
      {:else if cur.scene === 'replay'}
      <text x={phone ? 18 : 30} y={phone ? 20 : 30} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>
      <text x={phone ? 18 : 30} y={phone ? 38 : 55} class="small">re-prefill = {t('replay retained feeds to rebuild state', '重放保留 feed 来重建状态')}</text>
      <text x={phone ? 18 : 30} y={phone ? 56 : 77} class="small">pause = {t('stop the request; clear temporary workspace', '暂停请求并清理临时工作区')}</text>
      <text x={phone ? 18 : 30} y={phone ? 72 : 95} class="small">stop found in replay = {t('a later decode finishes it', '之后由 decode 完成停止')}</text>
      <g data-replay-baseline>
        <rect x={phone ? 18 : 30} y={phone ? 100 : 120} width={phone ? 126 : 320} height={phone ? 140 : 180} rx="8" fill="var(--bg)" stroke="var(--line)" />
        <text x={phone ? 28 : 48} y={phone ? 120 : 146} class="small strong">{t('UNINTERRUPTED', '不中断')}</text>
        <text x={phone ? 28 : 48} y={phone ? 150 : 180} class="code">{t(phone ? '6 feeds kept' : '101→102→C→103→P→C', phone ? '保留 6 次 feed' : '101→102→C→103→P→C')}</text>
        <text x={phone ? 28 : 48} y={phone ? 180 : 214} class="code">{t('patches = 2', 'patch 数 = 2')}</text>
        <text x={phone ? 28 : 48} y={phone ? 210 : 248} class="code orange">{t('next feed = P', '下一 feed = P')}</text>
        <text x={phone ? 28 : 48} y={phone ? 232 : 280} class="tag">{t(phone ? '2 patches → sound' : '2 patches → vocoder once each', phone ? '两个 patch → 声音' : '两个 patch → 各交给 vocoder 一次')}</text>
      </g>
      <g data-replay-resumed>
        <rect x={phone ? 156 : 370} y={phone ? 100 : 120} width={phone ? 126 : 320} height={phone ? 140 : 180} rx="8" fill="var(--accent-soft)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 1 ? 3 : 1} />
        <text x={phone ? 166 : 388} y={phone ? 120 : 146} class="small strong">{t('PAUSE → REPLAY', '暂停 → 重放')}</text>
        <text x={phone ? 166 : 388} y={phone ? 150 : 180} class="code">{t(phone ? '6 feeds kept' : '101→102→C→103→P→C', phone ? '保留 6 次 feed' : '101→102→C→103→P→C')}</text>
        <text x={phone ? 166 : 388} y={phone ? 180 : 214} class="code">{t('patches = 2', 'patch 数 = 2')}</text>
        <text x={phone ? 166 : 388} y={phone ? 210 : 248} class="code orange">{t('next feed', '下一 feed')} = {resumedFeed}</text>
        <text x={phone ? 166 : 388} y={phone ? 232 : 280} class="tag">{t('new patches', '新增 patch')} = {phase >= 3 ? 0 : '…'}</text>
      </g>
      <g data-replay-now>
        <rect x={phone ? 18 : 30} y={phone ? 252 : 320} width={phone ? 264 : 660} height={phone ? 62 : 62} rx="8" fill="var(--bg)" stroke={phase >= 6 ? 'var(--gen)' : 'var(--accent)'} stroke-width={phase >= 1 ? 2 : 1} />
        <text x={phone ? 28 : 48} y={phone ? 272 : 344} class="small strong">now: {stopPending ? t('CASE B · stop predicted', '情况 B · 预测停止') : phase >= 5 ? t('CASE A · no stop predicted', '情况 A · 无停止预测') : 're-prefill'}</text>
        <text x={phone ? 28 : 48} y={phone ? 296 : 368} class="code">{t(phone ? replayNowPhone : replayNow, phone ? replayNowPhoneZh : replayNowZh)}</text>
      </g>
      <rect x={phone ? 18 : 30} y={phone ? 322 : 400} width={phone ? 9 : 10} height={phone ? 9 : 10} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 33 : 48} y={phone ? 330 : 410} class="tag">{t(phone ? 'blue = retained' : 'blue = retained records', '蓝 = 保留记录')}</text>
      <rect x={phone ? 156 : 300} y={phone ? 322 : 400} width={phone ? 9 : 10} height={phone ? 9 : 10} rx="2" fill="var(--gen-soft)" stroke="var(--gen)" />
      <text x={phone ? 171 : 318} y={phone ? 330 : 410} class="tag">{t(phone ? 'orange = next result' : 'orange = next results', '橙 = 下一结果')}</text>
      <text x={W / 2} y={phone ? 354 : 438} text-anchor="middle" class="small strong" opacity={phase >= 7 ? 1 : 0.2}>{t(phone ? 'A: next P · B: stop C · patches 2 → 2' : 'CASE A next P · CASE B stop C · patches 2 → 2', phone ? 'A：P · B：C · patch 2 → 2' : '情况 A 恢复 P · 情况 B 以 C 停止 · patch 2 → 2')}</text>
      <text x={W / 2} y={phone ? 376 : 462} text-anchor="middle" class="small strong" opacity={phase >= 7 ? 1 : 0.2}>{t(phone ? 'each patch once · pending stop adds 0' : 'each patch goes to the vocoder once · pending stop adds 0', phone ? '每个 patch 一次 · pending stop 新增 0' : '每个 patch 只交给 vocoder 一次 · pending stop 新增 0')}</text>
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'public replay tests · no model run' : 'Public re-prefill tests · resume equality and repeated-stop cases · no model run', phone ? '公开重放测试 · 未运行模型' : '公开 re-prefill 测试 · 恢复一致与重复停止 · 未运行模型')}</text>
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
