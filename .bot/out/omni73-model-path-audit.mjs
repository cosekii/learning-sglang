// Lane k1: Omni-73 model-path precedence, phase matrix and drawer checks.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE ?? 'http://localhost:4748/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/omni/ch/01-config-to-runtime/`;
const outDir = process.env.OUT ?? new URL('./omni73-model-path-audit/', import.meta.url).pathname;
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
    legend: !!one('[data-model-path-legend="current"]'),
    fileLayer: attr('[data-model-path-file]', 'data-layer'),
    cliLayer: attr('[data-model-path-cli]', 'data-layer'),
    filePatch: one('[data-model-path-file-patch]')?.textContent.trim() ?? null,
    cliPatch: one('[data-model-path-cli-patch]')?.textContent.trim() ?? null,
    order: attr('[data-model-path-resolver]', 'data-order'),
    resolvedValue: attr('[data-model-path-resolved]', 'data-value'),
    diff: attr('[data-model-path-resolved]', 'data-diff'),
    nameText: one('[data-model-path-name]')?.textContent.trim() ?? null,
    next: !!one('[data-model-path-next]'),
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
const waitIdentity = (page) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '2' && document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim() === '03 / 27'`);
const waitPhase = (page, phase) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '2' && document.querySelector('[data-animation-phase]')?.getAttribute('data-animation-phase') === '${phase}'`);
const setLang = (page, lang) => page.evaluate(`document.documentElement.dataset.lang = '${lang}'; localStorage.setItem('lang', '${lang}'); window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }))`);

function mechanismErrors(s, phase) {
  const m = s.mechanism, errors = [];
  const check = (condition, message) => { if (!condition) errors.push(message); };
  check(m.legend, `missing current-change swatch at phase ${phase}`);
  check(m.fileLayer === (phase >= 1 ? '10' : null), `YAML layer ${m.fileLayer} at phase ${phase}`);
  check(m.cliLayer === (phase >= 2 ? '20' : null), `CLI layer ${m.cliLayer} at phase ${phase}`);
  check((m.filePatch !== null) === (phase >= 1), `YAML patch visibility at phase ${phase}`);
  check((m.cliPatch !== null) === (phase >= 2), `CLI patch visibility at phase ${phase}`);
  if (phase >= 4) {
    check(m.filePatch?.includes('superseded') || m.filePatch?.includes('被覆盖'), `YAML not marked superseded at phase ${phase}`);
    check(m.cliPatch?.includes('winner') || m.cliPatch?.includes('胜出'), `CLI not marked winner at phase ${phase}`);
  }
  check(m.order === (phase >= 3 ? '10→20' : null), `patch order ${m.order} at phase ${phase}`);
  check(m.resolvedValue === (phase >= 4 ? 'local/checkout' : null), `resolved path ${m.resolvedValue} at phase ${phase}`);
  check(m.diff === (phase >= 5 ? 'config resolve --show diff' : null), `public diff ${m.diff} at phase ${phase}`);
  check((m.nameText !== null) === (phase >= 5), `public-diff name visibility at phase ${phase}`);
  if (phase >= 5) check(m.nameText?.includes('dummy → local/checkout'), `public-diff name wrong at phase ${phase}`);
  check(m.next === (phase >= 5), `next-step question ${m.next} at phase ${phase}`);
  return errors;
}

const browser = await launch({});
const results = [], failures = [];
const negativeControls = { yamlLayer: false, cliLayer: false, resolvedPath: false, diff: false };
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
    const result = { id: `s3-${combo.name}-${entryKind}`, states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=3`);
      if (!(await waitIdentity(page))) throw new Error('initial identity timeout');
      await setLang(page, combo.lang);
      if (entryKind === 'previous') {
        await page.goto(`${chapter}?step=2`);
        await sleep(500);
        await page.press('ArrowRight');
      }
      if (!(await waitIdentity(page))) throw new Error('entry identity timeout');
      for (let phase = 0; phase <= 5; phase++) {
        if (!(await waitPhase(page, phase))) { fail(result, `phase ${phase} timeout`); continue; }
        await sleep(300);
        const s = await state(page);
        result.states.push(s);
        if (s.step !== 3 || s.final !== 5 || s.phase !== phase || s.counter !== '03 / 27') fail(result, `wrong identity ${s.step}/${s.final}/${s.phase}/${s.counter}`);
        if (!s.aria?.includes('MossTTSPipelineConfig') || !s.aria.includes('local/checkout') || !s.aria.includes('model_path')) fail(result, `stale aria ${s.aria}`);
        if (s.minFont < 10) fail(result, `font ${s.minFont}`);
        if (s.outOfSvg.length) fail(result, `SVG overflow ${s.outOfSvg.join('|')}`);
        if (s.overlaps.length) fail(result, `text overlap ${s.overlaps.slice(0, 4).join('|')}`);
        if (s.pageOverflow > 0) fail(result, `page overflow ${s.pageOverflow}`);
        if (s.captionOverflow > 1) fail(result, `caption overflow ${s.captionOverflow}`);
        for (const message of mechanismErrors(s, phase)) fail(result, message);
        if (entryKind === 'direct' || phase === 5) writeFileSync(`${outDir}/${result.id}-p${phase}.png`, await page.screenshot());
        if (combo.name === 'en-desktop' && entryKind === 'direct' && phase === 1) {
          await page.evaluate(`document.querySelector('[data-model-path-file]').setAttribute('data-layer', '20')`);
          negativeControls.yamlLayer = mechanismErrors(await state(page), 1).some((message) => message.startsWith('YAML layer'));
          await page.evaluate(`document.querySelector('[data-model-path-file]').setAttribute('data-layer', '10')`);
        }
        if (combo.name === 'en-desktop' && entryKind === 'direct' && phase === 2) {
          await page.evaluate(`document.querySelector('[data-model-path-cli]').setAttribute('data-layer', '10')`);
          negativeControls.cliLayer = mechanismErrors(await state(page), 2).some((message) => message.startsWith('CLI layer'));
          await page.evaluate(`document.querySelector('[data-model-path-cli]').setAttribute('data-layer', '20')`);
        }
        if (combo.name === 'en-desktop' && entryKind === 'direct' && phase === 4) {
          await page.evaluate(`document.querySelector('[data-model-path-resolved]').setAttribute('data-value', 'dummy')`);
          negativeControls.resolvedPath = mechanismErrors(await state(page), 4).some((message) => message.startsWith('resolved path'));
          await page.evaluate(`document.querySelector('[data-model-path-resolved]').setAttribute('data-value', 'local/checkout')`);
        }
        if (combo.name === 'en-desktop' && entryKind === 'direct' && phase === 5) {
          await page.evaluate(`document.querySelector('[data-model-path-resolved]').removeAttribute('data-diff')`);
          negativeControls.diff = mechanismErrors(await state(page), 5).some((message) => message.startsWith('public diff'));
          negativeControlDetected = Object.values(negativeControls).every(Boolean);
          for (const [name, detected] of Object.entries(negativeControls)) if (!detected) fail(result, `negative control not detected: ${name}`);
        }
      }
      result.mechanismTransitions = result.states.slice(1).filter((s, index) => s.signature !== result.states[index].signature).length;
      if (result.mechanismTransitions !== 5) fail(result, `mechanism transitions ${result.mechanismTransitions}, expected 5`);
    } catch (error) { fail(result, error.message); }
    await page.close();
    console.log(`${result.id}: ${result.states.length} states, ${result.mechanismTransitions} transitions, ${result.failures.length} failures`);
  }

  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
    const result = { id: `s3-deep-${lang}-${width}`, states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=3`);
      if (!(await waitIdentity(page))) throw new Error('deep identity timeout');
      await setLang(page, lang);
      if (!(await waitPhase(page, 5))) throw new Error('deep final phase timeout');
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
      for (const needle of lang === 'en' ? ['Step 3', '--model-path', 'local/checkout', 'resolver.py:54-81'] : ['第 3 步', '--model-path', 'local/checkout', 'resolver.py:54-81']) {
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
