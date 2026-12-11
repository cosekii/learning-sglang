import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4329/learning-sglang';
const slugUrl = `${base}/voxt/ch/meeting-summary-and-export/`;
const outDir = '.bot/out/voxt15-states';
mkdirSync(outDir, { recursive: true });
const browser = await launch({ port: 9481 });

const readState = (page) => page.evaluate(`(() => {
  const f = document.querySelector('figure.viz');
  const svg = f ? f.querySelector('svg') : null;
  const focus = f ? f.querySelector('.motion-focus') : null;
  return {
    step: f ? Number(f.dataset.animationStep) : null,
    phase: f ? Number(f.dataset.animationPhase) : null,
    final: f ? Number(f.dataset.animationFinalPhase) : null,
    aria: svg ? svg.getAttribute('aria-label') : null,
    focus: focus ? { x: Number(focus.getAttribute('x')), y: Number(focus.getAttribute('y')), w: Number(focus.getAttribute('width')), h: Number(focus.getAttribute('height')) } : null,
    text: svg ? svg.textContent.replace(/\\s+/g, ' ').trim() : null,
  };
})()`);

async function waitStep(page, zeroBased) {
  for (let i = 0; i < 80; i++) {
    const s = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); return f ? Number(f.dataset.animationStep) : null; })()`);
    if (s === zeroBased) return true;
    await sleep(100);
  }
  return false;
}
async function waitPhase(page, zeroBased) {
  for (let i = 0; i < 140; i++) {
    const s = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); return f ? Number(f.dataset.animationPhase) : null; })()`);
    if (s === zeroBased) return true;
    await sleep(100);
  }
  return false;
}
async function waitFinal(page) {
  for (let i = 0; i < 140; i++) {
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
const entries = [{ name: 'direct', via: false }, { name: 'prev', via: true }];
const written = [];
for (const c of configs) {
  const page = await browser.tab({ width: c.width, height: c.height, mobile: c.width < 600 });
  for (const e of entries) {
    await open(page, c.lang, 3, e.via);
    const states = [];
    // phase 0: pre-mechanism; phase 1: the 145 arithmetic appears; final: everything.
    for (const [label, wait] of [['p0', () => waitPhase(page, 0)], ['p1', () => waitPhase(page, 1)], ['pf', () => waitFinal(page)]]) {
      const ok = await wait();
      const st = await readState(page);
      const file = `${outDir}/${c.name}-${e.name}-${label}.png`;
      writeFileSync(file, await page.screenshot());
      states.push({ label, ok, file, ...st });
      console.log(`${c.name} ${e.name} ${label} ok=${ok} phase=${st.phase}/${st.final} focus=${JSON.stringify(st.focus)}`);
    }
    written.push({ config: c.name, entry: e.name, states });
  }
  await page.close();
}
writeFileSync(`${outDir}/manifest.json`, JSON.stringify(written, null, 2));
await browser.close();
