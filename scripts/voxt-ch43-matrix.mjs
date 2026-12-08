// Voxt Ch.43 animation + drawer matrix. For every step it captures an early phase and the final
// phase (the same stage, a changed mechanism), in English and Chinese, on desktop and a 390 px
// phone, both by a direct ?step= link and by walking forward from the previous step. It also opens
// the deep-dive drawer, checks aria-expanded, focus and overflow, and closes it with Escape.
// This is mechanical evidence only; R6, #4/#5 and a cold read still need a human or an image model.
// usage: node scripts/voxt-ch43-matrix.mjs [baseUrl]
import { mkdirSync, writeFileSync } from 'node:fs';
import { launch, sleep } from './lib/browser.mjs';

const base = (process.argv[2] ?? 'http://localhost:4321/learning-sglang').replace(/\/$/, '');
const url = (step) => `${base}/voxt/ch/update-checks/?step=${step}`;
const OUT = new URL('../.bot/out/voxt-ch43-matrix/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const FINAL = { 1: 3, 2: 3, 3: 3, 4: 3, 5: 3, 6: 4 };
const MARKERS = {
  1: ['download its dmg', '下载它的 dmg', 'download the dmg'],
  2: ['highest wins', 'highest version wins', '最高者胜', '版本号最高的留下'],
  3: ['✓ patch', '✓ 小号'],
  4: ['THE SAME LIST', '同一张清单'],
  5: ["Couldn't check for updates", '没能检查更新'],
  6: ['the beta hides at once', 'beta 立刻藏'],
};

const STAGE = `(() => {
  const figure = document.querySelector('figure.viz');
  if (!figure) return null;
  const svg = figure.querySelector('svg');
  return {
    step: +figure.dataset.animationStep,
    phase: +figure.dataset.animationPhase,
    text: [...svg.querySelectorAll('text')].map((t) => t.textContent.trim()).filter(Boolean).join(' | '),
    overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
  };
})()`;

const DRAWER = `(() => {
  const btn = document.querySelector('button.deep');
  const dlg = document.querySelector('dialog.deep-panel');
  const body = dlg?.querySelector('.deep-body');
  return {
    hasDeep: !!btn,
    expanded: btn?.getAttribute('aria-expanded') === 'true',
    open: dlg?.open === true,
    bodyChars: body ? body.textContent.trim().length : 0,
    focusInside: !!dlg && dlg.contains(document.activeElement),
    bodyOverflow: body ? body.scrollWidth - body.clientWidth : -1,
  };
})()`;

const waitPhase = async (page, want, stepIndex) => {
  for (let i = 0; i < 160; i++) {
    const s = await page.evaluate(`(() => { const f = document.querySelector('figure.viz'); return f ? [+f.dataset.animationStep, +f.dataset.animationPhase] : null; })()`);
    if (s && s[0] === stepIndex && s[1] === want) { await sleep(240); return true; }
    await sleep(80);
  }
  return false;
};

const waitStep = async (page, stepIndex) => {
  for (let i = 0; i < 100; i++) {
    const s = await page.evaluate(`+document.querySelector('figure.viz')?.dataset.animationStep`);
    if (s === stepIndex) { await sleep(200); return true; }
    await sleep(80);
  }
  return false;
};

const capture = async (page, stepIndex, rec) => {
  const n = stepIndex + 1;
  const earlyOk = await waitPhase(page, 0, stepIndex);
  const early = await page.evaluate(STAGE);
  const finalOk = await waitPhase(page, FINAL[n], stepIndex);
  const late = await page.evaluate(STAGE);
  const marker = MARKERS[n];
  const hasMarker = (t) => marker.some((m) => t.includes(m));
  if (!earlyOk) report.failures.push({ ...rec, step: n, issue: 'early phase never reached' });
  if (!finalOk) report.failures.push({ ...rec, step: n, issue: 'final phase never reached' });
  if (!early || !late) { report.failures.push({ ...rec, step: n, issue: 'no stage snapshot' }); return; }
  if (early.text === late.text) report.failures.push({ ...rec, step: n, issue: 'stage text did not change between two states' });
  if (!hasMarker(late.text)) report.failures.push({ ...rec, step: n, issue: 'late marker missing' });
  if (hasMarker(early.text)) report.failures.push({ ...rec, step: n, issue: 'late marker already in the early state' });
  if (late.overflow > 1) report.failures.push({ ...rec, step: n, issue: `page overflow ${late.overflow}` });

  // Drawer: open, check it is a real panel with focus inside, then close with Escape.
  const hasBtn = await page.evaluate(`!!document.querySelector('button.deep')`);
  if (!hasBtn) { report.failures.push({ ...rec, step: n, issue: 'no deep button' }); return; }
  await page.evaluate(`document.querySelector('button.deep').click()`);
  await sleep(350);
  const d = await page.evaluate(DRAWER);
  if (!d.expanded || !d.open) report.failures.push({ ...rec, step: n, issue: `drawer did not open ${JSON.stringify(d)}` });
  if (d.bodyChars < 40) report.failures.push({ ...rec, step: n, issue: `drawer body too short ${d.bodyChars}` });
  if (!d.focusInside) report.failures.push({ ...rec, step: n, issue: 'focus not inside the drawer' });
  if (d.bodyOverflow > 1) report.failures.push({ ...rec, step: n, issue: `drawer overflow ${d.bodyOverflow}` });
  await page.press('Escape');
  await sleep(300);
  const after = await page.evaluate(DRAWER);
  if (after.expanded || after.open) report.failures.push({ ...rec, step: n, issue: 'drawer did not close on Escape' });
  report.checks += 6; // two states, marker, drawer open, drawer close, overflow
  report.states.push({ ...rec, step: n, earlyPhase: early.phase, finalPhase: late.phase, drawer: { open: d.open, focusInside: d.focusInside, bodyChars: d.bodyChars, bodyOverflow: d.bodyOverflow } });
};

const browser = await launch({ port: 9364 });
const report = { base, checks: 0, failures: [], states: [] };

for (const lang of ['en', 'zh']) {
  for (const [view, width, height, mobile] of [['desktop', 1440, 900, false], ['phone', 390, 844, true]]) {
    // Direct entry: a fresh ?step=N for every step.
    const page = await browser.tab({ width, height, mobile });
    await page.goto(url(1));
    await page.evaluate(`localStorage.setItem('lang', '${lang}')`);
    await page.goto(url(1));
    for (let n = 1; n <= 6; n++) {
      await page.goto(url(n));
      if (!(await waitStep(page, n - 1))) report.failures.push({ lang, view, entry: 'direct', step: n, issue: 'wrong step after direct load' });
      await capture(page, n - 1, { lang, view, entry: 'direct' });
    }
    await page.close();

    // Previous entry: start at step 1 and walk forward, capturing each step reached from the one before.
    const walk = await browser.tab({ width, height, mobile });
    await walk.goto(url(1));
    await walk.evaluate(`localStorage.setItem('lang', '${lang}')`);
    await walk.goto(url(1));
    for (let n = 1; n <= 6; n++) {
      if (n > 1) {
        await walk.press('ArrowRight');
        if (!(await waitStep(walk, n - 1))) report.failures.push({ lang, view, entry: 'walk', step: n, issue: 'walk did not reach step' });
      }
      await capture(walk, n - 1, { lang, view, entry: 'walk' });
    }
    await walk.close();
  }
}

const perStep = {};
for (const s of report.states) {
  const key = s.step;
  perStep[key] ??= { step: s.step, configs: 0 };
  perStep[key].configs++;
}
writeFileSync(new URL('report.json', OUT), JSON.stringify({ ...report, perStep }, null, 2));
console.log(JSON.stringify({ checks: report.checks, sessions: report.states.length, failures: report.failures.slice(0, 20), failureCount: report.failures.length }, null, 2));
await browser.close();
process.exit(report.failures.length ? 1 : 0);
