import { writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const BASE = process.env.BASE || 'http://localhost:4329/learning-sglang/voxt/ch/what-home-counted/';
const OUT = '.bot/out/voxt22-step3-eval';
const browser = await launch({ port: 9331 });

const state = (page) => page.evaluate(`(() => {
  const fig = document.querySelector('figure.viz');
  const texts = [...document.querySelectorAll('svg text')].map(t => t.textContent).filter(Boolean);
  const c = document.querySelector('.counter');
  const keyEl = [...document.querySelectorAll('svg text')].find(n => n.textContent.includes('database file') || n.textContent.includes('数据库文件'));
  return {
    counter: c ? c.textContent.replace(/\\s+/g, ' ').trim() : null,
    step: fig && fig.getAttribute('data-animation-step'),
    phase: fig && fig.getAttribute('data-animation-phase'),
    final: fig && fig.getAttribute('data-animation-final-phase'),
    hasJson: texts.some(t => t.includes('chars')),
    hasActivity: texts.some(t => t.includes('activity:days')),
    hasMin: texts.some(t => t.includes('25 min') || t.includes('25 分钟')),
    hasSkip: texts.some(t => t.includes('that has results') || t.includes('有结果的日子')),
    keyRight: keyEl ? (() => { const b = keyEl.getBBox(); return b.x + b.width; })() : null,
  };
})()`);

async function waitFor(page, pred, label, ms = 6000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) {
    const s = await state(page);
    if (pred(s)) return s;
    await sleep(20);
  }
  throw new Error('timeout waiting for ' + label + ' ' + JSON.stringify(await state(page)));
}

async function shot(page, name) {
  const buf = await page.screenshot();
  writeFileSync(`${OUT}/matrix-${name}.png`, buf);
  return createHash('sha256').update(buf).digest('hex').slice(0, 16);
}

async function run(name, { width = 1440, height = 900, mobile = false, lang = 'en', prev = false }) {
  const page = await browser.tab({ width, height, mobile });
  if (lang === 'zh') { await page.goto(BASE + '?step=2'); await page.evaluate(`localStorage.setItem('lang','zh')`); }
  if (prev) {
    await page.goto(BASE + '?step=2');
    await waitFor(page, (s) => s.step === '1', 'step 2');
    await page.press('ArrowRight');
  } else {
    await page.goto(BASE + '?step=3');
  }
  const p0 = await waitFor(page, (s) => s.step === '2' && s.phase === '0', 'phase 0', 8000);
  const p0sha = await shot(page, name + '-p0');
  const pf = await waitFor(page, (s) => s.step === '2' && s.phase === '3', 'phase 3', 8000);
  const pfsha = await shot(page, name + '-pf');
  await page.close();
  if (!(p0.counter.startsWith('03') && p0.counter.includes('06'))) throw new Error(name + ' counter ' + p0.counter);
  if (!(p0.phase === '0' && pf.phase === '3')) throw new Error(name + ' phase ' + p0.phase + '->' + pf.phase);
  if (p0.hasJson !== false || pf.hasJson !== true) throw new Error(name + ' json ' + p0.hasJson + '->' + pf.hasJson);
  if (!pf.hasMin || !pf.hasSkip) throw new Error(name + ' missing 25min/skip');
  if (width === 1440 && !(pf.keyRight != null && pf.keyRight <= 704)) throw new Error(name + ' key line right ' + pf.keyRight + ' > 704');
  if (p0sha === pfsha) throw new Error(name + ' identical frames');
  return { p0: { ...p0, sha: p0sha }, pf: { ...pf, sha: pfsha } };
}

const out = {};
out.en1440_direct = await run('en1440-direct', {});
out.en1440_prev = await run('en1440-prev', { prev: true });
out.zh1440_direct = await run('zh1440-direct', { lang: 'zh' });
out.zh1440_prev = await run('zh1440-prev', { lang: 'zh', prev: true });
out.zh390_direct = await run('zh390-direct', { width: 390, height: 844, mobile: true, lang: 'zh' });
out.zh390_prev = await run('zh390-prev', { width: 390, height: 844, mobile: true, lang: 'zh', prev: true });

const metrics = (page) => page.evaluate(`(() => {
  const fig = document.querySelector('figure.viz');
  const svg = document.querySelector('figure.viz svg');
  const cap = document.querySelector('.controls .caption');
  const ctl = document.querySelector('.controls');
  const key = [...document.querySelectorAll('svg text')].find(n => n.textContent.trim() === 'KEY' || n.textContent.trim() === '图例');
  const mech = [...document.querySelectorAll('svg text')].find(n => n.textContent.includes('chars'));
  const r = (el) => el ? (() => { const b = el.getBoundingClientRect(); return { top: +b.top.toFixed(1), bottom: +b.bottom.toFixed(1) }; })() : null;
  return { step: fig && fig.getAttribute('data-animation-step'), phase: fig && fig.getAttribute('data-animation-phase'),
    docHeight: document.documentElement.scrollHeight, innerHeight: window.innerHeight,
    svg: r(svg), caption: r(cap), controls: r(ctl), legend: r(key), mech: r(mech) };
})()`);

async function vertical(name, { width, lang = 'zh', prev = false }) {
  const page = await browser.tab({ width, height: 844, mobile: true });
  if (lang === 'zh') { await page.goto(BASE + '?step=2'); await page.evaluate(`localStorage.setItem('lang','zh')`); }
  if (prev) {
    await page.goto(BASE + '?step=2');
    await waitFor(page, (s) => s.step === '1', 'step 2');
    await page.press('ArrowRight');
  } else {
    await page.goto(BASE + '?step=3');
  }
  const t0 = Date.now();
  while (Date.now() - t0 < 10000) {
    const s = await metrics(page);
    if (s.step === '2' && s.phase === '3') { await page.close(); return s; }
    await sleep(25);
  }
  await page.close();
  throw new Error('vertical timeout ' + name);
}

out.vertical = {};
for (const w of [360, 390, 430]) {
  for (const prev of [false, true]) {
    const key = `zh-${w}-${prev ? 'prev' : 'direct'}`;
    const s = await vertical(key, { width: w, prev });
    const ok = s.caption && s.caption.top <= s.innerHeight && s.controls && s.controls.top <= s.innerHeight && s.legend && s.legend.bottom <= s.innerHeight && s.mech && s.mech.bottom <= s.innerHeight;
    if (!ok) throw new Error('vertical gate failed ' + key + ' ' + JSON.stringify(s));
    out.vertical[key] = s;
  }
}
for (const prev of [false, true]) {
  const key = `en-390-${prev ? 'prev' : 'direct'}`;
  const s = await vertical(key, { width: 390, lang: 'en', prev });
  const ok = s.caption && s.caption.top <= s.innerHeight && s.controls && s.controls.top <= s.innerHeight && s.legend && s.legend.bottom <= s.innerHeight && s.mech && s.mech.bottom <= s.innerHeight;
  if (!ok) throw new Error('vertical gate failed ' + key + ' ' + JSON.stringify(s));
  out.vertical[key] = s;
}

browser.close();
writeFileSync(`${OUT}/matrix.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify(out, null, 2));
