// Ch.44 notes Step 2 phone layout probe. For each phone width (360/390/430) and language (en/zh)
// it walks every animation phase of `?step=2` and asserts two things the reader needs:
//
//   1. Vertical reading order on the 844 px phone viewport: the figure sits above the caption,
//      the caption is fully on screen, and the whole control bar (prev/next, progress, counter)
//      ends at or above 844 px — so the figure, caption and controls share one screen.
//   2. The mechanism objects are visible at the phase they belong to: RUN 1 and its History row
//      from phase 1; RUN 2's clean definition, "words may still be wrong", the `id` unique-name
//      gloss and the `from` source-app gloss from phase 2; the no-History/no-recording and
//      "note is the copy" lines from phase 3. The gloss lines must be in the foreground colour.
//
// It also checks no stage text runs past the SVG, no two stage texts overlap, and no stage text
// renders below 10 CSS px. Results go to .bot/out/voxt-notes-step2-layout/report.json.
//
// usage: node scripts/voxt-notes-step2-layout.mjs [baseUrl]
//   BASE=http://localhost:4321/learning-sglang   server to probe (needs the site served)
//   NEG=height   negative control: run at 700 px tall and require the controls-bottom gate to fail
//   NEG=gloss    negative control: expect a missing `id` gloss and require the gloss gate to fail
// Default exit is 0 only when every case passes; a NEG run exits 0 only when the gate it targets fails.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const base = (process.argv[2] ?? process.env.BASE ?? 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const NEG = process.env.NEG || '';
const OUT = new URL('../.bot/out/voxt-notes-step2-layout/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const URL_STEP = `${base}/voxt/ch/notes/?step=2`;
const FG = 'rgb(28, 27, 25)';
const VH = 844;

const TEXT = {
  en: {
    row: 'History (past dictations) · 1 row',
    run1: 'RUN 1 · DICTATION (not a note)',
    clean: 'RUN 2 · CLEAN NOTE',
    gloss1: 'clean = speech-to-text did not fail',
    gloss2: 'the words may still be wrong',
    id: "id · note (this note's unique name)",
    from: 'from · Notes (the app it came from)',
    nohist: 'History · no row · no recording kept',
    copy: 'the note itself is the copy',
  },
  zh: {
    row: '历史（过去的听写）· 一条',
    run1: '第 1 次 · 听写（不是笔记）',
    clean: '第 2 次 · 干净的笔记',
    gloss1: '干净 = 语音识别没有失败',
    gloss2: '文字仍可能不对',
    id: 'id · note（这条笔记唯一的编号）',
    from: 'from · Notes（它来自哪个 app）',
    nohist: '不写历史 · 不留录音',
    copy: '笔记本身就是那份记录',
  },
};
if (NEG === 'gloss') for (const lang of Object.keys(TEXT)) TEXT[lang].id += ' NEG-SENTINEL';

const READ = `(() => {
  const vh = window.innerHeight;
  const svg = document.querySelector('.viz .canvas svg');
  const cap = document.querySelector('.caption');
  const ctl = document.querySelector('.controls');
  const g = (el) => el && el.getBoundingClientRect();
  const sr = g(svg), cr = g(cap), tr = g(ctl);
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    for (let n = el; n instanceof SVGElement; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
    }
    return true;
  };
  const nodes = svg ? [...svg.querySelectorAll('text')].filter((e) => vis(e) && e.textContent.trim())
    .map((e) => ({ t: e.textContent.trim().replace(/\\s+/g, ' '), f: getComputedStyle(e).fill, r: e.getBoundingClientRect() })) : [];
  const pOverflow = [], pOverlap = [], small = [];
  for (const n of nodes) {
    if (sr && (n.r.left < sr.left - 1 || n.r.right > sr.right + 1)) pOverflow.push(n.t);
  }
  for (const el of (svg ? [...svg.querySelectorAll('text')].filter((e) => vis(e) && e.textContent.trim()) : [])) {
    const ctm = el.getScreenCTM();
    if (!ctm) continue;
    const size = parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d);
    if (size + 0.05 < 10) small.push({ t: el.textContent.trim().replace(/\\s+/g, ' '), size: +size.toFixed(2) });
  }
  for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
    const a = nodes[i].r, b = nodes[j].r;
    if (!a.width || !b.width) continue;
    const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
    const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
    if (w > 1 && h > 1) pOverlap.push(nodes[i].t + ' × ' + nodes[j].t);
  }
  return {
    phase: document.querySelector('.viz')?.dataset.animationPhase,
    finalPhase: document.querySelector('.viz')?.dataset.animationFinalPhase,
    stage: document.querySelector('.viz .canvas')?.innerText ?? '',
    texts: nodes.map((n) => ({ t: n.t, f: n.f })),
    vh,
    svgTop: sr && +sr.top.toFixed(1), svgBottom: sr && +sr.bottom.toFixed(1),
    capTop: cr && +cr.top.toFixed(1), capBottom: cr && +cr.bottom.toFixed(1), capHeight: cr && +cr.height.toFixed(1),
    ctlTop: tr && +tr.top.toFixed(1), ctlBottom: tr && +tr.bottom.toFixed(1),
    docH: document.documentElement.scrollHeight,
    overflow: pOverflow, overlap: pOverlap, small,
  };
})()`;

const norm = (s) => (s || '').toLowerCase().replace(/\s+/g, ' ');
const has = (stage, s) => norm(stage).includes(norm(s));
const fillOf = (texts, s) => (texts.find((n) => norm(n.t) === norm(s)) || {}).f;

async function waitPhases(page, finalPhase) {
  const seen = new Map();
  const deadline = Date.now() + 16000;
  while (Date.now() < deadline && seen.size <= Number(finalPhase)) {
    const r = await page.evaluate(READ);
    if (!seen.has(String(r.phase))) seen.set(String(r.phase), r);
    if (seen.size > Number(finalPhase)) break;
    await sleep(120);
  }
  return seen;
}

function checkConfig(lang, w, seen, h) {
  const c = TEXT[lang];
  const fails = [];
  const phases = [...seen.keys()].map(Number).sort((a, b) => a - b);
  const fin = seen.get('3') || seen.get(String(Math.max(...phases)));
  if (!fin) return { tag: `${lang}-${w}`, fails: ['no phase captured'], phases };

  // geometry (constant across phases, asserted on the final capture)
  if (!(fin.svgBottom <= fin.capTop + 0.5)) fails.push(`${lang}-${w} figure bottom ${fin.svgBottom} not above caption top ${fin.capTop}`);
  if (!(fin.capTop >= -0.5)) fails.push(`${lang}-${w} caption starts above the viewport: ${fin.capTop}`);
  if (!(fin.capBottom <= fin.vh + 0.5)) fails.push(`${lang}-${w} caption bottom ${fin.capBottom} below viewport ${fin.vh}`);
  if (!(fin.ctlBottom <= fin.vh + 0.5)) fails.push(`${lang}-${w} controls bottom ${fin.ctlBottom} below viewport ${fin.vh}`);
  if (!(fin.docH <= fin.vh + 160)) fails.push(`${lang}-${w} document ${fin.docH} more than 160 px past viewport ${fin.vh}`);

  // mechanism visibility by phase
  for (const p of phases) {
    const r = seen.get(String(p));
    if (p >= 1 && !has(r.stage, c.row)) fails.push(`${lang}-${w} phase${p} missing History row`);
    if (p >= 1 && !has(r.stage, c.run1)) fails.push(`${lang}-${w} phase${p} missing RUN 1 label`);
    if (p >= 2) for (const k of ['clean', 'gloss1', 'gloss2', 'id', 'from']) if (!has(r.stage, c[k])) fails.push(`${lang}-${w} phase${p} missing ${k}`);
    if (p >= 3) for (const k of ['nohist', 'copy']) if (!has(r.stage, c[k])) fails.push(`${lang}-${w} phase${p} missing ${k}`);
    // overflow / overlap / small text
    for (const t of r.overflow) fails.push(`${lang}-${w} phase${p} text past SVG: ${t}`);
    for (const t of r.overlap) fails.push(`${lang}-${w} phase${p} text overlap: ${t}`);
    for (const t of r.small) fails.push(`${lang}-${w} phase${p} font ${t.size}<10: ${t.t}`);
  }
  // glosses in the foreground colour
  if (fin) for (const k of ['gloss1', 'gloss2', 'id', 'from']) if (fillOf(fin.texts, c[k]) && fillOf(fin.texts, c[k]) !== FG) fails.push(`${lang}-${w} ${k} fill ${fillOf(fin.texts, c[k])} != ${FG}`);
  return { tag: `${lang}-${w}`, phases, geometry: { svgBottom: fin.svgBottom, capTop: fin.capTop, capBottom: fin.capBottom, ctlBottom: fin.ctlBottom, vh: fin.vh, docH: fin.docH }, fails };
}

const heightFor = (w) => (NEG === 'height' ? 700 : VH);
const browser = await launch({ port: 9366 });
const report = { base, neg: NEG || 'none', cases: [], failures: 0 };
try {
  for (const lang of ['en', 'zh']) {
    for (const w of [360, 390, 430]) {
      const h = heightFor(w);
      const page = await browser.tab({ width: w, height: h, mobile: true });
      try {
        await page.goto(`${base}/voxt/ch/notes/`);
        await page.evaluate(`localStorage.setItem('lang', ${JSON.stringify(lang)})`);
        await page.goto(URL_STEP);
        await sleep(400);
        const finalPhase = await page.evaluate(`document.querySelector('.viz')?.dataset.animationFinalPhase`);
        const seen = await waitPhases(page, finalPhase);
        const res = checkConfig(lang, w, seen, h);
        report.cases.push(res);
        report.failures += res.fails.length;
        console.log(`${res.tag} ${lang === 'zh' ? 'zh' : 'en'} ${w}×${h} phases[${res.phases.join(',')}]`, res.fails.length ? 'FAIL ' + res.fails.length : 'ok');
        for (const f of res.fails) console.log('   ' + f);
      } finally {
        await page.close();
      }
    }
  }
} finally {
  browser.close();
}

const json = JSON.stringify(report, null, 2) + '\n';
writeFileSync(new URL('report.json', OUT), json);
writeFileSync(new URL('report.txt', OUT), report.cases.map((c) => `${c.tag} ${c.fails.length ? 'FAIL' : 'ok'} ${c.fails.join(' | ')}`).join('\n') + '\n');

if (NEG === 'height') {
  const allCaught = report.cases.length && report.cases.every((c) => c.fails.some((f) => f.includes('controls bottom') || f.includes('caption bottom')));
  console.log(allCaught ? 'NEG=height: gate correctly failed on every case' : 'NEG=height: gate did NOT fail everywhere');
  process.exit(allCaught ? 0 : 1);
}
if (NEG === 'gloss') {
  const allCaught = report.cases.length && report.cases.every((c) => c.fails.some((f) => f.includes('missing id')));
  console.log(allCaught ? 'NEG=gloss: gate correctly failed on every case' : 'NEG=gloss: gate did NOT fail everywhere');
  process.exit(allCaught ? 0 : 1);
}
console.log(report.failures ? `${report.failures} failure(s)` : `all ${report.cases.length} phone cases pass`);
process.exit(report.failures ? 1 : 0);
