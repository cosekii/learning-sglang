// Voxt Ch.12 desktop/phone font, overlap and bounds probe.
// For every step and phase, records visible SVG text: effective CSS px,
// pairwise text-text overlap, and text outside the viewBox.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4401/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/voxt12-font-probe';
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/meeting-capture-modes/`;
const views = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900 },
  { name: 'en-390', lang: 'en', width: 390, height: 844, mobile: true },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];

const readState = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!root || !svg) return { missing: true };
  const vb = svg.viewBox.baseVal;
  const visible = (el) => {
    if (!el.textContent.trim()) return false;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.01) return false;
    }
    return el.getBoundingClientRect().width > 0;
  };
  const boxes = [...svg.querySelectorAll('text')].filter(visible).map((el) => {
    const b = el.getBBox();
    const cs = getComputedStyle(el);
    const m = el.getScreenCTM();
    return {
      txt: el.textContent.trim().slice(0, 60),
      cls: el.getAttribute('class') || '',
      l: b.x, t: b.y, r: b.x + b.width, b: b.y + b.height,
      cssPx: m ? parseFloat(cs.fontSize) * Math.hypot(m.a, m.b) : 0,
    };
  });
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    final: Number(root.getAttribute('data-animation-final-phase')),
    W: vb.width, H: vb.height,
    lang: document.documentElement.dataset.lang,
    boxes,
  };
})()`;

function overlapArea(a, b) {
  const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
  const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
  return w > 0.5 && h > 0.5 ? { w, h } : null;
}

const browser = await launch({ port: 9333 });
const results = [];
let failures = 0;
try {
  for (const view of views) {
    const page = await browser.tab(view);
    try {
      for (let s = 1; s <= 7; s++) {
        await page.goto(`${chapter}?lang=${view.lang}&step=${s}`);
        await sleep(900);
        const seen = new Map();
        for (let i = 0; i < 60; i++) {
          const st = await page.evaluate(readState);
          if (st.missing) throw new Error('no viz');
          if (!seen.has(st.phase)) seen.set(st.phase, st);
          if (st.phase === st.final && i > 2) break;
          await sleep(250);
        }
        for (const st of seen.values()) {
          const low = st.boxes.filter((x) => x.cssPx < 10 - 1e-6);
          const outside = st.boxes.filter((x) => x.l < -0.5 || x.r > st.W + 0.5 || x.t < -0.5 || x.b > st.H + 0.5);
          const overlaps = [];
          for (let i = 0; i < st.boxes.length; i++) {
            for (let j = i + 1; j < st.boxes.length; j++) {
              const a = overlapArea(st.boxes[i], st.boxes[j]);
              if (a) overlaps.push({ a: st.boxes[i].txt, b: st.boxes[j].txt, w: +a.w.toFixed(2), h: +a.h.toFixed(2) });
            }
          }
          const entry = { view: view.name, step: st.step, phase: st.phase, final: st.final, min: Math.min(...st.boxes.map((x) => x.cssPx)), low, outside, overlaps };
          results.push(entry);
          if (low.length || outside.length || overlaps.length) {
            failures++;
            console.log(view.name, `s${st.step} p${st.phase}/${st.final}`, 'min', entry.min.toFixed(3),
              'low', low.map((x) => `${x.cssPx.toFixed(2)}:${x.txt}`).join(' | '),
              'outside', outside.map((x) => x.txt).join(' | '),
              'overlaps', overlaps.map((x) => `${x.a}/${x.b}`).join(' | '));
          }
        }
      }
      const minAll = Math.min(...results.filter((r) => r.view === view.name).map((r) => r.min));
      console.log(view.name, 'states', results.filter((r) => r.view === view.name).length, 'global min', minAll.toFixed(3));
    } finally { await page.close(); }
  }
} finally { browser.close(); }
writeFileSync(`${out}/report.json`, JSON.stringify({ base, failures, results }, null, 2));
console.log('failures', failures);
