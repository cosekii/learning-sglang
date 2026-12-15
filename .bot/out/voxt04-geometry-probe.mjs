// Phone vertical-budget + geometry probe for Inside Voxt Ch.4 Steps 3/4/5 (Voxt-04 / Voxt-206).
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4329/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/voxt04-geometry-probe';
mkdirSync(out, { recursive: true });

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
    if (ox > 1 && oy > 1) overlaps.push({ a: a.text.slice(0, 32), b: b.text.slice(0, 32), ox: +ox.toFixed(1), oy: +oy.toFixed(1) });
  }
  const outOfBounds = texts.filter((t) => t.x < -1 || t.x + t.w > box.width + 1).map((t) => t.text.slice(0, 40));
  return {
    step: Number(viz.getAttribute('data-animation-step')),
    phase: Number(viz.getAttribute('data-animation-phase')),
    finalPhase: Number(viz.getAttribute('data-animation-final-phase')),
    inner: { h: window.innerHeight, w: window.innerWidth },
    docH: document.documentElement.scrollHeight,
    svg: r(svg), caption: r(document.querySelector('.caption')), controls: r(document.querySelector('.controls')),
    controlsBottom: r(document.querySelector('.controls'))?.bottom ?? null,
    overlaps, outOfBounds,
    minFont: texts.length ? +Math.min(...texts.map((t) => t.size)).toFixed(2) : null,
    texts: texts.map((t) => t.text),
  };
})()`;

async function waitPhase(page, index, k) {
  const end = Date.now() + 25000;
  while (Date.now() < end) {
    const s = await page.evaluate(read);
    if (s && !s.missing && s.step === index && s.phase === k) { await sleep(300); const t = await page.evaluate(read); if (t && t.step === index && t.phase === k) return t; }
    await sleep(50);
  }
  return null;
}
async function waitFinal(page, index) {
  const end = Date.now() + 25000;
  while (Date.now() < end) {
    const s = await page.evaluate(read);
    if (s && !s.missing && s.step === index && s.phase === s.finalPhase) { await sleep(250); const t = await page.evaluate(read); if (t && t.step === index && t.phase === t.finalPhase) return t; }
    await sleep(50);
  }
  return null;
}

const views = [];
for (const width of [360, 390, 430]) views.push({ lang: 'zh', width });
views.push({ lang: 'en', width: 390 });

const browser = await launch({ width: 390, height: 844 });
const keep = setInterval(() => {}, 1000);
const results = [];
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
      // Step 4's scan phase too (phase 2)
      let scan = null;
      if (step === 4) scan = await waitPhase(page, 3, 2);
      results.push({ lang: v.lang, width: v.width, step, final: s && { controlsBottom: s.controlsBottom, svgH: s.svg?.height, captionTop: s.caption?.top, docH: s.docH, minFont: s.minFont, overlaps: s.overlaps, outOfBounds: s.outOfBounds, texts: s.texts }, scan: scan && { phase: scan.phase, overlaps: scan.overlaps, outOfBounds: scan.outOfBounds, minFont: scan.minFont } });
      await page.close();
    }
  }
} finally {
  clearInterval(keep);
  await browser.close();
}
console.log(JSON.stringify(results, null, 2));
