// ML-26 entry matrix: ML 05 Step 6, direct vs previous-step entry, en/zh desktop + zh 390px.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const origin = process.env.BASE ?? 'http://localhost:4323';
const base = `${origin}/learning-sglang/ml-sys/ch/05-distributed-serving/`;
const out = new URL('./ml26-step6-matrix/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });
const combos = [
  { name: 'en-desktop', lang: 'en', tab: {} },
  { name: 'zh-desktop', lang: 'zh', tab: {} },
  { name: 'zh-390', lang: 'zh', tab: { width: 390, height: 844, mobile: true } },
];

const probe = `(() => {
  const fig = document.querySelector('figure.viz');
  const svg = fig.querySelector('svg');
  const texts = [...svg.querySelectorAll('text')].filter((el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const style = getComputedStyle(node);
      if (style.visibility === 'hidden' || Number(style.opacity) < 0.01) return false;
    }
    return true;
  });
  const svgRect = svg.getBoundingClientRect();
  const vb = svg.viewBox.baseVal;
  const scale = svgRect.width / vb.width;
  let minFont = Infinity, overlap = 0, out = 0;
  const boxes = texts.map((el) => {
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * scale);
    return el.getBoundingClientRect();
  });
  for (let i = 0; i < boxes.length; i++) {
    const a = boxes[i];
    if (a.left < svgRect.left - 1 || a.right > svgRect.right + 1) out++;
    for (let j = i + 1; j < boxes.length; j++) {
      const b = boxes[j];
      if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) overlap++;
    }
  }
  return {
    step: fig.dataset.animationStep,
    phase: fig.dataset.animationPhase,
    finalPhase: fig.dataset.animationFinalPhase,
    counter: document.querySelector('.counter')?.textContent?.replace(/\\s/g, '') ?? '',
    caption: document.querySelector('.caption')?.textContent?.replace(/\\s+/g, ' ').trim() ?? '',
    language: document.documentElement.dataset.lang,
    texts: texts.map((el) => el.textContent).join('|'),
    minFont: Math.round(minFont * 1000) / 1000,
    overlap,
    out,
    pageOverflow: document.documentElement.scrollWidth - innerWidth,
  };
})()`;

const browser = await launch({ port: 0 });
const failures = [];
const states = [];
const finals = {};
const check = (condition, message) => { if (!condition) failures.push(message); };
try {
  for (const combo of combos) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab(combo.tab);
      const name = `${combo.name}-${entry}`;
      await page.goto(base);
      await page.evaluate(`localStorage.setItem('lang', '${combo.lang}')`);
      await page.goto(`${base}?step=${entry === 'direct' ? 6 : 5}`);
      await sleep(1200);
      if (entry === 'previous') { await page.press('ArrowRight'); await sleep(1200); }
      const early = await page.evaluate(probe);
      states.push({ name, moment: 'early', ...early });
      check(early.step === '5' && early.counter === '06/08', `${name}: wrong early identity ${early.step} ${early.counter}`);
      check(early.phase === '1', `${name}: early phase ${early.phase}, want 1`);
      check(early.language === combo.lang, `${name}: wrong language ${early.language}`);
      check(!early.texts.includes('NODE 0 · LEADER'), `${name}: leader appeared before phase 2`);

      await sleep(5000);
      const final = await page.evaluate(probe);
      states.push({ name, moment: 'final', ...final });
      check(final.step === '5' && final.counter === '06/08', `${name}: wrong final identity`);
      check(final.phase === final.finalPhase && final.phase === '5', `${name}: phase ${final.phase} != final 5`);
      for (const text of [
        'NODE 0 · LEADER', 'local ZMQ', 'torch distributed',
        combo.lang === 'zh' ? 'rank 0 给 worker 派活' : 'rank 0 · assigns work',
        combo.lang === 'zh' ? '跨 rank 交接' : 'cross-rank handoff',
      ]) {
        check(final.texts.includes(text), `${name}: missing ${text}`);
      }
      for (let rank = 0; rank < 8; rank++) check(final.texts.includes(`r${rank}`), `${name}: missing worker r${rank}`);
      const outputLabel = combo.name === 'zh-390' ? 'RANK 0 → NODE 0 HTTP' : combo.lang === 'zh' ? 'rank 0 送出新 token ID' : 'rank 0 sends new token IDs';
      check(final.texts.includes(outputLabel), `${name}: wrong rank-zero output label`);
      check(final.caption.includes(combo.lang === 'zh' ? 'HTTP 路径发送 SSE delta' : 'HTTP path sends SSE deltas'), `${name}: caption does not name the HTTP SSE sender`);
      if (combo.lang === 'en') check(!final.texts.includes('scheduler'), `${name}: unglossed scheduler remains on the English stage`);
      else check(!final.caption.includes('调度器') && !final.texts.includes('调度器'), `${name}: unglossed 调度器 remains on the Chinese stage`);
      check(final.minFont >= 10, `${name}: minimum font ${final.minFont}`);
      check(final.overlap === 0 && final.out === 0 && final.pageOverflow <= 0, `${name}: overlap=${final.overlap} svgOut=${final.out} pageOverflow=${final.pageOverflow}`);
      if (finals[combo.name] && finals[combo.name] !== final.texts) failures.push(`${name}: final state differs between entries`);
      finals[combo.name] ??= final.texts;
      writeFileSync(`${out}${name}-final.png`, await page.screenshot());
      await page.close();
    }
  }
} finally {
  await browser.close();
}
const report = { failures, stateCount: states.length, states };
writeFileSync(`${out}report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ failures, stateCount: states.length }, null, 2));
process.exit(failures.length ? 1 : 0);
