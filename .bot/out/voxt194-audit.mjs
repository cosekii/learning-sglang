// Voxt-194 audit (floating-pill Step 1): the NOTICE phase must keep the "!" glyph and
// its label apart in every view/entry, while the approved second-window mechanism
// (no second window before ANSWER; answer card stays put; 2nd window in ANSWER) holds.
// usage: BASE=http://localhost:4381/learning-sglang node .bot/out/voxt194-audit.mjs
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4381/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt194-audit';
if (!process.env.KEEP_OUT) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/floating-pill/`;
const report = { base, checks: 0, states: 0, entries: 0, failures: [], neg: [], rows: [], deep: [], reduced: [], notice: [], snapshots: [] };
const ok = (cond, msg) => { report.checks++; if (!cond) report.failures.push(msg); return !!cond; };
const PHASES = [0, 1, 2, 3, 4];
const MODES = ['HIDDEN', 'RECORDING', 'WORKING', 'NOTICE', 'ANSWER'];
const LANG_MODE = (L) => (L === 'zh' ? '模式 · ' : 'MODE · ');

const EXTRACT = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!svg) return { missing: true };
  const norm = (s) => s.replace(/\\s+/g, ' ').trim();
  const svgRect = svg.getBoundingClientRect();
  const visible = (el) => {
    for (let node = el; node && node !== document.documentElement; node = node.parentElement) {
      const cs = getComputedStyle(node);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
    }
    return true;
  };
  const texts = [...svg.querySelectorAll('text')].filter(visible).map((el) => {
    const b = el.getBBox(); const r = el.getBoundingClientRect(); const m = el.getScreenCTM();
    return { t: norm(el.textContent), cls: el.getAttribute('class') || '', x: b.x, y: b.y, w: b.width, h: b.height, left: r.left, right: r.right, top: r.top, bottom: r.bottom, cw: r.width, ch: r.height, font: m ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(m.b, m.d) : 0 };
  }).filter((t) => t.t);
  const inter = (a, b) => { const l = Math.max(a.left, b.left), r = Math.min(a.right, b.right), t = Math.max(a.top, b.top), bt = Math.min(a.bottom, b.bottom); return { w: Math.max(0, r - l), h: Math.max(0, bt - t) }; };
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const o = inter(texts[i], texts[j]);
    if (o.w > 0.5 && o.h > 0.5) overlaps.push({ a: texts[i].t.slice(0, 40), b: texts[j].t.slice(0, 40), w: +o.w.toFixed(2), h: +o.h.toFixed(2) });
  }
  const noticeBang = texts.find((t) => t.t === '!') || null;
  const noticeLabel = texts.find((t) => t.t === 'check the shortcut' || t.t === 'check shortcut' || t.t === '检查快捷键') || null;
  const noticePair = noticeBang && noticeLabel ? inter(noticeBang, noticeLabel) : null;
  const circles = [...svg.querySelectorAll('circle')].filter(visible).map((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, cx: el.getAttribute('cx'), cy: el.getAttribute('cy'), r: el.getAttribute('r') }; });
  const noticeCircle = circles.find((c) => c.r === '9' || c.r === '8') || null;
  const rects = [...svg.querySelectorAll('rect')].filter(visible).map((el) => { const b = el.getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height, left: el.getBoundingClientRect().left, right: el.getBoundingClientRect().right, top: el.getBoundingClientRect().top, bottom: el.getBoundingClientRect().bottom }; });
  const mainRect = rects.find((r) => (r.x === 200 && r.w === 320) || (r.x === 20 && r.w === 260)) || null;
  const overflow = texts.filter((t) => t.x < -0.5 || t.x + t.w > svg.viewBox.baseVal.width + 0.5).map((t) => t.t.slice(0, 50));
  const screenOverflow = texts.filter((t) => t.left < svgRect.left - 1 || t.right > svgRect.right + 1).map((t) => t.t.slice(0, 50));
  const verticalOverflow = texts.filter((t) => t.y < -0.5 || t.y + t.h > svg.viewBox.baseVal.height + 0.5).map((t) => t.t.slice(0, 50));
  const screenVerticalOverflow = texts.filter((t) => t.top < svgRect.top - 1 || t.bottom > svgRect.bottom + 1).map((t) => t.t.slice(0, 50));
  const cap = document.querySelector('.caption'); const capSpan = cap?.querySelector('span'); const controls = document.querySelector('.controls');
  return {
    step: Number(root.getAttribute('data-animation-step')), phase: Number(root.getAttribute('data-animation-phase')), finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: norm(document.querySelector('.counter')?.textContent ?? ''), lang: document.documentElement.dataset.lang || 'en', W: svg.viewBox.baseVal.width, H: svg.viewBox.baseVal.height,
    texts, overlaps, overflow, screenOverflow, verticalOverflow, screenVerticalOverflow,
    noticeBang, noticeLabel, noticePair, noticeCircle, mainRect,
    aria: svg.getAttribute('aria-label') || '', caption: norm(cap?.textContent ?? ''), captionClipped: !!(cap && capSpan && capSpan.getBoundingClientRect().height > cap.getBoundingClientRect().height + 1),
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    captionTop: cap ? cap.getBoundingClientRect().top : 0, controlsBottom: controls ? controls.getBoundingClientRect().bottom : 0,
    docHeight: document.documentElement.scrollHeight, svgH: svgRect.height,
    loops: texts.some((t) => t.t === 'loops' || t.t === '循环'),
  };
})()`;

const hydrated = (wantW, needLoop = true) => `(() => {
  const root = document.querySelector('.viz'); const svg = root?.querySelector('svg');
  const fill = document.querySelector('.lp-fill');
  const loopOk = ${needLoop} ? (!!fill && parseFloat(getComputedStyle(fill).animationDuration) > 0) : true;
  return !!root && !!svg && loopOk && root.getAttribute('data-animation-step') === '0' && Math.abs(svg.viewBox.baseVal.width - ${wantW}) < 0.5;
})()`;
async function waitHydrated(page, wantW, needLoop = true, timeout = 14000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) { try { if (await page.evaluate(hydrated(wantW, needLoop))) return true; } catch {} await sleep(70); }
  return false;
}
async function waitPhase(page, want, timeout = 4000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try { if (await page.evaluate(`Number(document.querySelector('.viz')?.getAttribute('data-animation-phase'))`) === want) return true; } catch {}
    await sleep(60);
  }
  return false;
}
const has = (d, s) => d.texts.some((t) => t.t === s);
const contains = (d, s) => d.texts.some((t) => t.t.includes(s));
const textAll = (d) => d.texts.map((t) => t.t).join('\n');

const views = [
  { name: 'en-desktop', lang: 'en', w: 1440, h: 900, phone: false },
  { name: 'zh-desktop', lang: 'zh', w: 1440, h: 900, phone: false },
  { name: 'en-360', lang: 'en', w: 360, h: 844, phone: true },
  { name: 'zh-360', lang: 'zh', w: 360, h: 844, phone: true },
  { name: 'en-390', lang: 'en', w: 390, h: 844, phone: true },
  { name: 'zh-390', lang: 'zh', w: 390, h: 844, phone: true },
  { name: 'en-430', lang: 'en', w: 430, h: 844, phone: true },
  { name: 'zh-430', lang: 'zh', w: 430, h: 844, phone: true },
];

function checkState(rec, d, entry, phase) {
  const name = `${rec.name} ${entry} p${phase}`;
  const L = rec.lang;
  ok(d.step === 0, `${name}: wrong step ${d.step}`);
  ok(d.phase === phase, `${name}: wrong phase ${d.phase}`);
  ok(d.counter.startsWith('01'), `${name}: counter ${d.counter}`);
  ok(d.caption === (L === 'zh' ? '浮窗和答案卡共用同一块窗口，它画五种模式。答案卡留着时，新浮窗另开一小块。' : 'The pill and answer card share one overlay that draws five modes. A kept answer card opens a second window for a new pill.'), `${name}: caption changed ${JSON.stringify(d.caption)}`);
  const modeLine = (L === 'zh' ? '模式 · ' : 'MODE · ') + MODES[phase];
  ok(has(d, modeLine), `${name}: mode line missing ${modeLine}`);
  const aria = d.aria;
  ok(aria.includes(L === 'zh' ? '五种模式' : 'five modes'), `${name}: aria modes`);
  ok(aria.includes(L === 'zh' ? '另开一块小窗' : 'second small window'), `${name}: aria second window rule`);
  // Notice phase: ! and its label must both be visible, apart, and inside the notice box.
  if (phase === 3) {
    ok(!!d.noticeBang, `${name}: ! missing`);
    ok(!!d.noticeLabel, `${name}: notice label missing`);
    const ov = d.noticePair;
    ok(!ov || !(ov.w > 0.5 && ov.h > 0.5), `${name}: ! and label overlap ${JSON.stringify(ov)}`);
    if (d.noticeBang && d.noticeLabel) {
      const gap = +(d.noticeLabel.left - d.noticeBang.right).toFixed(2);
      ok(gap >= 1, `${name}: label not right of ! (gap ${gap})`);
      if (d.noticeCircle) {
        const cgap = +(d.noticeLabel.left - d.noticeCircle.right).toFixed(2);
        ok(cgap >= 1, `${name}: label touches notice ring (gap ${cgap})`);
      }
      if (d.mainRect) {
        ok(d.noticeLabel.left >= d.mainRect.left + 1 && d.noticeLabel.right <= d.mainRect.right - 1, `${name}: label outside notice box ${JSON.stringify({ l: d.noticeLabel.left, r: d.noticeLabel.right, box: [d.mainRect.left, d.mainRect.right] })}`);
        ok(d.noticeBang.left >= d.mainRect.left + 1 && d.noticeBang.right <= d.mainRect.right - 1, `${name}: ! outside notice box`);
      }
      report.notice.push({ name, bang: { left: +d.noticeBang.left.toFixed(2), right: +d.noticeBang.right.toFixed(2) }, label: { left: +d.noticeLabel.left.toFixed(2), right: +d.noticeLabel.right.toFixed(2), w: +d.noticeLabel.cw.toFixed(2) }, gap: +(d.noticeLabel.left - d.noticeBang.right).toFixed(2), overlap: ov });
    }
  } else {
    ok(!d.noticeBang && !d.noticeLabel, `${name}: notice text present outside NOTICE`);
  }
  // Approved second-window mechanism from Voxt-159 stays intact.
  const win2 = contains(d, L === 'zh' ? '第二小窗' : '2nd window');
  const pillColor = contains(d, L === 'zh' ? '新听写浮窗' : 'new Transcribe pill') || contains(d, L === 'zh' ? '新浮窗' : 'new pill');
  const card = has(d, L === 'zh' ? '答案卡' : 'the answer card') || has(d, L === 'zh' ? '答案卡' : 'answer card');
  if (phase < 4) { ok(!win2, `${name}: second window before ANSWER`); ok(!card, `${name}: answer card before ANSWER`); }
  if (phase === 4) { ok(win2, `${name}: second window missing in ANSWER`); ok(card, `${name}: answer card missing in ANSWER`); ok(pillColor, `${name}: new pill text missing in ANSWER`); }
  // Geometry and phone budget.
  ok(d.overlaps.length === 0, `${name}: text overlaps ${JSON.stringify(d.overlaps)}`);
  ok(d.overflow.length === 0, `${name}: svg text overflow ${JSON.stringify(d.overflow)}`);
  ok(d.screenOverflow.length === 0, `${name}: screen text overflow ${JSON.stringify(d.screenOverflow)}`);
  ok(d.verticalOverflow.length === 0, `${name}: vertical text overflow ${JSON.stringify(d.verticalOverflow)}`);
  ok(d.screenVerticalOverflow.length === 0, `${name}: screen vertical overflow ${JSON.stringify(d.screenVerticalOverflow)}`);
  ok(d.docOverflow <= 1, `${name}: page overflow ${d.docOverflow}`);
  ok(!d.captionClipped, `${name}: caption clipped`);
  const font = Math.min(...d.texts.map((t) => t.font).filter((n) => n > 0));
  ok(font >= 10, `${name}: min visible font ${font}`);
  rec.minFont = rec.minFont === undefined ? font : Math.min(rec.minFont, font);
  if (rec.phone) {
    rec.controlsBottom = rec.controlsBottom === undefined ? d.controlsBottom : Math.max(rec.controlsBottom, d.controlsBottom);
    rec.captionTop = rec.captionTop === undefined ? d.captionTop : Math.min(rec.captionTop, d.captionTop);
    rec.docHeight = rec.docHeight === undefined ? d.docHeight : Math.max(rec.docHeight, d.docHeight);
    rec.svgH = rec.svgH === undefined ? d.svgH : Math.max(rec.svgH, d.svgH);
    ok(d.captionTop < 844, `${name}: caption top ${d.captionTop} not in first 844 px`);
    ok(d.controlsBottom <= 844, `${name}: controls bottom ${d.controlsBottom} > 844`);
  }
  if (!rec.reducedSeen && (rec.name === 'en-desktop' || rec.name === 'zh-desktop')) {
    // screenshot desktop NOTICE and ANSWER once per view for evidence
  }
}

const browser = await launch({ port: 9381 });
try {
  // Full phase matrix: 8 views x 2 entries (direct ?step=1 and previous step 2 -> ArrowLeft) x 5 phases.
  for (const view of views) {
    for (const entry of ['direct', 'previous']) {
      const rec = { ...view, name: `${view.name}-${entry}` };
      const page = await browser.tab({ width: view.w, height: view.h, mobile: view.phone });
      await page.preload(`try{localStorage.setItem('lang','${view.lang}')}catch{}`);
      report.entries++;
      if (entry === 'direct') {
        await page.goto(`${chapter}?step=1`);
      } else {
        await page.goto(`${chapter}?step=2`);
        // wait until the step-2 viz exists and hydration is done, then ArrowLeft
        for (let k = 0; k < 180; k++) {
          const ready = await page.evaluate(`(() => { const root = document.querySelector('.viz'); const svg = root?.querySelector('svg'); return !!root && !!svg && root.getAttribute('data-animation-step') === '1' && !!document.querySelector('.lp-fill'); })()`).catch(() => false);
          if (ready) break; await sleep(70);
        }
        await sleep(250);
        await page.press('ArrowLeft');
      }
      if (!await waitHydrated(page, view.phone ? 300 : 720)) {
        // maybe phase already advanced; still wait for step 0 root
        const end = Date.now() + 6000;
        let ready = false;
        while (Date.now() < end) {
          ready = await page.evaluate(`(() => { const root = document.querySelector('.viz'); const svg = root?.querySelector('svg'); return !!root && !!svg && root.getAttribute('data-animation-step') === '0'; })()`).catch(() => false);
          if (ready) break; await sleep(70);
        }
        if (!ready) { ok(false, `${rec.name}: not hydrated`); await page.close(); continue; }
      }
      for (const phase of PHASES) {
        if (phase === 0) {
          // first phase can pass quickly; retry by reloading once if already late
          if (!await waitPhase(page, 0, 900)) {
            await page.goto(`${chapter}?step=1`);
            if (!await waitHydrated(page, view.phone ? 300 : 720)) { ok(false, `${rec.name}: not hydrated for phase 0`); continue; }
          }
        } else if (!await waitPhase(page, phase, 3200)) {
          ok(false, `${rec.name} p${phase}: phase never reached`);
          continue;
        }
        await sleep(140);
        const d = await page.evaluate(EXTRACT);
        report.states++;
        checkState(rec, d, entry, phase);
        if (entry === 'direct' && (view.name === 'en-desktop' || view.name === 'zh-desktop' || view.name === 'en-390' || view.name === 'zh-390' || view.name === 'en-430' || view.name === 'zh-430' || view.name === 'en-360' || view.name === 'zh-360')) {
          report.snapshots.push({ view: view.name, lang: view.lang, phone: view.phone, phase, texts: d.texts.map((t) => t.t), mode: d.texts.find((t) => t.t.startsWith(LANG_MODE(view.lang)))?.t ?? null, caption: d.caption, aria: d.aria, noticePair: d.noticePair, notice: d.noticeBang && d.noticeLabel ? { bang: [d.noticeBang.left, d.noticeBang.right], label: [d.noticeLabel.left, d.noticeLabel.right] } : null, minFont: d.texts.length ? Math.min(...d.texts.map((t) => t.font).filter((n) => n > 0)) : null, svgH: d.svgH, captionTop: d.captionTop, controlsBottom: d.controlsBottom });
        }
        if ((view.name === 'en-desktop' || view.name === 'zh-desktop' || view.name === 'en-430' || view.name === 'zh-390') && entry === 'direct') {
          try { writeFileSync(`${out}/${view.name}-${entry}-p${phase}.png`, await page.screenshot()); } catch {}
        }
        // negative control once: restore the old centered label on desktop NOTICE and confirm the detector catches it
        if (view.name === 'en-desktop' && entry === 'direct' && phase === 3) {
          const nc = await page.evaluate(`(() => {
            const svg = document.querySelector('.viz svg');
            const el = [...svg.querySelectorAll('text')].find((t) => t.textContent.trim() === 'check the shortcut');
            const orig = { x: el.getAttribute('x'), a: el.getAttribute('text-anchor') };
            el.setAttribute('x', '372'); el.setAttribute('text-anchor', 'middle');
            const bang = [...svg.querySelectorAll('text')].find((t) => t.textContent.trim() === '!');
            const a = bang.getBoundingClientRect(), b = el.getBoundingClientRect();
            const w = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
            const h = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
            el.setAttribute('x', orig.x); el.setAttribute('text-anchor', orig.a);
            return { w: +w.toFixed(2), h: +h.toFixed(2) };
          })()`);
          const caught = nc.w > 1 && nc.h > 1;
          report.neg.push({ name: 'restore-centered-label', ...nc, caught });
          ok(caught, `negative control not caught ${JSON.stringify(nc)}`);
        }
      }
      report.rows.push({ name: rec.name, states: 5, minFont: rec.minFont ?? null, captionTop: rec.captionTop ?? null, controlsBottom: rec.controlsBottom ?? null, docHeight: rec.docHeight ?? null, svgH: rec.svgH ?? null });
      await page.close();
    }
  }

  // Reduced motion: every view, final ANSWER phase direct.
  for (const view of views) {
    const rec = { ...view, name: `reduced-${view.name}` };
    const page = await browser.tab({ width: view.w, height: view.h, mobile: view.phone, reducedMotion: true });
    await page.preload(`try{localStorage.setItem('lang','${view.lang}')}catch{}`);
    await page.goto(`${chapter}?step=1`);
    if (!await waitHydrated(page, view.phone ? 300 : 720, false)) { ok(false, `${rec.name}: not hydrated`); await page.close(); continue; }
    let d = await page.evaluate(EXTRACT);
    for (let k = 0; k < 50 && d.phase !== 4; k++) { await sleep(100); d = await page.evaluate(EXTRACT); }
    ok(d.phase === 4, `${rec.name}: reduced phase ${d.phase} != 4`);
    report.states++;
    checkState(rec, d, 'reduced', d.phase);
    ok(!d.loops, `${rec.name}: loops badge present in reduced motion`);
    report.reduced.push({ name: rec.name, phase: d.phase, minFont: rec.minFont ?? null, controlsBottom: rec.controlsBottom ?? null, captionTop: rec.captionTop ?? null });
    await page.close();
  }

  // Deep drawer: every view (en/zh x desktop + 360/390/430 phones).
  const deepBits = {
    en: ['One overlay window, five modes', 'overlayMode', 'second small window', 'session_overlay_window.go', 'overlay.go:15-22'],
    zh: ['一块浮窗，五种模式', 'overlayMode', '第二块小窗', 'session_overlay_window.go', 'overlay.go:15-22'],
  };
  for (const view of views) {
    const rec = { ...view, name: `deep-${view.name}` };
    const page = await browser.tab({ width: view.w, height: view.h, mobile: view.phone });
    await page.preload(`try{localStorage.setItem('lang','${view.lang}')}catch{}`);
    await page.goto(`${chapter}?step=1`);
    if (!await waitHydrated(page, view.phone ? 300 : 720)) { ok(false, `${rec.name}: not hydrated`); await page.close(); continue; }
    await sleep(250);
    await page.evaluate(`document.querySelector('button.deep')?.click()`);
    await sleep(450);
    const d = await page.evaluate(`(() => {
      const btn = document.querySelector('button.deep'); const panel = document.getElementById('deep-panel'); const body = document.querySelector('.deep-body');
      const pr = panel?.getBoundingClientRect();
      const svg = document.querySelector('.viz svg');
      const font = svg ? Math.min(...[...svg.querySelectorAll('text')].filter((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0.5 && r.height > 0.5 && cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05; }).map((el) => { const m = el.getScreenCTM(); return parseFloat(getComputedStyle(el).fontSize) * Math.hypot(m.b, m.d); })) : -1;
      const cap = document.querySelector('.caption'); const capSpan = cap?.querySelector('span');
      const outside = document.querySelector('.controls .seg'); outside?.focus();
      const focusAfterOutside = panel?.contains(document.activeElement);
      const items = panel ? [...panel.querySelectorAll('button:not(:disabled), a[href], [tabindex="0"]')] : [];
      const first = items[0], last = items[items.length - 1]; let afterShift = false, afterTab = false;
      if (first && last && first !== last) {
        first.focus(); panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }));
        afterShift = document.activeElement === last && panel.contains(document.activeElement);
        last.focus(); panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
        afterTab = document.activeElement === first && panel.contains(document.activeElement);
      }
      const bodyRect = body?.getBoundingClientRect();
      const katexEls = [...document.querySelectorAll('.deep-body .katex, .deep-body .katex-display, .deep-body .katex-html, .deep-body .katex-html > *')];
      const katexOverflow = katexEls.length && bodyRect ? Math.max(0, ...katexEls.map((el) => { const r = el.getBoundingClientRect(); return Math.max(0, bodyRect.left - r.left, r.right - bodyRect.right); })) : 0;
      const tables = [...document.querySelectorAll('.deep-body table')];
      const tableOverflow = Math.max(0, ...tables.map((t) => { const r = t.getBoundingClientRect(); return Math.max(t.scrollWidth - t.clientWidth, bodyRect ? bodyRect.left - r.left : 0, bodyRect ? r.right - bodyRect.right : 0); }));
      return { expanded: btn?.getAttribute('aria-expanded'), open: panel?.open, focusInside: panel?.contains(document.activeElement), matchesModal: !!panel?.matches(':modal'), focusAfterOutside, tab: { count: items.length, afterShift, afterTab },
        docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, bodyOverflow: body ? body.scrollWidth - body.clientWidth : -1,
        katexCount: katexEls.length, katexOverflow, tableCount: tables.length, tableOverflow,
        text: body?.innerText ?? '', panelRect: pr ? { w: pr.width, h: pr.height, top: pr.top, bottom: pr.bottom } : null, viewport: { w: innerWidth, h: innerHeight }, stageMinFont: font, captionClipped: !!(cap && capSpan && capSpan.getBoundingClientRect().height > cap.getBoundingClientRect().height + 1) };
    })()`);
    ok(d.expanded === 'true', `${rec.name}: aria-expanded ${d.expanded}`);
    ok(d.open === true, `${rec.name}: dialog not open`);
    ok(d.focusInside === true, `${rec.name}: focus not inside panel`);
    ok(d.matchesModal === true, `${rec.name}: dialog not modal`);
    ok(d.focusAfterOutside === true, `${rec.name}: background focus escaped modal`);
    ok(d.tab.count >= 2 && d.tab.afterShift && d.tab.afterTab, `${rec.name}: Tab containment ${JSON.stringify(d.tab)}`);
    ok(d.docOverflow <= 1, `${rec.name}: document overflow ${d.docOverflow}`);
    ok(d.bodyOverflow <= 1, `${rec.name}: deep body overflow ${d.bodyOverflow}`);
    ok(d.katexOverflow <= 1, `${rec.name}: deep KaTeX overflow ${d.katexOverflow}`);
    ok(d.tableOverflow <= 1, `${rec.name}: deep table overflow ${d.tableOverflow}`);
    ok(d.stageMinFont >= 10, `${rec.name}: stage min font with drawer open ${d.stageMinFont}`);
    ok(!d.captionClipped, `${rec.name}: caption clipped with drawer open`);
    ok(d.panelRect && d.panelRect.w > 0 && d.panelRect.w <= d.viewport.w + 1 && d.panelRect.h > 0 && d.panelRect.h <= d.viewport.h + 1, `${rec.name}: panel rect ${JSON.stringify(d.panelRect)}`);
    for (const s of deepBits[view.lang]) ok(d.text.includes(s), `${rec.name}: deep missing ${JSON.stringify(s)}`);
    await page.press('Escape'); await sleep(200);
    const after = await page.evaluate(`({ expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: document.getElementById('deep-panel')?.open, focusBack: document.activeElement?.classList.contains('deep') })`);
    ok(after.expanded === 'false' && after.open === false && after.focusBack === true, `${rec.name}: close state ${JSON.stringify(after)}`);
    report.deep.push({ name: rec.name, docOverflow: d.docOverflow, bodyOverflow: d.bodyOverflow, katexCount: d.katexCount, katexOverflow: d.katexOverflow, tableCount: d.tableCount, tableOverflow: d.tableOverflow, stageMinFont: d.stageMinFont, panelRect: d.panelRect });
    await page.close();
  }
} finally { await browser.close(); }

writeFileSync(`${out}/report.json`, JSON.stringify({ ...report, failures: report.failures.slice(0, 300), failureCount: report.failures.length }, null, 2));
console.log(`${report.entries} entries, ${report.states} states, ${report.checks} checks, ${report.failures.length} failures, ${report.reduced.length} reduced, ${report.deep.length} deep, ${report.neg.length} negative controls`);
for (const r of report.rows) console.log(`  ${r.name}: minFont=${r.minFont?.toFixed(3)} captionTop=${r.captionTop?.toFixed(2)} controlsBottom=${r.controlsBottom?.toFixed(2)}`);
for (const n of report.notice.filter((x) => x.name.startsWith('en-desktop-direct') || x.name.startsWith('zh-desktop-direct'))) console.log('  notice', JSON.stringify(n));
for (const f of report.failures.slice(0, 60)) console.log('FAIL ' + f);
process.exit(report.failures.length ? 1 : 0);
