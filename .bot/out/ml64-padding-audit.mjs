// Verify ML-64's constructed raw-padding premise and the existing padding animation.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4462/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/ml64-padding-audit';
mkdirSync(out, { recursive: true });
const failures = [];
const stageStates = [];
const deepStates = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const urlFor = (step) => `${base}/ml-sys/ch/13-multi-turn-agent-rl/?step=${step}`;
const waitFor = (page, step, phase) => page.evaluate(`new Promise((resolve, reject) => {
  const deadline = Date.now() + 20000;
  const poll = () => {
    const root = document.querySelector('.viz');
    const phaseNow = Number(root?.getAttribute('data-animation-phase'));
    if (root?.getAttribute('data-animation-step') === '${step}' && phaseNow === ${phase}) return resolve(true);
    if (Date.now() > deadline) return reject(new Error('phase wait timed out'));
    setTimeout(poll, 30);
  };
  poll();
})`);
const capture = (page, name, phase) => page.evaluate(`(() => {
  const root = document.querySelector('.viz');
  const svg = root.querySelector('svg');
  const visibleTexts = [...svg.querySelectorAll('text')].filter((el) => {
    const style = getComputedStyle(el);
    return el.getClientRects().length && style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0 && el.textContent.trim();
  }).map((el) => {
    const box = el.getBoundingClientRect();
    const svgBox = svg.getBoundingClientRect();
    return {
      text: el.textContent.trim(),
      left: box.left, right: box.right, top: box.top, bottom: box.bottom,
      font: parseFloat(getComputedStyle(el).fontSize) * svgBox.width / svg.viewBox.baseVal.width,
      outside: box.left < svgBox.left - 1 || box.right > svgBox.right + 1,
    };
  });
  const overlaps = [];
  for (let i = 0; i < visibleTexts.length; i++) for (let j = i + 1; j < visibleTexts.length; j++) {
    const a = visibleTexts[i], b = visibleTexts[j];
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) overlaps.push([a.text, b.text]);
  }
  const cells = [...svg.querySelectorAll('[data-cell]')].map((el) => {
    const box = el.getBoundingClientRect();
    return { label: el.getAttribute('data-cell'), tone: el.getAttribute('data-tone'), left: box.left, top: box.top };
  });
  return {
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ''),
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    text: svg.textContent.replace(/\\s+/g, ' ').trim(),
    cells,
    minFont: Math.min(...visibleTexts.map((item) => item.font)),
    outside: visibleTexts.filter((item) => item.outside).map((item) => item.text),
    overlaps,
    pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  };
})()`).then((state) => ({ name, expectedPhase: phase, ...state }));

let browser;
try {
  browser = await launch({ width: 1440, height: 900 });
  for (const [lang, width] of [['en', 1440], ['zh', 1440], ['zh', 390]]) for (const entry of ['direct', 'previous']) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
    const startStep = entry === 'direct' ? 8 : 7;
    const url = urlFor(startStep);
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
    await page.goto(url);
    await waitFor(page, startStep - 1, startStep === 8 ? 0 : 4);
    if (entry === 'previous') await page.press('ArrowRight');
    await waitFor(page, 7, 0);
    await sleep(400);
    const first = await capture(page, `s8-${lang}-${width}-${entry}-p0`, 0);
    writeFileSync(join(out, `${first.name}.png`), await page.screenshot());
    stageStates.push(first);
    await waitFor(page, 7, 3);
    await sleep(180);
    const final = await capture(page, `s8-${lang}-${width}-${entry}-p3`, 3);
    writeFileSync(join(out, `${final.name}.png`), await page.screenshot());
    stageStates.push(final);
    await page.close();
  }

  for (const lang of ['en', 'zh']) for (const width of [1440, 360, 390, 430]) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 1400, mobile: width !== 1440 });
    const url = urlFor(8);
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
    await page.goto(url);
    await waitFor(page, 7, 3);
    await page.evaluate(`(() => { const button = document.querySelector('button.deep'); if (button?.getAttribute('aria-expanded') !== 'true') button.click(); })()`);
    await sleep(350);
    const name = `s8-${lang}-${width}-deep`;
    const state = await page.evaluate(`(() => {
      const body = document.querySelector('.deep-body');
      const dialog = document.querySelector('dialog.deep-panel');
      const svg = document.querySelector('.viz svg');
      const sizes = [...svg.querySelectorAll('text')].filter((el) => {
        const style = getComputedStyle(el);
        return el.getClientRects().length && style.display !== 'none' && style.visibility !== 'hidden' && Number(style.opacity) > 0 && el.textContent.trim();
      }).map((el) => parseFloat(getComputedStyle(el).fontSize) * svg.getBoundingClientRect().width / svg.viewBox.baseVal.width);
      return {
        expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
        text: body?.textContent.replace(/\\s+/g, ' ').trim() || '',
        overflow: body ? body.scrollWidth - body.clientWidth : null,
        pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        wide: body ? [...body.querySelectorAll('*')].filter((el) => {
          const style = getComputedStyle(el);
          return style.display !== 'none' && style.visibility !== 'hidden' && !el.closest('.katex-mathml');
        }).map((el) => ({
          tag: el.tagName,
          className: String(el.className),
          text: el.textContent?.replace(/\\s+/g, ' ').trim().slice(0, 180),
          scroll: el.scrollWidth - el.clientWidth,
          right: el.getBoundingClientRect().right - body.getBoundingClientRect().right,
        })).filter((item) => item.scroll > 1 || item.right > 1).sort((a, b) => b.right - a.right).slice(0, 20) : [],
        rawMath: body?.textContent.includes('$$') || false,
        katexErrors: document.querySelectorAll('.deep-body .katex-error').length,
        focusInside: Boolean(dialog?.contains(document.activeElement)),
        minFont: Math.min(...sizes),
      };
    })()`);
    check(state.expanded === 'true' && state.focusInside, `${name}: drawer identity or focus failed`);
    const required = lang === 'en'
      ? ['assumes that the tokenizer', 'pad ID is 0', 'With a nonzero pad ID', 'formula lines limit the raw mask', 'zero padding values to this constructed example']
      : ['假设 tokenizer 的 pad ID 是 0', '如果 pad ID 不是 0', '公式行先把原始 mask 的 padding 为 0 限定为本构造例'];
    for (const text of required) check(state.text.includes(text), `${name}: missing ${text}`);
    check(state.overflow <= 1 && !state.pageOverflow && !state.rawMath && !state.katexErrors, `${name}: rendering failed ${JSON.stringify({ ...state, text: undefined })}`);
    check(state.minFont >= 10, `${name}: stage font ${state.minFont}`);
    writeFileSync(join(out, `${name}.png`), await page.screenshot());
    const tabStops = [];
    for (let i = 0; i < 6; i++) {
      await page.press('Tab');
      tabStops.push(await page.evaluate(`document.querySelector('dialog.deep-panel')?.contains(document.activeElement)`));
    }
    await page.press('Escape');
    await sleep(120);
    const closed = await page.evaluate(`({ expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), focusReturned: document.activeElement === document.querySelector('button.deep') })`);
    check(tabStops.every(Boolean), `${name}: Tab escaped ${JSON.stringify(tabStops)}`);
    check(closed.expanded === 'false' && closed.focusReturned, `${name}: close failed ${JSON.stringify(closed)}`);
    deepStates.push({ name, ...state, text: undefined, tabStops, closed });
    await page.close();
  }
} finally {
  browser?.close();
}

for (const state of stageStates) {
  check(state.counter === '08/08' && state.step === 7 && state.phase === state.expectedPhase && state.finalPhase === 3, `${state.name}: wrong identity`);
  check(state.minFont >= 10 && !state.pageOverflow && !state.outside.length && !state.overlaps.length, `${state.name}: layout failed ${JSON.stringify({ minFont: state.minFont, pageOverflow: state.pageOverflow, outside: state.outside, overlaps: state.overlaps })}`);
  const premise = state.name.startsWith('s8-en')
    ? 'raw padding value = 0 in this constructed example'
    : state.name.includes('-390-') ? '本例的原始 padding 值 = 0' : '本构造例的原始 padding 值 = 0';
  check(state.text.includes(premise), `${state.name}: missing constructed raw-padding premise`);
  const blue = state.cells.filter((cell) => cell.tone === 'blue').length;
  const orange = state.cells.filter((cell) => cell.tone === 'orange').length;
  if (state.expectedPhase === 0) check(state.cells.length === 19 && blue === 19 && orange === 0, `${state.name}: wrong initial cells ${state.cells.length}/${blue}/${orange}`);
  else check(state.cells.length === 48 && blue === 33 && orange === 15, `${state.name}: wrong final cells ${state.cells.length}/${blue}/${orange}`);
}
for (const [lang, width] of [['en', 1440], ['zh', 1440], ['zh', 390]]) {
  const direct = stageStates.find((state) => state.name === `s8-${lang}-${width}-direct-p3`);
  const previous = stageStates.find((state) => state.name === `s8-${lang}-${width}-previous-p3`);
  check(direct && previous && direct.text === previous.text && JSON.stringify(direct.cells) === JSON.stringify(previous.cells), `${lang}-${width}: direct and previous final states differ`);
}
const report = {
  failures,
  stageStateCount: stageStates.length,
  deepStateCount: deepStates.length,
  mechanismTransitions: stageStates.filter((state) => state.expectedPhase === 0).length,
  minFont: Math.min(...stageStates.map((state) => state.minFont), ...deepStates.map((state) => state.minFont)),
  stageStates,
  deepStates,
};
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ failures, stageStateCount: stageStates.length, deepStateCount: deepStates.length, mechanismTransitions: report.mechanismTransitions, minFont: report.minFont, report: join(out, 'report.json') }, null, 2));
if (failures.length || stageStates.length !== 12 || deepStates.length !== 8) process.exit(1);
