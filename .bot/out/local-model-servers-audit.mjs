// Local model servers (Voxt Ch. 31): two mechanism states per step.
// Views: English desktop, Chinese desktop, Chinese 390 phone. Entries: ?step=N and previous→ArrowRight.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4388/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/local-model-servers-audit';
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/local-model-servers/`;
const FINAL = [4, 5, 5, 5];
const views = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];
const entries = ['direct', 'previous'];

const readState = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!root || !svg) return { missing: true };
  const vb = svg.viewBox.baseVal;
  const visible = (el) => {
    if (!el.textContent.trim() || el.closest('foreignObject')) return false;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) < 0.01) return false;
    }
    return el.getBoundingClientRect().width > 0;
  };
  const texts = [...svg.querySelectorAll('text')].filter(visible).filter((el) => !el.classList.contains('loops'));
  const boxes = texts.map((el) => {
    const b = el.getBBox();
    return { txt: el.textContent.trim().slice(0, 80), l: b.x, t: b.y, r: b.x + b.width, b: b.y + b.height };
  });
  const outside = boxes.filter((b) => b.l < -0.5 || b.r > vb.width + 0.5 || b.t < -0.5 || b.b > vb.height + 0.5);
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const w = Math.min(boxes[i].r, boxes[j].r) - Math.max(boxes[i].l, boxes[j].l);
    const h = Math.min(boxes[i].b, boxes[j].b) - Math.max(boxes[i].t, boxes[j].t);
    if (w > 0.4 && h > 0.4) overlaps.push({ a: boxes[i].txt, b: boxes[j].txt, w: +w.toFixed(2), h: +h.toFixed(2) });
  }
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    final: Number(root.getAttribute('data-animation-final-phase')),
    lang: document.documentElement.dataset.lang,
    counter: (document.querySelector('.counter')?.textContent ?? '').replace(/\\s+/g, ' ').trim(),
    boxes, lines: boxes.map((b) => b.txt), outside, overlaps,
  };
})()`;

const browser = await launch({ width: 1440, height: 900 });
const runs = [];
try {
  for (const view of views) {
    for (const entry of entries) {
      for (let n = 1; n <= 4; n++) {
        if (n === 1 && entry === 'previous') continue; // step 1 has no previous step
        const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
        await page.goto(chapter);
        await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
        if (entry === 'direct') await page.goto(`${chapter}?step=${n}`);
        else {
          await page.goto(`${chapter}?step=${n === 1 ? 1 : n - 1}`);
          await sleep(500);
          if (n > 1) await page.press('ArrowRight');
        }
        await sleep(300);
        const states = [];
        let last = -1;
        const deadline = Date.now() + 14000;
        while (Date.now() < deadline) {
          let st = await page.evaluate(readState);
          if (st.missing) break;
          if (st.phase !== last) {
            last = st.phase;
            await sleep(320);
            st = await page.evaluate(readState);
            if (!states.some((s) => s.phase === st.phase)) {
              states.push(st);
              writeFileSync(`${out}/${view.name}-${entry}-s${n}-p${st.phase}.png`, await page.screenshot());
              if (st.phase === FINAL[n - 1]) break;
            }
          }
          await sleep(70);
        }
        await page.close();
        const fails = [];
        const first = states.find((s) => s.phase === 0);
        const final = states.find((s) => s.phase === FINAL[n - 1]);
        if (!first) fails.push('no phase 0');
        if (!final) fails.push(`no final phase ${FINAL[n - 1]}`);
        if (first && final) {
          if (first.step !== n - 1 || final.step !== n - 1) fails.push(`step ${final.step} != ${n - 1}`);
          if (final.final !== FINAL[n - 1]) fails.push(`final attr ${final.final}`);
          const added = final.lines.filter((l) => !first.lines.includes(l));
          const removed = first.lines.filter((l) => !final.lines.includes(l));
          if (!added.length && !removed.length) fails.push('no text changed between phase 0 and final');
          if (first.outside.length || final.outside.length) fails.push('text outside the stage');
          if (first.overlaps.length || final.overlaps.length) fails.push('overlapping text');
        }
        if (view.lang === 'zh' && final && !/[一-龥]/.test(final.lines.join(''))) fails.push('not Chinese');
        runs.push({ view: view.name, entry, step: n, phases: states.map((s) => s.phase), fails });
      }
    }
  }
} finally {
  await browser.close();
}
const failures = runs.flatMap((r) => r.fails.map((f) => `${r.view}/${r.entry}/s${r.step}: ${f}`));
writeFileSync(`${out}/report.json`, JSON.stringify({ runs, failures }, null, 2));
console.log(JSON.stringify({ runs: runs.length, failures }, null, 2));
if (failures.length) process.exit(1);
