// Voxt-162 Step 4 gate. Shows the same AXWebArea's two secure-input outcomes at
// the Go layer, in English and Chinese desktop and at 360/390/430 px phones,
// reached by `?step=4` and by ArrowRight from step 3. Each combination is read at
// phase 2 (before the exits) and at the final phase; screenshots are accepted only
// after the counter reads `04 / 05` and the phase is re-confirmed.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/voxt162-s4';
mkdirSync(out, { recursive: true });
const BUDGET = 844;

const read = `(() => {
  const viz = document.querySelector('.viz');
  const svg = viz?.querySelector('svg');
  if (!svg) return { missing: true };
  const box = svg.getBoundingClientRect();
  const vis = (el) => {
    if (!el.textContent.trim()) return false;
    for (let n = el; n && n !== svg; n = n.parentElement) {
      const st = getComputedStyle(n);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) < 0.02) return false;
    }
    const b = el.getBoundingClientRect();
    return b.width > 0 && b.height > 0;
  };
  const texts = [...svg.querySelectorAll('text')].filter(vis).map((el) => {
    const b = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    const size = ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : null;
    return { s: el.textContent.trim().replace(/\\s+/g, ' '), l: b.left - box.left, t: b.top - box.top, r: b.right - box.left, b: b.bottom - box.top, size };
  });
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const x = texts[i], y = texts[j];
    const ox = Math.min(x.r, y.r) - Math.max(x.l, y.l);
    const oy = Math.min(x.b, y.b) - Math.max(x.t, y.t);
    if (ox > 1 && oy > 1) overlaps.push({ a: x.s.slice(0, 34), b: y.s.slice(0, 34), ox: +ox.toFixed(1), oy: +oy.toFixed(1) });
  }
  const outOfBounds = texts.filter((x) => x.l < -1 || x.r > box.width + 1).map((x) => x.s.slice(0, 44));
  const controls = document.querySelector('.controls')?.getBoundingClientRect();
  return {
    step: Number(viz.getAttribute('data-animation-step')),
    phase: Number(viz.getAttribute('data-animation-phase')),
    finalPhase: Number(viz.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent?.replace(/\\s+/g, ' ').trim() ?? null,
    controlsBottom: controls ? +controls.bottom.toFixed(2) : null,
    minFont: texts.filter((x) => x.size !== null).length ? +Math.min(...texts.filter((x) => x.size !== null).map((x) => x.size)).toFixed(2) : null,
    overlaps, outOfBounds, texts: texts.map((x) => x.s),
  };
})()`;

const has = (s, re) => !!(s && s.texts.some((t) => re.test(t)));
const eq = (s, v) => !!(s && s.texts.some((t) => t === v));

async function waitState(page, idx, k) {
  const end = Date.now() + 25000;
  while (Date.now() < end) {
    const s = await page.evaluate(read);
    if (s && !s.missing && s.step === idx && s.phase === k) { await sleep(400); const t = await page.evaluate(read); if (t && !t.missing && t.step === idx && t.phase === k) return t; }
    await sleep(50);
  }
  return null;
}
async function shotAt(page, idx, k, path, attempts = 8) {
  for (let a = 0; a < attempts; a++) {
    const end = Date.now() + 25000;
    let found = false;
    while (Date.now() < end && !found) {
      const s = await page.evaluate(read);
      if (s && !s.missing && s.step === idx && s.phase === k) found = true; else await sleep(25);
    }
    if (!found) return null;
    const s = await page.evaluate(read);
    if (!s || s.counter !== '04 / 05') continue;
    const png = await page.screenshot();
    const after = await page.evaluate(read);
    if (after && after.step === idx && after.phase === k && after.counter === '04 / 05') { writeFileSync(path, png); return createHash('sha256').update(png).digest('hex'); }
  }
  return null;
}
const stateProblems = (s, label, budget) => {
  const p = [];
  if (!s) return [`${label} missing`];
  if (s.counter !== '04 / 05') p.push(`${label} counter is ${s.counter}`);
  if (s.controlsBottom === null || s.controlsBottom > budget) p.push(`${label} controls bottom ${s.controlsBottom} past ${budget}`);
  if (s.minFont === null || s.minFont < 10) p.push(`${label} min font ${s.minFont}`);
  if (s.overlaps.length) p.push(`${label} text overlap ${JSON.stringify(s.overlaps.slice(0, 2))}`);
  if (s.outOfBounds.length) p.push(`${label} text past edge ${JSON.stringify(s.outOfBounds.slice(0, 2))}`);
  return p;
};

const views = [{ lang: 'en', w: 1440, phone: false }, { lang: 'zh', w: 1440, phone: false }];
for (const lang of ['en', 'zh']) for (const w of [360, 390, 430]) views.push({ lang, w, phone: true });

const browser = await launch({ width: 1440, height: 900 });
const keep = setInterval(() => {}, 1000);
const cases = [];
let failures = 0;
try {
  for (const v of views) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab({ width: v.w, height: v.phone ? 844 : 900, mobile: v.phone });
      const u = `${base}/voxt/ch/deliver-text-safely/?step=4`;
      await page.goto(u);
      await page.evaluate(`localStorage.setItem('lang','${v.lang}');localStorage.setItem('deep','0')`);
      if (entry === 'direct') await page.goto(u);
      else { await page.goto(`${base}/voxt/ch/deliver-text-safely/?step=3`); await sleep(1000); await page.press('ArrowRight'); }
      const mid = await waitState(page, 3, 2);
      const fin = await waitState(page, 3, 5);
      const budget = v.phone ? BUDGET : 900;
      const problems = [...stateProblems(mid, 'phase 2', budget), ...stateProblems(fin, 'final', budget)];
      if (fin) {
        if (v.lang === 'zh') {
          for (const n of ['同一网页区域 · secure input 关着 → 贴入', '同一网页区域 · secure input 开着 → secureInput']) if (!eq(fin, n)) problems.push(`final missing ${n}`);
          if (!has(fin, /Go 专用：直接输入，当前 helper 到不了/)) problems.push('final missing the Go-only scope label');
          if (!has(fin, /helper：网页区域，开或关 → unknown → 贴入/)) problems.push('final missing the helper condition');
        } else {
          for (const n of ['same web area · secure input off → inserted', 'same web area · secure input on → secureInput']) if (!eq(fin, n)) problems.push(`final missing ${n}`);
          if (!has(fin, /Go only · direct input; current helper can't reach/)) problems.push('final missing the Go-only scope label');
          if (!has(fin, /helper: web area, off or on → unknown → inserted/)) problems.push('final missing the helper condition');
        }
        if (has(fin, /same · web area → inserted|网页区域\s*→\s*贴入/)) problems.push('final still states an unconditional web-area rule');
        if (mid && eq(mid, v.lang === 'zh' ? '同一网页区域 · secure input 关着 → 贴入' : 'same web area · secure input off → inserted')) problems.push('phase 2 already shows the final exits');
        if (mid && JSON.stringify(mid.texts) === JSON.stringify(fin.texts)) problems.push('phase 2 and final show the same text');
      }
      const sha = await shotAt(page, 3, 5, `${out}/final-${v.lang}-${v.w}-${entry}.png`);
      if (!sha) problems.push('could not capture a final screenshot');
      if ((v.w === 390) && mid) await shotAt(page, 3, 2, `${out}/p2-${v.lang}-${v.w}-${entry}.png`);
      if (problems.length) failures++;
      cases.push({ lang: v.lang, width: v.w, entry, phase2: mid && { counter: mid.counter, minFont: mid.minFont, overlaps: mid.overlaps.length }, final: fin && { counter: fin.counter, controlsBottom: fin.controlsBottom, minFont: fin.minFont, overlaps: fin.overlaps.length }, sha, problems });
      await page.close();
    }
  }
} finally {
  clearInterval(keep);
  await browser.close();
}

if (cases.length !== 16) failures++;
writeFileSync(`${out}/report.json`, JSON.stringify({ failures, cases }, null, 2));
console.log(JSON.stringify({ failures, cases: cases.map((c) => ({ v: `${c.lang}-${c.width}`, entry: c.entry, problems: c.problems })) }, null, 2));
if (failures) process.exit(1);
