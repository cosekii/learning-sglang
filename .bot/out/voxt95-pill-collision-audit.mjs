// Voxt-95: floating-pill step 3, Chinese phone. The bottom "单行：max(一行, 文字) + 40"
// line and the LoopProgress "循环" badge must not intersect, for both entries (direct
// ?step=3 and previous-step ArrowRight) and all four phases.
// usage: node .bot/out/voxt95-pill-collision-audit.mjs [baseUrl]
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4389/learning-sglang').replace(/\/$/, '');
const url = (step) => `${base}/voxt/ch/floating-pill/?step=${step}`;
const OUT = new URL('./voxt95-pill-collision-audit/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const PHASES = [0, 1, 2, 3];

const SNAP = `(() => {
  const svg = document.querySelector('figure.viz svg');
  const steps = document.querySelector('[data-animation-step]');
  const vis = (el) => {
    const r = el.getBoundingClientRect();
    if (!r.width || !r.height) return false;
    for (let n = el; n instanceof Element; n = n.parentElement) {
      const s = getComputedStyle(n);
      if (s.display === 'none' || s.visibility === 'hidden' || Number(s.opacity) === 0) return false;
    }
    return true;
  };
  const box = (el) => { const r = el.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height, right: r.right, bottom: r.bottom }; };
  const texts = [...svg.querySelectorAll('text')].filter((t) => vis(t) && t.textContent.trim());
  const loops = texts.find((t) => t.classList.contains('loops')) ?? null;
  const detail = texts.find((t) => t.textContent.includes('单行：max')) ?? null;
  const footnotes = texts.filter((t) => t.classList.contains('footnote'));
  const inter = (a, b) => {
    if (!a || !b) return null;
    const l = Math.max(a.x, b.x), r = Math.min(a.right, b.right);
    const t = Math.max(a.y, b.y), bt = Math.min(a.bottom, b.bottom);
    return { w: Math.max(0, r - l), h: Math.max(0, bt - t) };
  };
  const loop = loops ? box(loops) : null;
  const det = detail ? box(detail) : null;
  return {
    step: steps ? +steps.dataset.animationStep : null,
    phase: steps ? +steps.dataset.animationPhase : null,
    finalPhase: steps ? +steps.dataset.animationFinalPhase : null,
    loopText: loops?.textContent.trim() ?? null,
    detailText: detail?.textContent.trim() ?? null,
    footnoteTexts: footnotes.map((t) => t.textContent.trim()),
    loop, det,
    overlapLoopDetail: inter(loop, det),
    footnotesOverlapLoop: footnotes.map((t) => inter(box(t), loop)),
    minFont: Math.min(...texts.map((t) => parseFloat(getComputedStyle(t).fontSize))),
    pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()`;

const gotoPhase = async (page, want) => {
  for (let i = 0; i < 120; i++) {
    const p = await page.evaluate(`+document.querySelector('[data-animation-step]').dataset.animationPhase`);
    if (p === want) { await sleep(260); return true; }
    await sleep(80);
  }
  return false;
};

const browser = await launch({ port: 9361 });
const report = { base, url: url(3), checks: 0, failures: [], states: [] };

for (const entry of ['direct', 'previous']) {
  for (const phase of PHASES) {
    const page = await browser.tab({ width: 390, height: 844, mobile: true });
    await page.evaluate(`localStorage.setItem('lang', 'zh')`).catch(() => {});
    if (entry === 'previous') {
      await page.goto(url(2));
      await page.evaluate(`localStorage.setItem('lang', 'zh')`).catch(() => {});
      await page.goto(url(2));
      await sleep(900);
      await page.press('ArrowRight');
    } else {
      await page.goto(url(3));
      await page.evaluate(`localStorage.setItem('lang', 'zh')`).catch(() => {});
      await page.goto(url(3));
    }
    await sleep(300);
    const ok = await gotoPhase(page, phase);
    if (!ok) report.failures.push({ entry, phase, issue: 'phase never reached' });
    const snap = await page.evaluate(SNAP);
    writeFileSync(new URL(`zh-390-${entry}-p${phase}.png`, OUT), await page.screenshot());
    const ov = snap.overlapLoopDetail;
    report.checks++;
    if (snap.step !== 2) report.failures.push({ entry, phase, issue: `wrong step ${snap.step}` });
    if (snap.phase !== phase) report.failures.push({ entry, phase, issue: `wrong phase ${snap.phase}` });
    if (snap.loopText !== '循环') report.failures.push({ entry, phase, issue: `loop label ${JSON.stringify(snap.loopText)}` });
    if (!snap.detailText || !snap.detailText.includes('单行：max(一行, 文字) + 40')) report.failures.push({ entry, phase, issue: `detail text ${JSON.stringify(snap.detailText)}` });
    if (!ov || (ov.w > 0.01 && ov.h > 0.01)) report.failures.push({ entry, phase, issue: `loop/detail overlap ${JSON.stringify(ov)}` });
    for (const f of snap.footnotesOverlapLoop) {
      if (f && f.w > 0.01 && f.h > 0.01) report.failures.push({ entry, phase, issue: `footnote/loop overlap ${JSON.stringify(f)}` });
    }
    if (snap.pageOverflow > 1) report.failures.push({ entry, phase, issue: `page overflow ${snap.pageOverflow}` });
    report.states.push({ entry, phase, ...snap });
    await page.close();
  }
}

writeFileSync(new URL('report.json', OUT), JSON.stringify(report, null, 2));
console.log(JSON.stringify({ checks: report.checks, failures: report.failures }, null, 2));
await browser.close();
process.exit(report.failures.length ? 1 : 0);
