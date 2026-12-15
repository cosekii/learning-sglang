// Voxt-04 / Voxt-206 gate for Inside Voxt Ch.4 Steps 3/4/5 on phones.
// Reads the live final-phase DOM at 360/390/430 px (Chinese) and 390 px (English),
// plus Step 4's scan phase, and fails when a state is missing, text overlaps or
// leaves the SVG, a visible glyph is under 10 CSS px, the step controls fall past
// the 844 px reading budget, or Step 4 drops the pause range, the per-piece limit
// or the representative/sample qualification. Writes the exact report schema.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/voxt04-geometry-probe';
mkdirSync(out, { recursive: true });
const BUDGET = 844;

const read = `(() => {
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { top: +b.top.toFixed(2), bottom: +b.bottom.toFixed(2), height: +b.height.toFixed(2), left: +b.left.toFixed(2), right: +b.right.toFixed(2), width: +b.width.toFixed(2) }; };
  const viz = document.querySelector('.viz');
  const svg = viz?.querySelector('svg');
  if (!svg) return { missing: true };
  const box = svg.getBoundingClientRect();
  const visible = (el) => {
    if (!el.textContent.trim()) return false;
    for (let n = el; n && n !== svg; n = n.parentElement) {
      const st = getComputedStyle(n);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) < 0.02) return false;
    }
    const b = el.getBoundingClientRect();
    return b.width > 0 && b.height > 0;
  };
  const texts = [...svg.querySelectorAll('text')].filter(visible).map((el) => {
    const b = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    const size = ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : null;
    return { text: el.textContent.trim().replace(/\\s+/g, ' '), x: b.left - box.left, y: b.top - box.top, w: b.width, h: b.height, size };
  });
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (ox > 1 && oy > 1) overlaps.push({ a: a.text.slice(0, 40), b: b.text.slice(0, 40), ox: +ox.toFixed(1), oy: +oy.toFixed(1) });
  }
  const outOfBounds = texts.filter((t) => t.x < -1 || t.x + t.w > box.width + 1).map((t) => t.text.slice(0, 48));
  return {
    step: Number(viz.getAttribute('data-animation-step')),
    phase: Number(viz.getAttribute('data-animation-phase')),
    finalPhase: Number(viz.getAttribute('data-animation-final-phase')),
    controlsBottom: r(document.querySelector('.controls'))?.bottom ?? null,
    svgHeight: r(svg)?.height ?? null,
    captionTop: r(document.querySelector('.caption'))?.top ?? null,
    documentHeight: document.documentElement.scrollHeight,
    minFont: texts.length ? +Math.min(...texts.map((t) => t.size)).toFixed(2) : null,
    overlaps, outOfBounds,
    texts: texts.map((t) => t.text),
  };
})()`;

async function waitPhase(page, index, k) {
  const end = Date.now() + 25000;
  while (Date.now() < end) {
    const s = await page.evaluate(read);
    if (s && !s.missing && s.step === index && s.phase === k) { await sleep(300); const t = await page.evaluate(read); if (t && !t.missing && t.step === index && t.phase === k) return t; }
    await sleep(50);
  }
  return null;
}
async function waitFinal(page, index) {
  const end = Date.now() + 25000;
  while (Date.now() < end) {
    const s = await page.evaluate(read);
    if (s && !s.missing && s.step === index && s.phase === s.finalPhase) { await sleep(250); const t = await page.evaluate(read); if (t && !t.missing && t.step === index && t.phase === t.finalPhase) return t; }
    await sleep(50);
  }
  return null;
}
const has = (snap, re) => !!(snap && snap.texts.some((t) => re.test(t)));

const views = [];
for (const width of [360, 390, 430]) views.push({ lang: 'zh', width });
views.push({ lang: 'en', width: 390 });

const stepProblems = (view, step, s, scan) => {
  const p = [];
  if (!s) { p.push('final state missing'); return p; }
  if (s.controlsBottom === null || s.controlsBottom > BUDGET) p.push(`controls bottom ${s.controlsBottom} past ${BUDGET}`);
  if (s.minFont === null || s.minFont < 10) p.push(`visible SVG text below 10 CSS px: ${s.minFont}`);
  if (s.overlaps.length) p.push(`text overlap: ${JSON.stringify(s.overlaps.slice(0, 2))}`);
  if (s.outOfBounds.length) p.push(`text past the SVG edge: ${JSON.stringify(s.outOfBounds.slice(0, 2))}`);
  if (step === 4) {
    if (!scan) p.push('scan phase missing');
    else {
      if (scan.minFont !== null && scan.minFont < 10) p.push(`scan text below 10 CSS px: ${scan.minFont}`);
      if (scan.overlaps.length) p.push(`scan text overlap: ${JSON.stringify(scan.overlaps.slice(0, 2))}`);
      if (scan.outOfBounds.length) p.push(`scan text past the SVG edge: ${JSON.stringify(scan.outOfBounds.slice(0, 2))}`);
      if (!has(scan, /SAMPLE 100 ms WINDOWS|REPRESENTATIVE 100 ms WINDOWS|代表性 100 ms 窗/)) p.push('scan frame lost the representative/sample qualification');
    }
    if (!has(s, /8\.5–8\.8 s|8\.5–8\.8 秒/)) p.push('final frame lost the 8.5–8.8 s pause range');
    if (!has(s, /EACH FITS THE 9-SECOND LIMIT|每块都不超过 9 秒上限/)) p.push('final frame lost the per-piece limit statement');
    if (!has(s, /quietest window: 8\.7 s|最安静的窗：8\.7 秒/)) p.push('final frame lost the winning window energy');
    if (!has(s, /8\.6 s is also 9|8\.6 秒也是 9/)) p.push('final frame lost the 8.6 s tie evidence');
  }
  return p;
};

const browser = await launch({ width: 390, height: 844 });
const keep = setInterval(() => {}, 1000);
const cases = [];
let failures = 0;
try {
  for (const v of views) {
    for (const step of [3, 4, 5]) {
      const page = await browser.tab({ width: v.width, height: 844, mobile: true });
      const url = `${base}/voxt/ch/speech-recognition-routes/?step=${step}`;
      await page.goto(url);
      await page.evaluate(`localStorage.setItem('lang','${v.lang}'); localStorage.setItem('deep','0')`);
      await page.goto(url);
      const s = await waitFinal(page, step - 1);
      if (s) writeFileSync(`${out}/s${step}-${v.lang}-${v.width}.png`, await page.screenshot());
      const scan = step === 4 ? await waitPhase(page, 3, 2) : null;
      const problems = stepProblems(v, step, s, scan);
      if (problems.length) failures++;
      cases.push({
        lang: v.lang, width: v.width, step,
        controlsBottom: s?.controlsBottom ?? null,
        svgHeight: s?.svgHeight ?? null,
        captionTop: s?.captionTop ?? null,
        documentHeight: s?.documentHeight ?? null,
        minFont: s?.minFont ?? null,
        overlaps: s?.overlaps ?? null,
        outOfBounds: s?.outOfBounds ?? null,
        scanOverlaps: scan?.overlaps ?? null,
        scanOutOfBounds: scan?.outOfBounds ?? null,
        problems,
      });
      await page.close();
    }
  }
} finally {
  clearInterval(keep);
  await browser.close();
}

if (cases.length !== 12) failures++;
const scanCases = cases.filter((c) => c.step === 4);
if (scanCases.length !== 4 || scanCases.some((c) => c.scanOverlaps === null)) failures++;

writeFileSync(`${out}/report.json`, JSON.stringify({ failures, cases: cases.map((c) => ({
  lang: c.lang, width: c.width, step: c.step,
  controlsBottom: c.controlsBottom, svgHeight: c.svgHeight, captionTop: c.captionTop,
  documentHeight: c.documentHeight, minFont: c.minFont,
  overlaps: c.overlaps, outOfBounds: c.outOfBounds,
  scanOverlaps: c.scanOverlaps, scanOutOfBounds: c.scanOutOfBounds,
})) }, null, 2));
console.log(JSON.stringify({ failures, cases: cases.map((c) => ({ lang: c.lang, width: c.width, step: c.step, controlsBottom: c.controlsBottom, minFont: c.minFont, problems: c.problems })) }, null, 2));
if (failures) process.exit(1);
