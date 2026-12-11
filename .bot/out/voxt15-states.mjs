// Mechanism-state matrix for Voxt Ch.15 Steps 3, 4 and 5.
// For each step and each language/viewport/entry, captures p0, p1 and pf, asserts the step
// counter, the actual rendered domain elements, the displayed JSON (parsed) and the stage text.
// Direct (?step=N) and previous-step entry are both covered. NEGATIVE=1 flips the expected values
// so the assertions must fail; the script exits nonzero on any failure.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4329/learning-sglang';
const slugUrl = `${base}/voxt/ch/meeting-summary-and-export/`;
const outDir = '.bot/out/voxt15-states';
const NEGATIVE = process.env.NEGATIVE === '1';
mkdirSync(outDir, { recursive: true });

const STEPS = {
  3: { index: 2, counter: '03 / 08', attr: 'windows', counts: [0, 1, 9], boxes: 9, textP1: /145/, textFinal: /9 (windows|个窗)/, aria: /window|窗/ },
  4: { index: 3, counter: '04 / 08', cards: [9, 3, 1], textP1: /3,998/, textFinal: /11,998/, aria: /3,998|11,998|constructed/ },
  5: { index: 4, counter: '05 / 08', fields: [0, 1, 3], jsonTop: ['todo_list', 'transcript_summary'], jsonNested: ['content', 'title'], textP1: /transcript_summary/, textFinal: /transcript_summary/, aria: /transcript_summary|valid JSON/ },
};
const expectCounts = (arr) => (NEGATIVE ? [...arr].reverse() : arr);
const expectCounter = (c) => (NEGATIVE ? '99 / 08' : c);
const expectJsonTop = (k) => (NEGATIVE ? ['bad', 'worse'] : k);

const browser = await launch({ port: 9481 });
const readState = (page) => page.evaluate(`(() => {
  const f = document.querySelector('figure.viz');
  const svg = f ? f.querySelector('svg') : null;
  const num = (sel, attr) => { const el = f ? f.querySelector(sel) : null; return el ? Number(el.getAttribute(attr)) : null; };
  const counter = document.querySelector('.counter');
  const jsonText = f ? [...f.querySelectorAll('[data-json-line]')].map((e) => e.textContent).join('\\n') : '';
  return {
    step: f ? Number(f.dataset.animationStep) : null,
    phase: f ? Number(f.dataset.animationPhase) : null,
    final: f ? Number(f.dataset.animationFinalPhase) : null,
    counter: counter ? counter.textContent.replace(/\\s+/g, ' ').trim() : null,
    windows: (() => { const el = f ? f.querySelector('[data-windows]') : null; return el ? Number(el.getAttribute('data-windows')) : 0; })(),
    fields: num('[data-fields]', 'data-fields'),
    boxes: f ? f.querySelectorAll('[data-window]').length : 0,
    cards: f ? f.querySelectorAll('[data-card]').length : 0,
    jsonText,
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
  for (const stepNum of [3, 4, 5]) {
    const spec = STEPS[stepNum];
    for (const e of entries) {
      const tag = `step${stepNum}-${c.name}-${e.name}`;
      await open(page, c.lang, stepNum, e.via);
      const states = [];
      for (const [label, wait] of [['p0', () => waitPhase(page, 0)], ['p1', () => waitPhase(page, 1)], ['pf', () => waitFinal(page)]]) {
        const ok = await wait();
        check(`${tag} ${label} reached`, ok, true);
        const st = await readState(page);
        const file = `${outDir}/${tag}-${label}.png`;
        writeFileSync(file, await page.screenshot());
        states.push({ label, file, ...st });
        check(`${tag} ${label} counter`, st.counter, expectCounter(spec.counter));
        check(`${tag} ${label} step`, st.step, NEGATIVE ? 99 : spec.index);
      }
      const [p0, p1, pf] = states;
      // Step 3: the window group count and the actual window boxes.
      if (spec.attr === 'windows') {
        const w = expectCounts(spec.counts);
        check(`${tag} p0 windows`, p0.windows, w[0]);
        check(`${tag} p1 windows`, p1.windows, w[1]);
        check(`${tag} pf windows`, pf.windows, w[2]);
        check(`${tag} pf boxes`, pf.boxes, NEGATIVE ? 0 : spec.boxes);
      }
      // Step 4: count the actual rendered answer cards, not a phase-derived attribute.
      if (spec.cards) {
        const want = expectCounts(spec.cards);
        check(`${tag} p0 cards`, p0.cards, want[0]);
        check(`${tag} p1 cards`, p1.cards, want[1]);
        check(`${tag} pf cards`, pf.cards, want[2]);
      }
      // Step 5: parse the JSON the stage actually displays.
      if (spec.fields) {
        const want = expectCounts(spec.fields);
        check(`${tag} p0 fields`, p0.fields, want[0]);
        check(`${tag} p1 fields`, p1.fields, want[1]);
        check(`${tag} pf fields`, pf.fields, want[2]);
        let parsed = null;
        try { parsed = JSON.parse(pf.jsonText); } catch (err) { failures.push(`${tag} pf JSON does not parse: ${err.message}`); }
        if (parsed) {
          check(`${tag} JSON top-level keys`, Object.keys(parsed).sort().join(','), expectJsonTop(spec.jsonTop).join(','));
          const nested = parsed.transcript_summary && typeof parsed.transcript_summary === 'object' ? parsed.transcript_summary : {};
          check(`${tag} JSON nested keys`, Object.keys(nested).sort().join(','), spec.jsonNested.join(','));
          check(`${tag} JSON leaf values`, Object.keys(nested).length + (Array.isArray(parsed.todo_list) ? 1 : 0), NEGATIVE ? 0 : 3);
        }
      }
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
