import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:5137/learning-sglang/omni/ch/36-ming-omni-streaming/';
const NEGATIVE = process.env.NEGATIVE === '1';
const TRACK_NEGATIVE = process.env.TRACK_NEGATIVE === '1';
const OUT = `${(process.env.OUT || new URL(`../.bot/out/${NEGATIVE ? 'omni36-step7-negative' : TRACK_NEGATIVE ? 'omni36-step7-track-negative' : 'omni36-step7-audit'}/`, import.meta.url).pathname).replace(/\/$/, '')}/`;
const FINAL_PHASE = 4;
const COUNTER = '07 / 07';
const C4 = { streamTime: 1.269, fullTime: 1.260, streamQps: 1.368, fullQps: 2.990, timeScale: 1.4, qpsScale: 3 };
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
  const barOverlaps = [];
  const barRects = [...svg.querySelectorAll('[data-stream-time-bar], [data-nonstream-time-bar], [data-stream-qps-bar], [data-nonstream-qps-bar], [data-closing-stream-time-bar], [data-closing-nonstream-time-bar], [data-closing-stream-qps-bar], [data-closing-nonstream-qps-bar], [data-stream-time-track], [data-nonstream-time-track], [data-stream-qps-track], [data-nonstream-qps-track], [data-closing-stream-time-track], [data-closing-nonstream-time-track], [data-closing-stream-qps-track], [data-closing-nonstream-qps-track]')]
    .filter((el) => shown(el) && el.getBoundingClientRect().width > 0);
  for (const bar of barRects) {
    const b = bar.getBoundingClientRect();
    for (const text of texts) {
      const x = Math.min(b.right, text.right) - Math.max(b.left, text.left);
      const y = Math.min(b.bottom, text.bottom) - Math.max(b.top, text.top);
      if (x > 1 && y > 1) barOverlaps.push({ bar: bar.getAttributeNames().find((name) => name.startsWith('data-')), text: text.text, x, y });
    }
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
  const closingBars = {};
  for (const name of ['closing-stream-time-bar', 'closing-nonstream-time-bar', 'closing-stream-qps-bar', 'closing-nonstream-qps-bar']) {
    const el = svg.querySelector('[data-' + name + ']');
    closingBars[name] = el ? el.getBoundingClientRect().width / el.getScreenCTM().a : null;
  }
  return {
    step: +fig.dataset.animationStep, phase: +fig.dataset.animationPhase, finalPhase: +fig.dataset.animationFinalPhase,
    scene: svg.dataset.scene, mechanism: { ...svg.dataset }, closingBars,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), captionText: caption?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: caption ? caption.scrollHeight - caption.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '), minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, barOverlaps, cardOverflow, footnoteCollisions, undefinedVars, resolvedVars, blackFallbacks, unresolvedColors,
    firstFill: fig.querySelector('rect') ? getComputedStyle(fig.querySelector('rect')).fill : null,
    controlItems, firstRowWidth, documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, controlsRight: controls?.right, counterBottom: counter?.bottom, counterRight: counter?.right,
    captionTop: captionRect?.top, svgBottom: sr.bottom, controlsY: controls?.y, counterY: counter?.y,
    documentHeight: document.documentElement.scrollHeight, viewportHeight: innerHeight, viewportWidth: innerWidth,
  };
})()`;
new Function(stateExpression);

function expectedMechanism(phase, width) {
  const track = width < 600 ? 196 : 430;
  const expected = {
    closingStreamTimeWidth: phase >= 1 ? track * C4.streamTime / C4.timeScale : 0,
    closingNonstreamTimeWidth: phase >= 2 ? track * C4.fullTime / C4.timeScale : 0,
    closingStreamQpsWidth: phase >= 3 ? track * C4.streamQps / C4.qpsScale : 0,
    closingNonstreamQpsWidth: phase >= 3 ? track * C4.fullQps / C4.qpsScale : 0,
    closingDelta: String(phase >= 2),
    closingThroughput: String(phase >= 3),
    closingSummary: String(phase >= 4),
  };
  if (NEGATIVE && phase === 3) expected.closingThroughput = 'false';
  return expected;
}

function checkState(scope, state, lang, width, height, targetPhase) {
  const phase = state.phase;
  if (state.step !== 6 || phase !== targetPhase || state.finalPhase !== FINAL_PHASE || state.scene !== 'closing') {
    fail(scope, `phase identity ${JSON.stringify({ step: state.step, phase, targetPhase, finalPhase: state.finalPhase, scene: state.scene })}`);
  }
  const expected = expectedMechanism(targetPhase, width);
  for (const [name, value] of Object.entries(expected)) {
    const actual = state.mechanism[name];
    if (typeof value === 'number' ? Math.abs(Number(actual) - value) > 0.01 : actual !== value) {
      fail(scope, `phase ${phase} ${name} ${JSON.stringify({ actual, expected: value })}`);
    }
  }
  const barNames = {
    closingStreamTimeWidth: 'closing-stream-time-bar', closingNonstreamTimeWidth: 'closing-nonstream-time-bar',
    closingStreamQpsWidth: 'closing-stream-qps-bar', closingNonstreamQpsWidth: 'closing-nonstream-qps-bar',
  };
  for (const [name, bar] of Object.entries(barNames)) {
    if (Math.abs(state.closingBars[bar] - expected[name]) > 0.2) fail(scope, `phase ${phase} rendered ${bar} ${JSON.stringify({ actual: state.closingBars[bar], expected: expected[name] })}`);
  }
  if (state.counter !== COUNTER) fail(scope, `counter ${state.counter}, expected ${COUNTER}`);
  if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${phase}`);
  if (phase >= 3 && state.visibleText.includes('= −54.25%')) fail(scope, `phase ${phase} throughput reduction has a negative result from a positive formula`);
  for (const item of state.overflow) fail(scope, `phase ${phase} overflow ${JSON.stringify(item)}`);
  for (const item of state.overlaps) fail(scope, `phase ${phase} overlap ${JSON.stringify(item)}`);
  for (const item of state.barOverlaps) fail(scope, `phase ${phase} bar/track overlap ${JSON.stringify(item)}`);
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
    const required = ['1.269', '1.260', '0.009', '1.368', '2.990', '54.25%', '0.273', lang === 'zh' ? '拼接' : 'join'];
    for (const text of required) if (!state.visibleText.toLowerCase().includes(text.toLowerCase())) fail(scope, `final missing ${text}`);
  }
  return `${phase}:${expected.closingStreamTimeWidth}:${expected.closingNonstreamTimeWidth}:${expected.closingStreamQpsWidth}:${expected.closingNonstreamQpsWidth}:${expected.closingSummary}`;
}

async function stageEntry(lang, width, height, entry = 'direct', reduced = false) {
  const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [], signatures = new Set();
  let seamFromPrevious = false;
  try {
    const startStep = entry === 'previous' ? 6 : 7;
    const url = `${BASE}?step=${startStep}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
    if (entry === 'previous') {
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationPhase === f?.dataset.animationFinalPhase; })()`, 35000);
      const question = await page.evaluate(`document.querySelector('figure.viz svg')?.textContent || ''`);
      if (!question.includes(lang === 'zh' ? '流式什么时候会失去首音优势' : 'When does streaming lose its first-audio advantage?')) fail(scope, 'Step 6 handoff question missing');
      await page.press('ArrowRight');
      seamFromPrevious = true;
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '6'`);
    const phases = reduced ? [FINAL_PHASE] : Array.from({ length: FINAL_PHASE + 1 }, (_, i) => i);
    for (const targetPhase of phases) {
      let state;
      while (!state || state.phase !== targetPhase) {
        await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f?.dataset.animationStep === '6' && f.dataset.animationPhase === '${targetPhase}'; })()`, 35000);
        await sleep(900);
        if (TRACK_NEGATIVE && targetPhase === FINAL_PHASE) await page.evaluate(`(() => {
          const label = [...document.querySelectorAll('svg text')].find((el) => el.textContent.trim() === '1.260 s');
          if (!label) throw new Error('track-negative label missing');
          label.setAttribute('x', '580');
        })()`);
        state = await page.evaluate(stateExpression);
        if (!state) throw new Error('missing figure');
      }
      states.push(state);
      writeFileSync(`${OUT}s7-${scope}-p${state.phase}.json`, JSON.stringify(state, null, 2));
      signatures.add(checkState(scope, state, lang, width, height, targetPhase));
      if (!reduced && entry === 'direct' && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) {
        writeFileSync(`${OUT}s7-${scope}-p${state.phase}.png`, await page.screenshot());
      }
    }
    if (signatures.size < (reduced ? 1 : 2)) fail(scope, `mechanism signatures ${signatures.size}, expected at least ${reduced ? 1 : 2}`);
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    stageEntries.push({ scope, lang, width, height, entry, reduced, seamFromPrevious, mechanismChanges: signatures.size, states });
    await page.close();
  }
}

async function deepEntry(lang, width, height) {
  const scope = `deep-${lang}-${width}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: true });
  let record;
  try {
    const url = `${BASE}?step=7`;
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
    if (record.counter !== COUNTER || !record.heading?.includes(lang === 'zh' ? '第 7 步' : 'Step 7')) fail(scope, `wrong drawer step ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if ([...record.formulaOverflow, ...record.mathOverflow, ...record.tableOverflow].some((n) => n > 1)) fail(scope, `formula/table bounds ${JSON.stringify({ formula: record.formulaOverflow, math: record.mathOverflow, table: record.tableOverflow })}`);
    if (record.rawMath || record.katexErrors) fail(scope, `raw math or KaTeX errors ${JSON.stringify({ rawMath: record.rawMath, katexErrors: record.katexErrors })}`);
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    writeFileSync(`${OUT}s7-${scope}.png`, await page.screenshot());
    await page.press('Tab');
    record.tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!record.tabInside) fail(scope, 'Tab escaped drawer');
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    record.escapeClosed = true;
    record.focusReturned = true;
    record.expandedAfter = await page.evaluate(`document.querySelector('button.deep')?.getAttribute('aria-expanded')`);
    if (record.expandedAfter !== 'false') fail(scope, `aria-expanded after Escape ${record.expandedAfter}`);
    writeFileSync(`${OUT}s7-${scope}.json`, JSON.stringify(record, null, 2));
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
  { lang: 'en', width: 1440, height: 900, entry: 'previous' }, { lang: 'zh', width: 1440, height: 900, entry: 'previous' }, { lang: 'zh', width: 390, height: 844, entry: 'previous' },
];
try {
  const runConfigs = TRACK_NEGATIVE ? [{ ...configs[0], reduced: true }] : NEGATIVE ? configs.slice(0, 1) : configs;
  for (const config of runConfigs) await stageEntry(config.lang, config.width, config.height, config.entry || 'direct', !!config.reduced);
  if (!NEGATIVE && !TRACK_NEGATIVE) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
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
const report = { step: 7, totalSteps: 7, negative: NEGATIVE, trackNegative: TRACK_NEGATIVE, base: BASE, stageEntryCount: stageEntries.length, stageStateCount, reducedStates,
  seamEntries: stageEntries.filter((entry) => entry.seamFromPrevious).length,
  deepEntryCount: deepEntries.length, minDesktopFont: Math.min(...values(desktop, 'minFont')), minPhoneFont: Math.min(...values(phone, 'minFont')),
  maxPhoneControlsBottom: Math.max(...values(phone, 'controlsBottom')), phoneVertical, stageEntries, deepEntries, failures };
writeFileSync(`${OUT}report-s7.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ step: 7, stageEntries: stageEntries.length, stageStateCount, reducedStates, deepEntries: deepEntries.length,
  minDesktopFont: report.minDesktopFont, minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, phoneVertical, failures }, null, 2));
if (failures.length) process.exitCode = 1;
