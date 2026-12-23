import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from './lib/browser.mjs';

const BASE = process.env.BASE ?? 'http://localhost:5125/learning-sglang';
const OUT = process.env.OUT ?? '.bot/out/ml13-reduced-motion-audit';
const EXPECT_BROKEN = process.env.EXPECT_BROKEN === '1';
const url = `${BASE}/ml-sys/ch/13-multi-turn-agent-rl/?step=8`;
mkdirSync(OUT, { recursive: true });

const browser = await launch({ port: 0 });
const entries = [];
const failures = [];

const state = (page) => page.evaluate(`(() => ({
  step: Number(document.querySelector('.viz')?.getAttribute('data-animation-step')),
  phase: Number(document.querySelector('.viz')?.getAttribute('data-animation-phase')),
  final: Number(document.querySelector('.viz')?.getAttribute('data-animation-final-phase')),
  reduced: matchMedia('(prefers-reduced-motion: reduce)').matches,
  running: document.getAnimations().filter((animation) => {
    const timing = animation.effect?.getTiming();
    return animation.effect?.target?.closest('.viz svg') && animation.playState === 'running' && Number(timing?.duration ?? 0) > 0;
  }).map((animation) => ({
    duration: animation.effect?.getTiming().duration,
    delay: animation.effect?.getTiming().delay,
    currentTime: animation.currentTime,
  })),
  cards: [...document.querySelectorAll('.viz svg [data-card]')].map((card, index) => ({
    index,
    current: Number(card.querySelector('rect')?.getAttribute('stroke-width')) === 3,
    cells: card.querySelectorAll('[data-cell]').length,
  })),
  text: document.querySelector('.viz svg')?.textContent ?? '',
}))()`);

function check(entry, condition, message) {
  if (!condition) failures.push({ entry, message });
}

const currentCards = (current) => current.cards.filter((card) => card.current).map((card) => card.index);
const sameValues = (actual, expected) => JSON.stringify(actual) === JSON.stringify(expected);

async function save(page, name) {
  writeFileSync(join(OUT, name), await page.screenshot());
}

async function waitFor(page, predicate) {
  for (let i = 0; i < 160; i++) {
    const current = await state(page);
    if (predicate(current)) return current;
    await sleep(25);
  }
  return state(page);
}

try {
  for (const test of [
    { name: 'desktop-initial', width: 1440, height: 900, mobile: false, lang: 'en', shot: 's8-en-1440-reduced.png' },
    { name: 'phone-initial', width: 390, height: 844, mobile: true, lang: 'zh', shot: 's8-zh-390-reduced.png' },
  ]) {
    const page = await browser.tab({ width: test.width, height: test.height, mobile: test.mobile, reducedMotion: true });
    await page.goto(test.lang === 'zh' ? `${url}&lang=zh` : url);
    const current = await waitFor(page, (candidate) => candidate.step === 7 && candidate.reduced && candidate.phase === candidate.final);
    entries.push({ entry: test.name, ...current, text: undefined });
    check(test.name, current.step === 7, `URL identity is step ${current.step + 1}, not Step 8`);
    check(test.name, current.reduced, 'reduced-motion media query is not active');
    check(test.name, current.phase === current.final, `phase ${current.phase} is not final phase ${current.final}`);
    check(test.name, EXPECT_BROKEN ? current.running.length > 0 : current.running.length === 0,
      `${current.running.length} positive-duration animations remain after initial reduced rendering`);
    check(test.name, current.text.includes('S1') && current.text.includes('S2'), 'final padding chain is missing S1 or S2');
    check(test.name, current.text.includes('12') && current.text.includes('mask'), 'final mask record is incomplete');
    check(test.name, sameValues(currentCards(current), [2]), `final current cards ${currentCards(current)} do not identify the attention-mask card`);
    await save(page, test.shot);
    await page.close();
  }

  for (const test of [
    { name: 'desktop-phases', width: 1440, height: 900, mobile: false, lang: 'en' },
    { name: 'phone-phases', width: 390, height: 844, mobile: true, lang: 'zh' },
  ]) {
    const phasePage = await browser.tab({ width: test.width, height: test.height, mobile: test.mobile });
    await phasePage.goto(test.lang === 'zh' ? `${url}&lang=zh` : url);
    const expectedCells = [[19, 0, 0], [24, 0, 0], [24, 12, 0], [24, 12, 12]];
    for (let phase = 0; phase < 4; phase++) {
      const current = await waitFor(phasePage, (candidate) => candidate.step === 7 && candidate.phase === phase);
      const entry = `${test.name}-p${phase}`;
      entries.push({ entry, ...current, text: undefined });
      check(entry, current.step === 7 && current.phase === phase, `URL or phase identity is step ${current.step + 1}, phase ${current.phase}`);
      const expectedCurrent = phase <= 1 ? 0 : phase - 1;
      check(entry, sameValues(currentCards(current), [expectedCurrent]),
        `current cards ${currentCards(current)} do not follow the cells changing in card ${expectedCurrent}`);
      check(entry, sameValues(current.cards.map((card) => card.cells), expectedCells[phase]),
        `cell counts ${current.cards.map((card) => card.cells)} do not match ${expectedCells[phase]}`);
    }
    await phasePage.close();
  }

  const page = await browser.tab({ width: 1440, height: 900 });
  await page.goto(url);
  const before = await waitFor(page, (current) => current.running.length > 0);
  entries.push({ entry: 'toggle-before', ...before, text: undefined });
  check('toggle-before', !before.reduced && before.running.length > 0, 'normal-motion control has no active transition');
  await save(page, 's8-en-1440-toggle-before.png');

  await page.setReducedMotion(true);
  const after = await waitFor(page, (current) => current.reduced && current.phase === current.final);
  entries.push({ entry: 'toggle-to-reduced', ...after, text: undefined });
  check('toggle-to-reduced', after.reduced && after.phase === after.final, 'live reduction did not settle on the final phase');
  check('toggle-to-reduced', EXPECT_BROKEN ? after.running.length > 0 : after.running.length === 0,
    `${after.running.length} positive-duration animations remain after live reduction`);
  await save(page, 's8-en-1440-toggle-after.png');

  await page.setReducedMotion(false);
  const resumed = await waitFor(page, (current) => !current.reduced && current.phase < current.final);
  entries.push({ entry: 'toggle-resumed', ...resumed, text: undefined });
  check('toggle-resumed', !resumed.reduced && resumed.phase < resumed.final, 'normal motion did not restart its phase sequence');

  await page.setReducedMotion(true);
  const reducedAgain = await waitFor(page, (current) => current.reduced && current.phase === current.final);
  entries.push({ entry: 'toggle-reduced-again', ...reducedAgain, text: undefined });
  check('toggle-reduced-again', EXPECT_BROKEN ? reducedAgain.running.length > 0 : reducedAgain.running.length === 0,
    `${reducedAgain.running.length} positive-duration animations remain after the second reduction`);
  await page.close();
} finally {
  browser.close();
}

const report = { entries, failures, expectBroken: EXPECT_BROKEN };
writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ out: OUT, entries: entries.map(({ entry, phase, final, running }) => ({ entry, phase, final, running: running.length })), failures }, null, 2));
process.exit(failures.length ? 1 : 0);
