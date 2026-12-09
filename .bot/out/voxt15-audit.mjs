// Voxt 15 (meeting-summary-and-export) animation + phone-geometry audit.
// Needs the dev server up (BASE defaults to the lane server on 4323).
//   node .bot/out/voxt15-audit.mjs
//   NEGATIVE=1 node .bot/out/voxt15-audit.mjs   # proves the gate exits nonzero on a failure
//
// Pass 1: generic matrix for steps 1,2,3,5,6 (en-desktop, zh-desktop, zh-390; direct entry;
//         two states each). Guards the old static-at-final-phase regression.
// Pass 2: Step 4, per-window sequence + phone vertical budget. Covers English desktop,
//         Chinese desktop, and Chinese 360/390/430, each entered by ?step=4 and by
//         step 3 -> ArrowRight. At the final phase it asserts: one score per window, the
//         top-three fill order, the +2 newline explanation and rune gloss on the stage,
//         and the phone geometry (SVG, budget, caption, controls, document) stays in one
//         reading context with no horizontal scroll.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://127.0.0.1:4323/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt15-audit';
const chapter = `${base}/voxt/ch/meeting-summary-and-export/`;
const NEGATIVE = process.env.NEGATIVE === '1';
const GENERIC_STEPS = [1, 2, 3, 5, 6];
const T1 = 2000;
const T2 = 6200;
const STEP4_FINAL = 11;
const EXPECTED_SUM = NEGATIVE ? '35 + 26 + 25 = 90' : '35 + 26 + 25 + 2 + 2 = 90';
const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false, gateFont: true, generic: true },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false, gateFont: true, generic: true },
  { name: 'zh-360', lang: 'zh', width: 360, height: 844, mobile: true, gateFont: false, phone: true },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true, gateFont: false, generic: true, phone: true },
  { name: 'zh-430', lang: 'zh', width: 430, height: 844, mobile: true, gateFont: false, phone: true },
];
const failures = [];
const rows = [];
mkdirSync(out, { recursive: true });

const readState = `(() => {
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), y: Math.round(b.y), w: Math.round(b.width), h: Math.round(b.height), bottom: Math.round(b.bottom) }; };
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
  const txt = (sel) => (document.querySelector(sel)?.textContent || '').replace(/\\s+/g, ' ').trim();
  return {
    step: root.getAttribute('data-animation-step'),
    phase: root.getAttribute('data-animation-phase'),
    finalPhase: root.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    lang: document.documentElement.dataset.lang,
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
    overlaps, overflow,
    winW: window.innerWidth,
    winH: window.innerHeight,
    docW: Math.round(document.documentElement.scrollWidth),
    docH: Math.round(document.documentElement.scrollHeight),
    head: r(document.querySelector('.stage-head')),
    canvas: r(document.querySelector('.viz .canvas')),
    svg: r(svg),
    budget: r(document.querySelector('[data-budget]')),
    budgetSum: txt('[data-budget-sum]'),
    newlineText: txt('[data-newline]'),
    runeText: txt('[data-rune]'),
    caption: r(document.querySelector('.caption')),
    controls: r(document.querySelector('.controls')),
  };
})()`;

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

const attrStep = `(() => { const r = document.querySelector('.viz'); return r ? r.getAttribute('data-animation-step') : null; })()`;

const waitFor = async (page, expr, want, timeout = 14000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const v = await page.evaluate(expr);
    if (String(v) === String(want)) return true;
    await sleep(70);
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

const only = process.env.STEPS ? process.env.STEPS.split(',').map(Number) : null;
const genericSteps = only ? GENERIC_STEPS.filter((s) => only.includes(s)) : GENERIC_STEPS;
const runStep4 = !only || only.includes(4);

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
try {
  // Pass 1: generic matrix.
  for (const s of genericSteps) {
    for (const view of views.filter((v) => v.generic)) {
      const name = `${view.name}-direct-s${s}`;
      const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
      await openStep(page, view, 'direct', s);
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
        if (Number(b.phase) !== Number(b.finalPhase)) failures.push(`${name}: not final phase at ${T2}ms (${b.phase}/${b.finalPhase})`);
        rows.push({ name, phase1: a.phase, phase2: b.phase, minFont: Math.min(a.minFont ?? 99, b.minFont ?? 99) });
      }
    }
  }

  // Pass 2: Step 4 per-window sequence + phone geometry, direct and previous entry.
  if (runStep4) for (const view of views) {
    for (const entry of ['direct', 'previous']) {
      const name = `step4-${view.name}-${entry}`;
      const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
      await openStep(page, view, entry, 4);
      const ready = await waitFor(page, attrStep, '3', 12000);
      if (!ready) failures.push(`${name}: not hydrated to step index 3`);

      const seq = await page.evaluate(captureSequence);
      await waitFor(page, `(() => document.querySelector('.viz')?.getAttribute('data-animation-phase'))()`, String(STEP4_FINAL), 20000);
      const finalState = await page.evaluate(readState);
      writeFileSync(join(out, `${name}-final.png`), await page.screenshot());
      // A second mechanism state (mid-lap) so the R6 evidence has two visible snapshots.
      await waitFor(page, `(() => document.querySelector('.viz')?.getAttribute('data-animation-phase'))()`, '3', 18000);
      writeFileSync(join(out, `${name}-mid.png`), await page.screenshot());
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
      for (let k = 2; k <= 7; k++) {
        const want = k - 1;
        if (at(k).scores !== want) failures.push(`${name}: phase ${k} scores ${at(k).scores} != ${want} (one window at a time)`);
        if (at(k).scoreIds !== expectIdList(want)) failures.push(`${name}: phase ${k} scoreIds ${at(k).scoreIds} != ${expectIdList(want)}`);
      }
      if (at(8).tops !== 1) failures.push(`${name}: REGRESSION three-fills-at-once — phase 8 top fills ${at(8).tops} must be 1`);
      if (at(9).tops !== 2) failures.push(`${name}: phase 9 top fills ${at(9).tops} != 2`);
      if (at(10).tops !== 3) failures.push(`${name}: phase 10 top fills ${at(10).tops} != 3`);
      if (at(10).topIds !== '3,5,6') failures.push(`${name}: phase 10 topIds ${at(10).topIds} != 3,5,6`);
      if (!at(11).budget) failures.push(`${name}: phase 11 budget not shown`);
      if (!/top 3|前三/.test(at(11).rankText || '')) failures.push(`${name}: phase 11 rank text "${at(11).rankText}" lacks top 3`);
      if (!(at(11).budgetText || '').includes(EXPECTED_SUM)) failures.push(`${name}: phase 11 budget arithmetic "${at(11).budgetText}" missing "${EXPECTED_SUM}"`);

      if (finalState.missing) { failures.push(`${name}: final state missing`); continue; }
      if (Number(finalState.step) !== 3) failures.push(`${name}: final step attr ${finalState.step} != 3`);
      if (!finalState.counter?.startsWith('04 /')) failures.push(`${name}: final counter "${finalState.counter}"`);
      if (finalState.lang !== view.lang) failures.push(`${name}: final lang ${finalState.lang}`);
      if (view.gateFont && finalState.minFont !== null && finalState.minFont < 10) failures.push(`${name}: final minFont ${finalState.minFont}`);
      if (finalState.overlaps.length) failures.push(`${name}: final overlaps ${JSON.stringify(finalState.overlaps.slice(0, 3))}`);
      if (finalState.overflow.length) failures.push(`${name}: final overflow ${JSON.stringify(finalState.overflow.slice(0, 3))}`);
      if (!(finalState.budgetSum || '').includes(EXPECTED_SUM)) failures.push(`${name}: final budget sum "${finalState.budgetSum}" missing "${EXPECTED_SUM}"`);
      if (!/newline|换行/.test(finalState.newlineText || '')) failures.push(`${name}: no +2 newline explanation ("${finalState.newlineText}")`);
      if (!/rune|字符/.test(finalState.runeText || '')) failures.push(`${name}: no rune gloss ("${finalState.runeText}")`);

      // Phone vertical budget: SVG, budget, caption, controls, document.
      if (view.phone) {
        const { budget, caption, controls, svg, docW, docH, winW, winH, head } = finalState;
        if (docW > winW + 1) failures.push(`${name}: horizontal scroll docW ${docW} > ${winW}`);
        if (!budget) failures.push(`${name}: budget rect missing`);
        else {
          if (budget.w <= 0) failures.push(`${name}: budget width ${budget.w}`);
          if (budget.bottom > winH + 1) failures.push(`${name}: budget below first screen (bottom ${budget.bottom} > ${winH})`);
          if (budget.bottom >= caption.y) failures.push(`${name}: budget (${budget.bottom}) not above caption (${caption.y})`);
          if (caption.y - budget.bottom > 90) failures.push(`${name}: budget→caption gap ${caption.y - budget.bottom} > 90`);
        }
        if (!head || !svg) failures.push(`${name}: head/svg missing`);
        else if (svg.y < head.bottom - 1) failures.push(`${name}: svg overlaps header`);
        if (!caption) failures.push(`${name}: caption missing`);
        if (!controls) failures.push(`${name}: controls missing`);
        if (controls && controls.bottom > docH + 1) failures.push(`${name}: controls clipped (${controls.bottom} > doc ${docH})`);
        if (docH - winH > 420) failures.push(`${name}: document ${docH} is ${docH - winH}px past one screen (cap 420)`);
        if (caption && caption.h > 160) failures.push(`${name}: caption height ${caption.h} > 160`);
      }

      if (NEGATIVE) failures.push(`${name}: NEGATIVE control expected (${EXPECTED_SUM})`);
      rows.push({ name, finalPhase: seq.finalPhase, budgetBottom: finalState.budget?.bottom, captionTop: finalState.caption?.y, docH: finalState.docH });
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}
writeFileSync(join(out, 'report.json'), JSON.stringify({ rows, failures }, null, 2));
console.log(`step4 runs: ${rows.length}, failures: ${failures.length}${NEGATIVE ? ' (NEGATIVE control)' : ''}`);
for (const f of failures) console.log(`FAIL ${f}`);
process.exitCode = failures.length ? 1 : 0;
