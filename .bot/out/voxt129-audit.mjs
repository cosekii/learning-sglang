// Voxt-129 live intermediate-phase audit for app-notices Step 3.
// Asserts the required order save-scheduled -> error filtered -> saved payload+badges -> restart -> reload
// across English/Chinese, desktop/phone, direct/previous-step entry, at every phase, from the real DOM.
// Usage: node .bot/out/voxt129-audit.mjs [baseUrl]   (dev server must be up)
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const url = `${base}/voxt/ch/app-notices/`;
const tokens = {
  en: { saved: 'saved', notSaved: 'not saved', file: 'THE SAVED FILE', restart: 'restart ↻ reads the file', after: '3 came back', rule: 'a save keeps every card except errors', phoneRule: 'a non-error post schedules a save', names: ['info', 'success', 'warning'] },
  zh: { saved: '已存', notSaved: '不存', file: '存下的文件', restart: '重启 ↻ 读这个文件', after: '回来 3 张', rule: '一次保存留下除出错外的卡', phoneRule: '不是出错的卡会安排保存', names: ['信息', '成功', '警告'] },
};

const snap = `(() => {
  const svg = document.querySelector('.viz svg');
  const vb = svg.viewBox.baseVal;
  const texts = [...svg.querySelectorAll('text')].map((el) => {
    const b = el.getBBox();
    return { s: el.textContent.trim().replace(/\\s+/g, ' '), x: b.x, y: b.y, w: b.width, h: b.height };
  }).filter((t) => t.s && t.w > 0 && t.h > 0);
  const out = texts.filter((t) => t.x < -0.5 || t.y < -0.5 || t.x + t.w > vb.width + 0.5 || t.y + t.h > vb.height + 0.5);
  const overlaps = [];
  for (let i = 0; i < texts.length; i++) for (let j = i + 1; j < texts.length; j++) {
    const a = texts[i], b = texts[j];
    const ox = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const oy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    if (ox > 0.5 && oy > 0.5) overlaps.push([a.s, b.s, +ox.toFixed(1), +oy.toFixed(1)]);
  }
  return {
    phase: String(document.querySelector('.viz').dataset.animationPhase),
    texts: texts.map((t) => t.s),
    out: out.map((t) => t.s),
    overlaps,
  };
})()`;

const failures = [];
const rows = [];
const browser = await launch({ port: 9335 });

async function waitStep(page, index) {
  for (let i = 0; i < 600; i++) {
    const s = await page.evaluate(`document.querySelector('.viz')?.dataset.animationStep ?? ''`);
    if (s === String(index)) return;
    await sleep(40);
  }
  throw new Error(`step ${index} never became active`);
}
async function waitPhase(page, want) {
  for (let i = 0; i < 800; i++) {
    const p = await page.evaluate(`document.querySelector('.viz')?.dataset.animationPhase ?? ''`);
    if (p === String(want)) return;
    await sleep(25);
  }
  throw new Error(`phase ${want} never arrived`);
}

for (const lang of ['en', 'zh']) {
  for (const view of ['desktop', 'phone']) {
    for (const entry of ['direct', 'previous']) {
      const name = `${lang}-${view}-${entry}`;
      const page = await browser.tab(view === 'phone' ? { width: 390, height: 844, mobile: true } : { width: 1440, height: 900 });
      try {
        await page.goto(`${url}?step=1`);
        await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
        if (entry === 'direct') {
          await page.goto(`${url}?step=3`);
        } else {
          await page.goto(`${url}?step=2`);
          await waitStep(page, 1);
          await sleep(800);
          await page.press('ArrowRight');
        }
        await waitStep(page, 2);
        for (let want = 0; want < 6; want++) {
          await waitPhase(page, want);
          await sleep(450);
          const r = await page.evaluate(snap);
          const has = (s) => r.texts.filter((x) => x === s).length;
          const hasSub = (s) => r.texts.some((x) => x.includes(s));
          const saved = has(tokens[lang].saved);
          const notSaved = has(tokens[lang].notSaved);
          const file = has(tokens[lang].file);
          const namesOk = tokens[lang].names.every((n) => hasSub(n));
          const row = { variant: name, phase: r.phase, saved, notSaved, file, namesOk, out: r.out, overlaps: r.overlaps, texts: r.texts };
          rows.push(row);
          const key = `${name} phase ${want}`;
          if (r.phase !== String(want)) failures.push(`${key}: sampled phase ${r.phase}`);
          if (r.out.length) failures.push(`${key}: text out of viewBox ${JSON.stringify(r.out)}`);
          if (r.overlaps.length) failures.push(`${key}: text overlap ${JSON.stringify(r.overlaps)}`);
          if (want <= 2 && saved !== 0) failures.push(`${key}: saved badge shown before the payload (${saved})`);
          if (want === 0) {
            if (notSaved !== 0 || file !== 0) failures.push(`${key}: filter/file shown at phase 0`);
          }
          if (want === 1) {
            if (notSaved !== 0 || file !== 0) failures.push(`${key}: filter/file shown at phase 1`);
            const ruleOk = has(tokens[lang].rule) || has(tokens[lang].phoneRule);
            if (!ruleOk) failures.push(`${key}: no scheduled-save rule`);
            if (view === 'desktop' && !has(tokens[lang].rule)) failures.push(`${key}: desktop rule missing`);
            if (view === 'phone' && !has(tokens[lang].phoneRule)) failures.push(`${key}: phone rule missing`);
          }
          if (want === 2) {
            if (notSaved !== 1) failures.push(`${key}: error not filtered before payload (${notSaved})`);
            if (file !== 0) failures.push(`${key}: payload shown before the filter`);
          }
          if (want >= 3) {
            if (saved !== 3) failures.push(`${key}: expected 3 saved badges, got ${saved}`);
            if (file !== 1) failures.push(`${key}: saved payload missing`);
            if (!namesOk) failures.push(`${key}: saved payload names missing`);
          }
          if (want === 4 && !hasSub(tokens[lang].restart)) failures.push(`${key}: restart missing`);
          if (want === 5 && !hasSub(tokens[lang].after)) failures.push(`${key}: reload result missing`);
        }
      } catch (err) {
        failures.push(`${name}: ${err.message}`);
      } finally {
        await page.close();
      }
    }
  }
}
browser.close();

mkdirSync('.bot/out/voxt129-audit', { recursive: true });
writeFileSync('.bot/out/voxt129-audit/report.json', JSON.stringify({ variants: 8, rows, failures }, null, 2));
console.log(`rows=${rows.length} failures=${failures.length}`);
for (const f of failures) console.log('FAIL ' + f);
