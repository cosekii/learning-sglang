// Voxt Ch.6 Step 10: after the stop one text token passes three waits in a row.
// A card turns blue only after the token has arrived and that wait is done;
// only then does the token move on. 7 entries x settled phases 0-5, plus a
// bilingual 360/390/430 drawer matrix. Two negative controls call the same
// predicate the real assertions use (dataset-only and paint-only corruption).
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
  { name: 'en-360', lang: 'en', width: 360, height: 780 }, { name: 'en-390', lang: 'en', width: 390, height: 844 }, { name: 'en-430', lang: 'en', width: 430, height: 920 },
  { name: 'zh-360', lang: 'zh', width: 360, height: 780 }, { name: 'zh-390', lang: 'zh', width: 390, height: 844 }, { name: 'zh-430', lang: 'zh', width: 430, height: 920 },
];
const STATIONS = {
  desktop: [[46, 270], [130, 270], [335, 270], [540, 270], [540, 270], [540, 270]],
  phone: [[250, 100], [250, 152], [250, 248], [250, 344], [250, 344], [250, 344]],
};
const READ = `(() => {
  const svg = document.querySelector('.viz svg');
  const sr = svg.getBoundingClientRect();
  const inv = svg.getScreenCTM().inverse();
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const texts = [...document.querySelectorAll('.viz svg text')].filter(visible);
  const rects = texts.map((e) => ({ t: e.textContent.trim(), r: e.getBoundingClientRect() }));
  const fontPx = texts.map((e) => { const s = getComputedStyle(e); const m = e.getScreenCTM(); return parseFloat(s.fontSize) * Math.hypot(m.b, m.d); });
  const tok = document.querySelector('.viz svg [data-chain="text"]');
  let token = null;
  if (tok) {
    const r = tok.getBoundingClientRect();
    const p = svg.createSVGPoint(); p.x = r.left + r.width / 2; p.y = r.top + r.height / 2;
    const u = p.matrixTransform(inv); token = { x: u.x, y: u.y };
  }
  return {
    phase: Number(document.querySelector('.viz')?.dataset.animationPhase),
    finalPhase: Number(document.querySelector('.viz')?.dataset.animationFinalPhase),
    step: document.querySelector('.viz')?.dataset.animationStep,
    texts: texts.map((e) => e.textContent.trim()),
    aria: svg.getAttribute('aria-label') || '',
    caption: document.querySelector('.caption')?.textContent.trim() ?? '',
    counter: (document.querySelector('.counter')?.textContent || '').replace(/\\s+/g, ' ').trim(),
    gates: [...document.querySelectorAll('.viz svg [data-chain="gate"]')].map((g) => ({ done: g.dataset.done, fill: g.getAttribute('fill'), stroke: g.getAttribute('stroke') })),
    token,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    minFontPx: fontPx.length ? Math.min(...fontPx) : null,
    outOfBounds: rects.filter((x) => x.r.left < sr.left - 1 || x.r.right > sr.right + 1 || x.r.top < sr.top - 1 || x.r.bottom > sr.bottom + 1).map((x) => x.t),
    overlap: (() => { for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) { const a = rects[i].r, b = rects[j].r; const ow = Math.min(a.right, b.right) - Math.max(a.left, b.left); const oh = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top); if (ow > 1 && oh > 1) return [rects[i].t, rects[j].t]; } return null; })(),
  };
})()`;
const DRAWER_OPEN = `(() => {
  const panel = document.querySelector('#deep-panel');
  const btn = document.querySelector('button.deep');
  const body = panel?.querySelector('.deep-body');
  const cap = document.querySelector('.caption span');
  const lineH = cap ? parseFloat(getComputedStyle(cap).lineHeight) || 18 : null;
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const fontPx = [...document.querySelectorAll('.viz svg text')].filter(visible).map((e) => { const s = getComputedStyle(e); const m = e.getScreenCTM(); return parseFloat(s.fontSize) * Math.hypot(m.b, m.d); });
  let isModal = false; try { isModal = !!panel && panel.matches(':modal'); } catch (e) {}
  return {
    open: !!panel?.open, ariaExpanded: btn?.getAttribute('aria-expanded'),
    focusInside: !!panel && panel.contains(document.activeElement), isModal,
    bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    captionLines: cap && lineH ? cap.getBoundingClientRect().height / lineH : null,
    captionH: cap ? cap.getBoundingClientRect().height : null, captionBox: cap?.parentElement ? cap.parentElement.getBoundingClientRect().height : null,
    minFontPx: fontPx.length ? Math.min(...fontPx) : null,
    bodyText: body?.textContent || '',
  };
})()`;
const waitFor = async (page, expr, timeout = 12000) => {
  const t0 = Date.now();
  for (;;) { if (await page.evaluate(expr)) return; if (Date.now() - t0 > timeout) throw new Error('timeout: ' + expr); await sleep(60); }
};
// The real predicate. Same function for the assertions and the negative controls.
const gateFailures = (p, s, mobile) => {
  const out = [];
  for (let i = 0; i < 3; i++) {
    const done = p >= i + 2;
    const g = s.gates[i];
    if (!g) { out.push(`gate ${i + 1} missing`); continue; }
    if (g.done !== (done ? 'yes' : 'no')) out.push(`gate ${i + 1} done=${g.done}, want ${done ? 'yes' : 'no'}`);
    if (g.fill !== (done ? 'var(--accent-soft)' : 'var(--bg)')) out.push(`gate ${i + 1} fill=${g.fill}`);
    if (g.stroke !== (done ? 'var(--accent)' : 'var(--line)')) out.push(`gate ${i + 1} stroke=${g.stroke}`);
  }
  if (!s.token) out.push('text token missing');
  else {
    const [x, y] = (mobile ? STATIONS.phone : STATIONS.desktop)[p];
    if (Math.abs(s.token.x - x) > 2 || Math.abs(s.token.y - y) > 2) out.push(`token at ${s.token.x.toFixed(1)},${s.token.y.toFixed(1)}, want ${x},${y}`);
  }
  return out;
};
const settle = async (page, p, mobile) => {
  const [ex, ey] = (mobile ? STATIONS.phone : STATIONS.desktop)[p];
  let s = await page.evaluate(READ);
  for (let i = 0; i < 9; i++) {
    if (s.phase !== p) return s;
    if (s.token && Math.abs(s.token.x - ex) <= 1 && Math.abs(s.token.y - ey) <= 1) return s;
    await sleep(60);
    s = await page.evaluate(READ);
  }
  return s;
};
const browser = await launch({ port: 9822 });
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
      const s = await settle(page, p, c.mobile);
      run.phases[p] = s;
      writeFileSync(`${out}/${c.name}-phase${p}.png`, await page.screenshot());
      const all = s.texts.join('\n');
      if (s.phase !== p) run.failures.push(`phase ${p} settled as ${s.phase}`);
      if (s.step !== '9') run.failures.push(`step ${s.step} not 9`);
      if (s.finalPhase !== 5) run.failures.push(`finalPhase ${s.finalPhase} not 5`);
      if (!/^10\s*\/\s*10$/.test(s.counter)) run.failures.push(`counter "${s.counter}" not 10 / 10`);
      run.failures.push(...gateFailures(p, s, c.mobile).map((f) => `phase ${p} ${f}`));
      if (!/FINAL|识别/.test(all) || !/CLEANUP|整理/.test(all) || !/INSERT|插入/.test(all)) run.failures.push(`phase ${p} missing one of the three waits`);
      if (!/done|已完成/.test(all)) run.failures.push(`phase ${p} missing the done legend`);
      if (p >= 4 && !/3 WAITS|3 个等待/.test(all)) run.failures.push(`phase ${p} missing 3-waits count`);
      if (p < 4 && /3 WAITS|3 个等待/.test(all)) run.failures.push(`phase ${p} shows the count too early`);
      if (p >= 5 && !/WHO RECEIVES|谁来接收/.test(all)) run.failures.push(`phase ${p} missing closing question`);
      if (p < 5 && /WHO RECEIVES|谁来接收/.test(all)) run.failures.push(`phase ${p} shows the question too early`);
      if (c.lang === 'en' && !/three wait|text token/i.test(s.aria)) run.failures.push(`phase ${p} aria not about the wait chain`);
      if (c.lang === 'zh' && !/三个等待|文字/.test(s.aria)) run.failures.push(`phase ${p} zh aria not about the wait chain`);
      if (c.lang === 'en' && !/Final arrive after the stop|last cleanup piece/i.test(s.aria)) run.failures.push(`phase ${p} aria missing the Final/cleanup scope`);
      if (c.lang === 'zh' && !/停止之后才到|最后一片要整理/.test(s.aria)) run.failures.push(`phase ${p} zh aria missing the scope`);
      if (s.pageOverflow > 1) run.failures.push(`phase ${p} page overflow ${s.pageOverflow}`);
      if (s.outOfBounds.length) run.failures.push(`phase ${p} SVG text out of bounds: ${s.outOfBounds.join(', ')}`);
      if (s.overlap) run.failures.push(`phase ${p} text overlap: ${s.overlap.join(' / ')}`);
      if (s.minFontPx === null || s.minFontPx < 10) run.failures.push(`phase ${p} min font ${s.minFontPx}`);
    }
    const cap = run.phases[1].caption;
    if (c.lang === 'zh') {
      if (!/识别/.test(cap) || !/整理/.test(cap) || !/插入/.test(cap)) run.failures.push('zh caption missing a wait: ' + cap);
    } else if (!/recognition/.test(cap) || !/cleanup/.test(cap) || !/insert/.test(cap)) run.failures.push('en caption missing a wait: ' + cap);
    // Negative control 1: dataset-only corruption (paint stays done). Must fail the predicate.
    const neg1 = await page.evaluate(`(() => {
      const g = document.querySelectorAll('.viz svg [data-chain="gate"]')[0];
      const old = g.dataset.done; g.dataset.done = 'no';
      const read = [...document.querySelectorAll('.viz svg [data-chain="gate"]')].map((x) => ({ done: x.dataset.done, fill: x.getAttribute('fill'), stroke: x.getAttribute('stroke') }));
      g.dataset.done = old;
      return read;
    })()`);
    run.negativeControls = { dataset: gateFailures(5, { gates: neg1, token: run.phases[5].token }, c.mobile).length > 0 };
    // Negative control 2: paint-only corruption (dataset stays done). Must fail too.
    const neg2 = await page.evaluate(`(() => {
      const g = document.querySelectorAll('.viz svg [data-chain="gate"]')[0];
      const old = g.getAttribute('fill'); g.setAttribute('fill', 'var(--bg)');
      document.querySelector('.viz svg').getBoundingClientRect();
      const read = [...document.querySelectorAll('.viz svg [data-chain="gate"]')].map((x) => ({ done: x.dataset.done, fill: x.getAttribute('fill'), stroke: x.getAttribute('stroke') }));
      g.setAttribute('fill', old);
      return read;
    })()`);
    run.negativeControls.paint = gateFailures(5, { gates: neg2, token: run.phases[5].token }, c.mobile).length > 0;
    if (!run.negativeControls.dataset) run.failures.push('dataset-only negative control not detected');
    if (!run.negativeControls.paint) run.failures.push('paint-only negative control not detected');
  } catch (e) { run.failures.push('exception: ' + e.message); }
  await page.close();
  runs.push(run);
  console.log(`${c.name}: ${run.failures.length ? 'FAIL ' + run.failures.join('; ') : 'ok'}${run.negativeControls ? ` · neg ${run.negativeControls.dataset}/${run.negativeControls.paint}` : ''}`);
}
const drawers = [];
for (const d of DRAWER) {
  const run = { combo: d.name, failures: [] };
  const page = await browser.tab({ width: d.width, height: d.height, mobile: true });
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
    if (!s.isModal) run.failures.push('drawer is not modal on phone');
    if (s.bodyOverflow === null || s.bodyOverflow > 1) run.failures.push(`body overflow ${s.bodyOverflow}`);
    if (s.docOverflow > 1) run.failures.push(`doc overflow ${s.docOverflow}`);
    if (s.captionLines === null || s.captionLines > 3.1) run.failures.push(`caption ${s.captionLines} lines`);
    if (s.minFontPx === null || s.minFontPx < 10) run.failures.push(`drawer-open font ${s.minFontPx}`);
    const heading = d.lang === 'zh' ? '第 10 步 · 停止之后三个等待' : 'Step 10 · Three waits in a row after the stop';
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
writeFileSync(`${out}/report.json`, JSON.stringify({ generated: new Date().toISOString(), settled: 'phases captured after the token position stopped changing', runs, drawers, failures }, null, 2));
const fonts = runs.map((r) => r.phases[5]?.minFontPx).filter((n) => typeof n === 'number');
console.log(`\n${runs.length} runs, ${runs.length * 6} settled phase states, ${drawers.length} drawer states, ${failures.length} failure(s) · min stage font ${Math.min(...fonts).toFixed(3)} CSS px · ALL ${failures.length ? 'FAIL' : 'PASS'}`);
process.exit(failures.length ? 1 : 0);
