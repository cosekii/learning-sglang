import { launch, sleep } from '../../../scripts/lib/browser.mjs';
const BASE = process.env.BASE || 'http://localhost:4329/learning-sglang';
const SLUG = 'voxt/ch/floating-pill';
const MEASURE = `(() => {
  const norm = (s) => (s || '').replace(/\\s+/g, ' ').trim();
  const svg = document.querySelector('.canvas svg');
  const sb = svg.getBoundingClientRect();
  const out = [];
  let minFont = 99;
  const texts = [];
  for (const t of svg.querySelectorAll('text')) {
    const b = t.getBoundingClientRect();
    if (b.width < 0.5 || b.height < 0.5) continue;
    const cs = getComputedStyle(t);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) continue;
    const ctm = t.getScreenCTM();
    const scale = ctm ? Math.hypot(ctm.b, ctm.d) : 1;
    const fs = parseFloat(cs.fontSize) * scale;
    minFont = Math.min(minFont, fs);
    const rec = { text: norm(t.textContent).slice(0, 40), fs: Math.round(fs*100)/100, l: b.left, r: b.right, t: b.top, b: b.bottom };
    texts.push(rec);
    const edge = Math.max(sb.left - b.left, b.right - sb.right, 0);
    if (edge > 1) out.push('overflow ' + Math.ceil(edge) + 'px: ' + rec.text);
  }
  for (let i=0;i<texts.length;i++) for (let j=i+1;j<texts.length;j++) {
    const a=texts[i], b=texts[j];
    const ox = Math.min(a.r,b.r) - Math.max(a.l,b.l);
    const oy = Math.min(a.b,b.b) - Math.max(a.t,b.t);
    if (ox > 2 && oy > 2) out.push('overlap ' + Math.round(ox)+'x'+Math.round(oy) + ': "' + a.text + '" / "' + b.text + '"');
  }
  return { counter: norm(document.querySelector('.counter')?.textContent), step: document.querySelector('.viz')?.getAttribute('data-animation-step'), phase: document.querySelector('.viz')?.getAttribute('data-animation-phase'), minFont: Math.round(minFont*100)/100, out };
})()`;

const browser = await launch({ port: 9601 });
const rows = [];
for (const view of [{w:1440,h:900,mobile:false,tag:'desktop'},{w:360,h:844,mobile:true,tag:'360'},{w:390,h:844,mobile:true,tag:'390'},{w:430,h:844,mobile:true,tag:'430'}]) {
  for (const lang of ['en','zh']) {
    const page = await browser.tab({ width: view.w, height: view.h, mobile: view.mobile });
    await page.goto(`${BASE}/${SLUG}/?step=1`);
    if (lang==='zh') { await page.evaluate(`localStorage.setItem('lang','zh')`); await page.goto(`${BASE}/${SLUG}/?step=1`); }
    await sleep(5200);
    const m = await page.evaluate(MEASURE);
    rows.push({ view: view.tag, lang, ...m });
    await page.close();
  }
}
for (const r of rows) console.log(JSON.stringify(r));
await browser.close();
