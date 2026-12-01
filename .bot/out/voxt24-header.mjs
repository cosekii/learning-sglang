// Voxt-24 probe: Chapter 5 Step 6 phone header geometry at the first and last phase.
// Measures the header box, its explanation lines and the request body at
// 360/390/430 px in English and Chinese, checks the lines stay inside the
// header, and checks no visible stage text leaves the SVG or overlaps.
// usage: node .bot/out/voxt24-header.mjs <baseUrl>
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4390/learning-sglang').replace(/\/$/, '');
const url = `${base}/voxt/ch/language-model-connection/`;

const SNAP = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!svg) return null;
  const norm = (s) => s.replace(/\\s+/g, ' ').trim();
  const shown = (e) => { let o = 1; for (let n = e; n && n !== document.documentElement; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden') return false; o *= Number(cs.opacity); if (o < 0.05) return false; } return true; };
  const svgR = svg.getBoundingClientRect();
  const rel = (r) => ({ x: +(r.left - svgR.left).toFixed(2), y: +(r.top - svgR.top).toFixed(2), w: +r.width.toFixed(2), h: +r.height.toFixed(2), bottom: +(r.bottom - svgR.top).toFixed(2), right: +(r.right - svgR.left).toFixed(2) });
  const texts = [...svg.querySelectorAll('text')].filter((t) => !t.closest('foreignObject') && norm(t.textContent) && shown(t))
    .map((t) => ({ s: norm(t.textContent), r: t.getBoundingClientRect() }));
  const box = (sel) => { const e = svg.querySelector(sel); return e && shown(e) ? rel(e.getBoundingClientRect()) : null; };
  const area = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) { const a = area(texts[i].r, texts[j].r); if (a > 1) overlaps.push(texts[i].s.slice(0, 30) + '×' + texts[j].s.slice(0, 30)); }
  const clipped = texts.filter((t) => t.r.left < svgR.left - 0.5 || t.r.right > svgR.right + 0.5).map((t) => t.s);
  const phase = Number(root.getAttribute('data-animation-phase'));
  return {
    phase,
    phaseFinal: Number(root.getAttribute('data-animation-final-phase')),
    pageOverflow: document.documentElement.scrollWidth - window.innerWidth,
    svg: rel(svgR),
    header: box('[data-container="header"]'),
    body: box('[data-container="body"]'),
    texts: texts.map((t) => ({ s: t.s, r: rel(t.r) })),
    overlaps: overlaps.slice(0, 8),
    clipped,
  };
})()`;

const browser = await launch({ port: 9481 });
const report = { generatedAt: new Date().toISOString(), base, entries: [] };
let failures = 0;

for (const lang of ['en', 'zh']) {
  for (const width of [360, 390, 430]) {
    const page = await browser.tab({ width, height: 844, mobile: true });
    await page.goto(`${url}?step=6`);
    for (let i = 0; i < 120; i++) {
      const ok = await page.evaluate(`document.querySelector('.viz')?.getAttribute('data-animation-step') === '5'`);
      if (ok) break;
      await sleep(100);
    }
    if (lang === 'zh') {
      await page.evaluate(`document.documentElement.dataset.lang='zh'; window.dispatchEvent(new CustomEvent('langchange',{detail:'zh'}))`);
      await sleep(300);
    }
    const snaps = new Map();
    const t0 = Date.now();
    while (Date.now() - t0 < 16000 && !(snaps.has(0) && snaps.get('final'))) {
      const s = await page.evaluate(SNAP);
      if (s) {
        if (s.phase === 0 && !snaps.has(0)) snaps.set(0, s);
        if (s.phase === s.phaseFinal && !snaps.get('final')) snaps.set('final', s);
      }
      await sleep(60);
    }
    if (!snaps.has(0) || !snaps.get('final')) { failures++; report.entries.push({ lang, width, error: 'missing phase' }); await page.close(); continue; }
    const E = lang === 'en';
    const lines = E ? ['Bearer = a key label', 'one space + full key'] : ['Bearer = 钥匙标签', '一个空格 + 完整钥匙'];
    const out = { lang, width, phases: {} };
    for (const [name, snap] of snaps) {
      const lineBoxes = lines.map((s) => snap.texts.find((t) => t.s === s) ?? null);
      const last = lineBoxes[1];
      const belowHeader = snap.header && last ? +(last.r.bottom - snap.header.bottom).toFixed(2) : null;
      const gapToBody = snap.body && last ? +(snap.body.y - last.r.bottom).toFixed(2) : null;
      const inside = !last || !snap.header ? true : last.r.bottom <= snap.header.bottom + 0.01;
      const ok = inside && snap.clipped.length === 0 && snap.overlaps.length === 0 && snap.pageOverflow === 0;
      if (!ok) failures++;
      out.phases[name] = {
        phase: snap.phase,
        svgScale: +(snap.svg.w / 300).toFixed(4),
        header: snap.header,
        body: snap.body,
        line: last ? { s: last.s, y: last.r.y, bottom: last.r.bottom } : null,
        belowHeader, gapToBody, insideHeader: inside,
        overlaps: snap.overlaps, clipped: snap.clipped, pageOverflow: snap.pageOverflow, ok,
      };
      if (name === 'final') console.log(`${lang} ${width}px final: line bottom ${last?.r.bottom} header bottom ${snap.header?.bottom} → ${belowHeader} px, gap to body ${gapToBody} px, overlaps ${snap.overlaps.length}, clipped ${snap.clipped.length}, pageOverflow ${snap.pageOverflow}${ok ? '' : '  ✗'}`);
      else console.log(`${lang} ${width}px first: overlaps ${snap.overlaps.length}, clipped ${snap.clipped.length}, pageOverflow ${snap.pageOverflow}${ok ? '' : '  ✗'}`);
    }
    report.entries.push(out);
    await page.close();
  }
}
report.failures = failures;
const { writeFileSync, mkdirSync } = await import('node:fs');
mkdirSync('.bot/out/voxt24-header', { recursive: true });
writeFileSync('.bot/out/voxt24-header/report.json', JSON.stringify(report, null, 2));
console.log(`failures=${failures}`);
await browser.close();
process.exit(failures ? 1 : 0);
