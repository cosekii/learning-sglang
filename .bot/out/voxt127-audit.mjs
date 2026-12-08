// Voxt-127 audit: dictionary-import Step 2 (record parsing) and Step 3 (merge).
// Step 3 must be derivable from the shown file: file `Ascend NPU = AscendVC`, dictionary `Ascend` -> `Ascend, AscendVC`.
// Step 2 must show a real parse (output fields fill from the record), with complete records in three shapes.
// En desktop / 中文 desktop / 中文 390 × direct / previous; two mechanism states each; min font >=10 CSS px.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = 'http://localhost:4321/learning-sglang';
const chapter = `${base}/voxt/ch/dictionary-import/`;
const out = '.bot/out/voxt127-dictionary-import';
mkdirSync(out, { recursive: true });

const probe = `(() => {
  const viz = document.querySelector('.viz');
  const svg = viz?.querySelector('svg');
  const shown = (t) => {
    for (let n = t; n && n !== svg; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden' || parseFloat(s.opacity) < 0.05) return false;
    }
    return true;
  };
  const texts = [...svg.querySelectorAll('text')].filter((t) => t.textContent.trim() && shown(t));
  const str = texts.map((t) => t.textContent.trim());
  const sizes = texts.map((t) => { const m = t.getScreenCTM(); return m ? parseFloat(getComputedStyle(t).fontSize) * Math.hypot(m.b, m.d) : 0; });
  return {
    step: viz?.getAttribute('data-animation-step'),
    phase: viz?.getAttribute('data-animation-phase'),
    finalPhase: viz?.getAttribute('data-animation-final-phase'),
    counter: (document.querySelector('.counter')?.textContent || '').replace(/\\s+/g, ' ').trim(),
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
    texts: str,
  };
})()`;

const has = (s, re) => (s?.texts || []).some((x) => re.test(x));
const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const failures = [], rows = [];
const waitPhase = async (page, p) => { for (let i = 0; i < 90; i++) { const s = await page.evaluate(probe); if (s.phase === p) return s; await sleep(100); } return null; };
const openStep = async (page, view, target, prevFrom) => {
  await page.goto(chapter);
  await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '0')`);
  if (prevFrom == null) await page.goto(`${chapter}?step=${target}`);
  else { await page.goto(`${chapter}?step=${prevFrom}`); await sleep(1200); await page.press('ArrowRight'); }
  const want = String(target - 1);
  for (let i = 0; i < 80; i++) { const s = await page.evaluate(probe); if (s.step === want) return true; await sleep(100); }
  return false;
};
try {
  for (const view of views) {
    // Step 3 (merge): two mechanism states, 6 combos
    for (const entry of ['direct', 'previous']) {
      const name = `step3-${view.name}-${entry}`;
      const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
      if (!(await openStep(page, view, 3, entry === 'direct' ? null : 2))) failures.push(`${name}: did not hydrate step 3`);
      const counter = (await page.evaluate(probe)).counter;
      if (counter !== '03 / 05') failures.push(`${name}: counter "${counter}"`);
      const before = await waitPhase(page, '0');
      if (!before) failures.push(`${name}: never saw phase 0`);
      else {
        if (!has(before, /Ascend NPU[ =·]+AscendVC/)) failures.push(`${name}: file card missing AscendVC`);
        if (has(before, /^aliases: Ascend, AscendVC$|^别名：Ascend, AscendVC$/)) failures.push(`${name}: dictionary already merged before phase 0`);
        if (!has(before, /^(aliases: Ascend|别名：Ascend)$/)) failures.push(`${name}: dictionary missing existing Ascend before merge`);
      }
      const states = [];
      const t0 = Date.now();
      for (let i = 0; i < 50; i++) { const s = await page.evaluate(probe); s.at = Date.now() - t0; states.push(s); await sleep(150); }
      const phases = [...new Set(states.map((s) => s.phase))].sort();
      const minFont = Math.min(...states.map((s) => s.minFont).filter((v) => typeof v === 'number'));
      const after = [...states].reverse().find((s) => s.phase === '3');
      if (minFont < 10) failures.push(`${name}: min font ${minFont}`);
      if (!after) failures.push(`${name}: never saw final phase (${phases.join(',')})`);
      else {
        if (!has(after, /^aliases: Ascend, AscendVC$|^别名：Ascend, AscendVC$/)) failures.push(`${name}: dictionary never gains AscendVC`);
        if (!has(after, /(new |新增 )1/)) failures.push(`${name}: counts never reach updated 1`);
      }
      if (!states.some((s) => s.phase !== states[0].phase && s.texts.join('|') !== states[0].texts.join('|'))) failures.push(`${name}: no second mechanism state`);
      writeFileSync(`${out}/${name}-before.png`, await page.screenshot());
      const fin = await waitPhase(page, '3');
      if (!fin) failures.push(`${name}: never reached final phase for screenshot`);
      writeFileSync(`${out}/${name}-final.png`, await page.screenshot());
      await page.close();
      rows.push({ name, counter, phases, minFont, before: before ? before.texts.filter((x) => /Ascend/.test(x)) : null });
    }

    // Step 2 (parse): two mechanism states, 6 combos. Output fields must fill from the record.
    for (const entry of ['direct', 'previous']) {
      const name = `step2-${view.name}-${entry}`;
      const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
      if (!(await openStep(page, view, 2, entry === 'direct' ? null : 1))) failures.push(`${name}: did not hydrate step 2`);
      const counter = (await page.evaluate(probe)).counter;
      if (counter !== '02 / 05') failures.push(`${name}: counter "${counter}"`);
      const before = await waitPhase(page, '0');
      const outRe = /^(term: |词条：)Ascend NPU$/;
      const aliasRe = /^(aliases: |别名：)AscendVC$/;
      if (!before) failures.push(`${name}: never saw phase 0`);
      else {
        if (has(before, outRe)) failures.push(`${name}: output already filled before parse`);
        if (!has(before, /reading the file|正在读文件/)) failures.push(`${name}: no "reading" state before parse`);
      }
      const states = [];
      for (let i = 0; i < 50; i++) { const s = await page.evaluate(probe); states.push(s); await sleep(150); }
      const phases = [...new Set(states.map((s) => s.phase))].sort();
      const minFont = Math.min(...states.map((s) => s.minFont).filter((v) => typeof v === 'number'));
      const after = [...states].reverse().find((s) => s.phase === '3');
      if (minFont < 10) failures.push(`${name}: min font ${minFont}`);
      if (!after) failures.push(`${name}: never saw final phase (${phases.join(',')})`);
      else {
        if (!has(after, outRe)) failures.push(`${name}: output never fills term`);
        if (!has(after, aliasRe)) failures.push(`${name}: output never fills alias`);
        if (!has(after, /Ascend NPU, AscendVC/)) failures.push(`${name}: CSV record missing/partial`);
        if (!has(after, /Ascend NPU = AscendVC/)) failures.push(`${name}: text record missing`);
        if (!has(after, /a friend/)) failures.push(`${name}: CSV note a friend missing`);
        // Source-derived fixture check for the legacy export schema (Voxt/legacy_import.go:140-157):
        // top-level `entries` array, each with `term` and `replacementTerms`; a missing `entries` is rejected.
        const frags = (after.texts || []).filter((x) => /^\{|^\[\{|^"replacementTerms"|^\["AscendVC"/.test(x));
        let parsed = null;
        try { parsed = JSON.parse(frags.join('')); } catch {}
        if (!parsed) failures.push(`${name}: JSON export does not parse: ${frags.join('')}`);
        else if (!Array.isArray(parsed.entries)) failures.push(`${name}: JSON export missing entries`);
        else if (!parsed.entries.some((e) => e.term === 'Ascend NPU' && Array.isArray(e.replacementTerms) && e.replacementTerms.includes('AscendVC'))) failures.push(`${name}: JSON entries/term/replacementTerms wrong`);
      }
      const gained = before && after && !has(before, outRe) && has(after, outRe);
      if (!gained) failures.push(`${name}: output fields did not change across phases`);
      writeFileSync(`${out}/${name}-before.png`, await page.screenshot());
      const fin = await waitPhase(page, '3');
      if (!fin) failures.push(`${name}: never reached final phase for screenshot`);
      writeFileSync(`${out}/${name}-final.png`, await page.screenshot());
      await page.close();
      rows.push({ name, counter, phases, minFont, before: before ? before.texts.filter((x) => /reading|正在读|term|词条/.test(x)) : null, after: after ? after.texts.filter((x) => /term|词条|aliases|别名/.test(x)) : null });
    }

    // Step 1 (one list, one command): final capture + file-text assertion.
    {
      const name = `step1-${view.name}`;
      const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
      if (!(await openStep(page, view, 1, null))) failures.push(`${name}: did not hydrate step 1`);
      let s = null;
      for (let i = 0; i < 80; i++) { s = await page.evaluate(probe); if (s.step === '0' && s.phase === s.finalPhase) break; await sleep(150); }
      const want = view.mobile ? /^Ascend NPU$/ : /Ascend NPU · AscendVC/;
      if (s?.minFont < 10) failures.push(`${name}: min font ${s.minFont}`);
      if (!has(s, want)) failures.push(`${name}: missing expected file text ${want}`);
      writeFileSync(`${out}/${name}-final.png`, await page.screenshot());
      await page.close();
      rows.push({ name, counter: s?.counter, minFont: s?.minFont });
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}
writeFileSync(`${out}/report.json`, JSON.stringify({ failures, rows }, null, 2));
console.log(JSON.stringify({ failures, rows }, null, 2));
process.exit(failures.length ? 1 : 0);
