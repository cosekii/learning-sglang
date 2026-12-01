// Lane k1: reproducible text-vs-card bounds for Omni-80, Omni 08 Step 8.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE ?? 'http://localhost:4353/learning-sglang').replace(/\/$/, '');
const url = `${base}/omni/ch/08-measure-streaming/?step=8`;
const outDir = new URL('./omni80-after/', import.meta.url).pathname;
mkdirSync(outDir, { recursive: true });

const STATE = `(() => {
  const root = document.querySelector('[data-animation-step]');
  const svg = document.querySelector('.canvas svg');
  const cards = [...svg.querySelectorAll('g')].filter((g) => {
    const rect = g.querySelector('rect');
    return rect && rect.getAttribute('y') === '215' && rect.getAttribute('width') === '150';
  }).map((g) => {
    const bounds = g.querySelector('rect').getBoundingClientRect();
    return {
      title: g.querySelector('text')?.textContent ?? '',
      cardWidth: bounds.width,
      texts: [...g.querySelectorAll('text')].map((el) => {
        const box = el.getBoundingClientRect();
        return {
          text: el.textContent,
          textWidth: box.width,
          leftMargin: box.left - bounds.left,
          rightMargin: bounds.right - box.right,
          leftOverflow: Math.max(0, bounds.left - box.left),
          rightOverflow: Math.max(0, box.right - bounds.right),
        };
      }),
    };
  });
  return {
    step: root?.getAttribute('data-animation-step'),
    phase: root?.getAttribute('data-animation-phase'),
    finalPhase: root?.getAttribute('data-animation-final-phase'),
    counter: document.querySelector('.counter')?.textContent.replace(/\s+/g, ' ').trim(),
    cards,
  };
})()`;

const browser = await launch({ port: 0 });
const failures = [];
const states = [];
try {
  const page = await browser.tab({});
  await page.goto(url);
  await page.evaluate(`localStorage.setItem('lang', 'en'); localStorage.setItem('deep', '0')`);
  await page.goto(url);
  for (const phase of [1, 2]) {
    let ready = false;
    for (let i = 0; i < 160; i++) {
      ready = await page.evaluate(`document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step') === '7' && document.querySelector('[data-animation-step]')?.getAttribute('data-animation-phase') === '${phase}'`);
      if (ready) break;
      await sleep(60);
    }
    await sleep(450);
    const state = await page.evaluate(STATE);
    states.push(state);
    if (!ready || state.counter !== '08 / 08' || state.phase !== String(phase)) failures.push(`phase ${phase}: wrong Step 8 identity`);
    if (phase === 2 && state.finalPhase !== '2') failures.push('phase 2: wrong final phase');
    if (state.cards.length !== 4) failures.push(`phase ${phase}: expected four cards, found ${state.cards.length}`);
    for (const card of state.cards) {
      if (!card.texts.length) failures.push(`phase ${phase}: ${card.title || 'untitled'} has no text`);
      for (const item of card.texts) {
        if (item.leftOverflow > 0 || item.rightOverflow > 0) failures.push(`phase ${phase}: ${card.title} / ${item.text} crosses its card`);
      }
    }
    const sameInput = state.cards.find((card) => card.title === 'SAME INPUT');
    if (!sameInput?.texts.some((item) => item.text === 'sampling · in + out')) failures.push(`phase ${phase}: short SAME INPUT label is missing`);
    writeFileSync(`${outDir}s8-en-p${phase}.png`, await page.screenshot());
    if (phase === 2) writeFileSync(`${outDir}s8-en.png`, await page.screenshot());
  }
  await page.close();
} finally {
  await browser.close();
}
const report = {
  command: 'BASE=http://localhost:4353/learning-sglang node .bot/out/omni80-card-bounds.mjs',
  viewport: { width: 1440, height: 900 },
  language: 'en',
  url,
  failures,
  stateCount: states.length,
  states,
};
writeFileSync(`${outDir}report.json`, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ failures, stateCount: states.length }, null, 2));
process.exit(failures.length ? 1 : 0);
