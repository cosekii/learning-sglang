// Mechanism-state matrix for Voxt Ch.15 Steps 3, 4 and 5.
// For each step and each language/viewport/entry, captures p0 (before), p1 (first mechanism
// phase) and pf (final); asserts the step id and the domain-object state, then closes.
// Direct (?step=N) and previous-step entry are both covered. NEGATIVE=1 flips the expected
// values so the assertions must fail; the script exits nonzero on any failure.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4329/learning-sglang';
const slugUrl = `${base}/voxt/ch/meeting-summary-and-export/`;
const outDir = '.bot/out/voxt15-states';
const NEGATIVE = process.env.NEGATIVE === '1';
mkdirSync(outDir, { recursive: true });

const STEPS = {
  3: { index: 2, attr: 'windows', counts: [0, 1, 9], boxes: 9, textP1: /145/, textFinal: /9 (windows|个窗)/, aria: /window|窗/ },
  4: { index: 3, attr: 'answerCards', counts: [9, 3, 1], textP1: /3,998/, textFinal: /11,998/, aria: /3,998|11,998/ },
  5: { index: 4, attr: 'fields', counts: [0, 1, 3], keys: 2, textP1: /transcript_summary/, textFinal: /transcript_summary/, aria: /transcript_summary|top-level/ },
};

const browser = await launch({ port: 9481 });
const readState = (page) => page.evaluate(`(() => {
  const f = document.querySelector('figure.viz');
  const svg = f ? f.querySelector('svg') : null;
  const num = (sel, attr) => { const el = f ? f.querySelector(sel) : null; return el ? Number(el.getAttribute(attr)) : null; };
  return {
    step: f ? Number(f.dataset.animationStep) : null,
    phase: f ? Number(f.dataset.animationPhase) : null,
    final: f ? Number(f.dataset.animationFinalPhase) : null,
    windows: (() => { const el = f ? f.querySelector('[data-windows]') : null; return el ? Number(el.getAttribute('data-windows')) : 0; })(),
    answerCards: num('[data-answer-cards]', 'data-answer-cards'),
    fields: num('[data-fields]', 'data-fields'),
    keys: num('[data-keys]', 'data-keys'),
    boxes: f ? f.querySelectorAll('[data-window]').length : 0,
    cards: f ? f.querySelectorAll('[data-card]').length : 0,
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
const expectedCounts = (step) => (NEGATIVE ? [...STEPS[step].counts].reverse() : STEPS[step].counts);
const failures = [];
const written = [];
const check = (label, got, want) => { if (got !== want) failures.push(`${label}: got ${JSON.stringify(got)}, want ${JSON.stringify(want)}`); };

for (const c of configs) {
  const page = await browser.tab({ width: c.width, height: c.height, mobile: c.width < 600 });
  for (const stepNum of [3, 4, 5]) {
    const spec = STEPS[stepNum];
    const wantCounts = expectedCounts(stepNum);
    for (const e of entries) {
      const tag = `step${stepNum}-${c.name}-${e.name}`;
      await open(page, c.lang, stepNum, e.via);
      const states = [];
      for (const [label, wait, idx] of [['p0', () => waitPhase(page, 0), 0], ['p1', () => waitPhase(page, 1), 1], ['pf', () => waitFinal(page), 2]]) {
        const ok = await wait();
        check(`${tag} ${label} reached`, ok, true);
        const st = await readState(page);
        const file = `${outDir}/${tag}-${label}.png`;
        writeFileSync(file, await page.screenshot());
        states.push({ label, file, ...st });
        check(`${tag} ${label} step`, st.step, NEGATIVE ? 99 : spec.index);
        check(`${tag} ${label} ${spec.attr}`, st[spec.attr], wantCounts[idx]);
        console.log(`${tag} ${label} step=${st.step} phase=${st.phase}/${st.final} ${spec.attr}=${st[spec.attr]}`);
      }
      const [p0, p1, pf] = states;
      if (spec.boxes) check(`${tag} pf boxes`, pf.boxes, NEGATIVE ? 0 : spec.boxes);
      if (spec.keys) check(`${tag} pf keys`, pf.keys, NEGATIVE ? 0 : spec.keys);
      check(`${tag} p1 arithmetic`, spec.textP1.test(p1.text || ''), true);
      check(`${tag} pf arithmetic`, spec.textFinal.test(pf.text || ''), true);
      check(`${tag} pf aria`, spec.aria.test(pf.aria || ''), true);
      written.push({ step: stepNum, config: c.name, entry: e.name, states });
    }
  }
  await page.close();
}
writeFileSync(`${outDir}/manifest.json`, JSON.stringify({ negative: NEGATIVE, written }, null, 2));
await browser.close();
if (failures.length) {
  console.error(`FAIL ${failures.length} assertion(s)`);
  for (const f of failures) console.error('  ' + f);
  process.exit(1);
}
console.log(`all clear: ${written.length} entries x 3 states asserted`);
