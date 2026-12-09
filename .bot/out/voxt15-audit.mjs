// Voxt 15 (meeting-summary-and-export) animation matrix audit.
// Needs the dev server on 4321. Run: node .bot/out/voxt15-audit.mjs
//
// Two passes:
// 1. Generic matrix for steps 1,2,3,5,6: en-desktop, zh-desktop, zh-390, each
//    direct and previous-step entry (step 1 direct only), two states per combo.
// 2. Step 4 sequence pass: en-desktop, zh-desktop, zh-390, each direct and
//    previous-step entry. Captures one snapshot per phase (0..11) in a lap and
//    asserts the per-window sequence: scores appear one window at a time, then
//    the top three fill one at a time, then the budget chain. Also screenshots
//    a mid and a final state and checks desktop fonts, overlap and overflow.
//
// The phase-2 "exactly one score" and phase-8 "exactly one top fill" asserts are
// the regression guard against the old six-scores-at-once / three-fills-at-once
// behavior.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt15-audit-r2';
const chapter = `${base}/voxt/ch/meeting-summary-and-export/`;
const GENERIC_STEPS = [1, 2, 3, 5, 6];
const T1 = 2000; // mid-lap: phase >= 1
const T2 = 6200; // final phase for 5/6-phase steps (steps 1,2,3,5,6 run at 900 ms/phase)
const STEP4_FINAL = 11;
const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false, gateFont: true },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false, gateFont: true },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true, gateFont: false },
];
const failures = [];
const rows = [];
const seqRows = [];
mkdirSync(out, { recursive: true });

const readState = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!root || !svg) return { missing: true };
  const texts = [...svg.querySelectorAll('text')].filter((el) => {
    if (!el.textContent.trim()) return false;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
    }
    return true;
  });
  const sizes = texts.filter((el) => !/^(loops|循环)$/.test(el.textContent.trim())).map((el) => {
    const ctm = el.getScreenCTM();
    return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
  });
  const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i].rect, b = boxes[j].rect;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1)
      overlaps.push([boxes[i].el.textContent.trim().slice(0, 30), boxes[j].el.textContent.trim().slice(0, 30)]);
  }
  const svgRect = svg.getBoundingClientRect();
  const overflow = boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1)
    .map(({ el }) => el.textContent.trim().slice(0, 40));
  return {
    step: root.getAttribute('data-animation-step'),
    phase: root.getAttribute('data-animation-phase'),
    finalPhase: root.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    lang: document.documentElement.dataset.lang,
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
    overlaps, overflow,
  };
})()`;

// One snapshot per phase across a lap; resolves when every phase 0..finalPhase has been seen.
const captureSequence = `(() => new Promise((resolve) => {
  const root = document.querySelector('.viz');
  if (!root) { resolve({ missing: true }); return; }
  const finalPhase = Number(root.getAttribute('data-animation-final-phase'));
  const seen = {};
  const q = (sel) => document.querySelectorAll(sel).length;
  const txt = (sel) => (document.querySelector(sel)?.textContent || '').replace(/\\s+/g, ' ').trim();
  const ids = (sel, attr) => [...document.querySelectorAll(sel)].map((e) => e.getAttribute(attr)).sort((a, b) => Number(a) - Number(b)).join(',');
  const t0 = performance.now();
  const iv = setInterval(() => {
    const ph = Number(root.getAttribute('data-animation-phase'));
    if (seen[ph] === undefined) {
      seen[ph] = {
        phase: ph,
        scores: q('[data-score]'),
        tops: q('[data-top="1"]'),
        scoreIds: ids('[data-score]', 'data-score'),
        topIds: ids('[data-top="1"]', 'data-win'),
        question: q('[data-question]') > 0,
        rank: q('[data-rank]') > 0,
        budget: q('[data-budget]') > 0,
        rankText: txt('[data-rank]'),
        budgetText: txt('[data-budget-sum]'),
      };
    }
    if (Object.keys(seen).length >= finalPhase + 1 || performance.now() - t0 > 26000) {
      clearInterval(iv);
      resolve({ finalPhase, seen });
    }
  }, 50);
}))()`;

const attrPhase = `(() => { const r = document.querySelector('.viz'); return r ? Number(r.getAttribute('data-animation-phase')) : -1; })()`;
const attrStep = `(() => { const r = document.querySelector('.viz'); return r ? r.getAttribute('data-animation-step') : null; })()`;

const waitFor = async (page, expr, want, timeout = 12000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const v = await page.evaluate(expr);
    if (String(v) === String(want)) return true;
    await sleep(80);
  }
  return false;
};

const openStep = async (page, view, entry, s) => {
  await page.goto(chapter);
  await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
  if (entry === 'direct') {
    await page.goto(`${chapter}?step=${s}`);
  } else {
    await page.goto(`${chapter}?step=${s - 1}`);
    await sleep(1200);
    await page.press('ArrowRight');
  }
};

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
try {
  // Pass 1: generic matrix.
  for (const s of GENERIC_STEPS) {
    for (const view of views) {
      for (const entry of s > 1 ? ['direct', 'previous'] : ['direct']) {
        const name = `${view.name}-${entry}-s${s}`;
        const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
        await openStep(page, view, entry, s);
        const states = [];
        for (const [idx, wait] of [T1, T2 - T1].entries()) {
          await sleep(wait);
          const st = await page.evaluate(readState);
          st.clock = idx === 0 ? T1 : T2;
          states.push(st);
          writeFileSync(join(out, `${name}-p${idx + 1}.png`), await page.screenshot());
        }
        await page.close();
        for (const st of states) {
          const tag = `${name}@${st.clock}`;
          if (st.missing) { failures.push(`${tag}: viz missing`); continue; }
          if (Number(st.step) !== s - 1) failures.push(`${tag}: step attr ${st.step} != ${s - 1}`);
          if (!st.counter?.startsWith(`0${s} /`)) failures.push(`${tag}: counter "${st.counter}"`);
          if (st.lang !== view.lang) failures.push(`${tag}: lang ${st.lang}`);
          if (view.gateFont && st.minFont !== null && st.minFont < 10) failures.push(`${tag}: minFont ${st.minFont}`);
          if (st.overlaps.length) failures.push(`${tag}: overlaps ${JSON.stringify(st.overlaps.slice(0, 3))}`);
          if (st.overflow.length) failures.push(`${tag}: overflow ${JSON.stringify(st.overflow.slice(0, 3))}`);
        }
        const [a, b] = states;
        if (!a.missing && !b.missing) {
          if (Number(a.phase) < 1) failures.push(`${name}: phase not started at ${T1}ms (${a.phase})`);
          if (b.phase !== b.finalPhase) failures.push(`${name}: not final phase at ${T2}ms (${b.phase}/${b.finalPhase})`);
          rows.push({ name, phase1: a.phase, phase2: b.phase, minFont: Math.min(a.minFont ?? 99, b.minFont ?? 99) });
        }
      }
    }
  }

  // Pass 2: Step 4 per-window sequence, both entries for all three views.
  for (const view of views) {
    for (const entry of ['direct', 'previous']) {
      const name = `step4-${view.name}-${entry}`;
      const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
      await openStep(page, view, entry, 4);
      const ready = await waitFor(page, attrStep, '3', 10000);
      if (!ready) failures.push(`${name}: not hydrated to step index 3`);

      const seq = await page.evaluate(captureSequence);
      // Screenshots: a mid state (a few scores shown) and the final budget state.
      await waitFor(page, attrPhase, '3', 16000);
      writeFileSync(join(out, `${name}-mid.png`), await page.screenshot());
      await waitFor(page, attrPhase, String(STEP4_FINAL), 16000);
      const finalState = await page.evaluate(readState);
      writeFileSync(join(out, `${name}-final.png`), await page.screenshot());
      await page.close();

      if (seq.missing) { failures.push(`${name}: viz missing during sequence`); continue; }
      const seen = seq.seen || {};
      if (Number(seq.finalPhase) !== STEP4_FINAL) failures.push(`${name}: finalPhase ${seq.finalPhase} != ${STEP4_FINAL}`);
      for (let k = 0; k <= STEP4_FINAL; k++) if (!seen[k]) failures.push(`${name}: phase ${k} never observed`);

      const at = (k) => seen[k] || {};
      const expectIdList = (n) => Array.from({ length: n }, (_, i) => i + 1).join(',');
      if (at(0).scores !== 0) failures.push(`${name}: phase 0 scores ${at(0).scores} != 0`);
      if (at(0).tops !== 0) failures.push(`${name}: phase 0 top fills ${at(0).tops} != 0`);
      if (!at(1).question) failures.push(`${name}: phase 1 question not shown`);
      if (at(1).scores !== 0) failures.push(`${name}: phase 1 scores ${at(1).scores} != 0`);
      for (let k = 2; k <= 7; k++) {
        const want = k - 1;
        if (at(k).scores !== want) failures.push(`${name}: phase ${k} scores ${at(k).scores} != ${want} (one window at a time)`);
        if (at(k).scoreIds !== expectIdList(want)) failures.push(`${name}: phase ${k} scoreIds ${at(k).scoreIds} != ${expectIdList(want)}`);
      }
      // Regression guards: the old behavior showed all six scores at phase 2 and all three fills at the first rank phase.
      if (at(2).scores !== 1) failures.push(`${name}: REGRESSION six-scores-at-once — phase 2 scores ${at(2).scores} must be 1`);
      if (at(2).tops !== 0) failures.push(`${name}: phase 2 top fills ${at(2).tops} must be 0`);
      if (at(7).scores !== 6) failures.push(`${name}: phase 7 scores ${at(7).scores} != 6`);
      if (at(8).tops !== 1) failures.push(`${name}: REGRESSION three-fills-at-once — phase 8 top fills ${at(8).tops} must be 1`);
      if (at(9).tops !== 2) failures.push(`${name}: phase 9 top fills ${at(9).tops} != 2`);
      if (at(10).tops !== 3) failures.push(`${name}: phase 10 top fills ${at(10).tops} != 3`);
      if (at(10).topIds !== '3,5,6') failures.push(`${name}: phase 10 topIds ${at(10).topIds} != 3,5,6`);
      if (!at(11).budget) failures.push(`${name}: phase 11 budget not shown`);
      if (!/top 3|前三/.test(at(11).rankText || '')) failures.push(`${name}: phase 11 rank text "${at(11).rankText}" lacks top 3`);
      if (!(at(11).budgetText || '').includes('35 + 26 + 25 + 2 + 2 = 90')) failures.push(`${name}: phase 11 budget arithmetic missing`);

      if (finalState.missing) failures.push(`${name}: final state missing`);
      else {
        if (Number(finalState.step) !== 3) failures.push(`${name}: final step attr ${finalState.step} != 3`);
        if (!finalState.counter?.startsWith('04 /')) failures.push(`${name}: final counter "${finalState.counter}"`);
        if (finalState.lang !== view.lang) failures.push(`${name}: final lang ${finalState.lang}`);
        if (view.gateFont && finalState.minFont !== null && finalState.minFont < 10) failures.push(`${name}: final minFont ${finalState.minFont}`);
        if (finalState.overlaps.length) failures.push(`${name}: final overlaps ${JSON.stringify(finalState.overlaps.slice(0, 3))}`);
        if (finalState.overflow.length) failures.push(`${name}: final overflow ${JSON.stringify(finalState.overflow.slice(0, 3))}`);
      }

      seqRows.push({ name, finalPhase: seq.finalPhase, phases: Object.keys(seen).sort((a, b) => Number(a) - Number(b)), seen });
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}
writeFileSync(join(out, 'report.json'), JSON.stringify({ rows, seqRows, failures }, null, 2));
const stateCount = rows.length * 2 + seqRows.reduce((n, r) => n + r.phases.length, 0);
console.log(`states: ${stateCount}, failures: ${failures.length}`);
for (const f of failures) console.log(`FAIL ${f}`);
const desktopFonts = rows.filter((r) => !r.name.includes('390')).map((r) => r.minFont);
if (desktopFonts.length) console.log(`min desktop font: ${Math.min(...desktopFonts)}`);
