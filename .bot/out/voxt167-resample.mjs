// Voxt-167 gate: step 2 of microphone-to-voice-frames must draw 16,000 output
// times between 44,100 mic numbers, compute the second output from its two
// neighbours, and keep the phone first screen. Early state is phase 0, final is
// the step's last phase. NEGATIVE=1 tampers the DOM after one final state and
// expects the content gate to catch it.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { mkdirSync, writeFileSync } from 'node:fs';
const base = process.env.BASE || 'http://localhost:4334/learning-sglang';
const out = '.bot/out/voxt167-resample';
mkdirSync(out, { recursive: true });
const b = await launch({ port: 0, width: 1440, height: 900 });
const seed = await b.tab();
await seed.goto(`${base}/voxt/ch/microphone-to-voice-frames/`);
await seed.evaluate(`localStorage.setItem('lang','en')`);
await seed.close();
const fails = [];
const rows = [];
const STATE = `(async () => {
  const fig = document.querySelector('figure.viz');
  const norm = (s) => (s || '').replace(/\\s+/g, ' ').trim();
  const texts = () => [...fig.querySelectorAll('svg text')].map(t => norm(t.textContent));
  const svg = fig.querySelector('svg');
  const box = svg.getBoundingClientRect();
  const ts = [...svg.querySelectorAll('text')].filter(t => t.textContent.trim() && t.getBoundingClientRect().width > 0);
  const rects = ts.map(t => { const r = t.getBoundingClientRect(); return { s: t.textContent.trim().slice(0, 48), x: r.x, y: r.y, w: r.width, h: r.height, fs: parseFloat(getComputedStyle(t).fontSize) }; });
  const outside = rects.filter(r => r.x < box.x - 0.5 || r.x + r.w > box.x + box.width + 0.5 || r.y < box.y - 0.5 || r.y + r.h > box.y + box.height + 0.5);
  const overlaps = [];
  for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
    const a = rects[i], c = rects[j];
    const ix = Math.min(a.x + a.w, c.x + c.w) - Math.max(a.x, c.x);
    const iy = Math.min(a.y + a.h, c.y + c.h) - Math.max(a.y, c.y);
    if (ix > 1 && iy > 1) overlaps.push([a.s, c.s, Math.round(ix), Math.round(iy)]);
  }
  const visible = rects.filter(r => r.s !== 'loops' && r.s !== '循环');
  const cap = document.querySelector('.caption')?.getBoundingClientRect();
  const ctl = document.querySelector('.controls')?.getBoundingClientRect();
  const label = (re) => ts.find(t => re.test(norm(t.textContent)));
  const textX = (re) => { const t = label(re); return t ? t.getBoundingClientRect().x + t.getBoundingClientRect().width / 2 : null; };
  const fillOf = (re) => { const t = label(re); return t ? getComputedStyle(t).fill : null; };
  return {
    hydrated: fig.dataset.hydrated,
    counter: norm(document.querySelector('.counter')?.textContent),
    step: fig.dataset.animationStep, phase: fig.dataset.animationPhase, final: fig.dataset.animationFinalPhase,
    points: fig.querySelectorAll('[data-resample-points] circle').length,
    outDiamonds: fig.querySelectorAll('[data-resample-out] path').length,
    outPaths: [...fig.querySelectorAll('[data-resample-out] path')].map(p => p.getAttribute('d')),
    formula: !!fig.querySelector('[data-resample-formula]'),
    x20: textX(/^(input|输入) 0\.20$/i), x35: textX(/^(output|输出) 1 ≈ 0\.35$/i), x40: textX(/^(input|输入) 0\.40$/i),
    fill20: fillOf(/^(input|输入) 0\.20$/i), fill35: fillOf(/^(output|输出) 1 ≈ 0\.35$/i), fill40: fillOf(/^(input|输入) 0\.40$/i),
    captionTop: cap ? Math.round(cap.y) : null, controlsBottom: ctl ? Math.round(ctl.bottom) : null,
    minFs: Math.round(Math.min(...visible.map(r => r.fs)) * 100) / 100,
    outside, overlaps, texts: texts(),
  };
})()`;
async function waitFor(tab, want) {
  let last;
  for (let i = 0; i < 300; i++) {
    last = await tab.evaluate(STATE);
    if (last.hydrated === 'true' && last.counter === want.counter && (want.phase === undefined || last.phase === want.phase)) return last;
    await sleep(50);
  }
  throw new Error(`timed out waiting for ${JSON.stringify(want)}, last ${JSON.stringify({ c: last?.counter, p: last?.phase, s: last?.step })}`);
}
const diamond = (d) => {
  if (!d) return false;
  const nums = d.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? [];
  if (nums.length !== 8) return false;
  const pts = [[nums[0], nums[1]], [nums[2], nums[3]], [nums[4], nums[5]], [nums[6], nums[7]]];
  const cx = pts.reduce((s, p) => s + p[0], 0) / 4;
  const cy = pts.reduce((s, p) => s + p[1], 0) / 4;
  return pts.every(([x, y]) => Math.abs(Math.hypot(x - cx, y - cy) - 6) < 0.6);
};
const contentFails = (d, phone, lang) => {
  const f = [];
  const has = (s) => d.texts.some(t => t.includes(s));
  if (!d.formula) f.push('formula group missing');
  if (!has('44,100 ÷ 16,000 = 2.75625')) f.push('44,100 ÷ 16,000 = 2.75625 missing');
  if (!has('2.75625 − 2') || !has('= 0.75625')) f.push('2.75625 − 2 = 0.75625 missing');
  if (!has('1 − 0.75625 = 0.24375')) f.push('1 − 0.75625 = 0.24375 missing');
  if (phone ? !has('0.0488 + 0.3024 = 0.3512') : !has('0.04875 + 0.30250 = 0.35125')) f.push(`product line does not use the ${phone ? '3-decimal phone' : '5-decimal desktop'} weights`);
  if (lang === 'en' && (!has('coincide') || !has('coinciding is not copying'))) f.push('48,000 coincide/not-copying distinction missing');
  if (lang === 'zh' && (!has('重合') || !has('重合不等于复制'))) f.push('48,000 coincide/not-copying distinction missing');
  if (lang === 'en' && !has('same length')) f.push('same-length statement missing');
  if (lang === 'zh' && !has('长度不变')) f.push('same-length statement missing');
  if (lang === 'en' && !has('same speed')) f.push('same-speed statement missing');
  if (lang === 'zh' && !has('速度不变')) f.push('same-speed statement missing');
  if (has('land on every third input') || has('落在每第三个输入上')) f.push('ambiguous every-third wording still present');
  if (!has('output 0 = 0.10') && !has('输出 0 = 0.10')) f.push('output 0 label missing');
  if (!has('output 1 ≈ 0.35') && !has('输出 1 ≈ 0.35')) f.push('output 1 label missing');
  if (!has('input 0.20') && !has('输入 0.20')) f.push('input 0.20 label missing');
  if (!has('input 0.40') && !has('输入 0.40')) f.push('input 0.40 label missing');
  if (!has('48,000 ÷ 16,000 = 3')) f.push('48,000 ÷ 16,000 = 3 missing');
  if (lang === 'en' && !has('NEW EXAMPLE')) f.push('new-example label missing');
  if (lang === 'zh' && !has('新例子')) f.push('new-example label missing');
  if (!has('44,100 in → 16,000 out') && !has('44,100 进 → 16,000 出')) f.push('direction line missing');
  if (phone ? !has('0.244 × 0.20 + 0.756 × 0.40 ≈ 0.35') : !has('0.24375 × 0.20 + 0.75625 × 0.40 ≈ 0.35')) f.push('blend formula missing');
  const blendRe = /^(\d+\.\d+) × (\d+\.\d+) \+ (\d+\.\d+) × (\d+\.\d+) ≈ (\d+\.\d+)$/;
  const productRe = /^(\d+\.\d+) \+ (\d+\.\d+) = (\d+\.\d+) ≈ (\d+\.\d+)$/;
  const blend = d.texts.map((t) => t.match(blendRe)).find(Boolean);
  const product = d.texts.map((t) => t.match(productRe)).find(Boolean);
  if (!blend) f.push('blend line not parseable');
  if (!product) f.push('product line not parseable');
  if (blend && product) {
    const [, w1, x1, w2, x2, yBlend] = blend.map(Number);
    const [, p1, p2, sum, yProduct] = product.map(Number);
    const tol = phone ? 5e-5 : 5e-6;
    if (Math.abs(p1 - w1 * x1) > tol) f.push(`product1 ${p1} != displayed weight ${w1} × ${x1} = ${(w1 * x1).toFixed(6)}`);
    if (Math.abs(p2 - w2 * x2) > tol) f.push(`product2 ${p2} != displayed weight ${w2} × ${x2} = ${(w2 * x2).toFixed(6)}`);
    if (Math.abs(sum - (p1 + p2)) > 1e-9) f.push(`product sum ${sum} != ${p1} + ${p2}`);
    if (Math.abs(yProduct - Number(yBlend)) > 0.005) f.push(`product result ${yProduct} != blend result ${yBlend}`);
  }
  if (!(d.x20 < d.x35 && d.x35 < d.x40)) f.push(`output not between neighbours: ${d.x20} < ${d.x35} < ${d.x40}`);
  if (d.outPaths.length !== 2 || !d.outPaths.every(diamond)) f.push(`output markers are not four-vertex diamonds: ${JSON.stringify(d.outPaths)}`);
  if (d.fill20 !== 'rgb(47, 91, 234)' || d.fill40 !== 'rgb(47, 91, 234)') f.push(`neighbour labels not blue: ${d.fill20}, ${d.fill40}`);
  if (d.fill35 !== 'rgb(217, 119, 6)') f.push(`output label not amber: ${d.fill35}`);
  return f;
};
const cases = [
  { lang: 'en', w: 0 }, { lang: 'zh', w: 0 },
  { lang: 'zh', w: 360 }, { lang: 'zh', w: 390 }, { lang: 'zh', w: 430 }, { lang: 'en', w: 390 },
];
for (const c of cases) for (const entry of ['direct', 'previous']) {
  const tab = await b.tab(c.w ? { width: c.w, height: 844, mobile: true } : { width: 1440, height: 900 });
  await tab.goto(`${base}/voxt/ch/microphone-to-voice-frames/`);
  await tab.evaluate(`localStorage.setItem('lang','${c.lang}')`);
  if (entry === 'previous') {
    await tab.goto(`${base}/voxt/ch/microphone-to-voice-frames/?step=1`);
    await waitFor(tab, { counter: '01 / 10' });
    await tab.press('ArrowRight');
  } else {
    await tab.goto(`${base}/voxt/ch/microphone-to-voice-frames/?step=2`);
  }
  const tag = `${c.lang}-${c.w || 'desktop'}-${entry}`;
  const early = await waitFor(tab, { counter: '02 / 10', phase: '0' });
  writeFileSync(`${out}/${tag}-early.png`, await tab.screenshot());
  const fin = await waitFor(tab, { counter: '02 / 10', phase: early.final });
  writeFileSync(`${out}/${tag}-final.png`, await tab.screenshot());
  rows.push({ lang: c.lang, w: c.w, entry, early, final: fin });
  const fail = (m) => fails.push(`${tag}: ${m}`);
  if (early.step !== '1') fail(`early step ${early.step}`);
  if (fin.step !== '1') fail(`final step ${fin.step}`);
  if (early.points !== 0 || early.outDiamonds !== 0 || early.formula) fail(`early state not empty: points ${early.points} out ${early.outDiamonds} formula ${early.formula}`);
  const wantPoints = c.w ? 5 : 6;
  if (fin.points !== wantPoints) fail(`final points ${fin.points}, expected ${wantPoints}`);
  if (fin.outDiamonds !== 2) fail(`final out diamonds ${fin.outDiamonds}, expected 2`);
  for (const m of contentFails(fin, !!c.w, c.lang)) fail(m);
  if (fin.outside.length) fail(`${fin.outside.length} text outside svg: ${fin.outside.map(o => o.s).join(' | ')}`);
  if (fin.overlaps.length) fail(`${fin.overlaps.length} text overlaps: ${JSON.stringify(fin.overlaps.slice(0, 3))}`);
  if (fin.minFs < 10) fail(`min font ${fin.minFs}`);
  if (c.w && (fin.controlsBottom === null || fin.controlsBottom > 844)) fail(`controls bottom ${fin.controlsBottom} > 844`);
  if (c.w && (fin.captionTop === null || fin.captionTop > 844)) fail(`caption top ${fin.captionTop} > 844`);
  if (process.env.NEGATIVE === '1' && tag === 'zh-390-direct') {
    const caught = await tab.evaluate(`(() => {
      const fig = document.querySelector('figure.viz');
      const t = [...fig.querySelectorAll('svg text')].find(t => /^0\\.244 × 0\\.20 \\+ 0\\.756 × 0\\.40 ≈ 0\\.35$/.test(t.textContent.trim()));
      if (!t) return 'no phone blend line';
      t.textContent = '0.244 × 0.20 + 0.757 × 0.40 ≈ 0.35';
      const p = fig.querySelector('[data-resample-out] path');
      if (p) p.setAttribute('d', 'M0,0 l6,0 l-6,6 l-6,-6 z');
      return 'tampered';
    })()`);
    const tampered = await tab.evaluate(STATE);
    const tf = contentFails(tampered, true, 'zh');
    if (caught !== 'tampered' || !tf.length) fail(`negative control not caught (${caught}, ${JSON.stringify(tf)})`);
    if (!tf.some((m) => m.includes('product2'))) fail(`weight/product consistency control not caught: ${JSON.stringify(tf)}`);
    if (diamond(tampered.outPaths[0])) fail('geometry control not caught: tampered path still reads as a diamond');
  }
  await tab.close();
}
writeFileSync(`${out}/report.json`, JSON.stringify({ rows, fails }, null, 2));
console.log(rows.map(r => {
  const d = r.final;
  return `${r.lang}-${r.w || 'desktop'}-${r.entry}: phase ${r.early.phase}->${d.phase} points ${r.early.points}->${d.points} out ${r.early.outDiamonds}->${d.outDiamonds} formula ${r.early.formula}->${d.formula} x ${d.x20}/${d.x35}/${d.x40} ctl ${d.controlsBottom} minFs ${d.minFs} out ${d.outside.length} ov ${d.overlaps.length}`;
}).join('\n'));
console.log(fails.length ? `FAIL\n  ${fails.join('\n  ')}` : 'all pass');
await b.close();
process.exit(fails.length ? 1 : 0);
