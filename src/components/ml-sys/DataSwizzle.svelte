<script lang="ts">
  import { lang } from '../../i18n';
  import {
    DATA_LAYOUT_NAMED_AXES_EXAMPLE,
    DATA_LAYOUT_SWIZZLE_BANK_COUNT,
    DATA_LAYOUT_SWIZZLE_BANK_SEQUENCE,
    DATA_LAYOUT_SWIZZLE_LOGICAL_COLUMN,
    DATA_LAYOUT_SWIZZLE_PLAIN_CELLS,
    DATA_LAYOUT_SWIZZLE_PLAIN_CYCLES,
    DATA_LAYOUT_SWIZZLE_READ_SET,
    DATA_LAYOUT_SWIZZLE_ROW_ONE_EXAMPLE,
    DATA_LAYOUT_SWIZZLE_XOR_CELLS,
    DATA_LAYOUT_SWIZZLE_XOR_CYCLES,
  } from '../../ml-sys/numbers';

  let { phone, phase, action }: { phone: boolean; phase: number; action: string } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const plainX = (column: number) => (phone ? 15 : 44) + column * (phone ? 16 : 37);
  const xorX = (column: number) => (phone ? 159 : 394) + column * (phone ? 16 : 37);
  const cellY = (row: number) => (phone ? 104 : 140) + row * (phone ? 16 : 21);
  const cellW = $derived(phone ? 16 : 30);
  const cellH = $derived(phone ? 16 : 18);
  const bankSequence = DATA_LAYOUT_SWIZZLE_BANK_SEQUENCE.join(', ');
</script>

<text x={phone ? 14 : 20} y="32" class="title">{phone ? t('Column 3 · 8 banks', '一列，8 个 bank') : t('One logical column, eight memory banks', '一个逻辑列，8 个 memory bank')}</text>
{#if phase >= 3}
  <text x={phone ? 14 : 20} y={phone ? 49 : 52} class="label">{phone ? t('m = col XOR row · bank = m · bit = binary digit', 'm = 列 XOR 行 · bank = m · bit = 二进制位') : t('m = logical col XOR row · bank = m · bit = binary digit · different → 1, same → 0', 'm = 逻辑列 XOR 行 · bank = m · bit = 二进制位 · 不同得 1，相同得 0')}</text>
{:else}
  <text x={phone ? 14 : 20} y={phone ? 49 : 52} class="label">{phone ? t('new row-major toy · no tiles · labels = columns', '新例行存储 · 不用 tile · 格内是列号') : t('New row-major example · whole rows are consecutive · cell labels = logical columns · no Step 3 tiles', '新例按整行连续存储 · 格内是逻辑列号 · 不用第 3 步的 tile')}</text>
{/if}
{#if phase === 0}
  <rect x={phone ? 20 : 26} y={phone ? 59 : 62} width="9" height="9" rx="2" fill="var(--accent)" />
  <text x={phone ? 35 : 41} y={phone ? 68 : 71} class="label">{t('read set', '读取集合')}</text>
{:else}
  <rect x={phone ? 20 : 26} y={phone ? 59 : 62} width="9" height="9" rx="2" fill="var(--eos)" />
  <text x={phone ? 35 : 41} y={phone ? 68 : 71} class="label">{t('plain · same bank', '普通 · 同一 bank')}</text>
{/if}
{#if phase >= 3}
  <rect x={phone ? 158 : 220} y={phone ? 59 : 62} width="9" height="9" rx="2" fill="var(--gen)" />
  <text x={phone ? 173 : 235} y={phone ? 68 : 71} class="label">{t('XOR · spread banks', 'XOR · 分散 bank')}</text>
{/if}
<text x={phone ? 14 : 20} y={phone ? 88 : 92} class="action">{action}</text>

{#if phase === 0}
  <rect x={phone ? 12 : 20} y={phone ? 96 : 100} width={phone ? 276 : 680} height={phone ? 138 : 230} rx="11" fill="var(--panel)" stroke="var(--accent)" stroke-width="2" />
  <text x={phone ? 20 : 38} y={phone ? 110 : 124} class="boxtitle">{t('BANK = A STORAGE CHANNEL', 'bank = 存储通道')}</text>
  <text x={phone ? 20 : 38} y={phone ? 128 : 148} class="small">{t('rows + columns start at 0 · read column 3 · 8 reads', '行和列从 0 开始 · 读第 3 列 · 共 8 次')}</text>
  {#each DATA_LAYOUT_SWIZZLE_READ_SET as cell, index}
    {@const x = phone ? 31 + (index % 4) * 62 : 63 + index * 78}
    {@const y = phone ? 136 + Math.floor(index / 4) * 42 : 174}
    <g data-mech="read-set" data-id={cell.id} data-state="requested">
      <rect data-container={`read-${cell.id}`} {x} {y} width={phone ? 50 : 62} height={phone ? 32 : 54} rx="5" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
      <text data-inside={`read-${cell.id}`} x={x + (phone ? 25 : 31)} y={y + (phone ? 16 : 27)} text-anchor="middle" dominant-baseline="central" class="value">r{cell.row}, c{cell.logicalColumn}</text>
    </g>
  {/each}
  {#if !phone}<text x="38" y="280" class="total">{t('The logical column is fixed. Storage decides which banks serve it.', '逻辑列固定，存储布局决定由哪些 bank 服务。')}</text>{/if}
{/if}

{#if phase >= 1}
  <rect x={phone ? 12 : 20} y={phone ? 96 : 100} width={phone ? 132 : 330} height={phone ? 140 : 230} rx="11" fill="var(--panel)" stroke="var(--eos)" stroke-width={phase <= 2 ? 2 : 1} />
  {#if !phone}<text x="36" y="124" class="boxtitle">{t('PLAIN ROW-MAJOR · bank = logical column', '普通行存储 · bank = 逻辑列')}</text>{/if}
  {#each DATA_LAYOUT_SWIZZLE_PLAIN_CELLS as cell}
    {@const selected = cell.logicalColumn === DATA_LAYOUT_SWIZZLE_LOGICAL_COLUMN}
    <g data-mech="plain" data-id={cell.id} data-state={selected ? 'matched' : 'stored'}>
      <rect data-container={`plain-${cell.id}`} x={plainX(cell.mappedColumn)} y={cellY(cell.row)} width={cellW} height={cellH} rx="3" fill={selected ? 'var(--eos-soft)' : 'var(--bg)'} stroke={selected ? 'var(--eos)' : 'var(--line)'} stroke-width={selected ? 2 : 1} />
      <text data-inside={`plain-${cell.id}`} x={plainX(cell.mappedColumn) + cellW / 2} y={cellY(cell.row) + cellH / 2} text-anchor="middle" dominant-baseline="central" class="value">{cell.logicalColumn}</text>
    </g>
  {/each}
  {#if !phone}
    {#each DATA_LAYOUT_SWIZZLE_READ_SET as cell}
      <text x="30" y={cellY(cell.row) + 13} class="mono muted">r{cell.row}</text>
    {/each}
    <text x="36" y="318" class="mono">column 3 → bank 3 in every row</text>
  {/if}
{/if}

{#if phase < 3 && phase >= 1}
  <rect x={phone ? 156 : 370} y={phone ? 96 : 100} width={phone ? 132 : 330} height={phone ? 140 : 230} rx="11" fill="var(--panel)" stroke="var(--line)" stroke-dasharray="5 3" />
  <text x={phone ? 164 : 386} y={phone ? 110 : 124} class="boxtitle">{t('XOR SWIZZLE · NEXT', 'XOR 重排 · 下一步')}</text>
  <text x={phone ? 164 : 386} y={phone ? 142 : 176} class="small">{t('Same 8 × 8 logical matrix.', '同一个 8 × 8 矩阵。')}</text>
  <text x={phone ? 164 : 386} y={phone ? 158 : 198} class="small">{t('No address permutation yet.', '还没有重排地址。')}</text>
{/if}

{#if phase >= 3}
  <rect x={phone ? 156 : 370} y={phone ? 96 : 100} width={phone ? 132 : 330} height={phone ? 140 : 230} rx="11" fill="var(--panel)" stroke="var(--gen)" stroke-width={phase <= 4 ? 2 : 1} />
  {#if !phone}<text x="386" y="124" class="boxtitle">{t('XOR · mapped col = logical col XOR row', 'XOR · 映射列 = 逻辑列 XOR 行')}</text>{/if}
  {#each DATA_LAYOUT_SWIZZLE_XOR_CELLS as cell}
    {@const selected = cell.logicalColumn === DATA_LAYOUT_SWIZZLE_LOGICAL_COLUMN}
    <g data-mech="xor" data-id={cell.id} data-state={phase >= 4 && selected ? 'matched' : 'permuted'}>
      <rect data-container={`xor-${cell.id}`} x={xorX(cell.mappedColumn)} y={cellY(cell.row)} width={cellW} height={cellH} rx="3" fill={phase >= 4 && selected ? 'var(--gen-soft)' : 'var(--bg)'} stroke={phase >= 4 && selected ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 4 && selected ? 2 : 1} />
      <text data-inside={`xor-${cell.id}`} x={xorX(cell.mappedColumn) + cellW / 2} y={cellY(cell.row) + cellH / 2} text-anchor="middle" dominant-baseline="central" class="value">{cell.logicalColumn}</text>
    </g>
  {/each}
  {#if !phone}
    {#each DATA_LAYOUT_SWIZZLE_READ_SET as cell}
      <text x="380" y={cellY(cell.row) + 13} class="mono muted">r{cell.row}</text>
    {/each}
    <text x="386" y="318" class="mono">row 1 stores: 1, 0, 3, 2, 5, 4, 7, 6</text>
  {/if}
{/if}

{#if phase >= 2}
  <g data-mech="conflict" data-state="serial">
    <rect x={phone ? 12 : 20} y={phone ? 240 : 340} width={phone ? 132 : 330} height={phone ? 60 : 112} rx="11" fill="var(--panel)" stroke="var(--eos)" />
    <text x={phone ? 20 : 36} y={phone ? 252 : 364} class="boxtitle">{phone ? t('BANK = CHANNEL', 'bank = 通道') : t('BANK = STORAGE CHANNEL', 'bank = 存储通道')}</text>
    <text x={phone ? 20 : 36} y={phone ? 268 : 388} class="total">{t('8 different addresses', '8 个不同地址')}</text>
    <text x={phone ? 20 : 36} y={phone ? 284 : 414} class="total">{t(`1 per cycle → ${DATA_LAYOUT_SWIZZLE_PLAIN_CYCLES} cycles`, `每周期 1 个 → ${DATA_LAYOUT_SWIZZLE_PLAIN_CYCLES} 个周期`)}</text>
    {#if !phone}
      {#each DATA_LAYOUT_SWIZZLE_READ_SET as cell, index}
        <rect x={36 + index * 35} y="428" width="25" height="10" rx="2" fill="var(--eos-soft)" stroke="var(--eos)" />
        <text x={48.5 + index * 35} y="449" text-anchor="middle" class="mono muted">{index + 1}</text>
      {/each}
    {/if}
  </g>
{/if}

{#if phase >= 3 && phase <= 4}
  <g data-mech="xor-rule" data-state="worked-bits">
    <rect x={phone ? 156 : 370} y={phone ? 240 : 340} width={phone ? 132 : 330} height={phone ? 60 : 112} rx="11" fill="var(--panel)" stroke="var(--gen)" />
    {#if phone}
      <text x="164" y="256" class="small">{t('different → 1 · same → 0', '不同 → 1 · 相同 → 0')}</text>
      <text x="164" y="272" class="mono">011 XOR 001</text>
      <text x="164" y="288" class="mono">= 010 = 2</text>
    {:else}
      <text x="386" y="364" class="boxtitle">XOR RULE · m = c XOR r · bank = m</text>
      <text x="386" y="388" class="total">{t('different bit → 1 · same bit → 0', '不同位 → 1 · 相同位 → 0')}</text>
      <text x="386" y="414" class="mono">011 XOR 001 = 010 = 2 · 3 XOR 1 = 2</text>
      <text x="386" y="438" class="mono">r1: slot = 1×8 + 2 = {DATA_LAYOUT_SWIZZLE_ROW_ONE_EXAMPLE.address}</text>
    {/if}
  </g>
{/if}

{#if phase >= 5}
  <g data-mech="parallel" data-state="parallel">
    <rect x={phone ? 156 : 370} y={phone ? 240 : 340} width={phone ? 132 : 330} height={phone ? 60 : 112} rx="11" fill="var(--panel)" stroke="var(--gen)" />
    <text x={phone ? 164 : 386} y={phone ? 252 : 364} class="boxtitle">3=011, 1=001, 2=010</text>
    <text x={phone ? 164 : 386} y={phone ? 268 : 388} class="mono">r1: 011 XOR 001</text>
    <text x={phone ? 164 : 386} y={phone ? 284 : 414} class="total">= 010 = 2 · {DATA_LAYOUT_SWIZZLE_XOR_CYCLES} cycle</text>
  </g>
{/if}
{#if phase >= 5 || (phone && phase >= 4)}
  <text x={phone ? 12 : 386} y={phone ? 314 : 438} class="mono">banks (rows 0→7): {bankSequence}</text>
{/if}

{#if phase === 6}
  <g data-mech="next" data-state="named-axes-question">
    <rect x={phone ? 12 : 20} y={phone ? 320 : 462} width={phone ? 276 : 680} height={phone ? 40 : 64} rx="11" fill="var(--panel)" stroke="var(--accent)" />
    <text x={phone ? 20 : 38} y={phone ? 334 : 486} class="total">{phone ? `NEXT · global cell ${DATA_LAYOUT_NAMED_AXES_EXAMPLE.logical} = ${t(`row ${DATA_LAYOUT_NAMED_AXES_EXAMPLE.row}, column ${DATA_LAYOUT_NAMED_AXES_EXAMPLE.column}`, `第 ${DATA_LAYOUT_NAMED_AXES_EXAMPLE.row} 行、第 ${DATA_LAYOUT_NAMED_AXES_EXAMPLE.column} 列`)}` : t(`NEXT · global cell ${DATA_LAYOUT_NAMED_AXES_EXAMPLE.logical} = row ${DATA_LAYOUT_NAMED_AXES_EXAMPLE.row}, column ${DATA_LAYOUT_NAMED_AXES_EXAMPLE.column}`, `NEXT · global cell ${DATA_LAYOUT_NAMED_AXES_EXAMPLE.logical} = 第 ${DATA_LAYOUT_NAMED_AXES_EXAMPLE.row} 行、第 ${DATA_LAYOUT_NAMED_AXES_EXAMPLE.column} 列`)}</text>
    <text x={phone ? 20 : 38} y={phone ? 352 : 510} class="total">{phone ? t(`lane ID ${DATA_LAYOUT_NAMED_AXES_EXAMPLE.laneId} · fragment slot ${DATA_LAYOUT_NAMED_AXES_EXAMPLE.fragmentSlot} · why both?`, `lane ID ${DATA_LAYOUT_NAMED_AXES_EXAMPLE.laneId} · fragment slot ${DATA_LAYOUT_NAMED_AXES_EXAMPLE.fragmentSlot} · 两个坐标？`) : t(`lane ID ${DATA_LAYOUT_NAMED_AXES_EXAMPLE.laneId} · fragment slot ${DATA_LAYOUT_NAMED_AXES_EXAMPLE.fragmentSlot} · why two coordinates?`, `lane ID ${DATA_LAYOUT_NAMED_AXES_EXAMPLE.laneId} · fragment slot ${DATA_LAYOUT_NAMED_AXES_EXAMPLE.fragmentSlot} · 为什么要两个坐标？`)}</text>
  </g>
{/if}

{#if !phone}<text x="360" y="554" text-anchor="middle" class="footnote">Awesome d1f309 + MLC 3a24144 · {t('rows + columns from 0 · cell labels = logical columns', '行列从 0 起 · 格内是逻辑列号')}</text>{/if}
{#if phone}
  <text x="150" y="374" text-anchor="middle" class="footnote">{t('new row-major · no tiles · r,c from 0', '新例行存储 · 无 tile · 行列从 0 起')}</text>
  <text x="150" y="390" text-anchor="middle" class="footnote">{t('cycle = serving turn · source counts · no GPU run', '周期 = 一次服务 · 来源计数 · 未跑 GPU')}</text>
{:else}
  <text x="360" y="570" text-anchor="middle" class="footnote">{t('new row-major example · cycle = one bank’s serving turn · source counts · no model or GPU run', '新例按行存储 · 周期 = 一个 bank 的一次服务 · 周期数来自来源 · 未运行模型或 GPU')}</text>
{/if}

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
