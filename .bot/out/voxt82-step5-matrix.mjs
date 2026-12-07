// Voxt-82 Step 5 entry/viewport matrix (EVAL.md animation matrix rule). The changed
// ready step is "logs · the app's diary" (Ch.16 Step 5). Cover English desktop,
// Chinese desktop and Chinese 390 px, reached by `?step=5` directly and by starting on
// Step 4 then pressing ArrowRight. Each combination saves two mechanism states (phase 5
// = the diagnostics zip appears with text logging off; phase 6 = logging on, words can
// reach the log) and records the malformed-frame 200 B exception line in both states.
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://127.0.0.1:4790/learning-sglang').replace(/\/$/, '');
const out = '.bot/out/voxt82-step5-matrix';
mkdirSync(out, { recursive: true });
const views = [
  { name: 'en-1440', lang: 'en', width: 1440, height: 900 },
  { name: 'zh-1440', lang: 'zh', width: 1440, height: 900 },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true },
];
const STEP = 5;

const read = `(() => {
  const root = document.querySelector('.viz');
  if (!root) return { missing: true };
  const svg = root.querySelector('svg');
  const all = [...svg.querySelectorAll('text')];
  const visible = (el) => {
    if (!el.textContent.trim()) return false;
    for (let node = el; node && node !== svg; node = node.parentElement) {
      const st = getComputedStyle(node);
      if (st.display === 'none' || st.visibility === 'hidden' || Number(st.opacity) < 0.01) return false;
    }
    return el.getBoundingClientRect().width > 0;
  };
  const fonts = all.filter(visible).map((t) => {
    const ctm = t.getScreenCTM();
    const size = ctm ? parseFloat(getComputedStyle(t).fontSize) * Math.hypot(ctm.b, ctm.d) : null;
    return { text: t.textContent.trim().replace(/\\s+/g, ' ').slice(0, 50), size: size === null ? null : Math.round(size * 1000) / 1000 };
  }).filter((f) => f.size !== null);
  const small = fonts.filter((f) => f.size < 10);
  const texts = all;
  const has = (re) => texts.some((t) => re.test(t.textContent.trim()));
  const logging = texts.find((t) => /^(text logging|文字记录(打开|关))/.test(t.textContent.trim()))?.textContent.trim() ?? null;
  return {
    step: Number(root.getAttribute('data-animation-step')),
    phase: Number(root.getAttribute('data-animation-phase')),
    finalPhase: Number(root.getAttribute('data-animation-final-phase')),
    logging,
    exceptionLine: has(/exception:|例外：/),
    bytes200: has(/200 B|200 字节/),
    saveNote: has(/text logging|文字记录/),
    minFont: fonts.length ? Math.min(...fonts.map((f) => f.size)) : null,
    small: small.slice(0, 5),
  };
})()`;

async function waitFor(page, pred, ms = 22000) {
  const end = Date.now() + ms;
  while (Date.now() < end) {
    const st = await page.evaluate(read);
    if (st && !st.missing && pred(st)) return st;
    await sleep(50);
  }
  return null;
}

const browser = await launch({ width: 1440, height: 900 });
const keepAlive = setInterval(() => {}, 1000);
const cases = [];
let failures = 0;
try {
  for (const view of views) {
    for (const entry of ['direct', 'previous']) {
      const page = await browser.tab({ width: view.width, height: view.height, mobile: !!view.mobile });
      const open = async (u) => {
        await page.goto(u);
        await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
        await page.goto(u);
      };
      if (entry === 'direct') {
        await open(`${base}/voxt/ch/logs-tests-and-evaluation/?step=${STEP}`);
      } else {
        await open(`${base}/voxt/ch/logs-tests-and-evaluation/?step=${STEP - 1}`);
        if (!(await waitFor(page, (s) => s.step === STEP - 2, 15000))) failures++;
        await page.press('ArrowRight');
        if (!(await waitFor(page, (s) => s.step === STEP - 1, 15000))) failures++;
      }
      const stateA = await waitFor(page, (s) => s.step === STEP - 1 && s.phase === 5, 22000);
      if (stateA) writeFileSync(`${out}/${view.name}-${entry}-p5.png`, await page.screenshot());
      const stateB = await waitFor(page, (s) => s.step === STEP - 1 && s.phase >= 6, 22000);
      if (stateB) writeFileSync(`${out}/${view.name}-${entry}-p6.png`, await page.screenshot());
      await page.close();

      const problems = [];
      if (!stateA) problems.push('never caught phase 5');
      if (!stateB) problems.push('never caught phase 6');
      if (stateA) {
        if (!/off|关/.test(stateA.logging || '')) problems.push(`phase 5 logging line is ${JSON.stringify(stateA.logging)}`);
        if (!stateA.exceptionLine) problems.push('phase 5 exception line missing');
        if (!stateA.bytes200) problems.push('phase 5 200 B text missing');
      }
      if (stateB) {
        if (!/ON|打开/.test(stateB.logging || '')) problems.push(`phase 6 logging line is ${JSON.stringify(stateB.logging)}`);
        if (!stateB.exceptionLine) problems.push('phase 6 exception line missing');
        if (!stateB.bytes200) problems.push('phase 6 200 B text missing');
      }
      if (stateA && stateB && stateA.logging === stateB.logging) problems.push('logging line did not change between the two states');
      if (view.width >= 1000) {
        if (stateA && stateA.small.length) problems.push(`phase 5 desktop text below 10 CSS px: ${JSON.stringify(stateA.small)}`);
        if (stateB && stateB.small.length) problems.push(`phase 6 desktop text below 10 CSS px: ${JSON.stringify(stateB.small)}`);
      }
      if (problems.length) failures++;
      cases.push({ view: view.name, lang: view.lang, width: view.width, entry, counter: stateB ? stateB.step + 1 : null, stateA: { phase: stateA?.phase ?? null, logging: stateA?.logging ?? null, exceptionLine: stateA?.exceptionLine ?? null, bytes200: stateA?.bytes200 ?? null, minFont: stateA?.minFont ?? null, small: stateA?.small ?? null }, stateB: { phase: stateB?.phase ?? null, logging: stateB?.logging ?? null, exceptionLine: stateB?.exceptionLine ?? null, bytes200: stateB?.bytes200 ?? null, minFont: stateB?.minFont ?? null, small: stateB?.small ?? null }, changes: [{ object: 'logging line', from: stateA?.logging ?? 'miss', to: stateB?.logging ?? 'miss' }, { object: 'exception line', from: stateA?.exceptionLine ?? 'miss', to: stateB?.exceptionLine ?? 'miss' }], problems });
    }
  }
} finally {
  clearInterval(keepAlive);
  await browser.close();
}

writeFileSync(`${out}/report.json`, JSON.stringify({ step: STEP, failures, cases }, null, 2));
console.log(JSON.stringify({ failures, cases: cases.map((c) => ({ view: c.view, entry: c.entry, counter: c.counter, a: c.stateA.phase, b: c.stateB.phase, problems: c.problems })) }, null, 2));
if (failures) process.exit(1);
