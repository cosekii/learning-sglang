// Lane k1: Omni-73 independent abort-set trimming, phase matrix, drawer checks and negative control.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE ?? 'http://localhost:4711/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/omni/ch/03-request-binding/`;
const outDir = process.env.OUT ?? new URL('./omni73-trim-audit/', import.meta.url).pathname;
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
  const panel = (key) => {
    const text = (name) => svg.querySelector(`[data-trim-${name}="${key}"]`)?.textContent.replace(/\s+/g, ' ').trim() ?? null;
    const fill = (name) => svg.querySelector(`[data-trim-${name}="${key}"]`)?.getAttribute('fill') ?? null;
    return {
      count: text('count'), removed: text('a-removed'), kept: text('a-kept'), check: text('check'),
      status: text('a-status'), statusFill: fill('a-status'),
    };
  };
  const caption = document.querySelector('.caption');
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    final: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    text: texts.map((el) => el.textContent.replace(/\s+/g, ' ').trim()),
    stage: panel('stage'), kv: panel('kv'),
    summary: svg.querySelector('[data-trim-summary]')?.textContent.replace(/\s+/g, ' ').trim(),
    stageSignature: JSON.stringify(panel('stage')),
    kvSignature: JSON.stringify(panel('kv')),
    signature: JSON.stringify({ stage: panel('stage'), kv: panel('kv'), summary: svg.querySelector('[data-trim-summary]')?.textContent }),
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

function trimErrors(s, phase) {
  const errors = [];
  const counts = {
    stage: phase === 0 ? '10,000' : phase === 1 ? '10,001' : '5,000',
    kv: phase <= 2 ? '10,000' : phase === 3 ? '10,001' : '5,000',
  };
  for (const key of ['stage', 'kv']) {
    const panel = s[key];
    if (!panel.count?.endsWith(`= ${counts[key]}`)) errors.push(`${key} count ${panel.count}, expected ${counts[key]}`);
    const trimPhase = key === 'stage' ? 2 : 4;
    if (phase >= trimPhase) {
      const expectedRemoved = key === 'stage' ? 'C → A → D → …' : 'D → C → …';
      const expectedKept = key === 'stage' ? '… → Z' : '… → A → Z';
      if (panel.removed !== expectedRemoved) errors.push(`${key} removed sequence ${panel.removed}`);
      if (panel.kept !== expectedKept) errors.push(`${key} kept sequence ${panel.kept}`);
      if (key === 'kv' && panel.statusFill !== 'var(--accent)') errors.push(`KV kept-A has no blue object ${panel.statusFill}`);
    }
  }
  if (phase >= 2 && s.stage.statusFill !== 'var(--muted)') errors.push(`stage removed-A has no grey object ${s.stage.statusFill}`);
  if (phase >= 5 && !s.kv.check?.includes('cancelled') && !s.kv.check?.includes('取消')) errors.push(`KV cancellation missing ${s.kv.check}`);
  if (phase >= 5 && !s.stage.check?.includes('passes only') && !s.stage.check?.includes('仅名字标记检查通过')) errors.push(`stage-only check missing ${s.stage.check}`);
  if (phase === 0 && !s.text.some((line) => line.includes('9,999'))) errors.push('9,999 other ids missing');
  if ((phase === 1 || phase === 3) && !s.text.some((line) => line.includes('cleanup') || line.includes('清理'))) errors.push('synchronous-call scope missing');
  if ((phase === 2 || phase === 4) && !s.text.some((line) => line.includes('about half') || line.includes('约一半'))) errors.push('about-half comparison missing');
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
        if (s.step !== 6 || s.final !== 5 || s.phase !== phase || s.counter !== '06 / 09') fail(result, `wrong identity ${s.step}/${s.final}/${s.phase}/${s.counter}`);
        if (!s.aria?.includes('10,001') || !s.aria.includes('5,001')) fail(result, `stale aria ${s.aria}`);
        if (s.minFont < 10) fail(result, `font ${s.minFont}`);
        if (s.outOfSvg.length) fail(result, `SVG overflow ${s.outOfSvg.join('|')}`);
        if (s.overlaps.length) fail(result, `text overlap ${s.overlaps.slice(0, 4).join('|')}`);
        if (s.pageOverflow > 0) fail(result, `page overflow ${s.pageOverflow}`);
        if (s.captionOverflow > 1) fail(result, `caption overflow ${s.captionOverflow}`);
        for (const message of trimErrors(s, phase)) fail(result, message);
        writeFileSync(`${outDir}/${result.id}-p${phase}.png`, await page.screenshot());
      }
      result.mechanismTransitions = result.states.slice(1).filter((s, index) => s.signature !== result.states[index].signature).length;
      if (result.mechanismTransitions !== 5) fail(result, `mechanism transitions ${result.mechanismTransitions}, expected 5`);
      for (let phase = 1; phase <= 5 && phase < result.states.length; phase++) {
        const current = result.states[phase], previous = result.states[phase - 1];
        const changed = [current.stageSignature !== previous.stageSignature ? 'stage' : null, current.kvSignature !== previous.kvSignature ? 'kv' : null].filter(Boolean).join('+');
        const expected = phase === 1 || phase === 2 ? 'stage' : phase === 3 || phase === 4 ? 'kv' : 'stage+kv';
        if (changed !== expected) fail(result, `phase ${phase} changed ${changed || 'nothing'}, expected ${expected}`);
      }
      if (combo.name === 'en-desktop' && entryKind === 'direct') {
        await page.evaluate(`document.querySelector('[data-trim-a-kept="stage"]').textContent = 'A'`);
        negativeControlDetected = trimErrors(await state(page), 2).some((message) => message.includes('stage kept sequence'));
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
      for (const needle of lang === 'en'
        ? ['Step 6', 'Stage.record_bounded_request_id()', 'aborted_kv_requests', 'runtime.py:2665-2687', '5,001']
        : ['第 6 步', 'Stage.record_bounded_request_id()', 'aborted_kv_requests', 'runtime.py:2665-2687', '5,001']) {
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
