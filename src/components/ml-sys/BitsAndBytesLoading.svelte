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
    BNB_SLOT_INPUT_SIZE as SLOT_INPUT,
    BNB_SLOT_OUTPUT_SIZE as SLOT_OUTPUT,
    BNB_SLOT_PARAMS_DTYPE as SLOT_DTYPE,
    BNB_SLOT_PARAMS_BITS as SLOT_DTYPE_BITS,
    BNB_SLOT_UINT8_BITS as SLOT_UINT8_BITS,
    BNB_SLOT_QUANT_RATIO as SLOT_RATIO,
    BNB_SLOT_TOTAL_SIZE as SLOT_TOTAL,
    BNB_SLOT_ROWS as SLOT_ROWS,
    BNB_SLOT_BYTES as SLOT_BYTES,
    BNB_METADATA_EXAMPLE as META,
    BNB_APPLY_EXAMPLE as APPLY,
    BNB_SKIP_MODULES as SKIP_MODULES,
    BNB_SKIP_ROUTES as SKIP_ROUTES,
    BNB_SKIP_EXAMPLE as SKIP,
  } from '../../ml-sys/numbers';

  let { prev, next, deep }: { prev?: NavLink; next?: NavLink; deep?: Deep } = $props();
  const t = (en: string, zh: string) => ($lang === 'zh' ? zh : en);
  const signed = (value: number) => value < 0 ? `−${Math.abs(value)}` : `+${value}`;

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
  const slotActions = [
    { en: 'Start with Step 2’s 4-bit branch and a constructed 8 × 8 down_proj.', zh: '从第 2 步的 4-bit 分支和构造的 8 × 8 down_proj 开始。', phoneEn: '4-bit branch · constructed 8 × 8 down_proj', phoneZh: '4-bit 分支 · 构造 8 × 8 down_proj' },
    { en: 'BF16 has 16 bits; uint8 has 8, so the ratio is 2.', zh: 'BF16 有 16 bit，uint8 有 8 bit，所以比例是 2。', phoneEn: '16 bits ÷ 8 bits = 2', phoneZh: '16 bit ÷ 8 bit = 2' },
    { en: 'Count 8 × 8 = 64 logical weight positions.', zh: '数出 8 × 8 = 64 个逻辑权重位置。', phoneEn: '8 × 8 = 64 positions', phoneZh: '8 × 8 = 64 个位置' },
    { en: '64 divides by 2 exactly; nothing is left over.', zh: '64 能被 2 整除，没有剩余。', phoneEn: '64 ÷ 2 = 32 · 0 left over', phoneZh: '64 ÷ 2 = 32 · 没有剩余' },
    { en: 'Allocate 32 empty uint8 cells and register them as weight.', zh: '分配 32 个空 uint8 字节，注册为 weight。', phoneEn: '32 empty bytes → layer.weight', phoneZh: '32 个空字节 → layer.weight' },
    { en: 'Allocate 32 empty uint8 cells and register them as weight.', zh: '分配 32 个空 uint8 字节，注册为 weight。', phoneEn: '32 empty bytes → layer.weight', phoneZh: '32 个空字节 → layer.weight' },
  ];
  const metadataActions = [
    { en: 'Read the constructed fields for one down_proj weight.', zh: '读取一个 down_proj 权重的构造字段。', phoneEn: 'read constructed down_proj fields', phoneZh: '读取 down_proj 构造字段' },
    { en: 'from_dict unpacks only the five metadata entries.', zh: 'from_dict 只解开五条元数据记录。', phoneEn: 'from_dict: five metadata entries', phoneZh: 'from_dict：五条元数据' },
    { en: 'model.load_weights fills Step 3’s empty qweight with .weight.', zh: 'model.load_weights 把 .weight 装入第 3 步的空 qweight。', phoneEn: '.weight → empty qweight [32,1]', phoneZh: '.weight → 空 qweight [32,1]' },
    { en: 'The loader attaches {0: QuantState} to the packed qweight.', zh: '加载器把 {0: QuantState} 挂到打包的 qweight 上。', phoneEn: 'attach {0: QuantState} → qweight', phoneZh: '{0: QuantState} → qweight' },
    { en: `The later computation restores block multiplier ${META.restoredScale}.`, zh: `随后的计算还原整块的乘数 ${META.restoredScale}。`, phoneEn: `later: block multiplier = ${META.restoredScale}`, phoneZh: `随后：整块的乘数 = ${META.restoredScale}` },
    { en: `The NF4 map reads code 0 as ${signed(META.nf4Values[0])} and code 15 as ${signed(META.nf4Values[1])}.`, zh: `NF4 表把码 0 读成 ${signed(META.nf4Values[0])}，把码 15 读成 ${signed(META.nf4Values[1])}。`, phoneEn: `NF4: code 0 → ${signed(META.nf4Values[0])} · code 15 → ${signed(META.nf4Values[1])}`, phoneZh: `NF4：码 0 → ${signed(META.nf4Values[0])} · 码 15 → ${signed(META.nf4Values[1])}` },
    { en: `Multiplier ${META.restoredScale} restores the two selected weights to ${signed(META.restoredValues[0])} and ${signed(META.restoredValues[1])}.`, zh: `乘数 ${META.restoredScale} 把两个选中的权重还原为 ${signed(META.restoredValues[0])} 和 ${signed(META.restoredValues[1])}。`, phoneEn: `values: ${signed(META.nf4Values[0])}×${META.restoredScale}=${signed(META.restoredValues[0])} · ${signed(META.nf4Values[1])}×${META.restoredScale}=${signed(META.restoredValues[1])}`, phoneZh: `权重：${signed(META.nf4Values[0])}×${META.restoredScale}=${signed(META.restoredValues[0])} · ${signed(META.nf4Values[1])}×${META.restoredScale}=${signed(META.restoredValues[1])}` },
    { en: 'The state is attached; next derive offsets required for 4-bit apply.', zh: '状态已挂好；下一步推导 4-bit 执行需要的 offset。', phoneEn: 'state attached · next: offsets', phoneZh: '状态已挂好 · 下一步：offset' },
    { en: 'The state is attached; next derive offsets required for 4-bit apply.', zh: '状态已挂好；下一步推导 4-bit 执行需要的 offset。', phoneEn: 'state attached · next: offsets', phoneZh: '状态已挂好 · 下一步：offset' },
  ];
  const applyActions = [
    { en: 'Step 4 supplies shape [8,8], pack_factor 2 and packed qweight [32,1].', zh: '第 4 步给出形状 [8,8]、pack_factor 2 和打包 qweight [32,1]。', phoneEn: 'shape [8,8] · pack=2 · qweight [32,1]', phoneZh: '形状 [8,8] · pack=2 · qweight [32,1]' },
    { en: 'The loader derives 32 packed rows and bnb_shard_offsets [0,32].', zh: '加载器算出 32 个打包行和 bnb_shard_offsets [0,32]。', phoneEn: '8×8÷2=32 → offsets [0,32]', phoneZh: '8×8÷2=32 → offset [0,32]' },
    { en: 'apply_bnb_4bit transposes the selected packed slice for matmul_4bit.', zh: 'apply_bnb_4bit 转置选中的打包切片，再交给 matmul_4bit。', phoneEn: 'qweight[0:32].t() → uint8 [1,32]', phoneZh: 'qweight[0:32].t() → uint8 [1,32]' },
    { en: 'QuantState.shape[0]=8 selects output columns 0:8.', zh: 'QuantState.shape[0]=8 选出输出列 0:8。', phoneEn: 'shape[0]=8 → out[:,0:8] · index 0→8', phoneZh: 'shape[0]=8 → out[:,0:8] · 索引 0→8' },
    { en: 'A constructed BF16 input has values 1, 2, then six zeros.', zh: '构造的 BF16 输入是 1、2，后面六个 0。', phoneEn: 'x=[1,2,0,…] · BF16 [1,8] · no bias', phoneZh: 'x=[1,2,0,…] · BF16 [1,8] · 无 bias' },
    { en: 'matmul_4bit restores the logical weights, then multiplies the input.', zh: 'matmul_4bit 先还原逻辑权重，再乘输入。', phoneEn: 'restore logical weights → multiply', phoneZh: '还原逻辑权重 → 相乘' },
    { en: 'Other codes become zero, leaving weights −2 and +2 in row 0.', zh: '其他码都还原成 0，第 0 行只留下权重 −2 和 +2。', phoneEn: 'codes 0,15 at W00,W01 · other 62: 7→0', phoneZh: '码 0,15 在 W00,W01 · 其余 62 个：7→0' },
    { en: 'The dot product is 1×−2 + 2×+2 = 2; other outputs are zero.', zh: '点积是 1×−2 + 2×+2 = 2；其他输出都是 0。', phoneEn: 'y0=1×−2+2×+2=2 · other 7 = 0', phoneZh: 'y0=1×−2+2×+2=2 · 其余 7 个 = 0' },
    { en: 'The constructed apply is complete; the skip list comes next.', zh: '构造的执行已完成；下一步看跳过名单。', phoneEn: 'constructed apply complete · next: Step 6', phoneZh: '构造执行完成 · 下一步：第 6 步' },
  ];
  const skipActions = [
    { en: 'Read the four skip names saved in the checkpoint.', zh: '读取 checkpoint 保存的四个跳过名称。', phoneEn: 'read 4 checkpoint skip names', phoneZh: '读取 4 个跳过名称' },
    { en: 'down_proj and lm_head_extra have no exact match, so both keep BNB.', zh: 'down_proj 和 lm_head_extra 没有完全匹配，继续走 BNB。', phoneEn: 'down_proj + lm_head_extra · no match → BNB', phoneZh: '两个名称都不匹配 → BNB' },
    { en: 'lm_head matches a complete component and the one-component prefix.', zh: 'lm_head 匹配完整名称段，也匹配一段 prefix。', phoneEn: 'lm_head · component + prefix match', phoneZh: 'lm_head · 名称段和 prefix 都匹配' },
    { en: 'model.merger matches only component merger; the OR still skips quantization.', zh: 'model.merger 只匹配名称段 merger，OR 仍然跳过量化。', phoneEn: 'model.merger · component only → skip', phoneZh: 'model.merger · 仅名称段匹配 → 跳过' },
    { en: 'The other two names also match; all four listed layers stay unquantized.', zh: '另外两个名称也匹配，名单中的四层都保持未量化。', phoneEn: 'other 2 names match → unquantized', phoneZh: '另外两个也匹配 → 未量化' },
    { en: 'A skipped LinearBase receives UnquantizedLinearMethod.', zh: '被跳过的 LinearBase 得到 UnquantizedLinearMethod。', phoneEn: 'skipped LinearBase → UnquantizedLinearMethod', phoneZh: '跳过层 → UnquantizedLinearMethod' },
    { en: 'The constructed skipped layer registers BF16 [8,8] as layer.weight.', zh: '构造的跳过层把 BF16 [8,8] 注册为 layer.weight。', phoneEn: 'constructed lm_head · BF16 [8,8] = 128 B', phoneZh: '构造 lm_head · BF16 [8,8] = 128 B' },
    { en: 'The routes are complete: packed BNB for ordinary layers, BF16 for skipped layers.', zh: '两条路已完成：普通层用 BNB，跳过层用 BF16。', phoneEn: '6/6 complete · ordinary BNB · skipped BF16', phoneZh: '6/6 完成 · 普通层 BNB · 跳过层 BF16' },
  ];
  const steps = [
    { caption: 'The BNB 4-bit model reports 2.86 GB of GPU memory, not 7.27 GB.', captionZh: 'BNB 的 4-bit 模型占 2.86 GB 显存，未量化模型占 7.27 GB。' },
    { caption: 'Config selects BNB; with 8-bit off, the next slot uses the 4-bit branch.', captionZh: '配置选择 BNB；8-bit 关闭，所以权重槽走 4-bit 分支。' },
    { caption: 'BF16 gives ratio 2, so 64 logical positions reserve 32 empty uint8 cells.', captionZh: 'BF16 与 uint8 的比例是 2。64 个位置需要 32 个空字节。' },
    { caption: `Metadata restores multiplier ${META.restoredScale}. NF4 codes 0 and 15 become weights ${signed(META.restoredValues[0])} and ${signed(META.restoredValues[1])}.`, captionZh: `元数据先还原整块的乘数 ${META.restoredScale}。两个 NF4 码再变成权重 ${signed(META.restoredValues[0])} 和 ${signed(META.restoredValues[1])}。` },
    { caption: 'Packed offsets select rows; shape selects output columns. One constructed matmul returns 2, then seven zeros.', captionZh: '打包 offset 选行，shape 选输出列。构造的矩阵乘法得到 2 和七个 0。' },
    { caption: 'Skip-list matches choose UnquantizedLinearMethod; other linear layers keep BNB. The skipped layer keeps an ordinary BF16 weight slot.', captionZh: '名单里的层保持未量化，普通层继续走 BNB。跳过层保留普通 BF16 权重槽。' },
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
  const sceneActions = $derived(step === 0 ? costActions : step === 1 ? configActions : step === 2 ? slotActions : step === 3 ? metadataActions : step === 4 ? applyActions : skipActions);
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
        <text x={W / 2} y="280" text-anchor="middle" class="tag">{t('MAP · NEXT: CONFIG · 6 STEPS', '地图 · 下一步：配置 · 6 步')}</text>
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
      {:else if step === 1}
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
        <text x={W / 2} y="280" text-anchor="middle" class="tag">{t('MAP · NEXT: PACK · 6 STEPS', '地图 · 下一步：打包 · 6 步')}</text>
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
      {:else if step === 2}
      <text x={W / 2} y={phone ? 26 : 25} text-anchor="middle" class="boxtitle">{phone ? t('UINT8 SLOT', '打包 · uint8 槽') : t('PACK · SIZE THE EMPTY UINT8 SLOT', '打包 · 计算空 uint8 槽的大小')}</text>
      <text x={W / 2} y={phone ? 42 : 47} text-anchor="middle" class="tag">{phone ? t('uint8 = one byte · BF16 = 16 bits', 'uint8 = 一个字节 · BF16 = 16 bit') : t('uint8 = one unsigned 8-bit cell, one byte · params_dtype = the model’s parameter type', 'uint8 = 一个无符号 8-bit 格，占一个字节 · params_dtype = 模型的参数类型')}</text>
      <text x={W / 2} y={phone ? 56 : 66} text-anchor="middle" class="tag">{phone ? t('params_dtype = model parameter type', 'params_dtype = 模型的参数类型') : t('blue = record being added · the 8 × 8 dimensions are constructed, not Phi-4-mini dimensions', '蓝色 = 正在新增的记录 · 8 × 8 是构造尺寸，不是 Phi-4-mini 的尺寸')}</text>
      <text x={W / 2} y={phone ? 72 : 88} text-anchor="middle" class="legend">{#if phase < FINAL_PHASE}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>

      <g data-mech="slot-input" data-record="slot-input" data-at="0" data-state={stateAt(0)}
        data-values={valuesAt(0, `branch=create_qweight_for_4bit;inputSize=${SLOT_INPUT};outputSizes=${SLOT_OUTPUT};paramsDtype=${SLOT_DTYPE};constructed=true`)}
        class:current-field={currentAt(0)} class="slot-record">
        <rect x={phone ? 8 : 20} y={phone ? 82 : 104} width={phone ? 284 : 680} height={phone ? 64 : 94} rx="10" fill="var(--bg)" stroke={currentAt(0) ? 'var(--accent)' : 'var(--line)'} />
        <text x={phone ? 14 : 30} y={phone ? 94 : 120} class={phone ? 'tag strong' : 'slab strong small'}>{phone ? 'STEP 2 → create_qweight_for_4bit()' : t('FROM STEP 2 + CONSTRUCTED down_proj · ONE SHARD', '从第 2 步到构造 down_proj · 单个分片')}</text>
        <text x={phone ? 14 : 30} y={phone ? 114 : 144} class={phone ? 'tag' : 'mono'}>{phone ? 'load_in_8bit=false' : 'load_in_8bit=false → create_qweight_for_4bit()'}</text>
        <text x={phone ? 14 : 30} y={phone ? 130 : 166} class={phone ? 'tag' : 'mono'}>{phone
          ? `input=${SLOT_INPUT} · output=${SLOT_OUTPUT} · BF16`
          : `input_size_per_partition=${SLOT_INPUT} · sum(output_partition_sizes)=${SLOT_OUTPUT} · params_dtype=${SLOT_DTYPE}`}</text>
          <text x={phone ? 14 : 30} y={phone ? 142 : 186} class="tag">{phone
            ? t('constructed down_proj · one shard · no values', '构造 down_proj · 单个分片 · 未装数值')
            : t('constructed one-shard down_proj · no values loaded', '构造的单分片 down_proj · 尚未装入数值')}</text>
      </g>

      <rect x={phone ? 8 : 20} y={phone ? 150 : 214} width={phone ? 138 : 330} height={phone ? 86 : 158} rx="10" fill="var(--bg)"
        stroke={currentAt(1) ? 'var(--accent)' : 'var(--line)'} />
      <text x={phone ? 14 : 30} y={phone ? 162 : 230} class={phone ? 'tag strong' : 'slab strong small'}>{t('1 · PACKING RATIO', '1 · 打包比例')}</text>
      {#if !phone}<text x="30" y="250" class="tag">{t('quant_ratio = divisor for this BF16 allocation', 'quant_ratio = 这次 BF16 分配的除数')}</text>{/if}
      <g data-mech="quant-ratio" data-record="quant-ratio" data-at="1" data-state={stateAt(1)}
        data-values={valuesAt(1, `paramsDtype=${SLOT_DTYPE};paramsBits=${SLOT_DTYPE_BITS};uint8Bits=${SLOT_UINT8_BITS};quantRatio=${SLOT_RATIO}`)}
        class:current-field={currentAt(1)}>
        {#if phase >= 1}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x="14" y="176" class="tag">BF16: 16 bits</text>
              <text x="14" y="190" class="tag">uint8 = {SLOT_UINT8_BITS} bits</text>
              <text x="14" y="204" class="tag strong">quant_ratio = {SLOT_DTYPE_BITS} ÷ {SLOT_UINT8_BITS} = {SLOT_RATIO}</text>
              <text x="14" y="218" class="tag">{t('= slot divisor', '= 空槽的除数')}</text>
              <text x="14" y="232" class="tag">{t('pack_factor saves it', 'pack_factor 保存除数')}</text>
            {:else}
              <text x="30" y="278" class="mono">params_dtype = BF16 → {SLOT_DTYPE_BITS} bits</text>
              <text x="30" y="306" class="mono">uint8 = {SLOT_UINT8_BITS} bits</text>
              <text x="30" y="334" class="mono strong">quant_ratio = {SLOT_DTYPE_BITS} ÷ {SLOT_UINT8_BITS} = {SLOT_RATIO}</text>
              <text x="30" y="354" class="tag">{t('pack_factor saves that divisor', 'pack_factor 保存这个除数')}</text>
            {/if}
          </g>
        {:else}
          <text x={phone ? 14 : 30} y={phone ? 196 : 290} class="tag">{t('ratio: pending', '比例：等待')}</text>
        {/if}
      </g>

      <rect x={phone ? 154 : 370} y={phone ? 150 : 214} width={phone ? 138 : 330} height={phone ? 86 : 158} rx="10" fill="var(--bg)"
        stroke={currentAt(2) || currentAt(3) ? 'var(--accent)' : 'var(--line)'} />
      <text x={phone ? 160 : 380} y={phone ? 162 : 230} class={phone ? 'tag strong' : 'slab strong small'}>{t('2 · LOGICAL POSITIONS', '2 · 逻辑位置')}</text>
      <g data-mech="logical-size" data-record="logical-size" data-at="2" data-state={stateAt(2)}
        data-values={valuesAt(2, `inputSize=${SLOT_INPUT};outputTotal=${SLOT_OUTPUT};totalSize=${SLOT_TOTAL}`)}
        class:current-field={currentAt(2)}>
        {#if phase >= 2}
          <g transition:fade={{ duration: motion(300) }}>
            <text x={phone ? 160 : 380} y={phone ? 176 : 260} class={phone ? 'tag' : 'mono'}>{phone ? t('total = input × output', '总数 = 输入 × 输出') : t('total_size = input × output total', 'total_size = 输入 × 输出总数')}</text>
            <text x={phone ? 160 : 380} y={phone ? 190 : 290} class={phone ? 'tag strong' : 'mono strong'}>{SLOT_INPUT} × {SLOT_OUTPUT} = {SLOT_TOTAL} {phone ? '' : t('positions', '个位置')}</text>
          </g>
        {:else}
          <text x={phone ? 160 : 380} y={phone ? 190 : 276} class="tag">{t('positions: pending', '位置数：等待')}</text>
        {/if}
      </g>
      <g data-mech="slot-alignment" data-record="slot-alignment" data-at="3" data-state={stateAt(3)}
        data-values={valuesAt(3, `totalSize=${SLOT_TOTAL};quantRatio=${SLOT_RATIO};remainder=0;rows=${SLOT_ROWS}`)}
        class:current-field={currentAt(3)}>
        {#if phase >= 3}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x="160" y="204" class="tag">{SLOT_TOTAL} % {SLOT_RATIO} = 0</text>
              <text x="160" y="218" class="tag">{t(`${SLOT_TOTAL} ÷ ${SLOT_RATIO} = ${SLOT_ROWS} · exact`, `${SLOT_TOTAL} ÷ ${SLOT_RATIO} = ${SLOT_ROWS} · 没有剩余`)}</text>
            {:else}
              <text x="380" y="326" class="mono">{SLOT_TOTAL} % {SLOT_RATIO} = 0 {t('· nothing left over', '· 没有剩余')}</text>
              <text x="380" y="350" class="tag">{t(`${SLOT_TOTAL} ÷ ${SLOT_RATIO} = ${SLOT_ROWS} exactly · aligned`, `${SLOT_TOTAL} ÷ ${SLOT_RATIO} = ${SLOT_ROWS} · 正好整除`)}</text>
            {/if}
          </g>
        {:else if !phone}
          <text x="380" y="326" class="tag">{t('alignment: pending', '对齐检查：等待')}</text>
        {/if}
      </g>

      <g data-mech="empty-slot" data-record="empty-slot" data-at="4" data-state={stateAt(4)}
        data-values={valuesAt(4, `totalSize=${SLOT_TOTAL};quantRatio=${SLOT_RATIO};shape=${SLOT_ROWS},1;dtype=uint8;emptyBytes=${SLOT_BYTES};packFactor=${SLOT_RATIO};registered=weight;next=metadata`)}
        class:current-field={currentAt(4)} class="slot-record">
        <rect x={phone ? 8 : 20} y={phone ? 240 : 382} width={phone ? 284 : 680} height={phone ? 30 : 76} rx="10" fill="var(--bg)" stroke={currentAt(4) ? 'var(--accent)' : 'var(--line)'} />
        {#if phase >= 4}
          <g transition:fade={{ duration: motion(300) }}>
            <text x={W / 2} y={phone ? 252 : 402} text-anchor="middle" class={phone ? 'tag' : 'mono'}>{phone
              ? t(`qweight [${SLOT_ROWS},1] · ${SLOT_BYTES} empty bytes · pack_factor=quant_ratio=${SLOT_RATIO}`, `qweight [${SLOT_ROWS},1] · ${SLOT_BYTES} 个空字节 · pack_factor=quant_ratio=${SLOT_RATIO}`)
              : `qweight = empty(${SLOT_TOTAL} ÷ ${SLOT_RATIO}, 1, dtype=uint8)`}</text>
            <text x={W / 2} y={phone ? 266 : 424} text-anchor="middle" class={phone ? 'tag strong' : 'slab strong small'}>{#if phone}<tspan fill="var(--accent)" data-summary-marker="empty-slot">■ </tspan>{/if}{phone
              ? t('qweight → layer.weight · Next: quantization metadata', 'qweight → layer.weight · 下一步：量化元数据')
              : t(`[${SLOT_ROWS},1] · ${SLOT_BYTES} empty bytes · pack_factor=quant_ratio=${SLOT_RATIO}`, `[${SLOT_ROWS},1] · ${SLOT_BYTES} 个空字节 · pack_factor=quant_ratio=${SLOT_RATIO}`)}</text>
            {#if !phone}<text x={W / 2} y="446" text-anchor="middle" class="tag"><tspan fill="var(--accent)" data-summary-marker="empty-slot">■ </tspan>{t('qweight registered as layer.weight · Next: quantization metadata tells later steps how to restore values.', 'qweight 注册为 layer.weight · 下一步：量化元数据告诉后续步骤怎样还原数值。')}</text>{/if}
          </g>
        {:else}
          <text x={W / 2} y={phone ? 260 : 424} text-anchor="middle" class="tag">{t('empty slot: pending', '空槽：等待')}</text>
        {/if}
      </g>

      {#if !phone}<text x={W / 2} y="468" text-anchor="middle" class="boxtitle">{t('SIX-STEP MAP · NEXT: METADATA', '六步地图 · 下一步：元数据')}</text>{/if}
      {#if phone}
        <text x={W / 2} y="280" text-anchor="middle" class="tag">{t('MAP · NEXT: METADATA · 6 STEPS', '地图 · 下一步：元数据 · 6 步')}</text>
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
        ? t('constructed shape + pinned source · no GPU ran', '构造形状和固定源码 · 未运行 GPU')
        : t('Constructed 8 × 8 shape + pinned SGLang source · no model, checkpoint, kernel or GPU ran', '构造 8 × 8 形状和固定 SGLang 源码 · 未运行模型、checkpoint、kernel 或 GPU')}</text>
      {:else if step === 3}
      <text x={W / 2} y={phone ? 26 : 25} text-anchor="middle" class="boxtitle">{phone ? t('METADATA', '元数据') : t('METADATA · READ THE PACKED WEIGHTS', '元数据 · 读懂打包权重')}</text>
      <text x={W / 2} y={phone ? 42 : 47} text-anchor="middle" class="tag">{phone
        ? t('metadata = records that explain packed weights', '元数据 = 解释打包权重的记录')
        : t('metadata = extra records that explain packed weights · absmax codes a shared multiplier', '元数据 = 解释打包权重的额外记录 · absmax 是共用乘数的码')}</text>
      <text x={W / 2} y={phone ? 56 : 66} text-anchor="middle" class="tag">{phone
        ? t('constructed fields · not quantizer output', '构造字段 · 不是量化器输出')
        : t('constructed stored fields, not quantizer output · blue = record being added', '构造的存储字段，不是量化器输出 · 蓝色 = 正在新增的记录')}</text>
      <text x={W / 2} y={phone ? 72 : 88} text-anchor="middle" class="legend">{#if phase < FINAL_PHASE}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>

      <g data-mech="metadata-input" data-record="metadata-input" data-at="0" data-state={stateAt(0)}
        data-values={valuesAt(0, `shape=${META.shape.join(',')};quantType=${META.quantType};dtype=${META.dtype};nestedDtype=${META.nestedDtype};absmaxCode=${META.absmaxCode};nestedMapValue=${META.nestedMapValue};nestedAbsmax=${META.nestedAbsmax};nestedOffset=${META.nestedOffset};blockSize=${META.blockSize};nestedBlockSize=${META.nestedBlockSize};nf4Codes=${META.nf4Codes.join(',')};constructed=true;quantizerOutput=false`)}
        class:current-field={currentAt(0)} class="meta-record">
        <rect x={phone ? 8 : 20} y={phone ? 82 : 104} width={phone ? 284 : 330} height={phone ? 102 : 250} rx="10" fill="var(--bg)" stroke={currentAt(0) ? 'var(--accent)' : 'var(--line)'} />
        {#if phone}
          <text x="14" y="94" class="tag strong">{t('down_proj.weight + 5 metadata · 2/64 codes', 'down_proj.weight + 5 份元数据 · 2/64 码')}</text>
          <text x="14" y="106" class="tag">.weight: [8,8]→[32,1] · codes 0,15</text>
          <text x="14" y="118" class="tag">{t('.absmax [127] = multiplier code', '.absmax [127] = 乘数码')}</text>
          <text x="14" y="130" class="tag">.quant_map: 0→{signed(META.nf4Values[0])} · 15→{signed(META.nf4Values[1])}</text>
          <text x="14" y="142" class="tag">{t('.nested_absmax [1] = second multiplier', '.nested_absmax [1] = 第二张表的乘数')}</text>
          <text x="14" y="154" class="tag">{t('.nested_quant_map[127]=0 = second table', '.nested_quant_map[127]=0 = 第二张查值表')}</text>
          <text x="14" y="166" class="tag">{t('.quant_state__nf4 · 64/block · 256/outer group', '.quant_state__nf4 · 64/块 · 256/外层码组')}</text>
          <text x="14" y="178" class="tag">{t('offset 2 = add · dtype=bf16 · nested_dtype=fp32', 'offset 2 = 后加 · dtype=bf16 · nested_dtype=fp32')}</text>
        {:else}
          <text x="30" y="120" class="slab strong small">{t('CHECKPOINT · down_proj · ONE SHARD', 'CHECKPOINT · down_proj · 单个分片')}</text>
          <text x="30" y="136" class="tag">{t('constructed stored fields · two of 64 codes shown', '构造的存储字段 · 展示 64 个码中的两个')}</text>
          <text x="30" y="154" class="mono">.weight: uint8 [32,1] · codes 0 and 15</text>
          <text x="30" y="172" class="mono">.weight.absmax = [127]</text>
          <text x="190" y="172" class="tag">{t('← multiplier code', '← 乘数码')}</text>
          <text x="30" y="190" class="mono">.weight.quant_map: [0]→{signed(META.nf4Values[0])} · [15]→{signed(META.nf4Values[1])}</text>
          <text x="30" y="208" class="tag">{t('.weight.nested_absmax = [1] = second-table multiplier', '.weight.nested_absmax = [1] = 第二张表的乘数')}</text>
          <text x="30" y="226" class="tag">{t('.weight.nested_quant_map[127] = 0 = second lookup', '.weight.nested_quant_map[127] = 0 = 第二次查值')}</text>
          <text x="30" y="244" class="mono">.weight.quant_state.bitsandbytes__nf4</text>
          <text x="30" y="262" class="tag">{t('shape=[8,8] · blocksize=64 = values per block', 'shape=[8,8] · blocksize=64 = 每块的值数')}</text>
          <text x="30" y="280" class="tag">{t('nested_offset=2 = value added afterward', 'nested_offset=2 = 随后加上的值')}</text>
          <text x="30" y="298" class="tag">{t('nested_blocksize=256 = outer-code group size', 'nested_blocksize=256 = 外层码的组大小')}</text>
          <text x="30" y="316" class="tag">quant_type=nf4 · dtype=bfloat16 · nested_dtype=float32</text>
          <text x="30" y="334" class="tag">{t('other 62 codes not drawn · no quantizer run', '其余 62 个码未画 · 未运行量化器')}</text>
        {/if}
      </g>

      <rect x={phone ? 8 : 370} y={phone ? 190 : 104} width={phone ? 284 : 330} height={phone ? 64 : 250} rx="10" fill="var(--bg)"
        stroke={currentAt(1) || currentAt(2) || currentAt(3) || currentAt(4) || currentAt(5) || currentAt(6) ? 'var(--accent)' : 'var(--line)'} />
      {#if !phone}<text x="380" y="120" class="slab strong small">{t('FROM LOADER STATE TO RESTORED VALUES', '从加载器状态到还原数值')}</text>{/if}
      <g data-mech="metadata-state" data-record="metadata-state" data-at="1" data-state={stateAt(1)}
        data-values={valuesAt(1, 'builder=QuantState.from_dict;input=five-metadata;state=unpacked-metadata')}
        class:current-field={currentAt(1)}>
        {#if (phone && phase === 1) || (!phone && phase >= 1)}
          <g transition:fade={{ duration: motion(300) }}>
            <text x={phone ? 14 : 380} y={phone ? 195 : 144} class={phone ? 'tag' : 'mono'}>{phone
              ? t('1 · from_dict = unpack 5 metadata', '1 · from_dict = 解开 5 条元数据')
              : t('1 · QuantState.from_dict = unpack 5 metadata', '1 · QuantState.from_dict = 解开 5 条元数据')}</text>
          </g>
        {:else if !phone || phase < 1}
          <text x={phone ? 14 : 380} y={phone ? 195 : 144} class="tag">{t('QuantState: pending', 'QuantState：等待')}</text>
        {/if}
      </g>
      <g data-mech="metadata-weight-load" data-record="metadata-weight-load" data-at="2" data-state={stateAt(2)}
        data-values={valuesAt(2, 'producer=model.load_weights;source=.weight;destination=qweight;before=empty;after=packed;shape=32,1')}
        class:current-field={currentAt(2)}>
        {#if (phone && phase === 2) || (!phone && phase >= 2)}
          <g transition:fade={{ duration: motion(300) }}>
            <text x={phone ? 14 : 380} y={phone ? 195 : 166} class={phone ? 'tag' : 'mono'}>{phone
              ? t('2 · .weight → empty qweight [32,1]', '2 · .weight → 空 qweight [32,1]')
              : t('2 · model.load_weights: .weight → empty qweight', '2 · model.load_weights：.weight → 空 qweight')}</text>
          </g>
        {:else if !phone || phase === 1}
          <text x={phone ? 14 : 380} y={phone ? 211 : 166} class="tag">{t('packed weight: pending', '打包权重：等待')}</text>
        {/if}
      </g>
      <g data-mech="metadata-attached" data-record="metadata-attached" data-at="3" data-state={stateAt(3)}
        data-values={valuesAt(3, 'attached=qweight.bnb_quant_state;container={0:QuantState};entry0=QuantState;after=packed-weight-load')}
        class:current-field={currentAt(3)}>
        {#if phase >= 3}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x="14" y="195" class="tag">{t('1–3 · from_dict → model.load_weights(.weight)', '1–3 · from_dict → model.load_weights(.weight)')}</text>
              <text x="14" y="211" class="tag strong">{t('→ qweight.bnb_quant_state = {0: QuantState}', '→ qweight.bnb_quant_state = {0: QuantState}')}</text>
            {:else}
              <text x="380" y="188" class="mono strong">{t('3 · qweight.bnb_quant_state = {0: QuantState}', '3 · qweight.bnb_quant_state = {0: QuantState}')}</text>
            {/if}
          </g>
        {:else if !phone || phase === 2}
          <text x={phone ? 14 : 380} y={phone ? 211 : 188} class="tag">{t('attachment: pending', '挂载：等待')}</text>
        {/if}
      </g>
      <g data-mech="metadata-scale" data-record="metadata-scale" data-at="4" data-state={stateAt(4)}
        data-values={valuesAt(4, `absmaxCode=${META.absmaxCode};nestedMapValue=${META.nestedMapValue};nestedAbsmax=${META.nestedAbsmax};nestedOffset=${META.nestedOffset};restoredScale=${META.restoredScale}`)}
        class:current-field={currentAt(4)}>
        {#if phase >= 4}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x="14" y="227" class="tag strong">{t(`4 · multiplier = 0×1+2 = ${META.restoredScale}`, `4 · 乘数 = 0×1+2 = ${META.restoredScale}`)}</text>
            {:else}
              <text x="380" y="214" class="mono">{t('4 · LATER · RESTORE THE BLOCK MULTIPLIER', '4 · 随后 · 还原整块的乘数')}</text>
              <text x="380" y="236" class="tag">nested_quant_map[127] × nested_absmax + nested_offset</text>
              <text x="380" y="258" class="mono strong">{t(`0 × 1 + 2 = shared multiplier ${META.restoredScale}`, `0 × 1 + 2 = 共用乘数 ${META.restoredScale}`)}</text>
            {/if}
          </g>
        {:else}
          <text x={phone ? 14 : 380} y={phone ? 227 : 236} class="tag">{t('block multiplier: pending', '块乘数：等待')}</text>
        {/if}
      </g>
      <g data-mech="metadata-codes" data-record="metadata-codes" data-at="5" data-state={stateAt(5)}
        data-values={valuesAt(5, `nf4Codes=${META.nf4Codes.join(',')};nf4Values=${META.nf4Values.join(',')};lookupRows=16`)}
        class:current-field={currentAt(5)}>
        {#if (phone && phase === 5) || (!phone && phase >= 5)}
          <g transition:fade={{ duration: motion(300) }}>
            <text x={phone ? 14 : 380} y={phone ? 243 : 282} class={phone ? 'tag' : 'mono'}>{phone
              ? t(`NF4(16 rows): 0→${signed(META.nf4Values[0])} · 15→${signed(META.nf4Values[1])}`, `NF4（16 行）：0→${signed(META.nf4Values[0])} · 15→${signed(META.nf4Values[1])}`)
              : t('5 · NF4 = 16-ROW 4-BIT LOOKUP TABLE', '5 · NF4 = 16 行 4-bit 查值表')}</text>
            {#if !phone}<text x="380" y="304" class="mono strong">code 0 → {signed(META.nf4Values[0])} · code 15 → {signed(META.nf4Values[1])}</text>{/if}
          </g>
        {:else if !phone || phase < 5}
          <text x={phone ? 14 : 380} y={phone ? 243 : 304} class="tag">{t('NF4 codes: pending', 'NF4 码：等待')}</text>
        {/if}
      </g>
      <g data-mech="metadata-values" data-record="metadata-values" data-at="6" data-state={stateAt(6)}
        data-values={valuesAt(6, `restoredScale=${META.restoredScale};restoredValues=${META.restoredValues.join(',')};selectedCodes=2-of-64`)}
        class:current-field={currentAt(6)}>
        {#if phase >= 6}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x="14" y="243" class="tag strong">{t(`NF4(16 rows): 0→${signed(META.nf4Values[0])}×${META.restoredScale}=${signed(META.restoredValues[0])} · 15→${signed(META.nf4Values[1])}×${META.restoredScale}=${signed(META.restoredValues[1])}`, `NF4（16 行）：0→${signed(META.nf4Values[0])}×${META.restoredScale}=${signed(META.restoredValues[0])} · 15→${signed(META.nf4Values[1])}×${META.restoredScale}=${signed(META.restoredValues[1])}`)}</text>
            {:else}
              <text x="380" y="326" class="tag">{t('6 · RESTORE TWO SELECTED WEIGHTS', '6 · 还原两个选中的权重')}</text>
              <text x="380" y="346" class="mono strong">{signed(META.nf4Values[0])} × {META.restoredScale} = {signed(META.restoredValues[0])} · {signed(META.nf4Values[1])} × {META.restoredScale} = {signed(META.restoredValues[1])}</text>
            {/if}
          </g>
        {:else if !phone}
          <text x="380" y="334" class="tag">{t('values: pending', '权重值：等待')}</text>
        {/if}
      </g>

      <g data-mech="metadata-handoff" data-record="metadata-handoff" data-at="7" data-state={stateAt(7)}
        data-values={valuesAt(7, 'consumer=apply_bnb_4bit;downstream=matmul_4bit;next=derive-shard-offsets;packedWeight=qweight;quantStates={0:QuantState};requiredOffsets=missing;operation=input-times-restored-weights')}
        class:current-field={currentAt(7)} class="meta-record">
        {#if !phone}<rect x="20" y="382" width="680" height="76" rx="10" fill="var(--bg)" stroke={currentAt(7) ? 'var(--accent)' : 'var(--line)'} />{/if}
        {#if phase >= 7}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x={W / 2} y="266" text-anchor="middle" class="tag strong"><tspan fill="var(--accent)" data-summary-marker="metadata-handoff">■ </tspan>{t('Next: derive bnb_shard_offsets → apply_bnb_4bit', '下一步：推导 bnb_shard_offsets → apply_bnb_4bit')}</text>
            {:else}
              <text x={W / 2} y="402" text-anchor="middle" class="mono">{t('packed qweight + {0: QuantState} attached', '打包 qweight + {0: QuantState} 已挂好')}</text>
              <text x={W / 2} y="426" text-anchor="middle" class="slab strong small"><tspan fill="var(--accent)" data-summary-marker="metadata-handoff">■ </tspan>{t('Next: derive bnb_shard_offsets for apply_bnb_4bit.', '下一步：为 apply_bnb_4bit 推导 bnb_shard_offsets。')}</text>
              <text x={W / 2} y="446" text-anchor="middle" class="tag">{t('The arithmetic shows two selected values, not a full-tensor kernel run.', '这里只演算两个选中的值，没有运行整个张量的 kernel。')}</text>
            {/if}
          </g>
        {:else if !phone}
          <text x={W / 2} y="424" text-anchor="middle" class="tag">{t('4-bit apply: pending', '4-bit 执行：等待')}</text>
        {/if}
      </g>

      {#if !phone}<text x={W / 2} y="468" text-anchor="middle" class="boxtitle">{t('SIX-STEP MAP · NEXT: APPLY', '六步地图 · 下一步：执行')}</text>{/if}
      {#if phone}
        <text x={W / 2} y="280" text-anchor="middle" class="tag">{t('MAP · NEXT: APPLY · 6 STEPS', '地图 · 下一步：执行 · 6 步')}</text>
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
        ? t('constructed metadata · no GPU ran', '构造元数据 · 未运行 GPU')
        : t('Constructed metadata arithmetic + pinned sources · no model, checkpoint, quantizer, kernel or GPU ran', '构造的元数据演算和固定源码 · 未运行模型、checkpoint、量化器、kernel 或 GPU')}</text>
      {:else if step === 4}
      <text x={W / 2} y={phone ? 26 : 25} text-anchor="middle" class="boxtitle">{phone ? t('APPLY · 4-BIT', '执行 · 4-bit') : t('APPLY · TWO SLICES, ONE CONSTRUCTED MATMUL', '执行 · 两个切片，一次构造矩阵乘法')}</text>
      <text x={W / 2} y={phone ? 42 : 47} text-anchor="middle" class="tag">{phone
        ? t('offset = a slice boundary in an array', 'offset = 数组里切片起止的位置数')
        : t('offset = a boundary number inside one stored array · packed rows and output columns are different spaces', 'offset = 数组里标记切片起止的位置数 · 打包行和输出列是两种位置')}</text>
      <text x={W / 2} y={phone ? 56 : 66} text-anchor="middle" class="tag">{phone
        ? t('constructed arithmetic · blue = new record', '构造演算 · 蓝色 = 新记录')
        : t('constructed input and NF4 completion, not a real checkpoint or kernel result · blue = record being added', '构造输入和 NF4 补全例，不是实际 checkpoint 或 kernel 结果 · 蓝色 = 正在新增的记录')}</text>
      <text x={W / 2} y={phone ? 72 : 88} text-anchor="middle" class="legend">{#if phase < FINAL_PHASE}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>

      <rect x={phone ? 8 : 20} y={phone ? 82 : 104} width={phone ? 284 : 320} height={phone ? 92 : 250} rx="10" fill="var(--bg)"
        stroke={currentAt(0) || currentAt(1) || currentAt(2) || currentAt(3) ? 'var(--accent)' : 'var(--line)'} />
      {#if !phone}<text x="30" y="120" class="slab strong small">{t('1 · LOCATE THE PACKED SHARD', '1 · 找到打包分片')}</text>{/if}
      <g data-mech="apply-input" data-record="apply-input" data-at="0" data-state={stateAt(0)}
        data-values={valuesAt(0, `shape=${META.shape.join(',')};packFactor=${SLOT_RATIO};qweightShape=${SLOT_ROWS},1;quantStates={0:QuantState};shard=0;constructed=true`)}
        class:current-field={currentAt(0)}>
        {#if phone}
          <text x="14" y="94" class="tag">shape [{META.shape.join(',')}] · pack={SLOT_RATIO} · qweight [{SLOT_ROWS},1]</text>
          <text x="14" y="108" class="tag">{t('{0: QuantState} attached', '{0: QuantState} 已挂好')}</text>
        {:else}
          <text x="30" y="144" class="mono">QuantState.shape = [{META.shape.join(',')}] · pack_factor = {SLOT_RATIO}</text>
          <text x="30" y="166" class="tag">{t('Step 4: packed qweight [32,1] + {0: QuantState}', '第 4 步：打包 qweight [32,1] + {0: QuantState}')}</text>
        {/if}
      </g>
      <g data-mech="apply-offsets" data-record="apply-offsets" data-at="1" data-state={stateAt(1)}
        data-values={valuesAt(1, `producer=loader;formula=prod(shape)/packFactor;packedRows=${APPLY.packedRows};bnbShardOffsets=${APPLY.shardOffsets.join(',')};units=uint8-rows`)}
        class:current-field={currentAt(1)}>
        {#if phase >= 1}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x="14" y="122" class="tag strong">8×8÷{SLOT_RATIO}={APPLY.packedRows} → offsets [{APPLY.shardOffsets.join(',')}]</text>
            {:else}
              <text x="30" y="194" class="mono">{t('packed rows', '打包行')} = 8 × 8 ÷ {SLOT_RATIO} = {APPLY.packedRows}</text>
              <text x="30" y="216" class="mono strong">bnb_shard_offsets = [{APPLY.shardOffsets.join(',')}]</text>
            {/if}
          </g>
        {:else if !phone}
          <text x="30" y="204" class="tag">{t('packed offsets: pending', '打包 offset：等待')}</text>
        {/if}
      </g>
      <g data-mech="apply-slice" data-record="apply-slice" data-at="2" data-state={stateAt(2)}
        data-values={valuesAt(2, `consumer=apply_bnb_4bit;slice=qweight[0:${APPLY.packedRows}];before=${APPLY.packedRows},1;after=1,${APPLY.packedRows};transpose=true;dtype=uint8;quantState=quant_states[0]`)}
        class:current-field={currentAt(2)}>
        {#if phase >= 2}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x="14" y="136" class="tag">qweight[0:{APPLY.packedRows}].t()=[1,{APPLY.packedRows}]</text>
              <text x="14" y="150" class="tag">→ matmul_4bit(..., quant_states[0])</text>
            {:else}
              <text x="30" y="244" class="mono">qweight[0:{APPLY.packedRows}] = uint8 [{APPLY.packedRows},1]</text>
              <text x="30" y="266" class="mono strong">.t() → [1,{APPLY.packedRows}] → matmul_4bit(..., quant_states[0])</text>
            {/if}
          </g>
        {:else if !phone}
          <text x="30" y="254" class="tag">{t('packed slice: pending', '打包切片：等待')}</text>
        {/if}
      </g>
      <g data-mech="apply-output-slice" data-record="apply-output-slice" data-at="3" data-state={stateAt(3)}
        data-values={valuesAt(3, `outputSize=${APPLY.outputSize};outputColumns=${APPLY.outputStart}:${APPLY.outputEnd};currentIndex=${APPLY.outputStart}->${APPLY.outputEnd};workspace=BF16[1,${APPLY.outputSize}];distinctSpace=output-columns`)}
        class:current-field={currentAt(3)}>
        {#if phase >= 3}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x="14" y="164" class="tag strong">shape[0]={APPLY.outputSize} → out[:,0:{APPLY.outputEnd}] · BF16 [1,8]</text>
            {:else}
              <text x="30" y="294" class="mono">{t('output width', '输出宽度')} = QuantState.shape[0] = {APPLY.outputSize}</text>
              <text x="30" y="316" class="mono strong">out[:,0:{APPLY.outputEnd}] · current_index 0→{APPLY.outputEnd}</text>
              <text x="30" y="338" class="tag">BF16 [1,8] · {t('offsets count packed rows, not output columns', 'offset 数打包行，不是输出列')}</text>
            {/if}
          </g>
        {:else if !phone}
          <text x="30" y="306" class="tag">{t('output columns: pending', '输出列：等待')}</text>
        {/if}
      </g>

      <rect x={phone ? 8 : 370} y={phone ? 180 : 104} width={phone ? 284 : 330} height={phone ? 76 : 250} rx="10" fill="var(--bg)"
        stroke={currentAt(4) || currentAt(5) || currentAt(6) || currentAt(7) ? 'var(--accent)' : 'var(--line)'} />
      <text x={phone ? 14 : 380} y={phone ? 192 : 120} class={phone ? 'tag strong' : 'slab strong small'}>{phone
        ? t('2 · constructed BF16 input [1,8]', '2 · 构造的 BF16 输入 [1,8]')
        : t('2 · MULTIPLY ONE CONSTRUCTED INPUT', '2 · 乘一个构造输入')}</text>
      <g data-mech="apply-input-cast" data-record="apply-input-cast" data-at="4" data-state={stateAt(4)}
        data-values={valuesAt(4, `x=${APPLY.input.join(',')};bfXShape=1,${APPLY.input.length};bfXDtype=${APPLY.inputDtype};bias=${APPLY.bias};constructed=true`)}
        class:current-field={currentAt(4)}>
        {#if phase >= 4}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x="14" y="206" class="tag">x=[1,2,0,…] · BF16 [1,8] · {t('no bias', '无 bias')}</text>
            {:else}
              <text x="380" y="144" class="mono">x = [{APPLY.input.join(',')}]</text>
              <text x="380" y="166" class="tag">bf_x: BF16 [1,{APPLY.input.length}] · {t('no bias · constructed', '无 bias · 构造')}</text>
            {/if}
          </g>
        {:else if !phone}
          <text x="380" y="154" class="tag">{t('input: pending', '输入：等待')}</text>
        {/if}
      </g>
      <g data-mech="apply-path" data-record="apply-path" data-at="5" data-state={stateAt(5)}
        data-values={valuesAt(5, `operations=restore-logical-weights,multiply-input;producer=matmul_4bit;sourcePath=MatMul4Bit;gemv=false`)}
        class:current-field={currentAt(5)}>
        {#if phase >= 5}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x="14" y="220" class="tag">{t('restore logical weights → multiply', '还原逻辑权重 → 相乘')}</text>
            {:else}
              <text x="380" y="196" class="mono">matmul_4bit</text>
              <text x="380" y="218" class="mono strong">{t('restore logical weights → multiply input', '还原逻辑权重 → 乘输入')}</text>
            {/if}
          </g>
        {:else if !phone}
          <text x="380" y="206" class="tag">{t('matmul path: pending', '矩阵乘法路径：等待')}</text>
        {/if}
      </g>
      <g data-mech="apply-weights" data-record="apply-weights" data-at="6" data-state={stateAt(6)}
        data-values={valuesAt(6, `code00=${APPLY.codes[0]};code01=${APPLY.codes[1]};zeroCode=${APPLY.zeroCode};otherCodes=62;weight00=${APPLY.weights[0]};weight01=${APPLY.weights[1]};otherWeights=0;row0=${APPLY.weights.slice(0, 8).join(',')}`)}
        class:current-field={currentAt(6)}>
        {#if phase >= 6}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x="14" y="234" class="tag">{t(`codes ${APPLY.codes[0]},${APPLY.codes[1]} at W00,W01 · other 62: ${APPLY.zeroCode}→0`, `码 ${APPLY.codes[0]},${APPLY.codes[1]} 在 W00,W01 · 其余 62 个：${APPLY.zeroCode}→0`)}</text>
            {:else}
              <text x="380" y="244" class="tag">{t(`Constructed completion: codes 0,15 sit at W[0,0],W[0,1]`, `构造补全：码 0、15 放在 W[0,0]、W[0,1]`)}</text>
              <text x="380" y="266" class="tag">{t(`Other 62 codes = ${APPLY.zeroCode} → 0 · multiplier ${META.restoredScale} from Step 4`, `其余 62 个码 = ${APPLY.zeroCode} → 0 · 乘数 ${META.restoredScale} 来自第 4 步`)}</text>
              <text x="380" y="288" class="mono">W row 0 = [{APPLY.weights.slice(0, 8).join(',')}] · {t('other rows = 0', '其他行 = 0')}</text>
            {/if}
          </g>
        {:else if !phone}
          <text x="380" y="256" class="tag">{t('logical weights: pending', '逻辑权重：等待')}</text>
        {/if}
      </g>
      <g data-mech="apply-product" data-record="apply-product" data-at="7" data-state={stateAt(7)}
        data-values={valuesAt(7, `formula=x@W.T;y0=${APPLY.output[0]};otherOutputs=0;output=${APPLY.output.join(',')};outputDtype=${APPLY.outputDtype}`)}
        class:current-field={currentAt(7)}>
        {#if phase >= 7}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x="14" y="248" class="tag strong">y0=1×−2+2×+2={APPLY.output[0]} · {t('other 7 = 0', '其余 7 个 = 0')}</text>
            {:else}
              <text x="380" y="316" class="mono strong">y0 = 1×−2 + 2×+2 = {APPLY.output[0]} · {t('other 7 = 0', '其余 7 个 = 0')}</text>
              <text x="380" y="338" class="mono">y = [{APPLY.output.join(',')}] · BF16</text>
            {/if}
          </g>
        {:else if !phone}
          <text x="380" y="326" class="tag">{t('output: pending', '输出：等待')}</text>
        {/if}
      </g>

      <g data-mech="apply-handoff" data-record="apply-handoff" data-at="8" data-state={stateAt(8)}
        data-values={valuesAt(8, `producer=apply_bnb_4bit;destination=out[:,0:${APPLY.outputEnd}];output=${APPLY.output.join(',')};dtype=${APPLY.outputDtype};bias=${APPLY.bias};kernelRan=false;next=llm_int8_skip_modules`)}
        class:current-field={currentAt(8)} class="apply-record">
        {#if !phone}<rect x="20" y="382" width="680" height="76" rx="10" fill="var(--bg)" stroke={currentAt(8) ? 'var(--accent)' : 'var(--line)'} />{/if}
        {#if phase >= 8}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x={W / 2} y="268" text-anchor="middle" class="tag strong"><tspan fill="var(--accent)" data-summary-marker="apply-handoff">■ </tspan>out=[2,0,…] · BF16 · {t('no bias · next: skip list', '无 bias · 下一步：跳过名单')}</text>
            {:else}
              <text x={W / 2} y="402" text-anchor="middle" class="mono">apply_bnb_4bit: out[:,0:{APPLY.outputEnd}] = [{APPLY.output.join(',')}]</text>
              <text x={W / 2} y="424" text-anchor="middle" class="tag">BF16 [1,{APPLY.outputSize}] · {t('no bias · constructed arithmetic, not a kernel run', '无 bias · 构造演算，不是实际 kernel 结果')}</text>
              <text x={W / 2} y="446" text-anchor="middle" class="slab strong small"><tspan fill="var(--accent)" data-summary-marker="apply-handoff">■ </tspan>{t('Next: llm_int8_skip_modules keeps named layers unquantized.', '下一步：llm_int8_skip_modules 让指定层保持未量化。')}</text>
            {/if}
          </g>
        {:else if !phone}
          <text x={W / 2} y="424" text-anchor="middle" class="tag">{t('apply result: pending', '执行结果：等待')}</text>
        {/if}
      </g>

      {#if !phone}<text x={W / 2} y="468" text-anchor="middle" class="boxtitle">{t('SIX-STEP MAP · NEXT: SKIPPED LAYERS', '六步地图 · 下一步：跳过层')}</text>{/if}
      {#if phone}
        <text x={W / 2} y="282" text-anchor="middle" class="tag">{t('MAP · NEXT: SKIP · 6 STEPS', '地图 · 下一步：跳过 · 6 步')}</text>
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
        ? t('constructed apply arithmetic · no GPU ran', '构造执行演算 · 未运行 GPU')
        : t('Constructed apply arithmetic + pinned sources · no model, checkpoint, quantizer, kernel or GPU ran', '构造的执行演算和固定源码 · 未运行模型、checkpoint、量化器、kernel 或 GPU')}</text>
      {:else}
      <text x={W / 2} y={phone ? 26 : 25} text-anchor="middle" class="boxtitle">{phone ? t('SKIP', '跳过') : t('SKIP · NAMES CHOOSE ORDINARY PRECISION', '跳过 · 名称选择普通精度')}</text>
      <text x={W / 2} y={phone ? 42 : 47} text-anchor="middle" class="tag">{phone
        ? t('component = text between dots', '名称段 = 点之间的文字')
        : t('component = text between dots · cumulative prefix = components joined from the left', '名称段 = 点之间的文字 · 累计 prefix = 从左边逐段拼接')}</text>
      <text x={W / 2} y={phone ? 56 : 66} text-anchor="middle" class="tag">{phone
        ? t('prefix = components joined from left · blue = new', 'prefix = 从左拼接 · 蓝色 = 新记录')
        : t('OR accepts either exact match, never a substring · blue = new record', 'OR 接受任一完全匹配，不匹配子串 · 蓝色 = 新记录')}</text>
      <text x={W / 2} y={phone ? 72 : 88} text-anchor="middle" class="legend">{#if phase < FINAL_PHASE}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>

      <g data-mech="skip-input" data-record="skip-input" data-at="0" data-state={stateAt(0)}
        data-values={valuesAt(0, `skipModules=${SKIP_MODULES.join(',')};count=${SKIP_MODULES.length};source=checkpoint.quantization_config`)}
        class:current-field={currentAt(0)} class="skip-record">
        <rect x={phone ? 8 : 20} y={phone ? 82 : 104} width={phone ? 284 : 680} height={phone ? 60 : 42} rx="10" fill="var(--bg)" stroke={currentAt(0) ? 'var(--accent)' : 'var(--line)'} />
        {#if phone}
          <text x="14" y="94" class="tag strong">llm_int8_skip_modules · {t('4 names', '4 个名称')}</text>
          <text x="14" y="110" class="mono">lm_head · merger</text>
          <text x="14" y="126" class="mono">multi_modal_projector · modality_projection</text>
        {:else}
          <text x="30" y="120" class="slab strong small">quantization_config · llm_int8_skip_modules</text>
          <text x="30" y="138" class="mono">{SKIP_MODULES.join(' · ')}</text>
        {/if}
      </g>

      <rect x={phone ? 8 : 20} y={phone ? 150 : 158} width={phone ? 284 : 430} height={phone ? 102 : 220} rx="10" fill="var(--bg)"
        stroke={currentAt(1) || currentAt(2) || currentAt(3) || currentAt(4) ? 'var(--accent)' : 'var(--line)'} />
      <text x={phone ? 14 : 30} y={phone ? 162 : 174} class={phone ? 'tag strong' : 'slab strong small'}>{phone
        ? t('NAME MATCHES → METHOD', '名称匹配 → 方法')
        : t('NAME MATCHES CHOOSE THE METHOD', '名称匹配选择方法')}</text>
      {#if !phone}<text x="30" y="194" class="tag">{t('A near-name is a constructed negative example.', '近似名称是构造的反例。')}</text>{/if}

      <g data-mech="skip-ordinary" data-record="skip-ordinary" data-at="1" data-state={stateAt(1)}
        data-values={valuesAt(1, `ordinaryPrefix=${SKIP_ROUTES[0].prefix};ordinaryComponentMatches=${SKIP_ROUTES[0].componentMatches.length};ordinaryPrefixMatches=${SKIP_ROUTES[0].prefixMatches.length};nearName=${SKIP_ROUTES[1].prefix};nearNameComponentMatches=${SKIP_ROUTES[1].componentMatches.length};nearNamePrefixMatches=${SKIP_ROUTES[1].prefixMatches.length};methods=BitsAndBytesLinearMethod`)}
        class:current-field={currentAt(1)}>
        {#if phase >= 1}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x="14" y="176" class="tag">down_proj + {t('constructed', '构造')} lm_head_extra · {t('no match → BNB', '不匹配 → BNB')}</text>
            {:else}
              <text x="30" y="214" class="mono">{SKIP_ROUTES[0].prefix}</text>
              <text x="30" y="232" class="tag">{t('no component or prefix match → BitsAndBytesLinearMethod', '名称段和 prefix 都不匹配 → BitsAndBytesLinearMethod')}</text>
              <text x="30" y="252" class="mono">{SKIP_ROUTES[1].prefix}</text>
              <text x="30" y="270" class="tag">{t('lm_head_extra is not lm_head: no match → BNB', 'lm_head_extra 不是 lm_head：不匹配 → BNB')}</text>
            {/if}
          </g>
        {:else if !phone}
          <text x="30" y="224" class="tag">{t('ordinary routes: pending', '普通层路由：等待')}</text>
        {/if}
      </g>
      <g data-mech="skip-head" data-record="skip-head" data-at="2" data-state={stateAt(2)}
        data-values={valuesAt(2, `prefix=${SKIP_ROUTES[2].prefix};componentMatches=${SKIP_ROUTES[2].componentMatches.join(',')};prefixMatches=${SKIP_ROUTES[2].prefixMatches.join(',')};method=${SKIP_ROUTES[2].method}`)}
        class:current-field={currentAt(2)}>
        {#if phase >= 2}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x="14" y="190" class="tag">lm_head · {t('component + prefix match', '名称段 + prefix 匹配')}</text>
            {:else}
              <text x="30" y="292" class="mono">lm_head</text>
              <text x="30" y="310" class="tag">{t('component lm_head + prefix lm_head → unquantized', '名称段 lm_head + prefix lm_head → 未量化')}</text>
            {/if}
          </g>
        {/if}
      </g>
      <g data-mech="skip-merger" data-record="skip-merger" data-at="3" data-state={stateAt(3)}
        data-values={valuesAt(3, `prefix=${SKIP_ROUTES[3].prefix};componentMatches=${SKIP_ROUTES[3].componentMatches.join(',')};prefixMatches=${SKIP_ROUTES[3].prefixMatches.join(',')};method=${SKIP_ROUTES[3].method}`)}
        class:current-field={currentAt(3)}>
        {#if phase >= 3}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x="14" y="204" class="tag">model.merger · {t('component only → skip', '仅名称段匹配 → 跳过')}</text>
            {:else}
              <text x="30" y="330" class="mono">model.merger</text>
              <text x="30" y="348" class="tag">{t('component merger only; no prefix match → unquantized', '仅名称段 merger 匹配；prefix 不匹配 → 未量化')}</text>
            {/if}
          </g>
        {/if}
      </g>
      <g data-mech="skip-others" data-record="skip-others" data-at="4" data-state={stateAt(4)}
        data-values={valuesAt(4, `projector=${SKIP_ROUTES[4].prefix};projectorComponent=${SKIP_ROUTES[4].componentMatches.join(',')};projectorPrefix=${SKIP_ROUTES[4].prefixMatches.join(',')};modality=${SKIP_ROUTES[5].prefix};modalityComponent=${SKIP_ROUTES[5].componentMatches.join(',')};modalityPrefix=${SKIP_ROUTES[5].prefixMatches.join(',')};allFourSkipped=true`)}
        class:current-field={currentAt(4)}>
        {#if phase >= 4}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x="14" y="218" class="tag">{t('other 2 names also match → unquantized', '另外两个也匹配 → 未量化')}</text>
            {:else}
              <text x="30" y="368" class="tag">{t('multi_modal_projector + modality_projection also match → all 4 skipped', 'multi_modal_projector + modality_projection 也匹配 → 4 个全部跳过')}</text>
            {/if}
          </g>
        {/if}
      </g>

      {#if !phone}
        <rect x="470" y="158" width="230" height="220" rx="10" fill="var(--bg)"
          stroke={currentAt(5) || currentAt(6) ? 'var(--accent)' : 'var(--line)'} />
        <text x="480" y="174" class="slab strong small">{t('SKIPPED LinearBase', '跳过的 LinearBase')}</text>
      {/if}
      <g data-mech="skip-method" data-record="skip-method" data-at="5" data-state={stateAt(5)}
        data-values={valuesAt(5, 'layer=LinearBase;skip=true;method=UnquantizedLinearMethod;ordinaryMethod=BitsAndBytesLinearMethod')}
        class:current-field={currentAt(5)}>
        {#if phase === 5 || (!phone && phase >= 5)}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x="14" y="232" class="tag strong">{t('UnquantizedLinearMethod = ordinary precision', 'UnquantizedLinearMethod = 普通精度')}</text>
            {:else}
              <text x="480" y="202" class="mono strong">UnquantizedLinearMethod</text>
              <text x="480" y="222" class="tag">{t('ordinary-precision method for the skipped layer', '跳过层的普通精度方法')}</text>
            {/if}
          </g>
        {:else if !phone}
          <text x="480" y="210" class="tag">{t('method: pending', '方法：等待')}</text>
        {/if}
      </g>
      <g data-mech="skip-allocation" data-record="skip-allocation" data-at="6" data-state={stateAt(6)}
        data-values={valuesAt(6, `shape=${SKIP.shape.join(',')};dtype=${SKIP.paramsDtype};bytesPerValue=${SKIP.bytesPerValue};weightBytes=${SKIP.weightBytes};packedShape=${SKIP.packedShape.join(',')};packedBytes=${SKIP.packedBytes};sameLogicalPositions=${SLOT_TOTAL};registered=layer.weight;consumer=later-layer-forward;constructed=true;scope=slot-only`)}
        class:current-field={currentAt(6)}>
        {#if phase >= 6}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x="14" y="232" class="tag strong">{t(`constructed lm_head · BF16 [8,8]=${SKIP.weightBytes} B`, `构造 lm_head · BF16 [8,8]=${SKIP.weightBytes} B`)}</text>
              <text x="14" y="246" class="tag">{t(`not down_proj uint8 [32,1]=${SKIP.packedBytes} B · slots only`, `不是 down_proj 的 uint8 [32,1]=${SKIP.packedBytes} B · 仅构造槽`)}</text>
            {:else}
              <text x="480" y="250" class="tag">{t('constructed lm_head · same 64 positions', '构造 lm_head · 同样 64 个位置')}</text>
              <text x="480" y="272" class="mono strong">BF16 [8,8] · 64 × 2 B = {SKIP.weightBytes} B</text>
              <text x="480" y="294" class="tag">down_proj BNB: uint8 [32,1] · {SKIP.packedBytes} B</text>
              <text x="480" y="322" class="mono strong">{t('registered as layer.weight', '注册为 layer.weight')}</text>
              <text x="480" y="344" class="tag">{t('read by this layer on a later forward', '由这层在随后的前向中读取')}</text>
            {/if}
          </g>
        {:else if !phone}
          <text x="480" y="272" class="tag">{t('weight slot: pending', '权重槽：等待')}</text>
        {/if}
      </g>

      <g data-mech="skip-complete" data-record="skip-complete" data-at="7" data-state={stateAt(7)}
        data-values={valuesAt(7, 'ordinary=BitsAndBytesLinearMethod;skipped=UnquantizedLinearMethod;ordinaryPath=packed-BNB;skippedPath=BF16-layer.weight;consumer=later-layer-forward;chapterSteps=6;complete=true')}
        class:current-field={currentAt(7)} class="skip-record">
        {#if !phone}<rect x="20" y="382" width="680" height="76" rx="10" fill="var(--bg)" stroke="var(--line)" />{/if}
        {#if phase >= 7}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x={W / 2} y="258" text-anchor="middle" class="tag strong">{t('UnquantizedLinearMethod = ordinary precision', 'UnquantizedLinearMethod = 普通精度')}</text>
              <text x={W / 2} y="272" text-anchor="middle" class="tag strong"><tspan fill="var(--accent)" data-summary-marker="skip-complete">■ </tspan>{t('layer.weight → later forward · 6/6', 'layer.weight → 随后前向 · 6/6')}</text>
            {:else}
              <text x="26" y="402" class="pt">·</text>
              <text x="36" y="402" class="tag">{t('ordinary LinearBase → BNB: packed uint8 + QuantState → matmul_4bit', '普通 LinearBase → BNB：打包 uint8 + QuantState → matmul_4bit')}</text>
              <text x="26" y="424" class="pt">·</text>
              <text x="36" y="424" class="tag">{t('skip match → UnquantizedLinearMethod: BF16 [8,8] → layer.weight', '匹配跳过名 → UnquantizedLinearMethod：BF16 [8,8] → layer.weight')}</text>
              <text x="26" y="446" class="pt">·</text>
              <text x="36" y="446" class="tag"><tspan fill="var(--accent)" data-summary-marker="skip-complete">■ </tspan>{t('6/6 complete: cost → config → slot → metadata → apply → skip', '6/6 完成：成本 → 配置 → 打包 → 元数据 → 执行 → 跳过')}</text>
            {/if}
          </g>
        {:else if !phone}
          <text x={W / 2} y="424" text-anchor="middle" class="tag">{t('chapter recap: pending', '本章回顾：等待')}</text>
        {/if}
      </g>

      {#if !phone}<text x={W / 2} y="468" text-anchor="middle" class="boxtitle">{phase >= FINAL_PHASE ? t('SIX-STEP MAP · COMPLETE', '六步地图 · 完成') : t('SIX-STEP MAP · STEP 6 IN PROGRESS', '六步地图 · 第 6 步进行中')}</text>{/if}
      {#if phone}
        <text x={W / 2} y="288" text-anchor="middle" class="tag">{phase >= FINAL_PHASE ? t('MAP · 6 / 6 COMPLETE', '地图 · 6 / 6 完成') : t('MAP · STEP 6 IN PROGRESS', '地图 · 第 6 步进行中')}</text>
      {:else}
        {#each ROADMAP as entry, i}
          {@const column = i % 2}
          {@const row = Math.floor(i / 2)}
          <g data-record={`roadmap-${i + 1}`} data-state={i < steps.length - 1 || phase >= FINAL_PHASE ? 'implemented' : 'current'} data-values={`step=${i + 1};status=${i < steps.length - 1 || phase >= FINAL_PHASE ? 'implemented' : 'current'}`}>
            <text x={45 + column * 350} y={482 + row * 16} class="tag">{`${t(entry.en, entry.zh)}${i === steps.length - 1 && phase < FINAL_PHASE ? t(' · current', ' · 当前') : ''}`}</text>
          </g>
        {/each}
      {/if}
      <text x={W / 2} y={phone ? 302 : H - 10} text-anchor="middle" class="footnote">{phone
        ? t('constructed slots only · no model or GPU ran', '仅构造槽 · 未运行模型或 GPU')
        : t('Pinned checkpoint config + SGLang source · constructed shapes only · no model, checkpoint, kernel or GPU ran', '固定 checkpoint 配置和 SGLang 源码 · 只有构造形状 · 未运行模型、checkpoint、kernel 或 GPU')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} {caption} {captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => { phase = 0; step = s; }} {prev} {next} />
</figure>

<style>
  .current-field > rect, .current-field text { stroke: var(--accent); fill: var(--accent); }
  .current-field[data-mech="memory-saving"] > rect, .current-field.config-record > rect, .current-field.slot-record > rect, .current-field.meta-record > rect, .current-field.apply-record > rect, .current-field.skip-record > rect { fill: var(--bg); }
  @media (max-width: 600px) {
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
