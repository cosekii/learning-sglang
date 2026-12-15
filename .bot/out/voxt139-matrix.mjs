// Voxt-139 evidence: two mechanism states for Ch.13 Steps 2/3/4 in English desktop,
// Chinese desktop, Chinese 390 px, through direct and previous-step entry; plus an
// every-phase text-vs-text / text-vs-line scan of the phone Step 4 panel at 360/390/430.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4325/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/voxt139-matrix';
mkdirSync(out, { recursive: true });
const URL = `${base}/voxt/ch/meeting-live-and-final/`;

const READ = `(() => {
  const viz = document.querySelector('.viz');
  const svg = viz?.querySelector('svg');
  if (!svg) return { missing: true };
  const shown = (el) => {
    if (!el.textContent.trim()) return false;
    for (let n = el; n && n !== svg; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) < 0.02) return false;
    }
    const b = el.getBoundingClientRect();
    return b.width > 0 || b.height > 0;
  };
  const box = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter(shown).map((el) => {
    const b = el.getBoundingClientRect();
    return { s: el.textContent.trim().replace(/\\s+/g, ' '), t: b.top - box.top, b: b.bottom - box.top, l: b.left - box.left, r: b.right - box.left };
  });
  const tt = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], c = texts[j];
    const ox = Math.min(a.r, c.r) - Math.max(a.l, c.l), oy = Math.min(a.b, c.b) - Math.max(a.t, c.t);
    if (ox > 1 && oy > 1) tt.push({ a: a.s.slice(0, 40), b: c.s.slice(0, 40), ox: +ox.toFixed(1), oy: +oy.toFixed(1) });
  }
  const tl = [];
  for (const ln of svg.querySelectorAll('line')) {
    const b = ln.getBoundingClientRect();
    const horizontal = b.width > 40 && b.height <= 1, vertical = b.height > 40 && b.width <= 1;
    if (!horizontal && !vertical) continue;
    const ctm = ln.getScreenCTM();
    const scale = ctm ? Math.hypot(ctm.a, ctm.b) : 1;
    const pad = ((parseFloat(getComputedStyle(ln).strokeWidth) || 0) * scale) / 2 + 1;
    const L = Math.min(b.left, b.right) - (horizontal ? 0 : pad), R = Math.max(b.left, b.right) + (horizontal ? 0 : pad);
    const T = Math.min(b.top, b.bottom) - (vertical ? 0 : pad), B = Math.max(b.top, b.bottom) + (vertical ? 0 : pad);
    for (const t of texts) {
      const ox = Math.min(t.r, R - box.left) - Math.max(t.l, L - box.left);
      const oy = Math.min(t.b, B - box.top) - Math.max(t.t, T - box.top);
      if (ox > 1 && oy > 1) tl.push({ text: t.s.slice(0, 40), ox: +ox.toFixed(1), oy: +oy.toFixed(1) });
    }
  }
  const role = (sel) => document.querySelector(sel)?.textContent?.trim() ?? '';
  const w = (sel) => { const el = svg.querySelector(sel); if (!el) return 0; const b = el.getBoundingClientRect(); return Math.round(b.width); };
  return {
    step: Number(viz.getAttribute('data-animation-step')),
    phase: Number(viz.getAttribute('data-animation-phase')),
    final: Number(viz.getAttribute('data-animation-final-phase')),
    working: role('[data-role="working-line"]'),
    stored: role('[data-role="stored-line"]'),
    micError: !!svg.querySelector('[data-role="mic-error"]'),
    sysDone: !!svg.querySelector('[data-role="system-done"]'),
    sysStore: role('[data-role="system-store"]'),
    planChunks: svg.querySelectorAll('[data-role="plan-chunk"]').length,
    planWidth: w('[data-role="plan-chunk"]'),
    joinRequests: svg.querySelectorAll('[data-role="join-request"]').length,
    joinWaits: svg.querySelectorAll('[data-role="join-wait"]').length,
    speechRuns: svg.querySelectorAll('[data-role="speech-run"]').length,
    zoom: !!svg.querySelector('[data-role="zoom-chunk"]'),
    capNote: role('[data-role="cap-note"]'),
    tt, tl,
    texts: texts.map((t) => t.s),
  };
})()`;

const sig = (s) => [s.working, s.stored, s.micError, s.sysDone, s.sysStore, s.planChunks, s.planWidth, s.joinRequests, s.joinWaits, s.speechRuns, s.zoom, s.capNote].join('|');

async function stateAt(page, st, when) {
  const end = Date.now() + 30000;
  while (Date.now() < end) {
    const s = await page.evaluate(READ);
    if (s && !s.missing && s.step === st && when(s)) { await sleep(when.name ? 0 : 200); const t = await page.evaluate(READ); if (t && !t.missing && t.step === st && when(t)) return t; }
    await sleep(50);
  }
  return null;
}
const atPhase = (k) => (s) => s.phase === k;
const atFinal = (s) => s.phase === s.final;

async function open(page, lang, n, entry) {
  const first = entry === 'direct' ? `${URL}?step=${n}` : `${URL}?step=${n - 1}`;
  await page.goto(first);
  await page.evaluate(`localStorage.setItem('lang','${lang}'); localStorage.setItem('deep','0')`);
  await page.goto(first);
  if (entry === 'previous') {
    const prev = await stateAt(page, n - 2, () => true);
    if (!prev) return false;
    await page.press('ArrowRight');
  }
  return true;
}

const views = [
  { lang: 'en', width: 1440, phone: false },
  { lang: 'zh', width: 1440, phone: false },
  { lang: 'zh', width: 390, phone: true },
];
const cases = [];
let failures = 0;
const browser = await launch({ width: 1440, height: 900 });
try {
  for (const v of views) {
    for (const entry of ['direct', 'previous']) {
      for (const n of [2, 3, 4]) {
        const page = await browser.tab({ width: v.width, height: v.phone ? 844 : 900, mobile: v.phone });
        const ok = await open(page, v.lang, n, entry);
        const zero = ok ? await stateAt(page, n - 1, atPhase(0)) : null;
        const joinBefore = zero && n === 4 ? await stateAt(page, n - 1, atPhase(1)) : null;
        const joinAfter = zero && n === 4 ? await stateAt(page, n - 1, atPhase(2)) : null;
        const fin = zero ? await stateAt(page, n - 1, atFinal) : null;
        const problems = [];
        if (!zero) problems.push('phase 0 missing');
        if (!fin) problems.push('final state missing');
        if (zero && fin && sig(zero) === sig(fin)) problems.push(`no mechanism change: ${sig(fin)}`);
        if (n === 4) {
          if (!joinBefore || !joinAfter) problems.push('join phase missing');
          else if (!(joinBefore.joinRequests === 2 && joinBefore.joinWaits === 2)) problems.push(`join-before ${joinBefore.joinRequests} requests / ${joinBefore.joinWaits} waits`);
          else if (!(joinAfter.joinRequests === 1 && joinAfter.joinWaits === 1)) problems.push(`join-after ${joinAfter.joinRequests} requests / ${joinAfter.joinWaits} waits`);
        }
        if (fin?.tt.length) problems.push(`text overlap ${JSON.stringify(fin.tt.slice(0, 2))}`);
        if (fin?.tl.length) problems.push(`line through text ${JSON.stringify(fin.tl.slice(0, 2))}`);
        if (problems.length) failures++;
        if (fin && (v.lang === 'en' && !v.phone || v.lang === 'zh' && v.phone)) writeFileSync(`${out}/s${n}-${v.lang}-${v.phone ? '390' : 'desktop'}-${entry}.png`, await page.screenshot());
        cases.push({ lang: v.lang, width: v.width, entry, step: n,
          zero: zero && { phase: zero.phase, working: zero.working, stored: zero.stored, micError: zero.micError, sysDone: zero.sysDone, sysStore: zero.sysStore, planChunks: zero.planChunks, joinRequests: zero.joinRequests, joinWaits: zero.joinWaits, speechRuns: zero.speechRuns, zoom: zero.zoom },
          join: zero && n === 4 ? { before: joinBefore && { requests: joinBefore.joinRequests, waits: joinBefore.joinWaits, speechRuns: joinBefore.speechRuns }, after: joinAfter && { requests: joinAfter.joinRequests, waits: joinAfter.joinWaits, speechRuns: joinAfter.speechRuns } } : undefined,
          final: fin && { phase: fin.phase, working: fin.working, stored: fin.stored, micError: fin.micError, sysDone: fin.sysDone, sysStore: fin.sysStore, planChunks: fin.planChunks, joinRequests: fin.joinRequests, joinWaits: fin.joinWaits, speechRuns: fin.speechRuns, zoom: fin.zoom, capNote: fin.capNote.slice(0, 60) },
          problems });
        await page.close();
      }
    }
  }

  // every phase of the reflowed phone Step 4 panel
  const scan = [];
  const scanViews = [];
  for (const lang of ['en', 'zh']) {
    scanViews.push({ lang, width: 1440, phone: false });
    for (const width of [360, 390, 430]) scanViews.push({ lang, width, phone: true });
  }
  for (const v of scanViews) {
    const page = await browser.tab({ width: v.width, height: v.phone ? 844 : 900, mobile: v.phone });
    await open(page, v.lang, 4, 'direct');
    for (let k = 0; k <= 5; k++) {
      const s = await stateAt(page, 3, atPhase(k));
      const problems = [];
      if (!s) problems.push(`phase ${k} missing`);
      if (s?.tt.length) problems.push(`text overlap ${JSON.stringify(s.tt.slice(0, 2))}`);
      if (s?.tl.length) problems.push(`line through text ${JSON.stringify(s.tl.slice(0, 2))}`);
      const has = (re) => !!(s && s.texts.some((t) => re.test(t)));
      if (k === 0 || k === 1) {
        if (!has(/0–8 s|0–8 秒/) || !has(/8\.5–16 s|8\.5–16 秒/)) problems.push('run labels missing');
        if (!has(/8\.5 − 8 = 0\.5 s = 500 ms ≤ 850 ms|8\.5 − 8 = 0\.5 秒 = 500 毫秒 ≤ 850 毫秒/)) problems.push('gap arithmetic missing');
        if (s && s.speechRuns !== 2) problems.push(`speech runs ${s.speechRuns}`);
      }
      if (k === 1) {
        if (!has(/2 requests · 2 waits|2 个请求 · 等 2 次/)) problems.push('phase 1 count missing');
        if (s && (s.joinRequests !== 2 || s.joinWaits !== 2)) problems.push(`phase 1 ${s.joinRequests}/${s.joinWaits}`);
      }
      if (k === 2) {
        if (!has(/1 request · 1 wait|1 个请求 · 等 1 次/)) problems.push('phase 2 count missing');
        if (s && (s.joinRequests !== 1 || s.joinWaits !== 1)) problems.push(`phase 2 ${s.joinRequests}/${s.joinWaits}`);
      }
      if (k === 3) {
        if (!has(/EXAMPLE B|例 B/)) problems.push('example B identity missing');
        if (!has(/1 request · 1 wait|1 个请求 · 等 1 次/)) problems.push('example B one-chunk count missing');
      }
      if (k === 4 || k === 5) {
        if (!has(/EXAMPLE B|例 B/)) problems.push('example B identity missing');
        if (!has(/2 requests · 2 waits|2 个请求 · 等 2 次/)) problems.push('example B two-chunk count missing');
        if (!has(/0–8 s, 8\.5–16 s|0–8 秒、8\.5–16 秒|0–8, 8\.5–16 s|0–8、8\.5–16 秒/)) problems.push('example A inputs missing');
        if (!has(/2 requests \/ 2 waits → 1 request \/ 1 wait|2 个请求 \/ 等 2 次 → 1 个请求 \/ 等 1 次|2 req\/2 waits → 1 req\/1 wait|2 个请求\/等 2 次 → 1 个请求\/等 1 次/)) problems.push('example A counts missing');
      }
      if (problems.length) failures++;
      scan.push({ lang: v.lang, width: v.width, phone: v.phone, phase: k, tt: s?.tt ?? null, tl: s?.tl ?? null, texts: s?.texts ?? null, problems });
    }
    await page.close();
  }
  writeFileSync(`${out}/report.json`, JSON.stringify({ failures, cases, scan }, null, 2));
  console.log(JSON.stringify({ failures, cases: cases.map((c) => ({ lang: c.lang, width: c.width, entry: c.entry, step: c.step, problems: c.problems })), scan: scan.map((s) => ({ lang: s.lang, width: s.width, phase: s.phase, problems: s.problems })) }, null, 2));
} finally {
  await browser.close();
}
if (failures) process.exit(1);
