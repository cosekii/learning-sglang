// Deep-dive drawer acceptance for microphone-to-voice-frames Steps 1-3 (EVAL 101, 144-145):
// open the drawer in English and Chinese at 1440/360/390/430 px and check aria-expanded, focus inside
// the panel, no document or .deep-body horizontal overflow, every KaTeX block and table inside the body,
// and (desktop) the visible stage text still at or above 10 CSS px with the drawer open.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const base = process.env.BASE || 'http://localhost:4325/learning-sglang';
const out = '.bot/out/voxt166-drawer';
mkdirSync(out, { recursive: true });
const b = await launch({ port: 0, width: 1440, height: 900 });
const seed = await b.tab();
await seed.goto(`${base}/voxt/ch/microphone-to-voice-frames/`);
await seed.close();
const fails = [];
const rows = [];
const CHECK = `(async () => {
  const norm = (s) => (s || '').replace(/\\s+/g, ' ').trim();
  const fig = document.querySelector('figure.viz');
  for (let i = 0; i < 160; i++) {
    const fin = fig?.dataset.animationFinalPhase;
    if (fig?.dataset.hydrated === 'true' && fin !== undefined && fig.dataset.animationPhase === fin) break;
    await new Promise(r => setTimeout(r, 100));
  }
  function panel0() { return document.querySelector('#deep-panel'); }
  const btn = [...document.querySelectorAll('button')].find(x => /Deep dive|深入讲解/.test(x.textContent));
  if (!btn) return { error: 'no deep button' };
  if (panel0()?.open) btn.click();
  await new Promise(r => setTimeout(r, 150));
  btn.click();
  await new Promise(r => setTimeout(r, 500));
  const panel = document.querySelector('#deep-panel');
  const open = !!panel?.open;
  const expanded = btn.getAttribute('aria-expanded');
  const inside = !!panel && panel.contains(document.activeElement);
  const de = document.documentElement;
  const docOverflow = de.scrollWidth - de.clientWidth;
  const body = panel?.querySelector('.deep-body');
  const bodyOverflow = body ? body.scrollWidth - body.clientWidth : null;
  const bodyBox = body?.getBoundingClientRect();
  const outside = [];
  if (bodyBox) {
    for (const el of body.querySelectorAll('.katex, table, .katex-display')) {
      const r = el.getBoundingClientRect();
      if (r.width && (r.left < bodyBox.left - 1 || r.right > bodyBox.right + 1)) outside.push((el.className || el.tagName) + ':' + Math.round(r.right - bodyBox.right));
    }
  }
  const svg = fig.querySelector('svg');
  const svgBox = svg.getBoundingClientRect();
  const stageTexts = [...svg.querySelectorAll('text')].filter(t => t.textContent.trim() && t.getBoundingClientRect().width > 0);
  const minFs = stageTexts.length ? Math.min(...stageTexts.map(t => { const ctm = t.getScreenCTM(); const sc = ctm ? Math.hypot(ctm.a, ctm.b) : 1; return parseFloat(getComputedStyle(t).fontSize) * sc; })) : null;
  const stageOutside = stageTexts.filter(t => { const r = t.getBoundingClientRect(); return r.left < svgBox.left - 0.5 || r.right > svgBox.right + 0.5; }).length;
  const cap = document.querySelector('.caption');
  const capLines = cap ? Math.round(cap.getBoundingClientRect().height / parseFloat(getComputedStyle(cap).lineHeight)) : null;
  return { open, expanded, inside, docOverflow, bodyOverflow, outside, minFs, stageOutside, capLines,
    focused: document.activeElement?.className || document.activeElement?.tagName,
    bodyBox: bodyBox ? { w: Math.round(bodyBox.width), h: Math.round(bodyBox.height) } : null };
})()`;
for (const lang of ['en', 'zh']) for (const w of [0, 360, 390, 430]) for (const step of [1, 2, 3]) {
  const tab = await b.tab(w ? { width: w, height: 844, mobile: true } : { width: 1440, height: 900 });
  await tab.goto(`${base}/voxt/ch/microphone-to-voice-frames/`);
  await tab.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`).catch(() => {});
  await tab.goto(`${base}/voxt/ch/microphone-to-voice-frames/?step=${step}`);
  const r = await tab.evaluate(CHECK);
  const tag = `${lang}-${w || 'desktop'}-s${step}`;
  rows.push({ lang, w, step, ...r });
  const fail = (m) => fails.push(`${tag}: ${m}`);
  if (r.error) fail(r.error);
  else {
    if (!r.open) fail('dialog not open');
    if (r.expanded !== 'true') fail(`aria-expanded ${r.expanded}`);
    if (!r.inside) fail('focus not inside the panel');
    if (r.docOverflow > 0) fail(`document horizontal overflow ${r.docOverflow}`);
    if (r.bodyOverflow !== null && r.bodyOverflow > 0) fail(`deep-body horizontal overflow ${r.bodyOverflow}`);
    if (r.outside.length) fail(`katex/table outside the body: ${r.outside.join(', ')}`);
    if (w === 0 && r.capLines !== null && r.capLines > 3) fail(`caption ${r.capLines} lines`);
  }
  writeFileSync(`${out}/${tag}.png`, await tab.screenshot());
  await tab.close();
}
// The stage font floor is a desktop gate: on a phone the modal covers the stage by design.
for (const r of rows) {
  if (!r.error && r.w === 0 && r.minFs !== null && r.minFs < 10) fails.push(`${r.lang}-desktop-s${r.step}: stage font ${r.minFs} with the drawer open`);
  if (!r.error && r.w === 0 && r.stageOutside > 0) fails.push(`${r.lang}-desktop-s${r.step}: ${r.stageOutside} stage text(s) outside the svg with the drawer open`);
}
writeFileSync(`${out}/report.json`, JSON.stringify({ rows, fails }, null, 2));
console.log(rows.map(r => `${r.lang}-${r.w || 'desktop'}-s${r.step}: open ${r.open} exp ${r.expanded} focus ${r.inside} doc ${r.docOverflow} body ${r.bodyOverflow} out ${r.outside?.length} minFs ${r.minFs} cap ${r.capLines} ${r.focused}`).join('\n'));
console.log(fails.length ? `FAIL\n  ${fails.join('\n  ')}` : 'all pass');
await b.close();
process.exit(fails.length ? 1 : 0);
