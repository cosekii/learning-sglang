import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const STEP = Number(process.env.STEP || 1);
const BASE = process.env.BASE || 'http://localhost:5126/learning-sglang/ml-sys/ch/53-bitsandbytes-loading/';
const OUT = (process.env.OUT || new URL(`../.bot/out/ml53-step${STEP}-audit/`, import.meta.url).pathname).replace(/\/?$/, '/');
const NEGATIVE = process.env.NEGATIVE === '1';
const TOTAL = 6;
const COUNTER = `0${STEP} / 0${TOTAL}`;
const PAGE = `${BASE}?step=${STEP}`;
mkdirSync(OUT, { recursive: true });
let browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
const EXPECTED = STEP === 1 ? {
  values: ['memoryGB=7.27', 'memoryGB=2.86', 'savedGB=4.41', 'savedPercent=61', 'next=config'],
  en: ['BitsAndBytes', 'PHI-4-MINI-INSTRUCT', 'PHI-4-MINI-INSTRUCT-BNB-4BIT', 'lm_head', '7.27 GB', '2.86 GB', '4.41', '61%', 'Next: choose BNB'],
  zh: ['BitsAndBytes', 'PHI-4-MINI-INSTRUCT', 'PHI-4-MINI-INSTRUCT-BNB-4BIT', 'lm_head', '7.27 GB', '2.86 GB', '4.41', '61%', '下一步：创建权重槽之前先选择 BNB'],
  deep: ['unsloth.md:67-76', '454.375', 'Orange', 'lm_head', 'not a local measurement'],
  deepZh: ['unsloth.md:67-76', '454.375', '橙色', 'lm_head', '不当作本地测量'],
} : STEP === 2 ? {
  values: ['quantMethod=bitsandbytes', 'loadIn4bit=true', 'loadIn8bit=false', 'configClass=BitsAndBytesConfig',
    'method=BitsAndBytesLinearMethod', 'consumer=create_weights', 'branch=else', 'slot=4bit', 'slotState=empty'],
  en: ['quant_method = "bitsandbytes"', 'load_in_4bit = true', 'load_in_8bit = false', 'BitsAndBytesConfig',
    'BitsAndBytesLinearMethod', 'create_weights', 'else', 'empty 4-bit slot'],
  zh: ['quant_method = "bitsandbytes"', 'load_in_4bit = true', 'load_in_8bit = false', 'BitsAndBytesConfig',
    'BitsAndBytesLinearMethod', 'create_weights', 'else', '空的 4-bit 槽'],
  deep: ['config.json:32-50', 'tests only load_in_8bit', 'Config-class selection', 'empty 4-bit slot', 'Not expanded in this deep dive'],
  deepZh: ['config.json:32-50', '只检查 load_in_8bit', 'config 类选择', '空的 4-bit 槽', '不在本步深入展开'],
} : STEP === 3 ? {
  values: ['branch=create_qweight_for_4bit', 'inputSize=8', 'outputSizes=8', 'paramsDtype=bfloat16',
    'paramsBits=16', 'uint8Bits=8', 'quantRatio=2', 'totalSize=64', 'remainder=0', 'shape=32,1',
    'dtype=uint8', 'emptyBytes=32', 'packFactor=2', 'registered=weight', 'next=metadata'],
  en: ['load_in_8bit=false', 'create_qweight_for_4bit', 'params_dtype', '16 bits', 'uint8 = 8 bits',
    'quant_ratio = 16 ÷ 8 = 2', '8 × 8 = 64', '64 % 2 = 0', '64 ÷ 2 = 32', '[32,1]', '32 empty bytes',
    'pack_factor=quant_ratio=2', 'layer.weight', 'down_proj', 'Next: quantization metadata'],
  zh: ['load_in_8bit=false', 'create_qweight_for_4bit', 'params_dtype', '16 bit', 'uint8 = 8 bits',
    'quant_ratio = 16 ÷ 8 = 2', '8 × 8 = 64', '64 % 2 = 0', '64 ÷ 2 = 32', '[32,1]', '32 个空字节',
    'pack_factor=quant_ratio=2', 'layer.weight', 'down_proj', '下一步：量化元数据'],
  deep: ['constructed one-shard down_proj teaching example', '64 % 2 = 0', '32 empty bytes', 'not dimensions or memory measurements',
    'bitsandbytes.py:226-251', 'Not expanded in this deep dive'],
  deepZh: ['构造的单分片 down_proj 教学例', '64 % 2 = 0', '32 个空字节', '不是 Phi-4-mini 的尺寸或显存测量',
    'bitsandbytes.py:226-251', '不在本步深入展开'],
} : STEP === 4 ? {
  values: ['shape=8,8', 'quantType=nf4', 'dtype=bfloat16', 'nestedDtype=float32', 'absmaxCode=127',
    'nestedMapValue=0', 'nestedAbsmax=1', 'nestedOffset=2', 'blockSize=64', 'nestedBlockSize=256',
    'nf4Codes=0,15', 'builder=QuantState.from_dict', 'input=five-metadata', 'producer=model.load_weights',
    'source=.weight', 'destination=qweight', 'before=empty', 'after=packed', 'attached=qweight.bnb_quant_state',
    'container={0:QuantState}', 'entry0=QuantState', 'after=packed-weight-load', 'restoredScale=2', 'nf4Values=-1,1', 'restoredValues=-2,2', 'lookupRows=16',
    'selectedCodes=2-of-64', 'consumer=apply_bnb_4bit', 'downstream=matmul_4bit', 'next=derive-shard-offsets', 'requiredOffsets=missing', 'operation=input-times-restored-weights',
    'quantizerOutput=false'],
  en: ['QuantState', 'qweight.bnb_quant_state = {0: QuantState}', 'NF4', '−1', '+1', '−2', '+2', 'constructed'],
  zh: ['QuantState', 'qweight.bnb_quant_state = {0: QuantState}', 'NF4', '−1', '+1', '−2', '+2', '构造', '元数据'],
  deep: ['synthetic deserialization inputs', '0×1+2=2', 'other 62 codes', 'QuantState.from_dict',
    'only the five metadata entries', 'five serialized metadata entries', 'model.load_weights', 'quant_type="nf4"', 'nested_dtype="float32"',
    'loader.py:2972-3014', 'functional.py:1116-1137', 'not output from quantize_4bit'],
  deepZh: ['反序列化演算构造的输入', '0×1+2=2', '其余 62 个码', 'QuantState.from_dict',
    '只读取五条元数据记录', '五条序列化元数据记录', 'model.load_weights', 'quant_type="nf4"', 'nested_dtype="float32"',
    'loader.py:2972-3014', 'functional.py:1116-1137', '不是 quantize_4bit 的输出'],
} : STEP === 5 ? {
  values: ['shape=8,8', 'packFactor=2', 'qweightShape=32,1', 'quantStates={0:QuantState}',
    'producer=loader', 'packedRows=32', 'bnbShardOffsets=0,32', 'units=uint8-rows',
    'consumer=apply_bnb_4bit', 'slice=qweight[0:32]', 'before=32,1', 'after=1,32', 'transpose=true',
    'quantState=quant_states[0]', 'outputSize=8', 'outputColumns=0:8', 'currentIndex=0->8',
    'workspace=BF16[1,8]', 'distinctSpace=output-columns', 'x=1,2,0,0,0,0,0,0',
    'bfXDtype=bfloat16', 'bias=false', 'operations=restore-logical-weights,multiply-input',
    'producer=matmul_4bit', 'sourcePath=MatMul4Bit', 'gemv=false', 'code00=0', 'code01=15',
    'zeroCode=7', 'otherCodes=62', 'weight00=-2', 'weight01=2', 'otherWeights=0',
    'row0=-2,2,0,0,0,0,0,0', 'formula=x@W.T', 'y0=2', 'otherOutputs=0',
    'output=2,0,0,0,0,0,0,0', 'destination=out[:,0:8]', 'kernelRan=false', 'next=llm_int8_skip_modules'],
  en: ['quant_states[0]', 'out[:,0:8]', 'restore logical weights', 'y0', 'no bias'],
  zh: ['quant_states[0]', 'out[:,0:8]', '还原逻辑权重', 'y0', '无 bias'],
  deep: ['qweight.bnb_quant_state={0: QuantState}', 'quant_states[0]', 'not another stored offset tensor',
    'dequantize_4bit(B) returns', 'MatMul4Bit', 'code 7 maps to zero', 'not output from a model',
    'loader.py:3174-3191', ':398-419', 'Not expanded in this deep dive'],
  deepZh: ['qweight.bnb_quant_state={0: QuantState}', 'quant_states[0]', '不是另一份存下来的 offset 张量',
    'dequantize_4bit(B) 返回', 'MatMul4Bit', 'NF4 码 7 对应 0', '不是模型、checkpoint、量化器、kernel 或 GPU 的输出',
    'loader.py:3174-3191', ':398-419', '不在本步深入展开'],
} : {
  values: ['skipModules=lm_head,multi_modal_projector,merger,modality_projection', 'count=4',
    'ordinaryPrefix=model.layers.0.mlp.down_proj', 'ordinaryComponentMatches=0', 'ordinaryPrefixMatches=0',
    'nearName=model.lm_head_extra', 'nearNameComponentMatches=0', 'nearNamePrefixMatches=0',
    'componentMatches=lm_head', 'prefixMatches=lm_head', 'componentMatches=merger', 'allFourSkipped=true',
    'layer=LinearBase', 'skip=true', 'method=UnquantizedLinearMethod', 'shape=8,8', 'dtype=bfloat16',
    'bytesPerValue=2', 'weightBytes=128', 'packedShape=32,1', 'packedBytes=32', 'sameLogicalPositions=64',
    'registered=layer.weight', 'consumer=later-layer-forward', 'constructed=true', 'scope=slot-only', 'chapterSteps=6', 'complete=true'],
  en: ['llm_int8_skip_modules', 'lm_head_extra', 'model.merger', 'UnquantizedLinearMethod',
    'BF16 [8,8]', '128 B', '6/6'],
  zh: ['llm_int8_skip_modules', 'lm_head_extra', 'model.merger', 'UnquantizedLinearMethod',
    'BF16 [8,8]', '128 B', '6/6'],
  deep: ['model.lm_head_extra', 'cumulative prefixes model and model.merger are not skip names',
    'registers it as layer.weight', 'does not claim which apply backend', 'bitsandbytes.py:156-184', 'unquant.py:1048-1071', '128 B',
    'Not expanded in this deep dive'],
  deepZh: ['model.lm_head_extra', '累计 prefix model 和 model.merger 都不在名单里',
    '并注册为 layer.weight', '不声称部署会选择哪个 apply 后端', 'bitsandbytes.py:156-184', 'unquant.py:1048-1071', '128 B', '不在本步深入展开'],
};

async function waitFor(page, expression, timeout = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(80);
  }
  throw new Error(`Timed out: ${expression}`);
}

const stateExpression = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig?.querySelector('svg');
  if (!fig || !svg) return null;
  const shown = (el) => {
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity < 0.05) return false;
      if (node === svg) break;
    }
    return true;
  };
  const visibleRecordText = (el) => [...el.querySelectorAll('text')].filter(shown).map((node) => node.textContent).join(' ').replace(/\\s+/g, ' ').trim();
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter(shown).map((el) => {
    const r = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    return { text: el.textContent.trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom,
      size: parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1) };
  });
  const overflow = texts.filter((r) => r.left < sr.left - 1 || r.right > sr.right + 1 || r.top < sr.top - 1 || r.bottom > sr.bottom + 1)
    .map((r) => ({ text: r.text, left: r.left - sr.left, right: r.right - sr.right }));
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
  }
  const mechanism = [...fig.querySelectorAll('[data-mech][data-at]')].map((el) => ({
    kind: el.getAttribute('data-mech'), id: el.getAttribute('data-record'), at: +el.getAttribute('data-at'),
    state: el.getAttribute('data-state'), value: el.getAttribute('data-values'),
    highlighted: el.classList.contains('current-field'), text: visibleRecordText(el),
    rectFill: el.querySelector(':scope > rect') ? getComputedStyle(el.querySelector(':scope > rect')).fill : null,
    rectWidth: el.querySelector(':scope > rect') ? Number(el.querySelector(':scope > rect').getAttribute('width')) : null,
    hasSummaryMarker: !!el.querySelector('[data-summary-marker]'),
  }));
  const roadmap = [...fig.querySelectorAll('[data-record^="roadmap-"]')].map((el) => ({
    id: el.getAttribute('data-record'), state: el.getAttribute('data-state'), value: el.getAttribute('data-values'),
  }));
  const probe = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  probe.style.fill = 'var(--accent)'; svg.appendChild(probe);
  const accentPaint = getComputedStyle(probe).fill; probe.remove();
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)\\)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const loopVisible = [...svg.querySelectorAll('text')].filter(shown).some((el) => /^(loops|循环)$/.test(el.textContent.trim()));
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  return {
    phase: +fig.dataset.animationPhase, finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '), minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, undefinedVars, mechanism, roadmap, accentPaint, loopVisible,
    reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, counterBottom: counter?.bottom,
    svgHeight: sr.height, documentHeight: document.documentElement.scrollHeight, viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

function checkState(scope, state, lang, width) {
  if (state.counter !== COUNTER) fail(scope, `counter=${state.counter}, expected ${COUNTER}`);
  if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch: ${state.aria} vs ${state.captionText}`);
  for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
  for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
  for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
  if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
  if (state.minFont < 10) fail(scope, `phase ${state.phase} font=${state.minFont}`);
  if (state.reducedMotion && state.loopVisible) fail(scope, 'reduced motion shows a loop badge');
  if (!state.reducedMotion && !state.loopVisible) fail(scope, 'animated entry has no loop badge');
  if (width < 600 && (state.controlsBottom > 845 || state.counterBottom > 845)) fail(scope, `controls below viewport: ${state.controlsBottom}/${state.counterBottom}`);
  if (STEP === 3 && lang === 'zh') {
    for (const text of ['model parameter type', 'pack_factor records this ratio', 'input × output total', 'positions', 'exactly · aligned', 'alignment: pending']) {
      if (state.visibleText.includes(text)) fail(scope, `untranslated Chinese stage text ${text}`);
    }
  }
  if (STEP === 4 && lang === 'zh') {
    for (const text of ['constructed fields', 'unpacked metadata', 'LATER:', 'LOADER:', 'block sizes',
      'multiplier code', 'shared multiplier', 'RESTORE', 'are ready', 'metadata =', 'pending',
      'block scale', '块比例', 'second table', 'second multiplier', 'second lookup', 'outer group',
      'value added', 'unpack', 'empty qweight', 'attach']) {
      if (state.visibleText.includes(text)) fail(scope, `untranslated Chinese stage text ${text}`);
    }
  }
  for (const record of state.mechanism) {
    const expected = state.phase < record.at ? 'waiting' : state.phase === record.at && state.phase < state.finalPhase ? 'current' : 'complete';
    if (record.state !== expected) fail(scope, `${record.id} phase ${state.phase} state=${record.state}, expected ${expected}`);
    const highlighted = state.phase === record.at && state.phase < state.finalPhase;
    if (record.highlighted !== highlighted) fail(scope, `${record.id} phase ${state.phase} highlight=${record.highlighted}, expected ${highlighted}`);
    if (record.highlighted && !record.text) fail(scope, `${record.id} phase ${state.phase} has no settled visible text`);
    if (state.phase < record.at && record.value !== 'pending') fail(scope, `${record.id} phase ${state.phase} leaked future values`);
    if (state.phase >= record.at && record.value === 'pending') fail(scope, `${record.id} phase ${state.phase} kept pending values`);
    if (['memory-saving', 'config-input', 'config-method', 'config-handoff', 'slot-input', 'empty-slot', 'metadata-input', 'metadata-handoff', 'apply-handoff', 'skip-input', 'skip-complete'].includes(record.kind)
      && record.highlighted && record.rectFill === state.accentPaint) fail(scope, `${record.id} has accent text on an accent background`);
    if (record.at > state.finalPhase) fail(scope, `${record.id} at ${record.at} exceeds final ${state.finalPhase}`);
  }
  if (STEP === 6 && state.phase < state.finalPhase) {
    if (width >= 600) {
      const sixth = state.roadmap.find((record) => record.id === 'roadmap-6');
      if (sixth?.state !== 'current') fail(scope, `roadmap-6 intermediate state=${sixth?.state}, expected current`);
    }
    const progressText = width < 600
      ? (lang === 'zh' ? '地图 · 第 6 步进行中' : 'MAP · STEP 6 IN PROGRESS')
      : (lang === 'zh' ? '六步地图 · 第 6 步进行中' : 'SIX-STEP MAP · STEP 6 IN PROGRESS');
    if (!state.visibleText.includes(progressText)) fail(scope, `missing in-progress map ${progressText}`);
  }
  if (state.phase === state.finalPhase) {
    if (state.mechanism.some((record) => record.highlighted)) fail(scope, 'stale final highlight');
    for (const required of EXPECTED.values) if (!state.mechanism.some((record) => record.value?.includes(required))) fail(scope, `missing final value ${required}`);
    for (const required of EXPECTED[lang]) if (!state.visibleText.includes(required)) fail(scope, `missing final text ${required}`);
    if (width >= 600) {
      for (let i = 1; i <= 6; i++) {
        const expected = i <= TOTAL ? 'implemented' : 'planned';
        const actual = state.roadmap.find((record) => record.id === `roadmap-${i}`)?.state;
        if (actual !== expected) fail(scope, `roadmap-${i} state=${actual}, expected ${expected}`);
      }
    } else {
      const summary = STEP === 1
        ? (lang === 'zh' ? '地图 · 下一步：配置 · 6 步' : 'MAP · NEXT: CONFIG · 6 STEPS')
        : STEP === 2
          ? (lang === 'zh' ? '地图 · 下一步：打包 · 6 步' : 'MAP · NEXT: PACK · 6 STEPS')
        : STEP === 3
          ? (lang === 'zh' ? '地图 · 下一步：元数据 · 6 步' : 'MAP · NEXT: METADATA · 6 STEPS')
          : STEP === 4
            ? (lang === 'zh' ? '地图 · 下一步：执行 · 6 步' : 'MAP · NEXT: APPLY · 6 STEPS')
            : STEP === 5
              ? (lang === 'zh' ? '地图 · 下一步：跳过 · 6 步' : 'MAP · NEXT: SKIP · 6 STEPS')
              : (lang === 'zh' ? '地图 · 6 / 6 完成' : 'MAP · 6 / 6 COMPLETE');
      if (!state.visibleText.includes(summary)) fail(scope, `missing phone roadmap summary ${summary}`);
    }
    if (STEP === 1) {
      if (!state.mechanism.find((record) => record.id === 'cost-handoff')?.hasSummaryMarker) fail(scope, 'cost handoff has no accent marker');
      const handoffText = lang === 'zh' ? '下一步：创建权重槽之前先选择 BNB。' : 'Next: choose BNB before creating weight slots.';
      const handoffCount = state.visibleText.split(handoffText).length - 1;
      if (handoffCount !== 1) fail(scope, `handoff occurrences=${handoffCount}, expected 1`);
      const scaleText = width < 600 ? (lang === 'zh' ? '同一尺' : 'same 0–8 GB') : (lang === 'zh' ? '相同起点，共用 0–8 GB 尺' : 'same origin and 0–8 GB scale');
      if (!state.visibleText.includes(scaleText)) fail(scope, `missing persistent scale statement ${scaleText}`);
      const widths = width < 600 ? { 'memory-original': 181.75, 'memory-bnb': 71.5 } : { 'memory-original': 454.375, 'memory-bnb': 178.75 };
      for (const [id, expected] of Object.entries(widths)) {
        const actual = state.mechanism.find((record) => record.id === id)?.rectWidth;
        if (Math.abs(actual - expected) > 0.001) fail(scope, `${id} width=${actual}, expected ${expected}`);
      }
      if (lang === 'zh') {
        for (const text of ['未量化', '更少 GPU 显存', '下一步：创建权重槽之前先选择 BNB']) {
          if (!state.visibleText.includes(text)) fail(scope, `missing Chinese stage text ${text}`);
        }
      }
    } else if (STEP === 2) {
      if (!state.mechanism.find((record) => record.id === 'config-handoff')?.hasSummaryMarker) fail(scope, 'config handoff has no accent marker');
      const handoffText = lang === 'zh' ? '下一步：先建空的 4-bit 槽，再装入 checkpoint 数值。' : 'Next: an empty 4-bit slot, before checkpoint values load.';
      const handoffCount = state.visibleText.split(handoffText).length - 1;
      if (handoffCount !== 1) fail(scope, `handoff occurrences=${handoffCount}, expected 1`);
      if (lang === 'zh') {
        for (const text of ['普通', '不在第 1 步跳过名单里', '下一步：先建空的 4-bit 槽']) {
          if (!state.visibleText.includes(text)) fail(scope, `missing Chinese stage text ${text}`);
        }
      }
    } else if (STEP === 3) {
      if (!state.mechanism.find((record) => record.id === 'empty-slot')?.hasSummaryMarker) fail(scope, 'empty slot has no accent marker');
      const handoffText = width < 600
        ? (lang === 'zh' ? '下一步：量化元数据' : 'Next: quantization metadata')
        : (lang === 'zh' ? '下一步：量化元数据告诉后续步骤怎样还原数值。' : 'Next: quantization metadata tells later steps how to restore values.');
      const handoffCount = state.visibleText.split(handoffText).length - 1;
      if (handoffCount !== 1) fail(scope, `handoff occurrences=${handoffCount}, expected 1`);
      const registration = width < 600
        ? 'qweight → layer.weight'
        : (lang === 'zh' ? 'qweight 注册为 layer.weight' : 'qweight registered as layer.weight');
      if (!state.visibleText.includes(registration)) fail(scope, `missing registration ${registration}`);
      const ratioGloss = width < 600
        ? (lang === 'zh' ? '= 空槽的除数' : '= slot divisor')
        : (lang === 'zh' ? 'quant_ratio = 这次 BF16 分配的除数' : 'quant_ratio = divisor for this BF16 allocation');
      const packGloss = width < 600
        ? (lang === 'zh' ? 'pack_factor 保存除数' : 'pack_factor saves it')
        : (lang === 'zh' ? 'pack_factor 保存这个除数' : 'pack_factor saves that divisor');
      for (const text of [ratioGloss, packGloss]) if (!state.visibleText.includes(text)) fail(scope, `missing allocation gloss ${text}`);
      if (lang === 'zh') {
        const constructedIdentity = width < 600 ? '构造 down_proj' : '构造的单分片 down_proj';
        for (const text of [constructedIdentity, '没有剩余', '个空字节', '下一步：量化元数据']) {
          if (!state.visibleText.includes(text)) fail(scope, `missing Chinese stage text ${text}`);
        }
      }
    } else if (STEP === 4) {
      if (!state.mechanism.find((record) => record.id === 'metadata-handoff')?.hasSummaryMarker) fail(scope, 'metadata handoff has no accent marker');
      const handoffText = width < 600
        ? (lang === 'zh' ? '下一步：推导 bnb_shard_offsets → apply_bnb_4bit' : 'Next: derive bnb_shard_offsets → apply_bnb_4bit')
        : (lang === 'zh' ? '下一步：为 apply_bnb_4bit 推导 bnb_shard_offsets。' : 'Next: derive bnb_shard_offsets for apply_bnb_4bit.');
      const handoffCount = state.visibleText.split(handoffText).length - 1;
      if (handoffCount !== 1) fail(scope, `handoff occurrences=${handoffCount}, expected 1`);
      const order = state.mechanism.map((record) => record.id).join(',');
      const expectedOrder = 'metadata-input,metadata-state,metadata-weight-load,metadata-attached,metadata-scale,metadata-codes,metadata-values,metadata-handoff';
      if (order !== expectedOrder) fail(scope, `metadata order=${order}, expected ${expectedOrder}`);
      const required = width < 600
        ? (lang === 'zh'
          ? ['构造字段 · 不是量化器输出', 'down_proj.weight + 5 份元数据 · 2/64 码', '.absmax [127] = 乘数码',
            '.nested_absmax [1] = 第二张表的乘数', '.nested_quant_map[127]=0 = 第二张查值表',
            '.quant_state__nf4 · 64/块 · 256/外层码组', 'offset 2 = 后加 · dtype=bf16 · nested_dtype=fp32',
            '1–3 · from_dict → model.load_weights(.weight)', '→ qweight.bnb_quant_state = {0: QuantState}',
            '4 · 乘数 = 0×1+2 = 2', 'NF4（16 行）：0→−1×2=−2 · 15→+1×2=+2']
          : ['constructed fields · not quantizer output', 'down_proj.weight + 5 metadata · 2/64 codes',
            '.absmax [127] = multiplier code', '.nested_absmax [1] = second multiplier',
            '.nested_quant_map[127]=0 = second table', '.quant_state__nf4 · 64/block · 256/outer group',
            'offset 2 = add · dtype=bf16 · nested_dtype=fp32', '1–3 · from_dict → model.load_weights(.weight)',
            '→ qweight.bnb_quant_state = {0: QuantState}', '4 · multiplier = 0×1+2 = 2',
            'NF4(16 rows): 0→−1×2=−2 · 15→+1×2=+2'])
        : (lang === 'zh'
          ? ['构造的存储字段，不是量化器输出', '64 个码中的两个', '.weight.absmax = [127]', '← 乘数码',
            '.weight.quant_map: [0]→−1 · [15]→+1', '.weight.nested_absmax = [1] = 第二张表的乘数',
            '.weight.nested_quant_map[127] = 0 = 第二次查值', '.weight.quant_state.bitsandbytes__nf4',
            'nested_offset=2 = 随后加上的值', 'nested_blocksize=256 = 外层码的组大小',
            'quant_type=nf4 · dtype=bfloat16 · nested_dtype=float32',
            '1 · QuantState.from_dict = 解开 5 条元数据', '2 · model.load_weights：.weight → 空 qweight',
            '3 · qweight.bnb_quant_state = {0: QuantState}', '0 × 1 + 2 = 共用乘数 2',
            '5 · NF4 = 16 行 4-bit 查值表', 'code 0 → −1 · code 15 → +1', '−1 × 2 = −2 · +1 × 2 = +2',
            '其余 62 个码未画', '没有运行整个张量的 kernel']
          : ['constructed stored fields, not quantizer output', 'two of 64 codes shown', '.weight.absmax = [127]',
            '← multiplier code', '.weight.quant_map: [0]→−1 · [15]→+1',
            '.weight.nested_absmax = [1] = second-table multiplier', '.weight.nested_quant_map[127] = 0 = second lookup',
            '.weight.quant_state.bitsandbytes__nf4', 'nested_offset=2 = value added afterward',
            'nested_blocksize=256 = outer-code group size', 'quant_type=nf4 · dtype=bfloat16 · nested_dtype=float32',
            '1 · QuantState.from_dict = unpack 5 metadata', '2 · model.load_weights: .weight → empty qweight',
            '3 · qweight.bnb_quant_state = {0: QuantState}', '0 × 1 + 2 = shared multiplier 2',
            '5 · NF4 = 16-ROW 4-BIT LOOKUP TABLE', 'code 0 → −1 · code 15 → +1', '−1 × 2 = −2 · +1 × 2 = +2',
            'other 62 codes not drawn', 'not a full-tensor kernel run']);
      for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `missing metadata stage text ${text}`);
    } else if (STEP === 5) {
      if (!state.mechanism.find((record) => record.id === 'apply-handoff')?.hasSummaryMarker) fail(scope, 'apply handoff has no accent marker');
      const handoffText = width < 600
        ? (lang === 'zh' ? '无 bias · 下一步：跳过名单' : 'no bias · next: skip list')
        : (lang === 'zh' ? '下一步：llm_int8_skip_modules 让指定层保持未量化。' : 'Next: llm_int8_skip_modules keeps named layers unquantized.');
      const handoffCount = state.visibleText.split(handoffText).length - 1;
      if (handoffCount !== 1) fail(scope, `handoff occurrences=${handoffCount}, expected 1`);
      const order = state.mechanism.map((record) => record.id).join(',');
      const expectedOrder = 'apply-input,apply-offsets,apply-slice,apply-output-slice,apply-input-cast,apply-path,apply-weights,apply-product,apply-handoff';
      if (order !== expectedOrder) fail(scope, `apply order=${order}, expected ${expectedOrder}`);
      const required = width < 600
        ? (lang === 'zh'
          ? ['shape [8,8] · pack=2 · qweight [32,1]', '{0: QuantState} 已挂好', '8×8÷2=32 → offsets [0,32]',
            'qweight[0:32].t()=[1,32]', '→ matmul_4bit(..., quant_states[0])', 'shape[0]=8 → out[:,0:8] · BF16 [1,8]',
            'x=[1,2,0,…] · BF16 [1,8] · 无 bias', '还原逻辑权重 → 相乘',
            '码 0,15 在 W00,W01 · 其余 62 个：7→0', 'y0=1×−2+2×+2=2 · 其余 7 个 = 0',
            'out=[2,0,…] · BF16 · 无 bias · 下一步：跳过名单']
          : ['shape [8,8] · pack=2 · qweight [32,1]', '{0: QuantState} attached', '8×8÷2=32 → offsets [0,32]',
            'qweight[0:32].t()=[1,32]', '→ matmul_4bit(..., quant_states[0])', 'shape[0]=8 → out[:,0:8] · BF16 [1,8]',
            'x=[1,2,0,…] · BF16 [1,8] · no bias', 'restore logical weights → multiply',
            'codes 0,15 at W00,W01 · other 62: 7→0', 'y0=1×−2+2×+2=2 · other 7 = 0',
            'out=[2,0,…] · BF16 · no bias · next: skip list'])
        : (lang === 'zh'
          ? ['QuantState.shape = [8,8] · pack_factor = 2', '第 4 步：打包 qweight [32,1] + {0: QuantState}',
            '打包行 = 8 × 8 ÷ 2 = 32', 'bnb_shard_offsets = [0,32]',
            'qweight[0:32] = uint8 [32,1]', '.t() → [1,32] → matmul_4bit(..., quant_states[0])',
            '输出宽度 = QuantState.shape[0] = 8', 'out[:,0:8] · current_index 0→8',
            'BF16 [1,8] · offset 数打包行，不是输出列', 'x = [1,2,0,0,0,0,0,0]',
            'bf_x: BF16 [1,8] · 无 bias · 构造', '还原逻辑权重 → 乘输入',
            '构造补全：码 0、15 放在 W[0,0]、W[0,1]', '其余 62 个码 = 7 → 0 · 乘数 2 来自第 4 步',
            'W row 0 = [-2,2,0,0,0,0,0,0]', 'y0 = 1×−2 + 2×+2 = 2 · 其余 7 个 = 0',
            'y = [2,0,0,0,0,0,0,0] · BF16', 'apply_bnb_4bit: out[:,0:8] = [2,0,0,0,0,0,0,0]',
            'BF16 [1,8] · 无 bias · 构造演算，不是实际 kernel 结果']
          : ['QuantState.shape = [8,8] · pack_factor = 2', 'Step 4: packed qweight [32,1] + {0: QuantState}',
            'packed rows = 8 × 8 ÷ 2 = 32', 'bnb_shard_offsets = [0,32]',
            'qweight[0:32] = uint8 [32,1]', '.t() → [1,32] → matmul_4bit(..., quant_states[0])',
            'output width = QuantState.shape[0] = 8', 'out[:,0:8] · current_index 0→8',
            'BF16 [1,8] · offsets count packed rows, not output columns', 'x = [1,2,0,0,0,0,0,0]',
            'bf_x: BF16 [1,8] · no bias · constructed', 'restore logical weights → multiply input',
            'Constructed completion: codes 0,15 sit at W[0,0],W[0,1]', 'Other 62 codes = 7 → 0 · multiplier 2 from Step 4',
            'W row 0 = [-2,2,0,0,0,0,0,0]', 'y0 = 1×−2 + 2×+2 = 2 · other 7 = 0',
            'y = [2,0,0,0,0,0,0,0] · BF16', 'apply_bnb_4bit: out[:,0:8] = [2,0,0,0,0,0,0,0]',
            'BF16 [1,8] · no bias · constructed arithmetic, not a kernel run']);
      for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `missing apply stage text ${text}`);
    } else {
      if (!state.mechanism.find((record) => record.id === 'skip-complete')?.hasSummaryMarker) fail(scope, 'skip recap has no accent marker');
      const recapText = width < 600
        ? (lang === 'zh' ? 'layer.weight → 随后前向 · 6/6' : 'layer.weight → later forward · 6/6')
        : (lang === 'zh' ? '6/6 完成：成本 → 配置 → 打包 → 元数据 → 执行 → 跳过' : '6/6 complete: cost → config → slot → metadata → apply → skip');
      const recapCount = state.visibleText.split(recapText).length - 1;
      if (recapCount !== 1) fail(scope, `recap occurrences=${recapCount}, expected 1`);
      const order = state.mechanism.map((record) => record.id).join(',');
      const expectedOrder = 'skip-input,skip-ordinary,skip-head,skip-merger,skip-others,skip-method,skip-allocation,skip-complete';
      if (order !== expectedOrder) fail(scope, `skip order=${order}, expected ${expectedOrder}`);
      const required = width < 600
        ? (lang === 'zh'
          ? ['llm_int8_skip_modules · 4 个名称', 'down_proj + 构造 lm_head_extra · 不匹配 → BNB',
            'lm_head · 名称段 + prefix 匹配', 'model.merger · 仅名称段匹配 → 跳过',
            '另外两个也匹配 → 未量化', '构造 lm_head · BF16 [8,8]=128 B',
            '不是 down_proj 的 uint8 [32,1]=32 B · 仅构造槽', 'UnquantizedLinearMethod = 普通精度',
            'layer.weight → 随后前向 · 6/6', '地图 · 6 / 6 完成']
          : ['llm_int8_skip_modules · 4 names', 'down_proj + constructed lm_head_extra · no match → BNB',
            'lm_head · component + prefix match', 'model.merger · component only → skip',
            'other 2 names also match → unquantized', 'constructed lm_head · BF16 [8,8]=128 B',
            'not down_proj uint8 [32,1]=32 B · slots only', 'UnquantizedLinearMethod = ordinary precision',
            'layer.weight → later forward · 6/6', 'MAP · 6 / 6 COMPLETE'])
        : (lang === 'zh'
          ? ['quantization_config · llm_int8_skip_modules', 'lm_head · multi_modal_projector · merger · modality_projection',
            'model.layers.0.mlp.down_proj', '名称段和 prefix 都不匹配 → BitsAndBytesLinearMethod',
            'lm_head_extra 不是 lm_head：不匹配 → BNB', '名称段 lm_head + prefix lm_head → 未量化',
            '仅名称段 merger 匹配；prefix 不匹配 → 未量化',
            'multi_modal_projector + modality_projection 也匹配 → 4 个全部跳过',
            'UnquantizedLinearMethod', '构造 lm_head · 同样 64 个位置', 'BF16 [8,8] · 64 × 2 B = 128 B',
            'down_proj BNB: uint8 [32,1] · 32 B', '注册为 layer.weight', '由这层在随后的前向中读取',
            '普通 LinearBase → BNB：打包 uint8 + QuantState → matmul_4bit',
            '匹配跳过名 → UnquantizedLinearMethod：BF16 [8,8] → layer.weight',
            '6/6 完成：成本 → 配置 → 打包 → 元数据 → 执行 → 跳过']
          : ['quantization_config · llm_int8_skip_modules', 'lm_head · multi_modal_projector · merger · modality_projection',
            'model.layers.0.mlp.down_proj', 'no component or prefix match → BitsAndBytesLinearMethod',
            'lm_head_extra is not lm_head: no match → BNB', 'component lm_head + prefix lm_head → unquantized',
            'component merger only; no prefix match → unquantized',
            'multi_modal_projector + modality_projection also match → all 4 skipped',
            'UnquantizedLinearMethod', 'constructed lm_head · same 64 positions', 'BF16 [8,8] · 64 × 2 B = 128 B',
            'down_proj BNB: uint8 [32,1] · 32 B', 'registered as layer.weight', 'read by this layer on a later forward',
            'ordinary LinearBase → BNB: packed uint8 + QuantState → matmul_4bit',
            'skip match → UnquantizedLinearMethod: BF16 [8,8] → layer.weight',
            '6/6 complete: cost → config → slot → metadata → apply → skip']);
      for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `missing skip stage text ${text}`);
      if (lang === 'zh') {
        for (const text of ['ordinary LinearBase → BNB:', 'skip match → UnquantizedLinearMethod:', '6/6 complete: cost',
          'other 2 names also match', 'registered as layer.weight', 'constructed lm_head', 'ordinary routes: pending']) {
          if (state.visibleText.includes(text)) fail(scope, `untranslated Chinese stage text ${text}`);
        }
      }
    }
  }
}

async function stageEntry(lang, width, height, reduced = false, entry = 'direct') {
  const scope = `${entry}-${lang}-${width}${reduced ? '-reduced' : ''}`;
  console.log(`stage ${scope}`);
  const page = await browser.tab({ width, height, mobile: width < 600 });
  const states = [];
  const seen = new Set();
  const signatures = new Set();
  let finalPhase = -1;
  try {
    if (reduced) await page.setReducedMotion(true);
    await page.goto(BASE);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(entry === 'direct' ? PAGE : `${BASE}?step=${STEP - 1}`);
    if (entry === 'previous') {
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 2}' && document.querySelector('.counter')?.textContent.includes('0${STEP - 1} / 0${TOTAL}')`);
      await sleep(500);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}' && document.querySelector('.counter')?.textContent.includes('${COUNTER}')${width < 600 ? " && document.querySelector('figure.viz svg')?.getAttribute('viewBox')?.startsWith('0 0 300 ')" : ''}`);
    if (reduced) await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationPhase===f.dataset.animationFinalPhase; })()`);
    const start = Date.now();
    while (Date.now() - start < 30000) {
      const current = await page.evaluate(stateExpression);
      if (!current) throw new Error('stage missing');
      finalPhase = current.finalPhase;
      if (!seen.has(current.phase)) await sleep(350);
      let state = await page.evaluate(stateExpression);
      if (!seen.has(state.phase) && state.phase > 0) {
        const settlingPhase = state.phase;
        await waitFor(page, `(() => {
          const records = [...document.querySelectorAll('[data-mech][data-at="${settlingPhase}"]')];
          return records.every((record) => {
            const animated = record.querySelector(':scope > g');
            return !!record.textContent.trim() && (!animated || +getComputedStyle(animated).opacity >= 0.95);
          });
        })()`);
        state = await page.evaluate(stateExpression);
      }
      if (state.mechanism.some((record) => record.highlighted && !record.text)) {
        await sleep(400);
        state = await page.evaluate(stateExpression);
      }
      if (NEGATIVE && STEP === 1 && state.phase === finalPhase) {
        const saving = state.mechanism.find((item) => item.id === 'memory-saving');
        if (saving) saving.value = 'broken';
        const handoff = state.mechanism.find((item) => item.id === 'cost-handoff');
        if (handoff) handoff.hasSummaryMarker = false;
        state.visibleText = state.visibleText.replace('更少 GPU 显存', 'less GPU memory').replaceAll('lm_head', '')
          .replace('same origin and 0–8 GB scale', 'rescaled').replace('same 0–8 GB', 'rescaled').replace('同一尺', '改尺');
        state.visibleText += lang === 'zh' ? ' 下一步：创建权重槽之前先选择 BNB。' : ' Next: choose BNB before creating weight slots.';
        const original = state.mechanism.find((item) => item.id === 'memory-original');
        if (original) original.rectWidth = 1;
      }
      if (NEGATIVE && STEP === 1 && state.phase === 3) {
        const saving = state.mechanism.find((item) => item.id === 'memory-saving');
        if (saving) saving.rectFill = state.accentPaint;
      }
      if (NEGATIVE && STEP === 2 && state.phase === 1) {
        const configClass = state.mechanism.find((item) => item.id === 'config-class');
        if (configClass) configClass.value = 'pending';
      }
      if (NEGATIVE && STEP === 2 && state.phase === 4) {
        const handoff = state.mechanism.find((item) => item.id === 'config-handoff');
        if (handoff) handoff.rectFill = state.accentPaint;
      }
      if (NEGATIVE && STEP === 2 && state.phase === finalPhase) {
        for (const id of ['config-input', 'config-method', 'config-handoff']) {
          const record = state.mechanism.find((item) => item.id === id);
          if (record) record.value = 'broken';
        }
        const handoff = state.mechanism.find((item) => item.id === 'config-handoff');
        if (handoff) handoff.hasSummaryMarker = false;
        const roadmap = state.roadmap.find((item) => item.id === 'roadmap-2');
        if (roadmap) roadmap.state = 'planned';
        if (state.reducedMotion) state.loopVisible = true;
        state.visibleText = state.visibleText.replaceAll('BitsAndBytesLinearMethod', 'WrongMethod')
          .replace('empty 4-bit slot', 'empty 8-bit slot').replace('空的 4-bit 槽', '空的 8-bit 槽').replace('普通', 'wrong')
          .replace('5–6 PLANNED', '4–6 READY').replace('5–6 待做', '4–6 已做');
        state.visibleText += lang === 'zh' ? ' 下一步：先建空的 4-bit 槽，再装入 checkpoint 数值。' : ' Next: an empty 4-bit slot, before checkpoint values load.';
      }
      if (NEGATIVE && STEP === 3 && state.phase === 1) {
        const ratio = state.mechanism.find((item) => item.id === 'quant-ratio');
        if (ratio) ratio.value = 'pending';
      }
      if (NEGATIVE && STEP === 3 && state.phase === 4) {
        const slot = state.mechanism.find((item) => item.id === 'empty-slot');
        if (slot) slot.rectFill = state.accentPaint;
      }
      if (NEGATIVE && STEP === 3 && state.phase === finalPhase) {
        for (const id of ['slot-input', 'quant-ratio', 'logical-size', 'slot-alignment', 'empty-slot']) {
          const record = state.mechanism.find((item) => item.id === id);
          if (record) record.value = 'broken';
        }
        const slot = state.mechanism.find((item) => item.id === 'empty-slot');
        if (slot) slot.hasSummaryMarker = false;
        const roadmap = state.roadmap.find((item) => item.id === 'roadmap-3');
        if (roadmap) roadmap.state = 'planned';
        if (state.reducedMotion) state.loopVisible = true;
        state.visibleText = state.visibleText.replaceAll('[32,1]', '[64,1]')
          .replace('32 empty bytes', '64 empty bytes').replace('32 个空字节', '64 个空字节')
          .replaceAll('64 ÷ 2 = 32', '64 ÷ 2 = 64')
          .replaceAll('quant_ratio = divisor for this BF16 allocation', 'quant_ratio = universal 4-bit rule')
          .replaceAll('quant_ratio = 这次 BF16 分配的除数', 'wrong')
          .replaceAll('= slot divisor', '= universal rule').replaceAll('= 空槽的除数', '= wrong')
          .replaceAll('pack_factor saves it', 'pack_factor hides it').replaceAll('pack_factor saves that divisor', 'pack_factor hides that divisor')
          .replaceAll('pack_factor 保存除数', 'wrong').replaceAll('pack_factor 保存这个除数', 'wrong')
          .replaceAll('qweight registered as layer.weight', 'missing registration')
          .replaceAll('qweight 注册为 layer.weight', 'missing registration').replaceAll('qweight → layer.weight', 'missing registration')
          .replace('没有剩余', 'wrong').replace('5–6 PLANNED', '4–6 READY').replace('5–6 待做', '4–6 已做');
        state.visibleText += lang === 'zh' ? ' 下一步：量化元数据告诉后续步骤怎样还原数值。' : ' Next: quantization metadata tells later steps how to restore values.';
      }
      if (NEGATIVE && STEP === 4 && state.phase === 1) {
        const quantState = state.mechanism.find((item) => item.id === 'metadata-state');
        if (quantState) quantState.value = 'pending';
      }
      if (NEGATIVE && STEP === 4 && state.phase === 2) {
        const weightLoad = state.mechanism.find((item) => item.id === 'metadata-weight-load');
        if (weightLoad) weightLoad.value = 'pending';
      }
      if (NEGATIVE && STEP === 4 && state.phase === 7) {
        const handoff = state.mechanism.find((item) => item.id === 'metadata-handoff');
        if (handoff) handoff.rectFill = state.accentPaint;
      }
      if (NEGATIVE && STEP === 4 && state.phase === finalPhase) {
        for (const id of ['metadata-input', 'metadata-state', 'metadata-weight-load', 'metadata-attached', 'metadata-scale', 'metadata-codes', 'metadata-values', 'metadata-handoff']) {
          const record = state.mechanism.find((item) => item.id === id);
          if (record) record.value = 'broken';
        }
        const handoff = state.mechanism.find((item) => item.id === 'metadata-handoff');
        if (handoff) handoff.hasSummaryMarker = false;
        const roadmap = state.roadmap.find((item) => item.id === 'roadmap-4');
        if (roadmap) roadmap.state = 'planned';
        if (state.reducedMotion) state.loopVisible = true;
        state.visibleText = state.visibleText.replaceAll('qweight.bnb_quant_state', 'missing-state')
          .replaceAll('0 × 1 + 2 = shared multiplier 2', 'wrong').replaceAll('0 × 1 + 2 = 共用乘数 2', 'wrong')
          .replaceAll('4 · multiplier = 0×1+2 = 2', 'wrong').replaceAll('4 · 乘数 = 0×1+2 = 2', 'wrong')
          .replaceAll('−1 × 2 = −2', 'wrong').replaceAll('+1 × 2 = +2', 'wrong')
          .replaceAll('−1×2=−2', 'wrong').replaceAll('+1×2=+2', 'wrong')
          .replaceAll('other 62 codes not drawn', 'all 64 restored').replaceAll('其余 62 个码未画', '全部 64 个已还原')
          .replaceAll('2/64 codes', '64/64 codes').replaceAll('2/64 码', '64/64 码')
          .replaceAll('constructed stored fields, not quantizer output', 'quantizer output')
          .replaceAll('constructed fields · not quantizer output', 'quantizer output')
          .replaceAll('构造的存储字段，不是量化器输出', '量化器输出').replaceAll('构造字段 · 不是量化器输出', '量化器输出')
          .replaceAll('Next: matmul_4bit multiplies input by restored weights; offsets choose slices.', 'missing')
          .replaceAll('下一步：matmul_4bit 用还原的权重乘输入，offset 选择切片。', 'missing')
          .replaceAll('Next: matmul_4bit = input × restored weights · offsets', 'missing')
          .replaceAll('下一步：matmul_4bit = 输入 × 还原权重 · offset', 'missing')
          .replace('5–6 PLANNED', '4–6 READY').replace('5–6 待做', '4–6 已做');
        if (lang === 'zh') state.visibleText += ' pending';
      }
      if (NEGATIVE && STEP === 5 && state.phase === 1) {
        const offsets = state.mechanism.find((item) => item.id === 'apply-offsets');
        if (offsets) offsets.value = 'pending';
      }
      if (NEGATIVE && STEP === 5 && state.phase === 8) {
        const handoff = state.mechanism.find((item) => item.id === 'apply-handoff');
        if (handoff) handoff.rectFill = state.accentPaint;
      }
      if (NEGATIVE && STEP === 5 && state.phase === finalPhase) {
        for (const id of ['apply-input', 'apply-offsets', 'apply-slice', 'apply-output-slice', 'apply-input-cast', 'apply-path', 'apply-weights', 'apply-product', 'apply-handoff']) {
          const record = state.mechanism.find((item) => item.id === id);
          if (record) record.value = 'broken';
        }
        const handoff = state.mechanism.find((item) => item.id === 'apply-handoff');
        if (handoff) handoff.hasSummaryMarker = false;
        const roadmap = state.roadmap.find((item) => item.id === 'roadmap-5');
        if (roadmap) roadmap.state = 'planned';
        if (state.reducedMotion) state.loopVisible = true;
        state.visibleText = state.visibleText.replaceAll('quant_states[0]', 'missing-state')
          .replaceAll('restore logical weights', 'missing').replaceAll('还原逻辑权重', 'missing')
          .replaceAll('y0', 'missing').replaceAll('no bias', 'missing').replaceAll('无 bias', 'missing')
          .replaceAll('Next: llm_int8_skip_modules keeps named layers unquantized.', 'missing')
          .replaceAll('下一步：llm_int8_skip_modules 让指定层保持未量化。', 'missing')
          .replaceAll('no bias · next: skip list', 'missing').replaceAll('无 bias · 下一步：跳过名单', 'missing');
      }
      if (NEGATIVE && STEP === 6 && state.phase === 1) {
        const ordinary = state.mechanism.find((item) => item.id === 'skip-ordinary');
        if (ordinary) ordinary.value = 'pending';
      }
      if (NEGATIVE && STEP === 6 && state.phase === 0) {
        const input = state.mechanism.find((item) => item.id === 'skip-input');
        if (input) input.rectFill = state.accentPaint;
      }
      if (NEGATIVE && STEP === 6 && state.phase === finalPhase) {
        for (const id of ['skip-input', 'skip-ordinary', 'skip-head', 'skip-merger', 'skip-others', 'skip-method', 'skip-allocation', 'skip-complete']) {
          const record = state.mechanism.find((item) => item.id === id);
          if (record) record.value = 'broken';
        }
        const recap = state.mechanism.find((item) => item.id === 'skip-complete');
        if (recap) recap.hasSummaryMarker = false;
        const roadmap = state.roadmap.find((item) => item.id === 'roadmap-6');
        if (roadmap) roadmap.state = 'planned';
        if (state.reducedMotion) state.loopVisible = true;
        state.visibleText = state.visibleText.replaceAll('UnquantizedLinearMethod', 'WrongMethod')
          .replaceAll('lm_head_extra is not lm_head', 'missing').replaceAll('lm_head_extra 不是 lm_head', 'missing')
          .replaceAll('component merger only; no prefix match', 'missing').replaceAll('仅名称段 merger 匹配；prefix 不匹配', 'missing')
          .replaceAll('64 × 2 B = 128 B', 'missing').replaceAll('registered as layer.weight', 'missing')
          .replaceAll('注册为 layer.weight', 'missing').replaceAll('constructed lm_head', 'missing').replaceAll('构造 lm_head', 'missing')
          .replaceAll('6/6 complete: cost', 'missing').replaceAll('6/6 完成：成本', 'missing')
          .replaceAll('layer.weight → later forward', 'missing').replaceAll('layer.weight → 随后前向', 'missing');
      }
      if (!seen.has(state.phase)) {
        seen.add(state.phase);
        states.push(state);
        signatures.add(state.mechanism.map((item) => `${item.id}:${item.state}:${item.value}:${item.highlighted}:${item.text}`).join('|'));
        checkState(scope, state, lang, width);
        if ((lang === 'en' && width === 1440 && !reduced) || (lang === 'zh' && width === 390 && !reduced)) {
          writeFileSync(`${OUT}s${STEP}-${scope}-p${state.phase}.png`, await page.screenshot());
        }
      }
      if (reduced ? seen.has(finalPhase) : seen.size === finalPhase + 1) break;
      await sleep(100);
    }
    if (!seen.has(finalPhase)) fail(scope, `saw ${[...seen]}, missing final ${finalPhase}`);
    if (reduced && states.length !== 1) fail(scope, `reduced states=${states.length}`);
    if (!reduced && signatures.size !== finalPhase + 1) fail(scope, `mechanism changes=${signatures.size}, expected ${finalPhase + 1}`);
    stageEntries.push({ scope, entry, lang, width, height, reduced, states, mechanismChanges: signatures.size });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

async function deepEntry(lang, width, height) {
  const scope = `deep-${lang}-${width}`;
  console.log(scope);
  const page = await browser.tab({ width, height, mobile: width < 600 });
  try {
    await page.goto(BASE);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(PAGE);
    await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationStep==='${STEP - 1}' && f.dataset.animationPhase===f.dataset.animationFinalPhase && document.querySelector('.counter')?.textContent.includes('${COUNTER}'); })()`);
    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    await sleep(300);
    const record = await page.evaluate(`(() => {
      const panel=document.querySelector('#deep-panel'), body=document.querySelector('.deep-body'), br=body.getBoundingClientRect();
      const figures=[...document.querySelectorAll('figure.viz svg text')].filter((el)=>getComputedStyle(el).display!=='none').map((el)=>{
        const ctm=el.getScreenCTM(); return parseFloat(getComputedStyle(el).fontSize)*(ctm?Math.hypot(ctm.b,ctm.d):1);
      });
      const visibleBody=body.cloneNode(true); visibleBody.querySelectorAll('.katex-mathml').forEach((el)=>el.remove());
      return {
        expanded:document.querySelector('button.deep')?.getAttribute('aria-expanded'), open:panel.open,
        focusInside:panel.contains(document.activeElement), bodyOverflow:body.scrollWidth-body.clientWidth,
        documentOverflow:document.documentElement.scrollWidth-document.documentElement.clientWidth,
        formulaOverflow:[...body.querySelectorAll('.katex-display')].map((el)=>el.scrollWidth-el.clientWidth),
        mathOverflow:[...body.querySelectorAll('.katex')].map((el)=>{const r=el.getBoundingClientRect();return Math.max(br.left-r.left,r.right-br.right,0);}),
        tableOverflow:[...body.querySelectorAll('table')].map((el)=>{const r=el.getBoundingClientRect();return Math.max(br.left-r.left,r.right-br.right,0);}),
        mathCount:body.querySelectorAll('.katex').length, rawMath:visibleBody.textContent.includes('$$'), katexErrors:body.querySelectorAll('.katex-error').length,
        minStageFont:Math.min(...figures), captionOverflow:document.querySelector('.caption').scrollHeight-document.querySelector('.caption').clientHeight,
        heading:body.querySelector('h2')?.textContent, counter:document.querySelector('.counter')?.textContent.replace(/\\s+/g,' ').trim(),
        text:visibleBody.textContent.replace(/\\s+/g,' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.counter !== COUNTER || !record.heading?.includes(lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`)) fail(scope, `wrong drawer: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font=${record.minStageFont}`);
    for (const required of (lang === 'zh' ? EXPECTED.deepZh : EXPECTED.deep)) if (!record.text.includes(required)) fail(scope, `deep missing ${required}`);
    if (!record.text.includes(lang === 'zh' ? '不在本步深入展开' : 'Not expanded in this deep dive')) fail(scope, 'scope boundary missing');
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${OUT}s${STEP}-${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    deepEntries.push({ scope, lang, width, height, ...record, tabInside });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

try {
  const configs = [
    { lang: 'en', width: 1440, height: 900 }, { lang: 'zh', width: 1440, height: 900 },
    { lang: 'zh', width: 360, height: 844 }, { lang: 'zh', width: 390, height: 844 }, { lang: 'zh', width: 430, height: 844 },
    { lang: 'en', width: 360, height: 844 }, { lang: 'en', width: 390, height: 844 }, { lang: 'en', width: 430, height: 844 },
    { lang: 'en', width: 1440, height: 900, reduced: true }, { lang: 'zh', width: 390, height: 844, reduced: true },
  ];
  for (const config of configs) await stageEntry(config.lang, config.width, config.height, !!config.reduced);
  if (STEP >= 2) {
    for (const config of configs.filter((item) => !item.reduced && (item.width === 1440 || (item.lang === 'zh' && item.width === 390)))) {
      await stageEntry(config.lang, config.width, config.height, false, 'previous');
    }
  }
  await browser.close();
  browser = await launch({ port: 0 });
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  base: BASE, capturedAt: new Date().toISOString(), step: STEP, totalSteps: TOTAL,
  stageEntryCount: stageEntries.length, stageStateCount,
  reducedStates: stageEntries.filter((entry) => entry.reduced).reduce((sum, entry) => sum + entry.states.length, 0),
  deepEntryCount: deepEntries.length,
  census: { M: stageEntries.every((entry) => entry.reduced || entry.mechanismChanges === entry.states.length) ? 1 : 0, S: 0, F: 0,
    X: stageEntries.some((entry) => !entry.reduced && entry.mechanismChanges !== entry.states.length) ? 1 : 0, H: 1 },
  minDesktopFont: Math.min(...stageEntries.filter((entry) => entry.width === 1440).flatMap((entry) => entry.states.map((state) => state.minFont))),
  minPhoneFont: Math.min(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.minFont))),
  maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))),
  stageEntries, deepEntries, failures,
};
writeFileSync(`${OUT}report-s${STEP}.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStateCount, reducedStates: report.reducedStates,
  deepEntries: deepEntries.length, census: report.census, minDesktopFont: report.minDesktopFont,
  minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, failures }, null, 2));
if (failures.length) process.exitCode = 1;
