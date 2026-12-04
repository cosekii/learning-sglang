// Lane k1: Omni-73 ready-group supervision, phase matrix and drawer checks.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE ?? 'http://localhost:4742/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/omni/ch/01-config-to-runtime/`;
const outDir = process.env.OUT ?? new URL('./omni73-ready-group-audit/', import.meta.url).pathname;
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
    const el = svg.querySelector(`[data-ready-group="${name}"]`);
    const waitState = el?.querySelector('[data-ready-group-wait-state]')?.getAttribute('data-ready-group-wait-state');
    return {
      state: el?.getAttribute('data-state'),
      waitState,
      process: el?.querySelector('[data-ready-group-process]')?.textContent.trim(),
      status: el?.querySelector('[data-ready-group-status]')?.textContent.trim(),
      text: el?.textContent.replace(/\s+/g, ' ').trim(),
      matchingSwatch: !!el?.querySelector(`[data-legend-swatch="${waitState}"]`),
    };
  };
  const mechanism = {
    r0: group('gen@r0'), r1: group('gen@r1'),
    readyCount: svg.querySelector('[data-ready-group-count]')?.textContent.replace(/\s+/g, ' ').trim(),
    registration: svg.querySelector('[data-ready-group-registration]')?.getAttribute('data-state'),
    started: svg.querySelector('[data-ready-group-started]')?.getAttribute('data-state'),
    route: svg.querySelector('[data-ready-group-started]')?.getAttribute('data-request-route'),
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
const waitIdentity = (page) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '4' && document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim() === '05 / 15'`);
const waitPhase = (page, phase) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '4' && document.querySelector('[data-animation-phase]')?.getAttribute('data-animation-phase') === '${phase}'`);
const setLang = (page, lang) => page.evaluate(`document.documentElement.dataset.lang = '${lang}'; localStorage.setItem('lang', '${lang}'); window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }))`);

function mechanismErrors(s, phase) {
  const m = s.mechanism, errors = [];
  const expectedR0State = phase >= 2 ? 'failed' : phase === 1 ? 'done' : 'current';
  const expectedR1WaitState = phase >= 4 ? 'pending' : 'current';
  const expectedR0Status = phase >= 3 ? ['wait_wave_ready(): ERROR', 'wait_wave_ready()：报错']
    : phase >= 2 ? ['ready ✓ → exited', '就绪 ✓ → 已退出'] : phase >= 1 ? ['ready ✓', '就绪 ✓'] : ['waiting for ready', '等待就绪'];
  const expectedR1Status = phase >= 4 ? ['wait cancelled', '已取消等待'] : ['waiting for ready', '等待就绪'];
  if (m.r0.state !== expectedR0State || m.r0.waitState !== expectedR0State) errors.push(`r0 states ${m.r0.state}/${m.r0.waitState}, expected ${expectedR0State} at phase ${phase}`);
  if (m.r1.state !== 'current') errors.push(`r1 group state ${m.r1.state}, expected current at phase ${phase}`);
  if (m.r1.waitState !== expectedR1WaitState) errors.push(`r1 wait state ${m.r1.waitState}, expected ${expectedR1WaitState} at phase ${phase}`);
  if (!expectedR0Status.includes(m.r0.status)) errors.push(`r0 status ${m.r0.status}, expected ${expectedR0Status.join(' or ')} at phase ${phase}`);
  if (!expectedR1Status.includes(m.r1.status)) errors.push(`r1 status ${m.r1.status}, expected ${expectedR1Status.join(' or ')} at phase ${phase}`);
  if (!['process: still starting', '进程：仍在启动'].includes(m.r1.process)) errors.push(`r1 process state ${m.r1.process} at phase ${phase}`);
  const expectedCount = phase >= 1 ? '1 / 2' : '0 / 2';
  if (!m.readyCount?.includes(expectedCount)) errors.push(`ready count ${m.readyCount}, expected ${expectedCount} at phase ${phase}`);
  if (!m.r0.matchingSwatch || !m.r1.matchingSwatch) errors.push(`missing status swatch at phase ${phase}`);
  const expectedRoute = 'closed';
  if (m.registration !== 'unreached' || m.started !== 'unreached' || m.route !== expectedRoute) errors.push(`startup terminal state ${m.registration}/${m.started}/${m.route}, expected unreached/unreached/${expectedRoute}`);
  if (phase === 2 && !m.r0.text.includes('stays on the list after exiting') && !m.r0.text.includes('退出后仍留在名单中')) errors.push('dead ready group lost its ready-list explanation');
  if (phase >= 3 && !m.r0.text.includes('startup error · gen@r0 exited') && !m.r0.text.includes('启动报错 · gen@r0 已退出')) errors.push('source error missing');
  if (phase >= 4 && !m.r1.text.includes('process keeps starting') && !m.r1.text.includes('进程继续启动')) errors.push('wait cancellation scope missing');
  return errors;
}

const browser = await launch({});
const results = [], failures = [];
const negativeControls = { readyList: false, earlyStartError: false, secondGroupDone: false, processTermination: false };
let negativeControlDetected = false;
const fail = (entry, message) => { entry.failures.push(message); failures.push(`${entry.id}: ${message}`); console.error(`${entry.id}: ${message}`); };

try {
  for (const combo of [
    { name: 'en-desktop', lang: 'en', vp: {} },
    { name: 'zh-desktop', lang: 'zh', vp: {} },
    { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
  ]) for (const entryKind of ['direct', 'previous']) {
    const page = await browser.tab(combo.vp);
    const result = { id: `s5-${combo.name}-${entryKind}`, states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=5`);
      if (!(await waitIdentity(page))) throw new Error('initial identity timeout');
      await setLang(page, combo.lang);
      if (entryKind === 'previous') {
        await page.goto(`${chapter}?step=4`);
        await sleep(500);
        await page.press('ArrowRight');
      }
      if (!(await waitIdentity(page))) throw new Error('entry identity timeout');
      for (let phase = 0; phase <= 4; phase++) {
        if (!(await waitPhase(page, phase))) { fail(result, `phase ${phase} timeout`); continue; }
        await sleep(300);
        const s = await state(page);
        result.states.push(s);
        if (s.step !== 5 || s.final !== 4 || s.phase !== phase || s.counter !== '05 / 15') fail(result, `wrong identity ${s.step}/${s.final}/${s.phase}/${s.counter}`);
        if (!s.aria?.includes('gen@r0') || !s.aria.includes('gen@r1')) fail(result, `stale aria ${s.aria}`);
        if (s.minFont < 10) fail(result, `font ${s.minFont}`);
        if (s.outOfSvg.length) fail(result, `SVG overflow ${s.outOfSvg.join('|')}`);
        if (s.overlaps.length) fail(result, `text overlap ${s.overlaps.slice(0, 4).join('|')}`);
        if (s.pageOverflow > 0) fail(result, `page overflow ${s.pageOverflow}`);
        if (s.captionOverflow > 1) fail(result, `caption overflow ${s.captionOverflow}`);
        for (const message of mechanismErrors(s, phase)) fail(result, message);
        if (entryKind === 'direct' || phase === 4) writeFileSync(`${outDir}/${result.id}-p${phase}.png`, await page.screenshot());
        if (combo.name === 'en-desktop' && entryKind === 'direct' && phase === 2) {
          await page.evaluate(`document.querySelector('[data-ready-group-count]').textContent = 'ready-list entries = 0 / 2'`);
          negativeControls.readyList = mechanismErrors(await state(page), 2).some((message) => message.startsWith('ready count'));
          await page.evaluate(`document.querySelector('[data-ready-group-count]').textContent = '${s.mechanism.readyCount}'`);
        }
        if (combo.name === 'en-desktop' && entryKind === 'direct' && phase === 3) {
          await page.evaluate(`document.querySelector('[data-ready-group="gen@r0"] [data-ready-group-status]').textContent = 'start() raises'`);
          negativeControls.earlyStartError = mechanismErrors(await state(page), 3).some((message) => message.startsWith('r0 status'));
          await page.evaluate(`document.querySelector('[data-ready-group="gen@r0"] [data-ready-group-status]').textContent = '${s.mechanism.r0.status}'`);
        }
      }
      result.mechanismTransitions = result.states.slice(1).filter((s, index) => s.signature !== result.states[index].signature).length;
      if (result.mechanismTransitions !== 4) fail(result, `mechanism transitions ${result.mechanismTransitions}, expected 4`);
      if (combo.name === 'en-desktop' && entryKind === 'direct') {
        await page.evaluate(`document.querySelector('[data-ready-group="gen@r1"]').setAttribute('data-state', 'done')`);
        negativeControls.secondGroupDone = mechanismErrors(await state(page), 4).some((message) => message.startsWith('r1 group state'));
        await page.evaluate(`document.querySelector('[data-ready-group="gen@r1"]').setAttribute('data-state', 'current')`);
        await page.evaluate(`document.querySelector('[data-ready-group="gen@r1"] [data-ready-group-process]').textContent = 'process: terminated'; document.querySelector('[data-ready-group="gen@r1"] [data-ready-group-status]').textContent = 'process terminated'`);
        negativeControls.processTermination = mechanismErrors(await state(page), 4).some((message) => message.startsWith('r1 process state'));
        negativeControlDetected = Object.values(negativeControls).every(Boolean);
        for (const [name, detected] of Object.entries(negativeControls)) if (!detected) fail(result, `negative control not detected: ${name}`);
      }
    } catch (error) { fail(result, error.message); }
    await page.close();
    console.log(`${result.id}: ${result.states.length} states, ${result.mechanismTransitions} transitions, ${result.failures.length} failures`);
  }

  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
    const result = { id: `s5-deep-${lang}-${width}`, states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=5`);
      if (!(await waitIdentity(page))) throw new Error('deep identity timeout');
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
      for (const needle of lang === 'en' ? ['Step 5', 'ready_groups', 'gen@r0', ':258-275'] : ['第 5 步', 'ready_groups', 'gen@r0', ':258-275']) {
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
