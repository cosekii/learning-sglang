<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { TILE_REUSE_A, TILE_REUSE_B, TILE_REUSE_BYTES_PER_VALUE, TILE_REUSE_FLOPS, TILE_REUSE_INPUT_BYTES, TILE_REUSE_NAIVE_BYTES, TILE_REUSE_PHASES } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  type Localized = { en: string; phoneEn?: string; zh: string; phoneZh?: string };
  const actions: Localized[] = [
    { en: 'C’s 2×2 output tile uses A and B. One byte is a storage unit; each value uses 2 bytes.', phoneEn: 'C tile = 2×2 · FLOP = × or +', zh: 'C 的 2×2 输出 tile 使用 A 和 B。byte 是存储单位，每个值占 2 bytes。', phoneZh: 'C tile = 2×2 · FLOP = 乘或加' },
    { en: 'C00 = 0 + 1×5 + 2×7 = 19: two multiplies and two adds.', phoneEn: 'C00 = 19 · 4 FLOPs', zh: 'C00 = 0 + 1×5 + 2×7 = 19，两次乘法加两次加法。', phoneZh: 'C00 = 19 · 4 FLOPs' },
    { en: 'C01 reuses A’s first row. Only B’s second column is new.', phoneEn: 'C01: A row 0 is used again', zh: 'C01 复用 A 的第一行，只有 B 的第二列是新值。', phoneZh: 'C01：A 第 0 行再次使用' },
    { en: 'C10 reuses B’s first column. Only A’s second row is new.', phoneEn: 'C10: B column 0 is used again', zh: 'C10 复用 B 的第一列，只有 A 的第二行是新值。', phoneZh: 'C10：B 第 0 列再次使用' },
    { en: 'C11 needs no new values in the load-once panel.', phoneEn: 'C11: no new input values', zh: '在只装一次的图里，C11 不需要新值。', phoneZh: 'C11：不需要新输入值' },
    { en: 'Same 16 FLOPs: 16 values read again, or 8 values loaded once.', phoneEn: 'same 16 FLOPs · half the input bytes', zh: '同样 16 FLOPs：重复读 16 个值，或只装入 8 个值。', phoneZh: '同样 16 FLOPs · 输入字节减半' },
  ];
  const caption = `Both paths do ${TILE_REUSE_FLOPS} FLOPs. Tile reuse halves input bytes: ${TILE_REUSE_NAIVE_BYTES} bytes → ${TILE_REUSE_INPUT_BYTES} bytes.`;
  const captionZh = `同样 ${TILE_REUSE_FLOPS} FLOPs。tile 复用让输入字节减半：${TILE_REUSE_NAIVE_BYTES} bytes → ${TILE_REUSE_INPUT_BYTES} bytes。`;
  const steps = [{ caption, captionZh, actions }];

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

  const PHASE_MS = 1600, REST_MS = 6000, FINAL_PHASE = actions.length - 1;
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
      for (let i = 1; i <= FINAL_PHASE; i++) timers.push(setTimeout(() => (phase = i), i * PHASE_MS));
      const ms = (FINAL_PHASE + 1) * PHASE_MS + REST_MS;
      timers.push(setTimeout(run, ms));
      nextLap(ms);
    };
    run();
    return () => timers.forEach(clearTimeout);
  });

  const current = $derived(actions[Math.min(phase, FINAL_PHASE)]);
  const actionText = $derived(phone && (current.phoneEn || current.phoneZh) ? t(current.phoneEn ?? current.en, current.phoneZh ?? current.zh) : t(current.en, current.zh));
  const activeIndex = $derived(phase === 0 ? -1 : Math.min(phase - 1, TILE_REUSE_PHASES.length - 1));
  const active = $derived(activeIndex >= 0 ? TILE_REUSE_PHASES[activeIndex] : null);
  const naiveValues = $derived(active?.naiveValues ?? 0);
  const loadedValues = $derived(active?.loadedValues ?? 0);
  const newValues = $derived(active?.newValues ?? 0);
  const formula = $derived(active ? `C${active.row}${active.column} = 0 + ${active.products.map((product) => `${product.aValue}×${product.bValue}`).join(' + ')} = ${active.value}` : 'C = A × B');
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
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={FINAL_PHASE}>
  <div class="canvas">
    <svg viewBox="0 0 {phone ? 300 : 720} {phone ? 390 : 600}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? captionZh : caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 230 : 640} y={10} />{/if}
      <text x={phone ? 8 : 20} y="32" class="title">{phone ? t('Load once, use twice', '装入一次，用两次') : t('Load once, use each value twice', '装入一次，每个值用两次')}</text>
      <text x={phone ? 8 : 20} y="56" class="label">{phone ? t('tile = matrix block · byte = storage unit', 'tile = 矩阵块 · byte = 存储单位') : t('tile = one small matrix block · FLOP = one multiply or one add', 'tile = 一个小矩阵块 · FLOP = 一次乘法或一次加法')}</text>
      <text x={phone ? 8 : 20} y="82" class="action">{actionText}</text>

      {#each [{ id: 'naive', x: phone ? 6 : 20 }, { id: 'reuse', x: phone ? 154 : 370 }] as panel}
        {@const panelW = phone ? 140 : 330}
        {@const cell = phone ? 16 : 44}
        {@const aX = panel.x + (phone ? 8 : 18)}
        {@const bX = panel.x + (phone ? 56 : 128)}
        {@const cX = panel.x + (phone ? 104 : 238)}
        {@const gridY = phone ? 142 : 170}
        <rect x={panel.x} y={phone ? 92 : 106} width={panelW} height={phone ? 176 : 370} rx="12" fill="var(--panel)" stroke="var(--line)" />
        <text x={panel.x + (phone ? 8 : 16)} y={phone ? 112 : 132} class="boxtitle">{panel.id === 'naive' ? t('READ AGAIN', '每次重读') : phone ? t('LOAD ONCE · KEEP A+B', '只装一次 · 留下 A+B') : t('LOAD ONCE · A+B FOR C', '只装一次 · 为 C 留下 A+B')}</text>
        <text x={aX} y={gridY - 10} class="tag">A</text>
        <text x={bX} y={gridY - 10} class="tag">B</text>
        <text x={cX} y={gridY - 10} class="tag">C</text>
        {#each TILE_REUSE_A as row, i}
          {#each row as value, j}
            {@const selected = panel.id === 'naive' ? inputCurrent('a', i, j) : inputLoaded('a', i, j)}
            <rect x={aX + j * cell} y={gridY + i * cell} width={cell} height={cell} fill={panel.id === 'reuse' && !inputCurrent('a', i, j) ? 'var(--bg)' : selected ? 'var(--accent-soft)' : 'var(--bg)'} stroke={inputCurrent('a', i, j) ? 'var(--accent)' : 'var(--line)'} stroke-width={inputCurrent('a', i, j) ? 2.5 : 1} />
            {#if panel.id === 'reuse' && selected}
              <rect data-mech="loaded-cell" data-id={`a-${i}-${j}`} data-state={inputCurrent('a', i, j) ? 'current' : 'loaded'} x={aX + j * cell + 3} y={gridY + i * cell + 3} width={cell - 6} height={cell - 6} fill="none" stroke="var(--accent)" stroke-dasharray="2 2" />
            {/if}
            <text x={aX + j * cell + cell / 2} y={gridY + i * cell + cell / 2 + (phone ? 4 : 5)} class="mono" text-anchor="middle">{value}</text>
          {/each}
        {/each}
        {#each TILE_REUSE_B as row, i}
          {#each row as value, j}
            {@const selected = panel.id === 'naive' ? inputCurrent('b', i, j) : inputLoaded('b', i, j)}
            <rect x={bX + j * cell} y={gridY + i * cell} width={cell} height={cell} fill={panel.id === 'reuse' && !inputCurrent('b', i, j) ? 'var(--bg)' : selected ? 'var(--accent-soft)' : 'var(--bg)'} stroke={inputCurrent('b', i, j) ? 'var(--accent)' : 'var(--line)'} stroke-width={inputCurrent('b', i, j) ? 2.5 : 1} />
            {#if panel.id === 'reuse' && selected}
              <rect data-mech="loaded-cell" data-id={`b-${i}-${j}`} data-state={inputCurrent('b', i, j) ? 'current' : 'loaded'} x={bX + j * cell + 3} y={gridY + i * cell + 3} width={cell - 6} height={cell - 6} fill="none" stroke="var(--accent)" stroke-dasharray="2 2" />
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
          <text x={panel.x + 16} y="290" class="mono">{formula}</text>
          <text x={panel.x + 16} y="316" class="small">{t('2 multiplies + 2 adds = 4 FLOPs per output', '每个输出：2 次乘法 + 2 次加法 = 4 FLOPs')}</text>
          <text data-mech={`${panel.id}-counter`} data-values={panel.id === 'naive' ? naiveValues : loadedValues} x={panel.x + 16} y="348" class="total">{panel.id === 'naive' ? t(`values read: ${naiveValues}`, `已读输入值：${naiveValues}`) : t(`new +${newValues} · loaded ${loadedValues}`, `新增 +${newValues} · 已装 ${loadedValues}`)}</text>
          <text x={panel.x + 16} y="376" class="small">{panel.id === 'naive' ? t('4 input reads for every output', '每个输出都读 4 个输入值') : phase === 0 ? t('nothing loaded yet', '还没有装入') : activeIndex === 0 ? t('load A row 0 + B column 0', '装入 A 第 0 行和 B 第 0 列') : activeIndex === 1 ? t('A row 0 reused · load B column 1', '复用 A 第 0 行，装入 B 第 1 列') : activeIndex === 2 ? t('B column 0 reused · load A row 1', '复用 B 第 0 列，装入 A 第 1 行') : activeIndex === 3 ? t('both inputs already loaded', '两份输入都已装好') : t('all 8 values loaded once', '8 个值都只装一次')}</text>
          <text x={panel.x + 16} y="404" class="tag">{t(`outputs: ${Math.max(activeIndex + 1, 0)} / 4`, `输出：${Math.max(activeIndex + 1, 0)} / 4`)}</text>
          <text x={panel.x + 16} y="432" class="mono">{t('input bytes', '输入字节')} = {(panel.id === 'naive' ? naiveValues : loadedValues) * TILE_REUSE_BYTES_PER_VALUE} bytes</text>
          <rect x={panel.x + 16} y="444" width="280" height="12" rx="4" fill="var(--bg)" stroke="var(--line)" />
          <rect data-mech="byte-bar" data-id={panel.id} data-values={panel.id === 'naive' ? naiveValues : loadedValues} x={panel.x + 16} y="444" width={280 * ((panel.id === 'naive' ? naiveValues : loadedValues) * TILE_REUSE_BYTES_PER_VALUE) / TILE_REUSE_NAIVE_BYTES} height="12" rx="4" fill="var(--fg)" />
        {:else}
          <text x={panel.x + 8} y="194" class="mono">{active ? `C${active.row}${active.column}=${active.value}` : 'C=A×B'}</text>
          <text data-mech={`${panel.id}-counter`} data-values={panel.id === 'naive' ? naiveValues : loadedValues} x={panel.x + 8} y="218" class="total">{panel.id === 'naive' ? `read ${naiveValues}` : `+${newValues} · all ${loadedValues}`}</text>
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
        <text x="8" y="282" class="total">4×4={TILE_REUSE_FLOPS} FLOPs</text>
        <text x="8" y="300" class="mono">again = {naiveValues * TILE_REUSE_BYTES_PER_VALUE} bytes</text>
        <rect x="108" y="290" width="124" height="10" rx="4" fill="var(--bg)" stroke="var(--line)" />
        <rect data-mech="byte-bar" data-id="naive" data-values={naiveValues} x="108" y="290" width={124 * (naiveValues * TILE_REUSE_BYTES_PER_VALUE) / TILE_REUSE_NAIVE_BYTES} height="10" rx="4" fill="var(--fg)" />
        <text x="8" y="322" class="mono">once = {loadedValues * TILE_REUSE_BYTES_PER_VALUE} bytes</text>
        <rect x="108" y="312" width="124" height="10" rx="4" fill="var(--bg)" stroke="var(--line)" />
        <rect data-mech="byte-bar" data-id="reuse" data-values={loadedValues} x="108" y="312" width={124 * (loadedValues * TILE_REUSE_BYTES_PER_VALUE) / TILE_REUSE_NAIVE_BYTES} height="10" rx="4" fill="var(--fg)" />
        {#if phase === FINAL_PHASE}
          <text data-mech="recap" x="8" y="346" class="mono">{TILE_REUSE_INPUT_BYTES} bytes = 0.5 × {TILE_REUSE_NAIVE_BYTES} bytes</text>
        {:else}
          <text x="8" y="346" class="mono">{formula}</text>
        {/if}
      {/if}
      <rect x={phone ? 112 : 20} y={phone ? 270 : 548} width="12" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
      <text x={phone ? 130 : 40} y={phone ? 282 : 559} class="legend">{phone ? t('current', '当前') : t('current output and its inputs', '当前输出和它的输入')}</text>
      <rect x={phone ? 185 : 330} y={phone ? 270 : 548} width="12" height="12" rx="2" fill="var(--bg)" stroke="var(--accent)" stroke-dasharray="2 2" />
      <text x={phone ? 203 : 350} y={phone ? 282 : 559} class="legend">{phone ? t('kept', '已留') : t('loaded earlier for reuse', '早先装入，留待复用')}</text>
      <text x={phone ? 150 : 360} y={phone ? 364 : 578} class="footnote" text-anchor="middle">{phone ? t('constructed · logical reads, not hardware transactions', '构造例 · 逻辑读取，不是硬件 transaction') : t('constructed matrices · read counts, not hardware transactions', '构造矩阵 · 读取计数，不是硬件 transaction')}</text>
      <text x={phone ? 150 : 360} y={phone ? 380 : 594} class="footnote" text-anchor="middle">{phone ? t('Awesome d1f309 · no GPU run', 'Awesome d1f309 · 未运行 GPU') : t('Awesome d1f309 · no model or GPU run', 'Awesome d1f309 · 未运行模型或 GPU')}</text>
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
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
