// Lane k1: Omni-82 empty-candidate response and lease-cleanup matrix.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const baseline = process.env.BASELINE === '1';
const base = (process.env.BASE ?? 'http://localhost:4528/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/omni/ch/15-router-worker-selection/`;
const outDir = process.env.OUT ?? new URL(baseline ? './omni82-before/' : './omni82-after/', import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });
const finalFor = (step) => baseline ? ({ 1: 3, 4: 5 })[step] : ({ 1: 4, 4: 6 })[step];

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
  const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && opacity(el) > 0.05);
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
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    final: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
    text: texts.map((el) => el.textContent.replace(/\s+/g, ' ').trim()),
    signature: texts.map((el) => `${el.textContent.trim()}:${Math.round(opacity(el) * 100)}`).join('|') + '::' + [...svg.querySelectorAll('rect,line,path')].filter((el) => !el.closest('defs,marker')).map((el) => `${el.tagName}:${el.getAttribute('fill')}:${el.getAttribute('stroke')}:${Math.round(opacity(el) * 100)}`).join('|'),
    minFont: Math.min(...sizes),
    outOfSvg: boxes.filter(({ rect }) => rect.left < srect.left - 1 || rect.right > srect.right + 1).map(({ el }) => el.textContent.trim()),
    overlaps,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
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
const waitIdentity = (page, step) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '${step - 1}' && document.querySelector('.counter')?.textContent.trim().startsWith('0${step}')`);
const waitPhase = (page, step, phase) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '${step - 1}' && document.querySelector('[data-animation-phase]')?.getAttribute('data-animation-phase') === '${phase}'`);
const setLang = (page, lang) => page.evaluate(`document.documentElement.dataset.lang = '${lang}'; localStorage.setItem('lang', '${lang}'); window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }))`);

const browser = await launch({});
const results = [], failures = [];
const fail = (entry, message) => { entry.failures.push(message); failures.push(`${entry.id}: ${message}`); console.error(`${entry.id}: ${message}`); };
const has = (s, needle) => s.text.some((line) => line.includes(needle));
const checkState = (entry, s, requested, lang) => {
  const target = entry.step;
  if (s.step !== target || s.final !== finalFor(target) || !s.counter?.startsWith(`0${target}`)) fail(entry, `wrong identity ${s.step}/${s.final}/${s.counter}`);
  if (s.phase !== requested) fail(entry, `sampled phase ${s.phase} != ${requested}`);
  if (s.minFont < 10) fail(entry, `font ${s.minFont}`);
  if (s.outOfSvg.length) fail(entry, `SVG overflow ${s.outOfSvg.join('|')}`);
  if (s.overlaps.length) fail(entry, `text overlap ${s.overlaps.slice(0, 4).join('|')}`);
  if (s.pageOverflow > 0) fail(entry, `page overflow ${s.pageOverflow}`);
  if (requested === finalFor(target)) {
    const required = target === 1
      ? (lang === 'zh' ? ['另一组能力', '0 个兼容', '422', 'invalid_request_error', 'no_compatible_worker', 'admission lease（router 槽位）1 → 0', 'active = 已选但未完成的工作 · 0 → 0'] : ['CAPABILITIES', '0 compatible', '422', 'invalid_request_error', 'no_compatible_worker', 'AdmissionLease (router slot) 1 → 0', 'active = selected, unfinished work · 0 → 0'])
      : (lang === 'zh' ? ['另一轮', '0 个 healthy', '503', 'server_error', 'router_unavailable', 'admission lease（router 槽位）1 → 0', 'active = 已选但未完成的工作 · 0 → 0'] : ['SEPARATE RUN', '0 healthy', '503', 'server_error', 'router_unavailable', 'AdmissionLease (router slot) 1 → 0', 'active = selected, unfinished work · 0 → 0']);
    for (const needle of required) if (!has(s, needle)) fail(entry, `missing contract ${needle}`);
  }
  if (!baseline && target === 1 && requested === 3 && !has(s, lang === 'zh' ? '图片输入 ✓ → 可以接收' : 'image input ✓ → accepted')) fail(entry, 'successful dispatch prerequisite missing');
  if (!baseline && target === 1 && requested === 4 && has(s, lang === 'zh' ? '图片输入 ✓ → 可以接收' : 'image input ✓ → accepted')) fail(entry, 'success state leaked into empty-profile run');
};

try {
  if (!process.env.DEEP_ONLY) for (const target of [1, 4]) for (const combo of [
    { name: 'en-desktop', lang: 'en', vp: {} },
    { name: 'zh-desktop', lang: 'zh', vp: {} },
    { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
  ]) for (const entryKind of ['direct', 'previous']) {
    const page = await browser.tab(combo.vp);
    const result = { id: `s${target}-${combo.name}-${entryKind}`, step: target, states: [], failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=${target}`);
      if (!(await waitIdentity(page, target))) throw new Error('initial identity timeout');
      await setLang(page, combo.lang);
      if (entryKind === 'previous') {
        if (target === 1) {
          await page.goto(`${base}/omni/ch/14-slow-reader-backpressure/?step=8`);
          await sleep(500);
          await page.evaluate(`document.querySelector('a.chapter.next')?.click()`);
        } else {
          await page.goto(`${chapter}?step=3`);
          await sleep(500);
          await page.press('ArrowRight');
        }
      }
      if (!(await waitIdentity(page, target))) throw new Error('entry identity timeout');
      const phases = entryKind === 'direct' ? Array.from({ length: finalFor(target) + 1 }, (_, i) => i) : [0, finalFor(target)];
      for (const phase of phases) {
        if (!(await waitPhase(page, target, phase))) { fail(result, `phase ${phase} timeout`); continue; }
        await sleep(400);
        const s = await state(page);
        result.states.push(s);
        checkState(result, s, phase, combo.lang);
        if (entryKind === 'direct' || phase === finalFor(target)) writeFileSync(`${outDir}/${result.id}-p${phase}.png`, await page.screenshot());
      }
      if (new Set(result.states.map((s) => s.signature)).size !== result.states.length) fail(result, 'duplicate mechanism state');
    } catch (error) { fail(result, error.message); }
    await page.close();
    console.log(`${result.id}: ${result.states.length} states, ${result.failures.length} failures`);
  }

  if (!baseline) for (const target of [1, 4]) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
    const result = { id: `s${target}-deep-${lang}-${width}`, step: target, states: [], failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=${target}`);
      if (!(await waitIdentity(page, target))) throw new Error('deep identity timeout');
      await setLang(page, lang);
      if (!(await waitPhase(page, target, finalFor(target)))) throw new Error('deep final phase timeout');
      await sleep(400);
      await page.evaluate(`document.querySelector('button.deep')?.click()`);
      await sleep(400);
      const deep = await page.evaluate(`(() => {
        const body = document.querySelector('.deep-body'), button = document.querySelector('button.deep');
        const bodyRight = body ? body.getBoundingClientRect().right - (parseFloat(getComputedStyle(body).paddingRight) || 0) : 0;
        const offenders = body ? [...body.querySelectorAll('*')].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && r.right > bodyRight + 1;
        }).map((el) => ({ tag: el.tagName, text: el.textContent.trim().slice(0, 100) })).slice(0, 8) : [];
        return { expanded: button?.getAttribute('aria-expanded'), bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
          pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          focusInside: !!document.querySelector('#deep-panel')?.contains(document.activeElement), offenders,
          rawMath: body?.innerText.includes('$$') || false, katexErrors: document.querySelectorAll('.katex-error').length,
          text: body?.innerText ?? '' };
      })()`);
      result.states.push({ expanded: deep.expanded, bodyOverflow: deep.bodyOverflow, pageOverflow: deep.pageOverflow, focusInside: deep.focusInside, offenders: deep.offenders });
      if (deep.expanded !== 'true' || deep.bodyOverflow > 0 || deep.pageOverflow > 0 || !deep.focusInside || deep.rawMath || deep.katexErrors || deep.offenders.length) fail(result, `deep ${JSON.stringify(deep)}`);
      const required = target === 1 ? ['422', 'invalid_request_error', 'no_compatible_worker', 'AdmissionLease', 'active'] : ['503', 'server_error', 'router_unavailable', 'AdmissionLease', 'active'];
      for (const needle of required) if (!deep.text.includes(needle)) fail(result, `deep missing ${needle}`);
      if ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390)) writeFileSync(`${outDir}/${result.id}.png`, await page.screenshot());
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
  const states = results.flatMap((result) => result.states);
  writeFileSync(`${outDir}/report.json`, JSON.stringify({ baseline, results, failures, summary: {
    entries: results.length,
    stageStates: results.filter((result) => !result.id.includes('deep')).reduce((sum, result) => sum + result.states.length, 0),
    deepStates: results.filter((result) => result.id.includes('deep')).reduce((sum, result) => sum + result.states.length, 0),
    minFont: Math.min(...states.filter((s) => Number.isFinite(s.minFont)).map((s) => s.minFont)),
  } }, null, 2));
  browser.close();
}
console.log(`${results.length} entries, ${failures.length} failures`);
if (failures.length) process.exitCode = 1;
