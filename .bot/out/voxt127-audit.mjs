// Voxt-127 audit: dictionary-import Step 3 merge must be derivable from the shown file.
// En desktop / 中文 desktop / 中文 390 × direct / previous; two mechanism states for Step 3
// (before merge: aliases "Ascend", PostgreSQL not here, counts 0; after: aliases "Ascend, AscendVC",
// PostgreSQL added, counts 1/1/1); Steps 1-2 final capture; all-visible font >=10 CSS px.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = 'http://localhost:4321/learning-sglang';
const chapter = `${base}/voxt/ch/dictionary-import/`;
const out = '.bot/out/voxt127-dictionary-import';
mkdirSync(out, { recursive: true });

// Extract visible SVG text plus the specific lines the merge changes.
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
  const ascendAlias = str.find((x) => /^(aliases:|别名：)/.test(x) && /Ascend/.test(x)) || '';
  const countLine = str.find((x) => /(new |新增 )\\d/.test(x)) || '';
  return {
    step: viz?.getAttribute('data-animation-step'),
    phase: viz?.getAttribute('data-animation-phase'),
    finalPhase: viz?.getAttribute('data-animation-final-phase'),
    counter: (document.querySelector('.counter')?.textContent || '').replace(/\\s+/g, ' ').trim(),
    ascendAlias, countLine,
    fileHasAliasVC: str.some((x) => /Ascend NPU[ =·]+AscendVC/.test(x)),
    dictAliasHasVC: /AscendVC/.test(ascendAlias),
    dictAliasHasAscend: /Ascend/.test(ascendAlias),
    pgNotYet: str.some((x) => /^(not here yet|还没有)$/.test(x)),
    pgAdded: str.some((x) => /^(alias: |别名：)postgres$/.test(x)),
    counts1: /\\b1\\b/.test(countLine) && !/\\b0\\b/.test(countLine),
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
    texts: str,
  };
})()`;

const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const failures = [], rows = [];
const waitPhase = async (page, p) => { for (let i = 0; i < 90; i++) { const s = await page.evaluate(probe); if (s.phase === p) return s; await sleep(100); } return null; };
try {
  for (const view of views) {
    for (const entry of ['direct', 'previous']) {
      const name = `${view.name}-${entry}`;
      const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '0')`);
      if (entry === 'direct') await page.goto(`${chapter}?step=3`);
      else { await page.goto(`${chapter}?step=2`); await sleep(1200); await page.press('ArrowRight'); }

      let ok = false;
      for (let i = 0; i < 80; i++) { const s = await page.evaluate(probe); if (s.step === '2') { ok = true; break; } await sleep(100); }
      if (!ok) failures.push(`${name}: did not hydrate step 3`);
      const counter = (await page.evaluate(probe)).counter;
      if (counter !== '03 / 05') failures.push(`${name}: counter "${counter}"`);

      // before state: wait for the lap's phase 0, probe it, screenshot at once
      const before = await waitPhase(page, '0');
      if (!before) failures.push(`${name}: never saw phase 0`);
      else {
        if (before.fileHasAliasVC !== true) failures.push(`${name}: file card missing AscendVC`);
        if (before.dictAliasHasVC) failures.push(`${name}: dictionary already showed AscendVC before merge`);
        if (before.dictAliasHasAscend !== true) failures.push(`${name}: dictionary missing existing Ascend before merge`);
        if (!before.pgNotYet) failures.push(`${name}: PostgreSQL not in "not here yet" state before merge`);
        if (before.pgAdded) failures.push(`${name}: PostgreSQL already added before merge`);
        if (before.counts1) failures.push(`${name}: counts advanced before merge`);
        writeFileSync(`${out}/${name}-before.png`, await page.screenshot());
      }

      // sample one lap to prove the mechanism moves and catch the after state
      const states = [];
      const t0 = Date.now();
      for (let i = 0; i < 50; i++) { const s = await page.evaluate(probe); s.at = Date.now() - t0; states.push(s); await sleep(150); }
      const phases = [...new Set(states.map((s) => s.phase))].sort();
      const minFont = Math.min(...states.map((s) => s.minFont).filter((v) => typeof v === 'number'));
      const after = [...states].reverse().find((s) => s.phase === '3');
      if (minFont < 10) failures.push(`${name}: min font ${minFont}`);
      if (!after) failures.push(`${name}: never saw final phase (${phases.join(',')})`);
      else {
        if (!after.dictAliasHasVC) failures.push(`${name}: dictionary never gains AscendVC`);
        if (!after.dictAliasHasAscend) failures.push(`${name}: dictionary lost existing Ascend`);
        if (!after.pgAdded) failures.push(`${name}: PostgreSQL never added`);
        if (!after.counts1) failures.push(`${name}: counts never reach updated 1`);
      }
      const changed = states.some((s) => s.phase !== states[0].phase && s.texts.join('|') !== states[0].texts.join('|'));
      if (!changed) failures.push(`${name}: no second mechanism state`);

      const fin = await waitPhase(page, '3');
      if (!fin) failures.push(`${name}: never reached final phase for screenshot`);
      writeFileSync(`${out}/${name}-final.png`, await page.screenshot());
      await page.close();
      rows.push({ name, counter, phases, minFont,
        before: before ? { ascendAlias: before.ascendAlias, countLine: before.countLine, pgNotYet: before.pgNotYet } : null,
        after: after ? { ascendAlias: after.ascendAlias, countLine: after.countLine, pgAdded: after.pgAdded } : null });
    }

    // Steps 1 and 2: final capture + key-text assertions. Phone step 1 omits the alias on its file card.
    for (const stepNo of [1, 2]) {
      const name = `${view.name}-step${stepNo}`;
      const want = stepNo === 2 ? /Ascend NPU, AscendVC/ : view.mobile ? /^Ascend NPU$/ : /Ascend NPU · AscendVC/;
      const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '0')`);
      await page.goto(`${chapter}?step=${stepNo}`);
      let s = null;
      for (let i = 0; i < 80; i++) { s = await page.evaluate(probe); if (s.step === String(stepNo - 1) && s.phase === s.finalPhase) break; await sleep(150); }
      const hasWant = (s?.texts || []).some((x) => want.test(x));
      if (s?.step !== String(stepNo - 1)) failures.push(`${name}: wrong step`);
      if (s?.minFont < 10) failures.push(`${name}: min font ${s.minFont}`);
      if (!hasWant) failures.push(`${name}: missing expected file text ${want}`);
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
