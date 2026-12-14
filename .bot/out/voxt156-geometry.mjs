import { launch, sleep } from '../../scripts/lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4328/learning-sglang';
const SLUG = 'voxt/ch/compose-and-cleanup';
const MEASURE = `(() => {
  const norm = (s) => (s || '').replace(/\\s+/g, ' ').trim();
  const svg = document.querySelector('.canvas svg');
  const cap = document.querySelector('.caption');
  const ctl = document.querySelector('.controls');
  const viz = document.querySelector('.viz');
  const r = (el) => el ? el.getBoundingClientRect() : null;
  const abs = (el) => { const b = r(el); return b ? { top: Math.round((b.top + scrollY) * 100) / 100, bottom: Math.round((b.bottom + scrollY) * 100) / 100, height: Math.round(b.height * 100) / 100, width: Math.round(b.width * 100) / 100 } : null; };
  let minFont = 999;
  for (const t of (svg ? svg.querySelectorAll('text') : [])) {
    const b = t.getBoundingClientRect();
    if (b.width < 0.5 || b.height < 0.5) continue;
    const cs = getComputedStyle(t);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) continue;
    const ctm = t.getScreenCTM();
    const scale = ctm ? Math.hypot(ctm.b, ctm.d) : 1;
    const fs = parseFloat(cs.fontSize) * scale;
    minFont = Math.min(minFont, fs);
  }
  return {
    counter: norm(document.querySelector('.counter')?.textContent),
    step: viz?.getAttribute('data-animation-step'),
    phase: viz?.getAttribute('data-animation-phase'),
    final: viz?.getAttribute('data-animation-final-phase'),
    svg: abs(svg), cap: abs(cap), ctl: abs(ctl),
    doc: document.documentElement.scrollHeight,
    minFont: Math.round(minFont * 100) / 100,
    vw: document.documentElement.clientWidth,
  };
})()`;

const browser = await launch({ port: 9600 });
const out = [];
for (const width of [360, 390, 430]) {
  for (const lang of ['en', 'zh']) {
    for (const entry of ['direct', 'prev']) {
      for (const reduced of [true, false]) {
        const page = await browser.tab({ width, height: 844, mobile: true, reducedMotion: reduced });
        await page.goto(`${BASE}/voxt/ch/one-dictation/`);
        await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
        if (entry === 'direct') {
          await page.goto(`${BASE}/${SLUG}/?step=5`);
        } else {
          await page.goto(`${BASE}/${SLUG}/?step=4`);
          await sleep(300);
          await page.press('ArrowRight');
        }
        if (reduced) await sleep(500); else await sleep(6600);
        const m = await page.evaluate(MEASURE);
        out.push({ width, lang, entry, reduced, ...m });
        await page.close();
      }
    }
  }
}
console.log(JSON.stringify(out, null, 1));
await browser.close();
