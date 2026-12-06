// Voxt Ch.11 Steps 1-2: two-state R6 matrix across en desktop, zh desktop, zh 390,
// direct / chapter / previous entry. Fails when a view stays static or phase 0 still
// claims the 2.47 GB has arrived.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4321/learning-sglang';
const PAGE = `${BASE}/voxt/ch/models-and-app-updates/`;
const OUT = '.bot/out/voxt11-s1s2-matrix';
mkdirSync(OUT, { recursive: true });

const views = [
  { name: 'en-desktop', width: 1440, height: 900, mobile: false, lang: 'en' },
  { name: 'zh-desktop', width: 1440, height: 900, mobile: false, lang: 'zh' },
  { name: 'zh-390', width: 390, height: 844, mobile: true, lang: 'zh' },
];
const steps = [1, 2];
const entries = (step) => step === 1
  ? [{ name: 'direct', url: `${PAGE}?step=1` }, { name: 'chapter-entry', url: PAGE }]
  : [{ name: 'direct', url: `${PAGE}?step=2` }, { name: 'previous', from: `${PAGE}?step=1`, key: 'ArrowRight' }];

const sig = `(() => {
  const viz = document.querySelector('.viz');
  const f = document.querySelector('.motion-focus');
  const texts = [...document.querySelectorAll('.canvas svg text')]
    .filter((t) => { for (let e = t; e; e = e.parentElement) { const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) < 0.05) return false; } return t.textContent.trim(); })
    .map((t) => t.textContent.trim());
  return {
    step: viz?.dataset.animationStep ?? null,
    phase: viz?.dataset.animationPhase ?? null,
    focus: f ? [f.getAttribute('x'), f.getAttribute('y'), f.getAttribute('width'), f.getAttribute('height')].join(',') : null,
    texts,
  };
})()`;

const waitPhase = async (page, step0, target, tries = 250) => {
  for (let i = 0; i < tries; i++) {
    const s = await page.evaluate(sig);
    if (String(s.step) === String(step0) && String(s.phase) === String(target)) return s;
    await sleep(40);
  }
  return null;
};

const browser = await launch({ port: 9333 });
const failures = [];
const rows = [];

for (const view of views) {
  for (const step of steps) {
    for (const entry of entries(step)) {
      console.log(`start ${view.name} s${step} ${entry.name}`);
      const startUrl = entry.url ?? entry.from;
      const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
      await page.goto(startUrl);
      if (view.lang !== 'en') {
        await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
        await page.goto(startUrl);
      }
      if (entry.key) {
        await sleep(700);
        await page.press(entry.key);
      }
      const step0 = step - 1;
      console.log(`  waiting p0`);
      const p0 = await waitPhase(page, step0, 0);
      if (!p0) { failures.push(`${view.name} s${step} ${entry.name}: no phase 0`); await page.close(); continue; }
      writeFileSync(join(OUT, `${view.name}-s${step}-${entry.name}-p0.png`), await page.screenshot());
      console.log(`  waiting p3`);
      const pF = await waitPhase(page, step0, 3);
      if (!pF) { failures.push(`${view.name} s${step} ${entry.name}: no final phase`); await page.close(); continue; }
      writeFileSync(join(OUT, `${view.name}-s${step}-${entry.name}-p3.png`), await page.screenshot());

      const text0 = p0.texts.join(' | ');
      const textF = pF.texts.join(' | ');
      const staticCombo = text0 === textF && p0.focus === pF.focus;
      if (staticCombo) failures.push(`${view.name} s${step} ${entry.name}: static between phase 0 and final`);
      if (step === 1) {
        const stillClaims = /2\.47 GB stays|2\.47 GB 留着/.test(text0);
        if (stillClaims) failures.push(`${view.name} s1 ${entry.name}: phase 0 still says the 2.47 GB stays`);
        if (!/0 B/.test(text0)) failures.push(`${view.name} s1 ${entry.name}: phase 0 has no 0 B model card`);
      }
      rows.push({
        view: view.name, step, entry: entry.name,
        phase0: { focus: p0.focus, hasZero: /0 B/.test(text0) },
        final: { focus: pF.focus },
        static: staticCombo,
        phase0Text: text0,
        finalText: textF,
      });
      console.log(`  done ${view.name} s${step} ${entry.name}`);
      await page.close();
    }
  }
}
browser.close();

writeFileSync(join(OUT, 'report.json'), JSON.stringify({ failures, rows }, null, 2));
console.log(`${rows.length} combinations, ${failures.length} failures`);
for (const f of failures) console.log('FAIL', f);
if (failures.length) process.exitCode = 1;
