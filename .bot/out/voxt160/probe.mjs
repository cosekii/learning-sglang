import { launch, sleep } from '../../../scripts/lib/browser.mjs';
const base = 'http://localhost:4329/learning-sglang';
const browser = await launch({ port: 9342 });
let fail = 0;
const allTexts = `(() => [...document.querySelectorAll('.viz svg text')].map(e=>{const r=e.getBoundingClientRect();return {t:e.textContent.trim().slice(0,48), x:r.x,y:r.y,w:r.width,h:r.height,o:+getComputedStyle(e).opacity}}).filter(t=>t.o>0.05 && t.w && t.h))()`;
async function shot(url, opts, wait) {
  const page = await browser.tab(opts);
  await page.goto(url); await sleep(wait);
  const info = await page.evaluate(`(() => {
    const r=(e)=> e? (()=>{const b=e.getBoundingClientRect();return {top:+b.top.toFixed(2),bottom:+b.bottom.toFixed(2),h:+b.height.toFixed(2)}})():null;
    return {counter:document.querySelector('.counter')?.textContent, controls:r(document.querySelector('.controls')), svg:r(document.querySelector('.viz svg')), doc:document.documentElement.scrollHeight};
  })()`);
  const focus = await page.evaluate(`(() => [...document.querySelectorAll('.motion-focus')].map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}}))()`);
  const texts = await page.evaluate(allTexts);
  await page.close();
  return { info, focus, texts };
}
function assertFocus(label, res, panelTexts) {
  const f = res.focus[0];
  if (!f) { console.log(label, 'NO FOCUS FRAME'); fail++; return; }
  console.log(label, 'focus', JSON.stringify({y:+f.y.toFixed(2), b:+(f.y+f.h).toFixed(2), h:+f.h.toFixed(2)}));
  for (const t of res.texts) {
    const inside = t.x >= f.x-0.5 && t.y >= f.y-0.5 && t.x+t.w <= f.x+f.w+0.5 && t.y+t.h <= f.y+f.h+0.5;
    const overlaps = !(t.x >= f.x+f.w || t.x+t.w <= f.x || t.y >= f.y+f.h || t.y+t.h <= f.y);
    // any text the frame cuts through (partial overlap) is a failure
    if (overlaps && !inside) { console.log('  CROSS', JSON.stringify({t:t.t, y0:+t.y.toFixed(2), y1:+(t.y+t.h).toFixed(2)})); fail++; }
  }
  // named panel texts must be fully inside
  for (const needle of panelTexts) {
    const t = res.texts.find(x=>x.t.includes(needle));
    if (!t) { console.log('  MISSING', needle); fail++; continue; }
    if (!(t.x >= f.x-0.5 && t.y >= f.y-0.5 && t.x+t.w <= f.x+f.w+0.5 && t.y+t.h <= f.y+f.h+0.5)) { console.log('  OUTSIDE', needle); fail++; }
  }
}
const r17d = await shot(`${base}/voxt/ch/rewrite-and-translate/?step=6`, { width: 1440, height: 900 }, 5200);
const r17p = await shot(`${base}/voxt/ch/rewrite-and-translate/?step=6`, { width: 390, height: 844, mobile: true }, 5200);
assertFocus('rewrite desk', r17d, ['REQUEST FAILS','RETURNS THE ECHO','final check: still an echo']);
assertFocus('rewrite phone', r17p, ['REQUEST FAILS','RETURNS THE ECHO','final check: echo']);
const r6p = await shot(`${base}/voxt/ch/compose-and-cleanup/?step=7`, { width: 390, height: 844, mobile: true }, 7000);
const r6d = await shot(`${base}/voxt/ch/compose-and-cleanup/?step=7`, { width: 1440, height: 900 }, 7000);
console.log('rewrite phone', JSON.stringify(r17p.info));
console.log('compose phone', JSON.stringify(r6p.info));
console.log(fail ? `FAIL ${fail}` : 'all geometry ok');
browser.close(); process.exit(fail?1:0);
