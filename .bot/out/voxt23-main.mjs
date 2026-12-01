// Voxt-23 main phase matrix for RewriteTranslate (Voxt Ch.17).
// The matrix fixed at 5be99db: 3 views (en/zh desktop, zh 390) x 6 steps direct
// + previous-step entry for steps 2-6 in all three views = 33 entries, 189 phases.
// Every text node counts, including the LoopProgress "loops"/"循环" label.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt23-main';
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/rewrite-and-translate/`;
const PHASE_COUNTS = [5, 9, 5, 5, 5, 5];
const views = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];

const readState = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!root || !svg) return { missing: true };
  const svgRect = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter((el) => {
    if (!el.textContent.trim()) return false;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.01) return false;
    }
    return el.getBoundingClientRect().width > 0;
  });
  const boxes = texts.map((el) => ({ el, b: el.getBBox(), rect: el.getBoundingClientRect() }));
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i].rect, b = boxes[j].rect;
    if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1)
      overlaps.push([boxes[i].el.textContent.trim().slice(0, 28), boxes[j].el.textContent.trim().slice(0, 28)]);
  }
  const overflow = boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1)
    .map(({ el }) => el.textContent.trim().slice(0, 40));
  const sizeOf = (el) => { const ctm = el.getScreenCTM(); return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 99; };
  const content = texts.filter((el) => !/^(loops|循环)$/.test(el.textContent.trim()));
  const loopText = texts.filter((el) => /^(loops|循环)$/.test(el.textContent.trim()));
  const minFont = content.length ? Math.min(...content.map(sizeOf)) : 99;
  const loopFont = loopText.length ? Math.min(...loopText.map(sizeOf)) : null;
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    lang: document.documentElement.dataset.lang,
    minFont, loopFont, overlaps, overflow,
  };
})()`;

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const states = [];
const incomplete = [];
try {
  for (const view of views) {
    for (let step = 1; step <= 6; step++) {
      for (const entry of step > 1 ? ['direct', 'previous'] : ['direct']) {
        const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
        await page.goto(chapter);
        await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
        if (entry === 'direct') {
          await page.goto(`${chapter}?step=${step}`);
        } else {
          await page.goto(`${chapter}?step=${step - 1}`);
          await sleep(1200);
          await page.press('ArrowRight');
        }
        const seen = new Set();
        let last = -1;
        const deadline = Date.now() + 14000;
        while (Date.now() < deadline) {
          let st = await page.evaluate(readState);
          if (st.missing) break;
          if (st.phase !== last) {
            last = st.phase;
            await sleep(420);
            st = await page.evaluate(readState);
            if (!seen.has(st.phase)) {
              seen.add(st.phase);
              states.push({ view: view.name, entry, ...st });
            }
          }
          if (st.phase === PHASE_COUNTS[step - 1] - 1) break;
          await sleep(90);
        }
        const want = PHASE_COUNTS[step - 1];
        if (seen.size !== want || last !== want - 1) incomplete.push({ view: view.name, entry, step, seen: [...seen].sort((a, b) => a - b), want, last });
        await page.close();
      }
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

const entries = views.length * 6 + views.length * 5;
const expectedPhases = views.length * PHASE_COUNTS.reduce((a, b) => a + b, 0) + views.length * PHASE_COUNTS.slice(1).reduce((a, b) => a + b, 0);
const failures = [];
let minFont = 99;
for (const st of states) {
  const tag = `${st.view}-${st.entry}-s${st.step + 1}-p${st.phase}`;
  if (st.overlaps.length) failures.push(`${tag}: text overlap ${JSON.stringify(st.overlaps)}`);
  if (st.overflow.length) failures.push(`${tag}: svg text overflow ${JSON.stringify(st.overflow)}`);
  if (st.minFont < 10) failures.push(`${tag}: min font ${st.minFont}`);
  minFont = Math.min(minFont, st.minFont);
}
const report = { entries, expectedEntries: 33, phaseStates: states.length, expectedPhases, failures, incomplete, minFont, states };
writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ entries, expectedEntries: 33, phaseStates: states.length, expectedPhases, failures: failures.length, incomplete: incomplete.length, minFont, first: failures.slice(0, 8) }, null, 2));
if (failures.length || incomplete.length || entries !== 33 || states.length !== 189) process.exit(1);
