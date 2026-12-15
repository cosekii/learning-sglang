import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4321/learning-sglang/omni/ch/13-qwen3-omni-deployment/';
const OUT = new URL('../.bot/out/omni135-step2/', import.meta.url).pathname;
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
  const routes = [...fig.querySelectorAll('[data-route-panel]')].filter(shown).map((panel) => ({
    panel: panel.dataset.routePanel,
    inputs: [...panel.querySelectorAll('[data-input-edge]')].filter(shown).map((el) => ({ name: el.dataset.inputEdge, target: el.dataset.target })),
    joinOwners: [...panel.querySelectorAll('[data-join-owner]')].filter(shown).map((el) => el.dataset.joinOwner),
    outputs: [...panel.querySelectorAll('[data-output-edge]')].filter(shown).map((el) => el.dataset.outputEdge),
    outputPaths: Object.fromEntries([...panel.querySelectorAll('[data-output-edge]')].filter(shown).map((el) => [el.dataset.outputEdge, el.getAttribute('d')])),
  }));
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const captionEl = document.querySelector('.caption');
  const captionRect = captionEl?.getBoundingClientRect();
  return {
    phase: +fig.dataset.animationPhase,
    finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    captionText: captionEl?.textContent.replace(/\\s+/g, ' ').trim(),
    captionTop: captionRect?.top,
    captionBottom: captionRect?.bottom,
    captionOverflow: captionEl ? captionEl.scrollHeight - captionEl.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '),
    minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, footnoteCollisions, routes,
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    counterBottom: counter?.bottom,
    svgHeight: sr.height,
    svgWidth: sr.width,
    svgBottom: sr.bottom,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

function expectedRoutes(width, phase) {
  if (phase < 2) return [];
  const text = {
    panel: 'text',
    inputs: ['preprocessing', 'image_encoder', 'audio_encoder'].map((name) => ({ name, target: 'mm_aggregate' })),
    joinOwners: ['mm_aggregate'],
    outputs: ['decode'],
  };
  const speech = {
    panel: 'speech',
    inputs: ['preprocessing', 'image_encoder', 'audio_encoder'].map((name) => ({ name, target: 'thinker' })),
    joinOwners: ['thinker'],
    outputs: phase >= 4 ? ['decode', 'talker_ar', 'code2wav'] : ['decode'],
  };
  if (width >= 600) return phase === 2 ? [text] : [text, speech];
  return [phase === 2 ? text : speech];
}

function requiredFinal(lang, width) {
  const shared = ['preprocessing', 'image_encoder', 'audio_encoder', 'thinker', 'talker_ar'];
  if (lang === 'zh') return [...shared, '同一条构造请求 R', '等待 + 汇合', 'decode → 文字', 'code2wav → 声音', width < 600 ? '纯文字：mm_aggregate 汇合 · 语音：thinker 汇合' : '纯文字服务器'];
  return [...shared, 'same constructed R', 'wait + merge', 'decode → text', 'code2wav → sound', width < 600 ? 'text-only: mm_aggregate' : 'TEXT-ONLY SERVER'];
}

function axisOverlap(a, b) {
  const av = (a.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  const bv = (b.match(/-?\d+(?:\.\d+)?/g) || []).map(Number);
  if (av.length !== 4 || bv.length !== 4) return 0;
  const [ax1, ay1, ax2, ay2] = av;
  const [bx1, by1, bx2, by2] = bv;
  if (ax1 === ax2 && bx1 === bx2 && ax1 === bx1) {
    return Math.max(0, Math.min(Math.max(ay1, ay2), Math.max(by1, by2)) - Math.max(Math.min(ay1, ay2), Math.min(by1, by2)));
  }
  if (ay1 === ay2 && by1 === by2 && ay1 === by1) {
    return Math.max(0, Math.min(Math.max(ax1, ax2), Math.max(bx1, bx2)) - Math.max(Math.min(ax1, ax2), Math.min(bx1, bx2)));
  }
  return 0;
}

async function stageEntry({ lang, width, height, entry, reduced = false }) {
  const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  const mechanismSignatures = new Set();
  try {
    const url = `${BASE}?step=${entry === 'previous' ? 1 : 2}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    if (entry === 'previous') {
      await waitFor(page, `document.querySelector('.counter')?.textContent.includes('01 / 10')`);
      await sleep(300);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '1'`);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 12000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (!seen.has(state.phase)) {
        const detectedPhase = state.phase;
        await sleep(500);
        state = await page.evaluate(stateExpression);
        if (state.phase !== detectedPhase) continue;
        seen.add(state.phase);
        states.push(state);
        const routeSignature = JSON.stringify(state.routes);
        if (state.phase >= 2) mechanismSignatures.add(routeSignature);
        phaseViews.set(`${scope}-p${state.phase}`, `${state.visibleText}|${routeSignature}`);
        if (state.counter !== '02 / 10') fail(scope, `counter ${state.counter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        for (const item of state.footnoteCollisions) fail(scope, `phase ${state.phase} footnote collision ${JSON.stringify(item)}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1 || state.captionBottom > height + 1)) {
          fail(scope, `vertical budget controls=${state.controlsBottom} counter=${state.counterBottom} caption=${state.captionBottom} height=${height}`);
        }
        if (width < 600 && state.svgBottom > state.captionTop + 1) fail(scope, 'figure overlaps caption');
        const expected = expectedRoutes(width, state.phase);
        const actualRoutes = state.routes.map(({ outputPaths, ...route }) => route);
        if (JSON.stringify(actualRoutes) !== JSON.stringify(expected)) fail(scope, `phase ${state.phase} routes ${JSON.stringify(actualRoutes)} != ${JSON.stringify(expected)}`);
        for (const route of state.routes) {
          const edges = Object.entries(route.outputPaths);
          for (let i = 0; i < edges.length; i++) for (let j = i + 1; j < edges.length; j++) {
            const [aName, aPath] = edges[i], [bName, bPath] = edges[j];
            const overlap = axisOverlap(aPath, bPath);
            if (overlap > 0) fail(scope, `phase ${state.phase} ${route.panel} output paths ${aName}/${bName} overlap for ${overlap} units`);
          }
        }
        if (state.phase === FINAL_PHASE) {
          for (const required of requiredFinal(lang, width)) {
            if (!state.visibleText.includes(required)) fail(scope, `final missing ${required}`);
          }
          finalViews.set(scope, `${state.visibleText}|${routeSignature}`);
          writeFileSync(`${OUT}${scope}-final.png`, await page.screenshot());
        } else if ((lang === 'en' && width === 1440 && entry === 'direct') || (lang === 'zh' && width === 390 && entry === 'direct')) {
          writeFileSync(`${OUT}${scope}-p${state.phase}.png`, await page.screenshot());
        }
      }
      if (seen.has(FINAL_PHASE) || reduced) break;
      await sleep(70);
    }
    if (!reduced && seen.size !== FINAL_PHASE + 1) fail(scope, `expected ${FINAL_PHASE + 1} phases, got ${[...seen]}`);
    if (reduced && (!seen.has(FINAL_PHASE) || states.length !== 1)) fail(scope, 'reduced motion did not land directly on final phase');
    if (mechanismSignatures.size !== (reduced ? 1 : 3)) fail(scope, `route mechanism states changed ${mechanismSignatures.size} times`);
    const byPhase = new Map(states.map((state) => [state.phase, state]));
    const speechBefore = byPhase.get(3)?.routes.find((route) => route.panel === 'speech');
    const speechAfter = byPhase.get(4)?.routes.find((route) => route.panel === 'speech');
    if (speechBefore && speechAfter) {
      if (!speechAfter.outputs.includes('decode')) fail(scope, 'audio activation removed the existing decode route');
      const added = speechAfter.outputs.filter((name) => !speechBefore.outputs.includes(name));
      if (JSON.stringify(added) !== JSON.stringify(['talker_ar', 'code2wav'])) fail(scope, `audio activation changed ${JSON.stringify(added)}`);
    } else if (!reduced) fail(scope, 'missing speech before/after audio states');
    stageEntries.push({ scope, lang, width, height, entry, reduced, mechanismChanges: mechanismSignatures.size, states });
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
    await page.goto(`${BASE}?step=2`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=2`);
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
        mathOverflow, mathCount: mathNodes.length, tableOverflow,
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
    if (record.counter !== '02 / 10' || !record.heading?.includes(lang === 'zh' ? '第 2 步' : 'Step 2')) fail(scope, `wrong drawer step: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    for (const required of lang === 'zh' ? ['mm_aggregate', 'thinker', '早到输入投影', '第 3–5 步'] : ['mm_aggregate', 'thinker', 'early-input projections', 'Steps 3–5']) {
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
    else if (a !== b) fail(`${lang}-${width}-seam`, `direct and previous phase ${phase} states differ`);
  }
}

if (axisOverlap('M 260 180 L 260 198', 'M 260 180 L 260 222') !== 18 || axisOverlap('M 245 180 L 245 198', 'M 270 180 L 270 222') !== 0) {
  fail('audit-self-check', 'coincident output-path negative control failed');
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  finding: 'Omni-135', step: 2,
  loopBadgeNote: 'Shared loops badge is excluded from scoped geometry and font checks; Omni-149 remains a separate open P2.',
  stageEntryCount: stageEntries.length,
  stageStateCount,
  reducedStates: stageEntries.filter((entry) => entry.reduced).reduce((sum, entry) => sum + entry.states.length, 0),
  deepEntryCount: deepEntries.length,
  census: { M: stageEntries.every((entry) => entry.mechanismChanges === (entry.reduced ? 1 : 3)) ? 1 : 0, S: 0, F: 0, X: stageEntries.some((entry) => entry.mechanismChanges !== (entry.reduced ? 1 : 3)) ? 1 : 0 },
  minDesktopFont: Math.min(...stageEntries.filter((entry) => entry.width === 1440).flatMap((entry) => entry.states.map((state) => state.minFont))),
  minPhoneFont: Math.min(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.minFont))),
  maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))),
  stageEntries, deepEntries, failures,
};
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ stageEntries: stageEntries.length, stageStateCount, reducedStates: report.reducedStates, deepEntries: deepEntries.length, census: report.census, minDesktopFont: report.minDesktopFont, minPhoneFont: report.minPhoneFont, maxPhoneControlsBottom: report.maxPhoneControlsBottom, failures }, null, 2));
if (failures.length) process.exitCode = 1;
