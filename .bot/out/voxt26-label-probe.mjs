// Voxt-26 probe: visible SVG text overlaps and out-of-bounds text on the
// history-retry-retention chapter, per phase, at phone and desktop widths.
// Also reports the loop label box so the fix can be checked against the JSONL example.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4397/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/voxt26-label-probe';
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/history-retry-retention/`;
const PHASE_COUNTS = [6, 6, 6, 6, 6, 7, 6, 6, 7];
const STEP = Number(process.env.STEP || 1);
const END = Number(process.env.END || PHASE_COUNTS.length);
const views = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900 },
  { name: 'en-430', lang: 'en', width: 430, height: 844, mobile: true },
  { name: 'zh-430', lang: 'zh', width: 430, height: 844, mobile: true },
  { name: 'en-390', lang: 'en', width: 390, height: 844, mobile: true },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
  { name: 'en-360', lang: 'en', width: 360, height: 800, mobile: true },
  { name: 'zh-360', lang: 'zh', width: 360, height: 800, mobile: true },
].filter((v) => !process.env.VIEWS || process.env.VIEWS.split(',').includes(v.name));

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
  const texts = [...svg.querySelectorAll('text')].filter(visible);
  const boxes = texts.map((el) => {
    const b = el.getBBox();
    return { txt: el.textContent.trim().slice(0, 60), l: b.x, t: b.y, r: b.x + b.width, b: b.y + b.height };
  });
  const loop = boxes.find((b) => b.txt === '循环' || b.txt === 'loops');
  const foot = boxes.find((b) => /出处|Source/.test(b.txt));
  const outside = boxes.filter((b) => b.l < -0.5 || b.r > vb.width + 0.5 || b.t < -0.5 || b.b > vb.height + 0.5);
  return {
    step: root.getAttribute('data-animation-step'),
    phase: Number(root.getAttribute('data-animation-phase')),
    lang: document.documentElement.dataset.lang,
    W: vb.width, H: vb.height,
    boxes, loop, foot, outside,
  };
})()`;

function overlap(a, b) {
  const w = Math.min(a.r, b.r) - Math.max(a.l, b.l);
  const h = Math.min(a.b, b.b) - Math.max(a.t, b.t);
  if (w <= 0 || h <= 0) return null;
  return { w, h };
}

function scan(st) {
  const hits = [];
  for (let i = 0; i < st.boxes.length; i++) {
    for (let j = i + 1; j < st.boxes.length; j++) {
      const o = overlap(st.boxes[i], st.boxes[j]);
      if (!o || o.w < 0.4 || o.h < 0.4) continue;
      hits.push({ a: st.boxes[i].txt, b: st.boxes[j].txt, w: +o.w.toFixed(2), h: +o.h.toFixed(2) });
    }
  }
  return hits;
}

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const states = [];
try {
  for (const view of views) {
    for (let step = STEP; step <= END; step++) {
      const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
      await page.goto(`${chapter}?step=${step}`);
      await sleep(400);
      const seen = new Set();
      let last = -1;
      const deadline = Date.now() + 9000;
      while (Date.now() < deadline) {
        let st = await page.evaluate(readState);
        if (st.missing) break;
        if (st.phase !== last) {
          last = st.phase;
          await sleep(420);
          st = await page.evaluate(readState);
          if (!seen.has(st.phase)) {
            st.hits = scan(st);
            states.push({ view: view.name, ...st });
            seen.add(st.phase);
          }
        }
        if (st.phase === PHASE_COUNTS[step - 1] - 1) break;
        await sleep(90);
      }
      await page.close();
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

const bad = states.filter((st) => st.hits.length);
const oob = states.filter((st) => st.outside.length);
const report = {
  stateCount: states.length,
  overlapStates: bad.map((st) => ({ view: st.view, step: Number(st.step) + 1, phase: st.phase, hits: st.hits })),
  outsideStates: oob.map((st) => ({ view: st.view, step: Number(st.step) + 1, phase: st.phase, outside: st.outside })),
};
writeFileSync(`${out}/report.json`, JSON.stringify({ ...report, states }, null, 2));
console.log(JSON.stringify({ stateCount: report.stateCount, overlapStates: report.overlapStates, outsideStates: report.outsideStates }, null, 2));
