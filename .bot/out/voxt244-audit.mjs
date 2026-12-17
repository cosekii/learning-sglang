// Voxt-244 Step 1 (shared-model-library) audit: startup Gather, models.root write and skip/failure branches.
// usage: BASE=http://localhost:4377/learning-sglang node .bot/out/voxt244-audit.mjs
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4377/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt244-audit';
if (!process.env.KEEP_OUT) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/shared-model-library/`;
const report = { base, checks: 0, states: 0, entries: 0, failures: [], neg: [], shots: [], rows: [] };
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
  const rects = [...svg.querySelectorAll('rect')].filter(visible).map((el) => { const b = el.getBBox(); return { x: b.x, y: b.y, w: b.width, h: b.height }; });
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    if (Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1) overlaps.push([a.t.slice(0, 32), b.t.slice(0, 32)]);
  }
  const overflow = texts.filter((t) => t.x < -0.5 || t.x + t.w > svg.viewBox.baseVal.width + 0.5).map((t) => t.t);
  const screenOverflow = texts.filter((t) => t.left < svgRect.left - 1 || t.right > svgRect.right + 1).map((t) => t.t);
  const cardContain = [];
  for (const r of rects.filter((r) => r.h >= 40 && r.w >= 100)) for (const t of texts) {
    const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
    if (cx > r.x && cx < r.x + r.w && cy > r.y && cy < r.y + r.h) {
      if (t.x < r.x - 1.5 || t.x + t.w > r.x + r.w + 1.5 || t.y < r.y - 1.5 || t.y + t.h > r.y + r.h + 1.5) cardContain.push({ t: t.t.slice(0, 32), rect: [r.x, r.y, r.w, r.h] });
    }
  }
  const cap = document.querySelector('.caption');
  const capSpan = cap?.querySelector('span');
  const controls = document.querySelector('.controls');
  const canvas = document.querySelector('.canvas');
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: norm(document.querySelector('.counter')?.textContent ?? ''),
    lang: document.documentElement.dataset.lang || 'en',
    W: svg.viewBox.baseVal.width, H: svg.viewBox.baseVal.height,
    texts, overlaps: overlaps.slice(0, 6), overflow, screenOverflow, cardContain: cardContain.slice(0, 6),
    aria: svg.getAttribute('aria-label') || '',
    caption: norm(cap?.textContent ?? ''),
    captionClipped: !!(cap && capSpan && capSpan.getBoundingClientRect().height > cap.getBoundingClientRect().height + 1),
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    docHeight: document.documentElement.scrollHeight,
    canvasHeight: canvas ? canvas.getBoundingClientRect().height : 0,
    captionTop: cap ? cap.getBoundingClientRect().top : 0,
    controlsBottom: controls ? controls.getBoundingClientRect().bottom : 0,
    rootVisible: { unset: !!svg.querySelector('[data-root="unset"]'), set: !!svg.querySelector('[data-root="set"]') },
    parts: [...svg.querySelectorAll('[data-part]')].map((el) => el.getAttribute('data-part')),
    lines: svg.querySelectorAll('line').length,
  };
})()`;

const hydrated = (wantW) => `(() => {
  const root = document.querySelector('.viz'); const svg = root?.querySelector('svg');
  return !!root && !!svg && root.getAttribute('data-animation-step') === '0' && Math.abs(svg.viewBox.baseVal.width - ${wantW}) < 0.5;
})()`;

async function waitHydrated(page, wantW, timeout = 12000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try { if (await page.evaluate(hydrated(wantW))) return true; } catch {}
    await sleep(100);
  }
  return false;
}

const has = (texts, s) => texts.some((t) => t.t === s);
const contains = (texts, s) => texts.some((t) => t.t.includes(s));
const count = (texts, s) => texts.filter((t) => t.t === s).length;

const EXPECT = {
  en: {
    title: 'ONE LIBRARY, MANY APPS',
    open: 'open ActNow · read settings.json',
    checks: 'unset ✓ · follows ✓ · writable ✓',
    skip: 'skip: root set · read-only',
    skip2: '· not following family',
    gather: 'Gather: hard-link models',
    gather2: 'sister claims Qwen3-ASR',
    fail: 'fail: no write · retry next start',
    all: 'all here ✓ → write root',
    unset: 'models.root: unset',
    set: 'models.root =',
    rootPath: '~/Library/Application Support/SGLang Omni/models',
    both: 'both point at a8379a2',
    one: 'one 2.47 GB copy, not 4.94 GB',
    libPath: '~/Library/Application Support/SGLang Omni/models/',
    gatherNote: 'Gather: sister’s model arrives by hard link',
    gatherNote2: 'hard link = another name, not a copy · 0 B',
    gatherPhone: 'Gather: hard-link sister’s model',
    allPhone: 'all here ✓ → write models.root',
    onePhone: 'one 2.47 GB, not 4.94 GB',
  },
  zh: {
    title: '一个模型库，几个应用',
    open: '打开 ActNow · 读 settings.json',
    checks: '没设 ✓ · 跟随 ✓ · 可写 ✓',
    skip: '跳过：已设路径 · 只读',
    skip2: '· 不跟随家族',
    gather: 'Gather：硬链接模型',
    gather2: '同系列认领了 Qwen3-ASR',
    fail: '失败：不写 · 下次启动重试',
    all: '全到了 ✓ → 写 root',
    unset: 'models.root：没设',
    set: 'models.root =',
    rootPath: '~/Library/Application Support/SGLang Omni/models',
    both: '两个都指向 a8379a2',
    one: '一份 2.47 GB，不是 4.94 GB',
    libPath: '~/Library/Application Support/SGLang Omni/models/',
    gatherNote: 'Gather：同系列的模型用硬链接过来',
    gatherNote2: '硬链接 = 另一个名字，不是第二份 · 0 字节',
    gatherPhone: 'Gather：硬链接同系列的模型',
    allPhone: '全到了 ✓ → 写 models.root',
    onePhone: '一份 2.47 GB，不是 4.94 GB',
  },
};

function checkGeometry(rec, data) {
  ok(data.overlaps.length === 0, `${rec.name}@p${data.phase}: overlaps ${JSON.stringify(data.overlaps)}`);
  ok(data.overflow.length === 0, `${rec.name}@p${data.phase}: svg text overflow ${JSON.stringify(data.overflow)}`);
  ok(data.screenOverflow.length === 0, `${rec.name}@p${data.phase}: screen text overflow ${JSON.stringify(data.screenOverflow)}`);
  ok(data.cardContain.length === 0, `${rec.name}@p${data.phase}: text outside card ${JSON.stringify(data.cardContain)}`);
  ok(data.docOverflow <= 1, `${rec.name}@p${data.phase}: page overflow ${data.docOverflow}`);
  ok(!data.captionClipped, `${rec.name}@p${data.phase}: caption clipped`);
  const minFont = Math.min(...data.texts.map((t) => t.font).filter((n) => n > 0));
  ok(minFont >= 10, `${rec.name}@p${data.phase}: min visible font ${minFont}`);
  rec.minFont = rec.minFont === undefined ? minFont : Math.min(rec.minFont, minFont);
  if (rec.phone) {
    rec.maxControls = Math.max(rec.maxControls ?? 0, data.controlsBottom);
    rec.controlsBottom = rec.controlsBottom === undefined ? data.controlsBottom : Math.max(rec.controlsBottom, data.controlsBottom);
  }
}

function checkPhase(rec, data, phase) {
  const L = EXPECT[rec.lang], phone = rec.phone, T = data.texts;
  ok(data.step === 0, `${rec.name}@p${phase}: step ${data.step} != 0`);
  ok(data.finalPhase === 4, `${rec.name}@p${phase}: finalPhase ${data.finalPhase} != 4`);
  ok(data.counter.startsWith('01 /'), `${rec.name}@p${phase}: counter ${data.counter}`);
  ok(data.lang === rec.lang, `${rec.name}@p${phase}: lang ${data.lang}`);
  ok(data.aria.includes('Gather'), `${rec.name}@p${phase}: aria missing Gather`);
  ok(data.aria.length > 120, `${rec.name}@p${phase}: aria too short`);
  ok(data.parts.includes('apps') && data.parts.includes('family'), `${rec.name}@p${phase}: apps/family missing`);
  ok(has(T, L.open), `${rec.name}@p${phase}: missing open line ${L.open}`);
  ok(data.rootVisible.unset === (phase < 4), `${rec.name}@p${phase}: unset state wrong`);
  ok(data.rootVisible.set === (phase >= 4), `${rec.name}@p${phase}: set state wrong`);
  ok(contains(T, L.unset) === (phase < 4), `${rec.name}@p${phase}: unset text presence`);
  ok(contains(T, L.set) === (phase >= 4), `${rec.name}@p${phase}: set text presence`);
  ok(data.parts.includes('library') === (phase >= 2), `${rec.name}@p${phase}: library presence`);
  ok(contains(T, phone ? 'SGLang Omni/models/' : L.libPath) === (phase >= 2), `${rec.name}@p${phase}: library path presence`);
  ok(has(T, L.checks) === (phase >= 1), `${rec.name}@p${phase}: checks presence`);
  ok(contains(T, L.skip) === (phase >= 1), `${rec.name}@p${phase}: skip line presence`);
  if (!phone) ok(contains(T, L.skip2) === (phase >= 1), `${rec.name}@p${phase}: skip follow line presence`);
  const gatherWant = phone ? L.gatherPhone : L.gather;
  ok(contains(T, gatherWant) === (phase >= 2), `${rec.name}@p${phase}: gather presence ${gatherWant}`);
  if (!phone) ok(contains(T, L.gather2) === (phase >= 2), `${rec.name}@p${phase}: gather detail presence`);
  ok(contains(T, L.fail) === (phase >= 2), `${rec.name}@p${phase}: failure line presence`);
  const allWant = phone ? L.allPhone : L.all;
  ok(contains(T, allWant) === (phase >= 3), `${rec.name}@p${phase}: all-here line presence`);
  ok(contains(T, L.both) === (phase >= 4), `${rec.name}@p${phase}: both-point line presence`);
  const oneWant = phone ? L.onePhone : L.one;
  ok(contains(T, oneWant) === (phase >= 4), `${rec.name}@p${phase}: one-copy line presence`);
  if (!phone && phase >= 2 && phase < 4) {
    ok(contains(T, L.gatherNote), `${rec.name}@p${phase}: gather note missing`);
    ok(has(T, L.gatherNote2), `${rec.name}@p${phase}: same-disk 0 B note missing`);
  }
  if (phone && (phase === 2 || phase === 3)) ok(has(T, 'hard link = no second copy · 0 B') || has(T, '硬链接 = 不多一份 · 0 字节'), `${rec.name}@p${phase}: phone hard-link note missing`);
  ok(data.lines === (!phone && phase >= 4 ? 2 : 0), `${rec.name}@p${phase}: arrows ${data.lines}`);
  checkGeometry(rec, data);
}

const VIEWS = [
  { name: 'en-desktop', lang: 'en', w: 1440, h: 900, mobile: false, phone: false },
  { name: 'zh-desktop', lang: 'zh', w: 1440, h: 900, mobile: false, phone: false },
  { name: 'en-390', lang: 'en', w: 390, h: 844, mobile: true, phone: true },
  { name: 'zh-390', lang: 'zh', w: 390, h: 844, mobile: true, phone: true },
  { name: 'en-360', lang: 'en', w: 360, h: 844, mobile: true, phone: true },
  { name: 'zh-430', lang: 'zh', w: 430, h: 844, mobile: true, phone: true },
];

const browser = await launch({ width: 1440, height: 900 });
try {
  for (const view of VIEWS) {
    const page = await browser.tab({ width: view.w, height: view.h, mobile: view.mobile, reducedMotion: !!view.reduced });
    const rec = { ...view };
    await page.goto(`${chapter}?step=1`);
    if (!await waitHydrated(page, view.phone ? 300 : 720)) { fail(`${rec.name}: not hydrated step 1`); await page.close(); continue; }
    if (view.lang === 'zh') { await sleep(300); await page.evaluate(`document.documentElement.dataset.lang = 'zh'; window.dispatchEvent(new CustomEvent('langchange', { detail: 'zh' }))`); await sleep(300); }
    if (view.lang === 'zh' && !(await page.evaluate(`[...document.querySelectorAll('.viz svg text')].some((el) => el.textContent.includes('启动') || el.textContent.includes('模型库'))`))) fail(`${rec.name}: zh lang not applied`);
    report.entries++;
    const seen = new Map();
    if (view.reduced) {
      const st = await page.evaluate(EXTRACT);
      seen.set(st.phase, st); report.states++;
      if (st.phase !== 4) fail(`${rec.name}: reduced motion phase ${st.phase} != 4`);
      else checkPhase(rec, st, 4);
      report.rows.push({ name: rec.name, states: 1, minFont: rec.minFont, controlsBottom: rec.controlsBottom ?? null, docHeight: st.docHeight, captionTop: st.captionTop, canvasHeight: st.canvasHeight });
      if (view.lang === 'en') {
        const before = report.failures.length;
        const neg = await page.evaluate(`(() => {
          const el = document.querySelector('.viz svg [data-root="set"]');
          if (el) el.remove();
          return true;
        })()`);
        const stNeg = await page.evaluate(EXTRACT);
        const saved = report.failures; report.failures = [];
        checkPhase(rec, stNeg, 4);
        const caught = report.failures.length;
        report.failures = saved;
        if (!neg || caught === 0) fail(`${rec.name}: negative control removing models.root set not caught`);
        else report.neg.push({ name: 'remove-models-root-set', caught });
      }
      await page.close();
      continue;
    }
    const end = Date.now() + 16000;
    while (Date.now() < end && seen.size < 5) {
      let p = null;
      try { p = await page.evaluate(`Number(document.querySelector('.viz')?.getAttribute('data-animation-phase'))`); } catch {}
      if (p !== null && p >= 0 && p <= 4 && !seen.has(p)) {
        const next = (p + 1) % 5;
        // screenshot the phase while it is active, then extract
        try { if (process.env.SHOTS && (view.name === 'en-desktop' || view.name === 'zh-390')) { const png = await page.screenshot(); const f = `${out}/${view.name}-p${p}.png`; writeFileSync(f, png); report.shots.push(f); } } catch {}
        const st = await page.evaluate(EXTRACT);
        if (st.phase === p && st.step === 0) {
          seen.set(p, st); report.states++;
          checkPhase(rec, st, p);
          await sleep(Math.max(0, 900));
          const st2 = await page.evaluate(EXTRACT);
          if (st2.phase === p) checkPhase(rec, st2, p);
        }
      }
      await sleep(80);
    }
    if (seen.size < 5) fail(`${rec.name}: only phases ${[...seen.keys()].sort().join(',')}`);
    report.rows.push({ name: rec.name, states: seen.size, minFont: rec.minFont, controlsBottom: rec.controlsBottom ?? null, docHeight: [...seen.values()].at(-1)?.docHeight, captionTop: [...seen.values()].at(-1)?.captionTop, canvasHeight: [...seen.values()].at(-1)?.canvasHeight });
    if (view.name === 'en-desktop') {
      for (let k = 0; k < 60; k++) {
        const p = await page.evaluate(`Number(document.querySelector('.viz')?.getAttribute('data-animation-phase'))`);
        if (p === 4) break;
        await sleep(100);
      }
      const removed = await page.evaluate(`(() => { const el = document.querySelector('.viz svg [data-root="set"]'); if (!el) return false; el.remove(); return true; })()`);
      const stNeg = await page.evaluate(EXTRACT);
      const saved = report.failures; report.failures = [];
      const savedChecks = report.checks; 
      checkPhase(rec, stNeg, 4);
      const caught = report.failures.length;
      report.checks = savedChecks; report.failures = saved;
      if (!removed || caught === 0) fail(`${rec.name}: negative control removing models.root set not caught`);
      else report.neg.push({ name: 'remove-models-root-set', caught });
    }
    await page.close();
  }
} finally {
  await browser.close();
}
writeFileSync(`${out}/report.json`, JSON.stringify({ ...report, failures: report.failures.slice(0, 80), failureCount: report.failures.length }, null, 2));
console.log(`${report.entries} entries, ${report.states} states, ${report.checks} checks, ${report.failures.length} failures`);
for (const r of report.rows) console.log(`  ${r.name}: states=${r.states} minFont=${r.minFont?.toFixed(3)} controlsBottom=${r.controlsBottom?.toFixed(2)} canvas=${r.canvasHeight?.toFixed(2)} captionTop=${r.captionTop?.toFixed(2)} doc=${r.docHeight}`);
for (const f of report.failures.slice(0, 50)) console.log('FAIL ' + f);
process.exit(report.failures.length ? 1 : 0);
