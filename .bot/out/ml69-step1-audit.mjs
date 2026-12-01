// ML-69: every Step 1 phase reveals one more card; the last phase shows all four.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4324/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/ml69-step1';
const combos = [
  { lang: 'en', width: 1440, height: 900 },
  { lang: 'zh', width: 1440, height: 900 },
  { lang: 'zh', width: 390, height: 1000 },
];
const states = [];
const failures = [];
const check = (condition, message) => { if (!condition) failures.push(message); };
mkdirSync(out, { recursive: true });

let browser;
try {
  browser = await launch({ width: 1440, height: 900 });
  for (const combo of combos) {
    const expected = combo.lang === 'zh'
      ? ['权重 v0', '256 个回答', '逐个打分', '训练 → v1']
      : ['WEIGHTS v0', '256 ANSWERS', 'SCORE EACH', 'TRAIN → v1'];
    const page = await browser.tab({ width: combo.width, height: combo.height, mobile: combo.width === 390 });
    const url = `${base}/ml-sys/ch/06-slime-rollout-loop/?step=1`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${combo.lang}'); localStorage.setItem('deep', '0')`);
    await page.goto(url);
    await sleep(400);
    for (let phase = 0; phase <= 3; phase++) {
      for (let i = 0; i < 180; i++) {
        if (await page.evaluate(`document.querySelector('.viz')?.getAttribute('data-animation-phase')`) === String(phase)) break;
        await sleep(50);
      }
      await sleep(500);
      const state = await page.evaluate(`(() => {
        const expected = ${JSON.stringify(expected)};
        const root = document.querySelector('.viz');
        const svg = root?.querySelector('svg');
        if (!root || !svg) return { missing: true };
        const opacity = (el) => {
          let value = 1;
          for (let node = el; node && node !== svg; node = node.parentElement) {
            const style = getComputedStyle(node);
            if (style.display === 'none' || style.visibility === 'hidden') return 0;
            value *= Number(style.opacity);
          }
          return value;
        };
        const texts = [...svg.querySelectorAll('text')].filter((el) => el.textContent.trim() && opacity(el) >= 0.90);
        const visibleCards = expected.filter((title) => texts.some((el) => el.textContent.trim() === title));
        const boxes = texts.map((el) => ({ el, rect: el.getBoundingClientRect() }));
        const overlaps = [];
        for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
          const a = boxes[i].rect, b = boxes[j].rect;
          if (Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1) {
            overlaps.push([boxes[i].el.textContent.trim(), boxes[j].el.textContent.trim()]);
          }
        }
        const svgRect = svg.getBoundingClientRect();
        const overflow = boxes.filter(({ rect }) => rect.left < svgRect.left - 1 || rect.right > svgRect.right + 1).map(({ el }) => el.textContent.trim());
        const sizes = texts.map((el) => {
          const ctm = el.getScreenCTM();
          return ctm ? parseFloat(getComputedStyle(el).fontSize) * Math.hypot(ctm.b, ctm.d) : 0;
        });
        return {
          step: Number(root.getAttribute('data-animation-step')) + 1,
          phase: Number(root.getAttribute('data-animation-phase')),
          finalPhase: Number(root.getAttribute('data-animation-final-phase')),
          counter: document.querySelector('.counter')?.textContent.trim().replace(/\s+/g, ' '),
          visibleCards, overlaps, overflow,
          minFont: sizes.length ? Math.min(...sizes) : 0,
          pageOverflow: document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
        };
      })()`);
      const name = `s1-${combo.lang}-${combo.width}-p${phase}`;
      check(!state.missing, `${name}: viz missing`);
      if (!state.missing) {
        check(state.step === 1 && state.phase === phase && state.finalPhase === 3 && state.counter === '01 / 08', `${name}: wrong identity`);
        check(state.visibleCards.length === phase + 1, `${name}: expected ${phase + 1} cards, got ${state.visibleCards.length}: ${state.visibleCards.join(' | ')}`);
        check(expected.slice(0, phase + 1).every((title) => state.visibleCards.includes(title)), `${name}: wrong visible sequence: ${state.visibleCards.join(' | ')}`);
        if (phase === 3) check(expected.every((title) => state.visibleCards.includes(title)), `${name}: final phase must show all four cards`);
        check(state.minFont >= 10, `${name}: minimum font ${state.minFont}`);
        check(!state.overlaps.length && !state.overflow.length && !state.pageOverflow, `${name}: geometry failed ${JSON.stringify({ overlaps: state.overlaps, overflow: state.overflow, pageOverflow: state.pageOverflow })}`);
      }
      const record = { name, ...combo, ...state };
      if (phase === 3) {
        record.png = `${name}.png`;
        writeFileSync(join(out, record.png), await page.screenshot());
      }
      states.push(record);
    }
    await page.close();
  }
} finally {
  browser?.close();
}

const summary = {
  states: states.length,
  minFont: states.length ? Math.min(...states.map((state) => state.minFont || 0)) : 0,
  finalCardCounts: states.filter((state) => state.phase === 3).map((state) => state.visibleCards?.length || 0),
  failures,
};
writeFileSync(join(out, 'report.json'), JSON.stringify({ base, summary, states }, null, 2) + '\n');
console.log(JSON.stringify({ summary, report: join(out, 'report.json') }, null, 2));
if (failures.length) process.exit(1);
