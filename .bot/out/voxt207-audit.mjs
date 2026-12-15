// End-word regression audit (Voxt-207 follow-up). Every step, English + Chinese,
// 1440 desktop and 390 phone (plus Step 4 at 360 and 430), sampled only after
// the animation reaches its final phase (counter and data-animation-phase are
// polled). Flags SVG text past the stage edge, text overlap, font below 10 CSS
// px, a clipped caption and controls past the edge; for phone Step 4 it also
// asserts the four final values and that the figure, caption and controls sit
// inside the 844 px first screen. Saves Step 4 finals for a visual read.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';

const base = (process.argv[2] ?? 'http://localhost:4336/learning-sglang').replace(/\/$/, '');
const outDir = '.bot/out/voxt207-evidence';
mkdirSync(outDir, { recursive: true });
const VIEW = 844;
const NEGATIVE = process.env.NEGATIVE === '1'; // negative control: force a wrong target so nothing settles
const POS = { stream: [70, 138], retry: [70, 162], setting: [196, 132], batch: [196, 204] };

const META = `(() => {
  const f = document.querySelector('figure.viz');
  const c = document.querySelector('.counter');
  if (!f) return null;
  return { step: +f.dataset.animationStep, phase: +f.dataset.animationPhase, finalPhase: +f.dataset.animationFinalPhase, counter: (c?.textContent ?? '').replace(/\\s+/g, ' ').trim() };
})()`;

const MEASURE = (mobile) => `(() => {
  const f = document.querySelector('figure.viz');
  const svg = f && f.querySelector('svg');
  if (!svg) return null;
  const rect = (el) => { if (!el) return null; const r = el.getBoundingClientRect(); return { top: +r.top.toFixed(2), bottom: +r.bottom.toFixed(2), left: +r.left.toFixed(2), right: +r.right.toFixed(2), height: +r.height.toFixed(2) }; };
  const cap = document.querySelector('.caption'); const capSpan = cap?.querySelector('span');
  const captionClipped = !!(cap && capSpan && capSpan.getBoundingClientRect().height > cap.getBoundingClientRect().height + 1);
  const controlsPast = [...document.querySelectorAll('.controls button, .controls a')].some((el) => { const r = el.getBoundingClientRect(); return r.width && (r.right > document.documentElement.clientWidth + 1 || r.left < -1); });
  const over = [], small = [], rects = [];
  for (const el of svg.querySelectorAll('text')) {
    const cs = getComputedStyle(el);
    if (cs.display === 'none' || cs.visibility === 'hidden' || Number(cs.opacity) === 0) continue;
    if (!el.textContent.trim()) continue;
    const r = el.getBoundingClientRect();
    const s = svg.getBoundingClientRect();
    const by = Math.max(s.left - r.left, r.right - s.right, 0);
    if (by > 1) over.push({ by: Math.ceil(by), text: el.textContent.trim().slice(0, 40) });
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
  let textAt = null;
  if (${mobile}) {
    const byPos = ([x, y]) => { const n = [...svg.querySelectorAll('text')].find((t) => +t.getAttribute('x') === x && +t.getAttribute('y') === y); return n ? n.textContent.trim() : null; };
    textAt = { streamResult: byPos([${POS.stream[0]}, ${POS.stream[1]}]), retry: byPos([${POS.retry[0]}, ${POS.retry[1]}]), setting: byPos([${POS.setting[0]}, ${POS.setting[1]}]), batchResult: byPos([${POS.batch[0]}, ${POS.batch[1]}]) };
  }
  return { textAt, vw: document.documentElement.clientWidth, vh: window.innerHeight, caption: rect(cap), controls: rect(document.querySelector('.controls')), canvas: rect(document.querySelector('.canvas')), captionClipped, controlsPast, over, small, overlaps };
})()`;

const browser = await launch({ port: 9342 });
const failures = [];
const cases = [];
const run = async ({ w, h, mobile, lang, step, shot }) => {
  const id = `${w}x${h}-${lang}-s${step}`;
  const page = await browser.tab({ width: w, height: h, mobile });
  const url = `${base}/voxt/ch/end-word/?step=${step}`;
  await page.goto(url);
  await page.evaluate(`localStorage.setItem('lang','${lang}')`);
  await page.goto(url);
  let meta = null;
  let settled = false;
  const wantStep = NEGATIVE ? 99 : step - 1;
  for (let i = 0; i < 160; i++) {
    meta = await page.evaluate(META);
    const c = (meta?.counter.match(/\d+/g) || []).map(Number);
    if (meta && meta.step === wantStep && meta.phase === meta.finalPhase && c.length === 2 && c[0] === step && c[1] === 4) { settled = true; break; }
    await sleep(60);
  }
  const m = await page.evaluate(MEASURE(mobile));
  if (shot) writeFileSync(`${outDir}/${shot}.png`, await page.screenshot());
  const problems = [];
  if (!settled) problems.push(`not settled: want step ${wantStep} at final phase and counter ${step} / 4, got step ${meta?.step} phase ${meta?.phase} (final ${meta?.finalPhase}) counter ${JSON.stringify(meta?.counter)}`);
  if (!m) problems.push('no stage');
  if (m) {
    if (m.over.length) problems.push(`svg text past edge x${m.over.length}: ${JSON.stringify(m.over[0])}`);
    if (m.small.length) problems.push(`svg font < 10 x${m.small.length}: ${JSON.stringify(m.small[0])}`);
    if (m.overlaps.length) problems.push(`text overlap x${m.overlaps.length}: ${JSON.stringify(m.overlaps[0])}`);
    if (m.captionClipped) problems.push('caption clipped by its box');
    if (m.controlsPast) problems.push('controls run past the edge');
    if (mobile && step === 4) {
      const want = { streamResult: 'hello world', retry: 'hello world', setting: lang === 'zh' ? '不显示：没有实时文字' : 'hidden: no live text', batchResult: 'hello world, over.' };
      for (const k of Object.keys(want)) if (m.textAt[k] !== want[k]) problems.push(`final ${k}=${JSON.stringify(m.textAt[k])}, not ${JSON.stringify(want[k])}`);
      if ((m.caption?.top ?? 0) > VIEW) problems.push(`caption top ${m.caption.top} > ${VIEW}`);
      if ((m.controls?.bottom ?? 0) > VIEW) problems.push(`controls bottom ${m.controls.bottom} > ${VIEW}`);
    }
  }
  if (problems.length) failures.push({ id, problems });
  cases.push({ id, step, lang, width: w, mobile, settled, phase: meta?.phase ?? null, captionTop: m?.caption?.top ?? null, controlsBottom: m?.controls?.bottom ?? null, stageH: m?.canvas?.height ?? null, fontMin: m?.small?.[0]?.size ?? null, problems });
  console.log(`${problems.length ? 'FAIL' : 'ok  '} ${id}  settled=${settled} phase=${meta?.phase ?? '?'}  ctlBottom=${m?.controls?.bottom}  ${problems.length ? problems.join(' · ') : ''}`);
  await page.close();
};

for (const lang of ['en', 'zh']) {
  for (let step = 1; step <= 4; step++) {
    await run({ w: 1440, h: 900, mobile: false, lang, step, shot: step === 4 ? `s4-${lang}-1440-final` : null });
    await run({ w: 390, h: 844, mobile: true, lang, step });
  }
  for (const w of [360, 430]) await run({ w, h: 844, mobile: true, lang, step: 4, shot: w === 430 ? `s4-${lang}-430-final` : null });
}
writeFileSync(`${outDir}/audit.json`, JSON.stringify(cases, null, 2));
writeFileSync(`${outDir}/audit-failures.json`, JSON.stringify(failures, null, 2));
await browser.close();
console.log(failures.length ? `\nRESULT: ${failures.length} failing case(s)` : '\nRESULT: all checks pass');
process.exit(failures.length ? 1 : 0);
