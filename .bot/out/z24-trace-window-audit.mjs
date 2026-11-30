// Verify Z24's same-window trace comparison across phases, languages, viewports, entries, and deep dives.
// Run: BASE=http://localhost:4362/learning-sglang node .bot/out/z24-trace-window-audit.mjs
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4362/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/z24-trace-window-audit';
const states = [];
const deepStates = [];
const steadyStates = [];
const failures = [];
mkdirSync(out, { recursive: true });
const hash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const check = (condition, message) => { if (!condition) failures.push(message); };

const inspect = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!root || !svg) return { missing: true };
  const opacity = (el) => {
    let value = 1;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return 0;
      value *= Number(style.opacity);
    }
    return value;
  };
  const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && opacity(el) >= 0.90 && !el.closest('[aria-hidden="true"]'));
  const shapes = [...svg.querySelectorAll('rect,line,path')].filter((el) => !el.closest('defs,marker,[aria-hidden="true"]') && opacity(el) >= 0.90);
  const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
  const sizes = texts.map((el) => {
    const ctm = el.getScreenCTM();
    return { text: el.textContent.trim().replace(/\\s+/g, ' '), size: ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0 };
  });
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i].rect, b = boxes[j].rect;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) {
      overlaps.push([boxes[i].el.textContent.trim(), boxes[j].el.textContent.trim()]);
    }
  }
  const svgRect = svg.getBoundingClientRect();
  const overflow = boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1).map(({ el, rect }) => ({
    text: el.textContent.trim(), by: Math.max(svgRect.left - rect.left, rect.right - svgRect.right),
  }));
  const cardOverflow = boxes.filter(({ el, rect }) => {
    const group = el.closest('[data-card]');
    const cardRect = group?.querySelector(':scope > rect')?.getBoundingClientRect();
    if (!cardRect) return false;
    return rect.left < cardRect.left - 1 || rect.right > cardRect.right + 1 || rect.top < cardRect.top - 1 || rect.bottom > cardRect.bottom + 1;
  }).map(({ el }) => el.textContent.trim());
  const caption = document.querySelector('.caption');
  const captionSpan = caption?.querySelector('span');
  const lineHeight = caption ? parseFloat(getComputedStyle(caption).lineHeight) : 0;
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    deepExpanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
    visibleTexts: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
    runCardTexts: [svg.querySelector('[data-card="0"]'), svg.querySelector('[data-card="1"]')].map((el) => el?.textContent.replace(/\\s+/g, ' ').trim() || ''),
    traceFields: [...svg.querySelectorAll('[data-trace]')].filter((el) => opacity(el) >= 0.05).map((el) => el.getAttribute('data-trace')),
    loopBadge: texts.some((el) => /^(loops|循环)/.test(el.textContent.trim())),
    mechanism: { texts: texts.map((el) => el.textContent.trim()), shapes: shapes.map((el) => el.outerHTML) },
    minFont: sizes.length ? Math.min(...sizes.map((item) => item.size)) : 0,
    minFontText: sizes.sort((a, b) => a.size - b.size)[0]?.text || '',
    overlaps, overflow, cardOverflow,
    captionLines: captionSpan && lineHeight ? Math.round(captionSpan.getBoundingClientRect().height / lineHeight) : 0,
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  };
})()`;

async function openStep(page, lang, entry) {
  const step = entry === 'direct' ? 8 : 7;
  const url = `${base}/ml-sys/ch/14-profile-rl-systems/?step=${step}`;
  await page.goto(url);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  await page.goto(url);
  const expectedCounter = entry === 'direct' ? '08 / 08' : '07 / 08';
  let hydrated = false;
  for (let i = 0; i < 250; i++) {
    const identity = await page.evaluate(`({
      step: Number(document.querySelector('.viz')?.getAttribute('data-animation-step')) + 1,
      counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    })`);
    if (identity.step === step && identity.counter === expectedCounter) { hydrated = true; break; }
    await sleep(40);
  }
  check(hydrated, `openStep ${step} ${lang} ${entry}: step identity did not hydrate`);
  if (!hydrated) return;
  if (entry === 'previous') {
    await page.press('ArrowRight');
    await sleep(100);
  }
}

function checkWindow(combo, phase, state, name) {
  const has = (text) => state.visibleTexts.includes(text);
  const zh = combo.lang === 'zh';
  check(has(zh ? '第 1 次运行 · 窗口' : 'RUN 1 · WINDOW'), `${name}: run 1 window missing`);
  check(has(zh ? '第 2 次运行 · 窗口' : 'RUN 2 · WINDOW') === (phase >= 1), `${name}: run 2 window appears in the wrong phase`);
  check(has(zh ? '对照' : 'COMPARE') === (phase >= 2), `${name}: comparison card appears in the wrong phase`);
  check(has('config: cap 1000 → 600') === (phase >= 2), `${name}: controlled cap appears in the wrong phase`);
  check(state.traceFields.includes('match') === (phase >= 3), `${name}: matching-window check appears in the wrong phase`);
  check(state.traceFields.includes('event') === (phase >= 4), `${name}: event/code check appears in the wrong phase`);
  check(state.traceFields.includes('final') === (phase >= 5), `${name}: profiler-off check appears in the wrong phase`);
  check(!state.loopBadge, `${name}: held reveal must not carry a loops badge`);
  if (phase === 5) {
    check(has(zh ? '请求、worker、step、turn ✓' : 'request, worker, step, turn ✓'), `${name}: explicit matching fields missing`);
    check(state.runCardTexts.every((text) => !text.includes('cap')), `${name}: cap leaked into a run window card`);
    check(state.visibleTexts.some((text) => text.includes('async_generate')), `${name}: target event missing`);
    check(state.visibleTexts.some((text) => text.includes('sglang_rollout.py')), `${name}: code location missing`);
    const missing = combo.width === 390 ? (zh ? '没有文件和逐次结果' : 'no trace files or run results') : (zh ? '没有真实 trace 文件和逐次结果' : 'missing: actual trace files and per-run results');
    check(state.visibleTexts.some((text) => text.includes(missing)), `${name}: no-speed-claim boundary missing`);
    const seam = combo.width === 390 ? (zh ? '下一章：reserved 为什么还涨？' : 'Next chapter: why does reserved keep growing?') : (zh ? '下一章：请求都结束了，reserved 为什么还一直涨？' : 'Next chapter: requests finish, so why does reserved memory keep growing?');
    check(state.visibleTexts.some((text) => text.includes(seam)), `${name}: chapter seam missing`);
  }
}

async function capture(page, combo, phase) {
  const name = `s8-${combo.lang}-${combo.width}-${combo.entry}-p${phase}`;
  let state;
  for (let i = 0; i < 200; i++) {
    state = await page.evaluate(inspect);
    const markerReady = phase === 0 || (phase === 1 ? state.visibleTexts?.includes(combo.lang === 'zh' ? '第 2 次运行 · 窗口' : 'RUN 2 · WINDOW') : phase === 2 ? state.visibleTexts?.includes(combo.lang === 'zh' ? '对照' : 'COMPARE') : phase === 3 ? state.traceFields?.includes('match') : phase === 4 ? state.traceFields?.includes('event') : state.traceFields?.includes('final'));
    if (state.step === 8 && state.phase === phase && state.counter === '08 / 08' && markerReady) break;
    await sleep(40);
  }
  check(!state.missing, `${name}: viz missing`);
  if (state.missing) return null;
  check(state.step === 8 && state.phase === phase && state.finalPhase === 5 && state.counter === '08 / 08', `${name}: bad identity`);
  check(state.deepExpanded === 'false', `${name}: deep drawer covered the stage`);
  check(state.minFont >= 10, `${name}: minimum font ${state.minFont} on ${state.minFontText}`);
  check(state.captionLines <= 3, `${name}: caption has ${state.captionLines} lines`);
  check(!state.overlaps.length && !state.overflow.length && !state.cardOverflow.length && !state.pageOverflow, `${name}: geometry failed ${JSON.stringify({ overlaps: state.overlaps, overflow: state.overflow, cardOverflow: state.cardOverflow, pageOverflow: state.pageOverflow })}`);
  checkWindow(combo, phase, state, name);
  const signature = hash(state.mechanism);
  const png = await page.screenshot();
  writeFileSync(join(out, `${name}.png`), png);
  const record = { name, lang: combo.lang, width: combo.width, entry: combo.entry, phase, signature, ...state, mechanism: undefined, pngMd5: createHash('md5').update(png).digest('hex') };
  states.push(record);
  return record;
}

async function captureDeep(page, lang, width) {
  await openStep(page, lang, 'direct');
  for (let i = 0; i < 200; i++) {
    const current = await page.evaluate(`document.querySelector('.viz')?.getAttribute('data-animation-phase')`);
    if (current === '5') break;
    await sleep(40);
  }
  await page.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b?.getAttribute('aria-expanded') !== 'true') b.click(); })()`);
  await sleep(450);
  const deep = await page.evaluate(`(() => {
    const body = document.querySelector('.deep-body');
    return {
      expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
      counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
      text: body?.textContent.replace(/\\s+/g, ' ').trim() || '',
      katexErrors: document.querySelectorAll('.deep-body .katex-error').length,
      rawMath: body?.textContent.includes('$$') || false,
      overflow: body ? body.scrollWidth - body.clientWidth : null,
      pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    };
  })()`);
  const stage = await page.evaluate(inspect);
  const name = `s8-${lang}-${width}-deep`;
  check(deep.expanded === 'true' && deep.counter === '08 / 08', `${name}: wrong open state`);
  check(stage.minFont >= 10, `${name}: drawer-open stage font ${stage.minFont} on ${stage.minFontText}`);
  check(stage.captionLines <= 3, `${name}: drawer-open caption has ${stage.captionLines} lines`);
  check(deep.text && !deep.katexErrors && !deep.rawMath && deep.overflow <= 1 && !deep.pageOverflow, `${name}: rendering failed ${JSON.stringify({ ...deep, text: undefined })}`);
  check(deep.text.includes('sglang_rollout.py') && deep.text.includes('Dynamo'), `${name}: event producer or tracing boundary missing`);
  check(deep.text.includes(lang === 'en' ? 'RUN 1 uses cap 1,000; RUN 2 uses cap 600.' : '第 1 次运行对应 cap 1,000，第 2 次运行对应 cap 600。'), `${name}: run-to-cap binding missing`);
  check(deep.text.includes(lang === 'en' ? 'not all drawn' : '未全部画出'), `${name}: off-stage tool map is not marked`);
  check(deep.text.includes(lang === 'en' ? 'no per-run results' : '没有前后 trace 文件和逐次结果'), `${name}: missing-evidence boundary missing`);
  const png = await page.screenshot();
  writeFileSync(join(out, `${name}.png`), png);
  const focusInitial = await page.evaluate(`(() => {
    const panel = document.querySelector('dialog#deep-panel');
    return { modal: panel?.matches(':modal') || false, inside: !!panel?.contains(document.activeElement), active: document.activeElement?.className || document.activeElement?.tagName };
  })()`);
  const tabs = [];
  for (let i = 0; i < 8; i++) {
    await page.press('Tab');
    tabs.push(await page.evaluate(`(() => {
      const panel = document.querySelector('dialog#deep-panel');
      return { inside: !!panel?.contains(document.activeElement), active: document.activeElement?.className || document.activeElement?.tagName };
    })()`));
  }
  await page.press('Escape');
  let closed;
  for (let i = 0; i < 40; i++) {
    closed = await page.evaluate(`(() => ({
      expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
      focusReturned: document.activeElement === document.querySelector('button.deep'),
      active: document.activeElement?.className || document.activeElement?.tagName,
    }))()`);
    if (closed.expanded === 'false' && closed.focusReturned) break;
    await sleep(50);
  }
  check(focusInitial.modal && focusInitial.inside && tabs.every((tab) => tab.inside), `${name}: modal focus containment failed ${JSON.stringify({ focusInitial, tabs })}`);
  check(closed.expanded === 'false' && closed.focusReturned, `${name}: Escape or focus return failed ${JSON.stringify(closed)}`);
  deepStates.push({ name, lang, width, ...deep, text: undefined, stageMinFont: stage.minFont, stageMinFontText: stage.minFontText, focusInitial, tabs, closed, pngMd5: createHash('md5').update(png).digest('hex') });
}

async function captureSteady(page, step) {
  const url = `${base}/ml-sys/ch/14-profile-rl-systems/?step=${step}`;
  await page.goto(url);
  await page.evaluate(`localStorage.setItem('lang', 'en'); localStorage.setItem('deep', '0')`);
  await page.goto(url);
  const expectedFinal = step === 7 ? 4 : 5;
  const expectedCounter = step === 7 ? '07 / 08' : '08 / 08';
  let before;
  for (let i = 0; i < 250; i++) {
    before = await page.evaluate(inspect);
    if (before.step === step && before.phase === expectedFinal && before.counter === expectedCounter) break;
    await sleep(40);
  }
  const samples = [];
  for (let i = 1; i <= 56; i++) {
    await sleep(250);
    const current = await page.evaluate(inspect);
    samples.push({ elapsedMs: i * 250, step: current.step, phase: current.phase, counter: current.counter, loopBadge: current.loopBadge });
  }
  const after = await page.evaluate(inspect);
  const name = `s${step}-steady-after-14000ms`;
  const firstBad = samples.find((sample) => sample.step !== step || sample.phase !== expectedFinal || sample.counter !== expectedCounter || sample.loopBadge);
  check(before.step === step && before.phase === expectedFinal && before.counter === expectedCounter, `${name}: never reached final phase`);
  check(!firstBad, `${name}: silent loop restarted at ${JSON.stringify(firstBad)}`);
  const png = await page.screenshot();
  writeFileSync(join(out, `${name}.png`), png);
  steadyStates.push({ name, step, expectedFinal, waitedMs: 14000, sampleEveryMs: 250, before: { phase: before.phase, counter: before.counter }, samples, after: { phase: after.phase, counter: after.counter }, loopBadge: after.loopBadge, pngMd5: createHash('md5').update(png).digest('hex') });
}

let browser;
try {
  browser = await launch({ width: 1440, height: 900 });
  for (const combo of [{ lang: 'en', width: 1440 }, { lang: 'zh', width: 1440 }, { lang: 'zh', width: 390 }]) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab({ width: combo.width, height: combo.width === 390 ? 1400 : 900, mobile: combo.width === 390 });
      await openStep(page, combo.lang, entry);
      let previous = null;
      for (let phase = 0; phase < 6; phase++) {
        const record = await capture(page, { ...combo, entry }, phase);
        if (record && previous) check(record.signature !== previous.signature, `${record.name}: mechanism did not change`);
        if (record) previous = record;
      }
      await page.close();
    }
  }
  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 1400, mobile: width !== 1440 });
    await captureDeep(page, lang, width);
    await page.close();
  }
  for (const step of [7, 8]) {
    const page = await browser.tab({ width: 1440, height: 900 });
    await captureSteady(page, step);
    await page.close();
  }
} finally {
  browser?.close();
}

for (const direct of states.filter((state) => state.entry === 'direct' && state.phase === 5)) {
  const previous = states.find((state) => state.entry === 'previous' && state.phase === 5 && state.lang === direct.lang && state.width === direct.width);
  check(previous && JSON.stringify(previous.visibleTexts) === JSON.stringify(direct.visibleTexts), `${direct.name}: direct and previous final text differ`);
}
const transitions = states.filter((state) => state.phase > 0);
const changedTransitions = transitions.filter((state) => {
  const previous = states[states.indexOf(state) - 1];
  return previous && previous.lang === state.lang && previous.width === state.width && previous.entry === state.entry && previous.signature !== state.signature;
}).length;
const summary = {
  states: states.length,
  expectedStates: 36,
  transitions: transitions.length,
  changedTransitions,
  deepStates: deepStates.length,
  focusStates: deepStates.filter((state) => state.focusInitial?.modal && state.focusInitial?.inside && state.tabs?.every((tab) => tab.inside) && state.closed?.focusReturned).length,
  steadyStates: steadyStates.length,
  uniquePngHashes: new Set([...states, ...deepStates, ...steadyStates].map((state) => state.pngMd5)).size,
  minFont: states.length ? Math.min(...states.map((state) => state.minFont)) : 0,
  deepStageMinFont: deepStates.length ? Math.min(...deepStates.map((state) => state.stageMinFont)) : 0,
  overlaps: states.reduce((sum, state) => sum + state.overlaps.length, 0),
  overflow: states.reduce((sum, state) => sum + state.overflow.length, 0),
  cardOverflow: states.reduce((sum, state) => sum + state.cardOverflow.length, 0),
  failures,
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ base, summary, states, deepStates, steadyStates }, null, 2) + '\n');
console.log(JSON.stringify({ summary, report: join(out, 'report.json') }, null, 2));
if (failures.length || states.length !== 36 || changedTransitions !== 30 || deepStates.length !== 8 || summary.focusStates !== 8 || steadyStates.length !== 2) process.exit(1);
