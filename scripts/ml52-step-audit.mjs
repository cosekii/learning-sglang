import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:5126/learning-sglang/ml-sys/ch/52-grouped-gemm-metadata/';
const STEP = Number(process.env.STEP || 1);
const TOTAL_STEPS = Number(process.env.TOTAL || 1);
if (STEP < 1 || STEP > 6) throw new Error('STEP must be 1 through 6');
const OUT = (process.env.OUT || new URL(`../.bot/out/ml52-step${STEP}-audit/`, import.meta.url).pathname).replace(/\/?$/, '/');
const NEGATIVE = process.env.NEGATIVE === '1';
const NEGATIVE_RECORD = { 1: 'route-handoff', 2: 'offset-intervals', 3: 'packed-input', 4: 'problem-sizes-2', 5: 'matrix-starts', 6: 'combine-consumer' };
const EXPECTED_COUNTER = `${String(STEP).padStart(2, '0')} / ${String(TOTAL_STEPS).padStart(2, '0')}`;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);

const EXPECTED = {
  1: { values: ['next=expert_offsets', 'counts=2,2', 'offsets=0,2,4', 'E0Rows=0,1', 'E1Rows=2,3'], en: ['E0: 2 routes', 'E1: 2 routes', 'expert_offsets'], zh: ['E0: 2 routes', 'E1: 2 routes', 'expert_offsets'], deep: ['topk_ids', 'R=T×S', 'cutlass_prepare_moe_input.cuh:17-47'] },
  2: { values: ['offsets=[0,2,4]'], en: ['expert_offsets = [0,2,4]', 'E0 owns rows [0,2)', 'E1 owns rows [2,4)'], zh: ['expert_offsets = [0,2,4]', 'E0 拥有行 [0,2)', 'E1 拥有行 [2,4)'], deep: ['expert_offsets', '[0,2)', 'cutlass_prepare_moe_input.cuh:48-66'] },
  3: { values: ['packedRoutes=0,3,1,2'], en: ['c_map = [0,2,3,1]', 'gateup_input: FP8 [4,256]'], zh: ['c_map = [0,2,3,1]', 'gateup_input: FP8 [4,256]'], deep: ['c_map', 'atomicAdd', 'complete_route_maps'] },
  4: { values: ['rows=[[256,2,128],[256,2,128]]'], en: ['[[256,2,256],[256,2,256]]', '[[256,2,128],[256,2,128]]'], zh: ['[[256,2,256],[256,2,256]]', '[[256,2,128],[256,2,128]]'], deep: ['problem_sizes1', 'problem_sizes2', 'transpose_problem_sizes=True'] },
  5: { values: ['starts=0,2', 'a1=512', 'b1=32768', 'out1=512', 'unit=elements'], en: ['a_strides1', 'next row', 'H×(2I)÷2', '32,768', 'A1+512', 'C1+512'], zh: ['a_strides1', '下一行', 'H×(2I)÷2', '32,768', 'A1+512', 'C1+512'], deep: ['a_strides1', 'w4a8_get_group_starts.cuh', 'not a byte address'], deepZh: ['a_strides1', 'w4a8_get_group_starts.cuh', '不是字节地址'] },
  6: { values: ['outputFirst=2,3', 'outputShape=[2,256]', 'consumer=StandardDispatcher.combine'], en: ['output[0] first = 1 × (0.25×8 + 0.75×0) = 2', 'output[1] first = 1 × (0.5×2 + 0.5×4) = 3', 'StandardDispatcher.combine', 'topk_weights', 'routed_scaling_factor=1', 'constructed c2'], zh: ['output[0] 首值 = 1 × (0.25×8 + 0.75×0) = 2', 'output[1] 首值 = 1 × (0.5×2 + 0.5×4) = 3', 'StandardDispatcher.combine', 'topk_weights', 'routed_scaling_factor=1', '构造'], deep: ['post_reorder', '0.25×8', 'StandardDispatcher.combine'], deepZh: ['post_reorder', '0.25×8', 'StandardDispatcher.combine'] },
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
    hasSummaryMarker: !!el.querySelector('[data-summary-marker]'),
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
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  return {
    phase: +fig.dataset.animationPhase, finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '), minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, undefinedVars, mechanism, accentPaint,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, counterBottom: counter?.bottom,
    svgHeight: sr.height, documentHeight: document.documentElement.scrollHeight, viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

function checkState(scope, state, lang, width) {
  if (state.counter !== EXPECTED_COUNTER) fail(scope, `counter=${state.counter}, expected ${EXPECTED_COUNTER}`);
  if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch: ${state.aria} vs ${state.captionText}`);
  for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
  for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
  for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
  if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
  if (state.minFont < 10) fail(scope, `phase ${state.phase} font=${state.minFont}`);
  if (width < 600 && (state.controlsBottom > 844 + 1 || state.counterBottom > 844 + 1)) fail(scope, `controls below viewport: ${state.controlsBottom}/${state.counterBottom}`);
  for (const record of state.mechanism) {
    const expected = state.phase < record.at ? 'waiting' : state.phase === record.at && state.phase < state.finalPhase ? 'current' : 'complete';
    if (record.state !== expected) fail(scope, `${record.id} phase ${state.phase} state=${record.state}, expected ${expected}`);
    const highlighted = state.phase === record.at && state.phase < state.finalPhase;
    if (record.highlighted !== highlighted) fail(scope, `${record.id} phase ${state.phase} highlight=${record.highlighted}, expected ${highlighted}`);
    if (record.highlighted && !record.text) fail(scope, `${record.id} phase ${state.phase} has no settled visible text`);
    if (STEP === 3 && record.kind === 'route-map-entry' && record.highlighted && record.rectFill === state.accentPaint) {
      fail(scope, `${record.id} phase ${state.phase} has accent text on an accent background`);
    }
    if (STEP === 4 && record.kind === 'problem-rule' && record.highlighted && record.rectFill === state.accentPaint) {
      fail(scope, `${record.id} phase ${state.phase} has accent text on an accent background`);
    }
    if (STEP === 5 && ['stride-record', 'matrix-starts'].includes(record.kind) && record.highlighted && record.rectFill === state.accentPaint) {
      fail(scope, `${record.id} phase ${state.phase} has accent text on an accent background`);
    }
    if (STEP === 6 && ['c2-row', 'token-output', 'combine-consumer'].includes(record.kind) && record.highlighted && record.rectFill === state.accentPaint) {
      fail(scope, `${record.id} phase ${state.phase} has accent text on an accent background`);
    }
    if (record.at > state.finalPhase) fail(scope, `${record.id} at ${record.at} exceeds final ${state.finalPhase}`);
  }
  if (state.phase === state.finalPhase) {
    if (state.mechanism.some((record) => record.highlighted)) fail(scope, 'stale final highlight');
    for (const required of EXPECTED[STEP].values) {
      if (!state.mechanism.some((record) => record.value?.includes(required))) fail(scope, `missing final value ${required}`);
    }
    for (const required of EXPECTED[STEP][lang]) {
      if (!state.visibleText.includes(required)) fail(scope, `missing final text ${required}`);
    }
    if (STEP === 4 && lang === 'zh') {
      const required = width < 600
        ? ['H=256 个值进 gate/up', 'counts=[2,2] · 每个 expert 一行', 'problem_sizes2 · down → H 个输出']
        : ['H = 256 个值进 gate/up', 'problem_sizes2 · down → H 个输出'];
      for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `missing Chinese stage text ${text}`);
    }
    if (STEP === 3 && !state.mechanism.find((record) => record.id === 'packed-input')?.hasSummaryMarker) {
      fail(scope, 'packed-input final summary has no accent marker');
    }
    if (STEP === 4 && !state.mechanism.find((record) => record.id === 'problem-sizes-2')?.hasSummaryMarker) {
      fail(scope, 'problem-sizes-2 final summary has no accent marker');
    }
    if (STEP === 5) {
      if (!state.mechanism.find((record) => record.id === 'matrix-starts')?.hasSummaryMarker) {
        fail(scope, 'matrix-starts final summary has no accent marker');
      }
      const required = width < 600
        ? ['a_strides1 =', 'b_strides1']
        : ['a_strides1 = b_strides1', 'c_strides1 = s_strides13'];
      for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `missing stride pair ${text}`);
      if (lang === 'zh') {
        const chinese = width < 600
          ? ['A1=输入', 'B1=权重', 'C1=输出', 'int64 = 64 位整数', 'E0：start=0', '每个 int8 槽 2 个权重', '下一行']
          : ['A1 = 输入第一格', 'B1 = 权重第一格', 'C1 = 输出第一格', '每个 int8 槽 2 个权重', 'E0：start=0'];
        for (const text of chinese) if (!state.visibleText.includes(text)) fail(scope, `missing Chinese stage text ${text}`);
      }
    }
    if (STEP === 6) {
      if (!state.mechanism.find((record) => record.id === 'combine-consumer')?.hasSummaryMarker) {
        fail(scope, 'combine-consumer final summary has no accent marker');
      }
      if (lang === 'zh') {
        const chinese = width < 600 ? ['构造的 c2', '首值=', '首值 =', '→ 模型'] : ['构造的 c2', '构造值', '权重', '首值', '→ 模型前向'];
        for (const text of chinese) if (!state.visibleText.includes(text)) fail(scope, `missing Chinese stage text ${text}`);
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
    await page.goto(`${BASE}?step=${STEP}`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=${STEP}`);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}' && document.querySelector('.counter')?.textContent.includes('${EXPECTED_COUNTER}')${width < 600 ? " && document.querySelector('figure.viz svg')?.getAttribute('viewBox')?.startsWith('0 0 300 ')" : ''}`);
    if (entry === 'previous') {
      await page.goto(`${BASE}?step=${STEP - 1}`);
      await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationPhase===f.dataset.animationFinalPhase; })()`);
      await page.press('ArrowRight');
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}' && document.querySelector('.counter')?.textContent.includes('${EXPECTED_COUNTER}')${width < 600 ? " && document.querySelector('figure.viz svg')?.getAttribute('viewBox')?.startsWith('0 0 300 ')" : ''}`);
    }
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
          return records.length > 0 && records.every((record) => {
            const animated = record.querySelector(':scope > g');
            return !!record.textContent.trim() && (!animated || +getComputedStyle(animated).opacity >= 0.95);
          });
        })()`);
        state = await page.evaluate(stateExpression);
      }
      if (NEGATIVE && state.phase === finalPhase) {
        const record = state.mechanism.find((item) => item.id === NEGATIVE_RECORD[STEP]);
        if (record) record.value = 'broken';
      }
      if (NEGATIVE && STEP === 3) {
        const active = state.mechanism.find((item) => item.kind === 'route-map-entry' && item.highlighted);
        if (active) active.rectFill = state.accentPaint;
        const packed = state.mechanism.find((item) => item.id === 'packed-input');
        if (packed) packed.hasSummaryMarker = false;
      }
      if (NEGATIVE && STEP === 4) {
        const active = state.mechanism.find((item) => item.kind === 'problem-rule' && item.highlighted);
        if (active) active.rectFill = state.accentPaint;
        const sizes = state.mechanism.find((item) => item.id === 'problem-sizes-2');
        if (sizes) sizes.hasSummaryMarker = false;
        state.visibleText = state.visibleText.replace('H = 256 个值进 gate/up', 'H = 256 values into gate/up').replace('H=256 个值进 gate/up', 'H=256 into gate/up');
      }
      if (NEGATIVE && STEP === 5) {
        const active = state.mechanism.find((item) => item.kind === 'stride-record' && item.highlighted);
        if (active) active.rectFill = state.accentPaint;
        const starts = state.mechanism.find((item) => item.id === 'matrix-starts');
        if (starts) starts.hasSummaryMarker = false;
        state.visibleText = state.visibleText.replace('A1 = 输入第一格', 'A1 = input first slot').replace('A1=输入', 'A1=input')
          .replace('每个 int8 槽 2 个权重', '2 weights per int8 slot');
      }
      if (NEGATIVE && STEP === 6) {
        const active = state.mechanism.find((item) => ['c2-row', 'token-output'].includes(item.kind) && item.highlighted);
        if (active) active.rectFill = state.accentPaint;
        const consumer = state.mechanism.find((item) => item.id === 'combine-consumer');
        if (consumer) consumer.hasSummaryMarker = false;
        state.visibleText = state.visibleText.replace('routed_scaling_factor=1', 'scale=1')
          .replace('构造的 c2', 'constructed c2').replace('构造值', 'constructed')
          .replace('首值=', 'first=').replace('首值 =', 'first =').replace('权重', 'weight');
      }
      if (!seen.has(state.phase)) {
        seen.add(state.phase);
        states.push(state);
        signatures.add(state.mechanism.map((item) => `${item.id}:${item.state}:${item.value}:${item.highlighted}:${item.text}`).join('|'));
        checkState(scope, state, lang, width);
        if ((lang === 'en' && width === 1440 && entry === 'direct' && !reduced) || (lang === 'zh' && width === 390 && entry === 'direct' && !reduced)) {
          writeFileSync(`${OUT}s${STEP}-${scope}-p${state.phase}.png`, await page.screenshot());
        }
      }
      if (reduced ? seen.has(finalPhase) : seen.size === finalPhase + 1) break;
      await sleep(100);
    }
    if (!seen.has(finalPhase)) fail(scope, `saw ${[...seen]}, missing final ${finalPhase}`);
    if (reduced && states.length !== 1) fail(scope, `reduced states=${states.length}`);
    if (!reduced && signatures.size !== finalPhase + 1) fail(scope, `mechanism changes=${signatures.size}, expected ${finalPhase + 1}`);
    stageEntries.push({ scope, lang, width, height, reduced, entry, states, mechanismChanges: signatures.size });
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
    await page.goto(`${BASE}?step=${STEP}`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=${STEP}`);
    await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationPhase===f.dataset.animationFinalPhase; })()`);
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
    const expectedHeading = lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`;
    if (record.counter !== EXPECTED_COUNTER || !record.heading?.includes(expectedHeading)) fail(scope, `wrong drawer: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font=${record.minStageFont}`);
    const deepRequired = lang === 'zh' && EXPECTED[STEP].deepZh ? EXPECTED[STEP].deepZh : EXPECTED[STEP].deep;
    for (const required of deepRequired) if (!record.text.includes(required)) fail(scope, `deep missing ${required}`);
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
  if (STEP > 1) {
    const previous = [
      { lang: 'en', width: 1440, height: 900 }, { lang: 'en', width: 390, height: 844 },
      { lang: 'zh', width: 1440, height: 900 }, { lang: 'zh', width: 390, height: 844 },
    ];
    for (const config of previous) await stageEntry(config.lang, config.width, config.height, false, 'previous');
  }
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  base: BASE, capturedAt: new Date().toISOString(), step: STEP, totalSteps: TOTAL_STEPS,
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
