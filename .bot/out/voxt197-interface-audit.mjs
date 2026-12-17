// Focused audit for Voxt-197 Step 3 interface evidence (paperwork-style names for switches and Add term).
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4377/learning-sglang';
const url = `${base}/voxt/ch/personal-dictionary/?step=3`;
const outDir = '.bot/out/voxt197-interface-audit';
mkdirSync(outDir, { recursive: true });
const report = { entries: [], failures: [], checks: 0 };
const ok = (cond, label) => { report.checks++; if (!cond) report.failures.push(label); };

const browser = await launch({ port: 9411 });
const cases = [];
for (const lang of ['en', 'zh']) {
  for (const [name, width, height, mobile] of [['desktop', 1440, 900, false], ['360', 360, 844, true], ['390', 390, 844, true], ['430', 430, 844, true]]) cases.push({ lang, name, width, height, mobile });
}
for (const c of cases) {
  const page = await browser.tab(c.mobile ? { width: c.width, height: c.height, mobile: true } : { width: c.width, height: c.height });
  await page.goto(url);
  await page.evaluate(`localStorage.setItem('lang','${c.lang}')`);
  await page.goto(url);
  await sleep(2600);
  const got = await page.evaluate(`(() => {
    const svg = document.querySelector('svg[role=img]');
    const card = svg.querySelector('[data-source-card]');
    const cr = card.getBoundingClientRect();
    const texts = [...svg.querySelectorAll('text')].filter(el => { const s = getComputedStyle(el); return s.visibility !== 'hidden' && s.display !== 'none' && +s.opacity > 0.05; }).map(el => {
      const r = el.getBoundingClientRect();
      return { t: el.textContent.trim().replace(/\\s+/g, ' '), x: r.x, y: r.y, right: r.right, bottom: r.bottom, w: r.width, h: r.height };
    }).filter(o => o.w > 0 && o.h > 0);
    const overlaps = [];
    for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
      const a = texts[i], b = texts[j];
      const ow = Math.min(a.right, b.right) - Math.max(a.x, b.x);
      const oh = Math.min(a.bottom, b.bottom) - Math.max(a.y, b.y);
      if (ow > 1 && oh > 1) overlaps.push([a.t, b.t]);
    }
    const inCard = texts.filter(o => o.x >= cr.x - 1 && o.x <= cr.right + 1 && o.y >= cr.y - 1 && o.y <= cr.bottom + 1);
    const cardOver = inCard.filter(o => o.right > cr.right + 0.5 || o.x < cr.x - 0.5).map(o => o.t);
    const ctrl = document.querySelector('.controls') || document.querySelector('.step-controls');
    const counter = document.querySelector('.counter')?.textContent.trim() ?? '';
    return {
      step: document.querySelector('[data-animation-step]')?.getAttribute('data-animation-step'),
      finalPhase: document.querySelector('[data-animation-final-phase]')?.getAttribute('data-animation-final-phase'),
      counter, aria: svg.getAttribute('aria-label') || '', caption: document.querySelector('.caption')?.textContent.trim() ?? '',
      texts: texts.map(o => o.t), overlaps, cardOver, card: { x: cr.x, right: cr.right, top: cr.y, bottom: cr.bottom },
      controlsBottom: ctrl ? ctrl.getBoundingClientRect().bottom : null,
      deepText: null,
    };
  })()`);
  const label = `${c.lang}-${c.name}`;
  const desk = c.name === 'desktop';
  const expect = c.lang === 'en'
    ? [desk ? 'Settings: Use the dictionary + Speech hints' : '2 terms → 2 hints · Settings: Speech hints on', 'enabled terms · Use this term ✓']
    : [desk ? '设置：使用词典 + 识别热词' : '2 个词条 → 2 条提示 · 设置：识别热词开', '启用的词条 · 勾了「使用这个词条」'];
  if (desk) expect.push(c.lang === 'en' ? 'Dictionary page: Add term → Use this term ✓' : '词典页：添加词条 → 勾「使用这个词条」');
  expect.push(c.lang === 'en' ? 'service with 1 slot = 1 hint spot (constructed)' : '只有 1 个槽位的服务 = 只放 1 条提示（构造例）');
  ok(got.step === '2', `${label}: animation step 2`);
  ok(got.finalPhase === '2', `${label}: final phase 2`);
  ok(/^03\s*\/\s*11$/.test(got.counter), `${label}: counter 03 / 11, got ${got.counter}`);
  for (const s of expect) ok(got.texts.includes(s), `${label}: stage has ${s}`);
  const forbidden = c.lang === 'en' ? ['enabled terms (switched on)', 'most recently changed first'] : ['启用的词条（开着的）', '最近改过的排前面'];
  for (const s of forbidden) ok(!got.texts.some(t => t.includes(s)), `${label}: old text absent: ${s}`);
  ok(got.overlaps.length === 0, `${label}: no text overlap > 1px: ${JSON.stringify(got.overlaps)}`);
  ok(got.cardOver.length === 0, `${label}: card text stays in card: ${JSON.stringify(got.cardOver)}`);
  if (c.lang === 'en') {
    ok(got.aria.includes('Add term') && got.aria.includes('Use this term') && got.aria.includes('Use the dictionary') && got.aria.includes('Speech hints'), `${label}: ARIA names interface`);
    ok(got.caption === 'Hints are words to favour. Enabled terms go newest first; a service with fewer slots drops hints from the end.', `${label}: caption unchanged`);
  } else {
    ok(got.aria.includes('添加词条') && got.aria.includes('使用这个词条') && got.aria.includes('使用词典') && got.aria.includes('识别热词'), `${label}: ARIA names interface`);
    ok(got.caption === '提示是让识别器偏向的词。启用的词条按最近改的排前面；槽位不够就从末尾删。', `${label}: caption unchanged`);
  }
  if (c.mobile) ok(got.controlsBottom !== null && got.controlsBottom <= 844, `${label}: controls bottom ${got.controlsBottom} <= 844`);
  if (desk) {
    await page.evaluate(`document.querySelector('button.deep')?.click()`);
    await sleep(600);
    const deep = await page.evaluate(`(() => {
      const panel = document.querySelector('dialog.deep-panel') || document.querySelector('dialog[open]');
      const txt = panel?.textContent.replace(/\\s+/g, ' ') ?? '';
      return { open: !!panel, expanded: document.querySelector('button.deep')?.getAttribute('aria-expanded'), txt };
    })()`);
    ok(deep.open, `${label}: deep drawer opens`);
    ok(deep.txt.includes('dictionary_settings.go:20-25') && deep.txt.includes('3a31bd72') && deep.txt.includes(c.lang === 'en' ? 'Add term' : '添加词条'), `${label}: deep carries interface evidence`);
  }
  report.entries.push({ label, ...got, deep: undefined });
  await page.evaluate(`document.querySelector('button.deep')?.click()`).catch(() => {});
}
await browser.close();
writeFileSync(`${outDir}/report.json`, JSON.stringify(report, null, 2));
process.exitCode = report.failures.length ? 1 : 0;
console.log(JSON.stringify({ entries: report.entries.length, checks: report.checks, failures: report.failures }, null, 2));
