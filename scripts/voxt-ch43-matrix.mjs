// Voxt Ch.43 mechanism-animation matrix. For every step it captures one named object's state at
// an early phase and at the final phase (presence, text, fill, box), asserts the intended
// transition on that same object, and saves both states for review. It runs English and Chinese,
// desktop and a 390 px phone, by a direct ?step= link and by walking forward from the previous
// step. Categories per EVAL (M/S/F/X) are recorded per step. This is mechanism/DOM evidence;
// R6, #4/#5, KaTeX/table/drawer and a cold read are separate gates.
// usage: node scripts/voxt-ch43-matrix.mjs [baseUrl]
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const url = (step) => `${base}/voxt/ch/update-checks/?step=${step}`;
const OUT = new URL('../.bot/out/voxt-ch43-matrix/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const FINAL = { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 4 };
// The same object each step is about; late marker or a text field that changes with the phase.
const OBJECT = {
  1: ['download its dmg', '下载它的 dmg', 'download the dmg'],
  2: ['highest wins', 'highest version wins', '最高者胜', '版本号最高的留下'],
  3: ['patch:', '小号：'],
  4: ['THE SAME LIST', '同一张清单'],
  5: ['Update 2.0.4'],
  6: ['the beta hides at once', 'beta 立刻藏'],
};

const state = (subs) => `(() => {
  const texts = [...document.querySelectorAll('figure.viz svg text')];
  for (const t of texts) {
    const x = t.textContent.trim();
    if (${JSON.stringify(subs)}.some((s) => x.includes(s))) {
      const cs = getComputedStyle(t);
      const r = t.getBoundingClientRect();
      return { found: true, text: x, fill: cs.fill, visible: r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden', box: { x: +r.left.toFixed(1), y: +r.top.toFixed(1), w: +r.width.toFixed(1), h: +r.height.toFixed(1) } };
    }
  }
  return { found: false };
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
  if (n === 3) return early.found && late.found && early.text !== late.text && /✓/.test(late.text) && !/✓/.test(early.text);
  return !early.found && late.found && late.visible;
};

const browser = await launch({ port: 9364 });
const report = { base, checks: 0, failures: [], states: [] };

for (const lang of ['en', 'zh']) {
  for (const [view, width, height, mobile] of [['desktop', 1440, 900, false], ['phone', 390, 844, true]]) {
    const probe = (n) => state(OBJECT[n]);

    // Direct entry: a fresh ?step=N for every step.
    const page = await browser.tab({ width, height, mobile });
    await page.goto(url(1));
    await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
    await page.goto(url(1));
    for (let n = 1; n <= 6; n++) {
      await page.goto(url(n));
      if (!(await waitStep(page, n - 1))) report.failures.push({ lang, view, entry: 'direct', step: n, issue: 'wrong step after direct load' });
      await capture(page, n, { lang, view, entry: 'direct' }, probe);
    }
    await page.close();

    // Previous entry: start at step 1 and walk forward; each later step is reached from the one before.
    const walk = await browser.tab({ width, height, mobile });
    await walk.goto(url(1));
    await walk.evaluate(`localStorage.setItem('lang', '${lang}')`);
    await walk.goto(url(1));
    for (let n = 1; n <= 6; n++) {
      if (n > 1) {
        await walk.press('ArrowRight');
        if (!(await waitStep(walk, n - 1))) report.failures.push({ lang, view, entry: 'walk', step: n, issue: 'walk did not reach step' });
      }
      await capture(walk, n, { lang, view, entry: 'walk' }, probe);
    }
    await walk.close();
  }
}

async function capture(page, n, rec, probe) {
  const earlyOk = await waitPhase(page, 0, n - 1);
  const early = await page.evaluate(probe(n));
  const finalOk = await waitPhase(page, FINAL[n], n - 1);
  const late = await page.evaluate(probe(n));
  const ov = await page.evaluate(overflow);
  report.checks += 3;
  if (!earlyOk) report.failures.push({ ...rec, step: n, issue: 'early phase never reached' });
  if (!finalOk) report.failures.push({ ...rec, step: n, issue: 'final phase never reached' });
  if (ov.step !== n - 1) report.failures.push({ ...rec, step: n, issue: `wrong step ${ov.step}` });
  if (ov.pageOverflow > 1) report.failures.push({ ...rec, step: n, issue: `page overflow ${ov.pageOverflow}` });
  if (!checkTransition(n, early, late)) report.failures.push({ ...rec, step: n, issue: `object transition failed ${JSON.stringify({ early, late })}` });
  report.states.push({ ...rec, step: n, object: OBJECT[n], early, final: late, category: checkTransition(n, early, late) ? 'M' : 'X' });
}

const perStep = {};
for (const s of report.states) {
  perStep[s.step] ??= { step: s.step, object: s.object, configs: 0, ok: 0 };
  perStep[s.step].configs++;
  if (s.category === 'M') perStep[s.step].ok++;
}
const census = { M: 0, S: 0, F: 0, X: 0 };
for (const [n, p] of Object.entries(perStep)) {
  const allOk = p.ok === p.configs;
  census[allOk ? 'M' : 'X']++;
  p.category = allOk ? 'M' : 'X';
}
writeFileSync(new URL('report.json', OUT), JSON.stringify({ ...report, perStep, census, censusMeaning: 'M mechanism object changes; S pre-written static result; F focus tour only; X phase but unproven' }, null, 2));
console.log(JSON.stringify({ checks: report.checks, sessions: report.states.length, census, perStep, failures: report.failures.slice(0, 12), failureCount: report.failures.length }, null, 2));
await browser.close();
process.exit(report.failures.length ? 1 : 0);
