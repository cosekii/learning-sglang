// Voxt-04 return points, second pass. Ch.4 Step 3 must rewrite ONE draft slot
// and let Final replace that slot, not accumulate three rows. Step 5 must carry
// over Step 4's split rows (same 81-bar series, same cut, same coordinates) and
// turn them into text before joining.
// Matrix: English desktop, Chinese desktop and Chinese 390 px, each reached by
// `?step=N` directly and by starting on the previous step then pressing ArrowRight.
// Every mechanism phase is sampled; the settled p0/p2/p4 states are screenshotted.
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

const read = `(() => {
  const root = document.querySelector('.viz');
  if (!root) return { missing: true };
  const svg = root.querySelector('svg');
  if (!svg) return { missing: true };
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
    return {
      text: el.textContent.trim().replace(/\\s+/g, ' '),
      slot: el.getAttribute('data-slot'),
      x: Math.round((r.left - box.left) * 1000) / 1000,
      y: Math.round((r.top - box.top) * 1000) / 1000,
      w: Math.round(r.width * 1000) / 1000,
      h: Math.round(r.height * 1000) / 1000,
      size: size === null ? null : Math.round(size * 1000) / 1000,
      fill: getComputedStyle(el).fill,
    };
  });
  const bars = [...svg.querySelectorAll('line')].filter((el) => getComputedStyle(el).strokeLinecap === 'round').map((el) => {
    const r = el.getBoundingClientRect();
    return {
      x: Math.round(((r.left + r.right) / 2 - box.left) * 1000) / 1000,
      y: Math.round(((r.top + r.bottom) / 2 - box.top) * 1000) / 1000,
      h: Math.round(r.height * 1000) / 1000,
      stroke: getComputedStyle(el).stroke,
    };
  }).sort((a, b) => a.y - b.y || a.x - b.x);
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) {
    for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j];
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 1 && oy > 1) overlaps.push([a.text, b.text]);
    }
  }
  const outOfBounds = texts.filter((t) => t.x < -1 || t.x + t.w > box.width + 1).map((t) => t.text);
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    counter: document.querySelector('.counter')?.textContent?.trim() ?? null,
    texts, bars, overlaps, outOfBounds,
    minFont: texts.filter((t) => t.size !== null).length ? Math.min(...texts.filter((t) => t.size !== null).map((t) => t.size)) : null,
    small: texts.filter((t) => t.size !== null && t.size < 10).map((t) => ({ text: t.text.slice(0, 40), size: t.size })),
  };
})()`;

const has = (snap, re) => snap.texts.some((t) => re.test(t.text));
const find = (snap, re) => snap.texts.find((t) => re.test(t.text)) ?? null;
const slotOf = (snap) => snap.texts.filter((t) => t.slot === 'draft');

async function waitPhase(page, stepIndex, k, ms = 14000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const s = await page.evaluate(read);
    if (s && !s.missing && s.step === stepIndex && s.phase === k) {
      await sleep(700);
      const t = await page.evaluate(read);
      if (t && !t.missing && t.step === stepIndex && t.phase === k) return t;
    }
    await sleep(50);
  }
  return null;
}

async function openStep(page, view, slug, step, entry) {
  const u = `${base}/voxt/ch/${slug}/?step=${step}`;
  await page.goto(u);
  await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
  if (entry === 'direct') {
    await page.goto(u);
  } else {
    await page.goto(`${base}/voxt/ch/${slug}/?step=${step - 1}`);
    await sleep(1200);
    await page.press('ArrowRight');
  }
}

const sameBars = (a, b) => {
  if (a.length !== b.length) return `bar count ${a.length} vs ${b.length}`;
  for (let i = 0; i < a.length; i++) {
    if (Math.abs(a[i].x - b[i].x) > 0.75 || Math.abs(a[i].y - b[i].y) > 0.75) {
      return `bar ${i} at (${a[i].x},${a[i].y}) vs (${b[i].x},${b[i].y})`;
    }
  }
  return null;
};

const problemsFor = (step, seen, step4Final) => {
  const p = [];
  for (const n of [0, 1, 2, 3, 4]) if (!seen.get(n)) p.push(`missed phase ${n}`);
  if (p.length) return p;
  const s0 = seen.get(0), s1 = seen.get(1), s2 = seen.get(2), s3 = seen.get(3), s4 = seen.get(4);
  if (step === 3) {
    if (!has(s0, /LIVE DRAFT|实时草稿/)) p.push('phase 0 missing the one live-draft box label');
    if (slotOf(s0).length) p.push('phase 0 already has a draft slot');
    const slots = [s1, s2, s3, s4].map(slotOf);
    if (slots.some((v) => v.length !== 1)) p.push(`draft slot count per phase: ${slots.map((v) => v.length).join(',')}`);
    if (slots.every((v) => v.length === 1)) {
      const [a, b, c, d] = slots.map((v) => v[0]);
      const xs = [a, b, c, d].map((t) => t.x + t.w / 2), ys = [a, b, c, d].map((t) => t.y);
      if (Math.max(...xs) - Math.min(...xs) > 0.75 || Math.max(...ys) - Math.min(...ys) > 0.75) p.push('the draft slot moved between phases');
      if (!/^“Good”$/.test(a.text)) p.push(`phase 1 slot is ${a.text}`);
      if (!/^“Good mor”$/.test(b.text)) p.push(`phase 2 slot is ${b.text}`);
      if (!/^“Good morning”$/.test(c.text)) p.push(`phase 3 slot is ${c.text}`);
      if (!/^“Good morning\.”$/.test(d.text)) p.push(`phase 4 slot is ${d.text}`);
    }
    const draftLike = (s) => s.texts.filter((t) => /^“Good/.test(t.text)).length;
    for (let n = 1; n <= 4; n++) if (draftLike(seen.get(n)) !== 1) p.push(`phase ${n} shows ${draftLike(seen.get(n))} draft texts`);
    if (!has(s4, /FINAL · THE SAME BOX|最终文字 · 同一个框/)) p.push('phase 4 box label is not FINAL · THE SAME BOX');
    if (has(s4, /FINISH\s*→|单独的最终卡|separate final card/)) p.push('phase 4 still draws a separate final card');
  }
  if (step === 5) {
    if (!step4Final) p.push('no Step 4 final state to compare');
    else {
      const diff = sameBars(step4Final.bars, s0.bars);
      if (diff) p.push(`Step 5 phase 0 bars do not match Step 4 final: ${diff}`);
      const rowA = Math.min(...step4Final.bars.map((b) => b.y));
      const rowB = Math.max(...step4Final.bars.map((b) => b.y));
      const p1 = step4Final.bars.filter((b) => Math.abs(b.y - rowA) < 1).length;
      const p2 = step4Final.bars.filter((b) => Math.abs(b.y - rowB) < 1).length;
      const q1 = s0.bars.filter((b) => Math.abs(b.y - rowA) < 1).length;
      const q2 = s0.bars.filter((b) => Math.abs(b.y - rowB) < 1).length;
      if (p1 !== q1 || p2 !== q2) p.push(`per-piece bar counts ${p1}/${p2} vs ${q1}/${q2}`);
      if (s0.bars.some((b) => b.y > rowB + 1)) p.push('Step 5 phase 0 has a bar row Step 4 did not have');
    }
    if (!has(s0, /PIECE 1|第 1 块/) || !has(s0, /PIECE 2|第 2 块/)) p.push('phase 0 missing the two piece labels');
    if (has(s0, /“Good/)) p.push('phase 0 already shows text');
    const t1 = find(s1, /^“Good”$/), t2 = find(s2, /^“morning\.”$/);
    if (!t1) p.push('phase 1 missing the first piece text');
    if (!t2) p.push('phase 2 missing the second piece text');
    if (t1 && t2 && Math.abs(t1.y - t2.y) < 20) p.push('piece texts share one row before the join');
    const t1b = find(s3, /^“Good”$/), t2b = find(s3, /^“morning\.”$/);
    if (t1 && t1b && t1b.y <= t1.y + 20) p.push('Good did not move into the join bar');
    if (t2 && t2b && t2b.y <= t2.y + 20) p.push('morning. did not move into the join bar');
    if (!has(s3, /SAME TWO TEXTS|两份文字/)) p.push('phase 3 missing the one-bar label');
    if (!has(s4, /JOINED FINAL TEXT|合并后的文字/) || !has(s4, /“Good morning\.”/)) p.push('phase 4 missing the joined text');
    if (!has(s4, /\+1 SPACE|补 1 个空格/)) p.push('phase 4 missing the one inserted space');
  }
  return p;
};

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const cases = [];
let failures = 0;
try {
  for (const view of views) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
      const states = {};
      let step4Final = null;

      await openStep(page, view, 'speech-recognition-routes', 4, 'direct');
      step4Final = await waitPhase(page, 3, 9);
      if (!step4Final) failures++;

      for (const step of [3, 5]) {
        await openStep(page, view, 'speech-recognition-routes', step, entry);
        const seen = new Map();
        const geometry = [];
        for (const k of [0, 1, 2, 3, 4]) {
          const s = await waitPhase(page, step - 1, k);
          if (!s) { geometry.push({ phase: k, missing: true }); continue; }
          seen.set(k, s);
          if (k === 0 || k === 2 || k === 4) writeFileSync(`${out}/s${step}-${view.name}-${entry}-p${k}.png`, await page.screenshot());
          geometry.push({
            phase: k,
            counter: s.counter,
            draftSlot: slotOf(s).map((t) => ({ text: t.text, x: t.x, y: t.y })),
            draftTexts: s.texts.filter((t) => /^“Good/.test(t.text)).map((t) => t.text),
            keyTexts: s.texts.filter((t) => /LIVE DRAFT|实时草稿|FINAL ·|PIECE|第 [12] 块|JOINED|合并后|SAME TWO|两份文字|EACH SEND|每次 Send|FINISH/.test(t.text)).map((t) => t.text),
            barCount: s.bars.length,
            bars: s.bars,
            overlaps: s.overlaps,
            outOfBounds: s.outOfBounds,
            minFont: s.minFont,
            small: s.small,
          });
        }
        states[step] = geometry;

        const problems = problemsFor(step, seen, step4Final);
        for (const g of geometry) {
          if (g.overlaps && g.overlaps.length) problems.push(`phase ${g.phase} text overlap: ${JSON.stringify(g.overlaps.slice(0, 2))}`);
          if (g.outOfBounds && g.outOfBounds.length) problems.push(`phase ${g.phase} text past the SVG edge: ${JSON.stringify(g.outOfBounds.slice(0, 2))}`);
          if (g.small && g.small.length) problems.push(`phase ${g.phase} text below 10 CSS px: ${JSON.stringify(g.small.slice(0, 3))}`);
        }
        const worst = geometry.filter((g) => g.minFont).map((g) => g.minFont);
        if (problems.length) failures++;
        cases.push({
          view: view.name, lang: view.lang, width: view.width, entry, step,
          phases: [...seen.keys()].sort((a, b) => a - b),
          geometry,
          minFont: worst.length ? Math.min(...worst) : null,
          problems,
        });
      }
      await page.close();
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

writeFileSync(`${out}/report.json`, JSON.stringify({ failures, cases }, null, 2));
console.log(JSON.stringify({ failures, cases: cases.map((c) => ({ s: c.step, view: c.view, entry: c.entry, phases: c.phases, bars: c.geometry?.[0]?.barCount ?? null, minFont: c.minFont, problems: c.problems })) }, null, 2));
if (failures) process.exit(1);
