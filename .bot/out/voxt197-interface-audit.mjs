// Voxt-197 Step 3 audit: direct + previous entries, all three phases, phone interface parity,
// real deep-drawer open/aria/focus/overflow checks, and screenshots for visual review.
import { mkdirSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4377/learning-sglang').replace(/\/$/, '');
const outDir = '.bot/out/voxt197-interface-audit';
mkdirSync(outDir, { recursive: true });
for (const f of readdirSync(outDir)) if (f.endsWith('.png')) rmSync(`${outDir}/${f}`);

const report = { entries: [], deep: [], shots: [], failures: [], checks: 0 };
const ok = (cond, label) => { report.checks++; if (!cond) report.failures.push(label); };
const chapter = `${base}/voxt/ch/personal-dictionary/`;

const STATE = `(() => {
  const svg = document.querySelector('.stage svg[role=img]') || document.querySelector('svg[role=img]');
  const svgR = svg.getBoundingClientRect();
  const card = svg.querySelector('[data-source-card]');
  const speech = svg.querySelector('[data-speech-card]');
  const cr = card ? card.getBoundingClientRect() : null;
  const cap = document.querySelector('.caption');
  const capSpan = cap?.querySelector('span');
  const ctrl = document.querySelector('.controls') || document.querySelector('.step-controls');
  const root = document.querySelector('[data-animation-step]');
  const texts = [...svg.querySelectorAll('text')].filter(el => {
    const s = getComputedStyle(el);
    return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05;
  }).map(el => {
    const r = el.getBoundingClientRect();
    const line = el.hasAttribute('data-speech-line');
    return {
      t: el.textContent.trim().replace(/\\s+/g, ' '), x: r.x, y: r.y, right: r.right, bottom: r.bottom,
      w: r.width, h: r.height, line,
      fontPx: parseFloat(getComputedStyle(el).fontSize) * (el.getScreenCTM()?.a || 1),
    };
  }).filter(o => o.w > 0 && o.h > 0);
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const ow = Math.min(a.right, b.right) - Math.max(a.x, b.x);
    const oh = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y);
    if (ow > 1 && oh > 1) overlaps.push([a.t, b.t]);
  }
  const outside = texts.filter(o => o.x < svgR.x - 0.5 || o.right > svgR.right + 0.5 || o.y < svgR.y - 0.5 || o.bottom > svgR.bottom + 0.5).map(o => o.t);
  const inCard = cr ? texts.filter(o => o.x >= cr.x - 1 && o.x <= cr.right + 1 && o.y >= cr.y - 1 && o.y <= cr.bottom + 1) : [];
  const cardOver = inCard.filter(o => o.right > cr.right + 0.5 || o.x < cr.x - 0.5 || o.bottom > cr.bottom + 0.5 || o.y < cr.y - 0.5).map(o => o.t);
  const lh = parseFloat(getComputedStyle(capSpan || cap).lineHeight) || 0;
  return {
    step: root?.getAttribute('data-animation-step') ?? null,
    phase: root?.getAttribute('data-animation-phase') ?? null,
    finalPhase: root?.getAttribute('data-animation-final-phase') ?? null,
    counter: document.querySelector('.counter')?.textContent.trim() ?? '',
    caption: capSpan?.textContent.trim().replace(/\\s+/g, ' ') ?? '',
    capClipped: capSpan ? capSpan.scrollHeight > capSpan.clientHeight + 1 : true,
    capLines: lh ? Math.round(capSpan.getBoundingClientRect().height / lh) : null,
    aria: svg.getAttribute('aria-label') || '',
    texts: texts.map(o => o.t),
    staticTexts: texts.filter(o => !o.line).map(o => o.t),
    overlaps, outside, cardOver,
    speechStroke: speech ? parseFloat(getComputedStyle(speech).strokeWidth) : null,
    sourceStroke: card ? parseFloat(getComputedStyle(card).strokeWidth) : null,
    minFontPx: Math.min(...texts.map(o => o.fontPx)),
    controlsBottom: ctrl ? ctrl.getBoundingClientRect().bottom : null,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()`;

async function readState(page) { return page.evaluate(STATE); }

async function waitPhase(page, wanted, timeout = 9000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const s = await page.evaluate(`(() => { const r=document.querySelector('[data-animation-step]'); return { step:r?.getAttribute('data-animation-step') ?? null, phase:r?.getAttribute('data-animation-phase') ?? null }; })()`);
    if (s.step === '2' && s.phase === String(wanted)) return true;
    await sleep(35);
  }
  return false;
}

function expected(lang, phone, phase) {
  const en = lang === 'en';
  const common = {
    heading: en ? 'enabled terms · Use this term ✓' : '启用的词条 · 勾了「使用这个词条」',
    switches: en ? 'Settings: Use the dictionary + Speech hints' : '设置：使用词典 + 识别热词',
    add: en ? 'Dictionary page: Add term → Use this term ✓' : '词典页：添加词条 → 勾「使用这个词条」',
    subtitle: phone
      ? (en ? 'Hints are words the speech model leans toward.' : '提示是语音模型会偏向的词。')
      : (en ? 'Hints are words to favour: the speech model leans toward them.' : '提示是让语音模型偏向的词：它会更倾向于写这些词。'),
    limits: phone
      ? (en ? 'Voxt limits: Aliyun 500 terms · Doubao duplex 100 tokens' : 'Voxt 上限：阿里云 500 个词条 · 豆包 duplex 100 个 token')
      : null,
    caption: en
      ? 'Hints are words to favour. Enabled terms go newest first; a service with fewer slots drops hints from the end.'
      : '提示是让语音模型偏向的词。启用的词条按最近改的排前面；槽位不够就从末尾删。',
  };
  if (phone) {
    common.terms = '1 · Priya · 2 · MOSS-Transcribe';
    common.sourceFoot = en ? 'dict.Hints · asr.go: words to favour' : 'dict.Hints · asr.go：让模型偏向的词';
    common.favour = en ? 'favour = more likely, not forced' : '偏向 = 更可能选中，不是强迫';
  } else {
    common.count = en ? '2 terms → 2 hints' : '2 个词条 → 2 条提示';
    common.mostRecent = en ? 'changed most recently' : '最近改过';
    common.second = en ? 'second term' : '第二个词条';
    common.favour = en ? 'favour = more likely to pick, not forced' : '偏向 = 更可能选中，不是强迫';
    common.desktopFoot = en ? 'Source: dict.Hints()' : '出处：dict.Hints()';
  }
  if (phase === 0) {
    common.phase = en ? 'waiting for hints' : '等提示';
    common.noLater = [en ? 'no aliases' : '没有别名', 'slot 1: Priya ✓'];
  } else if (phase === 1) {
    common.phase = en ? '2 hints · newest first · no aliases' : '2 条提示 · 最近改的在前 · 没有别名';
    common.phaseTerms = phone ? '1 · Priya · 2 · MOSS-Transcribe' : null;
    common.noLater = [en ? 'waiting for hints' : '等提示', 'slot 1: Priya ✓'];
  } else {
    common.phase = en ? 'service with 1 slot = 1 hint spot (constructed)' : '只有 1 个槽位的服务 = 只放 1 条提示（构造例）';
    common.phaseSlot = 'slot 1: Priya ✓';
    common.phaseDropped = phone ? (en ? 'dropped from end: MOSS-Transcribe' : '从末尾删掉：MOSS-Transcribe') : (en ? 'dropped from the end: MOSS-Transcribe' : '从末尾删掉：MOSS-Transcribe');
    common.noLater = [en ? 'waiting for hints' : '等提示', en ? 'no aliases' : '没有别名'];
    if (!phone) common.newestStay = en ? 'newest-changed stay at the front' : '最近改的留在前面';
  }
  return common;
}

const browser = await launch({ port: 9412 });
const langs = ['en', 'zh'];
const viewports = [
  { name: 'desktop', width: 1440, height: 900, mobile: false },
  { name: '360', width: 360, height: 844, mobile: true },
  { name: '390', width: 390, height: 844, mobile: true },
  { name: '430', width: 430, height: 844, mobile: true },
];
const entries = ['direct', 'previous'];

for (const lang of langs) for (const vp of viewports) for (const entry of entries) {
  const label = `${lang}-${vp.name}-${entry}`;
  const page = await browser.tab(vp.mobile ? { width: vp.width, height: vp.height, mobile: true } : { width: vp.width, height: vp.height });
  const startUrl = chapter + (entry === 'direct' ? '?step=3' : '?step=2');
  await page.goto(startUrl);
  await page.evaluate(`localStorage.setItem('lang','${lang}')`);
  await page.goto(startUrl);
  if (entry === 'previous') {
    await sleep(650);
    await page.press('ArrowRight');
  }
  const rec = { label, lang, viewport: vp.name, entry, phases: [] };
  const entryFailBefore = report.failures.length;
  let staticRef = null;
  let sourceStrokeRef = null;
  for (const phase of [0, 1, 2]) {
    const gotPhase = await waitPhase(page, phase);
    ok(gotPhase, `${label}: observed current phase ${phase}`);
    if (!gotPhase) break;
    const s = await readState(page);
    const shotName = `${lang}-${vp.name}-${entry}-p${phase}.png`;
    writeFileSync(`${outDir}/${shotName}`, await page.screenshot());
    const after = await page.evaluate(`(() => { const r=document.querySelector('[data-animation-step]'); return { step:r?.getAttribute('data-animation-step'), phase:r?.getAttribute('data-animation-phase') }; })()`);
    ok(after.step === '2' && after.phase === String(phase), `${label}: phase ${phase} held during screenshot`);
    report.shots.push(shotName);
    rec.phases.push({ phase, ...s });
    const ex = expected(lang, vp.mobile, phase);
    const has = (str) => str === null || s.texts.some(t => t.includes(str));
    ok(s.step === '2' && s.phase === String(phase) && s.finalPhase === '2', `${label} p${phase}: step 2 phase ${phase} final 2 (got ${s.step}/${s.phase}/${s.finalPhase})`);
    ok(/^03\s*\/\s*11$/.test(s.counter), `${label} p${phase}: counter 03 / 11 (got ${s.counter})`);
    ok(s.caption === ex.caption, `${label} p${phase}: caption exact (got ${s.caption})`);
    ok(!s.capClipped && s.capLines <= 3, `${label} p${phase}: caption not clipped, <=3 lines (lines ${s.capLines})`);
    const required = ['heading', 'switches', 'add', 'subtitle', 'favour', 'phase'];
    if (vp.mobile) required.push('terms', 'limits', 'sourceFoot');
    else required.push('count', 'mostRecent', 'second', 'desktopFoot');
    if (phase === 0) { /* waiting */ }
    if (phase === 1 && ex.phaseTerms) required.push('phaseTerms');
    if (phase === 2) {
      required.push('phaseSlot', 'phaseDropped');
      if (!vp.mobile) required.push('newestStay');
    }
    for (const k of required) if (ex[k]) ok(has(ex[k]), `${label} p${phase}: shows ${k} "${ex[k]}"`);
    for (const bad of ex.noLater) ok(!s.texts.some(t => t.includes(bad)), `${label} p${phase}: latest-only text absent "${bad}"`);
    ok(s.overlaps.length === 0, `${label} p${phase}: no text overlap >1px (${JSON.stringify(s.overlaps)})`);
    ok(s.outside.length === 0, `${label} p${phase}: no text outside SVG (${JSON.stringify(s.outside)})`);
    ok(s.cardOver.length === 0, `${label} p${phase}: card text stays inside card (${JSON.stringify(s.cardOver)})`);
    ok(s.pageOverflow <= 1, `${label} p${phase}: no page overflow (${s.pageOverflow})`);
    if (vp.mobile) ok(s.controlsBottom !== null && s.controlsBottom <= 844, `${label} p${phase}: controls bottom ${s.controlsBottom} <= 844`);
    ok(s.minFontPx >= 10, `${label} p${phase}: visible SVG font >=10 CSS px (${s.minFontPx})`);
    ok(s.speechStroke === (phase === 0 ? 1 : 2), `${label} p${phase}: speech card stroke ${s.speechStroke} is ${phase === 0 ? 1 : 2}`);
    if (sourceStrokeRef === null) sourceStrokeRef = s.sourceStroke;
    ok(s.sourceStroke === sourceStrokeRef && sourceStrokeRef === 1, `${label} p${phase}: source card stroke constant 1`);
    if (staticRef === null) staticRef = JSON.stringify(s.staticTexts);
    ok(JSON.stringify(s.staticTexts) === staticRef, `${label} p${phase}: non-speech-card text constant across phases`);
    if (lang === 'en') {
      ok(s.aria.includes('speech model') && s.aria.includes('slot is one hint spot') && s.aria.includes('Add term') && s.aria.includes('Dictionary page') && s.aria.includes('Use this term') && s.aria.includes('Use the dictionary') && s.aria.includes('Speech hints') && s.aria.includes('Voxt sends at most 500 terms to Aliyun'), `${label} p${phase}: ARIA names interface, slot and owner`);
      ok(!s.aria.includes('recognizer'), `${label} p${phase}: ARIA has no recognizer`);
    } else {
      ok(s.aria.includes('语音模型') && s.aria.includes('槽位') && s.aria.includes('添加词条') && s.aria.includes('词典页') && s.aria.includes('使用这个词条') && s.aria.includes('使用词典') && s.aria.includes('识别热词') && s.aria.includes('Voxt 最多向阿里云发 500 个词条'), `${label} p${phase}: ARIA names interface, slot and owner`);
      ok(!s.aria.includes('识别器'), `${label} p${phase}: ARIA has no 识别器`);
    }
  }
  rec.failures = report.failures.length - entryFailBefore;
  report.entries.push(rec);
  await page.close();
  await sleep(120);
}

// Deep drawers: en/zh x desktop + 360/390/430, real open / aria-expanded / focus / overflow / Escape restore.
const DEEP = `(() => {
  const btn = document.querySelector('button.deep');
  const panel = document.querySelector('dialog#deep-panel');
  const body = panel?.querySelector('.deep-body');
  const svg = document.querySelector('.stage svg[role=img]') || document.querySelector('svg[role=img]');
  const visible = svg ? [...svg.querySelectorAll('text')].filter(el => { const s=getComputedStyle(el); return s.visibility!=='hidden' && s.display!=='none' && +s.opacity>0.05; }) : [];
  const minFontPx = visible.length ? Math.min(...visible.map(el => parseFloat(getComputedStyle(el).fontSize) * (el.getScreenCTM()?.a || 1))) : null;
  const katexOver = panel ? [...panel.querySelectorAll('.katex-display')].map(el => el.scrollWidth - el.clientWidth).filter(x => x > 1) : [];
  const tableOver = panel ? [...panel.querySelectorAll('table')].map(el => el.scrollWidth - el.clientWidth).filter(x => x > 1) : [];
  return {
    expanded: btn?.getAttribute('aria-expanded') ?? null,
    open: !!panel?.hasAttribute('open'),
    modal: !!panel?.matches?.(':modal'),
    panelInView: panel ? (panel.getBoundingClientRect().left >= -1 && panel.getBoundingClientRect().right <= innerWidth + 1 && panel.getBoundingClientRect().top >= -1 && panel.getBoundingClientRect().bottom <= innerHeight + 1) : false,
    focusInPanel: !!(panel && document.activeElement && panel.contains(document.activeElement)),
    focusIsDeep: document.activeElement === btn,
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
    katexOver, tableOver, minFontPx,
    text: panel?.querySelector('.deep-body')?.textContent.replace(/\\s+/g, ' ') ?? '',
  };
})()`;

for (const lang of langs) for (const vp of viewports) {
  const label = `deep-${lang}-${vp.name}`;
  const page = await browser.tab(vp.mobile ? { width: vp.width, height: vp.height, mobile: true } : { width: vp.width, height: vp.height });
  const url = chapter + '?step=3';
  await page.goto(url);
  await page.evaluate(`localStorage.setItem('lang','${lang}')`);
  await page.goto(url);
  await sleep(1200);
  await page.evaluate(`document.querySelector('button.deep')?.click()`);
  await sleep(600);
  const opened = await page.evaluate(DEEP);
  writeFileSync(`${outDir}/${lang}-${vp.name}-deep.png`, await page.screenshot());
  report.shots.push(`${lang}-${vp.name}-deep.png`);
  ok(opened.expanded === 'true', `${label}: aria-expanded true (${opened.expanded})`);
  ok(opened.open === true, `${label}: dialog [open] true`);
  ok(opened.modal === true, `${label}: dialog is modal`);
  ok(opened.panelInView, `${label}: panel inside viewport`);
  ok(opened.focusInPanel, `${label}: focus enters panel`);
  ok(opened.docOverflow <= 1, `${label}: document overflow ${opened.docOverflow} <=1`);
  ok(opened.bodyOverflow !== null && opened.bodyOverflow <= 1, `${label}: deep-body overflow ${opened.bodyOverflow} <=1`);
  ok(opened.katexOver.length === 0 && opened.tableOver.length === 0, `${label}: no KaTeX/table overflow ${JSON.stringify([opened.katexOver, opened.tableOver])}`);
  ok(opened.minFontPx !== null && opened.minFontPx >= 10, `${label}: stage font with drawer open ${opened.minFontPx} >=10`);
  if (lang === 'en') ok(opened.text.includes('dictionary_settings.go:20-25') && opened.text.includes('3a31bd72') && opened.text.includes('Add term') && opened.text.includes('Voxt sends at most 500 terms to Aliyun') && opened.text.includes('sending it would favour the wrong spelling'), `${label}: deep text evidence en incl. phone alias warning`);
  else ok(opened.text.includes('dictionary_settings.go:20-25') && opened.text.includes('3a31bd72') && opened.text.includes('添加词条') && opened.text.includes('最多向阿里云发 500 个词条') && opened.text.includes('发过去等于让它偏向错误的拼法'), `${label}: deep text evidence zh incl. phone alias warning`);
  await page.press('Escape');
  await sleep(500);
  const closed = await page.evaluate(DEEP);
  ok(closed.expanded === 'false' && closed.open === false, `${label}: Escape closes drawer (${closed.expanded}/${closed.open})`);
  ok(closed.focusIsDeep, `${label}: focus returns to Deep dive button`);
  ok(closed.text.includes(lang === 'en' ? 'sending it would favour the wrong spelling' : '发过去等于让它偏向错误的拼法'), `${label}: closed deep still carries phone alias warning`);
  report.deep.push({ label, opened, closed });
  await page.close();
  await sleep(120);
}

browser.close();
writeFileSync(`${outDir}/report.json`, JSON.stringify(report, null, 2));
process.exitCode = report.failures.length ? 1 : 0;
console.log(JSON.stringify({ entries: report.entries.length, phases: report.entries.reduce((n, e) => n + e.phases.length, 0), deep: report.deep.length, shots: report.shots.length, checks: report.checks, failures: report.failures.slice(0, 30), failureCount: report.failures.length }, null, 2));
