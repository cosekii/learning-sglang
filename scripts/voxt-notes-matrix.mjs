// Voxt Ch.44 mechanism-animation matrix. For every step it captures one named object's state at
// an early phase and at the final phase, asserts the intended transition on that same object, and
// saves both states for review. It runs English and Chinese, desktop and a 390 px phone, by a
// direct ?step= link and by walking forward from the previous step. This is mechanism/DOM
// evidence; R6, #4/#5 and a cold read are separate gates.
// usage: node scripts/voxt-notes-matrix.mjs [baseUrl]
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const url = (step) => `${base}/voxt/ch/notes/?step=${step}`;
const OUT = new URL('../.bot/out/voxt-notes-matrix/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const FINAL = { 1: 3, 2: 3, 3: 3, 4: 3 };
const OBJECT = {
  1: 'note session card',
  2: 'one note row',
  3: 'one History row with Retry',
  4: 'the rows after edit and delete',
};

const probe = (n) => `(() => {
  const f = document.querySelector('figure.viz');
  if (!f) return null;
  const d = f.dataset;
  switch (${n}) {
    case 1: return { session: d.step0Session };
    case 2: return { note: d.step1Note };
    case 3: return { note: d.step2Note, history: d.step2History, retry: d.step2Retry };
    case 4: return { count: d.step3Count, edited: d.step3Edited, deleted: d.step3Deleted };
  }
  return null;
})()`;

const overflow = `(() => {
  const f = document.querySelector('figure.viz');
  return { step: +f.dataset.animationStep, phase: +f.dataset.animationPhase, pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
})()`;

const waitPhase = async (page, want, stepIndex) => {
  for (let i = 0; i < 160; i++) {
    const s = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); return f ? [+f.dataset.animationStep, +f.dataset.animationPhase] : null; })()`);
    if (s && s[0] === stepIndex && s[1] === want) { await sleep(240); return true; }
    await sleep(80);
  }
  return false;
};

const waitStep = async (page, stepIndex) => {
  for (let i = 0; i < 100; i++) {
    const s = await page.evaluate(`+document.querySelector('figure.viz')?.dataset.animationStep`);
    if (s === stepIndex) { await sleep(200); return true; }
    await sleep(80);
  }
  return false;
};

const checkTransition = (n, early, late) => {
  if (!early || !late) return false;
  if (n === 1) return early.session === 'none' && (late.session === 'open' || late.session === 'stopped');
  if (n === 2) return early.note === 'none' && late.note === 'saved';
  if (n === 3) return early.note === 'none' && early.history === 'none' && late.note === 'saved-live-text' && late.history === 'yes' && late.retry === 'updated';
  if (n === 4) return early.count === '3' && late.count === '2' && early.edited === 'no' && late.edited === 'yes' && early.deleted === 'none' && late.deleted === 'call the plumber';
  return false;
};

const browser = await launch({ port: 9364 });
const report = { base, checks: 0, failures: [], states: [] };

const langs = process.env.ONLY_LANG ? [process.env.ONLY_LANG] : ['en', 'zh'];
const views = process.env.ONLY_VIEW === 'desktop' ? [['desktop', 1440, 900, false]] : process.env.ONLY_VIEW === 'phone' ? [['phone', 390, 844, true]] : [['desktop', 1440, 900, false], ['phone', 390, 844, true]];
const entries = process.env.ONLY_ENTRY ? [process.env.ONLY_ENTRY] : ['direct', 'walk'];

for (const lang of langs) {
  for (const [view, width, height, mobile] of views) {
    // Direct entry: a fresh ?step=N for every step.
    if (entries.includes('direct')) {
    console.error('start', lang, view, 'direct');
    const page = await browser.tab({ width, height, mobile });
    await page.goto(url(1));
    await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
    await page.goto(url(1));
    for (let n = 1; n <= 4; n++) {
      await page.goto(url(n));
      if (!(await waitStep(page, n - 1))) report.failures.push({ lang, view, entry: 'direct', step: n, issue: 'wrong step after direct load' });
      await capture(page, n, { lang, view, entry: 'direct' });
    }
    await page.close();
    }

    // Previous entry: start at step 1 and walk forward.
    if (entries.includes('walk')) {
    console.error('start', lang, view, 'walk');
    const walk = await browser.tab({ width, height, mobile });
    await walk.goto(url(1));
    await walk.evaluate(`localStorage.setItem('lang', '${lang}')`);
    await walk.goto(url(1));
    for (let n = 1; n <= 4; n++) {
      if (n > 1) {
        await walk.press('ArrowRight');
        if (!(await waitStep(walk, n - 1))) report.failures.push({ lang, view, entry: 'walk', step: n, issue: 'walk did not reach step' });
      }
      await capture(walk, n, { lang, view, entry: 'walk' });
    }
    await walk.close();
    }
  }
}

async function capture(page, n, rec) {
  console.error('capture', JSON.stringify(rec), 'step', n);
  const earlyOk = await waitPhase(page, 0, n - 1);
  const early = await page.evaluate(probe(n));
  const finalOk = await waitPhase(page, FINAL[n], n - 1);
  const late = await page.evaluate(probe(n));
  const ov = await page.evaluate(overflow);
  const ok = checkTransition(n, early, late);
  report.checks += 5;
  if (!earlyOk) report.failures.push({ ...rec, step: n, issue: 'early phase never reached' });
  if (!finalOk) report.failures.push({ ...rec, step: n, issue: 'final phase never reached' });
  if (ov.step !== n - 1) report.failures.push({ ...rec, step: n, issue: `wrong step ${ov.step}` });
  if (ov.pageOverflow > 1) report.failures.push({ ...rec, step: n, issue: `page overflow ${ov.pageOverflow}` });
  if (!ok) report.failures.push({ ...rec, step: n, issue: `object transition failed ${JSON.stringify({ early, late })}` });
  report.states.push({ ...rec, step: n, object: OBJECT[n], early, final: late, category: ok ? 'M' : 'X' });
}

const perStep = {};
for (const s of report.states) {
  perStep[s.step] ??= { step: s.step, object: s.object, configs: 0, ok: 0 };
  perStep[s.step].configs++;
  if (s.category === 'M') perStep[s.step].ok++;
}
const census = { M: 0, S: 0, F: 0, X: 0 };
for (const p of Object.values(perStep)) {
  const allOk = p.ok === p.configs;
  census[allOk ? 'M' : 'X']++;
  p.category = allOk ? 'M' : 'X';
}
writeFileSync(new URL('report.json', OUT), JSON.stringify({ ...report, perStep, census, censusMeaning: 'M mechanism object changes; S pre-written static result; F focus tour only; X phase but unproven' }, null, 2));
console.log(JSON.stringify({ checks: report.checks, sessions: report.states.length, census, perStep, failures: report.failures.slice(0, 12), failureCount: report.failures.length }, null, 2));
await browser.close();
process.exit(report.failures.length ? 1 : 0);
