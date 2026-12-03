// Lane k1: Omni-73 session open-attempt records, six-phase matrix, drawer checks and negative control.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE ?? 'http://localhost:4682/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/omni/ch/03-request-binding/`;
const outDir = process.env.OUT ?? new URL('./omni73-session-open-audit/', import.meta.url).pathname;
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
  const cases = [...svg.querySelectorAll('[data-open-case]')].map((el) => ({
    name: el.getAttribute('data-open-case'), opacity: opacity(el),
    record: el.querySelector('[data-open-record]')?.textContent.trim(),
    owners: [...el.querySelectorAll('[data-open-owner]')].map((owner) => ({
      name: owner.getAttribute('data-open-owner'), state: owner.getAttribute('data-state'), tone: owner.getAttribute('data-tone'), fill: owner.querySelector('rect')?.getAttribute('fill'),
    })),
    outcome: el.querySelector('[data-open-outcome]')?.getAttribute('data-state'),
  }));
  const summary = svg.querySelector('[data-open-summary]')?.textContent.trim() ?? '';
  const caption = document.querySelector('.caption');
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    final: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    text: texts.map((el) => el.textContent.replace(/\s+/g, ' ').trim()),
    cases, summary, signature: JSON.stringify({ cases, summary }),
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
const waitIdentity = (page) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '5' && document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim().startsWith('06')`);
const waitPhase = (page, phase) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '5' && document.querySelector('[data-animation-phase]')?.getAttribute('data-animation-phase') === '${phase}'`);
const setLang = (page, lang) => page.evaluate(`document.documentElement.dataset.lang = '${lang}'; localStorage.setItem('lang', '${lang}'); window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }))`);
const sessionCase = (s, name) => s.cases.find((item) => item.name === name);
const owner = (s, caseName, ownerName) => sessionCase(s, caseName)?.owners.find((item) => item.name === ownerName);

function openErrors(s, phase) {
  const errors = [];
  const expectedRecord = phase === 0 ? 'opened=[]' : phase === 1 ? 'opened=[source]' : 'opened=[source,sink]';
  for (const name of ['success', 'reused']) {
    const item = sessionCase(s, name);
    if (!item || item.opacity <= 0.95) { errors.push(`${name} not visible`); continue; }
    const wanted = name === 'success' ? 'opened=[source,sink]' : expectedRecord;
    if (item.record !== wanted) errors.push(`${name} record ${item.record}, expected ${wanted}`);
  }
  for (const name of ['source', 'sink']) {
    if (owner(s, 'success', name)?.state !== 'open-confirmed') errors.push(`success ${name} not open-confirmed`);
    if (owner(s, 'success', name)?.tone !== 'accent' || owner(s, 'success', name)?.fill !== 'var(--accent)') errors.push(`success ${name} tone/fill not accent`);
  }
  if (sessionCase(s, 'success')?.outcome !== 'ready') errors.push('success outcome not ready');
  const sourceStates = ['unrecorded', 'awaiting-open', 'open-confirmed', 'open-confirmed', 'open-confirmed', 'close-confirmed'];
  const sinkStates = ['unrecorded', 'unrecorded', 'awaiting-open', 'open-failed', 'close-noop-confirmed', 'close-noop-confirmed'];
  const outcomes = ['resolved', 'record-before-reply', 'source-confirmed', 'open-failed', 'unconfirmed-source', 'released'];
  if (owner(s, 'reused', 'source')?.state !== sourceStates[phase]) errors.push(`reused source ${owner(s, 'reused', 'source')?.state}, expected ${sourceStates[phase]}`);
  if (owner(s, 'reused', 'sink')?.state !== sinkStates[phase]) errors.push(`reused sink ${owner(s, 'reused', 'sink')?.state}, expected ${sinkStates[phase]}`);
  if (sessionCase(s, 'reused')?.outcome !== outcomes[phase]) errors.push(`reused outcome ${sessionCase(s, 'reused')?.outcome}, expected ${outcomes[phase]}`);
  for (const entry of sessionCase(s, 'reused')?.owners ?? []) {
    const expectedTone = entry.state === 'open-failed' ? 'gen' : ['unrecorded', 'awaiting-open'].includes(entry.state) ? 'line' : 'accent';
    const expectedFill = `var(--${expectedTone})`;
    if (entry.tone !== expectedTone) errors.push(`reused ${entry.name} tone ${entry.tone}, expected ${expectedTone}`);
    if (entry.fill !== expectedFill) errors.push(`reused ${entry.name} fill ${entry.fill}, expected ${expectedFill}`);
  }
  if (!s.text.some((line) => line.includes('attempts') || line.includes('打开尝试'))) errors.push('opened definition missing');
  if (!s.text.some((line) => line.includes('reply is lost') || line.includes('回复才丢失'))) errors.push('record-first reason missing');
  if (s.text.some((line) => line === 'close no-op confirmed' || line === '空关闭已确认')) errors.push('unexplained no-op label');
  if (!s.summary) errors.push('missing phase summary');
  return errors;
}

const browser = await launch({});
const results = [], failures = [];
let negativeControlDetected = false;
const fail = (entry, message) => { entry.failures.push(message); failures.push(`${entry.id}: ${message}`); console.error(`${entry.id}: ${message}`); };

try {
  for (const combo of [
    { name: 'en-desktop', lang: 'en', vp: {} },
    { name: 'zh-desktop', lang: 'zh', vp: {} },
    { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
  ]) for (const entryKind of ['direct', 'previous']) {
    const page = await browser.tab(combo.vp);
    const result = { id: `s6-${combo.name}-${entryKind}`, states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=6`);
      if (!(await waitIdentity(page))) throw new Error('initial identity timeout');
      await setLang(page, combo.lang);
      if (entryKind === 'previous') {
        await page.goto(`${chapter}?step=5`);
        await sleep(500);
        await page.press('ArrowRight');
      }
      if (!(await waitIdentity(page))) throw new Error('entry identity timeout');
      for (let phase = 0; phase <= 5; phase++) {
        if (!(await waitPhase(page, phase))) { fail(result, `phase ${phase} timeout`); continue; }
        await sleep(400);
        const s = await state(page);
        result.states.push(s);
        if (s.step !== 6 || s.final !== 5 || s.phase !== phase || s.counter !== '06 / 07') fail(result, `wrong identity ${s.step}/${s.final}/${s.phase}/${s.counter}`);
        if (!s.aria?.includes('reused') || !s.aria.includes('source') || !s.aria.includes('sink')) fail(result, `stale aria ${s.aria}`);
        if (s.minFont < 10) fail(result, `font ${s.minFont}`);
        if (s.outOfSvg.length) fail(result, `SVG overflow ${s.outOfSvg.join('|')}`);
        if (s.overlaps.length) fail(result, `text overlap ${s.overlaps.slice(0, 4).join('|')}`);
        if (s.pageOverflow > 0) fail(result, `page overflow ${s.pageOverflow}`);
        if (s.captionOverflow > 1) fail(result, `caption overflow ${s.captionOverflow}`);
        for (const message of openErrors(s, phase)) fail(result, message);
        writeFileSync(`${outDir}/${result.id}-p${phase}.png`, await page.screenshot());
      }
      result.mechanismTransitions = result.states.slice(1).filter((s, index) => s.signature !== result.states[index].signature).length;
      if (result.mechanismTransitions !== 5) fail(result, `mechanism transitions ${result.mechanismTransitions}, expected 5`);
      if (combo.name === 'en-desktop' && entryKind === 'direct') {
        await page.evaluate(`document.querySelector('[data-open-case="reused"] [data-open-record]').textContent = 'opened=[source,sink]'`);
        negativeControlDetected = openErrors(await state(page), 1).some((message) => message.startsWith('reused record'));
        if (!negativeControlDetected) fail(result, 'negative control was not detected');
      }
    } catch (error) { fail(result, error.stack ?? error.message); }
    await page.close();
    console.log(`${result.id}: ${result.states.length} states, ${result.mechanismTransitions} transitions, ${result.failures.length} failures`);
  }

  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
    const result = { id: `s6-deep-${lang}-${width}`, states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=6`);
      if (!(await waitIdentity(page))) throw new Error('deep identity timeout');
      await setLang(page, lang);
      if (!(await waitPhase(page, 5))) throw new Error('deep final phase timeout');
      await sleep(400);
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
      for (const needle of lang === 'en' ? ['Step 6', 'recorded open attempts', 'reused', 'sessions.py:347-389'] : ['第 6 步', '打开尝试', 'reused', 'sessions.py:347-389']) {
        if (!deep.text.includes(needle)) fail(result, `deep missing ${needle}`);
      }
      writeFileSync(`${outDir}/${result.id}.png`, await page.screenshot());
      for (let i = 0; i < 6; i++) await page.press('Tab');
      if (!(await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement)`))) fail(result, 'Tab escaped drawer');
      await page.press('Escape');
      await sleep(250);
      if (!(await page.evaluate(`document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false' && document.activeElement === document.querySelector('button.deep')`))) fail(result, 'Escape did not close and return focus');
    } catch (error) { fail(result, error.stack ?? error.message); }
    await page.close();
    console.log(`${result.id}: ${result.failures.length} failures`);
  }
} finally {
  const stageStates = results.filter((result) => !result.id.includes('deep')).reduce((sum, result) => sum + result.states.length, 0);
  const deepStates = results.filter((result) => result.id.includes('deep')).reduce((sum, result) => sum + result.states.length, 0);
  const mechanismTransitions = results.reduce((sum, result) => sum + result.mechanismTransitions, 0);
  const minFont = Math.min(...results.flatMap((result) => result.states).filter((s) => Number.isFinite(s.minFont)).map((s) => s.minFont));
  writeFileSync(`${outDir}/report.json`, JSON.stringify({ results, failures, summary: {
    entries: results.length, stageStates, deepStates, mechanismTransitions, minFont, negativeControlDetected,
  } }, null, 2));
  browser.close();
}
console.log(`${results.length} entries, ${failures.length} failures`);
if (failures.length) process.exitCode = 1;
