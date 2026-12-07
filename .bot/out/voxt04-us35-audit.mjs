// Voxt-04 return points: Ch.4 Steps 3 and 5 must change the same object, not only
// reveal more cards. Step 3 now replaces each draft inside one live box; Step 5 turns
// the two split rows into text and moves both into one join bar.
// Matrix: English desktop, Chinese desktop and Chinese 390 px, each reached by
// `?step=N` directly and by starting on the previous step then pressing ArrowRight.
// Each combo samples every mechanism phase and records the visible texts, their
// geometry, the minimum visible font size and the text-overlap/out-of-bounds counts.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4820/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/voxt04-us35-audit';
mkdirSync(out, { recursive: true });
const views = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];
const STEPS = [3, 5];

const read = `(() => {
  const root = document.querySelector('.viz');
  if (!root) return { missing: true };
  const svg = root.querySelector('svg');
  const box = svg.getBoundingClientRect();
  const visible = (el) => {
    if (!el.textContent.trim()) return false;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const st = getComputedStyle(node);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) < 0.01) return false;
    }
    const r = el.getBoundingClientRect();
    return r.width > 0 && r.height > 0;
  };
  const texts = [...svg.querySelectorAll('text')].filter(visible).map((el) => {
    const r = el.getBoundingClientRect();
    const ctm = el.getScreenCTM();
    const size = ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : null;
    const fill = getComputedStyle(el).fill;
    return {
      text: el.textContent.trim().replace(/\\s+/g, ' '),
      x: Math.round((r.left - box.left) * 1000) / 1000,
      y: Math.round((r.top - box.top) * 1000) / 1000,
      w: Math.round(r.width * 1000) / 1000,
      h: Math.round(r.height * 1000) / 1000,
      size: size === null ? null : Math.round(size * 1000) / 1000,
      fill,
      struck: getComputedStyle(el).textDecorationLine.includes('line-through'),
    };
  });
  const lines = [...svg.querySelectorAll('line')].map((el) => {
    const r = el.getBoundingClientRect();
    return {
      x1: Math.round((r.left - box.left) * 1000) / 1000,
      y1: Math.round((r.top - box.top) * 1000) / 1000,
      x2: Math.round((r.right - box.left) * 1000) / 1000,
      y2: Math.round((r.bottom - box.top) * 1000) / 1000,
      stroke: getComputedStyle(el).stroke,
    };
  });
  let overlaps = 0;
  for (let i = 0; i < texts.length; i++) {
    for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j];
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 1 && oy > 1) overlaps++;
    }
  }
  const outOfBounds = texts.filter((t) => t.x < -1 || t.x + t.w > box.width + 1).length;
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent?.trim() ?? null,
    texts,
    lines,
    overlaps,
    outOfBounds,
    minFont: texts.filter((t) => t.size !== null).length ? Math.min(...texts.filter((t) => t.size !== null).map((t) => t.size)) : null,
    small: texts.filter((t) => t.size !== null && t.size < 10).map((t) => ({ text: t.text.slice(0, 40), size: t.size })),
  };
})()`;

const has = (snap, re) => snap.texts.some((t) => re.test(t.text));
const find = (snap, re) => snap.texts.find((t) => re.test(t.text)) ?? null;

async function sample(page, step, ms = 8200) {
  const seen = new Map();
  const end = Date.now() + ms;
  let last = null;
  while (Date.now() < end) {
    const s = await page.evaluate(read);
    if (s && !s.missing && s.step === step - 1) {
      last = s;
      seen.set(s.phase, s);
    }
    await sleep(60);
  }
  return { seen, last };
}

const problemsFor = (step, seen) => {
  const p = [];
  const get = (n) => seen.get(n) ?? null;
  if (step === 3) {
    const s0 = get(0), s1 = get(1), s2 = get(2), s3 = get(3), s4 = get(4);
    if (!s0 || !s1 || !s2 || !s3 || !s4) return [`missed phase(s): ${[0, 1, 2, 3, 4].filter((n) => !get(n)).join(',')}`];
    if (!has(s0, /LIVE DRAFT|实时草稿/)) p.push('phase 0 missing the one live-draft box label');
    if (has(s0, /“Good”/)) p.push('phase 0 already shows a draft');
    if (!has(s1, /“Good”/) || has(s1, /“Good mor”/)) p.push('phase 1 is not exactly the first draft Good');
    if (!has(s2, /“Good”/) || !has(s2, /“Good mor”/)) p.push('phase 2 does not keep Good and add Good mor in the same box');
    if (!has(s3, /“Good morning”/) || !has(s3, /“Good mor”/)) p.push('phase 3 does not replace Good mor with Good morning in the box');
    if (!has(s4, /FINISH|最终文字/) || !has(s4, /“Good morning\.”/)) p.push('phase 4 missing the final text card');
    const labels4 = s4.texts.filter((t) => /LIVE DRAFT|实时草稿/.test(t.text)).length;
    if (labels4 !== 1) p.push(`expected one live-draft box label in phase 4, found ${labels4}`);
    const box = find(s4, /LIVE DRAFT|实时草稿/);
    const d3 = find(s3, /“Good morning”/);
    if (box && d3 && (d3.x < box.x - 200 || d3.x + d3.w > box.x + box.w + 200)) p.push('draft text drifts far outside the live box');
  }
  if (step === 5) {
    const s0 = get(0), s1 = get(1), s2 = get(2), s3 = get(3), s4 = get(4);
    if (!s0 || !s1 || !s2 || !s3 || !s4) return [`missed phase(s): ${[0, 1, 2, 3, 4].filter((n) => !get(n)).join(',')}`];
    if (!has(s0, /PIECE 1|第 1 块/) || !has(s0, /PIECE 2|第 2 块/)) p.push('phase 0 missing the two piece labels');
    if (has(s0, /“Good”/)) p.push('phase 0 already shows text');
    if (!has(s1, /“Good”/) || has(s1, /“morning\.”/)) p.push('phase 1 is not exactly the first piece text');
    const g1 = find(s1, /“Good”/), g2 = find(s2, /“Good”/);
    if (!g1 || !g2) p.push('phase 2 missing the piece texts');
    if (!has(s2, /“morning\.”/)) p.push('phase 2 missing the second piece text');
    const m2 = find(s2, /“morning\.”/);
    const g3 = find(s3, /“Good”/), m3 = find(s3, /“morning\.”/);
    if (g1 && g3 && g3.y <= g1.y + 20) p.push('Good did not move down into the join bar');
    if (m2 && m3 && m3.y <= m2.y + 20) p.push('morning. did not move down into the join bar');
    if (!has(s3, /SAME TWO TEXTS|两份文字/)) p.push('phase 3 missing the one-bar label');
    if (!has(s4, /JOINED FINAL TEXT|合并后的文字/) || !has(s4, /“Good morning\.”/)) p.push('phase 4 missing the joined text');
    if (!has(s4, /\+1/) || !has(s4, /space|空格/)) p.push('phase 4 missing the one inserted space');
  }
  return p;
};

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const cases = [];
let failures = 0;
try {
  for (const view of views) {
    for (const step of STEPS) {
      for (const entry of ['direct', 'previous']) {
        const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
        const open = async (u) => {
          await page.goto(u);
          await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
          await page.goto(u);
        };
        const url = `${base}/voxt/ch/speech-recognition-routes/?step=${step}`;
        if (entry === 'direct') {
          await open(url);
        } else {
          await open(`${base}/voxt/ch/speech-recognition-routes/?step=${step - 1}`);
          await sleep(1200);
          await page.press('ArrowRight');
        }
        const { seen, last } = await sample(page, step);
        if (last) writeFileSync(`${out}/s${step}-${view.name}-${entry}-p${last.phase}.png`, await page.screenshot());
        await page.close();

        const problems = problemsFor(step, seen);
        const phases = [...seen.keys()].sort((a, b) => a - b);
        const final = seen.get(Math.max(...phases));
        if (final && final.small.length) problems.push(`visible text below 10 CSS px: ${JSON.stringify(final.small.slice(0, 4))}`);
        if (final && final.overlaps) problems.push(`${final.overlaps} text overlap(s)`);
        if (final && final.outOfBounds) problems.push(`${final.outOfBounds} text run(s) past the SVG edge`);
        if (problems.length) failures++;
        cases.push({
          view: view.name, lang: view.lang, width: view.width, entry, step,
          counter: last?.counter ?? null,
          phases,
          mechanism: phases.map((n) => {
            const s = seen.get(n);
            return {
              phase: n,
              drafts: s.texts.filter((t) => /“/.test(t.text)).map((t) => t.text),
              keyTexts: s.texts.filter((t) => /LIVE DRAFT|实时草稿|PIECE|第 [12] 块|JOINED|合并后|SAME TWO|两份文字|FINISH|最终文字|\+1/.test(t.text)).map((t) => t.text),
            };
          }),
          minFont: final?.minFont ?? null,
          overlaps: final?.overlaps ?? null,
          outOfBounds: final?.outOfBounds ?? null,
          problems,
        });
      }
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

writeFileSync(`${out}/report.json`, JSON.stringify({ failures, cases }, null, 2));
console.log(JSON.stringify({ failures, cases: cases.map((c) => ({ s: c.step, view: c.view, entry: c.entry, counter: c.counter, phases: c.phases, problems: c.problems })) }, null, 2));
if (failures) process.exit(1);
