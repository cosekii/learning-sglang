import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4321/learning-sglang/ml-sys/ch/38-benchmark-traffic/';
const TAG = process.env.TAG || 'all';
const ONLY_STEP = Number(process.env.STEP || 0);
const OUT_DIR = fileURLToPath(new URL('../.bot/out/ml38-audit/', import.meta.url));
mkdirSync(OUT_DIR, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
const urlFor = (step) => `${BASE}?step=${step}`;
const steps = ONLY_STEP ? [ONLY_STEP] : [1, 2, 3, 4, 5, 6];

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
      const s = getComputedStyle(node);
      if (s.display === 'none' || s.visibility === 'hidden' || +s.opacity < 0.05) return false;
    }
    const s = getComputedStyle(svg);
    return s.display !== 'none' && s.visibility !== 'hidden' && +s.opacity >= 0.05;
  };
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter(shown).map((el) => {
    const r = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    const size = parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1);
    return { text: el.textContent.trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom, size };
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
  const mechanism = [...fig.querySelectorAll('[data-request], [data-closed-request], [data-trace-request], [data-lateness-row], [data-metric], [data-review-panel], [data-review-check]')].map((el) => ({
    kind: el.getAttribute('data-request') ? 'request' : el.hasAttribute('data-closed-request') ? 'closed' : el.hasAttribute('data-trace-request') ? 'trace' : el.hasAttribute('data-lateness-row') ? 'lateness' : el.hasAttribute('data-metric') ? 'metric' : el.hasAttribute('data-review-panel') ? 'review-panel' : 'review-check',
    id: el.getAttribute('data-request') || el.getAttribute('data-closed-request') || el.getAttribute('data-trace-request') || el.getAttribute('data-lateness-row') || el.getAttribute('data-metric') || el.getAttribute('data-review-panel') || 'check',
    populated: el.getAttribute('data-populated'),
    admitted: el.getAttribute('data-admitted'),
    visible: el.getAttribute('data-visible'),
    transform: el.getAttribute('style'),
    text: el.textContent.replace(/\\s+/g, ' ').trim(),
  }));
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  const caption = captionEl?.getBoundingClientRect();
  return {
    step: +fig.dataset.animationStep + 1,
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, undefinedVars, mechanism,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    captionBottom: caption?.bottom,
    svgHeight: sr.height,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;

async function stageEntry(step, lang, width, height, entry) {
  const scope = `s${step}-${lang}-${width}-${entry}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  const states = [];
  try {
    const direct = entry === 'direct' || step === 1;
    const startStep = direct ? step : step - 1;
    const url = entry === 'initial' ? BASE : urlFor(startStep);
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
    if (!direct) {
      await sleep(250);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 20000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (state.step !== step) throw new Error(`wrong step ${state.step}`);
      if (!seen.has(state.phase)) {
        await sleep(180);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        if (state.counter !== `0${step} / 06`) fail(scope, `counter ${state.counter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} SVG overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} text overlap ${JSON.stringify(item)}`);
        for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (width >= 600 && state.minFont < 10) fail(scope, `phase ${state.phase} desktop font ${state.minFont}`);
        if (step === 6 && width < 600 && state.minFont < 10) fail(scope, `phase ${state.phase} phone font ${state.minFont}`);
        if (step === 6 && width < 600 && state.controlsBottom > height + 1) fail(scope, `controls below viewport ${state.controlsBottom}>${height}`);
        if (step === 6 && state.phase === 0) {
          if (state.mechanism.some((m) => m.kind === 'review-panel' && m.populated !== 'false')) fail(scope, 'negative control: review panel populated too early');
          if (state.mechanism.some((m) => m.kind === 'review-check')) fail(scope, 'negative control: review card visible too early');
        }
        if (seen.size === 1 || state.phase === state.finalPhase) {
          writeFileSync(`${OUT_DIR}${scope}-p${state.phase}.png`, await page.screenshot());
        }
      }
      if (state.phase === state.finalPhase) break;
      await sleep(90);
    }
    const first = states[0], last = states.at(-1);
    if (!first || !last || last.phase !== last.finalPhase) fail(scope, 'did not reach final phase');
    if (seen.size !== (last?.finalPhase ?? 0) + 1) fail(scope, `phase coverage ${seen.size}/${(last?.finalPhase ?? 0) + 1}`);
    const signature = (s) => JSON.stringify(s.mechanism);
    const changed = !!(first && last && signature(first) !== signature(last));
    if (!changed) fail(scope, 'static mechanism');
    if (step === 6 && last) {
      const panels = last.mechanism.filter((m) => m.kind === 'review-panel');
      if (panels.length !== 2 || panels.some((m) => m.populated !== 'true')) fail(scope, 'final review panels not populated');
      if (!last.mechanism.some((m) => m.kind === 'review-check' && m.visible === 'true')) fail(scope, 'final review card missing');
      for (const text of ['0, 0, 300, 600', '20, 500, 1060, 1500', '+20, 0, +60, 0', '900 ms', '1800 ms']) {
        if (!last.visibleText.includes(text)) fail(scope, `missing final record ${text}`);
      }
    }
    stageEntries.push({ scope, step, lang, width, height, entry, changed, states });
  } catch (error) {
    fail(scope, error.message);
  } finally {
    await page.close();
  }
}

async function deepEntry(step, lang, width, height) {
  const scope = `deep-s${step}-${lang}-${width}`;
  const page = await browser.tab({ width, height, mobile: width < 600 });
  try {
    await page.goto(urlFor(step));
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(urlFor(step));
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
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
      const tableOverflow = [...body.querySelectorAll('table')].map((el) => {
        const r = el.getBoundingClientRect();
        return Math.max(br.left - r.left, r.right - br.right, 0);
      });
      const caption = document.querySelector('.caption');
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel.open,
        focusInside: panel.contains(document.activeElement),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow, tableOverflow,
        rawMath: /\\$\\$|\\\\\\[|\\\\\\]/.test(body.textContent),
        katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...figures),
        captionOverflow: caption.scrollHeight - caption.clientHeight,
        heading: body.querySelector('h2')?.textContent,
        text: body.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer did not open with focus');
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `overflow body=${record.bodyOverflow} document=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (record.formulaOverflow.some((n) => n > 1)) fail(scope, `KaTeX overflow ${record.formulaOverflow}`);
    if (record.tableOverflow.some((n) => n > 1)) fail(scope, `table overflow ${record.tableOverflow}`);
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (width >= 600 && record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    if (!record.heading?.includes(`${step}`)) fail(scope, `wrong heading ${record.heading}`);
    if (step === 6) for (const text of ['zero-to-sglang', 'serving.py:1097-1119']) {
      if (!record.text.includes(text)) fail(scope, `missing deep source ${text}`);
    }
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    await page.press('Escape');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === false`);
    await waitFor(page, `document.activeElement?.classList.contains('deep')`, 3000);
    const focusReturned = await page.evaluate(`document.activeElement?.classList.contains('deep')`);
    if (!focusReturned) fail(scope, 'focus did not return');
    deepEntries.push({ scope, step, lang, width, ...record, tabInside, focusReturned });
  } catch (error) {
    fail(scope, error.message);
  } finally {
    await page.close();
  }
}

const stageConfigs = TAG === 'deep' ? [] : TAG === 'stage-en' ? [['en', 1440, 900]]
  : TAG === 'stage-zh' ? [['zh', 1440, 900]]
  : TAG === 'stage-phone' ? [['zh', 360, 780], ['zh', 390, 844], ['zh', 430, 932]]
  : [['en', 1440, 900], ['zh', 1440, 900], ['zh', 390, 844]];
for (const [lang, width, height] of stageConfigs) {
  for (const step of steps) {
    await Promise.all([
      stageEntry(step, lang, width, height, 'direct'),
      stageEntry(step, lang, width, height, step === 1 ? 'initial' : 'previous'),
    ]);
  }
}
if (TAG === 'all' || TAG === 'deep') for (const step of steps) {
  for (const lang of ['en', 'zh']) for (const [width, height] of [[1440, 900], [360, 780], [390, 844], [430, 932]]) {
    await deepEntry(step, lang, width, height);
  }
}
browser.close();
const byEntry = new Map(stageEntries.map((entry) => [`${entry.step}-${entry.lang}-${entry.width}-${entry.entry}`, entry]));
for (const entry of stageEntries.filter((item) => item.entry === 'direct')) {
  const previous = byEntry.get(`${entry.step}-${entry.lang}-${entry.width}-${entry.step === 1 ? 'initial' : 'previous'}`);
  if (previous && JSON.stringify(entry.states.at(-1)?.mechanism) !== JSON.stringify(previous.states.at(-1)?.mechanism)) {
    fail(entry.scope, 'direct and previous final mechanisms differ');
  }
}
const mechanismSteps = new Set(stageEntries.filter((entry) => entry.changed).map((entry) => entry.step));
const report = {
  stageEntryCount: stageEntries.length,
  stageStateCount: stageEntries.reduce((n, entry) => n + entry.states.length, 0),
  mechanismAnimationSteps: mechanismSteps.size,
  census: { M: mechanismSteps.size, S: stageEntries.length ? 6 - mechanismSteps.size : 0, F: 0, X: 0 },
  deepEntryCount: deepEntries.length,
  minDesktopFont: stageEntries.length ? Math.min(...stageEntries.filter((entry) => entry.width >= 600).flatMap((entry) => entry.states.map((state) => state.minFont))) : null,
  maxStep6PhoneControlsBottom: stageEntries.length ? Math.max(...stageEntries.filter((entry) => entry.step === 6 && entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))) : null,
  failures,
  stageEntries,
  deepEntries: deepEntries.map(({ text, ...entry }) => entry),
};
const out = `${OUT_DIR}ml38-audit-${TAG}${ONLY_STEP ? `-s${ONLY_STEP}` : ''}.json`;
writeFileSync(out, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ out, stageEntryCount: report.stageEntryCount, stageStateCount: report.stageStateCount, census: report.census, deepEntryCount: report.deepEntryCount, minDesktopFont: report.minDesktopFont, maxStep6PhoneControlsBottom: report.maxStep6PhoneControlsBottom, failures }, null, 2));
if (failures.length) process.exitCode = 1;
