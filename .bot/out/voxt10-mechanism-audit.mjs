// Voxt 10 (file-transcription) mechanism-animation audit for every animated step.
// Each step must change a persistent object across its phases (width, position,
// stroke colour, or a same-slot value), not only reveal new lines. It also saves
// one PNG per sampled phase for the English desktop direct entry, but only after
// asserting data-animation-step and data-animation-phase match the target phase.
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
// 1-based step number, max phase, the changing counter regex (or null for a purely
// geometric mechanism), and the pass check over aggregated per-phase sets.
const ALL_STEPS = [
  { n: 1, maxPhase: 2, re: null, check: (s) => new Set(s.hlY).size >= 2 }, // accent outline moves down the file route
  { n: 2, maxPhase: 3, re: null, check: (s) => new Set(s.barW).size >= 2 }, // decode bar fills
  { n: 3, maxPhase: 5, re: /bytes, all sent|B sent|字节已送|字节，全部送完/, check: (s) => new Set(s.fillW).size >= 3 && new Set(s.counters).size >= 3 }, // send bar grows + counter
  { n: 5, maxPhase: 3, re: null, check: (s) => new Set(s.fgX).size >= 2 }, // playhead sweeps
  { n: 6, maxPhase: 3, re: null, check: (s) => new Set(s.dotX).size >= 2 }, // scan dot moves to the cut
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
  const opacity = (el) => {
    let v = 1;
    for (let n = el; n && n !== svg; n = n.parentElement) {
      const st = getComputedStyle(n);
      if (st.display === 'none' || st.visibility === 'hidden') return 0;
      v *= Number(st.opacity);
    }
    return v;
  };
  const phase = document.querySelector('.viz').getAttribute('data-animation-phase');
  const texts = [...svg.querySelectorAll('text')].filter((e) => e.textContent.trim() && opacity(e) >= 0.05)
    .map((e) => e.textContent.trim().replace(/\\s+/g, ' '));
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
  return { phase, texts, fillW, modelStrokes, fgX, dotX, hlX: hl.map((h) => h.x), hlY: hl.map((h) => h.y), barW };
})()`;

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
    },
  };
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
        const res = await sample(page, step);
        const ok = res.recs.length >= 2 && step.check(res.sets);
        report.push({ step: step.n, view: view.name, entry, ok, phases: res.recs.map((r) => r.phase), sets: res.sets });
        if (!ok) failures.push({ step: step.n, view: view.name, entry, sets: res.sets, phases: res.recs.map((r) => r.phase) });
        if (view.name === 'en-desktop') {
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
for (const r of report) console.log(`${r.step} ${r.view} ${r.entry}: ${r.ok ? 'OK' : 'FAIL'} phases=${JSON.stringify(r.phases)} counters=${JSON.stringify(r.sets.counters)} fillW=${JSON.stringify(r.sets.fillW)} strokes=${JSON.stringify(r.sets.modelStrokes)} fgX=${JSON.stringify(r.sets.fgX)} dotX=${JSON.stringify(r.sets.dotX)} hlX=${JSON.stringify(r.sets.hlX)} hlY=${JSON.stringify(r.sets.hlY)} barW=${JSON.stringify(r.sets.barW)}`);
console.log(`\n${failures.length} failures`);
process.exit(failures.length ? 1 : 0);
