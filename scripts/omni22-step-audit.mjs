import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4966/learning-sglang/omni/ch/22-magenta-rt3-live-controls/';
const OUT = process.env.OUT || new URL('../.bot/out/omni22-audit/', import.meta.url).pathname;
const NEGATIVE = process.env.NEGATIVE === '1';
const SKIP_DEEP = process.env.SKIP_DEEP === '1';
const FINAL_PHASE = 3;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [], stageEntries = [], deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
const expectedUpdateSample = NEGATIVE ? 7681 : 7680;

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
  const caption = document.querySelector('.caption');
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const buttons = [...document.querySelectorAll('.controls .buttons > button, .controls .buttons > a')].map((el) => {
    const r = el.getBoundingClientRect();
    return { width: r.width, top: r.top, bottom: r.bottom };
  }).filter((item) => item.width > 0);
  const gap = parseFloat(getComputedStyle(document.querySelector('.controls .buttons')).columnGap) || 0;
  const firstTop = buttons.length ? Math.min(...buttons.map((item) => item.top)) : 0;
  const firstRow = buttons.filter((item) => Math.abs(item.top - firstTop) < 2);
  return {
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.split(' ').filter(Boolean).join(' '),
    aria: svg.getAttribute('aria-label'),
    captionText: caption?.textContent.split(' ').filter(Boolean).join(' '),
    captionOverflow: caption.scrollHeight - caption.clientHeight,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: Math.min(...texts.map((r) => r.size)),
    overflow, overlaps,
    updateSample: +svg.dataset.updateSample,
    role: svg.dataset.role,
    panels: [...svg.querySelectorAll('[data-control-seq]')].map((el) => ({
      seq: +el.dataset.controlSeq,
      state: el.dataset.controlState,
      codes: el.dataset.controlCodes,
      answered: +el.dataset.answeredSample,
    })),
    result: svg.querySelector('[data-control-result]')?.getAttribute('data-control-result') || 'none',
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    counterBottom: counter?.bottom,
    firstRowWidth: firstRow.reduce((sum, item) => sum + item.width, 0) + Math.max(0, firstRow.length - 1) * gap,
  };
})()`;

function expectedMechanism(state, reduced) {
  const phase = reduced ? FINAL_PHASE : state.phase;
  return {
    updateSample: expectedUpdateSample,
    role: 'drums',
    panels: [{
      seq: 4,
      state: phase >= 1 ? 'wait' : 'waiting',
      codes: phase >= 1 ? 'equal' : 'unknown',
      answered: 5760,
    }, {
      seq: 5,
      state: phase >= 2 ? 'apply' : 'waiting',
      codes: phase >= 2 ? 'different' : 'unknown',
      answered: 7680,
    }],
    result: phase >= 3 ? 'seq5' : 'none',
  };
}

async function stageEntry(lang, width, height, reduced = false) {
  const scope = `${lang}-${width}-direct${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [], signatures = new Set();
  try {
    await page.goto(BASE);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(BASE);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '0'`);
    const seen = new Set(), started = Date.now();
    while (Date.now() - started < 15000) {
      let state = await page.evaluate(stateExpression);
      if (!seen.has(state.phase)) {
        await sleep(300);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        const actual = { updateSample: state.updateSample, role: state.role, panels: state.panels, result: state.result };
        const expected = expectedMechanism(state, reduced);
        signatures.add(JSON.stringify(actual));
        if (JSON.stringify(actual) !== JSON.stringify(expected)) fail(scope, `phase ${state.phase} mechanism ${JSON.stringify({ actual, expected })}`);
        if (state.counter !== '01 / 01') fail(scope, `counter ${state.counter}`);
        if (state.aria !== state.captionText) fail(scope, 'ARIA/caption mismatch');
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1)) fail(scope, `controls below viewport ${state.controlsBottom}/${state.counterBottom}>${height}`);
        if (width < 600 && state.firstRowWidth > width - 24 + 1) fail(scope, `first control row ${state.firstRowWidth}>${width - 24}`);
        if (state.phase === FINAL_PHASE) {
          const required = width === 1440
            ? [lang === 'zh' ? '新的公开控制示例' : 'NEW PUBLIC CONTROL EXAMPLE', '7,680', '5,760', 'sglang.sampling.magenta_rt3.role = drums', lang === 'zh' ? '更新从帧 4 开始 = 4×1,920 = 7,680' : 'update starts at frame 4 = 4×1,920 = 7,680', lang === 'zh' ? '无更新 = 有更新' : 'without update = with update', lang === 'zh' ? '无更新 ≠ 有更新' : 'without update ≠ with update', '7,680 ≤ 5,760? NO', '7,680 ≤ 7,680? YES', lang === 'zh' ? 'output = 用来变成声音的值' : 'output = values used to make sound', lang === 'zh' ? 'seq=4 先回答 A3' : 'seq=4 answers A3 first']
            : [lang === 'zh' ? '新的公开控制示例' : 'NEW PUBLIC CONTROL EXAMPLE', '7,680', '5,760', 'magenta_rt3.role=drums', lang === 'zh' ? '更新起点 = 4×1,920 = 7,680' : 'update starts = 4×1,920 = 7,680', lang === 'zh' ? '无更新 = 有更新' : 'no update = update', lang === 'zh' ? '无更新 ≠ 有更新' : 'no update ≠ update', '7,680≤5,760? NO', '7,680≤7,680? YES', lang === 'zh' ? 'output = 变成声音的值' : 'output = values for sound', lang === 'zh' ? 'seq=4 先答 A3' : 'seq=4 → A3 first'];
          for (const text of required) if (!state.visibleText.includes(text)) fail(scope, `final missing ${text}`);
          if (reduced && (state.visibleText.includes('loops') || state.visibleText.includes('循环'))) fail(scope, 'loop badge visible in reduced-motion final state');
        }
        if (states.length === 1 && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) writeFileSync(`${OUT}s1-${scope}-early.png`, await page.screenshot());
        if (state.phase === FINAL_PHASE && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) writeFileSync(`${OUT}s1-${scope}-final.png`, await page.screenshot());
      }
      if (seen.has(FINAL_PHASE) || (reduced && seen.size)) break;
      await sleep(80);
    }
    if (!reduced && seen.size !== FINAL_PHASE + 1) fail(scope, `expected phases 0–${FINAL_PHASE}, got ${[...seen]}`);
    if (reduced && (!seen.has(FINAL_PHASE) || states.length !== 1)) fail(scope, 'reduced motion did not land directly on final phase');
    if (signatures.size < (reduced ? 1 : FINAL_PHASE + 1)) fail(scope, `mechanism changes ${signatures.size}`);
    stageEntries.push({ scope, lang, width, height, reduced, mechanismChanges: signatures.size, states });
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
    await page.goto(BASE);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(BASE);
    await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    const record = await page.evaluate(`(() => {
      const panel = document.querySelector('#deep-panel');
      const body = document.querySelector('.deep-body');
      const br = body.getBoundingClientRect();
      const outside = (el) => {
        const r = el.getBoundingClientRect();
        return Math.max(br.left - r.left, r.right - br.right, 0);
      };
      const visibleBody = body.cloneNode(true);
      visibleBody.querySelectorAll('.katex-mathml').forEach((el) => el.remove());
      const figures = [...document.querySelectorAll('figure.viz svg text')].filter((el) => getComputedStyle(el).display !== 'none').map((el) => {
        const ctm = el.getScreenCTM();
        return parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1);
      });
      const caption = document.querySelector('.caption');
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel.open,
        focusInside: panel.contains(document.activeElement),
        heading: body.querySelector('h2')?.textContent,
        text: body.textContent.split(' ').filter(Boolean).join(' '),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow: [...body.querySelectorAll('.katex-display')].map((el) => el.scrollWidth - el.clientWidth),
        mathOverflow: [...body.querySelectorAll('.katex')].map(outside),
        tableOverflow: [...body.querySelectorAll('table')].map(outside),
        rawMath: visibleBody.textContent.includes('$$'),
        katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...figures),
        captionOverflow: caption.scrollHeight - caption.clientHeight,
        counter: document.querySelector('.counter')?.textContent.split(' ').filter(Boolean).join(' '),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.counter !== '01 / 01' || !record.heading?.includes(lang === 'zh' ? '第 1 步' : 'Step 1')) fail(scope, `wrong drawer step ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow}`);
    if ([...record.formulaOverflow, ...record.mathOverflow, ...record.tableOverflow].some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10 || record.captionOverflow > 1) fail(scope, `drawer-open stage font=${record.minStageFont} caption=${record.captionOverflow}`);
    const requiredDeep = ['ba4b275c828b6dfa2fce9baf418f82b2f67b18cf', '7,680', '5,760', 'sglang.sampling.magenta_rt3.role', lang === 'zh' ? 'role 单独' : 'role alone', lang === 'zh' ? '尚未 ready' : 'not yet ready'];
    for (const text of requiredDeep) if (!record.text.includes(text)) fail(scope, `deep missing ${text}`);
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${OUT}s1-${scope}.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.activeElement?.classList.contains('deep')`);
    deepEntries.push({ scope, lang, width, height, ...record, text: undefined, tabInside });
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
    { lang: 'en', width: 360, height: 844 },
    { lang: 'en', width: 390, height: 844 },
    { lang: 'en', width: 430, height: 844 },
    { lang: 'zh', width: 360, height: 844 },
    { lang: 'zh', width: 390, height: 844 },
    { lang: 'zh', width: 430, height: 844 },
    { lang: 'en', width: 1440, height: 900, reduced: true },
    { lang: 'zh', width: 390, height: 844, reduced: true },
  ];
  for (const config of NEGATIVE ? configs.slice(0, 1) : configs) await stageEntry(config.lang, config.width, config.height, !!config.reduced);
  if (!SKIP_DEEP) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  step: 1, totalSteps: 1, stageEntryCount: stageEntries.length, stageStateCount,
  reducedStates: stageEntries.filter((entry) => entry.reduced).reduce((sum, entry) => sum + entry.states.length, 0),
  deepEntryCount: deepEntries.length,
  census: { M: stageEntries.every((entry) => entry.reduced || entry.mechanismChanges === 4) ? 1 : 0, S: 0, F: 0, X: stageEntries.some((entry) => !entry.reduced && entry.mechanismChanges !== 4) ? 1 : 0 },
  minDesktopFont: Math.min(...stageEntries.filter((entry) => entry.width === 1440).flatMap((entry) => entry.states.map((state) => state.minFont))),
  minPhoneFont: Math.min(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.minFont))),
  maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))),
  stageEntries, deepEntries, failures,
};
writeFileSync(`${OUT}report-s1.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStateCount, reducedStates: report.reducedStates, deepEntries: deepEntries.length, census: report.census, minDesktopFont: report.minDesktopFont, minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, failures }, null, 2));
if (failures.length) process.exitCode = 1;
