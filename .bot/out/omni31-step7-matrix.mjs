// Lane k1: Omni-31 map-step matrix for Omni 07 Step 7.
// Combos: en desktop 1440x900, zh desktop, zh 390px; entries: direct ?step=7, previous (?step=6 -> ArrowRight).
// Per combo: phase 0 and final phase states; counter/phase identity; rows revealed 0 -> 4;
// min visible font size; SVG text out-of-bounds and text-on-text overlap checks; PNG per state.
import { writeFileSync, mkdirSync } from 'node:fs';
import { launch, sleep } from '/Users/shuohuang/code/hmz-work/ls-k1-1128-141037/scripts/lib/browser.mjs';

const base = 'http://localhost:4321/learning-sglang/omni/ch/07-shared-gpu-budgets/';
const outDir = '/Users/shuohuang/code/hmz-work/ls-k1-1128-141037/.bot/out/omni31-step7-matrix';
mkdirSync(outDir, { recursive: true });

const STATE = `(() => {
  const root = document.querySelector('[data-animation-step]');
  const svg = document.querySelector('.canvas svg');
  const srect = svg.getBoundingClientRect();
  const texts = [...svg.querySelectorAll('text')].filter((t) => t.textContent.trim());
  const visible = texts.filter((t) => {
    const r = t.getBoundingClientRect();
    const cs = getComputedStyle(t);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && Number(cs.opacity) > 0.05
      && !(t.closest('g') && Number(getComputedStyle(t.closest('g')).opacity) <= 0.05);
  });
  const rows = [...svg.querySelectorAll('[data-map="row"]')];
  const revealedRows = rows.filter((r) => r.getAttribute('stroke-dasharray') === 'none').length;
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
    caption: document.querySelector('.caption')?.textContent.replace(/\\s+/g, ' ').trim(),
    revealedRows,
    glosses: [...svg.querySelectorAll('[data-map="gloss"]')].map((t) => t.textContent),
    now: svg.querySelector('[data-map="now"]')?.textContent,
    minFont: Math.round(minFont * 1000) / 1000,
    outOfSvg: out.length, overlaps,
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()`;

const waitPhase = async (page, target, timeout = 20000) => {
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

const browser = await launch({ port: 9461 });
const results = [];
for (const combo of [
  { name: 'en-desktop', lang: 'en', vp: {} },
  { name: 'zh-desktop', lang: 'zh', vp: {} },
  { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
]) {
  for (const entry of ['direct', 'previous']) {
    const page = await browser.tab(combo.vp);
    await page.goto(entry === 'direct' ? `${base}?step=7` : `${base}?step=6`);
    await setLang(page, combo.lang);
    if (entry === 'previous') { await sleep(400); await page.press('ArrowRight'); await sleep(400); }
    const ok0 = await waitPhase(page, 0);
    const early = await page.evaluate(STATE);
    writeFileSync(`${outDir}/${combo.name}-${entry}-p0.png`, await page.screenshot());
    const okFinal = await waitPhase(page, 4);
    await sleep(400);
    const final = await page.evaluate(STATE);
    writeFileSync(`${outDir}/${combo.name}-${entry}-p4.png`, await page.screenshot());
    results.push({ combo: combo.name, entry, ok0, okFinal, early: { phase: early.phase, rows: early.revealedRows }, final });
    await page.close();
  }
}
await browser.close();
writeFileSync(`${outDir}/report.json`, JSON.stringify(results, null, 2));
let fail = 0;
for (const r of results) {
  const f = r.final;
  const pass = f.counter === '07 / 07' && f.step === '6' && f.final === '4' && r.ok0 && r.okFinal
    && r.early.rows === 0 && f.revealedRows === 4 && f.glosses.length === 4
    && f.outOfSvg === 0 && f.overlaps.length === 0 && f.pageOverflow === 0 && f.minFont >= 10;
  if (!pass) fail++;
  console.log(`${pass ? 'PASS' : 'FAIL'} ${r.combo} ${r.entry} · counter=${f.counter} phase ${r.early.phase}->${f.phase} rows ${r.early.rows}->${f.revealedRows} minFont=${f.minFont} out=${f.outOfSvg} ovl=${f.overlaps.length} pg=${f.pageOverflow}`);
  if (!pass) console.log('   ', JSON.stringify({ overlaps: f.overlaps, now: f.now, caption: f.caption }));
}
process.exit(fail ? 1 : 0);
