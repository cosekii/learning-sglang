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
  { n: 5, maxPhase: 3, re: null, check: (s) => new Set(s.cueStartX).size >= 2 && new Set(s.fgX).size >= 2 }, // cue 2 left edge extends 300 ms left + playhead sweeps
  { n: 6, maxPhase: 5, scan: true }, // five held candidate windows, best updates, tie and endpoint
  { n: 7, maxPhase: 4, re: /of 2 cues answered|已识别 \d+ \/ 2 句|已识别 \d+ \/ 2/, check: (s) => new Set(s.counters).size >= 3 && new Set(s.modelStrokes).size >= 2 }, // answered count + stroke
  { n: 8, maxPhase: 4, re: /preview: (SRT|TXT)|预览 (SRT|TXT)/, check: (s) => new Set(s.counters).size >= 4 }, // preview status advances
  { n: 9, maxPhase: 2, re: /output: (none|written once|a partial file is possible)|输出：(没有|写一次|可能留下半个文件)/, check: (s) => new Set(s.counters).size >= 3 }, // output chip
  { n: 10, maxPhase: 2, re: /writes: no history|writes: 1 log line|写下：没有历史|写下：1 行日志/, check: (s) => new Set(s.counters).size >= 3 }, // writes chip
  { n: 11, maxPhase: 3, re: null, check: (s) => new Set(s.hlX).size >= 2 || new Set(s.hlY).size >= 2 }, // destination outline moves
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

// Step 4 is clock-driven, not phase-driven: sample the growing cue-1 edge, the quiet
// width and the stage narration over time. Three states must each be sampled and must
// narrate correctly: speech before 2.90 s, quiet accumulating, and closed at 3.35 s.
async function sampleBoundary(page, view) {
  const xs = new Set();
  const widths = [];
  const states = { pre: [], quiet: [], closed: [] };
  const fullW = view.mobile ? (450 * 32.5) / 1000 : (450 * 80) / 1000;
  const expected = view.mobile ? 20 + 3.35 * 32.5 : 40 + 3.35 * 80;
  const deadline = Date.now() + 6500;
  while (Date.now() < deadline) {
    const r = await page.evaluate(`(() => {
      const svg = document.querySelector('.viz svg');
      const end = svg && svg.querySelector('line[data-role="cue1-end"]');
      const q = svg && svg.querySelector('rect[data-role="quiet-build"]');
      const state = svg && svg.querySelector('[data-role="quiet-state"]');
      const count = svg && svg.querySelector('[data-role="quiet-count"]');
      const txt = (el) => el ? el.textContent.replace(/\\s+/g, ' ').trim() : '';
      return { end: end ? Number(end.getAttribute('x1')) : null, qw: q ? Number(q.getAttribute('width')) : null, state: txt(state), count: txt(count) };
    })()`);
    if (r && Number.isFinite(r.end)) xs.add(Math.round(r.end));
    if (r && Number.isFinite(r.qw)) widths.push(Math.round(r.qw));
    if (r) {
      const qw = Number.isFinite(r.qw) ? r.qw : 0;
      let cls = null;
      if (qw >= fullW - 1 && Math.abs(r.end - expected) <= 2) cls = 'closed';
      else if (qw > 0.5 && qw < fullW - 1) cls = 'quiet';
      else if (qw <= 0.5 && r.end < expected - 2) cls = 'pre';
      if (cls) states[cls].push({ state: r.state, count: r.count });
    }
    await sleep(45);
  }
  const endXs = [...xs].sort((a, b) => a - b);
  const maxX = endXs.length ? endXs[endXs.length - 1] : null;
  const maxW = widths.length ? Math.max(...widths) : 0;
  const minW = view.mobile ? 13 : 34;
  const reasons = [];
  if (endXs.length < 3) reasons.push('cue edge did not move: ' + JSON.stringify(endXs));
  if (maxX == null || Math.abs(maxX - expected) > 2) reasons.push('cue edge did not lock at ' + expected + ': ' + maxX);
  if (maxW < minW) reasons.push('quiet did not accumulate to its full width: ' + maxW);
  const { pre, quiet, closed } = states;
  if (!pre.length) reasons.push('never sampled the pre-speech state');
  if (!quiet.length) reasons.push('never sampled the accumulating state');
  if (!closed.length) reasons.push('never sampled the closed state');
  for (const s of pre) {
    if (/closes|结束|building|累计/.test(s.state)) reasons.push('pre-speech narration claims accumulation or closure: ' + s.state);
    if (!/still going|not started|讲话|还没开始/.test(s.state)) reasons.push('pre-speech narration does not say quiet has not started: ' + s.state);
    if (s.count && /\/\s*450/.test(s.count) && !/not started|还没开始/.test(s.count)) reasons.push('pre-speech quiet count shown before quiet: ' + s.count);
  }
  for (const s of quiet) {
    if (/closes|结束/.test(s.state)) reasons.push('accumulating narration claims closure: ' + s.state);
    if (!/building|累计/.test(s.state)) reasons.push('accumulating narration does not say it is building: ' + s.state);
  }
  for (const s of closed) {
    if (!/closes|结束/.test(s.state)) reasons.push('closed narration does not say the cue closed: ' + s.state);
  }
  return { ok: reasons.length === 0, endXs, maxW, reasons };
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
          ok = obs.ok;
          if (!ok) failures.push({ step: step.n, view: view.name, entry, reasons: obs.reasons, endXs: obs.endXs, maxW: obs.maxW });
          report.push({ step: step.n, view: view.name, entry, ok, endXs: obs.endXs, maxW: obs.maxW, reasons: obs.reasons });
          logLine = `${step.n} ${view.name} ${entry}: ${ok ? 'OK' : 'FAIL'} cueEndXs=${JSON.stringify(obs.endXs)} quietMaxW=${obs.maxW}${obs.reasons.length ? ' reasons=' + JSON.stringify(obs.reasons) : ''}`;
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
