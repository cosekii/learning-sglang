import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4746/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/ml-sys/ch/34-context-trimming/`;
const out = process.env.OUT || '.bot/out/ml34-audit';
const steps = [1, 2, 3, 4, 5, 6];
const finalPhase = 3;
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
    overlaps, overflow,
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    captionClipped: (() => { const el = document.querySelector('.caption'); return el ? el.scrollHeight > el.clientHeight + 1 : true; })(),
    afterOldCards: svg.querySelectorAll('[data-after-token="old 1"], [data-after-token="old 2"]').length,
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

async function openStep(page, step, lang, entry) {
  console.error(`open s${step} ${lang} ${entry}`);
  await page.goto(base);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  await page.goto(`${chapter}?step=${entry === 'direct' ? step : step - 1}`);
  await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '${entry === 'direct' ? step - 1 : step - 2}'`);
  await sleep(400);
  if (entry === 'previous') {
    await page.press('ArrowRight');
    await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '${step - 1}'`);
  }
}

function checkFinalText(step, state, name) {
  if (state.phase !== finalPhase) return;
  const joined = state.visibleTexts.join(' | ');
  const expected = {
    1: ['360,000 ÷ 32 = 11,250', '3.75×'],
    2: ['= 384,000', state.lang === 'en' ? '381,000 cached' : '381,000 已缓存'],
    3: [state.lang === 'en' ? '96,000 ÷ 3,000 = 32 rounds' : '96,000 ÷ 3,000 = 32 轮'],
    4: ['tool: p4 → p2 · answer: p5 → p3', state.lang === 'en' ? 'Same token IDs. Different positions.' : 'token 相同，position 不同。'],
    5: ['K_tool(p4) ≠ K_tool(p2)', state.lang === 'en' ? 'The cached pair cannot be reused at p2.' : '这对缓存 K/V 不能用于 p2。'],
    6: ['264,000 + 96,000 = 360,000', state.lang === 'en' ? 'Chapter closes' : '本章收尾'],
  }[step];
  for (const text of expected) check(joined.includes(text), `${name}: missing final text ${text}`);
  if (step === 4) check(state.afterOldCards === 0, `${name}: removed cards remain in the after row`);
}

async function capture(page, combo, phase) {
  await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${phase}'`);
  await sleep(700);
  const state = await page.evaluate(inspect);
  const name = `s${combo.step}-${combo.lang}-${combo.width}-${combo.entry}-p${phase}`;
  check(!state.missing, `${name}: viz missing`);
  if (state.missing) return null;
  check(state.step === combo.step && state.phase === phase && state.finalPhase === finalPhase && state.counter === `0${combo.step} / 06`, `${name}: wrong identity ${JSON.stringify({ step: state.step, phase: state.phase, finalPhase: state.finalPhase, counter: state.counter })}`);
  check(state.aria === state.caption, `${name}: ARIA does not match current caption`);
  check(state.deepExpanded === 'false', `${name}: drawer covered stage`);
  check(state.minFont >= 10, `${name}: minimum font ${state.minFont} on ${state.minFontText}`);
  check(!state.overlaps.length && !state.overflow.length && !state.pageOverflow && !state.captionClipped, `${name}: geometry failed ${JSON.stringify({ overlaps: state.overlaps, overflow: state.overflow, pageOverflow: state.pageOverflow, captionClipped: state.captionClipped })}`);
  checkFinalText(combo.step, state, name);
  const record = { name, ...combo, phase, signature: hash(state.mechanism), ...state, mechanism: undefined };
  if (phase === 0 || phase === finalPhase) {
    const png = await page.screenshot();
    writeFileSync(join(out, `${name}.png`), png);
    record.pngMd5 = createHash('md5').update(png).digest('hex');
  }
  states.push(record);
  return record;
}

async function captureDeep(step, lang, width) {
  const page = await browser.tab({ width, height: width === 1440 ? 900 : 1000, mobile: width !== 1440 });
  const name = `deep-s${step}-${lang}-${width}`;
  try {
    await openStep(page, step, lang, 'direct');
    await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${finalPhase}'`);
    await page.evaluate(`document.querySelector('button.deep').click()`);
    await waitFor(page, `document.querySelector('#deep-panel')?.open === true`);
    await sleep(800);
    const deep = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body'), panel = document.querySelector('#deep-panel'), svg = document.querySelector('.viz svg');
      const bodyRect = body.getBoundingClientRect();
      const uncontained = [...body.querySelectorAll('.katex-display, table')].filter((el) => {
        const r = el.getBoundingClientRect();
        return r.width > 0 && (r.left < bodyRect.left - 1 || r.right > bodyRect.right + 1);
      }).length;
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
    const required = { 1: '96,000', 2: '27,000', 3: 'NL2repo', 4: 'answer', 5: 'RoPE', 6: '264,000' }[step];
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
    deepStates.push({ name, step, lang, width, ...extra, text: undefined, stageMinFont: deep.minFont, pngMd5: createHash('md5').update(png).digest('hex') });
  } finally {
    await page.close();
  }
}

let browser;
try {
  browser = await launch({ width: 1440, height: 900 });
  for (const step of steps) for (const combo of [
    { lang: 'en', width: 1440 },
    { lang: 'zh', width: 1440 },
    { lang: 'zh', width: 390 },
  ]) for (const entry of step === 1 ? ['direct'] : ['direct', 'previous']) {
    const current = { ...combo, step, entry };
    entries.push(`s${step}-${combo.lang}-${combo.width}-${entry}`);
    const page = await browser.tab({ width: combo.width, height: combo.width === 390 ? 1000 : 900, mobile: combo.width === 390 });
    await openStep(page, step, combo.lang, entry);
    const phases = entry === 'direct' ? [0, 1, 2, 3] : [0, finalPhase];
    let previous = null;
    for (const phase of phases) {
      const record = await capture(page, current, phase);
      if (record && previous) {
        mechanismTransitions++;
        check(record.signature !== previous.signature, `${record.name}: mechanism did not change from previous phase`);
      }
      if (record) previous = record;
    }
    await page.close();
  }
  for (const step of steps) for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) await captureDeep(step, lang, width);

  const negative = await browser.tab();
  await openStep(negative, 1, 'en', 'direct');
  await waitFor(negative, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${finalPhase}'`);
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
  minFont: states.filter((state) => state.counter).reduce((min, state) => Math.min(min, state.minFont), Infinity),
  deepMinFont: deepStates.reduce((min, state) => Math.min(min, state.stageMinFont), Infinity),
  negativeControlDetected: states.some((state) => state.name === 'negative-control' && state.minFont < 10),
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ summary, states, deepStates }, null, 2) + '\n');
console.log(JSON.stringify(summary, null, 2));
process.exitCode = failures.length ? 1 : 0;
