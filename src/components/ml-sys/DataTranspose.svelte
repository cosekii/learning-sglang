<script lang="ts">
  import { lang } from '../../i18n';
  import { DATA_LAYOUT_CELLS, DATA_LAYOUT_COLUMNS, DATA_LAYOUT_ROWS, DATA_LAYOUT_TRANSPOSE_CELLS, DATA_LAYOUT_TRANSPOSE_COLUMNS, DATA_LAYOUT_TRANSPOSE_COPIED_VALUES, DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL, DATA_LAYOUT_TRANSPOSE_ROWS, DATA_LAYOUT_TRANSPOSE_STRIDES } from '../../ml-sys/numbers';

  let { phone, phase, action }: { phone: boolean; phase: number; action: string } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const originalX = (column: number) => (phone ? 20 : 54) + column * (phone ? 28 : 72);
  const originalY = (row: number) => (phone ? 126 : 158) + row * (phone ? 26 : 58);
  const transposeX = (column: number) => (phone ? 164 : 424) + column * (phone ? 36 : 72);
  const transposeY = (row: number) => (phone ? 114 : 128) + row * (phone ? 26 : 44);
  const cellW = (transpose = false) => phone ? (transpose ? 32 : 24) : 62;
  const cellH = (transpose = false) => phone ? 22 : 42;
  const storageX = (address: number) => (phone ? 18 : 54) + address * (phone ? 22 : 52);
  const storageY = $derived(phone ? 270 : 406);
</script>

<text x={phone ? 14 : 20} y="32" class="title">{phone ? t('Transpose, same storage', '转置，同一份存储') : t('A transpose view without a copy', '不复制值的转置视图')}</text>
<text x={phone ? 14 : 20} y={phone ? 49 : 52} class="label">{phone ? t('transpose = rows ↔ columns · view = same storage', '转置 = 行列互换 · 视图 = 同一存储') : t('transpose = rows become columns · view = another read of the same storage', '转置 = 行列互换 · 视图 = 同一份存储的另一种读法')}</text>
<rect x={phone ? 20 : 26} y={phone ? 59 : 62} width="9" height="9" rx="2" fill="var(--accent)" />
<text x={phone ? 35 : 41} y={phone ? 68 : 71} class="label">{t('original', '原矩阵')}</text>
{#if phase >= 1}
  <rect x={phone ? 100 : 164} y={phone ? 59 : 62} width="9" height="9" rx="2" fill="var(--gen)" />
  <text x={phone ? 115 : 179} y={phone ? 68 : 71} class="label">{t('transposed', '转置后')}</text>
{/if}
<rect x={phone ? 210 : 316} y={phone ? 59 : 62} width="9" height="9" rx="2" fill="var(--eos)" />
<text x={phone ? 225 : 331} y={phone ? 68 : 71} class="label">{t('storage', '存储')}</text>
{#if phase === 5}
  <g data-mech="recap" data-state="complete"><text x={phone ? 14 : 20} y={phone ? 88 : 92} class="action">{action}</text></g>
{:else}
  <text x={phone ? 14 : 20} y={phone ? 88 : 92} class="action">{action}</text>
{/if}

<rect x={phone ? 12 : 20} y={phone ? 96 : 100} width={phone ? 132 : 330} height={phone ? 144 : 250} rx="11" fill="var(--panel)" stroke="var(--accent)" stroke-width={phase === 0 ? 2 : 1} />
<text x={phone ? 20 : 36} y={phone ? 108 : 124} class="boxtitle">{t('ORIGINAL', '原矩阵')}</text>
{#each DATA_LAYOUT_CELLS as cell}
  {@const x = originalX(cell.column)}
  {@const y = originalY(cell.row)}
  <g data-mech="original" data-id={cell.address} data-state="carried">
    <rect {x} {y} width={cellW()} height={cellH()} rx="4" fill="var(--bg)" stroke="var(--accent)" />
    <text x={x + cellW() / 2} y={y + cellH() / 2 + 5} text-anchor="middle" class="value">{cell.value}</text>
  </g>
{/each}
{#if phase >= 2}
  <g data-mech="original-shape" data-state="derived">
    <text x={phone ? 20 : 36} y={phone ? 236 : 332} class="total">shape = ({DATA_LAYOUT_ROWS}, {DATA_LAYOUT_COLUMNS})</text>
  </g>
{/if}

{#if phase >= 1}
  <rect data-container="transpose-panel" x={phone ? 156 : 370} y={phone ? 96 : 100} width={phone ? 132 : 330} height={phone ? 144 : 250} rx="11" fill="var(--panel)" stroke="var(--gen)" stroke-width={phase === 1 || phase === 2 ? 2 : 1} />
  <text x={phone ? 164 : 386} y={phone ? 108 : 124} class="boxtitle">{t('TRANSPOSED', '转置后')}</text>
  {#each DATA_LAYOUT_TRANSPOSE_CELLS as cell}
    {@const x = transposeX(cell.column)}
    {@const y = transposeY(cell.row)}
    {@const selected = phase >= 3 && cell.row === DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.row && cell.column === DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.column}
    <g data-mech="transpose" data-id={cell.address} data-state={selected ? 'matched' : 'visible'}>
      <rect {x} {y} width={cellW(true)} height={cellH(true)} rx="4" fill="var(--bg)" stroke="var(--gen)" stroke-width={selected ? 3 : 1} />
      <text x={x + cellW(true) / 2} y={y + cellH(true) / 2 + 5} text-anchor="middle" class="value">{cell.value}</text>
    </g>
  {/each}
  {#if phase >= 2}
    <g data-mech="strides" data-state="swapped">
      <text data-inside="transpose-panel" x={phone ? 164 : 386} y={phone ? 222 : 308} class="total">shape = ({DATA_LAYOUT_TRANSPOSE_ROWS}, {DATA_LAYOUT_TRANSPOSE_COLUMNS})</text>
      <text data-inside="transpose-panel" x={phone ? 164 : 386} y={phone ? 236 : 332} class="total">strides = ({DATA_LAYOUT_TRANSPOSE_STRIDES[0]}, {DATA_LAYOUT_TRANSPOSE_STRIDES[1]})</text>
    </g>
  {/if}
{/if}

<rect x={phone ? 12 : 20} y={phone ? 248 : 370} width={phone ? 276 : 680} height={phone ? 74 : 150} rx="11" fill="var(--panel)" stroke={phase >= 4 ? 'var(--eos)' : 'var(--line)'} stroke-width={phase === 4 ? 2 : 1} />
<text x={phone ? 20 : 38} y={phone ? 260 : 394} class="boxtitle">{t('SAME STORAGE', '同一份存储')}</text>
{#each DATA_LAYOUT_CELLS as cell}
  {@const x = storageX(cell.address)}
  {@const selected = phase >= 3 && cell.address === DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.address}
  <g data-mech="storage" data-id={cell.address} data-state={selected ? 'matched' : 'shared'}>
    <rect data-container={`slot-${cell.address}`} {x} y={storageY} width={phone ? 18 : 44} height={phone ? 18 : 36} rx="3" fill="var(--bg)" stroke="var(--eos)" stroke-width={selected ? 3 : 1} />
    <text data-inside={`slot-${cell.address}`} x={x + (phone ? 9 : 22)} y={storageY + (phone ? 14 : 23)} text-anchor="middle" class="storage-value">{cell.value}</text>
    <text x={x + (phone ? 9 : 22)} y={storageY + (phone ? 34 : 52)} text-anchor="middle" class="mono muted">{cell.address}</text>
  </g>
{/each}
{#if phase >= 3}
  <g data-mech="worked" data-state="mapped">
    <text x={phone ? 20 : 38} y={phone ? 318 : 484} class="total">slot({DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.row}, {DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.column}) = {DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.row}×{DATA_LAYOUT_TRANSPOSE_STRIDES[0]} + {DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.column}×{DATA_LAYOUT_TRANSPOSE_STRIDES[1]} = {DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.address} → {DATA_LAYOUT_TRANSPOSE_EXAMPLE_CELL.value}</text>
  </g>
{/if}
{#if phase >= 4}
  <g data-mech="copy" data-state="zero-copy">
    <text x={phone ? 284 : 662} y={phone ? 260 : 394} text-anchor="end" class="total">{t(`same storage · ${DATA_LAYOUT_TRANSPOSE_COPIED_VALUES} copied`, `同一份存储 · 复制 ${DATA_LAYOUT_TRANSPOSE_COPIED_VALUES} 个值`)}</text>
    {#if !phone}<text x="38" y="508" class="small">{t('No second buffer: the transposed view reads the same slots.', '没有第二个缓冲区：转置视图读取同一批存储格。')}</text>{/if}
  </g>
{/if}

{#if !phone}<text x="360" y="534" text-anchor="middle" class="footnote">Awesome d1f309 + MLC 3a24144 · {t('permute(1, 0) view', 'permute(1, 0) 视图')}</text>{/if}
<text x={phone ? 150 : 360} y={phone ? 336 : 550} text-anchor="middle" class="footnote">{phone ? t('constructed values · zero copied · no GPU run', '构造值 · 零复制 · 未运行 GPU') : t('constructed values · zero values copied · no model or GPU run', '构造值 · 零值复制 · 未运行模型或 GPU')}</text>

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
    .title { font-size: 18px; }
    .label { font-size: 12px; }
    .action { font-size: 12px; }
    .boxtitle { font-size: 12px; }
    .mono, .small { font-size: 12px; }
    .total { font-size: 12px; }
    .value { font-size: 12px; }
    .storage-value { font-size: 12px; }
    .footnote { font-size: 12px; }
  }
</style>
