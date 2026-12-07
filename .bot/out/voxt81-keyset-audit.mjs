// Voxt-81 / EVAL reset-closure gate. Step 3 of the settings-page chapter shows the
// typed page (input), the page after the bad type (current), and a fresh page of
// defaults after the whole decode fails (defaults + reset result). This reads the
// live DOM on desktop and phone, derives the expected input and defaults from the
// public constants, and asserts the reset key set is closed: no missing key, no
// extra key, and every reset value equals the default. It also keeps the missing-key
// negative control and adds a default-value drift control.
import { mkdirSync, writeFileSync, readFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';
import { VOXT_SETTINGS_DEFAULT, VOXT_SETTINGS_DEMO } from '../../src/voxt/numbers.ts';

const base = (process.env.BASE || 'http://127.0.0.1:4790/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/voxt81-keyset-audit';
mkdirSync(out, { recursive: true });
const url = `${base}/voxt/ch/settings-page/?step=3`;
const views = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900 },
  { name: 'en-390', lang: 'en', width: 390, height: 844, mobile: true },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];
const show = (v) => (typeof v === 'string' ? JSON.stringify(v) : String(v));
const input = Object.fromEntries(Object.entries(VOXT_SETTINGS_DEMO).map(([k, v]) => [k, show(v)]));
const defaults = Object.fromEntries(Object.entries(VOXT_SETTINGS_DEFAULT).map(([k, v]) => [k, show(v)]));
const KEYS = Object.keys(defaults);

const read = `(() => {
  const root = document.querySelector('.viz');
  if (!root) return { missing: true };
  const svg = root.querySelector('svg');
  const pairs = (sel) => {
    const node = svg.querySelector(sel);
    if (!node) return null;
    const out = {};
    for (const t of node.querySelectorAll('text')) {
      const s = t.textContent.trim();
      const i = s.indexOf(': ');
      if (i > 0) out[s.slice(0, i)] = s.slice(i + 2);
    }
    return out;
  };
  return {
    phase: Number(root.getAttribute('data-animation-phase')),
    page: pairs('#sp-page-slots'),
    reset: pairs('#sp-defaults'),
  };
})()`;

function problemsOf(state) {
  const problems = [];
  const keys = (o) => Object.keys(o || {});
  const diff = (a, b) => a.filter((x) => !b.includes(x));
  const pageKeys = keys(state.page);
  const resetKeys = keys(state.reset);
  const missingPage = diff(KEYS, pageKeys);
  const extraPage = diff(pageKeys, KEYS);
  if (missingPage.length) problems.push(`current page lost ${JSON.stringify(missingPage)}`);
  if (extraPage.length) problems.push(`current page added ${JSON.stringify(extraPage)}`);
  const missingReset = diff(KEYS, resetKeys);
  const extraReset = diff(resetKeys, KEYS);
  if (missingReset.length) problems.push(`reset result lost ${JSON.stringify(missingReset)}`);
  if (extraReset.length) problems.push(`reset result added ${JSON.stringify(extraReset)}`);
  for (const k of KEYS) {
    if (state.reset && k in state.reset && state.reset[k] !== defaults[k]) {
      problems.push(`reset[${k}] is ${JSON.stringify(state.reset[k])}, default is ${JSON.stringify(defaults[k])}`);
    }
  }
  return problems;
}

const src = readFileSync('src/components/voxt/SettingsPage.svelte', 'utf8');
const sourceProblems = [];
if (!/Object\.entries\(VOXT_SETTINGS_DEFAULT\)/.test(src)) sourceProblems.push('defaults are not derived from VOXT_SETTINGS_DEFAULT');
if (!/Object\.entries\(VOXT_SETTINGS_DEMO\)/.test(src)) sourceProblems.push('page slots are not derived from VOXT_SETTINGS_DEMO');

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const results = [];
let failures = sourceProblems.length ? sourceProblems.length : 0;
try {
  for (const view of views) {
    const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
    await page.goto(url);
    let st = null;
    const deadline = Date.now() + 12000;
    while (Date.now() < deadline) {
      st = await page.evaluate(read);
      if (st && !st.missing && st.phase >= 5 && st.reset) break;
      await sleep(120);
    }
    await sleep(200);
    st = await page.evaluate(read);
    await page.close();
    if (!st || st.missing) {
      results.push({ view: view.name, ok: false, problems: ['stage missing'] });
      failures++;
      continue;
    }
    const problems = problemsOf(st);
    const inputKeyProblems = [];
    for (const k of KEYS) if (st.page && k in st.page && k !== 'keepHistory' && st.page[k] !== input[k]) inputKeyProblems.push(`page[${k}] is ${JSON.stringify(st.page[k])}, input is ${JSON.stringify(input[k])}`);
    for (const k of KEYS) if (!(k in (st.page || {}))) inputKeyProblems.push(`page missing ${k}`);
    problems.push(...inputKeyProblems);
    if (problems.length) failures++;
    results.push({ view: view.name, phase: st.phase, page: st.page, reset: st.reset, ok: problems.length === 0, problems });
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

// Negative controls on the checker itself (no browser): a dropped key and a drifted
// value must both be caught, so the real pass above means something.
const goodReset = { ...defaults };
const missingReset = { ...defaults };
delete missingReset.windowTransparency;
const driftedReset = { ...defaults, windowTransparency: '9' };
const controls = {
  missingKeyCaught: problemsOf({ page: input, reset: missingReset }).some((p) => p.includes('lost') && p.includes('windowTransparency')),
  valueDriftCaught: problemsOf({ page: input, reset: driftedReset }).some((p) => p.includes('reset[windowTransparency]')),
  cleanPasses: problemsOf({ page: input, reset: goodReset }).length === 0,
};
if (!controls.missingKeyCaught) failures++;
if (!controls.valueDriftCaught) failures++;
if (!controls.cleanPasses) failures++;

const report = { inputConstant: input, defaultConstant: defaults, keys: KEYS, sourceProblems, controls, failures, results };
writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ sourceProblems, controls, failures, results: results.map((r) => ({ view: r.view, phase: r.phase, ok: r.ok, problems: r.problems })) }, null, 2));
if (failures) process.exit(1);
