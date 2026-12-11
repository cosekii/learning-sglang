import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = process.env.BASE || 'http://localhost:4345/learning-sglang';
const slugUrl = `${base}/voxt/ch/meeting-speaker-labels/`;
const liveUrl = `${base}/voxt/ch/meeting-live-and-final/`;
const browser = await launch({ port: 9472 });
const failures = [];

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
const BUDGET = ["let's review the budget", 'sure, starting with March', 'sounds right'];
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const oldRe = new RegExp(OLD.map(esc).join('|'), 'i');

function accept3(svg, aria, settled, stepOk) {
  return settled && stepOk && !oldRe.test(svg) && !oldRe.test(aria) && BUDGET.every((s) => svg.includes(s));
}

// Negative controls, executed: old wording must be rejected by oldRe.
for (const s of CONTROLS) if (!oldRe.test(s)) failures.push({ control: 'old wording not rejected', s });
// Negative controls for the complete Step 3 predicate: a full stage passes, each required line removed fails.
const stage3 = `system.wav · 3 minutes (constructed) request 1 · 0:00–2:00 ${BUDGET.join(' · ')} S01 S02 s1 s2`;
if (!accept3(stage3, '', true, true)) failures.push({ control: 'step3 base should pass' });
for (const line of BUDGET) {
  if (accept3(stage3.replace(line, ''), '', true, true)) failures.push({ control: 'step3 accepted with line removed', line });
}
if (accept3(`${stage3} final lines (Ch. 13)`, '', true, true)) failures.push({ control: 'step3 accepted old wording' });
console.log(`negative controls: ${CONTROLS.length} old + ${BUDGET.length + 2} step3`);

async function waitStep(page, zeroBased) {
  for (let i = 0; i < 60; i++) {
    const s = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); return f ? Number(f.dataset.animationStep) : null; })()`);
    if (s === zeroBased) return true;
    await sleep(100);
  }
  return false;
}
async function waitFinal(page) {
  for (let i = 0; i < 120; i++) {
    const st = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); if (!f) return null; return { p: Number(f.dataset.animationPhase), f: Number(f.dataset.animationFinalPhase) }; })()`);
    if (st && Number.isFinite(st.p) && Number.isFinite(st.f) && st.p === st.f) return true;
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
  if (viaPrevious && step > 1) {
    const prevUrl = `${slugUrl}?step=${step - 1}`;
    await page.goto(prevUrl);
    await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
    await page.goto(prevUrl);
    await waitFinal(page);
    await sleep(400);
    await page.press('ArrowRight');
    await waitStep(page, step - 1);
  } else {
    const url = `${slugUrl}?step=${step}`;
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
    await page.goto(url);
    await waitStep(page, step - 1);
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
  const budget = BUDGET.every((s) => svg.includes(s));
  const badStage = oldRe.test(svg);
  const badAria = oldRe.test(aria);
  const stepOk = snap.step === step - 1;
  let ok = settled && stepOk && !badStage && !badAria;
  if (step === 1) ok = ok && newExample && newMeeting && ownLines && route;
  if (step === 2) ok = ok && route;
  if (step === 3) ok = accept3(svg, aria, settled, stepOk);
  if (!ok) failures.push({ label, step, viaPrevious, settled, stepOk, newExample, newMeeting, ownLines, route, budget, badStage, badAria, svg: svg.slice(0, 200) });
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${label} step${step}${viaPrevious ? ' viaPrev' : ''} settled=${settled} stepOk=${stepOk} newExample=${newExample} newMeeting=${newMeeting} ownLines=${ownLines} route=${route} budget=${budget} badStage=${badStage} badAria=${badAria}`);
  await page.close();
}

async function checkSeam() {
  const page = await browser.tab({ width: 1440, height: 900 });
  await page.goto(`${liveUrl}?step=7`);
  await page.evaluate(`localStorage.setItem('lang', 'en')`);
  await page.goto(`${liveUrl}?step=7`);
  await waitStep(page, 6);
  const settled = await waitFinal(page);
  await sleep(300);
  const closing = await page.evaluate(`document.querySelector('figure.viz svg')?.textContent || ''`);
  const general = /how does a finished system line get a speaker label|怎么知道是谁说的/.test(closing);
  const oldPromise = /which system lines are Speaker 1|哪句是 Speaker 1/.test(closing);
  const nextHref = await page.evaluate(`document.querySelector('a.chapter.next')?.href || ''`);
  await page.evaluate(`document.querySelector('a.chapter.next')?.click()`);
  await sleep(2000);
  const url = await page.evaluate(`location.href`);
  const stepNow = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); return f ? Number(f.dataset.animationStep) : null; })()`);
  const text = await page.evaluate(`document.querySelector('figure.viz svg')?.textContent || ''`);
  const arrived = url.includes('/voxt/ch/meeting-speaker-labels/');
  const hasExample = /new constructed example|新构造例/.test(text);
  const ok = settled && general && !oldPromise && nextHref.includes('meeting-speaker-labels') && arrived && stepNow === 0 && hasExample;
  if (!ok) failures.push({ control: 'seam Ch.13 Step 7 -> Ch.14 Step 1', settled, general, oldPromise, nextHref, arrived, stepNow, hasExample });
  console.log(`${ok ? 'ok  ' : 'FAIL'} seam Ch.13 step7 -> Ch.14 step1 general=${general} oldPromise=${oldPromise} next=${nextHref.includes('meeting-speaker-labels')} arrived=${arrived} step=${stepNow} example=${hasExample}`);
  await page.close();
}

// Problem 1: Step 1 fallback (phase 5) and the new-example label.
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
// Seam: Ch.13 Step 7's closing question and the actual Next navigation into Ch.14 Step 1.
await checkSeam();

await browser.close();
if (failures.length) { console.log('FAILURES', JSON.stringify(failures, null, 2)); process.exit(1); }
console.log('all clear');
