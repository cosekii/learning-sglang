import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4324/learning-sglang/ml-sys/ch/01-measure-inference/';
const OUT = fileURLToPath(new URL('../.bot/out/ml162-audit/', import.meta.url));
const STEP = 8;
const FINAL_PHASE = 5;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
const chainEntries = [];
const seamLayoutEntries = [];
const normalSeamEntries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
const urlFor = (step) => `${BASE}?step=${step}`;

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
  const bars = [...svg.querySelectorAll('[data-request-bar]')].map((el) => ({
    batch: el.getAttribute('data-request-bar'), rank: +el.getAttribute('data-rank'),
    latency: +el.getAttribute('data-latency'), fill: el.getAttribute('fill'),
  }));
  const count = (batch, fill) => bars.filter((bar) => bar.batch === batch && bar.fill === fill).length;
  const captionEl = document.querySelector('.caption');
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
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
    smallFonts: texts.filter((r) => r.size < 10).map((r) => ({ text: r.text, size: r.size })),
    overflow, overlaps,
    bars,
    barCounts: Object.fromEntries(['A', 'B'].flatMap((batch) => ['var(--fg)', 'var(--accent)', 'var(--line)'].map((fill) => [batch + fill, count(batch, fill)]))),
    barSignature: bars.map((bar) => bar.batch + bar.rank + ':' + bar.latency + ':' + bar.fill).join('|'),
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    captionBottom: captionEl?.getBoundingClientRect().bottom,
    captionTop: captionEl?.getBoundingClientRect().top,
    svgHeight: sr.height,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);
if (!stateExpression.includes('replace(/\\s+/g')) throw new Error('whitespace guard drifted');

function checkState(scope, state, width, height, expectedStep = STEP) {
  const counter = `${String(expectedStep).padStart(2, '0')} / 08`;
  if (state.counter !== counter) fail(scope, `counter ${state.counter}, expected ${counter}`);
  if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch in phase ${state.phase}`);
  for (const item of state.overflow) fail(scope, `phase ${state.phase} SVG overflow ${JSON.stringify(item)}`);
  for (const item of state.overlaps) fail(scope, `phase ${state.phase} text overlap ${JSON.stringify(item)}`);
  if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
  if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${JSON.stringify(state.smallFonts)}`);
  if (width < 600 && (state.controlsBottom > height + 1 || state.captionBottom > height + 1)) {
    fail(scope, `vertical budget caption=${state.captionBottom} controls=${state.controlsBottom}>${height}`);
  }
}

function checkBars(scope, state, batch, partitioned, onTarget) {
  const total = state.bars.filter((bar) => bar.batch === batch).length;
  if (total !== 100) fail(scope, `${batch} has ${total} bars, expected 100`);
  const accent = state.barCounts[batch + 'var(--accent)'];
  const grey = state.barCounts[batch + 'var(--line)'];
  const neutral = state.barCounts[batch + 'var(--fg)'];
  const expected = partitioned ? [onTarget, 100 - onTarget, 0] : [0, 0, 100];
  if (JSON.stringify([accent, grey, neutral]) !== JSON.stringify(expected)) {
    fail(scope, `${batch} fills accent/grey/neutral=${[accent, grey, neutral]}, expected ${expected}`);
  }
  const wrongLatency = state.bars.find((bar) => bar.batch === batch && bar.fill === 'var(--accent)' && bar.latency > 250);
  if (wrongLatency) fail(scope, `${batch} over-target bar is blue: ${JSON.stringify(wrongLatency)}`);
}

function checkMechanism(scope, state, lang) {
  const phase = state.phase;
  const text = state.visibleText;
  const aFormula = /51 ÷ 20/.test(text);
  const bFormula = /50 ÷ 25/.test(text);
  if (phase === 0 && /E2E ≤ 250 ms/.test(text)) fail(scope, 'negative control: target line appeared in phase 0');
  if (phase >= 1 && !/E2E ≤ 250 ms/.test(text)) fail(scope, 'shared 250 ms target missing');
  if (phase < 3 && aFormula) fail(scope, `negative control: A Goodput appeared in phase ${phase}`);
  if (phase < 5 && bFormula) fail(scope, `negative control: B Goodput appeared in phase ${phase}`);
  checkBars(scope, state, 'A', phase >= 2, 51);
  checkBars(scope, state, 'B', phase >= 4, 50);
  if (phase >= 3) {
    if (!aFormula || !/2.55/.test(text)) fail(scope, 'A Goodput 51 ÷ 20 = 2.55 missing');
    const count = lang === 'zh' ? /A · 51 个达标 \+ 49 个超标/ : /A · 51 on target \+ 49 over target/;
    if (!count.test(text)) fail(scope, 'A 51 on target + 49 over target missing');
  }
  if (phase >= 5) {
    if (!bFormula || !/= 2\s*(?:\||$)/.test(text)) fail(scope, 'B Goodput 50 ÷ 25 = 2 missing');
    const count = lang === 'zh' ? /B · 50 个达标 \+ 50 个超标/ : /B · 50 on target \+ 50 over target/;
    if (!count.test(text)) fail(scope, 'B 50 on target + 50 over target missing');
    if (!/100 ÷ 20/.test(text) || !/100 ÷ 25/.test(text)) fail(scope, 'throughput comparison missing');
    if (!/Next:|下一章/.test(text)) fail(scope, 'next-chapter question missing');
  }
}

async function stageEntry(lang, width, height, entry, reduced = false, sharedPage = null) {
  const scope = `s8-${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  console.error(scope);
  const page = sharedPage ?? await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
  const states = [];
  try {
    const direct = entry === 'direct';
    const startStep = direct ? STEP : STEP - 1;
    const url = urlFor(startStep);
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
    if (!direct) {
      await sleep(250);
      await page.press('ArrowRight');
    }
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
    const seen = new Set();
    const started = Date.now();
    while (Date.now() - started < 20000) {
      let state = await page.evaluate(stateExpression);
      if (!state) throw new Error('missing figure');
      if (state.step !== STEP) throw new Error(`wrong step ${state.step}`);
      if (!seen.has(state.phase)) {
        await sleep(350);
        state = await page.evaluate(stateExpression);
        seen.add(state.phase);
        const signature = state.visibleText + state.barSignature;
        if (states.length && signature === states.at(-1).signature) fail(scope, `phase ${state.phase}: mechanism did not change`);
        states.push({ ...state, signature });
        checkState(scope, state, width, height);
        checkMechanism(scope, state, lang);
        if ((lang === 'zh' && width === 390 && entry === 'direct' && !reduced && state.phase >= 2)
          || (lang === 'en' && width === 1440 && entry === 'direct' && !reduced && state.phase >= 2)) {
          writeFileSync(`${OUT}step8-${lang}-${width}-direct-p${state.phase}.png`, await page.screenshot());
        }
        if (state.phase === state.finalPhase) break;
      }
    }
    const expectedPhases = reduced ? [FINAL_PHASE] : [0, 1, 2, 3, 4, 5];
    if (JSON.stringify([...seen]) !== JSON.stringify(expectedPhases)) fail(scope, `phases ${JSON.stringify([...seen])}, expected ${expectedPhases}`);
    stageEntries.push({ scope, lang, width, entry, reduced, states: states.map(({ signature, ...state }) => state) });
  } catch (error) {
    fail(scope, error.stack || String(error));
  } finally {
    if (!sharedPage) await page.close();
  }
}

async function deepEntry(lang, width, sharedPage = null) {
  const scope = `s8-${lang}-${width}-deep`;
  const height = width < 600 ? 844 : 900;
  const page = sharedPage ?? await browser.tab({ width, height, mobile: width < 600, reducedMotion: true });
  try {
    await page.goto(urlFor(STEP));
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(urlFor(STEP));
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${STEP - 1}'`);
    await page.evaluate(`document.querySelector('button.deep')?.click()`);
    await waitFor(page, `document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'true'`);
    const state = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body');
      const panel = document.querySelector('#deep-panel');
      const bodyRect = body.getBoundingClientRect();
      const outside = [...body.querySelectorAll('.katex-display, table')].map((el) => {
        const r = el.getBoundingClientRect();
        return { kind: el.tagName, left: r.left - bodyRect.left, right: r.right - bodyRect.right };
      }).filter((r) => r.left < -1 || r.right > 1);
      const stageSizes = [...document.querySelectorAll('.viz svg text')].filter((el) => {
        const style = getComputedStyle(el);
        return el.textContent.trim() && style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) >= 0.9;
      }).map((el) => {
        const ctm = el.getScreenCTM();
        return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
      });
      const caption = document.querySelector('.caption');
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        panelOpen: !!panel,
        focusInside: panel?.contains(document.activeElement),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        outside,
        stageMinFont: stageSizes.length ? Math.min(...stageSizes) : 0,
        stageCaptionOverflow: caption ? caption.scrollHeight - caption.clientHeight : null,
        text: body.innerText.replace(/\\s+/g, ' ').trim(),
      };
    })()`);
    if (state.expanded !== 'true' || !state.panelOpen || !state.focusInside) fail(scope, `drawer state ${JSON.stringify(state)}`);
    if (state.bodyOverflow > 1 || state.documentOverflow > 1 || state.outside.length) fail(scope, `drawer overflow ${JSON.stringify(state)}`);
    if (state.stageMinFont < 10 || state.stageCaptionOverflow > 1) fail(scope, `open-drawer stage ${JSON.stringify({ font: state.stageMinFont, caption: state.stageCaptionOverflow })}`);
    for (const pattern of [/50/, /25/, /Goodput/, lang === 'zh' ? /两批/ : /both batches/i]) {
      if (!pattern.test(state.text)) fail(scope, `deep comparison fact missing ${pattern}`);
    }
    if (lang === 'zh' && width === 390) writeFileSync(`${OUT}step8-zh-390-deep.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `document.activeElement === document.querySelector('button.deep')`, 2500);
    deepEntries.push({ scope, lang, width, ...state, text: undefined });
  } catch (error) {
    fail(scope, error.stack || String(error));
  } finally {
    if (!sharedPage) await page.close();
  }
}

async function seamLayoutEntry(step, lang, width, entry, sharedPage = null) {
  const scope = `s${step}-${lang}-${width}-${entry}-final`;
  console.error(scope);
  const page = sharedPage ?? await browser.tab({ width, height: 844, mobile: true, reducedMotion: true });
  try {
    const startStep = entry === 'direct' ? step : step - 1;
    await page.goto(urlFor(startStep));
    await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
    await page.goto(urlFor(startStep));
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${startStep - 1}'`);
    if (entry === 'previous') await page.press('ArrowRight');
    await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
    await sleep(350);
    const state = await page.evaluate(stateExpression);
    checkState(scope, state, width, 844, step);
    if (lang === 'zh' && width === 390 && entry === 'direct') {
      writeFileSync(`${OUT}step${step}-zh-390-final.png`, await page.screenshot());
    }
    seamLayoutEntries.push({ scope, step, lang, width, entry, state });
  } catch (error) {
    fail(scope, error.stack || String(error));
  } finally {
    if (!sharedPage) await page.close();
  }
}

async function normalSeamEntry() {
  const scope = 'normal-seam-zh-390';
  console.error(scope);
  const page = await browser.tab({ width: 390, height: 844, mobile: true });
  const steps = [];
  try {
    await page.goto(urlFor(5));
    await page.evaluate(`localStorage.setItem('lang','zh'); localStorage.setItem('deep','0')`);
    await page.goto(urlFor(5));
    for (const step of [5, 6, 7, 8]) {
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
      const states = [];
      const seen = new Set();
      const started = Date.now();
      while (Date.now() - started < 30000) {
        let state = await page.evaluate(stateExpression);
        if (!seen.has(state.phase)) {
          await sleep(300);
          state = await page.evaluate(stateExpression);
          seen.add(state.phase);
          states.push(state);
          checkState(`${scope}-s${step}`, state, 390, 844, step);
          if (step === 8) checkMechanism(`${scope}-s${step}`, state, 'zh');
          if (state.phase === state.finalPhase) break;
        }
      }
      const finalPhase = states.at(-1)?.finalPhase;
      const expected = Array.from({ length: finalPhase + 1 }, (_, phase) => phase);
      if (JSON.stringify([...seen]) !== JSON.stringify(expected)) {
        fail(`${scope}-s${step}`, `phases ${JSON.stringify([...seen])}, expected ${JSON.stringify(expected)}`);
      }
      if (step < 8) writeFileSync(`${OUT}step${step}-normal-chain-final.png`, await page.screenshot());
      steps.push({ step, states });
      if (step < 8) await page.press('ArrowRight');
    }
    normalSeamEntries.push({ scope, steps });
  } catch (error) {
    fail(scope, error.stack || String(error));
  } finally {
    await page.close();
  }
}

async function chainEntry(lang, width) {
  const scope = `chain-${lang}-${width}`;
  const page = await browser.tab({ width, height: width < 600 ? 844 : 900, mobile: width < 600, reducedMotion: true });
  const states = [];
  try {
    for (const step of [5, 6, 7, 8]) {
      await page.goto(urlFor(step));
      await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
      await page.goto(urlFor(step));
      await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 1}'`);
      const text = await page.evaluate(`[...document.querySelectorAll('.viz svg text')].map((el) => el.textContent.trim()).join(' | ')`);
      states.push({ step, text });
      for (const pattern of [/51×200 \+ 48×300 \+ 1×2000 ms/, /50×250 \+ 49×400 \+ 1×2000 ms/]) {
        if (step !== 7 && !pattern.test(text)) fail(scope, `step ${step} lost distribution ${pattern}`);
      }
      if (step >= 7 && (!/100 ÷ 20/.test(text) || !/100 ÷ 25/.test(text))) fail(scope, `step ${step} lost both test windows`);
      if (step === 8 && (!/51 ÷ 20/.test(text) || !/50 ÷ 25/.test(text))) fail(scope, 'Step 8 did not consume both earlier distributions and windows');
    }
    chainEntries.push({ scope, lang, width, states });
  } catch (error) {
    fail(scope, error.stack || String(error));
  } finally {
    await page.close();
  }
}

if (!process.env.SEAM_ONLY) {
  for (const [width, reduced, cases] of [
    [1440, false, [['en', 'direct'], ['en', 'previous'], ['zh', 'direct'], ['zh', 'previous']]],
    [360, false, [['zh', 'direct'], ['zh', 'previous'], ['en', 'direct']]],
    [390, false, [['zh', 'direct'], ['zh', 'previous'], ['en', 'direct']]],
    [430, false, [['zh', 'direct'], ['zh', 'previous'], ['en', 'direct'], ['en', 'previous']]],
    [1440, true, [['en', 'direct']]],
    [390, true, [['zh', 'direct']]],
  ]) {
    const page = await browser.tab({ width, height: width < 600 ? 844 : 900, mobile: width < 600, reducedMotion: reduced });
    try {
      for (const [lang, entry] of cases) await stageEntry(lang, width, width < 600 ? 844 : 900, entry, reduced, page);
    } finally {
      await page.close();
    }
  }
  for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab({ width, height: width < 600 ? 844 : 900, mobile: width < 600, reducedMotion: true });
    try {
      for (const lang of ['en', 'zh']) await deepEntry(lang, width, page);
    } finally {
      await page.close();
    }
  }
  for (const [lang, width] of [['en', 1440], ['zh', 1440], ['zh', 390]]) await chainEntry(lang, width);
}
for (const width of [360, 390, 430]) {
  const page = await browser.tab({ width, height: 844, mobile: true, reducedMotion: true });
  try {
    for (const step of [5, 6, 7]) for (const lang of ['en', 'zh']) for (const entry of ['direct', 'previous']) {
      await seamLayoutEntry(step, lang, width, entry, page);
    }
  } finally {
    await page.close();
  }
}
await normalSeamEntry();

await browser.close();
const report = { step: STEP, stageEntries, deepEntries, chainEntries, seamLayoutEntries, normalSeamEntries, failures };
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({
  step: STEP,
  stageEntries: stageEntries.length,
  stageStates: stageEntries.reduce((n, entry) => n + entry.states.length, 0),
  deepStates: deepEntries.length,
  chainStates: chainEntries.reduce((n, entry) => n + entry.states.length, 0),
  seamFinalStates: seamLayoutEntries.length,
  normalSeamStates: normalSeamEntries.reduce((n, entry) => n + entry.steps.reduce((m, step) => m + step.states.length, 0), 0),
  minFont: Math.min(...stageEntries.flatMap((entry) => entry.states.map((state) => state.minFont))),
  maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))),
  maxSeamControlsBottom: Math.max(...seamLayoutEntries.map((entry) => entry.state.controlsBottom)),
  failures,
}, null, 2));
if (failures.length) process.exit(1);
