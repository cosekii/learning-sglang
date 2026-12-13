<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { DATA_LAYOUT_CELLS, DATA_LAYOUT_COLUMNS, DATA_LAYOUT_EXAMPLE_CELL, DATA_LAYOUT_ROWS, DATA_LAYOUT_STRIDES } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  type Localized = { en: string; phoneEn?: string; zh: string };
  const captions = ['Twelve values sit in one line of slots. Row and column steps find each slot.'];
  const captionsZh = ['12 个值排成一行存储格。行、列步长找到每一格。'];
  const actions: Localized[] = [
    { en: 'Both views hold the same 12 values. Where is each one?', phoneEn: 'Same 12 values · where is each one?', zh: '两个视图都有同样 12 个值，每个值在哪？' },
    { en: 'The slot view fills positions 0–11 with those values.', phoneEn: 'Slots 0–11 hold the same values.', zh: '存储视图把同样的值放进 0–11 格。' },
    { en: 'shape = 3 rows × 4 columns: twelve cells.', phoneEn: 'shape = 3 rows × 4 columns', zh: 'shape = 3 行 × 4 列，共 12 格。' },
    { en: 'stride: row +1 moves 4 slots; column +1 moves 1.', phoneEn: 'row +1: 4 slots · column +1: 1', zh: 'stride：行 +1 移 4 格，列 +1 移 1 格。' },
    { en: 'slot(i, j) means the position at row i, column j.', phoneEn: 'slot(i,j) = row i, column j', zh: 'slot(i, j) = 第 i 行、第 j 列的位置。' },
    { en: 'slot(2, 1) = 2×4 + 1×1 = 9; that slot holds 20.', phoneEn: 'slot(2,1)=9 · value 20', zh: 'slot(2, 1) = 9，这一格的值是 20。' },
    { en: 'The rule locates every value: four slots per row, one per column.', phoneEn: '4 slots per row · 1 per column', zh: '每个值都这样找：每行 4 格，每列 1 格。' },
  ];

  let step = $state(0);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q === 1) step = 0;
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

  const PHASE_MS = 1400, REST_MS = 3000, FINAL_PHASE = actions.length - 1;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    phase = 0;
    if (reduceMotion) { phase = FINAL_PHASE; return; }
    const timers: ReturnType<typeof setTimeout>[] = [];
    const run = () => {
      timers.length = 0;
      phase = 0;
      for (let i = 1; i < actions.length; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = actions.length * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });

  const caption = $derived(captions[step]);
  const captionZh = $derived(captionsZh[step]);
  const current = $derived(actions[Math.min(phase, FINAL_PHASE)]);
  const actionText = $derived(phone && current.phoneEn ? t(current.phoneEn, current.zh) : t(current.en, current.zh));
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? 332 : 540);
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
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 230 : 640} y={phone ? 6 : 10} />{/if}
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
    </svg>
  </div>
  <StepControls {step} total={captions.length} {caption} {captionZh}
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
