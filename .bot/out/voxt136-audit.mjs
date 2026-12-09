// Voxt-136 (meeting-live-and-final Step 3) phase/object audit + animation matrix.
// Needs the dev server up (BASE defaults to the lane server on 4323).
//   node .bot/out/voxt136-audit.mjs              # writes .bot/out/voxt136-audit/report.json
//   NEGATIVE=1 node .bot/out/voxt136-audit.mjs   # writes .bot/out/voxt136-audit-negative/report.json
//
// Step 3 is a constructed case: the mic track's re-read fails first. Seven phases:
//   0 meeting ended, both stores live; 1 mic chunks; 2 mic fails (chunk 2 x, never ran, error kept);
//   3 the pass continues to system (its chunks appear); 4 system collected "done"; 5 write-back
//   swaps only system's store (mic stays live); 6 summary + progress.
// Matrix: English desktop, Chinese desktop, Chinese 390 px; each by ?step=3 and by step 2 ->
// ArrowRight. Records the error, continuation and final-store DOM states and asserts them.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const NEGATIVE = process.env.NEGATIVE === '1';
const base = (process.env.BASE || 'http://localhost:4323/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || (NEGATIVE ? '.bot/out/voxt136-audit-negative' : '.bot/out/voxt136-audit');
const chapter = `${base}/voxt/ch/meeting-live-and-final/`;
const STEP_INDEX = 2;
const FINAL_PHASE = 6;
const SAMPLES = [0, 1, 2, 3, 4, 5, 6];
const failures = [];
const rows = [];
const has = (st, s) => (st.texts || []).some((t) => t.includes(s));
const count = (st, s) => (st.texts || []).filter((t) => t === s).length;
mkdirSync(out, { recursive: true });

const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false, gateFont: true },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false, gateFont: true },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true, gateFont: false },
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
    focus: foc ? { x: Number(foc.getAttribute('x')), y: Number(foc.getAttribute('y')) } : null,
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
      const st = {};
      for (const ph of SAMPLES) {
        if (!(await waitFor(page, attrPhase, String(ph)))) { failures.push(`${name}: never reached phase ${ph}`); continue; }
        st[ph] = await page.evaluate(readState);
        writeFileSync(join(out, `${name}-p${ph}.png`), await page.screenshot());
      }
      await page.close();
      if (SAMPLES.some((p) => !st[p] || st[p].missing)) { failures.push(`${name}: viz missing`); continue; }
      const last = st[FINAL_PHASE];
      if (Number(last.finalPhase) !== FINAL_PHASE) failures.push(`${name}: finalPhase ${last.finalPhase}`);
      if (!last.counter?.startsWith('03 /')) failures.push(`${name}: counter "${last.counter}"`);
      const zh = view.lang === 'zh';
      const T = {
        micLive: zh ? '麦克风存档：直播行' : 'mic store: live lines',
        sysLive: zh ? '系统存档：直播行' : 'system store: live lines',
        sysFinal: NEGATIVE ? 'bogus-system-store' : (zh ? '系统存档：终稿 ✓ 已换' : 'system store: final ✓ swapped'),
        chunk1: zh ? '第 1 块' : 'chunk 1',
        chunk2x: zh ? '第 2 块 ✗' : 'chunk 2 ✗',
        never: zh ? '不再跑' : 'never ran',
        err: zh ? '错误记下 · 这条停下' : 'error kept · this track stops',
        done: zh ? '认完 ✓ 收进 done' : 'done ✓ collected',
        constructed: zh ? '构造例' : 'constructed case',
        micFailed: zh ? '麦克风先失败' : 'mic failed first',
        ranSys: zh ? '照样跑系统音轨' : 'still ran system',
        onlySys: zh ? '只写了系统音轨的行' : "only system's lines were written",
        micKeeps: zh ? '麦克风保留直播行' : 'mic keeps its live lines',
        formula: zh ? '进度 = (i + p) ÷ 2' : 'progress = (i + p) ÷ 2',
      };
      // phase 0: meeting ended, both stores live, no chunks/error yet
      if (!has(st[0], T.constructed)) failures.push(`${name}: phase 0 missing constructed-case label`);
      if (!(has(st[0], T.micLive) && has(st[0], T.sysLive))) failures.push(`${name}: phase 0 stores not both live`);
      if (has(st[0], T.chunk1)) failures.push(`${name}: phase 0 already shows chunks`);
      // phase 1: mic chunks only
      if (count(st[1], T.chunk1) !== 1) failures.push(`${name}: phase 1 chunk1 count ${count(st[1], T.chunk1)} != 1`);
      if (has(st[1], T.chunk2x)) failures.push(`${name}: phase 1 already failed`);
      // phase 2: mic error (error state)
      if (!has(st[2], T.chunk2x) || !has(st[2], T.never) || !has(st[2], T.err)) failures.push(`${name}: phase 2 missing mic error state`);
      if (!has(st[2], T.micLive)) failures.push(`${name}: phase 2 mic store not live`);
      // phase 3: continuation — system chunks appear, mic still errored, no write-back yet
      if (count(st[3], T.chunk1) !== 2) failures.push(`${name}: phase 3 chunk1 count ${count(st[3], T.chunk1)} != 2 (system did not run)`);
      if (!has(st[3], T.sysLive)) failures.push(`${name}: phase 3 system store already left live`);
      // phase 4: system collected, stores still live
      if (!has(st[4], T.done)) failures.push(`${name}: phase 4 missing done-collected`);
      if (!(has(st[4], T.micLive) && has(st[4], T.sysLive))) failures.push(`${name}: phase 4 wrote back too early`);
      // phase 5: only system's store swaps
      if (!has(st[5], T.sysFinal)) failures.push(`${name}: phase 5 missing system final store`);
      if (!has(st[5], T.micLive)) failures.push(`${name}: phase 5 mic store did not stay live`);
      if (has(st[5], T.sysLive)) failures.push(`${name}: phase 5 system store still live`);
      // phase 6: summary + formula
      if (!has(st[6], T.micFailed) || !has(st[6], T.ranSys)) failures.push(`${name}: phase 6 missing fail/continue line`);
      if (!has(st[6], T.onlySys) || !has(st[6], T.micKeeps)) failures.push(`${name}: phase 6 missing only-system / mic-keeps line`);
      if (!has(st[6], T.formula)) failures.push(`${name}: phase 6 missing formula`);

      for (const ph of SAMPLES) {
        if (view.gateFont && st[ph].minFont !== null && st[ph].minFont < 10) failures.push(`${name}@p${ph}: minFont ${st[ph].minFont}`);
        if (st[ph].overlaps.length) failures.push(`${name}@p${ph}: overlaps ${JSON.stringify(st[ph].overlaps.slice(0, 3))}`);
        if (st[ph].overflow.length) failures.push(`${name}@p${ph}: overflow ${JSON.stringify(st[ph].overflow.slice(0, 3))}`);
      }
      rows.push({ name, phases: SAMPLES.map((p) => st[p].phase).join('/'), minFont: last.minFont,
        p2err: has(st[2], T.chunk2x), p3continue: count(st[3], T.chunk1), p5sysFinal: has(st[5], T.sysFinal), p5micLive: has(st[5], T.micLive),
        focus2y: st[2].focus?.y, focus3y: st[3].focus?.y, focus5y: st[5].focus?.y,
        errorState: st[2].texts, continueState: st[3].texts, storeState: st[5].texts });
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}
writeFileSync(join(out, 'report.json'), JSON.stringify({ failures, rows }, null, 2));
for (const row of rows) console.log('row', JSON.stringify(row));
if (failures.length) { console.log(`FAIL ${failures.length}`); for (const f of failures) console.log(' - ' + f); }
else console.log('all clear');
process.exitCode = failures.length ? 1 : 0;
