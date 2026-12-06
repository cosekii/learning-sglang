// Step 5/6 phone focus audit: for every phase, each text that appears or
// changes against the previous phase must sit inside .motion-focus.
// usage: node .bot/out/voxt78-focus-audit.mjs [baseUrl]
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const url = (step) => `${base}/voxt/ch/models-and-app-updates/?step=${step}`;
const WIDTHS = [360, 390, 430];
const LANGS = ['en', 'zh'];
const STEPS = [5, 6];

const SNAP = `(() => {
  const svg = document.querySelector('figure.viz svg');
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    for (let n = el; n instanceof SVGElement; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
    }
    return true;
  };
  const texts = [...svg.querySelectorAll('text')]
    .filter((t) => visible(t) && t.textContent.trim())
    .map((t) => {
      const b = t.getBBox();
      return { text: t.textContent.trim(), x: +b.x.toFixed(2), y: +b.y.toFixed(2), w: +b.width.toFixed(2), h: +b.height.toFixed(2) };
    });
  const f = document.querySelector('.motion-focus')?.getBBox();
  return {
    phase: +document.querySelector('[data-animation-step]').dataset.animationPhase,
    texts,
    focus: f ? { x: +f.x.toFixed(2), y: +f.y.toFixed(2), w: +f.width.toFixed(2), h: +f.height.toFixed(2) } : null,
  };
})()`;

const waitPhase = async (page, want) => {
  for (let i = 0; i < 90; i++) {
    const p = await page.evaluate(`+document.querySelector('[data-animation-step]').dataset.animationPhase`);
    if (p === want) return true;
    await sleep(100);
  }
  return false;
};

const browser = await launch({ port: 9340 });
const report = { base, states: 0, failures: [], rows: [] };
for (const lang of LANGS) {
  for (const width of WIDTHS) {
    for (const step of STEPS) {
      const page = await browser.tab({ width, height: 900, mobile: true });
      await page.goto(url(step));
      await page.evaluate(`localStorage.setItem('lang', '${lang}')`).catch(() => {});
      await page.goto(url(step));
      await sleep(900);
      let prev = null;
      for (let p = 0; p < 4; p++) {
        let snap = null;
        for (let attempt = 0; attempt < 2 && !snap; attempt++) {
          if (!(await waitPhase(page, p))) continue;
          await sleep(420);
          const s = await page.evaluate(SNAP);
          if (s.phase === p) snap = s;
        }
        if (!snap) {
          report.failures.push({ lang, width, step, phase: p, issue: 'phase never sampled' });
          continue;
        }
        report.states++;
        if (!snap.focus) report.failures.push({ lang, width, step, phase: p, issue: 'no .motion-focus' });
        if (prev && snap.focus) {
          const before = new Set(prev.map((t) => t.text));
          const changed = snap.texts.filter((t) => !before.has(t.text));
          for (const t of changed) {
            const f = snap.focus;
            const inside = t.x >= f.x - 0.5 && t.y >= f.y - 0.5 && t.x + t.w <= f.x + f.w + 0.5 && t.y + t.h <= f.y + f.h + 0.5;
            if (!inside) report.failures.push({ lang, width, step, phase: p, text: t.text, textBox: t, focus: f });
          }
          report.rows.push({ lang, width, step, phase: p, changed: changed.map((t) => t.text), focus: snap.focus });
        }
        prev = snap.texts;
      }
      await page.close();
    }
  }
}
browser.close();
mkdirSync('.bot/out/voxt78-focus-audit', { recursive: true });
writeFileSync('.bot/out/voxt78-focus-audit/report.json', JSON.stringify(report, null, 2) + '\n');
console.log(`states=${report.states} failures=${report.failures.length}`);
if (report.failures.length) { console.log(JSON.stringify(report.failures.slice(0, 12), null, 1)); process.exit(1); }
