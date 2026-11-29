// Lane k1: Omni-13/27/35 mechanism matrix for Omni 09 Steps 1-7 (per-step phase animations).
// Per step: en desktop 1440x900, zh desktop, zh 390px; entries: direct ?step=N, previous (?step=N-1 -> ArrowRight).
// Per state: counter/phase identity, visible-text count grows from phase 0 to final,
// min visible font size, SVG text out-of-bounds, text-on-text overlaps, page overflow; PNG per state.
import { writeFileSync, mkdirSync } from 'node:fs';
import { launch, sleep } from '/Users/shuohuang/code/hmz-work/ls-k1-1128-163313/scripts/lib/browser.mjs';

const base = 'http://localhost:4321/learning-sglang/omni/ch/09-ar-stage-optimization/';
const outDir = '/Users/shuohuang/code/hmz-work/ls-k1-1128-163313/.bot/out/omni13-steps1-7-audit';
const FINALS = [3, 3, 3, 3, 3, 3, 4];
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

const waitPhase = async (page, target, timeout = 24000) => {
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

const browser = await launch({ port: 9468 });
const results = [];
for (let step = 1; step <= 7; step++) {
  const finalPhase = FINALS[step - 1];
  for (const combo of [
    { name: 'en-desktop', lang: 'en', vp: {} },
    { name: 'zh-desktop', lang: 'zh', vp: {} },
    { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
  ]) {
    for (const entry of step === 1 ? ['direct'] : ['direct', 'previous']) {
      const page = await browser.tab(combo.vp);
      await page.goto(entry === 'direct' ? `${base}?step=${step}` : `${base}?step=${step - 1}`);
      await setLang(page, combo.lang);
      if (entry === 'previous') { await sleep(600); await page.press('ArrowRight'); await sleep(600); }
      const ok0 = await waitPhase(page, 0);
      const early = await page.evaluate(STATE);
      writeFileSync(`${outDir}/s${step}-${combo.name}-${entry}-p0.png`, await page.screenshot());
      const okFinal = await waitPhase(page, finalPhase);
      await sleep(450);
      const final = await page.evaluate(STATE);
      writeFileSync(`${outDir}/s${step}-${combo.name}-${entry}-p${finalPhase}.png`, await page.screenshot());
      results.push({ step, combo: combo.name, entry, ok0, okFinal, earlyTexts: early.visibleTexts, final });
      await page.close();
    }
  }
}
await browser.close();
writeFileSync(`${outDir}/report.json`, JSON.stringify(results, null, 2));
let fail = 0;
for (const r of results) {
  const f = r.final;
  const finalPhase = FINALS[r.step - 1];
  const pass = f.counter === `0${r.step} / 07` && f.step === String(r.step - 1) && f.final === String(finalPhase)
    && r.ok0 && r.okFinal && f.phase === String(finalPhase) && f.visibleTexts > r.earlyTexts
    && f.outOfSvg.length === 0 && f.overlaps.length === 0 && f.pageOverflow === 0 && f.minFont >= 10;
  if (!pass) fail++;
  console.log(`${pass ? 'PASS' : 'FAIL'} s${r.step} ${r.combo} ${r.entry} · counter=${f.counter} texts ${r.earlyTexts}->${f.visibleTexts} minFont=${f.minFont} out=${f.outOfSvg.length} ovl=${f.overlaps.length} pg=${f.pageOverflow}`);
  if (!pass) console.log('   ', JSON.stringify({ out: f.outOfSvg, overlaps: f.overlaps }));
}
process.exit(fail ? 1 : 0);
