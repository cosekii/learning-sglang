// ML 19 phase, entry, viewport, arithmetic, and deep-dive audit.
// Start the dev server, then run `BASE=http://localhost:4321/learning-sglang node .bot/out/ml19-audit.mjs`.
// Use STEPS=1 or STEPS=1,6 for a subset and DEEP=0 to skip drawer checks.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const steps = (process.env.STEPS || '1,2,3,4,5,6').split(',').map(Number);
const checkStage = process.env.STAGE !== '0';
const checkDeep = process.env.DEEP !== '0';
const deepWidths = (process.env.WIDTHS || '1440,360,390,430').split(',').map(Number);
const out = process.env.OUT || `.bot/out/ml19-audit${steps.length === 6 ? '' : `-${steps.join('-')}`}`;
const finals = [3, 5, 5, 3, 6, 4];
const states = [];
const deepStates = [];
const failures = [];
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
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) {
      overlaps.push([boxes[i].el.textContent.trim(), boxes[j].el.textContent.trim()]);
    }
  }
  const svgRect = svg.getBoundingClientRect();
  const overflow = boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1).map(({ el, rect }) => ({
    text: el.textContent.trim(), by: Math.max(svgRect.left - rect.left, rect.right - svgRect.right),
  }));
  const costOverflow = [...svg.querySelectorAll('[data-cost-card]')].flatMap((card) => {
    const bound = card.querySelector('rect')?.getBoundingClientRect();
    if (!bound) return [];
    return [...card.querySelectorAll('text')].filter((el) => opacity(el) >= 0.90).map((el) => {
      const rect = el.getBoundingClientRect();
      const by = Math.max(bound.left - rect.left, rect.right - bound.right, bound.top - rect.top, rect.bottom - bound.bottom);
      return { text: el.textContent.trim(), by };
    }).filter((item) => item.by > 1);
  });
  const bars = [...svg.querySelectorAll('[data-bar],[data-final-bar]')].map((el) => ({
    kind: el.getAttribute('data-bar') || el.getAttribute('data-final-bar'),
    width: Number(el.getAttribute('width')),
    full: Number(el.previousElementSibling?.getAttribute('width')),
  }));
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    deepExpanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
    visibleTexts: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
    serialAdvantages: texts.map((el) => el.textContent.trim()).flatMap((text) => {
      const match = text.match(/^A([0-3])\\s*[:=]/);
      return match ? [Number(match[1])] : [];
    }),
    mechanism: { texts: texts.map((el) => el.textContent.trim()), shapes: shapes.map((el) => el.outerHTML) },
    minFont: sizes.length ? Math.min(...sizes.map((item) => item.size)) : 0,
    minFontText: sizes.sort((a, b) => a.size - b.size)[0]?.text || '',
    overlaps, overflow, costOverflow, bars,
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  };
})()`;

async function openStep(page, step, lang, entry) {
  const url = `${base}/ml-sys/ch/19-chunk-scan-gae/?step=${entry === 'previous' ? step - 1 : step}`;
  await page.goto(url);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  await page.goto(url);
  await page.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b?.getAttribute('aria-expanded') === 'true') b.click(); })()`);
  await sleep(400);
  if (entry === 'previous') {
    await page.press('ArrowRight');
    await sleep(250);
  }
}

async function capture(page, combo, phase) {
  const step = combo.step;
  for (let i = 0; i < 220; i++) {
    const current = await page.evaluate(`document.querySelector('.viz')?.getAttribute('data-animation-phase')`);
    if (current === String(phase)) break;
    await sleep(50);
  }
  await sleep(500);
  const state = await page.evaluate(inspect);
  const name = `s${step}-${combo.lang}-${combo.width}-${combo.entry}-p${phase}`;
  check(!state.missing, `${name}: viz missing`);
  if (state.missing) return null;
  check(state.step === step && state.phase === phase && state.finalPhase === finals[step - 1] && state.counter === `0${step} / 06`, `${name}: bad identity ${JSON.stringify({ step: state.step, phase: state.phase, finalPhase: state.finalPhase, counter: state.counter })}`);
  check(state.deepExpanded === 'false', `${name}: deep drawer covered the stage`);
  check(state.minFont >= 10, `${name}: minimum font ${state.minFont} on ${state.minFontText}`);
  check(!state.overlaps.length && !state.overflow.length && !state.costOverflow.length && !state.pageOverflow, `${name}: geometry failed ${JSON.stringify({ overlaps: state.overlaps, overflow: state.overflow, costOverflow: state.costOverflow, pageOverflow: state.pageOverflow })}`);
  if (step === 2) {
    const expected = [0, 1, 2, 3].filter((index) => phase >= 4 - index);
    check(JSON.stringify(state.serialAdvantages) === JSON.stringify(expected), `${name}: serial order ${JSON.stringify(state.serialAdvantages)}, expected ${JSON.stringify(expected)} from A3 → A2 → A1 → A0`);
    if (phase === finals[step - 1]) {
      const text = state.visibleTexts.join(' ').replace(/\s+/g, ' ');
      check(!text.includes('no later token can start earlier'), `${name}: stale direction wording`);
      if (combo.lang === 'en') {
        check(text.includes('the right-hand advantage finishes first; an earlier position cannot finalize until the advantage on its right exists'), `${name}: incomplete right-to-left wording ${text}`);
      } else {
        check(text.replace(/\s/g, '').includes('先算完右边的优势分，才能算左边'), `${name}: incomplete right-to-left wording ${text}`);
      }
    }
  }
  if (phase === finals[step - 1]) {
    if (step === 5) check(state.visibleTexts.some((text) => text.includes('8 / 8')), `${name}: serial match is missing`);
    if (step === 6) {
      check(state.visibleTexts.some((text) => text.includes('512') && text.includes('511')) && state.visibleTexts.some((text) => text.includes(combo.lang === 'zh' ? '块间传递' : 'boundary carries')), `${name}: wrong boundary count ${JSON.stringify(state.visibleTexts)}`);
      check(state.visibleTexts.some((text) => text.includes('512') && text.includes(combo.lang === 'zh' ? '小块' : 'chunks')), `${name}: chunk count is missing`);
    }
  }
  if ((step === 1 || step === 6) && phase >= (step === 1 ? 2 : 3)) {
    for (const bar of state.bars) {
      const seconds = bar.kind === 'serial' ? 5.935994 : 0.018390;
      const expected = bar.full * seconds / 6;
      check(Math.abs(bar.width - expected) < 0.03, `${name}: ${bar.kind} bar ${bar.width}, expected ${expected} from ${bar.full} × ${seconds} / 6`);
    }
  }
  const record = { name, ...combo, phase, signature: hash(state.mechanism), ...state, mechanism: undefined };
  if (phase === 0 || phase === finals[step - 1]) {
    const png = await page.screenshot();
    writeFileSync(join(out, `${name}.png`), png);
    record.pngMd5 = createHash('md5').update(png).digest('hex');
  }
  states.push(record);
  return record;
}

async function captureDeep(page, step, lang, width) {
  await openStep(page, step, lang, 'direct');
  console.error(`  s${step} ${lang} ${width}: opened`);
  for (let i = 0; i < 220; i++) {
    const phase = await page.evaluate(`document.querySelector('.viz')?.getAttribute('data-animation-phase')`);
    if (phase === String(finals[step - 1])) break;
    await sleep(50);
  }
  await sleep(450);
  console.error(`  s${step} ${lang} ${width}: final phase`);
  await page.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b?.getAttribute('aria-expanded') !== 'true') b.click(); })()`);
  await sleep(450);
  console.error(`  s${step} ${lang} ${width}: drawer opened`);
  const readDeep = `(() => {
    const body = document.querySelector('.deep-body');
    const panel = document.querySelector('#deep-panel');
    return {
      expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
      counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
      heading: body?.querySelector('h2')?.textContent.trim() || '',
      katexErrors: document.querySelectorAll('.deep-body .katex-error').length,
      rawMath: body?.textContent.includes('$$') || false,
      overflow: body ? body.scrollWidth - body.clientWidth : null,
      wide: body ? [...body.querySelectorAll('*')].filter((el) => !el.closest('.katex-mathml')).map((el) => ({
        tag: el.tagName, className: String(el.className), text: el.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 140),
        scroll: el.scrollWidth - el.clientWidth,
        right: el.getBoundingClientRect().right - body.getBoundingClientRect().right,
      })).filter((item) => item.scroll > 1 || item.right > 1).sort((a, b) => Math.max(b.scroll, b.right) - Math.max(a.scroll, a.right)).slice(0, 20) : [],
      pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      focusInside: panel?.contains(document.activeElement) || false,
    };
  })()`;
  const deep = await page.evaluate(readDeep);
  console.error(`  s${step} ${lang} ${width}: drawer read`);
  for (let i = 0; i < 6; i++) await page.press('Tab');
  deep.focusContainedAfterTabs = await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement) || false`);
  console.error(`  s${step} ${lang} ${width}: focus checked`);
  const png = await page.screenshot();
  console.error(`  s${step} ${lang} ${width}: screenshot`);
  await page.press('Escape');
  await sleep(200);
  deep.escapeReturnedFocus = await page.evaluate(`document.activeElement === document.querySelector('button.deep')`);
  const name = `s${step}-${lang}-${width}-deep`;
  check(deep.expanded === 'true' && deep.counter === `0${step} / 06`, `${name}: wrong open state`);
  check(deep.heading.includes(lang === 'en' ? `Step ${step}` : `第 ${step} 步`), `${name}: wrong section ${deep.heading}`);
  check(!deep.katexErrors && !deep.rawMath && deep.overflow <= 1 && !deep.pageOverflow, `${name}: rendering failed ${JSON.stringify(deep)}`);
  check(deep.focusInside && deep.focusContainedAfterTabs && deep.escapeReturnedFocus, `${name}: focus failed ${JSON.stringify(deep)}`);
  writeFileSync(join(out, `${name}.png`), png);
  deepStates.push({ name, step, lang, width, ...deep, pngMd5: createHash('md5').update(png).digest('hex') });
}

let browser;
try {
  browser = await launch({ width: 1440, height: 900 });
  if (checkStage) for (const step of steps) for (const combo of [
    { lang: 'en', width: 1440 },
    { lang: 'en', width: 390 },
    { lang: 'zh', width: 1440 },
    { lang: 'zh', width: 390 },
  ]) {
    for (const entry of step === 1 ? ['direct'] : ['direct', 'previous']) {
      const current = { ...combo, step, entry };
      console.error(`stage s${step} ${combo.lang} ${combo.width} ${entry}`);
      const page = await browser.tab({ width: combo.width, height: combo.width === 390 ? 844 : 900, mobile: combo.width === 390 });
      await openStep(page, step, combo.lang, entry);
      let previous = null;
      for (let phase = 0; phase <= finals[step - 1]; phase++) {
        const record = await capture(page, current, phase);
        if (record && previous) check(record.signature !== previous.signature, `${record.name}: displayed mechanism did not change`);
        if (record) previous = record;
      }
      await page.close();
    }
  }
  if (checkStage) for (const step of steps) for (const lang of ['en', 'zh']) {
    const combo = { step, lang, width: 390, entry: 'reduced' };
    console.error(`reduced s${step} ${lang} 390`);
    const page = await browser.tab({ width: 390, height: 844, mobile: true, reducedMotion: true });
    await openStep(page, step, lang, 'reduced');
    await capture(page, combo, finals[step - 1]);
    await page.close();
  }
  if (checkDeep) for (const step of steps) for (const lang of ['en', 'zh']) for (const width of deepWidths) {
    console.error(`deep s${step} ${lang} ${width}`);
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 1000, mobile: width !== 1440 });
    await captureDeep(page, step, lang, width);
    await page.close();
  }
} finally {
  browser?.close();
}

const summary = {
  states: states.length,
  entries: new Set(states.map((state) => `s${state.step}-${state.lang}-${state.width}-${state.entry}`)).size,
  deepStates: deepStates.length,
  minFont: states.length ? Math.min(...states.map((state) => state.minFont)) : 0,
  overlaps: states.reduce((sum, state) => sum + state.overlaps.length, 0),
  overflow: states.reduce((sum, state) => sum + state.overflow.length + state.costOverflow.length, 0),
  failures,
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ base, summary, states, deepStates }, null, 2) + '\n');
console.log(JSON.stringify({ summary, report: join(out, 'report.json') }, null, 2));
if (failures.length) process.exit(1);
