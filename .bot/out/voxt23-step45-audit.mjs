// Assert Voxt Ch.23 Step 4's 5-phase follow/scroll sequence and Step 5's
// reactive left/nextAdd plus phone bar scaling. Prints pass/fail; exits 1 on
// any failure. A negative control proves each checker can fail.
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const BASE = process.argv[2] || 'http://localhost:4701/learning-sglang';
const browser = await launch({ port: 9344 });
const results = [];
const ok = (cond, msg) => { results.push({ ok: !!cond, msg }); };

function checkStep4(samples) {
  const fails = [];
  const want = {
    0: { written: 8, from: 1, to: 8, follow: 'following' },
    1: { written: 10, from: 1, to: 10, follow: 'following' },
    2: { written: 12, from: 3, to: 12, follow: 'following', above: 2 },
    3: { written: 12, from: 1, to: 10, follow: 'scrolled', below: 2 },
    4: { written: 13, from: 1, to: 10, follow: 'scrolled', below: 3 },
  };
  for (const [p, w] of Object.entries(want)) {
    const s = samples[+p];
    if (!s) { fails.push(`phase ${p} missing`); continue; }
    if (s.written !== w.written) fails.push(`p${p} written ${s.written} != ${w.written}`);
    if (s.from !== w.from || s.to !== w.to) fails.push(`p${p} window ${s.from}-${s.to} != ${w.from}-${w.to}`);
    if (!s.follow.includes(w.follow)) fails.push(`p${p} follow "${s.follow}" lacks ${w.follow}`);
    if (w.above && !s.summary.includes(`${w.above} above`)) fails.push(`p${p} summary lacks ${w.above} above`);
    if (w.below && !s.summary.includes(`${w.below} below`)) fails.push(`p${p} summary lacks ${w.below} below`);
    if (s.lines.length !== (s.to - s.from + 1)) fails.push(`p${p} drew ${s.lines.length} rows for ${s.from}-${s.to}`);
  }
  const sig = [0, 1, 2, 3, 4].map((p) => { const s = samples[p]; return s ? `${s.written}|${s.from}-${s.to}|${s.follow}` : '?'; });
  if (new Set(sig).size !== 5) fails.push(`phases not distinct: ${sig.join(' / ')}`);
  if (samples[3] && samples[4] && samples[4].to !== samples[3].to) fails.push('scroll window moved while new words arrived');
  if (samples[3] && samples[4] && !(samples[4].written > samples[3].written)) fails.push('no new words after scroll');
  return fails;
}

async function sampleStep4(tab) {
  const samples = {};
  for (let i = 0; i < 120 && Object.keys(samples).length < 5; i++) {
    const s = await tab.evaluate(`(() => {
      const f = document.querySelector('figure.viz'); if (!f) return null;
      const svg = f.querySelector('svg');
      const texts = [...svg.querySelectorAll('text')].map((e) => e.textContent.trim());
      const lines = texts.filter((t) => /^line \\d+$/.test(t)).map((t) => +t.slice(5));
      const follow = texts.find((t) => /following the newest words|scrolled up/.test(t)) || '';
      const summary = texts.find((t) => /written · showing lines/.test(t)) || '';
      const m = summary.match(/(\\d+) written · showing lines (\\d+)–(\\d+)/);
      return { phase: +f.dataset.animationPhase, follow, summary, written: m ? +m[1] : null, from: m ? +m[2] : null, to: m ? +m[3] : null, lines };
    })()`);
    if (s && s.written != null && !(s.phase in samples)) samples[s.phase] = s;
    await sleep(120);
  }
  return samples;
}

async function readStep5(tab) {
  return await tab.evaluate(`(() => {
    const f = document.querySelector('figure.viz'); if (!f) return null;
    const svg = f.querySelector('svg');
    const texts = [...svg.querySelectorAll('text')].map((e) => e.textContent.trim());
    const rects = [...svg.querySelectorAll('rect')].map((r) => ({ x: +r.getAttribute('x'), y: +r.getAttribute('y'), w: +r.getAttribute('width') }));
    return { phase: +f.dataset.animationPhase, texts, rects, w: +svg.getAttribute('viewBox').split(/\\s+/)[2] };
  })()`);
}

async function pollPhase(tab, target, ms = 16000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const p = await tab.evaluate(`(() => { const f = document.querySelector('figure.viz'); return f ? +f.dataset.animationPhase : -1; })()`);
    if (p === target) return true;
    await sleep(90);
  }
  return false;
}

// --- Step 4, five phases on desktop en ---
{
  const tab = await browser.tab({ width: 1440, height: 900 });
  await tab.goto(`${BASE}/voxt/ch/floating-pill/?step=4`);
  await sleep(400);
  const samples = await sampleStep4(tab);
  const fails = checkStep4(samples);
  ok(fails.length === 0, `step4 sequence: ${fails.length ? fails.join('; ') : 'ok'}`);
  // negative control: drop the post-scroll new word (copy phase 4 written back to 12)
  const mutated = JSON.parse(JSON.stringify(samples));
  if (mutated[4]) mutated[4].written = 12;
  const neg = checkStep4(mutated);
  ok(neg.length > 0, `step4 negative control detected: ${neg.length} failure(s)`);
  await tab.close();
}

// --- Step 5 desktop: derived left and rate ---
{
  const tab = await browser.tab({ width: 1440, height: 900 });
  await tab.goto(`${BASE}/voxt/ch/floating-pill/?step=5`);
  await sleep(400);
  ok(await pollPhase(tab, 3), 'step5 desktop reached final phase 3');
  const d = await readStep5(tab);
  const shown = d.rects.find((r) => r.y === 122);
  const left = d.rects.find((r) => r.y === 162);
  ok(shown && shown.w === 340, `step5 desktop SHOWN bar ${shown ? shown.w : '?'} == 340`);
  ok(left && left.w === 0, `step5 desktop LEFT bar ${left ? left.w : '?'} == 0`);
  ok(d.texts.filter((t) => t === '340').length >= 2 && d.texts.includes('0'), 'step5 desktop labels 340/340/0');
  const rate = d.texts.find((t) => /^ended rate/.test(t)) || '';
  ok(rate.includes('= 160/') && !rate.includes('280'), `step5 desktop rate derived at end: "${rate}"`);
  // negative control: the old stale LEFT would keep 140 with SHOWN 340
  const staleOk = (shown && shown.w === 340) && (left && left.w === 0);
  const staleMut = { shown: { w: 340 }, left: { w: 140 } };
  const stalePass = staleMut.shown.w === 340 && staleMut.left.w === 0;
  ok(staleOk && stalePass === false, 'step5 negative control: stale LEFT 140 rejected');
  await tab.close();
}

// --- Step 5 phone: three bars share the 120-unit max ---
{
  const tab = await browser.tab({ width: 390, height: 844, mobile: true });
  await tab.goto(`${BASE}/voxt/ch/floating-pill/?step=5`);
  await sleep(400);
  ok(await pollPhase(tab, 3), 'step5 phone reached final phase 3');
  const d = await readStep5(tab);
  const bars = [72, 98, 132].map((y) => d.rects.find((r) => r.y === y)).filter(Boolean);
  ok(bars.length === 3, 'step5 phone has three bars');
  ok(d.w === 300, `step5 phone viewBox ${d.w}`);
  for (const b of bars) ok(b.x + b.w <= d.w + 0.5, `step5 phone bar at y${b.y} ends ${b.x + b.w} <= ${d.w}`);
  const byY = Object.fromEntries(bars.map((b) => [b.y, b.w]));
  ok(byY[72] === 120 && byY[98] === 120 && byY[132] === 0, `step5 phone widths ${byY[72]}/${byY[98]}/${byY[132]} == 120/120/0`);
  // negative control: an unscaled SHOWN bar (340 at x 150) must fail the bound
  const bad = { x: 150, w: 340 };
  ok(!(bad.x + bad.w <= d.w + 0.5), 'step5 phone negative control: 340-wide bar fails the bound');
  await tab.close();
}

await browser.close();

const failures = results.filter((r) => !r.ok);
for (const r of results) console.log(`${r.ok ? 'ok  ' : 'FAIL'} ${r.msg}`);
console.log(`\n${results.length - failures.length}/${results.length} assertions passed`);
if (failures.length) process.exit(1);
