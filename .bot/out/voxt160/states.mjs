import { launch, sleep } from '../../../scripts/lib/browser.mjs';
import { writeFileSync } from 'node:fs';
const base = 'http://localhost:4329/learning-sglang';
const browser = await launch({ port: 9344 });
const snap = `(() => ({ phase: +document.querySelector('.viz').dataset.animationPhase,
  texts: [...document.querySelectorAll('.viz svg text')].filter(e=>{const o=+getComputedStyle(e).opacity; const r=e.getBoundingClientRect(); return o>0.5 && r.width>0}).map(e=>e.textContent.trim()).filter(Boolean) }))()`;
async function sample(url, opts, duration, label) {
  const page = await browser.tab(opts); await page.goto(url); await sleep(700);
  const byPhase = {};
  const t0 = Date.now();
  while (Date.now()-t0 < duration) {
    const s = await page.evaluate(snap);
    byPhase[s.phase] = s.texts;
    await sleep(250);
  }
  await page.close();
  return { label, byPhase };
}
const filter = (texts) => texts.filter(t=>/REQUEST|RETURNS|final check|first answer|same echo|FAILED|accepted|translated|译|保留|同一/.test(t));
const out = {};
out.rewriteDesktop = await sample(`${base}/voxt/ch/rewrite-and-translate/?step=6`, { width: 1440, height: 900 }, 6500, 'rewrite desk');
out.rewritePhone = await sample(`${base}/voxt/ch/rewrite-and-translate/?step=6`, { width: 390, height: 844, mobile: true }, 6500, 'rewrite phone');
out.composeDesktop = await sample(`${base}/voxt/ch/compose-and-cleanup/?step=7`, { width: 1440, height: 900 }, 8000, 'compose desk');
out.composePhone = await sample(`${base}/voxt/ch/compose-and-cleanup/?step=7`, { width: 390, height: 844, mobile: true }, 8000, 'compose phone');
const clean = {};
for (const [k,v] of Object.entries(out)) {
  clean[k] = { label: v.label, phases: Object.fromEntries(Object.entries(v.byPhase).map(([p,t])=>[p, filter(t)])) };
}
writeFileSync('.bot/out/voxt160/states.json', JSON.stringify(clean, null, 1));
browser.close();
for (const [k,v] of Object.entries(clean)) { console.log('##', k); for (const [p,t] of Object.entries(v.phases)) console.log(' phase',p,'·',t.join(' | ')); }
