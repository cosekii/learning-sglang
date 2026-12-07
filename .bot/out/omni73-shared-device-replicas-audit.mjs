// Lane k1: same-GPU one-process replicas, phase matrix, drawer checks and negative control.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE ?? 'http://localhost:4794/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/omni/ch/02-spg-topology/`;
const outDir = process.env.OUT ?? new URL('./omni73-shared-device-replicas-audit/', import.meta.url).pathname;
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
      overlaps.push(`${boxes[i].el.textContent.trim()} <> ${boxes[j].el.textContent.trim()} @ ${JSON.stringify([a.x, a.y, a.width, a.height, b.x, b.y, b.width, b.height])}`);
    }
  }
  const sizes = texts.map((el) => {
    const ctm = el.getScreenCTM();
    return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
  });
  const one = (name) => {
    const el = svg.querySelector(`[data-shared="${name}"]`);
    return el ? { opacity: opacity(el), stageNames: el.getAttribute('data-stage-names') } : null;
  };
  const groups = [...svg.querySelectorAll('[data-shared="device-group"]')].map((el) => ({
    replica: Number(el.getAttribute('data-replica')), devices: el.getAttribute('data-devices'), opacity: opacity(el),
  }));
  const visibleRects = (stroke) => [...svg.querySelectorAll(`rect[stroke="${stroke}"]`)].filter((el) => opacity(el) > 0.95).length;
  const blackVariables = [...svg.querySelectorAll('[stroke^="var("], [fill^="var("]')].filter((el) => {
    if (opacity(el) <= 0.95) return false;
    const style = getComputedStyle(el);
    return (el.getAttribute('stroke')?.startsWith('var(') && style.stroke === 'rgb(0, 0, 0)')
      || (el.getAttribute('fill')?.startsWith('var(') && style.fill === 'rgb(0, 0, 0)');
  }).map((el) => el.outerHTML.slice(0, 120));
  const caption = document.querySelector('.caption');
  const controls = document.querySelector('.controls');
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    final: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
    aria: svg.getAttribute('aria-label'),
    text: texts.map((el) => el.textContent.replace(/\s+/g, ' ').trim()),
    groups, accepted: one('accepted'), contrast: one('tp-contrast'),
    configuredLegend: one('configured-legend'), acceptedLegend: one('accepted-legend'), contrastLegend: one('contrast-legend'),
    configuredGroupObjects: groups.filter((group) => group.opacity > 0.95).length,
    blueObjects: visibleRects('var(--accent)'), orangeObjects: visibleRects('var(--gen)'), redObjects: visibleRects('var(--eos)'), blackVariables,
    signature: JSON.stringify({ groups: groups.map((g) => ({ ...g, opacity: g.opacity > 0.95 })), accepted: one('accepted'), contrast: one('tp-contrast') }),
    minFont: Math.min(...sizes),
    outOfSvg: boxes.filter(({ rect }) => rect.left < srect.left - 1 || rect.right > srect.right + 1 || rect.top < srect.top - 1 || rect.bottom > srect.bottom + 1).map(({ el }) => el.textContent.trim()),
    overlaps,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    captionOverflow: caption ? caption.scrollHeight - caption.clientHeight : null,
    svgHeight: srect.height,
    captionY: caption?.getBoundingClientRect().y,
    controlsBottom: controls?.getBoundingClientRect().bottom,
    documentHeight: document.documentElement.scrollHeight,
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
const waitIdentity = (page) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '7' && document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim().startsWith('08')`);
const waitPhase = (page, phase) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '7' && document.querySelector('[data-animation-phase]')?.getAttribute('data-animation-phase') === '${phase}'`);
const setLang = (page, lang) => page.evaluate(`document.documentElement.dataset.lang = '${lang}'; localStorage.setItem('lang', '${lang}'); window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }))`);

function mechanismErrors(s, phase) {
  const errors = [];
  for (const replica of [0, 1]) {
    const group = s.groups.find((item) => item.replica === replica);
    if (!group) { errors.push(`missing r${replica}`); continue; }
    if (group.devices !== '0') errors.push(`r${replica} devices ${group.devices}`);
    if ((group.opacity > 0.95) !== (phase >= replica + 1)) errors.push(`r${replica} opacity ${group.opacity} at ${phase}`);
  }
  if ((s.accepted?.opacity > 0.95) !== (phase >= 3)) errors.push(`accepted opacity ${s.accepted?.opacity} at ${phase}`);
  if (s.accepted?.stageNames !== 's@r0,s@r1') errors.push(`expanded names ${s.accepted?.stageNames}`);
  if ((s.contrast?.opacity > 0.95) !== (phase >= 4)) errors.push(`contrast opacity ${s.contrast?.opacity} at ${phase}`);
  if ((s.configuredLegend?.opacity > 0.95) !== (phase >= 1)) errors.push(`configured legend opacity ${s.configuredLegend?.opacity} at ${phase}`);
  if ((s.configuredGroupObjects > 0) !== (phase >= 1)) errors.push(`configured group objects ${s.configuredGroupObjects} at ${phase}`);
  if (s.configuredLegend?.opacity > 0.95 && s.configuredGroupObjects < 1) errors.push('configured legend has no group object');
  if ((s.acceptedLegend?.opacity > 0.95) !== (phase >= 3)) errors.push(`accepted legend opacity ${s.acceptedLegend?.opacity}`);
  if ((s.contrastLegend?.opacity > 0.95) !== (phase >= 4)) errors.push(`contrast legend opacity ${s.contrastLegend?.opacity}`);
  if ((s.blueObjects > 0) !== (phase >= 1)) errors.push(`blue objects ${s.blueObjects} at ${phase}`);
  if ((s.orangeObjects > 0) !== (phase >= 3)) errors.push(`orange objects ${s.orangeObjects} at ${phase}`);
  if ((s.redObjects > 0) !== (phase >= 4)) errors.push(`red objects ${s.redObjects} at ${phase}`);
  if (s.blackVariables.length) errors.push(`unresolved black variables ${s.blackVariables.join('|')}`);
  if (!s.text.some((line) => line.includes('replica_devices = GPU ids') || line.includes('replica_devices = 按副本顺序'))) errors.push('replica_devices definition missing');
  if (phase >= 3 && !s.text.some((line) => line.includes('2 × 1 = 2'))) errors.push('device-count arithmetic missing');
  if (phase >= 3 && !s.text.some((line) => line.includes('s@r0 + s@r1'))) errors.push('expanded stage identities missing');
  if (phase >= 4 && !s.text.some((line) => (line.includes('Step 7') || line.includes('第 7 步')) && (line.includes('rejected') || line.includes('拒绝')))) errors.push('TP contrast missing');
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
    const result = { id: `s8-${combo.name}-${entryKind}`, states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=8`);
      if (!(await waitIdentity(page))) throw new Error('initial identity timeout');
      await setLang(page, combo.lang);
      if (entryKind === 'previous') {
        await page.goto(`${chapter}?step=7`);
        await sleep(500);
        await page.press('ArrowRight');
      }
      if (!(await waitIdentity(page))) throw new Error('entry identity timeout');
      for (let phase = 0; phase <= 4; phase++) {
        if (!(await waitPhase(page, phase))) { fail(result, `phase ${phase} timeout`); continue; }
        await sleep(400);
        const s = await state(page);
        result.states.push(s);
        if (s.step !== 8 || s.final !== 4 || s.phase !== phase || s.counter !== '08 / 09') fail(result, `wrong identity ${s.step}/${s.final}/${s.phase}/${s.counter}`);
        if ((!s.aria?.includes('Two one-process copies') && !s.aria?.includes('两个单进程副本')) || !s.aria.includes('[0, 0]') || !s.aria.includes('r0 [0]') || !s.aria.includes('r1 [0]')) fail(result, `stale aria ${s.aria}`);
        if (s.minFont < 10) fail(result, `font ${s.minFont}`);
        if (s.outOfSvg.length) fail(result, `SVG overflow ${s.outOfSvg.join('|')}`);
        if (s.overlaps.length) fail(result, `text overlap ${s.overlaps.slice(0, 4).join('|')}`);
        if (s.pageOverflow > 0) fail(result, `page overflow ${s.pageOverflow}`);
        if (s.captionOverflow > 1) fail(result, `caption overflow ${s.captionOverflow}`);
        if (combo.name === 'zh-390' && s.controlsBottom > 844) fail(result, `controls below first screen ${s.controlsBottom}`);
        for (const message of mechanismErrors(s, phase)) fail(result, message);
        writeFileSync(`${outDir}/${result.id}-p${phase}.png`, await page.screenshot());
      }
      result.mechanismTransitions = result.states.slice(1).filter((s, index) => s.signature !== result.states[index].signature).length;
      if (result.mechanismTransitions !== 4) fail(result, `mechanism transitions ${result.mechanismTransitions}, expected 4`);
      if (combo.name === 'en-desktop' && entryKind === 'direct') {
        await page.evaluate(`document.querySelector('[data-shared="accepted"]').setAttribute('data-stage-names', 's@r0,s@r0')`);
        negativeControlDetected = mechanismErrors(await state(page), 4).some((message) => message.startsWith('expanded names'));
        if (!negativeControlDetected) fail(result, 'negative control was not detected');
      }
    } catch (error) { fail(result, error.stack ?? error.message); }
    await page.close();
    console.log(`${result.id}: ${result.states.length} states, ${result.mechanismTransitions} transitions, ${result.failures.length} failures`);
  }

  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
    const result = { id: `s8-deep-${lang}-${width}`, states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=8`);
      if (!(await waitIdentity(page))) throw new Error('deep identity timeout');
      await setLang(page, lang);
      if (!(await waitPhase(page, 4))) throw new Error('deep final phase timeout');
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
      if (stage.minFont < 10 || stage.captionOverflow > 1 || stage.outOfSvg.length || stage.overlaps.length || stage.pageOverflow > 0) fail(result, `drawer-open stage ${JSON.stringify({ minFont: stage.minFont, captionOverflow: stage.captionOverflow, outOfSvg: stage.outOfSvg, overlaps: stage.overlaps, pageOverflow: stage.pageOverflow })}`);
      for (const needle of lang === 'en' ? ['Step 8', 'test_replicas_may_share_one_device', 'test_replicas.py:106-113', 'topology.py:237-289', 'devices[0]'] : ['第 8 步', 'test_replicas_may_share_one_device', 'test_replicas.py:106-113', 'topology.py:237-289', 'devices[0]']) {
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
