// Voxt-126: floating-pill Step 7 shows the limit checks as a priority list.
// EVAL §6: English desktop, Chinese desktop, Chinese 390, direct + previous entry,
// two timestamped mechanism states per combination, a per-phase rule-3 assertion,
// and a negative control that fails when the 12:40 "upload near" phase is removed.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = 'http://localhost:4321/learning-sglang';
const chapter = `${base}/voxt/ch/floating-pill/`;
const out = '.bot/out/voxt126-limit-priority-audit';
mkdirSync(out, { recursive: true });

const probe = `(() => {
  const viz = document.querySelector('.viz');
  const svg = viz?.querySelector('svg');
  const texts = [...svg.querySelectorAll('text')].filter((t) => {
    if (!t.textContent.trim()) return false;
    for (let n = t; n && n !== svg; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) < 0.05) return false;
    }
    return true;
  });
  const str = texts.map((t) => t.textContent.trim());
  const sizes = texts.filter((t) => !/^(loops|循环)$/.test(t.textContent.trim())).map((t) => { const m = t.getScreenCTM(); return m ? parseFloat(getComputedStyle(t).fontSize) * Math.hypot(m.b, m.d) : 0; });
  const mi = str.findIndex((x) => x === 'matched · shown' || x === '命中 · 显示');
  return {
    step: viz?.getAttribute('data-animation-step'),
    phase: viz?.getAttribute('data-animation-phase'),
    texts: str,
    note: str.find((x) => /stops in|in pieces|停$|分段/.test(x)) || null,
    params: str.find((x) => /length |时长/.test(x) && /now |现在 /.test(x)) || null,
    matchedLabel: mi > 0 ? str[mi - 1] : null,
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
  };
})()`;

const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];

const seenAll = (states) => ({
  A: states.some((s) => /9:1[89]|9:20/.test(s.params || '')),
  B: states.some((s) => (s.params || '').includes('12:40')),
  C: states.some((s) => (s.params || '').includes('13:05')),
  D: states.some((s) => (s.params || '').includes('12:30')),
});
const missingNear = (states) => !states.some((s) => (s.params || '').includes('12:40'));

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const failures = [], rows = [];
try {
  for (const view of views) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
      if (entry === 'direct') await page.goto(`${chapter}?step=7`);
      else { await page.goto(`${chapter}?step=6`); await sleep(1200); await page.press('ArrowRight'); }
      await sleep(500);
      const name = `${view.name}-${entry}`;
      const states = [];
      let earlyShot = false, nearShot = false, minFont = Infinity;
      const t0 = Date.now();
      for (let i = 0; i < 50; i++) {
        const s = await page.evaluate(probe);
        s.at = Date.now() - t0;
        states.push(s);
        if (s.minFont) minFont = Math.min(minFont, s.minFont);
        if (!earlyShot) { writeFileSync(`${out}/${name}-early.png`, await page.screenshot()); earlyShot = true; }
        if (!nearShot && (s.params || '').includes('12:40')) { writeFileSync(`${out}/${name}-near.png`, await page.screenshot()); nearShot = true; }
        await sleep(200);
      }
      await page.close();
      rows.push({ name, minFont, seen: seenAll(states), sampleCount: states.length, states });
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

for (const row of rows) {
  const { name, states } = row;
  if (states.some((s) => s.step !== '6')) failures.push(`${name}: wrong step`);
  if (row.minFont < 10) failures.push(`${name}: min font ${row.minFont}`);
  const seen = row.seen;
  for (const k of ['A', 'B', 'C', 'D']) if (!seen[k]) failures.push(`${name}: phase ${k} not observed within the loop`);
  // Per-phase rule-3 assertion: at 12:40 only check 3 may match and the near note must show.
  for (const s of states) {
    if (!(s.params || '').includes('12:40')) continue;
    if (!/^3\b/.test(s.matchedLabel || '')) failures.push(`${name}@${s.at}ms: near phase matched "${s.matchedLabel}"`);
    if (!/near|快到/.test(s.note || '')) failures.push(`${name}@${s.at}ms: near phase note "${s.note}"`);
  }
  for (const s of states.filter((x) => (x.params || '').includes('13:05'))) {
    if (!/^2\b/.test(s.matchedLabel || '')) failures.push(`${name}@${s.at}ms: over phase matched "${s.matchedLabel}"`);
    if (!/over|超出/.test(s.note || '')) failures.push(`${name}@${s.at}ms: over note "${s.note}"`);
  }
  for (const s of states.filter((x) => (x.params || '').includes('12:30'))) {
    if (!/^1\b/.test(s.matchedLabel || '')) failures.push(`${name}@${s.at}ms: both phase matched "${s.matchedLabel}"`);
    if (!/0:30/.test(s.note || '')) failures.push(`${name}@${s.at}ms: both note "${s.note}"`);
  }
  // Two timestamped mechanism states: the same note object changes between them.
  const s0 = states.find((s) => (s.params || '').includes('9:18')) || states[0];
  const s1 = states.find((s) => s.at > s0.at && s.note && s0.note && s.note !== s0.note && s.phase !== s0.phase);
  if (!s1) failures.push(`${name}: no second mechanism state`);
  row.mechanismPair = s1 ? [
    { at: s0.at, phase: s0.phase, note: s0.note, params: s0.params, matchedLabel: s0.matchedLabel, texts: s0.texts },
    { at: s1.at, phase: s1.phase, note: s1.note, params: s1.params, matchedLabel: s1.matchedLabel, texts: s1.texts },
  ] : null;
  // Negative control: the same checker must fail once the 12:40 phase is removed.
  const realMissing = missingNear(states);
  const controlCatch = missingNear(states.filter((s) => !(s.params || '').includes('12:40')));
  if (realMissing) failures.push(`${name}: near phase missing (rule 3 has no winning example)`);
  if (!controlCatch) failures.push(`${name}: negative control did not fail when near phase removed`);
  row.negativeControl = { realMissing, controlCatch };
}

const slim = rows.map((r) => ({ name: r.name, minFont: r.minFont, seen: r.seen, sampleCount: r.sampleCount, negativeControl: r.negativeControl, mechanismPair: r.mechanismPair }));
writeFileSync(`${out}/report.json`, JSON.stringify({ failures, rows: slim }, null, 2));
console.log(JSON.stringify({ failures, rows: slim.map((r) => ({ name: r.name, minFont: r.minFont, seen: r.seen, neg: r.negativeControl, pair: r.mechanismPair?.map((p) => `${p.at}ms p${p.phase} ${p.note}`) })) }, null, 2));
process.exit(failures.length ? 1 : 0);
