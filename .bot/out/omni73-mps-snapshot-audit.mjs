// Lane k1: Omni-73 current-snapshot verification, phase matrix and drawer checks.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE ?? 'http://localhost:4757/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/omni/ch/01-config-to-runtime/`;
const outDir = process.env.OUT ?? new URL('./omni73-mps-snapshot-audit/', import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });

function stateInBrowser() {
  const root = document.querySelector('[data-animation-step]');
  const svg = document.querySelector('.canvas svg');
  const opacity = (el) => {
    let value = 1;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return 0;
      value *= Number(style.opacity);
    }
    return value;
  };
  const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && opacity(el) > 0.95);
  const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
  const srect = svg.getBoundingClientRect();
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i].rect, b = boxes[j].rect;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 2 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 2) {
      overlaps.push(`${boxes[i].el.textContent.trim()} <> ${boxes[j].el.textContent.trim()}`);
    }
  }
  const sizes = texts.map((el) => {
    const ctm = el.getScreenCTM();
    return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
  });
  const one = (selector) => svg.querySelector(selector);
  const attr = (selector, name) => one(selector)?.getAttribute(name) ?? null;
  const mechanism = {
    expectedA: !!one('[data-mps-verify-expected-token="a"]'),
    expectedB: !!one('[data-mps-verify-expected-token="b"]'),
    snapshot: attr('[data-mps-verify-snapshot]', 'data-mps-verify-snapshot'),
    deadline: attr('[data-mps-verify-snapshot]', 'data-deadline'),
    presentA: !!one('[data-mps-verify-present="a"]'),
    presentB: !!one('[data-mps-verify-present="b"]'),
    clientA: one('[data-client-pid="101"]')?.getAttribute('data-observed-token') ?? null,
    clientB: one('[data-client-pid="202"]')?.getAttribute('data-observed-token') ?? null,
    missing: attr('[data-mps-verify-missing]', 'data-mps-verify-missing'),
    comparison: attr('[data-mps-verify-comparison]', 'data-mps-verify-comparison'),
    result: attr('[data-mps-verify-result]', 'data-mps-verify-result'),
  };
  const caption = document.querySelector('.caption');
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    final: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    text: texts.map((el) => el.textContent.replace(/\s+/g, ' ').trim()),
    mechanism,
    signature: JSON.stringify(mechanism),
    minFont: Math.min(...sizes),
    outOfSvg: boxes.filter(({ rect }) => rect.left < srect.left - 1 || rect.right > srect.right + 1 || rect.top < srect.top - 1 || rect.bottom > srect.bottom + 1).map(({ el }) => el.textContent.trim()),
    overlaps,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    captionOverflow: caption ? caption.scrollHeight - caption.clientHeight : null,
  };
}

const state = (page) => page.evaluate(`(${stateInBrowser})()`);
const waitFor = async (page, expression, timeout = 30000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return true;
    await sleep(50);
  }
  return false;
};
const waitIdentity = (page) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '15' && document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim() === '16 / 31'`);
const waitPhase = (page, phase) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '15' && document.querySelector('[data-animation-phase]')?.getAttribute('data-animation-phase') === '${phase}'`);
const setLang = (page, lang) => page.evaluate(`document.documentElement.dataset.lang = '${lang}'; localStorage.setItem('lang', '${lang}'); window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }))`);

function mechanismErrors(s, phase) {
  const m = s.mechanism, errors = [];
  const check = (condition, message) => { if (!condition) errors.push(message); };
  check(m.expectedA && m.expectedB, `expected token list at phase ${phase}`);
  const expectedSnapshot = phase === 0 ? '0' : phase <= 2 ? '1' : '2';
  check(m.snapshot === expectedSnapshot, `snapshot ${m.snapshot}, expected ${expectedSnapshot} at phase ${phase}`);
  check(m.deadline === String(phase >= 6), `deadline ${m.deadline} at phase ${phase}`);
  check(m.presentA === (phase >= 1 && phase <= 2), `process a presence ${m.presentA} at phase ${phase}`);
  check(m.presentB === (phase >= 3), `process b presence ${m.presentB} at phase ${phase}`);
  check(m.clientA === (phase >= 1 && phase <= 2 ? 'owner-a' : null), `client 101 mapping ${m.clientA} at phase ${phase}`);
  check(m.clientB === (phase >= 3 ? 'owner-b' : null), `client 202 mapping ${m.clientB} at phase ${phase}`);
  check(m.missing === (phase === 0 ? null : phase <= 2 ? 'b' : 'a'), `missing ${m.missing} at phase ${phase}`);
  const expectedComparison = phase === 0 ? 'not-started' : phase <= 2 ? 'first-incomplete' : phase <= 4 ? 'second-incomplete' : phase === 5 ? 'not-accumulated' : 'error';
  check(m.comparison === expectedComparison, `comparison ${m.comparison}, expected ${expectedComparison}`);
  check(m.result === (phase >= 6 ? 'error' : 'waiting'), `result ${m.result} at phase ${phase}`);
  if (phase === 6) {
    check(s.text.some((line) => line.includes('MpsError')), 'missing final MpsError');
    check(s.text.some((line) => line.includes('no register_stage') || line.includes('不注册')), 'missing registration boundary');
    check(s.text.some((line) => line.includes('{owner-a}') && line.includes('{owner-b}') && line.includes('→')), 'missing final snapshot order');
    check(s.text.some((line) => line.includes('Step 15') || line.includes('第 15 步')), 'missing runner-derived label');
  }
  return errors;
}

const browser = await launch({});
const results = [], failures = [];
const negativeControls = { expectedList: false, snapshotOrder: false, clientMapping: false, missingToken: false, prematureError: false, finalComparison: false };
let negativeControlDetected = false;
const fail = (entry, message) => { entry.failures.push(message); failures.push(`${entry.id}: ${message}`); console.error(`${entry.id}: ${message}`); };

try {
  for (const combo of [
    { name: 'en-desktop', lang: 'en', vp: {} },
    { name: 'zh-desktop', lang: 'zh', vp: {} },
    { name: 'en-390', lang: 'en', vp: { width: 390, height: 844, mobile: true } },
    { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
  ]) for (const entryKind of ['direct', 'previous']) {
    const page = await browser.tab(combo.vp);
    const result = { id: `s16-${combo.name}-${entryKind}`, states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=16`);
      if (!(await waitIdentity(page))) throw new Error('initial identity timeout');
      await setLang(page, combo.lang);
      if (entryKind === 'previous') {
        await page.goto(`${chapter}?step=15`);
        await sleep(500);
        await page.press('ArrowRight');
      }
      if (!(await waitIdentity(page))) throw new Error('entry identity timeout');
      for (let phase = 0; phase <= 6; phase++) {
        if (!(await waitPhase(page, phase))) { fail(result, `phase ${phase} timeout`); continue; }
        await sleep(300);
        const s = await state(page);
        result.states.push(s);
        if (s.step !== 16 || s.final !== 6 || s.phase !== phase || s.counter !== '16 / 31') fail(result, `wrong identity ${s.step}/${s.final}/${s.phase}/${s.counter}`);
        if (!s.aria?.includes('MpsError') || (!s.aria.includes('snapshot') && !s.aria.includes('快照'))) fail(result, `stale aria ${s.aria}`);
        if (s.minFont < 10) fail(result, `font ${s.minFont}`);
        if (s.outOfSvg.length) fail(result, `SVG overflow ${s.outOfSvg.join('|')}`);
        if (s.overlaps.length) fail(result, `text overlap ${s.overlaps.slice(0, 4).join('|')}`);
        if (s.pageOverflow > 0) fail(result, `page overflow ${s.pageOverflow}`);
        if (s.captionOverflow > 1) fail(result, `caption overflow ${s.captionOverflow}`);
        for (const message of mechanismErrors(s, phase)) fail(result, message);
        if (entryKind === 'direct' || phase === 6) writeFileSync(`${outDir}/${result.id}-p${phase}.png`, await page.screenshot());
        if (combo.name === 'en-desktop' && entryKind === 'direct') {
          const mutate = async (selector, name, value, restore, key, expectedMessage) => {
            await page.evaluate(`document.querySelector('${selector}').setAttribute('${name}', '${value}')`);
            negativeControls[key] = mechanismErrors(await state(page), phase).some((message) => message.startsWith(expectedMessage));
            await page.evaluate(`document.querySelector('${selector}').setAttribute('${name}', '${restore}')`);
          };
          if (phase === 0) {
            await page.evaluate(`document.querySelector('[data-mps-verify-expected-token="a"]').setAttribute('data-mps-verify-expected-token', 'c')`);
            negativeControls.expectedList = mechanismErrors(await state(page), phase).some((message) => message.startsWith('expected token list'));
            await page.evaluate(`document.querySelector('[data-mps-verify-expected-token="c"]').setAttribute('data-mps-verify-expected-token', 'a')`);
          }
          if (phase === 1) {
            await mutate('[data-mps-verify-snapshot]', 'data-mps-verify-snapshot', '2', '1', 'snapshotOrder', 'snapshot ');
            await mutate('[data-client-pid="101"]', 'data-observed-token', 'owner-b', 'owner-a', 'clientMapping', 'client 101 mapping');
          }
          if (phase === 3) await mutate('[data-mps-verify-missing]', 'data-mps-verify-missing', 'b', 'a', 'missingToken', 'missing ');
          if (phase === 5) await mutate('[data-mps-verify-result]', 'data-mps-verify-result', 'error', 'waiting', 'prematureError', 'result ');
          if (phase === 6) await mutate('[data-mps-verify-comparison]', 'data-mps-verify-comparison', 'not-accumulated', 'error', 'finalComparison', 'comparison ');
        }
      }
      result.mechanismTransitions = result.states.slice(1).filter((s, index) => s.signature !== result.states[index].signature).length;
      if (result.mechanismTransitions !== 4) fail(result, `mechanism transitions ${result.mechanismTransitions}, expected 4`);
      if (combo.name === 'en-desktop' && entryKind === 'direct') {
        negativeControlDetected = Object.values(negativeControls).every(Boolean);
        for (const [name, detected] of Object.entries(negativeControls)) if (!detected) fail(result, `negative control not detected: ${name}`);
      }
    } catch (error) { fail(result, error.message); }
    await page.close();
    console.log(`${result.id}: ${result.states.length} states, ${result.mechanismTransitions} transitions, ${result.failures.length} failures`);
  }

  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
    const result = { id: `s16-deep-${lang}-${width}`, states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=16`);
      if (!(await waitIdentity(page))) throw new Error('deep identity timeout');
      await setLang(page, lang);
      if (!(await waitPhase(page, 6))) throw new Error('deep final phase timeout');
      await sleep(300);
      await page.evaluate(`document.querySelector('button.deep')?.click()`);
      await sleep(400);
      const deep = await page.evaluate(`(() => {
        const body = document.querySelector('.deep-body'), button = document.querySelector('button.deep');
        const bodyBox = body.getBoundingClientRect();
        const left = bodyBox.left + (parseFloat(getComputedStyle(body).paddingLeft) || 0);
        const right = bodyBox.right - (parseFloat(getComputedStyle(body).paddingRight) || 0);
        const offenders = [...body.querySelectorAll('*')].filter((el) => {
          if (el.closest('.katex-mathml')) return false;
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.left < left - 1 || r.right > right + 1);
        }).map((el) => ({ tag: el.tagName, text: el.textContent.trim().slice(0, 100) })).slice(0, 8);
        return { expanded: button?.getAttribute('aria-expanded'), bodyOverflow: body.scrollWidth - body.clientWidth,
          pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          focusInside: !!document.querySelector('#deep-panel')?.contains(document.activeElement), offenders,
          formulaOverflow: [...body.querySelectorAll('.katex-display')].map((el) => el.scrollWidth - el.clientWidth),
          tableOverflow: [...body.querySelectorAll('table')].map((el) => el.scrollWidth - el.clientWidth),
          rawMath: body.innerText.includes('$$'), katexErrors: body.querySelectorAll('.katex-error').length,
          text: body.innerText };
      })()`);
      const stage = await state(page);
      result.states.push({ expanded: deep.expanded, bodyOverflow: deep.bodyOverflow, pageOverflow: deep.pageOverflow, focusInside: deep.focusInside, minFont: stage.minFont, formulaOverflow: deep.formulaOverflow, tableOverflow: deep.tableOverflow, captionClipped: stage.captionOverflow > 1, rawMath: deep.rawMath, katexErrors: deep.katexErrors });
      if (deep.expanded !== 'true' || deep.bodyOverflow > 1 || deep.pageOverflow > 0 || !deep.focusInside || deep.offenders.length || deep.rawMath || deep.katexErrors || deep.formulaOverflow.some((value) => value > 1) || deep.tableOverflow.some((value) => value > 1)) fail(result, `deep ${JSON.stringify(deep)}`);
      if (stage.minFont < 10 || stage.captionOverflow > 1) fail(result, `drawer-open stage font/caption ${stage.minFont}/${stage.captionOverflow}`);
      for (const needle of lang === 'en' ? ['Step 16', 'verify_timeout=30.0', 'CURRENT', 'MpsError', 'test_mps_manager.py'] : ['第 16 步', 'verify_timeout=30.0', 'CURRENT', 'MpsError', 'test_mps_manager.py']) {
        if (!deep.text.includes(needle)) fail(result, `deep missing ${needle}`);
      }
      writeFileSync(`${outDir}/${result.id}.png`, await page.screenshot());
      for (let i = 0; i < 6; i++) await page.press('Tab');
      if (!(await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement)`))) fail(result, 'Tab escaped drawer');
      await page.press('Escape');
      await sleep(250);
      if (!(await page.evaluate(`document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false' && document.activeElement === document.querySelector('button.deep')`))) fail(result, 'Escape did not close and return focus');
    } catch (error) { fail(result, error.message); }
    await page.close();
    console.log(`${result.id}: ${result.failures.length} failures`);
  }
} finally {
  const stageStates = results.filter((result) => !result.id.includes('deep')).reduce((sum, result) => sum + result.states.length, 0);
  const deepStates = results.filter((result) => result.id.includes('deep')).reduce((sum, result) => sum + result.states.length, 0);
  const mechanismTransitions = results.reduce((sum, result) => sum + result.mechanismTransitions, 0);
  const minFont = Math.min(...results.flatMap((result) => result.states).filter((s) => Number.isFinite(s.minFont)).map((s) => s.minFont));
  writeFileSync(`${outDir}/report.json`, JSON.stringify({ results, failures, summary: {
    entries: results.length, stageStates, deepStates, mechanismTransitions, minFont, negativeControlDetected, negativeControls,
  } }, null, 2));
  browser.close();
}
console.log(`${results.length} entries, ${failures.length} failures`);
if (failures.length) process.exitCode = 1;
