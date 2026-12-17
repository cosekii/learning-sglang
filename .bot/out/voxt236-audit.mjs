// Voxt-236 Step 5 (settings-page) audit: first-use purpose and concrete examples for
// window transparency, interface size, Opening, shortcut and service id; all 5 phases,
// direct + previous entries, phone parity, deep drawer, screenshots.
import { mkdirSync, writeFileSync, readdirSync, rmSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4377/learning-sglang').replace(/\/$/, '');
const outDir = process.env.OUT || '.bot/out/voxt236-audit';
if (!process.env.KEEP_OUT) rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });
const report = { entries: [], deep: [], shots: [], failures: [], checks: 0 };
const ok = (cond, label) => { report.checks++; if (!cond) report.failures.push(label); };
const chapter = `${base}/voxt/ch/settings-page/`;

const STATE = `(() => {
  const svg = document.querySelector('.viz svg') || document.querySelector('svg[role=img]');
  const svgR = svg.getBoundingClientRect();
  const root = document.querySelector('[data-animation-step]');
  const cap = document.querySelector('.caption'); const capSpan = cap?.querySelector('span');
  const ctrl = document.querySelector('.controls');
  const visible = (el) => { for (let n = el; n && n !== document.documentElement; n = n.parentElement) { const cs = getComputedStyle(n); if (cs.display === 'none' || cs.visibility === 'hidden' || parseFloat(cs.opacity) < 0.05) return false; } return true; };
  const texts = [...svg.querySelectorAll('text')].filter(visible).map(el => {
    const r = el.getBoundingClientRect(); const m = el.getScreenCTM();
    return { t: el.textContent.trim().replace(/\\s+/g, ' '), x: r.x, y: r.y, right: r.right, bottom: r.bottom, w: r.width, h: r.height, fontPx: parseFloat(getComputedStyle(el).fontSize) * (Math.hypot(m?.a || 0, m?.b || 0) || 1) };
  }).filter(o => o.w > 0 && o.h > 0);
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const ow = Math.min(a.right, b.right) - Math.max(a.x, b.x);
    const oh = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y);
    if (ow > 1 && oh > 1) overlaps.push([a.t, b.t]);
  }
  const outside = texts.filter(o => o.x < svgR.x - 0.5 || o.right > svgR.right + 0.5 || o.y < svgR.y - 0.5 || o.bottom > svgR.bottom + 0.5).map(o => o.t);
  const rects = [...svg.querySelectorAll('rect')].filter(visible).map(el => { const r = el.getBoundingClientRect(); return { x: r.x, y: r.y, right: r.right, bottom: r.bottom, w: r.width, h: r.height }; }).filter(r => r.w > 100 && r.h > 30);
  const cardOver = [];
  for (const r of rects) for (const t of texts) {
    const cx = (t.x + t.right) / 2, cy = (t.y + t.bottom) / 2;
    if (cx > r.x && cx < r.right && cy > r.y && cy < r.bottom) {
      if (t.x < r.x - 1 || t.right > r.right + 1 || t.y < r.y - 1 || t.bottom > r.bottom + 1) cardOver.push(t.t);
    }
  }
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
    overlaps, outside, cardOver,
    minFontPx: Math.min(...texts.map(o => o.fontPx)),
    controlsBottom: ctrl ? ctrl.getBoundingClientRect().bottom : null,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()`;

async function waitPhase(page, wanted, timeout = 14000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const s = await page.evaluate(`(() => { const r=document.querySelector('[data-animation-step]'); return { step:r?.getAttribute('data-animation-step') ?? null, phase:r?.getAttribute('data-animation-phase') ?? null }; })()`);
    if (s.step === '4' && s.phase === String(wanted)) return true;
    await sleep(35);
  }
  return false;
}

function expected(lang, phone, phase) {
  const en = lang === 'en';
  const all = {};
  all.caption = en
    ? 'At start Voxt puts some values back in range: clamped, snapped or a default. Most others are unchecked; a bad shortcut or service id just breaks that feature.'
    : '启动时 Voxt 把某些值放回范围：夹到边界、取最近档或默认值。别的多数不检查；快捷键或服务名写错，功能就用不了。';
  all.title = en ? 'PUT BACK IN RANGE' : '放回范围里';
  if (phase >= 0) {
    all.tLabel = phone ? (en ? 'TRANSPARENCY · window see-through · 5–15%' : '透明度 · 窗口多透 · 5–15%') : (en ? 'TRANSPARENCY · how see-through the window is · 5–15%' : '透明度 · 透明主题窗口有多透 · 5–15%');
    all.tMono = '20 → 15';
    all.tDetail = en ? 'clamped to the nearest bound' : '夹到最近的边界';
  }
  if (phase >= 1) {
    all.sLabel = phone ? (en ? 'SIZE · text/controls scale · 0.9/1/1.1/1.25' : '大小 · 文字控件多大 · 0.9/1/1.1/1.25') : (en ? 'INTERFACE SIZE · how big text and controls are · 0.9 / 1 / 1.1 / 1.25' : '界面大小 · 文字和控件多大 · 0.9 / 1 / 1.1 / 1.25');
    all.sMono = '0.97 → 1';
    all.sDetail = phone ? (en ? 'snapped to the nearest size' : '取最近的档位') : (en ? 'snapped to the nearest offered size' : '取最近的档位');
  }
  if (phase >= 2) {
    all.oLabel = phone ? (en ? 'OPENING · start-up animation · 3000/2000/1000' : '开场 · 启动动画 · 3000/2000/1000') : (en ? 'OPENING · the start-up mark animation · 3000 / 2000 / 1000 ms' : '开场 · 启动时播放的标志动画 · 3000 / 2000 / 1000 毫秒');
    all.oMono = '1400 → 2000';
    all.oDetail = en ? 'nearer 1000, still default 2000' : '离 1000 更近，仍用默认 2000';
  }
  if (phase >= 3) {
    all.dTitle = en ? (phone ? 'MOST OTHERS UNCHECKED' : 'MOST OTHERS ARE NOT CHECKED') : (phone ? '别的多数不检查' : '别的多数不检查');
    if (phone) {
      all.dLine1 = en ? 'shortcut = keys pressed; Option+Banana fails' : '快捷键 = 按的键；Option+Banana 读不懂';
      all.dLine2 = en ? 'service id = set-up service, e.g. openai' : '服务 id = 设好的服务，例如 openai';
      all.dLine3 = en ? 'unknown id → no model · fix on its page' : '不认识 → 没模型 · 到它的页面改';
      all.dRed = en ? '⌘⌥? → no shortcut' : '⌘⌥? → 没有快捷键';
    } else {
      all.dLine1 = en ? 'a shortcut = keys you press, e.g. RightOption; Option+Banana does not parse' : '快捷键 = 你按的键，例如 RightOption；Option+Banana 读不懂';
      all.dLine2 = en ? 'a service id = a set-up service, e.g. openai; if not set up, no model' : '服务 id = 设好的模型服务，例如 openai；没设好就没有模型';
      all.dRed = en ? '⌘⌥? → no shortcut · unknown service id → no model' : '⌘⌥? → 没有快捷键 · 服务 id 不认识 → 没有模型';
      all.dLine3 = en ? 'leaves that feature broken until you fix it on its page' : '那个功能就坏了，直到你在它的页面上改好';
    }
  }
  if (phase >= 4) all.final = phone ? (en ? 'at start, not when you type' : '在启动时，不是你输入时') : (en ? 'these happen when Voxt starts, not when you type' : '这些发生在 Voxt 启动时，不是你输入时');
  return all;
}

function requiredKeys(phase) {
  const keys = ['title'];
  if (phase >= 0) keys.push('tLabel', 'tMono', 'tDetail');
  if (phase >= 1) keys.push('sLabel', 'sMono', 'sDetail');
  if (phase >= 2) keys.push('oLabel', 'oMono', 'oDetail');
  if (phase >= 3) keys.push('dTitle', 'dLine1', 'dLine2', 'dLine3', 'dRed');
  if (phase >= 4) keys.push('final');
  return keys;
}

const browser = await launch({ port: 9413 });
const langs = ['en', 'zh'];
const viewports = [
  { name: 'desktop', width: 1440, height: 900, mobile: false },
  { name: '360', width: 360, height: 844, mobile: true },
  { name: '390', width: 390, height: 844, mobile: true },
  { name: '430', width: 430, height: 844, mobile: true },
];
for (const lang of langs) for (const vp of viewports) for (const entry of ['direct', 'previous']) {
  const label = `${lang}-${vp.name}-${entry}`;
  const page = await browser.tab(vp.mobile ? { width: vp.width, height: vp.height, mobile: true } : { width: vp.width, height: vp.height });
  const startUrl = chapter + (entry === 'direct' ? '?step=5' : '?step=4');
  await page.goto(startUrl);
  await page.evaluate(`localStorage.setItem('lang','${lang}')`);
  await page.goto(startUrl);
  if (entry === 'previous') { await sleep(700); await page.press('ArrowRight'); }
  const rec = { label, phases: [] };
  for (const phase of [0, 1, 2, 3, 4]) {
    const gotPhase = await waitPhase(page, phase);
    ok(gotPhase, `${label}: observed current phase ${phase}`);
    if (!gotPhase) break;
    const s = await page.evaluate(STATE);
    const shot = `${lang}-${vp.name}-${entry}-p${phase}.png`;
    writeFileSync(`${outDir}/${shot}`, await page.screenshot());
    const after = await page.evaluate(`(() => { const r=document.querySelector('[data-animation-step]'); return { step:r?.getAttribute('data-animation-step'), phase:r?.getAttribute('data-animation-phase') }; })()`);
    ok(after.step === '4' && after.phase === String(phase), `${label}: phase ${phase} held during screenshot`);
    report.shots.push(shot);
    rec.phases.push({ phase, ...s });
    const ex = expected(lang, vp.mobile, phase);
    const has = (str) => s.texts.some(t => t.includes(str));
    ok(s.step === '4' && s.phase === String(phase) && s.finalPhase === '4', `${label} p${phase}: step 4 current phase ${phase} final 4 (got ${s.step}/${s.phase}/${s.finalPhase})`);
    ok(/^05\s*\/\s*07$/.test(s.counter), `${label} p${phase}: counter 05 / 07 (got ${s.counter})`);
    ok(s.caption === ex.caption, `${label} p${phase}: caption exact (got ${s.caption})`);
    ok(!s.capClipped && (vp.mobile || s.capLines <= 3), `${label} p${phase}: caption not clipped (lines ${s.capLines})`);
    for (const k of requiredKeys(phase)) ok(has(ex[k]), `${label} p${phase}: shows ${k} "${ex[k]}"`);
    if (phase < 3) for (const later of [ex.dTitle, ex.dLine1, ex.final].filter(Boolean)) ok(!has(later), `${label} p${phase}: later text absent "${later}"`);
    if (phase < 4 && phase >= 3 && ex.final) ok(!has(ex.final), `${label} p${phase}: final timing line absent before phase 4`);
    const oldBad = lang === 'en'
      ? ['a shortcut Voxt cannot parse', 'or a service id it does not know', 'a bad shortcut or service id']
      : ['Voxt 读不懂的快捷键', '或它不认识的服务 id', '快捷键或服务名写错', '那个功能就用不了'];
    for (const b of oldBad) ok(!s.texts.some(t => t.includes(b)), `${label} p${phase}: old undefined wording absent "${b}"`);
    ok(s.overlaps.length === 0, `${label} p${phase}: no overlap >1px (${JSON.stringify(s.overlaps)})`);
    ok(s.outside.length === 0, `${label} p${phase}: no text outside SVG (${JSON.stringify(s.outside)})`);
    ok(s.cardOver.length === 0, `${label} p${phase}: text stays in its card (${JSON.stringify(s.cardOver)})`);
    ok(s.pageOverflow <= 1, `${label} p${phase}: no page overflow (${s.pageOverflow})`);
    ok(s.minFontPx >= 10, `${label} p${phase}: visible SVG font >=10 CSS px (${s.minFontPx})`);
    if (vp.mobile) ok(s.controlsBottom !== null && s.controlsBottom <= 844, `${label} p${phase}: controls bottom ${s.controlsBottom} <= 844`);
    if (phase >= 3) {
      if (lang === 'en') ok(s.aria.includes('Option+Banana') && s.aria.includes('openai') && s.aria.includes('service id') && s.aria.includes('shortcut is keys you press') && s.aria.includes('start-up mark animation') && s.aria.includes('transparent-theme'), `${label} p${phase}: ARIA defines terms and examples`);
      else ok(s.aria.includes('Option+Banana') && s.aria.includes('openai') && s.aria.includes('服务 id') && s.aria.includes('快捷键是你按的键') && s.aria.includes('启动时播放的标志动画') && s.aria.includes('透明主题窗口'), `${label} p${phase}: ARIA defines terms and examples`);
    }
  }
  report.entries.push(rec);
  await page.close();
  await sleep(120);
}

// Deep drawers
const DEEP = `(() => {
  const btn = document.querySelector('button.deep'); const panel = document.querySelector('dialog#deep-panel');
  const body = panel?.querySelector('.deep-body'); const svg = document.querySelector('.viz svg');
  const visible = (el) => { const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; };
  const texts = svg ? [...svg.querySelectorAll('text')].filter(visible) : [];
  const minFontPx = texts.length ? Math.min(...texts.map(el => parseFloat(getComputedStyle(el).fontSize) * (Math.hypot(el.getScreenCTM()?.a || 0, el.getScreenCTM()?.b || 0) || 1))) : null;
  return {
    expanded: btn?.getAttribute('aria-expanded') ?? null, open: !!panel?.hasAttribute('open'), modal: !!panel?.matches?.(':modal'),
    panelInView: panel ? (panel.getBoundingClientRect().left >= -1 && panel.getBoundingClientRect().right <= innerWidth + 1 && panel.getBoundingClientRect().top >= -1 && panel.getBoundingClientRect().bottom <= innerHeight + 1) : false,
    focusInPanel: !!(panel && document.activeElement && panel.contains(document.activeElement)), focusIsDeep: document.activeElement === btn,
    docOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
    bodyOverflow: body ? body.scrollWidth - body.clientWidth : null,
    katexOver: panel ? [...panel.querySelectorAll('.katex-display')].map(el => el.scrollWidth - el.clientWidth).filter(x => x > 1) : [],
    tableOver: panel ? [...panel.querySelectorAll('table')].map(el => el.scrollWidth - el.clientWidth).filter(x => x > 1) : [],
    minFontPx, text: panel?.querySelector('.deep-body')?.textContent.replace(/\\s+/g, ' ') ?? '',
  };
})()`;
for (const lang of langs) for (const vp of viewports) {
  const label = `deep-${lang}-${vp.name}`;
  const page = await browser.tab(vp.mobile ? { width: vp.width, height: vp.height, mobile: true } : { width: vp.width, height: vp.height });
  const url = chapter + '?step=5';
  await page.goto(url); await page.evaluate(`localStorage.setItem('lang','${lang}')`); await page.goto(url); await sleep(1300);
  await page.evaluate(`document.querySelector('button.deep')?.click()`); await sleep(700);
  const opened = await page.evaluate(DEEP);
  writeFileSync(`${outDir}/${lang}-${vp.name}-deep.png`, await page.screenshot());
  report.shots.push(`${lang}-${vp.name}-deep.png`);
  ok(opened.expanded === 'true', `${label}: aria-expanded true`);
  ok(opened.open === true, `${label}: dialog [open]`);
  ok(opened.modal === true, `${label}: dialog modal`);
  ok(opened.panelInView, `${label}: panel inside viewport`);
  ok(opened.focusInPanel, `${label}: focus enters panel`);
  ok(opened.docOverflow <= 1, `${label}: doc overflow ${opened.docOverflow}`);
  ok(opened.bodyOverflow !== null && opened.bodyOverflow <= 1, `${label}: body overflow ${opened.bodyOverflow}`);
  ok(opened.katexOver.length === 0 && opened.tableOver.length === 0, `${label}: katex/table overflow`);
  ok(opened.minFontPx !== null && opened.minFontPx >= 10, `${label}: stage font with drawer open ${opened.minFontPx}`);
  if (lang === 'en') ok(['how see-through the window is', 'start-up mark animation', 'Option+Banana', 'openai', 'features.translate.llm', 'hotkey.Parse'].every(w => opened.text.includes(w)), `${label}: deep definitions and sources en`);
  else ok(['透明主题窗口有多透', '启动时播放的标志动画', 'Option+Banana', 'openai', 'features.translate.llm', 'hotkey.Parse'].every(w => opened.text.includes(w)), `${label}: deep definitions and sources zh`);
  await page.press('Escape'); await sleep(500);
  const closed = await page.evaluate(DEEP);
  ok(closed.expanded === 'false' && closed.open === false, `${label}: Escape closes`);
  ok(closed.focusIsDeep, `${label}: focus back to Deep dive`);
  report.deep.push({ label, opened, closed });
  await page.close(); await sleep(120);
}
browser.close();
writeFileSync(`${outDir}/report.json`, JSON.stringify(report, null, 2));
process.exitCode = report.failures.length ? 1 : 0;
console.log(JSON.stringify({ entries: report.entries.length, phases: report.entries.reduce((n, e) => n + e.phases.length, 0), deep: report.deep.length, shots: report.shots.length, checks: report.checks, failures: report.failures.slice(0, 30), failureCount: report.failures.length }, null, 2));
