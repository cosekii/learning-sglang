<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import StepControls from '../StepControls.svelte';
  import LoopProgress from '../LoopProgress.svelte';
  import type { NavLink } from '../../chapters';
  import { lang } from '../../i18n';
  import type { Deep } from '../../deep';
  import { LOAD_MODEL_BF16_BYTES, LOAD_MODEL_BYTES_PER_MIB, LOAD_MODEL_TOTAL_MIB, STATE_DICT_ENTRIES, STATE_DICT_ENTRY_COUNT, STATE_DICT_LAYER, STATE_DICT_TOTAL_VALUES, STATE_DICT_TOTAL_BYTES, STATE_DICT_TOTAL_MIB, STATE_DICT_QKV_RATIO, STATE_DICT_SHARED_VALUES, STATE_DICT_SHARED_MIB, STATE_DICT_VOCAB_NAME_SUM_MIB, STATE_DICT_DISTINCT_VALUES, STATE_DICT_DISTINCT_BYTES, STATE_DICT_DISTINCT_MIB, STATE_DICT_DISTINCT_BAR_RATIO, STATE_DICT_MODEL_REVISION, STATE_DICT_OFFICIAL_BF16_VALUES, STATE_DICT_OFFICIAL_TOTAL_VALUES, STATE_DICT_OFFICIAL_DIFFERENCE } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const fmt = (value: number) => value.toLocaleString('en-US');
  const mib = (value: number) => {
    const [whole, fraction] = String(value).split('.');
    return `${fmt(Number(whole))}${fraction ? `.${fraction}` : ''}`;
  };
  const captions = [
    `The 147-name sum is ${mib(STATE_DICT_TOTAL_MIB)} MiB. It is about ${STATE_DICT_QKV_RATIO.toFixed(0)} times one layer's QKV tensors.`,
    `Two names share one parameter. Distinct bf16 values occupy ${mib(STATE_DICT_DISTINCT_MIB)} MiB, ${STATE_DICT_SHARED_MIB} MiB less.`,
    `The official BF16 value count matches our deduplicated count: ${fmt(STATE_DICT_DISTINCT_VALUES)}.`,
  ];
  const captionsZh = [
    `state_dict 的 147 项合计 ${mib(STATE_DICT_TOTAL_MIB)} MiB，约是一层 QKV 的 ${STATE_DICT_QKV_RATIO.toFixed(0)} 倍。`,
    `两个名字共用一份参数。不同参数占 ${mib(STATE_DICT_DISTINCT_MIB)} MiB，少 ${STATE_DICT_SHARED_MIB} MiB。`,
    `官方 BF16 值数与去重值数相等，都是 ${fmt(STATE_DICT_DISTINCT_VALUES)}。`,
  ];
  const stepOneActions = [
    { en: 'The first entry maps token IDs to vectors.', zh: '第一项把 token ID 映射成向量。' },
    { en: `Sixteen layers contribute ${STATE_DICT_LAYER.count * STATE_DICT_LAYER.entriesPerLayer} names and most values.`, zh: `16 层贡献 ${STATE_DICT_LAYER.count * STATE_DICT_LAYER.entriesPerLayer} 个名字和大部分值。` },
    { en: 'The final norm adds 2,048 scale values.', zh: '最后的 norm 增加 2,048 个缩放值。' },
    { en: 'lm_head adds another vocabulary-shaped name.', zh: 'lm_head 又加入一个词表形状的名字。' },
    { en: `The ${STATE_DICT_ENTRY_COUNT}-name sum is ${mib(STATE_DICT_TOTAL_MIB)} MiB.`, zh: `${STATE_DICT_ENTRY_COUNT} 个名字的总和是 ${mib(STATE_DICT_TOTAL_MIB)} MiB。` },
    { en: 'Do all 147 names own separate storage?', zh: '147 个名字都有独立存储吗？' },
  ];
  const stepTwoActions = [
    { en: `Step 1 counted both vocabulary names: ${STATE_DICT_SHARED_MIB} + ${STATE_DICT_SHARED_MIB} MiB.`, zh: `第 1 步把两个词表名字各算 ${STATE_DICT_SHARED_MIB} MiB。` },
    { en: 'The pinned config sets tie_word_embeddings = true.', zh: '固定配置写入 tie_word_embeddings = true。' },
    { en: 'tie_weights() makes both modules use one Parameter.', zh: 'tie_weights() 让两个模块共用一份参数。' },
    { en: 'Both module paths now reference that same Parameter.', zh: '两个模块路径现在引用同一份参数。' },
    { en: `The account keeps ${STATE_DICT_ENTRY_COUNT} names but drops one repeated matrix.`, phoneEn: `${STATE_DICT_ENTRY_COUNT} names stay · remove one repeated matrix`, zh: `总账保留 ${STATE_DICT_ENTRY_COUNT} 个名字，但去掉一份重复矩阵。` },
    { en: `Count the repeated ${STATE_DICT_SHARED_MIB} MiB matrix once, not twice.`, zh: `重复的 ${STATE_DICT_SHARED_MIB} MiB 矩阵只算一次。` },
    { en: 'Next: does the official BF16 count match this payload?', phoneEn: 'Next: does the official BF16 count match?', zh: '下一步：官方 BF16 参数数等于这份总量吗？' },
  ];
  const stepThreeActions = [
    { en: `Step 2 leaves ${fmt(STATE_DICT_DISTINCT_VALUES)} distinct bf16 values.`, phoneEn: `Step 2: ${fmt(STATE_DICT_DISTINCT_VALUES)} distinct values`, zh: `第 2 步留下 ${fmt(STATE_DICT_DISTINCT_VALUES)} 个不同参数值。` },
    { en: `Read the same saved model version: ${STATE_DICT_MODEL_REVISION.slice(0, 7)}…`, zh: `读取同一个保存的模型版本：${STATE_DICT_MODEL_REVISION.slice(0, 7)}…` },
    { en: `The repository's metadata reports BF16 = ${fmt(STATE_DICT_OFFICIAL_BF16_VALUES)}.`, phoneEn: `Metadata: BF16 = ${fmt(STATE_DICT_OFFICIAL_BF16_VALUES)}`, zh: `仓库元数据写着 BF16 = ${fmt(STATE_DICT_OFFICIAL_BF16_VALUES)}。` },
    { en: `The all-values total is the same: every parameter value is BF16.`, phoneEn: `All values = ${fmt(STATE_DICT_OFFICIAL_TOTAL_VALUES)} · all are BF16`, zh: `全部值的总数也相同：每个参数值都是 BF16。` },
    { en: `Official BF16 count − our distinct count = ${STATE_DICT_OFFICIAL_DIFFERENCE}.`, zh: `官方 BF16 值数 − 去重值数 = ${STATE_DICT_OFFICIAL_DIFFERENCE}。` },
    { en: 'The counts match. This checks counts, not runtime memory.', phoneEn: 'Counts match · runtime memory unmeasured', zh: '两份值数相等。这里核对值数，不测运行时内存。' },
  ];
  const noteLines = [
    { en: 'state_dict = named number tables · recall: norm = scale vector', zh: 'state_dict = 有名字的数字表 · 回顾：norm = 缩放向量' },
    { en: 'recall: MLP = token-vector math · middle width 8,192', zh: '回顾：MLP = token 向量计算 · 中间宽度 8,192' },
  ];
  const role = (id: string) => id === 'embedding' ? t('token ID → vector', 'token ID → 向量')
    : id === 'layers' ? t('repeated model blocks', '重复的模型块')
    : id === 'norm' ? t('final scale values', '最后的缩放值')
    : t('recall: vector → vocabulary scores', '回顾：向量 → 词表分数');
  const actionText = (action: { en: string; zh: string; phoneEn?: string }) => phone && action.phoneEn ? t(action.phoneEn, action.zh) : t(action.en, action.zh);

  let step = $state(0);
  const actions = $derived(step === 0 ? stepOneActions : step === 1 ? stepTwoActions : stepThreeActions);
  const caption = $derived(captions[step]);
  const captionZh = $derived(captionsZh[step]);
  $effect(() => {
    const q = Number(new URLSearchParams(window.location.search).get('step'));
    if (q >= 1 && q <= captions.length) step = q - 1;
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
  const PHASE_MS = 1400, REST_MS = 3000;
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    phase = 0;
    if (reduceMotion) { phase = actions.length - 1; return; }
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
  const current = $derived(actions[Math.min(phase, actions.length - 1)]);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? 368 : 560);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={actions.length - 1}>
  <div class="canvas">
    <svg viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label={$lang === 'zh' ? captionZh : caption}>
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? 230 : 640} y={phone && step === 1 ? 6 : 10} />{/if}
      {#if step === 0}
      <text x={phone ? 14 : 20} y="32" class="title">{phone ? t('Whole state_dict', '整个 state_dict') : t('The whole state_dict, name by name', '整个 state_dict，按名字逐项求和')}</text>
      <text x={phone ? 14 : 20} y={phone ? 48 : 52} class="label">{phone ? t('state_dict = named tables · recall: norm = scale vector', 'state_dict = 数字表 · 回顾：norm = 缩放向量') : t(noteLines[0].en, noteLines[0].zh)}</text>
      <text x={phone ? 14 : 20} y={phone ? 64 : 68} class="label">{t(noteLines[1].en, noteLines[1].zh)}</text>
      {#if phone && phase >= 5}
        <g data-storage-question data-state="open"><text x="14" y={phone ? 82 : 86} class="action">{actionText(current)}</text></g>
      {:else}
        <text x={phone ? 14 : 20} y={phone ? 82 : 86} class="action">{actionText(current)}</text>
      {/if}

      {#if !phone}
        <rect x="20" y="96" width="680" height="180" rx="12" fill="var(--panel)" stroke="var(--line)" />
        <rect x="30" y="108" width="10" height="10" rx="2" fill="var(--accent)" />
        <text x="46" y="116" class="boxtitle">STATE_DICT · BLUE = COUNTED</text>
        <text x="684" y="116" text-anchor="end" class="small">Ch. 41 Step 1 · QKV = {LOAD_MODEL_TOTAL_MIB} MiB</text>
        {#each STATE_DICT_ENTRIES as entry}
          {@const y = 126 + entry.index * 36}
          {@const counted = phase >= entry.index}
          <g data-state-entry={entry.id} data-state={counted ? 'counted' : 'waiting'}>
            <rect x="30" {y} width="660" height="34" rx="7" fill="var(--bg)" stroke={counted ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === entry.index ? 2 : 1} stroke-dasharray={counted ? undefined : '4 3'} />
            {#if counted}
              <text x="40" y={y + 11} class="boxtitle">{entry.name}</text>
              <text x="40" y={y + 29} class="small">{role(entry.id)} · {entry.entries} {entry.entries === 1 ? t('entry', '项') : t('entries', '项')}</text>
              <text x="680" y={y + 11} text-anchor="end" class="mono">{entry.shape}</text>
              <text x="680" y={y + 29} text-anchor="end" class="mono">{fmt(entry.values)} values · {fmt(entry.bytes)} B = {mib(entry.mib)} MiB</text>
            {:else}
              <text x="40" y={y + 22} class="small">{t('waiting for the next entry', '等待下一项')}</text>
            {/if}
          </g>
        {/each}

        <rect x="20" y="288" width="410" height="146" rx="11" fill="var(--panel)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase >= 1 ? undefined : '4 3'} />
        <g data-layer-breakdown data-state={phase >= 1 ? 'derived' : 'waiting'}>
          <text x="36" y="306" class="boxtitle">{t('ONE MODEL BLOCK → 16', '一个模型块 → 16 层')}</text>
          {#if phase >= 1}
            <text x="36" y="326" class="mono">QKV = (2,048+512+512) × 2,048 = {fmt(STATE_DICT_LAYER.qkvValues)}</text>
            <text x="36" y="346" class="mono">O (attention output) = 2,048 × 2,048 = {fmt(STATE_DICT_LAYER.oValues)}</text>
            <text x="36" y="366" class="mono">MLP = 3 × 2,048 × 8,192 = {fmt(STATE_DICT_LAYER.mlpValues)}</text>
            <text x="36" y="386" class="mono">2 norms (scales) = 2 × 2,048 = {fmt(STATE_DICT_LAYER.normValues)}</text>
            <text x="36" y="406" class="total">sum = {fmt(STATE_DICT_LAYER.values)} values / layer</text>
            <text x="36" y="426" class="mono">16 × {fmt(STATE_DICT_LAYER.values)} = {fmt(STATE_DICT_LAYER.totalValues)} values</text>
          {:else}
            <text x="36" y="350" class="total">one layer = ?</text>
            <text x="36" y="376" class="small">{t('QKV is already known from Ch. 41.', 'QKV 已在第 41 章算出。')}</text>
          {/if}
        </g>

        <rect x="444" y="288" width="256" height="146" rx="11" fill="var(--panel)" stroke={phase >= 4 ? 'var(--fg)' : 'var(--line)'} stroke-dasharray={phase >= 4 ? undefined : '4 3'} />
        <g data-entry-total data-state={phase >= 4 ? 'summed' : 'waiting'}>
          <text x="460" y="306" class="boxtitle">{t('ENTRY SUM', '逐项总和')}</text>
          {#if phase >= 4}
            <text x="460" y="326" class="total">{STATE_DICT_ENTRY_COUNT} entries</text>
            <text x="460" y="346" class="mono">1 + (16 × 9) + 1 + 1</text>
            <text x="460" y="366" class="mono">{fmt(STATE_DICT_TOTAL_VALUES)} values</text>
            <text x="460" y="386" class="mono">× {LOAD_MODEL_BF16_BYTES} B = {fmt(STATE_DICT_TOTAL_BYTES)} B</text>
            <text x="460" y="406" class="mono">÷ {fmt(LOAD_MODEL_BYTES_PER_MIB)} B / MiB</text>
            <text x="460" y="426" class="total">= {mib(STATE_DICT_TOTAL_MIB)} MiB</text>
          {:else}
            <text x="460" y="350" class="total">entry sum = ?</text>
            <text x="460" y="376" class="small">{t('Count every name first.', '先数完每个名字。')}</text>
          {/if}
        </g>

        {#if phase >= 5}
          <g data-storage-question data-state="open">
            <rect x="20" y="440" width="680" height="72" rx="10" fill="var(--panel)" stroke="var(--fg)" stroke-dasharray="5 3" />
            <text x="38" y="460" class="mono">entry sum = 262,668,288 + 973,144,064 + 2,048 + 262,668,288</text>
            <text x="38" y="482" class="total">{mib(STATE_DICT_TOTAL_MIB)} ÷ {LOAD_MODEL_TOTAL_MIB} ≈ {STATE_DICT_QKV_RATIO.toFixed(2)}× one layer's QKV</text>
            <text x="38" y="504" class="small">{t(`${STATE_DICT_ENTRY_COUNT} names counted. Do they all own separate storage?`, `已计入 ${STATE_DICT_ENTRY_COUNT} 个名字。它们各自拥有独立存储吗？`)}</text>
          </g>
        {/if}
      {:else}
        <rect x="12" y="92" width="276" height="136" rx="10" fill="var(--panel)" stroke="var(--line)" />
        <rect x="20" y="97" width="8" height="8" rx="2" fill="var(--accent)" />
        <text x="34" y="104" class="boxtitle">{phase >= 5 ? `${mib(STATE_DICT_TOTAL_MIB)} ÷ ${LOAD_MODEL_TOTAL_MIB} ≈ ${STATE_DICT_QKV_RATIO.toFixed(2)}×` : 'STATE_DICT · BLUE = COUNTED'}</text>
        {#each STATE_DICT_ENTRIES as entry}
          {@const y = 110 + entry.index * 28}
          {@const counted = phase >= entry.index}
          <g data-state-entry={entry.id} data-state={counted ? 'counted' : 'waiting'}>
            <rect x="16" {y} width="268" height="28" rx="5" fill="var(--bg)" stroke={counted ? 'var(--accent)' : 'var(--line)'} stroke-width={phase === entry.index ? 2 : 1} stroke-dasharray={counted ? undefined : '4 3'} />
            {#if counted}
              <text x="22" y={y + 10} class="boxtitle">{entry.phoneName}</text>
              {#if entry.id === 'layers'}
                <text x="22" y={y + 24} class="mono">{fmt(entry.values)} values · {mib(entry.mib)} MiB</text>
              {:else}
                <text x="22" y={y + 24} class="mono">{fmt(entry.values)}={entry.shape.replaceAll(' ', '')}·{mib(entry.mib)} MiB</text>
              {/if}
            {:else}
              <text x="22" y={y + 18} class="small">{t('waiting', '等待')}</text>
            {/if}
          </g>
        {/each}

        <rect x="12" y="232" width="276" height="72" rx="8" fill="var(--panel)" stroke={phase >= 1 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase >= 1 ? undefined : '4 3'} />
        <g data-layer-breakdown data-state={phase >= 1 ? 'derived' : 'waiting'}>
          {#if phase >= 1}
            <text x="20" y="242" class="mono">QKV=(2,048+512+512)×2,048={fmt(STATE_DICT_LAYER.qkvValues)}</text>
            <text x="20" y="256" class="mono">O(attention output)=2,048×2,048={fmt(STATE_DICT_LAYER.oValues)}</text>
            <text x="20" y="270" class="mono">MLP=3×2,048×8,192={fmt(STATE_DICT_LAYER.mlpValues)}</text>
            <text x="20" y="284" class="mono">norms(scales)=2×2,048={fmt(STATE_DICT_LAYER.normValues)}</text>
            <text x="20" y="298" class="mono">sum={fmt(STATE_DICT_LAYER.values)}×16={fmt(STATE_DICT_LAYER.totalValues)}</text>
          {:else}
            <text x="20" y="270" class="total">one layer = ?</text>
          {/if}
        </g>

        <rect x="12" y="308" width="276" height="40" rx="8" fill="var(--panel)" stroke={phase >= 4 ? 'var(--fg)' : 'var(--line)'} stroke-dasharray={phase >= 4 ? undefined : '4 3'} />
        <g data-entry-total data-state={phase >= 4 ? 'summed' : 'waiting'}>
          {#if phase >= 4}
            <text x="20" y="316" class="mono">1+(16×9)+1+1={STATE_DICT_ENTRY_COUNT}</text>
            <text x="168" y="316" class="mono">{fmt(STATE_DICT_TOTAL_VALUES)} values</text>
            <text x="20" y="330" class="mono">×{LOAD_MODEL_BF16_BYTES} B={fmt(STATE_DICT_TOTAL_BYTES)} B</text>
            <text x="20" y="344" class="mono">÷{fmt(LOAD_MODEL_BYTES_PER_MIB)}={mib(STATE_DICT_TOTAL_MIB)} MiB</text>
          {:else}
            <text x="20" y="332" class="total">entry sum = ?</text>
          {/if}
        </g>
      {/if}

      {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">Awesome d1f309 · {t('name-by-name state_dict account', 'state_dict 按名字逐项求和')}</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('name sum · distinct storage unknown · VRAM unmeasured', '名字总和 · 独立存储未定 · VRAM 未测') : t('name sum · distinct storage and measured VRAM not established', '名字总和 · 未确定独立存储或实测 VRAM')}</text>
      {:else if step === 1}
      <defs>
        <marker id="tie-arrow" viewBox="0 0 8 8" refX="7" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0,0 L8,4 L0,8 z" fill="var(--fg)" /></marker>
      </defs>
      <text x={phone ? 14 : 20} y="32" class="title">{phone ? t('Two names, one parameter', '两个名字，共用参数') : t('Two names, one stored parameter', '两个名字，共用一份参数')}</text>
      <text x={phone ? 14 : 20} y={phone ? 48 : 52} class="label">{phone ? t('state_dict = named tables · Parameter = learned weights', 'state_dict = 数字表 · Parameter = 学习得到的权重') : t('state_dict = named tables · Parameter = weights updated during training', 'state_dict = 数字表 · Parameter = 训练时更新的权重')}</text>
      <text x={phone ? 14 : 20} y={phone ? 64 : 68} class="label">{phone ? t('tie = same Parameter · blue = names · orange = values', 'tie = 共用参数 · 蓝色 = 名字 · 橙色 = 共享值') : t('tie = share one Parameter · blue = names · orange = shared stored values', 'tie = 共用一份参数 · 蓝色 = 名字 · 橙色 = 共享存储值')}</text>
      {#if phase === 6}
        <g data-next-check data-state="open"><text x={phone ? 14 : 20} y={phone ? 82 : 86} class="action">{actionText(current)}</text></g>
      {:else}
        <text x={phone ? 14 : 20} y={phone ? 82 : 86} class="action">{actionText(current)}</text>
      {/if}

      {#if !phone}
        <rect x="20" y="104" width="330" height="190" rx="11" fill="var(--panel)" stroke="var(--line)" />
        <rect x="32" y="114" width="10" height="10" rx="2" fill="var(--accent)" />
        <text x="48" y="123" class="boxtitle">{t('TWO MODULE PATHS', '两个模块路径')}</text>
        <g data-tie-name="embedding" data-state="listed">
          <rect x="32" y="136" width="306" height="56" rx="7" fill="var(--bg)" stroke="var(--accent)" />
          <text x="44" y="156" class="boxtitle">model.embed_tokens.weight</text>
          <text x="44" y="180" class="mono">{STATE_DICT_SHARED_MIB} MiB · {t('token ID → vector', 'token ID → 向量')}</text>
        </g>
        <g data-tie-name="lm-head" data-state="listed">
          <rect x="32" y="202" width="306" height="56" rx="7" fill="var(--bg)" stroke="var(--accent)" />
          <text x="44" y="222" class="boxtitle">lm_head.weight</text>
          <text x="44" y="246" class="mono">{STATE_DICT_SHARED_MIB} MiB · {t('vector → vocabulary scores', '向量 → 词表分数')}</text>
        </g>
        <text x="185" y="282" text-anchor="middle" class="total">{t('state_dict keeps both · two-name sum', 'state_dict 保留两个名字 · 计入')} = {fmt(STATE_DICT_VOCAB_NAME_SUM_MIB)} MiB</text>

        <rect x="370" y="104" width="330" height="190" rx="11" fill="var(--panel)" stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} stroke-dasharray={phase >= 2 ? undefined : '4 3'} />
        <rect data-shared-swatch x="382" y="114" width="10" height="10" rx="2" fill={phase >= 2 ? 'var(--gen)' : 'var(--line)'} />
        <text x="398" y="123" class="boxtitle">{t('WEIGHT TYING', '权重共享')}</text>
        <g data-shared-parameter data-state={phase === 0 ? 'waiting' : phase === 1 ? 'configured' : phase === 2 ? 'assigned' : 'linked'}>
          {#if phase === 0}
            <text x="535" y="198" text-anchor="middle" class="total">storage identity = ?</text>
            <text x="535" y="224" text-anchor="middle" class="small">{t('Check the pinned config first.', '先检查固定配置。')}</text>
          {:else}
            <text x="386" y="146" class="small">config.json</text>
            <text x="686" y="146" text-anchor="end" class="mono">tie_word_embeddings = true</text>
            {#if phase >= 2}
              <rect x="384" y="160" width="302" height="86" rx="8" fill="var(--gen-soft)" stroke="var(--gen)" stroke-width={phase === 2 ? 2 : 1} />
              <text x="400" y="182" class="boxtitle">{t('ONE SHARED PARAMETER', '一份共享参数')}</text>
              <text x="400" y="206" class="mono">{fmt(STATE_DICT_SHARED_VALUES)} values</text>
              <text x="400" y="228" class="total">{STATE_DICT_SHARED_MIB} MiB · {t('same object', '同一个对象')}</text>
            {/if}
            {#if phase >= 3}
              <path d="M338 164 C360 164, 362 190, 384 190" fill="none" stroke="var(--fg)" stroke-width="2" marker-end="url(#tie-arrow)" />
              <path d="M338 230 C360 230, 362 216, 384 216" fill="none" stroke="var(--fg)" stroke-width="2" marker-end="url(#tie-arrow)" />
              <text x="535" y="276" text-anchor="middle" class="small">{t('both names → the same Parameter', '两个名字 → 同一份参数')}</text>
            {/if}
          {/if}
        </g>

        <rect x="20" y="308" width="300" height="112" rx="10" fill="var(--panel)" stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase >= 4 ? undefined : '4 3'} />
        <g data-name-account data-state={phase >= 4 ? 'compared' : 'waiting'}>
          <text x="34" y="328" class="boxtitle">{t('WHAT THE ACCOUNT KEEPS', '总账保留什么')}</text>
          {#if phase >= 4}
            <text x="34" y="350" class="mono">state_dict() → {t(`${STATE_DICT_ENTRY_COUNT} names stay`, `保留 ${STATE_DICT_ENTRY_COUNT} 个名字`)}</text>
            <text x="34" y="372" class="small">{t('payload → remove one repeated matrix', '参数总量 → 去掉一份重复矩阵')}</text>
            <text x="34" y="394" class="small">{t('both modules and their uses stay', '两个模块及其用途都保留')}</text>
          {:else}
            <text x="34" y="372" class="total">name account = ?</text>
          {/if}
        </g>

        <g data-payload-account data-state={phase >= 5 ? 'derived' : 'waiting'}>
          <rect x="334" y="308" width="366" height="112" rx="10" fill="var(--panel)" stroke={phase >= 5 ? 'var(--gen)' : 'var(--line)'} stroke-dasharray={phase >= 5 ? undefined : '4 3'} />
          <text x="348" y="328" class="boxtitle">{t('DISTINCT PARAMETER PAYLOAD', '不同参数的存储量')}</text>
          {#if phase >= 5}
            <text x="348" y="350" class="mono">{fmt(STATE_DICT_TOTAL_VALUES)} − {fmt(STATE_DICT_SHARED_VALUES)}</text>
            <text x="348" y="370" class="mono">= {fmt(STATE_DICT_DISTINCT_VALUES)} values × {LOAD_MODEL_BF16_BYTES} B</text>
            <text x="348" y="390" class="mono">= {fmt(STATE_DICT_DISTINCT_BYTES)} B ÷ {fmt(LOAD_MODEL_BYTES_PER_MIB)}</text>
            <text x="348" y="410" class="total">= {mib(STATE_DICT_DISTINCT_MIB)} MiB · −{STATE_DICT_SHARED_MIB} MiB</text>
            <rect x="20" y="430" width="680" height="82" rx="10" fill="var(--panel)" stroke="var(--line)" />
            <text x="34" y="452" class="small">{t('147-name sum', '147 名总和')}</text>
            <rect data-bar="name-sum" x="160" y="440" width="320" height="14" rx="4" fill="var(--accent)" />
            <text x="492" y="452" class="mono">{mib(STATE_DICT_TOTAL_MIB)} MiB</text>
            <text x="34" y="482" class="small">{t('distinct parameters', '不同参数')}</text>
            <rect data-bar="distinct" x="160" y="470" width={320 * STATE_DICT_DISTINCT_BAR_RATIO} height="14" rx="4" fill="var(--gen)" />
            <text x="492" y="482" class="mono">{mib(STATE_DICT_DISTINCT_MIB)} MiB</text>
            <text x="160" y="502" class="small">{t('same origin and scale · orange is one 501 MiB matrix shorter', '同一原点与比例 · 橙色少一份 501 MiB 矩阵')}</text>
          {:else}
            <text x="348" y="372" class="total">payload = ?</text>
          {/if}
        </g>
      {:else}
        <rect x="12" y="92" width="140" height="108" rx="9" fill="var(--panel)" stroke="var(--line)" />
        <text x="20" y="104" class="boxtitle">{t('TWO PATHS', '两个路径')}</text>
        <g data-tie-name="embedding" data-state="listed">
          <text x="20" y="118" class="boxtitle">model.embed_tokens</text>
          <text x="20" y="131" class="mono">.weight · {STATE_DICT_SHARED_MIB} MiB</text>
        </g>
        <g data-tie-name="lm-head" data-state="listed">
          <text x="20" y="151" class="boxtitle">lm_head.weight</text>
          <text x="20" y="164" class="mono">scores · {STATE_DICT_SHARED_MIB} MiB</text>
        </g>
        <text x="20" y="188" class="total">{t('name sum', '名字计入')} = {fmt(STATE_DICT_VOCAB_NAME_SUM_MIB)} MiB</text>

        <rect x="156" y="92" width="132" height="108" rx="9" fill="var(--panel)" stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} stroke-dasharray={phase >= 2 ? undefined : '4 3'} />
        <g data-shared-parameter data-state={phase === 0 ? 'waiting' : phase === 1 ? 'configured' : phase === 2 ? 'assigned' : 'linked'}>
          <text x="164" y="104" class="boxtitle">{t('ONE PARAMETER', '一份参数')}</text>
          {#if phase === 0}
            <text x="164" y="142" class="total">storage = ?</text>
          {:else}
            <text x="164" y="118" class="boxtitle">tie_word_embeddings</text>
            <text x="164" y="131" class="mono">= true</text>
            {#if phase >= 2}
              <text x="164" y="151" class="mono">{fmt(STATE_DICT_SHARED_VALUES)}</text>
              <text x="164" y="164" class="mono">values · {STATE_DICT_SHARED_MIB} MiB</text>
              <text x="164" y="181" class="small">{t('same object', '同一个对象')}</text>
            {/if}
            {#if phase >= 3}<text x="164" y="194" class="small">{t('2 names → 1 Parameter', '2 个名字 → 1 份参数')}</text>{/if}
          {/if}
        </g>

        <rect x="12" y="204" width="276" height="44" rx="8" fill="var(--panel)" stroke={phase >= 4 ? 'var(--accent)' : 'var(--line)'} stroke-dasharray={phase >= 4 ? undefined : '4 3'} />
        <g data-name-account data-state={phase >= 4 ? 'compared' : 'waiting'}>
          {#if phase >= 4}
            <text x="20" y="216" class="mono">state_dict: {t(`${STATE_DICT_ENTRY_COUNT} names stay`, `保留 ${STATE_DICT_ENTRY_COUNT} 个名字`)}</text>
            <text x="20" y="229" class="small">{t('payload: remove one repeated matrix', '参数总量：去掉一份重复矩阵')}</text>
            <text x="20" y="242" class="small">{t('both modules and their uses stay', '两个模块及其用途都保留')}</text>
          {:else}
            <text x="20" y="231" class="total">name account = ?</text>
          {/if}
        </g>

        <g data-payload-account data-state={phase >= 5 ? 'derived' : 'waiting'}>
          <rect x="12" y="252" width="276" height="96" rx="8" fill="var(--panel)" stroke={phase >= 5 ? 'var(--gen)' : 'var(--line)'} stroke-dasharray={phase >= 5 ? undefined : '4 3'} />
          {#if phase >= 5}
            <text x="20" y="264" class="total">{t('DISTINCT', '不同参数')} = {mib(STATE_DICT_DISTINCT_MIB)} MiB · −{STATE_DICT_SHARED_MIB} MiB</text>
            <text x="20" y="278" class="mono">{fmt(STATE_DICT_TOTAL_VALUES)} − {fmt(STATE_DICT_SHARED_VALUES)}</text>
            <text x="20" y="292" class="mono">= {fmt(STATE_DICT_DISTINCT_VALUES)} values × {LOAD_MODEL_BF16_BYTES} B</text>
            <text x="20" y="306" class="mono">= {fmt(STATE_DICT_DISTINCT_BYTES)} B ÷ {fmt(LOAD_MODEL_BYTES_PER_MIB)}</text>
            <text x="20" y="324" class="small">{t('name sum', '名字总和')}</text>
            <rect data-bar="name-sum" x="74" y="317" width="90" height="7" rx="2" fill="var(--accent)" />
            <text x="170" y="324" class="mono">{mib(STATE_DICT_TOTAL_MIB)}</text>
            <text x="20" y="338" class="small">{t('distinct', '不同参数')}</text>
            <rect data-bar="distinct" x="74" y="331" width={90 * STATE_DICT_DISTINCT_BAR_RATIO} height="7" rx="2" fill="var(--gen)" />
            <text x="170" y="338" class="mono">{mib(STATE_DICT_DISTINCT_MIB)}</text>
          {:else}
            <text x="20" y="305" class="total">payload = ?</text>
          {/if}
        </g>
      {/if}
      {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">HF config 921317 · transformers v4.45.2</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('parameter payload · checkpoint file and VRAM unmeasured', '参数存储量 · checkpoint 文件与 VRAM 未测') : t('distinct-parameter payload · checkpoint file and measured VRAM not established', '不同参数的存储量 · 未确定 checkpoint 文件或实测 VRAM')}</text>
      {:else}
      <text x={phone ? 14 : 20} y="32" class="title">{phone ? t('Official count', '核对官方参数数') : t('Check our count against the official count', '用官方参数数核对我们的总账')}</text>
      <text x={phone ? 14 : 20} y={phone ? 48 : 52} class="label">{t('metadata = facts reported with the model file', 'metadata = 模型文件附带的信息')}</text>
      <rect x={phone ? 14 : 20} y={phone ? 57 : 60} width="8" height="8" rx="2" fill="var(--gen)" />
      <text x={phone ? 28 : 34} y={phone ? 65 : 68} class="label">{t('orange = distinct BF16 values', '橙色 = 不同参数的 BF16 值')}</text>
      <text x={phone ? 14 : 20} y={phone ? 82 : 86} class="action">{actionText(current)}</text>

      {#if !phone}
        <g data-derived-account data-state="carried">
          <rect x="20" y="104" width="330" height="180" rx="11" fill="var(--panel)" stroke="var(--gen)" stroke-width={phase === 0 ? 2 : 1} />
          <rect x="32" y="114" width="10" height="10" rx="2" fill="var(--gen)" />
          <text x="48" y="123" class="boxtitle">{t('OUR DEDUPLICATED ACCOUNT', '我们的去重总账')}</text>
          <text x="36" y="148" class="small">Step 2 · 147 {t('names, one repeat removed', '个名字，去掉一份重复')}</text>
          <text x="36" y="182" class="mono">{fmt(STATE_DICT_TOTAL_VALUES)} − {fmt(STATE_DICT_SHARED_VALUES)}</text>
          <text x="36" y="214" class="total">= {fmt(STATE_DICT_DISTINCT_VALUES)} values</text>
          <text x="36" y="244" class="mono">× {LOAD_MODEL_BF16_BYTES} B = {mib(STATE_DICT_DISTINCT_MIB)} MiB</text>
          <text x="36" y="268" class="small">{t(`${STATE_DICT_SHARED_MIB} MiB less than the 147-name sum`, `比 147 名总和少 ${STATE_DICT_SHARED_MIB} MiB`)}</text>
        </g>

        <g data-official-metadata data-state={phase === 0 ? 'waiting' : phase === 1 ? 'revision' : phase === 2 ? 'bf16' : 'total'}>
          <rect x="370" y="104" width="330" height="180" rx="11" fill="var(--panel)" stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 1 && phase <= 3 ? 2 : 1} stroke-dasharray={phase >= 2 ? undefined : '4 3'} />
          <rect data-official-swatch x="382" y="114" width="10" height="10" rx="2" fill={phase >= 2 ? 'var(--gen)' : 'var(--line)'} />
          <text x="398" y="123" class="boxtitle">{t('OFFICIAL MODEL METADATA', '官方模型元数据')}</text>
          {#if phase === 0}
            <text x="535" y="190" text-anchor="middle" class="total">official BF16 = ?</text>
            <text x="535" y="218" text-anchor="middle" class="small">{t('Read the repository record next.', '下一步读取仓库记录。')}</text>
          {:else}
            <text x="386" y="148" class="small">meta-llama/Llama-3.2-1B-Instruct</text>
            <text x="386" y="170" class="mono">{t('saved version', '保存版本')} = {STATE_DICT_MODEL_REVISION.slice(0, 12)}…</text>
            {#if phase >= 2}
              <text x="386" y="198" class="small">{t('BF16 value count', 'BF16 值数')}</text>
              <text x="386" y="226" class="total">= {fmt(STATE_DICT_OFFICIAL_BF16_VALUES)} values</text>
            {/if}
            {#if phase >= 3}
              <text x="386" y="254" class="mono">{t('all values', '全部值')} = {fmt(STATE_DICT_OFFICIAL_TOTAL_VALUES)}</text>
              <text x="386" y="274" class="small">{t('BF16 count = all-values count', 'BF16 值数 = 全部值数')}</text>
            {/if}
          {/if}
        </g>

        <g data-count-comparison data-state={phase >= 4 ? 'matched' : 'waiting'}>
          <rect x="20" y="298" width="680" height="100" rx="10" fill="var(--panel)" stroke={phase >= 4 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase === 4 ? 2 : 1} stroke-dasharray={phase >= 4 ? undefined : '4 3'} />
          <text x="36" y="320" class="boxtitle">{t('OFFICIAL BF16 − OUR DISTINCT VALUES', '官方 BF16 − 我们的去重值数')}</text>
          {#if phase >= 4}
            <text x="360" y="352" text-anchor="middle" class="mono">{fmt(STATE_DICT_OFFICIAL_BF16_VALUES)} − {fmt(STATE_DICT_DISTINCT_VALUES)} = {STATE_DICT_OFFICIAL_DIFFERENCE}</text>
            <text x="360" y="380" text-anchor="middle" class="total">{t('exact value-count match · aggregate counts only', '值数完全相等 · 只比较总计值数')}</text>
          {:else}
            <text x="360" y="360" text-anchor="middle" class="total">official − distinct = ?</text>
          {/if}
        </g>

        {#if phase >= 5}
          <g data-chapter-account data-state="closed">
            <rect x="20" y="414" width="680" height="96" rx="10" fill="var(--panel)" stroke="var(--gen)" stroke-width="2" />
            <text x="36" y="434" class="boxtitle">{t('THE CHAPTER ACCOUNT', '本章总账')}</text>
            <text x="36" y="456" class="mono">{t('147-name sum', '147 名总和')} = {fmt(STATE_DICT_TOTAL_VALUES)} values</text>
            <text x="36" y="478" class="mono">− {t('one shared matrix', '一份共享矩阵')} = {fmt(STATE_DICT_SHARED_VALUES)} values · {STATE_DICT_SHARED_MIB} MiB</text>
            <text x="36" y="500" class="total">{t('distinct count', '去重值数')} = {t('official BF16', '官方 BF16')} = {fmt(STATE_DICT_DISTINCT_VALUES)} values</text>
          </g>
        {/if}
      {:else}
        <g data-derived-account data-state="carried">
          <rect x="12" y="92" width="276" height="82" rx="9" fill="var(--panel)" stroke="var(--gen)" stroke-width={phase === 0 ? 2 : 1} />
          <text x="20" y="104" class="boxtitle">{t('OUR ACCOUNT · 147 NAMES → DISTINCT', '我们的总账 · 147 名去重')}</text>
          <text x="20" y="126" class="mono">{fmt(STATE_DICT_TOTAL_VALUES)}−{fmt(STATE_DICT_SHARED_VALUES)}</text>
          <text x="20" y="148" class="total">= {fmt(STATE_DICT_DISTINCT_VALUES)} values</text>
          <text x="20" y="166" class="small">{mib(STATE_DICT_DISTINCT_MIB)} MiB · {t(`−${STATE_DICT_SHARED_MIB} MiB`, `少 ${STATE_DICT_SHARED_MIB} MiB`)}</text>
        </g>

        <g data-official-metadata data-state={phase === 0 ? 'waiting' : phase === 1 ? 'revision' : phase === 2 ? 'bf16' : 'total'}>
          <rect x="12" y="180" width="276" height="78" rx="9" fill="var(--panel)" stroke={phase >= 2 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase >= 1 && phase <= 3 ? 2 : 1} stroke-dasharray={phase >= 2 ? undefined : '4 3'} />
          <text x="20" y="192" class="boxtitle">{t('OFFICIAL METADATA', '官方元数据')}</text>
          {#if phase === 0}
            <text x="20" y="228" class="total">official BF16 = ?</text>
          {:else}
            <text x="20" y="210" class="mono">{t('saved version', '保存版本')} = {STATE_DICT_MODEL_REVISION.slice(0, 7)}…</text>
            {#if phase >= 2}<text x="20" y="230" class="total">BF16 = {fmt(STATE_DICT_OFFICIAL_BF16_VALUES)}</text>{/if}
            {#if phase >= 3}<text x="20" y="250" class="mono">{t('all values', '全部值')} = {fmt(STATE_DICT_OFFICIAL_TOTAL_VALUES)}</text>{/if}
          {/if}
        </g>

        <g data-count-comparison data-state={phase >= 4 ? 'matched' : 'waiting'}>
          <rect x="12" y="264" width="276" height="38" rx="8" fill="var(--panel)" stroke={phase >= 4 ? 'var(--gen)' : 'var(--line)'} stroke-width={phase === 4 ? 2 : 1} stroke-dasharray={phase >= 4 ? undefined : '4 3'} />
          {#if phase >= 4}
            <text x="20" y="280" class="mono">{fmt(STATE_DICT_OFFICIAL_BF16_VALUES)}−{fmt(STATE_DICT_DISTINCT_VALUES)}=0</text>
            <text x="20" y="296" class="small">{t('official − distinct = 0 · counts only', '官方 − 去重 = 0 · 只比值数')}</text>
          {:else}
            <text x="20" y="288" class="total">official − distinct = ?</text>
          {/if}
        </g>

        {#if phase >= 5}
          <g data-chapter-account data-state="closed">
            <rect x="12" y="308" width="276" height="38" rx="8" fill="var(--panel)" stroke="var(--gen)" stroke-width="2" />
            <text x="20" y="323" class="mono">{fmt(STATE_DICT_TOTAL_VALUES)}−{fmt(STATE_DICT_SHARED_VALUES)}</text>
            <text x="20" y="340" class="total">= {fmt(STATE_DICT_DISTINCT_VALUES)} = {t('official BF16', '官方 BF16')}</text>
          </g>
        {/if}
      {/if}
      {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">HF model metadata · {t('saved version', '保存版本')} {STATE_DICT_MODEL_REVISION.slice(0, 12)}…</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone ? t('metadata check · no model run · runtime memory unmeasured', '元数据核对 · 未运行模型 · 运行时内存未测') : t('metadata cross-check · no model run · runtime memory not measured', '元数据交叉核对 · 未运行模型 · 未测量运行时内存')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={captions.length} {caption} {captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => (step = s)} {prev} {next} />
</figure>

<style>
  .title { font-size: 19px; font-weight: 650; fill: var(--fg); }
  .label, .small { font-size: 13px; fill: var(--fg); }
  .action { font-size: 14px; font-weight: 650; fill: var(--fg); }
  .boxtitle { font-size: 12px; font-weight: 650; fill: var(--fg); }
  .mono { font-family: var(--mono); font-size: 12px; fill: var(--fg); }
  .total { font-size: 13px; font-weight: 700; fill: var(--fg); }
  @media (max-width: 600px) {
    .canvas > svg { max-height: 358px; }
    .title { font-size: 17px; }
    .label { font-size: 10.5px; }
    .action { font-size: 11px; }
    .boxtitle { font-size: 10.5px; }
    .mono { font-size: 10.5px; }
    .small { font-size: 10.5px; }
    .total { font-size: 11px; }
  }
  @media (max-width: 600px) {
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
