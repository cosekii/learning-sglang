// Voxt 10 (file-transcription) mechanism-animation audit for every animated step.
// Each step must change a persistent object across its phases (width, position,
// stroke colour, or a same-slot value), not only reveal new lines. It also saves
// one PNG per sampled phase for the English desktop direct entry, but only after
// asserting data-animation-step and data-animation-phase match the target phase.
//
// Step 6 additionally checks the visible SVG candidate/best rectangles and the RMS
// readouts across several samples inside each phase, and runs two negative controls
// (a direct jump and hidden rendering) that must fail the same check.
//
// Usage: start the dev server, then
//   BASE=http://localhost:4323/learning-sglang node .bot/out/voxt10-mechanism-audit.mjs
// Env: BASE, OUT (.bot/out/voxt10-mechanism-audit)
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt10-mechanism-audit';
mkdirSync(out, { recursive: true });

const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];
// The zoom-panel time axis per view: 6.0–7.0 s maps onto x0..x0+span.
const axisByView = {
  'en-desktop': { x0: 40, span: 640 },
  'zh-desktop': { x0: 40, span: 640 },
  'zh-390': { x0: 20, span: 260 },
};

// 1-based step number, max phase, the changing counter regex (or null for a purely
// geometric mechanism), and the pass check over aggregated per-phase sets.
const ALL_STEPS = [
  { n: 1, maxPhase: 2, re: null, check: (s) => new Set(s.hlY).size >= 2 }, // accent outline moves down the file route
  { n: 2, maxPhase: 3, re: null, check: (s) => new Set(s.barW).size >= 2 }, // decode bar fills
  { n: 3, maxPhase: 5, re: /bytes, all sent|B sent|字节已送|字节，全部送完/, check: (s) => new Set(s.fillW).size >= 3 && new Set(s.counters).size >= 3 }, // send bar grows + counter
  { n: 4, clock: true }, // cue 1's right edge grows with the quiet and locks at 3.35 s
  { n: 5, maxPhase: 3, step5: true }, // cue 2 left edge extends; its right end appears only when reached
  { n: 6, maxPhase: 5, scan: true }, // five held candidate windows, best updates, tie and endpoint
  { n: 7, maxPhase: 4, re: /of 2 cues answered|已识别 \d+ \/ 2 句|已识别 \d+ \/ 2/, check: (s) => new Set(s.counters).size >= 3 && new Set(s.modelStrokes).size >= 2 }, // answered count + stroke
  { n: 8, maxPhase: 4, re: /preview: (SRT|TXT)|预览 (SRT|TXT)/, check: (s) => new Set(s.counters).size >= 4 }, // preview status advances
  { n: 9, maxPhase: 2, re: /output: (none|written once|a partial file is possible)|输出：(没有|写一次|可能留下半个文件)/, check: (s) => new Set(s.counters).size >= 3 }, // output chip
  { n: 10, maxPhase: 2, re: /writes: no history|writes: 1 log line|写下：没有历史|写下：1 行日志/, check: (s) => new Set(s.counters).size >= 3 }, // writes chip
  { n: 11, maxPhase: 3, re: null, check: (s) => new Set(s.hlX).size >= 2 }, // selector switches: one provider gets the single arrow, the other is not selected
];
const steps = process.env.STEPS ? ALL_STEPS.filter((s) => process.env.STEPS.split(',').includes(String(s.n))) : ALL_STEPS;

const readState = `(() => {
  const svg = document.querySelector('.viz svg');
  if (!svg) return { missing: true };
  const root = document.querySelector('.viz');
  const opacity = (el) => {
    let v = 1;
    for (let n = el; n && n !== svg; n = n.parentElement) {
      const st = getComputedStyle(n);
      if (st.display === 'none' || st.visibility === 'hidden') return 0;
      v *= Number(st.opacity);
    }
    return v;
  };
  const phase = root.getAttribute('data-animation-phase');
  const stepAttr = root.getAttribute('data-animation-step');
  const texts = [...svg.querySelectorAll('text')].filter((e) => e.textContent.trim() && opacity(e) >= 0.05)
    .map((e) => e.textContent.trim().replace(/\\s+/g, ' '));
  const geom = (el) => {
    if (!el) return null;
    if (opacity(el) < 0.05) return null;
    const b = el.getBoundingClientRect();
    if (b.width <= 0 || b.height <= 0) return null;
    return { x: Number(el.getAttribute('x')), w: Number(el.getAttribute('width')), screenW: b.width };
  };
  const candGeom = geom(svg.querySelector('rect[data-role="candidate-window"]'));
  const bestGeom = geom(svg.querySelector('rect[data-role="best-window"]'));
  const candLine = texts.find((t) => /^(candidate|候选) /.test(t)) ?? null;
  const bestLine = texts.find((t) => /^(best so far|best |最安静|当前最安静)/.test(t)) ?? null;
  const fillW = [...svg.querySelectorAll('rect')]
    .filter((r) => r.getAttribute('stroke') === 'var(--accent)' && r.getAttribute('fill') === 'var(--accent-soft)' && [180, 384].includes(Number(r.getAttribute('y'))))
    .map((r) => Number(r.getAttribute('width'))).filter(Number.isFinite);
  const modelStrokes = [...svg.querySelectorAll('rect')]
    .filter((r) => { const w = Number(r.getAttribute('width')); const y = Number(r.getAttribute('y')); return (w === 380 || w === 250) && (y === 70 || y === 68); })
    .map((r) => r.getAttribute('stroke'));
  const fgX = [...svg.querySelectorAll('line')].filter((l) => l.getAttribute('stroke') === 'var(--fg)').map((l) => Number(l.getAttribute('x1'))).filter(Number.isFinite);
  const dotX = [...svg.querySelectorAll('circle')].filter((c) => c.getAttribute('fill') === 'var(--fg)').map((c) => Number(c.getAttribute('cx'))).filter(Number.isFinite);
  const hl = [...svg.querySelectorAll('rect')].filter((r) => r.getAttribute('fill') === 'none' && r.getAttribute('stroke') === 'var(--accent)')
    .map((r) => ({ x: Number(r.getAttribute('x')), y: Number(r.getAttribute('y')) }));
  const barW = [...svg.querySelectorAll('rect')]
    .filter((r) => r.getAttribute('fill') === 'var(--accent)' && [150, 240].includes(Number(r.getAttribute('y'))))
    .map((r) => Number(r.getAttribute('width'))).filter(Number.isFinite);
  const cueEnd = svg.querySelector('line[data-role="cue1-end"]');
  const cueStart = svg.querySelector('rect[data-role="cue2-start"]');
  const cueEndX = cueEnd ? Number(cueEnd.getAttribute('x1')) : null;
  const cueStartX = cueStart ? Number(cueStart.getAttribute('x')) : null;
  return { phase, stepAttr, texts, candGeom, bestGeom, candLine, bestLine, fillW, modelStrokes, fgX, dotX, hlX: hl.map((h) => h.x), hlY: hl.map((h) => h.y), barW, cueEndX, cueStartX };
})()`;

// Boundary assertion for the constructed waveform: it must be continuous speech.
// Every non-trough frame is at or above the 800 speech gate, so no 450 ms quiet run
// forms before the 7 s cap. The 100 ms trough is equally quiet at 6.45 and 6.46 s,
// the strict `<` must keep 6.45 s, and 6.9 s must not be quieter.
const SPEECH_GATE = 800, QUIET_RMS = 40;
const frameRmsAt = (ms) => (ms >= 6450 && ms <= 6550) ? QUIET_RMS : SPEECH_GATE + Math.round((160 * Math.min(500, Math.abs(ms - 6500))) / 500);
const rmsOver = (left) => { let sum = 0, n = 0; for (let t = left; t < left + 100; t += 10) { const a = frameRmsAt(t); sum += a * a; n++; } return Math.sqrt(sum / n); };
const firstBest = (end) => { let bl = 6000, br = Infinity; for (let l = 6000; l <= end; l += 10) { const r = rmsOver(l); if (r < br) { br = r; bl = l; } } return { bl, br }; };
const boundary = [];
let quietRun = 0, maxQuietRun = 0;
for (let ms = 6000; ms <= 7000; ms += 10) { if (frameRmsAt(ms) < SPEECH_GATE) { quietRun++; maxQuietRun = Math.max(maxQuietRun, quietRun); } else quietRun = 0; }
if (maxQuietRun >= 45) boundary.push(`a ${maxQuietRun}-frame quiet run forms before 7 s`);
if (Math.abs(rmsOver(6450) - rmsOver(6460)) > 1e-9) boundary.push(`trough tie broken: ${rmsOver(6450)} vs ${rmsOver(6460)}`);
if (firstBest(6900).bl !== 6450) boundary.push(`strict < kept ${firstBest(6900).bl}, want 6450`);
if (!(rmsOver(6900) >= SPEECH_GATE)) boundary.push(`endpoint 6900 RMS ${rmsOver(6900)} below the speech gate`);
if (boundary.length) { console.error('BOUNDARY ASSERTION FAILED: ' + boundary.join('; ')); process.exit(1); }

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const failures = [];
const report = [];
for (const reason of judgeNegativeControls()) failures.push({ step: 4, view: 'n/a', entry: 'n/a', negative: reason });

async function sample(page, step) {
  const byPhase = new Map();
  const deadline = Date.now() + (step.maxPhase + 1) * 950 + 2000;
  while (Date.now() < deadline) {
    const s = await page.evaluate(readState);
    if (s && !s.missing) {
      const matched = step.re ? s.texts.filter((t) => step.re.test(t)) : [];
      const p = Number(s.phase);
      if (!byPhase.has(p)) byPhase.set(p, { phase: p, counters: matched, s });
      if (byPhase.size >= step.maxPhase + 1) break;
    }
    await sleep(120);
  }
  const recs = [...byPhase.values()];
  return {
    recs,
    sets: {
      counters: [...new Set(recs.flatMap((r) => r.counters))],
      fillW: [...new Set(recs.flatMap((r) => r.s.fillW))],
      modelStrokes: [...new Set(recs.flatMap((r) => r.s.modelStrokes))],
      fgX: [...new Set(recs.flatMap((r) => r.s.fgX))],
      dotX: [...new Set(recs.flatMap((r) => r.s.dotX))],
      hlX: [...new Set(recs.flatMap((r) => r.s.hlX))],
      hlY: [...new Set(recs.flatMap((r) => r.s.hlY))],
      barW: [...new Set(recs.flatMap((r) => r.s.barW))],
      cueEndX: [...new Set(recs.flatMap((r) => r.s.cueEndX))].filter((v) => Number.isFinite(v)),
      cueStartX: [...new Set(recs.flatMap((r) => r.s.cueStartX))].filter((v) => Number.isFinite(v)),
    },
  };
}

const leftFromX = (x, axis) => 6000 + ((x - axis.x0) / axis.span) * 1000;
const parseRms = (line) => { const m = line && line.match(/RMS\s+(\d+)/); return m ? Number(m[1]) : null; };

async function sampleScan(page, step, axis) {
  const deadline = Date.now() + (step.maxPhase + 1) * 950 + 3000;
  const obs = { phases: new Set(), cands: new Map(), bests: new Map(), candRms: new Set(), bestRms: new Set(), mids: false, cuts: false, tie: false, visible: false, widthBad: [] };
  while (Date.now() < deadline) {
    const s = await page.evaluate(readState);
    if (s && !s.missing && s.stepAttr === String(step.n - 1)) {
      const p = Number(s.phase);
      obs.phases.add(p);
      obs.mids = obs.mids || s.texts.some((t) => /window mid 6\.50|窗口中点 6\.50/.test(t));
      obs.cuts = obs.cuts || s.texts.some((t) => /reported cut 6\.51|报告切点 6\.51|cut 6\.51|切点 6\.51/.test(t));
      if (s.candGeom && s.bestGeom) {
        obs.visible = true;
        const cl = Math.round(leftFromX(s.candGeom.x, axis));
        const bl = Math.round(leftFromX(s.bestGeom.x, axis));
        const winMs = Math.round(leftFromX(s.candGeom.x + s.candGeom.w, axis)) - cl;
        if (Math.abs(winMs - 100) > 1) obs.widthBad.push(winMs);
        const cr = parseRms(s.candLine);
        const br = parseRms(s.bestLine);
        if (!obs.cands.has(cl)) obs.cands.set(cl, { left: cl, rms: cr, phase: p });
        if (!obs.bests.has(bl)) obs.bests.set(bl, { left: bl, rms: br, phase: p });
        if (cr != null) obs.candRms.add(cr);
        if (br != null) obs.bestRms.add(br);
        if (cl === 6460 && bl === 6450) obs.tie = true;
      }
    }
    await sleep(80);
  }
  return { phases: [...obs.phases].sort(), cands: [...obs.cands.values()], bests: [...obs.bests.values()], candRms: [...obs.candRms], bestRms: [...obs.bestRms], mids: obs.mids, cuts: obs.cuts, tie: obs.tie, visible: obs.visible, widthBad: obs.widthBad };
}

function assessScan(o) {
  const reasons = [];
  const wantPhases = [0, 1, 2, 3, 4, 5];
  if (!wantPhases.every((p) => o.phases.includes(p))) reasons.push('phases ' + JSON.stringify(o.phases));
  if (!o.visible) reasons.push('candidate/best rects not visible');
  const uniq = [...new Set(o.cands.map((c) => c.left))].sort((a, b) => a - b);
  if (uniq.length < 5) reasons.push('too few candidate positions ' + JSON.stringify(uniq));
  for (const w of [6100, 6300, 6450, 6460, 6900]) if (!uniq.includes(w)) reasons.push('missing candidate ' + w);
  if (!uniq.every((x) => Number.isInteger(x) && x % 10 === 0)) reasons.push('candidate off the 10 ms grid ' + JSON.stringify(uniq));
  const bu = [...new Set(o.bests.map((b) => b.left))].sort((a, b) => a - b);
  for (const w of [6100, 6300, 6450]) if (!bu.includes(w)) reasons.push('missing intermediate best ' + w + ' in ' + JSON.stringify(bu));
  if (bu.includes(6460) || bu.includes(6900)) reasons.push('best moved past the tie or endpoint ' + JSON.stringify(bu));
  if (!o.tie) reasons.push('no phase shows candidate 6460 with best held at 6450');
  if (!o.candRms.some((r) => r >= SPEECH_GATE)) reasons.push('no candidate RMS at or above 800 ' + JSON.stringify(o.candRms));
  if (!o.candRms.includes(QUIET_RMS)) reasons.push('trough candidate RMS 40 not read');
  if (!o.bestRms.includes(QUIET_RMS)) reasons.push('best RMS 40 not read');
  if (!o.mids) reasons.push('no midpoint label');
  if (!o.cuts) reasons.push('no reported-cut label');
  if (o.widthBad.length) reasons.push('candidate window not 100 ms wide ' + JSON.stringify(o.widthBad.slice(0, 4)));
  if (o.cands.some((c) => c.rms == null) || o.bests.some((b) => b.rms == null)) reasons.push('an RMS readout could not be parsed');
  return { ok: reasons.length === 0, reasons };
}

// Negative controls: the same assessment must reject a direct jump and hidden rects.
function negativeControls(obs) {
  const bad = [];
  const jump = assessScan({ phases: [0, 1, 2, 3, 4, 5], cands: [{ left: 6000, rms: 914 }, { left: 6900, rms: 942 }], bests: [{ left: 6000, rms: 914 }, { left: 6450, rms: 40 }], candRms: [914, 942], bestRms: [914, 40], mids: true, cuts: true, tie: false, visible: true, widthBad: [] });
  if (jump.ok) bad.push('direct-jump negative control passed');
  const hidden = assessScan({ ...obs, visible: false });
  if (hidden.ok) bad.push('hidden-rendering negative control passed');
  return bad;
}

// Step 4 is clock-driven, not phase-driven. The component exposes data-pause-state,
// data-quiet-ms and data-clock-ms, so the checks read the real state instead of
// inferring it from geometry tolerances (which earlier mislabelled 3340 ms as closed).
const PX_PER_MS = { desktop: 80 / 1000, phone: 32.5 / 1000 };
const ORIGIN = { desktop: 40, phone: 20 };

// Judge one sample. state comes from the DOM attribute; quietMs from data-quiet-ms.
// Closed narration must carry the exact 450 ms and 3.35 s; the quiet count must be
// "N / 450 ms" with N equal to the built quiet, so "999 ms ... 9.99 s" or "-500 ms"
// cannot pass.
function judge(state, stateText, countText, quietMs, mobile) {
  const reasons = [];
  if (state === 'speech') {
    if (/closes|结束|building|累计/.test(stateText)) reasons.push('speech narration claims accumulation or closure: ' + stateText);
    if (!/still going|not started|讲话|还没开始/.test(stateText)) reasons.push('speech narration does not say quiet has not started: ' + stateText);
    if (quietMs !== 0) reasons.push('speech state has quietMs ' + quietMs);
    if (countText && /\/\s*450/.test(countText)) reasons.push('speech shows a quiet count: ' + countText);
  } else if (state === 'quiet') {
    if (/closes|结束/.test(stateText)) reasons.push('quiet narration claims closure: ' + stateText);
    if (!/building|累计/.test(stateText)) reasons.push('quiet narration does not say it is building: ' + stateText);
    if (!(quietMs >= 0 && quietMs <= 449)) reasons.push('quiet state has quietMs ' + quietMs);
    if (!mobile) {
      const m = countText.match(/quiet\s+(\d+)\s*\/\s*450\s*ms|安静\s*(\d+)\s*\/\s*450\s*ms/);
      if (!m) reasons.push('quiet count not in exact 450 ms form: ' + countText);
      else if (Number(m[1] ?? m[2]) !== quietMs) reasons.push('quiet count ' + (m[1] ?? m[2]) + ' != quietMs ' + quietMs);
    }
  } else if (state === 'closed') {
    if (!/closes|结束/.test(stateText)) reasons.push('closed narration does not say the cue closed: ' + stateText);
    if (!/450/.test(stateText) || !/3\.35/.test(stateText)) reasons.push('closed narration lacks exact 450 ms / 3.35 s: ' + stateText);
    if (quietMs !== 450) reasons.push('closed state has quietMs ' + quietMs);
    if (!mobile && !/quiet\s+450\s*\/\s*450\s*ms|安静\s*450\s*\/\s*450\s*ms/.test(countText)) reasons.push('closed count not quiet 450 / 450 ms: ' + countText);
  } else {
    reasons.push('unknown pause state: ' + state);
  }
  return reasons;
}

const readPause = `(() => {
  const root = document.querySelector('.viz');
  const svg = root && root.querySelector('svg');
  if (!svg) return { missing: true };
  const end = svg.querySelector('line[data-role="cue1-end"]');
  const q = svg.querySelector('rect[data-role="quiet-build"]');
  const state = svg.querySelector('[data-role="quiet-state"]');
  const count = svg.querySelector('[data-role="quiet-count"]');
  const txt = (el) => el ? el.textContent.replace(/\\s+/g, ' ').trim() : '';
  return {
    pauseState: root.getAttribute('data-pause-state'),
    quietMs: Number(root.getAttribute('data-quiet-ms')),
    clockMs: Number(root.getAttribute('data-clock-ms')),
    stateText: txt(state), countText: txt(count),
    edgeX: end ? Number(end.getAttribute('x1')) : null,
    quietW: q ? Number(q.getAttribute('width')) : 0,
    cue2Open: !!svg.querySelector('[data-role="cue2-open"]'),
    cue2State: root.getAttribute('data-cue2-state'),
    cue2QuietMs: Number(root.getAttribute('data-cue2-quiet-ms')),
    cue2EndX: (() => { const e = svg.querySelector('line[data-role="cue2-end"]'); return e ? Number(e.getAttribute('x1')) : null; })(),
    cue2Span: (() => { const l = svg.querySelector('line[data-role="cue2-open"]'); return l ? { x1: Number(l.getAttribute('x1')), x2: Number(l.getAttribute('x2')) } : null; })(),
    cue2QuietW: (() => { const q = svg.querySelector('rect[data-role="cue2-quiet"]'); return q ? Number(q.getAttribute('width')) : null; })(),
    stageTexts: [...svg.querySelectorAll('text')].map((t) => t.textContent.trim()),
  };
})()`;

async function sampleBoundary(page, view) {
  const phone = view.mobile;
  const pxPerMs = phone ? PX_PER_MS.phone : PX_PER_MS.desktop;
  const origin = phone ? ORIGIN.phone : ORIGIN.desktop;
  const xs = new Set();
  const widths = [];
  const seen = { speech: 0, quiet: 0, closed: 0 };
  const reasons = new Set();
  const deadline = Date.now() + 6500;
  while (Date.now() < deadline) {
    const r = await page.evaluate(readPause);
    if (r && !r.missing && r.pauseState) {
      const quietMs = Math.max(0, Math.min(r.clockMs - 2900, 450));
      const edgeExpected = origin + Math.min(r.clockMs, 3350) * pxPerMs;
      const wExpected = quietMs * pxPerMs;
      if (Math.abs(r.edgeX - edgeExpected) > 0.6) reasons.add(`edge ${r.edgeX} != ${edgeExpected} at ${r.clockMs} ms`);
      if (Math.abs(r.quietW - wExpected) > 0.6) reasons.add(`quiet width ${r.quietW} != ${wExpected} at ${r.clockMs} ms`);
      seen[r.pauseState] = (seen[r.pauseState] || 0) + 1;
      for (const x of judge(r.pauseState, r.stateText, r.countText, r.quietMs, phone)) reasons.add(x);
      xs.add(Math.round(r.edgeX));
      widths.push(Math.round(r.quietW));
    }
    await sleep(45);
  }
  const endXs = [...xs].sort((a, b) => a - b);
  const maxW = widths.length ? Math.max(...widths) : 0;
  const minW = phone ? 13 : 34;
  if (endXs.length < 3) reasons.add('cue edge did not move: ' + JSON.stringify(endXs));
  if (maxW < minW) reasons.add('quiet did not accumulate to its full width: ' + maxW);
  if (!seen.speech) reasons.add('never sampled the pre-speech state');
  if (!seen.quiet) reasons.add('never sampled the accumulating state');
  if (!seen.closed) reasons.add('never sampled the closed state');
  return { ok: reasons.size === 0, endXs, maxW, reasons: [...reasons] };
}

// Deterministic pinned-clock checks: 2890/2900/2910/3340/3350 ms, plus cue 2 opens
// at speech arrival (3400 absent, 3700 present) and never draws its 7.85 s end here.
async function pinnedPause(page, view) {
  const phone = view.mobile;
  const pxPerMs = phone ? PX_PER_MS.phone : PX_PER_MS.desktop;
  const origin = phone ? ORIGIN.phone : ORIGIN.desktop;
  const reasons = [];
  const cases = [[2890, 'speech', 0], [2900, 'quiet', 0], [2910, 'quiet', 10], [3340, 'quiet', 440], [3350, 'closed', 450]];
  for (const [ms, want, wantQuiet] of cases) {
    await page.goto(`${base}/voxt/ch/file-transcription/?step=4&clock=${ms}`);
    await sleep(500);
    const r = await page.evaluate(readPause);
    if (r.missing) { reasons.push(`${ms}: no stage`); continue; }
    if (r.pauseState !== want) reasons.push(`${ms}: state ${r.pauseState} != ${want}`);
    if (r.quietMs !== wantQuiet) reasons.push(`${ms}: quietMs ${r.quietMs} != ${wantQuiet}`);
    for (const x of judge(r.pauseState, r.stateText, r.countText, r.quietMs, phone)) reasons.push(`${ms}: ${x}`);
    const edgeExpected = origin + Math.min(ms, 3350) * pxPerMs;
    const wExpected = wantQuiet * pxPerMs;
    if (Math.abs(r.edgeX - edgeExpected) > 0.6) reasons.push(`${ms}: edge ${r.edgeX} != ${edgeExpected}`);
    if (Math.abs(r.quietW - wExpected) > 0.6) reasons.push(`${ms}: quiet width ${r.quietW} != ${wExpected}`);
  }
  for (const [ms, present] of [[3400, false], [3690, false], [3700, true]]) {
    await page.goto(`${base}/voxt/ch/file-transcription/?step=4&clock=${ms}`);
    await sleep(500);
    const r = await page.evaluate(readPause);
    if (r.cue2Open !== present) reasons.push(`${ms}: cue2Open ${r.cue2Open} want ${present}`);
    if (!present && r.stageTexts.some((t) => /7\.85/.test(t))) reasons.push(`${ms}: draws a 7.85 s cue-2 end before its speech`);
  }
  // Cue 2 derives its own right edge from its quiet after 7.40 s and closes at 7.85 s.
  const cue2Cases = [[7390, 'open', 0], [7400, 'open', 0], [7840, 'open', 440], [7850, 'closed', 450], [8000, 'closed', 450]];
  for (const [ms, wantState, wantQuiet] of cue2Cases) {
    await page.goto(`${base}/voxt/ch/file-transcription/?step=4&clock=${ms}`);
    await sleep(500);
    const r = await page.evaluate(readPause);
    if (r.missing) { reasons.push(`${ms}: no stage`); continue; }
    if (r.cue2State !== wantState) reasons.push(`${ms}: cue2State ${r.cue2State} != ${wantState}`);
    if (r.cue2QuietMs !== wantQuiet) reasons.push(`${ms}: cue2QuietMs ${r.cue2QuietMs} != ${wantQuiet}`);
    if (!r.cue2Span) {
      reasons.push(`${ms}: cue 2 span missing`);
    } else {
      const wantSpanX1 = origin + 3700 * pxPerMs;
      const wantSpanX2 = origin + Math.min(ms, 7850) * pxPerMs;
      if (Math.abs(r.cue2Span.x1 - wantSpanX1) > 0.6) reasons.push(`${ms}: visible cue 2 left edge ${r.cue2Span.x1} != ${wantSpanX1}`);
      if (Math.abs(r.cue2Span.x2 - wantSpanX2) > 0.6) reasons.push(`${ms}: visible cue 2 right edge ${r.cue2Span.x2} != ${wantSpanX2}`);
    }
    const showQuietW = r.cue2QuietW == null ? 0 : r.cue2QuietW;
    if (Math.abs(showQuietW - wantQuiet * pxPerMs) > 0.6) reasons.push(`${ms}: visible cue 2 quiet width ${showQuietW} != ${wantQuiet * pxPerMs}`);
    if (wantState === 'closed') {
      if (!r.stageTexts.some((t) => /7\.85/.test(t))) reasons.push(`${ms}: cue 2 closed but 7.85 s not shown`);
      const endX = origin + 7850 * pxPerMs;
      if (r.cue2EndX == null || Math.abs(r.cue2EndX - endX) > 0.6) reasons.push(`${ms}: cue2 end tick ${r.cue2EndX} != ${endX}`);
    } else if (r.stageTexts.some((t) => /7\.85/.test(t))) {
      reasons.push(`${ms}: draws the 7.85 s end before cue 2 closes`);
    }
  }
  await page.goto(`${base}/voxt/ch/file-transcription/?step=4&clock=3700`);
  await sleep(500);
  const r3700 = await page.evaluate(readPause);
  if (r3700.stageTexts.some((t) => /3\.40/.test(t))) reasons.push('Step 4 names the backdated 3.40 s start before Step 5');
  if (r3700.stageTexts.some((t) => /7\.85/.test(t))) reasons.push('Step 4 draws the 7.85 s end');
  return reasons;
}

// Step 5 is phase-driven: cue 2's bracket left edge must move with the preroll, its
// 7.85 s end and right cap must stay off the stage until the playhead reaches them.
// Read the bracket line itself, not the separate preroll rectangle.
const readStep5 = `(() => {
  const root = document.querySelector('.viz');
  const svg = root && root.querySelector('svg');
  if (!svg) return { missing: true };
  const bracket = svg.querySelector('line[data-role="cue2-bracket"]');
  const cap = svg.querySelector('line[data-role="cue2-end"]');
  const fg = [...svg.querySelectorAll('line')].filter((l) => l.getAttribute('stroke') === 'var(--fg)').map((l) => Number(l.getAttribute('x1')));
  return {
    phase: root.getAttribute('data-animation-phase'),
    cueBracketX: bracket ? Number(bracket.getAttribute('x1')) : null,
    hasEndCap: !!cap,
    has785: [...svg.querySelectorAll('text')].some((t) => /7\\.85/.test(t.textContent)),
    fgX: fg,
  };
})()`;

async function sampleStep5(page) {
  const seen = new Map();
  const deadline = Date.now() + 6500;
  while (Date.now() < deadline) {
    const r = await page.evaluate(readStep5);
    if (r && !r.missing && r.phase != null) {
      const p = Number(r.phase);
      if (!seen.has(p)) seen.set(p, r);
      if (seen.size >= 4) break;
    }
    await sleep(60);
  }
  const reasons = [];
  if (seen.size < 4) reasons.push('sampled phases ' + JSON.stringify([...seen.keys()]));
  const bracketXs = new Set([...seen.entries()].filter(([p]) => p >= 1).map(([, r]) => Math.round(r.cueBracketX)).filter(Number.isFinite));
  if (bracketXs.size < 2) reasons.push('cue 2 bracket left edge did not move with the preroll: ' + JSON.stringify([...bracketXs]));
  const fgXs = new Set([...seen.values()].flatMap((r) => r.fgX).filter(Number.isFinite).map((x) => Math.round(x)));
  if (fgXs.size < 2) reasons.push('playhead did not sweep');
  for (const [p, r] of seen) {
    if (p < 3 && (r.has785 || r.hasEndCap)) reasons.push(`phase ${p}: draws the 7.85 s end before the playhead reaches it`);
    if (p >= 3 && !(r.has785 && r.hasEndCap)) reasons.push(`phase ${p}: missing the 7.85 s end or right cap`);
  }
  return { ok: reasons.length === 0, phases: [...seen.keys()].sort(), startXs: [...bracketXs].sort((a, b) => a - b), reasons };
}

// The judge itself must reject wrong narration and accept the correct samples.
function judgeNegativeControls() {
  const bad = [];
  const mustReject = [
    ['closed', '999 ms closes cue 1 at 9.99 s', 'quiet -500 / 450 ms', -500],
    ['closed', 'quiet is building', 'quiet 450 / 450 ms', 450],
    ['closed', '450 ms closes cue 1 at 9.99 s', 'quiet 450 / 450 ms', 450],
    ['quiet', '450 ms closes cue 1 at 3.35 s', 'quiet 5 / 450 ms', 5],
    ['speech', 'quiet 0 / 450 ms closes cue 1', 'quiet 0 / 450 ms', 0],
    ['speech', 'quiet is building', '', 0],
  ];
  for (const [st, text, count, qm] of mustReject) {
    if (judge(st, text, count, qm, false).length === 0) bad.push('judge accepted bad sample: ' + st + ' | ' + text + ' | ' + count);
  }
  if (judge('closed', '450 ms closes cue 1 at 3.35 s', 'quiet 450 / 450 ms', 450, false).length) bad.push('judge rejected the correct closed sample');
  if (judge('quiet', '安静 10 / 450 ms，在累计', 'quiet 10 / 450 ms', 10, false).length) bad.push('judge rejected the correct quiet sample');
  return bad;
}

async function shotAt(page, n, target, path) {
  const deadline = Date.now() + 13000;
  while (Date.now() < deadline) {
    const id = await page.evaluate(`(() => { const v = document.querySelector('.viz'); return { step: v.getAttribute('data-animation-step'), phase: v.getAttribute('data-animation-phase') }; })()`);
    if (id.step === String(n - 1) && Number(id.phase) === target) {
      writeFileSync(path, await page.screenshot());
      return true;
    }
    await sleep(60);
  }
  return false;
}

try {
  for (const step of steps) {
    for (const view of views) {
      for (const entry of ['direct', 'previous']) {
        const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
        await page.goto(`${base}/voxt/ch/file-transcription/`);
        await page.evaluate(`localStorage.setItem('lang','${view.lang}'); localStorage.setItem('deep','0');`);
        if (entry === 'direct' || step.n === 1) {
          await page.goto(`${base}/voxt/ch/file-transcription/?step=${step.n}`);
        } else {
          await page.goto(`${base}/voxt/ch/file-transcription/?step=${step.n - 1}`);
          await sleep(1200);
          await page.press('ArrowRight');
        }
        await sleep(600);
        let ok;
        let logLine;
        if (step.clock) {
          const obs = await sampleBoundary(page, view);
          const pinned = entry === 'direct' ? await pinnedPause(page, view) : [];
          ok = obs.ok && pinned.length === 0;
          if (!obs.ok) failures.push({ step: step.n, view: view.name, entry, reasons: obs.reasons, endXs: obs.endXs, maxW: obs.maxW });
          if (pinned.length) failures.push({ step: step.n, view: view.name, entry, pinned });
          report.push({ step: step.n, view: view.name, entry, ok, endXs: obs.endXs, maxW: obs.maxW, reasons: obs.reasons, pinned });
          logLine = `${step.n} ${view.name} ${entry}: ${ok ? 'OK' : 'FAIL'} cueEndXs=${JSON.stringify(obs.endXs)} quietMaxW=${obs.maxW} pinned=${JSON.stringify(pinned)}${obs.reasons.length ? ' reasons=' + JSON.stringify(obs.reasons) : ''}`;
        } else if (step.step5) {
          const res = await sampleStep5(page);
          ok = res.ok;
          report.push({ step: step.n, view: view.name, entry, ok, phases: res.phases, startXs: res.startXs, reasons: res.reasons });
          if (!ok) failures.push({ step: step.n, view: view.name, entry, phases: res.phases, startXs: res.startXs, reasons: res.reasons });
          logLine = `${step.n} ${view.name} ${entry}: ${ok ? 'OK' : 'FAIL'} phases=${JSON.stringify(res.phases)} startXs=${JSON.stringify(res.startXs)}${res.reasons.length ? ' reasons=' + JSON.stringify(res.reasons) : ''}`;
        } else if (step.scan) {
          const obs = await sampleScan(page, step, axisByView[view.name]);
          const verdict = assessScan(obs);
          ok = verdict.ok;
          const bad = negativeControls(obs);
          if (!ok) failures.push({ step: step.n, view: view.name, entry, reasons: verdict.reasons, obs });
          for (const reason of bad) failures.push({ step: step.n, view: view.name, entry, negative: reason });
          report.push({ step: step.n, view: view.name, entry, ok, scan: obs, reasons: verdict.reasons, negativeControls: bad });
          logLine = `${step.n} ${view.name} ${entry}: ${ok ? 'OK' : 'FAIL'} phases=${JSON.stringify(obs.phases)} cands=${JSON.stringify(obs.cands.map((c) => c.left))} bests=${JSON.stringify(obs.bests.map((b) => b.left))} candRms=${JSON.stringify(obs.candRms)} bestRms=${JSON.stringify(obs.bestRms)} tie=${obs.tie} mid=${obs.mids} cut=${obs.cuts} visible=${obs.visible} negatives=${JSON.stringify(bad)}${verdict.reasons.length ? ' reasons=' + JSON.stringify(verdict.reasons) : ''}`;
        } else {
          const res = await sample(page, step);
          ok = res.recs.length >= 2 && step.check(res.sets);
          report.push({ step: step.n, view: view.name, entry, ok, phases: res.recs.map((r) => r.phase), sets: res.sets });
          if (!ok) failures.push({ step: step.n, view: view.name, entry, sets: res.sets, phases: res.recs.map((r) => r.phase) });
          logLine = `${step.n} ${view.name} ${entry}: ${ok ? 'OK' : 'FAIL'} phases=${JSON.stringify(res.recs.map((r) => r.phase))} counters=${JSON.stringify(res.sets.counters)} fillW=${JSON.stringify(res.sets.fillW)} strokes=${JSON.stringify(res.sets.modelStrokes)} fgX=${JSON.stringify(res.sets.fgX)} dotX=${JSON.stringify(res.sets.dotX)} hlX=${JSON.stringify(res.sets.hlX)} hlY=${JSON.stringify(res.sets.hlY)} barW=${JSON.stringify(res.sets.barW)}`;
        }
        console.log('sampled', logLine);
        if (view.name === 'en-desktop' && !step.clock) {
          const dir = join(out, `s${step.n}-${view.name}-${entry}`);
          mkdirSync(dir, { recursive: true });
          const targets = Array.from({ length: Math.min(3, step.maxPhase + 1) }, (_, i) => step.maxPhase - i).reverse();
          for (const p of targets) {
            const captured = await shotAt(page, step.n, p, join(dir, `p${p}.png`));
            if (!captured) failures.push({ step: step.n, view: view.name, entry, screenshot: `p${p}`, reason: 'phase not reached' });
          }
        }
        await page.close();
      }
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

writeFileSync(join(out, 'report.json'), JSON.stringify({ failures, report }, null, 2));
console.log(`\n${failures.length} failures`);
process.exit(failures.length ? 1 : 0);
