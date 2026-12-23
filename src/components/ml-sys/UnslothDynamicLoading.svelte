<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { fade } from 'svelte/transition';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import {
    BNB_MEMORY_AXIS_GB as AXIS,
    BNB_ORIGINAL_MEMORY_GB as ORIGINAL,
    BNB_4BIT_MEMORY_GB as BNB,
    BNB_SKIP_MODULES as BASE_SKIPS,
    UNSLOTH_DYNAMIC_MEMORY_GB as DYNAMIC,
    UNSLOTH_DYNAMIC_EXTRA_GB as EXTRA_GB,
    UNSLOTH_DYNAMIC_SAVED_GB as SAVED_GB,
    UNSLOTH_DYNAMIC_SAVED_PERCENT as SAVED_PERCENT,
    UNSLOTH_DYNAMIC_EXTRA_SKIP_MODULES as EXTRA_SKIPS,
    UNSLOTH_DYNAMIC_SKIP_MODULES as ALL_SKIPS,
  } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const actions = [
    { en: 'Ch. 53 leaves four named layers unquantized.', zh: '第 53 章让四个指定层保持未量化。', phoneEn: 'Ch. 53 · four skipped names', phoneZh: '第 53 章 · 四个跳过名称' },
    { en: 'The original model reports 7.27 GB of GPU memory.', zh: '未量化模型报告占用 7.27 GB GPU 显存。', phoneEn: 'original · 7.27 GB', phoneZh: '未量化 · 7.27 GB' },
    { en: 'The BNB 4-bit checkpoint reports 2.86 GB.', zh: 'BNB 4-bit 模型报告占用 2.86 GB。', phoneEn: 'BNB 4-bit · 2.86 GB', phoneZh: 'BNB 4-bit · 2.86 GB' },
    { en: 'The dynamic BNB checkpoint reports 3.17 GB.', zh: '动态 BNB 模型报告占用 3.17 GB。', phoneEn: 'dynamic BNB · 3.17 GB', phoneZh: '动态 BNB · 3.17 GB' },
    { en: 'Dynamic costs 0.31 GB more than BNB and 4.10 GB less than the original.', zh: '动态版比 BNB 多 0.31 GB，比未量化少 4.10 GB。', phoneEn: '+0.31 GB vs BNB · −4.10 GB vs original', phoneZh: '比 BNB 多 0.31 · 比原版少 4.10 GB' },
    { en: 'Three MLP prefixes join the skip list: layers 1, 3 and 30.', zh: '第 1、3、30 层的三个 MLP prefix 加入跳过名单。', phoneEn: '+3 MLP prefixes · layers 1, 3, 30', phoneZh: '+3 个 MLP prefix · 第 1、3、30 层' },
    { en: 'Those three MLPs keep ordinary-precision weights.', zh: '这三个 MLP 保留普通精度的权重。', phoneEn: '3 added MLPs → ordinary precision', phoneZh: '三个新增 MLP → 普通精度' },
    { en: 'Planned Step 2: count offsets for gate_up’s already joined matrices.', zh: '规划中的第 2 步：计算已拼接 gate_up 的 offset。', phoneEn: 'planned Step 2: gate_up offsets', phoneZh: '规划第 2 步：gate_up 的 offset' },
  ];
  const steps = [{
    caption: 'Dynamic BNB uses 0.31 GB more than BNB. Three extra MLP prefixes stay unquantized.',
    captionZh: '动态 BNB 比 BNB 多占 0.31 GB。三个新增的 MLP prefix 保持未量化。',
  }];
  const ROADMAP = [
    { en: '1 COST · three memories', zh: '1 成本 · 三种显存', phoneEn: '1 COST', phoneZh: '1 成本' },
    { en: '2 PHI-4 · gate_up offsets', zh: '2 PHI-4 · gate_up offset', phoneEn: '2 GATE_UP', phoneZh: '2 GATE_UP' },
    { en: '3 IMAGE → numbers', zh: '3 图片 → 数字', phoneEn: '3 IMAGE → NUMBERS', phoneZh: '3 图片 → 数字' },
    { en: '4 SPEED · throughput + latency', zh: '4 速度 · 吞吐与延迟', phoneEn: '4 SPEED', phoneZh: '4 速度' },
    { en: '5 ACCURACY · public test + limits', zh: '5 准确率 · 公开测试与边界', phoneEn: '5 PUBLIC TEST', phoneZh: '5 公开测试' },
  ];
  const memories = [
    { id: 'original', at: 1, value: ORIGINAL, label: 'PHI-4-MINI-INSTRUCT · no 4-bit', labelZh: 'PHI-4-MINI-INSTRUCT · 未量化', phone: 'ORIGINAL · PHI-4-MINI', phoneZh: '未量化 · PHI-4-MINI' },
    { id: 'bnb', at: 2, value: BNB, label: 'PHI-4-MINI-INSTRUCT-BNB-4BIT', labelZh: 'PHI-4-MINI-INSTRUCT-BNB-4BIT', phone: 'BNB 4-BIT · PHI-4-MINI', phoneZh: 'BNB 4-BIT · PHI-4-MINI' },
    { id: 'dynamic', at: 3, value: DYNAMIC, label: 'PHI-4-MINI-INSTRUCT-UNSLOTH-BNB-4BIT', labelZh: 'PHI-4-MINI-INSTRUCT-UNSLOTH-BNB-4BIT', phone: 'DYNAMIC BNB · PHI-4-MINI', phoneZh: '动态 BNB · PHI-4-MINI' },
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
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => (phone = query.matches);
    const updateMotion = () => (reduceMotion = motionQuery.matches);
    update(); updateMotion();
    query.addEventListener('change', update);
    motionQuery.addEventListener('change', updateMotion);
    return () => { query.removeEventListener('change', update); motionQuery.removeEventListener('change', updateMotion); };
  });
  const motion = (ms: number) => reduceMotion ? 0 : ms;
  const PHASE_MS = 1600, REST_MS = 5000;
  const FINAL_PHASE = actions.length - 1;
  const caption = $derived(steps[step].caption);
  const captionZh = $derived(steps[step].captionZh);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? 310 : 540);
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

  const current = $derived(actions[Math.min(phase, FINAL_PHASE)]);
  const actionText = $derived(phone ? t(current.phoneEn, current.phoneZh) : t(current.en, current.zh));
  const stateAt = (at: number) => phase < at ? 'waiting' : phase === at && phase < FINAL_PHASE ? 'current' : 'complete';
  const currentAt = (at: number) => phase === at && phase < FINAL_PHASE;
  const valuesAt = (at: number, values: string) => phase < at ? 'pending' : values;
  const barWidth = (value: number) => value / AXIS * (phone ? 200 : 320);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={FINAL_PHASE}>
  <div class="canvas">
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t(caption, captionZh)} xmlns="http://www.w3.org/2000/svg">
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? W - 70 : 640} y={phone ? 8 : 20} />{/if}
      <text x={W / 2} y={phone ? 24 : 25} text-anchor="middle" class="boxtitle">{phone ? t('DYNAMIC BNB', '动态 BNB') : t('DYNAMIC BNB · THREE MORE SKIPPED MLPS', '动态 BNB · 三个额外跳过的 MLP')}</text>
      <text x={W / 2} y={phone ? 40 : 47} text-anchor="middle" class="tag">{phone
        ? t('dynamic = selected layers stay unquantized', '动态版 = 指定层保持未量化')
        : t('dynamic BNB = this checkpoint leaves selected layers unquantized · MLP = a matrix block that transforms each token', '动态 BNB = 这个 checkpoint 让指定层保持未量化 · MLP = 用矩阵变换每个 token 的模块')}</text>
      <text x={W / 2} y={phone ? 56 : 66} text-anchor="middle" class="tag">{phone
        ? t('MLP = matrix block per token · blue = new record', 'MLP = 每个 token 的矩阵模块 · 蓝色 = 新记录')
        : t('orange = article-reported GPU memory · blue = record being added · unquantized = ordinary-precision weights', '橙色 = 文章报告的 GPU 显存 · 蓝色 = 正在新增的记录 · 未量化 = 普通精度权重')}</text>
      <text x={W / 2} y={phone ? 70 : 88} text-anchor="middle" class="legend">{#if phase < FINAL_PHASE}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>

      {#if !phone}
        <rect x="20" y="104" width="420" height="236" rx="10" fill="var(--bg)" stroke="var(--line)" />
        <text x="30" y="122" class="slab strong small">{t('SAME PHI-4-MINI · SHARED 0–8 GB SCALE', '同一个 PHI-4-MINI · 共用 0–8 GB 尺')}</text>
        <text x="30" y="140" class="tag">0</text>
        <text x="350" y="140" text-anchor="end" class="tag">8 GB</text>
        <text x="220" y="140" text-anchor="middle" class="tag"><tspan fill="var(--gen)">■ </tspan>{t('reported GPU memory', '报告的 GPU 显存')}</text>
      {:else}
        <text x="58" y="84" class="tag">0</text>
        <text x="258" y="84" text-anchor="end" class="tag">8 GB</text>
        <text x="158" y="84" text-anchor="middle" class="tag"><tspan fill="var(--gen)">■ </tspan>{t('reported', '报告值')}</text>
      {/if}
      {#each memories as memory}
        {@const y = phone ? 104 + (memory.at - 1) * 32 : 170 + (memory.at - 1) * 60}
        <g data-mech="memory-bar" data-record={`memory-${memory.id}`} data-at={memory.at} data-state={stateAt(memory.at)}
          data-values={valuesAt(memory.at, `checkpoint=${memory.id};memoryGB=${memory.value};axisGB=${AXIS};width=${barWidth(memory.value)}`)} class:current-field={currentAt(memory.at)}>
          <text x={phone ? 8 : 30} y={y - 6} class="tag">{phone ? t(memory.phone, memory.phoneZh) : t(memory.label, memory.labelZh)}</text>
          <rect x={phone ? 58 : 30} y={y} width={barWidth(memory.value)} height={phone ? 14 : 30} rx="6" fill="var(--bg)" stroke={currentAt(memory.at) ? 'var(--accent)' : 'var(--line)'} />
          {#if phase >= memory.at}
            <g transition:fade={{ duration: motion(300) }}>
              <rect x={phone ? 58 : 30} y={y} width={barWidth(memory.value)} height={phone ? 14 : 30} rx="6" fill="var(--gen)" />
              <text x={phone ? 58 + barWidth(memory.value) + 5 : 30 + barWidth(memory.value) + 8} y={y + (phone ? 13 : 21)} class={phone ? 'tag strong' : 'slab strong small'}>{memory.value} GB</text>
            </g>
          {:else if !phone}
            <text x="38" y={y + 21} class="tag">{t('pending', '等待')}</text>
          {/if}
        </g>
      {/each}

      {#if !phone}
        <g data-mech="skip-base" data-record="skip-base" data-at="0" data-state={stateAt(0)}
          data-values={`skipModules=${BASE_SKIPS.join(',')};count=${BASE_SKIPS.length};source=Ch53-Step6`} class:current-field={currentAt(0)} class="skip-record">
          <rect x="460" y="104" width="240" height="236" rx="10" fill="var(--bg)" stroke={currentAt(0) || currentAt(5) || currentAt(6) ? 'var(--accent)' : 'var(--line)'} />
          <text x="470" y="122" class="slab strong small">{t('DYNAMIC CONFIG · SKIP LIST', '动态版配置 · 跳过名单')}</text>
          <text x="470" y="142" class="tag">{t('FROM CH. 53 STEP 6 · 4 NAMES', '来自第 53 章第 6 步 · 4 个名称')}</text>
          <text x="470" y="162" class="mono">lm_head</text>
          <text x="470" y="180" class="mono">multi_modal_projector</text>
          <text x="470" y="198" class="mono">merger</text>
          <text x="470" y="216" class="mono">modality_projection</text>
        </g>
        <g data-mech="skip-extra" data-record="skip-extra" data-at="5" data-state={stateAt(5)}
          data-values={valuesAt(5, `extraSkips=${EXTRA_SKIPS.join(',')};allSkips=${ALL_SKIPS.join(',')};count=${ALL_SKIPS.length}`)} class:current-field={currentAt(5)}>
          {#if phase >= 5}
            <g transition:fade={{ duration: motion(300) }}>
              <text x="470" y="238" class="tag strong">{t('+ 3 MLP PREFIXES · 7 NAMES TOTAL', '+ 3 个 MLP prefix · 共 7 个名称')}</text>
              {#each EXTRA_SKIPS as name, i}<text x="470" y={256 + i * 18} class="mono">{name}</text>{/each}
            </g>
          {:else}
            <text x="470" y="250" class="tag">{t('extra skips: pending', '新增跳过项：等待')}</text>
          {/if}
        </g>
        <g data-mech="skip-route" data-record="skip-route" data-at="6" data-state={stateAt(6)}
          data-values={valuesAt(6, 'extraMLPs=1,3,30;method=UnquantizedLinearMethod;precision=ordinary;otherLinearLayers=BNB')} class:current-field={currentAt(6)}>
          {#if phase >= 6}
            <g transition:fade={{ duration: motion(300) }}>
              <text x="470" y="316" class="tag strong">{t('3 added MLPs → unquantized', '三个新增 MLP → 未量化')}</text>
              <text x="470" y="332" class="tag">{t('other linear layers → BNB', '其他 linear 层 → BNB')}</text>
            </g>
          {/if}
        </g>
      {:else}
        <g data-mech="skip-base" data-record="skip-base" data-at="0" data-state={stateAt(0)}
          data-values={`skipModules=${BASE_SKIPS.join(',')};count=${BASE_SKIPS.length};source=Ch53-Step6`} class:current-field={currentAt(0)}>
          <text x={W / 2} y="194" text-anchor="middle" class="tag">{t('Ch. 53: lm_head · merger', '第 53 章：lm_head · merger')}</text>
          <text x={W / 2} y="206" text-anchor="middle" class="tag">multi_modal_projector · modality_projection</text>
        </g>
        <g data-mech="skip-extra" data-record="skip-extra" data-at="5" data-state={stateAt(5)}
          data-values={valuesAt(5, `extraSkips=${EXTRA_SKIPS.join(',')};allSkips=${ALL_SKIPS.join(',')};count=${ALL_SKIPS.length}`)} class:current-field={currentAt(5)}>
          {#if phase >= 5}<text x={W / 2} y="218" text-anchor="middle" class="tag strong" transition:fade={{ duration: motion(300) }}>{t('+ model.layers.{1,3,30}.mlp = 7 names', '+ model.layers.{1,3,30}.mlp = 7 个名称')}</text>{/if}
        </g>
        <g data-mech="skip-route" data-record="skip-route" data-at="6" data-state={stateAt(6)}
          data-values={valuesAt(6, 'extraMLPs=1,3,30;method=UnquantizedLinearMethod;precision=ordinary;otherLinearLayers=BNB')} class:current-field={currentAt(6)}>
          {#if phase >= 6}<text x={W / 2} y="232" text-anchor="middle" class="tag strong" transition:fade={{ duration: motion(300) }}>{t('3 MLPs → ordinary precision · other linear layers → BNB', '三个 MLP → 普通精度 · 其他 linear 层 → BNB')}</text>{/if}
        </g>
      {/if}

      <g data-mech="memory-comparison" data-record="memory-comparison" data-at="4" data-state={stateAt(4)}
        data-values={valuesAt(4, `dynamicGB=${DYNAMIC};bnbGB=${BNB};originalGB=${ORIGINAL};extraGB=${EXTRA_GB};savedGB=${SAVED_GB};savedPercent=${SAVED_PERCENT}`)} class:current-field={currentAt(4)} class="comparison-record">
        {#if !phone}<rect x="20" y="354" width="680" height="66" rx="10" fill="var(--bg)" stroke={currentAt(4) ? 'var(--accent)' : 'var(--line)'} />{/if}
        {#if phase >= 4}
          <g transition:fade={{ duration: motion(300) }}>
            <text x={W / 2} y={phone ? 246 : 380} text-anchor="middle" class={phone ? 'tag' : 'mono'}>{DYNAMIC} − {BNB} = {EXTRA_GB} GB {phone ? '' : t('more than BNB', '比 BNB 多')}</text>
            <text x={W / 2} y={phone ? 260 : 402} text-anchor="middle" class={phone ? 'tag strong' : 'slab strong small'}>{ORIGINAL} − {DYNAMIC} = {SAVED_GB.toFixed(2)} GB · ≈{SAVED_PERCENT}% {t('less than the original', '比未量化少')}</text>
          </g>
        {:else if !phone}
          <text x={W / 2} y="390" text-anchor="middle" class="tag">{t('comparison: pending', '对照：等待')}</text>
        {/if}
      </g>

      <g data-mech="cost-handoff" data-record="cost-handoff" data-at="7" data-state={stateAt(7)}
        data-values={valuesAt(7, 'next=gate_up-offsets;gateUp=gate+up-matrices-already-concatenated;consumer=Phi4-loader')}>
        {#if phase >= 7}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x={W / 2} y="274" text-anchor="middle" class="tag"><tspan fill="var(--accent)" data-summary-marker="cost-handoff">■ </tspan>{t('Planned Step 2: gate_up = gate + up joined → offsets?', '规划第 2 步：gate_up 已拼接 gate + up，offset 怎么算？')}</text>
            {:else}
              <text x={W / 2} y="440" text-anchor="middle" class="tag"><tspan fill="var(--accent)" data-summary-marker="cost-handoff">■ </tspan>{t('Planned Step 2: gate_up stores gate + up together. How should its shard offsets be counted?', '规划第 2 步：gate_up 把 gate 和 up 拼在一起。它的 shard offset 该怎样计算？')}</text>
            {/if}
          </g>
        {/if}
      </g>

      {#if !phone}<text x={W / 2} y="462" text-anchor="middle" class="boxtitle">{t('FIVE-STEP MAP · STEP 2 PLANNED: GATE_UP', '五步地图 · 第 2 步待做：GATE_UP')}</text>{/if}
      {#if phone}
        <text x={W / 2} y="286" text-anchor="middle" class="tag">{t('MAP · STEP 2 PLANNED: GATE_UP · 5 STEPS', '地图 · 第 2 步待做：GATE_UP · 5 步')}</text>
      {:else}
        {#each ROADMAP as entry, i}
          {@const column = i % 3}
          {@const row = Math.floor(i / 3)}
          <g data-record={`roadmap-${i + 1}`} data-state={i < steps.length ? 'implemented' : 'planned'} data-values={`step=${i + 1};status=${i < steps.length ? 'implemented' : 'planned'}`}>
            <text x={45 + column * 230} y={480 + row * 16} class="tag">{`${t(entry.en, entry.zh)}${i >= steps.length ? t(' · planned', ' · 待做') : ''}`}</text>
          </g>
        {/each}
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone
        ? t('article + pinned config · no GPU ran', '文章和固定配置 · 未运行 GPU')
        : t('Awesome unsloth.md + pinned HF config · article-reported memory · no model, checkpoint, kernel or GPU ran', 'Awesome unsloth.md 和固定 HF 配置 · 文章报告的显存 · 未运行模型、checkpoint、kernel 或 GPU')}</text>
    </svg>
  </div>
  <StepControls {step} total={steps.length} {caption} {captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => { phase = 0; step = s; }} {prev} {next} />
</figure>

<style>
  .current-field > rect { stroke: var(--accent); }
  .current-field text { fill: var(--accent); }
  @media (max-width: 600px) {
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
