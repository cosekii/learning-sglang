// Lane k1: Omni-152 rank-first weight split and SUM all-reduce, phase matrix, drawer checks and negative control.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE ?? 'http://localhost:4683/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/omni/ch/02-spg-topology/`;
const outDir = process.env.OUT ?? new URL('./omni152-rank-motivation-audit/', import.meta.url).pathname;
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
  const group = (name) => {
    const el = svg.querySelector(`[data-row="${name}"]`);
    return el ? { opacity: opacity(el), state: el.getAttribute('data-state'), total: Number(el.getAttribute('data-total')) } : null;
  };
  const processes = [...svg.querySelectorAll('[data-row="process"]')].map((el) => ({
    rank: Number(el.getAttribute('data-rank')), opacity: opacity(el), state: el.getAttribute('data-state'),
    partial: Number(el.getAttribute('data-partial')), products: el.getAttribute('data-products'),
  }));
  const localResults = [...svg.querySelectorAll('[data-row="local-result"]')].map((el) => ({
    rank: Number(el.getAttribute('data-rank')), opacity: opacity(el),
  }));
  const caption = document.querySelector('.caption');
  const visibleRects = (stroke) => [...svg.querySelectorAll(`rect[stroke="${stroke}"]`)].filter((el) => opacity(el) > 0.95).length;
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    final: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    text: texts.map((el) => el.textContent.replace(/\s+/g, ' ').trim()),
    full: group('full-result'), reduce: group('all-reduce'), processes, localResults,
    resultLegend: group('result-legend'), blueObjects: visibleRects('var(--accent)'), orangeObjects: visibleRects('var(--gen)'),
    signature: JSON.stringify({ full: group('full-result'), reduce: group('all-reduce'), processes, localResults }),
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
const waitIdentity = (page) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '3' && document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim().startsWith('04')`);
const waitPhase = (page, phase) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '3' && document.querySelector('[data-animation-phase]')?.getAttribute('data-animation-phase') === '${phase}'`);
const setLang = (page, lang) => page.evaluate(`document.documentElement.dataset.lang = '${lang}'; localStorage.setItem('lang', '${lang}'); window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }))`);

function rowErrors(s, phase) {
  const errors = [];
  const fullVisible = phase >= 1;
  if (s.full?.state !== (fullVisible ? 'complete' : 'waiting')) errors.push(`full state ${s.full?.state}`);
  if ((s.full?.opacity > 0.95) !== fullVisible) errors.push(`full visibility ${s.full?.opacity}`);
  if (s.full?.total !== 70) errors.push(`full total ${s.full?.total}`);
  for (const rank of [0, 1]) {
    const process = s.processes.find((item) => item.rank === rank);
    const formed = phase >= 2;
    const resultVisible = phase >= rank + 3;
    const expectedState = resultVisible ? 'local-result' : formed ? 'formed' : 'waiting';
    if (!process) { errors.push(`rank ${rank} missing`); continue; }
    if (process.state !== expectedState) errors.push(`rank ${rank} state ${process.state}, expected ${expectedState}`);
    if ((process.opacity > 0.95) !== formed) errors.push(`rank ${rank} visibility ${process.opacity}`);
    if (process.partial !== (rank === 0 ? 17 : 53)) errors.push(`process ${rank} partial ${process.partial}`);
    if (process.products !== (rank === 0 ? '5,12' : '21,32')) errors.push(`process ${rank} products ${process.products}`);
    const local = s.localResults.find((item) => item.rank === rank);
    if (!local || (local.opacity > 0.95) !== resultVisible) errors.push(`rank ${rank} local result visibility ${local?.opacity}, expected ${resultVisible}`);
    if (formed && !s.text.some((line) => line === `rank ${rank} · GPU ${rank}`)) errors.push(`rank ${rank} identity missing`);
  }
  const reduceVisible = phase === 5;
  if (s.reduce?.state !== (reduceVisible ? 'both-complete' : 'waiting')) errors.push(`reduce state ${s.reduce?.state}`);
  if ((s.reduce?.opacity > 0.95) !== reduceVisible) errors.push(`reduce visibility ${s.reduce?.opacity}`);
  if (s.reduce?.total !== 70) errors.push(`reduce total ${s.reduce?.total}`);
  if (s.blueObjects < 1) errors.push('blue legend has no input/weight object');
  if ((s.orangeObjects > 0) !== (phase >= 1)) errors.push(`orange object count ${s.orangeObjects} at phase ${phase}`);
  if (s.resultLegend && ((s.resultLegend.opacity > 0.95) !== (phase >= 1))) errors.push('orange legend visibility has no matching object state');
  if (!s.text.some((line) => line.includes('TP rank ='))) errors.push('TP rank definition missing');
  if (!s.text.some((line) => line.includes('2 + 2') && (line.includes('weights') || line.includes('权重')))) errors.push('weight-split motivation missing');
  if (!s.text.some((line) => line.includes('ONE REPLICA') || line.includes('One replica') || line.includes('一个副本'))) errors.push('one-replica scope missing');
  if (!s.text.some((line) => line.includes('SUM all-reduce'))) errors.push('SUM all-reduce definition missing');
  if (phase >= 1 && !s.text.some((line) => line.includes('5 + 12 + 21 + 32'))) errors.push('full arithmetic missing');
  if (phase === 5 && !s.text.some((line) => line.includes('17 + 53 = 70'))) errors.push('reduction arithmetic missing');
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
    const result = { id: `s4-${combo.name}-${entryKind}`, states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=4`);
      if (!(await waitIdentity(page))) throw new Error('initial identity timeout');
      await setLang(page, combo.lang);
      if (entryKind === 'previous') {
        await page.goto(`${chapter}?step=3`);
        await sleep(500);
        await page.press('ArrowRight');
      }
      if (!(await waitIdentity(page))) throw new Error('entry identity timeout');
      for (let phase = 0; phase <= 5; phase++) {
        if (!(await waitPhase(page, phase))) { fail(result, `phase ${phase} timeout`); continue; }
        await sleep(400);
        const s = await state(page);
        result.states.push(s);
        if (s.step !== 4 || s.final !== 5 || s.phase !== phase || s.counter !== '04 / 09') fail(result, `wrong identity ${s.step}/${s.final}/${s.phase}/${s.counter}`);
        if ((!s.aria?.includes('constructed stage') && !s.aria?.includes('构造 stage')) || !s.aria.includes('TP rank') || !s.aria.includes('17') || !s.aria.includes('53') || !s.aria.includes('70')) fail(result, `stale aria ${s.aria}`);
        if (s.minFont < 10) fail(result, `font ${s.minFont}`);
        if (s.outOfSvg.length) fail(result, `SVG overflow ${s.outOfSvg.join('|')}`);
        if (s.overlaps.length) fail(result, `text overlap ${s.overlaps.slice(0, 4).join('|')}`);
        if (s.pageOverflow > 0) fail(result, `page overflow ${s.pageOverflow}`);
        if (s.captionOverflow > 1) fail(result, `caption overflow ${s.captionOverflow}`);
        for (const message of rowErrors(s, phase)) fail(result, message);
        writeFileSync(`${outDir}/${result.id}-p${phase}.png`, await page.screenshot());
      }
      result.mechanismTransitions = result.states.slice(1).filter((s, index) => s.signature !== result.states[index].signature).length;
      if (result.mechanismTransitions !== 5) fail(result, `mechanism transitions ${result.mechanismTransitions}, expected 5`);
      if (combo.name === 'en-desktop' && entryKind === 'direct') {
        await page.evaluate(`document.querySelector('[data-row="process"][data-rank="0"]').setAttribute('data-partial', '99')`);
        negativeControlDetected = rowErrors(await state(page), 4).some((message) => message.startsWith('process 0 partial'));
        if (!negativeControlDetected) fail(result, 'negative control was not detected');
      }
    } catch (error) { fail(result, error.stack ?? error.message); }
    await page.close();
    console.log(`${result.id}: ${result.states.length} states, ${result.mechanismTransitions} transitions, ${result.failures.length} failures`);
  }

  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
    const result = { id: `s4-deep-${lang}-${width}`, states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=4`);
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
      for (const needle of lang === 'en' ? ['Step 4', 'RowParallelLinear', 'REDUCE_OP_SUM', 'linear.py:1744-1762', 'topology.py:365-397', 'Six held phases'] : ['第 4 步', 'RowParallelLinear', 'REDUCE_OP_SUM', 'linear.py:1744-1762', 'topology.py:365-397', '六个停驻相位']) {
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
