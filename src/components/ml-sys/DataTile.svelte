<script lang="ts">
  import { lang } from '../../i18n';
  import { DATA_LAYOUT_TILE_COLUMNS, DATA_LAYOUT_TILE_ELEMENT_COUNT, DATA_LAYOUT_TILE_EXAMPLE, DATA_LAYOUT_TILE_LOGICAL_CELLS, DATA_LAYOUT_TILE_MATRIX_SIZE, DATA_LAYOUT_TILE_PHYSICAL_CELLS, DATA_LAYOUT_TILE_SHAPE, DATA_LAYOUT_TILE_STRIDES } from '../../ml-sys/numbers';

  let { phone, phase, action }: { phone: boolean; phase: number; action: string } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const logicalX = (column: number) => (phone ? 15 : 36) + column * (phone ? 16 : 36);
  const physicalX = (column: number) => (phone ? 159 : 384) + column * (phone ? 16 : 38);
  const cellY = (row: number) => (phone ? 124 : 140) + row * (phone ? 15 : 24);
  const cellW = $derived(phone ? 16 : 30);
  const cellH = $derived(phone ? 15 : 20);
  const firstTile = (logical: number) => logical < DATA_LAYOUT_TILE_COLUMNS || (logical >= DATA_LAYOUT_TILE_MATRIX_SIZE && logical < DATA_LAYOUT_TILE_MATRIX_SIZE + DATA_LAYOUT_TILE_COLUMNS);
</script>

<text x={phone ? 14 : 20} y="32" class="title">{phone ? t('New example · tile storage', '新例 · 一次存一个小矩形') : t('A new 8 × 8 example, stored one tile at a time', '新的 8 × 8 例子，一次存一个 tile')}</text>
<text x={phone ? 14 : 20} y={phone ? 49 : 52} class="label">{phone ? t('tile = 2 × 4 block', 'tile = 2 × 4 小矩形') : t('tile = one 2 × 4 rectangular block · x = row × 8 + column', 'tile = 矩阵中的 2 × 4 小矩形 · x = 行 × 8 + 列')}</text>
<rect x={phone ? 20 : 26} y={phone ? 59 : 62} width="9" height="9" rx="2" fill="var(--accent)" />
<text x={phone ? 35 : 41} y={phone ? 68 : 71} class="label">{t('logical order', '逻辑顺序')}</text>
{#if phase >= 2}
  <rect x={phone ? 132 : 164} y={phone ? 59 : 62} width="9" height="9" rx="2" fill="var(--gen)" />
  <text x={phone ? 147 : 179} y={phone ? 68 : 71} class="label">{t('physical order', '物理顺序')}</text>
{/if}
{#if phase === 5}
  <g data-mech="next" data-state="question"><text x={phone ? 14 : 20} y={phone ? 88 : 92} class="action">{action}</text></g>
{:else}
  <text x={phone ? 14 : 20} y={phone ? 88 : 92} class="action">{action}</text>
{/if}

<rect x={phone ? 12 : 20} y={phone ? 96 : 100} width={phone ? 132 : 320} height={phone ? 148 : 250} rx="11" fill="var(--panel)" stroke="var(--accent)" stroke-width={phase === 0 || phase === 1 ? 2 : 1} />
<text x={phone ? 20 : 36} y={phone ? 110 : 124} class="boxtitle">{phone ? t('x = row×8+column', 'x = 行×8+列') : t('LOGICAL · x = row × 8 + column', '逻辑编号 · x = 行 × 8 + 列')}</text>
{#each DATA_LAYOUT_TILE_LOGICAL_CELLS as cell}
  {@const x = logicalX(cell.column)}
  {@const y = cellY(cell.row)}
  {@const selected = phase >= 4 && cell.logical === DATA_LAYOUT_TILE_EXAMPLE.logical}
  {@const columnRead = phase >= 5 && cell.column === DATA_LAYOUT_TILE_EXAMPLE.column}
  <g data-mech="logical" data-id={cell.logical} data-state={selected ? 'matched' : columnRead ? 'column-read' : phase >= 1 && firstTile(cell.logical) ? 'in-first-tile' : 'listed'}>
    <rect data-container={`logical-${cell.logical}`} {x} {y} width={cellW} height={cellH} rx="3" fill="var(--bg)" stroke="var(--accent)" stroke-width={selected ? 3 : columnRead ? 2 : 1} stroke-dasharray={columnRead && !selected ? '3 2' : undefined} />
    <text data-inside={`logical-${cell.logical}`} x={x + cellW / 2} y={y + cellH / 2} text-anchor="middle" dominant-baseline="central" class="value">{cell.logical}</text>
  </g>
{/each}
{#if phase >= 1}
  <rect data-mech="tile" data-state="first-tile" x={phone ? 12 : 33} y={phone ? 121 : 137} width={phone ? 70 : 147} height={phone ? 34 : 54} rx="5" fill="none" stroke="var(--accent)" stroke-width="3" />
{/if}

{#if phase >= 2}
  <rect x={phone ? 156 : 360} y={phone ? 96 : 100} width={phone ? 132 : 340} height={phone ? 148 : 250} rx="11" fill="var(--panel)" stroke="var(--gen)" stroke-width={phase === 2 ? 2 : 1} />
  <text x={phone ? 164 : 376} y={phone ? 110 : 124} class="boxtitle">{phone ? t('PHYSICAL', '物理存储') : t("PHYSICAL · left = each tile's first slot", '物理存储 · 左侧 = 每个 tile 的起始格')}</text>
  {#each DATA_LAYOUT_TILE_PHYSICAL_CELLS as cell}
    {@const tileRow = Math.floor(cell.address / DATA_LAYOUT_TILE_ELEMENT_COUNT)}
    {@const column = cell.address % DATA_LAYOUT_TILE_ELEMENT_COUNT}
    {@const x = physicalX(column)}
    {@const y = cellY(tileRow)}
    {@const selected = phase >= 4 && cell.address === DATA_LAYOUT_TILE_EXAMPLE.address}
    {@const columnRead = phase >= 5 && cell.column === DATA_LAYOUT_TILE_EXAMPLE.column}
    <g data-mech="physical" data-id={cell.address} data-state={selected ? 'matched' : columnRead ? 'column-read' : tileRow === 0 ? 'in-first-tile' : 'stored'}>
      <rect data-container={`physical-${cell.address}`} {x} {y} width={cellW} height={cellH} rx="3" fill="var(--bg)" stroke="var(--gen)" stroke-width={selected ? 3 : columnRead ? 2 : 1} stroke-dasharray={columnRead && !selected ? '3 2' : undefined} />
      <text data-inside={`physical-${cell.address}`} x={x + cellW / 2} y={y + cellH / 2} text-anchor="middle" dominant-baseline="central" class="value">{cell.logical}</text>
    </g>
    {#if !phone && column === 0}
      <text data-row-start={tileRow} x="366" y={y + cellH / 2 + 4} class="mono muted">{tileRow * DATA_LAYOUT_TILE_ELEMENT_COUNT}</text>
    {/if}
  {/each}
  <rect x={phone ? 158 : 381} y={phone ? 121 : 137} width={phone ? 128 : 302} height={phone ? 19 : 26} rx="5" fill="none" stroke="var(--gen)" stroke-width="3" />
{/if}

{#if phase >= 3}
  <rect x={phone ? 12 : 20} y={phone ? 246 : 380} width={phone ? 276 : 680} height={phone ? 106 : 150} rx="11" fill="var(--panel)" stroke={phase === 3 ? 'var(--fg)' : 'var(--line)'} stroke-width={phase === 3 ? 2 : 1} />
  {#if !phone}<text x="38" y="404" class="boxtitle">{t('TILE COORDINATES → PHYSICAL SLOT', 'tile 坐标 → 物理存储格')}</text>{/if}
  <g data-mech="strides" data-state="derived">
    {#if phone}
      <text x="22" y="258" class="total">shape = ({DATA_LAYOUT_TILE_SHAPE.join(', ')}) · {t('grid 4×2 · tile 2×4', '网格 4×2 · tile 2×4')}</text>
      <text x="22" y="274" class="total">strides = ({DATA_LAYOUT_TILE_STRIDES.join(', ')})</text>
      <text x="22" y="290" class="small">{t('16=2×8 · 4=row length · 8=tile · 1=next', '16=2×8 · 4=块内行长 · 8=整块 · 1=相邻格')}</text>
    {:else}
      <text x="38" y="432" class="total">shape = ({DATA_LAYOUT_TILE_SHAPE.join(', ')}) <tspan class="small">{t('= 4 tile rows, 2 rows/tile, 2 tile columns, 4 columns/tile', '= 4 行 tile、每块 2 行、2 列 tile、每块 4 列')}</tspan></text>
      <text x="38" y="460" class="total">strides = ({DATA_LAYOUT_TILE_STRIDES.join(', ')}) <tspan class="small">{t('= 2 tiles×8, row length 4, tile size 8, next value 1', '= 2 块×8、块内行长 4、整块 8、相邻格 1')}</tspan></text>
    {/if}
  </g>
  {#if phase >= 4}
    <g data-mech="worked" data-state="mapped">
      {#if phone}
        <text x="22" y="306" class="total">{t(`x = ${DATA_LAYOUT_TILE_EXAMPLE.logical}: row ${DATA_LAYOUT_TILE_EXAMPLE.row} → tile row ${DATA_LAYOUT_TILE_EXAMPLE.coordinates[0]}, inside ${DATA_LAYOUT_TILE_EXAMPLE.coordinates[1]}`, `x = ${DATA_LAYOUT_TILE_EXAMPLE.logical}：第 ${DATA_LAYOUT_TILE_EXAMPLE.row} 行 → tile 行 ${DATA_LAYOUT_TILE_EXAMPLE.coordinates[0]}、块内行 ${DATA_LAYOUT_TILE_EXAMPLE.coordinates[1]}`)}</text>
        <text x="22" y="322" class="total">{t(`column ${DATA_LAYOUT_TILE_EXAMPLE.column} → tile column ${DATA_LAYOUT_TILE_EXAMPLE.coordinates[2]}, inside ${DATA_LAYOUT_TILE_EXAMPLE.coordinates[3]}`, `第 ${DATA_LAYOUT_TILE_EXAMPLE.column} 列 → tile 列 ${DATA_LAYOUT_TILE_EXAMPLE.coordinates[2]}、块内列 ${DATA_LAYOUT_TILE_EXAMPLE.coordinates[3]}`)}</text>
      {:else}
        <text x="38" y="490" class="total">{t(`x = ${DATA_LAYOUT_TILE_EXAMPLE.logical}: row ${DATA_LAYOUT_TILE_EXAMPLE.row} → tile row ${DATA_LAYOUT_TILE_EXAMPLE.coordinates[0]}, inside ${DATA_LAYOUT_TILE_EXAMPLE.coordinates[1]} · column ${DATA_LAYOUT_TILE_EXAMPLE.column} → tile column ${DATA_LAYOUT_TILE_EXAMPLE.coordinates[2]}, inside ${DATA_LAYOUT_TILE_EXAMPLE.coordinates[3]}`, `x = ${DATA_LAYOUT_TILE_EXAMPLE.logical}：第 ${DATA_LAYOUT_TILE_EXAMPLE.row} 行 → tile 行 ${DATA_LAYOUT_TILE_EXAMPLE.coordinates[0]}、块内行 ${DATA_LAYOUT_TILE_EXAMPLE.coordinates[1]} · 第 ${DATA_LAYOUT_TILE_EXAMPLE.column} 列 → tile 列 ${DATA_LAYOUT_TILE_EXAMPLE.coordinates[2]}、块内列 ${DATA_LAYOUT_TILE_EXAMPLE.coordinates[3]}`)}</text>
      {/if}
      <text x={phone ? 22 : 38} y={phone ? 338 : 518} class="mono">{DATA_LAYOUT_TILE_EXAMPLE.coordinates[0]}×{DATA_LAYOUT_TILE_STRIDES[0]} + {DATA_LAYOUT_TILE_EXAMPLE.coordinates[1]}×{DATA_LAYOUT_TILE_STRIDES[1]} + {DATA_LAYOUT_TILE_EXAMPLE.coordinates[2]}×{DATA_LAYOUT_TILE_STRIDES[2]} + {DATA_LAYOUT_TILE_EXAMPLE.coordinates[3]}×{DATA_LAYOUT_TILE_STRIDES[3]} = {DATA_LAYOUT_TILE_EXAMPLE.address}{' → slot '}{DATA_LAYOUT_TILE_EXAMPLE.address}</text>
    </g>
  {/if}
{/if}

{#if !phone}<text x="360" y="544" text-anchor="middle" class="footnote">Awesome d1f309 + MLC 3a24144 · {t('tiles left to right, then down · four values per inside row', 'tile 先左后右、再向下 · tile 内每行 4 个值')}</text>{/if}
<text x={phone ? 150 : 360} y={phone ? 364 : 560} text-anchor="middle" class="footnote">{phone ? t('element slots, not bytes · new example · no GPU run', '元素格，不是字节 · 新例 · 未运行 GPU') : t('new constructed 8 × 8 example · element slots, not bytes · no model or GPU run', '新的 8 × 8 构造例 · 元素格而非字节 · 未运行模型或 GPU')}</text>

<style>
  .title { font-size: 19px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .action { font-size: 14px; font-weight: 650; fill: var(--fg); }
  .boxtitle { font-size: 12px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .total { font-size: 13px; font-weight: 700; fill: var(--fg); }
  .value { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .footnote { font-size: 11px; }
  @media (max-width: 600px) {
    .title { font-size: 18px; }
    .label { font-size: 12px; }
    .action { font-size: 12px; }
    .boxtitle { font-size: 12px; }
    .mono, .small { font-size: 12px; }
    .total { font-size: 12px; }
    .value { font-size: 11px; }
    .footnote { font-size: 12px; }
  }
</style>
