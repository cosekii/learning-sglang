// Lane k1: Omni-24/73 direct/previous-entry mechanism matrix for Omni 03.
import { writeFileSync, mkdirSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4361/learning-sglang/omni/ch/03-request-binding/').replace(/\/$/, '');
const outDir = process.env.OUT || '.bot/out/omni24-cleanup-audit';
const STEPS = (process.env.STEPS || '3,5').split(',').map(Number);
const FINALS = { 3: 2, 4: 4, 5: 6, 6: 5 };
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
  const cleanupPanel = svg.querySelector('[data-abort-panel="1"]')?.getBoundingClientRect();
  const cleanupOut = cleanupPanel ? ['comm-cleanup'].flatMap((name) => {
    const el = svg.querySelector('[data-abort="' + name + '"]');
    if (!el) return [];
    const r = el.getBoundingClientRect();
    return r.left < cleanupPanel.left || r.right > cleanupPanel.right || r.top < cleanupPanel.top || r.bottom > cleanupPanel.bottom ? [name] : [];
  }) : [];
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
    caption: document.querySelector('.caption')?.textContent.replace(/\\s+/g, ' ').trim() || '',
    visibleTexts: visible.length,
    stageText: visible.map((t) => t.textContent).join('|'),
    minFont: Math.round(minFont * 1000) / 1000,
    outOfSvg: out, cleanupOut, overlaps,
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
      { name: 'zh-360', lang: 'zh', vp: { width: 360, height: 780, mobile: true } },
      { name: 'zh-390', lang: 'zh', vp: { width: 390, height: 844, mobile: true } },
      { name: 'zh-430', lang: 'zh', vp: { width: 430, height: 932, mobile: true } },
    ]) {
      for (const entry of ['direct', 'previous']) {
        const page = await browser.tab(combo.vp);
        await page.goto(entry === 'direct' ? `${base}?step=${step}` : `${base}?step=${step - 1}`);
        await setLang(page, combo.lang);
        await page.evaluate(`(() => { localStorage.setItem('deep', '0'); const button = document.querySelector('button.deep'); if (button?.getAttribute('aria-expanded') === 'true') button.click(); })()`);
        await sleep(350);
        if (entry === 'previous') { await sleep(600); await page.press('ArrowRight'); await sleep(600); }
        const ok0 = await waitPhase(page, step, 0);
        const early = await page.evaluate(STATE);
        writeFileSync(`${outDir}/s${step}-${combo.name}-${entry}-p0.png`, await page.screenshot());
        const okFinal = await waitPhase(page, step, finalPhase);
        await sleep(450);
        const final = await page.evaluate(STATE);
        writeFileSync(`${outDir}/s${step}-${combo.name}-${entry}-p${finalPhase}.png`, await page.screenshot());
        await page.evaluate(`(() => { const button = document.querySelector('button.deep'); if (button?.getAttribute('aria-expanded') !== 'true') button?.click(); })()`);
        await sleep(500);
        const deep = await page.evaluate(`(() => {
          const body = document.querySelector('.deep-body');
          return {
            expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'),
            text: body?.textContent.replace(/\\s+/g, ' ').trim() || '',
            overflow: body ? body.scrollWidth - body.clientWidth : null,
            katexErrors: body?.querySelectorAll('.katex-error').length || 0,
            rawMath: body?.textContent.includes('$$') || false,
            focusInside: !!document.querySelector('.deep-panel')?.contains(document.activeElement),
          };
        })()`);
        writeFileSync(`${outDir}/s${step}-${combo.name}-${entry}-deep.png`, await page.screenshot());
        results.push({ step, combo: combo.name, entry, ok0, okFinal, early, final, deep });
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
  const required = r.step === 3 ? (r.combo === 'en-desktop'
    ? ["comm.cleanup(A) = clean A's data"]
    : ['comm.cleanup(A) = 清理 A 的数据'])
    : r.step === 4 ? ['merged = {audio: A0, text: A1}', 'partial_results[A]=—']
    : r.step === 5 ? ['confirmed closes = 3 / 3', 'sessions[S] = opening 8', '7 ≠ 8 → stale · rejected'] : [];
  const mechanism = required.every((text) => f.stageText.includes(text)) && f.stageText !== r.early.stageText;
  const captionRequired = r.step === 3 ? [r.combo === 'en-desktop'
    ? "Both copies clean A's data and remember the cancellation, so use a fresh id."
    : '两份都清理 A 的数据并记住取消，所以要换新 id。'] : [];
  const captionPass = captionRequired.every((text) => f.caption.includes(text));
  const forbidden = r.step === 3 ? ['buffer shown to receiver', "until receiver's last reply", '给接收方看的缓冲区', '等接收方最后回复再释放'] : [];
  const forbiddenPass = forbidden.every((text) => !f.stageText.includes(text));
  const deepRequired = r.step === 3 ? ['comm.cleanup', 'cleanup_requested', r.combo === 'en-desktop' ? 'terminal ACK' : '终态 ACK', r.combo === 'en-desktop' ? 'Communication cleanup details · not drawn' : '通信清理细节，本步未画', 'engine.py:839-881', 'engine.py:1210-1264'] : [];
  const deepPass = r.deep.expanded === 'true' && r.deep.overflow === 0 && r.deep.katexErrors === 0
    && !r.deep.rawMath && r.deep.focusInside && deepRequired.every((text) => r.deep.text.includes(text));
  const counter = `${String(r.step).padStart(2, '0')} / ${String(TOTAL).padStart(2, '0')}`;
  const pass = f.counter === counter && f.step === String(r.step - 1) && f.final === String(FINALS[r.step])
    && r.early.step === String(r.step - 1) && r.early.phase === '0'
    && r.ok0 && r.okFinal && f.phase === String(FINALS[r.step]) && f.visibleTexts >= r.early.visibleTexts && mechanism
    && f.outOfSvg.length === 0 && f.cleanupOut.length === 0 && f.overlaps.length === 0 && f.pageOverflow === 0 && f.minFont >= 10 && deepPass && captionPass && forbiddenPass;
  if (!pass) fail++;
  console.log(`${pass ? 'PASS' : 'FAIL'} s${r.step} ${r.combo} ${r.entry} · counter=${f.counter} texts ${r.early.visibleTexts}->${f.visibleTexts} mechanism=${mechanism} minFont=${f.minFont} out=${f.outOfSvg.length} card=${f.cleanupOut.length} ovl=${f.overlaps.length} pg=${f.pageOverflow} deep=${deepPass} caption=${captionPass} terms=${forbiddenPass}`);
  if (!pass) console.log('   ', JSON.stringify({ out: f.outOfSvg, overlaps: f.overlaps, required, deepRequired, deep: { overflow: r.deep.overflow, expanded: r.deep.expanded, focusInside: r.deep.focusInside } }));
}
process.exit(fail ? 1 : 0);
