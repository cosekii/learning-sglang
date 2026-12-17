// Voxt-211 setup-guide Step 2 phone first-screen budget audit.
// usage: BASE=http://localhost:4377/learning-sglang node .bot/out/voxt211-audit.mjs
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4377/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt211-audit';
if (!process.env.KEEP_OUT) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/setup-guide/`;
const STEP = 2, IDX = 1, FINAL = 5;
const report = { base, entries: 0, states: 0, checks: 0, failures: [], neg: [], deep: [], reduced: [], shots: [], rows: [] };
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
      deco: getComputedStyle(el).textDecorationLine,
    };
  }).filter((t) => t.t);
  const rects = [...svg.querySelectorAll('rect')].filter(visible).map((el) => {
    const b = el.getBBox(); const cs = getComputedStyle(el);
    return { x: b.x, y: b.y, w: b.width, h: b.height, fill: cs.fill, stroke: cs.stroke,
      chip: el.getAttribute('data-chip'), btn: el.getAttribute('data-btn'),
      sw: parseFloat(cs.strokeWidth) };
  });
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1)
      overlaps.push([a.t.slice(0, 40), b.t.slice(0, 40)]);
  }
  const cardContain = [];
  for (const r of rects.filter((r) => r.h >= 16 && r.w >= 60)) for (const t of texts) {
    const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
    if (cx > r.x && cx < r.x + r.w && cy > r.y && cy < r.y + r.h) {
      if (t.x < r.x - 1.5 || t.x + t.w > r.x + r.w + 1.5 || t.y < r.y - 1.5 || t.y + t.h > r.y + r.h + 1.5)
        cardContain.push({ t: t.t.slice(0, 40), rect: [r.x, r.y, r.w, r.h] });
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
  const lines = [...svg.querySelectorAll('line')].filter(visible).map((el) => {
    const cs = getComputedStyle(el); const r = el.getBoundingClientRect();
    return { stroke: cs.stroke, x1: el.getAttribute('x1'), x2: el.getAttribute('x2'), y1: el.getAttribute('y1'), y2: el.getAttribute('y2'),
      left: r.left, right: r.right, width: r.width };
  });
  const probe = document.createElement('span');
  probe.style.cssText = 'position:absolute;visibility:hidden;color:var(--accent)';
  document.body.appendChild(probe);
  const accent = getComputedStyle(probe).color;
  probe.remove();
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: norm(document.querySelector('.counter')?.textContent ?? ''),
    lang: document.documentElement.dataset.lang || 'en',
    W: svg.viewBox.baseVal.width, H: svg.viewBox.baseVal.height,
    texts, rects, lines, overlaps: overlaps.slice(0, 6), cardContain: cardContain.slice(0, 6),
    overflow, screenOverflow, verticalOverflow, screenVerticalOverflow,
    aria: svg.getAttribute('aria-label') || '',
    caption: norm(cap?.textContent ?? ''),
    captionZh: norm(document.querySelector('.caption')?.getAttribute('data-zh') ?? ''),
    captionClipped: !!(cap && capSpan && capSpan.getBoundingClientRect().height > cap.getBoundingClientRect().height + 1),
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    docHeight: document.documentElement.scrollHeight,
    canvasHeight: canvas ? canvas.getBoundingClientRect().height : 0,
    captionTop: cap ? cap.getBoundingClientRect().top : 0,
    captionBottom: cap ? cap.getBoundingClientRect().bottom : 0,
    controlsBottom: controls ? controls.getBoundingClientRect().bottom : 0,
    loops: !!lpFill && parseFloat(getComputedStyle(lpFill).animationDuration) > 0,
    loopsBadge: texts.some((t) => /^(replays|会重播|loops|循环)$/.test(t.t)),
    current: root.getAttribute('data-step1-current'),
    action: root.getAttribute('data-step1-action'),
    skipped: root.getAttribute('data-step1-skipped'),
    passed: root.getAttribute('data-step1-passed'),
    accent,
  };
})()`;

const LABELS = {
  en: ['Welcome', 'Permissions', 'Models', 'Transcribe', 'Translate', 'Rewrite', 'More'],
  zh: ['欢迎', '权限', '模型', '转写', '翻译', '改写', '更多'],
};
const EXPECT = {
  en: {
    title: 'SEVEN STEPS', subtitle: '7 steps · a blue ring marks the current one',
    caption: 'Seven steps: welcome, permissions, models, three tries and more; each can be skipped. A try is a real session that inserts no text and writes no history.',
    buttons: ['◀ Back', 'Continue ▶', 'Skip step'],
    tries: '4–6 are tries: pass with a result ✓',
    skipNote: 'Skip leaves that step unchecked · Back can return to it',
    tries2: '7: rules for each app, dictionary, shortcuts',
    deskLine1: 'Continue moves the ring; Back returns to an earlier step, even one skipped.',
    deskLine2: 'Skip step moves on and leaves that step unchecked; the ring shows where you are, not what is done.',
    deskLine3: 'No try has passed, so no check yet.',
    triesDesktop1: '4–6 are real tries: each passes only when its session ends with a result (✓).',
    triesDesktop2: '7 More: rules for each app (what Voxt does in a named app), the dictionary and shortcuts.',
    skipped: 'skipped', skipWord: '(skipped)',
    footnote: 'the guide starts at Welcome and ends at More',
    loop: 'replays',
    aria: ['The seven steps are listed in order from Welcome to More', 'Continue moves the ring forward one step', 'Back returns to an earlier step, even one skipped', 'Skip step moves on and leaves that step unchecked', 'a try is a real session that inserts no text and writes no history', 'passes only when its session ends with a result', 'giving that step a check', 'rules for each app, which say what Voxt does in a named app', 'no step has a check yet'],
    status: (n, lab) => `now on: ${n}. ${lab} · no check yet`,
    chip: (n, lab) => `${n}. ${lab}`,
  },
  zh: {
    title: '七个步骤', subtitle: '7 步 · 蓝框标出当前这一步',
    caption: '七个步骤：欢迎、权限、模型、三次试用和更多。每步都能跳过；试用是真会话，不插文字，不写历史。',
    buttons: ['◀ 上一步', '继续 ▶', '跳过这步'],
    tries: '4–6 是试用：带结果才通过 ✓',
    skipNote: '跳过：那步没有勾 · 上一步能回去',
    tries2: '7：按应用的规则、词典、快捷键',
    deskLine1: '「继续」挪蓝框；「上一步」回到更早一步，跳过的步也能回去。',
    deskLine2: '「跳过这步」往前走，那一步没有勾；蓝框只表示现在在哪，不表示做完了。',
    deskLine3: '还没有试用通过，所以还没有勾。',
    triesDesktop1: '4–6 是真跑一次的试用：会话带着结果结束才算通过（✓）。',
    triesDesktop2: '7 更多：按应用定的规则（说清 Voxt 在那个应用里做什么）、词典和快捷键。',
    skipped: '跳过', skipWord: '（跳过）',
    footnote: '引导从「欢迎」走到「更多」',
    loop: '会重播',
    aria: ['七个步骤按顺序列出，从欢迎到更多', '点「继续」蓝框往前挪一步', '点「上一步」回到更早的一步，跳过的步也能回去', '点「跳过这步」往前走，那一步没有勾', '试用是一次真会话，不插入文字，也不写历史', '只有这次会话带着结果结束才算通过', '那一步才打勾', '按应用定的规则（说清 Voxt 在那个应用里做什么）', '还没有勾'],
    status: (n, lab) => `现在在第 ${n}. ${lab} · 还没有勾`,
    chip: (n, lab) => `${n}. ${lab}`,
  },
};
const CUR = [0, 1, 2, 1, 2, 1];
const ACT = ['open', 'Continue', 'Continue', 'Back', 'Skip step', 'Back'];

function problems(rec, d, phase, reducedMode = false) {
  const P = [];
  const L = EXPECT[rec.lang], phone = rec.phone, T = d.texts || [];
  const has = (s) => T.some((t) => t.t === s);
  const contains = (s) => T.some((t) => t.t.includes(s));
  let n = 0;
  const want = (cond, msg) => { n++; if (!cond) P.push(msg); };
  want(d.step === IDX, `step ${d.step} != ${IDX}`);
  want(d.finalPhase === FINAL, `finalPhase ${d.finalPhase} != ${FINAL}`);
  want(d.counter.startsWith('02 /'), `counter ${d.counter}`);
  want(d.lang === rec.lang, `lang ${d.lang} != ${rec.lang}`);
  want(d.W === (phone ? 300 : 720), `W ${d.W}`);
  want(d.H === (phone ? 268 : 470), `H ${d.H}`);
  want(has(L.title), `title missing ${JSON.stringify(L.title)}`);
  want(has(L.subtitle) === !phone, `subtitle presence wrong on ${phone ? 'phone' : 'desktop'}`);
  want(d.caption === L.caption, `caption mismatch: ${JSON.stringify(d.caption)}`);
  for (const s of L.aria) want(d.aria.includes(s), `aria missing ${JSON.stringify(s)}`);
  // seven chips, in order, current ring on CUR[phase], skipped only on phase 4
  const cur = CUR[Math.min(phase, CUR.length - 1)];
  want(d.current === String(cur), `data current ${d.current} != ${cur} at phase ${phase}`);
  want(d.action === ACT[Math.min(phase, ACT.length - 1)], `data action ${d.action} != ${ACT[Math.min(phase, ACT.length - 1)]}`);
  want(d.skipped === (phase >= 4 ? '1' : 'none'), `skipped ${d.skipped} wrong at phase ${phase}`);
  want(d.passed === 'none', `passed ${d.passed} != none`);
  for (let i = 0; i < 7; i++) {
    const label = L.chip(i + 1, LABELS[rec.lang][i]);
    want(has(label), `chip label missing ${JSON.stringify(label)}`);
    const chip = d.rects.find((r) => r.chip === String(i));
    want(!!chip, `chip rect ${i} missing`);
    if (chip) {
      if (i === cur) {
        want(chip.stroke === d.accent, `current chip ${i} stroke ${chip.stroke} != accent ${d.accent}`);
        want(chip.sw === 2, `current chip ${i} stroke-width ${chip.sw} != 2`);
        want(chip.fill !== 'rgb(255, 255, 255)' && chip.fill !== 'white', `current chip ${i} fill not accent-soft (${chip.fill})`);
      } else {
        want(chip.stroke !== d.accent, `non-current chip ${i} stroke is accent at phase ${phase}`);
      }
      if (i === 1 && phase >= 4) {
        const ct = T.find((t) => t.t === label);
        want(ct && ct.deco && ct.deco.includes('line-through'), `skipped chip 1 text not struck through at phase ${phase}`);
        want(has(phone ? L.skipped : L.skipWord), `skipped label missing at phase ${phase}`);
      }
      if (i !== 1 || phase < 4) {
        const ct = T.find((t) => t.t === label);
        want(ct && !(ct.deco || '').includes('line-through'), `chip ${i} should not be struck through at phase ${phase}`);
      }
    }
  }
  if (phase < 4) want(!has(L.skipped) && !has(L.skipWord), `skipped label shown before phase 4`);
  // progress line: accent portion length is (cur+1)/7 of the full track
  const track = d.lines.find((l) => l.stroke !== d.accent && l.width > 100);
  const fill = d.lines.find((l) => l.stroke === d.accent && l.width > 10 && l.y1 === l.y2);
  want(!!track && !!fill, `progress lines missing at phase ${phase}`);
  if (track && fill) {
    const wantFrac = (cur + 1) / 7;
    want(Math.abs(fill.width / track.width - wantFrac) < 0.02, `progress accent length ${fill.width.toFixed(2)}/${track.width.toFixed(2)} != ${wantFrac.toFixed(3)}`);
  }
  // buttons
  for (let b = 0; b < 3; b++) want(has(L.buttons[b]), `button text missing ${JSON.stringify(L.buttons[b])}`);
  for (const k of ['Back', 'Continue', 'Skip step']) {
    const rect = d.rects.find((r) => r.btn === k);
    want(!!rect, `button rect ${k} missing`);
    if (rect) {
      const on = ACT[Math.min(phase, ACT.length - 1)] === k;
      want(on ? rect.fill === d.accent : rect.fill !== d.accent, `button ${k} active styling wrong at phase ${phase}`);
    }
  }
  want(has(L.status(cur + 1, LABELS[rec.lang][cur])), `status missing: ${JSON.stringify(L.status(cur + 1, LABELS[rec.lang][cur]))}`);
  if (phone) {
    want(has(L.tries), `phone tries line missing`);
    want(has(L.skipNote), `phone skip note missing`);
    want(has(L.tries2), `phone tries line 2 missing`);
    want(!has(L.footnote), `phone should omit footnote`);
    want(has(L.loop), `phone loop label missing`);
  } else {
    want(has(L.deskLine1), `desktop line 1 missing`);
    want(has(L.deskLine2), `desktop line 2 missing`);
    want(has(L.deskLine3), `desktop line 3 missing`);
    want(has(L.triesDesktop1), `desktop tries line 1 missing`);
    want(has(L.triesDesktop2), `desktop tries line 2 missing`);
    want(!has(L.tries), `phone tries line should not be on desktop`);
    want(has(L.footnote), `desktop footnote missing`);
    want(has(L.loop), `desktop loop label missing`);
  }
  want(d.loops === !reducedMode, `loop fill animated ${d.loops} != ${!reducedMode}`);
  // geometry
  want(d.overlaps.length === 0, `overlaps ${JSON.stringify(d.overlaps)}`);
  want(d.overflow.length === 0, `svg horizontal overflow ${JSON.stringify(d.overflow)}`);
  want(d.screenOverflow.length === 0, `screen horizontal overflow ${JSON.stringify(d.screenOverflow)}`);
  want(d.verticalOverflow.length === 0, `svg vertical overflow ${JSON.stringify(d.verticalOverflow)}`);
  want(d.screenVerticalOverflow.length === 0, `screen vertical overflow ${JSON.stringify(d.screenVerticalOverflow)}`);
  want(d.cardContain.length === 0, `text outside card ${JSON.stringify(d.cardContain)}`);
  want(d.docOverflow <= 1, `page horizontal overflow ${d.docOverflow}`);
  want(!d.captionClipped, `caption clipped`);
  const minFont = Math.min(...T.filter((t) => !/^(replays|会重播)$/.test(t.t)).map((t) => t.font).filter((n) => n > 0));
  want(minFont >= 10, `min visible font ${minFont}`);
  if (phone) {
    want(d.captionTop < 844, `caption top ${d.captionTop} not in first screen`);
    want(d.captionBottom <= 844, `caption bottom ${d.captionBottom} > 844`);
    want(d.controlsBottom <= 844, `controls bottom ${d.controlsBottom} > 844`);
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
async function capturePhase(page, p, timeout = 12000) {
  const end = Date.now() + timeout;
  let r = null;
  while (Date.now() < end) {
    try { r = await page.evaluate(EXTRACT); } catch {}
    if (r && !r.missing && r.step === IDX && r.phase === p) return r;
    await sleep(50);
  }
  return r;
}
async function shot(page, name) {
  const r = await page.evaluate(EXTRACT);
  const f = `${out}/${name}.png`;
  try { const png = await page.screenshot(); writeFileSync(f, png); } catch (e) {
    ok(false, `screenshot ${name} failed: ${e?.message || e}`);
    return null;
  }
  const after = await page.evaluate(EXTRACT);
  const rec = { file: f, phase: r.phase, phaseAfter: after.phase, same: r.phase === after.phase };
  ok(rec.same, `screenshot ${name}: phase changed ${r.phase} -> ${after.phase}`);
  report.shots.push(rec);
  return rec;
}
function problemsFail(rec, d, phase, reducedMode, label) {
  const { problems: P, checks, minFont } = problems(rec, d, phase, reducedMode);
  report.checks += checks;
  for (const m of P) report.failures.push(`${label}@p${phase}: ${m}`);
  return { minFont };
}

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
  for (const view of views) {
    const page = await browser.tab({ width: view.w, height: view.h, mobile: view.phone });
    await openLang(page, view.lang, `${chapter}?step=${STEP}`);
    if (!await waitHydrated(page, view.phone ? 300 : 720)) { ok(false, `${view.name}: not hydrated`); await page.close(); continue; }
    const rec = { name: view.name, lang: view.lang, phone: view.phone, entry: 'direct', minFont: Infinity, controlsBottom: 0, captionTop: 0, captionBottom: 0 };
    report.entries++;
    for (let p = 0; p <= FINAL; p++) {
      const d = await capturePhase(page, p);
      report.states++;
      if (!d || d.phase !== p) { ok(false, `${view.name}@p${p}: phase timeout (${d?.phase})`); break; }
      const { minFont } = problemsFail(rec, d, p, false, view.name);
      rec.minFont = Math.min(rec.minFont, minFont);
      rec.controlsBottom = Math.max(rec.controlsBottom, d.controlsBottom);
      rec.captionTop = Math.max(rec.captionTop, d.captionTop);
      rec.captionBottom = Math.max(rec.captionBottom, d.captionBottom);
      if (view.name === 'en-430' || view.name === 'zh-430') await shot(page, `${view.name}-direct-p${p}`);
      if (p === FINAL && view.name !== 'en-430' && view.name !== 'zh-430') await shot(page, `${view.name}-direct-p${FINAL}`);
    }
    report.rows.push({ ...rec, minFont: +rec.minFont.toFixed(3), controlsBottom: +rec.controlsBottom.toFixed(2), captionTop: +rec.captionTop.toFixed(2), captionBottom: +rec.captionBottom.toFixed(2) });
    await page.close();
  }
  // en desktop phase shots
  {
    const page = await browser.tab({ width: 1440, height: 900, mobile: false });
    await openLang(page, 'en', `${chapter}?step=${STEP}`);
    if (await waitHydrated(page, 720)) {
      for (let p = 0; p <= FINAL; p++) {
        const d = await capturePhase(page, p);
        if (d && d.phase === p && p < FINAL) await shot(page, `en-desktop-direct-p${p}`);
      }
    }
    await page.close();
  }
  // previous-step entries: Step 1 -> ArrowRight
  for (const view of [views[0], views[1], views[5], views[6]]) {
    const page = await browser.tab({ width: view.w, height: view.h, mobile: view.phone });
    await openLang(page, view.lang, `${chapter}?step=1`);
    const okPrev = await (async () => {
      const end = Date.now() + 12000;
      while (Date.now() < end) {
        try { if (await page.evaluate(`document.querySelector('.viz')?.getAttribute('data-animation-step') === '0'`)) return true; } catch {}
        await sleep(80);
      }
      return false;
    })();
    if (!okPrev) { ok(false, `${view.name} previous: step 1 not hydrated`); await page.close(); continue; }
    await page.press('ArrowRight');
    if (!await waitHydrated(page, view.phone ? 300 : 720)) { ok(false, `${view.name} previous: step 2 not hydrated`); await page.close(); continue; }
    const rec = { name: `${view.name}-prev`, lang: view.lang, phone: view.phone, entry: 'previous', minFont: Infinity, controlsBottom: 0, captionTop: 0, captionBottom: 0 };
    report.entries++;
    for (let p = 0; p <= FINAL; p++) {
      const d = await capturePhase(page, p);
      report.states++;
      if (!d || d.phase !== p) { ok(false, `${rec.name}@p${p}: phase timeout (${d?.phase})`); break; }
      if (p === FINAL) await shot(page, `${rec.name}-p${FINAL}`);
      const { minFont } = problemsFail(rec, d, p, false, rec.name);
      rec.minFont = Math.min(rec.minFont, minFont);
      rec.controlsBottom = Math.max(rec.controlsBottom, d.controlsBottom);
      rec.captionTop = Math.max(rec.captionTop, d.captionTop);
      rec.captionBottom = Math.max(rec.captionBottom, d.captionBottom);
    }
    report.rows.push({ ...rec, minFont: +rec.minFont.toFixed(3), controlsBottom: +rec.controlsBottom.toFixed(2), captionTop: +rec.captionTop.toFixed(2), captionBottom: +rec.captionBottom.toFixed(2) });
    await page.close();
  }
  // reduced motion
  for (const view of [views[0], views[1], views[6], views[7]]) {
    const page = await browser.tab({ width: view.w, height: view.h, mobile: view.phone, reducedMotion: true });
    await openLang(page, view.lang, `${chapter}?step=${STEP}`);
    if (!await waitHydrated(page, view.phone ? 300 : 720)) { ok(false, `${view.name} reduced: not hydrated`); await page.close(); continue; }
    const rec = { name: `${view.name}-reduced`, lang: view.lang, phone: view.phone, entry: 'reduced', minFont: Infinity, controlsBottom: 0 };
    report.entries++;
    const d = await page.evaluate(EXTRACT);
    report.states++;
    ok(d.phase === FINAL, `${rec.name}: reduced phase ${d.phase} != ${FINAL}`);
    const { minFont } = problemsFail(rec, d, FINAL, true, rec.name);
    rec.minFont = Math.min(rec.minFont, minFont);
    if (view.phone) rec.controlsBottom = d.controlsBottom;
    report.reduced.push({ name: rec.name, phase: d.phase, minFont: +minFont.toFixed(3), controlsBottom: view.phone ? +d.controlsBottom.toFixed(2) : null });
    await page.close();
  }
  // deep drawer matrix: en/zh desktop + en/zh x 360/390/430
  for (const view of views) {
    const page = await browser.tab({ width: view.w, height: view.h, mobile: view.phone });
    await openLang(page, view.lang, `${chapter}?step=${STEP}`);
    if (!await waitHydrated(page, view.phone ? 300 : 720)) { ok(false, `${view.name} deep: not hydrated`); await page.close(); continue; }
    await page.evaluate(`document.querySelector('button.deep')?.click()`);
    await sleep(500);
    const d = await page.evaluate(`(() => {
      const btn = document.querySelector('button.deep'); const panel = document.getElementById('deep-panel');
      const body = document.querySelector('.deep-body');
      const focused = document.activeElement;
      const pr = panel?.getBoundingClientRect();
      const katex = [...(panel?.querySelectorAll('.katex-display') ?? [])].map((k) => ({ cw: k.clientWidth, sw: k.scrollWidth }));
      const svg = document.querySelector('.viz svg');
      const stageMinFont = svg ? Math.min(...[...svg.querySelectorAll('text')].filter((el) => {
        const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
        return r.width > 0.5 && r.height > 0.5 && cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05;
      }).map((el) => { const m = el.getScreenCTM(); return parseFloat(getComputedStyle(el).fontSize) * Math.hypot(m.b, m.d); })) : -1;
      const cap = document.querySelector('.caption'); const capSpan = cap?.querySelector('span');
      const outside = document.querySelector('.controls .seg');
      outside?.focus();
      const focusAfterOutside = !!panel && panel.contains(document.activeElement);
      const items = panel ? [...panel.querySelectorAll('button:not(:disabled), a[href], [tabindex="0"]')] : [];
      const first = items[0], last = items[items.length - 1];
      let afterShift = false, afterTab = false;
      if (first && last && first !== last) {
        first.focus(); panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }));
        afterShift = document.activeElement === last && panel.contains(document.activeElement);
        last.focus(); panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
        afterTab = document.activeElement === first && panel.contains(document.activeElement);
      }
      return {
        expanded: btn?.getAttribute('aria-expanded'), open: !!panel?.open,
        focusInside: !!panel && !!focused && panel.contains(focused),
        matchesModal: !!panel?.matches(':modal'), focusAfterOutside, tab: { count: items.length, afterShift, afterTab },
        bodyText: (body?.textContent ?? '').replace(/\\s+/g, ' ').trim(),
        docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        bodyOverflow: body ? body.scrollWidth - body.clientWidth : 0,
        katexOverflow: katex.filter((k) => k.sw > k.cw + 1).length,
        panelRect: pr ? { l: pr.left, r: pr.right, t: pr.top, b: pr.bottom, w: pr.width, h: pr.height } : null,
        viewport: { w: innerWidth, h: innerHeight },
        headingCount: [...(panel?.querySelectorAll('h2,h3') ?? [])].length,
        stageMinFont, captionClipped: !!(cap && capSpan && capSpan.getBoundingClientRect().height > cap.getBoundingClientRect().height + 1),
      };
    })()`);
    const rec = { name: `${view.name}-deep`, lang: view.lang, phone: view.phone, width: view.w };
    ok(d.expanded === 'true', `${rec.name}: aria-expanded ${d.expanded}`);
    ok(d.open, `${rec.name}: panel not open`);
    ok(d.focusInside, `${rec.name}: focus not inside panel`);
    ok(d.matchesModal === true, `${rec.name}: dialog is not modal`);
    ok(d.focusAfterOutside === true, `${rec.name}: background focus escaped the modal`);
    ok(d.tab.count >= 2 && d.tab.afterShift && d.tab.afterTab, `${rec.name}: Tab containment ${JSON.stringify(d.tab)}`);
    ok(d.docOverflow <= 1, `${rec.name}: document overflow ${d.docOverflow}`);
    ok(d.bodyOverflow <= 1, `${rec.name}: deep body overflow ${d.bodyOverflow}`);
    ok(d.katexOverflow === 0, `${rec.name}: ${d.katexOverflow} KaTeX display overflow(s)`);
    ok(d.stageMinFont >= 10, `${rec.name}: stage min font with drawer open ${d.stageMinFont}`);
    ok(!d.captionClipped, `${rec.name}: caption clipped with drawer open`);
    ok(d.panelRect && d.panelRect.l >= -1 && d.panelRect.r <= d.viewport.w + 1 && d.panelRect.w > 0 && d.panelRect.w <= d.viewport.w + 1 && d.panelRect.h > 0 && d.panelRect.h <= d.viewport.h + 1, `${rec.name}: panel box ${JSON.stringify(d.panelRect)} viewport ${JSON.stringify(d.viewport)}`);
    const bodyWant = view.lang === 'zh' ? ['七个步骤按顺序列出', '桌面排成一行，手机排成一列', 'obGo'] : ['The seven steps are listed in order', 'on phones they stack in a column', 'obGo'];
    for (const s of bodyWant) ok(d.bodyText.includes(s), `${rec.name}: deep missing ${JSON.stringify(s)}`);
    ok(d.headingCount >= 4, `${rec.name}: deep headings ${d.headingCount}`);
    await shot(page, `${view.name}-deep`);
    await page.press('Escape');
    await sleep(300);
    const after = await page.evaluate(`({ expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: !!document.getElementById('deep-panel')?.open, focusBack: !!document.activeElement?.classList.contains('deep') })`);
    ok(after.expanded === 'false' && !after.open && after.focusBack, `${rec.name}: close state ${JSON.stringify(after)}`);
    report.deep.push({ ...rec, expanded: d.expanded, open: d.open, focusInside: d.focusInside, matchesModal: d.matchesModal, focusAfterOutside: d.focusAfterOutside, tab: d.tab, docOverflow: d.docOverflow, bodyOverflow: d.bodyOverflow, katexOverflow: d.katexOverflow, stageMinFont: d.stageMinFont, panelRect: d.panelRect, viewport: d.viewport });
    await page.close();
  }
  // negative controls: baseline and each mutation through the same predicates
  {
    const view = views[0];
    const page = await browser.tab({ width: view.w, height: view.h, mobile: false });
    const negCase = async (name, mutate, p = 2) => {
      await openLang(page, view.lang, `${chapter}?step=${STEP}`);
      if (!await waitHydrated(page, 720)) { ok(false, `neg ${name}: not hydrated`); return; }
      const d0 = await capturePhase(page, p);
      const base = problems({ name: 'neg', lang: view.lang, phone: false }, d0, p, false).problems;
      if (base.length) { ok(false, `neg ${name}: baseline problems ${JSON.stringify(base.slice(0, 2))}`); return; }
      await page.evaluate(mutate);
      const d1 = await page.evaluate(EXTRACT);
      const caught = problems({ name: 'neg', lang: view.lang, phone: false }, d1, p, false).problems;
      report.neg.push({ name, caught: caught.length > 0, problems: caught.slice(0, 3) });
      ok(caught.length > 0, `neg ${name}: not caught`);
    };
    await negCase('current-ring-stuck', `(() => { document.querySelector('.viz').setAttribute('data-step1-current','9'); })()`);
    await negCase('skip-before-phase4', `(() => { document.querySelector('.viz').removeAttribute('data-step1-skipped'); document.querySelector('.viz').setAttribute('data-step1-skipped','1'); })()`);
    await negCase('missing-chip-label', `(() => { const t = [...document.querySelectorAll('.viz svg text')].find((e) => e.textContent.trim() === '5. Translate'); if (t) t.textContent = '5. ???'; })()`);
    await negCase('overlap-text', `(() => { const t = [...document.querySelectorAll('.viz svg text')].find((e) => e.textContent.trim().startsWith('4–6 are real tries:')); const w = [...document.querySelectorAll('.viz svg text')].find((e) => e.textContent.trim().startsWith('now on:')); if (t && w) t.setAttribute('y', w.getAttribute('y')); })()`);
    await negCase('back-after-skip-loses-skipped', `(() => { const t = [...document.querySelectorAll('.viz svg text')].find((e) => e.textContent.trim() === '2. Permissions'); if (t) t.style.textDecoration = 'none'; })()`, 5);
    await page.close();
    const pv = views[6];
    const pp = await browser.tab({ width: pv.w, height: pv.h, mobile: true });
    await openLang(pp, pv.lang, `${chapter}?step=${STEP}`);
    if (await waitHydrated(pp, 300)) {
      const d0 = await capturePhase(pp, 2);
      const base = problems({ name: 'neg-phone', lang: pv.lang, phone: true }, d0, 2, false).problems;
      ok(base.length === 0, `neg phone baseline: ${JSON.stringify(base.slice(0, 2))}`);
      await pp.evaluate(`(() => { const svg = document.querySelector('.viz svg'); svg.setAttribute('viewBox', '0 0 300 300'); })()`);
      const d1 = await pp.evaluate(EXTRACT);
      const caught = problems({ name: 'neg-phone', lang: pv.lang, phone: true }, d1, 2, false).problems;
      report.neg.push({ name: 'phone-controls-below-fold', caught: caught.length > 0, problems: caught.slice(0, 3) });
      ok(caught.length > 0, 'neg phone-controls-below-fold: not caught');
      await pp.evaluate(`(() => { const svg = document.querySelector('.viz svg'); svg.setAttribute('viewBox', '0 0 300 254'); const t = [...svg.querySelectorAll('text')].find((e) => /4–6/.test(e.textContent)); if (t) t.setAttribute('x', '260'); })()`);
      const d2 = await pp.evaluate(EXTRACT);
      const caught2 = problems({ name: 'neg-phone2', lang: pv.lang, phone: true }, d2, 2, false).problems;
      report.neg.push({ name: 'phone-text-overflow', caught: caught2.length > 0, problems: caught2.slice(0, 3) });
      ok(caught2.length > 0, 'neg phone-text-overflow: not caught');
    } else ok(false, 'neg phone: not hydrated');
    await pp.close();
  }
} finally {
  await browser.close();
}

ok(report.shots.length === 35, `screenshot count ${report.shots.length} != 35`);
ok(new Set(report.shots.map((s) => s.file)).size === report.shots.length, 'duplicate screenshot files');
writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
if (report.failures.length) process.exitCode = 1;
console.log(`${report.entries} entries, ${report.states} states, ${report.checks} checks, ${report.failures.length} failures, ${report.neg.filter((n) => n.caught).length}/${report.neg.length} negatives caught, ${report.deep.length} deep, ${report.shots.length} shots`);
for (const r of report.rows) console.log(`  ${r.name}: states p0-p${FINAL}, minFont=${r.minFont}, captionTop<=${r.captionTop}, captionBottom<=${r.captionBottom}, controlsBottom<=${r.controlsBottom}`);
if (report.failures.length) console.log(report.failures.slice(0, 30).join('\n'));
