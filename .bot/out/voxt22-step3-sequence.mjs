import { writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4329/learning-sglang/voxt/ch/what-home-counted/';
const OUT = '.bot/out/voxt22-step3-eval';
const browser = await launch({ port: 9334 });

const state = (page) => page.evaluate(`(() => {
  const fig = document.querySelector('figure.viz');
  const texts = [...document.querySelectorAll('svg text')].map(t => t.textContent).filter(Boolean);
  const c = document.querySelector('.counter');
  return {
    counter: c ? c.textContent.replace(/\\s+/g, ' ').trim() : null,
    step: fig && fig.getAttribute('data-animation-step'),
    phase: fig && fig.getAttribute('data-animation-phase'),
    hasJson: texts.some(t => t.includes('chars')),
    hasLegend: texts.some(t => t.includes('blue:') || t.includes('蓝色')),
  };
})()`);

async function waitPhase(page, step, phase, ms = 9000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await state(page);
    if (s.step === step && s.phase === String(phase)) return s;
    await sleep(20);
  }
  throw new Error('timeout phase ' + phase + ' ' + JSON.stringify(await state(page)));
}

async function run(name, { width = 1440, height = 900, mobile = false, lang = 'en', prev = false }) {
  const page = await browser.tab({ width, height, mobile });
  if (lang === 'zh') { await page.goto(BASE + '?step=2'); await page.evaluate(`localStorage.setItem('lang','zh')`); }
  if (prev) {
    await page.goto(BASE + '?step=2');
    const t0 = Date.now();
    while (Date.now() - t0 < 6000) { if ((await state(page)).step === '1') break; await sleep(20); }
    await page.press('ArrowRight');
  } else {
    await page.goto(BASE + '?step=3');
  }
  const shots = [];
  for (let p = 0; p <= 3; p++) {
    const s = await waitPhase(page, '2', p);
    const buf = await page.screenshot();
    writeFileSync(`${OUT}/seq-${name}-p${p}.png`, buf);
    shots.push({ phase: p, ...s });
  }
  await page.close();
  if (!(shots[0].counter.startsWith('03') && shots[0].counter.includes('06'))) throw new Error(name + ' counter');
  if (shots.some((s) => s.step !== '2')) throw new Error(name + ' step');
  if (shots[0].hasJson !== false || shots[3].hasJson !== true) throw new Error(name + ' json');
  if (!shots[3].hasLegend) throw new Error(name + ' legend missing');
  return shots;
}

const out = {};
for (const [name, opts] of [
  ['en1440-direct', {}],
  ['en1440-prev', { prev: true }],
  ['zh1440-direct', { lang: 'zh' }],
  ['zh1440-prev', { lang: 'zh', prev: true }],
  ['zh390-direct', { width: 390, height: 844, mobile: true, lang: 'zh' }],
  ['zh390-prev', { width: 390, height: 844, mobile: true, lang: 'zh', prev: true }],
]) out[name] = await run(name, opts);
browser.close();
writeFileSync(`${OUT}/sequence.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
