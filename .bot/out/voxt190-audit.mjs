// Voxt Ch.16 Steps 2 and 3 audit (Voxt-190):
// checks the fixture record (SplitPCM input -> check -> result) and the clip
// record (dict-1 with / without dictionary) across phases, languages,
// desktop and phone widths, and both entries (direct ?step=N and previous step).
// usage: node .bot/out/voxt190-audit.mjs [baseUrl]
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4501/learning-sglang').replace(/\/$/, '');
const url = (step) => `${base}/voxt/ch/logs-tests-and-evaluation/?step=${step}`;
const OUT = new URL('./voxt190-audit/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const PANELS = {
  2: {
    desktop: [{ x: 20, y: 66, w: 350, h: 250 }, { x: 390, y: 66, w: 310, h: 250 }, { x: 20, y: 336, w: 680, h: 96 }],
    phone: [{ x: 10, y: 46, w: 315, h: 86 }, { x: 10, y: 138, w: 315, h: 84 }, { x: 10, y: 228, w: 315, h: 68 }],
  },
  3: {
    desktop: [{ x: 20, y: 66, w: 440, h: 130 }, { x: 480, y: 66, w: 220, h: 130 }, { x: 20, y: 258, w: 680, h: 140 }],
    phone: [{ x: 10, y: 46, w: 315, h: 80 }, { x: 10, y: 130, w: 315, h: 104 }],
  },
};

const EXTRACT = `(() => {
  const figure = document.querySelector('figure.viz');
  const svg = document.querySelector('figure.viz svg');
  if (!figure || !svg) return null;
  const vb = svg.viewBox.baseVal;
  const shown = (el) => {
    for (let node = el; node instanceof SVGElement; node = node.parentElement) {
      const s = getComputedStyle(node);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
    }
    return true;
  };
  const texts = [];
  for (const el of svg.querySelectorAll('text')) {
    const t = el.textContent.trim().replace(/\\s+/g, ' ');
    if (!t || !shown(el)) continue;
    const b = el.getBBox();
    const ctm = el.getScreenCTM();
    const scale = ctm ? Math.hypot(ctm.b, ctm.d) : 1;
    const size = parseFloat(getComputedStyle(el).fontSize) * scale;
    texts.push({ t, x: +b.x.toFixed(2), y: +b.y.toFixed(2), w: +b.width.toFixed(2), h: +b.height.toFixed(2), size: +size.toFixed(3), cls: el.getAttribute('class') ?? '' });
  }
  const r = (el) => { const b = el.getBoundingClientRect(); return { top: +b.top.toFixed(2), bottom: +b.bottom.toFixed(2), height: +b.height.toFixed(2), width: +b.width.toFixed(2) }; };
  const counter = document.querySelector('.counter')?.textContent?.trim() ?? '';
  return {
    step: +figure.dataset.animationStep,
    phase: +figure.dataset.animationPhase,
    finalPhase: +figure.dataset.animationFinalPhase,
    counter,
    aria: svg.getAttribute('aria-label') ?? '',
    vb: { w: vb.width, h: vb.height },
    texts,
    svg: r(svg),
    caption: document.querySelector('.caption') ? r(document.querySelector('.caption')) : null,
    controls: document.querySelector('.controls') ? r(document.querySelector('.controls')) : null,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    docHeight: document.documentElement.scrollHeight,
  };
})()`;

const presence = (step, lang, texts) => {
  const all = texts.map((x) => x.t).join('\n');
  const has = (s) => all.includes(s);
  if (step === 2) {
    return {
      rows1: has('root package') && has('258') && has('session') && has('53'),
      rows2: has('omni') && has('13') && (has('everywhere else') || has('其余各处')),
      formula: has('121') && (has('258+53') || has('258 + 53')),
      result: has('515 test files') || has('515 份测试'),
      pins: has('each pins one behavior') || has('每份钉住一个行为'),
      reruns: has('and runs again after each change') || has('每次改动后再跑'),
      input: lang === 'en' ? has('in: 10 s clip') || has('input: 10 s clip') : has('输入：'),
      check: lang === 'en' ? has('check: 2 pieces') : has('检查：') && has('2 段'),
      out: (has('8.75') && has('1.25')) && ((lang === 'en' ? has('expected:') : has('预期：')) && (has('NOT RUN HERE') || has('本章未跑'))),
      expected: lang === 'en' ? has('expected:') : has('预期：'),
      boundary: has('NOT RUN HERE') || has('本章未跑'),
      splitpcm: has('SplitPCM'),
    };
  }
  return {
    recordings: (has('SYNTHETIC') || has('合成嗓音')) && (has('synthetic voice = a model reading lines, not a person') || has('合成嗓音 = 模型念稿子，不是真人')),
    syntheticExplain: has('synthetic voice = a model reading lines, not a person') || has('合成嗓音 = 模型念稿子，不是真人'),
    durations: has('169') && has('95') && has('104') && (has(' s') || has('秒')),
    dictClips5: has('5 dict clips') || has('5 个 dict 录音'),
    terms10: has('10 terms') || has('10 个术语'),
    formula: has('29 + 2 = 31'),
    clip: has('VoxtNew 的新版本用 MLX 在本地跑语音模型。'),
    check: lang === 'en' ? has('check: is VoxtNew') : has('检查：') && has('VoxtNew'),
    without: has('Vox Tunew') && (has('without') || has('没有词典')),
    with: lang === 'en' ? has('with dictionary:') && has('VoxtNew ✓') : has('有词典：') && has('VoxtNew ✓'),
    totals: has('asr.accurate') && (has('5 dict clips') || has('5 个 dict 录音')) && (has('10 terms') || has('10 个术语')) && has('4/10') && has('7/10') && has('+3'),
    warnings: (has('real dictation') || has('真人听写')) && (has('11/11') || has('11 / 11')) && (has('cleanup evals') || has('整理的评测')),
  };
};

const EXPECT = {
  2: {
    presence: [
      { rows1: false, rows2: false, formula: false, result: false, pins: false, reruns: false, input: false, check: false, out: false, expected: false, boundary: false },
      { rows1: true, rows2: false, formula: false, result: false, pins: false, reruns: false, input: false, check: false, out: false, expected: false, boundary: false },
      { rows1: true, rows2: true, formula: false, result: false, pins: false, reruns: false, input: false, check: false, out: false, expected: false, boundary: false },
      { rows1: true, rows2: true, formula: true, result: false, pins: false, reruns: false, input: false, check: false, out: false, expected: false, boundary: false },
      { rows1: true, rows2: true, formula: true, result: true, pins: true, reruns: true, input: false, check: false, out: false, expected: false, boundary: false },
      { rows1: true, rows2: true, formula: true, result: true, pins: true, reruns: true, input: true, check: false, out: false, expected: false, boundary: false },
      { rows1: true, rows2: true, formula: true, result: true, pins: true, reruns: true, input: true, check: true, out: false, expected: false, boundary: false },
      { rows1: true, rows2: true, formula: true, result: true, pins: true, reruns: true, input: true, check: true, out: true, expected: true, boundary: true },
    ],
  },
  3: {
    presence: [
      { recordings: true, syntheticExplain: true, durations: true, dictClips5: false, terms10: false, formula: false, clip: false, check: false, without: false, with: false, totals: false, warnings: false },
      { recordings: true, syntheticExplain: true, durations: true, dictClips5: false, terms10: false, formula: true, clip: false, check: false, without: false, with: false, totals: false, warnings: false },
      { recordings: true, syntheticExplain: true, durations: true, dictClips5: false, terms10: false, formula: true, clip: true, check: false, without: false, with: false, totals: false, warnings: false },
      { recordings: true, syntheticExplain: true, durations: true, dictClips5: false, terms10: false, formula: true, clip: true, check: true, without: false, with: false, totals: false, warnings: false },
      { recordings: true, syntheticExplain: true, durations: true, dictClips5: false, terms10: false, formula: true, clip: true, check: true, without: true, with: false, totals: false, warnings: false },
      { recordings: true, syntheticExplain: true, durations: true, dictClips5: false, terms10: false, formula: true, clip: true, check: true, without: true, with: true, totals: false, warnings: false },
      { recordings: true, syntheticExplain: true, durations: true, dictClips5: true, terms10: true, formula: true, clip: true, check: true, without: true, with: true, totals: true, warnings: false },
      { recordings: true, syntheticExplain: true, durations: true, dictClips5: true, terms10: true, formula: true, clip: true, check: true, without: true, with: true, totals: true, warnings: true },
    ],  },
};

const browser = await launch({ port: 9366 });
const report = { base, checks: 0, states: 0, failures: [], minFont: null, maxPhoneControlsBottom: 0, entries: [] };

const checkState = (rec, data) => {
  const lang = rec.lang;
  const step = rec.step;
  const issues = [];
  const W = data.vb.w, H = data.vb.h;
  const tol = 1.2;
  for (const t of data.texts) {
    if (t.x < -tol || t.y < -tol || t.x + t.w > W + tol || t.y + t.h > H + tol) {
      issues.push(`svg text out of viewBox: ${JSON.stringify({ t: t.t.slice(0, 70), box: [t.x, t.y, t.w, t.h], vb: [W, H] })}`);
    }
  }
  // text / text overlaps on the same step
  for (let i = 0; i < data.texts.length; i++) {
    for (let j = i + 1; j < data.texts.length; j++) {
      const a = data.texts[i], b = data.texts[j];
      const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
      const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ox > 1 && oy > 1) issues.push(`text overlap: ${JSON.stringify([a.t.slice(0, 40), b.t.slice(0, 40), +ox.toFixed(1), +oy.toFixed(1)])}`);
    }
  }
  // text inside its own panel when its centre lies in that panel
  for (const p of PANELS[step][rec.view === 'desktop' ? 'desktop' : 'phone']) {
    for (const t of data.texts) {
      const cx = t.x + t.w / 2, cy = t.y + t.h / 2;
      if (cx > p.x - 8 && cx < p.x + p.w + 8 && cy > p.y && cy < p.y + p.h) {
        if (t.x < p.x - 1 || t.x + t.w > p.x + p.w + 1 || t.y < p.y - 2 || t.y + t.h > p.y + p.h + 2) {
          issues.push(`text out of panel: ${JSON.stringify({ t: t.t.slice(0, 70), textBox: [t.x, t.y, t.w, t.h], panel: p })}`);
        }
      }
    }
  }
  // font size floor (rendered CSS px)
  for (const t of data.texts) {
    if (!report.minFont || t.size < report.minFont.size) report.minFont = { size: t.size, text: t.t.slice(0, 50), step, lang, view: rec.view, width: rec.width, phase: data.phase };
    if (t.size + 0.05 < 10) issues.push(`svg font below 10 CSS px: ${JSON.stringify({ size: t.size, t: t.t.slice(0, 50) })}`);
  }
  // phone first-screen reading budget
  if (rec.view !== 'desktop') {
    if (data.controls) {
      report.maxPhoneControlsBottom = Math.max(report.maxPhoneControlsBottom, data.controls.bottom);
      if (data.controls.bottom > 844) issues.push(`phone controls bottom ${data.controls.bottom} > 844`);
      if (data.caption && data.caption.top < data.svg.bottom - 2) issues.push(`caption top ${data.caption.top} above svg bottom ${data.svg.bottom}`);
    }
  }
  if (data.pageOverflow > 1) issues.push(`page overflows sideways by ${data.pageOverflow}`);
  if (data.step !== step - 1) issues.push(`wrong animation step ${data.step}, wanted ${step - 1}`);
  // aria describes the same objects
  if (step === 2) {
    if (!/SplitPCM/.test(data.aria) || !/8\.75/.test(data.aria) || !/1\.25/.test(data.aria)) issues.push('step 2 aria missing SplitPCM expected result');
    if (!/NOT RUN HERE|本章未跑/.test(data.aria)) issues.push('step 2 aria missing NOT RUN HERE boundary');
    if (/\bpass(?:ed|es)?\b|通过|✓/i.test(data.aria)) issues.push('step 2 aria claims unrun test passed');
    const badText = data.texts.filter((x) => /\bPASS\b|通过|join ✓|✓/.test(x.t));
    if (badText.length) issues.push(`step 2 visible text claims pass: ${JSON.stringify(badText.map((x) => x.t.slice(0, 60)))}`);
  } else {
    if (!/dict-1/.test(data.aria) || !/Vox Tunew/.test(data.aria) || !/4 of 10|4 个/.test(data.aria)) issues.push('step 3 aria missing clip record');
  }
  // mechanism presence by phase
  const pres = presence(step, lang, data.texts);
  const want = EXPECT[step].presence[data.phase];
  const wrong = [];
  for (const [k, v] of Object.entries(want)) if (pres[k] !== v) wrong.push(`${k}: got ${pres[k]}, want ${v}`);
  if (wrong.length) issues.push(`phase ${data.phase} presence: ${wrong.join('; ')}`);
  report.checks += 6;
  if (issues.length) {
    for (const issue of issues) report.failures.push({ ...rec, phase: data.phase, issue });
  }
  return { phase: data.phase, pres, issues: issues.length };
};

const captureEntry = async (page, rec) => {
  const n = rec.step;
  const stepIndex = n - 1;
  if (rec.entry === 'direct') {
    await page.goto(url(n));
  } else {
    await page.goto(url(n - 1));
  }
  if (rec.lang === 'zh') await page.evaluate(`localStorage.setItem('lang', 'zh')`);
  await page.goto(rec.entry === 'direct' ? url(n) : url(n - 1));
  // wait for hydration + correct step
  let ok = false;
  for (let i = 0; i < 120; i++) {
    const s = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); return f ? [+f.dataset.animationStep, +f.dataset.animationPhase, document.querySelector('.counter')?.textContent?.trim() ?? ''] : null; })()`);
    if (s && s[0] === (rec.entry === 'direct' ? stepIndex : n - 2) && s[2].startsWith(rec.entry === 'direct' ? String(n).padStart(2, '0') : String(n - 1).padStart(2, '0'))) { ok = true; break; }
    await sleep(80);
  }
  if (!ok) { report.failures.push({ ...rec, phase: null, issue: 'hydration/step never settled' }); return; }
  if (rec.entry === 'previous') {
    await sleep(650);
    await page.press('ArrowRight');
    for (let i = 0; i < 120; i++) {
      const s = await page.evaluate(`+document.querySelector('figure.viz')?.dataset.animationStep`);
      if (s === stepIndex) break;
      await sleep(80);
    }
  }
  // collect every phase once (poll fast, sample after each new phase)
  const seen = new Map();
  const start = Date.now();
  let lastPhase = -1;
  while (Date.now() - start < 20000) {
    const data = await page.evaluate(EXTRACT);
    if (!data) { await sleep(60); continue; }
    if (data.phase !== lastPhase && data.step === stepIndex) {
      lastPhase = data.phase;
      await sleep(50);
      const d2 = await page.evaluate(EXTRACT);
      if (d2 && d2.step === stepIndex && d2.phase === data.phase) {
        const res = checkState(rec, d2);
        seen.set(data.phase, res);
        report.states++;
        if (data.phase === 0 && rec.shots) {
          const shot = await page.screenshot();
          writeFileSync(new URL(`${rec.lang}-${rec.view}-${rec.width}-${rec.entry}-s${n}-p0.png`, OUT), shot);
        }
        if (data.phase === 7) {
          if (rec.shots) {
            const shot = await page.screenshot();
            writeFileSync(new URL(`${rec.lang}-${rec.view}-${rec.width}-${rec.entry}-s${n}-p7.png`, OUT), shot);
          }
          break;
        }
      }
    }
    if (data.phase < lastPhase && data.phase === 0 && lastPhase === 7) break;
    await sleep(60);
  }
  for (let p = 0; p <= 7; p++) {
    if (!seen.has(p)) report.failures.push({ ...rec, phase: p, issue: 'phase not observed' });
  }
  report.entries.push({ ...rec, phases: [...seen.entries()].map(([phase, v]) => ({ phase, presence: v.pres, issues: v.issues })) });
};

const configs = [];
for (const lang of ['en', 'zh']) {
  configs.push({ lang, view: 'desktop', width: 1440, height: 900, mobile: false });
  for (const width of [360, 390, 430]) configs.push({ lang, view: 'phone', width, height: 844, mobile: true });
}
for (const cfg of configs) {
  const page = await browser.tab({ width: cfg.width, height: cfg.height, mobile: cfg.mobile });
  for (const step of [2, 3]) {
    for (const entry of ['direct', 'previous']) {
      const rec = { ...cfg, step, entry, shots: cfg.lang === 'zh' && cfg.width === 390 && cfg.view === 'phone' || (cfg.view === 'desktop' && cfg.lang === 'en') };
      await captureEntry(page, rec);
    }
  }
  await page.close();
}

const summary = {
  base, checks: report.checks, states: report.states,
  minFont: report.minFont,
  maxPhoneControlsBottom: report.maxPhoneControlsBottom,
  failureCount: report.failures.length,
  failures: report.failures.slice(0, 80),
};
writeFileSync(new URL('report.json', OUT), JSON.stringify({ ...report, ...summary, failures: report.failures }, null, 2));
console.log(JSON.stringify(summary, null, 2));
await browser.close();
process.exit(report.failures.length ? 1 : 0);
