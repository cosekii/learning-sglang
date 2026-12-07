// Lane k1: Omni-73 normal-stop cancellation, phase matrix and drawer checks.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE ?? 'http://localhost:4792/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/omni/ch/01-config-to-runtime/`;
const outDir = process.env.OUT ?? new URL('./omni73-normal-stop-audit/', import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });
const keys = ['started', 'shutdown', 'interrupt', 'mps', 'completion', 'coordinator', 'resources'];
const doneAt = { started: 1, shutdown: 4, interrupt: 3, mps: 5, completion: 6, coordinator: 7, resources: 8 };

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
  const events = Object.fromEntries([...svg.querySelectorAll('[data-normal-stop-event]')].map((el) => {
    const key = el.getAttribute('data-normal-stop-event');
    const swatch = el.querySelector('[data-legend-swatch]');
    return [key, {
      state: el.getAttribute('data-state'),
      order: Number(el.getAttribute('data-order')),
      detail: el.querySelector('[data-normal-stop-detail]')?.textContent.replace(/\s+/g, ' ').trim(),
      fill: swatch ? getComputedStyle(swatch).fill : null,
      stroke: swatch ? getComputedStyle(swatch).stroke : null,
    }];
  }));
  const mechanism = {
    events,
    started: attr('[data-normal-stop-started]', 'data-normal-stop-started'),
    held: attr('[data-normal-stop-held]', 'data-normal-stop-held'),
    outcome: attr('[data-normal-stop-outcome]', 'data-normal-stop-outcome'),
    outcomeTitle: attr('[data-normal-stop-outcome-title]', 'data-normal-stop-outcome-title'),
    finalLeases: attr('[data-normal-stop-error]', 'data-normal-stop-final-leases'),
    error: attr('[data-normal-stop-error]', 'data-normal-stop-error'),
  };
  const caption = document.querySelector('.caption');
  const controls = document.querySelector('.controls');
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
    vertical: {
      svgHeight: srect.height,
      captionY: caption?.getBoundingClientRect().top ?? null,
      controlsY: controls?.getBoundingClientRect().top ?? null,
      documentHeight: document.documentElement.scrollHeight,
      viewportHeight: innerHeight,
    },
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
const waitIdentity = (page) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '19' && document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim() === '20 / 33'`);
const waitPhase = (page, phase) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '19' && document.querySelector('[data-animation-phase]')?.getAttribute('data-animation-phase') === '${phase}'`);
const setLang = (page, lang) => page.evaluate(`document.documentElement.dataset.lang = '${lang}'; localStorage.setItem('lang', '${lang}'); window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }))`);

function mechanismErrors(s, phase) {
  const m = s.mechanism, errors = [];
  const check = (condition, message) => { if (!condition) errors.push(message); };
  for (const key of keys) {
    const expected = key === 'interrupt'
      ? phase >= 3 ? 'failed' : 'pending'
      : key === 'shutdown' && (phase === 2 || phase === 3)
        ? 'current'
        : phase >= doneAt[key] ? 'done' : 'pending';
    const event = m.events[key];
    check(event?.state === expected, `${key} state ${event?.state}, expected ${expected} at phase ${phase}`);
    check(event?.order === doneAt[key], `${key} order ${event?.order}, expected ${doneAt[key]}`);
    check(!!event?.fill && !!event?.stroke && event.fill !== 'rgb(0, 0, 0)' && event.stroke !== 'rgb(0, 0, 0)', `${key} unresolved paint ${event?.fill}/${event?.stroke}`);
  }
  check(m.started === (phase >= 1 ? 'false' : 'true'), `started ${m.started} at phase ${phase}`);
  check(m.held === (phase >= 5 ? '0' : '1'), `held count ${m.held} at phase ${phase}`);
  check(m.outcome === (phase >= 9 ? 'done' : 'pending'), `outcome ${m.outcome} at phase ${phase}`);
  check(m.outcomeTitle === (phase >= 9 ? 'finished' : 'pending'), `outcome title ${m.outcomeTitle} at phase ${phase}`);
  if (phase >= 2) check(/waiting in shutdown_stages|cancel arrived|waves \+ groups returned|等待 shutdown_stages|取消到达|各批和进程组已返回/.test(m.events.shutdown.detail), `shutdown detail ${m.events.shutdown.detail}`);
  if (phase === 3) check(/cancel arrived|取消到达/.test(m.events.shutdown.detail), `cancel did not preserve shutdown ${m.events.shutdown.detail}`);
  if (phase >= 3) check(/cleanup continues|清理继续/.test(m.events.interrupt.detail), `interrupt detail ${m.events.interrupt.detail}`);
  if (phase >= 5) check(m.events.mps.detail.includes('has_leases = false'), `MPS detail ${m.events.mps.detail}`);
  if (phase >= 7) check(/after MPS close|在 MPS 关闭后/.test(m.events.coordinator.detail), `coordinator detail ${m.events.coordinator.detail}`);
  if (phase >= 8) check(/runtime dir closed|运行目录已关闭/.test(m.events.resources.detail), `resources detail ${m.events.resources.detail}`);
  if (phase >= 9) {
    check(m.error === 'CancelledError', `caller error ${m.error}`);
    check(m.finalLeases === '0', `final lease count ${m.finalLeases}`);
  }
  return errors;
}

const browser = await launch({});
const results = [], failures = [];
const negativeControls = { started: false, shutdown: false, interrupt: false, mps: false, held: false, outcome: false, outcomeTitle: false, caller: false };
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
    const result = { id: `s20-${combo.name}-${entryKind}`, states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=20`);
      if (!(await waitIdentity(page))) throw new Error('initial identity timeout');
      await setLang(page, combo.lang);
      if (entryKind === 'previous') {
        await page.goto(`${chapter}?step=19`);
        await sleep(500);
        await page.press('ArrowRight');
      }
      if (!(await waitIdentity(page))) throw new Error('entry identity timeout');
      for (let phase = 0; phase <= 9; phase++) {
        if (!(await waitPhase(page, phase))) { fail(result, `phase ${phase} timeout`); continue; }
        await sleep(300);
        const s = await state(page);
        result.states.push(s);
        if (s.step !== 20 || s.final !== 9 || s.phase !== phase || s.counter !== '20 / 33') fail(result, `wrong identity ${s.step}/${s.final}/${s.phase}/${s.counter}`);
        if (!s.aria?.includes('CancelledError') || !s.aria.includes('shutdown_stages')) fail(result, `stale aria ${s.aria}`);
        if (s.minFont < 10) fail(result, `font ${s.minFont}`);
        if (s.outOfSvg.length) fail(result, `SVG overflow ${s.outOfSvg.join('|')}`);
        if (s.overlaps.length) fail(result, `text overlap ${s.overlaps.slice(0, 4).join('|')}`);
        if (s.pageOverflow > 0) fail(result, `page overflow ${s.pageOverflow}`);
        if (s.captionOverflow > 1) fail(result, `caption overflow ${s.captionOverflow}`);
        for (const message of mechanismErrors(s, phase)) fail(result, message);
        if (entryKind === 'direct' || phase === 9) writeFileSync(`${outDir}/${result.id}-p${phase}.png`, await page.screenshot());
        if (combo.name === 'en-desktop' && entryKind === 'direct') {
          const mutate = async (selector, name, value, restore, key, expectedMessage) => {
            await page.evaluate(`document.querySelector('${selector}').setAttribute('${name}', '${value}')`);
            negativeControls[key] = mechanismErrors(await state(page), phase).some((message) => message.startsWith(expectedMessage));
            await page.evaluate(`document.querySelector('${selector}').setAttribute('${name}', '${restore}')`);
          };
          if (phase === 1) await mutate('[data-normal-stop-event="started"]', 'data-state', 'pending', 'done', 'started', 'started state');
          if (phase === 3) {
            await mutate('[data-normal-stop-event="shutdown"]', 'data-state', 'done', 'current', 'shutdown', 'shutdown state');
            await mutate('[data-normal-stop-event="interrupt"]', 'data-state', 'pending', 'failed', 'interrupt', 'interrupt state');
          }
          if (phase === 4) {
            await mutate('[data-normal-stop-event="mps"]', 'data-state', 'done', 'pending', 'mps', 'mps state');
            await mutate('[data-normal-stop-held]', 'data-normal-stop-held', '0', '1', 'held', 'held count');
          }
          if (phase === 8) {
            await mutate('[data-normal-stop-outcome]', 'data-normal-stop-outcome', 'done', 'pending', 'outcome', 'outcome ');
            await mutate('[data-normal-stop-outcome-title]', 'data-normal-stop-outcome-title', 'finished', 'pending', 'outcomeTitle', 'outcome title');
          }
          if (phase === 9) await mutate('[data-normal-stop-error]', 'data-normal-stop-error', 'wrong', 'CancelledError', 'caller', 'caller error');
        }
      }
      result.mechanismTransitions = result.states.slice(1).filter((s, index) => s.signature !== result.states[index].signature).length;
      if (result.mechanismTransitions !== 9) fail(result, `mechanism transitions ${result.mechanismTransitions}, expected 9`);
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
    const result = { id: `s20-deep-${lang}-${width}`, states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=20`);
      if (!(await waitIdentity(page))) throw new Error('deep identity timeout');
      await setLang(page, lang);
      if (!(await waitPhase(page, 9))) throw new Error('deep final phase timeout');
      await sleep(300);
      await page.evaluate(`document.querySelector('button.deep')?.click()`);
      await sleep(400);
      const deep = await page.evaluate(`(() => {
        const body = document.querySelector('.deep-body'), button = document.querySelector('button.deep');
        const panel = document.querySelector('#deep-panel'), panelBox = panel.getBoundingClientRect();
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
          nativeModal: panel.matches(':modal'),
          backgroundInert: panel.matches(':modal') && panel.contains(document.activeElement),
          drawer: { width: panelBox.width, height: panelBox.height, left: panelBox.left, top: panelBox.top, viewportWidth: innerWidth, viewportHeight: innerHeight },
          focusInside: !!document.querySelector('#deep-panel')?.contains(document.activeElement), offenders,
          formulaOverflow: [...body.querySelectorAll('.katex-display')].map((el) => el.scrollWidth - el.clientWidth),
          tableOverflow: [...body.querySelectorAll('table')].map((el) => el.scrollWidth - el.clientWidth),
          rawMath: body.innerText.includes('$$'), katexErrors: body.querySelectorAll('.katex-error').length,
          text: body.innerText };
      })()`);
      const stage = await state(page);
      result.states.push({ expanded: deep.expanded, bodyOverflow: deep.bodyOverflow, pageOverflow: deep.pageOverflow, nativeModal: deep.nativeModal, backgroundInert: deep.backgroundInert, drawer: deep.drawer, focusInside: deep.focusInside, minFont: stage.minFont, formulaOverflow: deep.formulaOverflow, tableOverflow: deep.tableOverflow, captionClipped: stage.captionOverflow > 1, rawMath: deep.rawMath, katexErrors: deep.katexErrors });
      if (deep.expanded !== 'true' || deep.bodyOverflow > 1 || deep.pageOverflow > 0 || !deep.nativeModal || !deep.backgroundInert || deep.drawer.width <= 0 || deep.drawer.height <= 0 || deep.drawer.left < 0 || deep.drawer.top < 0 || deep.drawer.left + deep.drawer.width > deep.drawer.viewportWidth + 1 || deep.drawer.top + deep.drawer.height > deep.drawer.viewportHeight + 1 || !deep.focusInside || deep.offenders.length || deep.rawMath || deep.katexErrors || deep.formulaOverflow.some((value) => value > 1) || deep.tableOverflow.some((value) => value > 1)) fail(result, `deep ${JSON.stringify(deep)}`);
      if (stage.minFont < 10 || stage.captionOverflow > 1) fail(result, `drawer-open stage font/caption ${stage.minFont}/${stage.captionOverflow}`);
      for (const needle of lang === 'en' ? ['Step 20', 'finish_despite_cancellation', 'CancelledError', 'has_leases', 'groups.clear', 'test_mps_runner_wiring.py'] : ['第 20 步', 'finish_despite_cancellation', 'CancelledError', 'has_leases', 'groups.clear', 'test_mps_runner_wiring.py']) {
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
  const head = execSync('git rev-parse HEAD', { encoding: 'utf8' }).trim();
  const diff = execSync('git diff -- src/components/omni/ConfigToRuntime.svelte src/omni/numbers.ts src/deep/omni-01-config-to-runtime.en.md src/deep/omni-01-config-to-runtime.zh.md src/pages/omni/ch/01-config-to-runtime.mdx transcript/omni/01-config-to-runtime.md transcript/README.md', { encoding: 'utf8' });
  const worktree = {
    head,
    diffSha256: createHash('sha256').update(diff).digest('hex'),
    auditScriptSha256: createHash('sha256').update(readFileSync(new URL(import.meta.url))).digest('hex'),
  };
  writeFileSync(`${outDir}/report.json`, JSON.stringify({ results, failures, summary: {
    entries: results.length, stageStates, deepStates, mechanismTransitions, minFont, negativeControlDetected, negativeControls, worktree,
  } }, null, 2));
  browser.close();
}
console.log(`${results.length} entries, ${failures.length} failures`);
if (failures.length) process.exitCode = 1;
