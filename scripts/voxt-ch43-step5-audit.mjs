// Voxt Ch.43 step 5: the dialog must run one success flow (checking -> newer) and two
// separately labelled checks, and an available update must never appear beside an
// up-to-date answer. Checks the DOM across phases, both entries and both viewports.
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
    background: figure.dataset.step4Background,
    text,
  };
})()`;

// The invariant: an available update is shown exactly when the dialog is on the newer version.
const invariant = (s) => (s.background === 'update-available') === (s.dialog === 'newer');

const gotoPhase = async (page, want) => {
  for (let i = 0; i < 120; i++) {
    const p = await page.evaluate(`+document.querySelector('figure.viz').dataset.animationPhase`);
    if (p === want) { await sleep(260); return true; }
    await sleep(80);
  }
  return false;
};

const browser = await launch({ port: 9362 });
const report = { base, checks: 0, failures: [], states: [] };
const EXPECT = ['checking', 'newer', 'current', 'error'];

for (const [view, width, height, mobile] of [['desktop', 1440, 900, false], ['phone', 390, 844, true]]) {
  for (const entry of ['direct', 'previous']) {
    const page = await browser.tab({ width, height, mobile });
    if (entry === 'previous') {
      await page.goto(url(4));
      await sleep(800);
      await page.press('ArrowRight');
    } else {
      await page.goto(url(5));
    }
    await sleep(400);
    for (const phase of [0, 1, 2, 3]) {
      if (!(await gotoPhase(page, phase))) report.failures.push({ view, entry, phase, issue: 'phase never reached' });
      const snap = await page.evaluate(SNAP);
      report.checks++;
      if (snap.step !== 4) report.failures.push({ view, entry, phase, issue: `wrong step ${snap.step}` });
      if (snap.phase !== phase) report.failures.push({ view, entry, phase, issue: `wrong phase ${snap.phase}` });
      if (snap.dialog !== EXPECT[phase]) report.failures.push({ view, entry, phase, issue: `dialog ${JSON.stringify(snap.dialog)} want ${EXPECT[phase]}` });
      const bg = phase === 1 ? 'update-available' : 'none';
      if (snap.background !== bg) report.failures.push({ view, entry, phase, issue: `background ${JSON.stringify(snap.background)} want ${bg}` });
      if (!invariant(snap)) report.failures.push({ view, entry, phase, issue: 'up-to-date/newer coexist invariant broke' });
      if (phase === 1 && !/Update 2\.0\.4/.test(snap.text)) report.failures.push({ view, entry, phase, issue: 'the newer path does not show Update 2.0.4' });
      if (phase === 2) {
        if (/Update 2\.0\.4|is available/.test(snap.text)) report.failures.push({ view, entry, phase, issue: 'up to date shows an available update' });
        if (!/up to date/i.test(snap.text)) report.failures.push({ view, entry, phase, issue: 'up-to-date text missing' });
      }
      if (phase === 3 && /Update 2\.0\.4/.test(snap.text)) report.failures.push({ view, entry, phase, issue: 'the failed check shows an available update' });
      report.states.push({ view, entry, phase, dialog: snap.dialog, background: snap.background });
    }
    await page.close();
  }
}

// Negative control: the invariant must reject an up-to-date dialog beside an available update.
report.checks++;
if (invariant({ dialog: 'current', background: 'update-available' })) report.failures.push({ control: 'negative', issue: 'current + update-available passed the invariant' });

writeFileSync(new URL('report.json', OUT), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ checks: report.checks, failures: report.failures }, null, 2));
await browser.close();
process.exit(report.failures.length ? 1 : 0);
