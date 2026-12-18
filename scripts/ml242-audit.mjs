import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4324/learning-sglang/ml-sys/ch/44-named-axes-layout/';
const OUT = fileURLToPath(new URL('../.bot/out/ml242-audit/', import.meta.url));
const STEP = 2;
const FINAL_PHASE = 6;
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
  const panel = fig.querySelector('[data-formula-panel]');
  const panelRect = panel && shown(panel) ? panel.getBoundingClientRect() : null;
  const uncontained = panelRect ? [...fig.querySelectorAll("[data-mech='row-map'], [data-mech='lane-map'], [data-mech='slot-map'], [data-mech='result']")].filter(shown).flatMap((group) =>
    [...group.querySelectorAll('text')].filter(shown).map((el) => {
      const r = el.getBoundingClientRect();
      return { group: group.getAttribute('data-mech'), text: el.textContent.trim(), by: Math.max(panelRect.left - r.left, r.right - panelRect.right, panelRect.top - r.top, r.bottom - panelRect.bottom) };
    }).filter((item) => item.by > 1)) : [];
  const vars = new Set();
  for (const el of svg.querySelectorAll('*')) for (const name of ['fill', 'stroke']) {
    const match = (el.getAttribute(name) || '').match(/var\\((--[^,)]+)/);
    if (match) vars.add(match[1]);
  }
  const undefinedVars = [...vars].filter((name) => !getComputedStyle(svg).getPropertyValue(name).trim());
  const mechanism = (name) => {
    const el = fig.querySelector('[data-mech="' + name + '"]');
    return el && shown(el) ? {
      state: el.getAttribute('data-state'),
      logical: el.getAttribute('data-logical'),
      lane: el.getAttribute('data-lane'),
      slot: el.getAttribute('data-slot'),
      text: el.textContent.replace(/\\s+/g, ' ').trim(),
    } : null;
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
    rowMap: mechanism('row-map'),
    laneMap: mechanism('lane-map'),
    slotMap: mechanism('slot-map'),
    result: mechanism('result'),
    consumer: mechanism('operand-consumer'),
    next: mechanism('next'),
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
  if (state.counter !== '02 / 03') fail(scope, `counter ${state.counter}, expected 02 / 03`);
  if (state.aria !== state.captionText) fail(scope, `ARIA/caption mismatch in phase ${state.phase}`);
  for (const item of state.overflow) fail(scope, `phase ${state.phase} SVG overflow ${JSON.stringify(item)}`);
  for (const item of state.overlaps) fail(scope, `phase ${state.phase} text overlap ${JSON.stringify(item)}`);
  for (const item of state.uncontained) fail(scope, `phase ${state.phase} formula text outside its panel ${JSON.stringify(item)}`);
  for (const name of state.undefinedVars) fail(scope, `undefined colour ${name}`);
  if (state.documentOverflow > 1 || state.captionOverflow > 1) fail(scope, `page=${state.documentOverflow} caption=${state.captionOverflow}`);
  if (state.minFont < 10) fail(scope, `phase ${state.phase} font ${JSON.stringify(state.smallFonts)}`);
  if (width < 600 && (state.controlsBottom > height + 1 || state.captionBottom > height + 1)) {
    fail(scope, `vertical budget caption=${state.captionBottom} controls=${state.controlsBottom}>${height}`);
  }
}

function checkMechanism(scope, state) {
  const phase = state.phase;
  if (phase < 2 && state.rowMap) fail(scope, `negative control: row map appeared in phase ${phase}`);
  if (phase < 3 && state.laneMap) fail(scope, `negative control: lane map appeared in phase ${phase}`);
  if (phase < 4 && (state.slotMap || state.result)) fail(scope, `negative control: slot/result appeared in phase ${phase}`);
  if (phase < 5 && state.consumer) fail(scope, `negative control: consumer appeared in phase ${phase}`);
  if (phase < 6 && state.next) fail(scope, `negative control: next question appeared in phase ${phase}`);
  if (phase >= 2 && !/43\s*=\s*5×8\+3/.test(state.visibleText)) fail(scope, 'cell-to-row/column substitution missing');
  if (phase >= 3 && !/lane\s*=\s*5×4\+1\s*=\s*21/.test(state.visibleText)) fail(scope, 'owner-lane substitution missing');
  if (phase >= 4) {
    if (!/slot\s*=\s*3−2×1\s*=\s*1/.test(state.visibleText)) fail(scope, 'local-slot substitution missing');
    if (!/43 → 21@laneid \+ 1@reg/.test(state.visibleText)) fail(scope, 'final named coordinates missing');
  }
  if (phase >= 5) {
    if (!state.consumer || state.consumer.state !== 'layout-read' || state.consumer.logical !== '43' || state.consumer.lane !== '21' || state.consumer.slot !== '1') {
      fail(scope, `consumer identity ${JSON.stringify(state.consumer)}`);
    }
    if (!/m8n8/.test(state.visibleText) || !/operand|操作数/.test(state.visibleText)) fail(scope, 'm8n8 operand consumer missing');
    if (!/owner lane 21|拥有者 lane 21|lane 21/.test(state.visibleText) || !/local slot 1|局部 slot 1|slot 1/.test(state.visibleText)) fail(scope, 'owner/local-slot lookup missing');
    if (!/layout lookup only|只查布局/.test(state.visibleText) || !/no instruction|未执行指令/.test(state.visibleText)) fail(scope, 'no-execution boundary missing');
  }
  if (phase === FINAL_PHASE) {
    if (!state.next || state.next.state !== 'replication-question' || !/four physical copies|四个物理副本/.test(state.next.text)) fail(scope, 'replication handoff missing');
    if (!state.consumer) fail(scope, 'final state dropped the operand consumer');
    if (!/m8n8/.test(state.captionText) || !/operand|操作数/.test(state.captionText)) fail(scope, 'caption does not name the operand consumer');
  }
}

async function stageEntry(lang, width, height, entry, reduced = false) {
  const scope = `s2-${lang}-${width}-${entry}${reduced ? '-reduced' : ''}`;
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
    while (Date.now() - started < 24000) {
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
        if ((lang === 'zh' && width === 390 && entry === 'direct' && !reduced && (state.phase === 5 || state.phase === FINAL_PHASE))
          || (lang === 'en' && width === 1440 && entry === 'direct' && !reduced && (state.phase === 5 || state.phase === FINAL_PHASE))) {
          writeFileSync(`${OUT}step2-${lang}-${width}-direct-p${state.phase}.png`, await page.screenshot());
        }
        if (state.phase === state.finalPhase) break;
      }
    }
    const expectedPhases = reduced ? [FINAL_PHASE] : [0, 1, 2, 3, 4, 5, 6];
    if (JSON.stringify([...seen]) !== JSON.stringify(expectedPhases)) fail(scope, `phases ${JSON.stringify([...seen])}, expected ${expectedPhases}`);
    stageEntries.push({ scope, lang, width, entry, reduced, states });
  } catch (error) {
    fail(scope, error.stack || String(error));
  } finally {
    await page.close();
  }
}

async function deepEntry(lang, width) {
  const scope = `s2-${lang}-${width}-deep`;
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
    for (const pattern of [/m8n8/, /owner lane|拥有者 lane/, /local slot|局部 slot/, /operand|操作数/, /does not execute|不执行/]) {
      if (!pattern.test(state.text)) fail(scope, `deep consumer fact missing ${pattern}`);
    }
    if (!/Step 3|第 3 步/.test(state.text) || !/replication/.test(state.text)) fail(scope, 'deep next-step handoff missing');
    if (lang === 'zh' && width === 390) writeFileSync(`${OUT}step2-zh-390-deep.png`, await page.screenshot());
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
writeFileSync(`${OUT}step2.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ step: STEP, stageEntries: stageEntries.length, stageStates: stageEntries.reduce((n, entry) => n + entry.states.length, 0), deepStates: deepEntries.length, minFont: Math.min(...stageEntries.flatMap((entry) => entry.states.map((state) => state.minFont))), maxPhoneControlsBottom: Math.max(...stageEntries.filter((entry) => entry.width < 600).flatMap((entry) => entry.states.map((state) => state.controlsBottom))), failures }, null, 2));
if (failures.length) process.exit(1);
