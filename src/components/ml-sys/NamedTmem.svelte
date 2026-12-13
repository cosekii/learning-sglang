<script lang="ts">
  import { lang } from '../../i18n';
  import { NAMED_AXES_LINEAR_CELLS, NAMED_AXES_TMEM, NAMED_AXES_TMEM_SCHEMATIC_CELLS } from '../../ml-sys/numbers';

  let { phone, phase, action }: { phone: boolean; phase: number; action: string } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const linearX = (column: number) => (phone ? 20 : 40) + column * (phone ? 7 : 18);
  const linearY = (row: number) => (phone ? 130 : 158) + row * (phone ? 13 : 22);
  const tmemX = (column: number) => (phone ? 164 : 410) + column * (phone ? 14 : 32);
  const tmemY = (row: number) => (phone ? 130 : 158) + row * (phone ? 13 : 22);
</script>

<text x={phone ? 14 : 20} y="32" class="title">{phone ? t('TMEM · two axes', 'TMEM 两轴') : t('One integer or two coordinates?', '一个整数，还是两个坐标？')}</text>
<text x={phone ? 14 : 20} y={phone ? 49 : 52} class="label">{phone ? t('TMEM = lane + column storage', 'TMEM = lane＋column 两轴存储') : t('TMEM = storage with lane and column axes · @m = one linear-memory axis', 'TMEM = 有 lane 和 column 两轴的存储 · @m = 一个线性内存轴')}</text>
<rect x={phone ? 20 : 26} y={phone ? 59 : 62} width="9" height="9" rx="2" fill="var(--accent)" />
<text x={phone ? 35 : 41} y={phone ? 68 : 71} class="label">{t('linear @m address', '线性 @m 地址')}</text>
{#if phase >= 1}
  <rect x={phone ? 158 : 220} y={phone ? 59 : 62} width="9" height="9" rx="2" fill="var(--gen)" />
  <text x={phone ? 173 : 235} y={phone ? 68 : 71} class="label">{t('TMEM coordinates', 'TMEM 坐标')}</text>
{/if}
<text x={phone ? 14 : 20} y={phone ? 88 : 92} class="action">{action}</text>

<rect x={phone ? 12 : 20} y={phone ? 96 : 100} width={phone ? 132 : 330} height={phone ? 140 : 250} rx="11" fill="var(--panel)" stroke="var(--accent)" stroke-width={phase === 0 || phase === 3 ? 2 : 1} />
{#if !phone}<text x="36" y="124" class="boxtitle">{t('LINEAR MEMORY · 8 × 16 row-major', '线性内存 · 8 × 16 按行排列')}</text>{/if}
{#each NAMED_AXES_LINEAR_CELLS as cell}
  {@const selected = phase >= 3 && cell.row === NAMED_AXES_TMEM.exampleRow && cell.column === NAMED_AXES_TMEM.exampleColumn}
  <g data-mech="linear" data-id={cell.address} data-state={selected ? 'matched' : 'listed'}>
    <rect data-container={`linear-${cell.address}`} x={linearX(cell.column)} y={linearY(cell.row)} width={phone ? 6 : 16} height={phone ? 11 : 18} rx="2" fill={selected ? 'var(--accent-soft)' : 'var(--bg)'} stroke={selected ? 'var(--accent)' : 'var(--line)'} stroke-width={selected ? 2 : 1} />
    {#if selected && !phone}<text x={linearX(cell.column) + 8} y={linearY(cell.row) + 13} text-anchor="middle" class="value">35</text>{/if}
  </g>
{/each}
{#if !phone}<text x="36" y="342" class="mono">@m = one linear axis · indices start at 0</text>{/if}

{#if phase >= 1}
  <rect x={phone ? 156 : 370} y={phone ? 96 : 100} width={phone ? 132 : 330} height={phone ? 140 : 250} rx="11" fill="var(--panel)" stroke="var(--gen)" stroke-width={phase === 1 || phase === 4 ? 2 : 1} />
  {#if !phone}<text x="386" y="124" class="boxtitle">{t('TMEM · two axes · schematic ticks only', 'TMEM · 两个轴 · 只画示意刻度')}</text>{/if}
  {#each NAMED_AXES_TMEM_SCHEMATIC_CELLS as cell}
    {@const selected = phase >= 4 && cell.row === NAMED_AXES_TMEM.exampleRow && cell.column === NAMED_AXES_TMEM.exampleColumn}
    <g data-mech="tmem" data-id={`${cell.row}-${cell.column}`} data-state={selected ? 'matched' : 'listed'}>
      <rect data-container={`tmem-${cell.row}-${cell.column}`} x={tmemX(cell.column)} y={tmemY(cell.row)} width={phone ? 12 : 28} height={phone ? 11 : 18} rx="2" fill={selected ? 'var(--gen-soft)' : 'var(--bg)'} stroke={selected ? 'var(--gen)' : 'var(--line)'} stroke-width={selected ? 2 : 1} />
      {#if selected && !phone}<text x={tmemX(cell.column) + 14} y={tmemY(cell.row) + 13} text-anchor="middle" class="value">(2,3)</text>{/if}
    </g>
  {/each}
  {#if !phone}<text x="386" y="342" class="mono">not a cell-count or scale drawing</text>{/if}
{/if}

{#if phase >= 1}
  <g data-mech="dimensions" data-state="actual-extents">
    <rect x={phone ? 156 : 370} y={phone ? 248 : 370} width={phone ? 132 : 330} height={phone ? 52 : 70} rx="11" fill="var(--panel)" stroke="var(--gen)" />
    {#if phone}
      <text x="164" y="260" class="boxtitle">{t('ACTUAL TMEM EXTENTS', '实际 TMEM 尺寸')}</text>
      <text x="164" y="276" class="total">{t(`${NAMED_AXES_TMEM.laneRows} lanes · ≤${NAMED_AXES_TMEM.maxColumns}`, `${NAMED_AXES_TMEM.laneRows} 行 · ≤${NAMED_AXES_TMEM.maxColumns}`)}</text>
      <text x="164" y="292" class="small">{t(`columns · ${NAMED_AXES_TMEM.columnBits} bits`, `列 · ${NAMED_AXES_TMEM.columnBits} bit`)}</text>
    {:else}
      <text x="386" y="394" class="boxtitle">{t('ACTUAL TMEM EXTENTS', '实际 TMEM 尺寸')}</text>
      <text x="386" y="420" class="total">{t(`${NAMED_AXES_TMEM.laneRows} lane rows · up to ${NAMED_AXES_TMEM.maxColumns} columns`, `${NAMED_AXES_TMEM.laneRows} 个 lane 行 · 最多 ${NAMED_AXES_TMEM.maxColumns} 列`)}</text>
      <text x="386" y="438" class="small">{t(`${NAMED_AXES_TMEM.columnBits} bits per column`, `每列 ${NAMED_AXES_TMEM.columnBits} bit`)}</text>
    {/if}
  </g>
{/if}

{#if phase >= 2}
  <g data-mech="accumulator" data-state="matrix-result-storage">
    <rect x={phone ? 12 : 20} y={phone ? 248 : 370} width={phone ? 132 : 330} height={phone ? 52 : 70} rx="11" fill="var(--panel)" stroke="var(--gen)" />
    <text x={phone ? 20 : 36} y={phone ? 264 : 394} class="boxtitle">{phone ? t('ACCUMULATOR', '结果存储') : t('ACCUMULATOR = RESULT STORAGE', 'accumulator = 结果存储')}</text>
    <text x={phone ? 20 : 36} y={phone ? 284 : 420} class="total">{NAMED_AXES_TMEM.accumulatorRows} × {NAMED_AXES_TMEM.accumulatorColumns}</text>
    {#if !phone}<text x="36" y="438" class="small">{t('128 lanes and 256 columns hold matrix results.', '128 个 lane、256 列存放矩阵结果。')}</text>{/if}
  </g>
{/if}

{#if phase >= 3}
  <g data-mech="mapping" data-state={phase >= 4 ? 'both-mapped' : 'linear-mapped'}>
    <rect x={phone ? 12 : 20} y={phone ? 308 : 452} width={phone ? 276 : 680} height={phone ? 40 : 64} rx="11" fill="var(--panel)" stroke={phase >= 4 ? 'var(--gen)' : 'var(--accent)'} />
    <text x={phone ? 20 : 38} y={phone ? 324 : 476} class="mono">linear: (2,3) → 2×16+3 = {NAMED_AXES_TMEM.linearAddress}@m</text>
    {#if phase >= 4}
      <text x={phone ? 20 : 38} y={phone ? 340 : 502} class="mono">TMEM: (2,3) → 2@TLane + 3@TCol · not 35</text>
    {/if}
  </g>
{/if}

{#if phase === 5}
  <g data-mech="next" data-state="register-fragment-question">
    {#if phone}
      <text x="150" y="356" text-anchor="middle" class="total">{t('NEXT · global cell 43', '下一步 · 全局 cell 43')}</text>
      <text x="150" y="374" text-anchor="middle" class="total">{t('why lane ID + fragment slot?', '为什么要 lane ID＋fragment slot？')}</text>
    {:else}
      <text x="360" y="538" text-anchor="middle" class="total">{t('NEXT · global cell 43 → why lane ID + fragment slot?', '下一步 · 全局 cell 43 → 为什么要 lane ID＋fragment slot？')}</text>
    {/if}
  </g>
{/if}

{#if !phone}<text x="360" y="554" text-anchor="middle" class="footnote">Awesome d1f309 + MLC 3a24144 · {t('actual TMEM extents from the pinned source', '实际 TMEM 尺寸来自固定来源')}</text>{/if}
<text x={phone ? 150 : 360} y={phone ? 390 : 570} text-anchor="middle" class="footnote">{phone ? t('schematic axes · constructed point · no GPU run', '示意轴 · 构造点 · 未运行 GPU') : t('8 × 8 schematic axes, not a scale drawing · constructed (2,3) selection · no model or GPU run', '8 × 8 示意轴，不是比例图 · 构造的 (2,3) 选择 · 未运行模型或 GPU')}</text>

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
