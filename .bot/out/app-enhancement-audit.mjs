// App enhancement (Voxt Ch.35) phase audit: every step reaches all its phases, the
// mechanism attributes change between phases, and no visible stage text leaves the SVG
// or crosses another visible text in any sampled phase. English desktop + Chinese phone.
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4322/learning-sglang').replace(/\/$/, '');
const STEPS = 5;
const PHASES = 4;
const KEYS = ['data-step0-addr', 'data-step0-group', 'data-step1-fields', 'data-step1-id', 'data-step1-swap',
  'data-step2-canon', 'data-step2-winner', 'data-step3-example', 'data-step3-row', 'data-step3-group',
  'data-step4-scene', 'data-step4-cleanup'];

const sample = `(() => {
  const fig = document.querySelector('[data-animation-step]');
  if (!fig) return null;
  const svg = fig.querySelector('svg');
  const step = Number(fig.dataset.animationStep);
  const phase = Number(fig.dataset.animationPhase);
  const state = {};
  for (const k of ${JSON.stringify(KEYS)}) if (svg.hasAttribute(k)) state[k] = svg.getAttribute(k);
  const vb = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter((t) =>
    t.textContent.trim() && !t.closest('foreignObject') && !t.closest('defs') &&
    getComputedStyle(t).visibility !== 'hidden' && Number(getComputedStyle(t).opacity) > 0.05)
    .map((t) => { const r = t.getBoundingClientRect(); return { text: t.textContent.trim(), x: r.x, y: r.y, w: r.width, h: r.height }; })
    .filter((r) => r.w > 0 && r.h > 0);
  const out = texts.filter((r) => r.x < vb.x - 1 || r.x + r.w > vb.x + vb.width + 1);
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const iw = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const ih = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (iw > 1 && ih > 1) overlaps.push(a.text + ' / ' + b.text);
  }
  return { step, phase, state, out, overlaps, loops: !!svg.querySelector('.loops') };
})()`;

const browser = await launch({ port: 9444 });
const failures = [];
const rows = [];
try {
  const views = [
    { name: 'en-desktop', lang: 'en', width: 1200, height: 900, mobile: false },
    { name: 'zh-desktop', lang: 'zh', width: 1200, height: 900, mobile: false },
    { name: 'zh-phone', lang: 'zh', width: 390, height: 844, mobile: true },
  ];
  for (const view of views) {
    const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
    await page.goto(`${base}/voxt/ch/app-enhancement/?step=1`);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
    for (const entry of ['direct', 'prev']) for (let s = 1; s <= STEPS; s++) {
      const url = `${base}/voxt/ch/app-enhancement/?step=${s}`;
      if (entry === 'direct') {
        await page.goto(url);
      } else {
        await page.goto(`${base}/voxt/ch/app-enhancement/?step=1`);
        await sleep(1200);
        for (let k = 1; k < s; k++) { await page.press('ArrowRight'); await sleep(250); }
        for (let w = 0; w < 20; w++) {
          const cur = await page.evaluate(`(()=>{const f=document.querySelector('[data-animation-step]');return f?Number(f.dataset.animationStep):-1})()`);
          if (cur === s - 1) break;
          await sleep(150);
        }
      }
      const seen = new Map();
      let last = -1, since = Date.now(), lastState = '';
      const t0 = Date.now();
      while (Date.now() - t0 < 11000) {
        const r = await page.evaluate(sample);
        await sleep(120);
        if (!r) continue;
        if (r.step !== s - 1) continue;
        if (r.phase !== last) { last = r.phase; since = Date.now(); lastState = JSON.stringify(r.state); continue; }
        if (Date.now() - since < 700) continue;
        if (!seen.has(r.phase)) {
          seen.set(r.phase, { state: r.state, out: r.out, overlaps: r.overlaps, loops: r.loops });
          if (!r.loops) failures.push(`${view.name}/${entry} step ${s} phase ${r.phase}: no loop badge`);
          for (const t of r.out) failures.push(`${view.name}/${entry} step ${s} phase ${r.phase}: text out of svg: ${t.text}`);
          for (const o of r.overlaps) failures.push(`${view.name}/${entry} step ${s} phase ${r.phase}: text overlap: ${o}`);
        }
        if (seen.size === PHASES) break;
      }
      if (seen.size !== PHASES) failures.push(`${view.name}/${entry} step ${s}: saw ${seen.size}/${PHASES} phases`);
      const states = [...seen.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => JSON.stringify(v.state));
      const distinct = new Set(states).size;
      if (distinct < 2) failures.push(`${view.name}/${entry} step ${s}: state does not change (${distinct} distinct) ${states.join(' ')}`);
      rows.push({ view: view.name, entry, step: s, phases: [...seen.keys()].sort(), distinct, states });
    }
    await page.close();
  }
} finally {
  browser.close();
}

import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('.bot/out/app-enhancement-audit', { recursive: true });
writeFileSync('.bot/out/app-enhancement-audit/report.json', JSON.stringify({ rows, failures, failCount: failures.length }, null, 2));
console.log(JSON.stringify({ units: rows.length, failures, failCount: failures.length }, null, 2));
if (failures.length) process.exit(1);
