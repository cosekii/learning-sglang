// Voxt-126: floating-pill Step 7 shows the limit checks as a priority list.
// One loop covers 5 phases; sample it and prove the note + matched card change.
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
      if (s.display === 'none' || s.visibility === 'hidden') return false;
    }
    return true;
  }).map((t) => t.textContent.trim());
  const note = texts.find((t) => /stops in|in pieces|无提示|停$|分段/.test(t)) || null;
  const sizes = [...svg.querySelectorAll('text')].filter((t) => {
    if (!t.textContent.trim()) return false;
    for (let n = t; n && n !== svg; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) < 0.05) return false;
    }
    return true;
  }).map((t) => { const m = t.getScreenCTM(); return m ? parseFloat(getComputedStyle(t).fontSize) * Math.hypot(m.b, m.d) : 0; });
  return {
    step: viz?.getAttribute('data-animation-step'),
    phase: viz?.getAttribute('data-animation-phase'),
    note,
    caseB: texts.some((t) => /CASE B|例子 B/.test(t)),
    also: texts.some((t) => /also true|也成立/.test(t)),
    matched: texts.some((t) => /matched · shown|命中 · 显示/.test(t)),
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
  };
})()`;

const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const failures = [], rows = [];
try {
  for (const view of views) {
    const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
    await page.goto(chapter);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
    await page.goto(`${chapter}?step=7`);
    await sleep(600);
    const notes = new Set(), phases = new Set();
    let caseB = false, also = false, matched = false, minFont = Infinity;
    for (let i = 0; i < 34; i++) {
      const s = await page.evaluate(probe);
      if (s.step !== '6') failures.push(`${view.name}: wrong step ${s.step}`);
      if (s.note) notes.add(s.note);
      if (s.phase != null) phases.add(s.phase);
      caseB ||= s.caseB; also ||= s.also; matched ||= s.matched;
      if (s.minFont) minFont = Math.min(minFont, s.minFont);
      await sleep(250);
    }
    writeFileSync(`${out}/${view.name}-final.png`, await page.screenshot());
    rows.push({ view: view.name, notes: [...notes], phases: [...phases], caseB, also, matched, minFont });
    if (notes.size < 2) failures.push(`${view.name}: note did not change (${[...notes]})`);
    if (phases.size < 3) failures.push(`${view.name}: phases ${[...phases]}`);
    if (!caseB) failures.push(`${view.name}: case B (both near) never shown`);
    if (!also) failures.push(`${view.name}: "also true / skipped" never shown`);
    if (!matched) failures.push(`${view.name}: matched card never shown`);
    if (!(minFont >= 10)) failures.push(`${view.name}: min font ${minFont}`);
    await page.close();
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}
writeFileSync(`${out}/report.json`, JSON.stringify({ failures, rows }, null, 2));
console.log(JSON.stringify({ failures, rows }, null, 2));
process.exit(failures.length ? 1 : 0);
