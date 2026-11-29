// Lane k1: k2 ML 16 mechanism matrix, Steps 1-6 (per-step phase animations).
// Per step: en desktop 1440x900, zh desktop, zh 390px; entries: direct ?step=N, previous (?step=N-1 -> ArrowRight).
// Per state: counter/phase identity, visible-text count grows from phase 0 to final,
// min visible font size, SVG text out-of-bounds, text-on-text overlaps, page overflow; PNG per state.
import { writeFileSync, mkdirSync } from 'node:fs';
import { launch, sleep } from '/Users/shuohuang/code/hmz-work/ls-k2-1128-173837/scripts/lib/browser.mjs';

const base = 'http://localhost:4321/learning-sglang/ml-sys/ch/16-engineering-practice/';
const outDir = '/Users/shuohuang/code/hmz-work/ls-k2-1128-173837/.bot/out/ml16-steps1-6-audit';
const FINALS = [4, 3, 3, 3, 3, 4];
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
    cards: svg.parentElement.querySelectorAll('[data-card]').length,
    opaqueCards: [...svg.parentElement.querySelectorAll('[data-card]')].filter((g) => Number(getComputedStyle(g).opacity) > 0.95).length,
    currentCard: [...svg.parentElement.querySelectorAll('[data-card]')].findIndex((g) => g.querySelector('rect')?.getAttribute('stroke-width') === '3'),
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

const browser = await launch({ port: 9472 });
const results = [];
for (let step = 1; step <= 6; step++) {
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
      await sleep(600);
      const final = await page.evaluate(STATE);
      writeFileSync(`${outDir}/s${step}-${combo.name}-${entry}-p${finalPhase}.png`, await page.screenshot());
      results.push({ step, combo: combo.name, entry, ok0, okFinal, earlyTexts: early.visibleTexts, earlyCards: early.opaqueCards, final });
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
  const pass = f.counter === `0${r.step} / 06` && f.step === String(r.step - 1) && f.final === String(finalPhase)
    && r.ok0 && r.okFinal && f.phase === String(finalPhase) && f.opaqueCards === f.cards && f.opaqueCards > r.earlyCards
    && f.outOfSvg.length === 0 && f.overlaps.length === 0 && f.pageOverflow === 0 && f.minFont >= 10;
  if (!pass) fail++;
  console.log(`${pass ? 'PASS' : 'FAIL'} s${r.step} ${r.combo} ${r.entry} · counter=${f.counter} cards ${r.earlyCards}->${f.opaqueCards}/${f.cards} texts ${r.earlyTexts}->${f.visibleTexts} minFont=${f.minFont} out=${f.outOfSvg.length} ovl=${f.overlaps.length} pg=${f.pageOverflow}`);
  if (!pass) console.log('   ', JSON.stringify({ out: f.outOfSvg, overlaps: f.overlaps }));
}
process.exit(fail ? 1 : 0);
