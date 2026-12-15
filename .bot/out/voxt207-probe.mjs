// Voxt-207 evidence: end-word Step 4, English + Chinese, 360/390/430 phone,
// reached directly and by ArrowRight from Step 3. Each case polls until the
// counter reads 04 / 04, data-animation-step is 3 and the phase is final (5),
// saves an early (phase 0) and a final screenshot, then asserts the four final
// values, no SVG text overflow, no text overlap, no clipped caption, controls
// inside the 844 px first screen and visible SVG text >= 10 CSS px.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';

const base = (process.argv[2] ?? 'http://localhost:4336/learning-sglang').replace(/\/$/, '');
const outDir = '.bot/out/voxt207-evidence';
mkdirSync(outDir, { recursive: true });
const VIEW = 844;
const FINAL = 5;

// Phone Step 4 layout (W=360): values sit at these user-unit positions.
const POS = { stream: [70, 138], retry: [70, 162], setting: [196, 132], batch: [196, 204] };

const META = `(() => {
  const f = document.querySelector('figure.viz');
  const c = document.querySelector('.counter');
  if (!f) return null;
  return { step: +f.dataset.animationStep, phase: +f.dataset.animationPhase, finalPhase: +f.dataset.animationFinalPhase, counter: (c?.textContent ?? '').replace(/\\s+/g, ' ').trim() };
})()`;

const MEASURE = `(() => {
  const f = document.querySelector('figure.viz');
  const svg = f && f.querySelector('svg');
  if (!svg) return null;
  const by = ([x, y]) => { const n = [...svg.querySelectorAll('text')].find((t) => +t.getAttribute('x') === x && +t.getAttribute('y') === y); return n ? n.textContent.trim() : null; };
  const textAt = { streamResult: by([${POS.stream[0]}, ${POS.stream[1]}]), retry: by([${POS.retry[0]}, ${POS.retry[1]}]), setting: by([${POS.setting[0]}, ${POS.setting[1]}]), batchResult: by([${POS.batch[0]}, ${POS.batch[1]}]) };
  const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { top: +r.top.toFixed(2), bottom: +r.bottom.toFixed(2), left: +r.left.toFixed(2), right: +r.right.toFixed(2), height: +r.height.toFixed(2) }; };
  const cap = document.querySelector('.caption'); const capSpan = cap?.querySelector('span');
  const captionClipped = !!(cap && capSpan && capSpan.getBoundingClientRect().height > cap.getBoundingClientRect().height + 1);
  const controlsPast = [...document.querySelectorAll('.controls button, .controls a')].some((el) => { const r = el.getBoundingClientRect(); return r.width && (r.right > document.documentElement.clientWidth + 1 || r.left < -1); });
  const vw = document.documentElement.clientWidth, vh = window.innerHeight;
  const over = [], small = [], rects = [];
  for (const el of svg.querySelectorAll('text')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    if (!el.textContent.trim()) continue;
    const r = el.getBoundingClientRect();
    const s = svg.getBoundingClientRect();
    const by2 = Math.max(s.left - r.left, r.right - s.right, 0);
    if (by2 > 1) over.push({ by: Math.ceil(by2), text: el.textContent.trim().slice(0, 40) });
    const ctm = el.getScreenCTM();
    if (ctm) { const size = parseFloat(cs.fontSize) * Math.hypot(ctm.b, ctm.d); if (size + 0.05 < 10) small.push({ size: +size.toFixed(2), text: el.textContent.trim().slice(0, 30) }); }
    const b = el.getBBox();
    rects.push({ t: el.textContent.trim(), x: b.x, y: b.y, w: b.width, h: b.height });
  }
  const overlaps = [];
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i], b = rects[j];
    if (['loops', '循环'].includes(a.t) || ['loops', '循环'].includes(b.t)) continue;
    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (ox > 0.5 && oy > 0.5) overlaps.push({ a: a.t, b: b.t, ox: +ox.toFixed(2), oy: +oy.toFixed(2) });
  }
  return { textAt, vw, vh, caption: rect(cap), controls: rect(document.querySelector('.controls')), canvas: rect(document.querySelector('.canvas')), captionClipped, controlsPast, over, small, overlaps };
})()`;

const browser = await launch({ port: 9341 });
let fails = 0;
const cases = [];
const waitState = async (page, wantPhase) => {
  for (let i = 0; i < 220; i++) {
    const m = await page.evaluate(META);
    if (m) {
      const nums = (m.counter.match(/\d+/g) || []).map(Number);
      if (m.step === 3 && m.phase === wantPhase && nums.length === 2 && nums[0] === 4 && nums[1] === 4) return m;
    }
    await sleep(60);
  }
  return null;
};

for (const w of [360, 390, 430]) {
  for (const lang of ['en', 'zh']) {
    for (const entry of ['direct', 'prev']) {
      const id = `${w}-${lang}-${entry}`;
      const page = await browser.tab({ width: w, height: VIEW, mobile: true });
      await page.goto(`${base}/voxt/ch/end-word/?step=${entry === 'direct' ? 4 : 3}`);
      await page.evaluate(`localStorage.setItem('lang','${lang}')`);
      await page.goto(`${base}/voxt/ch/end-word/?step=${entry === 'direct' ? 4 : 3}`);
      if (entry === 'prev') {
        for (let i = 0; i < 200; i++) { const m = await page.evaluate(META); if (m && m.step === 2) break; await sleep(60); }
        await page.press('ArrowRight');
      }
      const early = await waitState(page, 0);
      const earlyVals = early ? (await page.evaluate(MEASURE)) : null;
      if (early) writeFileSync(`${outDir}/s4-${id}-early.png`, await page.screenshot());
      const final = await waitState(page, FINAL);
      const m = final ? await page.evaluate(MEASURE) : null;
      if (final) writeFileSync(`${outDir}/s4-${id}-final.png`, await page.screenshot());

      const problems = [];
      const want = { streamResult: 'hello world', retry: 'hello world', setting: lang === 'zh' ? '不显示：没有实时文字' : 'hidden: no live text', batchResult: 'hello world, over.' };
      if (!early) problems.push('no phase-0 state');
      if (!final) problems.push('no final state (04 / 04, step 3, phase 5)');
      if (earlyVals) for (const k of Object.keys(want)) if (earlyVals.textAt[k] !== '—') problems.push(`early ${k}=${JSON.stringify(earlyVals.textAt[k])}, not "—"`);
      if (m) {
        for (const k of Object.keys(want)) if (m.textAt[k] !== want[k]) problems.push(`final ${k}=${JSON.stringify(m.textAt[k])}, not ${JSON.stringify(want[k])}`);
        if (m.over.length) problems.push(`svg text past edge x${m.over.length}: ${JSON.stringify(m.over[0])}`);
        if (m.small.length) problems.push(`svg font < 10 x${m.small.length}: ${JSON.stringify(m.small[0])}`);
        if (m.overlaps.length) problems.push(`text overlap x${m.overlaps.length}: ${JSON.stringify(m.overlaps[0])}`);
        if (m.captionClipped) problems.push('caption clipped by its box');
        if (m.controlsPast) problems.push('controls run past the edge');
        if ((m.caption?.top ?? 0) > VIEW) problems.push(`caption top ${m.caption.top} > ${VIEW}`);
        if ((m.controls?.bottom ?? 0) > VIEW) problems.push(`controls bottom ${m.controls.bottom} > ${VIEW}`);
      }
      if (problems.length) fails++;
      cases.push({ id, lang, entry, width: w, finalPhase: final?.phase ?? null, counter: final?.counter ?? null, textAt: m?.textAt ?? null, captionTop: m?.caption?.top ?? null, controlsBottom: m?.controls?.bottom ?? null, fontMin: m?.small?.[0]?.size ?? null, stageH: m?.canvas?.height ?? null, problems });
      console.log(`${problems.length ? 'FAIL' : 'ok  '} ${id}  counter=${final?.counter ?? '?'} phase=${final?.phase ?? '?'}  capTop=${m?.caption?.top}  ctlBottom=${m?.controls?.bottom}  ${problems.length ? problems.join(' · ') : ''}`);
      await page.close();
    }
  }
}
writeFileSync(`${outDir}/probe.json`, JSON.stringify(cases, null, 2));
await browser.close();
console.log(fails === 0 ? '\nRESULT: 12/12 inside the first screen, four final values, no overflow / overlap / clipping, fonts >= 10' : `\nRESULT: ${fails} failing case(s)`);
process.exit(fails === 0 ? 0 : 1);
