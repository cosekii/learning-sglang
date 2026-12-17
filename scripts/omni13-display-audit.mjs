import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4969/learning-sglang/omni/ch/13-qwen3-omni-deployment/';
const OUT = process.env.OUT || new URL('../.bot/out/omni149-150-audit/', import.meta.url).pathname;
const ENTRY = process.env.ENTRY || 'direct';
const STEPS = (process.env.STEPS || '1,2,3,4,5,6,7,8,9,10').split(',').map(Number);
const WIDTHS = (process.env.WIDTHS || '1440,360,390,430').split(',').map(Number);
const LANGS = (process.env.LANGS || 'en,zh').split(',');
const REDUCED = process.env.REDUCED !== '0';
const PHASE = process.env.PHASE === undefined ? null : Number(process.env.PHASE);
mkdirSync(OUT, { recursive: true });

const browser = await launch({ port: 0 });
const failures = [], entries = [];
const fail = (scope, message) => failures.push(`${scope}: ${message}`);
const overlap = (a, b) => ({
  x: Math.min(a.right, b.right) - Math.max(a.left, b.left),
  y: Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top),
});

async function waitFor(page, expression, timeout = 15000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    if (await page.evaluate(expression)) return;
    await sleep(80);
  }
  throw new Error(`Timed out: ${expression}`);
}

try {
  for (const lang of LANGS) for (const width of WIDTHS) for (const step of STEPS) {
    const scope = `s${step}-${lang}-${width}-${ENTRY}${PHASE === null ? '' : `-p${PHASE}`}`;
    const page = await browser.tab({ width, height: width === 1440 ? 900 : 844, mobile: width < 600, reducedMotion: REDUCED });
    try {
      await page.goto(BASE);
      await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
      await page.goto(`${BASE}?step=${ENTRY === 'previous' && step > 1 ? step - 1 : step}`);
      if (ENTRY === 'previous' && step > 1) {
        await waitFor(page, `document.querySelector('figure.viz')?.dataset.animationStep === '${step - 2}'`);
        await sleep(800);
        await page.press('ArrowRight');
      }
      const wantedPhase = PHASE === null ? 'f.dataset.animationFinalPhase' : `'${PHASE}'`;
      await waitFor(page, `(() => { const f = document.querySelector('figure.viz'); return f && f.dataset.animationStep === '${step - 1}' && f.dataset.animationPhase === ${wantedPhase}; })()`);
      await sleep(200);
      const state = await page.evaluate(`(() => {
        const fig = document.querySelector('figure.viz');
        const svg = fig.querySelector('svg');
        const shown = (el) => {
          for (let node = el; node && node !== svg; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden' || +style.opacity < 0.05) return false;
          }
          return true;
        };
        const box = (el, index) => {
          const r = el.getBoundingClientRect();
          const ctm = el.getScreenCTM();
          return { index, text: el.textContent.trim(), left: r.left, right: r.right, top: r.top, bottom: r.bottom,
            size: parseFloat(getComputedStyle(el).fontSize) * (ctm ? Math.hypot(ctm.b, ctm.d) : 1) };
        };
        const texts = [...svg.querySelectorAll('text')].filter(shown).map(box);
        const sr = svg.getBoundingClientRect();
        const ctm = svg.getScreenCTM();
        return {
          counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
          phase: +fig.dataset.animationPhase,
          finalPhase: +fig.dataset.animationFinalPhase,
          svg: { left: sr.left, right: sr.right, top: sr.top, bottom: sr.bottom, ctmA: ctm.a },
          loops: texts.filter((r) => r.text === 'loops' || r.text === '循环'),
          labels: texts.filter((r) => r.text === '10.0475 s' || r.text === '1.439 s'),
          texts,
        };
      })()`);
      if (state.counter !== `${String(step).padStart(2, '0')} / 10`) fail(scope, `counter ${state.counter}`);
      if (PHASE === null && state.phase !== state.finalPhase) fail(scope, `phase ${state.phase}/${state.finalPhase}`);
      if (PHASE !== null && state.phase !== PHASE) fail(scope, `phase ${state.phase}/${PHASE}`);
      for (const text of state.texts) {
        const rightLimit = width === 1440 ? state.svg.right - 2 * state.svg.ctmA : state.svg.right + 1;
        if (text.left < state.svg.left - 1 || text.right > rightLimit || text.top < state.svg.top - 1 || text.bottom > state.svg.bottom + 1) {
          fail(scope, `text outside ${JSON.stringify({ text: text.text, left: text.left - state.svg.left, right: text.right - state.svg.right, top: text.top - state.svg.top, bottom: text.bottom - state.svg.bottom })}`);
        }
        if (width === 1440 && text.size < 10) fail(scope, `desktop font ${JSON.stringify({ text: text.text, size: text.size })}`);
      }
      for (const loop of state.loops) {
        if (loop.left < state.svg.left - 1 || loop.right > state.svg.right + 1 || loop.top < state.svg.top - 1 || loop.bottom > state.svg.bottom + 1) {
          fail(scope, `loops outside ${JSON.stringify({ text: loop.text, left: loop.left - state.svg.left, right: loop.right - state.svg.right, top: loop.top - state.svg.top, bottom: loop.bottom - state.svg.bottom })}`);
        }
        if (loop.size < 10) fail(scope, `loops font ${loop.size}`);
        for (const other of state.texts) {
          if (other.index === loop.index) continue;
          const hit = overlap(loop, other);
          if (hit.x > 1 && hit.y > 1) fail(scope, `loops overlap ${JSON.stringify({ loop: loop.text, other: other.text, ...hit })}`);
        }
      }
      if (step === 3 && state.phase >= 4) {
        if (state.labels.length !== 2) fail(scope, `expected two mean labels, got ${state.labels.length}`);
        for (const label of state.labels) for (const other of state.texts) {
          if (other.index === label.index) continue;
          const hit = overlap(label, other);
          if (hit.x > 1 && hit.y > 1) fail(scope, `mean-label overlap ${JSON.stringify({ label: label.text, other: other.text, ...hit })}`);
        }
      }
      if ((step === 1 || step === 3) && ((lang === 'en' && width === 1440) || (lang === 'zh' && width === 390))) {
        writeFileSync(`${OUT}${scope}-final.png`, await page.screenshot());
      }
      entries.push({ scope, ...state });
    } catch (error) {
      fail(scope, error.stack || error.message);
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
}

const report = { base: BASE, entry: ENTRY, steps: STEPS, widths: WIDTHS, langs: LANGS, entries, failures };
writeFileSync(`${OUT}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ out: OUT, entries: entries.length, failures }, null, 2));
if (failures.length) process.exitCode = 1;
