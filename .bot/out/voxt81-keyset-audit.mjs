// Voxt-81 / EVAL reset-closure gate. Step 3 of the settings-page chapter shows the
// typed page (input), the page after the bad type (current), and a fresh page of
// defaults after the whole decode fails (defaults + reset result). This reads the
// live DOM on desktop and phone at phase 0 (original input) and phase 5 (current
// page + reset result), derives the expected input and defaults from the public
// constants, and asserts the reset key set is closed: no missing key, no extra key,
// every reset value equals the default, and the current page really carries the
// quoted wrong-type keepHistory value. Missing-key, value-drift and wrong-type
// negative controls must all be caught.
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
const DEMO_KEYS = Object.keys(input);
const DEFAULT_KEYS = Object.keys(defaults);
const KEYS = [...new Set([...DEMO_KEYS, ...DEFAULT_KEYS])];
const WRONG_TYPE = '"false"';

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
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    page: pairs('#sp-page-slots'),
    reset: pairs('#sp-defaults'),
  };
})()`;

const keysOf = (o) => Object.keys(o || {});
const diff = (a, b) => a.filter((x) => !b.includes(x));

function constantKeyProblems(demoKeys, defaultKeys) {
  const problems = [];
  const onlyDemo = diff(demoKeys, defaultKeys);
  const onlyDefault = diff(defaultKeys, demoKeys);
  if (onlyDemo.length) problems.push(`VOXT_SETTINGS_DEMO has keys the default lacks: ${JSON.stringify(onlyDemo)}`);
  if (onlyDefault.length) problems.push(`VOXT_SETTINGS_DEFAULT has keys the demo lacks: ${JSON.stringify(onlyDefault)}`);
  return problems;
}
const constantProblems = constantKeyProblems(DEMO_KEYS, DEFAULT_KEYS);

function keysetProblems(label, obj) {
  const problems = [];
  const got = keysOf(obj);
  const missing = diff(KEYS, got);
  const extra = diff(got, KEYS);
  if (missing.length) problems.push(`${label} lost ${JSON.stringify(missing)}`);
  if (extra.length) problems.push(`${label} added ${JSON.stringify(extra)}`);
  return problems;
}

function inputProblems(obj) {
  const problems = keysetProblems('input page', obj);
  for (const k of KEYS) if (obj && k in obj && obj[k] !== input[k]) problems.push(`input[${k}] is ${JSON.stringify(obj[k])}, expected ${JSON.stringify(input[k])}`);
  return problems;
}

function currentProblems(obj) {
  const problems = keysetProblems('current page', obj);
  if (obj && obj.keepHistory !== WRONG_TYPE) problems.push(`current keepHistory is ${JSON.stringify(obj.keepHistory)}, expected the wrong type ${WRONG_TYPE}`);
  for (const k of KEYS) if (k !== 'keepHistory' && obj && k in obj && obj[k] !== input[k]) problems.push(`current[${k}] is ${JSON.stringify(obj[k])}, expected ${JSON.stringify(input[k])}`);
  return problems;
}

function resetProblems(obj) {
  const problems = keysetProblems('reset result', obj);
  for (const k of KEYS) if (obj && k in obj && obj[k] !== defaults[k]) problems.push(`reset[${k}] is ${JSON.stringify(obj[k])}, default is ${JSON.stringify(defaults[k])}`);
  return problems;
}

const src = readFileSync('src/components/voxt/SettingsPage.svelte', 'utf8');
const sourceProblems = [];
if (!/Object\.entries\(VOXT_SETTINGS_DEFAULT\)/.test(src)) sourceProblems.push('defaults are not derived from VOXT_SETTINGS_DEFAULT');
if (!/Object\.entries\(VOXT_SETTINGS_DEMO\)/.test(src)) sourceProblems.push('page slots are not derived from VOXT_SETTINGS_DEMO');

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const results = [];
let failures = sourceProblems.length + constantProblems.length;
try {
  for (const view of views) {
    const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
    await page.goto(url);
    let inputDom = null;
    let final = null;
    const deadline = Date.now() + 22000;
    while (Date.now() < deadline) {
      const st = await page.evaluate(read);
      if (st && !st.missing && st.step === 2) {
        if (!inputDom && st.phase === 0 && st.page) inputDom = st.page;
        if (st.phase >= 5 && st.reset) { final = st; break; }
      }
      await sleep(60);
    }
    await page.close();
    const problems = [];
    if (!inputDom) problems.push('never caught phase 0 input page');
    else problems.push(...inputProblems(inputDom));
    if (!final) problems.push('never reached phase 5 current page + reset');
    else {
      problems.push(...currentProblems(final.page));
      problems.push(...resetProblems(final.reset));
    }
    if (problems.length) failures++;
    results.push({ view: view.name, input: inputDom, currentPhase: final?.phase ?? null, current: final?.page ?? null, reset: final?.reset ?? null, ok: problems.length === 0, problems });
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

// Negative controls on the checkers themselves (no browser): a dropped key, a drifted
// default value and a wrong-type value all must be caught, so a real pass means something.
const cleanReset = resetProblems({ ...defaults });
const missingReset = resetProblems((() => { const o = { ...defaults }; delete o.windowTransparency; return o; })());
const driftedReset = resetProblems({ ...defaults, windowTransparency: '9' });
const wrongType = currentProblems({ ...input, keepHistory: 'false' });
const keyMismatch = constantKeyProblems(DEMO_KEYS.filter((k) => k !== 'keepAudio'), DEFAULT_KEYS);
const controls = {
  cleanResetPasses: cleanReset.length === 0,
  missingKeyCaught: missingReset.some((p) => p.includes('lost') && p.includes('windowTransparency')),
  valueDriftCaught: driftedReset.some((p) => p.includes('reset[windowTransparency]')),
  wrongTypeCaught: wrongType.some((p) => p.includes('current keepHistory')),
  constantKeyMismatchCaught: keyMismatch.some((p) => p.includes('keepAudio')),
};
for (const [k, v] of Object.entries(controls)) if (!v) { failures++; }

const report = { inputConstant: input, defaultConstant: defaults, demoKeys: DEMO_KEYS, defaultKeys: DEFAULT_KEYS, keys: KEYS, constantProblems, wrongType: WRONG_TYPE, sourceProblems, controls, failures, results };
writeFileSync(`${out}/report.json`, JSON.stringify(report, null, 2));
console.log(JSON.stringify({ sourceProblems, constantProblems, controls, failures, results: results.map((r) => ({ view: r.view, currentPhase: r.currentPhase, ok: r.ok, problems: r.problems })) }, null, 2));
if (failures) process.exit(1);
