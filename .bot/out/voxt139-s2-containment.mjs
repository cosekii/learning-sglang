// Voxt-139 / Voxt-208 gate for Inside Voxt Ch.13 Step 2 (live pass).
// The coordinator's 2026-12-15 16:00 review found the blue PCM frame row drawn
// over the step's subtitle on Chinese 390 px. The earlier audit only compared
// text with text and text with lines, so a filled block over a glyph passed.
// This scan adds the missing shape-vs-text check: a filled rect may not cross a
// visible glyph box unless the text sits wholly inside that rect (a label inside
// its own chip). Reads every phase of Step 2 in en/zh at 360/390/430/1440 px.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/voxt139-s2-containment';
mkdirSync(out, { recursive: true });

const read = `(() => {
  const viz = document.querySelector('.viz');
  const svg = viz?.querySelector('svg');
  if (!svg) return { missing: true };
  const shown = (el) => {
    if (!el.textContent.trim()) return false;
    for (let n = el; n && n !== svg; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < 0.02) return false;
    }
    const b = el.getBoundingClientRect();
    return b.width > 0 && b.height > 0;
  };
  const box = svg.getBoundingClientRect();
  const rel = (b) => ({ l: b.left - box.left, r: b.right - box.left, t: b.top - box.top, b: b.bottom - box.top });
  const texts = [...svg.querySelectorAll('text')].filter(shown).map((el) => {
    const b = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    const size = ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : null;
    return { text: el.textContent.trim().replace(/\\s+/g, ' '), ...rel(b), size };
  });
  const blocks = [];
  for (const el of svg.querySelectorAll('rect, circle, path, polygon')) {
    const st = getComputedStyle(el);
    if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) < 0.02) continue;
    const fill = (el.getAttribute('fill') || st.fill || '').trim();
    if (!fill || fill === 'none' || /--bg\\b/.test(fill)) continue;
    const b = el.getBoundingClientRect();
    if (b.width < 2 || b.height < 2) continue;
    blocks.push({ tag: el.tagName.toLowerCase(), fill, ...rel(b) });
  }
  const clips = [];
  const TOL = 1.5;
  for (const t of texts) {
    for (const k of blocks) {
      const ox = Math.min(t.r, k.r) - Math.max(t.l, k.l);
      const oy = Math.min(t.b, k.b) - Math.max(t.t, k.t);
      if (ox <= TOL || oy <= TOL) continue;
      const inside = t.l >= k.l - TOL && t.r <= k.r + TOL && t.t >= k.t - TOL && t.b <= k.b + TOL;
      if (inside) continue;
      clips.push({ text: t.text.slice(0, 46), fill: k.fill, ox: +ox.toFixed(2), oy: +oy.toFixed(2), block: { l: +k.l.toFixed(1), t: +k.t.toFixed(1), r: +k.r.toFixed(1), b: +k.b.toFixed(1) } });
    }
  }
  return {
    step: Number(viz.getAttribute('data-animation-step')),
    phase: Number(viz.getAttribute('data-animation-phase')),
    final: Number(viz.getAttribute('data-animation-final-phase')),
    minFont: texts.length ? +Math.min(...texts.map((t) => t.size)).toFixed(2) : null,
    clips,
    texts: texts.map((t) => t.text),
  };
})()`;

async function waitPhase(page, index, k) {
  const end = Date.now() + 30000;
  while (Date.now() < end) {
    const s = await page.evaluate(read);
    if (s && !s.missing && s.step === index && s.phase === k) {
      await sleep(250);
      const t = await page.evaluate(read);
      if (t && !t.missing && t.step === index && t.phase === k) return t;
    }
    await sleep(50);
  }
  return null;
}

const views = [];
for (const width of [360, 390, 430]) views.push({ lang: 'zh', width, mobile: true });
views.push({ lang: 'zh', width: 1440, mobile: false });
views.push({ lang: 'en', width: 390, mobile: true });
views.push({ lang: 'en', width: 1440, mobile: false });

const browser = await launch({ width: 390, height: 844 });
const keep = setInterval(() => {}, 1000);
const cases = [];
try {
  for (const v of views) {
    const page = await browser.tab({ width: v.width, height: 844, mobile: v.mobile });
    const url = `${base}/voxt/ch/meeting-live-and-final/?step=2`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang','${v.lang}'); localStorage.setItem('deep','0')`);
    await page.goto(url);
    for (let k = 0; k <= 6; k++) {
      const s = await waitPhase(page, 1, k);
      if (s && k === 6) writeFileSync(`${out}/s2-${v.lang}-${v.width}-final.png`, await page.screenshot());
      cases.push({ lang: v.lang, width: v.width, phase: k, ok: !!s, minFont: s?.minFont ?? null, clips: s?.clips ?? null });
    }
    await page.close();
  }
} finally {
  clearInterval(keep);
  await browser.close();
}

const failures = cases.filter((c) => !c.ok || (c.clips && c.clips.length));
writeFileSync(`${out}/report.json`, JSON.stringify({ cases }, null, 2));
console.log(JSON.stringify({ failures: failures.length, of: cases.length, first: failures.slice(0, 4).map((c) => ({ lang: c.lang, width: c.width, phase: c.phase, clips: c.clips })) }, null, 2));
if (failures.length) process.exit(1);
