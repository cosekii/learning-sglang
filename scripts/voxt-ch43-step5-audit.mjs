// Voxt Ch.43 step 5: three constructed checks, each with its own saved available version.
// Check 1 (no saved) runs checking -> newer and shows the background Update button; check 2
// (no saved) is up to date with no update; check 3 (2.0.4 already saved) fails its recheck and
// keeps the saved Update button. Asserts the DOM attributes and the visible SVG text, in both
// languages, both viewports and both entries.
// usage: node scripts/voxt-ch43-step5-audit.mjs [baseUrl]
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const url = (step) => `${base}/voxt/ch/update-checks/?step=${step}`;
const OUT = new URL('../.bot/out/voxt-ch43-step5/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const SNAP = `(() => {
  const figure = document.querySelector('figure.viz');
  const svg = figure.querySelector('svg');
  const text = [...svg.querySelectorAll('text')].map((t) => t.textContent.trim()).filter(Boolean).join(' | ');
  return {
    step: +figure.dataset.animationStep,
    phase: +figure.dataset.animationPhase,
    dialog: figure.dataset.step4Dialog,
    saved: figure.dataset.step4Saved,
    background: figure.dataset.step4Background,
    text,
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()`;

// A state is coherent when the saved version and the visible Update text match the dialog.
// An up-to-date dialog never shows a saved update; a newer dialog always does; a failed
// recheck may keep an already-saved update; a first check starts with none.
const coherent = (s) => {
  const hasUpdate = /Update 2\.0\.4/.test(s.text);
  const hasFailLog = /failed check only|检查失败只写/.test(s.text);
  if (s.dialog !== 'error' && hasFailLog) return false;
  if (s.background !== (s.saved === 'none' ? 'none' : 'update-available')) return false;
  if (s.dialog === 'current') return s.saved === 'none' && !hasUpdate;
  if (s.dialog === 'newer') return hasUpdate;
  if (s.dialog === 'checking') return hasUpdate === (s.saved !== 'none');
  if (s.dialog === 'error') return s.saved !== 'none' ? hasUpdate : !hasUpdate;
  return false;
};

const gotoPhase = async (page, want) => {
  for (let i = 0; i < 140; i++) {
    const p = await page.evaluate(`+document.querySelector('figure.viz').dataset.animationPhase`);
    if (p === want) { await sleep(260); return true; }
    await sleep(80);
  }
  return false;
};

const browser = await launch({ port: 9362 });
const report = { base, checks: 0, failures: [], states: [] };
const EXPECT = { 0: 'checking', 1: 'newer', 2: 'current', 3: 'error' };
const SAVED = { 0: 'none', 1: '2.0.4', 2: 'none', 3: '2.0.4' };

for (const lang of ['en', 'zh']) {
  for (const [view, width, height, mobile] of [['desktop', 1440, 900, false], ['phone', 390, 844, true]]) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab({ width, height, mobile });
      await page.goto(url(5));
      await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
      if (entry === 'previous') {
        await page.goto(url(4));
        await sleep(700);
        await page.press('ArrowRight');
      } else {
        await page.goto(url(5));
      }
      await sleep(400);
      for (const phase of [0, 1, 2, 3]) {
        if (!(await gotoPhase(page, phase))) report.failures.push({ lang, view, entry, phase, issue: 'phase never reached' });
        const snap = await page.evaluate(SNAP);
        report.checks++;
        if (snap.step !== 4) report.failures.push({ lang, view, entry, phase, issue: `wrong step ${snap.step}` });
        if (snap.phase !== phase) report.failures.push({ lang, view, entry, phase, issue: `wrong phase ${snap.phase}` });
        if (snap.dialog !== EXPECT[phase]) report.failures.push({ lang, view, entry, phase, issue: `dialog ${snap.dialog}` });
        if (snap.saved !== SAVED[phase]) report.failures.push({ lang, view, entry, phase, issue: `saved ${snap.saved} want ${SAVED[phase]}` });
        if (!coherent(snap)) report.failures.push({ lang, view, entry, phase, issue: `incoherent: ${JSON.stringify({ dialog: snap.dialog, saved: snap.saved, background: snap.background, text: snap.text.slice(0, 120) })}` });
        if (phase === 2 && !/up to date|已是最新/.test(snap.text)) report.failures.push({ lang, view, entry, phase, issue: 'up-to-date text missing' });
        if ((phase === 0 || phase === 2) && /failed check only|检查失败只写/.test(snap.text)) report.failures.push({ lang, view, entry, phase, issue: 'non-failure phase shows a failed-check line' });
        if (phase === 3 && !/Couldn't check|没能检查更新/.test(snap.text)) report.failures.push({ lang, view, entry, phase, issue: 'failed text missing' });
        if (snap.overflow > 1) report.failures.push({ lang, view, entry, phase, issue: `page overflow ${snap.overflow}` });
        report.states.push({ lang, view, entry, phase, dialog: snap.dialog, saved: snap.saved, background: snap.background });
      }
      await page.close();
    }
  }
}

// Negative control: an up-to-date dialog beside a saved 2.0.4 update must be rejected.
report.checks++;
if (coherent({ dialog: 'current', saved: '2.0.4', background: 'update-available', text: 'Update 2.0.4' })) {
  report.failures.push({ control: 'negative', issue: 'current + saved update passed the coherence check' });
}

writeFileSync(new URL('report.json', OUT), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ checks: report.checks, failures: report.failures }, null, 2));
await browser.close();
process.exit(report.failures.length ? 1 : 0);
