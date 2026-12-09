// Voxt-135 (meeting-live-and-final Step 2) two-state animation + phone geometry audit.
// Needs the dev server up (BASE defaults to the lane server on 4323).
//   node .bot/out/voxt135-audit.mjs
//   NEGATIVE=1 node .bot/out/voxt135-audit.mjs   # proves the gate exits nonzero on a failure
//
// Step 2 (0-indexed step 1) now has six phases: 0 empty line, 1-2 partial rewrite, 3 quiet tag,
// 4 commit into STORED (focus on STORED), 5 time bar (own focus). The audit reads phases 1, 3, 4
// and 5 and asserts one new thing per phase: the bar is absent at phase 4 and only appears at 5
// with its own focus frame, so R6 cannot pass by checking only phase 1 and the last phase.
// Covers English/Chinese desktop and Chinese 360/390/430 phones, each by ?step=2 and by
// step 1 -> ArrowRight. Adds absolute y/bottom assertions so the stage and caption fit the 844 px
// viewport and the controls begin on the first screen (EVAL.md:167).
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4323/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt135-audit';
const chapter = `${base}/voxt/ch/meeting-live-and-final/`;
const NEGATIVE = process.env.NEGATIVE === '1';
const STEP_INDEX = 1;
const FINAL_PHASE = 5;
const VIEWPORT_H = 844;
const failures = [];
const rows = [];
const has = (st, s) => (st.texts || []).some((t) => t.includes(s));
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
    await sleep(50);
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
      for (const ph of [1, 3, 4, FINAL_PHASE]) {
        if (!(await waitFor(page, attrPhase, String(ph)))) { failures.push(`${name}: never reached phase ${ph}`); continue; }
        st[ph] = await snap(page, name, `p${ph}`);
      }
      await page.close();

      if ([1, 3, 4, FINAL_PHASE].some((p) => !st[p] || st[p].missing)) { failures.push(`${name}: viz missing`); continue; }
      if (Number(st[FINAL_PHASE].step) !== STEP_INDEX) failures.push(`${name}: step attr not ${STEP_INDEX}`);
      if (Number(st[FINAL_PHASE].finalPhase) !== FINAL_PHASE) failures.push(`${name}: finalPhase ${st[FINAL_PHASE].finalPhase} != ${FINAL_PHASE}`);
      if (!st[FINAL_PHASE].counter?.startsWith('02 /')) failures.push(`${name}: counter "${st[FINAL_PHASE].counter}"`);
      if (st[FINAL_PHASE].lang !== view.lang) failures.push(`${name}: lang ${st[FINAL_PHASE].lang}`);

      const zh = view.lang === 'zh';
      const storedSpan = '00:21–00:25';
      const storedText = 'the next release is Friday';
      const quiet = zh ? '安静 0.75 秒' : 'quiet 0.75 s';
      const tick0 = zh ? '0 秒' : '0 s';
      const tickCut = zh ? '8 秒 · 切' : '8 s · cut';
      const ruleUnder = zh ? '不到 4 秒' : 'line under 4 s';
      const ruleShort = NEGATIVE ? 'bogus-short-pause-rule' : (zh ? '0.3 秒' : '0.3 s');
      const emptyAgain = zh ? '（又空了）' : '(empty again)';
      const ariaWant = zh ? '时间条' : 'time bar';
      const barTop = view.phone ? 250 : 355;
      const storedBelowBar = view.phone ? 246 : 358;

      // Phase 1: rewrite only. No commit, no quiet tag, no time bar.
      if (!has(st[1], 'the next')) failures.push(`${name}: phase 1 missing partial "the next"`);
      if (has(st[1], storedSpan)) failures.push(`${name}: phase 1 already shows the stored timestamp`);
      if (has(st[1], quiet)) failures.push(`${name}: phase 1 already shows the quiet tag`);
      if (has(st[1], tickCut)) failures.push(`${name}: phase 1 already shows the time bar`);

      // Phase 3: quiet tag appears; STILL no commit and no time bar.
      if (!has(st[3], quiet)) failures.push(`${name}: phase 3 missing quiet tag`);
      if (has(st[3], storedSpan)) failures.push(`${name}: phase 3 already committed (stored timestamp present)`);
      if (has(st[3], tickCut)) failures.push(`${name}: phase 3 already shows the time bar`);

      // Phase 4: commit only. Stored line and "(empty again)" in; time bar STILL absent.
      if (!(has(st[4], storedSpan) && has(st[4], storedText))) failures.push(`${name}: phase 4 missing stored line`);
      if (!has(st[4], emptyAgain)) failures.push(`${name}: phase 4 missing "(empty again)"`);
      if (has(st[4], tickCut) || has(st[4], ruleUnder)) failures.push(`${name}: phase 4 shows the time bar too early (not its own turn)`);
      if (!st[4].focus || st[4].focus.y + st[4].focus.h > storedBelowBar + 12) failures.push(`${name}: phase 4 focus ${JSON.stringify(st[4].focus)} not on STORED`);

      // Phase 5 (last): the time bar gets its own turn and its own focus frame.
      if (!(has(st[5], storedSpan) && has(st[5], storedText))) failures.push(`${name}: phase 5 lost the stored line`);
      if (!has(st[5], tick0)) failures.push(`${name}: phase 5 missing time-bar tick 0 s`);
      if (!has(st[5], tickCut)) failures.push(`${name}: phase 5 missing 8 s cut tick`);
      if (!has(st[5], ruleUnder)) failures.push(`${name}: phase 5 missing "under 4 s" rule`);
      if (!has(st[5], ruleShort)) failures.push(`${name}: phase 5 missing the 0.3 s rule`);
      if (!st[5].aria.includes(ariaWant)) failures.push(`${name}: aria-label does not mention ${ariaWant}`);
      if (!st[5].focus || st[5].focus.y < barTop) failures.push(`${name}: phase 5 focus ${JSON.stringify(st[5].focus)} not on the time bar`);
      if (st[4].focus && st[5].focus && st[4].focus.y >= st[5].focus.y) failures.push(`${name}: phase 4 focus did not move off the bar region (${st[4].focus.y} >= ${st[5].focus.y})`);

      // Geometry (all states). Desktop font floor and text bounds.
      for (const ph of [1, 3, 4, 5]) {
        if (view.gateFont && st[ph].minFont !== null && st[ph].minFont < 10) failures.push(`${name}@p${ph}: minFont ${st[ph].minFont}`);
        if (st[ph].overlaps.length) failures.push(`${name}@p${ph}: overlaps ${JSON.stringify(st[ph].overlaps.slice(0, 3))}`);
        if (st[ph].overflow.length) failures.push(`${name}@p${ph}: overflow ${JSON.stringify(st[ph].overflow.slice(0, 3))}`);
      }

      // Phone vertical budget: absolute y/bottom for stage, caption, controls (EVAL.md:167).
      if (view.phone) {
        const f = st[5];
        if (f.svg.bottom > VIEWPORT_H) failures.push(`${name}: SVG bottom ${f.svg.bottom} > ${VIEWPORT_H}`);
        if (f.caption.y > VIEWPORT_H) failures.push(`${name}: caption top ${f.caption.y} > ${VIEWPORT_H}`);
        if (f.caption.bottom > VIEWPORT_H) failures.push(`${name}: caption bottom ${f.caption.bottom} > ${VIEWPORT_H}`);
        if (f.caption.y < f.svg.bottom - 2) failures.push(`${name}: caption top ${f.caption.y} above SVG bottom ${f.svg.bottom}`);
        if (f.controls.y > VIEWPORT_H) failures.push(`${name}: controls top ${f.controls.y} > ${VIEWPORT_H}`);
        if (f.buttons.bottom > VIEWPORT_H) failures.push(`${name}: prev/next buttons bottom ${f.buttons.bottom} > ${VIEWPORT_H}`);
        if (f.docW > f.winW + 1) failures.push(`${name}: horizontal scroll doc ${f.docW} > ${f.winW}`);
      }

      rows.push({
        name, phases: [1, 3, 4, 5].map((p) => st[p].phase).join('/'),
        minFont: st[5].minFont,
        p4hasBar: has(st[4], tickCut), p5hasBar: has(st[5], tickCut),
        focus4y: st[4].focus?.y, focus5y: st[5].focus?.y,
        svgBottom: st[5].svg.bottom, captionTop: st[5].caption.y, captionBottom: st[5].caption.bottom,
        controlsTop: st[5].controls.y, controlsBottom: st[5].controls.bottom, buttonsBottom: st[5].buttons.bottom, docH: st[5].docH,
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
