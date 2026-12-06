// Voxt Ch.16 (Voxt-72): Step 4 documents the manual checklist without ticking it;
// Step 6 marks the manual's coverage as dashed MANUAL, not REAL evidence.
// Phase combos for Steps 4 and 6; bilingual 360/390/430 drawer matrix.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const base = process.env.BASE || 'http://localhost:4321/learning-sglang';
const out = '.bot/out/voxt72-audit'; mkdirSync(out, { recursive: true });
const chapter = '/voxt/ch/logs-tests-and-evaluation/';
const combos = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900, mobile: false, entry: 'direct' },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900, mobile: false, entry: 'direct' },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true, entry: 'direct' },
  { name: 'zh-390-prev', lang: 'zh', width: 390, height: 844, mobile: true, entry: 'previous' },
];
const DRAWER = [
  { lang: 'en', width: 360, height: 780 }, { lang: 'en', width: 390, height: 844 }, { lang: 'en', width: 430, height: 920 },
  { lang: 'zh', width: 360, height: 780 }, { lang: 'zh', width: 390, height: 844 }, { lang: 'zh', width: 430, height: 920 },
];
const NAMES = { en: ['REAL MICROPHONE', 'PERMISSION DIALOGS', 'THE KEY LISTENER', 'READING OTHER APPS'], zh: ['真麦克风', '权限弹窗', '按键监听', '读别的 app'] };
const READ = `(() => {
  const svg = document.querySelector('.viz svg');
  const sr = svg.getBoundingClientRect();
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const texts = [...document.querySelectorAll('.viz svg text')].filter(vis);
  const rects = texts.map((e) => ({ t: e.textContent.trim(), r: e.getBoundingClientRect() }));
  const fontPx = texts.map((e) => { const s = getComputedStyle(e); const m = e.getScreenCTM(); return parseFloat(s.fontSize) * Math.hypot(m.b, m.d); });
  return {
    phase: Number(document.querySelector('.viz')?.dataset.animationPhase),
    finalPhase: Number(document.querySelector('.viz')?.dataset.animationFinalPhase),
    texts: texts.map((e) => e.textContent.trim()),
    aria: svg.getAttribute('aria-label') || '',
    svg: { left: sr.left, right: sr.right, top: sr.top, bottom: sr.bottom },
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    stepCounter: (document.querySelector('.counter')?.textContent || '').replace(/\s+/g, ' ').trim(),
    minFontPx: fontPx.length ? Math.min(...fontPx) : null,
    dashed: [...document.querySelectorAll('.viz svg rect')].filter((e) => e.getAttribute('stroke-dasharray')).length,
    loops: !!document.querySelector('.viz svg text.loops'),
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
    captionH: cap ? cap.getBoundingClientRect().height : null,
    captionBox: cap?.parentElement ? cap.parentElement.getBoundingClientRect().height : null,
    minFontPx: fontPx.length ? Math.min(...fontPx) : null,
  };
})()`;
const DRAWER_CLOSED = `(() => { const p = document.querySelector('#deep-panel'); const b = document.querySelector('button.deep'); return { open: !!p?.open, ariaExpanded: b?.getAttribute('aria-expanded'), focusBack: document.activeElement === b }; })()`;
const waitFor = async (page, expr, timeout = 9000) => { const t0 = Date.now(); for (;;) { if (await page.evaluate(expr)) return; if (Date.now() - t0 > timeout) throw new Error('timeout: ' + expr); await sleep(70); } };
const assertCommon = (fail, s, label) => {
  if (s.pageOverflow > 1) fail(`${label} page overflow ${s.pageOverflow}`);
  if (s.outOfBounds.length) fail(`${label} text outside svg: ${JSON.stringify(s.outOfBounds)}`);
  if (s.overlap) fail(`${label} text overlap: ${JSON.stringify(s.overlap)}`);
  if (s.minFontPx === null || s.minFontPx < 10) fail(`${label} stage font ${s.minFontPx}`);
};
const browser = await launch({ port: 9814 });
const runs = [];
for (const step of [{ n: 4, idx: 3, phases: 8 }, { n: 6, idx: 5, phases: 6 }]) {
  for (const c of combos) {
    const combo = `${step.n}/${c.name}`;
    const run = { combo, failures: [], phases: {} };
    const fail = (m) => run.failures.push(m);
    const page = await browser.tab({ width: c.width, height: c.height, mobile: c.mobile });
    try {
      await page.goto(base + chapter + '?step=1');
      await page.evaluate(`localStorage.setItem('lang', '${c.lang}')`);
      if (c.entry === 'previous') {
        await page.goto(`${base}${chapter}?step=${step.n - 1}`);
        await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '${step.idx - 1}'`);
        let at = false;
        for (let i = 0; i < 12 && !at; i++) { await page.press('ArrowRight'); await sleep(250); const cur = await page.evaluate(`document.querySelector('.viz')?.dataset.animationStep`); if (cur === String(step.idx)) at = true; else if (cur === String(step.idx + 1)) { await page.press('ArrowLeft'); await sleep(250); } }
        if (!at) throw new Error('previous entry never reached step');
      } else await page.goto(`${base}${chapter}?step=${step.n}`);
      await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '${step.idx}'`);
      for (let p = 0; p < step.phases; p++) {
        await waitFor(page, `Number(document.querySelector('.viz')?.dataset.animationPhase) === ${p}`, 12000);
        const s = await page.evaluate(READ); run.phases[p] = s;
        writeFileSync(`${out}/${step.n}-${c.name}-phase${p}.png`, await page.screenshot());
        const all = s.texts.join('\n');
        if (s.phase !== p) fail(`phase ${p} read as ${s.phase}`);
        if (s.finalPhase !== step.phases - 1) fail(`finalPhase ${s.finalPhase} != ${step.phases - 1}`);
        const wantCounter = `${String(step.n).padStart(2,'0')} / 06`;
        if (s.stepCounter !== wantCounter) fail(`step counter "${s.stepCounter}" != "${wantCounter}"`);
        assertCommon(fail, s, `phase ${p}`);
        if (step.n === 4) {
          const cards = s.texts.filter((t) => NAMES[c.lang].includes(t)).length;
          const pills = s.texts.filter((t) => /IN THE MANUAL|写进手册/.test(t)).length;
          const expectCards = Math.min(p, 4);
          if (cards !== expectCards) fail(`phase ${p} cards ${cards} != ${expectCards}`);
          if (pills !== expectCards) fail(`phase ${p} pills ${pills} != ${expectCards}`);
          if (s.texts.some((t) => t === '✓' || t === '□')) fail(`phase ${p} shows tick/box`);
          if (s.loops) fail(`phase ${p} still shows a loop badge`);
          const doc = c.lang === 'zh' ? /写进文档 · 这里没跑/ : /documented · not run here/;
          if ((p >= 5) !== doc.test(all)) fail(`phase ${p} documented line presence wrong`);
          if ((p >= 6) !== (/fake helper|假 helper/.test(all))) fail(`phase ${p} fake-helper line presence wrong`);
          if ((p >= 7) !== /mac-e2e/.test(all)) fail(`phase ${p} scripts line presence wrong`);
        } else {
          if (s.texts.some((t) => t === 'REAL' || /^REAL\b/.test(t))) fail(`phase ${p} still shows a REAL tag`);
          if (p >= 1 && s.texts.filter((t) => t === 'TEST' || t === '测试').length < 6) fail(`phase ${p} missing TEST tags`);
          if (p >= 2 && !s.texts.some((t) => t === 'SAMPLE' || t === '样本')) fail(`phase ${p} missing SAMPLE tag`);
          if (p >= 3) {
            if (s.texts.filter((t) => t === 'MANUAL' || t === '手册').length < 3) fail(`phase ${p} missing MANUAL tags`);
            if (s.dashed < 3) fail(`phase ${p} dashed rects ${s.dashed} < 3`);
          }
          if (p >= 4 && !/STILL OPEN|仍是空白/.test(all)) fail(`phase ${p} missing open band`);
          if (p >= 5 && !(/did not run|没跑/.test(all))) fail(`phase ${p} closing line does not say not run`);
          if (!(/dashed|虚线/.test(all) && /not run|没跑/.test(all))) fail(`phase ${p} subtitle does not distinguish dashed/not run`);
          const ariaOk = c.lang === 'zh' ? /虚线/.test(s.aria) && /没跑/.test(s.aria) : /dashed/.test(s.aria) && /not run/.test(s.aria);
          if (!ariaOk) fail(`phase ${p} aria-label does not distinguish manual coverage`);
        }
      }
      const cap = await page.evaluate(`document.querySelector('.caption')?.textContent.trim() ?? ''`);
      if (step.n === 4) { if (c.lang === 'zh' ? !/没有跑/.test(cap) : !/did not run/.test(cap)) fail('caption does not say not run: ' + cap); }
      else { if (c.lang === 'zh' ? !/没跑/.test(cap) : !/was not run/.test(cap)) fail('caption does not say not run: ' + cap); }
      await page.evaluate(`(() => { const b = document.querySelector('button.deep'); b.focus(); b.click(); })()`);
      await waitFor(page, `document.querySelector('#deep-panel')?.open && document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'true'`, 4000);
      const open = await page.evaluate(DRAWER_OPEN);
      let tabInside = true;
      for (let i = 0; i < 6; i++) { await page.press('Tab'); if (!(await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement)`))) tabInside = false; }
      await page.press('Escape');
      await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false'`, 4000);
      const closed = await page.evaluate(DRAWER_CLOSED);
      run.drawer = { open, closed, tabInside };
      if (!open.open || open.ariaExpanded !== 'true') fail('drawer did not open');
      if (!open.focusInside) fail('drawer focus did not enter');
      if (!open.isModal) fail('drawer is not modal');
      if (!tabInside) fail('Tab left the drawer');
      if (open.bodyOverflow === null || open.bodyOverflow > 1) fail(`drawer body overflow ${open.bodyOverflow}`);
      if (open.docOverflow > 1) fail(`drawer document overflow ${open.docOverflow}`);
      if (open.captionH === null || open.captionBox === null || open.captionH > open.captionBox + 1) fail('caption clipped');
    if (open.captionLines === null || open.captionLines > 5.2) fail(`caption ${open.captionLines} lines`);
      if (open.minFontPx === null || open.minFontPx < 10) fail(`drawer font ${open.minFontPx}`);
      if (closed.open || closed.ariaExpanded !== 'false') fail('drawer did not close');
      if (!closed.focusBack) fail('focus did not return');
      run.minFontPx = Math.min(run.phases[0].minFontPx, open.minFontPx ?? 99);
    } catch (e) { fail('exception: ' + e.message); }
    await page.close(); runs.push(run);
    console.log(`${combo}: ${run.failures.length ? 'FAIL ' + run.failures.join('; ') : 'ok'}${run.minFontPx ? ` · min font ${run.minFontPx.toFixed(3)} CSS px` : ''}`);
  }
}
// Bilingual 360/390/430 drawer matrix for both changed steps.
const drawerRuns = [];
for (const step of [{ n: 4, idx: 3 }, { n: 6, idx: 5 }]) for (const c of DRAWER) {
  const combo = `${step.n}/${c.lang}-${c.width}`;
  const run = { combo, failures: [] }; const fail = (m) => run.failures.push(m);
  const page = await browser.tab({ width: c.width, height: c.height, mobile: true });
  try {
    await page.goto(base + chapter + '?step=1');
    await page.evaluate(`localStorage.setItem('lang', '${c.lang}')`);
    await page.goto(`${base}${chapter}?step=${step.n}`);
    await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '${step.idx}'`);
    await page.evaluate(`(() => { const b = document.querySelector('button.deep'); b.focus(); b.click(); })()`);
    await waitFor(page, `document.querySelector('#deep-panel')?.open && document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'true'`, 4000);
    const open = await page.evaluate(DRAWER_OPEN);
    let tabInside = true;
    for (let i = 0; i < 8; i++) { await page.press('Tab'); if (!(await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement)`))) tabInside = false; }
    writeFileSync(`${out}/${step.n}-${c.lang}-${c.width}-drawer.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false'`, 4000);
    const closed = await page.evaluate(DRAWER_CLOSED);
    run.open = open; run.closed = closed; run.tabInside = tabInside;
    if (!open.open || open.ariaExpanded !== 'true') fail('did not open');
    if (!open.isModal) fail('not modal');
    if (!open.focusInside) fail('focus not inside');
    if (!tabInside) fail('Tab left the drawer');
    if (open.bodyOverflow === null || open.bodyOverflow > 1) fail(`body overflow ${open.bodyOverflow}`);
    if (open.docOverflow > 1) fail(`document overflow ${open.docOverflow}`);
    if (open.captionH === null || open.captionBox === null || open.captionH > open.captionBox + 1) fail('caption clipped');
    if (open.captionLines === null || open.captionLines > 5.2) fail(`caption ${open.captionLines} lines`);
    if (open.minFontPx === null || open.minFontPx < 10) fail(`font ${open.minFontPx}`);
    if (closed.open || closed.ariaExpanded !== 'false') fail('did not close');
    if (!closed.focusBack) fail('focus not back');
  } catch (e) { fail('exception: ' + e.message); }
  await page.close(); drawerRuns.push(run);
  console.log(`drawer ${combo}: ${run.failures.length ? 'FAIL ' + run.failures.join('; ') : 'ok'}${run.open?.minFontPx ? ` · min font ${run.open.minFontPx.toFixed(3)} CSS px` : ''}`);
}
await browser.close();
writeFileSync(`${out}/report.json`, JSON.stringify({ generated: new Date().toISOString(), runs, drawerRuns, failures: [...runs.flatMap((r) => r.failures.map((f) => `${r.combo}: ${f}`)), ...drawerRuns.flatMap((r) => r.failures.map((f) => `drawer ${r.combo}: ${f}`))] }, null, 2));
const total = [...runs.flatMap((r) => r.failures), ...drawerRuns.flatMap((r) => r.failures)];
const phaseStates = runs.reduce((n, r) => n + Object.keys(r.phases).length, 0);
console.log(`\n${runs.length} phase runs, ${phaseStates} phase states; ${drawerRuns.length} drawer runs, ${drawerRuns.length * 2} drawer states; ${total.length} failure(s) · ALL ${total.length ? 'FAIL' : 'PASS'}`);
process.exit(total.length ? 1 : 0);
