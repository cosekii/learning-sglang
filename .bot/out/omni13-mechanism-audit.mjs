// Omni-13: prove mechanism state changes for every Omni 09 step and entry mode.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4324/learning-sglang';
const OUT = process.env.OUT || '.bot/out/omni13-mechanism-matrix';
const selected = (process.env.STEPS || '1,2,3,4,5,6,7').split(',').map(Number);
const FINALS = [4, 5, 5, 4, 6, 3, 7];
const FINAL_TEXT = [/codes C/, /cache\[K\]\s*=\s*codes/, /cache\[K\]\s*=\s*codes/, /RequestOutput/, /replay once/, /output\[:300\]/, /decoded/];
mkdirSync(OUT, { recursive: true });

const STATE = `(() => {
  const root = document.querySelector('[data-animation-step]');
  const svg = document.querySelector('.canvas svg');
  const sr = svg.getBoundingClientRect();
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    for (let n = el; n && n !== svg; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (Number(cs.opacity) <= 0.05 || cs.visibility === 'hidden') return false;
    }
    return true;
  };
  const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && visible(el));
  const boxes = texts.map((el) => {
    const r = el.getBoundingClientRect();
    return { text: el.textContent.trim(), x0: r.x, y0: r.y, x1: r.right, y1: r.bottom };
  });
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    const ix = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
    const iy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (ix > 2 && iy > 2) overlaps.push(a.text + ' <> ' + b.text);
  }
  const outOfSvg = boxes.filter((b) => b.x0 < sr.x - 1 || b.x1 > sr.right + 1);
  const mechanismNodes = [...svg.querySelectorAll('text, rect, line')].filter((el) => !el.closest('g[aria-hidden="true"]') && visible(el));
  const signature = mechanismNodes.map((el) => [
    el.tagName, el.textContent.trim(), el.getAttribute('x'), el.getAttribute('y'),
    el.getAttribute('x1'), el.getAttribute('y1'), el.getAttribute('x2'), el.getAttribute('y2'),
    el.getAttribute('width'), el.getAttribute('height'), el.getAttribute('fill'), el.getAttribute('stroke'),
  ].join(':')).join('|');
  const minFont = Math.min(...texts.map((el) => parseFloat(getComputedStyle(el).fontSize) * sr.width / svg.viewBox.baseVal.width));
  const deep = document.querySelector('.deep-body');
  const deepOffenders = deep ? [...deep.querySelectorAll('*')].filter((el) => {
    const r = el.getBoundingClientRect(), dr = deep.getBoundingClientRect();
    return r.width && getComputedStyle(el).visibility !== 'hidden' && (r.right > dr.right + 1 || el.scrollWidth > el.clientWidth + 1);
  }).slice(0, 12).map((el) => ({ tag: el.tagName, class: el.getAttribute('class'), text: el.textContent.trim().slice(0, 100), client: el.clientWidth, scroll: el.scrollWidth, right: Math.round(el.getBoundingClientRect().right), bodyRight: Math.round(deep.getBoundingClientRect().right) })) : [];
  return {
    step: root.getAttribute('data-animation-step'), phase: root.getAttribute('data-animation-phase'),
    final: root.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
    text: texts.map((el) => el.textContent.trim()).join(' | '), signature,
    visibleTextCount: texts.length, minFont: Math.round(minFont * 1000) / 1000,
    overlaps, outOfSvg, pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    deepExpanded: !!document.querySelector('[aria-expanded="true"]'),
    deepOverflow: deep ? deep.scrollWidth - deep.clientWidth : 0, deepOffenders,
  };
})()`;

async function readWhen(page, step, target) {
  const start = Date.now();
  while (Date.now() - start < 30000) {
    const state = await page.evaluate(STATE);
    if (state.step === String(step - 1) && state.phase === String(target) && state.counter === `0${step} / 07`) {
      await sleep(360);
      const settled = await page.evaluate(STATE);
      if (settled.step === String(step - 1) && settled.phase === String(target) && settled.counter === `0${step} / 07`) return settled;
    }
    await sleep(50);
  }
  throw new Error(`Timed out at step ${step} phase ${target}`);
}

async function setLang(page, lang) {
  await page.evaluate(`document.documentElement.dataset.lang = '${lang}'; window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }))`);
}

const browser = await launch({ port: 9471 });
const rows = [];
const failures = [];
function check(row, condition, message) {
  if (!condition) failures.push(`s${row.step} ${row.combo} ${row.entry} p${row.phase}: ${message}`);
}
function finalPattern(step, combo) {
  if (step === 3 && combo === 'zh-390') return /codes 已存/;
  if (step === 5 && combo.startsWith('zh')) return /重放一次/;
  if (step === 6 && combo === 'zh-390') return /\[:300\]/;
  if (step === 7 && combo.startsWith('zh')) return /已解码/;
  return FINAL_TEXT[step - 1];
}
function checkState(row, state, finalPhase) {
  check(row, state.final === String(finalPhase), `final marker ${state.final}`);
  check(row, state.minFont >= 10, `minFont ${state.minFont}`);
  check(row, state.overlaps.length === 0, state.overlaps.join('; '));
  check(row, state.outOfSvg.length === 0, JSON.stringify(state.outOfSvg));
  check(row, state.pageOverflow === 0, `pageOverflow ${state.pageOverflow}`);
  check(row, state.deepOverflow === 0, `deepOverflow ${state.deepOverflow}`);
}

try {
  for (const step of selected) {
    const finalPhase = FINALS[step - 1];
    for (const combo of [
      { name: 'en-desktop', lang: 'en', vp: { width: 1440, height: 900 } },
      { name: 'zh-desktop', lang: 'zh', vp: { width: 1440, height: 900 } },
      { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
    ]) {
      for (const entry of ['direct', 'previous']) {
        const page = await browser.tab(combo.vp);
        const chapter = `${BASE}/omni/ch/09-ar-stage-optimization/`;
        if (entry === 'direct') {
          await page.goto(`${chapter}?step=${step}`);
        } else if (step === 1) {
          await page.goto(`${BASE}/omni/ch/08-measure-streaming/?step=8`);
          await sleep(500);
          await page.evaluate(`document.querySelector('a[href*="/omni/ch/09-ar-stage-optimization/"]').click()`);
          await sleep(800);
        } else {
          await page.goto(`${chapter}?step=${step - 1}`);
          await sleep(500);
          await page.press('ArrowRight');
        }
        await setLang(page, combo.lang);
        const phases = entry === 'direct' && combo.name !== 'zh-390'
          ? Array.from({ length: finalPhase + 1 }, (_, i) => i)
          : [0, finalPhase];
        let prior;
        for (const phase of phases) {
          const state = await readWhen(page, step, phase);
          const row = { ...state, step, combo: combo.name, entry, phase };
          checkState(row, state, finalPhase);
          if (prior) check(row, prior.signature !== state.signature, 'mechanism signature did not change');
          if (phase === finalPhase) check(row, finalPattern(step, combo.name).test(state.text), `missing final mechanism ${finalPattern(step, combo.name)}`);
          if (phase === 0 || phase === finalPhase) {
            writeFileSync(`${OUT}/s${step}-${combo.name}-${entry}-p${phase}.png`, await page.screenshot());
          }
          rows.push(row);
          prior = state;
        }
        await page.close();
      }
    }

    for (const lang of ['en', 'zh']) {
      const page = await browser.tab({ width: 1440, height: 900 });
      await page.goto(`${BASE}/omni/ch/09-ar-stage-optimization/?step=${step}&deep=1`);
      await page.evaluate(`localStorage.setItem('deep', '1')`);
      await page.goto(`${BASE}/omni/ch/09-ar-stage-optimization/?step=${step}`);
      await setLang(page, lang);
      await sleep(400);
      const state = await readWhen(page, step, finalPhase);
      const row = { ...state, step, combo: `${lang}-deep`, entry: 'direct', phase: finalPhase };
      checkState(row, state, finalPhase);
      check(row, state.deepExpanded, 'deep drawer is not expanded');
      check(row, finalPattern(step, `${lang}-deep`).test(state.text), `missing deep-stage mechanism ${finalPattern(step, `${lang}-deep`)}`);
      writeFileSync(`${OUT}/s${step}-${lang}-deep-p${finalPhase}.png`, await page.screenshot());
      rows.push(row);
      await page.evaluate(`localStorage.setItem('deep', '0')`);
      await page.close();
    }
  }
} finally {
  await browser.close();
}

const summary = {
  states: rows.length,
  directDesktopStates: rows.filter((r) => r.entry === 'direct' && r.combo.endsWith('desktop') && !r.combo.includes('deep')).length,
  deepStates: rows.filter((r) => r.combo.includes('deep')).length,
  failures,
  minFont: Math.min(...rows.map((r) => r.minFont)),
};
writeFileSync(`${OUT}/report.json`, JSON.stringify({ summary, rows }, null, 2));
console.log(JSON.stringify(summary, null, 2));
if (failures.length) {
  console.log(failures.join('\n'));
  process.exit(1);
}
