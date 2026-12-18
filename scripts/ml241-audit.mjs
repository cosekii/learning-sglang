import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4324/learning-sglang/ml-sys/ch/32-expert-load-balancing/';
const OUT = fileURLToPath(new URL('../.bot/out/ml241-audit/', import.meta.url));
const STEP = 5;
const FINAL_PHASE = 5;
mkdirSync(OUT, { recursive: true });
const browser = await launch({ port: 0 });
const failures = [];
const stageEntries = [];
const deepEntries = [];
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
  const nodeUncontained = [...fig.querySelectorAll('[data-consumer-node]')].filter(shown).flatMap((node) => {
    const bound = node.querySelector('rect')?.getBoundingClientRect();
    if (!bound) return [];
    return [...node.querySelectorAll('text')].filter(shown).map((el) => {
      const r = el.getBoundingClientRect();
      return { node: node.getAttribute('data-consumer-node'), text: el.textContent.trim(), by: Math.max(bound.left - r.left, r.right - bound.right, bound.top - r.top, r.bottom - bound.bottom) };
    }).filter((item) => item.by > 1);
  });
  const panelUncontained = [...fig.querySelectorAll('[data-consumer-chain]')].filter(shown).flatMap((chain) => {
    const bound = chain.querySelector('[data-consumer-panel]')?.getBoundingClientRect();
    if (!bound) return [];
    return [...chain.querySelectorAll('text')].filter(shown).map((el) => {
      const r = el.getBoundingClientRect();
      return { node: 'panel', text: el.textContent.trim(), by: Math.max(bound.left - r.left, r.right - bound.right, bound.top - r.top, r.bottom - bound.bottom) };
    }).filter((item) => item.by > 0.5);
  });
  const uncontained = [...nodeUncontained, ...panelUncontained];
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const visibleAttribute = (selector, name) => {
    const el = fig.querySelector(selector);
    return el && shown(el) ? el.getAttribute(name) : null;
  };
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
    overflow, overlaps, uncontained, undefinedVars,
    phy2logRows: [...fig.querySelectorAll('[data-phy2log-node]')].filter(shown).map((el) => el.textContent.trim()),
    log2phyRows: [...fig.querySelectorAll('[data-log2phy]')].filter(shown).map((el) => el.getAttribute('data-log2phy')),
    consumerChain: visibleAttribute('[data-consumer-chain]', 'data-consumer-chain'),
    consumerNodes: [...fig.querySelectorAll('[data-consumer-node]')].filter(shown).map((el) => el.getAttribute('data-consumer-node')),
    dispatchConsumer: visibleAttribute('[data-dispatch-consumer]', 'data-dispatch-consumer'),
    documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls?.bottom,
    captionBottom: captionEl?.getBoundingClientRect().bottom,
    svgHeight: sr.height,
    documentHeight: document.documentElement.scrollHeight,
    viewportHeight: innerHeight,
  };
})()`;
new Function(stateExpression);

function checkState(scope, state, width, height) {
  if (state.counter !== '05 / 05') fail(scope, `counter ${state.counter}, expected 05 / 05`);
  if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch in phase ${state.phase}`);
  for (const item of state.overflow) fail(scope, `phase ${state.phase} SVG overflow ${JSON.stringify(item)}`);
  for (const item of state.overlaps) fail(scope, `phase ${state.phase} text overlap ${JSON.stringify(item)}`);
  for (const item of state.uncontained) fail(scope, `phase ${state.phase} consumer text outside its box ${JSON.stringify(item)}`);
  for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
  if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
  if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${JSON.stringify(state.smallFonts)}`);
  if (width < 600 && (state.controlsBottom > height + 1 || state.captionBottom > height + 1)) {
    fail(scope, `vertical budget caption=${state.captionBottom} controls=${state.controlsBottom}>${height}`);
  }
}

function checkMechanism(scope, state) {
  const phase = state.phase;
  if (phase < 4 && state.consumerChain) fail(scope, `negative control: consumer chain appeared in phase ${phase}`);
  if (phase < 5 && state.dispatchConsumer) fail(scope, `negative control: dispatch appeared in phase ${phase}`);
  if (phase < 2 && state.phy2logRows.length !== 2) fail(scope, `phase ${phase}: phy2log rows ${state.phy2logRows.length}, expected 2`);
  if (phase >= 1 && phase < 2 && !/1 2 1 1 2 2/.test(state.visibleText)) fail(scope, 'logcnt first six values missing');
  if (phase >= 2 && phase < 4) {
    const expected = phase >= 3 ? ['E10', 'E5', 'E1', 'E4'] : ['E10', 'E5'];
    if (JSON.stringify(state.log2phyRows) !== JSON.stringify(expected)) fail(scope, `phase ${phase}: log2phy rows ${JSON.stringify(state.log2phyRows)}, expected ${JSON.stringify(expected)}`);
  }
  if (phase >= 3 && !/groups % nodes ≠ 0 → global|组数 % 节点数 ≠ 0 → global/.test(state.visibleText)) fail(scope, 'global-branch scope missing');
  if (phase >= 4) {
    if (state.consumerChain !== 'E10-r1-p10-GPU5') fail(scope, `consumer chain ${state.consumerChain}`);
    const expectedNodes = phase >= 5 ? ['router', 'logcnt', 'log2phy', 'gpu', 'phy2log', 'dispatch'] : ['router', 'logcnt', 'log2phy', 'gpu', 'phy2log'];
    if (JSON.stringify(state.consumerNodes) !== JSON.stringify(expectedNodes)) fail(scope, `phase ${phase}: nodes ${JSON.stringify(state.consumerNodes)}, expected ${JSON.stringify(expectedNodes)}`);
    for (const pattern of [/r=1/, /logcnt/, /2/, /log2phy/, /p10/, /GPU5/, /phy2log/, /E10/]) {
      if (!pattern.test(state.visibleText)) fail(scope, `phase ${phase}: consumer fact missing ${pattern}`);
    }
    if (!/2 slots|2 槽/.test(state.visibleText)) fail(scope, 'two-slots-per-GPU label missing');
    if (!/⌊10÷2⌋=5/.test(state.visibleText)) fail(scope, 'GPU5 substitution missing');
    if (!/r0 = original|r0 = 原有/.test(state.visibleText)) fail(scope, 'zero-based replica-rank definition missing');
    if (!/CONSTRUCTED|constructed route|构造消费例|构造路由/.test(state.visibleText)) fail(scope, 'constructed-consumer label missing');
  }
  if (phase === FINAL_PHASE) {
    if (state.dispatchConsumer !== 'E10-r1-GPU5-p10') fail(scope, `dispatch consumer ${state.dispatchConsumer}`);
    if (!/Ch\. 29 Step 3|Ch\.29 Step 3/.test(state.visibleText)) fail(scope, 'Ch. 29 Step 3 interface reference missing');
    if (!/not the same request|new request|不是同一请求|非同一请求|新请求/.test(state.visibleText)) fail(scope, 'separate-request boundary missing');
    if (!/GPU5/.test(state.captionText) || !/dispatch/.test(state.captionText)) fail(scope, 'caption does not close at GPU5 dispatch');
  }
}

async function stageEntry(lang, width, height, entry, reduced = false) {
  const scope = `s5-${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: reduced });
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
        if (states.length && state.visibleText === states.at(-1).visibleText) fail(scope, `phase ${state.phase}: mechanism text did not change`);
        states.push(state);
        checkState(scope, state, width, height);
        checkMechanism(scope, state);
        if (state.phase === state.finalPhase) {
          if ((lang === 'zh' && width === 390 && entry === 'direct' && !reduced) || (lang === 'en' && width === 1440 && entry === 'direct' && !reduced)) {
            writeFileSync(`${OUT}step5-${lang}-${width}-direct-final.png`, await page.screenshot());
          }
          break;
        }
      }
    }
    const expectedPhases = reduced ? [FINAL_PHASE] : [0, 1, 2, 3, 4, 5];
    if (JSON.stringify([...seen]) !== JSON.stringify(expectedPhases)) fail(scope, `phases ${JSON.stringify([...seen])}, expected ${expectedPhases}`);
    stageEntries.push({ scope, lang, width, entry, reduced, states });
  } catch (error) {
    fail(scope, error.stack || String(error));
  } finally {
    await page.close();
  }
}

async function deepEntry(lang, width) {
  const scope = `s5-${lang}-${width}-deep`;
  const height = width < 600 ? 844 : 900;
  const page = await browser.tab({ width, height, mobile: width < 600, reducedMotion: true });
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
    if (!state.expanded || !state.panelOpen || !state.focusInside) fail(scope, `drawer state ${JSON.stringify(state)}`);
    if (state.bodyOverflow > 1 || state.documentOverflow > 1 || state.outside.length) fail(scope, `drawer overflow ${JSON.stringify(state)}`);
    if (state.stageMinFont < 10 || state.stageCaptionOverflow > 1) fail(scope, `open-drawer stage ${JSON.stringify({ font: state.stageMinFont, caption: state.stageCaptionOverflow })}`);
    for (const pattern of [/logcnt/, /GPU5/, /p10/, /Ch\.\s*29 Step 3/, /constructed|构造/]) {
      if (!pattern.test(state.text)) fail(scope, `deep consumer fact missing ${pattern}`);
    }
    if (!/dispatch/.test(state.text) || !/different request|separate t0–t3|不是同一请求|独立的 t0–t3/.test(state.text)) fail(scope, 'deep dispatch interface or request boundary missing');
    if (lang === 'zh' && width === 390) writeFileSync(`${OUT}step5-zh-390-deep.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `document.activeElement === document.querySelector('button.deep')`, 2500);
    deepEntries.push({ scope, lang, width, ...state, text: undefined });
  } catch (error) {
    fail(scope, error.stack || String(error));
  } finally {
    await page.close();
  }
}

for (const [lang, width, entry, reduced] of [
  ['en', 1440, 'direct', false], ['en', 1440, 'previous', false],
  ['zh', 1440, 'direct', false], ['zh', 1440, 'previous', false],
  ['zh', 360, 'direct', false], ['zh', 360, 'previous', false],
  ['zh', 390, 'direct', false], ['zh', 390, 'previous', false],
  ['zh', 430, 'direct', false], ['zh', 430, 'previous', false],
  ['en', 360, 'direct', false], ['en', 390, 'direct', false],
  ['en', 430, 'direct', false], ['en', 430, 'previous', false],
  ['en', 1440, 'direct', true], ['zh', 390, 'direct', true],
]) await stageEntry(lang, width, width < 600 ? 844 : 900, entry, reduced);
for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await deepEntry(lang, width);

await browser.close();
const report = { step: STEP, stageEntries, deepEntries, failures };
writeFileSync(`${OUT}step5.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ step: STEP, stageEntries: stageEntries.length, stageStates: stageEntries.reduce((n, entry) => n + entry.states.length, 0), deepStates: deepEntries.length, minFont: Math.min(...stageEntries.flatMap((entry) => entry.states.map((state) => state.minFont))), maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))), failures }, null, 2));
if (failures.length) process.exit(1);
