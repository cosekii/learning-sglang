// Probe: ML-54 — ch 01 Step 2/3 arrows follow the shared time scale.
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const BASE = 'http://localhost:4321/learning-sglang/ml-sys/ch/01-measure-inference/';
const failures = [];
const check = (name, cond, detail) => {
  if (!cond) failures.push(`${name}: ${detail}`);
  console.log(`${cond ? 'ok' : 'FAIL'} ${name} ${detail}`);
};

const ARROWS_DESKTOP = `JSON.stringify([...document.querySelectorAll('svg line[marker-end]')]
  .map((l) => ({ x1: +l.getAttribute('x1'), x2: +l.getAttribute('x2'), y: +l.getAttribute('y1') }))
  .filter((a) => a.y === 135).map((a) => +(a.x2 - a.x1).toFixed(1)))`;
const ARROWS_PHONE = `JSON.stringify([...document.querySelectorAll('svg line[marker-end]')]
  .map((l) => ({ y1: +l.getAttribute('y1'), y2: +l.getAttribute('y2'), x: +l.getAttribute('x1') }))
  .filter((a) => a.x === 130).map((a) => +(a.y2 - a.y1).toFixed(1)))`;
const OVERLAP = `JSON.stringify((() => {
  const els = [...document.querySelectorAll('svg text')].filter((t) => t.getBoundingClientRect().width > 0);
  const bad = [];
  for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) {
    const a = els[i].getBoundingClientRect(), b = els[j].getBoundingClientRect();
    if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1)
      bad.push(els[i].textContent + ' / ' + els[j].textContent);
  }
  return bad;
})())`;

const browser = await launch({ port: 0 });
try {
  // Desktop, step 2 (index 1), settled past the final phase (5 × 900 ms + transitions).
  const desk = await browser.tab({});
  await desk.goto(`${BASE}?step=2`);
  await sleep(5200);
  const dArrows = JSON.parse(await desk.evaluate(ARROWS_DESKTOP));
  check('desktop arrow count', dArrows.length === 3, JSON.stringify(dArrows));
  check('desktop arrows 70/34/106', JSON.stringify(dArrows) === JSON.stringify([70, 34, 106]), JSON.stringify(dArrows));
  const dOverlap = JSON.parse(await desk.evaluate(OVERLAP));
  check('desktop no text overlap', dOverlap.length === 0, JSON.stringify(dOverlap));
  await desk.close();

  const phone = await browser.tab({ width: 390, height: 780, mobile: true });
  await phone.goto(`${BASE}?step=2&lang=zh`);
  await sleep(5200);
  const pArrows = JSON.parse(await phone.evaluate(ARROWS_PHONE));
  const expected = [25, 20, 30].map((g) => +(g * (295 / 75) - 48).toFixed(1));
  check('phone arrow count', pArrows.length === 3, JSON.stringify(pArrows));
  check('phone arrows proportional', JSON.stringify(pArrows) === JSON.stringify(expected), `${JSON.stringify(pArrows)} vs ${JSON.stringify(expected)}`);
  const pOverlap = JSON.parse(await phone.evaluate(OVERLAP));
  check('phone no text overlap', pOverlap.length === 0, JSON.stringify(pOverlap));
  await phone.close();
} finally {
  await browser.close();
}
console.log(failures.length ? `FAILURES: ${failures.length}` : 'ALL PASS');
process.exit(failures.length ? 1 : 0);
