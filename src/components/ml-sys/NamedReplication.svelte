<script lang="ts">
  import { lang } from '../../i18n';
  import { NAMED_AXES_MESH, NAMED_AXES_MESH_BASE, NAMED_AXES_MESH_CELLS, NAMED_AXES_MESH_LOCAL_OFFSET, NAMED_AXES_MESH_OFFSET, NAMED_AXES_MESH_REPLICAS, NAMED_AXES_TMEM_REPLICATION, NAMED_AXES_TMEM_REPLICA_IDS, NAMED_AXES_TMEM_REPLICA_OFFSETS_TEXT } from '../../ml-sys/numbers';

  let { phone, phase, action }: { phone: boolean; phase: number; action: string } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const same = (x: number, y: number, device: { x: number; y: number }) => device.x === x && device.y === y;
  const cellX = (panel: 'r' | 'o', x: number) => (phone ? (panel === 'r' ? 32 : 176) : (panel === 'r' ? 84 : 434)) + x * (phone ? 54 : 104);
  const cellY = (y: number) => (phone ? 238 : 292) + y * (phone ? 28 : 60);
</script>

<text x={phone ? 14 : 20} y="32" class="title">{phone ? t('R = copies · O = move', 'R = 副本 · O = 平移') : t('Replication adds places; offset moves one place', 'replication 增加位置，offset 移动位置')}</text>
<text x={phone ? 14 : 20} y={phone ? 49 : 52} class="label">{phone ? t('2×2 GPU mesh · independent R and O', '2×2 GPU mesh · 独立比较 R 和 O') : t('GPU mesh = 2×2 GPUs with x,y IDs · the same input feeds independent R and O outcomes', 'GPU mesh = 按 x,y 编号排列的 2×2 GPU · 同一输入分别进入独立的 R 和 O')}</text>
<rect x={phone ? 20 : 26} y={phone ? 59 : 62} width="9" height="9" rx="2" fill="var(--accent)" />
<text x={phone ? 35 : 41} y={phone ? 68 : 71} class="label">{t('original position', '原位置')}</text>
<rect x={phone ? 134 : 164} y={phone ? 59 : 62} width="9" height="9" rx="2" fill="var(--gen)" />
<text x={phone ? 149 : 179} y={phone ? 68 : 71} class="label">{t('added or shifted position', '新增或移入位置')}</text>
<text x={phone ? 14 : 20} y={phone ? 88 : 92} class="action">{action}</text>

<rect x={phone ? 12 : 20} y={phone ? 96 : 100} width={phone ? 276 : 680} height={phone ? 80 : 96} rx="11" fill="var(--panel)" stroke="var(--accent)" stroke-width={phase === 0 ? 2 : 1} />
<text x={phone ? 20 : 36} y={phone ? 112 : 124} class="boxtitle">{phone ? `BASE · (y,row,col)=(${NAMED_AXES_MESH.logicalY},${NAMED_AXES_MESH.logicalRow},${NAMED_AXES_MESH.logicalColumn})` : t('BASE · ONE POSITION PER VALUE', 'BASE · 每个值一个位置')}</text>
{#if phone}
  <text x="20" y="132" class="mono">gpuid_y={NAMED_AXES_MESH.logicalY} · m={NAMED_AXES_MESH.logicalRow}×{NAMED_AXES_MESH.rowStride}+{NAMED_AXES_MESH.logicalColumn}={NAMED_AXES_MESH_LOCAL_OFFSET}</text>
  <text x="20" y="150" class="mono">base ({NAMED_AXES_MESH_BASE.x},{NAMED_AXES_MESH_BASE.y}) · local m={NAMED_AXES_MESH_LOCAL_OFFSET}</text>
{:else}
  <text x="36" y="146" class="mono">input (y,row,col)=({NAMED_AXES_MESH.logicalY},{NAMED_AXES_MESH.logicalRow},{NAMED_AXES_MESH.logicalColumn}) → gpuid_y={NAMED_AXES_MESH.logicalY}</text>
  <text x="36" y="172" class="mono">m={NAMED_AXES_MESH.logicalRow}×{NAMED_AXES_MESH.rowStride}+{NAMED_AXES_MESH.logicalColumn}={NAMED_AXES_MESH_LOCAL_OFFSET} · base ({NAMED_AXES_MESH_BASE.x},{NAMED_AXES_MESH_BASE.y}) · local m={NAMED_AXES_MESH_LOCAL_OFFSET}</text>
{/if}
{#if !phone}
  <g data-mech="r-four" data-state="four-copies">
    <rect x="480" y="112" width="204" height="72" rx="8" fill="var(--bg)" stroke="var(--gen)" />
    <text x="492" y="130" class="boxtitle">R[{NAMED_AXES_TMEM_REPLICATION.replicas}:{NAMED_AXES_TMEM_REPLICATION.stride}@TLane]</text>
    <text x="492" y="150" class="mono">r={NAMED_AXES_TMEM_REPLICA_IDS}</text>
    <text x="492" y="170" class="mono">{NAMED_AXES_TMEM_REPLICA_OFFSETS_TEXT} = {t(`${NAMED_AXES_TMEM_REPLICATION.replicas} copies`, `${NAMED_AXES_TMEM_REPLICATION.replicas} 个副本`)}</text>
  </g>
{:else}
  <g data-mech="r-four" data-state="four-copies"><text x="20" y="168" class="mono">R[{NAMED_AXES_TMEM_REPLICATION.replicas}:{NAMED_AXES_TMEM_REPLICATION.stride}@TLane] = {t(`${NAMED_AXES_TMEM_REPLICATION.replicas} copies`, `${NAMED_AXES_TMEM_REPLICATION.replicas} 个副本`)}</text></g>
{/if}

{#each [true, false] as isReplication}
  {@const panel = isReplication ? 'r' : 'o'}
  {@const active = isReplication ? phase === 1 || phase === 2 : phase === 3 || phase === 4}
  <rect x={phone ? (isReplication ? 12 : 156) : (isReplication ? 20 : 370)} y={phone ? 188 : 216} width={phone ? 132 : 330} height={phone ? 142 : 276} rx="11" fill="var(--panel)" stroke={active ? 'var(--gen)' : 'var(--line)'} stroke-width={active ? 2 : 1} />
  <text x={phone ? (isReplication ? 20 : 164) : (isReplication ? 36 : 386)} y={phone ? 204 : 240} class="boxtitle">{isReplication ? t('R · REPLICATION', 'R · 多个副本') : t('O · OFFSET', 'O · 单次平移')}</text>
  <text x={phone ? (isReplication ? 20 : 164) : (isReplication ? 36 : 386)} y={phone ? 224 : 264} class="mono">{isReplication ? `R[${NAMED_AXES_MESH.replicas}:1@gpuid_x]${phone ? '' : ' · r=0,1'}` : `O[${NAMED_AXES_MESH.offset}@gpuid_x]${phone ? '' : ` · shift=${NAMED_AXES_MESH.offset}`}`}</text>
  {#each NAMED_AXES_MESH_CELLS as cell}
    {@const original = same(cell.x, cell.y, NAMED_AXES_MESH_BASE)}
    {@const replica = isReplication && phase >= 1 && NAMED_AXES_MESH_REPLICAS.some((device) => device.replica === 1 && same(cell.x, cell.y, device))}
    {@const shifted = !isReplication && phase >= 3 && same(cell.x, cell.y, NAMED_AXES_MESH_OFFSET)}
    {@const movedAway = !isReplication && phase >= 3 && original}
    <g data-mech={isReplication ? 'mesh-r' : 'mesh-o'} data-id={`${cell.x}-${cell.y}`} data-state={replica || shifted ? 'added' : movedAway ? 'empty' : original ? 'original' : 'idle'}>
      <rect x={cellX(panel, cell.x)} y={cellY(cell.y)} width={phone ? 48 : 92} height={phone ? 22 : 46} rx="4" fill={replica || shifted ? 'var(--gen-soft)' : original && !movedAway ? 'var(--accent-soft)' : 'var(--bg)'} stroke={replica || shifted ? 'var(--gen)' : original ? 'var(--accent)' : 'var(--line)'} stroke-width={replica || shifted || original ? 2 : 1} stroke-dasharray={movedAway ? '4 3' : undefined} />
      <text x={cellX(panel, cell.x) + (phone ? 24 : 46)} y={cellY(cell.y) + (phone ? 15 : 29)} text-anchor="middle" class="value">({cell.x},{cell.y})</text>
    </g>
  {/each}
  {#if isReplication && phase >= 1}
    <g data-mech="replica" data-state="second-copy">
      <text x={phone ? 20 : 36} y={phone ? 304 : 432} class="total">{phone ? t('r=1 adds (1,1)', 'r=1 新增 (1,1)') : t('r=0 keeps (0,1) · r=1 adds (1,1)', 'r=0 保留 (0,1) · r=1 新增 (1,1)')}</text>
    </g>
  {/if}
  {#if isReplication && phase >= 2}
    <g data-mech="r-count" data-state="two-copies">
      <text x={phone ? 20 : 36} y={phone ? 322 : 458} class="mono">{phone ? t(`1→2 copies · m=${NAMED_AXES_MESH_LOCAL_OFFSET}`, `1→2 个副本 · m=${NAMED_AXES_MESH_LOCAL_OFFSET}`) : t('1 logical value → 2 physical copies', '1 个逻辑值 → 2 个物理副本')}</text>
      {#if !phone}<text x="36" y="478" class="mono">{t(`both at local m=${NAMED_AXES_MESH_LOCAL_OFFSET}`, `两处都是局部 m=${NAMED_AXES_MESH_LOCAL_OFFSET}`)}</text>{/if}
    </g>
  {/if}
  {#if !isReplication && phase >= 3}
    <g data-mech="offset" data-state="moved">
      <text x={phone ? 164 : 386} y={phone ? 304 : 432} class="total">{phone ? t('old (0,1) empty', '原 (0,1) 为空') : t('old (0,1) empty · new (1,1)', '原 (0,1) 为空 · 新位置 (1,1)')}</text>
    </g>
  {/if}
  {#if !isReplication && phase >= 4}
    <g data-mech="o-count" data-state="one-copy">
      <text x={phone ? 164 : 386} y={phone ? 322 : 458} class="mono">{phone ? t(`1→1 copy · m=${NAMED_AXES_MESH_LOCAL_OFFSET}`, `1→1 个副本 · m=${NAMED_AXES_MESH_LOCAL_OFFSET}`) : t('1 logical value · 1 physical copy', '1 个逻辑值 · 1 个物理副本')}</text>
      {#if !phone}<text x="386" y="478" class="mono">{t(`local m=${NAMED_AXES_MESH_LOCAL_OFFSET} · no new copy`, `局部 m=${NAMED_AXES_MESH_LOCAL_OFFSET} · 不新增副本`)}</text>{/if}
    </g>
  {/if}
{/each}

{#if phone}<g data-mech="r-four-detail" data-state="ids-and-offsets"><text x="20" y="340" class="mono">r={NAMED_AXES_TMEM_REPLICA_IDS} → {NAMED_AXES_TMEM_REPLICA_OFFSETS_TEXT} = {t(`${NAMED_AXES_TMEM_REPLICATION.replicas} copies`, `${NAMED_AXES_TMEM_REPLICATION.replicas} 个副本`)}</text></g>{/if}
{#if phase === 5}
  <g data-mech="recap" data-state="distinguished">
    {#if !phone}<text x="360" y="516" text-anchor="middle" class="mono">{t(`R${NAMED_AXES_TMEM_REPLICATION.replicas} offsets: ${NAMED_AXES_TMEM_REPLICA_OFFSETS_TEXT} = ${NAMED_AXES_TMEM_REPLICATION.replicas} copies`, `R${NAMED_AXES_TMEM_REPLICATION.replicas} offset：${NAMED_AXES_TMEM_REPLICA_OFFSETS_TEXT} = ${NAMED_AXES_TMEM_REPLICATION.replicas} 个副本`)}</text>{/if}
    <text x={phone ? 150 : 360} y={phone ? 362 : 538} text-anchor="middle" class="total">{t('R = more places · O = one moved place · no new copy', 'R = 多处都有 · O = 挪到一处，不新增副本')}</text>
    {#if phone}<text x="150" y="378" text-anchor="middle" class="mono">{t(`R${NAMED_AXES_TMEM_REPLICATION.replicas} offsets: ${NAMED_AXES_TMEM_REPLICA_OFFSETS_TEXT} = ${NAMED_AXES_TMEM_REPLICATION.replicas} copies`, `R${NAMED_AXES_TMEM_REPLICATION.replicas} offset：${NAMED_AXES_TMEM_REPLICA_OFFSETS_TEXT} = ${NAMED_AXES_TMEM_REPLICATION.replicas} 个副本`)}</text>{/if}
  </g>
{/if}

{#if !phone}<text x="360" y="554" text-anchor="middle" class="footnote">Awesome d1f309 + MLC 3a24144 · {t('R records copies; O applies a fixed translation', 'R 记录多个副本，O 只做固定平移')}</text>{/if}
<text x={phone ? 150 : 360} y={phone ? 394 : 570} text-anchor="middle" class="footnote">{phone ? t('source example · no GPU run', '来源例子 · 未运行 GPU') : t('mesh panels share one input and local m=19 · separate TMEM R4 example · no model or GPU run', 'mesh 面板共用同一输入和局部 m=19 · R4 是独立的 TMEM 例 · 未运行模型或 GPU')}</text>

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
