import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:5125/learning-sglang/omni/ch/34-moss-transcribe-diarize/';
const STEP = Number(process.env.STEP || 6);
const OUT = (process.env.OUT || new URL(`../.bot/out/omni34-step${STEP}-audit/`, import.meta.url).pathname).replace(/\/?$/, '/');
const FINAL_PHASE = STEP === 6 ? 5 : 7;
const COUNTER = STEP === 6 ? '06 / 07' : '07 / 07';
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);

async function waitFor(page, expression, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(80);
  }
  throw new Error(`Timed out: ${expression}`);
}

const stateExpression = String.raw`(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig?.querySelector('svg');
  if (!fig || !svg) return null;
  const shown = (el) => {
    if (!el) return false;
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity < 0.05) return false;
      if (node === svg) break;
    }
    return true;
  };
  const textOf = (el) => [...el.querySelectorAll('text')].filter(shown).map((node) => node.textContent).join(' ').replace(/\s+/g, ' ').trim();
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
  const records = [...fig.querySelectorAll('[data-response-segment]')].map((el) => ({
    id: el.getAttribute('data-response-segment'), state: el.getAttribute('data-state'), text: textOf(el),
  }));
  const markup = fig.querySelector('[data-response-markup]');
  const caller = fig.querySelector('[data-response-caller]');
  const next = fig.querySelector('[data-response-next]');
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\((--[^,)]+)\)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const probe = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
  probe.style.fill = 'var(--accent)';
  svg.appendChild(probe);
  const accentPaint = getComputedStyle(probe).fill;
  probe.remove();
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  const caption = document.querySelector('.caption');
  const parsed = +(svg.dataset.parsedSegments || 0);
  const callerSegments = +(svg.dataset.callerSegments || 0);
  const nextShown = shown(next);
  const precedence = [...fig.querySelectorAll('[data-precedence-case]')].map((el) => ({
    id: el.getAttribute('data-precedence-case'), selected: el.getAttribute('data-selected') === 'true',
    final: el.getAttribute('data-final'), text: textOf(el),
    selectedPaint: el.querySelector('[data-selected-label]') ? getComputedStyle(el.querySelector('[data-selected-label]')).fill : '',
  }));
  const precedenceSelected = +(svg.dataset.precedenceSelected || 0);
  const precedenceClamped = +(svg.dataset.precedenceClamped || 0);
  const precedenceSummary = svg.dataset.precedenceSummary === 'true';
  const mechanism = [shown(markup), parsed, callerSegments, nextShown, records.map((r) => r.id + ':' + r.state + ':' + r.text).join('|'),
    precedenceSelected, precedenceClamped, precedenceSummary, precedence.map((r) => r.id + ':' + r.selected + ':' + r.final + ':' + r.text).join('|')].join('::');
  return {
    phase: +fig.dataset.animationPhase, finalPhase: +fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), captionText: caption?.textContent.replace(/\s+/g, ' ').trim(),
    captionOverflow: caption ? caption.scrollHeight - caption.clientHeight : null,
    visibleText: texts.map((r) => r.text).join(' | '), minFont: texts.length ? Math.min(...texts.map((r) => r.size)) : null,
    overflow, overlaps, undefinedVars, accentPaint, records, parsed, callerSegments, nextShown, mechanism,
    precedence, precedenceSelected, precedenceClamped, precedenceSummary,
    callerText: caller ? textOf(caller) : '',
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom, counterBottom: counter?.bottom,
    svgHeight: sr.height, documentHeight: document.documentElement.scrollHeight, viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

function checkStage(scope, state, width, lang) {
  if (STEP === 7) {
    if (state.precedenceSelected !== Math.min(state.phase, 3)) fail(scope, `phase ${state.phase} selected=${state.precedenceSelected}`);
    if (state.precedenceClamped !== Math.min(Math.max(state.phase - 3, 0), 3)) fail(scope, `phase ${state.phase} clamped=${state.precedenceClamped}`);
    if (state.precedenceSummary !== (state.phase >= 7)) fail(scope, `phase ${state.phase} summary=${state.precedenceSummary}`);
    if (state.precedence.length !== 3) fail(scope, `case count=${state.precedence.length}`);
    const finals = { A: '32', B: '50', C: '50' };
    for (const record of state.precedence) {
      const i = record.id.charCodeAt(0) - 65;
      if (record.selected !== (state.phase > i)) fail(scope, `case ${record.id} selected=${record.selected}`);
      const expectedFinal = state.phase >= i + 4 ? finals[record.id] : 'pending';
      if (record.final !== expectedFinal) fail(scope, `case ${record.id} final=${record.final}, expected ${expectedFinal}`);
    }
    if (state.phase === FINAL_PHASE) {
      for (const record of state.precedence) {
        if (!record.selected || record.selectedPaint !== state.accentPaint) fail(scope, `case ${record.id} selected paint=${record.selectedPaint}, expected ${state.accentPaint}`);
      }
      const required = ['selected=32', 'selected=64', 'selected=600', 'min(32,50)=32', 'min(64,50)=50', 'min(600,50)=50', lang === 'zh' ? '本章收尾' : 'CHAPTER CLOSES'];
      if (width >= 600) required.push(lang === 'zh' ? '新的 60 秒比较例' : 'NEW 60 s AUDIO');
      for (const text of required) {
        if (!state.visibleText.includes(text)) fail(scope, `final missing ${text}`);
      }
    }
    return;
  }
  const expectedParsed = Math.min(Math.max(state.phase - 1, 0), 2);
  const expectedCaller = state.phase >= 4 ? 2 : 0;
  if (state.parsed !== expectedParsed) fail(scope, `phase ${state.phase} parsed=${state.parsed}, expected ${expectedParsed}`);
  if (state.callerSegments !== expectedCaller) fail(scope, `phase ${state.phase} caller=${state.callerSegments}, expected ${expectedCaller}`);
  if (state.nextShown !== (state.phase >= 5)) fail(scope, `phase ${state.phase} next=${state.nextShown}`);
  if (state.records.length !== 2) fail(scope, `response record count=${state.records.length}`);
  for (const record of state.records) {
    const i = +record.id;
    const expected = state.phase >= i + 2 ? 'parsed' : 'waiting';
    if (record.state !== expected) fail(scope, `segment ${record.id} state=${record.state}, expected ${expected}`);
    if (expected === 'parsed' && !record.text.includes(`id=${record.id}`) && !record.text.includes(`${record.id} ·`)) fail(scope, `segment ${record.id} missing parsed fields`);
  }
  if (state.phase < 4 && /0\.00–1\.20|1\.30–3\.00/.test(state.callerText)) fail(scope, `phase ${state.phase} caller output arrived early`);
  if (state.phase === FINAL_PHASE) {
    const required = ['payload.get("segments", [])', 'applied_keyterms=2', lang === 'zh' ? '独立 3 秒 parser fixture' : 'SEPARATE 3 s PARSER FIXTURE', lang === 'zh' ? '下一步' : 'NEXT'];
    if (width >= 600) required.push('id=0', 'id=1');
    for (const text of required) {
      if (!state.visibleText.includes(text)) fail(scope, `final missing ${text}`);
    }
    for (const text of ['[0.00–1.20]', '[1.30–3.00]', '[S01]Hello there.', '[S02]How are you.']) {
      if (!state.callerText.includes(text)) fail(scope, `caller missing ${text}`);
    }
  }
}

async function stageEntry(lang, width, height, entry, reduced = false) {
  const scope = `${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  const signatures = new Set();
  try {
    await page.goto(`${BASE}?step=${entry === 'previous' ? STEP - 1 : STEP}`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=${entry === 'previous' ? STEP - 1 : STEP}`);
    await sleep(700);
    if (entry === 'previous') {
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 2}'`);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 30000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (!seen.has(state.phase)) {
        await sleep(400);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        states.push(state);
        signatures.add(state.mechanism);
        if (state.counter !== COUNTER) fail(scope, `counter ${state.counter}`);
        if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch phase ${state.phase}`);
        for (const item of state.overflow) fail(scope, `phase ${state.phase} overflow ${JSON.stringify(item)}`);
        for (const item of state.overlaps) fail(scope, `phase ${state.phase} overlap ${JSON.stringify(item)}`);
        for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
        if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
        if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${state.minFont}`);
        if (width < 600 && (state.controlsBottom > height + 1 || state.counterBottom > height + 1)) fail(scope, `controls below viewport controls=${state.controlsBottom} counter=${state.counterBottom}`);
        checkStage(scope, state, width, lang);
        if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${OUT}s${STEP}-${scope}-p${state.phase}.png`, await page.screenshot());
      }
      if (reduced ? seen.has(FINAL_PHASE) : seen.size === FINAL_PHASE + 1) break;
      await sleep(100);
    }
    if (!seen.has(FINAL_PHASE)) fail(scope, `saw phases ${[...seen]}, missing ${FINAL_PHASE}`);
    if (reduced && states.length !== 1) fail(scope, `reduced states=${states.length}`);
    stageEntries.push({ scope, lang, width, height, entry, reduced, states, mechanismChanges: signatures.size });
  } catch (error) {
    fail(scope, error.stack || error.message);
  } finally {
    await page.close();
  }
}

async function deepEntry(lang, width, height) {
  const scope = `deep-${lang}-${width}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: true });
  try {
    await page.goto(`${BASE}?step=${STEP}`);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(`${BASE}?step=${STEP}`);
    await sleep(700);
    await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationPhase === f.dataset.animationFinalPhase; })()`);
    await page.press('D');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    await sleep(400);
    const record = await page.evaluate(String.raw`(() => {
      const panel = document.querySelector('#deep-panel');
      const body = document.querySelector('.deep-body');
      const br = body.getBoundingClientRect();
      const figures = [...document.querySelectorAll('figure.viz svg text')].filter((el) => getComputedStyle(el).display !== 'none').map((el) => {
        const ctm = el.getScreenCTM();
        return parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1);
      });
      const formulaOverflow = [...body.querySelectorAll('.katex-display')].map((el) => el.scrollWidth - el.clientWidth);
      const mathOverflow = [...body.querySelectorAll('.katex')].map((el) => {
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
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: panel.open,
        focusInside: panel.contains(document.activeElement), bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        formulaOverflow, mathOverflow, mathCount: body.querySelectorAll('.katex').length, tableOverflow,
        rawMath: visibleBody.textContent.includes('$$'), katexErrors: body.querySelectorAll('.katex-error').length,
        minStageFont: Math.min(...figures), captionOverflow: caption.scrollHeight - caption.clientHeight,
        heading: body.querySelector('h2')?.textContent, counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
        text: visibleBody.textContent.replace(/\s+/g, ' ').trim(),
      };
    })()`);
    if (record.expanded !== 'true' || !record.open || !record.focusInside) fail(scope, 'drawer identity or focus failed');
    if (record.counter !== COUNTER || !record.heading?.includes(lang === 'zh' ? `第 ${STEP} 步` : `Step ${STEP}`)) fail(scope, `wrong drawer step: ${record.counter} ${record.heading}`);
    if (record.bodyOverflow > 1 || record.documentOverflow > 1 || record.captionOverflow > 1) fail(scope, `drawer overflow body=${record.bodyOverflow} page=${record.documentOverflow} caption=${record.captionOverflow}`);
    if (!record.mathCount || record.formulaOverflow.some((n) => n > 1) || record.mathOverflow.some((n) => n > 1) || record.tableOverflow.some((n) => n > 1)) fail(scope, 'formula or table overflow');
    if (record.rawMath || record.katexErrors) fail(scope, 'raw math or KaTeX error');
    if (record.minStageFont < 10) fail(scope, `drawer-open stage font ${record.minStageFont}`);
    const deepRequired = STEP === 6
      ? ['payload.get("segments", [])', 'applied_keyterms=2', 'duration=3.0', lang === 'zh' ? '源码背景' : 'Source background']
      : ['request_builder', '60', lang === 'zh' ? '源码背景' : 'Source background'];
    for (const required of deepRequired) {
      if (!record.text.includes(required)) fail(scope, `deep missing ${required}`);
    }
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
  const direct = [
    ['en', 1440, 900], ['zh', 1440, 900],
    ['zh', 360, 844], ['zh', 390, 844], ['zh', 430, 844],
    ['en', 360, 844], ['en', 390, 844], ['en', 430, 844],
  ];
  for (const [lang, width, height] of direct) await stageEntry(lang, width, height, 'direct');
  for (const [lang, width, height] of [['en', 1440, 900], ['zh', 1440, 900], ['zh', 390, 844]]) await stageEntry(lang, width, height, 'previous');
  await stageEntry('en', 1440, 900, 'direct', true);
  await stageEntry('zh', 390, 844, 'direct', true);
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width, width === 1440 ? 900 : 844);
} finally {
  await browser.close();
}

const stageStateCount = stageEntries.reduce((sum, entry) => sum + entry.states.length, 0);
const report = {
  base: BASE, capturedAt: new Date().toISOString(), step: STEP, totalSteps: 7,
  stageEntryCount: stageEntries.length, stageStateCount,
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
