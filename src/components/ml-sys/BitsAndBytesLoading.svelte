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
    BNB_SAVED_MEMORY_GB as SAVED,
    BNB_SAVED_MEMORY_SHARE as SAVED_SHARE,
    BNB_SAVED_MEMORY_PERCENT as SAVED_PERCENT,
    BNB_CHECKPOINT_CONFIG as CONFIG,
  } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);

  const costActions = [
    { en: 'Read the model name and the shared 0–8 GB scale.', zh: '先看模型名和共用的 0–8 GB 尺。', phoneEn: 'same model · shared 0–8 GB scale', phoneZh: '同一模型 · 共用 0–8 GB 尺' },
    { en: 'The original model reports 7.27 GB of GPU memory.', zh: '未量化模型报告占用 7.27 GB GPU 显存。', phoneEn: 'original · 7.27 GB', phoneZh: '未量化 · 7.27 GB' },
    { en: 'The BNB 4-bit checkpoint reports 2.86 GB.', zh: 'BNB 4-bit 模型报告占用 2.86 GB。', phoneEn: 'BNB 4-bit · 2.86 GB', phoneZh: 'BNB 4-bit · 2.86 GB' },
    { en: 'Same model, same scale: 4.41 GB less, about 61%.', zh: '同一模型、同一尺：少 4.41 GB，约 61%。', phoneEn: '7.27−2.86=4.41 GB · ≈61%', phoneZh: '少 4.41 GB · 约 61%' },
    { en: 'Same model, same scale: 4.41 GB less, about 61%.', zh: '同一模型、同一尺：少 4.41 GB，约 61%。', phoneEn: '7.27−2.86=4.41 GB · ≈61%', phoneZh: '少 4.41 GB · 约 61%' },
  ];
  const configActions = [
    { en: 'Read quant_method and both load flags in the checkpoint.', zh: '先读 checkpoint 的 quant_method 和两个加载标记。', phoneEn: 'read quant_method + load flags', phoneZh: '读取 quant_method 和加载标记' },
    { en: 'The name bitsandbytes resolves to BitsAndBytesConfig.', zh: 'bitsandbytes 这个名字对应 BitsAndBytesConfig。', phoneEn: 'bitsandbytes → BitsAndBytesConfig', phoneZh: '名称 → BitsAndBytesConfig' },
    { en: 'from_config keeps 4-bit=true and 8-bit=false.', zh: 'from_config 保留 4-bit=true 和 8-bit=false。', phoneEn: 'from_config · 4bit=true · 8bit=false', phoneZh: '保留 4bit=true · 8bit=false' },
    { en: 'An ordinary LinearBase receives BitsAndBytesLinearMethod.', zh: '普通 LinearBase 得到 BitsAndBytesLinearMethod。', phoneEn: 'LinearBase → BitsAndBytesLinearMethod', phoneZh: '普通层 → BitsAndBytesLinearMethod' },
    { en: 'Next: create_weights takes the 4-bit slot branch.', zh: '下一步：create_weights 走 4-bit 权重槽分支。', phoneEn: 'next: create_weights → 4-bit slot', phoneZh: '下一步：创建 4-bit 权重槽' },
    { en: 'Next: create_weights takes the 4-bit slot branch.', zh: '下一步：create_weights 走 4-bit 权重槽分支。', phoneEn: 'next: create_weights → 4-bit slot', phoneZh: '下一步：创建 4-bit 权重槽' },
  ];
  const steps = [
    { caption: 'The BNB 4-bit model reports 2.86 GB of GPU memory, not 7.27 GB.', captionZh: 'BNB 的 4-bit 模型占 2.86 GB 显存，未量化模型占 7.27 GB。' },
    { caption: 'Config selects BNB; with 8-bit off, the next slot uses the 4-bit branch.', captionZh: '配置选择 BNB；8-bit 关闭，所以权重槽走 4-bit 分支。' },
  ];
  const ROADMAP = [
    { en: '1 COST · memory', zh: '1 成本 · 显存', phoneEn: '1 COST', phoneZh: '1 成本' },
    { en: '2 CONFIG · choose BNB', zh: '2 配置 · 选择 BNB', phoneEn: '2 BNB', phoneZh: '2 配置' },
    { en: '3 PACK · 4-bit weights', zh: '3 打包 · 4-bit 权重', phoneEn: '3 PACK', phoneZh: '3 打包' },
    { en: '4 METADATA · restore values', zh: '4 元数据 · 还原数值', phoneEn: '4 META', phoneZh: '4 元数据' },
    { en: '5 APPLY · model forward', zh: '5 执行 · 模型前向', phoneEn: '5 APPLY', phoneZh: '5 执行' },
    { en: '6 SKIP · unquantized layers', zh: '6 跳过 · 未量化层', phoneEn: '6 SKIP', phoneZh: '6 跳过' },
  ];
  const memories = [
    { id: 'original', at: 1, value: ORIGINAL, label: 'PHI-4-MINI-INSTRUCT · no 4-bit', labelZh: 'PHI-4-MINI-INSTRUCT · 未量化' },
    { id: 'bnb', at: 2, value: BNB, label: 'PHI-4-MINI-INSTRUCT-BNB-4BIT', labelZh: 'PHI-4-MINI-INSTRUCT-BNB-4BIT' },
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
  const motion = (ms: number) => reduceMotion ? 0 : ms;

  const PHASE_MS = 1600, REST_MS = 5000;
  const sceneActions = $derived(step === 0 ? costActions : configActions);
  const FINAL_PHASE = $derived(sceneActions.length - 1);
  const caption = $derived(steps[step].caption);
  const captionZh = $derived(steps[step].captionZh);
  const W = $derived(phone ? 300 : 720);
  const H = $derived(phone ? 310 : 540);
  let phase = $state(0);
  let lap = $state(0), lapMs = $state(0);
  const nextLap = (ms: number) => untrack(() => { lapMs = ms; lap++; });
  $effect(() => {
    const count = sceneActions.length;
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

  const current = $derived(sceneActions[Math.min(phase, FINAL_PHASE)]);
  const actionText = $derived(phone ? t(current.phoneEn, current.phoneZh) : t(current.en, current.zh));
  const stateAt = (at: number) => phase < at ? 'waiting' : phase === at && phase < FINAL_PHASE ? 'current' : 'complete';
  const currentAt = (at: number) => phase === at && phase < FINAL_PHASE;
  const valuesAt = (at: number, values: string) => phase < at ? 'pending' : values;
  const barWidth = (value: number) => value / AXIS * (phone ? 200 : 500);
  const mapStart = $derived(phone ? 282 : 438);
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={FINAL_PHASE}>
  <div class="canvas">
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t(caption, captionZh)} xmlns="http://www.w3.org/2000/svg">
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? W - 70 : 640} y={phone ? 8 : 20} />{/if}
      {#if step === 0}
      <text x={W / 2} y={phone ? 30 : 25} text-anchor="middle" class="boxtitle">{t('ONE MODEL, TWO CHECKPOINTS', '同一个模型，两种 checkpoint')}</text>
      {#if phone}
        <text x={W / 2} y="46" text-anchor="middle" class="tag">{t('BNB = BitsAndBytes · quantized linear weights: 4 bit', 'BNB = BitsAndBytes · 量化 linear 权重：4 bit')}</text>
        <text x={W / 2} y="60" text-anchor="middle" class="tag">{t('lm_head + other skip modules: unquantized', 'lm_head 等跳过层未量化')}</text>
      {:else}
        <text x={W / 2} y="47" text-anchor="middle" class="tag">{t('BNB = BitsAndBytes · quantized linear weights: 4 bit (Ch. 10 Step 1) · lm_head + other skip modules: unquantized', 'BNB = BitsAndBytes · 量化 linear 权重用 4 bit（第 10 章第 1 步）· lm_head 等跳过层未量化')}</text>
      {/if}
      <text x={W / 2} y={phone ? 76 : 72} text-anchor="middle" class="legend">{#if phase > 0 && phase < FINAL_PHASE}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>

      <text x={phone ? 80 : 160} y={phone ? 94 : 108} text-anchor="middle" class="tag">0</text>
      <text x={phone ? 280 : 660} y={phone ? 94 : 108} text-anchor="middle" class="tag">8 GB</text>
      <text x={W / 2} y={phone ? 94 : 108} text-anchor="middle" class="tag"><tspan fill="var(--gen)">■ </tspan>{t('reported GPU memory', '报告的 GPU 显存')}</text>
      {#each memories as memory}
        {@const y = phone ? 106 + (memory.at - 1) * 62 : 140 + (memory.at - 1) * 100}
        <g data-mech="memory-bar" data-record={`memory-${memory.id}`} data-at={memory.at} data-state={stateAt(memory.at)}
          data-values={valuesAt(memory.at, `checkpoint=${memory.id};memoryGB=${memory.value};axisGB=${AXIS};width=${barWidth(memory.value)}`)} class:current-field={currentAt(memory.at)}>
          <text x={phone ? 8 : 160} y={y + (phone ? 6 : -12)} class="tag">{t(memory.label, memory.labelZh)}</text>
          <rect x={phone ? 80 : 160} y={y} width={barWidth(memory.value)} height={phone ? 22 : 50} rx="7" fill="var(--bg)" stroke={currentAt(memory.at) ? 'var(--accent)' : 'var(--line)'} />
          {#if phase >= memory.at}
            <g transition:fade={{ duration: motion(300) }}>
              <rect x={phone ? 80 : 160} y={y} width={barWidth(memory.value)} height={phone ? 22 : 50} rx="7" fill="var(--gen)" />
              <text x={phone ? 8 : 160 + barWidth(memory.value) + 12} y={y + (phone ? 32 : 31)} class={phone ? 'tag strong' : 'slab strong small'}>{memory.value} GB</text>
              {#if !phone}<text x="160" y={y + 58} class="tag">{t('article-reported GPU memory', '文章报告的 GPU 显存')}</text>{/if}
            </g>
          {:else}
            {#if !phone}<text x="170" y={y + 31} class="tag">{t('pending', '等待')}</text>{/if}
          {/if}
        </g>
      {/each}

      <g data-mech="memory-saving" data-record="memory-saving" data-at="3" data-state={stateAt(3)}
        data-values={valuesAt(3, `originalGB=${ORIGINAL};bnbGB=${BNB};savedGB=${SAVED};savedShare=${SAVED_SHARE};savedPercent=${SAVED_PERCENT}`)} class:current-field={currentAt(3)}>
        <rect x={phone ? 8 : 20} y={phone ? 206 : 320} width={phone ? 284 : 680} height={phone ? 54 : 92} rx="10" fill="var(--bg)" stroke={currentAt(3) ? 'var(--accent)' : 'var(--line)'} />
        {#if phase >= 3}
          <g transition:fade={{ duration: motion(300) }}>
            <text x={W / 2} y={phone ? 218 : 344} text-anchor="middle" class={phone ? 'tag' : 'mono'}>{ORIGINAL} − {BNB} = {SAVED} GB</text>
            <text x={W / 2} y={phone ? 234 : 372} text-anchor="middle" class={phone ? 'tag strong' : 'slab strong small'}>{SAVED} ÷ {ORIGINAL} ≈ {SAVED_PERCENT}% {phone ? t('less GPU memory · same 0–8 GB', '更少 GPU 显存 · 同一尺') : t('less GPU memory', '更少 GPU 显存')}</text>
            {#if phase >= 3 && !phone}<text x={W / 2} y="386" text-anchor="middle" class="tag">{t('same origin and 0–8 GB scale', '相同起点，共用 0–8 GB 尺')}</text>{/if}
          </g>
        {:else}
          <text x={W / 2} y={phone ? 236 : 366} text-anchor="middle" class="tag">{t('saving: pending', '节省量：等待')}</text>
        {/if}
      </g>
      <g data-mech="cost-handoff" data-record="cost-handoff" data-at="4" data-state={stateAt(4)}
        data-values={valuesAt(4, 'next=config;consumer=BitsAndBytesConfig;status=ready')}>
        {#if phase >= 4}
          <text x={W / 2} y={phone ? 246 : 404} text-anchor="middle" class="tag"><tspan fill="var(--accent)" data-summary-marker="cost-handoff">■ </tspan>{t('Next: choose BNB before creating weight slots.', '下一步：创建权重槽之前先选择 BNB。')}</text>
        {/if}
      </g>

      {#if !phone}<text x={W / 2} y={mapStart} text-anchor="middle" class="boxtitle">{t('SIX-STEP MAP · NEXT: CONFIG', '六步地图 · 下一步：配置')}</text>{/if}
      {#if phone}
        <text x={W / 2} y="280" text-anchor="middle" class="tag">{t('MAP · NEXT: CONFIG · 3–6 PLANNED', '地图 · 下一步：配置 · 3–6 待做')}</text>
      {:else}
        {#each ROADMAP as entry, i}
          {@const column = i % 2}
          {@const row = Math.floor(i / 2)}
          <g data-record={`roadmap-${i + 1}`} data-state={i < steps.length ? 'implemented' : 'planned'} data-values={`step=${i + 1};status=${i < steps.length ? 'implemented' : 'planned'}`}>
            <text x={45 + column * 350} y={mapStart + 14 + row * 16} class="tag">{`${t(entry.en, entry.zh)}${i >= steps.length ? t(' · planned', ' · 待做') : ''}`}</text>
          </g>
        {/each}
      {/if}
      {#if !phone}<text x={W / 2} y={H - 26} text-anchor="middle" class="footnote">{t('Article-reported GPU memory · not a local benchmark', '文章报告的 GPU 显存 · 不是本地实测')}</text>{/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone
        ? t('article values · no GPU ran', '文章数值 · 未运行 GPU')
        : t('Awesome unsloth.md · no checkpoint, kernel or GPU ran', 'Awesome unsloth.md · 未运行 checkpoint、kernel 或 GPU')}</text>
      {:else}
      <text x={W / 2} y={phone ? 26 : 25} text-anchor="middle" class="boxtitle">{phone ? t('CONFIG · BNB', '配置 · 选择 BNB') : t('CONFIG · CHECKPOINT CHOICES SELECT THE METHOD', '配置 · checkpoint 的选择决定方法')}</text>
      <text x={W / 2} y={phone ? 42 : 47} text-anchor="middle" class="tag">{phone ? t('config = saved loading choices', 'config = 保存的加载选择') : t('config = loading choices saved with the checkpoint · LinearBase = a layer computing input × weights', 'config = checkpoint 保存的加载选择 · LinearBase = 计算 输入 × 权重 的层')}</text>
      <text x={W / 2} y={phone ? 56 : 66} text-anchor="middle" class="tag">{phone ? t('LinearBase: input × weights · ordinary = not skipped', 'LinearBase：输入 × 权重 · 普通层 = 未跳过') : t('ordinary = outside Step 1’s skip list · blue = record being added', '普通层 = 不在第 1 步跳过名单里 · 蓝色 = 正在新增的记录')}</text>
      <text x={W / 2} y={phone ? 72 : 88} text-anchor="middle" class="legend">{#if phase < FINAL_PHASE}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>

      <g data-mech="config-input" data-record="config-input" data-at="0" data-state={stateAt(0)}
        data-values={valuesAt(0, `quantMethod=${CONFIG.quantMethod};loadIn4bit=${CONFIG.loadIn4bit};loadIn8bit=${CONFIG.loadIn8bit};cliQuantization=unset`)}
        class:current-field={currentAt(0)} class="config-record">
        <rect x={phone ? 8 : 20} y={phone ? 82 : 104} width={phone ? 284 : 680} height={phone ? 64 : 94} rx="10" fill="var(--bg)" stroke={currentAt(0) ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 14 : 30} y={phone ? 94 : 120} class={phone ? 'tag strong' : 'slab strong small'}>{t('config.json → quantization_config', 'config.json → quantization_config')}</text>
        {#if !phone}<text x="690" y="120" text-anchor="end" class="tag">--quantization: not set</text>{/if}
        <text x={phone ? 14 : 30} y={phone ? 114 : 144} class={phone ? 'tag' : 'mono'}>quant_method = "{CONFIG.quantMethod}"</text>
        <text x={phone ? 14 : 30} y={phone ? 130 : 166} class={phone ? 'tag' : 'mono'}>load_in_4bit = {String(CONFIG.loadIn4bit)}</text>
        {#if !phone}<text x="360" y="166" class="mono">load_in_8bit = {String(CONFIG.loadIn8bit)}</text>{/if}
        <text x={phone ? 14 : 30} y={phone ? 142 : 186} class="tag">{phone
          ? t(`load_in_8bit = ${CONFIG.loadIn8bit} · --quantization: unset`, `load_in_8bit = ${CONFIG.loadIn8bit} · 未设置 --quantization`)
          : t('These loading choices arrive with the checkpoint.', '这些加载选择随 checkpoint 一起提供。')}</text>
      </g>

      <rect x={phone ? 8 : 20} y={phone ? 154 : 214} width={phone ? 138 : 330} height={phone ? 80 : 158} rx="10" fill="var(--bg)"
        stroke={currentAt(1) || currentAt(2) ? 'var(--accent)' : 'var(--line)'} />
      <text x={phone ? 14 : 30} y={phone ? 166 : 230} class={phone ? 'tag strong' : 'slab strong small'}>{t('quant_method registry', 'quant_method 注册表')}</text>
      <text x={phone ? 14 : 30} y={phone ? 178 : 254} class={phone ? 'tag' : 'mono'}>{phone ? t('get config class', '获取 config 类') : 'get_quantization_config'}</text>
      <g data-mech="config-class" data-record="config-class" data-at="1" data-state={stateAt(1)}
        data-values={valuesAt(1, 'configClass=BitsAndBytesConfig')} class:current-field={currentAt(1)}>
        {#if phase >= 1}
          <g transition:fade={{ duration: motion(300) }}>
            <text x={phone ? 14 : 30} y={phone ? 190 : 278} class={phone ? 'tag strong' : 'mono strong'}>→ BitsAndBytesConfig</text>
          </g>
        {:else}
          <text x={phone ? 14 : 30} y={phone ? 190 : 278} class="tag">{t('config class: pending', 'config 类：等待')}</text>
        {/if}
      </g>
      <g data-mech="config-flags" data-record="config-flags" data-at="2" data-state={stateAt(2)}
        data-values={valuesAt(2, `fromConfig=BitsAndBytesConfig;loadIn4bit=${CONFIG.loadIn4bit};loadIn8bit=${CONFIG.loadIn8bit}`)}
        class:current-field={currentAt(2)}>
        {#if phase >= 2}
          <g transition:fade={{ duration: motion(300) }}>
            <text x={phone ? 14 : 30} y={phone ? 204 : 306} class={phone ? 'tag' : 'mono'}>from_config</text>
            <text x={phone ? 14 : 30} y={phone ? 218 : 330} class={phone ? 'tag' : 'mono'}>load_in_4bit = {String(CONFIG.loadIn4bit)}</text>
            <text x={phone ? 14 : 30} y={phone ? 230 : 350} class={phone ? 'tag' : 'mono'}>load_in_8bit = {String(CONFIG.loadIn8bit)}</text>
          </g>
        {:else if !phone}
          <text x="30" y="306" class="tag">{t('parsed fields: pending', '解析字段：等待')}</text>
        {/if}
      </g>

      <g data-mech="config-method" data-record="config-method" data-at="3" data-state={stateAt(3)}
        data-values={valuesAt(3, 'layer=LinearBase;skip=false;method=BitsAndBytesLinearMethod;config=same')}
        class:current-field={currentAt(3)} class="config-record">
        <rect x={phone ? 154 : 370} y={phone ? 154 : 214} width={phone ? 138 : 330} height={phone ? 80 : 158} rx="10" fill="var(--bg)" stroke={currentAt(3) ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 160 : 380} y={phone ? 166 : 230} class={phone ? 'tag strong' : 'slab strong small'}>{t('one ordinary LinearBase', '一个普通 LinearBase')}</text>
        <text x={phone ? 160 : 380} y={phone ? 178 : 250} class="tag">{t('outside Step 1’s skip list', '不在第 1 步跳过名单里')}</text>
        <text x={phone ? 160 : 380} y={phone ? 190 : 274} class={phone ? 'tag' : 'mono'}>{phone ? 'get_quant_method' : 'get_quant_method(layer, prefix)'}</text>
        {#if phase >= 3}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x="160" y="204" class="tag strong">→ BitsAndBytes<tspan x="160" dy="14">LinearMethod</tspan></text>
            {:else}
              <text x="380" y="298" class="mono strong">→ BitsAndBytesLinearMethod</text>
            {/if}
            <text x={phone ? 160 : 380} y={phone ? 230 : 326} class="tag">{t('receives the same config', '接收同一份 config')}</text>
            {#if !phone}<text x="380" y="350" class="tag">{t('this method owns the next create_weights call', '下一步由这个方法调用 create_weights')}</text>{/if}
          </g>
        {:else}
          <text x={phone ? 160 : 380} y={phone ? 204 : 298} class="tag">{t('method: pending', '方法：等待')}</text>
        {/if}
      </g>

      <g data-mech="config-handoff" data-record="config-handoff" data-at="4" data-state={stateAt(4)}
        data-values={valuesAt(4, 'consumer=create_weights;loadIn8bit=false;branch=else;slot=4bit;slotState=empty;next=3')}
        class:current-field={currentAt(4)} class="config-record">
        <rect x={phone ? 8 : 20} y={phone ? 240 : 388} width={phone ? 284 : 680} height={phone ? 30 : 64} rx="10" fill="var(--bg)" stroke={currentAt(4) ? 'var(--accent)' : 'var(--line)'} />
        {#if phase >= 4}
          <g transition:fade={{ duration: motion(300) }}>
            <text x={W / 2} y={phone ? 252 : 410} text-anchor="middle" class={phone ? 'tag' : 'mono'}>{phone
              ? t('create_weights: 8bit=false → else', 'create_weights：8bit=false → else')
              : t('create_weights tests load_in_8bit: false → else branch', 'create_weights 检查 load_in_8bit：false → else 分支')}</text>
            <text x={W / 2} y={phone ? 266 : 434} text-anchor="middle" class={phone ? 'tag strong' : 'slab strong small'}><tspan fill="var(--accent)" data-summary-marker="config-handoff">■ </tspan>{t('Next: an empty 4-bit slot, before checkpoint values load.', '下一步：先建空的 4-bit 槽，再装入 checkpoint 数值。')}</text>
          </g>
        {:else}
          <text x={W / 2} y={phone ? 260 : 424} text-anchor="middle" class="tag">{t('weight slot: pending', '权重槽：等待')}</text>
        {/if}
      </g>

      {#if !phone}<text x={W / 2} y="468" text-anchor="middle" class="boxtitle">{t('SIX-STEP MAP · NEXT: PACKED SLOTS', '六步地图 · 下一步：打包槽')}</text>{/if}
      {#if phone}
        <text x={W / 2} y="280" text-anchor="middle" class="tag">{t('MAP · NEXT: PACK · 3–6 PLANNED', '地图 · 下一步：打包 · 3–6 待做')}</text>
      {:else}
        {#each ROADMAP as entry, i}
          {@const column = i % 2}
          {@const row = Math.floor(i / 2)}
          <g data-record={`roadmap-${i + 1}`} data-state={i < steps.length ? 'implemented' : 'planned'} data-values={`step=${i + 1};status=${i < steps.length ? 'implemented' : 'planned'}`}>
            <text x={45 + column * 350} y={482 + row * 16} class="tag">{`${t(entry.en, entry.zh)}${i >= steps.length ? t(' · planned', ' · 待做') : ''}`}</text>
          </g>
        {/each}
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone
        ? t('pinned config + source · no GPU ran', '固定配置和源码 · 未运行 GPU')
        : t('Pinned checkpoint config + SGLang source · no model, checkpoint, kernel or GPU ran', '固定 checkpoint 配置和 SGLang 源码 · 未运行模型、checkpoint、kernel 或 GPU')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} {caption} {captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => { phase = 0; step = s; }} {prev} {next} />
</figure>

<style>
  .current-field > rect, .current-field text { stroke: var(--accent); fill: var(--accent); }
  .current-field[data-mech="memory-saving"] > rect, .current-field.config-record > rect { fill: var(--bg); }
  @media (max-width: 600px) {
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
