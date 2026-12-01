// Lane k1: Omni-02 Chapter 3 desktop font audit, every phase in English and Chinese.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE ?? 'http://localhost:4353/learning-sglang').replace(/\/$/, '');
const chapter = `${base}/omni/ch/03-request-binding/`;
const outDir = new URL('./omni02-ch03-desktop-baseline/', import.meta.url).pathname;
const FINALS = [3, 2, 2, 4, 6];
mkdirSync(outDir, { recursive: true });

const STATE = `(() => {
  const root = document.querySelector('[data-animation-step]');
  const svg = document.querySelector('.canvas svg');
  const srect = svg.getBoundingClientRect();
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    let opacity = 1;
    for (let node = el; node && node !== svg; node = node.parentElement) opacity *= Number(getComputedStyle(node).opacity);
    return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== 'hidden' && opacity > 0.05;
  };
  const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && visible(el));
  let minFont = Infinity;
  const boxes = texts.map((el) => {
    const r = el.getBoundingClientRect();
    minFont = Math.min(minFont, parseFloat(getComputedStyle(el).fontSize) * (srect.width / svg.viewBox.baseVal.width));
    return { x0: r.x, y0: r.y, x1: r.right, y1: r.bottom, text: el.textContent.slice(0, 40) };
  });
  const outOfSvg = boxes.filter((b) => b.x0 < srect.x - 1 || b.x1 > srect.right + 1 || b.y0 < srect.y - 1 || b.y1 > srect.bottom + 1);
  const overlaps = [];
  for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
    const a = boxes[i], b = boxes[j];
    if (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 2 && Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0) > 2) overlaps.push([a.text, b.text]);
  }
  return {
    step: root.getAttribute('data-animation-step'),
    phase: root.getAttribute('data-animation-phase'),
    final: root.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
    language: document.documentElement.dataset.lang,
    minFont: Math.round(minFont * 1000) / 1000,
    exactMinFont: minFont,
    outOfSvg,
    overlaps,
    pageOverflow: document.documentElement.scrollWidth - innerWidth,
  };
})()`;

const waitPhase = async (page, step, target) => {
  for (let i = 0; i < 400; i++) {
    const identity = await page.evaluate(`(() => { const root = document.querySelector('[data-animation-step]'); return [root?.getAttribute('data-animation-step'), root?.getAttribute('data-animation-phase')]; })()`);
    if (identity[0] === String(step - 1) && identity[1] === String(target)) return true;
    await sleep(60);
  }
  return false;
};

const browser = await launch({ port: 0 });
const failures = [];
const states = [];
try {
  for (const lang of ['en', 'zh']) {
    for (let step = 1; step <= 5; step++) {
      const page = await browser.tab({});
      const url = `${chapter}?step=${step}`;
      await page.goto(url);
      await page.evaluate(`localStorage.setItem('lang', '${lang}'); localStorage.setItem('deep', '0')`);
      await page.goto(url);
      for (let phase = 0; phase <= FINALS[step - 1]; phase++) {
        const ok = await waitPhase(page, step, phase);
        await sleep(450);
        const state = await page.evaluate(STATE);
        const name = `s${step}-${lang}-desktop-p${phase}`;
        states.push({ name, ok, ...state });
        if (!ok || state.step !== String(step - 1) || state.phase !== String(phase) || state.counter !== `0${step} / 05`) failures.push(`${name}: wrong identity`);
        if (state.language !== lang) failures.push(`${name}: wrong language`);
        if (state.minFont < 10) failures.push(`${name}: minimum font ${state.minFont}`);
        if (state.outOfSvg.length || state.overlaps.length || state.pageOverflow > 0) failures.push(`${name}: layout failure`);
        if (phase === FINALS[step - 1]) writeFileSync(`${outDir}s${step}-${lang}-desktop-final.png`, await page.screenshot());
      }
      await page.close();
    }
  }
} finally {
  await browser.close();
}
const report = {
  command: 'BASE=http://localhost:4353/learning-sglang node .bot/out/omni02-ch03-desktop-audit.mjs',
  scope: 'English and Chinese desktop, direct entry, every phase; font and layout only, not full EVAL',
  viewport: { width: 1440, height: 900 },
  failures,
  stateCount: states.length,
  minFont: Math.min(...states.map((state) => state.exactMinFont)),
  states,
};
writeFileSync(`${outDir}report.json`, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ failures, stateCount: states.length, minFont: report.minFont }, null, 2));
process.exit(failures.length ? 1 : 0);
