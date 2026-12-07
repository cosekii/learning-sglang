// ML 13 Step 9: phase order, record slicing, stage geometry, colors and deep-drawer audit.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4785/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/ml13-overlong-response-audit';
const url = `${base}/ml-sys/ch/13-multi-turn-agent-rl/`;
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
  const records = [0, 1, 2].map((node) => [...svg.querySelectorAll('[data-mechanism="9"][data-node="' + node + '"] > [data-cell]')].filter((el) => opacity(el) >= 0.9).map((el) => el.getAttribute('data-cell')));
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
    records,
    minFont: sizes.length ? Math.min(...sizes.map((item) => item.size)) : 0,
    minFontText: sizes.sort((a, b) => a.size - b.size)[0]?.text || '',
    blueFills: fills('--accent-soft'),
    orangeFills: fills('--gen-soft'),
    overlaps, overflow,
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
    svgBottom: svgRect.bottom,
    svgHeight: svgRect.height,
    captionTop: caption?.getBoundingClientRect().top || 0,
    controlsBottom: document.querySelector('.controls')?.getBoundingClientRect().bottom || 0,
    viewportHeight: window.innerHeight,
    documentHeight: document.documentElement.scrollHeight,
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
  const target = `${url}?step=${entry === 'direct' ? 9 : 8}`;
  await page.goto(target);
  await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
  await page.goto(target);
  if (entry === 'previous') {
    await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '7'`);
    await page.press('ArrowRight');
  }
  return waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-step') === '8'`);
}

const markers = {
  en: [
    ['LONGER RESPONSE', '4 + 3 + 5 + 1 = 13'],
    ['SLICE AT 12', '13 tokens + 13 mask values'],
    ['[:12] → 12 tokens', 'drop C'],
    ['FOR TRAINING', '12 tokens · 12 mask values', 'no padding needed here', 'Next: where does one rollout step wait?'],
  ],
  zh: [
    ['更长的响应', '4 + 3 + 5 + 1 = 13'],
    ['在第 12 格切片', '13 个 token + 13 个 mask 值'],
    ['[:12] → 12 个 token', '丢弃 C'],
    ['交给训练', '12 个 token · 12 个 mask 值', '这里不需要 padding', 'rollout', '等待'],
  ],
};
const zhMobileMarkers = [
  ['更长的响应', '4 + 3 + 5 + 1 = 13'],
  ['切片 → 训练', '13 个 token + 13 个 mask 值'],
  ['切片 → 训练', '[:12] → 12 个 token', '丢弃 C'],
  ['切片 → 训练', '12 ID + mask · 无补格', 'response_length = 12', 'rollout', '等待'],
];
const browser = await launch({ width: 1440, height: 900 });
try {
  for (const combo of [
    { name: 'en-desktop', lang: 'en', vp: {} },
    { name: 'zh-desktop', lang: 'zh', vp: {} },
    { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
  ]) for (const entry of ['direct', 'previous']) {
    const page = await browser.tab(combo.vp);
    check(await openStep(page, combo.lang, entry), `${combo.name} ${entry}: Step 9 did not open`);
    for (let phase = 0; phase <= 3; phase++) {
      const reached = await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '${phase}'`);
      await sleep(400);
      const state = await page.evaluate(inspect);
      const name = `${combo.name}-${entry}-p${phase}`;
      check(reached && !state.missing, `${name}: phase or viz missing`);
      if (state.missing) continue;
      check(state.step === 9 && state.phase === phase && state.finalPhase === 3 && state.counter === '09 / 09', `${name}: wrong identity`);
      check(state.aria.includes(state.caption) && !state.captionClipped, `${name}: ARIA or caption failed`);
      check(state.minFont >= 10, `${name}: minimum font ${state.minFont} on ${state.minFontText}`);
      check(!state.overlaps.length && !state.overflow.length && !state.pageOverflow, `${name}: geometry failed ${JSON.stringify({ overlaps: state.overlaps, overflow: state.overflow })}`);
      check(state.blueFills.every((fill) => fill !== 'rgb(0, 0, 0)') && state.orangeFills.every((fill) => fill !== 'rgb(0, 0, 0)'), `${name}: unresolved black fill`);
      if (combo.name === 'zh-390') {
        check(state.captionTop >= state.svgBottom - 1, `${name}: caption starts inside the SVG`);
        check(state.controlsBottom <= state.viewportHeight + 1, `${name}: input, caption and controls do not fit one reading context ${JSON.stringify({ svgBottom: state.svgBottom, captionTop: state.captionTop, controlsBottom: state.controlsBottom, viewportHeight: state.viewportHeight })}`);
      }
      const joined = state.texts.join(' ');
      for (const marker of (combo.name === 'zh-390' ? zhMobileMarkers : markers[combo.lang])[phase]) check(joined.includes(marker), `${name}: missing ${marker}`);
      check(state.records[0].length === 26 && state.records[0].includes('C'), `${name}: input record is not 13 tokens plus 13 mask values`);
      const expectedSliceCells = phase === 1 ? 26 : phase >= 2 ? 24 : 0;
      check(state.records[1].length === expectedSliceCells, `${name}: slice record has ${state.records[1].length} cells, expected ${expectedSliceCells}`);
      check(state.records[1].includes('C') === (phase === 1), `${name}: C did not disappear at the slice`);
      check(state.records[2].length === (combo.name !== 'zh-390' && phase === 3 ? 24 : 0), `${name}: output record is incomplete`);
      if (phase >= 2) check(!state.records[1].includes('C') && !state.records[2].includes('C'), `${name}: C survived the output slice`);
      if (phase >= 1) check(state.orangeFills.length > 0, `${name}: dropped-C swatch has no visible object`);
      if (phase === 0 || phase === 3) writeFileSync(join(out, `${name}.png`), await page.screenshot());
      states.push({ name, combo: combo.name, entry, ...state });
    }
    await page.close();
  }

  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab(width === 1440 ? {} : { width, height: 844, mobile: true });
    check(await openStep(page, lang, 'direct'), `${lang}-${width}-deep: step did not open`);
    await waitFor(page, `document.querySelector('.viz')?.getAttribute('data-animation-phase') === '3'`);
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
    for (const marker of ['[: self.response_length]', '13', '12', 'response_length', 'ToolAgentLoop', lang === 'zh' ? '第 14 章第 1 步' : 'Chapter 14 Step 1', lang === 'zh' ? '接下来' : 'Next']) {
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
