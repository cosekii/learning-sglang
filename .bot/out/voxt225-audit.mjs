// Voxt-225 Step 4 (helper-permissions-hotkeys) audit: special-key route comparison,
// plus the compact phone Step 2 table touched for the chapter mobile gate.
// usage: BASE=http://localhost:4377/learning-sglang node .bot/out/voxt225-audit.mjs
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4377/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt225-audit';
if (!process.env.KEEP_OUT) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/helper-permissions-hotkeys/`;
const report = { base, checks: 0, states: 0, entries: 0, failures: [], shots: [], deep: [], neg: [], rows: [] };
const ok = (cond, msg) => { report.checks++; if (!cond) report.failures.push(msg); return !!cond; };
const fail = (msg) => { report.checks++; report.failures.push(msg); };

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
    const b = el.getBBox(); const r = el.getBoundingClientRect();
    const m = el.getScreenCTM();
    return {
      t: norm(el.textContent), cls: el.getAttribute('class') || '',
      x: b.x, y: b.y, w: b.width, h: b.height,
      left: r.left, right: r.right, top: r.top, bottom: r.bottom,
      fill: getComputedStyle(el).fill,
      font: m ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(m.b, m.d) : 0,
    };
  }).filter((t) => t.t);
  const rects = [...svg.querySelectorAll('rect')].filter(visible).map((el) => { const b = el.getBBox(); const cs = getComputedStyle(el); return { x: b.x, y: b.y, w: b.width, h: b.height, fill: el.getAttribute('fill'), stroke: el.getAttribute('stroke'), strokeStyle: cs.stroke, strokeWidth: cs.strokeWidth }; });
  const cssVar = (name) => { const d = document.createElement('span'); d.style.color = 'var(' + name + ')'; d.style.position = 'absolute'; d.style.visibility = 'hidden'; document.body.appendChild(d); const c = getComputedStyle(d).color; d.remove(); return c; };
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1) overlaps.push([a.t.slice(0, 28), b.t.slice(0, 28)]);
  }
  const overflow = texts.filter((t) => t.x < -0.5 || t.x + t.w > svg.viewBox.baseVal.width + 0.5).map((t) => t.t);
  const screenOverflow = texts.filter((t) => t.left < svgRect.left - 1 || t.right > svgRect.right + 1).map((t) => t.t);
  const cardContain = [];
  for (const r of rects.filter((r) => r.h >= 40 && r.w >= 100)) for (const t of texts) {
    const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
    if (cx > r.x && cx < r.x + r.w && cy > r.y && cy < r.y + r.h) {
      if (t.x < r.x - 1.5 || t.x + t.w > r.x + r.w + 1.5 || t.y < r.y - 1.5 || t.y + t.h > r.y + r.h + 1.5) cardContain.push({ t: t.t.slice(0, 28), rect: [r.x, r.y, r.w, r.h] });
    }
  }
  const cap = document.querySelector('.caption');
  const capSpan = cap?.querySelector('span');
  const controls = document.querySelector('.controls');
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: norm(document.querySelector('.counter')?.textContent ?? ''),
    lang: document.documentElement.dataset.lang || 'en',
    W: svg.viewBox.baseVal.width, H: svg.viewBox.baseVal.height,
    texts, rects, overlaps: overlaps.slice(0, 6), overflow, screenOverflow, cardContain: cardContain.slice(0, 6),
    aria: svg.getAttribute('aria-label') || '',
    caption: norm(cap?.textContent ?? ''),
    captionClipped: !!(cap && capSpan && capSpan.getBoundingClientRect().height > cap.getBoundingClientRect().height + 1),
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    controlsBottom: controls ? controls.getBoundingClientRect().bottom : 0,
    loops: texts.some((t) => t.t === 'loops' || t.t === '循环'),
    vars: { accent: cssVar('--accent'), eos: cssVar('--eos'), fg: cssVar('--fg'), line: cssVar('--line') },
  };
})()`;

const hydrated = (wantStep, wantW, reduced = false) => `(() => {
  const root = document.querySelector('.viz'); const svg = root?.querySelector('svg');
  const fill = document.querySelector('.lp-fill');
  const fillOk = ${reduced} ? !fill : (!!fill && parseFloat(getComputedStyle(fill).animationDuration) > 0);
  return !!root && !!svg && fillOk &&
    root.getAttribute('data-animation-step') === '${wantStep}' &&
    Math.abs(svg.viewBox.baseVal.width - ${wantW}) < 0.5;
})()`;

async function waitHydrated(page, stepIdx, wantW, reduced = false, timeout = 12000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try { if (await page.evaluate(hydrated(stepIdx, wantW, reduced))) return true; } catch {}
    await sleep(100);
  }
  return false;
}

const CAPTION = {
  en: 'Return and Paste last stop a recording only when Return finishing is on. Paste last pastes the saved result when idle.',
  zh: 'Return 和粘贴上一条只在开启 Return 结束时停止录音。粘贴上一条在空闲时粘贴已保存的结果。',
};
const has = (texts, s) => texts.some((t) => t.t === s);
const count = (texts, s) => texts.filter((t) => t.t === s).length;
const contains = (texts, s) => texts.some((t) => t.t.includes(s));
const allText = (texts) => texts.map((t) => t.t).join('\n');

function checkGeometry(rec, data) {
  ok(data.overlaps.length === 0, `${rec.name}: overlaps ${JSON.stringify(data.overlaps)}`);
  ok(data.overflow.length === 0, `${rec.name}: svg text overflow ${JSON.stringify(data.overflow)}`);
  ok(data.screenOverflow.length === 0, `${rec.name}: screen text overflow ${JSON.stringify(data.screenOverflow)}`);
  ok(data.cardContain.length === 0, `${rec.name}: text outside card ${JSON.stringify(data.cardContain)}`);
  ok(data.docOverflow <= 1, `${rec.name}: page overflow ${data.docOverflow}`);
  ok(!data.captionClipped, `${rec.name}: caption clipped`);
  const minFont = Math.min(...data.texts.map((t) => t.font).filter((n) => n > 0));
  ok(minFont >= 10, `${rec.name}: min visible font ${minFont}`);
  rec.minFont = rec.minFont === undefined ? minFont : Math.min(rec.minFont, minFont);
  if (rec.phone) {
    ok(data.controlsBottom <= 844, `${rec.name}: controls bottom ${data.controlsBottom} > 844`);
    rec.maxControls = Math.max(rec.maxControls ?? 0, data.controlsBottom);
  }
}

function verifyStep4(rec, data, phase) {
  const lang = rec.lang, phone = rec.phone;
  const T = data.texts;
  ok(data.step === 3, `${rec.name}@${phase}: step ${data.step} != 3`);
  ok(data.finalPhase === 3, `${rec.name}@${phase}: finalPhase ${data.finalPhase} != 3`);
  ok(data.counter.startsWith('04 /'), `${rec.name}@${phase}: counter ${data.counter}`);
  ok(data.lang === lang, `${rec.name}@${phase}: lang ${data.lang} != ${lang}`);
  ok(data.caption === CAPTION[lang], `${rec.name}@${phase}: caption ${JSON.stringify(data.caption)}`);
  if (phase === undefined) return;
  ok(data.phase === phase, `${rec.name}: phase ${data.phase} != ${phase}`);
  ok(data.loops === !rec.reduced, `${rec.name}@${phase}: loops badge ${data.loops} reduced ${rec.reduced}`);
  const title = phone ? (lang === 'zh' ? '特殊按键' : 'SPECIAL KEYS') : (lang === 'zh' ? '同一段录音 · 特殊按键' : 'SAME RECORDING · SPECIAL KEYS');
  ok(has(T, title), `${rec.name}@${phase}: missing title ${title}`);
  const sub1 = lang === 'zh' ? 'finish = 允许 Return 停下这段录音' : (phone ? 'finish = letting Return stop this recording' : 'finish = letting the Return key stop this recording');
  const sub2 = lang === 'zh' ? '沿用第 3 步的同一段 Transcribe 录音和结果卡' : (phone ? 'Same recording and result card as Step 3' : 'Same Transcribe recording and result card as Step 3');
  ok(has(T, sub1), `${rec.name}@${phase}: missing subtitle ${sub1}`);
  ok(has(T, sub2), `${rec.name}@${phase}: missing subtitle ${sub2}`);
  const head = lang === 'zh' ? ['按键', 'session 状态', 'finish', '路由', '结果'] : ['KEY', 'SESSION', 'FINISH', 'ROUTE', 'RESULT'];
  if (!phone) for (const h of head) ok(has(T, h), `${rec.name}@${phase}: missing header ${h}`);
  const fn1 = lang === 'zh' ? '粘贴上一条只在它自己的键是 Return 时停止。' : 'Paste last stops only on its own Return chord.';
  const fn2 = lang === 'zh' ? '路由先查这两个特殊键，再查普通听写表。' : 'Checked before the common dictation table.';
  ok(has(T, fn1), `${rec.name}@${phase}: missing footnote ${fn1}`);
  ok(has(T, fn2), `${rec.name}@${phase}: missing footnote ${fn2}`);
  // rows visible per phase
  const rowsShown = phase + 1;
  const finishKey = lang === 'zh' ? 'finish · trigger' : 'finish · trigger';
  const pasteKey = 'paste-last · trigger';
  ok(count(T, finishKey) === Math.min(rowsShown, 2), `${rec.name}@${phase}: finish row count ${count(T, finishKey)} != ${Math.min(rowsShown, 2)}`);
  ok(count(T, pasteKey) === Math.max(0, rowsShown - 2), `${rec.name}@${phase}: paste-last row count ${count(T, pasteKey)} != ${Math.max(0, rowsShown - 2)}`);
  const stopRoute = lang === 'zh' ? '路由：停止' : 'route: stop';
  const noneRoute = lang === 'zh' ? '路由：无动作' : 'route: none';
  const pasteRoute = lang === 'zh' ? '路由：粘贴' : 'route: paste';
  ok(count(T, stopRoute) === (phase === 3 ? 2 : 1), `${rec.name}@${phase}: stop route count ${count(T, stopRoute)}`);
  ok(count(T, noneRoute) === (phase >= 1 ? 1 : 0), `${rec.name}@${phase}: none route count ${count(T, noneRoute)}`);
  ok(count(T, pasteRoute) === (phase >= 2 ? 1 : 0), `${rec.name}@${phase}: paste route count ${count(T, pasteRoute)}`);
  ok(count(T, 'finish=true') === (phase === 3 ? 2 : 1), `${rec.name}@${phase}: finish=true count ${count(T, 'finish=true')}`);
  ok(count(T, 'finish=false') === (phase >= 1 ? 1 : 0), `${rec.name}@${phase}: finish=false count ${count(T, 'finish=false')}`);
  ok(count(T, 'finish —') === (phase >= 2 ? 1 : 0), `${rec.name}@${phase}: finish dash count ${count(T, 'finish —')}`);
  const atCursor = lang === 'zh' ? '光标处：“中午见。”' : 'AT CURSOR: “See you at noon.”';
  const cursorWant = phone ? [1, 1, 1, 2][phase] : [1, 1, 2, 3][phase];
  ok(T.filter((t) => t.t.includes(atCursor)).length === cursorWant, `${rec.name}@${phase}: cursor count ${T.filter((t) => t.t.includes(atCursor)).length} != ${cursorWant}`);
  ok((phase >= 1) === contains(T, lang === 'zh' ? '仍在录音' : 'still recording'), `${rec.name}@${phase}: still recording presence`);
  ok((phase >= 1) === contains(T, lang === 'zh' ? '没有结果卡' : 'no result card'), `${rec.name}@${phase}: no result card presence`);
  const notChecked = phone ? (lang === 'zh' ? '不看 finish' : 'finish not checked') : (lang === 'zh' ? '这里不看' : 'not checked here');
  const prevCard = phone ? (lang === 'zh' ? '粘贴上一张结果卡' : 'pastes previous card') : (lang === 'zh' ? '上一张结果卡' : 'previous result card');
  ok((phase >= 2) === contains(T, notChecked), `${rec.name}@${phase}: not checked presence`);
  ok((phase >= 2) === contains(T, prevCard), `${rec.name}@${phase}: previous card presence`);
  if (phone) {
    const lines = lang === 'zh'
      ? ['录音结束 → 光标处：“中午见。”', '什么都不做 · 仍在录音，没有结果卡', '不看 finish · 粘贴上一张结果卡到光标', '录音结束 → 光标处：“中午见。”']
      : ['recording ends → AT CURSOR: “See you at noon.”', 'does nothing · still recording, no result card', 'finish not checked · pastes previous card at cursor', 'recording ends → AT CURSOR: “See you at noon.”'];
    ok(count(T, lines[0]) === (phase === 3 ? 2 : 1), `${rec.name}@${phase}: phone row 1/4 line count ${count(T, lines[0])}`);
    ok((phase >= 1) === has(T, lines[1]), `${rec.name}@${phase}: phone row 2 line presence`);
    ok((phase >= 2) === has(T, lines[2]), `${rec.name}@${phase}: phone row 3 line presence`);
  }
  // legend: blue always, red only after row 2 arrives
  const blueLeg = phone ? (lang === 'zh' ? '停止/粘贴 → 结果' : 'stop/paste → result') : (lang === 'zh' ? '停止或粘贴 → 结果到光标' : 'stop or paste → result at cursor');
  const redLeg = phone ? (lang === 'zh' ? '无动作 → 继续录音' : 'none → still recording') : (lang === 'zh' ? '无动作 → 录音继续' : 'no action → recording continues');
  ok(has(T, blueLeg), `${rec.name}@${phase}: missing blue legend`);
  ok(has(T, redLeg) === (phase >= 1), `${rec.name}@${phase}: red legend presence`);
  // colors: route stop/paste blue, none red
  const stopEls = T.filter((t) => t.t === stopRoute || t.t === pasteRoute);
  const noneEls = T.filter((t) => t.t === noneRoute);
  for (const e of stopEls) ok(e.fill === data.vars.accent, `${rec.name}@${phase}: ${e.t} fill ${e.fill}`);
  for (const e of noneEls) ok(e.fill === data.vars.eos, `${rec.name}@${phase}: ${e.t} fill ${e.fill}`);
  // row rectangles: newest border is neutral --fg (never the route blue/red), older borders are --line
  const rowRects = data.rects.filter((r) => Math.abs(r.w - (phone ? 324 : 680)) < 0.5 && Math.abs(r.h - (phone ? 54 : 42)) < 0.5).sort((a, b) => a.y - b.y);
  ok(rowRects.length === rowsShown, `${rec.name}@${phase}: row rect count ${rowRects.length} != ${rowsShown}`);
  for (let i = 0; i < rowsShown; i++) {
    const r = rowRects[i];
    if (!r) continue;
    const want = i === phase ? data.vars.fg : data.vars.line;
    ok(r.strokeStyle === want, `${rec.name}@${phase}: row ${i + 1} border ${r.strokeStyle} != ${want} (width ${r.strokeWidth})`);
    ok(r.strokeStyle !== data.vars.accent && r.strokeStyle !== data.vars.eos, `${rec.name}@${phase}: row ${i + 1} border reuses route colour ${r.strokeStyle}`);
  }
  // ARIA follows the step
  const ariaBits = lang === 'zh' ? ['同一段 Transcribe 录音', 'finish=true', 'finish=false', 'paste-last', '关闭', '粘贴', '蓝色', '红色'] : ['same Transcribe recording', 'finish=true', 'finish=false', 'paste-last', 'stop', 'paste', 'Blue', 'red'];
  for (const s of ariaBits) ok(data.aria.includes(s), `${rec.name}@${phase}: aria missing ${JSON.stringify(s)}`);
  checkGeometry(rec, data);
}

const VIEWS = [
  { name: 'en-desktop-direct', lang: 'en', w: 1440, h: 900, mobile: false, phone: false, entry: 'direct' },
  { name: 'zh-desktop-direct', lang: 'zh', w: 1440, h: 900, mobile: false, phone: false, entry: 'direct' },
  { name: 'en-1440-prev', lang: 'en', w: 1440, h: 900, mobile: false, phone: false, entry: 'previous' },
  { name: 'zh-1440-prev', lang: 'zh', w: 1440, h: 900, mobile: false, phone: false, entry: 'previous' },
  { name: 'en-390-direct', lang: 'en', w: 390, h: 844, mobile: true, phone: true, entry: 'direct' },
  { name: 'zh-390-direct', lang: 'zh', w: 390, h: 844, mobile: true, phone: true, entry: 'direct' },
  { name: 'en-390-prev', lang: 'en', w: 390, h: 844, mobile: true, phone: true, entry: 'previous' },
  { name: 'zh-390-prev', lang: 'zh', w: 390, h: 844, mobile: true, phone: true, entry: 'previous' },
  { name: 'en-360-direct', lang: 'en', w: 360, h: 844, mobile: true, phone: true, entry: 'direct' },
  { name: 'zh-360-direct', lang: 'zh', w: 360, h: 844, mobile: true, phone: true, entry: 'direct' },
  { name: 'en-430-direct', lang: 'en', w: 430, h: 844, mobile: true, phone: true, entry: 'direct' },
  { name: 'zh-430-direct', lang: 'zh', w: 430, h: 844, mobile: true, phone: true, entry: 'direct' },
];

async function openStep4(page, view) {
  await page.goto(chapter);
  await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
  if (view.entry === 'direct') await page.goto(`${chapter}?step=4`);
  else { await page.goto(`${chapter}?step=3`); await sleep(300); await page.press('ArrowRight'); }
  return waitHydrated(page, 3, view.phone ? 340 : 720);
}

const browser = await launch({ width: 1440, height: 900 });
try {
  for (const view of VIEWS) {
    const page = await browser.tab({ width: view.w, height: view.h, mobile: view.mobile });
    const rec = { ...view, name: view.name };
    if (!await openStep4(page, view)) { fail(`${rec.name}: not hydrated at step 4`); await page.close(); continue; }
    report.entries++;
    const seen = new Map();
    const end = Date.now() + 14000;
    while (Date.now() < end && seen.size < 4) {
      let p = null;
      try { p = await page.evaluate(`Number(document.querySelector('.viz')?.getAttribute('data-animation-phase'))`); } catch {}
      if (p !== null && p >= 0 && p <= 3 && !seen.has(p)) {
        await sleep(380);
        const st = await page.evaluate(EXTRACT);
        if (st.phase === p && st.step === 3) { seen.set(p, st); report.states++; verifyStep4(rec, st, p); }
      }
      await sleep(70);
    }
    for (let p = 0; p < 4; p++) if (!seen.has(p)) fail(`${rec.name}: phase ${p} never captured`);
    report.rows.push({ name: rec.name, minFont: rec.minFont, maxControls: rec.maxControls, phases: [...seen.keys()].sort() });
    if (['en-desktop-direct', 'zh-desktop-direct', 'zh-430-direct'].includes(rec.name)) {
      const png = await page.screenshot();
      const f = `${out}/${rec.name}-s4-final.png`;
      writeFileSync(f, png); report.shots.push(f);
    }
    await page.close();
  }

  // Reduced motion: direct final phase only, no loops badge, same final text.
  for (const view of [
    { name: 'reduced-en-desktop', lang: 'en', w: 1440, h: 900, mobile: false, phone: false },
    { name: 'reduced-zh-390', lang: 'zh', w: 390, h: 844, mobile: true, phone: true },
  ]) {
    const page = await browser.tab({ width: view.w, height: view.h, mobile: view.mobile, reducedMotion: true });
    await page.goto(chapter);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
    await page.goto(`${chapter}?step=4`);
    if (!await waitHydrated(page, 3, view.phone ? 340 : 720, true)) { fail(`${view.name}: not hydrated`); await page.close(); continue; }
    report.entries++;
    await sleep(500);
    const st = await page.evaluate(EXTRACT);
    report.states++;
    verifyStep4({ ...view, reduced: true }, st, 3);
    await page.close();
  }

  // Phase PNGs for en desktop p0..p3 and zh 390 final.
  {
    const page = await browser.tab({ width: 1440, height: 900 });
    await page.goto(chapter);
    await page.evaluate(`localStorage.setItem('lang', 'en')`);
    await page.goto(`${chapter}?step=4`);
    await waitHydrated(page, 3, 720);
    const done = new Set();
    const end = Date.now() + 14000;
    while (Date.now() < end && done.size < 4) {
      let p = null;
      try { p = await page.evaluate(`Number(document.querySelector('.viz')?.getAttribute('data-animation-phase'))`); } catch {}
      if (p !== null && p >= 0 && p <= 3 && !done.has(p)) {
        await sleep(380);
        const still = await page.evaluate(`Number(document.querySelector('.viz')?.getAttribute('data-animation-phase'))`);
        if (still === p) {
          const png = await page.screenshot();
          const f = `${out}/en-desktop-s4-p${p}.png`;
          writeFileSync(f, png); report.shots.push(f); done.add(p);
        }
      }
      await sleep(60);
    }
    await page.close();
  }

  // Deep drawer at Step 4: all eight states (en/zh desktop + en/zh at 360/390/430).
  const deepViews = [
    { name: 'deep-en-desktop', lang: 'en', w: 1440, h: 900, mobile: false, phone: false },
    { name: 'deep-zh-desktop', lang: 'zh', w: 1440, h: 900, mobile: false, phone: false },
    ...['en', 'zh'].flatMap((lang) => [360, 390, 430].map((w) => ({ name: `deep-${lang}-${w}`, lang, w, h: 844, mobile: true, phone: true }))),
  ];
  for (const view of deepViews) {
    const page = await browser.tab({ width: view.w, height: view.h, mobile: view.mobile });
    await page.goto(chapter);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
    await page.goto(`${chapter}?step=4`);
    if (!await waitHydrated(page, 3, view.phone ? 340 : 720)) { fail(`${view.name}: not hydrated`); await page.close(); continue; }
    await sleep(500);
    await page.evaluate(`document.querySelector('button.deep')?.click()`);
    await sleep(500);
    const d = await page.evaluate(`(() => {
      const btn = document.querySelector('button.deep'); const panel = document.getElementById('deep-panel'); const body = document.querySelector('.deep-body');
      const r = (el) => el ? { w: el.getBoundingClientRect().width, h: el.getBoundingClientRect().height } : null;
      const bodyRect = body?.getBoundingClientRect();
      const maxOverflow = (sel) => Math.max(0, ...[...document.querySelectorAll(sel)].map((el) => el.scrollWidth - el.clientWidth));
      const katex = [...document.querySelectorAll('.katex-display')].map((disp) => {
        const dr = disp.getBoundingClientRect();
        const kids = [...disp.querySelectorAll('.katex-html *')].filter((el) => {
          const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
          return r.width > 0.5 && r.height > 0.5 && cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05;
        }).map((el) => el.getBoundingClientRect());
        const minLeft = Math.min(dr.left, ...kids.map((r) => r.left));
        const maxRight = Math.max(dr.right, ...kids.map((r) => r.right));
        return { clientWidth: disp.clientWidth, scrollWidth: disp.scrollWidth, left: minLeft, right: maxRight, displayLeft: dr.left, displayRight: dr.right, childLeftOver: Math.max(0, dr.left - minLeft), childRightOver: Math.max(0, maxRight - dr.right), bodyLeftOver: bodyRect ? Math.max(0, bodyRect.left - minLeft) : 0, bodyRightOver: bodyRect ? Math.max(0, maxRight - bodyRect.right) : 0 };
      });
      const tables = [...document.querySelectorAll('.deep-body table')].map((t) => { const tr = t.getBoundingClientRect(); return { sw: t.scrollWidth, cw: t.clientWidth, leftOver: bodyRect ? Math.max(0, bodyRect.left - tr.left) : 0, rightOver: bodyRect ? Math.max(0, tr.right - bodyRect.right) : 0 }; });
      return {
        expanded: btn?.getAttribute('aria-expanded'), open: panel?.open, focusInside: panel?.contains(document.activeElement),
        docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        bodyOverflow: body ? body.scrollWidth - body.clientWidth : -1,
        katexOverflow: maxOverflow('.katex-display'), tableOverflow: maxOverflow('table'),
        katex, tables, text: body?.innerText ?? '', panel: r(panel), body: r(body), bodyScroll: body ? { sw: body.scrollWidth, cw: body.clientWidth } : null,
      };
    })()`);
    const expectTitle = view.lang === 'zh' ? '先查两个特殊键，再查普通表' : 'Two special keys are checked before the common table';
    const bits = ['finish=true', 'finish=false', 'paste-last', 'route.go:84-112', 'hotkey_test.go:433', '583-601', '46d06d76'];
    ok(d.expanded === 'true', `${view.name}: aria-expanded ${d.expanded}`);
    ok(d.open === true, `${view.name}: dialog not open`);
    ok(d.focusInside === true, `${view.name}: focus not inside panel`);
    ok(d.docOverflow <= 1, `${view.name}: document overflow ${d.docOverflow}`);
    ok(d.bodyOverflow <= 1, `${view.name}: deep body overflow ${d.bodyOverflow}`);
    ok(d.katexOverflow <= 1, `${view.name}: katex overflow ${d.katexOverflow}`);
    ok(d.tableOverflow <= 1, `${view.name}: table overflow ${d.tableOverflow}`);
    ok(d.katex.length === 1, `${view.name}: expected 1 katex display, got ${d.katex.length}`);
    for (const [i, k] of d.katex.entries()) {
      ok(k.scrollWidth <= k.clientWidth + 1, `${view.name}: katex[${i}] scrollWidth ${k.scrollWidth} > clientWidth ${k.clientWidth}`);
      ok(k.childLeftOver <= 1, `${view.name}: katex[${i}] visible child left over ${k.childLeftOver}`);
      ok(k.childRightOver <= 1, `${view.name}: katex[${i}] visible child right over ${k.childRightOver}`);
      ok(k.bodyLeftOver <= 1, `${view.name}: katex[${i}] exceeds deep body on left by ${k.bodyLeftOver}`);
      ok(k.bodyRightOver <= 1, `${view.name}: katex[${i}] exceeds deep body on right by ${k.bodyRightOver}`);
    }
    ok(d.tables.length > 0, `${view.name}: no deep tables found`);
    for (const [i, t] of d.tables.entries()) {
      ok(t.sw <= t.cw + 1, `${view.name}: table[${i}] scrollWidth ${t.sw} > clientWidth ${t.cw}`);
      ok(t.leftOver <= 1 && t.rightOver <= 1, `${view.name}: table[${i}] outside deep body ${JSON.stringify(t)}`);
    }
    ok(d.text.includes(expectTitle), `${view.name}: deep missing title ${expectTitle}`);
    for (const s of bits) ok(d.text.includes(s), `${view.name}: deep missing ${s}`);
    ok(d.text.includes(view.lang === 'zh' ? '第 5 步' : 'Step 5'), `${view.name}: deep Next does not point to Step 5`);
    const png = await page.screenshot();
    const f = `${out}/${view.name}.png`; writeFileSync(f, png); report.shots.push(f);
    await page.press('Escape');
    await sleep(300);
    const after = await page.evaluate(`({ expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: document.getElementById('deep-panel')?.open, focusBack: document.activeElement?.classList.contains('deep') })`);
    ok(after.expanded === 'false' && after.open === false && after.focusBack === true, `${view.name}: close state ${JSON.stringify(after)}`);
    report.deep.push({ name: view.name, expanded: d.expanded, open: d.open, focusInside: d.focusInside, docOverflow: d.docOverflow, bodyOverflow: d.bodyOverflow, bodyScroll: d.bodyScroll, katex: d.katex, tables: d.tables, panel: d.panel, body: d.body });
    await page.close();
  }

  // Phone Step 2 compact cards: geometry, text, font at 360/390/430 in en and zh.
  for (const view of VIEWS.filter((v) => v.phone && v.entry === 'direct')) {
    const page = await browser.tab({ width: view.w, height: view.h, mobile: true });
    await page.goto(chapter);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
    await page.goto(`${chapter}?step=2`);
    if (!await waitHydrated(page, 1, 300)) { fail(`step2 ${view.name}: not hydrated`); await page.close(); continue; }
    await sleep(5200);
    const st = await page.evaluate(EXTRACT);
    ok(st.step === 1 && st.phase === 4, `step2 ${view.name}: step/phase ${st.step}/${st.phase}`);
    ok(st.counter.startsWith('02 /'), `step2 ${view.name}: counter ${st.counter}`);
    checkGeometry({ name: `step2-${view.name}`, phone: false, lang: view.lang }, st);
    const T = st.texts;
    const need = view.lang === 'zh'
      ? ['空闲', '录音中', '忙', '答案还在到', '听写键', '取消键', '长按：按下开始，松开停止。', 'Return 结束和粘贴上一条见第 4 步。']
      : ['IDLE', 'RECORDING', 'BUSY', 'COMPOSING', 'DICTATION KEY', 'CANCEL KEY', 'keys pass through', 'session dropped', 'opens a session', 'recognising or delivering', 'answer still arriving', 'Long press: down starts, up stops.', 'Return-finish and paste-last: see Step 4.'];
    for (const s of need) ok(has(T, s), `step2-${view.name}: missing ${JSON.stringify(s)}`);
    if (['en-390-direct', 'zh-360-direct'].includes(view.name)) {
      const png = await page.screenshot();
      const f = `${out}/step2-${view.name}-final.png`; writeFileSync(f, png); report.shots.push(f);
    }
    await page.close();
  }

  // Negative controls on the real final DOM: verify() must catch each mutation.
  {
    const page = await browser.tab({ width: 1440, height: 900 });
    await page.goto(chapter);
    await page.evaluate(`localStorage.setItem('lang', 'en')`);
    await page.goto(`${chapter}?step=4`);
    await waitHydrated(page, 3, 720);
    await sleep(3800);
    const before = await page.evaluate(EXTRACT);
    const baseFailures = report.failures.length;
    report.failures.length = baseFailures;
    const runNeg = async (name, mutate) => {
      const beforeLen = report.failures.length;
      await page.evaluate(mutate);
      await sleep(120);
      const st = await page.evaluate(EXTRACT);
      verifyStep4({ name: `neg-${name}`, lang: 'en', phone: false }, st, 3);
      // restore
      await page.goto(`${chapter}?step=4`); await waitHydrated(page, 3, 720); await sleep(3800);
      const caught = report.failures.length > beforeLen;
      report.neg.push({ name, caught, sample: report.failures.slice(beforeLen, beforeLen + 2) });
      report.failures.length = beforeLen;
      return caught;
    };
    const caught1 = await runNeg('route-none-to-stop', `(() => { const t = [...document.querySelectorAll('svg text')].find((e) => e.textContent.trim() === 'route: none'); if (t) t.textContent = 'route: stop'; })()`);
    ok(caught1, 'negative control route-none-to-stop not caught');
    const caught2 = await runNeg('finish-false-to-true', `(() => { const t = [...document.querySelectorAll('svg text')].find((e) => e.textContent.trim() === 'finish=false'); if (t) t.textContent = 'finish=true'; })()`);
    ok(caught2, 'negative control finish-false-to-true not caught');
    const caught3 = await runNeg('overlap-dup-title', `(() => { const svg = document.querySelector('.viz svg'); const t = [...svg.querySelectorAll('text')].find((e) => e.textContent.trim() === 'SAME RECORDING · SPECIAL KEYS'); if (t) { const c = t.cloneNode(true); c.setAttribute('x', t.getAttribute('x') || '360'); c.setAttribute('class', 'title'); svg.appendChild(c); } })()`);
    ok(caught3, 'negative control overlap-dup-title not caught');
    const caught4 = await runNeg('remove-red-legend', `(() => { const t = [...document.querySelectorAll('svg text')].find((e) => e.textContent.trim() === 'no action → recording continues'); if (t) t.remove(); })()`);
    ok(caught4, 'negative control remove-red-legend not caught');
    const caught5 = await runNeg('newest-border-accent', `(() => { const r = [...document.querySelectorAll('.viz svg rect')].find((el) => { const b = el.getBBox(); return Math.abs(b.width - 680) < 0.5 && Math.abs(b.height - 42) < 0.5 && Math.abs(b.y - 240) < 0.5; }); if (r) r.setAttribute('stroke', 'var(--accent)'); })()`);
    ok(caught5, 'negative control newest-border-accent not caught');
    void baseFailures; void before; await page.close();
  }
} finally {
  await browser.close();
}

writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
console.log(`${report.entries} entries · ${report.states} states · ${report.checks} checks · ${report.failures.length} failures`);
console.log(`shots: ${report.shots.length} · negatives: ${report.neg.map((n) => `${n.name}=${n.caught}`).join(', ')}`);
if (report.failures.length) { console.log(report.failures.slice(0, 30).join('\n')); process.exitCode = 1; }
