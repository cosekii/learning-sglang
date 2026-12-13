<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import DataTranspose from './DataTranspose.svelte';
  import DataTile from './DataTile.svelte';
  import DataSwizzle from './DataSwizzle.svelte';
  import { DATA_LAYOUT_CELLS, DATA_LAYOUT_COLUMNS, DATA_LAYOUT_EXAMPLE_CELL, DATA_LAYOUT_ROWS, DATA_LAYOUT_STRIDES, DATA_LAYOUT_TRANSPOSE_COLUMNS, DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL, DATA_LAYOUT_TRANSPOSE_ROWS, DATA_LAYOUT_TRANSPOSE_STRIDES } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  type Localized = { en: string; phoneEn?: string; zh: string; phoneZh?: string };
  const rowMajorActions: Localized[] = [
    { en: 'Both views hold the same 12 values. Where is each one?', phoneEn: 'Same 12 values · where is each one?', zh: '两个视图都有同样 12 个值，每个值在哪？' },
    { en: 'The slot view fills positions 0–11 with those values.', phoneEn: 'Slots 0–11 hold the same values.', zh: '存储视图把同样的值放进 0–11 格。' },
    { en: 'shape = 3 rows × 4 columns: twelve cells.', phoneEn: 'shape = 3 rows × 4 columns', zh: 'shape = 3 行 × 4 列，共 12 格。' },
    { en: 'stride: row +1 moves 4 slots; column +1 moves 1.', phoneEn: 'row +1: 4 slots · column +1: 1', zh: 'stride：行 +1 移 4 格，列 +1 移 1 格。' },
    { en: 'slot(i, j) means the position at row i, column j.', phoneEn: 'slot(i,j) = row i, column j', zh: 'slot(i, j) = 第 i 行、第 j 列的位置。' },
    { en: 'slot(2, 1) = 2×4 + 1×1 = 9; that slot holds 20.', phoneEn: 'slot(2,1)=9 · value 20', zh: 'slot(2, 1) = 9，这一格的值是 20。' },
    { en: 'The rule locates every value: four slots per row, one per column.', phoneEn: '4 slots per row · 1 per column', zh: '每个值都这样找：每行 4 格，每列 1 格。' },
  ];
  const transposeActions: Localized[] = [
    { en: 'Start with the same 12 values in slots 0–11.', phoneEn: 'The same 12 values start in slots 0–11.', zh: '同一批值仍在第 0–11 格。' },
    { en: 'The transposed view turns rows into columns.', phoneEn: 'Transpose turns rows into columns.', zh: '转置视图把行变成列。' },
    { en: `shape becomes (${DATA_LAYOUT_TRANSPOSE_ROWS}, ${DATA_LAYOUT_TRANSPOSE_COLUMNS}); the strides swap to (${DATA_LAYOUT_TRANSPOSE_STRIDES[0]}, ${DATA_LAYOUT_TRANSPOSE_STRIDES[1]}).`, phoneEn: `shape = (${DATA_LAYOUT_TRANSPOSE_ROWS},${DATA_LAYOUT_TRANSPOSE_COLUMNS}) · strides = (${DATA_LAYOUT_TRANSPOSE_STRIDES[0]},${DATA_LAYOUT_TRANSPOSE_STRIDES[1]})`, zh: `shape 变为 (${DATA_LAYOUT_TRANSPOSE_ROWS}, ${DATA_LAYOUT_TRANSPOSE_COLUMNS})，strides 交换为 (${DATA_LAYOUT_TRANSPOSE_STRIDES[0]}, ${DATA_LAYOUT_TRANSPOSE_STRIDES[1]})。` },
    { en: `slot(${DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.row}, ${DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.column}) = ${DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.row * DATA_LAYOUT_TRANSPOSE_STRIDES[0]} + ${DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.column}×${DATA_LAYOUT_TRANSPOSE_STRIDES[1]} = ${DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.address}, still holding ${DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.value}.`, phoneEn: `slot(${DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.row},${DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.column})=${DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.address} · value ${DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.value}`, zh: `slot(${DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.row}, ${DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.column}) = ${DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.address}，值仍是 ${DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.value}。` },
    { en: 'The storage is unchanged: zero values copied.', phoneEn: 'Same storage · 0 values copied', zh: '存储不变，复制的值是 0 个。' },
    { en: 'These slots read row by row. What changes when each 2 × 4 tile stays together?', phoneEn: 'What changes when each 2 × 4 tile stays together?', zh: '每个 2 × 4 tile 连续存放时，顺序怎样变？' },
  ];
  const tileActions: Localized[] = [
    { en: 'A new example: an 8 × 8 matrix becomes eight 2 × 4 tiles.', phoneEn: 'New example: eight 2 × 4 tiles in an 8 × 8 matrix.', zh: '换一个新例：8 × 8 矩阵分成八个 2 × 4 tile。' },
    { en: 'The first tile holds logical 0–3 and 8–11.', phoneEn: 'Tile 0 holds logical 0–3 and 8–11.', zh: '第一个 tile 装着逻辑编号 0–3 和 8–11。' },
    { en: 'Storage keeps each tile together: eight values per tile.', phoneEn: 'Each tile keeps its eight values together.', zh: '存储把每个 tile 的 8 个值放在一起。' },
    { en: 'Four coordinates locate the tile and the cell inside it.', phoneEn: 'Four coordinates locate the tile and cell.', zh: '四个坐标定位 tile 和其中的格子。' },
    { en: 'Logical 11 becomes (0,1,0,3), then physical 7.', phoneEn: 'x = 11 → (0,1,0,3) → physical 7', zh: 'x = 11 → (0,1,0,3) → 物理地址 7' },
    { en: 'Next: how can XOR spread one column’s reads in a new row-major example?', phoneEn: 'Next: can XOR spread one column’s reads?', zh: '下一步：新例中 XOR 怎样分散一列的读取？', phoneZh: '下一步：XOR 怎样分散一列？' },
  ];
  const swizzleActions: Localized[] = [
    { en: 'New row-major example: read logical column 3 from every row.', phoneEn: 'New row-major example · read column 3', zh: '新例按行存储：读每一行的逻辑第 3 列。', phoneZh: '新例行存储：每行读第 3 列。' },
    { en: 'Plain row-major storage puts all eight reads in bank 3.', phoneEn: 'Plain layout · all 8 reads use bank 3', zh: '普通行存储把 8 次读取都放进 bank 3。', phoneZh: '普通布局：8 次读取都用 bank 3。' },
    { en: 'Eight different addresses share one bank, so they take eight cycles.', phoneEn: '8 different addresses · bank 3 · 8 cycles', zh: '8 个不同地址共用 bank 3，要 8 个周期。', phoneZh: '8 个地址同 bank，要 8 个周期。' },
    { en: 'XOR means bitwise exclusive OR: row 1 maps column 3 to column 2.', phoneEn: 'XOR: row 1 moves column 3 to column 2', zh: 'XOR 按位异或：第 1 行把第 3 列换到第 2 列。', phoneZh: '第 1 行：第 3 列换到第 2 列。' },
    { en: 'The selected column now lands on banks 3, 2, 1, 0, 7, 6, 5, 4.', phoneEn: 'Column 3 now uses 8 different banks', zh: '这一列落到 8 个不同 bank。', phoneZh: '这一列用上 8 个不同 bank。' },
    { en: 'Eight different banks serve the eight reads together: one cycle.', phoneEn: '8 banks together · 1 cycle', zh: '8 个不同 bank 并行读取，只要 1 个周期。', phoneZh: '8 个 bank 并行读取，只要 1 个周期。' },
    { en: 'Next: why does cell 43 need both lane ID 21 and fragment slot 1?', phoneEn: 'Next: cell 43 needs two coordinates', zh: '下一章：格子 43 为什么要两个坐标？', phoneZh: '下一章：格子 43 要两个坐标。' },
  ];
  const steps = [
    { caption: 'Twelve values sit in one line of slots. Row and column steps find each slot.', captionZh: '12 个值排成一行存储格。行、列步长找到每一格。', actions: rowMajorActions, desktopH: 540, phoneH: 332 },
    { caption: 'A transpose swaps shape and strides. The same twelve values stay in the same slots.', captionZh: '转置交换 shape 和 strides。同一批值留在原来的存储格。', actions: transposeActions, desktopH: 560, phoneH: 342 },
    { caption: 'Tiling splits each row and column index in two. Eight values of one tile stay together in storage.', captionZh: '分块把行、列下标各拆成两个坐标。一个 tile 的 8 个值在存储中连在一起。', actions: tileActions, desktopH: 570, phoneH: 374 },
    { caption: 'XOR swizzle permutes each row. One logical column reaches eight banks, so eight reads finish together.', captionZh: 'XOR 重排每一行。同一逻辑列用上 8 个 bank，读取同时完成。', actions: swizzleActions, desktopH: 580, phoneH: 400 },
  ];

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

  const PHASE_MS = 1400, REST_MS = 3000;
  const cur = $derived(steps[step]);
  const restMs = $derived(step === 2 ? 8000 : step === 3 ? 10000 : REST_MS);
  const FINAL_PHASE = $derived(cur.actions.length - 1);
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = cur.actions.length;
    phase = 0;
    if (reduceMotion) { phase = count - 1; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      timers.length = 0;
      phase = 0;
      for (let i = 1; i < count; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = count * PHASE_MS + restMs;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });

  const caption = $derived(cur.caption);
  const captionZh = $derived(cur.captionZh);
  const current = $derived(cur.actions[Math.min(phase, FINAL_PHASE)]);
  const actionText = $derived(phone && (current.phoneEn || current.phoneZh) ? t(current.phoneEn ?? current.en, current.phoneZh ?? current.zh) : t(current.en, current.zh));
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
  const matrixX = (column: number) => (phone ? 32 : 54) + column * (phone ? 60 : 72);
  const matrixY = (row: number) => (phone ? 128 : 158) + row * (phone ? 22 : 58);
  const cellW = $derived(phone ? 52 : 62);
  const cellH = $derived(phone ? 18 : 42);
  const storageX = (address: number) => (phone ? 18 : 386) + address * (phone ? 22 : 23);
  const storageY = $derived(phone ? 232 : 164);
  const storageW = $derived(phone ? 18 : 20);
  const storageH = $derived(phone ? 14 : 36);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={FINAL_PHASE}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? captionZh : caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 230 : 640} y={phone && step === 3 ? 12 : phone ? 6 : 10} />{/if}
      {#if step === 0}
      <text x={phone ? 14 : 20} y="32" class="title">{phone ? t('12 values, 12 slots', '12 个值，12 个存储格') : t('One matrix, one line of storage slots', '一个矩阵，一行存储格')}</text>
      <text x={phone ? 14 : 20} y={phone ? 49 : 52} class="label">{phone ? t('shape=(rows,cols) · stride=move per index +1', 'shape=（行数，列数）· stride=下标 +1 移动格数') : t('shape = (row count, column count) · stride = slots moved per index +1', 'shape =（行数，列数）· stride = 下标 +1 时移动的格数')}</text>
      <rect x={phone ? 20 : 26} y={phone ? 59 : 62} width="9" height="9" rx="2" fill="var(--accent)" />
      <text x={phone ? 35 : 41} y={phone ? 68 : 71} class="label">{t('matrix view', '矩阵视图')}</text>
      <rect x={phone ? 132 : 164} y={phone ? 59 : 62} width="9" height="9" rx="2" fill="var(--gen)" />
      <text x={phone ? 147 : 179} y={phone ? 68 : 71} class="label">{t('slot view', '存储格视图')}</text>
      {#if phase === FINAL_PHASE}
        <g data-next-layout data-state="recap"><text x={phone ? 14 : 20} y={phone ? 88 : 92} class="action">{actionText}</text></g>
      {:else}
        <text x={phone ? 14 : 20} y={phone ? 88 : 92} class="action">{actionText}</text>
      {/if}

      <rect x={phone ? 12 : 20} y={phone ? 94 : 100} width={phone ? 276 : 330} height={phone ? 118 : 250} rx="11" fill="var(--panel)" stroke="var(--accent)" stroke-width={phase === 0 || phase === 2 ? 2 : 1} />
      <text x={phone ? 20 : 36} y={phone ? 104 : 124} class="boxtitle">{t('MATRIX · rows i, columns j', '矩阵 · 行 i、列 j')}</text>
      {#each DATA_LAYOUT_CELLS as cell}
        {@const x = matrixX(cell.column)}
        {@const y = matrixY(cell.row)}
        {@const selected = phase >= 5 && cell.row === DATA_LAYOUT_EXAMPLE_CELL.row && cell.column === DATA_LAYOUT_EXAMPLE_CELL.column}
        <g data-logical-cell={cell.address} data-state={selected ? 'matched' : 'listed'}>
          <rect {x} {y} width={cellW} height={cellH} rx="5" fill="var(--bg)" stroke="var(--accent)" stroke-width={selected ? 3 : 1} />
          <text x={x + cellW / 2} y={y + cellH / 2 + 6} text-anchor="middle" class="value">{cell.value}</text>
        </g>
      {/each}
      {#each Array(DATA_LAYOUT_COLUMNS) as _, column}
        <text x={matrixX(column) + cellW / 2} y={phone ? 122 : 154} text-anchor="middle" class="mono muted">{column}</text>
      {/each}
      {#each Array(DATA_LAYOUT_ROWS) as _, row}
        <text x={phone ? 20 : 36} y={matrixY(row) + cellH / 2 + 5} class="mono muted">{row}</text>
      {/each}
      {#if phase >= 2}
        <g data-shape data-state="derived">
          <text x={phone ? 20 : 36} y={phone ? 206 : 332} class="total">shape = ({DATA_LAYOUT_ROWS}, {DATA_LAYOUT_COLUMNS})</text>
          <text x={phone ? 284 : 334} y={phone ? 206 : 332} text-anchor="end" class="small">{DATA_LAYOUT_ROWS} × {DATA_LAYOUT_COLUMNS} = 12</text>
        </g>
      {/if}

      <rect x={phone ? 12 : 370} y={phone ? 214 : 100} width={phone ? 276 : 330} height={phone ? 50 : 250} rx="11" fill="var(--panel)" stroke="var(--gen)" stroke-width={phase === 1 || phase === 3 ? 2 : 1} />
      <text x={phone ? 20 : 386} y={phone ? 226 : 124} class="boxtitle">{phone ? t('SLOTS · from 0', '存储格 · 从 0 起') : t('SLOTS · positions counted from 0', '存储格 · 从 0 开始计位置')}</text>
      {#each DATA_LAYOUT_CELLS as cell}
        {@const x = storageX(cell.address)}
        {@const selected = phase >= 5 && cell.address === DATA_LAYOUT_EXAMPLE_CELL.address}
        <g data-storage-slot={cell.address} data-state={selected ? 'matched' : phase >= 1 ? 'filled' : 'waiting'}>
          <rect {x} y={storageY} width={storageW} height={storageH} rx="3" fill="var(--bg)" stroke="var(--gen)" stroke-width={selected ? 3 : 1} stroke-dasharray={phase >= 1 ? undefined : '3 2'} />
          <text x={x + storageW / 2} y={storageY + storageH / 2 + 5} text-anchor="middle" class="storage-value">{phase >= 1 ? cell.value : '?'}</text>
          <text x={x + storageW / 2} y={storageY + storageH + (phone ? 14 : 20)} text-anchor="middle" class="mono muted">{cell.address}</text>
        </g>
      {/each}
      {#if phase >= 3}
        <g data-strides data-state="derived">
          <text x={phone ? 284 : 386} y={phone ? 226 : 278} text-anchor={phone ? 'end' : 'start'} class="total">strides = ({DATA_LAYOUT_STRIDES[0]}, {DATA_LAYOUT_STRIDES[1]})</text>
          {#if !phone}
            <text x="386" y="306" class="small">{t('row +1 → +4 slots · column +1 → +1 slot', '行 +1 → 移 4 格 · 列 +1 → 移 1 格')}</text>
            <text x="386" y="330" class="small">{t('Each row has four consecutive values.', '每一行的 4 个值连续存放。')}</text>
          {/if}
        </g>
      {/if}

      {#if phase >= 4}
        <rect x={phone ? 12 : 20} y={phone ? 270 : 370} width={phone ? 276 : 680} height={phone ? 38 : 130} rx="11" fill="var(--panel)" stroke={phase >= 4 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 4 ? 2 : 1} stroke-dasharray={phase >= 4 ? undefined : '5 3'} />
        <g data-address-rule data-state={phase >= 6 ? 'summarized' : phase >= 5 ? 'worked' : 'general'}>
          <text x={phone ? 22 : 38} y={phone ? 284 : 400} class="total">{phone ? `slot(i,j)=${DATA_LAYOUT_STRIDES[0]}i+j` : `slot(i, j) = i × ${DATA_LAYOUT_STRIDES[0]} + j × ${DATA_LAYOUT_STRIDES[1]}`}</text>
          {#if phase >= 5}
            <text x={phone ? 284 : 38} y={phone ? 284 : 434} text-anchor={phone ? 'end' : 'start'} class="mono">{phone ? `slot(${DATA_LAYOUT_EXAMPLE_CELL.row}, ${DATA_LAYOUT_EXAMPLE_CELL.column}) = ${DATA_LAYOUT_EXAMPLE_CELL.address}` : `slot(${DATA_LAYOUT_EXAMPLE_CELL.row}, ${DATA_LAYOUT_EXAMPLE_CELL.column}) = ${DATA_LAYOUT_EXAMPLE_CELL.row}×${DATA_LAYOUT_STRIDES[0]} + ${DATA_LAYOUT_EXAMPLE_CELL.column}×${DATA_LAYOUT_STRIDES[1]} = ${DATA_LAYOUT_EXAMPLE_CELL.address}`}</text>
            {#if phone}
              <text x="22" y="304" class="mono">{DATA_LAYOUT_EXAMPLE_CELL.row}×{DATA_LAYOUT_STRIDES[0]} + {DATA_LAYOUT_EXAMPLE_CELL.column}×{DATA_LAYOUT_STRIDES[1]} = {DATA_LAYOUT_EXAMPLE_CELL.address}</text>
              <text x="284" y="304" text-anchor="end" class="total">row 2, col 1 → {DATA_LAYOUT_EXAMPLE_CELL.value}</text>
            {:else}
              <text x="38" y="466" class="total">row {DATA_LAYOUT_EXAMPLE_CELL.row}, column {DATA_LAYOUT_EXAMPLE_CELL.column} → slot {DATA_LAYOUT_EXAMPLE_CELL.address} → value {DATA_LAYOUT_EXAMPLE_CELL.value}</text>
            {/if}
          {/if}
          {#if phase >= 6 && !phone}
            <text x="38" y="488" class="small">{t('12 values · one lookup rule · no missing slot', '12 个值 · 同一查找规则 · 没有缺失位置')}</text>
          {/if}
        </g>
      {/if}

      {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">Awesome d1f309 + MLC 3a24144 · {t('source order · constructed even values', '来源顺序 · 构造的偶数')}</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('constructed even values 2–24 · no GPU run', '构造的偶数 2–24 · 未运行 GPU') : t('constructed even values 2–24 · strides count elements, not bytes · no model or GPU run', '构造的偶数 2–24 · stride 以元素而非字节计 · 未运行模型或 GPU')}</text>
      {:else if step === 1}
        <DataTranspose {phone} {phase} action={actionText} />
      {:else if step === 2}
        <DataTile {phone} {phase} action={actionText} />
      {:else}
        <DataSwizzle {phone} {phase} action={actionText} />
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} {caption} {captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 19px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .action { font-size: 14px; font-weight: 650; fill: var(--fg); }
  .boxtitle { font-size: 12px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .total { font-size: 13px; font-weight: 700; fill: var(--fg); }
  .value { font-size: 18px; font-weight: 650; fill: var(--fg); }
  .storage-value { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .footnote { font-size: 11px; }
  @media (max-width: 600px) {
    .canvas > svg { max-height: 322px; }
    figure[data-animation-step="2"] .canvas > svg { max-height: 342px; }
    figure[data-animation-step="3"] .canvas > svg { max-height: 336px; }
    .title { font-size: 18px; }
    .label { font-size: 12px; }
    .action { font-size: 12px; }
    .boxtitle { font-size: 12px; }
    .mono, .small { font-size: 12px; }
    .total { font-size: 12px; }
    .storage-value { font-size: 12px; }
    .footnote { font-size: 12px; }
  }
  @media (max-width: 600px) {
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
