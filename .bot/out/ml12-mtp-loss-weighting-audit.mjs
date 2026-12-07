// ML 12 Step 7: phase order, stage geometry, colors and deep-drawer audit.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4785/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/ml12-mtp-loss-weighting-audit';
const url = `${base}/ml-sys/ch/12-rl-speculative-decoding/`;
const states = [];
const deepStates = [];
const failures = [];
mkdirSync(out, { recursive: true });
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
  const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && opacity(el) >= 0.9);
  const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
  const sizes = texts.map((el) => {
    const ctm = el.getScreenCTM();
    return { text: el.textContent.trim(), size: ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0 };
  });
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i].rect, b = boxes[j].rect;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) overlaps.push([boxes[i].el.textContent.trim(), boxes[j].el.textContent.trim()]);
  }
  const svgRect = svg.getBoundingClientRect();
  const overflow = boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1).map(({ el, rect }) => ({ text: el.textContent.trim(), by: Math.max(svgRect.left - rect.left, rect.right - svgRect.right) }));
  const fills = (name) => [...svg.querySelectorAll('rect[fill*="' + name + '"]')].filter((el) => opacity(el) >= 0.9).map((el) => getComputedStyle(el).fill);
  const caption = document.querySelector('.caption');
  return {
    step: Number(root.getAttribute('data-animation-step')) + 1,
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/ +/g, ' '),
    aria: svg.getAttribute('aria-label') || '',
    caption: caption?.textContent.trim().replace(/ +/g, ' ') || '',
    captionClipped: caption ? caption.scrollHeight > caption.clientHeight + 1 : true,
    texts: texts.map((el) => el.textContent.trim().replace(/ +/g, ' ')),
    ceRecord: svg.querySelector('[data-ce-record]')?.textContent.trim().replace(/ +/g, ' ') || '',
    ceOperation: svg.querySelector('[data-ce-operation]')?.textContent.trim().replace(/ +/g, ' ') || '',
    minFont: sizes.length ? Math.min(...sizes.map((item) => item.size)) : 0,
    minFontText: sizes.sort((a, b) => a.size - b.size)[0]?.text || '',
    blueFills: fills('--accent-soft'),
    orangeFills: fills('--gen-soft'),
    overlaps, overflow,
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  };
})()`;

async function waitFor(page, expression, timeout = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return true;
    await sleep(50);
  }
  return false;
}
async function openStep(page, lang, entry) {
  const target = `${url}?step=${entry === 'direct' ? 7 : 6}`;
  await page.goto(target);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  await page.goto(target);
  if (entry === 'previous') {
    await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '5'`);
    await page.press('ArrowRight');
  }
  return waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '6'`);
}

const phaseMarkers = [
  ['sum = 2'],
  ['KEEP MASK'],
  ['scale = 0.2'],
  ['÷ 2 · MASK SUM'],
  ['second position: 0.2 × 5 ÷ 2 = 0.5', '1.0', 'rollout'],
];
const zhPhaseMarkers = [
  ['求和 = 2'],
  ['保留 MASK'],
  ['系数 = 0.2'],
  ['÷ 2 · mask 求和'],
  ['第二个位置：0.2 × 5 ÷ 2 = 0.5', '1.0', 'rollout'],
];
const expectedRecords = [
  '[2, 5, 3, 4, 6]',
  '[0, 5, 0, 0, 0]',
  '[0, 1, 0, 0, 0]',
  '[0, 0.5, 0, 0, 0]',
  '[0, 0.5, 0, 0, 0]',
];
const browser = await launch({ width: 1440, height: 900 });
try {
  for (const combo of [
    { name: 'en-desktop', lang: 'en', vp: {} },
    { name: 'zh-desktop', lang: 'zh', vp: {} },
    { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
  ]) for (const entry of ['direct', 'previous']) {
    const page = await browser.tab(combo.vp);
    check(await openStep(page, combo.lang, entry), `${combo.name} ${entry}: Step 7 did not open`);
    let previousOperation = '';
    let previousRecord = '';
    for (let phase = 0; phase <= 4; phase++) {
      const reached = await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${phase}'`);
      await sleep(400);
      const state = await page.evaluate(inspect);
      const name = `${combo.name}-${entry}-p${phase}`;
      check(reached && !state.missing, `${name}: phase or viz missing`);
      if (state.missing) continue;
      check(state.step === 7 && state.phase === phase && state.finalPhase === 4 && state.counter === '07 / 09', `${name}: wrong identity`);
      check(state.aria === state.caption && !state.captionClipped, `${name}: ARIA or caption failed`);
      check(state.minFont >= 10, `${name}: minimum font ${state.minFont} on ${state.minFontText}`);
      check(!state.overlaps.length && !state.overflow.length && !state.pageOverflow, `${name}: geometry failed ${JSON.stringify({ overlaps: state.overlaps, overflow: state.overflow })}`);
      check(state.blueFills.every((fill) => fill !== 'rgb(0, 0, 0)') && state.orangeFills.every((fill) => fill !== 'rgb(0, 0, 0)'), `${name}: unresolved black fill`);
      const joined = state.texts.join(' ');
      for (const marker of (combo.lang === 'zh' ? zhPhaseMarkers : phaseMarkers)[phase]) check(joined.includes(marker), `${name}: missing ${marker}`);
      check(state.ceRecord === expectedRecords[phase], `${name}: wrong CE record ${state.ceRecord}`);
      if (phase > 0) {
        check(state.ceOperation !== previousOperation, `${name}: operation did not advance`);
        if (phase < 4) check(state.ceRecord !== previousRecord, `${name}: persistent CE record did not change`);
      }
      for (const banned of ['auxiliary tensor', 'aux[1]', 'non-per-token', 'backward', 'denominator']) check(!joined.includes(banned), `${name}: unexplained stage term ${banned}`);
      if (phase >= 3) check(state.blueFills.length > 0, `${name}: weighted blue object missing`);
      if (phase === 4) check(state.orangeFills.length > 0, `${name}: orange input object missing`);
      previousOperation = state.ceOperation;
      previousRecord = state.ceRecord;
      if (phase === 0 || phase === 4) writeFileSync(join(out, `${name}.png`), await page.screenshot());
      states.push({ name, combo: combo.name, entry, ...state });
    }
    await page.close();
  }

  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab(width === 1440 ? {} : { width, height: 844, mobile: true });
    check(await openStep(page, lang, 'direct'), `${lang}-${width}-deep: step did not open`);
    await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '4'`);
    await page.evaluate(`document.querySelector('button.deep')?.click()`);
    await sleep(500);
    const state = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body');
      const panel = document.querySelector('#deep-panel');
      const stage = ${inspect};
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        open: panel?.open,
        focusInside: panel?.contains(document.activeElement),
        text: body?.innerText || '',
        bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
        pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        katexOverflow: body ? [...body.querySelectorAll('.katex-display')].map((el) => Math.max(0, el.scrollWidth - el.clientWidth)) : [],
        tableOverflow: body ? [...body.querySelectorAll('table')].map((el) => { const r = el.getBoundingClientRect(), b = body.getBoundingClientRect(); return Math.max(0, r.right - b.right, b.left - r.left); }) : [],
        stageMinFont: stage.minFont,
        stageMinFontText: stage.minFontText,
      };
    })()`);
    const name = `${lang}-${width}-deep`;
    check(state.expanded === 'true' && state.open && state.focusInside, `${name}: drawer or focus did not open`);
    check(state.bodyOverflow <= 1 && state.pageOverflow <= 1, `${name}: body/page overflow ${state.bodyOverflow}/${state.pageOverflow}`);
    check(state.katexOverflow.every((value) => value <= 1) && state.tableOverflow.every((value) => value <= 1), `${name}: KaTeX or table overflow`);
    check(state.stageMinFont >= 10, `${name}: drawer-open stage font ${state.stageMinFont}`);
    for (const marker of ['num_tokens', '0.2', '0.5', '1.0', 'per-token', 'MTPLossAutoScaler', 'gpt_model.py:487-508', lang === 'zh' ? '接下来' : 'Next']) {
      check(state.text.includes(marker), `${name}: missing deep marker ${marker}`);
    }
    writeFileSync(join(out, `${name}.png`), await page.screenshot());
    await page.press('Escape');
    await sleep(150);
    const closed = await page.evaluate(`({ open: document.querySelector('#deep-panel')?.open, focus: document.activeElement === document.querySelector('button.deep') })`);
    check(!closed.open && closed.focus, `${name}: Escape or focus return failed`);
    deepStates.push({ name, ...state, closed });
    await page.close();
  }
} finally {
  browser.close();
}
writeFileSync(join(out, 'report.json'), JSON.stringify({ states, deepStates, failures }, null, 2) + '\n');
console.log(JSON.stringify({ stageStates: states.length, deepStates: deepStates.length, minStageFont: Math.min(...states.map((state) => state.minFont)), minDrawerOpenFont: Math.min(...deepStates.map((state) => state.stageMinFont)), failures }, null, 2));
process.exitCode = failures.length ? 1 : 0;
