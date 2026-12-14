// Ch.44 notes Step 2 phone layout probe. For each phone width (360/390/430) and language (en/zh)
// it walks every animation phase of `?step=2` and asserts the things the reader needs:
//
//   1. The capture covers the whole animation: phases 0,1,2,3 must all appear, the viz's
//      finalPhase must be 3, and each phase must show its own distinct state (phase 0 title only;
//      phase 1 RUN 1 and its History row; phase 2 RUN 2's clean note; phase 3 the retention lines).
//      A final-only or truncated capture is rejected.
//   2. Vertical reading order on the 844 px phone viewport: figure above caption, caption fully on
//      screen, and the whole control bar ends at or above 844 px — figure, caption and controls on
//      one screen. The document must not run more than 160 px past the viewport.
//   3. The mechanism objects are visible at their phase: RUN 1's caret gloss, RUN 2's clean
//      definition, "words may still be wrong", the `id` unique-name gloss, the `from` source-app
//      gloss, and the two retention lines. The four gloss lines are in the foreground colour.
//   4. The note record comes from one source: RUN 1's caret token, RUN 2's text field and the
//      desktop RUN 1 caret token are one string; the desktop `when`, `id` and `from` fields match
//      the phone's. A missing or empty desktop record fails every case.
//
// No stage text may run past the SVG, no two stage texts may overlap, and no stage text may render
// below 10 CSS px. Results go to .bot/out/voxt-notes-step2-layout/report.json.
//
// usage: node scripts/voxt-notes-step2-layout.mjs [baseUrl]
//   BASE=http://localhost:4321/learning-sglang   server to probe (needs the site served)
//   NEG=height   negative control: run at 700 px tall and require the controls/caption gate to fail
//   NEG=gloss    negative control: expect a missing `id` gloss and require the gloss gate to fail
//   NEG=caret    negative control: expect a missing caret gloss and require the caret gate to fail
//   NEG=static   negative control: capture only the final phase and require the phase-set gate to fail
//   NEG=desktop  negative control: delete the desktop RUN 1 record and require the record gate to fail
// A normal run exits 0 only when every case passes; a NEG run exits 0 only when its gate fails.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const base = (process.argv[2] ?? process.env.BASE ?? 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const NEG = process.env.NEG || '';
const OUT = new URL('../.bot/out/voxt-notes-step2-layout/', import.meta.url);
mkdirSync(OUT, { recursive: true });
const URL_STEP = `${base}/voxt/ch/notes/?step=2`;
const FG = 'rgb(28, 27, 25)';
const VH = 844;
const PHASES = ['0', '1', '2', '3'];

const TEXT = {
  en: {
    row: 'History (past dictations): on → 1 row, off → none',
    run1: 'RUN 1 · DICTATION (not a note)',
    caret: 'typed at the cursor',
    clean: 'RUN 2 · CLEAN NOTE',
    gloss1: 'clean = speech-to-text (voice→words) did not fail',
    gloss2: 'the words may still be wrong',
    id: "id · note (this note's unique name)",
    from: 'from · Notes (the app it came from)',
    nohist: 'History · no row · no recording kept',
    copy: 'the note itself is the copy',
  },
  zh: {
    row: '历史（过去的听写）：开 → 一条，关 → 没有',
    run1: '第 1 次 · 听写（不是笔记）',
    caret: '打在光标处',
    clean: '第 2 次 · 干净的笔记',
    gloss1: '干净 = 语音识别（声音→文字）没有失败',
    gloss2: '文字仍可能不对',
    id: 'id · note（这条笔记唯一的编号）',
    from: 'from · Notes（它来自哪个 app）',
    nohist: '不写历史 · 不留录音',
    copy: '笔记本身就是那份记录',
  },
};
for (const lang of Object.keys(TEXT)) {
  if (NEG === 'gloss') TEXT[lang].id += ' NEG-SENTINEL';
  if (NEG === 'caret') TEXT[lang].caret += ' NEG-SENTINEL';
}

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
  const els = svg ? [...svg.querySelectorAll('text')].filter((e) => vis(e) && e.textContent.trim()) : [];
  const nodes = els.map((e) => ({ t: e.textContent.trim().replace(/\\s+/g, ' '), f: getComputedStyle(e).fill, r: e.getBoundingClientRect() }));
  const pOverflow = [], pOverlap = [], small = [];
  for (const n of nodes) if (sr && (n.r.left < sr.left - 1 || n.r.right > sr.right + 1)) pOverflow.push(n.t);
  for (const el of els) {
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
    counter: (document.querySelector('.counter')?.textContent ?? '').replace(/\\s+/g, ' ').trim(),
    stage: document.querySelector('.viz .canvas')?.innerText ?? '',
    texts: nodes.map((n) => ({ t: n.t, f: n.f })),
    vh,
    svgBottom: sr && +sr.bottom.toFixed(1),
    capTop: cr && +cr.top.toFixed(1), capBottom: cr && +cr.bottom.toFixed(1),
    ctlBottom: tr && +tr.bottom.toFixed(1),
    docH: document.documentElement.scrollHeight,
    overflow: pOverflow, overlap: pOverlap, small,
  };
})()`;

const norm = (s) => (s || '').toLowerCase().replace(/\s+/g, ' ');
const has = (stage, s) => norm(stage).includes(norm(s));
const fillOf = (texts, s) => (texts.find((n) => norm(n.t) === norm(s)) || {}).f;
// the note text is the token before the caret on the RUN 1 line
const noteToken = (stage) => {
  const line = (stage || '').split('\n').find((l) => l.includes('▌'));
  return line ? line.split('▌')[0].replace(/\s+/g, ' ').trim() : '';
};
const fieldToken = (stage) => {
  const m = (stage || '').replace(/\s+/g, ' ').match(/text · (.+?) · when · now/);
  return m ? m[1].trim() : '';
};
const stageLine = (stage, re) => (stage || '').split('\n').map((s) => s.trim()).find((s) => re.test(s)) || '';
const whenOf = (stage) => { const m = (stage || '').replace(/\s+/g, ' ').match(/when · (\w+)/); return m ? m[1] : ''; };
const idOf = (stage) => stageLine(stage, /^id · /);
const fromOf = (stage) => stageLine(stage, /^from · /);
const recordOf = (stage) => ({ token: noteToken(stage), when: whenOf(stage), id: idOf(stage), from: fromOf(stage) });

async function waitPhases(page) {
  if (NEG === 'static') {
    // capture only the final phase; the phase-set gate must reject it
    for (let i = 0; i < 200; i++) {
      const r = await page.evaluate(READ);
      if (String(r.phase) === String(r.finalPhase)) return new Map([[String(r.phase), r]]);
      await sleep(80);
    }
    return new Map();
  }
  const seen = new Map();
  const deadline = Date.now() + 16000;
  while (Date.now() < deadline) {
    const r = await page.evaluate(READ);
    seen.set(String(r.phase), r);
    if (PHASES.every((p) => seen.has(p)) && String(r.phase) === String(r.finalPhase)) break;
    await sleep(100);
  }
  return seen;
}

function checkConfig(lang, w, seen, desk) {
  const c = TEXT[lang];
  const tag = `${lang}-${w}`;
  const fails = [];
  const phases = [...seen.keys()].map(Number).sort((a, b) => a - b);
  const missing = PHASES.filter((p) => !seen.has(p));
  if (missing.length) fails.push(`${tag} missing phase(s) ${missing.join(',')} (captured [${phases.join(',')}])`);
  const fin = seen.get('3');
  if (!fin) return { tag, phases, fails: [...fails, `${tag} no final phase 3 capture`] };
  if (String(fin.finalPhase) !== '3') fails.push(`${tag} finalPhase ${fin.finalPhase} != 3`);
  if (fin.counter !== '02 / 04') fails.push(`${tag} counter ${JSON.stringify(fin.counter)} != "02 / 04"`);

  // a missing desktop record is a failure even when every phone case is healthy
  if (!desk.token) fails.push(`${tag} desktop RUN 1 caret token missing`);
  if (!desk.when) fails.push(`${tag} desktop when missing`);
  if (!desk.id) fails.push(`${tag} desktop id missing`);
  if (!desk.from) fails.push(`${tag} desktop from missing`);
  for (const t of desk.overflow) fails.push(`${tag} desktop text past SVG: ${t}`);
  for (const t of desk.overlap) fails.push(`${tag} desktop text overlap: ${t}`);
  for (const t of desk.small) fails.push(`${tag} desktop font ${t.size}<10: ${t.t}`);

  // geometry on the final capture
  if (!(fin.svgBottom <= fin.capTop + 0.5)) fails.push(`${tag} figure bottom ${fin.svgBottom} not above caption top ${fin.capTop}`);
  if (!(fin.capTop >= -0.5)) fails.push(`${tag} caption starts above the viewport: ${fin.capTop}`);
  if (!(fin.capBottom <= fin.vh + 0.5)) fails.push(`${tag} caption bottom ${fin.capBottom} below viewport ${fin.vh}`);
  if (!(fin.ctlBottom <= fin.vh + 0.5)) fails.push(`${tag} controls bottom ${fin.ctlBottom} below viewport ${fin.vh}`);
  if (!(fin.docH <= fin.vh + 160)) fails.push(`${tag} document ${fin.docH} more than 160 px past viewport ${fin.vh}`);

  // distinct mechanism states per phase
  const need = { 1: ['row', 'run1', 'caret'], 2: ['clean', 'gloss1', 'gloss2', 'id', 'from'], 3: ['nohist', 'copy'] };
  const forbid = { 0: ['row', 'run1', 'clean'], 1: ['clean', 'gloss1'], 2: ['nohist', 'copy'] };
  for (const p of phases) {
    const r = seen.get(String(p));
    for (const k of need[p] || []) if (!has(r.stage, c[k])) fails.push(`${tag} phase${p} missing ${k}`);
    for (const k of forbid[p] || []) if (has(r.stage, c[k])) fails.push(`${tag} phase${p} already shows ${k}`);
    for (const t of r.overflow) fails.push(`${tag} phase${p} text past SVG: ${t}`);
    for (const t of r.overlap) fails.push(`${tag} phase${p} text overlap: ${t}`);
    for (const t of r.small) fails.push(`${tag} phase${p} font ${t.size}<10: ${t.t}`);
  }
  // glosses in the foreground colour
  for (const k of ['gloss1', 'gloss2', 'id', 'from']) {
    const f = fillOf(fin.texts, c[k]);
    if (!f) fails.push(`${tag} no node for ${k}`);
    else if (f !== FG) fails.push(`${tag} ${k} fill ${f} != ${FG}`);
  }
  // the note record comes from one source across the run card and both viewports
  const phone = recordOf(fin.stage);
  const field = fieldToken(fin.stage);
  if (!phone.token) fails.push(`${tag} no RUN 1 caret token`);
  if (!field) fails.push(`${tag} no RUN 2 text field token`);
  if (phone.token && field && norm(phone.token) !== norm(field)) fails.push(`${tag} RUN 2 field "${field}" != RUN 1 "${phone.token}"`);
  if (!phone.when) fails.push(`${tag} no phone when field`);
  if (phone.token && desk.token && norm(phone.token) !== norm(desk.token)) fails.push(`${tag} phone note "${phone.token}" != desktop "${desk.token}"`);
  for (const k of ['when', 'id', 'from']) {
    if (phone[k] && desk[k] && norm(phone[k]) !== norm(desk[k])) fails.push(`${tag} phone ${k} "${phone[k]}" != desktop "${desk[k]}"`);
  }

  return { tag, phases, geometry: { svgBottom: fin.svgBottom, capTop: fin.capTop, capBottom: fin.capBottom, ctlBottom: fin.ctlBottom, vh: fin.vh, docH: fin.docH }, record: { phone, desktop: desk, field }, fails };
}

async function readDesktopRecord(page, lang) {
  await page.goto(`${base}/voxt/ch/notes/`);
  await page.evaluate(`localStorage.setItem('lang', ${JSON.stringify(lang)})`);
  await page.goto(URL_STEP);
  let last = null;
  for (let i = 0; i < 200; i++) {
    const r = await page.evaluate(READ);
    if (String(r.phase) === String(r.finalPhase)) { last = r; break; }
    await sleep(80);
  }
  if (!last) return { token: '', when: '', id: '', from: '', overflow: [], overlap: [], small: [] };
  let record = recordOf(last.stage);
  // negative control: delete the desktop RUN 1 caret record from the live DOM
  if (NEG === 'desktop') {
    await page.evaluate(`(() => { for (const t of document.querySelectorAll('.viz .canvas svg text')) if (t.textContent.includes('▌')) t.remove(); })()`);
    record = recordOf(await page.evaluate(`document.querySelector('.viz .canvas')?.innerText ?? ''`));
  }
  return { ...record, overflow: last.overflow, overlap: last.overlap, small: last.small };
}

const heightFor = () => (NEG === 'height' ? 700 : VH);
const browser = await launch({ port: 9366 });
const report = { base, neg: NEG || 'none', cases: [], failures: 0 };
try {
  for (const lang of ['en', 'zh']) {
    const deskPage = await browser.tab({ width: 1440, height: 900, mobile: false });
    let desk = { token: '', when: '', id: '', from: '' };
    try { desk = await readDesktopRecord(deskPage, lang); } finally { await deskPage.close(); }
    for (const w of [360, 390, 430]) {
      const h = heightFor();
      const page = await browser.tab({ width: w, height: h, mobile: true });
      try {
        await page.goto(`${base}/voxt/ch/notes/`);
        await page.evaluate(`localStorage.setItem('lang', ${JSON.stringify(lang)})`);
        await page.goto(URL_STEP);
        await sleep(300);
        const seen = await waitPhases(page);
        const res = checkConfig(lang, w, seen, desk);
        report.cases.push(res);
        report.failures += res.fails.length;
        console.log(`${res.tag} ${w}×${h} phases[${res.phases.join(',')}] record=${JSON.stringify(res.record)}`, res.fails.length ? 'FAIL ' + res.fails.length : 'ok');
        for (const f of res.fails) console.log('   ' + f);
      } finally {
        await page.close();
      }
    }
  }
} finally {
  browser.close();
}

writeFileSync(new URL('report.json', OUT), JSON.stringify(report, null, 2) + '\n');
writeFileSync(new URL('report.txt', OUT), report.cases.map((c) => `${c.tag} ${c.fails.length ? 'FAIL' : 'ok'} ${c.fails.join(' | ')}`).join('\n') + '\n');

const everyHas = (test) => report.cases.length > 0 && report.cases.every((c) => c.fails.some(test));
if (NEG === 'height') {
  const ok = everyHas((f) => f.includes('controls bottom') || f.includes('caption bottom'));
  console.log(ok ? 'NEG=height: gate correctly failed on every case' : 'NEG=height: gate did NOT fail everywhere');
  process.exit(ok ? 0 : 1);
}
if (NEG === 'gloss') {
  const ok = everyHas((f) => f.includes('missing id'));
  console.log(ok ? 'NEG=gloss: gate correctly failed on every case' : 'NEG=gloss: gate did NOT fail everywhere');
  process.exit(ok ? 0 : 1);
}
if (NEG === 'caret') {
  const ok = everyHas((f) => f.includes('missing caret'));
  console.log(ok ? 'NEG=caret: gate correctly failed on every case' : 'NEG=caret: gate did NOT fail everywhere');
  process.exit(ok ? 0 : 1);
}
if (NEG === 'static') {
  const ok = everyHas((f) => f.includes('missing phase(s)'));
  console.log(ok ? 'NEG=static: gate correctly rejected a final-only capture on every case' : 'NEG=static: gate did NOT reject everywhere');
  process.exit(ok ? 0 : 1);
}
if (NEG === 'desktop') {
  const ok = everyHas((f) => f.includes('desktop RUN 1 caret token missing'));
  console.log(ok ? 'NEG=desktop: gate correctly failed when the desktop record was removed' : 'NEG=desktop: gate did NOT fail everywhere');
  process.exit(ok ? 0 : 1);
}
console.log(report.failures ? `${report.failures} failure(s)` : `all ${report.cases.length} phone cases pass`);
process.exit(report.failures ? 1 : 0);
