// Voxt-244 Step 1 + new Step 3 (shared-model-library) audit:
// startup Gather run, labelled Gather outcomes (A-E), phone budgets, reduced motion, deep drawer.
// usage: BASE=http://localhost:4377/learning-sglang node .bot/out/voxt244-audit.mjs
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4377/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt244-audit';
if (!process.env.KEEP_OUT) rmSync(out, { recursive: true, force: true });
mkdirSync(out, { recursive: true });
const chapter = `${base}/voxt/ch/shared-model-library/`;
const report = { base, checks: 0, states: 0, entries: 0, failures: [], neg: [], shots: [], rows: [], scenarios: [], deep: [], reduced: [] };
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
  const scenarios = [...svg.querySelectorAll('[data-scenario]')].map((g) => ({
    id: g.getAttribute('data-scenario'), outcome: g.getAttribute('data-outcome'),
    texts: [...g.querySelectorAll('text')].filter(visible).map((el) => norm(el.textContent)).filter(Boolean),
  }));
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    counter: norm(document.querySelector('.counter')?.textContent ?? ''),
    lang: document.documentElement.dataset.lang || 'en',
    W: svg.viewBox.baseVal.width, H: svg.viewBox.baseVal.height,
    texts, scenarios, overlaps: overlaps.slice(0, 6), overflow, screenOverflow, verticalOverflow, screenVerticalOverflow, cardContain: cardContain.slice(0, 6),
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

const hydrated = (stepIdx, wantW, needLoop = true) => `(() => {
  const root = document.querySelector('.viz'); const svg = root?.querySelector('svg');
  const fill = document.querySelector('.lp-fill');
  const loopOk = ${needLoop} ? (!!fill && parseFloat(getComputedStyle(fill).animationDuration) > 0) : true;
  return !!root && !!svg && loopOk && root.getAttribute('data-animation-step') === '${stepIdx}' && Math.abs(svg.viewBox.baseVal.width - ${wantW}) < 0.5;
})()`;

async function waitHydrated(page, stepIdx, wantW, needLoop = true, timeout = 14000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    try { if (await page.evaluate(hydrated(stepIdx, wantW, needLoop))) return true; } catch {}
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

const OLD_WORDING = [
  'writable', 'read-only', '可写', '只读', 'two copies of 4.94', 'not 4.94', '不是两份 4.94', '不是 4.94',
  'both point at', '两个都指向', 'all here', '全到了', 'all accepted same-disk', 'Only after all accepted same-disk',
  '所有被接受的同盘模型都', '被接受的同盘模型全部到齐', 'accepted same-disk ✓',
];
const STEP1_FORBIDDEN = [
  'Import', 'notBrought', 'ImportAbsent', 'NO write', '不写', 'absent everywhere', 'block:', 'fail:',
];

const EXPECT = {
  en: {
    title: 'TWO APPS, TWO FOLDERS',
    titlePhone: 'TWO APPS, TWO FOLDERS',
    subtitle: '2.47 GB once; two 2.47 GB copies total 4.94 GB',
    subtitlePhone: 'voxt + sister · 2.47 GB once (two = 4.94 GB)',
    step3Title: 'WHEN GATHER WRITES models.root',
    step3Subtitle: 'five inputs · different ends',
    step3Caption: 'Gather writes models.root after its checks pass. Five inputs end differently: one blocks the write, four still write it.',
    openBits: ['ActNow/', 'settings.json'],
    readOp: 'read settings.json',
    unsetText: 'models.root: not set',
    checkBits: ['uses shared setting', 'format OK'],
    skipText: 'skip:',
    gatherText: 'Gather =',
    hardText: 'hard link =',
    writeRoot: 'all came over ✓ → write root',
    appsUse: 'using this setting',
    legendBits: ['blue = WRITE models.root', 'red = NO write'],
    deepHard: 'hard link',
    deepNotDrawn: 'are not drawn',
  },
  zh: {
    title: '两个应用，两个文件夹',
    titlePhone: '两个应用，两个文件夹',
    subtitle: '存一份 2.47 GB；两份各 2.47 GB，共 4.94 GB',
    subtitlePhone: 'voxt + sister · 一份 2.47 GB；两份 4.94 GB',
    step3Title: 'Gather 什么时候写 models.root',
    step3Subtitle: '五种输入 · 不同结局',
    step3Caption: '检查通过后 Gather 才写 models.root。五种输入结局不同：一种不写，四种照写。',
    openBits: ['ActNow/', 'settings.json'],
    readOp: '读 settings.json',
    unsetText: 'models.root：没设',
    checkBits: ['用共享设置', '格式支持'],
    skipText: '跳过：',
    gatherText: 'Gather =',
    hardText: '硬链接 =',
    writeRoot: '全过来了 ✓ → 写 root',
    appsUse: '这个共享设置',
    legendBits: ['蓝 = 写 models.root', '红 = 不写'],
    deepHard: '硬链接',
    deepNotDrawn: '没有画',
  },
};
const SCENARIO_WANT = { A: 'write', B: 'write', C: 'no-write', D: 'write', E: 'write' };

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
    rec.controlsBottom = rec.controlsBottom === undefined ? data.controlsBottom : Math.max(rec.controlsBottom, data.controlsBottom);
    rec.captionTop = rec.captionTop === undefined ? data.captionTop : Math.min(rec.captionTop, data.captionTop);
    ok(data.captionTop < 844, `${rec.name}@p${data.phase}: caption top ${data.captionTop} is not in the first 844 px`);
    ok(data.controlsBottom <= 844, `${rec.name}@p${data.phase}: controls bottom ${data.controlsBottom} > 844`);
  }
}

function checkStep1(rec, data, phase, reducedMode = false) {
  const L = EXPECT[rec.lang], phone = rec.phone, T = data.texts, text = allText(T);
  ok(data.step === 0, `${rec.name}@p${phase}: step ${data.step} != 0`);
  ok(data.finalPhase === 4, `${rec.name}@p${phase}: finalPhase ${data.finalPhase} != 4`);
  ok(data.counter.startsWith('01 /'), `${rec.name}@p${phase}: counter ${data.counter}`);
  ok(data.lang === rec.lang, `${rec.name}@p${phase}: lang ${data.lang}`);
  ok(data.aria.includes('Gather') && (data.aria.includes('hard link') || data.aria.includes('hard-linked') || data.aria.includes('硬链接')), `${rec.name}@p${phase}: aria missing Gather/hard link`);
  for (const w of OLD_WORDING) {
    ok(!text.includes(w), `${rec.name}@p${phase}: old wording ${JSON.stringify(w)} present`);
    ok(!data.aria.includes(w), `${rec.name}@p${phase}: old wording ${JSON.stringify(w)} in aria`);
  }
  for (const w of STEP1_FORBIDDEN) ok(!text.includes(w), `${rec.name}@p${phase}: forbidden Step-1 term ${JSON.stringify(w)} present`);
  ok(has(T, phone ? L.titlePhone : L.title), `${rec.name}@p${phase}: title presence`);
  ok(has(T, phone ? L.subtitlePhone : L.subtitle), `${rec.name}@p${phase}: subtitle presence`);
  ok(data.parts.includes('family'), `${rec.name}@p${phase}: family missing`);
  ok(data.parts.includes('library'), `${rec.name}@p${phase}: library missing`);
  for (const s of L.openBits) ok(contains(T, s), `${rec.name}@p${phase}: open/shared folder line missing ${JSON.stringify(s)}`);
  ok(contains(T, L.readOp), `${rec.name}@p${phase}: read line missing ${JSON.stringify(L.readOp)}`);
  ok(data.rootVisible.unset === (phase < 3), `${rec.name}@p${phase}: unset state wrong`);
  ok(data.rootVisible.set === (phase >= 3), `${rec.name}@p${phase}: set state wrong`);
  ok(contains(T, L.unsetText) === (phase < 3), `${rec.name}@p${phase}: unset text presence`);
  if (phase >= 3) ok(phone ? has(T, 'models.root = SGLang Omni/models') : contains(T, 'models.root = ~/Library/Application Support/SGLang Omni/models'), `${rec.name}@p${phase}: set text presence`);
  for (const s of L.checkBits) ok(contains(T, s) === (phase >= 1), `${rec.name}@p${phase}: check presence ${JSON.stringify(s)}`);
  ok(contains(T, L.skipText) === (phase >= 1), `${rec.name}@p${phase}: skip line presence`);
  ok(contains(T, L.gatherText) === (phase >= 2), `${rec.name}@p${phase}: Gather definition presence`);
  ok(contains(T, L.hardText) === (phase >= 2), `${rec.name}@p${phase}: hard-link definition presence`);
  ok(contains(T, L.writeRoot) === (phase >= 3), `${rec.name}@p${phase}: write root line presence`);
  ok(contains(T, L.appsUse) === (phase >= 4), `${rec.name}@p${phase}: using-setting line presence`);
  ok(contains(T, '2.47 GB') && contains(T, '4.94 GB'), `${rec.name}@p${phase}: 2.47/4.94 comparison missing`);
  ok(contains(T, 'SGLang Omni/models'), `${rec.name}@p${phase}: model folder path presence`);
  if (phase === 4) ok(contains(T, L.hardText), `${rec.name}@p${phase}: hard-link explanation did not survive to final state`);
  ok(data.lines === 0, `${rec.name}@p${phase}: arrows ${data.lines}`);
  ok(data.loops === !reducedMode, `${rec.name}@p${phase}: loops badge ${data.loops} != ${!reducedMode}`);
  checkGeometry(rec, data);
}

function checkStep3(rec, data, phase, reducedMode = false) {
  const L = EXPECT[rec.lang], phone = rec.phone, T = data.texts, text = allText(T);
  ok(data.step === 2, `${rec.name}@p${phase}: step ${data.step} != 2`);
  ok(data.finalPhase === 5, `${rec.name}@p${phase}: finalPhase ${data.finalPhase} != 5`);
  ok(data.counter.startsWith('03 /'), `${rec.name}@p${phase}: counter ${data.counter}`);
  ok(data.lang === rec.lang, `${rec.name}@p${phase}: lang ${data.lang}`);
  ok(data.aria.includes('Gather'), `${rec.name}@p${phase}: aria missing Gather`);
  for (const w of OLD_WORDING) {
    ok(!text.includes(w), `${rec.name}@p${phase}: old wording ${JSON.stringify(w)} present`);
    ok(!data.aria.includes(w), `${rec.name}@p${phase}: old wording ${JSON.stringify(w)} in aria`);
  }
  ok(has(T, L.step3Title), `${rec.name}@p${phase}: title presence`);
  ok(has(T, L.step3Subtitle), `${rec.name}@p${phase}: subtitle presence`);
  ok(data.caption === L.step3Caption, `${rec.name}@p${phase}: caption ${JSON.stringify(data.caption)}`);
  ok(data.scenarios.length === 5, `${rec.name}@p${phase}: scenario count ${data.scenarios.length}`);
  for (let i = 0; i < 5; i++) {
    const id = ['A', 'B', 'C', 'D', 'E'][i];
    const sc = data.scenarios.find((s) => s.id === id);
    if (!sc) { fail(`${rec.name}@p${phase}: scenario ${id} missing`); continue; }
    const reveal = phase >= i + 1;
    ok(sc.outcome === SCENARIO_WANT[id], `${rec.name}@p${phase}: scenario ${id} data-outcome ${sc.outcome}`);
    const wantLen = phone ? (reveal ? 2 : 1) : (reveal ? 3 : 2);
    ok(sc.texts.length === wantLen, `${rec.name}@p${phase}: scenario ${id} texts ${JSON.stringify(sc.texts)}`);
    if (reveal) {
      const out = sc.texts[sc.texts.length - 1] || '';
      if (id === 'C') {
        ok(out.includes('NO write') || out.includes('不写'), `${rec.name}@p${phase}: blocked outcome missing NO write: ${out}`);
        ok(!/\bWRITE\b/.test(out) && !out.includes('models.root'), `${rec.name}@p${phase}: blocked outcome claims a write: ${out}`);
      } else {
        ok(out.includes('WRITE') || out.includes('写'), `${rec.name}@p${phase}: write outcome missing WRITE: ${out}`);
        ok(!out.includes('NO write') && !out.includes('不写'), `${rec.name}@p${phase}: write outcome says NO write: ${out}`);
      }
    }
  }
  for (const s of L.legendBits) ok(contains(T, s), `${rec.name}@p${phase}: legend missing ${JSON.stringify(s)}`);
  ok(data.loops === !reducedMode, `${rec.name}@p${phase}: loops badge ${data.loops} != ${!reducedMode}`);
  checkGeometry(rec, data);
  if (phase === 5) report.scenarios.push({ name: rec.name, outcomes: data.scenarios.map((s) => ({ id: s.id, outcome: s.outcome, texts: s.texts })) });
}

const normalViews = [
  { name: 'en-desktop', lang: 'en', w: 1440, h: 900, mobile: false, phone: false },
  { name: 'zh-desktop', lang: 'zh', w: 1440, h: 900, mobile: false, phone: false },
  { name: 'en-390', lang: 'en', w: 390, h: 844, mobile: true, phone: true },
  { name: 'zh-390', lang: 'zh', w: 390, h: 844, mobile: true, phone: true },
  { name: 'en-360', lang: 'en', w: 360, h: 844, mobile: true, phone: true },
  { name: 'zh-360', lang: 'zh', w: 360, h: 844, mobile: true, phone: true },
  { name: 'en-430', lang: 'en', w: 430, h: 844, mobile: true, phone: true },
  { name: 'zh-430', lang: 'zh', w: 430, h: 844, mobile: true, phone: true },
];

async function sampleStep(page, rec, stepIdx, finalPhase, checkFn, outShots = false) {
  const seen = new Map();
  const end = Date.now() + 18000;
  while (Date.now() < end && seen.size < finalPhase + 1) {
    let p = null;
    try { p = await page.evaluate(`Number(document.querySelector('.viz')?.getAttribute('data-animation-phase'))`); } catch {}
    if (p !== null && p >= 0 && p <= finalPhase && !seen.has(p)) {
      if (outShots && (rec.name === 'en-desktop' || rec.name === 'zh-390')) {
        try { const png = await page.screenshot(); const f = `${out}/${rec.name}-s${stepIdx + 1}-p${p}.png`; writeFileSync(f, png); report.shots.push(f); } catch {}
      }
      const st = await page.evaluate(EXTRACT);
      if (st.phase === p && st.step === stepIdx) {
        seen.set(p, st); report.states++;
        checkFn(rec, st, p);
        await sleep(850);
        const st2 = await page.evaluate(EXTRACT);
        if (st2.phase === p && st2.step === stepIdx) checkFn(rec, st2, p);
      }
    }
    await sleep(80);
  }
  if (seen.size < finalPhase + 1) fail(`${rec.name} step ${stepIdx + 1}: only phases ${[...seen.keys()].sort().join(',')}`);
  return seen;
}

const browser = await launch({ width: 1440, height: 900 });
try {
  for (const view of normalViews) {
    // Step 1
    let page = await browser.tab({ width: view.w, height: view.h, mobile: view.mobile });
    let rec = { ...view, name: view.name, step: 1 };
    await page.goto(`${chapter}?step=1`);
    if (!await waitHydrated(page, 0, view.phone ? 300 : 720)) { fail(`${rec.name} step1: not hydrated`); await page.close(); }
    else {
      await selectLang(page, view.lang);
      report.entries++;
      const seen = await sampleStep(page, rec, 0, 4, checkStep1, true);
      report.rows.push({ name: rec.name, step: 1, states: seen.size, minFont: rec.minFont, controlsBottom: rec.controlsBottom ?? null, captionTop: rec.captionTop ?? null, canvasHeight: [...seen.values()].at(-1)?.canvasHeight });
      for (let k = 0; k < 60; k++) { const p = await page.evaluate(`Number(document.querySelector('.viz')?.getAttribute('data-animation-phase'))`); if (p === 4) break; await sleep(100); }
      if (view.name === 'en-desktop') {
        const removed = await page.evaluate(`(() => { const el = document.querySelector('.viz svg [data-root="set"]'); if (!el) return false; el.remove(); return true; })()`);
        const stNeg = await page.evaluate(EXTRACT);
        const saved = report.failures; report.failures = []; const savedChecks = report.checks;
        checkStep1(rec, stNeg, 4);
        const caught = report.failures.length; report.checks = savedChecks; report.failures = saved;
        if (!removed || caught === 0) fail(`${rec.name}: negative control removing models.root set not caught`); else report.neg.push({ name: 'remove-models-root-set', caught });
      }
      if (view.name === 'en-390') {
        await page.evaluate(`document.querySelector('.controls').style.marginTop = '900px'`);
        const stNeg = await page.evaluate(EXTRACT);
        const saved = report.failures; report.failures = []; const savedChecks = report.checks;
        checkGeometry(rec, stNeg);
        const caught = report.failures.length; report.checks = savedChecks; report.failures = saved;
        if (caught === 0) fail(`${rec.name}: negative control pushing controls below 844 not caught`); else report.neg.push({ name: 'push-controls-below-844', caught });
      }
      if (view.name === 'zh-390') {
        const moved = await page.evaluate(`(() => { const t = document.querySelector('.viz svg text'); if (!t) return false; t.setAttribute('y', '-20'); return true; })()`);
        const stNeg = await page.evaluate(EXTRACT);
        const saved = report.failures; report.failures = []; const savedChecks = report.checks;
        checkGeometry(rec, stNeg);
        const got = [...report.failures]; report.checks = savedChecks; report.failures = saved;
        const caught = got.filter((m) => m.includes('vertical text overflow')).length;
        if (!moved || caught === 0) fail(`${rec.name}: negative control moving title above viewBox not caught`); else report.neg.push({ name: 'push-title-above-viewbox', caught });
      }
    }
    await page.close();

    // Step 3
    page = await browser.tab({ width: view.w, height: view.h, mobile: view.mobile });
    rec = { ...view, name: view.name, step: 3 };
    await page.goto(`${chapter}?step=3`);
    if (!await waitHydrated(page, 2, view.phone ? 300 : 720)) { fail(`${rec.name} step3: not hydrated`); await page.close(); continue; }
    await selectLang(page, view.lang);
    report.entries++;
    const seen3 = await sampleStep(page, rec, 2, 5, checkStep3, false);
    report.rows.push({ name: rec.name, step: 3, states: seen3.size, minFont: rec.minFont, controlsBottom: rec.controlsBottom ?? null, captionTop: rec.captionTop ?? null, canvasHeight: [...seen3.values()].at(-1)?.canvasHeight });
    await page.close();
  }

  // Reduced motion: Step 1 and Step 3 direct final states.
  for (const view of normalViews) {
    for (const stepIdx of [0, 2]) {
      const page = await browser.tab({ width: view.w, height: view.h, mobile: view.mobile, reducedMotion: true });
      const rec = { ...view, name: `reduced-${view.name}-s${stepIdx + 1}` };
      await page.goto(`${chapter}?step=${stepIdx + 1}`);
      if (!await waitHydrated(page, stepIdx, view.phone ? 300 : 720, false)) { fail(`${rec.name}: not hydrated`); await page.close(); continue; }
      await selectLang(page, view.lang);
      let st = null;
      for (let k = 0; k < 40; k++) { st = await page.evaluate(EXTRACT); if (st.phase === (stepIdx === 0 ? 4 : 5)) break; await sleep(100); }
      const final = stepIdx === 0 ? 4 : 5;
      if (st.phase !== final) fail(`${rec.name}: reduced motion phase ${st.phase} != ${final}`);
      else {
        report.states++;
        if (stepIdx === 0) checkStep1(rec, st, 4, true); else checkStep3(rec, st, 5, true);
        report.reduced.push({ name: rec.name, phase: st.phase, minFont: rec.minFont, controlsBottom: rec.controlsBottom ?? null, captionTop: rec.captionTop ?? null });
      }
      await page.close();
    }
  }

  // Deep drawer: Step 1 direct + Step 3 via previous-step ArrowRight, en/zh desktop + 360/390/430.
  const deepViews = [
    ...normalViews.map((v) => ({ ...v, name: `deep-s1-${v.name}`, stepIdx: 0 })),
    ...normalViews.filter((v) => v.w === 1440 || v.w === 390).map((v) => ({ ...v, name: `deep-s3-prev-${v.name}`, stepIdx: 2 })),
  ];
  for (const view of deepViews) {
    const page = await browser.tab({ width: view.w, height: view.h, mobile: view.mobile });
    if (view.stepIdx === 0) await page.goto(`${chapter}?step=1`);
    else { await page.goto(`${chapter}?step=2`); if (!await waitHydrated(page, 1, view.phone ? 300 : 720)) { fail(`${view.name}: step2 not hydrated`); await page.close(); continue; } await selectLang(page, view.lang); await sleep(300); await page.press('ArrowRight'); }
    if (!await waitHydrated(page, view.stepIdx, view.phone ? 300 : 720)) { fail(`${view.name}: not hydrated`); await page.close(); continue; }
    await selectLang(page, view.lang);
    await sleep(250);
    await page.evaluate(`document.querySelector('button.deep')?.click()`);
    await sleep(500);
    const d = await page.evaluate(`(() => {
      const btn = document.querySelector('button.deep'); const panel = document.getElementById('deep-panel'); const body = document.querySelector('.deep-body');
      const bodyRect = body?.getBoundingClientRect(); const pr = panel?.getBoundingClientRect();
      const svg = document.querySelector('.viz svg');
      const font = svg ? Math.min(...[...svg.querySelectorAll('text')].filter((el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0.5 && r.height > 0.5 && cs.display !== 'none' && cs.visibility !== 'hidden' && parseFloat(cs.opacity) > 0.05; }).map((el) => { const m = el.getScreenCTM(); return parseFloat(getComputedStyle(el).fontSize) * Math.hypot(m.b, m.d); })) : -1;
      const cap = document.querySelector('.caption'); const capSpan = cap?.querySelector('span');
      const outside = document.querySelector('.controls .seg');
      outside?.focus();
      const focusAfterOutside = panel?.contains(document.activeElement);
      const items = panel ? [...panel.querySelectorAll('button:not(:disabled), a[href], [tabindex="0"]')] : [];
      const first = items[0], last = items[items.length - 1];
      let afterShift = false, afterTab = false;
      if (first && last && first !== last) {
        first.focus(); panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }));
        afterShift = document.activeElement === last && panel.contains(document.activeElement);
        last.focus(); panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }));
        afterTab = document.activeElement === first && panel.contains(document.activeElement);
      }
      const tables = [...document.querySelectorAll('.deep-body table')].map((t) => { const tr = t.getBoundingClientRect(); return { sw: t.scrollWidth, cw: t.clientWidth, leftOver: bodyRect ? Math.max(0, bodyRect.left - tr.left) : 0, rightOver: bodyRect ? Math.max(0, tr.right - bodyRect.right) : 0 }; });
      return {
        expanded: btn?.getAttribute('aria-expanded'), open: panel?.open, focusInside: panel?.contains(document.activeElement),
        matchesModal: !!panel?.matches(':modal'), focusAfterOutside, tab: { count: items.length, afterShift, afterTab },
        docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        bodyOverflow: body ? body.scrollWidth - body.clientWidth : -1,
        tableOverflow: Math.max(0, ...[...document.querySelectorAll('.deep-body table')].map((t) => t.scrollWidth - t.clientWidth)),
        tables, text: body?.innerText ?? '', panelRect: pr ? { w: pr.width, h: pr.height, top: pr.top, bottom: pr.bottom } : null,
        viewport: { w: innerWidth, h: innerHeight }, stageMinFont: font, captionClipped: !!(cap && capSpan && capSpan.getBoundingClientRect().height > cap.getBoundingClientRect().height + 1),
      };
    })()`);
    ok(d.expanded === 'true', `${view.name}: aria-expanded ${d.expanded}`);
    ok(d.open === true, `${view.name}: dialog not open`);
    ok(d.focusInside === true, `${view.name}: focus not inside panel`);
    ok(d.matchesModal === true, `${view.name}: dialog is not modal`);
    ok(d.focusAfterOutside === true, `${view.name}: background focus escaped the modal`);
    ok(d.tab.count >= 2 && d.tab.afterShift && d.tab.afterTab, `${view.name}: Tab containment ${JSON.stringify(d.tab)}`);
    ok(d.docOverflow <= 1, `${view.name}: document overflow ${d.docOverflow}`);
    ok(d.bodyOverflow <= 1, `${view.name}: deep body overflow ${d.bodyOverflow}`);
    ok(d.tableOverflow <= 1, `${view.name}: deep table overflow ${d.tableOverflow}`);
    for (const [i, t] of d.tables.entries()) ok(t.sw <= t.cw + 1 && t.leftOver <= 1 && t.rightOver <= 1, `${view.name}: table[${i}] outside body`);
    ok(d.stageMinFont >= 10, `${view.name}: stage min font with drawer open ${d.stageMinFont}`);
    ok(!d.captionClipped, `${view.name}: caption clipped with drawer open`);
    ok(d.panelRect && d.panelRect.w > 0 && d.panelRect.w <= d.viewport.w + 1 && d.panelRect.h > 0 && d.panelRect.h <= d.viewport.h + 1, `${view.name}: panel rect ${JSON.stringify(d.panelRect)} viewport ${JSON.stringify(d.viewport)}`);
    const DL = EXPECT[view.lang];
    const deepBits = view.stepIdx === 0
      ? ['Step 1', 'Gather', 'models.root', 'ReadOnly', DL.deepHard, DL.deepNotDrawn]
      : ['Step 3', 'Gather', 'models.root', 'Import', 'notBrought', 'ImportAbsent', 'len(want) > 0', 'C ·', view.lang === 'zh' ? '不写' : 'NO write'];
    for (const s of deepBits) ok(d.text.includes(s), `${view.name}: deep missing ${JSON.stringify(s)}`);
    for (const w of OLD_WORDING) ok(!d.text.includes(w), `${view.name}: deep still has old wording ${JSON.stringify(w)}`);
    await page.press('Escape');
    await sleep(250);
    const after = await page.evaluate(`({ expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), open: document.getElementById('deep-panel')?.open, focusBack: document.activeElement?.classList.contains('deep') })`);
    ok(after.expanded === 'false' && after.open === false && after.focusBack === true, `${view.name}: close state ${JSON.stringify(after)}`);
    report.deep.push({ name: view.name, step: view.stepIdx + 1, entry: view.stepIdx === 0 ? 'direct' : 'previous', expanded: d.expanded, open: d.open, focusInside: d.focusInside, matchesModal: d.matchesModal, tab: d.tab, docOverflow: d.docOverflow, bodyOverflow: d.bodyOverflow, panelRect: d.panelRect, viewport: d.viewport, stageMinFont: d.stageMinFont });
    await page.close();
  }
} finally {
  await browser.close();
}

writeFileSync(`${out}/report.json`, JSON.stringify({ ...report, failures: report.failures.slice(0, 160), failureCount: report.failures.length }, null, 2));
console.log(`${report.entries} entries, ${report.states} states, ${report.checks} checks, ${report.failures.length} failures, ${report.reduced.length} reduced, ${report.deep.length} deep, ${report.scenarios.length} scenario rows`);
for (const r of report.rows) console.log(`  ${r.name} s${r.step}: states=${r.states} minFont=${r.minFont?.toFixed(3)} captionTop=${r.captionTop?.toFixed(2)} controlsBottom=${r.controlsBottom?.toFixed(2)} canvas=${r.canvasHeight?.toFixed(2)}`);
for (const f of report.failures.slice(0, 80)) console.log('FAIL ' + f);
process.exit(report.failures.length ? 1 : 0);
