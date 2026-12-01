// Voxt-23 probe: RewriteTranslate (Voxt Ch.17) motion-focus stroke vs visible text.
// 48 states: 6 steps x {en,zh} x {1440,430,390,360}. Every phase sampled after settle.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/voxt23-focus';
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/rewrite-and-translate/`;
const PHASE_COUNTS = [5, 9, 5, 5, 5, 5];
const views = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900 },
  { name: 'en-430', lang: 'en', width: 430, height: 844, mobile: true },
  { name: 'zh-430', lang: 'zh', width: 430, height: 844, mobile: true },
  { name: 'en-390', lang: 'en', width: 390, height: 844, mobile: true },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
  { name: 'en-360', lang: 'en', width: 360, height: 800, mobile: true },
  { name: 'zh-360', lang: 'zh', width: 360, height: 800, mobile: true },
];

const readState = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!root || !svg) return { missing: true };
  const vb = svg.viewBox.baseVal;
  const f = svg.querySelector('.motion-focus');
  const fr = f ? f.getBoundingClientRect() : null;
  const scale = svg.getBoundingClientRect().width / vb.width;
  const texts = [...svg.querySelectorAll('text')].filter((el) => {
    if (!el.textContent.trim()) return false;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.01) return false;
    }
    return el.getBoundingClientRect().width > 0;
  });
  return {
    step: root.getAttribute('data-animation-step'),
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    lang: document.documentElement.dataset.lang,
    W: vb.width, H: vb.height, scale,
    focusAttr: f ? { x: +f.getAttribute('x'), y: +f.getAttribute('y'), w: +f.getAttribute('width'), h: +f.getAttribute('height') } : null,
    focus: fr ? { left: fr.left, top: fr.top, right: fr.right, bottom: fr.bottom, width: fr.width, height: fr.height } : null,
    rects: texts.map((el) => { const b = el.getBBox(); return { txt: el.textContent.trim().slice(0, 70), l: b.x, t: b.y, r: b.x + b.width, b: b.y + b.height }; }),
    minFont: Math.min(...texts.map((el) => {
      const ctm = el.getScreenCTM();
      return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 99;
    })),
  };
})()`;

// Band = painted stroke area. getBoundingClientRect on an SVG rect already
// spans the stroke; the inner hole begins half a stroke-width inside.
function crossings(st) {
  if (!st.focusAttr) return [];
  const half = 1.5;
  const f = st.focusAttr;
  const outer = { left: f.x - half, top: f.y - half, right: f.x + f.w + half, bottom: f.y + f.h + half };
  const inner = { left: f.x + half, top: f.y + half, right: f.x + f.w - half, bottom: f.y + f.h - half };
  const hits = [];
  for (const r of st.rects) {
    if (r.r <= outer.left || r.l >= outer.right || r.b <= outer.top || r.t >= outer.bottom) continue;
    const insideHole = r.l >= inner.left && r.r <= inner.right && r.t >= inner.top && r.b <= inner.bottom;
    if (!insideHole) hits.push(`${r.txt} [${r.l.toFixed(1)},${r.t.toFixed(1)},${r.r.toFixed(1)},${r.b.toFixed(1)}]`);
  }
  return hits;
}

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const states = [];
const incomplete = [];
try {
  for (const view of views) {
    for (let step = 1; step <= 6; step++) {
      const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
      await page.goto(`${chapter}?step=${step}`);
      await sleep(400);
      const seen = new Set();
      let last = -1;
      const deadline = Date.now() + 12000;
      while (Date.now() < deadline) {
        let st = await page.evaluate(readState);
        if (st.missing) break;
        if (st.phase !== last) {
          last = st.phase;
          await sleep(420);
          st = await page.evaluate(readState);
          if (!seen.has(st.phase)) {
            st.hits = crossings(st);
            states.push({ view: view.name, ...st });
            seen.add(st.phase);
          }
        }
        if (st.phase === PHASE_COUNTS[step - 1] - 1) break;
        await sleep(90);
      }
      const want = PHASE_COUNTS[step - 1];
      if (seen.size !== want || last !== want - 1) incomplete.push({ view: view.name, step, seen: [...seen].sort((a, b) => a - b), want, last });
      await page.close();
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

const bad = states.filter((st) => st.hits.length);
const expectedPhases = views.length * PHASE_COUNTS.reduce((a, b) => a + b, 0);
const report = {
  combos: views.length * 6,
  stateCount: states.length,
  expectedPhases,
  crossingCount: bad.length,
  crossingStates: bad.map((st) => ({ view: st.view, step: Number(st.step) + 1, phase: st.phase, frame: st.focusAttr, hits: st.hits })),
  incomplete,
  minFont: Math.min(...states.map((st) => st.minFont)),
};
writeFileSync(`${out}/report.json`, JSON.stringify({ ...report, states }, null, 2));
console.log(JSON.stringify(report, null, 2));
if (bad.length || incomplete.length || states.length !== expectedPhases) process.exit(1);
