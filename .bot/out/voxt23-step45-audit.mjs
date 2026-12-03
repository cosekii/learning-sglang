// Assert Voxt Ch.23's Step 4 follow/scroll sequence and Step 5 reactive left +
// phone bar scaling across the EVAL 89-90 matrix (en/zh desktop, zh 390 x
// direct/previous), and the EVAL 142 bilingual three-width deep-drawer sweep
// for every step. Prints pass/fail, writes report.json, exits 1 on failure.
// A negative control proves each custom checker can fail.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.argv[2] || 'http://localhost:4701/learning-sglang';
const CH = '/voxt/ch/floating-pill/';
const OUT = '.bot/out/voxt23-step45-audit';
mkdirSync(OUT, { recursive: true });

const results = [];
const ok = (cond, msg) => { results.push({ ok: !!cond, msg }); if (!cond) console.log('FAIL', msg); };

const COMBOS = [
  { name: 'en-1440-direct', lang: 'en', width: 1440, height: 900, mobile: false, entry: 'direct' },
  { name: 'en-1440-prev', lang: 'en', width: 1440, height: 900, mobile: false, entry: 'prev' },
  { name: 'zh-1440-direct', lang: 'zh', width: 1440, height: 900, mobile: false, entry: 'direct' },
  { name: 'zh-1440-prev', lang: 'zh', width: 1440, height: 900, mobile: false, entry: 'prev' },
  { name: 'zh-390-direct', lang: 'zh', width: 390, height: 844, mobile: true, entry: 'direct' },
  { name: 'zh-390-prev', lang: 'zh', width: 390, height: 844, mobile: true, entry: 'prev' },
];

const browser = await launch({ port: 9344 });

async function open(tab, qs, lang) {
  const url = `${BASE}${CH}?${qs}`;
  await tab.goto(url);
  await tab.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
  await tab.goto(url);
  await sleep(350);
}
const stepOf = (tab) => tab.evaluate(`(() => { const f = document.querySelector('figure.viz'); return f ? +f.dataset.animationStep + 1 : 0; })()`);

async function gotoStep(tab, n, combo) {
  if (combo.entry === 'direct') { await open(tab, `step=${n}`, combo.lang); return; }
  await open(tab, `step=${n - 1}`, combo.lang);
  await tab.press('ArrowRight');
  for (let i = 0; i < 100; i++) { if ((await stepOf(tab)) === n) { await sleep(250); return; } await sleep(80); }
  throw new Error(`${combo.name}: did not reach step ${n}`);
}

// ---- Step 4 ----
const hasAbove = (s, n) => new RegExp(`${n} above`).test(s) || new RegExp(`上方\\s*(?:还有\\s*)?${n}\\s*行`).test(s);
const hasBelow = (s, n) => new RegExp(`${n} below`).test(s) || new RegExp(`下方\\s*(?:还有\\s*)?${n}\\s*行`).test(s);

function checkStep4(samples) {
  const fails = [];
  const want = {
    0: { written: 8, from: 1, to: 8, follow: 'follow' },
    1: { written: 10, from: 1, to: 10, follow: 'follow' },
    2: { written: 12, from: 3, to: 12, follow: 'follow', above: 2 },
    3: { written: 12, from: 1, to: 10, follow: 'scroll', below: 2 },
    4: { written: 13, from: 1, to: 10, follow: 'scroll', below: 3 },
  };
  for (const [p, w] of Object.entries(want)) {
    const s = samples[+p];
    if (!s) { fails.push(`phase ${p} missing`); continue; }
    if (s.written !== w.written) fails.push(`p${p} written ${s.written}!=${w.written}`);
    if (s.from !== w.from || s.to !== w.to) fails.push(`p${p} window ${s.from}-${s.to}!=${w.from}-${w.to}`);
    if (s.follow !== w.follow) fails.push(`p${p} follow "${s.follow}"!=${w.follow}`);
    if (w.above && !hasAbove(s.summary, w.above)) fails.push(`p${p} lacks ${w.above} above`);
    if (w.below && !hasBelow(s.summary, w.below)) fails.push(`p${p} lacks ${w.below} below`);
    if (s.lines !== w.to - w.from + 1) fails.push(`p${p} rows ${s.lines}!=${w.to - w.from + 1}`);
    if (s.overflow > 0) fails.push(`p${p} SVG text overflows by ${s.overflow}`);
  }
  const sig = [0, 1, 2, 3, 4].map((p) => { const s = samples[p]; return s ? `${s.written}|${s.from}-${s.to}|${s.follow}` : '?'; });
  if (new Set(sig).size !== 5) fails.push(`phases not distinct`);
  if (samples[3] && samples[4] && !(samples[4].written > samples[3].written && samples[4].to === samples[3].to)) fails.push('new words after scroll did not keep the window');
  return fails;
}

async function sampleStep4(tab) {
  const samples = {};
  for (let i = 0; i < 140 && Object.keys(samples).length < 5; i++) {
    const s = await tab.evaluate(`(() => {
      const f = document.querySelector('figure.viz'); if (!f) return null;
      const svg = f.querySelector('svg'); const R = svg.getBoundingClientRect();
      const texts = [...svg.querySelectorAll('text')].map((e) => e.textContent.trim());
      const lineText = texts.filter((t) => /^line \\d+$/.test(t)).length || texts.filter((t) => /^第 \\d+ 行$/.test(t)).length;
      const followText = texts.find((t) => /following|scrolled|跟着|翻上/.test(t)) || '';
      const follow = /following|跟着/.test(followText) ? 'follow' : (/scrolled|翻上/.test(followText) ? 'scroll' : '');
      const summary = texts.find((t) => /written · showing lines|写了 \\d+ 行 · 显示/.test(t)) || '';
      let m = summary.match(/(\\d+) written · showing lines (\\d+)–(\\d+)/);
      if (!m) m = summary.match(/写了 (\\d+) 行 · 显示 (\\d+)–(\\d+)/);
      let overflow = 0;
      for (const e of svg.querySelectorAll('text')) { const r = e.getBoundingClientRect(); if (!r.width || !r.height) continue; overflow = Math.max(overflow, Math.ceil(Math.max(R.left - r.left, r.right - R.right, 0))); }
      return { phase: +f.dataset.animationPhase, follow, summary, written: m ? +m[1] : null, from: m ? +m[2] : null, to: m ? +m[3] : null, lines: lineText, overflow };
    })()`);
    if (s && s.written != null && !(s.phase in samples)) samples[s.phase] = s;
    await sleep(120);
  }
  return samples;
}

// ---- Step 5 ----
const readStep5 = (tab) => tab.evaluate(`(() => {
  const f = document.querySelector('figure.viz'); if (!f) return null;
  const svg = f.querySelector('svg');
  const texts = [...svg.querySelectorAll('text')].map((e) => e.textContent.trim());
  const rects = [...svg.querySelectorAll('rect')].map((r) => ({ x: +r.getAttribute('x'), y: +r.getAttribute('y'), w: +r.getAttribute('width') }));
  return { phase: +f.dataset.animationPhase, texts, rects, vbW: +svg.getAttribute('viewBox').split(/\\s+/)[2] };
})()`);

async function pollRead(tab, target, ms = 16000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { const s = await readStep5(tab); if (s && s.phase === target) return s; await sleep(90); }
  return null;
}
const hasFormula = (s, re) => s.texts.some((t) => re.test(t));
const barAt = (s, y) => s.rects.find((r) => r.y === y);

function checkStep5(combo, p0, p3) {
  const fails = [];
  if (!p0 || !p3) { fails.push('missing phase 0 or 3'); return fails; }
  if (!hasFormula(p0, /max\(2 ?× ?140,\s*160\)\s*=\s*280/)) fails.push(`p0 tail rate not 280: ${p0.texts.filter((t) => /max\(2/.test(t))}`);
  if (!hasFormula(p3, /max\(2 ?× ?0,\s*160\)\s*=\s*160/)) fails.push(`p3 tail rate not 160: ${p3.texts.filter((t) => /max\(2/.test(t))}`);
  if (p3.texts.filter((t) => /max\(2 ?× ?0/.test(t)).some((t) => t.includes('280'))) fails.push('p3 tail rate still stale 280');
  if (combo.mobile) {
    for (const [phase, s] of [['0', p0], ['3', p3]]) for (const y of [72, 98, 132]) { const b = barAt(s, y); if (!b) fails.push(`p${phase} bar y${y} missing`); else if (b.x + b.w > s.vbW + 0.5) fails.push(`p${phase} bar y${y} ends ${b.x + b.w}>${s.vbW}`); }
    if (p3) { const byY = Object.fromEntries([72, 98, 132].map((y) => [y, barAt(p3, y)?.w])); if (!(byY[72] === 120 && byY[98] === 120 && byY[132] === 0)) fails.push(`p3 phone widths ${byY[72]}/${byY[98]}/${byY[132]}!=120/120/0`); }
  } else {
    const shown0 = barAt(p0, 122), left0 = barAt(p0, 162), shown3 = barAt(p3, 122), left3 = barAt(p3, 162);
    if (!(shown0 && shown0.w === 200 && left0 && left0.w === 140)) fails.push(`p0 desktop bars ${shown0?.w}/${left0?.w}!=200/140`);
    if (!(shown3 && shown3.w === 340 && left3 && left3.w === 0)) fails.push(`p3 desktop bars ${shown3?.w}/${left3?.w}!=340/0`);
  }
  return fails;
}

// ---- Drawer sweep (EVAL 142) ----
async function drawerCheck(tab) {
  await tab.evaluate(`(() => { const b = document.querySelector('button.deep'); if (b && b.getAttribute('aria-expanded') !== 'true') b.click(); })()`);
  await sleep(400);
  const r = await tab.evaluate(`(() => {
    const b = document.querySelector('button.deep');
    const panel = document.querySelector('#deep-panel');
    const body = document.querySelector('.deep-body');
    const a = document.activeElement;
    return {
      expanded: b ? b.getAttribute('aria-expanded') : null,
      open: panel ? panel.open : false,
      panelW: panel ? Math.round(panel.getBoundingClientRect().width) : 0,
      focusInside: !!(panel && a && panel.contains(a)),
      bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
      pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      katexErr: document.querySelectorAll('.deep-body .katex-error').length,
      raw: body ? body.textContent.includes('$$') : false,
    };
  })()`);
  await tab.press('Escape');
  await sleep(250);
  const closed = await tab.evaluate(`(() => { const b = document.querySelector('button.deep'); const panel = document.querySelector('#deep-panel'); return { expanded: b ? b.getAttribute('aria-expanded') : null, open: panel ? panel.open : false, focusBack: document.activeElement === b }; })()`);
  return { r, closed };
}

// ================= run =================

// Step 4 matrix
for (const combo of COMBOS) {
  const tab = await browser.tab({ width: combo.width, height: combo.height, mobile: combo.mobile });
  await gotoStep(tab, 4, combo);
  const samples = await sampleStep4(tab);
  const fails = checkStep4(samples);
  ok(fails.length === 0, `step4 ${combo.name}: ${fails.length ? fails.join('; ') : '5 phases ok'}`);
  await tab.close();
}
// determinism: replay en desktop direct and compare phase signatures
{
  const combo = COMBOS[0];
  const a = await (async () => { const t = await browser.tab({ width: 1440, height: 900 }); await gotoStep(t, 4, combo); const s = await sampleStep4(t); await t.close(); return s; })();
  const b = await (async () => { const t = await browser.tab({ width: 1440, height: 900 }); await gotoStep(t, 4, combo); const s = await sampleStep4(t); await t.close(); return s; })();
  const sig = (s) => [0, 1, 2, 3, 4].map((p) => s[p] ? `${s[p].written}|${s[p].from}-${s[p].to}|${s[p].follow}` : '?').join(',');
  ok(sig(a) === sig(b), 'step4 replay is deterministic');
}

// Step 4 negative control
{
  const samples = { 0: { written: 8, from: 1, to: 8, follow: 'following', summary: '', lines: 8, overflow: 0 }, 1: { written: 10, from: 1, to: 10, follow: 'following', summary: '', lines: 10, overflow: 0 }, 2: { written: 12, from: 3, to: 12, follow: 'following', summary: '2 above', lines: 10, overflow: 0 }, 3: { written: 12, from: 1, to: 10, follow: 'scrolled', summary: '2 below', lines: 10, overflow: 0 }, 4: { written: 12, from: 1, to: 10, follow: 'scrolled', summary: '2 below', lines: 10, overflow: 0 } };
  ok(checkStep4(samples).length > 0, 'step4 negative control (no new word after scroll) detected');
}

// Step 5 matrix
for (const combo of COMBOS) {
  const tab = await browser.tab({ width: combo.width, height: combo.height, mobile: combo.mobile });
  await gotoStep(tab, 5, combo);
  const p0 = await pollRead(tab, 0);
  const p3 = await pollRead(tab, 3);
  const fails = checkStep5(combo, p0, p3);
  ok(fails.length === 0, `step5 ${combo.name}: ${fails.length ? fails.join('; ') : 'p0/p3 ok'}`);
  await tab.close();
}
// Step 5 negative controls
{
  const p0 = { phase: 0, texts: ['max(2 × 140, 160) = 280/s'], rects: [{ x: 200, y: 122, w: 200 }, { x: 200, y: 162, w: 140 }], vbW: 300 };
  const stale = { phase: 3, texts: ['ended rate = max(2 × 140, 160) = 280/s'], rects: [{ x: 200, y: 122, w: 340 }, { x: 200, y: 162, w: 140 }], vbW: 300 };
  ok(checkStep5({ mobile: false }, p0, stale).length > 0, 'step5 negative control (stale LEFT 140) rejected');
  const badPhone = { phase: 3, texts: ['max(2×0,160)=160/s'], rects: [{ x: 150, y: 72, w: 120 }, { x: 150, y: 98, w: 340 }, { x: 150, y: 132, w: 0 }], vbW: 300 };
  ok(checkStep5({ mobile: true }, { phase: 0, texts: ['max(2×140,160)=280/s'], rects: [], vbW: 300 }, badPhone).length > 0, 'step5 negative control (unscaled 340 bar) rejected');
}

// Drawer sweep: 7 steps x en/zh x 360/390/430
let drawerCount = 0;
for (const lang of ['en', 'zh']) for (const width of [360, 390, 430]) {
  const tab = await browser.tab({ width, height: 844, mobile: true });
  await open(tab, 'step=1', lang);
  for (let n = 1; n <= 7; n++) {
    await tab.goto(`${BASE}${CH}?step=${n}`);
    await sleep(350);
    const { r, closed } = await drawerCheck(tab);
    drawerCount++;
    const fail = [];
    if (r.expanded !== 'true') fail.push('not expanded');
    if (!r.open) fail.push('panel not open');
    if (!(r.panelW > 0)) fail.push('panel has no width');
    if (!r.focusInside) fail.push('focus not inside panel');
    if (r.bodyOverflow == null || r.bodyOverflow > 1) fail.push(`body overflow ${r.bodyOverflow}`);
    if (r.pageOverflow > 1) fail.push(`page overflow ${r.pageOverflow}`);
    if (r.katexErr) fail.push(`katex errors ${r.katexErr}`);
    if (r.raw) fail.push('raw $$ in drawer');
    if (closed.expanded !== 'false' || closed.open || !closed.focusBack) fail.push('close/focus-return failed');
    ok(fail.length === 0, `drawer ${lang}-${width} step ${n}: ${fail.length ? fail.join(', ') : 'ok'}`);
  }
  await tab.close();
}

await browser.close();

const failures = results.filter((r) => !r.ok);
writeFileSync(`${OUT}/report.json`, JSON.stringify({ drawerStates: drawerCount, total: results.length, failures }, null, 2));
console.log(`\n${results.length - failures.length}/${results.length} assertions passed · ${FAILS_LABEL(failures)} · ${drawerCount} drawer states`);
function FAILS_LABEL(f) { return `${f.length} failure(s)`; }
if (failures.length) process.exit(1);
