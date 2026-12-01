// Measure the ML-54 ITL arrows in real rendered SVGs.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4363/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/ml54-arrow-audit';
mkdirSync(out, { recursive: true });
const states = [];
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
const near = (actual, expected) => Math.abs(actual - expected) < 0.02;
let browser;
try {
  browser = await launch({ width: 1440, height: 900 });
  for (const lang of ['en', 'zh']) for (const width of [1440, 390]) for (const entry of ['direct', 'previous']) {
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width !== 1440 });
    const startStep = entry === 'direct' ? 2 : 1;
    const url = `${base}/ml-sys/ch/01-measure-inference/?step=${startStep}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
    await page.goto(url);
    await sleep(650);
    if (entry === 'previous') await page.press('ArrowRight');
    await page.evaluate(`new Promise((resolve, reject) => {
      const deadline = Date.now() + 20000;
      const check = () => {
        const root = document.querySelector('.viz');
        if (root?.getAttribute('data-animation-step') === '1' && root?.getAttribute('data-animation-phase') === root?.getAttribute('data-animation-final-phase')) return resolve(true);
        if (Date.now() > deadline) return reject(new Error('final phase wait timed out'));
        setTimeout(check, 40);
      };
      check();
    })`);
    await sleep(120);
    const state = await page.evaluate(`(() => {
      const root = document.querySelector('.viz');
      const svg = root.querySelector('svg');
      const lengths = [...svg.querySelectorAll('line[marker-end="url(#ttft-arrow)"]')].map((line) => ({
        x1: Number(line.getAttribute('x1')), x2: Number(line.getAttribute('x2')),
        y1: Number(line.getAttribute('y1')), y2: Number(line.getAttribute('y2')),
      }));
      const sizes = [...svg.querySelectorAll('text')].filter((el) => {
        const style = getComputedStyle(el);
        return el.getClientRects().length && style.visibility !== 'hidden' && style.display !== 'none' && Number(style.opacity) > 0 && el.textContent.trim();
      }).map((el) => parseFloat(getComputedStyle(el).fontSize) * svg.getBoundingClientRect().width / svg.viewBox.baseVal.width);
      return {
        counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ''),
        phase: Number(root.getAttribute('data-animation-phase')),
        finalPhase: Number(root.getAttribute('data-animation-final-phase')),
        lengths,
        text: svg.textContent.replace(/\\s+/g, ' ').trim(),
        minFont: Math.round(Math.min(...sizes) * 1000) / 1000,
        pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
      };
    })()`);
    const name = `s2-${lang}-${width}-${entry}`;
    const desktop = width === 1440;
    const actual = state.lengths.map((line) => Math.round((desktop ? Math.abs(line.x2 - line.x1) : Math.abs(line.y2 - line.y1)) * 1000) / 1000);
    const expected = desktop ? [70, 34, 106] : [50.333, 30.667, 70];
    check(state.counter === '02/08' && state.phase === 4 && state.finalPhase === 4, `${name}: wrong identity ${JSON.stringify(state)}`);
    check(actual.length === 3 && actual.every((value, i) => near(value, expected[i])), `${name}: arrow lengths ${JSON.stringify(actual)} != ${JSON.stringify(expected)}`);
    check(new Set(actual).size === 3, `${name}: arrows are equal length`);
    check(state.text.includes('arrows to scale') || state.text.includes('箭头长按比例'), `${name}: scale legend missing`);
    check(state.minFont >= 10 && !state.pageOverflow, `${name}: presentation failed ${JSON.stringify({ minFont: state.minFont, pageOverflow: state.pageOverflow })}`);
    writeFileSync(join(out, `${name}.png`), await page.screenshot());
    states.push({ name, counter: state.counter, phase: state.phase, finalPhase: state.finalPhase, lengths: actual, expected, minFont: state.minFont, pageOverflow: state.pageOverflow });
    await page.close();
  }
} finally {
  browser?.close();
}
for (const lang of ['en', 'zh']) for (const width of [1440, 390]) {
  const direct = states.find((state) => state.name === `s2-${lang}-${width}-direct`);
  const previous = states.find((state) => state.name === `s2-${lang}-${width}-previous`);
  check(direct && previous && JSON.stringify(direct.lengths) === JSON.stringify(previous.lengths), `${lang}-${width}: direct and previous lengths differ`);
}
const report = { failures, stateCount: states.length, states };
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ failures, stateCount: states.length, report: join(out, 'report.json') }, null, 2));
if (failures.length || states.length !== 8) process.exit(1);
