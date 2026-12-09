// Voxt-129 live intermediate-phase audit for app-notices Step 3.
// Asserts the required order rule -> error filtered -> saved payload + badges -> restart -> reload
// across English/Chinese, desktop/phone, direct/previous-step entry, at every phase, from the real DOM.
// Payload names are scoped to [data-saved-file]; restart/reload must be absent before their phases.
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
  const groups = [...document.querySelectorAll('[data-saved-file]')];
  const savedFileTexts = groups.flatMap((g) => [...g.querySelectorAll('text')].map((el) => el.textContent.trim().replace(/\\s+/g, ' ')));
  return {
    phase: String(document.querySelector('.viz').dataset.animationPhase),
    texts: texts.map((t) => t.s),
    savedFileGroups: groups.length,
    savedFileTexts,
    out: out.map((t) => t.s),
    overlaps,
  };
})()`;

const failures = [];
const rows = [];
const negativeControls = [];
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

function checkRow(row, tok, view, want, fail) {
  const key = `${row.variant} phase ${want}`;
  const has = (s) => row.texts.filter((x) => x === s).length;
  const hasSub = (s) => row.texts.some((x) => x.includes(s));
  const saved = has(tok.saved);
  const notSaved = has(tok.notSaved);
  const namesOk = tok.names.every((n) => row.savedFileTexts.some((x) => x.includes(n)));
  const restart = hasSub(tok.restart);
  const after = hasSub(tok.after);
  row.saved = saved;
  row.notSaved = notSaved;
  row.namesOk = namesOk;
  row.restart = restart;
  row.after = after;
  if (row.phase !== String(want)) fail(`${key}: sampled phase ${row.phase}`);
  if (row.out.length) fail(`${key}: text out of viewBox ${JSON.stringify(row.out)}`);
  if (row.overlaps.length) fail(`${key}: text overlap ${JSON.stringify(row.overlaps)}`);
  if (want <= 2 && saved !== 0) fail(`${key}: saved badge shown before the payload (${saved})`);
  if (want < 3 && namesOk) fail(`${key}: payload names resolved without a saved-file group`);
  if (want === 0) {
    if (notSaved !== 0 || row.savedFileGroups !== 0) fail(`${key}: filter/file shown at phase 0`);
  }
  if (want === 1) {
    if (notSaved !== 0 || row.savedFileGroups !== 0) fail(`${key}: filter/file shown at phase 1`);
    const ruleOk = has(tok.rule) || has(tok.phoneRule);
    if (!ruleOk) fail(`${key}: no scheduled-save rule`);
    if (view === 'desktop' && !has(tok.rule)) fail(`${key}: desktop rule missing`);
    if (view === 'phone' && !has(tok.phoneRule)) fail(`${key}: phone rule missing`);
  }
  if (want === 2) {
    if (notSaved !== 1) fail(`${key}: error not filtered before payload (${notSaved})`);
    if (row.savedFileGroups !== 0) fail(`${key}: payload shown before the filter`);
  }
  if (want >= 3) {
    if (saved !== 3) fail(`${key}: expected 3 saved badges, got ${saved}`);
    if (row.savedFileGroups !== 1) fail(`${key}: expected one saved-file group, got ${row.savedFileGroups}`);
    if (!namesOk) fail(`${key}: saved-file group names missing`);
  }
  if (want < 4 && restart) fail(`${key}: restart shown before phase 4`);
  if (want === 4 && !restart) fail(`${key}: restart missing`);
  if (want < 5 && after) fail(`${key}: reload result shown before phase 5`);
  if (want === 5 && !after) fail(`${key}: reload result missing`);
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
          const row = { variant: name, phase: r.phase, texts: r.texts, savedFileGroups: r.savedFileGroups, savedFileTexts: r.savedFileTexts, out: r.out, overlaps: r.overlaps };
          rows.push(row);
          checkRow(row, tokens[lang], view, want, (m) => failures.push(m));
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

// Negative controls: the same checks must reject a bad snapshot.
function runNegativeControl(name, row, tok, view, want, expected) {
  const f = [];
  checkRow(row, tok, view, want, (m) => f.push(m));
  const caught = f.some((m) => m.includes(expected));
  negativeControls.push({ name, caught, failures: f });
  if (!caught) failures.push(`negative control ${name} not caught: ${JSON.stringify(f)}`);
}
const en = tokens.en;
runNegativeControl('early-restart-phase1', {
  variant: 'control', phase: '1', texts: [en.rule, en.restart], savedFileGroups: 0, savedFileTexts: [], out: [], overlaps: [],
}, en, 'desktop', 1, 'restart shown before phase 4');
runNegativeControl('early-reload-phase3', {
  variant: 'control', phase: '3', texts: [en.file, 'info', 'success', 'warning', en.saved, en.saved, en.saved, en.after], savedFileGroups: 1, savedFileTexts: [en.file, 'info', 'success', 'warning'], out: [], overlaps: [],
}, en, 'desktop', 3, 'reload result shown before phase 5');
runNegativeControl('payload-names-outside-group', {
  variant: 'control', phase: '3', texts: [en.file, en.saved, en.saved, en.saved], savedFileGroups: 1, savedFileTexts: [en.file], out: [], overlaps: [],
}, en, 'desktop', 3, 'saved-file group names missing');

mkdirSync('.bot/out/voxt129-audit', { recursive: true });
writeFileSync('.bot/out/voxt129-audit/report.json', JSON.stringify({ variants: 8, rows, negativeControls, failures }, null, 2));
console.log(`rows=${rows.length} negativeControls=${negativeControls.length} failures=${failures.length}`);
for (const n of negativeControls) console.log(`${n.caught ? 'caught' : 'MISSED'} ${n.name}: ${n.failures.join(' | ')}`);
for (const f of failures) console.log('FAIL ' + f);
process.exitCode = failures.length > 0 ? 1 : 0;
