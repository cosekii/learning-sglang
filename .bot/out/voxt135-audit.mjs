// Voxt-135 (meeting-live-and-final Step 2) phase-by-phase animation + phone geometry audit.
// Needs the dev server up (BASE defaults to the lane server on 4323).
//   node .bot/out/voxt135-audit.mjs              # writes .bot/out/voxt135-audit/report.json
//   NEGATIVE=1 node .bot/out/voxt135-audit.mjs   # proves the gate exits nonzero; writes .bot/out/voxt135-audit-negative/report.json
//                                                 # (the negative run must never overwrite the committed positive report)
//
// Step 2 (0-indexed step 1) has seven phases, one change each:
//   0 empty line · 1-3 the partial grows (three texts) · 4 the quiet 0.3 s tag (partial unchanged)
//   · 5 commit into STORED (working line empties) · 6 the time bar, with its own focus frame.
// The worked line 00:21-00:25 is 4 s, so it commits at 0.3 s, matching the bar's 4 s+ rule.
// The audit reads phases 1,2,3,4,5,6 and checks every transition (including 2->3) changes exactly
// one thing, so R6 cannot pass on the phase 4->5 fix alone. Covers English/Chinese desktop and
// Chinese 360/390/430 phones, each by ?step=2 and by step 1 -> ArrowRight. Phone geometry asserts
// the whole .controls block (caption + buttons + progress + counter) ends within the 844 px viewport.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const NEGATIVE = process.env.NEGATIVE === '1';
const base = (process.env.BASE || 'http://localhost:4323/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || (NEGATIVE ? '.bot/out/voxt135-audit-negative' : '.bot/out/voxt135-audit');
const chapter = `${base}/voxt/ch/meeting-live-and-final/`;
const STEP_INDEX = 1;
const FINAL_PHASE = 6;
const VIEWPORT_H = 844;
const failures = [];
const rows = [];
const has = (st, s) => (st.texts || []).some((t) => t.includes(s));
const exact = (st, s) => (st.texts || []).some((t) => t === s);
mkdirSync(out, { recursive: true });

const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false, gateFont: true, phone: false },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false, gateFont: true, phone: false },
  { name: 'zh-360', lang: 'zh', width: 360, height: VIEWPORT_H, mobile: true, gateFont: false, phone: true },
  { name: 'zh-390', lang: 'zh', width: 390, height: VIEWPORT_H, mobile: true, gateFont: false, phone: true },
  { name: 'zh-430', lang: 'zh', width: 430, height: VIEWPORT_H, mobile: true, gateFont: false, phone: true },
];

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
  const all = texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' '));
  const aria = svg.getAttribute('aria-label') || '';
  const foc = document.querySelector('.motion-focus');
  return {
    step: root.getAttribute('data-animation-step'),
    phase: root.getAttribute('data-animation-phase'),
    finalPhase: root.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    lang: document.documentElement.dataset.lang,
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
    overlaps, overflow, aria, texts: all,
    focus: foc ? { x: Number(foc.getAttribute('x')), y: Number(foc.getAttribute('y')), w: Number(foc.getAttribute('width')), h: Number(foc.getAttribute('height')) } : null,
    svg: r(svg),
    canvas: r(document.querySelector('.viz .canvas')),
    caption: r(document.querySelector('.caption')),
    controls: r(document.querySelector('.controls')),
    buttons: r(document.querySelector('.controls .buttons')),
    winW: window.innerWidth,
    winH: window.innerHeight,
    docW: Math.round(document.documentElement.scrollWidth),
    docH: Math.round(document.documentElement.scrollHeight),
  };
})()`;

const attrStep = `(() => { const r = document.querySelector('.viz'); return r ? r.getAttribute('data-animation-step') : null; })()`;
const attrPhase = `(() => { const r = document.querySelector('.viz'); return r ? r.getAttribute('data-animation-phase') : null; })()`;

const waitFor = async (page, expr, want, timeout = 16000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const v = await page.evaluate(expr);
    if (String(v) === String(want)) return true;
    await sleep(45);
  }
  return false;
};

const openStep = async (page, view, entry) => {
  await page.goto(chapter);
  await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
  if (entry === 'direct') {
    await page.goto(`${chapter}?step=2`);
  } else {
    await page.goto(`${chapter}?step=1`);
    await sleep(1200);
    await page.press('ArrowRight');
  }
};

const snap = async (page, name, tag) => {
  const st = await page.evaluate(readState);
  writeFileSync(join(out, `${name}-${tag}.png`), await page.screenshot());
  return st;
};

const SAMPLES = [1, 2, 3, 4, 5, FINAL_PHASE];

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
try {
  for (const view of views) {
    for (const entry of ['direct', 'previous']) {
      const name = `step2-${view.name}-${entry}`;
      const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
      await openStep(page, view, entry);
      if (!(await waitFor(page, attrStep, String(STEP_INDEX)))) failures.push(`${name}: not hydrated to step index ${STEP_INDEX}`);

      const st = {};
      for (const ph of SAMPLES) {
        if (!(await waitFor(page, attrPhase, String(ph)))) { failures.push(`${name}: never reached phase ${ph}`); continue; }
        st[ph] = await snap(page, name, `p${ph}`);
      }
      await page.close();

      if (SAMPLES.some((p) => !st[p] || st[p].missing)) { failures.push(`${name}: viz missing`); continue; }
      const last = st[FINAL_PHASE];
      if (Number(last.step) !== STEP_INDEX) failures.push(`${name}: step attr not ${STEP_INDEX}`);
      if (Number(last.finalPhase) !== FINAL_PHASE) failures.push(`${name}: finalPhase ${last.finalPhase} != ${FINAL_PHASE}`);
      if (!last.counter?.startsWith('02 /')) failures.push(`${name}: counter "${last.counter}"`);
      if (last.lang !== view.lang) failures.push(`${name}: lang ${last.lang}`);

      const zh = view.lang === 'zh';
      const partial1 = '“the next”';
      const partial2 = '“the next release”';
      const partial3 = '“the next release is Friday”';
      const storedSpan = '00:21–00:25';
      const storedText = 'the next release is Friday';
      const quiet = zh ? '安静 0.3 秒' : 'quiet 0.3 s';
      const tick0 = zh ? '0 秒' : '0 s';
      const tickCut = zh ? '8 秒 · 切' : '8 s · cut';
      const ruleUnder = zh ? '不到 4 秒' : 'line under 4 s';
      const ruleRight = NEGATIVE ? 'bogus-bar-right-rule' : (zh ? '4 秒以上' : '4 s or more');
      const emptyAgain = zh ? '（又空了）' : '(empty again)';
      const ariaWant = zh ? '时间条' : 'time bar';
      const barTop = view.phone ? 218 : 355;
      const storedBelowBar = view.phone ? 214 : 358;

      // Phase-by-phase: one change each.
      if (!exact(st[1], partial1)) failures.push(`${name}: phase 1 missing partial 1`);
      if (exact(st[1], partial2) || exact(st[1], partial3)) failures.push(`${name}: phase 1 shows a later partial`);
      if (has(st[1], quiet)) failures.push(`${name}: phase 1 already shows the quiet tag`);
      if (has(st[1], storedSpan)) failures.push(`${name}: phase 1 already shows the stored timestamp`);

      if (!exact(st[2], partial2)) failures.push(`${name}: phase 2 missing partial 2`);
      if (!exact(st[3], partial3)) failures.push(`${name}: phase 3 missing partial 3`);
      // 2 -> 3: only the partial grows. Stored row, time bar and focus must not change.
      if (has(st[2], quiet) || has(st[3], quiet)) failures.push(`${name}: quiet tag appears during 2->3 (partial change alone expected)`);
      if (exact(st[3], partial2)) failures.push(`${name}: phase 3 kept partial 2`);
      if (has(st[2], storedSpan) || has(st[3], storedSpan)) failures.push(`${name}: stored row changes during 2->3`);
      if (has(st[2], tickCut) || has(st[3], tickCut) || has(st[2], ruleUnder) || has(st[3], ruleUnder)) failures.push(`${name}: time bar appears during 2->3`);
      if (JSON.stringify(st[2].focus) !== JSON.stringify(st[3].focus)) failures.push(`${name}: focus frame changes during 2->3`);

      // 3 -> 4: the partial stays; only the quiet tag appears.
      if (!exact(st[4], partial3)) failures.push(`${name}: phase 4 changed the partial (should stay "${partial3}")`);
      if (!has(st[4], quiet)) failures.push(`${name}: phase 4 missing quiet 0.3 s tag`);
      if (has(st[4], storedSpan)) failures.push(`${name}: phase 4 already committed`);

      // 4 -> 5: commit. Stored line in and working line emptied; time bar still absent.
      if (!(has(st[5], storedSpan) && has(st[5], storedText))) failures.push(`${name}: phase 5 missing stored line`);
      if (!has(st[5], emptyAgain)) failures.push(`${name}: phase 5 missing "(empty again)"`);
      if (has(st[5], ruleUnder) || has(st[5], ruleRight) || has(st[5], tickCut)) failures.push(`${name}: phase 5 shows the time bar too early`);
      if (!st[5].focus || st[5].focus.y + st[5].focus.h > storedBelowBar + 12) failures.push(`${name}: phase 5 focus ${JSON.stringify(st[5].focus)} not on STORED`);

      // 5 -> 6: the time bar gets its own turn and focus frame.
      if (!(has(st[6], storedSpan) && has(st[6], storedText))) failures.push(`${name}: phase 6 lost the stored line`);
      if (!has(st[6], tick0)) failures.push(`${name}: phase 6 missing time-bar tick 0 s`);
      if (!has(st[6], tickCut)) failures.push(`${name}: phase 6 missing 8 s cut tick`);
      if (!has(st[6], ruleUnder)) failures.push(`${name}: phase 6 missing "under 4 s" rule`);
      if (!has(st[6], ruleRight)) failures.push(`${name}: phase 6 missing the 4 s+ / 0.3 s rule`);
      if (!last.aria.includes(ariaWant)) failures.push(`${name}: aria-label does not mention ${ariaWant}`);
      if (!st[6].focus || st[6].focus.y < barTop) failures.push(`${name}: phase 6 focus ${JSON.stringify(st[6].focus)} not on the time bar`);
      if (st[5].focus && st[6].focus && st[5].focus.y >= st[6].focus.y) failures.push(`${name}: commit focus did not move off the bar region`);

      // Geometry (all states). Desktop font floor and text bounds.
      for (const ph of SAMPLES) {
        if (view.gateFont && st[ph].minFont !== null && st[ph].minFont < 10) failures.push(`${name}@p${ph}: minFont ${st[ph].minFont}`);
        if (st[ph].overlaps.length) failures.push(`${name}@p${ph}: overlaps ${JSON.stringify(st[ph].overlaps.slice(0, 3))}`);
        if (st[ph].overflow.length) failures.push(`${name}@p${ph}: overflow ${JSON.stringify(st[ph].overflow.slice(0, 3))}`);
      }

      // Phone vertical budget: stage, caption, AND the whole controls block within 844 (EVAL.md:167).
      if (view.phone) {
        if (last.svg.bottom > VIEWPORT_H) failures.push(`${name}: SVG bottom ${last.svg.bottom} > ${VIEWPORT_H}`);
        if (last.caption.y > VIEWPORT_H) failures.push(`${name}: caption top ${last.caption.y} > ${VIEWPORT_H}`);
        if (last.caption.bottom > VIEWPORT_H) failures.push(`${name}: caption bottom ${last.caption.bottom} > ${VIEWPORT_H}`);
        if (!Number.isFinite(last.controls.y) || last.controls.y > VIEWPORT_H) failures.push(`${name}: controls top ${last.controls.y} > ${VIEWPORT_H}`);
        if (last.controls.bottom > VIEWPORT_H) failures.push(`${name}: controls bottom ${last.controls.bottom} > ${VIEWPORT_H}`);
        if (last.buttons.bottom > VIEWPORT_H) failures.push(`${name}: prev/next buttons bottom ${last.buttons.bottom} > ${VIEWPORT_H}`);
        if (last.docW > last.winW + 1) failures.push(`${name}: horizontal scroll doc ${last.docW} > ${last.winW}`);
      }

      rows.push({
        name, phases: SAMPLES.map((p) => st[p].phase).join('/'),
        minFont: last.minFont,
        p5hasBar: has(st[5], tickCut), p6hasBar: has(st[6], tickCut),
        focus5y: st[5].focus?.y, focus6y: st[6].focus?.y,
        svgBottom: last.svg.bottom, svgH: last.svg.h, captionTop: last.caption.y, captionBottom: last.caption.bottom,
        controlsY: last.controls.y, controlsBottom: last.controls.bottom, buttonsBottom: last.buttons.bottom, docH: last.docH,
      });
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

const report = { failures, rows };
writeFileSync(join(out, 'report.json'), JSON.stringify(report, null, 2));
for (const row of rows) console.log('row', JSON.stringify(row));
if (failures.length) { console.log(`FAIL ${failures.length}`); for (const f of failures) console.log(' - ' + f); }
else console.log('all clear');
process.exitCode = failures.length ? 1 : 0;
