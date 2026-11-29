// ML 15 chapter audit: 6 steps × {en-desktop, zh-desktop, zh-390} × {direct ?step=N, prev-step ArrowRight}.
// Two mechanism states per combo (early phase and settled final). Checks counter, data-animation-step,
// phase progression, min visible font, text overlap, SVG overflow; direct and prev final states must match.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';

const base = 'http://localhost:4335/learning-sglang/ml-sys/ch/15-memory-snapshot-debugging/';
const outDir = new URL('./ml15-audit/', import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });
const steps = [1, 2, 3, 4, 5, 6];
const viewports = [
  { name: 'en-desktop', lang: '', tab: {} },
  { name: 'zh-desktop', lang: '&lang=zh', tab: {} },
  { name: 'zh-390', lang: '&lang=zh', tab: { width: 390, height: 844, mobile: true } },
];
const earlyMs = 900; // phase 0, before the first 1000 ms tick
const settleMs = 6500; // phases at 1000 ms; final at 4000-5000 ms, lap restarts at 6800-8800 ms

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
    phase: Number(fig.dataset.animationPhase),
    finalPhase: Number(fig.dataset.animationFinalPhase),
    counter,
    textCount: texts.length,
    texts: texts.map((el) => el.textContent).join('|'),
    minFont: Math.round(minFont * 1000) / 1000,
    overlap,
    out,
  };
})()`;

const browser = await launch({ port: 0 });
const failures = [];
const report = [];
for (const step of steps) {
  const finals = {};
  for (const vp of viewports) {
    for (const entry of ['direct', 'prev']) {
      const page = await browser.tab(vp.tab);
      const url = `${base}?step=${step}${vp.lang}`;
      await page.goto(entry === 'direct' ? url : url.replace(`step=${step}`, `step=${step - 1}`));
      if (entry === 'prev') {
        if (step === 1) { await page.close(); continue; }
        await sleep(2000);
        await page.press('ArrowRight');
      }
      await sleep(earlyMs);
      const early = await page.evaluate(probe);
      await sleep(settleMs - earlyMs);
      const final = await page.evaluate(probe);
      const key = `s${step}/${vp.name}/${entry}`;
      report.push({ key, early: { ...early, texts: undefined }, final: { ...final, texts: undefined } });
      if (final.step !== String(step - 1)) failures.push(`${key}: data-animation-step=${final.step}, want ${step - 1}`);
      if (!final.counter.startsWith(`0${step} / 06`)) failures.push(`${key}: counter "${final.counter}"`);
      if (final.phase !== final.finalPhase) failures.push(`${key}: final phase ${final.phase} != ${final.finalPhase}`);
      if (final.textCount <= early.textCount && final.finalPhase > 1) failures.push(`${key}: texts ${early.textCount} -> ${final.textCount}, no reveal`);
      if (final.overlap > 0) failures.push(`${key}: ${final.overlap} text overlaps`);
      if (final.out > 0) failures.push(`${key}: ${final.out} texts past SVG edge`);
      if (final.minFont < 10) failures.push(`${key}: min font ${final.minFont} CSS px`);
      if (finals[vp.name] && finals[vp.name] !== final.texts) failures.push(`${key}: final state differs between entries`);
      finals[vp.name] = finals[vp.name] ?? final.texts;
      if (vp.name === 'zh-desktop' && entry === 'direct' && (step === 1 || step === 6)) {
        writeFileSync(`${outDir}zh-desktop-s${step}.png`, await page.screenshot());
      }
      if (vp.name === 'en-desktop' && entry === 'direct' && (step === 4 || step === 5)) {
        writeFileSync(`${outDir}en-desktop-s${step}.png`, await page.screenshot());
      }
      await page.close();
    }
  }
}
writeFileSync(`${outDir}report.json`, JSON.stringify({ failures, report }, null, 2));
await browser.close();
console.log(`${report.length} states probed`);
console.log(failures.length ? `FAILURES:\n${failures.join('\n')}` : 'ALL PASS');
process.exit(failures.length ? 1 : 0);
