// Lane k1: Omni-24 direct/previous-entry mechanism matrix for Omni 03.
import { writeFileSync, mkdirSync } from 'node:fs';
import { launch, sleep } from '/Users/shuohuang/code/hmz-work/ls-k1-1129-130001/scripts/lib/browser.mjs';

const base = 'http://localhost:4361/learning-sglang/omni/ch/03-request-binding/';
const outDir = '/Users/shuohuang/code/hmz-work/ls-k1-1129-130001/.bot/out/omni24-cleanup-audit';
const STEPS = [5];
const FINALS = { 4: 4, 5: 6, 6: 5 };
const TOTAL = 5;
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
    boxes.push({ x0: r.x, y0: r.y, x1: r.x + r.width, y1: r.y + r.height, text: t.textContent.slice(0, 32) });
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
    stageText: visible.map((t) => t.textContent).join('|'),
    minFont: Math.round(minFont * 1000) / 1000,
    outOfSvg: out, overlaps,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()`;

const waitPhase = async (page, step, target, timeout = 24000) => {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    const identity = await page.evaluate(`(() => { const root = document.querySelector('[data-animation-step]'); return [root?.getAttribute('data-animation-step'), root?.getAttribute('data-animation-phase')]; })()`);
    if (identity[0] === String(step - 1) && identity[1] === String(target)) return true;
    await sleep(60);
  }
  return false;
};
const setLang = (page, lang) =>
  page.evaluate(`document.documentElement.dataset.lang = '${lang}'; window.dispatchEvent(new CustomEvent('langchange', { detail: '${lang}' }))`);

const browser = await launch({ port: 9471 });
const results = [];
try {
  for (const step of STEPS) {
    const finalPhase = FINALS[step];
    for (const combo of [
      { name: 'en-desktop', lang: 'en', vp: {} },
      { name: 'zh-desktop', lang: 'zh', vp: {} },
      { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
    ]) {
      for (const entry of ['direct', 'previous']) {
        const page = await browser.tab(combo.vp);
        await page.goto(entry === 'direct' ? `${base}?step=${step}` : `${base}?step=${step - 1}`);
        await setLang(page, combo.lang);
        if (entry === 'previous') { await sleep(600); await page.press('ArrowRight'); await sleep(600); }
        const ok0 = await waitPhase(page, step, 0);
        const early = await page.evaluate(STATE);
        writeFileSync(`${outDir}/s${step}-${combo.name}-${entry}-p0.png`, await page.screenshot());
        const okFinal = await waitPhase(page, step, finalPhase);
        await sleep(450);
        const final = await page.evaluate(STATE);
        writeFileSync(`${outDir}/s${step}-${combo.name}-${entry}-p${finalPhase}.png`, await page.screenshot());
        results.push({ step, combo: combo.name, entry, ok0, okFinal, early, final });
        await page.close();
      }
    }
  }
} finally {
  await browser.close();
}
writeFileSync(`${outDir}/report.json`, JSON.stringify(results, null, 2));
let fail = 0;
for (const r of results) {
  const f = r.final;
  const required = r.step === 4 ? ['merged = {audio: A0, text: A1}', 'partial_results[A]=—']
    : r.step === 5 ? ['confirmed closes = 3 / 3', 'sessions[S] = opening 8', '7 ≠ 8 → stale · rejected'] : [];
  const mechanism = required.every((text) => f.stageText.includes(text)) && f.stageText !== r.early.stageText;
  const counter = `${String(r.step).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;
  const pass = f.counter === counter && f.step === String(r.step - 1) && f.final === String(FINALS[r.step])
    && r.early.step === String(r.step - 1) && r.early.phase === '0'
    && r.ok0 && r.okFinal && f.phase === String(FINALS[r.step]) && f.visibleTexts >= r.early.visibleTexts && mechanism
    && f.outOfSvg.length === 0 && f.overlaps.length === 0 && f.pageOverflow === 0 && f.minFont >= 10;
  if (!pass) fail++;
  console.log(`${pass ? 'PASS' : 'FAIL'} s${r.step} ${r.combo} ${r.entry} · counter=${f.counter} texts ${r.early.visibleTexts}->${f.visibleTexts} mechanism=${mechanism} minFont=${f.minFont} out=${f.outOfSvg.length} ovl=${f.overlaps.length} pg=${f.pageOverflow}`);
  if (!pass) console.log('   ', JSON.stringify({ out: f.outOfSvg, overlaps: f.overlaps, required }));
}
process.exit(fail ? 1 : 0);
