// Voxt-135 (meeting-live-and-final Step 2) two-state animation + geometry audit.
// Needs the dev server up (BASE defaults to the lane server on 4323).
//   node .bot/out/voxt135-audit.mjs
//   NEGATIVE=1 node .bot/out/voxt135-audit.mjs   # proves the gate exits nonzero on a failure
//
// Step 2 (0-indexed step 1) must show the live commit: the working line rewrites, a quiet
// 0.75 s tag appears, the line moves to STORED, and a time bar draws the three rules
// (0.75 s under 4 s, 0.3 s at 4 s or more, cut at 8 s). Covers English desktop, Chinese
// desktop and Chinese 390 px, each by ?step=2 and by step 1 -> ArrowRight. For each combo
// it records two mechanism states and asserts the stored line + time bar are absent early
// and present at the final phase, plus no text overlap/overflow and the desktop font floor.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4323/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt135-audit';
const chapter = `${base}/voxt/ch/meeting-live-and-final/`;
const NEGATIVE = process.env.NEGATIVE === '1';
const STEP_INDEX = 1;
const FINAL_PHASE = 4;
const clock = { early: 0, final: 0 };
const failures = [];
const rows = [];
const has = (st, s) => (st.texts || []).some((t) => t.includes(s));
mkdirSync(out, { recursive: true });

const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false, gateFont: true, phone: false },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false, gateFont: true, phone: false },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true, gateFont: false, phone: true },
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
  return {
    step: root.getAttribute('data-animation-step'),
    phase: root.getAttribute('data-animation-phase'),
    finalPhase: root.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    lang: document.documentElement.dataset.lang,
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
    overlaps, overflow, aria,
    texts: all,
    svg: r(svg),
    caption: r(document.querySelector('.caption')),
    controls: r(document.querySelector('.controls')),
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
    await sleep(60);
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

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
try {
  for (const view of views) {
    for (const entry of ['direct', 'previous']) {
      const name = `step2-${view.name}-${entry}`;
      const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
      await openStep(page, view, entry);
      const ready = await waitFor(page, attrStep, String(STEP_INDEX));
      if (!ready) failures.push(`${name}: not hydrated to step index ${STEP_INDEX}`);

      // Early mechanism state: the working line has rewritten but nothing is committed.
      const earlyGot = await waitFor(page, attrPhase, '1', 16000);
      if (!earlyGot) failures.push(`${name}: never reached phase 1`);
      const early = await page.evaluate(readState);
      writeFileSync(join(out, `${name}-early.png`), await page.screenshot());

      // Final mechanism state: stored line swapped in and the time bar drawn.
      const finalGot = await waitFor(page, attrPhase, String(FINAL_PHASE), 16000);
      if (!finalGot) failures.push(`${name}: never reached final phase ${FINAL_PHASE}`);
      const final = await page.evaluate(readState);
      writeFileSync(join(out, `${name}-final.png`), await page.screenshot());
      await page.close();

      if (early.missing || final.missing) { failures.push(`${name}: viz missing`); continue; }
      if (Number(early.phase) !== 1) failures.push(`${name}: early phase ${early.phase} != 1`);
      if (Number(final.phase) !== FINAL_PHASE) failures.push(`${name}: final phase ${final.phase} != ${FINAL_PHASE}`);
      if (Number(final.finalPhase) !== FINAL_PHASE) failures.push(`${name}: finalPhase ${final.finalPhase} != ${FINAL_PHASE}`);
      if (Number(early.step) !== STEP_INDEX || Number(final.step) !== STEP_INDEX) failures.push(`${name}: step attr not ${STEP_INDEX}`);
      if (!final.counter?.startsWith('02 /')) failures.push(`${name}: counter "${final.counter}"`);
      if (final.lang !== view.lang) failures.push(`${name}: lang ${final.lang}`);

      const zh = view.lang === 'zh';
      const storedSpan = '00:21–00:25';
      const storedText = 'the next release is Friday';
      const quiet = zh ? '安静 0.75 秒' : 'quiet 0.75 s';
      const gaugeTick0 = zh ? '0 秒' : '0 s';
      const gaugeTickCut = zh ? '8 秒 · 切' : '8 s · cut';
      const gaugeUnder = zh ? '不到 4 秒' : 'line under 4 s';
      const gaugeShort = NEGATIVE ? 'bogus-short-pause-rule' : (zh ? '0.3 秒' : '0.3 s');
      const emptyAgain = zh ? '（又空了）' : '(empty again)';
      const emptyListen = zh ? '（空 · 在听）' : '(empty · listening)';
      const ariaWant = zh ? '时间条' : 'time bar';

      // Early: rewrote into a partial, not yet committed, no time bar.
      if (!has(early, 'the next')) failures.push(`${name}: early missing partial "the next"`);
      if (has(early, storedText)) failures.push(`${name}: early already shows the stored text (commit not animated)`);
      if (has(early, gaugeTickCut) || has(early, gaugeUnder)) failures.push(`${name}: early already shows the time bar`);
      if (has(early, quiet)) failures.push(`${name}: early already shows the quiet tag`);

      // Final: stored line, quiet tag, and all three commit rules drawn.
      if (!(has(final, storedSpan) && has(final, storedText))) failures.push(`${name}: final missing stored line`);
      if (!has(final, emptyAgain)) failures.push(`${name}: final missing "(empty again)"`);
      if (!has(final, quiet)) failures.push(`${name}: final missing quiet tag`);
      if (!has(final, gaugeTick0)) failures.push(`${name}: final missing time-bar tick 0 s`);
      if (!has(final, gaugeTickCut)) failures.push(`${name}: final missing 8 s cut tick`);
      if (!has(final, gaugeUnder)) failures.push(`${name}: final missing "under 4 s" rule`);
      if (!has(final, gaugeShort)) failures.push(`${name}: final missing 0.3 s rule`);
      if (!final.aria.includes(ariaWant)) failures.push(`${name}: aria-label does not mention ${ariaWant}`);
      if (!(has(early, 'the next') && has(final, storedText))) failures.push(`${name}: no mechanism change between states`);

      // Geometry.
      if (view.gateFont && final.minFont !== null && final.minFont < 10) failures.push(`${name}: final minFont ${final.minFont}`);
      if (early.overlaps.length) failures.push(`${name}: early overlaps ${JSON.stringify(early.overlaps.slice(0, 3))}`);
      if (final.overlaps.length) failures.push(`${name}: final overlaps ${JSON.stringify(final.overlaps.slice(0, 3))}`);
      if (early.overflow.length) failures.push(`${name}: early overflow ${JSON.stringify(early.overflow.slice(0, 3))}`);
      if (final.overflow.length) failures.push(`${name}: final overflow ${JSON.stringify(final.overflow.slice(0, 3))}`);
      if (final.docW > final.winW + 1) failures.push(`${name}: horizontal scroll doc ${final.docW} > ${final.winW}`);

      // Phone vertical context: the gauge and caption should sit in one reading reach.
      if (view.phone) {
        if (final.svg && final.svg.h > final.winH) failures.push(`${name}: SVG height ${final.svg.h} > viewport ${final.winH}`);
        if (final.caption && final.controls) {
          const gap = final.caption.y - final.svg.bottom;
          if (gap > 120) failures.push(`${name}: caption ${gap}px below SVG`);
        }
      }

      rows.push({
        name, earlyPhase: early.phase, finalPhase: final.phase, minFont: final.minFont,
        earlyHasBar: has(early, gaugeTickCut), finalHasBar: has(final, gaugeTickCut),
        svg: final.svg, captionTop: final.caption?.y, controlsBottom: final.controls?.bottom, docH: final.docH,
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
