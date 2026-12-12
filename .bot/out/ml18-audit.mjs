// ML 18 phase, entry, viewport, finding, and deep-dive audit.
// Start the dev server, then run `BASE=http://localhost:4324/learning-sglang node .bot/out/ml18-audit.mjs`.
// Use STEPS=1,3 or STEPS=4,5 for a subset, DEEP=0 to skip drawers, STAGE=0 for drawers only.
import { createHash } from 'node:crypto';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4324/learning-sglang').replace(/\/$/, '');
const steps = (process.env.STEPS || '1,2,3,4,5').split(',').map(Number);
const checkStage = process.env.STAGE !== '0';
const checkDeep = process.env.DEEP !== '0';
const deepWidths = (process.env.WIDTHS || '1440,360,390,430').split(',').map(Number);
const out = process.env.OUT || `.bot/out/ml18-audit${steps.length === 5 ? '' : `-${steps.join('-')}`}`;
const finals = [4, 3, 3, 7, 5];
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
  const training = root.querySelector('[data-training-state]');
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    caption: document.querySelector('.caption')?.textContent.trim().replace(/\\s+/g, ' '),
    ariaLabel: svg.getAttribute('aria-label'),
    gradient: training?.getAttribute('data-gradient'),
    weights: training?.getAttribute('data-weights'),
    microbatches: [...root.querySelectorAll('[data-microbatch-state]')].map((el) => el.getAttribute('data-microbatch-state')),
    deepExpanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
    visibleTexts: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
    mechanism: { texts: texts.map((el) => el.textContent.trim()), shapes: shapes.map((el) => el.outerHTML) },
    minFont: sizes.length ? Math.min(...sizes.map((item) => item.size)) : 0,
    minFontText: sizes.sort((a, b) => a.size - b.size)[0]?.text || '',
    overlaps, overflow,
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    svgHeight: svgRect.height,
    captionY: document.querySelector('.caption')?.getBoundingClientRect().top,
    controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom,
    documentHeight: document.documentElement.scrollHeight,
  };
})()`;

async function openStep(page, step, lang, entry) {
  const url = `${base}/ml-sys/ch/18-rollout-tradeoffs/?step=${entry === 'direct' ? step : step - 1}`;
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
  const name = `s${step}-${combo.lang}-${combo.width}-${combo.entry}-p${phase}${combo.reducedMotion ? '-reduced' : ''}`;
  check(!state.missing, `${name}: viz missing`);
  if (state.missing) return null;
  check(state.step === step && state.phase === phase && state.finalPhase === finals[step - 1] && state.counter === `0${step} / 05`, `${name}: bad identity ${JSON.stringify({ step: state.step, phase: state.phase, finalPhase: state.finalPhase, counter: state.counter })}`);
  check(state.deepExpanded === 'false', `${name}: deep drawer covered the stage`);
  check(state.ariaLabel === state.caption, `${name}: accessible name does not match the current caption`);
  check(state.minFont >= 10, `${name}: minimum font ${state.minFont} on ${state.minFontText}`);
  check(!state.overlaps.length && !state.overflow.length && !state.pageOverflow, `${name}: geometry failed ${JSON.stringify({ overlaps: state.overlaps, overflow: state.overflow, pageOverflow: state.pageOverflow })}`);
  if (combo.width !== 1440) check(state.controlsBottom <= 845, `${name}: controls fall below the phone reading context ${JSON.stringify({ svgHeight: state.svgHeight, captionY: state.captionY, controlsBottom: state.controlsBottom, documentHeight: state.documentHeight })}`);
  if (step === 4) {
    const gradients = ['0', '0', 'g1', 'g1 + g2', 'g1 + g2 + g3', 'g1 + g2 + g3 + g4 = Σg', 'g1 + g2 + g3 + g4 = Σg', 'g1 + g2 + g3 + g4 = Σg'];
    const batches = Array.from({ length: 4 }, (_, i) => phase >= i + 2 ? 'added' : 'waiting');
    check(state.gradient === gradients[phase], `${name}: wrong accumulated gradient ${state.gradient}; expected ${gradients[phase]}`);
    check(state.weights === (phase >= 6 ? 'v1' : 'v0'), `${name}: weights changed out of order at ${state.weights}`);
    check(JSON.stringify(state.microbatches) === JSON.stringify(batches), `${name}: wrong batch states ${JSON.stringify(state.microbatches)}`);
    check(state.visibleTexts.includes(`G = ${gradients[phase]}`), `${name}: persistent G row is missing its current value`);
    check(state.visibleTexts.includes(combo.lang === 'zh' ? 'G · 累积梯度' : 'G · accumulated gradient'), `${name}: G is not defined on stage`);
    check(state.visibleTexts.includes(combo.lang === 'zh' ? 'W · 模型权重' : 'W · model weights'), `${name}: W is not defined on stage`);
  }
  if (step === 1 || step === 3) {
    const joined = state.visibleTexts.join(' | ');
    check(joined.includes(combo.lang === 'zh' ? '完成点只算 decode' : 'decode') && joined.includes(combo.lang === 'zh' ? 'worker 内' : 'worker'), `${name}: sequential decode-only model missing`);
    check(joined.includes(combo.lang === 'zh' ? 'prefill 另' : 'Prefill') && joined.includes(combo.lang === 'zh' ? '墙钟' : 'wall-clock'), `${name}: separate non-wall-clock prefill scale missing`);
  }
  if (step === 4 && phase === finals[3]) {
    const joined = state.visibleTexts.join(' | ');
    check(joined.includes(combo.lang === 'zh' ? '切换开销' : 'switching cost') && joined.includes(combo.lang === 'zh' ? '未计时' : 'not timed'), `${name}: unmeasured switching-cost card missing`);
    check(joined.includes(combo.lang === 'zh' ? '1024' : '1,024') && joined.includes('loss 1'), `${name}: full-rollout wait regressed`);
  }
  if (step === 5 && phase === finals[4]) {
    const joined = state.visibleTexts.join(' | ');
    check(joined.includes(combo.lang === 'zh' ? '客户端重交' : 'client resubmits'), `${name}: client resubmission bridge missing`);
    check(joined.includes(combo.lang === 'zh' ? '重算全部 16' : 'recompute all 16'), `${name}: recomputation after resubmission missing`);
    check(joined.includes(combo.lang === 'zh' ? '不恢复引擎状态' : 'no engine state restored'), `${name}: request-state boundary missing`);
    check(combo.lang === 'zh' ? joined.includes('个已生成 token') && !joined.includes('generated') : joined.includes('generated ='), `${name}: prompt/generated line is not localized`);
    check(!joined.includes('generation can continue') && !joined.includes('same request fits') && !joined.includes('生成可以继续'), `${name}: unconditional generation continuation remains`);
  }
  const record = { name, ...combo, phase, signature: hash(state.mechanism), ...state, mechanism: undefined };
  if (phase === 0 || phase === finals[step - 1] || (step === 4 && [2, 5, 6].includes(phase))) {
    const png = await page.screenshot();
    writeFileSync(join(out, `${name}.png`), png);
    record.pngMd5 = createHash('md5').update(png).digest('hex');
  }
  states.push(record);
  return record;
}

async function captureDeep(page, step, lang, width) {
  await openStep(page, step, lang, 'direct');
  for (let i = 0; i < 220; i++) {
    const phase = await page.evaluate(`document.querySelector('.viz')?.getAttribute('data-animation-phase')`);
    if (phase === String(finals[step - 1])) break;
    await sleep(50);
  }
  await sleep(500);
  await page.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b?.getAttribute('aria-expanded') !== 'true') b.click(); })()`);
  await sleep(500);
  const deep = await page.evaluate(`(() => {
    const body = document.querySelector('.deep-body');
    const panel = document.querySelector('#deep-panel');
    return {
      expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
      counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
      heading: body?.querySelector('h2')?.textContent.trim() || '',
      text: body?.textContent.replace(/\\s+/g, ' ').trim() || '',
      katexErrors: document.querySelectorAll('.deep-body .katex-error').length,
      rawMath: body?.textContent.includes('$$') || false,
      overflow: body ? body.scrollWidth - body.clientWidth : null,
      wide: body ? [...body.querySelectorAll('*')].filter((el) => !el.closest('.katex-mathml')).map((el) => ({
        tag: el.tagName, text: el.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 140),
        scroll: el.scrollWidth - el.clientWidth,
        right: el.getBoundingClientRect().right - body.getBoundingClientRect().right,
      })).filter((item) => item.scroll > 1 || item.right > 1).sort((a, b) => Math.max(b.scroll, b.right) - Math.max(a.scroll, a.right)).slice(0, 12) : [],
      pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      focusInside: panel?.contains(document.activeElement) || false,
    };
  })()`);
  for (let i = 0; i < 6; i++) await page.press('Tab');
  deep.focusContainedAfterTabs = await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement) || false`);
  const png = await page.screenshot();
  await page.press('Escape');
  await sleep(200);
  deep.escapeReturnedFocus = await page.evaluate(`document.activeElement === document.querySelector('button.deep')`);
  const name = `s${step}-${lang}-${width}-deep`;
  check(deep.expanded === 'true' && deep.counter === `0${step} / 05`, `${name}: wrong open state`);
  check(deep.heading.includes(lang === 'en' ? `Step ${step}` : `第 ${step} 步`), `${name}: wrong section ${deep.heading}`);
  check(!deep.katexErrors && !deep.rawMath && deep.overflow <= 1 && !deep.pageOverflow, `${name}: rendering failed ${JSON.stringify({ ...deep, text: undefined })}`);
  check(deep.focusInside && deep.focusContainedAfterTabs && deep.escapeReturnedFocus, `${name}: focus failed`);
  if (step === 4) {
    check(deep.text.includes(lang === 'en' ? 'One persistent G row shows every addition' : '同一行 G 逐批累加'), `${name}: deep does not explain the persistent G sequence`);
    check(deep.text.includes(lang === 'en' ? 'One persistent W row stays at v0' : '同一行 W 在四次累加期间一直是 v0'), `${name}: deep does not explain the W invariant`);
  }
  if (step === 5) {
    check(!deep.text.includes('The final step puts the three tools') && !deep.text.includes('最后一步把三种工具'), `${name}: phantom Next remains`);
    check(deep.text.includes(lang === 'en' ? 'closing step ends by separating graph capacity' : '本章收尾'), `${name}: actual chapter close missing`);
    check(deep.text.includes(lang === 'en' ? 'client resubmission' : '客户端重交'), `${name}: client resubmission explanation missing`);
    check(deep.text.includes(lang === 'en' ? 'weight checkpoint stores model weights' : '权重 checkpoint 只存模型权重'), `${name}: weight-checkpoint/request-state boundary missing`);
  }
  writeFileSync(join(out, `${name}.png`), png);
  deepStates.push({ name, step, lang, width, ...deep, text: undefined, pngMd5: createHash('md5').update(png).digest('hex') });
}

let browser;
try {
  browser = await launch({ width: 1440, height: 900 });
  if (checkStage) for (const step of steps) for (const combo of [
    { lang: 'en', width: 1440 },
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
  if (checkStage && steps.includes(4)) for (const combo of [
    { lang: 'en', width: 1440 },
    { lang: 'zh', width: 390 },
  ]) {
    const current = { ...combo, step: 4, entry: 'direct', reducedMotion: true };
    const page = await browser.tab({ width: combo.width, height: combo.width === 390 ? 844 : 900, mobile: combo.width === 390, reducedMotion: true });
    await openStep(page, 4, combo.lang, 'direct');
    await capture(page, current, 7);
    await page.close();
  }
  if (checkDeep) for (const step of steps) for (const lang of ['en', 'zh']) for (const width of deepWidths) {
    console.error(`deep s${step} ${lang} ${width}`);
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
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
  overflow: states.reduce((sum, state) => sum + state.overflow.length, 0),
  failures,
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ base, summary, states, deepStates }, null, 2) + '\n');
console.log(JSON.stringify({ summary, report: join(out, 'report.json') }, null, 2));
if (failures.length) process.exit(1);
