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
    UNSLOTH_GATE_UP_EXAMPLE as GATE_UP,
    UNSLOTH_GEMMA_VISION as GEMMA,
    UNSLOTH_SPEED_EXAMPLES as SPEED,
    UNSLOTH_ACCURACY_AXIS as ACCURACY_AXIS,
    UNSLOTH_ACCURACY_EXAMPLES as ACCURACY,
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
    { en: 'Next: count packed-row offsets for gate_up’s already joined matrices.', zh: '下一步：计算已拼接 gate_up 的打包行 offset。', phoneEn: 'next: gate_up packed-row offsets', phoneZh: '下一步：gate_up 的打包行 offset' },
  ];
  const gateUpActions = [
    { en: 'One constructed gate_up [8,4] joins two [4,4] matrices.', zh: '构造的 gate_up [8,4] 拼接两个 [4,4] 矩阵。', phoneEn: 'constructed gate_up [8,4] · two [4,4] parts', phoneZh: '构造 gate_up [8,4] · 两个 [4,4] 部分' },
    { en: 'One QuantState gives 32 ÷ 2 = 16 packed rows and offsets [0,16].', zh: '一份 QuantState 给出 32 ÷ 2 = 16 个打包行和 offset [0,16]。', phoneEn: 'one QuantState · 32÷2=16 rows · offsets [0,16]', phoneZh: '一份 QuantState · 32÷2=16 行 · offset [0,16]' },
    { en: 'Before #4982, gate’s first source slice was [0:4].', zh: '在 #4982 前，gate 的第一段来源切片是 [0:4]。', phoneEn: 'OLD · call 1 · source gate[0:4]', phoneZh: '旧规则 · 第 1 次 · 来源 gate[0:4]' },
    { en: 'The old up call copied gate’s next four rows, leaving up empty.', zh: '旧的 up 调用复制了 gate 的随后四行，up 仍为空。', phoneEn: 'OLD · call 2 · gate[4:8] copied · up EMPTY', phoneZh: '旧规则 · 第 2 次复制 gate[4:8] · up 为空' },
    { en: 'The fix converts logical rows with 16 ÷ 8 = 2 packed rows each.', zh: '修复用 16 ÷ 8 = 2，把每个逻辑行换成两个打包行。', phoneEn: 'FIX · 16÷8=2 packed rows per logical row', phoneZh: '修复 · 每逻辑行 = 2 个打包行' },
    { en: 'Gate now takes packed rows 0:8, all eight rows.', zh: '现在 gate 取打包行 0:8，共八行。', phoneEn: 'FIX · gate [0:8] · all 8 rows', phoneZh: '修复 · gate [0:8] · 全部 8 行' },
    { en: 'Up now takes packed rows 8:16, its own eight rows.', zh: '现在 up 取打包行 8:16，拿到自己的八行。', phoneEn: 'FIX · up [8:16] · its own 8 rows', phoneZh: '修复 · up [8:16] · 自己的 8 行' },
    { en: 'One QuantState drives one matmul; shape[0]=8 sets its output width.', zh: '一份 QuantState 驱动一次矩阵乘法，shape[0]=8 决定输出宽度。', phoneEn: 'one matmul · shape[0]=8 → 8 output columns', phoneZh: '一次乘法 · shape[0]=8 → 输出八列' },
  ];
  const gemmaActions = [
    { en: 'The public Gemma-3 checkpoint stores this vision weight in BF16.', zh: '公开的 Gemma-3 checkpoint 用 BF16 保存这个 vision 权重。', phoneEn: 'public Gemma-3 · vision weight · BF16', phoneZh: '公开 Gemma-3 · vision 权重 · BF16' },
    { en: 'Gemma-3 builds its SigLIP vision tower with the same quant_config.', zh: 'Gemma-3 用同一个 quant_config 构建 SigLIP vision tower。', phoneEn: 'SigLIP tower receives quant_config', phoneZh: 'SigLIP tower 接收 quant_config' },
    { en: 'Layers 0–26 give 27 self_attn + 27 MLP skip prefixes.', zh: '第 0–26 层给出 27 个 self_attn 和 27 个 MLP skip prefix。', phoneEn: 'layers 0–26 · 27 self_attn + 27 MLP skips', phoneZh: '第 0–26 层 · 27 self_attn + 27 MLP 跳过项' },
    { en: 'The matching self_attn prefix selects UnquantizedLinearMethod.', zh: '匹配的 self_attn prefix 选择 UnquantizedLinearMethod。', phoneEn: 'self_attn prefix → UnquantizedLinearMethod', phoneZh: 'self_attn prefix → UnquantizedLinearMethod' },
    { en: 'Q, K and V join into qkv_proj: 3 × 1152 = 3456 rows.', zh: 'Q、K、V 合并成 qkv_proj：3 × 1152 = 3456 行。', phoneEn: 'Q,K,V join → qkv_proj · 3×1152=3456 rows', phoneZh: 'Q,K,V 合并 → qkv_proj · 3×1152=3456 行' },
    { en: 'The loader renames out_proj to proj and keeps its BF16 shape.', zh: '加载器把 out_proj 改名为 proj，保留 BF16 形状。', phoneEn: 'out_proj → proj · BF16 shape unchanged', phoneZh: 'out_proj → proj · BF16 形状不变' },
    { en: 'One raw pixel moves into the SigLIP vision tower.', zh: '一个原始像素移入 SigLIP vision tower。', phoneEn: 'one pixel moves into SigLIP', phoneZh: '一个像素移入 SigLIP' },
    { en: 'VisionAttention changes its weight-read state to READ.', zh: 'VisionAttention 把权重读取状态变为 READ。', phoneEn: 'VisionAttention · weights READ', phoneZh: 'VisionAttention · 权重 READ' },
    { en: 'SigLIP produces image features; later modules stay outside this step.', zh: 'SigLIP 产出图片特征，后续模块不在本步展开。', phoneEn: 'SigLIP → image features · later modules omitted', phoneZh: 'SigLIP → 图片特征 · 后续模块省略' },
  ];
  const speedActions = [
    { en: 'The article gives three speed columns but no run configuration.', zh: '文章给出三列速度数据，但没有给运行配置。', phoneEn: '3 speed columns · run config not reported', phoneZh: '三列速度数据 · 运行配置未报告' },
    { en: 'Phi-4: read latency and decode token/s for all three checkpoints.', zh: 'Phi-4：读取三种 checkpoint 的延迟和 decode token/s。', phoneEn: 'Phi-4 · latency + decode token/s', phoneZh: 'Phi-4 · 延迟 + decode token/s' },
    { en: 'Dynamic Phi-4 takes 0.69 ms less per token than the original.', zh: '动态 Phi-4 每个 token 比未量化少 0.69 ms。', phoneEn: 'dynamic Phi-4 · 0.69 ms less per token', phoneZh: '动态 Phi-4 · 每 token 少 0.69 ms' },
    { en: 'Gemma-3: read the same columns for this different model.', zh: 'Gemma-3：读取这个模型的同一组速度列。', phoneEn: 'Gemma-3 · same speed columns', phoneZh: 'Gemma-3 · 同一组速度列' },
    { en: 'Dynamic Gemma-3 takes 0.15 ms more per token than the original.', zh: '动态 Gemma-3 每个 token 比未量化多 0.15 ms。', phoneEn: 'dynamic Gemma-3 · 0.15 ms more per token', phoneZh: '动态 Gemma-3 · 每 token 多 0.15 ms' },
    { en: 'Phi-4 overall throughput changes from 5,495 to 5,375 token/s.', zh: 'Phi-4 整体吞吐从 5,495 变成 5,375 token/s。', phoneEn: 'Phi-4 overall · 5,495 → 5,375 token/s', phoneZh: 'Phi-4 整体 · 5,495 → 5,375 token/s' },
    { en: 'Gemma-3 overall throughput changes from 3,816 to 3,538 token/s.', zh: 'Gemma-3 整体吞吐从 3,816 变成 3,538 token/s。', phoneEn: 'Gemma-3 overall · 3,816 → 3,538 token/s', phoneZh: 'Gemma-3 整体 · 3,816 → 3,538 token/s' },
    { en: 'Dynamic Phi-4 loses 120 overall token/s, about 2.18%.', zh: '动态 Phi-4 的整体吞吐少 120 token/s，约 2.18%。', phoneEn: 'Phi-4 overall · −120 token/s · −2.18%', phoneZh: 'Phi-4 整体 · 少 120 token/s · −2.18%' },
    { en: 'Dynamic Gemma-3 loses 278 overall token/s, about 7.29%.', zh: '动态 Gemma-3 的整体吞吐少 278 token/s，约 7.29%。', phoneEn: 'Gemma-3 overall · −278 token/s · −7.29%', phoneZh: 'Gemma-3 整体 · 少 278 token/s · −7.29%' },
    { en: 'Next: compare public accuracy scores and the measurement limits.', zh: '下一步：对照公开准确率分数和测量边界。', phoneEn: 'next: public accuracy + measurement limits', phoneZh: '下一步：公开准确率 + 测量边界' },
  ];
  const accuracyActions = [
    { en: 'MMLU is a public multiple-choice test; its score is the fraction correct.', zh: 'MMLU 是公开选择题测试，分数是答对比例。', phoneEn: 'MMLU = multiple-choice · correct ÷ total', phoneZh: 'MMLU = 选择题 · 答对数 ÷ 总题数' },
    { en: 'Phi-4: read all three article-reported MMLU scores.', zh: 'Phi-4：读取文章报告的三个 MMLU 分数。', phoneEn: 'Phi-4 · three article MMLU scores', phoneZh: 'Phi-4 · 三个文章 MMLU 分数' },
    { en: 'Gemma-3: read all three article-reported MMLU scores.', zh: 'Gemma-3：读取文章报告的三个 MMLU 分数。', phoneEn: 'Gemma-3 · three article MMLU scores', phoneZh: 'Gemma-3 · 三个文章 MMLU 分数' },
    { en: 'Dynamic Phi-4 minus original: 0.641 − 0.658 = −0.017.', zh: '动态 Phi-4 减未量化：0.641 − 0.658 = −0.017。', phoneEn: 'Phi dyn − orig = −0.017', phoneZh: 'Phi 动态 − 原版 = −0.017' },
    { en: 'Dynamic Gemma-3 minus original: 0.564 − 0.581 = −0.017.', zh: '动态 Gemma-3 减未量化：0.564 − 0.581 = −0.017。', phoneEn: 'Gemma dyn − orig = −0.017', phoneZh: 'Gemma 动态 − 原版 = −0.017' },
    { en: 'Dynamic Phi-4 minus BNB: 0.641 − 0.611 = +0.030.', zh: '动态 Phi-4 减 BNB：0.641 − 0.611 = +0.030。', phoneEn: 'Phi dyn − BNB = +0.030', phoneZh: 'Phi 动态 − BNB = +0.030' },
    { en: 'Dynamic Gemma-3 minus BNB: 0.564 − 0.558 = +0.006.', zh: '动态 Gemma-3 减 BNB：0.564 − 0.558 = +0.006。', phoneEn: 'Gemma dyn − BNB = +0.006', phoneZh: 'Gemma 动态 − BNB = +0.006' },
    { en: 'Test settings, raw counts, repeats and failed or missing-answer counting are not reported.', zh: '测试设置、原始计数、重复运行和失败或缺失答案的计数规则均未报告。', phoneEn: 'setup, counts, repeats, fail/missing rule: unreported', phoneZh: '设置、计数、重复、失败/缺失计数未报告' },
    { en: 'Compare memory, speed and MMLU separately; all five steps are complete.', zh: '显存、速度和 MMLU 分开比较；五步全部完成。', phoneEn: 'compare memory, speed, MMLU separately · 5/5', phoneZh: '显存、速度、MMLU 分开比较 · 5/5' },
  ];
  const steps = [{
    caption: 'Dynamic BNB uses 0.31 GB more than BNB. Three extra MLP prefixes stay unquantized.',
    captionZh: '动态 BNB 比 BNB 多占 0.31 GB。三个新增的 MLP prefix 保持未量化。',
  }, {
    caption: 'Prejoined gate_up packs 32 values into 16 rows. Gate reads rows 0:8; up reads rows 8:16.',
    captionZh: '预拼接 gate_up 把 32 个值装进 16 行。gate 读 0:8 行，up 读 8:16 行。',
  }, {
    caption: 'Dynamic BNB switches to a Gemma-3 image example. The loader joins Q, K and V, renames out_proj, then SigLIP reads them.',
    captionZh: '动态 BNB 换成 Gemma-3 图片例子。加载器合并 Q、K、V，改名 out_proj，再交给 SigLIP 使用。',
  }, {
    caption: 'Dynamic Phi-4 decode speeds up; Gemma-3 slows down. Their overall throughput falls 120 and 278 token/s.',
    captionZh: 'Phi-4 decode 变快，Gemma-3 变慢。整体吞吐分别少 120、278 token/s。',
  }, {
    caption: 'Both dynamic checkpoints score 0.017 below their originals on MMLU. Without test settings or repeated runs, the article cannot show whether these gaps repeat.',
    captionZh: '两个动态版的 MMLU 都比未量化低 0.017。文章未给测试设置和重复运行，差距未必能复现。',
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
  const sceneActions = $derived(step === 0 ? actions : step === 1 ? gateUpActions : step === 2 ? gemmaActions : step === 3 ? speedActions : accuracyActions);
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
  const barWidth = (value: number) => value / AXIS * (phone ? 200 : 320);
  const packedCells = Array.from({ length: GATE_UP.packedRows }, (_, index) => index);
  const cellX = (index: number) => (phone ? 30 : 170) + index * (phone ? 15 : 24);
  const spanX = (offset: number) => cellX(offset) - 2;
  const spanWidth = (size: number) => size * (phone ? 15 : 24) + 4;
  const qkvNames = ['q_proj', 'k_proj', 'v_proj'];
  const qkvBefore = (index: number) => (phone ? [20, 105, 190] : [370, 440, 510])[index];
  const qkvAfter = (index: number) => (phone ? [80, 120, 160] : [480, 540, 600])[index];
  const speedPanelX = (index: number) => (phone ? 10 : 20) + index * (phone ? 150 : 350);
  const speedRowY = (index: number) => (phone ? 128 : 182) + index * (phone ? 18 : 26);
  const speedColumnX = (panelX: number, column: number) => panelX + (phone ? [5, 32, 66, 105] : [10, 82, 150, 244])[column];
  const accuracyPanelX = (index: number) => (phone ? 10 : 20) + index * (phone ? 150 : 350);
  const accuracyTrackWidth = $derived(phone ? 110 : 310);
  const accuracyMarkerOffset = (score: number) => (score - ACCURACY_AXIS.min) / (ACCURACY_AXIS.max - ACCURACY_AXIS.min) * accuracyTrackWidth;
  const accuracyRowY = (index: number) => (phone ? [122, 146, 170] : [164, 202, 240])[index];
  const signed = (value: number, digits = 2) => `${value > 0 ? '+' : value < 0 ? '−' : ''}${Math.abs(value).toFixed(digits)}`;
</script>

<figure class="viz" data-animation-step={step} data-animation-phase={phase} data-animation-final-phase={FINAL_PHASE}>
  <div class="canvas">
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={t(caption, captionZh)} xmlns="http://www.w3.org/2000/svg">
      {#if !reduceMotion}<LoopProgress ms={lapMs} {lap} x={phone ? W - 70 : 640} y={phone ? 8 : 20} />{/if}
      {#if step === 0}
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
              <text x={W / 2} y="274" text-anchor="middle" class="tag"><tspan fill="var(--accent)" data-summary-marker="cost-handoff">■ </tspan>{t('Step 2: gate_up = gate + up joined → packed-row offsets', '第 2 步：gate_up 已拼接 gate + up，计算打包行 offset')}</text>
            {:else}
              <text x={W / 2} y="440" text-anchor="middle" class="tag"><tspan fill="var(--accent)" data-summary-marker="cost-handoff">■ </tspan>{t('Step 2 answers this: gate_up stores gate + up together. How are its packed-row offsets counted?', '第 2 步回答：gate_up 把 gate 和 up 拼在一起，怎样计算打包行 offset？')}</text>
            {/if}
          </g>
        {/if}
      </g>

      {#if !phone}<text x={W / 2} y="462" text-anchor="middle" class="boxtitle">{t('FIVE-STEP MAP · NEXT: IMAGE → NUMBERS', '五步地图 · 下一步：图片 → 数字')}</text>{/if}
      {#if phone}
        <text x={W / 2} y="286" text-anchor="middle" class="tag">{t('MAP · NEXT: IMAGE → NUMBERS · 5 STEPS', '地图 · 下一步：图片 → 数字 · 5 步')}</text>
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
      {:else if step === 1}
      <text x={W / 2} y={phone ? 24 : 25} text-anchor="middle" class="boxtitle">{phone
        ? t('PACKED ROWS', '打包行')
        : t('PHI-4 · CONVERT LOGICAL ROWS TO PACKED ROWS', 'PHI-4 · 把逻辑行换成打包行')}</text>
      <text x={W / 2} y={phone ? 40 : 47} text-anchor="middle" class="tag">{phone
        ? t('constructed [8,4] · pack_factor=2', '构造 [8,4] · pack_factor=2')
        : t('constructed gate[4,4] + up[4,4] → prejoined gate_up[8,4] · pack_factor=2', '构造 gate[4,4] + up[4,4] → 预拼接 gate_up[8,4] · pack_factor=2')}</text>
      <text x={W / 2} y={phone ? 56 : 66} text-anchor="middle" class="tag">{phone
        ? t('red = wrong old · blue = new · QuantState = metadata', '红色 = 旧错 · 蓝色 = 新记录 · QuantState = 元数据')
        : t('red = wrong old slice · blue = record being added · one QuantState covers the whole [8,4] tensor', '红色 = 旧规则切错 · 蓝色 = 正在新增的记录 · 一份 QuantState 对应整个 [8,4] 张量')}</text>
      <text x={W / 2} y={phone ? 70 : 88} text-anchor="middle" class="legend">{#if phase < FINAL_PHASE}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>

      <g data-mech="gateup-input" data-record="gateup-input" data-at="0" data-state={stateAt(0)}
        data-values={`shape=${GATE_UP.shape.join(',')};outputSizes=${GATE_UP.outputSizes.join(',')};inputSize=${GATE_UP.inputSize};logicalValues=${GATE_UP.logicalValues};packFactor=${GATE_UP.packFactor};constructed=true`}
        class:current-field={currentAt(0)}>
        {#if !phone}<rect x="20" y="104" width="680" height="76" rx="10" fill="var(--bg)" stroke={currentAt(0) || currentAt(1) ? 'var(--accent)' : 'var(--line)'} />{/if}
        <text x={phone ? W / 2 : 30} y={phone ? 88 : 122} text-anchor={phone ? 'middle' : 'start'} class={phone ? 'tag strong' : 'slab strong small'}>{t('CHECKPOINT · ONE PREJOINED gate_up TENSOR', 'CHECKPOINT · 一个预拼接 gate_up 张量')}</text>
        <text x={phone ? W / 2 : 30} y={phone ? 102 : 144} text-anchor={phone ? 'middle' : 'start'} class={phone ? 'tag' : 'mono'}>{GATE_UP.logicalValues} {t('logical values', '个逻辑值')} ÷ {GATE_UP.packFactor} = {GATE_UP.packedRows} {t('packed uint8 rows', '个打包 uint8 行')}</text>
        {#if !phone}<text x="690" y="144" text-anchor="end" class="mono">qweight [{GATE_UP.packedRows},1]</text>{/if}
      </g>
      <g data-mech="gateup-state" data-record="gateup-state" data-at="1" data-state={stateAt(1)}
        data-values={valuesAt(1, `quantStateCount=${GATE_UP.quantStateCount};shape=${GATE_UP.shape.join(',')};packedRows=${GATE_UP.packedRows};bnbShardOffsets=${GATE_UP.bnbShardOffsets.join(',')}`)}
        class:current-field={currentAt(1)}>
        {#if phase >= 1}
          <text x={phone ? W / 2 : 30} y={phone ? 116 : 164} text-anchor={phone ? 'middle' : 'start'} class={phone ? 'tag strong' : 'mono strong'} transition:fade={{ duration: motion(300) }}>
            {phone
              ? t(`one state [8,4] · 8×4÷2=${GATE_UP.packedRows} rows · offsets [${GATE_UP.bnbShardOffsets.join(',')}]`, `一份状态 [8,4] · 8×4÷2=${GATE_UP.packedRows} 行 · offset [${GATE_UP.bnbShardOffsets.join(',')}]`)
              : t('one QuantState [8,4]', '一份 QuantState [8,4]') + ` · num_elements=[8×4÷2=${GATE_UP.packedRows}] · bnb_shard_offsets=[${GATE_UP.bnbShardOffsets.join(',')}]`}
          </text>
        {:else if !phone}
          <text x="30" y="164" class="tag">{t('QuantState offsets: pending', 'QuantState offset：等待')}</text>
        {/if}
      </g>

      {#if !phone}<rect x="20" y="192" width="680" height="98" rx="10" fill="var(--bg)" stroke={currentAt(2) || currentAt(3) ? 'var(--accent)' : 'var(--line)'} />{/if}
      <text x={phone ? W / 2 : 30} y={phone ? 136 : 212} text-anchor={phone ? 'middle' : 'start'} class={phone ? 'tag strong' : 'slab strong small'}>{phone
        ? t('BEFORE #4982 · OLD RULE · source replay', '#4982 前 · 旧规则 · 源码重放')
        : t('BEFORE #4982 · LOGICAL ROWS USED AS PACKED ROWS · source replay', '#4982 前 · 把逻辑行当打包行 · 源码重放')}</text>
      {#each packedCells as index}
        <rect data-packed-row={index} x={cellX(index)} y={phone ? 144 : 224} width={phone ? 15 : 24} height={phone ? 18 : 24} fill="var(--bg)" stroke="var(--line)" />
        <text x={cellX(index) + (phone ? 7.5 : 12)} y={phone ? 157 : 241} text-anchor="middle" class="tag">{index}</text>
      {/each}
      <g data-mech="old-gate" data-record="old-gate" data-at="2" data-state={stateAt(2)}
        data-values={valuesAt(2, `rule=logical-as-packed;call=1;sourceOwner=gate;sourceStart=${GATE_UP.oldSlices[0].packedOffset};sourceSize=${GATE_UP.oldSlices[0].packedSize};destinationStart=0;destinationSize=4`)}
        class:current-field={currentAt(2)} class="old-record">
        {#if phase >= 2}
          <rect x={spanX(GATE_UP.oldSlices[0].packedOffset)} y={phone ? 142 : 222} width={spanWidth(GATE_UP.oldSlices[0].packedSize)} height={phone ? 22 : 28} fill="none" stroke="var(--eos)" stroke-width="2" />
          <text x={phone ? W / 2 : 170} y={phone ? 176 : 266} text-anchor={phone ? 'middle' : 'start'} class="tag" fill="var(--eos)">{t('call 1: source gate[0:4] → qweight[0:4]', '第 1 次：来源 gate[0:4] → qweight[0:4]')}</text>
        {/if}
      </g>
      <g data-mech="old-up" data-record="old-up" data-at="3" data-state={stateAt(3)}
        data-values={valuesAt(3, `rule=logical-as-packed;call=2;sourceOwner=gate;sourceStart=${GATE_UP.oldSlices[1].packedOffset};sourceSize=${GATE_UP.oldSlices[1].packedSize};destinationOwner=up;destinationStart=4;destinationSize=4;finalGate=qweight[0:8];finalUp=EMPTY;emptyRows=8`)}
        class:current-field={currentAt(3)} class="old-record">
        {#if phase >= 3}
          <rect x={spanX(GATE_UP.oldSlices[1].packedOffset)} y={phone ? 142 : 222} width={spanWidth(GATE_UP.oldSlices[1].packedSize)} height={phone ? 22 : 28} fill="none" stroke="var(--eos)" stroke-width="2" />
          <text x={phone ? W / 2 : 170} y={phone ? 190 : 282} text-anchor={phone ? 'middle' : 'start'} class="tag" fill="var(--eos)">{t('call 2: source gate[4:8] → qweight[4:8] · up[8:16] EMPTY ✗', '第 2 次：来源 gate[4:8] → qweight[4:8] · up[8:16] EMPTY ✗')}</text>
        {:else if !phone}
          <text x="170" y="282" class="tag">{t('old up destination: pending', '旧 up 目标：等待')}</text>
        {/if}
      </g>

      {#if !phone}<rect x="20" y="302" width="680" height="112" rx="10" fill="var(--bg)" stroke={currentAt(4) || currentAt(5) || currentAt(6) ? 'var(--accent)' : 'var(--line)'} />{/if}
      <text x={phone ? W / 2 : 30} y={phone ? 204 : 322} text-anchor={phone ? 'middle' : 'start'} class={phone ? 'tag strong' : 'slab strong small'}>{phone && phase >= 4
        ? ''
        : t('CURRENT · CONVERT TO PACKED-ROW COORDINATES', '当前规则 · 换算成打包行坐标')}</text>
      <g data-mech="pack-scale" data-record="pack-scale" data-at="4" data-state={stateAt(4)}
        data-values={valuesAt(4, `quantizedTotal=${GATE_UP.packedRows};logicalTotal=${GATE_UP.outputSize};packedRowsPerLogicalRow=${GATE_UP.packedRowsPerLogicalRow}`)}
        class:current-field={currentAt(4)}>
        {#if phase >= 4}
          <text x={phone ? W / 2 : 690} y={phone ? 204 : 322} text-anchor={phone ? 'middle' : 'end'} class="tag strong" transition:fade={{ duration: motion(300) }}>{phone
            ? t(`CURRENT · ${GATE_UP.packedRows} packed ÷ ${GATE_UP.outputSize} logical = ${GATE_UP.packedRowsPerLogicalRow}`, `当前规则 · ${GATE_UP.packedRows} 打包行 ÷ ${GATE_UP.outputSize} 逻辑行 = ${GATE_UP.packedRowsPerLogicalRow}`)
            : `${GATE_UP.packedRows} packed rows ÷ ${GATE_UP.outputSize} logical rows = ${GATE_UP.packedRowsPerLogicalRow}`}</text>
        {/if}
      </g>
      {#each packedCells as index}
        <rect data-packed-row={index} x={cellX(index)} y={phone ? 212 : 334} width={phone ? 15 : 24} height={phone ? 18 : 24} fill="var(--bg)" stroke="var(--line)" />
        <text x={cellX(index) + (phone ? 7.5 : 12)} y={phone ? 225 : 351} text-anchor="middle" class="tag">{index}</text>
      {/each}
      <g data-mech="new-gate" data-record="new-gate" data-at="5" data-state={stateAt(5)}
        data-values={valuesAt(5, `gateStart=${GATE_UP.slices[0].packedOffset};gateSize=${GATE_UP.slices[0].packedSize};logicalOffset=${GATE_UP.slices[0].logicalOffset};logicalSize=${GATE_UP.slices[0].logicalSize};packedOffset=${GATE_UP.slices[0].packedOffset};packedSize=${GATE_UP.slices[0].packedSize}`)}
        class:current-field={currentAt(5)}>
        {#if phase >= 5}
          <rect x={spanX(GATE_UP.slices[0].packedOffset)} y={phone ? 210 : 332} width={spanWidth(GATE_UP.slices[0].packedSize)} height={phone ? 22 : 28} fill="none" stroke="var(--accent)" stroke-width="2" />
          <text x={phone ? W / 2 : 170} y={phone ? 242 : 378} text-anchor={phone ? 'middle' : 'start'} class="tag strong" transition:fade={{ duration: motion(300) }}>gate: {GATE_UP.slices[0].logicalOffset}×{GATE_UP.packedRowsPerLogicalRow}={GATE_UP.slices[0].packedOffset}, {GATE_UP.slices[0].logicalSize}×{GATE_UP.packedRowsPerLogicalRow}={GATE_UP.slices[0].packedSize} → [0:8]</text>
        {:else if !phone}
          <text x="170" y="378" class="tag">{t('current gate: pending', '当前 gate：等待')}</text>
        {/if}
      </g>
      <g data-mech="new-up" data-record="new-up" data-at="6" data-state={stateAt(6)}
        data-values={valuesAt(6, `upStart=${GATE_UP.slices[1].packedOffset};upSize=${GATE_UP.slices[1].packedSize};logicalOffset=${GATE_UP.slices[1].logicalOffset};logicalSize=${GATE_UP.slices[1].logicalSize};packedOffset=${GATE_UP.slices[1].packedOffset};packedSize=${GATE_UP.slices[1].packedSize}`)}
        class:current-field={currentAt(6)}>
        {#if phase >= 6}
          <rect x={spanX(GATE_UP.slices[1].packedOffset)} y={phone ? 210 : 332} width={spanWidth(GATE_UP.slices[1].packedSize)} height={phone ? 22 : 28} fill="none" stroke="var(--accent)" stroke-width="2" />
          <text x={phone ? W / 2 : 170} y={phone ? 256 : 400} text-anchor={phone ? 'middle' : 'start'} class="tag strong" transition:fade={{ duration: motion(300) }}>up: {GATE_UP.slices[1].logicalOffset}×{GATE_UP.packedRowsPerLogicalRow}={GATE_UP.slices[1].packedOffset}, {GATE_UP.slices[1].logicalSize}×{GATE_UP.packedRowsPerLogicalRow}={GATE_UP.slices[1].packedSize} → [8:16]</text>
        {:else if !phone}
          <text x="170" y="400" class="tag">{t('current up: pending', '当前 up：等待')}</text>
        {/if}
      </g>

      <g data-mech="gateup-apply" data-record="gateup-apply" data-at="7" data-state={stateAt(7)}
        data-values={valuesAt(7, `quantStates=${GATE_UP.quantStateCount};slice=qweight[0:${GATE_UP.packedRows}];matmulCount=1;shape0=${GATE_UP.outputSize};outputColumns=0:${GATE_UP.outputSize};consumer=SiluAndMul;downstream=down_proj`)}
        class:current-field={currentAt(7)}>
        {#if !phone}<rect x="20" y="424" width="680" height="50" rx="10" fill="var(--bg)" stroke="var(--line)" />{/if}
        {#if phase >= 7}
          <g transition:fade={{ duration: motion(300) }}>
            {#if phone}
              <text x={W / 2} y="272" text-anchor="middle" class="tag strong"><tspan fill="var(--accent)" data-summary-marker="gateup-apply">■ </tspan>{t(`qweight[0:${GATE_UP.packedRows}] → out[:,0:${GATE_UP.outputSize}] → SiluAndMul → down_proj`, `qweight[0:${GATE_UP.packedRows}] → out[:,0:${GATE_UP.outputSize}] → SiluAndMul → down_proj`)}</text>
            {:else}
              <text x={W / 2} y="442" text-anchor="middle" class="mono strong"><tspan fill="var(--accent)" data-summary-marker="gateup-apply">■ </tspan>{t(`one QuantState → qweight[0:${GATE_UP.packedRows}] → one matmul → out[:,0:${GATE_UP.outputSize}]`, `一份 QuantState → qweight[0:${GATE_UP.packedRows}] → 一次矩阵乘法 → out[:,0:${GATE_UP.outputSize}]`)}</text>
              <text x={W / 2} y="460" text-anchor="middle" class="tag">{t(`QuantState.shape[0]=${GATE_UP.outputSize} sets the width · out → SiluAndMul → down_proj`, `QuantState.shape[0]=${GATE_UP.outputSize} 决定宽度 · 输出 → SiluAndMul → down_proj`)}</text>
            {/if}
          </g>
        {:else if !phone}
          <text x={W / 2} y="449" text-anchor="middle" class="tag">{t('apply: pending', '执行：等待')}</text>
        {/if}
      </g>

      {#if !phone}<text x={W / 2} y="486" text-anchor="middle" class="boxtitle">{t('FIVE-STEP MAP · NEXT: NEW GEMMA-3 IMAGE EXAMPLE', '五步地图 · 下一步：新的 GEMMA-3 图片例子')}</text>{/if}
      {#if phone}
        <text x={W / 2} y="286" text-anchor="middle" class="tag">{t('MAP · NEXT: GEMMA-3 · NEW IMAGE EXAMPLE', '地图 · 下一步：GEMMA-3 新图片例子')}</text>
      {:else}
        {#each ROADMAP as entry, i}
          {@const column = i % 3}
          {@const row = Math.floor(i / 3)}
          <g data-record={`roadmap-${i + 1}`} data-state={i < steps.length ? 'implemented' : 'planned'} data-values={`step=${i + 1};status=${i < steps.length ? 'implemented' : 'planned'}`}>
            <text x={45 + column * 230} y={500 + row * 14} class="tag">{`${t(entry.en, entry.zh)}${i >= steps.length ? t(' · planned', ' · 待做') : ''}`}</text>
          </g>
        {/each}
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone
        ? t('constructed source replay · no GPU ran', '构造的源码重放 · 未运行 GPU')
        : t('PR #4982 + pinned SGLang source · constructed source replay · no model, checkpoint, kernel or GPU ran', 'PR #4982 和固定 SGLang 源码 · 构造的源码重放 · 未运行模型、checkpoint、kernel 或 GPU')}</text>
      {:else if step === 2}
      <text x={W / 2} y={phone ? 24 : 25} text-anchor="middle" class="boxtitle">{phone
        ? t('NEW · GEMMA-3', '新例 · GEMMA-3')
        : t('NEW EXAMPLE · GEMMA-3 · LOAD THE VISION TOWER', '新例子 · GEMMA-3 · 装入 VISION TOWER')}</text>
      {#if !phone}<text x={W / 2} y="47" text-anchor="middle" class="tag">{t('vision tower = an image encoder that turns raw pixels into number lists · SigLIP = Gemma-3’s tower', 'vision tower = 把原始像素变成数字列表的图片编码器 · SigLIP = Gemma-3 的 tower')}</text>{/if}
      <text x={W / 2} y={phone ? 56 : 66} text-anchor="middle" class="tag"><tspan fill="var(--gen)">■ </tspan>{t('source inputs', '来源输入')} · <tspan fill="var(--accent)">■ </tspan>{t(phone ? 'new records' : 'record being added', phone ? '新记录' : '正在新增的记录')} · BF16 = {t(phone ? 'ordinary' : 'ordinary-precision weights', phone ? '普通精度' : '普通精度权重')}</text>
      <text x={W / 2} y={phone ? 70 : 88} text-anchor="middle" class="legend">{#if phase < FINAL_PHASE}<tspan fill="var(--accent)">■ </tspan>{/if}{actionText}</text>

      {#if !phone}
        <rect x="20" y="104" width="330" height="100" rx="10" fill="var(--bg)" stroke={currentAt(0) ? 'var(--accent)' : 'var(--line)'} />
        <rect x="360" y="104" width="340" height="100" rx="10" fill="var(--bg)" stroke={currentAt(1) ? 'var(--accent)' : 'var(--line)'} />
        <rect x="20" y="216" width="330" height="116" rx="10" fill="var(--bg)" stroke={currentAt(2) || currentAt(3) ? 'var(--accent)' : 'var(--line)'} />
        <rect x="360" y="216" width="340" height="116" rx="10" fill="var(--bg)" stroke={currentAt(4) || currentAt(5) ? 'var(--accent)' : 'var(--line)'} />
        <rect x="20" y="342" width="680" height="68" rx="10" fill="var(--bg)" stroke={currentAt(6) ? 'var(--accent)' : 'var(--line)'} />
      {/if}

      <g data-mech="gemma-checkpoint" data-record="gemma-checkpoint" data-at="0" data-state={stateAt(0)}
        data-values={`checkpoint=${GEMMA.checkpoint};revision=${GEMMA.revision};source=${GEMMA.outProjSource};shape=${GEMMA.weightShape.join(',')};dtype=${GEMMA.dtype};constructed=false`}
        class:current-field={currentAt(0)} class="checkpoint-record">
        {#if phone}
          <text x={W / 2} y="88" text-anchor="middle" class="tag strong">{t('PUBLIC GEMMA-3', '公开 GEMMA-3')} · BF16 [{GEMMA.weightShape.join(',')}]</text>
          <text x={W / 2} y="102" text-anchor="middle" class="tag">{GEMMA.checkpoint}@{GEMMA.revision.slice(0,8)}</text>
          <text x={W / 2} y="116" text-anchor="middle" class="tag">…layers.0.self_attn.out_proj.weight</text>
        {:else}
          <text x="30" y="122" class="slab strong small">{t('PUBLIC DYNAMIC CHECKPOINT', '公开的动态 CHECKPOINT')}</text>
          <text x="30" y="138" class="tag">{GEMMA.checkpoint}</text>
          <text x="30" y="156" class="mono">vision_tower.vision_model.encoder.layers.0</text>
          <text x="30" y="172" class="mono">.self_attn.out_proj.weight</text>
          <text x="30" y="190" class="tag strong">{GEMMA.dtype} [{GEMMA.weightShape.join(',')}] · revision {GEMMA.revision.slice(0,8)}…</text>
        {/if}
      </g>

      <g data-mech="gemma-tower" data-record="gemma-tower" data-at="1" data-state={stateAt(1)}
        data-values={valuesAt(1, `tower=${GEMMA.towerClass};quantConfigForwarded=true;prefix=vision_tower;config=vision_config`)}
        class:current-field={currentAt(1)}>
        {#if phone}
          <text data-tower-construction x={W / 2} y="40" text-anchor="middle" class="tag">{phase >= 1
            ? t('SigLIP tower ← quant_config · image encoder', 'SigLIP tower ← quant_config · 图片编码器')
            : t('vision tower = image encoder', 'vision tower = 图片编码器')}</text>
        {:else if phase >= 1}
            <g transition:fade={{ duration: motion(300) }}>
              <text x="370" y="122" class="slab strong small">{t('MODEL CONSTRUCTS NATIVE SIGLIP', '模型构建原生 SIGLIP')}</text>
              <text x="370" y="142" class="mono strong">{GEMMA.towerClass}</text>
              <text x="370" y="160" class="mono">config.vision_config + quant_config</text>
              <text x="370" y="178" class="mono">prefix="vision_tower"</text>
              <text x="370" y="196" class="tag">{t('the same quantization choices reach the tower', '同一套量化选择传入 tower')}</text>
            </g>
        {/if}
      </g>

      <g data-mech="gemma-skip-list" data-record="gemma-skip-list" data-at="2" data-state={stateAt(2)}
        data-values={valuesAt(2, `layers=0…26;visionLayers=${GEMMA.visionLayers};selfAttnSkipPrefixes=${GEMMA.selfAttnSkipPrefixes};mlpSkipPrefixes=${GEMMA.mlpSkipPrefixes};visionSkipPrefixes=${GEMMA.visionSkipPrefixes};blanketTowerSkip=false`)}
        class:current-field={currentAt(2)}>
        {#if phase >= 2}
          {#if phone}
            <text x={W / 2} y="130" text-anchor="middle" class="tag" transition:fade={{ duration: motion(300) }}>layers 0…26 = {GEMMA.visionLayers} · {t('two block prefixes each', '每层两个模块 prefix')}</text>
            <text x={W / 2} y="142" text-anchor="middle" class="tag strong" transition:fade={{ duration: motion(300) }}>{GEMMA.selfAttnSkipPrefixes} self_attn + {GEMMA.mlpSkipPrefixes} MLP = {GEMMA.visionSkipPrefixes} {t('skips', '个跳过项')}</text>
          {:else}
            <g transition:fade={{ duration: motion(300) }}>
              <text x="30" y="234" class="slab strong small">{t('DYNAMIC CONFIG · TWO SKIPS PER VISION LAYER', '动态配置 · 每个 VISION 层两个跳过项')}</text>
              <text x="30" y="252" class="tag">layers 0…26 = {GEMMA.visionLayers} {t('layers · not one blanket tower skip', '层 · 不是一个覆盖整个 tower 的跳过项')}</text>
              <text x="30" y="270" class="mono strong">{GEMMA.selfAttnSkipPrefixes} self_attn + {GEMMA.mlpSkipPrefixes} MLP = {GEMMA.visionSkipPrefixes} {t('skip prefixes', '个 skip prefix')}</text>
              <text x="30" y="288" class="tag">{t('self_attn = the attention block inside one vision layer', 'self_attn = 一个 vision 层里的 attention 模块')}</text>
            </g>
          {/if}
        {/if}
      </g>

      <g data-mech="gemma-skip-route" data-record="gemma-skip-route" data-at="3" data-state={stateAt(3)}
        data-values={valuesAt(3, `modelPrefix=${GEMMA.attentionPrefix};matchedSkipPrefix=${GEMMA.attentionPrefix};method=${GEMMA.quantMethod};covers=qkv_proj,proj,fc1,fc2;precision=BF16`)}
        class:current-field={currentAt(3)}>
        {#if phase >= 3}
          {#if phone}
            <text x={W / 2} y="154" text-anchor="middle" class="tag strong" transition:fade={{ duration: motion(300) }}>self_attn → {GEMMA.quantMethod} · {t('keep BF16', '保留 BF16')}</text>
          {:else}
            <g transition:fade={{ duration: motion(300) }}>
              <text x="30" y="306" class="tag">…layers.0.self_attn {t('matches the model prefix', '匹配模型里的 prefix')}</text>
              <text x="30" y="324" class="tag strong">→ {GEMMA.quantMethod} → {t('ordinary BF16 slots', '普通 BF16 槽')}</text>
            </g>
          {/if}
        {/if}
      </g>

      <g data-mech="gemma-qkv-map" data-record="gemma-qkv-map" data-at="4" data-state={stateAt(4)}
        data-values={valuesAt(4, `sources=q_proj,k_proj,v_proj;sourceShape=${GEMMA.weightShape.join(',')};shardIds=q,k,v;destination=qkv_proj;destinationShape=${GEMMA.qkvShape.join(',')};rowArithmetic=3×1152=3456;motion=three-existing-cards-join`)}
        class:current-field={currentAt(4)}>
        {#if !phone}<text x="370" y="234" class="slab strong small">{t('LOADER · CHECKPOINT NAMES → MODEL SLOTS', '加载器 · CHECKPOINT 名称 → 模型槽')}</text>{/if}
        {#each qkvNames as name, i}
          <g data-qkv-part={name} class="qkv-source" transform={`translate(${phase >= 4 ? qkvAfter(i) - qkvBefore(i) : 0} 0)`} style:transition={`transform ${motion(300)}ms`}>
            <rect x={qkvBefore(i)} y={phone ? 164 : 246} width={phone ? 50 : 60} height={phone ? 14 : 24} rx="4" fill="var(--bg)" />
            <text x={qkvBefore(i) + (phone ? 25 : 30)} y={phone ? 175 : 263} text-anchor="middle" class="tag">{name}</text>
          </g>
        {/each}
        {#if phase >= 4}
          <rect x={phone ? 72 : 472} y={phone ? 158 : 240} width={phone ? 148 : 196} height={phone ? 26 : 36} rx="6" fill="none" stroke="var(--accent)" stroke-width="2" />
          {#if phone}
            <text x={W / 2} y="190" text-anchor="middle" class="tag strong" transition:fade={{ duration: motion(300) }}>3×1152=3456 → qkv_proj [{GEMMA.qkvShape.join(',')}]</text>
          {:else}
            <g transition:fade={{ duration: motion(300) }}>
              <text x="370" y="284" class="tag">{t('each', '各一份')} BF16 [{GEMMA.weightShape.join(',')}] · 3 × {GEMMA.weightShape[0]} = {GEMMA.qkvShape[0]} {t('rows', '行')}</text>
              <text x="370" y="298" class="mono strong">{t('joined slot', '合并槽')} → qkv_proj [{GEMMA.qkvShape.join(',')}] · shards q, k, v</text>
            </g>
          {/if}
        {/if}
      </g>

      <g data-mech="gemma-out-map" data-record="gemma-out-map" data-at="5" data-state={stateAt(5)}
        data-values={valuesAt(5, `source=${GEMMA.outProjSource};destination=${GEMMA.projDestination};shape=${GEMMA.weightShape.join(',')};dtype=${GEMMA.dtype};lookup=params_dict;loader=default_weight_loader;consumer=VisionAttention.proj;motion=same-name-object-changes`)}
        class:current-field={currentAt(5)}>
        {#if phone}
          <text data-rename-weight x={W / 2} y="202" text-anchor="middle" class="tag strong">{phase >= 5 ? 'name = proj' : 'name = out_proj'}</text>
          {#if phase >= 5}<text x={W / 2} y="214" text-anchor="middle" class="tag" transition:fade={{ duration: motion(300) }}>params_dict → default_weight_loader</text>{/if}
        {:else}
          <text x="370" y="314" class="tag">name =</text>
          <text data-rename-weight x={phase >= 5 ? 480 : 410} y="314" class="mono strong">{phase >= 5 ? 'proj.weight' : 'out_proj.weight'}</text>
          <text x="590" y="314" class="tag">BF16 [{GEMMA.weightShape.join(',')}]</text>
          {#if phase >= 5}<text x="370" y="328" class="tag" transition:fade={{ duration: motion(300) }}>params_dict → default_weight_loader → VisionAttention.proj</text>{/if}
        {/if}
      </g>

      <g data-mech="gemma-forward" data-record="gemma-forward" data-at="6" data-state={stateAt(6)}
        data-values={valuesAt(6, 'input=raw pixels;tower=SigLIP;motion=one-pixel-moves')}
        class:current-field={currentAt(6)}>
        {#if phone}
          <rect data-pixel-token x={phase >= 6 ? 160 : 20} y="212" width="6" height="6" rx="2" fill="var(--gen)" style:transition={`x ${motion(300)}ms`} />
          <text x={W / 2} y="226" text-anchor="middle" class="tag">{t('raw pixels', '原始像素')} → SigLIP</text>
        {:else}
          <rect data-pixel-token x={phase >= 6 ? 166 : 36} y="346" width="8" height="8" rx="2" fill="var(--gen)" style:transition={`x ${motion(300)}ms`} />
          <text x="36" y="364" class="slab strong small">{t('RAW PIXELS', '原始像素')}</text>
          <text x="36" y="384" class="tag">{t('image input', '图片输入')}</text>
          <text x="136" y="376" class="tag strong">→</text>
          <text x="166" y="364" class="slab strong small">SIGLIP VISION TOWER</text>
          <text x="466" y="376" class="tag strong">→</text>
        {/if}
      </g>

      <g data-mech="gemma-read" data-record="gemma-read" data-at="7" data-state={stateAt(7)}
        data-values={valuesAt(7, `weightsRead=qkv_proj,proj;reader=${GEMMA.consumer};state=READ`)}
        class:current-field={currentAt(7)}>
        <text data-weight-read x={phone ? W / 2 : 166} y={phone ? 238 : 384} text-anchor={phone ? 'middle' : 'start'} class="tag">{phase >= 7 ? 'VisionAttention: READ qkv_proj + proj' : 'VisionAttention: waiting'}</text>
      </g>

      <g data-mech="gemma-features" data-record="gemma-features" data-at="8" data-state={stateAt(8)}
        data-values={valuesAt(8, 'producer=SigLIP;output=image features;laterModules=not-expanded')}
        class:current-field={currentAt(8)}>
        {#if phase >= 8}
          {#if phone}
            <text data-feature-state x={W / 2} y="250" text-anchor="middle" class="tag strong" transition:fade={{ duration: motion(300) }}><tspan fill="var(--accent)" data-summary-marker="gemma-features">■ </tspan>SigLIP → {t('image features', '图片特征')}</text>
          {:else}
            <g transition:fade={{ duration: motion(300) }}>
              <text data-feature-state x="496" y="364" class="slab strong small"><tspan fill="var(--accent)" data-summary-marker="gemma-features">■ </tspan>{t('IMAGE FEATURES', '图片特征')}</text>
              <text x="496" y="384" class="tag">{t('number lists produced from the image', '从图片产出的数字列表')}</text>
            </g>
          {/if}
        {/if}
      </g>
      <text x={W / 2} y={phone ? 274 : 426} text-anchor="middle" class="tag">{phone
        ? t('Step 4: what do the speed rows show?', '第 4 步：速度数据说明什么？')
        : t('What do the article’s speed rows show, without assuming an image workload?', '不假定图片负载时，文章的速度数据说明什么？')}</text>

      {#if !phone}<text x={W / 2} y="490" text-anchor="middle" class="boxtitle">{t('FIVE-STEP MAP · NEXT: SPEED EVIDENCE', '五步地图 · 下一步：速度证据')}</text>{/if}
      {#if phone}
        <text x={W / 2} y="286" text-anchor="middle" class="tag">{t('MAP · NEXT: SPEED EVIDENCE · no image claim', '地图 · 下一步：速度证据 · 不假定图片负载')}</text>
      {:else}
        {#each ROADMAP as entry, i}
          {@const column = i % 3}
          {@const row = Math.floor(i / 3)}
          <g data-record={`roadmap-${i + 1}`} data-state={i < steps.length ? 'implemented' : 'planned'} data-values={`step=${i + 1};status=${i < steps.length ? 'implemented' : 'planned'}`}>
            <text x={45 + column * 230} y={504 + row * 12} class="tag">{`${t(entry.en, entry.zh)}${i >= steps.length ? t(' · planned', ' · 待做') : ''}`}</text>
          </g>
        {/each}
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone
        ? t('public metadata + pinned source · no GPU ran', '公开元数据和固定源码 · 未运行 GPU')
        : t('PR #5339 + pinned checkpoint metadata and SGLang source · no model, checkpoint, kernel or GPU ran', 'PR #5339、固定 checkpoint 元数据和 SGLang 源码 · 未运行模型、checkpoint、kernel 或 GPU')}</text>
      {:else if step === 3}
      <g data-mech="speed-source" data-record="speed-source" data-at="0" data-state={stateAt(0)}
        data-values="columns=latencyMs,decodeThroughput,overallThroughput;source=Awesome-unsloth.md-67-87;runConfiguration=not-reported;sampleCounts=not-reported"
        class="speed-record" class:current-field={currentAt(0)}>
        <text x={W / 2} y={phone ? 18 : 25} text-anchor="middle" class="boxtitle">{phone
          ? t('SPEED EVIDENCE', '速度证据')
          : t('ARTICLE TABLE · DECODE AND OVERALL SPEED', '文章表格 · DECODE 与整体速度')}</text>
        <text x={W / 2} y={phone ? 32 : 47} text-anchor="middle" class="tag">{phone
          ? t('latency = ms per generated token', '延迟 = 每个生成 token 的 ms')
          : t('decode = generating tokens one by one · latency = ms per generated token', 'decode = 逐个生成 token · 延迟 = 每个生成 token 的 ms')}</text>
        <text x={W / 2} y={phone ? 44 : 64} text-anchor="middle" class="tag">{phone
          ? t('dec/s = decode token/s · all/s = overall token/s', 'dec/s = decode token/s · all/s = 整体 token/s')
          : t('decode token/s = tokens generated each second · overall token/s = the article’s separate end-to-end column', 'decode token/s = 每秒生成的 token · overall token/s = 文章单独列出的端到端吞吐')}</text>
        <text x={W / 2} y={phone ? 56 : 82} text-anchor="middle" class="tag">{#if phase >= 1}<tspan fill="var(--gen)" data-legend="article">■ </tspan>{t('article values', '文章数值')} · {/if}{#if phase >= 2}<tspan fill="var(--accent)" data-legend="derived">■ </tspan>{t('derived comparisons', '推导的对照')} · {/if}{t('lower latency is better', '延迟越低越好')}</text>
      </g>
      <text x={W / 2} y={phone ? 70 : 100} text-anchor="middle" class="legend">{#if phase < FINAL_PHASE}<tspan fill="var(--fg)" data-action-swatch>■ </tspan>{/if}{actionText}</text>

      {#each SPEED as model, modelIndex}
        {@const x = speedPanelX(modelIndex)}
        <rect data-speed-panel={model.id} {x} y={phone ? 80 : 114} width={phone ? 140 : 330} height={phone ? 164 : 228} rx="10" fill="var(--bg)"
          stroke={currentAt(model.decodeAt) || currentAt(model.deltaAt) || currentAt(model.overallAt) || currentAt(model.overallDeltaAt) ? 'var(--fg)' : 'var(--line)'} />
        <text x={x + (phone ? 5 : 10)} y={phone ? 94 : 132} class={phone ? 'tag strong' : 'slab strong small'}>{model.model.toUpperCase()}</text>
        <text x={speedColumnX(x, 0)} y={phone ? 110 : 156} class="tag">{phone ? t('type', '版本') : t('checkpoint', '版本')}</text>
        <text x={speedColumnX(x, 1)} y={phone ? 110 : 156} class="tag">{phone ? 'ms' : t('latency ms', '延迟 ms')}</text>
        <text x={speedColumnX(x, 2)} y={phone ? 110 : 156} class="tag">{phone ? 'dec/s' : t('decode token/s', 'decode token/s')}</text>
        <text x={speedColumnX(x, 3)} y={phone ? 110 : 156} class="tag">{phone ? 'all/s' : t('overall token/s', '整体 token/s')}</text>
        {#each model.variants as variant, variantIndex}
          <text x={speedColumnX(x, 0)} y={speedRowY(variantIndex)} class="tag">{phone ? t(variant.phone, variant.phoneZh) : t(variant.label, variant.labelZh)}</text>
        {/each}

        <g data-mech={`speed-decode-${model.id}`} data-record={`speed-decode-${model.id}`} data-at={model.decodeAt} data-state={stateAt(model.decodeAt)}
          data-values={valuesAt(model.decodeAt, `model=${model.id};${model.variants.map((variant) => `${variant.id}=${variant.latencyMs}ms,${variant.decodeThroughput}decodeTokenPerSecond`).join(';')}`)}
          class="speed-record" class:current-field={currentAt(model.decodeAt)}>
          {#if phase >= model.decodeAt}
            <g transition:fade={{ duration: motion(300) }}>
              {#each model.variants as variant, variantIndex}
                <text data-speed-decode={`${model.id}-${variant.id}`} x={speedColumnX(x, 1)} y={speedRowY(variantIndex)} class="tag source-value" fill="var(--gen)">{variant.latencyMs.toFixed(2)}</text>
                <text data-speed-decode={`${model.id}-${variant.id}`} x={speedColumnX(x, 2)} y={speedRowY(variantIndex)} class="tag source-value" fill="var(--gen)">{variant.decodeThroughput.toFixed(2)}</text>
              {/each}
            </g>
          {/if}
        </g>

        <g data-mech={`speed-decode-delta-${model.id}`} data-record={`speed-decode-delta-${model.id}`} data-at={model.deltaAt} data-state={stateAt(model.deltaAt)}
          data-values={valuesAt(model.deltaAt, `model=${model.id};dynamicMinusOriginalLatencyMs=${model.latencyDeltaMs};latencyDeltaPercent=${model.latencyDeltaPercent};dynamicMinusOriginalDecode=${model.decodeDelta};dynamicLatencyFromThroughput=${model.dynamicLatencyFromThroughput}`)}
          class="speed-record" class:current-field={currentAt(model.deltaAt)} data-derived-group={model.id}>
          {#if phase >= model.deltaAt}
            <g transition:fade={{ duration: motion(300) }}>
              <text x={x + (phone ? 5 : 10)} y={phone ? 184 : 260} class="tag strong derived-value" fill="var(--accent)">{phone
                ? `Δdyn ${signed(model.latencyDeltaMs)}ms · ${signed(model.decodeDelta)}/s`
                : `dynamic − original: ${signed(model.latencyDeltaMs)} ms · ${signed(model.decodeDelta)} decode token/s`}</text>
              <text x={x + (phone ? 5 : 10)} y={phone ? 198 : 278} class="tag derived-value" fill="var(--accent)">{phone
                ? `${Math.abs(model.latencyDeltaPercent).toFixed(2)}% ${model.latencyDeltaMs < 0 ? t('lower latency', '延迟更低') : t('higher latency', '延迟更高')}`
                : `${Math.abs(model.latencyDeltaPercent).toFixed(2)}% ${model.latencyDeltaMs < 0 ? t('lower latency', '延迟更低') : t('higher latency', '延迟更高')} · 1000 ÷ ${model.variants[2].decodeThroughput.toFixed(2)} ≈ ${model.dynamicLatencyFromThroughput.toFixed(2)} ms`}</text>
              {#if phone}<text x={x + 5} y="212" class="tag derived-value" fill="var(--accent)">1000 ÷ {model.variants[2].decodeThroughput.toFixed(2)} ≈ {model.dynamicLatencyFromThroughput.toFixed(2)} ms</text>{/if}
            </g>
          {/if}
        </g>

        <g data-mech={`speed-overall-${model.id}`} data-record={`speed-overall-${model.id}`} data-at={model.overallAt} data-state={stateAt(model.overallAt)}
          data-values={valuesAt(model.overallAt, `model=${model.id};${model.variants.map((variant) => `${variant.id}=${variant.overallThroughput}overallTokenPerSecond`).join(';')}`)}
          class="speed-record" class:current-field={currentAt(model.overallAt)}>
          {#if phase >= model.overallAt}
            <g transition:fade={{ duration: motion(300) }}>
              {#each model.variants as variant, variantIndex}
                <text data-speed-overall={`${model.id}-${variant.id}`} x={speedColumnX(x, 3)} y={speedRowY(variantIndex)} class="tag source-value" fill="var(--gen)">{variant.overallThroughput}</text>
              {/each}
            </g>
          {/if}
        </g>

        <g data-mech={`speed-overall-delta-${model.id}`} data-record={`speed-overall-delta-${model.id}`} data-at={model.overallDeltaAt} data-state={stateAt(model.overallDeltaAt)}
          data-values={valuesAt(model.overallDeltaAt, `model=${model.id};dynamicMinusOriginalOverall=${model.overallDelta};overallDeltaPercent=${model.overallDeltaPercent}`)}
          class="speed-record" class:current-field={currentAt(model.overallDeltaAt)} data-derived-group={`${model.id}-overall`}>
          {#if phase >= model.overallDeltaAt}
            <text data-overall-delta={model.id} x={x + (phone ? 5 : 10)} y={phone ? 226 : 306} class="tag strong derived-value" fill="var(--accent)" transition:fade={{ duration: motion(300) }}>{phone
              ? `overall ${signed(model.overallDelta, 0)}/s · ${signed(model.overallDeltaPercent)}%`
              : `overall: ${signed(model.overallDelta, 0)} token/s · ${signed(model.overallDeltaPercent)}%`}</text>
          {/if}
        </g>
      {/each}

      <g data-mech="speed-handoff" data-record="speed-handoff" data-at="9" data-state={stateAt(9)}
        data-values={valuesAt(9, 'recap=Phi-decode-faster,Gemma-decode-slower,both-overall-lower;next=public-accuracy-and-measurement-limits;status=ready')}
        class="speed-record" class:current-field={currentAt(9)}>
        {#if phase >= 9}
          <g transition:fade={{ duration: motion(300) }}>
            <text x={phone ? 18 : 160} y={phone ? 252 : 366} class="pt">·</text>
            <text x={phone ? 28 : 170} y={phone ? 252 : 366} class="tag">{phone
              ? t('Phi latency ↓ · Gemma latency ↑ · overall ↓', 'Phi 延迟降 · Gemma 延迟升 · 整体吞吐降')
              : t('Phi-4 decode is faster; Gemma-3 is slower; both overall values fall.', 'Phi-4 decode 变快，Gemma-3 变慢，两者的整体吞吐都下降。')}</text>
            <text x={phone ? 18 : 160} y={phone ? 268 : 390} class="pt handoff-marker" fill="var(--fg)" data-summary-marker="speed-handoff">·</text>
            <text x={phone ? 28 : 170} y={phone ? 268 : 390} class="tag">{phone
              ? t('Step 5 · accuracy + missing details', '第 5 步 · 准确率与未报告信息')
              : t('Step 5 answers: what changed in public accuracy, and what is not reported?', '第 5 步回答：公开准确率怎样变化，哪些信息未报告？')}</text>
          </g>
        {/if}
      </g>

      {#if !phone}<text x={W / 2} y="424" text-anchor="middle" class="boxtitle">{t('FIVE-STEP MAP · NEXT: PUBLIC ACCURACY + LIMITS', '五步地图 · 下一步：公开准确率与边界')}</text>{/if}
      {#if phone}
        <text x={W / 2} y="284" text-anchor="middle" class="tag">{t('MAP · 4 SPEED done · 5 ACCURACY next', '地图 · 第 4 步速度完成 · 下一步准确率')}</text>
      {:else}
        {#each ROADMAP as entry, i}
          {@const column = i % 3}
          {@const row = Math.floor(i / 3)}
          <g data-record={`roadmap-${i + 1}`} data-state={i < steps.length ? 'implemented' : 'planned'} data-values={`step=${i + 1};status=${i < steps.length ? 'implemented' : 'planned'}`}>
            <text x={45 + column * 230} y={450 + row * 16} class="tag">{`${t(entry.en, entry.zh)}${i >= steps.length ? t(' · planned', ' · 待做') : ''}`}</text>
          </g>
        {/each}
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone
        ? t('article · config/samples not reported · no local run', '文章 · 配置和样本未报告 · 未本地运行')
        : t('Awesome unsloth.md:67-87 · article-reported values · workload, hardware, concurrency and sample counts not reported · no local benchmark', 'Awesome unsloth.md:67-87 · 文章报告值 · 负载、硬件、并发和样本数未报告 · 未本地 benchmark')}</text>
      {:else}
      <g data-mech="accuracy-definition" data-record="accuracy-definition" data-at="0" data-state={stateAt(0)}
        data-values="metric=MMLU;kind=public-multiple-choice-test;score=correct answers/total questions;axisMin=0.50;axisMax=0.70;higherIsBetter=true"
        class="accuracy-record" class:current-field={currentAt(0)}>
        <text x={W / 2} y={phone ? 16 : 25} text-anchor="middle" class="boxtitle">{phone
          ? t('PUBLIC MMLU', '公开 MMLU')
          : t('PUBLIC MMLU · ORIGINAL > DYNAMIC > BNB', '公开 MMLU · 未量化 > 动态版 > BNB')}</text>
        <text x={W / 2} y={phone ? 30 : 47} text-anchor="middle" class="tag">{phone
          ? t('MMLU = public multiple-choice test', 'MMLU = 公开选择题测试')
          : t('MMLU = public multiple-choice questions · score = correct answers ÷ total questions · higher is better', 'MMLU = 公开选择题 · 分数 = 答对数 ÷ 总题数 · 越高越好')}</text>
        {#if phone}<text x={W / 2} y="42" text-anchor="middle" class="tag">{t('score = correct ÷ total · higher is better', '分数 = 答对数 ÷ 总题数 · 越高越好')}</text>{/if}
        <text x={W / 2} y={phone ? 58 : 66} text-anchor="middle" class="tag">{#if phase >= 1}<tspan fill="var(--gen)" data-legend="article">■ </tspan>{t('article scores', '文章分数')} · {/if}{#if phase >= 3}<tspan fill="var(--accent)" data-legend="derived">■ </tspan>{t('derived comparisons', '推导的对照')}{/if}</text>
      </g>
      <text x={W / 2} y={phone ? 76 : 88} text-anchor="middle" class="legend">{#if phase < FINAL_PHASE}<tspan fill="var(--fg)" data-action-swatch>■ </tspan>{/if}{actionText}</text>

      {#each ACCURACY as model, modelIndex}
        {@const x = accuracyPanelX(modelIndex)}
        <rect data-accuracy-panel={model.id} {x} y={phone ? 80 : 104} width={phone ? 130 : 330} height={phone ? 156 : 238} rx="10" fill="var(--bg)"
          stroke={currentAt(model.scoreAt) || currentAt(model.originalDeltaAt) || currentAt(model.bnbDeltaAt) ? 'var(--fg)' : 'var(--line)'} />
        <text x={x + (phone ? 5 : 10)} y={phone ? 94 : 122} class={phone ? 'tag strong' : 'slab strong small'}>{model.model.toUpperCase()}</text>
        <text x={x + (phone ? 5 : 10)} y={phone ? 106 : 140} class="tag">{phone
          ? t('0.50–0.70 · dots', '0.50–0.70 · 圆点标位置')
          : t('0.50–0.70 zoom · dots mark score positions on one shared scale', '0.50–0.70 放大尺 · 圆点在同一尺上标出分数位置')}</text>
        {#each model.variants as variant, variantIndex}
          {@const y = accuracyRowY(variantIndex)}
          <text x={x + (phone ? 5 : 10)} {y} class="tag">{phone ? t(variant.phone, variant.phoneZh) : t(variant.label, variant.labelZh)}</text>
          <line x1={x + (phone ? 5 : 10)} x2={x + (phone ? 5 : 10) + accuracyTrackWidth} y1={y + (phone ? 8 : 13)} y2={y + (phone ? 8 : 13)} stroke="var(--line)" stroke-width="2" />
          {#if phase >= model.scoreAt}
            <circle data-accuracy-marker={`${model.id}-${variant.id}`} data-offset={accuracyMarkerOffset(variant.mmlu)} cx={x + (phone ? 5 : 10) + accuracyMarkerOffset(variant.mmlu)} cy={y + (phone ? 8 : 13)} r={phone ? 3 : 4} fill="var(--gen)" />
            <text data-accuracy-score={`${model.id}-${variant.id}`} x={x + (phone ? 120 : 320)} {y} text-anchor="end" class="tag source-value" fill="var(--gen)">{variant.mmlu.toFixed(3)}</text>
          {/if}
        {/each}

        <g data-mech={`accuracy-scores-${model.id}`} data-record={`accuracy-scores-${model.id}`} data-at={model.scoreAt} data-state={stateAt(model.scoreAt)}
          data-values={valuesAt(model.scoreAt, `model=${model.id};${model.variants.map((variant) => `${variant.id}=${variant.mmlu}mmlu`).join(';')};axis=0.50-0.70;markerOffsetFormula=(score-0.50)/0.20*${accuracyTrackWidth}`)}
          class="accuracy-record" class:current-field={currentAt(model.scoreAt)}>
          {#if phase >= model.scoreAt}<text x={x + (phone ? 120 : 320)} y={phone ? 94 : 122} text-anchor="end" class="tag source-value" fill="var(--gen)">{t(phone ? 'article' : 'article scores', phone ? '文章' : '文章分数')}</text>{/if}
        </g>

        <g data-mech={`accuracy-original-delta-${model.id}`} data-record={`accuracy-original-delta-${model.id}`} data-at={model.originalDeltaAt} data-state={stateAt(model.originalDeltaAt)}
          data-values={valuesAt(model.originalDeltaAt, `model=${model.id};dynamic=${model.variants[2].mmlu};original=${model.variants[0].mmlu};dynamicMinusOriginal=${model.dynamicOriginalDelta}`)}
          class="accuracy-record" class:current-field={currentAt(model.originalDeltaAt)} data-derived-group={`${model.id}-original`}>
          {#if phase >= model.originalDeltaAt}
            {#if phone}
              <text x={x + 5} y="190" class="tag derived-value" fill="var(--accent)">{t('dyn − original', '动态 − 原版')}</text>
              <text data-accuracy-delta={`${model.id}-original`} x={x + 5} y="202" class="tag strong derived-value" fill="var(--accent)">{model.variants[2].mmlu.toFixed(3)}−{model.variants[0].mmlu.toFixed(3)}={signed(model.dynamicOriginalDelta, 3)}</text>
            {:else}
              <text data-accuracy-delta={`${model.id}-original`} x={x + 10} y="286" class="tag strong derived-value" fill="var(--accent)">dynamic − original: {model.variants[2].mmlu.toFixed(3)} − {model.variants[0].mmlu.toFixed(3)} = {signed(model.dynamicOriginalDelta, 3)}</text>
            {/if}
          {/if}
        </g>

        <g data-mech={`accuracy-bnb-delta-${model.id}`} data-record={`accuracy-bnb-delta-${model.id}`} data-at={model.bnbDeltaAt} data-state={stateAt(model.bnbDeltaAt)}
          data-values={valuesAt(model.bnbDeltaAt, `model=${model.id};dynamic=${model.variants[2].mmlu};bnb=${model.variants[1].mmlu};dynamicMinusBnb=${model.dynamicBnbDelta}`)}
          class="accuracy-record" class:current-field={currentAt(model.bnbDeltaAt)} data-derived-group={`${model.id}-bnb`}>
          {#if phase >= model.bnbDeltaAt}
            {#if phone}
              <text x={x + 5} y="214" class="tag derived-value" fill="var(--accent)">{t('dyn − BNB', '动态 − BNB')}</text>
              <text data-accuracy-delta={`${model.id}-bnb`} x={x + 5} y="226" class="tag strong derived-value" fill="var(--accent)">{model.variants[2].mmlu.toFixed(3)}−{model.variants[1].mmlu.toFixed(3)}={signed(model.dynamicBnbDelta, 3)}</text>
            {:else}
              <text data-accuracy-delta={`${model.id}-bnb`} x={x + 10} y="314" class="tag strong derived-value" fill="var(--accent)">dynamic − BNB: {model.variants[2].mmlu.toFixed(3)} − {model.variants[1].mmlu.toFixed(3)} = {signed(model.dynamicBnbDelta, 3)}</text>
            {/if}
          {/if}
        </g>
      {/each}

      <g data-mech="accuracy-limits" data-record="accuracy-limits" data-at="7" data-state={stateAt(7)}
        data-values={valuesAt(7, 'testSettings=not-reported;correctTotal=not-reported;repeatedRuns=not-reported;failedMissingAnswerRule=not-reported')}
        class="accuracy-record" class:current-field={currentAt(7)}>
        {#if phase >= 7}
          {#if phase >= 8}<text x={phone ? 18 : 160} y={phone ? 242 : 366} class="pt">·</text>{/if}
          <text x={phone ? 28 : 170} y={phone ? 242 : 366} class="tag">{phone
            ? t('unreported: setup · correct/all · repeats · fail/missing rule', '未报告：设置 · 答对/总题 · 重复 · 失败/缺失计数')
            : t('Not reported: test settings · correct/total · repeated runs · how failed or missing answers are counted', '未报告：测试设置 · 答对数/总题数 · 重复运行 · 失败或缺失答案如何计数')}</text>
        {/if}
      </g>

      <g data-mech="accuracy-recap" data-record="accuracy-recap" data-at="8" data-state={stateAt(8)}
        data-values={valuesAt(8, 'dynamicPhiMemoryGB=3.17;bnbPhiMemoryGB=2.86;originalPhiMemoryGB=7.27;phiDecode=faster;gemmaDecode=slower;bothOverall=lower;mmluOrder=original>dynamic>BNB;chapterSteps=5;compareSeparately=true;nextChapterQuestion=none')}
        class="accuracy-record" class:current-field={currentAt(8)}>
        {#if phase >= 8}
          <text x={phone ? 18 : 160} y={phone ? 257 : 390} class="pt">·</text>
          <text x={phone ? 28 : 170} y={phone ? 257 : 390} class="tag">{phone
            ? t('Phi: 3.17 GB · BNB 2.86 · orig 7.27', 'Phi：3.17 GB · BNB 2.86 · 原版 7.27')
            : t('Memory: dynamic Phi-4 reports 3.17 GB, between BNB 2.86 GB and original 7.27 GB.', '显存：动态 Phi-4 报告 3.17 GB，介于 BNB 的 2.86 GB 和未量化的 7.27 GB 之间。')}</text>
          <text x={phone ? 18 : 160} y={phone ? 272 : 414} class="pt">·</text>
          <text x={phone ? 28 : 170} y={phone ? 272 : 414} class="tag">{phone
            ? t('Phi decode faster · Gemma slower · both overall lower', 'Phi decode 变快 · Gemma 变慢 · 两者整体吞吐下降')
            : t('Speed: Phi-4 decode gets faster, Gemma-3 gets slower, and both overall values fall.', '速度：Phi-4 decode 变快，Gemma-3 变慢，两者的整体吞吐都下降。')}</text>
          <text x={phone ? 18 : 160} y={phone ? 287 : 438} class="pt">·</text>
          <text x={phone ? 28 : 170} y={phone ? 287 : 438} class="tag">{phone
            ? t('MMLU both: orig > dyn > BNB · 5/5 · compare separately', '两者 MMLU：原版 > 动态 > BNB · 5/5 · 分开比较')
            : t('MMLU: original > dynamic > BNB for both · compare memory, speed and accuracy separately.', 'MMLU：两者都是未量化 > 动态版 > BNB · 显存、速度和准确率分开比较。')}</text>
        {/if}
      </g>

      {#if !phone}<text x={W / 2} y="464" text-anchor="middle" class="boxtitle">{t('FIVE-STEP MAP · COMPLETE · CHAPTER CLOSED', '五步地图 · 全部完成 · 本章结束')}</text>{/if}
      {#if !phone}
        {#each ROADMAP as entry, i}
          {@const column = i % 3}
          {@const row = Math.floor(i / 3)}
          <g data-record={`roadmap-${i + 1}`} data-state={i < steps.length ? 'implemented' : 'planned'} data-values={`step=${i + 1};status=${i < steps.length ? 'implemented' : 'planned'}`}>
            <text x={45 + column * 230} y={486 + row * 16} class="tag">{`${t(entry.en, entry.zh)}${i >= steps.length ? t(' · planned', ' · 待做') : ''}`}</text>
          </g>
        {/each}
      {/if}
      <text x={W / 2} y={H - 10} text-anchor="middle" class="footnote">{phone
        ? t('article + MMLU paper · no local evaluation', '文章和 MMLU 论文 · 未本地评测')
        : t('Awesome unsloth.md:67-89 + Hendrycks et al. §§2–4 · article-reported scores · no local MMLU evaluation', 'Awesome unsloth.md:67-89 和 Hendrycks 等 §§2–4 · 文章报告的分数 · 未本地运行 MMLU 评测')}</text>
      {/if}
    </svg>
  </div>
  <StepControls {step} total={steps.length} {caption} {captionZh}
    deep={deep?.en[step]} deepZh={deep?.zh[step]} onchange={(s) => { phase = 0; step = s; }} {prev} {next} />
</figure>

<style>
  .current-field > rect { stroke: var(--accent); }
  .current-field text { fill: var(--accent); }
  .old-record > rect { stroke: var(--eos); }
  .old-record text { fill: var(--eos); }
  .checkpoint-record text { fill: var(--gen); }
  .source-value { fill: var(--gen); }
  .derived-value { fill: var(--accent); }
  .handoff-marker { fill: var(--fg); }
  .speed-record.current-field > rect { stroke: var(--fg); }
  .speed-record.current-field text { fill: var(--fg); }
  .speed-record.current-field text[fill="var(--gen)"] { fill: var(--gen); }
  .speed-record.current-field text[fill="var(--accent)"] { fill: var(--accent); }
  .accuracy-record.current-field > rect { stroke: var(--fg); }
  .accuracy-record.current-field text { fill: var(--fg); }
  .accuracy-record.current-field text[fill="var(--gen)"] { fill: var(--gen); }
  .accuracy-record.current-field text[fill="var(--accent)"] { fill: var(--accent); }
  .qkv-source > rect { stroke: var(--gen); }
  .qkv-source text { fill: var(--gen); }
  @media (max-width: 600px) {
    :global(.controls .buttons > .chapter) { max-width: 132px; }
  }
</style>
