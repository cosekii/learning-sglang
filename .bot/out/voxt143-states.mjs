import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4345/learning-sglang';
const slugUrl = `${base}/voxt/ch/meeting-speaker-labels/`;
const outDir = '.bot/out/voxt143-states';
mkdirSync(outDir, { recursive: true });
const browser = await launch({ port: 9473 });

async function waitStep(page, zeroBased) {
  for (let i = 0; i < 60; i++) {
    const s = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); return f ? Number(f.dataset.animationStep) : null; })()`);
    if (s === zeroBased) return true;
    await sleep(100);
  }
  return false;
}
async function waitPhase(page, zeroBased) {
  for (let i = 0; i < 120; i++) {
    const s = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); return f ? Number(f.dataset.animationPhase) : null; })()`);
    if (s === zeroBased) return true;
    await sleep(100);
  }
  return false;
}
async function waitFinal(page) {
  for (let i = 0; i < 120; i++) {
    const st = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); if (!f) return null; return { p: Number(f.dataset.animationPhase), f: Number(f.dataset.animationFinalPhase) }; })()`);
    if (st && Number.isFinite(st.p) && Number.isFinite(st.f) && st.p === st.f) return true;
    await sleep(100);
  }
  return false;
}
async function open(page, lang, step, viaPrevious) {
  if (viaPrevious && step > 1) {
    const prevUrl = `${slugUrl}?step=${step - 1}`;
    await page.goto(prevUrl);
    await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
    await page.goto(prevUrl);
    await waitFinal(page);
    await sleep(400);
    await page.press('ArrowRight');
    await waitStep(page, step - 1);
  } else {
    const url = `${slugUrl}?step=${step}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
    await page.goto(url);
    await waitStep(page, step - 1);
  }
}

const configs = [
  { name: 'en-desktop', width: 1440, height: 900, lang: 'en' },
  { name: 'zh-desktop', width: 1440, height: 900, lang: 'zh' },
  { name: 'zh-390', width: 390, height: 844, lang: 'zh' },
];
const steps = [1, 2, 3];
const entries = [{ name: 'direct', via: false }, { name: 'prev', via: true }];
const written = [];
for (const c of configs) {
  const page = await browser.tab({ width: c.width, height: c.height, mobile: c.width < 600 });
  for (const step of steps) {
    for (const e of entries) {
      await open(page, c.lang, step, e.via);
      const p0 = await waitPhase(page, 0);
      const f0 = `${outDir}/${c.name}-step${step}-${e.name}-p0.png`;
      writeFileSync(f0, await page.screenshot());
      const pf = await waitFinal(page);
      const ff = `${outDir}/${c.name}-step${step}-${e.name}-pf.png`;
      const aria = await page.evaluate(`document.querySelector('figure.viz svg')?.getAttribute('aria-label') || ''`);
      writeFileSync(ff, await page.screenshot());
      written.push({ config: c.name, step, entry: e.name, p0, pf, aria, files: [f0, ff] });
      console.log(`${c.name} step${step} ${e.name} p0=${p0} pf=${pf}`);
    }
  }
  await page.close();
}
writeFileSync(`${outDir}/manifest.json`, JSON.stringify(written, null, 2));
await browser.close();
console.log(`wrote ${written.length * 2} images`);
