// Geometry probe for microphone-to-voice-frames Steps 1-3: caption/controls in the first 844 px,
// SVG text inside its stage, no text-on-text, visible font sizes, and the final phase reached.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const base = process.env.BASE || 'http://localhost:4325/learning-sglang';
const out = '.bot/out/voxt166-probe';
mkdirSync(out, { recursive: true });
const b = await launch({ port: 0, width: 1440, height: 900 });
const seed = await b.tab();
await seed.goto(`${base}/voxt/ch/microphone-to-voice-frames/`);
await seed.evaluate("localStorage.setItem('lang','en')");
await seed.close();
const fails = [];
const rows = [];
const CASES = [];
for (const lang of ['en', 'zh']) for (const w of [360, 390, 430]) CASES.push({ lang, w });
for (const lang of ['en', 'zh']) CASES.push({ lang, w: 0 });
for (const c of CASES) {
  for (const step of [1, 2, 3]) {
    const tab = await b.tab(c.w ? { width: c.w, height: 844, mobile: true } : { width: 1440, height: 900 });
    await tab.evaluate(`localStorage.setItem('lang','${c.lang}')`).catch(() => {});
    await tab.goto(`${base}/voxt/ch/microphone-to-voice-frames/?step=${step}`);
    await sleep(1200);
    const data = await tab.evaluate(`(async () => {
      const fig = document.querySelector('figure.viz');
      const sel = document.querySelector('.counter');
      const target = '0' + ${step} + ' / 10';
      const norm = (s) => (s || '').replace(/\\s+/g, ' ').trim();
      for (let i = 0; i < 60; i++) {
        const fin = fig?.dataset.animationFinalPhase;
        if (norm(sel?.textContent) === norm(target) && fin !== undefined && fig.dataset.animationPhase === fin) break;
        await new Promise(r => setTimeout(r, 150));
      }
      const svg = fig.querySelector('svg');
      const box = svg.getBoundingClientRect();
      const texts = [...svg.querySelectorAll('text')].filter(t => t.textContent.trim() && t.getBoundingClientRect().width > 0);
      const rects = texts.map(t => { const r = t.getBoundingClientRect(); return { s: t.textContent.trim().slice(0, 40), x: r.x, y: r.y, w: r.width, h: r.height, fs: parseFloat(getComputedStyle(t).fontSize) }; });
      const outside = rects.filter(r => r.x < box.x - 0.5 || r.x + r.w > box.x + box.width + 0.5 || r.y < box.y - 0.5 || r.y + r.h > box.y + box.height + 0.5);
      const overlaps = [];
      for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i], b = rects[j];
        const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
        const iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
        if (ix > 1 && iy > 1) overlaps.push([a.s, b.s, Math.round(ix), Math.round(iy)]);
      }
      const visible = rects.filter(r => r.s !== 'loops' && r.s !== '循环');
      const minFs = Math.min(...visible.map(r => r.fs));
      const cap = document.querySelector('.caption')?.getBoundingClientRect();
      const ctl = document.querySelector('.controls')?.getBoundingClientRect() ?? document.querySelector('[class*=control]')?.getBoundingClientRect();
      return {
        counter: norm(sel?.textContent), step: fig.dataset.animationStep, phase: fig.dataset.animationPhase, final: fig.dataset.animationFinalPhase,
        svg: { top: Math.round(box.y), bottom: Math.round(box.bottom) },
        captionTop: cap ? Math.round(cap.y) : null, controlsBottom: ctl ? Math.round(ctl.bottom) : null,
        minFs: Math.round(minFs * 100) / 100, outside, overlaps,
      };
    })()`);
    rows.push({ ...c, step, ...data });
    const tag = `${c.lang}-${c.w || 'desktop'}-s${step}`;
    if (data.counter !== `0${step} / 10`) fails.push(`${tag}: counter ${data.counter}`);
    if (data.outside.length) fails.push(`${tag}: ${data.outside.length} text outside svg: ${data.outside.map(o => o.s).join(' | ')}`);
    if (data.overlaps.length) fails.push(`${tag}: ${data.overlaps.length} overlaps: ${JSON.stringify(data.overlaps.slice(0, 3))}`);
    if (data.minFs < 10) fails.push(`${tag}: min font ${data.minFs}`);
    if (c.w && (data.controlsBottom === null || data.controlsBottom > 844)) fails.push(`${tag}: controls bottom ${data.controlsBottom} > 844`);
    if (c.w && (data.captionTop === null || data.captionTop > 844)) fails.push(`${tag}: caption top ${data.captionTop} > 844`);
    if (process.env.SHOT) {
      const png = await tab.screenshot();
      writeFileSync(`${out}/${tag}.png`, png);
    }
    await tab.close();
  }
}
writeFileSync(`${out}/report.json`, JSON.stringify({ rows, fails }, null, 2));
console.log(rows.map(r => `${r.lang}-${r.w || 'desktop'}-s${r.step}: cap ${r.captionTop} ctl ${r.controlsBottom} minFs ${r.minFs} out ${r.outside.length} ov ${r.overlaps.length}`).join('\n'));
console.log(fails.length ? `FAIL\n  ${fails.join('\n  ')}` : 'all pass');
await b.close();
process.exit(fails.length ? 1 : 0);
