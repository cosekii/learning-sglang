import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4345/learning-sglang';
const slugUrl = `${base}/voxt/ch/meeting-speaker-labels/`;
const browser = await launch({ port: 9472 });
const failures = [];

// Old object-level wording this fix must remove. The stage now says "Ch. 13's route",
// which is a route name, not Chapter 13's transcript object.
const OLD = [
  'final lines (Ch. 13)',
  'final pass (Ch. 13)',
  'final (Ch. 13)',
  'plain transcript from Ch. 13',
  'from Ch. 13, no tags',
  '终稿行（第 13 章）',
  '终稿（第 13 章）',
  '会后那一遍（第 13 章）',
  '第 13 章那份无标签终稿',
  '（第 13 章那份）',
];
const CONTROLS = [
  'a failed check → the plain transcript from Ch. 13, no tags',
  'from Ch. 13, no tags',
  '任何一道不过 → 就是第 13 章那份无标签终稿',
  '（第 13 章那份）',
  'THE FINAL PASS (Ch. 13)',
  '会后那一遍（第 13 章）',
];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const oldRe = new RegExp(OLD.map(esc).join('|'), 'i');

// Negative controls, executed: the rejector must fire on every old string.
for (const s of CONTROLS) {
  if (!oldRe.test(s)) failures.push({ control: 'old wording not rejected', s });
}
console.log(`negative controls: ${CONTROLS.length - failures.length}/${CONTROLS.length} rejector hits`);

async function waitFinal(page) {
  for (let i = 0; i < 120; i++) {
    const st = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); if (!f) return null; return { p: Number(f.dataset.animationPhase), f: Number(f.dataset.animationFinalPhase) }; })()`);
    if (st && Number.isFinite(st.p) && Number.isFinite(st.f) && st.p === st.f) return true;
    await sleep(100);
  }
  return false;
}

async function waitStep(page, zeroBased) {
  for (let i = 0; i < 60; i++) {
    const s = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); return f ? Number(f.dataset.animationStep) : null; })()`);
    if (s === zeroBased) return true;
    await sleep(100);
  }
  return false;
}

async function snapshot(page) {
  return page.evaluate(`(() => {
    const f = document.querySelector('figure.viz');
    const svg = f?.querySelector('svg');
    return { step: f ? Number(f.dataset.animationStep) : null, svg: svg?.textContent || '', aria: svg?.getAttribute('aria-label') || '' };
  })()`);
}

async function open(page, lang, step, viaPrevious) {
  const target = step - 1;
  if (viaPrevious) {
    const prevUrl = `${slugUrl}?step=${Math.max(1, step - 1)}`;
    await page.goto(prevUrl);
    await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
    await page.goto(prevUrl);
    await waitFinal(page);
    await sleep(400);
    await page.press('ArrowRight');
    await waitStep(page, target);
  } else {
    const url = `${slugUrl}?step=${step}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
    await page.goto(url);
    await waitStep(page, target);
  }
}

async function checkStep(label, width, height, lang, step, viaPrevious) {
  const page = await browser.tab({ width, height, mobile: width < 600 });
  await open(page, lang, step, viaPrevious);
  const settled = await waitFinal(page);
  await sleep(300);
  const snap = await snapshot(page);
  const svg = snap.svg, aria = snap.aria;
  const newExample = /new constructed example|新构造例/.test(svg);
  const newMeeting = /new constructed 3-minute meeting|构造会议/.test(svg);
  const ownLines = /this meeting's own lines|这场会议自己的行/.test(svg);
  const route = /Ch\. 13's route|第 13 章的路线/.test(svg);
  const budget = /let's review the budget|sure, starting with March|sounds right/.test(svg);
  const badStage = oldRe.test(svg);
  const badAria = oldRe.test(aria);
  const stepOk = Number(snap.step) === step - 1;
  let ok = settled && stepOk && !badStage && !badAria;
  if (step === 1) ok = ok && newExample && newMeeting && ownLines && route;
  if (step === 2) ok = ok && route && !/FINAL PASS \(Ch\. 13\)|会后那一遍（第 13 章）/.test(svg);
  if (step === 3) ok = ok && budget;
  if (!ok) failures.push({ label, step, viaPrevious, settled, stepOk, newExample, newMeeting, ownLines, route, budget, badStage, badAria, svg: svg.slice(0, 200) });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label} step${step}${viaPrevious ? ' viaPrev' : ''} settled=${settled} stepOk=${stepOk} newExample=${newExample} newMeeting=${newMeeting} ownLines=${ownLines} route=${route} budget=${budget} badStage=${badStage} badAria=${badAria}`);
  await page.close();
}

// Problem 1: the Step 1 fallback (phase 5) and the new-example label.
await checkStep('en-desktop', 1440, 900, 'en', 1, false);
await checkStep('zh-desktop', 1440, 900, 'zh', 1, false);
await checkStep('zh-390', 390, 844, 'zh', 1, false);
// Problem 2: identity across Steps 1→2→3, direct and previous-step entry.
await checkStep('en-desktop', 1440, 900, 'en', 2, false);
await checkStep('en-desktop', 1440, 900, 'en', 3, false);
await checkStep('zh-390', 390, 844, 'zh', 2, false);
await checkStep('zh-390', 390, 844, 'zh', 3, false);
await checkStep('en-desktop', 1440, 900, 'en', 2, true);
await checkStep('en-desktop', 1440, 900, 'en', 3, true);

await browser.close();
if (failures.length) { console.log('FAILURES', JSON.stringify(failures, null, 2)); process.exit(1); }
console.log('all clear');
