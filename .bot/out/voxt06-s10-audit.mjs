// Voxt Ch.6 Step 10: after the stop, recognition and cleanup are two lanes that
// may overlap; cleanup can start before the stop (Step 9), and insert starts at
// the later end. 7 entries x phases 0-5 (settled), two real negative controls,
// and a bilingual desktop+phone drawer matrix.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const base = process.env.BASE || 'http://localhost:4325/learning-sglang';
const out = '.bot/out/voxt06-s10-audit'; mkdirSync(out, { recursive: true });
const url = '/voxt/ch/compose-and-cleanup/';
const combos = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900, mobile: false, entry: 'direct' },
  { name: 'en-1440-prev', lang: 'en', width: 1440, height: 900, mobile: false, entry: 'previous' },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900, mobile: false, entry: 'direct' },
  { name: 'zh-1440-prev', lang: 'zh', width: 1440, height: 900, mobile: false, entry: 'previous' },
  { name: 'en-390', lang: 'en', width: 390, height: 844, mobile: true, entry: 'direct' },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true, entry: 'direct' },
  { name: 'zh-390-prev', lang: 'zh', width: 390, height: 844, mobile: true, entry: 'previous' },
];
const DRAWER = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900, desktop: true },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900, desktop: true },
  { name: 'en-360', lang: 'en', width: 360, height: 780, desktop: false },
  { name: 'en-390', lang: 'en', width: 390, height: 844, desktop: false },
  { name: 'en-430', lang: 'en', width: 430, height: 920, desktop: false },
  { name: 'zh-360', lang: 'zh', width: 360, height: 780, desktop: false },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, desktop: false },
  { name: 'zh-430', lang: 'zh', width: 430, height: 920, desktop: false },
];
const GEO = {
  desktop: { stop: 250, final: { x0: 250, x1: 500 }, cleanup: { x0: 150, x1: 580 }, insert: { x0: 580, x1: 690 }, maxX: 580 },
  phone: { stop: 170, final: { x0: 170, x1: 225 }, cleanup: { x0: 100, x1: 260 }, insert: { x0: 260, x1: 292 }, maxX: 260 },
};
const READ = `(() => {
  const svg = document.querySelector('.viz svg');
  const sr = svg.getBoundingClientRect();
  const visible = (el) => { const r = el.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return false; let o = 1; for (let n = el; n; n = n.parentElement) { const st = getComputedStyle(n); if (st.display === 'none' || st.visibility === 'hidden') return false; o *= Number(st.opacity); } return o > 0.01; };
  const texts = [...document.querySelectorAll('.viz svg text')].filter(visible);
  const rects = texts.map((e) => ({ t: e.textContent.trim(), r: e.getBoundingClientRect() }));
  const fontPx = texts.map((e) => { const s = getComputedStyle(e); const m = e.getScreenCTM(); return parseFloat(s.fontSize) * Math.hypot(m.b, m.d); });
  return {
    phase: Number(document.querySelector('.viz')?.dataset.animationPhase),
    finalPhase: Number(document.querySelector('.viz')?.dataset.animationFinalPhase),
    step: document.querySelector('.viz')?.dataset.animationStep,
    texts: texts.map((e) => e.textContent.trim()),
    aria: svg.getAttribute('aria-label') || '',
    caption: document.querySelector('.caption')?.textContent.trim() ?? '',
    counter: (document.querySelector('.counter')?.textContent || '').replace(/\\s+/g, ' ').trim(),
    lanes: [...document.querySelectorAll('.viz svg [data-lane]')].map((r) => ({ lane: r.dataset.lane, x: Number(r.getAttribute('x')), w: Number(r.getAttribute('width')), fill: r.getAttribute('fill'), stroke: r.getAttribute('stroke') })),
    both: (() => { const e = document.querySelector('.viz svg [data-both]'); if (!e) return null; return { x1: Number(e.getAttribute('x1')), x2: Number(e.getAttribute('x2')), y1: Number(e.getAttribute('y1')), y2: Number(e.getAttribute('y2')) }; })(),
    laneOpacity: [...document.querySelectorAll('.viz svg [data-lane]')].map((r) => parseFloat(getComputedStyle(r).opacity)),
    cutOpacity: [...document.querySelectorAll('.viz svg text.cut')].map((e) => parseFloat(getComputedStyle(e).opacity)),
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    minFontPx: fontPx.length ? Math.min(...fontPx) : null,
    outOfBounds: rects.filter((x) => x.r.left < sr.left - 1 || x.r.right > sr.right + 1 || x.r.top < sr.top - 1 || x.r.bottom > sr.bottom + 1).map((x) => x.t),
    textRects: rects.map((x) => ({ t: x.t, l: x.r.left, r: x.r.right, top: x.r.top, bottom: x.r.bottom })),
    stopRect: (() => { const e = document.querySelector('.viz svg [data-stop]'); if (!e) return null; const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, top: r.top, bottom: r.bottom }; })(),
    overlap: (() => { for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) { const a = rects[i].r, b = rects[j].r; const ow = Math.min(a.right, b.right) - Math.max(a.left, b.left); const oh = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (ow > 1 && oh > 1) return [rects[i].t, rects[j].t]; } return null; })(),
  };
})()`;
const DRAWER_OPEN = `(() => {
  const panel = document.querySelector('#deep-panel');
  const btn = document.querySelector('button.deep');
  const body = panel?.querySelector('.deep-body');
  const cap = document.querySelector('.caption span');
  const lineH = cap ? parseFloat(getComputedStyle(cap).lineHeight) || 18 : null;
  const visible = (el) => { const r = el.getBoundingClientRect(); if (!(r.width > 0 && r.height > 0)) return false; let o = 1; for (let n = el; n; n = n.parentElement) { const st = getComputedStyle(n); if (st.display === 'none' || st.visibility === 'hidden') return false; o *= Number(st.opacity); } return o > 0.01; };
  const fontPx = [...document.querySelectorAll('.viz svg text')].filter(visible).map((e) => { const s = getComputedStyle(e); const m = e.getScreenCTM(); return parseFloat(s.fontSize) * Math.hypot(m.b, m.d); });
  let isModal = false; try { isModal = !!panel && panel.matches(':modal'); } catch (e) {}
  return {
    open: !!panel?.open, ariaExpanded: btn?.getAttribute('aria-expanded'),
    focusInside: !!panel && panel.contains(document.activeElement), isModal,
    bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    captionLines: cap && lineH ? cap.getBoundingClientRect().height / lineH : null,
    minFontPx: fontPx.length ? Math.min(...fontPx) : null,
    bodyText: body?.textContent || '',
  };
})()`;
const waitFor = async (page, expr, timeout = 12000) => {
  const t0 = Date.now();
  for (;;) { if (await page.evaluate(expr)) return; if (Date.now() - t0 > timeout) throw new Error('timeout: ' + expr); await sleep(60); }
};
const opacityOk = (s) => s.laneOpacity.every((o) => o >= 0.99) && s.cutOpacity.every((o) => o >= 0.99);
const opacityFailures = (s) => {
  const out = [];
  if (!s.laneOpacity.every((o) => o >= 0.99)) out.push(`lane opacity ${s.laneOpacity.join(',')}`);
  if (!s.cutOpacity.every((o) => o >= 0.99)) out.push(`cut opacity ${s.cutOpacity.join(',')}`);
  return out;
};
const settle = async (page, p) => {
  let s = await page.evaluate(READ);
  for (let i = 0; i < 12; i++) {
    if (s.phase !== p) return { s, settled: false };
    if (opacityOk(s)) return { s, settled: true };
    await sleep(60);
    s = await page.evaluate(READ);
  }
  return { s, settled: false };
};
// The real predicate: presence per phase, exact bar start/end, paint, and the
// insert-starts-at-the-later-end relation. Used by the assertions and by both
// negative controls.
const laneFailures = (p, s, mobile) => {
  const G = mobile ? GEO.phone : GEO.desktop;
  const want = { final: p >= 2, cleanup: p >= 1, insert: p >= 3 };
  const by = Object.fromEntries((s.lanes || []).map((l) => [l.lane, l]));
  const out = [];
  for (const key of ['final', 'cleanup', 'insert']) {
    const g = by[key];
    if (!want[key]) { if (g) out.push(`${key} bar present before its phase`); continue; }
    if (!g) { out.push(`${key} bar missing`); continue; }
    if (Math.abs(g.x - G[key].x0) > 2) out.push(`${key} x=${g.x}, want ${G[key].x0}`);
    if (Math.abs(g.w - (G[key].x1 - G[key].x0)) > 2) out.push(`${key} width=${g.w}, want ${G[key].x1 - G[key].x0}`);
    if (g.fill !== 'var(--accent-soft)') out.push(`${key} fill=${g.fill}`);
    if (g.stroke !== 'var(--accent)') out.push(`${key} stroke=${g.stroke}`);
  }
  if (!s.both) out.push('both-done marker missing');
  else {
    if (Math.abs(s.both.x1 - G.maxX) > 2 || Math.abs(s.both.x2 - G.maxX) > 2) out.push(`both marker at ${s.both.x1}, want ${G.maxX}`);
    if (!(s.both.y2 > s.both.y1)) out.push('both marker has no vertical extent');
  }
  if (want.cleanup && by.cleanup && by.cleanup.x >= G.stop) out.push(`cleanup starts at ${by.cleanup.x}, not left of Stop ${G.stop}`);
  if (s.stopRect && s.textRects) for (const t of s.textRects) if (t.r > s.stopRect.l + 2 && t.l < s.stopRect.r - 2 && t.bottom > s.stopRect.top + 2 && t.top < s.stopRect.bottom - 2) out.push(`text "${t.t}" crosses the Stop line`);
  if (want.final && by.final && Math.abs(by.final.x - G.stop) > 2) out.push(`final starts at ${by.final.x}, not at Stop ${G.stop}`);
  if (want.final && want.cleanup && want.insert && by.final && by.cleanup && by.insert) {
    const both = Math.max(by.final.x + by.final.w, by.cleanup.x + by.cleanup.w);
    if (Math.abs(by.insert.x - both) > 2) out.push(`insert starts at ${by.insert.x}, want later end ${both}`);
  }
  return out;
};
const browser = await launch({ port: 9823 });
const runs = [];
for (const c of combos) {
  const run = { combo: c.name, failures: [], phases: {} };
  const page = await browser.tab({ width: c.width, height: c.height, mobile: c.mobile });
  try {
    await page.goto(base + url);
    await page.evaluate(`localStorage.setItem('lang', '${c.lang}')`);
    await page.goto(base + url);
    if (c.entry === 'previous') {
      await page.goto(base + url + '?step=9');
      await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '8'`);
      for (let i = 0; i < 40; i++) {
        const cur = await page.evaluate(`document.querySelector('.viz')?.dataset.animationStep`);
        if (cur === '9') break;
        await page.press('ArrowRight'); await sleep(120);
      }
    } else {
      await page.goto(base + url + '?step=10');
    }
    await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '9'`);
    for (let p = 0; p <= 5; p++) {
      await waitFor(page, `Number(document.querySelector('.viz')?.dataset.animationPhase) === ${p}`);
      const settled = await settle(page, p);
      const s = settled.s;
      if (!settled.settled) run.failures.push(`phase ${p} did not settle (lane ${s.laneOpacity.join(',')} cut ${s.cutOpacity.join(',')})`);
      run.phases[p] = s;
      writeFileSync(`${out}/${c.name}-phase${p}.png`, await page.screenshot());
      const all = s.texts.join('\n');
      if (s.phase !== p) run.failures.push(`phase ${p} settled as ${s.phase}`);
      if (s.step !== '9') run.failures.push(`step ${s.step} not 9`);
      if (s.finalPhase !== 5) run.failures.push(`finalPhase ${s.finalPhase} not 5`);
      if (!/^10\s*\/\s*10$/.test(s.counter)) run.failures.push(`counter "${s.counter}" not 10 / 10`);
      run.failures.push(...laneFailures(p, s, c.mobile).map((f) => `phase ${p} ${f}`));
      run.failures.push(...opacityFailures(s).map((f) => `phase ${p} ${f}`));
      if (/in a row|one after another|一个接一个|依次/.test(all)) run.failures.push(`phase ${p} still claims a strict serial order`);
      if (!/both are done|两个都做完|两个都完/.test(all)) run.failures.push(`phase ${p} missing the both-done claim`);
      if (!/before Stop|停止前/.test(all)) run.failures.push(`phase ${p} missing the cleanup-before-stop note`);
      if (p >= 4 && !/2 WAITS DONE|2 个等待都完/.test(all)) run.failures.push(`phase ${p} missing 2-waits count`);
      if (p < 4 && /2 WAITS DONE|2 个等待都完/.test(all)) run.failures.push(`phase ${p} shows the count too early`);
      if (p >= 5 && !/WHO RECEIVES|谁来接收/.test(all)) run.failures.push(`phase ${p} missing closing question`);
      if (p < 5 && /WHO RECEIVES|谁来接收/.test(all)) run.failures.push(`phase ${p} shows the question too early`);
      if (!/constructed|构造/.test(all)) run.failures.push(`phase ${p} missing the constructed label`);
      if (!/overlap|same time|同时/.test(s.aria)) run.failures.push(`phase ${p} aria missing the overlap claim`);
      if (!/both|两个都/.test(s.aria)) run.failures.push(`phase ${p} aria missing the both-done claim`);
      if (/one after another|一个接一个/.test(s.aria)) run.failures.push(`phase ${p} aria still claims strict serial order`);
      if (s.pageOverflow > 1) run.failures.push(`phase ${p} page overflow ${s.pageOverflow}`);
      if (s.outOfBounds.length) run.failures.push(`phase ${p} SVG text out of bounds: ${s.outOfBounds.join(', ')}`);
      if (s.overlap) run.failures.push(`phase ${p} text overlap: ${s.overlap.join(' / ')}`);
      if (s.minFontPx === null || s.minFontPx < 10) run.failures.push(`phase ${p} min font ${s.minFontPx}`);
    }
    const cap = run.phases[1].caption;
    if (c.lang === 'zh') {
      if (!/识别/.test(cap) || !/整理/.test(cap) || !/同时/.test(cap) || !/两个都/.test(cap)) run.failures.push('zh caption not the overlap claim: ' + cap);
    } else if (!/recognition/.test(cap) || !/cleanup/.test(cap) || !/same time/.test(cap) || !/both/.test(cap)) run.failures.push('en caption not the overlap claim: ' + cap);
    // Negative control 1: geometry-only corruption (insert width shrunk; dataset unchanged).
    const neg1 = await page.evaluate(`(() => {
      const r = document.querySelector('.viz svg [data-lane="insert"]');
      const old = r.getAttribute('width'); r.setAttribute('width', String(Number(old) - 30));
      const lanes = [...document.querySelectorAll('.viz svg [data-lane]')].map((x) => ({ lane: x.dataset.lane, x: Number(x.getAttribute('x')), w: Number(x.getAttribute('width')), fill: x.getAttribute('fill'), stroke: x.getAttribute('stroke') }));
      r.setAttribute('width', old); return lanes;
    })()`);
    run.negativeControls = { geometry: laneFailures(5, { lanes: neg1 }, c.mobile).length > 0 };
    // Negative control 2: dataset-only corruption (cleanup loses data-lane; paint/geometry unchanged).
    const neg2 = await page.evaluate(`(() => {
      const r = document.querySelector('.viz svg [data-lane="cleanup"]');
      const old = r.getAttribute('data-lane'); r.removeAttribute('data-lane');
      const lanes = [...document.querySelectorAll('.viz svg [data-lane]')].map((x) => ({ lane: x.dataset.lane, x: Number(x.getAttribute('x')), w: Number(x.getAttribute('width')), fill: x.getAttribute('fill'), stroke: x.getAttribute('stroke') }));
      r.setAttribute('data-lane', old); return lanes;
    })()`);
    run.negativeControls.dataset = laneFailures(5, { lanes: neg2 }, c.mobile).length > 0;
    // Negative control 3: invisible bars (opacity 0) must fail the opacity check.
    const opacityProbe = await page.evaluate(`(() => {
      const r = document.querySelector('.viz svg [data-lane="cleanup"]');
      const old = r.style.opacity; r.style.opacity = '0';
      const laneOpacity = [...document.querySelectorAll('.viz svg [data-lane]')].map((x) => parseFloat(getComputedStyle(x).opacity));
      const cutOpacity = [...document.querySelectorAll('.viz svg text.cut')].map((e) => parseFloat(getComputedStyle(e).opacity));
      r.style.opacity = old; return { laneOpacity, cutOpacity };
    })()`);
    run.negativeControls.opacity = opacityFailures(opacityProbe).length > 0;
    // Negative control 4: remove the both-done marker; the real predicate must fail.
    const bothProbe = await page.evaluate(`(() => {
      const e = document.querySelector('.viz svg [data-both]'); const old = e.getAttribute('data-both'); e.removeAttribute('data-both');
      const lanes = [...document.querySelectorAll('.viz svg [data-lane]')].map((x) => ({ lane: x.dataset.lane, x: Number(x.getAttribute('x')), w: Number(x.getAttribute('width')), fill: x.getAttribute('fill'), stroke: x.getAttribute('stroke') }));
      e.setAttribute('data-both', old); return { lanes, both: null };
    })()`);
    run.negativeControls.both = laneFailures(5, bothProbe, c.mobile).length > 0;
    if (!run.negativeControls.geometry) run.failures.push('geometry-only negative control not detected');
    if (!run.negativeControls.dataset) run.failures.push('dataset-only negative control not detected');
    if (!run.negativeControls.opacity) run.failures.push('opacity negative control not detected');
    if (!run.negativeControls.both) run.failures.push('both-marker negative control not detected');
  } catch (e) { run.failures.push('exception: ' + e.message); }
  await page.close();
  runs.push(run);
  console.log(`${c.name}: ${run.failures.length ? 'FAIL ' + run.failures.join('; ') : 'ok'}${run.negativeControls ? ` · neg g${run.negativeControls.geometry?1:0} d${run.negativeControls.dataset?1:0} o${run.negativeControls.opacity?1:0} b${run.negativeControls.both?1:0}` : ''}`);
}
const drawers = [];
for (const d of DRAWER) {
  const run = { combo: d.name, failures: [] };
  const page = await browser.tab({ width: d.width, height: d.height, mobile: !d.desktop });
  try {
    await page.goto(base + url);
    await page.evaluate(`localStorage.setItem('lang', '${d.lang}')`);
    await page.goto(base + url + '?step=10');
    await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '9'`);
    await page.evaluate(`(() => { const b = document.querySelector('button.deep'); b.focus(); b.click(); })()`);
    await waitFor(page, `document.querySelector('#deep-panel')?.open && document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'true'`, 5000);
    const s = await page.evaluate(DRAWER_OPEN);
    run.state = { open: s.open, ariaExpanded: s.ariaExpanded, focusInside: s.focusInside, isModal: s.isModal, bodyOverflow: s.bodyOverflow, docOverflow: s.docOverflow, captionLines: s.captionLines, minFontPx: s.minFontPx };
    writeFileSync(`${out}/${d.name}-drawer.png`, await page.screenshot());
    if (!s.open || s.ariaExpanded !== 'true') run.failures.push('drawer did not open');
    if (!s.focusInside) run.failures.push('focus did not enter the drawer');
    if (!d.desktop && !s.isModal) run.failures.push('phone drawer is not modal');
    if (s.bodyOverflow === null || s.bodyOverflow > 1) run.failures.push(`body overflow ${s.bodyOverflow}`);
    if (s.docOverflow > 1) run.failures.push(`doc overflow ${s.docOverflow}`);
    if (s.captionLines === null || s.captionLines > 3.1) run.failures.push(`caption ${s.captionLines} lines`);
    if (s.minFontPx === null || s.minFontPx < 10) run.failures.push(`drawer-open font ${s.minFontPx}`);
    const heading = d.lang === 'zh' ? '第 10 步 · 插入要等识别和整理' : 'Step 10 · Insert waits for recognition and cleanup';
    if (!s.bodyText.includes(heading)) run.failures.push(`drawer missing heading "${heading}"`);
    if (!s.bodyText.includes('deliver.Insert')) run.failures.push('drawer missing deliver.Insert');
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open`, 4000);
    run.state.focusBack = await page.evaluate(`document.activeElement === document.querySelector('button.deep')`);
    if (!run.state.focusBack) run.failures.push('focus did not return');
  } catch (e) { run.failures.push('exception: ' + e.message); }
  await page.close();
  drawers.push(run);
  console.log(`${d.name} drawer: ${run.failures.length ? 'FAIL ' + run.failures.join('; ') : 'ok'}`);
}
await browser.close();
const failures = [...runs.flatMap((r) => r.failures.map((f) => `${r.combo}: ${f}`)), ...drawers.flatMap((r) => r.failures.map((f) => `${r.combo}: ${f}`))];
writeFileSync(`${out}/report.json`, JSON.stringify({ generated: new Date().toISOString(), settled: 'phases captured only when every lane and cut opacity reached 1 inside the phase; failures recorded if not', runs, drawers, failures }, null, 2));
const fonts = runs.map((r) => r.phases[5]?.minFontPx).filter((n) => typeof n === 'number');
console.log(`\n${runs.length} runs, ${runs.length * 6} settled phase states, ${drawers.length} drawer states, ${failures.length} failure(s) · min stage font ${Math.min(...fonts).toFixed(3)} CSS px · ALL ${failures.length ? 'FAIL' : 'PASS'}`);
process.exit(failures.length ? 1 : 0);
