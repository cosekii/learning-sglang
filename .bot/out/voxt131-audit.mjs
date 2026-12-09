// Voxt-131 audit: meeting-speaker-labels Step 3 must draw the one-second
// HardOverlap on the same time scale as the three-minute track
// (chunks.go:26-38, DefaultChunkParams.HardOverlap = time.Second).
// Checks the two request-2 brackets and the overlap band in the final phase,
// English desktop and Chinese desktop / 390 px, direct and previous entry.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = 'http://localhost:4321/learning-sglang';
const chapter = `${base}/voxt/ch/meeting-speaker-labels/`;
const out = '.bot/out/voxt131-audit';
mkdirSync(out, { recursive: true });

const numbers = readFileSync('src/voxt/numbers.ts', 'utf8');
const num = (name) => Number(numbers.match(new RegExp(`export const ${name} = ([-\\d.]+)`))[1]);
const trackMin = num('VOXT_MTD_DEMO_TRACK_MINUTES');
const chunkMin = num('VOXT_MTD_CHUNK_MAX_MINUTES');
const overlapS = num('VOXT_MTD_HARD_OVERLAP_S');
const overlapMin = overlapS / 60;

const probe = `(() => {
  const viz = document.querySelector('.viz');
  const svg = viz?.querySelector('svg');
  const rects = [...(svg?.querySelectorAll('rect') || [])].map((r) => ({
    x: Number(r.getAttribute('x')),
    y: Number(r.getAttribute('y')),
    w: Number(r.getAttribute('width')),
    h: Number(r.getAttribute('height')),
    rx: Number(r.getAttribute('rx')),
    fill: r.getAttribute('fill') || '',
    opacity: r.getAttribute('opacity') || '',
  }));
  const texts = [...(svg?.querySelectorAll('text') || [])].map((t) => t.textContent.trim());
  return {
    step: viz?.getAttribute('data-animation-step'),
    phase: viz?.getAttribute('data-animation-phase'),
    finalPhase: viz?.getAttribute('data-animation-final-phase'),
    counter: (document.querySelector('.counter')?.textContent || '').replace(/\\s+/g, ' ').trim(),
    rects,
    texts,
  };
})()`;

const close = (a, b, tol = 0.02) => Math.abs(a - b) <= tol;
const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, phone: false, x0: 60, trackW: 600 },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, phone: false, x0: 60, trackW: 600 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, phone: true, x0: 15, trackW: 270 },
];

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const failures = [], rows = [];

try {
  for (const view of views) {
    const pxPerMin = view.trackW / trackMin;
    const expected = {
      flushX: view.x0 + chunkMin * pxPerMin,
      flushW: (trackMin - chunkMin) * pxPerMin,
      backX: view.x0 + (chunkMin - overlapMin) * pxPerMin,
      backW: (trackMin - chunkMin + overlapMin) * pxPerMin,
      overlapW: overlapMin * pxPerMin,
      tick2X: view.x0 + chunkMin * pxPerMin,
    };
    const page = await browser.tab({ width: view.width, height: view.height, mobile: view.phone });
    for (const entry of ['direct', 'previous']) {
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '0')`);
      if (entry === 'direct') await page.goto(`${chapter}?step=3`);
      else { await page.goto(`${chapter}?step=2`); await sleep(1200); await page.press('ArrowRight'); }
      let state = null, before = null;
      for (let i = 0; i < 90; i++) {
        state = await page.evaluate(probe);
        if (state.step === '2' && state.phase === '2' && !before) {
          before = state.rects.find((r) => (r.h === 30 && r.y === 178) || (r.h === 28 && r.y === 162));
        }
        if (state.step === '2' && state.phase === String(Number(state.finalPhase))) break;
        await sleep(100);
      }
      const name = `${view.name}-${entry}`;
      if (!state || state.step !== '2' || state.phase !== String(Number(state.finalPhase))) {
        failures.push(`${name}: step 3 never reached its final phase (${state?.step}/${state?.phase})`);
        rows.push({ name, step: state?.step, phase: state?.phase, finalPhase: state?.finalPhase });
        continue;
      }
      const rects = state.rects;
      const track = rects.find((r) => r.h === 14 && r.rx === 7);
      const overlap = rects.find((r) => r.h === 18 && r.fill.includes('accent'));
      const req2 = rects.find((r) => (r.h === 30 && r.y === 178) || (r.h === 28 && r.y === 162));
      const req1 = rects.find((r) => (r.h === 30 && r.y === 140) || (r.h === 28 && r.y === 126));
      const row = { name, step: state.step, phase: state.phase, counter: state.counter, before, track, req1, req2, overlap, expected };
      rows.push(row);
      if (!before || !close(before.x, expected.flushX) || !close(before.w, expected.flushW)) failures.push(`${name}: flush request 2 ${JSON.stringify(before)} != ${expected.flushX},${expected.flushW}`);
      if (!track || track.x !== view.x0 || !close(track.w, view.trackW)) failures.push(`${name}: track ${JSON.stringify(track)}`);
      if (!req1 || req1.x !== view.x0 || !close(req1.w, chunkMin * pxPerMin)) failures.push(`${name}: request 1 ${JSON.stringify(req1)}`);
      if (!req2) failures.push(`${name}: no request-2 bracket`);
      else {
        if (!close(req2.x, expected.backX)) failures.push(`${name}: request-2 x ${req2.x} != ${expected.backX.toFixed(2)}`);
        if (!close(req2.w, expected.backW)) failures.push(`${name}: request-2 width ${req2.w} != ${expected.backW.toFixed(2)}`);
        if (!close(req2.x + req2.w, view.x0 + view.trackW)) failures.push(`${name}: request 2 does not end at 3:00`);
      }
      if (!overlap) failures.push(`${name}: no lowered overlap band`);
      else {
        if (!close(overlap.x, expected.backX)) failures.push(`${name}: overlap x ${overlap.x} != ${expected.backX.toFixed(2)}`);
        if (!close(overlap.w, expected.overlapW)) failures.push(`${name}: overlap width ${overlap.w} != ${expected.overlapW.toFixed(2)} (1 s)`);
        if (!close(overlap.x + overlap.w, expected.tick2X)) failures.push(`${name}: overlap does not end at the 2:00 tick`);
      }
      if (entry === 'direct') {
        const png = await page.screenshot();
        writeFileSync(`${out}/${view.name}-final.png`, png);
      }
    }
    await page.close();
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

const report = { chapter: 'voxt/meeting-speaker-labels', step: 3, numbers: { trackMin, chunkMin, overlapS }, failures, rows };
writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ failures, rows: rows.map((r) => ({ name: r.name, req2: r.req2, overlap: r.overlap })) }, null, 2));
if (failures.length) process.exit(1);
