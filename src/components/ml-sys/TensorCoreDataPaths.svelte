<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    TENSOR_PATH_AMPERE_LANES, TENSOR_PATH_AMPERE_OUTPUT_COLUMNS,
    TENSOR_PATH_AMPERE_OUTPUT_ROWS, TENSOR_PATH_AMPERE_OUTPUT_VALUES,
    TENSOR_PATH_AMPERE_VALUES_PER_LANE, TENSOR_PATH_GENERATION_COUNT,
  } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  type Localized = { en: string; phoneEn: string; zh: string; phoneZh: string };
  const actions: Localized[] = [
    {
      en: 'One logical equation comes first; the three placement rules follow.',
      phoneEn: 'one equation · three placement rules',
      zh: '先看同一个公式，再看三条数据路径。',
      phoneZh: '一个公式 · 三条数据路径',
    },
    {
      en: 'Ampere reads A, B and C from registers, then writes D to registers.',
      phoneEn: 'Ampere: A+B+C → registers · D → registers',
      zh: 'Ampere 从 register 读取 A、B、C，再把 D 写回 register。',
      phoneZh: 'Ampere：A+B+C → register · D → register',
    },
    {
      en: 'Hopper reads B from SMEM, permits A in registers or SMEM, and keeps C/D in registers.',
      phoneEn: 'Hopper: B → SMEM · C+D stay in registers',
      zh: 'Hopper 从 SMEM 读取 B，A 可在 register 或 SMEM，C/D 仍在 register。',
      phoneZh: 'Hopper：B → SMEM · C+D 留在 register',
    },
    {
      en: 'Blackwell commonly reads A and B from SMEM and keeps C/D in TMEM.',
      phoneEn: 'Blackwell: A+B → SMEM · C+D → TMEM',
      zh: 'Blackwell 通常从 SMEM 读取 A、B，并把 C/D 放在 TMEM。',
      phoneZh: 'Blackwell：A+B → SMEM · C+D → TMEM',
    },
    {
      en: `Next: on Ampere, which lane owns each of the ${TENSOR_PATH_AMPERE_OUTPUT_VALUES} result values?`,
      phoneEn: `Next: which lane owns each of ${TENSOR_PATH_AMPERE_OUTPUT_VALUES} results?`,
      zh: `下一步：Ampere 的 ${TENSOR_PATH_AMPERE_OUTPUT_VALUES} 个结果值分别属于哪个 lane？`,
      phoneZh: `下一步：${TENSOR_PATH_AMPERE_OUTPUT_VALUES} 个结果各属哪个 lane？`,
    },
  ];
  const steps = [{
    caption: `D = A × B + C stays unchanged. ${TENSOR_PATH_GENERATION_COUNT} GPU generations place A, B and the running result differently.`,
    captionZh: `公式 D = A × B + C 不变。${TENSOR_PATH_GENERATION_COUNT} 代 GPU 把 A、B 和累计结果放在不同位置。`,
    actions, desktopH: 600, phoneH: 384,
  }];
  const generations = [
    { id: 'ampere', name: 'AMPERE', subtitleEn: 'earlier GPU generation', subtitleZh: '较早的 GPU 代' },
    { id: 'hopper', name: 'HOPPER', subtitleEn: 'H100’s GPU generation', subtitleZh: 'H100 的 GPU 代' },
    { id: 'blackwell', name: 'BLACKWELL', subtitleEn: 'newer GPU generation', subtitleZh: '较新的 GPU 代' },
  ] as const;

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

  const PHASE_MS = 1800, REST_MS = 6000;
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
  const actionText = $derived(phone ? t(current.phoneEn, current.phoneZh) : t(current.en, current.zh));
  const generationState = (index: number) => phase < index + 1 ? 'waiting' : phase === index + 1 ? 'current' : 'complete';
  const generationValues = (id: string) => id === 'ampere' ? 'A,B,C,D=registers' : id === 'hopper' ? 'A=registers|SMEM;B=SMEM;C,D=registers' : 'A,B=SMEM;C,D=TMEM';
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={FINAL_PHASE}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? captionZh : caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 230 : 640} y={8} />{/if}
      {#if phone}
        <text x="8" y="20" class="title">{t('Wrong slot → another element', '放错位置 → 读成另一元素')}</text>
        <text x="8" y="34" class="title">{t('→ wrong result', '→ 结果出错')}</text>
      {:else}
        <text x="20" y="32" class="title">{t(`1 equation, ${TENSOR_PATH_GENERATION_COUNT} data paths`, `1 个公式，${TENSOR_PATH_GENERATION_COUNT} 条数据路径`)}</text>
        <text x="20" y="56" class="label">{t('One value in the wrong place is read as another matrix element and yields a wrong result.', '一个值放错位置，就会被读成另一个矩阵元素，结果也会算错。')}</text>
      {/if}
      <text x={phone ? 8 : 20} y={phone ? 52 : 82} class="action">{actionText}</text>

      <g data-mech="equation" data-state={phase === 0 ? 'current' : 'complete'} class:current-field={phase === 0}>
        <rect x={phone ? 6 : 20} y={phone ? 58 : 102} width={phone ? 288 : 680} height={phone ? 46 : 70} rx="10" fill={phase === 0 ? 'var(--accent-soft)' : 'var(--panel)'} stroke={phase === 0 ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === 0 ? 2 : 1} />
        <text x={phone ? 150 : 360} y={phone ? 77 : 133} class="total" text-anchor="middle">D = A × B + C</text>
        <text x={phone ? 150 : 360} y={phone ? 96 : 157} class="small" text-anchor="middle">{phone ? t('A,B = input blocks · C = old result · D = new result', 'A,B = 输入的小块数 · C = 原结果 · D = 新结果') : t('A, B = input number blocks · C = old running result · D = updated result', 'A、B = 输入的小块数 · C = 原累计结果 · D = 更新后的结果')}</text>
      </g>

      {#if !phone}
        {#each generations as generation, index}
          {@const x = 20 + index * 236}
          {@const state = generationState(index)}
          <g data-mech="generation" data-id={generation.id} data-state={state} data-values={generationValues(generation.id)} class:current-field={state === 'current'}>
            <rect x={x} y="190" width="212" height="250" rx="12" fill={state === 'current' ? 'var(--accent-soft)' : 'var(--panel)'} stroke={state === 'current' ? 'var(--accent)' : 'var(--line)'} stroke-width={state === 'current' ? 2 : 1} />
            <text x={x + 14} y="216" class="boxtitle">{generation.name}</text>
            <text x={x + 14} y="236" class="tag">{t(generation.subtitleEn, generation.subtitleZh)}</text>
            {#if state !== 'waiting'}
              {#if generation.id === 'ampere'}
                <text x={x + 14} y="274" class="mono">{t('read A, B, C: registers', '读取 A、B、C：register')}</text>
                <text x={x + 14} y="342" class="mono">{t('write D: registers', '写入 D：register')}</text>
              {:else if generation.id === 'hopper'}
                <text x={x + 14} y="266" class="mono">{t('read A: registers or SMEM', '读取 A：register 或 SMEM')}</text>
                <text x={x + 14} y="290" class="mono">{t('read B: SMEM', '读取 B：SMEM')}</text>
                <text x={x + 14} y="314" class="mono">{t('read C: registers', '读取 C：register')}</text>
                <text x={x + 14} y="342" class="mono">{t('write D: registers', '写入 D：register')}</text>
              {:else}
                <text x={x + 14} y="270" class="mono">{t('read A + B: SMEM', '读取 A + B：SMEM')}</text>
                <text x={x + 14} y="294" class="mono">{t('read C: TMEM', '读取 C：TMEM')}</text>
                <text x={x + 14} y="330" class="total">{t('write D: TMEM', '写入 D：TMEM')}</text>
                <text x={x + 14} y="358" class="mono">{t('output: D → registers', '输出：D → register')}</text>
              {/if}
              <text x={x + 14} y="396" class="small">{generation.id === 'blackwell' ? 'TMEM = lane + column' : generation.id === 'hopper' ? t('SMEM = shared', 'SMEM = 芯片内') : t('registers = each lane’s', 'register = 每个 lane 的')}</text>
              <text x={x + 14} y="416" class="small">{generation.id === 'blackwell' ? t('storage', '存储') : generation.id === 'hopper' ? t('on-chip storage', '共享存储') : t('small storage', '小存储')}</text>
            {/if}
          </g>
        {/each}
      {:else}
        {#each generations as generation, index}
          {@const y = 112 + index * 64}
          {@const state = generationState(index)}
          <g data-mech="generation" data-id={generation.id} data-state={state} data-values={generationValues(generation.id)} class:current-field={state === 'current'}>
            <rect x="6" y={y} width="288" height="56" rx="8" fill={state === 'current' ? 'var(--accent-soft)' : 'var(--panel)'} stroke={state === 'current' ? 'var(--accent)' : 'var(--line)'} stroke-width={state === 'current' ? 2 : 1} />
            <text x="14" y={y + 12} class="boxtitle">{generation.name} · {t(generation.subtitleEn, generation.subtitleZh)}</text>
            {#if state !== 'waiting'}
              {#if generation.id === 'ampere'}
                <text x="14" y={y + 28} class="mono">{t('read A,B,C: registers', '读取 A、B、C：register')}</text>
                <text x="14" y={y + 41} class="mono">{t('write D: registers', '写入 D：register')}</text>
                <text x="14" y={y + 53} class="tag">{t('registers = each lane’s small storage', 'register = 每个 lane 的小存储')}</text>
              {:else if generation.id === 'hopper'}
                <text x="14" y={y + 28} class="mono">{t('read A: registers or SMEM · read B: SMEM', '读取 A：register 或 SMEM · 读取 B：SMEM')}</text>
                <text x="14" y={y + 41} class="mono">{t('read C + write D: registers', '读取 C + 写入 D：register')}</text>
                <text x="14" y={y + 53} class="tag">{t('SMEM = shared on-chip storage', 'SMEM = 芯片内共享存储')}</text>
              {:else}
                <text x="14" y={y + 28} class="mono">{t('read A+B: SMEM · read C: TMEM', '读取 A+B：SMEM · 读取 C：TMEM')}</text>
                <text x="14" y={y + 41} class="mono">{t('write D: TMEM · later: D → registers', '写入 D：TMEM · 随后 D → register')}</text>
                <text x="14" y={y + 53} class="tag">{t('TMEM = lane + column storage', 'TMEM = lane + column 存储')}</text>
              {/if}
            {/if}
          </g>
        {/each}
      {/if}

      <g data-mech="blue-key">
        <rect x={phone ? 8 : 20} y={phone ? 308 : 462} width="12" height="12" rx="2" fill="var(--accent-soft)" stroke="var(--accent)" />
        <text x={phone ? 28 : 40} y={phone ? 318 : 473} class="tag">{t('blue = the current change', '蓝色 = 当前变化')}</text>
      </g>
      <g data-mech="next-preview" data-state={phase === FINAL_PHASE ? 'current' : 'waiting'} data-values={`${TENSOR_PATH_AMPERE_OUTPUT_VALUES}/${TENSOR_PATH_AMPERE_LANES}=${TENSOR_PATH_AMPERE_VALUES_PER_LANE}`} class:current-field={phase === FINAL_PHASE}>
        {#if phase === FINAL_PHASE}
          <rect x={phone ? 6 : 20} y={phone ? 324 : 490} width={phone ? 288 : 680} height={phone ? 38 : 52} rx="8" fill="var(--accent-soft)" stroke="var(--accent)" />
          <text x={phone ? 150 : 360} y={phone ? 338 : 513} class={phone ? 'small' : 'total'} text-anchor="middle">{t(`Ampere preview · ${TENSOR_PATH_AMPERE_OUTPUT_ROWS} × ${TENSOR_PATH_AMPERE_OUTPUT_COLUMNS} result tile = ${TENSOR_PATH_AMPERE_OUTPUT_VALUES} values`, `Ampere 预览 · ${TENSOR_PATH_AMPERE_OUTPUT_ROWS} × ${TENSOR_PATH_AMPERE_OUTPUT_COLUMNS} 结果 tile = ${TENSOR_PATH_AMPERE_OUTPUT_VALUES} 个值`)}</text>
          <text x={phone ? 150 : 360} y={phone ? 354 : 536} class="small" text-anchor="middle">{t(`${TENSOR_PATH_AMPERE_LANES} lanes = ${TENSOR_PATH_AMPERE_LANES} workers · ${TENSOR_PATH_AMPERE_OUTPUT_VALUES} ÷ ${TENSOR_PATH_AMPERE_LANES} = ${TENSOR_PATH_AMPERE_VALUES_PER_LANE} values per lane`, `${TENSOR_PATH_AMPERE_LANES} lanes = ${TENSOR_PATH_AMPERE_LANES} 个计算单元 · ${TENSOR_PATH_AMPERE_OUTPUT_VALUES} ÷ ${TENSOR_PATH_AMPERE_LANES} = 每个 lane ${TENSOR_PATH_AMPERE_VALUES_PER_LANE} 个值`)}</text>
        {/if}
      </g>
      {#if !phone}<text x="360" y="574" class="footnote" text-anchor="middle">{t('common instruction paths · some Blackwell modes read A from TMEM', '常见指令路径 · 部分 Blackwell 模式从 TMEM 读取 A')}</text>{/if}
      <text x={W / 2} y={H - 10} class="footnote" text-anchor="middle">{phone ? t('common paths · Blackwell A can also use TMEM · no GPU ran', '常见路径 · Blackwell 的 A 也可在 TMEM · 未运行 GPU') : t('constructed map from the pinned source · no kernel or GPU ran', '依据固定来源构造对照 · 未运行 kernel 或 GPU')}</text>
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
    .boxtitle, .mono, .tag, .small, .footnote { font-size: 10px; }
    .title { font-size: 10.5px; }
    .action { font-size: 11px; }
    .total { font-size: 12px; }
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
