// Voxt-30 / Ch.21 focus-stroke probe: every phase of every step, English and Chinese,
// desktop and three phone widths. It asserts the requested step and every expected phase,
// and fails when any state is missing.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/voxt21-focus';
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/bring-the-previous-voxt/`;
const PHASE_COUNTS = [4, 5, 6, 5, 6, 4];
const EXPECTED = 8 * PHASE_COUNTS.reduce((a, b) => a + b, 0);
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
  const texts = [...svg.querySelectorAll('text')].filter((el) => {
    if (!el.textContent.trim()) return false;
    if (/^(loops|循环)$/.test(el.textContent.trim())) return false;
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
    W: vb.width, H: vb.height,
    focusAttr: f ? { x: +f.getAttribute('x'), y: +f.getAttribute('y'), w: +f.getAttribute('width'), h: +f.getAttribute('height') } : null,
    rects: texts.map((el) => { const b = el.getBBox(); return { txt: el.textContent.trim().slice(0, 70), l: b.x, t: b.y, r: b.x + b.width, b: b.y + b.height }; }),
    minFont: Math.min(...texts.map((el) => {
      const ctm = el.getScreenCTM();
      return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 99;
    })),
  };
})()`;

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
const missing = [];
try {
  for (const view of views) {
    const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
    try {
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
      for (let step = 1; step <= PHASE_COUNTS.length; step++) {
        await page.goto(`${chapter}?step=${step}`);
        for (let phase = 0; phase < PHASE_COUNTS[step - 1]; phase++) {
          let captured = null;
          const deadline = Date.now() + 45000;
          while (Date.now() < deadline) {
            const id = await page.evaluate(`(() => { const r = document.querySelector('.viz'); return r ? [r.getAttribute('data-animation-step'), Number(r.getAttribute('data-animation-phase'))] : null; })()`);
            if (id && id[0] === String(step - 1) && id[1] === phase) {
              await sleep(430);
              const st = await page.evaluate(readState);
              if (!st.missing && st.step === String(step - 1) && st.phase === phase) { captured = st; break; }
            }
            await sleep(70);
          }
          if (!captured) { missing.push(`${view.name} step ${step} phase ${phase}`); continue; }
          states.push({ view: view.name, step, phase, hits: crossings(captured), focusAttr: captured.focusAttr, minFont: captured.minFont });
        }
      }
    } finally {
      await page.close();
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

const bad = states.filter((st) => st.hits.length);
const report = {
  stateCount: states.length,
  expected: EXPECTED,
  missing,
  crossingCount: bad.length,
  crossingStates: bad.map((st) => ({ view: st.view, step: st.step, phase: st.phase, frame: st.focusAttr, hits: st.hits })),
  minFont: states.length ? Math.min(...states.map((st) => st.minFont)) : null,
};
writeFileSync(`${out}/report.json`, JSON.stringify({ ...report, states }, null, 2));
console.log(JSON.stringify(report, null, 2));
if (missing.length || states.length !== EXPECTED) process.exit(1);
