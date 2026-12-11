// Mechanism-state matrix for Voxt Ch.15 Step 3 (Summarize: read in windows).
// Captures p0 (before), p1 (the window/arithmetic) and pf (final) for English desktop,
// Chinese desktop and Chinese 390 px, through ?step=3 direct and previous-step entry.
// Assertions run by default; NEGATIVE=1 flips one expected value so the script must fail,
// proving the checks are real. Exit code is nonzero when any assertion fails.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4329/learning-sglang';
const slugUrl = `${base}/voxt/ch/meeting-summary-and-export/`;
const outDir = '.bot/out/voxt15-states';
const NEGATIVE = process.env.NEGATIVE === '1';
const STEP_ZERO = 2; // Step 3 is zero-based index 2.
const EXPECTED = {
  step: NEGATIVE ? 99 : STEP_ZERO,
  windows: NEGATIVE ? [9, 1, 9] : [0, 1, 9],
};
mkdirSync(outDir, { recursive: true });
const browser = await launch({ port: 9481 });

const readState = (page) => page.evaluate(`(() => {
  const f = document.querySelector('figure.viz');
  const svg = f ? f.querySelector('svg') : null;
  const winGroup = f ? f.querySelector('[data-windows]') : null;
  return {
    step: f ? Number(f.dataset.animationStep) : null,
    phase: f ? Number(f.dataset.animationPhase) : null,
    final: f ? Number(f.dataset.animationFinalPhase) : null,
    windows: winGroup ? Number(winGroup.getAttribute('data-windows')) : 0,
    windowBoxes: f ? f.querySelectorAll('[data-window]').length : 0,
    aria: svg ? svg.getAttribute('aria-label') : null,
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
const failures = [];
const written = [];
const check = (label, got, want) => { if (got !== want) failures.push(`${label}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };

for (const c of configs) {
  const page = await browser.tab({ width: c.width, height: c.height, mobile: c.width < 600 });
  for (const e of entries) {
    const tag = `${c.name}-${e.name}`;
    await open(page, c.lang, 3, e.via);
    const states = [];
    for (const [label, wait] of [['p0', () => waitPhase(page, 0)], ['p1', () => waitPhase(page, 1)], ['pf', () => waitFinal(page)]]) {
      const ok = await wait();
      check(`${tag} ${label} reached`, ok, true);
      const st = await readState(page);
      const file = `${outDir}/${tag}-${label}.png`;
      writeFileSync(file, await page.screenshot());
      states.push({ label, file, ...st });
      console.log(`${tag} ${label} step=${st.step} phase=${st.phase}/${st.final} windows=${st.windows} boxes=${st.windowBoxes}`);
    }
    const [p0, p1, pf] = states;
    check(`${tag} step`, p0.step, EXPECTED.step);
    check(`${tag} step p1`, p1.step, EXPECTED.step);
    check(`${tag} step pf`, pf.step, EXPECTED.step);
    check(`${tag} p0 windows`, p0.windows, EXPECTED.windows[0]);
    check(`${tag} p1 windows`, p1.windows, EXPECTED.windows[1]);
    check(`${tag} pf windows`, pf.windows, EXPECTED.windows[2]);
    check(`${tag} pf boxes`, pf.windowBoxes, NEGATIVE ? 0 : 9);
    check(`${tag} p0 no arithmetic`, /line break|换行|145/.test(p0.text || ''), false);
    check(`${tag} p1 has arithmetic`, /145/.test(p1.text || '') && /line break|换行/.test(p1.text || ''), true);
    check(`${tag} pf has arithmetic`, /145/.test(pf.text || '') && /line break|换行/.test(pf.text || ''), true);
    check(`${tag} aria names a window`, /window|窗/.test(pf.aria || ''), true);
    written.push({ config: c.name, entry: e.name, states });
  }
  await page.close();
}
writeFileSync(`${outDir}/manifest.json`, JSON.stringify({ negative: NEGATIVE, expected: EXPECTED, written }, null, 2));
await browser.close();
if (failures.length) {
  console.error(`FAIL ${failures.length} assertion(s)`);
  for (const f of failures) console.error('  ' + f);
  process.exit(1);
}
console.log(`all clear: ${written.length} entries x 3 states asserted`);
