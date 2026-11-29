// Voxt 18 (snippets-and-triggers) animation matrix audit.
// Needs the dev server on 4321. Run: node .bot/out/voxt18-audit.mjs
// Matrix: 6 steps x {en-desktop, zh-desktop, zh-390} x {direct, previous-step}
// entries (step 1 has no previous). Every entry is captured at every phase.
// Checks identity (counter, data-animation-step/phase/final-phase), that a
// visible text value changes between the first mechanism phase and the final
// one, that the .motion-focus frame stays inside the viewBox at every phase,
// the phase->object order in Step 3 and Step 5, no text overlap, no SVG text
// overflow, and >=10 CSS px desktop fonts. Two PNGs per entry (first phase and
// final phase) are written beside this script.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt18-audit';
const chapter = `${base}/voxt/ch/snippets-and-triggers/`;
const STEPS = [1, 2, 3, 4, 5, 6];
const PHASE_COUNTS = [5, 5, 5, 5, 6, 5];
const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false, gateFont: true },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false, gateFont: true },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true, gateFont: false },
];
const failures = [];
const rows = [];
mkdirSync(out, { recursive: true });

const readState = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!root || !svg) return { missing: true };
  const vb = svg.viewBox.baseVal;
  const f = svg.querySelector('.motion-focus');
  const focus = f ? { x: +f.getAttribute('x'), y: +f.getAttribute('y'), w: +f.getAttribute('width'), h: +f.getAttribute('height') } : null;
  const texts = [...svg.querySelectorAll('text')].filter((el) => {
    if (!el.textContent.trim()) return false;
    if (/^(loops|循环)$/.test(el.textContent.trim())) return false;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden') return false;
    }
    return true;
  });
  const sizes = texts.map((el) => {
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
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent.trim().replace(/\\s+/g, ' '),
    lang: document.documentElement.dataset.lang,
    W: vb.width, H: vb.height, focus,
    texts: texts.map((el) => el.textContent.trim()),
    minFont: sizes.length ? Math.round(Math.min(...sizes) * 1000) / 1000 : null,
    overlaps, overflow,
  };
})()`;

const focusTop = (state, s) => {
  // Expected frame tops for the two steps the coordinator flagged.
  const phone = state.W < 400;
  const map = {
    3: phone ? { 2: 382, 3: 286 } : { 2: 358, 3: 280 },
    5: phone ? { 4: 172, 5: 306 } : { 4: 178, 5: 260 },
  };
  return map[s]?.[state.phase];
};

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
try {
  for (const s of STEPS) {
    for (const view of views) {
      for (const entry of s > 1 ? ['direct', 'previous'] : ['direct']) {
        const name = `${view.name}-${entry}-s${s}`;
        const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
        await page.goto(chapter);
        await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
        if (entry === 'direct') await page.goto(`${chapter}?step=${s}`);
        else {
          await page.goto(`${chapter}?step=${s - 1}`);
          await sleep(1200);
          await page.press('ArrowRight');
        }
        // Wait for hydration and the step URL/ArrowRight to land before sampling.
        for (let i = 0; i < 40; i++) {
          const at = await page.evaluate(`document.querySelector('.viz')?.getAttribute('data-animation-step')`);
          if (String(at) === String(s - 1)) break;
          await sleep(100);
        }
        const states = [];
        let last = -1;
        const deadline = Date.now() + 9500;
        while (Date.now() < deadline) {
          const st = await page.evaluate(readState);
          if (st.missing) { failures.push(`${name}: viz missing`); break; }
          if (st.phase !== last) {
            last = st.phase;
            states.push(st);
            if (states.length === 1 || st.phase === st.finalPhase) {
              writeFileSync(join(out, `${name}-p${st.phase}.png`), await page.screenshot());
            }
          }
          if (st.phase === st.finalPhase) break;
          await sleep(120);
        }
        await page.close();
        if (!states.length) { failures.push(`${name}: no states`); continue; }

        const tag = (st) => `${name}@p${st.phase}`;
        for (const st of states) {
          if (Number(st.step) !== s - 1) failures.push(`${tag(st)}: step attr ${st.step} != ${s - 1}`);
          if (!st.counter?.startsWith(`0${s} /`)) failures.push(`${tag(st)}: counter "${st.counter}"`);
          if (st.lang !== view.lang) failures.push(`${tag(st)}: lang ${st.lang}`);
          if (st.finalPhase !== PHASE_COUNTS[s - 1] - 1) failures.push(`${tag(st)}: finalPhase ${st.finalPhase} != ${PHASE_COUNTS[s - 1] - 1}`);
          if (view.gateFont && st.minFont !== null && st.minFont < 10) failures.push(`${tag(st)}: minFont ${st.minFont}`);
          if (st.overlaps.length) failures.push(`${tag(st)}: overlaps ${JSON.stringify(st.overlaps.slice(0, 3))}`);
          if (st.overflow.length) failures.push(`${tag(st)}: overflow ${JSON.stringify(st.overflow.slice(0, 3))}`);
          if (!st.focus) failures.push(`${tag(st)}: no .motion-focus`);
          else {
            const f = st.focus;
            if (f.x < 0 || f.y < 0 || f.x + f.w > st.W + 0.5 || f.y + f.h > st.H + 0.5)
              failures.push(`${tag(st)}: focus outside viewBox ${JSON.stringify(f)} in ${st.W}x${st.H}`);
            const want = focusTop(st, s);
            if (want !== undefined && Math.abs(f.y - want) > 10)
              failures.push(`${tag(st)}: focus top ${f.y} not at ${want}`);
          }
        }
        const seen = new Set(states.map((st) => st.phase));
        for (let p = 0; p <= PHASE_COUNTS[s - 1] - 1; p++) if (!seen.has(p)) failures.push(`${name}: phase ${p} never captured`);
        const first = states.find((st) => st.phase >= 1) ?? states[0];
        const final = states[states.length - 1];
        const a = new Set(first.texts), z = new Set(final.texts);
        const changed = [...z].filter((x) => !a.has(x)).concat([...a].filter((x) => !z.has(x)));
        if (!changed.length) failures.push(`${name}: no visible text change between p${first.phase} and p${final.phase}`);
        rows.push({ name, phases: states.length, first: first.phase, final: final.phase, changed: changed.length, minFont: Math.min(...states.map((st) => st.minFont ?? 99)) });
      }
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}
writeFileSync(join(out, 'report.json'), JSON.stringify({ rows, failures }, null, 2));
console.log(`entries: ${rows.length}, states: ${rows.reduce((n, r) => n + r.phases, 0)}, failures: ${failures.length}`);
for (const f of failures) console.log(`FAIL ${f}`);
console.log(`min desktop font: ${Math.min(...rows.filter((r) => !r.name.includes('390')).map((r) => r.minFont))}`);
