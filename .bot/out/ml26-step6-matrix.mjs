// ML-26 entry matrix: ML 05 Step 6, direct vs previous-step entry, en/zh desktop + zh 390px.
// Settle, then read counter, data-animation-step, visible stage texts, min font size,
// text-overlap and SVG-overflow counts. Direct and prev-entry final states must match.
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = 'http://localhost:4326/learning-sglang/ml-sys/ch/05-distributed-serving/';
const combos = [
  { name: 'en-desktop', url: `${base}?step=6`, tab: {} },
  { name: 'zh-desktop', url: `${base}?step=6&lang=zh`, tab: {} },
  { name: 'zh-390', url: `${base}?step=6&lang=zh`, tab: { width: 390, height: 844, mobile: true } },
];
const settleMs = 7500; // 6 phases * 1000 ms; final phase reached at 5 s, plus margin

const probe = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig.querySelector('svg');
  const counter = document.querySelector('.counter, [class*="counter"]')?.textContent?.trim() ?? '';
  const texts = [...svg.querySelectorAll('text')].filter((el) => {
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  });
  const svgRect = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const scale = svgRect.width / vb.width;
  let minFont = Infinity;
  const boxes = texts.map((el) => {
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * scale);
    return { r: el.getBoundingClientRect() };
  });
  let overlap = 0, out = 0;
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i].r;
    if (a.left < svgRect.left - 1 || a.right > svgRect.right + 1) out++;
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j].r;
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlap++;
    }
  }
  return {
    step: fig.dataset.animationStep,
    phase: fig.dataset.animationPhase,
    finalPhase: fig.dataset.animationFinalPhase,
    counter,
    texts: texts.map((el) => el.textContent).join('|'),
    minFont: Math.round(minFont * 1000) / 1000,
    overlap,
    out,
  };
})()`;

const browser = await launch({ port: 0 });
const failures = [];
const finals = {};
for (const combo of combos) {
  for (const entry of ['direct', 'prev']) {
    const page = await browser.tab(combo.tab);
    await page.goto(entry === 'direct' ? combo.url : combo.url.replace('step=6', 'step=5'));
    if (entry === 'prev') { await sleep(2000); await page.press('ArrowRight'); }
    await sleep(settleMs);
    const state = await page.evaluate(probe);
    const key = `${combo.name}/${entry}`;
    console.log(key, JSON.stringify({ ...state, texts: undefined }));
    if (state.step !== '5') failures.push(`${key}: data-animation-step=${state.step}, want 5`);
    if (state.phase !== state.finalPhase) failures.push(`${key}: phase ${state.phase} != final ${state.finalPhase}`);
    if (state.overlap > 0) failures.push(`${key}: ${state.overlap} text overlaps`);
    if (state.out > 0) failures.push(`${key}: ${state.out} texts past SVG edge`);
    if (state.minFont < 10) failures.push(`${key}: min font ${state.minFont} CSS px`);
    if (finals[combo.name] && finals[combo.name] !== state.texts) failures.push(`${key}: final state differs between entries`);
    finals[combo.name] = finals[combo.name] ?? state.texts;
    await page.close();
  }
}
await browser.close();
console.log(failures.length ? `FAILURES:\n${failures.join('\n')}` : 'ALL PASS');
process.exit(failures.length ? 1 : 0);
