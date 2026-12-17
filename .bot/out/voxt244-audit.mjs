// Voxt-244 Step 1 (shared-model-library) audit: startup Gather, models.root write, skip/failure branches,
// phone vertical reading budget, reduced-motion final state and deep drawer.
// usage: BASE=http://localhost:4377/learning-sglang node .bot/out/voxt244-audit.mjs
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4377/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt244-audit';
if (!process.env.KEEP_OUT) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/shared-model-library/`;
const report = { base, checks: 0, states: 0, entries: 0, failures: [], neg: [], shots: [], rows: [], deep: [], reduced: [] };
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
  const verticalOverflow = texts.filter((t) => t.y < -0.5 || t.y + t.h > svg.viewBox.baseVal.height + 0.5).map((t) => t.t);
  const screenVerticalOverflow = texts.filter((t) => t.top < svgRect.top - 1 || t.bottom > svgRect.bottom + 1).map((t) => t.t);
  const cardContain = [];
  for (const r of rects.filter((r) => r.h >= 38 && r.w >= 100)) for (const t of texts) {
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
    texts, overlaps: overlaps.slice(0, 6), overflow, screenOverflow, verticalOverflow, screenVerticalOverflow, cardContain: cardContain.slice(0, 6),
    aria: svg.getAttribute('aria-label') || '',
    caption: norm(cap?.textContent ?? ''),
    captionClipped: !!(cap && capSpan && capSpan.getBoundingClientRect().height > cap.getBoundingClientRect().height + 1),
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    docHeight: document.documentElement.scrollHeight,
    canvasHeight: canvas ? canvas.getBoundingClientRect().height : 0,
    captionTop: cap ? cap.getBoundingClientRect().top : 0,
    captionBottom: cap ? cap.getBoundingClientRect().bottom : 0,
    controlsBottom: controls ? controls.getBoundingClientRect().bottom : 0,
    rootVisible: { unset: !!svg.querySelector('[data-root="unset"]'), set: !!svg.querySelector('[data-root="set"]') },
    parts: [...svg.querySelectorAll('[data-part]')].map((el) => el.getAttribute('data-part')),
    lines: svg.querySelectorAll('line').length,
    loops: texts.some((t) => t.t === 'loops' || t.t === '循环'),
  };
})()`;

const hydrated = (wantW, needLoop = true) => `(() => {
  const root = document.querySelector('.viz'); const svg = root?.querySelector('svg');
  const fill = document.querySelector('.lp-fill');
  const loopOk = ${needLoop} ? (!!fill && parseFloat(getComputedStyle(fill).animationDuration) > 0) : true;
  return !!root && !!svg && loopOk && root.getAttribute('data-animation-step') === '0' && Math.abs(svg.viewBox.baseVal.width - ${wantW}) < 0.5;
})()`;

async function waitHydrated(page, wantW, needLoop = true, timeout = 12000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try { if (await page.evaluate(hydrated(wantW, needLoop))) return true; } catch {}
    await sleep(100);
  }
  return false;
}

async function selectLang(page, lang) {
  if (lang !== 'zh') return;
  await sleep(300);
  await page.evaluate(`document.documentElement.dataset.lang = 'zh'; window.dispatchEvent(new CustomEvent('langchange', { detail: 'zh' }))`);
  await sleep(300);
}

const has = (texts, s) => texts.some((t) => t.t === s);
const contains = (texts, s) => texts.some((t) => t.t.includes(s));
const allText = (texts) => texts.map((t) => t.t).join('\n');

const EXPECT = {
  en: {
    title: 'ONE LIBRARY, MANY APPS',
    titlePhone: 'VOXT + SISTER · ONE LIBRARY',
    subtitle: '2.47 GB once; two 2.47 GB copies total 4.94 GB',
    famPhone: 'family.json · settings.json · claims/',
    open: 'open ActNow · read settings.json',
    openPhone: 'AT STARTUP · open ActNow, read settings.json',
    checks: 'unset ✓ · follows ✓ · format ok ✓',
    skip: 'skip: root set · newer family format',
    skip2: '· not following family',
    skipPhone: 'skip: root set · newer format · not following',
    gather: 'Gather: hard-link models',
    gatherPhone: 'Gather: link sister’s model, no copy',
    allPhoneLine: 'Gather ✓ Import + check → write root',
    gather2: 'sister claims Qwen3-ASR',
    blockDesk: 'fail: source has it, hub lacks · retry',
    blockPhone: 'block: source has it, hub lacks',
    absent: 'absent everywhere: write root anyway',
    all: 'Import + notBrought ✓ → write root',
    allPhone: 'all here ✓ → write models.root',
    unset: 'models.root: unset',
    set: 'models.root =',
    setPhone: 'models.root = SGLang Omni/models',
    both: 'apps that follow models.root → a8379a2',
    one: 'one 2.47 GB copy; two 2.47 GB copies total 4.94 GB',
    libPath: '~/Library/Application Support/SGLang Omni/models/',
    libPath1: '~/Library/Application Support/',
    libPath2: 'SGLang Omni/models/',
    modelName: 'Qwen3-ASR-1.7B-8bit',
    snap: 'snapshots/a8379a2/ · blobs/ · refs/main',
    gatherNote: 'Gather: same-disk models come over; other volumes skipped',
    gatherNote2: 'hard link = another name, not a copy · 0 B',
    hardPhone: 'other volumes skipped · no block · 0 B',
  },
  zh: {
    title: '一个模型库，几个应用',
    titlePhone: 'VOXT 和同系列 · 一个模型库',
    subtitle: '存一份 2.47 GB；两份各 2.47 GB，共 4.94 GB',
    famPhone: 'family.json · settings.json · claims/',
    open: '打开 ActNow · 读 settings.json',
    openPhone: '每次启动 · 打开 ActNow，读 settings.json',
    checks: '没设 ✓ · 跟随 ✓ · 格式支持 ✓',
    skip: '跳过：已设路径 · 家族格式更新',
    skip2: '· 不跟随家族',
    skipPhone: '跳过：已设路径 · 家族格式更新 · 不跟随',
    gather: 'Gather：硬链接模型',
    gatherPhone: 'Gather：链接同系列模型，不多一份',
    allPhoneLine: 'Gather ✓ 导入和检查 → 写 models.root',
    gather2: '同系列认领了 Qwen3-ASR',
    blockDesk: '挡住：来源有、hub 没有 · 重试',
    blockPhone: '挡住：来源有、hub 没有',
    absent: '哪里都没有：照样写 models.root',
    all: '导入和 notBrought ✓ → 写 root',
    allPhone: '全到了 ✓ → 写 models.root',
    unset: 'models.root：没设',
    set: 'models.root =',
    setPhone: 'models.root = SGLang Omni/models',
    both: '跟随 models.root 的应用 → a8379a2',
    one: '一份 2.47 GB；两份各 2.47 GB，共 4.94 GB',
    libPath: '~/Library/Application Support/SGLang Omni/models/',
    libPath1: '~/Library/Application Support/',
    libPath2: 'SGLang Omni/models/',
    modelName: 'Qwen3-ASR-1.7B-8bit',
    snap: 'snapshots/a8379a2/ · blobs/ · refs/main',
    gatherNote: 'Gather：同盘模型带过来；别的盘跳过，不挡写入',
    gatherNote2: '硬链接 = 另一个名字，不是第二份 · 0 字节',
    hardPhone: '别的盘跳过，不挡写入 · 0 字节',
  },
};

const OLD_WORDING = ['writable', 'read-only', '可写', '只读', 'two copies of 4.94', 'not 4.94', '不是两份 4.94', '不是 4.94', 'both point at', '两个都指向', 'all here', '全到了', 'all accepted same-disk', 'Only after all accepted same-disk', '所有被接受的同盘模型都', '被接受的同盘模型全部到齐', 'accepted same-disk ✓'];

function checkGeometry(rec, data) {
  ok(data.overlaps.length === 0, `${rec.name}@p${data.phase}: overlaps ${JSON.stringify(data.overlaps)}`);
  ok(data.overflow.length === 0, `${rec.name}@p${data.phase}: svg text overflow ${JSON.stringify(data.overflow)}`);
  ok(data.screenOverflow.length === 0, `${rec.name}@p${data.phase}: screen text overflow ${JSON.stringify(data.screenOverflow)}`);
  ok(data.verticalOverflow.length === 0, `${rec.name}@p${data.phase}: svg vertical text overflow ${JSON.stringify(data.verticalOverflow)}`);
  ok(data.screenVerticalOverflow.length === 0, `${rec.name}@p${data.phase}: screen vertical text overflow ${JSON.stringify(data.screenVerticalOverflow)}`);
  ok(data.cardContain.length === 0, `${rec.name}@p${data.phase}: text outside card ${JSON.stringify(data.cardContain)}`);
  ok(data.docOverflow <= 1, `${rec.name}@p${data.phase}: page overflow ${data.docOverflow}`);
  ok(!data.captionClipped, `${rec.name}@p${data.phase}: caption clipped`);
  const minFont = Math.min(...data.texts.map((t) => t.font).filter((n) => n > 0));
  ok(minFont >= 10, `${rec.name}@p${data.phase}: min visible font ${minFont}`);
  rec.minFont = rec.minFont === undefined ? minFont : Math.min(rec.minFont, minFont);
  if (rec.phone) {
    rec.maxControls = Math.max(rec.maxControls ?? 0, data.controlsBottom);
    rec.controlsBottom = rec.controlsBottom === undefined ? data.controlsBottom : Math.max(rec.controlsBottom, data.controlsBottom);
    rec.captionTop = rec.captionTop === undefined ? data.captionTop : Math.min(rec.captionTop, data.captionTop);
    rec.maxCaptionBottom = Math.max(rec.maxCaptionBottom ?? 0, data.captionBottom);
    ok(data.captionTop < 844, `${rec.name}@p${data.phase}: caption top ${data.captionTop} is not in the first 844 px`);
    ok(data.controlsBottom <= 844, `${rec.name}@p${data.phase}: controls bottom ${data.controlsBottom} > 844`);
  }
}

function checkPhase(rec, data, phase, reducedMode = false) {
  const L = EXPECT[rec.lang], phone = rec.phone, T = data.texts, text = allText(T);
  ok(data.step === 0, `${rec.name}@p${phase}: step ${data.step} != 0`);
  ok(data.finalPhase === 4, `${rec.name}@p${phase}: finalPhase ${data.finalPhase} != 4`);
  ok(data.counter.startsWith('01 /'), `${rec.name}@p${phase}: counter ${data.counter}`);
  ok(data.lang === rec.lang, `${rec.name}@p${phase}: lang ${data.lang}`);
  ok(data.aria.includes('Gather'), `${rec.name}@p${phase}: aria missing Gather`);
  ok(data.aria.length > 120, `${rec.name}@p${phase}: aria too short`);
  for (const w of OLD_WORDING) {
    ok(!text.includes(w), `${rec.name}@p${phase}: old wording ${JSON.stringify(w)} present`);
    ok(!data.aria.includes(w), `${rec.name}@p${phase}: old wording ${JSON.stringify(w)} in aria`);
  }
  ok(has(T, phone ? L.titlePhone : L.title), `${rec.name}@p${phase}: title presence`);
  ok(has(T, L.subtitle), `${rec.name}@p${phase}: subtitle presence`);
  ok(!phone || has(T, L.famPhone), `${rec.name}@p${phase}: phone family line presence`);
  ok(data.parts.includes('family'), `${rec.name}@p${phase}: family missing`);
  ok(data.parts.includes('library') === (phase >= 2), `${rec.name}@p${phase}: library presence`);
  ok(has(T, L.openPhone) === phone && has(T, L.open) === !phone, `${rec.name}@p${phase}: open line missing`);
  ok(data.rootVisible.unset === (phase < 3), `${rec.name}@p${phase}: unset state wrong`);
  ok(data.rootVisible.set === (phase >= 3), `${rec.name}@p${phase}: set state wrong`);
  ok(contains(T, L.unset) === (phase < 3), `${rec.name}@p${phase}: unset text presence`);
  ok(contains(T, phone ? L.setPhone : L.set) === (phase >= 3), `${rec.name}@p${phase}: set text presence`);
  ok(has(T, L.checks) === (phase >= 1), `${rec.name}@p${phase}: checks presence`);
  ok(contains(T, phone ? L.skipPhone : L.skip) === (phase >= 1), `${rec.name}@p${phase}: skip line presence`);
  if (!phone) ok(contains(T, L.skip2) === (phase >= 1), `${rec.name}@p${phase}: skip follow line presence`);
  if (phone) {
    ok(contains(T, phase === 2 ? L.gatherPhone : L.allPhoneLine) === (phase >= 2), `${rec.name}@p${phase}: gather/all-here phone line presence`);
  } else {
    ok(contains(T, L.gather) === (phase >= 2), `${rec.name}@p${phase}: gather presence`);
  }
  if (!phone) ok(contains(T, L.gather2) === (phase >= 2), `${rec.name}@p${phase}: gather detail presence`);
  ok(contains(T, phone ? L.blockPhone : L.blockDesk) === (phase >= 2), `${rec.name}@p${phase}: blocking counterexample line presence`);
  ok(contains(T, L.absent) === (phase >= 2), `${rec.name}@p${phase}: absent-source counterexample line presence`);
  if (!phone) ok(contains(T, L.all) === (phase >= 3), `${rec.name}@p${phase}: import/notBrought write line presence`);
  ok(contains(T, L.both) === (phase >= 4), `${rec.name}@p${phase}: follower line presence`);
  ok(has(T, L.one) === (!phone && phase >= 4), `${rec.name}@p${phase}: one-copy line presence`);
  ok(contains(T, L.modelName) === (phase >= 2), `${rec.name}@p${phase}: model name presence`);
  ok(contains(T, L.snap) === (phase >= 2), `${rec.name}@p${phase}: snapshot/blobs/refs presence`);
  ok(contains(T, 'models--<owner>--<name>/') === (phase >= 2), `${rec.name}@p${phase}: model dir presence`);
  if (phone) {
    ok(has(T, L.libPath1) === (phase >= 2), `${rec.name}@p${phase}: library path parent presence`);
    ok(has(T, L.libPath2) === (phase >= 2), `${rec.name}@p${phase}: library path leaf presence`);
    ok(contains(T, '2.47') && contains(T, '4.94'), `${rec.name}@p${phase}: 2.47/4.94 comparison missing`);
  } else {
    ok(contains(T, L.libPath) === (phase >= 2), `${rec.name}@p${phase}: library path presence`);
  }
  if (!phone && phase >= 2 && phase < 4) {
    ok(contains(T, L.gatherNote), `${rec.name}@p${phase}: gather note missing`);
    ok(has(T, L.gatherNote2), `${rec.name}@p${phase}: same-disk 0 B note missing`);
  }
  if (phone && (phase === 2 || phase === 3)) ok(has(T, L.hardPhone), `${rec.name}@p${phase}: phone hard-link note missing`);
  ok(data.lines === (!phone && phase >= 4 ? 2 : 0), `${rec.name}@p${phase}: arrows ${data.lines}`);
  ok(data.loops === !reducedMode, `${rec.name}@p${phase}: loops badge ${data.loops} != ${!reducedMode}`);
  checkGeometry(rec, data);
}

const VIEWS = [
  { name: 'en-desktop', lang: 'en', w: 1440, h: 900, mobile: false, phone: false },
  { name: 'zh-desktop', lang: 'zh', w: 1440, h: 900, mobile: false, phone: false },
  { name: 'en-390', lang: 'en', w: 390, h: 844, mobile: true, phone: true },
  { name: 'zh-390', lang: 'zh', w: 390, h: 844, mobile: true, phone: true },
  { name: 'en-360', lang: 'en', w: 360, h: 844, mobile: true, phone: true },
  { name: 'zh-360', lang: 'zh', w: 360, h: 844, mobile: true, phone: true },
  { name: 'en-430', lang: 'en', w: 430, h: 844, mobile: true, phone: true },
  { name: 'zh-430', lang: 'zh', w: 430, h: 844, mobile: true, phone: true },
];

const browser = await launch({ width: 1440, height: 900 });
try {
  for (const view of VIEWS) {
    const page = await browser.tab({ width: view.w, height: view.h, mobile: view.mobile });
    const rec = { ...view };
    await page.goto(`${chapter}?step=1`);
    if (!await waitHydrated(page, view.phone ? 300 : 720)) { fail(`${rec.name}: not hydrated step 1`); await page.close(); continue; }
    await selectLang(page, view.lang);
    if (view.lang === 'zh' && !(await page.evaluate(`[...document.querySelectorAll('.viz svg text')].some((el) => el.textContent.includes('模型库'))`))) fail(`${rec.name}: zh lang not applied`);
    report.entries++;
    const seen = new Map();
    const end = Date.now() + 16000;
    while (Date.now() < end && seen.size < 5) {
      let p = null;
      try { p = await page.evaluate(`Number(document.querySelector('.viz')?.getAttribute('data-animation-phase'))`); } catch {}
      if (p !== null && p >= 0 && p <= 4 && !seen.has(p)) {
        try { if (process.env.SHOTS && (view.name === 'en-desktop' || view.name === 'zh-390')) { const png = await page.screenshot(); const f = `${out}/${view.name}-p${p}.png`; writeFileSync(f, png); report.shots.push(f); } } catch {}
        const st = await page.evaluate(EXTRACT);
        if (st.phase === p && st.step === 0) {
          seen.set(p, st); report.states++;
          checkPhase(rec, st, p);
          await sleep(900);
          const st2 = await page.evaluate(EXTRACT);
          if (st2.phase === p) checkPhase(rec, st2, p);
        }
      }
      await sleep(80);
    }
    if (seen.size < 5) fail(`${rec.name}: only phases ${[...seen.keys()].sort().join(',')}`);
    report.rows.push({ name: rec.name, states: seen.size, minFont: rec.minFont, controlsBottom: rec.controlsBottom ?? null, captionTop: rec.captionTop ?? null, maxCaptionBottom: rec.maxCaptionBottom ?? null, docHeight: [...seen.values()].at(-1)?.docHeight, canvasHeight: [...seen.values()].at(-1)?.canvasHeight });
    for (let k = 0; k < 60; k++) {
      const p = await page.evaluate(`Number(document.querySelector('.viz')?.getAttribute('data-animation-phase'))`);
      if (p === 4) break;
      await sleep(100);
    }
    if (view.name === 'en-desktop') {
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
    if (view.name === 'en-390') {
      await page.evaluate(`document.querySelector('.controls').style.marginTop = '900px'`);
      const stNeg = await page.evaluate(EXTRACT);
      const saved = report.failures; report.failures = [];
      const savedChecks = report.checks;
      checkGeometry(rec, stNeg);
      const caught = report.failures.length;
      report.checks = savedChecks; report.failures = saved;
      if (caught === 0) fail(`${rec.name}: negative control pushing controls below 844 not caught`);
      else report.neg.push({ name: 'push-controls-below-844', caught });
    }
    if (view.name === 'zh-390') {
      const moved = await page.evaluate(`(() => { const t = document.querySelector('.viz svg text'); if (!t) return false; t.setAttribute('y', '-20'); return true; })()`);
      const stNeg = await page.evaluate(EXTRACT);
      const saved = report.failures; report.failures = [];
      const savedChecks = report.checks;
      checkGeometry(rec, stNeg);
      const got = [...report.failures];
      report.checks = savedChecks; report.failures = saved;
      const caught = got.filter((m) => m.includes('vertical text overflow')).length;
      if (!moved || caught === 0) fail(`${rec.name}: negative control moving title above viewBox not caught`);
      else report.neg.push({ name: 'push-title-above-viewbox', caught });
    }
    await page.close();
  }

  // Reduced-motion: direct URL, final phase, no loops badge, phone budget.
  const reducedViews = [
    ...['en', 'zh'].map((lang) => ({ name: `reduced-${lang}-desktop`, lang, w: 1440, h: 900, mobile: false, phone: false })),
    ...['en', 'zh'].flatMap((lang) => [360, 390, 430].map((w) => ({ name: `reduced-${lang}-${w}`, lang, w, h: 844, mobile: true, phone: true }))),
  ];
  for (const view of reducedViews) {
    const page = await browser.tab({ width: view.w, height: view.h, mobile: view.mobile, reducedMotion: true });
    const rec = { ...view };
    await page.goto(`${chapter}?step=1`);
    if (!await waitHydrated(page, view.phone ? 300 : 720, false)) { fail(`${rec.name}: not hydrated`); await page.close(); continue; }
    await selectLang(page, view.lang);
    let st = null;
    for (let k = 0; k < 40; k++) {
      st = await page.evaluate(EXTRACT);
      if (st.phase === 4) break;
      await sleep(100);
    }
    if (st.phase !== 4) fail(`${rec.name}: reduced motion phase ${st.phase} != 4`);
    else {
      report.states++;
      checkPhase(rec, st, 4, true);
      report.reduced.push({ name: rec.name, phase: st.phase, minFont: rec.minFont, controlsBottom: rec.controlsBottom ?? null, captionTop: rec.captionTop ?? null });
    }
    await page.close();
  }

  // Deep drawer for Step 1 in en/zh desktop and phone widths.
  const deepViews = [
    { name: 'deep-en-desktop', lang: 'en', w: 1440, h: 900, mobile: false },
    { name: 'deep-zh-desktop', lang: 'zh', w: 1440, h: 900, mobile: false },
    ...['en', 'zh'].flatMap((lang) => [360, 390, 430].map((w) => ({ name: `deep-${lang}-${w}`, lang, w, h: 844, mobile: true }))),
  ];
  for (const view of deepViews) {
    const page = await browser.tab({ width: view.w, height: view.h, mobile: view.mobile });
    await page.goto(`${chapter}?step=1`);
    if (!await waitHydrated(page, view.mobile ? 300 : 720)) { fail(`${view.name}: not hydrated`); await page.close(); continue; }
    await selectLang(page, view.lang);
    await sleep(250);
    await page.evaluate(`document.querySelector('button.deep')?.click()`);
    await sleep(500);
    const d = await page.evaluate(`(() => {
      const btn = document.querySelector('button.deep'); const panel = document.getElementById('deep-panel'); const body = document.querySelector('.deep-body');
      const bodyRect = body?.getBoundingClientRect();
      const tables = [...document.querySelectorAll('.deep-body table')].map((t) => { const tr = t.getBoundingClientRect(); return { sw: t.scrollWidth, cw: t.clientWidth, leftOver: bodyRect ? Math.max(0, bodyRect.left - tr.left) : 0, rightOver: bodyRect ? Math.max(0, tr.right - bodyRect.right) : 0 }; });
      return {
        expanded: btn?.getAttribute('aria-expanded'), open: panel?.open, focusInside: panel?.contains(document.activeElement),
        docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        bodyOverflow: body ? body.scrollWidth - body.clientWidth : -1,
        tableOverflow: Math.max(0, ...[...document.querySelectorAll('.deep-body table')].map((t) => t.scrollWidth - t.clientWidth)),
        tables, text: body?.innerText ?? '',
      };
    })()`);
    ok(d.expanded === 'true', `${view.name}: aria-expanded ${d.expanded}`);
    ok(d.open === true, `${view.name}: dialog not open`);
    ok(d.focusInside === true, `${view.name}: focus not inside panel`);
    ok(d.docOverflow <= 1, `${view.name}: document overflow ${d.docOverflow}`);
    ok(d.bodyOverflow <= 1, `${view.name}: deep body overflow ${d.bodyOverflow}`);
    ok(d.tableOverflow <= 1, `${view.name}: deep table overflow ${d.tableOverflow}`);
    for (const [i, t] of d.tables.entries()) ok(t.sw <= t.cw + 1 && t.leftOver <= 1 && t.rightOver <= 1, `${view.name}: table[${i}] outside body`);
    const deepBits = ['Step 1', 'Gather', 'models.root', 'ReadOnly', 'Import', 'notBrought', 'ImportAbsent', view.lang === 'zh' ? '更新' : 'newer', view.lang === 'zh' ? '手机上' : 'On the phone', view.lang === 'zh' ? '别的盘' : 'Other-volume', view.lang === 'zh' ? '跟随 models.root' : 'apps that follow', view.lang === 'zh' ? '两份各 2.47 GB，共 4.94 GB' : 'two 2.47 GB copies', view.lang === 'zh' ? '所有来源库都没有' : 'absent from every source'];
    for (const s of deepBits) ok(d.text.includes(s), `${view.name}: deep missing ${JSON.stringify(s)}`);
    for (const w of OLD_WORDING) ok(!d.text.includes(w), `${view.name}: deep still has old wording ${JSON.stringify(w)}`);
    await page.press('Escape');
    await sleep(250);
    const after = await page.evaluate(`({ expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: document.getElementById('deep-panel')?.open, focusBack: document.activeElement?.classList.contains('deep') })`);
    ok(after.expanded === 'false' && after.open === false && after.focusBack === true, `${view.name}: close state ${JSON.stringify(after)}`);
    report.deep.push({ name: view.name, expanded: d.expanded, open: d.open, focusInside: d.focusInside, docOverflow: d.docOverflow, bodyOverflow: d.bodyOverflow, tables: d.tables });
    await page.close();
  }
} finally {
  await browser.close();
}

writeFileSync(`${out}/report.json`, JSON.stringify({ ...report, failures: report.failures.slice(0, 120), failureCount: report.failures.length }, null, 2));
console.log(`${report.entries} entries, ${report.states} states, ${report.checks} checks, ${report.failures.length} failures, ${report.reduced.length} reduced, ${report.deep.length} deep`);
for (const r of report.rows) console.log(`  ${r.name}: states=${r.states} minFont=${r.minFont?.toFixed(3)} captionTop=${r.captionTop?.toFixed(2)} controlsBottom=${r.controlsBottom?.toFixed(2)} canvas=${r.canvasHeight?.toFixed(2)} doc=${r.docHeight}`);
for (const f of report.failures.slice(0, 60)) console.log('FAIL ' + f);
process.exit(report.failures.length ? 1 : 0);
