// Speaker mute (Voxt Ch.36) audit: every step reaches all its phases, the mechanism
// attributes change between phases, no visible stage text leaves the SVG or crosses
// another visible text, and the deep drawer stays inside the page with a >=10 CSS px
// floor. English desktop + Chinese desktop + Chinese phone.
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4833/learning-sglang').replace(/\/$/, '');
const STEPS = 5;
const PHASES = [3, 4, 4, 4, 3];
const KEYS = ['data-step0-waves', 'data-step0-muted', 'data-step1-mute', 'data-step1-unmute',
  'data-step2-journal', 'data-step3-claim', 'data-step4-note'];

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
  const sizes = [...svg.querySelectorAll('text')].filter((t) =>
    t.textContent.trim() && !t.closest('defs') && getComputedStyle(t).visibility !== 'hidden' && Number(getComputedStyle(t).opacity) > 0.05)
    .map((t) => { const c = t.getScreenCTM(); const k = c ? Math.hypot(c.a, c.b) : 1; return parseFloat(getComputedStyle(t).fontSize) * k; });
  return { step, phase, state, out, overlaps, loops: !!svg.querySelector('.loops'), minFont: Math.min(...sizes) };
})()`;

const drawer = `(() => {
  const panel = document.querySelector('#deep-panel');
  const body = panel?.querySelector('.deep-body');
  if (!panel || !panel.open || !body) return null;
  const svg = document.querySelector('.viz svg');
  const sizes = svg ? [...svg.querySelectorAll('text')].filter((t) =>
    t.textContent.trim() && !t.closest('defs') && getComputedStyle(t).visibility !== 'hidden' && Number(getComputedStyle(t).opacity) > 0.05)
    .map((t) => { const c = t.getScreenCTM(); const k = c ? Math.hypot(c.a, c.b) : 1; return parseFloat(getComputedStyle(t).fontSize) * k; }) : [];
  return {
    expanded: document.querySelector('.deep')?.getAttribute('aria-expanded'),
    bodyOverflow: body.scrollWidth - body.clientWidth,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    minFont: sizes.length ? Math.min(...sizes) : null,
  };
})()`;

const browser = await launch({ port: 9446 });
const failures = [];
const rows = [];
const drawers = [];
try {
  const views = [
    { name: 'en-desktop', lang: 'en', width: 1200, height: 900, mobile: false },
    { name: 'zh-desktop', lang: 'zh', width: 1200, height: 900, mobile: false },
    { name: 'zh-phone', lang: 'zh', width: 390, height: 844, mobile: true },
  ];
  for (const view of views) {
    const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
    await page.goto(`${base}/voxt/ch/speaker-mute/?step=1`);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '0')`);
    for (const entry of ['direct', 'prev']) for (let s = 1; s <= STEPS; s++) {
      const url = `${base}/voxt/ch/speaker-mute/?step=${s}`;
      if (entry === 'direct') {
        await page.goto(url);
      } else {
        await page.goto(`${base}/voxt/ch/speaker-mute/?step=1`);
        await sleep(1200);
        for (let k = 1; k < s; k++) { await page.press('ArrowRight'); await sleep(250); }
        for (let w = 0; w < 20; w++) {
          const cur = await page.evaluate(`(()=>{const f=document.querySelector('[data-animation-step]');return f?Number(f.dataset.animationStep):-1})()`);
          if (cur === s - 1) break;
          await sleep(150);
        }
      }
      const seen = new Map();
      let last = -1, since = Date.now();
      const t0 = Date.now();
      while (Date.now() - t0 < 12000) {
        const r = await page.evaluate(sample);
        await sleep(120);
        if (!r) continue;
        if (r.step !== s - 1) continue;
        if (r.phase !== last) { last = r.phase; since = Date.now(); continue; }
        if (Date.now() - since < 700) continue;
        if (!seen.has(r.phase)) {
          seen.set(r.phase, { state: r.state, out: r.out, overlaps: r.overlaps, loops: r.loops, minFont: r.minFont });
          if (!r.loops) failures.push(`${view.name}/${entry} step ${s} phase ${r.phase}: no loop badge`);
          for (const t of r.out) failures.push(`${view.name}/${entry} step ${s} phase ${r.phase}: text out of svg: ${t.text}`);
          for (const o of r.overlaps) failures.push(`${view.name}/${entry} step ${s} phase ${r.phase}: text overlap: ${o}`);
        }
        if (seen.size === PHASES[s - 1]) break;
      }
      if (seen.size !== PHASES[s - 1]) failures.push(`${view.name}/${entry} step ${s}: saw ${seen.size}/${PHASES[s - 1]} phases`);
      const states = [...seen.entries()].sort((a, b) => a[0] - b[0]).map(([, v]) => JSON.stringify(v.state));
      const distinct = new Set(states).size;
      if (distinct < 2) failures.push(`${view.name}/${entry} step ${s}: state does not change (${distinct} distinct) ${states.join(' ')}`);
      rows.push({ view: view.name, entry, step: s, phases: [...seen.keys()].sort(), distinct, minFont: Math.min(...[...seen.values()].map((v) => v.minFont)), states });
    }
    await page.close();
  }

  for (const view of [{ name: 'en-desktop', lang: 'en', width: 1200, height: 900 }, { name: 'zh-desktop', lang: 'zh', width: 1200, height: 900 }]) {
    const page = await browser.tab({ width: view.width, height: view.height });
    await page.goto(`${base}/voxt/ch/speaker-mute/?step=1`);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '1')`);
    for (let s = 1; s <= STEPS; s++) {
      await page.goto(`${base}/voxt/ch/speaker-mute/?step=${s}`);
      await sleep(1800);
      const d = await page.evaluate(drawer);
      if (!d) { failures.push(`${view.name} step ${s}: drawer did not open`); continue; }
      if (d.expanded !== 'true') failures.push(`${view.name} step ${s}: aria-expanded=${d.expanded}`);
      if (d.bodyOverflow > 0) failures.push(`${view.name} step ${s}: deep body overflows ${d.bodyOverflow}px`);
      if (d.pageOverflow > 0) failures.push(`${view.name} step ${s}: page overflows ${d.pageOverflow}px`);
      if (d.minFont !== null && d.minFont < 10) failures.push(`${view.name} step ${s}: drawer-open SVG text ${d.minFont} CSS px`);
      drawers.push({ view: view.name, step: s, ...d });
    }
    await page.close();
  }
} finally {
  browser.close();
}

import { mkdirSync, writeFileSync } from 'node:fs';
mkdirSync('.bot/out/speaker-mute-audit', { recursive: true });
writeFileSync('.bot/out/speaker-mute-audit/report.json', JSON.stringify({ rows, drawers, failures, failCount: failures.length }, null, 2));
console.log(JSON.stringify({ units: rows.length, drawers: drawers.length, failures, failCount: failures.length }, null, 2));
if (failures.length) process.exit(1);
