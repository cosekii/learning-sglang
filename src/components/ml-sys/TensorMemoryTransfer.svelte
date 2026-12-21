<script lang="ts">
  import { onMount } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    TMA_ADDRESS_SPAN_BYTES, TMA_ADDRESS_SPAN_MIB_TEXT, TMA_BASE_ALIGNMENT_BYTES, TMA_BYTES_PER_VALUE,
    TMA_COMPLETE_TX_BYTES, TMA_COPY_INSTRUCTION_COUNT,
    TMA_DESCRIPTOR_BOX_DIM, TMA_DESCRIPTOR_BOX_START, TMA_DESCRIPTOR_GLOBAL_DIM,
    TMA_DESCRIPTOR_SECOND_BOX_START, TMA_DESCRIPTOR_SECOND_COLUMN_OFFSET, TMA_TENSOR_MAP_BYTES,
    TMA_GLOBAL_COLUMNS, TMA_GLOBAL_ROWS, TMA_PAYLOAD_BYTES, TMA_PAYLOAD_KIB,
    TMA_ROW_STRIDE_BYTES, TMA_SAMPLE_ROWS, TMA_SEGMENT_BYTES,
    TMA_SWIZZLE_BASE_OFFSET, TMA_SWIZZLE_BOUNDARY_PATTERN_ROW, TMA_SWIZZLE_BOUNDARY_QUOTIENT, TMA_SWIZZLE_BOUNDARY_ROW,
    TMA_SWIZZLE_BOUNDARY_SLOT, TMA_SWIZZLE_CHUNK_BYTES, TMA_SWIZZLE_DST_ALIGNMENT_BYTES,
    TMA_SWIZZLE_EXAMPLE_ROWS, TMA_SWIZZLE_LOGICAL_CHUNK,
    TMA_SWIZZLE_PATTERN_BYTES, TMA_SWIZZLE_PATTERN_COUNT, TMA_SWIZZLE_PATTERN_ROWS,
    TMA_SWIZZLE_SLOT_SEQUENCE, TMA_SWIZZLE_SLOTS_PER_ROW, TMA_SWIZZLE_UNSWIZZLED_SLOTS,
    TMA_TILE_COLUMNS, TMA_TILE_ROWS, TMA_UNSELECTED_GAP_BYTES,
  } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const fmt = (value: number) => value.toLocaleString('en-US');
  type Localized = { en: string; phoneEn: string; zh: string; phoneZh: string };
  const actions: Localized[] = [
    {
      en: 'A tile is a small number block; each number uses 2 bytes.',
      phoneEn: 'tile = number block · each number = 2 bytes',
      zh: 'tile 是一小块数；每个数占 2 bytes。',
      phoneZh: 'tile = 一小块数 · 每个数 = 2 bytes',
    },
    {
      en: 'Full A has 4,096 numbers per row; this tile uses only the first 64.',
      phoneEn: 'tile uses first 64 of 4,096 numbers per row',
      zh: '完整 A 每行有 4,096 个数，这个 tile 只选前 64 个。',
      phoneZh: '每行 4,096 个数，tile 只选前 64 个',
    },
    {
      en: 'Row 0 contributes 64 values: 64 × 2 B = 128 B.',
      phoneEn: 'row 0 = 64 × 2 B = 128 B',
      zh: '第 0 行有 64 个值：64 × 2 B = 128 B。',
      phoneZh: '第 0 行 = 64 × 2 B = 128 B',
    },
    {
      en: 'Row 1 starts 8,192 B later; the other columns fill the gap.',
      phoneEn: 'other columns leave an 8,064 B gap',
      zh: '第 1 行从 8,192 B 后开始，其他列填满间隔。',
      phoneZh: '其他列留下 8,064 B 间隔',
    },
    {
      en: 'Rows 2 through 127 repeat that pattern: 128 separate segments.',
      phoneEn: 'rows 2…127 repeat: 128 segments',
      zh: '第 2 到 127 行重复这个规则，共 128 段。',
      phoneZh: '第 2…127 行重复，共 128 段',
    },
    {
      en: 'Next: what saved rule finds every row’s starting address?',
      phoneEn: 'Next: what saved rule finds every row start?',
      zh: '下一步：哪份保存的规则能找到每行的起点？',
      phoneZh: '下一步：哪份保存的规则找到每行起点？',
    },
  ];
  const descriptorActions: Localized[] = [
    {
      en: 'Every row start repeats one rule. Save that rule once.',
      phoneEn: 'one repeated rule finds every row start',
      zh: '每行起点都重复同一条规则。把它保存一次。',
      phoneZh: '一条重复规则找到每行起点',
    },
    {
      en: 'Host code creates tensorMap; opaque means the program cannot inspect its fields.',
      phoneEn: 'opaque = program cannot inspect fields',
      zh: '主机程序创建 tensor map；不透明就是程序看不到内部字段。',
      phoneZh: '不透明 = 程序看不到内部字段',
    },
    {
      en: 'The first address and full shape locate the whole matrix.',
      phoneEn: 'first address + full shape locate A',
      zh: '首地址和完整形状定位整个矩阵。',
      phoneZh: '首地址 + 完整形状定位 A',
    },
    {
      en: 'The full-row jump is the byte distance between row starts.',
      phoneEn: 'full-row jump = distance between row starts',
      zh: '整行跨距是相邻行起点的字节距离。',
      phoneZh: '整行跨距 = 行起点距离',
    },
    {
      en: 'Tile shape selects 64 columns per row; the tile starts at (0, 0).',
      phoneEn: 'tile = 64 columns · tile start = (0, 0)',
      zh: 'tile shape 每行选 64 列，tile 从坐标 (0, 0) 开始。',
      phoneZh: 'tile = 64 列 · tile 起点 = (0, 0)',
    },
    {
      en: 'The same rule finds row 127. Next: what happens at another coordinate?',
      phoneEn: 'same rule finds row 127 · try another coordinate',
      zh: '同一规则找到第 127 行。下一步：换一个坐标会怎样？',
      phoneZh: '同一规则找到第 127 行 · 换坐标会怎样？',
    },
    {
      en: 'Coordinate (64, 0) starts row 0 at B+128 B. Next: what consumes the rule?',
      phoneEn: '(64,0) → B+128 B · who uses the rule?',
      zh: '坐标 (64, 0) 令起点变为 B+128 B。下一步：谁使用规则？',
      phoneZh: '(64,0) → B+128 B · 谁使用规则？',
    },
  ];
  const copyActions: Localized[] = [
    {
      en: 'The saved rule and tile start wait beside one copy instruction.',
      phoneEn: 'rule + start (0,0) wait beside one instruction',
      zh: '保存的规则和起点 (0,0) 等待一条拷贝指令。',
      phoneZh: '规则和起点 (0,0) 等待一条指令',
    },
    {
      en: 'The instruction reads the rule and (0,0), then starts the whole-tile copy.',
      phoneEn: 'one instruction starts the whole-tile copy',
      zh: '指令读取规则和 (0,0)，启动整个 tile 的拷贝。',
      phoneZh: '一条指令启动整个 tile 的拷贝',
    },
    {
      en: 'The tile packet follows that rule from global memory to small on-chip storage.',
      phoneEn: 'packet: global memory → small on-chip storage',
      zh: 'tile 小包按规则从大存储搬进芯片内的小存储。',
      phoneZh: '小包：大存储 → 芯片内小存储',
    },
    {
      en: 'All 128 separated row segments gather into one 16 KiB tile.',
      phoneEn: '128 separated rows → one 16 KiB tile',
      zh: '128 个分开的行段收进一个 16 KiB tile。',
      phoneZh: '128 个分开行段 → 一个 16 KiB tile',
    },
  ];
  const completionActions: Localized[] = [
    {
      en: 'TMA copies A0 while the program prepares B0, which does not depend on that copy.',
      phoneEn: 'TMA copies A0 · program prepares B0',
      zh: 'TMA 拷贝 A0 时，程序准备不依赖它的 B0。',
      phoneZh: 'TMA 拷贝 A0 · 程序准备 B0',
    },
    {
      en: 'B0 is ready and A0 is gathered; the calculation still waits for the arrival counter.',
      phoneEn: 'A0 gathered · B0 ready · calculation waits',
      zh: 'A0 已收拢，B0 已就绪；计算仍等到达计数。',
      phoneZh: 'A0 已收拢 · B0 已就绪 · 计算等待',
    },
    {
      en: 'mbarrier is the arrival counter; it reports all 16,384 B arrived.',
      phoneEn: 'mbarrier = arrival counter · 16,384 B arrived',
      zh: 'mbarrier 是到达计数器，报告 16,384 B 全部到达。',
      phoneZh: 'mbarrier = 到达计数器 · 16,384 B 到达',
    },
    {
      en: 'The finished wait lets C0 = A0 × B0 read A0.',
      phoneEn: 'wait finished → C0 reads A0',
      zh: '等待结束后，C0 = A0 × B0 才能读取 A0。',
      phoneZh: '等待结束 → C0 读取 A0',
    },
  ];
  const swizzleActions: Localized[] = [
    {
      en: 'A 128 B row splits into eight 16 B chunks. Each chunk keeps its logical number.',
      phoneEn: '128 B row = 8 chunks × 16 B',
      zh: '每个 128 B 行分成 8 个 16 B 小块，逻辑编号不变。',
      phoneZh: '128 B 行 = 8 小块 × 16 B',
    },
    {
      en: 'Eight readers request chunk 3 together; without swizzle, all reach slot 3 and queue.',
      phoneEn: '8 readers together → slot 3 → queue',
      zh: '8 个读取者同时取 3 号块；不做 swizzle 时都到 3 号槽排队。',
      phoneZh: '8 个读取者同时取 → 3 号槽 → 排队',
    },
    {
      en: 'XOR: different bits give 1, equal bits give 0. Slot = logical chunk XOR (row mod 8).',
      phoneEn: 'XOR: different = 1, same = 0',
      zh: 'XOR：不同位得 1，相同位得 0。槽号 = 逻辑块号 XOR（行号 mod 8）。',
      phoneZh: 'XOR：不同 = 1，相同 = 0',
    },
    {
      en: 'Ch. 47 Step 4 WGMMA: new B tile · separate descriptor · same 128 B mode.',
      phoneEn: 'Ch. 47: new B tile · separate WGMMA 128 B rule',
      zh: '第 47 章第 4 步 WGMMA：新 B tile · 另一份 descriptor · 同样 128 B 模式。',
      phoneZh: '第 47 章：新 B tile · WGMMA 另一份 128 B 规则',
    },
  ];
  const steps = [{
    caption: `C0 needs A0 (Ch. 45 Step 4); a larger A0 shows the addressing problem.`,
    captionZh: `C0 需要 A0（Ch. 45 Step 4）；用大 A0 看清寻址。`,
    actions, desktopH: 610, phoneH: 368,
  }, {
    caption: `Host code creates the tensor map; coordinates choose the tile.`,
    captionZh: `主机程序创建 tensor map，坐标选择 tile。`,
    actions: descriptorActions, desktopH: 740, phoneH: 368,
  }, {
    caption: `One TMA instruction gathers the separated tile into small on-chip storage.`,
    captionZh: `一条 TMA 指令把分开的 tile 收进芯片内的小存储。`,
    actions: copyActions, desktopH: 620, phoneH: 368,
  }, {
    caption: `An asynchronous copy finishes before the later calculation reads.`,
    captionZh: `异步拷贝完成后，后续计算才能读取 tile。`,
    actions: completionActions, desktopH: 560, phoneH: 368,
  }, {
    caption: `TMA's 128 B swizzle mode moves 16 B chunks to new slots within each row. Chapter 47 Step 4 applies that rule to a new B tile.`,
    captionZh: `TMA 的 128 B swizzle 模式把每行的 16 B 小块移到新槽位。第 47 章第 4 步把同一规则用于新 B tile。`,
    actions: swizzleActions, desktopH: 620, phoneH: 368,
  }];

  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= steps.length) step = q - 1;
  });
  let phone = $state(false);
  let reduceMotion = $state(false);
  onMount(() => {
    const query = window.matchMedia('(max-width: 600px)');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => (phone = query.matches);
    const updateMotion = () => (reduceMotion = motion.matches);
    update(); updateMotion();
    query.addEventListener('change', update);
    motion.addEventListener('change', updateMotion);
    return () => { query.removeEventListener('change', update); motion.removeEventListener('change', updateMotion); };
  });

  const PHASE_MS = 1700, REST_MS = 6000;
  const cur = $derived(steps[step]);
  const FINAL_PHASE = $derived(cur.actions.length - 1);
  const caption = $derived(cur.caption);
  const captionZh = $derived(cur.captionZh);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  let phase = $state(0);
  $effect(() => {
    const count = cur.actions.length;
    phase = 0;
    if (reduceMotion) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      timers.length = 0;
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = count * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
    };
    run();
    return () => timers.forEach(clearTimeout);
  });

  const current = $derived(cur.actions[Math.min(phase, FINAL_PHASE)]);
  const actionText = $derived(phone ? t(current.phoneEn, current.phoneZh) : t(current.en, current.zh));
  const tileState = $derived(phase === 0 ? 'current' : 'located');
  const matrixState = $derived(phase === 0 ? 'waiting' : phase === 1 ? 'current' : 'located');
  function revealPhase(row: number) {
    return row === 0 ? 2 : row === 1 ? 3 : 4;
  }
  function rowState(row: number) {
    if (phase < revealPhase(row)) return 'hidden';
    return phase === revealPhase(row) && row !== TMA_TILE_ROWS - 1 ? 'current' : 'located';
  }
  function desktopRowY(row: number) {
    return row === 0 ? 208 : row === 1 ? 258 : row === 2 ? 308 : 414;
  }
  function phoneRowY(row: number) {
    return row === 0 ? 198 : row === 1 ? 216 : row === 2 ? 234 : 264;
  }
  function descriptorState(kind: 'pattern' | 'origin' | 'stride' | 'box' | 'rule') {
    const target = { pattern: 0, origin: 2, stride: 3, box: 4, rule: 5 }[kind];
    if (kind !== 'pattern' && phase < target) return 'hidden';
    return phase === target ? 'current' : 'located';
  }
  const hostTensorMapState = $derived(phase < 1 ? 'hidden' : phase === 1 ? 'current' : 'created');
  const secondCoordinateState = $derived(phase < 6 ? 'hidden' : 'current');
  const savedRuleState = $derived(phase === 0 ? 'current' : 'located');
  const copyInstructionState = $derived(phase === 0 ? 'waiting' : phase === 1 ? 'current' : 'issued');
  const copyPacketState = $derived(phase < 2 ? 'source' : phase === 2 ? 'current' : 'gathered');
  const smemTileState = $derived(step === 3
    ? phase === 0 ? 'waiting' : phase === 1 ? 'current' : 'gathered'
    : phase < 3 ? 'waiting' : 'current');
  const asyncCopyState = $derived(phase === 0 ? 'current' : phase === 1 ? 'copying' : 'complete');
  const doneSignalState = $derived(phase < 2 ? 'waiting' : phase === 2 ? 'current' : 'reported');
  const readerState = $derived(phase < 3 ? 'waiting' : 'current');
  const independentWorkState = $derived(phase === 0 ? 'preparing' : 'ready');
  const rowChunkState = $derived(phase === 0 ? 'current' : 'split');
  const unswizzledState = $derived(phase === 1 ? 'current' : 'located');
  const swizzleState = $derived(phase < 2 ? 'waiting' : phase === 2 ? 'current' : 'located');
  const visibleSwizzleSlots = $derived(phase >= 2 ? TMA_SWIZZLE_SLOT_SEQUENCE : TMA_SWIZZLE_UNSWIZZLED_SLOTS);
  function swizzleEquation(row: number, slot: number) {
    const examples: Record<number, string> = {
      1: `011 XOR 001 = 010 = slot ${slot}`,
      4: `011 XOR 100 = 111 = slot ${slot}`,
      7: `011 XOR 111 = 100 = slot ${slot}`,
    };
    return examples[row] ?? `3 XOR ${row} = slot ${slot}`;
  }
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={FINAL_PHASE}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? captionZh : caption}>

      {#if step === 0 && !phone}
        <text x="20" y="32" class="title">{t('C0 = A0 × B0 · the matrix calculation needs A0', 'C0 = A0 × B0 · 矩阵计算需要 A0')}</text>
        <text x="20" y="56" class="label">{t('new larger A0 · tile = a small number block · each number = 2 bytes', '新的大 A0 · tile = 一小块数 · 每个数 = 2 bytes')}</text>
        <text x="20" y="82" class="action">{actionText}</text>

        <rect x="20" y="106" width="250" height="350" rx="12" fill="var(--panel)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 2.5 : 1} />
        <g data-mech="tile-shape" data-state={tileState} data-values={`${TMA_TILE_ROWS}x${TMA_TILE_COLUMNS}`}>
          <text x="36" y="132" class="boxtitle">{t('NEW LARGER A0 · LOGICAL TILE', '新的大 A0 · 逻辑 tile')}</text>
          <text x="36" y="156" class="mono">{TMA_TILE_ROWS} {t('rows, numbered 0…127', '行，编号 0…127')}</text>
          <rect x="48" y="180" width="194" height="164" rx="8" fill="var(--bg)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 2.5 : 1} />
          <text x="145" y="218" class="total" text-anchor="middle">{TMA_TILE_ROWS} × {TMA_TILE_COLUMNS}</text>
          <text x="145" y="242" class="tag" text-anchor="middle">{t('2-byte numbers', '每个数 2 bytes')}</text>
          <line x1="60" y1="262" x2="230" y2="262" stroke="var(--line)" />
          <line x1="60" y1="288" x2="230" y2="288" stroke="var(--line)" />
          <line x1="60" y1="314" x2="230" y2="314" stroke="var(--line)" />
          <text x="64" y="280" class="tiny">{t('row 0', '行 0')}</text>
          <text x="64" y="306" class="tiny">{t('row 1', '行 1')}</text>
          <text x="64" y="334" class="tiny">… {t('row 127', '行 127')}</text>
          <text x="145" y="374" class="mono" text-anchor="middle">{TMA_TILE_COLUMNS} {t('values in every row', '个值 · 每一行')}</text>
          <text x="145" y="394" class="small" text-anchor="middle">{t('only the first 64 columns', '每个完整行')}</text>
          <text x="145" y="416" class="small" text-anchor="middle">{t('of each full row', '只选前 64 列')}</text>
        </g>

        <rect x="290" y="106" width="410" height="350" rx="12" fill="var(--panel)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2.5 : 1} />
        <text x="306" y="132" class="boxtitle">{t('GLOBAL MEMORY = LARGE STORAGE', 'GLOBAL MEMORY = 大存储')}</text>
        <text x="306" y="154" class="small">{t('store one full row, then the next', '存完一整行，再存下一行')}</text>
        <g data-mech="matrix-shape" data-state={matrixState} data-values={`${TMA_GLOBAL_ROWS}x${TMA_GLOBAL_COLUMNS}`}>
          <text x="306" y="176" class="mono">{phase >= 1 ? t(`A: ${TMA_GLOBAL_ROWS} × ${fmt(TMA_GLOBAL_COLUMNS)} · start = first number’s address`, `A：${TMA_GLOBAL_ROWS} × ${fmt(TMA_GLOBAL_COLUMNS)} · start = 第一个数的地址`) : t('full A lives here', '完整 A 存在这里')}</text>
        </g>
        {#each TMA_SAMPLE_ROWS as item}
          {@const state = rowState(item.row)}
          {@const y = desktopRowY(item.row)}
          <g data-mech="segment" data-id={`row-${item.row}`} data-state={state} data-values={item.offset}>
            {#if state !== 'hidden'}
              <text x="306" y={y} class="mono">{t('row', '行')} {item.row}</text>
              <rect x="360" y={y - 15} width="160" height="20" rx="4" fill={state === 'current' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={state === 'current' ? 'var(--accent)' : 'var(--line)'} stroke-width={state === 'current' ? 2.5 : 1} />
              <text x="440" y={y + 4} class="mono" text-anchor="middle">{TMA_SEGMENT_BYTES} B</text>
              <text x="536" y={y + 4} class="mono">{t('start', '起点')} +{fmt(item.offset)} B</text>
            {/if}
          </g>
        {/each}
        {#if phase >= 3}
          <text x="360" y="234" class="tiny">{t(`unselected columns: ${fmt(TMA_ROW_STRIDE_BYTES)} − ${TMA_SEGMENT_BYTES} = ${fmt(TMA_UNSELECTED_GAP_BYTES)} B`, `未选列：${fmt(TMA_ROW_STRIDE_BYTES)} − ${TMA_SEGMENT_BYTES} = ${fmt(TMA_UNSELECTED_GAP_BYTES)} B`)}</text>
        {/if}
        {#if phase >= 4}
          <text x="360" y="284" class="tiny">{t(`next row = previous start + ${fmt(TMA_ROW_STRIDE_BYTES)} B`, `下一行 = 上一行起点 + ${fmt(TMA_ROW_STRIDE_BYTES)} B`)}</text>
          <text x="360" y="362" class="mono">⋮ {t('rows 3…126 = 124 more segments', '第 3…126 行 = 另外 124 段')}</text>
        {/if}
        <g data-mech="blue-key">
          <rect x="306" y="432" width="12" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="326" y="443" class="legend">{t('blue = the part being calculated now', '蓝色 = 现在正在算的部分')}</text>
        </g>

        {#if phase >= 2}
          <text x="20" y="482" class="mono">{t('row segment', '行段')} = {TMA_TILE_COLUMNS} × {TMA_BYTES_PER_VALUE} B = {TMA_SEGMENT_BYTES} B</text>
        {/if}
        {#if phase >= 3}
          <text x="20" y="503" class="mono">{t('row-start distance = next start − this start', '行起点距离 = 下一行起点 − 这一行起点')} = {fmt(TMA_GLOBAL_COLUMNS)} × {TMA_BYTES_PER_VALUE} B = {fmt(TMA_ROW_STRIDE_BYTES)} B</text>
        {/if}
        {#if phase === FINAL_PHASE}
          <g data-mech="tile-account" data-state="located" data-values={TMA_PAYLOAD_BYTES}>
            <text x="20" y="524" class="mono">{t('tile bytes = selected numbers only', 'tile 字节 = 只数选中的数')} = {TMA_TILE_ROWS} × {TMA_SEGMENT_BYTES} B = {fmt(TMA_PAYLOAD_BYTES)} B = {TMA_PAYLOAD_KIB} KiB</text>
          </g>
          <text x="20" y="545" class="mono">{t('first selected byte through last, gaps included', '第一个选中字节到最后一个，包含间隔')}</text>
          <g data-mech="span-account" data-state="current" data-values={TMA_ADDRESS_SPAN_BYTES}>
            <text x="20" y="566" class="mono" style="fill:var(--accent)">= {TMA_TILE_ROWS - 1} × {fmt(TMA_ROW_STRIDE_BYTES)} + {TMA_SEGMENT_BYTES} = {fmt(TMA_ADDRESS_SPAN_BYTES)} B ≈ {TMA_ADDRESS_SPAN_MIB_TEXT} MiB</text>
          </g>
        {/if}
        <text x="360" y={H - 26} class="footnote" text-anchor="middle">{t('KiB = 1,024 B · MiB = 1,048,576 B', 'KiB = 1,024 B · MiB = 1,048,576 B')}</text>
        <text x="360" y={H - 10} class="footnote" text-anchor="middle">{t('new constructed example · full A · logical addresses · no hardware ran', '新构造例 · 完整 A · 逻辑地址 · 未运行硬件')}</text>
      {:else if step === 0}
        <text x="8" y="24" class="title">{t('C0 = A0 × B0 needs A0', 'C0 = A0 × B0 需要 A0')}</text>
        <text x="8" y="44" class="label">{t('new larger A0 · 128 × 64 tile · 2 B each', '新的大 A0 · 128 × 64 tile · 每个 2 B')}</text>
        <text x="8" y="64" class="action">{actionText}</text>

        <rect x="6" y="76" width="288" height="50" rx="8" fill="var(--panel)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 2 : 1} />
        <g data-mech="tile-shape" data-state={tileState} data-values={`${TMA_TILE_ROWS}x${TMA_TILE_COLUMNS}`}>
          <text x="14" y="93" class="boxtitle">{t('NEW A0 · LOGICAL TILE', '新 A0 · 逻辑 tile')} · {TMA_TILE_ROWS} × {TMA_TILE_COLUMNS}</text>
          <text x="14" y="115" class="mono">{phase >= 2 ? t(`rows 0…127 · ${TMA_TILE_COLUMNS}×${TMA_BYTES_PER_VALUE} B=${TMA_SEGMENT_BYTES} B`, `行 0…127 · ${TMA_TILE_COLUMNS}×${TMA_BYTES_PER_VALUE} B=${TMA_SEGMENT_BYTES} B`) : t(`${TMA_TILE_ROWS} rows, numbered 0…127`, `${TMA_TILE_ROWS} 行，编号 0…127`)}</text>
        </g>
        <g data-mech="blue-key">
          <rect x="206" y="106" width="8" height="8" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="219" y="115" class="tiny">{t('blue = now', '蓝色 = 当前')}</text>
        </g>

        <rect x="6" y="134" width="288" height="134" rx="8" fill="var(--panel)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2 : 1} />
        <text x="14" y="151" class="boxtitle">{t('GLOBAL MEMORY = CALCULATING CHIP’S STORAGE', 'GLOBAL MEMORY = 计算芯片的存储')}</text>
        <text x="14" y="167" class="tiny">{t('store one full row, then the next', '存完一整行，再存下一行')}</text>
        <g data-mech="matrix-shape" data-state={matrixState} data-values={`${TMA_GLOBAL_ROWS}x${TMA_GLOBAL_COLUMNS}`}>
          {#if phase >= 1}
            <text x="14" y="181" class="tiny">A {TMA_GLOBAL_ROWS}×{fmt(TMA_GLOBAL_COLUMNS)} · {t('start = first number’s address', 'start = 第一个数的地址')}</text>
          {/if}
        </g>
        {#each TMA_SAMPLE_ROWS as item}
          {@const state = rowState(item.row)}
          {@const y = phoneRowY(item.row)}
          <g data-mech="segment" data-id={`row-${item.row}`} data-state={state} data-values={item.offset}>
            {#if state !== 'hidden'}
              <text x="14" y={y} class="mono">r{item.row}</text>
              <text x="42" y={y} class="mono">{t('start', '起点')} +{fmt(item.offset)} B</text>
              <rect x="174" y={y - 11} width="104" height="14" rx="3" fill={state === 'current' ? 'var(--accent-soft)' : 'var(--bg)'} stroke={state === 'current' ? 'var(--accent)' : 'var(--line)'} stroke-width={state === 'current' ? 2 : 1} />
              <text x="226" y={y} class="mono" text-anchor="middle">{TMA_SEGMENT_BYTES} B</text>
            {/if}
          </g>
        {/each}
        {#if phase >= 4}
          <text x="82" y="250" class="tiny">⋮ r3…r126 = 124 {t('more', '更多段')}</text>
        {/if}

        {#if phase >= 2}
          <text x="8" y="278" class="mono">{t('row', '行')} = {TMA_TILE_COLUMNS} × {TMA_BYTES_PER_VALUE} B = {TMA_SEGMENT_BYTES} B</text>
        {/if}
        {#if phase >= 3}
          <text x="8" y="290" class="mono">{t('next start − this start', '下一起点 − 这一起点')} = {fmt(TMA_GLOBAL_COLUMNS)} × {TMA_BYTES_PER_VALUE} B = {fmt(TMA_ROW_STRIDE_BYTES)} B</text>
          <text x="8" y="302" class="mono">{t('other columns', '其他列')} = {fmt(TMA_ROW_STRIDE_BYTES)} − {TMA_SEGMENT_BYTES} = {fmt(TMA_UNSELECTED_GAP_BYTES)} B</text>
        {/if}
        {#if phase === FINAL_PHASE}
          <g data-mech="tile-account" data-state="located" data-values={TMA_PAYLOAD_BYTES}>
            <text x="8" y="314" class="mono">{t('tile bytes', 'tile 字节')} = {TMA_TILE_ROWS} × {TMA_SEGMENT_BYTES} B = {fmt(TMA_PAYLOAD_BYTES)} B = {TMA_PAYLOAD_KIB} KiB</text>
          </g>
          <g data-mech="span-account" data-state="current" data-values={TMA_ADDRESS_SPAN_BYTES}>
            <text x="8" y="326" class="mono" style="fill:var(--accent)">{t('first→last+gaps', '首→尾（含间隔）')} = {TMA_TILE_ROWS - 1}×{fmt(TMA_ROW_STRIDE_BYTES)}+{TMA_SEGMENT_BYTES} ≈ {TMA_ADDRESS_SPAN_MIB_TEXT} MiB</text>
          </g>
        {/if}
        <text x="150" y={H - 26} class="footnote" text-anchor="middle">{t('KiB = 1,024 B · MiB = 1,048,576 B', 'KiB = 1,024 B · MiB = 1,048,576 B')}</text>
        <text x="150" y={H - 10} class="footnote" text-anchor="middle">{t('new constructed example · full A · logical addresses', '新构造例 · 完整 A · 逻辑地址')}</text>
      {/if}

      {#if step === 1 && !phone}
        <text x="20" y="32" class="title">{t('One saved rule finds every row start', '一条保存的规则找到每行起点')}</text>
        <text x="20" y="56" class="label">{t('descriptor = a saved addressing rule', 'descriptor = 保存的寻址规则')}</text>
        <text x="20" y="82" class="action">{actionText}</text>

        <rect x="20" y="106" width="300" height="340" rx="12" fill="var(--panel)" stroke="var(--line)" />
        <text x="36" y="132" class="boxtitle">{t('DESCRIPTOR = SAVED RULE', 'DESCRIPTOR = 保存的规则')}</text>
        <text x="36" y="154" class="small">{t('simplified teaching view of a tensor map', 'tensor map 的简化教学视图')}</text>
        <g class:current-field={hostTensorMapState === 'current'} data-mech="host-tensor-map" data-state={hostTensorMapState} data-values={`cuTensorMapEncodeTiled|${TMA_TENSOR_MAP_BYTES}`}>
          {#if hostTensorMapState !== 'hidden'}
            <text x="36" y="178" class="tiny">{t('HOST PROGRAM = CPU CODE', 'HOST PROGRAM = CPU 程序')}</text>
            <text x="36" y="200" class="tiny">cuTensorMapEncodeTiled</text>
            <text x="36" y="222" class="tiny">→ tensorMap · {TMA_TENSOR_MAP_BYTES} B · {t('fields hidden', '内部字段不可见')}</text>
          {/if}
        </g>
        {@const origin = descriptorState('origin')}
        <g class:current-field={origin === 'current'} data-mech="descriptor-origin" data-state={origin} data-values={TMA_DESCRIPTOR_GLOBAL_DIM.join('x')}>
          {#if origin !== 'hidden'}
            <text x="36" y="252" class="mono">B = {t('first address of A[0,0]', 'A[0,0] 的首地址')}</text>
            <text x="36" y="276" class="mono">globalDim = {'{4,096, 128}'}</text>
            <text x="36" y="300" class="tiny">{t('columns, rows · elements', '列，行 · 元素')}</text>
          {/if}
        </g>
        {@const stride = descriptorState('stride')}
        <g class:current-field={stride === 'current'} data-mech="descriptor-stride" data-state={stride} data-values={TMA_ROW_STRIDE_BYTES}>
          {#if stride !== 'hidden'}
            <text x="36" y="326" class="mono">globalStrides = {'{8,192 B}'}</text>
            <text x="36" y="350" class="mono">= {fmt(TMA_GLOBAL_COLUMNS)} × {TMA_BYTES_PER_VALUE} B</text>
            <text x="36" y="374" class="tiny">{t('full-row jump · not the 8,064 B gap', '整行跨距 · 不是 8,064 B 间隔')}</text>
          {/if}
        </g>
        {@const box = descriptorState('box')}
        <g class:current-field={box === 'current'} data-mech="descriptor-box" data-state={box} data-values={TMA_DESCRIPTOR_BOX_DIM.join('x')}>
          {#if box !== 'hidden'}
            <text x="36" y="400" class="mono">boxDim = {'{64, 128}'}</text>
            <text x="36" y="424" class="tiny">{t('columns, rows · elements', '列，行 · 元素')}</text>
          {/if}
        </g>
        <g data-mech="box-start" data-state={box === 'hidden' ? 'hidden' : 'located'} data-values={TMA_DESCRIPTOR_BOX_START.join(',')}>
          {#if box !== 'hidden'}
            <rect x="20" y="456" width="300" height="50" rx="10" fill="var(--panel)" stroke="var(--line)" />
            <text x="36" y="477" class="small strong">{t('TILE START · separate input', 'TILE START · 独立输入')}</text>
            <text x="36" y="497" class="mono">({t('column', '列')} 0, {t('row', '行')} 0)</text>
          {/if}
        </g>

        <rect x="340" y="106" width="360" height="390" rx="12" fill="var(--panel)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 2.5 : 1} />
        <g data-mech="address-pattern" data-state={descriptorState('pattern')} data-values={TMA_TILE_ROWS}>
          <text x="356" y="132" class="boxtitle">{t('GLOBAL MEMORY = LARGE STORAGE', 'GLOBAL MEMORY = 大存储')}</text>
          <text x="356" y="154" class="small">{t('same full A and row segments as Step 1', '与第 1 步相同的完整 A 和行段')}</text>
          <text x="356" y="176" class="mono">A: 128 × {fmt(TMA_GLOBAL_COLUMNS)}</text>
          {#each TMA_SAMPLE_ROWS as item}
            {@const y = desktopRowY(item.row)}
            <g data-mech="segment" data-id={`row-${item.row}`} data-state="located" data-values={item.offset}>
              <text x="356" y={y} class="mono">{t('row', '行')} {item.row}</text>
              <rect x="404" y={y - 15} width="100" height="20" rx="4" fill="var(--bg)" stroke="var(--line)" />
              <text x="454" y={y + 4} class="mono" text-anchor="middle">{TMA_SEGMENT_BYTES} B</text>
              <text x="516" y={y + 4} class="mono">{t('start', '起点')} +{fmt(item.offset)} B</text>
            </g>
          {/each}
          <text x="404" y="234" class="tiny">{t(`unselected gap = ${fmt(TMA_ROW_STRIDE_BYTES)} − ${TMA_SEGMENT_BYTES} = ${fmt(TMA_UNSELECTED_GAP_BYTES)} B`, `未选间隔 = ${fmt(TMA_ROW_STRIDE_BYTES)} − ${TMA_SEGMENT_BYTES} = ${fmt(TMA_UNSELECTED_GAP_BYTES)} B`)}</text>
          <text x="404" y="284" class="tiny">{t(`next row = previous start + ${fmt(TMA_ROW_STRIDE_BYTES)} B`, `下一行 = 上一行起点 + ${fmt(TMA_ROW_STRIDE_BYTES)} B`)}</text>
          <text x="404" y="362" class="mono">⋮ {t('rows 3…126 = 124 more segments', '第 3…126 行 = 另外 124 段')}</text>
        </g>
        <g data-mech="blue-key">
          <rect x="356" y="432" width="12" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="376" y="443" class="legend">{t('blue = the field being used now', '蓝色 = 现在使用的字段')}</text>
        </g>

        {@const rule = descriptorState('rule')}
        <g class:current-field={rule === 'current'} data-mech="address-rule" data-state={rule} data-values={TMA_SAMPLE_ROWS.map((item) => item.offset).join(',')}>
          {#if rule !== 'hidden'}
            <text x="20" y="516" class="small">{t('address(c,r) = byte address at column c, row r · row start(r) = address(0,r)', 'address(c,r) = 第 r 行第 c 列的字节地址 · row start(r) = address(0,r)')}</text>
            <text x="20" y="542" class="mono">address(c,r) = {t('first address', '首地址')} + c × {TMA_BYTES_PER_VALUE} B + r × {fmt(TMA_ROW_STRIDE_BYTES)} B</text>
            <text x="20" y="568" class="mono">row start(r) = {t('first address', '首地址')} + r × {fmt(TMA_ROW_STRIDE_BYTES)} B</text>
            <text x="20" y="594" class="mono">r = 0, 1, 2, 127 → 0, {fmt(TMA_SAMPLE_ROWS[1].offset)}, {fmt(TMA_SAMPLE_ROWS[2].offset)}, {fmt(TMA_SAMPLE_ROWS[3].offset)} B</text>
          {/if}
        </g>
        <g class:current-field={secondCoordinateState === 'current'} data-mech="second-coordinate" data-state={secondCoordinateState} data-values={`${TMA_DESCRIPTOR_SECOND_BOX_START.join(',')}|${TMA_DESCRIPTOR_SECOND_COLUMN_OFFSET}`}>
          {#if secondCoordinateState !== 'hidden'}
            <rect x="20" y="610" width="680" height="80" rx="10" fill="var(--panel)" stroke="var(--accent)" />
            <text x="36" y="632" class="tiny strong">{t('SAME tensorMap · SECOND tensorCoords', '同一 tensorMap · 第二个 tensorCoords')}</text>
            <text x="36" y="656" class="mono">{`{${TMA_DESCRIPTOR_SECOND_BOX_START.join(', ')}}`} → {t('columns 64–127', '第 64–127 列')}</text>
            <text x="36" y="678" class="mono">row 0 = B + {TMA_DESCRIPTOR_SECOND_BOX_START[0]} × {TMA_BYTES_PER_VALUE} B = B + {TMA_DESCRIPTOR_SECOND_COLUMN_OFFSET} B</text>
          {/if}
        </g>
        <text x="360" y={H - 32} class="footnote" text-anchor="middle">{t(`simplified fields · first address must be a multiple of ${TMA_BASE_ALIGNMENT_BYTES} B`, `简化字段 · 首地址必须是 ${TMA_BASE_ALIGNMENT_BYTES} B 的整数倍`)}</text>
        <text x="360" y={H - 10} class="footnote" text-anchor="middle">{t('constructed lifecycle · no descriptor encoded · no copy or GPU ran', '构造流程 · 未真正编码 descriptor · 未发起拷贝或运行 GPU')}</text>
      {:else if step === 1}
        <text x="8" y="24" class="title">{t('One saved address rule', '一条保存的寻址规则')}</text>
        <text x="8" y="44" class="label">{t('descriptor = saved addressing rule', 'descriptor = 保存的寻址规则')}</text>
        <text x="8" y="64" class="action">{actionText}</text>
        <g data-mech="blue-key">
          <rect x="238" y="16" width="8" height="8" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="251" y="23" class="tiny">{t('blue = now', '蓝色 = 当前')}</text>
        </g>

        <rect x="6" y="76" width="288" height="196" rx="8" fill="var(--panel)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
        <text x="14" y="93" class="boxtitle">{t('DESCRIPTOR → tensorMap', 'DESCRIPTOR → tensorMap')}</text>
        <g class:current-field={hostTensorMapState === 'current'} data-mech="host-tensor-map" data-state={hostTensorMapState} data-values={`cuTensorMapEncodeTiled|${TMA_TENSOR_MAP_BYTES}`}>
          {#if hostTensorMapState !== 'hidden'}
            <text x="14" y="111" class="tiny">{t('HOST = CPU code', 'HOST = CPU 程序')}</text>
            <text x="14" y="129" class="tiny">cuTensorMapEncodeTiled → tensorMap · {TMA_TENSOR_MAP_BYTES} B</text>
          {/if}
        </g>
        {@const origin = descriptorState('origin')}
        <g class:current-field={origin === 'current'} data-mech="descriptor-origin" data-state={origin} data-values={TMA_DESCRIPTOR_GLOBAL_DIM.join('x')}>
          {#if origin !== 'hidden'}
            <text x="14" y="147" class="tiny">B = {t('first address', '首地址')} A[0,0]</text>
            <text x="14" y="165" class="mono">globalDim {'{4,096,128}'}</text>
          {/if}
        </g>
        {@const stride = descriptorState('stride')}
        <g class:current-field={stride === 'current'} data-mech="descriptor-stride" data-state={stride} data-values={TMA_ROW_STRIDE_BYTES}>
          {#if stride !== 'hidden'}
            <text x="14" y="183" class="mono">globalStrides {'{8,192 B}'}</text>
          {/if}
        </g>
        {@const box = descriptorState('box')}
        <g class:current-field={box === 'current'} data-mech="descriptor-box" data-state={box} data-values={TMA_DESCRIPTOR_BOX_DIM.join('x')}>
          {#if box !== 'hidden'}
            <text x="14" y="201" class="mono">boxDim {'{64,128}'}</text>
          {/if}
        </g>
        <g data-mech="box-start" data-state={box === 'hidden' ? 'hidden' : 'located'} data-values={TMA_DESCRIPTOR_BOX_START.join(',')}>
          {#if box !== 'hidden'}
            <text x="14" y="219" class="tiny">tensorCoords {'{0,0}'} · {t('separate', '独立')}</text>
          {/if}
        </g>
        {@const rule = descriptorState('rule')}
        <g class:current-field={rule === 'current'} data-mech="address-rule" data-state={rule} data-values={TMA_SAMPLE_ROWS.map((item) => item.offset).join(',')}>
          {#if rule !== 'hidden'}
            <text x="14" y="237" class="tiny">address(0,r) = B + r × {fmt(TMA_ROW_STRIDE_BYTES)} B</text>
          {/if}
        </g>
        <g class:current-field={secondCoordinateState === 'current'} data-mech="second-coordinate" data-state={secondCoordinateState} data-values={`${TMA_DESCRIPTOR_SECOND_BOX_START.join(',')}|${TMA_DESCRIPTOR_SECOND_COLUMN_OFFSET}`}>
          {#if secondCoordinateState !== 'hidden'}
            <text x="14" y="255" class="tiny">{'{64,0}'} → B + {TMA_DESCRIPTOR_SECOND_COLUMN_OFFSET} B · {t('columns 64–127', '第 64–127 列')}</text>
          {/if}
        </g>

        <rect x="6" y="280" width="288" height="58" rx="8" fill="var(--panel)" stroke="var(--line)" />
        <g data-mech="address-pattern" data-state={descriptorState('pattern')} data-values={TMA_TILE_ROWS}>
          <text x="14" y="297" class="tiny">A 128×{fmt(TMA_GLOBAL_COLUMNS)} · {TMA_SEGMENT_BYTES} B/{t('row', '行')}</text>
          {#each TMA_SAMPLE_ROWS as item, i}
            {@const x = i % 2 === 0 ? 14 : 162}
            {@const y = i < 2 ? 314 : 331}
            <g data-mech="segment" data-id={`row-${item.row}`} data-state="located" data-values={item.offset}>
              <text {x} {y} class="tiny">r{item.row} +{fmt(item.offset)} B · {TMA_SEGMENT_BYTES} B</text>
            </g>
          {/each}
        </g>
        <text x="150" y={H - 10} class="footnote" text-anchor="middle">{t(`constructed lifecycle · B = multiple of ${TMA_BASE_ALIGNMENT_BYTES} B · no GPU ran`, `构造流程 · B = ${TMA_BASE_ALIGNMENT_BYTES} B 的整数倍 · 未运行 GPU`)}</text>
      {/if}

      {#if step === 2 && !phone}
        <text x="20" y="32" class="title">{t('One instruction gathers the whole tile', '一条指令收拢整个 tile')}</text>
        <text x="20" y="56" class="label">{t('TMA = hardware that copies a whole tile by following a saved rule', 'TMA = 按保存的规则拷贝整个 tile 的硬件')}</text>
        <text x="20" y="82" class="action">{actionText}</text>

        <rect x="20" y="106" width="220" height="330" rx="12" fill="var(--panel)" stroke="var(--line)" />
        <text x="36" y="132" class="boxtitle">{t('GLOBAL MEMORY', 'GLOBAL MEMORY')}</text>
        <text x="36" y="154" class="small">{t('128 separated segments · same A', '128 个分开的行段 · 同一个 A')}</text>
        {#each TMA_SAMPLE_ROWS as item, i}
          {@const y = [196, 246, 296, 386][i]}
          <g data-mech="global-segment" data-id={`row-${item.row}`} data-state="located" data-values={item.offset}>
            <text x="36" {y} class="mono">r{item.row} +{fmt(item.offset)} B</text>
            <rect x="142" y={y - 15} width="78" height="20" rx="4" fill="var(--bg)" stroke="var(--line)" />
            <text x="181" y={y + 4} class="mono" text-anchor="middle">{TMA_SEGMENT_BYTES} B</text>
          </g>
        {/each}

        <rect x="260" y="106" width="200" height="330" rx="12" fill="var(--panel)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 2.5 : 1} />
        <text x="276" y="132" class="boxtitle">{t('TMA = TILE COPIER', 'TMA = tile 搬运硬件')}</text>
        <text x="276" y="154" class="small">{t('follows a saved rule', '按保存的规则工作')}</text>
        <g class:current-field={savedRuleState === 'current'} data-mech="saved-rule" data-state={savedRuleState} data-values={`${TMA_DESCRIPTOR_GLOBAL_DIM.join('x')}|${TMA_DESCRIPTOR_BOX_DIM.join('x')}|${TMA_DESCRIPTOR_BOX_START.join(',')}`}>
          <text x="276" y="178" class="mono">{t('Step 2 descriptor', '第 2 步的 descriptor')}</text>
          <text x="276" y="222" class="mono">{t('tile start', 'tile 起点')} = (0, 0)</text>
        </g>
        <g class:current-field={copyInstructionState === 'current'} data-mech="copy-instruction" data-state={copyInstructionState} data-values={`2d|0,0|${TMA_COPY_INSTRUCTION_COUNT}`}>
          <text x="276" y="256" class="mono">{t('one copy instruction', '一条拷贝指令')}</text>
          <text x="276" y="278" class="mono">[{t('descriptor', 'descriptor')}, {'{0, 0}'}]</text>
          <text x="276" y="300" class="mono">→ [{t('small storage', '小存储')}]</text>
          <text x="276" y="328" class="small strong">{TMA_COPY_INSTRUCTION_COUNT} {t('copy · whole tile', '次拷贝 · 整个 tile')}</text>
        </g>
        <text x="250" y="340" class="total" text-anchor="middle" style={`fill:${phase === 2 ? 'var(--accent)' : 'var(--muted)'}`}>→</text>
        <text x="470" y="340" class="total" text-anchor="middle" style={`fill:${phase === 2 ? 'var(--accent)' : 'var(--muted)'}`}>→</text>

        <rect x="480" y="106" width="220" height="330" rx="12" fill="var(--panel)" stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 3 ? 2.5 : 1} />
        <text x="496" y="132" class="boxtitle">{t('SMALL ON-CHIP STORAGE', '芯片内的小存储')}</text>
        <text x="496" y="154" class="small">{t('for later tile calculations', '供后续 tile 计算读取')}</text>
        <g class:current-field={smemTileState === 'current'} data-mech="smem-tile" data-state={smemTileState} data-values={phase >= 3 ? TMA_PAYLOAD_BYTES : 0}>
          {#if phase < 3}
            <text x="496" y="196" class="mono">{t('waiting for the copy', '等待拷贝')}</text>
            <text x="496" y="220" class="small">{t('do not read yet', '现在不要读取')}</text>
          {:else}
            {#each TMA_SAMPLE_ROWS as item, i}
              {@const y = [196, 222, 248, 320][i]}
              <text x="496" {y} class="mono">r{item.row}</text>
              <rect x="552" y={y - 15} width="128" height="20" rx="4" fill={phase === 3 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 3 ? 2 : 1} />
              <text x="616" y={y + 4} class="mono" text-anchor="middle">{TMA_SEGMENT_BYTES} B</text>
            {/each}
            <text x="552" y="274" class="mono">⋮</text>
            <text x="496" y="356" class="small strong">{t('128 rows · same r,c labels', '128 行 · 同样的行列标签')}</text>
            <text x="496" y="380" class="small">{t('same values, same labels', '同样的值，同样的标签')}</text>
          {/if}
        </g>
        <g data-mech="copy-packet" data-state={copyPacketState} data-values={`${TMA_TILE_ROWS}x${TMA_TILE_COLUMNS}|${TMA_PAYLOAD_BYTES}`}>
          <rect x={phase < 2 ? 180 : phase === 2 ? 410 : 590} y="404" width="20" height="14" rx="3" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 2 : 1} />
        </g>

        <g data-mech="blue-key">
          <rect x="20" y="446" width="12" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="38" y="457" class="legend">{t('blue = the current copy object', '蓝色 = 当前拷贝对象')}</text>
        </g>
        {#if phase >= 3}
          <text x="20" y="482" class="mono">128 {t('segments', '段')} × {TMA_SEGMENT_BYTES} B = {fmt(TMA_PAYLOAD_BYTES)} B = {TMA_PAYLOAD_KIB} KiB</text>
        {/if}
        {#if phase === FINAL_PHASE}
          <text x="20" y="508" class="small strong">{t('one instruction ≠ one memory access · separated rows → one 16 KiB tile', '一条指令 ≠ 一次内存访问 · 分开行段 → 一个 16 KiB tile')}</text>
        {/if}
        <text x="360" y={H - 26} class="footnote" text-anchor="middle">{t('memory access = hardware read or write · one instruction can cause many · count not shown', '内存访问 = 硬件读或写 · 一条指令可引起多次 · 未显示次数')}</text>
        <text x="360" y={H - 10} class="footnote" text-anchor="middle">{t('teaching example · no hardware, kernel or model ran', '教学例 · 未运行硬件、kernel 或模型')}</text>
      {:else if step === 2}
        <text x="8" y="24" class="title">{t('One instruction gathers a tile', '一条指令收拢 tile')}</text>
        <text x="8" y="44" class="label">{t('TMA = tile-copy hardware', 'TMA = tile 拷贝硬件')}</text>
        <text x="8" y="64" class="action">{actionText}</text>
        <g data-mech="blue-key">
          <rect x="244" y="16" width="8" height="8" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="257" y="23" class="tiny">{t('blue=now', '蓝=当前')}</text>
        </g>

        <rect x="6" y="76" width="288" height="82" rx="8" fill="var(--panel)" stroke="var(--line)" />
        <text x="14" y="93" class="boxtitle">{t('GLOBAL MEMORY', 'GLOBAL MEMORY')}</text>
        <text x="14" y="108" class="tiny">128 {t('segments', '段')} · {TMA_SEGMENT_BYTES} B {t('each', '每段')}</text>
        {#each TMA_SAMPLE_ROWS as item, i}
          {@const x = i % 2 === 0 ? 14 : 162}
          {@const y = i < 2 ? 127 : 146}
          <g data-mech="global-segment" data-id={`row-${item.row}`} data-state="located" data-values={item.offset}>
            <text {x} {y} class="tiny">r{item.row} +{fmt(item.offset)} B</text>
          </g>
        {/each}

        <rect x="6" y="166" width="288" height="84" rx="8" fill="var(--panel)" stroke={phase === 0 || phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 || phase === 1 ? 2 : 1} />
        <text x="14" y="183" class="boxtitle">{t('TMA = TILE COPIER', 'TMA = tile 搬运硬件')}</text>
        <g class:current-field={savedRuleState === 'current'} data-mech="saved-rule" data-state={savedRuleState} data-values={`${TMA_DESCRIPTOR_GLOBAL_DIM.join('x')}|${TMA_DESCRIPTOR_BOX_DIM.join('x')}|${TMA_DESCRIPTOR_BOX_START.join(',')}`}>
          <text x="14" y="201" class="tiny">descriptor · {t('start', '起点')} (0,0)</text>
        </g>
        <g class:current-field={copyInstructionState === 'current'} data-mech="copy-instruction" data-state={copyInstructionState} data-values={`2d|0,0|${TMA_COPY_INSTRUCTION_COUNT}`}>
          <text x="14" y="219" class="mono">{t('one copy instruction', '一条拷贝指令')}</text>
        </g>
        <text x="14" y="237" class="tiny">{TMA_COPY_INSTRUCTION_COUNT} {t('copy · whole tile', '次拷贝 · 整个 tile')}</text>

        <rect x="6" y="258" width="288" height="82" rx="8" fill="var(--panel)" stroke={phase === 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 3 ? 2 : 1} />
        <text x="14" y="275" class="boxtitle">{t('SMALL ON-CHIP STORAGE', '芯片内的小存储')}</text>
        <g class:current-field={smemTileState === 'current'} data-mech="smem-tile" data-state={smemTileState} data-values={phase >= 3 ? TMA_PAYLOAD_BYTES : 0}>
          {#if phase < 3}
            <text x="14" y="296" class="tiny">{t('waiting · do not read', '等待 · 不要读取')}</text>
          {:else}
            <text x="14" y="293" class="mono">128 × {TMA_SEGMENT_BYTES} B = {fmt(TMA_PAYLOAD_BYTES)} B = {TMA_PAYLOAD_KIB} KiB</text>
            <text x="14" y="311" class="tiny">r0 r1 r2 … r127 · {t('same labels', '同样的行列标签')}</text>
          {/if}
        </g>
        {#if phase === FINAL_PHASE}
          <text x="14" y="329" class="tiny">{t('1 instruction ≠ 1 hardware read/write', '一条指令 ≠ 一次硬件读写')}</text>
        {/if}
        <g data-mech="copy-packet" data-state={copyPacketState} data-values={`${TMA_TILE_ROWS}x${TMA_TILE_COLUMNS}|${TMA_PAYLOAD_BYTES}`}>
          <rect x="270" y={phase < 2 ? 112 : phase === 2 ? 214 : 289} width="14" height="10" rx="2" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 2 : 1} />
        </g>
        <text x="150" y={H - 10} class="footnote" text-anchor="middle">{t('access = hardware read/write · not counted · no GPU ran', '访问 = 硬件读或写 · 未数次数 · 未运行 GPU')}</text>
      {/if}

      {#if step === 3 && !phone}
        <text x="20" y="32" class="title">{t('When may the later calculation read?', '后续计算何时才能读取？')}</text>
        <text x="20" y="56" class="label">{t('asynchronous = starts now, finishes later', '异步 = 现在开始，稍后完成')}</text>
        <text x="20" y="82" class="action">{actionText}</text>

        <rect x="20" y="106" width="220" height="250" rx="12" fill="var(--panel)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 2.5 : 1} />
        <text x="36" y="132" class="boxtitle">{t('TMA COPY', 'TMA 拷贝')}</text>
        <text x="36" y="154" class="small">{t('same copy as Step 3', '与第 3 步同一次拷贝')}</text>
        <g class:current-field={asyncCopyState === 'current'} data-mech="async-copy" data-state={asyncCopyState} data-values={`${TMA_COPY_INSTRUCTION_COUNT}|whole-tile`}>
          <text x="36" y="196" class="mono">{phase < 2 ? t('copying A0', '正在拷贝 A0') : t('A0 copy complete', 'A0 拷贝完成')}</text>
          <text x="36" y="222" class="small">{t('the requesting program', '发起拷贝的程序')}</text>
          <text x="36" y="246" class="small">{t('does other work now', '现在做其他工作')}</text>
          <text x="36" y="292" class="small strong">{TMA_COPY_INSTRUCTION_COUNT} {t('instruction · whole tile', '条指令 · 整个 tile')}</text>
        </g>

        <rect x="260" y="106" width="220" height="250" rx="12" fill="var(--panel)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2.5 : 1} />
        <text x="276" y="132" class="boxtitle">{t('SMALL ON-CHIP STORAGE', '芯片内的小存储')}</text>
        <text x="276" y="154" class="small">{t('for later tile calculations', '供后续 tile 计算读取')}</text>
        <g class:current-field={smemTileState === 'current'} data-mech="smem-tile" data-state={smemTileState} data-values={phase >= 1 ? TMA_PAYLOAD_BYTES : 0}>
          {#if phase === 0}
            <text x="276" y="196" class="mono">{t('not gathered', '尚未收拢')}</text>
            <text x="276" y="222" class="small">{t('do not read', '不要读取')}</text>
          {:else}
            <text x="276" y="196" class="mono">128 {t('rows gathered', '行已收拢')}</text>
            <text x="276" y="226" class="mono">128 × {TMA_SEGMENT_BYTES} B</text>
            <text x="276" y="250" class="mono">= {fmt(TMA_PAYLOAD_BYTES)} B = {TMA_PAYLOAD_KIB} KiB</text>
            <rect x="292" y="276" width="156" height="32" rx="6" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2 : 1} />
            <text x="370" y="298" class="small strong" text-anchor="middle">{TMA_PAYLOAD_KIB} KiB tile</text>
            <text x="276" y="334" class="small">{t('same values, same labels', '同样的值，同样的标签')}</text>
          {/if}
        </g>

        <rect x="500" y="106" width="200" height="250" rx="12" fill="var(--panel)" stroke="var(--line)" />
        <text x="516" y="132" class="boxtitle">{t('PROGRAM → CALCULATION', '程序 → 矩阵计算')}</text>
        <text x="516" y="154" class="small">{t('prepare B0, then read A0', '先准备 B0，再读取 A0')}</text>
        <g data-mech="independent-work" data-state={independentWorkState} data-values="B0|independent-of-A0">
          {#if phase < 2}
            <text x="516" y="196" class="mono">{phase === 0 ? t('prepare B0', '准备 B0') : t('B0 is ready', 'B0 已准备好')}</text>
            <text x="516" y="222" class="small">{t('independent of the A0 copy', '与 A0 拷贝无关')}</text>
          {/if}
        </g>
        {#if phase >= 2}
          <g class:current-field={doneSignalState === 'current'} data-mech="done-signal" data-state={doneSignalState} data-values={TMA_COMPLETE_TX_BYTES}>
            <text x="516" y="196" class="mono">mbarrier = {t('arrival counter', '到达计数器')}</text>
            <text x="516" y="222" class="small">{t('done: all bytes arrived', '完成：全部字节到达')}</text>
            <text x="516" y="246" class="mono">{fmt(TMA_COMPLETE_TX_BYTES)} B</text>
          </g>
        {/if}
        <g class:current-field={readerState === 'current'} data-mech="reader" data-state={readerState} data-values="may-read">
          <text x="516" y="292" class="mono">{phase >= 3 ? t('mbarrier wait finished', 'mbarrier 等待结束') : phase >= 2 ? t('waiting for mbarrier', '等待 mbarrier') : t('later calculation waits', '后续计算等待')}</text>
          <text x="516" y="318" class="small strong">{phase >= 3 ? t('C0 = A0 × B0 may read A0', 'C0 = A0 × B0 可以读取 A0') : t('do not read A0', '不要读取 A0')}</text>
        </g>
        <text x="250" y="250" class="total" text-anchor="middle" style={`fill:${phase === 1 ? 'var(--accent)' : 'var(--muted)'}`}>→</text>
        <text x="490" y="250" class="total" text-anchor="middle" style={`fill:${phase >= 2 ? 'var(--accent)' : 'var(--muted)'}`}>→</text>

        <g data-mech="blue-key">
          <rect x="20" y="382" width="12" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="38" y="393" class="legend">{t('blue = the current completion object', '蓝色 = 当前完成对象')}</text>
        </g>
        {#if phase < FINAL_PHASE}
          {#if phase >= 1}
            <text x="20" y="426" class="mono">128 {t('rows', '行')} × {TMA_SEGMENT_BYTES} B = {fmt(TMA_PAYLOAD_BYTES)} B = {TMA_PAYLOAD_KIB} KiB</text>
          {/if}
          {#if phase >= 2}
            <text x="20" y="462" class="mono">{t('done = all bytes of this tile arrived', '完成 = 这个 tile 的全部字节到达')} · {fmt(TMA_COMPLETE_TX_BYTES)} B</text>
          {/if}
        {:else}
          <g data-mech="overlap-schedule" data-state="located" data-values="A0|B0|mbarrier|C0">
            <text x="20" y="412" class="small strong">{t('CONSTRUCTED SCHEDULE · order only, no measured durations', '构造时间表 · 只表示先后，不表示实测耗时')}</text>
            <text x="20" y="438" class="mono">TMA: {t('copy A0', '拷贝 A0')} → {fmt(TMA_COMPLETE_TX_BYTES)} B {t('arrived', '到达')} → mbarrier {t('done', '完成')}</text>
            <text x="20" y="464" class="mono">PROGRAM: {t('prepare B0', '准备 B0')} → {t('wait for mbarrier', '等待 mbarrier')} → C0 = A0 × B0 {t('reads A0', '读取 A0')}</text>
            <text x="20" y="504" class="small strong">{t('started → gathered → all bytes arrived → read', '开始 → 收拢 → 全部字节到达 → 读取')}</text>
          </g>
        {/if}
        <text x="360" y={H - 26} class="footnote" text-anchor="middle">{t('the done count matches the whole tile · reading before it is not allowed', '完成计数与整个 tile 相同 · 在此之前不能读取')}</text>
        <text x="360" y={H - 10} class="footnote" text-anchor="middle">{t('teaching example · no hardware, kernel or model ran', '教学例 · 未运行硬件、kernel 或模型')}</text>
      {:else if step === 3}
        <text x="8" y="24" class="title">{t('When may calculation read?', '后续计算何时能读？')}</text>
        <text x="8" y="44" class="label">{t('asynchronous = starts now, finishes later', '异步 = 现在开始，稍后完成')}</text>
        <text x="8" y="64" class="action">{actionText}</text>
        <g data-mech="blue-key">
          <rect x="244" y="16" width="8" height="8" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x="257" y="23" class="tiny">{t('blue=now', '蓝=当前')}</text>
        </g>

        <rect x="6" y="76" width="288" height="54" rx="8" fill="var(--panel)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 2 : 1} />
        <text x="14" y="93" class="boxtitle">TMA · {phase < 2 ? t('COPYING A0', '正在拷贝 A0') : t('A0 COPY COMPLETE', 'A0 拷贝完成')}</text>
        <g class:current-field={asyncCopyState === 'current'} data-mech="async-copy" data-state={asyncCopyState} data-values={`${TMA_COPY_INSTRUCTION_COUNT}|whole-tile`}>
          <text x="14" y="113" class="tiny">{t('requesting program does other work', '发起程序做其他工作')}</text>
          <text x="14" y="126" class="tiny">{TMA_COPY_INSTRUCTION_COUNT} {t('instruction · whole tile', '条指令 · 整个 tile')}</text>
        </g>

        <rect x="6" y="138" width="288" height="82" rx="8" fill="var(--panel)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2 : 1} />
        <text x="14" y="155" class="boxtitle">{t('SMALL ON-CHIP STORAGE', '芯片内的小存储')}</text>
        <g class:current-field={smemTileState === 'current'} data-mech="smem-tile" data-state={smemTileState} data-values={phase >= 1 ? TMA_PAYLOAD_BYTES : 0}>
          {#if phase === 0}
            <text x="14" y="184" class="tiny">{t('not gathered · do not read', '尚未收拢 · 不要读取')}</text>
          {:else}
            <text x="14" y="178" class="mono">128 × {TMA_SEGMENT_BYTES} B = {fmt(TMA_PAYLOAD_BYTES)} B = {TMA_PAYLOAD_KIB} KiB</text>
            <text x="14" y="198" class="tiny">{t('gathered · same labels', '已收拢 · 同样的标签')}</text>
            <text x="14" y="216" class="tiny">{t('do not read before the wait', '等待完成前不要读取')}</text>
          {/if}
        </g>

        <rect x="6" y="228" width="288" height="78" rx="8" fill="var(--panel)" stroke="var(--line)" />
        <text x="14" y="245" class="boxtitle">{t('PROGRAM → C0 = A0 × B0', '程序 → C0 = A0 × B0')}</text>
        <g data-mech="independent-work" data-state={independentWorkState} data-values="B0|independent-of-A0">
          {#if phase < 2}
            <text x="14" y="267" class="tiny">{phase === 0 ? t('prepare B0 · independent of A0', '准备 B0 · 与 A0 拷贝无关') : t('B0 ready · independent work done', 'B0 已准备好 · 独立工作完成')}</text>
          {/if}
        </g>
        {#if phase >= 2}
          <g class:current-field={doneSignalState === 'current'} data-mech="done-signal" data-state={doneSignalState} data-values={TMA_COMPLETE_TX_BYTES}>
            <text x="14" y="260" class="tiny">mbarrier = {t('arrival counter', '到达计数器')}</text>
            <text x="14" y="278" class="tiny">{t('done: all bytes arrived', '完成：全部字节到达')} · {fmt(TMA_COMPLETE_TX_BYTES)} B</text>
          </g>
        {/if}
        <g class:current-field={readerState === 'current'} data-mech="reader" data-state={readerState} data-values="may-read">
          <text x="14" y="291" class="tiny">{phase >= 3 ? t('waited → C0 may read A0', '已等待 → C0 可以读取 A0') : phase >= 2 ? t('waiting for mbarrier · do not read', '等待 mbarrier · 不要读取') : t('later calculation · do not read A0', '后续计算 · 不要读取 A0')}</text>
        </g>
        {#if phase === FINAL_PHASE}
          <g data-mech="overlap-schedule" data-state="located" data-values="A0|B0|mbarrier|C0">
            <text x="14" y="322" class="tiny">TMA: {t('copy A0', '拷贝 A0')} → mbarrier {t('done', '完成')}</text>
            <text x="14" y="338" class="tiny">PROGRAM: B0 {t('ready', '准备好')} → {t('wait', '等待')} → C0 {t('reads A0', '读取 A0')}</text>
          </g>
        {/if}
        <text x="150" y={H - 10} class="footnote" text-anchor="middle">{t('constructed schedule · no measured duration · no GPU ran', '构造时间表 · 未测耗时 · 未运行 GPU')}</text>
      {/if}

      {#if step === 4}
        <text x={phone ? 8 : 20} y={phone ? 24 : 32} class="title">{phone ? t('One chunk, eight slots', '一个小块，八个槽位') : t('One numbered chunk, eight storage slots', '一个编号小块，八个存储槽位')}</text>
        <text x={phone ? 8 : 20} y={phone ? 44 : 56} class="label">{phone ? t('swizzle = on-chip moves only; names stay', 'swizzle = 只改芯片内位置；名字不变') : t('swizzle = new slots in small on-chip storage; global memory and names stay', 'swizzle = 只改芯片内小存储的槽位；global memory 和名字不变')}</text>
        <text x={phone ? 8 : 20} y={phone ? 64 : 82} class="action">{actionText}</text>
        <g data-mech="blue-key">
          <rect x={phone ? 210 : 600} y={phone ? 16 : 22} width={phone ? 8 : 12} height={phone ? 8 : 12} rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 223 : 613} y={phone ? 23 : 33} class="tiny">{t('blue = changing', '蓝 = 变化对象')}</text>
        </g>

        <rect x={phone ? 6 : 20} y={phone ? 76 : 106} width={phone ? 288 : 680} height={phone ? 68 : 104} rx={phone ? 8 : 12} fill="var(--panel)" stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 2 : 1} />
        <text x={phone ? 14 : 36} y={phone ? 93 : 132} class="boxtitle">{phone ? t('DESCRIPTOR · 128 B SWIZZLE · 16 B = 4 × 4 B', 'DESCRIPTOR · 128 B SWIZZLE · 16 B = 4 × 4 B') : t('DESCRIPTOR’S SAVED MODE = 128 B SWIZZLE · ONE ROW · 1 SLOT = 4 BANKS', 'DESCRIPTOR 保存的模式 = 128 B SWIZZLE · 一行 · 1 槽 = 4 BANKS')}</text>
        <g class:current-field={rowChunkState === 'current'} data-mech="row-chunks" data-state={rowChunkState} data-values={`${TMA_SEGMENT_BYTES}|${TMA_SWIZZLE_SLOTS_PER_ROW}|${TMA_SWIZZLE_CHUNK_BYTES}`}>
          {#each TMA_SWIZZLE_EXAMPLE_ROWS as item}
            {@const chunk = item.row}
            {@const x = (phone ? 14 : 52) + chunk * (phone ? 34 : 78)}
            <rect {x} y={phone ? 105 : 148} width={phone ? 32 : 72} height={phone ? 30 : 40} rx="4" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} />
            <text x={x + (phone ? 16 : 36)} y={phone ? 115 : 164} class="mono" text-anchor="middle">{phone ? chunk : `chunk ${chunk}`}</text>
            <text x={x + (phone ? 16 : 36)} y={phone ? 130 : 182} class="tiny" text-anchor="middle">{TMA_SWIZZLE_CHUNK_BYTES} B</text>
          {/each}
          {#if !phone}
            <text x="36" y="202" class="small">{TMA_TILE_COLUMNS} × {TMA_BYTES_PER_VALUE} B = {TMA_SEGMENT_BYTES} B = {TMA_SWIZZLE_SLOTS_PER_ROW} × {TMA_SWIZZLE_CHUNK_BYTES} B · {TMA_SWIZZLE_CHUNK_BYTES} B = 4 banks × 4 B</text>
          {/if}
        </g>

        {@const panelY = phone ? 154 : 226}
        {@const leftX = phone ? 6 : 20}
        {@const rightX = phone ? 154 : 370}
        {@const panelW = phone ? 140 : 330}
        <rect x={leftX} y={panelY} width={panelW} height={phone ? 144 : 252} rx={phone ? 8 : 12} fill="var(--panel)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2 : 1} />
        <text x={leftX + 10} y={panelY + 17} class="boxtitle">{t('WITHOUT SWIZZLE', '不做 SWIZZLE')}</text>
        {#if phase < 1}
          <text x={leftX + 10} y={panelY + 34} class="tiny">{t('logical chunk 3 · comparison', '逻辑 3 号块 · 对照')}</text>
        {:else}
          <g data-mech="reader-queue" data-state="queued" data-values="8|slot-3|same-bank-group|one-after-another">
            <text x={leftX + 10} y={phone ? panelY + 34 : 455} class="tiny">{phone ? t('8 at once → slot 3 → queue', '8 个同时 → 3 号槽排队') : t('all 8 → slot 3 → same bank group → one-after-another queue', '8 个都到 3 号槽 → 同组 bank → 依次排队')}</text>
          </g>
        {/if}
        <g class:current-field={unswizzledState === 'current'} data-mech="unswizzled" data-state={unswizzledState} data-values={TMA_SWIZZLE_UNSWIZZLED_SLOTS.join(',')}>
          {#each TMA_SWIZZLE_EXAMPLE_ROWS as item}
            {@const y = panelY + (phone ? 48 : 52) + item.row * (phone ? 12 : 21)}
            <text x={leftX + 10} {y} class="mono">R{item.row}</text>
            <rect x={leftX + (phone ? 34 : 52)} y={y - (phone ? 9 : 13)} width={phone ? 94 : 256} height={phone ? 11 : 17} rx="3" fill={phase === 1 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} />
            <text x={leftX + (phone ? 81 : 180)} {y} class="mono" text-anchor="middle">{phone ? `r${item.row}→${TMA_SWIZZLE_LOGICAL_CHUNK}` : `r${item.row} → slot ${TMA_SWIZZLE_LOGICAL_CHUNK} · ${t('same bank group', '同组 bank')}`}</text>
          {/each}
        </g>

        <rect x={rightX} y={panelY} width={panelW} height={phone ? 144 : 252} rx={phone ? 8 : 12} fill="var(--panel)" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 2 : 1} />
        <text x={rightX + 10} y={panelY + 17} class="boxtitle">{t('128 B SWIZZLE', '128 B SWIZZLE')}</text>
        <g data-mech="swizzle-rule" data-state={phase < 2 ? 'waiting' : 'located'} data-values="logical-chunk|row-mod-8">
          {#if phase < 2}
            <text x={rightX + 10} y={panelY + 34} class="tiny">{t('same input order', '同样的输入顺序')}</text>
          {:else}
            <text x={rightX + 10} y={panelY + 34} class="tiny">{phone ? t('slot=chunk XOR(row mod 8)', '槽号=块号 XOR(行号 mod 8)') : t('slot = logical chunk XOR (row mod 8)', '槽号 = 逻辑块号 XOR（行号 mod 8）')}</text>
          {/if}
        </g>
        <g class:current-field={swizzleState === 'current'} data-mech="swizzled" data-state={swizzleState} data-values={visibleSwizzleSlots.join(',')}>
          {#each TMA_SWIZZLE_EXAMPLE_ROWS as item}
            {@const y = panelY + (phone ? 48 : 52) + item.row * (phone ? 12 : 21)}
            <text x={rightX + 10} {y} class="mono">r{item.row}</text>
            <rect x={rightX + (phone ? 34 : 52)} y={y - (phone ? 9 : 13)} width={phone ? 94 : 256} height={phone ? 11 : 17} rx="3" fill={phase === 2 ? 'var(--accent-soft)' : 'var(--bg)'} stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} />
            <text x={rightX + (phone ? 81 : 180)} {y} class="mono" text-anchor="middle">{phone ? `→ ${visibleSwizzleSlots[item.row]}` : phase < 2 ? `slot ${visibleSwizzleSlots[item.row]} · ${t('input', '输入不变')}` : swizzleEquation(item.row, visibleSwizzleSlots[item.row])}</text>
          {/each}
        </g>
        {#if phase === FINAL_PHASE}
          <g class:current-field={phase === FINAL_PHASE} data-mech="swizzle-outcome" data-state="current" data-values={`${TMA_SWIZZLE_PATTERN_BYTES}|${TMA_SWIZZLE_PATTERN_COUNT}|${TMA_PAYLOAD_BYTES}`}>
            {#if phone}
              <text x="6" y="310" class="pt">·</text>
              <text x="14" y="310" class="mono">128 ÷ 8 = {TMA_SWIZZLE_PATTERN_COUNT} {t('groups', '组')} · {TMA_SWIZZLE_PATTERN_COUNT} × {fmt(TMA_SWIZZLE_PATTERN_BYTES)} B = {TMA_PAYLOAD_KIB} KiB</text>
              <g data-mech="swizzle-boundary" data-state="located" data-values={`${TMA_SWIZZLE_BOUNDARY_ROW}|${TMA_SWIZZLE_BOUNDARY_PATTERN_ROW}|${TMA_SWIZZLE_BOUNDARY_SLOT}`}>
                <text x="6" y="326" class="pt">·</text>
                <text x="14" y="326" class="mono">{t(`r${TMA_SWIZZLE_BOUNDARY_ROW}`, `第 ${TMA_SWIZZLE_BOUNDARY_ROW} 行`)} = {TMA_SWIZZLE_BOUNDARY_QUOTIENT} × 8 + {TMA_SWIZZLE_BOUNDARY_PATTERN_ROW} → {t('mod 8 =', '余')} {TMA_SWIZZLE_BOUNDARY_PATTERN_ROW} → 3 XOR {TMA_SWIZZLE_BOUNDARY_PATTERN_ROW} = {TMA_SWIZZLE_BOUNDARY_SLOT}</text>
              </g>
              <g data-mech="chain-recap" data-state="located" data-values="tensorMap|TMA|storage|mbarrier-wait|C0">
                <text x="6" y="342" class="pt">·</text>
                <text x="14" y="342" class="mono">tensorMap → TMA → {t('storage', '小存储')} → mbarrier {t('wait', '等待')} → C0</text>
              </g>
            {:else}
              <text x="20" y="496" class="pt">·</text>
              <text x="30" y="496" class="mono">{t('without: 8 readers at once → slot 3 · same bank group → one-after-another queue', '不做：8 个读取者同时到 3 号槽 · 同组 bank → 依次排队')}</text>
              <g data-mech="swizzle-boundary" data-state="located" data-values={`${TMA_SWIZZLE_BOUNDARY_ROW}|${TMA_SWIZZLE_BOUNDARY_PATTERN_ROW}|${TMA_SWIZZLE_BOUNDARY_SLOT}`}>
                <text x="20" y="522" class="pt">·</text>
                <text x="30" y="522" class="mono">{t('with', '做 swizzle 后')} = {TMA_SWIZZLE_SLOT_SEQUENCE.join(',')} · {t(`row ${TMA_SWIZZLE_BOUNDARY_ROW}`, `第 ${TMA_SWIZZLE_BOUNDARY_ROW} 行`)}: {TMA_SWIZZLE_BOUNDARY_ROW} = {TMA_SWIZZLE_BOUNDARY_QUOTIENT} × 8 + {TMA_SWIZZLE_BOUNDARY_PATTERN_ROW} → mod 8 = {TMA_SWIZZLE_BOUNDARY_PATTERN_ROW} → 3 XOR {TMA_SWIZZLE_BOUNDARY_PATTERN_ROW} = {TMA_SWIZZLE_BOUNDARY_SLOT}</text>
              </g>
              <text x="20" y="548" class="pt">·</text>
              <text x="30" y="548" class="mono">128 ÷ 8 = {TMA_SWIZZLE_PATTERN_COUNT} {t('groups', '组')} · {TMA_SWIZZLE_PATTERN_COUNT} × ({TMA_SWIZZLE_PATTERN_ROWS} × {TMA_SEGMENT_BYTES} B) = {TMA_SWIZZLE_PATTERN_COUNT} × {fmt(TMA_SWIZZLE_PATTERN_BYTES)} B = {TMA_PAYLOAD_KIB} KiB</text>
              <g data-mech="chain-recap" data-state="located" data-values="tensorMap|TMA|shared-memory|mbarrier-wait|C0">
                <text x="20" y="574" class="pt">·</text>
                <text x="30" y="574" class="mono">tensorMap → TMA → shared memory → mbarrier {t('wait', '等待')} → C0</text>
              </g>
            {/if}
          </g>
        {/if}
        {#if !phone}
          <text x="360" y={H - 26} class="footnote" text-anchor="middle">{t(`teaching example · dstMem = shared-memory destination address · ${fmt(TMA_SWIZZLE_DST_ALIGNMENT_BYTES)} B-aligned · base offset = ${TMA_SWIZZLE_BASE_OFFSET}`, `教学例 · dstMem = shared-memory 目的地址 · 按 ${fmt(TMA_SWIZZLE_DST_ALIGNMENT_BYTES)} B 对齐 · base offset = ${TMA_SWIZZLE_BASE_OFFSET}`)}</text>
        {/if}
        <text x={phone ? 150 : 360} y={H - 10} class="footnote" text-anchor="middle">{phone ? t(`dstMem = small-storage address · ${fmt(TMA_SWIZZLE_DST_ALIGNMENT_BYTES)} B-aligned · base = ${TMA_SWIZZLE_BASE_OFFSET}`, `dstMem = 小存储地址 · 按 ${fmt(TMA_SWIZZLE_DST_ALIGNMENT_BYTES)} B 对齐 · base = ${TMA_SWIZZLE_BASE_OFFSET}`) : t('no GPU or timing measured · TMA and WGMMA use separate descriptors', '未测 GPU 或耗时 · TMA 和 WGMMA 各用一份 descriptor')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} {caption} {captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .current-field, .current-field text { fill: var(--accent); }
  .viz[data-animation-step="2"] .title,
  .viz[data-animation-step="3"] .title,
  .viz[data-animation-step="4"] .title { font-size: 19px; font-weight: 650; fill: var(--fg); }
  .viz[data-animation-step="2"] .action,
  .viz[data-animation-step="3"] .action,
  .viz[data-animation-step="4"] .action { font-weight: 650; }
  @media (min-width: 601px) {
    .mono, .boxtitle, .tag, .footnote, .tiny { font-size: 12px; }
    .viz[data-animation-step="0"] :is(.mono, .boxtitle, .tag, .footnote, .tiny, .legend, .small, .label, .action) { font-size: 13px; }
    .viz[data-animation-step="1"] :is(.mono, .boxtitle, .tag, .footnote, .tiny, .legend, .small, .label, .action) { font-size: 15px; }
    .viz[data-animation-step="2"] :is(.small, .label, .action),
    .viz[data-animation-step="3"] :is(.small, .label, .action),
    .viz[data-animation-step="4"] :is(.small, .label, .action) { font-size: 14px; }
    .viz[data-animation-step="2"] .legend,
    .viz[data-animation-step="3"] .legend,
    .viz[data-animation-step="4"] .legend { font-size: 12px; }
    .viz[data-animation-step="2"] :is(.mono, .boxtitle, .tag, .footnote, .tiny, .legend) { font-size: 12.1px; }
    .viz[data-animation-step="4"] :is(.mono, .boxtitle, .tag, .footnote, .tiny, .legend, .pt) { font-size: 12.1px; }
  }
  @media (max-width: 600px) {
    .canvas > svg { max-height: 368px; }
    .viz[data-animation-step="1"] .canvas > svg,
    .viz[data-animation-step="2"] .canvas > svg,
    .viz[data-animation-step="3"] .canvas > svg { max-height: 368px; }
    .title, .label, .action { font-size: 12px; }
    .mono, .boxtitle, .tag, .footnote, .tiny { font-size: 10px; }
    .viz[data-animation-step="2"] .title,
    .viz[data-animation-step="3"] .title,
    .viz[data-animation-step="4"] .title { font-size: 14px; }
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
