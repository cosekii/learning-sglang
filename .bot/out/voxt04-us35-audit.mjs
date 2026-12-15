// Voxt-04 return points, third pass. Ch.4 Step 3 must rewrite ONE draft slot
// and let Final replace that slot, not accumulate three rows. Step 4's final
// frame must keep the window that won and the tie that lost it (8.7 s at
// energy 9; 8.6 s also 9, scanned later). Step 5 must carry over Step 4's
// split rows (same 81-bar series, same cut, same coordinates), turn them into
// text in place, keep both piece texts in the final frame, and draw the join
// expression Good + 1 space + morning. before the result.
// Matrix: English desktop, Chinese desktop and Chinese 390 px, each reached by
// `?step=N` directly and by starting on the previous step then pressing
// ArrowRight, with a normal and a reduced-motion pass. Every mechanism phase of
// steps 3 and 5 is sampled; Step 4 samples the scan and the final frame. A
// drawer pass opens Step 4's deep dive in English and Chinese at 360/390/430 px
// and checks aria-expanded, focus, the body's width, formulas and tables.
// Step 5's join transition is sampled every 60 ms from its first frame on
// English desktop and Chinese 390 px, with zero text overlaps allowed.
import { mkdirSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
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
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: document.querySelector('.counter')?.textContent?.trim() ?? null,
    texts, bars, overlaps, outOfBounds,
    minFont: texts.filter((t) => t.size !== null).length ? Math.min(...texts.filter((t) => t.size !== null).map((t) => t.size)) : null,
    small: texts.filter((t) => t.size !== null && t.size < 10).map((t) => ({ text: t.text.slice(0, 40), size: t.size })),
  };
})()`;

const has = (snap, re) => snap.texts.some((t) => re.test(t.text));
const find = (snap, re) => snap.texts.find((t) => re.test(t.text)) ?? null;
const slotOf = (snap) => snap.texts.filter((t) => t.slot === 'draft');

async function waitPhase(page, stepIndex, k, ms = 20000) {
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

async function waitFinal(page, stepIndex, ms = 20000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const s = await page.evaluate(read);
    if (s && !s.missing && s.step === stepIndex && s.phase === s.finalPhase) {
      await sleep(300);
      const t = await page.evaluate(read);
      if (t && !t.missing && t.step === stepIndex && t.phase === t.finalPhase) return t;
    }
    await sleep(50);
  }
  return null;
}

// Screenshot at an exact phase: detect it, capture at once, then confirm the
// page is still on that phase; retry on the next lap otherwise.
async function shotAtPhase(page, stepIndex, k, path, attempts = 8) {
  for (let attempt = 0; attempt < attempts; attempt++) {
    const end = Date.now() + 20000;
    let found = false;
    while (Date.now() < end && !found) {
      const s = await page.evaluate(read);
      if (s && !s.missing && s.step === stepIndex && s.phase === k) found = true;
      else await sleep(25);
    }
    if (!found) return null;
    const png = await page.screenshot();
    const after = await page.evaluate(read);
    if (after && !after.missing && after.step === stepIndex && after.phase === k) {
      writeFileSync(path, png);
      return png;
    }
  }
  return null;
}

// Sample Step 5's join transition from its first frame: wait for a fresh
// 2->3 change, read every ~60 ms through the 600 ms transform, then read the
// settled phase-3 state. Any text overlap in any sample fails the case.
async function sampleJoinTransition(page, stepIndex, ms = 25000) {
  const leave = Date.now() + ms;
  let left = false;
  while (Date.now() < leave && !left) {
    const s = await page.evaluate(read);
    if (s && !s.missing && s.step === stepIndex && s.phase !== 3) left = true;
    else await sleep(50);
  }
  const enter = Date.now() + ms;
  let started = false;
  while (Date.now() < enter && !started) {
    const s = await page.evaluate(read);
    if (s && !s.missing && s.step === stepIndex && s.phase === 3) started = true;
    else await sleep(20);
  }
  if (!started) return null;
  const samples = [];
  for (let i = 0; i < 16; i++) {
    const s = await page.evaluate(read);
    if (!s || s.missing) { samples.push({ phase: null, overlaps: null }); await sleep(60); continue; }
    const g = find(s, /^“Good”$/), m = find(s, /^“morning\.”$/);
    samples.push({ phase: s.phase, overlaps: s.overlaps, goodY: g ? g.y : null, morningY: m ? m.y : null });
    await sleep(60);
  }
  const settled = [...samples].reverse().find((s) => s.goodY !== null && s.morningY !== null) ?? null;
  return { samples, settled };
}

async function openStep(page, view, slug, step, entry) {
  const u = `${base}/voxt/ch/${slug}/?step=${step}`;
  await page.goto(u);
  await page.evaluate(`localStorage.setItem('lang', '${view.lang}'); localStorage.setItem('deep', '0')`);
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

const geometryProblems = (g) => {
  const p = [];
  if (g.overlaps && g.overlaps.length) p.push(`phase ${g.phase} text overlap: ${JSON.stringify(g.overlaps.slice(0, 2))}`);
  if (g.outOfBounds && g.outOfBounds.length) p.push(`phase ${g.phase} text past the SVG edge: ${JSON.stringify(g.outOfBounds.slice(0, 2))}`);
  if (g.small && g.small.length) p.push(`phase ${g.phase} text below 10 CSS px: ${JSON.stringify(g.small.slice(0, 3))}`);
  return p;
};

// Step 4: the final frame keeps the winner and the tie it beat; the scan chart
// is gone by then.
const step4FinalProblems = (fin) => {
  const p = [];
  if (!has(fin, /quietest window: 8\.7 s · energy 9|最安静的窗：8\.7 秒 · 能量 9/)) p.push('final frame missing the winning window energy line');
  if (!has(fin, /8\.6 s is also 9 · scanned later, so 8\.7 stays|8\.6 秒也是 9 · 后扫到，保留 8\.7/)) p.push('final frame missing the 8.6 s tie line');
  if (!has(fin, /CUT 8\.75 s|切点 8\.75 秒/)) p.push('final frame missing the cut 8.75 s chain');
  if (!has(fin, /cut inside the 300 ms pause · 8\.5–8\.8 s|在 300 ms 停顿里切开 · 8\.5–8\.8 秒/)) p.push('final frame missing the 8.5–8.8 s pause range');
  if (!has(fin, /EACH FITS THE 9-SECOND LIMIT|每块都不超过 9 秒上限/)) p.push('final frame missing the per-piece limit statement');
  if (has(fin, /REPRESENTATIVE 100 ms WINDOWS|SAMPLE 100 ms WINDOWS|代表性 100 ms 窗/)) p.push('final frame still shows the scan chart');
  const rows = new Set(fin.bars.map((b) => Math.round(b.y)));
  if (rows.size !== 2) p.push(`final frame has ${rows.size} bar rows, expected 2 pieces`);
  return p;
};

// Step 5: the two piece texts stay in their own rows in every phase, and the
// final frame adds the join expression and the result.
const step5FinalProblems = (fin) => {
  const p = [];
  if (!has(fin, /^PIECE 1 · .*“Good”$|^第 1 块 · .*“Good”$/)) p.push('final frame missing the labelled first piece row');
  if (!has(fin, /^PIECE 2 · .*“morning\.”$|^第 2 块 · .*“morning\.”$/)) p.push('final frame missing the labelled second piece row');
  if (!has(fin, /“Good” \+ 1 (?:space|个空格) \+ “morning\.”/)) p.push('final frame missing the join expression Good + 1 space + morning.');
  if (!has(fin, /JOINED FINAL TEXT|合并后的文字/)) p.push('final frame missing the joined label');
  if (!has(fin, /^“Good morning\.”$/)) p.push('final frame missing the joined result');
  return p;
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
    if (!t1b) p.push('phase 3 dropped the first piece text');
    if (!t2b) p.push('phase 3 dropped the second piece text');
    if (t1 && t1b && t1b.y <= t1.y + 20) p.push('Good did not move into the join bar');
    if (t2 && t2b && t2b.y <= t2.y + 20) p.push('morning. did not move into the join bar');
    // phase 3's move is asserted below by sampling the live transition.
    p.push(...step5FinalProblems(s4));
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

      // Step 4: the scan state and the final frame, reached through this entry.
      await openStep(page, view, 'speech-recognition-routes', 4, entry);
      const scan = await waitPhase(page, 3, 2);
      const scanPng = await shotAtPhase(page, 3, 2, `${out}/s4-${view.name}-${entry}-p2.png`);
      step4Final = await waitFinal(page, 3);
      const finalPng = step4Final ? await page.screenshot() : null;
      if (finalPng) writeFileSync(`${out}/s4-${view.name}-${entry}-p9.png`, finalPng);
      const s4geometry = [];
      const s4problems = [];
      if (scanPng && finalPng && createHash('sha256').update(scanPng).digest('hex') === createHash('sha256').update(finalPng).digest('hex')) s4problems.push('Step 4 p2 and p9 screenshots are identical');
      for (const [name, s] of [['p2', scan], ['p9', step4Final]]) {
        if (!s) { s4problems.push(`Step 4 ${name} missing`); continue; }
        const g = { phase: s.phase, keyTexts: s.texts.filter((t) => /REPRESENTATIVE|quietest|最安静|8\.6|CUT 8\.75|切点 8\.75|PIECE|第 [12] 块/.test(t.text)).map((t) => t.text), barCount: s.bars.length, bars: s.bars, overlaps: s.overlaps, outOfBounds: s.outOfBounds, minFont: s.minFont, small: s.small };
        s4geometry.push(g);
        s4problems.push(...geometryProblems(g));
      }
      if (scan) {
        if (!has(scan, /REPRESENTATIVE 100 ms WINDOWS|SAMPLE 100 ms WINDOWS|代表性 100 ms 窗/)) s4problems.push('scan frame missing the probe chart label');
        if (has(scan, /quietest window:|最安静的窗：/)) s4problems.push('scan frame already shows the final energy line');
      }
      if (!scanPng) s4problems.push('could not capture a scan-phase screenshot');
      if (step4Final) s4problems.push(...step4FinalProblems(step4Final));
      if (s4problems.length) failures++;
      const s4min = s4geometry.filter((g) => g.minFont).map((g) => g.minFont);
      cases.push({ view: view.name, lang: view.lang, width: view.width, entry, step: 4, mode: 'normal', geometry: s4geometry, minFont: s4min.length ? Math.min(...s4min) : null, problems: s4problems });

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
            keyTexts: s.texts.filter((t) => /LIVE DRAFT|实时草稿|FINAL ·|PIECE|第 [12] 块|JOINED|合并后|SAME TWO|两份文字|EACH SEND|每次 Send|FINISH|个空格|space|“Good morning/.test(t.text)).map((t) => t.text),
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
        for (const g of geometry) problems.push(...geometryProblems(g));
        if (step === 5 && (view.name === 'en-1440' || view.name === 'zh-390')) {
          const tp = [];
          const tr = await sampleJoinTransition(page, step - 1);
          let zeroOverlapSamples = 0;
          if (!tr) tp.push('join transition was not observed');
          else {
            const overlaps = tr.samples.flatMap((s) => s.overlaps ?? []);
            zeroOverlapSamples = tr.samples.filter((s) => (s.overlaps ?? []).length === 0).length;
            if (overlaps.length) tp.push(`text overlap during the join transition: ${JSON.stringify(overlaps.slice(0, 3))}`);
            const startGood = find(seen.get(1), /^“Good”$/), startMorning = find(seen.get(2), /^“morning\.”$/);
            if (!tr.settled) tp.push('no sample saw both piece texts in the bar');
            else {
              const midGood = tr.samples.some((s) => s.goodY !== null && startGood && s.goodY > startGood.y + 2 && s.goodY < tr.settled.goodY - 2);
              const midMorning = tr.samples.some((s) => s.morningY !== null && startMorning && s.morningY > startMorning.y + 2 && s.morningY < tr.settled.morningY - 2);
              if (!midGood) tp.push('no sample caught Good mid-flight');
              if (!midMorning) tp.push('no sample caught morning. mid-flight');
            }
          }
          problems.push(...tp);
          cases.push({ view: view.name, lang: view.lang, width: view.width, entry, step: 5, mode: 'transition', samples: tr?.samples.length ?? 0, zeroOverlapSamples, series: tr ? tr.samples.map((x) => ({ phase: x.phase, good: x.goodY, morning: x.morningY, overlaps: (x.overlaps ?? []).length })) : [], problems: tp });
        }
        const worst = geometry.filter((g) => g.minFont).map((g) => g.minFont);
        if (problems.length) failures++;
        cases.push({
          view: view.name, lang: view.lang, width: view.width, entry, step, mode: 'normal',
          phases: [...seen.keys()].sort((a, b) => a - b),
          geometry,
          minFont: worst.length ? Math.min(...worst) : null,
          problems,
        });
      }
      await page.close();
    }
  }

  // Reduced motion: the same views and entries, final frames only.
  for (const view of views) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile, reducedMotion: true });
      for (const step of [4, 5]) {
        await openStep(page, view, 'speech-recognition-routes', step, entry);
        const s = await waitFinal(page, step - 1);
        const problems = s ? [] : [`reduced-motion Step ${step} final frame missing`];
        if (s) {
          writeFileSync(`${out}/s${step}-${view.name}-${entry}-reduced.png`, await page.screenshot());
          problems.push(...geometryProblems({ phase: s.phase, overlaps: s.overlaps, outOfBounds: s.outOfBounds, small: s.small }));
          if (step === 4) problems.push(...step4FinalProblems(s));
          else problems.push(...step5FinalProblems(s));
        }
        if (problems.length) failures++;
        cases.push({ view: view.name, lang: view.lang, width: view.width, entry, step, mode: 'reduced', minFont: s?.minFont ?? null, keyTexts: s ? s.texts.filter((t) => /quietest|最安静|8\.6|CUT 8\.75|切点 8\.75|PIECE|第 [12] 块|JOINED|合并后|“Good|个空格|space/.test(t.text)).map((t) => t.text) : [], overlaps: s?.overlaps ?? null, outOfBounds: s?.outOfBounds ?? null, problems });
      }
      await page.close();
    }
  }

  // Step 4's deep drawer: opened at the six phone widths, English and Chinese.
  for (const lang of ['en', 'zh']) {
    for (const width of [360, 390, 430]) {
      const page = await browser.tab({ width, height: 844, mobile: true });
      const url = `${base}/voxt/ch/speech-recognition-routes/?step=4`;
      await page.goto(url);
      await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
      await page.goto(url);
      await sleep(900);
      const before = await page.evaluate(`(() => ({ expanded: document.querySelector('.deep')?.getAttribute('aria-expanded') }))()`);
      await page.evaluate(`document.querySelector('.deep').click()`);
      await sleep(800);
      const opened = await page.evaluate(`(() => {
        const panel = document.querySelector('#deep-panel');
        const body = panel?.querySelector('.deep-body');
        const launcher = document.querySelector('.deep');
        const br = body?.getBoundingClientRect();
        const active = document.activeElement;
        const katex = panel ? [...panel.querySelectorAll('.katex-display')].map((el) => el.getBoundingClientRect()) : [];
        const tables = panel ? [...panel.querySelectorAll('table')].map((el) => el.getBoundingClientRect()) : [];
        return {
          isOpen: !!panel?.open,
          panelRect: panel ? { left: panel.getBoundingClientRect().left, right: panel.getBoundingClientRect().right } : null,
          expanded: launcher?.getAttribute('aria-expanded') ?? null,
          inside: !!(panel && active && panel.contains(active)),
          activeTag: active?.tagName ?? null,
          body: br ? { left: br.left, right: br.right, width: br.width } : null,
          scroll: body ? { sw: body.scrollWidth, cw: body.clientWidth, sh: body.scrollHeight, ch: body.clientHeight } : null,
          doc: { sw: document.documentElement.scrollWidth, cw: document.documentElement.clientWidth, iw: window.innerWidth },
          katex: katex.map((r) => ({ left: r.left, right: r.right, width: r.width })),
          tables: tables.map((r) => ({ left: r.left, right: r.right, width: r.width })),
          headings: panel ? panel.querySelectorAll('h3').length : 0,
          bridge: panel ? /Version bridge|版本桥/.test(panel.textContent) : false,
          textLen: panel ? panel.textContent.length : 0,
        };
      })()`);
      const problems = [];
      if (before.expanded !== 'false') problems.push(`aria-expanded before opening is ${before.expanded}`);
      if (!opened.isOpen) problems.push('the deep dialog did not open');
      if (opened.expanded !== 'true') problems.push(`aria-expanded after opening is ${opened.expanded}`);
      if (!opened.inside) problems.push(`focus did not move into the drawer (${opened.activeTag})`);
      if (!opened.body) problems.push('.deep-body missing');
      if (opened.body && opened.body.left < -1) problems.push(`.deep-body starts at ${opened.body.left}`);
      if (opened.body && opened.body.right > opened.doc.iw + 1) problems.push(`.deep-body ends at ${opened.body.right} past ${opened.doc.iw}`);
      if (opened.scroll && opened.scroll.sw > opened.scroll.cw + 1) problems.push(`.deep-body scrolls sideways: ${opened.scroll.sw} > ${opened.scroll.cw}`);
      if (opened.doc.sw > opened.doc.cw + 1) problems.push(`document scrolls sideways: ${opened.doc.sw} > ${opened.doc.cw}`);
      if (opened.panelRect && (opened.panelRect.left < -1 || opened.panelRect.right > opened.doc.iw + 1)) problems.push('the dialog panel runs past the viewport');
      if (opened.katex.length < 1) problems.push('Step 4 drawer has no rendered formula');
      if (opened.katex.some((r) => r.right > (opened.body?.right ?? opened.doc.iw) + 1)) problems.push('a formula runs past the drawer body');
      if (opened.tables.length < 1) problems.push('Step 4 drawer has no table');
      if (opened.tables.some((r) => r.right > (opened.body?.right ?? opened.doc.iw) + 1)) problems.push('a table runs past the drawer body');
      if (!opened.bridge) problems.push('the drawer does not show the version bridge');
      if (opened.headings < 3) problems.push(`drawer headings: ${opened.headings}`);
      if (!opened.textLen) problems.push('drawer has no text');
      writeFileSync(`${out}/deep-${lang}-${width}-open.png`, await page.screenshot());
      await page.evaluate(`document.querySelector('#deep-panel .close').click()`);
      await sleep(600);
      const closed = await page.evaluate(`(() => ({ expanded: document.querySelector('.deep')?.getAttribute('aria-expanded') ?? null, back: document.activeElement?.classList?.contains('deep') ?? false, stillOpen: !!document.querySelector('#deep-panel')?.open }))()`);
      if (closed.expanded !== 'false') problems.push(`aria-expanded after closing is ${closed.expanded}`);
      if (closed.stillOpen) problems.push('the deep dialog stayed open');
      if (!closed.back) problems.push('focus did not return to the Deep dive button');
      if (problems.length) failures++;
      cases.push({ view: `${lang}-${width}`, lang, width, entry: 'direct', step: 4, mode: 'drawer', drawer: opened, problems });
      await page.close();
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

writeFileSync(`${out}/report.json`, JSON.stringify({ failures, cases }, null, 2));
console.log(JSON.stringify({ failures, cases: cases.map((c) => ({ s: c.step, mode: c.mode, view: c.view, entry: c.entry, phases: c.phases ?? null, bars: c.geometry?.[0]?.barCount ?? null, minFont: c.minFont ?? null, problems: c.problems })) }, null, 2));
if (failures) process.exit(1);
