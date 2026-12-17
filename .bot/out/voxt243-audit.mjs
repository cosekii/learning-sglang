// Voxt-243 audit (shared-model-library): actors, folders, IDs and operations across Steps 1-6,
// every phase on desktop and phones, reduced motion, deep drawers, direct and previous-step entries.
// usage: BASE=http://localhost:4378/learning-sglang node .bot/out/voxt243-audit.mjs
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4378/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt243-audit';
if (!process.env.KEEP_OUT) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/shared-model-library/`;
const report = { base, checks: 0, states: 0, entries: 0, failures: [], neg: [], rows: [], deep: [], reduced: [], entriesLog: [] };
const ok = (cond, msg) => { report.checks++; if (!cond) report.failures.push(msg); return !!cond; };
const fail = (msg) => { report.checks++; report.failures.push(msg); };

const PHASE_COUNTS = [5, 5, 6, 7, 5, 7];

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
    return { t: norm(el.textContent), cls: el.getAttribute('class') || '', x: b.x, y: b.y, w: b.width, h: b.height, left: r.left, right: r.right, top: r.top, bottom: r.bottom, font: m ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(m.b, m.d) : 0 };
  }).filter((t) => t.t);
  const rects = [...svg.querySelectorAll('rect')].filter(visible).map((el) => { const b = el.getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1) overlaps.push([a.t.slice(0, 36), b.t.slice(0, 36)]);
  }
  const overflow = texts.filter((t) => t.x < -0.5 || t.x + t.w > svg.viewBox.baseVal.width + 0.5).map((t) => t.t.slice(0, 50));
  const screenOverflow = texts.filter((t) => t.left < svgRect.left - 1 || t.right > svgRect.right + 1).map((t) => t.t.slice(0, 50));
  const verticalOverflow = texts.filter((t) => t.y < -0.5 || t.y + t.h > svg.viewBox.baseVal.height + 0.5).map((t) => t.t.slice(0, 50));
  const screenVerticalOverflow = texts.filter((t) => t.top < svgRect.top - 1 || t.bottom > svgRect.bottom + 1).map((t) => t.t.slice(0, 50));
  const cardContain = [];
  for (const r of rects.filter((r) => r.h >= 38 && r.w >= 100)) for (const t of texts) {
    const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
    if (cx > r.x && cx < r.x + r.w && cy > r.y && cy < r.y + r.h) {
      if (t.x < r.x - 1.5 || t.x + t.w > r.x + r.w + 1.5 || t.y < r.y - 1.5 || t.y + t.h > r.y + r.h + 1.5) cardContain.push({ t: t.t.slice(0, 40), rect: [r.x, r.y, r.w, r.h] });
    }
  }
  const cap = document.querySelector('.caption'); const capSpan = cap?.querySelector('span'); const controls = document.querySelector('.controls');
  const scenarios = [...svg.querySelectorAll('[data-scenario]')].map((g) => ({ id: g.getAttribute('data-scenario'), outcome: g.getAttribute('data-outcome'), texts: [...g.querySelectorAll('text')].filter(visible).map((el) => norm(el.textContent)).filter(Boolean) }));
  return {
    step: Number(root.getAttribute('data-animation-step')), phase: Number(root.getAttribute('data-animation-phase')), finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: norm(document.querySelector('.counter')?.textContent ?? ''), lang: document.documentElement.dataset.lang || 'en', W: svg.viewBox.baseVal.width, H: svg.viewBox.baseVal.height,
    texts, scenarios, overlaps: overlaps.slice(0, 8), overflow, screenOverflow, verticalOverflow, screenVerticalOverflow, cardContain: cardContain.slice(0, 8),
    aria: svg.getAttribute('aria-label') || '', caption: norm(cap?.textContent ?? ''), captionClipped: !!(cap && capSpan && capSpan.getBoundingClientRect().height > cap.getBoundingClientRect().height + 1),
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    captionTop: cap ? cap.getBoundingClientRect().top : 0, controlsBottom: controls ? controls.getBoundingClientRect().bottom : 0,
    rootUnset: !!svg.querySelector('[data-root="unset"]'), rootSet: !!svg.querySelector('[data-root="set"]'),
    claims: [...svg.querySelectorAll('[data-claim]')].map((el) => ({ k: el.getAttribute('data-claim'), state: el.getAttribute('data-state') })),
    paths: [...svg.querySelectorAll('[data-path]')].map((el) => ({ k: el.getAttribute('data-path'), thisClaim: el.getAttribute('data-this-claim'), thisFiles: el.getAttribute('data-this-files'), allClaim: el.getAttribute('data-all-claim'), allFiles: el.getAttribute('data-all-files'), allNote: el.getAttribute('data-all-note'), allSister: el.getAttribute('data-all-sister') })),
    segs: [...svg.querySelectorAll('[data-seg]')].map((el) => ({ k: el.getAttribute('data-seg'), x: el.getBBox().x, w: el.getBBox().width })),
    pastes: [...svg.querySelectorAll('[data-paste]')].map((el) => ({ k: el.getAttribute('data-paste'), state: el.getAttribute('data-state') })),
    busy: [...svg.querySelectorAll('[data-busy]')].map((el) => el.getAttribute('data-busy')),
    loops: texts.some((t) => t.t === 'loops' || t.t === '循环'),
  };
})()`;

const hydrated = (stepIdx, wantW, needLoop = true) => `(() => {
  const root = document.querySelector('.viz'); const svg = root?.querySelector('svg');
  const fill = document.querySelector('.lp-fill');
  const loopOk = ${needLoop} ? (!!fill && parseFloat(getComputedStyle(fill).animationDuration) > 0) : true;
  return !!root && !!svg && loopOk && root.getAttribute('data-animation-step') === '${stepIdx}' && Math.abs(svg.viewBox.baseVal.width - ${wantW}) < 0.5;
})()`;
async function waitHydrated(page, stepIdx, wantW, needLoop = true, timeout = 14000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) { try { if (await page.evaluate(hydrated(stepIdx, wantW, needLoop))) return true; } catch {} await sleep(80); }
  return false;
}
async function selectLang(page, lang) {
  if (lang !== 'zh') return;
  await sleep(200);
  await page.evaluate(`document.documentElement.dataset.lang = 'zh'; window.dispatchEvent(new CustomEvent('langchange', { detail: 'zh' }))`);
  await sleep(250);
}
const textAll = (d) => d.texts.map((t) => t.t).join('\n');
const has = (d, s) => d.texts.some((t) => t.t === s);
const contains = (d, s) => d.texts.some((t) => t.t.includes(s));

function checkGeometry(rec, d, step) {
  const name = `${rec.name} s${step} p${d.phase}`;
  ok(d.overlaps.length === 0, `${name}: overlaps ${JSON.stringify(d.overlaps)}`);
  ok(d.overflow.length === 0, `${name}: svg text overflow ${JSON.stringify(d.overflow)}`);
  ok(d.screenOverflow.length === 0, `${name}: screen text overflow ${JSON.stringify(d.screenOverflow)}`);
  ok(d.verticalOverflow.length === 0, `${name}: vertical text overflow ${JSON.stringify(d.verticalOverflow)}`);
  ok(d.screenVerticalOverflow.length === 0, `${name}: screen vertical overflow ${JSON.stringify(d.screenVerticalOverflow)}`);
  ok(d.cardContain.length === 0, `${name}: text outside card ${JSON.stringify(d.cardContain)}`);
  ok(d.docOverflow <= 1, `${name}: page overflow ${d.docOverflow}`);
  ok(!d.captionClipped, `${name}: caption clipped`);
  const minFont = Math.min(...d.texts.map((t) => t.font).filter((n) => n > 0));
  ok(minFont >= 10, `${name}: min visible font ${minFont}`);
  rec.minFont = rec.minFont === undefined ? minFont : Math.min(rec.minFont, minFont);
  if (rec.phone) {
    rec.controlsBottom = rec.controlsBottom === undefined ? d.controlsBottom : Math.max(rec.controlsBottom, d.controlsBottom);
    rec.captionTop = rec.captionTop === undefined ? d.captionTop : Math.min(rec.captionTop, d.captionTop);
    ok(d.captionTop < 844, `${name}: caption top ${d.captionTop} is not in the first 844 px`);
    ok(d.controlsBottom <= 844, `${name}: controls bottom ${d.controlsBottom} > 844`);
  }
}

const ID = {
  en: {
    1: ['voxt', 'sister', 'ActNow/', 'SGLang Omni/models', 'Qwen3-ASR-1.7B-8bit @ a8379a2', 'refs/main', 'snapshots/a8379a2/', 'blobs/', 'hard link', 'models.root', 'disk snapshot', 'RAM loaded', 'clipboard pasting', '2.47 GB', '4.94 GB'],
    2: ['ActNow/models/claims/', 'sister.json', 'voxt.json', 'Qwen3-ASR @ a8379a2', 'read 0 B', 'origin reused', 'two claims → one snapshot a8379a2', 'Qwen3-ASR'], // shortened below
    3: ['GATHER', 'models.root', 'A ·', 'B ·', 'C ·', 'D ·', 'E ·', 'WRITE', 'NO write'],
    4: ['voxt.json', 'sister.json', 'ActNow/models/claims/voxt.json', 'a8379a2', 'SGLang Omni/models', 'removed.json', 'unload', 'BusyError', 'no removed.json'],
    5: ['soft target', 'runtime', 'sister', 'voxt', '2.47', 'Reserve', '6.27', 'writes runtime/voxt.json', 'not a hard limit'],
    6: ['ActNow/runtime/', 'pasting', '500 ms', 'TIMEOUT', 'not determined', 'normal', 'sister', 'voxt'],
  },
  zh: {
    1: ['voxt', 'sister', 'ActNow/', 'SGLang Omni/models', 'Qwen3-ASR-1.7B-8bit @ a8379a2', 'refs/main', 'snapshots/a8379a2/', 'blobs/', '硬链接', 'models.root', '磁盘快照', '内存已加载', '剪贴板粘贴', '2.47 GB', '4.94 GB'],
    2: ['ActNow/models/claims/', 'sister.json', 'voxt.json', 'Qwen3-ASR @ a8379a2', '读 0 字节', '来源是复用', '两张认领 → 同一份快照 a8379a2', 'Qwen3-ASR'],
    3: ['Gather', 'models.root', 'A ·', 'B ·', 'C ·', 'D ·', 'E ·', '写', '不写'],
    4: ['voxt.json', 'sister.json', 'ActNow/models/claims/voxt.json', 'a8379a2', 'SGLang Omni/models', 'removed.json', '卸载', 'BusyError', '不写 removed.json'],
    5: ['软目标', 'runtime', 'sister', 'voxt', '2.47', 'Reserve', '6.27', '写 runtime/voxt.json', '不是硬上限'],
    6: ['ActNow/runtime/', 'pasting', '500', '超时', '不确定', '正常', 'sister', 'voxt'],
  },
};
ID.en[2][3] = 'Qwen3-ASR-1.7B-8bit @ a8379a2';
ID.zh[2][3] = 'Qwen3-ASR-1.7B-8bit @ a8379a2';
ID.en[6] = ['ActNow/runtime/', 'pasting', '500 ms', 'TIMEOUT', 'not determined', 'normal', 'sister', 'voxt'];

function checkStep(rec, d, step, phase, isFinal) {
  const L = rec.lang;
  if (step === 1) {
    if (phase < 3) { ok(d.rootUnset && !d.rootSet, `${rec.name} s1 p${phase}: root unset state`); }
    else { ok(!d.rootUnset && d.rootSet, `${rec.name} s1 p${phase}: root set state`); }
    ok(contains(d, 'Gather =') === (phase >= 2), `${rec.name} s1 p${phase}: Gather line`);
    ok(contains(d, L === 'zh' ? '硬链接 =' : 'hard link =') === (phase >= 2), `${rec.name} s1 p${phase}: hard link line`);
    ok(contains(d, L === 'zh' ? '全过来了 ✓ → 写 root' : 'all came over ✓ → write root') === (phase >= 3), `${rec.name} s1 p${phase}: write root line`);
  }
  if (step === 2) {
    ok(d.claims.some((c) => c.k === 'sister' && c.state === 'claimed'), `${rec.name} s2 p${phase}: sister claim missing`);
    ok(d.claims.some((c) => c.k === 'voxt' && c.state === 'claimed') === (phase >= 3), `${rec.name} s2 p${phase}: voxt claim state`);
    ok(!d.claims.some((c) => c.state === 'gone'), `${rec.name} s2 p${phase}: claim removed unexpectedly`);
  }
  if (step === 3) {
    ok(d.scenarios.length === 5, `${rec.name} s3 p${phase}: scenarios ${d.scenarios.length}`);
    for (const [id, want] of Object.entries({ A: 'write', B: 'write', C: 'no-write', D: 'write', E: 'write' })) {
      const sc = d.scenarios.find((s) => s.id === id);
      if (!sc) { fail(`${rec.name} s3 p${phase}: scenario ${id} missing`); continue; }
      ok(sc.outcome === want, `${rec.name} s3 p${phase}: scenario ${id} outcome ${sc.outcome}`);
    }
  }
  if (step === 4) {
    const p = d.paths.find((x) => x.k === 'thisapp'); const a = d.paths.find((x) => x.k === 'allapps');
    ok(!!p && !!a, `${rec.name} s4 p${phase}: path cards missing`);
    if (p) { ok(p.thisClaim === (phase >= 1 ? 'none' : 'claimed'), `${rec.name} s4 p${phase}: this claim ${p.thisClaim}`); ok(p.thisFiles === 'there', `${rec.name} s4 p${phase}: this files ${p.thisFiles}`); }
    if (a) {
      ok(a.allClaim === (phase >= 2 ? 'none' : 'claimed'), `${rec.name} s4 p${phase}: all claim ${a.allClaim}`);
      ok(a.allFiles === (phase >= 3 ? 'gone' : 'there'), `${rec.name} s4 p${phase}: all files ${a.allFiles}`);
      ok(a.allNote === (phase >= 3 ? 'written' : 'none'), `${rec.name} s4 p${phase}: all note ${a.allNote}`);
      ok(a.allSister === (phase >= 4 ? 'dropped' : 'claimed'), `${rec.name} s4 p${phase}: sister claim ${a.allSister}`);
    }
    ok(d.busy.includes('lock') === (phase >= 5), `${rec.name} s4 p${phase}: busy panel presence`);
  }
  if (step === 5) {
    const seg = (k) => d.segs.find((s) => s.k === k);
    ok(!!seg('sister') && !!seg('voxt') && !!seg('want'), `${rec.name} s5 p${phase}: memory segments missing`);
    ok(!!seg('idle') === (phase < 3), `${rec.name} s5 p${phase}: idle segment ${!!seg('idle')}`);
    if (seg('voxt')) {
      const baseW = seg('voxt').w;
      if (phase === 0) rec.voxtW0 = baseW;
      if (phase === 3 && rec.voxtW0) ok(baseW < rec.voxtW0 - 5, `${rec.name} s5: voxt segment did not shrink ${rec.voxtW0} -> ${baseW}`);
    }
  }
  if (step === 6) {
    const p = (k) => d.pastes.find((x) => x.k === k);
    const v = p('voxt'), s = p('sister');
    ok(!!v && !!s, `${rec.name} s6 p${phase}: paste flags missing`);
    if (v) ok(v.state === (phase >= 2 && phase < 3 ? 'true' : 'false'), `${rec.name} s6 p${phase}: voxt pasting ${v.state}`);
    if (s) ok(s.state === (phase === 0 ? 'true' : 'false'), `${rec.name} s6 p${phase}: sister pasting ${s.state}`);
    ok(d.busy.includes('timeout') === (phase >= 4), `${rec.name} s6 p${phase}: timeout panel presence`);
  }
  if (isFinal) {
    const raw = textAll(d);
    const text = step === 6 ? raw.toLowerCase() : raw;
    for (const s of ID[L][step]) ok(text.includes(step === 6 ? s.toLowerCase() : s), `${rec.name} s${step}: final missing ${JSON.stringify(s)}`);
    if (step === 1) {
      for (const s of ['uses shared setting', 'format OK']) ok(text.includes(rec.lang === 'zh' ? (s === 'uses shared setting' ? '用共享设置' : '格式支持') : s), `${rec.name} s1: condition ${s}`);
    }
    if (step === 2) {
      ok(!text.includes('claim removed') && !text.includes('去掉认领'), `${rec.name} s2: old terminal claim removal still present`);
    }
    if (step === 4) {
      ok(d.busy.includes('lock'), `${rec.name} s4: busy marker missing`);
    }
    if (step === 6) {
      ok(d.busy.includes('timeout'), `${rec.name} s6: timeout marker missing`);
    }
    const aria = d.aria;
    if (step === 1) ok(aria.includes('ActNow') && aria.includes('SGLang Omni/models') && aria.includes('a8379a2'), `${rec.name} s1: aria identity`);
    if (step === 2) ok(aria.includes('voxt') && aria.includes('sister') && aria.includes('voxt.json'), `${rec.name} s2: aria identity`);
    if (step === 4) ok(aria.includes('BusyError') && aria.includes('voxt.json'), `${rec.name} s4: aria identity`);
    if (step === 5) ok(aria.includes('runtime') && aria.includes(rec.lang === 'zh' ? '软目标' : 'soft target'), `${rec.name} s5: aria identity`);
    if (step === 6) ok(aria.includes(rec.lang === 'zh' ? '粘贴' : 'pasting') && aria.includes(rec.lang === 'zh' ? '不由这条规则决定' : 'not determined'), `${rec.name} s6: aria identity`);
  }
}

const normalViews = [
  { name: 'en-desktop', lang: 'en', w: 1440, h: 900, phone: false },
  { name: 'zh-desktop', lang: 'zh', w: 1440, h: 900, phone: false },
  { name: 'en-360', lang: 'en', w: 360, h: 844, phone: true },
  { name: 'zh-360', lang: 'zh', w: 360, h: 844, phone: true },
  { name: 'en-390', lang: 'en', w: 390, h: 844, phone: true },
  { name: 'zh-390', lang: 'zh', w: 390, h: 844, phone: true },
  { name: 'en-430', lang: 'en', w: 430, h: 844, phone: true },
  { name: 'zh-430', lang: 'zh', w: 430, h: 844, phone: true },
];

async function sampleAllPhases(page, rec, step, view, previous = false) {
  const stepIdx = step - 1, finalPhase = PHASE_COUNTS[stepIdx] - 1;
  const seen = new Map();
  const end = Date.now() + 20000;
  while (Date.now() < end && seen.size < finalPhase + 1) {
    let p = null;
    try { p = await page.evaluate(`Number(document.querySelector('.viz')?.getAttribute('data-animation-phase'))`); } catch {}
    if (p !== null && p >= 0 && p <= finalPhase && !seen.has(p)) {
      await sleep(220);
      const d = await page.evaluate(EXTRACT);
      if (d.phase === p && d.step === stepIdx) {
        seen.set(p, d); report.states++;
        checkStep(rec, d, step, p, p === finalPhase);
        checkGeometry(rec, d, step);
        if (view.name === 'en-desktop' && step === 4 && p === finalPhase) { try { writeFileSync(`${out}/en-desktop-s4-final.png`, await page.screenshot()); } catch {} }
        if (view.name === 'zh-390' && step === 4 && p === finalPhase) { try { writeFileSync(`${out}/zh-390-s4-final.png`, await page.screenshot()); } catch {} }
        if (view.name === 'en-desktop' && step === 6 && p === finalPhase) { try { writeFileSync(`${out}/en-desktop-s6-final.png`, await page.screenshot()); } catch {} }
        if (view.name === 'zh-390' && step === 6 && p === finalPhase) { try { writeFileSync(`${out}/zh-390-s6-final.png`, await page.screenshot()); } catch {} }
      }
    }
    await sleep(60);
  }
  if (seen.size < finalPhase + 1) fail(`${rec.name} s${step}: only phases ${[...seen.keys()].sort((a, b) => a - b).join(',')} of 0-${finalPhase}`);
  return seen;
}

const browser = await launch({ width: 1440, height: 900 });
try {
  for (const view of normalViews) {
    for (let step = 1; step <= 6; step++) {
      const page = await browser.tab({ width: view.w, height: view.h, mobile: view.phone });
      const rec = { ...view, name: view.name };
      await page.goto(`${chapter}?step=${step}`);
      if (!await waitHydrated(page, step - 1, view.phone ? 300 : 720)) { fail(`${rec.name} s${step}: not hydrated`); await page.close(); continue; }
      await selectLang(page, view.lang);
      report.entries++;
      const seen = await sampleAllPhases(page, rec, step, view);
      report.rows.push({ name: rec.name, step, states: seen.size, minFont: rec.minFont, controlsBottom: rec.controlsBottom ?? null, captionTop: rec.captionTop ?? null });
      report.entriesLog.push({ name: rec.name, step, entry: 'direct', states: seen.size });
      // one negative control on en-desktop s1 and zh-390 s4
      if (view.name === 'en-desktop' && step === 1) {
        const removed = await page.evaluate(`(() => { const el = document.querySelector('.viz svg [data-root="set"]'); if (!el) return false; el.remove(); return true; })()`);
        const d = await page.evaluate(EXTRACT);
        const savedF = report.failures; report.failures = []; const savedC = report.checks;
        checkStep({ ...rec, lang: 'en' }, d, 1, d.phase, true);
        const caught = report.failures.length; report.checks = savedC; report.failures = savedF;
        if (!removed || caught === 0) fail(`${rec.name} s1: negative control removing models.root set not caught`); else report.neg.push({ name: 'remove-models-root-set', caught });
      }
      if (view.name === 'zh-390' && step === 4) {
        await page.evaluate(`document.querySelector('.controls').style.marginTop = '900px'`);
        const d = await page.evaluate(EXTRACT);
        const savedF = report.failures; report.failures = []; const savedC = report.checks;
        checkGeometry(rec, d, 4);
        const caught = report.failures.length; report.checks = savedC; report.failures = savedF;
        if (caught === 0) fail(`${rec.name} s4: negative control pushing controls below 844 not caught`); else report.neg.push({ name: 'push-controls-below-844', caught });
      }
      await page.close();
    }
  }

  // previous-step entry on zh-390 and en-desktop for steps 2-6
  for (const view of normalViews.filter((v) => v.name === 'zh-390' || v.name === 'en-desktop')) {
    for (let step = 2; step <= 6; step++) {
      const page = await browser.tab({ width: view.w, height: view.h, mobile: view.phone });
      const rec = { ...view, name: view.name };
      await page.goto(`${chapter}?step=${step - 1}`);
      if (!await waitHydrated(page, step - 2, view.phone ? 300 : 720)) { fail(`${rec.name} s${step} prev: not hydrated at prev`); await page.close(); continue; }
      await selectLang(page, view.lang); await sleep(250);
      await page.press('ArrowRight');
      if (!await waitHydrated(page, step - 1, view.phone ? 300 : 720)) { fail(`${rec.name} s${step} prev: not hydrated after ArrowRight`); await page.close(); continue; }
      await sleep(400);
      const finalPhase = PHASE_COUNTS[step - 1] - 1;
      let d = await page.evaluate(EXTRACT);
      for (let k = 0; k < 80 && d.phase !== finalPhase; k++) { await sleep(100); d = await page.evaluate(EXTRACT); }
      report.entries++; report.states++;
      checkStep(rec, d, step, d.phase, d.phase === finalPhase);
      checkGeometry(rec, d, step);
      report.entriesLog.push({ name: rec.name, step, entry: 'previous', phase: d.phase });
      await page.close();
    }
  }

  // reduced motion: every view x step (direct)
  for (const view of normalViews) {
    for (let step = 1; step <= 6; step++) {
      const page = await browser.tab({ width: view.w, height: view.h, mobile: view.phone, reducedMotion: true });
      const rec = { ...view, name: `reduced-${view.name}` };
      await page.goto(`${chapter}?step=${step}`);
      if (!await waitHydrated(page, step - 1, view.phone ? 300 : 720, false)) { fail(`${rec.name} s${step}: not hydrated`); await page.close(); continue; }
      await selectLang(page, view.lang);
      const finalPhase = PHASE_COUNTS[step - 1] - 1;
      let d = await page.evaluate(EXTRACT);
      for (let k = 0; k < 50 && d.phase !== finalPhase; k++) { await sleep(100); d = await page.evaluate(EXTRACT); }
      if (d.phase !== finalPhase) fail(`${rec.name} s${step}: reduced phase ${d.phase} != ${finalPhase}`);
      else {
        report.states++;
        ok(!d.loops, `${rec.name} s${step}: loops badge present in reduced motion`);
        checkStep(rec, d, step, d.phase, true);
        checkGeometry(rec, d, step);
        report.reduced.push({ name: rec.name, step, phase: d.phase, minFont: rec.minFont, controlsBottom: rec.controlsBottom ?? null, captionTop: rec.captionTop ?? null });
      }
      await page.close();
    }
  }

  // deep drawers: en/zh x desktop + 390, every step
  const deepBits = {
    en: {
      1: ['Two apps, two folders', 'ActNow', 'SGLang Omni/models', 'a8379a2', 'hard link', 'not drawn'],
      2: ['A claim says I use this', 'voxt.json', 'sister.json', 'a8379a2', '0 B', 'Step 4'],
      3: ['Gather', 'models.root', 'Import', 'notBrought', 'ImportAbsent', 'len(want) > 0'],
      4: ['Who gets to delete it', 'voxt.json', 'sister.json', 'removed.json', 'BusyError', 'exclusive', 'shared', 'unload'],
      5: ['Make room before loading', 'soft target', 'runtime/', 'Reserve input', '6.27', 'loads anyway'],
      6: ['One clipboard, two apps', 'ActNow/runtime/', 'pasting', '500 ms', 'not determined'],
    },
    zh: {
      1: ['两个应用，两个文件夹', 'ActNow', 'SGLang Omni/models', 'a8379a2', '硬链接', '没有画'],
      2: ['认领条说「我要用」', 'voxt.json', 'sister.json', 'a8379a2', '0 B', '第 4 步'],
      3: ['Gather', 'models.root', 'Import', 'notBrought', 'ImportAbsent', 'len(want) > 0'],
      4: ['谁说了算', 'voxt.json', 'sister.json', 'removed.json', 'BusyError', '独占', '共享', '卸载'],
      5: ['装之前先腾地方', '软目标', 'runtime/', 'Reserve 输入', '6.27', '照样加载'],
      6: ['一个剪贴板，两个应用', 'ActNow/runtime/', 'pasting', '500 毫秒', '不由这条规则决定'],
    },
  };
  for (const view of normalViews.filter((v) => v.w === 1440 || v.w === 390)) {
    for (let step = 1; step <= 6; step++) {
      const page = await browser.tab({ width: view.w, height: view.h, mobile: view.phone });
      const rec = { ...view, name: `deep-${view.name}-s${step}` };
      await page.goto(`${chapter}?step=${step}`);
      if (!await waitHydrated(page, step - 1, view.phone ? 300 : 720)) { fail(`${rec.name}: not hydrated`); await page.close(); continue; }
      await selectLang(page, view.lang); await sleep(250);
      await page.evaluate(`document.querySelector('button.deep')?.click()`);
      await sleep(450);
      const d = await page.evaluate(`(() => {
        const btn = document.querySelector('button.deep'); const panel = document.getElementById('deep-panel'); const body = document.querySelector('.deep-body');
        const bodyRect = body?.getBoundingClientRect(); const pr = panel?.getBoundingClientRect();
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
        return { expanded: btn?.getAttribute('aria-expanded'), open: panel?.open, focusInside: panel?.contains(document.activeElement), matchesModal: !!panel?.matches(':modal'), focusAfterOutside, tab: { count: items.length, afterShift, afterTab },
          docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth, bodyOverflow: body ? body.scrollWidth - body.clientWidth : -1,
          tableOverflow: Math.max(0, ...[...document.querySelectorAll('.deep-body table')].map((t) => t.scrollWidth - t.clientWidth)),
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
      ok(d.tableOverflow <= 1, `${rec.name}: deep table overflow ${d.tableOverflow}`);
      ok(d.stageMinFont >= 10, `${rec.name}: stage min font with drawer open ${d.stageMinFont}`);
      ok(!d.captionClipped, `${rec.name}: caption clipped with drawer open`);
      ok(d.panelRect && d.panelRect.w > 0 && d.panelRect.w <= d.viewport.w + 1 && d.panelRect.h > 0 && d.panelRect.h <= d.viewport.h + 1, `${rec.name}: panel rect ${JSON.stringify(d.panelRect)}`);
      for (const s of deepBits[view.lang][step]) ok(d.text.includes(s), `${rec.name}: deep missing ${JSON.stringify(s)}`);
      await page.press('Escape'); await sleep(200);
      const after = await page.evaluate(`({ expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: document.getElementById('deep-panel')?.open, focusBack: document.activeElement?.classList.contains('deep') })`);
      ok(after.expanded === 'false' && after.open === false && after.focusBack === true, `${rec.name}: close state ${JSON.stringify(after)}`);
      report.deep.push({ name: rec.name, step, docOverflow: d.docOverflow, bodyOverflow: d.bodyOverflow, tableOverflow: d.tableOverflow, stageMinFont: d.stageMinFont, panelRect: d.panelRect });
      await page.close();
    }
  }
} finally { await browser.close(); }

writeFileSync(`${out}/report.json`, JSON.stringify({ ...report, failures: report.failures.slice(0, 200), failureCount: report.failures.length }, null, 2));
console.log(`${report.entries} entries, ${report.states} states, ${report.checks} checks, ${report.failures.length} failures, ${report.reduced.length} reduced, ${report.deep.length} deep, ${report.neg.length} negative controls`);
for (const r of report.rows) console.log(`  ${r.name} s${r.step}: states=${r.states} minFont=${r.minFont?.toFixed(3)} captionTop=${r.captionTop?.toFixed(2)} controlsBottom=${r.controlsBottom?.toFixed(2)}`);
for (const f of report.failures.slice(0, 100)) console.log('FAIL ' + f);
process.exit(report.failures.length ? 1 : 0);
