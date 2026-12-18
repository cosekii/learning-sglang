<script lang="ts">
  import { lang } from '../../i18n';
  import { DATA_LAYOUT_NAMED_AXES_EXAMPLE, NAMED_AXES_FRAGMENT, NAMED_AXES_FRAGMENT_CELLS, NAMED_AXES_FRAGMENT_LANES } from '../../ml-sys/numbers';

  let { phone, phase, action }: { phone: boolean; phase: number; action: string } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const logicalX = (column: number) => (phone ? 24 : 45) + column * (phone ? 14 : 34);
  const logicalY = (row: number) => (phone ? 128 : 140) + row * (phone ? 13 : 22);
  const laneX = (laneId: number) => (phone ? 164 : 386) + (laneId % 4) * (phone ? 30 : 78);
  const laneY = (laneId: number) => (phone ? 128 : 140) + Math.floor(laneId / 4) * (phone ? 13 : 22);
  const example = DATA_LAYOUT_NAMED_AXES_EXAMPLE;
</script>

<text x={phone ? 14 : 20} y="32" class="title">{phone ? t(`Cell ${example.logical} → lane + slot`, `格子 ${example.logical} → lane＋slot`) : t(`Cell ${example.logical} needs an owner and a local slot`, `格子 ${example.logical} 需要拥有者和局部位置`)}</text>
<text x={phone ? 14 : 20} y={phone ? 49 : 52} class="label">{phone ? t(`fragment ≠ TMEM · warp = ${NAMED_AXES_FRAGMENT.lanes} workers (lanes)`, `fragment ≠ TMEM · warp = ${NAMED_AXES_FRAGMENT.lanes} 个处理者（lane）`) : t(`register fragment = tile storage separate from TMEM · warp = ${NAMED_AXES_FRAGMENT.lanes} workers, called lanes`, `register fragment = 不同于 TMEM 的 tile 存储 · warp = ${NAMED_AXES_FRAGMENT.lanes} 个一起工作的处理者（lane）`)}</text>
<rect x={phone ? 20 : 26} y={phone ? 59 : 62} width="9" height="9" rx="2" fill="var(--accent)" />
<text x={phone ? 35 : 41} y={phone ? 68 : 71} class="label">{t('logical tile', '逻辑 tile')}</text>
{#if phase >= 1}
  <rect x={phone ? 112 : 164} y={phone ? 59 : 62} width="9" height="9" rx="2" fill="var(--gen)" />
  <text x={phone ? 127 : 179} y={phone ? 68 : 71} class="label">{t('lane + local slot', 'lane＋局部 slot')}</text>
{/if}
<text x={phone ? 14 : 20} y={phone ? 88 : 92} class="action">{action}</text>

<rect x={phone ? 12 : 20} y={phone ? 96 : 100} width={phone ? 132 : 330} height={phone ? 140 : 250} rx="11" fill="var(--panel)" stroke="var(--accent)" stroke-width={phase === 0 || phase === 2 ? 2 : 1} />
<text x={phone ? 20 : 36} y={phone ? 112 : 124} class="boxtitle">{phone ? t(`TILE · ${NAMED_AXES_FRAGMENT.rows} × ${NAMED_AXES_FRAGMENT.columns}`, `逻辑 ${NAMED_AXES_FRAGMENT.rows} × ${NAMED_AXES_FRAGMENT.columns}`) : t(`LOGICAL TILE · ${NAMED_AXES_FRAGMENT.rows} × ${NAMED_AXES_FRAGMENT.columns}`, `逻辑 TILE · ${NAMED_AXES_FRAGMENT.rows} × ${NAMED_AXES_FRAGMENT.columns}`)}</text>
{#each NAMED_AXES_FRAGMENT_CELLS as cell}
  {@const matched = phase >= 2 && cell.logical === example.logical}
  {@const paired = phase >= 3 && cell.row === example.row && cell.columnPair === example.columnPair}
  <g data-mech="logical" data-id={cell.logical} data-state={matched ? 'matched' : paired ? 'paired' : 'listed'}>
    <rect x={logicalX(cell.column)} y={logicalY(cell.row)} width={phone ? 13 : 32} height={phone ? 11 : 18} rx="2" fill={matched || paired ? 'var(--accent-soft)' : 'var(--bg)'} stroke="var(--accent)" stroke-width={matched ? 2 : 1} />
    {#if !phone || matched}
      <text x={logicalX(cell.column) + (phone ? 6.5 : 16)} y={logicalY(cell.row) + (phone ? 9 : 13)} text-anchor="middle" class="value">{cell.logical}</text>
    {/if}
  </g>
{/each}
{#if !phone}<text x="36" y="330" class="mono">{NAMED_AXES_FRAGMENT.rows} × {NAMED_AXES_FRAGMENT.columns} = {NAMED_AXES_FRAGMENT_CELLS.length} · {t('ids 0–63 by row', '按行编号 0–63')}</text>{/if}

{#if phase >= 1}
  <rect x={phone ? 156 : 370} y={phone ? 96 : 100} width={phone ? 132 : 330} height={phone ? 140 : 260} rx="11" fill="var(--panel)" stroke="var(--gen)" stroke-width={phase === 1 || phase === 3 || phase === 4 ? 2 : 1} />
  <text x={phone ? 164 : 386} y={phone ? 112 : 124} class="boxtitle">{phone ? (phase >= 3 ? t(`LANE ${example.laneId} SELECTED`, `选中 LANE ${example.laneId}`) : t(`${NAMED_AXES_FRAGMENT.lanes} LANES`, `${NAMED_AXES_FRAGMENT.lanes} 个 LANE`)) : t(`WARP · ${NAMED_AXES_FRAGMENT.lanes} LANES · ${NAMED_AXES_FRAGMENT.slotsPerLane} SLOTS EACH`, `WARP · ${NAMED_AXES_FRAGMENT.lanes} 个 LANE · 每个 ${NAMED_AXES_FRAGMENT.slotsPerLane} 个 SLOT`)}</text>
  {#each NAMED_AXES_FRAGMENT_LANES as lane}
    {@const owner = phase >= 3 && lane.laneId === example.laneId}
    <g data-mech="lane" data-id={lane.laneId} data-state={owner ? 'owner' : 'listed'}>
      <rect x={laneX(lane.laneId)} y={laneY(lane.laneId)} width={phone ? 26 : 70} height={phone ? 11 : 20} rx="2" fill={owner ? 'var(--gen-soft)' : 'var(--bg)'} stroke="var(--gen)" stroke-width={owner ? 2 : 1} />
      {#each lane.cells as cell}
        {@const matched = phase >= 4 && cell.logical === example.logical}
        {@const occupied = phase >= 4 && cell.laneId === example.laneId}
        <rect data-mech="slot" data-id={`${cell.laneId}-${cell.fragmentSlot}`} data-state={matched ? 'matched' : occupied ? 'occupied' : 'empty'} x={laneX(lane.laneId) + (phone ? cell.fragmentSlot * 13 : 28 + cell.fragmentSlot * 21)} y={laneY(lane.laneId) + (phone ? 0 : 3)} width={phone ? 13 : 18} height={phone ? 11 : 14} rx="2" fill={occupied ? 'var(--gen-soft)' : 'var(--bg)'} stroke="var(--gen)" stroke-width={matched ? 3 : 1} />
      {/each}
      {#if !phone}<text x={laneX(lane.laneId) + 5} y={laneY(lane.laneId) + 14} class="value">{lane.laneId}</text>{/if}
    </g>
  {/each}
  {#if !phone}
    <text x="386" y="332" class="mono">{NAMED_AXES_FRAGMENT.lanes} lanes × {NAMED_AXES_FRAGMENT.slotsPerLane} slots = {NAMED_AXES_FRAGMENT_CELLS.length} values</text>
    <text x="386" y="354" class="small">{t('slot = a value’s place inside one lane', 'slot = 值在一个 lane 里的位置')}</text>
  {/if}
{/if}

{#if phone}
  <text x="20" y="248" class="mono">{t('0–63 · by row', '0–63 · 按行数')}</text>
  {#if phase >= 1}<text x="164" y="248" class="mono">{NAMED_AXES_FRAGMENT.lanes} × {NAMED_AXES_FRAGMENT.slotsPerLane} = {NAMED_AXES_FRAGMENT_CELLS.length}</text>{/if}
{/if}

{#if phase >= 2}
  <rect data-formula-panel x={phone ? 12 : 20} y={phone ? 256 : 370} width={phone ? 276 : 680} height={phone ? 80 : 146} rx="11" fill="var(--panel)" stroke={phase >= 3 ? 'var(--gen)' : 'var(--accent)'} />
  <g data-mech="row-map" data-state="derived">
    <text x={phone ? 20 : 38} y={phone ? 268 : 394} class="mono">{phone ? t(`${example.logical} = ${example.row}×${NAMED_AXES_FRAGMENT.columns}+${example.column} → row ${example.row}, col ${example.column}`, `${example.logical}=${example.row}×${NAMED_AXES_FRAGMENT.columns}+${example.column} → 第 ${example.row} 行第 ${example.column} 列`) : t(`cell ${example.logical} = ${example.row}×${NAMED_AXES_FRAGMENT.columns}+${example.column} → row ${example.row}, column ${example.column}`, `格子 ${example.logical}=${example.row}×${NAMED_AXES_FRAGMENT.columns}+${example.column} → 第 ${example.row} 行第 ${example.column} 列`)}</text>
  </g>
{/if}
{#if phase >= 3}
  <g data-mech="lane-map" data-state="owner-found">
    {#if phone}
      <text x="20" y="284" class="mono">{t(`${NAMED_AXES_FRAGMENT.columns}÷${NAMED_AXES_FRAGMENT.slotsPerLane}=${NAMED_AXES_FRAGMENT.lanesPerRow} pairs/row · 0,1→0`, `每行 ${NAMED_AXES_FRAGMENT.columns}÷${NAMED_AXES_FRAGMENT.slotsPerLane}=${NAMED_AXES_FRAGMENT.lanesPerRow} 对 · 0,1→0`)}</text>
      <text x="20" y="300" class="mono">{example.columnPair * 2},{example.columnPair * 2 + 1}→{example.columnPair} · lane = {example.row}×{NAMED_AXES_FRAGMENT.lanesPerRow}+{example.columnPair} = {example.laneId}</text>
    {:else}
      <text x="38" y="422" class="mono">{t(`${NAMED_AXES_FRAGMENT.columns}÷${NAMED_AXES_FRAGMENT.slotsPerLane}=${NAMED_AXES_FRAGMENT.lanesPerRow} pairs per row · pairs from 0: 0,1→0 · ${example.columnPair * 2},${example.columnPair * 2 + 1}→${example.columnPair}`, `每行 ${NAMED_AXES_FRAGMENT.columns}÷${NAMED_AXES_FRAGMENT.slotsPerLane}=${NAMED_AXES_FRAGMENT.lanesPerRow} 对 · 列对从 0 数：0,1→0 · ${example.columnPair * 2},${example.columnPair * 2 + 1}→${example.columnPair}`)}</text>
      <text x="38" y="446" class="mono">lane = {example.row}×{NAMED_AXES_FRAGMENT.lanesPerRow}+{example.columnPair} = {example.laneId}</text>
    {/if}
  </g>
{/if}
{#if phase >= 4}
  <g data-mech="slot-map" data-state="slot-found">
    <text x={phone ? 20 : 38} y={phone ? 316 : 472} class="mono">{t(`slot = ${example.column}−${NAMED_AXES_FRAGMENT.slotsPerLane}×${example.columnPair} = ${example.fragmentSlot} · count from 0`, `slot = ${example.column}−${NAMED_AXES_FRAGMENT.slotsPerLane}×${example.columnPair} = ${example.fragmentSlot} · 从 0 数`)}</text>
  </g>
  <g data-mech="result" data-state="located">
    <text x={phone ? 20 : 38} y={phone ? 332 : 498} class="total">{example.logical} → {example.laneId}@laneid + {example.fragmentSlot}@reg</text>
  </g>
{/if}

{#if phase >= 5}
  <g data-mech="operand-consumer" data-state="layout-read" data-logical={example.logical} data-lane={example.laneId} data-slot={example.fragmentSlot}>
    <text x={phone ? 20 : 38} y={phone ? 352 : 538} class="total">{phone ? t(`m8n8 operand: cell ${example.logical} at lane ${example.laneId} / slot ${example.fragmentSlot}`, `m8n8 操作数：格子 ${example.logical} 在 lane ${example.laneId} / slot ${example.fragmentSlot}`) : t(`m8n8 operand consumer · cell ${example.logical} → owner lane ${example.laneId} → local slot ${example.fragmentSlot} → operand value`, `m8n8 操作数消费者 · 格子 ${example.logical} → 拥有者 lane ${example.laneId} → 局部 slot ${example.fragmentSlot} → 操作数`)}</text>
  </g>
{/if}
{#if phase === 6}
  <g data-mech="next" data-state="replication-question">
    <text x={phone ? 150 : 360} y={phone ? 370 : 562} text-anchor="middle" class="total">{t('NEXT · how can one value have four physical copies?', '下一步 · 一个值怎样有四个物理副本？')}</text>
  </g>
{/if}

{#if !phone}<text x="360" y="584" text-anchor="middle" class="footnote">Awesome d1f309 + MLC 3a24144 · {t('m8n8-style teaching layout · rows, columns, pairs and slots start at 0', 'm8n8 风格教学布局 · 行、列、列对和 slot 都从 0 开始')}</text>{/if}
<text x={phone ? 150 : 360} y={phone ? 390 : 600} text-anchor="middle" class="footnote">{phone ? t('layout lookup only · no instruction or GPU run', '只查布局 · 未执行指令，未运行 GPU') : t(`${NAMED_AXES_FRAGMENT.lanes} lanes and ${NAMED_AXES_FRAGMENT.slotsPerLane} slots per lane from the pinned source · layout lookup only · no instruction, model or GPU run`, `${NAMED_AXES_FRAGMENT.lanes} 个 lane、每个 ${NAMED_AXES_FRAGMENT.slotsPerLane} 个 slot 来自固定来源 · 只查布局 · 未执行指令，未运行模型或 GPU`)}</text>

<style>
  .title { font-size: 19px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .action { font-size: 14px; font-weight: 650; fill: var(--fg); }
  .boxtitle { font-size: 12px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .total { font-size: 13px; font-weight: 700; fill: var(--fg); }
  .value { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .footnote { font-size: 12px; }
  @media (max-width: 600px) {
    .title { font-size: 18px; }
    .label { font-size: 12px; }
    .action { font-size: 12px; }
    .boxtitle { font-size: 12px; }
    .mono, .small { font-size: 12px; }
    .total { font-size: 12px; }
    .value { font-size: 12px; }
    .footnote { font-size: 12px; }
  }
</style>
