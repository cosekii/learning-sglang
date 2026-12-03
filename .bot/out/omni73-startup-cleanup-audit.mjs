// Lane k1: Omni-73 failed-start cleanup, startup regression and request-route matrix.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE ?? 'http://localhost:4712/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/omni/ch/01-config-to-runtime/`;
const outDir = process.env.OUT ?? new URL('./omni73-startup-cleanup-audit/', import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });
const finalFor = (step) => ({ 4: 6, 5: 7, 6: 9 })[step];
const targets = (process.env.TARGETS ?? '4,5,6').split(',').map(Number);
const cleanupKeys = ['children', 'channels', 'groups', 'completion', 'coordinator', 'directory'];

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
    aria: svg.getAttribute('aria-label'),
    text: texts.map((el) => el.textContent.replace(/\s+/g, ' ').trim()),
    startup: [...svg.querySelectorAll('[data-startup-panel]')].map((panel) => ({
      panel: panel.getAttribute('data-startup-panel'),
      route: panel.getAttribute('data-request-route'),
      events: Object.fromEntries([...panel.querySelectorAll('[data-startup-event]')].map((event) => [event.getAttribute('data-startup-event'), event.getAttribute('data-state')])),
      paint: Object.fromEntries([...panel.querySelectorAll('[data-startup-event]')].map((event) => [event.getAttribute('data-startup-event'), event.querySelector('rect')?.getAttribute('fill')])),
    })),
    cleanupRows: [...svg.querySelectorAll('[data-cleanup-row]')].map((row) => ({
      key: row.getAttribute('data-cleanup-row'),
      state: row.getAttribute('data-state'),
      fill: row.querySelector('rect')?.getAttribute('fill'),
      stroke: row.querySelector('rect')?.getAttribute('stroke'),
      text: row.textContent.replace(/\s+/g, ' ').trim(),
    })),
    cleanupResult: (() => {
      const result = svg.querySelector('[data-cleanup-result]');
      return result ? { state: result.getAttribute('data-state'), text: result.textContent.replace(/\s+/g, ' ').trim() } : null;
    })(),
    legendSwatches: [...svg.querySelectorAll('[data-legend-swatch]')].map((el) => el.getAttribute('data-legend-swatch')),
    cleanupLegends: [...svg.querySelectorAll('[data-cleanup-legend]')].map((el) => el.getAttribute('data-cleanup-legend')),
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
let cleanupTransitions = 0;
let negativeControlDetected = false;
const fail = (entry, message) => { entry.failures.push(message); failures.push(`${entry.id}: ${message}`); console.error(`${entry.id}: ${message}`); };
const has = (s, needle) => s.text.some((line) => line.includes(needle));
const expectStartup = (entry, s, panelName, states, route) => {
  const panel = s.startup.find((candidate) => candidate.panel === panelName);
  if (!panel) { fail(entry, `missing ${panelName} startup panel`); return; }
  for (const [event, expected] of Object.entries(states)) {
    if (panel.events[event] !== expected) fail(entry, `${panelName}.${event}=${panel.events[event]} expected ${expected}`);
    const expectedPaint = { done: 'var(--accent-soft)', current: 'var(--gen-soft)', failed: 'var(--eos-soft)', pending: 'var(--bg)' }[expected];
    if (panel.paint[event] !== expectedPaint) fail(entry, `${panelName}.${event} paint=${panel.paint[event]} expected ${expectedPaint}`);
  }
  if (panel.route !== route) fail(entry, `${panelName} route=${panel.route} expected ${route}`);
};
const checkCleanup = (entry, s, requested, lang) => {
  if (!s.aria?.includes('failed start')) fail(entry, `stale aria ${s.aria}`);
  const requiredDefinitions = lang === 'zh'
    ? ['清理 =', '控制通道 =', 'completion task =', '运行目录 =']
    : ['cleanup =', 'channels =', 'completion task =', 'runtime directory ='];
  for (const needle of requiredDefinitions) if (!has(s, needle)) fail(entry, `missing cleanup definition ${needle}`);
  if (s.cleanupRows.length !== cleanupKeys.length) fail(entry, `cleanup row count ${s.cleanupRows.length}`);
  cleanupKeys.forEach((key, index) => {
    const row = s.cleanupRows.find((candidate) => candidate.key === key);
    if (!row) { fail(entry, `missing cleanup row ${key}`); return; }
    const expected = index < requested ? 'done' : 'held';
    if (row.state !== expected) fail(entry, `${key}=${row.state}, expected ${expected} at phase ${requested}`);
    const fill = expected === 'done' ? 'var(--accent-soft)' : 'var(--bg)';
    const stroke = expected === 'done' ? 'var(--accent)' : 'var(--faint)';
    if (row.fill !== fill || row.stroke !== stroke) fail(entry, `${key} paint does not match ${expected}`);
  });
  const expectedResult = requested === 7 ? 'done' : 'held';
  if (s.cleanupResult?.state !== expectedResult) fail(entry, `original error state ${s.cleanupResult?.state}, expected ${expectedResult}`);
  const finalText = lang === 'zh' ? '调用 start() 的程序' : 'the code that called start()';
  const heldText = lang === 'zh' ? 'start() 仍在处理' : 'start() is still handling it';
  if (s.cleanupLegends.includes('changed') !== (requested >= 1)) fail(entry, `changed legend is wrong at phase ${requested}`);
  if (s.cleanupLegends.includes('held') !== (requested < 7)) fail(entry, `held legend is wrong at phase ${requested}`);
  if (requested < 7 && has(s, finalText)) fail(entry, 'original error escaped before cleanup finished');
  if (requested === 7 && !has(s, finalText)) fail(entry, 'original error was not rethrown after cleanup');
  if (requested < 7 && !has(s, heldText)) fail(entry, 'original error is not visibly held during cleanup');
  if (requested === 0) {
    for (const needle of lang === 'zh' ? ['5 个存活', '列出 6 个'] : ['5 alive', '6 listed']) if (!has(s, needle)) fail(entry, `missing initial count ${needle}`);
  }
  if (requested === 1 && !has(s, lang === 'zh' ? '0 个存活' : '0 alive')) fail(entry, 'children were not reaped in phase 1');
  if (requested === 6 && !has(s, 'close()')) fail(entry, 'runtime-directory close did not precede rethrow');
  if (!has(s, 'started = false') || !has(s, lang === 'zh' ? '请求路线：阻止' : 'request route: BLOCKED')) fail(entry, 'failed route opened');
};
const checkState = (entry, s, requested, lang) => {
  const target = entry.step;
  if (s.step !== target || s.final !== finalFor(target) || !s.counter?.startsWith(`0${target}`)) fail(entry, `wrong identity ${s.step}/${s.final}/${s.counter}`);
  if (s.phase !== requested) fail(entry, `sampled phase ${s.phase} != ${requested}`);
  if (s.minFont < 10) fail(entry, `font ${s.minFont}`);
  if (s.outOfSvg.length) fail(entry, `SVG overflow ${s.outOfSvg.join('|')}`);
  if (s.overlaps.length) fail(entry, `text overlap ${s.overlaps.slice(0, 4).join('|')}`);
  if (s.pageOverflow > 0) fail(entry, `page overflow ${s.pageOverflow}`);
  if (target === 4) {
    if (!s.aria?.includes('successful start')) fail(entry, `stale aria ${s.aria}`);
    if (!has(s, lang === 'zh' ? 'ready = 启动完成' : 'ready = finished starting')) fail(entry, 'ready definition missing');
    const objectStates = new Set(s.startup.flatMap((panel) => Object.values(panel.events)));
    for (const kind of ['done', 'current', 'failed', 'pending']) {
      const hasObject = objectStates.has(kind), hasSwatch = s.legendSwatches.includes(kind);
      if (hasObject !== hasSwatch) fail(entry, `swatch ${kind}=${hasSwatch} but object=${hasObject}`);
    }
    const successStates = {
      0: { spawn: 'pending', wait_wave_ready: 'pending', register_stage: 'pending', started: 'pending' },
      1: { spawn: 'done', wait_wave_ready: 'current', register_stage: 'pending', started: 'pending' },
      2: { spawn: 'done', wait_wave_ready: 'done', register_stage: 'pending', started: 'pending' },
      3: { spawn: 'done', wait_wave_ready: 'done', register_stage: 'done', started: 'pending' },
      4: { spawn: 'done', wait_wave_ready: 'done', register_stage: 'done', started: 'done' },
      5: { spawn: 'done', wait_wave_ready: 'done', register_stage: 'done', started: 'done' },
      6: { spawn: 'done', wait_wave_ready: 'done', register_stage: 'done', started: 'done' },
    }[requested];
    expectStartup(entry, s, 'success', successStates, requested >= 4 ? 'open' : 'closed');
    if (requested < 5 && s.startup.some((panel) => panel.panel === 'failure')) fail(entry, 'failure panel appeared before its separate run');
    if (requested === 5) expectStartup(entry, s, 'failure', { spawn: 'done', wait_wave_ready: 'current', register_stage: 'pending', started: 'pending' }, 'closed');
    if (requested === 6) expectStartup(entry, s, 'failure', { spawn: 'done', wait_wave_ready: 'failed', register_stage: 'pending', started: 'failed' }, 'blocked');
  } else if (target === 5) {
    checkCleanup(entry, s, requested, lang);
  } else {
    if (!s.aria?.includes('hand-offs')) fail(entry, `stale aria ${s.aria}`);
    if (requested === finalFor(target)) {
      const required = lang === 'zh' ? ['started = true', '主图交接形成 = 8 / 8', '主图 8 条 + 下列 3 条 = 11 次交接'] : ['started = true', 'request route = 8 / 8', '8 shown + 3 below = 11 hand-offs'];
      for (const needle of required) if (!has(s, needle)) fail(entry, `missing route contract ${needle}`);
    }
  }
};

try {
  if (!process.env.DEEP_ONLY) for (const target of targets) for (const combo of [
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
        await page.goto(`${chapter}?step=${target - 1}`);
        await sleep(500);
        await page.press('ArrowRight');
      }
      if (!(await waitIdentity(page, target))) throw new Error('entry identity timeout');
      const phases = entryKind === 'direct' ? Array.from({ length: finalFor(target) + 1 }, (_, i) => i) : [0, finalFor(target)];
      for (const phase of phases) {
        if (!(await waitPhase(page, target, phase))) { fail(result, `phase ${phase} timeout`); continue; }
        await sleep(250);
        const s = await state(page);
        result.states.push(s);
        checkState(result, s, phase, combo.lang);
        if (entryKind === 'direct' && phase > 0) {
          const previous = result.states[result.states.length - 2];
          if (target === 5) {
            const changedRows = cleanupKeys.filter((key) => previous.cleanupRows.find((row) => row.key === key)?.state !== s.cleanupRows.find((row) => row.key === key)?.state);
            const expectedRows = phase <= 6 ? [cleanupKeys[phase - 1]] : [];
            if (JSON.stringify(changedRows) !== JSON.stringify(expectedRows)) fail(result, `phase ${phase} changed ${changedRows.join(',')} instead of ${expectedRows.join(',')}`);
            const resultChanged = previous.cleanupResult?.state !== s.cleanupResult?.state;
            if (resultChanged !== (phase === 7)) fail(result, `phase ${phase} original-error transition is wrong`);
            if (JSON.stringify(changedRows) === JSON.stringify(expectedRows) && resultChanged === (phase === 7)) cleanupTransitions++;
          }
        }
        const wantedShot = target === 4 ? [0, 4, 6].includes(phase) : target === 5 ? [0, 1, 3, 6, 7].includes(phase) : phase === finalFor(target);
        if (wantedShot && (entryKind === 'direct' || phase === finalFor(target))) writeFileSync(`${outDir}/${result.id}-p${phase}.png`, await page.screenshot());
      }
      if (new Set(result.states.map((s) => s.signature)).size !== result.states.length) fail(result, 'duplicate mechanism state');
    } catch (error) { fail(result, error.message); }
    await page.close();
    console.log(`${result.id}: ${result.states.length} states, ${result.failures.length} failures`);
  }

  const cleanupEntry = results.find((result) => result.id === 's5-en-desktop-direct');
  const cleanPhaseZero = cleanupEntry?.states.find((s) => s.phase === 0);
  if (cleanPhaseZero) {
    const tampered = structuredClone(cleanPhaseZero);
    tampered.cleanupResult.state = 'done';
    const probe = { id: 'negative-control', step: 5, states: [], failures: [] };
    const failureCount = failures.length;
    checkCleanup(probe, tampered, 0, 'en');
    negativeControlDetected = probe.failures.some((message) => message.includes('original error state'));
    failures.splice(failureCount);
    if (!negativeControlDetected) fail(probe, 'negative control was not detected');
  }

  for (const target of targets) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
    const result = { id: `s${target}-deep-${lang}-${width}`, step: target, states: [], failures: [] };
    results.push(result);
    try {
      await page.goto(`${chapter}?step=${target}`);
      if (!(await waitIdentity(page, target))) throw new Error('deep identity timeout');
      await setLang(page, lang);
      if (!(await waitPhase(page, target, finalFor(target)))) throw new Error('deep final phase timeout');
      await sleep(250);
      await page.evaluate(`document.querySelector('button.deep')?.click()`);
      await sleep(400);
      const deep = await page.evaluate(`(() => {
        const body = document.querySelector('.deep-body'), button = document.querySelector('button.deep');
        const bodyRight = body ? body.getBoundingClientRect().right - (parseFloat(getComputedStyle(body).paddingRight) || 0) : 0;
        const offenders = body ? [...body.querySelectorAll('*')].filter((el) => {
          const r = el.getBoundingClientRect();
          const style = getComputedStyle(el);
          return style.display !== 'none' && style.visibility !== 'hidden' && r.width > 0 && r.right > bodyRight + 1;
        }).map((el) => ({ tag: el.tagName, text: el.textContent.trim().slice(0, 100) })).slice(0, 8) : [];
        const caption = document.querySelector('.caption'), captionText = caption?.querySelector('span');
        return { expanded: button?.getAttribute('aria-expanded'), bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
          pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
          focusInside: !!document.querySelector('#deep-panel')?.contains(document.activeElement), offenders,
          captionClipped: caption && captionText ? captionText.getBoundingClientRect().height > caption.clientHeight + 1 : true,
          rawMath: body?.innerText.includes('$$') || false, katexErrors: document.querySelectorAll('.katex-error').length,
          text: body?.innerText ?? '' };
      })()`);
      const openStage = await state(page);
      result.states.push({ expanded: deep.expanded, bodyOverflow: deep.bodyOverflow, pageOverflow: deep.pageOverflow, focusInside: deep.focusInside, offenders: deep.offenders, minFont: openStage.minFont });
      if (deep.expanded !== 'true' || deep.bodyOverflow > 0 || deep.pageOverflow > 0 || !deep.focusInside || deep.captionClipped || deep.rawMath || deep.katexErrors || deep.offenders.length) fail(result, `deep ${JSON.stringify(deep)}`);
      checkState(result, openStage, finalFor(target), lang);
      const required = target === 4
        ? ['spawn', 'wait_wave_ready', 'register_stage', 'started = true', 'RuntimeError', 'mp_runner.py:792-828', 'mp_runner.py:879-916']
        : target === 5
          ? ['cleanup_on_failure', 'mp_runner.py:841-862', 'mp_runner.py:1120-1155', 'test_cancelling_startup_without_mps_still_reaps_the_children', 'test_ipc.py:1525-1549']
          : ['started = true'];
      for (const needle of required) if (!deep.text.includes(needle)) fail(result, `deep missing ${needle}`);
      if (target === 6) {
        const compact = deep.text.replace(/\s+/g, '');
        for (const needle of ['8+3=11', '10+1=11']) if (!compact.includes(needle)) fail(result, `deep missing ${needle}`);
      }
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
  writeFileSync(`${outDir}/report.json`, JSON.stringify({ results, failures, negativeControlDetected, summary: {
    entries: results.length,
    stageStates: results.filter((result) => !result.id.includes('deep')).reduce((sum, result) => sum + result.states.length, 0),
    deepStates: results.filter((result) => result.id.includes('deep')).reduce((sum, result) => sum + result.states.length, 0),
    cleanupTransitions,
    negativeControlDetected,
    minFont: Math.min(...states.filter((s) => Number.isFinite(s.minFont)).map((s) => s.minFont)),
  } }, null, 2));
  browser.close();
}
console.log(`${results.length} entries, ${failures.length} failures`);
if (failures.length) process.exitCode = 1;
