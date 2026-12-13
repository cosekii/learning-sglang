import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4983/learning-sglang/ml-sys/ch/43-shape-stride-layout/';
const STEP = Number(process.env.STEP || 2);
if (![2, 3, 4].includes(STEP)) throw new Error('STEP must be 2, 3 or 4');
const TOTAL = Number(process.env.TOTAL || STEP);
const FINAL_PHASE = { 2: 5, 3: 5, 4: 6 }[STEP];
const OUT = new URL('../.bot/out/ml43-audit/', import.meta.url).pathname;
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
  const rowStartCollisions = [];
  for (const el of [...svg.querySelectorAll('[data-row-start]')].filter(shown)) {
    const a = el.getBoundingClientRect();
    for (const cell of [...svg.querySelectorAll('[data-container^="physical-"]')].filter(shown)) {
      const b = cell.getBoundingClientRect();
      const x = Math.min(a.right, b.right) - Math.max(a.left, b.left);
      const y = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
      if (x > 0.1 && y > 0.1) rowStartCollisions.push({ text: el.textContent.trim(), cell: cell.dataset.container, x, y });
    }
  }
  const mechanism = [...fig.querySelectorAll('[data-mech]')].map((el) => ({
    kind: el.getAttribute('data-mech'), id: el.getAttribute('data-id') || el.getAttribute('data-mech'),
    state: el.getAttribute('data-state'), text: el.textContent.replace(/\\s+/g, ' ').trim(),
  }));
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)\\)/);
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
    overflow, overlaps, footnoteCollisions, containment, rowStartCollisions, undefinedVars, firstFill, mechanism,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    counterBottom: counter?.bottom,
    svgHeight: sr.height,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

function expectedMechanism(step, phase, reduced) {
  if (step === 2) return {
    original: 12, transpose: reduced || phase >= 1 ? 12 : 0, strides: reduced || phase >= 2 ? 1 : 0,
    worked: reduced || phase >= 3 ? 1 : 0, copy: reduced || phase >= 4 ? 1 : 0, next: 0,
    matchedTranspose: reduced || phase >= 3 ? 1 : 0, matchedStorage: reduced || phase >= 3 ? 1 : 0,
  };
  if (step === 3) return {
    logical: 64, physical: reduced || phase >= 2 ? 64 : 0, tile: reduced || phase >= 1 ? 1 : 0,
    strides: reduced || phase >= 3 ? 1 : 0, worked: reduced || phase >= 4 ? 1 : 0, next: phase === 5 ? 1 : 0,
    matchedLogical: reduced || phase >= 4 ? 1 : 0, matchedPhysical: reduced || phase >= 4 ? 1 : 0,
  };
  return {
    plain: reduced || phase >= 1 ? 64 : 0, conflict: reduced || phase >= 2 ? 1 : 0,
    xor: reduced || phase >= 3 ? 64 : 0, parallel: reduced || phase >= 5 ? 1 : 0, next: phase === 6 ? 1 : 0,
    matchedPlain: reduced || phase >= 1 ? 8 : 0, matchedXor: reduced || phase >= 4 ? 8 : 0,
  };
}

async function stageEntry(lang, width, height, entry, reduced = false) {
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
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 2}'`);
      await sleep(800);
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
        for (const item of state.rowStartCollisions) fail(scope, `phase ${state.phase} row-start/cell collision ${JSON.stringify(item)}`);
        for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
        if (state.firstFill === 'rgb(0, 0, 0)') fail(scope, 'shape fell back to black');
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1)) {
          fail(scope, `controls below viewport controls=${state.controlsBottom} counter=${state.counterBottom} height=${height}`);
        }
        const expected = expectedMechanism(STEP, state.phase, reduced);
        const count = (kind) => state.mechanism.filter((m) => m.kind === kind).length;
        const matched = (kind) => state.mechanism.filter((m) => m.kind === kind && m.state === 'matched').length;
        if (STEP === 2) {
          for (const kind of ['original', 'transpose', 'strides', 'worked', 'copy', 'next']) if (count(kind) !== expected[kind]) fail(scope, `phase ${state.phase} ${kind}=${count(kind)}, expected ${expected[kind]}`);
          if (matched('transpose') !== expected.matchedTranspose || matched('storage') !== expected.matchedStorage) fail(scope, `phase ${state.phase} matched pair`);
          if (state.phase === 0 && count('transpose')) fail(scope, 'negative control: transpose appeared early');
          if (state.phase === FINAL_PHASE) for (const required of ['shape = (4, 3)', 'strides = (1, 4)', 'slot(1, 2)', '= 9', '20', '0']) {
            if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
          }
        } else if (STEP === 3) {
          for (const kind of ['logical', 'physical', 'tile', 'strides', 'worked', 'next']) if (count(kind) !== expected[kind]) fail(scope, `phase ${state.phase} ${kind}=${count(kind)}, expected ${expected[kind]}`);
          if (matched('logical') !== expected.matchedLogical || matched('physical') !== expected.matchedPhysical) fail(scope, `phase ${state.phase} matched pair`);
          if (state.phase === FINAL_PHASE) {
            for (const required of ['(4, 2, 2, 4)', '(16, 4, 8, 1)', '11', '7', '0×16 + 1×4 + 0×8 + 3×1 = 7']) {
              if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
            }
            for (const kind of ['logical', 'physical']) {
              const dashed = state.mechanism.filter((m) => m.kind === kind && m.state === 'column-read');
              if (dashed.length !== 7) fail(scope, `final ${kind} dashed column count ${dashed.length}, expected 7`);
            }
            const physicalColumn = state.mechanism.filter((m) => m.kind === 'physical' && (m.state === 'column-read' || m.state === 'matched')).map((m) => Number(m.id)).sort((a, b) => a - b).join(',');
            if (physicalColumn !== '3,7,19,23,35,39,51,55') fail(scope, `final physical column ${physicalColumn}`);
          }
        } else {
          for (const kind of ['plain', 'conflict', 'xor', 'parallel', 'next']) if (count(kind) !== expected[kind]) fail(scope, `phase ${state.phase} ${kind}=${count(kind)}, expected ${expected[kind]}`);
          if (matched('plain') !== expected.matchedPlain || matched('xor') !== expected.matchedXor) fail(scope, `phase ${state.phase} matched selected reads`);
          if (state.phase === FINAL_PHASE) for (const required of ['3, 2, 1, 0, 7, 6, 5, 4', '8', '1', 'cell 43', 'lane ID', 'fragment slot']) {
            if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
          }
        }
        if (state.phase === FINAL_PHASE || (state.phase === 2 && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)))) {
          writeFileSync(`${OUT}s${STEP}-${scope}-${state.phase === FINAL_PHASE ? 'final' : 'mid'}.png`, await page.screenshot());
        }
      }
      if (seen.has(FINAL_PHASE) || (reduced && seen.size)) break;
      await sleep(80);
    }
    if (!reduced && seen.size !== FINAL_PHASE + 1) fail(scope, `expected ${FINAL_PHASE + 1} phases, got ${[...seen]}`);
    if (reduced && (!seen.has(FINAL_PHASE) || states.length !== 1)) fail(scope, 'reduced motion did not land directly on final phase');
    if (signatures.size < (reduced ? 1 : FINAL_PHASE + 1)) fail(scope, 'mechanism evidence did not change');
    stageEntries.push({ scope, lang, width, height, entry, reduced, mechanismChanges: signatures.size, states });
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
    { lang: 'en', width: 1440, height: 900, entry: 'direct' },
    { lang: 'en', width: 1440, height: 900, entry: 'previous' },
    { lang: 'zh', width: 1440, height: 900, entry: 'direct' },
    { lang: 'zh', width: 1440, height: 900, entry: 'previous' },
    { lang: 'zh', width: 360, height: 844, entry: 'direct' },
    { lang: 'zh', width: 390, height: 844, entry: 'direct' },
    { lang: 'zh', width: 390, height: 844, entry: 'previous' },
    { lang: 'zh', width: 430, height: 844, entry: 'direct' },
    { lang: 'en', width: 360, height: 844, entry: 'direct' },
    { lang: 'en', width: 390, height: 844, entry: 'direct' },
    { lang: 'en', width: 430, height: 844, entry: 'direct' },
    { lang: 'en', width: 1440, height: 900, entry: 'direct', reduced: true },
    { lang: 'zh', width: 390, height: 844, entry: 'direct', reduced: true },
  ];
  for (const config of configs) await stageEntry(config.lang, config.width, config.height, config.entry, !!config.reduced);
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  step: STEP,
  totalSteps: TOTAL,
  entryMatrixNote: `Direct ?step=${STEP} and previous-step ArrowRight entries are covered for English desktop, Chinese desktop and Chinese 390px.`,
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
