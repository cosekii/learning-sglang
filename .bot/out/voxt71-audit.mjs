// Voxt Ch.24 Step 3 (Voxt-71): the chat lane counts only microphone time:
// 30 s on, 45 s off held at 30 s, on again to 120 s, then 2 min off resets to 0 s.
// Zoom/Teams stay as comparisons, each changing in its own focused phase.
// Phase combos: 6 entries x 8 phases. Drawer matrix: en/zh x 360/390/430.
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { writeFileSync, mkdirSync } from 'node:fs';
const base = process.env.BASE || 'http://localhost:4321/learning-sglang';
const out = '.bot/out/voxt71-audit'; mkdirSync(out, { recursive: true });
const chapter = '/voxt/ch/meeting-detection/';
const STEP = 3; // 1-based
const STEP_INDEX = 2;
const combos = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900, mobile: false, entry: 'direct' },
  { name: 'en-1440-prev', lang: 'en', width: 1440, height: 900, mobile: false, entry: 'previous' },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900, mobile: false, entry: 'direct' },
  { name: 'zh-1440-prev', lang: 'zh', width: 1440, height: 900, mobile: false, entry: 'previous' },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true, entry: 'direct' },
  { name: 'zh-390-prev', lang: 'zh', width: 390, height: 844, mobile: true, entry: 'previous' },
];
const DRAWER = [
  { name: 'en-360', lang: 'en', width: 360, height: 780 },
  { name: 'en-390', lang: 'en', width: 390, height: 844 },
  { name: 'en-430', lang: 'en', width: 430, height: 920 },
  { name: 'zh-360', lang: 'zh', width: 360, height: 780 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844 },
  { name: 'zh-430', lang: 'zh', width: 430, height: 920 },
];
const FILL = [
  [0, 0, 0], [1, 0, 0], [1, 0.4, 0], [1, 1, 0],
  [1, 1, 0.25], [1, 1, 0.25], [1, 1, 1], [1, 1, 0],
];
const COUNTS = [
  ['0 s', '0 s', '0 s'], ['0 s', '0 s', '0 s'], ['0 s', '0.4 s', '0 s'], ['0 s', '1 s', '0 s'],
  ['0 s', '1 s', '30 s'], ['0 s', '1 s', '30 s'], ['0 s', '1 s', '120 s'], ['0 s', '1 s', '0 s'],
];
const FOCUS = [-1, 0, 1, 1, 2, 2, 2, 2];
const CHAT_SUB = [
  null, null, null, null,
  /on the mic · counting|用麦克风 · 累计/,
  /off 45 s · held at 30 s|停 45 秒 · 保持 30 秒/,
  /on again → 120 s|再开 → 120 秒/,
  /reset 0 s|清零/,
];
const DEFAULT_SUB = /2 min on the mic|麦克风用满 2 分钟/;
const READ_EXPR = `(() => {
  const svg = document.querySelector('.viz svg');
  const sr = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const vis = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const texts = [...document.querySelectorAll('.viz svg text')].filter(vis);
  const rects = texts.map((e) => ({ t: e.textContent.trim(), r: e.getBoundingClientRect() }));
  const svgText = (e) => {
    const s = getComputedStyle(e); const m = e.getScreenCTM();
    return parseFloat(s.fontSize) * Math.hypot(m.b, m.d);
  };
  return {
    phase: Number(document.querySelector('.viz')?.dataset.animationPhase),
    finalPhase: Number(document.querySelector('.viz')?.dataset.animationFinalPhase),
    focusLane: document.querySelector('.viz')?.dataset.focusLane,
    barFull: Number(document.querySelector('.viz')?.dataset.barFull),
    viewW: vb.width,
    svg: { left: sr.left, right: sr.right, top: sr.top, bottom: sr.bottom, width: sr.width },
    bars: [...document.querySelectorAll('.viz svg rect[data-lane]')].map((e) => ({ lane: Number(e.dataset.lane), r: e.getBoundingClientRect() })),
    counters: [...document.querySelectorAll('.viz svg text.lane-count')].map((e) => ({ lane: Number(e.dataset.lane), t: e.textContent.trim(), r: e.getBoundingClientRect() })),
    focus: (() => { const f = document.querySelector('.motion-focus'); if (!f) return null; const r = f.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom }; })(),
    texts: texts.map((e) => e.textContent.trim()),
    textRects: rects.map((x) => ({ t: x.t, l: x.r.left, rr: x.r.right, t2: x.r.top, b: x.r.bottom })),
    minFontPx: texts.length ? Math.min(...texts.map(svgText)) : null,
    aria: svg.getAttribute('aria-label') || '',
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    stepCounter: (document.querySelector('.counter')?.textContent || '').replace(/\\s+/g, ' ').trim(),
    overlap: (() => {
      const v = rects.filter((x) => x.t);
      for (let i = 0; i < v.length; i++) for (let j = i + 1; j < v.length; j++) {
        const a = v[i].r, b = v[j].r;
        const ow = Math.min(a.right, b.right) - Math.max(a.left, b.left);
        const oh = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
        if (ow > 1 && oh > 1) return [v[i].t, v[j].t];
      }
      return null;
    })(),
    outOfBounds: rects.filter((x) => x.r.left < sr.left - 1 || x.r.right > sr.right + 1 || x.r.top < sr.top - 1 || x.r.bottom > sr.bottom + 1).map((x) => x.t),
  };
})()`;
const DRAWER_OPEN = `(() => {
  const panel = document.querySelector('#deep-panel');
  const btn = document.querySelector('button.deep');
  const body = panel?.querySelector('.deep-body');
  const cap = document.querySelector('.caption span');
  const lineH = cap ? parseFloat(getComputedStyle(cap).lineHeight) || 18 : null;
  const capLines = cap && lineH ? cap.getBoundingClientRect().height / lineH : null;
  const visible = (el) => { const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0; };
  const fontPx = [...document.querySelectorAll('.viz svg text')].filter(visible).map((e) => {
    const s = getComputedStyle(e); const m = e.getScreenCTM();
    return parseFloat(s.fontSize) * Math.hypot(m.b, m.d);
  });
  let isModal = false; try { isModal = !!panel && panel.matches(':modal'); } catch (e) {}
  return {
    open: !!panel?.open,
    ariaExpanded: btn?.getAttribute('aria-expanded'),
    focusInside: !!panel && panel.contains(document.activeElement),
    isModal,
    bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    captionLines: capLines,
    captionH: cap ? cap.getBoundingClientRect().height : null,
    captionBox: cap?.parentElement ? cap.parentElement.getBoundingClientRect().height : null,
    minFontPx: fontPx.length ? Math.min(...fontPx) : null,
  };
})()`;
const DRAWER_CLOSED = `(() => {
  const panel = document.querySelector('#deep-panel');
  const btn = document.querySelector('button.deep');
  return { open: !!panel?.open, ariaExpanded: btn?.getAttribute('aria-expanded'), focusBack: document.activeElement === btn };
})()`;
const waitFor = async (page, expr, timeout = 9000) => {
  const t0 = Date.now();
  for (;;) { if (await page.evaluate(expr)) return; if (Date.now() - t0 > timeout) throw new Error('timeout: ' + expr); await sleep(70); }
};
const browser = await launch({ port: 9813 });
const runs = [];
for (const c of combos) {
  const run = { combo: c.name, failures: [], phases: {} };
  const page = await browser.tab({ width: c.width, height: c.height, mobile: c.mobile });
  try {
    await page.goto(base + chapter + '?step=1');
    await page.evaluate(`localStorage.setItem('lang', '${c.lang}')`);
    if (c.entry === 'previous') {
      await page.goto(`${base}${chapter}?step=${STEP - 1}`);
      await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '${STEP_INDEX - 1}'`);
      let at = false;
      for (let i = 0; i < 12 && !at; i++) {
        await page.press('ArrowRight'); await sleep(250);
        const cur = await page.evaluate(`document.querySelector('.viz')?.dataset.animationStep`);
        if (cur === String(STEP_INDEX)) at = true; else if (cur === String(STEP_INDEX + 1)) { await page.press('ArrowLeft'); await sleep(250); }
      }
      if (!at) throw new Error('previous entry never reached Step 3');
    } else {
      await page.goto(`${base}${chapter}?step=${STEP}`);
    }
    await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '${STEP_INDEX}'`);
    for (let p = 0; p <= 7; p++) {
      await waitFor(page, `Number(document.querySelector('.viz')?.dataset.animationPhase) === ${p}`, 12000);
      const s = await page.evaluate(READ_EXPR);
      run.phases[p] = s;
      writeFileSync(`${out}/${c.name}-phase${p}.png`, await page.screenshot());
      if (s.phase !== p) run.failures.push(`phase ${p} read as ${s.phase}`);
      if (s.finalPhase !== 7) run.failures.push(`finalPhase ${s.finalPhase} not 7`);
      if (s.counters.length !== 3) run.failures.push(`phase ${p} expected 3 counters, got ${s.counters.length}`);
      else for (let i = 0; i < 3; i++) {
        if (s.counters[i].lane !== i) run.failures.push(`phase ${p} counter lane ${s.counters[i].lane} != ${i}`);
        if (s.counters[i].r.width <= 0) run.failures.push(`phase ${p} counter ${i} not visible`);
        if (s.counters[i].t !== COUNTS[p][i]) run.failures.push(`phase ${p} lane ${i} count ${s.counters[i].t} != ${COUNTS[p][i]}`);
      }
      if (s.bars.length !== 3) run.failures.push(`phase ${p} expected 3 bars, got ${s.bars.length}`);
      else {
        const scale = s.svg.width / s.viewW;
        for (let i = 0; i < 3; i++) {
          const expect = FILL[p][i] * s.barFull * scale;
          const got = s.bars[i].r.width;
          if (Math.abs(got - expect) > 1.5) run.failures.push(`phase ${p} lane ${i} bar ${got.toFixed(1)}px != ${expect.toFixed(1)}px`);
        }
      }
      if (String(s.focusLane) !== String(FOCUS[p])) run.failures.push(`phase ${p} focus lane ${s.focusLane} != ${FOCUS[p]}`);
      if (FOCUS[p] >= 0 && s.focus && s.bars[FOCUS[p]]) {
        const b = s.bars[FOCUS[p]].r;
        if (b.top < s.focus.top - 8 || b.bottom > s.focus.bottom + 8) run.failures.push(`phase ${p} focus box does not cover lane ${FOCUS[p]}`);
      }
      if (p >= 4) { if (!CHAT_SUB[p].test(s.texts.join('\n'))) run.failures.push(`phase ${p} missing chat note`); }
      else if (!DEFAULT_SUB.test(s.texts.join('\n'))) run.failures.push(`phase ${p} missing default chat subtitle`);
      if (!s.aria) run.failures.push(`phase ${p} empty aria-label`);
      else if (c.lang === 'zh' ? !/只累计用麦克风的时间/.test(s.aria) : !/counts only time on the microphone/.test(s.aria)) run.failures.push(`phase ${p} aria-label does not describe Step 3`);
      if (!/^03\s*\/\s*04$/.test(s.stepCounter)) run.failures.push(`phase ${p} step counter "${s.stepCounter}"`);
      if (s.pageOverflow > 1) run.failures.push(`phase ${p} page horizontal overflow ${s.pageOverflow}`);
      if (s.outOfBounds.length) run.failures.push(`phase ${p} text outside svg: ${JSON.stringify(s.outOfBounds)}`);
      if (s.overlap) run.failures.push(`phase ${p} text overlap: ${JSON.stringify(s.overlap)}`);
      if (s.minFontPx === null || s.minFontPx < 10) run.failures.push(`phase ${p} stage font ${s.minFontPx}`);
      if (p >= 1) {
        let changed = 0;
        for (let i = 0; i < 3; i++) if (FILL[p][i] !== FILL[p - 1][i]) changed++;
        if (changed > 1) run.failures.push(`phase ${p} changes ${changed} lanes at once`);
        if (changed === 0) {
          const prevSub = run.phases[p - 1] ? run.phases[p - 1].texts.join('\n') : '';
          const keys = s.texts.filter((t) => CHAT_SUB[p]?.test(t));
          if (!keys.length) run.failures.push(`phase ${p} changes nothing and has no chat note`);
        }
      }
    }
    const cap = run.phases[0] ? await page.evaluate(`document.querySelector('.caption')?.textContent.trim() ?? ''`) : '';
    if (c.lang === 'zh' ? !/只累计麦克风时间/.test(cap) : !/only microphone time/.test(cap)) run.failures.push('caption missing only-mic: ' + cap);
    // Drawer open/close on this entry too (focus, modal, Tab containment, overflow, caption, font).
    await page.evaluate(`(() => { const b = document.querySelector('button.deep'); b.focus(); b.click(); })()`);
    await waitFor(page, `document.querySelector('#deep-panel')?.open && document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'true'`, 4000);
    const open = await page.evaluate(DRAWER_OPEN);
    let tabInside = true;
    for (let i = 0; i < 6; i++) { await page.press('Tab'); const inside = await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement)`); if (!inside) tabInside = false; }
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false'`, 4000);
    const closed = await page.evaluate(DRAWER_CLOSED);
    run.drawer = { open, closed, tabInside };
    if (!open.open || open.ariaExpanded !== 'true') run.failures.push('drawer did not open');
    if (!open.focusInside) run.failures.push('drawer focus did not enter');
    if (!open.isModal) run.failures.push('drawer is not modal');
    if (!tabInside) run.failures.push('Tab left the drawer');
    if (open.bodyOverflow === null || open.bodyOverflow > 1) run.failures.push(`drawer body overflow ${open.bodyOverflow}`);
    if (open.docOverflow > 1) run.failures.push(`drawer document overflow ${open.docOverflow}`);
    if (open.captionH === null || open.captionBox === null || open.captionH > open.captionBox + 1) run.failures.push('drawer caption clipped');
    if (open.captionLines === null || open.captionLines > (c.mobile ? 5.2 : 3.2)) run.failures.push(`drawer caption ${open.captionLines} lines`);
    if (open.minFontPx === null || open.minFontPx < 10) run.failures.push(`drawer stage font ${open.minFontPx}`);
    if (closed.open || closed.ariaExpanded !== 'false') run.failures.push('drawer did not close');
    if (!closed.focusBack) run.failures.push('focus did not return to Deep dive');
    run.minFontPx = Math.min(run.phases[0].minFontPx, open.minFontPx ?? 99);
  } catch (e) { run.failures.push('exception: ' + e.message); }
  await page.close(); runs.push(run);
  console.log(`${c.name}: ${run.failures.length ? 'FAIL ' + run.failures.join('; ') : 'ok'}${run.minFontPx ? ` · min font ${run.minFontPx.toFixed(3)} CSS px` : ''}`);
}
// Bilingual mobile drawer matrix: en/zh x 360/390/430.
const drawerRuns = [];
for (const c of DRAWER) {
  const run = { combo: c.name, failures: [] };
  const page = await browser.tab({ width: c.width, height: c.height, mobile: true });
  try {
    await page.goto(base + chapter + '?step=1');
    await page.evaluate(`localStorage.setItem('lang', '${c.lang}')`);
    await page.goto(`${base}${chapter}?step=${STEP}`);
    await waitFor(page, `document.querySelector('.viz')?.dataset.animationStep === '${STEP_INDEX}'`);
    await page.evaluate(`(() => { const b = document.querySelector('button.deep'); b.focus(); b.click(); })()`);
    await waitFor(page, `document.querySelector('#deep-panel')?.open && document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'true'`, 4000);
    const open = await page.evaluate(DRAWER_OPEN);
    let tabInside = true;
    for (let i = 0; i < 8; i++) { await page.press('Tab'); const inside = await page.evaluate(`document.querySelector('#deep-panel')?.contains(document.activeElement)`); if (!inside) tabInside = false; }
    writeFileSync(`${out}/${c.name}-drawer-open.png`, await page.screenshot());
    await page.press('Escape');
    await waitFor(page, `!document.querySelector('#deep-panel')?.open && document.querySelector('button.deep')?.getAttribute('aria-expanded') === 'false'`, 4000);
    const closed = await page.evaluate(DRAWER_CLOSED);
    run.open = open; run.closed = closed; run.tabInside = tabInside;
    if (!open.open || open.ariaExpanded !== 'true') run.failures.push('did not open');
    if (!open.isModal) run.failures.push('not modal');
    if (!open.focusInside) run.failures.push('focus not inside');
    if (!tabInside) run.failures.push('Tab left the drawer');
    if (open.bodyOverflow === null || open.bodyOverflow > 1) run.failures.push(`body overflow ${open.bodyOverflow}`);
    if (open.docOverflow > 1) run.failures.push(`document overflow ${open.docOverflow}`);
    if (open.captionH === null || open.captionBox === null || open.captionH > open.captionBox + 1) run.failures.push('caption clipped');
    if (open.captionLines === null || open.captionLines > 5.2) run.failures.push(`caption ${open.captionLines} lines`);
    if (open.minFontPx === null || open.minFontPx < 10) run.failures.push(`font ${open.minFontPx}`);
    if (closed.open || closed.ariaExpanded !== 'false') run.failures.push('did not close');
    if (!closed.focusBack) run.failures.push('focus not back');
  } catch (e) { run.failures.push('exception: ' + e.message); }
  await page.close(); drawerRuns.push(run);
  console.log(`drawer ${c.name}: ${run.failures.length ? 'FAIL ' + run.failures.join('; ') : 'ok'}${run.open?.minFontPx ? ` · min font ${run.open.minFontPx.toFixed(3)} CSS px` : ''}`);
}
await browser.close();
writeFileSync(`${out}/report.json`, JSON.stringify({ generated: new Date().toISOString(), runs, drawerRuns, failures: [...runs.flatMap((r) => r.failures.map((f) => `${r.combo}: ${f}`)), ...drawerRuns.flatMap((r) => r.failures.map((f) => `drawer ${r.combo}: ${f}`))] }, null, 2));
const total = [...runs.flatMap((r) => r.failures), ...drawerRuns.flatMap((r) => r.failures)];
const fonts = runs.map((r) => r.minFontPx).filter((n) => typeof n === 'number');
console.log(`\n${runs.length} phase runs, ${runs.length * 8} phase states; ${drawerRuns.length} drawer runs, ${drawerRuns.length * 2} drawer states; ${total.length} failure(s) · min font ${fonts.length ? Math.min(...fonts).toFixed(3) : 'n/a'} CSS px · ALL ${total.length ? 'FAIL' : 'PASS'}`);
process.exit(total.length ? 1 : 0);
