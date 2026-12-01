// Final-phase screenshots for Voxt-23 (RewriteTranslate Ch.17 Steps 1/2/6).
// Waits until data-animation-phase equals the step's final phase and the counter matches.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4600/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt23-shots';
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/rewrite-and-translate/`;
const views = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];
const steps = [1, 2, 6];

const state = `(() => {
  const root = document.querySelector('.viz');
  if (!root) return { missing: true };
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
  };
})()`;

const browser = await launch({ width: 1440, height: 900 });
try {
  for (const view of views) {
    for (const s of steps) {
      const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
      await page.goto(`${chapter}?step=${s}`);
      let st, ok = false;
      const deadline = Date.now() + 20000;
      while (Date.now() < deadline) {
        st = await page.evaluate(state);
        if (!st.missing && st.step === s - 1 && st.phase === st.finalPhase) { ok = true; break; }
        await sleep(120);
      }
      if (!ok) throw new Error(`step ${s} ${view.name}: never reached final phase (${JSON.stringify(st)})`);
      await sleep(300);
      const file = join(out, `${view.name}-s${s}-final.png`);
      writeFileSync(file, await page.screenshot());
      console.log(`${file} <- ${view.name} step ${s} phase ${st.phase}/${st.finalPhase} counter "${st.counter}"`);
      await page.close();
    }
  }
} finally {
  await browser.close();
}
