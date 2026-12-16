// Geometry gate for microphone-to-voice-frames Steps 1-3 at the phone first screen and on the desktop:
// caption top and controls bottom inside 844 px, SVG text inside its stage, no text-on-text, and the
// visible font size floor. Every case waits for the counter AND the step's final phase before measuring.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const base = process.env.BASE || 'http://localhost:4325/learning-sglang';
const out = '.bot/out/voxt166-probe';
mkdirSync(out, { recursive: true });
const b = await launch({ port: 0, width: 1440, height: 900 });
const seed = await b.tab();
await seed.goto(`${base}/voxt/ch/microphone-to-voice-frames/`);
await seed.close();
const fails = [];
const rows = [];
for (const lang of ['en', 'zh']) for (const w of [0, 360, 390, 430]) for (const step of [1, 2, 3]) {
  const tab = await b.tab(w ? { width: w, height: 844, mobile: true } : { width: 1440, height: 900 });
  await tab.evaluate(`localStorage.setItem('lang','${lang}')`).catch(() => {});
  await tab.goto(`${base}/voxt/ch/microphone-to-voice-frames/?step=${step}`);
  const data = await tab.evaluate(`(async () => {
    const fig = document.querySelector('figure.viz');
    const norm = (s) => (s || '').replace(/\\s+/g, ' ').trim();
    const target = '${String(step).padStart(2, '0')} / 10';
    for (let i = 0; i < 120; i++) {
      const fin = fig?.dataset.animationFinalPhase;
      if (norm(document.querySelector('.counter')?.textContent) === target && fin !== undefined && fig.dataset.animationPhase === fin) break;
      await new Promise(r => setTimeout(r, 100));
    }
    const svg = fig.querySelector('svg');
    const box = svg.getBoundingClientRect();
    const ts = [...svg.querySelectorAll('text')].filter(t => t.textContent.trim() && t.getBoundingClientRect().width > 0);
    const rects = ts.map(t => { const r = t.getBoundingClientRect(); return { s: t.textContent.trim().slice(0, 44), x: r.x, y: r.y, w: r.width, h: r.height, fs: parseFloat(getComputedStyle(t).fontSize) }; });
    const outside = rects.filter(r => r.x < box.x - 0.5 || r.x + r.w > box.x + box.width + 0.5 || r.y < box.y - 0.5 || r.y + r.h > box.y + box.height + 0.5);
    const overlaps = [];
    for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
      const a = rects[i], c = rects[j];
      const ix = Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x);
      const iy = Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y);
      if (ix > 1 && iy > 1) overlaps.push([a.s, c.s, Math.round(ix), Math.round(iy)]);
    }
    const visible = rects.filter(r => r.s !== 'loops' && r.s !== '循环');
    const cap = document.querySelector('.caption')?.getBoundingClientRect();
    const ctl = document.querySelector('.controls')?.getBoundingClientRect();
    return {
      counter: norm(document.querySelector('.counter')?.textContent), step: fig.dataset.animationStep,
      svg: { top: Math.round(box.y), bottom: Math.round(box.bottom) },
      captionTop: cap ? Math.round(cap.y) : null, controlsBottom: ctl ? Math.round(ctl.bottom) : null,
      minFs: Math.round(Math.min(...visible.map(r => r.fs)) * 100) / 100, outside, overlaps,
    };
  })()`);
  const tag = `${lang}-${w || 'desktop'}-s${step}`;
  rows.push({ lang, w, step, ...data });
  if (data.counter !== `${String(step).padStart(2, '0')} / 10`) fails.push(`${tag}: counter ${data.counter}`);
  if (data.outside.length) fails.push(`${tag}: ${data.outside.length} text outside svg: ${data.outside.map(o => o.s).join(' | ')}`);
  if (data.overlaps.length) fails.push(`${tag}: ${data.overlaps.length} overlaps: ${JSON.stringify(data.overlaps.slice(0, 3))}`);
  if (data.minFs < 10) fails.push(`${tag}: min font ${data.minFs}`);
  if (w && (data.controlsBottom === null || data.controlsBottom > 844)) fails.push(`${tag}: controls bottom ${data.controlsBottom} > 844`);
  if (w && (data.captionTop === null || data.captionTop > 844)) fails.push(`${tag}: caption top ${data.captionTop} > 844`);
  if (process.env.SHOT) writeFileSync(`${out}/${tag}.png`, await tab.screenshot());
  await tab.close();
}
writeFileSync(`${out}/report.json`, JSON.stringify({ rows, fails }, null, 2));
console.log(rows.map(r => `${r.lang}-${r.w || 'desktop'}-s${r.step}: svg ${r.svg.top}-${r.svg.bottom} cap ${r.captionTop} ctl ${r.controlsBottom} minFs ${r.minFs} out ${r.outside.length} ov ${r.overlaps.length}`).join('\n'));
console.log(fails.length ? `FAIL\n  ${fails.join('\n  ')}` : 'all pass');
await b.close();
process.exit(fails.length ? 1 : 0);
