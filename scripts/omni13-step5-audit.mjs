import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4321/learning-sglang/omni/ch/13-qwen3-omni-deployment/';
const OUT = new URL('../.bot/out/omni136-step5/', import.meta.url).pathname;
const FINAL_PHASE = 4;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const finalViews = new Map();
const phaseViews = new Map();
const fail = (scope, message) => failures.push(`${scope}: ${message}`);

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
  const opacityOf = (el) => {
    let value = 1;
    for (let node = el; node; node = node.parentElement) {
      value *= +getComputedStyle(node).opacity;
      if (node === svg) break;
    }
    return value;
  };
  const shown = (el) => {
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity < 0.05) return false;
    }
    return true;
  };
  const sr = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter((el) => shown(el) && !el.classList.contains('loops')).map((el) => {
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
  const memoryBars = [...fig.querySelectorAll('[data-memory-part]')].map((el) => ({
    example: el.getAttribute('data-memory-example'), state: el.getAttribute('data-memory-state'), part: el.getAttribute('data-memory-part'),
    width: +el.getBoundingClientRect().width.toFixed(3), scale: el.getScreenCTM()?.a ?? 1, opacity: +opacityOf(el).toFixed(3),
  }));
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  const captionRect = captionEl?.getBoundingClientRect();
  const topOf = (selector) => fig.querySelector(selector)?.getBoundingClientRect().top ?? null;
  return {
    phase: +fig.dataset.animationPhase,
    order: {
      opening: topOf('[data-memory-opening]'),
      backreference: topOf('[data-memory-backreference]'),
      mechanism: topOf('[data-memory-backreference-mechanism]'),
      constants: topOf('[data-memory-constants]'),
      panel: topOf('[data-memory-panel-heading]'),
    },
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionTop: captionRect?.top,
    captionBottom: captionRect?.bottom,
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, footnoteCollisions, memoryBars,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    counterBottom: counter?.bottom,
    svgHeight: sr.height,
    svgBottom: sr.bottom,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

function requiredContent(lang, width) {
  const phone = width < 600;
  if (lang === 'zh') return [
    '80.9 − 80 = 0.9 GB', '默认两卡', 'Learning SGLang 第 19 章第 4 步',
    '32,768', '85.7', 'talker', 'GPU 1',
    '构造 80 GB', '65,536', 'checkpoint context', '30.5B', '2 B', '61.0 GB',
    '48 层', '4 组', '128 个数', '98,304', '96,000', '96', '1,000,000',
    '视频 5%→4.0', '其他 (2+2+2)%→4.8', '比例外 6%→4.8 只算一次',
    'talker 10%→8.0', '82.6', '80.891456', '77.745728', '2.254272', '不是实测显存',
  ];
  return [
    '80.9 − 80 = 0.9 GB over', phone ? 'default 2 GPUs: no fit' : 'default two-GPU layout still does not fit',
    'Learning SGLang Ch. 19 Step 4', '32,768', '85.7', 'talker', 'GPU 1',
    'constructed 80 GB', '65,536', 'checkpoint context', '30.5B', '2 B', '61.0 GB',
    '48 layers', phone ? '4 groups' : '4 head groups', '128 values', '98,304', '96,000', '96', '1,000,000',
    'video 5%→4.0', 'other (2+2+2)%→4.8', 'held 6%→4.8 once',
    'talker 10%→8.0', '82.6', '80.891456', '77.745728', '2.254272', 'not measured memory',
  ];
}

function openingContent(lang, width) {
  if (lang === 'zh') return ['80.9 − 80 = 0.9 GB', '默认两卡'];
  return ['80.9 − 80 = 0.9 GB over', width < 600 ? 'default 2 GPUs: no fit' : 'default two-GPU layout still does not fit'];
}

const compact = (text) => text.replace(/\s+/g, '');

const memoryValues = {
  default: { stay: 80.891456, total: 88.891456, beforeOverflow: 8.891456, afterOverflow: 0.891456 },
  fix: { stay: 77.745728, total: 85.745728, beforeOverflow: 5.745728, afterOverflow: null },
};
const close = (a, b) => Math.abs(a - b) < 1e-9;
if (!close(memoryValues.default.stay, 61 + 4 + 4.8 + 4.8 + 6.291456)) fail('arithmetic', 'current held-back entry was not counted exactly once');
if (!close(memoryValues.fix.stay, 61 + 4 + 4.8 + 4.8 + 3.145728)) fail('arithmetic', 'fixed held-back entry was not counted exactly once');
if (memoryValues.default.stay.toFixed(1) !== '80.9' || memoryValues.default.afterOverflow.toFixed(1) !== '0.9' || memoryValues.fix.total.toFixed(1) !== '85.7') {
  fail('arithmetic', 'rounded opening or backreference values drifted');
}
if (!close(memoryValues.default.stay - 80, 0.891456) || !close(80 - memoryValues.fix.stay, 2.254272)) fail('arithmetic', 'exact overflow or free value drifted');

function checkMemoryBars(scope, width, bars) {
  const factor = width < 600 ? 240 : 290;
  for (const bar of bars) {
    const values = memoryValues[bar.example];
    const value = bar.part === 'stay' ? values.stay : bar.part === 'talker' ? 8 : bar.state === 'before' ? values.beforeOverflow : values.afterOverflow;
    if (value === null) { fail(scope, `unexpected after overflow bar ${JSON.stringify(bar)}`); continue; }
    const expected = value / 90 * factor * bar.scale;
    if (Math.abs(bar.width - expected) > 1) fail(scope, `${bar.example} ${bar.state} ${bar.part} width ${bar.width} != ${expected}`);
  }
}

const mechanismSignature = (state) => JSON.stringify({ text: state.visibleText, bars: state.memoryBars });

async function stageEntry({ lang, width, height, entry, reduced = false }) {
  const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  const signatures = new Set();
  try {
    const url = `${BASE}?step=${entry === 'previous' ? 4 : 5}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    if (entry === 'previous') {
      await waitFor(page, `document.querySelector('.counter')?.textContent.includes('04 / 10')`);
      await sleep(300);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '4'`);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 15000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (!seen.has(state.phase)) {
        await sleep(750);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        signatures.add(mechanismSignature(state));
        phaseViews.set(`${lang}-${width}-${entry}${reduced ? '-reduced' : ''}-p${state.phase}`, { text: state.visibleText, mechanism: mechanismSignature(state) });
        if (state.counter !== '05 / 10') fail(scope, `counter ${state.counter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        const visibleCompact = compact(state.visibleText);
        for (const required of openingContent(lang, width)) {
          if (!visibleCompact.includes(compact(required))) fail(scope, `phase ${state.phase} opening missing ${required}`);
        }
        const order = state.order;
        if (!order || ![order.opening, order.backreference, order.mechanism, order.constants, order.panel].every(Number.isFinite)
          || !(order.opening <= order.backreference && order.backreference <= order.mechanism && order.mechanism < order.constants && order.constants < order.panel)) {
          fail(scope, `phase ${state.phase} explanation order ${JSON.stringify(order)}`);
        }
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        for (const item of state.footnoteCollisions) fail(scope, `phase ${state.phase} footnote collision ${JSON.stringify(item)}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1 || state.captionBottom > height + 1)) {
          fail(scope, `vertical budget controls=${state.controlsBottom} counter=${state.counterBottom} caption=${state.captionBottom} height=${height}`);
        }
        if (width < 600 && state.svgBottom > state.captionTop + 1) fail(scope, 'figure overlaps caption');
        checkMemoryBars(scope, width, state.memoryBars);
        if (state.phase === FINAL_PHASE) {
          for (const required of requiredContent(lang, width)) {
            if (!visibleCompact.includes(compact(required))) fail(scope, `final missing ${required}`);
          }
          for (const forbidden of ['65,536 × 96 KB', '32,768 × 96 KB', '5% × 80', '6% × 80', '10% × 80', '30.5 × 10^9']) {
            if (visibleCompact.includes(compact(forbidden))) fail(scope, `full product returned to stage: ${forbidden}`);
          }
          finalViews.set(`${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`, mechanismSignature(state));
        }
        if ((lang === 'en' && width === 1440 && entry === 'direct') || (lang === 'zh' && width === 390 && entry === 'direct')) {
          writeFileSync(`${OUT}${scope}-p${state.phase}.png`, await page.screenshot());
        }
      }
      if (seen.has(FINAL_PHASE) || reduced) break;
      await sleep(70);
    }
    if (!reduced && seen.size !== FINAL_PHASE + 1) fail(scope, `expected ${FINAL_PHASE + 1} phases, got ${[...seen]}`);
    if (reduced && (!seen.has(FINAL_PHASE) || states.length !== 1)) fail(scope, 'reduced motion did not land directly on final phase');
    if (signatures.size < (reduced ? 1 : FINAL_PHASE + 1)) fail(scope, `mechanism evidence changed ${signatures.size} times`);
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
    await page.goto(`${BASE}?step=5`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=5`);
    await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    const record = await page.evaluate(`(() => {
      const panel = document.querySelector('#deep-panel');
      const body = document.querySelector('.deep-body');
      const br = body.getBoundingClientRect();
      const figures = [...document.querySelectorAll('figure.viz svg text')].filter((el) => !el.classList.contains('loops') && getComputedStyle(el).display !== 'none').map((el) => {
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
        rawMath: visibleBody.textContent.includes('$$'),
        katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...figures),
        captionOverflow: caption.scrollHeight - caption.clientHeight,
        heading: body.querySelector('h2')?.textContent,
        text: visibleBody.textContent.replace(/\\s+/g, ' '),
        counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.counter !== '05 / 10' || !record.heading?.includes(lang === 'zh' ? '第 5 步' : 'Step 5')) fail(scope, `wrong drawer step: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    for (const required of lang === 'zh' ? ['图外推导', 'Learning SGLang 第 19 章第 4 步', '85.7 GB', '移卡前', '30.5B = 30.5 × 10^9 个权重', '98,304 B', '96,000 B = 每 token 96 KB', '5% × 80 = 4.0 GB', '(2% + 2% + 2%) × 80 = 4.8 GB', '6% × 80 = 4.8 GB', '10% × 80 = 8.0 GB', '比例外预留已经计入', '不能再减一次', '不是实测峰值显存'] : ['Worked numbers behind the stage', 'Learning SGLang Ch. 19 Step 4', '85.7 GB before the move', '30.5B = 30.5 × 10^9 weights', '98,304 B', '96,000 B = 96 KB per token', '5% × 80 = 4.0 GB', '(2% + 2% + 2%) × 80 = 4.8 GB', '6% × 80 = 4.8 GB', '10% × 80 = 8.0 GB', 'held-back entry is already inside', 'not subtracted again', 'not measured peak-memory occupancy']) {
      if (!record.text.includes(required)) fail(scope, `deep missing ${required}`);
    }
    await page.press('Tab');
    const tabInside = await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`);
    if (!tabInside) fail(scope, 'Tab escaped drawer');
    if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${OUT}${scope}.png`, await page.screenshot());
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
  for (const lang of ['en', 'zh']) {
    for (const entry of ['direct', 'previous']) {
      for (const [width, height] of [[1440, 900], [360, 844], [390, 844], [430, 844]]) {
        await stageEntry({ lang, width, height, entry });
      }
    }
  }
  await stageEntry({ lang: 'en', width: 1440, height: 900, entry: 'direct', reduced: true });
  await stageEntry({ lang: 'zh', width: 390, height: 844, entry: 'direct', reduced: true });
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
  const direct = finalViews.get(`${lang}-${width}-direct`);
  const previous = finalViews.get(`${lang}-${width}-previous`);
  if (direct && previous && direct !== previous) fail(`${lang}-${width}-seam`, 'direct and previous final states differ');
  for (let phase = 0; phase <= FINAL_PHASE; phase++) {
    const a = phaseViews.get(`${lang}-${width}-direct-p${phase}`);
    const b = phaseViews.get(`${lang}-${width}-previous-p${phase}`);
    if (!a || !b) fail(`${lang}-${width}-seam`, `missing phase ${phase} comparison`);
    else if (a.text !== b.text || a.mechanism !== b.mechanism) fail(`${lang}-${width}-seam`, `direct and previous phase ${phase} states differ`);
  }
}

const backreferenceTranscript = readFileSync(new URL('../transcript/19-sharing-gpus.md', import.meta.url), 'utf8');
const backreferenceStep = backreferenceTranscript.split('## Step 4 of 6')[1]?.split('## Step 5 of 6')[0] || '';
for (const required of ['32,768 tokens × 96 KB', '85.7', '80 GB', 'talker', 'GPU 1']) {
  if (!backreferenceStep.includes(required)) fail('backreference-source', `Learning SGLang Ch. 19 Step 4 missing ${required}`);
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  finding: 'Omni-136', preserves: ['Omni-132'], step: 5,
  loopBadgeNote: 'Shared loops badge is excluded from scoped geometry and font checks; Omni-149 remains a separate open P2.',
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
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStateCount, reducedStates: report.reducedStates, deepEntries: deepEntries.length, census: report.census, minDesktopFont: report.minDesktopFont, minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, failures }, null, 2));
if (failures.length) process.exitCode = 1;
