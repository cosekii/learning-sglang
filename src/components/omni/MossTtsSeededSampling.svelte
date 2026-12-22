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
    MOSS_DELAY_CONSTRUCTED_SCORES,
    MOSS_DELAY_CANDIDATES,
    MOSS_DELAY_WINNER,
    MOSS_DELAY_UINT32_MAX,
  } from '../../omni/numbers';

  type Scene = 'positions' | 'seed' | 'row' | 'choice';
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
    caption: 'Two requests have 66 sampling positions at g=5. A owns positions 165–197 in both runs.',
    captionZh: 'g=5 时，两个请求共有 66 个采样位置。两次运行中，A 都使用位置 165–197。',
    title: '2 REQUESTS × 33 POSITIONS = 66',
    titleZh: '2 个请求 × 33 个位置 = 66',
    phoneTitle: '2 × 33 = 66 POSITIONS',
    phoneTitleZh: '2 × 33 = 66 个位置',
    phases: ['definitions', 'alone', 'neighbor', 'beside', 'compare', 'question'],
  }, {
    scene: 'seed',
    caption: 'Both runs hash "moss-tts:7" and keep 31 bits. A gets sampling_seed 1246815780; B is excluded.',
    captionZh: '两次运行都散列 "moss-tts:7"，保留低 31 位。A 得到 sampling_seed 1246815780，B 不参与。',
    title: 'PUBLIC 7 → INTERNAL 1246815780',
    titleZh: '公开 7 → 内部 1246815780',
    phoneTitle: '7 → 1246815780',
    phoneTitleZh: '7 → 1246815780',
    phases: ['public', 'input', 'digest', 'mask', 'boundary', 'question'],
  }, {
    scene: 'row',
    caption: 'A moves from row 0 to row 1 beside B. Its seed, positions, and scores stay identical.',
    captionZh: 'A 与 B 同批时从行 0 移到行 1。它的 seed、位置和分数保持不变。',
    title: 'PHYSICAL ROW 0 → 1 · KEY FIELDS FIXED',
    titleZh: '物理行 0 → 1 · 键字段不变',
    phoneTitle: 'ROW CHANGES · KEY DOES NOT',
    phoneTitleZh: '行改变 · key 不变',
    phases: ['rows', 'seed-fixed', 'positions-fixed', 'scores-fixed', 'record', 'question'],
  }, {
    scene: 'choice',
    caption: "Hashing A's seed, position 165, and original IDs selects token 13 in both runs.",
    captionZh: 'A 的 seed、位置 165 和原始 ID 一起哈希，两次都选中 token 13。',
    title: 'SEED + POSITION + ORIGINAL ID → TOKEN 13',
    titleZh: 'seed + 位置 + 原始 ID → token 13',
    phoneTitle: 'SAME KEY → TOKEN 13',
    phoneTitleZh: '相同键 → token 13',
    phases: ['candidates', 'hashes', 'noise', 'choice', 'neighbor', 'question'],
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
  const H = $derived(cur.scene === 'seed' ? (phone ? 520 : 500) : cur.scene === 'row' ? (phone ? 580 : 500) : cur.scene === 'choice' ? (phone ? 480 : 600) : (phone ? 420 : 500));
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
  const rowSeedReady = $derived(cur.scene === 'row' && phase >= 1);
  const rowPositionsReady = $derived(cur.scene === 'row' && phase >= 2);
  const rowScoresReady = $derived(cur.scene === 'row' && phase >= 3);
  const rowRecordReady = $derived(cur.scene === 'row' && phase >= 4);
  const rowQuestionReady = $derived(cur.scene === 'row' && phase >= 5);
  const hashReady = $derived(cur.scene === 'choice' && phase >= 1);
  const noiseReady = $derived(cur.scene === 'choice' && phase >= 2);
  const choiceReady = $derived(cur.scene === 'choice' && phase >= 3);
  const neighborChanged = $derived(cur.scene === 'choice' && phase >= 4);
  const choiceQuestionReady = $derived(cur.scene === 'choice' && phase >= 5);
  const formatSample = (value: number) => value.toFixed(12);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={finalPhase}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? cur.captionZh : cur.caption}
      data-alone-positions={alonePositions} data-neighbor-positions={neighborPositions} data-beside-positions={besidePositions}
      data-a-text-position={compareReady ? MOSS_DELAY_TEXT_POSITION : 'pending'} data-audio-position-start={compareReady ? MOSS_DELAY_FIRST_AUDIO_POSITION : 'pending'} data-audio-position-end={compareReady ? MOSS_DELAY_LAST_AUDIO_POSITION : 'pending'}
      data-seed-input={seedInputReady ? MOSS_DELAY_NAMESPACE_INPUT : 'pending'} data-seed-digest={digestReady ? MOSS_DELAY_DIGEST_HEX.join(' ') : 'pending'} data-sampling-seed={seedResultReady ? MOSS_DELAY_SAMPLING_SEED : 'pending'} data-seed-boundary={seedBoundaryReady ? 'missing-random-invalid-rejected' : 'pending'}
      data-row-seed={rowSeedReady ? MOSS_DELAY_SAMPLING_SEED : 'pending'} data-row-positions={rowPositionsReady ? `${MOSS_DELAY_TEXT_POSITION}-${MOSS_DELAY_LAST_AUDIO_POSITION}` : 'pending'} data-row-scores={rowScoresReady ? MOSS_DELAY_CONSTRUCTED_SCORES.join(',') : 'pending'} data-row-record={rowRecordReady ? 'physical-row-excluded' : 'pending'}
      data-hash-12={hashReady ? MOSS_DELAY_CANDIDATES[0].hash : 'pending'} data-hash-13={hashReady ? MOSS_DELAY_CANDIDATES[1].hash : 'pending'} data-choice-winner={choiceReady ? MOSS_DELAY_WINNER.tokenId : 'pending'} data-choice-neighbor-seed={neighborChanged ? MOSS_DELAY_NEIGHBOR_SEED_AFTER : MOSS_DELAY_NEIGHBOR_SEED_BEFORE}>
      {#if !reducedMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 214 : 640} y={phone ? 8 : 18} label={t('loops', '循环')} />{/if}
      <text x={phone ? 18 : 30} y={phone ? 18 : 32} class="title">{t(phone ? cur.phoneTitle : cur.title, phone ? cur.phoneTitleZh : cur.titleZh)}</text>

      {#if cur.scene === 'positions'}
        {#if phone}
          <text x="18" y="36" class="small">{t('codebook = one audio-choice table', 'codebook = 一张声音选择表')}</text>
          <text x="18" y="52" class="small">{t('channel = text or one audio choice', 'channel = 文本或一路声音选择')}</text>
          <text x="18" y="68" class="small">{t('position = key coordinate for one draw', 'position = 一次抽取的键坐标')}</text>
        {:else}
          <text x="30" y="56" class="small">{t('codebook = one audio-choice table · channel = text or one audio choice', 'codebook = 一张声音选择表 · channel = 文本或一路声音选择')}</text>
          <text x="30" y="78" class="small">{t('position = the integer key coordinate for one channel’s draw at generation step g', 'position = 生成步骤 g 中，一路 channel 抽取时使用的整数键坐标')}</text>
        {/if}

        {#each [0, 1] as run}
          {@const x = phone ? 18 : run === 0 ? 30 : 375}
          {@const y = phone ? run === 0 ? 86 : 186 : 110}
          {@const w = phone ? 264 : 315}
          {@const h = phone ? 92 : 190}
          <g data-run={run === 0 ? 'alone' : 'beside'}>
            <rect {x} {y} width={w} height={h} rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x={x + 14} y={y + (phone ? 17 : 25)} class="small strong">{run === 0 ? t('RUN 1 · A ALONE', '运行 1 · 只有 A') : t('RUN 2 · B + A', '运行 2 · B 和 A')}</text>
            {#if run === 0}
              <g opacity={show(1)} style="transition: opacity 300ms">
                <rect x={x + 14} y={y + (phone ? 27 : 43)} width={w - 28} height={phone ? 23 : 42} rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
                <text x={x + 24} y={y + (phone ? 43 : 69)} class="code">row 0 · A · 1 + {MOSS_DELAY_AUDIO_CODEBOOKS} = {MOSS_DELAY_CHANNELS}</text>
                <text x={x + 24} y={y + (phone ? 70 : 101)} class="code">A: {MOSS_DELAY_TEXT_POSITION}…{MOSS_DELAY_LAST_AUDIO_POSITION}</text>
                <text x={x + 24} y={y + (phone ? 86 : 137)} class="small">1 × {MOSS_DELAY_CHANNELS} = {MOSS_DELAY_ALONE_POSITION_COUNT}</text>
                <rect x={x + 14} y={phone ? y + 52 : y + 112} width={w - 28} height={phone ? 0 : 42} rx="6" fill="none" stroke="var(--faint)" stroke-dasharray="5 3" />
                {#if !phone}<text x={x + 24} y={y + 164} class="tag">row 1 · empty</text>{/if}
              </g>
            {:else}
              <g opacity={show(2)} style="transition: opacity 300ms">
                <rect x={x + 14} y={y + (phone ? 27 : 43)} width={w - 28} height={phone ? 23 : 42} rx="6" fill="var(--gen-soft)" stroke="var(--gen)" />
                <text x={x + 24} y={y + (phone ? 43 : 69)} class="code">row 0 · B · {MOSS_DELAY_CHANNELS} positions</text>
              </g>
              <g opacity={show(3)} style="transition: opacity 300ms">
                <rect x={x + 14} y={phone ? y + 52 : y + 96} width={w - 28} height={phone ? 23 : 42} rx="6" fill="var(--accent-soft)" stroke="var(--accent)" />
                <text x={x + 24} y={y + (phone ? 68 : 122)} class="code">row 1 · A · {MOSS_DELAY_CHANNELS} positions</text>
                <text x={x + 24} y={y + (phone ? 86 : 158)} class="code">A: {MOSS_DELAY_TEXT_POSITION}…{MOSS_DELAY_LAST_AUDIO_POSITION}</text>
                {#if !phone}<text x={x + 24} y={y + 180} class="small">2 × {MOSS_DELAY_CHANNELS} = {MOSS_DELAY_BATCH_POSITION_COUNT}</text>{/if}
              </g>
            {/if}
          </g>
        {/each}

        <g data-position-comparison opacity={compareReady ? 1 : 0} style="transition: opacity 300ms">
          <text x={W / 2} y={phone ? 302 : 342} text-anchor="middle" class="result">{t(`A keeps ${MOSS_DELAY_CHANNELS} positions in both runs · B adds ${MOSS_DELAY_CHANNELS} more`, `两次运行中 A 都有 ${MOSS_DELAY_CHANNELS} 个位置 · B 再增加 ${MOSS_DELAY_CHANNELS} 个`)}</text>
          <text x={W / 2} y={phone ? 324 : 370} text-anchor="middle" class="code">2 × {MOSS_DELAY_CHANNELS} = {MOSS_DELAY_BATCH_POSITION_COUNT} · A: 1 + {MOSS_DELAY_AUDIO_CODEBOOKS} = {MOSS_DELAY_CHANNELS}</text>
          <text x={W / 2} y={phone ? 346 : 396} text-anchor="middle" class="code">text: g × {MOSS_DELAY_CHANNELS} = {MOSS_DELAY_GENERATION_STEP} × {MOSS_DELAY_CHANNELS} = {MOSS_DELAY_TEXT_POSITION}</text>
          <text x={W / 2} y={phone ? 368 : 422} text-anchor="middle" class="code">audio: {MOSS_DELAY_TEXT_POSITION} + (0 + 1) … {MOSS_DELAY_TEXT_POSITION} + (31 + 1) = {MOSS_DELAY_FIRST_AUDIO_POSITION}…{MOSS_DELAY_LAST_AUDIO_POSITION}</text>
        </g>
        <text x={W / 2} y={phone ? 390 : 452} text-anchor="middle" class="result" opacity={questionReady ? 1 : 0}>{t('Which request owns each draw?', '每次抽取属于哪个请求？')}</text>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'MOSS-TTS 32+1=33 · Local Ch. 29 Step 1: 12+1=13' : 'MOSS-TTS: 32 audio + text = 33 · Ch. 29 Step 1, Local: 12 + text = 13', phone ? 'MOSS-TTS 32+1=33 · Local 12+1=13（第29章第1步）' : 'MOSS-TTS：32 声音 + 文本 = 33 · 第 29 章第 1 步 Local：12 + 文本 = 13')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'Constructed all-active · B’s key comes next' : 'Constructed all-active state · B has its own key, introduced next', phone ? '构造全活跃状态 · 下一步介绍 B 的键' : '构造的全活跃状态 · B 使用自己的键，下一步介绍')}</text>
      {:else if cur.scene === 'seed'}
        {#if phone}
          <text x="18" y="36" class="small">{t('public seed = request input', '公开 seed = 请求输入')}</text>
          <text x="18" y="52" class="small">{t('sampling_seed = internal draw key', 'sampling_seed = 内部抽取键')}</text>
        {:else}
          <text x="30" y="56" class="small">{t('public seed = request input · sampling_seed = the request’s internal draw key', '公开 seed = 请求输入 · sampling_seed = 请求内部使用的抽取键')}</text>
          <text x="30" y="78" class="small">{t('BLAKE2b hashes 8 bytes · little reads the least-significant byte first · & keeps the low 31 bits', 'BLAKE2b 散列 8 字节 · little 先读最低有效字节 · & 保留低 31 位')}</text>
        {/if}

        {#each [0, 1] as run}
          {@const x = phone ? 18 : run === 0 ? 30 : 375}
          {@const y = phone ? run === 0 ? 86 : 186 : 110}
          {@const w = phone ? 264 : 315}
          <g data-seed-run={run === 0 ? 'alone' : 'beside'}>
            <rect {x} {y} width={w} height={phone ? 92 : 140} rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x={x + 14} y={y + (phone ? 17 : 25)} class="small strong">{run === 0 ? t('RUN 1 · A ALONE', '运行 1 · 只有 A') : t('RUN 2 · B + A', '运行 2 · B 和 A')}</text>
            {#if run === 1}
              <rect x={x + 14} y={y + (phone ? 27 : 42)} width={w - 28} height={phone ? 20 : 30} rx="5" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x={x + 24} y={y + (phone ? 42 : 63)} class="code">B · {t('outside this hash', '不参与这次散列')}</text>
            {/if}
            <text x={x + 24} y={y + (phone ? run === 0 ? 43 : 68 : run === 0 ? 65 : 94)} class="code">A · public seed = {MOSS_DELAY_PUBLIC_SEED}</text>
            <g opacity={seedResultReady ? 1 : 0.12} style="transition: opacity 300ms">
              <rect x={x + 14} y={phone ? y + (run === 0 ? 52 : 72) : y + (run === 0 ? 82 : 104)} width={w - 28} height={phone ? 24 : 28} rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
              <text x={x + 24} y={y + (phone ? run === 0 ? 69 : 89 : run === 0 ? 101 : 123)} class="code">sampling_seed = {MOSS_DELAY_SAMPLING_SEED}</text>
            </g>
          </g>
        {/each}

        <g data-seed-input opacity={seedInputReady ? 1 : 0.14}>
          <text x={W / 2} y={phone ? 298 : 292} text-anchor="middle" class="code">input = "moss-tts" + ":" + "{MOSS_DELAY_PUBLIC_SEED}" = "{MOSS_DELAY_NAMESPACE_INPUT}"</text>
        </g>
        <g data-seed-digest opacity={digestReady ? 1 : 0.14}>
          <text x={W / 2} y={phone ? 320 : 318} text-anchor="middle" class="code">D = BLAKE2b(input, 8) = {MOSS_DELAY_DIGEST_HEX.join(' ')}</text>
          <text x={W / 2} y={phone ? 342 : 344} text-anchor="middle" class="code">int.from_bytes(D, "little") = 0x{MOSS_DELAY_DIGEST_INTEGER_HEX}</text>
        </g>
        <g data-seed-result opacity={seedResultReady ? 1 : 0.14}>
          <text x={W / 2} y={phone ? 364 : 370} text-anchor="middle" class="code">integer &amp; 0x7fffffff = 0x{MOSS_DELAY_SAMPLING_SEED_HEX}</text>
          <text x={W / 2} y={phone ? 386 : 396} text-anchor="middle" class="result">sampling_seed = {MOSS_DELAY_SAMPLING_SEED}</text>
        </g>
        <text x={W / 2} y={phone ? 414 : 424} text-anchor="middle" class="small" opacity={seedBoundaryReady ? 1 : 0}>{t(phone ? 'missing → fresh random · invalid → ValueError' : 'missing seed → fresh os.urandom(4) · negative, non-integer or bool → ValueError', phone ? '缺少 → 新随机数 · 非法 → ValueError' : '缺少 seed → 新 os.urandom(4) · 负数、非整数或 bool → ValueError')}</text>
        <text x={W / 2} y={phone ? 442 : 452} text-anchor="middle" class="result" opacity={seedQuestionReady ? 1 : 0}>{t('What else besides position keys A’s draw?', '除了位置，还有什么进入 A 的抽取键？')}</text>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'seed=0 is valid · missing is different' : 'seed=0 is valid · missing seed is not seed=0', phone ? 'seed=0 合法 · 缺少 seed 不等于 0' : 'seed=0 合法 · 缺少 seed 不等于 seed=0')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'digest arithmetic from pinned source · no model run' : 'Digest recomputed from the pinned source algorithm · no model run', phone ? '按固定源码重算 digest · 未运行模型' : '按固定源码算法重算 digest · 未运行模型')}</text>
      {:else if cur.scene === 'row'}
        {#if phone}
          <text x="18" y="36" class="small">{t('physical row = tensor storage slot', '物理行 = tensor 存储槽')}</text>
          <text x="18" y="52" class="small">{t('sampling position = key coordinate, not that slot', '采样位置 = 键坐标，不是存储槽')}</text>
        {:else}
          <text x="30" y="56" class="small">{t('physical batch row = the tensor slot holding a request · not its sampling position', '物理 batch 行 = 保存请求的 tensor 槽位 · 不是它的采样位置')}</text>
          <text x="30" y="78" class="small">{t('two independent constructed runs · A’s seed, step, positions and scores stay attached to A', '两个独立构造运行 · A 的 seed、步骤、位置和分数始终跟随 A')}</text>
        {/if}

        {#each [0, 1] as run}
          {@const x = phone ? 18 : run === 0 ? 30 : 375}
          {@const y = phone ? run === 0 ? 78 : 228 : 110}
          {@const w = phone ? 264 : 315}
          <g data-row-run={run === 0 ? 'alone' : 'beside'}>
            <rect {x} {y} width={w} height={phone ? 140 : 210} rx="10" fill="var(--bg)" stroke="var(--line)" />
            <text x={x + 14} y={y + (phone ? 17 : 25)} class="small strong">{run === 0 ? t('RUN 1 · A AT ROW 0', '运行 1 · A 在行 0') : t('RUN 2 · A AT ROW 1', '运行 2 · A 在行 1')}</text>
            {#if run === 1}
              <rect x={x + 14} y={y + (phone ? 27 : 43)} width={w - 28} height={phone ? 22 : 34} rx="5" fill="var(--gen-soft)" stroke="var(--gen)" />
              <text x={x + 24} y={y + (phone ? 43 : 66)} class="code">row 0 · B · seed = {MOSS_DELAY_NEIGHBOR_SEED_BEFORE}</text>
            {/if}
            <rect x={x + 14} y={phone ? y + (run === 0 ? 27 : 53) : y + (run === 0 ? 43 : 85)} width={w - 28} height={phone ? 22 : 34} rx="5" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={x + 24} y={phone ? y + (run === 0 ? 43 : 69) : y + (run === 0 ? 66 : 108)} class="code">row {run} · A</text>
            <g opacity={rowSeedReady ? 1 : 0.12}>
              <text x={x + 24} y={phone ? y + (run === 0 ? 66 : 92) : y + (run === 0 ? 98 : 140)} class="code">seed={MOSS_DELAY_SAMPLING_SEED} · g={MOSS_DELAY_GENERATION_STEP}</text>
            </g>
            <g opacity={rowPositionsReady ? 1 : 0.12}>
              <text x={x + 24} y={phone ? y + (run === 0 ? 88 : 114) : y + (run === 0 ? 126 : 168)} class="code">positions={MOSS_DELAY_TEXT_POSITION}…{MOSS_DELAY_LAST_AUDIO_POSITION}</text>
            </g>
            <g opacity={rowScoresReady ? 1 : 0.12}>
              <text x={x + 24} y={phone ? y + (run === 0 ? 110 : 136) : y + (run === 0 ? 154 : 196)} class="code">scores=[{MOSS_DELAY_CONSTRUCTED_SCORES.join(',')}]</text>
            </g>
          </g>
        {/each}

        <g data-row-record opacity={rowRecordReady ? 1 : 0} style="transition: opacity 300ms">
          <text x={W / 2} y={phone ? 394 : 350} text-anchor="middle" class="result">A.physical_row: 0 → 1</text>
          <text x={W / 2} y={phone ? 418 : 378} text-anchor="middle" class="code">seed {MOSS_DELAY_SAMPLING_SEED} = {MOSS_DELAY_SAMPLING_SEED} · g {MOSS_DELAY_GENERATION_STEP} = {MOSS_DELAY_GENERATION_STEP}</text>
          <text x={W / 2} y={phone ? 442 : 404} text-anchor="middle" class="code">{t(phone ? `positions ${MOSS_DELAY_TEXT_POSITION}…${MOSS_DELAY_LAST_AUDIO_POSITION} unchanged · scores [0,0] unchanged` : `positions ${MOSS_DELAY_TEXT_POSITION}…${MOSS_DELAY_LAST_AUDIO_POSITION} = ${MOSS_DELAY_TEXT_POSITION}…${MOSS_DELAY_LAST_AUDIO_POSITION} · scores [0,0] = [0,0]`, phone ? `位置 ${MOSS_DELAY_TEXT_POSITION}…${MOSS_DELAY_LAST_AUDIO_POSITION} 不变 · 分数 [0,0] 不变` : `位置 ${MOSS_DELAY_TEXT_POSITION}…${MOSS_DELAY_LAST_AUDIO_POSITION} = ${MOSS_DELAY_TEXT_POSITION}…${MOSS_DELAY_LAST_AUDIO_POSITION} · 分数 [0,0] = [0,0]`)}</text>
          <text x={W / 2} y={phone ? 466 : 430} text-anchor="middle" class="small strong">{t('physical row is not in A’s key · B stays outside it', '物理行不在 A 的键里 · B 也在键外')}</text>
        </g>
        <text x={W / 2} y={phone ? 496 : 458} text-anchor="middle" class="result" opacity={rowQuestionReady ? 1 : 0}>{t('Which token does that key choose?', '这个键会选中哪个 token？')}</text>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'independent runs · not a move inside one batch' : 'Independent runs, not a request moving inside one live batch', phone ? '独立运行 · 不是同一 batch 内移动' : '独立运行，不是请求在同一个运行中 batch 内移动')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'fixed scores · not a forward-pass promise' : 'Fixed score inputs, not a promise about batched forward logits', phone ? '固定分数 · 不保证 batch 前向 logits' : '固定分数输入，不保证 batch 前向会产生相同 logits')}</text>
      {:else if cur.scene === 'choice'}
        {#if phone}
          <text x="18" y="36" class="small">{t('original ID = vocabulary ID, not local column', '原始 ID = 词表 ID，不是局部列号')}</text>
          <text x="18" y="52" class="small">{t('G = seeded Gumbel noise added to each score', 'G = 加到每个分数上的 seeded Gumbel 噪声')}</text>
        {:else}
          <text x="30" y="56" class="small">{t('original token ID = the vocabulary ID, not compact local column 0 or 1', '原始 token ID = 词表中的 ID，不是紧凑局部列 0 或 1')}</text>
          <text x="30" y="78" class="small">{t('G = seeded Gumbel noise · adjusted score = constructed score + G · choose the largest', 'G = seeded Gumbel 噪声 · 调整后分数 = 构造分数 + G · 选择最大者')}</text>
        {/if}

        {#each MOSS_DELAY_CANDIDATES as candidate, i}
          {@const x = phone ? 18 + i * 136 : 30 + i * 345}
          {@const y = phone ? 72 : 110}
          {@const w = phone ? 128 : 315}
          <g data-candidate={candidate.tokenId}>
            <rect {x} {y} width={w} height={phone ? 112 : 220} rx="9" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x={x + 10} y={y + (phone ? 15 : 25)} class="small strong">ID {candidate.tokenId} · {t(`local column ${candidate.column}`, `局部列 ${candidate.column}`)}</text>
            <text x={x + 10} y={y + (phone ? 33 : 55)} class="code">score = {candidate.score}</text>
            <g opacity={hashReady ? 1 : 0.1}>
              <text x={x + 10} y={y + (phone ? 51 : 90)} class="code">h = {candidate.hash}</text>
            </g>
            <g opacity={noiseReady ? 1 : 0.1}>
              <text x={x + 10} y={y + (phone ? 69 : 125)} class="code">u = {formatSample(candidate.uniform)}</text>
              <text x={x + 10} y={y + (phone ? 87 : 160)} class="code">G = {formatSample(candidate.gumbel)}</text>
            </g>
            <g opacity={choiceReady ? 1 : 0.1}>
              <text x={x + 10} y={y + (phone ? 105 : 200)} class="code">0 + G = {formatSample(candidate.adjusted)}</text>
            </g>
          </g>
        {/each}

        <g opacity={hashReady ? 1 : 0.12}>
          <text x={W / 2} y={phone ? 208 : 356} text-anchor="middle" class="code">{phone ? `h_t = MurmurHash(${MOSS_DELAY_SAMPLING_SEED},${MOSS_DELAY_TEXT_POSITION},t)` : `h_t = MurmurHash32(${MOSS_DELAY_SAMPLING_SEED}, ${MOSS_DELAY_TEXT_POSITION}, t), t ∈ {12,13}`}</text>
        </g>
        <g opacity={noiseReady ? 1 : 0.12}>
          <text x={W / 2} y={phone ? 230 : 380} text-anchor="middle" class="code">u = h / {MOSS_DELAY_UINT32_MAX} · G = −ln(−ln u)</text>
        </g>

        <g data-choice-alone>
          <rect x={phone ? 18 : 30} y={phone ? 252 : 412} width={phone ? 264 : 315} height={phone ? 40 : 76} rx="8" fill="var(--bg)" stroke="var(--accent)" />
          <text x={phone ? 30 : 48} y={phone ? 267 : 437} class="small strong">RUN 1 · A ALONE</text>
          <text x={phone ? 30 : 48} y={phone ? 283 : 474} class="result" opacity={choiceReady ? 1 : 0.1}>{t('A selects token', 'A 选中 token')} {choiceReady ? MOSS_DELAY_WINNER.tokenId : '?'}</text>
        </g>
        <g data-choice-beside>
          <rect x={phone ? 18 : 375} y={phone ? 300 : 412} width={phone ? 264 : 315} height={phone ? 52 : 76} rx="8" fill="var(--bg)" stroke="var(--accent)" />
          <text x={phone ? 30 : 393} y={phone ? 315 : 437} class="small strong">RUN 2 · B + A</text>
          <text x={phone ? 30 : 393} y={phone ? 333 : 455} class="code" fill="var(--gen)">B: seed {MOSS_DELAY_NEIGHBOR_SEED_BEFORE} → {neighborChanged ? MOSS_DELAY_NEIGHBOR_SEED_AFTER : MOSS_DELAY_NEIGHBOR_SEED_BEFORE}</text>
          <text x={phone ? 30 : 393} y={phone ? 347 : 474} class="result" opacity={choiceReady ? 1 : 0.1}>{t('A still selects token', 'A 仍选中 token')} {choiceReady ? MOSS_DELAY_WINNER.tokenId : '?'}</text>
        </g>
        <g opacity={choiceReady ? 1 : 0} style="transition: opacity 300ms">
          <text x={W / 2} y={phone ? 374 : 510} text-anchor="middle" class="code">{t(phone ? 'argmax → column 1 → original ID 13' : `argmax(${formatSample(MOSS_DELAY_CANDIDATES[0].adjusted)}, ${formatSample(MOSS_DELAY_CANDIDATES[1].adjusted)}) = local column 1 → original ID 13`, phone ? 'argmax → 局部列 1 → 原始 ID 13' : 'argmax 选择较大的调整后分数，映射回原始 ID 13')}</text>
          <text x={W / 2} y={phone ? 398 : 534} text-anchor="middle" class="small strong">{t('B’s seed changes 22 → 999 · A’s key and token stay fixed', 'B 的 seed 从 22 变为 999 · A 的键和 token 不变')}</text>
        </g>
        <text x={W / 2} y={phone ? 430 : 558} text-anchor="middle" class="result" opacity={choiceQuestionReady ? 1 : 0}>{t('How does graph replay preserve this choice?', 'graph replay 怎样保留这次选择？')}</text>
        <text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t(phone ? 'public test IDs 12,13 · uint32 clamps kept' : 'Public test candidate IDs 12 and 13 · uint32 endpoint clamps retained', phone ? '公开测试 ID 12、13 · 保留 uint32 边界 clamp' : '公开测试候选 ID 12、13 · 保留 uint32 边界 clamp')}</text>
        <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{t(phone ? 'standard-library arithmetic · no kernel run' : 'Standard-library arithmetic from the pinned algorithm · no kernel or model run', phone ? '按固定算法重算 · 未运行 kernel 或模型' : '按固定算法用标准库重算 · 未运行 kernel 或模型')}</text>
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
    :global(.viz > .controls .caption) { min-height: calc(1.05rem * var(--lh) * 4); }
  }
</style>
