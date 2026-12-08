import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const BASE = (process.env.BASE ?? 'http://localhost:4798/learning-sglang').replace(/\/$/, '');
const OUT = process.env.OUT ?? '.bot/out/omni73-repeat-stop-audit';
mkdirSync(OUT, { recursive: true });
const chapter = `${BASE}/omni/ch/01-config-to-runtime/`;
const failures = [];
const entries = [];
let transitions = 0;
let negativeControlDetected = false;

const expected = [
  { call: 'current', guard: 'pending', return: 'pending', outcome: 'pending' },
  { call: 'done', guard: 'current', return: 'pending', outcome: 'pending' },
  { call: 'done', guard: 'done', return: 'done', outcome: 'returned' },
];

async function openPage(page, step, lang) {
  const url = `${chapter}?step=${step}`;
  await page.goto(url);
  await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
  await page.goto(url);
}

async function waitPhase(page, stepIndex, phase) {
  const deadline = Date.now() + 30000;
  while (Date.now() < deadline) {
    const current = await page.evaluate(`(() => {
      const root = document.querySelector('.viz');
      return root ? { step: root.getAttribute('data-animation-step'), phase: root.getAttribute('data-animation-phase') } : null;
    })()`);
    if (current?.step === String(stepIndex) && current.phase === String(phase)) return;
    await sleep(50);
  }
  throw new Error(`phase ${phase} on zero-based step ${stepIndex} did not arrive`);
}

async function waitFinal(page, stepIndex) {
  await waitPhase(page, stepIndex, 0);
  const final = await page.evaluate(`document.querySelector('.viz')?.getAttribute('data-animation-final-phase')`);
  if (final == null) throw new Error('missing final phase');
  await waitPhase(page, stepIndex, Number(final));
}

async function checkStage(page, phase) {
  const result = await page.evaluate(`(() => {
    const expected = ${JSON.stringify(expected[phase])};
    const root = document.querySelector('.viz');
    const svg = root?.querySelector('svg');
    const failures = [];
    if (!root || !svg) return { failures: ['missing stage'] };
    if (root.getAttribute('data-animation-step') !== '23') failures.push('wrong zero-based step');
    if (root.getAttribute('data-animation-phase') !== '${phase}') failures.push('wrong phase');
    if (root.getAttribute('data-animation-final-phase') !== '2') failures.push('wrong final phase');
    if (!/24\\s*\\/\\s*37/.test(document.querySelector('.counter')?.textContent ?? '')) failures.push('wrong counter');
    for (const key of ['call', 'guard', 'return']) {
      const actual = root.querySelector('[data-repeat-stop-event="' + key + '"]')?.getAttribute('data-state');
      if (actual !== expected[key]) failures.push(key + ': expected ' + expected[key] + ', got ' + actual);
    }
    if (root.querySelector('[data-repeat-stop-outcome]')?.getAttribute('data-repeat-stop-outcome') !== expected.outcome) failures.push('wrong outcome');
    if (root.querySelector('[data-repeat-stop-teardowns]')?.getAttribute('data-repeat-stop-teardowns') !== '0') failures.push('nonzero teardown count');
    if (root.querySelector('[data-repeat-stop-closes]')?.getAttribute('data-repeat-stop-closes') !== '0') failures.push('nonzero close count');
    const initial = root.querySelector('[data-repeat-stop-initial]')?.textContent ?? '';
    for (const text of ['started = false', 'MPS held = 0', 'groups = []']) if (!initial.includes(text)) failures.push('missing initial state: ' + text);
    const aria = svg.getAttribute('aria-label') ?? '';
    if (!/second stop|第二次调用 stop/.test(aria)) failures.push('ARIA does not describe the second stop');
    const shown = (el) => {
      for (let node = el, opacity = 1; node instanceof SVGElement; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.display === 'none' || style.visibility === 'hidden') return false;
        opacity *= Number(style.opacity);
        if (opacity < 0.05) return false;
      }
      return true;
    };
    const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && shown(el));
    const bounds = svg.getBoundingClientRect();
    const boxes = [];
    let minFont = Infinity;
    for (const el of texts) {
      const box = el.getBoundingClientRect();
      boxes.push({ el, box });
      if (box.left < bounds.left - 1 || box.right > bounds.right + 1) failures.push('SVG text overflow: ' + el.textContent.trim());
      const ctm = el.getScreenCTM();
      if (ctm) minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d));
    }
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i].box, b = boxes[j].box;
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) {
        failures.push('text overlap: ' + boxes[i].el.textContent.trim() + ' × ' + boxes[j].el.textContent.trim());
      }
    }
    for (const swatch of root.querySelectorAll('[data-legend-swatch]')) {
      for (const property of ['fill', 'stroke']) {
        const value = getComputedStyle(swatch)[property];
        if (!value || value === 'rgb(0, 0, 0)') failures.push('unresolved swatch ' + property);
      }
    }
    const caption = document.querySelector('.caption');
    const span = caption?.querySelector('span');
    if (caption && span && span.getBoundingClientRect().height > caption.getBoundingClientRect().height + 1) failures.push('caption clipped');
    const controls = [...document.querySelectorAll('.controls button, .controls a')].map((el) => el.getBoundingClientRect());
    const controlsBottom = Math.max(0, ...controls.map((box) => box.bottom));
    if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) failures.push('page overflow');
    return { failures, minFont, controlsBottom, captionY: caption?.getBoundingClientRect().y ?? 0, svgHeight: bounds.height };
  })()`);
  return result;
}

async function runStage({ lang, width, entry }) {
  const label = `${lang}-${width}-${entry}`;
  const browser = await launch({ port: 9400 + entries.length });
  const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
  const states = [];
  try {
    if (entry === 'previous') {
      await openPage(page, 23, lang);
      await waitFinal(page, 22);
      await page.press('ArrowRight');
    } else {
      await openPage(page, 24, lang);
    }
    for (let phase = 0; phase < 3; phase++) {
      await waitPhase(page, 23, phase);
      const checked = await checkStage(page, phase);
      failures.push(...checked.failures.map((failure) => `${label} phase ${phase}: ${failure}`));
      if (checked.minFont < 10) failures.push(`${label} phase ${phase}: font ${checked.minFont}`);
      if (width !== 1440 && checked.controlsBottom > 844) failures.push(`${label} phase ${phase}: controls below first screen at ${checked.controlsBottom}`);
      const name = `s24-${label}-p${phase}.png`;
      writeFileSync(join(OUT, name), await page.screenshot());
      states.push({ phase, ...checked, screenshot: name });
      if (phase > 0) transitions++;
    }
    if (!negativeControlDetected) {
      await page.evaluate(`document.querySelector('[data-repeat-stop-event="guard"]').setAttribute('data-state', 'pending')`);
      const negative = await checkStage(page, 2);
      const rejected = negative.failures.some((failure) => failure.startsWith('guard:'));
      await page.evaluate(`document.querySelector('[data-repeat-stop-event="guard"]').setAttribute('data-state', 'done')`);
      if (!rejected) failures.push(`${label}: negative control was not detected`);
      negativeControlDetected = rejected;
    }
    entries.push({ kind: 'stage', label, states });
  } catch (error) {
    failures.push(`${label}: ${error.message}`);
    entries.push({ kind: 'stage', label, error: error.message, states });
  } finally {
    await page.close();
    await browser.close();
  }
}

async function runDrawer(lang, width) {
  const label = `deep-${lang}-${width}`;
  console.log(`start ${label}`);
  const browser = await launch({ port: 9500 + entries.length });
  const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
  try {
    await openPage(page, 24, lang);
    await waitFinal(page, 23);
    await page.evaluate(`document.querySelector('button.deep')?.click()`);
    await sleep(300);
    console.log(`inspect ${label}`);
    const checked = await page.evaluate(`(() => {
      const failures = [];
      const button = document.querySelector('button.deep');
      const panel = document.querySelector('#deep-panel');
      const body = document.querySelector('.deep-body');
      if (button?.getAttribute('aria-expanded') !== 'true') failures.push('drawer not expanded');
      if (!panel || !body) failures.push('drawer missing');
      if (panel && !panel.contains(document.activeElement)) failures.push('focus did not enter drawer');
      if (body && body.scrollWidth > body.clientWidth + 1) failures.push('deep body overflow');
      if (document.documentElement.scrollWidth > document.documentElement.clientWidth + 1) failures.push('page overflow');
      if (body && !/second stop|第二次 stop/.test(body.textContent)) failures.push('wrong deep section');
      if (body && !/zero teardown|teardown 次数为 0/.test(body.textContent)) failures.push('deep omits zero teardown');
      if (body && /\\$\\$/.test(body.textContent)) failures.push('raw math');
      const bounds = body?.getBoundingClientRect();
      if (bounds) for (const el of body.querySelectorAll('table, .katex-display')) {
        const box = el.getBoundingClientRect();
        if (box.left < bounds.left - 1 || box.right > bounds.right + 1) failures.push('formula or table overflow');
      }
      return { failures, ariaExpanded: button?.getAttribute('aria-expanded'), focus: document.activeElement?.tagName, bodyOverflow: body ? body.scrollWidth - body.clientWidth : null };
    })()`);
    failures.push(...checked.failures.map((failure) => `${label}: ${failure}`));
    const name = `s24-${label}.png`;
    writeFileSync(join(OUT, name), await page.screenshot());
    await page.press('Escape');
    await sleep(300);
    const focusReturned = await page.evaluate(`document.activeElement?.classList.contains('deep')`);
    if (!focusReturned) failures.push(`${label}: focus did not return to launcher`);
    entries.push({ kind: 'deep', label, ...checked, focusReturned, screenshot: name });
  } catch (error) {
    console.error(`${label}: ${error.message}`);
    failures.push(`${label}: ${error.message}`);
    entries.push({ kind: 'deep', label, error: error.message });
  } finally {
    await page.close();
    await browser.close();
  }
}

if (process.env.DRAWER_ONLY !== '1') {
  for (const lang of ['en', 'zh']) for (const entry of ['direct', 'previous']) await runStage({ lang, width: 1440, entry });
  for (const width of [390, 360, 430]) for (const entry of width === 390 ? ['direct', 'previous'] : ['direct']) await runStage({ lang: 'zh', width, entry });
}
for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await runDrawer(lang, width);
if (!negativeControlDetected) failures.push('negative control did not run');

const report = { entries, stageStates: entries.filter((entry) => entry.kind === 'stage').reduce((sum, entry) => sum + entry.states.length, 0), deepStates: entries.filter((entry) => entry.kind === 'deep').length, transitions, mechanismCensus: { M: 1, S: 0, F: 0, X: 0 }, negativeControlDetected, failures };
writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ stageStates: report.stageStates, deepStates: report.deepStates, transitions, negativeControlDetected, failures }, null, 2));
await sleep(100);
if (failures.length) process.exit(1);
