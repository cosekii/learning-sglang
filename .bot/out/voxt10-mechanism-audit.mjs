// Voxt 10 (file-transcription) mechanism-animation audit for the steps that used
// to only reveal new lines. Each target step must change a persistent object across
// its phases:
//   Step 2 (index 2): the PCM fill bar's width grows and its byte counter climbs.
//   Step 6 (index 6): the model box stroke flips working/idle and the answered count climbs.
//   Step 7 (index 7): the write status advances SRT cue 1 -> cue 2 -> ready -> TXT.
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
const steps = [
  { n: 3, maxPhase: 5, re: /bytes, all sent|B sent|字节已送|字节，全部送完/,
    check: (s) => new Set(s.fillW).size >= 3 && new Set(s.counters).size >= 2 },
  { n: 7, maxPhase: 4, re: /of 2 cues answered|已识别 \d+ \/ 2 句|已识别 \d+ \/ 2/,
    check: (s) => new Set(s.counters).size >= 3 && new Set(s.modelStrokes).size >= 2 },
  { n: 8, maxPhase: 4, re: /writing (SRT|TXT)|SRT ready|TXT ready|正在写 (SRT|TXT)|(SRT|TXT) 写好/,
    check: (s) => new Set(s.counters).size >= 4 },
];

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
  // the PCM fill rect sits at y=180 (desktop) or y=384 (phone)
  const fillW = [...svg.querySelectorAll('rect')]
    .filter((r) => r.getAttribute('stroke') === 'var(--accent)' && r.getAttribute('fill') === 'var(--accent-soft)' && [180, 384].includes(Number(r.getAttribute('y'))))
    .map((r) => Number(r.getAttribute('width'))).filter(Number.isFinite);
  // the model box rect is 380x64 at y=70 (desktop) or 250x58 at y=68 (phone)
  const modelStrokes = [...svg.querySelectorAll('rect')]
    .filter((r) => { const w = Number(r.getAttribute('width')); const y = Number(r.getAttribute('y')); return (w === 380 || w === 250) && (y === 70 || y === 68); })
    .map((r) => r.getAttribute('stroke'));
  return { phase, texts, fillW, modelStrokes };
})()`;

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const failures = [];
const report = [];

async function sample(page, step) {
  const byPhase = new Map();
  const deadline = Date.now() + (step.maxPhase + 1) * 900 + 1800;
  while (Date.now() < deadline) {
    const s = await page.evaluate(readState);
    if (s && !s.missing) {
      const matched = s.texts.filter((t) => step.re.test(t));
      const p = Number(s.phase);
      if (!byPhase.has(p)) byPhase.set(p, { phase: p, counters: matched, fillW: s.fillW, modelStrokes: s.modelStrokes });
      if (byPhase.size >= step.maxPhase + 1) break;
    }
    await sleep(140);
  }
  const recs = [...byPhase.values()];
  return {
    recs,
    counters: [...new Set(recs.flatMap((r) => r.counters))],
    fillW: [...new Set(recs.flatMap((r) => r.fillW))],
    modelStrokes: [...new Set(recs.flatMap((r) => r.modelStrokes))],
  };
}

try {
  for (const step of steps) {
    for (const view of views) {
      for (const entry of ['direct', 'previous']) {
        const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
        await page.goto(`${base}/voxt/ch/file-transcription/`);
        await page.evaluate(`localStorage.setItem('lang','${view.lang}'); localStorage.setItem('deep','0');`);
        if (entry === 'direct') {
          await page.goto(`${base}/voxt/ch/file-transcription/?step=${step.n}`);
        } else {
          await page.goto(`${base}/voxt/ch/file-transcription/?step=${step.n - 1}`);
          await sleep(1200);
          await page.press('ArrowRight');
        }
        await sleep(600);
        const res = await sample(page, step);
        const st = { counters: res.counters, fillW: res.fillW, modelStrokes: res.modelStrokes };
        const ok = res.recs.length >= 2 && step.check(st);
        report.push({ step: step.n, view: view.name, entry, ok, phases: res.recs.map((r) => r.phase), st });
        if (!ok) failures.push({ step: step.n, view: view.name, entry, st, phases: res.recs.map((r) => r.phase) });
        if (view.name === 'en-desktop') {
          const dir = join(out, `s${step.n}-${view.name}-${entry}`);
          mkdirSync(dir, { recursive: true });
          for (const r of res.recs.slice(0, 3)) {
            try { writeFileSync(join(dir, `p${r.phase}.png`), await page.screenshot()); } catch {}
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
for (const r of report) console.log(`${r.step} ${r.view} ${r.entry}: ${r.ok ? 'OK' : 'FAIL'} phases=${JSON.stringify(r.phases)} counters=${JSON.stringify(r.st.counters)} fillW=${JSON.stringify(r.st.fillW)} strokes=${JSON.stringify(r.st.modelStrokes)}`);
console.log(`\n${failures.length} failures`);
process.exit(failures.length ? 1 : 0);
