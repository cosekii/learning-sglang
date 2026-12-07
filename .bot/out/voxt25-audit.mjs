// Voxt 25 Step 4: mechanism states and text geometry for the zip's enclosing folder.
// Views: English desktop, Chinese desktop, Chinese 390 phone. Entries: ?step=4 and step 3 → ArrowRight.
// Saves early (phase 0) and final (phase 5) DOM state and screenshots for each run.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4388/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/voxt25-audit';
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/dictation-collection/`;
const FINAL = 5;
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
    return { txt: el.textContent.trim().slice(0, 70), l: b.x, t: b.y, r: b.x + b.width, b: b.y + b.height };
  });
  const outside = boxes.filter((b) => b.l < -0.5 || b.r > vb.width + 0.5 || b.t < -0.5 || b.b > vb.height + 0.5);
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    final: Number(root.getAttribute('data-animation-final-phase')),
    lang: document.documentElement.dataset.lang,
    W: vb.width, H: vb.height,
    lines: boxes.map((b) => b.txt), boxes, outside,
  };
})()`;

function overlaps(boxes) {
  const hits = [];
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const w = Math.min(boxes[i].r, boxes[j].r) - Math.max(boxes[i].l, boxes[j].l);
      const h = Math.min(boxes[i].b, boxes[j].b) - Math.max(boxes[i].t, boxes[j].t);
      if (w > 0.4 && h > 0.4) hits.push({ a: boxes[i].txt, b: boxes[j].txt, w: +w.toFixed(2), h: +h.toFixed(2) });
    }
  }
  return hits;
}

function checkStep4(st, label) {
  const fail = [];
  const has = (s) => st.lines.some((l) => l.includes(s));
  const early = st.phase === 0;
  if (st.step !== 3) fail.push(`step=${st.step}`);
  if (!has('PICK, PACK, SEND') && !has('挑一挑')) fail.push('title missing');
  if (early) {
    if (!has('Pack · 3 selected') && !has('打包 · 选 3 条')) fail.push('early Pack count');
    if (has('left out')) fail.push('early already shows left out');
    if (has('voxt-history-')) fail.push('early already shows the folder');
  } else {
    if (!has('Pack · 2 selected') && !has('打包 · 选 2 条')) fail.push('late Pack count');
    if (!has('voxt-history-<alias>-<time>/') && !has('voxt-history-<代号>-<时间>/')) fail.push('late folder line');
    if (!has('audio/<id>.wav') || !has('entries.jsonl') || !has('manifest.json')) fail.push('late zip parts');
    if (!has('NEVER IN THE ZIP') && !has('ZIP 里永远没有')) fail.push('late never-list');
  }
  const ov = overlaps(st.boxes);
  if (ov.length) fail.push(`overlaps: ${JSON.stringify(ov)}`);
  if (st.outside.length) fail.push(`outside: ${JSON.stringify(st.outside)}`);
  return { label, fail, phase: st.phase, lines: st.lines };
}

const browser = await launch({ width: 1440, height: 900 });
const runs = [];
try {
  for (const view of views) {
    for (const entry of entries) {
      const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
      await page.goto(chapter);
      await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
      if (entry === 'direct') {
        await page.goto(`${chapter}?step=4`);
      } else {
        await page.goto(`${chapter}?step=3`);
        await sleep(500);
        await page.press('ArrowRight');
      }
      await sleep(300);
      const states = [];
      let early = null;
      let last = -1;
      const deadline = Date.now() + 12000;
      while (Date.now() < deadline) {
        let st = await page.evaluate(readState);
        if (st.missing) break;
        if (st.phase !== last) {
          last = st.phase;
          await sleep(350);
          st = await page.evaluate(readState);
          if (!states.some((s) => s.phase === st.phase)) {
            states.push(st);
            if (st.phase === 0) {
              early = st;
              writeFileSync(`${out}/${view.name}-${entry}-early.png`, await page.screenshot());
            }
            if (st.phase === FINAL) {
              writeFileSync(`${out}/${view.name}-${entry}-final.png`, await page.screenshot());
              break;
            }
          }
        }
        await sleep(80);
      }
      await page.close();
      if (!early) throw new Error(`${view.name}/${entry}: no early phase`);
      const final = states.find((s) => s.phase === FINAL);
      if (!final) throw new Error(`${view.name}/${entry}: final phase not reached`);
      const a = checkStep4(early, `${view.name}/${entry}/early`);
      const b = checkStep4(final, `${view.name}/${entry}/final`);
      runs.push({ view: view.name, entry, phases: states.length, early: a, final: b });
    }
  }
} finally {
  await browser.close();
}

const failures = runs.flatMap((r) => [...r.early.fail.map((f) => `${r.early.label}: ${f}`), ...r.final.fail.map((f) => `${r.final.label}: ${f}`)]);
writeFileSync(`${out}/report.json`, JSON.stringify({ runs, failures }, null, 2));
console.log(JSON.stringify({ runs: runs.length, failures }, null, 2));
if (failures.length) process.exit(1);
