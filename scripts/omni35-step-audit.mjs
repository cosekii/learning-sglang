import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:5135/learning-sglang/omni/ch/35-voxtral-tts/';
const STEP = Number(process.env.STEP || 1);
const TOTAL = Number(process.env.TOTAL || 8);
const NEGATIVE = process.env.NEGATIVE === '1';
const FINAL_PHASE = [4, 3, 6, 5, 5, 6, 6, 4][STEP - 1];
if (!Number.isInteger(FINAL_PHASE)) throw new Error(`No audit expectations for step ${STEP}`);
const OUT = `${(process.env.OUT || new URL(`../.bot/out/${NEGATIVE ? 'omni35-negative' : 'omni35-audit'}/`, import.meta.url).pathname).replace(/\/$/, '')}/`;
const COUNTER = `${String(STEP).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;
const SCENES = ['opening', 'voice', 'codes', 'feedback', 'transport', 'windows', 'equality', 'response'];
const MECHANISMS = {
  1: { transportFrames: [0, 4, 5, 5, 5], transportCodes: [0, 148, 185, 185, 185] },
  2: { voiceRows: [0, 3, 3, 3], voiceCacheDifferent: [false, false, true, true] },
  3: { semanticCode: ['pending', 3, 3, 3, 3, 3, 3], eulerUpdates: [0, 0, 0, 7, 7, 7, 7], generatedCodes: [0, 0, 0, 0, 0, 37, 37] },
  4: { activeCodes: [1, 1, 2, 2, 3, 3], skippedRequests: [0, 0, 0, 2, 2, 2], feedbackVisible: [false, true, true, true, true, true] },
  5: { transportPending: [4, 0, 2, 0, 0, 0], transportMessages: [0, 1, 1, 2, 2, 2] },
  6: { backlogWindows: [0, 0, 0, 0, 2, 4, 4], backlogEmitted: [0, 0, 0, 0, 10, 20, 20] },
  7: { fakeChunks: [0, 0, 1, 2, 2, 3, 3], fakeEmittedSamples: [0, 0, 12, 27, 27, 30, 30] },
  8: { pcmBytes: [0, 48000, 48000, 48000, 48000], wavBytes: [0, 0, 48044, 48044, 48044], responseHeaders: [false, false, false, true, true] },
};
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [], stageEntries = [], deepEntries = [];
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
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter((el) => shown(el) && el.textContent.trim()).map((el) => {
    const r = el.getBoundingClientRect(), ctm = el.getScreenCTM();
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
  const cardOverflow = [];
  for (const group of svg.querySelectorAll('g')) {
    if (!shown(group)) continue;
    const children = [...group.children];
    const rects = children.filter((el) => el.tagName.toLowerCase() === 'rect');
    if (rects.length !== 1 || !shown(rects[0])) continue;
    const card = rects[0].getBoundingClientRect();
    for (const el of children.filter((el) => el.tagName.toLowerCase() === 'text' && shown(el) && el.textContent.trim())) {
      const r = el.getBoundingClientRect();
      const sides = { left: card.left - r.left, right: r.right - card.right, top: card.top - r.top, bottom: r.bottom - card.bottom };
      if (Math.max(...Object.values(sides)) > 1) cardOverflow.push({ text: el.textContent.trim(), ...sides });
    }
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
  const vars = new Set(), blackFallbacks = [], unresolvedColors = [];
  for (const el of svg.querySelectorAll('*')) {
    const computed = getComputedStyle(el);
    for (const name of ['fill', 'stroke']) {
      const source = el.getAttribute(name) || '';
      for (const match of source.matchAll(/var\\((--[^,)]+)\\)/g)) vars.add(match[1]);
      if (shown(el) && source.includes('var(') && computed[name] === 'rgb(0, 0, 0)') blackFallbacks.push({ tag: el.tagName, name });
    }
    if ([computed.fill, computed.stroke, computed.color].some((value) => value.includes('var('))) unresolvedColors.push(el.tagName);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const resolvedVars = Object.fromEntries([...vars].map((name) => [name, getComputedStyle(svg).getPropertyValue(name).trim()]));
  const caption = document.querySelector('.caption'), captionRect = caption?.getBoundingClientRect();
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const buttons = document.querySelector('.controls .buttons');
  const controlItems = [...document.querySelectorAll('.controls .buttons > button, .controls .buttons > a')].map((el) => {
    const r = el.getBoundingClientRect();
    return { text: el.textContent.replace(/\\s+/g, ' ').trim(), width: r.width, top: r.top, bottom: r.bottom, right: r.right };
  }).filter((item) => item.width > 0);
  const controlGap = buttons ? parseFloat(getComputedStyle(buttons).columnGap) || 0 : 0;
  const firstTop = controlItems.length ? Math.min(...controlItems.map((item) => item.top)) : 0;
  const firstRow = controlItems.filter((item) => Math.abs(item.top - firstTop) < 2);
  const firstRowWidth = firstRow.reduce((sum, item) => sum + item.width, 0) + Math.max(0, firstRow.length - 1) * controlGap;
  return {
    step: +fig.dataset.animationStep, phase: +fig.dataset.animationPhase, finalPhase: +fig.dataset.animationFinalPhase,
    scene: svg.dataset.scene, mechanism: { ...svg.dataset },
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), captionText: caption?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: caption ? caption.scrollHeight - caption.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '), minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, cardOverflow, footnoteCollisions, undefinedVars, resolvedVars, blackFallbacks, unresolvedColors,
    firstFill: fig.querySelector('rect') ? getComputedStyle(fig.querySelector('rect')).fill : null,
    backlogRecords: [...svg.querySelectorAll('[data-backlog-window]')].map((el) => ({ id: el.getAttribute('data-backlog-window'), fields: [...el.querySelectorAll('text')].map((text) => text.textContent.trim()) })),
    controlItems, firstRowWidth, documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, controlsRight: controls?.right, counterBottom: counter?.bottom, counterRight: counter?.right,
    captionTop: captionRect?.top, svgBottom: sr.bottom, controlsY: controls?.y, counterY: counter?.y,
    documentHeight: document.documentElement.scrollHeight, viewportHeight: innerHeight, viewportWidth: innerWidth,
  };
})()`;
new Function(stateExpression);

function expectedMechanism(phase) {
  const expected = Object.fromEntries(Object.entries(MECHANISMS[STEP]).map(([name, values]) => [name, String(values[phase])]));
  if (NEGATIVE && phase === (STEP === 6 ? 4 : Math.min(1, FINAL_PHASE))) {
    const name = STEP === 6 ? 'backlogEmitted' : Object.keys(expected)[0];
    expected[name] = `${expected[name]}-negative`;
  }
  return expected;
}

const backlogFields = [
  ['8 = 2 + 6', 'warmup f0,f0', 'new f0…f5'],
  ['6 = 2 + 4', 'old f4,f5', 'new f6…f9'],
  ['8 = 2 + 6', 'old f8,f9', 'new f10…f15'],
  ['6 = 2 + 4', 'old f14,f15', 'new f16…f19'],
];
function checkBacklog(scope, state) {
  if (STEP !== 6) return;
  const ids = state.backlogRecords.map((record) => record.id);
  if (JSON.stringify(ids) !== JSON.stringify(['0', '1', '2', '3'])) fail(scope, `phase ${state.phase} backlog record identity ${ids}`);
  const acquired = state.mechanism.backlogWindows === '4' ? 4 : state.mechanism.backlogWindows === '2' ? 2 : 0;
  state.backlogRecords.forEach((record, i) => {
    const expected = i < acquired ? backlogFields[i] : [`window ${i} · waiting`];
    if (JSON.stringify(record.fields) !== JSON.stringify(expected)) fail(scope, `phase ${state.phase} backlog record ${i} ${JSON.stringify({ actual: record.fields, expected })}`);
  });
}

function checkState(scope, state, lang, width, height, targetPhase) {
  const phase = state.phase;
  if (state.step !== STEP - 1 || phase !== targetPhase || state.finalPhase !== FINAL_PHASE || state.scene !== SCENES[STEP - 1]) {
    fail(scope, `phase identity ${JSON.stringify({ step: state.step, phase, targetPhase, finalPhase: state.finalPhase, scene: state.scene })}`);
  }
  const actual = Object.fromEntries(Object.keys(MECHANISMS[STEP]).map((name) => [name, state.mechanism[name]]));
  const expected = expectedMechanism(targetPhase);
  if (JSON.stringify(actual) !== JSON.stringify(expected)) fail(scope, `phase ${phase} mechanism ${JSON.stringify({ actual, expected })}`);
  checkBacklog(scope, state);
  if (state.counter !== COUNTER) fail(scope, `counter ${state.counter}, expected ${COUNTER}`);
  if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${phase}`);
  for (const item of state.overflow) fail(scope, `phase ${phase} overflow ${JSON.stringify(item)}`);
  for (const item of state.overlaps) fail(scope, `phase ${phase} overlap ${JSON.stringify(item)}`);
  for (const item of state.cardOverflow) fail(scope, `phase ${phase} card overflow ${JSON.stringify(item)}`);
  for (const item of state.footnoteCollisions) fail(scope, `phase ${phase} footnote collision ${JSON.stringify(item)}`);
  for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
  for (const item of state.blackFallbacks) fail(scope, `black colour fallback ${JSON.stringify(item)}`);
  if (state.unresolvedColors.length || state.firstFill === 'rgb(0, 0, 0)') fail(scope, `unresolved/black colours ${JSON.stringify({ unresolved: state.unresolvedColors, firstFill: state.firstFill })}`);
  if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
  if (state.minFont < 10) fail(scope, `phase ${phase} font ${state.minFont}`);
  if (width < 600) {
    if (state.controlsBottom > height + 1 || state.counterBottom > height + 1 || state.controlsRight > width + 1 || state.counterRight > width + 1) {
      fail(scope, `phone controls/counter bounds ${JSON.stringify({ controlsBottom: state.controlsBottom, counterBottom: state.counterBottom, controlsRight: state.controlsRight, counterRight: state.counterRight, width, height })}`);
    }
    if (state.firstRowWidth > width - 24 + 1) fail(scope, `first control row ${state.firstRowWidth}>${width - 24}`);
    if (state.captionTop < state.svgBottom - 1) fail(scope, `phone vertical overlap ${JSON.stringify({ svgBottom: state.svgBottom, captionTop: state.captionTop })}`);
  }
  if (phase === FINAL_PHASE) {
    const common = {
      1: ['185', '400'], 2: [], 3: ['16', '37'], 4: ['EOS/finished', 'retracted', '[4,6]'],
      5: ['74', 'no new message'], 6: ['f0,f0', '20', 'backlog drained'], 7: ['pre-fade', '30', 'full'],
      8: ['48,044', '44', lang === 'zh' ? '本章收尾' : 'CHAPTER CLOSES'],
    }[STEP];
    const required = STEP === 2 ? [...common, ...(width < 600 && lang === 'zh' ? ['extra_key', '不同'] : ['different extra_key'])] : common;
    for (const text of required) if (!state.visibleText.toLowerCase().includes(text.toLowerCase())) fail(scope, `final missing ${text}`);
  }
  return JSON.stringify(actual);
}

async function stageEntry(lang, width, height, entry = 'direct', reduced = false) {
  const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [], signatures = new Set();
  try {
    const startStep = entry === 'previous' ? STEP - 1 : STEP;
    const url = `${BASE}?step=${startStep}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
    if (entry === 'previous') {
      await sleep(500);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
    const phases = reduced ? [FINAL_PHASE] : Array.from({ length: FINAL_PHASE + 1 }, (_, i) => i);
    for (const targetPhase of phases) {
      let state;
      while (!state || state.phase !== targetPhase) {
        await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '${STEP - 1}' && f.dataset.animationPhase === '${targetPhase}'; })()`, 35000);
        await sleep(350);
        state = await page.evaluate(stateExpression);
        if (!state) throw new Error('missing figure');
      }
      states.push(state);
      writeFileSync(`${OUT}s${STEP}-${scope}-p${state.phase}.json`, JSON.stringify(state, null, 2));
      signatures.add(checkState(scope, state, lang, width, height, targetPhase));
      const representative = !reduced && entry === 'direct' && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390));
      if (representative && (states.length === 1 || state.phase === FINAL_PHASE || (STEP === 6 && (state.phase === 4 || state.phase === 5)))) {
        const label = states.length === 1 ? 'early' : state.phase === FINAL_PHASE ? 'final' : `p${state.phase}`;
        writeFileSync(`${OUT}s${STEP}-${scope}-${label}.png`, await page.screenshot());
      }
    }
    if (signatures.size < (reduced ? 1 : 2)) fail(scope, `mechanism signatures ${signatures.size}, expected at least ${reduced ? 1 : 2}`);
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    stageEntries.push({ scope, lang, width, height, entry, reduced, mechanismChanges: signatures.size, states });
    await page.close();
  }
}

async function deepEntry(lang, width, height) {
  const scope = `deep-${lang}-${width}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: true });
  let record;
  try {
    const url = `${BASE}?step=${STEP}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    await sleep(400);
    record = await page.evaluate(`(() => {
      const panel = document.querySelector('#deep-panel'), body = document.querySelector('.deep-body'), br = body.getBoundingClientRect();
      const outside = (el) => { const r = el.getBoundingClientRect(); return Math.max(br.left - r.left, r.right - br.right, 0); };
      const shown = (el) => { for (let n = el; n; n = n.parentElement) { const s = getComputedStyle(n); if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false; } return true; };
      const stageFonts = [...document.querySelectorAll('figure.viz svg text')].filter((el) => shown(el) && el.textContent.trim()).map((el) => {
        const ctm = el.getScreenCTM(); return parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1);
      });
      const visibleBody = body.cloneNode(true); visibleBody.querySelectorAll('.katex-mathml').forEach((el) => el.remove());
      const caption = document.querySelector('.caption');
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: panel.open,
        focusInside: panel.contains(document.activeElement), heading: body.querySelector('h2')?.textContent,
        bodyOverflow: body.scrollWidth - body.clientWidth, documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow: [...body.querySelectorAll('.katex-display')].map((el) => el.scrollWidth - el.clientWidth),
        mathOverflow: [...body.querySelectorAll('.katex')].map(outside), tableOverflow: [...body.querySelectorAll('table')].map(outside),
        rawMath: visibleBody.textContent.includes('$$'), katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: stageFonts.length ? Math.min(...stageFonts) : null, captionOverflow: caption.scrollHeight - caption.clientHeight,
        counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.counter !== COUNTER || !record.heading?.includes(lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`)) fail(scope, `wrong drawer step ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if ([...record.formulaOverflow, ...record.mathOverflow, ...record.tableOverflow].some((n) => n > 1)) fail(scope, `formula/table bounds ${JSON.stringify({ formula: record.formulaOverflow, math: record.mathOverflow, table: record.tableOverflow })}`);
    if (record.rawMath || record.katexErrors) fail(scope, `raw math or KaTeX errors ${JSON.stringify({ rawMath: record.rawMath, katexErrors: record.katexErrors })}`);
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    await page.press('Tab');
    record.tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!record.tabInside) fail(scope, 'Tab escaped drawer');
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    record.escapeClosed = true;
    record.focusReturned = true;
    record.expandedAfter = await page.evaluate(`document.querySelector('button.deep')?.getAttribute('aria-expanded')`);
    if (record.expandedAfter !== 'false') fail(scope, `aria-expanded after Escape ${record.expandedAfter}`);
    writeFileSync(`${OUT}s${STEP}-${scope}.json`, JSON.stringify(record, null, 2));
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    deepEntries.push({ scope, lang, width, height, ...record });
    await page.close();
  }
}

const configs = [
  { lang: 'en', width: 1440, height: 900 }, { lang: 'zh', width: 1440, height: 900 },
  { lang: 'zh', width: 360, height: 844 }, { lang: 'zh', width: 390, height: 844 }, { lang: 'zh', width: 430, height: 844 },
  { lang: 'en', width: 360, height: 844 }, { lang: 'en', width: 390, height: 844 }, { lang: 'en', width: 430, height: 844 },
  { lang: 'en', width: 1440, height: 900, reduced: true }, { lang: 'zh', width: 390, height: 844, reduced: true },
  ...(STEP > 1 ? [{ lang: 'en', width: 1440, height: 900, entry: 'previous' }, { lang: 'zh', width: 1440, height: 900, entry: 'previous' }, { lang: 'zh', width: 390, height: 844, entry: 'previous' }] : []),
];
try {
  for (const config of NEGATIVE ? configs.slice(0, 1) : configs) await stageEntry(config.lang, config.width, config.height, config.entry || 'direct', !!config.reduced);
  if (!NEGATIVE) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const reducedStates = stageEntries.filter((entry) => entry.reduced).reduce((sum, entry) => sum + entry.states.length, 0);
const values = (entries, name) => entries.flatMap((entry) => entry.states.map((state) => state[name])).filter(Number.isFinite);
const desktop = stageEntries.filter((entry) => entry.width === 1440), phone = stageEntries.filter((entry) => entry.width < 600);
const phoneVertical = [360, 390, 430].map((width) => {
  const entries = stageEntries.filter((entry) => entry.width === width);
  return { width, states: values(entries, 'phase').length,
    maxCaptionTop: Math.max(...values(entries, 'captionTop')), maxSvgBottom: Math.max(...values(entries, 'svgBottom')),
    maxControlsBottom: Math.max(...values(entries, 'controlsBottom')), maxCounterBottom: Math.max(...values(entries, 'counterBottom')),
    maxFirstRowWidth: Math.max(...values(entries, 'firstRowWidth')), maxDocumentHeight: Math.max(...values(entries, 'documentHeight')),
    viewportHeight: 844 };
});
const report = { step: STEP, totalSteps: TOTAL, negative: NEGATIVE, base: BASE, stageEntryCount: stageEntries.length, stageStateCount, reducedStates,
  deepEntryCount: deepEntries.length, minDesktopFont: Math.min(...values(desktop, 'minFont')), minPhoneFont: Math.min(...values(phone, 'minFont')),
  maxPhoneControlsBottom: Math.max(...values(phone, 'controlsBottom')), phoneVertical, stageEntries, deepEntries, failures };
writeFileSync(`${OUT}report-s${STEP}.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ step: STEP, stageEntries: stageEntries.length, stageStateCount, reducedStates, deepEntries: deepEntries.length,
  minDesktopFont: report.minDesktopFont, minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, phoneVertical, failures }, null, 2));
if (failures.length) process.exitCode = 1;
