import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const STEP = Number(process.env.STEP || 1);
const BASE = process.env.BASE || 'http://localhost:5126/learning-sglang/ml-sys/ch/53-bitsandbytes-loading/';
const OUT = (process.env.OUT || new URL(`../.bot/out/ml53-step${STEP}-audit/`, import.meta.url).pathname).replace(/\/?$/, '/');
const NEGATIVE = process.env.NEGATIVE === '1';
const TOTAL = 3;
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
} : {
  values: ['branch=create_qweight_for_4bit', 'inputSize=8', 'outputSizes=8', 'paramsDtype=bfloat16',
    'paramsBits=16', 'uint8Bits=8', 'quantRatio=2', 'totalSize=64', 'remainder=0', 'shape=32,1',
    'dtype=uint8', 'emptyBytes=32', 'packFactor=2', 'registered=weight', 'next=metadata'],
  en: ['load_in_8bit=false', 'create_qweight_for_4bit', 'params_dtype', '16 bits', 'uint8 = 8 bits',
    'quant_ratio = 16 ÷ 8 = 2', '8 × 8 = 64', '64 % 2 = 0', '64 ÷ 2 = 32', '[32,1]', '32 empty bytes',
    'pack_factor=quant_ratio=2', 'layer.weight', 'Next: quantization metadata'],
  zh: ['load_in_8bit=false', 'create_qweight_for_4bit', 'params_dtype', '16 bit', 'uint8 = 8 bits',
    'quant_ratio = 16 ÷ 8 = 2', '8 × 8 = 64', '64 % 2 = 0', '64 ÷ 2 = 32', '[32,1]', '32 个空字节',
    'pack_factor=quant_ratio=2', 'layer.weight', '下一步：量化元数据'],
  deep: ['constructed teaching example', '64 % 2 = 0', '32 empty bytes', 'not dimensions or memory measurements',
    'bitsandbytes.py:226-251', 'Not expanded in this deep dive'],
  deepZh: ['构造教学例', '64 % 2 = 0', '32 个空字节', '不是 Phi-4-mini 的尺寸或显存测量',
    'bitsandbytes.py:226-251', '不在本步深入展开'],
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
  for (const record of state.mechanism) {
    const expected = state.phase < record.at ? 'waiting' : state.phase === record.at && state.phase < state.finalPhase ? 'current' : 'complete';
    if (record.state !== expected) fail(scope, `${record.id} phase ${state.phase} state=${record.state}, expected ${expected}`);
    const highlighted = state.phase === record.at && state.phase < state.finalPhase;
    if (record.highlighted !== highlighted) fail(scope, `${record.id} phase ${state.phase} highlight=${record.highlighted}, expected ${highlighted}`);
    if (record.highlighted && !record.text) fail(scope, `${record.id} phase ${state.phase} has no settled visible text`);
    if (state.phase < record.at && record.value !== 'pending') fail(scope, `${record.id} phase ${state.phase} leaked future values`);
    if (state.phase >= record.at && record.value === 'pending') fail(scope, `${record.id} phase ${state.phase} kept pending values`);
    if (['memory-saving', 'config-input', 'config-method', 'config-handoff', 'slot-input', 'empty-slot'].includes(record.kind)
      && record.highlighted && record.rectFill === state.accentPaint) fail(scope, `${record.id} has accent text on an accent background`);
    if (record.at > state.finalPhase) fail(scope, `${record.id} at ${record.at} exceeds final ${state.finalPhase}`);
  }
  if (state.phase === state.finalPhase) {
    if (state.mechanism.some((record) => record.highlighted)) fail(scope, 'stale final highlight');
    for (const required of EXPECTED.values) if (!state.mechanism.some((record) => record.value?.includes(required))) fail(scope, `missing final value ${required}`);
    for (const required of EXPECTED[lang]) if (!state.visibleText.includes(required)) fail(scope, `missing final text ${required}`);
    if (width >= 600) {
      for (const [id, expected] of [['roadmap-1', 'implemented'], ['roadmap-2', 'implemented'], ['roadmap-3', 'implemented'], ['roadmap-4', 'planned'], ['roadmap-6', 'planned']]) {
        const actual = state.roadmap.find((record) => record.id === id)?.state;
        if (actual !== expected) fail(scope, `${id} state=${actual}, expected ${expected}`);
      }
    } else {
      const summary = STEP === 1
        ? (lang === 'zh' ? '地图 · 下一步：配置 · 4–6 待做' : 'MAP · NEXT: CONFIG · 4–6 PLANNED')
        : STEP === 2
          ? (lang === 'zh' ? '地图 · 下一步：打包 · 4–6 待做' : 'MAP · NEXT: PACK · 4–6 PLANNED')
          : (lang === 'zh' ? '地图 · 下一步：元数据 · 4–6 待做' : 'MAP · NEXT: METADATA · 4–6 PLANNED');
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
    } else {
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
        for (const text of ['构造教学形状', '没有剩余', '个空字节', '下一步：量化元数据']) {
          if (!state.visibleText.includes(text)) fail(scope, `missing Chinese stage text ${text}`);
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
      if (!seen.has(state.phase) && state.phase > 0 && state.phase < finalPhase) {
        const settlingPhase = state.phase;
        await waitFor(page, `(() => {
          const records = [...document.querySelectorAll('[data-mech][data-at="${settlingPhase}"]')];
          return records.length > 0 && records.every((record) => {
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
          .replace('4–6 PLANNED', '4–6 READY').replace('4–6 待做', '4–6 已做');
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
          .replace('没有剩余', 'wrong').replace('4–6 PLANNED', '4–6 READY').replace('4–6 待做', '4–6 已做');
        state.visibleText += lang === 'zh' ? ' 下一步：量化元数据告诉后续步骤怎样还原数值。' : ' Next: quantization metadata tells later steps how to restore values.';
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
