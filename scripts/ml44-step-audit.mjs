import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4988/learning-sglang/ml-sys/ch/44-named-axes-layout/';
const STEP = Number(process.env.STEP || 1);
if (![1, 2, 3].includes(STEP)) throw new Error('STEP must be 1, 2 or 3');
const TOTAL = Number(process.env.TOTAL || 1);
const FINAL_PHASE = 5;
const OUT = new URL('../.bot/out/ml44-audit/', import.meta.url).pathname;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
const counterText = `0${STEP} / 0${TOTAL}`;

async function waitFor(page, expression, timeout = 15000) {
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
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity < 0.05) return false;
    }
    return true;
  };
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter(shown).map((el) => {
    const r = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    return { text: el.textContent.trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom,
      size: parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1) };
  });
  const overflow = texts.filter((r) => r.left < sr.left - 1 || r.right > sr.right + 1 || r.top < sr.top - 1 || r.bottom > sr.bottom + 1)
    .map((r) => ({ text: r.text, left: r.left - sr.left, right: r.right - sr.right, top: r.top - sr.top, bottom: r.bottom - sr.bottom }));
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (x > 1 && y > 1) overlaps.push([a.text, b.text, x, y]);
  }
  const footnoteCollisions = [];
  const shapes = [...svg.querySelectorAll('rect, path, line, circle, polygon, polyline, ellipse')].filter(shown).map((el) => el.getBoundingClientRect());
  for (const el of [...svg.querySelectorAll('text.footnote')].filter(shown)) {
    const a = el.getBoundingClientRect();
    for (const b of shapes) {
      const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (x > 1 && y > 1) footnoteCollisions.push({ text: el.textContent.trim(), x, y });
    }
  }
  const containment = [];
  for (const el of [...svg.querySelectorAll('[data-inside]')].filter(shown)) {
    const container = svg.querySelector('[data-container="' + el.dataset.inside + '"]');
    if (!container) { containment.push({ text: el.textContent.trim(), error: 'missing container' }); continue; }
    const r = el.getBoundingClientRect(), c = container.getBoundingClientRect();
    const amount = Math.max(c.left - r.left, r.right - c.right, c.top - r.top, r.bottom - c.bottom, 0);
    if (amount > 0.1) containment.push({ text: el.textContent.trim(), amount });
  }
  const slotTextCollisions = [];
  const slotShapes = [...svg.querySelectorAll('rect[data-mech="slot"]')].filter(shown);
  for (const el of [...svg.querySelectorAll('text')].filter(shown)) {
    const a = el.getBoundingClientRect();
    for (const shape of slotShapes) {
      const b = shape.getBoundingClientRect();
      const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (x > 1 && y > 1) slotTextCollisions.push({ text: el.textContent.trim(), slot: shape.dataset.id, x, y });
    }
  }
  const mechanism = [...fig.querySelectorAll('[data-mech]')].map((el) => ({
    kind: el.getAttribute('data-mech'), id: el.getAttribute('data-id') || el.getAttribute('data-mech'),
    state: el.getAttribute('data-state'), text: el.textContent.replace(/\\s+/g, ' ').trim(),
  }));
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\((--[^,)]+)\)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const firstFill = fig.querySelector('rect') ? getComputedStyle(fig.querySelector('rect')).fill : null;
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  return {
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, footnoteCollisions, containment, slotTextCollisions, undefinedVars, firstFill, mechanism,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    counterBottom: counter?.bottom,
    svgHeight: sr.height,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

function expectedMechanism(phase, reduced, phone = false) {
  if (STEP === 3) return {
    'mesh-r': 4,
    'mesh-o': 4,
    'r-four': 1,
    'r-four-detail': phone ? 1 : 0,
    replica: reduced || phase >= 1 ? 1 : 0,
    'r-count': reduced || phase >= 2 ? 1 : 0,
    offset: reduced || phase >= 3 ? 1 : 0,
    'o-count': reduced || phase >= 4 ? 1 : 0,
    recap: phase === 5 ? 1 : 0,
    addedR: reduced || phase >= 1 ? 1 : 0,
    addedO: reduced || phase >= 3 ? 1 : 0,
    emptyO: reduced || phase >= 3 ? 1 : 0,
  };
  if (STEP === 2) return {
    logical: 64,
    lane: reduced || phase >= 1 ? 32 : 0,
    slot: reduced || phase >= 1 ? 64 : 0,
    'row-map': reduced || phase >= 2 ? 1 : 0,
    'lane-map': reduced || phase >= 3 ? 1 : 0,
    'slot-map': reduced || phase >= 4 ? 1 : 0,
    result: reduced || phase >= 4 ? 1 : 0,
    next: phase === 5 ? 1 : 0,
    matchedLogical: reduced || phase >= 2 ? 1 : 0,
    ownerLane: reduced || phase >= 3 ? 1 : 0,
    matchedSlot: reduced || phase >= 4 ? 1 : 0,
  };
  return {
    linear: 128,
    tmem: reduced || phase >= 1 ? 64 : 0,
    dimensions: reduced || phase >= 1 ? 1 : 0,
    accumulator: reduced || phase >= 2 ? 1 : 0,
    mapping: reduced || phase >= 3 ? 1 : 0,
    next: phase === 5 ? 1 : 0,
    matchedLinear: reduced || phase >= 3 ? 1 : 0,
    matchedTmem: reduced || phase >= 4 ? 1 : 0,
  };
}

async function stageEntry(lang, width, height, reduced = false, entry = 'direct') {
  const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  const signatures = new Set();
  try {
    const url = `${BASE}?step=${entry === 'previous' ? STEP - 1 : STEP}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    if (entry === 'previous') {
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '${STEP - 2}' && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 18000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (!seen.has(state.phase)) {
        await sleep(400);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        signatures.add(state.mechanism.map((m) => `${m.kind}:${m.id}:${m.state}:${m.text}`).join('|'));
        if (state.counter !== counterText) fail(scope, `counter ${state.counter}, expected ${counterText}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        for (const item of state.footnoteCollisions) fail(scope, `phase ${state.phase} footnote collision ${JSON.stringify(item)}`);
        for (const item of state.containment) fail(scope, `phase ${state.phase} containment ${JSON.stringify(item)}`);
        for (const item of state.slotTextCollisions) fail(scope, `phase ${state.phase} text-slot collision ${JSON.stringify(item)}`);
        for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
        if (state.firstFill === 'rgb(0, 0, 0)') fail(scope, 'shape fell back to black');
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1)) {
          fail(scope, `controls below viewport controls=${state.controlsBottom} counter=${state.counterBottom} height=${height}`);
        }
        const expected = expectedMechanism(state.phase, reduced, width < 600);
        const count = (kind) => state.mechanism.filter((m) => m.kind === kind).length;
        const matched = (kind) => state.mechanism.filter((m) => m.kind === kind && m.state === 'matched').length;
        const owner = (kind) => state.mechanism.filter((m) => m.kind === kind && m.state === 'owner').length;
        const added = (kind) => state.mechanism.filter((m) => m.kind === kind && m.state === 'added').length;
        const empty = (kind) => state.mechanism.filter((m) => m.kind === kind && m.state === 'empty').length;
        const kinds = STEP === 1 ? ['linear', 'tmem', 'dimensions', 'accumulator', 'mapping', 'next'] : STEP === 2 ? ['logical', 'lane', 'slot', 'row-map', 'lane-map', 'slot-map', 'result', 'next'] : ['mesh-r', 'mesh-o', 'r-four', 'r-four-detail', 'replica', 'r-count', 'offset', 'o-count', 'recap'];
        for (const kind of kinds) {
          if (count(kind) !== expected[kind]) fail(scope, `phase ${state.phase} ${kind}=${count(kind)}, expected ${expected[kind]}`);
        }
        if (STEP === 1 && (matched('linear') !== expected.matchedLinear || matched('tmem') !== expected.matchedTmem)) fail(scope, `phase ${state.phase} selected coordinate mismatch`);
        if (STEP === 2 && (matched('logical') !== expected.matchedLogical || owner('lane') !== expected.ownerLane || matched('slot') !== expected.matchedSlot)) fail(scope, `phase ${state.phase} fragment selection mismatch`);
        if (STEP === 3 && (added('mesh-r') !== expected.addedR || added('mesh-o') !== expected.addedO || empty('mesh-o') !== expected.emptyO)) fail(scope, `phase ${state.phase} replication/offset state mismatch`);
        const requiredFinal = STEP === 1 ? ['128', '512', '256', '35@m', '2@TLane', '3@TCol', 'cell 43', 'lane ID', 'fragment slot'] : STEP === 2 ? ['64', '32', '43', '5×8+3', '8÷2=4', '0,1→0', '5×4+1', '21@laneid', '1@reg', '0–63', 'TMEM', 'slot'] : lang === 'zh' ? ['R[4:32@TLane]', 'r=0,1,2,3', '0,32,64,96', '4 个副本', 'R[2:1@gpuid_x]', 'O[1@gpuid_x]', '2×8+3=19', '(0,1)', '(1,1)', 'm=19', 'r=1', '副本', '为空', '不新增副本'] : ['R[4:32@TLane]', 'r=0,1,2,3', '0,32,64,96', '4 copies', 'R[2:1@gpuid_x]', 'O[1@gpuid_x]', '2×8+3=19', '(0,1)', '(1,1)', 'm=19', 'r=1', 'copies', 'copy', 'empty', 'no new copy'];
        if (state.phase === FINAL_PHASE) for (const required of requiredFinal) {
          if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
        }
        if (state.phase === FINAL_PHASE && STEP === 3 && entry === 'previous' && (!state.visibleText.includes('R[4:32@TLane]') || !state.visibleText.includes('r=0,1,2,3') || !state.visibleText.includes('0,32,64,96'))) fail(scope, 'four-copy handoff missing');
        if (state.phase === FINAL_PHASE && STEP === 3 && !state.captionText.includes('GPU mesh')) fail(scope, 'caption leaves the two-copy example unscoped');
        if (state.phase === FINAL_PHASE && STEP === 3 && lang === 'zh' && state.visibleText.includes('same input')) fail(scope, 'English recap leaked into Chinese final');
        if (state.phase === FINAL_PHASE || (state.phase === (STEP === 1 ? 2 : 3) && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)))) {
          writeFileSync(`${OUT}s${STEP}-${scope}-${state.phase === FINAL_PHASE ? 'final' : 'mid'}.png`, await page.screenshot());
        }
      }
      if (seen.has(FINAL_PHASE) || (reduced && seen.size)) break;
      await sleep(80);
    }
    if (!reduced && seen.size !== FINAL_PHASE + 1) fail(scope, `expected ${FINAL_PHASE + 1} phases, got ${[...seen]}`);
    if (reduced && (!seen.has(FINAL_PHASE) || states.length !== 1)) fail(scope, 'reduced motion did not land directly on final phase');
    if (signatures.size < (reduced ? 1 : FINAL_PHASE + 1)) fail(scope, 'mechanism evidence did not change');
    stageEntries.push({ scope, lang, width, height, reduced, entry, mechanismChanges: signatures.size, states });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

async function deepEntry(lang, width, height) {
  const scope = `deep-${lang}-${width}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  try {
    await page.goto(`${BASE}?step=${STEP}`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=${STEP}`);
    await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    const record = await page.evaluate(`(() => {
      const panel = document.querySelector('#deep-panel');
      const body = document.querySelector('.deep-body');
      const br = body.getBoundingClientRect();
      const figures = [...document.querySelectorAll('figure.viz svg text')].filter((el) => getComputedStyle(el).display !== 'none').map((el) => {
        const ctm = el.getScreenCTM();
        return parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1);
      });
      const formulaOverflow = [...body.querySelectorAll('.katex-display')].map((el) => el.scrollWidth - el.clientWidth);
      const mathNodes = [...body.querySelectorAll('.katex')];
      const mathOverflow = mathNodes.map((el) => {
        const r = el.getBoundingClientRect();
        return Math.max(br.left - r.left, r.right - br.right, 0);
      });
      const tableOverflow = [...body.querySelectorAll('table')].map((el) => {
        const r = el.getBoundingClientRect();
        return Math.max(br.left - r.left, r.right - br.right, 0);
      });
      const caption = document.querySelector('.caption');
      const visibleBody = body.cloneNode(true);
      visibleBody.querySelectorAll('.katex-mathml').forEach((el) => el.remove());
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel.open,
        focusInside: panel.contains(document.activeElement),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow, mathOverflow, mathCount: mathNodes.length, tableOverflow,
        rawMath: visibleBody.textContent.includes('$$') || visibleBody.textContent.includes(String.fromCharCode(92, 91)) || visibleBody.textContent.includes(String.fromCharCode(92, 93)),
        katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...figures),
        captionOverflow: caption.scrollHeight - caption.clientHeight,
        heading: body.querySelector('h2')?.textContent,
        counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.counter !== counterText || !record.heading?.includes(lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`)) fail(scope, `wrong drawer step: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    const stage = await page.evaluate(stateExpression);
    for (const item of stage.containment) fail(scope, `drawer-open containment ${JSON.stringify(item)}`);
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${OUT}s${STEP}-${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    const closed = await page.evaluate(`(() => ({ open: document.querySelector('#deep-panel')?.open, focusReturned: document.activeElement?.classList.contains('deep') }))()`);
    if (closed.open || !closed.focusReturned) fail(scope, 'Escape or focus return failed');
    deepEntries.push({ scope, lang, width, height, ...record, tabInside, closed });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

try {
  const configs = [
    { lang: 'en', width: 1440, height: 900 },
    { lang: 'zh', width: 1440, height: 900 },
    { lang: 'zh', width: 360, height: 844 },
    { lang: 'zh', width: 390, height: 844 },
    { lang: 'zh', width: 430, height: 844 },
    { lang: 'en', width: 360, height: 844 },
    { lang: 'en', width: 390, height: 844 },
    { lang: 'en', width: 430, height: 844 },
    { lang: 'en', width: 1440, height: 900, reduced: true },
    { lang: 'zh', width: 390, height: 844, reduced: true },
  ];
  for (const config of configs) await stageEntry(config.lang, config.width, config.height, !!config.reduced);
  if (STEP > 1) for (const config of [configs[0], configs[1], configs[3]]) await stageEntry(config.lang, config.width, config.height, false, 'previous');
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  step: STEP,
  totalSteps: TOTAL,
  entryMatrixNote: STEP === 1 ? 'Single-step draft: direct ?step=1 entries only; no in-chapter previous entry exists.' : 'Direct entries cover every language, viewport and reduced-motion case; previous-step entries also cover English desktop, Chinese desktop and Chinese 390px.',
  stageEntryCount: stageEntries.length,
  stageStateCount,
  reducedStates: stageEntries.filter((entry) => entry.reduced).reduce((sum, entry) => sum + entry.states.length, 0),
  deepEntryCount: deepEntries.length,
  census: { M: stageEntries.every((entry) => entry.reduced || entry.mechanismChanges === FINAL_PHASE + 1) ? 1 : 0, S: 0, F: 0, X: stageEntries.some((entry) => !entry.reduced && entry.mechanismChanges !== FINAL_PHASE + 1) ? 1 : 0 },
  minDesktopFont: Math.min(...stageEntries.filter((entry) => entry.width === 1440).flatMap((entry) => entry.states.map((state) => state.minFont))),
  minPhoneFont: Math.min(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.minFont))),
  maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))),
  stageEntries, deepEntries, failures,
};
writeFileSync(`${OUT}report-s${STEP}.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStateCount, reducedStates: report.reducedStates, deepEntries: deepEntries.length, census: report.census, minDesktopFont: report.minDesktopFont, minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, failures }, null, 2));
if (failures.length) process.exitCode = 1;
