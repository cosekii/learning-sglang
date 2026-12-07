// Lane k1: weight-sharing ready-group failure, phase matrix, drawer checks and negative control.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE ?? 'http://localhost:4796/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/omni/ch/01-config-to-runtime/`;
const outDir = process.env.OUT ?? new URL('./omni73-shared-ready-failure-audit/', import.meta.url).pathname;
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
  const group = (name) => {
    const el = svg.querySelector(`[data-shared-ready-group="${name}"]`);
    const waitState = el?.querySelector('[data-shared-ready-wait-state]')?.getAttribute('data-shared-ready-wait-state');
    return {
      state: el?.getAttribute('data-state'), waitState,
      dash: el?.querySelector('[data-shared-ready-wait-state]')?.getAttribute('stroke-dasharray'),
      wave: el?.getAttribute('data-wave'),
      process: el?.querySelector('[data-shared-ready-process]')?.textContent.trim(),
      status: el?.querySelector('[data-shared-ready-status]')?.textContent.trim(),
      text: el?.textContent.replace(/\s+/g, ' ').trim(),
      matchingSwatch: !!el?.querySelector(`[data-legend-swatch="${waitState}"]`),
    };
  };
  const mechanism = {
    r0: group('gen@r0'), r1: group('gen@r1'),
    readyCount: svg.querySelector('[data-shared-ready-count]')?.textContent.replace(/\s+/g, ' ').trim(),
    registration: svg.querySelector('[data-shared-ready-registration]')?.getAttribute('data-state'),
    started: svg.querySelector('[data-shared-ready-started]')?.getAttribute('data-state'),
    route: svg.querySelector('[data-shared-ready-started]')?.getAttribute('data-request-route'),
  };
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
    text: texts.map((el) => el.textContent.replace(/\s+/g, ' ').trim()), mechanism, blackVariables,
    signature: JSON.stringify(mechanism),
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
const waitIdentity = (page) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '15' && document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim() === '16 / 35'`);
const waitPhase = (page, phase) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '15' && document.querySelector('[data-animation-phase]')?.getAttribute('data-animation-phase') === '${phase}'`);
const setLang = (page, lang) => page.evaluate(`document.documentElement.dataset.lang = '${lang}'; localStorage.setItem('lang', '${lang}'); window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }))`);

function mechanismErrors(s, phase) {
  const m = s.mechanism, errors = [];
  const expectedR0State = phase >= 3 ? 'failed' : phase >= 1 ? 'done' : 'current';
  const expectedR1State = phase <= 1 ? 'pending' : 'current';
  const expectedR1Wait = phase >= 5 ? 'cancelled' : phase >= 4 ? 'failed' : phase <= 1 ? 'pending' : 'current';
  if (m.r0.state !== expectedR0State || m.r0.waitState !== expectedR0State) errors.push(`r0 states ${m.r0.state}/${m.r0.waitState}, expected ${expectedR0State} at ${phase}`);
  if (m.r1.state !== expectedR1State) errors.push(`r1 state ${m.r1.state}, expected ${expectedR1State} at ${phase}`);
  if (m.r1.waitState !== expectedR1Wait) errors.push(`r1 wait ${m.r1.waitState}, expected ${expectedR1Wait} at ${phase}`);
  if (phase === 5 && m.r1.dash !== '3 2') errors.push(`cancelled wait is not dashed: ${m.r1.dash}`);
  if (m.r0.wave !== '1' || m.r1.wave !== '2') errors.push(`wave identities ${m.r0.wave}/${m.r1.wave}`);
  const r0Status = phase >= 3 ? 'ready ✓ → exited' : phase >= 1 ? 'ready ✓ → ready_groups' : 'spawn → wait_wave_ready';
  const r1Status = phase >= 5 ? 'wait cancelled' : phase >= 4 ? 'wait_wave_ready(): ERROR' : phase >= 3 ? 'gen@r0.dead = true' : phase >= 2 ? 'spawn → wait_wave_ready' : 'spawn: not reached';
  if (m.r0.status !== r0Status) errors.push(`r0 status ${m.r0.status}, expected ${r0Status} at ${phase}`);
  if (m.r1.status !== r1Status) errors.push(`r1 status ${m.r1.status}, expected ${r1Status} at ${phase}`);
  if (!m.readyCount?.includes(phase === 0 ? '0 / 2' : '1 / 2')) errors.push(`ready count ${m.readyCount} at ${phase}`);
  if (m.registration !== 'unreached' || m.started !== 'unreached' || m.route !== 'closed') errors.push(`terminal state ${m.registration}/${m.started}/${m.route}`);
  if (!m.r0.matchingSwatch || !m.r1.matchingSwatch) errors.push(`missing status swatch at ${phase}`);
  if (phase === 1 && !m.r0.text.includes('kept for later waves') && !m.r0.text.includes('后续批次继续检查')) errors.push('cross-wave ready-list explanation missing');
  if (phase === 2 && m.r0.status !== 'ready ✓ → ready_groups') errors.push('follower spawn changed the leader too early');
  if (phase === 3 && !m.r0.text.includes('still listed') && !m.r0.text.includes('仍在名单')) errors.push('dead leader lost its list entry');
  if (phase >= 4 && !`${m.r0.text} ${m.r1.text}`.includes('gen@r0 exited')) errors.push('source error missing');
  if (phase === 5 && !m.r1.text.includes('cancelled wait') && !m.r1.text.includes('已取消等待')) errors.push('cancelled state label missing');
  if (phase === 5 && !m.r1.text.includes('process keeps starting') && !m.r1.text.includes('进程继续启动')) errors.push('wait-cancellation scope missing');
  if (s.blackVariables.length) errors.push(`unresolved black variables ${s.blackVariables.join('|')}`);
  return errors;
}

const browser = await launch({});
const results = [], failures = [];
let negativeControlDetected = false;
const fail = (entry, message) => { entry.failures.push(message); failures.push(`${entry.id}: ${message}`); console.error(`${entry.id}: ${message}`); };

try {
  const combos = [
    { name: 'en-desktop', lang: 'en', vp: {} },
    { name: 'zh-desktop', lang: 'zh', vp: {} },
    { name: 'zh-360', lang: 'zh', vp: { width: 360, height: 844, mobile: true } },
    { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
    { name: 'zh-430', lang: 'zh', vp: { width: 430, height: 844, mobile: true } },
  ];
  if (process.env.DEEP_ONLY !== '1') for (const combo of (process.env.COMBOS ? combos.filter((combo) => process.env.COMBOS.split(',').includes(combo.name)) : combos)) for (const entryKind of ['direct', 'previous']) {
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
      for (let phase = 0; phase <= 5; phase++) {
        if (!(await waitPhase(page, phase))) { fail(result, `phase ${phase} timeout`); continue; }
        await sleep(350);
        const s = await state(page);
        result.states.push(s);
        if (s.step !== 16 || s.final !== 5 || s.phase !== phase || s.counter !== '16 / 35') fail(result, `wrong identity ${s.step}/${s.final}/${s.phase}/${s.counter}`);
        if (!s.aria?.includes('gen@r0') || !s.aria.includes('gen@r1') || (!s.aria.includes('weight sharing') && !s.aria.includes('共享权重'))) fail(result, `stale aria ${s.aria}`);
        if (s.minFont < 10) fail(result, `font ${s.minFont}`);
        if (s.outOfSvg.length) fail(result, `SVG overflow ${s.outOfSvg.join('|')}`);
        if (s.overlaps.length) fail(result, `text overlap ${s.overlaps.slice(0, 4).join('|')}`);
        if (s.pageOverflow > 0) fail(result, `page overflow ${s.pageOverflow}`);
        if (s.captionOverflow > 1) fail(result, `caption overflow ${s.captionOverflow}`);
        if (/^zh-\d/.test(combo.name) && s.controlsBottom > 844) fail(result, `controls below first screen ${s.controlsBottom}`);
        for (const message of mechanismErrors(s, phase)) fail(result, message);
        writeFileSync(`${outDir}/${result.id}-p${phase}.png`, await page.screenshot());
      }
      result.mechanismTransitions = result.states.slice(1).filter((s, index) => s.signature !== result.states[index].signature).length;
      if (result.mechanismTransitions !== 5) fail(result, `mechanism transitions ${result.mechanismTransitions}, expected 5`);
      if (combo.name === 'en-desktop' && entryKind === 'direct') {
        await page.evaluate(`document.querySelector('[data-shared-ready-count]').textContent = 'ready-list entries = 0 / 2'`);
        negativeControlDetected = mechanismErrors(await state(page), 5).some((message) => message.startsWith('ready count'));
        if (!negativeControlDetected) fail(result, 'negative control was not detected');
      }
    } catch (error) { fail(result, error.stack ?? error.message); }
    await page.close();
    console.log(`${result.id}: ${result.states.length} states, ${result.mechanismTransitions} transitions, ${result.failures.length} failures`);
  }

  if (process.env.STAGE_ONLY !== '1') for (const lang of (process.env.DEEP_LANGS?.split(',') ?? ['en', 'zh'])) for (const width of (process.env.DEEP_WIDTHS?.split(',').map(Number) ?? [1440, 360, 390, 430])) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
    const result = { id: `s16-deep-${lang}-${width}`, states: [], mechanismTransitions: 0, failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=16`);
      if (!(await waitIdentity(page))) throw new Error('deep identity timeout');
      await setLang(page, lang);
      if (!(await waitPhase(page, 5))) throw new Error('deep final phase timeout');
      await sleep(350);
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
          modal: document.querySelector('#deep-panel')?.matches(':modal'),
          focusInside: !!document.querySelector('#deep-panel')?.contains(document.activeElement), offenders,
          formulaOverflow: [...body.querySelectorAll('.katex-display')].map((el) => el.scrollWidth - el.clientWidth),
          tableOverflow: [...body.querySelectorAll('table')].map((el) => el.scrollWidth - el.clientWidth),
          rawMath: body.innerText.includes('$$'), katexErrors: body.querySelectorAll('.katex-error').length,
          text: body.innerText };
      })()`);
      const stage = await state(page);
      result.states.push({ expanded: deep.expanded, bodyOverflow: deep.bodyOverflow, pageOverflow: deep.pageOverflow, modal: deep.modal, focusInside: deep.focusInside, minFont: stage.minFont });
      if (deep.expanded !== 'true' || deep.bodyOverflow > 1 || deep.pageOverflow > 0 || !deep.modal || !deep.focusInside || deep.offenders.length || deep.rawMath || deep.katexErrors || deep.formulaOverflow.some((value) => value > 1) || deep.tableOverflow.some((value) => value > 1)) fail(result, `deep ${JSON.stringify(deep)}`);
      if (stage.minFont < 10 || stage.captionOverflow > 1 || stage.outOfSvg.length || stage.overlaps.length || stage.pageOverflow > 0) fail(result, `drawer-open stage ${JSON.stringify({ minFont: stage.minFont, captionOverflow: stage.captionOverflow, outOfSvg: stage.outOfSvg, overlaps: stage.overlaps, pageOverflow: stage.pageOverflow })}`);
      for (const needle of lang === 'en' ? ['Step 16', 'ready_groups', 'weight_share="on"', ':235-275'] : ['第 16 步', 'ready_groups', 'weight_share="on"', ':235-275']) {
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
