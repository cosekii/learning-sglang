// Chinese DOM text-overlap probe for Voxt Ch.40 find-search, Steps 4 and 5.
// Every phase, desktop (1440x900) and phone (390x844), language = zh.
// Usage: node .bot/out/voxt40-count-overlap.mjs [baseUrl]
import { launch, sleep } from '../../scripts/lib/browser.mjs';
const base = (process.argv[2] ?? 'http://localhost:4347/learning-sglang').replace(/\/$/, '');
const PATH = '/voxt/ch/find-search/';
const PHASE_COUNTS = { 4: 7, 5: 5 }; // 1-based step -> phase count
const PHASE_MS = 1200, REST_MS = 2600;

const PROBE = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig && fig.querySelector('svg');
  if (!svg) return { phase: null, overlaps: ['no svg'] };
  const stage = svg.getBoundingClientRect();
  const boxes = [...svg.querySelectorAll('text')]
    .filter(t => !t.closest('foreignObject'))
    .map(t => { const r = t.getBoundingClientRect(); return { t: t.textContent.trim(), x: r.x, y: r.y, w: r.width, h: r.height }; })
    .filter(o => o.t && o.w > 0.5 && o.h > 0.5 && o.y + o.h > stage.y + 1 && o.y < stage.y + stage.height - 1);
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (ix > 1.5 && iy > 1.5) overlaps.push(\`"\${a.t}" x "\${b.t}" (ix \${ix.toFixed(0)} iy \${iy.toFixed(0)})\`);
  }
  return { phase: Number(fig.getAttribute('data-animation-phase')), overlaps };
})()`;

const browser = await launch({ port: 9444 });
let failures = 0;
for (const vp of [{ name: '1440', width: 1440, height: 900, mobile: false }, { name: '390', width: 390, height: 844, mobile: true }]) {
  const tab = await browser.tab({ width: vp.width, height: vp.height, mobile: vp.mobile });
  await tab.goto(base + PATH);
  await tab.evaluate(`localStorage.setItem('lang','zh')`);
  await tab.goto(base + PATH);
  await sleep(600);
  for (const step of [4, 5]) {
    await tab.goto(`${base}${PATH}?step=${step}`);
    // wait for hydration at the right step
    for (let k = 0; k < 60; k++) { const s = await tab.evaluate(`document.querySelector('figure.viz')?.getAttribute('data-animation-step')`); if (s === String(step - 1)) break; await sleep(100); }
    const count = PHASE_COUNTS[step];
    const seen = new Map();
    const duration = count * PHASE_MS + REST_MS + 1600;
    const t0 = Date.now();
    while (Date.now() - t0 < duration) {
      const r = await tab.evaluate(PROBE);
      if (r && typeof r.phase === 'number' && !seen.has(r.phase)) seen.set(r.phase, r.overlaps);
      else if (r && typeof r.phase === 'number' && r.overlaps.length > (seen.get(r.phase)?.length ?? 0)) seen.set(r.phase, r.overlaps);
      await sleep(120);
    }
    for (let p = 0; p < count; p++) {
      const ov = seen.get(p);
      if (ov === undefined) { console.log(`${vp.name}px · step ${step} · phase ${p} · NOT SAMPLED`); failures++; continue; }
      if (ov.length) { console.log(`${vp.name}px · step ${step} · phase ${p} · ${ov.length} overlap(s): ${ov.slice(0, 3).join('; ')}`); failures += ov.length; }
    }
    console.log(`${vp.name}px · step ${step} · phases sampled: ${[...seen.keys()].sort((a,b)=>a-b).join(',')}`);
  }
  await tab.close();
}
browser.close();
console.log(failures ? `${failures} overlap failure(s)` : 'no text-over-text overlaps (zh, Steps 4-5, all phases, 1440 & 390 px)');
process.exit(failures ? 1 : 0);
