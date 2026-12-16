import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from './lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4890/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/ml194-audit';
const chapters = [
  { book: '11', slug: '11-train-inference-mismatch', total: 7, steps: [1], final: () => 3 },
  { book: '34', slug: '34-context-trimming', total: 6, steps: [1, 2], final: (step) => step === 1 ? 4 : 3 },
];
const failures = [];
const states = [];
const deepStates = [];
const entries = [];
let mechanismTransitions = 0;
mkdirSync(out, { recursive: true });
const check = (condition, message) => { if (!condition) failures.push(message); };
const hash = (value) => createHash('sha256').update(JSON.stringify(value)).digest('hex');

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
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) overlaps.push([boxes[i].el.textContent.trim(), boxes[j].el.textContent.trim()]);
  }
  const svgRect = svg.getBoundingClientRect();
  const overflow = boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1).map(({ el, rect }) => ({ text: el.textContent.trim(), by: Math.max(svgRect.left - rect.left, rect.right - svgRect.right) }));
  const panels = [...svg.querySelectorAll('rect')].map((el) => ({ el, box: el.getBBox() })).filter(({ box }) => [264, 315].includes(box.width) && [250, 270, 320].includes(box.height));
  const containment = [];
  for (const { el } of boxes) {
    const box = el.getBBox();
    const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
    const panel = panels.find(({ box: p }) => cx >= p.x && cx <= p.x + p.width && cy >= p.y && cy <= p.y + p.height);
    if (panel && (box.x < panel.box.x - 1 || box.x + box.width > panel.box.x + panel.box.width + 1 || box.y < panel.box.y - 1 || box.y + box.height > panel.box.y + panel.box.height + 1)) {
      containment.push({ text: el.textContent.trim(), textBox: [box.x, box.y, box.width, box.height], panel: [panel.box.x, panel.box.y, panel.box.width, panel.box.height] });
    }
  }
  const caption = document.querySelector('.caption')?.getBoundingClientRect();
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  const counter = document.querySelector('.counter')?.getBoundingClientRect();
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    lang: document.documentElement.dataset.lang,
    aria: svg.getAttribute('aria-label'),
    caption: document.querySelector('.caption')?.textContent.trim().replace(/\\s+/g, ' '),
    deepExpanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
    visibleTexts: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
    mechanism: { texts: texts.map((el) => el.textContent.trim()), shapes: shapes.map((el) => el.outerHTML) },
    minFont: sizes.length ? Math.min(...sizes.map((item) => item.size)) : 0,
    minFontText: sizes.sort((a, b) => a.size - b.size)[0]?.text || '',
    overlaps, overflow, containment,
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    captionClipped: (() => { const el = document.querySelector('.caption'); return el ? el.scrollHeight > el.clientHeight + 1 : true; })(),
    svgHeight: svgRect.height,
    captionTop: caption?.top,
    captionBottom: caption?.bottom,
    controlsBottom: controls?.bottom,
    counterBottom: counter?.bottom,
    documentHeight: document.documentElement.scrollHeight,
    innerHeight,
    newBars: [...svg.querySelectorAll('[data-new-bar]')].map((el) => Number(el.getAttribute('width'))),
    shiftBar: Number(svg.querySelector('[data-shift-bar]')?.getAttribute('width') || 0),
  };
})()`;

async function waitFor(page, expression, timeout = 16000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(60);
  }
  const diagnostic = await page.evaluate(`({ url: location.href, step: document.querySelector('.viz')?.getAttribute('data-animation-step'), phase: document.querySelector('.viz')?.getAttribute('data-animation-phase'), counter: document.querySelector('.counter')?.textContent })`);
  throw new Error(`Timed out: ${expression}; ${JSON.stringify(diagnostic)}`);
}

async function openStep(page, chapter, step, lang, entry) {
  const url = `${base}/ml-sys/ch/${chapter.slug}/`;
  await page.goto(base);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  await page.goto(`${url}?step=${entry === 'direct' ? step : step - 1}`);
  await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '${entry === 'direct' ? step - 1 : step - 2}'`);
  await sleep(400);
  if (entry === 'previous') {
    await page.press('ArrowRight');
    await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '${step - 1}'`);
  }
}

function phaseProblems(chapter, step, phase, state) {
  const text = state.visibleTexts.join(' | ');
  const problems = [];
  const need = (condition, label) => { if (!condition) problems.push(label); };
  if (chapter.book === '11') {
    if (phase === 0) need((text.match(/log prob = \?/g) || []).length >= 2, 'two scores start unresolved');
    if (phase === 1) need(text.includes('-2.318417'), 'rollout score appears first');
    if (phase === 2) need(text.includes('-2.318442'), 'training score appears second');
    if (phase === 3) {
      need(text.includes('0.999975'), 'ratio result');
      need(text.includes(state.lang === 'en' ? 'same scores' : '同分'), 'matching-score baseline');
    }
  } else if (step === 1) {
    need(text.includes('24,000') && text.includes('system prompt'), 'constructed prefix');
    if (phase >= 1) need(text.includes('+3,000 × 120') && text.includes('384,000'), 'append timeline');
    if (phase >= 2) {
      if (state.lang === 'zh') need(!text.includes('后移') && text.includes('左移'), 'Chinese movement direction');
      need(text.includes('288,000') && text.includes('264,000'), 'trim and retained split');
      need(state.shiftBar > 0, 'shifted work bar appears');
    }
    if (phase >= 3) {
      need(text.includes('360,000') && text.includes('96,000'), 'two prefill totals');
      need(state.newBars.length === 2 && state.newBars.every((width) => width > 0), 'new-token bars appear');
    }
    if (phase >= 4) need(text.includes('3.75×'), 'cost ratio');
  } else {
    need(text.includes('24,000') && text.includes('27,000'), 'nonzero first round');
    if (phase >= 2) need(text.includes('384,000') && text.includes('381,000'), 'full round and cached prefix');
    if (phase >= 3) need(text.includes('387,000'), 'overflow question');
  }
  return problems;
}

function checkFinalText(chapter, step, state, name) {
  if (state.phase !== chapter.final(step)) return;
  const joined = state.visibleTexts.join(' | ');
  const expected = chapter.book === '11'
    ? ['0.999975', state.lang === 'en' ? 'same scores' : '同分']
    : step === 1
      ? ['384,000', '288,000', '264,000', state.width === 1440 ? '360,000 ÷ 32 = 11,250' : '÷ 32 = 11,250', '3.75×', state.lang === 'en' ? 'new tail' : '新尾部']
      : ['24,000 = system prompt', '27,000', '= 384,000', state.lang === 'en' ? '381,000 cached' : '381,000'];
  for (const text of expected) check(joined.includes(text), `${name}: missing final text ${text}`);
  if (chapter.book === '11') {
    check(/smaller probability|slightly lower|概率略/.test(joined), `${name}: missing lower-probability explanation`);
    check(/turns a log value|log → probability|对数 → 概率|对数还原成概率/.test(joined), `${name}: missing exp explanation`);
  }
}

async function capture(page, chapter, combo, phase) {
  await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${phase}'`);
  await sleep(300);
  const state = await page.evaluate(inspect);
  const name = `ml${chapter.book}-s${combo.step}-${combo.lang}-${combo.width}-${combo.entry}-p${phase}`;
  check(!state.missing, `${name}: viz missing`);
  if (state.missing) return null;
  check(state.step === combo.step && state.phase === phase && state.finalPhase === chapter.final(combo.step) && state.counter === `0${combo.step} / 0${chapter.total}`, `${name}: wrong identity ${JSON.stringify({ step: state.step, phase: state.phase, finalPhase: state.finalPhase, counter: state.counter })}`);
  check(state.aria === state.caption, `${name}: ARIA does not match current caption`);
  check(state.deepExpanded === 'false', `${name}: drawer covered stage`);
  check(state.minFont >= 10, `${name}: minimum font ${state.minFont} on ${state.minFontText}`);
  check(!state.overlaps.length && !state.overflow.length && !state.containment.length && !state.pageOverflow && !state.captionClipped, `${name}: geometry failed ${JSON.stringify({ overlaps: state.overlaps, overflow: state.overflow, containment: state.containment, pageOverflow: state.pageOverflow, captionClipped: state.captionClipped })}`);
  if (combo.width < 600) check(state.controlsBottom <= combo.height + 0.01 && state.counterBottom <= combo.height + 0.01 && state.captionBottom <= combo.height + 0.01, `${name}: vertical budget ${JSON.stringify({ controlsBottom: state.controlsBottom, counterBottom: state.counterBottom, captionBottom: state.captionBottom, height: combo.height })}`);
  for (const problem of phaseProblems(chapter, combo.step, phase, state)) check(false, `${name}: ${problem}`);
  checkFinalText(chapter, combo.step, state, name);
  const record = { name, book: chapter.book, ...combo, phase, signature: hash(state.mechanism), ...state, mechanism: undefined };
  if (phase === 0 || phase === chapter.final(combo.step)) {
    const png = await page.screenshot();
    writeFileSync(join(out, `${name}.png`), png);
    record.pngMd5 = createHash('md5').update(png).digest('hex');
  }
  states.push(record);
  return record;
}

async function captureDeep(chapter, step, lang, width) {
  const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
  const name = `ml${chapter.book}-deep-s${step}-${lang}-${width}`;
  try {
    await openStep(page, chapter, step, lang, 'direct');
    await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${chapter.final(step)}'`);
    await page.evaluate(`document.querySelector('button.deep').click()`);
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    await sleep(800);
    const deep = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body');
      return ${inspect};
    })()`);
    const extra = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body'), panel = document.querySelector('#deep-panel');
      const bodyRect = body.getBoundingClientRect();
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        heading: body.querySelector('h2')?.textContent.trim() || '',
        text: body.textContent.replace(/\\s+/g, ' ').trim(),
        katexErrors: body.querySelectorAll('.katex-error').length,
        rawMath: body.textContent.includes('$$'),
        bodyOverflow: body.scrollWidth - body.clientWidth,
        pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        uncontained: [...body.querySelectorAll('.katex-display, table')].filter((el) => {
          const r = el.getBoundingClientRect();
          return r.width > 0 && (r.left < bodyRect.left - 1 || r.right > bodyRect.right + 1);
        }).length,
        focusInside: panel.contains(document.activeElement),
      };
    })()`);
    check(extra.expanded === 'true' && extra.focusInside, `${name}: expansion or focus failed`);
    check(extra.heading.includes(lang === 'en' ? `Step ${step}` : `第 ${step} 步`), `${name}: wrong section ${extra.heading}`);
    check(extra.katexErrors === 0 && !extra.rawMath && extra.bodyOverflow <= 1 && extra.pageOverflow <= 1 && extra.uncontained === 0, `${name}: rendering or overflow ${JSON.stringify({ ...extra, text: undefined })}`);
    check(deep.minFont >= 10, `${name}: stage font with drawer open ${deep.minFont}`);
    const required = chapter.book === '11'
      ? (lang === 'en' ? 'matching scores' : '同分')
      : step === 1 ? (lang === 'en' ? 'tool guide' : '工具指南') : '27,000';
    check(extra.text.includes(required), `${name}: missing deep object ${required}`);
    for (let i = 0; i < 6; i++) {
      await page.press('Tab');
      check(await page.evaluate(`document.querySelector('#deep-panel').contains(document.activeElement)`), `${name}: Tab escaped`);
    }
    const png = await page.screenshot();
    writeFileSync(join(out, `${name}.png`), png);
    await page.press('Escape');
    await waitFor(page, `document.querySelector('#deep-panel')?.open === false`);
    await waitFor(page, `document.activeElement === document.querySelector('button.deep')`, 2500);
    check(await page.evaluate(`document.activeElement === document.querySelector('button.deep')`), `${name}: focus did not return`);
    deepStates.push({ name, book: chapter.book, step, lang, width, ...extra, text: undefined, stageMinFont: deep.minFont, pngMd5: createHash('md5').update(png).digest('hex') });
  } finally {
    await page.close();
  }
}

let browser;
try {
  browser = await launch({ width: 1440, height: 900 });
  for (const chapter of chapters) for (const step of chapter.steps) for (const combo of [
    { lang: 'en', width: 1440, height: 900 },
    { lang: 'zh', width: 1440, height: 900 },
    { lang: 'en', width: 360, height: 844 },
    { lang: 'en', width: 390, height: 844 },
    { lang: 'en', width: 430, height: 844 },
    { lang: 'zh', width: 360, height: 844 },
    { lang: 'zh', width: 390, height: 844 },
    { lang: 'zh', width: 430, height: 844 },
  ]) for (const entry of step === 1 ? ['direct'] : ['direct', 'previous']) {
    const current = { ...combo, step, entry };
    entries.push(`ml${chapter.book}-s${step}-${combo.lang}-${combo.width}-${entry}`);
    const page = await browser.tab({ width: combo.width, height: combo.height, mobile: combo.width !== 1440 });
    await openStep(page, chapter, step, combo.lang, entry);
    const phases = entry === 'direct' ? Array.from({ length: chapter.final(step) + 1 }, (_, i) => i) : [0, chapter.final(step)];
    let previous = null;
    for (const phase of phases) {
      const record = await capture(page, chapter, current, phase);
      if (record && previous) {
        mechanismTransitions++;
        check(record.signature !== previous.signature, `${record.name}: mechanism did not change from previous phase`);
      }
      if (record) previous = record;
    }
    await page.close();
  }
  for (const chapter of chapters) for (const step of chapter.steps) {
    entries.push(`ml${chapter.book}-s${step}-zh-390-reduced`);
    const page = await browser.tab({ width: 390, height: 844, mobile: true, reducedMotion: 'reduce' });
    await openStep(page, chapter, step, 'zh', 'direct');
    await capture(page, chapter, { step, lang: 'zh', width: 390, height: 844, entry: 'reduced' }, chapter.final(step));
    await page.close();
  }
  for (const chapter of chapters) for (const step of chapter.steps) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await captureDeep(chapter, step, lang, width);

  const negative = await browser.tab();
  await openStep(negative, chapters[1], 1, 'en', 'direct');
  await waitFor(negative, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${chapters[1].final(1)}'`);
  const tampered = await negative.evaluate(`(() => {
    const text = [...document.querySelectorAll('.viz svg text')].find((el) => el.classList.contains('tiny'));
    text.style.fontSize = '8px';
    return ${inspect};
  })()`);
  check(tampered.minFont < 10, 'negative control did not detect a small font');
  states.push({ name: 'negative-control', minFont: tampered.minFont });
  await negative.close();
} finally {
  await browser?.close();
}

const summary = {
  failures,
  entries: entries.length,
  stageStates: states.filter((state) => state.counter).length,
  deepStates: deepStates.length,
  mechanismTransitions,
  census: { M: failures.length ? undefined : 3, S: 0, F: 0, X: 0 },
  minFont: states.filter((state) => state.counter).reduce((min, state) => Math.min(min, state.minFont), Infinity),
  deepMinFont: deepStates.reduce((min, state) => Math.min(min, state.stageMinFont), Infinity),
  maxPhoneControlsBottom: Math.max(...states.filter((state) => state.counter && state.width < 600).map((state) => state.controlsBottom)),
  negativeControlDetected: states.some((state) => state.name === 'negative-control' && state.minFont < 10),
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ summary, states, deepStates }, null, 2) + '\n');
console.log(JSON.stringify(summary, null, 2));
process.exitCode = failures.length ? 1 : 0;
