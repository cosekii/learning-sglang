// Voxt 11 Step 6 geometry audit for Voxt-94.
// Start the dev server, then run `node .bot/out/voxt11-step6-focus-audit.mjs`.
// Optional: BASE=http://localhost:4790/learning-sglang OUT=.bot/out/voxt11-step6-focus-audit
//
// For every phase it reads the focus frame and the delete-failure dashed box in
// viewBox units (getBBox) and fails when the two borders touch or cross. The
// phone whole-panel phase wraps the dashed box on purpose; that counts as a
// pass only when the frame fully contains it. Captures one PNG per phase.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { launch, sleep } from '../../scripts/lib/browser.mjs';

const base = (process.env.BASE || 'http://localhost:4790/learning-sglang').replace(/\/$/, '');
const out = process.env.OUT || '.bot/out/voxt11-step6-focus-audit';
const url = `${base}/voxt/ch/models-and-app-updates/?step=6`;
const views = [
  { name: 'en-desktop', lang: 'en', width: 1440, height: 900, mobile: false, vb: '0 0 720' },
  { name: 'zh-desktop', lang: 'zh', width: 1440, height: 900, mobile: false, vb: '0 0 720' },
  { name: 'en-390', lang: 'en', width: 390, height: 844, mobile: true, vb: '0 0 300' },
  { name: 'zh-390', lang: 'zh', width: 390, height: 844, mobile: true, vb: '0 0 300' },
];
const PHASES = 5;
const MIN_GAP = 4; // viewBox units between the focus border and the dashed box
const failures = [];
const states = [];
mkdirSync(out, { recursive: true });

for (const view of views) {
  const browser = await launch({ width: view.width, height: view.height });
  try {
    const dir = join(out, view.name);
    mkdirSync(dir, { recursive: true });
    const page = await browser.tab({ width: view.width, height: view.height, mobile: view.mobile });
    await page.goto(url);
    await page.evaluate(`localStorage.setItem('lang', '${view.lang}')`);
    await page.goto(url);
    await sleep(1000);
    const setup = await page.evaluate(`(() => {
      const root = document.querySelector('.viz');
      const svg = root?.querySelector('svg');
      return {
        step: root ? Number(root.getAttribute('data-animation-step')) : null,
        finalPhase: root ? Number(root.getAttribute('data-animation-final-phase')) : null,
        viewBox: svg?.getAttribute('viewBox'),
        lang: document.documentElement.dataset.lang,
      };
    })()`);
    if (setup.step !== 5 || setup.finalPhase !== PHASES - 1) failures.push(`${view.name}: identity step/finalPhase ${setup.step}/${setup.finalPhase}`);
    if (!setup.viewBox?.startsWith(view.vb)) failures.push(`${view.name}: viewBox ${setup.viewBox}`);
    if (setup.lang !== view.lang) failures.push(`${view.name}: html lang ${setup.lang}`);

    for (let target = 0; target < PHASES; target++) {
      await page.evaluate(`new Promise((resolve, reject) => {
        const root = document.querySelector('.viz');
        let departed = root?.getAttribute('data-animation-phase') !== '${target}';
        const deadline = Date.now() + 30000;
        const check = () => {
          const current = root?.getAttribute('data-animation-phase');
          if (current !== '${target}') departed = true;
          if (departed && root?.getAttribute('data-animation-step') === '5' && current === '${target}') {
            resolve(true);
            return;
          }
          if (Date.now() > deadline) { reject(new Error('phase wait timed out')); return; }
          setTimeout(check, 30);
        };
        check();
      })`);
      await sleep(650);
      const state = await page.evaluate(`(() => {
        const root = document.querySelector('.viz');
        const svg = root.querySelector('svg');
        const focusEl = svg.querySelector('.motion-focus');
        const dashedEl = [...svg.querySelectorAll('rect')].find((r) => r.getAttribute('stroke-dasharray') === '6 4');
        if (!focusEl || !dashedEl) return { missing: true, phase: Number(root.getAttribute('data-animation-phase')) };
        const f = focusEl.getBBox();
        const d = dashedEl.getBBox();
        const focus = { x: f.x, y: f.y, w: f.width, h: f.height };
        const dashed = { x: d.x, y: d.y, w: d.width, h: d.height };
        const contains = focus.x <= dashed.x && focus.y <= dashed.y &&
          focus.x + focus.w >= dashed.x + dashed.w && focus.y + focus.h >= dashed.y + dashed.h;
        const gapAbove = dashed.y - (focus.y + focus.h);
        const gapBelow = focus.y - (dashed.y + dashed.h);
        const xOverlap = Math.min(focus.x + focus.w, dashed.x + dashed.w) - Math.max(focus.x, dashed.x);
        let relation;
        if (xOverlap <= 0) relation = 'disjoint-x';
        else if (contains) relation = 'contains';
        else if (gapAbove >= ${MIN_GAP}) relation = 'above';
        else if (gapBelow >= ${MIN_GAP}) relation = 'below';
        else relation = 'collision';
        return {
          phase: Number(root.getAttribute('data-animation-phase')),
          focus, dashed, relation,
          gapAbove: Number(gapAbove.toFixed(2)),
          gapBelow: Number(gapBelow.toFixed(2)),
          dashedText: dashedEl.nextElementSibling?.textContent?.trim().slice(0, 90) || '',
        };
      })()`);
      if (state.missing) { failures.push(`${view.name} p${target}: focus or dashed rect missing`); continue; }
      if (!/BusyError|仓库锁/.test(state.dashedText)) failures.push(`${view.name} p${target}: dashed box text ${state.dashedText}`);
      if (state.relation === 'collision') failures.push(`${view.name} p${target}: focus border collides with delete-failure box (gapAbove ${state.gapAbove}, gapBelow ${state.gapBelow})`);
      states.push({ view: view.name, ...state });
      const png = await page.screenshot();
      writeFileSync(join(dir, `p${target}.png`), png);
    }
  } finally {
    await browser.close();
  }
}

writeFileSync(join(out, 'report.json'), JSON.stringify({ failures, states }, null, 2));
console.log(`views ${views.length}, phases ${views.length * PHASES}, states ${states.length}, failures ${failures.length}`);
for (const f of failures) console.log('FAIL ' + f);
process.exit(failures.length ? 1 : 0);
