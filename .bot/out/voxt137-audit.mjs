// Voxt-137 (meeting-live-and-final Step 3): the live lines are only a first draft,
// and the final pass re-reads the saved WAV; the phone summary must stay in the
// first reading context. Needs the dev server up (BASE defaults to 4326).
//   node .bot/out/voxt137-audit.mjs              # writes .bot/out/voxt137-audit/report.json
//   NEGATIVE=1 node .bot/out/voxt137-audit.mjs   # writes .bot/out/voxt137-audit-negative/report.json
//
// Matrix: English desktop, Chinese desktop, Chinese 360/390/430 px; each by ?step=3
// and by step 2 -> ArrowRight. Asserts the stage summary (four bullets + formula),
// the live -> final stores, ARIA, the phase-6 focus frame containing every summary
// line and the formula, phone vertical geometry (SVG/caption/controls <= viewport),
// and the deep formula's i definition (zero-based track-order index).
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const NEGATIVE = process.env.NEGATIVE === '1';
const base = (process.env.BASE || 'http://localhost:4326/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || (NEGATIVE ? '.bot/out/voxt137-audit-negative' : '.bot/out/voxt137-audit');
const chapter = `${base}/voxt/ch/meeting-live-and-final/`;
const STEP_INDEX = 2;
const FINAL_PHASE = 6;
const failures = [];
const rows = [];
const has = (st, s) => (st.texts || []).some((t) => t.includes(s));
mkdirSync(out, { recursive: true });

const enDeep = readFileSync('src/deep/voxt-meeting-live-and-final.en.md', 'utf8');
const zhDeep = readFileSync('src/deep/voxt-meeting-live-and-final.zh.md', 'utf8');
const formulaLine = (s) => s.split('\n').find((l) => l.includes('\\frac{i + p}')) || '';
const enF = formulaLine(enDeep);
const zhF = formulaLine(zhDeep);
if (!/track-order index \(mic 0, system 1\)/.test(enF)) failures.push('deep EN formula: i is not the track-order index (mic 0, system 1)');
if (/tracks already done/.test(enF)) failures.push('deep EN formula still says "tracks already done"');
if (!/音轨顺序下标（麦克风 0、系统 1）/.test(zhF)) failures.push('deep ZH formula: i is not the track-order index (麦克风 0、系统 1)');
if (/已认完的音轨/.test(zhF)) failures.push('deep ZH formula still says 已认完的音轨');
if (!/Four summary lines/.test(enDeep) || /Two lines: mic failed first/.test(enDeep)) failures.push('deep EN stage summary is not the four-line description');
if (!/四行小结/.test(zhDeep) || /两行说明：麦克风先失败/.test(zhDeep)) failures.push('deep ZH stage summary is not the four-line description');

const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false },
  { name: 'zh-360', lang: 'zh', width: 360, height: 844, mobile: true },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
  { name: 'zh-430', lang: 'zh', width: 430, height: 844, mobile: true },
];

const readState = `(() => {
  const r = (el) => { if (!el) return null; const b = el.getBoundingClientRect(); return { x: Math.round(b.x), top: Math.round(b.top), w: Math.round(b.width), h: Math.round(b.height), bottom: Math.round(b.bottom) }; };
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
  const foc = document.querySelector('.motion-focus');
  const focus = foc ? { x: +foc.getAttribute('x'), y: +foc.getAttribute('y'), w: +foc.getAttribute('width'), h: +foc.getAttribute('height') } : null;
  const roles = [...svg.querySelectorAll('[data-role]')].map((el) => {
    const b = el.getBBox();
    return { role: el.getAttribute('data-role'), x: b.x, y: b.y, w: b.width, h: b.height, text: el.textContent.trim().slice(0, 60) };
  });
  return {
    step: root.getAttribute('data-animation-step'),
    phase: root.getAttribute('data-animation-phase'),
    finalPhase: root.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
    overlaps, overflow, focus, roles,
    aria: svg.getAttribute('aria-label') || '',
    texts: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
    firstScreenTexts: boxes.filter(({ rect }) => rect.top < window.innerHeight).map(({ el }) => el.textContent.trim().replace(/\\s+/g, ' ').slice(0, 28)),
    svg: r(svg), caption: r(document.querySelector('.caption')), controls: r(document.querySelector('.controls')),
    winW: window.innerWidth, winH: window.innerHeight, docW: Math.round(document.documentElement.scrollWidth), docH: Math.round(document.documentElement.scrollHeight),
  };
})()`;

const attrStep = `(() => document.querySelector('.viz')?.getAttribute('data-animation-step'))()`;
const attrPhase = `(() => document.querySelector('.viz')?.getAttribute('data-animation-phase'))()`;
const waitFor = async (page, expr, want, timeout = 16000) => {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) { if (String(await page.evaluate(expr)) === String(want)) return true; await sleep(45); }
  return false;
};
const openStep = async (page, view, entry) => {
  await page.goto(chapter);
  await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
  if (entry === 'direct') await page.goto(`${chapter}?step=3`);
  else { await page.goto(`${chapter}?step=2`); await sleep(1200); await page.press('ArrowRight'); }
};

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
try {
  for (const view of views) {
    for (const entry of ['direct', 'previous']) {
      const name = `step3-${view.name}-${entry}`;
      const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
      await openStep(page, view, entry);
      if (!(await waitFor(page, attrStep, String(STEP_INDEX)))) failures.push(`${name}: not hydrated to step index ${STEP_INDEX}`);
      if (!(await waitFor(page, attrPhase, String(FINAL_PHASE)))) failures.push(`${name}: never reached phase ${FINAL_PHASE}`);
      const st = await page.evaluate(readState);
      writeFileSync(join(out, `${name}-p${FINAL_PHASE}.png`), await page.screenshot());
      await page.close();
      if (st.missing) { failures.push(`${name}: viz missing`); continue; }
      const zh = view.lang === 'zh';
      const T = {
        sysFinal: zh ? '系统存档：终稿 ✓ 已换' : 'system store: final ✓ swapped',
        micLive: zh ? '麦克风存档：直播行' : 'mic store: live lines',
        draft: NEGATIVE ? 'bogus-draft-clarification' : (zh ? '第一稿' : 'first draft'),
        sameWav: NEGATIVE ? 'bogus-saved-wav' : (zh ? '存下的 WAV' : 'saved WAV'),
      };
      if (!has(st, T.micLive)) failures.push(`${name}: mic store not live`);
      if (!has(st, T.sysFinal)) failures.push(`${name}: system store not final`);
      if (!has(st, T.draft)) failures.push(`${name}: stage missing the first-draft line`);
      if (!has(st, T.sameWav)) failures.push(`${name}: stage missing the saved-WAV line`);
      const ariaNeed = NEGATIVE ? ['bogus-aria'] : (zh ? ['第一稿', '存下来的 WAV'] : ['first draft', 'saved WAV']);
      for (const s of ariaNeed) if (!st.aria.includes(s)) failures.push(`${name}: ARIA missing "${s}"`);
      if (st.aria.includes('Step 5') || st.aria.includes('第 5 步')) failures.push(`${name}: ARIA still cites Step 5 in phase 6`);
      if (st.texts.some((t) => /Step 5|第 5 步/.test(t))) failures.push(`${name}: stage summary still cites Step 5`);

      const sum = (st.texts || []).join(' | ');
      const need = zh
        ? ['麦克风先失败', '第一稿', '存下的 WAV', '写回', '读完', '顺序', '读取进度']
        : ['mic failed first', 'first draft', 'saved WAV', 'write-back', 'after all reads', 'order', 'read progress'];
      for (const s of need) if (!sum.includes(s)) failures.push(`${name}: summary missing "${s}"`);
      const exact = zh ? ['麦克风 0', '系统 1'] : ['mic 0', 'system 1'];
      for (const s of exact) if (!sum.includes(s)) failures.push(`${name}: summary missing exact label "${s}"`);
      if (/\bsys\b/.test(sum) || sum.includes('话筒') || /系\d/.test(sum)) failures.push(`${name}: summary uses abbreviated track names`);
      if (!/i\s*=/.test(sum)) failures.push(`${name}: summary missing the i definition`);

      if (!st.focus) failures.push(`${name}: no phase-6 focus frame`);
      else {
        const summary = (st.roles || []).filter((r) => r.role === 'summary' || r.role === 'summary-formula');
        const wantSummary = view.mobile ? 5 : 4;
        if (summary.filter((r) => r.role === 'summary').length !== wantSummary) failures.push(`${name}: expected ${wantSummary} summary lines, got ${summary.filter((r) => r.role === 'summary').length}`);
        if (summary.filter((r) => r.role === 'summary-formula').length !== 1) failures.push(`${name}: missing the summary formula role`);
        for (const r of summary) {
          const inside = r.x >= st.focus.x - 0.5 && r.y >= st.focus.y - 0.5 && r.x + r.w <= st.focus.x + st.focus.w + 0.5 && r.y + r.h <= st.focus.y + st.focus.h + 0.5;
          if (!inside) failures.push(`${name}: ${r.role} "${r.text.slice(0, 30)}" outside focus ${JSON.stringify(st.focus)} bbox ${JSON.stringify({ x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.w), h: Math.round(r.h) })}`);
        }
      }

      if (st.minFont !== null && st.minFont < 10) failures.push(`${name}: minFont ${st.minFont}`);
      if (st.overlaps.length) failures.push(`${name}: overlaps ${JSON.stringify(st.overlaps.slice(0, 3))}`);
      if (st.overflow.length) failures.push(`${name}: overflow ${JSON.stringify(st.overflow.slice(0, 3))}`);
      if (view.mobile) {
        if (st.controls && st.controls.bottom > st.winH) failures.push(`${name}: controls bottom ${st.controls.bottom} > viewport ${st.winH}`);
        if (st.caption && st.caption.bottom > st.winH) failures.push(`${name}: caption bottom ${st.caption.bottom} > viewport ${st.winH}`);
        if (st.svg && st.svg.bottom > st.winH) failures.push(`${name}: SVG bottom ${st.svg.bottom} > viewport ${st.winH}`);
        if (st.docW > st.winW + 1) failures.push(`${name}: horizontal scroll ${st.docW} > ${st.winW}`);
      }
      rows.push({
        name, phase: st.phase, minFont: st.minFont, draft: has(st, T.draft), sameWav: has(st, T.sameWav),
        focus: st.focus, roles: st.focus ? (st.roles || []).length : 0,
        svgTop: st.svg?.top, svgH: st.svg?.h, svgBottom: st.svg?.bottom,
        captionTop: st.caption?.top, captionBottom: st.caption?.bottom,
        controlsTop: st.controls?.top, controlsBottom: st.controls?.bottom,
        docH: st.docH, docW: st.docW, winH: st.winH,
        firstScreenTexts: st.firstScreenTexts, aria: st.aria, finalTexts: st.texts,
      });
    }
  }
  // Phone substitute for the desktop pill and pipeline: the focus frame must
  // follow the active track row and its changed text through phases 1-5, with
  // the same order (mic first, then system, then write-back).
  const countText = (st, s) => (st.texts || []).filter((t) => t === s).length;
  const page = await browser.tab({ width: 390, height: 844, mobile: true });
  await openStep(page, { lang: 'zh' }, 'direct');
  if (!(await waitFor(page, attrStep, String(STEP_INDEX)))) failures.push('phone-order: not hydrated to step 3');
  const phonePhases = {};
  for (let ph = 0; ph <= FINAL_PHASE; ph++) {
    if (!(await waitFor(page, attrPhase, String(ph)))) failures.push(`phone-order: never reached phase ${ph}`);
    phonePhases[ph] = await page.evaluate(readState);
  }
  await page.close();
  const insideFocus = (st, role) => {
    const rs = (st.roles || []).filter((r) => r.role === role);
    if (!rs.length) return false;
    return rs.every((r) => st.focus && r.x >= st.focus.x - 0.5 && r.y >= st.focus.y - 0.5 && r.x + r.w <= st.focus.x + st.focus.w + 0.5 && r.y + r.h <= st.focus.y + st.focus.h + 0.5);
  };
  const stepRole = { 1: 'mic-row', 2: 'mic-error', 3: 'system-row', 4: 'system-done', 5: 'system-store' };
  for (const [ph, role] of Object.entries(stepRole)) {
    const st = phonePhases[ph];
    if (!st || st.missing) { failures.push(`phone-order: phase ${ph} missing`); continue; }
    if (!insideFocus(st, role)) failures.push(`phone-order: phase ${ph} focus does not contain ${role} ${JSON.stringify(st.focus)}`);
  }
  if (has(phonePhases[0], '第 1 块')) failures.push('phone-order: phase 0 already shows chunks');
  if (!has(phonePhases[1], '第 1 块')) failures.push('phone-order: phase 1 missing the mic chunks');
  if (!has(phonePhases[2], '错误记下')) failures.push('phone-order: phase 2 missing the mic error');
  if (countText(phonePhases[3], '第 1 块') !== 2) failures.push(`phone-order: phase 3 does not show both tracks' first chunk (${countText(phonePhases[3], '第 1 块')})`);
} finally {
  clearInterval(keepAlive);
  await browser.close();
}
writeFileSync(join(out, 'report.json'), JSON.stringify({ failures, rows }, null, 2));
for (const row of rows) console.log('row', JSON.stringify({ ...row, finalTexts: undefined, aria: undefined, firstScreenTexts: undefined }));
if (failures.length) { console.log(`FAIL ${failures.length}`); for (const f of failures) console.log(' - ' + f); }
else console.log('all clear');
process.exitCode = failures.length ? 1 : 0;
