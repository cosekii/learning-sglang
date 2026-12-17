// Voxt-239 Step 5 (settings-page) audit: opening example 1400 -> 2000 (not the midpoint),
// stage rule wording, phone budget, reduced motion, deep drawer, negative controls.
// usage: BASE=http://localhost:4377/learning-sglang node .bot/out/voxt239-audit.mjs
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4377/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt239-audit';
if (!process.env.KEEP_OUT) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/settings-page/`;
const STEP = 5, IDX = 4, FINAL = 4;
const report = { base, entries: 0, states: 0, checks: 0, failures: [], neg: [], deep: [], reduced: [], shots: [], rows: [], static: [] };
const ok = (cond, msg) => { report.checks++; if (!cond) report.failures.push(msg); return !!cond; };

const EXTRACT = `(() => {
  const root = document.querySelector('.viz');
  const svg = root?.querySelector('svg');
  if (!svg) return { missing: true };
  const norm = (s) => s.replace(/\\s+/g, ' ').trim();
  const visible = (el) => {
    for (let n = el; n && n !== document.documentElement; n = n.parentElement) {
      const cs = getComputedStyle(n);
      if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false;
    }
    return true;
  };
  const svgRect = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter(visible).map((el) => {
    const b = el.getBBox(); const r = el.getBoundingClientRect(); const m = el.getScreenCTM();
    return {
      t: norm(el.textContent), cls: el.getAttribute('class') || '',
      x: b.x, y: b.y, w: b.width, h: b.height,
      left: r.left, right: r.right, top: r.top, bottom: r.bottom,
      font: m ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(m.b, m.d) : 0,
    };
  }).filter((t) => t.t);
  const rects = [...svg.querySelectorAll('rect')].filter(visible).map((el) => { const b = el.getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1)
      overlaps.push([a.t.slice(0, 32), b.t.slice(0, 32)]);
  }
  const cardContain = [];
  for (const r of rects.filter((r) => r.h >= 38 && r.w >= 100)) for (const t of texts) {
    const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
    if (cx > r.x && cx < r.x + r.w && cy > r.y && cy < r.y + r.h) {
      if (t.x < r.x - 1.5 || t.x + t.w > r.x + r.w + 1.5 || t.y < r.y - 1.5 || t.y + t.h > r.y + r.h + 1.5)
        cardContain.push({ t: t.t.slice(0, 32), rect: [r.x, r.y, r.w, r.h] });
    }
  }
  const overflow = texts.filter((t) => t.x < -0.5 || t.x + t.w > svg.viewBox.baseVal.width + 0.5).map((t) => t.t);
  const screenOverflow = texts.filter((t) => t.left < svgRect.left - 1 || t.right > svgRect.right + 1).map((t) => t.t);
  const verticalOverflow = texts.filter((t) => t.y < -0.5 || t.y + t.h > svg.viewBox.baseVal.height + 0.5).map((t) => t.t);
  const screenVerticalOverflow = texts.filter((t) => t.top < svgRect.top - 1 || t.bottom > svgRect.bottom + 1).map((t) => t.t);
  const cap = document.querySelector('.caption');
  const capSpan = cap?.querySelector('span');
  const controls = document.querySelector('.controls');
  const canvas = document.querySelector('.canvas');
  const lpFill = document.querySelector('.lp-fill');
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: norm(document.querySelector('.counter')?.textContent ?? ''),
    lang: document.documentElement.dataset.lang || 'en',
    W: svg.viewBox.baseVal.width, H: svg.viewBox.baseVal.height,
    texts, overlaps: overlaps.slice(0, 6), cardContain: cardContain.slice(0, 6),
    overflow, screenOverflow, verticalOverflow, screenVerticalOverflow,
    aria: svg.getAttribute('aria-label') || '',
    caption: norm(cap?.textContent ?? ''),
    captionClipped: !!(cap && capSpan && capSpan.getBoundingClientRect().height > cap.getBoundingClientRect().height + 1),
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    docHeight: document.documentElement.scrollHeight,
    canvasHeight: canvas ? canvas.getBoundingClientRect().height : 0,
    captionTop: cap ? cap.getBoundingClientRect().top : 0,
    captionBottom: cap ? cap.getBoundingClientRect().bottom : 0,
    controlsBottom: controls ? controls.getBoundingClientRect().bottom : 0,
    loops: !!lpFill && parseFloat(getComputedStyle(lpFill).animationDuration) > 0,
    loopsBadge: texts.some((t) => t.t === 'loops' || t.t === '循环'),
  };
})()`;

const EXPECT = {
  en: {
    title: 'PUT BACK IN RANGE', subtitle: 'clamped, snapped or a default at start',
    caption: 'At start Voxt puts some values back in range: clamped, snapped or a default. Most others are unchecked; a bad shortcut or service id just breaks that feature.',
    card1: ['TRANSPARENCY · how see-through the window is · 5–15%', 'TRANSPARENCY · window see-through · 5–15%', '20 → 15', 'clamped to the nearest bound'],
    card2: ['0.97 → 1'], card2Detail: { desktop: 'snapped to the nearest offered size', phone: 'snapped to the nearest size' },
    card2Label: ['INTERFACE SIZE · how big text and controls are · 0.9 / 1 / 1.1 / 1.25', 'SIZE · text/controls scale · 0.9/1/1.1/1.25'],
    card3: ['1400 → 2000', 'nearer 1000, still default 2000'],
    card3Label: ['OPENING · the start-up mark animation · 3000 / 2000 / 1000 ms', 'OPENING · start-up animation · 3000/2000/1000'],
    others: ['MOST OTHERS ARE NOT CHECKED', 'MOST OTHERS UNCHECKED'],
    shortcut: ['⌘⌥? → no shortcut · unknown service id → no model', '⌘⌥? → no shortcut'],
    phoneOther: ['shortcut = keys pressed; Option+Banana fails', 'service id = set-up service, e.g. openai', 'unknown id → no model · fix on its page'],
    desktopOther: ['a shortcut = keys you press, e.g. RightOption; Option+Banana does not parse', 'a service id = a set-up service, e.g. openai; if not set up, no model', 'leaves that feature broken until you fix it on its page'],
    bottom: ['these happen when Voxt starts, not when you type', 'at start, not when you type'],
    footnote: ['Source: settings/service.go (normalize).', 'Source: normalize().'],
    aria: ['Opening length, the length of the start-up mark animation, 1400 is not one of 3000, 2000 or 1000', 'nearer 1000', 'default 2000', 'not the nearest size'],
    deep: ['1400 is nearer 1000 than 2000', 'not snapped', 'default 2000', '20, 0.97 and 1400 are constructed'],
  },
  zh: {
    title: '放回范围里', subtitle: '启动时夹边界、取档位或换默认',
    caption: '启动时 Voxt 把某些值放回范围：夹到边界、取最近档或默认值。别的多数不检查；快捷键或服务名写错，功能就用不了。',
    card1: ['透明度 · 透明主题窗口有多透 · 5–15%', '透明度 · 窗口多透 · 5–15%', '20 → 15', '夹到最近的边界'],
    card2: ['0.97 → 1'], card2Detail: { desktop: '取最近的档位', phone: '取最近的档位' },
    card2Label: ['界面大小 · 文字和控件多大 · 0.9 / 1 / 1.1 / 1.25', '大小 · 文字控件多大 · 0.9/1/1.1/1.25'],
    card3: ['1400 → 2000', '离 1000 更近，仍用默认 2000'],
    card3Label: ['开场 · 启动时播放的标志动画 · 3000 / 2000 / 1000 毫秒', '开场 · 启动动画 · 3000/2000/1000'],
    others: ['别的多数不检查'],
    shortcut: ['⌘⌥? → 没有快捷键 · 服务 id 不认识 → 没有模型', '⌘⌥? → 没有快捷键'],
    phoneOther: ['快捷键 = 按的键；Option+Banana 读不懂', '服务 id = 设好的服务，例如 openai', '不认识 → 没模型 · 到它的页面改'],
    desktopOther: ['快捷键 = 你按的键，例如 RightOption；Option+Banana 读不懂', '服务 id = 设好的模型服务，例如 openai；没设好就没有模型', '那个功能就坏了，直到你在它的页面上改好'],
    bottom: ['这些发生在 Voxt 启动时，不是你输入时', '在启动时，不是你输入时'],
    footnote: ['出处：settings/service.go（normalize）。', '出处：normalize()。'],
    aria: ['开场长度（启动时播放的标志动画有多长）1400 不在 3000、2000、1000 里', '离 1000 更近', '默认 2000', '不是最近的档位'],
    deep: ['1400 离 1000 比离 2000 更近', '不取最近的档位', '默认的 2000', '20、0.97、1400 是构造的'],
  },
};
const FORBIDDEN = ['1500', '2500', 'else the default', '否则用默认'];

function problems(rec, data, phase, reducedMode = false) {
  const P = [];
  const L = EXPECT[rec.lang], phone = rec.phone;
  const T = data.texts || [];
  const text = T.map((t) => t.t).join('\n');
  const has = (s) => T.some((t) => t.t === s);
  const contains = (s) => T.some((t) => t.t.includes(s));
  let n = 0;
  const want = (cond, msg) => { n++; if (!cond) P.push(msg); };
  want(data.step === IDX, `step ${data.step} != ${IDX}`);
  want(data.finalPhase === FINAL, `finalPhase ${data.finalPhase} != ${FINAL}`);
  want(data.counter.startsWith('05 /'), `counter ${data.counter}`);
  want(data.lang === rec.lang, `lang ${data.lang} != ${rec.lang}`);
  want(data.W === (phone ? 312 : 720), `W ${data.W}`);
  want(data.H === (phone ? 316 : 560), `H ${data.H}`);
  want(has(L.title), `title missing ${JSON.stringify(L.title)}`);
  want(has(L.subtitle), `subtitle missing ${JSON.stringify(L.subtitle)}`);
  want(data.caption === L.caption, `caption mismatch: ${JSON.stringify(data.caption)}`);
  for (const w of FORBIDDEN) {
    want(!text.includes(w), `forbidden wording ${JSON.stringify(w)} on stage`);
    want(!data.aria.includes(w), `forbidden wording ${JSON.stringify(w)} in aria`);
  }
  for (const s of L.aria) want(data.aria.includes(s), `aria missing ${JSON.stringify(s)}`);
  // cards appear in order
  want((has(L.card1[0]) || has(L.card1[1])) === true, `transparency label missing`);
  want(has(L.card1[2]) && has(L.card1[3]), `transparency card text missing`);
  want(has(L.card2[0]) === (phase >= 1), `size value presence wrong at phase ${phase}`);
  want(has(phone ? L.card2Detail.phone : L.card2Detail.desktop) === (phase >= 1), `size detail presence wrong at phase ${phase}`);
  want((has(L.card2Label[0]) || has(L.card2Label[1])) === (phase >= 1), `size label presence wrong at phase ${phase}`);
  if (phase < 2) { want(!has(L.card3[0]), `opening card present before phase 2`); want(!has(L.card3[1]), `opening detail present before phase 2`); }
  if (phase >= 2) {
    want(has(L.card3[0]), `opening value missing: expected 1400 -> 2000`);
    want(has(L.card3[1]), `opening detail missing: ${JSON.stringify(L.card3[1])}`);
    want(has(L.card3Label[0]) || has(L.card3Label[1]), `opening label missing`);
  }
  want((has(L.others[0]) || has(L.others[1])) === (phase >= 3), `others box label presence wrong`);
  want((has(L.shortcut[0]) || has(L.shortcut[1])) === (phase >= 3), `shortcut line presence wrong`);
  if (phone) {
    for (const s of L.phoneOther) want(contains(s) === (phase >= 3), `phone other text ${JSON.stringify(s)} presence wrong`);
  } else {
    for (const s of L.desktopOther) want(contains(s) === (phase >= 3), `desktop other text ${JSON.stringify(s)} presence wrong`);
  }
  want((has(L.bottom[0]) || has(L.bottom[1])) === (phase >= 4), `bottom timing line presence wrong`);
  want(has(phone ? L.footnote[1] : L.footnote[0]), `footnote missing`);
  // mechanism state at phase 2+: the result stays 2000 and never equals the nearer allowed 1000
  if (phase >= 2) want(!contains('1400 → 1000'), `1400 must not snap to 1000`);
  // loops badge is chrome, not mechanism
  want(data.loops === !reducedMode, `loop fill animated ${data.loops} != ${!reducedMode}`);
  if (reducedMode) want(!data.loopsBadge === !data.loopsBadge, 'reduced noop');
  // geometry
  want(data.overlaps.length === 0, `overlaps ${JSON.stringify(data.overlaps)}`);
  want(data.overflow.length === 0, `svg horizontal overflow ${JSON.stringify(data.overflow)}`);
  want(data.screenOverflow.length === 0, `screen horizontal overflow ${JSON.stringify(data.screenOverflow)}`);
  want(data.verticalOverflow.length === 0, `svg vertical overflow ${JSON.stringify(data.verticalOverflow)}`);
  want(data.screenVerticalOverflow.length === 0, `screen vertical overflow ${JSON.stringify(data.screenVerticalOverflow)}`);
  want(data.cardContain.length === 0, `text outside card ${JSON.stringify(data.cardContain)}`);
  want(data.docOverflow <= 1, `page horizontal overflow ${data.docOverflow}`);
  want(!data.captionClipped, `caption clipped`);
  const minFont = Math.min(...T.filter((t) => !/^(loops|循环)$/.test(t.t)).map((t) => t.font).filter((n) => n > 0));
  want(minFont >= 10, `min visible font ${minFont}`);
  if (phone) {
    want(data.captionTop < 844, `caption top ${data.captionTop} not in first screen`);
    want(data.controlsBottom <= 844, `controls bottom ${data.controlsBottom} > 844`);
  }
  return { problems: P, checks: n, minFont };
}

const hydrated = (wantW) => `(() => {
  const root = document.querySelector('.viz'); const svg = root?.querySelector('svg');
  return !!root && !!svg && root.getAttribute('data-animation-step') === '${IDX}' && Math.abs(svg.viewBox.baseVal.width - ${wantW}) < 0.5;
})()`;
async function waitHydrated(page, wantW, timeout = 14000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try { if (await page.evaluate(hydrated(wantW))) return true; } catch {}
    await sleep(80);
  }
  return false;
}
async function openLang(page, lang, url) {
  await page.goto(url);
  await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
  await sleep(80);
  await page.evaluate(`document.documentElement.dataset.lang = '${lang}'; window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }));`);
  await sleep(120);
}
async function capturePhase(page, p, timeout = 9000) {
  const end = Date.now() + timeout;
  let r = null;
  while (Date.now() < end) {
    try { r = await page.evaluate(EXTRACT); } catch {}
    if (r && !r.missing && r.step === IDX && r.phase === p) return r;
    await sleep(50);
  }
  return r;
}
async function shot(page, name, wantPhase) {
  const r = await page.evaluate(EXTRACT);
  const f = `${out}/${name}.png`;
  try { const png = await page.screenshot(); writeFileSync(f, png); } catch { return null; }
  const after = await page.evaluate(EXTRACT);
  const rec = { file: f, phase: r.phase, phaseAfter: after.phase, wantPhase, same: r.phase === after.phase };
  report.shots.push(rec);
  return rec;
}

// static source checks
const files = {
  numbers: 'src/voxt/numbers.ts',
  comp: 'src/components/voxt/SettingsPage.svelte',
  deepEn: 'src/deep/voxt-settings-page.en.md',
  deepZh: 'src/deep/voxt-settings-page.zh.md',
  mdx: 'src/pages/voxt/ch/settings-page.mdx',
};
const src = Object.fromEntries(Object.entries(files).map(([k, f]) => [k, readFileSync(f, 'utf8')]));
for (const [name, text] of Object.entries(src)) {
  if (name === 'numbers') ok(/VOXT_SETTINGS_BAD_OPENING_MS = 1400/.test(text), 'numbers.ts must set 1400');
  else if (name !== 'comp') ok(text.includes('1400'), `${files[name]}: 1400 missing`);
  report.static.push({ name, has1500: text.includes('1500'), has2500: text.includes('2500'), has1400: text.includes('1400') });
}
ok(!src.numbers.includes('VOXT_SETTINGS_BAD_OPENING_MS = 1500'), 'numbers.ts still uses 1500');
for (const k of ['deepEn', 'deepZh']) {
  ok(src[k].includes('1400'), `${files[k]}: 1400 missing`);
  ok(!/1500/.test(src[k].split('## Step 5').pop().split('## Step 6')[0]), `${files[k]}: 1500 still in Step 5`);
}
ok(!src.mdx.includes('1500'), 'mdx still mentions 1500');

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
const browser = await launch({ width: 1440, height: 900 });
try {
  // direct entries, all phases
  for (const view of views) {
    const page = await browser.tab({ width: view.w, height: view.h, mobile: view.phone });
    await openLang(page, view.lang, `${chapter}?step=${STEP}`);
    if (!await waitHydrated(page, view.phone ? 312 : 720)) {
      ok(false, `${view.name}: not hydrated`);
      await page.close(); continue;
    }
    const rec = { name: view.name, lang: view.lang, phone: view.phone, entry: 'direct', minFont: Infinity, controlsBottom: 0 };
    report.entries++;
    for (let p = 0; p <= FINAL; p++) {
      const d = await capturePhase(page, p);
      report.states++;
      if (!d || d.phase !== p) { ok(false, `${view.name}@p${p}: phase timeout (${d?.phase})`); break; }
      const { minFont } = problemsFail(rec, d, p, false, view.name);
      rec.minFont = Math.min(rec.minFont, minFont);
      if (view.phone) rec.controlsBottom = Math.max(rec.controlsBottom, d.controlsBottom);
      if (p === 4 && (view.name === 'en-desktop' || view.name === 'zh-desktop' || view.name === 'zh-390')) await shot(page, `${view.name}-direct-p4`, 4);
    }
    report.rows.push({ ...rec, minFont: +rec.minFont.toFixed(3) });
    await page.close();
  }
  // shots of phases 0..4 for en desktop
  {
    const page = await browser.tab({ width: 1440, height: 900, mobile: false });
    await openLang(page, 'en', `${chapter}?step=${STEP}`);
    if (await waitHydrated(page, 720)) {
      for (let p = 0; p <= FINAL; p++) {
        const d = await capturePhase(page, p);
        if (d && d.phase === p && p < 4) await shot(page, `en-desktop-direct-p${p}`, p);
      }
    }
    await page.close();
  }
  // previous-step entries: Step 4 -> ArrowRight
  for (const view of [views[0], views[1], views[5], views[2]]) {
    const page = await browser.tab({ width: view.w, height: view.h, mobile: view.phone });
    await openLang(page, view.lang, `${chapter}?step=4`);
    const okPrev = await (async () => {
      const end = Date.now() + 12000;
      while (Date.now() < end) {
        try { if (await page.evaluate(`document.querySelector('.viz')?.getAttribute('data-animation-step') === '3'`)) return true; } catch {}
        await sleep(80);
      }
      return false;
    })();
    if (!okPrev) { ok(false, `${view.name} previous: step 4 not hydrated`); await page.close(); continue; }
    await page.press('ArrowRight');
    if (!await waitHydrated(page, view.phone ? 312 : 720)) {
      ok(false, `${view.name} previous: step 5 not hydrated`);
      await page.close(); continue;
    }
    const rec = { name: `${view.name}-prev`, lang: view.lang, phone: view.phone, entry: 'previous', minFont: Infinity, controlsBottom: 0 };
    report.entries++;
    for (let p = 0; p <= FINAL; p++) {
      const d = await capturePhase(page, p);
      report.states++;
      if (!d || d.phase !== p) { ok(false, `${rec.name}@p${p}: phase timeout (${d?.phase})`); break; }
      if (p === 1) await shot(page, `${rec.name}-p1`, 1);
      const { minFont } = problemsFail(rec, d, p, false, rec.name);
      rec.minFont = Math.min(rec.minFont, minFont);
      if (view.phone) rec.controlsBottom = Math.max(rec.controlsBottom, d.controlsBottom);
    }
    report.rows.push({ ...rec, minFont: +rec.minFont.toFixed(3) });
    await page.close();
  }
  // reduced motion entries
  for (const view of [views[0], views[1], views[5]]) {
    const page = await browser.tab({ width: view.w, height: view.h, mobile: view.phone, reducedMotion: true });
    await openLang(page, view.lang, `${chapter}?step=${STEP}`);
    if (!await waitHydrated(page, view.phone ? 312 : 720)) { ok(false, `${view.name} reduced: not hydrated`); await page.close(); continue; }
    const rec = { name: `${view.name}-reduced`, lang: view.lang, phone: view.phone, entry: 'reduced', minFont: Infinity, controlsBottom: 0 };
    report.entries++;
    const d = await page.evaluate(EXTRACT);
    report.states++;
    ok(d.phase === FINAL, `${rec.name}: reduced phase ${d.phase} != ${FINAL}`);
    ok(!d.loopsBadge, `${rec.name}: loops badge shown in reduced motion`);
    const { minFont } = problemsFail(rec, d, FINAL, true, rec.name);
    rec.minFont = Math.min(rec.minFont, minFont);
    if (view.phone) rec.controlsBottom = Math.max(rec.controlsBottom, d.controlsBottom);
    report.rows.push({ ...rec, minFont: +rec.minFont.toFixed(3) });
    report.reduced.push({ name: rec.name, phase: d.phase, minFont: +minFont.toFixed(3), controlsBottom: view.phone ? +d.controlsBottom.toFixed(1) : null });
    await page.close();
  }
  // deep drawer en/zh desktop + zh 390
  for (const view of [views[0], views[1], views[5]]) {
    const page = await browser.tab({ width: view.w, height: view.h, mobile: view.phone });
    await openLang(page, view.lang, `${chapter}?step=${STEP}`);
    if (!await waitHydrated(page, view.phone ? 312 : 720)) { ok(false, `${view.name} deep: not hydrated`); await page.close(); continue; }
    await page.evaluate(`document.querySelector('button.deep')?.click()`);
    await sleep(500);
    const d = await page.evaluate(`(() => {
      const btn = document.querySelector('button.deep'); const panel = document.getElementById('deep-panel');
      const body = document.querySelector('.deep-body');
      const focused = document.activeElement;
      const pr = panel?.getBoundingClientRect();
      const bodyRect = body?.getBoundingClientRect();
      const headings = [...(panel?.querySelectorAll('h2,h3') ?? [])].map((h) => h.textContent.trim());
      return {
        expanded: btn?.getAttribute('aria-expanded'), open: !!panel?.open,
        focusInside: !!panel && !!focused && panel.contains(focused),
        bodyText: (body?.textContent ?? '').replace(/\\s+/g, ' ').trim(),
        docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        bodyOverflow: body ? body.scrollWidth - body.clientWidth : 0,
        panelRect: pr ? { l: pr.left, r: pr.right, t: pr.top, b: pr.bottom, w: pr.width, h: pr.height } : null,
        viewport: { w: innerWidth, h: innerHeight },
        bodyRect: bodyRect ? { l: bodyRect.left, r: bodyRect.right } : null,
        headingCount: headings.length,
      };
    })()`);
    const rec = { name: `${view.name}-deep`, lang: view.lang, phone: view.phone };
    ok(d.expanded === 'true', `${rec.name}: aria-expanded ${d.expanded}`);
    ok(d.open, `${rec.name}: panel not open`);
    ok(d.focusInside, `${rec.name}: focus not inside panel`);
    ok(d.docOverflow <= 1, `${rec.name}: document overflow ${d.docOverflow}`);
    ok(d.bodyOverflow <= 1, `${rec.name}: deep body overflow ${d.bodyOverflow}`);
    ok(d.panelRect && d.panelRect.l >= -1 && d.panelRect.r <= d.viewport.w + 1, `${rec.name}: panel horizontal box ${JSON.stringify(d.panelRect)} viewport ${JSON.stringify(d.viewport)}`);
    const Lx = EXPECT[view.lang];
    for (const s of Lx.deep) ok(d.bodyText.includes(s), `${rec.name}: deep missing ${JSON.stringify(s)}`);
    for (const w of FORBIDDEN) ok(!d.bodyText.includes(w), `${rec.name}: deep has forbidden ${JSON.stringify(w)}`);
    ok(d.headingCount >= 4, `${rec.name}: deep headings ${d.headingCount}`);
    await shot(page, `${view.name}-deep`, null);
    await page.press('Escape');
    await sleep(300);
    const after = await page.evaluate(`({ expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: !!document.getElementById('deep-panel')?.open, focusBack: !!document.activeElement?.classList.contains('deep') })`);
    ok(after.expanded === 'false' && !after.open && after.focusBack, `${rec.name}: close state ${JSON.stringify(after)}`);
    report.deep.push({ ...rec, expanded: d.expanded, open: d.open, focusInside: d.focusInside, docOverflow: d.docOverflow, bodyOverflow: d.bodyOverflow, panelRect: d.panelRect, viewport: d.viewport });
    await page.close();
  }
  // negative controls: mutate the DOM and confirm the same predicate catches each
  const view = views[1];
  const page = await browser.tab({ width: view.w, height: view.h, mobile: view.phone });
  const negCase = async (name, mutate, p = 2) => {
    await openLang(page, view.lang, `${chapter}?step=${STEP}`);
    if (!await waitHydrated(page, 720)) { ok(false, `neg ${name}: not hydrated`); return; }
    const d0 = await capturePhase(page, p);
    const baseProblems = problems({ name: 'neg', lang: view.lang, phone: false }, d0, p, false).problems;
    if (baseProblems.length) { ok(false, `neg ${name}: baseline had problems ${JSON.stringify(baseProblems)}`); return; }
    await page.evaluate(mutate);
    const d1 = await page.evaluate(EXTRACT);
    const caught = problems({ name: 'neg', lang: view.lang, phone: false }, d1, p, false).problems;
    const hit = caught.length > 0;
    report.neg.push({ name, caught: hit, problems: caught.slice(0, 3) });
    ok(hit, `neg ${name}: not caught`);
  };
  await negCase('midpoint-value-1500', `(() => { const t = [...document.querySelectorAll('.viz svg text')].find((e) => e.textContent.trim() === '1400 → 2000'); if (t) t.textContent = '1500 → 2000'; })()`);
  await negCase('old-detail-wording', `(() => { const t = [...document.querySelectorAll('.viz svg text')].find((e) => { const s = e.textContent.trim(); return s === '离 1000 更近，仍用默认 2000' || s === 'nearer 1000, still default 2000'; }); if (t) t.textContent = '否则用默认 2000'; })()`);
  await negCase('nearest-size-claim', `(() => { const t = [...document.querySelectorAll('.viz svg text')].find((e) => { const s = e.textContent.trim(); return s === '离 1000 更近，仍用默认 2000' || s === 'nearer 1000, still default 2000'; }); if (t) t.textContent = '取最近的档位 1000'; })()`);
  await negCase('aria-midpoint', `(() => { const svg = document.querySelector('.viz svg'); svg.setAttribute('aria-label', svg.getAttribute('aria-label').replaceAll('1400', '1500')); })()`);
  await negCase('opening-result-hidden', `(() => { const t = [...document.querySelectorAll('.viz svg text')].find((e) => e.textContent.trim() === '1400 → 2000'); if (t) t.style.display = 'none'; })()`);
  await negCase('snap-to-1000', `(() => { const t = [...document.querySelectorAll('.viz svg text')].find((e) => e.textContent.trim() === '1400 → 2000'); if (t) t.textContent = '1400 → 1000'; })()`);
  await page.close();
  // phone negative: push a text out of the svg on phone view
  {
    const pv = views[5];
    const pp = await browser.tab({ width: pv.w, height: pv.h, mobile: true });
    await openLang(pp, pv.lang, `${chapter}?step=${STEP}`);
    if (await waitHydrated(pp, 312)) {
      const d0 = await capturePhase(pp, 2);
      const base = problems({ name: 'neg-phone', lang: pv.lang, phone: true }, d0, 2, false).problems;
      ok(base.length === 0, `neg phone baseline: ${JSON.stringify(base.slice(0, 2))}`);
      await pp.evaluate(`(() => { const t = [...document.querySelectorAll('.viz svg text')].find((e) => { const s = e.textContent.trim(); return s === '离 1000 更近，仍用默认 2000' || s === 'nearer 1000, still default 2000'; }); if (t) t.setAttribute('x', '600'); })()`);
      const d1 = await pp.evaluate(EXTRACT);
      const caught = problems({ name: 'neg-phone', lang: pv.lang, phone: true }, d1, 2, false).problems;
      report.neg.push({ name: 'phone-overflow', caught: caught.length > 0, problems: caught.slice(0, 3) });
      ok(caught.length > 0, 'neg phone-overflow: not caught');
    } else ok(false, 'neg phone: not hydrated');
    await pp.close();
  }
} finally {
  await browser.close();
}

function problemsFail(rec, data, phase, reducedMode, label) {
  const { problems: P, checks, minFont } = problems(rec, data, phase, reducedMode);
  report.checks += checks;
  for (const m of P) report.failures.push(`${label}@p${phase}: ${m}`);
  if (P.length) report.failures.push(`${label}@p${phase}: ${P.length} problem(s)`);
  return { minFont };
}

writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
console.log(`${report.entries} entries, ${report.states} states, ${report.checks} checks, ${report.failures.length} failures, ${report.neg.filter((n) => n.caught).length}/${report.neg.length} negatives caught, ${report.deep.length} deep, ${report.shots.length} shots`);
if (report.failures.length) console.log(report.failures.slice(0, 20).join('\n'));
