// Lane k1: Omni-16 mechanism matrix for Omni 12 Steps 1-8 (per-step phase animations).
// Per step: en desktop 1440x900, zh desktop, zh 390px; entries: direct ?step=N, previous (?step=N-1 -> ArrowRight).
// Per state: counter/phase identity, visible-text count grows from phase 0 to final,
// min visible font size, SVG text out-of-bounds, text-on-text overlaps, page overflow; PNG per state.
import { writeFileSync, mkdirSync } from 'node:fs';
import { launch, sleep } from '/Users/shuohuang/code/hmz-work/ls-k1-1128-175029/scripts/lib/browser.mjs';

const base = 'http://localhost:4350/learning-sglang/omni/ch/12-full-duplex-strategies/';
const outDir = '/Users/shuohuang/code/hmz-work/ls-k1-1128-175029/.bot/out/omni16-steps1-8-audit';
const FINALS = [5, 4, 6, 5, 6, 6, 6, 7];
mkdirSync(outDir, { recursive: true });

const STATE = `(() => {
  const root = document.querySelector('[data-animation-step]');
  const svg = document.querySelector('.canvas svg');
  const srect = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter((t) => t.textContent.trim());
  const visible = texts.filter((t) => {
    const r = t.getBoundingClientRect();
    const cs = getComputedStyle(t);
    let node = t;
    while (node && node !== svg) {
      if (Number(getComputedStyle(node).opacity) <= 0.05) return false;
      node = node.parentElement;
    }
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05;
  });
  let minFont = Infinity;
  const boxes = [];
  for (const t of visible) {
    const r = t.getBoundingClientRect();
    const px = parseFloat(getComputedStyle(t).fontSize) * (srect.width / svg.viewBox.baseVal.width);
    if (px < minFont) minFont = px;
    boxes.push({ x0: r.x, y0: r.y, x1: r.x + r.width, y1: r.y + r.height, text: t.textContent.slice(0, 24) });
  }
  const out = boxes.filter((b) => b.x0 < srect.x - 1 || b.x1 > srect.x + srect.width + 1);
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    const ix = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0);
    const iy = Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0);
    if (ix > 2 && iy > 2) overlaps.push(a.text + ' <> ' + b.text);
  }
  return {
    step: root.getAttribute('data-animation-step'),
    phase: root.getAttribute('data-animation-phase'),
    final: root.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.replace(/\\s+/g, ' ').trim(),
    visibleTexts: visible.length,
    minFont: Math.round(minFont * 1000) / 1000,
    outOfSvg: out, overlaps,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()`;

const waitPhase = async (page, target, timeout = 30000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const phase = await page.evaluate(`document.querySelector('[data-animation-step]')?.getAttribute('data-animation-phase')`);
    if (phase === String(target)) return true;
    await sleep(60);
  }
  return false;
};

const setLang = (page, lang) =>
  page.evaluate(`document.documentElement.dataset.lang = '${lang}'; window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }))`);

const browser = await launch({ port: 9471 });
const results = [];
for (let step = 1; step <= 8; step++) {
  const finalPhase = FINALS[step - 1];
  for (const combo of [
    { name: 'en-desktop', lang: 'en', vp: {} },
    { name: 'zh-desktop', lang: 'zh', vp: {} },
    { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
  ]) {
    for (const entry of step === 1 ? ['direct'] : ['direct', 'previous']) {
      const page = await browser.tab(combo.vp);
      await page.goto(entry === 'direct' ? `${base}?step=${step}` : `${base}?step=${step - 1}`);
      await sleep(2500);
      await setLang(page, combo.lang);
      if (entry === 'previous') {
        await page.press('ArrowRight');
        await sleep(600);
      }
      const ok0 = await waitPhase(page, 0);
      await sleep(450);
      const s0 = await page.evaluate(STATE);
      const okF = await waitPhase(page, finalPhase);
      await sleep(450);
      const sF = await page.evaluate(STATE);
      const png = `${outDir}/s${step}-${combo.name}-${entry}.png`;
      writeFileSync(png, await page.screenshot());
      const failures = [];
      if (!ok0 || !okF) failures.push(`phase wait failed: 0=${ok0} final=${okF}`);
      if (s0.step !== String(step - 1)) failures.push(`wrong step ${s0.step}`);
      if (sF.phase !== String(finalPhase)) failures.push(`final phase ${sF.phase} != ${finalPhase}`);
      if (sF.final !== String(finalPhase)) failures.push(`final attr ${sF.final} != ${finalPhase}`);
      if (!s0.counter?.startsWith(`0${step}`)) failures.push(`counter ${s0.counter}`);
      if (!(sF.visibleTexts > s0.visibleTexts)) failures.push(`no reveal ${s0.visibleTexts} -> ${sF.visibleTexts}`);
      for (const s of [s0, sF]) {
        if (s.outOfSvg.length) failures.push(`out of svg: ${s.outOfSvg.map((b) => b.text).join(' | ')}`);
        if (s.overlaps.length) failures.push(`overlap: ${s.overlaps.slice(0, 3).join(' | ')}`);
        if (s.pageOverflow > 0) failures.push(`page overflow ${s.pageOverflow}`);
      }
      results.push({ step, combo: combo.name, entry, visible0: s0.visibleTexts, visibleF: sF.visibleTexts, minFont: Math.min(s0.minFont, sF.minFont), failures });
      await page.close();
    }
  }
}
await browser.close();
writeFileSync(`${outDir}/report.json`, JSON.stringify(results, null, 2));
const bad = results.filter((r) => r.failures.length);
console.log(`${results.length} states, ${bad.length} failing`);
for (const r of bad) console.log(`s${r.step} ${r.combo} ${r.entry}: ${r.failures.join(' ; ')}`);
console.log('min font overall:', Math.min(...results.map((r) => r.minFont)));
