import { createHash } from 'node:crypto';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4997/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/ml255-request-audit';
const states = [];
const deepStates = [];
const failures = [];
let negativeControl = null;
const flow = [
  ['HTTP', 'accepted'],
  ['RANK 0', 'running'],
  ['TP WORKERS', 'running'],
  ['TP WORKERS', 'token'],
  ['RANK 0', 'token'],
  ['HTTP', 'delta'],
  ['CLIENT', 'done'],
];
rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const keepAlive = setInterval(() => {}, 1000);
let browser;

const check = (condition, message) => { if (!condition) failures.push(message); };
const hash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');
const url = (step) => `${base}/ml-sys/ch/05-distributed-serving/?step=${step}&deep=0`;
const collisionHelpers = `
  const collectLineTextCollisions = (svg, boxes, visibleLine) => {
    const collisions = [];
    const endpoint = (el, x, y) => {
      const point = svg.createSVGPoint();
      point.x = x; point.y = y;
      const ctm = el.getScreenCTM();
      return ctm ? point.matrixTransform(ctm) : null;
    };
    for (const el of svg.querySelectorAll('line')) {
      if (!visibleLine(el)) continue;
      const a = endpoint(el, Number(el.getAttribute('x1')), Number(el.getAttribute('y1')));
      const b = endpoint(el, Number(el.getAttribute('x2')), Number(el.getAttribute('y2')));
      if (!a || !b) continue;
      const vertical = Math.abs(a.x - b.x) <= 0.01;
      const horizontal = Math.abs(a.y - b.y) <= 0.01;
      if (!vertical && !horizontal) continue;
      for (const { el: text, rect } of boxes) {
        const overlapX = Math.max(Math.min(a.x, b.x), rect.left) < Math.min(Math.max(a.x, b.x), rect.right);
        const overlapY = Math.max(Math.min(a.y, b.y), rect.top) < Math.min(Math.max(a.y, b.y), rect.bottom);
        const hit = vertical
          ? a.x >= rect.left && a.x <= rect.right && overlapY
          : a.y >= rect.top && a.y <= rect.bottom && overlapX;
        if (hit) collisions.push({
          text: text.textContent.trim(),
          x1: el.getAttribute('x1'), y1: el.getAttribute('y1'),
          x2: el.getAttribute('x2'), y2: el.getAttribute('y2'),
          rect: { left: rect.left, right: rect.right, top: rect.top, bottom: rect.bottom },
        });
      }
    }
    return collisions;
  };
`;

async function open(page, lang, step = 8) {
  await page.preload(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0');`);
  await page.goto(url(step));
  await page.evaluate(`new Promise((resolve, reject) => {
    const deadline = Date.now() + 10000;
    const poll = () => {
      const root = document.querySelector('.viz');
      if (root?.querySelector('svg') && root.getAttribute('data-animation-step') === '${step - 1}' &&
          document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' ') === '${String(step).padStart(2, '0')} / 10') {
        resolve(true); return;
      }
      if (Date.now() > deadline) { reject(new Error('hydration wait timed out')); return; }
      setTimeout(poll, 25);
    };
    poll();
  })`);
  await sleep(150);
  const identity = await page.evaluate(`(() => ({
    hydrated: Boolean(document.querySelector('.viz svg')),
    step: document.querySelector('.viz')?.getAttribute('data-animation-step'),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
  }))()`);
  check(identity.hydrated && identity.counter === `${String(step).padStart(2, '0')} / 10`, `${lang} step ${step}: bad initial identity ${JSON.stringify(identity)}`);
}

async function waitPhase(page, phase, allowCurrent, expectedStep = 8) {
  await page.evaluate(`new Promise((resolve, reject) => {
    const root = () => document.querySelector('.viz');
    let departed = ${allowCurrent ? 'false' : 'true'};
    const deadline = Date.now() + 20000;
    const poll = () => {
      const current = Number(root()?.getAttribute('data-animation-phase'));
      const step = Number(root()?.getAttribute('data-animation-step'));
      if (current !== ${phase}) departed = true;
      if (step === ${expectedStep - 1} && current === ${phase} && (${allowCurrent} || departed)) { resolve(true); return; }
      if (Date.now() > deadline) { reject(new Error('phase wait timed out: ' + JSON.stringify({ expectedStep: ${expectedStep}, expectedPhase: ${phase}, step: root()?.getAttribute('data-animation-step'), phase: root()?.getAttribute('data-animation-phase'), counter: document.querySelector('.counter')?.textContent }))); return; }
      setTimeout(poll, 25);
    };
    poll();
  })`);
  await sleep(120);
}

async function capture(page, combo, phase, previous) {
  const { lang, width, entry } = combo;
  const state = await page.evaluate(`(() => {
    const root = document.querySelector('.viz');
    const svg = root.querySelector('svg');
    const opacity = (el) => {
      let value = 1;
      for (let node = el; node && node !== svg; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.display === 'none' || style.visibility === 'hidden') return 0;
        value *= Number(style.opacity);
      }
      return value;
    };
    const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && opacity(el) >= 0.90);
    const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
    const overlaps = [];
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i].rect, b = boxes[j].rect;
      if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
          Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) {
        overlaps.push([boxes[i].el.textContent.trim(), boxes[j].el.textContent.trim()]);
      }
    }
    const sizes = texts.map((el) => {
      const ctm = el.getScreenCTM();
      return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
    });
    const svgRect = svg.getBoundingClientRect();
    const caption = document.querySelector('.caption');
    const captionSpan = caption?.querySelector('span');
    const lines = [...svg.querySelectorAll('line')].map((el) => ({
      x1: el.getAttribute('x1'), y1: el.getAttribute('y1'), x2: el.getAttribute('x2'), y2: el.getAttribute('y2'),
      stroke: el.getAttribute('stroke'), opacity: opacity(el),
    })).filter((line) => line.opacity >= 0.90);
    ${collisionHelpers}
    const lineTextCollisions = collectLineTextCollisions(svg, boxes, (el) => opacity(el) >= 0.90);
    const responseWorkers = [...svg.querySelectorAll('rect')].filter((el) =>
      ['272', '306'].includes(el.getAttribute('y')) && Number(el.getAttribute('x')) >= 497)
      .map((el) => ({ fill: el.getAttribute('fill'), stroke: el.getAttribute('stroke') }));
    const phoneTp = [...svg.querySelectorAll('rect')].find((el) => el.getAttribute('x') === '204' && el.getAttribute('y') === '150');
    return {
      step: Number(root.getAttribute('data-animation-step')) + 1,
      phase: Number(root.getAttribute('data-animation-phase')),
      finalPhase: Number(root.getAttribute('data-animation-final-phase')),
      requestId: root.getAttribute('data-request-id'),
      owner: root.getAttribute('data-request-owner'),
      requestState: root.getAttribute('data-request-state'),
      tracker: root.querySelector('[data-request-tracker]')?.textContent.trim(),
      aria: svg.getAttribute('aria-label'),
      caption: captionSpan?.textContent.trim(),
      captionClipped: captionSpan ? captionSpan.getBoundingClientRect().height > caption.clientHeight + 1 : true,
      visibleTexts: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
      minFont: Math.min(...sizes),
      overlaps,
      overflow: boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1)
        .map(({ el }) => el.textContent.trim()),
      controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom,
      documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      lines,
      lineTextCollisions,
      responseWorkers,
      phoneTp: phoneTp ? { fill: phoneTp.getAttribute('fill'), stroke: phoneTp.getAttribute('stroke') } : null,
    };
  })()`);
  const name = `s8-${lang}-${width}-${entry}-p${phase}`;
  check(state.step === 8 && state.phase === phase && state.finalPhase === 6, `${name}: identity ${JSON.stringify(state)}`);
  const [owner, requestState] = flow[phase];
  check(state.requestId === 'r0' && state.owner === owner && state.requestState === requestState,
    `${name}: wrong persistent record ${state.requestId}/${state.owner}/${state.requestState}`);
  check(state.tracker === `rid=r0 · owner=${owner} · state=${requestState}`, `${name}: wrong tracker ${state.tracker}`);
  check(state.aria === state.caption, `${name}: ARIA does not match current caption`);
  check(!state.captionClipped, `${name}: caption clipped`);
  check(state.minFont >= 10, `${name}: font ${state.minFont}`);
  check(!state.overlaps.length, `${name}: text overlaps ${JSON.stringify(state.overlaps)}`);
  check(!state.overflow.length, `${name}: SVG overflow ${JSON.stringify(state.overflow)}`);
  if (width < 600) check(!state.lineTextCollisions.length, `${name}: line crosses text ${JSON.stringify(state.lineTextCollisions)}`);
  check(state.documentOverflow <= 1, `${name}: page overflow ${state.documentOverflow}`);
  if (width < 600) check(state.controlsBottom <= 844, `${name}: controls bottom ${state.controlsBottom}`);
  const text = state.visibleTexts.join(' | ');
  check(!text.includes('token IDs'), `${name}: extra token-ID concept remains`);
  if (phase === 6) {
    check(text.includes('rid=r0') && text.includes('done') && text.includes('[DONE]'), `${name}: incomplete final request chain`);
    check(text.includes('t0'), `${name}: final t0 missing`);
  }
  if (width === 1440) {
    check(text.includes(lang === 'zh' ? '问题 → 请求' : 'question → request'), `${name}: missing symbolic input label`);
    if (phase >= 5) check(text.includes(lang === 'zh' ? 't0 → delta 文本' : 't0 → delta text'), `${name}: missing symbolic output label`);
    if (phase >= 3) {
      check(state.responseWorkers.length === 8 && state.responseWorkers.every((r) => r.fill === 'var(--gen-soft)' && r.stroke === 'var(--gen)'),
        `${name}: response workers are not output-orange ${JSON.stringify(state.responseWorkers)}`);
    }
  } else {
    const arrow = state.lines.find((line) => line.x1 === '242' && line.y1 === '208');
    if (phase >= 4) check(arrow && arrow.x2 === '242' && arrow.y2 === '224' && arrow.stroke === 'var(--gen)',
      `${name}: TP→rank0 arrow misses its cards ${JSON.stringify(arrow)}`);
    else check(!arrow, `${name}: return arrow appeared early`);
    if (phase >= 3) check(state.phoneTp?.fill === 'var(--gen-soft)' && state.phoneTp?.stroke === 'var(--gen)',
      `${name}: phone TP card did not turn output-orange ${JSON.stringify(state.phoneTp)}`);
  }
  const mechanism = { owner: state.owner, requestState: state.requestState, texts: state.visibleTexts, lines: state.lines, responseWorkers: state.responseWorkers, phoneTp: state.phoneTp };
  const signature = hash(mechanism);
  const changed = previous ? signature !== previous.signature : null;
  check(changed !== false, `${name}: mechanism did not change`);
  const png = await page.screenshot();
  writeFileSync(join(out, `${name}.png`), png);
  const record = { name, ...combo, phase, ...state, signature, changed, pngMd5: createHash('md5').update(png).digest('hex') };
  states.push(record);
  return record;
}

async function runCombo(combo) {
  const page = await browser.tab({ width: combo.width, height: combo.width === 1440 ? 900 : 844, mobile: combo.width < 600 });
  await open(page, combo.lang, combo.entry === 'previous' ? 7 : 8);
  if (combo.entry === 'previous') {
    await page.press('ArrowRight');
    await sleep(80);
    const counter = await page.evaluate(`document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' ')`);
    check(counter === '08 / 10', `${JSON.stringify(combo)}: previous entry did not reach Step 8 (${counter})`);
  }
  let previous = null;
  for (let phase = 0; phase < 7; phase++) {
    await waitPhase(page, phase, phase === 0);
    previous = await capture(page, combo, phase, previous);
  }
  await page.close();
}

async function captureFinal(combo, reduced = false) {
  const page = await browser.tab({ width: combo.width, height: combo.width === 1440 ? 900 : 844, mobile: combo.width < 600, reducedMotion: reduced });
  await open(page, combo.lang, 8);
  await waitPhase(page, 6, true);
  await capture(page, { ...combo, entry: reduced ? `${combo.entry}-reduced-final-only` : `${combo.entry}-final-only` }, 6, null);
  await page.close();
}

async function captureDeep(lang, width) {
  const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width < 600, reducedMotion: true });
  await open(page, lang, 8);
  await waitPhase(page, 6, true);
  await page.evaluate(`document.querySelector('button.deep').click()`);
  await sleep(450);
  const result = await page.evaluate(`(() => {
    const body = document.querySelector('.deep-body');
    const panel = document.querySelector('#deep-panel');
    const bodyRect = body.getBoundingClientRect();
    const katex = [...body.querySelectorAll('.katex-display, table')].map((el) => {
      const r = el.getBoundingClientRect();
      return { left: r.left, right: r.right, overflow: r.left < bodyRect.left - 1 || r.right > bodyRect.right + 1 };
    });
    const svg = document.querySelector('.viz svg');
    const sizes = [...svg.querySelectorAll('text')].filter((el) => {
      for (let node = el; node && node !== svg; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.05) return false;
      }
      return true;
    }).map((el) => {
      const ctm = el.getScreenCTM();
      return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
    });
    return {
      expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
      open: panel.open,
      focusInside: panel.contains(document.activeElement),
      text: body.textContent.replace(/\\s+/g, ' ').trim(),
      bodyOverflow: body.scrollWidth - body.clientWidth,
      documentOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      katex,
      stageMinFont: Math.min(...sizes),
    };
  })()`);
  const name = `s8-${lang}-${width}-deep`;
  check(result.expanded === 'true' && result.open && result.focusInside, `${name}: drawer did not open with focus`);
  check(result.bodyOverflow <= 1 && result.documentOverflow <= 1, `${name}: horizontal overflow ${result.bodyOverflow}/${result.documentOverflow}`);
  check(result.katex.every((item) => !item.overflow), `${name}: KaTeX/table overflow ${JSON.stringify(result.katex)}`);
  check(result.stageMinFont >= 10, `${name}: stage font ${result.stageMinFont}`);
  check(result.text.includes(lang === 'zh' ? '手机缩成' : 'Phones shorten'), `${name}: viewport note missing`);
  check(!result.text.includes('numeric output token ID') && !result.text.includes('数值输出 token ID'), `${name}: numeric token-ID mapping remains`);
  const png = await page.screenshot();
  writeFileSync(join(out, `${name}.png`), png);
  deepStates.push({ name, lang, width, ...result, text: undefined, katex: result.katex, pngMd5: createHash('md5').update(png).digest('hex') });
  await page.press('Escape');
  await sleep(150);
  const focus = await page.evaluate(`({ expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), focus: document.activeElement?.className })`);
  check(focus.expanded === 'false' && String(focus.focus).includes('deep'), `${name}: focus did not return ${JSON.stringify(focus)}`);
  await page.close();
}

async function runNegativeControl() {
  const page = await browser.tab({ width: 390, height: 844, mobile: true, reducedMotion: true });
  await open(page, 'zh', 8);
  await waitPhase(page, 6, true);
  await page.evaluate(`(() => {
    const label = [...document.querySelectorAll('.viz svg text')].find((el) => el.textContent.includes('torch distributed'));
    if (!label) throw new Error('negative-control label missing');
    label.setAttribute('y', '218');
  })()`);
  await sleep(80);
  const collisions = await page.evaluate(`(() => {
    const svg = document.querySelector('.viz svg');
    const opacity = (el) => {
      let value = 1;
      for (let node = el; node && node !== svg; node = node.parentElement) {
        const style = getComputedStyle(node);
        if (style.display === 'none' || style.visibility === 'hidden') return 0;
        value *= Number(style.opacity);
      }
      return value;
    };
    const boxes = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && opacity(el) >= 0.90)
      .map((el) => ({ el, rect: el.getBoundingClientRect() }));
    ${collisionHelpers}
    return collectLineTextCollisions(svg, boxes, (el) => opacity(el) >= 0.90);
  })()`);
  const detected = collisions.some((item) => item.text.includes('torch distributed') && item.x1 === '242' && item.y1 === '208' && item.x2 === '242' && item.y2 === '224');
  negativeControl = { detected, restoredLabelY: 218, collisions };
  check(detected, `negative control did not detect the old TP→rank0 arrow collision ${JSON.stringify(collisions)}`);
  await page.close();
}

async function captureSeam(lang) {
  const page = await browser.tab({ width: 390, height: 844, mobile: true, reducedMotion: true });
  await open(page, lang, 7);
  await waitPhase(page, 3, true, 7);
  const before = await page.evaluate(`document.querySelector('.viz svg').textContent.replace(/\\s+/g, ' ')`);
  check(before.includes('t0') && before.includes('[DONE]'), `${lang}: Step 7 does not supply t0`);
  await page.press('ArrowRight');
  await waitPhase(page, 6, true);
  const middle = await page.evaluate(`document.querySelector('.viz').getAttribute('data-request-state')`);
  check(middle === 'done', `${lang}: Step 7→8 did not preserve request completion`);
  await page.press('ArrowRight');
  await waitPhase(page, 5, true, 9);
  const after = await page.evaluate(`({ counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '), text: document.querySelector('.viz svg').textContent.replace(/\\s+/g, ' ') })`);
  check(after.counter === '09 / 10' && after.text.includes('rid=r0') && after.text.includes('t0') && after.text.includes('325 ms'),
    `${lang}: Step 8→9 lost rid/t0 ${JSON.stringify(after)}`);
  const png = await page.screenshot();
  writeFileSync(join(out, `seam-${lang}-390-s9.png`), png);
  states.push({ name: `seam-${lang}-390-s9`, lang, width: 390, entry: 'next', step: 9, phase: 5, pngMd5: createHash('md5').update(png).digest('hex') });
  await page.close();
}

try {
  browser = await launch({ width: 1440, height: 900 });
  for (const lang of ['en', 'zh']) for (const entry of ['direct', 'previous']) await runCombo({ lang, width: 1440, entry });
  await captureSeam('en');
  await captureSeam('zh');
  await browser.close();
  browser = null;

  browser = await launch({ width: 390, height: 844 });
  for (const width of [360, 390, 430]) for (const lang of ['en', 'zh']) await runCombo({ lang, width, entry: 'direct' });
  await runCombo({ lang: 'zh', width: 390, entry: 'previous' });
  for (const width of [360, 390, 430]) for (const lang of ['en', 'zh']) await captureFinal({ lang, width, entry: 'direct' });
  for (const width of [360, 390, 430]) for (const lang of ['en', 'zh']) await captureFinal({ lang, width, entry: 'direct' }, true);
  await runNegativeControl();
  await browser.close();
  browser = null;

  for (const width of [1440, 360, 390, 430]) {
    browser = await launch({ width, height: width === 1440 ? 900 : 844 });
    for (const lang of ['en', 'zh']) await captureDeep(lang, width);
    await browser.close();
    browser = null;
  }
} catch (error) {
  failures.push(error.stack || error.message);
} finally {
  clearInterval(keepAlive);
  browser?.close();
}

const pngStates = [...states, ...deepStates].filter((state) => state.name && state.pngMd5);
const uniquePngNames = new Set(pngStates.map((state) => state.name));
check(uniquePngNames.size === pngStates.length, `duplicate screenshot names: ${pngStates.length - uniquePngNames.size}`);
for (const state of pngStates) {
  const diskMd5 = createHash('md5').update(readFileSync(join(out, `${state.name}.png`))).digest('hex');
  check(diskMd5 === state.pngMd5, `${state.name}: disk MD5 ${diskMd5} does not match record ${state.pngMd5}`);
}

const stageStates = states.filter((state) => state.step === 8);
const summary = {
  entries: states.length + deepStates.length,
  stageStates: stageStates.length,
  deepStates: deepStates.length,
  mechanismTransitions: stageStates.filter((state) => state.changed).length,
  directPreviousCombos: new Set(stageStates.map((state) => `${state.lang}-${state.width}-${state.entry}`)).size,
  minFont: Math.min(...stageStates.map((state) => state.minFont), ...deepStates.map((state) => state.stageMinFont)),
  maxPhoneControlsBottom: Math.max(...stageStates.filter((state) => state.width < 600).map((state) => state.controlsBottom)),
  phoneLineTextStates: stageStates.filter((state) => state.width < 600).length,
  pngIdentityChecks: pngStates.length,
  negativeControlDetected: negativeControl?.detected === true,
  failures,
};
const report = { base, generatedAt: new Date().toISOString(), summary, negativeControl, states, deepStates };
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ summary, report: join(out, 'report.json') }, null, 2));
if (failures.length) process.exit(1);
