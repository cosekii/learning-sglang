// Lane k1: Omni-205 Step 35 fixture identity, mechanism, layout and deep-drawer matrix.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE ?? 'http://localhost:4789/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/omni/ch/01-config-to-runtime/`;
const outDir = process.env.OUT ?? new URL('./omni205-step35-audit/', import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });

function stateInBrowser() {
  const root = document.querySelector('[data-animation-step]');
  const svg = document.querySelector('.canvas svg');
  const opacity = (el) => {
    let value = 1;
    for (let node = el; node; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return 0;
      value *= Number(style.opacity);
      if (node === svg) break;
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
  const lines = texts.map((el) => el.textContent.replace(/\s+/g, ' ').trim());
  const fixture = (id) => {
    const el = svg.querySelector(`[data-gate-fixture="${id}"]`);
    return {
      present: !!el,
      expected: el?.getAttribute('data-expect') ?? '',
      lines: el ? [...el.querySelectorAll('text')].map((text) => text.textContent.replace(/\s+/g, ' ').trim()) : [],
    };
  };
  const mechanism = {
    a: fixture('a'), b: fixture('b'),
    wrongStrike: svg.querySelectorAll('[data-wrong-strike]').length,
    gate: svg.querySelector('[data-gate-value]')?.getAttribute('data-gate') ?? null,
    error: svg.querySelectorAll('[data-gate-error]').length,
    factory: svg.querySelectorAll('[data-factory-value]').length,
  };
  const caption = document.querySelector('.caption');
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    final: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'), text: lines, mechanism,
    signature: JSON.stringify(mechanism), minFont: Math.min(...sizes),
    outOfSvg: boxes.filter(({ rect }) => rect.left < srect.left - 1 || rect.right > srect.right + 1 || rect.top < srect.top - 1 || rect.bottom > srect.bottom + 1).map(({ el }) => el.textContent.trim()),
    overlaps,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    captionOverflow: caption ? caption.scrollHeight - caption.clientHeight : null,
    captionTop: caption?.getBoundingClientRect().top ?? null,
    controlsBottom: controls?.bottom ?? null,
    svgHeight: srect.height,
    documentHeight: document.documentElement.scrollHeight,
    viewportWidth: window.innerWidth,
    viewportHeight: window.innerHeight,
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
const waitIdentity = (page, step) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '${step - 1}' && document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim() === '${step} / 40'`);
const waitPhase = (page, phase) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '34' && document.querySelector('[data-animation-phase]')?.getAttribute('data-animation-phase') === '${phase}'`);
const setLang = (page, lang) => page.evaluate(`document.documentElement.dataset.lang = '${lang}'; localStorage.setItem('lang', '${lang}'); window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }))`);

function mechanismErrors(s, phase) {
  const m = s.mechanism, errors = [];
  if (!m.a.present || m.a.expected !== 'ConfigPathError') errors.push('fixture A identity or expected error missing');
  if (!m.b.present || m.b.expected !== 'factory argument') errors.push('fixture B identity or expected factory result missing');
  if (!m.a.lines.includes('gpu_memory_fractions: 0.78') || m.a.lines.includes('gpu_memory_fraction: 0.78')) errors.push(`fixture A input ${m.a.lines.join('|')}`);
  if (!m.b.lines.includes('gpu_memory_fraction: 0.78') || m.b.lines.includes('gpu_memory_fractions: 0.78')) errors.push(`fixture B input ${m.b.lines.join('|')}`);
  if (!m.a.lines.some((line) => /expected: ConfigPathError|预期：ConfigPathError/.test(line))) errors.push('fixture A expected outcome is not attached to A');
  if (!m.b.lines.some((line) => /expected: 0.78 reaches factory|预期：0.78 进入工厂/.test(line))) errors.push('fixture B expected outcome is not attached to B');
  if (!s.text.some((line) => /not two lines in one run|two separate examples|two constructed examples|不是同一文件的先后结果|两个独立例子|两个构造例/.test(line))) errors.push('independent-example rule missing');
  const expected = {
    wrongStrike: phase >= 1 ? 1 : 0,
    gate: [null, null, '1', '2', '3'][phase],
    error: phase >= 1 ? 1 : 0,
    factory: phase >= 4 ? 1 : 0,
  };
  for (const [key, value] of Object.entries(expected)) if (m[key] !== value) errors.push(`${key}=${m[key]}, expected ${value} at phase ${phase}`);
  if (phase === 4) {
    if (!s.text.some((line) => /example A · expected ConfigPathError|例子 A · 预期 ConfigPathError/.test(line))) errors.push('final A outcome missing');
    if (!s.text.some((line) => /example B · expected factory argument|例子 B · 预期工厂参数/.test(line))) errors.push('final B outcome missing');
    if (!s.text.includes('total_gpu_memory_fraction = 0.78')) errors.push('final B factory value missing');
  }
  return errors;
}

const browser = await launch({});
const results = [], failures = [];
let negativeControlDetected = false;
const fail = (entry, message) => { entry.failures.push(message); failures.push(`${entry.id}: ${message}`); console.error(`${entry.id}: ${message}`); };

async function checkState(result, s, phase, reduced) {
  result.states.push(s);
  if (s.step !== 35 || s.final !== 4 || s.phase !== phase || s.counter !== '35 / 40') fail(result, `wrong identity ${s.step}/${s.final}/${s.phase}/${s.counter}`);
  if (!/separate valid example|另一个合法例/.test(s.aria ?? '')) fail(result, `stale aria ${s.aria}`);
  if (s.minFont < 10) fail(result, `font ${s.minFont}`);
  if (s.outOfSvg.length) fail(result, `SVG overflow ${s.outOfSvg.join('|')}`);
  if (s.overlaps.length) fail(result, `text overlap ${s.overlaps.slice(0, 4).join('|')}`);
  if (s.pageOverflow > 1) fail(result, `page overflow ${s.pageOverflow}`);
  if (s.captionOverflow > 1) fail(result, `caption overflow ${s.captionOverflow}`);
  if (s.viewportWidth < 900 && s.controlsBottom > s.viewportHeight) fail(result, `controls below first screen ${s.controlsBottom} > ${s.viewportHeight}`);
  for (const message of mechanismErrors(s, phase)) fail(result, message);
  if (reduced && phase !== 4) fail(result, `reduced motion did not select final phase ${phase}`);
}

try {
  for (const combo of [
    { name: 'en-1440', lang: 'en', vp: {} },
    { name: 'zh-1440', lang: 'zh', vp: {} },
    { name: 'en-390', lang: 'en', vp: { width: 390, height: 844, mobile: true } },
    { name: 'zh-360', lang: 'zh', vp: { width: 360, height: 844, mobile: true } },
    { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
    { name: 'zh-430', lang: 'zh', vp: { width: 430, height: 844, mobile: true } },
  ]) for (const entryKind of ['direct', 'previous']) {
    const page = await browser.tab(combo.vp);
    const result = { id: `s35-${combo.name}-${entryKind}`, kind: 'stage', states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=${entryKind === 'direct' ? 35 : 34}`);
      if (!(await waitIdentity(page, entryKind === 'direct' ? 35 : 34))) throw new Error('initial identity timeout');
      await setLang(page, combo.lang);
      if (entryKind === 'previous') { await sleep(400); await page.press('ArrowRight'); }
      if (!(await waitIdentity(page, 35))) throw new Error('entry identity timeout');
      for (let phase = 0; phase <= 4; phase++) {
        if (!(await waitPhase(page, phase))) { fail(result, `phase ${phase} timeout`); continue; }
        await sleep(300);
        const s = await state(page);
        await checkState(result, s, phase, false);
        if (entryKind === 'direct' || phase === 4) writeFileSync(`${outDir}/${result.id}-p${phase}.png`, await page.screenshot());
      }
      result.mechanismTransitions = result.states.slice(1).filter((s, index) => s.signature !== result.states[index].signature).length;
      if (result.mechanismTransitions !== 4) fail(result, `mechanism transitions ${result.mechanismTransitions}, expected 4`);
      if (combo.name === 'en-1440' && entryKind === 'direct') {
        await page.evaluate(`document.querySelector('[data-gate-fixture="b"]').removeAttribute('data-gate-fixture')`);
        negativeControlDetected = mechanismErrors(await state(page), 4).some((message) => message.startsWith('fixture B identity'));
        if (!negativeControlDetected) fail(result, 'negative control was not detected');
      }
    } catch (error) { fail(result, error.message); }
    await page.close();
    console.log(`${result.id}: ${result.states.length} states, ${result.mechanismTransitions} transitions, ${result.failures.length} failures`);
  }

  for (const entryKind of ['direct', 'previous']) {
    const page = await browser.tab({ width: 390, height: 844, mobile: true, reducedMotion: true });
    const result = { id: `s35-zh-390-${entryKind}-reduced`, kind: 'stage', states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=${entryKind === 'direct' ? 35 : 34}`);
      if (!(await waitIdentity(page, entryKind === 'direct' ? 35 : 34))) throw new Error('reduced initial identity timeout');
      await setLang(page, 'zh');
      if (entryKind === 'previous') { await sleep(300); await page.press('ArrowRight'); }
      if (!(await waitIdentity(page, 35)) || !(await waitPhase(page, 4))) throw new Error('reduced final identity timeout');
      await sleep(300);
      const s = await state(page);
      await checkState(result, s, 4, true);
      writeFileSync(`${outDir}/${result.id}-p4.png`, await page.screenshot());
    } catch (error) { fail(result, error.message); }
    await page.close();
  }

  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
    const result = { id: `s35-deep-${lang}-${width}`, kind: 'deep', states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=35`);
      if (!(await waitIdentity(page, 35))) throw new Error('deep identity timeout');
      await setLang(page, lang);
      if (!(await waitPhase(page, 4))) throw new Error('deep final phase timeout');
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
      result.states.push({ expanded: deep.expanded, bodyOverflow: deep.bodyOverflow, pageOverflow: deep.pageOverflow, focusInside: deep.focusInside, minFont: stage.minFont });
      if (deep.expanded !== 'true' || deep.bodyOverflow > 1 || deep.pageOverflow > 0 || !deep.focusInside || deep.offenders.length || deep.rawMath || deep.katexErrors || deep.formulaOverflow.some((value) => value > 1) || deep.tableOverflow.some((value) => value > 1)) fail(result, `deep ${JSON.stringify(deep)}`);
      if (stage.minFont < 10 || stage.captionOverflow > 1) fail(result, `drawer-open stage font/caption ${stage.minFont}/${stage.captionOverflow}`);
      for (const needle of lang === 'en' ? ['Step 35', 'independent source-derived fixtures', 'ConfigPathError', 'total_gpu_memory_fraction = 0.78'] : ['第 35 步', '两个独立 fixture', 'ConfigPathError', 'total_gpu_memory_fraction = 0.78']) {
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
  const stageStates = results.filter((result) => result.kind === 'stage').reduce((sum, result) => sum + result.states.length, 0);
  const deepStates = results.filter((result) => result.kind === 'deep').reduce((sum, result) => sum + result.states.length, 0);
  const mechanismTransitions = results.reduce((sum, result) => sum + result.mechanismTransitions, 0);
  const minFont = Math.min(...results.flatMap((result) => result.states).filter((s) => Number.isFinite(s.minFont)).map((s) => s.minFont));
  const maxControlsBottom = Math.max(...results.filter((result) => result.kind === 'stage').flatMap((result) => result.states).map((s) => s.controlsBottom ?? 0));
  const maxMobileControlsBottom = Math.max(...results.filter((result) => result.kind === 'stage').flatMap((result) => result.states).filter((s) => s.viewportWidth < 900).map((s) => s.controlsBottom ?? 0));
  writeFileSync(`${outDir}/report.json`, JSON.stringify({ results, failures, summary: {
    entries: results.length, stageStates, deepStates, mechanismTransitions, minFont, maxControlsBottom, maxMobileControlsBottom,
    animationCensus: { M: 1, S: 0, F: 0, X: 0 }, negativeControlDetected,
  } }, null, 2));
  await browser.close();
}
console.log(`${results.length} entries, ${failures.length} failures`);
if (failures.length) process.exitCode = 1;
