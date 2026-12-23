import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const STEP = Number(process.env.STEP || 1);
const BASE = process.env.BASE || 'http://localhost:5128/learning-sglang/ml-sys/ch/54-unsloth-dynamic-loading/';
const PREVIOUS = process.env.PREVIOUS || 'http://localhost:5128/learning-sglang/ml-sys/ch/53-bitsandbytes-loading/';
const OUT = (process.env.OUT || new URL(`../.bot/out/ml54-step${STEP}-audit/`, import.meta.url).pathname).replace(/\/?$/, '/');
const NEGATIVE = process.env.NEGATIVE === '1';
const TOTAL = 2;
const COUNTER = `0${STEP} / 0${TOTAL}`;
const PAGE = `${BASE}?step=${STEP}`;
const FINAL_PHASE = 7;
mkdirSync(OUT, { recursive: true });
let browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);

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
    rectStroke: el.querySelector(':scope > rect') ? getComputedStyle(el.querySelector(':scope > rect')).stroke : null,
    rectWidth: el.querySelector(':scope > rect') ? Number(el.querySelector(':scope > rect').getAttribute('width')) : null,
    hasSummaryMarker: !!el.querySelector('[data-summary-marker]'),
  }));
  const roadmap = [...fig.querySelectorAll('[data-record^="roadmap-"]')].map((el) => ({
    id: el.getAttribute('data-record'), state: el.getAttribute('data-state'), value: el.getAttribute('data-values'),
  }));
  const probe = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  probe.style.fill = 'var(--accent)'; svg.appendChild(probe);
  const accentPaint = getComputedStyle(probe).fill;
  probe.style.fill = 'var(--eos)';
  const wrongPaint = getComputedStyle(probe).fill;
  probe.remove();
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
    overflow, overlaps, undefinedVars, mechanism, roadmap, accentPaint, wrongPaint, loopVisible,
    rowIds: [...svg.querySelectorAll('[data-packed-row]')].map((el) => +el.getAttribute('data-packed-row')),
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
  for (const record of state.mechanism) {
    const expected = state.phase < record.at ? 'waiting' : state.phase === record.at && state.phase < state.finalPhase ? 'current' : 'complete';
    if (record.state !== expected) fail(scope, `${record.id} phase ${state.phase} state=${record.state}, expected ${expected}`);
    const highlighted = state.phase === record.at && state.phase < state.finalPhase;
    if (record.highlighted !== highlighted) fail(scope, `${record.id} phase ${state.phase} highlight=${record.highlighted}, expected ${highlighted}`);
    if (record.highlighted && !record.text) fail(scope, `${record.id} phase ${state.phase} has no settled visible text`);
    if (state.phase < record.at && record.value !== 'pending') fail(scope, `${record.id} phase ${state.phase} leaked future values`);
    if (state.phase >= record.at && record.value === 'pending') fail(scope, `${record.id} phase ${state.phase} kept pending values`);
    if (record.kind === 'memory-comparison' && record.highlighted && record.rectFill === state.accentPaint) fail(scope, 'comparison has accent text on accent background');
    if (STEP === 2 && (record.id === 'old-gate' || record.id === 'old-up') && state.phase >= record.at && record.rectStroke !== state.wrongPaint) {
      fail(scope, `${record.id} phase ${state.phase} changed old-slice colour to ${record.rectStroke}`);
    }
    if (record.at > state.finalPhase) fail(scope, `${record.id} at ${record.at} exceeds final ${state.finalPhase}`);
  }
  if (state.phase === state.finalPhase) {
    if (state.mechanism.some((record) => record.highlighted)) fail(scope, 'stale final highlight');
    if (STEP === 1) {
      const values = ['memoryGB=7.27', 'memoryGB=2.86', 'memoryGB=3.17', 'extraGB=0.31', 'savedGB=4.1', 'savedPercent=56',
        'extraSkips=model.layers.1.mlp,model.layers.3.mlp,model.layers.30.mlp', 'count=7', 'method=UnquantizedLinearMethod', 'next=gate_up-offsets'];
      for (const required of values) if (!state.mechanism.some((record) => record.value?.includes(required))) fail(scope, `missing final value ${required}`);
      for (const required of ['0.31', '4.10', '56%']) if (!state.visibleText.includes(required)) fail(scope, `missing final text ${required}`);
      if (!state.visibleText.includes(lang === 'zh' ? '其他 linear 层' : 'other linear layers')) fail(scope, 'missing linear-layer scope');
      const viewportRequired = width < 600
        ? ['lm_head', 'merger', 'multi_modal_projector', 'modality_projection', 'model.layers.{1,3,30}.mlp']
        : ['PHI-4-MINI-INSTRUCT', 'PHI-4-MINI-INSTRUCT-BNB-4BIT', 'PHI-4-MINI-INSTRUCT-UNSLOTH-BNB-4BIT',
          'model.layers.1.mlp', 'model.layers.3.mlp', 'model.layers.30.mlp', lang === 'zh' ? '3 图片 → 数字' : '3 IMAGE → numbers'];
      for (const required of viewportRequired) if (!state.visibleText.includes(required)) fail(scope, `missing viewport text ${required}`);
      if (!state.mechanism.find((record) => record.id === 'cost-handoff')?.hasSummaryMarker) fail(scope, 'cost handoff has no accent marker');
      const widths = width < 600
        ? { 'memory-original': 181.75, 'memory-bnb': 71.5, 'memory-dynamic': 79.25 }
        : { 'memory-original': 290.8, 'memory-bnb': 114.4, 'memory-dynamic': 126.8 };
      for (const [id, expected] of Object.entries(widths)) {
        const actual = state.mechanism.find((record) => record.id === id)?.rectWidth;
        if (Math.abs(actual - expected) > 0.001) fail(scope, `${id} width=${actual}, expected ${expected}`);
      }
    } else {
      const oldGate = state.mechanism.find((record) => record.id === 'old-gate');
      const oldUp = state.mechanism.find((record) => record.id === 'old-up');
      const expectedOldGate = 'rule=logical-as-packed;call=1;sourceOwner=gate;sourceStart=0;sourceSize=4;destinationStart=0;destinationSize=4';
      const expectedOldUp = 'rule=logical-as-packed;call=2;sourceOwner=gate;sourceStart=4;sourceSize=4;destinationOwner=up;destinationStart=4;destinationSize=4;finalGate=qweight[0:8];finalUp=EMPTY;emptyRows=8';
      if (oldGate?.value !== expectedOldGate) fail(scope, `old-gate record=${oldGate?.value}`);
      if (oldUp?.value !== expectedOldUp) fail(scope, `old-up record=${oldUp?.value}`);
      const values = ['shape=8,4', 'outputSizes=4,4', 'logicalValues=32', 'packFactor=2', 'constructed=true',
        'quantStateCount=1', 'packedRows=16', 'bnbShardOffsets=0,16', 'sourceOwner=gate', 'destinationOwner=up',
        'finalGate=qweight[0:8]', 'finalUp=EMPTY', 'emptyRows=8',
        'packedRowsPerLogicalRow=2', 'gateStart=0', 'gateSize=8', 'upStart=8', 'upSize=8',
        'slice=qweight[0:16]', 'matmulCount=1', 'shape0=8', 'outputColumns=0:8', 'consumer=SiluAndMul', 'downstream=down_proj'];
      for (const required of values) if (!state.mechanism.some((record) => record.value?.includes(required))) fail(scope, `missing final value ${required}`);
      const requiredText = ['32', '16', '[0:8]', '[8:16]', '[0:4]', '[4:8]', '8×4÷2=16', 'EMPTY', 'SiluAndMul', 'down_proj', 'out[:,0:8]', 'QuantState',
        lang === 'zh' ? '源码重放' : 'source replay', lang === 'zh' ? '当前规则' : 'CURRENT'];
      for (const required of requiredText) if (!state.visibleText.includes(required)) fail(scope, `missing final text ${required}`);
      if (state.visibleText.includes(lang === 'zh' ? '规划第 2 步' : 'Planned Step 2')) fail(scope, 'stale planned Step 2 handoff');
      if (!state.mechanism.find((record) => record.id === 'gateup-apply')?.hasSummaryMarker) fail(scope, 'apply handoff has no accent marker');
      const expectedRows = Array.from({ length: 16 }, (_, index) => index);
      if (state.rowIds.length !== 32 || expectedRows.some((id) => state.rowIds.filter((value) => value === id).length !== 2)) {
        fail(scope, `packed row IDs=${JSON.stringify(state.rowIds)}`);
      }
      const widths = width < 600
        ? { 'old-gate': 64, 'old-up': 64, 'new-gate': 124, 'new-up': 124 }
        : { 'old-gate': 100, 'old-up': 100, 'new-gate': 196, 'new-up': 196 };
      for (const [id, expected] of Object.entries(widths)) {
        const actual = state.mechanism.find((record) => record.id === id)?.rectWidth;
        if (Math.abs(actual - expected) > 0.001) fail(scope, `${id} width=${actual}, expected ${expected}`);
      }
    }
    if (width >= 600) {
      for (let i = 1; i <= 5; i++) {
        const expected = i <= TOTAL ? 'implemented' : 'planned';
        const actual = state.roadmap.find((record) => record.id === `roadmap-${i}`)?.state;
        if (actual !== expected) fail(scope, `roadmap-${i} state=${actual}, expected ${expected}`);
      }
    } else {
      const summary = lang === 'zh' ? '地图 · 下一步：图片 → 数字 · 5 步' : 'MAP · NEXT: IMAGE → NUMBERS · 5 STEPS';
      if (!state.visibleText.includes(summary)) fail(scope, `missing phone roadmap ${summary}`);
    }
    for (const forbidden of ['Gemma-3', 'SigLIP', 'MMLU']) if (state.visibleText.includes(forbidden)) fail(scope, `unexplained roadmap term ${forbidden}`);
  }
}

async function stageEntry(lang, width, height, reduced = false, entry = 'direct') {
  const scope = `${entry}-${lang}-${width}${reduced ? '-reduced' : ''}`;
  console.log(`stage ${scope}`);
  const page = await browser.tab({ width, height, mobile: width < 600 });
  const states = [];
  const seen = new Set();
  const signatures = new Set();
  try {
    if (reduced) await page.setReducedMotion(true);
    await page.goto(BASE);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    if (entry === 'previous') {
      const previousCounter = STEP === 1 ? '06 / 06' : '01 / 02';
      await page.goto(STEP === 1 ? `${PREVIOUS}?step=6` : `${BASE}?step=${STEP - 1}`);
      await waitFor(page, `document.querySelector('.counter')?.textContent.includes('${previousCounter}') && document.querySelector('figure.viz')?.dataset.animationStep === '${STEP === 1 ? 5 : STEP - 2}'`);
      await sleep(400);
      await page.press('ArrowRight');
    } else {
      await page.goto(PAGE);
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}' && document.querySelector('.counter')?.textContent.includes('${COUNTER}')${width < 600 ? " && document.querySelector('figure.viz svg')?.getAttribute('viewBox')?.startsWith('0 0 300 ')" : ''}`);
    if (reduced) await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationPhase===f.dataset.animationFinalPhase; })()`);
    const start = Date.now();
    while (Date.now() - start < 30000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('stage missing');
      if (!seen.has(state.phase)) await sleep(350);
      state = await page.evaluate(stateExpression);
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
      if (NEGATIVE && state.phase === 4) {
        const comparison = state.mechanism.find((item) => item.id === 'memory-comparison');
        if (comparison) comparison.rectFill = state.accentPaint;
      }
      if (NEGATIVE && state.phase === FINAL_PHASE) {
        for (const record of state.mechanism) record.value = 'broken';
        const handoff = state.mechanism.find((item) => item.id === (STEP === 1 ? 'cost-handoff' : 'gateup-apply'));
        if (handoff) handoff.hasSummaryMarker = false;
        const roadmap = state.roadmap.find((item) => item.id === `roadmap-${STEP + 1}`);
        if (roadmap) roadmap.state = STEP === 1 ? 'implemented' : 'planned';
        if (state.reducedMotion) state.loopVisible = true;
        if (STEP === 1) {
          state.visibleText = state.visibleText.replaceAll('model.layers.1.mlp', '').replaceAll('other linear layers', 'all layers')
            .replace('3 IMAGE → numbers', 'Gemma-3 · SigLIP · MMLU').replace('4.10', '4.11')
            .replace(lang === 'zh' ? '规划第 2 步' : 'Planned Step 2', lang === 'zh' ? '下一步' : 'Next');
          const original = state.mechanism.find((item) => item.id === 'memory-original');
          if (original) original.rectWidth = 1;
        } else {
          state.visibleText = state.visibleText.replaceAll('[0:8]', '[0:9]').replace('out[:,0:8]', 'out[:,0:9]')
            .replace('EMPTY', 'FILLED').replace('SiluAndMul', 'MissingConsumer')
            .replace(lang === 'zh' ? '当前规则' : 'CURRENT', 'Gemma-3 · SigLIP · MMLU');
          state.rowIds = [];
          const gate = state.mechanism.find((item) => item.id === 'new-gate');
          if (gate) gate.rectWidth = 1;
          const oldUp = state.mechanism.find((item) => item.id === 'old-up');
          if (oldUp) oldUp.rectStroke = state.accentPaint;
        }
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
      if (reduced ? seen.has(FINAL_PHASE) : seen.size === FINAL_PHASE + 1) break;
      await sleep(100);
    }
    if (!seen.has(FINAL_PHASE)) fail(scope, `saw ${[...seen]}, missing final ${FINAL_PHASE}`);
    if (reduced && states.length !== 1) fail(scope, `reduced states=${states.length}`);
    if (!reduced && signatures.size !== FINAL_PHASE + 1) fail(scope, `mechanism changes=${signatures.size}, expected ${FINAL_PHASE + 1}`);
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
    await waitFor(page, `(() => { const f=document.querySelector('figure.viz'); return f && f.dataset.animationPhase===f.dataset.animationFinalPhase && document.querySelector('.counter')?.textContent.includes('${COUNTER}'); })()`);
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
    const required = STEP === 1
      ? (lang === 'zh'
        ? ['56.40%', '第 2 步的打包行 offset 计算', '四个跳过名称分成两行完整保留', '其他 linear 层 → BNB', '不在本步深入展开']
        : ['56.40%', "Step 2's packed-row offset calculation", 'all four baseline skip identities on two lines', 'other linear layers → BNB', 'Not expanded in this deep dive'])
      : (lang === 'zh'
        ? ['16 个打包行 ÷ 8 个逻辑输出行 = 2', '[0:8]', '[8:16]', '旧规则的来源到目标复制', '一次矩阵乘法', 'SiluAndMul', 'linear.py:166-178', '不在本步深入展开']
        : ['16 packed rows ÷ 8 logical output rows = 2', '[0:8]', '[8:16]', 'old source-to-destination copies', 'One matmul', 'SiluAndMul', 'linear.py:166-178', 'Not expanded in this deep dive']);
    for (const text of required) if (!record.text.includes(text)) fail(scope, `deep missing ${text}`);
    if (record.text.includes('56.41%')) fail(scope, 'stale exact percentage 56.41%');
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
  for (const config of [
    { lang: 'en', width: 1440, height: 900 }, { lang: 'zh', width: 1440, height: 900 }, { lang: 'zh', width: 390, height: 844 },
  ]) await stageEntry(config.lang, config.width, config.height, false, 'previous');
  await browser.close();
  browser = await launch({ port: 0 });
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  base: BASE, previous: PREVIOUS, capturedAt: new Date().toISOString(), step: STEP, totalSteps: TOTAL,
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
