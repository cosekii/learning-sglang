// Voxt 03 Steps 5-6 (high-pass, VAD) phase-by-phase mechanism audit.
// Needs the dev server on 4321. Run: node .bot/out/voxt03-steps56-audit.mjs
// Matrix: 2 steps x {en-desktop, zh-desktop, zh-390} x {direct, previous}
// entry. Each step is captured at every phase, not only the last one.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt03-steps56-audit';
const chapter = `${base}/voxt/ch/microphone-to-voice-frames/`;
const SHOTS = process.env.SHOTS === '1';
const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];
const failures = [];
const rows = [];
mkdirSync(out, { recursive: true });

const readState = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!root || !svg) return { missing: true };
  const visible = (el) => {
    if (!el.textContent.trim()) return false;
    for (let n = el; n && n !== svg; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden') return false;
    }
    return true;
  };
  const texts = [...svg.querySelectorAll('text')].filter(visible);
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
  const paths = [...svg.querySelectorAll('path')].filter((el) => !el.closest('marker'))
    .map((el) => el.getAttribute('d'));
  const bars = [...svg.querySelectorAll('rect')].filter((el) => el.getAttribute('rx') === '4')
    .map((el) => ({
      fill: el.getAttribute('fill'),
      dash: el.getAttribute('stroke-dasharray'),
      opacity: el.getAttribute('opacity'),
    }));
  const brackets = [...svg.querySelectorAll('path')]
    .filter((el) => el.getAttribute('fill') === 'none' && el.getAttribute('stroke') === 'var(--accent)' && /^M[\\d.]+,[\\d.]+ L[\\d.]+,[\\d.]+ L[\\d.]+,[\\d.]+ L[\\d.]+,[\\d.]+$/.test(el.getAttribute('d') || ''))
    .map((el) => el.getAttribute('d'));
  return {
    step: root.getAttribute('data-animation-step'),
    phase: Number(root.getAttribute('data-animation-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    lang: document.documentElement.dataset.lang,
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
    overlaps, overflow, paths, bars, brackets,
    amberLine: [...svg.querySelectorAll('line')].some((el) => el.getAttribute('stroke') === 'var(--gen)' && el.getAttribute('stroke-dasharray')),
    cursor: [...svg.querySelectorAll('rect')].some((el) => el.getAttribute('opacity') === '0.08'),
  };
})()`;

const waitPhase = async (page, target, step) => {
  const deadline = Date.now() + 9000;
  while (Date.now() < deadline) {
    const st = await page.evaluate(readState);
    if (Number(st.step) === step && st.phase === target) return st;
    await sleep(120);
  }
  throw new Error(`phase ${target} of step index ${step} not reached`);
};
const span = (d) => {
  const n = d.match(/-?[\d.]+/g).map(Number);
  return Math.abs(n[4] - n[2]);
};

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
try {
  for (const step of [5, 6]) {
    for (const view of views) {
      for (const entry of ['direct', 'previous']) {
        const name = `${view.name}-${entry}-s${step}`;
        const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
        await page.goto(chapter);
        await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
        if (entry === 'direct') {
          await page.goto(`${chapter}?step=${step}`);
        } else {
          await page.goto(`${chapter}?step=${step - 1}`);
          await sleep(1200);
          await page.press('ArrowRight');
        }
        const states = [];
        for (let p = 0; p <= 5; p++) {
          const st = await waitPhase(page, p, step - 1);
          states.push(st);
          if (SHOTS) writeFileSync(join(out, `${name}-p${p}.png`), await page.screenshot());
        }
        await page.close();
        const first = states[0], last = states[5];
        if (first.missing) { failures.push(`${name}: viz missing`); continue; }
        if (Number(last.step) !== step - 1) failures.push(`${name}: step attr ${last.step} != ${step - 1}`);
        if (!last.counter?.startsWith(`0${step} /`)) failures.push(`${name}: counter "${last.counter}"`);
        if (last.lang !== view.lang) failures.push(`${name}: lang ${last.lang}`);
        for (let p = 0; p <= 5; p++) {
          const st = states[p];
          const tag = `${name}-p${p}`;
          if (view.name !== 'zh-390' && st.minFont !== null && st.minFont < 10) failures.push(`${tag}: minFont ${st.minFont}`);
          if (st.overlaps.length) failures.push(`${tag}: overlaps ${JSON.stringify(st.overlaps.slice(0, 3))}`);
          if (st.overflow.length) failures.push(`${tag}: overflow ${JSON.stringify(st.overflow.slice(0, 3))}`);
        }

        if (step === 5) {
          const [p0, p1, p2, p3, , p5] = states.map((s) => s.paths);
          if (p0.length !== 1) failures.push(`${name}: phase 0 wave paths ${p0.length}`);
          if (p1.length !== 2 || new Set(p1).size !== 1) failures.push(`${name}: after copy not at same height (${JSON.stringify(p1)})`);
          if (p2.length !== 2 || new Set(p2).size !== 2) failures.push(`${name}: copy did not shrink at phase 2`);
          if (p3.length !== 2 || new Set(p3).size !== 2) failures.push(`${name}: copy did not shrink at phase 3`);
          if (!(p0[0] === p1[0] && p1[0] === p2[0] && p2[0] === p3[0])) failures.push(`${name}: before wave changed during filtering`);
          if (p2[1] === p3[1]) failures.push(`${name}: copy height frozen between phases 2 and 3`);
          if (p5.length !== 4 || new Set(p5).size !== 3) failures.push(`${name}: final waves ${p5.length}/${new Set(p5).size} (want 4 paths, 3 heights)`);
          rows.push({ name, step, copyFull: true, shrink: [p2[1] !== p3[1]], finalPaths: p5.length });
        }

        if (step === 6) {
          if (states[0].amberLine) failures.push(`${name}: threshold visible at phase 0`);
          if (!states[1].amberLine) failures.push(`${name}: threshold missing at phase 1`);
          if (states[0].cursor) failures.push(`${name}: cursor visible at phase 0`);
          for (const p of [2, 3, 4]) if (!states[p].cursor) failures.push(`${name}: cursor missing at phase ${p}`);
          if (last.cursor) failures.push(`${name}: cursor still visible at final phase`);
          if (states[1].bars.some((b) => b.dash === '3 3')) failures.push(`${name}: a slice skipped before the scan`);
          const skipped = last.bars.filter((b) => b.dash === '3 3').length;
          const kept = last.bars.filter((b) => b.fill === 'var(--accent-soft)').length;
          if (skipped !== 2) failures.push(`${name}: final skipped ${skipped}, want 2`);
          if (kept !== 4) failures.push(`${name}: final kept ${kept}, want 4`);
          const spans = [2, 3, 4].map((p) => Math.max(0, ...states[p].brackets.map(span)));
          if (!spans[0]) failures.push(`${name}: bracket missing after the first kept slice`);
          if (!(spans[1] > spans[0] && spans[2] > spans[1])) failures.push(`${name}: bracket did not grow ${JSON.stringify(spans)}`);
          const phaseChanges = states.map((s) => s.bars.map((b) => b.fill + b.dash).join('|') + s.brackets.join('|'));
          for (let p = 2; p <= 4; p++) if (phaseChanges[p] === phaseChanges[p - 1]) failures.push(`${name}: no object change from phase ${p - 1} to ${p}`);
          rows.push({ name, step, kept, skipped, bracketSpans: spans, minFont: last.minFont });
        }
      }
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}
writeFileSync(join(out, 'report.json'), JSON.stringify({ rows, failures }, null, 2));
console.log(`rows: ${rows.length}, failures: ${failures.length}`);
for (const f of failures) console.log(`FAIL ${f}`);
