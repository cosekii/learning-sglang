// ML-67: 33 main entries, 108 phases, and English-phone card margins at 360/390/430 px.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const origin = process.env.BASE ?? 'http://localhost:4362';
const base = `${origin}/learning-sglang/ml-sys/ch/11-train-inference-mismatch/`;
const out = new URL(`./${process.env.OUT ?? 'ml67-step6-matrix'}/`, import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const combos = [
  { name: 'en-desktop', lang: 'en', tab: {} },
  { name: 'zh-desktop', lang: 'zh', tab: {} },
  { name: 'zh-390', lang: 'zh', tab: { width: 390, height: 844, mobile: true } },
  { name: 'en-360', lang: 'en', tab: { width: 360, height: 780, mobile: true }, steps: [6] },
  { name: 'en-390', lang: 'en', tab: { width: 390, height: 844, mobile: true }, steps: [6] },
  { name: 'en-430', lang: 'en', tab: { width: 430, height: 900, mobile: true }, steps: [6] },
];
const phaseCounts = [4, 5, 3, 3, 2, 3];

const probe = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig?.querySelector('svg');
  if (!fig || !svg) return null;
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.visibility === 'hidden' || Number(style.opacity) < 0.01) return false;
    }
    return true;
  };
  const texts = [...svg.querySelectorAll('text')].filter(visible);
  const svgRect = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const scale = svgRect.width / vb.width;
  let minFont = Infinity, overlap = 0, out = 0, cardOverflow = 0, minCardMargin = Infinity;
  const overflowingTexts = [];
  const boxes = texts.map((el) => {
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * scale);
    return el.getBoundingClientRect();
  });
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i];
    if (a.left < svgRect.left - 1 || a.right > svgRect.right + 1) out++;
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlap++;
    }
  }
  for (const g of svg.querySelectorAll(':scope > g')) {
    const rect = g.querySelector(':scope > rect');
    if (!rect || !['160', '80'].includes(rect.getAttribute('height'))) continue;
    const card = rect.getBoundingClientRect();
    for (const el of g.querySelectorAll(':scope > text')) {
      if (!visible(el)) continue;
      const box = el.getBoundingClientRect();
      const margin = Math.min(box.left - card.left, card.right - box.right);
      minCardMargin = Math.min(minCardMargin, margin);
      if (margin < -1) {
        cardOverflow++;
        overflowingTexts.push(el.textContent);
      }
    }
  }
  return {
    step: Number(fig.dataset.animationStep) + 1,
    phase: Number(fig.dataset.animationPhase),
    finalPhase: Number(fig.dataset.animationFinalPhase),
    counter: document.querySelector('.counter')?.textContent?.replace(/\\s/g, '') ?? '',
    caption: document.querySelector('.caption')?.textContent?.replace(/\\s+/g, ' ').trim() ?? '',
    language: document.documentElement.dataset.lang,
    texts: texts.map((el) => el.textContent).join('|'),
    minFont: Math.round(minFont * 1000) / 1000,
    minCardMargin: Math.round(minCardMargin * 1000) / 1000,
    cardOverflow,
    overflowingTexts,
    overlap,
    out,
    pageOverflow: document.documentElement.scrollWidth - innerWidth,
  };
})()`;

const browser = await launch({ port: 0 });
const failures = [];
const states = [];
const finalTexts = new Map();
let negativeControl = null;
const check = (condition, message) => { if (!condition) failures.push(message); };
async function waitPhase(page, step, phase) {
  const deadline = Date.now() + 15000;
  while (Date.now() < deadline) {
    const state = await page.evaluate(probe);
    if (state?.step === step && state.phase === phase) return state;
    await sleep(40);
  }
  throw new Error(`step ${step} phase ${phase} did not arrive`);
}

try {
  for (const combo of combos) {
    for (let step = 1; step <= 6; step++) {
      if (combo.steps && !combo.steps.includes(step)) continue;
      const entries = step === 1 ? ['direct'] : ['direct', 'previous'];
      for (const entry of entries) {
        const page = await browser.tab(combo.tab);
        const name = `s${step}-${combo.name}-${entry}`;
        await page.goto(base);
        await page.evaluate(`localStorage.setItem('lang', '${combo.lang}')`);
        await page.goto(`${base}?step=${entry === 'direct' ? step : step - 1}`);
        await sleep(1200);
        if (entry === 'previous') {
          await waitPhase(page, step - 1, 0);
          await page.press('ArrowRight');
        }
        for (let phase = 0; phase < phaseCounts[step - 1]; phase++) {
          const state = await waitPhase(page, step, phase);
          states.push({ name, entry, ...state });
          check(state.step === step && state.phase === phase, `${name}: wrong identity step=${state.step} phase=${state.phase}`);
          check(state.counter === `${String(step).padStart(2, '0')}/06`, `${name}: wrong counter ${state.counter}`);
          check(state.language === combo.lang, `${name}: wrong language ${state.language}`);
          check(state.minFont >= 10, `${name} p${phase}: minimum font ${state.minFont}`);
          check(state.cardOverflow === 0, `${name} p${phase}: card overflow ${state.overflowingTexts.join(', ')}`);
          check(state.overlap === 0 && state.out === 0 && state.pageOverflow <= 0, `${name} p${phase}: overlap=${state.overlap} svgOut=${state.out} pageOverflow=${state.pageOverflow}`);
          if (phase > 0) check(state.texts !== states[states.length - 2].texts, `${name} p${phase}: no mechanism text change from previous phase`);
          if (phase === phaseCounts[step - 1] - 1) {
            check(state.phase === state.finalPhase, `${name}: final phase mismatch`);
            const key = `s${step}-${combo.name}`;
            if (finalTexts.has(key)) check(finalTexts.get(key) === state.texts, `${name}: direct and previous-entry final states differ`);
            else finalTexts.set(key, state.texts);
            writeFileSync(`${out}${name}-final.png`, await page.screenshot());
            if (step === 6 && combo.name === 'en-desktop' && entry === 'direct') {
              await page.evaluate(`(() => {
                const cards = [...document.querySelectorAll('figure.viz svg > g')].filter((g) => g.querySelector(':scope > rect')?.getAttribute('height') === '160');
                for (const [i, original] of [[0, 'exact → align · fast → correct'], [3, 'Can a helper guess several?']]) {
                  const texts = cards[i].querySelectorAll(':scope > text');
                  texts[2].textContent = original;
                  texts[2].setAttribute('y', '222');
                  texts[3].remove();
                }
              })()`);
              negativeControl = await page.evaluate(probe);
              check(negativeControl.cardOverflow === 2, `negative control: expected two overflowing cards, got ${negativeControl.cardOverflow}`);
              writeFileSync(`${out}negative-control.png`, await page.screenshot());
            }
          }
        }
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
const entryCount = new Set(states.map((state) => `${state.name}:${state.entry}`)).size;
const englishPhoneCardMargins = Object.fromEntries(combos.filter((combo) => combo.steps).map((combo) => [
  combo.name,
  Math.min(...states.filter((state) => state.name.includes(combo.name)).map((state) => state.minCardMargin)),
]));
const report = { failures, mainEntryCount: 33, englishPhoneEntryCount: 6, entryCount, mainPhaseCount: 108, englishPhonePhaseCount: 18, phaseCount: states.length, phaseCounts, englishPhoneCardMargins, negativeControl, states };
writeFileSync(`${out}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ failures, entryCount, phaseCount: states.length, englishPhoneCardMargins, negativeControl: negativeControl && { cardOverflow: negativeControl.cardOverflow, overflowingTexts: negativeControl.overflowingTexts } }, null, 2));
process.exit(failures.length || states.length !== 126 || entryCount !== 39 ? 1 : 0);
