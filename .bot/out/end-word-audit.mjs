// Voxt Ch.28 Step 4 audit (Voxt-164): early/final mechanism states for
// English desktop, Chinese desktop and Chinese 390, through the direct and
// previous-step entries, plus a reduced-motion final state.
import { existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE ?? 'http://localhost:4335/learning-sglang';
const outDir = '.bot/out/end-word-audit';
if (!existsSync(outDir)) mkdirSync(outDir, { recursive: true });

const views = [
  { id: 'en-1440', width: 1440, height: 900, mobile: false, lang: 'en' },
  { id: 'zh-1440', width: 1440, height: 900, mobile: false, lang: 'zh' },
  { id: 'zh-390', width: 390, height: 844, mobile: true, lang: 'zh' },
];
const NEGATIVE = process.env.NEGATIVE === '1'; // negative control: break one expected value
const N = 3; // data-animation-step for step 4
const FINAL = 5; // PHASE_COUNTS[3] - 1

const expected = (lang) => ({ streamResult: 'hello world', retry: 'hello world',
  setting: lang === 'zh' ? '不显示：没有实时文字' : 'hidden: no live text', batchResult: 'hello world, over.' });

const collect = (tab, mobile) => tab.evaluate(`(() => {
  const f = document.querySelector('figure.viz');
  const svg = f && f.querySelector('svg');
  if (!svg) return null;
  const by = (x, y) => { const n = [...svg.querySelectorAll('text')].find((t) => +t.getAttribute('x') === x && +t.getAttribute('y') === y); return n ? n.textContent.trim() : null; };
  const texts = [...svg.querySelectorAll('text')].filter((t) => t.getClientRects().length);
  const rects = texts.map((t) => { const b = t.getBBox(); return { t: t.textContent.trim(), x: +b.x.toFixed(1), y: +b.y.toFixed(1), w: +b.width.toFixed(1), h: +b.height.toFixed(1) }; }).filter((r) => r.w > 0 && r.h > 0);
  const overlaps = [];
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i], b = rects[j];
    if (a.t === 'loops' || b.t === 'loops' || a.t === '循环' || b.t === '循环') continue;
    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (ox > 0.5 && oy > 0.5) overlaps.push({ a: a.t, b: b.t, ox: +ox.toFixed(2), oy: +oy.toFixed(2) });
  }
  const vb = svg.viewBox.baseVal;
  const past = rects.filter((r) => r.x < vb.x - 0.5 || r.x + r.w > vb.x + vb.width + 0.5 || r.y < vb.y - 0.5 || r.y + r.h > vb.y + vb.height + 0.5).map((r) => r.t);
  const mobile = ${mobile};
  const x = mobile ? 70 : 36;
  return {
    step: +f.dataset.animationStep, phase: +f.dataset.animationPhase, aria: svg.getAttribute('aria-label'),
    streamResult: by(x, mobile ? 138 : 260), retry: by(x, mobile ? 162 : 322),
    setting: by(mobile ? 196 : 386, mobile ? 132 : 198), batchResult: by(mobile ? 196 : 386, mobile ? 204 : 322),
    overlaps, past,
  };
})()`).catch(() => null);

const wait = async (tab, want) => {
  for (let i = 0; i < 200; i++) {
    const s = await collect(tab, want.mobile);
    if (s && s.step === N && (want.phase === 'final' ? s.phase === FINAL : s.phase === 0)) return s;
    await sleep(70);
  }
  return null;
};

// Sample a whole lap and return the first observed values for each phase.
const samplePhases = async (tab, mobile) => {
  const seen = new Map();
  const t0 = Date.now();
  while (Date.now() - t0 < 9000 && seen.size < 6) {
    const s = await collect(tab, mobile);
    if (s && s.step === N && !seen.has(s.phase)) {
      seen.set(s.phase, { streamResult: s.streamResult, retry: s.retry, setting: s.setting, batchResult: s.batchResult });
    }
    await sleep(50);
  }
  return Object.fromEntries([...seen.entries()].sort((a, b) => a[0] - b[0]));
};

const browser = await launch({ port: 0, width: 1440, height: 900 });
const rows = [];
const failures = [];
for (const v of views) {
  for (const entry of ['direct', 'prev']) {
    const tab = await browser.tab({ width: v.width, height: v.height, mobile: v.mobile });
    const first = entry === 'direct' ? 4 : 3;
    await tab.goto(`${base}/voxt/ch/end-word/?step=${first}`);
    await tab.evaluate(`localStorage.setItem('lang', '${v.lang}')`);
    await tab.goto(`${base}/voxt/ch/end-word/?step=${first}`);
    if (entry === 'prev') {
      for (let i = 0; i < 120; i++) {
        const s = await collect(tab, v.mobile);
        if (s && s.step === 2) break;
        await sleep(70);
      }
      await tab.press('ArrowRight');
    }
    const early = await wait(tab, { mobile: v.mobile, phase: 'early' });
    const earlyWant = NEGATIVE ? 'hello world' : '—';
    const shotE = early && await tab.screenshot();
    const final = await wait(tab, { mobile: v.mobile, phase: 'final' });
    const shotF = final && await tab.screenshot();
    const name = `s4-${v.id}-${entry}`;
    if (shotE) writeFileSync(`${outDir}/${name}-early.png`, shotE);
    if (shotF) writeFileSync(`${outDir}/${name}-final.png`, shotF);
    const want = expected(v.lang);
    const bad = [];
    if (!early) bad.push('no early state');
    if (!final) bad.push('no final state');
    if (early && final) {
      for (const k of Object.keys(want)) {
        if (early[k] !== earlyWant) bad.push(`early ${k} is ${JSON.stringify(early[k])}, not ${JSON.stringify(earlyWant)}`);
        if (final[k] !== want[k]) bad.push(`final ${k} is ${JSON.stringify(final[k])}, not ${JSON.stringify(want[k])}`);
      }
      if (early.phase !== 0 || final.phase !== FINAL) bad.push('wrong phases');
      if (final.overlaps.length) bad.push(`final overlaps: ${JSON.stringify(final.overlaps)}`);
      if (final.past.length) bad.push(`final out of bounds: ${JSON.stringify(final.past)}`);
      if (!final.aria || !(v.lang === 'zh' ? final.aria.includes('只在停止后才读') : final.aria.includes('reads only after the stop'))) bad.push('final aria not on step 4');
    }
    let phases = null;
    if (entry === 'direct') {
      for (let attempt = 0; attempt < 3; attempt++) {
        await tab.goto(`${base}/voxt/ch/end-word/?step=4`);
        phases = await samplePhases(tab, v.mobile);
        if (Object.keys(phases).length === 6) break;
      }
      const wantSeq = [
        ['—', '—', '—', '—'],
        ['hello world', '—', '—', '—'],
        ['hello world', 'hello world', '—', '—'],
        ['hello world', 'hello world', want.setting, '—'],
        ['hello world', 'hello world', want.setting, 'hello world, over.'],
        ['hello world', 'hello world', want.setting, 'hello world, over.'],
      ];
      const got = Object.keys(phases);
      if (got.length !== 6) bad.push(`phase samples: got ${got.join(',')}`);
      let added = 0;
      for (let p = 0; p < 6; p++) {
        const v2 = phases[p];
        if (!v2) continue;
        const vals = [v2.streamResult, v2.retry, v2.setting, v2.batchResult];
        if (JSON.stringify(vals) !== JSON.stringify(wantSeq[p])) bad.push(`phase ${p} values ${JSON.stringify(vals)}`);
        const prev = p > 0 && phases[p - 1] ? [phases[p - 1].streamResult, phases[p - 1].retry, phases[p - 1].setting, phases[p - 1].batchResult] : null;
        if (prev && p <= 4) {
          const n = vals.filter((x, i) => x !== prev[i]).length;
          if (n !== 1) bad.push(`phase ${p} changed ${n} objects, not 1`);
          if (n === 1) added++;
        }
      }
      if (added !== 4) bad.push(`only ${added} one-object transitions`);
    }
    if (bad.length) failures.push({ case: name, bad });
    rows.push({ case: name, lang: v.lang, mobile: v.mobile, entry, early, final, phases, bad });
    await tab.close();
  }
}
// reduced motion: Chinese 390, final only
{
  const v = views[2];
  const tab = await browser.tab({ width: v.width, height: v.height, mobile: v.mobile, reducedMotion: true });
  await tab.goto(`${base}/voxt/ch/end-word/?step=4`);
  await tab.evaluate(`localStorage.setItem('lang', 'zh')`);
  await tab.goto(`${base}/voxt/ch/end-word/?step=4`);
  const red = await wait(tab, { mobile: true, phase: 'final' });
  const shot = red && await tab.screenshot();
  if (shot) writeFileSync(`${outDir}/s4-zh-390-reduced-final.png`, shot);
  const want = expected('zh');
  const bad = [];
  if (!red) bad.push('no reduced final');
  else for (const k of Object.keys(want)) if (red[k] !== want[k]) bad.push(`reduced ${k} is ${JSON.stringify(red[k])}`);
  if (bad.length) failures.push({ case: 's4-zh-390-reduced', bad });
  rows.push({ case: 's4-zh-390-reduced', lang: 'zh', mobile: true, entry: 'direct', reducedMotion: true, early: null, final: red, bad });
  await tab.close();
}
await browser.close();
writeFileSync(`${outDir}/report.json`, JSON.stringify({ rows, failures }, null, 2));
if (failures.length) process.exitCode = 1;
console.log(JSON.stringify({ cases: rows.length, failures }, null, 2));
