// Voxt-137 (meeting-live-and-final Step 3): the live lines are only a first draft,
// and the final pass re-reads the same recorded WAV — not a separate original.
// Needs the dev server up (BASE defaults to this lane's server on 4326).
//   node .bot/out/voxt137-audit.mjs              # writes .bot/out/voxt137-audit/report.json
//   NEGATIVE=1 node .bot/out/voxt137-audit.mjs   # writes .bot/out/voxt137-audit-negative/report.json
//
// Matrix: English desktop, Chinese desktop, Chinese 390 px; each by ?step=3 and by
// step 2 -> ArrowRight. Samples the final phase (6) and asserts the clarification
// line on the stage, the live -> final store states, and the ARIA label.
import { mkdirSync, writeFileSync } from 'node:fs';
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

const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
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
  return {
    step: root.getAttribute('data-animation-step'),
    phase: root.getAttribute('data-animation-phase'),
    finalPhase: root.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
    overlaps, overflow,
    aria: svg.getAttribute('aria-label') || '',
    texts: texts.map((el) => el.textContent.trim().replace(/\\s+/g, ' ')),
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
        sameWav: NEGATIVE ? 'bogus-same-wav' : (zh ? '同一段 WAV' : 'same WAV'),
      };
      if (!has(st, T.micLive)) failures.push(`${name}: mic store not live`);
      if (!has(st, T.sysFinal)) failures.push(`${name}: system store not final`);
      if (!has(st, T.draft)) failures.push(`${name}: stage missing the first-draft clarification`);
      if (!has(st, T.sameWav)) failures.push(`${name}: stage missing the same-WAV clarification`);
      const ariaNeed = NEGATIVE ? ['bogus-aria'] : (zh ? ['第一稿', '同一段录下来的 WAV'] : ['first draft', 'same recorded WAV']);
      for (const s of ariaNeed) if (!st.aria.includes(s)) failures.push(`${name}: ARIA missing "${s}"`);
      if (st.minFont !== null && st.minFont < 10) failures.push(`${name}: minFont ${st.minFont}`);
      if (st.overlaps.length) failures.push(`${name}: overlaps ${JSON.stringify(st.overlaps.slice(0, 3))}`);
      if (st.overflow.length) failures.push(`${name}: overflow ${JSON.stringify(st.overflow.slice(0, 3))}`);
      rows.push({ name, phase: st.phase, minFont: st.minFont, draft: has(st, T.draft), sameWav: has(st, T.sameWav),
        aria: st.aria, svgH: st.svg?.h, controlsBottom: st.controls?.bottom, docH: st.docH, finalTexts: st.texts });
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}
writeFileSync(join(out, 'report.json'), JSON.stringify({ failures, rows }, null, 2));
for (const row of rows) console.log('row', JSON.stringify({ ...row, finalTexts: undefined }));
if (failures.length) { console.log(`FAIL ${failures.length}`); for (const f of failures) console.log(' - ' + f); }
else console.log('all clear');
process.exitCode = failures.length ? 1 : 0;
