import { writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const BASE = 'http://localhost:4332/learning-sglang/voxt/ch/what-home-counted/?step=3';
const browser = await launch({ port: 9337 });
const out = {};

async function probe(name, { width = 1440, height = 900, mobile = false, lang = 'en' }) {
  const page = await browser.tab({ width, height, mobile });
  await page.goto(BASE);
  if (lang === 'zh') { await page.evaluate(`localStorage.setItem('lang','zh')`); await page.goto(BASE); }
  await sleep(300);
  const early = await page.evaluate(`(() => {
    const fig = document.querySelector('figure.viz');
    const texts = [...document.querySelectorAll('svg text')].map(t => t.textContent).filter(Boolean);
    return { step: fig && fig.getAttribute('data-animation-step'), phase: fig && fig.getAttribute('data-animation-phase'),
      hasActivity: texts.some(t => t.includes('activity:days')), hasJson: texts.some(t => t.includes('chars')),
      hasLocalGloss: texts.some(t => t.includes('the day your Mac shows') || t.includes('上显示的日期')),
      hasKeyGloss: texts.some(t => t.includes('named slot') || t.includes('命名格子') || t.includes('一个格子')),
      textCount: texts.length };
  })()`);
  await sleep(4200);
  const final = await page.evaluate(`(() => {
    const fig = document.querySelector('figure.viz');
    const texts = [...document.querySelectorAll('svg text')].map(t => t.textContent).filter(Boolean);
    return { step: fig && fig.getAttribute('data-animation-step'), phase: fig && fig.getAttribute('data-animation-phase'),
      final: fig && fig.getAttribute('data-animation-final-phase'),
      hasActivity: texts.some(t => t.includes('activity:days')), hasJson: texts.some(t => t.includes('chars')),
      hasLocalGloss: texts.some(t => t.includes('the day your Mac shows') || t.includes('上显示的日期')),
      hasKeyGloss: texts.some(t => t.includes('named slot') || t.includes('命名格子') || t.includes('一个格子')),
      textCount: texts.length };
  })()`);
  out[name] = { early, final };
  await page.close();
}

await probe('en1440-direct', { lang: 'en' });
await probe('zh1440-direct', { lang: 'zh' });
await probe('zh390-direct', { width: 390, height: 844, mobile: true, lang: 'zh' });
browser.close();
writeFileSync('.bot/out/voxt22-step3-eval/probe.json', JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
