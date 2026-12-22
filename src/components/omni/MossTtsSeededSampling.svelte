<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    MOSS_DELAY_AUDIO_CODEBOOKS,
    MOSS_DELAY_CHANNELS,
    MOSS_DELAY_GENERATION_STEP,
    MOSS_DELAY_TEXT_POSITION,
    MOSS_DELAY_FIRST_AUDIO_POSITION,
    MOSS_DELAY_LAST_AUDIO_POSITION,
    MOSS_DELAY_ALONE_POSITION_COUNT,
    MOSS_DELAY_BATCH_POSITION_COUNT,
    MOSS_DELAY_PUBLIC_SEED,
    MOSS_DELAY_NAMESPACE_INPUT,
    MOSS_DELAY_DIGEST_HEX,
    MOSS_DELAY_DIGEST_INTEGER_HEX,
    MOSS_DELAY_SAMPLING_SEED,
    MOSS_DELAY_SAMPLING_SEED_HEX,
    MOSS_DELAY_NEIGHBOR_SEED_BEFORE,
    MOSS_DELAY_NEIGHBOR_SEED_AFTER,
    MOSS_DELAY_CANDIDATES,
    MOSS_DELAY_WINNER,
    MOSS_DELAY_UINT32_MAX,
    MOSS_DELAY_GRAPH_BUCKET,
    MOSS_DELAY_ALONE_PAD_ROWS,
    MOSS_DELAY_BESIDE_PAD_ROWS,
    MOSS_DELAY_ALONE_SEED_BUFFER,
    MOSS_DELAY_BESIDE_SEED_BUFFER,
    MOSS_DELAY_ALONE_STEP_BUFFER,
    MOSS_DELAY_BESIDE_STEP_BUFFER,
  } from '../../omni/numbers';

  type Scene = 'positions' | 'seed' | 'row' | 'choice' | 'replay';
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
    scene: 'positions',
    caption: 'When B joins, A’s draws must still belong to A. At g=5, A owns 165–197 and B adds 33.',
    captionZh: 'B 加入后，A 的抽取仍要属于 A。g=5 时，A 用 165–197，B 再加 33 个位置。',
    title: '2 REQUESTS × 33 POSITIONS = 66',
    titleZh: '2 个请求 × 33 个位置 = 66',
    phoneTitle: '2 × 33 = 66 POSITIONS',
    phoneTitleZh: '2 × 33 = 66 个位置',
    phases: ['definitions', 'alone', 'neighbor', 'beside', 'compare', 'question'],
  }, {
    scene: 'seed',
    caption: 'Both runs hash "moss-tts:7" into A’s seed 1246815780. B keeps its own seed 22.',
    captionZh: '两次运行都把 "moss-tts:7" 散列成 A 的 seed 1246815780。B 保留自己的 seed 22。',
    title: 'PUBLIC 7 → INTERNAL 1246815780',
    titleZh: '公开 7 → 内部 1246815780',
    phoneTitle: '7 → 1246815780',
    phoneTitleZh: '7 → 1246815780',
    phases: ['public', 'input', 'digest', 'mask', 'boundary', 'question'],
  }, {
    scene: 'row',
    caption: 'A moves from row 0 to row 1 beside B. Its seed, generation step, and positions stay identical.',
    captionZh: 'A 与 B 同批时从行 0 移到行 1。它的 seed、生成步骤和位置保持不变。',
    title: 'PHYSICAL ROW 0 → 1 · KEY FIELDS FIXED',
    titleZh: '物理行 0 → 1 · 键字段不变',
    phoneTitle: 'ROW CHANGES · KEY DOES NOT',
    phoneTitleZh: '行改变 · key 不变',
    phases: ['rows', 'row-change', 'seed-fixed', 'positions-fixed', 'record', 'question'],
  }, {
    scene: 'choice',
    caption: "Hashing A's seed, position 165, and original IDs selects token 13 in both runs.",
    captionZh: 'A 的 seed、位置 165 和原始 ID 一起哈希，两次都选中 token 13。',
    title: 'SEED + POSITION + ORIGINAL ID → TOKEN 13',
    titleZh: 'seed + 位置 + 原始 ID → token 13',
    phoneTitle: 'SAME KEY → TOKEN 13',
    phoneTitleZh: '相同键 → token 13',
    phases: ['candidates', 'hashes', 'noise', 'choice', 'neighbor', 'question'],
  }, {
    scene: 'replay',
    caption: 'Bucket 2 pads A alone by one row; replay still returns token 13. Identical audio also needs identical model scores.',
    captionZh: 'bucket-2 graph 给 A 单独运行补一个零行，replay 仍返回 token 13。音频相同还要求模型分数相同。',
    title: 'BUCKET-2 REPLAY · SAME TOKEN · AUDIO BOUNDARY',
    titleZh: 'bucket-2 replay · 同一 token · 音频边界',
    phoneTitle: 'PAD 1 ROW · TOKEN 13',
    phoneTitleZh: '补 1 行 · token 13',
    phases: ['eligible', 'copy', 'pad', 'replay', 'slice', 'boundary'],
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
    const count = cur.phases.length;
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
  const show = (at: number) => (phase >= at ? 1 : 0);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(cur.scene === 'seed' ? (phone ? 330 : 500) : cur.scene === 'row' ? (phone ? 330 : 500) : cur.scene === 'choice' ? (phone ? 346 : 600) : cur.scene === 'replay' ? (phone ? 346 : 560) : (phone ? 330 : 500));
  const alonePositions = $derived(phase >= 1 ? MOSS_DELAY_ALONE_POSITION_COUNT : 0);
  const neighborPositions = $derived(phase >= 2 ? MOSS_DELAY_CHANNELS : 0);
  const besidePositions = $derived(phase >= 3 ? MOSS_DELAY_BATCH_POSITION_COUNT : neighborPositions);
  const compareReady = $derived(phase >= 4);
  const questionReady = $derived(phase >= 5);
  const seedInputReady = $derived(cur.scene === 'seed' && phase >= 1);
  const digestReady = $derived(cur.scene === 'seed' && phase >= 2);
  const seedResultReady = $derived(cur.scene === 'seed' && phase >= 3);
  const seedBoundaryReady = $derived(cur.scene === 'seed' && phase >= 4);
  const seedQuestionReady = $derived(cur.scene === 'seed' && phase >= 5);
  const rowChangeReady = $derived(cur.scene === 'row' && phase >= 1);
  const rowSeedReady = $derived(cur.scene === 'row' && phase >= 2);
  const rowPositionsReady = $derived(cur.scene === 'row' && phase >= 3);
  const rowRecordReady = $derived(cur.scene === 'row' && phase >= 4);
  const rowQuestionReady = $derived(cur.scene === 'row' && phase >= 5);
  const hashReady = $derived(cur.scene === 'choice' && phase >= 1);
  const noiseReady = $derived(cur.scene === 'choice' && phase >= 2);
  const choiceReady = $derived(cur.scene === 'choice' && phase >= 3);
  const neighborChanged = $derived(cur.scene === 'choice' && phase >= 4);
  const choiceQuestionReady = $derived(cur.scene === 'choice' && phase >= 5);
  const formatSample = (value: number) => value.toFixed(12);
  const replayCopyReady = $derived(cur.scene === 'replay' && phase >= 1);
  const replayPadReady = $derived(cur.scene === 'replay' && phase >= 2);
  const replayRunReady = $derived(cur.scene === 'replay' && phase >= 3);
  const replaySliceReady = $derived(cur.scene === 'replay' && phase >= 4);
  const replayBoundaryReady = $derived(cur.scene === 'replay' && phase >= 5);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption} class:choice-stage={cur.scene === 'choice'}
      data-alone-positions={alonePositions} data-neighbor-positions={neighborPositions} data-beside-positions={besidePositions}
      data-a-text-position={compareReady ? MOSS_DELAY_TEXT_POSITION : 'pending'} data-audio-position-start={compareReady ? MOSS_DELAY_FIRST_AUDIO_POSITION : 'pending'} data-audio-position-end={compareReady ? MOSS_DELAY_LAST_AUDIO_POSITION : 'pending'}
      data-seed-input={seedInputReady ? MOSS_DELAY_NAMESPACE_INPUT : 'pending'} data-seed-digest={digestReady ? MOSS_DELAY_DIGEST_HEX.join(' ') : 'pending'} data-sampling-seed={seedResultReady ? MOSS_DELAY_SAMPLING_SEED : 'pending'} data-seed-boundary={seedBoundaryReady ? 'missing-random-invalid-rejected' : 'pending'}
      data-row-physical={rowChangeReady ? 1 : 0} data-row-seed={rowSeedReady ? MOSS_DELAY_SAMPLING_SEED : 'pending'} data-row-positions={rowPositionsReady ? `${MOSS_DELAY_TEXT_POSITION}-${MOSS_DELAY_LAST_AUDIO_POSITION}` : 'pending'} data-row-record={rowRecordReady ? 'physical-row-excluded' : 'pending'}
      data-hash-12={hashReady ? MOSS_DELAY_CANDIDATES[0].hash : 'pending'} data-hash-13={hashReady ? MOSS_DELAY_CANDIDATES[1].hash : 'pending'} data-choice-winner={choiceReady ? MOSS_DELAY_WINNER.tokenId : 'pending'} data-choice-neighbor-seed={neighborChanged ? MOSS_DELAY_NEIGHBOR_SEED_AFTER : MOSS_DELAY_NEIGHBOR_SEED_BEFORE}
      data-replay-alone-pad={replayPadReady ? MOSS_DELAY_ALONE_PAD_ROWS : 'pending'} data-replay-beside-pad={replayPadReady ? MOSS_DELAY_BESIDE_PAD_ROWS : 'pending'} data-replay-run={replayRunReady ? 'bucket-2-complete' : 'pending'} data-replay-winner={replaySliceReady ? MOSS_DELAY_WINNER.tokenId : 'pending'} data-e2e-boundary={replayBoundaryReady ? 'identical-scores-required' : 'pending'}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      <text x={phone ? 18 : 30} y={phone ? 18 : 32} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>

      {#if cur.scene === 'positions'}
        {#if phone}
          <text x="18" y="36" class="small">{t('32 audio-choice tables + 1 text choice', '32 张声音选择表 + 1 个文本选择')}</text>
          <text x="18" y="52" class="small">{t('position = one draw’s input number', 'position = 一次抽取的输入数字')}</text>
          <text x="18" y="68" class="small">{t('key = draw inputs · g = generation counter', 'key = 抽取输入 · g = 生成计数')}</text>
        {:else}
          <text x="30" y="56" class="small">{t('MOSS-TTS has 32 audio-choice tables plus one text choice', 'MOSS-TTS 有 32 张声音选择表和 1 个文本选择')}</text>
          <text x="30" y="78" class="small">{t('position = one draw’s input number · key = all inputs to that draw · g = generation counter', 'position = 一次抽取的输入数字 · key = 这次抽取的全部输入 · g = 生成计数')}</text>
        {/if}

        {#each [0, 1] as run}
          {@const x = phone ? 18 + run * 136 : run === 0 ? 30 : 375}
          {@const y = phone ? 82 : 110}
          {@const w = phone ? 128 : 315}
          {@const h = phone ? 116 : 190}
          <g data-run={run === 0 ? 'alone' : 'beside'}>
            <rect {x} {y} width={w} height={h} rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x={x + 14} y={y + (phone ? 17 : 25)} class="small strong">{run === 0 ? t(phone ? 'RUN 1 · A' : 'RUN 1 · A ALONE', phone ? '运行 1 · A' : '运行 1 · 只有 A') : t(phone ? 'RUN 2 · B+A' : 'RUN 2 · B + A', phone ? '运行 2 · B+A' : '运行 2 · B 和 A')}</text>
            {#if run === 0}
              <g opacity={show(1)} style="transition: opacity 300ms">
                <rect x={x + 14} y={y + (phone ? 27 : 43)} width={w - 28} height={phone ? 23 : 42} rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
                <text x={x + 24} y={y + (phone ? 43 : 69)} class="code">{phone ? `row 0 · A · ${MOSS_DELAY_CHANNELS}` : `row 0 · A · 1 + ${MOSS_DELAY_AUDIO_CODEBOOKS} = ${MOSS_DELAY_CHANNELS}`}</text>
                <text x={x + 24} y={y + (phone ? 70 : 101)} class="code">A: {MOSS_DELAY_TEXT_POSITION}…{MOSS_DELAY_LAST_AUDIO_POSITION}</text>
                <text x={x + 24} y={y + (phone ? 86 : 137)} class="small">{phone ? `empty · 1×${MOSS_DELAY_CHANNELS}=${MOSS_DELAY_ALONE_POSITION_COUNT}` : `1 × ${MOSS_DELAY_CHANNELS} = ${MOSS_DELAY_ALONE_POSITION_COUNT}`}</text>
                <rect x={x + 14} y={phone ? y + 52 : y + 112} width={w - 28} height={phone ? 0 : 42} rx="6" fill="none" stroke="var(--faint)" stroke-dasharray="5 3" />
                {#if !phone}<text x={x + 24} y={y + 164} class="tag">row 1 · empty</text>{/if}
              </g>
            {:else}
              <g opacity={show(2)} style="transition: opacity 300ms">
                <rect x={x + 14} y={y + (phone ? 27 : 43)} width={w - 28} height={phone ? 23 : 42} rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
                <text x={x + 24} y={y + (phone ? 43 : 69)} class="code">row 0 · B · {MOSS_DELAY_CHANNELS}{phone ? '' : ' positions'}</text>
              </g>
              <g opacity={show(3)} style="transition: opacity 300ms">
                <rect x={x + 14} y={phone ? y + 52 : y + 96} width={w - 28} height={phone ? 23 : 42} rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
                <text x={x + 24} y={y + (phone ? 68 : 122)} class="code">row 1 · A · {MOSS_DELAY_CHANNELS}{phone ? '' : ' positions'}</text>
                <text x={x + 24} y={y + (phone ? 86 : 158)} class="code">A: {MOSS_DELAY_TEXT_POSITION}…{MOSS_DELAY_LAST_AUDIO_POSITION}</text>
                {#if !phone}<text x={x + 24} y={y + 180} class="small">2 × {MOSS_DELAY_CHANNELS} = {MOSS_DELAY_BATCH_POSITION_COUNT}</text>{/if}
              </g>
            {/if}
          </g>
        {/each}

        <g data-position-comparison opacity={compareReady ? 1 : 0} style="transition: opacity 300ms">
          <text x={W / 2} y={phone ? 222 : 342} text-anchor="middle" class="result">{t(phone ? `A ${MOSS_DELAY_CHANNELS} + B ${MOSS_DELAY_CHANNELS} = ${MOSS_DELAY_BATCH_POSITION_COUNT}` : `A keeps ${MOSS_DELAY_CHANNELS} positions in both runs · B adds ${MOSS_DELAY_CHANNELS} more`, phone ? `A ${MOSS_DELAY_CHANNELS} + B ${MOSS_DELAY_CHANNELS} = ${MOSS_DELAY_BATCH_POSITION_COUNT}` : `两次运行中 A 都有 ${MOSS_DELAY_CHANNELS} 个位置 · B 再增加 ${MOSS_DELAY_CHANNELS} 个`)}</text>
          <text x={W / 2} y={phone ? 244 : 370} text-anchor="middle" class="code">{phone ? `A: 1 + ${MOSS_DELAY_AUDIO_CODEBOOKS} = ${MOSS_DELAY_CHANNELS}` : `2 × ${MOSS_DELAY_CHANNELS} = ${MOSS_DELAY_BATCH_POSITION_COUNT} · A: 1 + ${MOSS_DELAY_AUDIO_CODEBOOKS} = ${MOSS_DELAY_CHANNELS}`}</text>
          <text x={W / 2} y={phone ? 266 : 396} text-anchor="middle" class="code">text: g × {MOSS_DELAY_CHANNELS} = {MOSS_DELAY_GENERATION_STEP} × {MOSS_DELAY_CHANNELS} = {MOSS_DELAY_TEXT_POSITION}</text>
          <text x={W / 2} y={phone ? 288 : 422} text-anchor="middle" class="code">audio: {MOSS_DELAY_TEXT_POSITION} + (0 + 1) … {MOSS_DELAY_TEXT_POSITION} + (31 + 1) = {MOSS_DELAY_FIRST_AUDIO_POSITION}…{MOSS_DELAY_LAST_AUDIO_POSITION}</text>
        </g>
        <text x={W / 2} y={phone ? 302 : 452} text-anchor="middle" class="result" opacity={questionReady ? 1 : 0}>{t('Which request owns each draw?', '每次抽取属于哪个请求？')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'all-active = every choice may draw · B has own key' : 'all-active = every choice may draw · B has its own key', phone ? '全活跃 = 每个选择都可抽取 · B 有自己的键' : '全活跃 = 每个选择都可抽取 · B 有自己的键')}</text>
      {:else if cur.scene === 'seed'}
        {#if phone}
          <text x="18" y="36" class="small">{t('public seed = request input · s = draw number', '公开 seed = 请求输入 · s = 抽取数字')}</text>
          <text x="18" y="52" class="small">{t('BLAKE2b = fixed hash recipe · digest = output bytes', 'BLAKE2b = 固定散列配方 · digest = 输出字节')}</text>
          <text x="18" y="68" class="small">{t('little = lowest byte first · keep low 31 bits', 'little = 最低字节先读 · 保留低 31 位')}</text>
        {:else}
          <text x="30" y="56" class="small">{t('public seed = request input · sampling_seed = A’s number for its draws', '公开 seed = 请求输入 · sampling_seed = A 用来抽取的数字')}</text>
          <text x="30" y="78" class="small">{t('BLAKE2b = fixed hash recipe · digest = its output bytes · little = lowest byte first · keep low 31 bits', 'BLAKE2b = 固定散列配方 · digest = 输出字节 · little = 最低字节先读 · 保留低 31 位')}</text>
        {/if}

        {#each [0, 1] as run}
          {@const x = phone ? 18 + run * 136 : run === 0 ? 30 : 375}
          {@const y = phone ? 82 : 110}
          {@const w = phone ? 128 : 315}
          <g data-seed-run={run === 0 ? 'alone' : 'beside'}>
            <rect {x} {y} width={w} height={phone ? 70 : 140} rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x={x + 10} y={y + (phone ? 13 : 25)} class="small strong">{run === 0 ? t(phone ? 'RUN 1 · A' : 'RUN 1 · A ALONE', phone ? '运行 1 · A' : '运行 1 · 只有 A') : t(phone ? 'RUN 2 · B+A' : 'RUN 2 · B + A', phone ? '运行 2 · B+A' : '运行 2 · B 和 A')}</text>
            {#if run === 1}
              <rect x={x + 10} y={y + (phone ? 20 : 42)} width={w - 20} height={phone ? 16 : 30} rx="5" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x={x + 16} y={y + (phone ? 32 : 63)} class="code">B · {t('own seed', '自己的 seed')} = {MOSS_DELAY_NEIGHBOR_SEED_BEFORE}</text>
            {/if}
            <text x={x + 16} y={y + (phone ? run === 0 ? 34 : 50 : run === 0 ? 65 : 94)} class="code">A · seed = {MOSS_DELAY_PUBLIC_SEED}</text>
            <g opacity={seedResultReady ? 1 : 0.12} style="transition: opacity 300ms">
              <rect x={x + 10} y={phone ? y + (run === 0 ? 44 : 54) : y + (run === 0 ? 82 : 104)} width={w - 20} height={phone ? 16 : 28} rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={x + 16} y={y + (phone ? run === 0 ? 56 : 66 : run === 0 ? 101 : 123)} class="code">s = {seedResultReady ? MOSS_DELAY_SAMPLING_SEED : '?'}</text>
            </g>
          </g>
        {/each}

        <g data-seed-input>
          <text x={W / 2} y={phone ? 174 : 292} text-anchor="middle" class="code">input = "moss-tts" + ":" + "{MOSS_DELAY_PUBLIC_SEED}"{seedInputReady ? ` = "${MOSS_DELAY_NAMESPACE_INPUT}"` : ''}</text>
        </g>
        <g data-seed-digest>
          <text x={W / 2} y={phone ? 194 : 318} text-anchor="middle" class="code">D = BLAKE2b(input, 8) = {digestReady ? MOSS_DELAY_DIGEST_HEX.join(' ') : '?'}</text>
          <text x={W / 2} y={phone ? 214 : 344} text-anchor="middle" class="code">int.from_bytes(D, "little") = {digestReady ? `0x${MOSS_DELAY_DIGEST_INTEGER_HEX}` : '?'}</text>
        </g>
        <g data-seed-result>
          <text x={W / 2} y={phone ? 234 : 370} text-anchor="middle" class="code">integer &amp; 0x7fffffff = {seedResultReady ? `0x${MOSS_DELAY_SAMPLING_SEED_HEX}` : '?'}</text>
          <text x={W / 2} y={phone ? 254 : 396} text-anchor="middle" class="result">sampling_seed = {seedResultReady ? MOSS_DELAY_SAMPLING_SEED : '?'}</text>
        </g>
        <text x={W / 2} y={phone ? 274 : 424} text-anchor="middle" class="small" opacity={seedBoundaryReady ? 1 : 0}>{t(phone ? 'missing → fresh random · invalid → rejected' : 'missing seed → fresh random · invalid seed → rejected', phone ? '缺少 → 新随机数 · 非法 → 拒绝' : '缺少 seed → 新随机数 · 非法 seed → 拒绝')}</text>
        <text x={W / 2} y={phone ? 298 : 452} text-anchor="middle" class="result" opacity={seedQuestionReady ? 1 : 0}>{t('Does A’s physical batch row change that key?', 'A 的物理 batch 行会改变那个键吗？')}</text>
        {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('seed=0 is valid · missing seed is not seed=0', 'seed=0 合法 · 缺少 seed 不等于 seed=0')}</text>{/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'seed=0 valid · digest from pinned source' : 'Digest recomputed from the pinned source algorithm · no model run', phone ? 'seed=0 合法 · 按固定源码重算 digest' : '按固定源码算法重算 digest · 未运行模型')}</text>
      {:else if cur.scene === 'row'}
        {#if phone}
          <text x="18" y="36" class="small">{t('physical row = tensor storage slot', '物理行 = tensor 存储槽')}</text>
          <text x="18" y="52" class="small">{t('sampling position = key coordinate, not that slot', '采样位置 = 键坐标，不是存储槽')}</text>
        {:else}
          <text x="30" y="56" class="small">{t('physical batch row = the tensor slot holding a request · not its sampling position', '物理 batch 行 = 保存请求的 tensor 槽位 · 不是它的采样位置')}</text>
          <text x="30" y="78" class="small">{t('two independent constructed runs · A’s seed, step and positions stay attached to A', '两个独立构造运行 · A 的 seed、步骤和位置始终跟随 A')}</text>
        {/if}

        {#each [0, 1] as run}
          {@const x = phone ? 18 + run * 136 : run === 0 ? 30 : 375}
          {@const y = phone ? 66 : 110}
          {@const w = phone ? 128 : 315}
          <g data-row-run={run === 0 ? 'alone' : 'beside'}>
            <rect {x} {y} width={w} height={phone ? 116 : 210} rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x={x + 10} y={y + (phone ? 13 : 25)} class="small strong">{run === 0 ? t(phone ? 'RUN 1 · A row 0' : 'RUN 1 · A AT ROW 0', phone ? '运行 1 · A 行 0' : '运行 1 · A 在行 0') : t(phone ? 'RUN 2 · A row 1' : 'RUN 2 · A AT ROW 1', phone ? '运行 2 · A 行 1' : '运行 2 · A 在行 1')}</text>
            {#if run === 1}
              <rect x={x + 10} y={y + (phone ? 20 : 43)} width={w - 20} height={phone ? 16 : 34} rx="5" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x={x + 16} y={y + (phone ? 32 : 66)} class="code">B · seed = {MOSS_DELAY_NEIGHBOR_SEED_BEFORE}</text>
            {/if}
            <rect x={x + 10} y={phone ? y + (run === 0 ? 20 : 40) : y + (run === 0 ? 43 : 85)} width={w - 20} height={phone ? 16 : 34} rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={x + 16} y={phone ? y + (run === 0 ? 32 : 52) : y + (run === 0 ? 66 : 108)} class="code">row {run} · A</text>
            <g opacity={rowSeedReady ? 1 : 0.12}>
              <text x={x + 16} y={phone ? y + (run === 0 ? 52 : 72) : y + (run === 0 ? 98 : 140)} class="code">s={MOSS_DELAY_SAMPLING_SEED} · g={MOSS_DELAY_GENERATION_STEP}</text>
            </g>
            <g opacity={rowPositionsReady ? 1 : 0.12}>
              <text x={x + 16} y={phone ? y + (run === 0 ? 72 : 92) : y + (run === 0 ? 126 : 168)} class="code">p={MOSS_DELAY_TEXT_POSITION}…{MOSS_DELAY_LAST_AUDIO_POSITION}</text>
            </g>
          </g>
        {/each}

        <text x={W / 2} y={phone ? 206 : 350} text-anchor="middle" class="result">A.physical_row: {rowChangeReady ? 1 : 0}</text>
        <g data-row-record opacity={rowRecordReady ? 1 : 0} style="transition: opacity 300ms">
          <text x={W / 2} y={phone ? 228 : 378} text-anchor="middle" class="code">{t(phone ? 's same · g=5 same' : `seed ${MOSS_DELAY_SAMPLING_SEED} = ${MOSS_DELAY_SAMPLING_SEED} · g ${MOSS_DELAY_GENERATION_STEP} = ${MOSS_DELAY_GENERATION_STEP}`, phone ? 's 相同 · g=5 相同' : `seed ${MOSS_DELAY_SAMPLING_SEED} = ${MOSS_DELAY_SAMPLING_SEED} · g ${MOSS_DELAY_GENERATION_STEP} = ${MOSS_DELAY_GENERATION_STEP}`)}</text>
          <text x={W / 2} y={phone ? 250 : 404} text-anchor="middle" class="code">{t(phone ? `p=${MOSS_DELAY_TEXT_POSITION}…${MOSS_DELAY_LAST_AUDIO_POSITION}` : `positions ${MOSS_DELAY_TEXT_POSITION}…${MOSS_DELAY_LAST_AUDIO_POSITION} = ${MOSS_DELAY_TEXT_POSITION}…${MOSS_DELAY_LAST_AUDIO_POSITION}`, phone ? `p=${MOSS_DELAY_TEXT_POSITION}…${MOSS_DELAY_LAST_AUDIO_POSITION}` : `位置 ${MOSS_DELAY_TEXT_POSITION}…${MOSS_DELAY_LAST_AUDIO_POSITION} = ${MOSS_DELAY_TEXT_POSITION}…${MOSS_DELAY_LAST_AUDIO_POSITION}`)}</text>
          <text x={W / 2} y={phone ? 272 : 430} text-anchor="middle" class="small strong">{t('physical row is not in A’s key · B stays outside it', '物理行不在 A 的键里 · B 也在键外')}</text>
        </g>
        <text x={W / 2} y={phone ? 296 : 458} text-anchor="middle" class="result" opacity={rowQuestionReady ? 1 : 0}>{t('Which token does that key choose?', '这个键会选中哪个 token？')}</text>
        {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Independent runs, not a request moving inside one live batch', '独立运行，不是请求在同一个运行中 batch 内移动')}</text>{/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'independent runs · A’s fields stay with A' : 'A’s request fields come from A, not its storage slot', phone ? '独立运行 · A 的字段跟随 A' : 'A 的请求字段来自 A，不来自它的存储槽')}</text>
      {:else if cur.scene === 'choice'}
        {#if phone}
          <text x="18" y="36" class="small">{t('original ID = vocabulary number · G = score nudge', '原始 ID = 词表编号 · G = 分数扰动')}</text>
          <text x="18" y="52" class="small">{t('h = mixed number · u = h scaled 0…1 · ln = log rule', 'h = 混合后的数 · u = h 缩放到 0…1 · ln = 对数规则')}</text>
        {:else}
          <text x="30" y="56" class="small">{t('original token ID = full-vocabulary number · local column = short-list slot · G = score nudge', '原始 token ID = 完整词表编号 · 局部列 = 短列表槽位 · G = 分数扰动')}</text>
          <text x="30" y="78" class="small">{t('h = fixed mixer’s output · u = h scaled to 0…1 · ln = log rule · larger score + nudge wins', 'h = 固定混合器的输出 · u = h 缩放到 0…1 · ln = 对数规则 · 分数加扰动后较大者获胜')}</text>
        {/if}

        {#each MOSS_DELAY_CANDIDATES as candidate, i}
          {@const x = phone ? 18 + i * 136 : 30 + i * 345}
          {@const y = phone ? 60 : 110}
          {@const w = phone ? 128 : 315}
          <g data-candidate={candidate.tokenId}>
            <rect {x} {y} width={w} height={phone ? 104 : 220} rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={x + 10} y={y + (phone ? 13 : 25)} class="small strong">ID {candidate.tokenId} · {t(phone ? `col ${candidate.column}` : `local column ${candidate.column}`, phone ? `列 ${candidate.column}` : `局部列 ${candidate.column}`)}</text>
            <text x={x + 10} y={y + (phone ? 29 : 55)} class="code">score = {candidate.score}</text>
            <g opacity={hashReady ? 1 : 0.1}>
              <text x={x + 10} y={y + (phone ? 45 : 90)} class="code">h = {candidate.hash}</text>
            </g>
            <g opacity={noiseReady ? 1 : 0.1}>
              <text x={x + 10} y={y + (phone ? 61 : 125)} class="code">u = {formatSample(candidate.uniform)}</text>
              <text x={x + 10} y={y + (phone ? 77 : 160)} class="code">G = {formatSample(candidate.gumbel)}</text>
            </g>
            <g opacity={choiceReady ? 1 : 0.1}>
              <text x={x + 10} y={y + (phone ? 93 : 200)} class="code">0 + G = {formatSample(candidate.adjusted)}</text>
            </g>
          </g>
        {/each}

        <g opacity={hashReady ? 1 : 0.12}>
          <text x={W / 2} y={phone ? 184 : 356} text-anchor="middle" class="code">{phone ? `h_t = fixed mixer(${MOSS_DELAY_SAMPLING_SEED},${MOSS_DELAY_TEXT_POSITION},t)` : `h_t = fixed mixer(${MOSS_DELAY_SAMPLING_SEED}, ${MOSS_DELAY_TEXT_POSITION}, t), t ∈ {12,13}`}</text>
        </g>
        <g opacity={noiseReady ? 1 : 0.12}>
          <text x={W / 2} y={phone ? 206 : 380} text-anchor="middle" class="code">u = h / {MOSS_DELAY_UINT32_MAX} · G = −ln(−ln u)</text>
        </g>

        <g data-choice-alone>
          <rect x={phone ? 18 : 30} y={phone ? 222 : 412} width={phone ? 128 : 315} height={phone ? 58 : 76} rx="8" fill="var(--bg)" stroke="var(--accent)" />
          <text x={phone ? 28 : 48} y={phone ? 235 : 437} class="small strong">{t(phone ? 'RUN 1 · A' : 'RUN 1 · A ALONE', phone ? '运行 1 · A' : '运行 1 · 只有 A')}</text>
          <text x={phone ? 28 : 48} y={phone ? 257 : 474} class="result" opacity={choiceReady ? 1 : 0.1}>{t('A: token', 'A：token')} {choiceReady ? MOSS_DELAY_WINNER.tokenId : '?'}</text>
        </g>
        <g data-choice-beside>
          <rect x={phone ? 154 : 375} y={phone ? 222 : 412} width={phone ? 128 : 315} height={phone ? 58 : 76} rx="8" fill="var(--bg)" stroke="var(--accent)" />
          <text x={phone ? 164 : 393} y={phone ? 235 : 437} class="small strong">{t(phone ? 'RUN 2 · B+A' : 'RUN 2 · B + A', phone ? '运行 2 · B+A' : '运行 2 · B 和 A')}</text>
          <text x={phone ? 164 : 393} y={phone ? 253 : 455} class="code" fill="var(--gen)">B: {MOSS_DELAY_NEIGHBOR_SEED_BEFORE} → {neighborChanged ? MOSS_DELAY_NEIGHBOR_SEED_AFTER : MOSS_DELAY_NEIGHBOR_SEED_BEFORE}</text>
          <text x={phone ? 164 : 393} y={phone ? 271 : 474} class="result" opacity={choiceReady ? 1 : 0.1}>{t('A: token', 'A：token')} {choiceReady ? MOSS_DELAY_WINNER.tokenId : '?'}</text>
        </g>
        <g opacity={choiceReady ? 1 : 0} style="transition: opacity 300ms">
          <text x={W / 2} y={phone ? 296 : 510} text-anchor="middle" class="code">{t(phone ? 'larger score → ID 13 · B 22→999, A unchanged' : `larger adjusted score (${formatSample(MOSS_DELAY_CANDIDATES[1].adjusted)}) → local column 1 → original ID 13`, phone ? '分数较大 → ID 13 · B 22→999，A 不变' : '较大的调整后分数 → 局部列 1 → 原始 ID 13')}</text>
          {#if !phone}<text x={W / 2} y="534" text-anchor="middle" class="small strong">{t('B’s seed changes 22 → 999 · A’s key and token stay fixed', 'B 的 seed 从 22 变为 999 · A 的键和 token 不变')}</text>{/if}
        </g>
        <text x={W / 2} y={phone ? 320 : 558} text-anchor="middle" class="result" opacity={choiceQuestionReady ? 1 : 0}>{t('How does graph replay preserve this choice?', 'graph replay 怎样保留这次选择？')}</text>
        {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Public test candidate IDs 12 and 13 · uint32 endpoint clamps retained', '公开测试候选 ID 12、13 · 保留 uint32 边界 clamp')}</text>{/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'test IDs 12,13 · standard-library arithmetic' : 'Standard-library arithmetic from the pinned algorithm · no kernel or model run', phone ? '测试 ID 12、13 · 标准库重算' : '按固定算法用标准库重算 · 未运行 kernel 或模型')}</text>
      {:else if cur.scene === 'replay'}
        {#if phone}
          <text x="18" y="36" class="small">{t('raw = real request rows · bucket = graph batch size', 'raw = 真实请求行 · bucket = graph 批大小')}</text>
          <text x="18" y="52" class="small">{t('pad = zero row · all-active = all may draw', 'pad = 零行 · 全活跃 = 都可抽取')}</text>
        {:else}
          <text x="30" y="56" class="small">{t('raw = real request rows · bucket = batch size the graph remembers · pad = zero unused row', 'raw = 真实请求行 · bucket = graph 记住的批大小 · pad = 补零的未用行')}</text>
          <text x="30" y="78" class="small">{t('all-active = every text and audio choice may draw', '全活跃 = 每个文本和声音选择都可抽取')}</text>
        {/if}

        {#each [0, 1] as run}
          {@const x = phone ? 18 + run * 136 : run === 0 ? 30 : 375}
          {@const y = phone ? 66 : 110}
          {@const w = phone ? 128 : 315}
          {@const seeds = run === 0 ? MOSS_DELAY_ALONE_SEED_BUFFER : MOSS_DELAY_BESIDE_SEED_BUFFER}
          {@const stepsBuffer = run === 0 ? MOSS_DELAY_ALONE_STEP_BUFFER : MOSS_DELAY_BESIDE_STEP_BUFFER}
          <g data-replay-run={run === 0 ? 'alone' : 'beside'}>
            <rect {x} {y} width={w} height={phone ? 120 : 190} rx="10" fill="var(--bg)" stroke="var(--accent)" />
            <text x={x + 10} y={y + (phone ? 13 : 25)} class="small strong">{run === 0 ? t(phone ? 'RUN 1 · A' : 'RUN 1 · A ALONE', phone ? '运行 1 · A' : '运行 1 · 只有 A') : t(phone ? 'RUN 2 · B+A' : 'RUN 2 · B + A', phone ? '运行 2 · B+A' : '运行 2 · B 和 A')}</text>
            <text x={x + 10} y={y + (phone ? 31 : 55)} class="code">raw={run + 1} · bucket={MOSS_DELAY_GRAPH_BUCKET}</text>
            <g>
              <text x={x + 10} y={y + (phone ? 49 : 90)} class="code">s=[{replayCopyReady ? seeds.join(',') : '?,?'}]</text>
              <text x={x + 10} y={y + (phone ? 67 : 120)} class="code">g=[{replayCopyReady ? stepsBuffer.join(',') : '?,?'}]</text>
            </g>
            <g>
              <text x={x + 10} y={y + (phone ? 85 : 150)} class="code">pad={replayPadReady ? `${MOSS_DELAY_GRAPH_BUCKET}−${run + 1}=${run === 0 ? MOSS_DELAY_ALONE_PAD_ROWS : MOSS_DELAY_BESIDE_PAD_ROWS}` : '?'}</text>
            </g>
            <g>
              <text x={x + 10} y={y + (phone ? 107 : 176)} class="result">{phone ? `[:${run + 1}] A: token ${replaySliceReady ? MOSS_DELAY_WINNER.tokenId : '?'}` : `rows[:${run + 1}] → ${run === 0 ? 'A' : 'B,A'} · ${run === 0 ? 'token' : 'A: token'} ${replaySliceReady ? MOSS_DELAY_WINNER.tokenId : '?'}`}</text>
            </g>
          </g>
        {/each}

        <g>
          <text x={W / 2} y={phone ? 210 : 336} text-anchor="middle" class="code">{t(phone ? `copy → zero pad → ${replayRunReady ? 'replay' : 'waiting'} → ${replaySliceReady ? 'slice raw' : 'raw pending'}` : `copy current inputs → zero unused rows → ${replayRunReady ? 'graph.replay()' : 'waiting'} → ${replaySliceReady ? 'slice raw rows' : 'raw rows pending'}`, phone ? `复制 → 补零 → ${replayRunReady ? 'replay' : '等待'} → ${replaySliceReady ? '切真实行' : '真实行待切'}` : `复制当前输入 → 给未用行补零 → ${replayRunReady ? 'graph.replay()' : '等待'} → ${replaySliceReady ? '切真实请求行' : '真实请求行待切'}`)}</text>
          <text x={W / 2} y={phone ? 232 : 362} text-anchor="middle" class="code">position inside replay: {MOSS_DELAY_GENERATION_STEP} × {MOSS_DELAY_CHANNELS} = {replayRunReady ? MOSS_DELAY_TEXT_POSITION : '?'}</text>
        </g>
        <g data-replay-boundary opacity={replayBoundaryReady ? 1 : 0} style="transition: opacity 300ms">
          <text x={W / 2} y={phone ? 250 : 404} text-anchor="middle" class="small strong">{t('same key + same scores → token 13 in both replays', '相同键和分数 → 两次 replay 都是 token 13')}</text>
          <text x={W / 2} y={phone ? 272 : 432} text-anchor="middle" class="small">{t(phone ? 'batch/device/kernel can change model scores' : 'batch shape, device or kernels can change the model’s candidate scores', phone ? 'batch/device/kernel 可改变模型分数' : 'batch 形状、device 或 kernel 可能改变模型给候选的分数')}</text>
          <text x={W / 2} y={phone ? 294 : 460} text-anchor="middle" class="result">{t('whole-audio equality is not guaranteed', '不保证整段音频相等')}</text>
          <text x={W / 2} y={phone ? 318 : 490} text-anchor="middle" class="small strong">{t(phone ? 'rows → runner · Delay/waveform not drawn' : 'rows → MOSS-TTS runner · Delay and waveform are not drawn', phone ? '行 → runner · Delay/波形未画' : '行 → MOSS-TTS runner · Delay 和波形未画')}</text>
        </g>
        {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('CPU fallback can differ from the GPU sampler', 'CPU fallback 与 GPU 采样器可能选出不同结果')}</text>{/if}
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'CPU can differ · CUDA test read, not run' : 'Public CUDA replay test read, not run · no latency or waveform claim', phone ? 'CPU 可能不同 · CUDA 测试已读未跑' : '阅读公开 CUDA replay 测试但未运行 · 无延迟或波形声明')}</text>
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
  @media (min-width: 901px) { .choice-stage .code { font-size: 12px; } }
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
    :global(.viz > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 3); }
  }
</style>
