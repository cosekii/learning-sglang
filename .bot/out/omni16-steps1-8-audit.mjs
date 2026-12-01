// Lane k1: Omni-16 mechanism matrix for Omni 12.
// Verifies every ready step in English desktop, Chinese desktop and Chinese 390 px,
// through direct and previous-step entries. Targeted steps also verify every phase.
import { writeFileSync, mkdirSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE ?? 'http://localhost:4324/learning-sglang/omni/ch/12-full-duplex-strategies/';
const outDir = process.env.OUT ?? new URL('./omni16-steps1-8-audit/', import.meta.url).pathname;
const FINALS = [5, 7, 6, 5, 6, 6, 6, 7];
const TARGETS = new Set([1, 2, 3, 7, 8]);
const SELECTED = new Set((process.env.STEPS || '1,2,3,4,5,6,7,8').split(',').map(Number));
mkdirSync(outDir, { recursive: true });

function stateInBrowser(step, phone) {
  const root = document.querySelector('[data-animation-step]');
  const svg = document.querySelector('.canvas svg');
  const srect = svg.getBoundingClientRect();
  const shown = (el) => {
    for (let node = el; node && node !== svg; node = node.parentElement) {
      if (Number(getComputedStyle(node).opacity) <= 0.05) return false;
    }
    return true;
  };
  const allTexts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim());
  const visible = allTexts.filter((el) => {
    const r = el.getBoundingClientRect();
    return shown(el) && r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden';
  });
  let minFont = Infinity;
  const boxes = [];
  for (const el of visible) {
    const r = el.getBoundingClientRect();
    const px = parseFloat(getComputedStyle(el).fontSize) * (srect.width / svg.viewBox.baseVal.width);
    minFont = Math.min(minFont, px);
    boxes.push({ x0: r.x, y0: r.y, x1: r.x + r.width, y1: r.y + r.height, text: el.textContent.trim().slice(0, 40) });
  }
  const outOfSvg = boxes.filter((b) => b.x0 < srect.x - 1 || b.x1 > srect.x + srect.width + 1);
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    const ix = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
    const iy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (ix > 2 && iy > 2) overlaps.push(`${a.text} <> ${b.text}`);
  }
  const rectAt = (y, predicate = () => true) => [...svg.querySelectorAll('rect')].find((el) =>
    Number(el.getAttribute('y')) === y && predicate(el) && shown(el));
  const rectInfo = (el) => el ? {
    x: Number(el.getAttribute('x') || 0), y: Number(el.getAttribute('y') || 0),
    width: Number(el.getAttribute('width') || 0), fill: el.getAttribute('fill'), stroke: el.getAttribute('stroke'),
  } : null;
  const textList = visible.map((el) => el.textContent.replace(/\s+/g, ' ').trim());
  const mechanism = {};
  if (step === 1) {
    const ys = phone ? [125, 250, 375] : [120, 205, 290];
    mechanism.generated = rectInfo(rectAt(ys[0]));
    mechanism.delivered = rectInfo(rectAt(ys[1], (el) => el.getAttribute('fill') === 'var(--accent-soft)'));
    mechanism.heard = rectInfo(rectAt(ys[2]));
    mechanism.unplayed = rectInfo(rectAt(ys[1], (el) => el.getAttribute('fill') === 'none'));
  }
  if (step === 2) mechanism.londonInputs = visible.filter((el) => el.classList.contains('code') && /London|伦敦/.test(el.textContent)).length;
  if (step === 3) {
    mechanism.dropCount = textList.filter((text) => text === 'DROP' || text === '删除' || text.endsWith('· DROP') || text.endsWith('· 删除')).length;
    const label = allTexts.find((el) => /late old chunk|迟到的旧 chunk/.test(el.textContent) && shown(el));
    const group = label?.parentElement;
    const rect = group?.querySelector('rect');
    const bounds = rect?.getBoundingClientRect();
    mechanism.lateChunk = bounds ? { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height, stroke: rect.getAttribute('stroke') } : null;
  }
  if (step === 7) {
    if (phone) {
      mechanism.bar150 = rectInfo(rectAt(386));
      mechanism.bar50 = rectInfo(rectAt(453));
    } else {
      mechanism.bar150 = rectInfo(rectAt(184, (el) => el.getAttribute('fill') === 'var(--accent-soft)'));
      mechanism.bar50 = rectInfo(rectAt(184, (el) => el.getAttribute('fill') === 'var(--gen-soft)'));
    }
  }
  if (step === 8) {
    mechanism.oldInterval = rectInfo(rectAt(phone ? 216 : 203));
    mechanism.responseWait = rectInfo(rectAt(phone ? 308 : 303, (el) => el.getAttribute('stroke') === 'var(--faint)'));
  }
  if (step === 7 || step === 8) {
    const pattern = step === 7 ? /Unit clock|Unit 时钟/ : /recorded clock|录音时钟/;
    const label = allTexts.find((el) => pattern.test(el.textContent) && shown(el));
    const group = label?.parentElement;
    const line = group?.querySelector('line');
    const circle = group?.querySelector('circle');
    if (line) {
      const matrix = line.transform.baseVal.consolidate()?.matrix;
      mechanism.clock = { x: Number(line.getAttribute('x1')) + (matrix?.e ?? 0), y: Number(line.getAttribute('y1')) + (matrix?.f ?? 0) };
    } else if (circle) mechanism.clock = { x: Number(circle.getAttribute('cx')), y: Number(circle.getAttribute('cy')) };
  }
  const shapeSignature = [...svg.querySelectorAll('rect,circle,line')].filter((el) => shown(el) && !el.closest('g[aria-hidden="true"]')).map((el) =>
    `${el.tagName}:${['x','y','x1','y1','x2','y2','cx','cy','width','height','fill','stroke'].map((a) => el.getAttribute(a)).join(',')}:${el.getAttribute('transform')}`).join('|');
  return {
    step: root.getAttribute('data-animation-step'), phase: root.getAttribute('data-animation-phase'), final: root.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(), visibleTexts: visible.length, text: textList,
    minFont: Math.round(minFont * 1000) / 1000, outOfSvg, overlaps,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    signature: `${textList.join('|')}::${shapeSignature}`, mechanism,
  };
}

const state = (page, step, phone) => page.evaluate(`(${stateInBrowser})(${step},${phone})`);
const waitFor = async (page, expression, timeout = 30000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return true;
    await sleep(50);
  }
  return false;
};
const waitPhase = (page, phase) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-phase') === '${phase}'`);
const waitIdentity = (page, step) => waitFor(page, `document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '${step - 1}' && document.querySelector('.counter')?.textContent.trim().startsWith('0${step}')`);
const setLang = (page, lang) => page.evaluate(`document.documentElement.dataset.lang = '${lang}'; window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }))`);
const near = (value, expected, tolerance = 0.25) => value != null && Math.abs(value - expected) <= tolerance;

const browser = await launch({});
const results = [];
const failures = [];
const fail = (entry, message) => { entry.failures.push(message); failures.push(`${entry.id}: ${message}`); console.error(`${entry.id}: ${message}`); };
const check = (entry, s) => {
  const { step, phone } = entry;
  const p = Number(s.phase), m = s.mechanism;
  if (s.step !== String(step - 1)) fail(entry, `wrong step ${s.step}`);
  if (s.final !== String(FINALS[step - 1])) fail(entry, `wrong final attr ${s.final}`);
  if (!s.counter?.startsWith(`0${step}`)) fail(entry, `wrong counter ${s.counter}`);
  if (s.outOfSvg.length) fail(entry, `SVG text overflow: ${s.outOfSvg.map((b) => b.text).join(' | ')}`);
  if (s.overlaps.length) fail(entry, `text overlap: ${s.overlaps.slice(0, 4).join(' | ')}`);
  if (s.pageOverflow > 0) fail(entry, `page overflow ${s.pageOverflow}`);
  if (s.minFont < 10) fail(entry, `visible font ${s.minFont}`);
  if (step === 1) {
    const full = phone ? 230 : 410;
    if (p >= 1 && !near(m.generated?.width, full)) fail(entry, `generated width ${m.generated?.width}`);
    if (p >= 2 && !near(m.delivered?.width, full * 0.8)) fail(entry, `delivered width ${m.delivered?.width}`);
    if (p >= 3 && !near(m.heard?.width, full * 0.48)) fail(entry, `heard width ${m.heard?.width}`);
    if (p >= 4) {
      if (!near(m.unplayed?.width, full * 0.32)) fail(entry, `unplayed width ${m.unplayed?.width}`);
      if (!near(m.unplayed?.x + m.unplayed?.width, m.delivered?.x + m.delivered?.width)) fail(entry, 'H→D outline does not end at D');
    }
  }
  if (step === 2) {
    const expected = Math.max(0, Math.min(3, p - 3));
    if (m.londonInputs !== expected) fail(entry, `London input count ${m.londonInputs} != ${expected}`);
  }
  if (step === 3) {
    const expected = Math.min(3, p);
    if (m.dropCount !== expected) fail(entry, `DROP count ${m.dropCount} != ${expected}`);
    if (p >= 5 && !m.lateChunk) fail(entry, 'late chunk missing');
  }
  if (step === 7) {
    const scale = phone ? 264 / 200 : 2.4;
    if (p >= 2 && !near(m.bar150?.width, 150 * scale)) fail(entry, `150 ms width ${m.bar150?.width} != ${150 * scale}`);
    if (p >= 3 && !near(m.bar50?.width, 50 * scale)) fail(entry, `50 ms width ${m.bar50?.width} != ${50 * scale}`);
    const expectedX = phone ? 38 : p >= 3 ? 570 : p >= 2 ? 450 : 90;
    const expectedY = phone ? (p >= 3 ? 325 : p >= 2 ? 229 : 133) : 174;
    if (p >= 1 && p <= 3 && (!near(m.clock?.x, expectedX) || !near(m.clock?.y, expectedY))) fail(entry, `Unit clock ${JSON.stringify(m.clock)}`);
  }
  if (step === 8) {
    const scale = phone ? 228 / 2600 : 0.2;
    if (p >= 2 && !near(m.oldInterval?.width, 1300 * scale)) fail(entry, `old interval width ${m.oldInterval?.width} != ${1300 * scale}`);
    if (p === 3 && !near(m.responseWait?.width, 0)) fail(entry, `response wait started before N: ${m.responseWait?.width}`);
    if (p >= 4 && !near(m.responseWait?.width, 1100 * scale)) fail(entry, `response width ${m.responseWait?.width} != ${1100 * scale}`);
    if (p >= 1 && p <= 4) {
      const xs = phone ? [36, 150, 36 + 1500 * scale, 264] : [80, 340, 380, 600];
      const ys = phone ? [141, 233, 325, 325] : [92, 92, 92, 92];
      if (!near(m.clock?.x, xs[p - 1], 0.3) || !near(m.clock?.y, ys[p - 1], 0.3)) fail(entry, `recorded clock ${JSON.stringify(m.clock)}`);
    }
    const hasOldFormula = s.text.some((text) => text.includes('L − S ='));
    const hasNewFormula = s.text.some((text) => text.includes('N − R ='));
    if (hasOldFormula !== (p >= 5)) fail(entry, `old formula visibility at phase ${p}`);
    if (hasNewFormula !== (p >= 6)) fail(entry, `new formula visibility at phase ${p}`);
  }
};

if (!process.env.DEEP_ONLY) for (let step = 1; step <= 8; step++) {
  if (!SELECTED.has(step)) continue;
  const final = FINALS[step - 1];
  for (const combo of [
    { name: 'en-desktop', lang: 'en', phone: false, vp: {} },
    { name: 'zh-desktop', lang: 'zh', phone: false, vp: {} },
    { name: 'zh-390', lang: 'zh', phone: true, vp: { width: 390, height: 844, mobile: true } },
  ]) {
    for (const entry of step === 1 ? ['direct'] : ['direct', 'previous']) {
      const page = await browser.tab(combo.vp);
      const id = `s${step}-${combo.name}-${entry}`;
      const result = { id, step, combo: combo.name, entry, phone: combo.phone, states: [], failures: [] };
      results.push(result);
      try {
        await page.goto(entry === 'direct' ? `${base}?step=${step}` : `${base}?step=${step - 1}`);
        if (!(await waitIdentity(page, entry === 'direct' ? step : step - 1))) throw new Error('initial identity timeout');
        await setLang(page, combo.lang);
        if (entry === 'previous') {
          await sleep(700);
          await page.press('ArrowRight');
          if (!(await waitIdentity(page, step))) throw new Error('ArrowRight identity timeout');
        }
        const phases = TARGETS.has(step) && entry === 'direct' ? Array.from({ length: final + 1 }, (_, i) => i) : [0, final];
        for (const phase of phases) {
          if (!(await waitPhase(page, phase))) { fail(result, `phase ${phase} timeout`); continue; }
          await sleep(phase === 0 ? 250 : 1000);
          const s = await state(page, step, combo.phone);
          s.requestedPhase = phase;
          result.states.push(s);
          if (s.phase !== String(phase)) { fail(result, `sampled phase ${s.phase} != ${phase}`); continue; }
          check(result, s);
          const savePng = phase === final || (entry === 'direct' && combo.name === 'zh-390' && TARGETS.has(step) && phase > 0);
          if (savePng) writeFileSync(`${outDir}/${id}-p${phase}.png`, await page.screenshot());
        }
        const first = result.states.find((s) => s.phase === '0');
        const last = result.states.find((s) => s.phase === String(final));
        if (first && last && first.signature === last.signature) fail(result, 'static mechanism signature');
        if (step === 3) {
          const p5 = result.states.find((s) => s.phase === '5');
          const p6 = result.states.find((s) => s.phase === '6');
          if (p5 && p6) {
            const distance = Math.hypot(p6.mechanism.lateChunk.x - p5.mechanism.lateChunk.x, p6.mechanism.lateChunk.y - p5.mechanism.lateChunk.y);
            if (distance < 5) fail(result, `late chunk moved only ${distance}`);
            if (p6.mechanism.lateChunk.stroke !== 'var(--eos)') fail(result, 'blocked chunk did not change stroke');
          }
        }
      } catch (error) { fail(result, error.message); }
      await page.close();
      console.log(`${id}: ${result.states.length} states, ${result.failures.length} failures`);
    }
  }
}

// Deep sections covered by this mechanism audit.
for (const step of [...TARGETS].filter((step) => SELECTED.has(step))) for (const combo of [
  { name: 'en-desktop', lang: 'en', vp: {} },
  { name: 'zh-desktop', lang: 'zh', vp: {} },
  { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
]) {
  const page = await browser.tab(combo.vp);
  const id = `deep-s${step}-${combo.name}`;
  const result = { id, step, combo: combo.name, entry: 'deep', states: [], failures: [] };
  results.push(result);
  try {
    await page.goto(`${base}?step=${step}`);
    if (!(await waitIdentity(page, step))) throw new Error('deep identity timeout');
    await setLang(page, combo.lang);
    await sleep(700);
    await page.evaluate(`document.querySelector('button.deep')?.click()`);
    await sleep(400);
    const deep = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body');
      const button = document.querySelector('button.deep');
      const bodyRight = body?.getBoundingClientRect().right ?? 0;
      const offenders = body ? [...body.querySelectorAll('*')].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && r.right > bodyRight + 1;
      }).map((el) => ({ tag: el.tagName, text: el.textContent.trim().slice(0, 180), right: Math.round(el.getBoundingClientRect().right), bodyRight: Math.round(bodyRight) })).slice(0, 12) : [];
      return { expanded: button?.getAttribute('aria-expanded'), bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
        pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        focusInside: !!document.querySelector('#deep-panel')?.contains(document.activeElement), offenders,
        text: body?.innerText.slice(0, 500) };
    })()`);
    result.states.push(deep);
    if (deep.expanded !== 'true') fail(result, `aria-expanded ${deep.expanded}`);
    if (!(deep.bodyOverflow <= 0)) fail(result, `deep overflow ${deep.bodyOverflow}`);
    if (deep.pageOverflow > 0) fail(result, `page overflow ${deep.pageOverflow}`);
    if (!deep.focusInside) fail(result, 'focus did not enter deep panel');
    writeFileSync(`${outDir}/${id}.png`, await page.screenshot());
    await page.press('Escape');
    await sleep(250);
    const closed = await page.evaluate(`document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false' && document.activeElement === document.querySelector('button.deep')`);
    if (!closed) fail(result, 'Escape did not close and return focus');
  } catch (error) { fail(result, error.message); }
  await page.close();
  console.log(`${id}: ${result.failures.length} failures`);
}

await browser.close();
const summary = {
  entries: results.length,
  stageStates: results.reduce((n, r) => n + r.states.filter((s) => s.phase !== undefined).length, 0),
  deepStates: results.filter((r) => r.entry === 'deep').length,
  failures,
  minFont: Math.min(...results.flatMap((r) => r.states.map((s) => s.minFont)).filter(Number.isFinite)),
};
writeFileSync(`${outDir}/report.json`, JSON.stringify({ summary, results }, null, 2));
console.log(JSON.stringify(summary, null, 2));
if (failures.length) process.exitCode = 1;
