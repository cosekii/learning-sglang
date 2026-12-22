<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    TILE_REUSE_A, TILE_REUSE_ARITHMETIC_INTENSITY, TILE_REUSE_B, TILE_REUSE_BYTES_PER_VALUE,
    TILE_REUSE_FLOPS, TILE_REUSE_H100_HBM_BANDWIDTH, TILE_REUSE_H100_PEAK_BALANCE_TEXT,
    TILE_REUSE_H100_PEAK_TFLOPS, TILE_REUSE_INNER, TILE_REUSE_INPUT_BYTES, TILE_REUSE_L2_A_BYTES,
    TILE_REUSE_L2_B_BYTES, TILE_REUSE_L2_HBM_BY_PHASE, TILE_REUSE_L2_HITS_BY_PHASE,
    TILE_REUSE_L2_HIT_HBM_BYTES, TILE_REUSE_L2_HIT_INTENSITY_TEXT, TILE_REUSE_L2_MISS_HBM_BYTES,
    TILE_REUSE_L2_MISS_INTENSITY, TILE_REUSE_L2_SAVED_HBM_BYTES, TILE_REUSE_L2_SAVING_PERCENT,
    TILE_REUSE_L2_TOTAL_FLOPS, TILE_REUSE_NAIVE_ARITHMETIC_INTENSITY, TILE_REUSE_NAIVE_BYTES,
    TILE_REUSE_PHASES, TILE_REUSE_SHAPE_CANDIDATES, TILE_REUSE_SHAPE_SQUARE, TILE_REUSE_SHAPE_SUM,
  } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  type Localized = { en: string; phoneEn?: string; zh: string; phoneZh?: string };
  const reuseActions: Localized[] = [
    { en: 'Each input value uses 2 bytes. C uses it twice, so load it once instead of bringing it again.', phoneEn: 'FLOP=×/+ · 2 bytes/value', zh: '每个输入值占 2 bytes。C 会用它两次，所以装一次，不再重读。', phoneZh: 'FLOP=乘/加 · 2 bytes/值' },
    { en: 'C00 = 0 + 1×5 + 2×7 = 19: two multiplies and two adds.', phoneEn: 'C00 = 19 · 4 FLOPs', zh: 'C00 = 0 + 1×5 + 2×7 = 19，两次乘法加两次加法。', phoneZh: 'C00 = 19 · 4 FLOPs' },
    { en: 'C01 reuses A’s first row. Only B’s second column is new.', phoneEn: 'C01: A row 0 is used again', zh: 'C01 复用 A 的第一行，只有 B 的第二列是新值。', phoneZh: 'C01：A 第 0 行再次使用' },
    { en: 'C10 reuses B’s first column. Only A’s second row is new.', phoneEn: 'C10: B column 0 is used again', zh: 'C10 复用 B 的第一列，只有 A 的第二行是新值。', phoneZh: 'C10：B 第 0 列再次使用' },
    { en: 'C11 needs no new values in the load-once panel.', phoneEn: 'C11: no new input values', zh: '在只装一次的图里，C11 不需要新值。', phoneZh: 'C11：不需要新输入值' },
    { en: 'Same 16 FLOPs: 16 values read again, or 8 values loaded once.', phoneEn: '4 outputs × (2× + 2+) = 16 FLOPs', zh: '同样 16 FLOPs：重复读 16 个值，或只装入 8 个值。', phoneZh: '4 输出 ×（2 乘 + 2 加）= 16 FLOPs' },
  ];
  const intensityActions: Localized[] = [
    { en: 'Arithmetic intensity I counts FLOPs for each input byte.', phoneEn: 'I = FLOPs for each input byte', zh: '算术强度 I 表示每个输入字节做多少 FLOPs。', phoneZh: 'I = 每字节的 FLOPs' },
    { en: 'Work: 2·Mt·Nt·K FLOPs; this tile does 16.', phoneEn: 'work = 16 FLOPs', zh: '计算量：2·Mt·Nt·K FLOPs，这个 tile 是 16。', phoneZh: '计算量 = 16 FLOPs' },
    { en: 'Input: b·(Mt+Nt)·K bytes; this tile loads 16 bytes.', phoneEn: 'input = 16 bytes', zh: '输入：b·(Mt+Nt)·K bytes，这个 tile 装入 16 bytes。', phoneZh: '输入 = 16 bytes' },
    { en: 'Divide the work by the input bytes.', phoneEn: 'I = 16 ÷ 16', zh: '用计算量除以输入字节。', phoneZh: 'I = 16 ÷ 16' },
    { en: 'Doubling K doubles work and input together, so K cancels in their ratio.', phoneEn: 'K doubles F and D together', zh: 'K 翻倍，计算量和输入也翻倍，所以 K 约掉。', phoneZh: 'K 翻倍，F 和 D 一起翻倍' },
    {
      en: `HBM=GPU memory · H100: ${TILE_REUSE_H100_PEAK_TFLOPS}÷${TILE_REUSE_H100_HBM_BANDWIDTH}≈${TILE_REUSE_H100_PEAK_BALANCE_TEXT} FLOP/byte · if D=HBM: 1 far below ${TILE_REUSE_H100_PEAK_BALANCE_TEXT}`,
      phoneEn: `H100:${TILE_REUSE_H100_PEAK_TFLOPS}÷${TILE_REUSE_H100_HBM_BANDWIDTH}≈${TILE_REUSE_H100_PEAK_BALANCE_TEXT} · D=HBM→1 below`,
      zh: `HBM=GPU 内存 · H100：${TILE_REUSE_H100_PEAK_TFLOPS}÷${TILE_REUSE_H100_HBM_BANDWIDTH}≈${TILE_REUSE_H100_PEAK_BALANCE_TEXT} FLOP/byte · D=HBM：1 远低于 ${TILE_REUSE_H100_PEAK_BALANCE_TEXT}`,
      phoneZh: `H100：${TILE_REUSE_H100_PEAK_TFLOPS}÷${TILE_REUSE_H100_HBM_BANDWIDTH}≈${TILE_REUSE_H100_PEAK_BALANCE_TEXT} · D=HBM→1 更低`,
    },
  ];
  const INTENSITY_SHAPES = [
    { id: 'A', dimension: 'Mt × K', phoneDimension: 'Mt×K', rows: TILE_REUSE_A.length, columns: TILE_REUSE_A[0].length },
    { id: 'B', dimension: 'K × Nt', phoneDimension: 'K×Nt', rows: TILE_REUSE_B.length, columns: TILE_REUSE_B[0].length },
    { id: 'C', dimension: 'Mt × Nt', phoneDimension: 'Mt×Nt', rows: TILE_REUSE_A.length, columns: TILE_REUSE_B[0].length },
  ];
  const DOUBLED_K = TILE_REUSE_INNER * 2;
  const DOUBLED_FLOPS = TILE_REUSE_FLOPS * 2;
  const DOUBLED_INPUT_BYTES = TILE_REUSE_INPUT_BYTES * 2;
  const shapeResultAction = (candidate: (typeof TILE_REUSE_SHAPE_CANDIDATES)[number]): Localized => ({
    en: `${candidate.mt} × ${candidate.nt}: ${candidate.outputs} outputs, ${candidate.flops} FLOPs and ${candidate.intensity} FLOP/byte.`,
    phoneEn: `${candidate.mt}×${candidate.nt}: ${candidate.outputs} outputs · ${candidate.flops} FLOPs · I=${candidate.intensity}`,
    zh: `${candidate.mt} × ${candidate.nt}：${candidate.outputs} 个输出、${candidate.flops} FLOPs，I = ${candidate.intensity}。`,
    phoneZh: `${candidate.mt}×${candidate.nt}：${candidate.outputs} 输出 · ${candidate.flops} FLOPs · I=${candidate.intensity}`,
  });
  const shapeActions: Localized[] = [
    { en: 'At a fixed 32-byte input budget, compare output shapes. Can any positive shape beat the square?', phoneEn: '32-byte input budget · compare shapes', zh: '固定 32-byte 输入预算，比较输出形状。哪种正整数形状能超过方形？', phoneZh: '32-byte 输入预算 · 比较形状' },
    ...TILE_REUSE_SHAPE_CANDIDATES.map(shapeResultAction),
    { en: `(Mt − ${TILE_REUSE_SHAPE_SUM / 2})² ≥ 0; it is 0 at Mt = Nt = ${TILE_REUSE_SHAPE_SUM / 2}.`, phoneEn: `(Mt−${TILE_REUSE_SHAPE_SUM / 2})² ≥ 0 · zero at ${TILE_REUSE_SHAPE_SQUARE.mt}×${TILE_REUSE_SHAPE_SQUARE.nt}`, zh: `(Mt − ${TILE_REUSE_SHAPE_SUM / 2})² ≥ 0，在 Mt = Nt = ${TILE_REUSE_SHAPE_SUM / 2} 时为 0。`, phoneZh: `(Mt−${TILE_REUSE_SHAPE_SUM / 2})² ≥ 0 · ${TILE_REUSE_SHAPE_SQUARE.mt}×${TILE_REUSE_SHAPE_SQUARE.nt} 时为 0` },
  ];
  const l2Actions: Localized[] = [
    { en: 'Two 4×4 output tiles share input A0. Their B inputs differ.', phoneEn: 'C0 and C1 share A0; B0 ≠ B1', zh: '两个 4×4 输出 tile 共用输入 A0，但 B 输入不同。', phoneZh: 'C0、C1 共用 A0；B0 ≠ B1' },
    { en: 'Tile 0 reads A0 and B0 from HBM: 16 + 16 = 32 bytes. L2 keeps A0.', phoneEn: 'C0: HBM reads 32 bytes; L2 keeps A0', zh: 'C0 从 HBM 读取 A0 和 B0：16 + 16 = 32 bytes。L2 留下 A0。', phoneZh: 'C0：HBM 读 32 bytes；L2 留下 A0' },
    { en: 'Tile 1 needs A0 again, plus a different B1.', phoneEn: 'C1 needs A0 and B1', zh: 'C1 再次需要 A0，还需要不同的 B1。', phoneZh: 'C1 需要 A0 和 B1' },
    { en: 'A0 comes from L2. Only B1 adds 16 HBM bytes.', phoneEn: 'A0 hits L2; B1 adds 16 bytes', zh: 'A0 从 L2 读取。只有 B1 再从 HBM 增加 16 bytes。', phoneZh: 'A0 命中 L2；B1 从 HBM 加 16 bytes' },
    { en: 'Miss and hit are separate outcomes, not successive runs. Hit saves 16 of 64 HBM bytes = 25%.', phoneEn: 'A/B cases · save 16 HBM bytes = 25%', zh: '未命中和命中是两个独立结果，不是先后两次运行。命中少读 16 bytes，即 25%。', phoneZh: '两种结果 · HBM 少读 16 bytes = 25%' },
    {
      en: `H100: ${TILE_REUSE_H100_PEAK_TFLOPS}÷${TILE_REUSE_H100_HBM_BANDWIDTH}≈${TILE_REUSE_H100_PEAK_BALANCE_TEXT} FLOP/byte · hit I(HBM)=2.67 far below ${TILE_REUSE_H100_PEAK_BALANCE_TEXT}`,
      phoneEn: `H100:${TILE_REUSE_H100_PEAK_TFLOPS}÷${TILE_REUSE_H100_HBM_BANDWIDTH}≈${TILE_REUSE_H100_PEAK_BALANCE_TEXT}·I(HBM)=2.67 below`,
      zh: `H100：${TILE_REUSE_H100_PEAK_TFLOPS}÷${TILE_REUSE_H100_HBM_BANDWIDTH}≈${TILE_REUSE_H100_PEAK_BALANCE_TEXT} FLOP/byte · 命中 I(HBM)=2.67 远低于 ${TILE_REUSE_H100_PEAK_BALANCE_TEXT}`,
      phoneZh: `H100:${TILE_REUSE_H100_PEAK_TFLOPS}÷${TILE_REUSE_H100_HBM_BANDWIDTH}≈${TILE_REUSE_H100_PEAK_BALANCE_TEXT}·I(HBM)=2.67更低`,
    },
  ];
  const steps = [
    {
      caption: `Both paths do ${TILE_REUSE_FLOPS} FLOPs. Tile reuse halves the logical input-byte account: ${TILE_REUSE_NAIVE_BYTES} bytes → ${TILE_REUSE_INPUT_BYTES} bytes.`,
      captionZh: `同样 ${TILE_REUSE_FLOPS} FLOPs。tile 复用让逻辑输入账减半：${TILE_REUSE_NAIVE_BYTES} bytes → ${TILE_REUSE_INPUT_BYTES} bytes。`,
      actions: reuseActions, desktopH: 600, phoneH: 390,
    },
    {
      caption: `Arithmetic intensity is FLOPs divided by input bytes. This reused tile gets ${TILE_REUSE_FLOPS} ÷ ${TILE_REUSE_INPUT_BYTES} = ${TILE_REUSE_ARITHMETIC_INTENSITY} FLOP/byte.`,
      captionZh: `算术强度是 FLOPs 除以输入字节。这个复用 tile 是 ${TILE_REUSE_FLOPS} ÷ ${TILE_REUSE_INPUT_BYTES} = ${TILE_REUSE_ARITHMETIC_INTENSITY} FLOP/byte。`,
      actions: intensityActions, desktopH: 600, phoneH: 390,
    },
    {
      caption: `At a fixed ${TILE_REUSE_SHAPE_SQUARE.inputBytes}-byte input budget, compare four output shapes. The ${TILE_REUSE_SHAPE_SQUARE.mt} × ${TILE_REUSE_SHAPE_SQUARE.nt} square makes ${TILE_REUSE_SHAPE_SQUARE.outputs} outputs and the highest intensity, ${TILE_REUSE_SHAPE_SQUARE.intensity} FLOP/byte.`,
      captionZh: `固定 ${TILE_REUSE_SHAPE_SQUARE.inputBytes}-byte 输入预算，比较四种输出形状。${TILE_REUSE_SHAPE_SQUARE.mt} × ${TILE_REUSE_SHAPE_SQUARE.nt} 方形输出最多，I 也最高：${TILE_REUSE_SHAPE_SQUARE.flops}÷${TILE_REUSE_SHAPE_SQUARE.inputBytes}=${TILE_REUSE_SHAPE_SQUARE.intensity}。`,
      actions: shapeActions, desktopH: 600, phoneH: 390,
    },
    {
      caption: `Output tiles C0 and C1 share input A0 but use different B inputs. An L2 hit cuts HBM reads from ${TILE_REUSE_L2_MISS_HBM_BYTES} to ${TILE_REUSE_L2_HIT_HBM_BYTES} bytes: ${TILE_REUSE_L2_SAVING_PERCENT}% fewer.`,
      captionZh: `输出 tile C0 和 C1 共用输入 A0，但使用不同的 B 输入。L2 命中让 HBM 读取从 ${TILE_REUSE_L2_MISS_HBM_BYTES} 降为 ${TILE_REUSE_L2_HIT_HBM_BYTES} bytes，少了 ${TILE_REUSE_L2_SAVING_PERCENT}%。`,
      actions: l2Actions, desktopH: 600, phoneH: 390,
    },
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

  const PHASE_MS = 1600, REST_MS = 6000;
  const cur = $derived(steps[step]);
  const FINAL_PHASE = $derived(cur.actions.length - 1);
  const caption = $derived(cur.caption);
  const captionZh = $derived(cur.captionZh);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? cur.phoneH : cur.desktopH);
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
      const ms = count * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });

  const current = $derived(cur.actions[Math.min(phase, FINAL_PHASE)]);
  const actionText = $derived(phone && (current.phoneEn || current.phoneZh) ? t(current.phoneEn ?? current.en, current.phoneZh ?? current.zh) : t(current.en, current.zh));
  const activeIndex = $derived(phase === 0 ? -1 : Math.min(phase - 1, TILE_REUSE_PHASES.length - 1));
  const active = $derived(activeIndex >= 0 ? TILE_REUSE_PHASES[activeIndex] : null);
  const naiveValues = $derived(active?.naiveValues ?? 0);
  const loadedValues = $derived(active?.loadedValues ?? 0);
  const newValues = $derived(active?.newValues ?? 0);
  const indexedTerms = $derived(active?.products.map((product) => `A${product.aRow}${product.aColumn}(${product.aValue})×B${product.bRow}${product.bColumn}(${product.bValue})`) ?? []);
  const formulaLead = $derived(active ? `C${active.row}${active.column} = 0 + ${indexedTerms[0]} ` : 'C[i,j] = A[i,0]×B[0,j] + A[i,1]×B[1,j]');
  const formulaTail = $derived(active ? `+ ${indexedTerms.slice(1).join(' + ')} = ${active.value}` : '');
  const outputValues = $derived(TILE_REUSE_PHASES.map((output) => output.value).join(', '));
  const phoneNote = $derived(phase === 0 ? t('2 bytes/value', '2 bytes/值') : phase === FINAL_PHASE ? t('8 loaded once', '只装入 8 个') : activeIndex === 1 ? t('A row 0 reused', 'A 第 0 行复用') : activeIndex === 2 ? t('B col 0 reused', 'B 第 0 列复用') : activeIndex === 3 ? t('all 8 reused', '8 个值都复用') : t('load 4 values', '装入 4 个值'));

  function outputVisible(row: number, column: number) {
    return activeIndex >= TILE_REUSE_PHASES.findIndex((output) => output.row === row && output.column === column);
  }
  function outputCurrent(row: number, column: number) {
    return active?.row === row && active?.column === column;
  }
  function inputLoaded(side: 'a' | 'b', row: number, column: number) {
    if (activeIndex < 0) return false;
    return TILE_REUSE_PHASES.slice(0, activeIndex + 1).some((output) => output.products.some((product) => side === 'a'
      ? product.aRow === row && product.aColumn === column
      : product.bRow === row && product.bColumn === column));
  }
  function inputCurrent(side: 'a' | 'b', row: number, column: number) {
    return active?.products.some((product) => side === 'a'
      ? product.aRow === row && product.aColumn === column
      : product.bRow === row && product.bColumn === column) ?? false;
  }
  function shapeVisible(index: number) {
    return phase >= index + 1;
  }
  function shapeSelected(index: number) {
    return phase === FINAL_PHASE ? index === TILE_REUSE_SHAPE_CANDIDATES.length - 1 : phase === index + 1;
  }
  function shapeState(index: number) {
    if (phase === FINAL_PHASE && shapeSelected(index)) return 'best';
    if (shapeSelected(index)) return 'current';
    return shapeVisible(index) ? 'complete' : 'waiting';
  }
  const l2HbmBytes = $derived(TILE_REUSE_L2_HBM_BY_PHASE[Math.min(phase, TILE_REUSE_L2_HBM_BY_PHASE.length - 1)]);
  const l2HitBytes = $derived(TILE_REUSE_L2_HITS_BY_PHASE[Math.min(phase, TILE_REUSE_L2_HITS_BY_PHASE.length - 1)]);
  const l2A0State = $derived(phase === 0 ? 'shared' : phase < 3 ? 'retained' : 'reused');
  const l2C0State = $derived(phase >= 1 ? 'done' : 'waiting');
  const l2C1State = $derived(phase >= 3 ? 'done' : phase === 2 ? 'needs-input' : 'waiting');
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={FINAL_PHASE}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? captionZh : caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 230 : 640} y={10} />{/if}
      {#if step === 0}
      <text x={phone ? 8 : 20} y="32" class="title">{phone ? t('Load once, use twice', '装入一次，用两次') : t('Load once, use each value twice', '装入一次，每个值用两次')}</text>
      <text x={phone ? 8 : 20} y="56" class="label">{phone ? t('tile=block · i=row,j=col,k=inner', 'tile=矩阵块 · i=行,j=列,k=内层') : t('tile = small matrix block · FLOP = multiply or add · i = row · j = column · k = inner', 'tile = 小矩阵块 · FLOP = 乘法或加法 · i = 行 · j = 列 · k = 内层')}</text>
      <text data-mech={phone && phase === FINAL_PHASE ? 'recap' : undefined} x={phone ? 8 : 20} y="82" class="action">{actionText}</text>

      {#each [{ id: 'naive', x: phone ? 6 : 20 }, { id: 'reuse', x: phone ? 154 : 370 }] as panel}
        {@const panelW = phone ? 140 : 330}
        {@const cell = phone ? 16 : 44}
        {@const aX = panel.x + (phone ? 8 : 18)}
        {@const bX = panel.x + (phone ? 56 : 128)}
        {@const cX = panel.x + (phone ? 104 : 238)}
        {@const gridY = phone ? 142 : 170}
        <rect x={panel.x} y={phone ? 92 : 106} width={panelW} height={phone ? 176 : 370} rx="12" fill="var(--panel)" stroke="var(--line)" />
        <text data-mech={panel.id === 'reuse' ? 'logical-account' : undefined} data-state={panel.id === 'reuse' ? 'distinct-values' : undefined} x={panel.x + (phone ? 8 : 16)} y={phone ? 112 : 132} class="boxtitle">{panel.id === 'naive' ? t('READ AGAIN', '每次重读') : phone ? t('LOGICAL A+B · ONCE', '逻辑账 · 不同 A+B') : t('LOGICAL LOAD-ONCE · DISTINCT A+B', '逻辑账 · 不同 A+B 各计一次')}</text>
        <text x={aX} y={gridY - 10} class="tag">A[i,k]</text>
        <text x={bX} y={gridY - 10} class="tag">B[k,j]</text>
        <text x={cX} y={gridY - 10} class="tag">C[i,j]</text>
        {#each TILE_REUSE_A as row, i}
          {#each row as value, j}
            {@const selected = panel.id === 'naive' ? inputCurrent('a', i, j) : inputLoaded('a', i, j)}
            <rect x={aX + j * cell} y={gridY + i * cell} width={cell} height={cell} fill={panel.id === 'reuse' && !inputCurrent('a', i, j) ? 'var(--bg)' : selected ? 'var(--accent-soft)' : 'var(--bg)'} stroke={inputCurrent('a', i, j) ? 'var(--accent)' : 'var(--line)'} stroke-width={inputCurrent('a', i, j) ? 2.5 : 1} />
            {#if panel.id === 'reuse' && selected && !inputCurrent('a', i, j)}
              <rect data-mech="loaded-cell" data-id={`a-${i}-${j}`} data-state="loaded" x={aX + j * cell + 3} y={gridY + i * cell + 3} width={cell - 6} height={cell - 6} fill="none" stroke="var(--accent)" stroke-dasharray="2 2" />
            {/if}
            <text x={aX + j * cell + cell / 2} y={gridY + i * cell + cell / 2 + (phone ? 4 : 5)} class="mono" text-anchor="middle">{value}</text>
          {/each}
        {/each}
        {#each TILE_REUSE_B as row, i}
          {#each row as value, j}
            {@const selected = panel.id === 'naive' ? inputCurrent('b', i, j) : inputLoaded('b', i, j)}
            <rect x={bX + j * cell} y={gridY + i * cell} width={cell} height={cell} fill={panel.id === 'reuse' && !inputCurrent('b', i, j) ? 'var(--bg)' : selected ? 'var(--accent-soft)' : 'var(--bg)'} stroke={inputCurrent('b', i, j) ? 'var(--accent)' : 'var(--line)'} stroke-width={inputCurrent('b', i, j) ? 2.5 : 1} />
            {#if panel.id === 'reuse' && selected && !inputCurrent('b', i, j)}
              <rect data-mech="loaded-cell" data-id={`b-${i}-${j}`} data-state="loaded" x={bX + j * cell + 3} y={gridY + i * cell + 3} width={cell - 6} height={cell - 6} fill="none" stroke="var(--accent)" stroke-dasharray="2 2" />
            {/if}
            <text x={bX + j * cell + cell / 2} y={gridY + i * cell + cell / 2 + (phone ? 4 : 5)} class="mono" text-anchor="middle">{value}</text>
          {/each}
        {/each}
        {#each TILE_REUSE_PHASES as output}
          {@const visible = outputVisible(output.row, output.column)}
          {@const selected = outputCurrent(output.row, output.column)}
          <rect x={cX + output.column * cell} y={gridY + output.row * cell} width={cell} height={cell} fill={selected ? 'var(--accent-soft)' : 'var(--bg)'} stroke={selected ? 'var(--accent)' : 'var(--line)'} stroke-width={selected ? 2.5 : 1} />
          {#if visible}
            <text data-mech="output" data-id={`${panel.id}-${output.row}-${output.column}`} x={cX + output.column * cell + cell / 2} y={gridY + output.row * cell + cell / 2 + (phone ? 4 : 5)} class="mono" text-anchor="middle">{output.value}</text>
          {:else}
            <text x={cX + output.column * cell + cell / 2} y={gridY + output.row * cell + cell / 2 + (phone ? 4 : 5)} class="mono" text-anchor="middle">?</text>
          {/if}
        {/each}

        {#if !phone}
          <g data-mech="reuse-formula" data-id={`formula-${panel.id}`}>
            <text x={panel.x + 16} y="290" class="small">{formulaLead}</text>
            <text x={panel.x + 16} y="316" class="small">{formulaTail}{active ? t(' · 2× + 2+ = 4 FLOPs', ' · 2× + 2+ = 4 FLOPs') : t('2 multiplies + 2 adds = 4 FLOPs per output', '每个输出：2 次乘法 + 2 次加法 = 4 FLOPs')}</text>
          </g>
          <text data-mech={`${panel.id}-counter`} data-values={panel.id === 'naive' ? naiveValues : loadedValues} x={panel.x + 16} y="348" class="total">{panel.id === 'naive' ? t(`values read: ${naiveValues}`, `已读输入值：${naiveValues}`) : t(`new +${newValues} · loaded ${loadedValues}`, `新增 +${newValues} · 已装 ${loadedValues}`)}</text>
          <text x={panel.x + 16} y="376" class="small">{panel.id === 'naive' ? t('4 input reads for every output', '每个输出都读 4 个输入值') : phase === 0 ? t('nothing loaded yet', '还没有装入') : activeIndex === 0 ? t('load A row 0 + B column 0', '装入 A 第 0 行和 B 第 0 列') : activeIndex === 1 ? t('A row 0 reused · load B column 1', '复用 A 第 0 行，装入 B 第 1 列') : activeIndex === 2 ? t('B column 0 reused · load A row 1', '复用 B 第 0 列，装入 A 第 1 行') : activeIndex === 3 ? t('both inputs already loaded', '两份输入都已装好') : t('all 8 values loaded once', '8 个值都只装一次')}</text>
          <text x={panel.x + 16} y="404" class="tag">{t(`outputs: ${Math.max(activeIndex + 1, 0)} / 4`, `输出：${Math.max(activeIndex + 1, 0)} / 4`)}</text>
          <text data-mech="byte-account" data-id={panel.id} data-values={panel.id === 'naive' ? naiveValues : loadedValues} data-bytes={(panel.id === 'naive' ? naiveValues : loadedValues) * TILE_REUSE_BYTES_PER_VALUE} x={panel.x + 16} y="432" class="small">{t(`${panel.id === 'naive' ? naiveValues : loadedValues} values × ${TILE_REUSE_BYTES_PER_VALUE} bytes/value = ${(panel.id === 'naive' ? naiveValues : loadedValues) * TILE_REUSE_BYTES_PER_VALUE} bytes`, `${panel.id === 'naive' ? naiveValues : loadedValues} 个值 × ${TILE_REUSE_BYTES_PER_VALUE} bytes/值 = ${(panel.id === 'naive' ? naiveValues : loadedValues) * TILE_REUSE_BYTES_PER_VALUE} bytes`)}</text>
          <rect x={panel.x + 16} y="444" width="280" height="12" rx="4" fill="var(--bg)" stroke="var(--line)" />
          <rect data-mech="byte-bar" data-id={panel.id} data-values={panel.id === 'naive' ? naiveValues : loadedValues} x={panel.x + 16} y="444" width={280 * ((panel.id === 'naive' ? naiveValues : loadedValues) * TILE_REUSE_BYTES_PER_VALUE) / TILE_REUSE_NAIVE_BYTES} height="12" rx="4" fill="var(--fg)" />
        {:else}
          <text x={panel.x + 8} y="194" class="mono">{active ? `C${active.row}${active.column}=${active.value}` : 'C=A×B'}</text>
          <text data-mech={`${panel.id}-counter`} data-values={panel.id === 'naive' ? naiveValues : loadedValues} x={panel.x + 8} y="218" class="total">{panel.id === 'naive' ? `read ${naiveValues}` : `+${newValues} · distinct ${loadedValues}`}</text>
          <text x={panel.x + 8} y="240" class="small">{panel.id === 'naive' ? t('4 per output', '每个输出 4 个') : phoneNote}</text>
          <text x={panel.x + 8} y="264" class="tag">{Math.max(activeIndex + 1, 0)} / 4</text>
        {/if}
      {/each}

      {#if !phone}
        <text x="360" y="510" class="total" text-anchor="middle">{t(`4 outputs × 4 FLOPs = ${TILE_REUSE_FLOPS} FLOPs · same C`, `4 个输出 × 4 FLOPs = ${TILE_REUSE_FLOPS} FLOPs · 同样的 C`)}</text>
        {#if phase === FINAL_PHASE}
          <text data-mech="recap" x="360" y="534" class="mono" text-anchor="middle">{TILE_REUSE_INPUT_BYTES} bytes = 0.5 × {TILE_REUSE_NAIVE_BYTES} bytes</text>
        {:else}
          <text x="360" y="534" class="mono" text-anchor="middle">C = [{outputValues}]</text>
        {/if}
      {:else}
        <text data-mech="byte-account" data-id="naive" data-values={naiveValues} data-bytes={naiveValues * TILE_REUSE_BYTES_PER_VALUE} x="8" y="300" class="small">{t(`again: ${naiveValues} values × ${TILE_REUSE_BYTES_PER_VALUE} = ${naiveValues * TILE_REUSE_BYTES_PER_VALUE} bytes`, `重读：${naiveValues} 个值 × ${TILE_REUSE_BYTES_PER_VALUE} = ${naiveValues * TILE_REUSE_BYTES_PER_VALUE} bytes`)}</text>
        <rect x="170" y="290" width="62" height="10" rx="4" fill="var(--bg)" stroke="var(--line)" />
        <rect data-mech="byte-bar" data-id="naive" data-values={naiveValues} x="170" y="290" width={62 * (naiveValues * TILE_REUSE_BYTES_PER_VALUE) / TILE_REUSE_NAIVE_BYTES} height="10" rx="4" fill="var(--fg)" />
        <text data-mech="byte-account" data-id="reuse" data-values={loadedValues} data-bytes={loadedValues * TILE_REUSE_BYTES_PER_VALUE} x="8" y="322" class="small">{t(`once: ${loadedValues} values × ${TILE_REUSE_BYTES_PER_VALUE} = ${loadedValues * TILE_REUSE_BYTES_PER_VALUE} bytes`, `只装一次：${loadedValues} 个值 × ${TILE_REUSE_BYTES_PER_VALUE} = ${loadedValues * TILE_REUSE_BYTES_PER_VALUE} bytes`)}</text>
        <rect x="170" y="312" width="62" height="10" rx="4" fill="var(--bg)" stroke="var(--line)" />
        <rect data-mech="byte-bar" data-id="reuse" data-values={loadedValues} x="170" y="312" width={62 * (loadedValues * TILE_REUSE_BYTES_PER_VALUE) / TILE_REUSE_NAIVE_BYTES} height="10" rx="4" fill="var(--fg)" />
        <g data-mech="reuse-formula" data-id="formula-phone">
          <text x="8" y="342" class="small">{formulaLead}</text>
          <text x="8" y="362" class="small">{formulaTail}</text>
        </g>
      {/if}
      {#if active}
        <g data-mech="current-legend">
          <rect x={phone ? 112 : 20} y={phone ? 270 : 548} width="12" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 130 : 40} y={phone ? 282 : 559} class="legend">{phone ? t('current', '当前') : t('current output and its inputs', '当前输出和它的输入')}</text>
        </g>
      {/if}
      {#if activeIndex >= 1}
        <g data-mech="kept-legend">
          <rect x={phone ? 185 : 330} y={phone ? 270 : 548} width="12" height="12" rx="2" fill="var(--bg)" stroke="var(--accent)" stroke-dasharray="2 2" />
          <text x={phone ? 203 : 350} y={phone ? 282 : 559} class="legend">{phone ? t('kept', '已留') : t('loaded earlier for reuse', '早先装入，留待复用')}</text>
        </g>
      {/if}
      {#if phone}
        <text x="150" y="380" class="footnote" text-anchor="middle">{t('logical counts · no memory level or transfer path · no GPU', '逻辑计数 · 不指定存储层或搬运路径 · 未运行 GPU')}</text>
      {:else}
        <text x="360" y="578" class="footnote" text-anchor="middle">{t('constructed matrices · logical counts · no memory level or transfer path drawn', '构造矩阵 · 逻辑计数 · 不指定存储层，也不画搬运路径')}</text>
        <text x="360" y="594" class="footnote" text-anchor="middle">{t('Awesome d1f309 · no model or GPU run', 'Awesome d1f309 · 未运行模型或 GPU')}</text>
      {/if}
      {:else if step === 1 && !phone}
        <text x="20" y="32" class="title">{t('Arithmetic intensity: math per input byte', '算术强度：每个输入字节的计算量')}</text>
        <text x="20" y="56" class="label">{t('I = FLOPs ÷ input bytes · one FLOP = one multiply or one add', 'I = FLOPs ÷ 输入字节 · 一次乘法或一次加法各算 1 FLOP')}</text>
        <text data-mech={phase === FINAL_PHASE ? 'h100-peak-model' : undefined} x="20" y="82" class="action">{actionText}</text>

        <rect data-tile-panel x="20" y="106" width="250" height="340" rx="12" fill="var(--panel)" stroke="var(--line)" />
        <text x="36" y="132" class="boxtitle">{t('STEP 1 TILE · A × B = C', '第 1 步 tile · A × B = C')}</text>
        {#each INTENSITY_SHAPES as shape, shapeIndex}
          {@const shapeX = 44 + shapeIndex * 78}
          <g data-mech="matrix-shape" data-id={shape.id} data-state="shown" data-values={`${shape.rows}x${shape.columns}`}>
            <text x={shapeX + 18} y="156" class="tag" text-anchor="middle">{shape.id} = {shape.dimension}</text>
            {#each Array(shape.rows) as _, row}
              {#each Array(shape.columns) as _, column}
                <rect data-mech="matrix-cell" data-id={`${shape.id}-${row}-${column}`} x={shapeX + column * 18} y={168 + row * 18} width="18" height="18" fill="var(--bg)" stroke="var(--line)" />
              {/each}
            {/each}
          </g>
        {/each}
        <text x="101" y="192" class="mono" text-anchor="middle">×</text>
        <text x="179" y="192" class="mono" text-anchor="middle">=</text>
        <text data-dimension-role="Mt" x="36" y="218" class="small">{t('Mt: A and C rows', 'Mt：A 和 C 的行数')}</text>
        <text data-dimension-role="Nt" x="36" y="238" class="small">{t('Nt: B and C columns', 'Nt：B 和 C 的列数')}</text>
        <text x="36" y="258" class="small">{t('K = A columns = B rows', 'K = A 的列数 = B 的行数')}</text>
        <text x="36" y="278" class="small">{t('= products per C output', '= 每个 C 输出的乘积数')}</text>
        <text x="36" y="298" class="mono">Mt=Nt=K={TILE_REUSE_INNER} · b={TILE_REUSE_BYTES_PER_VALUE} {t('bytes/value', 'bytes/值')}</text>
        {#if phase >= 4}
          <g data-mech="intensity-k-check" data-state="checked">
            <rect x="36" y="312" width="218" height="112" rx="8" fill="var(--bg)" stroke={phase === FINAL_PHASE ? 'var(--line)' : 'var(--accent)'} stroke-width={phase === FINAL_PHASE ? 1 : 2} />
            <text x="46" y="336" class="mono">K: {TILE_REUSE_INNER} → {DOUBLED_K} · {t('Mt,Nt,b fixed', 'Mt、Nt、b 不变')}</text>
            <text x="46" y="360" class="mono">F: {TILE_REUSE_FLOPS} → {DOUBLED_FLOPS} FLOPs</text>
            <text x="46" y="384" class="mono">D: {TILE_REUSE_INPUT_BYTES} → {DOUBLED_INPUT_BYTES} bytes</text>
            <text x="46" y="408" class="mono">I = {TILE_REUSE_FLOPS}÷{TILE_REUSE_INPUT_BYTES} = {DOUBLED_FLOPS}÷{DOUBLED_INPUT_BYTES} = {TILE_REUSE_ARITHMETIC_INTENSITY}</text>
          </g>
        {/if}
        {#if phase >= 1}
          <g data-mech="current-calculation-legend">
            <rect x="36" y="432" width="12" height="12" rx="2" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
            <text x="56" y="443" class="legend">{t('current calculation', '当前计算')}</text>
          </g>
        {/if}

        <rect data-derive-panel x="290" y="106" width="410" height="340" rx="12" fill="var(--panel)" stroke="var(--line)" />
        <text x="306" y="132" class="boxtitle">{t('DERIVE I = F ÷ D', '推导 I = F ÷ D')}</text>
        <rect x="306" y="146" width="378" height="78" rx="8" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2.5 : 1} />
        <g data-mech="intensity-work" data-state={phase >= 1 ? 'derived' : 'pending'}>
          <text x="320" y="170" class="boxtitle">{t('WORK · FLOPs', '计算量 · FLOPs')}</text>
          <text x="320" y="194" class="mono">F = 2·Mt·Nt·K</text>
          <text x="520" y="194" class="mono">{phase >= 1 ? '= 2·2·2·2 = 16 FLOPs' : 'Mt = Nt = K = 2'}</text>
        </g>
        <rect x="306" y="234" width="378" height="78" rx="8" fill="var(--bg)" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 2.5 : 1} />
        <g data-mech="intensity-bytes" data-state={phase >= 2 ? 'derived' : 'pending'}>
          <text x="320" y="258" class="boxtitle">{t('INPUT · bytes', '输入 · bytes')}</text>
          <text x="320" y="282" class="mono">D = b·(Mt+Nt)·K</text>
          <text x="510" y="282" class="mono">{phase >= 2 ? '= 2·(2+2)·2 = 16 bytes' : 'b = 2 bytes/value'}</text>
        </g>
        <rect x="306" y="322" width="378" height="112" rx="8" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 3 && phase < FINAL_PHASE ? 2.5 : 1} />
        <g data-mech="intensity-ratio" data-state={phase >= 3 ? 'derived' : 'pending'}>
          <text x="320" y="346" class="boxtitle">{t('ARITHMETIC INTENSITY', '算术强度')}</text>
          <text x="320" y="372" class="mono">{phase >= 3 ? 'I = [2·Mt·Nt·K] ÷ [b·(Mt+Nt)·K]' : 'I = F ÷ D'}</text>
          {#if phase < 3}<text x="320" y="400" class="small">{t('FLOPs for each input byte', '每个输入字节对应的 FLOPs')}</text>{/if}
          {#if phase >= 4}
            <text data-mech="intensity-cancel" x="320" y="400" class="mono">K ÷ K = 1 → I = 2·Mt·Nt ÷ [b·(Mt+Nt)]</text>
          {/if}
          {#if phase === FINAL_PHASE}
            <text data-mech="intensity-substitution" x="320" y="424" class="mono">= 2·2·2 ÷ [2·(2+2)] = {TILE_REUSE_ARITHMETIC_INTENSITY} FLOP/byte</text>
          {/if}
        </g>

        <rect x="20" y="466" width="330" height="66" rx="10" fill="var(--panel)" stroke="var(--line)" />
        <text x="36" y="490" class="boxtitle">{t('READ AGAIN', '每次重读')}</text>
        <text x="36" y="516" class="mono">{phase >= 3 ? `${TILE_REUSE_FLOPS} FLOPs ÷ ${TILE_REUSE_NAIVE_BYTES} bytes = ${TILE_REUSE_NAIVE_ARITHMETIC_INTENSITY} FLOP/byte` : t('waiting for F and D', '等待 F 和 D')}</text>
        <rect x="370" y="466" width="330" height="66" rx="10" fill="var(--panel)" stroke={phase === FINAL_PHASE ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === FINAL_PHASE ? 2.5 : 1} />
        <text x="386" y="490" class="boxtitle">{t('LOAD ONCE', '只装一次')}</text>
        {#if phase >= 3}
          <text data-mech="intensity-result" data-state="derived" x="386" y="516" class="mono">{TILE_REUSE_FLOPS} FLOPs ÷ {TILE_REUSE_INPUT_BYTES} bytes = {TILE_REUSE_ARITHMETIC_INTENSITY} FLOP/byte</text>
        {:else}
          <text x="386" y="516" class="mono">{t('waiting for F and D', '等待 F 和 D')}</text>
        {/if}
        <text x="360" y="558" class="tag" text-anchor="middle">{t('Next: which Mt × Nt shape gives more FLOPs per byte?', '下一步：哪种 Mt × Nt 形状给出更多 FLOPs/byte？')}</text>
        <text x="360" y="578" class="footnote" text-anchor="middle">{t('constructed account · arithmetic intensity is not a timing measurement', '构造账 · 算术强度不是耗时测量')}</text>
        <text x="360" y="594" class="footnote" text-anchor="middle">{t('Awesome d1f309 · no model or GPU run', 'Awesome d1f309 · 未运行模型或 GPU')}</text>
      {:else if step === 1}
        <text x="8" y="28" class="title">{t('Arithmetic intensity', '算术强度')}</text>
        <text x="8" y="48" class="label">I = FLOPs ÷ {t('input bytes', '输入字节')}</text>
        {#if phase >= 1}
          <g data-mech="current-calculation-legend">
            <rect x="210" y="38" width="10" height="10" rx="2" fill="var(--bg)" stroke="var(--accent)" stroke-width="2" />
            <text x="226" y="48" class="legend">{t('current', '当前')}</text>
          </g>
        {/if}
        <text data-mech={phase === FINAL_PHASE ? 'h100-peak-model' : undefined} x="8" y="72" class="action">{actionText}</text>

        <rect x="6" y="84" width="288" height="68" rx="9" fill="var(--panel)" stroke="var(--line)" />
        {#each INTENSITY_SHAPES as shape, shapeIndex}
          {@const shapeX = 14 + shapeIndex * 48}
          <g data-mech="matrix-shape" data-id={shape.id} data-state="shown" data-values={`${shape.rows}x${shape.columns}`}>
            <text x={shapeX + 8} y="96" class="tag" text-anchor="middle">{shape.id}={shape.phoneDimension}</text>
            {#each Array(shape.rows) as _, row}
              {#each Array(shape.columns) as _, column}
                <rect data-mech="matrix-cell" data-id={`${shape.id}-${row}-${column}`} x={shapeX + column * 8} y={104 + row * 8} width="8" height="8" fill="var(--bg)" stroke="var(--line)" />
              {/each}
            {/each}
          </g>
        {/each}
        <text x="46" y="116" class="mono" text-anchor="middle">×</text>
        <text x="94" y="116" class="mono" text-anchor="middle">=</text>
        <text x="142" y="104" class="small">{t('K: A columns, B rows', 'K：A 列，B 行')}</text>
        <text x="142" y="124" class="small">{t('K = products per C', 'K = 每格乘积数')}</text>
        <text x="14" y="144" class="small">{t('Mt=C rows', 'Mt=C 行数')}</text>
        <text x="100" y="144" class="small">{t('Nt=C columns', 'Nt=C 列数')}</text>
        <text x="212" y="144" class="small">b={TILE_REUSE_BYTES_PER_VALUE} bytes</text>

        <rect x="6" y="160" width="140" height="40" rx="8" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2.5 : 1} />
        <g data-mech="intensity-work" data-state={phase >= 1 ? 'derived' : 'pending'}>
          <text x="14" y="176" class="mono">F=2·Mt·Nt·K</text>
          <text x="14" y="194" class="mono">{phase >= 1 ? '= 16 FLOPs' : 'Mt=Nt=K=2'}</text>
        </g>
        <rect x="154" y="160" width="140" height="40" rx="8" fill="var(--bg)" stroke={phase === 2 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 2 ? 2.5 : 1} />
        <g data-mech="intensity-bytes" data-state={phase >= 2 ? 'derived' : 'pending'}>
          <text x="162" y="176" class="mono">D=b·(Mt+Nt)·K</text>
          <text x="162" y="194" class="mono">{phase >= 2 ? '= 16 bytes' : 'b=2 bytes/value'}</text>
        </g>

        <rect x="6" y="208" width="288" height="100" rx="8" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 3 && phase < FINAL_PHASE ? 2.5 : 1} />
        <g data-mech="intensity-ratio" data-state={phase >= 3 ? 'derived' : 'pending'}>
          <text x="14" y="222" class="mono">{phase >= 3 ? 'I=2·Mt·Nt·K ÷ [b·(Mt+Nt)·K]' : 'I = F ÷ D'}</text>
          {#if phase < 3}<text x="14" y="240" class="small">{t('FLOPs for each input byte', '每个输入字节的 FLOPs')}</text>{/if}
          {#if phase >= 4}
            <g data-mech="intensity-k-check" data-state="checked">
              <text x="14" y="240" class="mono">K:{TILE_REUSE_INNER}→{DOUBLED_K} · {t('Mt,Nt,b fixed', 'Mt、Nt、b 不变')}</text>
              <text x="14" y="258" class="mono">F:{TILE_REUSE_FLOPS}→{DOUBLED_FLOPS} · D:{TILE_REUSE_INPUT_BYTES}→{DOUBLED_INPUT_BYTES}</text>
              <text data-mech="intensity-cancel" x="14" y="276" class="mono">K÷K=1 → I=2·Mt·Nt/[b·(Mt+Nt)]</text>
            </g>
          {:else if phase >= 3}
            <text x="14" y="240" class="mono">= 16÷16={TILE_REUSE_ARITHMETIC_INTENSITY} FLOP/byte</text>
          {/if}
          {#if phase === FINAL_PHASE}
            <text data-mech="intensity-substitution" x="14" y="294" class="mono">= 2·2·2 ÷ [2·(2+2)] = {TILE_REUSE_ARITHMETIC_INTENSITY} FLOP/byte</text>
          {/if}
        </g>

        <rect x="6" y="312" width="288" height="18" rx="6" fill="var(--panel)" stroke="var(--line)" />
        <text x="14" y="321" class="mono">{phase >= 3 ? `again: 16÷32=${TILE_REUSE_NAIVE_ARITHMETIC_INTENSITY} FLOP/byte` : t('again: waiting for F and D', '重读：等待 F 和 D')}</text>
        <rect x="6" y="334" width="288" height="18" rx="6" fill="var(--panel)" stroke={phase === FINAL_PHASE ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === FINAL_PHASE ? 2.5 : 1} />
        {#if phase >= 3}
          <text data-mech="intensity-result" data-state="derived" x="14" y="343" class="mono">reuse: 16÷16={TILE_REUSE_ARITHMETIC_INTENSITY} FLOP/byte</text>
        {:else}
          <text x="14" y="343" class="mono">{t('reuse: waiting for F and D', '复用：等待 F 和 D')}</text>
        {/if}
        <text x="150" y="366" class="tag" text-anchor="middle">{t('Next: which Mt × Nt shape raises I?', '下一步：哪种 Mt × Nt 形状提高 I？')}</text>
        <text x="150" y="380" class="footnote" text-anchor="middle">{t('Awesome d1f309 · constructed account · no GPU run', 'Awesome d1f309 · 构造账 · 未运行 GPU')}</text>
      {:else if step === 2 && !phone}
        <text x="20" y="32" class="title">{t('Same input bytes, different tile shapes', '输入字节相同，tile 形状不同')}</text>
        <text x="20" y="56" class="label">{t(`Mt rows · Nt columns · cell = output · K = products/output = ${TILE_REUSE_INNER} · b = ${TILE_REUSE_BYTES_PER_VALUE} bytes/value`, `Mt = 行 · Nt = 列 · 格 = 输出 · K = 每格乘积数 = ${TILE_REUSE_INNER} · b = ${TILE_REUSE_BYTES_PER_VALUE} bytes/值`)}</text>
        <text x="20" y="82" class="action">{actionText}</text>

        <rect x="20" y="100" width="680" height="68" rx="10" fill="var(--panel)" stroke="var(--line)" />
        <text x="36" y="122" class="boxtitle">{t(`FIXED EXPERIMENT · Mt+Nt=${TILE_REUSE_SHAPE_SUM} · K=${TILE_REUSE_INNER} · b=${TILE_REUSE_BYTES_PER_VALUE} bytes/value`, `固定实验 · Mt+Nt=${TILE_REUSE_SHAPE_SUM} · K=${TILE_REUSE_INNER} · b=${TILE_REUSE_BYTES_PER_VALUE} bytes/值`)}</text>
        <text x="36" y="143" class="mono">D = 2 × {TILE_REUSE_SHAPE_SUM} × 2 = 32 bytes · {t('compare output shapes', '比较输出形状')}</text>
        <text x="36" y="163" class="small">{t('Mt,Nt=1,2,3,... · Mt≤Nt (≤ = at most) · swap: same sum+product', 'Mt,Nt=1,2,3,... · Mt≤Nt（≤ = 不超过）· 交换后和、积不变')}</text>
        {#if phase >= 1}
          <g data-mech="shape-legend">
            <rect x="500" y="112" width="12" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="520" y="123" class="legend">{t('selected shape', '当前选中的形状')}</text>
          </g>
        {/if}

        {#each TILE_REUSE_SHAPE_CANDIDATES as candidate, i}
          {@const x = 20 + i * 170}
          {@const selected = shapeSelected(i)}
          {@const visible = shapeVisible(i)}
          {@const cell = 12}
          {@const gridW = candidate.nt * cell}
          {@const gridH = candidate.mt * cell}
          {@const gridX = x + (160 - gridW) / 2}
          {@const gridY = 214 + (66 - gridH) / 2}
          <g data-mech="shape-candidate" data-id={`${candidate.mt}x${candidate.nt}`} data-state={shapeState(i)} data-values={visible ? candidate.intensity : undefined} data-flops={visible ? candidate.flops : undefined} data-bytes={candidate.inputBytes}>
            <rect {x} y="176" width="160" height="238" rx="10" fill="var(--panel)" stroke={selected ? 'var(--accent)' : 'var(--line)'} stroke-width={selected ? 2.5 : 1} />
            <text x={x + 12} y="200" class="boxtitle">{candidate.mt} × {candidate.nt}</text>
            {#each Array(candidate.mt) as _, row}
              {#each Array(candidate.nt) as _, column}
                <rect x={gridX + column * cell} y={gridY + row * cell} width={cell} height={cell} fill={selected ? 'var(--accent-soft)' : 'var(--bg)'} stroke={selected ? 'var(--accent)' : 'var(--line)'} />
              {/each}
            {/each}
            {#if visible}
              <text x={x + 12} y="306" class="small">{candidate.outputs} {t('output cells', '个输出格')}</text>
              <text x={x + 12} y="332" class="mono">F = {candidate.flops} FLOPs</text>
              <text x={x + 12} y="356" class="mono">D = {candidate.inputBytes} bytes</text>
              <text x={x + 12} y="382" class="mono">I = {candidate.flops} ÷ {candidate.inputBytes}</text>
              <text x={x + 12} y="408" class="total">= {candidate.intensity} FLOP/byte</text>
            {:else}
              <text x={x + 12} y="332" class="small">{t('waiting for this shape', '等待这个形状')}</text>
              <text x={x + 12} y="358" class="mono">Mt + Nt = {candidate.mt + candidate.nt}</text>
            {/if}
          </g>
        {/each}

        <rect x="20" y="434" width="680" height="108" rx="10" fill="var(--panel)" stroke={phase === FINAL_PHASE ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === FINAL_PHASE ? 2.5 : 1} />
        <g data-mech="shape-proof" data-state={phase === FINAL_PHASE ? 'proved' : 'waiting'}>
          <text x="36" y="456" class="boxtitle">{phase === FINAL_PHASE ? t(`Nt = ${TILE_REUSE_SHAPE_SUM} − Mt · ² = times itself · ≤ = at most · ≥ = at least`, `Nt = ${TILE_REUSE_SHAPE_SUM} − Mt · ² = 自乘 · ≤ = 最多 · ≥ = 至少`) : t(`PROVE ${TILE_REUSE_SHAPE_SQUARE.mt} × ${TILE_REUSE_SHAPE_SQUARE.nt} HAS THE MOST OUTPUTS`, `证明 ${TILE_REUSE_SHAPE_SQUARE.mt} × ${TILE_REUSE_SHAPE_SQUARE.nt} 的输出最多`)}</text>
          {#if phase === FINAL_PHASE}
            <text x="36" y="480" class="mono">Mt × Nt = {TILE_REUSE_SHAPE_SUM}Mt − Mt²</text>
            <text x="36" y="504" class="mono">= {TILE_REUSE_SHAPE_SQUARE.outputs} − (Mt − {TILE_REUSE_SHAPE_SUM / 2})² ≤ {TILE_REUSE_SHAPE_SQUARE.outputs}</text>
            <text x="36" y="528" class="total">(Mt − {TILE_REUSE_SHAPE_SUM / 2})² ≥ 0 · {t(`zero at Mt = Nt = ${TILE_REUSE_SHAPE_SUM / 2}`, `在 Mt = Nt = ${TILE_REUSE_SHAPE_SUM / 2} 时为 0`)}</text>
          {:else}
            <text x="36" y="482" class="small">{t('Fixed D,K make more outputs mean higher I, so prove no positive', 'D、K 固定，输出越多 I 越高，所以要证明：和为 8 的')}</text>
            <text x="36" y="508" class="small">{t(`Mt,Nt with sum ${TILE_REUSE_SHAPE_SUM} gives more than ${TILE_REUSE_SHAPE_SQUARE.outputs} outputs.`, `正整数 Mt、Nt 不能超过 ${TILE_REUSE_SHAPE_SQUARE.outputs} 个输出。`)}</text>
          {/if}
        </g>
        <text x="360" y="556" class="tag" text-anchor="middle">{t('Next: what if two tiles need the same A values?', '下一步：如果两个 tile 需要同一组 A 值呢？')}</text>
        <text x="360" y="578" class="footnote" text-anchor="middle">{t('constructed shapes · arithmetic intensity is not a timing measurement', '构造形状 · 算术强度不是耗时测量')}</text>
        <text x="360" y="594" class="footnote" text-anchor="middle">{t('Awesome d1f309 · no model or GPU run', 'Awesome d1f309 · 未运行模型或 GPU')}</text>
      {:else if step === 2}
        <text x="8" y="28" class="title">{t('Mt≤Nt · ≤ = at most', 'Mt≤Nt · ≤ = 不超过')}</text>
        <text x="8" y="48" class="label">{t('Mt,Nt=1,2,3,... · swap: same sum+product', 'Mt,Nt=1,2,3,... · 交换后和、积不变')}</text>
        <text x="8" y="72" class="action">{actionText}</text>

        <rect x="6" y="84" width="288" height="40" rx="8" fill="var(--panel)" stroke="var(--line)" />
        <text x="14" y="101" class="boxtitle">{t(`Mt+Nt=${TILE_REUSE_SHAPE_SUM}·K=${TILE_REUSE_INNER}·b=${TILE_REUSE_BYTES_PER_VALUE}·fixed`, `固定：Mt+Nt=${TILE_REUSE_SHAPE_SUM}·K=${TILE_REUSE_INNER}·b=${TILE_REUSE_BYTES_PER_VALUE}`)}</text>
        <text x="14" y="118" class="mono">D = 2 × {TILE_REUSE_SHAPE_SUM} × 2 = 32 bytes · I: FLOP/byte</text>
        {#if phase >= 1}
          <g data-mech="shape-legend">
            <rect x="196" y="90" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
            <text x="212" y="99" class="legend">{t('selected', '选中')}</text>
          </g>
        {/if}

        {#each TILE_REUSE_SHAPE_CANDIDATES as candidate, i}
          {@const x = 6 + (i % 2) * 148}
          {@const y = 132 + Math.floor(i / 2) * 90}
          {@const selected = shapeSelected(i)}
          {@const visible = shapeVisible(i)}
          {@const cell = 5}
          <g data-mech="shape-candidate" data-id={`${candidate.mt}x${candidate.nt}`} data-state={shapeState(i)} data-values={visible ? candidate.intensity : undefined} data-flops={visible ? candidate.flops : undefined} data-bytes={candidate.inputBytes}>
            <rect {x} {y} width="140" height="84" rx="8" fill="var(--panel)" stroke={selected ? 'var(--accent)' : 'var(--line)'} stroke-width={selected ? 2.5 : 1} />
            <text x={x + 8} y={y + 15} class="boxtitle">{candidate.mt} × {candidate.nt}{visible ? ` = ${candidate.outputs}` : ''}</text>
            {#each Array(candidate.mt) as _, row}
              {#each Array(candidate.nt) as _, column}
                <rect x={x + 8 + column * cell} y={y + 30 + row * cell} width={cell} height={cell} fill={selected ? 'var(--accent-soft)' : 'var(--bg)'} stroke={selected ? 'var(--accent)' : 'var(--line)'} />
              {/each}
            {/each}
            {#if visible}
              <text x={x + 50} y={y + 44} class="mono">{candidate.flops} FLOPs</text>
              <text x={x + (i === TILE_REUSE_SHAPE_CANDIDATES.length - 1 ? 48 : 50)} y={y + 70} class="total">I={candidate.intensity}{i === TILE_REUSE_SHAPE_CANDIDATES.length - 1 ? ' FLOP/byte' : ''}</text>
            {:else}
              <text x={x + 50} y={y + 50} class="small">{t('waiting', '等待')}</text>
            {/if}
          </g>
        {/each}

        <rect x="6" y="312" width="288" height="52" rx="8" fill="var(--panel)" stroke={phase === FINAL_PHASE ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === FINAL_PHASE ? 2.5 : 1} />
        <g data-mech="shape-proof" data-state={phase === FINAL_PHASE ? 'proved' : 'waiting'}>
          {#if phase === FINAL_PHASE}
            <text x="14" y="326" class="mono">Nt = {TILE_REUSE_SHAPE_SUM} − Mt → MtNt = {TILE_REUSE_SHAPE_SUM}Mt − Mt²</text>
            <text x="14" y="344" class="mono">= {TILE_REUSE_SHAPE_SQUARE.outputs} − (Mt − {TILE_REUSE_SHAPE_SUM / 2})² ≤ {TILE_REUSE_SHAPE_SQUARE.outputs}</text>
            <text x="14" y="362" class="mono">{t('² = self×self · ≤ = at most · ≥ = at least', '² = 自乘 · ≤ = 最多 · ≥ = 至少')}</text>
          {:else}
            <text x="14" y="330" class="small">{t('fixed D,K: more outputs → higher I', 'D、K 固定，输出越多 I 越高；证明')}</text>
            <text x="14" y="352" class="small">{t(`prove: no sum-${TILE_REUSE_SHAPE_SUM} pair beats ${TILE_REUSE_SHAPE_SQUARE.outputs} outputs`, `和为 ${TILE_REUSE_SHAPE_SUM} 的正整数对不能超过 ${TILE_REUSE_SHAPE_SQUARE.outputs} 个输出`)}</text>
          {/if}
        </g>
        <text x="150" y="374" class="tag" text-anchor="middle">{t('Next: reuse between tiles', '下一步：tile 之间的复用')}</text>
        <text x="150" y="386" class="footnote" text-anchor="middle">{t('Awesome d1f309 · constructed · no GPU run', 'Awesome d1f309 · 构造例 · 未运行 GPU')}</text>
      {:else if !phone}
        <text x="20" y="32" class="title">{t('Reuse A0: separate miss and hit outcomes', '复用 A0：未命中与命中是独立结果')}</text>
        <text x="20" y="56" class="label">{t('L2 = shared cache · Step 2 I: all input bytes · I(HBM): HBM bytes only, L2 excluded', 'L2 = 共享 cache · 第 2 步 I：全部输入字节 · I(HBM)：只算 HBM bytes，不算 L2')}</text>
        <text data-mech={phase === FINAL_PHASE ? 'h100-peak-model' : undefined} x="20" y="82" class="action">{actionText}</text>

        <rect x="20" y="100" width="680" height="72" rx="10" fill="var(--panel)" stroke="var(--line)" />
        <g data-mech="l2-partition" data-state="shown" data-values="A0×[B0|B1]=[C0|C1]">
          <text data-mech="l2-input" data-id="A0" data-state={l2A0State} data-values={TILE_REUSE_L2_A_BYTES} x="36" y="120" class="mono"><tspan style="fill:var(--accent)">A0</tspan>(4×2) × [B0(2×4) | B1(2×4)] = [C0(4×4) | C1(4×4)]</text>
          <text x="36" y="141" class="mono">B=[B0|B1]: 2×8 · C=[C0|C1]: 4×8 · each input block = {TILE_REUSE_L2_A_BYTES} bytes</text>
          <text x="36" y="162" class="mono">8 values ×2 bytes/value = {TILE_REUSE_L2_A_BYTES} bytes · C0,C1: 64+64 = {TILE_REUSE_L2_TOTAL_FLOPS} FLOPs</text>
        </g>
        <rect x="556" y="111" width="12" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="576" y="122" class="legend">{t('A0 shared', '共用 A0')}</text>

        <rect x="20" y="180" width="190" height="224" rx="10" fill="var(--panel)" stroke="var(--line)" />
        <text x="32" y="204" class="boxtitle">{t('HBM · GLOBAL MEMORY', 'HBM · 全局内存')}</text>
        <text x="32" y="226" class="small">{t('memory L2 copies from', 'L2 从这里复制')}</text>
        <text x="36" y="254" class="mono" style="fill:var(--accent)">A0 · {TILE_REUSE_L2_A_BYTES} bytes</text>
        <text x="36" y="282" class="mono">B0 · {TILE_REUSE_L2_B_BYTES} bytes</text>
        <text x="36" y="310" class="mono">B1 · {TILE_REUSE_L2_B_BYTES} bytes</text>
        <text data-mech="l2-hbm" data-values={l2HbmBytes} x="36" y="382" class="total">HBM = {l2HbmBytes} bytes</text>

        <rect x="265" y="180" width="190" height="224" rx="10" fill="var(--panel)" stroke="var(--line)" />
        <text x="281" y="204" class="boxtitle">{t('L2 · SHARED CACHE', 'L2 · 共享 cache')}</text>
        <text x="281" y="226" class="small">{phase === 0 ? t('copies for later reads', '给之后读取留副本') : phase < 3 ? t('C0 reads → A0 kept', 'C0 读取 → 留下 A0') : t('C0 read → kept → C1 hit', 'C0 读取 → 留下 → C1 命中')}</text>
        {#if phase >= 1}
          <rect data-mech="l2-cache-copy" x="281" y="240" width="158" height="58" rx="8" fill="var(--accent-soft)" stroke="var(--accent)" stroke-width="2" />
          <text x="293" y="264" class="mono" style="fill:var(--accent)">A0 · {TILE_REUSE_L2_A_BYTES} bytes</text>
          <text x="293" y="288" class="small">{phase < 3 ? t('kept for C1', '留给 C1') : t('reused by C1', 'C1 再次使用')}</text>
        {:else}
          <text x="281" y="266" class="small">{t('A0 has not been read', 'A0 还没有被读取')}</text>
        {/if}
        <text data-mech="l2-hit" data-values={l2HitBytes} x="281" y="382" class="total">{t('from L2', 'L2 提供')} = {l2HitBytes} bytes</text>

        <rect x="510" y="180" width="190" height="224" rx="10" fill="var(--panel)" stroke="var(--line)" />
        <text x="526" y="204" class="boxtitle">{t('TWO OUTPUT TILES', '两个输出 tile')}</text>
        <g data-mech="l2-tile" data-id="C0" data-state={l2C0State} data-flops="64">
          <rect x="526" y="216" width="158" height="72" rx="8" fill="var(--bg)" stroke={phase === 1 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 1 ? 2 : 1} />
          <text x="538" y="240" class="boxtitle">C0 · 4×4</text>
          <text x="538" y="264" class="mono"><tspan style="fill:var(--accent)">A0</tspan> × B0 · 64 FLOPs</text>
          <text x="538" y="282" class="small">{phase >= 1 ? t('computed', '已计算') : t('needs A0 and B0', '需要 A0 和 B0')}</text>
        </g>
        <g data-mech="l2-tile" data-id="C1" data-state={l2C1State} data-flops="64">
          <rect x="526" y="304" width="158" height="72" rx="8" fill="var(--bg)" stroke={phase >= 3 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase >= 3 ? 2 : 1} />
          <text x="538" y="328" class="boxtitle">C1 · 4×4</text>
          <text x="538" y="352" class="mono"><tspan style="fill:var(--accent)">A0</tspan> × B1 · 64 FLOPs</text>
          <text x="538" y="370" class="small">{phase >= 3 ? t('computed', '已计算') : t('needs A0 and B1', '需要 A0 和 B1')}</text>
        </g>

        <path d="M210 260 H254 M248 254 l10 6 -10 6" fill="none" stroke="var(--fg)" stroke-width="2" opacity={phase === 1 || phase === 3 ? 1 : 0} />
        <path d="M455 260 H499 M493 254 l10 6 -10 6" fill="none" stroke={phase >= 3 ? 'var(--accent)' : 'var(--fg)'} stroke-width="2" opacity={phase === 1 || phase >= 3 ? 1 : 0} />

        {#if phase >= 4}
          <g data-mech="l2-case" data-id="miss" data-state="alternative" data-values={TILE_REUSE_L2_MISS_HBM_BYTES}>
            <rect x="20" y="424" width="325" height="108" rx="10" fill="var(--panel)" stroke="var(--line)" />
            <text x="36" y="448" class="boxtitle">{t('CASE A · MISS · NO A0 COPY', '结果 A · 未命中 · 没有 A0 副本')}</text>
            <text x="36" y="474" class="mono">{t('A0 twice + B0 + B1', 'A0 两次 + B0 + B1')} = {TILE_REUSE_L2_MISS_HBM_BYTES} bytes</text>
            <text x="36" y="498" class="mono">= 2×16 + 2×16 · I(HBM) = 128÷64 = {TILE_REUSE_L2_MISS_INTENSITY}</text>
            <text x="36" y="522" class="small">{t('C1 reads HBM again', 'C1 再从 HBM 读取')}</text>
          </g>
          <g data-mech="l2-case" data-id="hit" data-state="alternative" data-values={TILE_REUSE_L2_HIT_HBM_BYTES}>
            <rect x="375" y="424" width="325" height="108" rx="10" fill="var(--panel)" stroke="var(--accent)" stroke-width="2" />
            <text x="391" y="448" class="boxtitle">{t('CASE B · HIT · C1 FINDS A0 IN L2', '结果 B · 命中 · C1 在 L2 找到 A0')}</text>
            <text x="391" y="474" class="mono">{t('A0 once + B0 + B1', 'A0 一次 + B0 + B1')} = {TILE_REUSE_L2_HIT_HBM_BYTES} bytes</text>
            <text x="391" y="498" class="mono">= 16 + 2×16 · I(HBM) = 128÷48 ≈ {TILE_REUSE_L2_HIT_INTENSITY_TEXT}</text>
            {#if phase === FINAL_PHASE}
              <text data-mech="l2-savings" x="391" y="522" class="total">{t(`${TILE_REUSE_L2_SAVED_HBM_BYTES} fewer of 64 = ${TILE_REUSE_L2_SAVING_PERCENT}% less HBM`, `64 中少 ${TILE_REUSE_L2_SAVED_HBM_BYTES} = HBM 减少 ${TILE_REUSE_L2_SAVING_PERCENT}%`)}</text>
            {/if}
          </g>
        {/if}
        {#if phase === FINAL_PHASE}
          <g data-mech="l2-recap" data-state="shown" data-values="load-once|square-max-intensity|l2-hbm-savings">
            <text x="20" y="552" class="tag">{t('1 · LOAD ONCE; REUSE WITHIN A TILE', '1 · tile 内复用：只装一次')}</text>
            <text x="250" y="552" class="tag">{t('2 · I=F÷D · FIXED D: SQUARE HAS MAX I', '2 · I=F÷D · 固定 D：方形 I 最大')}</text>
            <text x="520" y="552" class="tag">{t('3 · L2 HIT: SAVE HBM BYTES', '3 · L2 命中：少读 HBM bytes')}</text>
          </g>
          <text data-mech="l2-next" x="360" y="574" class="tag" text-anchor="middle">{t('Next: how does A0 reach the computation of C0?', '下一步：A0 怎样到达 C0 的计算？')}</text>
        {/if}
        <text x="360" y="594" class="footnote" text-anchor="middle">{t('constructed hit · assume A0 stays until C1 · counted, not measured · Awesome d1f309 · no GPU run', '构造命中例 · 假设 A0 留到 C1 · 计数不是实测 · Awesome d1f309 · 未运行 GPU')}</text>
      {:else}
        <text x="8" y="28" class="title">{t('A0: separate outcomes', 'A0：独立结果')}</text>
        <text x="8" y="48" class="label">{t('Step 2 I: all input·I(HBM): HBM only', '第2步I:全部输入·I(HBM):只算HBM')}</text>
        <rect x="202" y="38" width="10" height="10" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x="218" y="48" class="legend">{t('A0 shared', '共用 A0')}</text>
        <text data-mech={phase === FINAL_PHASE ? 'h100-peak-model' : undefined} x="8" y="72" class="action">{actionText}</text>

        <rect x="6" y="78" width="288" height="60" rx="8" fill="var(--panel)" stroke="var(--line)" />
        <g data-mech="l2-partition" data-state="shown" data-values="A0×[B0|B1]=[C0|C1]">
          <text data-mech="l2-input" data-id="A0" data-state={l2A0State} data-values={TILE_REUSE_L2_A_BYTES} x="14" y="94" class="mono"><tspan style="fill:var(--accent)">A0</tspan>(4×2)×[B0(2×4)|B1(2×4)]</text>
          <text x="14" y="112" class="mono">= [C0(4×4)|C1(4×4)] · B:2×8,C:4×8</text>
          <text x="14" y="130" class="mono">{t('each block', '每块')}: 8 values×2 bytes/value={TILE_REUSE_L2_A_BYTES} bytes</text>
        </g>

        <rect x="6" y="140" width="136" height="82" rx="8" fill="var(--panel)" stroke="var(--line)" />
        <text x="14" y="156" class="boxtitle">{t('HBM · global', 'HBM · 全局')}</text>
        <text x="14" y="178" class="mono"><tspan style="fill:var(--accent)">A0</tspan> · B0 · B1</text>
        <text x="14" y="198" class="small">{phase === 1 ? 'C0: A0×B0' : phase >= 3 ? t('A0 once · B1 next', 'A0 一次 · 接着 B1') : t('L2 copies from here', 'L2 从这里复制')}</text>
        <text data-mech="l2-hbm" data-values={l2HbmBytes} x="14" y="218" class="total">HBM={l2HbmBytes} bytes</text>
        <path d="M142 184 H157 M152 179 l7 5 -7 5" fill="none" stroke="var(--fg)" stroke-width="1.5" opacity={phase === 1 || phase >= 3 ? 1 : 0} />

        <rect x="158" y="140" width="136" height="82" rx="8" fill="var(--panel)" stroke="var(--line)" />
        <text x="166" y="156" class="boxtitle">{t('L2 · shared cache', 'L2 · 共享 cache')}</text>
        {#if phase >= 1}
          <text data-mech="l2-cache-copy" x="166" y="178" class="mono" style="fill:var(--accent)">A0 · {TILE_REUSE_L2_A_BYTES} bytes</text>
        {:else}
          <text x="166" y="178" class="small">{t('no A0 copy yet', '还没有 A0 副本')}</text>
        {/if}
        <text x="166" y="198" class="small">{phase === 0 ? t('copies for later', '留副本给以后') : phase < 3 ? t('C0 read → kept', 'C0 读取 → 留下') : t('C0 → kept → C1', 'C0 → 留下 → C1')}</text>
        <text data-mech="l2-hit" data-values={l2HitBytes} x="166" y="218" class="total">{t('from L2', 'L2 提供')}={l2HitBytes} bytes</text>

        <rect x="6" y="228" width="288" height="42" rx="8" fill="var(--panel)" stroke="var(--line)" />
        <g data-mech="l2-tile" data-id="C0" data-state={l2C0State} data-flops="64">
          <text x="14" y="246" class="boxtitle">C0 {phase >= 1 ? '✓' : '…'} · 64 FLOPs</text>
          <text x="14" y="264" class="mono">C0=<tspan style="fill:var(--accent)">A0</tspan>×B0</text>
        </g>
        <g data-mech="l2-tile" data-id="C1" data-state={l2C1State} data-flops="64">
          <text x="156" y="246" class="boxtitle">C1 {phase >= 3 ? '✓' : '…'} · 64 FLOPs</text>
          <text x="156" y="264" class="mono">C1=<tspan style="fill:var(--accent)">A0</tspan>×B1</text>
        </g>
        <text x="286" y="264" class="mono" text-anchor="end">128 FLOPs</text>

        {#if phase >= 4}
          <g data-mech="l2-case" data-id="miss" data-state="alternative" data-values={TILE_REUSE_L2_MISS_HBM_BYTES}>
            <rect x="6" y="276" width="140" height="40" rx="8" fill="var(--panel)" stroke="var(--line)" />
            <text x="14" y="292" class="boxtitle phone-case-title">{t('A·MISS·I(HBM)=2', 'A·未命中·I(HBM)=2')}</text>
            <text x="14" y="310" class="case-detail">A0×2+B0+B1=64 bytes</text>
          </g>
          <g data-mech="l2-case" data-id="hit" data-state="alternative" data-values={TILE_REUSE_L2_HIT_HBM_BYTES}>
            <rect x="154" y="276" width="140" height="40" rx="8" fill="var(--panel)" stroke="var(--accent)" stroke-width="2" />
            {#if phase === FINAL_PHASE}
              <text data-mech="l2-savings" x="162" y="292" class="boxtitle phone-case-title">{t('B·HIT·I(HBM)≈2.67·−25%', 'B·命中·I(HBM)≈2.67·−25%')}</text>
            {:else}
              <text x="162" y="292" class="boxtitle phone-case-title">{t('B·HIT·I(HBM)≈2.67·−25%', 'B·命中·I(HBM)≈2.67·−25%')}</text>
            {/if}
            <text x="162" y="310" class="case-detail">A0+B0+B1=48 bytes</text>
          </g>
        {:else}
          <rect x="6" y="276" width="288" height="40" rx="8" fill="var(--panel)" stroke="var(--line)" />
          <text x="150" y="305" class="small" text-anchor="middle">{t('Watch A0’s second read', '看 A0 的第二次读取')}</text>
        {/if}
        {#if phase === FINAL_PHASE}
          <g data-mech="l2-recap" data-state="shown" data-values="load-once|square-max-intensity|l2-hbm-savings">
            <text x="8" y="334" class="phone-case-title">{t('1 load once', '1 只装一次')}</text>
            <text x="8" y="350" class="phone-case-title">{t('+ reuse within tile', '+ 在 tile 内复用')}</text>
            <text x="104" y="334" class="phone-case-title">2 I=F÷D</text>
            <text x="104" y="350" class="phone-case-title">{t('fixed D: square=max I', '固定 D：方形 I 最大')}</text>
            <text x="224" y="334" class="phone-case-title">{t('3 L2 hit', '3 L2 命中')}</text>
            <text x="224" y="350" class="phone-case-title">{t('save HBM', '省 HBM')}</text>
          </g>
          <text data-mech="l2-next" x="150" y="372" class="tag" text-anchor="middle">{t('Next: A0 → C0?', '下一步：A0 → C0？')}</text>
          <text x="150" y="386" class="footnote" text-anchor="middle">{t('constructed hit: A0 kept · counted, not measured', '构造命中：A0 留下 · 计数，不是实测')}</text>
        {/if}
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} {caption} {captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  @media (min-width: 601px) {
    .mono, .boxtitle, .tag, .footnote { font-size: 12px; }
  }
  @media (max-width: 600px) {
    .canvas > svg { max-height: 390px; }
    .case-detail, .phone-case-title { font-size: 10px; }
    figure.viz[data-animation-step='2'] .label, figure.viz[data-animation-step='2'] .action { font-size: 12px; }
    figure.viz[data-animation-step='3'] .label { font-size: 10px; }
    figure.viz[data-animation-step='3'] .action { font-size: 11px; }
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
